import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import * as productService from './product.service';
import { sendSuccess, sendPaginated } from '../../utils/apiResponse';

// Multer in-memory storage — files passed as buffers to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB guard at multer level
});

export const uploadMiddleware = upload.single('image');

// GET /api/v1/products
export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    // req.query has already been parsed by validate() middleware in product.routes.ts
    const { products, pagination } = await productService.listProducts(
      req.query as unknown as Parameters<typeof productService.listProducts>[0],
    );
    sendPaginated(res, products, pagination);
  } catch (err) { next(err); }
}

// GET /api/v1/products/:slug
export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.getProductBySlug(req.params['slug'] as string);
    sendSuccess(res, product);
  } catch (err) { next(err); }
}

// POST /api/v1/admin/products
export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.createProduct(req.body);
    sendSuccess(res, product, 201);
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/products/:id
export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.updateProduct(req.params['id'] as string, req.body);
    sendSuccess(res, product);
  } catch (err) { next(err); }
}

// DELETE /api/v1/admin/products/:id
export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    await productService.deleteProduct(req.params['id'] as string);
    sendSuccess(res, { message: 'Product deleted successfully' });
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/products/:id/stock
export async function adjustStock(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productService.adjustStock(
      req.params['id'] as string,
      req.body,
      req.user!._id,
    );
    sendSuccess(res, result);
  } catch (err) { next(err); }
}

// POST /api/v1/admin/products/:id/images
export async function addImage(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'No image file provided' } });
      return;
    }
    const images = await productService.addProductImage(
      req.params['id'] as string,
      req.file.buffer,
      req.file.mimetype,
      req.body.alt as string | undefined,
    );
    sendSuccess(res, images, 201);
  } catch (err) { next(err); }
}

// DELETE /api/v1/admin/products/:id/images/:imageId
export async function removeImage(req: Request, res: Response, next: NextFunction) {
  try {
    const images = await productService.removeProductImage(
      req.params['id'] as string,
      req.params['imageId'] as string,
    );
    sendSuccess(res, images);
  } catch (err) { next(err); }
}
