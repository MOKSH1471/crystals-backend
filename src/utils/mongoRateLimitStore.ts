import { Schema, model, Document } from 'mongoose';
import type { Store, Options, ClientRateLimitInfo } from 'express-rate-limit';

/**
 * MongoDB-backed store for express-rate-limit.
 * Uses only Mongoose — no extra dependencies, no known vulnerabilities.
 * Safe for multi-process / multi-instance deployments.
 *
 * Each limiter MUST be given a unique prefix (e.g. 'global', 'strict') so that
 * express-rate-limit v8's double-count guard doesn't fire when two limiters
 * are mounted on overlapping route paths (e.g. /api and /api/v1/auth).
 */

interface IRateLimit extends Document {
  key: string;
  totalHits: number;
  resetTime: Date;
}

const rateLimitSchema = new Schema<IRateLimit>(
  {
    key: { type: String, required: true, unique: true },
    totalHits: { type: Number, default: 0 },
    resetTime: { type: Date, required: true },
  },
  { versionKey: false },
);

// TTL index — MongoDB auto-deletes expired documents
rateLimitSchema.index({ resetTime: 1 }, { expireAfterSeconds: 0 });

const RateLimitRecord = model<IRateLimit>('RateLimit', rateLimitSchema);

export class MongoRateLimitStore implements Store {
  private windowMs: number;
  private readonly _storePrefix: string;

  /**
   * @param windowMs     The rate-limit window duration in milliseconds.
   * @param storePrefix  A unique string identifier for this limiter instance
   *                     (e.g. 'global', 'strict'). MUST differ between limiters
   *                     mounted on overlapping paths to avoid ERR_ERL_DOUBLE_COUNT.
   */
  constructor(windowMs: number, storePrefix: string) {
    this.windowMs = windowMs;
    this._storePrefix = storePrefix;
  }

  // Called by express-rate-limit to sync windowMs from its options object
  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  // Namespace each key under this limiter's unique prefix
  private prefixedKey(key: string): string {
    return `${this._storePrefix}:${key}`;
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const record = await RateLimitRecord.findOne({ key: this.prefixedKey(key) }).lean();
    if (!record) return undefined;
    return { totalHits: record.totalHits, resetTime: record.resetTime };
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const prefixed = this.prefixedKey(key);
    const resetTime = new Date(Date.now() + this.windowMs);

    const record = await RateLimitRecord.findOneAndUpdate(
      { key: prefixed },
      {
        $inc: { totalHits: 1 },
        $setOnInsert: { resetTime },
      },
      { upsert: true, returnDocument: 'after' },
    );

    return {
      totalHits: record!.totalHits,
      resetTime: record!.resetTime,
    };
  }

  async decrement(key: string): Promise<void> {
    await RateLimitRecord.updateOne({ key: this.prefixedKey(key) }, { $inc: { totalHits: -1 } });
  }

  async resetKey(key: string): Promise<void> {
    await RateLimitRecord.deleteOne({ key: this.prefixedKey(key) });
  }

  async resetAll(): Promise<void> {
    const escaped = this._storePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await RateLimitRecord.deleteMany({ key: new RegExp(`^${escaped}:`) });
  }
}
