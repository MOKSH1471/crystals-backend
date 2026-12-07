import { Schema, model, Document, Types } from 'mongoose';

export interface ICoupon extends Document {
  _id: Types.ObjectId;
  code: string;
  type: 'percentage' | 'flat';
  value: number;                  // % or paise
  minOrderValue?: number;          // paise
  maxDiscountAmount?: number;      // paise (cap for percentage coupons)
  usageLimit?: number;             // null = unlimited
  usageLimitPerUser?: number;      // default 1
  usedCount: number;
  applicableCategoryIds?: Types.ObjectId[];
  applicableProductIds?: Types.ObjectId[];
  startsAt?: Date;
  expiresAt?: Date;
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: { type: String, enum: ['percentage', 'flat'], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderValue: { type: Number, min: 0 },
    maxDiscountAmount: { type: Number, min: 0 },
    usageLimit: { type: Number, min: 0 },
    usageLimitPerUser: { type: Number, default: 1, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    applicableCategoryIds: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    applicableProductIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    startsAt: { type: Date },
    expiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

couponSchema.index({ isActive: 1 });
couponSchema.index({ expiresAt: 1 });

export const Coupon = model<ICoupon>('Coupon', couponSchema);
