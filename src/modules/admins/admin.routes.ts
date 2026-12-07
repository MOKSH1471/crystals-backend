import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { requireRole } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';

// Module controllers
import { createCategory, updateCategory, deleteCategory } from '../categories/category.controller';
import { createCategorySchema, updateCategorySchema } from '../categories/category.schema';

import {
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
  addImage,
  removeImage,
  uploadMiddleware,
} from '../products/product.controller';
import { createProductSchema, updateProductSchema, stockAdjustmentSchema } from '../products/product.schema';

import { createCoupon, listCoupons, updateCoupon, deleteCoupon } from '../coupons/coupon.controller';
import { createCouponSchema, updateCouponSchema } from '../coupons/coupon.schema';

import { adminListOrders, updateOrderStatus } from '../orders/order.controller';
import { updateOrderStatusSchema } from '../orders/order.schema';

import { adminListReviews, approveReview, deleteReview } from '../reviews/review.controller';

// Admin service for dashboard
import { getDashboardSummary, getLowStockProducts } from './admin.service';
import { sendSuccess, sendPaginated } from '../../utils/apiResponse';

const router = Router();

// All admin routes require authentication
router.use(requireAuth);

// ── Dashboard (staff + admin) ─────────────────────────────────────────────────
router.get('/dashboard/summary', requireRole('staff', 'admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await getDashboardSummary();
    sendSuccess(res, summary);
  } catch (err) { next(err); }
});

router.get('/dashboard/low-stock', requireRole('staff', 'admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query['page'] ?? 1);
    const limit = Math.min(Number(req.query['limit'] ?? 20), 100);
    const { products, total, totalPages } = await getLowStockProducts(page, limit);
    sendPaginated(res, products, { total, page, limit, totalPages });
  } catch (err) { next(err); }
});

// ── Categories (admin only) ───────────────────────────────────────────────────
router.post('/categories', requireRole('admin'), validate(createCategorySchema), createCategory);
router.patch('/categories/:id', requireRole('admin'), validate(updateCategorySchema), updateCategory);
router.delete('/categories/:id', requireRole('admin'), deleteCategory);

// ── Products (staff + admin) ──────────────────────────────────────────────────
router.post('/products', requireRole('staff', 'admin'), validate(createProductSchema), createProduct);
router.patch('/products/:id', requireRole('staff', 'admin'), validate(updateProductSchema), updateProduct);
router.delete('/products/:id', requireRole('admin'), deleteProduct); // Admin only for delete
router.patch('/products/:id/stock', requireRole('staff', 'admin'), validate(stockAdjustmentSchema), adjustStock);
router.post('/products/:id/images', requireRole('staff', 'admin'), uploadMiddleware, addImage);
router.delete('/products/:id/images/:imageId', requireRole('staff', 'admin'), removeImage);

// ── Coupons (staff + admin) ───────────────────────────────────────────────────
router.post('/coupons', requireRole('staff', 'admin'), validate(createCouponSchema), createCoupon);
router.get('/coupons', requireRole('staff', 'admin'), listCoupons);
router.patch('/coupons/:id', requireRole('staff', 'admin'), validate(updateCouponSchema), updateCoupon);
router.delete('/coupons/:id', requireRole('admin'), deleteCoupon); // Admin only for delete

// ── Orders (staff + admin) ────────────────────────────────────────────────────
router.get('/orders', requireRole('staff', 'admin'), adminListOrders);
router.patch('/orders/:id/status', requireRole('staff', 'admin'), validate(updateOrderStatusSchema), updateOrderStatus);

// ── Reviews (staff + admin) ───────────────────────────────────────────────────
router.get('/reviews', requireRole('staff', 'admin'), adminListReviews);
router.patch('/reviews/:id/approve', requireRole('staff', 'admin'), approveReview);
router.delete('/reviews/:id', requireRole('staff', 'admin'), deleteReview);

export default router;
