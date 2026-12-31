'use strict';
const pw = require('./lib/pw');
const assert = require('assert');

(async () => {
  console.log('=== STARTING ROUND 72 VERIFICATION (Dirty Clothes, Washer/Sink Laundry, Real-Tap E2E, Goomba & Variant Lines) ===');
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();

  const consoleErrors = [];
  let passed = 0, failed = 0;

  try {
    const context = await pw.newMobileContext(browser, { deviceScaleFactor: 3 });
    const page = await context.newPage();

    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(e.message));

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const check = async (name, fn) => {
      try {
        const res = await fn();
        console.log(`PASS ${name}`, res !== undefined ? JSON.stringify(res) : '');
        passed++;
      } catch (e) {
        console.error(`FAIL ${name}:`, e.message);
        failed++;
      }
    };

    // Dismiss intro name modal so scene is interactive
    await page.evaluate(() => {
      const G = window.__game;
      const nm = document.querySelector('#nm-ok');
      if (nm) nm.click();
      while (G.UI.hasModal()) G.UI.closeModal();
      G.AUDIO.set('music', false);
      G.AUDIO.init();
      const s = G.GAME.S;
      s.named = true;
      s.gift = 1;
      s.tut = G.DATA.TUT.length;
      s.phone = true;
      s.sleeping = false;
      s.light = true;
      s.grow.stage = G.DATA.AGE.adult;
      s.grow.seen = G.DATA.AGE.adult;
      s.grow.party = G.DATA.AGE.adult;
      s.lvl = 8;
      s.coins = 500;
      s.ownedC = { tshirt: 1, hoodie: 1, tux: 1, shorts: 1, sneakers: 1, cap: 1 };
      s.wear = { hat: 'cap', glasses: null, top: 'tshirt', bottom: 'shorts', neck: null, feet: 'sneakers' };
      s.st = { food: 90, fun: 85, energy: 90, clean: 85 };
      if (typeof G.GAME.washClothes === 'function') G.GAME.washClothes();
    });
    await page.waitForTimeout(200);

    await check('1.1 Worn clothes periodically get dirty over time & mini-games while unworn stay clean', async () => {
      const res = await page.evaluate(() => {
        const G = window.__game.GAME;
        const dirty0 = G.dirtyClothes();
        G.simulate(3600, false); // 1 hour awake wearing cap, tshirt, shorts, sneakers
        const after1h = {
          tshirt: G.clothDirt('tshirt'),
          shorts: G.clothDirt('shorts'),
          sneakers: G.clothDirt('sneakers'),
          cap: G.clothDirt('cap'),
          hoodie: G.clothDirt('hoodie'),
        };
        G.gameReward('catch', 2, 10, 2); // mini-game dirties worn clothes more
        const afterGame = {
          tshirt: G.clothDirt('tshirt'),
          shorts: G.clothDirt('shorts'),
          sneakers: G.clothDirt('sneakers'),
          hoodie: G.clothDirt('hoodie'),
          dirtyList: G.dirtyClothes(),
          wornDirt: G.wornDirt(),
        };
        G.save(true);
        return { dirty0, after1h, afterGame };
      });
      assert.strictEqual(res.dirty0.length, 0, 'Clothes must start clean');
      assert(res.after1h.tshirt >= 15 && res.after1h.shorts >= 15 && res.after1h.sneakers >= 15, '1h worn clothes must accumulate visible dirt');
      assert.strictEqual(res.after1h.hoodie, 0, 'Unworn clothes in wardrobe must stay clean');
      assert(res.afterGame.tshirt > res.after1h.tshirt, 'Mini-game must soil worn clothes further');
      assert.strictEqual(res.afterGame.hoodie, 0, 'Unworn hoodie must remain clean after mini-game');
      assert(res.afterGame.dirtyList.includes('tshirt') && res.afterGame.dirtyList.includes('shorts'), 'dirtyClothes() must list worn dirty items');
      assert(res.afterGame.wornDirt && res.afterGame.wornDirt.top >= 1, 'wornDirt() must report quantized tier >= 1');
      return res.afterGame;
    });

    await check('1.2 Dirty clothes persist across reload and boost clean stat decay gently', async () => {
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      const persisted = await page.evaluate(() => {
        const G = window.__game.GAME;
        while (window.__game.UI.hasModal()) window.__game.UI.closeModal();
        const d = G.clothDirt('tshirt');
        G.S.st.clean = 80;
        G.simulate(3600, false);
        const cleanWithDirty = G.S.st.clean;
        G.washClothes();
        G.S.st.clean = 80;
        G.simulate(3600, false);
        const cleanWithClean = G.S.st.clean;
        return { d, cleanWithDirty, cleanWithClean };
      });
      assert(persisted.d >= 15, 'clothDirt must persist across page reload, got ' + persisted.d);
      assert(persisted.cleanWithDirty < persisted.cleanWithClean, 'Wearing heavily dirty clothes must drain clean stat slightly faster');
      return persisted;
    });

    await check('2.1 Sprite pixel stains appear only on dirty clothes (and work on dark garments)', async () => {
      const pxRes = await page.evaluate(() => {
        const diffImgs = (aCv, bCv) => {
          const w = Math.min(aCv.width, bCv.width), h = Math.min(aCv.height, bCv.height);
          const da = aCv.getContext('2d').getImageData(0, 0, w, h).data;
          const db = bCv.getContext('2d').getImageData(0, 0, w, h).data;
          let ch = 0;
          for (let i = 0; i < da.length; i += 4) {
            if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 18) ch++;
          }
          return ch;
        };
        const baseRed = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'tshirt', bottom: 'shorts', feet: 'sneakers' }, dirt: 0, noStubble: 1 });
        const dirtyRed = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'tshirt', bottom: 'shorts', feet: 'sneakers' }, dirt: 0, cDirt: { top: 3, bottom: 3, feet: 3 }, noStubble: 1 });
        const bodyDirtyCleanTop = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'sailor' }, dirt: 1, noStubble: 1 });
        const baseTux = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'tux' }, dirt: 0, noStubble: 1 });
        const dirtyTux = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'tux' }, dirt: 0, cDirt: { top: 3 }, noStubble: 1 });
        const cleanSailor = MONKEY.compose({ s: 1, age: 1, f: 0.2, cloth: { top: 'sailor' }, dirt: 0, noStubble: 1 });
        // Sample belly chest region (completely inside shirt): must NOT have mud when only body p.dirt=1 and cDirt is empty
        const sx = Math.round(cleanSailor.ox - 5), sy = Math.round(cleanSailor.oy - 42);
        const da = cleanSailor.cv.getContext('2d').getImageData(sx, sy, 10, 10).data;
        const db = bodyDirtyCleanTop.cv.getContext('2d').getImageData(sx, sy, 10, 10).data;
        let chestDiff = 0;
        for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2]) chestDiff++;
        return {
          redDiff: diffImgs(baseRed.cv, dirtyRed.cv),
          tuxDiff: diffImgs(baseTux.cv, dirtyTux.cv),
          chestDiff
        };
      });
      assert(pxRes.redDiff >= 25, 'Dirty shirt/shorts/sneakers must show clear pixel stains, got ' + pxRes.redDiff);
      assert(pxRes.tuxDiff >= 10, 'Dark tuxedo must also show visible grime stains, got ' + pxRes.tuxDiff);
      assert.strictEqual(pxRes.chestDiff, 0, 'Body p.dirt must not bleed mud blotches onto a clean shirt');
      return pxRes;
    });

    await check('2.2 Wardrobe marks dirty clothes visually and offers go-to-bath wash helper', async () => {
      await page.evaluate(() => {
        const { GAME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        GAME.washClothes();
        GAME.soilCloth('tshirt', 65);
        UI.openWardrobe('top');
      });
      await page.waitForSelector('#sheet.open #w-wash', { timeout: 5000 });
      await page.waitForTimeout(250);
      const wInfo = await page.evaluate(() => {
        const card = document.querySelector('#sh-body .card[data-id="tshirt"]');
        const dtag = card && card.querySelector('.dtag');
        const cleanCard = document.querySelector('#sh-body .card[data-id="hoodie"]');
        const cleanTag = cleanCard && cleanCard.querySelector('.dtag');
        const washBtn = document.querySelector('#w-wash');
        return {
          dirtyClass: !!(card && card.classList.contains('dirty')),
          dtagText: dtag ? dtag.textContent : '',
          cleanHasTag: !!cleanTag,
          hasWashBtn: !!washBtn,
          hint: (document.querySelector('#sh-body .hint') || {}).textContent || ''
        };
      });
      assert(wInfo.dirtyClass && /Грязн/i.test(wInfo.dtagText), 'Dirty item card must have .dirty and badge, got ' + JSON.stringify(wInfo));
      assert.strictEqual(wInfo.cleanHasTag, false, 'Clean hoodie must not have dirty badge');
      assert(wInfo.hasWashBtn, 'Wardrobe must show quick button to go wash in bath when dirty clothes exist');
      await page.click('#w-wash');
      await page.waitForTimeout(200);
      const roomAfter = await page.evaluate(() => ({ room: window.__game.HOME.room, sheetOpen: window.__game.UI.sheetOpen }));
      assert.strictEqual(roomAfter.room, 'bath');
      assert.strictEqual(roomAfter.sheetOpen, false);
      return wInfo;
    });

    await check('3.1 No washer -> tapping sink/faucet with dirty clothes washes them in sink with running water & foam', async () => {
      const res = await page.evaluate(() => {
        const { HOME, GAME, GAGS, ROOMS, UI } = window.__game;
        UI.closeSheet();
        const s = GAME.S;
        delete s.home.items.washer;
        delete s.owned.washer;
        s.stats.washes = 0;
        GAME.washClothes();
        GAME.soilCloth('tshirt', 70);
        GAME.soilCloth('shorts', 50);
        HOME.goTo('bath', true);
        GAGS._reset();
        window.advanceTime(300);
        const sp = ROOMS.spots('bath', s.home.items);
        const fx = sp.faucet[0] + sp.faucet[2] / 2, fy = sp.faucet[1] + sp.faucet[3] / 2 + HOME.topY() - HOME.camY;
        HOME.down(fx, fy); HOME.up(fx, fy);
        window.advanceTime(250);
        const early = GAGS.info();
        const earlyView = Object.assign({}, GAGS.view());
        for (let i = 0; i < 40 && !(HOME.trip && HOME.trip.ph === 'do' && GAGS.view().tap > 0); i++) window.advanceTime(100);
        const mid = GAGS.info();
        const midView = Object.assign({}, GAGS.view());
        const midMkY = Math.round(HOME.mk.y);
        // Wait for intro scrub to commit real-time sink soak (30m)
        for (let i = 0; i < 100 && GAGS.info().sinkWash; i++) window.advanceTime(100);
        const soakInfo = GAME.laundryInfo();
        // Fast-forward soaking -> collect wet -> hang on Hall drying rack -> dry -> collect dry
        if (GAME.S.laundry) GAME.S.laundry.readyAt = Date.now() - 1000;
        const wetOK = GAME.collectWetLaundry();
        const hangOK = GAME.hangLaundry();
        if (GAME.S.laundry) GAME.S.laundry.readyAt = Date.now() - 1000;
        const dryRes = GAME.collectDryLaundry();
        for (let i = 0; i < 60 && HOME.trip; i++) window.advanceTime(100);
        return {
          earlyTap: earlyView.tap || 0,
          earlyPh: early.sinkWash && early.sinkWash.ph,
          started: !!mid.sinkWash,
          midLast: mid.last,
          midMkY,
          tapWater: midView.tap,
          sinkWashView: midView.sinkWash,
          soakSt: soakInfo.st,
          soakMode: soakInfo.mode,
          soakMin: soakInfo.leftMin,
          wetOK,
          hangOK,
          dryDone: !!dryRes,
          afterDirtTshirt: GAME.clothDirt('tshirt'),
          afterDirtShorts: GAME.clothDirt('shorts'),
          dirtyLeft: GAME.dirtyClothes(),
          washes: s.stats.washes,
          afterEnd: GAGS.info().sinkWash,
          bubble: UI.bubbleText
        };
      });
      assert.strictEqual(res.earlyTap, 0, 'Water must stay OFF while monkey fetches stool');
      assert.strictEqual(res.earlyPh, 'wait', 'sinkWash must wait while monkey fetches stool');
      assert(res.started && res.sinkWashView.ph === 'wash', 'Sink wash must become active once on stool at tap');
      assert(res.midMkY <= 207, 'Monkey must stand on taller bathroom stool (mkY <= 207), got ' + res.midMkY);
      assert(res.tapWater > 0 && res.sinkWashView, 'Running tap water and soapy basin state must be active during sinkWash');
      assert.strictEqual(res.soakSt, 'sink', 'Sink wash must commit real-time soaking state');
      assert.strictEqual(res.soakMode, 'sink');
      assert(res.soakMin >= 29 && res.soakMin <= 30, 'Sink soaking must take 30m (3x washer), got ' + res.soakMin);
      assert.strictEqual(res.wetOK, true);
      assert.strictEqual(res.hangOK, true);
      assert.strictEqual(res.dryDone, true);
      assert.strictEqual(res.afterDirtTshirt, 0, 'Sink wash + dry must clean tshirt');
      assert.strictEqual(res.afterDirtShorts, 0, 'Sink wash + dry must clean shorts');
      assert.strictEqual(res.dirtyLeft.length, 0, 'No dirty clothes should remain after sink wash + dry');
      assert.strictEqual(res.washes, 1, 'Completed laundry cycle must increment stats.washes');
      return res;
    });

    await check('3.2 No washer + clean clothes -> tapping faucet runs classic sink/g_paws gag (not soapTap)', async () => {
      const res = await page.evaluate(() => {
        const { HOME, GAME, GAGS, ROOMS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        delete GAME.S.home.items.washer;
        GAME.washClothes();
        HOME.goTo('zal', true);
        HOME.goTo('bath', true);
        GAGS._reset();
        window.advanceTime(200);
        const sp = ROOMS.spots('bath', GAME.S.home.items);
        const fx = sp.faucet[0] + sp.faucet[2] / 2, fy = sp.faucet[1] + sp.faucet[3] / 2 + HOME.topY() - HOME.camY;
        HOME.down(fx, fy); HOME.up(fx, fy);
        window.advanceTime(350);
        const earlyTap = GAGS.view().tap || 0;
        for (let i = 0; i < 40 && !(HOME.trip && HOME.trip.ph === 'do' && GAGS.view().tap > 0); i++) window.advanceTime(100);
        window.advanceTime(100);
        const res32 = { earlyTap, last: GAGS.info().last, sinkWash: GAGS.info().sinkWash, tap: GAGS.view().tap, bubble: UI.bubbleText };
        for (let i = 0; i < 60 && HOME.trip; i++) window.advanceTime(100);
        return res32;
      });
      assert.strictEqual(res.earlyTap, 0, 'Faucet water must stay OFF while carrying stool for paws');
      assert.strictEqual(res.last, 'sink', 'Clean faucet tap must trigger classic sink gag, got ' + res.last);
      assert.strictEqual(res.sinkWash, null, 'Clean clothes should not start sinkWash');
      assert(res.tap > 0, 'Faucet water must run once monkey is on stool at the tap');
      return res;
    });

    await check('4.1 Washer owned -> tapping washer (not shadowed by sink/soapTap) washes dirty clothes with drum cycle', async () => {
      const res = await page.evaluate(() => {
        const { HOME, GAME, GAGS, ROOMS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        const s = GAME.S;
        s.owned.washer = 1;
        s.home.items.washer = 1;
        s.stats.washes = 0;
        GAME.washClothes();
        GAME.soilCloth('tshirt', 80);
        GAME.soilCloth('sneakers', 60);
        HOME.goTo('zal', true);
        HOME.goTo('bath', true);
        GAGS._reset();
        window.advanceTime(250);
        const sp = ROOMS.spots('bath', s.home.items);
        const wx = sp.washer[0] + sp.washer[2] / 2, wy = sp.washer[1] + sp.washer[3] / 2 + HOME.topY() - HOME.camY;
        const foamBefore = HOME.foam.length;
        HOME.down(wx, wy); HOME.up(wx, wy);
        window.advanceTime(150);
        const startInfo = GAGS.info();
        const startView = Object.assign({}, GAGS.view().wash);
        const phases = [];
        for (let i = 0; i < 60; i++) {
          window.advanceTime(100);
          const w = GAGS.info().wash;
          if (w && phases[phases.length - 1] !== w.ph) phases.push(w.ph);
          if (!w && i > 10) break;
        }
        const lnWash = GAME.laundryInfo();
        if (GAME.S.laundry) GAME.S.laundry.readyAt = Date.now() - 1000;
        const wetOK = GAME.collectWetLaundry();
        const hangOK = GAME.hangLaundry();
        if (GAME.S.laundry) GAME.S.laundry.readyAt = Date.now() - 1000;
        const dryRes = GAME.collectDryLaundry();
        for (let i = 0; i < 60 && HOME.trip; i++) window.advanceTime(100);
        // Check sponge requires drag over Abibyan (bare click yields 0 foam; drag builds foam)
        const sx = sp.sponge[0] + sp.sponge[2] / 2, sy = sp.sponge[1] + sp.sponge[3] / 2 + HOME.topY() - HOME.camY;
        HOME.down(sx, sy); HOME.up(sx, sy);
        for (let i = 0; i < 5; i++) window.advanceTime(100);
        const clickFoam = HOME.foam.length;
        HOME.down(sx, sy);
        const mx = HOME.mk.x, my = HOME.mk.y - 36 + HOME.topY() - HOME.camY;
        for (let i = 1; i <= 5; i++) {
          HOME.move(mx + (i % 2 ? -8 : 8), my);
          window.advanceTime(80);
        }
        HOME.up(mx, my);
        window.advanceTime(100);
        return {
          foamBefore,
          clickFoam,
          startedLast: startInfo.last,
          startedPh: startInfo.wash && startInfo.wash.ph,
          colsCount: startView && startView.cols ? startView.cols.length : 0,
          phases,
          lnWashSt: lnWash.st,
          lnWashMode: lnWash.mode,
          lnWashMin: lnWash.leftMin,
          wetOK, hangOK, dryDone: !!dryRes,
          dirtAfter: GAME.dirtyClothes().length,
          washes: s.stats.washes,
          spongeFoam: HOME.foam.length
        };
      });
      assert.strictEqual(res.startedLast, 'washer', 'Tapping washer must reach GAGS washer (not be swallowed by sink/soapTap)');
      assert.strictEqual(res.startedPh, 'load');
      assert.deepStrictEqual(res.phases, ['load']);
      assert.strictEqual(res.lnWashSt, 'wash');
      assert.strictEqual(res.lnWashMode, 'washer');
      assert(res.lnWashMin >= 9 && res.lnWashMin <= 10, 'Washer must take 10m real time, got ' + res.lnWashMin);
      assert.strictEqual(res.wetOK, true);
      assert.strictEqual(res.hangOK, true);
      assert.strictEqual(res.dryDone, true);
      assert.strictEqual(res.dirtAfter, 0, 'Washer + drying rack must clean all dirty clothes');
      assert.strictEqual(res.washes, 1, 'Completed washer + drying rack cycle must increment stats.washes');
      assert.strictEqual(res.clickFoam, res.foamBefore, 'Bare tap on sponge must produce 0 foam');
      assert(res.spongeFoam > res.foamBefore, 'Dragging sponge over Abibyan must trigger scrub foam');
      return res;
    });

    // Absorbed from verify_v108.js: real-tap laundry E2E + mid-pickup room-switch safety + sink fallback
    await check('4.2 Real-tap washer & sink laundry E2E + mid-pickup room-switch safety', async () => {
      const wRes = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, GAGS, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('zal', true);
        HOME.goTo('bath', true);
        GAGS._reset();
        GAME.S.home.items.washer = 1;
        GAME.S.ownedC.tshirt = 1;
        GAME.S.laundry = null;
        GAME.soilCloth('tshirt', 80);
        APP.advance(100);
        const sp = ROOMS.spots('bath', GAME.S.home.items);
        const wx = Math.round(sp.washer[0] + sp.washer[2] / 2);
        const wy = Math.round(sp.washer[1] + sp.washer[3] / 2 + HOME.topY() - HOME.camY);
        HOME.down(wx, wy); HOME.up(wx, wy);
        for (let i = 0; i < 65; i++) APP.advance(100);
        const stWash = GAME.laundryInfo().st;
        if (!GAME.S.laundry) throw new Error('line 378: laundry null after wash tap, stWash=' + stWash + ' trip=' + (HOME.trip && HOME.trip.kind) + ' last=' + GAGS.info().last);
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

        if (!GAME.S.laundry) throw new Error('line 398: laundry null after rack tap, stDry=' + stDry + ' rackOpened=' + rackOpened);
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
        return { stWash, stWet, rackOpened, stDry, stIdle, rackFoldedAfter, dirtEnd, stMidSwitch, stSinkWet };
      });
      assert.strictEqual(wRes.stWash, 'wash');
      assert.strictEqual(wRes.stWet, 'wet', 'Real tap on finished washer must transition to wet');
      assert.strictEqual(wRes.rackOpened, true, 'Real tap on folded hall rack must unfold it');
      assert.strictEqual(wRes.stDry, 'drying', 'Real tap on hall rack must transition to drying');
      assert.strictEqual(wRes.stIdle, 'idle', 'Real tap on dry rack must complete cycle');
      assert.strictEqual(wRes.dirtEnd, 0);
      assert.strictEqual(wRes.stMidSwitch, 'wet', 'Switching rooms mid-pickup must still complete wet collect');
      assert.strictEqual(wRes.stSinkWet, 'wet', 'Real tap on finished sink soak must transition to wet');
      return wRes;
    });

    await check('5.1 New phrases present, lisped consistently, pre-spoken in SPEECH.lines & decodable', async () => {
      await pw.unlockAudio(page);
      const r = await page.evaluate(async () => {
        const { DATA, HOME, AUDIO } = window.__game;
        const idle = DATA.LINES.idle || [];
        const goombaFig = DATA.LINES.g_figGoomba || [];
        const wantGoomba = 'Это мой любимый персонаж - ГУМБА!!';
        const wantVar = 'Интереееесный Вариаант';
        const ac = AUDIO.ctx;
        const sp = window.__game.SPEECH || (typeof SPEECH !== 'undefined' ? SPEECH : null);
        const dec = async (txt) => {
          const lispTxt = txt.replace(/с/g, 'ш').replace(/С/g, 'Ш');
          const plan = AUDIO._plan(lispTxt).filter((s) => !s.gap);
          const k = AUDIO._norm(lispTxt);
          const entry = sp && sp.lines && sp.lines[k];
          if (!entry) return { ok: false, reason: 'missing key ' + k, plan };
          const u = Uint8Array.from(atob(entry[0]), (c) => c.charCodeAt(0));
          let speechDur = null;
          let decodeSkippedWebkit = false;
          try {
            const buf = await ac.decodeAudioData(u.buffer.slice(0));
            speechDur = +buf.duration.toFixed(3);
          } catch (e) {
            if (e && (e.name === 'EncodingError' || /decod/i.test(String(e)))) {
              decodeSkippedWebkit = true;
            } else {
              throw e;
            }
          }
          const dur = HOME.say(txt, 'happy');
          return {
            ok: plan.length > 0 && plan.every((s) => s.id[0] === 'L') && u.byteLength > 100 && (decodeSkippedWebkit || speechDur > 0.3),
            k,
            speechDur,
            decodeSkippedWebkit,
            sayDur: dur,
            shownBubble: window.__game.UI.bubbleText,
            planIds: plan.map((s) => s.id)
          };
        };
        return {
          hasGoombaIdle: idle.includes(wantGoomba),
          hasVarIdle: idle.includes(wantVar),
          hasGoombaFig: goombaFig.includes(wantGoomba),
          goombaAudio: await dec(wantGoomba),
          varAudio: await dec(wantVar),
        };
      });
      assert(r.hasGoombaIdle, 'DATA.LINES.idle must include Goomba line');
      assert(r.hasVarIdle, 'DATA.LINES.idle must include Интереееесный Вариаант');
      assert(r.hasGoombaFig, 'DATA.LINES.g_figGoomba must also include Goomba line');
      assert(r.goombaAudio.ok, 'Goomba line must have valid decoded SPEECH clip: ' + JSON.stringify(r.goombaAudio));
      assert(r.varAudio.ok, 'Интереееесный Вариаант must have valid decoded SPEECH clip: ' + JSON.stringify(r.varAudio));
      return r;
    });

    await check('5.2 Tapping Goomba figurine in hall selects goomba and says Goomba line', async () => {
      const fg = await page.evaluate(() => {
        const { GAME, HOME, ROOMS, GAGS, UI, HALL } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        GAME.S.owned.figsN = 1;
        GAME.S.home.items.figsN = 1;
        HOME.goTo('hall', true);
        GAGS._reset();
        window.advanceTime(200);
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        const goombaEntry = HALL.figList(4, GAME.S.home.items).find((f) => f[0] === 'goomba');
        const gx = goombaEntry ? goombaEntry[2] + 3 : sp.figs[0] + sp.figs[2] / 2;
        const gy = sp.figs[1] + sp.figs[3] / 2 + HOME.topY() - HOME.camY;
        HOME.down(gx, gy); HOME.up(gx, gy);
        window.advanceTime(320);
        return { fig: GAGS.info().fig, last: GAGS.info().last, bubble: UI.bubbleText };
      });
      assert.strictEqual(fg.last, 'figs');
      assert.strictEqual(fg.fig, 'goomba');
      assert(/Гумб/i.test(fg.bubble), 'Goomba figurine tap must speak Goomba line, got ' + fg.bubble);
      return fg;
    });

    await check('7.1 Zero console errors or uncaught page errors', async () => {
      assert.strictEqual(consoleErrors.length, 0, 'Console/page errors: ' + JSON.stringify(consoleErrors));
      return true;
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nR72 Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
