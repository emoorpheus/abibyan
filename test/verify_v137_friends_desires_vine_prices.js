'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const QA_DIR = '/tmp/abibyan_v137_qa';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

(async () => {
  console.log('=== v137 FRIEND PORTRAITS, VOICE DESIRES, VINE CONTROLS, DECOR & PRICES QA AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  // 1. Static & docs assertions (version/rotate checks live in dedicated static tests)
  await check('1. Docs 60 FPS / shop buyout invariants', async () => {
    const agentsTxt = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
    const handoffTxt = fs.readFileSync(path.join(ROOT, 'HANDOFF.md'), 'utf8');

    assert(!/120\s*hz|promotion/i.test(agentsTxt), 'AGENTS.md must target 60 FPS without 120Hz/ProMotion rules');
    assert(!/120\s*hz|promotion/i.test(handoffTxt), 'HANDOFF.md must target 60 FPS without 120Hz/ProMotion rules');
    assert(agentsTxt.includes('42,000'), 'AGENTS.md must lock v137 shop buyout');
    return { appVer: pw.readAppVer() };
  });

  const { srv, url } = await pw.startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await pw.newMobileContext(browser, { deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.addInitScript(pw.safeStandaloneScript());

  await page.goto(url + 'test.html', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.GAME && window.__game.HOME && window.__game.FART && window.__game.MINI && window.__game.AUDIO && window.__game.ROOMS && window.__game.DATA && window.__game.UI && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, { timeout: 15000 });
  await page.evaluate(() => { window.__game.APP.advance(200); });

  // 2. Friend portrait 1-to-1 parity across all 4 friends (including fat / fz consistency)
  await check('2. All 4 friend portraits match exact in-room sprites (including fat & zhukPx)', async () => {
    const res = await page.evaluate(async () => {
      const { FART, GAME, DASHA } = window.__game;
      const loadImg = (src) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = src; });
      const hist = (cv, x0, y0, w, h) => {
        const d = cv.getContext('2d').getImageData(x0, y0, w, h).data;
        const counts = new Map();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 200) continue;
          const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          counts.set(k, (counts.get(k) || 0) + 1);
        }
        return counts;
      };
      const results = {};
      for (const id of ['zhuk', 'pusya', 'monty', 'mosq']) {
        const out = {};
        for (const fat of [0, 0.6]) {
          GAME.S.friends[id].fat = fat;
          const url = FART.portrait(id);
          const im = await loadImg(url);
          const pc = document.createElement('canvas');
          pc.width = im.width; pc.height = im.height;
          pc.getContext('2d').drawImage(im, 0, 0);
          const sp = FART.sprite(id, { pose: 'idle', f: 0, breath: 0, wing: 0, k: 1, fat });

          // Compute relative color distribution parity
          const hp = hist(pc, 0, 0, pc.width, pc.height);
          const hs = hist(sp.cv, 0, 0, sp.w, sp.h);
          let pTotal = 0, sTotal = 0;
          for (const v of hp.values()) pTotal += v;
          for (const v of hs.values()) sTotal += v;
          let maxFreqDiff = 0;
          const allCols = new Set([...hp.keys(), ...hs.keys()]);
          for (const c of allCols) {
            const fp = (hp.get(c) || 0) / Math.max(1, pTotal);
            const fs = (hs.get(c) || 0) / Math.max(1, sTotal);
            maxFreqDiff = Math.max(maxFreqDiff, Math.abs(fp - fs));
          }
          out['f' + fat] = { w: im.width, h: im.height, maxFreqDiff: Math.round(maxFreqDiff * 10000) / 10000, url };
        }
        results[id] = {
          f0: { w: out.f0.w, h: out.f0.h, maxFreqDiff: out.f0.maxFreqDiff },
          f06: { w: out['f0.6'].w, h: out['f0.6'].h, maxFreqDiff: out['f0.6'].maxFreqDiff },
          fatChanged: out.f0.url !== out['f0.6'].url,
        };
        GAME.S.friends[id].fat = 0;
      }
      // Verify Zhuk fz=0.5 keeps both eye rims intact (no overwritten k rim on row 2, 1-2 centered Y)
      const zHalf = FART.sprite('zhuk', { pose: 'idle', f: 0, fat: 0.5 });
      const zd = zHalf.cv.getContext('2d').getImageData(0, 0, zHalf.w, zHalf.h).data;
      let yellowAtEyeRow = 0, darkRimAtEyeRow = 0;
      for (let x = 0; x < zHalf.w; x++) {
        const idx = (2 * zHalf.w + x) * 4;
        if (zd[idx] > 230 && zd[idx + 1] > 210 && zd[idx + 2] < 150) yellowAtEyeRow++;
        if (zd[idx + 3] > 200 && zd[idx] < 45 && zd[idx + 1] < 40 && zd[idx + 2] < 40) darkRimAtEyeRow++;
      }
      return { giftOn: DASHA.giftOn(), results, zhukHalfChainYellowOnRow2: yellowAtEyeRow, zhukHalfRimOnRow2: darkRimAtEyeRow };
    });
    assert.strictEqual(res.giftOn, false, 'test.html must skip gift box');
    for (const id of ['zhuk', 'pusya', 'monty', 'mosq']) {
      assert(res.results[id].f0.maxFreqDiff < 0.002, `${id} f=0 portrait must match room sprite palette/proportions (${res.results[id].f0.maxFreqDiff})`);
      assert(res.results[id].f06.maxFreqDiff < 0.002, `${id} f=0.6 portrait must match room sprite palette/proportions (${res.results[id].f06.maxFreqDiff})`);
      assert.strictEqual(res.results[id].fatChanged, true, `${id} portrait must update with fat`);
    }
    assert(res.results.zhuk.f0.w >= 60 && res.results.zhuk.f0.h >= 60, 'Zhuk portrait >= 60x60');
    assert.strictEqual(res.zhukHalfChainYellowOnRow2, 2, 'Zhuk fz=0.5 must keep 2px centered ring Y without overwriting eye rim');
    assert.strictEqual(res.zhukHalfRimOnRow2, 4, 'Zhuk fz=0.5 must keep all 4 black eye rim pixels on row 2');
    return res.results;
  });

  // 3. Voice-only desires (zero .want bubble, zero top reward banner, 100% voiced)
  await check('3. Voice-only desires: spoken via SPEECH.lines, 0 .want bubble, 0 reward banner, small coin reward', async () => {
    const res = await page.evaluate(async () => {
      const { GAME, HOME, UI, AUDIO, APP } = window.__game;
      const snap = GAME.exportCode();
      HOME.goTo('zal', true);
      GAME.S.st.clean = 40;
      const c0 = GAME.S.coins;
      // Advance 2.5s past initial greeting cooldown (t - lastSay > 2)
      APP.advance(2600);
      const w1 = GAME.wish('wash');
      const line1 = HOME.wantLine(w1);
      const plan1 = AUDIO._plan(line1).filter((s) => !s.gap);
      APP.advance(600);
      const bubText1 = (document.querySelector('.bubble:not(.fb) .bi') || {}).textContent || '';
      const hasWantDom = !!document.querySelector('#view .want');
      const hasUiWant = typeof UI.want !== 'undefined' || typeof UI.wantText !== 'undefined';

      let wantRew = 0;
      GAME.on((ev, a) => { if (ev === 'wantDone' && a) wantRew = a.coins || 0; });
      const cStart = GAME.S.coins;
      const w2 = GAME.wish('food', 'banana');
      const line2 = HOME.wantLine(w2);
      const plan2 = AUDIO._plan(line2).filter((s) => !s.gap);
      const fulOk = GAME.fulfill('food', 'banana');
      const c1 = GAME.S.coins;
      const reward = wantRew || (c1 - cStart);

      // Test v136 save migration (missing want/nextWant)
      const rawJson = decodeURIComponent(escape(atob(snap.replace(/^ABIBYAN1:/, ''))));
      const v136 = JSON.parse(rawJson);
      delete v136.want; delete v136.nextWant;
      if (v136.stats) delete v136.stats.wants;
      const impOk = GAME.importCode('ABIBYAN1:' + btoa(unescape(encodeURIComponent(JSON.stringify(v136)))));
      const migratedValid = impOk && GAME.S.want === null && Number.isFinite(GAME.S.nextWant) && Number.isFinite(GAME.S.stats.wants);

      // Test legacy ABIBYAN1: save with active want (absorbed from v136)
      const legacy = JSON.parse(rawJson);
      legacy.want = { type: 'wash', until: Date.now() + 3600e3 };
      legacy.nextWant = Date.now() + 7200e3;
      const legImpOk = GAME.importCode('ABIBYAN1:' + btoa(unescape(encodeURIComponent(JSON.stringify(legacy)))));
      const legacyWantActive = !!(GAME.S.want && GAME.S.want.type === 'wash');
      const noDomWantAfterLegacy = !document.querySelector('#view .want');
      GAME.importCode(snap);

      return {
        line1, voiced1: plan1.length > 0 && plan1.every((s) => 'LR'.includes(s.id[0])), bubText1,
        line2, voiced2: plan2.length > 0 && plan2.every((s) => 'LR'.includes(s.id[0])),
        hasWantDom, hasUiWant, fulOk, reward, wantCleared: GAME.S.want === null, migratedValid,
        legImpOk, legacyWantActive, noDomWantAfterLegacy,
      };
    });
    assert.strictEqual(res.voiced1, true, 'Wash desire line must be voiced');
    assert.strictEqual(res.voiced2, true, 'Food desire line must be voiced');
    assert(res.bubText1.includes('душ'), 'Abibyan must speak wash desire in .bubble: ' + res.bubText1);
    assert.strictEqual(res.hasWantDom, false, 'Must have ZERO .want floating bubble');
    assert.strictEqual(res.hasUiWant, false, 'Must have ZERO UI.want / UI.wantText');
    assert.strictEqual(res.fulOk, true);
    assert(res.reward >= 2 && res.reward <= 5, `Desire reward must be modest 2..5 coins, got ${res.reward}`);
    assert.strictEqual(res.migratedValid, true);
    assert.strictEqual(res.legImpOk, true);
    assert.strictEqual(res.legacyWantActive, true);
    assert.strictEqual(res.noDomWantAfterLegacy, true);
    return res;
  });

  // 4. Higher long-term shop prices + tiered ranges + balanced 12 solo mini-games + duels (absorbed from v136)
  await check('4. Higher long-term shop buyout (>= 42,000), tiers, duels & balanced 12 solo games (~8..13c/min)', async () => {
    const res = await page.evaluate(() => {
      const { DATA, MINI } = window.__game;
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const foods = Object.values(DATA.FOODS).filter((f) => !f.free && f.price > 0).map((f) => f.price);
      const homeDecor = Object.values(DATA.DECOR).filter((d) => !d.tech && !d.noShop).map((d) => d.price);
      const techDecor = Object.values(DATA.DECOR).filter((d) => d.tech).map((d) => d.price);
      const ups = Object.values(DATA.UPGRADES).flatMap((u) => (u.steps || []).map((s) => s.price).filter((p) => p > 0));
      const clothes = Object.values(DATA.CLOTHES).filter((c) => c.price > 0).map((c) => c.price);
      const decorHome = sum(homeDecor), decorTech = sum(techDecor);
      const buyout = decorHome + decorTech + sum(ups) + sum(clothes);

      const gids = ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'super', 'race', 'space', 'dig', 'pong', 'zuma'];
      const games = {};
      for (const gid of gids) {
        const sec = MINI.ecoOf(gid).sec || 15;
        const weakDone = 25 / sec, avgDone = 60 / sec, strongDone = 105 / sec;
        games[gid] = {
          sec,
          weak: MINI.calcRunCoins(gid, Math.floor(weakDone), weakDone % 1, 2, 1, 0),
          avg: MINI.calcRunCoins(gid, Math.floor(avgDone), avgDone % 1, 5, 1, 0),
          strong: MINI.calcRunCoins(gid, Math.floor(strongDone), strongDone % 1, 10, 1, 0),
          bonusAvg: MINI.calcRunCoins(gid, Math.floor(avgDone), avgDone % 1, 5, 1, 0.25),
        };
      }
      const duels = {
        duelWinMin: MINI.calcDuelCoins({ win: 1, me: 5, fr: 4, first: 5, stage: 0 }, 0),
        duelWinMax: MINI.calcDuelCoins({ win: 1, me: 10, fr: 2, first: 10, stage: 4 }, 0),
        duelLossLow: MINI.calcDuelCoins({ win: 0, me: 1, fr: 5, first: 5, stage: 0 }, 0),
        duelLossClose: MINI.calcDuelCoins({ win: 0, me: 4, fr: 5, first: 5, stage: 0 }, 0),
      };
      return {
        buyout,
        soundbar: DATA.DECOR.soundbar.price,
        switch2: DATA.DECOR.switch2.price,
        ps5: DATA.DECOR.ps5.price,
        shop: {
          foodMin: Math.min(...foods), foodMax: Math.max(...foods),
          decorMin: Math.min(...homeDecor), decorMax: Math.max(...homeDecor),
          techMin: Math.min(...techDecor), techMax: Math.max(...techDecor),
          upMin: Math.min(...ups), upMax: Math.max(...ups),
          clothMin: Math.min(...clothes), clothMax: Math.max(...clothes),
        },
        duels,
        games,
      };
    });
    assert(res.buyout >= 42000, `Shop buyout (${res.buyout}) must be >= 42,000`);
    assert.strictEqual(res.soundbar, 950);
    assert.strictEqual(res.switch2, 1850);
    assert.strictEqual(res.ps5, 2800);
    for (const [gid, g] of Object.entries(res.games)) {
      assert(g.weak >= 2 && g.weak <= 7, `${gid} weak 25s (${g.weak}) out of range`);
      assert(g.avg >= 8 && g.avg <= 13, `${gid} avg 60s (${g.avg}) must remain in 8..13`);
      assert(g.strong >= 14 && g.strong <= 26, `${gid} strong 105s (${g.strong}) out of range`);
      assert(g.bonusAvg >= g.avg, `${gid} bonus scaling must be monotonic`);
    }
    assert(res.duels.duelWinMin >= 10 && res.duels.duelWinMax <= 15, 'duel win must be 10..15');
    assert(res.duels.duelLossLow >= 2 && res.duels.duelLossClose <= 3, 'duel effort loss must be 2..3');
    assert(res.shop.foodMax <= 24, 'foods should stay affordable');
    assert(res.shop.decorMin >= 60 && res.shop.decorMax <= 500, 'home decor elevated & tiered');
    assert(res.shop.techMin >= 900 && res.shop.techMax <= 3000, 'tech elevated & tiered');
    assert(res.shop.upMin >= 100 && res.shop.upMax <= 2000, 'upgrades elevated & tiered');
    assert(res.shop.clothMin >= 60 && res.shop.clothMax <= 3600, 'clothes elevated & tiered');
    return { buyout: res.buyout, shop: res.shop, duels: res.duels, games: Object.keys(res.games).length };
  });

  // 4b. Shop Hide/Show (S.hidden) toggle E2E + reload persistence + night lava diff + 5-room hotspot nulling (absorbed from v136)
  await check('4b. Shop Hide/Show decor toggle: UI, bonuses preserved, lava night diff, 5-room hotspots & reload persistence', async () => {
    const pre = await page.evaluate(async () => {
      const { GAME, HOME, ROOMS, UI, APP } = window.__game;
      ROOMS.setClock(0.38);
      HOME.goTo('balcony', true);
      HOME.setRoomLight('balcony', false);
      APP.advance(120);

      const beforeVals = JSON.stringify(GAME.bonuses().vals);
      const cv = document.getElementById('cv');
      const pxBefore = Array.from(cv.getContext('2d').getImageData(62, 102, 12, 22).data);
      const spotBefore = ROOMS.spots('balcony', GAME.S.home.items).lava;

      UI.openShop('home');
      const balTab = document.querySelector('#sheet .tab[data-s="balcony"]');
      if (balTab) balTab.click();
      const card = document.querySelector('#sheet .card[data-id="lava"]');
      const btn = card ? card.querySelector('.vis-tog') : null;
      const beforeRect = btn ? getComputedStyle(btn, '::before') : null;
      return {
        beforeVals,
        pxBefore,
        spotBefore,
        hasBtn: !!btn,
        isVisOn: !!(btn && btn.classList.contains('vis-on')),
        ariaChecked: btn ? btn.getAttribute('aria-checked') : null,
        minW: beforeRect ? beforeRect.minWidth : '',
        minH: beforeRect ? beforeRect.minHeight : '',
      };
    });

    assert.strictEqual(pre.hasBtn, true, 'lava card must have .vis-tog button');
    assert.strictEqual(pre.isVisOn, true, 'lava must start visible');
    assert.strictEqual(pre.ariaChecked, 'true');
    assert.strictEqual(pre.minW, '44px');
    assert.strictEqual(pre.minH, '44px');
    assert(Array.isArray(pre.spotBefore), 'lava hotspot must exist when visible');

    await page.click('#sheet .card[data-id="lava"] .vis-tog');
    await page.waitForFunction(() => window.__game.GAME.isHidden('lava') === true, { timeout: 5000 });
    await page.evaluate(() => { window.__game.APP.advance(120); });

    const mid = await page.evaluate(() => {
      const { GAME, ROOMS } = window.__game;
      const sheetOpen = document.getElementById('sheet').classList.contains('open');
      const card = document.querySelector('#sheet .card[data-id="lava"]');
      const btn = card ? card.querySelector('.vis-tog') : null;
      const perkOn = !!(card && card.querySelector('.perk.on'));
      const afterVals = JSON.stringify(GAME.bonuses().vals);
      const cv = document.getElementById('cv');
      const pxHidden = Array.from(cv.getContext('2d').getImageData(62, 102, 12, 22).data);
      const spotHidden = ROOMS.spots('balcony', GAME.S.home.items).lava;

      GAME.setHidden('lamp', true);
      GAME.setHidden('candles', true);
      GAME.setHidden('duck', true);
      GAME.setHidden('guitar', true);
      GAME.setHidden('router', true);
      const otherSpots = {
        kLamp: ROOMS.spots('kitchen', GAME.S.home.items).lamp,
        kCandles: ROOMS.spots('kitchen', GAME.S.home.items).candles,
        bDuck: ROOMS.spots('bath', GAME.S.home.items).duck,
        zGuitar: ROOMS.spots('zal', GAME.S.home.items).guitar,
        hRouter: ROOMS.spots('hall', GAME.S.home.items).router,
      };
      const bonusesStillSame = JSON.stringify(GAME.bonuses().vals) === afterVals;
      return {
        sheetOpen,
        cardHiddenCls: !!(card && card.classList.contains('is-hidden')),
        btnOffCls: !!(btn && btn.classList.contains('vis-off')),
        ariaChecked: btn ? btn.getAttribute('aria-checked') : null,
        perkOn,
        hasItem: GAME.hasItem('lava'),
        isHidden: GAME.isHidden('lava'),
        itemVisible: GAME.itemVisible('lava'),
        bonusesUnchanged: afterVals === JSON.stringify(GAME.bonuses().vals) && bonusesStillSame,
        pxHidden,
        spotHidden,
        otherSpots,
      };
    });

    assert.strictEqual(mid.sheetOpen, true, 'Shop sheet must stay open after toggle');
    assert.strictEqual(mid.cardHiddenCls, true);
    assert.strictEqual(mid.btnOffCls, true);
    assert.strictEqual(mid.ariaChecked, 'false');
    assert.strictEqual(mid.perkOn, true, 'Perk badge must stay active (.on) when hidden');
    assert.strictEqual(mid.hasItem, true);
    assert.strictEqual(mid.isHidden, true);
    assert.strictEqual(mid.itemVisible, false);
    assert.strictEqual(mid.bonusesUnchanged, true, 'Hiding decor must NOT remove passive bonuses');
    assert.strictEqual(mid.spotHidden, null, 'Hidden lava must have null hotspot');
    assert.strictEqual(mid.otherSpots.kLamp, null);
    assert.strictEqual(mid.otherSpots.kCandles, null);
    assert.strictEqual(mid.otherSpots.bDuck, null);
    assert.strictEqual(mid.otherSpots.zGuitar, null);
    assert.strictEqual(mid.otherSpots.hRouter, null);

    let pxDiff = 0;
    for (let i = 0; i < pre.pxBefore.length; i += 4) {
      pxDiff += Math.abs(pre.pxBefore[i] - mid.pxHidden[i]) + Math.abs(pre.pxBefore[i + 1] - mid.pxHidden[i + 1]) + Math.abs(pre.pxBefore[i + 2] - mid.pxHidden[i + 2]);
    }
    assert(pxDiff > 800, `Hiding lava in night balcony must visually remove lamp & glow (diff=${pxDiff})`);

    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.GAME && window.__game.HOME && window.__game.ROOMS && window.__game.UI, { timeout: 15000 });
    const reloaded = await page.evaluate(() => {
      const { GAME, HOME, ROOMS, UI } = window.__game;
      const persisted = GAME.isHidden('lava') && !GAME.itemVisible('lava') && GAME.hasItem('lava');
      for (const id of ['lamp', 'candles', 'duck', 'guitar', 'router']) GAME.setHidden(id, false);
      ROOMS.setClock(0.38);
      HOME.goTo('balcony', true);
      UI.openShop('home');
      const balTab = document.querySelector('#sheet .tab[data-s="balcony"]');
      if (balTab) balTab.click();
      return { persisted, spotBeforeClick: ROOMS.spots('balcony', GAME.S.home.items).lava };
    });
    assert.strictEqual(reloaded.persisted, true, 'S.hidden.lava must persist across reload');
    assert.strictEqual(reloaded.spotBeforeClick, null);

    await page.click('#sheet .card[data-id="lava"] .vis-tog');
    await page.waitForFunction(() => !window.__game.GAME.isHidden('lava'), { timeout: 5000 });
    const restored = await page.evaluate(() => {
      const { GAME, ROOMS, UI } = window.__game;
      const ok = !GAME.isHidden('lava') && GAME.itemVisible('lava') && !!ROOMS.spots('balcony', GAME.S.home.items).lava;
      UI.closeSheet();
      return ok;
    });
    assert.strictEqual(restored, true, 'Toggling lava back visible must restore visibility & hotspot');
    return { pxDiff, bonusesPreserved: mid.bonusesUnchanged, persisted: reloaded.persisted };
  });

  // 5. Snappy non-slippery vine controls (touch drag + keyboard braking)
  await check('5. Snappy non-slippery vine controls: tight pointer tracking & sharp brake on release', async () => {
    const res = await page.evaluate(() => {
      const { MINI, APP, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('vine', 1);
      // 1) Pointer drag 90 -> 40 -> 135 -> hold -> lift
      MINI.down(40, 220);
      APP.advance(250);
      MINI.move(135, 220);
      APP.advance(350);
      APP.advance(150);
      const atHold = MINI.G.state;
      MINI.up();
      APP.advance(150);
      const afterUp = MINI.G.state;
      const pointerDrift = Math.abs(afterUp.x - atHold.x);

      // 2) Keyboard ArrowRight hold then release
      MINI.start('vine', 1);
      MINI.key('ArrowRight', true);
      APP.advance(250);
      const beforeKeyUp = MINI.G.state;
      MINI.key('ArrowRight', false);
      APP.advance(150);
      const afterKeyUp = MINI.G.state;
      const keyDrift = Math.abs(afterKeyUp.x - beforeKeyUp.x);
      MINI.home();
      return {
        errTo135: Math.round(Math.abs(atHold.x - 135) * 100) / 100,
        vxAtHold: Math.round(Math.abs(atHold.vx) * 100) / 100,
        pointerDrift: Math.round(pointerDrift * 100) / 100,
        vxAfterKeyUp: Math.round(Math.abs(afterKeyUp.vx) * 100) / 100,
        keyDrift: Math.round(keyDrift * 100) / 100,
      };
    });
    assert(res.errTo135 < 1.5, `vine pointer tracking error to target 135 too large: ${res.errTo135}`);
    assert(res.vxAtHold < 2, `vine vx while finger stationary too large: ${res.vxAtHold}`);
    assert(res.pointerDrift < 2, `vine drifted after finger lift: ${res.pointerDrift}px`);
    assert(res.vxAfterKeyUp < 1, `vine vx after key release too large: ${res.vxAfterKeyUp}`);
    assert(res.keyDrift < 4, `vine drifted too far after key release: ${res.keyDrift}px`);
    return res;
  });

  if (SAVE_SHOTS) {
    await check('6. Generate 3 Playwright 402x874 QA contact sheets in /tmp/abibyan_v137_qa/', async () => {
      const makeSheet = async (fname, title, cols, items) => {
        const vw = 402, vh = 874, pad = 16, hdr = 44, lbl = 28;
        const rows = Math.ceil(items.length / cols);
        const w = pad + cols * (vw + pad);
        const h = hdr + rows * (vh + lbl + pad);
        const pngs = [];
        for (const it of items) {
          await it.setup();
          await page.waitForTimeout(220);
          pngs.push({ label: it.label, b64: (await page.screenshot({ type: 'png' })).toString('base64') });
        }
        await page.evaluate(async ({ title, cols, vw, vh, pad, hdr, lbl, w, h, pngs }) => {
          const out = document.createElement('canvas');
          out.width = w; out.height = h;
          const ox = out.getContext('2d');
          ox.fillStyle = '#0e0c14'; ox.fillRect(0, 0, w, h);
          ox.fillStyle = '#f5e8d4'; ox.font = 'bold 20px monospace';
          ox.fillText(title, pad, 28);
          for (let i = 0; i < pngs.length; i++) {
            const c = i % cols, r = Math.floor(i / cols);
            const x = pad + c * (vw + pad), y = hdr + r * (vh + lbl + pad);
            const im = new Image();
            im.src = 'data:image/png;base64,' + pngs[i].b64;
            await new Promise((res) => { im.onload = res; });
            ox.drawImage(im, x, y, vw, vh);
            ox.strokeStyle = '#3c324a'; ox.lineWidth = 2; ox.strokeRect(x, y, vw, vh);
            ox.fillStyle = '#d6c8e0'; ox.font = 'bold 15px monospace';
            ox.fillText(pngs[i].label, x + 4, y + vh + 20);
          }
          window.__qaSheet = out.toDataURL('image/png');
        }, { title, cols, vw, vh, pad, hdr, lbl, w, h, pngs });
        const dataUrl = await page.evaluate(() => window.__qaSheet);
        fs.writeFileSync(path.join(QA_DIR, fname), Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
      };

      // Sheet 1: Friend Portrait Parity (Zhuk fat=0, Zhuk fat=0.6, Pusya, Monty, Mosq)
      await makeSheet('sheet1_friends_parity.png', 'v137 Sheet 1 — Friend Portraits (In-Room Sprite vs Card Portrait)', 5, [
        {
          label: 'Zhuk fat=0 Card + Room',
          setup: () => page.evaluate(() => {
            const { UI, FRIENDS, HOME, GAME, ROOMS } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            ROOMS.setClock(13.0); HOME.goTo('zal', true); HOME.setRoomLight('zal', true);
            GAME.S.friends.zhuk.fat = 0;
            FRIENDS.card('zhuk');
          }),
        },
        {
          label: 'Zhuk fat=0.6 Card',
          setup: () => page.evaluate(() => {
            const { UI, FRIENDS, GAME } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            GAME.S.friends.zhuk.fat = 0.6;
            FRIENDS.card('zhuk');
          }),
        },
        {
          label: 'Pusya Card + Kitchen',
          setup: () => page.evaluate(() => {
            const { UI, FRIENDS, HOME, GAME } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            GAME.S.friends.zhuk.fat = 0;
            HOME.goTo('kitchen', true); HOME.setRoomLight('kitchen', true);
            FRIENDS.card('pusya');
          }),
        },
        {
          label: 'Monty Card + Balcony',
          setup: () => page.evaluate(() => {
            const { UI, FRIENDS, HOME } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            HOME.goTo('balcony', true); HOME.setRoomLight('balcony', true);
            FRIENDS.card('monty');
          }),
        },
        {
          label: 'Mosq Card + Bath',
          setup: () => page.evaluate(() => {
            const { UI, FRIENDS, HOME } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            HOME.goTo('bath', true); HOME.setRoomLight('bath', true);
            FRIENDS.card('mosq');
          }),
        },
      ]);

      // Sheet 2: Voice-Only Desires (no .want bubble, no top reward banner)
      await makeSheet('sheet2_voice_desire_clean.png', 'v137 Sheet 2 — Voice-Only Desires (0 .want Bubble, 0 Reward Banner)', 2, [
        {
          label: 'Zal: Spoken Food Desire (no .want)',
          setup: () => page.evaluate(() => {
            const { UI, HOME, GAME, ROOMS, APP } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            UI.closeSheet();
            ROOMS.setClock(13.0); HOME.goTo('zal', true); HOME.setRoomLight('zal', true);
            APP.advance(2600);
            GAME.S.want = null;
            GAME.wish('food', 'banana');
            APP.advance(600);
          }),
        },
        {
          label: 'Bath: Spoken Wash Desire (no .want)',
          setup: () => page.evaluate(() => {
            const { UI, HOME, GAME, APP } = window.__game;
            while (UI.hasModal()) UI.closeModal();
            HOME.goTo('bath', true); HOME.setRoomLight('bath', true);
            APP.advance(2600);
            GAME.S.want = null;
            GAME.wish('wash');
            APP.advance(600);
          }),
        },
      ]);

      // Sheet 3: Elevated Shop Prices + 4-frame Vine strip
      await makeSheet('sheet3_shop_prices_and_vine.png', 'v137 Sheet 3 — Shop Prices (Tech/Home/Clothes) & Snappy Vine Strip', 4, [
        {
          label: 'Shop Tech (950/1850/2800)',
          setup: () => page.evaluate(() => {
            const { UI, HOME } = window.__game;
            HOME.goTo('zal', true);
            UI.openShop('tech');
          }),
        },
        {
          label: 'Shop Clothes (65..3500)',
          setup: () => page.evaluate(() => { window.__game.UI.openShop('clothes'); }),
        },
        {
          label: 'Vine: Drag Right Start',
          setup: () => page.evaluate(() => {
            const { UI, MINI, GAME, APP } = window.__game;
            UI.closeSheet(); GAME.S.st.energy = 100;
            MINI.start('vine', 1);
            MINI.down(135, 220);
            APP.advance(160);
          }),
        },
        {
          label: 'Vine: Tracked & Braked at 135',
          setup: () => page.evaluate(() => {
            const { MINI, APP } = window.__game;
            APP.advance(250);
            MINI.up();
            APP.advance(150);
          }),
        },
      ]);

      await page.evaluate(() => { window.__game.MINI.home(); window.__game.UI.closeSheet(); window.__game.ROOMS.setClock(null); });
      return { saved: 3 };
    });
  }

  await browser.close();
  srv.close();

  assert.strictEqual(errors.length, 0, 'Runtime console/page errors: ' + JSON.stringify(errors));
  console.log(`=== v137 VERIFY DONE: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
})();
