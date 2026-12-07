import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import mongoose from 'mongoose';

import { env } from './config/env';
import { pingDB } from './config/db';
import { errorHandler } from './middleware/errorHandler';
import { MongoRateLimitStore } from './utils/mongoRateLimitStore';

// Module routes
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import categoryRoutes from './modules/categories/category.routes';
import productRoutes from './modules/products/product.routes';
import couponRoutes from './modules/coupons/coupon.routes';
import orderRoutes from './modules/orders/order.routes';
import paymentRoutes from './modules/payments/payment.routes';
import reviewRoutes from './modules/reviews/review.routes';
import adminRoutes from './modules/admins/admin.routes';
import cookieParser from 'cookie-parser';

const app = express();

// ── Health / readiness (no auth, before rate limits) ─────────────────────────
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: { status: 'ok' } });
});

app.get('/ready', async (_req: Request, res: Response) => {
  const isConnected = mongoose.connection.readyState === 1;
  if (!isConnected) {
    res.status(503).json({ success: false, data: { status: 'not ready', db: 'disconnected' } });
    return;
  }
  try {
    // Real ping — verifies the DB is actually reachable, not just that the socket is open
    await pingDB();
    res.status(200).json({ success: true, data: { status: 'ready', db: 'connected' } });
  } catch {
    res.status(503).json({ success: false, data: { status: 'not ready', db: 'unreachable' } });
  }
});

// ── 1. Security headers ───────────────────────────────────────────────────────
app.use(helmet());

// ── 2. CORS — explicit origin allowlist only, never '*' with credentials ──────
const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim().replace(/\/+$/, ''));
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, Postman, health checks)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        // In development, automatically allow local network IPs (e.g. 192.168.x.x, 10.x.x.x)
        const isLocalNetwork = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin);
        if (env.NODE_ENV === 'development' && isLocalNetwork) {
          callback(null, true);
        } else {
          callback(new Error(`CORS: Origin ${origin} not allowed`));
        }
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ── 3. Raw body capture for Razorpay webhook signature verification ───────────
//    Must come BEFORE express.json() to capture the raw buffer
app.use(
  '/api/v1/payments/razorpay/webhook',
  express.raw({ type: 'application/json' }),
  (req: Request, _res, next) => {
    req.rawBody = req.body as Buffer;
    next();
  },
);

// ── 4. Cookie parsing (needed for refresh token HttpOnly cookie) ─────────────
app.use(cookieParser());

// ── 5. Body parsing (after raw body capture) ──────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── 6. NoSQL injection prevention (Express 5 compatible) ─────────────────────
app.use((req: Request, _res: Response, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  next();
});

// ── 7. HTTP request logging ───────────────────────────────────────────────────
// 'combined' in production gives Apache-style logs (IP, method, status, response time)
// 'dev' in development gives coloured, compact output
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── 8. Global rate limit — 100 req/min per IP ─────────────────────────────────
// MongoRateLimitStore persists counters in MongoDB — safe for multi-instance deployments
// 'global' prefix ensures this limiter's keys never collide with the strictLimiter's keys
const globalLimiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new MongoRateLimitStore(60_000, 'global'),
  message: { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' } },
});
app.use('/api', globalLimiter);

// ── 9. Strict rate limits on sensitive routes ─────────────────────────────────
const strictLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  skipSuccessfulRequests: true, // Only count failures — doesn't penalise normal users
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new MongoRateLimitStore(60_000, 'strict'),
  message: { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' } },
});
app.use('/api/v1/auth', strictLimiter);
app.use('/api/v1/coupons/apply', strictLimiter);
app.use('/api/v1/admin', strictLimiter);

// ── 10. API Routes ─────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
// Reviews are nested under products (/api/v1/products/:productId/reviews)
app.use('/api/v1/products/:productId/reviews', reviewRoutes);
app.use('/api/v1/admin', adminRoutes);

// Bug #6 fix — public config endpoint so the frontend reads the authoritative
// shipping fee and free-shipping threshold from env (no more frontend hardcoding).
app.get('/api/v1/config/shipping', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      shippingFee: env.SHIPPING_FEE,               // paise
      freeShippingAbove: env.FREE_SHIPPING_ABOVE,  // paise (0 = disabled)
    },
  });
});

// ── 11. Central error handler (always last) ───────────────────────────────────
app.use(errorHandler);

export default app;
