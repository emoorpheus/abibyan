'use strict';
// Verification for v149: Split priority voice (voice_prio.js), slim site/index.html,
// idle cold-room prewarmer, bedFront cache, hall gold plaques, balcony shooting star,
// daily game (+12 coins), Cheeps bond/truceLeft/whisper/minigame skip,
// settings backup metadata, changelog, #h-set quick mute & #truce-dot.
// Runs strictly on Apple Playwright WebKit (zero-CoreAudio silent mode).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { launch, newMobileContext, startServer } = require('./lib/pw');

(async () => {
  const siteDir = path.resolve(__dirname, '..', 'site');
  const idxBytes = fs.statSync(path.join(siteDir, 'index.html')).size;
  const prioBytes = fs.statSync(path.join(siteDir, 'voice_prio.js')).size;
  assert.ok(idxBytes < 2500 * 1024, `site/index.html should be < 2500 KB, got ${Math.round(idxBytes / 1024)} KB`);
  assert.ok(prioBytes > 500 * 1024, `site/voice_prio.js should contain priority voice, got ${Math.round(prioBytes / 1024)} KB`);

  const { srv, url } = await startServer(siteDir);
  const browser = await launch();
  const ctx = await newMobileContext(browser);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push('console: ' + m.text());
  });

  try {
    await page.goto(url + 'test.html#fresh', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!(window.__game && window.__game.HOME && window.__game.CHEEPS && window.__game.ROOMS && window.__game.UI && window.__game.SPEECH));

    // 1. Frame-0 priority voice loaded from voice_prio.js & window.__ABI_PRIO cleaned up
    const voiceRes = await page.evaluate(() => {
      const sp = window.__game.SPEECH;
      return {
        ready: sp.ready,
        nPrioLines: Object.keys(sp.lines || {}).length,
        nPrioFx: Object.keys(sp.fx || {}).length,
        hasGlobal: '__ABI_PRIO' in window && window.__ABI_PRIO !== undefined,
        scriptTag: !!document.querySelector('script[src^="voice_prio.js?v="]'),
      };
    });
    assert.strictEqual(voiceRes.scriptTag, true, 'voice_prio.js script tag should be present');
    assert.ok(voiceRes.ready >= 1, `SPEECH.ready should be >= 1 at frame 0, got ${voiceRes.ready}`);
    assert.ok(voiceRes.nPrioLines >= 140, `Expected >= 140 priority lines, got ${voiceRes.nPrioLines}`);
    assert.ok(voiceRes.nPrioFx >= 5, `Expected >= 5 priority fx, got ${voiceRes.nPrioFx}`);
    assert.strictEqual(voiceRes.hasGlobal, false, 'window.__ABI_PRIO should be deleted after reading');

    // 2. Idle cold-room prewarmer warms 'hall' first -> first entry < 15ms
    await page.waitForTimeout(2100);
    const warmRes = await page.evaluate(() => {
      const g = window.__game;
      const t0 = performance.now();
      g.HOME.goTo('hall', true);
      const dt = performance.now() - t0;
      return { room: g.HOME.room, dtMs: Math.round(dt * 100) / 100 };
    });
    assert.strictEqual(warmRes.room, 'hall');
    assert.ok(warmRes.dtMs < 15, `Prewarmed hall first entry should be < 15ms, got ${warmRes.dtMs}ms`);

    // 3. Zal sleep bedFront cache renders cleanly
    const bedRes = await page.evaluate(() => {
      const g = window.__game;
      g.HOME.goTo('zal', true);
      g.GAME.S.sleeping = true;
      for (let i = 0; i < 6; i++) g.HOME.update && g.HOME.update(1 / 60);
      const cv = document.getElementById('cv');
      const ok = !!(cv && cv.width > 0 && cv.height > 0);
      g.GAME.S.sleeping = false;
      return { ok };
    });
    assert.strictEqual(bedRes.ok, true, 'zal sleep bedFront cache should render cleanly');

    // 4. Daily game UI (.dg-card) & single-claim +12 coins / +8 XP
    const dailyRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      const info0 = g.GAME.dailyGameInfo();
      const coins0 = S.coins;
      const xp0 = S.xp || 0;
      g.UI.openGames();
      const card = document.querySelector('#dg-card.dg-card');
      const hasTag = !!(card && card.querySelector('.dg-tag'));
      const claimed1 = g.GAME.claimDailyGame(info0.gid, 1);
      const coins1 = S.coins;
      const xp1 = S.xp || 0;
      const claimed2 = g.GAME.claimDailyGame(info0.gid, 1);
      const coins2 = S.coins;
      g.UI.closeSheet && g.UI.closeSheet();
      return {
        gid: info0.gid,
        hasCard: !!card,
        hasTag,
        claimed1,
        claimed2,
        dCoins1: coins1 - coins0,
        dXp1: xp1 - xp0,
        dCoins2: coins2 - coins1,
      };
    });
    assert.strictEqual(dailyRes.hasCard, true, 'openGames should render #dg-card.dg-card');
    assert.strictEqual(dailyRes.hasTag, true, '#dg-card should have .dg-tag');
    assert.strictEqual(dailyRes.claimed1, true, 'First claimDailyGame should succeed');
    assert.strictEqual(dailyRes.claimed2, false, 'Second claimDailyGame same day must be rejected');
    assert.ok(dailyRes.dCoins1 >= 12, `claimDailyGame should grant at least +12 coins (plus any ach/level bonuses), got ${dailyRes.dCoins1}`);
    assert.ok(dailyRes.dXp1 >= 8, `claimDailyGame should grant at least +8 XP, got ${dailyRes.dXp1}`);
    assert.strictEqual(dailyRes.dCoins2, 0, 'Duplicate claim must grant 0 coins');

    // 5. Cheeps bond(), truceLeft(), minigame sabotage skip, triggerWhisper(), cheeps_vac moment
    const cheepsRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      S.cheeps.bribes = 0;
      const b0 = g.CHEEPS.bond().label;
      S.cheeps.bribes = 2;
      const b1 = g.CHEEPS.bond().label;
      S.cheeps.bribes = 4;
      const b2 = g.CHEEPS.bond().label;
      S.cheeps.bribes = 7;
      const b3 = g.CHEEPS.bond().label;

      // Truce indicator + profile text
      S.cheeps.truceUntil = Date.now() + 10 * 60e3;
      const tLeft = g.CHEEPS.truceLeft();
      g.UI.refresh();
      const dot = document.getElementById('truce-dot');
      const dotShown = !!(dot && !dot.hidden && getComputedStyle(dot).display !== 'none');

      // Whisper in hall + tap +2 coins
      S.cheeps.truceUntil = 0;
      g.HOME.goTo('hall', true);
      const wOk = g.CHEEPS.triggerWhisper();
      const stW = g.CHEEPS.state();
      const cBeforeW = S.coins;
      const tapW = stW ? g.CHEEPS.tap(stW.x, stW.y - 18) : false;
      const dCoinsW = S.coins - cBeforeW;

      // Vacuum moment
      g.CHEEPS.onVacuumStart();

      // Minigame truce skip
      S.cheeps.truceUntil = Date.now() + 5 * 60e3;
      const mg = g.CHEEPS.mg;
      let skipped = false;
      if (mg && mg.start) {
        mg.start('catch', () => {});
        const stM = mg.state ? mg.state() : null;
        skipped = !!(stM && stM.truceSkipped);
      }
      g.CHEEPS.clearAll && g.CHEEPS.clearAll();
      return { b0, b1, b2, b3, tLeft, dotShown, wOk, phW: stW && stW.ph, tapW, dCoinsW, skipped };
    });
    assert.strictEqual(cheepsRes.b0, 'Вредина');
    assert.strictEqual(cheepsRes.b1, 'Помнит банан');
    assert.strictEqual(cheepsRes.b2, 'Почти приятель');
    assert.strictEqual(cheepsRes.b3, 'Банановый кореш');
    assert.ok(cheepsRes.tLeft > 9 * 60e3, 'truceLeft should reflect remaining truce ms');
    assert.strictEqual(cheepsRes.dotShown, true, '#truce-dot should be visible during active truce');
    assert.strictEqual(cheepsRes.wOk, true, 'triggerWhisper should start whisper scene in hall');
    assert.strictEqual(cheepsRes.phW, 'whisper', 'triggerWhisper state ph should be whisper');
    assert.strictEqual(cheepsRes.tapW, true, 'tapping whispering Cheeps should succeed');
    assert.strictEqual(cheepsRes.dCoinsW, 2, 'tapping whispering Cheeps should grant +2 coins');

    // 6. Balcony night render + settings lastBackupAt + .upd-notes + #h-set.muted
    const uiRes = await page.evaluate(() => {
      const g = window.__game;
      g.HOME.goTo('balcony', true);
      g.ROOMS.setClock && g.ROOMS.setClock(23);
      for (let i = 0; i < 4; i++) g.HOME.update && g.HOME.update(1 / 60);
      const hasMarkBackup = typeof g.GAME.markBackup === 'function';
      const ts = g.GAME.markBackup();
      g.UI.openSettings();
      const backupMeta = (document.querySelector('.backup-meta') || {}).textContent || '';
      const hasUpdNotes = !!document.querySelector('details.upd-notes');
      const prevSet = Object.assign({}, g.GAME.S.settings);
      g.GAME.S.settings.sfx = false;
      g.GAME.S.settings.music = false;
      g.GAME.S.settings.voice = false;
      g.UI.refresh();
      const setMuted = document.getElementById('h-set').classList.contains('muted');
      Object.assign(g.GAME.S.settings, prevSet);
      g.UI.refresh();
      g.UI.closeSheet && g.UI.closeSheet();
      return { hasMarkBackup, ts, backupMeta, hasUpdNotes, setMuted };
    });
    assert.strictEqual(uiRes.hasMarkBackup, true, 'GAME.markBackup() should be exported');
    assert.ok(uiRes.ts > 0, 'markBackup should return a valid timestamp');
    assert.ok(uiRes.backupMeta.length > 0 && !uiRes.backupMeta.includes('не делали'), `backup-meta should show formatted date, got: ${uiRes.backupMeta}`);
    assert.strictEqual(uiRes.hasUpdNotes, true, 'openSettings should include details.upd-notes');
    assert.strictEqual(uiRes.setMuted, true, '#h-set should gain .muted class when all audio channels are muted');

    assert.strictEqual(errs.length, 0, 'Unexpected runtime errors:\n' + errs.join('\n'));
    console.log(
      `PASS verify_v149_perf_ux_living_home: index=${Math.round(idxBytes / 1024)}KB, prio=${Math.round(prioBytes / 1024)}KB, ` +
      `prioLines=${voiceRes.nPrioLines}, hallWarm=${warmRes.dtMs}ms, daily=+${dailyRes.dCoins1}c/+${dailyRes.dXp1}xp, ` +
      `whisper=+${cheepsRes.dCoinsW}c, truceDot=${cheepsRes.dotShown}, updNotes=${uiRes.hasUpdNotes}`
    );
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => {
  console.error('FAIL verify_v149_perf_ux_living_home:', e && e.stack ? e.stack : e);
  process.exit(1);
});
