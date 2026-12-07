import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { createReviewSchema } from './review.schema';
import { getProductReviews, createReview } from './review.controller';

const router = Router({ mergeParams: true }); // mergeParams to access :productId from parent

// GET /api/v1/products/:productId/reviews — public
router.get('/', getProductReviews);

// POST /api/v1/products/:productId/reviews — auth required
router.post('/', requireAuth, validate(createReviewSchema), createReview);

export default router;
