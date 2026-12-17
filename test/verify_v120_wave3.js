'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v120_qa';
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

  console.log('=== v120 WAVE 3 + SHOO FRIEND OVERHAUL VERIFICATION AT 402x874 ===');
  try {
    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
        dreamcatcher: true, poster: true, nightlight: true, commode_fan: true, commode_cand: true,
        commode_clock: true, commode_jewel: true, micro: true, kettle: true, cactus: true, wall_clock: true,
        washer: true, duck: true, bathmat: true, fern: true, router: true, linux: 'minipc', vacuum: 'mijia',
        soundbar: true, switch2: true, ps5: true, hornets: true, toys: true, figsN: true, figsSP: true,
        mirror: true, lava: true, whitebox: true, radio: true, hammock: true, telescope: true, flowers: true,
        feeder: true, flamingo: true, disco: true, tree: true, candles: true,
      };
      const owned = {}; for (const k in items) owned[k] = 1;
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
        xp: 1200, room: 'zal', light: true, st: { food: 90, water: 90, clean: 90, fun: 90, energy: 90 },
        weight: 0.4, tree: { stage: 4, water: 100, fruitAt: Date.now() + 999e5 },
        home: { items, owned, bathLight: 2, hallLight: 2, balLight: 2, zalSpots: true },
        wear: { hat: 'crown', top: 'royal_robe', bottom: 'royal_pants', feet: 'golden_boots' },
        ownedC: { crown: 1, royal_robe: 1, royal_pants: 1, golden_boots: 1 },
        dirtyC: {}, outfits: [], friends: { pusya: { fp: 30, lv: 2 }, zhuk: { fp: 30, lv: 2 }, monty: { fp: 30, lv: 2 }, mosq: { fp: 30, lv: 2 } },
        inv: {}, tut: { done: 1 }, lastSave: Date.now(),
      }));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!(window.__game && window.__game.APP && window.__game.HOME && window.__game.FRIENDS));
    await page.evaluate(() => {
      const { UI, APP } = window.__game;
      for (let i = 0; i < 6; i++) APP.advance(100);
      while (UI.hasModal()) UI.closeModal();
    });

    // 1. Static invariants
    await check('1. Static invariants (0 .rotate, sw v120, pixel shower & 5-phase can)', async () => {
      const srcFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
      let rotCount = 0;
      for (const f of srcFiles) {
        const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        const m = txt.match(/\.rotate\(/g);
        if (m) rotCount += m.length;
      }
      assert.strictEqual(rotCount, 0, 'Must have 0 .rotate( calls across src/');
      const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
      assert(swTxt.includes("CACHE = 'abibyan-v131-"), 'sw.js CACHE must be v131');
      const homeSrc = fs.readFileSync(path.join(ROOT, 'src', 'home.js'), 'utf8');
      const drawStreamBlock = homeSrc.slice(homeSrc.indexOf('function drawStream'), homeSrc.indexOf('function drawFoam'));
      assert(!drawStreamBlock.includes('beginPath('), 'drawStream must not use vector beginPath() fill cone');
      assert(homeSrc.includes('canSprs = [null, null, null, null, null]'), 'canSprs must have 5 tilt phases');
      return { rotCount, sw: 'v120' };
    });

    // 2. Shoo Friend natural full dialogue pacing (Abibyan finishes BEFORE Pusya replies!)
    await check('2. Shoo Friend natural full dialogue pacing (no mid-sentence interruption)', async () => {
      const r1 = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        FRIENDS._reset();
        HOME.goTo('zal', true);
        GAME.S.friends.visitAt = 0;
        FRIENDS._visit('pusya');
        for (let i = 0; i < 260 && FRIENDS.busy(); i++) APP.advance(100);
        const ok = FRIENDS.shoo('pusya');
        APP.advance(100);
        const st1 = {
          ok,
          shooing: FRIENDS._F.pusya.shooing,
          sceneActive: FRIENDS.sceneActive(),
          pathAtStart: !!FRIENDS._F.pusya.path,
          speakerAtStart: FRIENDS.info().speaker,
          monkeyBubble: !!(document.querySelector('#bubbles .bubble')),
        };
        // Advance to t + 1.2s (past old 1.05s bug!)
        for (let i = 0; i < 11; i++) APP.advance(100);
        const st12 = {
          shooingAt12: FRIENDS._F.pusya.shooing,
          speakerAt12: FRIENDS.info().speaker,
          pathAt12: !!FRIENDS._F.pusya.path,
          pusyaRoomAt12: FRIENDS._F.pusya.room,
          monkeyBubbleAt12: !!(document.querySelector('#bubbles .bubble')),
        };
        return { st1, st12 };
      });
      assert.strictEqual(r1.st1.ok, true);
      assert.strictEqual(r1.st1.shooing, true);
      assert.strictEqual(r1.st1.sceneActive, true);
      assert.strictEqual(r1.st1.pathAtStart, false);
      assert.strictEqual(r1.st12.shooingAt12, true, 'Pusya must still be in shoo scene at 1.2s');
      assert.strictEqual(r1.st12.speakerAt12, null, 'Pusya must NOT interrupt Abibyan at 1.2s');
      assert.strictEqual(r1.st12.pathAt12, false, 'Pusya must NOT start walking away at 1.2s');
      assert.strictEqual(r1.st12.pusyaRoomAt12, 'zal');

      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, '_shoo_1_excuse.png') });

      // Advance until Pusya begins replying (~3.5s)
      const rReply = await page.evaluate(() => {
        const { FRIENDS, APP } = window.__game;
        let sawReply = false, replySpeaker = null, replyText = null;
        for (let i = 0; i < 60; i++) {
          APP.advance(100);
          const inf = FRIENDS.info();
          if (inf.speaker === 'pusya') { sawReply = true; replySpeaker = inf.speaker; replyText = inf.bubble; break; }
        }
        return { sawReply, replySpeaker, replyText, pathDuringReply: !!FRIENDS._F.pusya.path };
      });
      assert.strictEqual(rReply.sawReply, true, 'Pusya must reply after Abibyan finishes');
      assert.strictEqual(rReply.pathDuringReply, false, 'Pusya waits before walking out while replying');

      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, '_shoo_2_reply.png') });

      // Let natural run finish completely
      const rDone = await page.evaluate(() => {
        const { FRIENDS, APP } = window.__game;
        for (let i = 0; i < 80; i++) APP.advance(100);
        return { mode: FRIENDS._F.pusya.mode, room: FRIENDS._F.pusya.room, shooing: FRIENDS._F.pusya.shooing };
      });
      assert.strictEqual(rDone.mode, 'home');
      assert.strictEqual(rDone.room, 'kitchen');
      assert.strictEqual(rDone.shooing, false);
      return { sawReply: rReply.sawReply, done: rDone };
    });

    // 3. Shoo Friend Tap-to-Skip / Fast-Leave
    await check('3. Shoo Friend tap-to-skip advances excuse -> reply -> fast walk home', async () => {
      const rSkip = await page.evaluate(() => {
        const { FRIENDS, HOME, GAME, APP, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        FRIENDS._reset();
        HOME.goTo('zal', true);
        GAME.S.friends.visitAt = 0;
        FRIENDS._visit('pusya');
        for (let i = 0; i < 260 && FRIENDS.busy(); i++) APP.advance(100);
        FRIENDS.shoo('pusya');
        for (let i = 0; i < 4; i++) APP.advance(100); // 0.4s > 0.25s guard
        const tap1 = FRIENDS.tapScene();
        APP.advance(50);
        const afterTap1 = { tap1, speaker: FRIENDS.info().speaker, path: !!FRIENDS._F.pusya.path };
        for (let i = 0; i < 4; i++) APP.advance(100); // 0.4s > 0.25s guard
        const tap2 = FRIENDS.tapScene();
        APP.advance(50);
        const afterTap2 = { tap2, speaker: FRIENDS.info().speaker, path: !!FRIENDS._F.pusya.path };
        const tap3 = FRIENDS.tapScene();
        const fastLeaveSet = !!FRIENDS._F.pusya.fastLeave;
        for (let i = 0; i < 12; i++) APP.advance(100); // 1.2s fast walk
        const afterFast = { mode: FRIENDS._F.pusya.mode, room: FRIENDS._F.pusya.room, shooing: FRIENDS._F.pusya.shooing };
        return { afterTap1, afterTap2, tap3, fastLeaveSet, afterFast };
      });
      assert.strictEqual(rSkip.afterTap1.tap1, true);
      assert.strictEqual(rSkip.afterTap1.speaker, 'pusya', 'Tap #1 skips excuse straight to Pusya reply');
      assert.strictEqual(rSkip.afterTap2.tap2, true);
      assert.strictEqual(rSkip.afterTap2.path, true, 'Tap #2 starts walking home immediately');
      assert.strictEqual(rSkip.tap3, true);
      assert.strictEqual(rSkip.fastLeaveSet, true, 'Tap #3 enables 3x fastLeave');
      assert.strictEqual(rSkip.afterFast.mode, 'home');
      assert.strictEqual(rSkip.afterFast.room, 'kitchen');
      assert.strictEqual(rSkip.afterFast.shooing, false);
      return rSkip;
    });

    // 4. Wave 3 animations (falling rack, vacuum turns, 5-phase watering can, pixel shower, transition)
    await check('4. Wave 3 living animations & room transitions execute cleanly', async () => {
      const animRes = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, APP, GAME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        GAME.S.laundry = { st: 'none', bag: [] };
        HOME.goTo('hall', true);
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        const rk = sp.rackFolded || sp.rack;
        const hit1 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (hit1 && hit1.fn) hit1.fn();
        APP.advance(80);
        const hit2 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (hit2 && hit2.fn) hit2.fn();
        const rackFrames = [];
        for (let i = 0; i < 12; i++) {
          APP.advance(80);
          const v = GAGS.view().rack;
          rackFrames.push({ fall: Math.round((v.fall || 0) * 100) / 100, bounce: Math.round((v.bounce || 0) * 100) / 100 });
        }
        // Trigger vacuum
        GAGS.vacGo(false);
        let sawVacOn = false;
        for (let i = 0; i < 80; i++) {
          APP.advance(100);
          if (GAGS.view().vac.on) sawVacOn = true;
        }
        // Room transition test
        HOME.go(1);
        for (let i = 0; i < 4; i++) APP.advance(80);
        return { rackMaxFall: Math.max(...rackFrames.map((x) => x.fall)), sawVacOn, roomAfterGo: HOME.room };
      });
      assert(animRes.rackMaxFall > 0.5, 'Rack must fall during gag');
      assert.strictEqual(animRes.sawVacOn, true, 'Vacuum must activate');
      assert.strictEqual(animRes.roomAfterGo, 'zal', 'HOME.go(1) from hall transitions cleanly to zal');
      return animRes;
    });

    // 5. Capture all 5 rooms + animation strips when SAVE_SHOTS=1
    if (SAVE_SHOTS) {
      const rooms = ['zal', 'kitchen', 'bath', 'hall', 'balcony'];
      for (const r of rooms) {
        await page.evaluate((rm) => {
          const { HOME, APP, UI } = window.__game;
          while (UI.hasModal()) UI.closeModal();
          HOME.goTo(rm, true);
          APP.advance(120);
        }, r);
        await page.screenshot({ path: path.join(QA_DIR, `v120_${r}.png`) });
      }

      // 4-frame falling rack strip
      await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, APP, GAME } = window.__game;
        GAME.S.laundry = { st: 'none', bag: [] };
        HOME.goTo('hall', true);
        APP.advance(50);
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        const rk = sp.rackFolded || sp.rack;
        const h1 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h1 && h1.fn) h1.fn();
        APP.advance(80);
        const h2 = GAGS.hit('hall', rk[0] + rk[2] / 2, rk[1] + rk[3] / 2, true);
        if (h2 && h2.fn) h2.fn();
      });
      const rackPngs = [];
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => window.__game.APP.advance(110));
        const p = path.join(QA_DIR, `_rack_${i}.png`);
        await page.screenshot({ path: p });
        rackPngs.push(p);
      }

      // Pixel shower + Watering can
      await page.evaluate(() => {
        const { HOME, APP, GAME } = window.__game;
        GAME.S.st.energy = 90;
        HOME.goTo('bath', true);
        HOME.shower();
        for (let i = 0; i < 5; i++) APP.advance(100);
      });
      const shPng = path.join(QA_DIR, '_shower.png');
      await page.screenshot({ path: shPng });

      await page.evaluate(() => {
        const { HOME, APP, GAME } = window.__game;
        HOME.goTo('balcony', true);
        GAME.S.tree.water = 50;
        HOME.waterTree();
        for (let i = 0; i < 6; i++) APP.advance(100);
      });
      const canPng = path.join(QA_DIR, '_can.png');
      await page.screenshot({ path: canPng });

      // Stitch contact strips inside browser
      const b64 = (fp) => 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64');
      const stitch = async (paths, outName) => {
        const srcs = paths.map(b64);
        const outB64 = await page.evaluate(async (imgs) => {
          const loaded = await Promise.all(imgs.map((s) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = s; })));
          const cw = 201, ch = 437;
          const cv = document.createElement('canvas');
          cv.width = cw * loaded.length; cv.height = ch;
          const ctx = cv.getContext('2d');
          loaded.forEach((im, idx) => ctx.drawImage(im, idx * cw, 0, cw, ch));
          return cv.toDataURL('image/png').split(',')[1];
        }, srcs);
        fs.writeFileSync(path.join(QA_DIR, outName), Buffer.from(outB64, 'base64'));
      };
      await stitch(rackPngs, 'v120_rack_fall.png');
      await stitch([shPng, canPng], 'v120_shower_can.png');
      await stitch([path.join(QA_DIR, '_shoo_1_excuse.png'), path.join(QA_DIR, '_shoo_2_reply.png')], 'v120_shoo_seq.png');
      for (const f of fs.readdirSync(QA_DIR)) {
        if (f.startsWith('_')) fs.unlinkSync(path.join(QA_DIR, f));
      }
      console.log('Saved v120 QA screenshots to', QA_DIR);
    }

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
    console.log(`verify_v120_wave3: ${passed} passed, ${failed} failed`);
    if (failed > 0 || errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
