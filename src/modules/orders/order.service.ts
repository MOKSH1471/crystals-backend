import { Types } from 'mongoose';
import { Order } from './order.model';
import { Counter } from './counter.model';
import { Product } from '../products/product.model';
import { Coupon } from '../coupons/coupon.model';
import { User } from '../users/user.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import { env } from '../../config/env';
import type { CreateOrderInput, UpdateOrderStatusInput } from './order.schema';

// ── Generate human-readable order number (atomic — safe under concurrency) ────

async function generateOrderNumber(): Promise<string> {
  // findOneAndUpdate with $inc is a single atomic operation in MongoDB.
  // Even if 1,000 orders are placed simultaneously, each gets a unique number.
  const counter = await Counter.findOneAndUpdate(
    { _id: 'orderNumber' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `CFY-${String(counter!.seq).padStart(6, '0')}`;
}

// ── Validate and price cart items from DB ─────────────────────────────────────

async function validateCartItems(
  items: Array<{ productId: string; quantity: number }>,
) {
  const productIds = items.map((i) => new Types.ObjectId(i.productId));
  const products = await Product.find({
    _id: { $in: productIds },
    isDeleted: false,
  }).lean();

  const validatedItems = [];
  for (const item of items) {
    const product = products.find((p) => p._id.toString() === item.productId);

    if (!product) {
      throw new AppError(ErrorCodes.INVALID_REQUEST, `Product ${item.productId} not found`, 400);
    }
    if (!product.isActive) {
      throw new AppError(ErrorCodes.INVALID_REQUEST, `Product "${product.name}" is no longer available`, 400);
    }
    if (product.stock < item.quantity) {
      throw new AppError(
        ErrorCodes.INSUFFICIENT_STOCK,
        `Insufficient stock for "${product.name}". Available: ${product.stock}`,
        400,
      );
    }

    const unitPrice = product.discountPrice ?? product.price; // Use sale price if set
    validatedItems.push({
      productId: product._id,
      name: product.name,
      image: product.images[0]?.url ?? '',
      unitPrice,
      quantity: item.quantity,
      subtotal: unitPrice * item.quantity,
    });
  }

  return validatedItems;
}

// ── Create order ──────────────────────────────────────────────────────────────

export async function createOrder(input: CreateOrderInput, userId: string) {
  const validatedItems = await validateCartItems(input.items);
  const subtotal = validatedItems.reduce((sum, i) => sum + i.subtotal, 0);

  // Apply coupon discount if provided
  let discountAmount = 0;
  let couponCode: string | undefined;

  if (input.couponCode) {
    const coupon = await Coupon.findOne({ code: input.couponCode, isActive: true });
    if (coupon) {
      // Simplified discount calc (full validation done at /coupons/apply — this is just application)
      if (coupon.type === 'percentage') {
        discountAmount = Math.round((subtotal * coupon.value) / 100);
        if (coupon.maxDiscountAmount !== undefined) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
        }
      } else {
        discountAmount = Math.min(coupon.value, subtotal);
      }
      couponCode = coupon.code;
    }
  }

  // Flat shipping fee from env
  const shippingFee =
    env.FREE_SHIPPING_ABOVE > 0 && subtotal >= env.FREE_SHIPPING_ABOVE
      ? 0
      : env.SHIPPING_FEE;

  const total = subtotal - discountAmount + shippingFee;
  const orderNumber = await generateOrderNumber();

  const order = await Order.create({
    orderNumber,
    userId: new Types.ObjectId(userId),
    items: validatedItems,
    shippingAddress: input.shippingAddress,
    couponCode,
    discountAmount,
    shippingFee,
    subtotal,
    total,
    currency: 'INR',
    paymentStatus: 'pending',
    status: 'pending',
    statusHistory: [{ status: 'pending', changedAt: new Date() }],
  });

  return order;
}

// ── Get customer's own order ──────────────────────────────────────────────────

export async function getCustomerOrder(orderId: string, userId: string) {
  const order = await Order.findOne({
    _id: orderId,
    userId: new Types.ObjectId(userId),
    isDeleted: false,
  });
  if (!order) throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found', 404);
  return order;
}

// ── Get customer's order history ──────────────────────────────────────────────

export async function getMyOrders(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({ userId: new Types.ObjectId(userId), isDeleted: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments({ userId: new Types.ObjectId(userId), isDeleted: false }),
  ]);
  return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Admin: list all orders ────────────────────────────────────────────────────

export async function adminListOrders(
  filters: { status?: string; paymentStatus?: string },
  page = 1,
  limit = 20,
) {
  const filter: Record<string, unknown> = { isDeleted: false };
  if (filters.status) filter['status'] = filters.status;
  if (filters.paymentStatus) filter['paymentStatus'] = filters.paymentStatus;

  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ── Admin: get single order ───────────────────────────────────────────────────

export async function adminGetOrder(orderId: string) {
  const order = await Order.findOne({ _id: orderId, isDeleted: false })
    .populate('userId', 'name email phone');
  if (!order) throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found', 404);
  return order;
}

// ── Admin: update order status ────────────────────────────────────────────────

export async function updateOrderStatus(
  orderId: string,
  input: UpdateOrderStatusInput,
  changedBy: string,
) {
  const order = await Order.findOne({ _id: orderId, isDeleted: false });
  if (!order) throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found', 404);

  // Append to status history
  order.statusHistory.push({
    status: input.status,
    changedAt: new Date(),
    changedBy: new Types.ObjectId(changedBy),
    note: input.note,
  });

  order.status = input.status;
  if (input.trackingNumber) order.trackingNumber = input.trackingNumber;
  if (input.courierName) order.courierName = input.courierName;

  await order.save();
  return order;
}
