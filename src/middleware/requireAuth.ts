import { Request, Response, NextFunction } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { verifyAccessToken } from '../utils/jwt';
import { AppError, ErrorCodes } from '../utils/apiResponse';

/**
 * Extracts and verifies JWT from the Authorization: Bearer <token> header.
 * Attaches req.user = { _id, role } on success.
 * Throws 401 TOKEN_EXPIRED or TOKEN_INVALID on failure.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new AppError(ErrorCodes.UNAUTHORIZED, 'Authentication required', 401));
    return;
  }

  const token = header.slice(7); // Remove 'Bearer '
  try {
    const payload = verifyAccessToken(token);
    req.user = { _id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      next(new AppError(ErrorCodes.TOKEN_EXPIRED, 'Access token expired', 401));
    } else if (err instanceof JsonWebTokenError) {
      next(new AppError(ErrorCodes.TOKEN_INVALID, 'Invalid access token', 401));
    } else {
      next(err);
    }
  }
}
