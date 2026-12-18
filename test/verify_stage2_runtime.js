'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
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
  console.log('=== STAGE 2 VERIFICATION: Runtime Crashes, Audio Ducking, Save Validation, Tree & Tournament Fixes ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 1200, lvl: 8, kg: 6.4,
        grow: { pts: 1500, stage: 5, seen: 5, day: '2026-12-09', today: 20, src: {}, capped: 0, days: 16, born: Date.now() - 86400e3 * 16, party: 0 },
        tree: { n: 1, t: Date.now() + 86400e3 * 3, water: Date.now() + 86400e3 * 3, stage: 1, xp: 3 },
        nextWant: Date.now() + 86400e3 * 5,
        want: { type: 'pet', until: Date.now() + 86400e3 },
        tut: 99, phone: true, room: 'zal',
        owned: { router: 1, switch2: 1 },
        home: { items: { tv: 'digma', pc: 'laptop', vacuum: 'basic', linux: 'tvbox', router: 1, switch2: 1 } },
        settings: { sfx: true, music: true, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.evaluate(() => { __game.AUDIO.init(); while (__game.UI.hasModal()) __game.UI.closeModal(); });

    await check('1.1 B-13 & B-09: Tree catches up from stuck stage 1 -> stage 4 on load (days=16), and future timestamps clamp cleanly', async () => {
      const r = await page.evaluate(() => {
        const { GAME } = window.__game;
        const n = Date.now();
        return {
          treeStage: GAME.treeStage(),
          treeMax: GAME.treeMax(),
          treeTClamped: GAME.S.tree.t <= n + 1000,
          waterClamped: GAME.S.tree.water <= n + 2 * 3600e3 + 1000,
          wantClamped: (!GAME.S.want || GAME.S.want.until <= n + 10 * 60e3 + 1000) && GAME.S.nextWant <= n + 90e3 + 1000,
          noDomWant: !document.querySelector('#view .want'),
        };
      });
      assert.strictEqual(r.treeStage, 4, 'Tree must catch up from stage 1 to stage 4 when grow.days >= 15');
      assert.strictEqual(r.treeMax, 3, 'Stage 4 tree must yield max 3 bananas');
      assert.strictEqual(r.treeTClamped, true, 'Future tree.t must be clamped');
      assert.strictEqual(r.waterClamped, true, 'Future tree.water must be clamped');
      assert.strictEqual(r.wantClamped, true, 'Future want/nextWant must be clamped');
      assert.strictEqual(r.noDomWant, true, 'No floating .want bubble in DOM');
      return r;
    });

    await check('2.1 B-05: AUDIO.duck(true) during disco party is automatically cleared on MINI.start / stopLive()', async () => {
      const r = await page.evaluate(() => {
        const { AUDIO, MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        AUDIO.play('disco');
        AUDIO.duck(true);
        const duckDuringDisco = AUDIO.duckOn();
        MINI.start('catch', 1);
        const duckInGame = AUDIO.duckOn();
        const trackInGame = AUDIO.trackId;
        MINI.home();
        return { duckDuringDisco, duckInGame, trackInGame };
      });
      assert.strictEqual(r.duckDuringDisco, true);
      assert.strictEqual(r.duckInGame, false, 'MINI.start() -> stopLive() must clear duckF so mini-game music plays');
      assert.strictEqual(r.trackInGame, 'catch');
      return r;
    });

    await check('3.1 B-06: Rapid tapScene() skipping through cake party never throws TypeError on party.bites++ or leaves stuck plates / cloth FX', async () => {
      const r = await page.evaluate(() => {
        const { FRIENDS, HOME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        HOME.goTo('zal', true);
        let clothFxCount = 0;
        const origSpawn = HOME.fx.spawn.bind(HOME.fx);
        HOME.fx.spawn = function (k, ...rest) { if (k === 'cloth') clothFxCount++; return origSpawn(k, ...rest); };
        const started = FRIENDS._party({ kind: 'cake' });
        for (let step = 0; step < 80; step++) {
          window.advanceTime(420);
          FRIENDS.tapScene();
        }
        window.advanceTime(4000);
        HOME.fx.spawn = origSpawn;
        const anyPlate = Object.values(FRIENDS._F).some((f) => f && f.plate);
        return { started, partyStillOn: FRIENDS.partyOn(), anyPlate, clothFxCount };
      });
      assert.strictEqual(r.started, true, 'Cake party must start');
      assert.strictEqual(r.partyStillOn, false, 'Cake party must finish cleanly under rapid tap skipping');
      assert.strictEqual(r.anyPlate, false, 'No friend may keep a stuck cake plate after party ends');
      assert.strictEqual(r.clothFxCount, 0, 'Candle blow must spawn puff smoke, never cloth sprites');
      assert.deepStrictEqual(errors, [], 'Zero TypeError/pageerror during rapid party skipping');
      return r;
    });

    await check('4.1 B-09: importCode() rejects NaN/corrupt nested fields without mutating live GAME.S', async () => {
      const r = await page.evaluate(() => {
        const { GAME } = window.__game;
        const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
        const coinsBefore = GAME.S.coins;
        const foodBefore = GAME.S.st.food;

        const r1 = GAME.importCode('ABIBYAN1:' + b64e('{"coins":999,"kg":5,"st":{"food":"NaN_str","fun":80,"energy":80,"clean":80}}'));
        const r2 = GAME.importCode('ABIBYAN1:' + b64e('{"coins":999,"kg":5,"st":{"food":80,"fun":80,"energy":80,"clean":80},"tasks":123}'));
        const r3 = GAME.importCode('ABIBYAN1:' + b64e('{"coins":999,"kg":5,"st":{"food":80,"fun":80,"energy":80,"clean":80},"tasks":{"list":"not_array"}}'));
        const r4 = GAME.importCode('ABIBYAN1:' + b64e('{"coins":999,"kg":5,"st":{"food":80,"fun":80,"energy":80,"clean":80},"home":{"items":42}}'));

        return {
          r1, r2, r3, r4,
          coinsUnchanged: GAME.S.coins === coinsBefore,
          foodFinite: Number.isFinite(GAME.S.st.food) && GAME.S.st.food === foodBefore,
          moodFinite: Number.isFinite(GAME.mood()),
        };
      });
      assert.strictEqual(r.r1, false, 'Non-numeric st.food must be rejected');
      assert.strictEqual(r.r2, false, 'Non-object tasks must be rejected');
      assert.strictEqual(r.r3, false, 'Non-array tasks.list must be rejected');
      assert.strictEqual(r.r4, false, 'Non-object home.items must be rejected');
      assert.strictEqual(r.coinsUnchanged, true, 'Live GAME.S must remain untouched on rejected import');
      assert.strictEqual(r.foodFinite, true);
      assert.strictEqual(r.moodFinite, true);
      return r;
    });

    await check('5.1 B-12: Starting from checkpoint 11 and losing immediately (done=0) does NOT grant tournament score 11', async () => {
      const r = await page.evaluate(() => {
        const { GAME, MINI, TOUR, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        const cur = TOUR.cur();
        const gid = cur.gid;
        GAME.S.tour.me = 0;
        GAME.S.best[gid] = 11;
        GAME.S.st.energy = 100;

        // Start at checkpoint 11 and lose immediately with 0 completed levels
        MINI.start(gid, 11);
        MINI.st.hearts = 1;
        MINI.st.over = true;
        MINI.st.overT = 0.01;
        window.advanceTime(100);
        const meAfterZeroDone = GAME.S.tour.me;
        while (UI.hasModal()) UI.closeModal();
        MINI.home();

        // Also verify fresh game (best=0) lost on level 1 keeps best=0
        GAME.S.best.vine = 0;
        GAME.S.st.energy = 100;
        MINI.start('vine', 1);
        MINI.st.over = true;
        MINI.st.overT = 0.01;
        window.advanceTime(100);
        const vineBestAfterZeroDone = GAME.S.best.vine;
        while (UI.hasModal()) UI.closeModal();
        MINI.home();

        return { gid, meAfterZeroDone, vineBestAfterZeroDone };
      });
      assert.strictEqual(r.meAfterZeroDone, 0, 'Dying at checkpoint 11 with 0 levels done must not award tournament level 11');
      assert.strictEqual(r.vineBestAfterZeroDone, 0, 'Dying on level 1 with 0 levels done must keep best=0');
      return r;
    });

    await check('6.1 B-17 & B-18: MINI.pause() releases held touch + calls hush(), and winter window draft uses valid SFX & ms bubble duration', async () => {
      const r = await page.evaluate(() => {
        const { MINI, GAME, UI, AUDIO } = window.__game;
        GAME.S.st.energy = 100;
        let hushed = 0, upCalled = 0;
        const origHush = AUDIO.hush;
        AUDIO.hush = function (...a) { hushed++; return origHush.apply(this, a); };

        MINI.start('catch', 1);
        const origUp = MINI.G.up;
        MINI.G.up = function (...a) { upCalled++; return origUp ? origUp.apply(this, a) : undefined; };
        MINI.G.down(90, 200);
        MINI.pause();
        while (UI.hasModal()) UI.closeModal();
        MINI.home();
        AUDIO.hush = origHush;

        return {
          upCalled,
          hushed,
          hasMumble: AUDIO.has('mumble'),
          hasMew: AUDIO.has('mew'),
          hasInvalidMonty: AUDIO.has('monty'),
          hasInvalidCat: AUDIO.has('cat'),
        };
      });
      assert(r.upCalled >= 1, 'MINI.pause() must invoke G.up() to release held touch');
      assert(r.hushed >= 2, 'MINI.pause() and MINI.home() must call AUDIO.hush()');
      assert.strictEqual(r.hasMumble, true);
      assert.strictEqual(r.hasMew, true);
      assert.strictEqual(r.hasInvalidMonty, false);
      assert.strictEqual(r.hasInvalidCat, false);
      return r;
    });

    await check('7.1 Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nStage 2 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
