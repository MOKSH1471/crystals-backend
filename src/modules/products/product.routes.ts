import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { productQuerySchema } from './product.schema';
import { listProducts, getProduct } from './product.controller';

const router = Router();

// Public routes
router.get('/', validate(productQuerySchema, 'query'), listProducts);
router.get('/:slug', getProduct);

export default router;
