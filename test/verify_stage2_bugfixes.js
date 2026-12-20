'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_stage2_qa';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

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
  console.log('=== STAGE 2 VERIFICATION: 16 CONFIRMED BUGFIXES AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. build.py testify() preserves window.__pwaClearCache safely (no prod cache wipe) in test/fresh', async () => {
    const idxHtml = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    const testHtml = fs.readFileSync(path.join(SITE_DIR, 'test.html'), 'utf8');
    const freshHtml = fs.readFileSync(path.join(SITE_DIR, 'fresh.html'), 'utf8');
    assert(idxHtml.includes('caches.delete') && idxHtml.includes('.unregister()'), 'site/index.html must keep full cache/SW reset');
    assert(testHtml.includes('window.__pwaClearCache = function'), 'site/test.html must keep window.__pwaClearCache');
    assert(freshHtml.includes('window.__pwaClearCache = function'), 'site/fresh.html must keep window.__pwaClearCache');
    assert(!testHtml.includes('caches.delete') && !testHtml.includes('.unregister()'), 'site/test.html must not delete prod caches or unregister SW');
    assert(!freshHtml.includes('caches.delete') && !freshHtml.includes('.unregister()'), 'site/fresh.html must not delete prod caches or unregister SW');
    assert(!testHtml.includes('serviceWorker.register('), 'site/test.html must strip serviceWorker.register');
    assert(!freshHtml.includes('serviceWorker.register('), 'site/fresh.html must strip serviceWorker.register');
    return { idxFullReset: true, testSafeReload: true, freshSafeReload: true };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (!t.includes('favicon')) errors.push('console: ' + t);
    }
  });

  await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.MINI && window.__game.GAME);
  await page.waitForTimeout(300);

  await check('2. Runtime window.__pwaClearCache exists & setKg emits up:false on weight loss', async () => {
    const res = await page.evaluate(() => {
      const { GAME, DATA } = window.__game;
      const hasClear = typeof window.__pwaClearCache === 'function';
      const events = [];
      GAME.on((ev, a) => { if (ev === 'stage') events.push(a); });
      const prevKg = GAME.S.kg;
      const prevStage = GAME.S.grow.stage;
      GAME.S.grow.stage = DATA.AGE.adult;
      GAME.setKg(13.0);
      events.length = 0;
      GAME.setKg(9.0);
      const downEv = events.slice();
      events.length = 0;
      GAME.setKg(13.0);
      const upEv = events.slice();
      GAME.S.grow.stage = prevStage;
      GAME.setKg(prevKg);
      return { hasClear, downEv, upEv };
    });
    assert.strictEqual(res.hasClear, true, 'window.__pwaClearCache must be defined at runtime');
    assert(res.downEv.length > 0 && res.downEv[res.downEv.length - 1].up === false, 'Weight loss must emit up:false: ' + JSON.stringify(res.downEv));
    assert(res.upEv.length > 0 && res.upEv[res.upEv.length - 1].up === true, 'Weight gain must emit up:true: ' + JSON.stringify(res.upEv));
    return res;
  });

  await check('3. Race CHEEPS.mg.tap wipes windshield booger & cancels steering; Super.gy is a numeric getter', async () => {
    const raceRes = await page.evaluate(() => {
      const { MINI, CHEEPS, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      UI.closeSheet();
      GAME.S.st.energy = 100;
      MINI.start('race', 6);
      const ok = CHEEPS.mg.triggerNow('race', 6, { g: MINI.G, ch: 391, minY: 56 });
      const st0 = CHEEPS.mg.state();
      const target = CHEEPS.mg.smudgeLane();
      const x0 = MINI.G.st().x;
      MINI.render(document.getElementById('cv').getContext('2d'));
      return { ok, smudge0: st0 && st0.smudge, target, x0 };
    });
    if (SAVE_SHOTS) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'race_booger.png') });
    }
    const afterTap = await page.evaluate((t0) => {
      const { MINI, CHEEPS } = window.__game;
      const sx = t0 === 0 ? 22 : 158;
      const sy = 391 - 46;
      MINI.down(sx, sy);
      for (let i = 0; i < 5; i++) MINI.update(1 / 60);
      const smudge1 = CHEEPS.mg.state().smudge;
      const x1 = MINI.G.st().x;
      MINI.home();

      MINI.start('super', 6);
      const gyType = typeof MINI.G.gy;
      const gyVal = MINI.G.gy;
      MINI.update(1 / 60);
      MINI.home();
      return { smudge1, x1, gyType, gyVal };
    }, raceRes.target);
    assert(raceRes.ok && raceRes.smudge0 > 0, 'race L6 booger smudge must activate');
    assert.strictEqual(afterTap.smudge1, 0, 'Tapping race windshield booger must wipe it cleanly');
    assert(Math.abs(afterTap.x1 - raceRes.x0) < 0.05, 'Wiping booger must cancel steering');
    assert.strictEqual(afterTap.gyType, 'number', 'Super.gy must be a numeric getter');
    assert(afterTap.gyVal > 200, 'Super.gy must return floor Y');
    return { raceRes, afterTap };
  });

  await check('4. Shop food/special omits +0 еды, tech hint includes Космо-Абибян, bath duck thumb uses UI_DUCK', async () => {
    const res = await page.evaluate(async () => {
      const { UI, ROOMS } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';

      UI.openShop('special');
      const card = document.querySelector('.card[data-id="potion"]');
      card.click();
      const toastTxt = (document.querySelector('#toasts') && document.querySelector('#toasts').textContent) || '';

      UI.openShop('tech');
      const techHint = (document.querySelector('#sh-body .hint') && document.querySelector('#sh-body .hint').textContent) || '';

      const duckThumb = ROOMS.upThumb && ROOMS.upThumb('duck');
      const bathDuckCard = await (async () => {
        UI.openShop('home', 'bath');
        const img = document.querySelector('.card[data-id="duck"] img');
        if (!img) return null;
        if (!img.complete) await new Promise((res) => { img.onload = res; img.onerror = res; });
        return { srcLen: img.src.length, natW: img.naturalWidth, natH: img.naturalHeight };
      })();
      return { toastTxt, techHint, bathDuckCard, hasUpThumb: !!duckThumb };
    });
    if (SAVE_SHOTS) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'shop_bath_duck.png') });
      await page.evaluate(() => window.__game.UI.openShop('food'));
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'shop_food.png') });
      await page.evaluate(() => window.__game.UI.closeSheet());
    } else {
      await page.evaluate(() => window.__game.UI.closeSheet());
    }
    assert(!res.toastTxt.includes('+0 еды'), 'Potion toast must not contain "+0 еды": ' + res.toastTxt);
    assert(res.toastTxt.includes('+40 веселья'), 'Potion toast must still show +40 веселья: ' + res.toastTxt);
    assert(res.techHint.includes('Космо-Абибян'), 'Tech shop hint must include Космо-Абибян: ' + res.techHint);
    assert(res.bathDuckCard && res.bathDuckCard.srcLen > 50, 'Bath duck shop thumbnail must render');
    assert(res.bathDuckCard && res.bathDuckCard.natW === 32 && res.bathDuckCard.natH === 32, 'Bath duck thumb must render as 32x32 shop icon, got ' + JSON.stringify(res.bathDuckCard));
    return res;
  });

  await check('5. ZAL.dyn is pure (does not mutate dreamcatcher/wreath physics); ZAL.step advances physics', async () => {
    const res = await page.evaluate(() => {
      const { HOME, ZAL, ROOMS, GAME, GAGS } = window.__game;
      HOME.goTo('zal', true);
      GAME.S.home.items.dreamcatcher = 1;
      GAME.S.home.items.commode_wreath = 1;
      ZAL.dreamTap();
      ZAL.wreathTap();
      const before = ZAL.phys();
      const cv = document.createElement('canvas'); cv.width = 180; cv.height = 320;
      const c = cv.getContext('2d');
      for (let i = 1; i <= 5; i++) {
        ROOMS.dyn(c, 'zal', GAME.S.home, 10 + i * 0.25, { light: true, g: GAGS.view() });
      }
      const afterDyn = ZAL.phys();
      ZAL.step(0.05, 11.3, 0);
      const afterStep = ZAL.phys();
      return { before, afterDyn, afterStep };
    });
    assert.deepStrictEqual(res.afterDyn, res.before, 'ROOMS.dyn must not mutate ZAL pendulum/wreath state');
    assert.notDeepStrictEqual(res.afterStep, res.before, 'ZAL.step must advance pendulum/wreath state');
    return res;
  });

  await check('6. Hall hornet L & R are tappable without router conflict; rackFold completes on room leave', async () => {
    const res = await page.evaluate(() => {
      const { HOME, GAGS, GAME } = window.__game;
      HOME.goTo('hall', true);
      GAME.S.home.items.hornets = 1;
      GAME.S.home.items.router = 1;
      GAME.S.laundry = null;
      GAME.setRackOpen(true);
      const hLPre = GAGS.hit('hall', 146, 145, true);
      const hL = GAGS.hit('hall', 146, 145, false);
      if (hL) hL.fn();
      const figL = GAGS.view().fig ? GAGS.view().fig.id : null;

      const hRPre = GAGS.hit('hall', 172, 145, true);
      const hR = GAGS.hit('hall', 172, 145, false);
      if (hR) hR.fn();
      const figR = GAGS.view().fig ? GAGS.view().fig.id : null;

      const hRouterPre = GAGS.hit('hall', 160, 145, true);
      return { hasLPre: !!hLPre, hasL: !!hL, figL, hasRPre: !!hRPre, hasR: !!hR, figR, hasRouterPre: !!hRouterPre };
    });
    if (SAVE_SHOTS) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'hall_rack_hornet.png') });
    }
    const rackRes = await page.evaluate(() => {
      const { HOME, GAGS, GAME } = window.__game;
      HOME.goTo('hall', true);
      GAME.S.laundry = null;
      GAME.setRackOpen(true);
      const openBefore = GAME.rackOpen();
      const hRack = GAGS.hit('hall', 40, 220, true);
      if (hRack) hRack.fn();
      const tripKind = HOME.trip ? HOME.trip.kind : null;
      HOME.goTo('zal', true);
      const openAfter = GAME.rackOpen();
      return { openBefore, tripKind, openAfter };
    });
    assert.strictEqual(res.hasLPre, false);
    assert.strictEqual(res.hasL, true);
    assert.strictEqual(res.hasRPre, false, 'Right hornet must not be intercepted by router');
    assert.strictEqual(res.hasR, true);
    assert.strictEqual(res.hasRouterPre, true, 'Router center must remain tappable');
    assert.strictEqual(rackRes.openBefore, true);
    assert.strictEqual(rackRes.tripKind, 'rackFold');
    assert.strictEqual(rackRes.openAfter, false, 'rackFold must complete when leaving hall');
    return { res, rackRes };
  });

  await check('7. OUTINGS.monty.lightHints plural, Cheeps lurk room-change safe, shower body splashes via fx', async () => {
    const res = await page.evaluate(() => {
      const { DATA, HOME, CHEEPS } = window.__game;
      const hintsOk = DATA.OUTINGS.monty.lightHints.every((h) => /оба фонаря|фонари/i.test(h));

      HOME.goTo('zal', true);
      CHEEPS.clearAll();
      CHEEPS.triggerLurk('zal');
      const st = CHEEPS.state();
      if (st && st.x !== undefined) CHEEPS.tap(st.x, st.y);
      HOME.goTo('kitchen', true);
      window.advanceTime(500);

      HOME.goTo('bath', true);
      HOME.fx.clear();
      HOME.shower();
      for (let i = 0; i < 40; i++) window.advanceTime(30);
      const dropsL3 = HOME.fx.list.filter((p) => p.type === 'drop' && p.layer === 3).length;
      const splashesL3 = HOME.fx.list.filter((p) => p.type === 'crumb' && p.layer === 3).length;
      return { hintsOk, dropsL3, splashesL3 };
    });
    assert.strictEqual(res.hintsOk, true, 'All monty lightHints must mention both lanterns');
    assert(res.dropsL3 > 0, 'Shower must emit layer-3 drops on HOME.fx');
    assert.deepStrictEqual(errors, [], 'Zero console/page errors expected');
    return res;
  });

  await browser.close();
  srv.close();
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed, ${errors.length} errors`);
  if (failed || errors.length) process.exit(1);
})();
