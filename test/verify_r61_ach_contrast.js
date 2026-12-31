'use strict';
const pw = require('./lib/pw');
const path = require('path');
const assert = require('assert');

const SAVE_SHOTS = process.env.SAVE_SHOTS === '1';

// Relative luminance & WCAG contrast calculation
function rgbToLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function parseRgb(str) {
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return [0, 0, 0];
  return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

function getContrast(rgb1, rgb2) {
  const l1 = rgbToLuminance(...rgb1);
  const l2 = rgbToLuminance(...rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

(async () => {
  console.log('=== STARTING ROUND 61+62 VERIFICATION: ACHIEVEMENT CONTRAST & TIER RULES ===');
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

    // Setup game with both active and completed achievements across all tiers
    await page.evaluate(() => {
      DASHA.abort();
      APP.afterIntro();
      while (UI.hasModal()) UI.closeModal();
      GAME.S.phone = true;
      GAME.S.tut = 99;
      GAME.S.ach = {
        first_meal: true,  // bronze done
        skuf: true,        // silver done
        champ: true,       // gold done
      };
      UI.openAch();
    });
    await page.waitForTimeout(300);

    const artifactDir = SAVE_SHOTS ? pw.shotsDir() : null;
    if (SAVE_SHOTS) {
      await page.screenshot({ path: path.join(artifactDir, 'r61_achievements_contrast_top.png') });
    }

    console.log('\n--- TEST 1: Inspecting Achievement Card & Text Contrast ---');
    const items = await page.evaluate(() => {
      const list = Array.from(document.querySelectorAll('#sh-body .li'));
      return list.map((el) => {
        const t1 = el.querySelector('.t1');
        const t2 = el.querySelector('.t2');
        const badge = el.querySelector('.ach-tier');
        const cardStyle = window.getComputedStyle(el);
        const t1Style = t1 ? window.getComputedStyle(t1) : null;
        const t2Style = t2 ? window.getComputedStyle(t2) : null;
        const badgeStyle = badge ? window.getComputedStyle(badge) : null;

        return {
          title: t1 ? t1.childNodes[0].textContent.trim() : '',
          tierBadgeText: badge ? badge.textContent.trim() : '',
          isDone: el.classList.contains('done'),
          isGold: el.classList.contains('tier-gold'),
          isSilver: el.classList.contains('tier-silver'),
          isBronze: el.classList.contains('tier-bronze'),
          cardBg: cardStyle.backgroundColor,
          cardBorderLeft: cardStyle.borderLeftColor,
          cardBorderLeftWidth: cardStyle.borderLeftWidth,
          t1Color: t1Style ? t1Style.color : '',
          t2Color: t2Style ? t2Style.color : '',
          badgeBg: badgeStyle ? badgeStyle.backgroundColor : '',
          badgeColor: badgeStyle ? badgeStyle.color : ''
        };
      });
    });

    console.log(`Inspected ${items.length} achievement cards`);
    assert(items.length >= 30, `Expected at least 30 achievements, got ${items.length}`);

    let testedDone = 0;
    let testedActive = 0;

    for (const it of items) {
      const cardBgRgb = parseRgb(it.cardBg);
      const t1Rgb = parseRgb(it.t1Color);
      const t2Rgb = parseRgb(it.t2Color);

      const contrastT1 = getContrast(cardBgRgb, t1Rgb);
      const contrastT2 = getContrast(cardBgRgb, t2Rgb);

      assert(contrastT1 >= 5.0, `Title "${it.title}" has insufficient contrast (${contrastT1.toFixed(2)}:1) against card background (${it.cardBg} vs ${it.t1Color})`);
      assert(contrastT2 >= 4.0, `Description for "${it.title}" has insufficient contrast (${contrastT2.toFixed(2)}:1) against card background (${it.cardBg} vs ${it.t2Color})`);

      if (it.badgeBg && it.badgeColor) {
        const bBg = parseRgb(it.badgeBg);
        const bColor = parseRgb(it.badgeColor);
        const badgeContrast = getContrast(bBg, bColor);
        assert(badgeContrast >= 4.5, `Tier badge "${it.tierBadgeText}" has insufficient contrast (${badgeContrast.toFixed(2)}:1)`);
      }

      assert(parseFloat(it.cardBorderLeftWidth) >= 3, `Card "${it.title}" must have >= 3px left border stripe, got ${it.cardBorderLeftWidth}`);

      if (it.isDone) testedDone++;
      else testedActive++;
    }

    console.log(`Verified ${testedDone} completed achievements and ${testedActive} active achievements.`);

    // TEST 2 (absorbed from r62): Single-stage achievements must be gold; chained must be bronze/silver/gold
    console.log('\n--- TEST 2: DATA.ACH Tier Rules & UI Tier Badges (absorbed from r62) ---');
    const achDefs = await page.evaluate(() => {
      const chained = [];
      const singleStage = [];
      DATA.ACH.forEach((a) => {
        if (a.chain) chained.push({ id: a.id, name: a.name, chain: a.chain, tier: a.tier });
        else singleStage.push({ id: a.id, name: a.name, tier: a.tier });
      });
      return { chained, singleStage };
    });

    for (const a of achDefs.singleStage) {
      assert.strictEqual(a.tier, 'gold', `Single-stage achievement "${a.name}" (${a.id}) must have tier 'gold', got '${a.tier}'`);
    }
    for (const a of achDefs.chained) {
      assert(['bronze', 'silver', 'gold'].includes(a.tier), `Chained achievement "${a.name}" has invalid tier '${a.tier}'`);
    }

    const gourmetCard = items.find((x) => x.title === 'Гурман');
    const skufCard = items.find((x) => x.title === 'Настоящий скуф');
    const sleepyCard = items.find((x) => x.title === 'Соня');
    const explorerCard = items.find((x) => x.title === 'Всё потрогал');
    const lvlCard = items.find((x) => x.title === 'Бронзовый примат');

    assert(gourmetCard && gourmetCard.tierBadgeText === 'Золото' && gourmetCard.isGold, 'Гурман must be Золото');
    assert(skufCard && skufCard.tierBadgeText === 'Золото' && skufCard.isGold, 'Настоящий скуф must be Золото');
    assert(sleepyCard && sleepyCard.tierBadgeText === 'Золото' && sleepyCard.isGold, 'Соня must be Золото');
    assert(explorerCard && explorerCard.tierBadgeText === 'Золото' && explorerCard.isGold, 'Всё потрогал must be Золото');
    assert(lvlCard && lvlCard.tierBadgeText === 'Бронза' && lvlCard.isBronze, 'Бронзовый примат must be Бронза');
    console.log(`✓ ${achDefs.singleStage.length} single-stage (gold) & ${achDefs.chained.length} chained achievements verified!`);

    // TEST 3: Console Error Audit
    console.log('\n--- TEST 3: Console Error Audit ---');
    console.log('Console errors recorded:', consoleErrors);
    assert.strictEqual(consoleErrors.length, 0, `Expected 0 console errors, got ${consoleErrors.length}: ${JSON.stringify(consoleErrors)}`);

    console.log('\n=== ALL ROUND 61+62 ACHIEVEMENT TESTS PASSED SUCCESSFULLY! ===');
  } finally {
    await browser.close();
    srv.close();
  }
})();
