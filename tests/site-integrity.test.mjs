import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const SITE = 'https://think-pixel-labs.github.io/the-burger-company/';
const pages = ['index.html', 'menu.html', 'about.html', 'outlets.html', 'franchise.html', '404.html'];
const indexable = pages.filter((p) => p !== '404.html');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const isLocal = (u) => u && !/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(u);
const stripQuery = (u) => u.split('#')[0].split('?')[0];

for (const page of pages) {
  const html = read(page);

  test(`${page}: head has title, description, canonical, viewport, one h1`, () => {
    assert.match(html, /<html lang="en-IN">/);
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    assert.ok(title && title.length <= 70, `title too long or missing: ${title}`);
    const desc = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
    assert.ok(desc && desc.length >= 50 && desc.length <= 175, `description length ${desc?.length}`);
    assert.match(html, /<link rel="canonical" href="https:\/\/think-pixel-labs\.github\.io\/the-burger-company\//);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover"/);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'exactly one <h1>');
  });

  test(`${page}: every local href/src/srcset target exists`, () => {
    const refs = [];
    for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) refs.push(m[1]);
    for (const m of html.matchAll(/\bsrcset="([^"]+)"/g)) m[1].split(',').forEach((s) => refs.push(s.trim().split(/\s+/)[0]));
    const missing = refs.filter(isLocal).map(stripQuery).filter((r) => r && !fs.existsSync(path.join(root, r.replace(/^\/the-burger-company\//, ''))));
    assert.deepEqual([...new Set(missing)], []);
  });

  test(`${page}: ids are unique, images have alt and size, external links are safe`, () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual([...new Set(dupes)], []);
    for (const m of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(m[0], /\balt="/, `img without alt: ${m[0].slice(0, 80)}`);
      assert.match(m[0], /\bwidth="\d+"/, `img without width: ${m[0].slice(0, 80)}`);
      assert.match(m[0], /\bheight="\d+"/, `img without height: ${m[0].slice(0, 80)}`);
    }
    for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(m[0], /rel="noopener"/, m[0].slice(0, 90));
  });

  test(`${page}: JSON-LD blocks parse`, () => {
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  });
}

test('sitemap lists every indexable page and robots.txt points to it', () => {
  const sm = read('sitemap.xml');
  for (const p of indexable) assert.ok(sm.includes(p === 'index.html' ? `<loc>${SITE}</loc>` : `<loc>${SITE}${p}</loc>`), `${p} missing from sitemap`);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/think-pixel-labs\.github\.io\/the-burger-company\/sitemap\.xml/);
});

test('about page embeds the Curly Tales interview through a privacy-friendly facade', () => {
  const html = read('about.html');
  assert.match(html, /data-video-id="JsxcLpCQ4JA"/);
  assert.match(html, /"@type":"VideoObject"/);
  assert.ok(!/<iframe/.test(html), 'player must load only after a click');
  assert.match(read('app.js'), /youtube-nocookie\.com\/embed/);
});

test('about page covers both founders', () => {
  const html = read('about.html');
  assert.match(html, /Neelam Singh/);
  assert.match(html, /Nitesh Dhankhar/);
  assert.match(html, /id="neelam"/);
  assert.match(html, /id="nitesh"/);
});

test('web manifest is valid and icons exist', () => {
  const m = JSON.parse(read('site.webmanifest'));
  assert.ok(m.name && m.start_url && m.icons.length >= 2);
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
});

test('fonts are self-hosted: no third-party font requests in CSS or HTML', () => {
  for (const f of [...pages, 'styles.css']) assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(read(f)), `${f} still references Google Fonts`);
});

test('built output is current: styles.css matches src/styles', () => {
  const dir = path.join(root, 'src/styles');
  const src = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.equal(read('styles.css'), src, 'run: python3 tools/build.py');
});
