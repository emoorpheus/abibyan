'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const QA_DIR = '/tmp/abibyan_v111_qa';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

function makeContactStrip(frames, outName) {
  if (!SAVE_SHOTS || !frames.length) return;
  const outPath = path.join(QA_DIR, outName);
  const py = `
import sys
from PIL import Image
imgs = [Image.open(p) for p in sys.argv[2:]]
w = sum(im.width for im in imgs)
h = max(im.height for im in imgs)
out = Image.new('RGB', (w, h))
x = 0
for im in imgs:
    out.paste(im, (x, 0))
    x += im.width
out.save(sys.argv[1])
`;
  execFileSync('python3', ['-c', py, outPath, ...frames]);
  for (const f of frames) { try { fs.unlinkSync(f); } catch (e) {} }
}

(async () => {
  console.log('=== v111 FULL AUDIT FIX VERIFICATION AT 402x874 ===');
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    const ctx = await pw.newMobileContext(browser, { deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    await page.addInitScript(pw.safeStandaloneScript());
    await page.addInitScript(() => {
      if (!localStorage.getItem('martyn_tamagotchi_v1')) localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 300, lvl: 10, xp: 0, kg: 6.5,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-14', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'zal',
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1, disco: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1
        },
        home: {
          zalSpots: true, balLight: true, balLightBot: true,
          items: {
            tv: 'hiper', pc: 'tower', vacuum: 'mijia', linux: 'minipc',
            dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
            hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1, disco: 1,
            duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
            hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
            guitar: 1, soundbar: 1, switch2: 1, ps5: 1
          }
        },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.GAME && window.__game.FRIENDS, null, { timeout: 20000 });
    await page.evaluate(() => {
      __game.AUDIO.init();
      if (__game.ROUTINE) __game.ROUTINE.off = true;
      while (__game.UI.hasModal()) __game.UI.closeModal();
      __game.ROOMS.setClock(13.0);
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
    });

    const avgLuma = async (x, y, w, h) => page.evaluate(([x0, y0, w0, h0]) => {
      const cv = document.getElementById('cv'), ctx0 = cv.getContext('2d');
      const d = ctx0.getImageData(x0, y0, w0, h0).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return Math.round((s / (d.length / 4)) * 100) / 100;
    }, [x, y, w, h]);

    // 1. P0: drawFrog full animation with zero ReferenceError
    await check('1. P0: drawFrog runs full animation without ctx ReferenceError', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP, GAGS } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('bath', true);
        HOME.setRoomLight('bath', true);
        const sp = ROOMS.spots('bath', GAME.S.home.items);
        GAGS.hit('bath', sp.duck[0] + 5, sp.duck[1] + 5, false).fn();
        for (let i = 0; i < 4; i++) APP.advance(60); // 0.24s -> inside 0.16 < k < 0.35
      });
      if (SAVE_SHOTS) {
        const p0 = path.join(QA_DIR, '_frog0.png');
        await page.screenshot({ path: p0 });
        await page.evaluate(() => {
          const { HOME, ROOMS, GAME, APP, GAGS } = window.__game;
          HOME.goTo('zal', true);
          const sp = ROOMS.spots('zal', GAME.S.home.items);
          GAGS.hit('zal', sp.commode_fan[0] + 6, sp.commode_fan[1] + 6, false).fn();
          APP.advance(120);
        });
        const p1 = path.join(QA_DIR, '_fan1.png');
        await page.screenshot({ path: p1 });
        makeContactStrip([p0, p1], 'v111_frog_and_fan_strip.png');
      }
      await page.evaluate(() => { for (let i = 0; i < 20; i++) __game.APP.advance(80); });
      assert.strictEqual(errors.length, 0, 'Errors: ' + errors.join('; '));
      return { ok: true };
    });

    // 2. P0: catchUp() idempotency + clampClock() oven/laundry clamping
    await check('2. P0: catchUp() updates S.last (no double drain) & clampClock() clamps future oven/laundry', async () => {
      const res = await page.evaluate(() => {
        const { GAME } = window.__game;
        const now = Date.now();
        GAME.S.st.food = 90;
        GAME.S.last = now - 3600e3;
        GAME.catchUp();
        const food1 = GAME.S.st.food;
        const lastUpdated = Math.abs(Date.now() - GAME.S.last) < 2000;
        GAME.catchUp();
        const food2 = GAME.S.st.food;

        GAME.S.oven = { id: 'roast', startAt: now + 9e8, readyAt: now + 9e8 };
        GAME.S.laundry = { st: 'drying', mode: 'washer', startAt: now + 9e8, readyAt: now + 9e8 };
        GAME.catchUp();
        const ovenClamped = GAME.S.oven.startAt <= Date.now() && GAME.S.oven.readyAt <= Date.now() + GAME.OVEN_MS + 1000;
        const laundryClamped = GAME.S.laundry.startAt <= Date.now() && GAME.S.laundry.readyAt <= Date.now() + GAME.DRY_MS + 1000;
        GAME.S.oven = null;
        GAME.S.laundry = null;
        GAME.S.st.food = 90;
        return { food1, food2, lastUpdated, ovenClamped, laundryClamped };
      });
      assert.strictEqual(res.lastUpdated, true);
      assert(res.food1 < 90, 'First catchUp should drain food');
      assert.strictEqual(res.food1, res.food2, 'Second catchUp must not drain again');
      assert.strictEqual(res.ovenClamped, true);
      assert.strictEqual(res.laundryClamped, true);
      return res;
    });

    // 3. P0: Sink laundry + buying washer mid-soak does NOT soft-lock
    await check('3. P0: Buying washing machine mid-sink-soak keeps sink laundry collectible', async () => {
      const res = await page.evaluate(() => {
        const { GAME, GAGS, HOME, APP } = window.__game;
        GAME.S.laundry = null;
        GAME.S.home.items.washer = 0;
        GAME.soilCloth('tshirt', 80);
        HOME.goTo('bath', true);
        GAME.startLaundry('sink', [['#e8504a', '#ff8a7a']], ['shirt'], true);
        // Player buys washer while clothes are soaking in sink!
        GAME.S.home.items.washer = 1;
        GAME.S.laundry.readyAt = Date.now() - 1000;
        GAGS.sinkTap({}, GAME.S.home.items);
        for (let i = 0; i < 60 && HOME.trip; i++) APP.advance(100);
        const stAfter = GAME.laundryInfo().st;
        GAME.S.laundry = null;
        return { stAfter };
      });
      assert.strictEqual(res.stAfter, 'wet');
      return res;
    });

    // 4. P0: Room-leave safety (knob held, rack held, parcel open/doorbell)
    await check('4. P0: Room-leave cleans up knob held, rack held, parcel open & doorbell pending', async () => {
      const res = await page.evaluate(() => {
        const { GAGS, HOME, GAME, APP } = window.__game;
        GAGS._reset();
        HOME.goTo('zal', true);
        GAGS.view().knob.st = 'held';
        HOME.goTo('hall', true);
        const knobAfterLeave = GAGS.view().knob.st;

        GAGS.rackSet(0.7, false); // rack.held = true
        const rackBefore = GAGS.view().rack.held;
        HOME.goTo('zal', true);
        const rackAfterLeave = GAGS.view().rack.held;

        // Bell doorbell rollback if left early
        HOME.goTo('hall', true);
        GAME.S.gags.parcel = '';
        const hsp = window.__game.ROOMS.spots('hall', GAME.S.home.items);
        const bellHit = GAGS.hit('hall', hsp.front[0] + hsp.front[2] / 2, hsp.front[1] + hsp.front[3] / 2, true);
        bellHit.fn(); // triggers bell -> sets parcel pending
        HOME.goTo('zal', true);
        APP.advance(1500);
        const parcelRolledBack = GAME.S.gags.parcel === '';
        return { knobAfterLeave, rackBefore, rackAfterLeave, parcelRolledBack };
      });
      assert.strictEqual(res.knobAfterLeave, 'on');
      assert.strictEqual(res.rackBefore, true);
      assert.strictEqual(res.rackAfterLeave, false);
      assert.strictEqual(res.parcelRolledBack, true);
      return res;
    });

    // 5. P0/P1: Zal dual-light sleep restore + daytime monotony + smooth 24h Balcony curve
    await check('5. P0/P1: Zal dual-light sleep restore, daytime monotony & smooth 24h Balcony curve', async () => {
      const res = await page.evaluate(() => {
        const { HOME, GAME, ROOMS, APP } = window.__game;
        GAME.S.room = 'zal';
        GAME.S.light = false;
        GAME.S.home.zalSpots = true;
        GAME.S.sleeping = false;
        HOME.init();
        const sleepWithSpotsOn = GAME.S.sleeping;

        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        GAME.S.light = true; GAME.S.home.zalSpots = true;
        APP.advance(60);
        return { sleepWithSpotsOn };
      });
      assert.strictEqual(res.sleepWithSpotsOn, false, 'Must not sleep when zalSpots are ON');

      const z2 = await avgLuma(40, 150, 100, 100);
      const z2p = SAVE_SHOTS ? path.join(QA_DIR, '_z2.png') : null;
      if (z2p) await page.screenshot({ path: z2p });

      await page.evaluate(() => { __game.GAME.S.home.zalSpots = false; __game.APP.advance(60); });
      const z1 = await avgLuma(40, 150, 100, 100);
      const z1p = SAVE_SHOTS ? path.join(QA_DIR, '_z1.png') : null;
      if (z1p) await page.screenshot({ path: z1p });

      await page.evaluate(() => { __game.GAME.S.light = false; __game.APP.advance(60); });
      const z0 = await avgLuma(40, 150, 100, 100);
      const z0p = SAVE_SHOTS ? path.join(QA_DIR, '_z0.png') : null;
      if (z0p) await page.screenshot({ path: z0p });
      if (SAVE_SHOTS) makeContactStrip([z2p, z1p, z0p], 'v111_zal_day_lights_strip.png');
      assert(z2 >= z1 && z1 >= z0, `Zal daytime must be monotonic (2=${z2}, 1=${z1}, 0=${z0})`);

      // Smooth 24h Balcony curve (lanterns OFF)
      await page.evaluate(() => {
        const { HOME } = window.__game;
        HOME.goTo('balcony', true);
        HOME.setRoomLight('balcony', false);
      });
      const hours = [6.5, 7.5, 8.5, 10.0, 13.0, 15.5, 17.0, 18.0, 19.0, 20.0, 21.0, 22.0, 23.5];
      const curve = [];
      const stripFrames = [];
      const shotHours = new Set([7.5, 13.0, 17.0, 19.0, 23.5]);
      for (const hr of hours) {
        await page.evaluate((h) => { __game.ROOMS.setClock(h); __game.APP.advance(60); }, hr);
        const l = await avgLuma(40, 200, 100, 80);
        curve.push({ hr, l });
        if (SAVE_SHOTS && shotHours.has(hr)) {
          const fp = path.join(QA_DIR, `_b_${hr}.png`);
          await page.screenshot({ path: fp });
          stripFrames.push(fp);
        }
      }
      if (SAVE_SHOTS) makeContactStrip(stripFrames, 'v111_balcony_24h_strip.png');
      let maxJump = 0;
      for (let i = 1; i < curve.length; i++) maxJump = Math.max(maxJump, Math.abs(curve[i].l - curve[i - 1].l));
      assert(maxJump <= 18, `Discontinuous jump in 24h balcony lighting: maxJump=${maxJump}, curve=${JSON.stringify(curve)}`);
      return { z2, z1, z0, maxJump };
    });

    // 6. P1: Kitchen wall_clock & Balcony flamingo hitboxes + commode_fan anim
    await check('6. P1: Kitchen wall_clock top half, Balcony flamingo head, & commode_fan anim', async () => {
      const res = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, GAME, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAGS._reset();
        HOME.goTo('kitchen', true);
        APP.advance(60);
        const ksp = ROOMS.spots('kitchen', GAME.S.home.items);
        const kx = ksp.wall_clock[0] + 10, ky = ksp.wall_clock[1] + 4;
        const kHit = GAGS.hit('kitchen', kx, ky, true) || GAGS.hit('kitchen', kx, ky, false);
        kHit.fn();
        const kLast = GAGS.info().last;

        HOME.goTo('balcony', true);
        APP.advance(60);
        const bsp = ROOMS.spots('balcony', GAME.S.home.items);
        const bx = bsp.flamingo[0] + 8, by = bsp.flamingo[1] + 6;
        const bHit = GAGS.hit('balcony', bx, by, true) || GAGS.hit('balcony', bx, by, false);
        bHit.fn();
        const bLast = GAGS.info().last;

        HOME.goTo('zal', true);
        APP.advance(60);
        const zsp = ROOMS.spots('zal', GAME.S.home.items);
        const fx = zsp.commode_fan[0] + 6, fy = zsp.commode_fan[1] + 6;
        (GAGS.hit('zal', fx, fy, true) || GAGS.hit('zal', fx, fy, false)).fn();
        APP.advance(100);
        const fanAnim = GAGS.view().commodeFan;
        return { kLast, bLast, fanAnim };
      });
      assert.strictEqual(res.kLast, 'wall_clock');
      assert.strictEqual(res.bLast, 'flamingo');
      assert(res.fanAnim > 0, 'commode_fan animation should activate');
      return res;
    });

    // 7. P0: iOS contextmenu allowlist on .mbox .photo & <input>
    await check('7. P0: contextmenu allowed on .mbox .photo and <input>, prevented on #cv', async () => {
      const res = await page.evaluate(() => {
        const { UI } = window.__game;
        const w = UI.modal('<h2>Тест</h2><img class="photo" id="t-ph" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="><input id="t-in" value="x">', { dismiss: true });
        const phEv = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        const inEv = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        const cvEv = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        document.getElementById('t-ph').dispatchEvent(phEv);
        document.getElementById('t-in').dispatchEvent(inEv);
        document.getElementById('cv').dispatchEvent(cvEv);
        UI.closeModal(w);
        return { phCanceled: phEv.defaultPrevented, inCanceled: inEv.defaultPrevented, cvCanceled: cvEv.defaultPrevented };
      });
      assert.strictEqual(res.phCanceled, false, '.mbox .photo must allow native iOS contextmenu');
      assert.strictEqual(res.inCanceled, false, 'input must allow native iOS contextmenu');
      assert.strictEqual(res.cvCanceled, true, '#cv must prevent contextmenu');
      return res;
    });

    // 8. P0/P1/P2: Active heist navigation guard, AFK heist disabled, coin penalty event, GPU heist HUD
    await check('8. P0/P1/P2: Heist blocks go(), cleans up on leaveRoom(), GPU scaleX HUD & coin event', async () => {
      const res = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, ROUTINE, APP, UI } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.heistAt = 0;
        const routineHeistOk = ROUTINE.FREE.find((f) => f.id === 'heist').ok();

        let coinEvt = 0, activeEvt = true;
        GAME.on((ev, d) => { if (activeEvt && ev === 'coins' && d && d.why === 'heist_penalty') coinEvt += d.n; });
        GAME.S.coins = 20;
        GAME.applyHeistPenalty(4, 'banana');
        activeEvt = false;

        HOME.goTo('hall', true);
        HOME.setRoomLight('kitchen', false);
        APP.advance(100);
        FRIENDS.heist('test');
        for (let i = 0; i < 300; i++) {
          APP.advance(150);
          if (FRIENDS.heistState()) break;
        }
        const activeBefore = !!FRIENDS.heistState();
        const roomDuring = HOME.room;
        HOME.go(1); // must be blocked during active heist
        const roomAfterGo = HOME.room;
        const pTransform = document.querySelector('#heist-ui .hi-pfill') ? document.querySelector('#heist-ui .hi-pfill').style.transform : '';
        const hasCachedRefs = !!(document.getElementById('heist-ui') && document.getElementById('heist-ui')._r);
        return { routineHeistOk, coinEvt, activeBefore, roomDuring, roomAfterGo, pTransform, hasCachedRefs };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v111_heist_hud.png') });
      const afterLeave = await page.evaluate(() => {
        const { HOME, FRIENDS, APP } = window.__game;
        HOME.goTo('hall', true);
        APP.advance(100);
        const activeAfterLeave = !!FRIENDS.heistState();
        const zhuk = FRIENDS.info().here.find((f) => f.id === 'zhuk');
        return { activeAfterLeave, zhukMode: zhuk && zhuk.mode };
      });
      assert.strictEqual(res.routineHeistOk, false);
      assert.strictEqual(res.coinEvt, -4);
      assert.strictEqual(res.activeBefore, true);
      assert.strictEqual(res.roomAfterGo, res.roomDuring, 'HOME.go() must be blocked during active heist');
      assert(res.pTransform.startsWith('scaleX('), 'Heist bar must use GPU scaleX transform');
      assert.strictEqual(res.hasCachedRefs, true);
      assert.strictEqual(afterLeave.activeAfterLeave, false);
      assert.strictEqual(afterLeave.zhukMode, 'home');
      return { ...res, ...afterLeave };
    });

    // 9. P1/P2: SEASONS.thumb preserves timers, Race render side-effect free, Stack 60Hz/120Hz, Space smooth beacon/flag
    await check('9. P1/P2: SEASONS.thumb timer safety, Race render purity, Stack 60/120Hz, Space', async () => {
      const res = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        SEASONS._V.fast = 1.5;
        SEASONS.thumb('halloween');
        const fastKept = SEASONS._V.fast;

        MINI.start('stack', 1);
        for (let i = 0; i < 60; i++) APP.advance(16);
        const st60 = MINI.G.st();
        for (let i = 0; i < 120; i++) APP.advance(8);
        const st120 = MINI.G.st();
        MINI.home();

        MINI.start('race', 1);
        APP.advance(100);
        const beforeFx = MINI.fx.list.length;
        const c = document.createElement('canvas'); c.width = 180; c.height = 391;
        MINI.render(c.getContext('2d'));
        const afterFx = MINI.fx.list.length;
        MINI.home();
        return { fastKept, st60Phase: st60.phase, st120Phase: st120.phase, beforeFx, afterFx };
      });
      assert.strictEqual(res.fastKept, 1.5);
      assert.strictEqual(res.st60Phase, 'aim');
      assert.strictEqual(res.st120Phase, 'aim');
      assert.strictEqual(res.afterFx, res.beforeFx, 'Race render() must spawn 0 particles');

      if (SAVE_SHOTS) {
        await page.evaluate(() => { __game.MINI.start('race', 1); __game.APP.advance(120); });
        const f0 = path.join(QA_DIR, '_race0.png');
        await page.screenshot({ path: f0 });
        await page.evaluate(() => { __game.MINI.home(); __game.MINI.start('space', 1); __game.APP.advance(120); });
        const f1 = path.join(QA_DIR, '_space1.png');
        await page.screenshot({ path: f1 });
        makeContactStrip([f0, f1], 'v111_race_space_strip.png');
        await page.evaluate(() => { __game.MINI.home(); });
      }
      return res;
    });

    // Absorbed from verify_v107.js: birdhouse tap hits feeder (never opens window) & parcelTrip unboxing
    await check('10. Birdhouse tap hits feeder (not window) & HOME.parcelTrip unboxing', async () => {
      const birdRes = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, GAME, APP, UI } = window.__game;
        if (UI.closeSheet) UI.closeSheet();
        HOME.goTo('balcony', true);
        for (let i = 0; i < 6; i++) APP.advance(100);
        const sp = ROOMS.spots('balcony', GAME.S.home.items);
        const fx = Math.round(sp.feeder[0] + sp.feeder[2] / 2);
        const fy = Math.round(sp.feeder[1] + sp.feeder[3] / 2 + HOME.topY() - HOME.camY);
        GAGS._reset();
        HOME.down(fx, fy); HOME.up(fx, fy);
        APP.advance(100);
        return { hitLast: GAGS.info().last, winState: GAGS.info().win.balcony };
      });
      assert.strictEqual(birdRes.hitLast, 'feeder', 'Tapping birdhouse must hit feeder, got ' + birdRes.hitLast);
      assert.strictEqual(birdRes.winState, 'closed', 'Tapping birdhouse must NEVER open window');

      const pr = await page.evaluate(() => {
        const { HOME, APP, UI } = window.__game;
        if (UI.closeSheet) UI.closeSheet();
        HOME.goTo('hall', true);
        for (let i = 0; i < 6; i++) APP.advance(100);
        const p = { st: 'wait', x: 48, y: 254, t: 0 };
        const ok = HOME.parcelTrip(p, () => 'banana');
        for (let i = 0; i < 16; i++) APP.advance(100);
        const midTrip = HOME.trip && HOME.trip.kind;
        for (let i = 0; i < 60 && HOME.trip; i++) APP.advance(100);
        return { ok, midTrip, done: !HOME.trip };
      });
      assert.strictEqual(pr.ok, true);
      assert.strictEqual(pr.midTrip, 'parcel');
      assert.strictEqual(pr.done, true);
      return { birdRes, pr };
    });

    // Absorbed from verify_v109.js: fallen radiator knob (y === 242) non-overlap & tap priority + repair, and room-entry squish
    await check('11. Fallen radiator knob (y===242) non-overlap, tap priority & repair + room-entry spring squish', async () => {
      const knobRes = await page.evaluate(() => {
        const { HOME, GAGS, GAME, APP, ROOMS, FRIENDS, UI } = window.__game;
        FRIENDS._reset();
        while (UI.hasModal()) UI.closeModal();
        GAGS._reset();
        GAME.S.sleeping = false;
        GAME.S.light = true;
        GAME.S.home.zalSpots = true;
        GAME.S.home.items.switch2 = 1;
        GAME.S.home.items.ps5 = 1;
        const hadDuck = GAME.S.home.items.duck;
        GAME.S.home.items.duck = 0;
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        HOME.walkTo(36, 252);
        for (let i = 0; i < 30; i++) APP.advance(100);
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const ty = HOME.topY();
        const kx = sp.radiator[0] + sp.radiator[2] / 2, ky = sp.radiator[1] + sp.radiator[3] / 2 + ty;
        for (let i = 0; i < 7; i++) { HOME.down(kx, ky); HOME.up(kx, ky); APP.advance(80); }
        for (let i = 0; i < 80; i++) APP.advance(50);

        const kn = GAGS.view().knob;
        const sp2 = ROOMS.spots('zal', GAME.S.home.items);
        const r = sp2.knobFloor;
        const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
        const ov = (a, b) => !!(b && a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]);
        const overlapsSwitch2 = ov(r, sp2.switch2);
        const overlapsPs5 = ov(r, sp2.ps5);
        HOME.down(cx, cy + ty); HOME.up(cx, cy + ty);
        APP.advance(50);
        const tripKind = HOME.trip ? HOME.trip.kind : null;
        for (let i = 0; i < 120; i++) APP.advance(100);
        GAME.S.home.items.duck = hadDuck;
        return { floorY: Math.round(kn.y), overlapsSwitch2, overlapsPs5, tripKind, fixedSt: GAGS.view().knob.st };
      });
      assert.strictEqual(knobRes.floorY, 242);
      assert.strictEqual(knobRes.overlapsSwitch2, false, 'knobFloor must not overlap switch2');
      assert.strictEqual(knobRes.overlapsPs5, false, 'knobFloor must not overlap ps5');
      assert.strictEqual(knobRes.tripKind, 'knob', 'Tapping fallen knob must start knob repair trip, not console/guitar');
      assert.strictEqual(knobRes.fixedSt, 'on', 'Knob must screw back onto radiator');

      const squish = await page.evaluate(() => {
        const { HOME, ROOMS, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('hall', true);
        HOME.go(1);
        APP.advance(40);
        return { sx: HOME.mk.sx, sy: HOME.mk.sy };
      });
      assert(squish.sx !== 1 || squish.sy !== 1, 'Room entry should trigger spring squish');
      return { knobRes, squish };
    });

    assert.strictEqual(errors.length, 0, 'Zero console/page errors expected: ' + errors.join(' | '));
    console.log(`SUMMARY: ${passed} passed, ${failed} failed, ${errors.length} console errors`);
    if (failed > 0 || errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
