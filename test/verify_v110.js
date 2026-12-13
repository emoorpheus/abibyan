'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v110_qa';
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
  console.log('=== v110 VERIFICATION (ALL 4 TASKS) AT 402x874 ===');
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

    // 1. Task 1: Balcony Split Dual Lighting + Raised Bottom Lantern
    await check('1. Task 1: Balcony split dual lighting, raised bottom lantern & Monty heist light check', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.setRoomLight('balcony', true);
        HOME.goTo('balcony', true);
        APP.advance(120);
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_balcony_day.png') });

      const geo = await page.evaluate(() => {
        const { ROOMS, GAME, HOME, APP, FRIENDS } = window.__game;
        const sp = ROOMS.spots('balcony', GAME.S.home.items);
        const overlap = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
        const ty = Math.min(Math.max(0, document.getElementById('cv').height - 320), 70);

        // Independent tap on bottom lantern
        const bx = sp.lanternBot[0] + sp.lanternBot[2] / 2, by = sp.lanternBot[1] + sp.lanternBot[3] / 2 + ty;
        HOME.down(bx, by); HOME.up(bx, by); APP.advance(80);
        const topAfterBot = HOME.balTopOn(), botAfterBot = HOME.balBotOn();
        const montyTopOnly = FRIENDS.heistLightCheck('monty').ok;

        // Independent tap on top lantern (now both OFF)
        const tx = sp.lantern[0] + sp.lantern[2] / 2, ty0 = sp.lantern[1] + sp.lantern[3] / 2 + ty;
        HOME.down(tx, ty0); HOME.up(tx, ty0); APP.advance(80);
        const topAfterBoth = HOME.balTopOn(), botAfterBoth = HOME.balBotOn();
        const montyBothOff = FRIENDS.heistLightCheck('monty').ok;

        // Tap bottom lantern ON (Bot ONLY)
        HOME.down(bx, by); HOME.up(bx, by); APP.advance(80);
        const topBotOnly = HOME.balTopOn(), botBotOnly = HOME.balBotOn();
        const montyBotOnly = FRIENDS.heistLightCheck('monty').ok;

        // Both ON
        HOME.setRoomLight('balcony', true);
        const montyBothOn = FRIENDS.heistLightCheck('monty').ok;

        ROOMS.setClock(0.5);
        APP.advance(120);
        return {
          botY: sp.lanternBot[1],
          topCx: sp.lantern[0] + sp.lantern[2] / 2,
          botCx: sp.lanternBot[0] + sp.lanternBot[2] / 2,
          ovWin: overlap(sp.lanternBot, sp.window),
          ovBox: overlap(sp.lanternBot, sp.box),
          ovDesk: overlap(sp.lanternBot, sp.desk),
          topAfterBot, botAfterBot, montyTopOnly,
          topAfterBoth, botAfterBoth, montyBothOff,
          topBotOnly, botBotOnly, montyBotOnly,
          montyBothOn
        };
      });

      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_balcony_night_both_on.png') });
      const roomBothOn = await avgLuma(30, 180, 120, 120);
      const topAtBothOn = await avgLuma(80, 62 + 6, 20, 26);
      const botAtBothOn = await avgLuma(80, 62 + 143, 20, 26);

      // Top ONLY
      await page.evaluate(() => { __game.HOME.toggleBalLight('bot'); __game.APP.advance(120); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_balcony_night_top_only.png') });
      const roomTopOnly = await avgLuma(30, 180, 120, 120);
      const topAtTopOnly = await avgLuma(80, 62 + 6, 20, 26);
      const botAtTopOnly = await avgLuma(80, 62 + 143, 20, 26);

      // Bot ONLY
      await page.evaluate(() => { __game.HOME.toggleBalLight('top'); __game.HOME.toggleBalLight('bot'); __game.APP.advance(120); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_balcony_night_bot_only.png') });
      const roomBotOnly = await avgLuma(30, 180, 120, 120);
      const topAtBotOnly = await avgLuma(80, 62 + 6, 20, 26);
      const botAtBotOnly = await avgLuma(80, 62 + 143, 20, 26);

      // Both OFF
      await page.evaluate(() => { __game.HOME.setRoomLight('balcony', false); for (let i = 0; i < 6; i++) __game.APP.advance(100); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_balcony_night_both_off.png') });
      const roomBothOff = await avgLuma(30, 180, 120, 120);

      assert(geo.botY <= 142, `Bottom lantern must be raised near windowsill (got y=${geo.botY})`);
      assert.strictEqual(geo.topCx, 90);
      assert.strictEqual(geo.botCx, 90);
      assert.strictEqual(geo.ovWin || geo.ovBox || geo.ovDesk, false, 'Raised bottom lantern must not overlap window/box/desk');
      assert.strictEqual(geo.topAfterBot, true);
      assert.strictEqual(geo.botAfterBot, false);
      assert.strictEqual(geo.topAfterBoth, false);
      assert.strictEqual(geo.botAfterBoth, false);
      assert.strictEqual(geo.topBotOnly, false);
      assert.strictEqual(geo.botBotOnly, true);
      assert.strictEqual(geo.montyBothOn, false);
      assert.strictEqual(geo.montyTopOnly, false);
      assert.strictEqual(geo.montyBotOnly, false);
      assert.strictEqual(geo.montyBothOff, true);
      assert(roomBothOn > roomTopOnly + 15, `Both ON (${roomBothOn}) > Top ONLY (${roomTopOnly})`);
      assert(roomBothOn > roomBotOnly + 10, `Both ON (${roomBothOn}) > Bot ONLY (${roomBotOnly})`);
      assert(roomBotOnly > roomBothOff + 8, `Bot ONLY (${roomBotOnly}) > Both OFF (${roomBothOff})`);
      assert(botAtTopOnly < botAtBothOn - 35, `OFF bottom lantern must darken (${botAtTopOnly} vs ${botAtBothOn})`);
      assert(topAtBotOnly < topAtBothOn - 35, `OFF top lantern must darken (${topAtBotOnly} vs ${topAtBothOn})`);
      return { roomBothOn, roomTopOnly, roomBotOnly, roomBothOff, topAtTopOnly, topAtBotOnly, botAtBotOnly, botAtTopOnly };
    });

    // 2. Task 2: Halved Heist Economy & 1 Food Item
    await check('2. Task 2: Halved Lv 1-6 heist payouts, strictly 1 food & synced failure penalty', async () => {
      const econ = await page.evaluate(() => {
        const { FRIENDS, GAME, UI } = window.__game;
        const tblPusya = [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('pusya', l));
        const tblMosq = [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('mosq', l));
        const tblMonty = [1, 2, 3, 4, 5, 6].map((l) => FRIENDS.heistCoins('monty', l));

        // Penalty check: exact halved coins + strictly 1 food, clamped >= 0
        GAME.S.coins = 5;
        GAME.S.inv.banana = 2;
        const pen1 = GAME.applyHeistPenalty(3, 'banana');
        const coinsAfter1 = GAME.S.coins, banAfter1 = GAME.S.inv.banana;

        GAME.S.coins = 1;
        delete GAME.S.inv.milk;
        const pen2 = GAME.applyHeistPenalty(9, 'milk');
        const coinsAfter2 = GAME.S.coins;

        FRIENDS.openOutings();
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
        const modalTxt = document.querySelector('#modal .mbox') ? document.querySelector('#modal .mbox').innerText : '';
        return { tblPusya, tblMosq, tblMonty, pen1, coinsAfter1, banAfter1, pen2, coinsAfter2, modalTxt };
      });
      await page.waitForTimeout(260);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v110_heist_menu.png') });
      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); });

      assert.deepStrictEqual(econ.tblPusya, [3, 4, 5, 6, 8, 9]);
      assert.deepStrictEqual(econ.tblMosq, [3, 4, 5, 6, 7, 9]);
      assert.deepStrictEqual(econ.tblMonty, [4, 6, 7, 9, 11, 13]);
      assert.strictEqual(econ.pen1.lostCoins, 3);
      assert.strictEqual(econ.coinsAfter1, 2);
      assert.strictEqual(econ.banAfter1, 1);
      assert.strictEqual(econ.pen2.lostCoins, 1);
      assert.strictEqual(econ.coinsAfter2, 0);
      assert(econ.modalTxt.includes('±3 монет') && econ.modalTxt.includes('1 еда'), 'Heist menu must display halved coins and 1 food');
      return { pusya: econ.tblPusya, mosq: econ.tblMosq, monty: econ.tblMonty };
    });

    // 3. Tasks 3 & 4: New Friend & Situational Animations + Legacy Upgrades + Contact Strips
    await check('3. Tasks 3 & 4: New friend animations, situational animations & legacy upgrades with 0 errors', async () => {
      const snapHash = () => page.evaluate(() => {
        const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(20, 100, 140, 220).data;
        let h = 0;
        for (let i = 0; i < d.length; i += 16) h = (h + d[i] + d[i + 1] + d[i + 2]) | 0;
        return h;
      });
      const captureStrip = async (setupFn, poses, outName) => {
        const frames = [], hashes = [];
        for (let i = 0; i < poses.length; i++) {
          await page.evaluate(({ fnStr, pose, idx }) => {
            eval('(' + fnStr + ')')(pose, idx);
            __game.APP.advance(160);
          }, { fnStr: setupFn.toString(), pose: poses[i], idx: i });
          hashes.push(await snapHash());
          if (SAVE_SHOTS) {
            const p = path.join(QA_DIR, `_tmp_${outName}_${i}.png`);
            await page.screenshot({ path: p });
            frames.push(p);
          }
        }
        makeContactStrip(frames, outName);
        return new Set(hashes).size;
      };

      await page.evaluate(() => { __game.ROOMS.setClock(13.0); __game.HOME.setRoomLight('kitchen', true); });
      const pusyaVars = await captureStrip((pose) => {
        __game.HOME.goTo('kitchen', true);
        __game.FRIENDS._setPose('pusya', pose, 2.5);
      }, ['groom', 'arch', 'sniff', 'nuzzle'], 'v110_strip_pusya_new.png');

      const montyVars = await captureStrip((pose) => {
        __game.HOME.goTo('balcony', true);
        __game.FRIENDS._setPose('monty', pose, 2.5);
      }, ['peekPop', 'brushPaws', 'bellyPat', 'drowsy'], 'v110_strip_monty_new.png');

      const mosqVars = await captureStrip((pose) => {
        __game.HOME.goTo('bath', true);
        __game.HOME.setRoomLight('bath', true);
        __game.FRIENDS._setPose('mosq', pose, 2.5);
      }, ['loop', 'checkup', 'buzzShake', 'groomAnt'], 'v110_strip_mosq_new.png');

      const zhukVars = await captureStrip((pose) => {
        __game.HOME.goTo('hall', true);
        __game.FRIENDS._setPose('zhuk', pose, 2.5);
      }, ['flip', 'hover', 'scheme', 'spinHop'], 'v110_strip_zhuk_new.png');

      const sitVars = await captureStrip((actName) => {
        __game.HOME.goTo('zal', true);
        __game.GAME.S.sleeping = false;
        __game.GAME.S.light = true;
        __game.HOME.act(actName);
      }, ['warmPaws', 'hungrySniff', 'freshLaundry', 'chillyShiver'], 'v110_strip_situational.png');

      // Legacy upgrades strip: frog, stars, disco, bath bubbles
      const legVars = await captureStrip((idx) => {
        if (idx === 0) { __game.HOME.goTo('hall', true); __game.GAGS.hit('hall', 160, 265); }
        else if (idx === 1) { __game.HOME.goTo('kitchen', true); __game.HOME.setRoomLight('kitchen', true); }
        else if (idx === 2) { __game.HOME.goTo('bath', true); __game.HOME.setRoomLight('bath', true); }
        else { __game.HOME.goTo('zal', true); __game.ROOMS.setClock(0.5); }
      }, [0, 1, 2, 3], 'v110_strip_legacy_upgrades.png');

      assert(pusyaVars >= 3, 'Pusya new animations must produce distinct visual frames');
      assert(montyVars >= 3, 'Monty new animations must produce distinct visual frames');
      assert(mosqVars >= 3, 'Moskit new animations must produce distinct visual frames');
      assert(zhukVars >= 3, 'Zhuchok new animations must produce distinct visual frames');
      assert(sitVars >= 3, 'Situational animations must produce distinct visual frames');
      assert(legVars >= 3, 'Legacy upgrades strip must render distinct frames');
      assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
      return { pusyaVars, montyVars, mosqVars, zhukVars, sitVars, legVars, errors: errors.length };
    });

  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
