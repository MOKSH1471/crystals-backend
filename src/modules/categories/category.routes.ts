import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { requireRole } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';
import { createCategorySchema, updateCategorySchema } from './category.schema';
import { listCategories, createCategory, updateCategory, deleteCategory } from './category.controller';

const router = Router();

// Public
router.get('/', listCategories);

// Admin write routes (mounted at /api/v1/categories — admin subroutes handled in admin.routes.ts)
// These exports are also used directly by admin.routes.ts

export { createCategory, updateCategory, deleteCategory };
export default router;
