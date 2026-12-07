import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { createPaymentOrder, verifyPayment, razorpayWebhook } from './payment.controller';

const router = Router();

// Customer auth required
router.post('/razorpay/order', requireAuth, createPaymentOrder);
router.post('/razorpay/verify', requireAuth, verifyPayment);

// Webhook — no auth (signature verification done inside handler)
// Raw body middleware for this route is set in app.ts BEFORE express.json()
router.post('/razorpay/webhook', razorpayWebhook);

export default router;
