import { Types } from 'mongoose';
import { Coupon } from './coupon.model';
import { Order } from '../orders/order.model';
import { Product } from '../products/product.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import type { CreateCouponInput, UpdateCouponInput, ApplyCouponInput } from './coupon.schema';

// ── Admin: Create coupon ──────────────────────────────────────────────────────

export async function createCoupon(input: CreateCouponInput, createdBy: string) {
  const exists = await Coupon.findOne({ code: input.code });
  if (exists) throw new AppError(ErrorCodes.CONFLICT, 'Coupon code already exists', 409);

  return Coupon.create({
    ...input,
    createdBy: new Types.ObjectId(createdBy),
    applicableCategoryIds: input.applicableCategoryIds?.map((id) => new Types.ObjectId(id)),
    applicableProductIds: input.applicableProductIds?.map((id) => new Types.ObjectId(id)),
    startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
  });
}

// ── Admin: List all coupons ───────────────────────────────────────────────────

export async function listCoupons(page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [coupons, total] = await Promise.all([
    Coupon.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Coupon.countDocuments(),
  ]);
  return { coupons, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Admin: Update coupon ──────────────────────────────────────────────────────

export async function updateCoupon(id: string, input: UpdateCouponInput) {
  const coupon = await Coupon.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true });
  if (!coupon) throw new AppError(ErrorCodes.NOT_FOUND, 'Coupon not found', 404);
  return coupon;
}

// ── Admin: Delete coupon ──────────────────────────────────────────────────────

export async function deleteCoupon(id: string): Promise<void> {
  const result = await Coupon.deleteOne({ _id: id });
  if (result.deletedCount === 0) throw new AppError(ErrorCodes.NOT_FOUND, 'Coupon not found', 404);
}

// ── Apply coupon (customer) — 7-step validation chain ────────────────────────
// Discount calculated on already-discounted cart subtotal (discountPrice if set)

export async function applyCoupon(input: ApplyCouponInput, userId: string) {
  const { code, cartItems } = input;

  // 1. Exists?
  const coupon = await Coupon.findOne({ code });
  if (!coupon) {
    throw new AppError(ErrorCodes.INVALID_COUPON, 'Invalid or expired coupon code', 400);
  }

  // 2. Active?
  if (!coupon.isActive) {
    throw new AppError(ErrorCodes.INVALID_COUPON, 'This coupon is no longer active', 400);
  }

  // 3. Within date range?
  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    throw new AppError(ErrorCodes.INVALID_COUPON, 'This coupon is not yet valid', 400);
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    throw new AppError(ErrorCodes.INVALID_COUPON, 'This coupon has expired', 400);
  }

  // Re-calculate actual cart subtotal from DB prices (never trust client)
  const productIds = cartItems.map((item) => new Types.ObjectId(item.productId));
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
    isDeleted: false,
  }).lean();

  let cartSubtotal = 0;
  for (const item of cartItems) {
    const product = products.find((p) => p._id.toString() === item.productId);
    if (!product) {
      throw new AppError(ErrorCodes.INVALID_REQUEST, `Product ${item.productId} not found or inactive`, 400);
    }
    const unitPrice = product.discountPrice ?? product.price;
    cartSubtotal += unitPrice * item.quantity;
  }

  // 4. Minimum order value?
  if (coupon.minOrderValue !== undefined && cartSubtotal < coupon.minOrderValue) {
    const minDisplay = (coupon.minOrderValue / 100).toFixed(0);
    throw new AppError(
      ErrorCodes.INVALID_COUPON,
      `Minimum order value of ₹${minDisplay} required for this coupon`,
      400,
    );
  }

  // 5. Global usage limit?
  if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError(ErrorCodes.INVALID_COUPON, 'This coupon has reached its usage limit', 400);
  }

  // 6. Per-user usage limit?
  const perUserLimit = coupon.usageLimitPerUser ?? 1;
  if (perUserLimit > 0) {
    const userUsageCount = await Order.countDocuments({
      userId: new Types.ObjectId(userId),
      couponCode: code,
      paymentStatus: { $in: ['paid', 'pending'] },
    });
    if (userUsageCount >= perUserLimit) {
      throw new AppError(ErrorCodes.INVALID_COUPON, 'You have already used this coupon', 400);
    }
  }

  // 7. Scoping — does coupon apply to these products/categories?
  if (
    coupon.applicableProductIds?.length ||
    coupon.applicableCategoryIds?.length
  ) {
    const applicable = products.every((p) => {
      const productMatch = coupon.applicableProductIds?.some(
        (id) => id.toString() === p._id.toString(),
      );
      const categoryMatch = p.categoryIds.some((catId) =>
        coupon.applicableCategoryIds?.some((id) => id.toString() === catId.toString()),
      );
      return productMatch || categoryMatch;
    });

    if (!applicable) {
      throw new AppError(
        ErrorCodes.INVALID_COUPON,
        'This coupon does not apply to the items in your cart',
        400,
      );
    }
  }

  // Calculate discount amount
  let discountAmount = 0;
  if (coupon.type === 'percentage') {
    discountAmount = Math.round((cartSubtotal * coupon.value) / 100);
    if (coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = Math.min(coupon.value, cartSubtotal); // Can't discount more than total
  }

  return {
    code: coupon.code,
    type: coupon.type,
    discountAmount,
    cartSubtotal,
    finalAmount: cartSubtotal - discountAmount,
  };
}
