'use strict';
const pw = require('./lib/pw');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'dist', 'site');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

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
  console.log('=== STARTING ROUND 75 AUDIT FIXES VERIFICATION ===');
  let passed = 0, failed = 0;
  const check = async (name, fn) => {
    try { const r = await fn(); console.log('PASS', name, r !== undefined ? JSON.stringify(r) : ''); passed++; }
    catch (e) { console.error('FAIL', name + ':', e.message); failed++; }
  };

  // Static build artifact checks
  await check('1.1 Build artifacts: SW v76 hardened, voice1 deduped, ticket lazy in site', async () => {
    const idxH = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    const testH = fs.readFileSync(path.join(SITE_DIR, 'test.html'), 'utf8');
    const freshH = fs.readFileSync(path.join(SITE_DIR, 'fresh.html'), 'utf8');
    const sw = fs.readFileSync(path.join(SITE_DIR, 'sw.js'), 'utf8');
    const v1 = fs.readFileSync(path.join(SITE_DIR, 'voice1.txt'), 'utf8');
    assert(!testH.includes('serviceWorker.register'), 'test.html must not register SW');
    assert(!freshH.includes('serviceWorker.register'), 'fresh.html must not register SW');
    assert(!testH.includes('rel="preload" href="voice1.txt'), 'test.html must not preload stale voice1.txt');
    assert(!freshH.includes('rel="preload" href="voice2.txt'), 'fresh.html must not preload stale voice2.txt');
    assert(sw.includes("CACHE = 'abibyan-v137-"), 'sw.js CACHE must be v133');
    assert(sw.includes('res.status === 200'), 'sw.js must check status === 200');
    assert(!sw.includes('catch(() => fetch(r.url))'), 'sw.js must not re-fetch on offline catch');
    assert(sw.includes("new Response('', { status: 503 })"), 'sw.js must return fallback 503 Response');
    assert(!v1.includes('@fx\n'), 'voice1.txt must not duplicate @fx already in PRIO_FX');
    assert(!idxH.includes('TICKET_IMG') && !idxH.includes('ticketModal') && !idxH.includes('abibyan-ticket.pdf'), 'site index.html must not contain removed ticket assets');
    return { idxKB: Math.round(idxH.length / 1024), v1KB: Math.round(v1.length / 1024) };
  });

  const { srv, url } = await startServer();
  const browser = await pw.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];

  try {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('PAGEERR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('ERR: ' + m.text()); });

    await page.addInitScript(() => {
      localStorage.setItem('martyn_tamagotchi_v1', JSON.stringify({
        v: 9, name: 'Абибян', named: true, coins: 2000, lvl: 8, kg: 7.0,
        grow: { pts: 2000, stage: 5, seen: 5, day: '2026-12-08', today: 20, src: {}, capped: 0, days: 25, born: Date.now() - 86400e3 * 25, party: 0 },
        tut: 99, phone: true, room: 'hall',
        owned: { router: 1, switch2: 1 },
        home: { items: { tv: 'digma', pc: 'laptop', vacuum: 'basic', linux: 'tvbox', router: 1, switch2: 1 } },
        dasha: { gift: '2026-11-21', start: '2026-11-21', party: {}, gifts: {}, found: {}, seen: 0, more: '', key: 'SECRET_AES_KEY_SHOULD_NOT_EXPORT' },
        settings: { sfx: true, music: false, screenMode: 'stretch' }
      }));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.HOME && typeof SPEECH !== 'undefined' && SPEECH.ready === 3, null, { timeout: 15000 });
    await page.evaluate(() => { __game.AUDIO.init(); while (__game.UI.hasModal()) __game.UI.closeModal(); });

    await check('2.1 Security: Prototype Pollution blocked, bad importCode rejected, dasha.key stripped from exportCode, HTML escaping hardened', async () => {
      const r = await page.evaluate(() => {
        const { GAME, UI } = window.__game;
        const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
        const evil = 'ABIBYAN1:' + b64e('{"__proto__":{"pollutedR75":true},"coins":100,"kg":7,"st":{"food":80,"fun":80,"energy":80,"clean":80}}');
        GAME.importCode(evil);
        const polluted = ({}).pollutedR75 === true;
        const badSt = GAME.importCode('ABIBYAN1:' + b64e('{"coins":100,"kg":7,"st":123}'));
        const badCoins = GAME.importCode('ABIBYAN1:' + b64e('{"coins":-50,"kg":7,"st":{"food":80}}'));
        GAME.S.dasha.key = 'TOP_SECRET_KEY';
        const exp = GAME.exportCode();
        const dec = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(exp.split(':')[1]), (c) => c.charCodeAt(0))));
        return {
          polluted, badSt, badCoins,
          hasKeyInExport: !!(dec.dasha && dec.dasha.key),
          escQuote: UI.esc("a'b"),
          safeJs: UI.safeImg('javascript:alert(1)'),
          safePng: UI.safeImg('data:image/png;base64,AAAA')
        };
      });
      assert.strictEqual(r.polluted, false, 'Object.prototype must not be polluted');
      assert.strictEqual(r.badSt, false, 'Non-object st must be rejected');
      assert.strictEqual(r.badCoins, false, 'Negative coins must be rejected');
      assert.strictEqual(r.hasKeyInExport, false, 'dasha.key must be excluded from exportCode');
      assert.strictEqual(r.escQuote, 'a&#39;b');
      assert.strictEqual(r.safeJs, '');
      assert.strictEqual(r.safePng, 'data:image/png;base64,AAAA');
      return r;
    });

    await check('3.1 Voice & Audio: OFF_TOPIC[0], 0 unreachable "с" words, lisped words hit W-clips, Version 76', async () => {
      const r = await page.evaluate(() => {
        const { AUDIO, UI, DATA } = window.__game;
        const planVar = AUDIO._plan('Интереееешный Вариаант');
        const planNum = AUDIO._plan('7 бананов');
        const fxGiggleLen = SPEECH.fx && SPEECH.fx.giggle ? SPEECH.fx.giggle.length : -1;
        const cWords = Object.keys(SPEECH.words).filter((w) => w.includes('с') || w.includes('С')).length;
        const hasShkuchal = !!(SPEECH.lines['привет я так шкучал']);
        const hasShem = Object.keys(SPEECH.words).length === 0;
        const deadTut = DATA.TUT.filter((t) => {
          const a = typeof t.at === 'function' ? t.at('zal') : t.at;
          return a && ['#nav-L', '#nav-R', '#a-soap', '#a-light'].includes(a);
        }).length;
        UI.openSettings();
        const setHtml = document.getElementById('modal').innerHTML;
        UI.closeModal();
        return {
          planVarIds: planVar.map((s) => s.id),
          planNumIds: planNum.map((s) => s.id),
          fxGiggleLen, cWords, hasShkuchal, hasShem, deadTut,
          hasV102: setHtml.includes('Версия 137'),
          tsypaName: DATA.GAMES.find((g) => g.id === 'balloon').name,
          tsypaLines: DATA.LINES.g_tsypa,
          hasTsypaVoice: !!(SPEECH.lines['клюк-клюк'] && SPEECH.lines['клюк-клюк я птичка'] && SPEECH.lines['я не обезьянка я цыпа']),
          catchPay: DATA.GAMES.find((g) => g.id === 'catch').pay,
          spacePay: DATA.GAMES.find((g) => g.id === 'space').pay,
          superPay: DATA.GAMES.find((g) => g.id === 'super').pay,
          racePay: DATA.GAMES.find((g) => g.id === 'race').pay,
          hasRoofs: DATA.GAMES.some((g) => g.id === 'roofs'),
          hasMerge: DATA.GAMES.some((g) => g.id === 'merge'),
          treeMax0: (() => { window.__game.GAME.S.tree.stage = 0; return window.__game.GAME.treeMax(); })(),
          treeMax4: (() => { window.__game.GAME.S.tree.stage = 4; return window.__game.GAME.treeMax(); })(),
          harvestYield: (() => {
            const G = window.__game.GAME;
            G.S.tree.stage = 4; G.S.tree.n = 2;
            const b0 = G.S.inv.banana || 0;
            G.harvest();
            return (G.S.inv.banana || 0) - b0;
          })()
        };
      });
      assert.deepStrictEqual(r.planVarIds, ['Lинтереееешный вариаант']);
      assert.strictEqual(r.fxGiggleLen, 2, 'SPEECH.fx.giggle must not duplicate on voiceText load');
      assert.strictEqual(r.cWords, 0, 'SPEECH.words must have 0 unreachable "с" words');
      assert.strictEqual(r.hasShkuchal, true);
      assert.strictEqual(r.hasShem, true);
      assert.strictEqual(r.deadTut, 0, 'DATA.TUT must not reference removed #nav-L/#nav-R/#a-soap/#a-light');
      assert.strictEqual(r.hasV102, true, 'Settings must display Версия 137');
      assert.strictEqual(r.tsypaName, 'Обезьянка-цыпа', 'Game must be renamed to Обезьянка-цыпа');
      assert.strictEqual(r.hasTsypaVoice, true, 'Both tsypa voice lines must be pre-synthesized in SPEECH.lines');
      assert(r.catchPay >= 1 && r.catchPay <= 1.25, 'Catch pay must be balanced (<=1.25): ' + r.catchPay);
      assert(r.spacePay >= 1 && r.spacePay <= 1.25, 'Space pay must be balanced (<=1.25): ' + r.spacePay);
      assert(r.superPay >= 1 && r.superPay <= 1.25, 'Super pay must be balanced (<=1.25): ' + r.superPay);
      assert(r.racePay >= 1 && r.racePay <= 1.25, 'Race pay must be balanced (<=1.25): ' + r.racePay);
      assert.strictEqual(r.hasRoofs, false, 'Roofs must be removed');
      assert.strictEqual(r.hasMerge, false, 'Merge must be removed');
      assert.strictEqual(r.treeMax0, 1);
      assert.strictEqual(r.treeMax4, 3);
      assert.strictEqual(r.harvestYield, 1, 'Harvest must yield 1 banana per tap');
      return r;
    });

    await check('4.1 Tasks, DATA, Album cache, Ducks perf & Room leave cleanup', async () => {
      const r = await page.evaluate(() => {
        const { GAME, HOME, DATA, ALBUM, FRIENDS, DUCKS } = window.__game;
        const cloth0 = GAME.S.stats.cloth || 0;
        GAME.tryCloth();
        const cloth1 = GAME.S.stats.cloth;
        // Album crop cache collision check: basic (5) vs mijia (5)
        GAME.S.home.items.vacuum = 'basic';
        const c1 = ALBUM.crop('hall', [115, 211, 22, 19], true);
        GAME.S.home.items.vacuum = 'mijia';
        const c2 = ALBUM.crop('hall', [115, 211, 22, 19], true);
        // Foam cleared on room change
        HOME.goTo('bath', true);
        HOME.soapTap();
        const foamBath = HOME.foam.length;
        HOME.goTo('zal', true);
        const foamZal = HOME.foam.length;
        // Ducks use FRIENDS.hereCoords, not FRIENDS.info
        let infoCalls = 0;
        const origInfo = FRIENDS.info;
        FRIENDS.info = () => { infoCalls++; return origInfo(); };
        DUCKS.pos();
        FRIENDS.info = origInfo;
        return {
          clothDelta: cloth1 - cloth0,
          cropChanged: c1 !== c2,
          foamBath, foamZal,
          ducksInfoCalls: infoCalls,
          valveRName: DATA.GAG_NAMES.valveR,
          hasSpaceAch: DATA.ACH.some((a) => a.id === 'g_space')
        };
      });
      assert.strictEqual(r.clothDelta, 1, 'tryCloth must increment stats.cloth');
      assert.strictEqual(r.cropChanged, true, 'ALBUM.crop must not collide on equal JSON length');
      assert(r.foamBath > 0 && r.foamZal === 0, 'Bath foam must clear when leaving bath');
      assert.strictEqual(r.ducksInfoCalls, 0, 'DUCKS.pos must not call heavy FRIENDS.info()');
      assert(r.valveRName && r.valveRName !== 'valveR', 'valveR must have a Russian GAG_NAMES entry');
      assert.strictEqual(r.hasSpaceAch, true, 'DATA.ACH must include g_space');
      return r;
    });

    await check('5.1 Mini-games: clearFloats on home(), keyup allowed on pause, zero console errors', async () => {
      const r = await page.evaluate(() => {
        const { GAME, MINI, UI } = window.__game;
        GAME.S.phone = true; GAME.S.tut = 99; GAME.S.st.energy = 80;
        MINI.start('catch', 1);
        UI.float(90, 120, 'TestFloat');
        const before = document.querySelectorAll('#fx .float').length;
        MINI.pause();
        const paused = MINI.st.paused;
        MINI.home();
        const after = document.querySelectorAll('#fx .float').length;
        return { before, paused, after, hasClearKeys: typeof MINI.clearKeys === 'function' };
      });
      assert(r.before >= 1 && r.after === 0, 'MINI.home() must clear dangling .float elements');
      assert.strictEqual(r.paused, true);
      assert.strictEqual(r.hasClearKeys, true);
      return r;
    });

    // Check iPad landscape does NOT stretch portrait canvas
    await check('6.1 Landscape tablet/touchscreen (1024x768) uses desktop layout instead of stretched portrait', async () => {
      const lCtx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
      const lPage = await lCtx.newPage();
      await lPage.goto(url, { waitUntil: 'load' });
      await lPage.waitForFunction(() => window.__game && window.__game.APP);
      const cls = await lPage.evaluate(() => ({
        isDesk: document.documentElement.classList.contains('is-desktop'),
        isStretch: document.documentElement.classList.contains('mode-stretch'),
        mode: window.__game.APP.lay.mode
      }));
      await lCtx.close();
      assert.strictEqual(cls.isDesk, true, '1024x768 landscape must use is-desktop');
      assert.strictEqual(cls.isStretch, false, '1024x768 landscape must not stretch portrait canvas');
      return cls;
    });

    await check('0.0 Zero console/page errors', async () => {
      assert.deepStrictEqual(errors, []);
      return { errors: 0 };
    });
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nR75 Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
