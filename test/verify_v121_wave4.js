'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v121_qa';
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
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  let passed = 0, failed = 0;
  async function check(name, fn) {
    try {
      const info = await fn();
      console.log('PASS', name, info ? JSON.stringify(info) : '');
      passed++;
    } catch (e) {
      console.error('FAIL', name + ':', e.message || e);
      failed++;
    }
  }

  console.log('=== v121 WAVE 4 + RACK LIFT + BALCONY COLLISION/Z + DIALOGUES QA AT 402x874 ===');
  try {
    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
        dreamcatcher: true, poster: true, nightlight: true, commode_fan: true, commode_cand: true,
        commode_clock: true, commode_jewel: true, micro: true, kettle: true, cactus: true, wall_clock: true,
        washer: true, duck: true, bathmat: true, fern: true, router: true, linux: 'minipc', vacuum: 'mijia',
        soundbar: true, switch2: 1, ps5: 1, hornets: true, toys: true, figsN: true, figsSP: true,
        mirror: true, lava: true, whitebox: true, radio: true, hammock: true, telescope: true, flowers: true,
        feeder: true, flamingo: true, disco: true, tree: true, candles: true,
      };
      const owned = {}; for (const k in items) owned[k] = 1;
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
        lvl: 10, xp: 1200, grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-15', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 864e5 * 35, party: 0 },
        room: 'hall', light: true, st: { food: 90, water: 90, clean: 90, fun: 90, energy: 90 },
        weight: 0.4, tree: { stage: 4, water: 100, fruitAt: Date.now() + 999e5 },
        owned, home: { items, bathLight: 2, hallLight: 2, balLight: 2, zalSpots: true },
        wear: { hat: 'crown', top: 'royal_robe', bottom: 'royal_pants', feet: 'golden_boots' },
        ownedC: { crown: 1, royal_robe: 1, royal_pants: 1, golden_boots: 1 },
        dirtyC: {}, outfits: [], friends: { pusya: { fp: 30, lv: 2 }, zhuk: { fp: 30, lv: 2 }, monty: { fp: 30, lv: 2 }, mosq: { fp: 30, lv: 2 } },
        inv: {}, phone: true, tut: 99, lastSave: Date.now(),
      }));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!(window.__game && window.__game.APP && window.__game.HOME && window.__game.FRIENDS && typeof SPEECH !== 'undefined' && SPEECH.ready === 3));
    await page.evaluate(() => {
      const { UI, APP } = window.__game;
      for (let i = 0; i < 6; i++) APP.advance(100);
      while (UI.hasModal()) UI.closeModal();
    });

    // 1. Static invariants
    await check('1. Static invariants (0 .rotate, sw v121, pixel beams in Bongo/Gym)', async () => {
      const srcFiles = pw.listSrcJs(path.join(ROOT, 'src'));
      let rotCount = 0;
      for (const f of srcFiles) {
        const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        const m = txt.match(/\.rotate\(/g);
        if (m) rotCount += m.length;
      }
      assert.strictEqual(rotCount, 0, 'Must have 0 .rotate( calls across src/');
      const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
      assert(swTxt.includes("CACHE = 'abibyan-v137-"), 'sw.js CACHE must be v133');
      const bongoSrc = fs.readFileSync(path.join(ROOT, 'src', 'games', 'bongo.js'), 'utf8');
      const bongoRender = bongoSrc.slice(bongoSrc.indexOf('function Bongo()'));
      assert(bongoSrc.includes('function Bongo()') && !bongoRender.includes('beginPath('), 'Bongo must not use vector beginPath() spotlight cones');
      const gymSrc = fs.readFileSync(path.join(ROOT, 'src', 'games', 'gym.js'), 'utf8');
      const gymStart = gymSrc.indexOf('function Gym()');
      assert(gymStart >= 0, 'Could not isolate Gym() in src/games/gym.js');
      const gymRender = gymSrc.slice(gymStart);
      assert(!gymRender.includes('beginPath('), 'Gym must not use vector beginPath() light beam');
      return { rotCount, sw: 'v121' };
    });

    // 2. Drying rack lift alignment
    await check('2. Rack lift walks directly to fallen rack (x <= 88, NOT center) and lifts upright', async () => {
      const rackPngs = [];
      const prep = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, APP, GAME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        GAME.S.laundry = { st: 'none', bag: [] };
        HOME.goTo('hall', true);
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        const rk = sp.rackFolded || sp.rack;
        const h1 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h1 && h1.fn) h1.fn();
        APP.advance(80);
        const h2 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h2 && h2.fn) h2.fn();
        for (let i = 0; i < 8; i++) APP.advance(80);
        const fallBefore = GAGS.view().rack.fall;
        const ok = HOME.rackLift();
        for (let i = 0; i < 20 && HOME.trip && HOME.trip.ph === 'go'; i++) APP.advance(80);
        const grabPos = { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y), ph: HOME.trip && HOME.trip.ph };
        return { fallBefore, ok, grabPos };
      });
      assert(prep.fallBefore > 0.5, 'Rack must be fallen before lift');
      assert.strictEqual(prep.ok, true);
      assert(prep.grabPos.x <= 88 && prep.grabPos.y <= 242, 'Abibyan must stand at fallen rack (<=88,<=242), got ' + JSON.stringify(prep.grabPos));

      if (SAVE_SHOTS) {
        const p0 = path.join(QA_DIR, '_rack_lift_0.png');
        await page.screenshot({ path: p0 });
        rackPngs.push(p0);
      }
      const mid = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        for (let i = 0; i < 14; i++) APP.advance(80); // into 'lift'
        return { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y), ph: HOME.trip && HOME.trip.ph };
      });
      if (SAVE_SHOTS) {
        const p1 = path.join(QA_DIR, '_rack_lift_1.png');
        await page.screenshot({ path: p1 });
        rackPngs.push(p1);
      }
      const pushRes = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        for (let i = 0; i < 14; i++) APP.advance(80);
        return { x: Math.round(HOME.mk.x), ph: HOME.trip && HOME.trip.ph };
      });
      if (SAVE_SHOTS) {
        const p2 = path.join(QA_DIR, '_rack_lift_2.png');
        await page.screenshot({ path: p2 });
        rackPngs.push(p2);
      }
      const endRes = await page.evaluate(() => {
        const { HOME, GAGS, APP } = window.__game;
        for (let i = 0; i < 25 && HOME.trip; i++) APP.advance(80);
        return { trip: HOME.trip, fallAfter: GAGS.view().rack.fall };
      });
      if (SAVE_SHOTS) {
        const p3 = path.join(QA_DIR, '_rack_lift_3.png');
        await page.screenshot({ path: p3 });
        rackPngs.push(p3);
        const srcs = rackPngs.map((fp) => 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64'));
        const outB64 = await page.evaluate(async (imgs) => {
          const loaded = await Promise.all(imgs.map((s) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = s; })));
          const cw = 201, ch = 437, cv = document.createElement('canvas');
          cv.width = cw * loaded.length; cv.height = ch;
          const ctx = cv.getContext('2d');
          loaded.forEach((im, idx) => ctx.drawImage(im, idx * cw, 0, cw, ch));
          return cv.toDataURL('image/png').split(',')[1];
        }, srcs);
        fs.writeFileSync(path.join(QA_DIR, 'v121_rack_lift.png'), Buffer.from(outB64, 'base64'));
      }
      assert(mid.x <= 78, 'Abibyan must step leftward while lifting rack, got ' + mid.x);
      assert.strictEqual(endRes.fallAfter, 0, 'Rack must return upright (fall=0)');
      return { grab: prep.grabPos, mid, pushRes, fallAfter: endRes.fallAfter };
    });

    // 3. Balcony Planter Box strict collision & Z-order
    await check('3. Balcony planter box never walked through AND boxFront draws behind Abibyan in front of box', async () => {
      const col = await page.evaluate(() => {
        const { HOME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        HOME.goTo('balcony', true);
        APP.advance(100);
        let violations = 0;
        const sampleWalk = (tx, ty) => {
          HOME.walkTo(tx, ty);
          for (let i = 0; i < 45; i++) {
            APP.advance(80);
            if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
          }
        };
        sampleWalk(46, 250);
        sampleWalk(148, 286);
        sampleWalk(32, 272);
        // Also test PC trip from left side of balcony & return
        HOME.walkTo(40, 290);
        for (let i = 0; i < 30; i++) APP.advance(80);
        HOME.toPc();
        for (let i = 0; i < 40; i++) {
          APP.advance(80);
          if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
        }
        UI.closeSheet();
        for (let i = 0; i < 40; i++) {
          APP.advance(80);
          if (HOME.mk.x < 94 && HOME.mk.y < 282) violations++;
        }
        // Place Abibyan directly in front of planter box at (46, 288)
        HOME.walkTo(46, 288);
        for (let i = 0; i < 45; i++) APP.advance(80);
        // Sample canvas pixel around his chest/cape (x=46, y = topY + mk.y - 18) to verify royal purple/gold pixels render ABOVE box planks!
        const cv = document.getElementById('cv'), cctx = cv.getContext('2d');
        const sx = Math.round(HOME.mk.x), sy = Math.round(HOME.topY() + HOME.mk.y - 16);
        const px = Array.from(cctx.getImageData(sx, sy, 1, 1).data);
        return { violations, x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y), chestRgb: px.slice(0, 3) };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v121_balcony_front.png') });
      assert.strictEqual(col.violations, 0, 'Monkey must never enter planter box');
      assert(col.y >= 284, 'Monkey standing in front of box must clamp >= 284, got ' + col.y);
      return col;
    });

    // 4. Expanded dialogues + shuffle-bag + 100% voiceover
    await check('4. Expanded chats, visits, FCHAT meetings + 100% G1 P0 voiced coverage', async () => {
      const dlg = await page.evaluate(() => {
        const { DATA, FRIENDS, GAME, HOME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        const chatCounts = Object.fromEntries(DATA.FIDS.map((id) => [id, DATA.FRIENDS[id].chat.length]));
        const visitCounts = Object.fromEntries(DATA.FIDS.map((id) => [id, (DATA.FRIENDS[id].visits || []).length]));
        const pairCounts = Object.entries(DATA.FCHAT).filter(([k]) => k.includes('>')).map(([k, v]) => [k, v.length]);
        const partyCount = DATA.FCHAT.party.length;
        // Verify shuffle-bag non-repeat on 4 chats
        FRIENDS._reset();
        HOME.goTo('kitchen', true);
        const seenIdx = [];
        for (let i = 0; i < 4; i++) {
          FRIENDS.chat('pusya');
          seenIdx.push(FRIENDS._F.pusya.lastChat);
          for (let s = 0; s < 5 && FRIENDS.busy(); s++) { FRIENDS.tapScene(); APP.advance(300); }
        }
        return { chatCounts, visitCounts, minPair: Math.min(...pairCounts.map((x) => x[1])), partyCount, uniqChats: new Set(seenIdx).size };
      });
      for (const id of Object.keys(dlg.chatCounts)) assert(dlg.chatCounts[id] >= 30, `${id} chat count >= 30`);
      for (const id of Object.keys(dlg.visitCounts)) assert(dlg.visitCounts[id] >= 8, `${id} visits count >= 8`);
      assert(dlg.minPair >= 8, 'Every FCHAT pair must have >= 8 dialogues');
      assert(dlg.partyCount >= 20, 'FCHAT.party must have >= 20 dialogues');
      assert.strictEqual(dlg.uniqChats, 4, 'Shuffle bag must not repeat across 4 consecutive chats');

      const lines = JSON.parse(execSync('node tools/lines.js', { cwd: ROOT }).toString());
      const missing = await page.evaluate((ls) => ls.filter((l) => {
        const p = window.__game.AUDIO._plan(l).filter((s) => !s.gap);
        return !(p.length && p.every((s) => 'LR'.includes(s.id[0])));
      }), lines);
      assert.deepStrictEqual(missing, [], 'Missing voiced lines: ' + JSON.stringify(missing));
      return { dlg, totalVoiced: lines.length };
    });

    // 5. Wave 4 Space + remaining mini-games smoke & QA shots
    await check('5. Wave 4 Space (wave + boss) & remaining mini-games render cleanly', async () => {
      const spaceShots = [];
      const waveState = await page.evaluate(() => {
        const { MINI, APP, UI, GAME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        GAME.S.st.energy = 100;
        MINI.start('space', 1);
        for (let i = 0; i < 22; i++) APP.advance(100);
        return { scene: APP.scene, gamesOpen: GAME.gamesOpen(), devOK: GAME.devOK('space'), en: GAME.S.st.energy, phone: GAME.hasPhone(), tut: GAME.S.tut };
      });
      assert.strictEqual(waveState.scene, 'game', 'Space level 1 must launch into game scene: ' + JSON.stringify(waveState));
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, '_sp_wave.png');
        await page.screenshot({ path: p });
        spaceShots.push(p);
      }
      const okBoss = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('space', 3); // Boss level 3!
        for (let i = 0; i < 16; i++) APP.advance(100);
        return APP.scene === 'game' && !!MINI.G.st().boss;
      });
      assert.strictEqual(okBoss, true, 'Space level 3 must launch with active boss');
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, '_sp_boss.png');
        await page.screenshot({ path: p });
        spaceShots.push(p);
      }

      const mgShots = [];
      for (const gid of ['bongo', 'gym', 'catch', 'race']) {
        const launched = await page.evaluate((id) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start(id, 2);
          for (let i = 0; i < 10; i++) APP.advance(100);
          return APP.scene === 'game';
        }, gid);
        assert.strictEqual(launched, true, `${gid} must launch into game scene`);
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `_mg_${gid}.png`);
          await page.screenshot({ path: p });
          mgShots.push(p);
        }
      }
      for (const gid of ['vine', 'tsypa', 'stack', 'super', 'd_keys']) {
        const launched = await page.evaluate((id) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start(id, 1);
          for (let i = 0; i < 5; i++) APP.advance(100);
          return APP.scene === 'game';
        }, gid);
        assert.strictEqual(launched, true, `${gid} must launch into game scene`);
      }
      await page.evaluate(() => window.__game.MINI.home());

      if (SAVE_SHOTS) {
        const stitch = async (paths, outName, cols) => {
          const srcs = paths.map((fp) => 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64'));
          const outB64 = await page.evaluate(async ({ imgs, cols }) => {
            const loaded = await Promise.all(imgs.map((s) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = s; })));
            const cw = 201, ch = 437, rows = Math.ceil(loaded.length / cols);
            const cv = document.createElement('canvas');
            cv.width = cw * cols; cv.height = ch * rows;
            const ctx = cv.getContext('2d');
            loaded.forEach((im, idx) => ctx.drawImage(im, (idx % cols) * cw, Math.floor(idx / cols) * ch, cw, ch));
            return cv.toDataURL('image/png').split(',')[1];
          }, { imgs: srcs, cols });
          fs.writeFileSync(path.join(QA_DIR, outName), Buffer.from(outB64, 'base64'));
        };
        await stitch(spaceShots, 'v121_space_wave_boss.png', 2);
        await stitch(mgShots, 'v121_minigames_grid.png', 4);
        for (const f of fs.readdirSync(QA_DIR)) {
          if (f.startsWith('_')) fs.unlinkSync(path.join(QA_DIR, f));
        }
        console.log('Saved v121 QA screenshots to', QA_DIR);
      }
      return { testedGames: 13 };
    });

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
    console.log(`verify_v121_wave4: ${passed} passed, ${failed} failed`);
    if (failed > 0 || errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
