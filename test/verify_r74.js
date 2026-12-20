'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'dist', 'site');
const SCRATCH = pw.shotsDir();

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
  console.log('=== STARTING ROUND 74 VERIFICATION (Vacuum, MiniPC, Offtopic Lines, Super Nerf, Diet Tea, Fridge Mouse) ===');
  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let passed = 0, failed = 0;

  const check = async (name, fn) => {
    try {
      const r = await fn();
      console.log(`PASS ${name}`, r !== undefined ? JSON.stringify(r) : '');
      passed++;
    } catch (e) {
      console.error(`FAIL ${name}:`, e.message);
      failed++;
    }
  };

  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    // Seed with legacy v9 save having old boolean/1 vacuum & linux to verify migration too!
    await page.addInitScript(() => {
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 2000, lvl: 8, kg: 6.0,
        grow: { pts: 900, stage: 5, seen: 5, day: '2026-12-05', today: 20, src: {}, capped: 0, days: 10, born: Date.now() - 86400e3 * 10, party: 0 },
        tut: 99, phone: true, room: 'hall',
        owned: { vacuum: 1, linux: 1, router: 1, washer: 1, switch2: 1 },
        home: { items: { tv: 'digma', pc: 'laptop', vacuum: 1, linux: 1, router: 1, washer: 1, switch2: 1 } },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.evaluate(() => {
      __game.AUDIO.init();
      const origPlay = __game.AUDIO.play.bind(__game.AUDIO);
      __game.AUDIO._calls = [];
      __game.AUDIO.play = function (id, ...rest) { __game.AUDIO._calls.push(id); return origPlay(id, ...rest); };
      while (__game.UI.hasModal()) __game.UI.closeModal();
    });

    // 1 & 2. Vacuum & Mini PC upgrades + migration + pixel rendering + gags
    await check('1.1 Legacy vacuum & linux migrate cleanly to upgrade steps and expose UPGRADES cards in hall shop', async () => {
      const info = await page.evaluate(() => {
        const { GAME, DATA, UI } = window.__game;
        const vacU = GAME.upgradeInfo('vacuum');
        const linU = GAME.upgradeInfo('linux');
        UI.openShop('home', 'hall');
        const html = document.getElementById('sh-body').innerHTML;
        return {
          placedVac: GAME.placed('vacuum'),
          placedLin: GAME.placed('linux'),
          vacCur: vacU && vacU.cur && vacU.cur.v,
          vacNext: vacU && vacU.next && vacU.next.v,
          linCur: linU && linU.cur && linU.cur.v,
          linNext: linU && linU.next && linU.next.v,
          hasVacCard: !!DATA.UPGRADES.vacuum && html.includes('data-up="vacuum"'),
          hasLinCard: !!DATA.UPGRADES.linux && html.includes('data-up="linux"'),
        };
      });
      assert.strictEqual(info.placedVac, true, 'Legacy vacuum must stay placed');
      assert.strictEqual(info.placedLin, true, 'Legacy linux must stay placed');
      assert.strictEqual(info.vacCur, 'basic');
      assert.strictEqual(info.vacNext, 'mijia');
      assert.strictEqual(info.linCur, 'tvbox');
      assert.strictEqual(info.linNext, 'minipc');
      assert(info.hasVacCard && info.hasLinCard, 'Hall shop must render both upgrade cards');
      return info;
    });

    await check('1.2 Upgrading vacuum & mini-pc updates sprites, dock silver station, USB/LED mini-pc & taps', async () => {
      await page.evaluate(() => {
        const { UI, HOME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('hall', true);
        window.advanceTime(100);
      });
      // Sample pixels of dock & tier 3 before upgrade
      const before = await page.evaluate(() => {
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        const ty = window.__game.HOME.topY();
        const boxAvg = (x, y, w, h) => {
          const d = ctx.getImageData(x, y + ty, w, h).data;
          let r = 0, g = 0, b = 0, n = w * h;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
          return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
        };
        return { dock: boxAvg(115, 211, 22, 18), box: boxAvg(150, 191, 21, 9) };
      });
      await page.screenshot({ path: path.join(SCRATCH, 'r74_hall_before_upgrades.png') });

      const after = await page.evaluate(() => {
        const { GAME, HOME, GAGS, ROOMS, UI } = window.__game;
        const okV = GAME.upgrade('vacuum');
        const okL = GAME.upgrade('linux');
        window.advanceTime(120);
        const cv = document.getElementById('cv');
        const ctx = cv.getContext('2d');
        const ty = HOME.topY();
        const boxAvg = (x, y, w, h) => {
          const d = ctx.getImageData(x, y + ty, w, h).data;
          let r = 0, g = 0, b = 0, n = w * h;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
          return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
        };
        const sp = ROOMS.spots('hall', GAME.S.home.items);
        HOME.down(sp.linux[0] + 8, sp.linux[1] + 5 + ty);
        HOME.up(sp.linux[0] + 8, sp.linux[1] + 5 + ty);
        window.advanceTime(700);
        const minipcBubble = UI.bubbleText;
        return {
          okV, okL,
          items: { vacuum: GAME.S.home.items.vacuum, linux: GAME.S.home.items.linux },
          dock: boxAvg(115, 211, 22, 18),
          box: boxAvg(150, 191, 21, 9),
          minipcBubble
        };
      });
      await page.screenshot({ path: path.join(SCRATCH, 'r74_hall_after_upgrades.png') });
      assert(after.okV && after.okL, 'Both upgrades must succeed');
      assert.strictEqual(after.items.vacuum, 'mijia');
      assert.strictEqual(after.items.linux, 'minipc');
      // Silver Mijia station is noticeably brighter than old black tower/wall gap, silver Mini PC brighter than black linux box
      assert(after.dock[0] + after.dock[1] + after.dock[2] > before.dock[0] + before.dock[1] + before.dock[2] + 40,
        `Mijia silver dock must render brighter silver vs old dark dock: ${JSON.stringify({ before, after })}`);
      assert(after.box[0] + after.box[1] + after.box[2] > before.box[0] + before.box[1] + before.box[2] + 40,
        `Silver Mini PC must render lighter metallic casing vs black linux box: ${JSON.stringify({ before, after })}`);
      return { before, after };
    });

    // 3. Frequent off-topic lines
    await check('3.1 Monkey frequently drops "Интереееесный Вариаант" and "Это мой любимый персонаж - ГУМБА!!" off-topic', async () => {
      const res = await page.evaluate(() => {
        const { HOME, UI, GAME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        GAME.S.st = { food: 75, fun: 75, energy: 75, clean: 75 };
        let gumba = 0, vari = 0, total = 0;
        for (let i = 0; i < 120; i++) {
          HOME.idleTalk && HOME.idleTalk();
          const tx = UI.bubbleText || '';
          total++;
          if (/гумб/i.test(tx)) gumba++;
          if (/вариа+нт/i.test(tx)) vari++;
        }
        return { total, gumba, vari, rate: +((gumba + vari) / total).toFixed(2) };
      });
      assert(typeof res.rate === 'number' && res.gumba >= 6 && res.vari >= 6 && res.rate >= 0.2,
        'Off-topic Gumba/Variant must trigger frequently (>=20% overall): ' + JSON.stringify(res));
      return res;
    });

    // 4. Nintendo Switch 2 "Super Abibyan" difficulty & coin nerf
    await check('4.1 Switch2 "Super Abibyan" pay, 3 hearts, capped bonuses & higher speed', async () => {
      const res = await page.evaluate(() => {
        const { DATA, MINI, GAME } = window.__game;
        const gDef = DATA.GAMES.find((x) => x.id === 'super');
        const c0 = GAME.S.coins;
        MINI.start('super', 1);
        const G = MINI.G;
        const st0 = G.st();
        const lab = G.lab(0.24);
        const lv = G.gen(1, 12345);
        // Verify ? blocks cap coin payouts at <= 2 even if 4+ blocks are bonked
        const coinCallsBefore = __game.AUDIO._calls.filter((x) => x === 'coin').length;
        for (let i = 0; i < 4; i++) {
          G.place('block', 12);
          G.down();
          for (let step = 0; step < 30; step++) { window.advanceTime(20); }
          G.up();
          for (let step = 0; step < 35; step++) { window.advanceTime(20); }
        }
        const coinCallsDelta = __game.AUDIO._calls.filter((x) => x === 'coin').length - coinCallsBefore;
        const usedAfter = G.st().used;
        return {
          pay: gDef.pay || 1,
          hearts: st0.hearts,
          speed: st0.v,
          len: st0.len,
          clearTall: lab.clear && lab.clear.tall,
          apex: lab.apex,
          dist: lab.dist,
          obsCount: lv ? lv.obs.length : 0,
          hasPairOrBeeL1: lv ? lv.obs.some((o) => o.type === 'bee' || o.pair) : false,
          usedAfter,
          coinCallsDelta,
          c0
        };
      });
      assert(res.pay >= 1 && res.pay <= 1.25, 'Super must use balanced dynamic pay multiplier (got ' + res.pay + ')');
      assert.strictEqual(res.hearts, 3, 'Super must have 3 hearts');
      assert(res.speed >= 72, 'Super level 1 speed (with TV+router ease) must be >= 72 px/s, got ' + res.speed);
      assert(res.len >= 1550, 'Super level 1 length must be longer (>= 1550 px), got ' + res.len);
      assert(res.clearTall, 'Tall pipes must remain clearable with held jump');
      assert(res.hasPairOrBeeL1, 'Level 1 must include harder hazards (bee or paired shrooms)');
      assert(res.usedAfter >= 3, 'Expected >= 3 bonked ? blocks in test, got ' + res.usedAfter);
      assert(res.coinCallsDelta <= 2, 'Question block coin drops must be capped at <= 2 per level, got ' + res.coinCallsDelta);
      return res;
    });

    await check('4.2 Super mob kill gives +1 direct coin & Tsypa has 3 hearts with i-frames', async () => {
      const res = await page.evaluate(() => {
        const { MINI, GAME } = window.__game;
        GAME.S.st.energy = 100;
        MINI.start('super', 1);
        const G = MINI.G;
        const c0 = MINI.st.coins;
        // Place a mushroom ahead and do a short hop right onto it
        G.place('enemy', 22);
        G.down();
        for (let i = 0; i < 6; i++) window.advanceTime(16.6667);
        G.up();
        for (let i = 0; i < 60; i++) {
          if (G.st().stomps > 0) break;
          window.advanceTime(16.6667);
        }
        const stomps = G.st().stomps;
        const cAfterStomp = MINI.st.coins;
        const directAfterStomp = MINI.st.directCoins;
        const hudCoins = document.querySelector('#g-coins span').textContent;
        MINI.api.levelUp();
        const cAfterLv = MINI.st.coins;
        const lvDelta = cAfterLv - cAfterStomp;

        // Tsypa 3-lives test
        MINI.start('tsypa', 1);
        const b = MINI.G;
        const bHearts0 = MINI.st.hearts;
        const bMaxH = MINI.st.maxH;
        const bHudImgs = document.querySelectorAll('#g-hearts img').length;
        b.down();
        // Let fall to floor for hit #1
        for (let i = 0; i < 120; i++) {
          if (MINI.st.hearts < 3) break;
          window.advanceTime(20);
        }
        const h1 = MINI.st.hearts, inv1 = b.st().inv, over1 = !!MINI.st.over;
        // Advance 100ms during invincibility — must stay at 2 hearts
        for (let i = 0; i < 5; i++) window.advanceTime(20);
        const h1After = MINI.st.hearts;
        // Wait out invincibility and take hit #2
        for (let i = 0; i < 200; i++) {
          if (MINI.st.hearts < 2) break;
          window.advanceTime(20);
        }
        const h2 = MINI.st.hearts, over2 = !!MINI.st.over;
        // Wait out invincibility and take hit #3
        for (let i = 0; i < 200; i++) {
          if (MINI.st.hearts < 1) break;
          window.advanceTime(20);
        }
        const h3 = MINI.st.hearts, over3 = !!MINI.st.over;
        MINI.home();

        return { stomps, c0, cAfterStomp, directAfterStomp, hudCoins, lvDelta, bHearts0, bMaxH, bHudImgs, h1, inv1, over1, h1After, h2, over2, h3, over3 };
      });
      assert(res.stomps >= 1, 'Expected at least 1 stomped mob in Super: ' + JSON.stringify(res));
      assert.strictEqual(res.directAfterStomp, res.stomps, 'Each mob stomp must add +1 direct coin');
      assert.strictEqual(res.cAfterStomp - res.c0, res.stomps, 'Total coins must increase by stomp count');
      assert.strictEqual(res.hudCoins, '+' + res.cAfterStomp, 'HUD coin counter must match st.coins');
      assert(res.lvDelta >= 1, 'levelUp reward must not be eaten by directCoins: ' + JSON.stringify(res));
      assert.strictEqual(res.bHearts0, 3, 'Balloon must start with 3 hearts');
      assert.strictEqual(res.bMaxH, 3, 'Balloon maxH must be 3');
      assert.strictEqual(res.bHudImgs, 3, 'Balloon HUD must show 3 heart icons');
      assert.strictEqual(res.h1, 2, 'First hit in Balloon must leave 2 hearts');
      assert(res.inv1 > 0 && !res.over1, 'First hit must grant invincibility and not end game');
      assert.strictEqual(res.h1After, 2, 'Invincibility must prevent multi-frame heart drain');
      assert.strictEqual(res.h2, 1, 'Second hit in Balloon must leave 1 heart');
      assert(!res.over2, 'Second hit must not end game');
      assert.strictEqual(res.h3, 0, 'Third hit in Balloon must leave 0 hearts');
      assert.strictEqual(res.over3, true, 'Third hit must trigger game over');
      return res;
    });

    // Return back home cleanly from game scene via Pause -> Exit
    await page.evaluate(() => {
      if (window.__game.APP.scene === 'game') {
        document.getElementById('g-pause').click();
        const ex = document.getElementById('p-exit');
        if (ex) ex.click();
      }
    });
    await page.waitForTimeout(150);

    // 5. Diet tea in food shop
    await check('5.1 Diet Tea (Диет-чай) is sold in Food shop tab from level 1 and reduces kg', async () => {
      const res = await page.evaluate(() => {
        const { DATA, GAME, UI } = window.__game;
        GAME.S.lvl = 1;
        GAME.S.grow.stage = 1; // Baby stage (< kid) to verify no kid stage lock blocks purchase!
        GAME.S.grow.pts = 100; GAME.S.grow.days = 1;
        UI.openShop('food');
        const foodHtml = document.getElementById('sh-body').innerHTML;
        const hasTeaInFood = foodHtml.includes('data-id="tea"');
        const kgBefore = GAME.S.kg;
        const bought = GAME.buyFood('tea');
        const ate = bought ? GAME.eat('tea') : null;
        UI.closeSheet();
        return { teaDef: DATA.FOODS.tea, hasTeaInFood, bought, kgBefore, kgAfter: GAME.S.kg, ateOk: !!ate, dk: ate && ate.dk };
      });
      assert(res.hasTeaInFood, 'Diet Tea must be visible right in the Food shop tab');
      assert(res.bought, 'Diet Tea must be purchasable without kid stage/lvl 4 lock');
      assert(res.kgAfter < res.kgBefore, 'Drinking Diet Tea must slim monkey: ' + JSON.stringify(res));
      return res;
    });

    // 6. Toy mouse in fridge + interaction
    await check('6.1 Opening fridge shows plush toy mouse beside thermostat & tapping it squeaks/bounces/speaks', async () => {
      await page.evaluate(() => {
        const { HOME, UI } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.closeSheet();
        HOME.goTo('kitchen', true);
        window.advanceTime(150);
        const sp = window.__game.ROOMS.spots('kitchen', window.__game.GAME.S.home.items);
        HOME.down(sp.fridge[0] + sp.fridge[2] / 2, sp.fridge[1] + sp.fridge[3] / 2 + HOME.topY());
        HOME.up(sp.fridge[0] + sp.fridge[2] / 2, sp.fridge[1] + sp.fridge[3] / 2 + HOME.topY());
        for (let i = 0; i < 18; i++) window.advanceTime(100);
      });
      await page.screenshot({ path: path.join(SCRATCH, 'r74_fridge_open.png') });

      const tapRes = await page.evaluate(() => {
        const { HOME, GAGS, ROOMS, UI, AUDIO } = window.__game;
        const sp = ROOMS.spots('kitchen', window.__game.GAME.S.home.items);
        const callsBefore = AUDIO._calls.length;
        // Tap top-left of open fridge where mouse peeks beside thermostat/bulb
        const mx = sp.fridge[0] + 6, my = sp.fridge[1] + 8 + HOME.topY() - HOME.camY;
        HOME.down(mx, my); HOME.up(mx, my);
        window.advanceTime(350);
        return {
          fridgeOpen: HOME.fridgeOpen,
          fmouse: GAGS.view().fmouse,
          calls: AUDIO._calls.slice(callsBefore),
          bubble: UI.bubbleText
        };
      });
      await page.screenshot({ path: path.join(SCRATCH, 'r74_fridge_mouse.png') });
      assert(tapRes.fridgeOpen, 'Fridge must be open');
      assert(tapRes.fmouse >= 0, 'Tapping mouse in open fridge must start fmouse animation');
      assert(tapRes.calls.includes('squeak'), 'Tapping mouse must play squeak SFX');
      assert(/мышк|игрушеч/i.test(tapRes.bubble), 'Monkey must react with a fridge-mouse line, got: ' + tapRes.bubble);
      return tapRes;
    });

    await check('0.0 Zero console/page errors & 100% voice coverage on SPEECH.lines', async () => {
      const lines = JSON.parse(execSync('node tools/lines.js', { cwd: ROOT }).toString());
      const missing = await page.evaluate((ls) => ls.filter((l) => {
        const p = window.__game.AUDIO._plan(l).filter((s) => !s.gap);
        return !(p.length && p.every((s) => 'LR'.includes(s.id[0])));
      }), lines);
      assert.deepStrictEqual(missing, [], 'Missing pre-spoken lines: ' + JSON.stringify(missing));
      assert.deepStrictEqual(errors, []);
      return { totalLines: lines.length, missing: 0, errors: 0 };
    });

    console.log(`\nR74 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  } finally {
    await browser.close();
    srv.close();
  }
  process.exit(failed > 0 ? 1 : 0);
})();
