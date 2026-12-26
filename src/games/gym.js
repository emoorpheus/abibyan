'use strict';
MINI.register('gym', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, flt, easeOf, GS, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgDiffuse, tile, api } = M;
  // =====================================================================
  // 5) Качалка — timing meter weightlifting (burns kilos)
  // =====================================================================
  function bgGym(ch = RH) { return once('bgGym_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, flY = 236 + dy, flH = ch - flY, lampY = ch > RH ? 74 : 22;
    P.r(0, 0, RW, flY, '#5b6c88');
    for (let y = 0; y < flY; y += 12) {
      P.hl(0, y, RW, '#4e5d78');
      for (let i = (y / 12) % 2 ? 0 : 12; i < RW; i += 24) P.vl(i, y, Math.min(12, flY - y), '#4e5d78');
    }
    // Subtle overhead hanging fluorescent gym lamps
    for (const lx of [36, 108]) {
      P.vl(lx + 18, 0, lampY, '#313848');
      P.r(lx, lampY, 36, 4, '#241c2c'); P.r(lx + 1, lampY + 1, 34, 2, '#eef8ff');
    }
    // Crimson & gold "ЗАЛ" banner mounted cleanly between lamps & mirror
    const bY = lampY + 6;
    if (bY + 10 < 50 + dy) {
      P.r(68, bY, 44, 11, '#2c1824'); P.r(69, bY + 1, 42, 9, '#9e2838');
      P.hl(69, bY + 1, 42, '#f0c438'); P.hl(69, bY + 9, 42, '#c8921e');
      pxText(P, 'ЗАЛ', 90, bY + 3, '#fff6d0', 'center', { out: '#3b1620' });
    }
    // Compact wall gym timer upper right (clear of MX0)
    const tmY = ch > RH ? 74 : 22;
    if (tmY + 10 < 50 + dy + 22) {
      P.r(148, tmY - 12, 24, 10, '#1c1824'); P.r(149, tmY - 11, 22, 8, '#2b2636');
      pxText(P, '00', 160, tmY - 9, '#ff5c6c', 'center');
    }
    // Lower wall + warm wooden dado rail trim
    P.r(0, 168 + dy, RW, 68, '#414c64');
    P.r(0, 166 + dy, RW, 4, '#3b2418'); P.r(0, 166 + dy, RW, 1, '#b88860'); P.r(0, 167 + dy, RW, 2, '#8c6244'); P.r(0, 169 + dy, RW, 1, '#523828');
    P.hl(0, flY - 2, RW, '#242a3a');
    // Dark steel beveled mirror frame (exact outer coords preserved for live reflection test!)
    P.rbox(40, 50 + dy, 100, 92, ['#241c2c', '#485468', '#7888a0', '#a4b4c8']);
    for (const [rx, ry] of [[42, 52 + dy], [137, 52 + dy], [42, 139 + dy], [137, 139 + dy]]) P.p(rx, ry, '#dce8f6');
    // Side posters
    P.rbox(8, 44 + dy, 26, 34, ['#2c1824', '#b83244', '#dc4a4a', '#ff8a7a']); x.drawImage(ART.icon('barbell'), 15, 52 + dy); P.hl(12, 70 + dy, 18, '#ffd0c0'); P.hl(12, 73 + dy, 12, '#ffd0c0');
    P.rbox(8, 86 + dy, 26, 34, ['#2c1824', '#2b64ad', '#549ee6', '#9cd0ff']); x.drawImage(ART.icon('star'), 15, 94 + dy); P.hl(12, 112 + dy, 18, '#d8ecff');
    // Dumbbell rack
    P.r(6, 196 + dy, 30, 4, '#3b3742'); P.r(6, 214 + dy, 30, 4, '#3b3742'); P.vl(8, 190 + dy, 46, '#2a2630'); P.vl(33, 190 + dy, 46, '#2a2630');
    for (const [yy, c] of [[192 + dy, '#e8453c'], [210 + dy, '#3f86d8']]) for (let k = 0; k < 3; k++) { P.r(10 + k * 8, yy, 6, 4, '#241c2c'); P.r(11 + k * 8, yy + 1, 4, 2, c); }
    // Wooden chalk bucket with white chalk mound
    P.r(116, flY - 12, 13, 12, '#3b2418'); P.r(117, flY - 11, 11, 10, '#8c6244'); P.hl(117, flY - 8, 11, '#5a3a24');
    P.ell(122, flY - 12, 5, 2, '#f0f4fa'); P.hl(119, flY - 13, 6, '#ffffff');
    // Kettlebell with arched handle & floor shadow
    P.ell(140, 234 + dy, 9, 2, 'rgba(18,16,24,0.35)');
    P.r(136, 216 + dy, 8, 2, '#241c2c'); P.vl(136, 218 + dy, 4, '#241c2c'); P.vl(143, 218 + dy, 4, '#241c2c'); P.hl(137, 217 + dy, 6, '#6a7284');
    P.ell(140, 227 + dy, 8, 7, '#241c2c'); P.ell(140, 227 + dy, 7, 6, '#424858'); P.r(137, 224 + dy, 2, 2, '#7d869a'); P.p(137, 223 + dy, '#b4bed0');
    // Rubber floor tiles & lifting mat
    P.r(0, flY, RW, flH, '#32343e');
    for (let y = flY; y < ch; y += 21) P.hl(0, y, RW, '#22242c');
    for (let i = 0; i < RW; i += 30) P.vl(i, flY, flH, '#22242c');
    for (let k = 0; k < Math.round(flH * 0.8); k++) P.p(Math.floor(PX.hash(k, 1, 3) * RW), flY + 1 + Math.floor(PX.hash(k, 2, 3) * Math.max(1, flH - 2)), k % 4 ? '#444856' : '#565c6c');
    if (flH > 32) {
      const mh = Math.min(flH - 12, 96);
      P.r(24, flY + 6, 132, mh, '#222632'); P.hl(24, flY + 6, 132, '#4a5268'); P.hl(24, flY + 6 + mh - 1, 132, '#14161e');
      P.r(30, flY + 10, 120, mh - 8, '#2c3242'); P.hl(30, flY + 10, 120, '#5a647e');
      for (const [bx, by] of [[27, flY + 9], [151, flY + 9], [27, flY + mh + 2], [151, flY + mh + 2]]) P.p(bx, by, '#7a849c');
      // Rubber mat emblem moved down cleanly to flY + 52 (never behind Abibyan's ankles!)
      if (flH > 62) { P.r(68, flY + 52, 44, 2, '#9ca8be'); P.r(74, flY + 55, 32, 1, '#68748a'); }
    }
  })); }
  function gymCone(ch = RH) {
    return once('gymCone_' + ch, () => tile(RW, ch, (P, x) => {
      const dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, lampY = ch > RH ? 74 : 22, my = 268 + dy;
      const y0 = lampY + 4, y1 = my + 8;
      for (let y = y0; y < y1; y++) {
        const u = (y - y0) / Math.max(1, y1 - y0);
        const lx = Math.round(44 - u * 20), rx = Math.round(138 + u * 24);
        x.globalAlpha = 0.055 * (1 - u * 0.25);
        P.r(lx, y, rx - lx, 1, '#e8f8ff');
        const ix = Math.round(62 - u * 10), irx = Math.round(118 + u * 12);
        x.globalAlpha = 0.045 * (1 - u * 0.3);
        P.r(ix, y, irx - ix, 1, '#ffffff');
      }
      x.globalAlpha = 1;
    }));
  }
  function drawGymMirror(ctx, P, dy, fn) {
    const gx = 42, gy = 52 + dy, gw = 96, gh = 88;
    ctx.save();
    ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    P.r(gx, gy, gw, gh, '#cfe6f6');
    P.r(gx, gy, gw, 20, '#ddf0fc');
    ctx.globalAlpha = 0.50;
    fn();
    ctx.globalAlpha = 0.14;
    P.r(gx, gy, gw, gh, '#a8d4f0');
    // Edge-placed vertical specular strips (never slicing reflection face)
    ctx.globalAlpha = 0.34;
    P.r(gx + 4, gy + 4, 2, gh - 8, '#ffffff'); P.r(gx + 7, gy + 8, 1, gh - 18, '#eef8ff');
    P.r(gx + gw - 7, gy + 6, 2, gh - 14, '#ffffff');
    ctx.restore();
  }
  function Gym() {
    let reps, need, cur, prevCur1, prevCur2, dir, zoneY, zoneH, speed, phase, pt, faceT, perfect, perfStreak = 0, clanked = false, drove = false, sp = mkSpring();
    const MX0 = 158;
    const dyOf = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.6) : 0;
    const MY0 = () => 64 + Math.round(dyOf() * 0.45), MY1 = () => 236 + dyOf();
    const g = {
      snapY: 140,
      cheepsAnchor() { return { x: 46, y: 146 }; },
      cheepsApply() {
        if (phase === 'aim' && Math.abs(cur - (zoneY + zoneH / 2)) > zoneH * 1.5) {
          zoneY = clamp(zoneY + (Math.random() < 0.5 ? -12 : 12), MY0() + 4, MY1() - zoneH - 4);
        }
        api.stars(MX0 + 4, Math.round(cur), '#d8ff72', 3);
        return { pawTarget: { x: 46, y: 146 } };
      },
      init(L) { sp = mkSpring(); setup(L); }, onLevel(L) { setup(L); flt(90, 120 + dyOf(), '−0,15 кг', UI.I('scale')); },
      update(dt) {
        const y0 = MY0(), y1 = MY1();
        gSpring(sp, 1, 1, 0, dt);
        if (phase === 'aim') {
          prevCur2 = prevCur1; prevCur1 = cur;
          const gBoost = (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 1.22 : 1;
          cur += dir * speed * gBoost * dt;
          if (cur < y0) { cur = y0; dir = 1; } if (cur > y1) { cur = y1; dir = -1; }
        }
        else {
          pt += dt;
          const dy = dyOf(), my = 268 + dy;
          if (phase === 'lift' && !drove && pt >= 0.10) {
            drove = true;
            gSquish(sp, 0.86, 1.18);
            for (let k = 0; k < 4; k++) fx.spawn('puff', 122 + rnd(-4, 4), 224 + dy, { c: '#f2f6ff', r0: 1.4, r1: 3.8, vx: rnd(-18, 12), vy: rnd(-28, -10), life: 0.42, alpha: 0.72 });
          }
          if (phase === 'lift' && !clanked && pt >= 0.44) {
            clanked = true; snd('clank');
            gSquish(sp, 1.20, 0.82);
            api.hitStop(0.03); api.kick(0, 3);
            api.dust(84, my, '#ece8dc', 6);
            api.ring(84, my - 4, 4, 24, perfect ? '#ffd23a' : '#bfe6ff', 0.34, 0.48);
          }
          if (phase === 'lift' && pt > 0.58) { phase = 'aim'; if (reps >= need) api.levelUp(); }
          if (phase === 'fail' && pt > 0.65) phase = 'aim';
        }
        if (faceT > 0) faceT -= dt;
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, py0 = ch > RH ? 60 : 44, lampY = ch > RH ? 74 : 22;
        const y0 = 64 + Math.round(dy * 0.45), y1 = 236 + dy, my = 268 + dy;
        ctx.drawImage(bgGym(ch), 0, 0);
        mgDiffuse(ctx, 90, lampY + 6, 68, 34, '#e8f6ff', 0.20, { bounce: [84, my + 4, 64, 16, 0.14, '#cfe8ff'] });
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(gymCone(ch), 0, 0); ctx.restore();
        let pose = 'liftLow', shake = 0, barFlex = 0; const p = mp(1.0, { pose }); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
        if (phase === 'aim') { const br = Math.floor(M.gT * 3.2) & 3; p.bob = [0, 0.5, 1, 0.5][br]; p.hy = [0, 0, 0.5, 0][br]; }
        if (phase === 'lift') {
          const k = pt;
          if (k < 0.10) { p.pose = 'liftLow'; p.legs = 'tuck'; p.hy = 2; p.ear = -1; p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat'; }
          else if (k < 0.22) { p.pose = 'liftHigh'; p.legs = 'stand'; p.hy = -1; p.ear = 0; p.eyes = { mode: 'wide', brow: 'angry' }; p.mouth = 'o'; }
          else if (k < 0.44) {
            shake = Math.round(Math.sin(k * 65));
            barFlex = 1;
            p.pose = 'liftHigh'; p.legs = 'spread'; p.hy = -1; p.hx = shake; p.ear = 1;
            p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.sweat = 1;
          } else { p.pose = 'liftLow'; p.legs = 'stand'; p.hy = 0; p.ear = 0; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; }
        }
        if (phase === 'fail') { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; shake = Math.round(Math.sin(M.gT * 50) * 1.5); }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawGymMirror(ctx, P, dy, () => {
          const rm = SPR.get(Object.assign({}, p, { s: GS(0.62), back: 1 }), 'mirror');
          const rx = 88 + shake, ry = 148 + dy;
          ctx.drawImage(rm.cv, Math.round(rx - rm.ox), Math.round(ry - rm.oy));
          if (!api.over_ && rm.handL && rm.handR) {
            const by = Math.round(ry + rm.handR.y), plates = Math.min(4, 1 + Math.floor((api.level - 1) / 3)), pCols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'], half = 18 + (plates - 1) * 2;
            P.r(rx - half, by, half * 2, 2, '#241c2c');
            for (let k = 0; k < plates; k++) {
              const px0 = half - 1 - k * 3, ph0 = Math.max(6, 10 - k);
              P.r(rx - px0 - 2, by - (ph0 >> 1), 3, ph0, pCols[k]); P.r(rx + px0 - 1, by - (ph0 >> 1), 3, ph0, pCols[k]);
            }
          }
        });
        P.shadow(84, my, 34 * GK(1) * sp.sx, 6, 0.34);
        const sprM = drawM(ctx, p, 84 + shake, my, sp);
        if (!api.over_ && sprM.handL && sprM.handR) drawBar(ctx, P, 84 + shake + (sprM.handL.x + sprM.handR.x) / 2, my + sprM.handR.y * sp.sy + 1, Math.abs(sprM.handR.x - sprM.handL.x), barFlex);
        else drawBar(ctx, P, 84, my + 2, 30, 0);
        // Clean Bayer-free timing meter track
        const zy = Math.round(zoneY), zh = Math.round(zoneH);
        P.rbox(MX0 - 2, y0 - 6, 18, y1 - y0 + 12, ['#241c2c', '#1e1828', '#3c3648', '#524c60']);
        P.r(MX0 + 1, y0 - 3, 12, y1 - y0 + 6, '#5c1e2a');
        P.r(MX0 + 1, Math.max(y0 - 3, zy - 12), 12, Math.min(y1 + 3, zy + zh + 12) - Math.max(y0 - 3, zy - 12), '#8c4a24');
        P.r(MX0 + 1, zy, 12, zh, '#1a2c1c');
        P.r(MX0 + 2, zy + 1, 10, zh - 2, '#3ca838');
        P.hl(MX0 + 2, zy + 1, 10, '#88e870');
        const midY = Math.round(zoneY + zoneH / 2);
        P.r(MX0 + 2, midY - 2, 10, 5, '#64c83a');
        P.r(MX0 + 2, midY - 1, 10, 3, '#ffd23a');
        P.hl(MX0 + 2, midY, 10, '#fff8c0');
        P.p(MX0 + 1, midY, '#ffe066'); P.p(MX0 + 12, midY, '#ffe066');
        // Velocity ghost bars + full-width glowing needle
        const cy = Math.round(cur), inZ = phase === 'aim' && cur >= zoneY - 1 && cur <= zoneY + zoneH + 1, inP = inZ && Math.abs(cur - (zoneY + zoneH / 2)) < 3;
        if (phase === 'aim') {
          ctx.globalAlpha = 0.22; P.r(MX0 + 1, Math.round(prevCur2) - 1, 12, 2, '#d8f4ff');
          ctx.globalAlpha = 0.42; P.r(MX0 + 1, Math.round(prevCur1) - 1, 12, 2, '#e8fbff');
          ctx.globalAlpha = 1;
        }
        if (inZ) mgDiffuse(ctx, MX0 + 7, cy, 14, 10, inP ? '#ffe866' : '#88ff88', inP ? 0.48 : 0.32);
        P.r(MX0 - 5, cy - 2, 22, 5, '#241c2c');
        P.r(MX0 - 4, cy - 1, 20, 3, inP ? '#ffe066' : inZ ? '#aef898' : '#ffffff');
        P.p(MX0 - 6, cy, '#241c2c'); P.p(MX0 + 17, cy, '#241c2c');
        // Cheeps electric speed-zap beam from left bezel to needle when active
        if (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) {
          ctx.save();
          const zCol = (Math.floor(M.gT * 20) & 1) ? '#d8ff72' : '#7ee028';
          const zx0 = 46, zy0 = 146, zx1 = MX0 - 6, zy1 = cy;
          const segs = 6;
          let lx = zx0, ly = zy0;
          for (let s = 1; s <= segs; s++) {
            const u = s / segs;
            const nx = Math.round(zx0 + (zx1 - zx0) * u);
            const ny = Math.round(zy0 + (zy1 - zy0) * u + (s < segs ? Math.sin(M.gT * 42 + s * 2.1) * 5 : 0));
            P.line(lx, ly, nx, ny, zCol);
            lx = nx; ly = ny;
          }
          ctx.restore();
        }
        // Reps pips + 3-pip flame streak badge right below
        for (let i = 0; i < need; i++) { const x = 10 + (i % 10) * 8, y = py0 + Math.floor(i / 10) * 8; P.r(x, y, 6, 6, '#241c2c'); P.r(x + 1, y + 1, 4, 4, i < reps ? '#ffd04a' : '#524c60'); }
        const sRows = Math.ceil(need / 10), stY = py0 + sRows * 8 + 2, sFill = perfStreak >= 3 && perfStreak % 3 === 0 ? 3 : perfStreak % 3;
        for (let i = 0; i < 3; i++) {
          const sx = 10 + i * 7;
          P.r(sx, stY, 5, 5, '#241c2c');
          P.r(sx + 1, stY + 1, 3, 3, i < sFill ? (sFill === 3 ? '#ff8828' : '#ffd23a') : '#423c4e');
          if (i < sFill) P.p(sx + 2, stY + 1, '#fff8c8');
        }
        if (perfStreak >= 2) pxText(P, 'X' + perfStreak, 34, stY, '#ffe066', 'left', { out: '#241c2c' });
      },
      down() {
        if (phase !== 'aim') return;
        const dy = dyOf();
        if (cur >= zoneY - 1 && cur <= zoneY + zoneH + 1) {
          reps++; perfect = Math.abs(cur - (zoneY + zoneH / 2)) < 3; perfStreak = perfect ? perfStreak + 1 : 0;
          phase = 'lift'; pt = 0; clanked = false; drove = false; snd('lift');
          gSquish(sp, 1.14, 0.88);
          api.dust(84, 268 + dy, '#ece8dc', 5);
          if (perfect) {
            api.stars(84, 224 + dy, '#ffd23a', 7); api.hitStop(0.032); api.shake(3.0);
            api.popnum(116, 176 + dy, perfStreak >= 2 ? '×' + perfStreak + '!' : '+1', '#ffe066', 0.55);
            if (perfStreak > 0 && perfStreak % 3 === 0) { api.bonus(1, 60, 140 + dy); api.popnum(84, 158 + dy, '+1', '#ffd23a', 0.65); }
          } else {
            api.popnum(116, 182 + dy, '+1', '#e8fce6', 0.45);
          }
          flt(60, 150 + dy, perfect ? 'Идеально!' : '+1');
          for (let k = 0; k < 4; k++) fx.spawn('drop', 84 + rnd(-14, 14), 190 + dy, { c: '#bfe6ff', vx: rnd(-30, 30), vy: rnd(-60, -20), g: 300, life: 0.6 });
          api.prog(reps / need); newZone();
        } else { perfStreak = 0; phase = 'fail'; pt = 0; gSquish(sp, 1.22, 0.82); api.kick(0, 2.5); snd('nope'); api.hurt(); }
      },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowUp')) g.down(); },
    };
    function setup(L) { const e = easeOf('gym'); reps = 0; need = 5 + Math.floor(L / 2); speed = Math.min(380, 120 + L * 15) * (1 - e * 0.75); zoneH = Math.max(13, 48 - L * 2.4) * (1 + e * 0.9); cur = prevCur1 = prevCur2 = MY1(); dir = -1; phase = 'aim'; pt = 0; faceT = 0; clanked = false; drove = false; newZone(); api.prog(0); }
    function newZone() { zoneY = rnd(MY0() + 4, MY1() - zoneH - 4); }
    function drawBar(ctx, P, cx, y, span, flex) {
      const L = api.level, plates = Math.min(4, 1 + Math.floor((L - 1) / 3)), half = Math.max(32, span / 2 + 18);
      const icx = Math.round(cx), iy = Math.round(y), sag = (L >= 5 && flex) ? 1 : 0;
      P.r(Math.round(icx - half + 8), iy - 1, Math.round(half * 2 - 16), 3, '#241c2c');
      P.hl(Math.round(icx - half + 9), iy, Math.round(half * 2 - 18), '#c8ccd8');
      for (const sd of [-1, 1]) {
        const ox = Math.round(icx + sd * (half - 8));
        P.r(sd < 0 ? Math.round(icx - half) : ox, iy - 1 + sag, 8, 3, '#241c2c');
        P.hl(sd < 0 ? Math.round(icx - half) + 1 : ox, iy + sag, 7, '#a8b0c0');
      }
      const cols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'];
      for (const sd of [-1, 1]) {
        const clX = Math.round(icx + sd * (half - 4 - plates * 6)) - 1;
        P.r(clX, iy - 3 + sag, 3, 7, '#9ea8b8'); P.p(clX + 1, iy - 2 + sag, '#eef6ff');
        for (let k = 0; k < plates; k++) {
          const px = Math.round(icx + sd * (half - 5 - k * 6)) - 3;
          const h = 20 - k * 2, py = Math.round(iy + sag - h / 2);
          P.r(px, py, 7, h, '#241c2c');
          P.r(px + 1, py + 1, 5, h - 2, cols[k]);
          P.vl(px + 1, py + 1, h - 2, PX.shade(cols[k], 1.3));
          P.vl(px + 5, py + 1, h - 2, PX.shade(cols[k], 0.72));
          P.r(px + 2, iy + sag - 1, 3, 3, '#d8dde8'); P.p(px + 3, iy + sag, '#586070');
        }
      }
    }
    return g;
  }

  return Gym;
});
