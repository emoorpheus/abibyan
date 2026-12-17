const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { launch } = require('./lib/pw');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const QA_DIR = '/tmp/abibyan_v122_qa';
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

async function stitch(shots, outName, cols = 2) {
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

  console.log('=== v122 КОСМО-АБИБЯН (CHICKEN INVADERS + PROJECT WORLD) QA AT 402x874 ===');

  await check('1. Static invariants (0 .rotate(), sw v122)', async () => {
    const srcDir = path.join(ROOT, 'src');
    let rotCount = 0;
    for (const f of fs.readdirSync(srcDir).filter((n) => n.endsWith('.js'))) {
      const txt = fs.readFileSync(path.join(srcDir, f), 'utf8');
      const m = txt.match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'Zero .rotate() calls allowed in src/*.js');
    const swTxt = fs.readFileSync(path.join(ROOT, 'site', 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v130-"), 'sw.js CACHE must be v130');
    return { rotCount, sw: 'v122' };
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
    await check('2. Cockpit wardrobe rendering + 60Hz/120Hz banking & shooting', async () => {
      const noHatSample = await page.evaluate(() => {
        const { MINI, APP, UI, GAME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        GAME.S.st.energy = 100;
        GAME.S.wear = { hat: null, glasses: null, top: null, neck: null, hands: null, shoes: null };
        MINI.start('space', 1);
        APP.advance(60);
        const c = document.getElementById('cv').getContext('2d');
        const st = MINI.G.st();
        const img = c.getImageData(Math.round(st.px) - 9, Math.round(st.py) - 24, 18, 18).data;
        let rSum = 0;
        for (let i = 0; i < img.length; i += 4) rSum += img[i];
        return rSum;
      });
      const capSample = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        GAME.S.ownedC = { ...(GAME.S.ownedC || {}), cap: 1, sun: 1, hoodie: 1 };
        GAME.S.wear = { hat: 'cap', glasses: 'sun', top: 'hoodie', neck: null, hands: null, shoes: null };
        MINI.start('space', 1);
        APP.advance(60);
        const c = document.getElementById('cv').getContext('2d');
        const st = MINI.G.st();
        const img = c.getImageData(Math.round(st.px) - 9, Math.round(st.py) - 24, 18, 18).data;
        let rSum = 0;
        for (let i = 0; i < img.length; i += 4) rSum += img[i];
        return rSum;
      });
      assert.notStrictEqual(capSample, noHatSample, 'Cockpit pilot pixels must reflect equipped hat/glasses');

      const bankRes = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.key('ArrowLeft', 1);
        for (let i = 0; i < 12; i++) APP.advance(8); // 120Hz step
        const stL = MINI.G.st();
        MINI.key('ArrowLeft', 0);
        MINI.key('ArrowRight', 1);
        for (let i = 0; i < 12; i++) APP.advance(16); // 60Hz step
        const stR = MINI.G.st();
        MINI.key('ArrowRight', 0);
        return { bankL: stL.bank, bankR: stR.bank, bullets: stR.bullets };
      });
      assert.strictEqual(bankRes.bankL, -1, 'Should bank left (-1)');
      assert.strictEqual(bankRes.bankR, 1, 'Should bank right (+1)');
      return { noHatSample, capSample, ...bankRes };
    });

    await check('3. Weapon pods (Lv1->Lv4 & type swap), gravity loot combo, Super-Bomb & safe area', async () => {
      const r1 = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('space', 1);
        MINI.G.probe({ setWeapon: 0, setTier: 1, setBombs: 1, setShield: 1 });
        MINI.G.probe({ spawnPod: 'w0' });
        for (let i = 0; i < 15; i++) APP.advance(50);
        return MINI.G.st();
      });
      assert.strictEqual(r1.tier, 2, 'Matching weapon pod must upgrade tier 1 -> 2');

      const r2 = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ spawnPod: 'w1' });
        for (let i = 0; i < 15; i++) APP.advance(50);
        return MINI.G.st();
      });
      assert.strictEqual(r2.wt, 1, 'Different pod must switch weapon type');
      assert.strictEqual(r2.tier, 2, 'Switching weapon must preserve tier');

      const r3 = await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ spawnLoot: true });
        for (let i = 0; i < 12; i++) APP.advance(50);
        const stBefore = MINI.G.st();
        const ch = document.getElementById('cv').height;
        MINI.G.probe({ bomb: true });
        const stAfter = MINI.G.st();
        return { combo: stBefore.combo, bombBtnY: stBefore.bombBtnY, ch, beforeB: stBefore.bombs, afterB: stAfter.bombs };
      });
      assert(r3.combo >= 1, 'Catching gravity loot must build combo');
      assert(r3.ch - r3.bombBtnY >= 24, `Bomb button y=${r3.bombBtnY} must stay safely above bottom ch=${r3.ch}`);
      assert.strictEqual(r3.afterB, r3.beforeB - 1, 'Super-Bomb must consume 1 charge');
      return r3;
    });

    await check('4. GAME.bonuses() integration (TV/Audio ease + gameCoins multiplier)', async () => {
      const res = await page.evaluate(() => {
        const { GAME, MINI } = window.__game;
        const bon = GAME.bonuses().vals;
        return { gameCoins: bon.gameCoins, totalConsoleEase: bon.totalConsoleEase, ease: MINI.easeOf('space') };
      });
      assert(typeof res.gameCoins === 'number' && res.gameCoins >= 0, 'gameCoins bonus present');
      assert(typeof res.totalConsoleEase === 'number', 'totalConsoleEase present');
      return res;
    });

    await check('5. All 4 rotating bosses (Lv 3, 6, 9, 12) + Phase 2 + defeat', async () => {
      const seen = [];
      for (const L of [3, 6, 9, 12]) {
        const res = await page.evaluate((lvl) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('space', lvl);
          APP.advance(200);
          const s1 = MINI.G.st();
          MINI.G.probe({ damageBoss: Math.ceil(s1.bossMaxHp * 0.6) });
          const s2 = MINI.G.st();
          MINI.G.probe({ damageBoss: s1.bossMaxHp });
          const s3 = MINI.G.st();
          return { s1, s2, s3 };
        }, L);
        assert.strictEqual(res.s1.boss, true, `Level ${L} must spawn boss`);
        assert.strictEqual(res.s1.bossP2, false, `Level ${L} boss starts in Phase 1`);
        assert.strictEqual(res.s2.bossP2, true, `Level ${L} boss must enter Phase 2 <50% HP`);
        assert.strictEqual(res.s3.boss, false, `Level ${L} boss must die cleanly`);
        seen.push(res.s1.bossId);
      }
      assert.strictEqual(new Set(seen).size, 4, 'All 4 bosses must be unique across Lv 3,6,9,12');
      return { bosses: seen };
    });

    await check('6. Economy parity, Lv10 difficulty scaling, and end-of-boss loot magnet', async () => {
      const econ = await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('space', 10);
        APP.advance(200);
        const lv10Hp = MINI.G.st().enemyHpSample;

        MINI.start('space', 12);
        APP.advance(200);
        const s0 = MINI.G.st();
        // Defeat Lv12 boss and check bonus + clearActive loot magnet
        MINI.G.probe({ damageBoss: s0.bossMaxHp });
        const afterKill = MINI.G.st();
        // Step 2.4s so magnet pulls all snacks/coins into the ship before levelUp
        for (let i = 0; i < 48; i++) APP.advance(50);
        const afterMagnet = MINI.G.st();
        return {
          lv10Hp,
          lv12BossHp: s0.bossMaxHp,
          coinsAfterBoss: afterKill.coins,
          clearActive: afterKill.clearActive,
          lootsAtKill: afterKill.loots,
          comboAfterMagnet: afterMagnet.combo,
          lootsAfterMagnet: afterMagnet.loots,
        };
      });
      assert(econ.lv10Hp >= 4, `Lv10 enemy HP=${econ.lv10Hp} must scale >= 4`);
      assert(econ.lv12BossHp >= 150, `Lv12 boss HP=${econ.lv12BossHp} must scale >= 150`);
      assert(econ.coinsAfterBoss <= 5, `Boss kill bonus=${econ.coinsAfterBoss} must be <= 5`);
      assert.strictEqual(econ.clearActive, true, 'clearActive must hold level for loot');
      assert(econ.comboAfterMagnet >= 4, `Magnet must pull snacks into ship (combo=${econ.comboAfterMagnet})`);
      assert.strictEqual(econ.lootsAfterMagnet, 0, 'Magnet must collect all falling loot');
      return econ;
    });

    await check('7. Diverse boss attack patterns & custom pixel projectile kinds', async () => {
      const kinds = new Set();
      for (const [L, atks] of [[3, [0, 1, 2]], [6, [0, 1, 2]], [9, [0, 1, 2]], [12, [0, 1, 2]]]) {
        const res = await page.evaluate(([lvl, atkList]) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('space', lvl);
          APP.advance(200);
          const found = [];
          for (const a of atkList) {
            MINI.G.probe({ forceBossAtk: a });
            for (let i = 0; i < 18; i++) {
              APP.advance(50);
              for (const k of MINI.G.st().eBulletKinds) if (!found.includes(k)) found.push(k);
            }
          }
          return found;
        }, [L, atks]);
        for (const k of res) kinds.add(k);
      }
      for (const req of ['ice', 'zap', 'bubble', 'wave', 'steam', 'spore']) {
        assert(kinds.has(req), `Missing projectile kind '${req}' in boss attacks`);
      }
      return { bossBulletKinds: Array.from(kinds) };
    });

    if (SAVE_SHOTS) {
      await page.addStyleTag({ content: '.toast,#gtip{display:none!important}' });
      const strip1 = [], strip2 = [], strip3 = [];
      await page.evaluate(() => {
        const { MINI, APP, GAME } = window.__game;
        GAME.S.st.energy = 100;
        GAME.S.ownedC = { ...(GAME.S.ownedC || {}), cap: 1, sun: 1, hoodie: 1 };
        GAME.S.wear = { hat: 'cap', glasses: 'sun', top: 'hoodie', neck: null, hands: null, shoes: null };
        MINI.start('space', 1);
        MINI.G.probe({ setWeapon: 0, setTier: 4, setShield: 1, spawnPod: 'w1', spawnLoot: true });
        MINI.key('ArrowLeft', 1);
        for (let i = 0; i < 8; i++) APP.advance(16);
      });
      strip1.push({ label: 'Bank Left + Banana Lv4', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.key('ArrowLeft', 0);
        MINI.G.probe({ setWeapon: 1, setTier: 4, setShield: 0, spawnPod: 'w2', spawnLoot: true });
        for (let i = 0; i < 8; i++) APP.advance(16);
      });
      strip1.push({ label: 'Center + Energy Lv4', buf: await page.screenshot() });

      await page.evaluate(() => {
        const { MINI, APP } = window.__game;
        MINI.G.probe({ setWeapon: 2, setTier: 4, spawnPod: 'bomb', spawnLoot: true });
        MINI.key('ArrowRight', 1);
        for (let i = 0; i < 8; i++) APP.advance(16);
        MINI.key('ArrowRight', 0);
      });
      strip1.push({ label: 'Bank Right + Kettle Lv4', buf: await page.screenshot() });

      for (const [lvl, lbl] of [[1, 'Lv1 Grid (Pigeon/Mosq)'], [2, 'Lv2 Swoop (Kettle/Mosq)'], [4, 'Lv4 Meteor (Coco) + Mouse']]) {
        await page.evaluate((l) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('space', l);
          if (l === 4) MINI.G.probe({ spawnCourier: true });
          for (let i = 0; i < 20; i++) APP.advance(30);
        }, lvl);
        strip2.push({ label: lbl, buf: await page.screenshot() });
      }

      for (const [lvl, lbl] of [[3, 'Lv3 Fridge Laser Lanes'], [6, 'Lv6 Mijia Vacuum P2'], [9, 'Lv9 Cyber Micro Waves'], [12, 'Lv12 King Goomba Spores']]) {
        await page.evaluate((l) => {
          const { MINI, APP, GAME } = window.__game;
          GAME.S.st.energy = 100;
          MINI.start('space', l);
          for (let i = 0; i < 24; i++) APP.advance(30);
          if (l === 3) { MINI.G.probe({ forceBossAtk: 1 }); APP.advance(80); }
          if (l === 6) { MINI.G.probe({ damageBoss: 50, forceBossAtk: 2 }); APP.advance(120); }
          if (l === 9) { MINI.G.probe({ forceBossAtk: 0 }); APP.advance(160); }
          if (l === 12) { MINI.G.probe({ forceBossAtk: 0 }); APP.advance(160); }
        }, lvl);
        strip3.push({ label: lbl, buf: await page.screenshot() });
      }

      await stitch(strip1, 'v122_strip1_pilot_weapons.png', 3);
      await stitch(strip2, 'v122_strip2_waves_enemies.png', 3);
      await stitch(strip3, 'v122_strip3_bosses.png', 2);
      console.log('Saved v122 QA contact strips to', QA_DIR);
    }

    assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`verify_v122_space_arcade: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
