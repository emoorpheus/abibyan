'use strict';
MINI.register('bongo', (M) => {
  const { RW, RH, rnd, fx, once, snd, msg, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, drawGlow, mgDiffuse, tile, ARTG, api } = M;
  // =====================================================================
  // 4) Бонго-память — Simon-says on four bongos
  // =====================================================================
  const D_COLS = ['#ff6868', '#ffe066', '#6ee86a', '#68b8ff'];
  function bgBongo(ch = RH) { return once('bgBongo_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, flY = 236 + dy, flH = ch - flY;
    const valY = ch > RH ? 50 : 0, ly = valY + 20;
    mgSkyBand(P, 0, flY + 4, ['#1a0d26', '#251336', '#321a48', '#422358', '#2c163a']);
    for (let k = 0; k < 26; k++) {
      const sx = Math.floor(PX.hash(k, 1, 72) * RW);
      const sy = ly + 8 + Math.floor(PX.hash(k, 2, 72) * Math.max(40, flY - ly - 24));
      P.p(sx, sy, k % 3 === 0 ? '#9872b8' : '#6e4e90');
    }
    // Side velvet curtains with folds + gold tie-backs
    for (const sd of [0, 1]) {
      for (let i = 0; i < 30; i++) {
        const xx = sd ? RW - 1 - i : i;
        const fold = Math.sin(i / 4.2) * 0.5 + 0.5;
        const col = fold > 0.78 ? '#dc4658' : fold > 0.52 ? '#ba3244' : fold > 0.25 ? '#962436' : '#6c1828';
        P.vl(xx, valY, flY - valY - Math.max(0, (30 - i) * 0.5), col);
      }
      const tx0 = sd ? RW - 12 : 4, ty0 = Math.round((valY + flY) * 0.56);
      P.r(tx0, ty0, 8, 2, '#f0c438'); P.r(tx0 + (sd ? 0 : 6), ty0 + 2, 2, 5, '#d8a224'); P.p(tx0 + (sd ? 0 : 6), ty0 + 7, '#ffe88a');
    }
    // Dark backstage proscenium above valance so #ghud sits cleanly on top
    if (valY > 0) {
      P.r(0, 0, RW, valY, '#240a14');
      for (let i = 0; i < RW; i += 9) P.vl(i, 0, valY, '#1c0710');
    }
    // Scalloped red velvet valance & gold trim cleanly below #ghud
    P.r(0, valY, RW, 12, '#7a1c2b');
    for (let i = 0; i < RW; i += 12) { P.ell(i + 6, valY + 12, 6, 4, '#a82a3c'); P.p(i + 6, valY + 14, '#ffd23a'); }
    P.hl(0, valY + 9, RW, '#e8b830'); P.hl(0, valY + 10, RW, '#b8821c');
    // Marquee string lights
    P.hl(0, ly - 4, RW, '#1a1020');
    for (let k = 0; k < 9; k++) {
      const bx = 14 + k * 19;
      P.circ(bx, ly, 3, '#3b2433'); P.circ(bx, ly, 2, k % 2 ? '#ffd23a' : '#ff8ad0');
      x.globalAlpha = 0.2; P.circ(bx, ly, 5, '#fff0b0'); x.globalAlpha = 1;
    }
    // Warm wooden stage planks
    P.r(0, flY, RW, flH, '#6e4222');
    for (let y = flY + 5; y < ch; y += 9) P.hl(0, y, RW, '#4c2c16');
    P.hl(0, flY, RW, '#c48d56'); P.hl(0, flY + 1, RW, '#946238');
    // Stage speaker stacks on both wings
    for (const sx of [2, RW - 18]) {
      const sy = flY - 38;
      P.r(sx, sy, 16, 40, '#1e1828'); P.r(sx + 1, sy + 1, 14, 38, '#2d243a');
      P.hl(sx + 1, sy + 1, 14, '#4e4260');
      for (const wy of [sy + 11, sy + 27]) {
        P.circ(sx + 8, wy, 5, '#120e18'); P.circ(sx + 8, wy, 4, '#363044');
        P.circ(sx + 8, wy, 2, '#181420'); P.p(sx + 7, wy - 1, '#58506c');
      }
      P.p(sx + 13, sy + 3, '#4ef068');
    }
    // Beveled wooden riser platform centered behind middle drums
    const rx = 62, rw = 56, ry = flY - 12;
    P.r(rx, ry, rw, 14, '#3b2433');
    P.r(rx + 1, ry + 1, rw - 2, 4, '#b8804c'); P.hl(rx + 1, ry + 1, rw - 2, '#d8a670');
    P.r(rx + 1, ry + 5, rw - 2, 8, '#6e4222');
    for (let i = rx + 6; i < rx + rw - 4; i += 10) P.vl(i, ry + 5, 8, '#543218');
    // Footlight housings along stage front
    for (let k = 0; k < 4; k++) {
      const fx0 = [27, 69, 111, 153][k] - 4;
      P.r(fx0, flY - 2, 8, 3, '#261a24'); P.r(fx0 + 1, flY - 1, 6, 1, '#a08c78');
    }
    // Dark audience pit band at bottom edge
    P.r(0, ch - 18, RW, 18, '#160c1f');
    P.hl(0, ch - 18, RW, '#3a2232');
  })); }
  function coneSpr(col, wTop, wBot, h) {
    return once('bgCone_' + col + '_' + wTop + '_' + wBot + '_' + h, () => tile(wBot + 4, h, (P, x) => {
      const cx = (wBot + 4) >> 1;
      for (let y = 0; y < h; y++) {
        const u = y / Math.max(1, h - 1);
        const wOut = Math.round(wTop + (wBot - wTop) * u);
        const wIn = Math.max(4, Math.round(wOut * 0.48));
        x.globalAlpha = 0.08 * (1 - u * 0.35);
        P.r(cx - (wOut >> 1), y, wOut, 1, col);
        x.globalAlpha = 0.09 * (1 - u * 0.30);
        P.r(cx - (wIn >> 1), y, wIn, 1, col);
      }
      x.globalAlpha = 1;
    }));
  }
  function Bongo() {
    let seq, phase, idx, timer, lit, hitT, hitI, faceT, faceM, missI, wantI, missT, hadMiss = false, sp = mkSpring(), lastHit = -1;
    const DX = [27, 69, 111, 153];
    const dyOf = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.65) : 0;
    const g = {
      snapY: 160,
      cheepsAnchor(ev) {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        const dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0;
        const tgt = (ev && typeof ev.smudgeTarget === 'number') ? ev.smudgeTarget : ((ev && ev.side > 0) ? 2 : 1);
        return { x: DX[tgt & 3], y: 268 + dy - 20 };
      },
      cheepsApply(ev) {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        const dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0;
        const tgt = (ev && typeof ev.smudgeTarget === 'number') ? ev.smudgeTarget : ((ev && ev.side > 0) ? 2 : 1);
        return { pawTarget: { x: DX[tgt & 3], y: 268 + dy - 20 } };
      },
      init(L) { seq = []; for (let i = 0; i < L + 2; i++) seq.push(Math.floor(Math.random() * 4)); lit = [0, 0, 0, 0]; sp = mkSpring(); phase = 'pre'; timer = 1.2; idx = 0; hitT = 0; faceT = 0; missI = -1; wantI = -1; missT = 0; hadMiss = false; lastHit = -1; api.prog(0); },
      onLevel(L) { while (seq.length < L + 2) seq.push(Math.floor(Math.random() * 4)); phase = 'pre'; timer = 0.9; idx = 0; missT = 0; hadMiss = false; api.prog(0); },
      update(dt) {
        const L = api.level, chBoost = (!M.quiet && !api.duel && L > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 0.88 : 1;
        const iv = Math.max(0.24, 0.62 - L * 0.022) * (1 + easeOf('bongo') * 0.8) * chBoost;
        for (let i = 0; i < 4; i++) lit[i] = Math.max(0, lit[i] - dt);
        gSpring(sp, 1, 1, 0, dt);
        if (hitT > 0) hitT -= dt; if (faceT > 0) faceT -= dt; if (missT > 0) missT -= dt;
        if (phase === 'pre') { timer -= dt; if (timer <= 0) { phase = 'show'; idx = 0; timer = 0.2; msg('Слушай!'); } }
        else if (phase === 'show') { timer -= dt; if (timer <= 0) { if (idx < seq.length) { hit(seq[idx], false); idx++; timer = iv; } else { phase = 'input'; idx = 0; msg('Повтори!'); } } }
        else if (phase === 'ok') { timer -= dt; if (timer <= 0) { if (!hadMiss) api.bonus(1); api.levelUp(); } }
        else if (phase === 'bad') { timer -= dt; if (timer <= 0 && !api.over_) { phase = 'show'; idx = 0; timer = 0.3; msg('Ещё раз!'); } }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0;
        const valY = ch > RH ? 50 : 0, flY = 236 + dy, DY = 268 + dy, my = 236 + dy;
        ctx.drawImage(bgBongo(ch), 0, 0);
        // Active lit drum tint drives continuous stepped light cone (zero Venetian-blind gaps!)
        let activeIdx = -1, maxLit = 0;
        for (let i = 0; i < 4; i++) if (lit[i] > maxLit) { maxLit = lit[i]; activeIdx = i; }
        const cCol = activeIdx >= 0 ? D_COLS[activeIdx] : '#ffe49c';
        if (phase === 'input') {
          ctx.save(); ctx.globalAlpha = 0.20; P.r(0, 0, RW, flY - 14, '#0c0618'); ctx.restore();
        }
        const coneH = Math.max(80, my - valY - 6);
        const cMain = coneSpr(cCol, 28, 108, coneH);
        const cL = coneSpr('#ff9ee0', 14, 52, coneH);
        const cR = coneSpr('#78c8ff', 14, 52, coneH);
        const sw = Math.round(Math.sin(M.gT * 1.1) * 10);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(cMain, Math.round(90 - cMain.width / 2 + sw * 0.3), valY + 10);
        ctx.globalAlpha = phase === 'input' ? 0.55 : 0.9;
        ctx.drawImage(cL, Math.round(32 - cL.width / 2 - sw * 0.5), valY + 10);
        ctx.drawImage(cR, Math.round(148 - cR.width / 2 + sw * 0.5), valY + 10);
        for (let m0 = 0; m0 < 6; m0++) {
          const mx = 36 + ((m0 * 23 + M.gT * 8) % 108);
          const my0 = valY + 26 + ((m0 * 41 + Math.sin(M.gT + m0) * 18) % Math.max(60, my - valY - 36));
          ctx.globalAlpha = 0.22 + 0.14 * Math.sin(M.gT * 2 + m0);
          ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(mx), Math.round(my0), 1, 1);
        }
        ctx.restore();
        for (let s0 = 0; s0 < 5; s0++) ROOMS.sparkle(P, 42 + s0 * 24, valY + 28 + (s0 % 2) * 26, M.gT, s0 * 0.65, '#ffe69a', 2.8);
        // Pitch-matched footlight bounce along stage front
        for (let k = 0; k < 4; k++) {
          if (lit[k] > 0) {
            P.r(DX[k] - 3, flY - 1, 6, 1, D_COLS[k]);
            mgDiffuse(ctx, DX[k], flY - 2, 14, 8, D_COLS[k], 0.35);
          } else {
            P.r(DX[k] - 3, flY - 1, 6, 1, '#ffe8b0');
          }
        }
        mgDiffuse(ctx, 90, valY + 24, 68, 22, cCol, 0.18, { bounce: [90, my + 4, 72, 18, 0.13, cCol] });
        P.shadow(90, my, 30 * GK(1) * sp.sx, 5, 0.30);
        const p = mp(0.95, { pose: 'idle', tailMood: 'happy' }); p.eyes.look = [0, 1];
        if (phase === 'show' && hitT <= 0) {
          const rf = Math.floor(M.gT * 5.2) & 3;
          p.bob = [0, 1, 0, 1][rf]; p.hy = [0, 1, 0, 1][rf];
          p.hx = [-1, 0, 1, 0][rf]; p.ear = [0, 1, 0, -1][rf];
          p.legs = ['stand', 'walkL', 'stand', 'walkR'][rf];
        } else if (phase === 'input' && hitT <= 0) {
          const rf = Math.floor(M.gT * 4.5) & 3;
          p.bob = [0, 0.5, 1, 0.5][rf]; p.hy = [0, 0.5, 1, 0.5][rf];
          p.eyes.look = [0, 0]; p.mouth = 'smile';
        }
        if (hitT > 0) {
          p.pose = hitI < 2 ? 'drumL' : 'drumR';
          p.mouth = hitT > 0.14 ? 'o' : 'smile';
          p.hy = hitT > 0.14 ? 1 : 0;
          p.hx = hitI < 2 ? -1 : 1;
          p.ear = hitI < 2 ? -1 : 1;
          p.eyes.look = [hitI < 2 ? -1 : 1, 1];
        }
        if (faceT > 0) {
          if (faceM === 'ok') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.pose = 'up'; p.ear = 1; }
          else { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'shrug'; p.ear = -1; }
        }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.tear = 1; }
        drawM(ctx, p, 90, my, sp);
        for (let i = 0; i < 4; i++) {
          const on = lit[i] > 0, sq = lit[i] > 0.16 ? 1 : lit[i] > 0.08 ? 2 : 0, dr = ARTG.drum(i, on, sq);
          P.shadow(DX[i], DY + 10, 15, 3, 0.28);
          if (on) drawGlow(ctx, DX[i], DY - 14, 22, D_COLS[i], 0.50);
          else if (phase === 'input') {
            ctx.globalAlpha = 0.28 + 0.16 * Math.sin(M.gT * 5 + i * 1.1);
            P.ell(DX[i], DY - 19, 16, 6, D_COLS[i]);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(dr, DX[i] - 19, DY - 30);
          if (missT > 0 && i === missI && (Math.floor(M.gT * 14) & 1)) {
            P.r(DX[i] - 16, DY - 24, 32, 2, '#ff4858'); P.r(DX[i] - 16, DY - 14, 32, 2, '#ff4858');
          }
          if (missT > 0 && i === wantI) {
            P.r(DX[i] - 3, DY - 34, 6, 2, '#ffd23a'); P.p(DX[i], DY - 32, '#fff4a8');
          }
          if (phase === 'input') {
            const pulse = 0.65 + 0.35 * Math.sin(M.gT * 6 + i);
            ctx.globalAlpha = pulse;
            pxText(P, String(i + 1), DX[i], DY + 13, '#fff6d8', 'center', { out: '#2c1824' });
            ctx.globalAlpha = 1;
          }
        }
        const nDots = seq.length, sx0 = 90 - Math.round((nDots * 6 - 2) / 2), pipY = Math.min(ch - 32, 300 + dy);
        for (let i = 0; i < nDots; i++) {
          const dc = phase === 'ok' ? '#6cc24a' : (phase === 'bad' && i === idx) ? '#ff5c6c' : (phase === 'input' && i < idx) ? '#ffd23a' : (phase === 'show' && i < idx) ? '#8ad8ff' : '#605868';
          P.r(sx0 + i * 6, pipY, 4, 4, '#3b2433'); P.r(sx0 + i * 6 + 1, pipY + 1, 2, 2, dc);
        }
        // Bobbing cozy audience silhouettes at bottom pit
        const bounce = hitT > 0.10 ? 2 : 0;
        for (let a = 0; a < 6; a++) {
          const ax = 18 + a * 29;
          const bob = Math.round(Math.sin(M.gT * 3 + a * 1.4) * 0.8) + (a === lastHit || (hitT > 0 && (a & 1) === (hitI & 1)) ? bounce : 0);
          const ay = ch - 10 - bob;
          P.ell(ax, ay + 6, 11, 8, '#12081a');
          P.circ(ax, ay - 2, 6, '#12081a');
          P.p(ax - 2, ay - 6, '#2d1c3c'); P.p(ax - 1, ay - 6, '#2d1c3c');
        }
      },
      down(x, y) { const minTapY = 185 + Math.round(dyOf() * 0.55); if (phase !== 'input' || y < minTapY) return; let best = -1, bd = 99; for (let i = 0; i < 4; i++) { const d = Math.abs(x - DX[i]); if (d < bd) { bd = d; best = i; } } if (bd < 22) tap(best); },
      key(k, d) { if (!d || phase !== 'input') return; const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }; if (k in map) tap(map[k]); },
    };
    function hit(i, byPlayer) {
      const DY = 268 + dyOf();
      lit[i] = 0.26; hitT = 0.28; hitI = i; lastHit = i;
      snd('drum', i);
      gSquish(sp, 1.14, 0.86, i < 2 ? -0.07 : 0.07);
      api.kick(0, 1.8);
      api.ring(DX[i], DY - 18, 4, 24, D_COLS[i], 0.32, 0.55);
      api.stars(DX[i], DY - 24, D_COLS[i], 4);
      if (byPlayer) api.popnum(DX[i], DY - 34, '+1', D_COLS[i], 0.45);
      fx.spawn('note', DX[i] + rnd(-6, 6), DY - 40, { vy: -24, vx: rnd(-8, 8), life: 0.9, wob: 4, c: i % 3 });
    }
    function tap(i) {
      if (seq[idx] === i) { hit(i, true); idx++; api.prog(idx / seq.length); if (idx >= seq.length) { phase = 'ok'; timer = 0.8; faceT = 0.8; faceM = 'ok'; gSquish(sp, 0.86, 1.18); api.stars(90, 206 + dyOf(), '#ffd23a', 6); snd('happy'); } }
      else { lit[i] = 0.12; hitT = 0.18; hitI = i; missI = i; wantI = seq[idx]; missT = 0.85; hadMiss = true; phase = 'bad'; timer = 1.2; faceT = 1; faceM = 'bad'; snd('nope'); api.hurt(); }
    }
    return g;
  }

  return Bongo;
});
