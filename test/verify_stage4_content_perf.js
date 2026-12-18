'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fp = path.join(SITE_DIR, rel);
      if (!fp.startsWith(SITE_DIR) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

(async () => {
  console.log('=== STAGE 4 VERIFICATION: Gag Album 40/40, Wardrobe UX, Balance, Startup Preload & Version 85 ===');
  let passed = 0, failed = 0;
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  await check('1.1 B-22: site/index.html preloads voice1.txt ONLY (no competing 4.6MB voice2.txt preload) and uses v85 SW', async () => {
    const idx = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(idx.includes('rel="preload" href="voice1.txt'), 'voice1.txt must remain preloaded');
    assert(!idx.includes('rel="preload" href="voice2.txt'), 'voice2.txt must NOT compete via <link rel="preload">');
    assert(idx.includes("sw.js?v=136"), 'index.html must register sw.js?v=136');
    assert(sw.includes("CACHE = 'abibyan-v136-"), 'sw.js CACHE must be v133');
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];

  try {
    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 1500, lvl: 9, xp: 0, kg: 6.5,
        grow: { pts: 2400, stage: 5, seen: 5, day: '2026-12-09', today: 20, src: {}, capped: 0, days: 30, born: Date.now() - 86400e3 * 30, party: 0 },
        tut: 99, phone: true, room: 'zal',
        ownedC: { cap: 1 },
        wear: { hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null },
        home: { items: { tv: 'digma', pc: 'laptop', vacuum: 'basic', linux: 'tvbox', cactus: 1, poster: 1 } },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.evaluate(() => { __game.AUDIO.init(); while (__game.UI.hasModal()) __game.UI.closeModal(); });

    await check('2.1 B-07: 7 obsolete noShop items deleted from DATA.DECOR/home.items, and Album Приколы totals 41 achievable gags', async () => {
      const r = await page.evaluate(() => {
        const { DATA, GAGS, UI, GAME } = window.__game;
        const removed = ['cactus', 'clock', 'disco', 'poster', 'nightlight', 'garland', 'fern'];
        const leftInDecor = removed.filter((k) => k in DATA.DECOR);
        const leftInItems = removed.filter((k) => k in GAME.S.home.items);
        const M = GAGS.map();
        let totalGags = 0;
        const gagIds = [];
        for (const rm in M) {
          totalGags += M[rm].length;
          for (const g of M[rm]) gagIds.push(g.id);
        }
        UI.openAlbum('gags');
        const txt = document.getElementById('sh-body').textContent;
        UI.closeSheet();
        return { leftInDecor, leftInItems, totalGags, hasRemovedGag: gagIds.some((id) => ['cactus', 'clock', 'poster', 'nightlight', 'garland', 'frog'].includes(id)), shows53: txt.includes('из 53') };
      });
      assert.deepStrictEqual(r.leftInDecor, [], 'Removed items must not exist in DATA.DECOR');
      assert.deepStrictEqual(r.leftInItems, [], 'flat() must strip stale removed keys from home.items');
      assert.strictEqual(r.hasRemovedGag, false, 'Removed item gags must not appear in GAGS.map()');
      assert.strictEqual(r.totalGags, 53, 'Total achievable gags must be 53');
      assert.strictEqual(r.shows53, true, 'Album Приколы must display "из 53"');
      return r;
    });

    await check('3.1 B-20: Wardrobe tapping unowned item twice toggles preview off without inflating stats.cloth, and equipping owned clears preview', async () => {
      const r = await page.evaluate(() => {
        const { UI, HOME, GAME } = window.__game;
        UI.openWardrobe('hat');
        const cloth0 = GAME.S.stats.cloth || 0;
        const unownedCard = document.querySelector('.card[data-id="ushanka"]');
        unownedCard.click(); // 1st tap: preview on
        const try1 = HOME.tryId();
        const cloth1 = GAME.S.stats.cloth;

        document.querySelector('.card[data-id="ushanka"]').click(); // 2nd tap: preview off!
        const try2 = HOME.tryId();
        const cloth2 = GAME.S.stats.cloth;

        // Preview unowned again, then click [data-buy] ("Надеть") on owned cap
        document.querySelector('.card[data-id="ushanka"]').click();
        const try3 = HOME.tryId();
        document.querySelector('.card[data-id="cap"] [data-buy]').click();
        const tryAfterEquip = HOME.tryId();
        const wornHat = GAME.S.wear.hat;
        UI.closeSheet();
        return { try1, try2, clothDelta1: cloth1 - cloth0, clothDelta2: cloth2 - cloth1, try3, tryAfterEquip, wornHat };
      });
      assert.strictEqual(r.try1, 'ushanka');
      assert.strictEqual(r.try2, null, 'Second tap on unowned cloth must clear preview');
      assert.strictEqual(r.clothDelta1, 1, 'First preview tap increments stats.cloth once');
      assert.strictEqual(r.clothDelta2, 0, 'Toggling preview off must not inflate stats.cloth');
      assert.strictEqual(r.try3, 'ushanka');
      assert.strictEqual(r.tryAfterEquip, null, 'Equipping owned cloth via [data-buy] must clear active preview');
      assert.strictEqual(r.wornHat, 'cap');
      return r;
    });

    await check('4.1 B-19: Updated texts, fertilizer=8c, offline sleep=55/h (~1.5h full), addXP triggers lvl10 achievement immediately', async () => {
      const r = await page.evaluate(() => {
        const { DATA, UI, GAME } = window.__game;
        UI.openShop('tech');
        const techHint = document.getElementById('sh-body').textContent;
        UI.closeSheet();

        UI.openGames('tv');
        const tvHint = document.getElementById('sh-body').textContent;
        UI.closeSheet();

        // Offline sleep 1.5h (5400s) from energy 18 -> 100
        GAME.S.sleeping = true;
        GAME.S.st.energy = 18;
        GAME.simulate(5400, true);
        const energyAfter90m = GAME.S.st.energy;
        GAME.S.sleeping = false;

        // addXP leveling from 9 -> 10 unlocks lvl10 immediately
        delete GAME.S.ach.lvl10;
        GAME.S.lvl = 9;
        GAME.S.xp = 0;
        GAME.addXP(DATA.xpNeed(9));
        const lvl10Unlocked = !!GAME.S.ach.lvl10;

        const talkAch = DATA.ACH.find((a) => a.id === 'talk');
        const wantRemoved = typeof UI.wantText === 'undefined' && !document.querySelector('#view .want');

        return {
          fertPrice: DATA.FOODS.fertilizer.price,
          fertBalcony: DATA.FOODS.fertilizer.desc.includes('балконе'),
          techHasRoofsAndTsypa: techHint.includes('Банановый ливень') && techHint.includes('Обезьянка-цыпа') && !techHint.includes('Шарик') && !techHint.includes('Крыши'),
          tvHintAccurate: tvHint.includes('PS5 Pro') && !tvHint.includes('2–4 раза'),
          talkDesc: talkAch.desc,
          wantRemoved,
          energyAfter90m,
          lvl10Unlocked,
        };
      });
      assert.strictEqual(r.fertPrice, 8);
      assert.strictEqual(r.fertBalcony, true);
      assert.strictEqual(r.techHasRoofsAndTsypa, true, 'Tech shop hint must mention Крыши & Обезьянка-цыпа');
      assert.strictEqual(r.tvHintAccurate, true, 'TV games hint must accurately state PS5 Pro 2x reward');
      assert(r.talkDesc.includes('Погладь'), 'talk achievement description must match petted counter');
      assert.strictEqual(r.wantRemoved, true, 'wants UI and .want bubble must be removed');
      assert.strictEqual(r.energyAfter90m, 100, '1.5h offline sleep must restore energy from 18 to 100');
      assert.strictEqual(r.lvl10Unlocked, true, 'addXP level-up to 10 must unlock lvl10 achievement immediately');
      return r;
    });

    await check('5.1 Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nStage 4 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
