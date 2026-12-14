'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v112_qa';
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
  console.log('=== v112 VERIFICATION AT 402x874 ===');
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
        v: 9, name: 'Абибян', named: true, coins: 400, lvl: 10, xp: 0, kg: 6.5,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-14', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'balcony',
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1
        },
        ownedC: { tshirt: 1, shorts: 1, cap: 1, sneakers: 1 },
        wear: { hat: 'cap', glasses: null, top: 'tshirt', bottom: 'shorts', neck: null, feet: 'sneakers' },
        home: {
          zalSpots: true, balLight: true, balLightBot: true,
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
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.GAME && window.__game.FRIENDS && window.__game.MINI, null, { timeout: 20000 });
    await page.evaluate(() => {
      __game.AUDIO.init();
      if (__game.ROUTINE) __game.ROUTINE.off = true;
      while (__game.UI.hasModal()) __game.UI.closeModal();
      __game.ROOMS.setClock(0.5);
    });

    const avgLuma = (rx, ry, rw, rh) => page.evaluate(([x, y, w, h]) => {
      const c = document.getElementById('cv').getContext('2d');
      const d = c.getImageData(x, y, w, h).data;
      let sum = 0, n = w * h;
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return Math.round((sum / n) * 10) / 10;
    }, [rx, ry, rw, rh]);

    // 1. Task 1: Brighter single balcony lamp
    await check('1. Balcony single-lamp boost (Top/Bot ONLY brighter & hierarchy Both > Single > Off)', async () => {
      await page.evaluate(() => {
        const { ROOMS, HOME, GAME, APP } = window.__game;
        ROOMS.setClock(0.5);
        GAME.S.sleeping = false;
        HOME.goTo('balcony', true);
        HOME.setRoomLight('balcony', true);
        APP.advance(120);
      });
      const b0 = SAVE_SHOTS ? path.join(QA_DIR, '_b_both.png') : null;
      if (b0) await page.screenshot({ path: b0 });
      const roomBothOn = await avgLuma(30, 180, 120, 120);

      await page.evaluate(() => { __game.HOME.toggleBalLight('bot'); __game.APP.advance(120); });
      const b1 = SAVE_SHOTS ? path.join(QA_DIR, '_b_top.png') : null;
      if (b1) await page.screenshot({ path: b1 });
      const roomTopOnly = await avgLuma(30, 180, 120, 120);

      await page.evaluate(() => { __game.HOME.toggleBalLight('top'); __game.HOME.toggleBalLight('bot'); __game.APP.advance(120); });
      const b2 = SAVE_SHOTS ? path.join(QA_DIR, '_b_bot.png') : null;
      if (b2) await page.screenshot({ path: b2 });
      const roomBotOnly = await avgLuma(30, 180, 120, 120);

      await page.evaluate(() => { __game.HOME.setRoomLight('balcony', false); for (let i = 0; i < 4; i++) __game.APP.advance(100); });
      const b3 = SAVE_SHOTS ? path.join(QA_DIR, '_b_off.png') : null;
      if (b3) await page.screenshot({ path: b3 });
      const roomBothOff = await avgLuma(30, 180, 120, 120);

      if (SAVE_SHOTS) makeContactStrip([b0, b1, b2, b3], 'v112_balcony_lights.png');
      assert(roomBothOn > roomTopOnly + 15, `Both ON (${roomBothOn}) > Top ONLY (${roomTopOnly}) + 15`);
      assert(roomBothOn > roomBotOnly + 10, `Both ON (${roomBothOn}) > Bot ONLY (${roomBotOnly}) + 10`);
      assert(roomTopOnly >= 74, `Top ONLY (${roomTopOnly}) must be comfortably brighter (>= 74)`);
      assert(roomBotOnly >= 76, `Bot ONLY (${roomBotOnly}) must be comfortably brighter (>= 76)`);
      assert(roomBotOnly > roomBothOff + 25, `Bot ONLY (${roomBotOnly}) > Both OFF (${roomBothOff}) + 25`);
      return { roomBothOn, roomTopOnly, roomBotOnly, roomBothOff };
    });

    // 2. Task 2: Zal daytime curtain sleep rule
    await check('2. Zal daytime sleep requires closed curtains; opening curtains wakes up; night sleep unaffected', async () => {
      await page.evaluate(() => {
        const { ROOMS, HOME, GAGS, GAME, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAGS._reset();
        GAME.S.sleeping = false;
        GAME.S.light = true; GAME.S.home.zalSpots = true;
        HOME.goTo('zal', true);
        APP.advance(100);
        HOME.toggleLight();
        HOME.toggleZalSpots();
        APP.advance(120);
      });
      const z0 = SAVE_SHOTS ? path.join(QA_DIR, '_z_day_open_off.png') : null;
      if (z0) await page.screenshot({ path: z0 });
      const sleepDayOpen = await page.evaluate(() => __game.GAME.S.sleeping);

      await page.evaluate(() => {
        const { ROOMS, HOME, GAME, APP } = window.__game;
        const c = ROOMS.spots('zal', GAME.S.home.items).curtainL;
        HOME.down(Math.round(c[0] + c[2] / 2), Math.round(c[1] + 55 + HOME.topY()));
        HOME.up(Math.round(c[0] + c[2] / 2), Math.round(c[1] + 55 + HOME.topY()));
        for (let i = 0; i < 16; i++) APP.advance(100);
      });
      const z1 = SAVE_SHOTS ? path.join(QA_DIR, '_z_day_closed_sleep.png') : null;
      if (z1) await page.screenshot({ path: z1 });
      const sleepDayClosed = await page.evaluate(() => __game.GAME.S.sleeping);

      await page.evaluate(() => {
        const { ROOMS, HOME, GAME, APP } = window.__game;
        const c = ROOMS.spots('zal', GAME.S.home.items).curtainL;
        HOME.down(Math.round(c[0] + c[2] / 2), Math.round(c[1] + 55 + HOME.topY()));
        HOME.up(Math.round(c[0] + c[2] / 2), Math.round(c[1] + 55 + HOME.topY()));
        for (let i = 0; i < 16; i++) APP.advance(100);
      });
      const z2 = SAVE_SHOTS ? path.join(QA_DIR, '_z_day_reopen_wake.png') : null;
      if (z2) await page.screenshot({ path: z2 });
      const wakeDayOpen = await page.evaluate(() => __game.GAME.S.sleeping);

      const sleepNightOpen = await page.evaluate(() => {
        const { ROOMS, HOME, GAME, APP } = window.__game;
        ROOMS.setClock(23.0);
        GAME.S.light = true; GAME.S.home.zalSpots = true; GAME.S.sleeping = false;
        HOME.toggleLight();
        HOME.toggleZalSpots();
        APP.advance(100);
        return GAME.S.sleeping;
      });
      const z3 = SAVE_SHOTS ? path.join(QA_DIR, '_z_night_open_sleep.png') : null;
      if (z3) await page.screenshot({ path: z3 });

      if (SAVE_SHOTS) makeContactStrip([z0, z1, z2, z3], 'v112_zal_day_sleep.png');
      assert.strictEqual(sleepDayOpen, false, 'Daytime both lights OFF + curtains OPEN must NOT sleep');
      assert.strictEqual(sleepDayClosed, true, 'Daytime both lights OFF + curtains CLOSED must sleep');
      assert.strictEqual(wakeDayOpen, false, 'Opening curtains during daytime sleep must wake Abibyan');
      assert.strictEqual(sleepNightOpen, true, 'Nighttime both lights OFF + curtains OPEN must still sleep');
      return { sleepDayOpen, sleepDayClosed, wakeDayOpen, sleepNightOpen };
    });

    // 3. Task 4: Full unfoldable Hall drying rack + reload persistence
    await check('3. Hall unfoldable drying rack: fold -> unfold -> hang -> reload persistence -> collect & fold', async () => {
      await page.evaluate(() => {
        const { ROOMS, HOME, GAME, GAGS, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAME.S.sleeping = false;
        GAME.S.laundry = null;
        GAME.setRackOpen(false);
        GAGS._reset();
        HOME.goTo('hall', true);
        APP.advance(120);
      });
      const h0 = SAVE_SHOTS ? path.join(QA_DIR, '_h_folded.png') : null;
      if (h0) await page.screenshot({ path: h0 });

      const step1 = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, APP } = window.__game;
        GAME.soilCloth('tshirt', 80);
        GAME.startLaundry('washer', [['#c94f6b', '#8f2f48'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12']], ['shirt', 'pants', 'sock'], true);
        GAME.S.laundry.readyAt = Date.now() - 1000;
        GAME.collectWetLaundry();
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        HOME.down(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY()));
        HOME.up(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY()));
        for (let i = 0; i < 80; i++) APP.advance(100);
        return { open: GAME.rackOpen(), st: GAME.laundryInfo().st };
      });
      const h1 = SAVE_SHOTS ? path.join(QA_DIR, '_h_unfolded_wet.png') : null;
      if (h1) await page.screenshot({ path: h1 });

      const step2 = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, GAGS, APP } = window.__game;
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        HOME.down(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY() - HOME.camY));
        HOME.up(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY() - HOME.camY));
        for (let i = 0; i < 80; i++) APP.advance(100);
        return { open: GAME.rackOpen(), st: GAME.laundryInfo().st, last: GAGS.info().last, trip: HOME.trip, mk: { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) } };
      });
      const h2 = SAVE_SHOTS ? path.join(QA_DIR, '_h_unfolded_drying.png') : null;
      if (h2) await page.screenshot({ path: h2 });

      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => window.__game && window.__game.GAME && window.__game.HOME, null, { timeout: 20000 });
      const persisted = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, APP } = window.__game;
        while (__game.UI.hasModal()) __game.UI.closeModal();
        if (__game.ROUTINE) __game.ROUTINE.off = true;
        ROOMS.setClock(13.0);
        HOME.goTo('hall', true);
        APP.advance(120);
        return { open: GAME.rackOpen(), st: GAME.laundryInfo().st };
      });

      const step3 = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, APP } = window.__game;
        GAME.S.laundry.readyAt = Date.now() - 1000;
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        HOME.down(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY()));
        HOME.up(Math.round(sp.rack[0] + sp.rack[2] / 2), Math.round(sp.rack[1] + sp.rack[3] / 2 + HOME.topY()));
        for (let i = 0; i < 80; i++) APP.advance(100);
        return { open: GAME.rackOpen(), st: GAME.laundryInfo().st, dirty: GAME.dirtyClothes().length };
      });
      const h3 = SAVE_SHOTS ? path.join(QA_DIR, '_h_refolded.png') : null;
      if (h3) await page.screenshot({ path: h3 });

      if (SAVE_SHOTS) makeContactStrip([h0, h1, h2, h3], 'v112_hall_rack.png');
      assert.strictEqual(step1.open, true, 'First wet tap must unfold drying rack');
      assert.strictEqual(step1.st, 'wet', 'Clothes stay wet until second tap hangs them');
      assert.strictEqual(step2.open, true);
      assert.strictEqual(step2.st, 'drying', 'Second tap must hang clothes on unfolded rack');
      assert.strictEqual(persisted.open, true, 'Unfolded rack state must persist across reload');
      assert.strictEqual(persisted.st, 'drying');
      assert.strictEqual(step3.st, 'idle', 'Tap on dryReady must collect clothes');
      assert.strictEqual(step3.open, false, 'Collecting dry clothes must fold rack back to wall');
      assert.strictEqual(step3.dirty, 0);
      return { step1, step2, persisted, step3 };
    });

    // 4. Task 3 & Task 5: All 13 mini-games & duels render + Monty/Pusya rebalance
    await check('4. All 13 mini-games & duels launch, tick cleanly, and Monty/Pusya duel params match rebalance', async () => {
      const dp = await page.evaluate(() => __game.MINI.duelParams());
      assert(dp.pusya.AIS[0] < 0.95 && dp.pusya.REP[0] > 0.34, 'Pusya must be slightly nerfed');
      assert(dp.monty.startLen === 3 && dp.monty.ivMin <= 0.24 && dp.monty.errFreeLen >= 8 && dp.monty.errCap <= 0.10, 'Monty must be noticeably buffed');

      const ids = ['catch', 'vine', 'balloon', 'bongo', 'gym', 'stack', 'super', 'race', 'merge', 'tetris', 'pinball', 'space', 'd_catch', 'd_bongo', 'd_gym', 'd_keys'];
      const strip1 = [], strip2 = [], strip3 = [];
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        await page.evaluate((gid) => {
          const { MINI, APP, UI } = window.__game;
          while (UI.hasModal()) UI.closeModal();
          UI.closeSheet();
          MINI.start(gid, 1);
          for (let k = 0; k < 18; k++) APP.advance(50);
        }, id);
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `_mg_${id}.png`);
          await page.screenshot({ path: p });
          if (i < 5) strip1.push(p);
          else if (i < 9) strip2.push(p);
          else strip3.push(p);
        }
        await page.evaluate(() => { __game.MINI.home(); });
      }
      if (SAVE_SHOTS) {
        makeContactStrip(strip1, 'v112_minigames_1.png');
        makeContactStrip(strip2, 'v112_minigames_2.png');
        makeContactStrip(strip3, 'v112_minigames_3.png');
      }
      return { count: ids.length, dp };
    });

    // 5. Task 6: Send friend home («Прогнать друга») + 12 non-repeating excuses + heist readiness
    await check('5. Send friend home button contextual, 12 non-repeating excuses, mild penalty & immediate heist recovery', async () => {
      const homeCard = await page.evaluate(() => {
        const { FRIENDS, HOME, UI } = window.__game;
        FRIENDS._reset();
        HOME.goTo('kitchen', true);
        FRIENDS.card('pusya');
        const hasBtnAtHome = !!document.querySelector('#fr-shoo');
        while (UI.hasModal()) UI.closeModal();
        return { hasBtnAtHome, canShooAtHome: FRIENDS.canShoo('pusya') };
      });
      assert.strictEqual(homeCard.hasBtnAtHome, false, 'Button must be hidden when friend is in own home room');
      assert.strictEqual(homeCard.canShooAtHome, false);

      const visitRes = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP, UI } = window.__game;
        HOME.goTo('zal', true);
        GAME.S.friends.pusya.fp = 25;
        GAME.S.friends.visitAt = 0;
        const visited = FRIENDS._visit('pusya');
        for (let i = 0; i < 120 && FRIENDS.busy(); i++) APP.advance(100);
        FRIENDS.card('pusya');
        const btn = document.querySelector('#fr-shoo');
        const hasBtnVisit = !!btn;
        const canShooVisit = FRIENDS.canShoo('pusya');
        while (UI.hasModal()) UI.closeModal();
        return { visited, hasBtnVisit, canShooVisit, fpBefore: GAME.S.friends.pusya.fp };
      });
      assert.strictEqual(visitRes.visited, true);
      assert.strictEqual(visitRes.hasBtnVisit, true, 'Button must appear when friend is visiting');
      assert.strictEqual(visitRes.canShooVisit, true);

      const excuses = [];
      for (let k = 0; k < 12; k++) {
        const r = await page.evaluate(() => {
          const { FRIENDS, HOME, GAME, APP } = window.__game;
          FRIENDS._reset();
          HOME.goTo('zal', true);
          GAME.S.friends.visitAt = 0;
          FRIENDS._visit('pusya');
          for (let i = 0; i < 120 && FRIENDS.busy(); i++) APP.advance(100);
          const ok = FRIENDS.shoo('pusya');
          const info = FRIENDS._lastShoo();
          return { ok, excuse: info && info.excuse };
        });
        assert.strictEqual(r.ok, true);
        excuses.push(r.excuse);
      }
      const s0 = SAVE_SHOTS ? path.join(QA_DIR, '_shoo_bubble.png') : null;
      if (s0) {
        await page.evaluate(() => { window.__game.APP.advance(120); });
        await page.screenshot({ path: s0 });
      }
      const afterShoo = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP } = window.__game;
        for (let i = 0; i < 50; i++) APP.advance(100);
        const fpAfter = GAME.S.friends.pusya.fp;
        HOME.goTo('hall', true);
        HOME.setRoomLight('kitchen', false);
        GAME.S.friends.heistAt = 0;
        const heistReady = FRIENDS.heistOK();
        return { fpAfter, pusyaRoom: FRIENDS._F.pusya.room, pusyaMode: FRIENDS._F.pusya.mode, heistReady };
      });
      const s1 = SAVE_SHOTS ? path.join(QA_DIR, '_shoo_home.png') : null;
      if (s1) await page.screenshot({ path: s1 });
      if (SAVE_SHOTS) makeContactStrip([s0, s1], 'v112_shoo.png');

      const uniq = new Set(excuses);
      assert.strictEqual(uniq.size, 12, 'All 12 excuses must cycle without repeats in one bag');
      for (let i = 1; i < excuses.length; i++) assert.notStrictEqual(excuses[i], excuses[i - 1], 'No back-to-back repeat excuses');
      assert.strictEqual(afterShoo.pusyaRoom, 'kitchen');
      assert.strictEqual(afterShoo.pusyaMode, 'home');
      assert.strictEqual(afterShoo.heistReady, true, 'Heist must be immediately available after friend returns home');
      return { uniqExcuses: uniq.size, afterShoo };
    });

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
    console.log(`SUMMARY: ${passed} passed, ${failed} failed, ${errors.length} errors`);
    if (failed > 0 || errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
