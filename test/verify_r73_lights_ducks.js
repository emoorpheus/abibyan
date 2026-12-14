'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'dist', 'site');
const SHOTS_DIR = pw.shotsDir();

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
  const browser = await pw.launch({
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
      ownedC: { hoodie: 1, tshirt: 1, shorts: 1 },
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

  // --- 2B. HALL (3 lighting levels: lit -> dim via plafond/sconces -> dark when both off) ---
  console.log('--- 2B. Testing Hall 3 lighting levels (plafond off = dim, sconces off = dim, both off = dark) ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('hall', true);
    window.__game.DUCKS._place('hall', 110, 1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const hLitWall = await avgBox(42, 100, 18, 22);
  // Case 1: Turn OFF plafond ONLY -> hall becomes DIM (half-lit), sconces still glow, leader duck stays yellow!
  await tapRoomSpot('hall', (sp) => sp.plafond);
  const hDimPlOff = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('hall'),
    isDark: window.__game.HOME.isDark('hall'),
    plafond: window.__game.HOME.things().plafond,
    sconces: window.__game.HOME.things().sconces,
    sleeping: window.__game.GAME.S.sleeping,
  }));
  const hDimWall = await avgBox(42, 100, 18, 22);
  const hDimSconceGlow = await avgBox(60, 70 + (await page.evaluate(() => window.__game.HOME.topY())), 8, 12);
  console.log('Hall DIM (plafond off, sconces on):', hDimPlOff, { hLitWall, hDimWall, hDimSconceGlow });
  assert.strictEqual(hDimPlOff.mode, 'dim', 'Plafond OFF only must set hall to DIM');
  assert.strictEqual(hDimPlOff.plafond, false, 'things().plafond is false');
  assert.strictEqual(hDimPlOff.sconces, true, 'things().sconces remains true');
  assert.strictEqual(hDimPlOff.isDark, false, 'isDark is false in dim mode');
  assert(hDimWall.lum < hLitWall.lum - 30 && hDimWall.lum > 60, 'Hall DIM must sit clearly between lit and dark: lit=' + hLitWall.lum + ' dim=' + hDimWall.lum);
  assert(hDimSconceGlow.maxL > 180, 'Sconces keep glowing in hall dim mode');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_hall_dim_plafond_off.png') });

  // Case 2: Turn OFF sconces TOO -> BOTH off -> completely DARK + dark ceiling + black glowing leader duck!
  await tapRoomSpot('hall', (sp) => sp.sconces[0]);
  const hDarkState = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('hall'),
    isDark: window.__game.HOME.isDark('hall'),
    lightOn: window.__game.HOME.lightOn('hall'),
    plafond: window.__game.HOME.things().plafond,
    sconces: window.__game.HOME.things().sconces,
    sleeping: window.__game.GAME.S.sleeping,
    ceilBg: getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim(),
    ty: window.__game.HOME.topY(),
  }));
  const hDarkWall = await avgBox(42, 100, 18, 22);
  console.log('Hall dark state:', hDarkState, { hLitWall, hDarkWall });
  assert.strictEqual(hDarkState.mode, 'dark', 'Both hall fixtures OFF must make hall DARK');
  assert.strictEqual(hDarkState.isDark, true, 'Hall isDark true when both fixtures OFF');
  assert.strictEqual(hDarkState.plafond, false);
  assert.strictEqual(hDarkState.sconces, false);
  assert.strictEqual(hDarkState.sleeping, false, 'Hall light off must NOT put monkey to sleep');
  assert(hDarkWall.lum < hDimWall.lum - 30 && hDarkWall.lum < 65, 'Hall DARK must be noticeably darker than DIM: dim=' + hDimWall.lum + ' dark=' + hDarkWall.lum);
  assert(hexLum(hDarkState.ceilBg) < 50, 'Hall --ceil-bg must darken to match dark coffered ceiling');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_hall_dark_duck.png') });

  // Case 3: Turn ON plafond while leaving sconces OFF -> back to DIM, plafond glows!
  await tapRoomSpot('hall', (sp) => sp.plafond);
  const hDimScOff = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('hall'),
    plafond: window.__game.HOME.things().plafond,
    sconces: window.__game.HOME.things().sconces,
    ty: window.__game.HOME.topY(),
  }));
  const hDimScOffWall = await avgBox(42, 100, 18, 22);
  const hDimPlafondGlow = await avgBox(82, hDimScOff.ty + 28, 16, 12);
  console.log('Hall DIM (plafond on, sconces off):', hDimScOff, { hDimScOffWall, hDimPlafondGlow });
  assert.strictEqual(hDimScOff.mode, 'dim', 'Hall with plafond ON and sconces OFF must be DIM');
  assert.strictEqual(hDimScOff.plafond, true);
  assert.strictEqual(hDimScOff.sconces, false);
  assert(hDimScOffWall.lum > hDarkWall.lum + 20 && hDimScOffWall.lum < hLitWall.lum - 30, 'Hall DIM (sconces off) wall luminance between dark and lit');
  assert(hDimPlafondGlow.maxL > 180, 'Plafond keeps glowing when sconces are off');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_hall_dim_sconces_off.png') });

  // Restore sconces -> back to full LIT
  await tapRoomSpot('hall', (sp) => sp.sconces[0]);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('hall')), true, 'Hall light toggles back ON via sconce');

  // --- 2C. BATH (3 lighting levels: lit -> dim -> dark, plus dim from sink only -> lit) ---
  console.log('--- 2C. Testing Bath 3 lighting levels (top off = dim, sink off = dim, both off = dark) ---');
  await page.evaluate(() => {
    window.__game.HOME.goTo('bath', true);
    window.__game.DUCKS._place('bath', 105, -1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  const bLitWall = await avgBox(20, 140, 24, 30);
  const bathSpots = await page.evaluate(() => window.__game.ROOMS.spots('bath', window.__game.GAME.S.home.items));
  assert(bathSpots.topSconces && bathSpots.topSconces.length === 2, 'Bath must expose 2 upper wall sconces');
  assert(bathSpots.bathStool, 'Bath must expose bathStool spot near sink');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_lit.png') });

  // Case 1: Turn OFF upper sconces ONLY -> should become DIM (not completely dark!), duck stays lit/yellow
  await tapRoomSpot('bath', (sp) => sp.topSconces[0]);
  const bDimTopOff = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('bath'),
    bathLight: window.__game.HOME.things().bathLight,
    bsc: window.__game.GAGS.view().bsc,
    sleeping: window.__game.GAME.S.sleeping,
    ceilBg: getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim(),
    ty: window.__game.HOME.topY(),
  }));
  const bDimTopWall = await avgBox(20, 140, 24, 30);
  const bDimSconceGlow = await avgBox(128, bDimTopOff.ty + 90, 12, 16);
  console.log('Bath DIM (top off, sink on):', bDimTopOff, { bLitWall, bDimTopWall, bDimSconceGlow });
  assert.strictEqual(bDimTopOff.mode, 'dim', 'Top off + sink on must enter DIM mode');
  assert.strictEqual(bDimTopOff.bathLight, false, 'things().bathLight must be false');
  assert.strictEqual(bDimTopOff.bsc, true, 'Sink sconces remain on');
  assert.strictEqual(bDimTopOff.sleeping, false, 'Bath dim must NOT put monkey to sleep');
  assert(bDimTopWall.lum < bLitWall.lum - 45 && bDimTopWall.lum > 75, 'Top off ONLY must make room simply dimmer (lum ~80..145), got ' + bDimTopWall.lum);
  assert(bDimSconceGlow.maxL > 180, 'Sink sconces stay lit in dim mode');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_dim_top_off.png') });

  // Case 2: Turn OFF mirror/sink sconces TOO -> now BOTH off -> COMPLETELY DARK, black glowing duck!
  await tapRoomSpot('bath', (sp) => sp.sconceL);
  const bDarkState = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('bath'),
    isDark: window.__game.HOME.isDark('bath'),
    bathLight: window.__game.HOME.things().bathLight,
    bsc: window.__game.GAGS.view().bsc,
    ceilBg: getComputedStyle(document.documentElement).getPropertyValue('--ceil-bg').trim(),
    ty: window.__game.HOME.topY(),
  }));
  const bDarkWall = await avgBox(20, 140, 24, 30);
  const bDarkSconceGlowOff = await avgBox(128, bDarkState.ty + 90, 12, 16);
  console.log('Bath DARK (both off):', bDarkState, { bDarkWall, bDarkSconceGlowOff });
  assert.strictEqual(bDarkState.mode, 'dark', 'Both off must enter DARK mode');
  assert.strictEqual(bDarkState.isDark, true, 'isDark must be true when both off');
  assert(bDarkWall.lum < bDimTopWall.lum - 25 && bDarkWall.lum < 68, 'Both off must make bath completely dark, got ' + bDarkWall.lum);
  assert(hexLum(bDarkState.ceilBg) < 95, 'Bath --ceil-bg must darken to deep night when completely dark');
  assert(bDarkSconceGlowOff.lum < bDimSconceGlow.lum - 20, 'Turning off mirror sconces dims their glow too');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_dark_duck.png') });

  // Case 3: Turn ON upper sconces while leaving sink sconces OFF -> back to DIM (not completely dark)!
  await tapRoomSpot('bath', (sp) => sp.topSconces[1]);
  const bDimSinkOff = await page.evaluate(() => ({
    mode: window.__game.HOME.lightMode('bath'),
    bathLight: window.__game.HOME.things().bathLight,
    bsc: window.__game.GAGS.view().bsc,
  }));
  const bDimSinkOffWall = await avgBox(20, 140, 24, 30);
  console.log('Bath DIM (top on, sink off):', bDimSinkOff, { bDimSinkOffWall });
  assert.strictEqual(bDimSinkOff.mode, 'dim', 'Top on + sink off must also enter DIM mode');
  assert(bDimSinkOffWall.lum > bDarkWall.lum + 25 && bDimSinkOffWall.lum < bLitWall.lum - 45,
    'Sink off ONLY must make room dimmer (brighter than full dark, dimmer than full lit), got ' + bDimSinkOffWall.lum);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_dim_sink_off.png') });

  // Restore sink sconces -> full LIT again; fresco gag check
  await tapRoomSpot('bath', (sp) => sp.sconceL);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightMode('bath')), 'lit', 'Restored to full lit');
  await tapRoomSpot('bath', (sp) => [85, 8, 10, 10]); // center of fresco (90,13)
  assert.strictEqual(await page.evaluate(() => window.__game.GAGS.info().last), 'fresco', 'Fresco angels gag still works on ceiling');

  // --- 2D. ZAL ---
  console.log('--- 2D. Testing Zal 3-tier dual light + glowing leader duck ---');
  await page.evaluate(() => {
    window.__game.ROOMS.setClock(23.0);
    window.__game.HOME.goTo('zal', true);
    window.__game.DUCKS._place('zal', 120, -1);
    window.advanceTime(32);
  });
  await page.waitForTimeout(180);
  await tapRoomSpot('zal', (sp) => sp.light);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightMode('zal')), 'dim', 'Zal chandelier OFF alone enters dim mode');
  assert.strictEqual(await page.evaluate(() => window.__game.GAME.S.sleeping), false, 'Zal dim mode must NOT sleep while spots are ON');
  await tapRoomSpot('zal', (sp) => sp.zalSpots);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightOn('zal')), false, 'Zal both lights toggle OFF');
  assert.strictEqual(await page.evaluate(() => window.__game.GAME.S.sleeping), true, 'Zal both lights OFF still sleeps');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_zal_dark_duck.png') });
  await tapRoomSpot('zal', (sp) => sp.light);
  await tapRoomSpot('zal', (sp) => sp.zalSpots);
  assert.strictEqual(await page.evaluate(() => window.__game.HOME.lightMode('zal')), 'lit', 'Zal both lights toggle ON');

  // --- 2E. BALCONY (excluded per user request) ---
  console.log('--- 2E. Testing Balcony remains non-switchable ---');
  await page.evaluate(() => {
    window.__game.ROOMS.setClock(13.0);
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

  // =========================================================================
  // PART 3: Washer loading throw animation & Bath sink stool (wash paws + sink laundry)
  // =========================================================================
  console.log('--- 3A. Testing proper washer loading animation (monkey approaches & throws real clothes into open drum) ---');
  await page.evaluate(() => {
    const { HOME, GAME, GAGS, ROOMS } = window.__game;
    GAME.S.owned.washer = 1;
    GAME.S.home.items.washer = 1;
    GAME.soilCloth('tshirt', 80);
    GAME.soilCloth('hoodie', 70);
    HOME.goTo('bath', true);
    GAGS._reset();
    HOME.mk.x = 55; HOME.mk.y = 248;
    window.advanceTime(60);
    const sp = ROOMS.spots('bath', GAME.S.home.items);
    const wx = sp.washer[0] + sp.washer[2] / 2, wy = sp.washer[1] + sp.washer[3] / 2 + HOME.topY() - HOME.camY;
    HOME.down(wx, wy); HOME.up(wx, wy);
  });
  const washFrames = await page.evaluate(() => {
    const { HOME, GAGS } = window.__game;
    const snap = [];
    for (let i = 0; i < 22; i++) {
      window.advanceTime(100);
      const v = GAGS.view().wash;
      const fxClothes = HOME.fx ? HOME.fx.list.filter((f) => f.type === 'cloth') : [];
      snap.push({
        t: (i + 1) * 100,
        mkX: Math.round(HOME.mk.x),
        trip: HOME.trip && HOME.trip.kind,
        ph: v && v.ph,
        inCount: v && v.inCount,
        door: v && +v.door.toFixed(2),
        fxCount: fxClothes.length,
        fxShapes: fxClothes.map((f) => f.shape || 'box'),
      });
    }
    return snap;
  });
  // Re-trigger wash and snap mid-throw screenshot for visual inspection
  await page.evaluate(() => {
    const { HOME, GAME, GAGS, ROOMS } = window.__game;
    for (let i = 0; i < 160 && GAGS.info().wash; i++) window.advanceTime(100);
    GAME.soilCloth('tshirt', 80);
    GAME.soilCloth('shorts', 70);
    HOME.mk.x = 75; HOME.mk.y = 248;
    const sp = ROOMS.spots('bath', GAME.S.home.items);
    const wx = sp.washer[0] + sp.washer[2] / 2, wy = sp.washer[1] + sp.washer[3] / 2 + HOME.topY() - HOME.camY;
    HOME.down(wx, wy); HOME.up(wx, wy);
    for (let i = 0; i < 7; i++) window.advanceTime(100);
  });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_wash_throw.png') });
  console.log('Wash throw timeline:', JSON.stringify(washFrames.slice(0, 12)));
  const maxMkX = Math.max(...washFrames.map((f) => f.mkX));
  const sawApproach = washFrames.some((f) => f.trip === 'wash') && maxMkX >= 100;
  const sawGradualLoad = washFrames.some((f) => f.ph === 'load' && f.inCount === 0) && washFrames.some((f) => (f.inCount || 0) >= 2);
  const sawClothesFlight = washFrames.some((f) => f.fxCount > 0 && f.fxShapes.some((s) => s !== 'box'));
  assert(sawApproach, 'Monkey must walk over near washer to load clothes (maxMkX=' + maxMkX + ')');
  assert(sawGradualLoad, 'Drum clothes inside porthole must build up as thrown items land (0 -> >=2)');
  assert(sawClothesFlight, 'Flying clothes must spawn with recognizable garment shapes');
  await page.evaluate(() => {
    const G = window.__game.GAME;
    for (let i = 0; i < 60 && window.__game.GAGS.info().wash; i++) window.advanceTime(100);
    if (G.S.laundry) { G.S.laundry.readyAt = Date.now() - 1000; G.collectWetLaundry(); G.hangLaundry(); G.S.laundry.readyAt = Date.now() - 1000; G.collectDryLaundry(); }
  });
  assert.strictEqual(await page.evaluate(() => window.__game.GAME.dirtyClothes().length), 0, 'Washer + drying rack must clean clothes');

  console.log('--- 3B. Testing Bath stool for washing paws AND sink laundry when no washer ---');
  // Put clean clothes -> tap faucet -> climbs bath stool & washes paws
  await page.evaluate(() => {
    const { HOME, GAME, GAGS, ROOMS } = window.__game;
    GAME.washClothes();
    GAGS._reset();
    HOME.goTo('bath', true);
    HOME.mk.x = 70; HOME.mk.y = 250;
    window.advanceTime(80);
    const sp = ROOMS.spots('bath', GAME.S.home.items);
    const fx = sp.faucet[0] + sp.faucet[2] / 2, fy = sp.faucet[1] + sp.faucet[3] / 2 + HOME.topY() - HOME.camY;
    HOME.down(fx, fy); HOME.up(fx, fy);
  });
  await page.evaluate(() => { for (let i = 0; i < 22; i++) window.advanceTime(100); });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_sink_paws.png') });
  const pawTimeline = await page.evaluate(() => {
    const { HOME, GAGS } = window.__game;
    const out = [{
      t: 2200,
      trip: HOME.trip && HOME.trip.kind,
      ph: HOME.trip && HOME.trip.ph,
      mkY: Math.round(HOME.mk.y),
      bathStool: HOME.things().bathStool,
      tap: +(GAGS.view().tap || 0).toFixed(2),
    }];
    for (let i = 0; i < 70 && HOME.trip; i++) {
      window.advanceTime(100);
      out.push({
        t: 2200 + (i + 1) * 100,
        trip: HOME.trip && HOME.trip.kind,
        ph: HOME.trip && HOME.trip.ph,
        mkY: Math.round(HOME.mk.y),
        bathStool: HOME.things().bathStool,
        tap: +(GAGS.view().tap || 0).toFixed(2),
      });
    }
    return out;
  });
  const minPawY = Math.min(...pawTimeline.map((x) => x.mkY));
  const sawOnStoolPaws = pawTimeline.some((x) => x.trip === 'sink' && x.ph === 'do' && x.mkY <= 208);
  console.log('Bath paws stool timeline minY:', minPawY, 'sawOnStool:', sawOnStoolPaws);
  assert(sawOnStoolPaws, 'Monkey must climb onto bath stool at sink while washing paws (minY=' + minPawY + ')');
  assert.strictEqual(pawTimeline[pawTimeline.length - 1].bathStool, 'home', 'Bath stool returns home after paws wash');

  // Remove washer + dirty clothes -> tap sink/faucet -> climbs bath stool & washes dirty clothes in sink
  await page.evaluate(() => {
    const { HOME, GAME, GAGS, ROOMS } = window.__game;
    delete GAME.S.home.items.washer;
    delete GAME.S.owned.washer;
    GAME.washClothes();
    GAME.soilCloth('hoodie', 80);
    GAME.soilCloth('tshirt', 75);
    GAME.soilCloth('shorts', 65);
    if (GAME.dirtyClothes().length < 2) throw new Error('Expected dirty clothes before sinkWash test');
    GAGS._reset();
    HOME.goTo('bath', true);
    HOME.mk.x = 70; HOME.mk.y = 250;
    window.advanceTime(80);
    const sp = ROOMS.spots('bath', GAME.S.home.items);
    const fx = sp.faucet[0] + sp.faucet[2] / 2, fy = sp.faucet[1] + sp.faucet[3] / 2 + HOME.topY() - HOME.camY;
    HOME.down(fx, fy); HOME.up(fx, fy);
  });
  await page.evaluate(() => { for (let i = 0; i < 28; i++) window.advanceTime(100); });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'r73_bath_sink_stool_wash.png') });
  const sinkWashRes = await page.evaluate(() => {
    const { HOME, GAME, GAGS } = window.__game;
    const mid = { mkY: Math.round(HOME.mk.y), trip: HOME.trip && HOME.trip.kind, ph: HOME.trip && HOME.trip.ph, stool: HOME.things().bathStool, sinkWash: GAGS.info().sinkWash };
    for (let i = 0; i < 105 && (GAGS.info().sinkWash || HOME.trip); i++) window.advanceTime(100);
    if (GAME.S.laundry) { GAME.S.laundry.readyAt = Date.now() - 1000; GAME.collectWetLaundry(); GAME.hangLaundry(); GAME.S.laundry.readyAt = Date.now() - 1000; GAME.collectDryLaundry(); }
    return { mid, dirtyAfter: GAME.dirtyClothes().length, stoolEnd: HOME.things().bathStool };
  });
  console.log('Bath sink wash on stool:', JSON.stringify(sinkWashRes));
  assert(sinkWashRes.mid.trip === 'sink' && sinkWashRes.mid.mkY <= 208 && sinkWashRes.mid.sinkWash, 'Monkey stands on bath stool while sinkWash is active: ' + JSON.stringify(sinkWashRes.mid));
  assert.strictEqual(sinkWashRes.dirtyAfter, 0, 'Sink wash on stool must clean clothes');
  assert.strictEqual(sinkWashRes.stoolEnd, 'home', 'Bath stool returns home after sink wash');

  // Verify Version 73 label in Settings
  const verTxt = await page.evaluate(() => {
    window.__game.UI.openSettings();
    return ([...document.querySelectorAll('.mbox')].pop() || {}).textContent || '';
  });
  assert(/Версия (7[3-9]|[89]\d|\d{3,})/.test(verTxt), 'Settings must show Версия >= 73, got ' + verTxt.slice(0, 120));

  assert.strictEqual(errs.length, 0, 'Unexpected console/page errors: ' + errs.join('; '));
  console.log('ALL ROUND 73 CHECKS PASSED!');
  await browser.close();
  srv.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
