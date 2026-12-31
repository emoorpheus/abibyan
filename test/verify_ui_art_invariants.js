'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pw = require('./lib/pw');

const ROOT = path.join(__dirname, '..');

(async () => {
  console.log('=== UI / ART / PHYSICS INVARIANTS (WEBKIT, site/test.html) ===');
  let passed = 0, failed = 0;
  const errors = [];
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

  // 1. Static CSS & source invariants (absorbed from v113, v114, v133)
  await check('1. Static CSS & pixel-art source invariants', async () => {
    const srcDir = path.join(ROOT, 'src');
    const cssTxt = fs.readFileSync(path.join(srcDir, 'style.css'), 'utf8');
    assert(!/\d(dvh|svh|lvh)\b/.test(cssTxt), 'No dvh/svh/lvh allowed in style.css');
    assert(!cssTxt.includes(':focus-visible'), 'No :focus-visible allowed in style.css');
    for (const f of ['ui.js', 'tut.js']) {
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      assert(!/void\s+[^;]*offset(Width|Height)/.test(txt), `No forced synchronous offsetWidth/Height reflow in ${f}`);
    }
    const bath = fs.readFileSync(path.join(srcDir, 'bath.js'), 'utf8');
    const bal = fs.readFileSync(path.join(srcDir, 'balcony.js'), 'utf8');
    assert(bath.includes("bGlass', '#333e4c', 0"), 'bath.js bGlass must use tex: 0');
    assert(bal.includes("bChMesh', '#2a2a32', 0"), 'balcony.js bChMesh must use tex: 0');
    const games = fs.readFileSync(path.join(srcDir, 'games/core.js'), 'utf8');
    const rayFn = games.slice(games.indexOf('function drawSunRays'), games.indexOf('const tile ='));
    assert(!rayFn.includes('moveTo(') && !rayFn.includes('lineTo('), 'drawSunRays must not draw diagonal moveTo/lineTo beams');
    const rooms = fs.readFileSync(path.join(srcDir, 'rooms.js'), 'utf8');
    assert(rooms.includes('function sparkle(') && rooms.includes('sparkle'), 'rooms.js must export sparkle()');
    const friends = fs.readFileSync(path.join(srcDir, 'friends_core.js'), 'utf8');
    assert(friends.includes('Math.floor(t * 2.8 + f.x * 0.1) & 3'), 'friends_core.js must use 4-phase idle cycles (& 3)');
    return { cssClean: true, tex0: true, raysClean: true, sparkle: true, phases4: true };
  });

  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();
  try {
    const ctx = await pw.newMobileContext(browser, { deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });
    await page.addInitScript(pw.safeStandaloneScript());

    await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
    await page.waitForFunction(
      () => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.GAME && window.__game.UI && window.__game.MINI && window.__game.FRIENDS && window.__game.GAGS && window.__game.DATA && window.__game.APP,
      null,
      { timeout: 20000 }
    );
    await page.evaluate(() => {
      const { UI, ROUTINE, ROOMS, GAME, APP } = window.__game;
      if (ROUTINE) ROUTINE.off = true;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      GAME.S.st = { food: 90, fun: 90, energy: 95, clean: 92 };
      GAME.S.sleeping = false;
      GAME.S.light = true;
      if (GAME.S.home) GAME.S.home.zalSpots = true;
      ROOMS.setClock(13.0);
      APP.advance(100);
    });

    // 2. UI invariants (absorbed from v113, v133)
    await check('2. UI: bubble clamps, composite transform bars, hud-dim OLED #sheet, Mosq .hi-cur translate3d', async () => {
      const res = await page.evaluate(() => {
        const { UI, HOME } = window.__game;
        HOME.goTo('zal', true);
        const vw = window.innerWidth;

        // Horizontal speech bubble left/right viewport clamp
        const checkAt = (txt, x) => {
          UI.bubble(txt, x, 190, 4000);
          const b = document.querySelector('#fx .bubble');
          const r = b.getBoundingClientRect();
          return { left: Math.round(r.left), right: Math.round(r.right), vw };
        };
        const rightRes = checkAt('Жу... Только тихо-тихо, ни звука!', 172);
        const leftRes = checkAt('Жу... Только тихо-тихо, ни звука!', 10);
        UI.hideBubble();

        // Vertical bubble clamp below #hud >= 62
        UI.bubble('Тест облачка высоко вверх!', 90, 5, 2500);
        const bEl = document.querySelector('.bubble:not(.fb)');
        const bTop = bEl ? Math.round(bEl.getBoundingClientRect().top) : 0;
        const hudBottom = Math.round(document.getElementById('hud').getBoundingClientRect().bottom);
        UI.hideBubble();

        // Composite-only progress bars
        const xp = getComputedStyle(document.querySelector('#h-xp i'));
        const st = getComputedStyle(document.querySelector('#s-food .f'));
        const xpInline = document.getElementById('h-xp').firstChild.style.transform;
        const stInline = document.getElementById('s-food').firstChild.style.transform;

        // hud-dim OLED #sheet background (R < 90)
        const uiEl = document.getElementById('ui');
        const prevDark = uiEl.classList.contains('hud-dark');
        const prevDim = uiEl.classList.contains('hud-dim');
        uiEl.classList.remove('hud-dark');
        uiEl.classList.add('hud-dim');
        UI.openShop('food');
        const sheetBg = getComputedStyle(document.getElementById('sheet')).backgroundColor;
        const shxBefore = getComputedStyle(document.getElementById('sh-x'), '::before');
        const cardBtnBefore = getComputedStyle(document.querySelector('#sheet .card .btn'), '::before');
        UI.closeSheet();
        uiEl.classList.toggle('hud-dim', prevDim);
        uiEl.classList.toggle('hud-dark', prevDark);
        const shR = Number((sheetBg.match(/\d+/g) || [255])[0]);

        // Mosq heist .hi-cur translate3d
        UI.setHeistHud({
          target: 'mosq', title: 'Тест', lvl: 1, timeLeft: 9,
          status: 'Ок', statusCls: 'ok', prog: 0.4, mode: 'aim',
          zone: [0.3, 0.5], cursor: 0.42, triesLeft: 3, btnText: 'Тяни', btnCls: 'g',
        });
        const cur = document.querySelector('.hi-cur');
        const curTransform = cur ? cur.style.transform : '';
        const curLeft = cur ? cur.style.left : '';
        UI.setHeistHud(null);

        return {
          rightRes, leftRes, bTop, hudBottom,
          xpProp: xp.transitionProperty, stProp: st.transitionProperty, xpInline, stInline,
          sheetBg, shR, shxMinW: shxBefore.minWidth, shxMinH: shxBefore.minHeight,
          btnMinW: cardBtnBefore.minWidth, btnMinH: cardBtnBefore.minHeight,
          curTransform, curLeft,
        };
      });

      assert(res.rightRes.right <= res.rightRes.vw - 1, 'Right-edge bubble overflowed: ' + JSON.stringify(res.rightRes));
      assert(res.leftRes.left >= 1, 'Left-edge bubble overflowed: ' + JSON.stringify(res.leftRes));
      assert(res.hudBottom >= 62, `HUD bottom (${res.hudBottom}) must clear DI`);
      assert(res.bTop >= Math.max(62, res.hudBottom), `Bubble top (${res.bTop}) must clear HUD (${res.hudBottom})`);
      assert(res.xpProp.includes('transform'), 'XP bar transition must use transform, got ' + res.xpProp);
      assert(res.stProp.includes('transform'), 'Stat bar transition must use transform, got ' + res.stProp);
      assert(res.xpInline.startsWith('scaleX('), 'XP bar must set scaleX, got ' + res.xpInline);
      assert(res.stInline.startsWith('scaleY('), 'Stat bar must set scaleY, got ' + res.stInline);
      assert(res.shR < 90, 'hud-dim #sheet background must be dark OLED (R < 90), got ' + res.sheetBg);
      assert.strictEqual(res.shxMinW, '44px');
      assert.strictEqual(res.shxMinH, '44px');
      assert.strictEqual(res.btnMinW, '44px');
      assert.strictEqual(res.btnMinH, '44px');
      assert(res.curTransform.includes('translate3d('), 'Mosq cursor must use translate3d');
      assert.strictEqual(res.curLeft, '', 'Mosq cursor must not use style.left');
      return { bTop: res.bTop, hudBottom: res.hudBottom, shR: res.shR, curTransform: res.curTransform };
    });

    // 3. Art / Render invariants (absorbed from v114, v133)
    await check('3. Art/Render: Zal smooth wall, Gym mirror, #gtip/#gmsg, HOME.slide(), 0 fractional scale, 0 getImageData in rAF, laundry lively()', async () => {
      // Zal smooth left wall
      const wallRes = await page.evaluate(() => {
        const { GAME, HOME, APP } = window.__game;
        const prevSpots = GAME.S.home.zalSpots;
        GAME.S.home.zalSpots = false;
        HOME.goTo('zal', true);
        APP.advance(80);
        const c = document.getElementById('cv').getContext('2d');
        const d = c.getImageData(38, 55, 18, 40).data;
        let maxColDiff = 0;
        for (let x = 0; x < 17; x++) {
          let r0 = 0, r1 = 0;
          for (let y = 0; y < 40; y++) {
            r0 += d[(y * 18 + x) * 4];
            r1 += d[(y * 18 + x + 1) * 4];
          }
          maxColDiff = Math.max(maxColDiff, Math.abs(r0 - r1) / 40);
        }
        GAME.S.home.zalSpots = prevSpots;
        return { maxColDiff: +maxColDiff.toFixed(2) };
      });
      assert(wallRes.maxColDiff < 3.5, 'Zal left wall should be smooth without stripes, got ' + wallRes.maxColDiff);

      // Gym live mirror reflection Lv1 vs Lv10 (> 80 changed)
      const gymDiff = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 95;
        MINI.start('gym', 1);
        for (let i = 0; i < 6; i++) APP.advance(30);
        const c = document.getElementById('cv').getContext('2d');
        const snap = () => c.getImageData(48, 92, 84, 70).data;
        const a = snap();
        MINI.start('gym', 10);
        for (let i = 0; i < 6; i++) APP.advance(30);
        MINI.down(90, 200);
        for (let i = 0; i < 10; i++) APP.advance(30);
        const b = snap();
        let changed = 0;
        for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++;
        MINI.home();
        return changed;
      });
      assert(gymDiff > 80, 'Gym mirror reflection pixels must update between Lv 1 and Lv 10, got ' + gymDiff);

      // #gtip upper sky band (super/tsypa) & #gmsg .gm-in below Stack crane
      const mgHud = await page.evaluate(() => {
        const { MINI, UI, GAME } = window.__game;
        GAME.S.st.energy = 95;
        const tips = {};
        for (const id of ['super', 'tsypa']) {
          MINI.start(id, 1);
          for (let i = 0; i < 4; i++) MINI.update(1 / 60);
          const el = document.getElementById('gtip');
          if (el) tips[id] = Math.round(el.getBoundingClientRect().bottom);
          MINI.home();
        }
        MINI.start('stack', 1);
        for (let i = 0; i < 4; i++) MINI.update(1 / 60);
        UI.gmsg('Уровень 2!', '+3 монеты');
        const el = document.querySelector('#gmsg .gm-in');
        const msg = el ? { bg: getComputedStyle(el).backgroundColor, top: Math.round(el.getBoundingClientRect().top) } : null;
        MINI.home();
        return { tips, msg };
      });
      for (const [id, bot] of Object.entries(mgHud.tips)) {
        assert(bot < 280, `${id} #gtip must stay in upper sky band (bottom=${bot})`);
      }
      assert(mgHud.msg && mgHud.msg.bg.includes('rgba(46, 28, 38'), '#gmsg .gm-in must have high-contrast backing plate');
      assert(mgHud.msg.top > 220, '#gmsg must sit below Stack crane beam, got ' + mgHud.msg.top);

      // HOME.slide() mid-transition, 0 fractional ctx.scale, 0 getImageData across 20 rAF, laundry lively()
      const rt = await page.evaluate(async () => {
        const { HOME, GAME, APP, DUCKS } = window.__game;
        if (DUCKS && DUCKS._place) DUCKS._place('hall', 90, 1);
        if (APP.scene !== 'home') APP.setScene('home');
        HOME.goTo('zal', true);
        HOME.go(1);
        HOME.update(0.12);
        const slideState = HOME.slide();
        HOME.goTo('zal', true);
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        GAME.S.sleeping = false;
        for (let i = 0; i < 20; i++) { HOME.update(1 / 60); HOME.render(ctx); }
        const origScale = CanvasRenderingContext2D.prototype.scale;
        const badScales = [];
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
        return { slideState, badScaleCount: badScales.length, getCalls, bathLively, hallLively };
      });
      assert(rt.slideState && rt.slideState.e > 0 && rt.slideState.e < 1, 'HOME.slide() must report active mid-transition state');
      assert.strictEqual(rt.badScaleCount, 0, 'Idle/sleep must use 0 fractional ctx.scale on main canvas');
      assert.strictEqual(rt.getCalls, 0, 'Expected 0 getImageData calls across 20 rAF frames, got ' + rt.getCalls);
      assert(rt.bathLively && rt.hallLively, 'Real-time laundry must keep HOME.lively() true in bath & hall');
      return { maxColDiff: wallRes.maxColDiff, gymDiff, badScaleCount: rt.badScaleCount, getCalls: rt.getCalls };
    });

    // 4. Home Physics & Dialogue (absorbed from v121)
    await check('4. Physics & Dialogue: Hall rack lift, Balcony planter collision, dialogue pools & 4 non-repeating chats', async () => {
      const rack = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, APP, GAME, DUCKS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        if (DUCKS && DUCKS._place) DUCKS._place('balcony', 90, 1);
        GAME.S.laundry = { st: 'none', bag: [] };
        HOME.goTo('hall', true);
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        const rk = sp.rackFolded || sp.rack;
        const h1 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h1 && h1.fn) h1.fn();
        APP.advance(80);
        const h2 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h2 && h2.fn) h2.fn();
        for (let i = 0; i < 8; i++) APP.advance(80);
        const fallBefore = GAGS.view().rack.fall;
        const ok = HOME.rackLift();
        for (let i = 0; i < 20 && HOME.trip && HOME.trip.ph === 'go'; i++) APP.advance(80);
        const grabPos = { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y), ph: HOME.trip && HOME.trip.ph };
        for (let i = 0; i < 14; i++) APP.advance(80);
        const midX = Math.round(HOME.mk.x);
        for (let i = 0; i < 40 && HOME.trip; i++) APP.advance(80);
        return { fallBefore, ok, grabPos, midX, fallAfter: GAGS.view().rack.fall };
      });
      assert(rack.fallBefore > 0.5, 'Rack must be fallen before lift');
      assert.strictEqual(rack.ok, true);
      assert(rack.grabPos.x <= 88 && rack.grabPos.y <= 242, 'Abibyan must stand at fallen rack (<=88,<=242), got ' + JSON.stringify(rack.grabPos));
      assert(rack.midX <= 78, 'Abibyan must step leftward while lifting rack, got ' + rack.midX);
      assert.strictEqual(rack.fallAfter, 0, 'Rack must return upright (fall === 0)');

      const col = await page.evaluate(() => {
        const { HOME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        HOME.goTo('balcony', true);
        APP.advance(100);
        let violations = 0;
        const sampleWalk = (tx, ty) => {
          HOME.walkTo(tx, ty);
          for (let i = 0; i < 45; i++) {
            APP.advance(80);
            if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
          }
        };
        sampleWalk(46, 250);
        sampleWalk(148, 286);
        sampleWalk(32, 272);
        HOME.walkTo(40, 290);
        for (let i = 0; i < 30; i++) APP.advance(80);
        HOME.toPc();
        for (let i = 0; i < 90; i++) {
          APP.advance(80);
          if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
        }
        UI.closeSheet();
        for (let i = 0; i < 90; i++) {
          APP.advance(80);
          if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
        }
        HOME.walkTo(46, 288);
        for (let i = 0; i < 90; i++) APP.advance(80);
        return { violations, y: Math.round(HOME.mk.y) };
      });
      assert.strictEqual(col.violations, 0, 'Monkey must never enter balcony planter box (x < 94 && y < 282)');
      assert(col.y >= 284, 'Monkey standing in front of planter box must clamp >= 284, got ' + col.y);

      const dlg = await page.evaluate(() => {
        const { DATA, FRIENDS, HOME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        const chatCounts = Object.fromEntries(DATA.FIDS.map((id) => [id, DATA.FRIENDS[id].chat.length]));
        const visitCounts = Object.fromEntries(DATA.FIDS.map((id) => [id, (DATA.FRIENDS[id].visits || []).length]));
        const pairCounts = Object.entries(DATA.FCHAT).filter(([k]) => k.includes('>')).map(([k, v]) => [k, v.length]);
        const partyCount = DATA.FCHAT.party.length;
        FRIENDS._reset();
        HOME.goTo('kitchen', true);
        const seenIdx = [];
        for (let i = 0; i < 4; i++) {
          FRIENDS.chat('pusya');
          seenIdx.push(FRIENDS._F.pusya.lastChat);
          for (let s = 0; s < 5 && FRIENDS.busy(); s++) { FRIENDS.tapScene(); APP.advance(300); }
        }
        return { chatCounts, visitCounts, minPair: Math.min(...pairCounts.map((x) => x[1])), partyCount, uniqChats: new Set(seenIdx).size };
      });
      for (const id of Object.keys(dlg.chatCounts)) assert(dlg.chatCounts[id] >= 30, `${id} chat count >= 30`);
      for (const id of Object.keys(dlg.visitCounts)) assert(dlg.visitCounts[id] >= 8, `${id} visits count >= 8`);
      assert(dlg.minPair >= 8, 'Every FCHAT pair must have >= 8 dialogues');
      assert(dlg.partyCount >= 20, 'FCHAT.party must have >= 20 dialogues');
      assert.strictEqual(dlg.uniqChats, 4, 'Shuffle bag must not repeat across 4 consecutive chats');
      return { rackMidX: rack.midX, colViolations: col.violations, uniqChats: dlg.uniqChats };
    });

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nverify_ui_art_invariants: ${passed} passed, ${failed} failed`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
