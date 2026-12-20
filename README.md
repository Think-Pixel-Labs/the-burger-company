# The Burger Company: redesign and interactive menu

Concept redesign of [The Burger Company](https://theburgercompany.co/), built in plain HTML, CSS and vanilla JS. No build step, no dependencies.

**Live demo:** https://think-pixel-labs.github.io/the-burger-company/

## What's here

| Page | What it does |
| --- | --- |
| `index.html` | Hero with floating dishes, price tapes, why-TBC bento, fan-favourite rail, 17 category tiles, Crunchos and Injectors spotlights, +₹89 meal deal, store experience, founder story and timeline, numbers, real guest reviews, press, outlet finder, franchise formats and enquiry form, FAQ |
| `menu.html` | The photo menu turned into an interactive one: all 72 dishes across 17 categories with prices, search, Veg / Non-Veg, Spicy and New filters, sticky category rail with scroll-spy, card and compact views, deep links such as `menu.html?category=injectors` |

Ordering is a local demo: customiser (meal +₹89, sizes, dips), bag saved in `localStorage` and shared across pages, Delivery / Takeaway / Dine-In, 5% GST, validated checkout and a printable `#TBC-XXXX` receipt. Nothing is sent anywhere.

## Design

- Brand tokens come from the logo: yellow `#FBCB14`, ink `#141210`, cream `#FFFDF5`, red `#E52020`. Type is Barlow Condensed for display and Barlow for text.
- Motion (in `fx.js`): scroll reveals, line-by-line headline reveal, count-up numbers, hero parallax, card tilt, magnetic buttons, scroll progress, hide-on-scroll header, fly-to-bag. All of it is skipped under `prefers-reduced-motion`; tilt, magnetic and parallax also need a fine pointer.
- Responsive: fluid from 360px up to 1920px. Phones get a full-screen nav, horizontal dish cards, swipe rails for press and outlets, a bottom-sheet customiser and a pinned bag bar.
- Images are the brand's own transparent cut-outs, served as WebP at 640px (about 2.7 MB for the whole `assets/` folder).

## Content sources

Everything on the site traces to a public source. Research notes live in `docs/research/`.

- Menu, prices and franchise formats: the official menu photo and franchise page on theburgercompany.co.
- Founder and growth facts: ET HospitalityWorld, ET Retail, The Weekend Leader, DNA India, Hotelier India, Hospibuz.
- Ratings, outlets and review quotes: public Zomato, Swiggy, Magicpin, District, Tripadvisor and Google pages. Quotes are lightly trimmed.
- Outlet counts and some franchise figures conflict between sources and years. The site uses the brand's own numbers (100+ outlets, 40+ cities) and cites the rest. Re-verify before any real-world use.

## Files

```
index.html  menu.html     pages (shared header, footer and overlays are duplicated by hand)
styles.css                design system and all components
menu-data.js              brand, categories, 72 items, add-ons, reviews, ratings
site-data.js              outlets and franchise formats
order-logic.js            pure cart, filter and validation logic (unit tested)
fx.js                     motion layer
app.js                    rendering, menu page, cart, customiser, checkout
tests/                    node --test
```

## Run and test

```bash
python3 -m http.server 8080          # then open http://localhost:8080
node --test tests/*.test.mjs         # Node 22+, 13 tests
```
