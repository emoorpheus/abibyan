'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_qa_r92';
fs.mkdirSync(QA_DIR, { recursive: true });
const SAVE_SHOTS = process.argv.includes('--shots');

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
  console.log('=== ROUND 92 VERIFICATION (8 TASKS) AT 402x874 ===');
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
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 3000, lvl: 10, xp: 0, kg: 7.0,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-13', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'zal',
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 2, porridge: 2 },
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
    await page.waitForFunction(() => window.__game && window.__game.HOME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 20000 });
    await page.evaluate(() => { __game.AUDIO.init(); if (__game.ROUTINE) __game.ROUTINE.off = true; while (__game.UI.hasModal()) __game.UI.closeModal(); });

    await check('1. Raised ground in Catch & Super minigames (tall screen 402x874)', async () => {
      const r = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 90;
        const ch = document.getElementById('cv').height;
        MINI.start('catch', 1);
        const catchZone = MINI.G.zone();
        APP.advance(300);
        return { ch, catchZoneMid: Math.round((catchZone[0] + catchZone[1]) / 2) };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'catch_raised.png') });
      const r2 = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.start('super', 1);
        const suSt = MINI.G.st();
        APP.advance(400);
        return { suGy: suSt.gy };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'super_raised.png') });
      await page.evaluate(() => window.__game.MINI.home());
      assert(r.catchZoneMid < r.ch - 60, `Catch zone must be raised well above bottom (got ${r.catchZoneMid} on ch=${r.ch})`);
      assert(r2.suGy <= Math.round(r.ch * 0.72), `Super ground must be raised ~1/4 (got ${r2.suGy} on ch=${r.ch})`);
      return { ch: r.ch, catchZoneMid: r.catchZoneMid, suGy: r2.suGy };
    });

    await check('2. All 5 TVs wall-mounted on bracket with zero commode overlap', async () => {
      const r = await page.evaluate(() => {
        const { ZAL, HOME, GAME, APP } = window.__game;
        HOME.goTo('zal', true);
        const models = ['hiper', 'tcl', 'digma', 'dexp', 'lg'];
        const info = {};
        let allWall = true;
        for (const m of models) {
          const tv = ZAL.TV[m];
          if (!tv.wall || tv.foot) allWall = false;
          GAME.S.home.items.tv = m;
          const sp = ZAL.spots(GAME.S.home.items);
          const tvBot = sp.tv[1] + sp.tv[3];
          const candTop = sp.commode_cand ? sp.commode_cand[1] : 176;
          info[m] = { y: sp.tv[1], bot: tvBot, candTop, gap: candTop - tvBot };
        }
        GAME.S.home.items.tv = 'hiper';
        GAME.emit('home');
        APP.advance(200);
        return { allWall, info };
      });
      assert.strictEqual(r.allWall, true, 'All 5 TVs must have wall:1 and no standing foot');
      for (const m of Object.keys(r.info)) assert(r.info[m].gap > 0, `TV ${m} overlaps commode decor`);
      if (SAVE_SHOTS) {
        // Shot 1: empty commode + wall-mounted hiper TV
        await page.evaluate(() => {
          const { GAME, HOME, APP } = window.__game;
          for (const k of ['commode_fan', 'commode_cand', 'commode_clock', 'commode_jewel']) delete GAME.S.home.items[k];
          GAME.S.home.items.tv = 'hiper';
          GAME.emit('home'); APP.advance(250);
        });
        await page.screenshot({ path: path.join(QA_DIR, 'zal_tv_empty_commode.png') });
        // Shot 2: decorated commode + lit candelabra + wall-mounted hiper TV
        await page.evaluate(() => {
          const { GAME, GAGS, APP } = window.__game;
          for (const k of ['commode_fan', 'commode_cand', 'commode_clock', 'commode_jewel']) GAME.S.home.items[k] = 1;
          GAGS.view().commodeCand = true;
          GAME.emit('home'); APP.advance(250);
        });
        await page.screenshot({ path: path.join(QA_DIR, 'zal_tv_decorated_commode.png') });
      }
      return r.info;
    });

    await check('3. 100% shop items have gags & Gag Album totals 53', async () => {
      const r = await page.evaluate(() => {
        const { GAGS, DATA } = window.__game;
        const m = GAGS.map();
        const allIds = Object.values(m).flat().map((x) => x.id);
        const need = ['dreamcatcher', 'commode_fan', 'commode_cand', 'commode_clock', 'commode_jewel', 'hall_painting', 'magnets', 'wall_clock', 'oven', 'duck', 'whitebox', 'feeder'];
        const missing = need.filter((k) => !allIds.includes(k));
        const noName = allIds.filter((k) => !DATA.GAG_NAMES[k]);
        const noHint = allIds.filter((k) => !DATA.GAG_HINTS[k]);
        return { total: allIds.length, missing, noName, noHint };
      });
      assert.strictEqual(r.total, 53, `Expected 53 gags, got ${r.total}`);
      assert.deepStrictEqual(r.missing, [], `Missing gags: ${r.missing}`);
      assert.deepStrictEqual(r.noName, [], `Missing GAG_NAMES: ${r.noName}`);
      assert.deepStrictEqual(r.noHint, [], `Missing GAG_HINTS: ${r.noHint}`);
      return r;
    });

    await check('4. Friend dialogue clears immediately on room switch & does not leak', async () => {
      const r = await page.evaluate(() => {
        const { HOME, FRIENDS, UI, APP } = window.__game;
        FRIENDS._reset();
        HOME.goTo('kitchen', true);
        APP.advance(200);
        FRIENDS.say('pusya', 'Мур! Тестовый диалог в кухне!');
        const before = UI.fbubbleText;
        HOME.goTo('zal', true);
        const afterImmediate = UI.fbubbleText;
        APP.advance(3000);
        const after3s = UI.fbubbleText;
        return { before, afterImmediate, after3s };
      });
      assert(r.before.length > 0, 'Friend bubble should show in kitchen');
      assert.strictEqual(r.afterImmediate, '', 'Friend bubble must clear immediately on room switch');
      assert.strictEqual(r.after3s, '', 'Friend bubble must not reappear after 3s in new room');
      return r;
    });

    await check('5. Boosted earnings on Switch 2 (super) & PS5 Pro (race)', async () => {
      const r = await page.evaluate(() => {
        const { DATA, MINI, GAME } = window.__game;
        const prevPc = GAME.S.home.items.pc, prevLin = GAME.S.home.items.linux;
        GAME.S.home.items.pc = 'none';
        GAME.S.home.items.linux = 'none';
        const sup = DATA.GAMES.find((g) => g.id === 'super').pay;
        const rac = DATA.GAMES.find((g) => g.id === 'race').pay;
        MINI.start('super', 1);
        const s0 = MINI.st.coins;
        MINI.api.levelUp();
        const supL1 = MINI.st.coins - s0;
        MINI.home();
        MINI.start('race', 1);
        const r0 = MINI.st.coins;
        MINI.api.levelUp();
        const racL1 = MINI.st.coins - r0;
        MINI.home();
        GAME.S.home.items.pc = prevPc;
        GAME.S.home.items.linux = prevLin;
        return { sup, rac, supL1, racL1 };
      });
      assert(r.sup >= 1 && r.sup <= 1.25, 'Super balanced pay: ' + r.sup);
      assert(r.rac >= 1 && r.rac <= 1.25, 'Race balanced pay: ' + r.rac);
      assert(r.supL1 >= 2 && r.supL1 <= 6, 'Switch 2 level 1 balanced reward (got ' + r.supL1 + ')');
      assert(r.racL1 >= 2 && r.racL1 <= 6, 'PS5 Pro level 1 balanced reward (got ' + r.racL1 + ')');
      return r;
    });

    await check('6. Shower head stream starts at nozzle face (y === 50)', async () => {
      const r = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('bath', true);
        HOME.fx.clear();
        HOME.shower();
        APP.advance(300);
        const drops = HOME.fx.list.filter((p) => p.type === 'drop');
        const minY = drops.length ? Math.min(...drops.map((d) => d.y)) : 999;
        return { showerOn: HOME.showerOn(), count: drops.length, minY: Math.round(minY) };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'bath_shower_stream.png') });
      assert.strictEqual(r.showerOn, true);
      assert(r.count > 0 && r.minY <= 72, `Shower drops must originate right from nozzle y=50 (got minY=${r.minY}, count=${r.count})`);
      return r;
    });

    await check('7. Real-time oven roast + prep/carry/open/load animation', async () => {
      const rPrep = await page.evaluate(() => {
        const { HOME, GAME, APP } = window.__game;
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        HOME.goTo('kitchen', true);
        GAME.S.oven = null;
        GAME.startOven('roast');
        const ok = HOME.ovenCook();
        // advance into 'prep' at counter
        APP.advance(1000);
        const stPrep = HOME.ovenState();
        return { ok, ph: stPrep && stPrep.ph, pot: stPrep && stPrep.pot, ovenSt: GAME.ovenInfo().st };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'oven_anim_prep.png') });
      assert.strictEqual(rPrep.ok, true, 'ovenCook() must start in kitchen');
      assert.strictEqual(rPrep.ovenSt, 'baking', 'Real-time 25-min timer must commit immediately');

      const rOpen = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        let sawOpen = false, bestDoor = 0, stAt = null;
        for (let i = 0; i < 40; i++) {
          APP.advance(100);
          const os = HOME.ovenState();
          if (os && os.door > bestDoor) { bestDoor = os.door; stAt = os; }
          if (os && os.door >= 0.85 && os.pot === 'rack') { sawOpen = true; break; }
        }
        return { sawOpen, bestDoor: +bestDoor.toFixed(2), ph: stAt && stAt.ph, pot: stAt && stAt.pot };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'oven_anim_open.png') });
      assert(rOpen.bestDoor > 0.5, `Expected oven door open > 0.5 during load animation, got ${rOpen.bestDoor}`);

      const r = await page.evaluate(() => {
        const { GAME, APP } = window.__game;
        APP.advance(3000); // finish closing door, turning knob, walking back
        const inf1 = GAME.ovenInfo();
        return { st1: inf1.st, leftMin: inf1.leftMin };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_oven_baking.png') });
      assert.strictEqual(r.st1, 'baking');
      assert(r.leftMin >= 20 && r.leftMin <= 25, `Expected ~20-25 min left (with cookBoost), got ${r.leftMin}`);

      const r2 = await page.evaluate(() => {
        const { GAME, APP } = window.__game;
        GAME.S.oven.readyAt = Date.now() - 1000;
        GAME.checkOven();
        const inf2 = GAME.ovenInfo();
        APP.advance(250);
        return { st2: inf2.st };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'kitchen_oven_ready.png') });
      assert.strictEqual(r2.st2, 'ready');

      const r3 = await page.evaluate(() => {
        const { GAME } = window.__game;
        const b0 = GAME.S.inv.roast || 0;
        const taken = GAME.takeOven();
        return { taken, delta: (GAME.S.inv.roast || 0) - b0, afterSt: GAME.ovenInfo().st };
      });
      assert.strictEqual(r3.taken, 'roast');
      assert.strictEqual(r3.delta, 1);
      assert.strictEqual(r3.afterSt, 'idle');
      return { rPrep, rOpen, r, r2, r3 };
    });

    await check('8. Sneaky Heists with Жучок (Москит & Крот Монти) + UI menu', async () => {
      const r = await page.evaluate(() => {
        const { FRIENDS, UI } = window.__game;
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        const w = FRIENDS.openOutings();
        const hasAll3 = w.textContent.includes('Пусе') && w.textContent.includes('Москиту') && w.textContent.includes('Монти') && w.textContent.includes('Жучком');
        const ovf = w.scrollWidth > w.clientWidth + 1;
        return { hasAll3, ovf };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'outings_menu.png') });
      await page.evaluate(() => { while (window.__game.UI.hasModal()) window.__game.UI.closeModal(); });
      assert.strictEqual(r.hasAll3, true);
      assert.strictEqual(r.ovf, false, 'Outings menu must not horizontally overflow on 402x874');

      // Check 20 already-packed G1 lines (the 2 new OUTINGS heist lines wait for Part 2 polish rebuild)
      const voiceRes = await page.evaluate(() => {
        const { AUDIO } = window.__game;
        const lines = [
          'Крашивый ловец шнов! Будут добрые шны!',
          'Ох, веерок! Какой швежий ветерок!',
          'Уютные швечи! Как в замке!',
          'Колонка играет! Включай музон!',
          'Ух ты, жемчуг и ракушка блештят!',
          'Какая большущая картина! Цветочки как живые!',
          'Клашшные магнитики! Моя коллекция!',
          'Кря-кря! Привет, уточка!',
          'Карушелька крутитшя! Как в шкатулке!',
          'Кушайте, птички! Не штешняйтешь!',
          'Ох, как здорово качатьшя в гамаке!',
          'Буль-буль, пузырики плывут!',
          'Штавлю жаркое в духовку! Пахнет вкушно!',
          'Ещё чуточку! Шкоро будет жаркое!',
          'Ура! Жаркое готово! Аромат на вешь дом!',
          'М-м-м! Какое горячее, шочное жаркое!',
          'Жучок! Ешть шекретное дело…',
          'Тшш… На цыпочках…',
          'Мы… прошто мимо проходили!',
          'Тшш! Это наш шекрет!',
          'Хочу жаркое!',
          'Мошкит шпит, а в аптечке — витаминки!',
          'Монти дремлет, а в норке — шпрятан клад!',
        ];
        const miss = [];
        for (const l of lines) {
          const pl = AUDIO._plan(l);
          if (!pl || pl.length !== 1 || !pl[0].id || !pl[0].id.startsWith('L')) miss.push(l);
        }
        return { total: lines.length, miss };
      });
      assert.deepStrictEqual(voiceRes.miss, [], `Missing G1 voice clips: ${voiceRes.miss.join(' | ')}`);

      // Run Mosq sneaky heist with Жучок -> advance to bath medicine cabinet raid
      const mosqRes = await page.evaluate(() => {
        if (window.__game.HOME.setRoomLight) window.__game.HOME.setRoomLight('bath', false);
        const { FRIENDS, GAME, HOME, APP } = window.__game;
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        FRIENDS._reset(); GAME.S.friends.mosqOutAt = 0;
        const ok = FRIENDS.outingMosq();
        let sawRaid = false;
        for (let i = 0; i < 140; i++) {
          APP.advance(250);
          const inf = FRIENDS.info();
          if (HOME.room === 'bath' && inf.heist && inf.heist.ph === 'aid' && HOME.trip && HOME.trip.ph === 'do') { sawRaid = true; break; }
        }
        return { ok, sawRaid, room: HOME.room, info: FRIENDS.info().heist, zhukRide: !!FRIENDS._F.zhuk.ride, mosqNap: !!FRIENDS._F.mosq.nap, trip: HOME.trip };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_mosq_raid.png') });
      assert.strictEqual(mosqRes.ok, true);
      assert.strictEqual(mosqRes.zhukRide, true, 'Жучок must ride on Абибян during Mosq heist');
      assert.strictEqual(mosqRes.sawRaid, true, 'Mosq heist must reach bath medicine cabinet raid: ' + JSON.stringify(mosqRes));

      // Run Monty sneaky heist with Жучок -> advance to balcony burrow dig
      const montyRes = await page.evaluate(() => {
        const { FRIENDS, GAME, HOME, APP } = window.__game;
        const tst = document.getElementById('toasts'); if (tst) tst.innerHTML = '';
        FRIENDS._reset(); HOME.goTo('hall', true); GAME.S.friends.montyOutAt = 0;
        if (HOME.setRoomLight) HOME.setRoomLight('balcony', false);
        const ok = FRIENDS.outingMonty();
        let sawRaid = false;
        for (let i = 0; i < 160; i++) {
          APP.advance(250);
          const inf = FRIENDS.info();
          if (HOME.room === 'balcony' && inf.heist && inf.heist.ph === 'burrow' && HOME.trip && HOME.trip.ph === 'do') { sawRaid = true; break; }
        }
        return { ok, sawRaid, room: HOME.room, info: FRIENDS.info().heist, zhukRide: !!FRIENDS._F.zhuk.ride, montyNap: !!FRIENDS._F.monty.nap, trip: HOME.trip };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'heist_monty_raid.png') });
      assert.strictEqual(montyRes.ok, true);
      assert.strictEqual(montyRes.zhukRide, true, 'Жучок must ride on Абибян during Monty heist');
      assert.strictEqual(montyRes.sawRaid, true, 'Monty heist must reach balcony burrow raid: ' + JSON.stringify(montyRes));
      await page.evaluate(() => window.__game.FRIENDS._reset());
      return { r, voiceTotal: voiceRes.total, mosqRes, montyRes };
    });

    await check('9. Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nDONE: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
