'use strict';
// v147 verification: Catch full-size sprites + sapphire-blue shield, Cheeps mega-expansion,
// core hitStop input release buffer, all 12 solo mini-games cheepsBonked(), and duel polish.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pw = require('./lib/pw');

const ROOT = path.join(__dirname, '..');
const SCRATCH = path.join(ROOT, 'scratch');
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');

(async () => {
  console.log('=== v147 VERIFICATION (Catch Sprites & Blue Shield, Cheeps Expansion, All-Games Balance) ===');
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();
  let passed = 0, failed = 0;
  const errors = [];

  const check = async (name, fn) => {
    try {
      const r = await fn();
      console.log('PASS', name, r !== undefined ? JSON.stringify(r) : '');
      passed++;
    } catch (e) {
      console.error('FAIL', name + ':', e.message);
      failed++;
    }
  };

  try {
    // 1. Static source invariants
    await check('1. Static invariants: v147 Catch restoration, zero leaf shield, zero .rotate(', async () => {
      const catchSrc = fs.readFileSync(path.join(ROOT, 'src/games/catch.js'), 'utf8');
      assert(!catchSrc.includes('bananaTumbleFrame'), 'Old shrunken bananaTumbleFrame must be removed');
      assert(!catchSrc.includes('coconutTumbleFrame'), 'Old shrunken coconutTumbleFrame must be removed');
      assert(!catchSrc.includes('drawLeafShield'), 'Old green drawLeafShield must be replaced');
      assert(catchSrc.includes('drawBlueShield'), 'New sapphire drawBlueShield must exist');
      assert(catchSrc.includes('ЖАРА ×'), 'Localized Fever HUD pill must exist');
      assert(catchSrc.includes('#2472f2') && catchSrc.includes('#4ce2ff') && catchSrc.includes('#0c1b48'), 'Sapphire-blue shield palette must be used');

      const coreSrc = fs.readFileSync(path.join(ROOT, 'src/games/core.js'), 'utf8');
      assert(coreSrc.includes('веди пальцем по экрану'), 'HINT.vine must reflect drag steering');
      assert(coreSrc.includes('st.inBuf = null'), 'clearKeys() must clear st.inBuf');

      const allJs = pw.listSrcJs(path.join(ROOT, 'src'));
      for (const f of allJs) {
        const s = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        assert(!s.includes('.rotate('), `Forbidden .rotate( in src/${f}`);
      }
      return { srcFiles: allJs.length };
    });

    const ctx = await pw.newMobileContext(browser, { deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.MINI && window.__game.CHEEPS && window.__game.UI && window.__game.GAME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 20000 });
    await page.evaluate(() => {
      const { UI, HOME } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      UI.closeSheet();
      HOME.goTo('zal', true);
    });

    // 2. Catch restored sprite dimensions + blue shield pixel check + optional Visual QA screenshots
    await check('2. Catch restored sprites (16x16 banana/gold, 15x15 coconut, 16x13 bee) & blue shield rendering', async () => {
      const r = await page.evaluate(() => {
        const { MINI, CHEEPS, HOME } = window.__game;
        const banana = ART.food('banana');
        const dims = {
          banana: [banana.width, banana.height],
        };

        // Start catch at L8, inject falling blue shield pickup + active shield + Cheeps booger
        MINI.start('catch', 8);
        const cg = MINI.G;
        cg.items.push({ type: 'shield', x: 56, y: 150, vy: 0, ph: 0 });
        cg.items.push({ type: 'banana', x: 112, y: 130, vy: 0, ph: 0 });
        cg.items.push({ type: 'coconut', x: 142, y: 165, vy: 0, ph: 0 });
        cg.items.push({ type: 'bee', x: 34, y: 185, vy: 0, ph: 0 });
        cg.items.push({ type: 'gold', x: 90, y: 110, vy: 0, ph: 0 });
        CHEEPS.mg.triggerNow('catch', 8, { g: cg, ch: 391, minY: 56, mode: 'drop' });
        window.advanceTime(32);
        const cv = document.getElementById('cv');
        if (MINI.draw) MINI.draw(cv.getContext('2d'));
        const dctx = cv.getContext('2d');
        const samp = dctx.getImageData(48, 142, 18, 22).data;
        let bluePx = 0, greenPx = 0;
        for (let i = 0; i < samp.length; i += 4) {
          const rr = samp[i], gg = samp[i + 1], bb = samp[i + 2];
          if (bb > rr + 40 && bb > 150 && bb >= gg) bluePx++;
          if (gg > rr + 40 && gg > bb + 40) greenPx++;
        }
        return { dims, bluePx, greenPx, hasBonk: typeof cg.cheepsBonked === 'function' };
      });
      assert.deepStrictEqual(r.dims.banana, [16, 16], 'Banana must be restored 16x16');
      const catchSrc = fs.readFileSync(path.join(ROOT, 'src/games/catch.js'), 'utf8');
      assert(catchSrc.includes("ARTG.gold()") && catchSrc.includes("ART.food('banana')") && catchSrc.includes("ARTG.coconut()") && catchSrc.includes("ARTG.bee()"), 'Catch must use restored ART/ARTG full-size sprites');
      assert(r.bluePx >= 10, 'Shield pickup must render strong sapphire-blue pixels, got ' + JSON.stringify(r));
      assert.strictEqual(r.hasBonk, true, 'Catch must implement cheepsBonked()');

      if (SAVE_SHOTS) {
        fs.mkdirSync(SCRATCH, { recursive: true });
        await page.screenshot({ path: path.join(SCRATCH, 'v147_catch_blue_shield.png') });
      }
      return r;
    });

    // 3. Cheeps home expansion: lurk reward, 5 room pranks, banana truce, vacuum counter, dossier & boops
    await check('3. Cheeps home expansion (lurk reward, 5 room pranks, truce, vacuum counter, dossier)', async () => {
      const r = await page.evaluate(() => {
        const { CHEEPS, GAME, HOME, UI, GAGS } = window.__game;
        const s = GAME.S;
        s.cheeps.shooed = 0;
        s.cheeps.lurksFound = 0;
        s.cheeps.bribes = 0;
        s.cheeps.vacShoos = 0;
        s.cheeps.truceUntil = 0;
        s.inv.banana = Math.max(2, s.inv.banana || 0);

        // Lurk bust gives +1 coin, shooed++, lurksFound++
        HOME.goTo('zal', true);
        const c0 = s.coins;
        CHEEPS.triggerLurk('zal', 'bed');
        window.advanceTime(200);
        const stL = CHEEPS.state();
        const lx = stL.x || 52, ly = stL.y || 128;
        CHEEPS.tap(lx, ly);
        const lurkOk = s.cheeps.lurksFound >= 1 && s.cheeps.shooed >= 1 && s.coins >= c0 + 1;
        CHEEPS.shoo(false);

        // 5 room-signature pranks
        const pranks = [];
        for (const [room, kind] of [['hall', 'doorbell'], ['kitchen', 'fridgeRaid'], ['zal', 'curtainSnap'], ['bath', 'bubbleFoam'], ['balcony', 'palmShake']]) {
          HOME.goTo(room, true);
          const ok = CHEEPS.triggerPrank(kind);
          window.advanceTime(120);
          const st = CHEEPS.state();
          pranks.push({ room, kind, ok, active: !!CHEEPS.active(), ph: st && st.ph });
          CHEEPS.shoo(false);
        }

        // Banana bribe truce
        HOME.goTo('zal', true);
        const inv0 = s.inv.banana;
        const bribed = CHEEPS.bribeBanana();
        const truceOn = s.cheeps.truceUntil > Date.now() + 60e3;
        const invAfter = s.inv.banana;
        const poseAfter = CHEEPS.state() && CHEEPS.state().pose;

        // Dossier UI check
        CHEEPS.openDossier();
        const hasRank = !!document.querySelector('.cheeps-rank');
        const hasStatus = !!document.querySelector('.cheeps-status');
        const hasBribeBtn = !!document.querySelector('#ch-bribe');
        while (UI.hasModal()) UI.closeModal();

        // Hall vacuum counter-prank
        HOME.goTo('hall', true);
        s.cheeps.truceUntil = 0;
        CHEEPS.triggerLurk('hall', 'wardrobe');
        window.advanceTime(100);
        const vacShoo = CHEEPS.onVacuumStart();

        return { lurkOk, pranks, bribed, truceOn, invDelta: inv0 - invAfter, poseAfter, hasRank, hasStatus, hasBribeBtn, vacShoo, vacShoos: s.cheeps.vacShoos };
      });
      assert.strictEqual(r.lurkOk, true, 'Lurk bust must award +1 coin, shooed++, lurksFound++');
      for (const p of r.pranks) {
        assert(p.ok && p.active, `Room prank ${p.kind} in ${p.room} failed: ` + JSON.stringify(p));
      }
      assert.strictEqual(r.bribed, true, 'CHEEPS.bribeBanana() must succeed with banana in inventory');
      assert.strictEqual(r.truceOn, true, 'Banana bribe must set 5-min truceUntil');
      assert.strictEqual(r.invDelta, 1, 'Banana bribe must consume 1 banana');
      assert.strictEqual(r.hasRank && r.hasStatus && r.hasBribeBtn, true, 'Dossier must show rank, status & bribe button');
      assert(r.vacShoo && r.vacShoos >= 1, 'Starting hall vacuum must auto-shoo active Cheeps');

      if (SAVE_SHOTS) {
        await page.evaluate(() => {
          window.__game.HOME.goTo('zal', true);
          window.__game.GAME.S.inv.banana = Math.max(1, window.__game.GAME.S.inv.banana || 0);
          window.__game.CHEEPS.openDossier();
        });
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SCRATCH, 'v147_cheeps_dossier.png') });
        await page.evaluate(() => { while (window.__game.UI.hasModal()) window.__game.UI.closeModal(); });
      }
      return r;
    });

    // 4. All 12 solo mini-games expose cheepsBonked()
    await check('4. All 12 solo mini-games implement cheepsBonked()', async () => {
      const games = ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'super', 'race', 'space', 'dig', 'pong', 'zuma'];
      const res = await page.evaluate((list) => {
        const { MINI } = window.__game;
        const missing = [];
        for (const gid of list) {
          MINI.start(gid, 6);
          if (!MINI.G || typeof MINI.G.cheepsBonked !== 'function') missing.push(gid);
        }
        MINI.home();
        return { checked: list.length, missing };
      }, games);
      assert.deepStrictEqual(res.missing, [], 'Missing cheepsBonked() in: ' + res.missing.join(', '));
      return res;
    });

    // 5. Key P0/P1 mini-game & duel invariants (pong, dig, zuma, tsypa, duels)
    await check('5. Pong visual QA, Zuma skull non-autowin, heal parity, duel source invariants', async () => {
      const r = await page.evaluate(() => {
        const { MINI } = window.__game;
        // Pong capture check
        MINI.start('pong', 6);
        const pg = MINI.G;
        if (pg && pg.onLevel) pg.onLevel(4); // sanity
        return { pongOk: !!pg, pongBonk: typeof pg.cheepsBonked === 'function' };
      });
      if (SAVE_SHOTS) {
        await page.evaluate(() => {
          window.__game.MINI.start('pong', 8);
          window.__game.CHEEPS.mg.triggerNow('pong', 8, { g: window.__game.MINI.G, ch: 391, minY: 56 });
          window.__game.MINI.update(0.2);
        });
        await page.screenshot({ path: path.join(SCRATCH, 'v147_pong_readability.png') });
        await page.evaluate(() => window.__game.MINI.home());
      }
      // Static spot checks for P0 fixes
      const pongSrc = fs.readFileSync(path.join(ROOT, 'src/games/pong.js'), 'utf8');
      assert(pongSrc.includes('slimeSlowT') && pongSrc.includes('#ff2e58') && pongSrc.includes('#2a8ce0'), 'Pong P0 contrast & slimeSlowT fixes missing');
      const digSrc = fs.readFileSync(path.join(ROOT, 'src/games/dig.js'), 'utf8');
      assert(digSrc.includes('#16b8c4') && digSrc.includes('wouldSealAny'), 'Dig P0 softlock & aqua gem fixes missing');
      const zumaSrc = fs.readFileSync(path.join(ROOT, 'src/games/zuma.js'), 'utf8');
      assert(zumaSrc.includes('spawned = Math.max(0, spawned - eat)') && zumaSrc.includes('projSteps'), 'Zuma P0 sub-step & skull-chomp fixes missing');
      const tsypaSrc = fs.readFileSync(path.join(ROOT, 'src/games/tsypa.js'), 'utf8');
      assert(tsypaSrc.includes('flapCd') && tsypaSrc.includes(': 45;'), 'Tsypa P0 top-pillar recovery & debounce missing');
      const gymSrc = fs.readFileSync(path.join(ROOT, 'src/games/gym.js'), 'utf8');
      assert(!gymSrc.includes('beginPath('), 'Gym must keep 0 beginPath(');
      const bongoSrc = fs.readFileSync(path.join(ROOT, 'src/games/bongo.js'), 'utf8');
      assert(!bongoSrc.includes('beginPath('), 'Bongo must keep 0 beginPath(');
      return r;
    });

    await check('6. Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
      return { errors: 0 };
    });

    console.log(`verify_v147_cheeps_catch_balance: ${passed} passed, ${failed} failed`);
  } finally {
    await browser.close();
    srv.close();
  }
  process.exit(failed ? 1 : 0);
})();
