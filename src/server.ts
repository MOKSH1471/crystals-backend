import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import logger from './utils/logger';
import app from './app';

let server: ReturnType<typeof app.listen>;

async function start(): Promise<void> {
  await connectDB();

  server = app.listen(env.PORT, () => {
    logger.info(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
  });
}

// ── Graceful shutdown ─────────────────────────────────────────────────────────
async function shutdown(signal: string): Promise<void> {
  logger.warn(`${signal} received — shutting down gracefully`);
  // Terminate idle keep-alive sockets so server.close() callback fires promptly
  server.closeAllConnections();
  server.close(async () => {
    await disconnectDB();
    logger.info('Server closed');
    process.exit(0);
  });

  // Force exit after 10 seconds if graceful shutdown hangs
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

// Crash on unhandled promise rejections (do not silently swallow)
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
  process.exit(1);
});

void start();
