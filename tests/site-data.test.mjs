import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const site = require(path.resolve(import.meta.dirname, '..', 'site-data.js'));

test('outlets carry a source link and a city; ratings stay in range', () => {
  assert.ok(site.outlets.length >= 10);
  for (const o of site.outlets) {
    assert.match(o.url, /^https:\/\/(www\.)?(zomato|swiggy)\.com\//, `${o.area} needs a listing URL`);
    assert.ok(o.city && o.area && o.address, `${o.area} is incomplete`);
    if (o.rating !== undefined) assert.ok(o.rating >= 1 && o.rating <= 5);
  }
});

test('franchise formats list four sourced models with stats', () => {
  assert.deepEqual(site.franchise.map((f) => f.id), ['pico', 'takeaway', 'signature', 'premium']);
  for (const f of site.franchise) {
    assert.equal(f.stats.length, 4);
    assert.match(f.srcUrl, /^https:\/\//);
  }
});
