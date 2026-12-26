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
  console.log('=== WAVE 4B VERIFICATION: UI Ergonomics, Audio Mastering, d_keys Track, Safety & CPU x4 Budget ===');
  let passed = 0, failed = 0;
  const check = async (name, fn) => {
    try {
      const r = await fn();
      console.log('PASS', name, r !== undefined ? JSON.stringify(r) : '');
      passed++;
    } catch (e) {
      console.error('FAIL', name + ':', e.message);
      failed++;
    }
  };

  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.AUDIO && window.__game.UI && window.__game.MINI, null, { timeout: 15000 });
    await page.waitForTimeout(350);

    // 1. Audio mastering, MusicDuck, d_keys track, SP.cache byte budget, voice toggle
    await check('W4B.1 AUDIO: hbd duck key, MusicDuck under voice, d_keys 118 BPM, SP.cache cap, voice toggle', async () => {
      const r = await page.evaluate(async () => {
        const { AUDIO, GAME, MINI, HOME, UI } = window.__game;
        AUDIO.init();
        if (AUDIO.ctx && AUDIO.ctx.state === 'suspended') {
          try { await AUDIO.ctx.resume(); } catch (e) {}
        }
        AUDIO.st.sfx = true;
        AUDIO.st.music = true;
        AUDIO.st.voice = true;

        // hbd duck key
        AUDIO.play('hbd');
        const hbdDuring = AUDIO.duckKeys().includes('hbd');
        AUDIO.stop('hbd');
        const hbdAfter = AUDIO.duckKeys().includes('hbd');

        // d_keys track
        const dk = AUDIO.TRACKS.d_keys;
        HOME.goTo('hall', true);
        MINI.start('d_keys', 1);
        window.advanceTime(120);
        const dkTrackId = AUDIO.trackId;
        MINI.pause();
        const pauseDuck = AUDIO.duckKeys().includes('pause');
        // visibilitychange preserves pause duck
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        const pauseDuckAfterVis = AUDIO.duckKeys().includes('pause');
        const resumeBtn = document.querySelector('#p-go');
        if (resumeBtn) resumeBtn.click();
        MINI.home();

        // Voice toggle separate from SFX
        AUDIO.set('voice', false);
        const voiceOffSfxOn = { voice: AUDIO.st.voice, sfx: AUDIO.st.sfx };
        AUDIO.set('voice', true);
        GAME.S.settings.voice = true;

        // MusicDuck check (triggers via say() when voice clips exist, never hard-mutes to 0)
        const line = (typeof SPEECH !== 'undefined' && SPEECH.lines && Object.keys(SPEECH.lines)[0]) || 'Привет!';
        AUDIO.hush();
        AUDIO.say(line);
        await new Promise((res) => setTimeout(res, 120));
        const duckOnSpeech = AUDIO.voiceDuckOn();
        const duckGainSpeech = AUDIO.voiceDuckGain();
        AUDIO.hush();
        const duckOffAfterHush = AUDIO.voiceDuckOn();
        await new Promise((res) => setTimeout(res, 120));
        const duckGainAfterHush = AUDIO.voiceDuckGain();

        // SP.cache limits
        const sp = AUDIO._sp;
        const cacheOk = sp.maxClips === 64 && sp.maxBytes === 24 * 1024 * 1024 && sp.cache.size <= 64 && sp.cacheBytes <= 24 * 1024 * 1024;

        // All 4 duels pause/resume/exit return cleanly to home
        const duelResults = [];
        for (const gid of ['d_keys', 'd_pusya', 'd_monty', 'd_mosq']) {
          MINI.start(gid, 1);
          window.advanceTime(80);
          MINI.pause();
          const rb = document.querySelector('#p-go');
          if (rb) rb.click();
          MINI.home();
          duelResults.push({ gid, scene: window.__game.APP ? window.__game.APP.scene : 'home', trackId: AUDIO.trackId });
        }
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        return {
          hbdDuring, hbdAfter,
          dkBpm: dk ? dk.bpm : 0, dkTrackId,
          pauseDuck, pauseDuckAfterVis,
          voiceOffSfxOn,
          duckOnSpeech, duckGainSpeech, duckOffAfterHush,
          cacheOk, cacheSize: sp.cache.size, cacheBytes: sp.cacheBytes,
          duelResults,
        };
      });
      assert.strictEqual(r.hbdDuring, true, 'hbd duck key must be set during hbd playback');
      assert.strictEqual(r.hbdAfter, false, 'hbd duck key must clear after stop');
      assert.strictEqual(r.dkBpm, 118, `Expected TRACKS.d_keys bpm === 118, got ${r.dkBpm}`);
      assert.strictEqual(r.dkTrackId, 'd_keys', `Expected d_keys to play track 'd_keys', got '${r.dkTrackId}'`);
      assert.strictEqual(r.pauseDuck, true, 'pause duck key must be set during MINI.pause()');
      assert.strictEqual(r.pauseDuckAfterVis, true, 'visibilitychange must preserve pause duck key');
      assert.strictEqual(r.voiceOffSfxOn.voice, false, 'voice toggle must disable voice');
      assert.strictEqual(r.voiceOffSfxOn.sfx, true, 'voice toggle must NOT disable sfx');
      assert(r.duckGainSpeech > 0.1 && r.duckGainSpeech <= 1.0, `Expected non-zero MusicDuck gain, got ${r.duckGainSpeech}`);
      if (r.duckOnSpeech) {
        assert(r.duckGainSpeech < 0.5, `Expected MusicDuck gain < 0.5 during speech, got ${r.duckGainSpeech}`);
        assert.strictEqual(r.duckOffAfterHush, false, 'MusicDuck must release after hush()');
      }
      assert.strictEqual(r.cacheOk, true, `SP.cache limits violated (size=${r.cacheSize}, bytes=${r.cacheBytes})`);
      for (const d of r.duelResults) {
        assert.strictEqual(d.trackId, 'home', `Duel ${d.gid} exit must return trackId to 'home', got '${d.trackId}'`);
      }
      return r;
    });

    // 2. Active CHEEPS triggerLurk clears cleanly on sleep, party, and dark-room heist
    await check('W4B.2 CHEEPS active lurk clears on sleep, party, and heist', async () => {
      const r = await page.evaluate(() => {
        const { CHEEPS, HOME, GAME, FRIENDS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('zal', true);
        // Sleep collision
        GAME.S.sleeping = false;
        CHEEPS.triggerLurk('zal');
        const beforeSleep = !!CHEEPS.active();
        GAME.S.sleeping = true;
        window.advanceTime(80);
        const afterSleep = !!CHEEPS.active();
        GAME.S.sleeping = false;

        // Party collision
        CHEEPS.triggerLurk('zal');
        const beforeParty = !!CHEEPS.active();
        const origParty = FRIENDS.partyOn;
        FRIENDS.partyOn = () => true;
        window.advanceTime(80);
        const afterParty = !!CHEEPS.active();
        FRIENDS.partyOn = origParty;

        // Heist collision
        CHEEPS.triggerLurk('zal');
        const beforeHeist = !!CHEEPS.active();
        const origHeist = FRIENDS.heistActive;
        FRIENDS.heistActive = () => true;
        window.advanceTime(80);
        const afterHeist = !!CHEEPS.active();
        FRIENDS.heistActive = origHeist;

        return { beforeSleep, afterSleep, beforeParty, afterParty, beforeHeist, afterHeist };
      });
      assert.strictEqual(r.beforeSleep, true, 'Expected active lurk before sleep');
      assert.strictEqual(r.afterSleep, false, 'Expected lurk cleared during sleep');
      assert.strictEqual(r.beforeParty, true, 'Expected active lurk before party');
      assert.strictEqual(r.afterParty, false, 'Expected lurk cleared during party');
      assert.strictEqual(r.beforeHeist, true, 'Expected active lurk before heist');
      assert.strictEqual(r.afterHeist, false, 'Expected lurk cleared during heist');
      return r;
    });

    // 3. Malformed save JSON & QuotaExceededError graceful recovery
    await check('W4B.3 Malformed save import & QuotaExceededError graceful recovery', async () => {
      const r = await page.evaluate(async () => {
        const { GAME } = window.__game;
        const bad1 = GAME.importCode('not-valid-save');
        const bad2 = GAME.importCode('ABIBYAN1:{broken');
        const bad3 = await GAME.importCodeAsync('ABIBYAN2:%%%');
        const bad4 = await GAME.importCodeAsync('');
        const origSet = Storage.prototype.setItem;
        let threw = false;
        Storage.prototype.setItem = function () {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        };
        try {
          GAME.save(true);
        } catch (e) {
          threw = true;
        }
        const okDuringQuota = GAME.storageOK;
        Storage.prototype.setItem = origSet;
        GAME.save(true);
        const okAfterRecover = GAME.storageOK;
        return { bad1, bad2, bad3, bad4, threw, okDuringQuota, okAfterRecover };
      });
      assert.strictEqual(r.bad1, false);
      assert.strictEqual(r.bad2, false);
      assert.strictEqual(r.bad3, false);
      assert.strictEqual(r.bad4, false);
      assert.strictEqual(r.threw, false, 'GAME.save must NOT throw on QuotaExceededError');
      assert.strictEqual(r.okDuringQuota, false, 'GAME.storageOK must report false when setItem throws');
      assert.strictEqual(r.okAfterRecover, true, 'GAME.storageOK must recover after setItem works again');
      return r;
    });

    // 4. UI checks on 402x874 @ DPR 3
    await check('W4B.4 UI: Calendar Nov 21 Dasha dot, Tournament pin, Shop Дом, Wardrobe .dtag, Friend Card ✕, Settings Voice, HELP, 44px hit areas', async () => {
      const r = await page.evaluate(() => {
        const { UI, HOME, GAME, FRIENDS, DATA } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('zal', true);

        // HUD hit areas via ::before
        const hitOk = ['#h-grow', '#h-ach', '#h-set', '#h-phone', '#h-shop', '#s-food', '#h-di'].every((sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const bf = getComputedStyle(el, '::before');
          return bf.content !== 'none' && parseFloat(bf.minWidth) >= 44 && parseFloat(bf.minHeight) >= 44;
        });

        // Calendar Nov 21 Dasha birthday dot + uniform .cal-dots
        UI.openCalendar();
        // Navigate to November (month 10)
        for (let i = 0; i < 12; i++) {
          const m = document.querySelector('.cal-m');
          if (m && m.textContent.includes('Ноябрь')) break;
          const nxt = document.querySelector('.cal-nav[data-dir="1"]') || document.querySelectorAll('.cal-nav')[1];
          if (nxt) nxt.click();
        }
        const dayButtons = [...document.querySelectorAll('.cal-d:not(.empty)')];
        const allHaveDotsWrap = dayButtons.length >= 28 && dayButtons.every((b) => !!b.querySelector('.cal-dots'));
        const nov21 = dayButtons.find((b) => b.dataset.day === '21');
        const dashaDot = nov21 ? [...nov21.querySelectorAll('.cal-dot')].some((d) => d.style.background.includes('255, 79, 154') || d.style.background.includes('#ff4f9a')) : false;

        // Tournament pinned "Вы" row
        UI.closeSheet();
        UI.openGames('phone');
        const tourTab = document.querySelector('.tab[data-t="tour"]');
        if (tourTab) tourTab.click();
        const mePin = !!document.querySelector('#t-me-pin');

        // Shop Дом: 4 tabs, #sh-ward-pill, Abibyan visible above sheet, equal-height cards, parchment rarity
        UI.closeSheet();
        HOME.goTo('zal', true);
        UI.openShop('home', 'zal');
        for (let i = 0; i < 20; i++) window.advanceTime(50);
        const shopTabs = document.querySelectorAll('#sheet > .tabs .tab').length;
        const hasWardPill = !!document.querySelector('#sh-ward-pill');
        const shEl = document.querySelector('#sheet');
        const shTop = shEl ? shEl.getBoundingClientRect().top : 874;
        const cards = [...document.querySelectorAll('#sh-body .grid .card')].slice(0, 3);
        const eqHeights = cards.length >= 2 ? Math.max(...cards.map((c) => c.getBoundingClientRect().height)) - Math.min(...cards.map((c) => c.getBoundingClientRect().height)) <= 2 : true;
        const rarBg = (() => {
          const el = document.querySelector('#sh-body .nm.rar');
          return el ? getComputedStyle(el).backgroundColor : '';
        })();
        const abScreenY = (() => {
          const uy = window.__game.APP ? (window.__game.APP.lay.uy || 2) : 2;
          return (HOME.mk.y + (HOME.topY ? HOME.topY() : 0) - (HOME.camY || 0)) * uy;
        })();

        // Wardrobe: dirty badge clear of img.ic + #oc-del confirm modal
        UI.closeSheet();
        GAME.S.ownedC.headband = 1;
        GAME.S.wear.hat = 'headband';
        GAME.S.clothDirt = GAME.S.clothDirt || {};
        GAME.S.clothDirt.headband = 100;
        UI.openWardrobe('hat');
        const dirtyCard = document.querySelector('#sh-body .card.dirty');
        const dtagClear = (() => {
          if (!dirtyCard) return false;
          const ic = dirtyCard.querySelector('img.ic');
          const dt = dirtyCard.querySelector('.dtag');
          if (!ic || !dt) return false;
          return dt.getBoundingClientRect().top >= ic.getBoundingClientRect().bottom - 1;
        })();
        const outfitsTab = document.querySelector('#sheet .tab[data-t="outfits"]');
        let ocDelConfirm = false;
        if (outfitsTab) {
          outfitsTab.click();
          const saved = GAME.saveOutfit('Тест4B');
          UI.rerender();
          const delBtn = saved && document.querySelector(`[data-oclr="${saved.id}"]`);
          if (delBtn) {
            delBtn.click();
            ocDelConfirm = !!document.querySelector('#oc-del');
            while (UI.hasModal()) UI.closeModal();
            GAME.clearOutfit(saved.id);
          }
        }

        // Friend Card ✕ button
        UI.closeSheet();
        FRIENDS.card('pusya');
        const friendCloseX = !!document.querySelector('#modal .mbox-x');
        while (UI.hasModal()) UI.closeModal();

        // Settings Voice toggle + G39 Paced label
        UI.openSettings();
        const hasVoiceToggle = !!document.querySelector('#t-voice');
        const hasG39 = (document.querySelector('#modal .set-ver') || {}).textContent?.includes('G39 Paced') || false;
        while (UI.hasModal()) UI.closeModal();

        // HELP updated
        const helpCount = (DATA.HELP || []).length;
        const hasVoiceWantHelp = (DATA.HELP || []).some(([a]) => a === 'Желания вслух');

        return {
          hitOk, allHaveDotsWrap, dashaDot, mePin,
          shopTabs, hasWardPill, eqHeights, rarBg, abScreenY, shTop,
          dtagClear, ocDelConfirm, friendCloseX, hasVoiceToggle, hasG39,
          helpCount, hasVoiceWantHelp,
        };
      });
      assert.strictEqual(r.hitOk, true, 'All HUD interactive targets must have >= 44px ::before hit areas');
      assert.strictEqual(r.allHaveDotsWrap, true, 'Every calendar day must render uniform .cal-dots');
      assert.strictEqual(r.dashaDot, true, 'November 21 must render Dasha birthday #ff4f9a dot');
      assert.strictEqual(r.mePin, true, 'Tournament tab must render pinned #t-me-pin row');
      assert.strictEqual(r.shopTabs, 4, `Shop must have 4 tabs (Еда/Особое/Техника/Дом), got ${r.shopTabs}`);
      assert.strictEqual(r.hasWardPill, true, 'Shop header must have #sh-ward-pill button');
      assert.strictEqual(r.eqHeights, true, 'Shop grid cards must be equal height');
      assert(!r.rarBg.includes('44, 33, 49'), `Day mode rarity badge must NOT be MMO charcoal #2c2131, got ${r.rarBg}`);
      assert(r.abScreenY < r.shTop, `Abibyan must be visible above shop sheet (abY=${Math.round(r.abScreenY)} < shTop=${Math.round(r.shTop)})`);
      assert.strictEqual(r.dtagClear, true, 'Wardrobe .dtag must sit below img.ic without covering hat pixels');
      assert.strictEqual(r.ocDelConfirm, true, 'Deleting a saved outfit must show #oc-del confirmation modal');
      assert.strictEqual(r.friendCloseX, true, 'Friend card modal must have .mbox-x close button');
      assert.strictEqual(r.hasVoiceToggle, true, 'Settings must have separate #t-voice toggle');
      assert.strictEqual(r.hasG39, true, 'Settings must display G39 Paced label');
      assert(r.helpCount >= 18, `HELP must include new systems (>= 18 entries), got ${r.helpCount}`);
      assert.strictEqual(r.hasVoiceWantHelp, true, 'HELP must document voice-only desires');
      return r;
    });

    // 4b. HUD hit-testing & real touchscreen.tap() check (catches position:static ::before overlays)
    await check('W4B.4b HUD hit-testing & real touchscreen.tap()', async () => {
      const staticAudit = await page.evaluate(() => {
        const { UI, HOME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('zal', true);
        const ids = ['#h-di', '#s-food', '#s-fun', '#s-energy', '#s-clean', '#h-grow', '#h-ach', '#h-set', '#h-phone', '#h-shop'];
        const bad = [];
        for (const sel of ids) {
          const el = document.querySelector(sel);
          if (!el) { bad.push({ sel, err: 'missing' }); continue; }
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const bf = getComputedStyle(el, '::before');
          if (cs.position === 'static') bad.push({ sel, err: 'position:static' });
          const bfW = parseFloat(bf.width), bfH = parseFloat(bf.height);
          if (bfW > r.width + 20 || bfH > r.height + 20) bad.push({ sel, err: `oversized ::before ${bfW}x${bfH} vs ${r.width}x${r.height}` });
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!hit || (hit !== el && !el.contains(hit))) bad.push({ sel, err: `occluded by ${hit ? (hit.id || hit.className) : 'null'}` });
        }
        return { count: ids.length, bad };
      });
      assert.strictEqual(staticAudit.bad.length, 0, 'HUD hit-test audit failed: ' + JSON.stringify(staticAudit.bad));

      const tapCases = [
        { sel: '#h-di', kind: 'modal', expect: 'Абибян' },
        { sel: '#s-food', kind: 'toast', expect: 'Еда:' },
        { sel: '#h-grow', kind: 'sheet', expect: 'Рост и события' },
        { sel: '#h-ach', kind: 'sheet', expect: 'Достижения' },
        { sel: '#h-set', kind: 'modal', expect: 'Настройки' },
        { sel: '#h-phone', kind: 'sheet', expect: 'Мини-игры' },
        { sel: '#h-shop', kind: 'sheet', expect: 'Магазин' },
      ];
      const results = [];
      for (const tc of tapCases) {
        await page.evaluate(() => {
          const { UI } = window.__game;
          while (UI.hasModal()) UI.closeModal();
          UI.closeSheet();
          const ts = document.querySelector('#toasts');
          if (ts) ts.innerHTML = '';
        });
        await page.waitForTimeout(80);
        const visible = await page.evaluate((sel) => {
          const hud = document.querySelector('#hud');
          const el = document.querySelector(sel);
          return !!hud && !hud.classList.contains('hidden') && !!el;
        }, tc.sel);
        assert.strictEqual(visible, true, `HUD not visible before tapping ${tc.sel}`);
        const box = await page.locator(tc.sel).boundingBox();
        assert(box && box.width > 0 && box.height > 0, `No bounding box for ${tc.sel}`);
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await page.evaluate(() => { if (window.advanceTime) window.advanceTime(1200); });
        await page.waitForTimeout(120);
        const st = await page.evaluate(() => ({
          sheet: document.querySelector('#sheet')?.classList.contains('open') ? (document.querySelector('.sh-title')?.textContent || '') : '',
          modal: document.querySelector('#modal h2')?.textContent || '',
          toasts: [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent || ''),
        }));
        const matched = tc.kind === 'toast'
          ? st.toasts.some((t) => t.includes(tc.expect))
          : st[tc.kind].includes(tc.expect);
        results.push({ sel: tc.sel, matched, st });
        assert.strictEqual(matched, true, `Real tap on ${tc.sel} failed to open ${tc.kind} containing "${tc.expect}", got ${JSON.stringify(st)}`);
      }
      await page.evaluate(() => {
        const { UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
      });
      return { staticCount: staticAudit.count, tapped: results.length };
    });

    // 5. CPU x4 frame budget gate across zal, balcony, space, race
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await check('W4B.5 CPU x4 frame budget (zal, balcony, space, race: busy% <= 60%, 0 frames > 25ms)', async () => {
      const bench = async (setupFn, name) => {
        await page.evaluate(setupFn);
        await page.waitForTimeout(250);
        const res = await page.evaluate(async () => {
          const durations = [];
          let frames = 0;
          const t0 = performance.now();
          await new Promise((resolve) => {
            function tick() {
              const s = performance.now();
              if (window.advanceTime) window.advanceTime(16.6);
              const d = performance.now() - s;
              durations.push(d);
              frames++;
              if (frames >= 24) resolve();
              else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });
          const wall = performance.now() - t0;
          const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
          const max = Math.max(...durations);
          const over25 = durations.filter((x) => x > 25).length;
          const busyPct = (avg / 16.666) * 100;
          return { frames, wallMs: Math.round(wall), avgMs: +avg.toFixed(2), maxMs: +max.toFixed(2), over25, busyPct: +busyPct.toFixed(1) };
        });
        return { name, ...res };
      };
      const out = [];
      out.push(await bench(() => { const { UI, MINI, HOME } = window.__game; while (UI.hasModal()) UI.closeModal(); UI.closeSheet(); MINI.home(); HOME.goTo('zal', true); }, 'zal'));
      out.push(await bench(() => { const { HOME } = window.__game; HOME.goTo('balcony', true); }, 'balcony'));
      out.push(await bench(() => { const { MINI } = window.__game; MINI.start('space', 1); }, 'space'));
      out.push(await bench(() => { const { MINI } = window.__game; MINI.start('race', 1); }, 'race'));
      await page.evaluate(() => { window.__game.MINI.home(); });
      for (const b of out) {
        assert(b.busyPct <= 60, `${b.name} CPU x4 busy% too high: ${b.busyPct}%`);
        assert.strictEqual(b.over25, 0, `${b.name} had ${b.over25} frames > 25ms (max=${b.maxMs}ms)`);
      }
      return out;
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    await check('W4B.6 Zero console/page errors', async () => {
      assert.strictEqual(errors.length, 0, errors.join(' | '));
      return { errors: 0 };
    });
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`\nWAVE 4B SUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
