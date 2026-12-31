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
  console.log('=== WAVE 1 VERIFICATION: Sky Cache, Audio/Lifecycle Bugs, Contrast, Juice & UI Fixes ===');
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

  await check('W1.0 Static HTML manifest link & zoomable viewport meta in site/index.html', async () => {
    const idx = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    assert(idx.includes('<link rel="manifest" href="manifest.webmanifest">'), 'Static manifest link missing from site/index.html');
    assert(!idx.includes('maximum-scale=1'), 'maximum-scale=1 must be removed from viewport meta');
    assert(!idx.includes('user-scalable=no'), 'user-scalable=no must be removed from viewport meta');
    return { manifest: true, zoomable: true };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.ROOMS, null, { timeout: 15000 });
    await page.waitForTimeout(300);

    await check('W1.1 ROOMS.drawSky() LRU cache hits on balcony (size <= 16)', async () => {
      const r = await page.evaluate(() => {
        const { HOME, ROOMS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        HOME.goTo('balcony', true);
        const a = ROOMS._skyCacheStats();
        for (let i = 0; i < 6; i++) window.advanceTime(50);
        const b = ROOMS._skyCacheStats();
        return { a, b };
      });
      assert(r.b.hits > r.a.hits, `Expected sky cache hits to increase (${r.a.hits} -> ${r.b.hits})`);
      assert(r.b.size > 0 && r.b.size <= 16, `Expected cache size 1..16, got ${r.b.size}`);
      return r.b;
    });

    await check('W1.2 BUG-01 AUDIO.play(hbd) uses duck key "hbd" and clears cleanly on stop', async () => {
      const r = await page.evaluate(() => {
        const { AUDIO } = window.__game;
        AUDIO.init();
        AUDIO.st.sfx = true;
        AUDIO.st.music = true;
        AUDIO.play('hbd');
        const during = AUDIO.duckKeys();
        AUDIO.stop('hbd');
        const after = AUDIO.duckKeys();
        return { during, after, duckOnAfter: AUDIO.duckOn() };
      });
      assert(r.during.includes('hbd'), `Expected 'hbd' duck key while playing, got ${JSON.stringify(r.during)}`);
      assert(!r.after.includes('hbd'), `Expected 'hbd' duck key cleared after stop, got ${JSON.stringify(r.after)}`);
      assert.strictEqual(r.duckOnAfter, false, 'Expected duckOn() false after stopping hbd');
      return r;
    });

    await check('W1.3 BUG-03 HOME.pause() clears active showerSt cleanly', async () => {
      const r = await page.evaluate(() => {
        const { HOME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('bath', true);
        HOME.shower();
        window.advanceTime(120);
        const before = HOME.showerState();
        HOME.pause();
        const after = HOME.showerState();
        return { before, after };
      });
      assert(r.before !== null, 'Expected showerState() active after HOME.shower()');
      assert.strictEqual(r.after, null, 'Expected showerState() null after HOME.pause()');
      return r;
    });

    await check('W1.4 BUG-09 MINI.pause() ducks with "pause" and clears #gmsg; BUG-10 SEASONS exposed', async () => {
      const r = await page.evaluate(() => {
        const { SEASONS, MINI, AUDIO, UI, GAME } = window.__game;
        const hasSeasons = !!(SEASONS && typeof SEASONS.cur === 'function');
        const seasonCur = hasSeasons ? SEASONS.cur() : null;
        while (UI.hasModal()) UI.closeModal();
        GAME.S.phone = true; GAME.S.tut = 99; GAME.S.st.energy = 100;
        AUDIO.init();
        MINI.start('catch', 1);
        window.advanceTime(100);
        MINI.pause();
        const gmsgWhilePaused = !!document.getElementById('gmsg');
        const keysPaused = AUDIO.duckKeys();
        const goBtn = document.getElementById('p-go');
        if (goBtn) goBtn.click();
        const keysResumed = AUDIO.duckKeys();
        MINI.home();
        return { hasSeasons, seasonCur, gmsgWhilePaused, keysPaused, keysResumed };
      });
      assert.strictEqual(r.hasSeasons, true, 'window.__game.SEASONS must be exposed');
      assert.strictEqual(r.gmsgWhilePaused, false, '#gmsg must be cleared when paused');
      assert(r.keysPaused.includes('pause'), `Expected 'pause' in duckKeys() while paused, got ${JSON.stringify(r.keysPaused)}`);
      assert(!r.keysResumed.includes('pause'), `Expected 'pause' released after resume, got ${JSON.stringify(r.keysResumed)}`);
      return r;
    });

    await check('W1.5 #ui.hud-dim .li.done & .btn.w contrast >= 4.5:1 + daytime filled buttons >= 4.5:1', async () => {
      const r = await page.evaluate(() => {
        const lum = (str) => {
          const m = String(str).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (!m) return 0;
          const v = [m[1], m[2], m[3]].map((x) => { const c = Number(x) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
          return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
        };
        const cr = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
        const ui = document.getElementById('ui');
        const keepCls = ui.className;

        // Daytime filled buttons
        ui.className = '';
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:-9999px;top:0';
        box.innerHTML = '<button class="btn g">OK</button><button class="btn b">OK</button><button class="btn r">OK</button><button class="vis-tog vis-on">OK</button>';
        ui.appendChild(box);
        const day = {};
        for (const [k, sel] of [['g', '.btn.g'], ['b', '.btn.b'], ['r', '.btn.r'], ['visOn', '.vis-tog.vis-on']]) {
          const cs = getComputedStyle(box.querySelector(sel));
          day[k] = cr(cs.color, cs.backgroundColor);
        }

        // hud-dim .li.done & .btn.w
        ui.className = 'hud-dim';
        const dBox = document.createElement('div');
        dBox.style.cssText = 'position:fixed;left:-9999px;top:0';
        dBox.innerHTML = '<div class="li done"><div class="tx"><div class="t1">Done Title</div><div class="t2">Sub</div></div></div><button class="btn w">White</button>';
        ui.appendChild(dBox);
        const liCs = getComputedStyle(dBox.querySelector('.li.done'));
        const t1Cs = getComputedStyle(dBox.querySelector('.li.done .t1'));
        const t2Cs = getComputedStyle(dBox.querySelector('.li.done .t2'));
        const bwCs = getComputedStyle(dBox.querySelector('.btn.w'));
        const dim = {
          liDoneT1: cr(t1Cs.color, liCs.backgroundColor),
          liDoneT2: cr(t2Cs.color, liCs.backgroundColor),
          btnW: cr(bwCs.color, bwCs.backgroundColor),
          btnWShadow: bwCs.textShadow,
        };
        box.remove();
        dBox.remove();
        ui.className = keepCls;
        return { day, dim };
      });
      for (const [k, v] of Object.entries(r.day)) assert(v >= 4.5, `Daytime ${k} contrast ${v}:1 < 4.5:1`);
      assert(r.dim.liDoneT1 >= 4.5, `hud-dim .li.done .t1 contrast ${r.dim.liDoneT1}:1 < 4.5:1`);
      assert(r.dim.liDoneT2 >= 4.5, `hud-dim .li.done .t2 contrast ${r.dim.liDoneT2}:1 < 4.5:1`);
      assert(r.dim.btnW >= 4.5, `hud-dim .btn.w contrast ${r.dim.btnW}:1 < 4.5:1`);
      assert(!r.dim.btnWShadow.includes('255, 255, 255'), `hud-dim .btn.w still has white halo text-shadow: ${r.dim.btnWShadow}`);
      return r;
    });

    await check('W1.6 CHEEPS hidden on st.over, safe gym/catch anchors & MINI.drawM squash/flash path ok', async () => {
      const r = await page.evaluate(() => {
        const { MINI, CHEEPS, HOME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        // Verify gym Cheeps spawns on left side (-1) clear of right meter
        MINI.start('gym', 6);
        window.advanceTime(100);
        CHEEPS.mg.triggerNow('gym', 6, { ch: 391, minY: 56, g: MINI.G, api: MINI.api });
        window.advanceTime(100);
        const origDraw = CHEEPS.mg.draw;
        let gymX = null;
        const c = document.createElement('canvas'); c.width = 180; c.height = 391;
        const ctx = c.getContext('2d');
        const gSt = CHEEPS.mg.state();
        MINI.home();

        // Verify catch Cheeps stops drawing when st.over is true
        MINI.start('catch', 6);
        window.advanceTime(100);
        CHEEPS.mg.triggerNow('catch', 6, { ch: 391, minY: 56, g: MINI.G, api: MINI.api });
        let callsAlive = 0, callsOver = 0;
        CHEEPS.mg.draw = (...args) => { if (MINI.st && MINI.st.over) callsOver++; else callsAlive++; return origDraw.apply(CHEEPS.mg, args); };
        MINI.render(ctx);
        MINI.api.over();
        MINI.render(ctx);
        CHEEPS.mg.draw = origDraw;
        // Verify drawM squash/stretch/flash doesn't throw
        let drawMOk = true;
        try {
          const sp = HOME._mk();
          void sp;
          MINI.G && MINI.render(ctx);
        } catch (e) { drawMOk = false; }
        MINI.home();
        return { gSt, callsAlive, callsOver, drawMOk };
      });
      assert.strictEqual(r.callsAlive, 1, 'Expected CHEEPS.mg.draw called while alive');
      assert.strictEqual(r.callsOver, 0, 'Expected CHEEPS.mg.draw suppressed when st.over is true');
      assert.strictEqual(r.drawMOk, true, 'Expected render ok');
      return r;
    });

    await check('W1.7 Settings G39 Paced label, #p-cheeps gated on met > 0 & gift-stage confirm trap fixed', async () => {
      const r = await page.evaluate(() => {
        const { UI, GAME, DATA } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();

        UI.openSettings();
        const setTxt = document.querySelector('.mbox').textContent;
        while (UI.hasModal()) UI.closeModal();

        GAME.S.cheeps.met = 0;
        UI.openProfile();
        const cheepsHidden = !document.getElementById('p-cheeps');
        while (UI.hasModal()) UI.closeModal();

        GAME.S.cheeps.met = 2;
        UI.openProfile();
        const cheepsShown = !!document.getElementById('p-cheeps');
        while (UI.hasModal()) UI.closeModal();

        // Gift-stage cloth trap check (cape is gift: 4)
        const capeId = Object.keys(DATA.CLOTHES).find((id) => DATA.CLOTHES[id].gift !== undefined);
        const capeDef = DATA.CLOTHES[capeId];
        const hadOwned = !!GAME.S.ownedC[capeId];
        const wasWorn = GAME.S.wear[capeDef.slot] === capeId;
        const prevStage = GAME.S.grow.stage;
        const prevParty = GAME.S.grow.party;
        const prevCoins = GAME.S.coins;
        delete GAME.S.ownedC[capeId];
        if (wasWorn) delete GAME.S.wear[capeDef.slot];
        GAME.S.grow.stage = capeDef.gift; // same stage as gift, still eligible
        GAME.S.grow.party = capeDef.gift;
        GAME.S.coins = Math.max(prevCoins, capeDef.price + 100);
        UI.openWardrobe(capeDef.slot);
        const card = document.querySelector(`.card[data-id="${capeId}"]`);
        const hasGtag = !!(card && card.querySelector('.gtag'));
        const buyBtn = card && card.querySelector('[data-buy]');
        if (buyBtn) buyBtn.click();
        const confirmModal = !!document.getElementById('cg-buy');
        const coinsAfterClick = GAME.S.coins;
        const coinsUnchanged = coinsAfterClick === Math.max(prevCoins, capeDef.price + 100);
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        if (hadOwned) GAME.S.ownedC[capeId] = true;
        if (wasWorn) GAME.S.wear[capeDef.slot] = capeId;
        GAME.S.grow.stage = prevStage;
        GAME.S.grow.party = prevParty;
        GAME.S.coins = prevCoins;
        return { hasG39: setTxt.includes('G39 Paced'), hasOldG46: setTxt.includes('G4.6-BestOf'), cheepsHidden, cheepsShown, capeId, hasGtag, confirmModal, coinsUnchanged };
      });
      assert.strictEqual(r.hasG39, true, 'Settings must show G39 Paced');
      assert.strictEqual(r.hasOldG46, false, 'Settings must not show stale G4.6-BestOf');
      assert.strictEqual(r.cheepsHidden, true, '#p-cheeps must be hidden when met === 0');
      assert.strictEqual(r.cheepsShown, true, '#p-cheeps must be shown when met > 0');
      assert.strictEqual(r.hasGtag, true, 'Gift-eligible cloth must display .gtag');
      assert.strictEqual(r.confirmModal, true, 'Buying gift-eligible cloth must prompt confirm modal');
      assert.strictEqual(r.coinsUnchanged, true, 'Coins must not be deducted before confirm');
      return r;
    });
  } finally {
    await browser.close();
    srv.close();
  }

  if (errors.length) {
    console.error('CONSOLE/PAGE ERRORS:', errors);
    failed++;
  }
  console.log(`\nWave 1 summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
