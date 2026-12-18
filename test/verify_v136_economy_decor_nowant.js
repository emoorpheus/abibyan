'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v136_qa';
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
  console.log('=== v136 ECONOMY, DECOR VISIBILITY & NO-WANT VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  // 1. Static & version assertions
  await check('1. Static v136 version, 0 .rotate(), AGENTS.md & HANDOFF.md', async () => {
    const buildTxt = fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8');
    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    const uiTxt = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
    const agentsTxt = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
    const handoffTxt = fs.readFileSync(path.join(ROOT, 'HANDOFF.md'), 'utf8');

    assert(buildTxt.includes('APP_VER = 136'), 'build.py APP_VER must be 136');
    assert(swTxt.includes("CACHE = 'abibyan-v136-"), 'sw.js CACHE must be abibyan-v136-');
    assert(uiTxt.includes('Версия 136'), 'src/ui.js must display Версия 136');
    assert(agentsTxt.includes('site/test.html') && agentsTxt.includes('skipGift: true'), 'AGENTS.md must document site/test.html and skipGift: true');
    assert(handoffTxt.includes('APP_VER = 136'), 'HANDOFF.md must document APP_VER = 136');

    let rotCount = 0;
    for (const f of fs.readdirSync(path.join(ROOT, 'src'))) {
      if (!f.endsWith('.js')) continue;
      const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
      const m = txt.match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'src/*.js must have strictly 0 .rotate( calls');
    return { rotCount };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
  });

  await page.goto(url + 'test.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__game && window.__game.GAME && window.__game.HOME && window.__game.UI && window.__game.MINI && window.__game.ROOMS && window.__game.DATA, { timeout: 10000 });
  await page.waitForTimeout(1200);

  // 2. Wants removal & legacy save migration
  await check('2. Wants/desires removed cleanly + legacy save migration', async () => {
    const res = await page.evaluate(() => {
      const { GAME, UI, DATA, DASHA } = window.__game;
      const snap = GAME.exportCode();
      const baseChecks = {
        giftOn: DASHA.giftOn(),
        wantUndef: GAME.S.want === undefined && GAME.S.nextWant === undefined,
        noTickWant: typeof GAME.tickWant === 'undefined' && typeof GAME.wish === 'undefined' && typeof GAME.fulfill === 'undefined',
        noUiWant: typeof UI.want === 'undefined' && typeof UI.wantText === 'undefined',
        noDomWant: !document.querySelector('#view .want'),
        noWantAch: !DATA.ACH.some((a) => /^wants(10|40|100)$/.test(a.id)),
        noWantTask: !DATA.TASKS.some((t) => t.id === 'wants'),
      };

      // Import legacy save with want, nextWant, wants10 ach, and wants task
      const rawJson = decodeURIComponent(escape(atob(snap.replace(/^ABIBYAN1:/, ''))));
      const legacy = JSON.parse(rawJson);
      legacy.want = { type: 'wash', until: Date.now() + 3600e3 };
      legacy.nextWant = Date.now() + 7200e3;
      legacy.ach = legacy.ach || {};
      legacy.ach.wants10 = 1;
      legacy.tasks = legacy.tasks || { day: GAME.dayStr(), list: [], base: {}, bonus: 0 };
      legacy.tasks.list = [{ id: 'wants', prog: 1 }, { id: 'feed', prog: 0 }, { id: 'wash', prog: 0 }];
      const legCode = 'ABIBYAN1:' + btoa(unescape(encodeURIComponent(JSON.stringify(legacy))));
      const impOk = GAME.importCode(legCode);
      const after = {
        impOk,
        wantGone: GAME.S.want === undefined && GAME.S.nextWant === undefined,
        achGone: !GAME.S.ach.wants10,
        taskReplaced: !GAME.S.tasks.list.some((t) => t.id === 'wants') && GAME.S.tasks.list.length === 3,
      };
      GAME.importCode(snap);
      return { baseChecks, after };
    });
    assert.strictEqual(res.baseChecks.giftOn, false, 'test.html must skip intro gift box');
    assert.strictEqual(res.baseChecks.wantUndef, true);
    assert.strictEqual(res.baseChecks.noTickWant, true);
    assert.strictEqual(res.baseChecks.noUiWant, true);
    assert.strictEqual(res.baseChecks.noDomWant, true);
    assert.strictEqual(res.baseChecks.noWantAch, true);
    assert.strictEqual(res.baseChecks.noWantTask, true);
    assert.strictEqual(res.after.impOk, true);
    assert.strictEqual(res.after.wantGone, true);
    assert.strictEqual(res.after.achGone, true);
    assert.strictEqual(res.after.taskReplaced, true);
    return res.baseChecks;
  });

  // 3. Dynamic economy balance & shop tiers
  await check('3. Dynamic economy across 9 games, 4 duels & tiered shop prices', async () => {
    const res = await page.evaluate(() => {
      const { MINI, DATA, GAME } = window.__game;
      const gids = ['catch', 'vine', 'balloon', 'bongo', 'gym', 'stack', 'super', 'race', 'space'];
      const games = {};
      for (const gid of gids) {
        const eco = MINI.ecoOf(gid);
        const sec = eco.sec || 15;
        const avgDone = 60 / sec; // ~60s run
        const weakDone = 25 / sec; // ~25s run
        const strongDone = 105 / sec; // ~105s run
        const weak = MINI.calcRunCoins(gid, Math.floor(weakDone), weakDone % 1, 2, 1, 0);
        const avg = MINI.calcRunCoins(gid, Math.floor(avgDone), avgDone % 1, 5, 1, 0);
        const strong = MINI.calcRunCoins(gid, Math.floor(strongDone), strongDone % 1, 10, 1, 0);
        const bonusAvg = MINI.calcRunCoins(gid, Math.floor(avgDone), avgDone % 1, 5, 1, 0.25);
        games[gid] = { sec, weak, avg, strong, bonusAvg };
      }
      const duelWinMin = MINI.calcDuelCoins({ win: 1, me: 5, fr: 4, first: 5, stage: 0 }, 0);
      const duelWinMax = MINI.calcDuelCoins({ win: 1, me: 10, fr: 2, first: 10, stage: 4 }, 0);
      const duelLossLow = MINI.calcDuelCoins({ win: 0, me: 1, fr: 5, first: 5, stage: 0 }, 0);
      const duelLossClose = MINI.calcDuelCoins({ win: 0, me: 4, fr: 5, first: 5, stage: 0 }, 0);

      const foods = Object.values(DATA.FOODS).filter((f) => !f.free && f.price > 0).map((f) => f.price);
      const homeDecor = Object.values(DATA.DECOR).filter((d) => !d.tech && !d.noShop).map((d) => d.price);
      const techDecor = Object.values(DATA.DECOR).filter((d) => d.tech).map((d) => d.price);
      const ups = Object.values(DATA.UPGRADES).flatMap((u) => (u.steps || []).map((s) => s.price).filter((p) => p > 0));
      const clothes = Object.values(DATA.CLOTHES).filter((c) => c.price > 0).map((c) => c.price);

      return {
        games,
        duels: { duelWinMin, duelWinMax, duelLossLow, duelLossClose },
        shop: {
          foodMin: Math.min(...foods), foodMax: Math.max(...foods),
          decorMin: Math.min(...homeDecor), decorMax: Math.max(...homeDecor),
          techMin: Math.min(...techDecor), techMax: Math.max(...techDecor),
          upMin: Math.min(...ups), upMax: Math.max(...ups),
          clothMin: Math.min(...clothes), clothMax: Math.max(...clothes),
        },
        bonusCoin: GAME.bonuses().vals.coin || 0,
      };
    });

    for (const [gid, g] of Object.entries(res.games)) {
      assert(g.weak >= 2 && g.weak <= 7, `${gid} weak 25s (${g.weak}) out of range`);
      assert(g.avg >= 8 && g.avg <= 13, `${gid} avg 60s (${g.avg}) out of 8..13 range`);
      assert(g.strong >= 14 && g.strong <= 26, `${gid} strong 105s (${g.strong}) out of 14..26 range`);
      assert(g.bonusAvg >= g.avg, `${gid} bonus scaling must be monotonic`);
    }
    assert(res.duels.duelWinMin >= 10 && res.duels.duelWinMax <= 15, 'duel win must be 10..15');
    assert(res.duels.duelLossLow >= 2 && res.duels.duelLossClose <= 3, 'duel effort loss must be 2..3');
    assert(res.shop.foodMax <= 20, 'foods should stay affordable');
    assert(res.shop.decorMin >= 30 && res.shop.decorMax <= 260, 'home decor tiered');
    assert(res.shop.techMin >= 200 && res.shop.techMax <= 700, 'tech tiered');
    assert(res.shop.upMin >= 60 && res.shop.upMax <= 600, 'upgrades tiered');
    assert(res.shop.clothMin >= 30 && res.shop.clothMax <= 600, 'clothes tiered');
    return { games: res.games, duels: res.duels, shop: res.shop };
  });

  // 4. Shop Hide/Show (S.hidden) toggle end-to-end
  await check('4. Shop Hide/Show decor toggle: UI, bonuses preserved, pixels, emissives & hotspots', async () => {
    const pre = await page.evaluate(async () => {
      const { GAME, HOME, ROOMS, UI } = window.__game;
      ROOMS.setClock(0.38); // night
      HOME.goTo('balcony', true);
      HOME.setRoomLight('balcony', false);
      await new Promise((r) => setTimeout(r, 120));

      const beforeVals = JSON.stringify(GAME.bonuses().vals);
      const cv = document.getElementById('cv');
      const ctx = cv.getContext('2d');
      // lava is around x=60..74, y=94..130 in balcony
      const pxBefore = Array.from(ctx.getImageData(62, 102, 12, 22).data);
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

    // Click toggle button directly
    await page.click('#sheet .card[data-id="lava"] .vis-tog');
    await page.waitForTimeout(160);

    const mid = await page.evaluate(async () => {
      const { GAME, ROOMS } = window.__game;
      const sheetOpen = document.getElementById('sheet').classList.contains('open');
      const card = document.querySelector('#sheet .card[data-id="lava"]');
      const btn = card ? card.querySelector('.vis-tog') : null;
      const perkOn = !!(card && card.querySelector('.perk.on'));
      const afterVals = JSON.stringify(GAME.bonuses().vals);
      const cv = document.getElementById('cv');
      const pxHidden = Array.from(cv.getContext('2d').getImageData(62, 102, 12, 22).data);
      const spotHidden = ROOMS.spots('balcony', GAME.S.home.items).lava;

      // Also verify spot gating on other rooms when hidden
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

      // Export & reload persistence check
      const exp = GAME.exportCode();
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
        exp,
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

    // Reload persistence & unhide
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__game && window.__game.GAME && window.__game.UI, { timeout: 10000 });
    await page.waitForTimeout(800);
    const reloaded = await page.evaluate(() => {
      const { GAME, HOME, ROOMS, UI } = window.__game;
      const persisted = GAME.isHidden('lava') && !GAME.itemVisible('lava') && GAME.hasItem('lava');
      // Restore all hidden items cleanly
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
    await page.waitForTimeout(160);
    const restored = await page.evaluate(() => {
      const { GAME, ROOMS, UI } = window.__game;
      const ok = !GAME.isHidden('lava') && GAME.itemVisible('lava') && !!ROOMS.spots('balcony', GAME.S.home.items).lava;
      UI.closeSheet();
      return ok;
    });
    assert.strictEqual(restored, true, 'Toggling lava back visible must restore visibility & hotspot');
    return { pxDiff, bonusesPreserved: mid.bonusesUnchanged, persisted: reloaded.persisted };
  });

  if (SAVE_SHOTS) {
    await check('5. Generate 3 Playwright 402x874 QA contact sheets in /tmp/abibyan_v136_qa/', async () => {
      const makeSheet = async (fname, title, cols, items) => {
        const vw = 402, vh = 874, pad = 16, hdr = 44, lbl = 28;
        const rows = Math.ceil(items.length / cols);
        const w = pad + cols * (vw + pad);
        const h = hdr + rows * (vh + lbl + pad);
        const pngs = [];
        for (const it of items) {
          await it.setup();
          await page.waitForTimeout(180);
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

      // Sheet 1: Shop Home tab with mixed Visible + Hidden cards in Day, Half-Lit (#ui.hud-dim), Night Dark (#ui.hud-dark)
      await makeSheet('sheet1_shop_hide_day_night.png', 'v136 Sheet 1 — Shop Home Hide/Show (Day / Half-Lit / Night OLED)', 3, [
        {
          label: 'Day (lava & radio hidden)',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, GAME, UI } = window.__game;
            ROOMS.setClock(13.0); HOME.goTo('balcony', true); HOME.setRoomLight('balcony', true);
            GAME.setHidden('lava', true); GAME.setHidden('radio', true); GAME.setHidden('gnome', false);
            UI.openShop('home');
          }),
        },
        {
          label: 'Half-Lit #ui.hud-dim',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, UI } = window.__game;
            ROOMS.setClock(0.38); HOME.goTo('zal', true);
            HOME.setRoomLight('zal', true); if (HOME.zalSpotsOn()) HOME.toggleZalSpots();
            UI.openShop('home');
          }),
        },
        {
          label: 'Night Dark #ui.hud-dark',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, UI } = window.__game;
            ROOMS.setClock(0.38); HOME.goTo('balcony', true);
            HOME.setRoomLight('balcony', false);
            UI.openShop('home');
          }),
        },
      ]);

      // Sheet 2: Visible vs Hidden in Balcony Night, Kitchen Night, Zal Day
      await makeSheet('sheet2_rooms_visible_vs_hidden.png', 'v136 Sheet 2 — Rooms Visible vs Hidden (Balcony Night / Kitchen Night)', 3, [
        {
          label: 'Balcony Night: Visible',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, GAME, UI } = window.__game;
            UI.closeSheet(); ROOMS.setClock(0.38); HOME.goTo('balcony', true); HOME.setRoomLight('balcony', false);
            for (const id of ['lava', 'flamingo', 'gnome', 'feeder', 'radio']) GAME.setHidden(id, false);
          }),
        },
        {
          label: 'Balcony Night: 4 Decor Hidden',
          setup: () => page.evaluate(() => {
            const { GAME } = window.__game;
            for (const id of ['lava', 'flamingo', 'gnome', 'feeder']) GAME.setHidden(id, true);
          }),
        },
        {
          label: 'Kitchen Night: lamp+candles Hidden',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, GAME, UI } = window.__game;
            UI.closeSheet(); ROOMS.setClock(0.38); HOME.goTo('kitchen', true); HOME.setRoomLight('kitchen', false);
            GAME.setHidden('lamp', true); GAME.setHidden('candles', true);
          }),
        },
      ]);

      // Sheet 3: Full 402x874 HUD (Day + Night Dark, no .want, no box) + Shop tabs
      await makeSheet('sheet3_hud_shop_tabs_402x874.png', 'v136 Sheet 3 — HUD Day/Night (no want, no box) & Shop Tabs', 3, [
        {
          label: 'Zal Day HUD (no box, no want)',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, GAME, UI } = window.__game;
            UI.closeSheet();
            for (const id of ['lava', 'flamingo', 'gnome', 'feeder', 'lamp', 'candles']) GAME.setHidden(id, false);
            ROOMS.setClock(13.0); HOME.goTo('zal', true); HOME.setRoomLight('zal', true);
          }),
        },
        {
          label: 'Shop Food Tab (new prices)',
          setup: () => page.evaluate(() => { window.__game.UI.openShop('food'); }),
        },
        {
          label: 'Shop Clothes Tab (Night OLED)',
          setup: () => page.evaluate(() => {
            const { ROOMS, HOME, UI } = window.__game;
            ROOMS.setClock(0.38); HOME.setRoomLight('zal', false);
            if (HOME.zalSpotsOn()) HOME.toggleZalSpots();
            UI.openShop('clothes');
          }),
        },
      ]);

      await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.ROOMS.setClock(null); });
      return { saved: 3 };
    });
  }

  await browser.close();
  srv.close();

  assert.strictEqual(errors.length, 0, 'Runtime console/page errors: ' + JSON.stringify(errors));
  console.log(`=== v136 VERIFY DONE: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
})();
