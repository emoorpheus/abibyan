'use strict';
MINI.register('stack', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, laterSfx, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // 6) Банановая башня (Round 6 E, the powerful computer) — a tower crane carries banana crates; tap → the crate drops onto the tower,
  // whatever hangs over the edge is sawn off (the next crate is that narrow); a perfect drop keeps the width (+2 back) and every 3rd in a
  // row gives a coin; a full miss costs a heart. Each level = a storey: a concrete slab goes on top and the width is full again.
  // He rides the crane trolley on top of the jib and pulls the lever.
  // =====================================================================
  const SCH = 13, SBW = 60, SGND = 300, STOP = 236;
  function bgStack(ch = RH) { return once('bgStack_' + ch, () => tile(RW, ch, (P) => {
    ROOMS.vgrad(P, 0, 0, RW, ch, ['#5aa8e8', '#8cc8f0', '#c4e4f8', '#f4ead0']);
    for (let k = 0; k < 4; k++) ROOMS.cloud(P, 14 + k * 46, 30 + (k % 2) * 26 + k * 8, 0.6 + (k % 3) * 0.15);
  })); }
  function cityStack() { return once('cityStack', () => tile(RW, 70, (P) => {
    for (let k = 0; k < 9; k++) { const w = 14 + Math.floor(PX.hash(k, 1, 9) * 12), h = 22 + Math.floor(PX.hash(k, 2, 9) * 40), x = k * 21 - 4; P.r(x, 70 - h, w, h, '#9ab0c8'); P.r(x, 70 - h, w, 1, '#b4c8dc');
      for (let yy = 70 - h + 4; yy < 66; yy += 6) for (let xx = x + 3; xx < x + w - 2; xx += 5) P.r(xx, yy, 2, 3, PX.hash(xx, yy, 4) > 0.6 ? '#f4e8a8' : '#7a90a8'); }
  })); }
  function crate(ctx, P, x, y, w, tilt, chOvr) { // a wooden banana crate, w × SCH; integer-pixel shear/tumble (zero ctx.rotate mixels)
    if (w < 1) return; x = Math.round(x); y = Math.round(y); w = Math.round(w);
    const H = Math.max(6, Math.round(chOvr || SCH));
    if (tilt && Math.abs(tilt) > 0.7) { // falling sawn-off chip tumble
      const fr = Math.floor(Math.abs(tilt) * 2) & 3;
      if (fr === 1 || fr === 3) {
        const cw = Math.max(3, Math.min(H, w)), ch0 = Math.max(4, Math.min(12, w));
        P.r(x, y, cw, ch0, '#3b2433');
        if (cw > 2 && ch0 > 2) P.r(x + 1, y + 1, cw - 2, ch0 - 2, fr === 1 ? '#c8893a' : '#a86a28');
        return;
      }
    }
    const sh = tilt ? Math.max(-2, Math.min(2, Math.round(tilt * 7))) : 0;
    if (!sh) {
      P.r(x, y, w, H, '#3b2433'); if (w > 2) { P.r(x + 1, y + 1, w - 2, H - 2, '#c8893a'); P.r(x + 1, y + Math.min(6, H - 3), w - 2, 1, '#a86a28'); P.r(x + 1, y + 1, w - 2, 1, '#e0a858'); }
      for (let k = x + 3; k < x + w - 3; k += 7) { P.p(k, y + 2, '#ffd23a'); P.p(k + 1, y + 2, '#ffd23a'); P.p(k + 2, y + 3, '#e8b820'); }
      for (let k = x + 9; k < x + w - 4; k += 14) P.r(k, y + 2, 1, H - 4, '#a86a28');
      if (w > 22 && H >= 11) { const c = Math.round(x + w / 2), ly = y + Math.round(H * 0.62); P.r(c - 3, ly, 6, 3, '#f4e6c8'); P.p(c - 1, ly + 1, '#ffd23a'); P.p(c, ly + 1, '#ffd23a'); }
      return;
    }
    for (let r = 0; r < H; r++) {
      const dx = Math.round(((r / (H - 1)) - 0.5) * sh), rx = x + dx, ry = y + r;
      P.r(rx, ry, w, 1, '#3b2433');
      if (r > 0 && r < H - 1 && w > 2) {
        P.r(rx + 1, ry, w - 2, 1, r === 1 ? '#e0a858' : r === 6 ? '#a86a28' : '#c8893a');
        if (r >= 2 && r <= H - 3) for (let k = rx + 9; k < rx + w - 4; k += 14) P.p(k, ry, '#a86a28');
        if (r === 2) for (let k = rx + 3; k < rx + w - 3; k += 7) { P.p(k, ry, '#ffd23a'); P.p(k + 1, ry, '#ffd23a'); }
        if (r === 3) for (let k = rx + 3; k < rx + w - 3; k += 7) P.p(k + 2, ry, '#e8b820');
        if (w > 22 && r >= 8 && r <= 10) {
          const c = Math.round(rx + w / 2);
          P.r(c - 3, ry, 6, 1, '#f4e6c8');
          if (r === 9) { P.p(c - 1, ry, '#ffd23a'); P.p(c, ry, '#ffd23a'); }
        }
      }
    }
  }
  function Stack() {
    let tower, top, w, hx, dir, v, phase, pt, fall, chips, cam, placed, need, perf, streak, mood, moodT, landSq = mkSpring(), swing = 0, swingV = 0, prevVx = 0, sawCut = null;
    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const sgnd = tall ? cv.height - 24 : SGND;
    const bY = tall ? 114 : 86, hY = bY + 26, stopY = tall ? sgnd - 72 : STOP;
    const hookPos = () => { const tx = Math.round(hx), cLen = hY - bY - 10; return { tx, swX: Math.round(tx + Math.sin(swing) * cLen), swY: Math.round(bY + 8 + Math.cos(swing) * cLen) }; };
    const g = {
      snapY: 150,
      cheepsAnchor() { const hp = hookPos(); return { x: hp.swX, y: bY + 8 }; },
      cheepsApply(ev) {
        if (phase === 'aim') {
          swingV += ((ev && ev.side) || 1) * 1.35;
          api.stars(hookPos().swX, bY + 8, '#d8ff72', 3);
        }
        return { pawTarget: { x: hookPos().swX, y: bY + 8 } };
      },
      init(L) { tower = []; top = { x: 90 - SBW / 2, w: SBW, y: sgnd }; chips = []; cam = 0; streak = 0; landSq = mkSpring(); swing = 0; swingV = 0; prevVx = 0; sawCut = null; setup(L); },
      onLevel(L) { // the storey is done: a concrete slab on top, full width again
        const sx = 90 - SBW / 2 - 2; tower.push({ x: sx, w: SBW + 4, y: top.y - 4, slab: 1 }); top = { x: 90 - SBW / 2, w: SBW, y: top.y - 4 }; setup(L); flt(90, 150, 'Этаж готов!'); snd('clank');
      },
      demo() { for (let i = 0; i < 6; i++) { const x = top.x + (i % 3 - 1) * 3, ov = top.w - 3 * (i % 2); tower.push({ x, w: ov, y: top.y - SCH }); top = { x, w: ov, y: top.y - SCH }; } w = top.w; cam = Math.max(0, stopY - top.y); },
      update(dt) {
        cam += (Math.max(0, stopY - top.y) - cam) * (1 - Math.exp(-5 * dt));
        gSpring(landSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (sawCut) { sawCut.t -= dt; if (sawCut.t <= 0) sawCut = null; }
        for (const c of chips) { c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; }
        { let w = 0; for (let i = 0; i < chips.length; i++) if (chips[i].y + cam < 460) chips[w++] = chips[i]; chips.length = w; }
        if (phase === 'aim') {
          const prevDir = dir;
          const sBoost = (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn());
          hx += dir * v * (sBoost ? 1.18 : 1) * dt;
          if (sBoost) swingV += Math.sin(M.gT * 10) * 0.45 * dt;
          const lo = Math.max(18, w / 2 + 4), hi = Math.min(RW - 18, RW - w / 2 - 4);
          if (hx < lo) { hx = lo + (lo - hx); dir = 1; }
          if (hx > hi) { hx = hi - (hx - hi); dir = -1; }
          if (dir !== prevDir) swingV -= (dir * v - prevVx) * 0.0018;
          prevVx = dir * v;
        }
        let sRem = Math.min(dt, 0.05), sK = phase === 'aim' ? 36 : 42, sD = phase === 'aim' ? 3.6 : 5, sLim = phase === 'aim' ? 0.26 : 0.2;
        while (sRem > 0) {
          const h = Math.min(sRem, 1 / 60);
          swingV += (-sK * swing - sD * swingV) * h;
          swing = Math.max(-sLim, Math.min(sLim, swing + swingV * h));
          sRem -= h;
        }
        if (phase !== 'aim') {
          if (phase === 'drop') {
            let fRem = Math.min(dt, 0.1);
            while (fRem > 0) {
              const h = Math.min(fRem, 1 / 120); fRem -= h;
              fall.vy += 900 * h; fall.y += fall.vy * h;
              if (fall.miss && fall.hurtDone) fall.rot = (fall.rot || 0) + (fall.vr || 2.5) * h;
              if (!fall.miss && fall.y + SCH >= top.y) { land(); break; }
              else if (fall.miss && !fall.hurtDone && fall.y + SCH >= top.y) {
                fall.hurtDone = true; mood = 'miss'; moodT = 0.9; streak = 0; snd('crate');
                if (tower.length === 0) api.dust(fall.x + fall.w / 2, sgnd + cam, '#a88a64', 5);
                api.hurt();
              } else if (fall.miss && fall.y + cam > sgnd + 30) { phase = 'wait'; pt = 0; break; }
            }
          } else if (phase === 'wait') { pt += dt; if (pt > 0.35 && !api.over_) { phase = 'aim'; hx = dir > 0 ? Math.max(18, w / 2 + 4) : Math.min(RW - 18, RW - w / 2 - 4); } }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        ctx.drawImage(bgStack(ch), 0, 0);
        mgDiffuse(ctx, 140, 46, 46, 36, '#fff6d0', 0.22, { core: 0.35 });
        drawSunRays(ctx, ch, M.gT, '#fff4cc', 0.12);
        const cy = Math.round(sgnd - 64 + cam * 0.35);
        ctx.drawImage(cityStack(), 0, cy);
        const gy = Math.round(sgnd + cam);
        if (gy > cy + 70) P.r(0, cy + 70, RW, Math.min(ch, gy) - (cy + 70), '#9ab0c8');
        if (gy < ch) { P.r(0, gy, RW, ch - gy, '#8a6a48'); P.r(0, gy, RW, 2, '#6a4a30'); for (let k = 0; k < 30; k++) P.p(Math.floor(PX.hash(k, 3, 5) * RW), gy + 3 + Math.floor(PX.hash(k, 4, 5) * Math.max(16, ch - gy)), '#a88a64');
          P.r(90 - SBW / 2 - 6, gy - 3, SBW + 12, 4, '#3b2433'); P.r(90 - SBW / 2 - 5, gy - 2, SBW + 10, 2, '#a8aeb8'); } // the foundation
        for (let bi = 0; bi < tower.length; bi++) {
          const b = tower[bi], y = b.y + cam; if (y > ch || y < -SCH) continue;
          if (b.slab) { P.r(Math.round(b.x), Math.round(y), b.w, 4, '#3b2433'); P.r(Math.round(b.x) + 1, Math.round(y) + 1, b.w - 2, 2, '#b4bac4'); }
          else if (bi === tower.length - 1 && (Math.abs(landSq.sx - 1) > 0.01 || Math.abs(landSq.sy - 1) > 0.01)) {
            const dw = Math.round((landSq.sx - 1) * 10), dh = clamp(Math.round((landSq.sy - 1) * 10), -2, 1);
            crate(ctx, P, b.x - Math.round(dw / 2), y - dh, Math.max(4, b.w + dw), 0, Math.max(6, SCH + dh));
          } else crate(ctx, P, b.x, y, b.w);
        }
        for (const c of chips) crate(ctx, P, c.x, c.y + cam, c.w, c.rot);
        // the crane: a lattice jib at bY across the screen, the trolley at hx, the rope and the hook
        P.r(0, bY - 4, RW, 9, '#3b2433'); P.r(0, bY - 3, RW, 2, '#ffc22a'); P.r(0, bY + 2, RW, 2, '#ffc22a');
        for (let x = 0; x < RW; x += 8) { P.line(x, bY - 1, x + 4, bY + 1, '#e8a810'); P.line(x + 4, bY + 1, x + 8, bY - 1, '#e8a810'); }
        const { tx, swX, swY } = hookPos(); P.r(tx - 7, bY + 4, 14, 4, '#3b2433'); P.r(tx - 6, bY + 5, 12, 2, '#5a6270');
        if (phase === 'aim') {
          P.line(tx, bY + 8, swX, swY, '#3b3742'); P.r(swX - 2, swY - 1, 5, 3, '#3b2433');
          if (!M.quiet && Math.abs((swX - w / 2) - top.x) <= perf) {
            ctx.globalAlpha = 0.35;
            for (let gy0 = swY + SCH + 2; gy0 < Math.round(top.y + cam) - 2; gy0 += 4) P.p(swX, gy0, '#ffe880');
            ctx.globalAlpha = 1;
          }
          crate(ctx, P, swX - w / 2, swY + 2, w, swing * 0.7);
        }
        else { P.vl(tx, bY + 8, hY - bY - 14, '#3b3742'); P.r(tx - 2, hY - 7, 5, 3, '#3b2433'); }
        if (sawCut) {
          const sx = Math.round(sawCut.x), sy = Math.round(sawCut.y + cam), a = Math.min(1, sawCut.t / 0.24);
          ctx.globalAlpha = a * 0.72; P.r(sx - 1, sy - 3, 3, SCH + 6, '#ffd23a');
          ctx.globalAlpha = a; P.r(sx, sy - 4, 1, SCH + 8, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (phase === 'drop' && fall) crate(ctx, P, fall.x, fall.y + cam, fall.w, fall.miss && fall.hurtDone ? fall.rot : 0);
        // Абибян on the trolley, legs tucked, one hand on the lever
        const p = mp(0.5, { legs: 'tuck', pose: 'idle' }); p.eyes = { mode: 'open', look: [0, 1] };
        if (moodT > 0 && mood === 'perfect') { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
        else if (moodT > 0 && mood === 'cut') { p.eyes = { mode: 'wide', look: [0, 1], brow: 'up' }; p.mouth = 'o'; p.open = 0.67; p.ear = -1; }
        else if (moodT > 0 && mood === 'miss') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
        else if (phase === 'aim') { p.armR = [14, -34]; }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawM(ctx, p, tx, bY - 3);
        // storey counter on the left (kept cleanly below #ghud on iPhone 17)
        const pipY = ch > RH ? 51 : 20;
        for (let i = 0; i < need; i++) { const x = 6 + (i % 12) * 7, y = pipY + Math.floor(i / 12) * 7; P.r(x, y, 5, 5, '#3b2433'); P.r(x + 1, y + 1, 3, 3, i < placed ? '#ffd23a' : '#6a7484'); }
      },
      down() { if (phase !== 'aim') return; phase = 'drop'; const { swX, swY } = hookPos();
        fall = { x: swX - w / 2, y: (swY + 2) - cam, w, vy: 0, miss: false, hurtDone: false, rot: 0, vr: 0 };
        const ov = Math.min(fall.x + w, top.x + top.w) - Math.max(fall.x, top.x);
        if (ov <= 0) { fall.miss = true; fall.vr = (fall.x + w / 2 < top.x + top.w / 2) ? -3.2 : 3.2; }
        snd('whoosh'); },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowDown')) g.down(); },
      // test hooks
      st: () => ({ phase, hx, swX: hookPos().swX, fallX: fall ? fall.x : null, w, top: Object.assign({}, top), placed, need, cam, chips: chips.length, streak, n: tower.length, v, perf }),
      dropAt(x) { if (phase !== 'aim') return false; swing = 0; swingV = 0; hx = clamp(x, Math.max(18, w / 2 + 4), Math.min(RW - 18, RW - w / 2 - 4)); g.down(); return true; },
    };
    function setup(L) { const e = easeOf('stack'); w = SBW; placed = 0; need = Math.min(12, 6 + Math.floor(L / 2)); v = Math.min(150, 45 + 8 * L) * (1 - e * 0.75); perf = Math.max(1, 3 - Math.floor(L / 4)) + (e >= 0.04 ? 1 : 0); phase = 'aim'; dir = 1; hx = w / 2 + 4; pt = 0; fall = null; mood = null; moodT = 0; api.prog(0); }
    function land() {
      const x = fall.x, l = Math.max(x, top.x), r = Math.min(x + w, top.x + top.w), y = top.y - SCH;
      if (Math.abs(x - top.x) <= perf) { // perfect: snapped, nothing to saw, a bit of width back
        const nw = Math.min(SBW, top.w + 2), nx = Math.min(top.x, RW - 4 - nw); tower.push({ x: nx, w: nw, y }); top = { x: nx, w: nw, y }; streak++; mood = 'perfect'; moodT = 0.7;
        gSquish(landSq, 1.16, 0.84); api.dust(nx + nw / 2, y + cam + SCH, '#e8dcc0', 5); api.ring(nx + nw / 2, y + cam + SCH / 2, 4, 24, '#ffd23a', 0.36, 0.45);
        api.hitStop(0.038); api.shake(2.8);
        snd('crate'); flt(nx + nw / 2, 150, streak >= 2 ? 'Идеально! x' + streak : 'Идеально!'); if (streak % 3 === 0) api.bonus(1, nx + nw / 2, 140);
        api.stars(nx + nw / 2, y + cam, '#ffd23a', 6);
      } else {
        const nw = r - l; tower.push({ x: l, w: nw, y }); const cx = x < top.x ? x : r, cw = w - nw; // the overhang goes off with the saw
        chips.push({ x: cx, y, w: cw, vx: x < top.x ? -40 : 40, vy: -60, rot: 0, vr: x < top.x ? -3 : 3 });
        const cutX = x < top.x ? l : r, side = x < top.x ? -1 : 1;
        sawCut = { x: cutX, y, t: 0.24 };
        for (let i = 0; i < 4; i++) fx.spawn('spark', cutX, y + cam + rnd(1, SCH - 1), { vx: side * rnd(18, 52), vy: rnd(-50, -18), life: 0.35 });
        for (let i = 0; i < 6; i++) fx.spawn('crumb', cutX, y + cam + rnd(1, SCH - 1), { c: pick(['#c8893a', '#e0a858', '#a86a28', '#f4e6c8']), sz: pick([1, 2]), vx: side * rnd(24, 65), vy: rnd(-70, -18), g: 240, life: rnd(0.32, 0.55) });
        top = { x: l, w: nw, y }; streak = 0; mood = 'cut'; moodT = 0.6;
        gSquish(landSq, 1.12, 0.88); api.dust(l + nw / 2, y + cam + SCH, '#d8c8a8', 4); api.hitStop(0.03); api.shake(2.5);
        snd('crate'); laterSfx(60, 'saw');
      }
      w = top.w; placed++; api.prog(placed / need); phase = 'wait'; pt = 0; fall = null;
      if (placed >= need) api.levelUp();
    }
    return g;
  }

  return Stack;
});
