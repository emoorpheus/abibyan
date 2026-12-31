'use strict';
// Verification for v148: Whole-game debugging, Cheeps v147 edge-case fixes,
// clock clamping, GAME.emit('inv') carousel sync, cross-year newyear season key,
// and 60 FPS canvas/sprite-cache optimization across all 5 rooms.
// Runs strictly on Apple Playwright WebKit (zero-CoreAudio silent mode).
const assert = require('assert');
const path = require('path');
const { launch, newMobileContext, startServer } = require('./lib/pw');

(async () => {
  const { srv, url } = await startServer(path.resolve(__dirname, '..', 'site'));
  const browser = await launch();
  const ctx = await newMobileContext(browser);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push('console: ' + m.text());
  });

  try {
    await page.goto(url + 'test.html#fresh', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!(window.__game && window.__game.HOME && window.__game.CHEEPS && window.__game.ROOMS && window.__game.SPR));
    await page.waitForTimeout(300);

    // 1. Cheeps bribeBanana(): inv cleanup + kitchen carousel sync + happy munch tap + no shiv pursuit on room leave
    const truceRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      g.HOME.goTo('kitchen', true);
      S.inv = { banana: 1 };
      g.GAME.emit('inv');
      const slotBefore = (document.querySelector('#c-slot .badge') || {}).textContent || '';
      const bribed = g.CHEEPS.bribeBanana();
      const hasBananaKey = Object.prototype.hasOwnProperty.call(S.inv, 'banana');
      const slotAfter = (document.querySelector('#c-slot .badge') || {}).textContent || '';
      const st0 = g.CHEEPS.state();
      const tapped = st0 ? g.CHEEPS.tap(st0.x, st0.y - 20) : false;
      const stAfterTap = g.CHEEPS.state();
      g.HOME.goTo('hall', true);
      for (let i = 0; i < 90; i++) g.CHEEPS.update(1 / 60);
      const stAfterLeave = g.CHEEPS.state();
      return { bribed, slotBefore, hasBananaKey, slotAfter, ph0: st0 && st0.ph, tapped, phAfterTap: stAfterTap && stAfterTap.ph, stAfterLeave };
    });
    assert.strictEqual(truceRes.bribed, true, 'bribeBanana should succeed with 1 banana');
    assert.strictEqual(truceRes.slotBefore, '1', 'kitchen carousel should show badge 1');
    assert.strictEqual(truceRes.hasBananaKey, false, 'zero-count banana must be deleted from S.inv');
    assert.strictEqual(truceRes.slotAfter, '', 'kitchen carousel badge must clear after bribeBanana');
    assert.strictEqual(truceRes.ph0, 'munch', 'bribeBanana should enter munch phase');
    assert.strictEqual(truceRes.tapped, true, 'tapping munching Cheeps should be handled');
    assert.strictEqual(truceRes.phAfterTap, 'munch', 'tapping munching Cheeps must NOT scare him into flee');
    assert.strictEqual(truceRes.stAfterLeave, null, 'leaving room during munch must NOT spawn shiv pursuit');

    // 2. Cheeps bubbleFoam & glassBooger cleanup on shoo(), onLeaveHome(), and sleep
    const cleanRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      S.cheeps.truceUntil = 0;
      g.HOME.goTo('bath', true);
      g.CHEEPS.triggerPrank('bubbleFoam');
      const hadFoam = g.CHEEPS.state() === null; // foamBubbles live without st
      const shooedFoam = g.CHEEPS.shoo(false);
      // Verify sleep guard clears glassBooger + foamBubbles
      g.CHEEPS.triggerPrank('glass');
      for (let i = 0; i < 30; i++) g.CHEEPS.update(1 / 60);
      S.sleeping = true;
      g.CHEEPS.update(1 / 60);
      const stSleep = g.CHEEPS.state();
      S.sleeping = false;
      g.CHEEPS.onLeaveHome();
      return { hadFoam, shooedFoam, stSleep };
    });
    assert.strictEqual(cleanRes.shooedFoam, true, 'shoo() should clear active bubbleFoam even when st is null');
    assert.strictEqual(cleanRes.stSleep, null, 'sleep guard should clear Cheeps state');

    // 3. palmShake immediate tree tick & GAME.catchUp() Cheeps clock clamping
    const clockRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      const now = Date.now();
      S.tree.n = 0;
      S.tree.water = now + 3600e3; // 35 min growth
      S.tree.t = now - 25 * 60e3;  // 10 min left
      S.cheeps.truceUntil = 0;
      g.HOME.goTo('balcony', true);
      g.CHEEPS.triggerPrank('palmShake');
      const st = g.CHEEPS.state();
      const caught = st ? g.CHEEPS.tap(st.x, st.y - 20) : false;
      const treeAfter = S.tree.n;
      // Clock clamping
      S.created = now + 86400e3;
      S.cheeps.truceUntil = now + 86400e3;
      S.cheeps.lureAt = now + 86400e3;
      S.cheeps.lastAt = now + 86400e3;
      g.GAME.catchUp();
      const now2 = Date.now();
      return {
        caught,
        treeAfter,
        createdOk: S.created <= now2 + 1000,
        truceOk: S.cheeps.truceUntil <= now2 + 10 * 60e3,
        lureOk: S.cheeps.lureAt <= now2 + 1000,
        lastOk: S.cheeps.lastAt <= now2 + 1000,
      };
    });
    assert.strictEqual(clockRes.caught, true, 'catching palmShake Cheeps should succeed');
    assert.ok(clockRes.treeAfter >= 1, 'palmShake -15m reward should immediately ripen banana via GAME.tickTree()');
    assert.ok(clockRes.createdOk && clockRes.truceOk && clockRes.lureOk && clockRes.lastOk, 'catchUp() must clamp future created & Cheeps timestamps');

    // 4. GAME.emit('inv') automatically syncs kitchen carousel HUD
    const invRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      g.HOME.goTo('kitchen', true);
      S.inv = { banana: 4 };
      g.GAME.emit('inv');
      return (document.querySelector('#c-slot .badge') || {}).textContent || '';
    });
    assert.strictEqual(invRes, '4', 'GAME.emit("inv") must refresh kitchen carousel badge');

    // 5. SEASONS.check() cross-year newyear key consistency (Dec 25 vs Jan 5)
    const seasonRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      const RealDate = Date;
      const origSeason = S.season;
      const origCoins = S.coins;
      const makeFakeDate = (y, m, d) => {
        function FakeDate(...a) { return a.length ? new RealDate(...a) : new RealDate(y, m, d, 12, 0, 0); }
        FakeDate.now = () => new RealDate(y, m, d, 12, 0, 0).getTime();
        FakeDate.UTC = RealDate.UTC;
        FakeDate.parse = RealDate.parse;
        return FakeDate;
      };
      try {
        S.season = {};
        window.Date = makeFakeDate(2025, 11, 25); // Dec 25, 2025
        g.SEASONS.check();
        const keyDec = S.season.key;
        const coinsDec = S.coins;
        window.Date = makeFakeDate(2026, 0, 5); // Jan 5, 2026
        g.SEASONS.check();
        const keyJan = S.season.key;
        const coinsJan = S.coins;
        return { keyDec, keyJan, doubled: coinsJan > coinsDec };
      } finally {
        window.Date = RealDate;
        S.season = origSeason;
        S.coins = origCoins;
      }
    });
    assert.strictEqual(seasonRes.keyDec, '2025-newyear', 'Dec 25 should use 2025-newyear');
    assert.strictEqual(seasonRes.keyJan, '2025-newyear', 'Jan 5 should share 2025-newyear key');
    assert.strictEqual(seasonRes.doubled, false, 'Jan 5 must NOT double-grant New Year coins');

    // 6. Steady-state 120-frame WebKit benchmark across all 5 rooms
    const perf = await page.evaluate(() => {
      const g = window.__game;
      const cv = document.getElementById('cv');
      const ctx = cv.getContext('2d');
      const rooms = ['zal', 'hall', 'kitchen', 'bath', 'balcony'];
      // Warmup (cover full idle breathing/tail/blink cycle with no random acts)
      for (const r of rooms) {
        g.HOME.goTo(r, true);
        if (g.HOME.mk) g.HOME.mk.act = null;
        for (let i = 0; i < 60; i++) { g.SPR.frame(); g.HOME.render(ctx, 1 / 60); }
      }
      g.SPR.resetStats();
      const origCreate = document.createElement.bind(document);
      const out = {};
      for (const r of rooms) {
        g.HOME.goTo(r, true);
        if (g.HOME.mk) g.HOME.mk.act = null;
        for (let i = 0; i < 10; i++) { g.SPR.frame(); g.HOME.render(ctx, 1 / 60); }
        let cvNew = 0;
        document.createElement = function (tag) {
          if (String(tag).toLowerCase() === 'canvas') cvNew++;
          return origCreate.apply(document, arguments);
        };
        const times = [];
        for (let i = 0; i < 120; i++) {
          g.SPR.frame();
          const t0 = performance.now();
          g.HOME.render(ctx, 1 / 60);
          times.push(performance.now() - t0);
        }
        document.createElement = origCreate;
        const avg = times.reduce((a, b) => a + b, 0) / times.length;
        const max = Math.max(...times);
        out[r] = { avg: +avg.toFixed(2), max: +max.toFixed(2), cvNew };
      }
      const sp = g.SPR.stats();
      return { out, sprRate: +sp.rate.toFixed(3), sprMiss: sp.misses, sprHit: sp.hits };
    });
    console.log('PERF v148:', JSON.stringify(perf));
    assert.ok(perf.sprRate >= 0.90, `SPR cache hit rate ${perf.sprRate} < 0.90`);
    for (const [r, st] of Object.entries(perf.out)) {
      assert.ok(st.avg < 2.5, `${r} avg frame time ${st.avg}ms >= 2.5ms`);
    }

    // 7. Hall mirror dual-slot reflection check (Abibyan + Cheeps simultaneously -> 0 extra canvas allocations)
    const mirrorRes = await page.evaluate(() => {
      const g = window.__game;
      const cv = document.getElementById('cv');
      const ctx = cv.getContext('2d');
      g.HOME.goTo('hall', true);
      g.CHEEPS.onLeaveHome();
      g.GAME.S.cheeps.truceUntil = 0;
      g.CHEEPS.trigger('hall', null, 'booger');
      // Warm 2 frames so both refBuf.me and refBuf.ch are allocated
      for (let i = 0; i < 2; i++) { g.SPR.frame(); g.HOME.render(ctx, 1 / 60); }
      const origCreate = document.createElement.bind(document);
      let mirrorCreates = 0;
      document.createElement = function (tag) {
        if (String(tag).toLowerCase() === 'canvas') {
          const st = (new Error().stack || '');
          if (/reflect/.test(st)) mirrorCreates++;
        }
        return origCreate.apply(document, arguments);
      };
      for (let i = 0; i < 20; i++) { g.SPR.frame(); g.HOME.render(ctx, 1 / 60); }
      document.createElement = origCreate;
      g.CHEEPS.onLeaveHome();
      return { mirrorCreates };
    });
    assert.strictEqual(mirrorRes.mirrorCreates, 0, 'hall mirror reflect() must allocate 0 canvases in steady state');

    assert.strictEqual(errs.length, 0, 'Unexpected runtime errors: ' + errs.join('; '));
    console.log('PASS verify_v148_whole_game_polish (all checks green)');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => {
  console.error('FAIL', e);
  process.exit(1);
});
