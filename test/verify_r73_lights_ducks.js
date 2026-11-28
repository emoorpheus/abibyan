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
  // =========================================================================
  console.log('--- 1. Checking dark-skinned leader duck sprite ---');
  const duckStats = await page.evaluate(() => {
    const D = window.__game.DUCKS;
    const scan = (kind) => {
      const cv = D.sprite(kind, 0, 1);
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let yellow = 0, brown = 0, red = 0, orange = 0, white = 0, total = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        total++;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r > 200 && g > 170 && b < 110) yellow++;
        else if (r >= 40 && r <= 155 && g >= 20 && g <= 108 && b >= 10 && b <= 82 && r > g && g >= b) brown++;
        else if (r > 170 && g < 95 && b < 95) red++;
        else if (r > 190 && g >= 95 && g < 165 && b < 70) orange++;
        else if (r > 235 && g > 235 && b > 235) white++;
      }
      return { w: cv.width, h: cv.height, yellow, brown, red, orange, white, total };
    };
    return {
      firstId: D.LINE[0].id,
      firstKind: D.LINE[0].kind,
      leader: scan(D.LINE[0].kind),
      kid: scan('kid'),
      otherBig: scan('papa'),
    };
  });
  console.log('Duck stats:', JSON.stringify(duckStats));
  assert.strictEqual(duckStats.firstKind, 'mama', 'Leader with red beak stays first in LINE');
  assert.strictEqual(duckStats.leader.yellow, 0, 'Leader duck must have dark skin (0 bright yellow body pixels)');
  assert(duckStats.leader.brown >= 35, 'Leader duck must have rich dark-brown body/head pixels, got ' + duckStats.leader.brown);
  assert(duckStats.leader.red >= 4, 'Leader duck must retain bright red beak pixels, got ' + duckStats.leader.red);
  assert(duckStats.leader.white >= 1, 'Leader duck eye highlight should remain crisp against dark skin');
  assert(duckStats.kid.yellow >= 12 && duckStats.otherBig.yellow >= 20, 'Other ducks stay yellow');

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

  // Leader duck in dark kitchen should subtly glow vs dark empty floor nearby
  const duckGlowCheck = await page.evaluate(() => {
    const H = window.__game.HOME;
    const D = window.__game.DUCKS;
    D._place('kitchen', 110, 1);
    window.advanceTime(32);
    const ty = H.topY ? H.topY() : 0;
    const lead = D.pos()[0];
    const kid = D.pos()[3];
    const cv = document.getElementById('cv');
    const c = cv.getContext('2d');
    const measure = (cx, cy, r) => {
      const d = c.getImageData(Math.round(cx - r), Math.round(cy + ty - r), r * 2, r * 2).data;
      let sumL = 0, warmPx = 0, maxR = 0, count = (r * 2) * (r * 2);
      for (let i = 0; i < d.length; i += 4) {
        const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        sumL += L;
        if (d[i] > maxR) maxR = d[i];
        if (d[i] > d[i + 2] + 15) warmPx++;
      }
      return { avgL: Math.round(sumL / count), warmPx, maxR };
    };
    return {
      leadPos: lead,
      leaderDarkBox: measure(lead.x, lead.y - 6, 10),
      kidDarkBox: measure(kid.x, kid.y - 4, 6),
      emptyDarkFloor: measure(150, lead.y - 6, 10),
    };
  });
  console.log('Duck glow in dark kitchen:', JSON.stringify(duckGlowCheck));
  assert(duckGlowCheck.leaderDarkBox.maxR > duckGlowCheck.emptyDarkFloor.maxR + 30,
    'Glowing dark leader duck (and red beak/glow) must visibly stand out from empty dark floor');
  assert(duckGlowCheck.leaderDarkBox.warmPx >= 8,
    'Leader duck warm glow aura/duck pixels must stay warm-toned in dark room');

  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_kitchen_dark_duck.png') });

  // Turn kitchen light back ON
  await tapRoomSpot('kitchen', (sp) => sp.ceilingLight);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('kitchen')), true, 'Kitchen light toggles back ON');
  await page.evaluate(() => {
    window.__game.DUCKS._place('kitchen', 120, 1);
    window.advanceTime(32);
  });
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
  console.log('--- 2C. Testing Bath ceiling light + independent mirror sconces + glowing duck ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('bath', true);
    window.__game.DUCKS._place('bath', 105, -1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const bLitWall = await avgBox(20, 140, 24, 30);
  const bathSpots = await page.evaluate(() => window.__game.ROOMS.spots('bath', window.__game.GAME.S.home.items));
  assert(bathSpots.light && bathSpots.ceilingLight, 'Bath must expose light/ceilingLight hotspot');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_lit.png') });

  await tapRoomSpot('bath', (sp) => sp.light);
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
  assert.strictEqual(bDarkState.lightOn, false, 'Bath main light must toggle OFF');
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
  assert.strictEqual(await page.evaluate(() => window.__game.GAGS.info().last), 'fresco', 'Fresco angels gag still works above bath light');

  // Turn bath light back ON
  await tapRoomSpot('bath', (sp) => sp.light);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('bath')), true, 'Bath light toggles back ON');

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
