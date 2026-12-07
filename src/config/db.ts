import mongoose from 'mongoose';
import { env } from './env';
import logger from '../utils/logger';

const RECONNECT_DELAY_MS = 5000;

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 20,   // Allow up to 20 concurrent DB operations — handles traffic spikes
      minPoolSize: 5,    // Keep 5 warm connections always alive — reduces cold-start latency
    });
    logger.info('✅ MongoDB connected');
  } catch (error) {
    logger.error('❌ MongoDB connection failed:', error);
    // Retry after delay instead of crashing — lets containers restart cleanly
    setTimeout(() => void connectDB(), RECONNECT_DELAY_MS);
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected');
}

/**
 * Runs a lightweight ping command against the DB.
 * Used by the /ready endpoint to verify the connection is truly alive.
 */
export async function pingDB(): Promise<void> {
  await mongoose.connection.db!.command({ ping: 1 });
}

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected — attempting reconnect...');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB reconnected');
});
