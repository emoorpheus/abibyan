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
  console.log('=== STAGE 5 VERIFICATION: 3 NEW UNIQUE DUELS (d_pusya, d_monty, d_mosq) ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. Static invariants: zero .rotate(), strict mode, no per-frame Painter in new duels', async () => {
    for (const f of ['d_pusya.js', 'd_monty.js', 'd_mosq.js', 'd_keys.js']) {
      const txt = fs.readFileSync(path.join(ROOT, 'src', 'games', f), 'utf8');
      assert(txt.startsWith("'use strict';"), `${f} must start with 'use strict';`);
      assert(!txt.includes('.rotate('), `${f} must have zero ctx rotation calls`);
      assert(!txt.includes('Painter('), `${f} must not allocate Painter() per frame`);
    }
    return { checked: 4 };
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

  await check('2. #fr-duel opens duelIntro and #d-go launches d_pusya, d_monty, d_mosq with tracks & safe HUD', async () => {
    const out = {};
    for (const [fid, gid] of [['pusya', 'd_pusya'], ['monty', 'd_monty'], ['mosq', 'd_mosq']]) {
      const r = await page.evaluate(({ fid, gid }) => {
        const { FRIENDS, UI, MINI, AUDIO, GAME } = window.__game;
        GAME.S.st.energy = 100;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        FRIENDS.card(fid);
        const btn = document.querySelector('#fr-duel');
        if (!btn) return { ok: false, reason: 'missing #fr-duel' };
        btn.click();
        const go = document.querySelector('#d-go');
        if (!go) return { ok: false, reason: 'missing #d-go' };
        const shot = document.querySelector('.mbox img.photo');
        const shotOk = !!(shot && shot.src && shot.src.startsWith('data:image/png'));
        go.click();
        for (let i = 0; i < 6; i++) MINI.update(1 / 60);
        MINI.render(document.getElementById('cv').getContext('2d'));
        const gh = document.getElementById('ghud');
        const ghTop = gh ? Math.round(gh.getBoundingClientRect().top) : -1;
        const st = { ok: true, gid: MINI.st && MINI.st.gid, track: AUDIO.trackId, shotOk, ghTop };
        MINI.home();
        return st;
      }, { fid, gid });
      assert.strictEqual(r.ok, true, `${fid}: ${r.reason}`);
      assert.strictEqual(r.gid, gid, `${fid} launched ${r.gid}`);
      assert.strictEqual(r.track, gid, `${gid} track mismatch: ${r.track}`);
      assert.strictEqual(r.shotOk, true, `${gid} intro snapshot missing`);
      assert(r.ghTop >= 60, `${gid} ghTop (${r.ghTop}) too close to Dynamic Island`);
      out[gid] = r;
    }
    return out;
  });

  await check('3. d_pusya gameplay: safe sprint scores +1 me, watch catch scores +1 fr, completes to duelResults', async () => {
    const r = await page.evaluate(() => {
      const { MINI, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      GAME.S.st.energy = 100;
      const w0 = (GAME.S.friends.pusya && GAME.S.friends.pusya.w) || 0;
      const l0 = (GAME.S.friends.pusya && GAME.S.friends.pusya.l) || 0;
      MINI.seed(1234);
      MINI.start('d_pusya', 1);
      const g = MINI.G;
      let meScore = 0, frScore = 0, steps = 0;
      // Score 1 point for player by holding only in safe/warn, releasing in watch
      while (steps++ < 900 && MINI.st.duel.me === 0) {
        if (g.phase === 'safe') MINI.down(90, 200);
        else MINI.up(90, 200);
        MINI.update(1 / 60);
      }
      meScore = MINI.st.duel.me;
      // Now deliberately get caught in watch phase
      steps = 0;
      while (steps++ < 900 && MINI.st.duel.fr === 0) {
        if (g.phase === 'watch' && g.grace <= 0) MINI.down(90, 200);
        else MINI.up(90, 200);
        MINI.update(1 / 60);
      }
      frScore = MINI.st.duel.fr;
      // Finish duel via fr catches
      steps = 0;
      while (steps++ < 3600 && !MINI.st.over) {
        if (g.phase === 'watch' && g.grace <= 0) MINI.down(90, 200);
        else MINI.up(90, 200);
        MINI.update(1 / 60);
      }
      for (let i = 0; i < 120; i++) MINI.update(1 / 60);
      const hasModal = UI.hasModal();
      const w1 = GAME.S.friends.pusya.w || 0;
      const l1 = GAME.S.friends.pusya.l || 0;
      while (UI.hasModal()) UI.closeModal();
      MINI.home();
      return { meScore, frScore, hasModal, wlDelta: (w1 - w0) + (l1 - l0) };
    });
    assert.strictEqual(r.meScore, 1, 'Expected player to score +1 reaching bowl');
    assert.strictEqual(r.frScore, 1, 'Expected Pusya to score +1 catching movement');
    assert.strictEqual(r.hasModal, true, 'Expected duelResults modal on completion');
    assert.strictEqual(r.wlDelta, 1, 'Expected S.friends.pusya w/l to increment by 1');
    return r;
  });

  await check('4. d_monty gameplay: hit scores +1 me, empty tap scores +1 fr, completes to duelResults', async () => {
    const r = await page.evaluate(() => {
      const { MINI, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      GAME.S.st.energy = 100;
      const w0 = (GAME.S.friends.monty && GAME.S.friends.monty.w) || 0;
      const l0 = (GAME.S.friends.monty && GAME.S.friends.monty.l) || 0;
      MINI.seed(5678);
      MINI.start('d_monty', 1);
      const g = MINI.G;
      let steps = 0;
      while (steps++ < 400 && MINI.st.duel.me === 0) {
        if (g.phase === 'up' && g.rise > 0.35 && g.activeHole >= 0) {
          const [hx, hy] = g.holePos(g.activeHole);
          MINI.down(hx, hy - 8);
        }
        MINI.update(1 / 60);
      }
      const meScore = MINI.st.duel.me;
      // Wait until unlocked, then tap empty hole
      steps = 0;
      while (steps++ < 200 && MINI.st.duel.fr === 0) {
        if (g.lockT <= 0 && (g.phase === 'wait' || (g.phase === 'up' && g.activeHole !== 0))) {
          const empty = g.activeHole === 0 ? 1 : 0;
          const [ex, ey] = g.holePos(empty);
          MINI.down(ex, ey);
        }
        MINI.update(1 / 60);
      }
      const frScore = MINI.st.duel.fr;
      // Finish duel by hitting Monty cleanly
      steps = 0;
      while (steps++ < 3600 && !MINI.st.over) {
        if (g.phase === 'up' && g.rise > 0.35 && g.activeHole >= 0) {
          const [hx, hy] = g.holePos(g.activeHole);
          MINI.down(hx, hy - 8);
        }
        MINI.update(1 / 60);
      }
      for (let i = 0; i < 120; i++) MINI.update(1 / 60);
      const hasModal = UI.hasModal();
      const w1 = GAME.S.friends.monty.w || 0;
      const l1 = GAME.S.friends.monty.l || 0;
      while (UI.hasModal()) UI.closeModal();
      MINI.home();
      return { meScore, frScore, hasModal, wlDelta: (w1 - w0) + (l1 - l0) };
    });
    assert.strictEqual(r.meScore, 1, 'Expected player to score +1 bonking Monty');
    assert.strictEqual(r.frScore, 1, 'Expected Monty to score +1 on empty tap');
    assert.strictEqual(r.hasModal, true, 'Expected duelResults modal on completion');
    assert.strictEqual(r.wlDelta, 1, 'Expected S.friends.monty w/l to increment by 1');
    return r;
  });

  await check('5. d_mosq gameplay: bat returns bubble, pop on mosq/abibyan scores, completes to duelResults', async () => {
    const r = await page.evaluate(() => {
      const { MINI, GAME, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      GAME.S.st.energy = 100;
      const w0 = (GAME.S.friends.mosq && GAME.S.friends.mosq.w) || 0;
      const l0 = (GAME.S.friends.mosq && GAME.S.friends.mosq.l) || 0;
      MINI.seed(9012);
      MINI.start('d_mosq', 1);
      const g = MINI.G;
      // 1) Bat the bubble cleanly at least once
      let batted = false, steps = 0;
      while (steps++ < 400 && !batted) {
        if (g.phase === 'play' && g.vy > 0 && g.by >= g.catchTop && g.by <= g.catchBot) {
          MINI.down(90, 220);
          if (g.vy < 0) batted = true;
        }
        MINI.update(1 / 60);
      }
      // 2) Keep batting until player scores (pops on Mosq side)
      let diag = { bats: 0, pops: 0, maxP: 0 };
      steps = 0;
      while (steps++ < 2400 && MINI.st.duel.me === 0 && !MINI.st.over) {
        if (g.pressure > diag.maxP) diag.maxP = g.pressure;
        if (g.phase === 'play' && g.vy > 0 && g.by >= g.catchTop + 2 && g.by <= g.catchBot - 2) {
          MINI.down(90, 220);
          diag.bats++;
        }
        MINI.update(1 / 60);
      }
      const meScore = MINI.st.duel.me;
      // 3) Let bubble drop to score for Mosq and finish duel
      steps = 0;
      while (steps++ < 4000 && !MINI.st.over) {
        MINI.update(1 / 60);
      }
      const frScore = MINI.st.duel.fr;
      for (let i = 0; i < 120; i++) MINI.update(1 / 60);
      const hasModal = UI.hasModal();
      const w1 = GAME.S.friends.mosq.w || 0;
      const l1 = GAME.S.friends.mosq.l || 0;
      while (UI.hasModal()) UI.closeModal();
      MINI.home();
      return { batted, meScore, frScore, hasModal, wlDelta: (w1 - w0) + (l1 - l0), diag };
    });
    assert.strictEqual(r.batted, true, 'Expected player tap to reverse bubble velocity');
    assert(r.meScore >= 1, 'Expected player to score at least 1 popping bubble on Mosq side: ' + JSON.stringify(r));
    assert(r.frScore >= 1, 'Expected Mosq to score when bubble drops');
    assert.strictEqual(r.hasModal, true, 'Expected duelResults modal on completion');
    assert.strictEqual(r.wlDelta, 1, 'Expected S.friends.mosq w/l to increment by 1');
    return r;
  });

  await check('6. 1-hour per-friend duel cooldown activates, persists, dims #fr-duel, and resets cleanly', async () => {
    const r = await page.evaluate(() => {
      const { GAME, FRIENDS, UI, MINI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const leftPusya = GAME.duelLeft('pusya');
      const leftZhuk = GAME.duelLeft('zhuk');
      const raw = JSON.parse(localStorage.getItem(GAME.saveKey()) || '{}');
      const savedCd = (raw.friends && raw.friends.pusya && raw.friends.pusya.duelCd) || 0;
      FRIENDS.card('pusya');
      const btn = document.querySelector('#fr-duel');
      const hasCdCls = !!(btn && btn.classList.contains('cd'));
      const ariaDisabled = btn ? btn.getAttribute('aria-disabled') : '';
      const btnText = btn ? btn.textContent : '';
      btn.click();
      const openedIntro = !!document.querySelector('#d-go');
      const toastTxt = Array.from(document.querySelectorAll('.toast')).map((e) => e.textContent).join(' | ');
      // Reset cooldown cleanly and confirm #fr-duel re-enables immediately
      GAME.S.friends.pusya.duelCd = 0;
      while (UI.hasModal()) UI.closeModal();
      FRIENDS.card('pusya');
      const btn2 = document.querySelector('#fr-duel');
      const enabledAfterReset = !!(btn2 && !btn2.classList.contains('cd') && !btn2.getAttribute('aria-disabled'));
      while (UI.hasModal()) UI.closeModal();
      // Confirm direct MINI.duelIntro blocked when on cooldown
      GAME.S.friends.monty.duelCd = Date.now() + 3600e3;
      MINI.duelIntro('monty');
      const introBlocked = !document.querySelector('#d-go');
      GAME.S.friends.monty.duelCd = 0;
      GAME.S.friends.mosq.duelCd = 0;
      return { leftPusya, leftZhuk, savedCd, hasCdCls, ariaDisabled, btnText, openedIntro, toastTxt, enabledAfterReset, introBlocked };
    });
    assert(r.leftPusya > 3500e3 && r.leftPusya <= 3600e3, 'Expected ~3600s duel cooldown for pusya: ' + r.leftPusya);
    assert.strictEqual(r.leftZhuk, 0, 'Expected unrelated friend zhuk to have 0 duel cooldown');
    assert(r.savedCd > 0, 'Expected duelCd persisted in localStorage, got: ' + JSON.stringify({ savedCd: r.savedCd, leftPusya: r.leftPusya }));
    assert.strictEqual(r.hasCdCls, true, 'Expected #fr-duel to have .cd class during cooldown');
    assert.strictEqual(r.ariaDisabled, 'true', 'Expected #fr-duel aria-disabled="true" during cooldown');
    assert(/:\d{2}|\d+м|\d+с/.test(r.btnText), 'Expected remaining time label on #fr-duel, got: ' + r.btnText);
    assert.strictEqual(r.openedIntro, false, 'Clicking #fr-duel on cooldown must not open duelIntro');
    assert.strictEqual(r.enabledAfterReset, true, 'Resetting duelCd=0 must re-enable #fr-duel');
    assert.strictEqual(r.introBlocked, true, 'MINI.duelIntro must block when friend is on duel cooldown');
    return r;
  });

  await check('7. Zero console or page errors', async () => {
    assert.deepStrictEqual(errors, []);
    return { errors: 0 };
  });

  await browser.close();
  srv.close();
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed, ${errors.length} errors`);
  if (failed || errors.length) process.exit(1);
})();
