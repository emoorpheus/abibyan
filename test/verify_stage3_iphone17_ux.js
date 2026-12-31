'use strict';
const pw = require('./lib/pw');
const path = require('path');
const assert = require('assert');

const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
const SHOTS_DIR = SAVE_SHOTS ? pw.shotsDir() : null;

(async () => {
  console.log('=== STAGE 3 VERIFICATION: iPhone 17 Standalone Touch Controls, Readability, R59 Catch & Fullscreen Layout ===');
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();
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

    await page.addInitScript(pw.safeStandaloneScript());
    await page.addInitScript(() => {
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

    await page.clock.setFixedTime(new Date(2026, 5, 15, 12, 0));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME, null, { timeout: 15000 });
    await page.evaluate(() => {
      __game.AUDIO.init();
      while (__game.UI.hasModal()) __game.UI.closeModal();
      if (__game.ROOMS && __game.ROOMS.setClock) __game.ROOMS.setClock(12);
    });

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
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_wardrobe_shoes.png') });
      await page.evaluate(() => __game.UI.closeSheet());
      assert(r.clearanceCss >= 16, 'Abibyan feet/shoes must sit >=16 CSS px above #sheet, got ' + JSON.stringify(r));
      assert(r.headCss >= 120, 'Head + crown must remain well below Dynamic Island (62px), got ' + JSON.stringify(r));
      assert(r.diPx[0] >= 180 && r.diPx[1] >= 170 && r.diPx[2] >= 160, 'Dynamic Island native ceiling must remain clean (no brown bar): ' + JSON.stringify(r.diPx));
      return r;
    });

    await check('2.1 B-04: Catch jump via mid-drag upward swipe, direct tap on Abibyan, and 2nd-finger multi-touch', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('catch', 1);
        const G = MINI.G;
        const ch = document.getElementById('cv').height;
        const Y = ch > 320 ? ch - 66 : 292;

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

    await check('3.1 B-08: Tsypa thorny vine caps render IN FRONT of foreground bushes & sky uses crisp 1:1 dithering', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME, UI } = window.__game;
        // Clear any leftover toasts for clean visual capture
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        GAME.S.st.energy = 100;
        MINI.start('tsypa', 1);
        // Push a low gap right in the foreground bush band (bot = 352 on ch = 391, inside ch-58..ch-10 = 333..381)
        MINI.G.cols.push({ x: 132, cy: 312, gap: 80, passed: false, vy: 0 });
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        MINI.render(ctx);
        // thornCap drawn at (Math.round(132 - 13) - 3 = 116, bot - 4 = 348); red thorn pixel at (116 + 3 = 119, 348 + 1 = 349)
        const thornPx = Array.from(ctx.getImageData(119, 349, 1, 1).data).slice(0, 3);
        const sheetDisp = getComputedStyle(document.getElementById('sheet')).display;
        return { ch: cv.height, thornPx, sheetDisp };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_tsypa.png') });
      await page.evaluate(() => __game.MINI.home());
      assert.strictEqual(r.ch, 391);
      assert.strictEqual(r.sheetDisp, 'none', '#sheet must be hidden immediately in .ingame');
      assert(r.thornPx[0] > 220 && r.thornPx[1] < 110, 'Red thorn pixel at lower vine cap must be visible in front of bushes, got ' + JSON.stringify(r.thornPx));
      return r;
    });

    await check('4.1 B-16: Space tall-screen background extends cleanly to ch=391, and Bongo/Gym center vertically on iPhone 17', async () => {
      const spaceCheck = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('space', 1);
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        for (let i = 0; i < 30; i++) MINI.update(1 / 60);
        MINI.render(ctx);
        let nonBlackPixels = 0;
        for (let x = 16; x < 164; x += 4) {
          const p = ctx.getImageData(x, 355, 1, 1).data;
          if (p[3] > 0 && (p[0] + p[1] + p[2]) > 20) nonBlackPixels++;
        }
        return { nonBlackPixels };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_space.png') });

      // Bongo on iPhone 17 (ch = 391): advance until phase === 'input', then tap lowered drum at y = 310
      const bongoCheck = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        MINI.home();
        GAME.S.st.energy = 100;
        MINI.start('bongo', 1);
        const prog0 = MINI.st.prog;
        let reacted = false, frames = 0;
        for (let i = 0; i < 600; i++) {
          MINI.update(1 / 60);
          frames = i + 1;
          if (i >= 60 && i % 10 === 0) {
            MINI.down(27, 310);
            if (MINI.st.prog > prog0 || MINI.st.hearts < 3) { reacted = true; break; }
          }
        }
        MINI.render(document.getElementById('cv').getContext('2d'));
        return { reacted, frames };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_bongo.png') });

      // Gym on iPhone 17 (ch = 391): render below y=320 and verify down() interaction
      const gymCheck = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        MINI.home();
        GAME.S.st.energy = 100;
        MINI.start('gym', 1);
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        for (let i = 0; i < 10; i++) MINI.update(1 / 60);
        MINI.render(ctx);
        let nonBlackPixels = 0;
        for (let x = 16; x < 164; x += 4) {
          const p = ctx.getImageData(x, 355, 1, 1).data;
          if (p[3] > 0 && (p[0] + p[1] + p[2]) > 20) nonBlackPixels++;
        }
        const st0 = MINI.G.st();
        MINI.down(90, 320);
        const st1 = MINI.G.st();
        return {
          nonBlackPixels,
          phase0: st0.phase,
          phase1: st1.phase,
          reacted: st1.reps > st0.reps || st1.phase !== st0.phase,
        };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(SHOTS_DIR, 'stage3_iphone17_gym.png') });
      await page.evaluate(() => __game.MINI.home());

      assert(spaceCheck.nonBlackPixels > 10, 'Space background below y=320 must be rendered, got ' + JSON.stringify(spaceCheck));
      assert.strictEqual(bongoCheck.reacted, true, 'Tapping lowered Bongo drums at y=310 on iPhone 17 must register');
      assert(gymCheck.nonBlackPixels > 10, 'Gym background below y=320 must be rendered, got ' + JSON.stringify(gymCheck));
      assert.strictEqual(gymCheck.reacted, true, 'Gym down() must advance reps or transition phase, got ' + JSON.stringify(gymCheck));
      return { spaceCheck, bongoCheck, gymCheck };
    });

    await check('4.2 R59: Catch edge reach, edge banana catches & loupe/selection defense', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('catch', 1);
        const G = MINI.G;

        // Left edge reach (touch at x = 0)
        G.down(0, 250);
        for (let i = 0; i < 60; i++) G.update(1 / 60);
        G.up();
        const leftX = G.m.x;

        // Right edge reach (touch at x = 180)
        G.down(180, 250);
        for (let i = 0; i < 90; i++) G.update(1 / 60);
        G.up();
        const rightX = G.m.x;

        // Edge banana catches at x = 2, 8, 172, 178 (check identity so random spawn on same tick cannot flake)
        const cy = (G.zone()[0] + G.zone()[1]) / 2;
        const tryCatch = (mx, bx) => {
          G.m.x = mx; G.m.vx = 0;
          G.items.length = 0;
          const it = { type: 'banana', x: bx, y: cy, vy: 80, ph: 0 };
          G.items.push(it);
          G.update(1 / 60);
          return !G.items.includes(it);
        };
        const caughtFarLeft = tryCatch(6, 2);
        const caughtEdgeLeft = tryCatch(6, 8);
        const caughtFarRight = tryCatch(174, 178);
        const caughtEdgeRight = tryCatch(174, 172);

        // Loupe & selectionchange defense
        const ghudPill = document.querySelector('#ghud .pill');
        const ghudPause = document.querySelector('#g-pause');
        const pillPE = getComputedStyle(ghudPill).pointerEvents;
        const pausePE = getComputedStyle(ghudPause).pointerEvents;
        const range = document.createRange();
        range.selectNodeContents(ghudPill);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
        const selectionCleared = sel.rangeCount === 0 || sel.toString() === '';

        MINI.home();
        return {
          leftX: +leftX.toFixed(2),
          rightX: +rightX.toFixed(2),
          caughtFarLeft,
          caughtEdgeLeft,
          caughtFarRight,
          caughtEdgeRight,
          pillPE,
          pausePE,
          selectionCleared,
        };
      });
      assert(r.leftX <= 7, `Catch monkey must reach left edge (<= 7), got ${r.leftX}`);
      assert(r.rightX >= 173, `Catch monkey must reach right edge (>= 173), got ${r.rightX}`);
      assert.strictEqual(r.caughtFarLeft, true, 'Far left banana (x=2) must be caught');
      assert.strictEqual(r.caughtEdgeLeft, true, 'Edge banana (x=8) must be caught');
      assert.strictEqual(r.caughtFarRight, true, 'Far right banana (x=178) must be caught');
      assert.strictEqual(r.caughtEdgeRight, true, 'Edge banana (x=172) must be caught');
      assert.strictEqual(r.pillPE, 'none', '#ghud .pill pointer-events must be none');
      assert.strictEqual(r.pausePE, 'auto', '#g-pause pointer-events must be auto');
      assert.strictEqual(r.selectionCleared, true, 'selectionchange must immediately clear selection');
      return r;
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
