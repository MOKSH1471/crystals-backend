# Backend PRD — Crystals For You (MERN Rebuild)

**Project:** crystalsforyou.in — crystal jewelry & wellness e-commerce
**Scope of this document:** Backend only (Express + TypeScript + MongoDB Atlas)
**Companion doc (not included here):** Frontend storefront + Admin panel PRD
**Reference framework:** Full-Stack Project Blueprint v2.2 (MERN + TypeScript, industry-agnostic)
**Status:** Pre-build — no code written yet

---

## 1. Product Summary

Crystals For You currently runs on WordPress/WooCommerce (Elementor + Hello Shoppable theme). Live catalog reference: bracelets & jewelry, gift & combos, healing crystals, pyrite collection, spiritual/meditation crystals, wealth & prosperity crystals. Nearly every product carries a strikethrough MRP + sale price. Reviews, blog, and a basic account system exist today.

The rebuild replaces this with a custom MERN storefront + admin panel. The backend must support:

- Public storefront APIs (browse, search, cart, checkout, orders, reviews)
- Full admin control: create/edit/delete products, set price & discount price, manage stock, manage categories, manage coupons, view/update orders, basic sales dashboard
- Secure payments via Razorpay
- Image handling via Cloudinary
- Auth for customers and staff/admins with distinct permissions

---

## 2. Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Runtime | Node.js | Use current Active LTS — verify via `node -v` / nodejs.org before install, don't hardcode |
| Framework | Express | Latest stable — verify via `npm show express version` |
| Language | TypeScript | Strict mode on |
| Database | MongoDB Atlas | Free/shared tier is enough at launch |
| ODM | Mongoose | Verify compatibility with driver version |
| Validation | Zod | Env vars + request bodies |
| Auth | Email/password (JWT) | Google OAuth optional, add later if wanted — not required for MVP |
| JWT | jsonwebtoken | Access 15m, refresh 7d |
| Password hashing | bcryptjs | Cost factor ≥ 10 |
| Payments | Razorpay Node SDK | Orders API + webhook signature verification |
| Image storage | Cloudinary | Signed upload from backend, or signed client upload for admin panel |
| Security headers | helmet | |
| CORS | cors | Explicit origin allowlist (storefront + admin panel domains) |
| Rate limiting | express-rate-limit | Stricter on auth + coupon-apply routes |
| NoSQL sanitize | express-mongo-sanitize | |
| Email | nodemailer | Order confirmation, password reset |
| Logging | winston | No secrets/PII in logs |
| Monitoring | @sentry/node | Optional at MVP, recommended before real traffic |
| Deploy: backend | Render / Railway | |
| Deploy: DB | MongoDB Atlas | IP allowlist configured |

**Before any `package.json` is written:** web-search each dependency for latest stable + CVE/advisory status, then confirm with `npm show <package> version`. Never copy version numbers from this PRD or any template — they are placeholders, not pins.

---

## 3. Repository Structure (Backend)

```
backend/
├── src/
│   ├── server.ts
│   ├── app.ts
│   ├── config/
│   │   ├── env.ts              # Zod-validated env, crash on bad config
│   │   └── db.ts
│   ├── middleware/
│   │   ├── requireAuth.ts
│   │   ├── validate.ts
│   │   ├── roleGuard.ts        # 'customer' | 'staff' | 'admin'
│   │   └── errorHandler.ts
│   ├── modules/
│   │   ├── auth/                # register, login, refresh, logout, password reset
│   │   ├── users/                # customer profile, addresses
│   │   ├── admins/                # staff/admin account management (admin-only)
│   │   ├── products/              # CRUD, search, filter
│   │   ├── categories/            # CRUD (Bracelets, Gift Combos, Healing Crystals, Pyrite, Spiritual, Wealth & Prosperity)
│   │   ├── coupons/                # discount codes, validation
│   │   ├── cart/                    # optional server-side cart (or client-only, see §6.7)
│   │   ├── orders/                    # checkout, order state machine, admin order mgmt
│   │   ├── payments/                    # Razorpay order creation + webhook handler
│   │   ├── reviews/                      # product reviews (post-purchase only)
│   │   └── inventory/                      # stock adjustment log (audit trail)
│   ├── services/
│   │   ├── email.service.ts
│   │   ├── razorpay.service.ts
│   │   └── cloudinary.service.ts
│   ├── utils/
│   │   ├── jwt.ts
│   │   ├── ownershipCheck.ts
│   │   └── tokenCompare.ts
│   └── types/
│       └── express.d.ts
├── postman/
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

Each `modules/<name>/` folder follows: `*.model.ts`, `*.schema.ts` (Zod), `*.service.ts`, `*.controller.ts`, `*.routes.ts`.

---

## 4. Environment Variables (`.env.example`)

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/crystalsforyou

JWT_ACCESS_SECRET=replace_with_64_char_hex
JWT_REFRESH_SECRET=replace_with_different_64_char_hex
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
CORS_ORIGINS=http://localhost:5173,http://localhost:5174

ENCRYPTION_KEY=replace_with_64_char_hex

# Razorpay
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASS=your_smtp_api_key
EMAIL_FROM=orders@crystalsforyou.in

SENTRY_DSN=
```

Frontend/admin `.env.example` files mirror the blueprint's pattern (`VITE_API_BASE_URL`, `VITE_RAZORPAY_KEY_ID` for checkout widget).

---

## 5. Data Models

### 5.1 User

```ts
{
  _id: ObjectId,
  name: string,
  email: string,           // unique, lowercase
  passwordHash: string,
  phone?: string,
  role: 'customer' | 'staff' | 'admin',   // default 'customer'
  addresses: [{
    label: string,          // "Home", "Work"
    line1: string, line2?: string,
    city: string, state: string, pincode: string,
    country: string,        // default 'India'
    isDefault: boolean
  }],
  refreshTokenHash?: string,
  failedLoginAttempts: number,
  lockedUntil?: Date,
  isDeleted: boolean,
  createdAt, updatedAt
}
```

- `role` drives `roleGuard`. Only `admin` can create/promote other `staff`/`admin` accounts. `staff` gets product/inventory/order access but not user management or store settings.
- Indexes: `email` unique, `role`.

### 5.2 Category

```ts
{
  _id: ObjectId,
  name: string,                 // "Bracelets & Jewellery"
  slug: string,                 // unique, url-safe
  description?: string,
  image?: { url: string, publicId: string },  // Cloudinary
  isActive: boolean,
  sortOrder: number,
  createdAt, updatedAt
}
```

Seed from live site's six categories: Bracelets & Jewellery, Gift & Combos, Healing Crystals, Pyrite Collection, Spiritual & Meditation Crystals, Wealth & Prosperity Crystals.

### 5.3 Product

```ts
{
  _id: ObjectId,
  name: string,
  slug: string,                     // unique
  description: string,              // rich text, sanitized on read via DOMPurify on frontend
  shortDescription?: string,
  categoryIds: [ObjectId],          // ref Category, supports multi-category like the live site
  sku: string,                      // unique
  price: number,                    // MRP, in paise (integer, never float)
  discountPrice?: number,           // sale price, in paise; must be < price when present
  discountPercent?: number,         // derived/stored for display, kept in sync on save
  currency: 'INR',
  stock: number,                    // units available
  lowStockThreshold: number,        // default e.g. 5, for admin alerts
  images: [{ url: string, publicId: string, alt?: string, sortOrder: number }],
  tags: string[],                   // e.g. "healing", "protection", "confidence"
  attributes: {                     // flexible product-specific metadata
    material?: string,
    stoneType?: string,
    chakra?: string,
    weight?: string,
    adjustable?: boolean
  },
  ratingAverage: number,            // denormalized, recalculated on review create/delete
  ratingCount: number,
  isActive: boolean,                // soft "published" toggle
  isDeleted: boolean,               // soft delete
  isFeatured: boolean,              // for homepage "Top Collection" / "New Collection" sections
  createdAt, updatedAt
}
```

- Business rule: `discountPrice` (if set) must be strictly less than `price`. Enforced in Zod schema + pre-save hook.
- Prices stored as integers in paise (₹1,799.00 → `179900`) to avoid float rounding errors — matches blueprint's e-commerce guidance.
- Text index on `name`, `description`, `tags` for search.
- Compound index on `categoryIds + isActive` for storefront filtering.

### 5.4 Coupon (Discount)

```ts
{
  _id: ObjectId,
  code: string,                     // unique, uppercase, e.g. "WELCOME10"
  type: 'percentage' | 'flat',
  value: number,                    // 10 (%) or amount in paise
  minOrderValue?: number,           // paise
  maxDiscountAmount?: number,       // cap for percentage coupons, paise
  usageLimit?: number,              // total redemptions allowed, null = unlimited
  usageLimitPerUser?: number,       // default 1
  usedCount: number,
  applicableCategoryIds?: [ObjectId],  // optional scoping
  applicableProductIds?: [ObjectId],
  startsAt?: Date,
  expiresAt?: Date,
  isActive: boolean,
  createdBy: ObjectId,               // admin/staff ref
  createdAt, updatedAt
}
```

This is the general "give a discount" mechanism for the admin panel — separate from per-product `discountPrice`, which is the always-on sale price shown on the storefront (mirrors the current site's strikethrough pricing pattern).

### 5.5 Order

```ts
{
  _id: ObjectId,
  orderNumber: string,               // human-readable, e.g. "CFY-000123"
  userId: ObjectId,                  // ref User
  items: [{
    productId: ObjectId,
    name: string,                    // snapshot at time of order
    image: string,                   // snapshot
    unitPrice: number,               // price actually paid per unit, paise
    quantity: number,
    subtotal: number
  }],
  shippingAddress: { /* same shape as User.addresses entry, snapshot */ },
  couponCode?: string,
  discountAmount: number,            // total discount applied, paise
  shippingFee: number,
  subtotal: number,
  total: number,                     // subtotal - discountAmount + shippingFee
  currency: 'INR',
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded',
  razorpay: {
    orderId?: string,
    paymentId?: string,
    signature?: string
  },
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded',
  statusHistory: [{ status: string, changedAt: Date, changedBy?: ObjectId, note?: string }],
  trackingNumber?: string,
  courierName?: string,
  isDeleted: boolean,
  createdAt, updatedAt
}
```

**Order state machine:**
`pending` → `confirmed` (on payment success) → `processing` → `shipped` → `delivered`
Alternate paths: `pending`/`confirmed` → `cancelled`; `confirmed`+ → `refunded`.
Only admin/staff can transition `status` manually (except the automatic `pending → confirmed` on verified payment). Every transition appends to `statusHistory`.

### 5.6 Review

```ts
{
  _id: ObjectId,
  productId: ObjectId,
  userId: ObjectId,
  orderId: ObjectId,                 // proof of purchase — review only allowed if order.status === 'delivered'
  rating: number,                    // 1–5
  comment?: string,
  isApproved: boolean,               // admin moderation before public display
  isDeleted: boolean,
  createdAt, updatedAt
}
```

### 5.7 Cart (server-side, optional — see §6.7 for the alternative)

```ts
{
  _id: ObjectId,
  userId: ObjectId,                  // one active cart per user
  items: [{ productId: ObjectId, quantity: number }],
  updatedAt
}
```

---

## 6. API Surface

All routes prefixed `/api/v1`. Response/error shapes follow the blueprint standard: `{ success, data }` / `{ success: false, error: { code, message, fields? } }`.

### 6.1 Auth (public)

| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | Customer signup — account is active immediately, no email verification step (opted out for now, see note below) |
| POST | `/auth/login` | Email/password login |
| POST | `/auth/refresh` | Rotate access token via HttpOnly refresh cookie |
| POST | `/auth/logout` | Clear refresh cookie + revoke |
| POST | `/auth/forgot-password` | Send reset email |
| POST | `/auth/reset-password` | Consume reset token |

> **Email verification — opted out for MVP.** `User` does not get an `isEmailVerified` field or a verification-token flow right now. `/auth/register` creates the account as immediately usable after signup. This keeps launch simpler and removes SMTP as a hard dependency for the signup path — `nodemailer` is still needed for password-reset and order-confirmation emails, so it isn't fully out of scope, just not gating registration. If verification is wanted later, it's an additive change: add `isEmailVerified: boolean` + `emailVerificationTokenHash` to the User model, a `POST /auth/verify-email` route, and a `requireVerifiedEmail` middleware on checkout — nothing else in this PRD needs to change to support it.

### 6.2 Users (auth required)

| Method | Route | Description |
|---|---|---|
| GET | `/users/me` | Current profile |
| PATCH | `/users/me` | Update name/phone |
| POST | `/users/me/addresses` | Add address |
| PATCH | `/users/me/addresses/:id` | Update address |
| DELETE | `/users/me/addresses/:id` | Remove address |
| GET | `/users/me/orders` | Own order history (paginated) |

### 6.3 Products (public read, admin/staff write)

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/products` | Public | List with `?category=&search=&minPrice=&maxPrice=&sort=&page=&limit=&featured=` |
| GET | `/products/:slug` | Public | Single product detail |
| POST | `/admin/products` | staff/admin | Create product |
| PATCH | `/admin/products/:id` | staff/admin | Update any field, incl. `price`, `discountPrice`, `stock`, `isActive` |
| DELETE | `/admin/products/:id` | admin | Soft delete |
| PATCH | `/admin/products/:id/stock` | staff/admin | Dedicated stock adjustment endpoint (writes to inventory log) |
| POST | `/admin/products/:id/images` | staff/admin | Upload/attach Cloudinary image(s) |
| DELETE | `/admin/products/:id/images/:imageId` | staff/admin | Remove image |

Business rule: setting `discountPrice` on a product is how "give a discount" on an individual item works from the admin panel — no code deploy needed, matches how the current WooCommerce site runs near-permanent sale pricing on most SKUs.

### 6.4 Categories (public read, admin write)

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/categories` | Public | List active categories |
| POST | `/admin/categories` | admin | Create |
| PATCH | `/admin/categories/:id` | admin | Update |
| DELETE | `/admin/categories/:id` | admin | Soft delete (blocked if products reference it and are active — return 409) |

### 6.5 Coupons

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/coupons/apply` | Customer | Validate code against current cart, returns discount amount |
| POST | `/admin/coupons` | staff/admin | Create |
| GET | `/admin/coupons` | staff/admin | List all |
| PATCH | `/admin/coupons/:id` | staff/admin | Update/deactivate |
| DELETE | `/admin/coupons/:id` | admin | Delete |

`/coupons/apply` validation order: exists → `isActive` → within `startsAt`/`expiresAt` → `minOrderValue` met → `usageLimit` not exceeded → `usageLimitPerUser` not exceeded for this user → scoping (category/product) matches cart contents. Return the specific reason on failure (still a generic 400, not information that aids abuse).

### 6.6 Orders & Payments

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/orders` | Customer | Create order from cart (status `pending`), returns order + triggers Razorpay order creation |
| POST | `/payments/razorpay/order` | Customer | Create Razorpay order for a given internal order |
| POST | `/payments/razorpay/verify` | Customer | Verify signature client-side callback, mark order `confirmed` |
| POST | `/payments/razorpay/webhook` | Razorpay (signed) | Server-to-server source of truth for payment status — see §7.2 |
| GET | `/orders/:id` | Customer (own) / staff/admin | Order detail |
| GET | `/admin/orders` | staff/admin | List all, filter by status/date/payment |
| PATCH | `/admin/orders/:id/status` | staff/admin | Transition order status, add tracking info |

### 6.7 Cart

Two viable approaches — recommend deciding before backend build starts:

- **A. Server-side cart (model in §5.7).** Persists across devices, needed if you want abandoned-cart email/recovery later. Adds `GET/POST/PATCH/DELETE /cart` endpoints.
- **B. Client-side cart only.** Cart lives in frontend state (localStorage/Zustand), sent as `items[]` directly to `POST /orders` at checkout. Simpler backend, no persistence across devices.

Given no cart-recovery requirement mentioned yet, **B is the leaner MVP choice** — backend only needs to validate cart items (price, stock, active status) at order-creation time. This PRD assumes B unless you want persistent carts.

### 6.8 Reviews

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/products/:id/reviews` | Public | Approved reviews only |
| POST | `/products/:id/reviews` | Customer | Only if a `delivered` order contains this product |
| PATCH | `/admin/reviews/:id/approve` | staff/admin | Moderate |
| DELETE | `/admin/reviews/:id` | staff/admin | Remove |

### 6.9 Admin Dashboard

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/admin/dashboard/summary` | staff/admin | Today/week/month revenue, order count, low-stock product count |
| GET | `/admin/dashboard/low-stock` | staff/admin | Products at/below `lowStockThreshold` |

---

## 7. Business Rules

1. **Inventory decrement** happens only when payment is confirmed (webhook or verified callback), never at order creation — prevents stock lock-up from abandoned checkouts. Use an atomic `findOneAndUpdate` with `stock: { $gte: quantity }` in the filter to prevent oversell under concurrent orders (optimistic locking pattern from blueprint).
2. **Razorpay is the source of truth.** The client-side verify callback (`/payments/razorpay/verify`) gives a fast UI response, but the **webhook** (`/payments/razorpay/webhook`) is what actually flips `paymentStatus` to `paid` and triggers stock decrement + confirmation email — verified independently via `RAZORPAY_WEBHOOK_SECRET` signature, never trusting the client callback alone.
3. **Price integrity at checkout.** `POST /orders` re-reads current `price`/`discountPrice`/`stock` from the database for every item — never trusts prices sent from the client. Reject if any item is `isActive: false`, `isDeleted: true`, or has insufficient stock.
4. **Role separation.** `admin`: full access including user/staff management, category delete, coupon delete. `staff`: product/inventory/order/coupon create-update, no user management, no destructive deletes. `customer`: own profile/orders/reviews only.
5. **Reviews require proof of purchase** — `orderId` must reference a `delivered` order owned by the reviewing user containing that `productId`.
6. **Soft delete everywhere** (`isDeleted: false` filter on all list/read queries) — matches blueprint pattern, keeps order history intact even if a product is later removed from the catalog.
7. **Discount precedence.** If both a product `discountPrice` and a coupon apply, coupon discount is calculated on the already-discounted line total, not the MRP — avoid stacking confusion; state this explicitly in the storefront's order summary UI (frontend concern, noted here for correctness).

---

## 8. Security Checklist (backend)

- [ ] All secrets in `.env`, none hardcoded; `.env*` in `.gitignore`, only `.env.example` committed
- [ ] Env validated via Zod at startup — crash on misconfiguration
- [ ] JWT access (15m) + refresh (7d, HttpOnly/Secure/SameSite=Strict cookie), rotation + reuse-detection revokes all sessions
- [ ] `bcryptjs` cost ≥ 10 for passwords
- [ ] `helmet`, explicit-origin `cors`, `express-mongo-sanitize`, `express-rate-limit` (strict on `/auth/*`, `/coupons/apply`, `/admin/*`)
- [ ] `assertOwnership()` on every customer-facing order/review/address controller — 404 not 403 on mismatch
- [ ] `roleGuard` on every `/admin/*` route — verified in tests, not just assumed from route naming
- [ ] Razorpay webhook signature verified with `crypto.timingSafeEqual`, raw body used for signature check (not parsed JSON)
- [ ] Cloudinary uploads: signed uploads only, file type/size validated server-side before accepting
- [ ] All list endpoints paginated (`?page&limit`), no unbounded queries
- [ ] Prices stored/compared as integers (paise) throughout — no floating-point money math
- [ ] Winston logging in production with no tokens/passwords/PII; Sentry scrubbing configured if used
- [ ] `npm audit` clean before each deploy; lockfile committed; CI uses `npm ci`
- [ ] `GET /health` (liveness) + `GET /ready` (Mongo connection check), excluded from strict rate limits

---

## 9. Open Decisions Before Build Starts

1. **Cart model** — confirm client-side-only (§6.7 option B, recommended) vs. persistent server cart.
2. **Shipping** — flat fee, free-above-threshold, or courier API integration? Affects `Order.shippingFee` logic.
3. **Google OAuth** — needed at launch, or email/password only for MVP?
4. **Staff accounts** — how many staff logins does the client need on day one, or is it just you two + the business owner as `admin`?
5. **Abandoned cart / email marketing** — out of scope for this PRD; flag if wanted so the cart model decision changes.
6. ~~Email verification on signup~~ — **resolved: opted out for now**, see note in §6.1.

---

## 10. Suggested Build Order

1. Auth + User model + role guard
2. Category CRUD (admin) + public list
3. Product CRUD (admin) + public list/detail/search — this unblocks frontend catalog work in parallel
4. Cloudinary image upload wired into product create/edit
5. Coupon CRUD + `/coupons/apply` validation
6. Order creation (price/stock re-validation) + Razorpay order + verify + webhook
7. Order status management (admin) + email notifications
8. Reviews (gated by delivered order)
9. Admin dashboard summary endpoints
10. Security pass against §8 checklist + Postman collection + `npm audit`

---

*This PRD covers backend scope only. Once the open decisions in §9 are confirmed, this can be broken into paste-ready Antigravity prompts per module (starting with Auth + Product, per the build order above) — say the word and I'll generate those next.*
