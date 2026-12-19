import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(import.meta.dirname, '..');

test('buildCartKey is deterministic and deduplicates/sorts add-on IDs', () => {
  const logic = require(path.join(rootDir, 'order-logic.js'));

  const keyA = logic.buildCartKey({
    itemId: 'the-ghost-rider',
    variantId: null,
    meal: true,
    addOnIds: ['smoky-dip', 'cheese-slice', 'smoky-dip'],
  });
  const keyB = logic.buildCartKey({
    itemId: 'the-ghost-rider',
    variantId: '',
    meal: true,
    addOnIds: ['cheese-slice', 'smoky-dip'],
  });
  assert.equal(keyA, keyB);
  assert.equal(keyA, 'the-ghost-rider|base|meal|cheese-slice,smoky-dip');

  const keySolo = logic.buildCartKey({
    itemId: 'veg-rockstar',
    meal: false,
    addOnIds: [],
  });
  assert.equal(keySolo, 'veg-rockstar|base|solo|');
});

test('calculateLineUnitPrice applies variant price, +89 meal upgrade, and add-ons', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  const ghost = data.items.find((i) => i.id === 'the-ghost-rider');
  assert.equal(
    logic.calculateLineUnitPrice(ghost, { meal: true, addOnIds: ['cheese-slice', 'smoky-dip'] }, data),
    159 + 89 + 18 + 25
  );

  const pasta = data.items.find((i) => i.id === 'white-sauce-pasta');
  assert.equal(
    logic.calculateLineUnitPrice(pasta, { variantId: 'non-veg', meal: false, addOnIds: ['cheese-dip'] }, data),
    249 + 25
  );

  // Non-meal-eligible items ignore meal flag even if passed
  const mojito = data.items.find((i) => i.id === 'virgin-mojito');
  assert.equal(
    logic.calculateLineUnitPrice(mojito, { meal: true, addOnIds: ['cheese-slice'] }, data),
    129
  );
});

test('upsertCartItem merges identical configs and clamps qty at maxLineQty (20)', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  let cart = [];
  cart = logic.upsertCartItem(cart, { itemId: 'the-ghost-rider', meal: true, addOnIds: ['smoky-dip', 'cheese-slice'], qty: 2 }, data);
  cart = logic.upsertCartItem(cart, { itemId: 'the-ghost-rider', meal: true, addOnIds: ['cheese-slice', 'smoky-dip'], qty: 3 }, data);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, 5);

  cart = logic.upsertCartItem(cart, { itemId: 'the-ghost-rider', meal: true, addOnIds: ['cheese-slice', 'smoky-dip'], qty: 30 }, data);
  assert.equal(cart[0].qty, 20);

  // Different meal flag creates separate line
  cart = logic.upsertCartItem(cart, { itemId: 'the-ghost-rider', meal: false, addOnIds: [], qty: 1 }, data);
  assert.equal(cart.length, 2);
});

test('updateCartQuantity removes line at 0 and clamps above 20', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  let cart = logic.upsertCartItem([], { itemId: 'veg-rockstar', qty: 1 }, data);
  const key = cart[0].key;
  cart = logic.updateCartQuantity(cart, key, 25);
  assert.equal(cart[0].qty, 20);
  cart = logic.updateCartQuantity(cart, key, 0);
  assert.equal(cart.length, 0);
});

test('calculateCartTotals computes exact subtotal, rounded 5% GST, and grandTotal', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  assert.deepEqual(logic.calculateCartTotals([], data), {
    itemCount: 0,
    subtotal: 0,
    gst: 0,
    grandTotal: 0,
  });

  let cart = [];
  cart = logic.upsertCartItem(cart, { itemId: 'veg-rockstar', qty: 1 }, data); // 49
  cart = logic.upsertCartItem(cart, { itemId: 'cheese-chicken-crunchos', meal: true, addOnIds: ['cheese-slice'], qty: 1 }, data); // 189+89+18=296
  // subtotal = 345, 5% = 17.25 -> rounded 17, grand = 362
  assert.deepEqual(logic.calculateCartTotals(cart, data), {
    itemCount: 2,
    subtotal: 345,
    gst: 17,
    grandTotal: 362,
  });

  // 49 * 5% = 2.45 -> 2; 99 * 5% = 4.95 -> 5
  const cartTwo = logic.upsertCartItem([], { itemId: 'punjabi-gabru', qty: 1 }, data);
  assert.deepEqual(logic.calculateCartTotals(cartTwo, data), {
    itemCount: 1,
    subtotal: 99,
    gst: 5,
    grandTotal: 104,
  });
});

test('parseCartStorage recovers cleanly from corrupt JSON, non-arrays, negative qty, and unknown items', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  assert.deepEqual(logic.parseCartStorage('{not-json', data), []);
  assert.deepEqual(logic.parseCartStorage(JSON.stringify({ nope: true }), data), []);
  assert.deepEqual(logic.parseCartStorage(null, data), []);

  const mixed = JSON.stringify([
    { itemId: 'does-not-exist', qty: 2 },
    { itemId: 'veg-rockstar', qty: -3 },
    { itemId: 'veg-rockstar', qty: 0 },
    { itemId: 'white-sauce-pasta', variantId: 'veg', qty: 2 },
    { itemId: 'veg-rockstar', meal: true, addOnIds: ['bad-addon', 'cheese-dip'], qty: 99 },
  ]);
  const parsed = logic.parseCartStorage(mixed, data);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].itemId, 'white-sauce-pasta');
  assert.equal(parsed[0].variantId, 'veg');
  assert.equal(parsed[0].qty, 2);
  assert.equal(parsed[1].itemId, 'veg-rockstar');
  assert.deepEqual(parsed[1].addOnIds, ['cheese-dip']);
  assert.equal(parsed[1].qty, 20);
});

test('Pasta stays visible under both Veg and Non-Veg filters with matching variant price', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  const vegResults = logic.filterMenuItems(data.items, { category: 'pasta', diet: 'veg', flag: 'all', query: '' });
  assert.equal(vegResults.length, 2);
  for (const item of vegResults) {
    const resolved = logic.resolveItemForDiet(item, 'veg');
    assert.equal(resolved.matches, true);
    assert.equal(resolved.activeVariant.id, 'veg');
    assert.equal(resolved.displayPrice, 219);
    assert.equal(resolved.displayDiet, 'veg');
  }

  const nonVegResults = logic.filterMenuItems(data.items, { category: 'pasta', diet: 'non-veg', flag: 'all', query: '' });
  assert.equal(nonVegResults.length, 2);
  for (const item of nonVegResults) {
    const resolved = logic.resolveItemForDiet(item, 'non-veg');
    assert.equal(resolved.matches, true);
    assert.equal(resolved.activeVariant.id, 'non-veg');
    assert.equal(resolved.displayPrice, 249);
    assert.equal(resolved.displayDiet, 'non-veg');
  }
});

test('filterMenuItems handles category, spicy flag, new flag, and search query', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));
  const logic = require(path.join(rootDir, 'order-logic.js'));

  assert.equal(logic.filterMenuItems(data.items, { category: 'all', diet: 'all', flag: 'spicy', query: '' }).length, 5);
  assert.equal(logic.filterMenuItems(data.items, { category: 'all', diet: 'all', flag: 'all', query: 'ghost' }).map((i) => i.id)[0], 'the-ghost-rider');
  assert.equal(logic.filterMenuItems(data.items, { category: 'all', diet: 'all', flag: 'all', query: 'injector' }).length, 3);
  assert.equal(logic.filterMenuItems(data.items, { category: 'all', diet: 'all', flag: 'new', query: '' }).length, 10);
  assert.equal(logic.filterMenuItems(data.items, { category: 'all', diet: 'all', flag: 'all', query: 'xyznonexistent' }).length, 0);
});

test('validateCheckoutForm enforces phone pattern and conditional Delivery address', () => {
  const logic = require(path.join(rootDir, 'order-logic.js'));

  const badDelivery = logic.validateCheckoutForm({
    name: 'A',
    phone: '12345',
    diningMode: 'delivery',
    address: '',
    paymentMethod: 'upi',
  });
  assert.equal(badDelivery.valid, false);
  assert.ok(badDelivery.errors.name);
  assert.ok(badDelivery.errors.phone);
  assert.ok(badDelivery.errors.address);

  const okTakeaway = logic.validateCheckoutForm({
    name: 'Riya Sharma',
    phone: '9876543210',
    diningMode: 'takeaway',
    address: '',
    paymentMethod: 'upi',
  });
  assert.equal(okTakeaway.valid, true);
  assert.deepEqual(okTakeaway.errors, {});

  const okDineIn = logic.validateCheckoutForm({
    name: 'Riya Sharma',
    phone: '8123456789',
    diningMode: 'dine-in',
    address: '',
    paymentMethod: 'cash',
  });
  assert.equal(okDineIn.valid, true);

  const okDelivery = logic.validateCheckoutForm({
    name: 'Riya Sharma',
    phone: '9876543210',
    diningMode: 'delivery',
    address: 'Sector 29, Gurugram',
    paymentMethod: 'card',
  });
  assert.equal(okDelivery.valid, true);
});

test('validateFranchiseForm, generateOrderId, and formatINR behave cleanly', () => {
  const logic = require(path.join(rootDir, 'order-logic.js'));

  assert.equal(logic.validateFranchiseForm({ name: '', city: '', phone: '999' }).valid, false);
  assert.equal(logic.validateFranchiseForm({ name: 'Arjun Verma', city: 'Jaipur', phone: '9812345678' }).valid, true);

  assert.equal(logic.generateOrderId(() => 0), '#TBC-1000');
  assert.equal(logic.generateOrderId(() => 0.9999), '#TBC-9999');
  assert.match(logic.generateOrderId(), /^#TBC-\d{4}$/);

  assert.equal(logic.formatINR(49), '₹49');
  assert.equal(logic.formatINR(1250), '₹1,250');
});
