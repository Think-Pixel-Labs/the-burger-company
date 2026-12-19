# The Burger Company — Redesign & Interactive Ordering Website Spec

Date: 2026-12-19
Status: Draft for user review
Target Workspace: `/Users/vaibhavkeshari/Desktop/burger`
Source Brand Reference: `https://theburgercompany.co/` (live HTML, CSS, official logo PNG, and official menu image `TBC-MENU-NEW-BOTH-SIDE_11zon-1-scaled.jpg`)

## 1. Purpose, Audience, and Success Criteria

**Purpose:** Replace The Burger Company's current franchise-heavy, non-orderable website (where the entire menu is a single static `1600x2269` JPEG) with a presentation-ready, food-first flagship website where users can browse all menu items, customize orders, and complete a local demo checkout.

**Audience:** Client/stakeholder reviewers evaluating a brand redesign pitch, plus end customers browsing on desktop or mobile.

**Key Presentation Pitch Against Current Site:**
- Turns a static menu JPEG into a searchable, filterable, mobile-first digital menu with exact pricing.
- Introduces an end-to-end ordering experience (`+₹89` Meal upgrade, multi-variant selection, ₹18–₹25 dips/add-ons, persistent cart, live 5% GST calculation, instant demo receipt).
- Eliminates default Elementor theme leaks (`#6EC1E4`, `#61CE70`) in favor of a pure logo-matched design system.

**Success Criteria:**
- Opens cleanly with zero build step (`index.html` over static HTTP or direct file open) and works offline using locally saved `assets/`.
- Contains all 72 verified official TBC menu items (67 menu items plus 5 add-ons) across 17 categories with exact prices matching the official menu image.
- Interactive filtering (category, Veg/Non-Veg, Spicy, New, keyword search), customization modal, `localStorage`-persisted cart, live `5% GST` rounding, and demo checkout receipt all work without console errors.
- Accessible and responsive across `375px`, `768px`, `1024px`, and `1440px` viewports with WCAG `4.5:1+` contrast for normal text and keyboard-navigable overlays.

**Out of Scope (YAGNI):**
- Real backend API, payment gateway integration, live outlet inventory/locator API, authentication/accounts, or WhatsApp redirect integration (explicitly excluded by user choice of Option 1).
- Multi-page routing (`menu.html`, `about.html`, `franchise.html`).

---

## 2. File Architecture

```text
/Users/vaibhavkeshari/Desktop/burger/
├── index.html          # Semantic single-page structure, sections, modal, cart drawer, receipt
├── styles.css          # 3-layer CSS custom properties, layout, components, responsive rules
├── menu-data.js        # Single source of truth: categories, 72 items, add-ons, reviews, stats
├── app.js              # State, filtering, DOM rendering, customizer, cart, validation, receipt
└── assets/             # Official TBC logo, Mr. Bruno banner, founder photo, category product PNGs
```

### Unit Boundaries
- `menu-data.js`: Pure data module exporting `window.TBC_DATA` (categories, items, addOns, bestsellers, reviews, stats, brandInfo). Contains zero DOM logic.
- `app.js`: Reads `window.TBC_DATA`, manages pure state (`activeCategory`, `dietFilter`, `flagFilter`, `searchQuery`, `cart`, `diningMode`, `activeModalItem`), computes totals via pure helper functions (`buildCartKey`, `calculateCartTotals`), renders DOM with safe escaping/DOM APIs (no unsanitized `innerHTML` from user input), and syncs `cart` with `localStorage` (`tbc_cart_v1`).
- `styles.css`: Defines all color, typography, spacing, radius, shadow, and motion tokens in `:root`. Zero hardcoded arbitrary hex values outside token definitions.
- `assets/`: Downloaded local copies of official public TBC images (`logo.png`, `mr-bruno-banner.png`, `hero-burger.png`, `founder.png`, `crunchos.png`, `burger-classic.png`, `meal-box.png`, `pizza.png`, `wings.png`, `pasta.png`, `rice-bowl.png`, `mojito.png`, `cold-coffee.png`, `milkshake.png`, `waffle.png`). Any missing image triggers a styled inline SVG TBC emblem fallback via `onerror` (swapped once to prevent loops).

---

## 3. Visual Design System (Logo-Matched)

Derived directly from `THE-BURGER-COMPANY-LOGO.png`, `BANNER-1024x238.png`, and `theburgercompany.co` Elementor CSS (`#FBCB14`, `#FECA16`, `#180F0F`, `#0A0A0A`).

### Color Tokens
- **Primitive / Brand Palette:**
  - `--brand-yellow: #FBCB14;` (primary brand fill)
  - `--brand-yellow-hover: #E5B400;`
  - `--brand-yellow-soft: #FFF5C2;`
  - `--brand-charcoal: #141210;` (hero, header, footer, logo badge ink)
  - `--brand-charcoal-elevated: #1F1B18;` (dark-band cards)
  - `--brand-charcoal-border: #332D27;`
  - `--brand-cream: #FFFDF5;` (main menu background)
  - `--brand-white: #FFFFFF;` (light menu cards)
  - `--brand-muted-surface: #F4EEDB;` (input fills, chips)
  - `--brand-border: #E6DCBF;`
  - `--brand-red: #E52020;` (logo pennant accent: subtle accents, badges)
  - `--brand-red-dark: #C41818;` (white-text-on-red fill, `6.1:1` contrast)
  - `--diet-veg: #1F7A36;` (FSSAI veg square-dot mark)
  - `--diet-nonveg: #B91C1C;` (FSSAI non-veg mark)
  - `--text-muted-light: #5C544B;` (`7.1:1` on cream/white)
  - `--text-muted-dark: #C9C0B5;` (`9.7:1` on `#141210`)

- **Contrast Rules:**
  - Never place white text on `--brand-yellow`. Always use `--brand-charcoal` (`12.6:1`) on yellow fills.
  - Use `--brand-red-dark` (`#C41818`) whenever rendering white text on red badges (`6.1:1`).
  - Body text on cream/white uses `--brand-charcoal` (`18.5:1`) or `--text-muted-light` (`7.1:1`).

### Typography
- Display / Headings / Category Titles / Price Stamps: `Barlow Condensed` (weights 700, 800, 900; uppercase for major headings; matches TBC's `AmsiProNarw-Ultra`).
- Body / Descriptions / Controls / Forms: `Barlow` (weights 400, 500, 600, 700).
- Prices and cart totals use `font-variant-numeric: tabular-nums`.
- Local fallback stacks (`"Arial Narrow", Impact, sans-serif` and `system-ui, -apple-system, sans-serif`) ensure crisp offline presentation if Google Fonts cannot load.

### Icons & Badges
- All structural icons (cart, search, close, plus, minus, flame/chili spice, phone, mail, check, bag, dine-in, delivery, menu hamburger) are clean inline SVGs (`stroke-width="2"`, `aria-hidden="true"` when decorative alongside text).
- FSSAI Veg indicator: square green border + green circle SVG.
- FSSAI Non-Veg indicator: square red border + red triangle/circle SVG.
- Zero emojis used as structural UI icons.

### Motion & Rhythm
- 4px/8px spacing rhythm with generous band padding (`64px–96px` desktop, `40px–56px` mobile).
- Hover/state transitions `180ms–260ms` cubic-bezier easing, color/shadow/elevation only (no layout shift).
- Respect `@media (prefers-reduced-motion: reduce)` by disabling smooth scrolling, transitions, marquee motion, and KPI count-up animation.

---

## 4. Page Structure & Components

1. **Sticky Header (`<header>`):**
   - Left: Official TBC logo image (links to `#top`), subtle `THE BURGER COMPANY` accessible alt text.
   - Center nav (desktop): `Bestsellers`, `Menu`, `Our Story`, `Franchise`.
   - Right: Live Cart button (cart SVG + item count badge + `₹` subtotal, opens Cart Drawer), Mobile hamburger button (`aria-expanded`).
   - Charcoal `#141210` background with crisp bottom border on scroll.

2. **Hero Band (`#top`, Charcoal `#141210`):**
   - Eyebrow pill: `Grab the goodness!` (yellow fill, charcoal text, tiny pennant SVG).
   - `<h1>`: `BURGERS STARTING AT JUST ₹49` (huge condensed uppercase, `₹49` highlighted in yellow).
   - Short copy: Homegrown since 2018 — fresh ingredients, in-house sauces, fusion burgers, crunchy Crunchos, signature Injectors, and thick shakes.
   - Dual CTAs: `Order Now` (solid yellow, jumps to `#menu`) and `Explore Bestsellers` (outline white/yellow).
   - Right visual: `hero-burger.png` framed inside an organic yellow stamp backdrop echoing the logo silhouette, with 3 crisp stat callouts (`₹49 Starting Burger`, `100+ Outlets`, `72 Menu Items`).

3. **Bestsellers Strip (`#bestsellers`, Yellow `#FBCB14`):**
   - Title: `FAN FAVORITES` + quick scroll/grid (horizontal scroll-snap on mobile, 3x2 or responsive grid on desktop).
   - 6 featured items:
     1. Veg Rockstar (`₹49`, NEW)
     2. The Ghost Rider (`₹159`, 3-Chili Spiciest)
     3. Beltbuster Crunchos (`₹269`)
     4. Cheese Chicken Crunchos (`₹189`)
     5. Blue Ocean Injector (`₹149`)
     6. Chicken Meal Box (`₹219`)
   - Each card has direct `+ Add` button (and opens customizer when card body is clicked).

4. **Interactive Menu Browser (`#menu`, Warm Cream `#FFFDF5`):**
   - Header bar: `FULL MENU`, `*Extra 5% GST applicable on menu prices` note, live showing count (`Showing X of 72 items`).
   - Sticky Filter Toolbar (sits cleanly below header without obscuring keyboard focus):
     - Search input (`Search burgers, shakes, pasta, spicy...`) with clear button.
     - Diet segmented pills: `All`, `Veg`, `Non-Veg`.
     - Attribute chips: `Spicy`, `New`.
     - Scrollable category pill bar: `All`, `Veg Burgers`, `Non-Veg Burgers`, `Crunchos`, `Meal Boxes`, `Fries`, `Appetizers`, `Pizza`, `Fried Chicken`, `Pasta`, `Rice Bowls`, `Coolers`, `Cold Coffee`, `Injectors`, `Milkshakes`, `Hot Beverages`, `Desserts`, `Add-Ons`.
   - Menu Card Grid (`repeat(auto-fill, minmax(260px, 1fr))`):
     - Media frame (clean PNG cutout on soft tinted stage, `object-fit: contain`), top-left FSSAI Veg/Non-Veg mark, top-right `NEW` badge (when applicable), spice flame icons (`1` or `3` chilies).
     - Title, concise 1-line description, variant tag (e.g., `2 sizes`, `Veg / Non-Veg`, `Make a meal +₹89`).
     - Price (`₹XX` or `From ₹XX` for multi-variant items) + action control:
       - Simple single-variant items not yet in cart: `+ Add` button (direct add).
       - Items with required variant choice (Pasta, Popcorn, Drumsticks, Strips): `Choose` button (opens Customizer Modal).
       - Single-variant items currently in cart (with zero customizations): inline `− qty +` stepper alongside subtle `Customize` trigger for burgers/crunchos/mains.
       - Customized items show a small count chip (`X in bag`) and open the Customizer Modal on `Add another` / click, so users manage exact customized lines inside the Cart Drawer.
   - Empty State: Friendly SVG icon, clear message matching active query/filters, `Reset Filters` button.

5. **Brand Story & Social Proof (`#story`, Yellow `#FBCB14` + Charcoal sub-cards):**
   - Official Mr. Bruno banner (`mr-bruno-banner.png`) framed cleanly.
   - Two-column story: Founder Neelam Singh (`founder.png`), Gurugram 2018 origin, bootstrapped fastest-growing Indian homegrown burger chain, QSR + casual cafe vibe.
   - KPI Strip (dark charcoal strip inside yellow band): `100+` Outlets, `40+` Cities, `15L+` Orders (animated count-up once on scroll intersection, instant final value when reduced-motion is on).
   - Customer Feedback Grid (4 real reviews from `theburgercompany.co/menu/`: Kuldeep Ahuja, Yukta Mahajan, Neelam Kohli, Niharika Singh — cleaned of emojis, attributed clearly).

6. **Franchise & Footer Band (`#franchise`, Charcoal `#141210`):**
   - Franchise Callout: `Own a TBC Outlet` + direct contact (`91-8800253006`, `franchise@theburgercompany.co`, `support@theburgercompany.co`).
   - Compact inline Franchise Enquiry form (Name, City, Phone, submit button) with client-side validation and inline demo confirmation notice (`Demo submission saved locally — no external message sent`).
   - Footer: Official logo, quick nav links, `*Extra 5% GST to be applied` disclaimer, and explicit note: `Redesigned presentation demo built from official The Burger Company menu data.`

7. **Interactive Overlays:**
   - **Customization Modal (`role="dialog"`, `aria-modal="true"`):**
     - Variant selector (radio cards) when item has `variants`.
     - `Make it a Meal (+₹89)` toggle checkbox card (Fries + Coke) when `mealEligible: true`.
     - `Add-Ons & Dips` multi-select checkboxes (`Cheese Slice ₹18`, `Cheese Dip ₹25`, `Tandoori Dip ₹25`, `African Spice Dip ₹25`, `Smoky Dip ₹25`) for food categories (`veg-burgers`, `non-veg-burgers`, `crunchos`, `fries`, `appetizers`, `pizza`, `fried-chicken`, `pasta`, `rice-bowls`).
     - Quantity stepper (`1` to `20`).
     - Live CTA button: `Add to Bag — ₹XXX`.
   - **Slide-Out Cart Drawer (`role="dialog"`, `aria-modal="true"`):**
     - Dining Mode selector (`Delivery`, `Takeaway`, `Dine-In`).
     - Item list showing name, chosen variant, `Meal Combo (+₹89)` tag, add-ons list, unit & line total, `− qty +` stepper, remove button.
     - Bill summary: `Item Subtotal`, `GST (5%)` (`Math.round(subtotal * 0.05)`), `Grand Total` (`subtotal + gst`).
     - Clear Cart button (inline 2-click confirmation or direct clear with Undo toast).
     - Checkout section (inline step inside drawer): Name, 10-digit Indian phone (`^[6-9]\d{9}$`), Delivery address (shown when mode = `Delivery`) or Pickup/Table note (when `Takeaway` / `Dine-In`), Payment method radio (`UPI`, `Card`, `Cash on Delivery` — labeled `Demo Only`).
     - Place Order CTA -> transitions to **Order Receipt View** showing generated Order ID (`#TBC-XXXX`), timestamp, dining mode, payment method, itemized summary, GST, Grand Total, `Print Receipt` (`window.print()`), and `Start New Order` (clears cart and closes).
   - **Toast Notification (`aria-live="polite"`):** Brief bottom-center confirmation when items are added/removed.

---

## 5. Complete Verified Menu Data (72 Items, 17 Categories)

Prices verified against `TBC-MENU-NEW-BOTH-SIDE_11zon-1-scaled.jpg` and bottom add-ons crop. All prices in INR (`₹`), excluding 5% GST.

1. **Veg Burgers** (11 items, `diet: veg`, `mealEligible: true`, add-ons enabled):
   - Veg Rockstar — ₹49 (`isNew: true`, bestseller)
   - Veg Snacker — ₹79 (`isNew: true`)
   - Veg Makhani — ₹89
   - Punjabi Gabru — ₹99
   - Potato 65 — ₹99 (`isNew: true`, `spice: 1`)
   - Rockstar Sr. — ₹129 (`isNew: true`)
   - Cheese Chilli Lava — ₹129
   - Mexican Marvel — ₹149
   - The Ghost Rider — ₹159 (`spice: 3`, bestseller)
   - Mighty Cheese — ₹169
   - Tandoori Paneer — ₹179 (`spice: 1`)
2. **Non-Veg Burgers** (8 items, `diet: non-veg`, `mealEligible: true`, add-ons enabled):
   - Crispy Chicken — ₹89
   - Hot Chick — ₹109 (`spice: 1`)
   - Butter Chicken — ₹109 (`isNew: true`)
   - Chicken 65 — ₹119 (`isNew: true`, `spice: 1`)
   - Charcoal Smoked Grilled — ₹159 (`isNew: true`)
   - Tandoori Grilled Chicken — ₹169
   - Chicken Mighty Cheese — ₹179
   - Messy Mutton — ₹199
3. **Crunchos** (3 items, `diet: non-veg`, `mealEligible: true`, add-ons enabled):
   - Mr. Crunchos — ₹179
   - Cheese Chicken Crunchos — ₹189 (bestseller)
   - Beltbuster Crunchos — ₹269 (bestseller)
4. **Meal Boxes** (3 items):
   - Veg Meal Box — ₹199 (`veg`; Veg Snacker Burger, Crinkle Fries, Hash Brown, Choco Pie, Coke 200ml)
   - Chicken Meal Box — ₹219 (`non-veg`, bestseller; Butter Chicken Burger, Crinkle Fries, Hash Brown, Choco Pie, Coke 200ml)
   - Kids Meal Box — ₹179 (`veg`; Veg Rockstar Burger, Crinkle Fries, Choco Pie, Hash Brown, Real Juice 200ml)
5. **Fries** (3 items, `veg`, add-ons enabled):
   - Salted Fries — ₹79
   - Peri Peri Fries — ₹89
   - TBC Cheese Loaded Fries — ₹159
6. **Appetizers** (3 items, add-ons enabled):
   - Pizza Pockets (3 pcs) — ₹109 (`veg`)
   - Cheese Garlic Breads (4 pcs) — ₹129 (`veg`)
   - Chicken Nuggets with Smoky Dip (6 pcs) — ₹139 (`non-veg`)
7. **Pizza** (5 items, add-ons enabled):
   - Margherita Pizza — ₹169 (`veg`)
   - Veg Overloaded Pizza — ₹199 (`veg`)
   - Peppy Paneer Pizza — ₹219 (`veg`)
   - Cheesy Chicken Pizza — ₹239 (`non-veg`)
   - Tandoori Chicken Pizza — ₹239 (`non-veg`)
8. **Fried Chicken** (4 items, `non-veg`, add-ons enabled):
   - Chicken Popcorn — variants: `Regular ₹89`, `Large ₹159`
   - Chicken Wings (2 pcs) — ₹99
   - Chicken Drumsticks — variants: `1 pc ₹99`, `2 pcs ₹199`
   - Chicken Strips with Smokey Dip — variants: `3 pcs ₹119`, `6 pcs ₹209`
9. **Pasta** (2 items, `isNew: true`, add-ons enabled, dual-diet variants):
   - White Sauce Pasta — variants: `Veg ₹219 (veg)`, `Non-Veg ₹249 (non-veg)`
   - Pink Sauce Pasta — variants: `Veg ₹219 (veg)`, `Non-Veg ₹249 (non-veg)`
   *(Diet filter behavior: both cards match both `Veg` and `Non-Veg` filters, automatically preselecting the matching variant in display price and customizer.)*
10. **Rice Bowls** (2 items, add-ons enabled):
    - Veg Rice Bowl — ₹179 (`veg`)
    - Chicken Rice Bowl — ₹189 (`non-veg`)
11. **Coolers** (6 items, `veg`):
    - L.I.T - Lemon Iced Tea — ₹89
    - Masala Lemonade — ₹99
    - Virgin Mojito — ₹129
    - Black Mojito — ₹129
    - Sparkling Sunrise — ₹129
    - Blueberry Lemonade — ₹139
12. **Cold Coffee** (2 items, `veg`):
    - Classic Cold Coffee — ₹119
    - Hazelnut Cold Coffee — ₹139
13. **Injectors** (3 items, `veg`):
    - Blue Ocean Injector — ₹149 (bestseller)
    - Watermelon Injector — ₹149
    - Green Apple Injector — ₹149
14. **Milkshakes** (5 items, `veg`):
    - Strawberry Milkshake — ₹129
    - Butterscotch Milkshake — ₹129
    - Choco Oreo Milkshake — ₹189
    - Blueberry Cheesecake Milkshake — ₹189
    - KitKat Milkshake — ₹229
15. **Hot Beverages** (2 items, `veg`):
    - Masala Chai — ₹59 (`isNew: true`)
    - Hot Coffee (Hand Beaten) — ₹79
16. **Desserts** (5 items, `veg`):
    - Triple Choco Sundae — ₹189
    - Fruit Punch Sundae — ₹189
    - Crunchy Choco Oreo Waffle — ₹189
    - Blueberry Punch Waffle — ₹189
    - Nutella Waffle — ₹249
17. **Add-Ons** (5 items, `veg` — browsable as standalone items in the `Add-Ons` category AND selectable as add-on checkboxes inside the food Customizer Modal):
    - Cheese Slice — ₹18
    - Cheese Dip — ₹25
    - Tandoori Dip — ₹25
    - African Spice Dip — ₹25
    - Smoky Dip — ₹25

---

## 6. Pricing, State, and Error Handling Rules

- **Cart Key Determinism:** `buildCartKey({ itemId, variantId, meal, addOnIds })` produces `${itemId}|${variantId || 'base'}|${meal ? 'meal' : 'solo'}|${sortedAddOnIds.join(',')}`. Identical configurations increment quantity rather than duplicating lines.
- **Line Price Formula:** `(baseOrVariantPrice + (meal ? 89 : 0) + sum(addOnPrices)) * qty`.
- **GST Formula:** `gst = Math.round(subtotal * 0.05)`, `grandTotal = subtotal + gst`.
- **Corrupt Storage Recovery:** Reading `localStorage.getItem('tbc_cart_v1')` is wrapped in `try/catch`; invalid JSON or malformed items are discarded safely and reset to `[]`.
- **Missing Image Fallback:** `<img>` error handler swaps `src` once to a crisp inline data-URI TBC emblem SVG so no broken image icon appears.
- **Form Validation:** Inline field error messages (`aria-invalid="true"`, `aria-describedby`), focus moved to the first invalid field (and an accessible summary alert for multi-error submits).
- **Keyboard & Focus:** `Escape` closes active modal/drawer and restores focus to the trigger element; backdrop click closes modal/drawer; body scroll locks while an overlay is open.

---

## 7. Verification Plan

1. **Asset Check:** Verify all downloaded files in `assets/` are valid non-empty PNG/JPG images and load with HTTP 200.
2. **Menu Data Audit:** Run a Node verification script checking `window.TBC_DATA`: exact total count = 72, 17 categories, zero duplicate IDs, non-negative integer prices, valid asset paths, deterministic `buildCartKey` and `calculateCartTotals` (including meal upgrade `+₹89`, add-ons, multi-variant pasta, and `5% GST` rounding).
3. **Syntax Check:** `node --check menu-data.js` and `node --check app.js` pass with exit code 0.
4. **Runtime & Layout Verification:** Serve `/Users/vaibhavkeshari/Desktop/burger` over local Python HTTP server, check HTTP 200 for all assets/scripts/styles, and inspect rendered behavior/screenshots if Chrome DevTools becomes available (otherwise clearly report the disconnected browser limit and list quick manual presentation checks for `375px`, `768px`, `1024px`, `1440px`).
5. **Pre-Delivery Audit:** Confirm contrast `>=4.5:1`, zero emoji structural icons, `prefers-reduced-motion` rules present, all interactive targets `>=44px`.
