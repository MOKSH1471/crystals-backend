import { Schema, model } from 'mongoose';

/**
 * Atomic counter collection — used to generate sequential order numbers.
 * findOneAndUpdate with $inc is atomic in MongoDB — safe under any concurrency.
 */
interface ICounter {
  _id: string; // Counter name, e.g. 'orderNumber'
  seq: number;
}

const counterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { _id: false, versionKey: false },
);

export const Counter = model<ICounter>('Counter', counterSchema);
