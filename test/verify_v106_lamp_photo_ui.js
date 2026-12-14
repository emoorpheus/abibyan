'use strict';
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const pw = require('./lib/pw');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.join(SITE, rel);
      if (!full.startsWith(SITE) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      const ext = path.extname(full);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const srv = await startServer();
  const port = srv.address().port;
  const browser = await pw.launch();
  let passed = 0, failed = 0;

  async function check(name, fn) {
    try { await fn(); console.log('PASS', name); passed++; }
    catch (e) { console.log('FAIL', name, '—', e.message); failed++; }
  }

  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

    await page.addInitScript(() => {
      if (!localStorage.getItem('martyn_tamagotchi_v1')) {
        const s = {
          v: 13, ver: 1, name: 'Абибян', named: true, created: Date.now() - 86400e3 * 5,
          coins: 5000, totalCoins: 5000, lvl: 8, xp: 0, kg: 3.5, room: 'balcony', light: true, sleeping: false, phone: true,
          tut: 99, st: { food: 80, fun: 80, energy: 80, clean: 80 },
          inv: { banana: 5, milk: 5, roast: 2 },
          owned: { tv: true, pc: true, lava: true, whitebox: true },
          ownedC: { tshirt: { w: 0 } }, wear: { top: 'tshirt' },
          home: { items: { pc: 'tower', tv: 'lg', lava: 'lava', whitebox: 'whitebox', balLight: true } },
          grow: { stage: 4, pts: 999, days: 30, today: 0, day: '', born: Date.now() - 86400e3 * 30 },
          daily: { last: '', streak: 3 }, stats: { fed: 10, levels: 5, washed: 3, slept: 0, photos: 0, petted: 0 },
          friends: { pusya: { fp: 20, md: 80 }, monty: { fp: 20, md: 80 }, mosq: { fp: 20, md: 80 }, zhuk: { fp: 20, md: 80 } },
        };
        localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(s));
      }
    });

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof GAME !== 'undefined' && typeof HOME !== 'undefined' && typeof FRIENDS !== 'undefined' && typeof UI !== 'undefined' && typeof ROOMS !== 'undefined', { timeout: 10000 });
    await page.waitForTimeout(500);

    // 1. Balcony Lamp ON/OFF + evening/night luma & persistence
    await check('1.1 Balcony lantern spot exists & toggles cleanly with zero ghost glow when OFF', async () => {
      const res = await page.evaluate(() => {
        ROOMS.phase = () => 'night';
        if (ROOMS.setClock) ROOMS.setClock(0.5);
        HOME.goTo('balcony', true);
        if (!HOME.balLanternOn()) HOME.toggleBalLight();
        const sp = ROOMS.spots('balcony', GAME.S.home.items);
        HOME.render(document.getElementById('cv').getContext('2d'));
        const off = HOME.off, oc = off.getContext('2d');
        const ty = HOME.topY();
        const luma = (x, y, w, h) => {
          const d = oc.getImageData(x, y + ty, w, h).data;
          let sum = 0, n = d.length / 4;
          for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return sum / n;
        };
        const warmBulb = () => {
          let warm = 0;
          for (const d of [oc.getImageData(84, 13 + ty, 12, 12).data, oc.getImageData(84, 152 + ty, 12, 12).data]) {
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 210 && d[i + 1] > 180 && d[i] - d[i + 2] > 24) warm++;
            }
          }
          return warm;
        };
        const onRoom = luma(70, 140, 80, 90), onBulb = warmBulb();
        HOME.toggleBalLight();
        const isOff = HOME.things().balLantern === false;
        HOME.render(document.getElementById('cv').getContext('2d'));
        const offRoom = luma(70, 140, 80, 90), offBulb = warmBulb();
        return { hasSpot: !!sp.lantern, onRoom, offRoom, delta: onRoom - offRoom, onBulb, offBulb, isOff, saved: GAME.S.home.balLight };
      });
      assert.strictEqual(res.hasSpot, true, 'sp.lantern must exist');
      assert.strictEqual(res.isOff, true, 'balLantern must report false after toggle');
      assert.strictEqual(res.saved, false, 'S.home.balLight must persist false');
      assert(res.delta > 18, `Night balcony room luma must drop sharply when lantern OFF (on=${res.onRoom.toFixed(1)}, off=${res.offRoom.toFixed(1)})`);
      assert(res.onBulb > 0, 'Bulb must emit warm pixels when ON');
      assert.strictEqual(res.offBulb, 0, `Bulb must have ZERO warm glow pixels when OFF (got ${res.offBulb})`);
    });

    await check('1.2 Balcony lantern OFF state persists across reload', async () => {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof GAME !== 'undefined' && typeof HOME !== 'undefined', { timeout: 10000 });
      await page.waitForTimeout(300);
      const state = await page.evaluate(() => ({ on: HOME.things().balLantern, saved: GAME.S.home.balLight }));
      assert.strictEqual(state.on, false, 'balLantern must stay OFF after reload');
      assert.strictEqual(state.saved, false, 'S.home.balLight must stay false after reload');
    });

    // 2. Celebration Photo anti-occlusion staging
    await check('2.1 Celebration photo stages Abibyan front-center & all ground friends strictly behind (starting behind Monty)', async () => {
      const res = await page.evaluate(() => {
        HOME.goTo('balcony', true);
        // deliberately place Abibyan off-center behind Monty's burrow [48, 256]
        HOME.mk.x = 48; HOME.mk.y = 250;
        HOME.rest.x = 48; HOME.rest.y = 250;
        FRIENDS._party({ kind: 'photo' });
        FRIENDS._stagePhoto();
        FRIENDS._skip(3.5);
        FRIENDS._photoReady();
        const st = FRIENDS._photoStageInfo();
        FRIENDS._endParty();
        return st;
      });
      assert.strictEqual(res.heroFront, true, 'heroFront must be true during celebration photo');
      assert(Math.abs(res.hero.x - 90) <= 4, `Hero x must be centered ~90 (got ${res.hero.x})`);
      assert(res.hero.y >= 274, `Hero y must be front >=274 (got ${res.hero.y})`);
      for (const f of res.friends) {
        if (f.id === 'mosq') continue;
        assert(f.y < res.hero.y, `Friend ${f.id} y=${f.y} must be strictly behind hero y=${res.hero.y}`);
        assert(Math.abs(f.x - res.hero.x) >= 24, `Friend ${f.id} x=${f.x} must be >=24px clear of hero x=${res.hero.x}`);
      }
    });

    // 3. UI Deduplication
    await check('3.1 Heists strictly Zhuchok-only (0 on Monty/Pusya/Moskit, exactly 1 #fr-outings on Zhuchok)', async () => {
      const res = await page.evaluate(() => {
        const inspect = (id) => {
          const w = FRIENDS.card(id);
          const q = (s) => w.querySelectorAll(s).length;
          const out = { heist: q('#fr-heist'), mosq: q('#fr-out-mosq'), monty: q('#fr-out-monty'), outings: q('#fr-outings') };
          UI.closeModal(w);
          return out;
        };
        return { monty: inspect('monty'), pusya: inspect('pusya'), mosq: inspect('mosq'), zhuk: inspect('zhuk') };
      });
      for (const id of ['monty', 'pusya', 'mosq']) {
        assert.strictEqual(res[id].heist + res[id].mosq + res[id].monty + res[id].outings, 0, `${id} card must have 0 heist buttons, got ${JSON.stringify(res[id])}`);
      }
      assert.strictEqual(res.zhuk.outings, 1, 'zhuk card must have exactly 1 #fr-outings button');
      assert.strictEqual(res.zhuk.heist, 0, 'zhuk card must have 0 legacy #fr-heist button');
    });

    await check('3.2 Settings, Growth/Calendar, Profile & Shop deduplicated cleanly', async () => {
      const res = await page.evaluate(() => {
        UI.openSettings();
        const lastBox = () => { const all = document.querySelectorAll('.mbox'); return all[all.length - 1]; };
        const setEl = lastBox();
        const setCheck = { cal: !!setEl.querySelector('#t-cal'), prof: !!setEl.querySelector('#t-prof'), album: !!setEl.querySelector('#t-album') };
        UI.closeModal(setEl);

        UI.openProfile();
        const profEl = lastBox();
        const profCheck = { album: !!profEl.querySelector('#p-album'), menu: !!profEl.querySelector('#p-menu') };
        UI.closeModal(profEl);

        UI.openGrow();
        const growGoCal = !!document.querySelector('#go-cal');
        const hasCalTab = !!document.querySelector('#sheet .tab[data-t="cal"]');
        UI.closeSheet();

        UI.openShop('home', 'zal');
        const homeZalHasTv = !!document.querySelector('#sh-body [data-up="tv"]');
        UI.closeSheet();
        UI.openShop('home', 'balcony');
        const homeBalHasPc = !!document.querySelector('#sh-body [data-up="pc"]');
        UI.closeSheet();
        UI.openShop('tech');
        const techHasTv = !!document.querySelector('#sh-body [data-up="tv"]');
        const techHasPc = !!document.querySelector('#sh-body [data-up="pc"]');
        UI.closeSheet();

        UI.openShop('food');
        const foodHasTea = !!document.querySelector('#sh-body .card[data-id="tea"]');
        UI.closeSheet();
        UI.openShop('special');
        const specialHasTea = !!document.querySelector('#sh-body .card[data-id="tea"]');
        UI.closeSheet();

        return { setCheck, profCheck, growGoCal, hasCalTab, homeZalHasTv, homeBalHasPc, techHasTv, techHasPc, foodHasTea, specialHasTea };
      });
      assert.strictEqual(res.setCheck.cal, false, 'Settings must not have #t-cal');
      assert.strictEqual(res.setCheck.prof, false, 'Settings must not have #t-prof');
      assert.strictEqual(res.setCheck.album, false, 'Settings must not have #t-album');
      assert.strictEqual(res.profCheck.album, true, 'Profile must keep #p-album');
      assert.strictEqual(res.profCheck.menu, false, 'Profile must not have duplicate #p-menu');
      assert.strictEqual(res.growGoCal, false, 'Growth must not have redundant #go-cal');
      assert.strictEqual(res.hasCalTab, true, 'Growth must keep canonical Calendar tab');
      assert.strictEqual(res.homeZalHasTv, false, 'Shop Home/Zal must not duplicate TV');
      assert.strictEqual(res.homeBalHasPc, false, 'Shop Home/Balcony must not duplicate PC');
      assert.strictEqual(res.techHasTv && res.techHasPc, true, 'Shop Tech must have TV and PC');
      assert.strictEqual(res.foodHasTea, true, 'Shop Food must have tea');
      assert.strictEqual(res.specialHasTea, false, 'Shop Special must not duplicate tea');
    });

    assert.strictEqual(errs.length, 0, 'Zero page/console errors expected, got: ' + errs.join(' | '));
    console.log(`v106 verification: ${passed} passed, ${failed} failed`);
    if (failed > 0) process.exit(1);
  } finally {
    await browser.close();
    srv.close();
  }
})();
