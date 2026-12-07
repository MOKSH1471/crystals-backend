import { Request, Response, NextFunction } from 'express';

export interface AppUser {
  _id: string;
  role: 'customer' | 'staff' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      user?: AppUser;
      rawBody?: Buffer; // Populated for Razorpay webhook route
    }
  }
}
