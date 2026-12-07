import { Request, Response, NextFunction } from 'express';
import * as userService from './user.service';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError, ErrorCodes } from '../../utils/apiResponse';

// GET /api/v1/users/me
export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.getProfile(req.user!._id);
    sendSuccess(res, user);
  } catch (err) { next(err); }
}

// PATCH /api/v1/users/me
export async function updateMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.updateProfile(req.user!._id, req.body);
    sendSuccess(res, user);
  } catch (err) { next(err); }
}

// POST /api/v1/users/me/addresses
export async function addAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const addresses = await userService.addAddress(req.user!._id, req.body);
    sendSuccess(res, addresses, 201);
  } catch (err) { next(err); }
}

// PATCH /api/v1/users/me/addresses/:id
export async function updateAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const addresses = await userService.updateAddress(
      req.user!._id,
      req.params['id'] as string,
      req.body,
    );
    sendSuccess(res, addresses);
  } catch (err) { next(err); }
}

// DELETE /api/v1/users/me/addresses/:id
export async function deleteAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const addresses = await userService.deleteAddress(
      req.user!._id,
      req.params['id'] as string,
    );
    sendSuccess(res, addresses);
  } catch (err) { next(err); }
}
