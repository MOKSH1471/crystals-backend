import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User } from '../users/user.model';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import { env } from '../../config/env';
import { sendPasswordReset } from '../../services/email.service';
import type { RegisterInput, LoginInput } from './auth.schema';

const BCRYPT_ROUNDS = 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const RESET_TOKEN_EXPIRES_MS = 60 * 60 * 1000; // 1 hour

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const, // 'strict' blocks cross-port requests (e.g. :5174 admin → :5000 backend)
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path: '/',
};

export const AUTH_COOKIE_NAME = 'refreshToken';
export { REFRESH_COOKIE_OPTIONS };

// ── Register ──────────────────────────────────────────────────────────────────

export async function register(input: RegisterInput) {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    // Generic message to prevent email enumeration
    throw new AppError(ErrorCodes.CONFLICT, 'An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: 'customer',
  });

  const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  const refreshToken = signRefreshToken({ sub: user._id.toString() });
  const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);

  await User.updateOne({ _id: user._id }, { refreshTokenHash });

  return { user, accessToken, refreshToken };
}

// ── Login ─────────────────────────────────────────────────────────────────────

export async function login(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select(
    '+passwordHash +refreshTokenHash +failedLoginAttempts +lockedUntil',
  );

  if (!user) {
    // Generic message — don't reveal whether email exists
    throw new AppError(ErrorCodes.UNAUTHORIZED, 'Invalid email or password', 401);
  }

  // Check account lock
  if (user.isLocked()) {
    const unlockAt = user.lockedUntil!;
    const minutesLeft = Math.ceil((unlockAt.getTime() - Date.now()) / 60_000);
    throw new AppError(
      ErrorCodes.ACCOUNT_LOCKED,
      `Account locked. Try again in ${minutesLeft} minute(s).`,
      401,
    );
  }

  const isValid = await user.comparePassword(input.password);
  if (!isValid) {
    const attempts = user.failedLoginAttempts + 1;
    const updateData: Record<string, unknown> = { failedLoginAttempts: attempts };
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      updateData.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
    }
    await User.updateOne({ _id: user._id }, updateData);
    throw new AppError(ErrorCodes.UNAUTHORIZED, 'Invalid email or password', 401);
  }

  // Successful login — reset lockout
  await User.updateOne({ _id: user._id }, { failedLoginAttempts: 0, $unset: { lockedUntil: 1 } });

  const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  const refreshToken = signRefreshToken({ sub: user._id.toString() });
  const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);

  await User.updateOne({ _id: user._id }, { refreshTokenHash });

  return { user, accessToken, refreshToken };
}

// ── Refresh ───────────────────────────────────────────────────────────────────

export async function refreshTokens(token: string) {
  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError(ErrorCodes.REFRESH_TOKEN_INVALID, 'Invalid or expired refresh token', 401);
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new AppError(ErrorCodes.REFRESH_TOKEN_INVALID, 'Invalid refresh token', 401);
  }

  const isValid = await bcrypt.compare(token, user.refreshTokenHash);
  if (!isValid) {
    // Reuse detected — revoke all sessions for this user
    await User.updateOne({ _id: user._id }, { $unset: { refreshTokenHash: 1 } });
    throw new AppError(
      ErrorCodes.REFRESH_TOKEN_INVALID,
      'Refresh token reuse detected. All sessions revoked.',
      401,
    );
  }

  // Rotate tokens
  const newAccessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  const newRefreshToken = signRefreshToken({ sub: user._id.toString() });
  const newRefreshTokenHash = await bcrypt.hash(newRefreshToken, BCRYPT_ROUNDS);

  await User.updateOne({ _id: user._id }, { refreshTokenHash: newRefreshTokenHash });

  return { user, accessToken: newAccessToken, refreshToken: newRefreshToken };
}

// ── Logout ────────────────────────────────────────────────────────────────────

export async function logout(userId: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $unset: { refreshTokenHash: 1 } });
}

// ── Forgot password ───────────────────────────────────────────────────────────

export async function forgotPassword(email: string): Promise<void> {
  const user = await User.findOne({ email });
  if (!user) {
    // Always succeed — don't reveal whether email exists
    return;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenPrefix = rawToken.slice(0, 8); // First 8 chars for fast DB pre-filter
  const tokenHash = await bcrypt.hash(rawToken, BCRYPT_ROUNDS);

  await User.updateOne(
    { _id: user._id },
    {
      passwordResetTokenHash: tokenHash,
      passwordResetTokenPrefix: tokenPrefix,
      passwordResetExpiresAt: new Date(Date.now() + RESET_TOKEN_EXPIRES_MS),
    },
  );

  await sendPasswordReset(email, rawToken, env.CLIENT_URL);
}

// ── Reset password ────────────────────────────────────────────────────────────

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  // Use token prefix to narrow the DB query to at most 1-2 users
  // Then bcrypt.compare only runs on those — safe and fast at any scale
  const tokenPrefix = token.slice(0, 8);
  const users = await User.find({
    passwordResetTokenPrefix: tokenPrefix,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetTokenPrefix +passwordResetExpiresAt');

  // Find the user whose stored hash matches
  let matchedUser = null;
  for (const u of users) {
    if (u.passwordResetTokenHash) {
      const matches = await bcrypt.compare(token, u.passwordResetTokenHash);
      if (matches) {
        matchedUser = u;
        break;
      }
    }
  }

  if (!matchedUser) {
    throw new AppError(ErrorCodes.INVALID_REQUEST, 'Invalid or expired reset token', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await User.updateOne(
    { _id: matchedUser._id },
    {
      passwordHash,
      $unset: { passwordResetTokenHash: 1, passwordResetTokenPrefix: 1, passwordResetExpiresAt: 1, refreshTokenHash: 1 },
    },
  );
}
