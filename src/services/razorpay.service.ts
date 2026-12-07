import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env';
import { AppError, ErrorCodes } from '../utils/apiResponse';

const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export interface RazorpayOrderResult {
  id: string;
  amount: number; // paise
  currency: string;
}

/**
 * Creates a Razorpay order for the given amount in paise.
 */
export async function createRazorpayOrder(
  amountInPaise: number,
  receiptId: string,
): Promise<RazorpayOrderResult> {
  if (env.RAZORPAY_KEY_ID === 'your_key_id' || env.NODE_ENV === 'test') {
    return {
      id: `order_mock_${Date.now()}`,
      amount: amountInPaise,
      currency: 'INR',
    };
  }

  const order: any = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: receiptId,
  });

  return {
    id: String(order.id),
    amount: Number(order.amount),
    currency: String(order.currency || 'INR'),
  };
}

/**
 * Verifies a Razorpay payment signature (client-side callback verification).
 * This is a fast UI feedback check — the webhook is the authoritative source of truth.
 */
export function verifyPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): boolean {
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  // Timing-safe comparison
  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(razorpaySignature);
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

/**
 * Verifies a Razorpay webhook signature using the raw request body.
 * MUST use raw body (Buffer), not parsed JSON.
 */
export function verifyWebhookSignature(rawBody: Buffer, signature: string): void {
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(signature);

  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, 'Invalid webhook signature', 401);
  }
}
