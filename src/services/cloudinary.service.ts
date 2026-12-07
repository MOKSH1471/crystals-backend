import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env';
import { AppError, ErrorCodes } from '../utils/apiResponse';

// Configure Cloudinary on module load
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Uploads an image buffer to Cloudinary.
 * Validates MIME type and size before uploading.
 */
export async function uploadImage(
  buffer: Buffer,
  mimeType: string,
  folder = 'crystalsforyou/products',
): Promise<UploadedImage> {
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      `File type not allowed. Accepted: ${ALLOWED_MIME_TYPES.join(', ')}`,
      400,
    );
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      'File too large. Maximum size is 5 MB.',
      400,
    );
  }

  const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

  const result: UploadApiResponse = await cloudinary.uploader.upload(dataUri, {
    folder,
    resource_type: 'image',
    transformation: [
      { quality: 'auto', fetch_format: 'auto' }, // Optimize automatically
      { width: 1200, crop: 'limit' }, // Cap max width
    ],
  });

  return { url: result.secure_url, publicId: result.public_id };
}

/**
 * Deletes an image from Cloudinary by publicId.
 * Does not throw if image not found (idempotent).
 */
export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}
