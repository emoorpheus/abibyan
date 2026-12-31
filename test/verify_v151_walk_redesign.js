'use strict';
// Verification for v151: Redesigned calm 8-frame 3/4 walk cycle.
// Checks calm walk speed (45-70 px/s), calm cadence (1.2-2.1 cycles/s),
// all 8 frames w0..w7 visited, SPR hit rate >= 0.90 on repeat walk,
// and zero console/page errors on pure Apple Playwright WebKit.
const assert = require('assert');
const path = require('path');
const { launch, newMobileContext, startServer } = require('./lib/pw');

(async () => {
  const siteDir = path.resolve(__dirname, '..', 'site');
  const { srv, url } = await startServer(siteDir);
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
    await page.waitForFunction(() => !!(window.__game && window.__game.HOME && window.__game.SPR && window.__game.GAME));
    await page.waitForTimeout(250);

    const res = await page.evaluate(() => {
      const g = window.__game;
      g.GAME.S.sleeping = false;
      g.GAME.S.kg = 5.0; // lean/normal weight for predictable speed check
      g.HOME.goTo('zal', true);
      g.HOME.mk.act = null;
      g.HOME.mk.x = 30;
      g.HOME.mk.y = 265;
      g.HOME.walkTo(145, 265);

      const seenFrames = new Set();
      let ticks = 0;
      let startX = g.HOME.mk.x;
      let endX = startX;
      let started = false;
      let prevLegs = '';
      let frameChanges = 0;
      for (let i = 0; i < 300; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
        const tr = g.HOME.trip;
        if (tr && tr.ph === 'go') {
          if (!started) {
            started = true;
            startX = g.HOME.mk.x;
          }
          const pr = g.HOME._params();
          const legs = pr && pr.legs ? pr.legs : '';
          if (/^w[0-7]$/.test(legs)) {
            seenFrames.add(legs);
            if (legs !== prevLegs) {
              frameChanges++;
              prevLegs = legs;
            }
          }
          endX = g.HOME.mk.x;
          ticks++;
        } else if (started) {
          break;
        }
      }
      const durSec = ticks / 60;
      const distPx = Math.abs(endX - startX);
      const pxPerSec = durSec > 0 ? distPx / durSec : 0;
      const poseFps = durSec > 0 ? frameChanges / durSec : 0;
      const cyclesPerSec = poseFps / 8;

      // Repeat walk across same route to verify SPR hit rate >= 0.90
      g.HOME.walkTo(30, 265);
      for (let i = 0; i < 240; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
      }
      const s0 = g.SPR.stats();
      g.HOME.walkTo(145, 265);
      for (let i = 0; i < 240; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
      }
      const s1 = g.SPR.stats();
      const dHits = s1.hits - s0.hits;
      const dMiss = s1.misses - s0.misses;
      const repeatRate = (dHits + dMiss) > 0 ? dHits / (dHits + dMiss) : 1;

      return {
        durSec: Math.round(durSec * 100) / 100,
        distPx: Math.round(distPx * 10) / 10,
        pxPerSec: Math.round(pxPerSec * 10) / 10,
        poseFps: Math.round(poseFps * 10) / 10,
        cyclesPerSec: Math.round(cyclesPerSec * 100) / 100,
        framesSeen: seenFrames.size,
        frames: Array.from(seenFrames).sort(),
        repeatRate: Math.round(repeatRate * 1000) / 1000,
      };
    });

    assert.ok(res.pxPerSec >= 45 && res.pxPerSec <= 70, `Normal walk speed should be calm (45–70 px/s), got ${res.pxPerSec} px/s`);
    assert.ok(res.cyclesPerSec >= 1.2 && res.cyclesPerSec <= 2.1, `Walk cadence should be calm (1.2–2.1 cycles/s), got ${res.cyclesPerSec} cycles/s`);
    assert.strictEqual(res.framesSeen, 8, `All 8 walk frames w0..w7 should be visited, got ${res.framesSeen}: ${res.frames.join(',')}`);
    assert.ok(res.repeatRate >= 0.90, `Repeat walk SPR hit rate should be >= 0.90, got ${res.repeatRate}`);
    assert.strictEqual(errs.length, 0, 'Unexpected runtime errors:\n' + errs.join('\n'));

    console.log(
      `PASS verify_v151_walk_redesign: speed=${res.pxPerSec}px/s, cadence=${res.cyclesPerSec}cyc/s ` +
      `(poseFps=${res.poseFps}), frames=${res.framesSeen}/8, repeatSprRate=${res.repeatRate}`
    );
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => {
  console.error('FAIL verify_v151_walk_redesign:', e && e.stack ? e.stack : e);
  process.exit(1);
});
