import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { applyCouponSchema } from './coupon.schema';
import { applyCoupon } from './coupon.controller';

const router = Router();

// Customer: apply coupon (requires auth)
router.post('/apply', requireAuth, validate(applyCouponSchema), applyCoupon);

export default router;
