'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const QA_DIR = '/tmp/abibyan_v135_qa';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

(async () => {
  console.log('=== v135 LIGHTING & test.html VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  const { srv, url } = await pw.startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await pw.newMobileContext(browser, { deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.addInitScript(pw.safeStandaloneScript());

  // 1. Check test.html skips intro gift box & index.html preserves it
  await check('1. test.html skips intro gift box & unlocks items; index.html preserves gift box', async () => {
    await page.goto(url + 'test.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.DASHA && window.__game.GAME && window.__game.APP && typeof window.__game.DASHA.giftOn === 'function', { timeout: 15000 });
    await page.evaluate(() => { window.__game.APP.advance(200); });
    const tState = await page.evaluate(() => {
      const { DASHA, GAME } = window.__game;
      const it = GAME.S.home.items;
      return {
        giftOn: DASHA.giftOn(),
        hideMk: DASHA.hideMk(),
        named: GAME.S.named,
        giftDom: !!document.getElementById('gift'),
        coins: GAME.S.coins,
        tv: it.tv, pc: it.pc, feeder: it.feeder, lava: it.lava, lamp: it.lamp, candles: it.candles,
      };
    });
    assert.strictEqual(tState.giftOn, false, 'test.html must NOT start in gift box');
    assert.strictEqual(tState.hideMk, false, 'test.html must show Abibyan immediately');
    assert.strictEqual(tState.named, true, 'test.html must be named');
    assert.strictEqual(tState.giftDom, false, 'test.html must NOT have #gift overlay');
    assert(tState.coins >= 100000, 'test.html coins unlocked');
    assert.strictEqual(tState.tv, 'lg');
    assert.strictEqual(tState.pc, 'tower');
    assert.strictEqual(tState.feeder, 1);
    assert.strictEqual(tState.lava, 1);
    assert.strictEqual(tState.lamp, 1);
    assert.strictEqual(tState.candles, 1);

    // Verify fresh index.html still starts with gift box
    const ctx2 = await pw.newMobileContext(browser, { deviceScaleFactor: 3 });
    const p2 = await ctx2.newPage();
    await p2.goto(url + 'index.html', { waitUntil: 'load' });
    await p2.waitForFunction(() => window.__game && window.__game.DASHA && typeof window.__game.DASHA.giftOn === 'function', { timeout: 15000 });
    const idxGift = await p2.evaluate(() => window.__game.DASHA.giftOn());
    await ctx2.close();
    assert.strictEqual(idxGift, true, 'index.html must preserve gift box for new players');
    return { tState, idxGift };
  });

  const avgBox = (x, y, w, h, addTop = true) => page.evaluate(({ x, y, w, h, addTop }) => {
    const cv = document.getElementById('cv');
    const c = cv.getContext('2d');
    const ty = addTop ? (window.__game.HOME.topY ? window.__game.HOME.topY() : 0) : 0;
    const d = c.getImageData(x, y + ty, w, h).data;
    let r = 0, g = 0, b = 0, n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    return { lum: +(0.299 * r / n + 0.587 * g / n + 0.114 * b / n).toFixed(1), r: +(r / n).toFixed(1), g: +(g / n).toFixed(1), b: +(b / n).toFixed(1) };
  }, { x, y, w, h, addTop });

  // 2. Balcony Night (00:23) luminance checks
  await check('2. Balcony night (00:23): palm crown, feeder & tulle darken cleanly; lanterns & sky physics hold', async () => {
    await page.evaluate(() => {
      const { HOME, ROOMS, GAME, APP } = window.__game;
      GAME.S.sleeping = false;
      HOME.goTo('balcony', true);
      ROOMS.setClock(13.0);
      HOME.setRoomLight('balcony', true);
      APP.advance(100);
    });
    const dayPalm = (await avgBox(4, 126, 38, 44)).lum;
    const dayFeeder = (await avgBox(110, 38, 18, 24)).lum;

    await page.evaluate(() => {
      const { HOME, ROOMS, APP } = window.__game;
      ROOMS.setClock(0.38);
      HOME.setRoomLight('balcony', false);
      HOME.setRoomLight('balcony', false);
      APP.advance(100);
    });
    const nightPalm = (await avgBox(4, 126, 38, 44)).lum;
    const nightFeederOff = (await avgBox(110, 38, 18, 24)).lum;
    const skyMid = (await avgBox(66, 42, 40, 48)).lum;
    const tulleLum = (await avgBox(126, 42, 46, 48)).lum;
    const balOffFloor = (await avgBox(30, 240, 120, 50)).lum;
    const skyOff = (await avgBox(6, 36, 48, 36)).lum;

    await page.evaluate(() => { window.__game.HOME.setRoomLight('balcony', true); window.__game.APP.advance(100); });
    const balBothFloor = (await avgBox(30, 240, 120, 50)).lum;
    const skyBoth = (await avgBox(6, 36, 48, 36)).lum;

    await page.evaluate(() => { window.__game.HOME.toggleBalLight('bot'); window.__game.APP.advance(100); });
    const balTopFloor = (await avgBox(30, 240, 120, 50)).lum;

    await page.evaluate(() => { window.__game.HOME.toggleBalLight('top'); window.__game.HOME.toggleBalLight('bot'); window.__game.APP.advance(100); });
    const nightFeederBotOnly = (await avgBox(110, 38, 18, 24)).lum;
    const balBotFloor = (await avgBox(30, 240, 120, 50)).lum;

    assert(nightPalm < dayPalm * 0.45 && nightPalm < 65, `Balcony palm crown too bright at night: day=${dayPalm}, night=${nightPalm}`);
    assert(nightFeederOff < 60 && nightFeederBotOnly < dayFeeder * 0.65 && nightFeederBotOnly < 90, `Balcony feeder too bright at night: day=${dayFeeder}, off=${nightFeederOff}, botOnly=${nightFeederBotOnly}`);
    assert(tulleLum < skyMid + 18 && tulleLum < 55, `Balcony right tulle too bright at night: tulle=${tulleLum}, sky=${skyMid}`);
    assert(Math.abs(skyBoth - skyOff) < 12, `Night sky changed when lanterns toggled: both=${skyBoth}, off=${skyOff}`);
    assert(balBothFloor > balBotFloor + 6 && balBotFloor > balTopFloor + 4 && balTopFloor > balOffFloor + 6,
      `Dual lantern floor hierarchy broken: both=${balBothFloor}, bot=${balBotFloor}, top=${balTopFloor}, off=${balOffFloor}`);
    return { dayPalm, nightPalm, dayFeeder, nightFeederOff, nightFeederBotOnly, skyMid, tulleLum, balBothFloor, balBotFloor, balTopFloor, balOffFloor };
  });

  // 3. Kitchen / Zal / Bath / Hall Night (lights OFF) checks
  await check('3. Kitchen disco, Zal garland/tulle, Bath & Hall night lights-OFF darkness', async () => {
    await page.evaluate(() => {
      const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
      ROOMS.setClock(0.38);
      GAME.S.sleeping = false;
      GAME.S.home.items.disco = 1;
      HOME.goTo('kitchen', true);
      HOME.setRoomLight('kitchen', false);
      GAGS.view().candles = false;
      APP.advance(100);
    });
    const kDisco = (await avgBox(91, 42, 18, 18)).lum;
    await page.evaluate(() => { delete window.__game.GAME.S.home.items.disco; });
    assert(kDisco < 65, 'Kitchen disco ball must stay dark with all lights OFF, got ' + kDisco);

    await page.evaluate(() => {
      const { HOME, GAME, GAGS, APP } = window.__game;
      HOME.goTo('zal', true);
      GAME.S.light = false; GAME.S.home.zalSpots = false;
      GAGS.view().garland = 3;
      if (HOME.tvOn) {
        const sp = window.__game.ROOMS.spots('zal', GAME.S.home.items);
        const ty = HOME.topY();
        HOME.down(sp.tv[0] + 10, sp.tv[1] + 10 + ty);
        HOME.up(sp.tv[0] + 10, sp.tv[1] + 10 + ty);
      }
      APP.advance(100);
    });
    const zWin = (await avgBox(84, 64, 32, 64)).lum;
    assert(zWin < 65, 'Zal window tulle/sill must stay dark at night lights OFF, got ' + zWin);

    const rmLums = {};
    for (const rm of ['bath', 'hall']) {
      await page.evaluate((r) => {
        const { HOME, GAME, GAGS, APP } = window.__game;
        HOME.goTo(r, true);
        if (r === 'bath') { HOME.setRoomLight('bath', false); GAGS.view().bsc = false; }
        else { HOME.setRoomLight('hall', false); GAME.S.home.sconces = false; }
        APP.advance(100);
      }, rm);
      rmLums[rm] = (await avgBox(30, 140, 120, 90)).lum;
      assert(rmLums[rm] < 65, `${rm} must stay dark at night lights OFF, got ${rmLums[rm]}`);
    }
    return { kDisco, zWin, ...rmLums };
  });

  // 3b. Absorbed from v107/v108: sky darkness curve, Zal curtains, TV glow, PC glow, moonlight
  await check('3b. Sky darkness curve, Zal curtains, TV/PC night glow & moonlight (from v107/v108)', async () => {
    const skyProg = await page.evaluate(() => {
      const { ROOMS } = window.__game;
      const hrs = [6.5, 13.0, 18.5, 20.5, 0.5];
      return hrs.map((h) => { ROOMS.setClock(h); const s = ROOMS.skyState(); return { h, dark: +s.dark.toFixed(2), top: s.sky[0] }; });
    });
    assert(skyProg[1].dark < 0.05 && skyProg[2].dark > 0.25 && skyProg[3].dark > 0.65 && skyProg[4].dark >= 0.99,
      'Expected smooth monotonic sky darkness progression: ' + JSON.stringify(skyProg));

    // Zal daytime open-vs-closed curtains darkening
    await page.evaluate(() => {
      const { ROOMS, HOME, GAGS, GAME, APP } = window.__game;
      ROOMS.setClock(13.0);
      GAGS._reset();
      GAME.S.sleeping = false;
      HOME.goTo('zal', true);
      GAME.S.light = false; GAME.S.home.zalSpots = false;
      APP.advance(120);
    });
    const zalDayOpen = (await avgBox(30, 140, 40, 40, false)).lum;
    await page.evaluate(() => {
      const { APP, HOME, ROOMS, GAME } = window.__game;
      const curtSpot = ROOMS.spots('zal', GAME.S.home.items).curtainL;
      const ty = HOME.topY();
      const cx = Math.round(curtSpot[0] + curtSpot[2] / 2);
      const cy = Math.round(curtSpot[1] + 55 + ty);
      HOME.down(cx, cy); HOME.up(cx, cy);
      for (let i = 0; i < 20; i++) APP.advance(100);
    });
    const zalDayShut = (await avgBox(30, 140, 40, 40, false)).lum;
    assert(zalDayShut < zalDayOpen - 35, `Closed curtains during day must darken Zal (open=${zalDayOpen}, shut=${zalDayShut})`);

    // Zal TV night glow (+6)
    await page.evaluate(() => {
      const { ROOMS, HOME, GAGS, GAME, APP } = window.__game;
      ROOMS.setClock(0.5);
      GAGS._reset();
      GAME.S.sleeping = false;
      HOME.goTo('zal', true);
      GAME.S.light = false; GAME.S.home.zalSpots = false;
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
      // Ensure TV is OFF first
      if (HOME.tvOn) { HOME.down(tx, ty); HOME.up(tx, ty); }
      APP.advance(120);
    });
    const zalTvOff = (await avgBox(105, 135, 70, 90, false)).lum;
    await page.evaluate(() => {
      const { HOME, ROOMS, GAME, APP } = window.__game;
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
      HOME.down(tx, ty); HOME.up(tx, ty);
      APP.advance(120);
    });
    const zalTvOn = (await avgBox(105, 135, 70, 90, false)).lum;
    assert(zalTvOn > zalTvOff + 6, `Zal TV ON at night must cast visible glow (${zalTvOn} vs ${zalTvOff})`);

    // Zal night moonlight (window open vs closed)
    await page.evaluate(() => {
      const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
      const sp = ROOMS.spots('zal', GAME.S.home.items);
      const tx = Math.round(sp.tv[0] + sp.tv[2] / 2), ty = Math.round(sp.tv[1] + sp.tv[3] / 2 + HOME.topY() - HOME.camY);
      if (HOME.tvOn) { HOME.down(tx, ty); HOME.up(tx, ty); }
      GAGS.winTap('zal');
      for (let i = 0; i < 25; i++) APP.advance(80);
    });
    const zalMoonOpen = (await avgBox(80, 120, 50, 90, false)).lum;
    await page.evaluate(() => { __game.GAGS.winClose('zal'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
    const zalMoonShut = (await avgBox(80, 120, 50, 90, false)).lum;
    assert(zalMoonOpen > zalMoonShut + 3, `Open Zal window at night must cast cool moonlight (${zalMoonOpen} vs ${zalMoonShut})`);

    // Balcony dark PC glow (+15) & night moonlight
    await page.evaluate(() => {
      const { HOME, ROOMS, GAME, GAGS, APP } = window.__game;
      GAGS._reset();
      GAME.S.sleeping = false;
      HOME.setRoomLight('balcony', false);
      GAME.S.home.items.pc = 'tower';
      HOME.goTo('balcony', true);
      ROOMS.setClock(0.5);
      APP.advance(120);
    });
    const balPcGlow = (await avgBox(90, 190, 70, 80, false)).lum;
    await page.evaluate(() => { __game.GAME.S.home.items.pc = null; __game.APP.advance(120); });
    const balNoPc = (await avgBox(90, 190, 70, 80, false)).lum;
    await page.evaluate(() => { __game.GAME.S.home.items.pc = 'tower'; __game.GAGS.winTap('balcony'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
    const balMoonOpen = (await avgBox(65, 130, 50, 90, false)).lum;
    await page.evaluate(() => { __game.GAGS.winClose('balcony'); for (let i = 0; i < 25; i++) __game.APP.advance(80); });
    const balMoonShut = (await avgBox(65, 130, 50, 90, false)).lum;
    assert(balPcGlow > balNoPc + 15, `Dark balcony PC glow must brighten desk/floor (${balPcGlow} vs ${balNoPc})`);
    assert(balMoonOpen > balMoonShut + 2, `Open balcony window at night must cast moonlight (${balMoonOpen} vs ${balMoonShut})`);

    return { skyProg, zalDayOpen, zalDayShut, zalTvOff, zalTvOn, zalMoonOpen, zalMoonShut, balPcGlow, balNoPc, balMoonOpen, balMoonShut };
  });

  if (SAVE_SHOTS) {
    await check('4. Generate 3 Playwright contact sheets (402x874) via site/test.html', async () => {
      const mkSheet = async (fname, title, cols, cw, ch, list) => {
        const b64 = await page.evaluate(async ({ title, cols, cw, ch, list }) => {
          const pad = 10, hdr = 28, lbl = 16;
          const rows = Math.ceil(list.length / cols);
          const out = document.createElement('canvas');
          out.width = pad + cols * (cw + pad);
          out.height = hdr + rows * (ch + lbl + pad);
          const x = out.getContext('2d'); x.imageSmoothingEnabled = false;
          x.fillStyle = '#14121a'; x.fillRect(0, 0, out.width, out.height);
          x.fillStyle = '#ffe066'; x.font = 'bold 14px monospace';
          x.fillText(title, 10, 19);
          for (let i = 0; i < list.length; i++) {
            const c = i % cols, r = Math.floor(i / cols);
            const dx = pad + c * (cw + pad), dy = hdr + r * (ch + lbl + pad);
            x.fillStyle = '#24202e'; x.fillRect(dx, dy, cw, ch);
            const img = new Image();
            await new Promise((res) => { img.onload = res; img.src = list[i].url; });
            x.drawImage(img, dx, dy, cw, ch);
            x.fillStyle = '#d8d2e8'; x.font = '11px monospace';
            x.fillText(list[i].label, dx + 2, dy + ch + 12);
          }
          return out.toDataURL('image/png').split(',')[1];
        }, { title, cols, cw, ch, list });
        fs.writeFileSync(path.join(QA_DIR, fname), Buffer.from(b64, 'base64'));
      };

      const cap5 = async (setupFn) => {
        const out = [];
        for (const rm of ['zal', 'kitchen', 'bath', 'hall', 'balcony']) {
          await page.evaluate(({ rm, fnStr }) => {
            const G = window.__game;
            G.GAME.S.sleeping = false;
            G.HOME.goTo(rm, true);
            eval('(' + fnStr + ')')(G, rm);
            G.APP.advance(100);
            G.HOME.syncHud();
          }, { rm, fnStr: setupFn.toString() });
          await page.waitForTimeout(120);
          out.push({ label: rm, url: 'data:image/png;base64,' + (await page.screenshot()).toString('base64') });
        }
        return out;
      };

      const s1 = await cap5((G, rm) => {
        G.ROOMS.setClock(0.38);
        if (rm === 'zal') { G.GAME.S.light = false; G.GAME.S.home.zalSpots = false; G.GAGS.view().garland = 3; }
        else if (rm === 'kitchen') { G.HOME.setRoomLight('kitchen', false); G.GAGS.view().candles = false; }
        else if (rm === 'bath') { G.HOME.setRoomLight('bath', false); G.GAGS.view().bsc = false; }
        else if (rm === 'hall') { G.HOME.setRoomLight('hall', false); }
        else if (rm === 'balcony') { G.HOME.setRoomLight('balcony', false); }
      });
      await mkSheet('sheet1_night_off.png', 'v135 Sheet 1: All 5 Rooms Night (00:23), Lights OFF (test.html, No Gift Box)', 5, 160, 348, s1);

      const s2 = await cap5((G, rm) => {
        G.ROOMS.setClock(0.38);
        if (rm === 'zal') { G.GAME.S.light = false; G.GAME.S.home.zalSpots = true; G.GAGS.view().garland = 0; }
        else if (rm === 'kitchen') { G.HOME.setRoomLight('kitchen', false); G.GAGS.view().candles = true; }
        else if (rm === 'bath') { G.HOME.setRoomLight('bath', false); G.GAGS.view().bsc = true; }
        else if (rm === 'hall') { G.HOME.setRoomLight('hall', false); }
        else if (rm === 'balcony') { G.HOME.setRoomLight('balcony', false); G.HOME.toggleBalLight('bot'); }
      });
      await mkSheet('sheet2_night_half.png', 'v135 Sheet 2: All 5 Rooms Night (00:23), Half-Lit / Accent Lamps ON', 5, 160, 348, s2);

      const s3NightOn = await cap5((G, rm) => {
        G.ROOMS.setClock(0.38);
        G.HOME.setRoomLight(rm, true);
        if (rm === 'zal') G.GAME.S.home.zalSpots = true;
      });
      const s3Day = await cap5((G, rm) => {
        G.ROOMS.setClock(13.0);
        G.HOME.setRoomLight(rm, true);
      });
      await mkSheet('sheet3_night_on_vs_day.png', 'v135 Sheet 3: All 5 Rooms Night Lights ON (top) vs Day 13:00 (bottom)', 5, 160, 348, [
        ...s3NightOn.map((x) => ({ label: x.label + ' night', url: x.url })),
        ...s3Day.map((x) => ({ label: x.label + ' day', url: x.url })),
      ]);
      return { sheets: 3 };
    });
  }

  await browser.close();
  srv.close();

  assert.strictEqual(errors.length, 0, 'Unexpected runtime/console errors: ' + JSON.stringify(errors));
  console.log(`\nverify_v135_lighting: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
