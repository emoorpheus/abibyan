'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v119_qa';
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

  console.log('=== v119 WAVE 2 + RARITY + DIRTY STATS VERIFICATION AT 402x874 ===');
  try {
    // 1. Static invariants & rarity catalog completeness
    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
        dreamcatcher: true, poster: true, nightlight: true, commode_fan: true, commode_cand: true,
        commode_clock: true, commode_jewel: true, micro: true, kettle: true, cactus: true, wall_clock: true,
        washer: true, duck: true, bathmat: true, router: true, linux: 'minipc', vacuum: 'mijia',
        soundbar: true, switch2: true, ps5: true,
      };
      const owned = {}; for (const k in items) owned[k] = 1;
      const ownedC = {};
      for (const k of [
        'headband', 'sweats', 'medal', 'sneakers', 'cap', 'sun', 'leather', 'cargo',
        'hoodie', 'scarf', 'slippers', 'crown', 'royal_robe', 'royal_pants', 'golden_boots',
        'tank', 'tshirt', 'bday_hat', 'diamond_chain', 'cape', 'kimono', 'viking', 'fedora',
      ]) ownedC[k] = 1;
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
        lvl: 15, xp: 40, kg: 6.2, room: 'zal', light: true, tut: 99, phone: true,
        st: { food: 90, fun: 90, energy: 95, clean: 95 },
        grow: { pts: 300, days: 20, stage: 4 },
        home: { items, wall: 'w0', floor: 'f0', zalSpots: true, balLight: true, balLightBot: true },
        owned, ownedC,
        wear: { hat: 'headband', glasses: 'sun', top: 'hoodie', bottom: 'sweats', neck: 'medal', feet: 'sneakers' },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
        daily: { last: '2026-12-15', streak: 5 },
        inv: { banana: 5, apple: 3 },
        stats: { fed: 20, levels: 10 },
        best: { catch: 5, super: 4, race: 4, space: 3 },
        ach: { first_meal: 1 },
        friends: { pusya: { fp: 60, md: 90 }, monty: { fp: 60, md: 90 }, mosq: { fp: 60, md: 90 }, zhuk: { fp: 60, md: 90 } },
        sound: false,
      }));
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    await page.evaluate(() => { const { UI } = window.__game; while (UI.hasModal()) UI.closeModal(); });

    await check('1. Static invariants & 5-tier RPG rarity catalog completeness', async () => {
      const srcFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
      let rotCount = 0;
      for (const f of srcFiles) {
        const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        const m = txt.match(/\.rotate\(/g);
        if (m) rotCount += m.length;
      }
      assert.strictEqual(rotCount, 0, 'Zero .rotate( calls allowed in src/');
      const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
      assert(swTxt.includes("CACHE = 'abibyan-v120-"), 'sw.js CACHE must be v120');

      const cat = await page.evaluate(() => {
        const { DATA } = window.__game;
        const valid = ['common', 'set', 'blue', 'yellow', 'orange'];
        const badCloth = [], badDecor = [], badUp = [], badSet = [];
        for (const id in DATA.CLOTHES) {
          const r = DATA.itemRarity('cloth', id);
          if (!valid.includes(r)) badCloth.push(id);
          if (DATA.ITEM_SET[id] && r !== 'set') badSet.push(id);
        }
        for (const id in DATA.DECOR) {
          const r = DATA.itemRarity('decor', id);
          if (!valid.includes(r) || r === 'set') badDecor.push(id);
        }
        for (const uk in DATA.UPGRADES) {
          for (const st of DATA.UPGRADES[uk].steps) {
            if (st.none) continue;
            const r = DATA.itemRarity('up', st);
            if (!valid.includes(r) || r === 'set') badUp.push(uk + ':' + st.v);
          }
        }
        return {
          clothCount: Object.keys(DATA.CLOTHES).length,
          setItemsCount: Object.keys(DATA.ITEM_SET).length,
          decorCount: Object.keys(DATA.DECOR).length,
          badCloth, badDecor, badUp, badSet,
          phoneRar: DATA.itemRarity('phone'),
        };
      });
      assert.deepStrictEqual(cat.badCloth, []);
      assert.deepStrictEqual(cat.badDecor, []);
      assert.deepStrictEqual(cat.badUp, []);
      assert.deepStrictEqual(cat.badSet, []);
      assert.strictEqual(cat.clothCount, 51);
      assert.strictEqual(cat.setItemsCount, 31);
      assert.strictEqual(cat.phoneRar, 'common');
      return cat;
    });

    // 2. Dirty clothes give 0 stats & deactivate Set bonus until washed
    await check('2. Dirty clothes give 0 stats and break Set bonus until washed', async () => {
      const res = await page.evaluate(() => {
        const { GAME } = window.__game;
        GAME.washClothes();
        GAME.wearSet('sport'); // headband, sweats, medal, sneakers (4/4)
        const bClean = GAME.bonuses();
        const coinClean = bClean.vals.gameCoins;
        const easeClean = bClean.vals.gameEase;
        const sportClean = bClean.sets.sport;

        // Soil 1 piece ('medal' -> gives +0.03 gameCoins and breaks 4/4 set tier +0.03 gameEase)
        GAME.soilCloth('medal', 80);
        const bDirty1 = GAME.bonuses();
        const coinDirty1 = bDirty1.vals.gameCoins;
        const easeDirty1 = bDirty1.vals.gameEase;
        const sportDirty1 = bDirty1.sets.sport;
        const dirtyWornCount = bDirty1.dirtyWorn.length;

        // Wash all clothes -> stats & 4/4 Set bonus must return identically
        GAME.washClothes();
        const bRestored = GAME.bonuses();
        return {
          coinClean, easeClean, sportClean,
          coinDirty1, easeDirty1, sportDirty1, dirtyWornCount,
          coinRestored: bRestored.vals.gameCoins,
          easeRestored: bRestored.vals.gameEase,
          sportRestored: bRestored.sets.sport,
        };
      });
      assert(res.coinClean > res.coinDirty1, `Soiling medal must reduce gameCoins (${res.coinClean} -> ${res.coinDirty1})`);
      assert(res.easeClean > res.easeDirty1, `Soiling 1/4 sport piece must drop 4/4 Set gameEase (${res.easeClean} -> ${res.easeDirty1})`);
      assert.strictEqual(res.sportClean.worn, 4);
      assert.strictEqual(res.sportDirty1.worn, 3);
      assert.strictEqual(res.sportDirty1.dirtyCount, 1);
      assert.strictEqual(res.dirtyWornCount, 1);
      assert.strictEqual(res.coinRestored, res.coinClean);
      assert.strictEqual(res.easeRestored, res.easeClean);
      assert.strictEqual(res.sportRestored.worn, 4);
      return res;
    });

    // 3. UI 402x874: Rarity colors, dirty-off perk, Sets dirty badge, Profile warning
    await check('3. UI 402x874: 5 rarity tiers, dirty-off perk, Sets & Profile warning, >= 4 visible cards', async () => {
      // Soil headband (worn in 'hat' tab) and check Wardrobe 'hat'
      await page.evaluate(() => {
        const { GAME, UI, APP } = window.__game;
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
        GAME.wearSet('sport');
        GAME.soilCloth('headband', 80);
        UI.openWardrobe('hat');
        for (let i = 0; i < 8; i++) APP.advance(80);
      });
      await page.waitForTimeout(280);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v119_wardrobe_rarities_dirty.png') });
      const wardHat = await page.evaluate(() => {
        const sb = document.getElementById('sh-body'), sbr = sb.getBoundingClientRect();
        const cards = [...sb.querySelectorAll('.card')];
        const visibleCards = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.top >= sbr.top - 2 && r.top < sbr.bottom - 24; }).length;
        const classes = ['rar-common', 'rar-set', 'rar-blue', 'rar-yellow', 'rar-orange'].filter((cls) => !!sb.querySelector('.' + cls));
        const dirtyOff = sb.querySelector('.perk.dirty-off');
        const dtag = sb.querySelector('.dtag');
        return { visibleCards, classes, hasDirtyOff: !!dirtyOff, dtagText: dtag ? dtag.textContent : '', ovf: sb.scrollWidth > sb.clientWidth + 1 };
      });
      assert(wardHat.visibleCards >= 4, 'Wardrobe must keep >= 4 visible cards (2 rows), got ' + wardHat.visibleCards);
      assert.strictEqual(wardHat.classes.length, 5, 'Wardrobe hat tab must show all 5 rarity classes: ' + JSON.stringify(wardHat.classes));
      assert.strictEqual(wardHat.hasDirtyOff, true, 'Dirty worn card must show .perk.dirty-off');
      assert(wardHat.dtagText.includes('0 стат'), 'Dirty badge must explain 0 stats');
      assert.strictEqual(wardHat.ovf, false);

      // Wardrobe Sets tab
      await page.evaluate(() => { window.__game.UI.openWardrobe('sets'); });
      await page.waitForTimeout(260);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v119_wardrobe_sets.png') });
      const wardSets = await page.evaluate(() => {
        const sb = document.getElementById('sh-body');
        return {
          hasDirtyPiece: !!sb.querySelector('.set-piece.dirty'),
          hasSetRar: !!sb.querySelector('.set-head b.rar-set'),
          ovf: sb.scrollWidth > sb.clientWidth + 1,
        };
      });
      assert.strictEqual(wardSets.hasDirtyPiece, true);
      assert.strictEqual(wardSets.hasSetRar, true);
      assert.strictEqual(wardSets.ovf, false);

      // Shop Tech & Home tabs
      await page.evaluate(() => { window.__game.UI.openShop('tech'); });
      await page.waitForTimeout(260);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v119_shop_tech_rarities.png') });
      const shopTech = await page.evaluate(() => {
        const sb = document.getElementById('sh-body');
        return {
          hasCommon: !!sb.querySelector('.rar-common'),
          hasYellow: !!sb.querySelector('.rar-yellow'),
          hasOrange: !!sb.querySelector('.rar-orange'),
          ovf: sb.scrollWidth > sb.clientWidth + 1,
        };
      });
      assert(shopTech.hasCommon && shopTech.hasYellow && shopTech.hasOrange, 'Shop tech must display rarity nameplates');
      assert.strictEqual(shopTech.ovf, false);

      await page.evaluate(() => { window.__game.UI.openShop('home', 'balcony'); });
      await page.waitForTimeout(260);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v119_shop_home_rarities.png') });

      // Profile with dirty warning
      await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.UI.openProfile(); });
      await page.waitForTimeout(200);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v119_profile_dirty_warn.png') });
      const prof = await page.evaluate(() => {
        const m = document.querySelector('#modal .mbox');
        return { hasWarn: !!m.querySelector('.bdirty-warn'), ovf: m.scrollWidth > m.clientWidth + 1 };
      });
      await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.GAME.washClothes(); });
      assert.strictEqual(prof.hasWarn, true, 'Profile must display dirty clothes bonus suspension warning');
      assert.strictEqual(prof.ovf, false);
      return { wardHat, wardSets, shopTech, prof };
    });

    // 4. Pixel-level checks for Wave 2 sprite upgrades (friends_art, monkey, items)
    await check('4. Wave 2 sprites: Moskit sleep eyes, Monty poses, bday_hat clear of eyes, cape behind legs, Skinny silhouette, 15 items', async () => {
      const spr = await page.evaluate(() => {
        const hashCv = (cv) => {
          const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
          let h = 2166136261;
          for (let i = 0; i < d.length; i += 4) h = Math.imul(h ^ d[i] ^ (d[i + 1] << 1) ^ (d[i + 2] << 2), 16777619) >>> 0;
          return h;
        };
        // Moskit sleep vs idle eyes (check eye region y=4..7, x=8..16 in mosqPx 25x26)
        const mosqIdle = FART.sprite('mosq', { pose: 'idle' });
        const mosqSleep = FART.sprite('mosq', { pose: 'sleep' });
        const eyeWhites = (cv) => {
          const d = cv.getContext('2d').getImageData(8, 4, 9, 4).data;
          let w = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] > 230 && d[i + 2] > 220) w++;
          return w;
        };
        const mosqIdleW = eyeWhites(mosqIdle.cv), mosqSleepW = eyeWhites(mosqSleep.cv);

        // Monty 5 distinct pose hashes
        const montyHashes = ['idle', 'happy', 'walk', 'sleep', 'sulky'].map((pose) => hashCv(FART.sprite('monty', { pose, f: 1 }).cv));
        const montyUniq = new Set(montyHashes).size;

        // bday_hat must have 0 bright yellow tie pixels inside eye rects
        const bday = MONKEY.compose({ s: 1, cloth: { hat: 'bday_hat' }, eyes: { mode: 'open' } });
        const bctx = bday.cv.getContext('2d');
        const eyeBox = (cx, cy) => {
          const d = bctx.getImageData(Math.round(bday.ox + cx - 3), Math.round(bday.oy + cy - 2), 6, 5).data;
          let yel = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 220 && d[i + 1] > 175 && d[i + 2] < 100) yel++;
          return yel;
        };
        const bdayEyeYellow = eyeBox(-5, -68) + eyeBox(5, -68);

        // Skinny (f=0) vs Normal (f=0.3) torso width at y = oy - 35
        const sk = MONKEY.compose({ s: 1, f: 0, cloth: {} });
        const nm = MONKEY.compose({ s: 1, f: 0.3, cloth: {} });
        const rowW = (sp, my) => {
          const d = sp.cv.getContext('2d').getImageData(0, Math.round(sp.oy + my), sp.cv.width, 1).data;
          let c = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) c++;
          return c;
        };
        const skinnyW = rowW(sk, -35), normalW = rowW(nm, -35);

        // Cape behind legs: compare bare legs at (ox-9, oy-12) vs cape legs
        const capeSp = MONKEY.compose({ s: 1, f: 0.2, cloth: { neck: 'cape' } });
        const legPx = capeSp.cv.getContext('2d').getImageData(Math.round(capeSp.ox - 8), Math.round(capeSp.oy - 14), 1, 1).data;
        const capeNotOverLeg = !(legPx[0] > 140 && legPx[1] < 50 && legPx[2] < 65);

        // 15 remastered items.js non-empty & multi-color
        const foods = ['pelmeni', 'doshirak', 'shawarma', 'coffee', 'energy'];
        const icons = ['heart', 'energy', 'star', 'moon', 'note', 'soap', 'scale', 'fun', 'can', 'tsypa'];
        const uniqCols = (cv) => {
          const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, s = new Set();
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
          return s.size;
        };
        const minCols = Math.min(...foods.map((id) => uniqCols(ART.food(id))), ...icons.map((id) => uniqCols(ART.icon(id))));

        return { mosqIdleW, mosqSleepW, montyUniq, bdayEyeYellow, skinnyW, normalW, capeNotOverLeg, minCols };
      });
      assert(spr.mosqIdleW >= 12 && spr.mosqSleepW === 0, 'Moskit sleep must close eyes: ' + JSON.stringify(spr));
      assert.strictEqual(spr.montyUniq, 5, 'Monty must have 5 visually distinct poses');
      assert.strictEqual(spr.bdayEyeYellow, 0, 'bday_hat ties must NOT cross eyes');
      assert(spr.skinnyW < spr.normalW, `Skinny width (${spr.skinnyW}) must be < Normal (${spr.normalW})`);
      assert.strictEqual(spr.capeNotOverLeg, true, 'Cape must render behind legs, not in front');
      assert(spr.minCols >= 4, 'All 15 remastered icons/foods must use >= 4 distinct colors');
      return spr;
    });

    // 5. Render contact sheets for visual QA when SAVE_SHOTS=1
    if (SAVE_SHOTS) {
      await page.evaluate(() => {
        const makeSheet = (id, cells, cols, cellW, cellH) => {
          const rows = Math.ceil(cells.length / cols);
          const cv = document.createElement('canvas');
          cv.width = cols * cellW; cv.height = rows * cellH;
          const x = cv.getContext('2d');
          x.imageSmoothingEnabled = false;
          x.fillStyle = '#241c2a'; x.fillRect(0, 0, cv.width, cv.height);
          cells.forEach(([label, src, sc], idx) => {
            const c = idx % cols, r = Math.floor(idx / cols), x0 = c * cellW, y0 = r * cellH;
            x.fillStyle = (c + r) % 2 ? '#2e2436' : '#281f30';
            x.fillRect(x0 + 2, y0 + 2, cellW - 4, cellH - 4);
            const dw = Math.round(src.width * sc), dh = Math.round(src.height * sc);
            x.drawImage(src, Math.round(x0 + (cellW - dw) / 2), Math.round(y0 + cellH - dh - 18), dw, dh);
            x.fillStyle = '#f4e8d6'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
            x.fillText(label, x0 + cellW / 2, y0 + cellH - 5);
          });
          window.__qaSheets = window.__qaSheets || {};
          window.__qaSheets[id] = cv.toDataURL('image/png');
        };
        // Friends poses grid
        const fCells = [];
        for (const fid of ['pusya', 'monty', 'mosq', 'zhuk']) {
          for (const pose of ['idle', 'happy', 'sleep', 'sulky', 'walk']) {
            const sp = FART.sprite(fid, { pose, f: 1 });
            fCells.push([fid + ':' + pose, sp.cv, fid === 'mosq' ? 2.5 : fid === 'zhuk' ? 3.5 : 2]);
          }
        }
        makeSheet('v119_friends_poses.png', fCells, 5, 130, 130);

        // Remastered clothes + cape + skinny
        const cItems = [
          ['f=0 Skinny', { f: 0, cloth: {} }],
          ['f=0.3 Norm', { f: 0.3, cloth: {} }],
          ['bday_hat', { cloth: { hat: 'bday_hat' } }],
          ['bonnet', { age: 0.1, cloth: { hat: 'bonnet' } }],
          ['headphones', { cloth: { hat: 'headphones' } }],
          ['halo', { cloth: { hat: 'halo' } }],
          ['sun+tshirt', { cloth: { glasses: 'sun', top: 'tshirt' } }],
          ['aviator+tank', { cloth: { glasses: 'aviator', top: 'tank' } }],
          ['round+foncor', { cloth: { glasses: 'round', top: 'foncor_hoodie' } }],
          ['monocle+medal', { cloth: { glasses: 'monocle', neck: 'medal' } }],
          ['cyber set', { cloth: { glasses: 'cyber_visor', top: 'cyber_jacket', feet: 'cyber_boots' } }],
          ['royal+cape', { cloth: { hat: 'crown', top: 'royal_robe', neck: 'cape', feet: 'golden_boots' } }],
          ['kimono+chain', { cloth: { top: 'kimono', neck: 'diamond_chain', bottom: 'cargo', feet: 'keds' } }],
          ['shorts+sneak', { cloth: { top: 'hawaii', bottom: 'shorts', feet: 'sneakers' } }],
          ['slippers', { cloth: { top: 'hoodie', neck: 'scarf', feet: 'slippers' } }],
        ];
        const mCells = cItems.map(([lbl, opts]) => [lbl, MONKEY.compose(Object.assign({ s: 1, f: 0.2, eyes: { mode: 'open' } }, opts)).cv, 1.3]);
        makeSheet('v119_clothes_remaster.png', mCells, 5, 180, 210);

        // 15 remastered icons + foods
        const iCells = [
          ...['pelmeni', 'doshirak', 'shawarma', 'coffee', 'energy'].map((id) => ['f:' + id, ART.food(id), 4]),
          ...['heart', 'energy', 'star', 'moon', 'note', 'soap', 'scale', 'fun', 'can', 'tsypa'].map((id) => ['i:' + id, ART.icon(id), 5]),
        ];
        makeSheet('v119_icons_foods_remaster.png', iCells, 5, 110, 110);
      });
      const sheets = await page.evaluate(() => window.__qaSheets);
      for (const [name, dataUrl] of Object.entries(sheets)) {
        fs.writeFileSync(path.join(QA_DIR, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
      }
      // Dasha party decor + gift box
      await page.evaluate(() => {
        const { HOME, DASHA, APP } = window.__game;
        HOME.goTo('zal', true);
        DASHA.openParty && DASHA.openParty();
        for (let i = 0; i < 4; i++) APP.advance(80);
      });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(QA_DIR, 'v119_dasha_decor.png') });
    }

    assert.strictEqual(errors.length, 0, 'Console/page errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`verify_v119_wave2: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
