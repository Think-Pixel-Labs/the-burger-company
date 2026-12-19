(function (root) {
  'use strict';

  const INDIAN_PHONE_RE = /^[6-9]\d{9}$/;

  function normalizeAddOnIds(addOnIds) {
    if (!Array.isArray(addOnIds)) return [];
    return [...new Set(addOnIds.filter((id) => typeof id === 'string' && id.length > 0))].sort();
  }

  function clampQty(qty, maxQty = 20) {
    const n = Math.floor(Number(qty));
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.min(n, maxQty);
  }

  function buildCartKey({ itemId, variantId, meal, addOnIds } = {}) {
    const cleanVariant = variantId ? String(variantId) : 'base';
    const mealPart = meal ? 'meal' : 'solo';
    const sortedAddOns = normalizeAddOnIds(addOnIds).join(',');
    return `${itemId}|${cleanVariant}|${mealPart}|${sortedAddOns}`;
  }

  function findVariant(item, variantId) {
    if (!item || !Array.isArray(item.variants) || item.variants.length === 0) return null;
    if (variantId) {
      const exact = item.variants.find((v) => v.id === variantId);
      if (exact) return exact;
    }
    return item.variants[0];
  }

  function calculateLineUnitPrice(item, options = {}, data) {
    if (!item) return 0;
    const variant = findVariant(item, options.variantId);
    let total = variant ? variant.price : item.price;

    if (options.meal && item.mealEligible) {
      total += data && data.brand ? data.brand.mealUpgradePrice : 89;
    }

    if (item.allowsAddOns && Array.isArray(options.addOnIds) && data && Array.isArray(data.addOns)) {
      const addOnMap = new Map(data.addOns.map((a) => [a.id, a.price]));
      for (const id of normalizeAddOnIds(options.addOnIds)) {
        total += addOnMap.get(id) || 0;
      }
    }

    return total;
  }

  function upsertCartItem(cart, entry, data) {
    const list = Array.isArray(cart) ? cart.map((row) => ({ ...row, addOnIds: [...(row.addOnIds || [])] })) : [];
    const item = data.items.find((i) => i.id === entry.itemId);
    if (!item) return list;

    const maxQty = data.brand ? data.brand.maxLineQty : 20;
    const variant = findVariant(item, entry.variantId);
    const meal = Boolean(entry.meal && item.mealEligible);
    const validAddOnSet = new Set((data.addOns || []).map((a) => a.id));
    const addOnIds = item.allowsAddOns
      ? normalizeAddOnIds(entry.addOnIds).filter((id) => validAddOnSet.has(id))
      : [];
    const qtyToAdd = clampQty(entry.qty === undefined ? 1 : entry.qty, maxQty);
    if (qtyToAdd === 0) return list;

    const key = buildCartKey({
      itemId: item.id,
      variantId: variant ? variant.id : null,
      meal,
      addOnIds,
    });

    const existing = list.find((row) => row.key === key);
    if (existing) {
      existing.qty = Math.min(existing.qty + qtyToAdd, maxQty);
      return list;
    }

    list.push({
      key,
      itemId: item.id,
      variantId: variant ? variant.id : null,
      meal,
      addOnIds,
      qty: qtyToAdd,
    });
    return list;
  }

  function updateCartQuantity(cart, key, nextQty, maxQty = 20) {
    if (!Array.isArray(cart)) return [];
    const clamped = clampQty(nextQty, maxQty);
    if (clamped === 0) {
      return cart.filter((row) => row.key !== key);
    }
    return cart.map((row) => (row.key === key ? { ...row, qty: clamped } : row));
  }

  function calculateCartTotals(cart, data) {
    if (!Array.isArray(cart) || cart.length === 0) {
      return { itemCount: 0, subtotal: 0, gst: 0, grandTotal: 0 };
    }
    const itemMap = new Map(data.items.map((i) => [i.id, i]));
    let itemCount = 0;
    let subtotal = 0;

    for (const row of cart) {
      const item = itemMap.get(row.itemId);
      if (!item || row.qty <= 0) continue;
      const unitPrice = calculateLineUnitPrice(item, row, data);
      itemCount += row.qty;
      subtotal += unitPrice * row.qty;
    }

    const gstRate = data.brand ? data.brand.gstRate : 0.05;
    const gst = Math.round(subtotal * gstRate);
    return {
      itemCount,
      subtotal,
      gst,
      grandTotal: subtotal + gst,
    };
  }

  function parseCartStorage(raw, data) {
    if (!raw || typeof raw !== 'string') return [];
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
    if (!Array.isArray(parsed)) return [];

    let clean = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object' || typeof entry.itemId !== 'string') continue;
      const qty = Math.floor(Number(entry.qty));
      if (!Number.isFinite(qty) || qty < 1) continue;
      clean = upsertCartItem(
        clean,
        {
          itemId: entry.itemId,
          variantId: typeof entry.variantId === 'string' ? entry.variantId : null,
          meal: Boolean(entry.meal),
          addOnIds: Array.isArray(entry.addOnIds) ? entry.addOnIds : [],
          qty,
        },
        data
      );
    }
    return clean;
  }

  function resolveItemForDiet(item, dietFilter) {
    const filter = dietFilter || 'all';
    const hasDietVariants =
      Array.isArray(item.variants) && item.variants.some((v) => v.diet === 'veg' || v.diet === 'non-veg');

    if (filter === 'all') {
      const firstVariant = Array.isArray(item.variants) && item.variants.length > 0 ? item.variants[0] : null;
      return {
        matches: true,
        activeVariant: firstVariant,
        displayPrice: firstVariant ? firstVariant.price : item.price,
        displayDiet: firstVariant && firstVariant.diet ? firstVariant.diet : item.diet,
      };
    }

    if (hasDietVariants) {
      const matched = item.variants.find((v) => v.diet === filter);
      if (matched) {
        return {
          matches: true,
          activeVariant: matched,
          displayPrice: matched.price,
          displayDiet: matched.diet,
        };
      }
      return { matches: false, activeVariant: null, displayPrice: item.price, displayDiet: item.diet };
    }

    const matches = item.diet === filter;
    const firstVariant = Array.isArray(item.variants) && item.variants.length > 0 ? item.variants[0] : null;
    return {
      matches,
      activeVariant: firstVariant,
      displayPrice: firstVariant ? firstVariant.price : item.price,
      displayDiet: item.diet,
    };
  }

  function filterMenuItems(items, filters = {}) {
    const category = filters.category || 'all';
    const diet = filters.diet || 'all';
    const flag = filters.flag || 'all';
    const query = String(filters.query || '').trim().toLowerCase();

    return items.filter((item) => {
      if (category !== 'all' && item.categoryId !== category) return false;
      if (!resolveItemForDiet(item, diet).matches) return false;
      if (flag === 'spicy' && !(item.spice > 0)) return false;
      if (flag === 'new' && !item.isNew) return false;
      if (query) {
        const haystack = `${item.name} ${item.description} ${item.categoryId.replace(/-/g, ' ')} ${item.spice > 0 ? 'spicy chili chilli hot' : ''} ${item.isNew ? 'new' : ''}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }

  function normalizeIndianPhone(raw) {
    return String(raw || '').replace(/[\s\-()]/g, '').replace(/^\+?91(?=\d{10}$)/, '');
  }

  function validateCheckoutForm(values = {}) {
    const errors = {};
    const name = String(values.name || '').trim();
    const phone = normalizeIndianPhone(values.phone);
    const diningMode = values.diningMode || 'delivery';
    const address = String(values.address || '').trim();
    const paymentMethod = values.paymentMethod || '';

    if (name.length < 2) {
      errors.name = 'Enter your full name (at least 2 characters).';
    }
    if (!INDIAN_PHONE_RE.test(phone)) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (diningMode === 'delivery' && address.length < 6) {
      errors.address = 'Enter a delivery address (landmark, street, or sector).';
    }
    if (!['upi', 'card', 'cash'].includes(paymentMethod)) {
      errors.paymentMethod = 'Select a demo payment mode.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      normalized: { name, phone, diningMode, address, paymentMethod },
    };
  }

  function validateFranchiseForm(values = {}) {
    const errors = {};
    const name = String(values.name || '').trim();
    const city = String(values.city || '').trim();
    const phone = normalizeIndianPhone(values.phone);

    if (name.length < 2) {
      errors.name = 'Enter your name.';
    }
    if (city.length < 2) {
      errors.city = 'Enter your preferred city.';
    }
    if (!INDIAN_PHONE_RE.test(phone)) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      normalized: { name, city, phone },
    };
  }

  function generateOrderId(randomFn = Math.random) {
    const n = 1000 + Math.floor(randomFn() * 9000);
    return `#TBC-${Math.min(Math.max(n, 1000), 9999)}`;
  }

  function formatINR(amount) {
    const num = Math.round(Number(amount) || 0);
    return `₹${num.toLocaleString('en-IN')}`;
  }

  const logic = {
    buildCartKey,
    calculateLineUnitPrice,
    calculateCartTotals,
    upsertCartItem,
    updateCartQuantity,
    parseCartStorage,
    resolveItemForDiet,
    filterMenuItems,
    validateCheckoutForm,
    validateFranchiseForm,
    generateOrderId,
    formatINR,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = logic;
  }
  root.TBC_LOGIC = logic;
})(typeof window !== 'undefined' ? window : globalThis);
