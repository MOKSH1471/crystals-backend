import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorCodes } from '../utils/apiResponse';

type Role = 'customer' | 'staff' | 'admin';

/**
 * Role guard middleware factory.
 * Always use AFTER requireAuth — assumes req.user is populated.
 * Returns 403 FORBIDDEN if the user's role is not in the allowed list.
 *
 * Role hierarchy for reference:
 *   admin   — full access (user mgmt, category/coupon delete, store settings)
 *   staff   — product/inventory/order/coupon create-update, no user mgmt, no destructive deletes
 *   customer — own profile/orders/reviews only
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(ErrorCodes.UNAUTHORIZED, 'Authentication required', 401));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(ErrorCodes.FORBIDDEN, 'Insufficient permissions', 403));
      return;
    }
    next();
  };
}
