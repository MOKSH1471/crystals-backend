import { Request, Response, NextFunction } from 'express';
import * as orderService from './order.service';
import { sendSuccess, sendPaginated } from '../../utils/apiResponse';

// POST /api/v1/orders
export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.createOrder(req.body, req.user!._id);
    sendSuccess(res, order, 201);
  } catch (err) { next(err); }
}

// GET /api/v1/orders/:id
export async function getOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = req.user!.role === 'customer'
      ? await orderService.getCustomerOrder(req.params['id'] as string, req.user!._id)
      : await orderService.adminGetOrder(req.params['id'] as string);
    sendSuccess(res, order);
  } catch (err) { next(err); }
}

// GET /api/v1/users/me/orders (also mounted here for convenience)
export async function getMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Number(req.query['page'] ?? 1);
    const limit = Math.min(Number(req.query['limit'] ?? 20), 100);
    const { orders, total, totalPages } = await orderService.getMyOrders(req.user!._id, page, limit);
    sendPaginated(res, orders, { total, page, limit, totalPages });
  } catch (err) { next(err); }
}

// GET /api/v1/admin/orders
export async function adminListOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Number(req.query['page'] ?? 1);
    const limit = Math.min(Number(req.query['limit'] ?? 20), 100);
    const { orders, total, totalPages } = await orderService.adminListOrders(
      { status: req.query['status'] as string, paymentStatus: req.query['paymentStatus'] as string },
      page, limit,
    );
    sendPaginated(res, orders, { total, page, limit, totalPages });
  } catch (err) { next(err); }
}

// PATCH /api/v1/admin/orders/:id/status
export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.updateOrderStatus(
      req.params['id'] as string,
      req.body,
      req.user!._id,
    );
    sendSuccess(res, order);
  } catch (err) { next(err); }
}
