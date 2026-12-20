(function () {
  'use strict';

  const DATA = window.TBC_DATA;
  const SITE = window.TBC_SITE || { outlets: [], franchise: [] };
  const LOGIC = window.TBC_LOGIC;
  const noop = () => {};
  const FX = window.TBC_FX || { observe: noop, bindPointerFx: noop, bindDrag: noop, fly: noop, reduce: false };
  const STORAGE_KEY = 'tbc_cart_v1';
  const VIEW_KEY = 'tbc_menu_view';

  const FALLBACK_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
        '<rect x="10" y="14" width="100" height="92" rx="22" fill="#141210"/>' +
        '<path d="M74 28l18 7-18 7V28z" fill="#E52020"/>' +
        '<line x1="74" y1="28" x2="74" y2="49" stroke="#E52020" stroke-width="3"/>' +
        '<text x="60" y="69" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="900" font-size="28">TBC</text>' +
        '<text x="60" y="90" text-anchor="middle" fill="#FBCB14" font-family="sans-serif" font-weight="800" font-size="11">BURGER CO.</text>' +
      '</svg>'
    );

  const itemById = new Map(DATA.items.map((item) => [item.id, item]));
  const addOnById = new Map(DATA.addOns.map((a) => [a.id, a]));
  const categoryById = new Map(DATA.categories.map((c) => [c.id, c]));

  const state = {
    category: 'all',
    diet: 'all',
    flag: 'all',
    query: '',
    view: 'grid',
    diningMode: 'delivery',
    cart: loadCart(),
    modalItemId: null,
    modalQty: 1,
    modalVariantId: null,
    modalMeal: false,
    modalAddOns: new Set(),
    lastFocusedEl: null,
    receiptOrder: null,
    city: 'All',
    outletQuery: '',
    frFormat: null,
  };

  const $ = (id) => document.getElementById(id);
  const dom = {
    header: $('site-header'),
    primaryNav: $('primary-nav'),
    navToggle: $('nav-toggle'),
    cartTrigger: $('cart-trigger'),
    headerCartCount: $('header-cart-count'),
    headerCartTotal: $('header-cart-total'),
    bestsellersGrid: $('bestsellers-grid'),
    railPrev: $('rail-prev'),
    railNext: $('rail-next'),
    categoryPreviewGrid: $('category-preview-grid'),
    menuCount: $('menu-count'),
    menuSearch: $('menu-search'),
    searchClear: $('search-clear'),
    dietFilters: $('diet-filters'),
    flagFilters: $('flag-filters'),
    viewToggle: $('view-toggle'),
    categoryPills: $('category-pills'),
    menuSections: $('menu-sections'),
    menuEmpty: $('menu-empty'),
    menuEmptyText: $('menu-empty-text'),
    resetFiltersBtn: $('reset-filters-btn'),
    resetFiltersTop: $('reset-filters-btn-top'),
    ratingRow: $('rating-row'),
    reviewsGrid: $('reviews-grid'),
    cityChips: $('city-chips'),
    outletGrid: $('outlet-grid'),
    outletSearch: $('outlet-search'),
    outletSearchClear: $('outlet-search-clear'),
    outCount: $('out-count'),
    outEmpty: $('out-empty'),
    outReset: $('out-reset'),
    video: $('video'),
    frFormat: $('fr-format'),
    frTabs: $('fr-tabs'),
    frPanel: $('fr-panel'),
    franchiseForm: $('franchise-form'),
    frName: $('fr-name'),
    frCity: $('fr-city'),
    frPhone: $('fr-phone'),
    frNameError: $('fr-name-error'),
    frCityError: $('fr-city-error'),
    frPhoneError: $('fr-phone-error'),
    franchiseSuccess: $('franchise-success'),
    mobileBagBar: $('mobile-bag-bar'),
    mobileBagCount: $('mobile-bag-count'),
    mobileBagTotal: $('mobile-bag-total'),
    mobileBagOpen: $('mobile-bag-open'),
    customizerOverlay: $('customizer-overlay'),
    customizerModal: $('customizer-modal'),
    customizerClose: $('customizer-close'),
    customizerImage: $('customizer-image'),
    customizerBadges: $('customizer-badges'),
    customizerTitle: $('customizer-title'),
    customizerDesc: $('customizer-desc'),
    variantGroup: $('variant-group'),
    variantOptions: $('variant-options'),
    mealGroup: $('meal-group'),
    mealCheckbox: $('meal-checkbox'),
    addonsGroup: $('addons-group'),
    addonOptions: $('addon-options'),
    customizerQtyDec: $('customizer-qty-dec'),
    customizerQty: $('customizer-qty'),
    customizerQtyInc: $('customizer-qty-inc'),
    customizerAddBtn: $('customizer-add-btn'),
    cartOverlay: $('cart-overlay'),
    cartDrawer: $('cart-drawer'),
    drawerTitle: $('drawer-title'),
    drawerSubtitle: $('drawer-subtitle'),
    cartClose: $('cart-close'),
    cartView: $('cart-view'),
    cartEmpty: $('cart-empty'),
    cartBrowseBtn: $('cart-browse-btn'),
    cartFilled: $('cart-filled'),
    diningModes: $('dining-modes'),
    cartLinesLabel: $('cart-lines-label'),
    clearCartBtn: $('clear-cart-btn'),
    cartItems: $('cart-items'),
    billSubtotal: $('bill-subtotal'),
    billGst: $('bill-gst'),
    billTotal: $('bill-total'),
    checkoutForm: $('checkout-form'),
    checkoutErrorSummary: $('checkout-error-summary'),
    coName: $('co-name'),
    coPhone: $('co-phone'),
    coAddressGroup: $('co-address-group'),
    coAddressLabel: $('co-address-label'),
    coAddress: $('co-address'),
    coNameError: $('co-name-error'),
    coPhoneError: $('co-phone-error'),
    coAddressError: $('co-address-error'),
    coPaymentError: $('co-payment-error'),
    placeOrderBtn: $('place-order-btn'),
    receiptView: $('receipt-view'),
    receiptOrderId: $('receipt-order-id'),
    receiptMeta: $('receipt-meta'),
    receiptCustomer: $('receipt-customer'),
    receiptItems: $('receipt-items'),
    receiptTotals: $('receipt-totals'),
    receiptPrintBtn: $('receipt-print-btn'),
    receiptNewBtn: $('receipt-new-btn'),
    toastRegion: $('toast-region'),
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgUse(id, cls = 'icon') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${id}`);
    svg.appendChild(use);
    return svg;
  }

  // Menu photos ship at 640w plus a 360w variant; the browser picks via srcset/sizes.
  const CARD_SIZES = '(max-width: 640px) 120px, 300px';
  function makeSafeImg(src, alt, sizes = CARD_SIZES) {
    const img = document.createElement('img');
    const m = /^(assets\/menu\/[\w-]+)\.webp$/.exec(src);
    if (m) {
      img.srcset = `${m[1]}-360.webp 360w, ${src} 640w`;
      img.sizes = sizes;
    }
    img.src = src;
    img.alt = alt;
    img.width = 640;
    img.height = 640;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function onErr() {
      img.removeEventListener('error', onErr);
      img.removeAttribute('srcset');
      img.src = FALLBACK_SVG;
    });
    return img;
  }

  function makeDietMark(diet) {
    const mark = el('span', diet === 'non-veg' ? 'diet-mark diet-mark-nonveg' : 'diet-mark');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', diet === 'non-veg' ? 'Non-Vegetarian' : 'Vegetarian');
    return mark;
  }

  function makeSpiceBadge(spice) {
    const badge = el('span', 'badge-spice');
    for (let i = 0; i < Math.min(spice, 3); i += 1) badge.appendChild(svgUse('icon-flame', 'icon'));
    badge.appendChild(el('span', '', spice >= 3 ? 'Extreme' : 'Spicy'));
    return badge;
  }

  function loadCart() {
    try {
      return LOGIC.parseCartStorage(localStorage.getItem(STORAGE_KEY), DATA);
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function showToast(message) {
    const toast = el('div', 'toast', message);
    dom.toastRegion.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2400);
  }

  function getItemTotalQty(itemId) {
    return state.cart.filter((row) => row.itemId === itemId).reduce((sum, row) => sum + row.qty, 0);
  }

  function getPlainCartLine(itemId) {
    const key = LOGIC.buildCartKey({ itemId, variantId: null, meal: false, addOnIds: [] });
    return state.cart.find((row) => row.key === key) || null;
  }

  function flyTarget() {
    const bar = dom.mobileBagBar && !dom.mobileBagBar.hidden && getComputedStyle(dom.mobileBagBar).display !== 'none' ? dom.mobileBagBar : null;
    const trig = dom.cartTrigger && dom.cartTrigger.offsetParent !== null ? dom.cartTrigger : null;
    return window.innerWidth <= 900 && bar ? bar : trig || bar;
  }

  function makeQtyStepper(qty, { label, onDec, onInc, small = true }) {
    const wrap = el('div', small ? 'qty-stepper qty-stepper-sm' : 'qty-stepper');
    const dec = el('button');
    dec.type = 'button';
    dec.setAttribute('aria-label', `Decrease quantity of ${label}`);
    dec.appendChild(svgUse('icon-minus', 'icon icon-xs'));
    dec.addEventListener('click', onDec);
    const val = el('span', '', String(qty));
    val.setAttribute('aria-live', 'polite');
    const inc = el('button');
    inc.type = 'button';
    inc.setAttribute('aria-label', `Increase quantity of ${label}`);
    inc.appendChild(svgUse('icon-plus', 'icon icon-xs'));
    inc.addEventListener('click', onInc);
    wrap.append(dec, val, inc);
    return wrap;
  }

  /* ------------------------------------------------------------------------
     Dish card (shared by home rail + menu page)
     ------------------------------------------------------------------------ */
  const TINTS = ['#fff0b8', '#ffe3d6', '#e6f4d9', '#e1eefc', '#f6e6ff', '#ffe9c2'];

  function buildControl(item) {
    const wrap = el('div', 'dish-ctl');
    const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
    const line = !hasVariants ? getPlainCartLine(item.id) : null;
    if (line) {
      wrap.appendChild(
        makeQtyStepper(line.qty, {
          label: item.name,
          onDec: () => setLineQty(line.key, line.qty - 1),
          onInc: () => setLineQty(line.key, line.qty + 1),
        })
      );
    } else {
      const btn = el('button', 'add-btn');
      btn.type = 'button';
      btn.appendChild(svgUse('icon-plus', 'icon icon-xs'));
      btn.appendChild(el('span', '', hasVariants ? 'Choose' : 'Add'));
      btn.setAttribute('aria-label', hasVariants ? `Choose options for ${item.name}` : `Add ${item.name} to bag`);
      btn.addEventListener('click', () => (hasVariants ? openCustomizer(item.id, btn) : quickAdd(item.id, btn)));
      wrap.appendChild(btn);
    }
    return wrap;
  }

  function renderDish(item, index = 0, { tilt = false } = {}) {
    const resolved = LOGIC.resolveItemForDiet(item, state.diet);
    const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
    const card = el('article', 'dish');
    card.dataset.id = item.id;
    card.style.setProperty('--i', String(index % 12));
    card.style.setProperty('--tint', TINTS[(DATA.categories.findIndex((c) => c.id === item.categoryId) + 6) % TINTS.length]);
    if (tilt) card.setAttribute('data-tilt', '4');

    const media = el('div', 'dish-media');
    media.setAttribute('role', 'button');
    media.tabIndex = 0;
    media.setAttribute('aria-label', `Customise ${item.name}`);
    media.addEventListener('click', () => openCustomizer(item.id, media));
    media.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCustomizer(item.id, media); }
    });
    media.appendChild(makeSafeImg(item.image, item.name));
    const flags = el('div', 'dish-flags');
    flags.appendChild(makeDietMark(resolved.displayDiet));
    const right = el('div', 'dish-flags-r');
    if (item.bestseller && !tilt) right.appendChild(el('span', 'badge-best', 'Fave'));
    if (item.isNew) right.appendChild(el('span', 'badge-new', 'New'));
    if (item.spice > 0) right.appendChild(makeSpiceBadge(item.spice));
    flags.appendChild(right);
    media.appendChild(flags);
    card.appendChild(media);

    const body = el('div', 'dish-body');
    body.appendChild(el('h3', 'dish-title', item.name));
    body.lastChild.addEventListener('click', () => openCustomizer(item.id, body.lastChild));
    body.appendChild(el('p', 'dish-desc', item.description));
    const hints = [];
    if (hasVariants) hints.push(item.variants.some((v) => v.diet) ? 'Veg or Non-Veg' : `${item.variants.length} sizes`);
    if (item.mealEligible) hints.push(`Meal +${LOGIC.formatINR(DATA.brand.mealUpgradePrice)}`);
    if (hints.length) body.appendChild(el('p', 'var-note', hints.join(' · ')));

    const foot = el('div', 'dish-foot');
    const price = el('div', 'price');
    if (hasVariants && state.diet === 'all') price.appendChild(el('small', '', 'From'));
    price.appendChild(document.createTextNode(LOGIC.formatINR(resolved.displayPrice)));
    foot.append(price, buildControl(item));
    body.appendChild(foot);
    card.appendChild(body);
    syncCardBagState(card);
    return card;
  }

  function syncCardBagState(card) {
    const id = card.dataset.id;
    const qty = getItemTotalQty(id);
    card.classList.toggle('in-cart', qty > 0);
    const media = card.querySelector('.dish-media');
    let pip = media.querySelector('.cart-pip');
    if (qty > 0) {
      if (!pip) { pip = el('span', 'cart-pip'); media.appendChild(pip); }
      pip.textContent = `${qty} in bag`;
    } else if (pip) pip.remove();
  }

  function refreshDishControls() {
    document.querySelectorAll('.dish[data-id]').forEach((card) => {
      const item = itemById.get(card.dataset.id);
      if (!item) return;
      const old = card.querySelector('.dish-ctl');
      if (old) old.replaceWith(buildControl(item));
      syncCardBagState(card);
    });
  }

  /* ------------------------------------------------------------------------
     Home sections
     ------------------------------------------------------------------------ */
  function renderBestsellers() {
    dom.bestsellersGrid.replaceChildren();
    DATA.items.filter((i) => i.bestseller).forEach((item, i) => {
      const card = renderDish(item, i, { tilt: true });
      card.setAttribute('data-reveal', '');
      card.style.setProperty('--d', String(i % 4));
      dom.bestsellersGrid.appendChild(card);
    });
    FX.bindDrag(dom.bestsellersGrid);
    FX.observe(dom.bestsellersGrid);
    FX.bindPointerFx(dom.bestsellersGrid);

    const step = () => Math.min(dom.bestsellersGrid.clientWidth * 0.8, 640);
    const sync = () => {
      const g = dom.bestsellersGrid;
      dom.railPrev.disabled = g.scrollLeft < 8;
      dom.railNext.disabled = g.scrollLeft + g.clientWidth >= g.scrollWidth - 8;
    };
    dom.railPrev.addEventListener('click', () => dom.bestsellersGrid.scrollBy({ left: -step(), behavior: 'smooth' }));
    dom.railNext.addEventListener('click', () => dom.bestsellersGrid.scrollBy({ left: step(), behavior: 'smooth' }));
    dom.bestsellersGrid.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  function renderCategoryPreview() {
    dom.categoryPreviewGrid.replaceChildren();
    DATA.categories.forEach((cat, k) => {
      const catItems = DATA.items.filter((i) => i.categoryId === cat.id);
      const minPrice = Math.min(...catItems.map((i) => i.price));
      const tile = el('a', 'cat-tile');
      tile.href = `menu.html?category=${encodeURIComponent(cat.id)}`;
      tile.setAttribute('data-reveal', '');
      tile.style.setProperty('--d', String(k % 6));
      tile.appendChild(makeSafeImg(cat.image, '', '(max-width: 640px) 45vw, 180px'));
      const go = el('span', 'cat-go');
      go.setAttribute('aria-hidden', 'true');
      go.appendChild(svgUse('icon-arrow-up-right', 'icon icon-xs'));
      tile.appendChild(go);
      tile.appendChild(el('h3', 'display', cat.label));
      tile.appendChild(el('p', '', `${catItems.length} ${catItems.length === 1 ? 'dish' : 'dishes'} · from ${LOGIC.formatINR(minPrice)}`));
      dom.categoryPreviewGrid.appendChild(tile);
    });
    FX.observe(dom.categoryPreviewGrid);
  }

  function renderRatings() {
    if (!dom.ratingRow) return;
    dom.ratingRow.replaceChildren();
    for (const r of DATA.brand.ratings) {
      const pill = el('div', 'rating-pill');
      pill.appendChild(el('span', 'score', r.score.toFixed(1)));
      const copy = el('div');
      copy.appendChild(el('strong', '', r.platform));
      copy.appendChild(el('small', '', `${r.outlet} · ${r.count.toLocaleString('en-IN')} reviews`));
      pill.appendChild(copy);
      dom.ratingRow.appendChild(pill);
    }
  }

  function renderReviews() {
    if (!dom.reviewsGrid) return;
    dom.reviewsGrid.replaceChildren();
    for (let pass = 0; pass < 2; pass += 1) {
      for (const r of DATA.brand.reviews) {
        const card = el('figure', 'review-card');
        if (pass === 1) { card.setAttribute('aria-hidden', 'true'); }
        card.appendChild(el('blockquote', '', r.quote));
        const meta = el('figcaption', 'review-meta');
        meta.appendChild(el('span', 'avatar', r.author.charAt(0).toUpperCase()));
        const who = el('div');
        who.appendChild(el('strong', '', r.author));
        who.appendChild(el('small', '', r.outlet));
        meta.appendChild(who);
        meta.appendChild(el('span', 'src-tag', r.source));
        card.appendChild(meta);
        dom.reviewsGrid.appendChild(card);
      }
    }
  }

  function mapsUrl(o) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`The Burger Company ${o.area} ${o.city}`)}`;
  }

  function matchOutlets(city) {
    const q = state.outletQuery.trim().toLowerCase();
    return SITE.outlets.filter((o) => (city === 'All' || o.city === city) && (!q || `${o.city} ${o.area} ${o.address}`.toLowerCase().includes(q)));
  }

  function renderOutlets() {
    if (!dom.outletGrid) return;
    const cities = ['All', ...new Set(SITE.outlets.map((o) => o.city))];
    dom.cityChips.replaceChildren();
    for (const c of cities) {
      const b = el('button', 'city-chip', `${c} ${matchOutlets(c).length}`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.city === c));
      b.addEventListener('click', () => { state.city = c; renderOutlets(); });
      dom.cityChips.appendChild(b);
    }
    const list = matchOutlets(state.city);
    dom.outletGrid.replaceChildren();
    list.forEach((o, i) => {
      const card = el('article', 'outlet');
      card.style.animationDelay = `${Math.min(i, 12) * 40}ms`;
      card.appendChild(el('span', 'city', o.city));
      card.appendChild(el('h3', 'display', o.area));
      card.appendChild(el('address', '', o.address + (o.note ? ` · ${o.note}` : '')));
      const foot = el('footer');
      if (o.rating) {
        const rate = el('span', 'rate');
        rate.appendChild(svgUse('icon-star', 'icon'));
        rate.appendChild(document.createTextNode(o.rating.toFixed(1)));
        const sub = el('span', '', ` · ${o.ratingSrc}`);
        sub.style.cssText = 'font-weight:500;color:var(--muted);font-size:.8rem';
        rate.appendChild(sub);
        foot.appendChild(rate);
      } else foot.appendChild(el('span', ''));
      const links = el('div', 'links');
      const listing = el('a');
      listing.href = o.url; listing.target = '_blank'; listing.rel = 'noopener';
      listing.setAttribute('aria-label', `${o.area}, ${o.city} on ${o.via} (opens in a new tab)`);
      listing.appendChild(document.createTextNode(o.via));
      listing.appendChild(svgUse('icon-arrow-up-right', 'icon icon-xs'));
      const map = el('a', 'map-link');
      map.href = mapsUrl(o); map.target = '_blank'; map.rel = 'noopener';
      map.setAttribute('aria-label', `${o.area}, ${o.city} on Google Maps (opens in a new tab)`);
      map.appendChild(svgUse('icon-map-pin', 'icon icon-xs'));
      map.appendChild(document.createTextNode('Maps'));
      links.append(listing, map);
      foot.appendChild(links);
      card.appendChild(foot);
      dom.outletGrid.appendChild(card);
    });
    if (dom.outCount) {
      dom.outCount.replaceChildren(document.createTextNode('Showing '), el('b', '', list.length), document.createTextNode(` of ${SITE.outlets.length} listed outlets`));
    }
    if (dom.outEmpty) dom.outEmpty.hidden = list.length > 0;
  }

  function renderFranchise() {
    if (!dom.frTabs) return;
    if (!state.frFormat) state.frFormat = SITE.franchise[0].id;
    dom.frTabs.replaceChildren();
    SITE.franchise.forEach((f) => {
      const t = el('button', 'fr-tab', f.label);
      t.type = 'button';
      t.setAttribute('role', 'tab');
      t.id = `fr-tab-${f.id}`;
      t.setAttribute('aria-selected', String(f.id === state.frFormat));
      t.setAttribute('aria-controls', 'fr-panel');
      t.addEventListener('click', () => { state.frFormat = f.id; renderFranchise(); });
      t.addEventListener('keydown', (e) => {
        const idx = SITE.franchise.findIndex((x) => x.id === state.frFormat);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = SITE.franchise[(idx + (e.key === 'ArrowRight' ? 1 : SITE.franchise.length - 1)) % SITE.franchise.length];
          state.frFormat = next.id; renderFranchise(); $(`fr-tab-${next.id}`).focus();
        }
      });
      dom.frTabs.appendChild(t);
    });
    const f = SITE.franchise.find((x) => x.id === state.frFormat);
    dom.frPanel.setAttribute('aria-labelledby', `fr-tab-${f.id}`);
    dom.frPanel.replaceChildren();
    dom.frPanel.appendChild(el('h3', 'display', f.tag));
    dom.frPanel.appendChild(el('p', '', f.blurb));
    const grid = el('div', 'fr-stats');
    for (const [k, v] of f.stats) {
      const s = el('div', 'fr-stat');
      s.appendChild(el('small', '', k));
      s.appendChild(el('b', '', v));
      grid.appendChild(s);
    }
    dom.frPanel.appendChild(grid);
    if (f.includes) dom.frPanel.appendChild(el('p', 'fr-includes', f.includes));
    const src = el('p', 'fine');
    src.appendChild(document.createTextNode('Source: '));
    const a = el('a', '', f.src);
    a.href = f.srcUrl; a.target = '_blank'; a.rel = 'noopener';
    a.style.cssText = 'text-decoration:underline;text-underline-offset:3px';
    src.appendChild(a);
    dom.frPanel.appendChild(src);
  }

  /* ------------------------------------------------------------------------
     Menu page
     ------------------------------------------------------------------------ */
  function readUrlFilters() {
    if (!dom.menuSections) return;
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    if (cat && categoryById.has(cat)) state.category = cat;
    const diet = params.get('diet');
    if (diet === 'veg' || diet === 'non-veg') state.diet = diet;
    const flag = params.get('flag');
    if (flag === 'spicy' || flag === 'new') state.flag = flag;
    const q = params.get('q');
    if (q) state.query = q.slice(0, 60);
    try { state.view = localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'; } catch { /* ignore */ }
  }

  function syncFilterControlsUI() {
    if (dom.menuSearch) {
      dom.menuSearch.value = state.query;
      if (dom.searchClear) dom.searchClear.hidden = state.query.length === 0;
    }
    if (dom.dietFilters) dom.dietFilters.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.diet === state.diet)));
    if (dom.flagFilters) dom.flagFilters.querySelectorAll('.flag-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.flag === state.flag)));
    if (dom.viewToggle) dom.viewToggle.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  }

  function filtersActive() { return state.diet !== 'all' || state.flag !== 'all' || state.query.trim() !== ''; }

  function renderCategoryPills() {
    if (!dom.categoryPills) return;
    dom.categoryPills.replaceChildren();
    for (const cat of DATA.categories) {
      const count = DATA.items.filter((i) => i.categoryId === cat.id).length;
      const btn = el('button', 'cat-pill');
      btn.type = 'button';
      btn.dataset.category = cat.id;
      btn.appendChild(makeSafeImg(cat.image, '', '48px'));
      btn.appendChild(document.createTextNode(cat.label + ' '));
      btn.appendChild(el('small', '', String(count)));
      btn.addEventListener('click', () => scrollToCategory(cat.id));
      dom.categoryPills.appendChild(btn);
    }
  }

  function setActivePill(id) {
    if (!dom.categoryPills || state.activePill === id) return;
    state.activePill = id;
    dom.categoryPills.querySelectorAll('.cat-pill').forEach((p) => {
      const on = p.dataset.category === id;
      if (on) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
      if (on) {
        const rail = dom.categoryPills;
        rail.scrollTo({ left: p.offsetLeft - rail.clientWidth / 2 + p.offsetWidth / 2, behavior: FX.reduce ? 'auto' : 'smooth' });
      }
    });
  }

  function scrollToCategory(id) {
    const target = document.getElementById(`cat-${id}`);
    if (!target) return;
    target.scrollIntoView({ behavior: FX.reduce ? 'auto' : 'smooth', block: 'start' });
    setActivePill(id);
    history.replaceState(null, '', `?category=${encodeURIComponent(id)}`);
  }

  let spy = null;
  function bindScrollSpy() {
    if (spy) spy.disconnect();
    if (!('IntersectionObserver' in window)) return;
    const offset = (dom.header ? dom.header.offsetHeight : 68) + 170;
    spy = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActivePill(vis[0].target.dataset.cat);
    }, { rootMargin: `-${offset}px 0px -55% 0px`, threshold: 0 });
    document.querySelectorAll('.msec').forEach((s) => spy.observe(s));
  }

  function renderMenu() {
    if (!dom.menuSections) return;
    const filtered = LOGIC.filterMenuItems(DATA.items, { category: 'all', diet: state.diet, flag: state.flag, query: state.query });
    const byCat = new Map();
    for (const it of filtered) {
      if (!byCat.has(it.categoryId)) byCat.set(it.categoryId, []);
      byCat.get(it.categoryId).push(it);
    }

    dom.menuSections.replaceChildren();
    let n = 0;
    for (const cat of DATA.categories) {
      const list = byCat.get(cat.id);
      if (!list) continue;
      const sec = el('section', 'msec');
      sec.id = `cat-${cat.id}`;
      sec.dataset.cat = cat.id;
      sec.setAttribute('aria-labelledby', `h-${cat.id}`);
      const head = el('header', 'msec-head');
      head.appendChild(makeSafeImg(cat.image, '', '100px'));
      const t = el('div');
      const h = el('h2', 'display', cat.label);
      h.id = `h-${cat.id}`;
      t.appendChild(h);
      t.appendChild(el('p', '', `${list.length} ${list.length === 1 ? 'dish' : 'dishes'} · from ${LOGIC.formatINR(Math.min(...list.map((i) => i.price)))}`));
      head.append(t, el('span', 'msec-line'));
      sec.appendChild(head);
      const grid = el('div', `mgrid${state.view === 'list' ? ' is-list' : ''}`);
      list.forEach((item, i) => { grid.appendChild(renderDish(item, i)); n += 1; });
      sec.appendChild(grid);
      dom.menuSections.appendChild(sec);
    }

    if (dom.menuCount) {
      dom.menuCount.replaceChildren(document.createTextNode('Showing '), el('b', '', filtered.length), document.createTextNode(` of ${DATA.items.length} dishes`));
    }
    if (dom.resetFiltersTop) dom.resetFiltersTop.hidden = !filtersActive();
    const empty = filtered.length === 0;
    dom.menuEmpty.hidden = !empty;
    if (empty) {
      dom.menuEmptyText.textContent = state.query
        ? `No dishes found for “${state.query}”. Try another word or clear the filters.`
        : 'No dishes match this combination of filters.';
    }
    if (dom.categoryPills) {
      dom.categoryPills.querySelectorAll('.cat-pill').forEach((p) => { p.hidden = !byCat.has(p.dataset.category); });
      state.activePill = null;
      const first = [...byCat.keys()][0];
      if (first) setActivePill(first);
    }
    bindScrollSpy();
  }

  function resetFilters() {
    state.diet = 'all'; state.flag = 'all'; state.query = '';
    syncFilterControlsUI();
    renderMenu();
  }

  function quickAdd(itemId, srcEl) {
    const item = itemById.get(itemId);
    if (!item) return;
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      openCustomizer(itemId, srcEl || document.activeElement);
      return;
    }
    const card = srcEl && srcEl.closest ? srcEl.closest('.dish, .spot-chip, .spot-stage') : null;
    const pic = card ? card.querySelector('img') : null;
    state.cart = LOGIC.upsertCartItem(state.cart, { itemId, qty: 1 }, DATA);
    saveCart();
    renderCartAndCounts();
    refreshDishControls();
    FX.fly(pic, flyTarget());
    showToast(`Added ${item.name} to bag`);
  }

  function setLineQty(key, nextQty) {
    state.cart = LOGIC.updateCartQuantity(state.cart, key, nextQty, DATA.brand.maxLineQty);
    saveCart();
    renderCartAndCounts();
    refreshDishControls();
  }

  function renderCartAndCounts() {
    const totals = LOGIC.calculateCartTotals(state.cart, DATA);
    dom.headerCartCount.textContent = String(totals.itemCount);
    dom.headerCartTotal.textContent = LOGIC.formatINR(totals.subtotal);
    dom.cartTrigger.setAttribute('aria-label', `Bag ${totals.itemCount} ${LOGIC.formatINR(totals.subtotal)}, open order bag`);

    dom.mobileBagBar.hidden = totals.itemCount === 0;
    document.body.classList.toggle('has-bag', totals.itemCount > 0);
    dom.mobileBagCount.textContent = `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'}`;
    dom.mobileBagTotal.textContent = `${LOGIC.formatINR(totals.grandTotal)} incl. GST`;

    const hasItems = state.cart.length > 0;
    dom.cartEmpty.hidden = hasItems;
    dom.cartFilled.hidden = !hasItems;
    dom.cartLinesLabel.textContent = `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'} in bag`;
    dom.billSubtotal.textContent = LOGIC.formatINR(totals.subtotal);
    dom.billGst.textContent = LOGIC.formatINR(totals.gst);
    dom.billTotal.textContent = LOGIC.formatINR(totals.grandTotal);
    dom.placeOrderBtn.textContent = `Place Demo Order — ${LOGIC.formatINR(totals.grandTotal)}`;

    dom.cartItems.replaceChildren();
    for (const row of state.cart) {
      const item = itemById.get(row.itemId);
      if (!item) continue;

      const variant =
        row.variantId && Array.isArray(item.variants)
          ? item.variants.find((v) => v.id === row.variantId)
          : null;
      const lineDiet = variant && variant.diet ? variant.diet : item.diet;
      const unitPrice = LOGIC.calculateLineUnitPrice(item, row, DATA);
      const lineTotal = unitPrice * row.qty;

      const card = el('div', 'cart-line');
      const top = el('div', 'cart-line-top');
      const info = el('div');

      const titleRow = el('div', 'cart-line-title');
      titleRow.appendChild(makeDietMark(lineDiet));
      titleRow.appendChild(el('span', '', item.name));
      info.appendChild(titleRow);

      const metaParts = [];
      if (variant) metaParts.push(variant.label);
      if (row.meal) metaParts.push('Meal Combo (+₹89)');
      if (row.addOnIds.length > 0) {
        const names = row.addOnIds.map((id) => addOnById.get(id)?.name || id);
        metaParts.push(`Add-ons: ${names.join(', ')}`);
      }
      if (metaParts.length > 0) {
        info.appendChild(el('p', 'cart-line-meta', metaParts.join(' • ')));
      }

      const removeBtn = el('button', 'cart-line-remove');
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', `Remove ${item.name} from bag`);
      removeBtn.appendChild(svgUse('icon-trash', 'icon icon-xs'));
      removeBtn.addEventListener('click', () => {
        setLineQty(row.key, 0);
        showToast(`Removed ${item.name}`);
      });

      top.append(info, removeBtn);
      card.appendChild(top);

      const bottom = el('div', 'cart-line-bottom');
      bottom.appendChild(
        makeQtyStepper(row.qty, {
          label: item.name,
          onDec: () => setLineQty(row.key, row.qty - 1),
          onInc: () => setLineQty(row.key, row.qty + 1),
        })
      );
      bottom.appendChild(el('span', 'cart-line-price', LOGIC.formatINR(lineTotal)));
      card.appendChild(bottom);

      dom.cartItems.appendChild(card);
    }
  }

  /* ------------------------------------------------------------------------
     Customizer Modal
     ------------------------------------------------------------------------ */
  function openCustomizer(itemId, triggerEl) {
    const item = itemById.get(itemId);
    if (!item) return;

    state.lastFocusedEl = triggerEl || document.activeElement;
    state.modalItemId = item.id;
    state.modalQty = 1;
    state.modalMeal = false;
    state.modalAddOns = new Set();

    const resolved = LOGIC.resolveItemForDiet(item, state.diet);
    state.modalVariantId = resolved.activeVariant ? resolved.activeVariant.id : null;

    dom.customizerImage.src = (resolved.activeVariant && resolved.activeVariant.image) || item.image;
    dom.customizerImage.alt = item.name;
    dom.customizerImage.onerror = function onErr() {
      dom.customizerImage.onerror = null;
      dom.customizerImage.src = FALLBACK_SVG;
    };

    dom.customizerTitle.textContent = item.name;
    dom.customizerDesc.textContent = item.description;

    dom.customizerBadges.replaceChildren();
    dom.customizerBadges.appendChild(makeDietMark(resolved.displayDiet));
    if (item.isNew) dom.customizerBadges.appendChild(el('span', 'badge-new', 'New'));
    if (item.spice > 0) dom.customizerBadges.appendChild(makeSpiceBadge(item.spice));

    // Variants
    const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
    dom.variantGroup.hidden = !hasVariants;
    dom.variantOptions.replaceChildren();
    if (hasVariants) {
      for (const variant of item.variants) {
        const label = el('label', 'opt-card');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'custom-variant';
        input.value = variant.id;
        input.checked = variant.id === state.modalVariantId;
        input.addEventListener('change', () => {
          state.modalVariantId = variant.id;
          dom.customizerImage.src = variant.image || item.image;
          updateCustomizerTotal();
        });
        const copy = el('span', 'opt-card-copy');
        copy.appendChild(el('strong', '', variant.label));
        if (variant.diet) {
          copy.appendChild(el('span', '', variant.diet === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'));
        }
        label.append(input, copy, el('span', 'opt-card-price', LOGIC.formatINR(variant.price)));
        dom.variantOptions.appendChild(label);
      }
    }

    // Meal upgrade
    dom.mealGroup.hidden = !item.mealEligible;
    dom.mealCheckbox.checked = false;

    // Add-ons
    dom.addonsGroup.hidden = !item.allowsAddOns;
    dom.addonOptions.replaceChildren();
    if (item.allowsAddOns) {
      for (const addon of DATA.addOns) {
        const label = el('label', 'opt-card');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = addon.id;
        input.addEventListener('change', () => {
          if (input.checked) state.modalAddOns.add(addon.id);
          else state.modalAddOns.delete(addon.id);
          updateCustomizerTotal();
        });
        const copy = el('span', 'opt-card-copy');
        copy.appendChild(el('strong', '', addon.name));
        copy.appendChild(el('span', '', 'Vegetarian Add-on'));
        label.append(input, copy, el('span', 'opt-card-price', `+${LOGIC.formatINR(addon.price)}`));
        dom.addonOptions.appendChild(label);
      }
    }

    dom.customizerQty.textContent = String(state.modalQty);
    updateCustomizerTotal();

    dom.customizerOverlay.hidden = false;
    document.body.classList.add('overlay-open');
    dom.customizerClose.focus();
  }

  function updateCustomizerTotal() {
    const item = itemById.get(state.modalItemId);
    if (!item) return;
    const unit = LOGIC.calculateLineUnitPrice(
      item,
      {
        variantId: state.modalVariantId,
        meal: state.modalMeal,
        addOnIds: [...state.modalAddOns],
      },
      DATA
    );
    dom.customizerQty.textContent = String(state.modalQty);
    dom.customizerAddBtn.textContent = `Add to Bag — ${LOGIC.formatINR(unit * state.modalQty)}`;
  }

  function closeCustomizer() {
    if (dom.customizerOverlay.hidden) return;
    dom.customizerOverlay.hidden = true;
    document.body.classList.remove('overlay-open');
    state.modalItemId = null;
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function commitCustomizer() {
    const item = itemById.get(state.modalItemId);
    if (!item) return;
    state.cart = LOGIC.upsertCartItem(
      state.cart,
      {
        itemId: item.id,
        variantId: state.modalVariantId,
        meal: state.modalMeal,
        addOnIds: [...state.modalAddOns],
        qty: state.modalQty,
      },
      DATA
    );
    saveCart();
    renderCartAndCounts();
    refreshDishControls();
    FX.fly(dom.customizerImage, flyTarget());
    closeCustomizer();
    showToast(`Added ${item.name} to bag`);
  }

  /* ------------------------------------------------------------------------
     Cart Drawer & Demo Checkout
     ------------------------------------------------------------------------ */
  function openCartDrawer(triggerEl) {
    state.lastFocusedEl = triggerEl || document.activeElement;
    dom.cartView.hidden = false;
    dom.receiptView.hidden = true;
    dom.drawerTitle.textContent = 'Your Order Bag';
    dom.drawerSubtitle.textContent = 'Prices exclude 5% GST';
    dom.cartOverlay.hidden = false;
    dom.cartTrigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('overlay-open');
    dom.cartClose.focus();
  }

  function closeCartDrawer() {
    if (dom.cartOverlay.hidden) return;
    dom.cartOverlay.hidden = true;
    dom.cartTrigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('overlay-open');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function syncDiningModeUI() {
    dom.diningModes.querySelectorAll('.mode-btn').forEach((btn) => {
      const active = btn.dataset.mode === state.diningMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (state.diningMode === 'delivery') {
      dom.coAddressLabel.textContent = 'Delivery Address';
      dom.coAddress.placeholder = 'Flat / street / sector / landmark';
    } else if (state.diningMode === 'takeaway') {
      dom.coAddressLabel.textContent = 'Pickup Note (Optional)';
      dom.coAddress.placeholder = 'Outlet area or preferred pickup time';
    } else {
      dom.coAddressLabel.textContent = 'Table / Seating Note (Optional)';
      dom.coAddress.placeholder = 'e.g. Table 4, no onions';
    }
  }

  function clearCheckoutErrors() {
    [dom.coName, dom.coPhone, dom.coAddress].forEach((input) => input.removeAttribute('aria-invalid'));
    dom.coNameError.textContent = '';
    dom.coPhoneError.textContent = '';
    dom.coAddressError.textContent = '';
    dom.coPaymentError.textContent = '';
    dom.checkoutErrorSummary.hidden = true;
    dom.checkoutErrorSummary.textContent = '';
  }

  function handleCheckoutSubmit(event) {
    event.preventDefault();
    if (state.cart.length === 0) return;

    clearCheckoutErrors();
    const formData = new FormData(dom.checkoutForm);
    const result = LOGIC.validateCheckoutForm({
      name: formData.get('name'),
      phone: formData.get('phone'),
      diningMode: state.diningMode,
      address: formData.get('address'),
      paymentMethod: formData.get('paymentMethod'),
    });

    if (!result.valid) {
      const fieldMap = {
        name: [dom.coName, dom.coNameError],
        phone: [dom.coPhone, dom.coPhoneError],
        address: [dom.coAddress, dom.coAddressError],
      };
      const errorList = Object.entries(result.errors);
      let firstField = null;
      for (const [key, msg] of errorList) {
        if (fieldMap[key]) {
          fieldMap[key][0].setAttribute('aria-invalid', 'true');
          fieldMap[key][1].textContent = msg;
          if (!firstField) firstField = fieldMap[key][0];
        } else if (key === 'paymentMethod') {
          dom.coPaymentError.textContent = msg;
        }
      }
      dom.checkoutErrorSummary.hidden = false;
      dom.checkoutErrorSummary.textContent = `Please fix ${errorList.length} ${errorList.length === 1 ? 'field' : 'fields'} before placing your demo order.`;
      if (firstField) firstField.focus();
      else dom.checkoutErrorSummary.focus();
      return;
    }

    const totals = LOGIC.calculateCartTotals(state.cart, DATA);
    const orderId = LOGIC.generateOrderId();
    const timestamp = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    renderReceipt({
      orderId,
      timestamp,
      customer: result.normalized,
      items: state.cart.map((row) => {
        const item = itemById.get(row.itemId);
        const variant =
          row.variantId && Array.isArray(item.variants)
            ? item.variants.find((v) => v.id === row.variantId)
            : null;
        return {
          name: item.name,
          variantLabel: variant ? variant.label : null,
          meal: row.meal,
          addOnNames: row.addOnIds.map((id) => addOnById.get(id)?.name || id),
          qty: row.qty,
          lineTotal: LOGIC.calculateLineUnitPrice(item, row, DATA) * row.qty,
        };
      }),
      totals,
    });

    dom.cartView.hidden = true;
    dom.receiptView.hidden = false;
    dom.drawerTitle.textContent = 'Order Receipt';
    dom.drawerSubtitle.textContent = `${orderId} • Demo Confirmation`;
    dom.receiptPrintBtn.focus();
  }

  function renderReceipt(order) {
    state.receiptOrder = order;
    dom.receiptOrderId.textContent = order.orderId;
    const modeLabels = { delivery: 'Delivery', takeaway: 'Takeaway', 'dine-in': 'Dine-In' };
    const payLabels = { upi: 'UPI (Demo)', card: 'Card (Demo)', cash: 'Cash (Demo)' };
    dom.receiptMeta.textContent = `${order.timestamp} • ${modeLabels[order.customer.diningMode]} • ${payLabels[order.customer.paymentMethod]}`;

    dom.receiptCustomer.replaceChildren();
    dom.receiptCustomer.appendChild(el('strong', '', order.customer.name));
    dom.receiptCustomer.appendChild(document.createElement('br'));
    dom.receiptCustomer.appendChild(el('span', '', `+91 ${order.customer.phone}`));
    if (order.customer.address) {
      dom.receiptCustomer.appendChild(document.createElement('br'));
      dom.receiptCustomer.appendChild(el('span', '', order.customer.address));
    }

    dom.receiptItems.replaceChildren();
    for (const line of order.items) {
      const row = el('div', 'receipt-line');
      const left = el('div');
      let label = `${line.qty}× ${line.name}`;
      if (line.variantLabel) label += ` (${line.variantLabel})`;
      left.appendChild(el('strong', '', label));
      const extras = [];
      if (line.meal) extras.push('Meal Combo');
      if (line.addOnNames.length > 0) extras.push(line.addOnNames.join(', '));
      if (extras.length > 0) {
        left.appendChild(el('div', 'cart-line-meta', extras.join(' • ')));
      }
      row.append(left, el('span', '', LOGIC.formatINR(line.lineTotal)));
      dom.receiptItems.appendChild(row);
    }

    dom.receiptTotals.replaceChildren();
    const rSub = el('div', 'bill-row');
    rSub.append(el('span', '', 'Item Subtotal'), el('span', '', LOGIC.formatINR(order.totals.subtotal)));
    const rGst = el('div', 'bill-row');
    rGst.append(el('span', '', 'GST (5%)'), el('span', '', LOGIC.formatINR(order.totals.gst)));
    const rTot = el('div', 'bill-row bill-total');
    rTot.append(el('span', '', 'Grand Total'), el('span', '', LOGIC.formatINR(order.totals.grandTotal)));
    dom.receiptTotals.append(rSub, rGst, rTot);
  }

  function handleFranchiseSubmit(event) {
    event.preventDefault();
    [dom.frName, dom.frCity, dom.frPhone].forEach((input) => input.removeAttribute('aria-invalid'));
    dom.frNameError.textContent = '';
    dom.frCityError.textContent = '';
    dom.frPhoneError.textContent = '';
    dom.franchiseSuccess.hidden = true;

    const result = LOGIC.validateFranchiseForm({
      name: dom.frName.value,
      city: dom.frCity.value,
      phone: dom.frPhone.value,
    });

    if (!result.valid) {
      const pairs = [
        ['name', dom.frName, dom.frNameError],
        ['city', dom.frCity, dom.frCityError],
        ['phone', dom.frPhone, dom.frPhoneError],
      ];
      let first = null;
      for (const [key, input, errEl] of pairs) {
        if (result.errors[key]) {
          input.setAttribute('aria-invalid', 'true');
          errEl.textContent = result.errors[key];
          if (!first) first = input;
        }
      }
      if (first) first.focus();
      return;
    }

    dom.franchiseSuccess.hidden = false;
    const fmt = dom.frFormat && dom.frFormat.value ? ` · ${dom.frFormat.value}` : '';
    dom.franchiseSuccess.textContent = `Demo enquiry captured for ${result.normalized.name} (${result.normalized.city}${fmt}). Real enquiries: ${DATA.brand.phone}.`;
    dom.franchiseForm.reset();
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */
  function closeNav() {
    if (!dom.primaryNav.classList.contains('is-open')) return;
    dom.primaryNav.classList.remove('is-open');
    dom.navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('overlay-open');
    dom.navToggle.querySelector('use').setAttribute('href', '#icon-menu');
  }

  function bindEvents() {
    // Mobile nav
    dom.navToggle.addEventListener('click', () => {
      if (!dom.primaryNav.classList.contains('is-open') && dom.header) {
        dom.primaryNav.style.setProperty('--nav-top', `${Math.max(0, dom.header.getBoundingClientRect().bottom)}px`);
      }
      const open = dom.primaryNav.classList.toggle('is-open');
      dom.navToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('overlay-open', open);
      dom.navToggle.querySelector('use').setAttribute('href', open ? '#icon-close' : '#icon-menu');
      if (open && dom.header) dom.header.classList.remove('is-hidden');
    });
    dom.primaryNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));
    window.matchMedia('(min-width: 901px)').addEventListener('change', closeNav);

    // Menu controls
    if (dom.menuSearch) {
      let t = 0;
      dom.menuSearch.addEventListener('input', () => {
        state.query = dom.menuSearch.value;
        if (dom.searchClear) dom.searchClear.hidden = state.query.length === 0;
        clearTimeout(t);
        t = setTimeout(renderMenu, 90);
      });
    }
    if (dom.searchClear) {
      dom.searchClear.addEventListener('click', () => {
        state.query = '';
        dom.menuSearch.value = '';
        dom.searchClear.hidden = true;
        renderMenu();
        dom.menuSearch.focus();
      });
    }
    if (dom.dietFilters) {
      dom.dietFilters.querySelectorAll('.seg-btn').forEach((btn) => btn.addEventListener('click', () => {
        state.diet = btn.dataset.diet;
        syncFilterControlsUI();
        renderMenu();
      }));
    }
    if (dom.flagFilters) {
      dom.flagFilters.querySelectorAll('.flag-btn').forEach((btn) => btn.addEventListener('click', () => {
        state.flag = state.flag === btn.dataset.flag ? 'all' : btn.dataset.flag;
        syncFilterControlsUI();
        renderMenu();
      }));
    }
    if (dom.viewToggle) {
      dom.viewToggle.querySelectorAll('button').forEach((btn) => btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        try { localStorage.setItem(VIEW_KEY, state.view); } catch { /* ignore */ }
        syncFilterControlsUI();
        document.querySelectorAll('.mgrid').forEach((g) => g.classList.toggle('is-list', state.view === 'list'));
      }));
    }
    if (dom.resetFiltersBtn) dom.resetFiltersBtn.addEventListener('click', resetFilters);
    if (dom.resetFiltersTop) dom.resetFiltersTop.addEventListener('click', resetFilters);

    // Spotlight sections on home: open / quick-add by data attribute
    document.addEventListener('click', (e) => {
      const add = e.target.closest('[data-quick-add]');
      if (add) { quickAdd(add.dataset.quickAdd, add); return; }
      const open = e.target.closest('[data-open-item]');
      if (open) openCustomizer(open.dataset.openItem, open);
    });

    // Outlet search
    if (dom.outletSearch) {
      let t = 0;
      dom.outletSearch.addEventListener('input', () => {
        state.outletQuery = dom.outletSearch.value;
        dom.outletSearchClear.hidden = state.outletQuery.length === 0;
        clearTimeout(t);
        t = setTimeout(renderOutlets, 90);
      });
      dom.outletSearchClear.addEventListener('click', () => {
        state.outletQuery = '';
        dom.outletSearch.value = '';
        dom.outletSearchClear.hidden = true;
        renderOutlets();
        dom.outletSearch.focus();
      });
      dom.outReset.addEventListener('click', () => {
        state.outletQuery = ''; state.city = 'All';
        dom.outletSearch.value = ''; dom.outletSearchClear.hidden = true;
        renderOutlets();
      });
    }

    // Video facade: load the YouTube player only on click (no third-party requests until then)
    if (dom.video) {
      const play = dom.video.querySelector('.video-play');
      play.addEventListener('click', (e) => {
        e.preventDefault();
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${dom.video.dataset.videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
        f.title = dom.video.dataset.videoTitle;
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        dom.video.replaceChildren(f);
        f.focus();
      });
    }

    // Customizer modal
    dom.customizerClose.addEventListener('click', closeCustomizer);
    dom.customizerOverlay.addEventListener('click', (e) => { if (e.target === dom.customizerOverlay) closeCustomizer(); });
    dom.mealCheckbox.addEventListener('change', () => { state.modalMeal = dom.mealCheckbox.checked; updateCustomizerTotal(); });
    dom.customizerQtyDec.addEventListener('click', () => { state.modalQty = Math.max(1, state.modalQty - 1); updateCustomizerTotal(); });
    dom.customizerQtyInc.addEventListener('click', () => { state.modalQty = Math.min(DATA.brand.maxLineQty, state.modalQty + 1); updateCustomizerTotal(); });
    dom.customizerAddBtn.addEventListener('click', commitCustomizer);

    // Cart drawer
    dom.cartTrigger.addEventListener('click', () => openCartDrawer(dom.cartTrigger));
    dom.mobileBagOpen.addEventListener('click', () => openCartDrawer(dom.mobileBagOpen));
    dom.cartClose.addEventListener('click', closeCartDrawer);
    dom.cartOverlay.addEventListener('click', (e) => { if (e.target === dom.cartOverlay) closeCartDrawer(); });
    dom.cartBrowseBtn.addEventListener('click', () => {
      closeCartDrawer();
      const body = document.getElementById('menu-body');
      if (body) body.scrollIntoView({ behavior: FX.reduce ? 'auto' : 'smooth' });
      else window.location.href = 'menu.html';
    });
    dom.diningModes.querySelectorAll('.mode-btn').forEach((btn) => btn.addEventListener('click', () => {
      state.diningMode = btn.dataset.mode;
      syncDiningModeUI();
    }));
    dom.clearCartBtn.addEventListener('click', () => {
      state.cart = [];
      saveCart();
      renderCartAndCounts();
      refreshDishControls();
      showToast('Order bag cleared');
    });
    dom.checkoutForm.addEventListener('submit', handleCheckoutSubmit);

    // Receipt actions
    dom.receiptPrintBtn.addEventListener('click', () => window.print());
    dom.receiptNewBtn.addEventListener('click', () => {
      state.cart = [];
      saveCart();
      dom.checkoutForm.reset();
      clearCheckoutErrors();
      renderCartAndCounts();
      refreshDishControls();
      closeCartDrawer();
      showToast('Ready for a new order');
    });

    if (dom.franchiseForm) dom.franchiseForm.addEventListener('submit', handleFranchiseSubmit);

    // Keep cart synchronized across tabs / pages
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        state.cart = loadCart();
        renderCartAndCounts();
        refreshDishControls();
      }
    });

    // Trap focus inside open dialogs, Escape closes the top-most one
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.customizerOverlay.hidden) closeCustomizer();
        else if (!dom.cartOverlay.hidden) closeCartDrawer();
        else if (dom.primaryNav.classList.contains('is-open')) { closeNav(); dom.navToggle.focus(); }
      }
      if (e.key === 'Tab') {
        const open = !dom.customizerOverlay.hidden ? dom.customizerModal : !dom.cartOverlay.hidden ? dom.cartDrawer : null;
        if (!open) return;
        const f = [...open.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((n) => !n.disabled && n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  readUrlFilters();
  syncFilterControlsUI();
  if (dom.bestsellersGrid) renderBestsellers();
  if (dom.categoryPreviewGrid) renderCategoryPreview();
  if (dom.categoryPills) renderCategoryPills();
  if (dom.menuSections) {
    renderMenu();
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    if (cat && categoryById.has(cat)) {
      // wait a frame so fonts/layout settle, then jump (no smooth scroll on arrival)
      requestAnimationFrame(() => {
        const target = document.getElementById(`cat-${cat}`);
        if (target) { target.scrollIntoView({ block: 'start' }); setActivePill(cat); }
      });
    }
  }
  renderRatings();
  renderReviews();
  if (dom.outletSearch) {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) { state.outletQuery = q.slice(0, 60); dom.outletSearch.value = state.outletQuery; dom.outletSearchClear.hidden = false; }
  }
  renderOutlets();
  renderFranchise();
  syncDiningModeUI();
  renderCartAndCounts();
  bindEvents();
  FX.observe(document);
  FX.bindPointerFx(document);
})();
