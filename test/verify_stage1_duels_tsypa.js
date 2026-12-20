'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_stage1_qa';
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
  console.log('=== STAGE 1 VERIFICATION: LEGACY DUELS REMOVED & BALLOON -> TSYPA ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (!t.includes('favicon')) errors.push('console: ' + t);
    }
  });

  await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.MINI && window.__game.GAME);
  await page.waitForTimeout(300);

  await check('1. Legacy duels removed; 4 unique duels (d_pusya, d_monty, d_mosq, d_keys) present', async () => {
    const res = await page.evaluate(() => {
      const { DATA, MINI } = window.__game;
      return {
        duels: DATA.DUELS.map((d) => ({ id: d.id, fid: d.fid })),
        pusyaDuel: DATA.FRIENDS.pusya.duel || null,
        montyDuel: DATA.FRIENDS.monty.duel || null,
        mosqDuel: DATA.FRIENDS.mosq.duel || null,
        zhukDuel: DATA.FRIENDS.zhuk.duel || null,
        hasDuelParams: typeof MINI.duelParams !== 'undefined',
        hasDuelistAch: DATA.ACH.some((a) => a.id === 'duelist'),
      };
    });
    const ids = res.duels.map((d) => d.id);
    assert(!ids.includes('d_catch') && !ids.includes('d_bongo') && !ids.includes('d_gym'), 'Legacy duels must remain removed');
    assert.deepStrictEqual(res.duels, [
      { id: 'd_pusya', fid: 'pusya' },
      { id: 'd_monty', fid: 'monty' },
      { id: 'd_mosq', fid: 'mosq' },
      { id: 'd_keys', fid: 'zhuk' },
    ], 'All 4 unique duels must be registered in DATA.DUELS');
    assert.strictEqual(res.pusyaDuel, 'd_pusya', 'pusya.duel must be d_pusya');
    assert.strictEqual(res.montyDuel, 'd_monty', 'monty.duel must be d_monty');
    assert.strictEqual(res.mosqDuel, 'd_mosq', 'mosq.duel must be d_mosq');
    assert.strictEqual(res.zhukDuel, 'd_keys', 'zhuk.duel must stay d_keys');
    assert.strictEqual(res.hasDuelParams, false, 'MINI.duelParams must be removed');
    assert.strictEqual(res.hasDuelistAch, true, 'duelist achievement chain must stay intact');
    return res;
  });

  await check('2. Friend cards render #fr-duel for all 4 friends (pusya, monty, mosq, zhuk)', async () => {
    const out = {};
    for (const fid of ['pusya', 'monty', 'mosq', 'zhuk']) {
      const hasBtn = await page.evaluate((id) => {
        const { FRIENDS, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        FRIENDS.card(id);
        return !!document.querySelector('#fr-duel');
      }, fid);
      out[fid] = hasBtn;
      if (SAVE_SHOTS && (fid === 'pusya' || fid === 'zhuk')) {
        await page.waitForTimeout(80);
        await page.screenshot({ path: path.join(QA_DIR, `card_${fid}.png`) });
      }
      await page.evaluate(() => { while (window.__game.UI.hasModal()) window.__game.UI.closeModal(); });
    }
    assert.strictEqual(out.pusya, true, 'pusya card must render #fr-duel');
    assert.strictEqual(out.monty, true, 'monty card must render #fr-duel');
    assert.strictEqual(out.mosq, true, 'mosq card must render #fr-duel');
    assert.strictEqual(out.zhuk, true, 'zhuk card must render #fr-duel');

    const launched = await page.evaluate(() => {
      const { MINI, GAME, APP, UI } = window.__game;
      GAME.S.st.energy = 100;
      while (UI.hasModal()) UI.closeModal();
      MINI.start('d_keys', 1);
      for (let i = 0; i < 6; i++) MINI.update(1 / 60);
      MINI.render(document.getElementById('cv').getContext('2d'));
      return { scene: APP.scene, gid: MINI.st && MINI.st.gid, active: MINI.active };
    });
    if (SAVE_SHOTS) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'd_keys.png') });
    }
    await page.evaluate(() => window.__game.MINI.home());
    assert.strictEqual(launched.scene, 'game');
    assert.strictEqual(launched.gid, 'd_keys');
    assert.strictEqual(launched.active, true);
    return { out, launched };
  });

  await check('3. tsypa replaces balloon in DATA.GAMES, AUDIO.TRACKS, TOUR.POOL, DATA.ACH and launches with 3 hearts', async () => {
    const res = await page.evaluate(() => {
      const { DATA, AUDIO, TOUR, MINI, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      UI.closeSheet();
      GAME.S.st.energy = 100;
      const hasTsypaGame = DATA.GAMES.some((g) => g.id === 'tsypa');
      const hasBalloonGame = DATA.GAMES.some((g) => g.id === 'balloon');
      const hasTsypaTrack = !!AUDIO.TRACKS.tsypa;
      const hasBalloonTrack = !!AUDIO.TRACKS.balloon;
      const hasTsypaTour = TOUR.POOL.includes('tsypa');
      const hasBalloonTour = TOUR.POOL.includes('balloon');
      const achTsypa = DATA.ACH.find((a) => a.id === 'g_tsypa');
      const hasBalloonAch = DATA.ACH.some((a) => a.id === 'g_balloon');
      const achReadsTsypa = !!(achTsypa && achTsypa.val({ best: { tsypa: 10, balloon: 0 } }) === 10);

      MINI.start('tsypa', 1);
      if (MINI.G && MINI.G.demo) MINI.G.demo();
      for (let i = 0; i < 8; i++) MINI.update(1 / 60);
      MINI.render(document.getElementById('cv').getContext('2d'));
      const state = {
        gid: MINI.st && MINI.st.gid,
        hearts: MINI.st && MINI.st.hearts,
        maxH: MINI.st && MINI.st.maxH,
        trackId: AUDIO.trackId,
      };
      return { hasTsypaGame, hasBalloonGame, hasTsypaTrack, hasBalloonTrack, hasTsypaTour, hasBalloonTour, achReadsTsypa, hasBalloonAch, state };
    });
    if (SAVE_SHOTS) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(QA_DIR, 'tsypa.png') });
    }
    await page.evaluate(() => window.__game.MINI.home());
    assert.strictEqual(res.hasTsypaGame, true);
    assert.strictEqual(res.hasBalloonGame, false);
    assert.strictEqual(res.hasTsypaTrack, true);
    assert.strictEqual(res.hasBalloonTrack, false);
    assert.strictEqual(res.hasTsypaTour, true);
    assert.strictEqual(res.hasBalloonTour, false);
    assert.strictEqual(res.achReadsTsypa, true);
    assert.strictEqual(res.hasBalloonAch, false);
    assert.strictEqual(res.state.gid, 'tsypa');
    assert.strictEqual(res.state.hearts, 3);
    assert.strictEqual(res.state.maxH, 3);
    assert.strictEqual(res.state.trackId, 'tsypa');
    return res;
  });

  await check('4. Save migration moves balloon -> tsypa (best, ach, tour) with Math.max merge & preserves friends w/l', async () => {
    const res = await page.evaluate(() => {
      const { GAME, TOUR } = window.__game;
      const snap = GAME.exportCode();
      const curWk = (TOUR.cur() && TOUR.cur().wk) || '2026-12-14';

      const base = { coins: 100, kg: 5.0, st: { food: 80, fun: 80, energy: 80, clean: 80 } };
      // Case A: legacy balloon-only save
      const okA = GAME.importCode(JSON.stringify(Object.assign({}, base, {
        v: 9,
        name: 'Абибян',
        phone: true,
        tut: 99,
        best: { balloon: 14 },
        ach: { g_balloon: 1700000000000 },
        tour: { wk: curWk, gid: 'balloon', ref: 14, fin: { pusya: 10 }, me: 3, wins: 0, res: { wk: '2026-12-07', gid: 'balloon', place: 1, prize: 100, score: 12, rows: [] } },
        friends: { pusya: { w: 4, l: 2 }, monty: { w: 3, l: 1 }, mosq: { w: 2, l: 5 }, zhuk: { w: 1, l: 0 } },
      })));
      const a = {
        ok: okA,
        tsypa: GAME.S.best.tsypa,
        hasBalloon: Object.prototype.hasOwnProperty.call(GAME.S.best, 'balloon'),
        achTsypa: GAME.S.ach.g_tsypa,
        hasAchBalloon: Object.prototype.hasOwnProperty.call(GAME.S.ach, 'g_balloon'),
        tourGid: GAME.S.tour && GAME.S.tour.gid,
        resGid: GAME.S.tour && GAME.S.tour.res && GAME.S.tour.res.gid,
        wl: {
          pusya: [GAME.S.friends.pusya.w, GAME.S.friends.pusya.l],
          monty: [GAME.S.friends.monty.w, GAME.S.friends.monty.l],
          mosq: [GAME.S.friends.mosq.w, GAME.S.friends.mosq.l],
          zhuk: [GAME.S.friends.zhuk.w, GAME.S.friends.zhuk.l],
        },
      };

      // Case B: merge Math.max where balloon > tsypa
      const okB = GAME.importCode(JSON.stringify(Object.assign({}, base, { v: 9, best: { balloon: 18, tsypa: 11 } })));
      const b = { ok: okB, tsypa: GAME.S.best.tsypa, hasBalloon: Object.prototype.hasOwnProperty.call(GAME.S.best, 'balloon') };

      // Case C: merge Math.max where tsypa > balloon
      const okC = GAME.importCode(JSON.stringify(Object.assign({}, base, { v: 9, best: { balloon: 7, tsypa: 15 } })));
      const c = { ok: okC, tsypa: GAME.S.best.tsypa, hasBalloon: Object.prototype.hasOwnProperty.call(GAME.S.best, 'balloon') };

      GAME.importCode(snap);
      return { a, b, c };
    });
    assert.strictEqual(res.a.ok, true);
    assert.strictEqual(res.a.tsypa, 14);
    assert.strictEqual(res.a.hasBalloon, false);
    assert.strictEqual(res.a.achTsypa, 1700000000000);
    assert.strictEqual(res.a.hasAchBalloon, false);
    assert.strictEqual(res.a.tourGid, 'tsypa');
    assert.strictEqual(res.a.resGid, 'tsypa');
    assert.deepStrictEqual(res.a.wl, { pusya: [4, 2], monty: [3, 1], mosq: [2, 5], zhuk: [1, 0] });
    assert.strictEqual(res.b.ok, true);
    assert.strictEqual(res.b.tsypa, 18);
    assert.strictEqual(res.b.hasBalloon, false);
    assert.strictEqual(res.c.ok, true);
    assert.strictEqual(res.c.tsypa, 15);
    assert.strictEqual(res.c.hasBalloon, false);
    assert.deepStrictEqual(errors, [], 'Zero console/page errors expected');
    return res;
  });

  await browser.close();
  srv.close();
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed, ${errors.length} errors`);
  if (failed || errors.length) process.exit(1);
})();
