import { Schema, model, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IAddress {
  _id: Types.ObjectId;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: 'customer' | 'staff' | 'admin';
  addresses: Types.DocumentArray<IAddress>;
  refreshTokenHash?: string;
  passwordResetTokenHash?: string;
  passwordResetTokenPrefix?: string; // First 8 chars of raw token — used for fast DB pre-filter
  passwordResetExpiresAt?: Date;
  failedLoginAttempts: number;
  lockedUntil?: Date;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  // Methods
  comparePassword(candidate: string): Promise<boolean>;
  isLocked(): boolean;
}

const addressSchema = new Schema<IAddress>(
  {
    label: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['customer', 'staff', 'admin'],
      default: 'customer',
    },
    addresses: { type: [addressSchema], default: [] },
    refreshTokenHash: { type: String, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetTokenPrefix: { type: String, select: false }, // Fast pre-filter; not secret
    passwordResetExpiresAt: { type: Date, select: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    isDeleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  },
);

// Indexes
userSchema.index({ role: 1 });

// Instance method: compare plain password with stored hash
userSchema.methods.comparePassword = async function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash as string);
};

// Instance method: check if account is currently locked
userSchema.methods.isLocked = function (): boolean {
  return !!(this.lockedUntil && this.lockedUntil > new Date());
};

// Exclude isDeleted users from all queries by default
userSchema.pre(/^find/, function () {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query = this as any;
  if (!('isDeleted' in (query._conditions ?? {}))) {
    query._conditions = { ...(query._conditions ?? {}), isDeleted: false };
  }
});

export const User = model<IUser>('User', userSchema);
