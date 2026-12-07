import { Model, Types } from 'mongoose';
import { AppError } from './apiResponse';

/**
 * Asserts that a document exists AND belongs to the given userId.
 * Always throws 404 on failure — never 403 (avoids confirming resource existence).
 */
export async function assertOwnership<T>(
  ModelClass: Model<T>,
  resourceId: string,
  userId: string,
): Promise<T> {
  if (!Types.ObjectId.isValid(resourceId)) {
    throw new AppError('NOT_FOUND', 'Resource not found', 404);
  }

  const doc = await ModelClass.findOne({
    _id: new Types.ObjectId(resourceId),
    userId: new Types.ObjectId(userId),
    isDeleted: false,
  });

  if (!doc) {
    throw new AppError('NOT_FOUND', 'Resource not found', 404);
  }

  return doc;
}
