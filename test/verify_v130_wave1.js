'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v130_qa';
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

(async () => {
  console.log('=== v130 WAVE 1 VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  // 1. Static checks
  await check('1. Static invariants: 0 .rotate( in src/, sw.js v130, scoped PX.canvas', async () => {
    const srcDir = path.join(ROOT, 'src');
    const rotHits = [];
    for (const f of fs.readdirSync(srcDir)) {
      if (!f.endsWith('.js')) continue;
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      if (/\.rotate\s*\(/.test(txt)) rotHits.push(f);
    }
    assert.deepStrictEqual(rotHits, [], 'Found forbidden .rotate( in: ' + rotHits.join(', '));
    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v132-"), 'sw.js CACHE must be v132');
    const pxTxt = fs.readFileSync(path.join(srcDir, 'pixel.js'), 'utf8');
    assert(pxTxt.includes('function canvas(w, h, read)') && pxTxt.includes('read ? { willReadFrequently: true } : undefined'), 'PX.canvas must scope willReadFrequently');
    return { rotHits: 0, sw: 'v132' };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      if (!localStorage.getItem('martyn_tamagotchi_v1')) localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 600, lvl: 10, xp: 0, kg: 6.5,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-17', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'zal', dasha: { gift: '2026-12-17' },
        inv: { milk: 4, banana: 4, apple: 3, watermelon: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1, disco: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1, garland: 1, nightlight: 1, poster: 1, clock: 1, cactus: 1, fern: 1, friendMenu: 1,
        },
        ownedC: { tshirt: 1, shorts: 1, cap: 1, sneakers: 1 },
        wear: { hat: 'cap', glasses: null, top: 'tshirt', bottom: 'shorts', neck: null, feet: 'sneakers' },
        home: {
          zalSpots: true, balLight: true, balLightBot: true,
          items: {
            tv: 'lg', pc: 'tower', vacuum: 'mijia', linux: 'minipc',
            dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
            hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1, disco: 1,
            duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
            hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
            guitar: 1, soundbar: 1, switch2: 1, ps5: 1, garland: 1, nightlight: 1, poster: 1, clock: 1, cactus: 1, fern: 1, friendMenu: 1,
          },
        },
        settings: { sfx: true, music: false, screenMode: 'stretch' },
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.GAME && window.__game.UI && typeof SEASONS !== 'undefined', null, { timeout: 20000 });
    await page.evaluate(() => {
      const { UI, ROUTINE, ROOMS, APP } = window.__game;
      if (ROUTINE) ROUTINE.off = true;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      ROOMS.setClock(13.0);
      APP.advance(120);
    });

    const avgBox = (rx, ry, rw, rh, offsetTy = false) => page.evaluate(([x, y, w, h, ot]) => {
      const c = document.getElementById('cv').getContext('2d');
      const yy = ot ? y + window.__game.HOME.topY() : y;
      const d = c.getImageData(x, yy, w, h).data;
      let r = 0, g = 0, b = 0, n = w * h;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      return { r: +(r / n).toFixed(1), g: +(g / n).toFixed(1), b: +(b / n).toFixed(1), lum: +((0.299 * r + 0.587 * g + 0.114 * b) / n).toFixed(1) };
    }, [rx, ry, rw, rh, offsetTy]);

    // 2. Calendar P0 fix + OLED dark empty cells
    await check('2. Calendar P0 crash fixed in Day & Dark OLED + empty cells transparent', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, UI, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        APP.advance(80);
        UI.openGrow('cal');
      });
      await page.waitForTimeout(160);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_cal_day.png') });
      const dayCells = await page.evaluate(() => document.querySelectorAll('#sh-body .cal-d').length);
      assert(dayCells >= 28, 'Calendar must render month days');

      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, UI, APP } = window.__game;
        UI.closeSheet();
        ROOMS.setClock(0.5);
        GAME.S.light = false; GAME.S.home.zalSpots = false; GAME.S.sleeping = false;
        HOME.goTo('zal', true);
        APP.advance(80);
        UI.openGrow('cal');
      });
      await page.waitForTimeout(160);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_cal_night.png') });
      const darkCal = await page.evaluate(() => {
        const emp = document.querySelector('#sh-body .cal-d.empty');
        const cs = emp ? getComputedStyle(emp) : null;
        return {
          hudDark: document.getElementById('ui').classList.contains('hud-dark'),
          hasEmpty: !!emp,
          bg: cs ? cs.backgroundColor : null,
          bdr: cs ? cs.borderTopColor : null,
        };
      });
      await page.evaluate(() => {
        const { UI, GAME, ROOMS } = window.__game;
        UI.closeSheet();
        GAME.S.light = true; GAME.S.home.zalSpots = true;
        ROOMS.setClock(13.0);
      });
      assert.strictEqual(darkCal.hudDark, true);
      if (darkCal.hasEmpty) {
        assert.strictEqual(darkCal.bg, 'rgba(0, 0, 0, 0)', 'Empty calendar cell in hud-dark must be transparent, got ' + darkCal.bg);
      }
      return { dayCells, darkCal };
    });

    // 3. #heist-ui does NOT replay heistIn when .danger toggles
    await check('3. #heist-ui .danger toggle does not replay heistIn', async () => {
      const res = await page.evaluate(async () => {
        const { UI } = window.__game;
        const hui = document.getElementById('heist-ui');
        UI.setHeistHud({ target: 'pusya', title: 'Тест', lvl: 1, timeLeft: 8, status: 'Ок', statusCls: 'ok', prog: 0.4, risk: 0.2, btnText: 'Тянуть', danger: false });
        await new Promise((r) => setTimeout(r, 260));
        const enterCleared = !hui.classList.contains('enter');
        UI.setHeistHud({ target: 'pusya', title: 'Тест', lvl: 1, timeLeft: 7, status: 'Риск!', statusCls: 'bad', prog: 0.4, risk: 0.85, btnText: 'Стоп', danger: true });
        const animDanger = getComputedStyle(hui).animationName;
        UI.setHeistHud({ target: 'pusya', title: 'Тест', lvl: 1, timeLeft: 6, status: 'Ок', statusCls: 'ok', prog: 0.5, risk: 0.2, btnText: 'Тянуть', danger: false });
        const animCalm = getComputedStyle(hui).animationName;
        const opCalm = getComputedStyle(hui).opacity;
        UI.setHeistHud(null);
        return { enterCleared, animDanger, animCalm, opCalm };
      });
      assert.strictEqual(res.enterCleared, true, '.enter must clear after entrance animation');
      assert.strictEqual(res.animDanger, 'heistShake');
      assert.notStrictEqual(res.animCalm, 'heistIn', 'Removing .danger must NEVER replay heistIn');
      assert.strictEqual(res.opCalm, '1', '#heist-ui opacity must remain 1 when .danger turns off');
      return res;
    });

    // 4. Architectural seams & OLED ceilings
    await check('4. Hall 0px wall gap at y=35..36 & dark OLED night ceilings in Zal/Kitchen/Bath', async () => {
      const hallGap = await page.evaluate(() => {
        const { ROOMS, GAME, HOME } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('hall', true);
        const bg = ROOMS.build('hall', GAME.S.home, 321);
        const d = bg.getContext('2d').getImageData(0, 35, 180, 2).data;
        let transparent = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 250) transparent++;
        return { transparent };
      });
      assert.strictEqual(hallGap.transparent, 0, 'Hall y=35..36 must have 0 transparent gap pixels');

      const nightCeils = {};
      for (const rm of ['zal', 'kitchen', 'bath']) {
        await page.evaluate((r) => {
          const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
          ROOMS.setClock(0.5);
          GAME.S.sleeping = false;
          HOME.goTo(r, true);
          if (r === 'zal') { GAME.S.light = false; GAME.S.home.zalSpots = false; }
          else if (r === 'kitchen') { HOME.setRoomLight('kitchen', false); GAGS.view().candles = false; }
          else if (r === 'bath') { HOME.setRoomLight('bath', false); GAGS.view().bsc = false; }
          APP.advance(100);
        }, rm);
        nightCeils[rm] = (await avgBox(10, 0, 160, 18, false)).lum;
      }
      assert(nightCeils.zal < 45, 'Zal OLED night top pad must be dark (<45), got ' + nightCeils.zal);
      assert(nightCeils.kitchen < 45, 'Kitchen OLED night top pad must be dark (<45), got ' + nightCeils.kitchen);
      assert(nightCeils.bath < 45, 'Bath OLED night top pad must be dark (<45), got ' + nightCeils.bath);
      return { hallGap, nightCeils };
    });

    // 5. Lighting physics: Balcony dual lanterns, open windows, Bath sunset, midnight sunbeam
    await check('5. Lighting physics: Balcony lanterns, open window exclusion, Bath sunset, 0 midnight sunbeam', async () => {
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        ROOMS.setClock(0.5);
        GAME.S.sleeping = false;
        HOME.goTo('balcony', true);
        HOME.setRoomLight('balcony', true);
        APP.advance(100);
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_balcony_night_both.png') });
      const balBothSky = (await avgBox(6, 36, 48, 36, true)).lum;
      const balBothFloor = (await avgBox(30, 240, 120, 50, true)).lum;

      await page.evaluate(() => { window.__game.HOME.toggleBalLight('bot'); window.__game.APP.advance(100); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_balcony_night_top.png') });
      const balTopFloor = (await avgBox(30, 240, 120, 50, true)).lum;

      await page.evaluate(() => { window.__game.HOME.toggleBalLight('top'); window.__game.HOME.toggleBalLight('bot'); window.__game.APP.advance(100); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_balcony_night_bot.png') });
      const balBotFloor = (await avgBox(30, 240, 120, 50, true)).lum;

      await page.evaluate(() => { window.__game.HOME.setRoomLight('balcony', false); window.__game.APP.advance(100); });
      const balOffSky = (await avgBox(6, 36, 48, 36, true)).lum;
      const balOffFloor = (await avgBox(30, 240, 120, 50, true)).lum;

      assert(balBothFloor > balBotFloor + 6 && balBotFloor > balTopFloor + 4 && balTopFloor > balOffFloor + 6,
        `Balcony floor bounce hierarchy violated: both=${balBothFloor}, bot=${balBotFloor}, top=${balTopFloor}, off=${balOffFloor}`);
      assert(Math.abs(balBothSky - balOffSky) < 12,
        `Open Balcony window sky must NOT darken when lanterns turn OFF (both=${balBothSky}, off=${balOffSky})`);

      // Windowless Bath at sunset (18:30) vs midday (13:00)
      await page.evaluate(() => {
        const { HOME, ROOMS, APP } = window.__game;
        HOME.goTo('bath', true);
        HOME.setRoomLight('bath', true);
        ROOMS.setClock(13.0); APP.advance(80);
      });
      const bathMid = await avgBox(10, 100, 100, 100, true);
      await page.evaluate(() => { window.__game.ROOMS.setClock(18.5); window.__game.APP.advance(80); });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v130_sunset_bath.png') });
      const bathSun = await avgBox(10, 100, 100, 100, true);
      const bathWarmDelta = (bathSun.r - bathSun.b) - (bathMid.r - bathMid.b);
      assert(bathWarmDelta < 6, `Windowless Bath must not turn orange at sunset (delta=${bathWarmDelta})`);

      // Midnight sunbeam check
      const midBeam = await page.evaluate(() => window.__game.ROOMS.skyState(0.5).beamA);
      assert.strictEqual(midBeam, 0, 'Midnight beamA must be 0');
      return { balBothFloor, balBotFloor, balTopFloor, balOffFloor, balSkyDelta: +(balBothSky - balOffSky).toFixed(1), bathWarmDelta: +bathWarmDelta.toFixed(1), midBeam };
    });

    // 6. 120Hz SPR cache hit rate & HOME.lively() battery guard
    await check('6. SPR.stats().rate > 0.70 during idle/massage & HOME.lively() battery/motion accuracy', async () => {
      const sprRes = await page.evaluate(() => {
        const { HOME, ROOMS, GAME, APP } = window.__game;
        ROOMS.setClock(13.0);
        GAME.S.sleeping = false;
        HOME.goTo('zal', true);
        HOME.SPR.resetStats();
        HOME.act('massage');
        for (let i = 0; i < 120; i++) APP.advance(16);
        const st = HOME.SPR.stats();
        HOME.mk.act = null;
        return st;
      });
      assert(sprRes.rate > 0.70, `SPR cache hit rate must be > 0.70, got ${sprRes.rate.toFixed(2)} (${JSON.stringify(sprRes)})`);

      const livelyRes = await page.evaluate(() => {
        const { HOME, GAME, APP, FRIENDS, GAGS, DUCKS, DASHA } = window.__game;
        SEASONS.set('winter');
        HOME.goTo('zal', true);
        GAME.S.sleeping = false;
        HOME.mk.dizzy = 0;
        for (let i = 0; i < 18; i++) APP.advance(16);
        HOME.dropFiller();
        HOME.mk.act = null;
        const calmIdle = HOME.lively();
        const calmInfo = {
          trans: !!HOME.trans, jy: HOME.mk.jy, dizzy: HOME.mk.dizzy, camY: HOME.camY, trip: HOME.trip,
          act: HOME.mk.act ? HOME.mk.act.name : null,
          fx: HOME.fx.list.length, vsx: +(HOME.mk.vsx || 0).toFixed(3), vsy: +(HOME.mk.vsy || 0).toFixed(3),
          vrot: +(HOME.mk.vrot || 0).toFixed(3), eat: !!HOME.mk.eat, tool: HOME.tool, shower: HOME.showerOn(),
          friends: FRIENDS.busy() || (FRIENDS.moving && FRIENDS.moving()),
          gags: GAGS.active && GAGS.active(), dasha: DASHA.busy && DASHA.busy(),
          ducks: DUCKS.active && DUCKS.active(), seasons: SEASONS.busy && SEASONS.busy(),
        };
        const { ROOMS } = window.__game;
        ROOMS.setClock(0.5); GAME.S.light = false; GAME.S.home.zalSpots = false;
        GAME.S.st.energy = 40;
        GAME.S.sleeping = true;
        HOME.goTo('zal', true);
        HOME.fx.list.length = 0; HOME.dropFiller(); HOME.mk.act = null;
        for (let i = 0; i < 60; i++) APP.advance(50);
        const calmSleep = HOME.lively();
        const sleepInfo = { act: HOME.mk.act ? HOME.mk.act.name : null, fx: HOME.fx.list.map((q) => q.type), vsx: +(HOME.mk.vsx || 0).toFixed(3), vsy: +(HOME.mk.vsy || 0).toFixed(3) };
        GAME.S.sleeping = false;
        ROOMS.setClock(13.0); GAME.S.light = true; GAME.S.home.zalSpots = true;
        HOME.fx.spawn('spark', 90, 200, { life: 0.8 });
        const withFx = HOME.lively();
        for (let i = 0; i < 20; i++) APP.advance(50);
        SEASONS.set(null);
        return { calmIdle, calmSleep, sleepInfo, calmInfo, withFx };
      });
      assert.strictEqual(livelyRes.calmIdle, false, 'HOME.lively() must be false during calm seasonal idle: ' + JSON.stringify(livelyRes.calmInfo));
      assert.strictEqual(livelyRes.calmSleep, false, 'HOME.lively() must be false during calm seasonal sleep: ' + JSON.stringify(livelyRes.sleepInfo));
      assert.strictEqual(livelyRes.withFx, true, 'HOME.lively() must be true when fx.list is active');
      return { sprRate: +sprRes.rate.toFixed(3), sprRes, livelyRes: { calmIdle: livelyRes.calmIdle, calmSleep: livelyRes.calmSleep, withFx: livelyRes.withFx } };
    });

    // Save remaining Visual QA screenshots when --shots is active
    if (SAVE_SHOTS) {
      const snap = async (fn, name) => {
        await page.evaluate(fn);
        await page.waitForTimeout(180);
        await page.screenshot({ path: path.join(QA_DIR, name) });
      };
      await page.evaluate(() => { const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = ''; });
      // Deep Night & Half-Lit across all 5 rooms
      await snap(() => { const { ROOMS, HOME, GAME, APP } = window.__game; ROOMS.setClock(0.5); GAME.S.sleeping = false; HOME.goTo('hall', true); HOME.setRoomLight('hall', false); APP.advance(100); }, 'v130_hall_night.png');
      await snap(() => { const { ROOMS, HOME, GAME, APP } = window.__game; const sp = ROOMS.spots('hall', GAME.S.home.items).sconces; if (sp) { HOME.down(sp[0] + 2, sp[1] + 2); HOME.up(sp[0] + 2, sp[1] + 2); } APP.advance(100); }, 'v130_hall_half.png');
      await snap(() => { const { HOME, GAGS, APP } = window.__game; HOME.goTo('kitchen', true); HOME.setRoomLight('kitchen', false); GAGS.view().candles = true; HOME.tripStart('fridge', null, true); for (let i = 0; i < 28; i++) APP.advance(100); }, 'v130_kitchen_night.png');
      await snap(() => { const { HOME, GAGS, UI, APP } = window.__game; UI.closeSheet(); HOME.goTo('bath', true); HOME.setRoomLight('bath', false); GAGS.view().bsc = false; APP.advance(100); }, 'v130_bath_night.png');
      await snap(() => { const { HOME, APP } = window.__game; HOME.setRoomLight('bath', true); APP.advance(100); }, 'v130_bath_half.png');
      await snap(() => { const { HOME, GAME, GAGS, APP } = window.__game; SEASONS.set('halloween'); HOME.goTo('zal', true); GAME.S.light = false; GAME.S.home.zalSpots = false; HOME.syncHud(); GAGS.view().commodeCand = true; APP.advance(100); }, 'v130_halloween_zal_night.png');
      await snap(() => { const { HOME, GAME, GAGS, APP } = window.__game; SEASONS.set(null); HOME.goTo('zal', true); GAME.S.light = false; GAME.S.home.zalSpots = false; HOME.syncHud(); GAGS.view().commodeCand = false; APP.advance(100); }, 'v130_zal_night.png');
      await snap(() => { const { HOME, GAME, APP } = window.__game; SEASONS.set(null); HOME.goTo('zal', true); GAME.S.light = true; GAME.S.home.zalSpots = false; HOME.syncHud(); APP.advance(100); }, 'v130_zal_half.png');
      await snap(() => { const { HOME, APP } = window.__game; HOME.goTo('balcony', true); HOME.setRoomLight('balcony', false); APP.advance(100); }, 'v130_balcony_night_off.png');

      // Sunset 18:30 Balcony + Zal
      await snap(() => { const { ROOMS, HOME, APP } = window.__game; ROOMS.setClock(18.5); HOME.goTo('balcony', true); HOME.setRoomLight('balcony', false); APP.advance(100); }, 'v130_sunset_balcony.png');
      await snap(() => { const { HOME, GAME, APP } = window.__game; HOME.goTo('zal', true); GAME.S.light = false; GAME.S.home.zalSpots = false; APP.advance(100); }, 'v130_sunset_zal.png');

      // Zal with Shop open (camY > 0) + Summer Zal + Winter Zal + Winter Balcony + Dasha Gift
      await snap(() => { const { ROOMS, HOME, GAME, UI, APP } = window.__game; ROOMS.setClock(13.0); GAME.S.light = true; GAME.S.home.zalSpots = true; HOME.goTo('zal', true); UI.openShop('tech'); for (let i = 0; i < 12; i++) APP.advance(80); }, 'v130_zal_shop.png');
      await snap(() => { const { UI, APP } = window.__game; UI.closeSheet(); SEASONS.set('summer'); for (let i = 0; i < 10; i++) APP.advance(80); }, 'v130_summer_zal.png');
      await snap(() => { const { HOME, APP } = window.__game; SEASONS.set('winter'); HOME.goTo('zal', true); for (let i = 0; i < 10; i++) APP.advance(80); }, 'v130_winter_zal.png');
      await snap(() => { const { HOME, APP } = window.__game; SEASONS.set('winter'); HOME.goTo('balcony', true); for (let i = 0; i < 10; i++) APP.advance(80); }, 'v130_winter_balcony.png');
      await snap(() => { const { HOME, DASHA, APP } = window.__game; SEASONS.set(null); HOME.goTo('zal', true); if (DASHA.giftStart) DASHA.giftStart(); for (let i = 0; i < 8; i++) APP.advance(80); }, 'v130_dasha_gift.png');
      await page.evaluate(() => { const { DASHA } = window.__game; if (DASHA.abort) DASHA.abort(); });
    }

    assert.strictEqual(errors.length, 0, 'Runtime errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nverify_v130_wave1: ${passed} passed, ${failed} failed`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
