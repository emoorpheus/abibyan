'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v113_qa';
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
  console.log('=== v113 VERIFICATION AT 402x874 ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    await check('1. Static pixel-art invariants (ducks zero rotate/scale, no tex:3 mesh on bath glass or balcony chair)', async () => {
      const ducks = fs.readFileSync(path.join(ROOT, 'src/ducks.js'), 'utf8');
      const bath = fs.readFileSync(path.join(ROOT, 'src/bath.js'), 'utf8');
      const bal = fs.readFileSync(path.join(ROOT, 'src/balcony.js'), 'utf8');
      assert(!ducks.includes('rotate(') && !ducks.includes('.scale('), 'ducks.js must have zero rotate() or .scale() mixel calls');
      assert(bath.includes("bGlass', '#333e4c', 0"), 'bath.js bGlass must not use tex: 3 checkerboard');
      assert(bal.includes("bChMesh', '#2a2a32', 0"), 'balcony.js bChMesh must not use tex: 3 mesh');
      return { ducksClean: true, bathGlassClean: true, balChairClean: true };
    });

    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.addInitScript(() => {
      const items = {
        tv: 'lg', pc: 'tower', soundbar: true, switch2: true, ps5: true, guitar: true,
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
        v: 1, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 1844,
        totalCoins: 5000, lvl: 12, xp: 45, kg: 6.2, room: 'zal', light: true, tut: 99,
        st: { food: 82, fun: 88, energy: 78, clean: 92 },
        grow: { pts: 240, days: 20, stage: 2 },
        home: { items, wall: 'w0', floor: 'f0', zalSpots: true, balLight: true, balLightBot: true },
        owned: Object.keys(items).reduce((o, k) => (o[k] = 1, o), {}),
        ownedC: { cap: 1, sailor: 1, jeans: 1, sneakers: 1, tophat: 1, tux: 1, shades: 1, bowtie: 1, boots: 1, hoodie: 1, crown: 1, scarf: 1, shorts: 1, beanie: 1, specs: 1 },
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
        gags: {}, rtHint: 1,
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(save));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.UI);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);

    await check('2. Speech bubble clamping prevents right/left viewport overflow', async () => {
      const res = await page.evaluate(() => {
        const { UI } = window.__game;
        const vw = window.innerWidth;
        const checkAt = (txt, x) => {
          UI.bubble(txt, x, 190, 4000);
          const b = document.querySelector('#fx .bubble');
          const r = b.getBoundingClientRect();
          return { left: Math.round(r.left), right: Math.round(r.right), vw };
        };
        const rightRes = checkAt('Жу... Только тихо-тихо, ни звука!', 172);
        const leftRes = checkAt('Жу... Только тихо-тихо, ни звука!', 10);
        UI.hideBubble();
        return { rightRes, leftRes };
      });
      assert(res.rightRes.right <= res.rightRes.vw - 1, 'Right-edge bubble overflowed: ' + JSON.stringify(res.rightRes));
      assert(res.leftRes.left >= 1, 'Left-edge bubble overflowed: ' + JSON.stringify(res.leftRes));
      return res;
    });

    await check('3. Soft Night OLED HUD toggles cleanly & preserves safe-area geometry', async () => {
      const res = await page.evaluate(() => {
        const { HOME, ROOMS } = window.__game;
        const ui = document.getElementById('ui');
        ROOMS.setClock(23.0);
        HOME.goTo('kitchen', true);
        HOME.setRoomLight('kitchen', true);
        const litDark = ui.classList.contains('hud-dark');
        HOME.setRoomLight('kitchen', false);
        const offDark = ui.classList.contains('hud-dark');
        const diTop = Math.round(document.getElementById('h-di').getBoundingClientRect().top);
        const barBot = Math.round(window.innerHeight - document.getElementById('bar').getBoundingClientRect().bottom);
        HOME.setRoomLight('kitchen', true);
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        return { litDark, offDark, diTop, barBot };
      });
      assert.strictEqual(res.litDark, false, 'Lit kitchen must NOT have hud-dark');
      assert.strictEqual(res.offDark, true, 'Dark kitchen MUST have hud-dark');
      assert(res.barBot >= 6, 'Bottom bar safe-area preserved');
      return res;
    });

    await check('4. 120Hz composite-only progress bars use transform scaleX/scaleY', async () => {
      const res = await page.evaluate(() => {
        const cs = (sel) => getComputedStyle(document.querySelector(sel));
        const xp = cs('#h-xp i');
        const st = cs('#s-food .f');
        const xpInline = document.getElementById('h-xp').firstChild.style.transform;
        const stInline = document.getElementById('s-food').firstChild.style.transform;
        return { xpProp: xp.transitionProperty, stProp: st.transitionProperty, xpInline, stInline };
      });
      assert(res.xpProp.includes('transform'), 'XP bar transition must use transform, got ' + res.xpProp);
      assert(res.stProp.includes('transform'), 'Stat bar transition must use transform, got ' + res.stProp);
      assert(res.xpInline.startsWith('scaleX('), 'XP bar must set scaleX, got ' + res.xpInline);
      assert(res.stInline.startsWith('scaleY('), 'Stat bar must set scaleY, got ' + res.stInline);
      return res;
    });

    await check('5. Pixelify Sans digit 2 is distinct from digit 8 in 400 and 700 weights', async () => {
      const diff = await page.evaluate(() => {
        const measure = (w) => {
          const c = document.createElement('canvas'); c.width = 40; c.height = 40;
          const x = c.getContext('2d');
          const snap = (ch) => {
            x.clearRect(0, 0, 40, 40);
            x.fillStyle = '#000';
            x.font = `${w} 24px "Pixelify Sans", monospace`;
            x.fillText(ch, 6, 30);
            return x.getImageData(0, 0, 40, 40).data;
          };
          const a = snap('2'), b = snap('8');
          let d = 0;
          for (let i = 3; i < a.length; i += 4) if ((a[i] > 80) !== (b[i] > 80)) d++;
          return d;
        };
        return { d400: measure(400), d700: measure(700) };
      });
      assert(diff.d400 >= 30 && diff.d700 >= 30, 'Digit 2 and 8 must be clearly distinct: ' + JSON.stringify(diff));
      return diff;
    });

    await check('6. Moskit/Zhuchok sprites, FART.hit, and Abibyan wardrobe/growth/weight render with 0 errors', async () => {
      const res = await page.evaluate(() => {
        const { FART, SPR } = window.__game;
        const mq = FART.sprite('mosq', { pose: 'idle', f: 0, wing: 2 });
        const zh = FART.sprite('zhuk', { pose: 'happy', f: 1, wing: 1 });
        const hitM = FART.hit(mq, mq.ox, Math.floor(mq.h / 2), 2);
        const hitZ = FART.hit(zh, zh.ox, Math.floor(zh.h / 2), 2);
        const m1 = SPR.get({ age: 0, f: 0, cloth: {} });
        const m2 = SPR.get({ age: 1, f: 0.2, cloth: { top: 'sailor', hat: 'beanie', feet: 'sneakers' } });
        const m3 = SPR.get({ age: 2, f: 1.0, cloth: { top: 'hoodie', hat: 'crown', neck: 'scarf', bottom: 'shorts' } });
        return { mw: mq.w, mh: mq.h, zw: zh.w, zh: zh.h, hitM, hitZ, m1w: m1.cv.width, m2w: m2.cv.width, m3w: m3.cv.width };
      });
      assert(res.hitM && res.hitZ, 'FART.hit must succeed on upgraded Moskit and Zhuchok');
      assert(res.m1w > 0 && res.m2w > 0 && res.m3w > 0, 'Abibyan must compose across ages/weights/wardrobe');
      return res;
    });

    if (SAVE_SHOTS) {
      await page.evaluate(() => {
        const { UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        const t = document.getElementById('toasts'); if (t) t.innerHTML = '';
      });
      const snap = async (name) => {
        const p = path.join(QA_DIR, name);
        await page.screenshot({ path: p });
        return p;
      };
      // Strip 1: 5 Rooms Day (13:00, all lights ON)
      const dayFrames = [];
      for (const r of ['zal', 'kitchen', 'bath', 'hall', 'balcony']) {
        await page.evaluate((rm) => {
          const { HOME, ROOMS, GAME } = window.__game;
          ROOMS.setClock(13.0);
          HOME.goTo(rm, true);
          if (rm === 'zal') { HOME.setRoomLight('zal', true); GAME.S.home.zalSpots = true; }
          if (rm === 'kitchen') HOME.setRoomLight('kitchen', true);
          if (rm === 'bath') HOME.setRoomLight('bath', true);
          if (rm === 'hall') HOME.setRoomLight('hall', true);
          if (rm === 'balcony') { HOME.setRoomLight('balcony', true); GAME.S.home.balLightBot = true; }
          HOME.syncHud();
        }, r);
        await page.waitForTimeout(160);
        dayFrames.push(await snap(`day_${r}.png`));
      }
      makeContactStrip(dayFrames, 'v113_rooms_day.png');

      // Strip 2: 5 Rooms Night/Dark (23:00, lights OFF -> soft OLED HUD)
      const nightFrames = [];
      for (const r of ['zal', 'kitchen', 'bath', 'hall', 'balcony']) {
        await page.evaluate((rm) => {
          const { HOME, ROOMS, GAME } = window.__game;
          ROOMS.setClock(23.0);
          HOME.goTo(rm, true);
          if (rm === 'zal') { GAME.S.sleeping = false; HOME.setRoomLight('zal', false); GAME.S.home.zalSpots = false; }
          if (rm === 'kitchen') HOME.setRoomLight('kitchen', false);
          if (rm === 'bath') HOME.setRoomLight('bath', false);
          if (rm === 'hall') HOME.setRoomLight('hall', false);
          if (rm === 'balcony') { HOME.setRoomLight('balcony', false); GAME.S.home.balLightBot = false; }
          HOME.syncHud();
        }, r);
        await page.waitForTimeout(160);
        nightFrames.push(await snap(`night_${r}.png`));
      }
      makeContactStrip(nightFrames, 'v113_rooms_night.png');

      // Strip 3: Characters & Wardrobe (Baby naked, Teen striped, Adult tuxedo, Adult skuf + Moskit/Zhuchok/Ducks)
      const charFrames = [];
      await page.evaluate(() => {
        const { HOME, ROOMS, GAME } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        HOME.setRoomLight('zal', true); GAME.S.home.zalSpots = true;
      });
      for (const cfg of [
        { tag: 'baby', days: 0, stage: 0, kg: 1.8, wear: {} },
        { tag: 'teen', days: 8, stage: 1, kg: 3.5, wear: { top: 'sailor', hat: 'beanie', feet: 'sneakers' } },
        { tag: 'tux', days: 20, stage: 2, kg: 4.5, wear: { top: 'tux', hat: 'tophat', glasses: 'shades', neck: 'bowtie', feet: 'boots' } },
        { tag: 'skuf', days: 20, stage: 2, kg: 11.5, wear: { top: 'hoodie', hat: 'crown', neck: 'scarf', bottom: 'shorts' } },
      ]) {
        await page.evaluate((c) => {
          const { GAME, HOME } = window.__game;
          GAME.S.grow.days = c.days; GAME.S.grow.stage = c.stage; GAME.S.kg = c.kg;
          GAME.S.wear = Object.assign({}, c.wear);
          HOME.syncHud();
        }, cfg);
        await page.waitForTimeout(140);
        charFrames.push(await snap(`char_${cfg.tag}.png`));
      }
      await page.evaluate(() => {
        const { HOME, DUCKS } = window.__game;
        HOME.goTo('bath', true); HOME.setRoomLight('bath', true);
        DUCKS._place('bath', 110, 1);
      });
      await page.waitForTimeout(220);
      charFrames.push(await snap('char_mosq_ducks.png'));
      await page.evaluate(() => {
        const { HOME } = window.__game;
        HOME.goTo('hall', true); HOME.setRoomLight('hall', true);
      });
      await page.waitForTimeout(220);
      charFrames.push(await snap('char_zhuk.png'));
      makeContactStrip(charFrames, 'v113_chars_wardrobe.png');

      // Strip 4: UI Readability (Calendar 2026, Achievements 25, Minigame Ур. 2, Kitchen heist bubble)
      const uiFrames = [];
      await page.evaluate(() => { window.__game.UI.openGrow('cal'); });
      await page.waitForTimeout(160);
      uiFrames.push(await snap('ui_cal.png'));
      await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.UI.openAch(); });
      await page.waitForTimeout(160);
      uiFrames.push(await snap('ui_ach.png'));
      await page.evaluate(() => {
        window.__game.UI.closeSheet();
        window.__game.UI.gameHud(true, {});
        window.__game.UI.gameHudSet({ level: 2, prog: 0.55, coins: 12, hearts: 3, maxH: 3 });
      });
      await page.waitForTimeout(140);
      uiFrames.push(await snap('ui_ghud.png'));
      await page.evaluate(() => {
        window.__game.UI.gameHud(false);
        window.__game.HOME.goTo('kitchen', true);
        window.__game.HOME.setRoomLight('kitchen', false);
        window.__game.UI.bubble('Жу... Только тихо-тихо, ни звука!', 164, 196, 5000);
      });
      await page.waitForTimeout(160);
      uiFrames.push(await snap('ui_bubble.png'));
      makeContactStrip(uiFrames, 'v113_ui_readability.png');
    }

    assert.strictEqual(errors.length, 0, 'Runtime errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`=== DONE: ${passed} passed, ${failed} failed, ${errors.length} runtime errors ===`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
