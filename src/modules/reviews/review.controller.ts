import { Request, Response, NextFunction } from 'express';
import * as reviewService from './review.service';
import { sendSuccess, sendPaginated } from '../../utils/apiResponse';

// GET /api/v1/products/:productId/reviews
export async function getProductReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Number(req.query['page'] ?? 1);
    const limit = Math.min(Number(req.query['limit'] ?? 20), 100);
    const { reviews, total, totalPages } = await reviewService.getProductReviews(
      req.params['productId'] as string,
      page,
      limit,
    );
    sendPaginated(res, reviews, { total, page, limit, totalPages });
  } catch (err) { next(err); }
}

// POST /api/v1/products/:productId/reviews
export async function createReview(req: Request, res: Response, next: NextFunction) {
  try {
    const review = await reviewService.createReview(
      req.params['productId'] as string,
      req.user!._id,
      req.body,
    );
    sendSuccess(res, review, 201);
  } catch (err) { next(err); }
}

// GET /api/v1/admin/reviews
export async function adminListReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const { reviews } = await reviewService.adminListReviews(req.query);
    sendSuccess(res, reviews);
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/reviews/:id/approve
export async function approveReview(req: Request, res: Response, next: NextFunction) {
  try {
    const review = await reviewService.approveReview(req.params['id'] as string);
    sendSuccess(res, review);
  } catch (err) { next(err); }
}

// DELETE /api/v1/admin/reviews/:id
export async function deleteReview(req: Request, res: Response, next: NextFunction) {
  try {
    await reviewService.deleteReview(req.params['id'] as string);
    sendSuccess(res, { message: 'Review removed' });
  } catch (err) { next(err); }
}
