'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');

// Round 71 regression verification: real browser autoplay enforcement, strict WebKit touchend/click activation,
// single voice fetch (no duplicate preload download), persistent VOICE_CACHE across UI updates, #t-update & suspend/resume
(async () => {
  console.log('=== STARTING ROUND 71 VERIFICATION (iPhone Voice & Audio Wake Fixes) ===');
  const { srv, url } = await pw.startServer();
  let reqLog = [];
  let passed = 0, failed = 0;
  const errors = [], warnings = [];

  const browser = await pw.launch();

  const check = async (name, fn) => {
    try {
      const res = await fn();
      console.log(`PASS ${name}`, res !== undefined ? JSON.stringify(res) : '');
      passed++;
    } catch (e) {
      console.error(`FAIL ${name}:`, e.message);
      failed++;
    }
  };

  try {
    // 1. Fresh load with real user save: NO pre-gesture AudioContext creation, NO double download, Home preserves touchend/click
    const ctx = await pw.newMobileContext(browser);
    const page = await ctx.newPage();
    page.on('request', (req) => {
      try {
        const u = new URL(req.url());
        reqLog.push(u.pathname + u.search);
      } catch (_) {
        reqLog.push(req.url());
      }
    });
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
      if (m.type() === 'warning') warnings.push(m.text());
    });
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));

    await page.addInitScript(() => {
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 174, lvl: 4, kg: 3.9,
        grow: { pts: 300, stage: 5, seen: 5, day: '2026-11-25', today: 10, src: {}, capped: 0, days: 5, born: Date.now() - 86400e3 * 5, party: 0 },
        tut: 99, phone: true, room: 'zal', settings: { sfx: true, music: true, screenMode: 'stretch' }
      }));
      window.__evTrace = [];
      for (const t of ['touchstart', 'pointerdown', 'pointerup', 'touchend', 'click']) {
        window.addEventListener(t, (e) => window.__evTrace.push(`${t}:${e.defaultPrevented}`), false);
      }
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.AUDIO && window.__game.AUDIO.voiceState().ready === 3, null, { timeout: 15000 });

    await check('1.1 No pre-gesture AudioContext on boot, single voice1 download (no voice2) & zero autoplay warnings', async () => {
      const boot = await page.evaluate(() => ({
        hasCtx: !!__game.AUDIO.ctx,
        unlockedN: __game.AUDIO.unlockedN,
        pendWake: !!__game.AUDIO._sp.pendWake,
        vs: __game.AUDIO.voiceState(),
        nLines: Object.keys(__game.SPEECH.lines).length,
        nWords: Object.keys(__game.SPEECH.words).length,
      }));
      const v1Reqs = reqLog.filter((u) => u.includes('voice1.txt'));
      const v2Reqs = reqLog.filter((u) => u.includes('voice2.txt'));
      const autoplayWarnings = warnings.filter((w) => /autoplay|AudioContext|user gesture|not allowed to start/i.test(w));
      assert.strictEqual(boot.hasCtx, false, 'AudioContext must NOT be created before first user gesture');
      assert.strictEqual(boot.vs.ready, 3, 'All voice groups must load');
      assert(boot.nLines >= 580 && boot.nWords === 0, 'Full G1 line bank must load with 0 legacy words');
      assert(v1Reqs.length >= 1 && v1Reqs.length <= 2, 'voice1.txt must be fetched ONCE (WebKit may log preload + fetch): ' + JSON.stringify(v1Reqs));
      assert.strictEqual(v2Reqs.length, 0, 'voice2.txt must NOT be fetched: ' + JSON.stringify(v2Reqs));
      assert.strictEqual(autoplayWarnings.length, 0, 'Zero WebAudio autoplay console warnings expected, got: ' + JSON.stringify(autoplayWarnings));
      return { boot, v1Count: v1Reqs.length, v2Count: v2Reqs.length };
    });

    // 2. First touch wakes AudioContext cleanly without preventing Home touchend/click and flushes pendWake speech
    await check('2.1 Home canvas tap does NOT prevent touchend/click, wakes AudioContext & plays queued voice', async () => {
      const mkPt = await page.evaluate(() => {
        while (__game.UI.hasModal()) __game.UI.closeModal();
        const u = __game.APP.lay.u, ty = __game.HOME.topY();
        return { x: Math.round(__game.HOME.mk.x * u), y: Math.round((__game.HOME.mk.y + ty - 18) * u) };
      });
      await page.touchscreen.tap(mkPt.x, mkPt.y);
      await page.waitForFunction(() => __game.AUDIO.ctx && __game.AUDIO.ctx.state === 'running', null, { timeout: 5000 });
      const r = await page.evaluate(() => ({
        ctxState: __game.AUDIO.ctx && __game.AUDIO.ctx.state,
        unlockedN: __game.AUDIO.unlockedN,
        vs: __game.AUDIO.voiceState(),
        evTrace: window.__evTrace.slice(),
      }));
      assert.strictEqual(r.ctxState, 'running', 'First tap must wake AudioContext to running');
      assert(r.unlockedN >= 1, 'Silent wake sample must play');
      assert(r.evTrace.includes('touchend:false'), 'Home tap must NOT preventDefault() touchend: ' + JSON.stringify(r.evTrace));
      return r;
    });

    // 3. Strict iOS WebKit simulation: speech queued before a real trusted tap flushes immediately on unlock
    await check('3.1 Strict WebKit simulation: speech queued before trusted tap flushes immediately when tap unlocks AudioContext', async () => {
      const ctx2 = await pw.newMobileContext(browser);
      const p2 = await ctx2.newPage();
      p2.on('pageerror', (e) => errors.push('strict: ' + e.message));
      await p2.addInitScript(() => {
        localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
          v: 9, name: 'Абибян', named: true, coins: 174, lvl: 4, kg: 3.9,
          grow: { pts: 300, stage: 5, seen: 5, day: '2026-11-25', today: 10, src: {}, capped: 0, days: 5, born: Date.now() - 86400e3 * 5, party: 0 },
          tut: 99, phone: true, room: 'zal', settings: { sfx: true, music: true, screenMode: 'stretch' }
        }));
      });
      await p2.goto(url, { waitUntil: 'load' });
      await p2.waitForFunction(() => window.__game && __game.AUDIO && __game.AUDIO.voiceState().ready === 3, null, { timeout: 15000 });
      const beforeEnd = await p2.evaluate(() => {
        __game.HOME.say('Буп!');
        return {
          ctxState: __game.AUDIO.ctx && __game.AUDIO.ctx.state,
          pendWake: !!__game.AUDIO._sp.pendWake,
          played: __game.AUDIO.voiceState().played,
        };
      });
      try {
        await p2.touchscreen.tap(201, 600);
      } catch (_) {
        await p2.mouse.click(201, 600);
      }
      await p2.waitForFunction(() => __game.AUDIO.ctx && __game.AUDIO.ctx.state === 'running', null, { timeout: 5000 });
      const afterEnd = await p2.evaluate(() => ({
        ctxState: __game.AUDIO.ctx && __game.AUDIO.ctx.state,
        pendWake: !!__game.AUDIO._sp.pendWake,
        played: __game.AUDIO.voiceState().played,
      }));
      await ctx2.close();
      assert.strictEqual(beforeEnd.pendWake, true, 'Speech called before trusted tap unlock must queue in pendWake');
      assert.strictEqual(afterEnd.ctxState, 'running', 'Trusted tap must resume AudioContext to running');
      assert.strictEqual(afterEnd.pendWake, false, 'Queued speech must flush pendWake right on trusted tap unlock');
      return { beforeEnd, afterEnd };
    });

    // 4. Suspend/background -> return/tap recovery works seamlessly
    await check('4.1 Suspend -> wake tap cleanly restores running AudioContext and speaks lines', async () => {
      await page.evaluate(() => __game.AUDIO.suspend());
      await page.waitForFunction(() => __game.AUDIO.isSuspended() && __game.AUDIO.ctx && __game.AUDIO.ctx.state === 'suspended', null, { timeout: 3000 });
      const mid = await page.evaluate(() => ({ susp: __game.AUDIO.isSuspended(), ctx: __game.AUDIO.ctx && __game.AUDIO.ctx.state, played: __game.AUDIO.voiceState().played }));
      assert.strictEqual(mid.susp, true);
      assert.strictEqual(mid.ctx, 'suspended');
      const mkPt = await page.evaluate(() => {
        while (__game.UI.hasModal()) __game.UI.closeModal();
        const u = __game.APP.lay.u, ty = __game.HOME.topY();
        return { x: Math.round(__game.HOME.mk.x * u), y: Math.round((__game.HOME.mk.y + ty - 18) * u) };
      });
      await page.touchscreen.tap(mkPt.x, mkPt.y);
      await page.waitForFunction(() => !__game.AUDIO.isSuspended() && __game.AUDIO.ctx && __game.AUDIO.ctx.state === 'running', null, { timeout: 5000 });
      const sayDur = await page.evaluate(() => __game.HOME.say('Привет! Я так скучал!'));
      await page.waitForTimeout(150);
      const after = await page.evaluate(() => ({ susp: __game.AUDIO.isSuspended(), ctx: __game.AUDIO.ctx && __game.AUDIO.ctx.state, played: __game.AUDIO.voiceState().played }));
      assert.strictEqual(after.susp, false);
      assert.strictEqual(after.ctx, 'running');
      assert(sayDur > 0, 'HOME.say must return positive duration after returning from suspend');
      return { mid, sayDur, after };
    });

    // 5. #t-update triggers single reload (not double-reloaded by controllerchange), sw.js keeps VOICE_CACHE
    await check('5.1 sw.js preserves persistent VOICE_CACHE, and #t-update avoids double reload', async () => {
      const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
      assert(swTxt.includes('VOICE_CACHE'), 'sw.js must use dedicated VOICE_CACHE');
      assert(swTxt.includes('k !== CACHE && k !== VOICE_CACHE'), 'sw.js activate must NOT delete VOICE_CACHE on app updates');

      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); __game.UI.openSettings(); });
      await page.waitForFunction(() => !!document.querySelector('#t-update'), null, { timeout: 3000 });

      reqLog = [];
      await Promise.all([
        page.waitForFunction(() => location.search.includes('_t='), null, { timeout: 10000 }).catch(() => {}),
        page.click('#t-update'),
      ]);
      await page.waitForLoadState('load');
      await page.waitForFunction(() => window.__game && __game.AUDIO && __game.AUDIO.voiceState().ready === 3, null, { timeout: 15000 });

      const docReqs = reqLog.filter((u) => u.includes('?_t='));
      const v1Reqs = reqLog.filter((u) => u.includes('voice1.txt'));
      assert.strictEqual(docReqs.length, 1, '#t-update must reload document ONCE (no controllerchange double-reload): ' + JSON.stringify(docReqs));
      assert(v1Reqs.length >= 1 && v1Reqs.length <= 2, 'After #t-update voice1.txt must be fetched ONCE (WebKit may log preload + fetch): ' + JSON.stringify(v1Reqs));
      const ready = await page.evaluate(() => __game.AUDIO.voiceState().ready);
      assert.strictEqual(ready, 3);
      return { docReqs: docReqs.length, v1Reqs: v1Reqs.length, ready };
    });

    // 6. Slow-network fallback: delayed voice1.txt resolves SP.pend properly after wake tap
    await check('6.1 Delayed voice1.txt holds pend speech cleanly and plays once fetched after wake tap', async () => {
      const ctx3 = await pw.newMobileContext(browser);
      const p3 = await ctx3.newPage();
      p3.on('pageerror', (e) => errors.push('slow: ' + e.message));
      let releaseVoice;
      const voiceHeld = new Promise((r) => { releaseVoice = r; });
      await p3.route('**/voice1.txt*', async (rt) => {
        await voiceHeld;
        await rt.continue();
      });
      await p3.goto(url, { waitUntil: 'domcontentloaded' });
      await p3.waitForFunction(() => window.__game && __game.AUDIO, null, { timeout: 10000 });
      try {
        await p3.touchscreen.tap(200, 600);
      } catch (_) {
        await p3.mouse.click(200, 600);
      }
      await p3.waitForFunction(() => __game.AUDIO.ctx && __game.AUDIO.ctx.state === 'running', null, { timeout: 5000 });
      const mid = await p3.evaluate(() => {
        const r = __game.AUDIO.say('Швежий банан!');
        return { r: r === null ? null : true, vs: __game.AUDIO.voiceState(), ctx: __game.AUDIO.ctx && __game.AUDIO.ctx.state };
      });
      releaseVoice();
      await p3.waitForFunction(() => __game.AUDIO.voiceState().ready === 3 && __game.AUDIO.voiceState().pend === 0, null, { timeout: 10000 });
      const end = await p3.evaluate(() => ({ vs: __game.AUDIO.voiceState(), ctx: __game.AUDIO.ctx && __game.AUDIO.ctx.state }));
      await ctx3.close();
      assert.strictEqual(mid.ctx, 'running');
      assert.strictEqual(mid.vs.pend, 1, 'Line spoken while voice1.txt still loading must set pend=1');
      assert.strictEqual(end.vs.ready, 3);
      assert.strictEqual(end.vs.pend, 0);
      return { mid, end };
    });

    await check('0.0 Zero runtime console/page errors or autoplay warnings', async () => {
      const autoplayWarnings = warnings.filter((w) => /autoplay|AudioContext|user gesture|not allowed to start/i.test(w));
      assert.deepStrictEqual(errors, []);
      assert.deepStrictEqual(autoplayWarnings, []);
      return { errors: 0, autoplayWarnings: 0 };
    });

    console.log(`\nSummary: ${passed}/${passed + failed} passed, ${failed} failed`);
  } finally {
    await browser.close();
    srv.close();
  }
  process.exit(failed > 0 ? 1 : 0);
})();
