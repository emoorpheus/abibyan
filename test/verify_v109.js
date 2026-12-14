'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v109_qa';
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
  console.log('=== v109 VERIFICATION (ALL 5 TASKS) AT 402x874 ===');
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
          zalSpots: true, balLight: true,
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
      const now = Date.now();
      __game.GAME.S.friends.partyAt = now;
      __game.GAME.S.friends.visitAt = now;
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

    // 1. Task 1: Zhuchok failed heist recovery (Pusya + Moskit + interrupted)
    await check('1. Task 1: Zhuchok recovers cleanly to hook after failed heists', async () => {
      const res = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP, UI } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.heistAt = 0;
        GAME.S.friends.mosqOutAt = 0;
        GAME.S.friends.montyOutAt = 0;
        HOME.goTo('hall', true);
        HOME.setRoomLight('kitchen', false);
        HOME.setRoomLight('bath', false);
        HOME.setRoomLight('balcony', false);
        APP.advance(100);

        const waitHeistEnd = () => {
          let sawHGame = false;
          for (let i = 0; i < 600; i++) {
            APP.advance(150);
            if (FRIENDS.heistState()) sawHGame = true;
            const info = FRIENDS.info();
            if (!info.heist && !FRIENDS.busy() && i > 40) break;
          }
          for (let i = 0; i < 10; i++) APP.advance(100);
          return sawHGame;
        };

        // Fail Pusya heist (let heist timer expire naturally -> caught)
        const started1 = FRIENDS.heist('test');
        const sawHGame1 = waitHeistEnd();
        const zAfter1 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        // Fail Moskit heist
        GAME.S.friends.mosqOutAt = 0;
        const started2 = FRIENDS.outingMosq();
        const sawHGame2 = waitHeistEnd();
        const zAfter2 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        // Test manual room switch during caught sequence (Monty)
        GAME.S.friends.montyOutAt = 0;
        const started3 = FRIENDS.outingMonty();
        for (let i = 0; i < 300; i++) {
          APP.advance(150);
          if (FRIENDS.heistState()) {
            for (let j = 0; j < 110; j++) APP.advance(150); // wait into caught phase
            break;
          }
        }
        HOME.goTo('zal', true);
        APP.advance(100);
        HOME.goTo('hall', true);
        APP.advance(200);
        const zAfter3 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        // Verify subsequent heist launchable (turn kitchen light back off since Pusya turned it on when catching them)
        HOME.setRoomLight('kitchen', false);
        GAME.S.friends.heistAt = 0;
        const canLaunchNext = FRIENDS.heist('test');
        HOME.goTo('zal', true);
        HOME.goTo('hall', true);
        APP.advance(100);
        while (UI.hasModal()) UI.closeModal();
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';

        return {
          started1, sawHGame1, z1: zAfter1 || null,
          started2, sawHGame2, z2: zAfter2 || null,
          started3, z3: zAfter3 || null,
          canLaunchNext
        };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_zhuk_recovered_hall.png') });
      assert.strictEqual(res.started1 && res.sawHGame1, true, 'Pusya heist failed to start/run: ' + JSON.stringify(res));
      assert(res.z1 && (res.z1.mode === 'home' || res.z1.mode === 'guest'), 'Zhuchok must be back in hall after Pusya fail: ' + JSON.stringify(res.z1));
      assert.strictEqual(res.started2 && res.sawHGame2, true, 'Moskit heist failed to start/run: ' + JSON.stringify(res));
      assert(res.z2 && (res.z2.mode === 'home' || res.z2.mode === 'guest'), 'Zhuchok must be back in hall after Moskit fail: ' + JSON.stringify(res.z2));
      assert.strictEqual(res.started3, true, 'Monty heist failed to start: ' + JSON.stringify(res));
      assert(res.z3 && (res.z3.mode === 'home' || res.z3.mode === 'guest'), 'Zhuchok must be back in hall after interrupted Monty heist: ' + JSON.stringify(res.z3));
      assert.strictEqual(res.canLaunchNext, true, 'Subsequent heist must start cleanly: ' + JSON.stringify(res));
      return { z1: res.z1, z2: res.z2, z3: res.z3, canLaunchNext: res.canLaunchNext };
    });

    // 2. Task 2: Fallen radiator knob vs consoles priority
    await check('2. Task 2: Fallen radiator knob lands cleanly and wins tap priority over consoles', async () => {
      await page.evaluate(() => {
        const { HOME, GAGS, GAME, APP, ROOMS, FRIENDS, UI } = window.__game;
        FRIENDS._reset();
        const now = Date.now();
        GAME.S.friends.partyAt = now;
        GAME.S.friends.visitAt = now;
        while (UI.hasModal()) UI.closeModal();
        GAGS._reset();
        GAME.S.sleeping = false;
        GAME.S.light = true;
        GAME.S.home.zalSpots = true;
        GAME.S.home.items.switch2 = 1;
        GAME.S.home.items.ps5 = 1;
        GAME.S.home.items.guitar = 1;
        window.__hadDuck = GAME.S.home.items.duck;
        GAME.S.home.items.duck = 0;
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        HOME.walkTo(36, 252);
        for (let i = 0; i < 30; i++) APP.advance(100);
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const ty = Math.min(Math.max(0, document.getElementById('cv').height - 320), 70);
        const kx = sp.radiator[0] + sp.radiator[2] / 2, ky = sp.radiator[1] + sp.radiator[3] / 2 + ty;
        for (let i = 0; i < 7; i++) { HOME.down(kx, ky); HOME.up(kx, ky); APP.advance(80); }
        for (let i = 0; i < 80; i++) APP.advance(50);
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_zal_knob_floor_consoles.png') });
      const res = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, GAME, APP } = window.__game;
        const kn = GAGS.view().knob;
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const r = sp.knobFloor;
        const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
        const topY = Math.min(Math.max(0, document.getElementById('cv').height - 320), 70);
        const hitBefore = HOME.trip ? HOME.trip.kind : null;
        HOME.down(cx, cy + topY);
        HOME.up(cx, cy + topY);
        APP.advance(50);
        const tripKind = HOME.trip ? HOME.trip.kind : null;
        for (let i = 0; i < 120; i++) APP.advance(100);
        GAME.S.home.items.duck = window.__hadDuck;
        return {
          floorSt: kn.st,
          floorY: Math.round(kn.y),
          knobFloor: r,
          hitBefore,
          tripKind,
          fixedSt: GAGS.view().knob.st,
          overlapsSwitch2: !!(sp.switch2 && r[0] < sp.switch2[0] + sp.switch2[2] && r[0] + r[2] > sp.switch2[0] && r[1] < sp.switch2[1] + sp.switch2[3] && r[1] + r[3] > sp.switch2[1]),
          overlapsPs5: !!(sp.ps5 && r[0] < sp.ps5[0] + sp.ps5[2] && r[0] + r[2] > sp.ps5[0] && r[1] < sp.ps5[1] + sp.ps5[3] && r[1] + r[3] > sp.ps5[1]),
        };
      });
      assert.strictEqual(res.floorY, 256);
      assert.strictEqual(res.overlapsSwitch2, false, 'knobFloor must not overlap switch2');
      assert.strictEqual(res.overlapsPs5, false, 'knobFloor must not overlap ps5');
      assert.strictEqual(res.tripKind, 'knob', 'Tapping fallen knob must start knob repair trip, not console/guitar');
      assert.strictEqual(res.fixedSt, 'on', 'Knob must screw back onto radiator');
      return { floorY: res.floorY, tripKind: res.tripKind, fixedSt: res.fixedSt };
    });

    // 3. Task 3: Diffused lighting across all rooms (zero R.cone calls)
    await check('3. Task 3: Zero R.cone calls & soft diffused lighting across Zal, Kitchen, Hall, Bath', async () => {
      for (const f of ['src/zal.js', 'src/kitchen.js', 'src/hall.js', 'src/bath.js', 'src/balcony.js']) {
        const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
        assert(!txt.includes('R.cone('), `${f} must not call R.cone(`);
        if (f !== 'src/bath.js') assert(txt.includes('R.diffuse('), `${f} must use R.diffuse(`);
      }

      // Zal night: both ON vs spots only vs both OFF
      await page.evaluate(() => {
        const { HOME, GAME, ROOMS, APP } = window.__game;
        ROOMS.setClock(0.5);
        GAME.S.sleeping = false;
        GAME.S.light = true;
        GAME.S.home.zalSpots = true;
        HOME.goTo('zal', true);
        APP.advance(120);
      });
      const zalBoth = await avgLuma(40, 140, 100, 100);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_zal_both_on.png') });

      await page.evaluate(() => {
        __game.GAME.S.light = false;
        __game.GAME.S.home.zalSpots = true;
        __game.APP.advance(120);
      });
      const zalSpots = await avgLuma(40, 140, 100, 100);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_zal_spots_only.png') });

      // Kitchen night: floor lamp + candles
      await page.evaluate(() => {
        const { HOME, GAGS, APP } = window.__game;
        HOME.goTo('kitchen', true);
        HOME.setRoomLight('kitchen', false);
        HOME.things().kitchenFloorLamp = true;
        GAGS.view().candles = true;
        APP.advance(120);
      });
      const kitGlow = await avgLuma(40, 180, 100, 100);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_kitchen_night_glow.png') });

      // Hall night: sconces only
      await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('hall', true);
        HOME.things().plafond = false;
        HOME.things().sconces = true;
        APP.advance(120);
      });
      const hallSconces = await avgLuma(40, 150, 100, 100);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_hall_sconces_only.png') });

      // Bath night: mirror sconces only
      await page.evaluate(() => {
        const { HOME, GAGS, APP } = window.__game;
        HOME.goTo('bath', true);
        HOME.setRoomLight('bath', false);
        GAGS.view().bsc = true;
        APP.advance(120);
      });
      const bathMirror = await avgLuma(100, 150, 70, 100);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_bath_mirror_only.png') });

      assert(zalBoth > zalSpots + 10, `Zal both ON (${zalBoth}) must be brighter than spots only (${zalSpots})`);
      assert(kitGlow > 30, `Kitchen floor lamp + candles must glow (${kitGlow})`);
      assert(hallSconces > 25, `Hall sconces must illuminate room (${hallSconces})`);
      assert(bathMirror > 35, `Bath mirror sconces must illuminate mirror area (${bathMirror})`);
      return { zalBoth, zalSpots, kitGlow, hallSconces, bathMirror };
    });

    // 4. Task 4: Dual centered balcony lanterns
    await check('4. Task 4: Dual centered balcony lanterns toggle & glow/darken cleanly', async () => {
      await page.evaluate(() => {
        const { HOME, GAME, ROOMS, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAME.S.home.balLight = true;
        HOME.goTo('balcony', true);
        APP.advance(120);
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_balcony_day_lanterns.png') });

      const geo = await page.evaluate(() => {
        const { ROOMS, GAME, HOME, APP } = window.__game;
        const sp = ROOMS.spots('balcony', GAME.S.home.items);
        const topCx = sp.lantern[0] + sp.lantern[2] / 2;
        const botCx = sp.lanternBot[0] + sp.lanternBot[2] / 2;
        const feedOverlapsTop = sp.feeder[0] < sp.lantern[0] + sp.lantern[2] && sp.feeder[0] + sp.feeder[2] > sp.lantern[0] && sp.feeder[1] < sp.lantern[1] + sp.lantern[3] && sp.feeder[1] + sp.feeder[3] > sp.lantern[1];

        // Tap bottom lantern (toggles balLightBot independently)
        const ty = Math.min(Math.max(0, document.getElementById('cv').height - 320), 70);
        const bx = sp.lanternBot[0] + sp.lanternBot[2] / 2, by = sp.lanternBot[1] + sp.lanternBot[3] / 2 + ty;
        HOME.down(bx, by); HOME.up(bx, by);
        APP.advance(100);
        const afterBotTap = HOME.balBotOn();

        // Tap top lantern (toggles balLight independently)
        const tx = sp.lantern[0] + sp.lantern[2] / 2, ty0 = sp.lantern[1] + sp.lantern[3] / 2 + ty;
        HOME.down(tx, ty0); HOME.up(tx, ty0);
        APP.advance(100);
        const afterTopTap = HOME.balTopOn();

        // Turn both back ON for night check
        HOME.setRoomLight('balcony', true);
        ROOMS.setClock(0.5);
        APP.advance(120);
        return { topCx, botCx, feedOverlapsTop, afterBotTap, afterTopTap };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_balcony_night_lanterns_on.png') });
      const topOn = await avgLuma(80, 62 + 6, 20, 26);
      const botOn = await avgLuma(80, 62 + 143, 20, 26);

      await page.evaluate(() => { __game.HOME.setRoomLight('balcony', false); __game.APP.advance(120); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v109_balcony_night_lanterns_off.png') });
      const topOff = await avgLuma(80, 62 + 6, 20, 26);
      const botOff = await avgLuma(80, 62 + 143, 20, 26);

      assert.strictEqual(geo.topCx, 90);
      assert.strictEqual(geo.botCx, 90);
      assert.strictEqual(geo.feedOverlapsTop, false, 'Feeder must not overlap top lantern');
      assert.strictEqual(geo.afterBotTap, false, 'Tapping bottom lantern must toggle balBotOn OFF');
      assert.strictEqual(geo.afterTopTap, false, 'Tapping top lantern must toggle balTopOn OFF');
      assert(topOff < topOn - 35, `Top lantern must darken when OFF (${topOff} vs ${topOn})`);
      assert(botOff < botOn - 35, `Bottom lantern must darken when OFF (${botOff} vs ${botOn})`);
      return { topOn, topOff, botOn, botOff };
    });

    // 5. Task 5: Upgraded animations + contact strips + zero errors
    await check('5. Task 5: Room entry squish, vacuum, Super & Roofs smooth animations with zero errors', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, GAGS, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('hall', true);
        HOME.go(1);
        APP.advance(40);
      });
      const squishCheck = await page.evaluate(() => ({ sx: __game.HOME.mk.sx, sy: __game.HOME.mk.sy }));
      assert(squishCheck.sx !== 1 || squishCheck.sy !== 1, 'Room entry should trigger spring squish');

      // Contact strip: vacuum in hall
      await page.evaluate(() => {
        const { HOME, GAGS, APP } = window.__game;
        HOME.goTo('hall', true);
        GAGS.view().vac.on = true;
        APP.advance(60);
      });
      const vacFrames = [];
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => __game.APP.advance(180));
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `_tmp_vac_${i}.png`);
          await page.screenshot({ path: p });
          vacFrames.push(p);
        }
      }
      makeContactStrip(vacFrames, 'v109_strip_vac_hall.png');

      // Contact strip: Super Abibyan
      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.start('super', 1);
        APP.advance(120);
      });
      const supFrames = [];
      for (let i = 0; i < 4; i++) {
        await page.evaluate((idx) => {
          if (idx === 1) __game.MINI.down();
          if (idx === 2) __game.MINI.up();
          __game.APP.advance(160);
        }, i);
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `_tmp_sup_${i}.png`);
          await page.screenshot({ path: p });
          supFrames.push(p);
        }
      }
      makeContactStrip(supFrames, 'v109_strip_super.png');

      // Contact strip: Roofs
      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.home();
        MINI.start('merge', 1);
        APP.advance(120);
      });
      const rfFrames = [];
      for (let i = 0; i < 4; i++) {
        await page.evaluate((idx) => {
          if (idx === 1) { __game.MINI.down(90, 200); __game.APP.advance(80); __game.MINI.up(90, 200); }
          __game.APP.advance(140);
        }, i);
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `_tmp_rf_${i}.png`);
          await page.screenshot({ path: p });
          rfFrames.push(p);
        }
      }
      makeContactStrip(rfFrames, 'v109_strip_roofs.png');
      await page.evaluate(() => __game.MINI.home());

      assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
      return { errors: errors.length };
    });

  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
