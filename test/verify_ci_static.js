'use strict';
// Zero-dependency static verification for GitHub Pages CI (no Playwright/browser needed).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function listJs(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? path.join(rel, e.name) : e.name;
    if (e.isDirectory()) out.push(...listJs(path.join(dir, e.name), r));
    else if (e.name.endsWith('.js')) out.push(r);
  }
  return out.sort();
}

// 1. Dynamic APP_VER sync across build.py, src/ui.js, site/sw.js, and site HTML files
const buildPy = fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8');
const m = buildPy.match(/^APP_VER\s*=\s*(\d+)/m);
assert(m, 'APP_VER not found in build.py');
const ver = m[1];

const uiSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
assert(uiSrc.includes('Версия /*APP_VER*/') || uiSrc.includes(`Версия ${ver}`), `src/ui.js must contain "Версия /*APP_VER*/" or "Версия ${ver}"`);

const swSrc = fs.readFileSync(path.join(ROOT, 'site', 'sw.js'), 'utf8');
assert(swSrc.includes(`abibyan-v${ver}`), `site/sw.js must contain "abibyan-v${ver}"`);

for (const html of ['index.html', 'test.html', 'fresh.html']) {
  const content = fs.readFileSync(path.join(ROOT, 'site', html), 'utf8');
  assert(content.includes(`Версия ${ver}`), `site/${html} must contain "Версия ${ver}"`);
}

// 2. Pixel-art purity: strictly 0 .rotate( calls across src/**/*.js
const srcDir = path.join(ROOT, 'src');
const srcFiles = listJs(srcDir);
const rotateHits = [];
for (const f of srcFiles) {
  const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
  if (txt.includes('.rotate(')) rotateHits.push(f);
}
assert.deepStrictEqual(rotateHits, [], `Found forbidden .rotate( calls in: ${rotateHits.join(', ')}`);

// 3. Required deploy artifacts exist and are non-empty
const required = [
  'site/index.html',
  'site/test.html',
  'site/fresh.html',
  'site/sw.js',
  'site/voice1.txt',
  'site/voice_prio.js',
  'site/manifest.webmanifest',
];
for (const rel of required) {
  const fp = path.join(ROOT, rel);
  assert(fs.existsSync(fp) && fs.statSync(fp).size > 0, `Missing or empty deploy artifact: ${rel}`);
}
const idxSize = fs.statSync(path.join(ROOT, 'site', 'index.html')).size;
assert(idxSize < 2500 * 1024, `site/index.html size must be < ${2500 * 1024} bytes (got ${idxSize})`);

// 4. Every solo game and duel ID in src/data_catalog.js has a matching src/games/<id>.js module
const catalogSrc = fs.readFileSync(path.join(srcDir, 'data_catalog.js'), 'utf8');
const DATA = vm.runInNewContext(`${catalogSrc}\nDATA;`, {});
assert(Array.isArray(DATA.GAMES) && DATA.GAMES.length > 0, 'DATA.GAMES must be non-empty');
assert(Array.isArray(DATA.DUELS) && DATA.DUELS.length > 0, 'DATA.DUELS must be non-empty');
for (const g of DATA.GAMES) {
  const fp = path.join(srcDir, 'games', `${g.id}.js`);
  assert(fs.existsSync(fp) && fs.statSync(fp).size > 0, `Missing solo game module: src/games/${g.id}.js`);
}
for (const d of DATA.DUELS) {
  const fp = path.join(srcDir, 'games', `${d.id}.js`);
  assert(fs.existsSync(fp) && fs.statSync(fp).size > 0, `Missing duel module: src/games/${d.id}.js`);
}

console.log(`PASS verify_ci_static: APP_VER=${ver}, ${srcFiles.length} src JS files, 0 .rotate(, ${required.length}/${required.length} deploy artifacts ok, site/index.html=${Math.round(idxSize / 1024)} KB, ${DATA.GAMES.length} solo + ${DATA.DUELS.length} duel modules ok`);
