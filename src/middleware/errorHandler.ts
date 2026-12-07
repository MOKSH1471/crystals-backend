import { Request, Response, NextFunction } from 'express';
import { Error as MongooseError } from 'mongoose';
import { AppError, ErrorCodes } from '../utils/apiResponse';
import logger from '../utils/logger';

interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
}

/**
 * Central error handler — must be the LAST middleware registered in app.ts.
 * Maps AppError, Mongoose validation errors, and unknown errors to the standard
 * { success: false, error: { code, message, fields? } } shape.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Already-formatted operational error
  if (err instanceof AppError) {
    const body: ErrorResponse = {
      success: false,
      error: { code: err.code, message: err.message },
    };
    if (err.fields) body.error.fields = err.fields as Record<string, string[]>;
    res.status(err.statusCode).json(body);
    return;
  }

  // Mongoose duplicate key (unique index violation)
  if (isMongooseDuplicateKey(err)) {
    res.status(409).json({
      success: false,
      error: { code: ErrorCodes.CONFLICT, message: 'Resource already exists' },
    } satisfies ErrorResponse);
    return;
  }

  // Mongoose validation error
  if (err instanceof MongooseError.ValidationError) {
    const fields: Record<string, string[]> = {};
    for (const [key, val] of Object.entries(err.errors)) {
      fields[key] = [val.message];
    }
    res.status(400).json({
      success: false,
      error: { code: ErrorCodes.VALIDATION_ERROR, message: 'Validation failed', fields },
    } satisfies ErrorResponse);
    return;
  }

  // Mongoose cast error (invalid ObjectId, etc.)
  if (err instanceof MongooseError.CastError) {
    res.status(400).json({
      success: false,
      error: { code: ErrorCodes.INVALID_REQUEST, message: `Invalid value for ${err.path}` },
    } satisfies ErrorResponse);
    return;
  }

  // Unknown / programmer error — log it, never expose internals
  logger.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: { code: ErrorCodes.INTERNAL_ERROR, message: 'An unexpected error occurred' },
  } satisfies ErrorResponse);
}

function isMongooseDuplicateKey(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  );
}
