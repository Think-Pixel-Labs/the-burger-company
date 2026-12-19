(function () {
  'use strict';

  const DATA = window.TBC_DATA;
  const LOGIC = window.TBC_LOGIC;
  const STORAGE_KEY = 'tbc_cart_v1';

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
    diningMode: 'delivery',
    cart: loadCart(),
    modalItemId: null,
    modalQty: 1,
    modalVariantId: null,
    modalMeal: false,
    modalAddOns: new Set(),
    lastFocusedEl: null,
    receiptOrder: null,
  };

  const dom = {
    header: document.getElementById('site-header'),
    primaryNav: document.getElementById('primary-nav'),
    navToggle: document.getElementById('nav-toggle'),
    cartTrigger: document.getElementById('cart-trigger'),
    headerCartCount: document.getElementById('header-cart-count'),
    headerCartTotal: document.getElementById('header-cart-total'),
    bestsellersGrid: document.getElementById('bestsellers-grid'),
    categoryPreviewGrid: document.getElementById('category-preview-grid'),
    menuCount: document.getElementById('menu-count'),
    menuSearch: document.getElementById('menu-search'),
    searchClear: document.getElementById('search-clear'),
    dietFilters: document.getElementById('diet-filters'),
    flagFilters: document.getElementById('flag-filters'),
    categoryPills: document.getElementById('category-pills'),
    menuGrid: document.getElementById('menu-grid'),
    menuEmpty: document.getElementById('menu-empty'),
    menuEmptyText: document.getElementById('menu-empty-text'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    statsStrip: document.getElementById('stats-strip'),
    reviewsGrid: document.getElementById('reviews-grid'),
    franchiseForm: document.getElementById('franchise-form'),
    frName: document.getElementById('fr-name'),
    frCity: document.getElementById('fr-city'),
    frPhone: document.getElementById('fr-phone'),
    frNameError: document.getElementById('fr-name-error'),
    frCityError: document.getElementById('fr-city-error'),
    frPhoneError: document.getElementById('fr-phone-error'),
    franchiseSuccess: document.getElementById('franchise-success'),
    mobileBagBar: document.getElementById('mobile-bag-bar'),
    mobileBagCount: document.getElementById('mobile-bag-count'),
    mobileBagTotal: document.getElementById('mobile-bag-total'),
    mobileBagOpen: document.getElementById('mobile-bag-open'),
    customizerOverlay: document.getElementById('customizer-overlay'),
    customizerModal: document.getElementById('customizer-modal'),
    customizerClose: document.getElementById('customizer-close'),
    customizerImage: document.getElementById('customizer-image'),
    customizerBadges: document.getElementById('customizer-badges'),
    customizerTitle: document.getElementById('customizer-title'),
    customizerDesc: document.getElementById('customizer-desc'),
    variantGroup: document.getElementById('variant-group'),
    variantOptions: document.getElementById('variant-options'),
    mealGroup: document.getElementById('meal-group'),
    mealCheckbox: document.getElementById('meal-checkbox'),
    addonsGroup: document.getElementById('addons-group'),
    addonOptions: document.getElementById('addon-options'),
    customizerQtyDec: document.getElementById('customizer-qty-dec'),
    customizerQty: document.getElementById('customizer-qty'),
    customizerQtyInc: document.getElementById('customizer-qty-inc'),
    customizerAddBtn: document.getElementById('customizer-add-btn'),
    cartOverlay: document.getElementById('cart-overlay'),
    cartDrawer: document.getElementById('cart-drawer'),
    drawerTitle: document.getElementById('drawer-title'),
    drawerSubtitle: document.getElementById('drawer-subtitle'),
    cartClose: document.getElementById('cart-close'),
    cartView: document.getElementById('cart-view'),
    cartEmpty: document.getElementById('cart-empty'),
    cartBrowseBtn: document.getElementById('cart-browse-btn'),
    cartFilled: document.getElementById('cart-filled'),
    diningModes: document.getElementById('dining-modes'),
    cartLinesLabel: document.getElementById('cart-lines-label'),
    clearCartBtn: document.getElementById('clear-cart-btn'),
    cartItems: document.getElementById('cart-items'),
    billSubtotal: document.getElementById('bill-subtotal'),
    billGst: document.getElementById('bill-gst'),
    billTotal: document.getElementById('bill-total'),
    checkoutForm: document.getElementById('checkout-form'),
    checkoutErrorSummary: document.getElementById('checkout-error-summary'),
    coName: document.getElementById('co-name'),
    coPhone: document.getElementById('co-phone'),
    coAddressGroup: document.getElementById('co-address-group'),
    coAddressLabel: document.getElementById('co-address-label'),
    coAddress: document.getElementById('co-address'),
    coNameError: document.getElementById('co-name-error'),
    coPhoneError: document.getElementById('co-phone-error'),
    coAddressError: document.getElementById('co-address-error'),
    coPaymentError: document.getElementById('co-payment-error'),
    placeOrderBtn: document.getElementById('place-order-btn'),
    receiptView: document.getElementById('receipt-view'),
    receiptOrderId: document.getElementById('receipt-order-id'),
    receiptMeta: document.getElementById('receipt-meta'),
    receiptCustomer: document.getElementById('receipt-customer'),
    receiptItems: document.getElementById('receipt-items'),
    receiptTotals: document.getElementById('receipt-totals'),
    receiptPrintBtn: document.getElementById('receipt-print-btn'),
    receiptNewBtn: document.getElementById('receipt-new-btn'),
    toastRegion: document.getElementById('toast-region'),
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

  function makeSafeImg(src, alt) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.loading = 'lazy';
    img.addEventListener('error', function onErr() {
      img.removeEventListener('error', onErr);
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
    for (let i = 0; i < spice; i += 1) {
      badge.appendChild(svgUse('icon-flame', 'icon'));
    }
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
    window.setTimeout(() => {
      toast.remove();
    }, 2400);
  }

  function getItemTotalQty(itemId) {
    return state.cart
      .filter((row) => row.itemId === itemId)
      .reduce((sum, row) => sum + row.qty, 0);
  }

  function getPlainCartLine(itemId) {
    const key = LOGIC.buildCartKey({ itemId, variantId: null, meal: false, addOnIds: [] });
    return state.cart.find((row) => row.key === key) || null;
  }

  /* ------------------------------------------------------------------------
     Rendering: Static & Dynamic Sections
     ------------------------------------------------------------------------ */
  function renderBestsellers() {
    dom.bestsellersGrid.replaceChildren();
    const picks = DATA.items.filter((i) => i.bestseller);

    for (const item of picks) {
      const card = el('article', 'fav-card');

      const media = el('div', 'fav-media');
      media.addEventListener('click', () => openCustomizer(item.id, media));
      media.appendChild(makeSafeImg(item.image, item.name));

      const topBadges = el('div', 'fav-card-top');
      topBadges.appendChild(makeDietMark(item.diet));
      const rightBadges = el('div', 'card-flags-right');
      if (item.isNew) rightBadges.appendChild(el('span', 'badge-new', 'New'));
      if (item.spice > 0) rightBadges.appendChild(makeSpiceBadge(item.spice));
      topBadges.appendChild(rightBadges);
      media.appendChild(topBadges);
      card.appendChild(media);

      const title = el('h3', 'fav-title', item.name);
      title.addEventListener('click', () => openCustomizer(item.id, title));
      card.appendChild(title);
      card.appendChild(el('p', 'fav-desc', item.description));

      const footer = el('div', 'fav-footer');
      footer.appendChild(el('span', 'price-tag', LOGIC.formatINR(item.price)));
      const addBtn = el('button', 'btn btn-dark');
      addBtn.type = 'button';
      addBtn.appendChild(svgUse('icon-plus', 'icon icon-xs'));
      addBtn.appendChild(el('span', '', 'Add'));
      addBtn.setAttribute('aria-label', `Add ${item.name} to bag`);
      addBtn.addEventListener('click', () => quickAdd(item.id));
      footer.appendChild(addBtn);

      card.appendChild(footer);
      dom.bestsellersGrid.appendChild(card);
    }
  }

  function readUrlFilters() {
    if (!dom.menuGrid) return;
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    if (cat && (cat === 'all' || categoryById.has(cat))) {
      state.category = cat;
    }
    const diet = params.get('diet');
    if (diet === 'veg' || diet === 'non-veg' || diet === 'all') {
      state.diet = diet;
    }
    const flag = params.get('flag');
    if (flag === 'spicy' || flag === 'new' || flag === 'all') {
      state.flag = flag;
    }
    const q = params.get('q');
    if (q) {
      state.query = q;
    }
  }

  function syncFilterControlsUI() {
    if (dom.menuSearch) {
      dom.menuSearch.value = state.query;
      if (dom.searchClear) dom.searchClear.hidden = state.query.length === 0;
    }
    if (dom.dietFilters) {
      dom.dietFilters.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b.dataset.diet === state.diet;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }
    if (dom.flagFilters) {
      dom.flagFilters.querySelectorAll('.flag-btn').forEach((b) => {
        const active = b.dataset.flag === state.flag;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }
  }

  function renderCategoryPreview() {
    if (!dom.categoryPreviewGrid) return;
    dom.categoryPreviewGrid.replaceChildren();
    const featuredIds = [
      'veg-burgers',
      'non-veg-burgers',
      'crunchos',
      'meal-boxes',
      'pizza',
      'fried-chicken',
      'injectors',
      'desserts',
    ];
    for (const id of featuredIds) {
      const cat = categoryById.get(id);
      if (!cat) continue;
      const catItems = DATA.items.filter((i) => i.categoryId === id);
      const minPrice = Math.min(...catItems.map((i) => i.price));

      const card = el('a', 'cat-preview-card');
      card.href = `menu.html?category=${encodeURIComponent(cat.id)}`;

      const media = el('div', 'cat-preview-media');
      media.appendChild(makeSafeImg(cat.image, cat.label));
      card.appendChild(media);

      const copy = el('div', 'cat-preview-copy');
      copy.appendChild(el('h3', 'cat-preview-title', cat.label));
      copy.appendChild(el('p', 'cat-preview-meta', `${catItems.length} items • From ${LOGIC.formatINR(minPrice)}`));
      card.appendChild(copy);

      const arrow = el('span', 'cat-preview-arrow');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.appendChild(svgUse('icon-arrow-right', 'icon icon-xs'));
      card.appendChild(arrow);

      dom.categoryPreviewGrid.appendChild(card);
    }
  }

  function renderCategoryPills() {
    if (!dom.categoryPills) return;
    dom.categoryPills.replaceChildren();
    const counts = { all: DATA.items.length };
    for (const item of DATA.items) {
      counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
    }

    const tabs = [{ id: 'all', label: 'All Items' }, ...DATA.categories];
    for (const tab of tabs) {
      const btn = el('button', `cat-pill${state.category === tab.id ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(state.category === tab.id));
      btn.dataset.category = tab.id;
      btn.appendChild(el('span', '', tab.label));
      btn.appendChild(el('span', 'cat-pill-count', String(counts[tab.id] || 0)));
      btn.addEventListener('click', () => {
        state.category = tab.id;
        renderCategoryPills();
        renderMenuGrid();
        const activeBtn = dom.categoryPills.querySelector('.cat-pill.is-active');
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
          activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
      dom.categoryPills.appendChild(btn);
    }
  }

  function renderMenuGrid() {
    if (!dom.menuGrid) return;
    const filtered = LOGIC.filterMenuItems(DATA.items, {
      category: state.category,
      diet: state.diet,
      flag: state.flag,
      query: state.query,
    });

    if (dom.menuCount) {
      dom.menuCount.textContent = `Showing ${filtered.length} of ${DATA.items.length} items`;
    }
    dom.menuGrid.replaceChildren();

    if (filtered.length === 0) {
      if (dom.menuEmpty) dom.menuEmpty.hidden = false;
      if (dom.menuEmptyText) {
        dom.menuEmptyText.textContent = state.query
          ? `No items found matching "${state.query}". Try clearing your search or filters.`
          : 'No items match the selected category and filter combination.';
      }
      return;
    }

    if (dom.menuEmpty) dom.menuEmpty.hidden = true;

    for (const item of filtered) {
      const resolved = LOGIC.resolveItemForDiet(item, state.diet);
      const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
      const canCustomize = hasVariants || item.mealEligible || item.allowsAddOns;
      const cat = categoryById.get(item.categoryId);

      const card = el('article', 'menu-card');

      const media = el('div', 'menu-card-media');
      media.addEventListener('click', () => openCustomizer(item.id, media));
      media.appendChild(makeSafeImg(item.image, item.name));

      const top = el('div', 'card-badges-top');
      top.appendChild(makeDietMark(resolved.displayDiet));
      const right = el('div', 'card-flags-right');
      if (item.isNew) right.appendChild(el('span', 'badge-new', 'New'));
      if (item.spice > 0) right.appendChild(makeSpiceBadge(item.spice));
      top.appendChild(right);
      media.appendChild(top);
      card.appendChild(media);

      const body = el('div', 'menu-card-body');
      body.appendChild(el('span', 'menu-card-cat', cat ? cat.label : 'Menu'));

      const title = el('h3', 'menu-card-title', item.name);
      title.addEventListener('click', () => openCustomizer(item.id, title));
      body.appendChild(title);

      body.appendChild(el('p', 'menu-card-desc', item.description));

      const hints = el('div', 'menu-card-hints');
      if (hasVariants) {
        const hasDietVariants = item.variants.some((v) => v.diet);
        hints.appendChild(
          el('span', 'hint-chip', hasDietVariants ? 'Veg / Non-Veg' : `${item.variants.length} sizes`)
        );
      }
      if (item.mealEligible) {
        hints.appendChild(el('span', 'hint-chip', `Meal +${LOGIC.formatINR(DATA.brand.mealUpgradePrice)}`));
      }
      const totalQty = getItemTotalQty(item.id);
      if (totalQty > 0 && (hasVariants || !getPlainCartLine(item.id))) {
        hints.appendChild(el('span', 'hint-chip hint-chip-bag', `${totalQty} in bag`));
      }
      if (hints.childNodes.length > 0) {
        body.appendChild(hints);
      }

      const footer = el('div', 'menu-card-footer');
      const priceBlock = el('div', 'price-block');
      if (hasVariants && state.diet === 'all') {
        priceBlock.appendChild(el('span', 'price-prefix', 'From'));
      }
      priceBlock.appendChild(el('span', 'price-tag', LOGIC.formatINR(resolved.displayPrice)));
      footer.appendChild(priceBlock);

      const actions = el('div', 'card-actions');
      const plainLine = !hasVariants ? getPlainCartLine(item.id) : null;

      if (hasVariants) {
        const chooseBtn = el('button', 'btn-card-add');
        chooseBtn.type = 'button';
        chooseBtn.textContent = 'Choose';
        chooseBtn.setAttribute('aria-label', `Choose options for ${item.name}`);
        chooseBtn.addEventListener('click', () => openCustomizer(item.id, chooseBtn));
        actions.appendChild(chooseBtn);
      } else if (plainLine) {
        const stepper = makeQtyStepper(plainLine.qty, {
          label: item.name,
          onDec: () => setLineQty(plainLine.key, plainLine.qty - 1),
          onInc: () => setLineQty(plainLine.key, plainLine.qty + 1),
        });
        actions.appendChild(stepper);
        if (canCustomize) {
          const customBtn = el('button', 'btn-card-custom');
          customBtn.type = 'button';
          customBtn.title = 'Customize meal & dips';
          customBtn.setAttribute('aria-label', `Customize ${item.name}`);
          customBtn.appendChild(svgUse('icon-sliders', 'icon icon-xs'));
          customBtn.addEventListener('click', () => openCustomizer(item.id, customBtn));
          actions.appendChild(customBtn);
        }
      } else {
        const addBtn = el('button', 'btn-card-add');
        addBtn.type = 'button';
        addBtn.appendChild(svgUse('icon-plus', 'icon icon-xs'));
        addBtn.appendChild(el('span', '', 'Add'));
        addBtn.setAttribute('aria-label', `Add ${item.name} to bag`);
        addBtn.addEventListener('click', () => quickAdd(item.id));
        actions.appendChild(addBtn);

        if (canCustomize) {
          const customBtn = el('button', 'btn-card-custom');
          customBtn.type = 'button';
          customBtn.title = 'Customize meal & dips';
          customBtn.setAttribute('aria-label', `Customize ${item.name}`);
          customBtn.appendChild(svgUse('icon-sliders', 'icon icon-xs'));
          customBtn.addEventListener('click', () => openCustomizer(item.id, customBtn));
          actions.appendChild(customBtn);
        }
      }

      footer.appendChild(actions);
      body.appendChild(footer);
      card.appendChild(body);
      dom.menuGrid.appendChild(card);
    }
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

  function renderStats() {
    if (!dom.statsStrip) return;
    dom.statsStrip.replaceChildren();
    for (const stat of DATA.brand.stats) {
      const box = el('div', 'stat-item');
      const num = el('div', 'stat-value', `${stat.value}${stat.suffix}`);
      num.dataset.target = String(stat.value);
      num.dataset.suffix = stat.suffix;
      box.appendChild(num);
      box.appendChild(el('div', 'stat-label', stat.label));
      dom.statsStrip.appendChild(box);
    }
  }

  function setupStatsCountUp() {
    if (!dom.statsStrip) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) return;

    let animated = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (animated || !entries.some((e) => e.isIntersecting)) return;
        animated = true;
        observer.disconnect();

        const nodes = dom.statsStrip.querySelectorAll('.stat-value');
        nodes.forEach((node) => {
          const target = Number(node.dataset.target);
          const suffix = node.dataset.suffix || '';
          const duration = 900;
          const start = performance.now();
          const tick = (now) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            node.textContent = `${Math.round(eased * target)}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(dom.statsStrip);
  }

  function renderReviews() {
    dom.reviewsGrid.replaceChildren();
    for (const rev of DATA.brand.reviews) {
      const card = el('article', 'review-card');
      const stars = el('div', 'review-stars');
      stars.setAttribute('aria-label', '5 out of 5 stars');
      for (let i = 0; i < 5; i += 1) {
        stars.appendChild(svgUse('icon-star', 'icon icon-xs'));
      }
      card.appendChild(stars);
      card.appendChild(el('p', 'review-quote', `“${rev.quote}”`));
      const meta = el('div', 'review-author');
      meta.appendChild(el('strong', '', rev.author));
      meta.appendChild(el('span', '', rev.tag));
      card.appendChild(meta);
      dom.reviewsGrid.appendChild(card);
    }
  }

  /* ------------------------------------------------------------------------
     Cart State & UI Sync
     ------------------------------------------------------------------------ */
  function quickAdd(itemId) {
    const item = itemById.get(itemId);
    if (!item) return;
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      openCustomizer(itemId, document.activeElement);
      return;
    }
    state.cart = LOGIC.upsertCartItem(state.cart, { itemId, qty: 1 }, DATA);
    saveCart();
    renderCartAndCounts();
    renderMenuGrid();
    showToast(`Added ${item.name} to bag`);
  }

  function setLineQty(key, nextQty) {
    state.cart = LOGIC.updateCartQuantity(state.cart, key, nextQty, DATA.brand.maxLineQty);
    saveCart();
    renderCartAndCounts();
    renderMenuGrid();
  }

  function renderCartAndCounts() {
    const totals = LOGIC.calculateCartTotals(state.cart, DATA);
    dom.headerCartCount.textContent = String(totals.itemCount);
    dom.headerCartTotal.textContent = LOGIC.formatINR(totals.subtotal);

    dom.mobileBagBar.hidden = totals.itemCount === 0;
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

    dom.customizerImage.src = item.image;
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
    renderMenuGrid();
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

  /* ------------------------------------------------------------------------
     Franchise Demo Form
     ------------------------------------------------------------------------ */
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
    dom.franchiseSuccess.textContent = `Demo enquiry captured for ${result.normalized.name} (${result.normalized.city}). Real enquiries: ${DATA.brand.phone}.`;
    dom.franchiseForm.reset();
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Mobile nav
    dom.navToggle.addEventListener('click', () => {
      const open = dom.primaryNav.classList.toggle('is-open');
      dom.navToggle.setAttribute('aria-expanded', String(open));
    });
    dom.primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        dom.primaryNav.classList.remove('is-open');
        dom.navToggle.setAttribute('aria-expanded', 'false');
      });
    });

    // Search
    if (dom.menuSearch) {
      dom.menuSearch.addEventListener('input', () => {
        state.query = dom.menuSearch.value;
        if (dom.searchClear) dom.searchClear.hidden = state.query.length === 0;
        renderMenuGrid();
      });
    }
    if (dom.searchClear) {
      dom.searchClear.addEventListener('click', () => {
        state.query = '';
        dom.menuSearch.value = '';
        dom.searchClear.hidden = true;
        renderMenuGrid();
        dom.menuSearch.focus();
      });
    }

    // Diet filter
    if (dom.dietFilters) {
      dom.dietFilters.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.diet = btn.dataset.diet;
          syncFilterControlsUI();
          renderMenuGrid();
        });
      });
    }

    // Flag filters (toggleable single flag or none)
    if (dom.flagFilters) {
      dom.flagFilters.querySelectorAll('.flag-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.dataset.flag;
          state.flag = state.flag === next ? 'all' : next;
          syncFilterControlsUI();
          renderMenuGrid();
        });
      });
    }

    // Reset filters
    if (dom.resetFiltersBtn) {
      dom.resetFiltersBtn.addEventListener('click', () => {
        state.category = 'all';
        state.diet = 'all';
        state.flag = 'all';
        state.query = '';
        syncFilterControlsUI();
        renderCategoryPills();
        renderMenuGrid();
      });
    }

    // Customizer modal
    dom.customizerClose.addEventListener('click', closeCustomizer);
    dom.customizerOverlay.addEventListener('click', (e) => {
      if (e.target === dom.customizerOverlay) closeCustomizer();
    });
    dom.mealCheckbox.addEventListener('change', () => {
      state.modalMeal = dom.mealCheckbox.checked;
      updateCustomizerTotal();
    });
    dom.customizerQtyDec.addEventListener('click', () => {
      state.modalQty = Math.max(1, state.modalQty - 1);
      updateCustomizerTotal();
    });
    dom.customizerQtyInc.addEventListener('click', () => {
      state.modalQty = Math.min(DATA.brand.maxLineQty, state.modalQty + 1);
      updateCustomizerTotal();
    });
    dom.customizerAddBtn.addEventListener('click', commitCustomizer);

    // Cart drawer
    dom.cartTrigger.addEventListener('click', () => openCartDrawer(dom.cartTrigger));
    dom.mobileBagOpen.addEventListener('click', () => openCartDrawer(dom.mobileBagOpen));
    dom.cartClose.addEventListener('click', closeCartDrawer);
    dom.cartOverlay.addEventListener('click', (e) => {
      if (e.target === dom.cartOverlay) closeCartDrawer();
    });
    dom.cartBrowseBtn.addEventListener('click', () => {
      closeCartDrawer();
      const menuEl = document.getElementById('menu');
      if (menuEl) {
        menuEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.href = 'menu.html';
      }
    });
    dom.diningModes.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.diningMode = btn.dataset.mode;
        syncDiningModeUI();
      });
    });
    dom.clearCartBtn.addEventListener('click', () => {
      state.cart = [];
      saveCart();
      renderCartAndCounts();
      renderMenuGrid();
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
      renderMenuGrid();
      closeCartDrawer();
      showToast('Ready for a new order');
    });

    // Franchise form
    if (dom.franchiseForm) {
      dom.franchiseForm.addEventListener('submit', handleFranchiseSubmit);
    }

    // Keep cart synchronized across tabs / pages
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        state.cart = loadCart();
        renderCartAndCounts();
        renderMenuGrid();
      }
    });

    // Escape closes active overlay
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.customizerOverlay.hidden) closeCustomizer();
        else if (!dom.cartOverlay.hidden) closeCartDrawer();
        else if (dom.primaryNav.classList.contains('is-open')) {
          dom.primaryNav.classList.remove('is-open');
          dom.navToggle.setAttribute('aria-expanded', 'false');
          dom.navToggle.focus();
        }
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
  if (dom.menuGrid) renderMenuGrid();
  if (dom.statsStrip) renderStats();
  if (dom.reviewsGrid) renderReviews();
  syncDiningModeUI();
  renderCartAndCounts();
  setupStatsCountUp();
  bindEvents();
})();
