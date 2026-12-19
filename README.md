# The Burger Company — Redesign & Interactive Ordering Website

Presentation-ready, mobile-responsive redesign of [The Burger Company](https://theburgercompany.co/) built with plain HTML, CSS, and vanilla JavaScript.

**Live Demo:** https://kesharivaibhav111.github.io/burger/

## Highlights

- **Logo-matched visual system:** Golden yellow (`#FBCB14`), charcoal (`#141210`), warm cream (`#FFFDF5`), and pennant red (`#E52020`) paired with `Barlow Condensed` and `Barlow`.
- **Two-page flow:**
  - `index.html`: Food-first hero (`₹49` starting badge), Fan Favorites strip, Explore by Category cards (deep-linking straight to filtered menu categories), Mr. Bruno & founder story, KPI strip, customer reviews, and demo franchise enquiry.
  - `menu.html`: Dedicated full menu browser covering all 72 official items across 17 categories with search, Veg/Non-Veg toggle, Spicy/New filters, and scrollable category pills.
- **Interactive demo ordering:** `+₹89` Meal combo upgrade, multi-variant Pasta/Popcorn/Drumsticks/Strips, ₹18–₹25 dips and add-ons, `localStorage`-persisted bag synced across pages, Dining Modes (`Delivery` / `Takeaway` / `Dine-In`), live `5% GST` rounding, inline form validation, and printable `#TBC-XXXX` demo receipt.
- **Full-width responsive layout:** Fluid desktop expansion (`1280px+` and `1680px+`) plus mobile polish (app-style horizontal cards on phones, bottom-sheet customizer, `100dvh` drawer, `>=44px` touch targets, `env(safe-area-inset-bottom)`).
- **Offline-ready assets:** Official brand logo, banner, and product cutouts stored locally in `assets/` with inline SVG fallback.

## Local Development & Tests

```bash
# Run unit & catalog integrity tests (Node 22+)
node --test tests/*.test.mjs

# Preview locally
python3 -m http.server 8080
```

*Note: Checkout and franchise enquiry forms are local demos with no real payment or backend submission. Menu data reflects official The Burger Company prices (extra 5% GST applicable).*
