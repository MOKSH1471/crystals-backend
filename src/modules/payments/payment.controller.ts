import { Request, Response, NextFunction } from 'express';
import * as paymentService from './payment.service';
import { sendSuccess } from '../../utils/apiResponse';

// POST /api/v1/payments/razorpay/order
export async function createPaymentOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await paymentService.createPaymentOrder(
      req.body.orderId as string,
      req.user!._id,
    );
    sendSuccess(res, result, 201);
  } catch (err) { next(err); }
}

// POST /api/v1/payments/razorpay/verify
export async function verifyPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body as {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    };
    const result = await paymentService.verifyPayment(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      req.user!._id,
    );
    sendSuccess(res, result);
  } catch (err) { next(err); }
}

// POST /api/v1/payments/razorpay/webhook
// NOTE: This route receives raw body (Buffer), configured in app.ts BEFORE express.json()
export async function razorpayWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    if (!signature) {
      res.status(400).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Missing webhook signature' } });
      return;
    }
    // req.rawBody is set by the raw body middleware in app.ts
    await paymentService.handleWebhook(req.rawBody!, signature);
    // Razorpay expects a 200 response to acknowledge receipt
    res.status(200).json({ received: true });
  } catch (err) { next(err); }
}
