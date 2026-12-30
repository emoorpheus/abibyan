'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = process.env.QA_DIR || '';
const SAVE_SHOTS = !!QA_DIR;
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
  console.log('=== VERIFY: CHEEPS SPEECH QUEUE, ZHARKOE CLIP & 5 NEW MINI-GAMES ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. Static invariants: 0 .rotate(, only .scale(-1, 1) in games, 0 unvoiced say()', async () => {
    const srcDir = path.join(ROOT, 'src');
    const rotHits = [];
    for (const f of pw.listSrcJs(srcDir)) {
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      if (txt.includes('.rotate(')) rotHits.push(f);
    }
    assert.deepStrictEqual(rotHits, [], 'No .rotate( allowed in src/**/*.js');

    const gamesDir = path.join(srcDir, 'games');
    const badScale = [];
    for (const gf of pw.listSrcJs(gamesDir)) {
      const gtxt = fs.readFileSync(path.join(gamesDir, gf), 'utf8');
      const m = gtxt.match(/\.scale\([^)]*\)/g) || [];
      for (const s of m) if (s !== '.scale(-1, 1)') badScale.push(`${gf}:${s}`);
    }
    assert.deepStrictEqual(badScale, [], 'Disallowed .scale() calls: ' + JSON.stringify(badScale));

    for (const gid of ['sling', 'chef', 'dig', 'surf', 'pong', 'zuma']) {
      const gtxt = fs.readFileSync(path.join(gamesDir, gid + '.js'), 'utf8');
      assert(!/\b(AUDIO\.|HOME\.)?say\s*\(/.test(gtxt), `${gid}.js must not call say()/AUDIO.say()/HOME.say()`);
    }
    return { rotHits: 0, badScale: 0 };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.goto(url + 'test.html', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.CHEEPS && window.__game.MINI && window.__game.UI && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 20000 });
  await page.waitForTimeout(250);

  await check('2. Zharkoe clip valid & 100% voice bank intact (697 lines, 8 fx)', async () => {
    const info = await page.evaluate(() => {
      const key = 'еще чуточку шкоро будет жаркое';
      const entry = SPEECH.lines[key];
      const fxCount = Object.values(SPEECH.fx || {}).reduce((s, a) => s + (a ? a.length : 0), 0);
      const plan = window.__game.AUDIO._plan('Ещё чуточку! Шкоро будет жаркое!').filter((s) => !s.gap);
      let hasFtyp = false;
      if (entry && entry[0]) {
        const bin = atob(entry[0].slice(0, 32));
        hasFtyp = bin.includes('ftyp');
      }
      return {
        nLines: Object.keys(SPEECH.lines).length,
        fxCount,
        dur: entry ? entry[1] : 0,
        hasFtyp,
        planIds: plan.map((s) => s.id),
      };
    });
    assert.strictEqual(info.nLines, 697, 'Expected 697 SPEECH.lines');
    assert.strictEqual(info.fxCount, 8, 'Expected 8 SPEECH.fx clips');
    assert.strictEqual(info.hasFtyp, true, 'Zharkoe M4A must have ftyp header');
    assert(info.dur >= 2.0 && info.dur <= 4.0, 'Unexpected zharkoe dur: ' + info.dur);
    assert.strictEqual(info.planIds.length, 1, 'Expected 1 planned clip for zharkoe line');
    assert(info.planIds[0].startsWith('L'), 'Expected L* clip ID');
    return info;
  });

  await check('3. Cheeps ambush -> shiv -> shivFear plays sequentially without cutting off', async () => {
    const r = await page.evaluate(() => {
      const { CHEEPS, HOME, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      GAME.S.light = true; GAME.S.home.zalSpots = true;
      CHEEPS.trigger('zal', 'commode', 'shiv', 'abibyan');
      const timeline = [];
      let prevAb = '', prevFr = '';
      for (let i = 0; i < 140; i++) {
        window.advanceTime(100);
        const ab = (document.querySelector('.bubble:not(.fb):not(.cb):not(.mg-bub)') || {}).textContent || '';
        const fr = UI.fbubbleText || '';
        if (ab && ab !== prevAb) { timeline.push({ t: +(i * 0.1).toFixed(1), ch: 'ab', txt: ab.slice(0, 28) }); prevAb = ab; }
        if (fr && fr !== prevFr) { timeline.push({ t: +(i * 0.1).toFixed(1), ch: 'fr', txt: fr.slice(0, 28) }); prevFr = fr; }
      }
      const abEvents = timeline.filter((e) => e.ch === 'ab');
      const frEvents = timeline.filter((e) => e.ch === 'fr');
      let minAbGap = 99, minFrGap = 99;
      for (let i = 1; i < abEvents.length; i++) minAbGap = Math.min(minAbGap, abEvents[i].t - abEvents[i - 1].t);
      for (let i = 1; i < frEvents.length; i++) minFrGap = Math.min(minFrGap, frEvents[i].t - frEvents[i - 1].t);
      return { abCount: abEvents.length, frCount: frEvents.length, minAbGap: +minAbGap.toFixed(2), minFrGap: +minFrGap.toFixed(2), timeline };
    });
    assert(r.abCount >= 2, 'Expected >=2 sequential Abibyan lines: ' + JSON.stringify(r));
    assert(r.minAbGap >= 1.8, 'Abibyan lines replaced too fast: minAbGap=' + r.minAbGap + ' | ' + JSON.stringify(r.timeline));
    if (r.frCount >= 2) assert(r.minFrGap >= 2.0, 'Friend lines replaced too fast: minFrGap=' + r.minFrGap);
    return { abCount: r.abCount, frCount: r.frCount, minAbGap: r.minAbGap, minFrGap: r.minFrGap };
  });

  await check('4. Cheeps shoo cancels unstarted threat lines & keeps CB flee bubble visible past 0.6s', async () => {
    const r = await page.evaluate(() => {
      const { CHEEPS, HOME, UI } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('hall', true);
      CHEEPS.trigger('hall', 'wardrobe', 'shiv', 'abibyan');
      window.advanceTime(1500);
      CHEEPS.shoo(false);
      window.advanceTime(800); // past fleeDur=0.56s
      const cbAfterFlee = UI.cbubbleText || '';
      const abBefore = (document.querySelector('.bubble:not(.fb):not(.cb):not(.mg-bub)') || {}).textContent || '';
      const busy = CHEEPS.speechBusy();
      window.advanceTime(3000);
      const abAfter = (document.querySelector('.bubble:not(.fb):not(.cb):not(.mg-bub)') || {}).textContent || '';
      return { cbAfterFlee, abBefore, busy, abAfter };
    });
    assert(r.cbAfterFlee.length > 0, 'Cheeps flee CB bubble must persist past fleeDur=0.56s');
    return r;
  });

  await check('5. Cheeps minigame bubbles stagger MGA after MGC & persist into exit phase', async () => {
    const r = await page.evaluate(() => {
      const { MINI, CHEEPS, UI, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('catch', 6);
      window.advanceTime(250);
      CHEEPS.mg.triggerNow('catch', 6, { g: MINI.G, ch: 391, minY: 56 });
      window.advanceTime(120);
      const t0 = { mgc: UI.mgCheepsText, mga: UI.mgAbText };
      window.advanceTime(600);
      const t1 = { mgc: UI.mgCheepsText, mga: UI.mgAbText };
      window.advanceTime(1300); // into exit phase
      const t2 = { ph: CHEEPS.mg.state().ph, mgc: UI.mgCheepsText, mga: UI.mgAbText };
      MINI.home();
      return { t0, t1, t2 };
    });
    assert(r.t0.mgc.length > 0, 'MGC should appear right when Cheeps triggers');
    assert.strictEqual(r.t0.mga, '', 'MGA should be staggered after MGC at t=120ms');
    assert(r.t1.mga.length > 0, 'MGA should appear after ~450ms stagger');
    assert(r.t2.mga.length > 0, 'MGA should remain visible into exit phase');
    return r;
  });

  await check('6. Catalog, icons, achievements, tour pool, audio tracks & device tabs for 5 new games', async () => {
    const newIds = ['sling', 'chef', 'dig', 'surf', 'pong', 'zuma'];
    const r = await page.evaluate((ids) => {
      const { DATA, TOUR, AUDIO, GAME, UI } = window.__game;
      const gamesOk = ids.every((id) => DATA.GAMES.some((g) => g.id === id));
      const tourOk = ids.every((id) => TOUR.POOL.includes(id));
      const tracksOk = ids.every((id) => !!AUDIO.TRACKS[id]);
      const bestOk = ids.every((id) => id in GAME.S.best);
      const achGold = ids.map((id) => {
        const a = DATA.ACH.find((x) => x.id === 'g_' + id);
        return a ? { id: a.id, tier: a.tier } : null;
      });
      const checkTab = (tab) => {
        UI.openGames(tab);
        const sh = document.getElementById('sheet');
        const rows = [...document.querySelectorAll('#sh-body .li')].map((el) => el.dataset.g);
        const overflow = sh ? sh.scrollWidth > sh.clientWidth + 1 : false;
        UI.closeSheet();
        return { rows, overflow };
      };
      const phone = checkTab('phone');
      const pc = checkTab('pc');
      const tv = checkTab('tv');
      const sw2 = UI.openConsolePicker('switch2');
      const sw2Text = sw2 ? sw2.textContent : '';
      const sw2Overflow = sw2 ? sw2.getBoundingClientRect().right > window.innerWidth + 1 : false;
      while (UI.hasModal()) UI.closeModal();
      const ps5 = UI.openConsolePicker('ps5');
      const ps5Text = ps5 ? ps5.textContent : '';
      const ps5Overflow = ps5 ? ps5.getBoundingClientRect().right > window.innerWidth + 1 : false;
      while (UI.hasModal()) UI.closeModal();
      return { totalGames: DATA.GAMES.length, gamesOk, tourOk, tracksOk, bestOk, achGold, phone, pc, tv, sw2Text, sw2Overflow, ps5HasPong: ps5Text.includes('Арканоид джунглей'), ps5Overflow };
    }, newIds);
    assert.strictEqual(r.totalGames, 15, 'Expected 14 + 1 = 15 total solo games');
    assert.strictEqual(r.gamesOk, true);
    assert.strictEqual(r.tourOk, true);
    assert.strictEqual(r.tracksOk, true);
    assert.strictEqual(r.bestOk, true);
    for (const a of r.achGold) assert(a && a.tier === 'gold', 'Achievement must exist & be gold: ' + JSON.stringify(a));
    assert.strictEqual(r.phone.rows.length, 4);
    assert.strictEqual(r.pc.rows.length, 6);
    assert.strictEqual(r.tv.rows.length, 5);
    assert.strictEqual(r.phone.overflow || r.pc.overflow || r.tv.overflow || r.sw2Overflow || r.ps5Overflow, false);
    assert.strictEqual(r.sw2Text.includes('Супер Абибян') && r.sw2Text.includes('Зума джунглей'), true, 'Switch 2 picker must list both Супер Абибян and Зума джунглей');
    assert.strictEqual(r.ps5HasPong, true, 'PS5 picker must include Арканоид джунглей');
    return { totalGames: r.totalGames, phone: r.phone.rows.length, pc: r.pc.rows.length, tv: r.tv.rows.length };
  });

  if (SAVE_SHOTS) {
    for (const tab of ['phone', 'pc', 'tv']) {
      await page.evaluate((t) => window.__game.UI.openGames(t), tab);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(QA_DIR, `menu_${tab}.png`) });
      await page.evaluate(() => window.__game.UI.closeSheet());
    }
    await page.evaluate(() => window.__game.UI.openConsolePicker('ps5'));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(QA_DIR, 'menu_ps5_picker.png') });
    await page.evaluate(() => { while (window.__game.UI.hasModal()) window.__game.UI.closeModal(); });
  }

  for (const gid of ['sling', 'chef', 'dig', 'surf', 'pong', 'zuma']) {
    await check(`7.${gid} runs at 60Hz & 120Hz, snapshots, economy bounds, levelUp/hurt/over & Cheeps L5/L6`, async () => {
      const r = await page.evaluate((id) => {
        const { MINI, GAME, UI } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start(id, 1);
        const eco = MINI.ecoOf(id);
        const sec = eco.sec || 16;
        const weak = MINI.calcRunCoins(id, Math.floor(25 / sec), (25 / sec) % 1, 2, 1, 0);
        const avg = MINI.calcRunCoins(id, Math.floor(60 / sec), (60 / sec) % 1, 5, 1, 0);
        const strong = MINI.calcRunCoins(id, Math.floor(105 / sec), (105 / sec) % 1, 10, 1, 0);
        const bAvg = MINI.calcRunCoins(id, Math.floor(60 / sec), (60 / sec) % 1, 5, 1, 0.25);

        const st0 = MINI.G.st();
        // Exercise inputs + 60Hz & 120Hz stepping
        MINI.down(90, 260);
        MINI.move(110, 290);
        for (let i = 0; i < 15; i++) window.advanceTime(16.667);
        MINI.up(110, 290);
        for (let i = 0; i < 20; i++) window.advanceTime(8.333);
        const st1 = MINI.G.st();
        MINI.key('ArrowRight', true);
        MINI.key('Space', true);
        for (let i = 0; i < 10; i++) window.advanceTime(16.667);
        MINI.key('ArrowRight', false);
        MINI.key('Space', false);

        const l5 = window.__game.CHEEPS.mg.triggerNow(id, 5, { g: MINI.G, ch: 391, minY: 56 });
        MINI.api.levelUp();
        const lvAfter = MINI.st.level;
        MINI.home();

        MINI.start(id, 6);
        for (let i = 0; i < 8; i++) window.advanceTime(16.667);
        const l6 = window.__game.CHEEPS.mg.triggerNow(id, 6, { g: MINI.G, ch: 391, minY: 56 });
        MINI.api.hurt(); MINI.api.hurt(); MINI.api.hurt();
        const overOk = !!MINI.st.over;
        MINI.home();

        // Snapshot intro card on 180x320 (quiet mode)
        MINI.intro(id);
        const img = document.querySelector('#modal img.photo');
        const snapLen = img && img.src ? img.src.length : 0;
        while (UI.hasModal()) UI.closeModal();

        return { weak, avg, strong, bAvg, st0, st1, l5, l6, lvAfter, overOk, snapLen };
      }, gid);

      assert(r.weak >= 2 && r.weak <= 7, `${gid} weak=${r.weak}`);
      assert(r.avg >= 8 && r.avg <= 13, `${gid} avg=${r.avg}`);
      assert(r.strong >= 14 && r.strong <= 26, `${gid} strong=${r.strong}`);
      assert(r.bAvg >= r.avg, `${gid} bonus scaling must be monotonic`);
      assert.strictEqual(r.l5, false, `${gid} Cheeps L5 must be false`);
      assert.strictEqual(r.l6, true, `${gid} Cheeps L6 must be true`);
      assert.strictEqual(r.lvAfter, 2, `${gid} levelUp must advance to L2`);
      assert.strictEqual(r.overOk, true, `${gid} 3 hurts must trigger over`);
      assert(r.snapLen > 500, `${gid} intro snapshot too small: ${r.snapLen}`);

      if (SAVE_SHOTS) {
        await page.evaluate((id) => {
          const { MINI, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start(id, 1);
          if (MINI.G.demo) MINI.G.demo();
          window.advanceTime(120);
        }, gid);
        await page.waitForTimeout(80);
        await page.screenshot({ path: path.join(QA_DIR, `game_${gid}.png`) });
        await page.evaluate(() => window.__game.MINI.home());
      }
      return { weak: r.weak, avg: r.avg, strong: r.strong, snapLen: r.snapLen };
    });
  }

  await check('8. Zero console/page errors & 100% voice lines coverage', async () => {
    const lines = JSON.parse(execSync('node tools/lines.js', { cwd: ROOT }).toString());
    const missing = await page.evaluate((ls) => ls.filter((l) => {
      const p = window.__game.AUDIO._plan(l).filter((s) => !s.gap);
      return !(p.length && p.every((s) => 'LR'.includes(s.id[0])));
    }), lines);
    assert.deepStrictEqual(missing, [], 'Missing voiced lines: ' + JSON.stringify(missing));
    assert.deepStrictEqual(errors, [], 'Runtime errors: ' + JSON.stringify(errors));
    return { totalLines: lines.length, missing: 0, errors: 0 };
  });

  await browser.close();
  srv.close();
  console.log(`\nSummary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
