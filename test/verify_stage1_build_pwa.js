'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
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
  console.log('=== STAGE 1 VERIFICATION: Reproducible Build, SEAL Retirement & iPhone 17 Standalone PWA Cache Safety ===');
  let passed = 0, failed = 0;
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  await check('1.1 site/ contains clean production PWA files only (no SEAL, no cards/tickets, unified ver hash)', async () => {
    const files = fs.readdirSync(SITE_DIR).sort();
    const obsolete = files.filter((f) => /card|ticket/i.test(f));
    assert.deepStrictEqual(obsolete, [], 'site/ must not contain obsolete card/ticket files');

    const idx = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    const testH = fs.readFileSync(path.join(SITE_DIR, 'test.html'), 'utf8');

    assert(!idx.includes('DASHA_SEAL') && !idx.includes('TICKET_IMG'), 'Removed ticket/seal markers must not exist in site/index.html');
    assert(!idx.includes('docs/24-secrets.md'), 'Removed 24-secrets reference must not exist in site/index.html');

    const mRev = idx.match(/window\.ABI_REV = 'v36_([0-9a-f]{10})'/);
    const mCache = sw.match(/const CACHE = 'abibyan-v\d+-([0-9a-f]{10})'/);
    assert(mRev && mCache, 'Both ABI_REV and sw.js CACHE hashes must be present');
    assert.strictEqual(mRev[1], mCache[1], 'ABI_REV hash and sw.js CACHE hash must match identically');

    assert(!testH.includes('caches.delete'), 'test.html must not delete production PWA caches');
    assert(!testH.includes('.unregister()'), 'test.html must not unregister production Service Worker');
    return { filesCount: files.length, ver: mRev[1] };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];

  try {
    // Emulate Dasha's exact iPhone 17 Standalone PWA (402x874, 3x DPR, navigator.standalone = true)
    const ctx = await browser.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      if (!localStorage.getItem('martyn_tamagotchi_v1')) {
        const found = {};
        for (let i = 1; i <= 12; i++) found[i] = Date.now() - 86400e3 * 15;
        localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
          v: 9, name: 'Абибян', named: true, coins: 500, lvl: 6, kg: 6.2,
          grow: { pts: 800, stage: 4, seen: 4, day: '2026-12-09', today: 10, src: {}, capped: 0, days: 18, born: Date.now() - 86400e3 * 18, party: 0 },
          tut: 99, phone: true, room: 'zal',
          dasha: { gift: '2026-11-21', start: '2026-11-21', party: { 2026: '2026-11-21' }, gifts: { 2026: '2026-11-21' }, found, seen: 1 },
          ach: {},
          settings: { sfx: true, music: false, screenMode: 'stretch' }
        }));
      }
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && navigator.serviceWorker.controller, null, { timeout: 15000 });

    await check('2.1 Existing Dasha save with found hearts hides retired Сердечки tab & incomplete dasha24, keeps earned dasha24', async () => {
      const r = await page.evaluate(() => {
        const { DASHA, UI, DATA, GAME } = window.__game;
        while (UI.hasModal()) UI.closeModal();
        UI.openAlbum();
        const tabs = [...document.querySelectorAll('#sh-tabs button')].map((b) => b.textContent.trim());
        const bodyTxt = document.getElementById('sh-body').textContent;
        UI.closeSheet();

        const hasAchIncomplete = DATA.achList(GAME.S).some((a) => a.id === 'dasha24');
        GAME.S.ach.dasha24 = 1;
        const achEarned = DATA.achList(GAME.S).find((a) => a.id === 'dasha24');
        delete GAME.S.ach.dasha24;

        return {
          hasSecretsApi: typeof DASHA.secrets !== 'undefined',
          hasFoundNApi: typeof DASHA.foundN !== 'undefined',
          hasTicketApi: typeof DASHA.ticketModal !== 'undefined',
          tabs,
          hasPlaceholder: bodyTxt.includes('docs/24-secrets.md'),
          hasAchIncomplete,
          hasAchEarned: !!achEarned,
          earnedVal: achEarned ? achEarned.val(Object.assign({}, GAME.S, { ach: { dasha24: 1 } })) : 0,
        };
      });
      assert.strictEqual(r.hasSecretsApi, false, 'DASHA.secrets must be removed');
      assert.strictEqual(r.hasFoundNApi, false, 'DASHA.foundN must be removed');
      assert.strictEqual(r.hasTicketApi, false, 'DASHA.ticketModal must be removed');
      assert(!r.tabs.some((t) => t.includes('Сердечки')), 'Album must not show Сердечки tab');
      assert.strictEqual(r.hasPlaceholder, false, 'Must never expose developer placeholder text');
      assert.strictEqual(r.hasAchIncomplete, false, 'Incomplete dasha24 must not stay visible');
      assert.strictEqual(r.hasAchEarned, true, 'Already earned dasha24 gold badge must stay visible');
      assert.strictEqual(r.earnedVal, 24, 'Earned dasha24 val must be 24');
      return r;
    });

    await check('3.1 Opening /test.html does NOT wipe main PWA Service Worker or VOICE_CACHE', async () => {
      const testPage = await ctx.newPage();
      await testPage.goto(url + 'test.html', { waitUntil: 'load' });
      await testPage.waitForTimeout(400);
      await testPage.close();

      const swState = await page.evaluate(async () => {
        const regs = await navigator.serviceWorker.getRegistrations();
        const keys = await caches.keys();
        return { regs: regs.length, hasAppCache: keys.some((k) => k.startsWith('abibyan-v')), hasVoiceCache: keys.some((k) => k.startsWith('abibyan-voice-')) };
      });
      assert.strictEqual(swState.regs, 1, 'Main Service Worker must remain registered');
      assert.strictEqual(swState.hasAppCache, true, 'App CORE cache must remain intact');
      assert.strictEqual(swState.hasVoiceCache, true, 'VOICE_CACHE must remain intact');
      return swState;
    });

    await check('4.1 #t-update on iPhone 17 Standalone cleans ?_t= from URL and preserves offline CORE cache', async () => {
      await page.evaluate(() => { while (__game.UI.hasModal()) __game.UI.closeModal(); __game.UI.openSettings(); });
      await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#t-update')]);
      await page.waitForFunction(() => window.__game && window.__game.HOME, null, { timeout: 10000 });
      await page.waitForTimeout(300);

      const stateAfterUpdate = await page.evaluate(async () => {
        const keys = await caches.keys();
        const appKey = keys.find((k) => k.startsWith('abibyan-v'));
        const c = appKey ? await caches.open(appKey) : null;
        const hasIdx = c ? !!(await c.match('./index.html')) : false;
        const hasIcon = c ? !!(await c.match('./apple-touch-icon.png')) : false;
        return { search: location.search, hasIdx, hasIcon };
      });
      assert.strictEqual(stateAfterUpdate.search, '', 'URL query string must be cleaned after #t-update');
      assert.strictEqual(stateAfterUpdate.hasIdx, true, './index.html must remain cached for offline launch');
      assert.strictEqual(stateAfterUpdate.hasIcon, true, './apple-touch-icon.png must remain cached after #t-update');

      // Verify actual offline boot after #t-update!
      await ctx.setOffline(true);
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => window.__game && window.__game.HOME, null, { timeout: 10000 });
      await ctx.setOffline(false);
      return stateAfterUpdate;
    });

    await check('5.1 Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nStage 1 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
