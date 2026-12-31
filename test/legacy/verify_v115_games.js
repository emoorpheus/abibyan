'use strict';
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');
const pw = require('./lib/pw');

const ROOT = path.resolve(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1';
const QA_DIR = '/tmp/abibyan_v115_qa';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fp = path.join(SITE_DIR, rel);
      if (!fp.startsWith(SITE_DIR) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

function makeContactStrip(paths, outName) {
  if (!SAVE_SHOTS || !paths.length) return;
  fs.mkdirSync(QA_DIR, { recursive: true });
  const out = path.join(QA_DIR, outName);
  const py = `
from PIL import Image
imgs = [Image.open(p) for p in ${JSON.stringify(paths)}]
w = sum(i.width for i in imgs)
h = max(i.height for i in imgs)
c = Image.new('RGB', (w, h), (20, 18, 28))
x = 0
for i in imgs:
    c.paste(i, (x, 0))
    x += i.width
c.save(${JSON.stringify(out)})
`;
  execFileSync('python3', ['-c', py]);
}

(async () => {
  const { srv, url } = await startServer();
  const browser = await pw.launch();
  const errors = [];

  try {
    // 1. Static check: 0 .rotate( calls across src/
    const srcFiles = pw.listSrcJs(path.join(ROOT, 'src'));
    let rotCount = 0;
    for (const f of srcFiles) {
      const txt = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
      const m = txt.match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'Zero .rotate( calls allowed in src/, found ' + rotCount);

    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    // Seed with legacy roofs save to test migration first
    await page.addInitScript(() => {
      if (localStorage.getItem('martyn_tamagotchi_v1')) return;
      const items = { tv: 'lg', pc: 'tower', soundbar: 1, switch2: 1, ps5: 1, guitar: 1, vacuum: 'mijia', washer: 1, router: 1, linux: 'tvbox', lantern: 1, dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1 };
      const save = {
        v: 9, name: 'Абибян', named: true, phone: true, tut: 99,
        coins: 420, totalCoins: 999, xp: 55, lvl: 8, kg: 6.8,
        st: { food: 90, fun: 90, energy: 95, clean: 90 },
        grow: { pts: 200, stage: 5, seen: 5, day: '2026-12-14', today: 5, src: {}, capped: 0, days: 12, born: Date.now() - 864000000, party: 0 },
        home: { items },
        owned: Object.keys(items).reduce((o, k) => (o[k] = 1, o), {}),
        ownedC: { cap: 1, sailor: 1 },
        wear: { top: 'sailor', hat: 'cap' },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
        daily: { last: '2026-12-14', streak: 5 },
        inv: { milk: 4, banana: 5 },
        best: { catch: 5, bongo: 4, gym: 4, roofs: 12, stack: 5, super: 4, race: 4 },
        ach: { first_meal: 1 },
        tour: { wk: '2026-12-14', gid: 'roofs', ref: 12, fin: { pusya: 10, monty: 8, mosq: 9, zhuk: 7 }, me: 0, wins: 1, res: null },
        friends: { pusya: { fp: 65, md: 85 }, monty: { fp: 55, md: 80 }, mosq: { fp: 55, md: 80 }, zhuk: { fp: 55, md: 80 } },
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(save));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__game && window.__game.APP && window.__game.MINI);
    await page.waitForTimeout(350);

    // 2. Roofs removal + legacy save migration
    const mig = await page.evaluate(() => {
      const { DATA, GAME, TOUR, AUDIO, MINI, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      const hasRoofsGame = DATA.GAMES.some((g) => g.id === 'roofs');
      const hasRoofsAch = DATA.ACH.some((a) => a.id === 'g_roofs');
      const hasRoofsTour = TOUR.POOL.includes('roofs');
      const hasRoofsTrack = !!AUDIO.TRACKS.roofs;
      const bestHasRoofs = Object.prototype.hasOwnProperty.call(GAME.S.best, 'roofs');
      const tourCur = TOUR.cur();
      return {
        hasRoofsGame, hasRoofsAch, hasRoofsTour, hasRoofsTrack, bestHasRoofs,
        coins: GAME.S.coins, lvl: GAME.S.lvl, xp: GAME.S.xp, achFirst: !!GAME.S.ach.first_meal,
        tourGid: tourCur ? tourCur.gid : null,
        hasNewBestKeys: ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'super', 'race', 'space'].every((k) => Number.isFinite(GAME.S.best[k])),
      };
    });
    assert.strictEqual(mig.hasRoofsGame, false, 'roofs must be removed from DATA.GAMES');
    assert.strictEqual(mig.hasRoofsAch, false, 'g_roofs must be removed from DATA.ACH');
    assert.strictEqual(mig.hasRoofsTour, false, 'roofs must be removed from TOUR.POOL');
    assert.strictEqual(mig.hasRoofsTrack, false, 'roofs must be removed from AUDIO.TRACKS');
    assert.strictEqual(mig.bestHasRoofs, false, 'legacy best.roofs must be stripped on load');
    assert(mig.coins >= 420, 'coins must be preserved (>= 420), got ' + mig.coins);
    assert.strictEqual(mig.lvl, 8, 'lvl must be preserved');
    assert.strictEqual(mig.achFirst, true, 'achievements must be preserved');
    assert.notStrictEqual(mig.tourGid, 'roofs', 'legacy roofs tournament must re-roll cleanly');
    assert.strictEqual(mig.hasNewBestKeys, true, 'new game best keys must be initialized');

    // 3. Catch & Race base payout verification across Lv 1, 3, 5, 10, 15, 20 (zero bonus gear)
    const payCheck = await page.evaluate(() => {
      const { MINI, GAME } = window.__game;
      GAME.S.owned = {}; GAME.S.ownedC = {};
      GAME.S.wear = { hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null };
      GAME.S.home.items = { tv: 'lg', pc: 'none', vacuum: 'none', linux: 'none', switch2: 1, ps5: 1 };
      const calc = (gid, lv) => {
        GAME.S.st.energy = 95;
        MINI.start(gid, lv);
        MINI.api.levelUp();
        const c = MINI.st.coins;
        MINI.home();
        return c;
      };
      const lvs = [1, 3, 5, 10, 15, 20];
      return {
        catch: lvs.map((l) => [l, calc('catch', l)]),
        race: lvs.map((l) => [l, calc('race', l)]),
        space: lvs.map((l) => [l, calc('space', l)]),
      };
    });
    assert(payCheck.catch[0][1] >= 1 && payCheck.catch[5][1] >= payCheck.catch[0][1] && payCheck.catch[5][1] <= 5, 'catch single-level payout must scale modestly: ' + JSON.stringify(payCheck.catch));
    assert(payCheck.race[0][1] >= 1 && payCheck.race[5][1] >= payCheck.race[0][1] && payCheck.race[5][1] <= 8, 'race single-level payout must scale modestly without v115 58c spike: ' + JSON.stringify(payCheck.race));
    assert(payCheck.space[0][1] >= 1 && payCheck.space[5][1] >= payCheck.space[0][1] && payCheck.space[5][1] <= 8, 'space single-level payout must scale modestly: ' + JSON.stringify(payCheck.space));

    // 4. Space: launch, 60Hz & 120Hz step, input, levelUp payout
    const newIds = ['space'];
    const gameShots = [];
    for (const gid of newIds) {
      const res = await page.evaluate((id) => {
        const { MINI, GAME, UI } = window.__game;
        GAME.S.st.energy = 95;
        while (UI.hasModal()) UI.closeModal();
        MINI.start(id, 1);
        if (!MINI.G) return { ok: false };
        if (MINI.G.demo) MINI.G.demo();
        MINI.down(90, 200);
        MINI.move(115, 190);
        MINI.up(115, 190);
        MINI.key('ArrowRight', true);
        for (let i = 0; i < 6; i++) MINI.update(1 / 60);
        for (let i = 0; i < 6; i++) MINI.update(1 / 120);
        MINI.key('ArrowRight', false);
        const hook = MINI.G.st ? MINI.G.st() : null;
        MINI.api.levelUp();
        const coins = MINI.st.coins;
        return { ok: true, hook, coins, level: MINI.st.level };
      }, gid);
      assert(res && res.ok, gid + ' must launch');
      assert(res.coins > 0 && res.level === 2, gid + ' levelUp must award coins');
      assert(res.hook && typeof res.hook === 'object', gid + ' must expose st() hook');
      await page.waitForTimeout(80);
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, `v115_${gid}.png`);
        await page.screenshot({ path: p });
        gameShots.push(p);
      }
      await page.evaluate(() => window.__game.MINI.home());
    }
    makeContactStrip(gameShots, 'v115_new_games.png');

    // 5. Device Launchers verification (Phone, Switch 2 picker, PS5 Pro picker, Balcony PC)
    const launcherShots = [];
    // Phone
    const phoneRes = await page.evaluate(() => {
      const { UI } = window.__game;
      UI.openGames('phone');
      const txt = document.getElementById('sh-body').textContent;
      return { hasCatch: txt.includes('Банановый ливень'), hasMerge: txt.includes('Фрукто-микс'), hasRoofs: txt.includes('Крыши') };
    });
    assert.strictEqual(phoneRes.hasCatch, true, 'Phone sheet must list Банановый ливень');
    assert.strictEqual(phoneRes.hasMerge, false, 'Phone sheet must not list Фрукто-микс');
    assert.strictEqual(phoneRes.hasRoofs, false, 'Phone sheet must not list Крыши');
    await page.waitForTimeout(120);
    if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'v115_launch_phone.png'); await page.screenshot({ path: p }); launcherShots.push(p); }
    await page.evaluate(() => window.__game.UI.closeSheet());

    // Switch 2 picker (Супер Абибян + Зума джунглей)
    const swRes = await page.evaluate(() => {
      const { UI } = window.__game;
      const w = UI.openConsolePicker('switch2');
      const m = document.querySelector('#modal');
      const txt = m ? m.textContent : '';
      return { hasPicker: !!w, hasSuper: txt.includes('Супер Абибян'), hasZuma: txt.includes('Зума джунглей'), hasPinball: txt.includes('Тропический пинбол') };
    });
    assert.strictEqual(swRes.hasPicker && swRes.hasSuper && swRes.hasZuma, true, 'Switch 2 picker must list Супер Абибян and Зума джунглей');
    assert.strictEqual(swRes.hasPinball, false, 'Switch 2 must not include Тропический пинбол');
    await page.waitForTimeout(120);
    if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'v115_launch_sw2.png'); await page.screenshot({ path: p }); launcherShots.push(p); }
    await page.evaluate(() => window.__game.UI.closeModal());

    // PS5 Pro picker
    const psRes = await page.evaluate(() => {
      const { UI } = window.__game;
      const w = UI.openConsolePicker('ps5');
      const r = w.getBoundingClientRect();
      const txt = w.textContent;
      return { hasRace: txt.includes('Банановые гонки'), hasSpace: txt.includes('Космо-Абибян'), overflow: r.right > window.innerWidth + 1 };
    });
    assert.strictEqual(psRes.hasRace && psRes.hasSpace, true, 'PS5 Pro picker must list both PS5 Pro games');
    assert.strictEqual(psRes.overflow, false, 'PS5 Pro picker must not overflow 402px');
    await page.waitForTimeout(120);
    if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'v115_launch_ps5.png'); await page.screenshot({ path: p }); launcherShots.push(p); }
    await page.evaluate(() => window.__game.UI.closeModal());

    // Balcony PC
    const pcRes = await page.evaluate(() => {
      const { UI } = window.__game;
      UI.openGames('pc');
      const txt = document.getElementById('sh-body').textContent;
      return { hasStack: txt.includes('Банановая башня'), hasTetris: txt.includes('Пиксель-тетрис') };
    });
    assert.strictEqual(pcRes.hasStack, true, 'PC sheet must list Банановая башня');
    assert.strictEqual(pcRes.hasTetris, false, 'PC sheet must not list Пиксель-тетрис');
    await page.waitForTimeout(120);
    if (SAVE_SHOTS) { const p = path.join(QA_DIR, 'v115_launch_pc.png'); await page.screenshot({ path: p }); launcherShots.push(p); }
    await page.evaluate(() => window.__game.UI.closeSheet());
    makeContactStrip(launcherShots, 'v115_launchers.png');

    // 6. Task 4 room polish shots (Zal TV console menu + Balcony PC night glow)
    if (SAVE_SHOTS) {
      const roomShots = [];
      await page.evaluate(() => {
        const { HOME, ROOMS } = window.__game;
        ROOMS.setClock(22.0);
        HOME.goTo('balcony', true);
      });
      await page.waitForTimeout(150);
      const p1 = path.join(QA_DIR, 'v115_balcony_pc.png');
      await page.screenshot({ path: p1 }); roomShots.push(p1);

      await page.evaluate(() => {
        const { HOME, ROOMS } = window.__game;
        ROOMS.setClock(14.0);
        HOME.goTo('zal', true);
      });
      await page.waitForTimeout(150);
      const p2 = path.join(QA_DIR, 'v115_zal_tv.png');
      await page.screenshot({ path: p2 }); roomShots.push(p2);
      makeContactStrip(roomShots, 'v115_polish_rooms.png');
    }

    assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
    console.log('verify_v115_games PASS', { rotCount, payCheck, newIds });
  } finally {
    await browser.close();
    srv.close();
  }
})();
