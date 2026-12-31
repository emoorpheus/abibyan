'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pw = require('./lib/pw');

const ROOT = path.join(__dirname, '..');
const SAVE_SHOTS = process.env.SAVE_SHOTS === '1' || process.argv.includes('--shots');
const SCRATCH_DIR = path.join(ROOT, 'scratch');

const SOLO_GAMES = [
  'catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack',
  'super', 'race', 'space', 'dig', 'pong', 'zuma',
];
const DUEL_GAMES = ['d_keys', 'd_pusya', 'd_monty', 'd_mosq'];

(async () => {
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch({ engine: 'webkit' });
  const errors = [];
  let passed = 0;
  let failed = 0;

  async function check(name, fn) {
    try {
      const info = await fn();
      passed++;
      console.log('PASS ' + name + (info !== undefined ? ' ' + JSON.stringify(info) : ''));
    } catch (e) {
      failed++;
      console.error('FAIL ' + name + ' :: ' + (e && e.message ? e.message : e));
    }
  }

  try {
    const context = await pw.newMobileContext(browser);
    const page = await context.newPage();

    await page.addInitScript(pw.safeStandaloneScript());
    await page.addInitScript(() => {
      try {
        Object.defineProperty(window, 'screen', {
          value: { width: 402, height: 874, availWidth: 402, availHeight: 874 },
          configurable: true,
        });
      } catch (_) {}
    });

    page.on('pageerror', (err) => errors.push('pageerror: ' + (err && err.message ? err.message : String(err))));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push('console.error: ' + msg.text());
      }
    });

    await page.goto(url + 'test.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!(window.__game && window.__game.GAME && window.__game.MINI && window.__game.AUDIO), { timeout: 15000 });
    await page.waitForTimeout(400);

    // Capture pre-gesture AudioContext state before any check interacts with the page
    const preGestureAudioState = await page.evaluate(() => {
      const A = window.__game.AUDIO;
      const ac = A.ac || A.ctx;
      return ac ? ac.state : 'none';
    });

    // 1. Engine is real Apple WebKit (not Chromium)
    await check('1. Engine is real Apple WebKit (not Chromium)', async () => {
      const engine = pw.engineName(browser);
      const ua = await page.evaluate(() => navigator.userAgent);
      assert.strictEqual(engine, 'webkit', 'Expected webkit engine, got ' + engine);
      assert.ok(/AppleWebKit/i.test(ua), 'Expected AppleWebKit in UA: ' + ua);
      assert.ok(!/Chrome|Chromium/i.test(ua), 'Unexpected Chrome/Chromium in UA: ' + ua);
      return { engine, uaHasAppleWebKit: true };
    });

    // 2. iOS viewport, safe areas & pixel-art ratio
    await check('2. iOS viewport, safe areas & pixel-art ratio', async () => {
      // Ensure we are in home first to measure #bar, then briefly enter a game to measure #ghud
      const metaAndHome = await page.evaluate(() => {
        const vp = document.querySelector('meta[name="viewport"]');
        const content = vp ? (vp.getAttribute('content') || '') : '';
        const cv = document.getElementById('cv');
        const bar = document.getElementById('bar');
        const barRect = bar ? bar.getBoundingClientRect() : null;
        const barSafeGap = barRect ? (window.innerHeight - barRect.bottom) : -1;
        const imgRendering = cv ? (getComputedStyle(cv).imageRendering || '') : '';
        return {
          content,
          cvW: cv ? cv.width : 0,
          cvH: cv ? cv.height : 0,
          barSafeGap: Math.round(barSafeGap * 100) / 100,
          imgRendering,
          modeStretch: document.documentElement.classList.contains('mode-stretch'),
          innerH: window.innerHeight,
        };
      });

      assert.ok(/viewport-fit\s*=\s*cover/i.test(metaAndHome.content), 'Missing viewport-fit=cover: ' + metaAndHome.content);
      assert.ok(!/maximum-scale\s*=\s*1(\.0+)?\b/i.test(metaAndHome.content), 'Viewport blocks zoom (maximum-scale=1): ' + metaAndHome.content);
      assert.ok(!/user-scalable\s*=\s*(no|0)\b/i.test(metaAndHome.content), 'Viewport blocks zoom (user-scalable=no): ' + metaAndHome.content);
      assert.strictEqual(metaAndHome.cvW, 180, 'Expected cv.width === 180, got ' + metaAndHome.cvW);
      assert.strictEqual(metaAndHome.cvH, 391, 'Expected cv.height === 391, got ' + metaAndHome.cvH);
      assert.ok(metaAndHome.barSafeGap >= 34, 'Expected #bar safe gap >= 34px, got ' + metaAndHome.barSafeGap);
      assert.ok(/pixelated/i.test(metaAndHome.imgRendering), 'Expected imageRendering to include pixelated, got ' + metaAndHome.imgRendering);

      if (SAVE_SHOTS) {
        fs.mkdirSync(SCRATCH_DIR, { recursive: true });
        await page.screenshot({ path: path.join(SCRATCH_DIR, 'qa_webkit_home.png') });
      }

      const ghTop = await page.evaluate(() => {
        const g = window.__game;
        g.GAME.S.st.energy = 100;
        g.MINI.start('catch', 1);
        const gh = document.getElementById('ghud');
        const top = gh ? gh.getBoundingClientRect().top : -1;
        return Math.round(top * 100) / 100;
      });
      assert.ok(ghTop >= 62, 'Expected #ghud top >= 62px, got ' + ghTop);

      return {
        cv: metaAndHome.cvW + 'x' + metaAndHome.cvH,
        barSafeGap: metaAndHome.barSafeGap,
        ghudTop: ghTop,
        imgRendering: metaAndHome.imgRendering,
      };
    });

    // 3. Touch & gesture quirks
    await check('3. Touch & gesture quirks', async () => {
      const res = await page.evaluate(() => {
        const g = window.__game;
        g.GAME.S.st.energy = 100;
        if (g.APP.scene !== 'game') g.MINI.start('catch', 1);

        const cv = document.getElementById('cv');
        const cs = getComputedStyle(cv);
        const webkitUserSelect = cs.webkitUserSelect || cs.getPropertyValue('-webkit-user-select') || cs.userSelect || '';
        const webkitTouchCallout = cs.getPropertyValue('-webkit-touch-callout') || '';

        // Also inspect stylesheets and raw <style> text as fallback for -webkit-touch-callout
        // (macOS WebKit omits iOS-only -webkit-touch-callout from CSSOM cssRules)
        let sheetHasCalloutNone = false;
        let sheetHasUserSelectNone = false;
        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch (_) { continue; }
          for (const rule of rules) {
            if (!rule.selectorText) continue;
            if (!/(^|,|\s)(#cv|\*)(\s|,|$)/.test(rule.selectorText)) continue;
            const txt = rule.cssText || '';
            if (/-webkit-touch-callout\s*:\s*none/i.test(txt)) sheetHasCalloutNone = true;
            if (/-webkit-user-select\s*:\s*none/i.test(txt)) sheetHasUserSelectNone = true;
          }
        }
        if (!sheetHasCalloutNone || !sheetHasUserSelectNone) {
          for (const el of document.querySelectorAll('style')) {
            const raw = el.textContent || '';
            if (/#cv\s*\{[^}]*-webkit-touch-callout\s*:\s*none/i.test(raw)) sheetHasCalloutNone = true;
            if (/#cv\s*\{[^}]*-webkit-user-select\s*:\s*none/i.test(raw)) sheetHasUserSelectNone = true;
          }
        }

        // Dispatch cancelable touchmove on #cv in mini-game (bubbles to #stage listener)
        let tmEv;
        try {
          const touch = new Touch({ identifier: 1, target: cv, clientX: 200, clientY: 450, pageX: 200, pageY: 450 });
          tmEv = new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [touch], targetTouches: [touch], changedTouches: [touch] });
        } catch (_) {
          tmEv = new Event('touchmove', { bubbles: true, cancelable: true });
        }
        cv.dispatchEvent(tmEv);
        const touchMovePrevented = tmEv.defaultPrevented;

        // Contextmenu blocked on #cv
        const cmCanvas = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        cv.dispatchEvent(cmCanvas);
        const cmCanvasBlocked = cmCanvas.defaultPrevented;

        // Contextmenu allowed on <input>
        const inp = document.createElement('input');
        inp.type = 'text';
        document.body.appendChild(inp);
        const cmInput = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        inp.dispatchEvent(cmInput);
        const cmInputBlocked = cmInput.defaultPrevented;
        inp.remove();

        g.MINI.home();
        return {
          webkitUserSelect,
          webkitTouchCallout,
          sheetHasCalloutNone,
          sheetHasUserSelectNone,
          touchMovePrevented,
          cmCanvasBlocked,
          cmInputBlocked,
        };
      });

      assert.ok(res.webkitUserSelect === 'none' || res.sheetHasUserSelectNone, 'Expected -webkit-user-select: none on #cv: ' + JSON.stringify(res));
      assert.ok(res.webkitTouchCallout === 'none' || res.sheetHasCalloutNone, 'Expected -webkit-touch-callout: none on #cv: ' + JSON.stringify(res));
      assert.strictEqual(res.touchMovePrevented, true, 'Expected touchmove on #cv in mini-game to call preventDefault()');
      assert.strictEqual(res.cmCanvasBlocked, true, 'Expected contextmenu to be blocked on #cv');
      assert.strictEqual(res.cmInputBlocked, false, 'Expected contextmenu to be allowed on <input>');
      return res;
    });

    // 4. WebKit AudioContext autoplay unlock & AAC decode
    await check('4. WebKit AudioContext autoplay unlock & AAC decode', async () => {
      const preState = preGestureAudioState;
      assert.notStrictEqual(preState, 'running', 'Pre-gesture AudioContext should not already be running (got ' + preState + ')');

      await pw.unlockAudio(page);
      // Ensure resume completed on AUDIO.ctx as well (pw.unlockAudio checks A.ac; game exposes AUDIO.ctx)
      const postInfo = await page.evaluate(async () => {
        const A = window.__game.AUDIO;
        const SP = window.__game.SPEECH;
        if (A.init) A.init();
        const ac = A.ac || A.ctx;
        if (ac && ac.state !== 'running' && ac.resume) {
          try { await ac.resume(); } catch (_) {}
        }
        const unlockedState = ac ? ac.state : 'none';

        // Try decoding a real embedded AAC/M4A voice clip via decodeAudioData if SPEECH.lines is populated.
        // Playwright headless WebKit may lack an AAC decoder (returns EncodingError / null),
        // so also verify decodeAudioData end-to-end with a tiny PCM WAV buffer.
        let aacDecode = { tested: false, ok: false, duration: 0, sampleRate: 0 };
        if (SP && SP.lines) {
          const keys = Object.keys(SP.lines);
          if (keys.length > 0 && ac && ac.decodeAudioData) {
            const entry = SP.lines[keys[0]];
            const b64 = Array.isArray(entry) ? entry[0] : (typeof entry === 'string' ? entry : null);
            if (b64) {
              aacDecode.tested = true;
              const bin = atob(b64);
              const bytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
              try {
                const buf = await new Promise((resolve, reject) => {
                  try {
                    const pr = ac.decodeAudioData(bytes.buffer.slice(0), resolve, reject);
                    if (pr && pr.then) pr.then(resolve, reject);
                  } catch (err) {
                    reject(err);
                  }
                });
                aacDecode.ok = !!(buf && buf.duration > 0);
                aacDecode.duration = Math.round(buf.duration * 1000) / 1000;
                aacDecode.sampleRate = buf.sampleRate;
              } catch (err) {
                aacDecode.error = err ? (err.name || String(err)) : 'EncodingError';
              }
            }
          }
        }

        let wavDecodeOk = false;
        if (ac && ac.decodeAudioData) {
          // 16-sample mono 16-bit PCM WAV at 8000 Hz
          const n = 16;
          const ab = new ArrayBuffer(44 + n * 2);
          const dv = new DataView(ab);
          const ws = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
          ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE');
          ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
          dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 16000, true);
          dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
          ws(36, 'data'); dv.setUint32(40, n * 2, true);
          try {
            const wbuf = await new Promise((resolve, reject) => {
              try {
                const pr = ac.decodeAudioData(ab, resolve, reject);
                if (pr && pr.then) pr.then(resolve, reject);
              } catch (err) { reject(err); }
            });
            wavDecodeOk = !!(wbuf && wbuf.length > 0);
          } catch (_) {
            wavDecodeOk = false;
          }
        }

        // Suspend / resume safety
        let suspSafe = false;
        let suspFlag = false;
        let resFlag = false;
        try {
          A.suspend();
          suspFlag = A.isSuspended ? A.isSuspended() : true;
          A.resume();
          resFlag = A.isSuspended ? !A.isSuspended() : true;
          if (ac && ac.state !== 'running' && ac.resume) {
            try { await ac.resume(); } catch (_) {}
          }
          suspSafe = suspFlag && resFlag;
        } catch (err) {
          suspSafe = false;
        }

        return {
          pwAudioMuted: !!window.__pwAudioMuted,
          pwZeroHardwareAudio: !!window.__pwZeroHardwareAudio,
          unlockedState,
          aacDecode,
          wavDecodeOk,
          suspSafe,
          afterState: ac ? ac.state : 'none',
        };
      });

      assert.strictEqual(process.env.PW_AUDIO === '1' || (postInfo.pwAudioMuted && postInfo.pwZeroHardwareAudio), true, 'Expected zero-CoreAudio silent test audio active by default');
      assert.strictEqual(postInfo.unlockedState, 'running', 'Expected AudioContext running after real tap, got ' + postInfo.unlockedState);
      assert.strictEqual(postInfo.wavDecodeOk, true, 'Expected decodeAudioData to decode PCM WAV cleanly on WebKit');
      if (postInfo.aacDecode.tested && !postInfo.aacDecode.ok) {
        if (!postInfo.aacDecode.error) {
          assert.fail('Expected embedded AAC/M4A voice clip to decode cleanly');
        }
      }
      assert.strictEqual(postInfo.suspSafe, true, 'Expected AUDIO.suspend() / AUDIO.resume() to work safely');

      return { preState, pwAudioMuted: postInfo.pwAudioMuted, pwZeroHardwareAudio: postInfo.pwZeroHardwareAudio, unlockedState: postInfo.unlockedState, aacDecode: postInfo.aacDecode, wavDecodeOk: postInfo.wavDecodeOk, suspSafe: postInfo.suspSafe };
    });

    // 5. Storage QuotaExceededError recovery
    await check('5. Storage QuotaExceededError recovery', async () => {
      const res = await page.evaluate(() => {
        const G = window.__game.GAME;
        const origSetItem = Storage.prototype.setItem;
        let threw = false;
        let storageOKDuringError = null;
        let storageOKAfterRestore = null;

        try {
          Storage.prototype.setItem = function () {
            const err = new Error('QuotaExceededError');
            err.name = 'QuotaExceededError';
            throw err;
          };
          try {
            G.save(true);
          } catch (_) {
            threw = true;
          }
          storageOKDuringError = G.storageOK;
        } finally {
          Storage.prototype.setItem = origSetItem;
        }

        G.save(true);
        storageOKAfterRestore = G.storageOK;
        return { threw, storageOKDuringError, storageOKAfterRestore };
      });

      assert.strictEqual(res.threw, false, 'GAME.save(true) must not throw on QuotaExceededError');
      assert.strictEqual(res.storageOKDuringError, false, 'Expected GAME.storageOK === false during QuotaExceededError');
      assert.strictEqual(res.storageOKAfterRestore, true, 'Expected GAME.storageOK === true after restoring setItem');
      return res;
    });

    // 6. All 12 solo mini-games + 4 duels WebKit smoke
    await check('6. All 12 solo mini-games + 4 duels WebKit smoke', async () => {
      const allIds = SOLO_GAMES.concat(DUEL_GAMES);
      const report = [];

      for (const gid of allIds) {
        const r = await page.evaluate((id) => {
          const g = window.__game;
          const cv = document.getElementById('cv');
          const ctx = cv.getContext('2d');
          g.GAME.S.st.energy = 100;
          if (g.GAME.S.duelCd) g.GAME.S.duelCd = {};
          if (g.GAME.S.duelNext) g.GAME.S.duelNext = {};
          g.MINI.start(id, 1);
          const started = g.APP.scene === 'game';
          for (let i = 0; i < 20; i++) {
            g.MINI.update(0.03);
          }
          g.MINI.render(ctx);
          return { id, started, over: !!(g.MINI.st && g.MINI.st.over) };
        }, gid);

        assert.strictEqual(r.started, true, 'Game did not start: ' + gid);
        report.push(r.id);

        if (SAVE_SHOTS && gid === 'zuma') {
          fs.mkdirSync(SCRATCH_DIR, { recursive: true });
          await page.waitForTimeout(100);
          await page.screenshot({ path: path.join(SCRATCH_DIR, 'qa_webkit_zuma.png') });
        }

        await page.evaluate(() => { window.__game.MINI.home(); });
      }

      return { count: report.length, games: report.join(',') };
    });

    // Final error check
    await check('7. Zero pageerror and console.error events', async () => {
      assert.strictEqual(errors.length, 0, 'Unexpected runtime errors:\n' + errors.join('\n'));
      return { errors: 0 };
    });

    await context.close();
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
