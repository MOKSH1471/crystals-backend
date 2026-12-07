import { Schema, model, Document, Types, CallbackWithoutResultAndOptionalError } from 'mongoose';

export interface IProductImage {
  _id: Types.ObjectId;
  url: string;
  publicId: string;
  alt?: string;
  sortOrder: number;
}

export interface IProduct extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  categoryIds: Types.ObjectId[];
  sku: string;
  price: number;           // MRP in paise (integer)
  discountPrice?: number;  // Sale price in paise; must be < price
  discountPercent?: number; // Derived; kept in sync on save
  currency: 'INR';
  stock: number;
  lowStockThreshold: number;
  images: Types.DocumentArray<IProductImage>;
  tags: string[];
  attributes: {
    material?: string;
    stoneType?: string;
    chakra?: string;
    weight?: string;
    adjustable?: boolean;
  };
  ratingAverage: number;
  ratingCount: number;
  isActive: boolean;
  isDeleted: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productImageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    alt: { type: String },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true },
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    shortDescription: { type: String },
    categoryIds: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    sku: { type: String, required: true, unique: true, trim: true },
    price: { type: Number, required: true, min: 0 }, // paise
    discountPrice: { type: Number, min: 0 },
    discountPercent: { type: Number, min: 0, max: 100 },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    images: { type: [productImageSchema], default: [] },
    tags: [{ type: String, lowercase: true, trim: true }],
    attributes: {
      material: { type: String },
      stoneType: { type: String },
      chakra: { type: String },
      weight: { type: String },
      adjustable: { type: Boolean },
    },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Indexes
productSchema.index({ categoryIds: 1, isActive: 1 }); // Storefront filtering
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' }); // Full-text search

// Business rule: discountPrice must be strictly less than price
// Using pre('validate') which runs synchronously before Mongoose validation
productSchema.pre('validate', function () {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = this as any as IProduct;
  if (doc.discountPrice !== undefined && doc.discountPrice !== null) {
    if (doc.discountPrice >= doc.price) {
      // Mongoose will pick this up as a validation error via invalidate
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (doc as any).invalidate('discountPrice', 'discountPrice must be strictly less than price');
      return;
    }
    doc.discountPercent = Math.round(((doc.price - doc.discountPrice) / doc.price) * 100);
  } else {
    doc.discountPercent = undefined as unknown as number;
  }
});

export const Product = model<IProduct>('Product', productSchema);
