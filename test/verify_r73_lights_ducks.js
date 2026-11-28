'use strict';
const { chromium } = require('/Users/emoorpheus/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'dist', 'site');
const SHOTS_DIR = '/Users/emoorpheus/.gemini/antigravity/brain/2481af4c-0ad5-450b-af55-9f2c9b6c70f4';
const CHROMIUM_BIN = '/Users/emoorpheus/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell';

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
      const ext = path.extname(fp);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
}

(async () => {
  console.log('=== ROUND 73 VERIFICATION (Room Lights + Dark-Skinned Glowing Leader Duck) ===');
  const { srv, url } = await startServer();
  const browser = await chromium.launch({
    executablePath: CHROMIUM_BIN,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  const context = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });

  // Fix daytime (13:00) so dark-room tests are unaffected by night ambient
  await page.clock.install({ time: new Date(2026, 10, 2, 13, 0, 0) });

  await page.addInitScript(() => {
    localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
      name: 'Абибян',
      named: true,
      coins: 5000,
      lvl: 4,
      xp: 0,
      st: { food: 90, fun: 90, energy: 90, clean: 90 },
      grow: { stage: 0, pts: 10, day: 1 },
      home: { room: 'zal', light: true, items: { candles: 1, kettle: 1, washer: 1, router: 1, linux: 1, lamp: 1 } },
      ownedC: { hoodie: 1 },
      wear: { top: 'hoodie' },
    }));
  });

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  // Dismiss any startup modal / toast cleanly
  await page.evaluate(() => {
    if (typeof DASHA !== 'undefined' && DASHA.giftOn && DASHA.giftOn()) {
      DASHA.openGift();
      DASHA.abort();
    }
    const cls = document.querySelectorAll('.modal .btn, [data-close]');
    if (cls.length) cls.forEach((el) => el.click());
    const sk = document.querySelector('[data-skipall]');
    if (sk) { sk.click(); const sk2 = document.querySelector('[data-skipall]'); if (sk2) sk2.click(); }
  });
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    document.querySelectorAll('.modal .btn, [data-close]').forEach((el) => el.click());
    const sk = document.querySelector('[data-skipall]');
    if (sk) { sk.click(); const sk2 = document.querySelector('[data-skipall]'); if (sk2) sk2.click(); }
    document.querySelectorAll('.toast').forEach((el) => el.remove());
  });
  await page.waitForTimeout(450);

  const avgBox = async (rx, ry, rw, rh) => page.evaluate(([x, y, w, h]) => {
    const cv = document.getElementById('cv');
    const c = cv.getContext('2d');
    const d = c.getImageData(x, y, w, h).data;
    let r = 0, g = 0, b = 0, n = w * h, maxR = 0, maxL = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1]; b += d[i + 2];
      if (d[i] > maxR) maxR = d[i];
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (l > maxL) maxL = l;
    }
    return {
      r: Math.round(r / n),
      g: Math.round(g / n),
      b: Math.round(b / n),
      lum: Math.round((0.299 * r + 0.587 * g + 0.114 * b) / n),
      maxR,
      maxL: Math.round(maxL),
    };
  }, [rx, ry, rw, rh]);

  const hexLum = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
    if (!m) return 999;
    const v = parseInt(m[1], 16);
    return Math.round(0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255));
  };

  // =========================================================================
  // PART 1: Leader duck ("papa duck with red beak", LINE[0]) sprite & flock
  //         Must stay ORIGINAL YELLOW when light is ON, and PURE BLACK (not brown) when OFF!
  // =========================================================================
  console.log('--- 1. Checking leader duck sprite (lit=yellow, dark=pure black) ---');
  const duckStats = await page.evaluate(() => {
    const D = window.__game.DUCKS;
    const scan = (kind, dark) => {
      const cv = D.sprite(kind, 0, 1, dark);
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let yellow = 0, brown = 0, black = 0, red = 0, white = 0, total = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        total++;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r > 200 && g > 170 && b < 110) yellow++;
        else if (r <= 58 && g <= 58 && b <= 64 && Math.abs(r - g) <= 8 && (r - b) <= 8) black++;
        else if (r >= 40 && r <= 155 && g >= 20 && g <= 108 && b >= 10 && b <= 82 && r > g && g >= b) brown++;
        else if (r > 170 && g < 95 && b < 95) red++;
        else if (r > 235 && g > 235 && b > 235) white++;
      }
      return { w: cv.width, h: cv.height, yellow, brown, black, red, white, total };
    };
    return {
      firstId: D.LINE[0].id,
      firstKind: D.LINE[0].kind,
      leaderLit: scan(D.LINE[0].kind, false),
      leaderDark: scan(D.LINE[0].kind, true),
      kidLit: scan('kid', false),
      kidDark: scan('kid', true),
    };
  });
  console.log('Duck stats:', JSON.stringify(duckStats));
  assert.strictEqual(duckStats.firstKind, 'mama', 'Leader with red beak stays first in LINE');
  assert(duckStats.leaderLit.yellow >= 40, 'When lights ON, leader duck MUST remain original yellow, got ' + duckStats.leaderLit.yellow);
  assert.strictEqual(duckStats.leaderLit.black, 0, 'When lights ON, leader duck must NOT be painted black');
  assert.strictEqual(duckStats.leaderDark.yellow, 0, 'When lights OFF, leader duck must have 0 yellow body pixels');
  assert.strictEqual(duckStats.leaderDark.brown, 0, 'When lights OFF, leader duck must NOT be brown, got ' + duckStats.leaderDark.brown);
  assert(duckStats.leaderDark.black >= 70, 'When lights OFF, leader duck must be pure black/charcoal, got ' + duckStats.leaderDark.black);
  assert(duckStats.leaderDark.red >= 5, 'Dark leader duck must keep bright red beak, got ' + duckStats.leaderDark.red);
  assert(duckStats.leaderDark.white >= 1, 'Dark leader duck keeps eye highlight');
  assert(duckStats.kidLit.yellow >= 12 && duckStats.kidDark.yellow >= 12, 'Other ducks stay yellow');

  // =========================================================================
  // PART 2: Room light switches & deep darkness (kitchen, hall, bath, zal, !balcony)
  // =========================================================================
  const tapRoomSpot = async (room, spotFn) => {
    const pt = await page.evaluate(({ r, fnStr }) => {
      const H = window.__game.HOME;
      const it = window.__game.GAME.S.home.items;
      const sp = window.__game.ROOMS.spots(r, it);
      const fn = eval('(' + fnStr + ')');
      const box = fn(sp);
      const ty = H.topY ? H.topY() : 0;
      const x = Math.round(box[0] + box[2] / 2);
      const y = Math.round(box[1] + box[3] / 2 + ty);
      H.down(x, y);
      H.up(x, y);
      return { x, y, ty, box };
    }, { r: room, fnStr: spotFn.toString() });
    await page.waitForTimeout(180);
    return pt;
  };

  // --- 2A. KITCHEN ---
  console.log('--- 2A. Testing Kitchen switchable light + candles + glowing leader duck ---');
  await page.evaluate(() => {
    const H = window.__game.HOME;
    H.goTo('kitchen', true);
    window.__game.DUCKS._place('kitchen', 105, 1);
  });
  await page.waitForTimeout(200);
  // Turn on candles in kitchen via gag tap
  await tapRoomSpot('kitchen', (sp) => sp.candles);
  const kLitWall = await avgBox(20, 120, 40, 40);
  const kLitFloor = await avgBox(20, 290, 40, 40);

  await tapRoomSpot('kitchen', (sp) => sp.ceilingLight);
  const kDarkState = await page.evaluate(() => {
    const H = window.__game.HOME;
    const S = window.__game.GAME.S;
    const ceilBg = getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim();
    return {
      lightOn: H.lightOn ? H.lightOn('kitchen') : H.things().floorLamp,
      floorLamp: H.things().floorLamp,
      sleeping: S.sleeping,
      ceilBg,
      ty: H.topY(),
    };
  });
  console.log('Kitchen dark state:', kDarkState);
  assert.strictEqual(kDarkState.lightOn, false, 'Kitchen light must toggle OFF');
  assert.strictEqual(kDarkState.floorLamp, false, 'things().floorLamp must be false');
  assert.strictEqual(kDarkState.sleeping, false, 'Kitchen light off must NOT put monkey to sleep');
  assert(hexLum(kDarkState.ceilBg) < 95, 'Kitchen --ceil-bg must darken when light is off, got ' + kDarkState.ceilBg);

  const kDarkWall = await avgBox(20, 120, 40, 40);
  const kDarkFloor = await avgBox(20, 290, 40, 40);
  const kDarkMonkeyChest = await avgBox(82, kDarkState.ty + 215, 16, 20);
  console.log('Kitchen light vs dark:', { kLitWall, kDarkWall, kLitFloor, kDarkFloor, kDarkMonkeyChest });
  assert(kDarkWall.lum < kLitWall.lum - 60, 'Kitchen wall must be much darker when light off');
  assert(kDarkFloor.lum < kLitFloor.lum - 60, 'Kitchen floor must be much darker when light off');
  assert(kDarkMonkeyChest.lum < 120, 'Monkey itself must be shaded in dark kitchen (was bright before!)');

  // Candles should still emit warm glow in dark kitchen
  const kCandles = await avgBox(121, kDarkState.ty + 198, 12, 12);
  console.log('Kitchen candles in dark:', kCandles);
  assert(kCandles.maxR > 190 && kCandles.maxL > 140, 'Kitchen candles should still glow in dark room');

  // Leader duck in dark kitchen should turn pure black, keep red beak, and subtly glow vs empty dark floor
  const duckGlowCheck = await page.evaluate(() => {
    const H = window.__game.HOME;
    const D = window.__game.DUCKS;
    D._place('kitchen', 110, 1);
    window.advanceTime(32);
    const ty = H.topY ? H.topY() : 0;
    const lead = D.pos()[0];
    const cv = document.getElementById('cv');
    const c = cv.getContext('2d');
    const measure = (cx, cy, r) => {
      const d = c.getImageData(Math.round(cx - r), Math.round(cy + ty - r), r * 2, r * 2).data;
      let sumL = 0, blackPx = 0, redPx = 0, brownPx = 0, haloSumL = 0, haloN = 0, maxR = 0, maxL = 0, count = (r * 2) * (r * 2);
      for (let py = 0; py < r * 2; py++) for (let px = 0; px < r * 2; px++) {
        const i = (py * r * 2 + px) * 4;
        const R = d[i], G = d[i + 1], B = d[i + 2];
        const L = 0.299 * R + 0.587 * G + 0.114 * B;
        sumL += L;
        const dist = Math.hypot(px - r, py - r);
        if (dist >= 8 && dist <= 13) { haloSumL += L; haloN++; }
        if (R > maxR) maxR = R;
        if (L > maxL) maxL = L;
        if (Math.abs(px - r) <= 7 && Math.abs(py - r) <= 5) {
          if (R <= 45 && G <= 45 && B <= 52 && (R - B) <= 8) blackPx++;
          else if (R >= 55 && R <= 145 && G >= 25 && G <= 105 && B >= 10 && B <= 75 && (R - B) > 20 && (R - G) < 38) brownPx++;
        }
        if (R > 150 && G < 80 && B < 80) redPx++;
      }
      return { avgL: Math.round(sumL / count), haloAvgL: haloN ? Math.round(haloSumL / haloN) : 0, blackPx, brownPx, redPx, maxR, maxL: Math.round(maxL) };
    };
    return {
      leadPos: lead,
      leaderDarkBox: measure(lead.x, lead.y - 6, 14),
      emptyDarkFloor: measure(150, lead.y - 6, 14),
    };
  });
  console.log('Duck glow in dark kitchen:', JSON.stringify(duckGlowCheck));
  assert(duckGlowCheck.leaderDarkBox.blackPx >= 20, 'Dark leader duck must visibly render pure black body pixels on canvas, got ' + duckGlowCheck.leaderDarkBox.blackPx);
  assert.strictEqual(duckGlowCheck.leaderDarkBox.brownPx, 0, 'Dark leader duck must NOT appear brown on canvas, got ' + duckGlowCheck.leaderDarkBox.brownPx);
  assert(duckGlowCheck.leaderDarkBox.redPx >= 3, 'Dark leader duck keeps visible red beak in dark, got ' + duckGlowCheck.leaderDarkBox.redPx);
  assert(duckGlowCheck.leaderDarkBox.haloAvgL > duckGlowCheck.emptyDarkFloor.haloAvgL + 10, 'Leader duck outer halo must glow brighter than empty dark floor: ' + JSON.stringify(duckGlowCheck));
  assert(duckGlowCheck.leaderDarkBox.maxR > duckGlowCheck.emptyDarkFloor.maxR + 40, 'Leader duck red beak + glow must stand out in dark');

  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_kitchen_dark_duck.png') });

  // Turn kitchen light back ON and verify leader duck returns to ORIGINAL YELLOW
  await tapRoomSpot('kitchen', (sp) => sp.ceilingLight);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('kitchen')), true, 'Kitchen light toggles back ON');
  const litYellowCount = await page.evaluate(() => {
    const H = window.__game.HOME;
    const D = window.__game.DUCKS;
    D._place('kitchen', 120, 1);
    window.advanceTime(32);
    const ty = H.topY ? H.topY() : 0;
    const lead = D.pos()[0];
    const c = document.getElementById('cv').getContext('2d');
    const d = c.getImageData(Math.round(lead.x - 9), Math.round(lead.y - 12 + ty), 18, 14).data;
    let yellowPx = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 200 && d[i + 1] > 165 && d[i + 2] < 100) yellowPx++;
    }
    return yellowPx;
  });
  console.log('Leader duck yellow pixels when lit:', litYellowCount);
  assert(litYellowCount >= 25, 'When light is back ON, leader duck on canvas MUST be yellow again, got ' + litYellowCount);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_kitchen_lit_duck.png') });

  // --- 2B. HALL ---
  console.log('--- 2B. Testing Hall switchable light ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('hall', true);
    window.__game.DUCKS._place('hall', 110, 1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const hLitWall = await avgBox(50, 180, 30, 30);
  await tapRoomSpot('hall', (sp) => sp.plafond);
  const hDarkState = await page.evaluate(() => ({
    lightOn: window.__game.HOME.lightOn('hall'),
    sconces: window.__game.HOME.things().sconces,
    sleeping: window.__game.GAME.S.sleeping,
    ceilBg: getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim(),
  }));
  const hDarkWall = await avgBox(50, 180, 30, 30);
  console.log('Hall dark state:', hDarkState, { hLitWall, hDarkWall });
  assert.strictEqual(hDarkState.lightOn, false, 'Hall light must toggle OFF via plafond');
  assert.strictEqual(hDarkState.sconces, false, 'things().sconces remains synced for r45..r49 compat');
  assert.strictEqual(hDarkState.sleeping, false, 'Hall light off must NOT put monkey to sleep');
  assert(hDarkWall.lum < hLitWall.lum - 60, 'Hall wall must become deeply dark when light off');
  assert(hexLum(hDarkState.ceilBg) < 50, 'Hall --ceil-bg must darken to match dark coffered ceiling');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_hall_dark_duck.png') });
  // Turn back ON via sconce
  await tapRoomSpot('hall', (sp) => sp.sconces[0]);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('hall')), true, 'Hall light toggles back ON via sconce');

  // --- 2C. BATH ---
  console.log('--- 2C. Testing Bath 2 upper wall sconces + independent mirror sconces + glowing duck ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('bath', true);
    window.__game.DUCKS._place('bath', 105, -1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const bLitWall = await avgBox(20, 140, 24, 30);
  const bathSpots = await page.evaluate(() => window.__game.ROOMS.spots('bath', window.__game.GAME.S.home.items));
  assert(bathSpots.topSconces && bathSpots.topSconces.length === 2, 'Bath must expose 2 upper wall sconces');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_lit.png') });

  // Tap first upper wall sconce -> bathLight OFF
  await tapRoomSpot('bath', (sp) => sp.topSconces[0]);
  const bDarkState = await page.evaluate(() => ({
    lightOn: window.__game.HOME.lightOn('bath'),
    bathLight: window.__game.HOME.things().bathLight,
    bsc: window.__game.GAGS.view().bsc,
    sleeping: window.__game.GAME.S.sleeping,
    ceilBg: getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim(),
    ty: window.__game.HOME.topY(),
  }));
  const bDarkWall = await avgBox(20, 140, 24, 30);
  const bSconceGlowOn = await avgBox(128, bDarkState.ty + 90, 12, 16);
  console.log('Bath dark state:', bDarkState, { bLitWall, bDarkWall, bSconceGlowOn });
  assert.strictEqual(bDarkState.lightOn, false, 'Bath main light must toggle OFF via upper sconce');
  assert.strictEqual(bDarkState.bathLight, false, 'things().bathLight must be false');
  assert.strictEqual(bDarkState.sleeping, false, 'Bath light off must NOT put monkey to sleep');
  assert(bDarkWall.lum < bLitWall.lum - 60, 'Bath wall must darken deeply');
  assert(hexLum(bDarkState.ceilBg) < 95, 'Bath --ceil-bg must darken to match dark bath ceiling');
  assert(bSconceGlowOn.maxL > 150, 'Bath mirror sconces stay gently glowing in dark when bsc is on');

  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_dark_duck.png') });

  // Turn off mirror sconce too -> local sconce glow dims; tap fresco -> still angels gag
  await tapRoomSpot('bath', (sp) => sp.sconceL);
  const bSconceOffState = await page.evaluate(() => window.__game.GAGS.view().bsc);
  const bSconceGlowOff = await avgBox(128, bDarkState.ty + 90, 12, 16);
  console.log('Bath sconces off in dark:', bSconceOffState, bSconceGlowOff);
  assert.strictEqual(bSconceOffState, false, 'Bath sconceL toggles V.bsc independently');
  assert(bSconceGlowOff.lum < bSconceGlowOn.lum - 10, 'Turning off mirror sconces dims their local glow in dark');

  await tapRoomSpot('bath', (sp) => [85, 8, 10, 10]); // center of fresco (90,13)
  assert.strictEqual(await page.evaluate(() => window.__game.GAGS.info().last), 'fresco', 'Fresco angels gag still works on ceiling');

  // Turn bath light back ON using SECOND upper wall sconce
  await tapRoomSpot('bath', (sp) => sp.topSconces[1]);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('bath')), true, 'Bath light toggles back ON via second upper sconce');

  // --- 2D. ZAL ---
  console.log('--- 2D. Testing Zal light + glowing leader duck ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('zal', true);
    window.__game.DUCKS._place('zal', 120, -1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  await tapRoomSpot('zal', (sp) => sp.light);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('zal')), false, 'Zal light toggles OFF');
  assert.strictEqual(await page.evaluate(() => window.__game.GAME.S.sleeping), true, 'Zal light OFF still sleeps');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_zal_dark_duck.png') });
  await tapRoomSpot('zal', (sp) => sp.light);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('zal')), true, 'Zal light toggles ON');

  // --- 2E. BALCONY (excluded per user request) ---
  console.log('--- 2E. Testing Balcony remains non-switchable ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('balcony', true);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const balSpots = await page.evaluate(() => window.__game.ROOMS.spots('balcony', window.__game.GAME.S.home.items));
  assert(!balSpots.light && !balSpots.ceilingLight && !balSpots.plafond, 'Balcony must NOT have a ceiling room light switch');
  const bBefore = await avgBox(50, 120, 40, 40);
  await page.evaluate(() => {
    const ty = window.__game.HOME.topY ? window.__game.HOME.topY() : 0;
    window.__game.HOME.down(90, ty + 20);
    window.__game.HOME.up(90, ty + 20);
  });
  await page.waitForTimeout(150);
  const bAfter = await avgBox(50, 120, 40, 40);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('balcony')), true, 'Balcony lightOn must remain true');
  assert(Math.abs(bAfter.lum - bBefore.lum) < 5, 'Tapping balcony sky/ceiling must NOT darken balcony');

  // Verify Version 73 label in Settings
  const verTxt = await page.evaluate(() => {
    window.__game.UI.openSettings();
    return ([...document.querySelectorAll('.mbox')].pop() || {}).textContent || '';
  });
  assert(verTxt.includes('Версия 73'), 'Settings must show Версия 73, got ' + verTxt.slice(0, 120));

  assert.strictEqual(errs.length, 0, 'Unexpected console/page errors: ' + errs.join('; '));
  console.log('ALL ROUND 73 CHECKS PASSED!');
  await browser.close();
  srv.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
