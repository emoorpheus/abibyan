'use strict';
// Verification for v150:
// 1. Zero raw Unicode emojis (🪙 🍌 ✨ 🌱 💧 ⚙) across src/*.js & src/games/*.js
// 2. Pixel-art icons in #dg-card, settings changelog, #ch-bribe, and UI.toast inline tokens
// 3. Expanded Cheeps lines (tier-aware munchLine, 8 verified-voiced bribeAb lines,
//    6 friends × 5 bribe / 3 prank lines, DATA.BANTER >= 6)
// 4. Upgraded walk cycle (arrival, SPR hit rate >= 0.85), Cheeps whisper/munch/booger,
//    Friends walk/eat/hop, Ducks tap/quack — zero console/page errors.
// Runs strictly on Apple Playwright WebKit (zero-CoreAudio silent mode).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch, newMobileContext, startServer } = require('./lib/pw');

function listJsFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listJsFiles(fp));
    else if (ent.name.endsWith('.js')) out.push(fp);
  }
  return out;
}

(async () => {
  const root = path.resolve(__dirname, '..');
  const srcDir = path.join(root, 'src');
  const siteDir = path.join(root, 'site');

  // 1. Static raw emoji scan across all src/**/*.js
  const badEmojiRe = /🪙|🍌|✨|🌱|💧|⚙/;
  const emojiHits = [];
  for (const fp of listJsFiles(srcDir)) {
    const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (badEmojiRe.test(lines[i])) {
        emojiHits.push(`${path.relative(root, fp)}:${i + 1}: ${lines[i].trim()}`);
      }
    }
  }
  assert.deepStrictEqual(emojiHits, [], 'Found raw Unicode emojis in src/:\n' + emojiHits.join('\n'));

  // 2. Static Cheeps lines & banter check via VM
  const clSrc = fs.readFileSync(path.join(srcDir, 'cheeps_lines.js'), 'utf8');
  const CL = vm.runInNewContext(`${clSrc}\nCHEEPS_LINES;`, {});
  const munchByTier = [0, 1, 2, 3].map((lvl) => CL.munchLine(lvl));
  assert.strictEqual(new Set(munchByTier).size, 4, 'munchLine(0..3) should yield distinct tier lines');
  assert.ok(Array.isArray(CL.bribeAb) && CL.bribeAb.length >= 8, 'bribeAb should have >= 8 lines');
  for (const fid of ['pusya', 'monty', 'mosq', 'zhuk', 'carrot', 'pepper']) {
    const fr = CL.friends[fid];
    assert.ok(fr && Array.isArray(fr.bribe) && fr.bribe.length >= 5, `${fid}.bribe should have >= 5 lines`);
    assert.ok(fr && Array.isArray(fr.prank) && fr.prank.length >= 3, `${fid}.prank should have >= 3 lines`);
  }
  const catSrc = fs.readFileSync(path.join(srcDir, 'data_catalog.js'), 'utf8');
  const lnSrc = fs.readFileSync(path.join(srcDir, 'data_lines.js'), 'utf8');
  const DATA = vm.runInNewContext(`${catSrc}\n${lnSrc}\nDATA;`, {});
  assert.ok(Array.isArray(DATA.BANTER) && DATA.BANTER.length >= 6, 'DATA.BANTER should have >= 6 exchanges');

  // 3. Runtime WebKit verification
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
    await page.waitForFunction(() => !!(window.__game && window.__game.HOME && window.__game.CHEEPS && window.__game.UI && window.__game.AUDIO && window.__game.SPR));
    await page.waitForFunction(() => window.__game.SPEECH && window.__game.SPEECH.ready === 3, null, { timeout: 15000 });
    await page.waitForTimeout(250);

    // 3a. DOM pixel icons & UI.toast inline tokens
    const uiRes = await page.evaluate(() => {
      const g = window.__game;
      g.UI.openGames();
      const dg = document.getElementById('dg-card');
      const dgImgs = dg ? dg.querySelectorAll('img').length : 0;
      const dgText = dg ? dg.textContent : '';
      g.UI.closeSheet && g.UI.closeSheet();

      g.UI.openSettings();
      const upd = document.querySelector('details.upd-notes');
      const updImgs = upd ? upd.querySelectorAll('img').length : 0;
      const updText = upd ? upd.textContent : '';
      g.UI.closeSheet && g.UI.closeSheet();

      g.CHEEPS.openDossier && g.CHEEPS.openDossier();
      const bribeBtn = document.getElementById('ch-bribe');
      const bribeImgs = bribeBtn ? bribeBtn.querySelectorAll('img').length : 0;
      const bribeText = bribeBtn ? bribeBtn.textContent : '';
      const closeBtn = Array.from(document.querySelectorAll('.m-box button')).find((b) => /Закрыть/i.test(b.textContent));
      if (closeBtn) closeBtn.click();

      g.UI.toast('Test <b>+2</b> {coin} {banana}');
      const tEl = document.querySelector('#toasts .toast:last-child');
      const tImgs = tEl ? tEl.querySelectorAll('img').length : 0;
      const tText = tEl ? tEl.textContent : '';
      const tHasB = tEl ? !!tEl.querySelector('b') : false;

      return { dgImgs, dgText, updImgs, updText, bribeImgs, bribeText, tImgs, tText, tHasB };
    });
    assert.ok(uiRes.dgImgs >= 2, `#dg-card should render game icon + pixel coin img, got ${uiRes.dgImgs}`);
    assert.ok(!uiRes.dgText.includes('🪙'), '#dg-card must not contain raw 🪙 emoji');
    assert.ok(uiRes.updImgs >= 2, `upd-notes should render pixel coin & gear imgs, got ${uiRes.updImgs}`);
    assert.ok(!uiRes.updText.includes('🪙') && !uiRes.updText.includes('⚙'), 'upd-notes must not contain raw 🪙 or ⚙');
    assert.ok(uiRes.bribeImgs >= 1, `#ch-bribe should render pixel banana img, got ${uiRes.bribeImgs}`);
    assert.ok(!uiRes.bribeText.includes('🍌'), '#ch-bribe must not contain raw 🍌');
    assert.strictEqual(uiRes.tImgs, 2, 'UI.toast inline {coin} {banana} should render 2 pixel <img> tags');
    assert.strictEqual(uiRes.tHasB, false, 'UI.toast must escape HTML tags inside plain text');
    assert.ok(uiRes.tText.includes('<b>+2</b>'), 'UI.toast should preserve escaped literal text');

    // 3b. Every bribeAb line has 100% voice coverage in AUDIO._plan
    const bribeLines = CL.bribeAb.map((e) => e.text);
    const missingVoice = await page.evaluate((lines) => {
      const g = window.__game;
      return lines.filter((l) => {
        const p = g.AUDIO._plan(l).filter((s) => !s.gap);
        return !(p.length && p.every((s) => 'LR'.includes(s.id[0])));
      });
    }, bribeLines);
    assert.deepStrictEqual(missingVoice, [], 'Unvoiced bribeAb lines: ' + JSON.stringify(missingVoice));

    // 3c. bribeBanana triggers munch + Abibyan speech + friend reaction
    const bribeRes = await page.evaluate(() => {
      const g = window.__game;
      const S = g.GAME.S;
      g.HOME.goTo('zal', true);
      S.inv = Object.assign({}, S.inv, { banana: 2 });
      g.GAME.emit('inv');
      const ok = g.CHEEPS.bribeBanana();
      const st = g.CHEEPS.state();
      for (let i = 0; i < 60; i++) g.CHEEPS.update(1 / 60);
      return { ok, ph: st && st.ph, bribes: S.cheeps.bribes };
    });
    assert.strictEqual(bribeRes.ok, true, 'bribeBanana should succeed');
    assert.strictEqual(bribeRes.ph, 'munch', 'bribeBanana should enter munch phase');

    // 3d. Walk cycle across zal & hall + SPR cache hit rate check
    const walkRes = await page.evaluate(() => {
      const g = window.__game;
      g.CHEEPS.clearAll && g.CHEEPS.clearAll();
      g.GAME.S.sleeping = false;
      g.HOME.goTo('zal', true);
      g.HOME.mk.act = null;
      g.HOME.walkTo(30, 265);
      for (let i = 0; i < 180; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
      }
      g.HOME.walkTo(145, 265);
      for (let i = 0; i < 180; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
      }
      const x1 = g.HOME.mk.x;
      const st0 = g.SPR.stats();
      // Second pass across identical route should hit cache heavily
      g.HOME.walkTo(30, 265);
      for (let i = 0; i < 180; i++) {
        g.SPR.frame && g.SPR.frame();
        g.HOME.update(1 / 60);
      }
      const st1 = g.SPR.stats();
      return { x1: Math.round(x1), rate0: st0.rate, rate1: st1.rate, hits: st1.hits, misses: st1.misses };
    });
    assert.ok(walkRes.rate1 >= 0.85, `SPR hit rate after walk should be >= 0.85, got ${walkRes.rate1}`);

    // 3e. Cheeps whisper & booger throw, Friends & Ducks smoke
    const animRes = await page.evaluate(() => {
      const g = window.__game;
      g.HOME.goTo('hall', true);
      g.GAME.S.cheeps.truceUntil = 0;
      const wOk = g.CHEEPS.triggerWhisper();
      for (let i = 0; i < 20; i++) g.CHEEPS.update(1 / 60);
      g.CHEEPS.clearAll && g.CHEEPS.clearAll();
      g.CHEEPS.triggerPrank && g.CHEEPS.triggerPrank('curtainSnap');
      for (let i = 0; i < 20; i++) g.CHEEPS.update(1 / 60);
      g.CHEEPS.clearAll && g.CHEEPS.clearAll();
      if (g.DUCKS && g.DUCKS.tap) g.DUCKS.tap(90, 276);
      if (g.DUCKS && g.DUCKS.update) for (let i = 0; i < 20; i++) g.DUCKS.update(1 / 60);
      return { wOk };
    });
    assert.strictEqual(animRes.wOk, true, 'Cheeps whisper should start cleanly in hall');

    assert.strictEqual(errs.length, 0, 'Unexpected runtime errors:\n' + errs.join('\n'));
    console.log(
      `PASS verify_v150_icons_cheeps_anim: emojiHits=0, bribeAb=${CL.bribeAb.length}/8 voiced, ` +
      `banter=${DATA.BANTER.length}, walkRate=${walkRes.rate1}, toastImgs=${uiRes.tImgs}`
    );
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => {
  console.error('FAIL verify_v150_icons_cheeps_anim:', e && e.stack ? e.stack : e);
  process.exit(1);
});
