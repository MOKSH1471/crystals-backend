import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { createOrderSchema } from './order.schema';
import { createOrder, getOrder, getMyOrders } from './order.controller';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/my', getMyOrders); // GET /api/v1/orders/my
router.get('/:id', getOrder);

export default router;
