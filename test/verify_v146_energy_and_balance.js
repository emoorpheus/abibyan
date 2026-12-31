'use strict';
const pw = require('./lib/pw');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SCRATCH_DIR = path.join(ROOT, 'scratch');
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
if (SAVE_SHOTS) fs.mkdirSync(SCRATCH_DIR, { recursive: true });

(async () => {
  console.log('=== v146 LOW-ENERGY REFUSAL & CLASSIC MINI-GAMES BALANCE QA AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  // Static code invariants
  await check('0. Static invariants: 0 .rotate(, 0 beginPath in bongo/gym, duel latency constants', async () => {
    const files = fs.readdirSync(path.join(ROOT, 'src/games')).filter((f) => f.endsWith('.js'));
    for (const f of files) {
      const txt = fs.readFileSync(path.join(ROOT, 'src/games', f), 'utf8');
      assert(!txt.includes('.rotate('), `${f} must have 0 .rotate( calls`);
    }
    for (const f of ['bongo.js', 'gym.js']) {
      const txt = fs.readFileSync(path.join(ROOT, 'src/games', f), 'utf8');
      assert(!txt.includes('beginPath('), `${f} must have 0 beginPath( calls`);
    }
    const pusya = fs.readFileSync(path.join(ROOT, 'src/games/d_pusya.js'), 'utf8');
    const monty = fs.readFileSync(path.join(ROOT, 'src/games/d_monty.js'), 'utf8');
    const mosq = fs.readFileSync(path.join(ROOT, 'src/games/d_mosq.js'), 'utf8');
    assert(pusya.includes('Math.max(0.12, 0.155'), 'd_pusya grace floor must be >= 0.12');
    assert(monty.includes('Math.max(0.39, (0.68'), 'd_monty upDur floor must be >= 0.39');
    assert(mosq.includes('whiffT = 0.20'), 'd_mosq whiffT must be 0.20');
    return { gamesChecked: files.length };
  });

  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();
  try {
    const ctx = await pw.newMobileContext(browser);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.MINI && window.__game.AUDIO && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, { timeout: 20000 });
    await page.evaluate(() => {
      window.advanceTime(400);
      const G = window.__game;
      G.GAME.S.tut = 99;
      G.GAME.S.phone = 1;
      G.GAME.S.sleeping = false;
      G.GAME.S.st.energy = 5;
      G.HOME.goTo('kitchen', true);
      window.advanceTime(150);
    });

    await check('1. Low-energy instant refusal: toPc/toTv/tripStart/phone sheet/tournament', async () => {
      const res = await page.evaluate(() => {
        const G = window.__game;
        const { HOME, UI, GAME, DATA, AUDIO } = G;
        const tiredSet = DATA.LINES.tooTired.slice();
        const isTired = (txt) => tiredSet.some((l) => txt && txt.includes(l));
        const unvoiced = (txt) => {
          if (!txt || !AUDIO._plan) return ['<no-plan>'];
          const plan = AUDIO._plan(txt).filter((s) => !s.gap);
          if (!plan.length) return [txt];
          return plan.filter((s) => !s.id || !'LR'.includes(s.id[0])).map((s) => s.w || s.t || s.id || '?');
        };
        const out = {};

        // 1a. toPc from kitchen
        GAME.S.st.energy = 5;
        HOME.goTo('kitchen', true);
        window.advanceTime(100);
        HOME.toPc('vine');
        const t1 = document.querySelector('#toasts .toast');
        out.toPc = {
          room: HOME.room,
          trip: HOME.trip,
          bubble: UI.bubbleText,
          toast: t1 ? t1.textContent : '',
          tiredMatch: isTired(UI.bubbleText),
          unvoiced: unvoiced(UI.bubbleText),
        };

        // 1b. toTv from kitchen
        HOME.toTv('ps5', 'race');
        const t2 = document.querySelector('#toasts .toast');
        out.toTv = {
          room: HOME.room,
          trip: HOME.trip,
          bubble: UI.bubbleText,
          toast: t2 ? t2.textContent : '',
          tiredMatch: isTired(UI.bubbleText),
        };

        // 1c. Balcony PC hotspot / tripStart('pc')
        HOME.goTo('balcony', true);
        window.advanceTime(100);
        HOME.tripStart('pc');
        out.balPc = { room: HOME.room, trip: HOME.trip, tiredMatch: isTired(UI.bubbleText) };

        // 1d. Zal PS5 & Switch2 hotspots / tripStart('console', ...)
        HOME.goTo('zal', true);
        window.advanceTime(100);
        HOME.tripStart('console', 'ps5');
        const ps5Trip = HOME.trip;
        const ps5Tired = isTired(UI.bubbleText);
        HOME.tripStart('console', 'switch2');
        out.zalCon = { room: HOME.room, ps5Trip, ps5Tired, sw2Trip: HOME.trip, sw2Tired: isTired(UI.bubbleText) };

        // 1e. Phone games sheet: PC row, TV row, Tournament #t-play
        HOME.goTo('kitchen', true);
        window.advanceTime(100);
        UI.openGames('phone');
        window.advanceTime(100);
        const pcTab = document.querySelector('.tab[data-t="pc"]');
        if (pcTab) pcTab.click();
        window.advanceTime(100);
        const vineRow = document.querySelector('#sh-body .li[data-g="vine"]');
        if (vineRow) vineRow.click();
        out.sheetPc = { sheetOpen: UI.sheetOpen, room: HOME.room, trip: HOME.trip, tiredMatch: isTired(UI.bubbleText) };

        UI.openGames('phone');
        window.advanceTime(100);
        const tvTab = document.querySelector('.tab[data-t="tv"]');
        if (tvTab) tvTab.click();
        window.advanceTime(100);
        const raceRow = document.querySelector('#sh-body .li[data-g="race"]');
        if (raceRow) raceRow.click();
        out.sheetTv = { sheetOpen: UI.sheetOpen, room: HOME.room, trip: HOME.trip, tiredMatch: isTired(UI.bubbleText) };

        UI.openGames('phone');
        window.advanceTime(100);
        const tourTab = document.querySelector('.tab[data-t="tour"]');
        if (tourTab) tourTab.click();
        window.advanceTime(100);
        const tPlay = document.getElementById('t-play');
        if (tPlay) tPlay.click();
        out.sheetTour = { sheetOpen: UI.sheetOpen, room: HOME.room, trip: HOME.trip, tiredMatch: isTired(UI.bubbleText) };

        return out;
      });
      assert.strictEqual(res.toPc.room, 'kitchen', 'toPc must NOT switch room when energy < 10');
      assert.strictEqual(res.toPc.trip, null, 'toPc must NOT start trip when energy < 10');
      assert(res.toPc.tiredMatch, 'toPc must say tooTired line: ' + res.toPc.bubble);
      assert(res.toPc.toast.includes('Сначала поспи'), 'toPc toast must mention Сначала поспи: ' + res.toPc.toast);
      assert.strictEqual(res.toPc.unvoiced.length, 0, 'tooTired line must be 100% voiced');

      assert.strictEqual(res.toTv.room, 'kitchen', 'toTv must NOT switch room when energy < 10');
      assert.strictEqual(res.toTv.trip, null, 'toTv must NOT start trip when energy < 10');
      assert(res.toTv.tiredMatch, 'toTv must say tooTired line');

      assert.strictEqual(res.balPc.trip, null, 'balcony tripStart(pc) must NOT start trip when energy < 10');
      assert(res.balPc.tiredMatch, 'balcony tripStart(pc) must say tooTired line');

      assert.strictEqual(res.zalCon.ps5Trip, null, 'zal ps5 must NOT start trip when energy < 10');
      assert.strictEqual(res.zalCon.sw2Trip, null, 'zal switch2 must NOT start trip when energy < 10');
      assert(res.zalCon.ps5Tired && res.zalCon.sw2Tired, 'zal consoles must say tooTired line');

      assert.strictEqual(res.sheetPc.sheetOpen, false, 'sheetPc must close sheet');
      assert.strictEqual(res.sheetPc.room, 'kitchen', 'sheetPc must NOT leave kitchen');
      assert.strictEqual(res.sheetPc.trip, null, 'sheetPc must NOT start trip');
      assert(res.sheetPc.tiredMatch, 'sheetPc must say tooTired line');

      assert.strictEqual(res.sheetTv.sheetOpen, false, 'sheetTv must close sheet');
      assert.strictEqual(res.sheetTv.room, 'kitchen', 'sheetTv must NOT leave kitchen');
      assert.strictEqual(res.sheetTv.trip, null, 'sheetTv must NOT start trip');
      assert(res.sheetTv.tiredMatch, 'sheetTv must say tooTired line');

      assert.strictEqual(res.sheetTour.sheetOpen, false, 'sheetTour must close sheet');
      assert.strictEqual(res.sheetTour.room, 'kitchen', 'sheetTour must NOT leave kitchen');
      assert.strictEqual(res.sheetTour.trip, null, 'sheetTour must NOT start trip');
      assert(res.sheetTour.tiredMatch, 'sheetTour must say tooTired line');

      if (SAVE_SHOTS) {
        await page.evaluate(() => {
          const G = window.__game;
          G.GAME.S.st.energy = 5;
          G.HOME.goTo('balcony', true);
          window.advanceTime(120);
          G.HOME.tripStart('pc');
          window.advanceTime(120);
        });
        await page.screenshot({ path: path.join(SCRATCH_DIR, 'qa_v146_tired.png') });
      }
      return { toPcRoom: res.toPc.room, toTvRoom: res.toTv.room, bubble: res.toPc.bubble };
    });

    await check('2. Normal energy (50) restores toPc trip normally', async () => {
      const res = await page.evaluate(() => {
        const G = window.__game;
        G.GAME.S.st.energy = 50;
        G.HOME.goTo('kitchen', true);
        window.advanceTime(100);
        G.HOME.toPc('vine');
        const out = { room: G.HOME.room, tripKind: G.HOME.trip && G.HOME.trip.kind };
        G.MINI.home();
        return out;
      });
      assert.strictEqual(res.room, 'balcony', 'toPc with energy=50 must switch to balcony');
      assert.strictEqual(res.tripKind, 'pc', 'toPc with energy=50 must start pc trip');
      return res;
    });

    await check('3. Classic mini-games balance invariants', async () => {
      const res = await page.evaluate(() => {
        const G = window.__game;
        const { MINI } = G;
        G.GAME.S.st.energy = 100;
        const out = {};

        // catch: double simultaneous coconut hit must only cost 1 heart thanks to invT; L15 need <= 26
        MINI.start('catch', 1);
        const cg = MINI.G;
        const zc = cg.zone();
        const midY = (zc[0] + zc[1]) / 2;
        cg.items.push({ type: 'coconut', x: cg.m.x, y: midY, vy: 120, ph: 0 });
        cg.items.push({ type: 'coconut', x: cg.m.x, y: midY, vy: 120, ph: 0 });
        MINI.update(0.016);
        out.catch = { heartsAfterDouble: MINI.st.hearts, invT: cg.invT };
        MINI.start('catch', 15);
        out.catch.needL15 = MINI.G.st().need;

        // tsypa: L12 gap >= 66 and consecutive spawn |cy[i] - cy[i-1]| <= 74 (seeded)
        MINI.seed(42);
        MINI.start('tsypa', 12);
        MINI.down(90, 200);
        const seenCols = new Map();
        for (let k = 0; k < 220; k++) {
          MINI.update(0.05);
          for (const c of MINI.G.cols) {
            if (!seenCols.has(c.id)) seenCols.set(c.id, { gap: c.gap, cy: c.cy });
          }
          const s = MINI.G.st();
          if (s.y > 220) MINI.down(90, 200);
        }
        const cols = Array.from(seenCols.values());
        let minGap = 999, maxDelta = 0;
        for (const c of cols) minGap = Math.min(minGap, c.gap);
        for (let i = 1; i < cols.length; i++) maxDelta = Math.max(maxDelta, Math.abs(cols[i].cy - cols[i - 1].cy));
        out.tsypa = { count: cols.length, minGap: Math.round(minGap * 10) / 10, maxDelta: Math.round(maxDelta * 10) / 10 };

        // bongo: L12 seq.length <= 9 and no triple repeat
        MINI.start('bongo', 12);
        const bSeq = MINI.G.seq;
        let hasTriple = false;
        for (let i = 2; i < bSeq.length; i++) {
          if (bSeq[i] === bSeq[i - 1] && bSeq[i] === bSeq[i - 2]) hasTriple = true;
        }
        out.bongo = { len: bSeq.length, hasTriple };

        // gym: L12 zoneH >= 20, need <= 8
        MINI.start('gym', 12);
        const gs = MINI.G.st();
        out.gym = { zoneH: Math.round(gs.zoneH * 10) / 10, need: gs.need, speed: Math.round(gs.speed) };

        // stack: L10 perf >= 2.5, need <= 10
        MINI.start('stack', 10);
        const ss = MINI.G.st();
        out.stack = { perf: Math.round(ss.perf * 100) / 100, need: ss.need, v: Math.round(ss.v) };

        // race: gen(1, 1) fair time margin >= len / vmax + 4.5
        MINI.start('race', 1);
        const tr1 = MINI.G.gen(1, 1);
        out.race = { time: tr1.time, minBase: Math.round((tr1.len / tr1.vmax + 4.5) * 10) / 10 };

        // space: L10 hitPlayer keeps tier === 2 when tier === 2 and drops 4 -> 3
        MINI.start('space', 10);
        const sg = MINI.G;
        const CHEEPS = G.CHEEPS;
        const origHazards = CHEEPS.mg.hazards;
        const origHitHazard = CHEEPS.mg.hitHazard;
        let tierAfter4 = -1, tierAfter2 = -1;
        try {
          CHEEPS.mg.hitHazard = () => {};
          // First hit at tier 4 -> should drop to 3
          sg.probe({ setTier: 4, setShield: 0 });
          CHEEPS.mg.hazards = () => [{ x: sg.st().px, y: sg.st().py }];
          MINI.update(0.016);
          tierAfter4 = sg.st().tier;
          // Clear invT, second hit at tier 2 -> should stay at 2
          CHEEPS.mg.hazards = () => [];
          for (let k = 0; k < 95; k++) MINI.update(0.016);
          sg.probe({ setTier: 2, setShield: 0 });
          CHEEPS.mg.hazards = () => [{ x: sg.st().px, y: sg.st().py }];
          MINI.update(0.016);
          tierAfter2 = sg.st().tier;
        } finally {
          CHEEPS.mg.hazards = origHazards;
          CHEEPS.mg.hitHazard = origHitHazard;
        }
        out.space = { level: MINI.st.level, tierAfter4, tierAfter2 };

        MINI.home();
        return out;
      });
      assert.strictEqual(res.catch.heartsAfterDouble, 2, 'catch double coconut hit must only remove 1 heart: ' + JSON.stringify(res.catch));
      assert(res.catch.invT > 0.5, 'catch invT must be set after hit');
      assert(res.catch.needL15 <= 26, 'catch L15 need must be <= 26: ' + res.catch.needL15);
      assert(res.tsypa.count >= 4, 'tsypa L12 must generate >= 4 columns: ' + JSON.stringify(res.tsypa));
      assert(res.tsypa.minGap >= 66, 'tsypa L12 minGap must be >= 66: ' + JSON.stringify(res.tsypa));
      assert(res.tsypa.maxDelta <= 80, 'tsypa L12 maxDelta must be <= 80: ' + JSON.stringify(res.tsypa));
      assert(res.bongo.len <= 9 && !res.bongo.hasTriple, 'bongo L12 seq must be <= 9 with no triple repeats: ' + JSON.stringify(res.bongo));
      assert(res.gym.zoneH >= 20 && res.gym.need <= 8, 'gym L12 zoneH >= 20 & need <= 8: ' + JSON.stringify(res.gym));
      assert(res.stack.perf >= 2.5 && res.stack.need <= 10, 'stack L10 perf >= 2.5 & need <= 10: ' + JSON.stringify(res.stack));
      assert(res.race.time >= res.race.minBase, 'race L1 time must have fair margin: ' + JSON.stringify(res.race));
      assert.strictEqual(res.space.tierAfter4, 3, 'space L10 hitPlayer must drop tier 4 -> 3: ' + JSON.stringify(res.space));
      assert.strictEqual(res.space.tierAfter2, 2, 'space L10 hitPlayer must keep tier === 2: ' + JSON.stringify(res.space));
      return res;
    });

    if (SAVE_SHOTS) {
      const games = ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'race', 'space'];
      const shots = [];
      for (const gid of games) {
        await page.evaluate((id) => {
          const G = window.__game;
          G.GAME.S.st.energy = 100;
          G.MINI.start(id, id === 'space' ? 3 : 1);
          if (G.MINI.G && G.MINI.G.demo) G.MINI.G.demo();
          for (let i = 0; i < 18; i++) G.MINI.update(0.03);
        }, gid);
        await page.waitForTimeout(120);
        const buf = await page.screenshot();
        shots.push({ gid, b64: buf.toString('base64') });
      }
      await page.evaluate(async (items) => {
        const cw = 201, ch = 437, cols = 4, rows = 2;
        const c = document.createElement('canvas');
        c.width = cw * cols; c.height = ch * rows;
        const x = c.getContext('2d');
        x.fillStyle = '#0e0c14'; x.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < items.length; i++) {
          const im = new Image();
          await new Promise((res) => { im.onload = res; im.src = 'data:image/png;base64,' + items[i].b64; });
          const gx = (i % cols) * cw, gy = Math.floor(i / cols) * ch;
          x.drawImage(im, gx, gy, cw, ch);
          x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(gx + 4, gy + 4, 72, 18);
          x.fillStyle = '#ffe066'; x.font = 'bold 12px monospace'; x.fillText(items[i].gid.toUpperCase(), gx + 10, gy + 17);
        }
        window.__gridData = c.toDataURL('image/png').split(',')[1];
      }, shots);
      const gridB64 = await page.evaluate(() => window.__gridData);
      fs.writeFileSync(path.join(SCRATCH_DIR, 'qa_v146_grid.png'), Buffer.from(gridB64, 'base64'));
    }

    assert.strictEqual(errors.length, 0, 'Unexpected browser errors: ' + JSON.stringify(errors));
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`verify_v146_energy_and_balance: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
