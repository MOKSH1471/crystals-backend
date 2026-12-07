import { Request, Response, NextFunction } from 'express';
import * as categoryService from './category.service';
import { sendSuccess } from '../../utils/apiResponse';

// GET /api/v1/categories
export async function listCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await categoryService.listCategories();
    sendSuccess(res, categories);
  } catch (err) { next(err); }
}

// POST /api/v1/admin/categories
export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const category = await categoryService.createCategory(req.body);
    sendSuccess(res, category, 201);
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/categories/:id
export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const category = await categoryService.updateCategory(req.params['id'] as string, req.body);
    sendSuccess(res, category);
  } catch (err) { next(err); }
}

// DELETE /api/v1/admin/categories/:id
export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    await categoryService.deleteCategory(req.params['id'] as string);
    sendSuccess(res, { message: 'Category deleted successfully' });
  } catch (err) { next(err); }
}
