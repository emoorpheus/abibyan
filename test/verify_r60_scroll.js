'use strict';
const pw = require('./lib/pw');
const path = require('path');
const assert = require('assert');

const SAVE_SHOTS = process.env.SAVE_SHOTS === '1';

(async () => {
  console.log('=== STARTING ROUND 60 VERIFICATION: MENU & MODAL SCROLLING & MINI-GAME LOUPE DEFENSE ===');
  const { srv, url } = await pw.startServer();
  const browser = await pw.launch();

  try {
    const context = await pw.newMobileContext(browser);
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('voice1.txt') && !txt.includes('voice2.txt') && !txt.includes('CORS') && !txt.includes('ERR_FAILED')) {
          consoleErrors.push(txt);
        }
      }
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game && window.__game.APP && window.__game.UI);
    await page.waitForTimeout(300);

    // Setup game state: abort intro, clear gifts, unlock features
    await page.evaluate(() => {
      DASHA.abort();
      APP.afterIntro();
      if (DASHA.giftOn()) DASHA.openGift();
      GAME.S.phone = true;
      GAME.S.tut = 99;
      GAME.S.st.energy = 100;
    });
    await page.waitForTimeout(300);

    const artifactDir = SAVE_SHOTS ? pw.shotsDir() : null;

    // Helper function to test touchmove defaultPrevented and element scrolling
    async function testSheetScroll(sheetName, openFn) {
      console.log(`\n--- Testing Sheet: ${sheetName} ---`);
      await page.evaluate(openFn);
      await page.waitForTimeout(300);

      const info = await page.evaluate(() => {
        const sh = document.getElementById('sheet');
        const b = document.getElementById('sh-body');
        if (!sh || !b) return null;

        // Dispatch a WebKit-safe touchmove inside #sh-body to verify default is NOT prevented
        const target = b.firstElementChild || b;
        const touchMoveEv = new Event('touchmove', { bubbles: true, cancelable: true });
        target.dispatchEvent(touchMoveEv);

        const beforeScrollTop = b.scrollTop;
        b.scrollTop = 120;
        const afterScrollTop = b.scrollTop;

        return {
          isOpen: sh.classList.contains('open'),
          scrollHeight: b.scrollHeight,
          clientHeight: b.clientHeight,
          canScroll: b.scrollHeight > b.clientHeight,
          defaultPrevented: touchMoveEv.defaultPrevented,
          beforeScrollTop,
          afterScrollTop,
          touchAction: window.getComputedStyle(b).touchAction
        };
      });

      console.log(`Result for ${sheetName}:`, info);
      assert(info, `Sheet ${sheetName} elements not found`);
      assert(info.isOpen, `Sheet ${sheetName} is not open`);
      assert(info.canScroll, `Sheet ${sheetName} body should have scrollHeight > clientHeight (scrollHeight=${info.scrollHeight}, clientHeight=${info.clientHeight})`);
      assert(!info.defaultPrevented, `Touchmove inside sheet ${sheetName} MUST NOT be default-prevented!`);
      assert(info.afterScrollTop > 0, `Sheet ${sheetName} must be able to scroll down (scrollTop=${info.afterScrollTop})`);
      assert(info.touchAction.includes('pan-y'), `Sheet ${sheetName} body must have touch-action: pan-y (got ${info.touchAction})`);
    }

    // TEST 1: Growth Sheet - Daily Tasks tab
    await testSheetScroll('Growth / Daily Tasks', () => UI.openGrow('daily'));
    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_growth_daily_scrolled.png') });

    // TEST 2: Growth Sheet - Stages tab
    await testSheetScroll('Growth / Stages', () => UI.openGrow('stages'));
    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_growth_stages_scrolled.png') });

    // TEST 3: Achievements Sheet
    await testSheetScroll('Achievements', () => UI.openAch());
    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_achievements_scrolled.png') });

    // TEST 4: Shop Sheet (food tab)
    await testSheetScroll('Shop / Food', () => UI.openShop('food'));
    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_shop_scrolled.png') });

    // TEST 5: Wardrobe Sheet (clothes)
    await testSheetScroll('Wardrobe / Clothes', () => UI.openWardrobe('top'));
    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_wardrobe_scrolled.png') });

    // Close sheet
    await page.evaluate(() => UI.closeSheet());
    await page.waitForTimeout(200);

    // TEST 6: Modals (Settings & Profile)
    console.log('\n--- Testing Modals: Settings & Profile ---');
    await page.evaluate(() => UI.openSettings());
    await page.waitForTimeout(300);

    const modalInfo = await page.evaluate(() => {
      const mbox = document.querySelector('.mbox');
      if (!mbox) return null;

      const target = mbox.firstElementChild || mbox;
      const ev = new Event('touchmove', { bubbles: true, cancelable: true });
      target.dispatchEvent(ev);

      return {
        hasModal: UI.hasModal(),
        defaultPrevented: ev.defaultPrevented,
        touchAction: window.getComputedStyle(mbox).touchAction
      };
    });
    console.log('Settings Modal Result:', modalInfo);
    assert(modalInfo.hasModal, 'Modal should be registered in UI.hasModal()');
    assert(!modalInfo.defaultPrevented, 'Touchmove in Settings modal MUST NOT be default-prevented');
    assert(modalInfo.touchAction.includes('pan-y'), 'Modal must have touch-action: pan-y');

    if (SAVE_SHOTS) await page.screenshot({ path: path.join(artifactDir, 'r60_test_settings_modal.png') });
    await page.evaluate(() => UI.closeModal());
    await page.waitForTimeout(200);

    // TEST 7: Mini-Game Banana Shower loupe defense
    console.log('\n--- Testing Mini-Game Loupe Defense ---');
    await page.evaluate(() => MINI.start('catch'));
    await page.waitForTimeout(300);

    const gameTouchInfo = await page.evaluate(() => {
      const cv = document.getElementById('cv');
      const pauseBtn = document.getElementById('g-pause');

      // 1. Touchmove on canvas in game: MUST be defaultPrevented
      const evCv = new Event('touchmove', { bubbles: true, cancelable: true });
      cv.dispatchEvent(evCv);

      // 2. Touchmove on pause button in game: MUST NOT be defaultPrevented
      const evPause = new Event('touchmove', { bubbles: true, cancelable: true });
      pauseBtn.dispatchEvent(evPause);

      return {
        cvDefaultPrevented: evCv.defaultPrevented,
        pauseDefaultPrevented: evPause.defaultPrevented
      };
    });

    console.log('Game Touch Result:', gameTouchInfo);
    assert(gameTouchInfo.cvDefaultPrevented, 'Touchmove on canvas during game MUST be default-prevented (prevents loupe & gestures)');
    assert(!gameTouchInfo.pauseDefaultPrevented, 'Touchmove on pause button MUST NOT be default-prevented');

    // Close game
    await page.evaluate(() => MINI.home());
    await page.waitForTimeout(200);

    // TEST 8: Console errors audit
    console.log('\n--- Console Errors Audit ---');
    console.log('Console errors recorded:', consoleErrors);
    assert.strictEqual(consoleErrors.length, 0, `Expected 0 console errors, got ${consoleErrors.length}: ${JSON.stringify(consoleErrors)}`);

    console.log('\n=== ALL ROUND 60 VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
  } finally {
    await browser.close();
    srv.close();
  }
})();
