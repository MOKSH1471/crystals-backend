import { Schema, model, Document, Types } from 'mongoose';

export interface IInventoryLog extends Document {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  adjustment: number;     // Positive = stock added, negative = stock removed
  stockBefore: number;
  stockAfter: number;
  reason: string;
  adjustedBy?: Types.ObjectId; // User who made the change (admin/staff or system)
  orderId?: Types.ObjectId;    // Set for order-triggered decrements
  createdAt: Date;
}

const inventoryLogSchema = new Schema<IInventoryLog>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    adjustment: { type: Number, required: true },
    stockBefore: { type: Number, required: true },
    stockAfter: { type: Number, required: true },
    reason: { type: String, required: true, trim: true },
    adjustedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Audit log — no updates
  },
);

inventoryLogSchema.index({ productId: 1, createdAt: -1 });
inventoryLogSchema.index({ orderId: 1 });

export const InventoryLog = model<IInventoryLog>('InventoryLog', inventoryLogSchema);
