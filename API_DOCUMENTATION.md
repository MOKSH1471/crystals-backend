# Crystals For You — Complete API Documentation

**Base URL:** `http://localhost:5000` (Local) / `https://api.crystalsforyou.in` (Production)  
**API Prefix:** `/api/v1`  
**Response Format:** Standardized JSON `{ success: boolean, data?: any, error?: { code, message, fields? } }`

---

## 1. Master Error Codes Reference

All error responses across the API strictly follow this shape:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message describing the error",
    "fields": {
      "fieldName": ["Validation error message"]
    }
  }
}
```

| HTTP Status | Error Code | Description / Trigger Scenario |
|---|---|---|
| **400** | `VALIDATION_ERROR` | Request body, query, or params failed Zod schema validation. Includes `fields` breakdown. |
| **400** | `INVALID_REQUEST` | Logically invalid request (e.g. negative stock adjustment, expired reset token). |
| **400** | `INVALID_COUPON` | Coupon validation failed (expired, inactive, min order not met, usage limit reached). |
| **400** | `INSUFFICIENT_STOCK` | Requested quantity exceeds available stock during order creation or checkout. |
| **400** | `PAYMENT_FAILED` | Client-side Razorpay payment signature verification failed. |
| **401** | `UNAUTHORIZED` | No JWT token provided in `Authorization` header. |
| **401** | `TOKEN_EXPIRED` | Access token expired. Client should call `POST /auth/refresh`. |
| **401** | `TOKEN_INVALID` | Token tampered with, invalid signature, or wrong secret. |
| **401** | `REFRESH_TOKEN_INVALID` | Refresh token cookie missing, expired, or reuse detected (all sessions revoked). |
| **401** | `ACCOUNT_LOCKED` | Account locked due to 5 consecutive failed login attempts (locked for 15 mins). |
| **403** | `FORBIDDEN` | User does not have the required role (`staff` or `admin`) or failed proof of purchase. |
| **404** | `NOT_FOUND` | Resource does not exist or does not belong to the requesting user (IDOR prevention). |
| **409** | `CONFLICT` | Resource already exists (duplicate email, SKU, category slug, coupon code, or review). |
| **429** | `RATE_LIMIT_EXCEEDED` | Exceeded rate limits (100 req/min global, 10 req/min on `/auth/*`, `/coupons/apply`, `/admin/*`). |
| **500** | `INTERNAL_ERROR` | Server error. Stack trace logged internally (Winston/Sentry); never exposed to client. |

---

## 2. System & Health Endpoints

### `GET /health`
- **Description:** Server liveness check. Used by hosting balancers.
- **Auth Required:** No
- **Rate Limited:** Excluded from strict rate limits.
- **Responses:**
  - `200 OK`: `{"success": true, "data": {"status": "ok"}}`

### `GET /ready`
- **Description:** Server readiness check. Verifies database connectivity.
- **Auth Required:** No
- **Responses:**
  - `200 OK`: `{"success": true, "data": {"status": "ready", "db": "connected"}}`
  - `503 Service Unavailable`: `{"success": false, "data": {"status": "not ready", "db": "disconnected"}}`

### `GET /api/v1/config/shipping`
- **Description:** Returns the authoritative shipping fee configuration from the server environment. The frontend **must** use this to display consistent totals (never hardcode fee constants in the UI).
- **Auth Required:** No
- **Rate Limited:** Global (100 req/min).
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "shippingFee": 9900,
      "freeShippingAbove": 99900
    }
  }
  ```
  - `shippingFee`: Standard shipping charge in **paise**. Applied when subtotal < `freeShippingAbove`.
  - `freeShippingAbove`: Subtotal threshold in **paise** above which shipping is free. `0` means free shipping is disabled.

---

## 3. Auth Module (`/api/v1/auth`)

### `POST /auth/register`
- **Description:** Registers a new customer account. Returns access token & sets HttpOnly refresh cookie.
- **Auth Required:** No
- **Request Body:**
  ```json
  {
    "name": "Moksh Desai",
    "email": "customer@crystalsforyou.in",
    "password": "CustomerPass123",
    "phone": "9876543210"
  }
  ```
- **Responses & Scenarios:**
  - `201 Created`: Signup successful. Returns access JWT in body + sets `refreshToken` HttpOnly cookie.
  - `400 Bad Request` (`VALIDATION_ERROR`): Weak password, invalid email format.
  - `409 Conflict` (`CONFLICT`): Email is already registered.

### `POST /auth/login`
- **Description:** Authenticates customer or admin.
- **Auth Required:** No
- **Request Body:**
  ```json
  {
    "email": "customer@crystalsforyou.in",
    "password": "CustomerPass123"
  }
  ```
- **Responses & Scenarios:**
  - `200 OK`: Login successful. Returns `accessToken` + user profile object + sets `refreshToken` cookie.
  - `401 Unauthorized` (`UNAUTHORIZED`): Wrong password or unregistered email.
  - `401 Unauthorized` (`ACCOUNT_LOCKED`): Account locked due to 5 consecutive failures. Indicates minutes remaining.

### `POST /auth/refresh`
- **Description:** Generates a new 15-minute access token using the HttpOnly refresh cookie.
- **Auth Required:** Cookie (`refreshToken`)
- **Responses & Scenarios:**
  - `200 OK`: `{"success": true, "data": {"accessToken": "eyJhbGci..."}}`
  - `401 Unauthorized` (`REFRESH_TOKEN_INVALID`): Missing/expired cookie or **token reuse detected** (revokes all active user sessions).

### `POST /auth/logout`
- **Description:** Clears refresh cookie and invalidates token hash on server.
- **Auth Required:** Yes (`Authorization: Bearer <accessToken>`)
- **Responses:**
  - `200 OK`: `{"success": true, "data": {"message": "Logged out successfully"}}`

### `POST /auth/forgot-password`
- **Description:** Triggers password reset email via SMTP.
- **Request Body:** `{"email": "customer@crystalsforyou.in"}`
- **Responses:**
  - `200 OK`: Always returns success to prevent email enumeration attacks.

### `POST /auth/reset-password`
- **Description:** Consumes reset token and sets new password.
- **Request Body:** `{"token": "raw_hex_token", "password": "NewPassword123"}`
- **Responses & Scenarios:**
  - `200 OK`: Password updated successfully.
  - `400 Bad Request` (`INVALID_REQUEST`): Token is invalid or expired (> 1 hour).

---

## 4. Users Module (`/api/v1/users`)

### `GET /users/me`
- **Auth Required:** Yes
- **Responses:**
  - `200 OK`: Returns current profile & address list.
  - `401 Unauthorized`: Token missing or expired.

### `PATCH /users/me`
- **Auth Required:** Yes
- **Request Body:** `{"name": "Moksh Desai (Updated)", "phone": "9988776655"}`
- **Responses:**
  - `200 OK`: Updated profile.

### `POST /users/me/addresses`
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "label": "Home",
    "line1": "101, Crystals Tower, MG Road",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "country": "India",
    "isDefault": true
  }
  ```
- **Responses & Scenarios:**
  - `201 Created`: Address added. Unsets previous default address if `isDefault: true`.
  - `400 Bad Request` (`VALIDATION_ERROR`): Invalid pincode (must be 6 digits).

### `DELETE /users/me/addresses/:id`
- **Auth Required:** Yes
- **Responses:**
  - `200 OK`: Address removed.
  - `404 Not Found`: Address ID not found in user's address list.

---

## 5. Categories Module (`/api/v1/categories` & `/api/v1/admin/categories`)

### `GET /categories`
- **Description:** Lists all published categories sorted by `sortOrder`.
- **Auth Required:** No
- **Responses:**
  - `200 OK`: List of category objects.

### `POST /admin/categories`
- **Minimum Role:** `admin`
- **Request Body:** `{"name": "Healing Crystals", "description": "Natural stones", "sortOrder": 1}`
- **Responses:**
  - `201 Created`: Category created. Auto-generates URL-safe `slug`.
  - `403 Forbidden`: User role is `customer` or `staff`.
  - `409 Conflict`: Category slug already exists.

### `DELETE /admin/categories/:id`
- **Minimum Role:** `admin`
- **Responses & Scenarios:**
  - `200 OK`: Soft deleted category (`isDeleted: true`).
  - `409 Conflict`: Blocked! Active products still reference this category.

---

## 6. Products Catalog (`/api/v1/products` & `/api/v1/admin/products`)

### `GET /products`
- **Description:** Storefront search & list with pagination and filtering.
- **Query Params:**
  - `?page=1&limit=20` (Pagination)
  - `?category=healing-crystals` (Slug or Category ID)
  - `?search=Pyrite` (Full-text search on name, description, tags)
  - `?minPrice=50000&maxPrice=200000` (In paise: ₹500 to ₹2,000)
  - `?sort=price_asc | price_desc | newest | rating | popular`
  - `?featured=true` (Homepage collection filter)
- **Responses:**
  - `200 OK`: Returns `{ success: true, data: [...], pagination: { total, page, limit, totalPages } }`.

### `POST /admin/products`
- **Minimum Role:** `staff` or `admin`
- **Request Body:**
  ```json
  {
    "name": "Raw Pyrite Fools Gold Cluster",
    "description": "Natural raw Pyrite cluster for wealth & abundance.",
    "shortDescription": "Pyrite cluster for wealth",
    "categoryIds": ["64a1b2c3d4e5f6a7b8c9d0e1"],
    "sku": "PYR-CLS-001",
    "price": 179900,
    "discountPrice": 129900,
    "stock": 25,
    "lowStockThreshold": 5,
    "tags": ["pyrite", "wealth", "abundance"],
    "attributes": {
      "material": "Pyrite",
      "chakra": "Solar Plexus",
      "weight": "250g"
    },
    "isActive": true,
    "isFeatured": true
  }
  ```
- **Responses & Scenarios:**
  - `201 Created`: Product created. Prices stored as integer paise (`179900` = ₹1,799.00). Auto-calculates `discountPercent: 28%`.
  - `400 Bad Request` (`VALIDATION_ERROR`): `discountPrice` is greater than or equal to `price` (enforced by Zod & Mongoose hook).
  - `409 Conflict`: SKU or product name already exists.

### `PATCH /admin/products/:id/stock`
- **Description:** Stock adjustment endpoint. Writes an audit entry to `InventoryLog`.
- **Minimum Role:** `staff` or `admin`
- **Request Body:** `{"adjustment": 10, "reason": "New shipment from supplier"}`
- **Responses:**
  - `200 OK`: Returns updated stock number.
  - `400 Bad Request`: Adjustment would result in negative stock.

### `POST /admin/products/:id/images`
- **Description:** Uploads product image directly to Cloudinary.
- **Minimum Role:** `staff` or `admin`
- **Request:** `multipart/form-data` with `image` file field.
- **Responses & Scenarios:**
  - `201 Created`: Uploaded to Cloudinary, applies auto-quality optimization, and appends to product images array.
  - `400 Bad Request`: File size > 5 MB or unsupported MIME type (only JPEG, PNG, WEBP allowed).

---

## 7. Coupons & Discounts (`/api/v1/coupons` & `/api/v1/admin/coupons`)

### `POST /coupons/apply`
- **Description:** Validates a coupon code against cart items before checkout.
- **Auth Required:** Customer
- **Request Body:**
  ```json
  {
    "code": "WELCOME10",
    "cartItems": [
      { "productId": "64a1b2c3d4e5f6a7b8c9d0e1", "quantity": 1 }
    ]
  }
  ```
- **7-Step Validation Chain Failures (`400 INVALID_COUPON`):**
  1. Code does not exist.
  2. Coupon `isActive: false`.
  3. Outside `startsAt` / `expiresAt` date range.
  4. Cart subtotal is below `minOrderValue`.
  5. Global `usageLimit` reached.
  6. Per-user `usageLimitPerUser` limit reached for this customer.
  7. Scoping mismatch (coupon not applicable to items in cart).
- **Responses:**
  - `200 OK`: Returns `{ code, type, discountAmount, cartSubtotal, finalAmount }`.

---

## 8. Orders & Checkout (`/api/v1/orders`)

### `POST /orders`
- **Description:** Creates an order from cart items in `pending` status.
- **Auth Required:** Customer
- **Request Body:**
  ```json
  {
    "items": [
      { "productId": "64a1b2c3d4e5f6a7b8c9d0e1", "quantity": 1 }
    ],
    "shippingAddress": {
      "line1": "101, Crystals Tower, MG Road",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001",
      "country": "India"
    },
    "couponCode": "WELCOME10"
  }
  ```
- **Business Rules:**
  - Prices are **re-verified from database** (never trusts prices sent from client).
  - Stock is **NOT decremented here** — decremented only upon confirmed payment via webhook to prevent inventory lock-up.
- **Responses & Scenarios:**
  - `201 Created`: Order generated with human-readable order number e.g. `CFY-000123`.
  - `400 Bad Request` (`INSUFFICIENT_STOCK`): Requested item quantity exceeds available stock.

### `GET /orders/:id`
- **Auth Required:** Yes
- **IDOR Protection:** Customer can ONLY view their own orders (`assertOwnership` returns `404 Not Found` if user ID doesn't match). Staff/Admin can view any order.

---

## 9. Payments (Razorpay) (`/api/v1/payments`)

### `POST /payments/razorpay/order`
- **Description:** Initializes Razorpay order for an internal order.
- **Request Body:** `{"orderId": "64a1b2c3d4e5f6a7b8c9d0e1"}`
- **Responses:**
  - `201 Created`: Returns `{ razorpayOrderId: "order_123", amount: 129900, currency: "INR" }`.

### `POST /payments/razorpay/verify`
- **Description:** Client-side callback signature verification and immediate order confirmation (atomic inventory decrement, coupon tally, status transition to `confirmed` & `paymentStatus: paid`, and confirmation email).
- **Request Body:** `{"razorpayOrderId": "order_123", "razorpayPaymentId": "pay_123", "razorpaySignature": "hash"}`
- **Responses:**
  - `200 OK`: `{"success": true, "data": {"verified": true}}`
  - `400 Bad Request` (`PAYMENT_FAILED`): HMAC signature mismatch.

### `POST /payments/razorpay/webhook`
- **Description:** Authoritative Server-to-Server Webhook.
- **Auth:** Verified via `X-Razorpay-Signature` HMAC SHA256 against **raw request body**.
- **Action on `payment.captured`:**
  1. Atomic stock decrement using `{ stock: { $gte: quantity } }` (prevents overselling).
  2. Increments coupon `usedCount`.
  3. Transitions order status to `confirmed` and `paymentStatus: paid`.
  4. Triggers HTML order confirmation email via Nodemailer (SMTP).
- **Responses:**
  - `200 OK`: `{"received": true}`
  - `401 Unauthorized`: Invalid webhook signature.

---

## 10. Reviews Module (`/api/v1/products/:productId/reviews` & `/api/v1/admin/reviews`)

### `POST /products/:productId/reviews`
- **Description:** Submits product review.
- **Auth Required:** Customer
- **Proof of Purchase Enforcement:**
  - User MUST have a `delivered` order containing the target `productId`.
  - One review per user per order item.
- **Responses & Scenarios:**
  - `201 Created`: Review submitted in `isApproved: false` state.
  - `403 Forbidden`: User has no delivered order for this product.
  - `409 Conflict`: User has already reviewed this product for this order.

### `PATCH /admin/reviews/:id/approve`
- **Minimum Role:** `staff` or `admin`
- **Responses:**
  - `200 OK`: Approves review (`isApproved: true`) and automatically recalculates the product's `ratingAverage` and `ratingCount` via aggregation pipeline.

---

## 11. Admin Dashboard (`/api/v1/admin/dashboard`)

### `GET /admin/dashboard/summary`
- **Minimum Role:** `staff` or `admin`
- **Responses:**
  - `200 OK`: Returns aggregated metrics:
    ```json
    {
      "success": true,
      "data": {
        "today": { "revenue": 450000, "orderCount": 3 },
        "week": { "revenue": 2850000, "orderCount": 19 },
        "month": { "revenue": 11200000, "orderCount": 78 },
        "lowStockCount": 4,
        "pendingOrders": 2
      }
    }
    ```

### `GET /admin/dashboard/low-stock`
- **Minimum Role:** `staff` or `admin`
- **Responses:**
  - `200 OK`: Returns all active products where `stock <= lowStockThreshold`.

---

## 12. Payments Module (`/api/v1/payments`)

### `POST /payments/razorpay/order`
- **Description:** Creates a Razorpay order for an existing internal order. Also accepts orders with `paymentStatus: 'failed'` — allowing the user to retry a failed payment without creating a duplicate order (resets `paymentStatus` back to `'pending'`).
- **Auth Required:** Customer (JWT)
- **Request Body:**
  ```json
  { "orderId": "648a..." }
  ```
- **Behaviour:**
  - Checks ownership: `order.userId` must match the authenticated user.
  - Accepts `paymentStatus: 'pending' | 'failed'` and `status: 'pending'` — any other state returns 404.
  - When retrying a failed order: resets `paymentStatus → 'pending'` and writes a new `razorpay.orderId`.
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "razorpayOrderId": "order_xxx",
      "amount": 99900,
      "currency": "INR",
      "keyId": "rzp_test_xxx"
    }
  }
  ```
- **Errors:**
  - `404 NOT_FOUND`: Order does not exist, belongs to another user, or is in an ineligible state.

---

### `POST /payments/razorpay/verify`
- **Description:** Verifies the client-side Razorpay payment signature and marks the order as paid. This is a **fast feedback path** — the webhook is the authoritative source of truth.
- **Auth Required:** Customer (JWT)
- **Request Body:**
  ```json
  {
    "razorpayOrderId": "order_xxx",
    "razorpayPaymentId": "pay_xxx",
    "razorpaySignature": "hex_signature"
  }
  ```
- **Behaviour:**
  1. Verifies HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET` (timing-safe comparison).
  2. **Ownership check:** Confirms the order's `userId` matches the authenticated caller — prevents cross-user verification.
  3. Atomically transitions order to `paymentStatus: 'paid', status: 'confirmed'` using a single `findOneAndUpdate` with `paymentStatus: { $ne: 'paid' }` guard (race-condition safe).
  4. Decrements stock, increments coupon usage, sends confirmation email.
  5. If stock decrement fails (item sold out between order creation and payment), sets `hasStockIssue: true` on the order — admin is alerted but the order is still confirmed.
- **Idempotent:** Calling it twice on the same order is safe — the second call is a no-op.
- **Response `200 OK`:**
  ```json
  { "success": true, "data": { "verified": true } }
  ```
- **Errors:**
  - `400 PAYMENT_FAILED`: HMAC signature invalid.
  - `403 FORBIDDEN`: Order belongs to a different user.
  - `404 NOT_FOUND`: No order found for the given `razorpayOrderId`.

---

### `POST /payments/razorpay/webhook`
- **Description:** Razorpay server-to-server webhook. **Source of truth** for payment status. Must be registered in the Razorpay dashboard with the correct `RAZORPAY_WEBHOOK_SECRET`.
- **Auth Required:** No (signature verified internally using raw body HMAC-SHA256).
- **Headers:** `x-razorpay-signature: <hmac_hex>`
- **Content-Type:** `application/json` (raw body — NOT parsed JSON)
- **Handled Events:**
  - `payment.captured` → Calls the same `processSuccessfulPayment` as `/verify`. Idempotent.
  - `payment.failed` → Sets `paymentStatus: 'failed'`, appends failure note to `statusHistory`. Does NOT overwrite a paid order.
- **Response `200 OK`:** `{ "received": true }` — Razorpay requires a 200 to acknowledge delivery.
- **Errors:**
  - `400`: Missing `x-razorpay-signature` header.
  - `401 UNAUTHORIZED`: Webhook signature mismatch.

---

### Order `hasStockIssue` Flag (Admin Awareness)

When `POST /payments/razorpay/verify` or the `payment.captured` webhook successfully marks an order paid, but stock decrement fails for one or more items (item was concurrently sold out), the order document is updated with:

```json
{ "hasStockIssue": true }
```

- The admin orders list shows a **⚠️ Stock Issue** badge next to the order number.
- The admin order detail page shows a red alert banner.
- The order is still `confirmed` and the customer receives their confirmation email.
- Admin must manually review and adjust inventory via `PATCH /admin/products/:id/stock`.
