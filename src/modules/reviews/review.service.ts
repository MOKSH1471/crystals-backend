import { Types } from 'mongoose';
import { Review } from './review.model';
import { Product } from '../products/product.model';
import { Order } from '../orders/order.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import type { CreateReviewInput } from './review.schema';

// ── Admin: list all reviews (with isApproved filtering) ─────────────────────────

export async function adminListReviews(params: { isApproved?: boolean | string; page?: number; limit?: number } = {}) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 50));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { isDeleted: false };
  if (params.isApproved !== undefined && params.isApproved !== '') {
    filter['isApproved'] = params.isApproved === true || params.isApproved === 'true';
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('productId', 'name')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  const transformed = reviews.map((r) => ({
    ...r,
    body: r.comment || '',
  }));

  return { reviews: transformed, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Get approved reviews for a product (public) ───────────────────────────────

export async function getProductReviews(productId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [reviews, total] = await Promise.all([
    Review.find({ productId: new Types.ObjectId(productId), isApproved: true, isDeleted: false })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ productId: new Types.ObjectId(productId), isApproved: true, isDeleted: false }),
  ]);
  return { reviews, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Post a review (customer — proof of purchase required) ─────────────────────

export async function createReview(productId: string, userId: string, input: CreateReviewInput) {
  // Verify order belongs to user, is delivered, and contains this product
  const order = await Order.findOne({
    _id: new Types.ObjectId(input.orderId),
    userId: new Types.ObjectId(userId),
    status: 'delivered',
    'items.productId': new Types.ObjectId(productId),
  });

  if (!order) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      'You can only review products from your delivered orders',
      403,
    );
  }

  // Check for duplicate review
  const existing = await Review.findOne({
    productId: new Types.ObjectId(productId),
    userId: new Types.ObjectId(userId),
    orderId: new Types.ObjectId(input.orderId),
    isDeleted: false,
  });
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, 'You have already reviewed this product for this order', 409);
  }

  const review = await Review.create({
    productId: new Types.ObjectId(productId),
    userId: new Types.ObjectId(userId),
    orderId: new Types.ObjectId(input.orderId),
    rating: input.rating,
    comment: input.comment,
    isApproved: false, // Requires admin moderation
  });

  // Recalculate product rating average and count
  await recalculateRating(productId);

  return review;
}

// ── Admin: approve review ─────────────────────────────────────────────────────

export async function approveReview(reviewId: string) {
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, isDeleted: false },
    { isApproved: true },
    { returnDocument: 'after' },
  );
  if (!review) throw new AppError(ErrorCodes.NOT_FOUND, 'Review not found', 404);

  // Recalculate rating after approval
  await recalculateRating(review.productId.toString());
  return review;
}

// ── Admin: delete review ──────────────────────────────────────────────────────

export async function deleteReview(reviewId: string) {
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, isDeleted: false },
    { isDeleted: true },
    { returnDocument: 'after' },
  );
  if (!review) throw new AppError(ErrorCodes.NOT_FOUND, 'Review not found', 404);

  // Recalculate rating after removal
  await recalculateRating(review.productId.toString());
  return review;
}

// ── Recalculate product rating (denormalized) ─────────────────────────────────

async function recalculateRating(productId: string): Promise<void> {
  const stats = await Review.aggregate<{ _id: null; avg: number; count: number }>([
    {
      $match: {
        productId: new Types.ObjectId(productId),
        isApproved: true,
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: null,
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0]?.avg ?? 0;
  const count = stats[0]?.count ?? 0;

  await Product.updateOne(
    { _id: new Types.ObjectId(productId) },
    {
      ratingAverage: Math.round(avg * 10) / 10, // Round to 1 decimal place
      ratingCount: count,
    },
  );
}
