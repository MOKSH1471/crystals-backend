import { Types } from 'mongoose';
import { Order } from '../orders/order.model';
import { Product } from '../products/product.model';
import { InventoryLog } from '../inventory/inventory.model';
import { Coupon } from '../coupons/coupon.model';
import { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature } from '../../services/razorpay.service';
import { sendOrderConfirmation } from '../../services/email.service';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import { User } from '../users/user.model';
import logger from '../../utils/logger';
import { env } from '../../config/env';

// ── Create Razorpay order for a given internal order ─────────────────────────

export async function createPaymentOrder(orderId: string, userId: string) {
  // Accept both 'pending' and 'failed' orders for retry.
  // When retrying a failed order, reset paymentStatus back to 'pending' and
  // generate a fresh Razorpay order (the old one is already expired/failed).
  const order = await Order.findOne({
    _id: orderId,
    userId: new Types.ObjectId(userId),
    paymentStatus: { $in: ['pending', 'failed'] }, // Bug #4 fix: allow failed orders to retry
    status: 'pending',
  });

  if (!order) {
    throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found or not eligible for payment', 404);
  }

  const razorpayOrder = await createRazorpayOrder(order.total, order.orderNumber);

  // Reset paymentStatus to 'pending' when retrying a failed order so the
  // idempotency guard in processSuccessfulPayment doesn't block the new attempt.
  await Order.updateOne(
    { _id: order._id },
    {
      'razorpay.orderId': razorpayOrder.id,
      paymentStatus: 'pending', // Bug #4 fix: reset failed → pending on retry
    },
  );

  return { razorpayOrderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: 'INR', keyId: env.RAZORPAY_KEY_ID };
}

// ── Process payment confirmation (used by both client verify & webhook) ──────

export async function processSuccessfulPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature?: string,
  source: string = 'webhook',
): Promise<void> {
  // Bug #5 fix: make the "not yet paid → now paid" transition atomic.
  // findOneAndUpdate with a filter that requires paymentStatus !== 'paid' means
  // only ONE concurrent caller can win the race — MongoDB guarantees atomicity
  // at the document level. The loser gets null back and exits early.
  const order = await Order.findOneAndUpdate(
    {
      'razorpay.orderId': razorpayOrderId,
      paymentStatus: { $ne: 'paid' }, // atomic guard — only one caller proceeds
    },
    {
      $set: {
        paymentStatus: 'paid',
        status: 'confirmed',
        'razorpay.orderId': razorpayOrderId,
        'razorpay.paymentId': razorpayPaymentId,
        'razorpay.signature': razorpaySignature,
      },
      $push: {
        statusHistory: {
          status: 'confirmed',
          changedAt: new Date(),
          note: `Payment confirmed via ${source}`,
        },
      },
    },
    { returnDocument: 'before' }, // we want the PRE-update doc to check if it was already paid
  );

  if (!order) {
    // Either doesn't exist OR was already paid — both are safe to ignore
    logger.info(`processSuccessfulPayment: no-op for Razorpay order ${razorpayOrderId} (not found or already paid)`);
    return;
  }

  // ── At this point we are the sole winner — order is already saved as paid ──

  // 1. Decrement stock atomically — prevents oversell under concurrent orders
  let hasStockIssue = false;
  for (const item of order.items) {
    const result = await Product.findOneAndUpdate(
      {
        _id: item.productId,
        stock: { $gte: item.quantity },
      },
      { $inc: { stock: -item.quantity } },
      { returnDocument: 'after' },
    );

    if (!result) {
      // Bug #3 fix: flag the order — don't silently lose this information.
      hasStockIssue = true;
      logger.error(
        `Stock decrement failed for product ${String(item.productId)} on order ${order.orderNumber} — insufficient stock. Admin must review.`,
      );
    } else {
      await InventoryLog.create({
        productId: item.productId,
        adjustment: -item.quantity,
        stockBefore: result.stock + item.quantity,
        stockAfter: result.stock,
        reason: `Order fulfilled: ${order.orderNumber}`,
        orderId: order._id,
      });
    }
  }

  // Bug #3 fix: persist the stock issue flag so admin can see it
  if (hasStockIssue) {
    await Order.updateOne({ _id: order._id }, { hasStockIssue: true });
    logger.warn(`Order ${order.orderNumber} marked with hasStockIssue — admin review required`);
  }

  // 2. Increment coupon usedCount
  if (order.couponCode) {
    await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: 1 } });
  }

  // 3. Send order confirmation email (non-blocking)
  try {
    const user = await User.findById(order.userId).lean();
    if (user) {
      await sendOrderConfirmation({
        to: user.email,
        customerName: user.name,
        orderNumber: order.orderNumber,
        items: order.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        total: order.total,
        shippingAddress: order.shippingAddress,
      });
    }
  } catch (emailErr) {
    logger.error('Failed to send order confirmation email:', emailErr);
  }

  logger.info(`Order ${order.orderNumber} marked as paid & confirmed via ${source}${hasStockIssue ? ' [STOCK ISSUE]' : ''}`);
}

// ── Client-side verify ────────────────────────────────────────────────────────

export async function verifyPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  userId: string,
) {
  const isValid = verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

  if (!isValid) {
    throw new AppError(ErrorCodes.PAYMENT_FAILED, 'Payment verification failed', 400);
  }

  // Bug #1 fix: confirm this Razorpay order actually belongs to the calling user
  // before marking it as paid — prevents one user from confirming another user's payment.
  const orderCheck = await Order.findOne(
    { 'razorpay.orderId': razorpayOrderId },
    { userId: 1 },
  ).lean();

  if (!orderCheck) {
    throw new AppError(ErrorCodes.NOT_FOUND, 'Order not found', 404);
  }

  if (orderCheck.userId.toString() !== userId) {
    logger.warn(`verifyPayment: userId mismatch — caller ${userId} tried to verify order owned by ${String(orderCheck.userId)}`);
    throw new AppError(ErrorCodes.FORBIDDEN, 'You do not have permission to verify this payment', 403);
  }

  await processSuccessfulPayment(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    'Razorpay Checkout Verification',
  );

  return { verified: true };
}

// ── Webhook handler — source of truth for payment status ─────────────────────
// Uses raw body for signature verification, not parsed JSON

interface RazorpayWebhookPayload {
  event: string;
  payload: {
    payment?: {
      entity: {
        id: string;
        order_id: string;
        status: string;
        error_code?: string;
        error_description?: string;
      };
    };
  };
}

export async function handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
  // 1. Verify webhook signature (timing-safe)
  verifyWebhookSignature(rawBody, signature);

  const event = JSON.parse(rawBody.toString('utf8')) as RazorpayWebhookPayload;
  const { event: eventName, payload } = event;

  logger.info(`Razorpay webhook received: ${eventName}`);

  if (eventName === 'payment.captured') {
    await handlePaymentCaptured(payload);
  } else if (eventName === 'payment.failed') {
    await handlePaymentFailed(payload);
  }
}

async function handlePaymentCaptured(
  payload: RazorpayWebhookPayload['payload'],
): Promise<void> {
  const paymentEntity = payload.payment?.entity;
  if (!paymentEntity) return;

  const { order_id: razorpayOrderId, id: razorpayPaymentId } = paymentEntity;
  await processSuccessfulPayment(
    razorpayOrderId,
    razorpayPaymentId,
    undefined,
    'Razorpay Webhook',
  );
}

async function handlePaymentFailed(
  payload: RazorpayWebhookPayload['payload'],
): Promise<void> {
  const paymentEntity = payload.payment?.entity;
  if (!paymentEntity) return;

  const { order_id: razorpayOrderId, error_description } = paymentEntity;

  // Bug #4b fix: add a statusHistory entry + keep status: 'pending' so user can retry.
  // We only update if the order isn't already paid (webhook can fire after successful capture in rare cases).
  const note = `Payment failed via Razorpay Webhook${error_description ? `: ${error_description}` : ''}`;
  await Order.updateOne(
    {
      'razorpay.orderId': razorpayOrderId,
      paymentStatus: { $ne: 'paid' }, // don't overwrite a paid order
    },
    {
      $set: { paymentStatus: 'failed' },
      $push: {
        statusHistory: {
          status: 'pending',
          changedAt: new Date(),
          note,
        },
      },
    },
  );

  logger.warn(`Payment failed for Razorpay order ${razorpayOrderId}: ${error_description ?? 'unknown reason'}`);
}
