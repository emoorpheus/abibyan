'use strict';
MINI.register('gym', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, flt, easeOf, GS, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgDiffuse, tile, api } = M;
  // =====================================================================
  // 5) Качалка — moody underground iron gym (burns kilos)
  // =====================================================================
  function bgGym(ch = RH) { return once('bgGym_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, flY = 236 + dy, flH = ch - flY, lampY = ch > RH ? 74 : 22;
    // Deep charcoal-slate industrial brick wall
    P.r(0, 0, RW, flY, '#232630');
    const brTones = ['#2c303e', '#323646', '#282c38', '#363a4a', '#2e303a'];
    for (let row = 0; row * 8 < flY; row++) {
      const y = row * 8, off = (row & 1) ? 8 : 0;
      const bh = Math.min(7, flY - y);
      if (bh <= 0) break;
      for (let col = -1; col * 16 < RW + 16; col++) {
        const bx = col * 16 + off;
        const h = PX.hash(col + 10, row + 1, 17);
        const bc = brTones[Math.floor(h * brTones.length)];
        P.r(bx, y, 15, bh, bc);
        if (bh >= 2 && h > 0.35) P.hl(bx, y, 14, h > 0.72 ? '#44495c' : '#3a3f50');
        if (bh >= 5 && h < 0.25) P.p(bx + 3 + Math.floor(h * 30), y + 3, '#1d2028');
      }
      P.hl(0, y + 7, RW, '#1a1d26');
    }
    // Side industrial steel I-beam pilasters framing the room
    for (const px0 of [0, RW - 4]) {
      P.r(px0, 0, 4, flY, '#1b1d26');
      P.vl(px0 === 0 ? 3 : px0, 0, flY, '#3a4052');
      for (let y = 16; y < flY; y += 36) P.p(px0 === 0 ? 1 : px0 + 2, y, '#5a6278');
    }
    // Overhead conduit pipe
    const pipeY = Math.max(4, lampY - 9);
    if (pipeY + 3 < lampY) {
      P.r(4, pipeY, RW - 8, 3, '#191b24');
      P.hl(4, pipeY, RW - 8, '#3f4558');
      P.hl(4, pipeY + 1, RW - 8, '#2d3240');
    }
    // Two angled industrial hanging cage lamps aimed at lifting platform
    for (const cx of [48, 132]) {
      P.vl(cx, 0, lampY - 1, '#1c1f28');
      P.vl(cx - 1, 0, lampY - 1, '#323846');
      // Lamp shade hood
      P.r(cx - 10, lampY - 2, 20, 3, '#1a1c24');
      P.r(cx - 12, lampY + 1, 24, 3, '#282c38');
      P.hl(cx - 10, lampY - 2, 20, '#50586e');
      P.hl(cx - 11, lampY + 1, 22, '#6c748a');
      // Warm glowing tungsten bulb
      P.r(cx - 6, lampY + 3, 12, 2, '#ffd26e');
      P.hl(cx - 4, lampY + 4, 8, '#fff4c8');
    }
    // Dark steel backing frame for neon "ЗАЛ" sign (glow pulsed dynamically in render)
    const bY = lampY + 6;
    if (bY + 11 < 50 + dy) {
      P.rbox(67, bY - 1, 46, 13, ['#14121c', '#1e1622', '#2e2230', '#443242']);
      for (const [rx, ry] of [[69, bY + 1], [110, bY + 1], [69, bY + 9], [110, bY + 9]]) P.p(rx, ry, '#6e5c72');
      pxText(P, 'ЗАЛ', 90, bY + 2, '#ff6884', 'center', { font: '57', out: '#3a1020' });
    }
    // Compact red LED wall rep counter bezel (upper right, clear of Dynamic Island & mirror)
    const tmY = ch > RH ? 74 : 22;
    if (tmY + 2 < 50 + dy + 22) {
      P.rbox(144, tmY - 12, 28, 12, ['#14121c', '#1b1822', '#343040', '#4e485c']);
      P.r(146, tmY - 10, 24, 8, '#10080c');
      P.hl(146, tmY - 10, 24, '#24121a');
    }
    // Lower reinforced concrete/steel wainscoting + warm oak dado rail
    P.r(0, 168 + dy, RW, 68, '#1f222d');
    for (let i = 10; i < RW; i += 20) {
      P.vl(i, 170 + dy, 64, '#181a24');
      P.vl(i + 1, 170 + dy, 64, '#2a2e3c');
    }
    P.r(0, 166 + dy, RW, 4, '#2e1c14');
    P.r(0, 166 + dy, RW, 1, '#c49266');
    P.r(0, 167 + dy, RW, 2, '#7e5436');
    P.r(0, 169 + dy, RW, 1, '#3e2618');
    P.hl(0, flY - 2, RW, '#14161e');
    P.hl(0, flY - 1, RW, '#3a4052');
    // Bevelled chrome wall mirror frame (exact outer coords preserved for live reflection)
    P.rbox(40, 50 + dy, 100, 92, ['#161822', '#3c4454', '#7e8ca2', '#c8d6e8']);
    P.hl(42, 51 + dy, 96, '#e4eefc');
    P.vl(41, 52 + dy, 88, '#a4b4ca');
    for (const [rx, ry] of [[42, 52 + dy], [137, 52 + dy], [42, 139 + dy], [137, 139 + dy]]) P.p(rx, ry, '#eef6ff');
    // Side motivational pixel posters
    P.rbox(8, 44 + dy, 26, 34, ['#18121c', '#982636', '#c83a48', '#ff8678']);
    x.drawImage(ART.icon('barbell'), 15, 52 + dy);
    P.hl(12, 70 + dy, 18, '#ffd4c4'); P.hl(12, 73 + dy, 12, '#ffbaa8');
    P.rbox(8, 86 + dy, 26, 34, ['#18121c', '#1f4f8e', '#3e84d0', '#8cc4ff']);
    x.drawImage(ART.icon('star'), 15, 94 + dy);
    P.hl(12, 112 + dy, 18, '#d4e8ff'); P.hl(12, 115 + dy, 14, '#a4ccff');
    // Loaded iron dumbbell & bumper plate rack (left side)
    P.r(6, 196 + dy, 30, 4, '#2c2934'); P.r(6, 214 + dy, 30, 4, '#2c2934');
    P.hl(6, 196 + dy, 30, '#5a5e70'); P.hl(6, 214 + dy, 30, '#5a5e70');
    P.vl(8, 190 + dy, 46, '#1c1a24'); P.vl(33, 190 + dy, 46, '#1c1a24');
    P.vl(9, 190 + dy, 45, '#464a5c'); P.vl(34, 190 + dy, 45, '#464a5c');
    for (const [yy, c, hi] of [[192 + dy, '#e8453c', '#ff8a7a'], [210 + dy, '#3f86d8', '#8cc8ff']]) {
      for (let k = 0; k < 3; k++) {
        P.r(10 + k * 8, yy, 6, 4, '#18141e');
        P.r(11 + k * 8, yy + 1, 4, 2, c);
        P.hl(11 + k * 8, yy + 1, 3, hi);
      }
    }
    // Stacked leaning bumper plates at rack base
    P.r(9, flY - 12, 6, 12, '#181620'); P.r(10, flY - 11, 4, 10, '#e8453c'); P.vl(10, flY - 10, 8, '#ff8070');
    P.r(16, flY - 10, 5, 10, '#181620'); P.r(17, flY - 9, 3, 8, '#f0b830'); P.vl(17, flY - 8, 6, '#ffe888');
    // Iron-banded wooden chalk bucket with white chalk mound & spilled dust
    P.r(116, flY - 12, 13, 12, '#2a1a12');
    P.r(117, flY - 11, 11, 10, '#8c5e3c');
    P.vl(117, flY - 11, 10, '#b07c54');
    P.hl(117, flY - 8, 11, '#3c4252'); P.hl(117, flY - 4, 11, '#3c4252');
    P.ell(122, flY - 12, 5, 2, '#e8f0fa'); P.hl(119, flY - 13, 6, '#ffffff');
    // Spilled chalk flecks on floor beside bucket
    for (const [cx, cy] of [[113, flY + 2], [115, flY + 3], [129, flY + 1], [126, flY + 4], [119, flY + 3]]) P.p(cx, cy, '#dce4f0');
    // Cast-iron kettlebell with arched handle & floor shadow
    P.ell(140, 234 + dy, 9, 2, 'rgba(12,10,18,0.45)');
    P.r(136, 216 + dy, 8, 2, '#1a1822'); P.vl(136, 218 + dy, 4, '#1a1822'); P.vl(143, 218 + dy, 4, '#1a1822'); P.hl(137, 217 + dy, 6, '#768096');
    P.ell(140, 227 + dy, 8, 7, '#181620'); P.ell(140, 227 + dy, 7, 6, '#3b4252');
    P.r(137, 224 + dy, 2, 2, '#8a96ac'); P.p(137, 223 + dy, '#ced8e8');
    // Dark textured rubber floor tiles
    P.r(0, flY, RW, flH, '#252730');
    for (let y = flY; y < ch; y += 21) P.hl(0, y, RW, '#191b22');
    for (let i = 0; i < RW; i += 30) P.vl(i, flY, flH, '#191b22');
    for (let k = 0; k < Math.round(flH * 0.9); k++) {
      P.p(Math.floor(PX.hash(k, 1, 3) * RW), flY + 1 + Math.floor(PX.hash(k, 2, 3) * Math.max(1, flH - 2)), k % 5 ? '#323644' : '#424758');
    }
    // Raised Olympic oak-and-rubber lifting platform
    if (flH > 32) {
      const mh = Math.min(flH - 12, 96);
      P.r(24, flY + 6, 132, mh, '#181a24');
      P.hl(24, flY + 6, 132, '#4a5268');
      P.hl(24, flY + 6 + mh - 1, 132, '#0e1016');
      // Left & right dark rubber drop zones
      P.r(30, flY + 10, 120, mh - 8, '#232836');
      P.hl(30, flY + 10, 120, '#4e5870');
      // Center warm oak hardwood strip for high figure-to-ground contrast
      const wx = 58, ww = 64, wy = flY + 10, wh = mh - 8;
      P.r(wx, wy, ww, wh, '#4a3222');
      for (let px = wx + 8; px < wx + ww; px += 8) {
        P.vl(px, wy, wh, '#342014');
        P.vl(px + 1, wy, wh, '#5a3d2a');
      }
      // Subtle wood plank grain knots & warm top bevel
      for (let k = 0; k < 14; k++) {
        const gx = wx + 2 + Math.floor(PX.hash(k, 3, 29) * (ww - 6));
        const gy = wy + 4 + Math.floor(PX.hash(k, 7, 29) * Math.max(2, wh - 8));
        P.hl(gx, gy, 3 + (k & 1), k % 3 === 0 ? '#684730' : '#3a2418');
      }
      P.hl(wx, wy, ww, '#b88658');
      P.hl(wx, wy + 1, ww, '#8c6444');
      P.vl(wx, wy, wh, '#7e5538');
      P.vl(wx + ww - 1, wy, wh, '#2a1a10');
      // Subtle steel trim brackets on platform corners
      for (const [bx, by] of [[27, flY + 9], [151, flY + 9], [27, flY + mh + 2], [151, flY + mh + 2]]) P.p(bx, by, '#8c98b0');
      if (flH > 62) {
        P.r(68, flY + 52, 44, 2, '#6c4c34');
        P.r(74, flY + 55, 32, 1, '#3c281c');
      }
    }
  })); }
  const GYM_DUST = [];
  for (let i = 0; i < 18; i++) {
    GYM_DUST.push({
      x: 20 + ((i * 37) % 140),
      y0: (i * 53) % 210,
      spd: 4 + (i % 5) * 1.4,
      amp: 2 + (i % 4),
      ph: i * 1.73,
      sz: (i % 5 === 0) ? 2 : 1,
      tw: i * 2.31
    });
  }
  // Pre-allocated offscreen mirror buffer (96x88) — zero vector path clipping
  let _mirrorBuf = null, _mirrorCtx = null, _mirrorP = null;
  function getMirrorBuf(gw, gh) {
    if (!_mirrorBuf || _mirrorBuf.width !== gw || _mirrorBuf.height !== gh) {
      _mirrorBuf = PX.canvas(gw, gh);
      _mirrorCtx = _mirrorBuf.getContext('2d');
      _mirrorCtx.imageSmoothingEnabled = false;
      _mirrorP = Painter(_mirrorCtx);
    }
    return { cv: _mirrorBuf, ctx: _mirrorCtx, P: _mirrorP };
  }
  function drawGymMirror(ctx, P, dy, fn) {
    const gx = 42, gy = 52 + dy, gw = 96, gh = 88;
    const mb = getMirrorBuf(gw, gh);
    const mc = mb.ctx, mP = mb.P;
    mc.save();
    mc.globalAlpha = 1;
    mc.clearRect(0, 0, gw, gh);
    // Deep smoked-chrome underground gym mirror tint
    mP.r(0, 0, gw, gh, '#1e2a38');
    mP.r(0, 0, gw, 22, '#283648');
    mP.r(0, 58, gw, 30, '#18222e');
    mP.hl(0, 58, gw, '#36465a');
    mc.globalAlpha = 0.72;
    mc.save();
    mc.translate(-gx, -gy);
    fn(mc, mP);
    mc.restore();
    // Subtle cool specular wash
    mc.globalAlpha = 0.10;
    mP.r(0, 0, gw, gh, '#98c8ee');
    // Edge-placed bevel specular strips (never slicing reflection face)
    mc.globalAlpha = 0.28;
    mP.r(3, 3, 2, gh - 6, '#eef8ff');
    mP.r(6, 7, 1, gh - 16, '#c8e4fa');
    mP.r(gw - 6, 5, 2, gh - 12, '#eef8ff');
    mc.restore();
    ctx.drawImage(mb.cv, gx, gy);
  }
  function Gym() {
    let reps, need, cur, prevCur1, prevCur2, dir, zoneY, zoneH, speed, phase, pt, faceT, perfect, perfStreak = 0, clanked = false, drove = false, dropped = false, chalkT = 0, rattleT = 0, aimEase = 0, cheepsModeIdx = 0, clawT = 0, oliveSide = 0, bonkZoneBonus = 0, cheepsBoostSuppressed = false, sp = mkSpring();
    const MX0 = 158;
    const dyOf = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.6) : 0;
    const MY0 = () => 64 + Math.round(dyOf() * 0.45), MY1 = () => 236 + dyOf();
    const perfRad = () => Math.max(3.5, Math.min(6, zoneH * 0.22));
    const safeIdx = (i, n) => ((i % n) + n) % n;
    const plateCols = (L, streak) => {
      const sL = Math.max(1, L || 1);
      if (streak >= 5 || sL >= 9) return ['#ffd23a', '#44f0d8', '#ff5478', '#fff098'];
      if (streak >= 3 || sL >= 6) return ['#ffd23a', '#e8453c', '#3f86d8', '#78f078'];
      return ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'];
    };
    const g = {
      snapY: 140,
      cheepsAnchor() { return { x: 46, y: 146 }; },
      cheepsApply(ev) {
        const mode = (ev && typeof ev.mode === 'number') ? (ev.mode % 3) : (cheepsModeIdx++ % 3);
        const dy = dyOf();
        if (mode === 0) {
          cheepsBoostSuppressed = false;
          api.stars(MX0 + 4, Math.round(cur), '#d8ff72', 4);
          return { pawTarget: { x: 46, y: 146 } };
        }
        if (mode === 1) {
          clawT = 1.6;
          if (phase === 'aim') {
            zoneY = clamp(zoneY + ((ev && ev.side > 0) ? 12 : -12), MY0() + 4, MY1() - zoneH - 4);
          }
          api.stars(MX0 + 6, Math.round(zoneY + zoneH / 2), '#ff8866', 4);
          return { pawTarget: { x: MX0 + 6, y: Math.round(zoneY + zoneH / 2) } };
        }
        oliveSide = (ev && ev.side > 0) ? 1 : -1;
        api.stars(84 + oliveSide * 38, 224 + dy, '#8cf038', 4);
        snd('cheeps_splat');
        return { pawTarget: { x: 84 + oliveSide * 38, y: 224 + dy } };
      },
      cheepsBonked() {
        const dy = dyOf();
        cheepsBoostSuppressed = true;
        clawT = 0;
        if (oliveSide) {
          const ox = 84 + oliveSide * 38;
          for (let k = 0; k < 4; k++) fx.spawn('drop', ox + rnd(-4, 4), 224 + dy, { c: k % 2 ? '#8cf038' : '#4a7a18', vx: oliveSide * rnd(16, 40), vy: rnd(-42, -16), g: 280, life: 0.5 });
          oliveSide = 0;
        }
        if (bonkZoneBonus < 4) {
          const add = 4 - bonkZoneBonus;
          bonkZoneBonus += add;
          zoneH = Math.min(MY1() - MY0() - 16, zoneH + add);
          zoneY = clamp(zoneY - add / 2, MY0() + 4, MY1() - zoneH - 4);
        }
      },
      init(L) { sp = mkSpring(); setup(L); }, onLevel(L) { if (L > 1 && L % 3 === 1) api.heal(); setup(L); flt(90, 120 + dyOf(), '−0,15 кг', UI.I('scale')); },
      update(dt) {
        const y0 = MY0(), y1 = MY1();
        gSpring(sp, 1, 1, 0, dt);
        if (rattleT > 0) rattleT = Math.max(0, rattleT - dt);
        if (clawT > 0) clawT = Math.max(0, clawT - dt);
        // Subtle idle chalk puff rising from bucket
        chalkT -= dt;
        if (chalkT <= 0 && !M.quiet) {
          chalkT = rnd(1.4, 2.6);
          fx.spawn('puff', 122 + rnd(-3, 3), 224 + dyOf(), { c: '#eef4ff', r0: 1.0, r1: 3.0, vx: rnd(-4, 4), vy: rnd(-14, -7), life: 0.7, alpha: 0.42 });
        }
        if (phase === 'aim') {
          prevCur2 = prevCur1; prevCur1 = cur;
          const gBoost = (!M.quiet && !api.duel && !cheepsBoostSuppressed && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 1.22 : 1;
          let easeMul = 1;
          if (aimEase > 0) {
            easeMul = 0.45 + 0.55 * (1 - aimEase / 0.20);
            aimEase = Math.max(0, aimEase - dt);
          }
          cur += dir * speed * gBoost * easeMul * dt;
          if (cur < y0) { cur = y0; dir = 1; } if (cur > y1) { cur = y1; dir = -1; }
        }
        else {
          pt += dt;
          const dy = dyOf(), my = 268 + dy;
          if (phase === 'lift' && !drove && pt >= 0.12) {
            drove = true;
            gSquish(sp, 0.84, 1.22);
            // Chalk cloud & wide flying sweat arcs during trembling strain drive
            for (let k = 0; k < 6; k++) fx.spawn('puff', 122 + rnd(-4, 4), 224 + dy, { c: '#f4f8ff', r0: 1.4, r1: 4.2, vx: rnd(-20, 14), vy: rnd(-32, -10), life: 0.48, alpha: 0.74 });
            for (let sd of [-1, 1]) {
              for (let k = 0; k < 2; k++) fx.spawn('drop', 84 + sd * (10 + k * 2), my - 46 + k * 2, { c: k === 0 ? '#d8f2ff' : '#8fd0ff', vx: sd * rnd(26, 48), vy: rnd(-58, -32), g: 290, life: 0.58 });
            }
          }
          if (phase === 'lift' && !clanked && pt >= 0.34) {
            clanked = true; rattleT = 0.28; snd('clank');
            gSquish(sp, perfect ? 1.26 : 1.20, perfect ? 0.76 : 0.82);
            api.hitStop(perfect ? 0.045 : 0.025);
            api.kick(0, perfect ? 3.8 : 2.6);
            if (perfect) api.shake(3.4);
            api.dust(84, my, '#ece4d0', perfect ? 9 : 6);
            api.ring(84, my - 4, 4, perfect ? 34 : 24, perfect ? '#ffd23a' : '#bfe6ff', 0.36, 0.48);
            // Blazing golden-cyan triumph burst behind locked-out barbell
            const burstN = perfect || perfStreak >= 3 ? 10 : 5;
            for (let k = 0; k < burstN; k++) {
              fx.spawn('spark', 84 + rnd(-26, 26), my - 58 + rnd(-6, 4), { vx: rnd(-62, 62), vy: rnd(-68, -18), g: 150, life: 0.44, c: k % 3 === 0 ? '#66fff0' : k % 2 ? '#fff6be' : '#ffae30' });
            }
            if (perfect) api.stars(84, my - 56, '#ffd23a', 10);
          }
          // Phase 4: weighty barbell drop slams the oak platform with floor dust cloud
          if (phase === 'lift' && !dropped && pt >= 0.54) {
            dropped = true; rattleT = Math.max(rattleT, 0.14);
            gSquish(sp, 1.15, 0.86);
            api.kick(0, 1.8);
            api.dust(84, my, '#ece4d0', 7);
            for (let sd of [-1, 1]) {
              fx.spawn('puff', 84 + sd * 26, my - 2, { c: '#e8e0cc', r0: 1.8, r1: 5.5, vx: sd * rnd(12, 22), vy: rnd(-12, -5), life: 0.52, alpha: 0.65 });
            }
          }
          if (phase === 'lift' && pt > 0.66) { phase = 'aim'; aimEase = 0.20; if (reps >= need) api.levelUp(); }
          if (phase === 'fail' && pt > 0.65) phase = 'aim';
        }
        if (faceT > 0) faceT -= dt;
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, py0 = ch > RH ? 60 : 44, lampY = ch > RH ? 74 : 22;
        const y0 = 64 + Math.round(dy * 0.45), y1 = 236 + dy, my = 268 + dy;
        ctx.drawImage(bgGym(ch), 0, 0);
        // Silky warm golden tungsten spotlight pools & oak platform bounce light
        mgDiffuse(ctx, 48, lampY + 6, 42, 26, '#ffe2a4', 0.28, { bounce: [62, lampY + 58, 36, 44, 0.11, '#ffd480'] });
        mgDiffuse(ctx, 132, lampY + 6, 42, 26, '#ffe2a4', 0.28, { bounce: [118, lampY + 58, 36, 44, 0.11, '#ffd480'] });
        mgDiffuse(ctx, 48, lampY + 4, 18, 10, '#fff4cc', 0.34);
        mgDiffuse(ctx, 132, lampY + 4, 18, 10, '#fff4cc', 0.34);
        mgDiffuse(ctx, 84, my + 2, 68, 20, '#ffd488', 0.26, { bounce: [84, my - 26, 38, 32, 0.16, '#ffe8b8'] });
        // Warm animated rim-light bounce shimmer on the oak platform & steel drop plates
        const rimPulse = 0.22 + 0.05 * Math.sin(M.gT * 2.4);
        ctx.save();
        ctx.globalAlpha = rimPulse;
        P.hl(58, 246 + dy, 64, '#ffe8b0');
        ctx.globalAlpha = rimPulse * 0.6;
        P.hl(64, 247 + dy, 52, '#ffd078');
        ctx.globalAlpha = rimPulse * 0.45;
        P.hl(30, 246 + dy, 28, '#9cb4d4');
        P.hl(122, 246 + dy, 28, '#9cb4d4');
        ctx.restore();
        // Living lit white chalk-dust motes drifting through the golden spotlight cones
        {
          const beamTop = lampY + 6, beamH = Math.max(120, my - beamTop + 6);
          ctx.save();
          for (let i = 0; i < GYM_DUST.length; i++) {
            const m = GYM_DUST[i];
            const myp = beamTop + ((m.y0 + M.gT * m.spd) % beamH);
            const mxp = Math.round(m.x + Math.sin(M.gT * 0.85 + m.ph) * m.amp);
            const u = (myp - beamTop) / beamH;
            const lcx = 48 + u * 30, rcx = 132 - u * 40, hw = 10 + u * 40;
            const inBeam = Math.abs(mxp - lcx) < hw || Math.abs(mxp - rcx) < hw;
            const tw = 0.65 + 0.35 * Math.sin(M.gT * 4.5 + m.tw);
            if (inBeam) {
              ctx.globalAlpha = 0.62 * tw;
              P.r(mxp, Math.round(myp), m.sz, m.sz, '#fffdf0');
              if (m.sz > 1 && tw > 0.88) { ctx.globalAlpha = 0.30; P.p(mxp + 2, Math.round(myp), '#ffe6a4'); }
            } else {
              ctx.globalAlpha = 0.20 * tw;
              P.p(mxp, Math.round(myp), '#b8c4d8');
            }
          }
          ctx.restore();
        }
        // Crisp animated double-tube neon "ЗАЛ" bloom pulse with electric micro-flicker
        const bY = lampY + 6;
        if (bY + 11 < 50 + dy) {
          const hot = perfStreak >= 3;
          const flick = Math.sin(M.gT * 19) * Math.sin(M.gT * 7.3) > -0.84;
          const neonPulse = (hot ? 0.34 : 0.22) + 0.10 * Math.sin(M.gT * 4.6) + (flick ? 0.05 : -0.06);
          mgDiffuse(ctx, 90, bY + 5, hot ? 34 : 30, 11, hot ? '#ff5890' : '#ff406c', Math.max(0.10, neonPulse));
          if (hot) mgDiffuse(ctx, 90, bY + 5, 22, 7, '#ffe088', 0.18 + 0.08 * Math.sin(M.gT * 9));
          pxText(P, 'ЗАЛ', 90, bY + 2, flick ? (hot ? '#ffe0ec' : '#ff98b4') : '#d83862', 'center', { font: '57', out: '#3a0e20' });
        }
        // Crisp red LED rep counter display
        const tmY = ch > RH ? 74 : 22;
        if (tmY + 2 < 50 + dy + 22) {
          const repStr = (reps < 10 ? '0' : '') + Math.min(99, reps);
          mgDiffuse(ctx, 158, tmY - 6, 16, 8, '#ff344c', 0.16 + (phase === 'lift' ? 0.18 : 0));
          pxText(P, repStr, 158, tmY - 9, '#ff4c60', 'center');
        }
        // Hilarious Disney 4-phase lift kinematics pose selection
        let pose = 'liftLow', shake = 0, barFlex = 0, strainLv = 0, triumph = false;
        const p = mp(1.0, { pose }); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
        if (phase === 'aim') { const br = Math.floor(M.gT * 3.2) & 3; p.bob = [0, 0.5, 1, 0.5][br]; p.hy = [0, 0, 0.5, 0][br]; }
        if (phase === 'lift') {
          const k = pt;
          if (k < 0.12) {
            // Phase 1: Deep crouch grip & comedic anticipation
            p.pose = 'liftLow'; p.legs = 'tuck'; p.bob = 3; p.hy = 3; p.ear = -1;
            p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat';
            strainLv = 1;
          } else if (k < 0.34) {
            // Phase 2: Trembling red/blush-cheeked strain drive with flexing steel bar
            shake = Math.round(Math.sin(k * 86) * (1.2 + Math.sin(k * 20) * 0.6));
            barFlex = 1 + ((api.level || 1) >= 6 ? 1 : 0);
            strainLv = 2;
            p.pose = 'liftHigh'; p.legs = 'spread'; p.hy = -1; p.hx = shake; p.ear = 0;
            p.eyes = { mode: 'wide', brow: 'angry' }; p.mouth = 'o'; p.sweat = 1;
          } else if (k < 0.50) {
            // Phase 3: Explosive overhead lock-out with roaring triumph
            triumph = true;
            p.pose = 'liftHigh'; p.legs = 'stand'; p.hy = -3; p.ear = 1;
            p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.sweat = 1;
          } else {
            // Phase 4: Weighty barbell drop & athletic settle
            const dropImpact = k >= 0.52 && k < 0.58;
            p.pose = 'liftLow'; p.legs = dropImpact ? 'tuck' : 'stand'; p.bob = dropImpact ? 2 : 0; p.hy = dropImpact ? 2 : 0; p.ear = dropImpact ? -1 : 0;
            p.eyes = { mode: 'happy' }; p.mouth = 'smile';
          }
        }
        if (phase === 'fail') { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; strainLv = 1; shake = Math.round(Math.sin(M.gT * 50) * 1.5); }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; strainLv = 0; }
        const safeL = Math.max(1, api.level || 1);
        const auraHot = (perfStreak >= 3 || triumph) && !api.over_;
        const auraCyan = perfStreak >= 5 || (triumph && perfect);
        // Live bevelled mirror reflection (pure offscreen pixel blit)
        drawGymMirror(ctx, P, dy, (mc, mP) => {
          const rm = SPR.get(Object.assign({}, p, { s: GS(0.62), back: 1 }), 'mirror');
          const rx = 88 + shake, ry = 148 + dy;
          if (auraHot) {
            const mpulse = 0.5 + 0.5 * Math.sin(M.gT * 16);
            mc.save();
            mc.globalCompositeOperation = 'lighter';
            mc.globalAlpha = 0.34 + mpulse * 0.16;
            mP.ell(rx, ry - 18, 16 + Math.round(mpulse * 3), 20 + Math.round(mpulse * 4), auraCyan ? '#44f0d8' : '#ff9828');
            mc.globalAlpha = 0.28 + mpulse * 0.12;
            mP.ell(rx, ry - 20, 10, 14, auraCyan ? '#c8fff8' : '#ffe478');
            mc.restore();
          }
          mc.drawImage(rm.cv, Math.round(rx - rm.ox), Math.round(ry - rm.oy));
          if (!api.over_ && rm.handL && rm.handR) {
            const by = Math.round(ry + rm.handR.y);
            const sagM = barFlex > 0 ? 1 : 0;
            const plates = Math.min(4, 1 + Math.floor((safeL - 1) / 3) + (perfStreak >= 3 ? 1 : 0));
            const pCols = plateCols(safeL, perfStreak);
            const half = 18 + (plates - 1) * 2;
            mP.r(rx - half + 4, by, (half - 4) * 2, 2, '#1e202c');
            mP.r(rx - half, by + sagM, 5, 2, '#1e202c');
            mP.r(rx + half - 5, by + sagM, 5, 2, '#1e202c');
            for (let k = 0; k < plates; k++) {
              const px0 = half - 1 - k * 3, ph0 = Math.max(6, 11 - k + Math.min(2, Math.floor(safeL / 4)));
              const pc = pCols[safeIdx(k, pCols.length)];
              mP.r(rx - px0 - 2, by + sagM - (ph0 >> 1), 3, ph0, pc);
              mP.r(rx + px0 - 1, by + sagM - (ph0 >> 1), 3, ph0, pc);
            }
          }
        });
        // Blazing Golden-Cyan ПАМП Flames rising behind Abibyan (streak x3+ or explosive lock-out)
        if (auraHot) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const pulse = 0.5 + 0.5 * Math.sin(M.gT * 15);
          const aCol = auraCyan ? '#44f0d8' : '#ff9828';
          const bCol = auraCyan ? '#ffd23a' : '#ffe066';
          const coreCol = auraCyan ? '#e4fffb' : '#fff4c2';
          ctx.globalAlpha = (triumph ? 0.30 : 0.22) + pulse * 0.14;
          P.ell(84, my - 26, 23 + Math.round(pulse * 5), 30 + Math.round(pulse * 6), aCol);
          ctx.globalAlpha = (triumph ? 0.26 : 0.18) + pulse * 0.10;
          P.ell(84, my - 30, 15 + Math.round(pulse * 3), 22 + Math.round(pulse * 4), bCol);
          // Rising layered pixel flame tongues (gold-cyan dual-tone)
          ctx.globalAlpha = 0.72;
          const nFl = triumph ? 10 : 7;
          for (let i = 0; i < nFl; i++) {
            const u = ((M.gT * (triumph ? 3.2 : 2.5) + i * (1 / nFl)) % 1);
            const ax = 84 + Math.round(Math.sin(i * 2.7 + M.gT * 7) * (triumph ? 22 : 18));
            const ay = my - 4 - Math.round(u * (triumph ? 66 : 56));
            const fh = u < 0.45 ? 5 : 3;
            P.r(ax, ay, 2, fh, u < 0.32 ? coreCol : (i % 2 === 0 ? bCol : aCol));
            if (u < 0.5) P.p(ax, ay - 1, coreCol);
          }
          ctx.restore();
          mgDiffuse(ctx, 84, my - 28, 32, 36, aCol, (triumph ? 0.28 : 0.22) + pulse * 0.10);
        }
        // Subtle warm rim glow behind Abibyan for crisp silhouette separation
        mgDiffuse(ctx, 84, my - 24, 24, 26, '#ffe0a8', 0.15);
        P.shadow(84, my, 36 * GK(1) * sp.sx, 6, 0.44);
        const sprM = drawM(ctx, p, 84 + shake, my, sp);
        // Comedic crimson blush cheeks & anime vein-pop mark during deep crouch / heavy strain
        if (strainLv > 0 && !api.over_) {
          const bx = 84 + shake, by = my - 30 + (strainLv === 1 ? 3 : 0);
          ctx.save();
          ctx.globalAlpha = strainLv === 2 ? 0.72 : 0.48;
          P.r(bx - 11, by, 4, 2, '#ff4864');
          P.r(bx + 7, by, 4, 2, '#ff4864');
          if (strainLv === 2) {
            ctx.globalAlpha = 0.90;
            const vx = bx + 11, vy = by - 14 + (Math.floor(M.gT * 24) & 1);
            // Crisp tiny pulsing pixel strain cross
            P.p(vx, vy - 2, '#ff4864'); P.p(vx, vy + 2, '#ff4864');
            P.p(vx - 2, vy, '#ff4864'); P.p(vx + 2, vy, '#ff4864');
            P.p(vx - 1, vy - 1, '#fff0f4'); P.p(vx + 1, vy - 1, '#fff0f4');
            P.p(vx - 1, vy + 1, '#fff0f4'); P.p(vx + 1, vy + 1, '#fff0f4');
          }
          ctx.restore();
        }
        const rattleY = rattleT > 0 ? Math.round(Math.sin(rattleT * 95) * 1.8) : 0;
        if (!api.over_ && sprM.handL && sprM.handR) {
          drawBar(ctx, P, 84 + shake + (sprM.handL.x + sprM.handR.x) / 2, my + sprM.handR.y * sp.sy + 1 + rattleY, Math.abs(sprM.handR.x - sprM.handL.x), barFlex, rattleT > 0 || triumph);
        } else {
          drawBar(ctx, P, 84, my + 2, 30, 0, false);
        }
        // Crisp metallic timing gauge bezel & vivid safe/gold crit track
        const zy = Math.round(zoneY), zh = Math.round(zoneH);
        P.rbox(MX0 - 2, y0 - 6, 18, y1 - y0 + 12, ['#14121c', '#1c1a26', '#42465a', '#6e768e']);
        P.hl(MX0 - 1, y0 - 5, 16, '#8c96ae');
        for (const [rx, ry] of [[MX0, y0 - 4], [MX0 + 13, y0 - 4], [MX0, y1 + 3], [MX0 + 13, y1 + 3]]) P.p(rx, ry, '#b8c4da');
        // Deep danger track + amber transition + vivid green safe zone
        P.r(MX0 + 1, y0 - 3, 12, y1 - y0 + 6, '#481420');
        const amb0 = Math.max(y0 - 3, zy - 10), amb1 = Math.min(y1 + 3, zy + zh + 10);
        P.r(MX0 + 1, amb0, 12, amb1 - amb0, '#8a4a1a');
        P.r(MX0 + 1, zy, 12, zh, '#143018');
        P.r(MX0 + 2, zy + 1, 10, zh - 2, '#2ac848');
        P.hl(MX0 + 2, zy + 1, 10, '#86ff92');
        P.vl(MX0 + 2, zy + 1, zh - 2, '#58e870');
        // Gleaming gold crit core with subtle pulse
        const midY = Math.round(zoneY + zoneH / 2);
        const critHi = (Math.floor(M.gT * 8) & 1) ? '#fffad0' : '#ffe878';
        P.r(MX0 + 2, midY - 2, 10, 5, '#78e044');
        P.r(MX0 + 2, midY - 1, 10, 3, '#ffd23a');
        P.hl(MX0 + 2, midY, 10, critHi);
        P.p(MX0 + 1, midY, '#ffe066'); P.p(MX0 + 12, midY, '#ffe066');
        // Velocity ghost bars + wide glowing metallic needle
        const cy = Math.round(cur), inZ = phase === 'aim' && cur >= zoneY - 1 && cur <= zoneY + zoneH + 1, inP = inZ && Math.abs(cur - (zoneY + zoneH / 2)) <= perfRad();
        if (phase === 'aim') {
          ctx.globalAlpha = 0.22; P.r(MX0 + 1, Math.round(prevCur2) - 1, 12, 2, '#d8f4ff');
          ctx.globalAlpha = 0.44; P.r(MX0 + 1, Math.round(prevCur1) - 1, 12, 2, '#e8fbff');
          ctx.globalAlpha = 1;
        }
        if (inZ) mgDiffuse(ctx, MX0 + 7, cy, 16, 11, inP ? '#ffe866' : '#64ff78', inP ? 0.54 : 0.36);
        P.r(MX0 - 5, cy - 2, 22, 5, '#14121c');
        P.r(MX0 - 4, cy - 1, 20, 3, inP ? '#ffe066' : inZ ? '#9cff88' : '#eef6ff');
        P.hl(MX0 - 4, cy - 1, 20, inP ? '#fffce0' : '#ffffff');
        P.p(MX0 - 6, cy, '#14121c'); P.p(MX0 + 17, cy, '#14121c');
        // Cheeps claw marks on gauge when mode 1 slides the zone
        if (clawT > 0) {
          const ca = Math.min(1, clawT / 0.5);
          ctx.save();
          ctx.globalAlpha = ca * 0.9;
          for (let k = 0; k < 3; k++) {
            const sx = MX0 + 2 + k * 4;
            P.line(sx, zy - 2, sx + 2, zy + 8, '#d8ff72');
            P.line(sx + 1, zy - 2, sx + 3, zy + 8, '#4a8c18');
          }
          ctx.restore();
        }
        // Cheeps electric speed-zap beam from left bezel to needle when active (L6+)
        if (!M.quiet && !api.duel && !cheepsBoostSuppressed && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) {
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
        // Reps pips + 3-pip flame streak / ПАМП badge right below
        for (let i = 0; i < need; i++) {
          const x = 10 + (i % 10) * 8, y = py0 + Math.floor(i / 10) * 8;
          P.r(x, y, 6, 6, '#14121c');
          P.r(x + 1, y + 1, 4, 4, i < reps ? '#ffd04a' : '#3a3c4e');
          if (i < reps) P.p(x + 1, y + 1, '#fff6c0');
        }
        const sRows = Math.ceil(need / 10), stY = py0 + sRows * 8 + 2, sFill = perfStreak >= 3 && perfStreak % 3 === 0 ? 3 : perfStreak % 3;
        for (let i = 0; i < 3; i++) {
          const sx = 10 + i * 7;
          P.r(sx, stY, 5, 5, '#14121c');
          P.r(sx + 1, stY + 1, 3, 3, i < sFill ? (sFill === 3 ? '#ff8828' : '#ffd23a') : '#343648');
          if (i < sFill) P.p(sx + 2, stY + 1, '#fff8c8');
        }
        if (perfStreak >= 3) {
          pxText(P, 'ПАМП ×' + perfStreak, 34, stY, perfStreak >= 5 ? '#66fff0' : '#ffe066', 'left', { out: '#181420' });
        } else if (perfStreak >= 2) {
          pxText(P, '×' + perfStreak, 34, stY, '#ffe066', 'left', { out: '#181420' });
        }
        // Ultra-crisp tactile bottom "ЖИМ!" arcade button on tall screens (!M.quiet)
        if (!M.quiet && ch > RH) {
          const bw = 128, bh = 30, bx = Math.round((RW - bw) / 2), by = ch - 48;
          const pressed = phase === 'lift' && pt < 0.22;
          const py = by + (pressed ? 2 : 0);
          const sweetPulse = 0.5 + 0.5 * Math.sin(M.gT * 18);
          const padCol = inP ? '#c89218' : inZ ? '#228c38' : '#8c2232';
          const padMid = inP ? '#e6ac24' : inZ ? '#2ea846' : '#a82c3e';
          const padHi = inP ? '#fff08a' : inZ ? '#88ff9c' : '#e46070';
          const rimGlow = inP ? (sweetPulse > 0.4 ? '#fff8b8' : '#ffd23a') : inZ ? (sweetPulse > 0.4 ? '#a0ffb0' : '#4ce868') : '#4a1824';
          if (inZ && !pressed) {
            mgDiffuse(ctx, RW / 2, by + bh / 2, 70, 19, inP ? '#ffe066' : '#58f078', (inP ? 0.34 : 0.22) + sweetPulse * 0.14);
            // Pulsing outer border glow halo when needle crosses sweet-spot
            P.r(bx - 2, py - 2, bw + 4, bh + 2, rimGlow);
            P.r(bx - 1, py - 1, bw + 2, bh, '#100e18');
          }
          // Deep 3D arcade bezel shadow base
          P.r(bx, by + 3, bw, bh, '#0e0c16');
          P.rbox(bx, py, bw, bh - 2, ['#14101c', padCol, padMid, padHi]);
          P.hl(bx + 2, py + 1, bw - 4, padHi);
          P.hl(bx + 3, py + bh - 4, bw - 6, inP ? '#8c600c' : inZ ? '#145824' : '#5a1420');
          // Corner rivets / sweet-spot glints
          for (const [rx, ry] of [[bx + 4, py + 4], [bx + bw - 6, py + 4], [bx + 4, py + bh - 7], [bx + bw - 6, py + bh - 7]]) {
            P.r(rx, ry, 2, 2, inZ ? '#fffce0' : '#2c1820');
          }
          // Razor-sharp 5x7 Cyrillic lettering
          const label = inP ? 'ИДЕАЛЬНО!' : 'ЖИМ!';
          const tx = Math.round(RW / 2), ty = py + 10;
          const tCol = inP ? '#fffce0' : '#ffffff';
          const tOut = inP ? '#3a2204' : inZ ? '#0e2c14' : '#260c14';
          pxText(P, label, tx, ty, tCol, 'center', { font: '57', out: tOut, shadow: tOut });
        }
      },
      down() {
        if (phase !== 'aim') return;
        const dy = dyOf(), my = 268 + dy;
        const cLo = Math.min(prevCur1, cur), cHi = Math.max(prevCur1, cur);
        if (cHi >= zoneY - 2 && cLo <= zoneY + zoneH + 2) {
          const zMid = zoneY + zoneH / 2, pRad = perfRad();
          reps++; perfect = cHi >= zMid - pRad && cLo <= zMid + pRad; perfStreak = perfect ? perfStreak + 1 : 0;
          phase = 'lift'; pt = 0; clanked = false; drove = false; dropped = false; snd('lift');
          gSquish(sp, 1.16, 0.85);
          api.dust(84, my, '#ece4d0', 5);
          if (perfect) {
            api.stars(84, my - 44, '#ffd23a', 8); api.hitStop(0.04); api.shake(3.4);
            api.popnum(116, 174 + dy, perfStreak >= 2 ? '×' + perfStreak + '!' : '+1', '#ffe066', 0.6);
            if (oliveSide) {
              api.bonus(1, 84, 134 + dy);
              api.popnum(84, 134 + dy, 'ОЛИВКА! +1', '#d8ff72', 0.65);
              oliveSide = 0;
            }
            if (perfStreak > 0 && perfStreak % 3 === 0) { api.bonus(1, 60, 140 + dy); api.popnum(84, 156 + dy, 'ПАМП +1', '#ffd23a', 0.7); }
          } else {
            api.popnum(116, 182 + dy, '+1', '#e8fce6', 0.45);
          }
          flt(60, 150 + dy, perfect ? 'Идеально!' : '+1');
          for (let k = 0; k < 5; k++) fx.spawn('drop', 84 + rnd(-14, 14), 190 + dy, { c: '#bfe6ff', vx: rnd(-34, 34), vy: rnd(-64, -22), g: 300, life: 0.6 });
          api.prog(reps / need); newZone();
        } else { perfStreak = 0; phase = 'fail'; pt = 0; gSquish(sp, 1.24, 0.80); api.kick(0, 2.5); snd('nope'); api.hurt(); }
      },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowUp')) g.down(); },
      st: () => ({ reps, need, speed, zoneH, zoneY, cur, phase }),
    };
    function setup(L) { const e = easeOf('gym'); reps = 0; need = Math.min(8, 5 + Math.floor((L - 1) / 3)); speed = Math.min(295, 118 + 46 * Math.sqrt(Math.max(0, L - 1))) * (1 - e * 0.75); zoneH = Math.max(20, 48 - 8.5 * Math.sqrt(Math.max(0, L - 1))) * (1 + e * 0.9); cur = prevCur1 = prevCur2 = MY1(); dir = -1; phase = 'aim'; pt = 0; faceT = 0; clanked = false; drove = false; dropped = false; rattleT = 0; aimEase = 0; clawT = 0; oliveSide = 0; bonkZoneBonus = 0; cheepsBoostSuppressed = false; newZone(); api.prog(0); }
    function newZone() {
      if (bonkZoneBonus > 0) {
        zoneH = Math.max(20, zoneH - bonkZoneBonus);
        bonkZoneBonus = 0;
      }
      const lo = MY0() + 10, hi = Math.max(lo, MY1() - zoneH - 10);
      const prevMid = typeof zoneY === 'number' ? zoneY + zoneH / 2 : null;
      let best = rnd(lo, hi);
      const score = (cand) => {
        const m = cand + zoneH / 2;
        return Math.min(Math.abs(m - cur), prevMid !== null ? Math.abs(m - prevMid) : 999);
      };
      for (let k = 0; k < 12; k++) {
        const cand = rnd(lo, hi);
        const m = cand + zoneH / 2;
        if (Math.abs(m - cur) >= 28 && (prevMid === null || Math.abs(m - prevMid) >= 32)) { best = cand; break; }
        if (score(cand) > score(best)) best = cand;
      }
      if (Math.abs(best + zoneH / 2 - cur) < 28) {
        const loD = Math.abs(lo + zoneH / 2 - cur), hiD = Math.abs(hi + zoneH / 2 - cur);
        best = hiD >= loD ? hi : lo;
      }
      zoneY = best;
    }
    function drawBar(ctx, P, cx, y, span, flex, glowing) {
      const L = Math.max(1, api.level || 1);
      const plates = Math.min(4, 1 + Math.floor((L - 1) / 3) + (perfStreak >= 3 ? 1 : 0));
      const half = Math.max(32, span / 2 + 18 + Math.min(4, plates - 1));
      const icx = Math.round(cx), iy = Math.round(y), sag = flex > 0 ? Math.min(2, flex) : 0;
      const sizeBoost = Math.min(4, Math.floor((L - 1) / 2) + (perfStreak >= 3 ? 1 : 0));
      // Chrome bar shaft with slight flex droop under heavy strain
      P.r(Math.round(icx - half + 8), iy - 1, Math.round(half * 2 - 16), 3, '#1a1824');
      P.hl(Math.round(icx - half + 9), iy, Math.round(half * 2 - 18), '#dce4f0');
      for (const sd of [-1, 1]) {
        const ox = Math.round(icx + sd * (half - 8));
        P.r(sd < 0 ? Math.round(icx - half) : ox, iy - 1 + sag, 8, 3, '#1a1824');
        P.hl(sd < 0 ? Math.round(icx - half) + 1 : ox, iy + sag, 7, '#b4bece');
      }
      const cols = plateCols(L, perfStreak);
      const isChampionship = perfStreak >= 3 || L >= 6;
      for (const sd of [-1, 1]) {
        const sideSag = sag + (oliveSide ? sd * oliveSide * 2 : 0);
        const clX = Math.round(icx + sd * (half - 4 - plates * 6)) - 1;
        P.r(clX, iy - 3 + sideSag, 3, 7, '#a8b4c8'); P.p(clX + 1, iy - 2 + sideSag, '#f4f8ff');
        for (let k = 0; k < plates; k++) {
          const px = Math.round(icx + sd * (half - 5 - k * 6)) - 3;
          const h = 18 + sizeBoost * 2 - k * 2, py = Math.round(iy + sideSag - h / 2);
          const col = cols[safeIdx(k, cols.length)];
          if (isChampionship && (glowing || k === 0)) {
            mgDiffuse(ctx, px + 3, iy + sideSag, 8, Math.round(h * 0.65), col, glowing ? 0.36 : 0.18);
          }
          P.r(px, py, 7, h, '#14121c');
          P.r(px + 1, py + 1, 5, h - 2, col);
          P.vl(px + 1, py + 1, h - 2, PX.shade(col, 1.32));
          P.vl(px + 5, py + 1, h - 2, PX.shade(col, 0.7));
          P.hl(px + 1, py + 1, 5, PX.shade(col, 1.48));
          // Warm golden rim-light bounce from overhead gym lamps
          P.hl(px + 1, py + h - 2, 5, '#ffd898');
          if (glowing) P.p(px + 2, py + 1, '#fffce0');
          P.r(px + 2, iy + sideSag - 1, 3, 3, '#e0e6f0'); P.p(px + 3, iy + sideSag, '#586070');
        }
        // Cheeps olive weight plate hanging off the barbell end
        if (oliveSide === sd) {
          const ox = Math.round(icx + sd * (half - 1));
          const oy = Math.round(iy + sideSag);
          P.r(ox - 4, oy - 6, 8, 12, '#14200c');
          P.r(ox - 3, oy - 5, 6, 10, '#6a9828');
          P.hl(ox - 3, oy - 5, 6, '#b8f058');
          P.r(ox - 1, oy - 2, 2, 4, '#2e4810');
          P.p(ox - 2, oy - 4, '#e8ff9a');
        }
      }
    }
    return g;
  }

  return Gym;
});
