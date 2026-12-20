#!/usr/bin/env bash
# Usage: tools/lighthouse.sh [page ...]   (needs Chrome + network for npx; serves with gzip like GitHub Pages)
set -euo pipefail
cd "$(dirname "$0")/.."
export CHROME_PATH="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
pages=("$@"); [ ${#pages[@]} -eq 0 ] && pages=(index menu about outlets franchise)
node tools/serve-gzip.mjs "$PWD" 8081 >/dev/null 2>&1 & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
sleep 1
for pg in "${pages[@]}"; do
  out="/tmp/lh-$pg.json"
  npx --yes lighthouse@12 "http://localhost:8081/$pg.html" --quiet --chrome-flags="--headless=new --no-sandbox" \
    --only-categories=performance,accessibility,best-practices,seo --output=json --output-path="$out" >/dev/null 2>&1
  node -e '
    const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const s = Object.fromEntries(Object.entries(d.categories).map(([k, v]) => [k.slice(0, 4), Math.round(v.score * 100)]));
    const a = (k) => d.audits[k].displayValue;
    console.log(process.argv[2].padEnd(10), JSON.stringify(s), "LCP", a("largest-contentful-paint"), "CLS", a("cumulative-layout-shift"), "TBT", a("total-blocking-time"));
  ' "$out" "$pg"
done
