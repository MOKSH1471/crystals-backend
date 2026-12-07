# Crystal4u — Frontend Redesign PRD
**Golden & White Premium Theme · Motion-First E-commerce**

Version 1.0 · Prepared for Antigravity implementation

---

## 1. Context & Problem

The live site (crystal4u.in) is a stock Hostinger-builder template: no real product catalog, generic hero, no motion, no visual identity distinct from any other small e-commerce starter. The brand sells hand-finished gemstone/spiritual décor and jewellery (gem trees, pyramids, pyrite frames, bracelets, key chains, Selenite plates) — a category where **material, craft, and light** are the entire value proposition. The current site communicates none of that.

**Goal:** rebuild the frontend as a premium, motion-rich storefront in a **gold-on-white** identity that feels closer to a fine-jewellery or Ayurvedic-luxury brand than a generic Shopify template — while staying fast, accessible, and buildable by one dev + AI coding agent (Antigravity) in PRD → prompt → implement cycles, per the existing anti-slop workflow.

**Non-goals for v1:** backend/CMS architecture, payments, auth flows. This PRD is frontend/UI/motion scope only; assume a Node/MongoDB or headless API backing the product schema already in use.

---

## 2. Design References & What to Take From Each

| Reference | What to borrow | What to ignore |
|---|---|---|
| **dark.design** (curated gallery, not one site) | Not literal darkness — borrow the *execution quality* of the featured sites: full-bleed cinematic hero, confident single-message opening, restrained motion timed to scroll, generous negative space, editorial type scale (see basement.studio, GSAP.com, Osmo). | Dark backgrounds — our brand is gold-on-white, so we translate "cinematic confidence" into a light key, not a literal palette. |
| **ui.unlumen.com** | Component-level motion craft: magnetic buttons, shimmer/text-reveal on headings, tilt cards for product tiles, glow badges for "Featured"/"Low Stock", progressive blur on modals/drawers, count-up for stats (e.g. "500+ pieces shipped"). | Using it as a visual style — we only take interaction *patterns*, restyled entirely in gold/ivory. |
| **gradient.shapefactory.co** | Soft, organic gradient meshes as *background atmosphere only* — e.g. a faint warm-gold aurora behind the hero or section dividers, animated at low amplitude. | Loud, saturated gradients on cards/buttons — this is the #1 "AI slop" tell and is explicitly banned (see §8). |
| **bklit.com** | Confident, oversized typography treatment and layout rhythm; clean grid-based section transitions; scroll-triggered reveal pacing. | Its literal color/brand system. |
| **reactbits.dev** | Copy-paste React/TS/Tailwind source (not a dependency) for WebGL backgrounds, gallery/carousel patterns, and text-entrance effects — see §6a for the exact components mapped to this build. | Its **Buttons, Forms, and Loaders** categories are currently placeholder/incomplete (2/10 quality per component health status) — do not pull those; build buttons custom per §6 Unlumen patterns instead. |

---

## 3. Design Tokens

### 3.1 Color — "Antique Gold on Ivory"

| Token | Hex | Use |
|---|---|---|
| `--ivory-base` | `#FBF8F1` | Primary background |
| `--ivory-raised` | `#F3EEE1` | Card/section alt background |
| `--ink` | `#1E1A12` | Primary text (warm near-black, not pure #000) |
| `--stone-muted` | `#8A8172` | Secondary text, captions |
| `--gold-primary` | `#B08D42` | Primary accent — CTAs, active states, links |
| `--gold-bright` | `#E4C97A` | Highlight/shimmer, hover glow, foil accents |
| `--gold-deep` | `#7A5A24` | Pressed states, borders on dark-on-gold text |
| `--line-hairline` | `#E4DCC8` | Dividers, card borders (1px, never a shadow substitute) |
| `--success-sage` | `#6E7F5C` | In-stock / success states |
| `--alert-clay` | `#B5563A` | Low stock / error states (muted, not saturated red) |

**Rule:** no purple, no default blue-to-pink gradients, no glassmorphism panels. The only gradient permitted is the low-amplitude ivory→gold aurora mesh used sparingly as atmosphere (hero backdrop, footer backdrop) — max 8% opacity shift, never on interactive elements.

### 3.2 Typography

| Role | Typeface | Notes |
|---|---|---|
| Display (H1/H2, hero) | **Fraunces** (variable, optical size high, italic for accent words) | Warm, slightly ornamental serif — reads premium/spiritual without being cliché luxury-brand Didone. |
| Body | **General Sans** or **Inter** | Neutral, highly legible at small sizes for product specs. |
| Utility (SKU, price, labels, mono data) | **IBM Plex Mono** | Used only for SKU codes, weight (g), price digits in tables — signals "precision/craft" the way a jeweller's tag does. |

Type scale: hero H1 `clamp(2.75rem, 6vw, 5.5rem)`, section H2 `clamp(2rem, 4vw, 3.25rem)`, body `1rem/1.6`. Use Fraunces italic selectively on one accent word per headline (e.g. "Stones that *hold* their meaning") — not on every line.

### 3.3 Signature Element — "The Gold Thread"

A thin (1.5px) animated gold line that behaves like a **mala thread / vein of gold** running through the page: it draws itself in on scroll beneath section headers, connects category icons on the homepage grid, and traces the border of the active step in checkout. It's the one consistently bold motif — restrained everywhere else. This ties directly to the brand's own material (pyrite veins, gold-toned frames, thread-strung bracelets) rather than being decorative for its own sake.

---

## 4. Information Architecture

```
Home
├─ Shop (all products, filterable)
│   ├─ Gem Trees
│   ├─ Pyramids
│   ├─ Pyrite Frames
│   ├─ Raw Pyrites
│   ├─ Key Chains
│   ├─ Bracelets
│   ├─ Anklets
│   └─ Selenite Charging Plates
├─ Product Detail Page (PDP)
├─ Cart / Drawer
├─ About
├─ Contact
└─ Checkout
```

Category set (from provided catalog) — 8 top-level categories, 27 SKUs mapped at launch:

1. **Gem Trees** — Gem Tree
2. **Pyramids** — Shri Yantra Pyramid
3. **Pyrite Frames** — Seven Horses (Small), Shri Yantra, Gayatri Mantra, Vyapar Vriddhi, Lakshmi Kuber Yantra, Pyrite Owl, Large 7 Horse (25"×12")
4. **Raw Pyrites** — Pyrite Chunk
5. **Key Chains** — Lakshmi, Ganesh, Hanuman, Om, Shri Yantra
6. **Bracelets** — Amethyst, Tiger Eye, Rose Quartz, Pyrite, Money Magnet, Dhan Yog, Green Aventurine, Green Jade, Triple Protection
7. **Anklets** — Pyrite Anklet
8. **Selenite Charging Plates** — Selenite Charging Plate

Each PDP should surface the category's existing "Description" + "How to Place/Wear/Use" copy already written — this becomes the trust-building content block, not filler.

---

## 5. Page-by-Page Spec

### 5.1 Homepage

**Hero (full viewport, cinematic)**
- Full-bleed product macro shot (crystal cluster or pyrite frame close-up) with the ivory→gold aurora mesh as ambient backdrop behind/around it, not over it.
- H1 in Fraunces, staggered word-reveal on load (each word fades+rises 400ms apart, respects `prefers-reduced-motion` → fallback to simple fade).
- Subhead in body face, one sentence, plain language ("Hand-finished crystals, pyrite décor and blessed accessories — sourced, not mass-produced.")
- Primary CTA: magnetic button (cursor-attraction, ±8px max travel) — "Explore the Collection"
- Gold Thread motif draws in beneath the hero on scroll, leading the eye into the category grid.

**Category Grid** (8 categories)
- Tilt-on-hover cards (max 6° tilt, unlumen-style) with category name in Fraunces, one representative product image, item count.
- Not numbered (01/02/03) — categories aren't a sequence, so no ordinal markers per anti-slop rule.

**Signature Product Rail**
- Horizontal scroll-snap rail of 6–8 featured products, each card: image, name, price, "Add to cart" that appears on hover (not permanently visible — reduces visual noise).

**Craft/Trust Section**
- Short editorial block (bklit-style oversized type) on sourcing/finishing — 2–3 short claims, count-up stat if real numbers exist (e.g. years operating, pieces shipped) — never fabricate stats.

**Testimonial**
- Single large quote, not a carousel of 5 generic ones — one real testimonial (already have "My rose quartz bracelet feels like a daily hug" from Mia K.) set in Fraunces italic at large scale.

**Newsletter/Footer**
- Gold Thread reappears as a horizontal divider above footer. Footer stays simple: nav, contact, social, no gradient background.

### 5.2 Shop / Category Listing

- Sticky filter bar: category, stone type, chakra, price range — filters as pill toggles, gold outline → filled gold on active, not a jarring color swap.
- Grid of product cards (3–4 col desktop, 2 col tablet, 1 col mobile).
- Product card: image (hover = second angle or subtle zoom, 300ms ease), name, short description snippet, price, stock badge (glow badge component — sage for in stock, clay for low stock, using the shimmer/glow pattern from Unlumen restyled in brand color).
- Skeleton loaders (shimmer skeleton pattern) while fetching — never a blank flash.

### 5.3 Product Detail Page (PDP)

- Left: image gallery, pinch/drag zoom on mobile, thumbnail rail desktop.
- Right: Name, price (MRP struck through + sale price if applicable, in Plex Mono), stock indicator, Crystal Attributes table (Material / Stone Type / Chakra / Weight — Plex Mono values), tags as small gold-outline pills.
- Description tab + "How to Wear/Place/Use" tab — sourced directly from the category copy provided; this is real content, treat it as primary, not secondary collapsed text.
- Add-to-cart: glow button, adds with a small gold-thread trail animation arcing toward the cart icon (signature motif reappearing functionally, not just decoratively).
- Reduced-motion fallback: instant state change, no arc animation.

### 5.4 Cart Drawer

- Slide-in from right, progressive-blur backdrop (Unlumen pattern) rather than flat black overlay.
- Line items with quantity stepper, remove with undo toast (not instant silent deletion).
- Gold Thread traces the drawer's top edge as a subtile loading/progress indicator during checkout transition.

---

## 6. Component Inventory (map to Unlumen primitives, restyled)

| Component | Source pattern | Brand restyle |
|---|---|---|
| Magnetic Button | Unlumen Magnetic Button | Gold fill, ivory text, ±8px pull radius |
| Glow Badge | Unlumen Glowing Badge | Sage (in stock) / clay (low stock) / gold (featured) |
| Tilt Card | Unlumen Tilt Card | Category + product cards, max 6° |
| Shimmer Skeleton | Unlumen Shimmer Skeleton | Ivory base, gold shimmer sweep |
| Progressive Blur | Unlumen Progressive Blur | Cart drawer, modal backdrops |
| Text Reveal | Unlumen Text Reveal | Hero H1, section headers only — not body text |
| Count Up | Unlumen Count Up | Trust-section stats only, real numbers |
| Copy/Glow Button | Unlumen Copy Button / Glow Button | Add-to-cart, newsletter submit |

All components rebuilt from scratch in the project's own Tailwind config — do not literally import Unlumen's registry styling, only its interaction logic and timing curves.

---

## 6a. ReactBits Component Mapping

ReactBits ships each component as source you own (installable via `npx shadcn add @react-bits/<Name>-TS-TW` or copy-paste) — no runtime dependency on the site itself. Below is the exact mapping of ReactBits components to this build, restyled into the gold/ivory token set from §3. All are from the **Backgrounds**, **Animations**, **Components**, and **Text Animations** categories, which are production-quality; the Buttons/Forms/Loaders categories are excluded per §2.

| PRD Section | ReactBits Component | Use | Restyle Notes |
|---|---|---|---|
| Hero (§5.1) | **Aurora** (Backgrounds) | Replaces/implements the "ivory→gold aurora mesh" ambient backdrop specified in §5.1 — this is a direct, real component for that exact need. | Recolor shader uniforms to `--ivory-base` → `--gold-bright` at ≤8% opacity shift; cap animation amplitude per §7 Rule 3. |
| Hero headline (§5.1) | **BlurText** or **ShinyText** (Text Animations) | Staggered word-reveal on the H1, and a subtle gold shimmer sweep across the accent word set in Fraunces italic. | Use BlurText for the word-stagger entrance; ShinyText sparingly, on the single italic accent word only — not the full headline. |
| Hero CTA (§5.1) | **Magnet** (Animations) | Implements the "magnetic button" cursor-attraction behavior already specified — real component for that exact pattern, in place of a custom Unlumen-style rebuild. | Cap pull radius to ±8px per existing spec; gold fill / ivory text per §3. |
| Category Grid (§5.1) | **TiltedCard** (Components) | Direct implementation of the tilt-on-hover category cards already specified in §5.1 and §6. | Max 6° tilt (component default is higher — clamp it), category image + Fraunces label overlay. |
| Signature Product Rail (§5.1) | **CircularGallery** or **RollingGallery** (Components) | Alternative to a plain scroll-snap rail — a slow-rotating gallery of featured products gives the rail more presence without extra custom motion code. Use RollingGallery for a calmer, more premium feel; CircularGallery is more playful/kinetic. | Pause rotation on hover; respect `prefers-reduced-motion` by freezing to a static grid. |
| Trust/Stats Section (§5.1) | **CountUp** (Text Animations) | Direct implementation of the "Count Up" stat animation already specified — use only with real numbers per §8 anti-slop rule. | Style digits in Plex Mono per §3.2. |
| Product Card hover (§5.2) | **SpotlightCard** | Adds a cursor-following soft gold spotlight glow on product card hover, on top of the existing image-zoom hover spec — subtler alternative/complement to the tilt treatment used on category cards, so the two card types feel differentiated. | Spotlight color = `--gold-bright` at low opacity; disable on touch devices (no cursor). |
| Filter bar interaction (§5.2) | **GlareHover** (Animations) | Subtle glare sweep on filter pill hover/active state — reinforces the "metallic/gold" material language at a micro-interaction level. | Keep glare fast (~250ms) and low-intensity; this is a small accent, not a hero moment. |
| PDP gallery (§5.3) | **ImageTrail** (Animations) — optional | Cursor-trail effect across product gallery images on desktop only, evoking light catching a polished stone as the cursor moves. Optional/stretch — skip if it competes with the add-to-cart arc, which should remain the PDP's one orchestrated moment per §7 Rule 1. | Desktop-only, disabled on touch; keep trail opacity low so it reads as ambient, not gimmicky. |
| Cart drawer progress (§5.4) | *(custom-built, not ReactBits)* | The Gold Thread progress trace stays custom-built per §5.4 — no ReactBits component matches this signature-motif behavior closely enough to justify adapting one. | — |

**Install pattern** (per component, via shadcn CLI):
```
npx shadcn@latest add @react-bits/Aurora-TS-TW
npx shadcn@latest add @react-bits/TiltedCard-TS-TW
npx shadcn@latest add @react-bits/Magnet-TS-TW
```
Each lands as owned source in the repo — safe to hand-edit colors, timing, and props directly rather than fighting default styling.

---

## 7. Motion Principles

1. **One orchestrated moment per page**, not scattered effects — hero load sequence on Home, gallery-to-cart arc on PDP, filter-pill morph on Shop.
2. **60fps target on mid-range Android** — all animations GPU-accelerated (`transform`/`opacity` only), no animating `box-shadow`/`width`/`top`.
3. **No un-triggered looping animations** — the aurora mesh drifts, but at near-imperceptible amplitude (≤4% position shift over 12s) so it doesn't read as a spinning/pulsing loop.
4. **Full `prefers-reduced-motion` support** — every animation has a static fallback state, not just a shorter duration.
5. **Scroll-triggered, not scroll-jacked** — use IntersectionObserver-based reveals; never hijack native scroll behavior.

---

## 8. Anti-Slop Checklist (must pass before any screen ships)

- [ ] No emoji used as icons anywhere in UI
- [ ] No purple/violet gradients
- [ ] No default glassmorphism (blur+white/10 panel with no other identity)
- [ ] No un-triggered infinite loop animations
- [ ] No numbered markers (01/02/03) on non-sequential content (category grid, feature list)
- [ ] 60fps on mid-range Android — verified via DevTools performance panel
- [ ] Full `prefers-reduced-motion` fallback present and tested
- [ ] No fabricated stats/numbers in trust section
- [ ] Every gradient checked against the ivory/gold token set — no ad-hoc hex values
- [ ] No ReactBits Buttons/Forms/Loaders components used directly (placeholder-quality per §2) — buttons built custom per §6

---

## 9. Tech Notes for Antigravity Handoff

- Stack assumption: React + Vite/Next + Tailwind, GSAP or Framer Motion for orchestrated sequences (consistent with existing RPL/SyncFest/portfolio stack), Lenis for smooth scroll.
- Design tokens (§3) go into `tailwind.config` as custom colors/fontFamily before any component work starts.
- Build order recommendation: tokens → primitives (button, badge, card) → hero → category grid → PDP → cart drawer → checkout polish.
- Each component gets its own short Antigravity prompt referencing this PRD section number, per the existing PRD-then-prompt workflow — keep prompts scoped to one component/page at a time for cleaner diffs.

---

## 10. Open Questions Before Build

1. Do we have real product photography, or does the hero/PDP need placeholder-to-real swap planning?
2. Confirm whether checkout/payment is in scope for this pass or a separate PRD.
3. Confirm real trust-section numbers (years operating, orders shipped) before using Count Up — otherwise omit that section.

---

## 11. Frontend Architecture & State Management

Two concerns that §5–§9 don't cover: how state is owned, and what the site does once "Add to Cart" is more than a UI animation. Adapted for crystal4u's scope (single storefront, no separate admin app assumed for v1 — flag if that changes).

**State ownership split:**

| Concern | Owner | Persistence | Why |
|---|---|---|---|
| Product/category data, stock, price | Server state (TanStack Query or equivalent) | Query cache only | API is the source of truth — never let cart totals be calculated from stale client copies |
| Cart line items | Client store (Zustand or equivalent) | LocalStorage, versioned | Cart is legitimately client-owned until checkout |
| Cart drawer open/closed, filter-pill UI state | Client store | None | Pure presentation state |
| Coupon code (if used) | Client draft + server validation | Draft only, never trusted | Must be revalidated server-side on every cart change |
| Final payable total | Server response | No client authority | Prevents price tampering client-side |

**Routing:** category, sort, and pagination state belong in the URL (`/shop?category=bracelets&sort=price-asc`) so a filtered view is shareable and refresh-safe. PDP uses a stable slug (`/product/rose-quartz-bracelet`) while the backend still keys products by canonical ID/SKU.

**Cart refresh/reconciliation behavior** (this matters more than it looks — silent cart failures are a common trust-breaker):

| Situation on reload | Behavior |
|---|---|
| Product still available, price unchanged | Restore cart silently |
| Price changed since cart was built | Keep the line, show old vs. new price, require acknowledgement before checkout |
| Product now out of stock | Move to a disabled "Unavailable" section with a remove action; exclude from totals |
| Quantity now exceeds available stock | Clamp only after explaining why, let the customer pick a lower quantity |

---

## 12. Pricing UX (maps to the Basic Info / Pricing fields already defined)

This directly implements the field set already in use for the product schema (`MRP *`, `Sale Price`, `Stock *`, `Low Stock Threshold`):

- **Card and PDP price hierarchy:** current/sale price largest and highest-contrast (Plex Mono per §3.2), MRP smaller and struck through beside it, savings as a quiet supporting line ("You save ₹300") — never a loud red "SALE" sticker on every card. Reserve bold merchandising labels ("New", "Featured", using the Glow Badge pattern from §6) for genuinely distinct states, driven by the `Featured` field, not decorated onto every product.
- **Sale Price must be less than MRP** — enforce this as a display guard too: if data ever violates it (missing MRP, sale ≥ MRP), hide the savings line entirely rather than show a nonsensical or negative discount.
- **Stock states** map directly to UI states: `Stock > Low Stock Threshold` → plain "In stock"; `0 < Stock ≤ Low Stock Threshold` → clay-colored glow badge "Low stock — N left"; `Stock = 0` → "Out of stock", Add to Cart disabled, product still browsable (never delisted silently).

---

## 13. Cart, Checkout & Payment Flow

If checkout/payment is confirmed in scope (see §10 open question #2), the flow should be:

1. Customer reviews cart → taps "Checkout."
2. Frontend sends cart lines + address + any coupon to the backend for a **server-calculated order preview** — line prices, discount, shipping, final payable amount. The frontend never presents a payable total it calculated itself.
3. Backend creates the order and a payment-gateway order (e.g. Razorpay) with the authoritative amount.
4. Frontend opens the payment modal using the server-provided order ID only.
5. On payment callback, frontend sends the payment reference to the backend for verification — cart is **not** cleared on the client callback alone, only after backend confirmation.
6. Route to order confirmation once confirmed; route to a payment-pending state if confirmation is asynchronous, with a status-check path rather than prompting immediate repayment.

Payment UI states worth designing explicitly (each needs a real screen, not a spinner + hope): preparing payment, gateway open, customer closed the modal without paying (return to checkout, don't clear cart), payment failed, payment pending, payment verified.

---

## 14. Reviews & Trust (if in scope)

Treat reviews as a trust system, not a comment box. Eligibility should be backend-driven and explicit — never inferred client-side from order history in local storage:

- Review CTA only appears for products in a delivered/completed order tied to the logged-in customer.
- One review per eligible line item.
- "Verified purchase" renders only when the backend marks it verified.
- Empty state should invite action ("Be the first to share how you wear it") rather than a blank tab.

---

## 15. Cross-App States & Quality Bar

Every screen needs a designed state for each of: loading, empty, error, unauthorized, and conflict — not just the happy path. This is where "premium" is actually tested:

| State | Crystal4u example |
|---|---|
| Loading | Shimmer skeleton matching final card/PDP geometry (§6 component) |
| Empty | "No products match these filters" + suggested categories, not a dead end |
| Error | Retry action, cart/draft preserved, plain-language explanation |
| Conflict | Price or stock changed since the cart was built — see §11 reconciliation table |
| Unauthorized (if accounts exist) | Clear sign-in prompt, guest checkout path if supported |

Accessibility baseline (non-negotiable, not a stretch goal): semantic headings, full keyboard navigation, visible focus states, sufficient color contrast against the ivory base, alt text on every product image, and `prefers-reduced-motion` honored everywhere per §7.

---

## 16. Mobile-First Priorities

Crystal/jewellery is a highly visual, mobile-heavy purchase category — design mobile as the primary constraint, not a compressed desktop layout:

| Area | Mobile priority |
|---|---|
| Header | Compact wordmark, search, cart icon, simple menu sheet — not a dense desktop nav shrunk down |
| Shop/Category listing | 2-column grid with images large enough to judge stone texture; filters open as a bottom sheet |
| PDP | Swipeable gallery first, then title/price/stock, sticky Add-to-Cart bar once the primary CTA scrolls out of view |
| Cart | Full-width line items, large tap targets on the quantity stepper, one clear checkout CTA |
| Checkout | Single column, short sections, autofill-friendly inputs |

---

## 17. Revised Build Sequence

Supersedes the build order in §9 with the fuller scope from §11–§16:

1. Design tokens (§3) → primitives (button, badge, card) → typed API/data layer for products.
2. Storefront discovery path: home → shop/category → PDP → cart, wired to real or representative product data.
3. Checkout as an explicit state machine (§13) — preview, payment, verification, recovery states — before polishing anything else. Price-change reconciliation and payment failure handling are core architecture, not later polish.
4. Reviews (§14) and any account/order-history surfaces, since they depend on confirmed order semantics.
5. Cross-app states (§15) implemented alongside each happy-path screen, not retrofitted at the end.

---

## 18. Additional Open Questions (from architecture review)

- Guest checkout, or account required? Which features (reviews, order history) require sign-in?
- Do any products have variants (e.g. bracelet size/thread color) needing their own stock tracking, or is the current flat Basic-Info schema (MRP/Sale Price/Stock per SKU) sufficient for all 27 products?
- Is a separate admin panel in scope for this phase, or is catalog management handled outside the storefront app for now?
- Which payment gateway, and is server-side order preview/verification already part of the backend contract, or does that need to be specified separately?
