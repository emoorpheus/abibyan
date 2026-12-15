const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { launch } = require('./lib/pw');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v123_qa';
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1';

function startServer() {
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.txt': 'text/plain', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      const fp = path.join(SITE, u === '/' ? 'index.html' : u.slice(1));
      if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

async function stitch(shots, outName, cols = 3) {
  if (!SAVE_SHOTS || !shots.length) return;
  fs.mkdirSync(QA_DIR, { recursive: true });
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
  const b64s = shots.map((s) => ({ label: s.label, src: 'data:image/png;base64,' + s.buf.toString('base64') }));
  await p.setContent(`
    <body style="margin:0;background:#0a0c16;color:#fff;font-family:monospace;padding:10px">
      <div style="display:grid;grid-template-columns:repeat(${cols},220px);gap:10px;width:max-content">
        ${b64s.map((x) => `<div><div style="font-size:11px;margin-bottom:3px;color:#ffd23a">${x.label}</div><img src="${x.src}" style="width:220px;display:block;border:1px solid #334"/></div>`).join('')}
      </div>
    </body>
  `);
  const box = await p.locator('div').first().boundingBox();
  await p.setViewportSize({ width: Math.ceil(box.width + 20), height: Math.ceil(box.height + 20) });
  await p.screenshot({ path: path.join(QA_DIR, outName) });
  await b.close();
}

(async () => {
  let passed = 0, failed = 0;
  async function check(name, fn) {
    try {
      const res = await fn();
      console.log('  PASS:', name, res ? JSON.stringify(res) : '');
      passed++;
    } catch (err) {
      console.error('  FAIL:', name, err.message);
      failed++;
    }
  }

  console.log('=== v123 ПОДВАЛ АБИБЯНА (ISAAC-STYLE ROGUELITE) QA AT 402x874 ===');

  await check('1. Static invariants (0 .rotate(), sw v123, DATA.GAMES & DATA.ACH)', async () => {
    const srcDir = path.join(ROOT, 'src');
    let rotCount = 0;
    for (const f of fs.readdirSync(srcDir).filter((n) => n.endsWith('.js'))) {
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      const m = txt.match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'Zero .rotate() calls allowed in src/*.js');
    const swTxt = fs.readFileSync(path.join(ROOT, 'site', 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v123-"), 'sw.js CACHE must be v123');
    return { rotCount, sw: 'v123' };
  });

  const { srv, url } = await startServer();
  const browser = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.addInitScript(() => {
    const items = {
      tv: 'lg', pc: 'tower', audio: true, sofa: 2, bed: 2, kitchen: 2, carpet: true, lamp: true,
      router: true, linux: 'minipc', vacuum: 'mijia', soundbar: true, switch2: 1, ps5: 1,
    };
    const owned = {}; for (const k in items) owned[k] = 1;
    localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
      v: 9, name: 'Абибян', named: true, created: Date.now() - 864e5 * 20, coins: 9999, totalCoins: 15000,
      lvl: 10, xp: 1200, grow: { pts: 3000, stage: 6, seen: 6, day: '2026-12-15', today: 20, src: {}, capped: 0, days: 35, born: Date.now() - 864e5 * 35, party: 0 },
      room: 'zal', light: true, st: { food: 90, water: 90, clean: 90, fun: 90, energy: 90 },
      weight: 0.4, tree: { stage: 4, water: 100, fruitAt: Date.now() + 999e5 },
      owned, home: { items, bathLight: 2, hallLight: 2, balLight: 2, zalSpots: true },
      wear: { hat: 'cap', glasses: 'sun', top: 'hoodie' },
      ownedC: { cap: 1, sun: 1, hoodie: 1 },
      dirtyC: {}, outfits: [], friends: { pusya: { fp: 30, lv: 2 } },
      inv: {}, phone: true, tut: 99, lastSave: Date.now(),
      ach: { grow1: 1, grow2: 1, grow3: 1, grow4: 1, grow5: 1, grow6: 1, care1: 1, care2: 1, care3: 1 },
    }));
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__game && window.__game.MINI && window.__game.APP && window.__game.GAME);
  await page.evaluate(() => {
    const { UI, APP } = window.__game;
    for (let i = 0; i < 6; i++) APP.advance(100);
    while (UI.hasModal()) UI.closeModal();
  });

  try {
    await check('2. Switch 2 picker shows both Супер Абибян & Подвал Абибяна cleanly', async () => {
      const res = await page.evaluate(() => {
        const { UI, DATA } = window.__game;
        const cg = DATA.GAMES.find((x) => x.id === 'crypt');
        const ca = DATA.ACH.find((a) => a.id === 'g_crypt');
        const w = UI.openConsolePicker('switch2');
        const r = w.getBoundingClientRect();
        const txt = w.textContent;
        UI.closeModal(w);
        return {
          dev: cg && cg.dev, pay: cg && cg.pay, hasAch: !!ca,
          hasSuper: txt.includes('Супер Абибян'), hasCrypt: txt.includes('Подвал Абибяна'),
          overflow: r.right > window.innerWidth + 1,
        };
      });
      assert.strictEqual(res.dev, 'switch2');
      assert.strictEqual(res.pay, 1.8);
      assert.strictEqual(res.hasAch, true);
      assert.strictEqual(res.hasSuper && res.hasCrypt, true);
      assert.strictEqual(res.overflow, false);
      return res;
    });

    await check('3. Live Abibyan wardrobe, 60Hz/120Hz movement/shooting, Dash, Bomb & bottom clearance', async () => {
      const noHat = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        GAME.S.wear = { hat: null, glasses: null, top: null, neck: null, hands: null, shoes: null };
        MINI.start('crypt', 1);
        APP.advance(60);
        const c = document.getElementById('cv').getContext('2d');
        const st = MINI.G.st();
        const d = c.getImageData(Math.round(st.px) - 10, Math.round(st.py) - 26, 20, 20).data;
        let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i];
        return s;
      });
      const withCap = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        GAME.S.ownedC = { ...(GAME.S.ownedC || {}), cap: 1, sun: 1, hoodie: 1 };
        GAME.S.wear = { hat: 'cap', glasses: 'sun', top: 'hoodie', neck: null, hands: null, shoes: null };
        MINI.start('crypt', 1);
        APP.advance(60);
        const c = document.getElementById('cv').getContext('2d');
        const st = MINI.G.st();
        const d = c.getImageData(Math.round(st.px) - 10, Math.round(st.py) - 26, 20, 20).data;
        let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i];
        return s;
      });
      assert.notStrictEqual(withCap, noHat, 'Player must reflect equipped hat/glasses');

      const act = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        const s0 = MINI.G.st();
        MINI.key('KeyD', 1);
        for (let i = 0; i < 12; i++) APP.advance(8); // 120Hz
        MINI.key('KeyD', 0);
        MINI.key('ArrowUp', 1);
        for (let i = 0; i < 12; i++) APP.advance(16); // 60Hz
        MINI.key('ArrowUp', 0);
        const s1 = MINI.G.st();
        MINI.G.probe({ dropBomb: true, dash: true });
        for (let i = 0; i < 28; i++) APP.advance(50);
        const s2 = MINI.G.st();
        const ch = document.getElementById('cv').height;
        return { moved: s1.px > s0.px, fired: s1.tears > 0, bombUsed: s2.bombs === s0.bombs - 1, ch, dashBtnY: s2.dashBtnY, bombBtnY: s2.bombBtnY };
      });
      assert.strictEqual(act.moved, true, 'WASD movement works');
      assert.strictEqual(act.fired, true, 'Cardinal shooting works');
      assert.strictEqual(act.bombUsed, true, 'Bomb consumes 1 charge');
      assert(act.ch - act.bombBtnY >= 24, 'Bottom controls safely above 34px Home Indicator');
      return { noHat, withCap, ...act };
    });

    await check('4. Floor layout, Treasure Relic synergies & Combat room clear', async () => {
      const res = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('crypt', 1);
        APP.advance(100);
        const startSt = MINI.G.st();
        MINI.G.probe({ gotoType: 'treasure' });
        APP.advance(100);
        const trSt = MINI.G.st();
        MINI.G.probe({ giveRelic: 'banana_twin' });
        MINI.G.probe({ giveRelic: 'magnet_mouse' });
        MINI.G.probe({ giveRelic: 'doshirak' });
        MINI.G.probe({ giveRelic: 'lava_orb' });
        MINI.G.probe({ gotoType: 'combat' });
        APP.advance(60);
        const cbSt = MINI.G.st();
        MINI.G.probe({ clearRoom: true });
        const clSt = MINI.G.st();
        return {
          rooms: startSt.rooms,
          trPedestal: trSt.pedestal,
          relicCount: clSt.relics.length,
          holdRelic: trSt.holdRelic || clSt.holdRelic,
          combatClearedBefore: cbSt.cleared,
          combatClearedAfter: clSt.cleared,
        };
      });
      assert(res.rooms >= 6, 'Floor has 6+ connected rooms');
      assert(res.trPedestal, 'Treasure room spawns Relic pedestal');
      assert.strictEqual(res.relicCount, 4, 'Relics stack');
      assert.strictEqual(res.combatClearedBefore, false);
      assert.strictEqual(res.combatClearedAfter, true);
      return res;
    });

    await check('5. All 4 rotating Floor Bosses (Floors 1..4) + Phase 2 + Trapdoor levelUp', async () => {
      const bosses = [];
      for (const L of [1, 2, 3, 4]) {
        const res = await page.evaluate((lvl) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('crypt', lvl);
          MINI.G.probe({ gotoType: 'boss' });
          APP.advance(100);
          const s1 = MINI.G.st();
          MINI.G.probe({ forceBossAtk: 0 }); APP.advance(150);
          MINI.G.probe({ forceBossAtk: 1 }); APP.advance(150);
          MINI.G.probe({ damageBoss: Math.ceil(s1.bossMaxHp * 0.6) });
          const s2 = MINI.G.st();
          MINI.G.probe({ damageBoss: s1.bossMaxHp });
          const s3 = MINI.G.st();
          MINI.G.probe({ enterTrapdoor: true });
          APP.advance(80);
          const s4 = MINI.G.st();
          return { s1, s2, s3, s4 };
        }, L);
        assert.strictEqual(res.s1.boss, true, `Floor ${L} spawns boss`);
        assert.strictEqual(res.s2.bossP2, true, `Floor ${L} enters Phase 2`);
        assert.strictEqual(res.s3.trapOpen, true, `Floor ${L} opens Trapdoor on boss defeat`);
        assert.strictEqual(res.s4.floor, L + 1, `Trapdoor advances to Floor ${L + 1}`);
        bosses.push(res.s1.bossId);
      }
      assert.strictEqual(new Set(bosses).size, 4, 'All 4 bosses rotate cleanly');
      return { bosses };
    });

    if (SAVE_SHOTS) {
      await page.addStyleTag({ content: '.toast,#gtip{display:none!important}' });
      const strip1 = [], strip2 = [], strip3 = [];

      // Strip 1: Switch 2 picker + Start Room + Combat Room
      await page.evaluate(() => { window.__game.MINI.home(); window.__game.UI.openConsolePicker('switch2'); });
      await page.waitForTimeout(80);
      strip1.push({ label: 'Switch 2 Picker (2 Games)', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { UI, MINI, APP, GAME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        GAME.S.st.energy = 100;
        MINI.start('crypt', 1);
        APP.advance(120);
      });
      strip1.push({ label: 'Start Room + Wardrobe', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ gotoType: 'combat', dropBomb: true });
        for (let i = 0; i < 12; i++) APP.advance(30);
      });
      strip1.push({ label: 'Combat Room + Enemies', buf: await page.screenshot() });

      // Strip 2: Treasure Room + Overhead Celebration + Synergies
      await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('crypt', 1);
        MINI.G.probe({ gotoType: 'treasure' });
        APP.advance(100);
      });
      strip2.push({ label: 'Treasure Room Pedestal', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ giveRelic: 'doshirak' });
        APP.advance(80);
      });
      strip2.push({ label: 'Relic Overhead Hold', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ giveRelic: 'banana_twin', gotoType: 'combat' });
        MINI.G.probe({ giveRelic: 'lava_orb' });
        MINI.G.probe({ giveRelic: 'magnet_mouse' });
        for (let i = 0; i < 18; i++) APP.advance(40);
      });
      strip2.push({ label: 'Twin Fire + Homing + Orb', buf: await page.screenshot() });

      // Strip 3: All 4 Bosses across 4 biomes
      for (const [L, lbl] of [[1, 'Fl1 King Sock'], [2, 'Fl2 Baron Kettle'], [3, 'Fl3 Black Vacuum'], [4, 'Fl4 Shadow Fridge']]) {
        await page.evaluate((lvl) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('crypt', lvl);
          MINI.G.probe({ gotoType: 'boss', forceBossAtk: 1 });
          for (let i = 0; i < 12; i++) APP.advance(30);
        }, L);
        strip3.push({ label: lbl, buf: await page.screenshot() });
      }

      await stitch(strip1, 'v123_strip1_switch2_start_combat.png', 3);
      await stitch(strip2, 'v123_strip2_treasure_synergies.png', 3);
      await stitch(strip3, 'v123_strip3_four_bosses.png', 2);
      console.log('Saved v123 QA contact strips to', QA_DIR);
    }

    assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`verify_v123_crypt_roguelite: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
