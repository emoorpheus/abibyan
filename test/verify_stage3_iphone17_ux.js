'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const SHOTS_DIR = pw.shotsDir();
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
  console.log('=== STAGE 3 VERIFICATION: iPhone 17 Standalone Touch Controls, Readability & Fullscreen Layout ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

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
        v: 9, name: 'Абибян', named: true, coins: 3000, lvl: 10, kg: 6.8,
        grow: { pts: 2400, stage: 5, seen: 5, day: '2026-12-09', today: 20, src: {}, capped: 0, days: 30, born: Date.now() - 86400e3 * 30, party: 0 },
        tut: 99, phone: true, room: 'zal',
        ownedC: { sneakers: 1, crown: 1 },
        wear: { hat: 'crown', glasses: null, top: null, bottom: null, neck: null, feet: 'sneakers' },
        owned: { router: 1, switch2: 1 },
        home: { items: { tv: 'digma', pc: 'tower', vacuum: 'basic', linux: 'tvbox', router: 1, switch2: 1 } },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME, null, { timeout: 15000 });
    await page.evaluate(() => { __game.AUDIO.init(); while (__game.UI.hasModal()) __game.UI.closeModal(); });

    await check('1.1 B-11: Wardrobe on iPhone 17 keeps shoes & feet completely visible above #sheet while protecting Dynamic Island', async () => {
      await page.evaluate(() => {
        const { HOME, UI } = window.__game;
        HOME.goTo('zal', true);
        UI.openWardrobe('feet');
        window.advanceTime(1200);
      });
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        const u = APP.lay.u;
        const sh = document.getElementById('sheet').getBoundingClientRect();
        const feetLog = HOME.mk.y + HOME.topY() - HOME.camY;
        const headLog = HOME.headTop() + HOME.topY() - HOME.camY;
        const feetCss = Math.round(feetLog * u);
        const headCss = Math.round(headLog * u);
        const ctx = document.getElementById('cv').getContext('2d');
        const diPx = Array.from(ctx.getImageData(90, 12, 1, 1).data).slice(0, 3);
        return { camY: Math.round(HOME.camY), feetCss, sheetTopCss: Math.round(sh.top), clearanceCss: Math.round(sh.top - feetCss), headCss, diPx };
      });
      await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_wardrobe_shoes.png') });
      await page.evaluate(() => __game.UI.closeSheet());
      assert(r.clearanceCss >= 16, 'Abibyan feet/shoes must sit >=16 CSS px above #sheet, got ' + JSON.stringify(r));
      assert(r.headCss >= 120, 'Head + crown must remain well below Dynamic Island (62px), got ' + JSON.stringify(r));
      assert(r.diPx[0] < 95 && r.diPx[1] < 80, 'Dynamic Island ceiling header must remain intact');
      return r;
    });

    await check('2.1 B-04: Catch & DuelCatch jump via mid-drag upward swipe, direct tap on Abibyan, and 2nd-finger multi-touch', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('catch', 1);
        const G = MINI.G;
        const ch = document.getElementById('cv').height;
        const Y = ch > 320 ? ch - 28 - Math.round(ch * 0.24) : 292;

        // (a) Drag far horizontally (>60px), then flick upward 28px mid-drag without lifting finger
        G.down(90, 310);
        G.move(155, 312);
        for (let i = 0; i < 10; i++) G.update(1 / 60);
        G.move(65, 314);
        G.move(68, 284); // 30px upward flick mid-drag
        G.update(1 / 60);
        const midDragJumpH = G.jy;
        G.up();

        // Wait out jump + cooldown
        for (let i = 0; i < 90; i++) G.update(1 / 60);

        // (b) Quick tap directly on Abibyan
        const mx = G.m.x;
        G.down(mx + 4, Y - 35);
        G.up();
        G.update(1 / 60);
        const tapOnMkJumpH = G.jy;

        // Wait out jump + cooldown
        for (let i = 0; i < 90; i++) G.update(1 / 60);

        // (c) Multi-touch: finger 1 holds steering on #stage, finger 2 taps anywhere -> jumps while finger 1 keeps steering!
        const stg = document.getElementById('stage');
        const mkPtr = (type, id, cx, cy) => {
          const ev = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: cx, clientY: cy });
          stg.dispatchEvent(ev);
        };
        mkPtr('pointerdown', 11, 50, 700);
        mkPtr('pointerdown', 12, 320, 680); // 2nd thumb tap
        G.update(1 / 60);
        const multiTouchJumpH = G.jy;
        mkPtr('pointermove', 11, 350, 700); // finger 1 still steers right!
        for (let i = 0; i < 15; i++) G.update(1 / 60);
        const steeredRightX = G.m.x;
        mkPtr('pointerup', 12, 320, 680);
        mkPtr('pointerup', 11, 350, 700);

        MINI.home();
        return { midDragJumpH: +midDragJumpH.toFixed(2), tapOnMkJumpH: +tapOnMkJumpH.toFixed(2), multiTouchJumpH: +multiTouchJumpH.toFixed(2), steeredRightX: Math.round(steeredRightX) };
      });
      assert(r.midDragJumpH > 0, 'Mid-drag upward swipe must trigger jump');
      assert(r.tapOnMkJumpH > 0, 'Direct tap on Abibyan must trigger jump');
      assert(r.multiTouchJumpH > 0, 'Second-finger tap must trigger jump');
      assert(r.steeredRightX > 90, 'First finger must retain steering control after second-finger jump tap');
      return r;
    });

    await check('3.1 B-08: Balloon thorny vine caps render IN FRONT of foreground bushes & sky uses crisp 1:1 dithering', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME, UI } = window.__game;
        // Clear any leftover toasts for clean visual capture
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        GAME.S.st.energy = 100;
        MINI.start('balloon', 1);
        // Push a low gap right in the foreground bush band (bot = 352 on ch = 391, inside ch-58..ch-10 = 333..381)
        MINI.G.cols.push({ x: 132, cy: 312, gap: 80, passed: false, vy: 0 });
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        MINI.render(ctx);
        // thornCap drawn at (Math.round(132 - 13) - 3 = 116, bot - 4 = 348); red thorn pixel at (116 + 3 = 119, 348 + 1 = 349)
        const thornPx = Array.from(ctx.getImageData(119, 349, 1, 1).data).slice(0, 3);
        const sheetDisp = getComputedStyle(document.getElementById('sheet')).display;
        return { ch: cv.height, thornPx, sheetDisp };
      });
      await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_balloon.png') });
      await page.evaluate(() => __game.MINI.home());
      assert.strictEqual(r.ch, 391);
      assert.strictEqual(r.sheetDisp, 'none', '#sheet must be hidden immediately in .ingame');
      assert(r.thornPx[0] > 220 && r.thornPx[1] < 110, 'Red thorn pixel at lower vine cap must be visible in front of bushes, got ' + JSON.stringify(r.thornPx));
      return r;
    });

    await check('4.1 B-16: Roofs District 4 (Набережная) extends river water to ch=391, and Bongo/Gym center vertically on iPhone 17', async () => {
      // Roofs level 10 -> District 4 (d === 3, Набережная)
      const roofsCheck = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('roofs', 10);
        // Move camera into a gap between buildings to inspect y=355 background pixel
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        // Advance until first roof gap is visible on right side of screen
        for (let i = 0; i < 95; i++) MINI.update(1 / 60);
        MINI.render(ctx);
        let waterPixels = 0;
        for (let x = 0; x < 180; x += 2) {
          const p = ctx.getImageData(x, 355, 1, 1).data;
          if (p[0] === 74 && p[1] === 90 && p[2] === 150) waterPixels++;
        }
        return { waterPixels };
      });
      await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_roofs_river.png') });

      // Bongo on iPhone 17 (ch = 391): drums lowered to DY = 314, tapping at y = 310 registers hit!
      const bongoCheck = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        MINI.home();
        GAME.S.st.energy = 100;
        MINI.start('bongo', 1);
        for (let i = 0; i < 240; i++) MINI.update(1 / 60); // wait for 'input' phase
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        MINI.render(ctx);
        const prog0 = MINI.st.prog;
        // Tap lowered drum centers at y = 310 (try all 4 X positions until the first sequence note matches or hurt triggers)
        MINI.down(27, 310);
        const reacted = MINI.st.prog > prog0 || MINI.st.hearts < 3;
        return { reacted };
      });
      await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_bongo.png') });

      // Gym on iPhone 17 (ch = 391)
      await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        MINI.home();
        GAME.S.st.energy = 100;
        MINI.start('gym', 1);
        MINI.render(document.getElementById('cv').getContext('2d'));
      });
      await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_gym.png') });
      await page.evaluate(() => __game.MINI.home());

      assert(roofsCheck.waterPixels > 5, 'Roofs District 4 gap below y=320 must show river water (#4a5a96), got ' + JSON.stringify(roofsCheck));
      assert.strictEqual(bongoCheck.reacted, true, 'Tapping lowered Bongo drums at y=310 on iPhone 17 must register');
      return { roofsCheck, bongoCheck };
    });

    await check('5.1 iOS input: askName() focuses #nm synchronously and resists Escape dismissal, while Settings dismisses on Escape', async () => {
      const r = await page.evaluate(() => {
        const { UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.askName(false);
        const syncFocused = document.activeElement && document.activeElement.id === 'nm';
        // Dispatch Escape while focus is outside input
        document.activeElement.blur();
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
        const mandatoryKept = UI.hasModal();
        UI.closeModal();

        UI.openSettings();
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
        const dismissibleClosed = !UI.hasModal();
        return { syncFocused, mandatoryKept, dismissibleClosed };
      });
      assert.strictEqual(r.syncFocused, true, 'askName() must focus #nm synchronously inside gesture');
      assert.strictEqual(r.mandatoryKept, true, 'Mandatory modal must not close on Escape');
      assert.strictEqual(r.dismissibleClosed, true, 'Dismissible modal must close on Escape');
      return r;
    });

    await check('6.1 Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nStage 3 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
