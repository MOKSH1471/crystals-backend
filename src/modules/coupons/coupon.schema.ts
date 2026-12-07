import { z } from 'zod';

export const createCouponSchema = z.object({
  code: z.string().min(2).max(30).toUpperCase(),
  type: z.enum(['percentage', 'flat']),
  value: z.number().positive(),
  minOrderValue: z.number().int().min(0).optional(),
  maxDiscountAmount: z.number().int().min(0).optional(),
  usageLimit: z.number().int().min(0).optional(),
  usageLimitPerUser: z.number().int().min(0).default(1),
  applicableCategoryIds: z.array(z.string().length(24)).optional(),
  applicableProductIds: z.array(z.string().length(24)).optional(),
  startsAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export const updateCouponSchema = createCouponSchema.partial();

export const applyCouponSchema = z.object({
  code: z.string().min(1).toUpperCase(),
  cartItems: z.array(
    z.object({
      productId: z.string().length(24),
      quantity: z.number().int().min(1),
      unitPrice: z.number().int().min(0), // Will be re-verified server-side from DB
    }),
  ).min(1),
  cartSubtotal: z.number().int().min(0), // paise — re-calculated server-side
});

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type ApplyCouponInput = z.infer<typeof applyCouponSchema>;
