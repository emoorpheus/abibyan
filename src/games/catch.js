'use strict';
MINI.register('catch', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, flt, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, drawGlow, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 1) Банановый ливень — catch falling bananas
  // =====================================================================
  function bgCatch(ch = RH, gy = ch - 28) { return once('bgCatch_' + ch + '_' + gy, () => tile(RW, ch, (P, x) => {
    const dy = gy - 292, sunY = ch > RH ? 78 : 56;
    ROOMS.vgrad(P, 0, 0, RW, gy - 4, ['#54aee8', '#7ac4f2', '#a8dcf8', '#daf2fc']);
    x.globalAlpha = 0.45; P.circ(144, sunY, 20, '#fff8d4'); x.globalAlpha = 1; P.circ(144, sunY, 12, '#ffe066'); P.circ(141, sunY - 3, 5, '#fff8c4');
    ROOMS.cloud(P, 36, 60, 0.9); ROOMS.cloud(P, 100, 96, 0.7); ROOMS.cloud(P, 160, 128, 0.6);
    for (let i = 0; i < RW; i++) { const h = Math.round(196 + dy + Math.sin(i / 21) * 9 + Math.sin(i / 7.3) * 3); P.vl(i, h, gy - h, '#8ec994'); P.p(i, h, '#bce8b0'); P.p(i, h + 1, '#a4da9e'); }
    for (let i = 0; i < RW; i++) { const h = Math.round(226 + dy + Math.sin(i / 29 + 2) * 7 + Math.sin(i / 11) * 2); P.vl(i, h, gy - h, '#5cb454'); P.p(i, h, '#94df78'); P.p(i, h + 1, '#78cc64'); }
    for (let k = 0; k < 10; k++) { const bx = k * 20 + 6, br = 9 + (k % 3) * 3, by = gy - 4; P.ell(bx, by, br, 6 + (k % 2) * 2, '#3d8f38'); P.ell(bx - 2, by - 2, br - 3, 4, '#58b448'); P.ell(bx - 3, by - 4, Math.max(2, br - 6), 2, '#86dc68'); }
    const tr = ROOMS.fur('tree', ROOMS.FUR.tree); x.drawImage(tr, -38, 104 + dy); x.save(); x.translate(RW, 0); x.scale(-1, 1); x.drawImage(tr, -40, 118 + dy); x.restore();
    P.r(0, gy - 4, RW, 12, '#4ea03c'); P.hl(0, gy - 4, RW, '#82d660'); P.hl(0, gy - 3, RW, '#6ac24e');
    // Dense varied grass blades, meadow flowers & shaded grass lip
    for (let i = 0; i < RW; i += 2) {
      const gh = 2 + ((i * 7 + (i >> 2)) % 4);
      P.vl(i, gy - 4 - gh, gh, i % 4 === 0 ? '#96e472' : i % 6 === 0 ? '#68bc48' : '#76cc58');
      if (i % 10 === 4) P.p(i + 1, gy - 5, '#3b7e2e');
      if (i % 22 === 8) { P.p(i, gy - 6, '#ffffff'); P.p(i, gy - 5, '#ffe868'); }
      else if (i % 26 === 14) { P.p(i, gy - 5, '#ff8aa8'); P.p(i + 1, gy - 5, '#ffd0e0'); }
    }
    const soilY = gy + 6, soilH = ch - soilY;
    P.r(0, soilY, RW, soilH, '#7d5034'); P.hl(0, soilY, RW, '#56341e'); P.hl(0, soilY + 1, RW, '#946444');
    // Hanging tree roots & grass overhangs along soil lip
    for (let i = 4; i < RW; i += 9) { const d = 2 + (i % 3); P.vl(i, soilY, d, '#3e8432'); if (i < 34 || i > RW - 36) P.vl(i + 2, soilY + 1, d + 2, '#4a2b18'); }
    if (soilH > 26) { const midY = soilY + Math.round(soilH * 0.42); P.r(0, midY, RW, ch - midY, '#663f28'); P.hl(0, midY, RW, '#583520'); P.hl(0, midY + 1, RW, '#784c32'); }
    if (soilH > 58) { const botY = soilY + Math.round(soilH * 0.74); P.r(0, botY, RW, ch - botY, '#52301d'); P.hl(0, botY, RW, '#462818'); }
    for (let k = 0; k < Math.max(36, Math.round(soilH * 1.5)); k++) {
      const px = Math.floor(PX.hash(k, 1, 4) * RW), py = soilY + 4 + Math.floor(PX.hash(k, 2, 4) * Math.max(12, soilH - 6));
      if (k % 13 === 0 && px + 3 < RW && py + 2 < ch) { // shaded pebble
        P.r(px, py, 3, 2, '#9a8a78'); P.p(px, py, '#b8a894'); P.r(px, py + 2, 3, 1, '#482a18');
      } else {
        P.p(px, py, k % 5 === 0 ? '#a87852' : k % 3 === 0 ? '#402414' : k % 2 ? '#5e3a22' : '#906240');
      }
    }
  })); }
  // Round 13c: a jump for the banana games (solo and the duel): ↑ / W / пробел, a swipe up, or a quick tap on Абибян.
  // In the air his hands reach higher (the catch zone rises with him) — his answer to quick Пуся. After landing a short rest
  // (a press in its last 0.25 s waits and fires — not lost); in the air he steers slower. Balanced in tools/duelbal.js.
  const JMP = { T: 0.5, H: 20, CD: 0.6, AIR: 0.4 };
  function jumper(m, canJump, Y) {
    m.jt = 0; m.cd = 0; m.jq = 0;
    let downX = null, downY = null, downT = 0, downOnMk = false, maxMove = 0, swiped = false;
    const hist = [];
    const nowMs = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const J = {
      h: () => (m.jt > 0 ? JMP.H * Math.sin(Math.PI * (1 - m.jt / JMP.T)) : 0),
      press() { if (!canJump() || m.jt > 0) return; if (m.cd > 0) { m.jq = 0.25; return; } m.jt = JMP.T; m.jq = 0; snd('jump'); },
      tick(dt) { if (m.jt > 0) { m.jt -= dt; if (m.jt <= 0) { m.jt = 0; m.cd = JMP.CD; } } else if (m.cd > 0) m.cd -= dt; if (m.jq > 0) { m.jq -= dt; if (m.cd <= 0) J.press(); } },
      stop() { if (m.jt > 0) { m.jt = 0; m.cd = JMP.CD; } m.jq = 0; },
      down(x, y) {
        if (x === undefined || y === undefined) { downX = null; downY = null; hist.length = 0; return; }
        const t = nowMs();
        downX = x; downY = y; downT = t; maxMove = 0; swiped = false;
        downOnMk = Math.abs(x - m.x) <= 24 && y >= Y - 86 && y <= Y + 14;
        hist.length = 0; hist.push({ t, x, y });
      },
      move(x, y) {
        if (y === undefined || downY === null) return;
        const xx = x === undefined ? downX : x, t = nowMs();
        maxMove = Math.max(maxMove, Math.hypot(xx - downX, y - downY));
        hist.push({ t, x: xx, y });
        while (hist.length > 1 && t - hist[0].t > 160) hist.shift();
        let anchor = hist[0];
        for (let i = 1; i < hist.length; i++) if (hist[i].y > anchor.y) anchor = hist[i];
        const dyUp = anchor.y - y, dx = Math.abs(xx - anchor.x);
        if (dyUp >= 22 && dx <= dyUp * 1.2) {
          J.press();
          swiped = true;
          hist.length = 0; hist.push({ t, x: xx, y });
        }
      },
      up() {
        if (!swiped && downOnMk && maxMove <= 10 && nowMs() - downT <= 280) J.press();
        downX = null; downY = null; downOnMk = false; hist.length = 0;
      },
      key(k, d) { if (d && (k === 'ArrowUp' || k === 'KeyW' || k === 'Space')) J.press(); },
    };
    return J;
  }
  function Catch() {
    let m, items, spawnT, caught, need, stun, invT = 0, keys = {}, target = null, faceT = 0, faceE = null, K = 1, J = null, sp = mkSpring(), combo = 0, prevJy = 0;
    let swipes = [], snatchItem = null, cheepsModeIdx = 0, cheepsStats = { swats: 0, snatches: 0, drops: 0 };
    const ch0 = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const Y = ch0 > RH ? ch0 - 28 - Math.round(ch0 * 0.14) : 292;
    const g = {
      snapY: 180,
      init(L) { m = { x: 90, vx: 0, step: 0 }; items = []; swipes = []; snatchItem = null; cheepsModeIdx = 0; cheepsStats = { swats: 0, snatches: 0, drops: 0 }; spawnT = 0.8; stun = 0; invT = 0; combo = 0; prevJy = 0; sp = mkSpring(); K = GK(0.7); J = jumper(m, () => !api.over_ && stun <= 0, Y); setup(L); },
      zone: () => [Y - 76 * K, Y - 34 * K, (18 + 10 * GAME.fat()) * (0.5 + 0.5 * K)], // Round 10 #7 & Round 59: generous reach for edge-to-edge catching
      get jy() { return J ? J.h() : 0; }, get m() { return m; }, get items() { return items; },
      cheepsStats: () => Object.assign({}, cheepsStats),
      onLevel(L) { setup(L); api.heal(); },
      demo() { items.push({ type: 'banana', x: 70, y: 210, vy: 0, ph: 0 }, { type: 'coconut', x: 130, y: 190, vy: 0, ph: 0 }, { type: 'gold', x: 40, y: 230, vy: 0, ph: 0 }); },
      cheepsCooldown() { return rnd(4.2, 6.0); },
      cheepsPickMode() {
        const mode = ['swat', 'drop'][cheepsModeIdx++ % 2];
        if (mode === 'swat') {
          const hasHi = items.some((it) => (it.type === 'gold' || it.type === 'bunch') && it.y > 40 && it.y < Y - 82 && !it.snatch);
          if (hasHi) return 'snatch';
        }
        return mode;
      },
      cheepsAnchor() {
        if (snatchItem && items.indexOf(snatchItem) >= 0) {
          return { x: Math.round(snatchItem.x), y: Math.round(snatchItem.y) };
        }
        const tg = items.find((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 44 && it.y < Y - 75);
        return tg ? { x: Math.round(tg.x), y: Math.round(tg.y) } : { x: 90, y: 112 };
      },
      cheepsApply(ev) {
        const mode = (ev && ev.opts && ev.opts.mode) || (ev && ev.mode) || 'swat';
        const side = (ev && ev.side) || 1;
        // Mode 1: Snatch golden/bunch banana mid-air unless player intercepts
        if (mode === 'snatch' || mode === 'swat') {
          const hi = items.find((it) => (it.type === 'gold' || it.type === 'bunch') && it.y > 40 && it.y < Y - 82 && !it.snatch);
          if (hi && (mode === 'snatch' || Math.random() < 0.65)) {
            hi.snatch = { t: 0, dur: 1.45, holdY: clamp(hi.y, 88, Y - 96), side };
            hi.vy = -22; hi.vx = 0;
            snatchItem = hi;
            cheepsStats.snatches++;
            api.ring(hi.x, hi.y, 4, 16, '#d8ff72', 0.34);
            snd('cheeps_scream');
            flt(hi.x, hi.y - 12, 'Моё!');
            return { pawTarget: { x: Math.round(hi.x), y: Math.round(hi.y) }, handledHazards: true };
          }
        }
        // Mode 2: Swat up to 2 falling bananas sharply sideways across lanes
        if (mode === 'swat') {
          const cands = items.filter((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 36 && it.y < Y - 76 && !it.swatted && !it.snatch).slice(0, 2);
          if (cands.length) {
            for (const tg of cands) {
              const pushDir = tg.x < 48 ? 1 : tg.x > 132 ? -1 : (tg.x < m.x ? -1 : 1);
              tg.vx = pushDir * rnd(135, 175);
              tg.vy = Math.max(52, tg.vy * 0.9);
              tg.swatted = 1;
              swipes.push({ x: tg.x, y: tg.y, dir: pushDir, t: 0.36, dur: 0.36 });
              api.stars(tg.x, tg.y, '#d8ff72', 5);
            }
            cheepsStats.swats++;
            snd('whoosh');
            return { pawTarget: { x: Math.round(cands[0].x), y: Math.round(cands[0].y) }, handledHazards: true };
          }
        }
        // Mode 3: Drop 1-2 distinct glowing green booger / rotten-peel hazards (always leave safe corridor >= 44px)
        if (!M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.addHazard) {
          const cnt = api.level >= 8 ? 2 : 1;
          const sx0 = clamp(side < 0 ? 52 : 128, 22, 158);
          const bads = items.filter((it) => (it.type === 'coconut' || it.type === 'bee') && it.y < Y - 40);
          const used = [];
          for (let k = 0; k < cnt; k++) {
            const lanes = [34, 72, 108, 146].filter((lx) =>
              used.every((ux) => Math.abs(ux - lx) >= 48) &&
              bads.every((b) => Math.abs(b.x - lx) >= 34)
            );
            const tx = lanes.length ? lanes[Math.floor(Math.random() * lanes.length)] : (k === 0 ? (side < 0 ? 64 : 116) : (side < 0 ? 132 : 48));
            used.push(tx);
            CHEEPS.mg.addHazard({
              x: sx0, y: 74,
              vx: clamp((tx - sx0) * 0.55, -36, 36),
              vy: 94 + Math.min(35, api.level * 2),
              r: 6,
              kind: k === 1 ? 'rotten' : 'booger',
              life: 4.5,
            });
          }
          cheepsStats.drops++;
          snd('cheeps_splat');
          api.stars(sx0, 74, '#9eff3a', 4);
          return { pawTarget: { x: Math.round(sx0), y: 88 }, handledHazards: true };
        }
        return { pawTarget: { x: 90, y: 118 }, handledHazards: true };
      },
      update(dt) {
        const L = api.level, f = GAME.fat();
        spawnT -= dt; if (spawnT <= 0 && !api.over_) { spawn(L); spawnT = Math.max(0.32, 0.95 - L * 0.045) * rnd(0.7, 1.3); }
        const spd = 165 * (1 - 0.3 * f); let dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0); if (dir) target = null;
        const spA = spd * (m.jt > 0 ? JMP.AIR : 1);
        if (stun > 0) { stun -= dt; m.vx = 0; } else if (target !== null) { const d = target - m.x; m.vx = Math.sign(d) * Math.min(Math.abs(d) * 12, spA); } else m.vx = dir * spA;
        if (api.over_) m.vx = 0; m.x = clamp(m.x + m.vx * dt, 6, 174); if (Math.abs(m.vx) > 25) m.step += dt; if (faceT > 0) faceT -= dt; if (invT > 0) invT -= dt; J.tick(dt);
        for (let i = swipes.length - 1; i >= 0; i--) {
          swipes[i].t -= dt;
          if (swipes[i].t <= 0) swipes.splice(i, 1);
        }
        const hw = (18 + 10 * f) * (0.5 + 0.5 * K), jy = J.h();
        if (prevJy === 0 && jy > 0) { gSquish(sp, 0.84, 1.20); api.dust(m.x, Y + 1, '#c8b48c', 4); }
        else if (prevJy > 0 && jy === 0) { gSquish(sp, 1.22, 0.80); api.dust(m.x, Y + 1, '#c8b48c', 5); }
        prevJy = jy;
        const lean = stun > 0 ? Math.sin(M.gT * 36) * 0.12 : clamp(m.vx * 0.0011, -0.13, 0.13);
        gSpring(sp, 1, 1, lean, dt);
        const atLeft = m.x <= 16, atRight = m.x >= 164;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it.snatch) {
            it.snatch.t += dt;
            if (it.snatch.t < it.snatch.dur) {
              it.y = it.snatch.holdY - it.snatch.t * 16 + Math.sin(M.gT * 18) * 2;
            } else {
              it.vy = -190;
              it.y += it.vy * dt;
              if (it.y < -18) {
                if (snatchItem === it) snatchItem = null;
                items.splice(i, 1);
                continue;
              }
            }
          } else {
            it.y += it.vy * dt;
          }
          if (it.vx) {
            it.x += it.vx * dt; it.vx *= Math.exp(-3.2 * dt);
            if (Math.abs(it.vx) < 2) it.vx = 0;
            if (it.x < 10) { it.x = 10; it.vx = Math.abs(it.vx) * 0.6; }
            else if (it.x > 170) { it.x = 170; it.vx = -Math.abs(it.vx) * 0.6; }
          }
          if (it.type === 'bee') it.x = clamp(it.x0 + Math.sin(M.gT * 3 + it.ph) * 26, 8, 172);
          const isBad = it.type === 'coconut' || it.type === 'bee';
          const hitHw = isBad ? Math.max(8, (12 + 4 * f) * K) : hw;
          const snatchReach = (it.snatch && jy > 4) ? 14 : 0;
          const caught = isBad ? Math.abs(it.x - m.x) < hitHw : (Math.abs(it.x - m.x) < hw) || (atLeft && it.x <= m.x + hw) || (atRight && it.x >= m.x - hw);
          if (!api.over_ && it.y > Y - (isBad ? 70 : 76) * K - jy - snatchReach && it.y < Y - 34 * K - jy + snatchReach && caught) {
            const wasSnatch = !!it.snatch;
            if (snatchItem === it) snatchItem = null;
            items.splice(i, 1);
            if (wasSnatch) {
              api.bonus(1, it.x, it.y - 10);
              flt(it.x, it.y - 18, 'Отбил! +1');
              snd('happy');
            }
            got(it);
            continue;
          }
          if (it.y > Y + 6) { items.splice(i, 1); if (it.type === 'banana' || it.type === 'bunch') for (let k = 0; k < 4; k++) fx.spawn('crumb', it.x, Y + 2, { c: '#f4d03a', vx: rnd(-30, 30), vy: rnd(-50, -20), g: 300, life: 0.5, floor: Y + 4 }); if (it.type === 'coconut') { snd('hit'); fx.spawn('crumb', it.x, Y, { c: '#7a5236', sz: 2, vx: rnd(-20, 20), vy: -40, g: 300, life: 0.6, floor: Y + 4 }); } }
        }
        if (!M.quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (invT <= 0 && Math.abs(h.x - m.x) < 12 && h.y > Y - 70 * K - jy && h.y < Y - 30 * K - jy) {
              const kind = h.kind;
              CHEEPS.mg.hitHazard(i); invT = 0.85; stun = 0.6; combo = 0; J.stop(); gSquish(sp, 1.24, 0.78, 0.14);
              for (let k = 0; k < 6; k++) fx.spawn('crumb', m.x + rnd(-6, 6), Y - 48 * K - jy, { c: k % 2 ? '#9eff3a' : '#4a8f1c', sz: 2, vx: rnd(-32, 32), vy: rnd(-38, 10), g: 180, life: 0.5 });
              flt(m.x, Y - 56 * K, kind === 'rotten' ? 'Гнилушка!' : 'Фу! Козюля!');
              api.hurt();
              break;
            }
          }
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        const gy = (!M.quiet && ch > RH) ? Y : ch - 28;
        ctx.drawImage(bgCatch(ch, gy), 0, 0);
        for (let wx = 4; wx < RW; wx += 10) {
          const sw = Math.round(Math.sin(M.gT * 2.4 + wx * 0.17));
          P.p(wx + sw, gy - 8, wx % 20 === 4 ? '#9ee878' : '#82d660');
        }
        mgDiffuse(ctx, 144, ch > RH ? 78 : 56, 44, 34, '#fff4b8', 0.24, { core: 0.35, coreCol: '#fffce0' });
        drawSunRays(ctx, gy, M.gT, '#fff4cc', 0.13);
        for (const it of items) {
          const hFrac = clamp(1 - (Y - it.y) / Math.max(120, Y), 0.15, 1);
          if (it.y > 40 && it.y < Y) P.shadow(Math.round(it.x), Y + 1, Math.round(3 + 5 * hFrac), 2, 0.12 + 0.14 * hFrac);
          if (it.snatch) {
            const ix = Math.round(it.x), iy = Math.round(it.y);
            for (let dy = 8; dy < iy - 48; dy += 6) P.r(ix - 1, iy - dy, 2, 3, '#d8ff72');
            drawGlow(ctx, ix, iy, 15, '#d8ff72', 0.42 + 0.2 * Math.sin(M.gT * 18));
          }
          drawItem(ctx, P, it);
        }
        if (swipes.length) {
          for (const sw of swipes) {
            const k = clamp(sw.t / sw.dur, 0, 1);
            const sx = Math.round(sw.x), sy = Math.round(sw.y);
            ctx.save();
            ctx.globalAlpha = k;
            for (let j = -2; j <= 2; j++) {
              const ox = Math.round((2 - Math.abs(j)) * 3 * sw.dir);
              P.r(sx + ox - sw.dir * 6, sy + j * 4, 8, 2, j === 0 ? '#ffffff' : '#d8ff72');
            }
            ctx.restore();
          }
        }
        const f = GAME.fat(), jy = J.h(); P.shadow(m.x, Y + 1, (14 + 8 * f) * K * (1 - jy / 60) * sp.sx, 3, 0.25 - jy / 200);
        let near = null; for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.type !== 'coconut' && it.type !== 'bee') { if (!near || it.y > near.y) near = it; } }
        const p = mp(0.7, { pose: 'catch', tailMood: 'happy' }); if (near) p.eyes.look = [Math.abs(near.x - m.x) < 8 ? 0 : Math.sign(near.x - m.x), -1];
        if (Math.abs(m.vx) > 25) { const f6 = Math.floor(m.step * 12) % 6; p.legs = 'w' + f6; p.wdir = Math.sign(m.vx); p.hatDx = -p.wdir; p.hy = (f6 === 1 || f6 === 4) ? 1 : 0; }
        if (stun > 0) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; p.pose = 'fall'; p.ear = -1; } else if (faceT > 0) { p.eyes = faceE === 'happy' ? { mode: 'happy' } : { mode: 'wide' }; p.mouth = 'laugh'; p.ear = 1; }
        if (jy > 0 && stun <= 0) { p.pose = 'up'; p.legs = 'tuck'; p.ear = 1; p.hatLag = 1; }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'idle'; p.tear = 1; }
        drawM(ctx, p, m.x, Y - Math.round(jy), sp);
        if (stun > 0) for (let i = 0; i < 3; i++) { const a = M.gT * 5 + i * 2.1; ctx.drawImage(FX.G.star, Math.round(m.x + Math.cos(a) * 12 - 3), Math.round(Y - 70 * K + Math.sin(a) * 3 - 3)); }
      },
      down(x, y) { target = x; J.down(x, y); }, secondTap() { J.press(); }, move(x, y) { if (target !== null) target = x; J.move(x, y); }, up() { target = null; J.up(); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; J.key(k, d); },
    };
    function setup(L) { caught = 0; need = 8 + 2 * L; api.prog(0); }
    function spawn(L) {
      const e = easeOf('catch');
      const r = Math.random(), bad = Math.min(0.42, 0.1 + L * 0.03) * (1 - e); let type = 'banana';
      if (r < bad) type = (L >= 4 && Math.random() < 0.4) ? 'bee' : 'coconut';
      else if (r < bad + 0.06) type = 'gold'; else if (L >= 3 && r < bad + 0.12) type = 'bunch';
      const v = Math.min(235, (68 + L * 8) * rnd(0.85, 1.15)) * (type === 'bee' ? 0.7 : 1) * (1 - e * 0.65); const x = rnd(8, 172);
      items.push({ type, x, x0: x, y: -14, vy: v, ph: rnd(0, 6) });
    }
    function got(it) {
      if (it.type === 'coconut' || it.type === 'bee') { stun = 0.75; combo = 0; J.stop(); gSquish(sp, 1.28, 0.74, 0.14); for (let k = 0; k < 5; k++) fx.spawn('star', m.x + rnd(-10, 10), Y - 66 * K, { vx: rnd(-40, 40), vy: rnd(-60, -20), g: 200, life: 0.6 }); api.hurt(); return; }
      faceT = 0.35; faceE = 'happy';
      combo++; caught += it.type === 'bunch' ? 3 : 1; snd('chomp');
      gSquish(sp, 0.90, 1.15);
      api.stars(it.x, it.y, it.type === 'gold' ? '#fff080' : '#ffd23a', it.type === 'gold' ? 7 : 4);
      api.ring(it.x, it.y, 3, it.type === 'gold' ? 18 : 12, it.type === 'gold' ? '#fff080' : '#ffe066', 0.28);
      const isMilestone = combo > 0 && combo % 5 === 0, isOddCombo = !isMilestone && combo >= 3 && combo % 2 === 1;
      if (isMilestone) { api.bonus(1); flt(it.x, it.y - 20, 'x' + combo + '! +1', UI.I('coin')); }
      else if (isOddCombo) flt(it.x, it.y - 14, 'x' + combo + '!');
      if (it.type === 'gold') { api.bonus(2, it.x, (isMilestone || isOddCombo) ? it.y - 2 : it.y - 10); faceE = 'wide'; }
      api.prog(caught / need); if (caught >= need) api.levelUp();
    }
    function drawItem(ctx, P, it) {
      const x = Math.round(it.x), y = Math.round(it.y);
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') drawGlow(ctx, x, y, it.type === 'gold' ? 13 : 8, '#ffd84a', it.type === 'gold' ? 0.52 : 0.24);
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'coconut') {
        const fr = it.type === 'coconut' ? (Math.floor(M.gT * 9 + it.ph) & 3) : (Math.floor(M.gT * 4.5 + it.ph) & 3);
        const base = it.type === 'banana' ? ART.food('banana') : it.type === 'gold' ? ARTG.gold() : ARTG.coconut();
        const img = PX.rot90(base, fr);
        ctx.drawImage(img, x - Math.round(img.width / 2), y - Math.round(img.height / 2));
        if (it.type === 'gold' && Math.floor(M.gT * 8 + it.ph) % 4 === 0) ctx.drawImage(FX.G.spark, x + 3, y - 9);
      }
      else if (it.type === 'bunch') ctx.drawImage(ARTG.bunch(), x - 12, y - 11);
      else if (it.type === 'bee') {
        const bf = Math.floor(M.gT * 28 + it.ph) & 3, wy = bf === 0 ? y - 6 : bf === 2 ? y - 3 : y - 4;
        ctx.drawImage(ARTG.bee(), x - 8, y - 6);
        P.r(x - 1, wy, 5, 2, '#7ca8c4'); P.r(x, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff');
        ctx.globalAlpha = 0.45; P.p(x - Math.round(Math.cos(M.gT * 3 + it.ph) * 7), y - 2, '#ffd86a'); ctx.globalAlpha = 1;
      }
    }
    return g;
  }

  return Catch;
});
