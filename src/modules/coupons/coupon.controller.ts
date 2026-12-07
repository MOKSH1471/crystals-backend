import { Request, Response, NextFunction } from 'express';
import * as couponService from './coupon.service';
import { sendSuccess, sendPaginated } from '../../utils/apiResponse';

// POST /api/v1/coupons/apply
export async function applyCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await couponService.applyCoupon(req.body, req.user!._id);
    sendSuccess(res, result);
  } catch (err) { next(err); }
}

// POST /api/v1/admin/coupons
export async function createCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const coupon = await couponService.createCoupon(req.body, req.user!._id);
    sendSuccess(res, coupon, 201);
  } catch (err) { next(err); }
}

// GET /api/v1/admin/coupons
export async function listCoupons(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Number(req.query['page'] ?? 1);
    const limit = Math.min(Number(req.query['limit'] ?? 20), 100);
    const { coupons, total, totalPages } = await couponService.listCoupons(page, limit);
    sendPaginated(res, coupons, { total, page, limit, totalPages });
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/coupons/:id
export async function updateCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const coupon = await couponService.updateCoupon(req.params['id'] as string, req.body);
    sendSuccess(res, coupon);
  } catch (err) { next(err); }
}

// DELETE /api/v1/admin/coupons/:id
export async function deleteCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    await couponService.deleteCoupon(req.params['id'] as string);
    sendSuccess(res, { message: 'Coupon deleted' });
  } catch (err) { next(err); }
}
