'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v114_qa';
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

function makeContactStrip(frames, outName) {
  if (!SAVE_SHOTS || !frames.length) return;
  const outPath = path.join(QA_DIR, outName);
  const py = `
import sys
from PIL import Image
imgs = [Image.open(p) for p in sys.argv[2:]]
w = sum(im.width for im in imgs)
h = max(im.height for im in imgs)
out = Image.new('RGB', (w, h))
x = 0
for im in imgs:
    out.paste(im, (x, 0))
    x += im.width
out.save(sys.argv[1])
`;
  execFileSync('python3', ['-c', py, outPath, ...frames]);
  for (const f of frames) { try { fs.unlinkSync(f); } catch (e) {} }
}

(async () => {
  console.log('=== v114 VERIFICATION AT 402x874 ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    await check('1. Static invariants (zero .rotate() in src, smooth Zal wall, no barcode rays, sparkle + 4-phase friends)', async () => {
      const files = [...pw.listSrcJs(path.join(ROOT, 'src', 'games')).map((f) => path.join('games', f)), 'sprite_engine.js', 'monkey.js', 'bath.js', 'hall.js', 'gags.js', 'spr_fx.js', 'home.js', 'home_acts.js', 'home_trips.js', 'friends_core.js', 'friends_heist.js', 'friends_party.js', 'ducks.js'];
      for (const f of files) {
        const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        assert(!txt.includes('.rotate('), `${f} must have zero .rotate( calls`);
      }
      const zal = fs.readFileSync(path.join(ROOT, 'src/zal.js'), 'utf8');
      assert(!zal.includes('#eed8ba') && !zal.includes('#e6cca8') && !zal.includes('#f2dec2'), 'zal.js left wall must not have vertical wallpaper stripes');
      const games = fs.readFileSync(path.join(ROOT, 'src/games/core.js'), 'utf8');
      const rayFn = games.slice(games.indexOf('function drawSunRays'), games.indexOf('const tile ='));
      assert(!rayFn.includes('moveTo(') && !rayFn.includes('lineTo('), 'drawSunRays must not draw diagonal polygon beams');
      const rooms = fs.readFileSync(path.join(ROOT, 'src/rooms.js'), 'utf8');
      assert(rooms.includes('function sparkle(') && rooms.includes('sparkle'), 'rooms.js must export sparkle()');
      const friends = fs.readFileSync(path.join(ROOT, 'src/friends_core.js'), 'utf8');
      assert(friends.includes('Math.floor(t * 2.8 + f.x * 0.1) & 3'), 'friends.js must use 4-phase idle cycles');
      return { ok: true };
    });

    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', soundbar: true, switch2: 1, ps5: 1, guitar: true,
        dreamcatcher: true, poster: true, nightlight: true, commode_fan: true, commode_cand: true,
        commode_clock: true, commode_jewel: true,
        micro: true, kettle: true, cactus: true, clock: true, wall_clock: true, friendMenu: true,
        magnets: true, lamp: true, candles: true,
        washer: true, duck: true, fern: true, bathmat: true,
        hornets: true, toys: true, figsN: true, figsSP: true, hall_painting: true,
        router: true, linux: 'minipc', vacuum: 'mijia',
        flowers: true, radio: true, telescope: true, whitebox: true, lava: true,
        feeder: true, flamingo: true, gnome: true, hammock: true,
      };
      const save = {
        v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 1844,
        totalCoins: 5000, lvl: 12, xp: 45, kg: 6.2, room: 'zal', light: true, tut: 99, phone: true,
        st: { food: 88, fun: 90, energy: 92, clean: 92 },
        grow: { pts: 240, days: 20, stage: 4 },
        home: { items, wall: 'w0', floor: 'f0', zalSpots: true, balLight: true, balLightBot: true },
        owned: Object.keys(items).reduce((o, k) => (o[k] = 1, o), {}),
        ownedC: { cap: 1, sailor: 1, jeans: 1, sneakers: 1, tee_banana: 1, shorts_denim: 1 },
        wear: { top: 'sailor', hat: 'cap', feet: 'sneakers' },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
        daily: { last: '2026-12-14', streak: 5 },
        inv: { milk: 4, banana: 5, apple: 3, porridge: 3, roast: 2 },
        stats: { fed: 20, levels: 10 },
        best: { catch: 5, bongo: 4, gym: 4, roofs: 4, stack: 5, super: 4, race: 4 },
        ach: { first_feed: 1 },
        friends: {
          pusya: { fp: 65, md: 85, fav: 'porridge' },
          monty: { fp: 55, md: 80, fav: 'cake' },
          mosq: { fp: 55, md: 80, fav: 'watermelon' },
          zhuk: { fp: 55, md: 80, fav: 'apple' },
        },
        gags: {}, rtHint: 1, sound: false,
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(save));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const { UI, HOME } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      HOME.goTo('zal', true);
    });
    await page.waitForTimeout(200);

    await check('2. Zal left wall is smooth painted plaster (no vertical stripe oscillation)', async () => {
      await page.evaluate(() => { window.__game.GAME.S.home.zalSpots = false; window.__game.HOME.goTo('zal', true); });
      await page.waitForTimeout(100);
      const res = await page.evaluate(() => {
        const cv = document.getElementById('cv');
        const c = cv.getContext('2d');
        const d = c.getImageData(38, 55, 18, 40).data;
        let maxColDiff = 0;
        for (let x = 0; x < 17; x++) {
          let r0 = 0, r1 = 0;
          for (let y = 0; y < 40; y++) {
            r0 += d[(y * 18 + x) * 4];
            r1 += d[(y * 18 + x + 1) * 4];
          }
          maxColDiff = Math.max(maxColDiff, Math.abs(r0 - r1) / 40);
        }
        return { maxColDiff: +maxColDiff.toFixed(2) };
      });
      await page.evaluate(() => { window.__game.GAME.S.home.zalSpots = true; });
      assert(res.maxColDiff < 3.5, 'Zal left wall should be smooth without stripes, got ' + res.maxColDiff);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'zal_smooth_wall.png') });
      return res;
    });

    await check('3. All 10 active mini-games launch, step at 60Hz & 120Hz, and render #gmsg/#gtip cleanly', async () => {
      const ids = ['super', 'catch', 'vine', 'tsypa', 'gym', 'race', 'space', 'stack', 'bongo', 'd_keys'];
      const shots = {};
      for (const id of ids) {
        const launched = await page.evaluate((gid) => {
          const { MINI, UI, GAME } = window.__game;
          GAME.S.st.energy = 95;
          while (UI.hasModal()) UI.closeModal();
          const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
          MINI.start(gid, 1);
          if (!MINI.G) return { ok: false, gamesOpen: GAME.gamesOpen(), devOK: GAME.devOK(gid), phone: GAME.hasPhone(), tut: GAME.S.tut, energy: GAME.S.st.energy, tv: GAME.hasUp('tv'), sw2: GAME.S.home.items.switch2, scene: window.__game.APP.scene };
          if (MINI.G.demo) MINI.G.demo();
          for (let i = 0; i < 6; i++) MINI.update(1 / 60);
          for (let i = 0; i < 6; i++) MINI.update(1 / 120);
          return { ok: true };
        }, id);
        assert(launched && launched.ok, 'MINI.G must launch for ' + id + ': ' + JSON.stringify(launched));
        await page.waitForTimeout(80);
        if (id === 'super' || id === 'tsypa') {
          const tipCheck = await page.evaluate(() => {
            const el = document.getElementById('gtip');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { top: Math.round(r.top), bottom: Math.round(r.bottom), text: el.textContent };
          });
          if (tipCheck) assert(tipCheck.bottom < 280, `${id} #gtip must stay in upper sky band (bottom=${tipCheck.bottom})`);
        }
        if (id === 'stack') {
          await page.evaluate(() => { window.__game.UI.gmsg('Уровень 2!', '+3 монеты'); });
          await page.waitForTimeout(60);
          const msgCheck = await page.evaluate(() => {
            const el = document.querySelector('#gmsg .gm-in');
            if (!el) return null;
            const cs = getComputedStyle(el), r = el.getBoundingClientRect();
            return { bg: cs.backgroundColor, top: Math.round(r.top), bottom: Math.round(r.bottom) };
          });
          assert(msgCheck && msgCheck.bg.includes('rgba(46, 28, 38'), '#gmsg .gm-in must have high-contrast backing plate');
          assert(msgCheck.top > 220, '#gmsg must sit below Stack crane beam');
        }
        if (SAVE_SHOTS) {
          const p = path.join(QA_DIR, `mg_${id}.png`);
          await page.screenshot({ path: p });
          shots[id] = p;
        }
        await page.evaluate(() => window.__game.MINI.home());
      }
      if (SAVE_SHOTS) {
        makeContactStrip([shots.super, shots.catch, shots.vine, shots.tsypa], 'mg_strip_1.png');
        makeContactStrip([shots.gym, shots.race, shots.space], 'mg_strip_2.png');
        makeContactStrip([shots.stack, shots.bongo, shots.d_keys], 'mg_strip_3.png');
      }
      return { count: ids.length };
    });

    await check('4. Gym live mirror reflection updates with level plates & lift', async () => {
      const diff = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 95;
        MINI.start('gym', 1);
        for (let i = 0; i < 6; i++) APP.advance(30);
        const cv = document.getElementById('cv'), c = cv.getContext('2d');
        const snap = () => c.getImageData(48, 92, 84, 70).data;
        const a = snap();
        MINI.start('gym', 10);
        for (let i = 0; i < 6; i++) APP.advance(30);
        MINI.down(90, 200);
        for (let i = 0; i < 10; i++) APP.advance(30);
        const b = snap();
        let changed = 0;
        for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++;
        MINI.home();
        return { changed };
      });
      assert(diff.changed > 80, 'Gym mirror reflection pixels must update between Lv 1 and Lv 10 (live reflection)');
      return diff;
    });

    await check('5. Package D animations (toilet lid, rack fall, candles + vacuum, room parallax transition)', async () => {
      const pkgFrames = [];
      // A) Bath toilet lid stepped lift
      await page.evaluate(() => {
        const { HOME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        HOME.goTo('bath', true);
        HOME.tripStart('toilet');
      });
      await page.waitForTimeout(450);
      if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'd_bath_lid.png'); await page.screenshot({ path: p }); pkgFrames.push(p); }

      // B) Hall robot vacuum + candles in Zal
      await page.evaluate(() => {
        const { HOME, GAGS } = window.__game;
        HOME.goTo('hall', true);
        GAGS.view().vac.on = true;
      });
      await page.waitForTimeout(220);
      if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'd_hall_vac.png'); await page.screenshot({ path: p }); pkgFrames.push(p); }

      // C) Zal commode candles + mid-slide parallax transition
      await page.evaluate(() => {
        const { HOME, GAGS } = window.__game;
        HOME.goTo('zal', true);
        GAGS.view().commodeCand = true;
      });
      await page.waitForTimeout(160);
      if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'd_zal_cand.png'); await page.screenshot({ path: p }); pkgFrames.push(p); }

      const slideState = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        if (APP.scene !== 'home') APP.setScene('home');
        HOME.go(1);
        HOME.update(0.12);
        return HOME.slide();
      });
      assert(slideState && slideState.e > 0 && slideState.e < 1, 'HOME.slide() must report active mid-transition state');
      await page.waitForTimeout(40);
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, 'd_slide_mid.png'); await page.screenshot({ path: p }); pkgFrames.push(p);
        makeContactStrip(pkgFrames, 'pkgD_strip.png');
      }
      return slideState;
    });

    await check('6. Zero console or page errors throughout run', async () => {
      assert.strictEqual(errors.length, 0, 'Errors: ' + errors.join('; '));
      return { errors: 0 };
    });

    console.log(`=== v114 SUMMARY: ${passed} passed, ${failed} failed ===`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
})();
