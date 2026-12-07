import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../modules/users/user.model';
import { Category } from '../modules/categories/category.model';
import { Product } from '../modules/products/product.model';
import { Coupon } from '../modules/coupons/coupon.model';
import { Order } from '../modules/orders/order.model';
import { Review } from '../modules/reviews/review.model';
import { InventoryLog } from '../modules/inventory/inventory.model';
import crypto from 'crypto';

import app from '../app';
import { Server } from 'http';

const BASE_URL = `http://localhost:${env.PORT}`;

let customerToken = '';
let adminToken = '';
let createdUserId = '';
let createdAddressId = '';
let createdCategoryId = '';
let createdProductId = '';
let createdProductSlug = '';
let createdCouponId = '';
let createdOrderId = '';
let createdRazorpayOrderId = '';
let createdReviewId = '';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
let serverInstance: Server | null = null;

function logPass(testName: string, detail?: string) {
  totalTests++;
  passedTests++;
  console.log(`  ✅ [PASS] ${testName} ${detail ? `(${detail})` : ''}`);
}

function logFail(testName: string, error: unknown) {
  totalTests++;
  failedTests++;
  console.error(`  ❌ [FAIL] ${testName}:`, error);
}

async function request(path: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = await response.json().catch(() => ({}));
  return { status: response.status, data, headers: response.headers };
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('🚀 RUNNING COMPLETE API INTEGRATION & DATABASE TEST SUITE');
  console.log('======================================================\n');

  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('📦 Connected to MongoDB Atlas successfully.');

    // Auto-start in-memory server if dev server isn't running
    serverInstance = app.listen(env.PORT);
    console.log(`🌐 Test server mounted on port ${env.PORT}.\n`);

    // ──────────────────────────────────────────────────────────────────────────
    // 1. HEALTH & READINESS
    // ──────────────────────────────────────────────────────────────────────────
    console.log('🔹 Category 1: System & Health');
    {
      const res = await request('/health');
      if (res.status === 200 && res.data.success) {
        logPass('GET /health', 'Liveness OK');
      } else {
        logFail('GET /health', res.data);
      }
    }
    {
      const res = await request('/ready');
      if (res.status === 200 && res.data.success && res.data.data.db === 'connected') {
        logPass('GET /ready', 'DB Readiness OK');
      } else {
        logFail('GET /ready', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. AUTH MODULE & USER DB VERIFICATION
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 2: Auth & User Accounts');
    const timestamp = Date.now();
    const customerEmail = `customer_${timestamp}@test.com`;
    const adminEmail = `admin_${timestamp}@test.com`;

    // Customer Register
    {
      const res = await request('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Customer',
          email: customerEmail,
          password: 'Password123!',
          phone: '9876543210',
        }),
      });
      if (res.status === 201 && res.data.success && res.data.data.accessToken) {
        customerToken = res.data.data.accessToken;
        createdUserId = res.data.data.user._id;

        // DB Verification
        const dbUser = await User.findById(createdUserId);
        if (dbUser && dbUser.email === customerEmail && dbUser.role === 'customer') {
          logPass('POST /auth/register', 'DB Record Verified & User Created');
        } else {
          logFail('POST /auth/register', 'DB Record mismatch');
        }
      } else {
        logFail('POST /auth/register', res.data);
      }
    }

    // Admin Register & Role Promotion in DB
    {
      const res = await request('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Admin',
          email: adminEmail,
          password: 'AdminPassword123!',
          phone: '9999999999',
        }),
      });
      if (res.status === 201 && res.data.success) {
        const adminId = res.data.data.user._id;
        // Directly promote role to admin in DB for testing admin routes
        await User.updateOne({ _id: adminId }, { role: 'admin' });
        
        // Re-login as Admin to get JWT with role 'admin'
        const loginRes = await request('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: adminEmail, password: 'AdminPassword123!' }),
        });

        if (loginRes.status === 200 && loginRes.data.success) {
          adminToken = loginRes.data.data.accessToken;
          logPass('POST /auth/login (Admin)', 'Promoted to Admin in DB & JWT Generated');
        } else {
          logFail('POST /auth/login (Admin)', loginRes.data);
        }
      } else {
        logFail('POST /auth/register (Admin)', res.data);
      }
    }

    // Customer Login
    {
      const res = await request('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: customerEmail, password: 'Password123!' }),
      });
      if (res.status === 200 && res.data.success) {
        logPass('POST /auth/login (Customer)', 'Credentials Verified');
      } else {
        logFail('POST /auth/login (Customer)', res.data);
      }
    }

    // Invalid Login Scenario
    {
      const res = await request('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: customerEmail, password: 'WrongPassword' }),
      });
      if (res.status === 401 && res.data.error.code === 'UNAUTHORIZED') {
        logPass('POST /auth/login (Invalid Password)', 'Rejected 401 UNAUTHORIZED');
      } else {
        logFail('POST /auth/login (Invalid Password)', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. USERS & ADDRESS MANAGEMENT
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 3: Users & Address Management');
    {
      const res = await request('/api/v1/users/me', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.status === 200 && res.data.data.email === customerEmail) {
        logPass('GET /users/me', 'Profile Fetched');
      } else {
        logFail('GET /users/me', res.data);
      }
    }

    // Add Address
    {
      const res = await request('/api/v1/users/me/addresses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          label: 'Home',
          line1: '101 Crystal Plaza',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
          country: 'India',
          isDefault: true,
        }),
      });
      if (res.status === 201 && res.data.success) {
        const addresses = res.data.data;
        createdAddressId = addresses[addresses.length - 1]._id;

        // DB Verification
        const dbUser = await User.findById(createdUserId);
        if (dbUser && dbUser.addresses.length > 0) {
          logPass('POST /users/me/addresses', 'Address Added & DB Updated');
        } else {
          logFail('POST /users/me/addresses', 'DB verification failed');
        }
      } else {
        logFail('POST /users/me/addresses', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. CATEGORIES & DB VERIFICATION
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 4: Categories');
    const categoryName = `Healing Crystals ${timestamp}`;
    {
      const res = await request('/api/v1/admin/categories', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: categoryName,
          description: 'Natural healing crystals',
          isActive: true,
          sortOrder: 1,
        }),
      });
      if (res.status === 201 && res.data.success) {
        createdCategoryId = res.data.data._id;

        // DB Verification
        const dbCat = await Category.findById(createdCategoryId);
        if (dbCat && dbCat.name === categoryName) {
          logPass('POST /admin/categories', 'Category Created & DB Verified');
        } else {
          logFail('POST /admin/categories', 'DB check failed');
        }
      } else {
        logFail('POST /admin/categories', res.data);
      }
    }

    // Public Get Categories
    {
      const res = await request('/api/v1/categories');
      if (res.status === 200 && res.data.success && Array.isArray(res.data.data)) {
        logPass('GET /categories', `Fetched ${res.data.data.length} Categories`);
      } else {
        logFail('GET /categories', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. PRODUCTS & CATALOG
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 5: Products Catalog');
    const productName = `Raw Pyrite Cluster ${timestamp}`;
    const productSku = `SKU-${timestamp}`;

    // Create Product (Admin)
    {
      const res = await request('/api/v1/admin/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: productName,
          description: 'Natural raw pyrite cluster for prosperity and wealth energy.',
          shortDescription: 'Pyrite cluster',
          categoryIds: [createdCategoryId],
          sku: productSku,
          price: 150000, // ₹1,500.00 in paise
          discountPrice: 120000, // ₹1,200.00 in paise
          stock: 50,
          lowStockThreshold: 5,
          tags: ['pyrite', 'wealth'],
          isActive: true,
          isFeatured: true,
        }),
      });
      if (res.status === 201 && res.data.success) {
        createdProductId = res.data.data._id;
        createdProductSlug = res.data.data.slug;

        // DB Verification
        const dbProd = await Product.findById(createdProductId);
        if (dbProd && dbProd.sku === productSku && dbProd.discountPercent === 20) {
          logPass('POST /admin/products', 'Product Created in DB (Discount % Auto-calculated: 20%)');
        } else {
          logFail('POST /admin/products', 'DB Verification failed');
        }
      } else {
        logFail('POST /admin/products', res.data);
      }
    }

    // Price Integrity Rule Check: discountPrice >= price (Should Fail with 400)
    {
      const res = await request('/api/v1/admin/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: `Invalid Price Product ${timestamp}`,
          description: 'Product with invalid pricing rule',
          categoryIds: [createdCategoryId],
          sku: `BAD-SKU-${timestamp}`,
          price: 100000,
          discountPrice: 150000, // Invalid: discount price > regular price
          stock: 10,
        }),
      });
      if (res.status === 400 && res.data.error.code === 'VALIDATION_ERROR') {
        logPass('POST /admin/products (Validation: discountPrice < price)', 'Rejected invalid price rule 400');
      } else {
        logFail('POST /admin/products (Validation: discountPrice < price)', res.data);
      }
    }

    // Stock Adjustment & Audit Log
    {
      const res = await request(`/api/v1/admin/products/${createdProductId}/stock`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          adjustment: 15,
          reason: 'Manual test shipment received',
        }),
      });
      if (res.status === 200 && res.data.success && res.data.data.stock === 65) {
        // DB Verification of Product & InventoryLog
        const dbProd = await Product.findById(createdProductId);
        const invLog = await InventoryLog.findOne({ productId: createdProductId });

        if (dbProd?.stock === 65 && invLog && invLog.adjustment === 15) {
          logPass('PATCH /admin/products/:id/stock', 'Stock Updated to 65 & Inventory Audit Log Written in DB');
        } else {
          logFail('PATCH /admin/products/:id/stock', 'DB verification failed for stock/log');
        }
      } else {
        logFail('PATCH /admin/products/:id/stock', res.data);
      }
    }

    // Get Product By Slug
    {
      const res = await request(`/api/v1/products/${createdProductSlug}`);
      if (res.status === 200 && res.data.success) {
        logPass('GET /products/:slug', 'Product Details Fetched by Slug');
      } else {
        logFail('GET /products/:slug', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 6. COUPONS & 7-STEP VALIDATION
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 6: Coupons & Validation');
    const couponCode = `TEST10_${timestamp}`;

    // Create Coupon (Admin)
    {
      const res = await request('/api/v1/admin/coupons', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          code: couponCode,
          type: 'percentage',
          value: 10, // 10%
          minOrderValue: 50000, // ₹500
          maxDiscountAmount: 20000, // ₹200
          usageLimit: 100,
          usageLimitPerUser: 1,
          isActive: true,
        }),
      });
      if (res.status === 201 && res.data.success) {
        createdCouponId = res.data.data._id;
        const dbCoupon = await Coupon.findById(createdCouponId);
        if (dbCoupon && dbCoupon.code === couponCode) {
          logPass('POST /admin/coupons', 'Coupon Created in DB');
        } else {
          logFail('POST /admin/coupons', 'DB verification failed');
        }
      } else {
        logFail('POST /admin/coupons', res.data);
      }
    }

    // Apply Coupon (Customer)
    {
      const res = await request('/api/v1/coupons/apply', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          code: couponCode,
          cartItems: [{ productId: createdProductId, quantity: 1, unitPrice: 120000 }],
          cartSubtotal: 120000,
        }),
      });
      if (res.status === 200 && res.data.success && res.data.data.discountAmount === 12000) {
        logPass('POST /coupons/apply', 'Coupon Validated (10% of 120,000 = 12,000 paise discount)');
      } else {
        logFail('POST /coupons/apply', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 7. ORDERS & CHECKOUT
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 7: Orders & State Machine');

    // Create Order
    {
      const res = await request('/api/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          items: [{ productId: createdProductId, quantity: 2 }],
          shippingAddress: {
            line1: '101 Crystal Tower',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
          },
          couponCode: couponCode,
        }),
      });
      if (res.status === 201 && res.data.success) {
        createdOrderId = res.data.data._id;
        const orderNumber = res.data.data.orderNumber;

        // DB Verification
        const dbOrder = await Order.findById(createdOrderId);
        if (dbOrder && dbOrder.orderNumber === orderNumber && dbOrder.status === 'pending') {
          logPass('POST /orders', `Order Created in DB (${orderNumber}) - Status: Pending`);
        } else {
          logFail('POST /orders', 'DB verification failed');
        }
      } else {
        logFail('POST /orders', res.data);
      }
    }

    // Get My Orders
    {
      const res = await request('/api/v1/orders/my', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.status === 200 && res.data.success && res.data.data.length > 0) {
        logPass('GET /orders/my', 'Customer Orders Listed');
      } else {
        logFail('GET /orders/my', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 8. PAYMENTS & WEBHOOK SOURCE OF TRUTH
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 8: Payments & Webhook Verification');

    // Create Razorpay Payment Order
    {
      const res = await request('/api/v1/payments/razorpay/order', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({ orderId: createdOrderId }),
      });
      if (res.status === 201 && res.data.success) {
        createdRazorpayOrderId = res.data.data.razorpayOrderId;
        logPass('POST /payments/razorpay/order', `Razorpay Order Generated: ${createdRazorpayOrderId}`);
      } else {
        logFail('POST /payments/razorpay/order', res.data);
      }
    }

    // Webhook Simulation (Authoritative Payment Confirmation & Stock Decrement)
    {
      const rawWebhookBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: `pay_${timestamp}`,
              order_id: createdRazorpayOrderId,
              status: 'captured',
            },
          },
        },
      });

      // Generate valid HMAC signature for webhook payload
      const hmacSignature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(Buffer.from(rawWebhookBody))
        .digest('hex');

      const res = await request('/api/v1/payments/razorpay/webhook', {
        method: 'POST',
        headers: {
          'X-Razorpay-Signature': hmacSignature,
        },
        body: rawWebhookBody,
      });

      if (res.status === 200 && res.data.received) {
        // DB Verification: Stock should be decremented from 65 to 63 (quantity = 2), order confirmed
        const dbOrder = await Order.findById(createdOrderId);
        const dbProd = await Product.findById(createdProductId);

        if (
          dbOrder?.status === 'confirmed' &&
          dbOrder?.paymentStatus === 'paid' &&
          dbProd?.stock === 63
        ) {
          logPass(
            'POST /payments/razorpay/webhook',
            'Webhook Signature Verified -> Stock Decremented (65->63) & Order Status Flipped to CONFIRMED in DB',
          );
        } else {
          logFail(
            'POST /payments/razorpay/webhook',
            `DB mismatch. Order status: ${dbOrder?.status}, Stock: ${dbProd?.stock}`,
          );
        }
      } else {
        logFail('POST /payments/razorpay/webhook', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 9. REVIEWS & PROOF OF PURCHASE GATING
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 9: Reviews & Moderation');

    // First attempt review before delivery -> Should Fail (403 FORBIDDEN)
    {
      const res = await request(`/api/v1/products/${createdProductId}/reviews`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          orderId: createdOrderId,
          rating: 5,
          comment: 'Great crystal!',
        }),
      });
      if (res.status === 403 && res.data.error.code === 'FORBIDDEN') {
        logPass('POST /products/:id/reviews (Pre-delivery Check)', 'Blocked non-delivered order review 403 FORBIDDEN');
      } else {
        logFail('POST /products/:id/reviews (Pre-delivery Check)', res.data);
      }
    }

    // Admin updates order status to 'delivered'
    {
      await Order.updateOne({ _id: createdOrderId }, { status: 'delivered' });
    }

    // Post review after delivery -> Should Succeed (201 Created)
    {
      const res = await request(`/api/v1/products/${createdProductId}/reviews`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          orderId: createdOrderId,
          rating: 5,
          comment: 'Authentic Pyrite cluster! Very fast delivery and excellent packaging.',
        }),
      });
      if (res.status === 201 && res.data.success) {
        createdReviewId = res.data.data._id;
        const dbReview = await Review.findById(createdReviewId);
        if (dbReview && dbReview.isApproved === false) {
          logPass('POST /products/:id/reviews (Delivered Order)', 'Review Created in DB (Moderation Pending)');
        } else {
          logFail('POST /products/:id/reviews (Delivered Order)', 'DB check failed');
        }
      } else {
        logFail('POST /products/:id/reviews (Delivered Order)', res.data);
      }
    }

    // Admin Approve Review -> Recalculates Product Rating Average in DB
    {
      const res = await request(`/api/v1/admin/reviews/${createdReviewId}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 200 && res.data.success) {
        const dbReview = await Review.findById(createdReviewId);
        const dbProd = await Product.findById(createdProductId);

        if (dbReview?.isApproved && dbProd?.ratingAverage === 5 && dbProd?.ratingCount === 1) {
          logPass(
            'PATCH /admin/reviews/:id/approve',
            'Review Approved in DB -> Product Rating Average Recalculated (5.0 stars, 1 review)',
          );
        } else {
          logFail('PATCH /admin/reviews/:id/approve', 'DB check failed');
        }
      } else {
        logFail('PATCH /admin/reviews/:id/approve', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 10. ADMIN DASHBOARD METRICS
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🔹 Category 10: Admin Dashboard');
    {
      const res = await request('/api/v1/admin/dashboard/summary', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 200 && res.data.success && res.data.data.today) {
        logPass(
          'GET /admin/dashboard/summary',
          `Aggregated Revenue & Order Stats Verified (Today Revenue: ₹${res.data.data.today.revenue / 100})`,
        );
      } else {
        logFail('GET /admin/dashboard/summary', res.data);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // CLEANUP TEST DATA IN DB
    // ──────────────────────────────────────────────────────────────────────────
    console.log('\n🧹 Cleaning up test database records...');
    await User.deleteMany({ email: { $in: [customerEmail, adminEmail] } });
    await Category.deleteOne({ _id: createdCategoryId });
    await Product.deleteOne({ _id: createdProductId });
    await Coupon.deleteOne({ _id: createdCouponId });
    await Order.deleteOne({ _id: createdOrderId });
    await Review.deleteOne({ _id: createdReviewId });
    await InventoryLog.deleteMany({ productId: createdProductId });
    console.log('✨ Cleanup complete.');

  } catch (err) {
    console.error('Fatal error during test execution:', err);
  } finally {
    if (serverInstance) serverInstance.close();
    await mongoose.disconnect();
    console.log('\n======================================================');
    console.log(`📊 TEST RESULTS SUMMARY:`);
    console.log(`   TOTAL TESTS PASSED: ${passedTests} / ${totalTests}`);
    console.log(`   TOTAL TESTS FAILED: ${failedTests} / ${totalTests}`);
    console.log('======================================================\n');
    process.exit(failedTests > 0 ? 1 : 0);
  }
}

void runTestSuite();
