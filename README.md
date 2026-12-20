# The Burger Company: redesign and interactive menu

Concept redesign of [The Burger Company](https://theburgercompany.co/), built in plain HTML, CSS and vanilla JS. No runtime dependencies. Unofficial: not affiliated with the brand.

**Live demo:** https://think-pixel-labs.github.io/the-burger-company/

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Hero, why-TBC, fan favourites, 17 category tiles, Crunchos and Injectors, +₹89 meal deal, founder teaser, guest reviews, outlet and franchise teasers, FAQ |
| `menu.html` | The photo menu made interactive: 72 dishes in 17 categories with prices, search, Veg / Non-Veg / Spicy / New filters, category rail with scroll-spy, card and list views, deep links like `menu.html?category=injectors` |
| `about.html` | Founder Neelam Singh and co-founder Nitesh Dhankhar, the Curly Tales interview (click-to-load embed), timeline, Bruno, values, press |
| `outlets.html` | Searchable outlet finder with city filters, ratings, delivery and map links |
| `franchise.html` | TBC PICO, Takeaway, Signature and Premium formats, side-by-side table, support pillars, enquiry form, FAQ |
| `404.html` | Friendly not-found page for GitHub Pages |

Ordering is a local demo: customiser (meal +₹89, sizes, dips), bag saved in `localStorage` and shared across pages, Delivery / Takeaway / Dine-In, 5% GST, validated checkout and a printable receipt. Nothing is sent anywhere.

## Engineering notes

- **Source and output.** Edit `src/` (CSS partials, page fragments, shared partials) and run `python3 tools/build.py`. It bundles `styles.css`, writes every page plus `sitemap.xml`, `robots.txt` and `site.webmanifest`, adds cache-busting hashes and generates JSON-LD. Output is committed because GitHub Pages serves the repo root.
- **SEO.** Per-page title, description, canonical, Open Graph and Twitter cards; Organization, AboutPage, Person, VideoObject, ItemList, Menu, FAQPage and BreadcrumbList structured data; sitemap and robots.
- **Performance.** Self-hosted Barlow fonts (latin and latin-ext, so the ₹ sign is covered) with preloads, WebP images with 360w and 640w `srcset`, width and height on every image, space reserved for JS-rendered lists, deferred scripts, no third-party requests until you press play on the video.
- **Accessibility.** Skip link, landmarks, one `h1` per page, labelled controls, visible focus, focus trap in dialogs, `prefers-reduced-motion` honoured, 44px touch targets.
- **Security.** Content-Security-Policy and referrer policy via `<meta>`, `rel="noopener"` on external links, privacy-friendly `youtube-nocookie.com` embed.
- **Motion.** Scroll reveals, headline line reveal, count-ups, hero parallax, card tilt, magnetic buttons, fly-to-bag, cross-page view transitions where the browser supports them.
- **Lighthouse (mobile, throttled, served with gzip):** performance 90 to 98, accessibility 100, best practices 100, SEO 100. Run `tools/lighthouse.sh`.

## Content sources

Everything on the site traces to a public source. Notes live in `docs/research/` (see its README for caveats).

- Menu and prices: the official menu photo. Franchise formats: the official franchise page and ET Retail (27 Aug 2025).
- Founders: The Weekend Leader (Jan 2023), ET HospitalityWorld (Jan 2022), Corporate Junction (Mar 2023), theburgercompany.co. Interview: Curly Tales, Stories From Bharat (23 Nov 2022).
- Ratings, outlets and review quotes: public Zomato, Swiggy, Magicpin, District, Tripadvisor and Google pages. Quotes are lightly trimmed.
- Outlet counts and some franchise figures differ between sources and years. The site uses the brand's own numbers (100+ outlets, 40+ cities) and cites the rest. Re-verify before real-world use.

## Run, build, test

```bash
python3 tools/build.py            # rebuild pages and CSS from src/
node --test tests/*.test.mjs      # Node 22+: logic, data and site-integrity tests
node tools/serve-gzip.mjs . 8080  # local server with gzip, like GitHub Pages
tools/lighthouse.sh               # audit every page (needs Chrome)
```
