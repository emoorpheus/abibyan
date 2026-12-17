'use strict';
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const pw = require('./lib/pw');

const ROOT = path.resolve(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1';
const QA_DIR = '/tmp/abibyan_v117_qa';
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

(async () => {
  const { srv, url } = await startServer();
  const browser = await pw.launch();
  const errors = [];

  try {
    // 1. Static checks: 0 .rotate(, v117 SW cache
    const srcFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
    let rotCount = 0;
    for (const f of srcFiles) {
      const m = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').match(/\.rotate\(/g);
      if (m) rotCount += m.length;
    }
    assert.strictEqual(rotCount, 0, 'Zero .rotate( calls allowed in src/');

    const swTxt = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    assert(swTxt.includes("CACHE = 'abibyan-v129-"), 'sw.js CACHE must be v129');

    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    // Seed with legacy v116 save containing merge/pinball/tetris records, achievements, and tournament
    await page.addInitScript(() => {
      if (localStorage.getItem('martyn_tamagotchi_v1')) return;
      const save = {
        v: 9, name: 'Абибян', named: true, phone: true, tut: 99,
        coins: 5000, totalCoins: 6000, xp: 40, lvl: 10, kg: 6.5,
        st: { food: 90, fun: 90, energy: 95, clean: 90 },
        grow: { pts: 200, stage: 8, seen: 8, day: '2026-12-15', today: 5, src: {}, capped: 0, days: 60, born: Date.now() - 864000000, party: 0 },
        home: { items: { tv: 'none', pc: 'none', vacuum: 'none', linux: 'none' } },
        owned: {},
        ownedC: { cap: 1, hoodie: 1, scarf: 1, slippers: 1 },
        wear: { hat: 'cap', glasses: null, top: null, bottom: null, neck: null, feet: null },
        dasha: { gift: '2026-01-01', start: '2026-01-01', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
        daily: { last: '2026-12-15', streak: 5 },
        inv: { milk: 4, banana: 5, pancake: 2 },
        best: { catch: 5, bongo: 4, gym: 4, merge: 9, tetris: 7, pinball: 5, stack: 5, super: 4, race: 4, space: 3 },
        ach: { first_meal: 1, g_merge: 1, g_tetris: 1, g_pinball: 1 },
        tour: { wk: '2026-12-15', gid: 'merge', ref: 9, fin: { pusya: 8, monty: 7, mosq: 6, zhuk: 5 }, me: 0, wins: 1, res: null },
        friends: { pusya: { fp: 65, md: 85 }, monty: { fp: 55, md: 80 }, mosq: { fp: 55, md: 80 }, zhuk: { fp: 55, md: 80 } },
      };
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify(save));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__game && window.__game.APP && window.__game.MINI && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.waitForTimeout(250);

    // 2. Clean removal & save migration (load + importCode)
    const mig = await page.evaluate(() => {
      const { DATA, GAME, TOUR, AUDIO, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
      const dead = ['merge', 'pinball', 'tetris', 'roofs', 'brick', 'palmdef', 'maze'];
      const impObj = {
        v: 9, name: 'Абибян', named: true, phone: true, tut: 99, coins: 777, lvl: 5, kg: 6.2, xp: 12,
        st: { food: 80, fun: 80, energy: 80, clean: 80 },
        best: { catch: 3, merge: 8, pinball: 6, tetris: 4, space: 2 },
        ach: { first_meal: 1, g_pinball: 1 },
        tour: { wk: '2026-12-15', gid: 'tetris', ref: 4, fin: { pusya: 4 }, me: 0, wins: 0, res: null },
        ownedC: { cap: 1 },
      };
      const snap = GAME.exportCode();
      const impOk = GAME.importCode(JSON.stringify(impObj));
      const impHasDead = dead.some((id) => Object.prototype.hasOwnProperty.call(GAME.S.best, id));
      const impTourGid = TOUR.cur() ? TOUR.cur().gid : null;
      const impCoins = GAME.S.coins;
      const impXp = GAME.S.xp;
      // Restore main save
      GAME.importCode(snap);
      return {
        anyDeadGame: DATA.GAMES.some((g) => dead.includes(g.id)),
        anyDeadAch: DATA.ACH.some((a) => ['g_merge', 'g_tetris', 'g_pinball'].includes(a.id)),
        anyDeadTour: dead.some((id) => TOUR.POOL.includes(id)),
        anyDeadTrack: dead.some((id) => !!AUDIO.TRACKS[id]),
        anyDeadBest: dead.some((id) => Object.prototype.hasOwnProperty.call(GAME.S.best, id)),
        anyDeadAchSaved: ['g_merge', 'g_tetris', 'g_pinball'].some((k) => Object.prototype.hasOwnProperty.call(GAME.S.ach, k)),
        coins: GAME.S.coins, xp: GAME.S.xp, lvl: GAME.S.lvl,
        tourGid: TOUR.cur() ? TOUR.cur().gid : null,
        hasSpace: DATA.GAMES.some((g) => g.id === 'space'),
        impOk, impHasDead, impTourGid, impCoins, impXp,
      };
    });
    assert.strictEqual(mig.anyDeadGame, false, 'Dead games must be absent from DATA.GAMES');
    assert.strictEqual(mig.anyDeadAch, false, 'Dead game achievements must be absent from DATA.ACH');
    assert.strictEqual(mig.anyDeadTour, false, 'Dead games must be absent from TOUR.POOL');
    assert.strictEqual(mig.anyDeadTrack, false, 'Dead games must be absent from AUDIO.TRACKS');
    assert.strictEqual(mig.anyDeadBest, false, 'Legacy best keys must be stripped');
    assert.strictEqual(mig.anyDeadAchSaved, false, 'Legacy dead achievements must be stripped');
    assert(mig.coins >= 5000, 'Coins preserved without loss: ' + mig.coins);
    assert.strictEqual(mig.xp, 40, 'XP preserved');
    assert.strictEqual(mig.hasSpace, true, 'Space must remain in DATA.GAMES');
    assert(!['merge', 'pinball', 'tetris'].includes(mig.tourGid), 'Legacy tour must re-roll');
    assert.strictEqual(mig.impOk, true, 'importCode must accept legacy save');
    assert.strictEqual(mig.impHasDead, false, 'importCode must strip dead best keys');
    assert.strictEqual(mig.impCoins, 777);
    assert.strictEqual(mig.impXp, 12);
    assert.notStrictEqual(mig.impTourGid, 'tetris');

    // 3. Catalog coverage: 100% of CLOTHES, DECOR, UPGRADES have perks, all 9 SETS valid
    const cat = await page.evaluate(() => {
      const { DATA } = window.__game;
      const noCloth = Object.keys(DATA.CLOTHES).filter((k) => !DATA.CLOTHES[k].perk || !DATA.fmtPerks(DATA.CLOTHES[k].perk));
      const noDecor = Object.keys(DATA.DECOR).filter((k) => !DATA.DECOR[k].perk || !DATA.fmtPerks(DATA.DECOR[k].perk));
      const noUp = [];
      for (const [k, u] of Object.entries(DATA.UPGRADES)) {
        for (const s of u.steps) if (!s.none && (!s.perk || !DATA.fmtPerks(s.perk))) noUp.push(k + ':' + s.v);
      }
      const seen = new Set(), dupSets = [];
      for (const st of DATA.SETS) {
        const slots = new Set();
        for (const cid of st.items) {
          if (seen.has(cid) || !DATA.CLOTHES[cid]) dupSets.push(cid);
          seen.add(cid);
          const sl = DATA.CLOTHES[cid].slot;
          if (slots.has(sl)) dupSets.push(st.id + ':' + sl);
          slots.add(sl);
        }
      }
      return { clothCount: Object.keys(DATA.CLOTHES).length, decorCount: Object.keys(DATA.DECOR).length, setCount: DATA.SETS.length, noCloth, noDecor, noUp, dupSets };
    });
    assert.deepStrictEqual(cat.noCloth, [], 'Every clothing item must have a perk');
    assert.deepStrictEqual(cat.noDecor, [], 'Every decor/tech item must have a perk');
    assert.deepStrictEqual(cat.noUp, [], 'Every upgrade step must have a perk');
    assert.deepStrictEqual(cat.dupSets, [], 'Sets must be valid and disjoint');
    assert.strictEqual(cat.setCount, 9);

    // 4. Functional before-vs-after bonus probes
    const probes = await page.evaluate(() => {
      const { GAME, MINI, DATA } = window.__game;
      const cleanGear = () => {
        GAME.S.owned = {}; GAME.S.ownedC = { cap: 1, hoodie: 1, scarf: 1, slippers: 1 };
        GAME.S.wear = { hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null };
        GAME.S.home.items = { tv: 'none', pc: 'none', vacuum: 'none', linux: 'none' };
        GAME.S.clothDirt = {};
      };

      // 4a. PC upgrades: reduce mini-game energy cost & increase coins
      cleanGear();
      GAME.S.st.energy = 90;
      GAME.gameReward('catch', 3, 10, 3);
      const eBase = 90 - GAME.S.st.energy; // 5*3+3 = 18
      GAME.S.home.items.pc = 'tower';
      GAME.S.st.energy = 90;
      GAME.gameReward('catch', 3, 10, 3);
      const eTower = 90 - GAME.S.st.energy; // round(18 * 0.8) = 14

      // 4b. Mini-PC T1 & T2 progressively boost coins over multi-level runs
      cleanGear();
      GAME.S.st.energy = 95;
      const runCatch5 = () => { MINI.start('catch', 1); for (let i = 0; i < 6; i++) MINI.api.levelUp(); const c = MINI.st.coins; MINI.home(); return c; };
      const cBase6 = runCatch5();
      GAME.S.home.items.linux = 'tvbox';
      const cTvbox6 = runCatch5();
      GAME.S.home.items.linux = 'minipc';
      const cMinipc6 = runCatch5();

      // 4c. TV + Soundbar + Router ease console (Super, Race, Space) & global mini-games
      cleanGear();
      GAME.S.home.items.tv = 'hiper';
      GAME.S.owned.switch2 = 1; GAME.S.home.items.switch2 = 1;
      GAME.S.owned.ps5 = 1; GAME.S.home.items.ps5 = 1;
      const easeBase = MINI.easeOf('super'); // 0.03 from hiper
      MINI.start('race', 1); const rTimeBase = MINI.G.st().time; MINI.home();
      GAME.S.home.items.tv = 'lg';
      GAME.S.owned.soundbar = 1; GAME.S.home.items.soundbar = 1;
      GAME.S.owned.router = 1; GAME.S.home.items.router = 1;
      const easeMaxCon = MINI.easeOf('race'); // min(0.22, 0.15 + 0.05 + 0.02) = 0.22
      const easeSpace = MINI.easeOf('space');
      const easeRouter = MINI.easeOf('catch'); // 0.02
      MINI.start('race', 1); const rTimeBoost = MINI.G.st().time; MINI.home();

      // 4d. Robot Vacuum T1 & T2 progressively slow clothing soiling
      cleanGear();
      GAME.S.wear.top = 'hoodie';
      GAME.S.st = { food: 90, fun: 90, energy: 90, clean: 90 };
      GAME.simulate(3600, false);
      const dirtBase = GAME.clothDirt('hoodie');
      GAME.washClothes();
      GAME.S.home.items.vacuum = 'basic';
      GAME.S.st = { food: 90, fun: 90, energy: 90, clean: 90 };
      GAME.simulate(3600, false);
      const dirtBasic = GAME.clothDirt('hoodie');
      GAME.washClothes();
      GAME.S.home.items.vacuum = 'mijia';
      GAME.S.st = { food: 90, fun: 90, energy: 90, clean: 90 };
      GAME.simulate(3600, false);
      const dirtVac = GAME.clothDirt('hoodie');

      // 4e. Home decor & appliances: sleepRec, cookBoost (oven+eat), moodSlow, friendBoost, xpBoost, heistCalm
      cleanGear();
      GAME.S.st = { food: 40, fun: 50, energy: 20, clean: 80 };
      GAME.S.sleeping = true;
      GAME.simulate(1800, true);
      const sleepBase = GAME.S.st.energy;
      GAME.S.st.energy = 20;
      GAME.S.owned.dreamcatcher = 1; GAME.S.home.items.dreamcatcher = 1;
      GAME.S.owned.hammock = 1; GAME.S.home.items.hammock = 1;
      GAME.simulate(1800, true);
      const sleepBoost = GAME.S.st.energy;
      GAME.S.sleeping = false;

      // cookBoost: startOven + eat
      cleanGear();
      GAME.S.inv.porridge = 5;
      GAME.S.st.food = 10;
      GAME.S.oven = null; GAME.startOven('roast');
      const ovenDurBase = GAME.S.oven.readyAt - Date.now();
      GAME.eat('porridge');
      const foodAfterBaseEat = GAME.S.st.food;
      GAME.S.owned.micro = 1; GAME.S.home.items.micro = 1;
      GAME.S.owned.kettle = 1; GAME.S.home.items.kettle = 1;
      GAME.S.st.food = 10;
      GAME.S.oven = null; GAME.startOven('roast');
      const ovenDurBoost = GAME.S.oven.readyAt - Date.now();
      GAME.eat('porridge');
      const foodAfterBoostEat = GAME.S.st.food;
      GAME.S.oven = null;

      // moodSlow
      cleanGear();
      GAME.S.st = { food: 90, fun: 90, energy: 90, clean: 90 };
      GAME.simulate(3600, false);
      const funBaseAfter = GAME.S.st.fun;
      GAME.S.owned.guitar = 1; GAME.S.home.items.guitar = 1;
      GAME.S.owned.lava = 1; GAME.S.home.items.lava = 1;
      GAME.S.st = { food: 90, fun: 90, energy: 90, clean: 90 };
      GAME.simulate(3600, false);
      const funMoodAfter = GAME.S.st.fun;

      // friendBoost
      cleanGear();
      GAME.S.friends.pusya = { fp: 20, md: 50 };
      GAME.fgain('pusya', 20);
      const fpBaseDelta = GAME.S.friends.pusya.fp - 20;
      GAME.S.owned.toys = 1; GAME.S.home.items.toys = 1;
      GAME.S.owned.feeder = 1; GAME.S.home.items.feeder = 1;
      GAME.S.friends.pusya = { fp: 20, md: 50 };
      GAME.fgain('pusya', 20);
      const fpBoostDelta = GAME.S.friends.pusya.fp - 20;

      // xpBoost
      cleanGear();
      GAME.S.lvl = 5; GAME.S.xp = 0;
      GAME.addXP(30);
      const xpBase = GAME.S.xp;
      GAME.S.owned.telescope = 1; GAME.S.home.items.telescope = 1;
      GAME.S.lvl = 5; GAME.S.xp = 0;
      GAME.addXP(30);
      const xpBoost = GAME.S.xp;

      // heistCalm
      cleanGear();
      const heist0 = GAME.bonuses().vals.heistCalm;
      GAME.S.owned.lantern = 1; GAME.S.home.items.lantern = 1;
      GAME.S.ownedC.cap = 1; GAME.S.ownedC.sun = 1; GAME.S.ownedC.leather = 1; GAME.S.ownedC.cargo = 1;
      GAME.wearSet('street');
      const heistStreet = GAME.bonuses().vals.heistCalm;

      // 4f. Individual clothes + 2/4 & 4/4 tiered Set + Cozy Set + Outfits
      cleanGear();
      const set0 = GAME.bonuses().activeSets.length;
      GAME.S.ownedC.headband = 1; GAME.S.ownedC.sweats = 1; GAME.S.ownedC.medal = 1; GAME.S.ownedC.sneakers = 1;
      GAME.wear('headband'); GAME.wear('sweats');
      const sport2 = GAME.bonuses().sets.sport;
      GAME.wearSet('sport');
      const sport4 = GAME.bonuses().sets.sport;

      cleanGear();
      GAME.wearSet('cozy');
      const setCozy = GAME.bonuses().activeSets.map((x) => x.id);
      const sleepCozy = GAME.bonuses().vals.sleepRec; // hoodie 0.04 + slippers 0.03 + set 0.10 = 0.17
      const out = GAME.saveOutfit('Уют');
      GAME.wear('hoodie'); // remove 1 piece -> set must deactivate
      const setAfterRemove = GAME.bonuses().activeSets.length;
      GAME.applyOutfit(out.id);
      const setAfterOutfit = GAME.bonuses().activeSets.map((x) => x.id);

      // 4g. Max-stack safety caps check (own & equip everything)
      for (const k of Object.keys(DATA.DECOR)) { GAME.S.owned[k] = 1; GAME.S.home.items[DATA.DECOR[k].key] = DATA.DECOR[k].v; }
      for (const [k, u] of Object.entries(DATA.UPGRADES)) { GAME.S.home.items[k] = u.steps[u.steps.length - 1].v; }
      for (const k of Object.keys(DATA.CLOTHES)) GAME.S.ownedC[k] = 1;
      GAME.wearSet('royal');
      const maxB = GAME.bonuses();
      const capViolations = [];
      for (const k in DATA.BONUS_CAPS) {
        if (!Number.isFinite(maxB.vals[k]) || maxB.vals[k] > DATA.BONUS_CAPS[k] + 1e-6) capViolations.push(k);
      }
      if (maxB.vals.totalConsoleEase > 0.22 + 1e-6) capViolations.push('totalConsoleEase');
      GAME.S.st.energy = 50;
      GAME.gameReward('catch', 1, 5, 1);
      const minEnergyCost = 50 - GAME.S.st.energy;
      GAME.washClothes();
      GAME.soilWorn(10);
      const minClothSoil = GAME.clothDirt('royal_robe');

      return {
        eBase, eTower, cBase6, cTvbox6, cMinipc6, easeBase, easeMaxCon, easeSpace, easeRouter,
        rTimeBase, rTimeBoost, dirtBase, dirtBasic, dirtVac, sleepBase, sleepBoost,
        ovenDurBase, ovenDurBoost, foodAfterBaseEat, foodAfterBoostEat,
        funBaseAfter, funMoodAfter, fpBaseDelta, fpBoostDelta, xpBase, xpBoost,
        heist0, heistStreet,
        set0, sport2Tier: sport2 && sport2.tier && sport2.tier.need, sport4Tier: sport4 && sport4.tier && sport4.tier.need,
        setCozy, sleepCozy, setAfterRemove, setAfterOutfit,
        capViolations, minEnergyCost, minClothSoil,
      };
    });
    assert(probes.eTower < probes.eBase, 'Tower PC must reduce mini-game energy cost: ' + JSON.stringify(probes));
    assert(probes.cMinipc6 > probes.cTvbox6 && probes.cTvbox6 > probes.cBase6, 'Mini-PC T1 & T2 must progressively boost mini-game coins');
    assert(probes.easeMaxCon > probes.easeBase && probes.easeMaxCon <= 0.22 && probes.easeSpace === probes.easeMaxCon, 'Console ease must scale for Race & Space and cap <= 0.22');
    assert.strictEqual(probes.easeRouter, 0.02, 'Router must add 0.02 global ease');
    assert(probes.rTimeBoost > probes.rTimeBase, 'Console ease must give extra Race time');
    assert(probes.dirtVac < probes.dirtBasic && probes.dirtBasic < probes.dirtBase, 'Vacuum T1 & T2 must progressively slow clothing dirt');
    assert(probes.sleepBoost > probes.sleepBase, 'Dreamcatcher + Hammock must boost sleep recovery');
    assert(probes.ovenDurBoost < probes.ovenDurBase && probes.foodAfterBoostEat > probes.foodAfterBaseEat, 'Micro + Kettle cookBoost must shorten oven time & boost food gain');
    assert(probes.funMoodAfter > probes.funBaseAfter, 'Guitar + Lava moodSlow must reduce fun decay');
    assert(probes.fpBoostDelta > probes.fpBaseDelta, 'Toys + Feeder must boost friendship gain');
    assert(probes.xpBoost > probes.xpBase, 'Telescope must boost XP gain');
    assert(probes.heistStreet > probes.heist0, 'Lantern + Street set must increase heistCalm');
    assert.strictEqual(probes.set0, 0);
    assert.strictEqual(probes.sport2Tier, 2);
    assert.strictEqual(probes.sport4Tier, 4);
    assert.deepStrictEqual(probes.setCozy, ['cozy']);
    assert(Math.abs(probes.sleepCozy - 0.17) < 1e-4, 'Cozy set + pieces must give 0.17 sleepRec, got ' + probes.sleepCozy);
    assert.strictEqual(probes.setAfterRemove, 0, 'Removing 1 set piece must deactivate set bonus');
    assert.deepStrictEqual(probes.setAfterOutfit, ['cozy'], 'Applying Outfit must re-activate set bonus');
    assert.deepStrictEqual(probes.capViolations, [], 'All bonus caps must hold under max stack');
    assert(probes.minEnergyCost >= 2, 'Energy cost floor must remain >= 2');
    assert(probes.minClothSoil > 0, 'Clothes must still soil even at max clothDirt cap');

    // 5. UI & Layout QA at 402x874 (Shop Tech/Home, Wardrobe Slot/Sets/Outfits, Profile Bonuses, Device Launchers)
    if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });
    const uiChecks = {};
    const checkOverflow = async (shotName) => {
      await page.waitForTimeout(120);
      const ov = await page.evaluate(() => {
        const sh = document.getElementById('sheet');
        const m = document.getElementById('modal');
        const el = (m && m.querySelector('.mbox')) || (sh && sh.classList.contains('open') ? document.getElementById('sh-body') : null);
        return {
          docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          elOverflow: el ? el.scrollWidth > el.clientWidth + 2 : false,
        };
      });
      assert.strictEqual(ov.docOverflow, false, shotName + ' doc overflow');
      assert.strictEqual(ov.elOverflow, false, shotName + ' container overflow');
      if (SAVE_SHOTS && shotName) await page.screenshot({ path: path.join(QA_DIR, shotName) });
    };

    await page.evaluate(() => window.__game.UI.openShop('tech'));
    await checkOverflow('v117_shop_tech.png');
    await page.evaluate(() => window.__game.UI.openShop('home', 'balcony'));
    await checkOverflow('v117_shop_home.png');
    await page.evaluate(() => window.__game.UI.openShop('home', 'hall'));
    await checkOverflow('v117_shop_hall.png');
    await page.evaluate(() => window.__game.UI.openWardrobe('hat'));
    await checkOverflow('v117_wardrobe_slot.png');
    await page.evaluate(() => window.__game.UI.openWardrobe('sets'));
    uiChecks.setsHasWearBtn = await page.evaluate(() => !!document.querySelector('[data-wset]'));
    await checkOverflow('v117_wardrobe_sets.png');
    await page.evaluate(() => window.__game.UI.openWardrobe('outfits'));
    uiChecks.outfitHasSetTag = await page.evaluate(() => document.getElementById('sh-body').textContent.includes('Сет «'));
    await checkOverflow('v117_wardrobe_outfits.png');
    await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.UI.openProfile(); const pb = document.getElementById('p-bonuses'); if (pb) pb.open = true; });
    uiChecks.profileHasBonuses = await page.evaluate(() => !!document.getElementById('p-bonuses') && document.getElementById('p-bonuses').textContent.includes('Мои бонусы'));
    await checkOverflow('v117_profile_bonuses.png');

    // Launchers
    await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.UI.openGames('phone'); });
    await checkOverflow('v117_launch_phone.png');
    await page.evaluate(() => { window.__game.UI.closeSheet(); window.__game.UI.openConsolePicker('switch2'); });
    uiChecks.sw2DirectSuper = await page.evaluate(() => { const m = document.getElementById('modal'); return !!m && m.textContent.includes('Супер Абибян'); });
    await checkOverflow('v117_launch_sw2.png');
    await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.UI.openConsolePicker('ps5'); });
    uiChecks.ps5PickerBoth = await page.evaluate(() => { const m = document.getElementById('modal'); return !!m && m.textContent.includes('Банановые гонки') && m.textContent.includes('Космо-Абибян'); });
    await checkOverflow('v117_launch_ps5.png');
    await page.evaluate(() => { window.__game.UI.closeModal(); window.__game.UI.openGames('pc'); });
    await checkOverflow('v117_launch_pc.png');
    await page.evaluate(() => window.__game.UI.closeSheet());

    assert.strictEqual(uiChecks.setsHasWearBtn, true, 'Sets tab must show Надеть сет button');
    assert.strictEqual(uiChecks.outfitHasSetTag, true, 'Outfits tab must highlight active Set');
    assert.strictEqual(uiChecks.profileHasBonuses, true, 'Profile must show Мои бонусы summary');
    assert.strictEqual(uiChecks.sw2DirectSuper, true, 'Switch 2 must launch Супер Абибян directly');
    assert.strictEqual(uiChecks.ps5PickerBoth, true, 'PS5 Pro picker must show Race + Space');

    assert.strictEqual(errors.length, 0, 'Zero console/page errors: ' + errors.join('; '));
    console.log('verify_v117_bonuses PASS', { rotCount, cat, uiChecks });
  } finally {
    await browser.close();
    srv.close();
  }
})();
