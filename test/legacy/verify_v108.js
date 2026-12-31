'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v108_qa';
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
  console.log('=== v108 VERIFICATION (ALL 16 REQUIREMENTS) AT 402x874 ===');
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
          zalSpots: true, balLight: false,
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
      return Math.round((sum / n) * 10) / 10;
    }, [rx, ry, rw, rh]);

    // 1. Real-Tap Washing Machine & Sink E2E (Req #16)
    await check('1. Real-tap washer & sink laundry E2E + mid-pickup room-switch safety', async () => {
      const wRes = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, APP } = window.__game;
        GAME.S.home.items.washer = 1;
        GAME.S.ownedC.tshirt = 1;
        GAME.S.laundry = null;
        GAME.soilCloth('tshirt', 80);
        HOME.goTo('bath', true);
        APP.advance(100);
        const sp = ROOMS.spots('bath', GAME.S.home.items);
        const wx = Math.round(sp.washer[0] + sp.washer[2] / 2);
        const wy = Math.round(sp.washer[1] + sp.washer[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(wx, wy); HOME.up(wx, wy);
        for (let i = 0; i < 65; i++) APP.advance(100);
        const stWash = GAME.laundryInfo().st;
        GAME.S.laundry.readyAt = Date.now() - 1000;
        HOME.down(wx, wy); HOME.up(wx, wy);
        for (let i = 0; i < 80 && HOME.trip; i++) APP.advance(100);
        const stWet = GAME.laundryInfo().st;

        HOME.goTo('hall', true);
        APP.advance(100);
        const hsp = ROOMS.spots('hall', GAME.S.home.items);
        const rx = Math.round(hsp.rack[0] + hsp.rack[2] / 2);
        const ry = Math.round(hsp.rack[1] + hsp.rack[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(rx, ry); HOME.up(rx, ry);
        for (let i = 0; i < 80 && HOME.trip; i++) APP.advance(100);
        const rackOpened = GAME.rackOpen();
        const hsp2 = ROOMS.spots('hall', GAME.S.home.items);
        const rx2 = Math.round(hsp2.rack[0] + hsp2.rack[2] / 2);
        const ry2 = Math.round(hsp2.rack[1] + hsp2.rack[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(rx2, ry2); HOME.up(rx2, ry2);
        for (let i = 0; i < 80 && HOME.trip; i++) APP.advance(100);
        const stDry = GAME.laundryInfo().st;

        GAME.S.laundry.readyAt = Date.now() - 1000;
        HOME.down(rx2, ry2); HOME.up(rx2, ry2);
        for (let i = 0; i < 80 && HOME.trip; i++) APP.advance(100);
        const stIdle = GAME.laundryInfo().st;
        const rackFoldedAfter = !GAME.rackOpen();
        const dirtEnd = GAME.dirtyClothes().length;

        // Mid-pickup room switch safety
        GAME.soilCloth('tshirt', 80);
        HOME.goTo('bath', true);
        APP.advance(100);
        HOME.down(wx, wy); HOME.up(wx, wy);
        for (let i = 0; i < 65; i++) APP.advance(100);
        GAME.S.laundry.readyAt = Date.now() - 1000;
        HOME.down(wx, wy); HOME.up(wx, wy);
        APP.advance(100);
        HOME.goTo('hall', true); // interrupt pickup mid-trip!
        const stMidSwitch = GAME.laundryInfo().st;

        // Sink fallback real-tap collect
        GAME.S.laundry = null;
        GAME.S.home.items.washer = 0;
        GAME.soilCloth('tshirt', 80);
        HOME.goTo('bath', true);
        APP.advance(100);
        const sx = 156, sy = 168 + HOME.topY() - HOME.camY;
        HOME.down(sx, sy); HOME.up(sx, sy);
        for (let i = 0; i < 120 && HOME.trip; i++) APP.advance(100);
        for (let i = 0; i < 60 && !GAME.S.laundry; i++) APP.advance(100);
        if (!GAME.S.laundry) throw new Error('Sink laundry not started: ' + JSON.stringify({ trip: HOME.trip && HOME.trip.kind, sw: GAGS.info().sinkWash, last: GAGS.info().last, dirty: GAME.dirtyClothes(), ln: GAME.laundryInfo() }));
        GAME.S.laundry.readyAt = Date.now() - 1000;
        HOME.down(sx, sy); HOME.up(sx, sy);
        for (let i = 0; i < 80 && HOME.trip; i++) APP.advance(100);
        const stSinkWet = GAME.laundryInfo().st;

        GAME.S.home.items.washer = 1;
        GAME.S.ownedC.tshirt = 1;
        GAME.S.laundry = null;
        return { stWash, stWet, stDry, stIdle, dirtEnd, stMidSwitch, stSinkWet };
      });
      assert.strictEqual(wRes.stWash, 'wash');
      assert.strictEqual(wRes.stWet, 'wet', 'Real tap on finished washer must transition to wet');
      assert.strictEqual(wRes.stDry, 'drying', 'Real tap on hall rack must transition to drying');
      assert.strictEqual(wRes.stIdle, 'idle', 'Real tap on dry rack must complete cycle');
      assert.strictEqual(wRes.dirtEnd, 0);
      assert.strictEqual(wRes.stMidSwitch, 'wet', 'Switching rooms mid-pickup must still complete wet collect');
      assert.strictEqual(wRes.stSinkWet, 'wet', 'Real tap on finished sink soak must transition to wet');
      return wRes;
    });

    // 2. Lighting Precision Checks (Reqs #1, #2, #4, #5, #6, #7, #9, #10)
    await check('2. Lighting precision: Zal 3-tier split, moonlight, TV night glow, Balcony OFF lantern/PC, Fridge, Bath half-lit', async () => {
      // Zal night tests at 00:30, curtains open, TV off first
      await page.evaluate(() => {
        const { ROOMS, HOME, GAGS, GAME, APP } = window.__game;
        ROOMS.setClock(0.5);
        GAGS._reset();
        GAME.S.sleeping = false;
        HOME.goTo('zal', true);
        GAME.S.light = true; GAME.S.home.zalSpots = true;
        if (HOME.tvOn) HOME.setTvOn && HOME.setTvOn(false);
        APP.advance(120);
      });
      // Ensure TV is OFF via hotspot tap if currently ON
      const tvWasOn = await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        if (HOME.things().tvGame === undefined) { /* check tv state via screen pixel? just tap if needed */ }
        return false;
      });
      void tvWasOn;
      // Turn TV off directly by tapping TV center if needed:
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(tx, ty); HOME.up(tx, ty); // default tvOn is true -> now false
        APP.advance(120);
      });

      const zalBothOn = await avgLuma(20, 110, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_both_on.png') });

      await page.evaluate(() => { __game.HOME.toggleZalSpots(); __game.APP.advance(120); });
      const sleepChandOnly = await page.evaluate(() => __game.GAME.S.sleeping);
      const zalChandOnly = await avgLuma(20, 110, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_chand_only.png') });

      await page.evaluate(() => { __game.HOME.toggleZalSpots(); __game.HOME.toggleLight(); __game.APP.advance(120); });
      const sleepSpotsOnly = await page.evaluate(() => __game.GAME.S.sleeping);
      const zalSpotsOnly = await avgLuma(20, 110, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_spots_only.png') });

      await page.evaluate(() => { __game.HOME.toggleZalSpots(); __game.APP.advance(120); });
      const sleepBothOff = await page.evaluate(() => __game.GAME.S.sleeping);
      const zalBothOff = await avgLuma(20, 110, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_both_off.png') });

      assert.strictEqual(sleepChandOnly, false);
      assert.strictEqual(sleepSpotsOnly, false);
      assert.strictEqual(sleepBothOff, true);
      assert(zalBothOn > zalChandOnly + 15 && zalChandOnly > zalBothOff + 15, `Expected BothOn (${zalBothOn}) > ChandOnly (${zalChandOnly}) > BothOff (${zalBothOff})`);
      assert(zalBothOn > zalSpotsOnly + 15 && zalSpotsOnly > zalBothOff + 15, `Expected BothOn (${zalBothOn}) > SpotsOnly (${zalSpotsOnly}) > BothOff (${zalBothOff})`);

      // Nighttime Zal TV glow (TV OFF vs TV ON)
      const zalTvOff = await avgLuma(105, 135, 70, 90);
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(tx, ty); HOME.up(tx, ty); // TV ON
        APP.advance(120);
      });
      const zalTvOn = await avgLuma(105, 135, 70, 90);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_tv_night.png') });
      assert(zalTvOn > zalTvOff + 6, `Zal TV ON at night must cast visible glow (${zalTvOn} vs ${zalTvOff})`);

      // Nighttime Zal Moonlight (window open vs closed, curtains open)
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(tx, ty); HOME.up(tx, ty); // TV OFF again
        GAGS.winTap('zal');
        for (let i = 0; i < 25; i++) APP.advance(80);
      });
      const zalMoonOpen = await avgLuma(80, 120, 50, 90);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zal_moonlight.png') });
      await page.evaluate(() => { __game.GAGS.winClose('zal'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
      const zalMoonShut = await avgLuma(80, 120, 50, 90);
      assert(zalMoonOpen > zalMoonShut + 3, `Open Zal window at night must cast cool moonlight (${zalMoonOpen} vs ${zalMoonShut})`);

      // Balcony OFF lantern darkens + bright PC glow + moonlight
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
        GAGS._reset();
        GAME.S.sleeping = false;
        GAME.S.home.balLight = true;
        GAME.S.home.items.pc = 'tower';
        HOME.goTo('balcony', true);
        ROOMS.setClock(0.5);
        APP.advance(120);
      });
      const balLanternOn = await avgLuma(80, 62 + 6, 20, 26); // centered top lantern region (with topY ~62)
      await page.evaluate(() => { __game.GAME.S.home.balLight = false; __game.APP.advance(120); });
      const balLanternOff = await avgLuma(80, 62 + 6, 20, 26);
      const balPcGlow = await avgLuma(90, 190, 70, 80);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_balcony_dark_pc_lantern_off.png') });

      await page.evaluate(() => { __game.GAME.S.home.items.pc = null; __game.APP.advance(120); });
      const balNoPc = await avgLuma(90, 190, 70, 80);
      await page.evaluate(() => { __game.GAME.S.home.items.pc = 'tower'; __game.GAGS.winTap('balcony'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
      const balMoonOpen = await avgLuma(65, 130, 50, 90);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_balcony_moonlight.png') });
      await page.evaluate(() => { __game.GAGS.winClose('balcony'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
      const balMoonShut = await avgLuma(65, 130, 50, 90);

      assert(balLanternOff < balLanternOn - 35, `OFF balcony lantern must darken (${balLanternOff} vs ${balLanternOn})`);
      assert(balPcGlow > balNoPc + 15, `Dark balcony PC glow must brighten desk/floor (${balPcGlow} vs ${balNoPc})`);
      assert(balMoonOpen > balMoonShut + 2, `Open balcony window at night must cast moonlight (${balMoonOpen} vs ${balMoonShut})`);

      // Kitchen dark open fridge soft spill
      await page.evaluate(() => {
        const { HOME, ROOMS, GAGS, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('kitchen', true);
        HOME.setRoomLight('kitchen', false);
        GAGS.view().candles = false;
        HOME.tripStart('fridge', null, true);
        for (let i = 0; i < 30; i++) APP.advance(100);
      });
      const fridgeLit = await avgLuma(110, 190, 40, 60);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_kitchen_fridge_soft.png') });
      assert(fridgeLit > 55, `Kitchen open fridge soft spill too dim (${fridgeLit})`);

      // Bath half-lit surrounding ambient glow (both combinations)
      await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('bath', true);
        HOME.setRoomLight('bath', false);
        __game.GAGS.view().bsc = false;
        APP.advance(120);
      });
      const bathDark = await avgLuma(20, 160, 140, 120);
      await page.evaluate(() => { __game.HOME.setRoomLight('bath', true); __game.APP.advance(120); });
      const bathHalfTop = await avgLuma(20, 160, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_bath_half_top.png') });
      await page.evaluate(() => { __game.HOME.setRoomLight('bath', false); __game.GAGS.view().bsc = true; __game.APP.advance(120); });
      const bathHalfMirror = await avgLuma(20, 160, 140, 120);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_bath_half_mirror.png') });
      await page.evaluate(() => { __game.HOME.setRoomLight('bath', true); });

      assert(bathHalfTop > bathDark + 22 && bathHalfMirror > bathDark + 22, `Bath half-lit combos must glow into surroundings (dark=${bathDark}, top=${bathHalfTop}, mirror=${bathHalfMirror})`);

      return { zalBothOn, zalChandOnly, zalSpotsOnly, zalBothOff, zalTvOn, zalTvOff, zalMoonOpen, zalMoonShut, balLanternOn, balLanternOff, balPcGlow, balNoPc, balMoonOpen, balMoonShut, fridgeLit, bathDark, bathHalfTop, bathHalfMirror };
    });

    // 3. Balcony Planter Collision (Req #3)
    await check('3. Balcony palm planter box strict collision exclusion (direct + diagonal)', async () => {
      const col = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('balcony', true);
        APP.advance(100);
        let violations = 0;
        const sample = (tx, ty) => {
          HOME.walkTo(tx, ty);
          for (let i = 0; i < 45; i++) {
            APP.advance(80);
            if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
          }
        };
        sample(20, 240);
        sample(65, 250);
        sample(82, 260);
        HOME.walkTo(148, 250); for (let i = 0; i < 30; i++) APP.advance(80);
        sample(20, 272);
        HOME.walkTo(148, 250); for (let i = 0; i < 30; i++) APP.advance(80);
        sample(40, 286);
        return { violations, x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_balcony_planter_walk.png') });
      assert.strictEqual(col.violations, 0, 'Monkey must never enter planter exclusion box');
      return col;
    });

    // 4. Bath Sponge Drag-Only Scrub (Req #8)
    await check('4. Bath sponge requires dragging over Abibyan (0 foam on bare tap)', async () => {
      const spRes = await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        HOME.goTo('bath', true);
        GAME.S.st.clean = 50;
        HOME.foam.length = 0;
        APP.advance(100);
        const sp = ROOMS.spots('bath', GAME.S.home.items);
        const sx = Math.round(sp.sponge[0] + sp.sponge[2] / 2);
        const sy = Math.round(sp.sponge[1] + sp.sponge[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(sx, sy); HOME.up(sx, sy);
        for (let i = 0; i < 5; i++) APP.advance(100);
        const clickFoam = HOME.foam.length;
        const cleanAfterClick = GAME.S.st.clean;

        HOME.down(sx, sy);
        const mx = Math.round(HOME.mk.x), my = Math.round(HOME.mk.y - 36 + HOME.topY() - HOME.camY);
        for (let i = 0; i < 6; i++) {
          HOME.move(mx + (i % 2 ? -8 : 8), my);
          APP.advance(80);
        }
        const dragFoam = HOME.foam.length;
        HOME.up(mx, my);
        APP.advance(100);
        return { clickFoam, cleanAfterClick, dragFoam, cleanAfterDrag: GAME.S.st.clean };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_bath_sponge_drag.png') });
      assert.strictEqual(spRes.clickFoam, 0, 'Bare click on sponge must produce 0 foam');
      assert(spRes.dragFoam >= 4, 'Dragging sponge over Abibyan must generate foam');
      assert(spRes.cleanAfterDrag > spRes.cleanAfterClick, 'Dragging sponge must clean Abibyan');
      return spRes;
    });

    // 5. Heist Upgrades: Moskit Right Entry, Zhuchok-Only Light Hint, Dialogue Variety, Lv1..6 Table (Reqs #12-#15)
    await check('5. Heists: Moskit right-side entry, Zhuchok-only light hint (0 toasts), expanded pool, Lv1..6 loot', async () => {
      const hRes = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, DATA, APP } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.heistAt = 0; GAME.S.friends.mosqOutAt = 0; GAME.S.friends.montyOutAt = 0;
        HOME.goTo('hall', true);
        APP.advance(120);
        HOME.setRoomLight('bath', true);
        const tBefore = document.getElementById('toasts').children.length;
        const blocked = FRIENDS.outingMosq();
        APP.advance(120);
        const tAfter = document.getElementById('toasts').children.length;
        const bubText = (window.__game.UI.fbubbleText || '').trim();
        const bubVisible = bubText.length > 0;
        return {
          blocked,
          toastDelta: tAfter - tBefore,
          bubVisible,
          bubText,
          hasPools: !!(DATA.HEIST.lightHints && DATA.HEIST.lightHints.length >= 3 && DATA.HEIST.excuseWin.length >= 5 && DATA.OUTINGS.mosq.scoldFail.length >= 4 && DATA.HEIST.zhukFail.length >= 5 && DATA.OUTINGS.monty.homeWin.length >= 4 && DATA.HEIST.homeFail.length >= 4),
          tblPusya: [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('pusya', l)),
          tblMosq: [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('mosq', l)),
          tblMonty: [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('monty', l)),
        };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_zhuk_light_hint.png') });
      assert.strictEqual(hRes.blocked, false);
      assert.strictEqual(hRes.toastDelta, 0, 'Lights-ON block must NOT show UI toast');
      assert.strictEqual(hRes.bubVisible, true, 'Lights-ON block must show Zhuchok bubble');
      assert.strictEqual(hRes.hasPools, true);
      assert.deepStrictEqual(hRes.tblPusya, [3, 4, 5, 6, 8, 9]);
      assert.deepStrictEqual(hRes.tblMosq, [3, 4, 5, 6, 7, 9]);
      assert.deepStrictEqual(hRes.tblMonty, [4, 6, 7, 9, 11, 13]);

      // Moskit right-side entry check
      const entryX = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.mosqOutAt = 0;
        HOME.goTo('hall', true);
        APP.advance(120);
        HOME.setRoomLight('bath', false);
        const started = FRIENDS.outingMosq();
        if (!started) return null;
        let ex = null;
        for (let i = 0; i < 200; i++) {
          APP.advance(150);
          if (HOME.room === 'bath' && ex === null) { ex = Math.round(HOME.mk.x); break; }
        }
        return ex;
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v108_moskit_right_entry.png') });
      assert(entryX > 160, `Moskit heist must enter bath from right/washer side (x=${entryX})`);

      // Live stakes in openOutings modal
      const outTxt = await page.evaluate(() => {
        const { FRIENDS, UI } = window.__game;
        FRIENDS._reset();
        FRIENDS.openOutings();
        const txt = document.getElementById('modal').textContent;
        UI.closeModal();
        return txt;
      });
      assert(outTxt.includes('±3 монет') && outTxt.includes('±4 монет') && outTxt.includes('1 еда'), 'Outings modal must display live Lv1 stakes');

      // 100% G1 voice lines check
      await page.waitForFunction(() => typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
      const linesRes = JSON.parse(execSync('node tools/lines.js', { cwd: ROOT }).toString());
      const missingVoice = await page.evaluate((ls) => ls.filter((l) => {
        const p = window.__game.AUDIO._plan(l).filter((s) => !s.gap);
        return !(p.length && p.every((s) => 'LR'.includes(s.id[0])));
      }).length, linesRes);
      assert.strictEqual(missingVoice, 0, 'Zero unvoiced Abibyan lines allowed');
      return { ...hRes, entryX, missingVoice };
    });

    // 6. Legacy Animation 4-Frame Contact Strips (Req #11)
    await check('6. Legacy animation 4-frame contact strips (Window Close, Radiator Valve, Toilet & Bath)', async () => {
      if (SAVE_SHOTS) {
        // Strip 1: Window Close (Zal)
        await page.evaluate(() => {
          const { HOME, ROOMS, GAGS, APP } = window.__game;
          GAGS._reset(); ROOMS.setClock(13.0); HOME.goTo('zal', true);
          GAGS.winTap('zal');
          for (let i = 0; i < 20; i++) APP.advance(100);
          HOME.tripStart('winClose', 'zal', true);
        });
        const fWin = [];
        for (let i = 0; i < 4; i++) {
          await page.evaluate((idx) => { for (let j = 0; j < (idx === 0 ? 10 : 8); j++) __game.APP.advance(80); }, i);
          const p = path.join(QA_DIR, `_w${i}.png`);
          await page.screenshot({ path: p }); fWin.push(p);
        }
        makeContactStrip(fWin, 'strip_window_close.png');

        // Strip 2: Radiator Valve Fall -> Pick -> Climb -> Screw
        await page.evaluate(() => {
          const { HOME, GAGS, APP } = window.__game;
          GAGS._reset(); HOME.goTo('zal', true);
          for (let k = 0; k < 7; k++) GAGS.hit('zal', 112, 161, false).fn();
          for (let i = 0; i < 15; i++) APP.advance(100);
        });
        const fRad = [];
        const p0 = path.join(QA_DIR, '_r0.png'); await page.screenshot({ path: p0 }); fRad.push(p0);
        await page.evaluate(() => { __game.HOME.tripStart('knob', null, true); for (let i = 0; i < 9; i++) __game.APP.advance(100); });
        const p1 = path.join(QA_DIR, '_r1.png'); await page.screenshot({ path: p1 }); fRad.push(p1);
        await page.evaluate(() => { for (let i = 0; i < 14; i++) __game.APP.advance(100); });
        const p2 = path.join(QA_DIR, '_r2.png'); await page.screenshot({ path: p2 }); fRad.push(p2);
        await page.evaluate(() => { for (let i = 0; i < 18; i++) __game.APP.advance(100); });
        const p3 = path.join(QA_DIR, '_r3.png'); await page.screenshot({ path: p3 }); fRad.push(p3);
        makeContactStrip(fRad, 'strip_radiator_valve.png');

        // Strip 3: Toilet Lid + Cat Rug + Washer
        await page.evaluate(() => {
          const { HOME, GAGS, APP } = window.__game;
          GAGS._reset(); HOME.goTo('bath', true);
          HOME.tripStart('toilet', null, true);
          GAGS.hit('bath', 150, 246, false).fn();
        });
        const fBath = [];
        for (let i = 0; i < 4; i++) {
          await page.evaluate(() => { for (let j = 0; j < 10; j++) __game.APP.advance(80); });
          const p = path.join(QA_DIR, `_b${i}.png`);
          await page.screenshot({ path: p }); fBath.push(p);
        }
        makeContactStrip(fBath, 'strip_toilet_and_bath.png');
      }
      return { stripsGenerated: SAVE_SHOTS };
    });

    assert.strictEqual(errors.length, 0, 'Zero runtime/console errors expected, got: ' + errors.join(' | '));
    console.log(`SUMMARY: ${passed} passed, ${failed} failed, ${errors.length} console errors`);
    if (failed > 0 || errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
