#!/usr/bin/env python3
"""Static site builder. Stdlib only.  Usage:  python3 tools/build.py

Reads   src/styles/*.css, src/partials/*, src/pages/*.html, menu-data.js, site-data.js
Writes  styles.css, index.html, about.html, outlets.html, franchise.html, menu.html, 404.html,
        sitemap.xml, robots.txt, site.webmanifest

Output is committed so GitHub Pages can serve the repo root as-is.
"""
import hashlib, html, json, pathlib, re, subprocess, sys
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
SITE = 'https://think-pixel-labs.github.io/the-burger-company/'
BASE_PATH = '/the-burger-company/'          # only the 404 page needs absolute paths
TODAY = date.today().isoformat()
OG_IMAGE = SITE + 'assets/og-image.jpg'

PAGES = [
    dict(file='index.html', src='home', key='home', path='', body='page-home',
         title='The Burger Company | Grab the goodness! Burgers from ₹49',
         desc='India’s homegrown burger chain: 100+ outlets in 40+ cities. Browse the full 72-dish menu with prices, build your meal and meet the team.',
         priority='1.0'),
    dict(file='menu.html', src='menu', key='menu', path='menu.html', body='page-menu',
         title='Menu & Prices | The Burger Company',
         desc='Every Burger Company dish with its price: 72 items in 17 categories. Search, filter veg or non-veg, add dips and make any burger a meal for +₹89.',
         priority='0.9'),
    dict(file='about.html', src='about', key='about', path='about.html', body='page-about',
         title='About | Neelam Singh & Nitesh Dhankhar | The Burger Company',
         desc='Meet the founders of The Burger Company: Neelam Singh and Nitesh Dhankhar. Their story, a Curly Tales interview, the timeline and press coverage.',
         priority='0.8'),
    dict(file='outlets.html', src='outlets', key='outlets', path='outlets.html', body='page-outlets',
         title='Outlets | Find a Burger Company Near You',
         desc='Find a Burger Company outlet across 40+ cities: Gurugram, Delhi, Noida, Pune, Chennai and more, with ratings and delivery links.',
         priority='0.8'),
    dict(file='franchise.html', src='franchise', key='franchise', path='franchise.html', body='page-franchise',
         title='Franchise | Own a Burger Company Outlet from ₹7.89 Lakh',
         desc='Four Burger Company franchise formats: PICO, Takeaway, Signature and Premium. Investment, space, payback and support compared side by side.',
         priority='0.8'),
]

NAV = [('menu', 'menu.html', 'Menu'), ('about', 'about.html', 'About'), ('outlets', 'outlets.html', 'Outlets'), ('franchise', 'franchise.html', 'Franchise')]

TICKER = ['Veg Rockstar ₹49', 'The Ghost Rider ₹159', 'Mr. Crunchos ₹179', 'Blue Ocean Injector ₹149', 'Cheese Loaded Fries ₹159',
          'Beltbuster Crunchos ₹269', 'Choco Oreo Shake ₹189', 'Nutella Waffle ₹249', 'Make it a meal +₹89', 'Grab the goodness']

PRESS = [
    ('ET HospitalityWorld', '26 Jan 2022', 'More than just burgers', 'https://hospitality.economictimes.indiatimes.com/news/restaurants/more-than-just-burgers/89130471'),
    ('ET HospitalityWorld', '21 Apr 2022', 'The Burger Company aims for 100 total outlets by the end of 2022', 'https://hospitality.economictimes.indiatimes.com/news/restaurants/the-burger-company-aims-for-100-total-outlets-by-the-end-of-2022/90970746'),
    ('The Weekend Leader', '19 Jan 2023', 'The Daring Entrepreneur Who Built a Rs 40 Crore Turnover Burger Chain from Scratch', 'https://www.theweekendleader.com/Success/3154/the-daring-entrepreneur.html'),
    ('Hotelier India', '6 Feb 2023', 'India’s first burger brand driven by a female entrepreneur completes 100 outlets pan India', 'https://www.hotelierindia.com/fb/indias-first-burger-brand-driven-by-a-female-entrepreneur-completed-100-outlets-pan-india'),
    ('DNA India', '16 Mar 2023', 'Meet Neelam Singh, the Gurgaon woman who created Rs 40 crore The Burger Company from personal savings', 'https://www.dnaindia.com/business/report-meet-neelam-singh-gurgaon-woman-who-created-rs-40-crore-the-burger-company-from-personal-savings-3030031'),
    ('Hospibuz', '15 Feb 2024', 'The Burger Company launches Express store in New Delhi, paving the way for faster, flavorful dining', 'https://hospibuz.com/the-burger-company-launches-express-store-in-new-delhi-paving-the-way-for-faster-flavorful-dining/'),
    ('Into A Million', '29 Feb 2024', 'Neelam Singh: A successful female entrepreneur who achieved her dreams with The Burger Company', 'https://intoamillion.com/2024/02/29/neelam-singh-a-successful-female-entrepreneur-who-achieved-her-dreams-with-the-burger-company/'),
    ('ET Retail', '27 Aug 2025', 'The Burger Company launches micro-QSR format ‘PICO’, targets 500 outlets in 3 years', 'https://retail.economictimes.indiatimes.com/news/food-entertainment/food-services/the-burger-company-launches-micro-qsr-format-pico-targets-500-outlets-in-3-years/123540971'),
]

e = html.escape


def read(p):
    return (ROOT / p).read_text(encoding='utf-8')


def node_json(expr):
    out = subprocess.run(['node', '-e', f'console.log(JSON.stringify({expr}))'], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def jld(obj):
    # "</" is escaped so the JSON can never close its own <script> tag
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


# ---------------------------------------------------------------- CSS bundle
def build_css():
    parts = sorted((SRC / 'styles').glob('*.css'))
    css = '\n'.join(p.read_text(encoding='utf-8') for p in parts)
    (ROOT / 'styles.css').write_text(css, encoding='utf-8')
    return hashlib.md5(css.encode()).hexdigest()[:8]


def asset_hash(name):
    return hashlib.md5((ROOT / name).read_bytes()).hexdigest()[:8]


# ---------------------------------------------------------------- JSON-LD
def organization():
    return {
        '@type': 'Organization', '@id': SITE + '#org', 'name': 'The Burger Company', 'alternateName': 'TBC',
        'slogan': 'Grab the goodness!', 'url': SITE, 'logo': SITE + 'assets/icons/icon-512.png',
        'foundingDate': '2018', 'foundingLocation': 'Gurugram, Haryana, India',
        'founder': [{'@type': 'Person', 'name': 'Neelam Singh'}, {'@type': 'Person', 'name': 'Nitesh Dhankhar'}],
        'sameAs': ['https://theburgercompany.co/', 'https://www.instagram.com/theburgercompanyindia',
                   'https://www.facebook.com/theburgercompanyindia/', 'https://www.linkedin.com/company/theburgercompanyindia'],
        'contactPoint': [{'@type': 'ContactPoint', 'contactType': 'customer support', 'email': 'support@theburgercompany.co'},
                         {'@type': 'ContactPoint', 'contactType': 'franchise enquiries', 'email': 'franchise@theburgercompany.co', 'telephone': '+91-8800253006'}],
        'disambiguatingDescription': 'Unofficial concept redesign by Think Pixel Labs. Not the brand’s official website.',
    }


def ld_for(key, menu):
    if key == 'home':
        return {'@context': 'https://schema.org', '@graph': [organization(), {'@type': 'WebSite', '@id': SITE + '#site', 'url': SITE, 'name': 'The Burger Company (concept redesign)', 'publisher': {'@id': SITE + '#org'}, 'inLanguage': 'en-IN'}]}
    if key == 'about':
        return {'@context': 'https://schema.org', '@graph': [
            {'@type': 'AboutPage', 'url': SITE + 'about.html', 'name': 'About The Burger Company', 'about': {'@id': SITE + '#org'}},
            {'@type': 'Person', '@id': SITE + 'about.html#neelam', 'name': 'Neelam Singh', 'jobTitle': 'Founder & CEO', 'worksFor': {'@id': SITE + '#org'}, 'alumniOf': [{'@type': 'CollegeOrUniversity', 'name': 'ICFAI Business School, Hyderabad'}, {'@type': 'CollegeOrUniversity', 'name': 'Dayal Bagh Educational Institute'}], 'homeLocation': {'@type': 'Place', 'name': 'Agra'}},
            {'@type': 'Person', '@id': SITE + 'about.html#nitesh', 'name': 'Nitesh Dhankhar', 'jobTitle': 'Co-founder', 'worksFor': {'@id': SITE + '#org'}, 'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'Amity University'}},
            {'@type': 'VideoObject', 'name': 'India’s First Woman-Led Burger Company Earns ₹18 Lakhs Per Day | Stories From Bharat | Curly Tales',
             'description': 'Curly Tales talks to Neelam Singh, founder of The Burger Company, about her journey, women in entrepreneurship and plans for the brand.',
             'thumbnailUrl': 'https://i.ytimg.com/vi/JsxcLpCQ4JA/maxresdefault.jpg', 'uploadDate': '2022-11-23', 'duration': 'PT13M33S',
             'embedUrl': 'https://www.youtube.com/embed/JsxcLpCQ4JA', 'contentUrl': 'https://www.youtube.com/watch?v=JsxcLpCQ4JA',
             'publisher': {'@type': 'Organization', 'name': 'Curly Tales', 'url': 'https://www.youtube.com/@curlytalesdigital'}}]}
    if key == 'outlets':
        outs = node_json("require('./site-data.js').outlets")
        return {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Burger Company outlets',
                'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'item': {
                    '@type': 'Restaurant', 'name': f"The Burger Company, {o['area']}", 'servesCuisine': 'Burgers', 'parentOrganization': {'@id': SITE + '#org'},
                    'address': {'@type': 'PostalAddress', 'streetAddress': o['address'], 'addressLocality': o['city'], 'addressCountry': 'IN'}, 'sameAs': o['url']}}
                    for i, o in enumerate(outs)]}
    if key == 'franchise':
        return {'@context': 'https://schema.org', '@type': 'WebPage', 'name': 'Franchise The Burger Company', 'url': SITE + 'franchise.html', 'about': {'@id': SITE + '#org'}}
    if key == 'menu':
        def menu_item(i):
            mi = {'@type': 'MenuItem', 'name': i['name'], 'description': i['description'],
                  'offers': {'@type': 'Offer', 'price': str(i['price']), 'priceCurrency': 'INR'}}
            if i['diet'] == 'veg':
                mi['suitableForDiet'] = 'https://schema.org/VegetarianDiet'
            return mi
        sections = [{'@type': 'MenuSection', 'name': cat['label'],
                     'hasMenuItem': [menu_item(i) for i in menu['items'] if i['categoryId'] == cat['id']]}
                    for cat in menu['categories']]
        return {'@context': 'https://schema.org', '@type': 'Menu', 'name': 'The Burger Company menu', 'inLanguage': 'en-IN', 'hasMenuSection': sections}
    return None


def breadcrumb(page):
    if page['key'] == 'home':
        return None
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE},
        {'@type': 'ListItem', 'position': 2, 'name': page['title'].split('|')[0].strip(), 'item': SITE + page['path']}]}


def faq_ld(body):
    qs = re.findall(r'<summary>(.*?)<svg.*?</summary><p class="ans">(.*?)</p>', body, re.S)
    if not qs:
        return None
    strip = lambda t: html.unescape(re.sub(r'<[^>]+>', '', t)).strip()
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a)}} for q, a in qs]}


# ---------------------------------------------------------------- templates
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; "
       "font-src 'self'; frame-src https://www.youtube-nocookie.com; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'")


def head(page, css_v, absolute=False):
    p = BASE_PATH if absolute else ''
    url = SITE + page['path']
    t, d = e(page['title']), e(page['desc'])
    fonts = ''.join(f'  <link rel="preload" as="font" type="font/woff2" href="{p}assets/fonts/{f}.woff2" crossorigin />\n'
                    for f in ('barlow-condensed-800', 'barlow-condensed-900', 'barlow-400'))
    hero_preload = '  <link rel="preload" as="image" href="assets/menu/beltbuster-crunchos.webp" type="image/webp" fetchpriority="high" />\n' if page['key'] == 'home' else ''
    robots = 'noindex' if page.get('noindex') else 'index,follow,max-image-preview:large'
    return f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>{t}</title>
  <meta name="description" content="{d}" />
  <meta name="robots" content="{robots}" />
  <link rel="canonical" href="{url}" />
  <meta name="theme-color" content="#141210" />
  <meta name="color-scheme" content="light" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta http-equiv="Content-Security-Policy" content="{CSP}" />
  <meta property="og:site_name" content="The Burger Company (concept redesign)" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_IN" />
  <meta property="og:title" content="{t}" />
  <meta property="og:description" content="{d}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="The Burger Company: Grab the goodness! Burgers from ₹49" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{t}" />
  <meta name="twitter:description" content="{d}" />
  <meta name="twitter:image" content="{OG_IMAGE}" />
  <link rel="icon" href="{p}favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/png" sizes="192x192" href="{p}assets/icons/icon-192.png" />
  <link rel="apple-touch-icon" href="{p}assets/icons/icon-180.png" />
  <link rel="manifest" href="{p}site.webmanifest" />
{fonts}{hero_preload}  <link rel="stylesheet" href="{p}styles.css?v={css_v}" />
  <noscript><style>[data-reveal],.split-lines .line>span{{opacity:1!important;transform:none!important}}</style></noscript>
</head>
'''


def header(key, absolute=False):
    p = BASE_PATH if absolute else ''
    cur = ' aria-current="page"'
    links = ''.join(f'<a href="{p}{href}"{cur if k == key else ""}>{label}</a>' for k, href, label in NAV)
    return f'''  <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
  <header class="site-header" id="site-header">
    <div class="container header-inner">
      <a class="brand-link" href="{p}{'#top' if key == 'home' else 'index.html'}">
        <span class="brand-sticker"><img src="{p}assets/logo-96.webp" srcset="{p}assets/logo-96.webp 1x, {p}assets/logo-192.webp 2x" alt="" width="46" height="46" /></span>
        <span class="brand-wordmark"><strong>The Burger Company</strong><span>Grab the goodness!</span></span>
      </a>
      <nav class="primary-nav" id="primary-nav" aria-label="Main navigation">{links}</nav>
      <div class="header-actions">
        <button class="cart-trigger" id="cart-trigger" type="button" aria-label="Bag 0 ₹0, open order bag" aria-haspopup="dialog" aria-expanded="false" aria-controls="cart-drawer">
          <svg class="icon" aria-hidden="true"><use href="#icon-bag"></use></svg>
          <span class="cart-trigger-label">Bag</span>
          <span class="cart-badge" id="header-cart-count">0</span>
          <span class="cart-subtotal" id="header-cart-total">₹0</span>
        </button>
        <button class="nav-toggle" id="nav-toggle" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="primary-nav">
          <svg class="icon" aria-hidden="true"><use href="#icon-menu"></use></svg>
        </button>
      </div>
    </div>
  </header>
'''


FOOTER = '''  <footer class="site-footer">
    <div class="container footer-cols">
      <div class="footer-brand">
        <a class="brand-link" href="index.html">
          <span class="brand-sticker"><img src="assets/logo-96.webp" srcset="assets/logo-96.webp 1x, assets/logo-192.webp 2x" alt="" width="46" height="46" loading="lazy" /></span>
          <span class="brand-wordmark"><strong>The Burger Company</strong><span>Grab the goodness!</span></span>
        </a>
        <p>India’s homegrown burger chain, born in Gurugram in 2018 and now serving 100+ outlets across 40+ cities.</p>
        <div class="social">
          <a href="https://www.instagram.com/theburgercompanyindia" target="_blank" rel="noopener" aria-label="The Burger Company on Instagram"><svg class="icon" aria-hidden="true"><use href="#icon-instagram"></use></svg></a>
          <a href="https://www.facebook.com/theburgercompanyindia/" target="_blank" rel="noopener" aria-label="The Burger Company on Facebook"><svg class="icon" aria-hidden="true"><use href="#icon-facebook"></use></svg></a>
          <a href="https://www.linkedin.com/company/theburgercompanyindia" target="_blank" rel="noopener" aria-label="The Burger Company on LinkedIn"><svg class="icon" aria-hidden="true"><use href="#icon-linkedin"></use></svg></a>
        </div>
      </div>
      <nav aria-label="Order">
        <p class="footer-h">Order</p>
        <ul>
          <li><a href="menu.html?category=veg-burgers">Veg Burgers</a></li>
          <li><a href="menu.html?category=non-veg-burgers">Non-Veg Burgers</a></li>
          <li><a href="menu.html?category=crunchos">Crunchos</a></li>
          <li><a href="menu.html?category=injectors">Injectors</a></li>
          <li><a href="menu.html?category=milkshakes">Milkshakes</a></li>
          <li><a href="menu.html">Full menu</a></li>
        </ul>
      </nav>
      <nav aria-label="Company">
        <p class="footer-h">Company</p>
        <ul>
          <li><a href="about.html">About us</a></li>
          <li><a href="about.html#interview">Curly Tales interview</a></li>
          <li><a href="about.html#press">In the press</a></li>
          <li><a href="outlets.html">Outlets</a></li>
          <li><a href="franchise.html">Franchise</a></li>
        </ul>
      </nav>
      <div>
        <p class="footer-h">Say hello</p>
        <ul>
          <li><a href="tel:+918800253006">+91 88002 53006</a></li>
          <li><a href="mailto:support@theburgercompany.co">support@theburgercompany.co</a></li>
          <li><a href="mailto:franchise@theburgercompany.co">franchise@theburgercompany.co</a></li>
          <li><a href="https://theburgercompany.co/" target="_blank" rel="noopener">theburgercompany.co</a></li>
        </ul>
      </div>
    </div>
    <p class="footer-mega" aria-hidden="true">Grab the goodness</p>
    <div class="footer-base">
      <div class="container">
        <span>*Extra 5% GST applies on all menu prices.</span>
        <span>Unofficial concept redesign by <a href="https://github.com/Think-Pixel-Labs" target="_blank" rel="noopener">Think Pixel Labs</a>. Ordering and enquiry forms are a local demo.</span>
      </div>
    </div>
  </footer>
  <button class="to-top" id="to-top" type="button" aria-label="Back to top"><svg class="icon" aria-hidden="true"><use href="#icon-arrow-right"></use></svg></button>
'''


def expand(body, menu):
    body = body.replace('{{ticker}}', ''.join(f'<span>{e(t)}</span>' for t in TICKER))
    body = re.sub(r'\{\{chip:([^:}]+):([^:}]+):(\d+)\}\}', lambda m: (
        f'<span class="spot-chip">{e(m[2])} <b>₹{m[3]}</b><button type="button" data-quick-add="{m[1]}" aria-label="Add {e(m[2])} to bag"><svg class="icon icon-xs" aria-hidden="true"><use href="#icon-plus"></use></svg></button></span>'), body)
    press = '\n'.join(
        f'          <a class="press-card" href="{u}" target="_blank" rel="noopener" data-reveal style="--d:{i % 4}"><span class="pub">{e(pub)}</span><h3>{e(t)}</h3><footer><span>{d}</span><svg class="icon icon-xs" aria-hidden="true"><use href="#icon-arrow-up-right"></use></svg></footer></a>'
        for i, (pub, d, t, u) in enumerate(PRESS))
    body = body.replace('{{press}}', press)
    return body


def page_html(page, menu, css_v, sprite, overlays, js_v):
    body = expand(read(f"src/pages/{page['src']}.html"), menu)
    lds = []
    for tag in re.findall(r'\{\{ld:(\w+)\}\}', body):
        obj = ld_for(tag, menu)
        body = body.replace('{{ld:%s}}' % tag, jld(obj))
    if page['key'] in ('home', 'menu'):
        obj = ld_for(page['key'], menu)
        body += f'    <script type="application/ld+json">{jld(obj)}</script>\n'
    bc = breadcrumb(page)
    if bc:
        body += f'    <script type="application/ld+json">{jld(bc)}</script>\n'
    fq = faq_ld(body)
    if fq:
        body += f'    <script type="application/ld+json">{jld(fq)}</script>\n'
    scripts = ''.join(f'  <script src="{s}?v={js_v[s]}" defer></script>\n' for s in ('menu-data.js', 'site-data.js', 'order-logic.js', 'fx.js', 'app.js'))
    return (head(page, css_v) + f'<body id="top" class="{page["body"]}">\n  <a class="skip-link" href="#main">Skip to content</a>\n  ' + sprite
            + ('\n  <div class="announce"><span>Burgers from just <b>₹49</b></span><span>Make any burger a meal for <b>+₹89</b></span><span>100+ outlets · 40+ cities · <a href="outlets.html">Find yours</a></span></div>\n' if page['key'] == 'home' else '\n')
            + header(page['key']) + '  <main id="main" tabindex="-1">\n' + body + '  </main>\n\n' + FOOTER + '\n' + overlays + '\n' + scripts + '</body>\n</html>\n')


def build_404(css_v, sprite):
    page = dict(key='404', path='404.html', title='Page not found | The Burger Company', desc='This page is not on the menu. Head back to the home page or browse the full Burger Company menu.', noindex=True)
    b = BASE_PATH
    return (head(page, css_v, absolute=True) + '<body id="top" class="page-404">\n  ' + sprite + '\n'
            + '  <header class="site-header"><div class="container header-inner"><a class="brand-link" href="' + b + 'index.html"><span class="brand-sticker"><img src="' + b + 'assets/logo-96.webp" alt="" width="46" height="46" /></span><span class="brand-wordmark"><strong>The Burger Company</strong><span>Grab the goodness!</span></span></a></div></header>\n'
            + f'''  <main id="main" class="on-ink">
    <section class="notfound">
      <div class="container">
        <div class="big" aria-hidden="true">404</div>
        <h1 class="display" style="font-size:clamp(2.4rem,6vw,4.4rem)">This page is not on the menu</h1>
        <p>The link may be old, or the page moved. Let’s get you back to something tasty.</p>
        <div class="hero-ctas" style="justify-content:center"><a class="btn btn-primary btn-lg" href="{b}index.html">Back home</a><a class="btn btn-ghost btn-lg" href="{b}menu.html">See the menu</a></div>
      </div>
    </section>
  </main>
</body>
</html>
''')


def build_static(menu):
    urls = ''.join(f'  <url><loc>{SITE}{p["path"]}</loc><lastmod>{TODAY}</lastmod><priority>{p["priority"]}</priority></url>\n' for p in PAGES)
    (ROOT / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding='utf-8')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n', encoding='utf-8')
    (ROOT / 'site.webmanifest').write_text(json.dumps({
        'name': 'The Burger Company (concept redesign)', 'short_name': 'TBC', 'description': 'Grab the goodness! Interactive menu and ordering demo.',
        'start_url': './index.html', 'scope': './', 'display': 'standalone', 'background_color': '#141210', 'theme_color': '#141210', 'lang': 'en-IN',
        'icons': [{'src': 'assets/icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                  {'src': 'assets/icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}]}, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def main():
    menu = node_json("(({categories,items})=>({categories,items}))(require('./menu-data.js'))")
    css_v = build_css()
    js_v = {s: asset_hash(s) for s in ('menu-data.js', 'site-data.js', 'order-logic.js', 'fx.js', 'app.js')}
    sprite = (SRC / 'partials/sprite.svg.html').read_text(encoding='utf-8').rstrip()
    overlays = (SRC / 'partials/overlays.html').read_text(encoding='utf-8')
    for page in PAGES:
        (ROOT / page['file']).write_text(page_html(page, menu, css_v, sprite, overlays, js_v), encoding='utf-8')
    (ROOT / '404.html').write_text(build_404(css_v, sprite), encoding='utf-8')
    build_static(menu)
    print('built', len(PAGES) + 1, 'pages, css v' + css_v)


if __name__ == '__main__':
    sys.exit(main())
