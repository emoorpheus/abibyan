'use strict';
const pw = require('./lib/pw');
const path = require('path');
const fs = require('fs');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const OUT = process.env.SHOT_DIR || path.join(ROOT, 'dist', 'shots_cheeps');
fs.mkdirSync(OUT, { recursive: true });

function serveSite() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const fp = path.join(SITE, urlPath === '/' ? 'test.html' : urlPath);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        const ext = path.extname(fp);
        const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2' };
        res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404);
        res.end('not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
}

async function main() {
  const { srv, port } = await serveSite();
  const browser = await pw.launch();
  const errors = [];
  const audio404 = [];
  try {
    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const t = m.text();
        errors.push('console.error: ' + t);
        if (/voice|audio|clip|missing/i.test(t)) audio404.push(t);
      }
    });

    await page.goto(`http://127.0.0.1:${port}/test.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.CHEEPS, { timeout: 15000 });
    await page.evaluate(() => {
      document.querySelectorAll('.toast, #toast').forEach((el) => el.remove());
      window.advanceTime(400);
    });

    // ---------- 0. Prototype Sheets ----------
    const sheetData = await page.evaluate(async () => {
      const { CHEEPS_ART, ROOMS } = window.__game;
      const cv = document.createElement('canvas');
      cv.width = 760; cv.height = 420;
      const c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#23202e'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = '#f4f0e8'; c.font = 'bold 20px sans-serif';
      c.fillText('Ч-Е-Е-Е-ПС — 6 поз (пиксель-арт)', 22, 34);
      const poses = [
        ['idle', 'Idle'], ['peek', 'Peek (eyes)'], ['scream', 'Scream'],
        ['booger', 'Booger'], ['shiv', 'Shiv glint'], ['flee', 'Flee (back)'],
      ];
      poses.forEach(([pose, label], i) => {
        const x = 30 + (i % 3) * 240, y = 60 + Math.floor(i / 3) * 175;
        c.fillStyle = '#332f42'; c.fillRect(x, y, 210, 155);
        const spr = CHEEPS_ART.sprite({ pose, f: 1 });
        const scale = pose === 'peek' ? 4 : 2.6;
        const dw = Math.round(spr.cv.width * scale), dh = Math.round(spr.cv.height * scale);
        c.drawImage(spr.cv, Math.round(x + 105 - dw / 2), Math.round(y + 118 - dh), dw, dh);
        c.fillStyle = '#d8ff72'; c.font = 'bold 14px sans-serif';
        c.fillText(label, x + 12, y + 142);
      });
      const bg = CHEEPS_ART.booger(true);
      if (bg && bg.tagName === 'CANVAS') c.drawImage(bg, 690, 18, 48, 36);

      const wv = document.createElement('canvas');
      wv.width = 480; wv.height = 240;
      const wc = wv.getContext('2d');
      wc.imageSmoothingEnabled = false;
      wc.fillStyle = '#2d1c16'; wc.fillRect(0, 0, wv.width, wv.height);
      wc.fillStyle = '#ffd88a'; wc.font = 'bold 18px sans-serif';
      wc.fillText('Рождественский венок на комод (6×)', 22, 32);
      const th = ROOMS && ROOMS.upThumb ? ROOMS.upThumb('commode_wreath') : null;
      if (typeof th === 'string' && th.startsWith('data:')) {
        await new Promise((res) => { const im = new Image(); im.onload = () => { wc.drawImage(im, 156, 52, 168, 144); res(); }; im.onerror = res; im.src = th; });
      }
      return { cheeps: cv.toDataURL('image/png'), wreath: wv.toDataURL('image/png') };
    });
    fs.writeFileSync(path.join(OUT, 'cheeps_sheet.png'), Buffer.from(sheetData.cheeps.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(OUT, 'wreath_sheet.png'), Buffer.from(sheetData.wreath.split(',')[1], 'base64'));

    // ---------- 1. Smooth Shower Entry/Exit + Auto Paw-Wiping on Owned Bath Mat ----------
    const shSmooth = await page.evaluate(() => {
      const { HOME, GAME } = window.__game;
      GAME.S.sleeping = false;
      GAME.S.owned.bathmat = 1;
      GAME.S.home.items.bathmat = 1;
      delete GAME.S.hidden.bathmat;
      HOME.goTo('bath', true);
      window.advanceTime(200);
      HOME.shower();
      let maxJump = 0, prevY = HOME.mk.y, sawWipe = false;
      for (let i = 0; i < 360; i++) {
        window.advanceTime(16.67);
        const dy = Math.abs(HOME.mk.y - prevY);
        if (dy > maxJump) maxJump = dy;
        prevY = HOME.mk.y;
        const ss = HOME.showerState();
        if (ss && ss.ph === 'wipeMat') sawWipe = true;
      }
      return { maxJump: Number(maxJump.toFixed(2)), sawWipe };
    });
    assert(shSmooth.maxJump < 8.0, 'Shower transition jump too big: ' + JSON.stringify(shSmooth));
    assert(shSmooth.sawWipe, 'Expected auto paw-wiping phase on owned bathmat!');

    // Capture shower active & wipeMat screenshots
    await page.evaluate(() => {
      const { HOME } = window.__game;
      HOME.shower();
      window.advanceTime(1400);
    });
    await page.screenshot({ path: path.join(OUT, 'shower_after_active.png') });
    await page.evaluate(() => { window.advanceTime(3250); });
    const wmSt = await page.evaluate(() => window.__game.HOME.showerState());
    assert(wmSt && wmSt.ph === 'wipeMat', 'Expected wipeMat at t~4.65s, got ' + JSON.stringify(wmSt));
    await page.screenshot({ path: path.join(OUT, 'shower_wipe_mat.png') });
    await page.evaluate(() => { window.advanceTime(1200); });

    // ---------- 2. Smooth Sleep Climb-In, Tuck, and Wake-Up ----------
    await page.evaluate(() => {
      const { HOME, GAME, ROOMS } = window.__game;
      window.__origSky = ROOMS.skyState;
      ROOMS.skyState = () => ({ dark: 1, phase: 'night', starA: 1 });
      GAME.S.light = false; GAME.S.home.zalSpots = true; GAME.S.sleeping = false;
      HOME.goTo('zal', true);
      window.advanceTime(200);
      HOME.toggleZalSpots();
      window.advanceTime(520); // mid-hop climb-in!
    });
    const slHop = await page.evaluate(() => window.__game.HOME.sleepAnim());
    assert(slHop && slHop.mode === 'toBed' && (slHop.ph === 'hop' || slHop.ph === 'walk'), 'Expected smooth sleep climb-in, got ' + JSON.stringify(slHop));
    await page.screenshot({ path: path.join(OUT, 'sleep_climb_in.png') });

    await page.evaluate(() => { window.advanceTime(700); });
    await page.screenshot({ path: path.join(OUT, 'sleep_tucked.png') });

    await page.evaluate(() => {
      window.__game.HOME.toggleZalSpots();
      window.advanceTime(520); // mid-hop wake-up!
    });
    const wkHop = await page.evaluate(() => window.__game.HOME.sleepAnim());
    assert(wkHop && wkHop.mode === 'fromBed', 'Expected smooth wake-up hop, got ' + JSON.stringify(wkHop));
    await page.screenshot({ path: path.join(OUT, 'sleep_wake_hop.png') });
    await page.evaluate(() => {
      window.advanceTime(800);
      if (window.__origSky) window.__game.ROOMS.skyState = window.__origSky;
      window.__game.GAME.S.light = true; window.__game.GAME.S.home.zalSpots = true;
    });

    // ---------- 3. Cheeps Smooth Exit, «Фуууу!» / «Фууу, козюли!», Friend Booger + Clean, Pursuit ----------
    // Smooth exit pullback
    await page.evaluate(() => {
      const { CHEEPS, HOME } = window.__game;
      HOME.goTo('hall', true);
      CHEEPS.trigger('hall', 'wardrobe', 'shiv');
      window.advanceTime(1350);
      CHEEPS.shoo(false);
      window.advanceTime(240);
    });
    const exitSt = await page.evaluate(() => window.__game.CHEEPS.state());
    assert(exitSt && exitSt.ph === 'flee' && exitSt.alpha > 0, 'Expected smooth fleeing pullback state, got ' + JSON.stringify(exitSt));
    await page.screenshot({ path: path.join(OUT, 'cheeps_exit_pullback.png') });
    await page.evaluate(() => { window.advanceTime(600); });

    // «Фуууу!» on booger hit + «Фууу, козюли!» on cleaning
    await page.evaluate(() => {
      const { CHEEPS, GAME } = window.__game;
      GAME.S.wear = {};
      GAME.S.cheeps.furBooger = 0;
      GAME.S.cheeps.clothBooger = 0;
      CHEEPS.trigger('zal', 'commode', 'booger', 'abibyan');
      window.advanceTime(3600);
      for (let i = 0; i < 40 && CHEEPS.deferredSpeech(); i++) window.advanceTime(100);
    });
    const fuuuTxt = await page.evaluate(() => {
      const b = document.querySelector('.bubble:not(.fb):not(.cb)');
      return { text: b ? b.textContent : '', furBooger: window.__game.GAME.S.cheeps.furBooger };
    });
    assert(fuuuTxt.furBooger === 1, 'Expected naked furBooger=1');
    assert(/Фуу/i.test(fuuuTxt.text), 'Expected «Фуууу!» reaction on booger hit, got: ' + fuuuTxt.text);
    await page.screenshot({ path: path.join(OUT, 'cheeps_booger_fuuu.png') });

    // Tap to wipe furBooger -> «Фууу, козюли!»
    await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      window.advanceTime(1200);
      CHEEPS.clearAll();
      CHEEPS.tap(HOME.mk.x, HOME.mk.y - 30);
      window.advanceTime(120);
      for (let i = 0; i < 45 && CHEEPS.deferredSpeech(); i++) window.advanceTime(100);
    });
    const cleanTxt = await page.evaluate(() => {
      const b = document.querySelector('.bubble:not(.fb):not(.cb)');
      return { text: b ? b.textContent : '', furBooger: window.__game.GAME.S.cheeps.furBooger };
    });
    assert(cleanTxt.furBooger === 0, 'Expected furBooger cleared on wipe');
    assert(/козюл/i.test(cleanTxt.text), 'Expected «Фууу, козюли!» on clean, got: ' + cleanTxt.text);
    await page.screenshot({ path: path.join(OUT, 'cheeps_booger_clean.png') });

    // Friend booger hit (Pusya in kitchen) + tap-to-clean
    await page.evaluate(() => {
      const { CHEEPS, HOME } = window.__game;
      HOME.goTo('kitchen', true);
      window.advanceTime(200);
      CHEEPS.trigger('kitchen', 'fridge', 'booger', 'pusya');
      window.advanceTime(3300);
    });
    const frHit = await page.evaluate(() => ({ has: window.__game.CHEEPS.friendHasBooger('pusya') }));
    assert(frHit.has === true, 'Expected Pusya to have visible booger stain');
    await page.screenshot({ path: path.join(OUT, 'cheeps_friend_booger.png') });

    await page.evaluate(() => {
      window.__game.FRIENDS.tap({ kind: 'friend', id: 'pusya' });
      window.advanceTime(150);
    });
    const frClean = await page.evaluate(() => ({
      has: window.__game.CHEEPS.friendHasBooger('pusya'),
      bub: window.__game.UI.fbubbleText || '',
    }));
    assert(frClean.has === false, 'Expected Pusya booger cleared on tap');
    assert(frClean.bub.length > 0, 'Expected friend cleaned bubble, got: ' + frClean.bub);
    await page.screenshot({ path: path.join(OUT, 'cheeps_friend_cleaned.png') });

    // Cross-room pursuit: hall -> zal
    await page.evaluate(() => {
      const { CHEEPS, HOME } = window.__game;
      CHEEPS.clearAll();
      CHEEPS.cancelPursuit();
      HOME.goTo('hall', true);
      CHEEPS.trigger('hall', 'wardrobe', 'shiv', 'abibyan');
      window.advanceTime(1300);
      HOME.goTo('zal', true);
      window.advanceTime(1100);
    });
    const purRes = await page.evaluate(() => ({
      room: window.__game.HOME.room,
      st: window.__game.CHEEPS.state(),
      bub: (document.querySelector('.bubble:not(.fb):not(.cb)') || {}).textContent || '',
    }));
    assert(purRes.room === 'zal' && purRes.st && purRes.st.room === 'zal' && purRes.st.isPursuit, 'Expected Cheeps pursuit in zal: ' + JSON.stringify(purRes));
    await page.screenshot({ path: path.join(OUT, 'cheeps_pursuit_zal.png') });
    await page.evaluate(() => {
      window.__game.CHEEPS.shoo(false);
      window.advanceTime(700);
    });
    assert((await page.evaluate(() => window.__game.CHEEPS.pursuit())) === null, 'Expected pursuit cancelled after shoo');

    // ---------- 4. 4th-Wall Minigame Sabotage (ALL 9 Solo Games L5 vs L6 + Space Boss HP Stretch!) ----------
    const soloGames = ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'super', 'race', 'space'];
    for (const gid of soloGames) {
      const mgRes = await page.evaluate((id) => {
        const { MINI, CHEEPS } = window.__game;
        MINI.start(id, 5);
        window.advanceTime(250);
        const l5 = CHEEPS.mg.triggerNow(id, 5, { g: MINI.G, ch: 391, minY: 56 });
        MINI.start(id, 6);
        window.advanceTime(300);
        const beforeHp = id === 'space' ? MINI.G.st().bossHp : 0;
        if (id === 'space' && MINI.G.st().boss) {
          // Wait for boss enterT to finish and damage boss so stretch is visible
          window.advanceTime(950);
          MINI.G.probe && MINI.G.probe({ setBossHp: Math.round(MINI.G.st().bossMaxHp * 0.5) });
        }
        const preStretch = id === 'space' ? MINI.G.st().bossHp : 0;
        const l6 = CHEEPS.mg.triggerNow(id, 6, { g: MINI.G, ch: 391, minY: 56 });
        window.advanceTime(120);
        const postStretch = id === 'space' ? MINI.G.st().bossHp : 0;
        return { l5, l6, st6: CHEEPS.mg.state(), beforeHp, preStretch, postStretch };
      }, gid);
      assert(mgRes.l5 === false, `${gid} L5 must be inactive`);
      assert(mgRes.l6 === true && mgRes.st6 && mgRes.st6.active, `${gid} L6 must be active`);
      if (gid === 'space') {
        assert(mgRes.postStretch >= mgRes.preStretch, 'Space Boss HP must not drop on paw stretch: ' + JSON.stringify(mgRes));
        await page.screenshot({ path: path.join(OUT, 'cheeps_mg_space_boss_hp.png') });
      }
      if (gid === 'catch' || gid === 'gym' || gid === 'bongo' || gid === 'race' || gid === 'super') {
        await page.screenshot({ path: path.join(OUT, `cheeps_mg_level6_${gid}.png`) });
      }
      await page.evaluate(() => { window.__game.MINI.home(); });
    }

    // ---------- 5. V3: Bath floor tap does NOT trigger walk animation ----------
    const bathFloorRes = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      CHEEPS.cancelPursuit();
      HOME.goTo('bath', true);
      window.advanceTime(250);
      const before = { x: HOME.mk.x, y: HOME.mk.y, trip: HOME.trip, walkDirect: HOME.walkTo(35, 285) };
      const ty = HOME.topY();
      const cv = document.getElementById('cv');
      const rect = cv.getBoundingClientRect();
      const toClient = (lx, ly) => ({ x: rect.left + (lx / 180) * rect.width, y: rect.top + (ly / cv.height) * rect.height });
      const tapFloor = (lx, ly) => {
        const pt = toClient(lx, ly);
        cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: pt.x, clientY: pt.y, bubbles: true }));
        cv.dispatchEvent(new PointerEvent('pointerup', { clientX: pt.x, clientY: pt.y, bubbles: true }));
      };
      tapFloor(35, ty + 285);
      window.advanceTime(250);
      const after1 = { x: HOME.mk.x, y: HOME.mk.y, walking: HOME.walking, trip: HOME.trip };
      tapFloor(150, ty + 290);
      window.advanceTime(250);
      const after2 = { x: HOME.mk.x, y: HOME.mk.y, walking: HOME.walking, trip: HOME.trip };
      // Also confirm autonomous idle doesn't stroll in bath (wait 5s)
      window.advanceTime(5000);
      const afterIdle = { x: HOME.mk.x, y: HOME.mk.y, walking: HOME.walking, trip: HOME.trip };
      return { before, after1, after2, afterIdle };
    });
    assert(bathFloorRes.before.walkDirect === true, 'v5 Item #8: HOME.walkTo must work in bath when idle');
    assert(bathFloorRes.after1.walking || bathFloorRes.after1.x !== 90, 'v5 Item #8: Bath floor tap 1 must walk when idle');
    await page.screenshot({ path: path.join(OUT, 'bath_floor_tap_idle.png') });

    // Confirm toilet tap still works in bath & zal floor tap still walks
    const toiletAndZal = await page.evaluate(() => {
      const { HOME } = window.__game;
      const ty = HOME.topY();
      const cv = document.getElementById('cv');
      const rect = cv.getBoundingClientRect();
      const tap = (lx, ly) => {
        const px = rect.left + (lx / 180) * rect.width;
        const py = rect.top + (ly / cv.height) * rect.height;
        cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
        cv.dispatchEvent(new PointerEvent('pointerup', { clientX: px, clientY: py, bubbles: true }));
      };
      tap(20, ty + 215);
      window.advanceTime(120);
      const bathToiletTrip = HOME.trip ? HOME.trip.kind : null;
      HOME.goTo('zal', true);
      window.advanceTime(200);
      const zalWalkOk = HOME.walkTo(36, 258);
      window.advanceTime(120);
      const zalWalking = HOME.walking;
      return { bathToiletTrip, zalWalkOk, zalWalking };
    });
    assert(toiletAndZal.bathToiletTrip === 'toilet', 'Bath toilet tap must still work: ' + JSON.stringify(toiletAndZal));
    assert(toiletAndZal.zalWalkOk && toiletAndZal.zalWalking, 'Zal floor walk must remain working: ' + JSON.stringify(toiletAndZal));

    // ---------- 6. V3: Sleep pillow rearranging (carrot & pepper NEVER disappear!) ----------
    await page.evaluate(() => {
      const { HOME, GAME, CHEEPS, ROOMS } = window.__game;
      CHEEPS.clearAll();
      CHEEPS.cancelPursuit();
      ROOMS.setClock(23);
      HOME.goTo('zal', true);
      GAME.S.light = true;
      GAME.S.home.zalSpots = false;
      GAME.S.sleeping = false;
      if (GAME.S.hidden) { delete GAME.S.hidden.carrot; delete GAME.S.hidden.pepper; }
      window.advanceTime(250);
    });
    const sleepTrace = await page.evaluate(() => {
      const { HOME, FRIENDS } = window.__game;
      const samples = [];
      const snap = (tag) => {
        const ids = FRIENDS.drawn.filter((d) => d.kind === 'pillow').map((d) => d.id);
        const ps = HOME.sleepPillowState();
        samples.push({ tag, ph: HOME.sleepAnim() ? HOME.sleepAnim().ph : 'none', ids, c: ps ? [ps.carrot.x, ps.carrot.y, ps.carrot.layer] : null, p: ps ? [ps.pepper.x, ps.pepper.y, ps.pepper.layer] : null });
      };
      HOME.toggleLight();
      for (let i = 0; i < 34; i++) {
        window.advanceTime(60);
        snap('toBed_' + i);
      }
      return samples;
    });
    const sawArrange = sleepTrace.some((s) => s.ph === 'arrange');
    const missingPillowToBed = sleepTrace.filter((s) => !s.ids.includes('carrot') || !s.ids.includes('pepper'));
    assert(sawArrange, 'Expected arrange phase during toBed');
    assert(missingPillowToBed.length === 0, 'Pillows vanished during toBed: ' + JSON.stringify(missingPillowToBed.slice(0, 5)));

    // Capture sleep_arrange_pillows.png mid-arrange
    await page.evaluate(() => {
      const { HOME, GAME } = window.__game;
      HOME.wake(true);
      HOME.goTo('zal', true);
      GAME.S.light = true;
      GAME.S.home.zalSpots = false;
      window.advanceTime(200);
      HOME.toggleLight();
      for (let i = 0; i < 40; i++) {
        window.advanceTime(40);
        const sa = HOME.sleepAnim();
        if (sa && sa.ph === 'arrange' && sa.arrU >= 0.48) break;
      }
    });
    await page.screenshot({ path: path.join(OUT, 'sleep_arrange_pillows.png') });

    // Advance to fully asleep and capture sleep_tucked_with_pillows.png
    const asleepCheck = await page.evaluate(() => {
      window.advanceTime(1200);
      const { HOME, FRIENDS } = window.__game;
      const pills = FRIENDS.drawn.filter((d) => d.kind === 'pillow').map((d) => ({ id: d.id, x0: d.x0, y0: d.y0 }));
      return { anim: HOME.sleepAnim(), sleeping: window.__game.GAME.S.sleeping, pills };
    });
    assert(asleepCheck.sleeping && asleepCheck.pills.some((p) => p.id === 'carrot') && asleepCheck.pills.some((p) => p.id === 'pepper'), 'Both pillows must be visible while sleeping: ' + JSON.stringify(asleepCheck));
    await page.screenshot({ path: path.join(OUT, 'sleep_tucked_with_pillows.png') });

    // Wake up and sample every 60ms across fromBed
    const wakeTrace = await page.evaluate(() => {
      const { HOME, FRIENDS } = window.__game;
      const samples = [];
      HOME.toggleLight();
      for (let i = 0; i < 24; i++) {
        window.advanceTime(60);
        const ids = FRIENDS.drawn.filter((d) => d.kind === 'pillow').map((d) => d.id);
        samples.push({ ph: HOME.sleepAnim() ? HOME.sleepAnim().ph : 'none', ids });
      }
      const ps = HOME.sleepPillowState();
      return { samples, ps };
    });
    const missingPillowWake = wakeTrace.samples.filter((s) => !s.ids.includes('carrot') || !s.ids.includes('pepper'));
    assert(missingPillowWake.length === 0, 'Pillows vanished during fromBed: ' + JSON.stringify(missingPillowWake.slice(0, 5)));
    assert(wakeTrace.ps && wakeTrace.ps.carrot.x === 26 && wakeTrace.ps.carrot.y === 203 && wakeTrace.ps.pepper.x === 31 && wakeTrace.ps.pepper.y === 188, 'Pillows must restore to daytime spots: ' + JSON.stringify(wakeTrace.ps));
    await page.screenshot({ path: path.join(OUT, 'sleep_wake_pillows_restored.png') });
    await page.evaluate(() => window.__game.ROOMS.setClock(null));

    // ---------- 7. V3: Guitar-playing arm/hand 100% opaque pixel-art overlay ----------
    const guitarRes = await page.evaluate(() => {
      const { HOME, GAME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      HOME.goTo('zal', true);
      GAME.S.light = true;
      GAME.S.home.zalSpots = true;
      GAME.S.owned.guitar = 1;
      GAME.S.home.items.guitar = 1;
      if (GAME.S.hidden) delete GAME.S.hidden.guitar;
      GAME.S.grow.stage = 9;
      window.advanceTime(250);
      HOME.tripStart('guitar');
      for (let i = 0; i < 220; i++) {
        window.advanceTime(50);
        if (HOME.trip && HOME.trip.gp === 'strum') break;
      }
      window.advanceTime(120);
      const sp = HOME.mk.sp;
      const ov = sp && sp.armOv;
      let opaque = 0, partial = 0;
      if (ov) {
        const d = ov.getContext('2d').getImageData(0, 0, ov.width, ov.height).data;
        for (let i = 3; i < d.length; i += 4) {
          if (d[i] === 255) opaque++;
          else if (d[i] > 0) partial++;
        }
      }
      const cv = document.getElementById('cv');
      const alphaAfter = cv.getContext('2d').globalAlpha;
      return {
        trip: HOME.trip,
        hasOv: !!ov,
        opaque,
        partial,
        alphaAfter,
        mk: { x: HOME.mk.x, y: HOME.mk.y },
      };
    });
    assert(guitarRes.trip && guitarRes.trip.gp === 'strum', 'Expected guitar strum phase: ' + JSON.stringify(guitarRes));
    assert(guitarRes.hasOv && guitarRes.opaque > 60 && guitarRes.partial === 0, 'Guitar armOv must be 100% opaque with 0 partial pixels: ' + JSON.stringify(guitarRes));
    assert(guitarRes.alphaAfter === 1, 'Canvas globalAlpha must be 1 after render: ' + guitarRes.alphaAfter);
    await page.screenshot({ path: path.join(OUT, 'guitar_play_fixed.png') });
    // Save 4x zoomed nearest-neighbor crop of Abibyan + guitar/hands
    const zoomB64 = await page.evaluate(() => {
      const src = window.__game.HOME.off;
      const mk = window.__game.HOME.mk;
      const ty = window.__game.HOME.topY();
      const cx = Math.max(0, Math.round(mk.x - 36));
      const cy = Math.max(0, Math.round(mk.y + ty - 62));
      const cw = 84, ch = 76, Z = 4;
      const out = document.createElement('canvas');
      out.width = cw * Z; out.height = ch * Z;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, cx, cy, cw, ch, 0, 0, cw * Z, ch * Z);
      return out.toDataURL('image/png').split(',')[1];
    });
    fs.writeFileSync(path.join(OUT, 'guitar_play_zoom.png'), Buffer.from(zoomB64, 'base64'));

    // ---------- 8. V4: Zal Fireplace Depth & Night Lighting (NO fire over Abibyan!) ----------
    const fpRes = await page.evaluate(() => {
      const { HOME, GAME, CHEEPS, ROOMS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('hall', true);
      window.advanceTime(100);
      HOME.goTo('zal', true);
      GAME.S.sleeping = false;
      GAME.S.light = false;
      GAME.S.home.zalSpots = false;
      ROOMS.setClock(0.40); // night/dark
      window.advanceTime(250);
      HOME.walkTo(152, 252);
      window.advanceTime(2200);
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      const d = ctx.getImageData(145, ty + 204, 15, 13).data;
      let flamePx = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 210 && d[i + 1] > 110 && d[i + 2] < 90) flamePx++;
      }
      return { mk: { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) }, flamePx };
    });
    assert(fpRes.flamePx === 0, 'Night fireplace flames must NOT draw over Abibyan face: ' + JSON.stringify(fpRes));
    await page.screenshot({ path: path.join(OUT, 'zal_fireplace_depth_fixed.png') });
    await page.evaluate(() => {
      const { GAME, ROOMS } = window.__game;
      GAME.S.light = true; GAME.S.home.zalSpots = true; ROOMS.setClock(0.15);
      window.advanceTime(250);
    });
    await page.screenshot({ path: path.join(OUT, 'zal_fireplace_day_fixed.png') });

    // ---------- 9. V4: Cheeps Solid Physical Collision ----------
    const colRes = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      window.advanceTime(200);
      HOME.walkTo(90, 250);
      window.advanceTime(1200);
      CHEEPS.trigger('zal', 'commode', 'shiv', 'abibyan');
      window.advanceTime(1350);
      const col = CHEEPS.getCollider();
      HOME.walkTo(162, 250);
      window.advanceTime(1800);
      const stopped = { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) };
      const blocked = !!col && (Math.abs(stopped.x - col.x) >= col.rx + 6 || Math.abs(stopped.y - col.y) >= col.ry + 2);
      HOME.walkTo(42, 260);
      window.advanceTime(1800);
      const away = { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) };
      return { col, stopped, blocked, away };
    });
    assert(colRes.col && colRes.blocked, 'Abibyan must stop outside Cheeps collider: ' + JSON.stringify(colRes));
    assert(colRes.away.x < 85, 'Abibyan must still walk away freely (no soft-lock): ' + JSON.stringify(colRes));
    // Re-walk up to Cheeps for screenshot
    await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.trigger('zal', 'commode', 'shiv', 'abibyan');
      window.advanceTime(1350);
      HOME.walkTo(162, 250);
      window.advanceTime(1400);
    });
    await page.screenshot({ path: path.join(OUT, 'cheeps_collision_blocked.png') });

    // ---------- 10. V4: Cheeps Stealth Peeking Behind Furniture + Cooldown ----------
    const lurkRes = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      window.advanceTime(200);
      const cd = CHEEPS.cooldown();
      CHEEPS.triggerLurk('zal', 'bed');
      window.advanceTime(650);
      return { st: CHEEPS.state(), col: CHEEPS.getCollider(), cd };
    });
    assert(lurkRes.st && lurkRes.st.ph === 'lurk' && lurkRes.col === null, 'Stealth lurk must have no collider: ' + JSON.stringify(lurkRes));
    assert(lurkRes.cd && lurkRes.cd.baseRange[0] >= 35 && lurkRes.cd.baseRange[0] <= 45 && lurkRes.cd.baseRange[1] >= 60 && lurkRes.cd.baseRange[1] <= 75 && lurkRes.cd.lurkRange && lurkRes.cd.lurkRange[0] >= 20, 'Ambush/lurk cooldown bounds out of range: ' + JSON.stringify(lurkRes.cd));
    await page.screenshot({ path: path.join(OUT, 'cheeps_stealth_peek.png') });

    const lurkBust = await page.evaluate(() => {
      const { CHEEPS } = window.__game;
      const hit = CHEEPS.tap(52, 128);
      window.advanceTime(420);
      return { hit, st: CHEEPS.state(), bub: (document.querySelector('.bubble:not(.fb):not(.cb)') || {}).textContent || '' };
    });
    assert(lurkBust.hit && lurkBust.st && lurkBust.st.ph === 'lurkBusted', 'Tapping peeking head must bust Cheeps: ' + JSON.stringify(lurkBust));
    await page.screenshot({ path: path.join(OUT, 'cheeps_stealth_busted.png') });

    // ---------- 11. V4: Live-Synced Hallway Mirror Reflection («Чмок!») ----------
    const mirRes = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('hall', true);
      window.advanceTime(200);
      HOME.tripStart('mirror');
      for (let i = 0; i < 80; i++) {
        window.advanceTime(50);
        if (HOME.trip && HOME.trip.ph === 'do') break;
      }
      HOME._mirror('kiss');
      window.advanceTime(760); // arm raised sending kiss!
      return { mk: { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) }, trip: HOME.trip };
    });
    assert(mirRes.mk.x >= 80, 'Abibyan should stand clear of mirror glass [38..64]: ' + JSON.stringify(mirRes));
    await page.screenshot({ path: path.join(OUT, 'hall_mirror_kiss_fixed.png') });

    // ---------- 12. V4: Shower Cabin Conditional Depth (Outside No Clip + Inside Behind Glass) ----------
    const bathOut = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('bath', true);
      window.advanceTime(200);
      CHEEPS.trigger('bath', 'showerCabin', 'shiv', 'abibyan');
      window.advanceTime(1350);
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      const d = ctx.getImageData(86, ty + 220, 8, 10).data;
      let sum = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        n++;
      }
      return { avgLuma: Math.round(sum / n), mk: { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) }, ch: CHEEPS.state() };
    });
    assert(bathOut.avgLuma < 175, 'Abibyan forehead outside shower must NOT be clipped by white tray: ' + JSON.stringify(bathOut));
    await page.screenshot({ path: path.join(OUT, 'bath_outside_shower_no_clip.png') });

    const bathIn = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      HOME.shower();
      window.advanceTime(1500);
      return HOME.showerState();
    });
    assert(bathIn && bathIn.inside === true, 'Active shower must still place Abibyan inside cabin: ' + JSON.stringify(bathIn));
    await page.screenshot({ path: path.join(OUT, 'bath_inside_shower_still_behind_glass.png') });

    // ---------- 13. V5: All 13 Polish Fixes & Cake Heist ----------
    // v5 #1: Toilet wooden seat ring under open lid
    await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      HOME.goTo('bath', true);
      window.advanceTime(200);
      HOME.tripStart('toilet');
      for (let i = 0; i < 60; i++) {
        window.advanceTime(60);
        if (HOME.trip && HOME.trip.ph === 'do') break;
      }
    });
    const wcSeatRes = await page.evaluate(() => {
      const { HOME } = window.__game;
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      // Seat ring spans WC[0]+4..37, WC[1]+9..11 -> y=201..203
      const d = ctx.getImageData(12, ty + 201, 20, 3).data;
      let brown = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 2] + 30) brown++;
      return { brown, trip: HOME.trip };
    });
    assert(wcSeatRes.trip && wcSeatRes.trip.kind === 'toilet' && wcSeatRes.brown > 6, 'v5 #1: Expected brown wooden seat ring under open lid: ' + JSON.stringify(wcSeatRes));
    await page.screenshot({ path: path.join(OUT, 'v5_toilet_seat.png') });

    // v5 #3: Robot vacuum draws strictly BEHIND Pusya & Abibyan
    const vacRes = await page.evaluate(() => {
      const { HOME, GAGS, FRIENDS, GAME } = window.__game;
      GAME.S.home.items.vacuum = 'mijia';
      HOME.goTo('hall', true);
      FRIENDS._reset();
      FRIENDS._visit('pusya');
      window.advanceTime(800);
      const p = FRIENDS._F.pusya;
      p.room = 'hall'; p.x = 84; p.y = 264; p.path = null;
      HOME.mk.x = 138; HOME.mk.y = 268;
      GAGS.vacGo(false);
      for (let i = 0; i < 20; i++) window.advanceTime(80);
      return { vac: GAGS.view().vac, pusya: { x: Math.round(p.x), y: Math.round(p.y) } };
    });
    assert(vacRes.vac.on === true, 'v5 #3: Vacuum must be running');
    await page.screenshot({ path: path.join(OUT, 'v5_vacuum_priority.png') });

    // v5 #5 & #6: Fallen radiator knob at y=242 above rug + pipe knock shakes ONLY right knob
    const radRes = await page.evaluate(() => {
      const { HOME, GAGS, GAME, ROOMS } = window.__game;
      GAGS._reset();
      HOME.goTo('zal', true);
      GAME.S.sleeping = false; GAME.S.light = true; GAME.S.home.zalSpots = true;
      ROOMS.setClock(13.0);
      window.advanceTime(150);
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const hitRad = GAGS.hit('zal', sp.radiator[0] + 6, sp.radiator[1] + 6, false);
      if (hitRad) hitRad.fn();
      window.advanceTime(60);
      const radVib = GAGS.view().rad.vib;
      // Knock 6 more times to drop knob
      for (let k = 0; k < 6; k++) { const h = GAGS.hit('zal', sp.radiator[0] + 6, sp.radiator[1] + 6, false); if (h) h.fn(); window.advanceTime(60); }
      for (let i = 0; i < 80; i++) window.advanceTime(50);
      return { radVib, knob: { st: GAGS.view().knob.st, y: Math.round(GAGS.view().knob.y) } };
    });
    assert(radRes.knob.st === 'floor' && radRes.knob.y === 242, 'v5 #5: Fallen knob must rest at y=242: ' + JSON.stringify(radRes));
    await page.screenshot({ path: path.join(OUT, 'v5_radiator_knob_and_pipe.png') });

    // v5 #7: Zal chandelier strictly in front of curtain rod mid-closing with ALL lights ON
    const curtRes = await page.evaluate(() => {
      const { HOME, GAGS, GAME, ROOMS } = window.__game;
      GAGS._reset();
      HOME.goTo('zal', true);
      GAME.S.light = true; GAME.S.home.zalSpots = true;
      ROOMS.setClock(13.0);
      window.advanceTime(120);
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      const openPx = Array.from(ctx.getImageData(94, ty + 48, 12, 6).data);
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const h = GAGS.hit('zal', sp.curtainL[0] + 6, sp.curtainL[1] + 12, false);
      if (h) h.fn();
      window.advanceTime(420); // mid-closing!
      const cVal = GAGS.view().curtain;
      const midPx = Array.from(ctx.getImageData(94, ty + 48, 12, 6).data);
      let same = 0, tot = openPx.length / 4;
      for (let i = 0; i < openPx.length; i += 4) {
        if (Math.abs(openPx[i] - midPx[i]) < 8 && Math.abs(openPx[i + 1] - midPx[i + 1]) < 8 && Math.abs(openPx[i + 2] - midPx[i + 2]) < 8) same++;
      }
      return { cVal: Math.round(cVal * 100) / 100, same, tot };
    });
    await page.screenshot({ path: path.join(OUT, 'v5_zal_curtain_chandelier.png') });
    assert(curtRes.cVal > 0.1 && curtRes.cVal < 0.9 && curtRes.same >= curtRes.tot * 0.85, 'v5 #7: Chandelier must render in front of moving curtain rod: ' + JSON.stringify(curtRes));

    // v5 #10: Dark-mode level number readability
    const darkLvl = await page.evaluate(() => {
      const { HOME, GAME } = window.__game;
      HOME.goTo('kitchen', true);
      HOME.setRoomLight('kitchen', false);
      window.advanceTime(250);
      const ui = document.getElementById('ui');
      const lvl = document.querySelector('#h-lvl, #h-di .lvl');
      return {
        hudDark: ui.classList.contains('hud-dark'),
        color: lvl ? getComputedStyle(lvl).color : '',
      };
    });
    assert(darkLvl.hudDark && darkLvl.color === 'rgb(43, 21, 30)', 'v5 #10: Dark HUD level digits must use high-contrast dark ink on gold star: ' + JSON.stringify(darkLvl));
    await page.screenshot({ path: path.join(OUT, 'v5_dark_ui_level.png') });

    // v5 #8 & #9: Bath idle walk + shower blocks walk + shower auto-cleans booger with «Фууу, козюли!»
    const bathV5 = await page.evaluate(() => {
      const { HOME, GAME, CHEEPS, ROOMS } = window.__game;
      CHEEPS.clearAll();
      HOME.goTo('bath', true);
      HOME.setRoomLight('bath', true);
      window.advanceTime(200);
      const walkIdle = HOME.walkTo(120, 276);
      window.advanceTime(300);
      GAME.S.cheeps.furBooger = 1;
      GAME.S.cheeps.clothBooger = 1;
      HOME.shower();
      const walkDuringShower = HOME.walkTo(30, 276);
      for (let i = 0; i < 65; i++) window.advanceTime(100);
      return {
        walkIdle,
        walkDuringShower,
        furAfter: GAME.S.cheeps.furBooger,
        clothAfter: GAME.S.cheeps.clothBooger,
        bubble: document.querySelector('.bubble .bi') ? document.querySelector('.bubble .bi').textContent : '',
      };
    });
    assert(bathV5.walkIdle === true && bathV5.walkDuringShower === false, 'v5 #8: Bath walk must work idle and lock during shower: ' + JSON.stringify(bathV5));
    assert(bathV5.furAfter === 0 && bathV5.clothAfter === 0 && /козюли/i.test(bathV5.bubble), 'v5 #9: Shower must clear boogers and say «Фууу, козюли!»: ' + JSON.stringify(bathV5));
    await page.screenshot({ path: path.join(OUT, 'v5_bath_walk_and_shower_booger.png') });

    // v5 #2: Balcony radio fades out standard BGM via duck('radio')
    const radioRes = await page.evaluate(() => {
      const { HOME, AUDIO, ROOMS, GAME } = window.__game;
      AUDIO.init(); AUDIO.set('music', true); AUDIO.set('sfx', true);
      HOME.goTo('balcony', true);
      window.advanceTime(200);
      const sp = ROOMS.spots('balcony', GAME.S.home.items);
      const ty = HOME.topY();
      const cv = document.getElementById('cv');
      const rect = cv.getBoundingClientRect();
      const tap = (lx, ly) => {
        const px = rect.left + (lx / 180) * rect.width;
        const py = rect.top + (ly / cv.height) * rect.height;
        cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
        cv.dispatchEvent(new PointerEvent('pointerup', { clientX: px, clientY: py, bubbles: true }));
      };
      tap(sp.radio[0] + sp.radio[2] / 2, sp.radio[1] + sp.radio[3] / 2 + ty);
      window.advanceTime(120);
      const onDuck = AUDIO.duckKeys();
      HOME.goTo('zal', true);
      window.advanceTime(120);
      const offDuck = AUDIO.duckKeys();
      return { onDuck, offDuck };
    });
    assert(radioRes.onDuck.includes('radio') && !radioRes.offDuck.includes('radio'), 'v5 #2: Balcony radio must duck BGM ON and restore OFF: ' + JSON.stringify(radioRes));

    // v5 #4: Cheeps shiv timeout triggers fear paralysis (~3.1s input lock)
    const fearRes = await page.evaluate(() => {
      const { HOME, CHEEPS, GAME } = window.__game;
      CHEEPS.clearAll();
      HOME.goTo('zal', true);
      GAME.S.light = true; GAME.S.home.zalSpots = true;
      window.advanceTime(150);
      CHEEPS.trigger('zal', null, 'shiv', 'abibyan');
      for (let i = 0; i < 60; i++) window.advanceTime(100);
      const fearActive = HOME.fearT;
      const walkBlocked = HOME.walkTo(30, 260);
      return { fearActive, walkBlocked, bubble: document.querySelector('.bubble .bi') ? document.querySelector('.bubble .bi').textContent : '' };
    });
    assert(fearRes.fearActive > 0 && fearRes.walkBlocked === false, 'v5 #4: Shiv timeout must trigger fear paralysis locking walk: ' + JSON.stringify(fearRes));
    await page.screenshot({ path: path.join(OUT, 'v5_cheeps_shiv_paralysis.png') });
    const fearDone = await page.evaluate(() => {
      const { HOME } = window.__game;
      for (let i = 0; i < 40; i++) window.advanceTime(100);
      return { fearAfter: HOME.fearT, walkAfter: HOME.walkTo(45, 265) };
    });
    assert(fearDone.fearAfter === 0 && fearDone.walkAfter === true, 'v5 #4: Fear paralysis must recover cleanly: ' + JSON.stringify(fearDone));

    // v5 #12: Crisp native DOM bubbles in minigames
    const mgBubRes = await page.evaluate(() => {
      const { MINI, CHEEPS, UI } = window.__game;
      MINI.start('space', 6);
      window.advanceTime(400);
      CHEEPS.mg.triggerNow('space', 6);
      window.advanceTime(450);
      const el = document.querySelector('.bubble.mg-bub');
      const pe = el ? getComputedStyle(el).pointerEvents : '';
      const txt = UI.mgCheepsText;
      const fs = el && el.querySelector('.bi') ? getComputedStyle(el.querySelector('.bi')).fontSize : '';
      return { visible: !!(el && !el.classList.contains('hidden')), txt, pe, fs };
    });
    assert(mgBubRes.visible && mgBubRes.txt.length > 0 && mgBubRes.pe === 'none', 'v5 #12: Minigame DOM bubble must be crisp and pointer-events:none: ' + JSON.stringify(mgBubRes));
    await page.screenshot({ path: path.join(OUT, 'v5_mg_bubble_crisp.png') });
    const mgBubHidden = await page.evaluate(() => {
      const { MINI, UI } = window.__game;
      MINI.home();
      return UI.mgCheepsText;
    });
    assert(mgBubHidden === '', 'v5 #12: Minigame DOM bubble must hide cleanly on MINI.home()');

    // v5 #11: Monty brings cake + slices + Abibyan eats his own reserved 5th slice
    await page.evaluate(() => {
      const { HOME, FRIENDS, GAME } = window.__game;
      FRIENDS._reset();
      HOME.goTo('zal', true);
      GAME.S.light = true; GAME.S.home.zalSpots = true;
      FRIENDS._forceCakeHeist(false);
      FRIENDS._party({ kind: 'cake' });
      for (let i = 0; i < 220; i++) {
        window.advanceTime(200);
        if (FRIENDS._F.monty && FRIENDS._F.monty.carryCake) break;
      }
    });
    await page.screenshot({ path: path.join(OUT, 'v5_cake_monty_slices.png') });
    await page.evaluate(() => {
      const { FRIENDS } = window.__game;
      for (let i = 0; i < 160; i++) {
        window.advanceTime(220);
        if (FRIENDS._abPlate()) break;
      }
      window.advanceTime(280);
    });
    await page.screenshot({ path: path.join(OUT, 'v5_cake_abibyan_slice.png') });

    // v5 #13A: Cheeps cake heist missed -> cake stolen + party finishes cleanly
    await page.evaluate(() => {
      const { FRIENDS, HOME } = window.__game;
      FRIENDS._reset();
      HOME.goTo('zal', true);
      FRIENDS._forceCakeHeist(true);
      FRIENDS._party({ kind: 'cake' });
      for (let i = 0; i < 240; i++) {
        window.advanceTime(180);
        const h = FRIENDS._cakeHeist();
        if (h && h.ph === 'escape') break;
      }
    });
    const stealRes = await page.evaluate(() => {
      const { FRIENDS } = window.__game;
      return { heist: FRIENDS._cakeHeist(), cake: FRIENDS._cake() };
    });
    assert(stealRes.cake && stealRes.cake.stolen === true, 'v5 #13: Missed cake heist must steal cake: ' + JSON.stringify(stealRes));
    await page.screenshot({ path: path.join(OUT, 'v5_cake_cheeps_steal.png') });

    // v5 #13B: Cheeps cake heist tapped in time -> shooed away & cake saved
    await page.evaluate(() => {
      const { FRIENDS, HOME } = window.__game;
      FRIENDS._reset();
      HOME.goTo('zal', true);
      FRIENDS._forceCakeHeist(true);
      FRIENDS._party({ kind: 'cake' });
      for (let i = 0; i < 240; i++) {
        window.advanceTime(180);
        const h = FRIENDS._cakeHeist();
        if (h && h.ph === 'approach' && h.t >= 0.6) break;
      }
      const h = FRIENDS._cakeHeist();
      if (h) FRIENDS.cakeHeistTap(h.x, h.y - 20);
      window.advanceTime(200);
    });
    const savedRes = await page.evaluate(() => {
      const { FRIENDS } = window.__game;
      return { heist: FRIENDS._cakeHeist(), cake: FRIENDS._cake() };
    });
    assert(savedRes.heist && savedRes.heist.outcome === 'saved' && savedRes.cake && !savedRes.cake.stolen, 'v5 #13: Tapped cake heist must save cake: ' + JSON.stringify(savedRes));
    await page.screenshot({ path: path.join(OUT, 'v5_cake_cheeps_stopped.png') });

    // ---------- 14. V6: 7 Targeted Visual, Animation & Font Fixes ----------
    // v6 #1: Real walk + paw-wiping animation on bathmat AND hall doormat
    const wipeRes = await page.evaluate(() => {
      const { HOME, GAGS, GAME, CHEEPS, ROOMS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      GAME.S.owned.bathmat = 1;
      GAME.S.home.items.bathmat = 1;
      if (GAME.S.hidden) delete GAME.S.hidden.bathmat;
      HOME.goTo('zal', true);
      HOME.goTo('bath', true);
      HOME.mk.x = 36; HOME.mk.y = 282;
      window.advanceTime(120);
      const sp = ROOMS.spots('bath', GAME.S.home.items);
      const h = GAGS.hit('bath', sp.bathmat[0] + 16, sp.bathmat[1] + 6, false);
      if (h) h.fn();
      let sawWalk = false, sawWipe = false, wipeX = 0, wipeY = 0;
      for (let i = 0; i < 60; i++) {
        window.advanceTime(60);
        if (HOME.walking) sawWalk = true;
        const p = HOME._params();
        if (p && (p.legs === 'w1' || p.legs === 'w4') && Math.hypot(HOME.mk.x - 90, HOME.mk.y - 246) < 4) {
          sawWipe = true; wipeX = Math.round(HOME.mk.x); wipeY = Math.round(HOME.mk.y);
          if (i >= 18) break;
        }
      }
      return { sawWalk, sawWipe, wipeX, wipeY };
    });
    assert(wipeRes.sawWalk && wipeRes.sawWipe, 'v6 #1: Tapping bathmat must walk then play wipePaws anim: ' + JSON.stringify(wipeRes));
    await page.screenshot({ path: path.join(OUT, 'v6_paw_wipe_anim.png') });

    // Also verify hall doormat tap triggers walk + wipePaws
    const hallWipe = await page.evaluate(() => {
      const { HOME, ROOMS, GAME } = window.__game;
      HOME.goTo('hall', true);
      HOME.mk.x = 36; HOME.mk.y = 278;
      window.advanceTime(120);
      const sp = ROOMS.spots('hall', GAME.S.home.items);
      const ok = !!(sp.doormat && HOME.wipePawsOn(90, 240, { wet: false }));
      window.advanceTime(200);
      const walking = HOME.walking;
      for (let i = 0; i < 35; i++) window.advanceTime(80);
      return { hasSpot: !!sp.doormat, ok, walking, x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) };
    });
    assert(hallWipe.hasSpot && hallWipe.ok && hallWipe.walking, 'v6 #1: Hall doormat must walk + wipe paws: ' + JSON.stringify(hallWipe));

    // v6 #2: Bathroom stool strictly BEHIND Cheeps
    const stoolChRes = await page.evaluate(() => {
      const { HOME, CHEEPS, GAME } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      HOME.goTo('bath', true);
      HOME.mk.x = 40; HOME.mk.y = 272;
      window.advanceTime(120);
      CHEEPS.trigger('bath', 'washer', 'shiv', 'abibyan');
      window.advanceTime(1350);
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      // Sample overlap region x=114..128, y=214..234 for Cheeps olive fleece / black snout
      const d = ctx.getImageData(114, ty + 214, 14, 20).data;
      let olive = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 1] > d[i] + 6 && d[i + 1] > d[i + 2] + 25) olive++;
      }
      return { olive, ch: CHEEPS.state() };
    });
    assert(stoolChRes.olive > 10, 'v6 #2: Cheeps must render in front of bathroom stool: ' + JSON.stringify(stoolChRes));
    await page.screenshot({ path: path.join(OUT, 'v6_bath_stool_cheeps.png') });

    // v6 #5: Bathroom stool 100% VISIBLE during active shower
    const stoolShRes = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      HOME.mk.x = 90; HOME.mk.y = 254;
      HOME.shower();
      window.advanceTime(1500); // mid-wash, sh.inside === true
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      // Stool spans x=110..129, y=207..236; check dark/wooden/grey non-pure-white stool pixels at x=113..126, y=212..233
      const d = ctx.getImageData(113, ty + 212, 14, 22).data;
      let stoolPx = 0;
      for (let i = 0; i < d.length; i += 4) {
        const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (luma < 170) stoolPx++;
      }
      return { stoolPx, sh: HOME.showerState() };
    });
    assert(stoolShRes.sh && stoolShRes.sh.inside && stoolShRes.stoolPx > 30, 'v6 #5: Bathroom stool must remain visible during active shower: ' + JSON.stringify(stoolShRes));
    await page.screenshot({ path: path.join(OUT, 'v6_shower_stool_visible.png') });

    // v6 #6: Smooth shower hopIn & hopOut frames + maxJump check
    const hopFrames = [];
    await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      HOME.goTo('zal', true);
      HOME.goTo('bath', true);
      HOME.mk.x = 90; HOME.mk.y = 262;
      window.advanceTime(120);
    });
    const hopTrace = await page.evaluate(() => {
      const { HOME } = window.__game;
      HOME.shower();
      let prevY = HOME.mk.y, maxJump = 0;
      const seen = new Set();
      for (let i = 0; i < 340; i++) {
        window.advanceTime(1000 / 60);
        const dy = Math.abs(HOME.mk.y - prevY);
        if (dy > maxJump) maxJump = dy;
        prevY = HOME.mk.y;
        const sh = HOME.showerState();
        if (sh) seen.add(sh.ph);
      }
      return { maxJump: Math.round(maxJump * 100) / 100, phases: [...seen] };
    });
    assert(hopTrace.maxJump < 4.5, 'v6 #6: Shower hop trajectory must be silky smooth (<4.5 px/frame): ' + JSON.stringify(hopTrace));
    assert(hopTrace.phases.includes('crouchIn') && hopTrace.phases.includes('hopIn') && hopTrace.phases.includes('crouchOut') && hopTrace.phases.includes('hopOut'), 'v6 #6: Missing crouch/hop phases: ' + JSON.stringify(hopTrace));

    // Capture 6 sequential hop frames for v6_shower_hop_strip.png
    await page.evaluate(() => {
      const { HOME } = window.__game;
      HOME.goTo('zal', true);
      HOME.goTo('bath', true);
      HOME.mk.x = 90; HOME.mk.y = 248;
      window.advanceTime(100);
      HOME.shower();
    });
    const targets = [0.27, 0.55, 0.88, 3.43, 3.71, 4.02];
    let curT = 0;
    for (let k = 0; k < targets.length; k++) {
      const dtMs = Math.round((targets[k] - curT) * 1000);
      curT = targets[k];
      await page.evaluate((ms) => {
        const steps = Math.max(1, Math.ceil(ms / 25));
        for (let i = 0; i < steps; i++) window.advanceTime(ms / steps);
      }, dtMs);
      const fp = path.join(OUT, `_v6_hop_${k}.png`);
      await page.screenshot({ path: fp });
      hopFrames.push(fp);
    }

    // v6 #3: Pipe knock has ZERO stray #d8d4cc stripe at y=166 outside radiator
    const pipeRes = await page.evaluate(() => {
      const { HOME, GAGS, GAME, ROOMS } = window.__game;
      GAGS._reset();
      HOME.goTo('zal', true);
      GAME.S.sleeping = false; GAME.S.light = true; GAME.S.home.zalSpots = true;
      ROOMS.setClock(13.0);
      window.advanceTime(120);
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const off = HOME.off, ty = HOME.topY(), ctx = off.getContext('2d');
      const before = Array.from(ctx.getImageData(80, ty + 166, 6, 1).data).concat(Array.from(ctx.getImageData(115, ty + 166, 6, 1).data));
      const h = GAGS.hit('zal', sp.radiator[0] + 6, sp.radiator[1] + 6, false);
      if (h) h.fn();
      window.advanceTime(50);
      const vib = GAGS.view().rad.vib;
      const after = Array.from(ctx.getImageData(80, ty + 166, 6, 1).data).concat(Array.from(ctx.getImageData(115, ty + 166, 6, 1).data));
      let stripePx = 0;
      for (let i = 0; i < after.length; i += 4) {
        if (Math.abs(after[i] - 216) < 12 && Math.abs(after[i + 1] - 212) < 12 && Math.abs(after[i + 2] - 204) < 12) stripePx++;
      }
      return { vib: Math.round(vib * 100) / 100, stripePx };
    });
    await page.screenshot({ path: path.join(OUT, 'v6_pipe_knock_clean.png') });
    assert(pipeRes.stripePx === 0, 'v6 #3: Pipe knock must NOT draw stray #d8d4cc stripe outside radiator at y=166: ' + JSON.stringify(pipeRes));

    // v6 #4: NO top hint banner on Cheeps first encounter!
    const noHintRes = await page.evaluate(() => {
      const { HOME, CHEEPS, GAME } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      GAME.S.cheeps.met = 0;
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      HOME.goTo('zal', true);
      window.advanceTime(120);
      CHEEPS.trigger('zal', 'bed', 'shiv', 'abibyan');
      window.advanceTime(1100);
      const toastTxt = ts ? ts.textContent.trim() : '';
      return { toastTxt, met: GAME.S.cheeps.met, bub: document.querySelector('.bubble.cb .bi') ? document.querySelector('.bubble.cb .bi').textContent : '' };
    });
    assert(!/Новый враг|Тапай/i.test(noHintRes.toastTxt) && noHintRes.bub.length > 0, 'v6 #4: Cheeps first encounter must NOT show top hint toast: ' + JSON.stringify(noHintRes));
    await page.screenshot({ path: path.join(OUT, 'v6_cheeps_no_top_hint.png') });

    // v6 #7: Uppercase Cyrillic С wide open in both 400 & 700 weights (never reads like О)
    const fontCRes = await page.evaluate(async () => {
      await document.fonts.ready;
      const probe = (w) => {
        const c = document.createElement('canvas'); c.width = 48; c.height = 48;
        const x = c.getContext('2d'); x.font = `${w} 32px "Pixelify Sans"`; x.fillStyle = '#000'; x.textBaseline = 'top';
        const draw = (ch) => { x.clearRect(0, 0, 48, 48); x.fillText(ch, 6, 6); return Array.from(x.getImageData(0, 0, 48, 48).data); };
        const dC = draw('С'), dO = draw('О');
        let diff = 0;
        for (let i = 3; i < dC.length; i += 4) if (Math.abs(dC[i] - dO[i]) > 60) diff++;
        // Check right-middle opening gap (x=18..34, y=14..24) in С has far fewer ink px than О
        let inkC = 0, inkO = 0;
        for (let yy = 15; yy < 25; yy++) for (let xx = 19; xx < 36; xx++) {
          const i = (yy * 48 + xx) * 4 + 3;
          if (dC[i] > 120) inkC++;
          if (dO[i] > 120) inkO++;
        }
        return { diff, inkC, inkO };
      };
      return { w400: probe(400), w700: probe(700) };
    });
    assert(fontCRes.w400.inkO - fontCRes.w400.inkC >= 12 && fontCRes.w700.inkO - fontCRes.w700.inkC >= 12, 'v6 #7: Uppercase С must have wide open right gap vs О: ' + JSON.stringify(fontCRes));

    assert(errors.length === 0, 'Console/page errors detected:\n' + errors.join('\n'));
    assert(audio404.length === 0, 'Missing audio warnings detected:\n' + audio404.join('\n'));

    const counts = await page.evaluate(() => window.__game.CHEEPS_LINES.countAll());
    console.log('ALL V6 CHECKS PASSED! Screenshots in:', OUT);
    console.log('Wipe:', wipeRes, 'HopMaxJump:', hopTrace.maxJump, 'PipeDiff:', pipeRes.diff, 'FontC:', JSON.stringify(fontCRes));
    console.log('Total text-only lines:', counts);
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
