'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_qa_v105';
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
  console.log('=== v105 VERIFICATION (HEISTS + LIGHTING + ANIMATIONS) AT 402x874 ===');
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
        v: 9, name: 'Абибян', named: true, coins: 200, lvl: 10, xp: 0, kg: 6.5,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-13', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'hall',
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1
        },
        home: {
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
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.FRIENDS && window.__game.GAME, null, { timeout: 20000 });
    await page.evaluate(() => { __game.AUDIO.init(); if (__game.ROUTINE) __game.ROUTINE.off = true; while (__game.UI.hasModal()) __game.UI.closeModal(); });

    const driveHeistToInteractive = async (target) => {
      return await page.evaluate((t) => {
        const { FRIENDS, GAME, HOME, APP } = window.__game;
        FRIENDS._reset();
        HOME.goTo('hall', true);
        if (HOME.setRoomLight) HOME.setRoomLight(t === 'pusya' ? 'kitchen' : t === 'mosq' ? 'bath' : 'balcony', false);
        GAME.S.friends.heistAt = 0;
        GAME.S.friends.mosqOutAt = 0;
        GAME.S.friends.montyOutAt = 0;
        const ok = t === 'pusya' ? FRIENDS.heist('card') : t === 'mosq' ? FRIENDS.outingMosq() : FRIENDS.outingMonty();
        let active = false;
        for (let i = 0; i < 200; i++) {
          APP.advance(250);
          if (FRIENDS.heistInteractive()) { active = true; break; }
        }
        const st = FRIENDS.heistState();
        const hud = document.getElementById('heist-ui');
        const rect = hud ? hud.getBoundingClientRect() : null;
        return { ok, active, st, hudVisible: !!(hud && !hud.classList.contains('hidden')), bottomGap: rect ? Math.round(window.innerHeight - rect.bottom) : -1 };
      }, target);
    };

    const tapRoomSpot = async (room, pickRect) => {
      await page.evaluate((r) => {
        const { HOME, APP } = window.__game;
        if (HOME.room !== r) HOME.goTo(r, true);
        APP.advance(120);
      }, room);
      const rect = await page.evaluate(({ r, fnStr }) => {
        const sp = window.__game.ROOMS.spots(r, window.__game.GAME.S.home.items);
        return (new Function('sp', 'return (' + fnStr + ')(sp)'))(sp);
      }, { r: room, fnStr: pickRect.toString() });
      const pt = await page.evaluate((rc) => {
        const cv = document.getElementById('cv');
        const b = cv.getBoundingClientRect();
        const ty = window.__game.HOME.topY();
        return {
          x: b.left + (rc[0] + rc[2] / 2) / 180 * b.width,
          y: b.top + (rc[1] + rc[3] / 2 + ty) / cv.height * b.height
        };
      }, rect);
      await page.mouse.click(pt.x, pt.y);
      await page.evaluate(() => { window.__game.APP.advance(200); });
    };

    const finishHeist = async (action) => {
      return await page.evaluate((act) => {
        const { FRIENDS, APP } = window.__game;
        FRIENDS.heistAct(act);
        for (let i = 0; i < 120; i++) {
          APP.advance(250);
          if (!FRIENDS.info().heist) break;
        }
        return { done: !FRIENDS.info().heist };
      }, action);
    };

    await check('1. Outings menu shows alertness levels & no overflow', async () => {
      const r = await page.evaluate(() => {
        const { FRIENDS } = window.__game;
        const w = FRIENDS.openOutings();
        const txt = w.textContent || '';
        const count = (txt.match(/Осторожность: ур\./g) || []).length;
        const ovf = w.scrollWidth > w.clientWidth + 1;
        return { count, ovf };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'outings_menu.png') });
      await page.evaluate(() => { while (window.__game.UI.hasModal()) window.__game.UI.closeModal(); });
      assert.strictEqual(r.count, 3, 'Expected 3 alertness labels in outings menu');
      assert.strictEqual(r.ovf, false, 'Outings menu must not horizontally overflow');
      return r;
    });

    await check('2. Pusya heist: HUD, win reward + level up, fail mirror penalty', async () => {
      const before = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('pusya') }));
      const start = await driveHeistToInteractive('pusya');
      assert.strictEqual(start.ok, true);
      assert.strictEqual(start.active, true, 'Pusya heist must enter interactive phase');
      assert.strictEqual(start.hudVisible, true);
      assert(start.bottomGap >= 12, `Heist HUD must stay above bottom safe area (gap=${start.bottomGap})`);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_pusya_active.png') });

      await finishHeist('win');
      const afterWin = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('pusya') }));
      assert.strictEqual(afterWin.coins, before.coins + 3, 'Pusya Lv1 win must award +3 coins');
      assert.strictEqual(afterWin.lvl, before.lvl + 1, 'Pusya win must increment difficulty');

      const start2 = await driveHeistToInteractive('pusya');
      assert.strictEqual(start2.active, true);
      await finishHeist('fail');
      const afterFail = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('pusya') }));
      assert.strictEqual(afterFail.coins, afterWin.coins - 4, 'Pusya Lv2 fail must confiscate exact 4 coins');
      assert.strictEqual(afterFail.lvl, afterWin.lvl - 1, 'Pusya fail must decrement difficulty');
      return { before, afterWin, afterFail };
    });

    await check('3. Moskit heist: active cast HUD, Lv1 win +3, Lv2 fail -4', async () => {
      const before = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('mosq') }));
      const start = await driveHeistToInteractive('mosq');
      assert.strictEqual(start.active, true, 'Moskit heist must enter interactive phase');
      assert.strictEqual(start.st.stage, 'cast');
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_mosq_active.png') });

      await finishHeist('win');
      const afterWin = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('mosq') }));
      assert.strictEqual(afterWin.coins, before.coins + 3);
      assert.strictEqual(afterWin.lvl, before.lvl + 1);

      const start2 = await driveHeistToInteractive('mosq');
      assert.strictEqual(start2.active, true);
      await finishHeist('fail');
      const afterFail = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('mosq') }));
      assert.strictEqual(afterFail.coins, afterWin.coins - 4);
      assert.strictEqual(afterFail.lvl, afterWin.lvl - 1);
      return { before, afterWin, afterFail };
    });

    await check('4. Monty heist: active dig HUD, Lv1 win +4, idle timeout fails & clamps at 0', async () => {
      const before = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('monty') }));
      const start = await driveHeistToInteractive('monty');
      assert.strictEqual(start.active, true, 'Monty heist must enter interactive phase');
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_monty_active.png') });

      await finishHeist('win');
      const afterWin = await page.evaluate(() => ({ coins: __game.GAME.S.coins, lvl: __game.GAME.heistLevel('monty') }));
      assert.strictEqual(afterWin.coins, before.coins + 4);
      assert.strictEqual(afterWin.lvl, before.lvl + 1);

      // Test idle timeout failure + zero clamping with 3 coins and empty inventory
      await page.evaluate(() => { __game.GAME.S.coins = 3; __game.GAME.S.inv = {}; __game.GAME.save(true); });
      const start2 = await driveHeistToInteractive('monty');
      assert.strictEqual(start2.active, true);
      const afterTimeout = await page.evaluate(() => {
        const { FRIENDS, GAME, APP } = window.__game;
        for (let i = 0; i < 80; i++) { APP.advance(250); if (!FRIENDS.heistInteractive()) break; }
        for (let i = 0; i < 120; i++) { APP.advance(250); if (!FRIENDS.info().heist) break; }
        return { coins: GAME.S.coins, lvl: GAME.heistLevel('monty'), active: FRIENDS.heistInteractive() };
      });
      assert.strictEqual(afterTimeout.active, false, 'Idle timeout must end interactive heist');
      assert.strictEqual(afterTimeout.coins, 0, 'Coins must clamp at 0 on penalty');
      assert.strictEqual(afterTimeout.lvl, afterWin.lvl - 1);
      return { before, afterWin, afterTimeout };
    });

    await check('5. Hallway 3-state lighting & smooth gradient check', async () => {
      const readHall = async () => await page.evaluate(() => {
        const c = document.getElementById('cv');
        const x = c.getContext('2d');
        const ty = __game.HOME.topY();
        const avg = (x0, y0, w, h) => {
          const d = x.getImageData(x0, y0 + ty, w, h).data;
          let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return s / (d.length / 4);
        };
        return {
          pl: __game.HOME.things().plafond,
          sc: __game.HOME.things().sconces,
          wall: Math.round(avg(40, 110, 40, 40)),
          midAbove: Math.round(avg(70, 174, 40, 4)),
          midBelow: Math.round(avg(70, 182, 40, 4)),
          floor: Math.round(avg(60, 250, 60, 30)),
        };
      });
      await page.evaluate(() => { __game.HOME.goTo('hall', true); __game.APP.advance(200); });
      const lit = await readHall();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'hall_plafond_on.png') });
      await tapRoomSpot('hall', (sp) => sp.plafond);
      const dim = await readHall();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'hall_sconces_only.png') });
      await tapRoomSpot('hall', (sp) => sp.sconces[0]);
      const dark = await readHall();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'hall_both_off.png') });
      assert.strictEqual(dim.pl, false);
      assert.strictEqual(dim.sc, true);
      assert.strictEqual(dark.pl, false);
      assert.strictEqual(dark.sc, false);
      assert(Math.abs(lit.midAbove - lit.midBelow) < 18, `Hall plafond beam must not abruptly cut at y=180 (above=${lit.midAbove}, below=${lit.midBelow})`);
      assert(dim.wall >= dark.wall + 30, `Hall sconces must clearly illuminate wall vs both OFF (dim=${dim.wall}, dark=${dark.wall})`);
      return { lit, dim, dark };
    });

    await check('6. Kitchen 3-state lighting & candle illumination check', async () => {
      const readKitchen = async () => await page.evaluate(() => {
        const c = document.getElementById('cv');
        const x = c.getContext('2d');
        const ty = __game.HOME.topY();
        const avg = (x0, y0, w, h) => {
          const d = x.getImageData(x0, y0 + ty, w, h).data;
          let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return s / (d.length / 4);
        };
        return {
          lamp: __game.HOME.things().floorLamp,
          candles: !!__game.GAGS.view().candles,
          table: Math.round(avg(110, 190, 34, 34)),
        };
      });
      await page.evaluate(() => { __game.HOME.goTo('kitchen', true); __game.HOME.setRoomLight('kitchen', true); __game.GAGS.view().candles = true; __game.APP.advance(200); });
      const lit = await readKitchen();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_ceiling_on.png') });
      await tapRoomSpot('kitchen', (sp) => sp.ceilingLight);
      const cOnly = await readKitchen();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_candles_only.png') });
      await page.evaluate(() => { __game.GAGS.view().candles = false; __game.APP.advance(200); });
      const dark = await readKitchen();
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_all_off.png') });
      assert.strictEqual(cOnly.lamp, false);
      assert.strictEqual(cOnly.candles, true);
      assert(cOnly.table >= dark.table + 35, `Lit candles must strongly illuminate table vs all OFF (candles=${cOnly.table}, dark=${dark.table})`);
      return { lit, cOnly, dark };
    });

    await check('7. Adaptive difficulty persists after reload', async () => {
      await page.evaluate(() => { __game.GAME.setHeistLevel('pusya', 4); __game.GAME.setHeistLevel('monty', 3); });
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => window.__game && window.__game.GAME, null, { timeout: 20000 });
      const lvls = await page.evaluate(() => ({ pusya: __game.GAME.heistLevel('pusya'), monty: __game.GAME.heistLevel('monty') }));
      assert.strictEqual(lvls.pusya, 4);
      assert.strictEqual(lvls.monty, 3);
      return lvls;
    });

    await check('8. Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nDONE: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
