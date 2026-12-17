'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v132_qa';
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
  console.log('=== v132 WAVE 3 VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. Static invariants: 0 .rotate(, 0 fractional .scale(, 0 beginPath in Bongo/Gym/DuelBongo, sw.js v132', async () => {
    const srcDir = path.join(ROOT, 'src');
    const rotHits = [];
    for (const f of fs.readdirSync(srcDir)) {
      if (!f.endsWith('.js')) continue;
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      if (txt.includes('.rotate(')) rotHits.push(f);
    }
    assert.deepStrictEqual(rotHits, [], 'No .rotate( allowed in src/*.js');
    const gamesTxt = fs.readFileSync(path.join(srcDir, 'games.js'), 'utf8');
    const scaleHits = gamesTxt.match(/\.scale\([^)]*\)/g) || [];
    const badScale = scaleHits.filter((s) => s !== '.scale(-1, 1)');
    assert.deepStrictEqual(badScale, [], 'Only .scale(-1, 1) allowed in games.js, got ' + JSON.stringify(badScale));
    for (const fnName of ['Bongo', 'Gym', 'DuelBongo']) {
      const m = gamesTxt.match(new RegExp(`function ${fnName}\\(\\)[\\s\\S]*?\\n  function `));
      assert(m, `Could not isolate ${fnName}`);
      assert(!m[0].includes('beginPath('), `${fnName} must have 0 beginPath( calls`);
    }
    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v132-"), 'sw.js CACHE must be v132');
    return { rotHits: 0, scaleHits: scaleHits.length, badScale: 0, sw: 'v132' };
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
    const items = {
      tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
      router: true, linux: 'minipc', vacuum: 'mijia', soundbar: true, switch2: 1, ps5: 1,
      balLight: true, balLightBot: true,
    };
    const owned = {};
    for (const k in items) owned[k] = 1;
    localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
      v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
      lvl: 10, xp: 1200, grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-17', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 864e5 * 35, party: 0 },
      room: 'zal', light: true, sleeping: false,
      st: { food: 90, water: 90, clean: 90, fun: 90, energy: 95 },
      weight: 0.4, tree: { stage: 4, water: 100, fruitAt: Date.now() + 999e5 },
      owned, home: { items, bathLight: 2, hallLight: 2, balLight: 2, zalSpots: true },
      wear: { hat: 'cap', glasses: 'sun', top: 'hoodie', bottom: 'shorts', feet: 'sneakers' },
      ownedC: { cap: 1, sun: 1, hoodie: 1, shorts: 1, sneakers: 1 },
      dirtyC: {}, outfits: [], friends: { pusya: { fp: 30, lv: 2 }, monty: { fp: 30, lv: 2 }, mosq: { fp: 30, lv: 2 }, zhuk: { fp: 30, lv: 2 } },
      inv: {}, phone: true, tut: 99, lastSave: Date.now(),
      settings: { sfx: false, music: false, screenMode: 'stretch' },
      ach: { grow1: 1, grow2: 1, grow3: 1, grow4: 1, grow5: 1, grow6: 1, care1: 1, care2: 1, care3: 1 },
    }));
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__game && window.__game.MINI && window.__game.HOME && window.__game.FART && window.__game.FRIENDS && window.__game.APP, null, { timeout: 20000 });
  await page.evaluate(() => {
    const { UI, ROUTINE, APP } = window.__game;
    if (ROUTINE) ROUTINE.off = true;
    for (let i = 0; i < 6; i++) APP.advance(100);
    while (UI.hasModal()) UI.closeModal();
    const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
  });

  await check('2. Task 0 (Monty): HOME.lively() active on Balcony & false asleep in Zal, 6-frame motion delta > 0, single big tooth preserved', async () => {
    const res = await page.evaluate(() => {
      const { GAME, HOME, FRIENDS, ROOMS, APP, FART } = window.__game;
      ROOMS.setClock(2.0);
      HOME.goTo('zal', true);
      GAME.S.sleeping = true;
      for (let i = 0; i < 20; i++) APP.advance(25);
      if (HOME.dropFiller) HOME.dropFiller();
      if (HOME.fx && HOME.fx.clear) HOME.fx.clear();
      HOME.mk.act = null;
      const livelySleep = HOME.lively();
      const livelySleepDiag = livelySleep ? {
        trans: !!HOME.trans, jy: HOME.mk.jy, dizzy: HOME.mk.dizzy, camY: HOME.camY, trip: HOME.trip,
        act: HOME.mk.act ? HOME.mk.act.name : null,
        fx: HOME.fx.list.filter((p) => p.type !== 'z' && !p.ambient).map((p) => p.type),
        friends: FRIENDS.busy() || (FRIENDS.moving && FRIENDS.moving()),
        seasons: SEASONS.busy && SEASONS.busy(),
      } : null;

      GAME.S.sleeping = false;
      ROOMS.setClock(14.0);
      HOME.goTo('balcony', true);
      APP.advance(120);
      if (FRIENDS && FRIENDS.tap) FRIENDS.tap({ kind: 'friend', id: 'monty' });
      const movingMonty = FRIENDS.moving();
      const livelyMonty = HOME.lively();

      const poses = ['idle', 'idle', 'walk', 'walk', 'happy', 'dig'];
      const opts = [
        { pose: 'idle', f: 0, breath: 0 },
        { pose: 'idle', f: 1, breath: 1, nose: 1 },
        { pose: 'walk', f: 0, breath: 0, dir: 1 },
        { pose: 'walk', f: 2, breath: 2, dir: 1 },
        { pose: 'happy', f: 1, breath: 1 },
        { pose: 'dig', f: 2, breath: 2 },
      ];
      const bufs = opts.map((o) => {
        const sp = FART.sprite('monty', o);
        return sp.cv.getContext('2d').getImageData(0, 0, sp.cv.width, sp.cv.height).data;
      });
      let deltas = 0;
      for (let i = 1; i < bufs.length; i++) {
        let diff = 0;
        const a = bufs[i - 1], b = bufs[i], n = Math.min(a.length, b.length);
        for (let k = 0; k < n; k += 4) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2] || a[k + 3] !== b[k + 3]) diff++;
        if (diff > 5) deltas++;
      }

      const ms = FART.sprite('monty', { pose: 'idle', f: 0, breath: 0 });
      const id = ms.cv.getContext('2d').getImageData(0, 0, ms.cv.width, ms.cv.height).data;
      let maxContigWhiteRow = 0;
      for (let y = 0; y < ms.cv.height; y++) {
        let run = 0;
        for (let x = 0; x < ms.cv.width; x++) {
          const p = (y * ms.cv.width + x) * 4;
          if (id[p + 3] > 200 && id[p] > 235 && id[p + 1] > 230 && id[p + 2] > 215) { run++; if (run > maxContigWhiteRow) maxContigWhiteRow = run; }
          else run = 0;
        }
      }
      return { livelySleep, livelySleepDiag, movingMonty, livelyMonty, deltas, maxContigWhiteRow };
    });
    assert.strictEqual(res.livelySleep, false, 'HOME.lively() must be false when asleep in Zal: ' + JSON.stringify(res.livelySleepDiag));
    assert.strictEqual(res.movingMonty, true, 'FRIENDS.moving() must be true when Monty is tapped/active on Balcony');
    assert.strictEqual(res.livelyMonty, true, 'HOME.lively() must be true when Monty is active on Balcony');
    assert.strictEqual(res.deltas, 5, 'All 5 consecutive Monty transitions must differ by >5px');
    assert(res.maxContigWhiteRow >= 5, 'Monty single wide 6x3 tooth must be intact (contig white row >= 5), got ' + res.maxContigWhiteRow);
    return res;
  });

  await check('3. MINI & FX engine: star/spark honor p.c, dense ring (>300px), monotonic trauma decay, laterSfx cancel on home', async () => {
    const res = await page.evaluate(() => {
      const { MINI, GAME, APP, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      UI.closeSheet();
      const fx = MINI.fx;
      fx.clear();
      fx.spawn('star', 40, 40, { c: '#55ddff', life: 1, sz: 1 });
      fx.spawn('spark', 80, 40, { c: '#55ddff', life: 1 });
      const cv1 = document.createElement('canvas'); cv1.width = 120; cv1.height = 80;
      const c1 = cv1.getContext('2d');
      fx.draw(c1, { p: (x, y, c) => { c1.fillStyle = c; c1.fillRect(Math.round(x), Math.round(y), 1, 1); }, r: (x, y, w, h, c) => { c1.fillStyle = c; c1.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } }, 0);
      const d1 = c1.getImageData(0, 0, 120, 80).data;
      let cyanPx = 0;
      for (let i = 0; i < d1.length; i += 4) if (d1[i + 3] > 100 && d1[i + 2] > 200 && d1[i] < 140) cyanPx++;

      fx.clear();
      fx.spawn('ring', 180, 180, { r0: 170, r1: 170, c: '#ffe066', life: 1 });
      const cv2 = document.createElement('canvas'); cv2.width = 360; cv2.height = 360;
      const c2 = cv2.getContext('2d');
      fx.draw(c2, { p: (x, y, c) => { c2.fillStyle = c; c2.fillRect(Math.round(x), Math.round(y), 1, 1); }, r: (x, y, w, h, c) => { c2.fillStyle = c; c2.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } }, 0);
      const d2 = c2.getImageData(0, 0, 360, 360).data;
      let ringPx = 0;
      for (let i = 0; i < d2.length; i += 4) if (d2[i + 3] > 50) ringPx++;
      fx.clear();

      GAME.S.st.energy = 100;
      MINI.start('catch', 1);
      MINI.api.shake(5);
      let prevT = MINI.st.trauma || 0, rebounded = false;
      for (let i = 0; i < 40; i++) {
        MINI.update(0.02);
        const curT = MINI.st.trauma || 0;
        if (curT > prevT + 1e-6) rebounded = true;
        prevT = curT;
      }
      const endTrauma = MINI.st.trauma;
      MINI.home();

      MINI.start('d_bongo', 1);
      MINI.update(0.016);
      MINI.home();
      const activeAfterHome = MINI.active;
      APP.advance(500);
      return { cyanPx, ringPx, rebounded, endTrauma, activeAfterHome };
    });
    assert(res.cyanPx >= 4, 'star/spark must render in p.c (#55ddff), got ' + res.cyanPx);
    assert(res.ringPx > 300, 'ring r=170 must be dense (>300px), got ' + res.ringPx);
    assert.strictEqual(res.rebounded, false, 'shake trauma must decay monotonically');
    assert.strictEqual(res.endTrauma, 0, 'shake trauma must reach 0');
    assert.strictEqual(res.activeAfterHome, false, 'MINI.home() must deactivate game');
    assert.deepStrictEqual(errors, [], 'Zero errors after laterSfx cancel on home');
    return res;
  });

  await check('4. Gameplay & HUD regressions: stack swX drop, space #gtip, d_keys #gmsg, super 391px, balloon safeGap >= 34, all 13 games 60Hz & 120Hz', async () => {
    const games = ['catch', 'vine', 'balloon', 'bongo', 'gym', 'stack', 'super', 'race', 'space', 'd_catch', 'd_bongo', 'd_gym', 'd_keys'];
    const summary = {};
    for (const id of games) {
      const r = await page.evaluate((gid) => {
        const { MINI, GAME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        GAME.S.st.energy = 100;
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        MINI.start(gid, gid === 'space' ? 3 : 1);
        for (let i = 0; i < 8; i++) { MINI.update(1 / 60); MINI.render(ctx); }
        for (let i = 0; i < 8; i++) { MINI.update(1 / 120); MINI.render(ctx); }
        const out = { ok: true };
        if (gid === 'stack') {
          for (let i = 0; i < 20; i++) { MINI.update(1 / 60); MINI.render(ctx); }
          const s0 = MINI.G.st();
          MINI.down(90, 200);
          MINI.update(1 / 60);
          const s1 = MINI.G.st();
          out.dropDelta = Math.abs(s1.fallX - (s0.swX - s0.w / 2));
        }
        if (gid === 'space') {
          for (let i = 0; i < 20; i++) { MINI.update(1 / 60); MINI.render(ctx); }
          const gtip = document.getElementById('gtip');
          const tipStyle = gtip ? getComputedStyle(gtip) : null;
          const tipRect = gtip ? gtip.getBoundingClientRect() : null;
          out.boss = MINI.G.st().boss;
          out.tipHidden = !gtip || !gtip.textContent.trim() || (tipStyle && tipStyle.opacity === '0') || (tipRect && tipRect.height === 0);
        }
        if (gid === 'd_keys') {
          const ghud = document.getElementById('ghud').getBoundingClientRect();
          const gmsg = document.getElementById('gmsg').getBoundingClientRect();
          out.ghudBottom = Math.round(ghud.bottom);
          out.gmsgTop = Math.round(gmsg.top);
        }
        if (gid === 'balloon') {
          const rect = cv.getBoundingClientRect();
          const ch = cv.height;
          const floorY = ch - 20;
          const cssFloorY = rect.top + (floorY / ch) * rect.height;
          out.safeGapBottom = Math.round(874 - cssFloorY);
        }
        if (gid === 'super') {
          out.ch = cv.height;
        }
        MINI.home();
        return out;
      }, id);
      if (id === 'stack') assert(r.dropDelta <= 0.5, `stack dropDelta ${r.dropDelta} > 0.5`);
      if (id === 'd_keys') assert(r.gmsgTop >= r.ghudBottom - 1, `d_keys #gmsg (${r.gmsgTop}) overlaps #ghud (${r.ghudBottom})`);
      if (id === 'balloon') assert(r.safeGapBottom >= 34, `balloon safeGapBottom ${r.safeGapBottom} < 34`);
      if (id === 'super') assert(r.ch >= 390, `super ch ${r.ch} < 390`);
      if (id === 'space') assert(r.boss && r.tipHidden, `space boss active (${r.boss}) must hide #gtip (${r.tipHidden})`);
      summary[id] = r;
    }
    assert.deepStrictEqual(errors, [], 'Zero console/page errors across all 13 games');
    return { count: games.length, stackDelta: summary.stack.dropDelta, dKeys: summary.d_keys, balloonSafe: summary.balloon.safeGapBottom, space: summary.space };
  });

  if (SAVE_SHOTS) {
    await check('5. Generate 4 contact sheets + 2 HUD screenshots in /tmp/abibyan_v132_qa/', async () => {
      const mkSheet = async (fname, title, cols, cw, ch, list) => {
        const b64 = await page.evaluate(async ({ title, cols, cw, ch, list }) => {
          const rows = Math.ceil(list.length / cols);
          const pad = 8, hdr = 28, lbl = 16;
          const out = document.createElement('canvas');
          out.width = cols * (cw + pad) + pad;
          out.height = hdr + rows * (ch + lbl + pad) + pad;
          const x = out.getContext('2d');
          x.imageSmoothingEnabled = false;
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

      // Sheet 1: Monty 6-frame strip (idle, idle+sniff, walk, happy, dig)
      const montyTiles = await page.evaluate(() => {
        const { FART } = window.__game;
        const specs = [
          ['idle f0', { pose: 'idle', f: 0, breath: 0 }],
          ['idle f1+sniff', { pose: 'idle', f: 1, breath: 1, nose: 1 }],
          ['walk f0', { pose: 'walk', f: 0, breath: 0, dir: 1 }],
          ['walk f2', { pose: 'walk', f: 2, breath: 2, dir: 1 }],
          ['happy f1', { pose: 'happy', f: 1, breath: 1 }],
          ['dig f2', { pose: 'dig', f: 2, breath: 2 }],
        ];
        return specs.map(([label, opts]) => {
          const sp = FART.sprite('monty', opts);
          const cv = document.createElement('canvas'); cv.width = 120; cv.height = 96;
          const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
          x.fillStyle = '#2c2838'; x.fillRect(0, 0, 120, 96);
          x.drawImage(sp.cv, 60 - sp.ox * 2, 82 - sp.oy * 2, sp.cv.width * 2, sp.cv.height * 2);
          return { label, url: cv.toDataURL('image/png') };
        });
      });
      await mkSheet('sheet1_monty_6f.png', 'v132 Sheet 1: Monty 6-Frame Motion Strip (1px details + single 6x3 tooth)', 3, 180, 144, montyTiles);

      const capGame4 = async (gid, stepsPerFrame = 8, hook = null) => {
        return await page.evaluate(({ gid, steps, hook }) => {
          const { MINI, GAME, UI } = window.__game;
          while (UI.hasModal()) UI.closeModal();
          UI.closeSheet();
          GAME.S.st.energy = 100;
          const cv = document.getElementById('cv');
          const ctx = cv.getContext('2d');
          MINI.start(gid, gid === 'space' ? 3 : 1);
          const frames = [];
          for (let f = 0; f < 4; f++) {
            if (hook === 'bongo' && f === 1) MINI.down(27, 260);
            if (hook === 'gym' && f === 1) MINI.down(90, 200);
            if (hook === 'stack' && f === 1) MINI.down(90, 200);
            if (hook === 'space' && f === 2) MINI.G.probe({ bomb: true });
            if (hook === 'd_bongo' && f === 0) for (let k = 0; k < 140; k++) MINI.update(1 / 30);
            if (hook === 'd_keys' && f === 1) {
              const c0 = MINI.G.cell(0), c1 = MINI.G.cell(1);
              MINI.down(c0[0] + 12, c0[1] + 16);
              MINI.down(c1[0] + 12, c1[1] + 16);
            }
            for (let s = 0; s < steps; s++) { MINI.update(1 / 60); MINI.render(ctx); }
            frames.push({ label: `${gid} f${f}`, url: cv.toDataURL('image/png') });
          }
          MINI.home();
          return frames;
        }, { gid, steps: stepsPerFrame, hook });
      };

      const s2 = [];
      for (const [gid, hk] of [['catch', null], ['vine', null], ['balloon', null], ['bongo', 'bongo'], ['gym', 'gym']]) s2.push(...await capGame4(gid, 10, hk));
      await mkSheet('sheet2_arcade_5.png', 'v132 Sheet 2: 5 Arcade Mini-Games (4-frame strips, 180x391)', 4, 135, 293, s2);

      const s3 = [];
      for (const [gid, hk] of [['stack', 'stack'], ['super', null], ['race', null], ['space', 'space']]) s3.push(...await capGame4(gid, 12, hk));
      await mkSheet('sheet3_flagship_4.png', 'v132 Sheet 3: 4 Flagship Mini-Games (4-frame strips, 180x391)', 4, 135, 293, s3);

      const s4 = [];
      for (const [gid, hk] of [['d_catch', null], ['d_bongo', 'd_bongo'], ['d_gym', null], ['d_keys', 'd_keys']]) s4.push(...await capGame4(gid, 10, hk));
      await mkSheet('sheet4_duels_4.png', 'v132 Sheet 4: All 4 Duels (4-frame strips, 180x391)', 4, 135, 293, s4);

      // Full-viewport HUD screenshots (402x874) for space boss & d_keys
      await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        GAME.S.st.energy = 100;
        MINI.start('space', 3);
        for (let i = 0; i < 30; i++) { MINI.update(1 / 60); MINI.render(ctx); }
      });
      await page.screenshot({ path: path.join(QA_DIR, 'hud_space_boss.png') });
      await page.evaluate(() => window.__game.MINI.home());

      await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        GAME.S.st.energy = 100;
        MINI.start('d_keys', 1);
        for (let i = 0; i < 10; i++) { MINI.update(1 / 60); MINI.render(ctx); }
      });
      await page.screenshot({ path: path.join(QA_DIR, 'hud_d_keys.png') });
      await page.evaluate(() => window.__game.MINI.home());

      return { dir: QA_DIR, files: 6 };
    });
  }

  await browser.close();
  srv.close();
  console.log(`\nverify_v132_wave3: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
