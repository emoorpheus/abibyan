'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v133_qa';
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
  console.log('=== v133 WAVE 4 VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. Static invariants: 0 .rotate(, 0 dvh/:focus-visible, 0 forced reflow in ui/tut, v133', async () => {
    const srcDir = path.join(ROOT, 'src');
    const rotHits = [];
    for (const f of fs.readdirSync(srcDir)) {
      if (!f.endsWith('.js')) continue;
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      if (txt.includes('.rotate(')) rotHits.push(f);
    }
    assert.deepStrictEqual(rotHits, [], 'No .rotate( allowed in src/*.js');
    const cssTxt = fs.readFileSync(path.join(srcDir, 'style.css'), 'utf8');
    assert(!/\d(dvh|svh|lvh)\b/.test(cssTxt), 'No dvh/svh/lvh allowed in style.css');
    assert(!cssTxt.includes(':focus-visible'), 'No :focus-visible allowed in style.css');
    for (const f of ['ui.js', 'tut.js']) {
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      assert(!/void\s+[^;]*offset(Width|Height)/.test(txt), `No forced synchronous offsetWidth/Height reflow in ${f}`);
    }
    const uiTxt = fs.readFileSync(path.join(srcDir, 'ui.js'), 'utf8');
    const siteHtml = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    assert(uiTxt.includes('Версия /*APP_VER*/'), 'ui.js must use Версия /*APP_VER*/');
    assert(siteHtml.includes('Версия 137'), 'site/index.html must display Версия 137');
    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v137-"), 'sw.js CACHE must be v133');
    return { rotHits: 0, sw: 'v133' };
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
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });

  await page.addInitScript(() => {
    const RealDate = Date;
    const fixed = new RealDate(2026, 9, 15, 14, 0, 0).getTime();
    const t0 = RealDate.now();
    class FakeDate extends RealDate {
      constructor(...a) { if (a.length) super(...a); else super(fixed + (RealDate.now() - t0)); }
      static now() { return fixed + (RealDate.now() - t0); }
    }
    window.Date = FakeDate;
    Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
    const items = {
      tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
      disco: true, cactus: true, candles: true, microwave: true, fern: true, duck: true,
      dreamcatcher: true, fireplace: true, commode_clock: true, commode_jewel: true,
      hammock: true, lava: true, radio: true, telescope: true,
      router: true, linux: 'minipc', vacuum: 'mijia', soundbar: true, switch2: 1, ps5: 1,
      balLight: true, balLightBot: true,
    };
    const owned = {};
    for (const k in items) owned[k] = 1;
    localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
      v: 9, name: 'Абибян', named: true, created: fixed - 864e5 * 20, coins: 9999, totalCoins: 15000,
      lvl: 10, xp: 1200, grow: { pts: 3000, stage: 6, seen: 6, day: '2026-10-15', today: 20, src: {}, capped: 0, days: 35, born: fixed - 864e5 * 35, party: 0 },
      room: 'zal', light: true, sleeping: false,
      st: { food: 90, water: 90, clean: 90, fun: 90, energy: 95 },
      weight: 0.4, tree: { stage: 4, water: 100, fruitAt: fixed + 999e5 },
      owned, home: { items, bathLight: 2, hallLight: 2, balLight: 2, zalSpots: true },
      wear: { hat: 'cap', glasses: 'sun', top: 'hoodie', bottom: 'shorts', feet: 'sneakers' },
      ownedC: { cap: 1, sun: 1, hoodie: 1, shorts: 1, sneakers: 1 },
      dirtyC: {}, outfits: [], friends: { pusya: { fp: 30, lv: 2 }, monty: { fp: 30, lv: 2 }, mosq: { fp: 30, lv: 2 }, zhuk: { fp: 30, lv: 2 } },
      dasha: { gift: '2026-10-01', start: '2026-10-01', party: {} },
      inv: {}, phone: true, tut: 99, lastSave: fixed,
      settings: { sfx: false, music: false, screenMode: 'stretch' },
      ach: { grow1: 1, grow2: 1, grow3: 1, grow4: 1, grow5: 1, grow6: 1, care1: 1, care2: 1, care3: 1 },
    }));
  });

  await page.goto(url + 'index.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.UI, { timeout: 10000 });

  await check('2. Shower Y-stability & zero fractional ctx.scale during idle/sleep', async () => {
    const res = await page.evaluate(() => {
      const { HOME, GAME } = window.__game;
      const cv = document.getElementById('cv');
      const ctx = cv.getContext('2d');
      HOME.goTo('bath', true);
      HOME.shower();
      let maxJump = 0, prevY = HOME.mk.y, inCabinFrames = 0;
      for (let i = 0; i < 200; i++) {
        HOME.update(1 / 60);
        HOME.render(ctx);
        const dy = Math.abs(HOME.mk.y - prevY);
        if (dy > maxJump) maxJump = dy;
        prevY = HOME.mk.y;
        if (HOME.showerOn()) inCabinFrames++;
      }
      HOME.goTo('zal', true);
      GAME.S.sleeping = false;
      for (let i = 0; i < 20; i++) { HOME.update(1 / 60); HOME.render(ctx); }
      const origScale = CanvasRenderingContext2D.prototype.scale;
      let badScales = [];
      CanvasRenderingContext2D.prototype.scale = function (sx, sy) {
        if ((Math.abs(sx) !== 1 || Math.abs(sy) !== 1) && this.canvas === cv) {
          badScales.push([Number(sx.toFixed(3)), Number(sy.toFixed(3))]);
        }
        return origScale.apply(this, arguments);
      };
      try {
        for (let i = 0; i < 20; i++) { HOME.update(1 / 60); HOME.render(ctx); }
        GAME.S.sleeping = true;
        for (let i = 0; i < 20; i++) { HOME.update(1 / 60); HOME.render(ctx); }
      } finally {
        CanvasRenderingContext2D.prototype.scale = origScale;
        GAME.S.sleeping = false;
      }
      return { maxJump: Number(maxJump.toFixed(2)), inCabinFrames, badScaleCount: badScales.length };
    });
    assert(res.inCabinFrames > 20, 'Expected active shower frames');
    assert(res.maxJump < 8, 'Shower mk.y jumped too abruptly: ' + res.maxJump);
    assert.strictEqual(res.badScaleCount, 0, 'Idle/sleep should use 0 fractional ctx.scale on main canvas');
    return res;
  });

  await check('3. Friends walk/sulky, 0 getImageData in rAF, real-time laundry lively()', async () => {
    const res = await page.evaluate(async () => {
      const { FART, HOME, GAME } = window.__game;
      const walkHashes = [0, 1, 2, 3].map((f) => {
        const sp = FART.sprite('pusya', { pose: 'walk', f });
        return sp.cv.toDataURL().slice(-40);
      });
      const distinctWalk = new Set(walkHashes).size;
      const sulkyOk = ['pusya', 'mosq', 'zhuk'].every((id) => {
        const sp = FART.sprite(id, { pose: 'sulky', k: 2 });
        return sp && sp.cv && sp.cv.width > 0;
      });
      HOME.goTo('zal', true);
      for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
      const origGet = CanvasRenderingContext2D.prototype.getImageData;
      let getCalls = 0;
      CanvasRenderingContext2D.prototype.getImageData = function () { getCalls++; return origGet.apply(this, arguments); };
      try {
        for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
      } finally {
        CanvasRenderingContext2D.prototype.getImageData = origGet;
      }
      const prevL = GAME.S.laundry;
      GAME.S.laundry = { st: 'wash', at: Date.now() + 60000 };
      HOME.goTo('bath', true);
      const bathLively = HOME.lively();
      GAME.S.laundry = { st: 'drying', at: Date.now() + 60000 };
      HOME.goTo('hall', true);
      const hallLively = HOME.lively();
      GAME.S.laundry = prevL;
      HOME.goTo('zal', true);
      return { distinctWalk, sulkyOk, getCalls, bathLively, hallLively };
    });
    assert(res.distinctWalk >= 3, 'Pusya walk must have distinct frames, got ' + res.distinctWalk);
    assert(res.sulkyOk, 'All friend sulky poses must render');
    assert.strictEqual(res.getCalls, 0, 'Expected 0 getImageData calls inside rAF, got ' + res.getCalls);
    assert(res.bathLively && res.hallLively, 'Real-time laundry must keep HOME.lively() true');
    return res;
  });

  await check('4. 120Hz Mosq cursor transform, hud-dim OLED theme, bubble/want clamp & >=44px touch targets', async () => {
    const res = await page.evaluate(() => {
      const { UI, HOME, GAME } = window.__game;
      HOME.goTo('zal', true);
      // Heist cursor via transform
      UI.setHeistHud({
        target: 'mosq', title: 'Тест', lvl: 1, timeLeft: 9,
        status: 'Ок', statusCls: 'ok', prog: 0.4, mode: 'aim',
        zone: [0.3, 0.5], cursor: 0.42, triesLeft: 3, btnText: 'Тяни', btnCls: 'g',
      });
      const cur = document.querySelector('.hi-cur');
      const curTransform = cur ? cur.style.transform : '';
      const curLeft = cur ? cur.style.left : '';
      UI.setHeistHud(null);

      // hud-dim OLED theme
      const uiEl = document.getElementById('ui');
      const prevDark = uiEl.classList.contains('hud-dark');
      const prevDim = uiEl.classList.contains('hud-dim');
      uiEl.classList.remove('hud-dark');
      uiEl.classList.add('hud-dim');
      UI.openShop('food');
      const sheetBg = getComputedStyle(document.getElementById('sheet')).backgroundColor;
      const cardBg = getComputedStyle(document.querySelector('#sheet .card')).backgroundColor;
      const arrBefore = getComputedStyle(document.querySelector('#bar .carousel .arr') || document.getElementById('sh-x'), '::before');
      const shxBefore = getComputedStyle(document.getElementById('sh-x'), '::before');
      const cardBtnBefore = getComputedStyle(document.querySelector('#sheet .card .btn'), '::before');
      UI.closeSheet();

      // Bubble clamp below #hud
      UI.bubble('Тест облачка высоко вверх!', 90, 5, 2500);
      const bEl = document.querySelector('.bubble:not(.fb)');
      const bTop = bEl ? Math.round(bEl.getBoundingClientRect().top) : 0;
      const hudBottom = Math.round(document.getElementById('hud').getBoundingClientRect().bottom);
      UI.hideBubble();

      uiEl.classList.toggle('hud-dim', prevDim);
      uiEl.classList.toggle('hud-dark', prevDark);

      const parseRgb = (s) => (s.match(/\d+/g) || []).slice(0, 3).map(Number);
      const shRgb = parseRgb(sheetBg);
      return {
        curTransform, curLeft, sheetBg, cardBg, shR: shRgb[0],
        shxMinW: shxBefore.minWidth, shxMinH: shxBefore.minHeight,
        btnMinW: cardBtnBefore.minWidth, btnMinH: cardBtnBefore.minHeight,
        bTop, hudBottom,
      };
    });
    assert(res.curTransform.includes('translate3d('), 'Mosq cursor must use translate3d');
    assert.strictEqual(res.curLeft, '', 'Mosq cursor must not use style.left');
    assert(res.shR < 90, 'hud-dim #sheet background must be dark twilight OLED, got ' + res.sheetBg);
    assert.strictEqual(res.shxMinW, '44px');
    assert.strictEqual(res.shxMinH, '44px');
    assert.strictEqual(res.btnMinW, '44px');
    assert.strictEqual(res.btnMinH, '44px');
    assert(res.hudBottom >= 62, `HUD bottom (${res.hudBottom}) must clear DI`);
    assert(res.bTop >= Math.max(62, res.hudBottom), `Bubble top (${res.bTop}) must clear HUD (${res.hudBottom})`);
    return res;
  });

  if (SAVE_SHOTS) {
    await check('5. Generate 4 Wave-4 QA contact sheets in /tmp/abibyan_v133_qa/', async () => {
      const mkSheet = async (fname, title, cols, cw, ch, list) => {
        const b64 = await page.evaluate(async ({ title, cols, cw, ch, list }) => {
          const pad = 10, hdr = 28, lbl = 16;
          const rows = Math.ceil(list.length / cols);
          const out = document.createElement('canvas');
          out.width = pad + cols * (cw + pad);
          out.height = hdr + rows * (ch + lbl + pad);
          const x = out.getContext('2d'); x.imageSmoothingEnabled = false;
          x.fillStyle = '#14121a'; x.fillRect(0, 0, out.width, out.height);
          x.fillStyle = '#ffe066'; x.font = 'bold 14px monospace';
          x.fillText(title, 10, 19);
          for (let i = 0; i < list.length; i++) {
            const c = i % cols, r = Math.floor(i / cols);
            const dx = pad + c * (cw + pad), dy = hdr + r * (ch + lbl + pad);
            x.fillStyle = '#24202e'; x.fillRect(dx, dy, cw, ch);
            const img = new Image();
            await new Promise((res) => { img.onload = res; img.src = list[i].url; });
            x.drawImage(img, dx, dy, cw, ch);
            x.fillStyle = '#d8d2e8'; x.font = '11px monospace';
            x.fillText(list[i].label, dx + 2, dy + ch + 12);
          }
          return out.toDataURL('image/png').split(',')[1];
        }, { title, cols, cw, ch, list });
        fs.writeFileSync(path.join(QA_DIR, fname), Buffer.from(b64, 'base64'));
      };

      // Sheet 1: Gags & routines (Shower, Sleep/Wake, Palm Watering, Drinks/Oven)
      const s1 = await page.evaluate(() => {
        const { HOME, GAME } = window.__game;
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        const out = [];
        // Shower 4 frames
        HOME.goTo('bath', true); HOME.shower();
        for (let f = 0; f < 4; f++) {
          for (let s = 0; s < 35; s++) { HOME.update(1 / 60); HOME.render(ctx); }
          out.push({ label: 'shower f' + f, url: cv.toDataURL('image/png') });
        }
        // Sleep/wake tuck 4 frames
        HOME.goTo('zal', true); GAME.S.sleeping = false;
        HOME.update(1 / 60);
        GAME.S.sleeping = true;
        for (let f = 0; f < 4; f++) {
          for (let s = 0; s < 8; s++) { HOME.update(1 / 60); HOME.render(ctx); }
          out.push({ label: 'sleep f' + f, url: cv.toDataURL('image/png') });
        }
        GAME.S.sleeping = false;
        // Palm watering 4 frames
        HOME.goTo('balcony', true); HOME.waterTree();
        for (let f = 0; f < 4; f++) {
          for (let s = 0; s < 14; s++) { HOME.update(1 / 60); HOME.render(ctx); }
          out.push({ label: 'water f' + f, url: cv.toDataURL('image/png') });
        }
        HOME.goTo('zal', true);
        return out;
      });
      await mkSheet('sheet1_gags_routines.png', 'v133 Sheet 1: Shower, Sleep Tuck & Palm Watering (4-frame strips)', 4, 135, 293, s1);

      // Sheet 2: Friends walk/sulky & Party
      const s2 = await page.evaluate(() => {
        const { FART } = window.__game;
        const tiles = [];
        for (let f = 0; f < 4; f++) {
          const sp = FART.sprite('pusya', { pose: 'walk', f });
          const cv = document.createElement('canvas'); cv.width = 120; cv.height = 96;
          const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
          x.fillStyle = '#24202e'; x.fillRect(0, 0, 120, 96);
          x.drawImage(sp.cv, 60 - sp.ox * 2, 84 - sp.oy * 2, sp.cv.width * 2, sp.cv.height * 2);
          tiles.push({ label: 'pusya walk f' + f, url: cv.toDataURL('image/png') });
        }
        for (const id of ['pusya', 'mosq', 'zhuk', 'monty']) {
          const sp = FART.sprite(id, { pose: 'sulky', k: 2 });
          const cv = document.createElement('canvas'); cv.width = 120; cv.height = 96;
          const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
          x.fillStyle = '#24202e'; x.fillRect(0, 0, 120, 96);
          x.drawImage(sp.cv, 60 - sp.ox * 2, 84 - sp.oy * 2, sp.cv.width * 2, sp.cv.height * 2);
          tiles.push({ label: id + ' sulky', url: cv.toDataURL('image/png') });
        }
        return tiles;
      });
      await mkSheet('sheet2_friends_heists_party.png', 'v133 Sheet 2: Pusya Walk + All Friends Sulky', 4, 150, 120, s2);

      // Sheet 3: Contact shadows across all 5 rooms
      const s3 = await page.evaluate(() => {
        const { HOME, GAME } = window.__game;
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        GAME.S.light = true;
        return ['zal', 'kitchen', 'bath', 'hall', 'balcony'].map((rm) => {
          HOME.goTo(rm, true);
          for (let i = 0; i < 6; i++) { HOME.update(1 / 60); HOME.render(ctx); }
          return { label: rm, url: cv.toDataURL('image/png') };
        });
      });
      await mkSheet('sheet3_contact_shadows.png', 'v133 Sheet 3: 5 Rooms Furniture Contact Shadows', 5, 135, 293, s3);

      // Sheet 4: Full 402x874 OLED UI (hud-dim shop + hud-dark shop + hud-dim bubble/roomt)
      await page.evaluate(() => {
        const { HOME, UI } = window.__game;
        HOME.goTo('zal', true);
        const uiEl = document.getElementById('ui');
        uiEl.classList.remove('hud-dark');
        uiEl.classList.add('hud-dim');
        UI.openShop('food');
      });
      await page.waitForTimeout(250);
      const dimShop = (await page.screenshot()).toString('base64');
      await page.evaluate(() => {
        const { UI } = window.__game;
        UI.closeSheet();
        const uiEl = document.getElementById('ui');
        uiEl.classList.remove('hud-dim');
        uiEl.classList.add('hud-dark');
        UI.openShop('home');
      });
      await page.waitForTimeout(250);
      const darkShop = (await page.screenshot()).toString('base64');
      await page.evaluate(() => {
        const { UI } = window.__game;
        UI.closeSheet();
        const uiEl = document.getElementById('ui');
        uiEl.classList.remove('hud-dark');
        uiEl.classList.add('hud-dim');
        UI.showRoomTitle('Зал');
        UI.bubble('Полутёмный OLED UI без белого ореола!', 90, 175, 4000);
      });
      await page.waitForTimeout(150);
      const dimScene = (await page.screenshot()).toString('base64');
      await page.evaluate(() => { window.__game.UI.hideBubble(); });
      await mkSheet('sheet4_oled_ui_402x874.png', 'v133 Sheet 4: hud-dim & hud-dark OLED UI (402x874)', 3, 268, 582, [
        { label: 'hud-dim Shop', url: 'data:image/png;base64,' + dimShop },
        { label: 'hud-dark Shop', url: 'data:image/png;base64,' + darkShop },
        { label: 'hud-dim Bubble + #roomt', url: 'data:image/png;base64,' + dimScene },
      ]);

      return { sheets: 4 };
    });
  }

  await browser.close();
  srv.close();

  assert.strictEqual(errors.length, 0, 'Unexpected runtime/console errors: ' + JSON.stringify(errors));
  console.log(`\nverify_v133_wave4: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
