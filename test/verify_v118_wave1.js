'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v118_qa';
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

function rgbLum(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return 255;
  return 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]);
}

(async () => {
  console.log('=== v118 WAVE 1 VERIFICATION AT 402x874 ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  try {
    // 1. Static invariants: 0 .rotate(, v118 SW cache, composite-only .pbar/.fbar
    await check('1. Static invariants: 0 .rotate( in src/, sw.js v118, composite .pbar/.fbar', async () => {
      const srcFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
      let rotCount = 0;
      for (const f of srcFiles) {
        const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
        const m = txt.match(/\.rotate\(/g);
        if (m) rotCount += m.length;
      }
      const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
      const cssTxt = fs.readFileSync(path.join(ROOT, 'src', 'style.css'), 'utf8');
      assert.strictEqual(rotCount, 0, 'Expected 0 .rotate( calls in src/');
      assert(swTxt.includes("CACHE = 'abibyan-v133-"), 'sw.js CACHE must be v133');
      assert(cssTxt.includes('.pbar i{display:block;width:100%;height:100%;background:var(--grn);transform-origin:left center;transition:transform'), '.pbar i must transition transform');
      assert(cssTxt.includes('.mbox .fbar i{display:block;width:100%;height:100%;background:#f06c98;box-shadow:inset 0 -1px 0 #cc4672;transform-origin:left center;transition:transform'), '.fbar i must transition transform');
      return { rotCount, swV118: true };
    });

    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 1200, totalCoins: 4500, lvl: 12, xp: 40, kg: 6.4,
        grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-15', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 86400e3 * 35, party: 0 },
        tut: 99, phone: true, room: 'zal',
        st: { food: 82, fun: 86, energy: 78, clean: 88 },
        inv: { milk: 4, banana: 5, apple: 3, porridge: 3, icecream: 3, cake: 2 },
        owned: {
          dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
          hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
          duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
          hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
          guitar: 1, soundbar: 1, switch2: 1, ps5: 1
        },
        ownedC: { headband: 1, tank: 1, shorts: 1, sneakers: 1, cap: 1, tshirt: 1, hoodie: 1 },
        wear: { hat: 'headband', glasses: null, top: 'tank', bottom: 'shorts', neck: null, feet: 'sneakers' },
        home: {
          zalSpots: true, balLight: true, balLightBot: true,
          items: {
            tv: 'lg', pc: 'tower', vacuum: 'mijia', linux: 'minipc',
            dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1,
            hall_painting: 1, magnets: 1, wall_clock: 1, candles: 1, kettle: 1, micro: 1, lamp: 1,
            duck: 1, bathmat: 1, washer: 1, whitebox: 1, feeder: 1, gnome: 1, flamingo: 1, flowers: 1,
            hammock: 1, lava: 1, radio: 1, telescope: 1, router: 1, figsN: 1, toys: 1, hornets: 1, figsSP: 1,
            guitar: 1, soundbar: 1, switch2: 1, ps5: 1
          }
        },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.ROOMS && window.__game.GAME && window.__game.UI && window.__game.FRIENDS, null, { timeout: 20000 });
    await page.evaluate(() => {
      __game.AUDIO.init();
      if (__game.ROUTINE) __game.ROUTINE.off = true;
      while (__game.UI.hasModal()) __game.UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
    });

    // 2. Summer Balcony Day: strictly ONE sun (no double sun)
    await check('2. Summer Balcony Day has strictly ONE sun cluster (no duplicate cartoon sun)', async () => {
      const res = await page.evaluate(() => {
        const { ROOMS, HOME, APP } = window.__game;
        ROOMS._origCalSeason = ROOMS.calSeason;
        ROOMS.calSeason = () => 'summer';
        ROOMS.setClock(13.0);
        HOME.goTo('balcony', true);
        APP.advance(120);
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        const ty = HOME.topY();
        // Scan sky window box (x=66..116, y=ty+30..ty+120) for bright yellow-white sun blobs
        const d = ctx.getImageData(66, ty + 30, 50, 90).data;
        const leftSunCols = new Set();
        const rightSunCols = new Set();
        for (let y = 0; y < 90; y++) {
          for (let x = 0; x < 50; x++) {
            const idx = (y * 50 + x) * 4;
            const r = d[idx], g = d[idx + 1], b = d[idx + 2];
            if (r > 235 && g > 215 && b < 210 && (r - b) > 35) {
              if (x < 25) leftSunCols.add(Math.floor(x / 5) + ':' + Math.floor(y / 5));
              else rightSunCols.add(Math.floor(x / 5) + ':' + Math.floor(y / 5));
            }
          }
        }
        // Specifically check top-right (sx ~ 0.8*50 = 40, sy ~ 16) where the old duplicate sun used to sit
        let dupSunCore = 0;
        for (let y = 8; y <= 24; y++) {
          for (let x = 33; x <= 48; x++) {
            const idx = (y * 50 + x) * 4;
            if (d[idx] > 245 && d[idx + 1] > 190 && d[idx + 2] < 130) dupSunCore++;
          }
        }
        return { leftCells: leftSunCols.size, rightCells: rightSunCols.size, dupSunCore };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_balcony_summer_one_sun.png') });
      assert(res.leftCells >= 2, 'Canonical sun must be present in sky');
      assert(res.dupSunCore <= 2, 'Duplicate cartoon sun in top-right must be gone, got dupSunCore=' + res.dupSunCore);
      return res;
    });

    // 3. Golden Sunset (18.5) Balcony & Zal: warmer golden tint vs 13:00 midday
    await check('3. Golden Sunset (18.5) applies stronger warm sunset tint in Balcony & Zal', async () => {
      const res = await page.evaluate(() => {
        const { ROOMS, HOME, APP } = window.__game;
        if (ROOMS._origCalSeason) { ROOMS.calSeason = ROOMS._origCalSeason; delete ROOMS._origCalSeason; }
        const sampleWarmth = (room, hr) => {
          ROOMS.setClock(hr);
          HOME.goTo(room, true);
          APP.advance(120);
          const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
          const d = ctx.getImageData(25, HOME.topY() + 190, 130, 80).data;
          let r = 0, b = 0, n = d.length / 4;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; b += d[i + 2]; }
          return Math.round(((r - b) / n) * 10) / 10;
        };
        const balDay = sampleWarmth('balcony', 13.0);
        const balSun = sampleWarmth('balcony', 18.5);
        const zalDay = sampleWarmth('zal', 13.0);
        const zalSun = sampleWarmth('zal', 18.5);
        return { balDay, balSun, zalDay, zalSun };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_zal_sunset.png') });
      if (SAVE_SHOTS) {
        await page.evaluate(() => { __game.HOME.goTo('balcony', true); __game.APP.advance(120); });
        await page.screenshot({ path: path.join(QA_DIR, 'v118_balcony_sunset.png') });
      }
      assert(res.balSun > res.balDay + 8, `Balcony sunset warmth (${res.balSun}) must exceed midday (${res.balDay}) + 8`);
      assert(res.zalSun > res.zalDay + 8, `Zal sunset warmth (${res.zalSun}) must exceed midday (${res.zalDay}) + 8`);
      return res;
    });

    // 4. No brown drawTopPanel over Zal ceiling when Shop open + closed #sheet genuinely hidden
    await check('4. Opening Shop removes brown drawTopPanel ceiling bar & closed #sheet does not peek', async () => {
      await page.evaluate(() => {
        const { ROOMS, HOME, UI, APP } = window.__game;
        ROOMS.setClock(13.0);
        HOME.goTo('zal', true);
        HOME.setRoomLight('zal', true);
        if (!HOME.zalSpotsOn || !HOME.zalSpotsOn()) { /* ensure lit */ }
        UI.closeSheet();
        APP.advance(120);
      });
      const closedState = await page.evaluate(() => {
        const sh = document.getElementById('sheet');
        const cs = getComputedStyle(sh);
        const r = sh.getBoundingClientRect();
        return { vis: cs.visibility, pe: cs.pointerEvents, top: Math.round(r.top), vh: window.innerHeight };
      });
      assert.strictEqual(closedState.vis, 'hidden', 'Closed #sheet must have visibility: hidden');
      assert.strictEqual(closedState.pe, 'none', 'Closed #sheet must have pointer-events: none');
      assert(closedState.top >= closedState.vh, `Closed #sheet top (${closedState.top}) must be >= vh (${closedState.vh})`);

      await page.evaluate(() => {
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
        __game.UI.openShop('tech');
        for (let i = 0; i < 12; i++) __game.APP.advance(80);
      });
      await page.waitForTimeout(280);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_zal_shop_clean_ceiling.png') });
      const openCeil = await page.evaluate(() => {
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        const d = ctx.getImageData(10, 8, 100, 16).data;
        let sum = 0, n = d.length / 4;
        for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        return Math.round(sum / n);
      });
      await page.evaluate(() => { __game.UI.closeSheet(); for (let i = 0; i < 8; i++) __game.APP.advance(80); });
      assert(openCeil > 120, `Zal ceiling with Shop open must not have dark-brown drawTopPanel bar (~53), got luma=${openCeil}`);
      return { closedState, openCeil };
    });

    // 5. Night OLED Zal: dark .bubble/.want, calm TV ch 2 (no white static), standby LEDs
    await check('5. Night OLED: dark bubbles/want, calm TV ch 2, Kitchen/Hall standby LEDs', async () => {
      const res = await page.evaluate(() => {
        const { ROOMS, HOME, GAME, UI, APP } = window.__game;
        ROOMS.setClock(23.5);
        HOME.goTo('zal', true);
        GAME.S.light = false;
        GAME.S.home.zalSpots = false;
        GAME.S.sleeping = false;
        GAME.S.want = { type: 'food', id: 'banana' };
        // Advance time until TV channel 2 (floor(t/6)%3 === 2 -> t around 12..17)
        for (let i = 0; i < 140; i++) APP.advance(100);
        UI.bubble('Ночной тест пузыря!', 90, 175, 4000);
        HOME.refresh && HOME.refresh();
        const bi = document.querySelector('#fx .bubble .bi');
        const wi = document.querySelector('#view .want .wi');
        const biBg = bi ? getComputedStyle(bi).backgroundColor : '';
        const wiBg = wi ? getComputedStyle(wi).backgroundColor : '';
        // Check TV ch 2 screen luma (LG TV scr: [127, 105, 52, 29] + topY)
        const sp = ROOMS.spots('zal', GAME.S.home.items);
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        const ty = HOME.topY();
        const td = ctx.getImageData(sp.tv[0] + 2, ty + sp.tv[1] + 2, sp.tv[2] - 4, sp.tv[3] - 10).data;
        let sum = 0, n = td.length / 4;
        for (let i = 0; i < td.length; i += 4) sum += 0.299 * td[i] + 0.587 * td[i + 1] + 0.114 * td[i + 2];
        const tvLuma = Math.round(sum / n);
        return { biBg, wiBg, tvLuma, hudDark: document.getElementById('ui').classList.contains('hud-dark') };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_zal_oled_night_bubble_tv.png') });
      await page.evaluate(() => { __game.UI.hideBubble(); __game.GAME.S.want = null; });
      assert.strictEqual(res.hudDark, true, 'Dark night Zal must have hud-dark class');
      assert(rgbLum(res.biBg) < 70, `OLED night speech bubble must be dark (<70 luma), got ${res.biBg}`);
      assert(rgbLum(res.wiBg) < 70, `OLED night want bubble must be dark (<70 luma), got ${res.wiBg}`);
      assert(res.tvLuma < 115, `Calm night TV ch 2 must not flash bright static (<115 luma), got ${res.tvLuma}`);

      // Kitchen dark standby LED check
      const kitLed = await page.evaluate(() => {
        const { HOME, APP } = window.__game;
        HOME.goTo('kitchen', true);
        HOME.setRoomLight('kitchen', false);
        APP.advance(120);
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        const ty = HOME.topY();
        // Microwave standby clock at MW[0]+20=88, MW[1]+3=151 (inside black display bezel)
        const pMw = ctx.getImageData(88, ty + 151, 3, 1).data;
        // Kettle standby ruby dot at KET[0]+10=124, KET[1]+24=162 (on power base)
        const pKt = ctx.getImageData(124, ty + 162, 1, 1).data;
        return {
          mwG: Math.max(pMw[1], pMw[5], pMw[9]),
          ktR: pKt[0],
        };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_kitchen_oled_night_leds.png') });
      await page.evaluate(() => { __game.HOME.setRoomLight('kitchen', true); });
      assert(kitLed.mwG >= 140, 'Kitchen dark microwave standby LED must be visible: ' + JSON.stringify(kitLed));
      assert(kitLed.ktR >= 150, 'Kitchen dark kettle standby LED must be visible: ' + JSON.stringify(kitLed));
      return { res, kitLed };
    });

    // 6. Dark Moskit Bath Heist: stealth dark #heist-ui + emissive fishing rod/vitamin jar above night pass
    await check('6. Dark Moskit Bath Heist: stealth OLED #heist-ui & emissive rod/jar', async () => {
      const res = await page.evaluate(() => {
        const { FRIENDS, GAME, HOME, ROOMS, APP } = window.__game;
        ROOMS.setClock(23.5);
        FRIENDS._reset();
        GAME.S.sleeping = false;
        HOME.goTo('hall', true);
        HOME.setRoomLight('bath', false);
        GAME.S.friends.mosqOutAt = 0;
        const ok = FRIENDS.outingMosq();
        let active = false;
        for (let i = 0; i < 200; i++) {
          APP.advance(200);
          if (FRIENDS.heistInteractive()) { active = true; break; }
        }
        // Advance a bit during interactive aim/reel
        for (let i = 0; i < 4; i++) APP.advance(100);
        const hui = document.getElementById('heist-ui');
        const bg = hui ? getComputedStyle(hui).backgroundColor : '';
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        const ty = HOME.topY();
        // Scan area around rod/hook/cabinet (x=10..90, y=ty+45..ty+220) for bright emissive cyan/white hook pixels
        const d = ctx.getImageData(10, ty + 45, 80, 175).data;
        let emissivePx = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 2] > 210 && d[i + 1] > 200) emissivePx++;
        }
        return { ok, active, bg, emissivePx };
      });
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_mosq_heist_dark_stealth.png') });
      await page.evaluate(() => {
        if (__game.FRIENDS.heistAct) __game.FRIENDS.heistAct('win');
        for (let i = 0; i < 80 && __game.FRIENDS.info().heist; i++) __game.APP.advance(200);
        __game.HOME.setRoomLight('bath', true);
        __game.ROOMS.setClock(13.0);
        __game.HOME.goTo('zal', true);
      });
      assert.strictEqual(res.ok, true);
      assert.strictEqual(res.active, true);
      assert(rgbLum(res.bg) < 65, `Stealth #heist-ui must be dark OLED (<65 luma), got ${res.bg}`);
      assert(res.emissivePx >= 6, `Emissive heist rod/hook must stay visible above night pass, got ${res.emissivePx} px`);
      return res;
    });

    // 7. UI Polish: Wardrobe >= 2 rows visible, Friend Card, 2-line Heist Menu, Profile + Bonuses, Album Gags
    await check('7. UI 402x874: Wardrobe 2+ rows, Friend Card, 2-line Heist Menu, Profile, Album Gags', async () => {
      // 7a. Wardrobe with active Set + dirty clothes
      await page.evaluate(() => {
        const { GAME, UI, APP } = window.__game;
        const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
        GAME.soilCloth('tank', 80);
        UI.openWardrobe('hat');
        for (let i = 0; i < 8; i++) APP.advance(80);
      });
      await page.waitForTimeout(280);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_wardrobe_compact.png') });
      const ward = await page.evaluate(() => {
        const sb = document.getElementById('sh-body');
        const sbr = sb.getBoundingClientRect();
        const cards = [...sb.querySelectorAll('.card')];
        const visibleCards = cards.filter((c) => {
          const r = c.getBoundingClientRect();
          return r.top >= sbr.top - 2 && r.top < sbr.bottom - 24;
        }).length;
        const wstatus = sb.querySelector('.wstatus');
        return {
          hasWstatus: !!wstatus,
          wstatusH: wstatus ? Math.round(wstatus.getBoundingClientRect().height) : 0,
          visibleCards,
          ovf: sb.scrollWidth > sb.clientWidth + 1,
        };
      });
      await page.evaluate(() => { __game.UI.closeSheet(); });
      assert.strictEqual(ward.hasWstatus, true, 'Wardrobe must use single compact .wstatus bar');
      assert(ward.wstatusH <= 42, `Compact .wstatus bar height (${ward.wstatusH}px) must stay 1-line`);
      assert(ward.visibleCards >= 4, `At least 2 rows (>=4 cards) must be visible in Wardrobe, got ${ward.visibleCards}`);
      assert.strictEqual(ward.ovf, false);

      // 7b. Friend Card (Zhuk)
      await page.evaluate(() => { __game.FRIENDS.card('zhuk'); });
      await page.waitForTimeout(150);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_friend_card.png') });
      const fcard = await page.evaluate(() => {
        const m = document.querySelector('#modal .mbox');
        const main = m.querySelector('.fbt-main');
        const sec = m.querySelector('.fbt-sec');
        const fbar = m.querySelector('.fbar i');
        return {
          hasMain: !!main,
          hasSec: !!sec,
          fbarTransform: fbar ? fbar.style.transform : '',
          ovf: m.scrollWidth > m.clientWidth + 1,
        };
      });
      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); });
      assert(fcard.hasMain && fcard.hasSec, 'Friend card must have 2-tier .fbt-main and .fbt-sec');
      assert(fcard.fbarTransform.startsWith('scaleX('), 'Friend .fbar i must use scaleX()');
      assert.strictEqual(fcard.ovf, false);

      // 7c. 2-line Heist Menu
      await page.evaluate(() => { __game.FRIENDS.openOutings(); });
      await page.waitForTimeout(150);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_outings_menu.png') });
      const out = await page.evaluate(() => {
        const m = document.querySelector('#modal .mbox');
        const rows = m.querySelectorAll('.out-row').length;
        const txt = m.textContent || '';
        const alerts = (txt.match(/Осторожность: ур\./g) || []).length;
        return { rows, alerts, ovf: m.scrollWidth > m.clientWidth + 1 };
      });
      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); });
      assert.strictEqual(out.rows, 3);
      assert.strictEqual(out.alerts, 3);
      assert.strictEqual(out.ovf, false);

      // 7d. Profile + «Мои бонусы»
      await page.evaluate(() => { __game.UI.openProfile(); });
      await page.waitForTimeout(150);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_profile_bonuses.png') });
      const prof = await page.evaluate(() => {
        const m = document.querySelector('#modal .mbox');
        const b = m.querySelector('.bkv b');
        return {
          hasPkv: !!m.querySelector('.pkv'),
          bWrap: b ? getComputedStyle(b).whiteSpace : '',
          ovf: m.scrollWidth > m.clientWidth + 1,
        };
      });
      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); });
      assert.strictEqual(prof.hasPkv, true, 'Profile must use compact 2-col .pkv');
      if (prof.bWrap) assert.strictEqual(prof.bWrap, 'nowrap', '.bkv b must use white-space: nowrap');
      assert.strictEqual(prof.ovf, false);

      // 7e. Grow tasks (.pbar i scaleX) & Album «Приколы» locked tiles
      await page.evaluate(() => { __game.UI.openGrow('tasks'); });
      await page.waitForTimeout(150);
      const growPbar = await page.evaluate(() => {
        const p = document.querySelector('#sh-body .pbar i');
        return p ? p.style.transform : '';
      });
      assert(growPbar.startsWith('scaleX('), '.pbar i must use scaleX(), got ' + growPbar);

      await page.evaluate(() => { __game.UI.openAlbum('gags'); });
      await page.waitForTimeout(150);
      if (SAVE_SHOTS) await page.screenshot({ path: path.join(QA_DIR, 'v118_album_gags.png') });
      const alb = await page.evaluate(() => {
        const sb = document.getElementById('sh-body');
        const locks = sb.querySelectorAll('.gm .gm-lock').length;
        return { locks, ovf: sb.scrollWidth > sb.clientWidth + 1 };
      });
      await page.evaluate(() => { __game.UI.closeSheet(); });
      assert(alb.locks >= 10, 'Album locked gag tiles must render .gm-lock icons');
      assert.strictEqual(alb.ovf, false);

      return { ward, fcard, out, prof, growPbar, alb };
    });

    assert.strictEqual(errors.length, 0, 'Runtime errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`verify_v118_wave1: ${passed} passed, ${failed} failed`);
  if (failed > 0 || errors.length > 0) process.exit(1);
})();
