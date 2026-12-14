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
const QA_DIR = '/tmp/abibyan_v116_qa';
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
    // 1. Static: 0 .rotate( across src/ and updated VOICE_CACHE in site/sw.js
    const srcFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
    let rotCount = 0;
    for (const f of srcFiles) {
      const m = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'Zero .rotate( calls allowed in src/');

    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v116-"), 'sw.js CACHE must be v116');
    const vcMatch = swTxt.match(/VOICE_CACHE = '([^']+)'/);
    assert(vcMatch && vcMatch[1] !== 'abibyan-voice-797b758536', 'VOICE_CACHE must update for new G1 clips');

    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    // Seed with legacy v115 save having brick/palmdef/maze records
    await page.addInitScript(() => {
      if (localStorage.getItem('martyn_tamagotchi_v1')) return;
      const items = { tv: 'lg', pc: 'tower', soundbar: 1, switch2: 1, ps5: 1, guitar: 1, vacuum: 'mijia', washer: 1, router: 1, linux: 'tvbox', lantern: 1, dreamcatcher: 1, commode_fan: 1, commode_cand: 1, commode_clock: 1, commode_jewel: 1 };
      const save = {
        v: 9, name: 'Абибян', named: true, phone: true, tut: 99,
        coins: 500, totalCoins: 1200, xp: 55, lvl: 8, kg: 6.8,
        st: { food: 90, fun: 90, energy: 95, clean: 90 },
        grow: { pts: 200, stage: 5, seen: 5, day: '2026-12-14', today: 5, src: {}, capped: 0, days: 12, born: Date.now() - 864000000, party: 0 },
        home: { items },
        owned: Object.keys(items).reduce((o, k) => (o[k] = 1, o), {}),
        ownedC: { cap: 1, sailor: 1 },
        wear: { top: 'sailor', hat: 'cap' },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
        daily: { last: '2026-12-14', streak: 5 },
        inv: { milk: 4, banana: 5 },
        best: { catch: 5, bongo: 4, gym: 4, brick: 9, palmdef: 7, maze: 5, stack: 5, super: 4, race: 4, space: 3 },
        ach: { first_meal: 1 },
        tour: { wk: '2026-12-14', gid: 'brick', ref: 9, fin: { pusya: 8, monty: 7, mosq: 6, zhuk: 5 }, me: 0, wins: 1, res: null },
        friends: { pusya: { fp: 65, md: 85 }, monty: { fp: 55, md: 80 }, mosq: { fp: 55, md: 80 }, zhuk: { fp: 55, md: 80 } },
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(save));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__game && window.__game.APP && window.__game.MINI && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.waitForTimeout(300);

    // 2. Voiceover check: all 12 SHOO_EXCUSES + tooBrightToSleep are voiced via SPEECH.lines
    const vCheck = await page.evaluate(() => {
      const { DATA, AUDIO, UI, FRIENDS, HOME, GAME, APP } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      const lines = [...DATA.SHOO_EXCUSES, 'Шлишком шветло! Закрой шторы — тогда ушну!'];
      const lisp = (s) => String(s).replace(/с/g, 'ш').replace(/С/g, 'Ш');
      const missing = lines.filter((l) => {
        const p = AUDIO._plan(lisp(l)).filter((s) => !s.gap);
        return !(p.length && p.every((s) => s.id[0] === 'L'));
      });
      // Verify FRIENDS.shoo triggers HOME.say instead of silent sayBubble
      let said = null;
      const origSay = HOME.say;
      HOME.say = (t, ...r) => { said = t; return origSay ? origSay(t, ...r) : 1; };
      HOME.goTo('zal', true);
      GAME.S.friends.visitAt = 0;
      FRIENDS._visit('pusya');
      for (let i = 0; i < 120 && FRIENDS.busy(); i++) APP.advance(100);
      FRIENDS.shoo('pusya');
      HOME.say = origSay;
      return { totalChecked: lines.length, missing, shooSaid: said };
    });
    assert.deepStrictEqual(vCheck.missing, [], 'All SHOO_EXCUSES + tooBrightToSleep must have pre-spoken L clips');
    assert(vCheck.shooSaid && vCheck.shooSaid.length > 5, 'FRIENDS.shoo must invoke voiced HOME.say');

    // 3. Removal & legacy v115 save migration
    const mig = await page.evaluate(() => {
      const { DATA, GAME, TOUR, AUDIO } = window.__game;
      const oldIds = ['roofs', 'brick', 'palmdef', 'maze'];
      return {
        anyOldGame: DATA.GAMES.some((g) => oldIds.includes(g.id)),
        anyOldAch: DATA.ACH.some((a) => ['g_roofs', 'g_brick', 'g_palmdef', 'g_maze'].includes(a.id)),
        anyOldTour: oldIds.some((id) => TOUR.POOL.includes(id)),
        anyOldTrack: oldIds.some((id) => !!AUDIO.TRACKS[id]),
        anyOldBest: oldIds.some((id) => Object.prototype.hasOwnProperty.call(GAME.S.best, id)),
        coins: GAME.S.coins,
        lvl: GAME.S.lvl,
        tourGid: TOUR.cur() ? TOUR.cur().gid : null,
        hasNewBest: ['merge', 'tetris', 'pinball', 'space'].every((k) => Number.isFinite(GAME.S.best[k])),
      };
    });
    assert.strictEqual(mig.anyOldGame, false);
    assert.strictEqual(mig.anyOldAch, false);
    assert.strictEqual(mig.anyOldTour, false);
    assert.strictEqual(mig.anyOldTrack, false);
    assert.strictEqual(mig.anyOldBest, false);
    assert(mig.coins >= 500, 'coins must be preserved (>= 500), got ' + mig.coins);
    assert.strictEqual(mig.lvl, 8);
    assert.strictEqual(mig.hasNewBest, true);
    assert(!['roofs', 'brick', 'palmdef', 'maze'].includes(mig.tourGid));

    // 4. Space Lv 1 + Lv 3 Boss Fight + 3 new games (merge, pinball, tetris)
    const spaceShots = [];
    for (const lv of [1, 3]) {
      const sr = await page.evaluate((L) => {
        const { MINI, GAME, UI } = window.__game;
        GAME.S.st.energy = 95;
        while (UI.hasModal()) UI.closeModal();
        MINI.start('space', L);
        if (MINI.G.demo) MINI.G.demo();
        MINI.down(120, 300); MINI.move(95, 290); MINI.up(95, 290);
        for (let i = 0; i < 6; i++) MINI.update(1 / 60);
        for (let i = 0; i < 6; i++) MINI.update(1 / 120);
        return MINI.G.st();
      }, lv);
      assert(sr && typeof sr.px === 'number', 'space must step cleanly');
      if (lv === 3) assert.strictEqual(sr.boss, true, 'space Lv 3 must spawn Boss');
      await page.waitForTimeout(80);
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, `v116_space_lv${lv}.png`);
        await page.screenshot({ path: p });
        spaceShots.push(p);
      }
      await page.evaluate(() => window.__game.MINI.home());
    }
    makeContactStrip(spaceShots, 'v116_space_strip.png');

    const newShots = [];
    for (const gid of ['merge', 'pinball', 'tetris']) {
      const res = await page.evaluate((id) => {
        const { MINI, GAME, UI } = window.__game;
        GAME.S.st.energy = 95;
        while (UI.hasModal()) UI.closeModal();
        MINI.start(id, 1);
        if (MINI.G.demo) MINI.G.demo();
        MINI.down(90, 220); MINI.move(110, 220); MINI.up(110, 220);
        for (let i = 0; i < 6; i++) MINI.update(1 / 60);
        for (let i = 0; i < 6; i++) MINI.update(1 / 120);
        const hook = MINI.G.st();
        MINI.api.levelUp();
        return { hook, coins: MINI.st.coins, level: MINI.st.level };
      }, gid);
      assert(res.coins > 0 && res.level === 2, gid + ' must award coins on levelUp');
      await page.waitForTimeout(80);
      if (SAVE_SHOTS) {
        const p = path.join(QA_DIR, `v116_${gid}.png`);
        await page.screenshot({ path: p });
        newShots.push(p);
      }
      await page.evaluate(() => window.__game.MINI.home());
    }
    makeContactStrip(newShots, 'v116_new_games.png');

    // 5. Device Launchers
    if (SAVE_SHOTS) {
      const lShots = [];
      await page.evaluate(() => window.__game.UI.openGames('phone'));
      await page.waitForTimeout(100);
      let p = path.join(QA_DIR, 'v116_l_phone.png'); await page.screenshot({ path: p }); lShots.push(p);
      await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.UI.openConsolePicker('switch2'); });
      await page.waitForTimeout(100);
      p = path.join(QA_DIR, 'v116_l_sw2.png'); await page.screenshot({ path: p }); lShots.push(p);
      await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.UI.openConsolePicker('ps5'); });
      await page.waitForTimeout(100);
      p = path.join(QA_DIR, 'v116_l_ps5.png'); await page.screenshot({ path: p }); lShots.push(p);
      await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.UI.openGames('pc'); });
      await page.waitForTimeout(100);
      p = path.join(QA_DIR, 'v116_l_pc.png'); await page.screenshot({ path: p }); lShots.push(p);
      await page.evaluate(() => window.__game.UI.closeSheet());
      makeContactStrip(lShots, 'v116_launchers.png');
    }

    assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
    console.log('verify_v116 PASS', { rotCount, voiceCache: vcMatch[1], shooCount: vCheck.totalChecked });
  } finally {
    await browser.close();
    srv.close();
  }
})();
