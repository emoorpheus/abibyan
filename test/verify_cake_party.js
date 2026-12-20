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
  console.log('=== CAKE PARTY & PAW-HOLD VERIFICATION ===');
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
      const txt = msg.text();
      if (!/favicon|fonts\.googleapis|ERR_FAILED/.test(txt)) errors.push('console: ' + txt);
    }
  });

  await page.goto(url + 'test.html#fresh', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.HOME && window.__game.FRIENDS && typeof FART !== 'undefined', null, { timeout: 25000 });
  await page.evaluate(() => {
    const { HOME, UI } = window.__game;
    while (UI && UI.hasModal && UI.hasModal()) UI.closeModal();
    if (HOME.room !== 'zal') HOME.goTo('zal', true);
  });
  await page.waitForTimeout(350);

  await check('1. All 4 friends expose grip anchor inside sprite bounds', async () => {
    const res = await page.evaluate(() => {
      const out = {};
      for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
        const sp = FART.sprite(id, { pose: 'eat', hold: 1, f: 0 });
        out[id] = { w: sp.w, h: sp.h, ox: sp.ox, oy: sp.oy, grip: sp.grip };
      }
      return out;
    });
    for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
      const e = res[id];
      assert.ok(Array.isArray(e.grip) && e.grip.length === 2, `${id} missing grip`);
      assert.ok(e.grip[0] >= 0 && e.grip[0] <= e.w, `${id} grip.x out of bounds: ${e.grip[0]} / ${e.w}`);
      assert.ok(e.grip[1] >= 0 && e.grip[1] <= e.h, `${id} grip.y out of bounds: ${e.grip[1]} / ${e.h}`);
    }
    return res;
  });

  await check('2. Regular cake party walks all 5 participants right up to the cake edge', async () => {
    await page.evaluate(() => {
      window.__game.FRIENDS._reset();
      window.__game.FRIENDS._forceCakeHeist(false);
      window.__game.FRIENDS._party({ kind: 'cake' });
    });

    const grabs = {};
    const prevPlate = { pusya: false, monty: false, zhuk: false, mosq: false, abibyan: false };
    let shotFriend = false, shotAb = false, shotAbEat = false;
    let abEatBox = null;
    const t0 = Date.now();
    let maxBites = 0;

    while (Date.now() - t0 < 45000) {
      const snap = await page.evaluate(() => {
        const F = window.__game.FRIENDS._F;
        const abCk = window.__game.FRIENDS.abCakeState();
        const ck = window.__game.FRIENDS._cake();
        const info = window.__game.FRIENDS.info();
        const fr = {};
        for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
          fr[id] = { x: Math.round(F[id].x), y: Math.round(F[id].y), plate: !!F[id].plate, plateEat: !!F[id].plateEat, moving: !!F[id].path };
        }
        return {
          partyOn: window.__game.FRIENDS.partyOn(),
          act: info.party ? info.party.act : null,
          bites: info.party ? info.party.bites : 0,
          cake: ck ? { x: ck.x, y: ck.y, stolen: !!ck.stolen } : null,
          ab: { x: Math.round(window.__game.HOME.mk.x), y: Math.round(window.__game.HOME.mk.y), plate: window.__game.FRIENDS._abPlate(), ph: abCk ? abCk.ph : null },
          fr,
        };
      });

      if (snap.bites > maxBites) maxBites = snap.bites;

      for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
        const f = snap.fr[id];
        if (f.plate && !prevPlate[id] && !grabs[id]) {
          grabs[id] = { x: f.x, y: f.y, dx: Math.abs(f.x - 90), bites: snap.bites };
          if (SAVE_SHOTS && !shotFriend && id !== 'mosq') {
            shotFriend = true;
            await page.screenshot({ path: path.join(QA_DIR, 'cake_walk_friend.png') });
          }
        }
        prevPlate[id] = f.plate;
      }

      if (snap.ab.plate && !prevPlate.abibyan && !grabs.abibyan) {
        grabs.abibyan = { x: snap.ab.x, y: snap.ab.y, dx: Math.abs(snap.ab.x - 90), bites: snap.bites };
        if (SAVE_SHOTS && !shotAb) {
          shotAb = true;
          await page.screenshot({ path: path.join(QA_DIR, 'cake_walk_abibyan.png') });
        }
      }
      if (SAVE_SHOTS && !shotAbEat && snap.ab.ph === 'eat') {
        shotAbEat = true;
        abEatBox = await page.evaluate(() => {
          const ty = window.__game.HOME.topY();
          const cy = window.__game.HOME.camY || 0;
          const cv = document.getElementById('cv');
          const rect = cv ? cv.getBoundingClientRect() : { left: 0, top: 0, width: 402, height: 874 };
          return {
            x: Math.round(window.__game.HOME.mk.x),
            y: Math.round(window.__game.HOME.mk.y + ty - cy),
            scaleX: rect.width / 180,
            scaleY: rect.height / ((cv && cv.height) || 391),
            left: rect.left,
            top: rect.top,
          };
        });
        await page.screenshot({ path: path.join(QA_DIR, 'cake_eat_abibyan.png') });
        fs.writeFileSync(path.join(QA_DIR, 'ab_eat_box.json'), JSON.stringify(abEatBox, null, 2));
      }
      prevPlate.abibyan = snap.ab.plate;

      // Tap through dialogue quickly during non-cake phases
      if (snap.partyOn && (!snap.cake || snap.act !== 'cake')) {
        await page.evaluate(() => { if (window.__game.FRIENDS.sceneActive()) window.__game.FRIENDS.tapScene(); });
      }
      if (!snap.partyOn && maxBites >= 5) break;
      await page.waitForTimeout(45);
    }

    assert.strictEqual(maxBites, 5, `Expected 5 bites, got ${maxBites}, grabs=${JSON.stringify(grabs)}`);
    for (const id of ['pusya', 'monty', 'zhuk']) {
      assert.ok(grabs[id], `Missing grab record for ${id}`);
      assert.ok(grabs[id].y >= 298, `${id} grab y too far: ${grabs[id].y}`);
      assert.ok(grabs[id].dx <= 40, `${id} grab dx too far: ${grabs[id].dx}`);
    }
    assert.ok(grabs.mosq, 'Missing grab record for mosq');
    assert.ok(grabs.mosq.y >= 292, `mosq grab y too far: ${grabs.mosq.y}`);
    assert.ok(grabs.mosq.dx <= 30, `mosq grab dx too far: ${grabs.mosq.dx}`);
    assert.ok(grabs.abibyan, 'Missing grab record for abibyan');
    assert.ok(grabs.abibyan.y >= 296, `abibyan grab y too far: ${grabs.abibyan.y}`);
    assert.ok(grabs.abibyan.dx <= 12, `abibyan grab dx too far: ${grabs.abibyan.dx}`);

    const stuck = await page.evaluate(() => {
      const F = window.__game.FRIENDS._F;
      return {
        abPlate: window.__game.FRIENDS._abPlate(),
        abCake: window.__game.FRIENDS.abCakeState(),
        plates: ['pusya', 'monty', 'zhuk', 'mosq'].filter((id) => F[id].plate || F[id].plateEat),
      };
    });
    assert.strictEqual(stuck.abPlate, false, 'Abibyan plate stuck');
    assert.strictEqual(stuck.abCake, null, 'Abibyan abCake stuck');
    assert.strictEqual(stuck.plates.length, 0, 'Friend plates stuck: ' + JSON.stringify(stuck.plates));
    return { maxBites, grabs };
  });

  if (SAVE_SHOTS) {
    await check('3. Capture all 5 participants holding/eating slices in zal', async () => {
      await page.evaluate(() => {
        window.__game.FRIENDS._reset();
        window.__game.FRIENDS._forceCakeHeist(false);
        window.__game.FRIENDS._party({ kind: 'cake' });
      });
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        const F = window.__game.FRIENDS._F;
        const pos = {
          pusya: [34, 286, 286],
          monty: [146, 286, 286],
          zhuk: [60, 304, 304],
          mosq: [108, 198, 260],
        };
        for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
          const f = F[id];
          const p = pos[id];
          f.path = null; f.mode = 'party'; f.room = 'zal';
          f.x = p[0]; f.y = p[1]; f.gy = p[2]; f.jy = 0; f.bob = 0; f.onFur = false;
          f.sx = 1; f.sy = 1; f.rot = 0;
          f.plate = true; f.plateEat = true; f.pose = 'eat'; f.poseUntil = window.__game.FRIENDS.t + 10;
          f.talkUntil = 0; f.nap = false;
        }
        window.__game.HOME.mk.x = 90;
        window.__game.HOME.mk.y = 282;
        window.__game.HOME.mk.sx = 1;
        window.__game.HOME.mk.sy = 1;
        window.__game.HOME.mk.rot = 0;
        window.__game.HOME.mk.jy = 0;
        window.__game.HOME.mk.walkY = 0;
        // Inject abCake eat state onto the live party object by triggering a tiny helper or direct check
        const ck = window.__game.FRIENDS._cake();
        if (ck) ck.stolen = false;
      });
      // For the clean 5-character zoom screenshot, capture friend positions first (plus Abibyan via actual bite pose)
      const boxes = await page.evaluate(() => {
        const ty = window.__game.HOME.topY();
        const cy = window.__game.HOME.camY || 0;
        const cv = document.getElementById('cv');
        const rect = cv ? cv.getBoundingClientRect() : { left: 0, top: 0, width: 402, height: 874 };
        const scaleX = rect.width / 180;
        const scaleY = rect.height / ((cv && cv.height) || 391);
        const F = window.__game.FRIENDS._F;
        const out = { ty, cy, scaleX, scaleY, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, chars: {} };
        for (const id of ['pusya', 'monty', 'zhuk', 'mosq']) {
          out.chars[id] = { x: Math.round(F[id].x), y: Math.round(F[id].y + ty - cy) };
        }
        out.chars.abibyan = { x: Math.round(window.__game.HOME.mk.x), y: Math.round(window.__game.HOME.mk.y + ty - cy) };
        return out;
      });
      await page.waitForTimeout(160);
      await page.screenshot({ path: path.join(QA_DIR, 'cake_all_holding.png') });
      fs.writeFileSync(path.join(QA_DIR, 'boxes.json'), JSON.stringify(boxes, null, 2));
      return boxes.chars;
    });
  }

  await check('4. Growth party completes all 5 slices cleanly', async () => {
    await page.evaluate(() => {
      window.__game.FRIENDS._reset();
      window.__game.FRIENDS._forceCakeHeist(false);
      window.__game.FRIENDS.growParty(2);
    });
    const t0 = Date.now();
    let maxBites = 0;
    while (Date.now() - t0 < 50000) {
      const st = await page.evaluate(() => {
        const info = window.__game.FRIENDS.info();
        return {
          on: window.__game.FRIENDS.partyOn(),
          act: info.party ? info.party.act : null,
          bites: info.party ? info.party.bites : 0,
        };
      });
      if (st.bites > maxBites) maxBites = st.bites;
      if (!st.on && maxBites >= 5) break;
      if (st.on && st.act !== 'cake') {
        await page.evaluate(() => { if (window.__game.FRIENDS.sceneActive()) window.__game.FRIENDS.tapScene(); });
      }
      await page.waitForTimeout(90);
    }
    const left = await page.evaluate(() => {
      const F = window.__game.FRIENDS._F;
      return {
        on: window.__game.FRIENDS.partyOn(),
        abPlate: window.__game.FRIENDS._abPlate(),
        abCake: window.__game.FRIENDS.abCakeState(),
        plates: ['pusya', 'monty', 'zhuk', 'mosq'].filter((id) => F[id].plate || F[id].plateEat),
      };
    });
    assert.strictEqual(maxBites, 5, `growParty expected 5 bites, got ${maxBites}`);
    assert.strictEqual(left.abPlate, false, 'growParty abPlate stuck');
    assert.strictEqual(left.abCake, null, 'growParty abCake stuck');
    assert.strictEqual(left.plates.length, 0, 'growParty plates stuck: ' + JSON.stringify(left.plates));
    return { maxBites, left };
  });

  await check('5. Zero console/page errors', async () => {
    assert.strictEqual(errors.length, 0, errors.join(' | '));
    return { errors: 0 };
  });

  await browser.close();
  srv.close();
  console.log(`\nCake Party Summary: ${passed}/${passed + failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
