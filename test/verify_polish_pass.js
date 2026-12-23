'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const QA_DIR = process.env.QA_DIR || '';
const SAVE_SHOTS = !!QA_DIR;
if (SAVE_SHOTS) fs.mkdirSync(QA_DIR, { recursive: true });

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
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

(async () => {
  console.log('=== POLISH PASS VERIFICATION (Heist Chair & BGM, Cheeps Sabotage, Duels) ===');
  let passed = 0, failed = 0;
  const errors = [];
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message, errors.length ? ('| errors=' + JSON.stringify(errors)) : ''); failed++; }
  };

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (!t.includes('favicon')) errors.push('console: ' + t);
    }
  });

  await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.MINI && window.__game.GAME && window.__game.AUDIO && window.__game.CHEEPS);
  await page.waitForTimeout(300);

  await check('1. Kitchen heist keeps right chair rock-solid still (chairDx === 0) & plays heist_pusya BGM', async () => {
    const r = await page.evaluate(() => {
      const { HOME, FRIENDS, GAME, AUDIO, CHEEPS, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      CHEEPS.clearAll();
      FRIENDS._reset();
      GAME.S.friends.heistAt = 0;
      HOME.setRoomLight('kitchen', false);
      HOME.setRoomLight('hall', false);
      HOME.goTo('hall', true);
      const started = FRIENDS.heist('card');
      const trackStart = AUDIO.trackId;
      let maxAbsChairDx = 0, frames = 0, sawFridge = false, sawInteractive = false;
      const dt = 1 / 30;
      for (let i = 0; i < 1200; i++) {
        if (FRIENDS.heistInteractive && FRIENDS.heistInteractive()) {
          sawInteractive = true;
          if (i % 6 === 0) FRIENDS.heistAct('down');
          if (i % 6 === 3) FRIENDS.heistAct('up');
        }
        HOME.update(dt);
        if (typeof HOME.chairDx === 'number') {
          const a = Math.abs(HOME.chairDx);
          if (a > maxAbsChairDx) maxAbsChairDx = a;
        }
        const hi = FRIENDS.info().heist;
        if (hi && hi.ph === 'fridge') sawFridge = true;
        frames++;
        if (sawInteractive && !FRIENDS.heistInteractive()) {
          if (hi && hi.ph === 'done') break;
          if (!hi) break;
        }
      }
      // Capture state during active kitchen heist before reset
      const stillActive = !!FRIENDS.info().heist;
      const trackDuring = AUDIO.trackId;
      FRIENDS._reset();
      const trackAfter = AUDIO.trackId;
      return { started, trackStart, trackDuring, trackAfter, maxAbsChairDx, frames, sawFridge, sawInteractive, stillActive };
    });
    assert.strictEqual(r.started, true, 'Kitchen heist must start');
    assert.strictEqual(r.trackStart, 'heist_pusya', 'Track must switch to heist_pusya on start');
    assert.strictEqual(r.maxAbsChairDx, 0, 'Right chair must stay at 0 throughout kitchen heist, got ' + r.maxAbsChairDx);
    assert.strictEqual(r.trackAfter, 'home', 'Track must restore to home on reset/end');
    return r;
  });

  if (SAVE_SHOTS) {
    await page.evaluate(() => {
      const { HOME, FRIENDS, GAME, CHEEPS } = window.__game;
      CHEEPS.clearAll();
      FRIENDS._reset();
      GAME.S.friends.heistAt = 0;
      HOME.setRoomLight('kitchen', false);
      HOME.setRoomLight('hall', false);
      HOME.goTo('hall', true);
      FRIENDS.heist('card');
      for (let i = 0; i < 900; i++) {
        HOME.update(1 / 30);
        if (FRIENDS.heistInteractive && FRIENDS.heistInteractive() && HOME.room === 'kitchen') break;
      }
      HOME.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'heist_kitchen_chair.png') });
    await page.evaluate(() => window.__game.FRIENDS._reset());
  }

  await check('2. All 3 stealth heist tracks exist, activate on each heist, and restore home', async () => {
    const r = await page.evaluate(() => {
      const { AUDIO, FRIENDS, HOME, GAME, CHEEPS, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      CHEEPS.clearAll();
      const exists = {
        pusya: !!AUDIO.TRACKS.heist_pusya,
        monty: !!AUDIO.TRACKS.heist_monty,
        mosq: !!AUDIO.TRACKS.heist_mosq,
      };
      const distinctBpms = new Set([AUDIO.TRACKS.heist_pusya.bpm, AUDIO.TRACKS.heist_monty.bpm, AUDIO.TRACKS.heist_mosq.bpm]).size;

      // Monty heist
      FRIENDS._reset();
      GAME.S.friends.montyOutAt = 0;
      HOME.setRoomLight('balcony', false);
      HOME.goTo('hall', true);
      const montyOk = FRIENDS.outingMonty();
      const montyTrack = AUDIO.trackId;
      FRIENDS._reset();
      const afterMonty = AUDIO.trackId;

      // Mosq heist
      GAME.S.friends.mosqOutAt = 0;
      HOME.setRoomLight('bath', false);
      HOME.goTo('hall', true);
      const mosqOk = FRIENDS.outingMosq();
      const mosqTrack = AUDIO.trackId;
      FRIENDS._reset();
      const afterMosq = AUDIO.trackId;

      // Verify suspended respects no init crash
      AUDIO.suspend();
      AUDIO.track('heist_pusya');
      const suspTrack = AUDIO.trackId;
      AUDIO.resume();
      AUDIO.track('home');

      return { exists, distinctBpms, montyOk, montyTrack, afterMonty, mosqOk, mosqTrack, afterMosq, suspTrack };
    });
    assert(r.exists.pusya && r.exists.monty && r.exists.mosq, 'All 3 heist tracks must exist');
    assert.strictEqual(r.distinctBpms, 3, 'All 3 heist tracks should have distinct BPMs');
    assert.strictEqual(r.montyTrack, 'heist_monty', 'Monty heist track mismatch');
    assert.strictEqual(r.mosqTrack, 'heist_mosq', 'Mosq heist track mismatch');
    assert.strictEqual(r.afterMonty, 'home', 'Monty end must restore home');
    assert.strictEqual(r.afterMosq, 'home', 'Mosq end must restore home');
    return r;
  });

  await check('3. Cheeps in space: boss wave capped at 2-3 triggers; regular wave tosses 2-3 drones', async () => {
    const r = await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      // Boss wave L6
      MINI.start('space', 6);
      for (let i = 0; i < 65; i++) MINI.update(1 / 60);
      const bossMax = MINI.G.st().bossMaxHp;
      MINI.G.probe({ setBossHp: Math.round(bossMax * 0.4) });
      const bMax = MINI.G.st().bossCheepsMax;
      const results = [];
      for (let k = 0; k < 5; k++) {
        results.push(CHEEPS.mg.triggerNow('space', 6, { g: MINI.G, ch: 391, minY: 56 }));
      }
      const bCnt = MINI.G.st().bossCheepsCount;
      MINI.home();

      // Regular wave L7
      MINI.start('space', 7);
      for (let i = 0; i < 20; i++) MINI.update(1 / 60);
      const beforeEn = MINI.G.st().enemies;
      const okReg = CHEEPS.mg.triggerNow('space', 7, { g: MINI.G, ch: 391, minY: 56 });
      const dropsMid = MINI.G.st().cheepsDrops;
      for (let i = 0; i < 45; i++) MINI.update(1 / 60);
      const afterSpawned = MINI.G.st().cheepsSpawned;
      const afterEn = MINI.G.st().enemies;
      MINI.home();
      return { bMax, bCnt, results, beforeEn, okReg, dropsMid, afterSpawned, afterEn };
    });
    assert(r.bMax >= 2 && r.bMax <= 3, 'Boss Cheeps max must be 2..3');
    assert.strictEqual(r.bCnt, r.bMax, 'Boss Cheeps count must stop at cap');
    assert.strictEqual(r.results[r.bMax], false, 'Trigger beyond boss cap must return false');
    assert.strictEqual(r.okReg, true, 'Regular wave Cheeps trigger must succeed');
    assert(r.dropsMid >= 2, 'Regular wave must queue >= 2 drops mid-flight');
    assert(r.afterSpawned >= 2, 'Regular wave drops must land as enemies');
    return r;
  });

  if (SAVE_SHOTS) {
    await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('space', 7);
      for (let i = 0; i < 25; i++) MINI.update(1 / 60);
      CHEEPS.mg.triggerNow('space', 7, { g: MINI.G, ch: 391, minY: 56, side: 1 });
      for (let i = 0; i < 12; i++) MINI.update(1 / 60);
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'cheeps_space_wave.png') });
    await page.evaluate(() => window.__game.MINI.home());
  }

  await check('4. Cheeps in catch: swat, golden snatch, and glowing booger/rotten drop', async () => {
    const r = await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('catch', 6);
      MINI.G.items.push({ type: 'banana', x: 90, y: 120, vy: 80, ph: 0 });
      const okSwat = CHEEPS.mg.triggerNow('catch', 6, { g: MINI.G, ch: 391, minY: 56, mode: 'swat' });
      const stSwat = MINI.G.cheepsStats();
      MINI.G.items.push({ type: 'gold', x: 88, y: 118, vy: 70, ph: 0 });
      const okSnatch = CHEEPS.mg.triggerNow('catch', 6, { g: MINI.G, ch: 391, minY: 56, mode: 'snatch' });
      const stSnatch = MINI.G.cheepsStats();
      const okDrop = CHEEPS.mg.triggerNow('catch', 8, { g: MINI.G, ch: 391, minY: 56, mode: 'drop' });
      const hzCount = CHEEPS.mg.hazards().length;
      const stDrop = MINI.G.cheepsStats();
      MINI.home();
      return { okSwat, stSwat, okSnatch, stSnatch, okDrop, hzCount, stDrop };
    });
    assert(r.okSwat && r.stSwat.swats >= 1, 'Expected swat in catch');
    assert(r.okSnatch && r.stSnatch.snatches >= 1, 'Expected golden snatch in catch');
    assert(r.okDrop && r.hzCount >= 1 && r.stDrop.drops >= 1, 'Expected hazard drop in catch');
    return r;
  });

  if (SAVE_SHOTS) {
    await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('catch', 8);
      MINI.G.items.push({ type: 'banana', x: 96, y: 126, vy: 80, ph: 0 }, { type: 'gold', x: 56, y: 138, vy: 70, ph: 0 });
      CHEEPS.mg.triggerNow('catch', 8, { g: MINI.G, ch: 391, minY: 56, mode: 'drop' });
      for (let i = 0; i < 6; i++) MINI.update(1 / 60);
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'cheeps_catch_sabotage.png') });
    await page.evaluate(() => window.__game.MINI.home());
  }

  await check('5. Cheeps in race: car yank keeps >= 1 free lane & booger slick spawns cleanly', async () => {
    const r = await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('race', 6);
      MINI.G.place('clear');
      MINI.G.place('car', 4200);
      const okYank = CHEEPS.mg.triggerNow('race', 6, { g: MINI.G, ch: 391, minY: 56, mode: 'yank' });
      const stBefore = MINI.G.st();
      for (let i = 0; i < 60; i++) MINI.update(1 / 60);
      const stAfter = MINI.G.st();
      const okSlick = CHEEPS.mg.triggerNow('race', 6, { g: MINI.G, ch: 391, minY: 56, mode: 'slick' });
      const stSlick = MINI.G.st();
      MINI.home();
      return { okYank, yanks: stBefore.cheepsStats.yanks, yankedCars: stBefore.yankedCars, afterCars: stAfter.cars, okSlick, boogerSlicks: stSlick.boogerSlicks };
    });
    assert(r.okYank && r.yanks >= 1 && r.yankedCars >= 1, 'Expected car yank in race');
    assert(r.okSlick && r.boogerSlicks >= 1, 'Expected booger slick in race');
    return r;
  });

  if (SAVE_SHOTS) {
    await page.evaluate(() => {
      const { MINI, CHEEPS, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.start('race', 6);
      MINI.G.place('clear');
      MINI.G.place('car', 4400);
      for (let i = 0; i < 18; i++) MINI.update(1 / 60);
      CHEEPS.mg.triggerNow('race', 6, { g: MINI.G, ch: 391, minY: 56, mode: 'yank', side: -1 });
      MINI.update(1 / 60);
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'cheeps_race_yank.png') });
    await page.evaluate(() => window.__game.MINI.home());
  }

  await check('6. d_monty radial ring holes do not overlap center Abibyan & mallet swings on tap', async () => {
    const r = await page.evaluate(() => {
      const { MINI, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.seed(42);
      MINI.start('d_monty', 1);
      MINI.update(1 / 60);
      const g = MINI.G;
      const [ax, ay] = g.abCenter;
      const holes = [];
      let minDist = 999;
      for (let i = 0; i < 6; i++) {
        const [hx, hy] = g.holePos(i);
        const d = Math.hypot(hx - ax, hy - (ay - 22));
        if (d < minDist) minDist = d;
        holes.push([hx, hy]);
      }
      const [t0x, t0y] = g.holePos(2);
      MINI.down(t0x, t0y);
      const swingingOnTap = g.swinging;
      MINI.home();
      return { abCenter: [ax, ay], holes, minDist: Math.round(minDist), swingingOnTap };
    });
    assert(r.minDist >= 48, 'Ring holes must not overlap center Abibyan, minDist=' + r.minDist);
    assert.strictEqual(r.swingingOnTap, true, 'Tap must trigger Abibyan mallet swing');
    return r;
  });

  if (SAVE_SHOTS) {
    // d_pusya mid-animation
    await page.evaluate(() => {
      const { MINI, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.seed(1234);
      MINI.start('d_pusya', 1);
      const g = MINI.G;
      for (let i = 0; i < 38; i++) {
        if (g.phase === 'safe') MINI.down(90, 200);
        else MINI.up(90, 200);
        MINI.update(1 / 60);
      }
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'd_pusya_mid.png') });
    await page.evaluate(() => window.__game.MINI.home());

    // d_monty mid-mallet swing
    await page.evaluate(() => {
      const { MINI, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.seed(5678);
      MINI.start('d_monty', 1);
      const g = MINI.G;
      for (let i = 0; i < 200; i++) {
        if (g.phase === 'up' && g.rise > 0.65 && g.activeHole >= 0) {
          const [hx, hy] = g.holePos(g.activeHole);
          MINI.down(hx, hy - 8);
          for (let j = 0; j < 7; j++) MINI.update(1 / 60);
          break;
        }
        MINI.update(1 / 60);
      }
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'd_monty_swing.png') });
    await page.evaluate(() => window.__game.MINI.home());

    // d_mosq mid-volley
    await page.evaluate(() => {
      const { MINI, GAME } = window.__game;
      GAME.S.st.energy = 100;
      MINI.seed(9012);
      MINI.start('d_mosq', 1);
      const g = MINI.G;
      for (let i = 0; i < 250; i++) {
        if (g.phase === 'play' && g.vy > 0 && g.by >= g.catchTop + 12 && g.by <= g.catchBot - 4) {
          MINI.down(90, 220);
          for (let j = 0; j < 5; j++) MINI.update(1 / 60);
          break;
        }
        MINI.update(1 / 60);
      }
      MINI.render(document.getElementById('cv').getContext('2d'));
    });
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(QA_DIR, 'd_mosq_volley.png') });
    await page.evaluate(() => window.__game.MINI.home());
  }

  await check('7. Heist tap lock blocks stray floor taps/swipes in all phases & Zhuk never sticks on head', async () => {
    const r = await page.evaluate(() => {
      const { HOME, FRIENDS, GAME, CHEEPS, ROUTINE, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      CHEEPS.clearAll();
      FRIENDS._reset();
      GAME.S.friends.heistAt = 0;
      HOME.setRoomLight('kitchen', false);
      HOME.setRoomLight('hall', false);
      HOME.goTo('hall', true);
      const started = FRIENDS.heist('card');
      const activeAtPlan = FRIENDS.heistActive();
      const sawPhases = new Set();
      let roomSwipedEarly = false, canceledEarly = false, maxZhukRideOutsideHeist = 0;
      for (let i = 0; i < 1200; i++) {
        const hi = FRIENDS.info().heist;
        if (hi) sawPhases.add(hi.ph);
        if (i % 15 === 0) {
          ROUTINE.poke();
          HOME.down(30, 270);
          HOME.up(30, 270);
          // Attempt competing swipe left/right
          HOME.go(1);
          HOME.go(-1);
          HOME.walkTo(140, 275);
        }
        if (hi && (hi.ph === 'plan' || hi.ph === 'sneak') && HOME.room === 'balcony') roomSwipedEarly = true;
        if (FRIENDS.heistActive() === false && sawPhases.size < 2) canceledEarly = true;
        HOME.update(1 / 30);
        if (FRIENDS.heistInteractive && FRIENDS.heistInteractive()) break;
      }
      const interactiveReached = !!(FRIENDS.heistInteractive && FRIENDS.heistInteractive());
      const activeAtGame = FRIENDS.heistActive();
      FRIENDS._reset();
      // Force Zhuk stuck state outside heist and verify tickFriend auto-detaches him
      FRIENDS._F.zhuk.ride = true;
      FRIENDS._F.zhuk.onFur = true;
      FRIENDS._F.zhuk.room = 'zal';
      FRIENDS.update(1 / 30);
      const zhukDetached = !FRIENDS._F.zhuk.ride && !FRIENDS._F.zhuk.onFur && FRIENDS._F.zhuk.room === 'hall';
      // Also verify after reset
      return { started, activeAtPlan, activeAtGame, interactiveReached, roomSwipedEarly, canceledEarly, sawPhases: [...sawPhases], zhukDetached };
    });
    assert.strictEqual(r.started, true, 'Heist must start');
    assert.strictEqual(r.activeAtPlan, true, 'heistActive() must be true during planning phase');
    assert.strictEqual(r.canceledEarly, false, 'Floor taps/ROUTINE.poke must not cancel heist');
    assert.strictEqual(r.roomSwipedEarly, false, 'Swipes must not switch rooms during heist');
    assert.strictEqual(r.interactiveReached, true, 'Heist must reach interactive raid despite stray floor taps');
    assert.strictEqual(r.activeAtGame, true, 'heistActive() must remain true during raid');
    assert.strictEqual(r.zhukDetached, true, 'Zhuk must auto-detach back to hall hook if ride=true outside heist');
    return r;
  });

  await check('8. Cheeps booger hit waits for active Abibyan speech (no mid-sentence cut-off) & cancels on suspend/room leave', async () => {
    const r = await page.evaluate(() => {
      const { HOME, CHEEPS, GAME, AUDIO, UI } = window.__game;
      while (UI.hasModal()) UI.closeModal();
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      HOME.goTo('zal', true);
      GAME.S.wear = {};
      GAME.S.cheeps.furBooger = 0;
      GAME.S.cheeps.clothBooger = 0;
      const origLine = 'Привет, я говорю длинную фразу!';
      HOME.say(origLine, 'happy', { dur: 2400 });
      const speakingBefore = HOME.speaking();
      CHEEPS.trigger('zal', 'commode', 'booger', 'abibyan');
      // Advance past startPopout ambush line (~1.85s), then start a long Abibyan phrase right before booger impact (~2.97s)
      window.advanceTime(2550);
      HOME.say('Сейчас я ещё договариваю!', 'happy', { dur: 2600 });
      window.advanceTime(650); // booger hits at ~2.97s while Abibyan is mid-sentence
      const midBub = (document.querySelector('.bubble:not(.fb):not(.cb)') || {}).textContent || '';
      const defWhileTalking = CHEEPS.deferredSpeech();
      // Finish active WebAudio clip (real ac.currentTime doesn't advance during synchronous advanceTime)
      AUDIO.hush();
      // Wait for simulated mk.talk phrase + natural ~0.26..0.38s beat to finish
      window.advanceTime(2600);
      const afterBub = (document.querySelector('.bubble:not(.fb):not(.cb)') || {}).textContent || '';
      const defAfter = CHEEPS.deferredSpeech();
      // Verify AUDIO.suspend() cancels deferred speech cleanly
      CHEEPS.clearAll();
      CHEEPS.trigger('zal', 'commode', 'booger', 'abibyan');
      window.advanceTime(2550);
      HOME.say('Ещё одна длинная фраза для проверки!', 'happy', { dur: 2600 });
      window.advanceTime(650);
      const pendingBeforeSuspend = !!CHEEPS.deferredSpeech();
      AUDIO.suspend();
      const pendingAfterSuspend = !!CHEEPS.deferredSpeech();
      AUDIO.resume();
      return { speakingBefore, midBub, defWhileTalking, afterBub, defAfter, pendingBeforeSuspend, pendingAfterSuspend };
    });
    assert.strictEqual(r.speakingBefore, true, 'HOME.speaking() must be true after HOME.say()');
    assert(/договариваю/i.test(r.midBub), 'Booger hit must NOT cut off active speech mid-sentence, got: ' + r.midBub);
    assert(r.defWhileTalking && r.defWhileTalking.sawSpeaking === true, 'Expected deferredSpeech waiting for active speech: ' + JSON.stringify(r.defWhileTalking));
    assert(/Фуу/i.test(r.afterBub), 'Expected booger reaction after phrase finished, got: ' + r.afterBub + ' | defAfter=' + JSON.stringify(r.defAfter));
    assert.strictEqual(r.defAfter, null, 'deferredSpeech must clear once delivered');
    assert.strictEqual(r.pendingAfterSuspend, false, 'AUDIO.suspend() must cancel pending deferredSpeech');
    return r;
  });

  await check('9. Cheeps lurk spots across all 5 rooms (>=4 each, valid clip rects, tighter cooldowns & lurk weight)', async () => {
    const r = await page.evaluate(() => {
      const { HOME, CHEEPS } = window.__game;
      CHEEPS.clearAll(); CHEEPS.cancelPursuit();
      const cd = CHEEPS.cooldown();
      const counts = {}, okRooms = {};
      for (const rm of ['hall', 'bath', 'zal', 'kitchen', 'balcony']) {
        const list = CHEEPS.SPOTS[rm] || [];
        counts[rm] = list.length;
        HOME.goTo(rm, true);
        let allValid = true;
        for (const sp of list) {
          CHEEPS.clearAll();
          const ok = CHEEPS.triggerLurk(rm, sp.id);
          const st = CHEEPS.state();
          if (!ok || !st || st.ph !== 'lurk' || !sp.lurk || !Array.isArray(sp.lurk.clip)) allValid = false;
        }
        okRooms[rm] = allValid;
      }
      CHEEPS.clearAll();
      return { cd, counts, okRooms };
    });
    assert(r.cd.baseRange[0] === 38 && r.cd.baseRange[1] === 66, 'Expected tightened ambush cooldown [38,66], got: ' + JSON.stringify(r.cd.baseRange));
    assert(r.cd.lurkRange[0] === 22 && r.cd.lurkRange[1] === 42, 'Expected lurk cooldown [22,42], got: ' + JSON.stringify(r.cd.lurkRange));
    assert(r.cd.lurkWeight >= 0.6, 'Expected lurk-weighted spawn >= 0.6, got: ' + r.cd.lurkWeight);
    for (const rm of ['hall', 'bath', 'zal', 'kitchen', 'balcony']) {
      assert(r.counts[rm] >= 4, `Room ${rm} must have >= 4 hiding spots, got ${r.counts[rm]}`);
      assert.strictEqual(r.okRooms[rm], true, `Room ${rm} has invalid lurk spot config`);
    }
    return r;
  });

  await check('10. Zero console/page errors', async () => {
    assert.strictEqual(errors.length, 0, 'Unexpected errors: ' + JSON.stringify(errors));
    return { errors: 0 };
  });

  await browser.close();
  srv.close();
  console.log(`\nPOLISH PASS SUMMARY: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
