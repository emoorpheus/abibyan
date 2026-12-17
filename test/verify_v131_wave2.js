'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v131_qa';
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
  console.log('=== v131 WAVE 2 VERIFICATION AT 402x874 ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  await check('1. Static invariants: 0 .rotate( in src/, sw.js v132', async () => {
    const srcDir = path.join(ROOT, 'src');
    const rotHits = [];
    for (const f of fs.readdirSync(srcDir)) {
      if (!f.endsWith('.js')) continue;
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      if (txt.includes('.rotate(')) rotHits.push(f);
    }
    assert.deepStrictEqual(rotHits, [], 'No .rotate( allowed in src/*.js');
    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v132-"), 'sw.js CACHE must be v132');
    return { rotHits: 0, sw: 'v132' };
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
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });

  try {
    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
        dreamcatcher: true, poster: true, nightlight: true, commode_fan: true, commode_cand: true,
        commode_clock: true, commode_jewel: true, micro: true, kettle: true, cactus: true, wall_clock: true,
        washer: true, duck: true, bathmat: true, router: true, linux: 'minipc', vacuum: 'mijia',
        soundbar: true, switch2: true, ps5: true, garland: true, disco: true, candles: true,
        whitebox: true, feeder: true, gnome: true, flamingo: true, flowers: true, hammock: true,
        lava: true, radio: true, telescope: true, hall_painting: true, magnets: true,
        figsN: true, toys: true, hornets: true, figsSP: true, guitar: true, fern: true, clock: true,
      };
      const owned = {}; for (const k in items) owned[k] = 1;
      const ownedC = {
        headband: 1, sweats: 1, medal: 1, sneakers: 1, cap: 1, sun: 1, leather: 1, cargo: 1,
        hoodie: 1, scarf: 1, slippers: 1, crown: 1, royal_robe: 1, royal_pants: 1, golden_boots: 1,
        tank: 1, tshirt: 1, bday_hat: 1, diamond_chain: 1, cape: 1, kimono: 1, viking: 1, fedora: 1,
        tophat: 1, ushanka: 1, panama: 1, bonnet: 1, sombrero: 1, beret: 1,
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
        lvl: 15, xp: 40, kg: 6.2, room: 'zal', light: true, tut: 99, phone: true,
        st: { food: 90, fun: 90, energy: 95, clean: 95 },
        grow: { pts: 300, days: 20, stage: 4 },
        home: { items, wall: 'w0', floor: 'f0', zalSpots: true, balLight: true, balLightBot: true },
        owned, ownedC,
        wear: { hat: 'tophat', glasses: 'sun', top: 'hoodie', bottom: 'sweats', neck: 'medal', feet: 'sneakers' },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 1, more: '' },
        daily: { last: '2026-12-15', streak: 5 },
        inv: { banana: 5, apple: 3 },
        stats: { fed: 20, levels: 10 },
        best: { catch: 5, super: 4, race: 4, space: 3 },
        ach: { first_meal: 1 },
        friends: { pusya: { fp: 60, md: 90 }, monty: { fp: 60, md: 90 }, mosq: { fp: 60, md: 90 }, zhuk: { fp: 60, md: 90 } },
        settings: { sfx: false, music: false, screenMode: 'stretch' },
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    try {
      await page.waitForFunction(
        () => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.ART && window.__game.FART && typeof MONKEY !== 'undefined' && typeof PX !== 'undefined',
        null,
        { timeout: 20000 }
      );
    } catch (e) {
      throw new Error(`Boot timeout: ${e.message}; page errors=${JSON.stringify(errors)}`);
    }

    await page.evaluate(() => {
      const { UI, ROUTINE, ROOMS, APP } = window.__game;
      if (ROUTINE) ROUTINE.off = true;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      ROOMS.setClock(13.0);
      APP.advance(120);
    });

    await check('2. PX.ramp() shader & API.mat collision fixes', async () => {
      const r = await page.evaluate(() => {
        const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
        const cream = PX.ramp('#fff4dc').map(hex2rgb);
        const cream2 = PX.ramp('#f6ead2').map(hex2rgb);
        const white = PX.ramp('#ffffff').map(hex2rgb);
        const blk = PX.ramp('#1a1a22').map(hex2rgb);
        const spr = MONKEY.sprite(8, 8, (a) => {
          a.box(1, 1, 7, 7, 1, a.mat('paper', '#f6ead2'));
        });
        const px = Array.from(spr.getContext('2d').getImageData(4, 4, 1, 1).data);
        return {
          creamShadowRB: cream[0][0] - cream[0][2],
          creamMidRB: cream[1][0] - cream[1][2],
          cream2ShadowRB: cream2[0][0] - cream2[0][2],
          whiteLight1: white[4],
          whiteLight2: white[5],
          blkDark2: blk[0],
          blkLight1: blk[4],
          paperPx: px,
        };
      });
      assert(r.creamShadowRB < 70 && r.creamMidRB < 85 && r.cream2ShadowRB < 70, `Cream ramp must not go neon-red: ${JSON.stringify(r)}`);
      assert(r.whiteLight1[0] >= 250 && r.whiteLight2[0] >= 250, `White ramp light1/light2 must stay bright: ${JSON.stringify(r)}`);
      assert(r.blkDark2[0] < 30 && r.blkLight1[0] < 85, `Black ramp must stay dark, not chalky: ${JSON.stringify(r)}`);
      assert(r.paperPx[0] > 220 && r.paperPx[1] > 200 && r.paperPx[2] > 175, `paper mat must not collide with Zal poster: ${JSON.stringify(r.paperPx)}`);
      return { creamShadowRB: r.creamShadowRB, paperPx: r.paperPx };
    });

    await check('3. Abibyan brows, wide eyes, hats over glasses, cDirt (51) & clothThumb/outfitThumb', async () => {
      const r = await page.evaluate(async () => {
        const { DATA, UI, GAME } = window.__game;
        const diffCanvas = (a, b) => {
          const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
          const da = a.getContext('2d').getImageData(0, 0, w, h).data;
          const db = b.getContext('2d').getImageData(0, 0, w, h).data;
          let diff = 0;
          for (let i = 0; i < da.length; i += 4) {
            if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) + Math.abs(da[i + 3] - db[i + 3]) > 12) diff++;
          }
          return diff;
        };
        let minWideDiff = 1e9, minSadDiff = 1e9;
        for (let k = 0; k < 10; k++) {
          const age = k * 0.1;
          const base = MONKEY.compose({ age, eyes: { mode: 'open' }, noStubble: 1 }).cv;
          const wide = MONKEY.compose({ age, eyes: { mode: 'wide' }, noStubble: 1 }).cv;
          const sad = MONKEY.compose({ age, eyes: { mode: 'sad', brow: -1 }, noStubble: 1 }).cv;
          minWideDiff = Math.min(minWideDiff, diffCanvas(base, wide));
          minSadDiff = Math.min(minSadDiff, diffCanvas(base, sad));
        }
        const hatIds = ['ushanka', 'panama', 'bonnet', 'headband', 'sombrero', 'beret'];
        const hatGlassesDiffs = {};
        for (const hid of hatIds) {
          const age = hid === 'bonnet' ? 0.1 : 0.7;
          const noGl = MONKEY.compose({ age, cloth: { hat: hid }, eyes: { mode: 'open' }, noStubble: 1 }).cv;
          const wGl = MONKEY.compose({ age, cloth: { hat: hid, glasses: 'sun' }, eyes: { mode: 'open' }, noStubble: 1 }).cv;
          hatGlassesDiffs[hid] = diffCanvas(noGl, wGl);
        }
        const zeroDirt = [];
        const ids = Object.keys(DATA.CLOTHES);
        for (const id of ids) {
          const sl = DATA.CLOTHES[id].slot;
          const clean = MONKEY.compose({ age: 0.7, cloth: { [sl]: id }, eyes: { mode: 'open' }, noStubble: 1 }).cv;
          const dirty = MONKEY.compose({ age: 0.7, cloth: { [sl]: id }, cDirt: { [sl]: 3 }, eyes: { mode: 'open' }, noStubble: 1 }).cv;
          if (diffCanvas(clean, dirty) === 0) zeroDirt.push(id);
        }

        // Check clothThumb in UI for all slots
        const loadImg = (src) => new Promise((res, rej) => {
          const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img load fail')); im.src = src;
        });
        let thumbChecked = 0, badThumbs = [];
        for (const sl of Object.keys(DATA.SLOTS)) {
          UI.openWardrobe(sl);
          const cards = Array.from(document.querySelectorAll('#sheet .card[data-id]'));
          for (const card of cards) {
            const el = card.querySelector('img');
            if (!el || !el.src || !el.src.startsWith('data:image/png')) continue;
            const im = await loadImg(el.src);
            thumbChecked++;
            if (im.width !== 32 || im.height !== 32) badThumbs.push({ sl, id: card.getAttribute('data-id'), w: im.width, h: im.height });
          }
        }
        // Check outfitThumb with tophat: save current wear and open 'outfits' tab
        if (!GAME.S.outfits) GAME.S.outfits = [];
        GAME.S.outfits = [{ id: 'of_tophat', name: 'TopHat', wear: { hat: 'tophat', glasses: 'sun', top: 'hoodie', bottom: 'sweats', neck: 'medal', feet: 'sneakers' } }];
        UI.openWardrobe('outfits');
        const ofImg = document.querySelector('#sheet .outfit-prev');
        let ofTopAlpha = -1, ofW = 0, ofH = 0;
        if (ofImg && ofImg.src) {
          const im = await loadImg(ofImg.src);
          ofW = im.width; ofH = im.height;
          const tc = document.createElement('canvas'); tc.width = im.width; tc.height = im.height;
          tc.getContext('2d').drawImage(im, 0, 0);
          const topRow = tc.getContext('2d').getImageData(0, 0, im.width, 1).data;
          ofTopAlpha = 0;
          for (let i = 3; i < topRow.length; i += 4) if (topRow[i] > 16) ofTopAlpha++;
        }
        UI.closeSheet();
        return { minWideDiff, minSadDiff, hatGlassesDiffs, totalClothes: ids.length, zeroDirt, thumbChecked, badThumbs, ofW, ofH, ofTopAlpha };
      });
      assert(r.minWideDiff > 0, `wide eyes must differ from open at all 10 ages: ${r.minWideDiff}`);
      assert(r.minSadDiff > 0, `sad brow must differ from open at all 10 ages: ${r.minSadDiff}`);
      for (const [hid, d] of Object.entries(r.hatGlassesDiffs)) {
        assert(d >= 6, `Hat ${hid} occluded glasses (diff=${d})`);
      }
      assert.strictEqual(r.totalClothes, 51, `Expected 51 clothes, got ${r.totalClothes}`);
      assert.deepStrictEqual(r.zeroDirt, [], `cDirt must paint >0px on all 51 clothes, missed: ${r.zeroDirt.join(',')}`);
      assert(r.thumbChecked >= 51, `Expected >=51 wardrobe thumbs checked, got ${r.thumbChecked}`);
      assert.deepStrictEqual(r.badThumbs, [], `Bad clothThumbs: ${JSON.stringify(r.badThumbs)}`);
      assert(r.ofW === 48 && r.ofH === 56 && r.ofTopAlpha === 0, `outfitThumb with tophat must not decapitate top row: ${JSON.stringify({ ofW: r.ofW, ofH: r.ofH, ofTopAlpha: r.ofTopAlpha })}`);
      return { totalClothes: r.totalClothes, thumbChecked: r.thumbChecked, ofTopAlpha: r.ofTopAlpha };
    });

    await check('4. Friends (FART), Ducks (0 belly holes + twilight 0.67) & Icon/Food Atlas (ART)', async () => {
      const r = await page.evaluate(async () => {
        const { FART, DUCKS, ROOMS, HOME, GAME, ART, DATA } = window.__game;
        const loadImg = (src) => new Promise((res, rej) => {
          const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img load fail')); im.src = src;
        });
        const zPortSrc = FART.portrait('zhuk');
        const zPortImg = await loadImg(zPortSrc);
        const zSleep = FART.sprite('zhuk', { pose: 'sleep', scale: 1 }).cv;
        const zsData = zSleep.getContext('2d').getImageData(0, 0, zSleep.width, zSleep.height).data;
        let zhukSleepWhite = 0;
        for (let i = 0; i < zsData.length; i += 4) {
          if (zsData[i + 3] > 200 && zsData[i] > 240 && zsData[i + 1] > 240 && zsData[i + 2] > 240) zhukSleepWhite++;
        }

        // Fat Mosq eye split check
        const mosqFat = FART.sprite('mosq', { pose: 'idle', fz: 1 }).cv;
        const md = mosqFat.getContext('2d').getImageData(0, 0, mosqFat.width, mosqFat.height).data;
        let mosqPupilSplit = 0;
        for (let y = 3; y <= 9 && y < mosqFat.height; y++) {
          for (let x = 2; x < mosqFat.width - 2; x++) {
            const at = (xx) => { const idx = (y * mosqFat.width + xx) * 4; return [md[idx], md[idx + 1], md[idx + 2], md[idx + 3]]; };
            const isDark = (c) => c[3] > 200 && c[0] < 55 && c[1] < 55 && c[2] < 55;
            const isWht = (c) => c[3] > 200 && c[0] > 230 && c[1] > 230 && c[2] > 220;
            if (isDark(at(x - 1)) && isWht(at(x)) && isDark(at(x + 1))) mosqPupilSplit++;
          }
        }

        // All 5 ducks ph===2 interior transparent hole check
        const duckHoles = {};
        for (const tp of ['papa', 'mama', 'kid', 'kid2', 'lash']) {
          const cv = DUCKS.sprite(tp, 2, -1, false);
          const w = cv.width, h = cv.height;
          const d = cv.getContext('2d').getImageData(0, 0, w, h).data;
          const vis = new Uint8Array(w * h);
          const q = [];
          for (let x = 0; x < w; x++) q.push(x, (h - 1) * w + x);
          for (let y = 0; y < h; y++) q.push(y * w, y * w + (w - 1));
          while (q.length) {
            const idx = q.pop();
            if (idx < 0 || idx >= w * h || vis[idx] || d[idx * 4 + 3] > 16) continue;
            vis[idx] = 1;
            const x = idx % w, y = Math.floor(idx / w);
            if (x > 0) q.push(idx - 1);
            if (x + 1 < w) q.push(idx + 1);
            if (y > 0) q.push(idx - w);
            if (y + 1 < h) q.push(idx + w);
          }
          let holes = 0;
          for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] <= 16 && !vis[i]) holes++;
          duckHoles[tp] = holes;
        }

        // Mama duck twilight glow around lDark ~ 0.67
        const prevLight = GAME.S.light, prevSpots = GAME.S.home.zalSpots;
        HOME.goTo('zal', true);
        GAME.S.light = false; GAME.S.home.zalSpots = false;
        let twClock = 21.0, twFactor = HOME.roomDarkFactor('zal');
        for (let c = 18.0; c <= 23.0; c += 0.1) {
          ROOMS.setClock(c);
          const df = HOME.roomDarkFactor('zal');
          if (df >= 0.65 && df <= 0.71) { twClock = c; twFactor = df; break; }
        }
        ROOMS.setClock(twClock);
        const twDark = HOME.isDark('zal');
        DUCKS._place('zal', 90, 1);
        const gDark = PX.canvas(180, 320);
        const gx = gDark.getContext('2d');
        DUCKS.renderGlow(gx, Painter(gx));
        const gd = gx.getImageData(60, 240, 60, 50).data;
        let twilightGlowPx = 0;
        for (let i = 0; i < gd.length; i += 4) if (gd[i + 3] > 10) twilightGlowPx++;
        ROOMS.setClock(13.0); GAME.S.light = prevLight; GAME.S.home.zalSpots = prevSpots;

        // Icons & Foods
        const soapCv = ART.food('soap');
        const foodKeys = Object.keys(ART.FOOD_ART);
        const iconKeys = Object.keys(ART.ICON_ART);
        const weakArt = [];
        const checkArt = (k, cv) => {
          const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
          const cols = new Set();
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 180) cols.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
          if (cv.width <= 0 || cv.height <= 0 || cols.size < 3) weakArt.push({ k, w: cv.width, h: cv.height, cols: cols.size });
        };
        for (const k of foodKeys) checkArt('f:' + k, ART.food(k));
        for (const k of iconKeys) checkArt('i:' + k, ART.icon(k));

        return {
          zhukPortW: zPortImg.width, zhukPortH: zPortImg.height, zhukSleepWhite, mosqPupilSplit,
          duckHoles, twClock, twFactor: +twFactor.toFixed(3), twDark, twilightGlowPx,
          soapW: soapCv.width, soapH: soapCv.height, foodCount: foodKeys.length, iconCount: iconKeys.length, weakArt,
        };
      });
      assert(r.zhukPortW >= 60 && r.zhukPortH >= 60, `Zhuk portrait must use k:3 (>=60px), got ${r.zhukPortW}x${r.zhukPortH}`);
      assert.strictEqual(r.zhukSleepWhite, 0, `Zhuk sleep must have 0 bright white eye pixels, got ${r.zhukSleepWhite}`);
      assert.strictEqual(r.mosqPupilSplit, 0, `Fat Mosq pupils must not be split by white columns, got ${r.mosqPupilSplit}`);
      for (const [tp, h] of Object.entries(r.duckHoles)) {
        assert.strictEqual(h, 0, `Duck ${tp} ph===2 has ${h} interior belly hole pixels`);
      }
      assert(r.twDark === true && r.twilightGlowPx > 30, `Mama duck twilight glow at ${r.twFactor} must render (twDark=${r.twDark}, px=${r.twilightGlowPx})`);
      assert(r.soapW === 16 && r.soapH === 16, `soap icon must be 16x16, got ${r.soapW}x${r.soapH}`);
      assert.deepStrictEqual(r.weakArt, [], `Weak food/icon entries: ${JSON.stringify(r.weakArt)}`);
      return {
        zhukPort: `${r.zhukPortW}x${r.zhukPortH}`, mosqPupilSplit: r.mosqPupilSplit,
        twilightGlowPx: r.twilightGlowPx, foods: r.foodCount, icons: r.iconCount,
      };
    });

    if (SAVE_SHOTS) {
      await check('5. Generate 4 visual contact sheets at 402x874 in /tmp/abibyan_v131_qa/', async () => {
        const sheets = await page.evaluate(async () => {
          const { DATA, FART, DUCKS, ROOMS, UI, ART, GAME, HOME, DASHA, APP } = window.__game;
          const loadImg = (src) => new Promise((res, rej) => {
            const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img load fail')); im.src = src;
          });
          const makeGrid = (title, cols, cellW, cellH, items, drawFn, bg = '#181820') => {
            const rows = Math.ceil(items.length / cols);
            const W = Math.max(402, cols * cellW + 16), H = rows * cellH + 34;
            const c = document.createElement('canvas'); c.width = W; c.height = H;
            const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
            x.fillStyle = bg; x.fillRect(0, 0, W, H);
            x.fillStyle = '#ffd978'; x.font = 'bold 11px monospace'; x.fillText(title, 8, 17);
            items.forEach((it, idx) => {
              const cx = 8 + (idx % cols) * cellW, cy = 26 + Math.floor(idx / cols) * cellH;
              x.strokeStyle = '#343648'; x.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);
              drawFn(x, it, cx, cy, cellW, cellH);
            });
            return c.toDataURL('image/png');
          };

          // Sheet 1: 10 stages (brows), eyes (open/wide/sad), 9 sets normal & skuf, outfitThumbs
          const s1 = [];
          for (let k = 0; k < 10; k++) s1.push({ kind: 'age', k });
          for (const em of ['open', 'wide', 'sad']) s1.push({ kind: 'eye', em });
          for (const sid of Object.keys(DATA.SETS || {})) {
            s1.push({ kind: 'set', sid, f: 0 });
            s1.push({ kind: 'set', sid, f: 0.45 });
          }
          GAME.S.outfits = [
            { id: 'of1', name: 'TopHat', wear: { hat: 'tophat', glasses: 'sun', top: 'tux', bottom: 'pants', feet: 'shoes' } },
            { id: 'of2', name: 'Bday', wear: { hat: 'bday_hat', top: 'hoodie', bottom: 'sweats', neck: 'bowtie', feet: 'sneakers' } },
            { id: 'of3', name: 'Royal', wear: { hat: 'crown', top: 'royal_robe', bottom: 'royal_pants', feet: 'golden_boots' } },
          ];
          UI.openWardrobe('outfits');
          const ofImgs = [];
          for (const el of document.querySelectorAll('#sheet .outfit-prev')) {
            if (el.src && el.src.startsWith('data:image/png')) ofImgs.push(await loadImg(el.src));
          }
          UI.closeSheet();
          ofImgs.forEach((im, idx) => s1.push({ kind: 'outfit', im, idx }));

          const sheet1 = makeGrid('v131 Sheet 1: 10 Stages, Eyes, 9 Sets (Normal & Skuf) & outfitThumbs', 7, 86, 108, s1, (x, it, cx, cy, cw, ch) => {
            if (it.kind === 'outfit') {
              x.fillStyle = '#fff4dc'; x.fillRect(cx + 4, cy + 4, cw - 8, ch - 18);
              x.drawImage(it.im, 0, 0, it.im.width, it.im.height, cx + Math.round((cw - 48) / 2), cy + Math.round((ch - 14 - 56) / 2), 48, 56);
              x.fillStyle = '#ddd'; x.font = '9px monospace'; x.fillText('outfit#' + it.idx, cx + 3, cy + ch - 4);
              return;
            }
            let sp, lab = '';
            if (it.kind === 'age') {
              sp = MONKEY.compose({ age: it.k * 0.1, eyes: { mode: 'sad', brow: -1 }, noStubble: 1 }); lab = 'age ' + it.k;
            } else if (it.kind === 'eye') {
              sp = MONKEY.compose({ age: 0.7, eyes: { mode: it.em, brow: it.em === 'sad' ? -1 : 0 }, noStubble: 1 }); lab = 'eye:' + it.em;
            } else {
              const st = DATA.SETS[it.sid];
              sp = MONKEY.compose({ age: 0.8, f: it.f, cloth: st.req || {}, eyes: { mode: 'open' }, noStubble: 1 });
              lab = it.sid + (it.f > 0 ? ' skuf' : '');
            }
            x.drawImage(sp.cv, Math.round(cx + cw / 2 - sp.ox), Math.round(cy + ch - 14 - sp.oy));
            x.fillStyle = '#ddd'; x.font = '9px monospace'; x.fillText(lab.slice(0, 13), cx + 3, cy + ch - 3);
          });

          // Sheet 2: All 51 clothes (+glasses + dirt) + 51 clothThumbs
          const cIds = Object.keys(DATA.CLOTHES);
          const thumbMap = {};
          for (const sl of Object.keys(DATA.SLOTS)) {
            UI.openWardrobe(sl);
            for (const card of document.querySelectorAll('#sheet .card')) {
              const id = card.getAttribute('data-id'), img = card.querySelector('img');
              if (id && img && img.src.startsWith('data:image/png')) thumbMap[id] = await loadImg(img.src);
            }
          }
          UI.closeSheet();
          const s2 = [];
          for (const id of cIds) s2.push({ kind: 'wear', id });
          for (const id of cIds) s2.push({ kind: 'thumb', id, im: thumbMap[id] });
          const sheet2 = makeGrid('v131 Sheet 2: All 51 Clothes (+glasses/dirt) & All 51 clothThumbs', 10, 74, 86, s2, (x, it, cx, cy, cw, ch) => {
            if (it.kind === 'wear') {
              const C = DATA.CLOTHES[it.id], cl = { [C.slot]: it.id };
              if (C.slot === 'hat') cl.glasses = 'sun';
              const dirty = (it.id === 'scarf' || it.id === 'cape' || it.id === 'halo') ? { [C.slot]: 3 } : null;
              const sp = MONKEY.compose({ s: 0.68, age: it.id === 'bonnet' ? 0.1 : 0.7, cloth: cl, cDirt: dirty, eyes: { mode: 'open' }, noStubble: 1 });
              x.drawImage(sp.cv, Math.round(cx + cw / 2 - sp.ox), Math.round(cy + ch - 13 - sp.oy));
              x.fillStyle = '#ddd'; x.font = '8px monospace'; x.fillText(it.id.slice(0, 12), cx + 2, cy + ch - 3);
            } else {
              x.fillStyle = '#fff4dc'; x.fillRect(cx + 5, cy + 5, 64, 64);
              if (it.im) x.drawImage(it.im, 0, 0, 32, 32, cx + 5, cy + 5, 64, 64);
              x.fillStyle = '#9fe'; x.font = '8px monospace'; x.fillText(('th:' + it.id).slice(0, 12), cx + 2, cy + ch - 3);
            }
          });

          // Sheet 3: Friends, Pillows, Ducks & Dasha Box + Cake live canvas crops
          const snapScene = (fn) => {
            fn();
            APP.advance(60);
            const gc = document.getElementById('c') || document.querySelector('canvas');
            const copy = document.createElement('canvas'); copy.width = gc.width; copy.height = gc.height;
            copy.getContext('2d').drawImage(gc, 0, 0);
            return copy;
          };
          const prevRoom = HOME.room;
          const boxCv = snapScene(() => { HOME.goTo('zal', true); if (DASHA.giftStart) DASHA.giftStart(); APP.advance(120); });
          const cakeCv = snapScene(() => { if (DASHA.cakeStart) DASHA.cakeStart(); APP.advance(120); });
          HOME.goTo(prevRoom, true);
          while (UI.hasModal()) UI.closeModal();

          const zPortImg = await loadImg(FART.portrait('zhuk'));
          const s3 = [
            { t: 'f', id: 'monty', o: { pose: 'idle' }, l: 'monty idle' },
            { t: 'f', id: 'monty', o: { pose: 'happy' }, l: 'monty happy' },
            { t: 'f', id: 'mosq', o: { fz: 1, pose: 'idle' }, l: 'mosq fat' },
            { t: 'f', id: 'mosq', o: { pose: 'groomAnt' }, l: 'mosq groom' },
            { t: 'f', id: 'mosq', o: { pose: 'sulky' }, l: 'mosq sulky' },
            { t: 'f', id: 'zhuk', o: { pose: 'idle' }, l: 'zhuk idle' },
            { t: 'f', id: 'zhuk', o: { pose: 'sleep' }, l: 'zhuk sleep' },
            { t: 'f', id: 'zhuk', o: { pose: 'sulky' }, l: 'zhuk sulky' },
            { t: 'img', im: zPortImg, l: 'zhuk k:3 port' },
            { t: 'f', id: 'pusya', o: { pose: 'idle' }, l: 'pusya idle', bg: '#101018' },
            { t: 'f', id: 'pusya', o: { pose: 'arch' }, l: 'pusya arch', bg: '#101018' },
            { t: 'f', id: 'pusya', o: { pose: 'groom' }, l: 'pusya groom', bg: '#101018' },
            { t: 'f', id: 'carrot', o: { lie: 1, mood: 'idle' }, l: 'carrot lie' },
            { t: 'f', id: 'pepper', o: { lie: 1, mood: 'sleep' }, l: 'pepper sleep' },
            { t: 'duck', tp: 'papa', ph: 2, l: 'papa ph2' },
            { t: 'duck', tp: 'mama', ph: 2, l: 'mama ph2' },
            { t: 'duck', tp: 'kid', ph: 2, l: 'kid ph2' },
            { t: 'duck', tp: 'kid2', ph: 2, l: 'kid2 ph2' },
            { t: 'duck', tp: 'lash', ph: 2, l: 'lash ph2' },
            { t: 'scene', cv: boxCv, l: 'dasha box' },
            { t: 'scene', cv: cakeCv, l: 'dasha cake' },
          ];
          const sheet3 = makeGrid('v131 Sheet 3: Friends, Pillows, Ducks ph2 & Dasha Box/Cake', 5, 114, 114, s3, (x, it, cx, cy, cw, ch) => {
            if (it.bg) { x.fillStyle = it.bg; x.fillRect(cx + 2, cy + 2, cw - 4, ch - 16); }
            if (it.t === 'f') {
              const e = FART.sprite(it.id, { ...it.o, scale: 1 });
              const sc = Math.min(2, Math.floor(92 / Math.max(e.w, e.h)) || 1);
              x.drawImage(e.cv, 0, 0, e.w, e.h, cx + Math.round((cw - e.w * sc) / 2), cy + Math.round((ch - 14 - e.h * sc) / 2), e.w * sc, e.h * sc);
            } else if (it.t === 'img') {
              x.drawImage(it.im, 0, 0, it.im.width, it.im.height, cx + Math.round((cw - it.im.width) / 2), cy + Math.round((ch - 14 - it.im.height) / 2), it.im.width, it.im.height);
            } else if (it.t === 'duck') {
              const cv = DUCKS.sprite(it.tp, it.ph, -1, false);
              x.drawImage(cv, 0, 0, cv.width, cv.height, cx + Math.round((cw - cv.width * 3) / 2), cy + Math.round((ch - 14 - cv.height * 3) / 2), cv.width * 3, cv.height * 3);
            } else if (it.t === 'scene') {
              x.drawImage(it.cv, 0, Math.round(it.cv.height * 0.35), it.cv.width, Math.round(it.cv.height * 0.65), cx + 4, cy + 4, cw - 8, ch - 18);
            }
            x.fillStyle = '#ddd'; x.font = '9px monospace'; x.fillText(it.l, cx + 3, cy + ch - 3);
          });

          // Sheet 4: All 22 foods + 42 icons (on cream) + ALL room/tech shop thumbnails
          const s4 = [];
          for (const fk of Object.keys(ART.FOOD_ART)) s4.push({ kind: 'art', cv: ART.food(fk), l: 'f:' + fk, cream: 1 });
          for (const ik of Object.keys(ART.ICON_ART)) s4.push({ kind: 'art', cv: ART.icon(ik), l: 'i:' + ik, cream: 1 });
          const seenShop = new Set();
          for (const tab of [['home', 'zal'], ['home', 'kitchen'], ['home', 'bath'], ['home', 'hall'], ['home', 'balcony'], ['tech', null]]) {
            UI.openShop(tab[0], tab[1]);
            for (const card of document.querySelectorAll('#sheet .card')) {
              const id = card.getAttribute('data-id') || card.textContent.trim().slice(0, 8);
              const img = card.querySelector('img');
              if (id && img && img.src.startsWith('data:image/png') && !seenShop.has(id)) {
                seenShop.add(id);
                s4.push({ kind: 'shop', im: await loadImg(img.src), l: 's:' + id, cream: 1 });
              }
            }
          }
          UI.closeSheet();
          const sheet4 = makeGrid('v131 Sheet 4: 22 Foods + 42 Icons + Shop Thumbs (on #fff4dc)', 10, 68, 72, s4, (x, it, cx, cy, cw, ch) => {
            if (it.cream) { x.fillStyle = '#fff4dc'; x.fillRect(cx + 4, cy + 4, cw - 8, ch - 16); }
            if (it.kind === 'art') {
              const k = Math.max(1, Math.min(3, Math.floor(48 / Math.max(it.cv.width, it.cv.height))));
              const dw = it.cv.width * k, dh = it.cv.height * k;
              x.drawImage(it.cv, 0, 0, it.cv.width, it.cv.height, cx + Math.round((cw - dw) / 2), cy + Math.round((ch - 14 - dh) / 2), dw, dh);
            } else {
              x.drawImage(it.im, 0, 0, it.im.width, it.im.height, cx + Math.round((cw - 48) / 2), cy + Math.round((ch - 14 - 48) / 2), 48, 48);
            }
            x.fillStyle = '#ddd'; x.font = '8px monospace'; x.fillText(it.l.slice(0, 11), cx + 2, cy + ch - 3);
          });

          return { sheet1, sheet2, sheet3, sheet4 };
        });

        for (const [k, uri] of Object.entries(sheets)) {
          const b64 = uri.replace(/^data:image\/png;base64,/, '');
          const name = k === 'sheet1' ? 'sheet1_abibyan_sets.png'
            : k === 'sheet2' ? 'sheet2_wardrobe_51.png'
            : k === 'sheet3' ? 'sheet3_friends_ducks_dasha.png'
            : 'sheet4_icons_shop.png';
          fs.writeFileSync(path.join(QA_DIR, name), Buffer.from(b64, 'base64'));
        }
        return { saved: 4, dir: QA_DIR };
      });
    }

    assert.deepStrictEqual(errors, [], 'Zero console/page errors allowed');
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nverify_v131_wave2: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
