'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const QA_DIR = '/tmp/abibyan_qa_v105';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

(async () => {
  console.log('=== v105 VERIFICATION (HEISTS + LIGHTING + RECOVERY) AT 402x874 ===');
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
      await page.evaluate(({ r, fnStr }) => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        if (HOME.room !== r) HOME.goTo(r, true);
        APP.advance(120);
        const sp = ROOMS.spots(r, GAME.S.home.items);
        const rc = (new Function('sp', 'return (' + fnStr + ')(sp)'))(sp);
        const x = Math.round(rc[0] + rc[2] / 2);
        const y = Math.round(rc[1] + rc[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(x, y); HOME.up(x, y);
        APP.advance(200);
      }, { r: room, fnStr: pickRect.toString() });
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

    await check('5. Hallway plafond beam gradient smoothness at y=180', async () => {
      const lit = await page.evaluate(() => {
        __game.HOME.goTo('hall', true);
        __game.HOME.setRoomLight('hall', true);
        __game.APP.advance(200);
        const c = document.getElementById('cv');
        const x = c.getContext('2d');
        const ty = __game.HOME.topY();
        const avg = (x0, y0, w, h) => {
          const d = x.getImageData(x0, y0 + ty, w, h).data;
          let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return s / (d.length / 4);
        };
        return {
          midAbove: Math.round(avg(70, 174, 40, 4)),
          midBelow: Math.round(avg(70, 182, 40, 4)),
        };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'hall_plafond_on.png') });
      assert(Math.abs(lit.midAbove - lit.midBelow) < 18, `Hall plafond beam must not abruptly cut at y=180 (above=${lit.midAbove}, below=${lit.midBelow})`);
      return lit;
    });

    // Absorbed from verify_v107.js: heist darkness prerequisite & caught choreography
    await check('6. Heists blocked when lit, caught turns light ON & penalizes target -15 / zhuk -2', async () => {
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
        for (let i = 0; i < 120; i++) { APP.advance(250); if (!FRIENDS.info().heist) break; }
        return { ok, inter, lightTurnedOn, fpP0, fpZ0, fpP1: GAME.S.friends.pusya.fp, fpZ1: GAME.S.friends.zhuk.fp };
      });
      assert.strictEqual(caught.ok, true);
      assert.strictEqual(caught.inter, true);
      assert.strictEqual(caught.lightTurnedOn, true, 'Caught choreography must turn room light ON immediately');
      assert.strictEqual(caught.fpP1, caught.fpP0 - 15, 'Target friend friendship must drop -15 on caught');
      assert.strictEqual(caught.fpZ1, caught.fpZ0 - 2, 'Zhuchok friendship must drop -2 on caught');
      return { blocked, caught };
    });

    // Absorbed from verify_v108.js: Zhuchok-only light hint (0 toasts) & Moskit right-side bath entry
    await check('6b. Zhuchok-only light-ON hint (0 toasts) & Moskit right-side bath entry (entryX > 160)', async () => {
      const hintRes = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP, UI } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.mosqOutAt = 0;
        HOME.goTo('hall', true);
        APP.advance(120);
        HOME.setRoomLight('bath', true);
        const tBefore = document.getElementById('toasts').children.length;
        const blocked = FRIENDS.outingMosq();
        APP.advance(120);
        const tAfter = document.getElementById('toasts').children.length;
        const bubText = (UI.fbubbleText || '').trim();
        return { blocked, toastDelta: tAfter - tBefore, bubVisible: bubText.length > 0 };
      });
      assert.strictEqual(hintRes.blocked, false);
      assert.strictEqual(hintRes.toastDelta, 0, 'Lights-ON block must NOT show UI toast');
      assert.strictEqual(hintRes.bubVisible, true, 'Lights-ON block must show Zhuchok bubble');

      const entryX = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP } = window.__game;
        FRIENDS._reset();
        GAME.S.friends.mosqOutAt = 0;
        HOME.goTo('hall', true);
        APP.advance(120);
        HOME.setRoomLight('bath', false);
        if (!FRIENDS.outingMosq()) return null;
        let ex = null;
        for (let i = 0; i < 200; i++) {
          APP.advance(150);
          if (HOME.room === 'bath' && ex === null) { ex = Math.round(HOME.mk.x); break; }
        }
        return ex;
      });
      assert(entryX > 160, `Moskit heist must enter bath from right/washer side (x=${entryX})`);
      return { ...hintRes, entryX };
    });

    // Absorbed from verify_v109.js: Zhuchok recovery after failed/interrupted heists
    await check('6c. Zhuchok recovers cleanly after failed/interrupted heists (Pusya/Moskit timeout + Monty mid-caught switch)', async () => {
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

        const started1 = FRIENDS.heist('test');
        const sawHGame1 = waitHeistEnd();
        const zAfter1 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        GAME.S.friends.mosqOutAt = 0;
        const started2 = FRIENDS.outingMosq();
        const sawHGame2 = waitHeistEnd();
        const zAfter2 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        GAME.S.friends.montyOutAt = 0;
        const started3 = FRIENDS.outingMonty();
        for (let i = 0; i < 300; i++) {
          APP.advance(150);
          if (FRIENDS.heistState()) {
            for (let j = 0; j < 110; j++) APP.advance(150);
            break;
          }
        }
        HOME.goTo('zal', true);
        APP.advance(100);
        HOME.goTo('hall', true);
        APP.advance(200);
        const zAfter3 = FRIENDS.info().here.find((f) => f.id === 'zhuk');

        HOME.setRoomLight('kitchen', false);
        GAME.S.friends.heistAt = 0;
        const canLaunchNext = FRIENDS.heist('test');
        HOME.goTo('zal', true);
        HOME.goTo('hall', true);
        APP.advance(100);
        while (UI.hasModal()) UI.closeModal();
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';

        return { started1, sawHGame1, z1: zAfter1 || null, started2, sawHGame2, z2: zAfter2 || null, started3, z3: zAfter3 || null, canLaunchNext };
      });
      assert.strictEqual(res.started1 && res.sawHGame1, true, 'Pusya heist failed to start/run');
      assert(res.z1 && (res.z1.mode === 'home' || res.z1.mode === 'guest' || res.z1.mode === 'party'), 'Zhuchok must recover after Pusya timeout: ' + JSON.stringify(res.z1));
      assert.strictEqual(res.started2 && res.sawHGame2, true, 'Moskit heist failed to start/run');
      assert(res.z2 && (res.z2.mode === 'home' || res.z2.mode === 'guest'), 'Zhuchok must recover after Moskit timeout: ' + JSON.stringify(res.z2));
      assert.strictEqual(res.started3, true, 'Monty heist failed to start');
      assert(res.z3 && (res.z3.mode === 'home' || res.z3.mode === 'guest'), 'Zhuchok must recover after interrupted Monty heist: ' + JSON.stringify(res.z3));
      assert.strictEqual(res.canLaunchNext, true, 'Subsequent heist must start cleanly');
      return { z1: res.z1, z2: res.z2, z3: res.z3, canLaunchNext: res.canLaunchNext };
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
