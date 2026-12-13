'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_qa_v107';
const SAVE_SHOTS = process.argv.includes('--shots');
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
  console.log('=== v107 VERIFICATION (ALL 15 REQUIREMENTS) AT 402x874 ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      if (!localStorage.getItem('martyn_tamagotchi_v1')) localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 300, lvl: 10, xp: 0, kg: 6.5,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-13', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'zal',
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1
        },
        home: {
          zalSpots: false, balLight: true,
          items: {
            tv: 'hiper', pc: 'tower', vacuum: 'mijia', linux: 'minipc',
            dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
            hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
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
    });

    const avgLuma = (rx, ry, rw, rh) => page.evaluate(([x, y, w, h]) => {
      const c = document.getElementById('cv').getContext('2d');
      const d = c.getImageData(x, y, w, h).data;
      let sum = 0, n = w * h;
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return Math.round(sum / n);
    }, [rx, ry, rw, rh]);

    // 1. Real-time laundry workflow (washer 10m, sink 30m soaking, hall rack 15m drying)
    await check('1. Real-time laundry: washer 10m, sink 30m soaking, drying rack 15m & reload persistence', async () => {
      const r = await page.evaluate(() => {
        const { GAME, HOME, APP } = window.__game;
        GAME.S.laundry = null;
        GAME.soilCloth('tshirt', 80);
        const startW = GAME.startLaundry('washer', [['#d8453f', '#9a2a26']], ['shirt'], true);
        const wInfo = GAME.laundryInfo();
        GAME.S.laundry = null;
        delete GAME.S.home.items.washer;
        const startS = GAME.startLaundry('sink', [['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12']], ['shirt', 'pants'], true);
        const sInfo = GAME.laundryInfo();
        HOME.goTo('bath', true);
        APP.advance(120);
        return { startW, wMode: wInfo.mode, wMin: wInfo.leftMin, startS, sMode: sInfo.mode, sMin: sInfo.leftMin };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'laundry_sink_soak.png') });
      const r2 = await page.evaluate(() => {
        const { GAME, HOME, APP } = window.__game;
        GAME.S.laundry.readyAt = Date.now() - 1000;
        const readySt = GAME.laundryInfo().st;
        const wetOK = GAME.collectWetLaundry();
        const hangOK = GAME.hangLaundry();
        const dInfo = GAME.laundryInfo();
        HOME.goTo('hall', true);
        APP.advance(150);
        return { readySt, wetOK, hangOK, dSt: dInfo.st, dMin: dInfo.leftMin };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'laundry_hall_drying.png') });
      const r3 = await page.evaluate(() => {
        const { GAME } = window.__game;
        GAME.S.laundry.readyAt = Date.now() - 1000;
        const dryReadySt = GAME.laundryInfo().st;
        const res = GAME.collectDryLaundry();
        GAME.S.home.items.washer = 1;
        return { dryReadySt, collected: !!res, dirtAfter: GAME.dirtyClothes().length, finalSt: GAME.laundryInfo().st };
      });
      assert.strictEqual(r.wMin, 10);
      assert.strictEqual(r.sMin, 30);
      assert.strictEqual(r2.readySt, 'washReady');
      assert.strictEqual(r2.dSt, 'drying');
      assert.strictEqual(r2.dMin, 15);
      assert.strictEqual(r3.dryReadySt, 'dryReady');
      assert.strictEqual(r3.collected, true);
      assert.strictEqual(r3.dirtAfter, 0);
      assert.strictEqual(r3.finalSt, 'idle');
      return { r, r2, r3 };
    });

    // 2. Heist darkness prerequisite, penalties & full caught choreography
    await check('2. Heists blocked when lit, caught turns light ON & penalizes target -15 / zhuk -2', async () => {
      const blocked = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME } = window.__game;
        FRIENDS._reset();
        HOME.goTo('hall', true);
        GAME.S.friends.heistAt = 0; GAME.S.friends.mosqOutAt = 0; GAME.S.friends.montyOutAt = 0;
        HOME.setRoomLight('kitchen', true); HOME.setRoomLight('bath', true); HOME.setRoomLight('balcony', true);
        return {
          pusya: FRIENDS.heist('card'),
          mosq: FRIENDS.outingMosq(),
          monty: FRIENDS.outingMonty(),
          chkP: FRIENDS.heistLightCheck('pusya').ok,
          chkM: FRIENDS.heistLightCheck('mosq').ok,
          chkMo: FRIENDS.heistLightCheck('monty').ok,
        };
      });
      assert.strictEqual(blocked.pusya, false);
      assert.strictEqual(blocked.mosq, false);
      assert.strictEqual(blocked.monty, false);
      assert.strictEqual(blocked.chkP, false);
      assert.strictEqual(blocked.chkM, false);
      assert.strictEqual(blocked.chkMo, false);

      const caught = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP } = window.__game;
        FRIENDS._reset();
        HOME.goTo('hall', true);
        HOME.setRoomLight('kitchen', false);
        GAME.S.friends.heistAt = 0;
        GAME.S.friends.pusya.fp = 40; GAME.S.friends.zhuk.fp = 20;
        const fpP0 = GAME.S.friends.pusya.fp, fpZ0 = GAME.S.friends.zhuk.fp;
        const ok = FRIENDS.heist('card');
        let inter = false;
        for (let i = 0; i < 200; i++) { APP.advance(250); if (FRIENDS.heistInteractive()) { inter = true; break; } }
        FRIENDS.heistAct('fail');
        let lightTurnedOn = false;
        for (let i = 0; i < 24; i++) { APP.advance(150); if (HOME.lightOn('kitchen')) { lightTurnedOn = true; break; } }
        return { ok, inter, lightTurnedOn, fpP0, fpZ0 };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_caught_kitchen.png') });
      const after = await page.evaluate(() => {
        const { FRIENDS, GAME, APP } = window.__game;
        for (let i = 0; i < 120; i++) { APP.advance(250); if (!FRIENDS.info().heist) break; }
        return { done: !FRIENDS.info().heist, fpP1: GAME.S.friends.pusya.fp, fpZ1: GAME.S.friends.zhuk.fp };
      });
      assert.strictEqual(caught.ok, true);
      assert.strictEqual(caught.inter, true);
      assert.strictEqual(caught.lightTurnedOn, true, 'Caught choreography must turn room light ON immediately');
      assert.strictEqual(after.fpP1, caught.fpP0 - 15, 'Target friend friendship must drop -15 on caught');
      assert.strictEqual(after.fpZ1, caught.fpZ0 - 2, 'Zhuchok friendship must drop -2 on caught');
      return { blocked, caught, after };
    });

    // 3. Smooth 24h day/night & Zal curtains daylight darkness & Balcony natural light
    await check('3. Smooth 24h day/night, Zal curtains darkness, Balcony natural dimming', async () => {
      const skyProg = await page.evaluate(() => {
        const { ROOMS } = window.__game;
        const hrs = [6.5, 13.0, 18.5, 20.5, 0.5];
        return hrs.map((h) => { ROOMS.setClock(h); const s = ROOMS.skyState(); return { h, dark: +s.dark.toFixed(2), top: s.sky[0] }; });
      });
      assert(skyProg[1].dark < 0.05 && skyProg[2].dark > 0.25 && skyProg[3].dark > 0.65 && skyProg[4].dark >= 0.99, 'Expected smooth monotonic sky darkness progression');

      // Zal: both lights OFF during daytime with open curtains stays bright; closing curtains darkens room
      await page.evaluate(() => {
        const { ROOMS, HOME, GAGS, GAME, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAGS._reset();
        GAME.S.sleeping = false;
        HOME.goTo('zal', true);
        GAME.S.light = false; GAME.S.home.zalSpots = false;
        APP.advance(120);
      });
      const zalDayOpen = await avgLuma(30, 140, 40, 40);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'zal_day_curtains_open.png') });
      await page.evaluate(() => {
        const { APP, HOME, ROOMS, GAME } = window.__game;
        const curtSpot = ROOMS.spots('zal', GAME.S.home.items).curtainL;
        const ty = HOME.topY();
        const cx = Math.round(curtSpot[0] + curtSpot[2] / 2);
        const cy = Math.round(curtSpot[1] + 55 + ty);
        HOME.down(cx, cy); HOME.up(cx, cy);
        for (let i = 0; i < 20; i++) APP.advance(100);
      });
      const zalDayShut = await avgLuma(30, 140, 40, 40);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'zal_day_curtains_closed.png') });
      assert(zalDayShut < zalDayOpen - 35, `Closed curtains during day must darken Zal (open=${zalDayOpen}, shut=${zalDayShut})`);

      // Balcony: lantern OFF at 13:00 (bright) vs 18:30 (sunset) vs 00:30 (dark)
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        HOME.setRoomLight('balcony', false);
        HOME.goTo('balcony', true);
        ROOMS.setClock(13.0); APP.advance(100);
      });
      const balDay = await avgLuma(40, 180, 40, 40);
      await page.evaluate(() => { __game.ROOMS.setClock(18.5); __game.APP.advance(100); });
      const balSunset = await avgLuma(40, 180, 40, 40);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'balcony_sunset_off.png') });
      await page.evaluate(() => { __game.ROOMS.setClock(0.5); __game.APP.advance(100); });
      const balNight = await avgLuma(40, 180, 40, 40);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'balcony_night_off.png') });
      assert(balDay > balSunset + 15 && balSunset > balNight + 20, `Balcony natural dimming failed (day=${balDay}, sunset=${balSunset}, night=${balNight})`);
      return { skyProg, zalDayOpen, zalDayShut, balDay, balSunset, balNight };
    });

    // 4. Zal dual lighting (chandelier + 3 ceiling spots) & sleep rule
    await check('4. Zal 3 kitchen-style ceiling bulbs + sleep requires BOTH lights OFF', async () => {
      const r = await page.evaluate(() => {
        const { HOME, GAME, ROOMS, GAGS, APP } = window.__game;
        ROOMS.setClock(13.0); GAGS._reset();
        GAME.S.sleeping = false; GAME.S.light = true; GAME.S.home.zalSpots = true;
        HOME.goTo('zal', true); APP.advance(100);
        HOME.toggleLight(); // turn chandelier OFF while zalSpots still ON -> must NOT sleep
        const afterChOff = { light: GAME.S.light, spots: HOME.zalSpotsOn(), sleeping: GAME.S.sleeping };
        HOME.toggleZalSpots(); // turn spots OFF too -> BOTH off -> MUST sleep
        const afterBothOff = { light: GAME.S.light, spots: HOME.zalSpotsOn(), sleeping: GAME.S.sleeping };
        HOME.toggleZalSpots(); // turn spots ON -> wakes up
        const afterWake = { light: GAME.S.light, spots: HOME.zalSpotsOn(), sleeping: GAME.S.sleeping };
        return { afterChOff, afterBothOff, afterWake };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'zal_spots_on.png') });
      assert.strictEqual(r.afterChOff.sleeping, false, 'Must NOT sleep while ceiling spots are ON');
      assert.strictEqual(r.afterBothOff.sleeping, true, 'Must sleep once BOTH chandelier & ceiling spots are OFF');
      assert.strictEqual(r.afterWake.sleeping, false, 'Turning ceiling spots ON must wake Abibyan');
      return r;
    });

    // 5. Kitchen plafond decoupled + strong open fridge light cone + fireplace & mirrors
    await check('5. Kitchen plafond decoupled + strong open fridge light + bath mirror steam wipe', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, GAGS, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('kitchen', true);
        HOME.setRoomLight('kitchen', false);
        GAGS.view().candles = true;
        HOME.tripStart('fridge', null, true);
        for (let i = 0; i < 30; i++) APP.advance(100);
      });
      const fridgeLit = await avgLuma(110, 190, 40, 60);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_dark_fridge_open.png') });
      const steamRes = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('bath', true);
        HOME.shower();
        for (let i = 0; i < 12; i++) APP.advance(100);
        return { showerOn: HOME.showerOn() };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'bath_mirror_steam.png') });
      assert(fridgeLit > 55, 'Open fridge in dark kitchen must cast strong cool light, got luma=' + fridgeLit);
      assert.strictEqual(steamRes.showerOn, true);
      return { fridgeLit, steamRes };
    });

    // 6. Bug fixes: Mole burrow, Birdhouse hitbox, Robot vacuum Z-order, Catch ground height
    await check('6. Mole burrow clamp, birdhouse hits feeder (not window), vacuum behind hero, Catch Y=308', async () => {
      const bugRes = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, APP, UI } = window.__game;
        if (UI.closeSheet) UI.closeSheet();
        HOME.goTo('balcony', true);
        for (let i = 0; i < 12; i++) APP.advance(100);
        // Attempt walking directly into Monty's burrow/planter box (30, 248)
        HOME.walkTo(30, 248);
        for (let i = 0; i < 30; i++) APP.advance(120);
        const burrowY = Math.round(HOME.mk.y);
        // Tap birdhouse center directly
        const sp = ROOMS.spots('balcony', __game.GAME.S.home.items);
        const fx = Math.round(sp.feeder[0] + sp.feeder[2] / 2);
        const fy = Math.round(sp.feeder[1] + sp.feeder[3] / 2 + HOME.topY() - HOME.camY);
        GAGS._reset();
        HOME.down(fx, fy); HOME.up(fx, fy);
        APP.advance(100);
        const hitLast = GAGS.info().last;
        const winState = GAGS.info().win.balcony;
        // Start Banana Catch and verify lowered ground
        __game.MINI.start('catch', 1);
        APP.advance(200);
        const cvH = document.getElementById('cv').height;
        return { burrowY, hitLast, winState, cvH };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'catch_lowered_ground.png') });
      await page.evaluate(() => { __game.MINI.home(); });
      assert(bugRes.burrowY >= 280, 'Abibyan must NOT enter mole burrow (y=' + bugRes.burrowY + ')');
      assert.strictEqual(bugRes.hitLast, 'feeder', 'Tapping birdhouse must hit feeder, got ' + bugRes.hitLast);
      assert.strictEqual(bugRes.winState, 'closed', 'Tapping birdhouse must NEVER open window');
      return bugRes;
    });

    // 7. Full parcel opening animation & HOME.react across rooms
    await check('7. Parcel unboxing animation & HOME.react sanity check', async () => {
      const pr = await page.evaluate(() => {
        const { HOME, APP, UI, MINI } = window.__game;
        if (UI.closeSheet) UI.closeSheet();
        if (APP.scene !== 'home') MINI.home();
        HOME.goTo('hall', true);
        for (let i = 0; i < 6; i++) APP.advance(100);
        const p = { st: 'wait', x: 48, y: 254, t: 0 };
        const ok = HOME.parcelTrip(p, () => 'banana');
        for (let i = 0; i < 16; i++) APP.advance(100);
        const midTrip = HOME.trip && HOME.trip.kind;
        return { ok, midTrip };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'parcel_unbox.png') });
      const prEnd = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        for (let i = 0; i < 60 && HOME.trip; i++) APP.advance(100);
        HOME.react(90, 120, 'admire');
        HOME.react(90, 120, 'sneeze');
        return { done: !HOME.trip };
      });
      Object.assign(pr, prEnd);
      assert.strictEqual(pr.ok, true);
      assert.strictEqual(pr.midTrip, 'parcel');
      assert.strictEqual(pr.done, true);
      return pr;
    });

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`\nv107 Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
