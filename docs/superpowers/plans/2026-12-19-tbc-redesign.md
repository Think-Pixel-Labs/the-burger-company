# The Burger Company Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a presentation-ready, offline-capable single-page flagship ordering website for The Burger Company with all 72 verified menu items, logo-matched visual system, interactive customization, persistent cart, 5% GST calculation, and demo checkout receipt.

**Architecture:** Zero-build classic browser scripts (`menu-data.js`, `order-logic.js`, `app.js`) paired with semantic `index.html`, token-driven `styles.css`, and locally saved official PNG/JPG assets in `assets/`. Pure data and business logic expose both `window.TBC_*` globals (works over `file://` and HTTP) and CommonJS exports so `node:test` verifies real production code with zero mocks.

**Tech Stack:** HTML5, CSS3 (custom properties, Grid, Flexbox), Vanilla JavaScript (ES2020+), Node 22 built-in `node:test` and `node:assert`, local static PNG/JPG assets.

**Spec:** `docs/superpowers/specs/2026-12-19-tbc-redesign-design.md`

## Global Constraints

- Exact menu fidelity: 72 items total (67 menu items + 5 add-ons) across 17 categories, prices in INR matching `TBC-MENU-NEW-BOTH-SIDE_11zon-1-scaled.jpg`.
- Logo-matched palette only: `#FBCB14` yellow, `#E5B400` hover, `#FFF5C2` soft wash, `#141210` charcoal, `#1F1B18` elevated charcoal, `#FFFDF5` cream, `#FFFFFF` white, `#E52020` pennant red accent, `#C41818` red fill for white text (`6.1:1`), `#1F7A36` veg green, `#B91C1C` non-veg red. Never put white text on yellow.
- Typography: `Barlow Condensed` (700/800/900 uppercase display) and `Barlow` (400/500/600/700 body, `tabular-nums` prices) with offline system fallbacks.
- Zero emojis used as structural UI icons; inline SVGs only (`aria-hidden="true"` beside visible text).
- Works offline via `file://` or static HTTP (classic `<script>` tags, no ES module imports, local `assets/` files, safe SVG `onerror` fallback).
- Accessibility: WCAG `4.5:1+` contrast, `>=44px` tap targets, `Escape` closes overlays and restores focus, `prefers-reduced-motion` respected, inline form validation with linked errors.
- No git repository exists in `/Users/vaibhavkeshari/Desktop/burger`; skip git commit steps.

## Review Focus

1. Pasta dual-diet filter: When filtering by `Veg` or `Non-Veg`, `White Sauce Pasta` and `Pink Sauce Pasta` must both stay visible and display their matching variant price (`₹219` Veg, `₹249` Non-Veg) rather than disappearing.
2. Corrupt or tampered `localStorage` (`tbc_cart_v1`): Malformed JSON, non-array payloads, negative quantities, or unknown item IDs must recover cleanly to a valid cart without throwing.
3. Add-on deduplication & meal key determinism: Adding the same burger with `[smoky-dip, cheese-slice]` vs `[cheese-slice, smoky-dip]` must merge into one cart line and increment quantity.
4. Checkout dining-mode validation: `Delivery` requires a non-empty address, whereas `Takeaway` and `Dine-In` accept orders without requiring a street address; phone must match `^[6-9]\d{9}$`.
5. Quantity clamping & zero-item cleanup: Decrementing quantity to `0` removes the line cleanly; incrementing clamps at `20` per line; GST rounds cleanly with `Math.round(subtotal * 0.05)`.

---

### Task 1: Download Official TBC Assets

**Files:**
- Create: `assets/*.png` (15 official images from `https://theburgercompany.co/wp-content/uploads/`)

**Interfaces:**
- Produces: Local files `logo.png`, `mr-bruno-banner.png`, `hero-burger.png`, `founder.png`, `crunchos.png`, `burger-classic.png`, `meal-box.png`, `pizza.png`, `wings.png`, `pasta.png`, `rice-bowl.png`, `mojito.png`, `cold-coffee.png`, `milkshake.png`, `waffle.png`.

- [ ] **Step 1: Download all 15 official images into `assets/`**
- [ ] **Step 2: Verify every file returns HTTP 200, non-zero byte size, valid PNG magic/dimensions via `sips`**
  Expected: All 15 files exist in `assets/` with valid pixel dimensions.

---

### Task 2: Menu Data Module (`menu-data.js`) + Data Integrity Tests

**Files:**
- Create: `tests/menu-data.test.mjs`
- Create: `menu-data.js`

**Interfaces:**
- Produces: `window.TBC_DATA` (and `module.exports` in Node) with:
  - `brand`: `{ name, tagline, foundedYear, city, founder, phone, franchiseEmail, supportEmail, gstRate: 0.05, mealUpgradePrice: 89, maxLineQty: 20, stats, reviews }`
  - `categories`: 17 objects `{ id, label, image, allowsAddOns, mealEligible }`
  - `addOns`: 5 objects `{ id, name, price, diet: 'veg' }`
  - `items`: 72 objects `{ id, name, categoryId, price, diet, spice, isNew, bestseller, mealEligible, allowsAddOns, image, description, variants? }`
  - Note: Multi-variant items (`chicken-popcorn`, `chicken-drumsticks`, `chicken-strips`, `white-sauce-pasta`, `pink-sauce-pasta`) store `price` equal to lowest variant price and `variants: [{ id, label, price, diet? }]`.

- [ ] **Step 1: Write failing test `tests/menu-data.test.mjs`** asserting 72 total items, 17 categories, 5 add-ons, 6 bestsellers, 4 reviews, zero duplicate IDs, exact price spot-checks for every category, exact 5 spicy items (`potato-65: 1`, `the-ghost-rider: 3`, `tandoori-paneer: 1`, `hot-chick: 1`, `chicken-65: 1`), multi-variant Pasta/Popcorn/Drumsticks/Strips structure, and every `item.image` / `category.image` exists in `assets/`.
- [ ] **Step 2: Run test to verify FAIL**
  Run: `node --test tests/menu-data.test.mjs`
  Expected: FAIL (`Cannot find module '../menu-data.js'`).
- [ ] **Step 3: Implement `menu-data.js`** with all 72 verified items, exact prices, short appetizing descriptions, reviews, stats, and brand info.
- [ ] **Step 4: Run test to verify PASS**
  Run: `node --test tests/menu-data.test.mjs`
  Expected: PASS.

---

### Task 3: Pure Ordering Logic (`order-logic.js`) + Unit Tests

**Files:**
- Create: `tests/order-logic.test.mjs`
- Create: `order-logic.js`

**Interfaces:**
- Consumes: `TBC_DATA` shapes from Task 2.
- Produces: `window.TBC_LOGIC` (and `module.exports` in Node) exporting:
  - `buildCartKey({ itemId, variantId, meal, addOnIds }) -> string`
  - `calculateLineUnitPrice(item, { variantId, meal, addOnIds }, data) -> number`
  - `calculateCartTotals(cart, data) -> { itemCount, subtotal, gst, grandTotal }`
  - `upsertCartItem(cart, entry, data) -> Array`
  - `updateCartQuantity(cart, key, nextQty) -> Array`
  - `parseCartStorage(raw, data) -> Array`
  - `resolveItemForDiet(item, dietFilter) -> { matches, activeVariant, displayPrice, displayDiet }`
  - `filterMenuItems(items, { category, diet, flag, query }) -> Array`
  - `validateCheckoutForm(values) -> { valid, errors }`
  - `validateFranchiseForm(values) -> { valid, errors }`
  - `generateOrderId(randomFn?) -> string`
  - `formatINR(amount) -> string`

- [ ] **Step 1: Write failing test `tests/order-logic.test.mjs`** covering all 5 Review Focus items plus meal upgrade (`+₹89`), add-on totals, GST rounding, search/category/flag filters, Veg/Non-Veg Pasta variant preselection, corrupt `localStorage` recovery, checkout validation per dining mode, franchise validation, `formatINR`, and `generateOrderId` format (`#TBC-XXXX`).
- [ ] **Step 2: Run test to verify FAIL**
  Run: `node --test tests/order-logic.test.mjs`
  Expected: FAIL (`Cannot find module '../order-logic.js'`).
- [ ] **Step 3: Implement `order-logic.js`** cleanly with pure functions and safe edge-case handling.
- [ ] **Step 4: Run test to verify PASS**
  Run: `node --test tests/order-logic.test.mjs`
  Expected: PASS.

---

### Task 4: Semantic HTML & Logo-Matched CSS (`index.html`, `styles.css`)

**Files:**
- Create: `index.html`
- Create: `styles.css`

**Interfaces:**
- Consumes: `assets/*.png`, `menu-data.js`, `order-logic.js`, `app.js`.
- Produces: Complete semantic DOM hooks (`#bestsellers-grid`, `#menu-grid`, `#category-pills`, `#menu-search`, `#diet-filters`, `#flag-filters`, `#menu-count`, `#cart-drawer`, `#cart-items`, `#cart-summary`, `#checkout-form`, `#receipt-view`, `#customizer-modal`, `#franchise-form`, `#toast-region`, `#reviews-grid`, `#stats-strip`) and responsive, accessible, print-ready CSS.

- [ ] **Step 1: Create `index.html`** with Google Fonts (`Barlow Condensed` + `Barlow`) with graceful fallback, accessible landmarks, inline SVG symbol sprite, all 6 page bands, Customizer Modal, Cart Drawer (Cart / Checkout / Receipt views), Toast region, and classic `<script>` tags (`menu-data.js`, `order-logic.js`, `app.js`).
- [ ] **Step 2: Create `styles.css`** with 3-layer CSS custom properties (`:root` tokens matching logo palette), food-first hero with organic yellow stamp backdrop, bold yellow bestseller rail, sticky filter toolbar, clean card grid with FSSAI marks, Mr. Bruno story band + dark KPI strip + reviews, dark franchise & footer, accessible modal/drawer animations, `prefers-reduced-motion`, print styles for receipt, and responsive breakpoints (`375px`, `768px`, `1024px`, `1440px`).
- [ ] **Step 3: Verify HTML/CSS structure** (balanced tags, zero missing IDs referenced later, zero hardcoded off-brand cyan/green leaks, `>=44px` tap targets).

---

### Task 5: DOM Controller (`app.js`) + Full Verification

**Files:**
- Create: `app.js`

**Interfaces:**
- Consumes: `window.TBC_DATA`, `window.TBC_LOGIC`, and DOM IDs from Task 4.
- Produces: Full interactive behavior across filters, search, customizer, cart persistence, dining modes, checkout validation, `#TBC-XXXX` receipt, print, franchise demo form, mobile nav, KPI count-up, SVG `onerror` image fallback, toast feedback, and keyboard focus management (`Escape` + restore focus).

- [ ] **Step 1: Implement `app.js`** using safe DOM construction/escaping, event delegation, pure `TBC_LOGIC` calls, and clean overlay focus handling.
- [ ] **Step 2: Run syntax checks and full Node test suite**
  Run: `node --check menu-data.js order-logic.js app.js && node --test tests/*.test.mjs`
  Expected: All checks exit 0 and all tests PASS.
- [ ] **Step 3: Verify static serving & asset HTTP 200**
  Serve workspace via temporary `python3 -m http.server`, curl `/`, `/styles.css`, `/menu-data.js`, `/order-logic.js`, `/app.js`, and all 15 `/assets/*.png` files, confirm HTTP 200 and expected byte sizes, then kill server cleanly.
- [ ] **Step 4: Verify DOM ID wiring, contrast math, and spec checklist** via a quick Node/Python script checking every `getElementById`/`querySelector` ID in `app.js` exists in `index.html`, zero emoji icons, contrast ratios `>=4.5:1`, and `prefers-reduced-motion` present.
