import { z } from 'zod';

const priceSchema = z.number().int('Price must be an integer in paise').min(0);

const productBaseSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().min(10),
  shortDescription: z.string().max(500).optional(),
  categoryIds: z.array(z.string().length(24, 'Invalid category ID')).min(1),
  sku: z.string().min(1).max(50).toUpperCase(),
  price: priceSchema,
  discountPrice: priceSchema.optional(),
  currency: z.literal('INR').default('INR'),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  tags: z.array(z.string().toLowerCase()).default([]),
  attributes: z
    .object({
      material: z.string().optional(),
      stoneType: z.string().optional(),
      chakra: z.string().optional(),
      weight: z.string().optional(),
      adjustable: z.boolean().optional(),
    })
    .optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const createProductSchema = productBaseSchema.refine(
  (data) =>
    data.discountPrice === undefined || data.discountPrice < data.price,
  { message: 'discountPrice must be strictly less than price', path: ['discountPrice'] },
);

export const updateProductSchema = productBaseSchema.partial().refine(
  (data) =>
    data.discountPrice === undefined ||
    data.price === undefined ||
    data.discountPrice < data.price,
  { message: 'discountPrice must be strictly less than price', path: ['discountPrice'] },
);

export const stockAdjustmentSchema = z.object({
  adjustment: z.number().int('Adjustment must be an integer'),
  reason: z.string().min(1).max(200),
});

export const productQuerySchema = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.string().transform(Number).optional(),
  maxPrice: z.string().transform(Number).optional(),
  sort: z.enum(['price_asc', 'price_desc', 'newest', 'rating', 'popular']).optional(),
  featured: z.string().transform((v) => v === 'true').optional(),
  page: z.string().default('1').transform(Number),
  limit: z.string().default('20').transform((v) => Math.min(Number(v), 100)),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
