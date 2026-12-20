'use strict';
MINI.register('bongo', (M) => {
  const { RW, RH, rnd, fx, once, snd, msg, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, drawGlow, mgDiffuse, tile, ARTG, api } = M;
  // =====================================================================
  // 4) Бонго-память — Simon-says on four bongos
  // =====================================================================
  function bgBongo(ch = RH) { return once('bgBongo_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, flY = 236 + dy, flH = ch - flY, ly = 30 + Math.round(dy * 0.6);
    ROOMS.vgrad(P, 0, 0, RW, flY + 4, ['#231230', '#321b48', '#442656']);
    for (let k = 0; k < 24; k++) { const sx = Math.floor(PX.hash(k, 1, 72) * RW), sy = 16 + Math.floor(PX.hash(k, 2, 72) * Math.max(40, flY - 30)); P.p(sx, sy, k % 3 === 0 ? '#9872b8' : '#6e4e90'); }
    for (let k = 0; k < 9; k++) { const bx = 14 + k * 19; P.circ(bx, ly, 3, '#3b2433'); P.circ(bx, ly, 2, k % 2 ? '#ffd23a' : '#ff8ad0'); x.globalAlpha = 0.22; P.circ(bx, ly, 6, '#fff0b0'); x.globalAlpha = 1; } P.hl(0, ly - 4, RW, '#1a1020');
    for (const sd of [0, 1]) {
      for (let i = 0; i < 34; i++) {
        const xx = sd ? RW - 1 - i : i;
        const fold = Math.sin(i / 4.2) * 0.5 + 0.5;
        const col = fold > 0.78 ? '#dc4658' : fold > 0.52 ? '#ba3244' : fold > 0.25 ? '#962436' : '#6c1828';
        P.vl(xx, 0, flY - Math.max(0, (34 - i) * 0.6), col);
      }
      // Gold curtain tie-back & tassel
      const tx0 = sd ? RW - 12 : 4, ty0 = Math.round(flY * 0.58);
      P.r(tx0, ty0, 8, 2, '#f0c438'); P.r(tx0 + (sd ? 0 : 6), ty0 + 2, 2, 5, '#d8a224'); P.p(tx0 + (sd ? 0 : 6), ty0 + 7, '#ffe88a');
    }
    P.r(0, 0, RW, 14, '#7a1c2b'); for (let i = 0; i < RW; i += 12) { P.ell(i + 6, 14, 6, 4, '#a82a3c'); P.p(i + 6, 16, '#ffd23a'); } P.hl(0, 10, RW, '#e8b830'); P.hl(0, 11, RW, '#b8821c');
    P.r(0, flY, RW, flH, '#7a4a26'); for (let y = flY + 4; y < ch; y += 8) P.hl(0, y, RW, '#5a361a'); for (let k = 0; k < 22; k++) P.vl((k * 29) % RW, flY + (k % Math.max(1, Math.floor(flH / 8))) * 8, 8, '#5a361a'); P.hl(0, flY, RW, '#b8804e'); P.hl(0, flY + 1, RW, '#946238');
    for (let k = 0; k < 5; k++) { const fx0 = 22 + k * 34; P.r(fx0, flY - 2, 6, 3, '#3b2433'); P.r(fx0 + 1, flY - 1, 4, 1, '#fff0b8'); }
  })); }
  function Bongo() {
    let seq, phase, idx, timer, lit, hitT, hitI, faceT, faceM, missI, wantI, missT, hadMiss = false, sp = mkSpring();
    const DX = [27, 69, 111, 153];
    const dyOf = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.65) : 0;
    const g = {
      snapY: 160,
      cheepsAnchor(ev) {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        return { x: (ev && ev.side > 0) ? 114 : 66, y: ch > RH ? 361 : 311 };
      },
      cheepsApply(ev) {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        return { pawTarget: { x: (ev && ev.side > 0) ? 114 : 66, y: ch > RH ? 361 : 311 } };
      },
      init(L) { seq = []; for (let i = 0; i < L + 2; i++) seq.push(Math.floor(Math.random() * 4)); lit = [0, 0, 0, 0]; sp = mkSpring(); phase = 'pre'; timer = 1.2; idx = 0; hitT = 0; faceT = 0; missI = -1; wantI = -1; missT = 0; hadMiss = false; api.prog(0); },
      onLevel(L) { while (seq.length < L + 2) seq.push(Math.floor(Math.random() * 4)); phase = 'pre'; timer = 0.9; idx = 0; missT = 0; hadMiss = false; api.prog(0); },
      update(dt) {
        const L = api.level, chBoost = (!M.quiet && !api.duel && L > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 0.88 : 1;
        const iv = Math.max(0.24, 0.62 - L * 0.022) * (1 + easeOf('bongo') * 0.8) * chBoost;
        for (let i = 0; i < 4; i++) lit[i] = Math.max(0, lit[i] - dt);
        gSpring(sp, 1, 1, 0, dt);
        if (hitT > 0) hitT -= dt; if (faceT > 0) faceT -= dt; if (missT > 0) missT -= dt;
        if (phase === 'pre') { timer -= dt; if (timer <= 0) { phase = 'show'; idx = 0; timer = 0.2; msg('Слушай!'); } }
        else if (phase === 'show') { timer -= dt; if (timer <= 0) { if (idx < seq.length) { hit(seq[idx]); idx++; timer = iv; } else { phase = 'input'; idx = 0; msg('Повтори!'); } } }
        else if (phase === 'ok') { timer -= dt; if (timer <= 0) { if (!hadMiss) api.bonus(1); api.levelUp(); } }
        else if (phase === 'bad') { timer -= dt; if (timer <= 0 && !api.over_) { phase = 'show'; idx = 0; timer = 0.3; msg('Ещё раз!'); } }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, DY = 268 + dy, my = 250 + dy;
        ctx.drawImage(bgBongo(ch), 0, 0);
        for (let s0 = 0; s0 < 5; s0++) ROOMS.sparkle(P, 42 + s0 * 24, 52 + dy * 0.4 + (s0 % 2) * 26, M.gT, s0 * 0.65, '#ffe69a', 2.8);
        mgDiffuse(ctx, 90, 32 + Math.round(dy * 0.6), 76, 26, '#ffe49c', 0.22, { bounce: [90, my + 4, 82, 20, 0.14, '#ffd480'] });
        // pixel-stepped stage spotlight bands (no vector polygon cones)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sw = Math.sin(M.gT * 1.1) * 14;
        for (let y = 4; y < my; y += 3) {
          const u = y / Math.max(1, my);
          ctx.globalAlpha = 0.13 * (1 - u * 0.35);
          const w0 = Math.round(28 + u * 84), cx0 = Math.round(90 + sw * 0.45 * u);
          P.r(cx0 - (w0 >> 1), y, w0, 2, '#fff0b8');
          ctx.globalAlpha = 0.06 * (1 - u * 0.3);
          P.r(Math.round(32 - sw * u + u * 10), y, Math.round(18 + u * 34), 2, '#ffd0f0');
          P.r(Math.round(142 + sw * u - u * 36), y, Math.round(18 + u * 34), 2, '#a8dcff');
        }
        for (let m0 = 0; m0 < 6; m0++) { const mx = 36 + ((m0 * 23 + M.gT * 8) % 108), my0 = 36 + ((m0 * 41 + Math.sin(M.gT + m0) * 18) % Math.max(60, my - 48)); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(M.gT * 2 + m0); ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(mx), Math.round(my0), 1, 1); }
        ctx.restore();
        P.shadow(90, my, 34 * GK(1) * sp.sx, 6, 0.3);
        const p = mp(1.0, { pose: 'idle', tailMood: 'happy' }); p.eyes.look = [0, 1];
        if (phase === 'input') {
          const rf = Math.floor(M.gT * 5) & 3;
          p.bob = [0, 0.5, 1, 0.5][rf]; p.hy = [0, 0.5, 1, 0.5][rf];
          p.hx = [-0.5, 0, 0.5, 0][rf]; p.ear = [0, 1, 0, -1][rf];
        }
        if (hitT > 0) { p.pose = hitI < 2 ? 'drumL' : 'drumR'; p.mouth = 'o'; p.hy = 1; p.hx = hitI < 2 ? -1 : 1; p.ear = hitI < 2 ? -1 : 1; p.eyes.look = [hitI < 2 ? -1 : 1, 1]; }
        else if (phase === 'input') { p.eyes.look = [0, 0]; p.mouth = 'smile'; }
        if (faceT > 0) { if (faceM === 'ok') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.pose = 'up'; p.ear = 1; } else { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'shrug'; p.ear = -1; } }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.tear = 1; }
        drawM(ctx, p, 90, my, sp);
        for (let i = 0; i < 4; i++) {
          const on = lit[i] > 0, sq = lit[i] > 0.16 ? 1 : lit[i] > 0.08 ? 2 : 0, dr = ARTG.drum(i, on, sq);
          P.shadow(DX[i], DY + 10, 15, 3, 0.28);
          if (on) drawGlow(ctx, DX[i], DY - 14, 20, ['#ff8a80', '#ffe080', '#90f080', '#80c0ff'][i], 0.45);
          ctx.drawImage(dr, DX[i] - 19, DY - 30);
          if (missT > 0 && i === missI && (Math.floor(M.gT * 14) & 1)) {
            P.r(DX[i] - 16, DY - 24, 32, 2, '#ff4858'); P.r(DX[i] - 16, DY - 14, 32, 2, '#ff4858');
          }
          if (missT > 0 && i === wantI) {
            P.r(DX[i] - 3, DY - 34, 6, 2, '#ffd23a'); P.p(DX[i], DY - 32, '#fff4a8');
          }
        }
        if (phase === 'input') for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + Math.sin(M.gT * 4 + i) * 0.2; P.r(DX[i] - 1, DY + 14, 3, 3, '#fff6d8'); ctx.globalAlpha = 1; }
        const nDots = seq.length, sx0 = 90 - Math.round((nDots * 6 - 2) / 2);
        for (let i = 0; i < nDots; i++) {
          const dc = phase === 'ok' ? '#6cc24a' : (phase === 'bad' && i === idx) ? '#ff5c6c' : (phase === 'input' && i < idx) ? '#ffd23a' : (phase === 'show' && i < idx) ? '#8ad8ff' : '#605868';
          P.r(sx0 + i * 6, 300 + dy, 4, 4, '#3b2433'); P.r(sx0 + i * 6 + 1, 301 + dy, 2, 2, dc);
        }
      },
      down(x, y) { if (phase !== 'input' || y < 190) return; let best = -1, bd = 99; for (let i = 0; i < 4; i++) { const d = Math.abs(x - DX[i]); if (d < bd) { bd = d; best = i; } } if (bd < 22) tap(best); },
      key(k, d) { if (!d || phase !== 'input') return; const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }; if (k in map) tap(map[k]); },
    };
    function hit(i) { const DY = 268 + dyOf(), cols = ['#ff8a80', '#ffe080', '#90f080', '#80c0ff']; lit[i] = 0.26; hitT = 0.18; hitI = i; snd('drum', i); gSquish(sp, 0.94, 1.07, i < 2 ? -0.05 : 0.05); api.ring(DX[i], DY - 18, 4, 22, cols[i], 0.32, 0.55); api.stars(DX[i], DY - 24, cols[i], 3); fx.spawn('note', DX[i] + rnd(-6, 6), DY - 40, { vy: -24, vx: rnd(-8, 8), life: 0.9, wob: 4, c: i % 3 }); }
    function tap(i) {
      if (seq[idx] === i) { hit(i); idx++; api.prog(idx / seq.length); if (idx >= seq.length) { phase = 'ok'; timer = 0.8; faceT = 0.8; faceM = 'ok'; gSquish(sp, 0.86, 1.18); api.stars(90, 220 + dyOf(), '#ffd23a', 6); snd('happy'); } }
      else { lit[i] = 0.12; hitT = 0.15; hitI = i; missI = i; wantI = seq[idx]; missT = 0.85; hadMiss = true; phase = 'bad'; timer = 1.2; faceT = 1; faceM = 'bad'; snd('nope'); api.hurt(); }
    }
    return g;
  }

  return Bongo;
});
