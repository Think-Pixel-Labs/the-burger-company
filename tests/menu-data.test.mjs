import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(import.meta.dirname, '..');

test('menu data module exports valid TBC catalog matching official menu', () => {
  const data = require(path.join(rootDir, 'menu-data.js'));

  assert.equal(data.brand.name, 'The Burger Company');
  assert.equal(data.brand.gstRate, 0.05);
  assert.equal(data.brand.mealUpgradePrice, 89);
  assert.equal(data.brand.maxLineQty, 20);
  assert.equal(data.brand.stats.length, 3);
  assert.equal(data.brand.reviews.length, 8);
  for (const r of data.brand.reviews) {
    assert.ok(r.author && r.quote && r.source && r.outlet, `Incomplete review for ${r.author}`);
  }
  assert.equal(data.brand.ratings.length, 3);

  assert.equal(data.categories.length, 17);
  assert.equal(data.addOns.length, 5);
  assert.equal(data.items.length, 72);

  // Unique IDs across items, categories, add-ons
  assert.equal(new Set(data.items.map((i) => i.id)).size, 72);
  assert.equal(new Set(data.categories.map((c) => c.id)).size, 17);
  assert.equal(new Set(data.addOns.map((a) => a.id)).size, 5);

  const categoryIds = new Set(data.categories.map((c) => c.id));
  for (const item of data.items) {
    assert.ok(categoryIds.has(item.categoryId), `Unknown categoryId on ${item.id}`);
    assert.ok(Number.isInteger(item.price) && item.price > 0, `Invalid price on ${item.id}`);
    assert.ok(['veg', 'non-veg'].includes(item.diet), `Invalid diet on ${item.id}`);
    assert.ok(item.spice >= 0 && item.spice <= 3, `Invalid spice on ${item.id}`);
    assert.ok(typeof item.description === 'string' && item.description.length > 5, `Missing description on ${item.id}`);
    assert.ok(fs.existsSync(path.join(rootDir, item.image)), `Missing asset ${item.image} for ${item.id}`);
  }

  for (const cat of data.categories) {
    assert.ok(fs.existsSync(path.join(rootDir, cat.image)), `Missing category asset ${cat.image}`);
  }

  // Exact category counts
  const counts = {};
  for (const item of data.items) {
    counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
  }
  assert.deepEqual(counts, {
    'veg-burgers': 11,
    'non-veg-burgers': 8,
    crunchos: 3,
    'meal-boxes': 3,
    fries: 3,
    appetizers: 3,
    pizza: 5,
    'fried-chicken': 4,
    pasta: 2,
    'rice-bowls': 2,
    coolers: 6,
    'cold-coffee': 2,
    injectors: 3,
    milkshakes: 5,
    'hot-beverages': 2,
    desserts: 5,
    'add-ons': 5,
  });

  // Exact price & badge checks against official menu JPG
  const byId = Object.fromEntries(data.items.map((i) => [i.id, i]));
  assert.equal(byId['veg-rockstar'].price, 49);
  assert.equal(byId['veg-rockstar'].isNew, true);
  assert.equal(byId['the-ghost-rider'].price, 159);
  assert.equal(byId['the-ghost-rider'].spice, 3);
  assert.equal(byId['tandoori-paneer'].price, 179);
  assert.equal(byId['crispy-chicken'].price, 89);
  assert.equal(byId['messy-mutton'].price, 199);
  assert.equal(byId['mr-crunchos'].price, 179);
  assert.equal(byId['cheese-chicken-crunchos'].price, 189);
  assert.equal(byId['beltbuster-crunchos'].price, 269);
  assert.equal(byId['veg-meal-box'].price, 199);
  assert.equal(byId['chicken-meal-box'].price, 219);
  assert.equal(byId['kids-meal-box'].price, 179);
  assert.equal(byId['salted-fries'].price, 79);
  assert.equal(byId['tbc-cheese-loaded-fries'].price, 159);
  assert.equal(byId['pizza-pockets'].price, 109);
  assert.equal(byId['cheese-garlic-breads'].price, 129);
  assert.equal(byId['chicken-nuggets'].price, 139);
  assert.equal(byId['margherita-pizza'].price, 169);
  assert.equal(byId['tandoori-chicken-pizza'].price, 239);
  assert.equal(byId['veg-rice-bowl'].price, 179);
  assert.equal(byId['chicken-rice-bowl'].price, 189);
  assert.equal(byId['blue-ocean-injector'].price, 149);
  assert.equal(byId['kitkat-milkshake'].price, 229);
  assert.equal(byId['masala-chai'].price, 59);
  assert.equal(byId['masala-chai'].isNew, true);
  assert.equal(byId['nutella-waffle'].price, 249);
  assert.equal(byId['cheese-slice'].price, 18);
  assert.equal(byId['smoky-dip'].price, 25);

  // Exact spicy items matching printed chili icons
  const spicyMap = Object.fromEntries(
    data.items.filter((i) => i.spice > 0).map((i) => [i.id, i.spice])
  );
  assert.deepEqual(spicyMap, {
    'potato-65': 1,
    'the-ghost-rider': 3,
    'tandoori-paneer': 1,
    'hot-chick': 1,
    'chicken-65': 1,
  });

  // Multi-variant items
  assert.deepEqual(
    byId['chicken-popcorn'].variants.map((v) => [v.id, v.price]),
    [['regular', 89], ['large', 159]]
  );
  assert.deepEqual(
    byId['chicken-drumsticks'].variants.map((v) => [v.id, v.price]),
    [['1pc', 99], ['2pc', 199]]
  );
  assert.deepEqual(
    byId['chicken-strips'].variants.map((v) => [v.id, v.price]),
    [['3pc', 119], ['6pc', 209]]
  );
  for (const pastaId of ['white-sauce-pasta', 'pink-sauce-pasta']) {
    assert.deepEqual(
      byId[pastaId].variants.map((v) => [v.id, v.price, v.diet]),
      [['veg', 219, 'veg'], ['non-veg', 249, 'non-veg']]
    );
    assert.equal(byId[pastaId].isNew, true);
  }

  // Exact 6 bestsellers
  assert.deepEqual(
    data.items.filter((i) => i.bestseller).map((i) => i.id).sort(),
    [
      'beltbuster-crunchos',
      'blue-ocean-injector',
      'cheese-chicken-crunchos',
      'chicken-meal-box',
      'choco-oreo-milkshake',
      'messy-mutton',
      'mexican-marvel',
      'mr-crunchos',
      'nutella-waffle',
      'tbc-cheese-loaded-fries',
      'the-ghost-rider',
      'veg-rockstar',
    ]
  );

  // Exact 5 add-ons
  assert.deepEqual(
    data.addOns.map((a) => [a.id, a.price]),
    [
      ['cheese-slice', 18],
      ['cheese-dip', 25],
      ['tandoori-dip', 25],
      ['african-spice-dip', 25],
      ['smoky-dip', 25],
    ]
  );
});
