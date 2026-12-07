import { Request, Response, NextFunction } from 'express';
import * as authService from './auth.service';
import { AUTH_COOKIE_NAME, REFRESH_COOKIE_OPTIONS } from './auth.service';
import { sendSuccess } from '../../utils/apiResponse';

// POST /api/v1/auth/register
export async function registerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, accessToken, refreshToken } = await authService.register(req.body);
    res.cookie(AUTH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    sendSuccess(
      res,
      {
        accessToken,
        user: { _id: user._id, name: user.name, email: user.email, role: user.role },
      },
      201,
    );
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/auth/login
export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body);
    res.cookie(AUTH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    sendSuccess(res, {
      accessToken,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/auth/refresh
export async function refreshHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies[AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      res.status(401).json({
        success: false,
        error: { code: 'REFRESH_TOKEN_INVALID', message: 'You need to log in first' },
      });
      return;
    }
    const { accessToken, refreshToken, user } = await authService.refreshTokens(token);
    res.cookie(AUTH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    // Return user alongside accessToken so the client can restore its auth state on page refresh
    sendSuccess(res, {
      accessToken,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/auth/logout
export async function logoutHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (req.user) {
      await authService.logout(req.user._id);
    }
    res.clearCookie(AUTH_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      secure: REFRESH_COOKIE_OPTIONS.secure,
      sameSite: REFRESH_COOKIE_OPTIONS.sameSite,
    });
    sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/auth/forgot-password
export async function forgotPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.forgotPassword(req.body.email as string);
    // Always succeed — prevents email enumeration
    sendSuccess(res, {
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/auth/reset-password
export async function resetPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.resetPassword(req.body.token as string, req.body.password as string);
    sendSuccess(res, { message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
}
