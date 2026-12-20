'use strict';
MINI.register('gym', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, flt, easeOf, GS, GK, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, api } = M;
  // =====================================================================
  // 5) Качалка — timing meter weightlifting (burns kilos)
  // =====================================================================
  function bgGym(ch = RH) { return once('bgGym_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, flY = 236 + dy, flH = ch - flY, lampY = ch > RH ? 68 : 22;
    P.r(0, 0, RW, flY, '#6a7a96'); for (let y = 0; y < flY; y += 12) { P.hl(0, y, RW, '#5e6c88'); for (let i = (y / 12) % 2 ? 0 : 12; i < RW; i += 24) P.vl(i, y, Math.min(12, flY - y), '#5e6c88'); }
    // Overhead fluorescent gym lights (clears #ghud & reps pips)
    for (const lx of [36, 108]) { P.vl(lx + 18, 0, lampY, '#3b4458'); P.r(lx, lampY, 36, 4, '#3b2433'); P.r(lx + 1, lampY + 1, 34, 2, '#eef8ff'); }
    P.r(0, 168 + dy, RW, 68, '#4a5670'); P.hl(0, 168 + dy, RW, '#8a98b4'); P.hl(0, 169 + dy, RW, '#3a4458'); P.hl(0, flY - 2, RW, '#2a3244');
    // Brushed-metal mirror frame
    P.rbox(40, 50 + dy, 100, 92, ['#3b2433', '#7d92ad', '#b8d8ee', '#e8f6ff']); P.hl(42, 51 + dy, 96, '#ffffff');
    P.rbox(8, 44 + dy, 26, 34, ['#3b2433', '#c8384a', '#e8504a', '#ff8a7a']); x.drawImage(ART.icon('barbell'), 15, 52 + dy); P.hl(12, 70 + dy, 18, '#ffd0c0'); P.hl(12, 73 + dy, 12, '#ffd0c0');
    P.rbox(8, 86 + dy, 26, 34, ['#3b2433', '#2f6fbf', '#59a8ef', '#9cd0ff']); x.drawImage(ART.icon('star'), 15, 94 + dy); P.hl(12, 112 + dy, 18, '#d8ecff');
    P.r(6, 196 + dy, 30, 4, '#3b3742'); P.r(6, 214 + dy, 30, 4, '#3b3742'); P.vl(8, 190 + dy, 46, '#2a2630'); P.vl(33, 190 + dy, 46, '#2a2630'); for (const [yy, c] of [[192 + dy, '#e8453c'], [210 + dy, '#3f86d8']]) for (let k = 0; k < 3; k++) { P.r(10 + k * 8, yy, 6, 4, '#3b2433'); P.r(11 + k * 8, yy + 1, 4, 2, c); }
    P.ell(141, 228 + dy, 8, 7, '#3b2433'); P.ell(141, 228 + dy, 7, 6, '#4a4a56'); P.r(137, 218 + dy, 8, 4, '#3b2433'); P.p(138, 225 + dy, '#8a8a98');
    P.r(0, flY, RW, flH, '#3a3a44'); for (let y = flY; y < ch; y += 21) P.hl(0, y, RW, '#2a2a32'); for (let i = 0; i < RW; i += 30) P.vl(i, flY, flH, '#2a2a32'); for (let k = 0; k < Math.round(flH * 0.8); k++) P.p(Math.floor(PX.hash(k, 1, 3) * RW), flY + 1 + Math.floor(PX.hash(k, 2, 3) * Math.max(1, flH - 2)), k % 4 ? '#4c4c58' : '#5e5e6c');
    if (flH > 32) {
      const mh = Math.min(flH - 18, 92);
      P.r(24, flY + 6, 132, mh, '#282c3a'); P.hl(24, flY + 6, 132, '#4a5268'); P.hl(24, flY + 6 + mh - 1, 132, '#181a24');
      P.r(30, flY + 10, 120, mh - 8, '#32384a'); P.hl(30, flY + 10, 120, '#5a647e');
      P.r(68, flY + 16, 44, 2, '#d8dde8'); P.r(74, flY + 19, 32, 1, '#9ca6bc');
    }
  })); }
  function drawGymMirror(ctx, P, dy, fn) {
    const gx = 42, gy = 52 + dy, gw = 96, gh = 88;
    ctx.save();
    ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    P.r(gx, gy, gw, gh, '#cfe6f6');
    P.r(gx, gy, gw, 20, '#ddf0fc');
    ctx.globalAlpha = 0.50;
    fn();
    ctx.globalAlpha = 0.18;
    P.r(gx, gy, gw, gh, '#a8d4f0');
    ctx.globalAlpha = 0.42;
    for (let k = 0; k < 3; k++) P.line(gx + 12 + k * 24, gy + gh - 4, gx + 42 + k * 24, gy + 4, '#ffffff');
    ctx.restore();
  }
  function Gym() {
    let reps, need, cur, dir, zoneY, zoneH, speed, phase, pt, faceT, perfect, perfStreak = 0, clanked = false, sp = mkSpring();
    const MX0 = 158;
    const dyOf = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.6) : 0;
    const MY0 = () => 64 + Math.round(dyOf() * 0.45), MY1 = () => 236 + dyOf();
    const g = {
      snapY: 140,
      cheepsAnchor() { return { x: MX0 + 4, y: Math.round(cur) }; },
      cheepsApply() {
        if (phase === 'aim' && Math.abs(cur - (zoneY + zoneH / 2)) > zoneH * 1.5) {
          zoneY = clamp(zoneY + (Math.random() < 0.5 ? -12 : 12), MY0() + 4, MY1() - zoneH - 4);
        }
        api.stars(MX0 + 4, Math.round(cur), '#d8ff72', 3);
        return { pawTarget: { x: MX0 + 4, y: Math.round(cur) } };
      },
      init(L) { sp = mkSpring(); setup(L); }, onLevel(L) { setup(L); flt(90, 120 + dyOf(), '−0,15 кг', UI.I('scale')); },
      update(dt) {
        const y0 = MY0(), y1 = MY1();
        gSpring(sp, 1, 1, 0, dt);
        if (phase === 'aim') {
          const gBoost = (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 1.22 : 1;
          cur += dir * speed * gBoost * dt;
          if (cur < y0) { cur = y0; dir = 1; } if (cur > y1) { cur = y1; dir = -1; }
        }
        else {
          pt += dt;
          if (phase === 'lift' && !clanked && pt >= 0.68) { clanked = true; snd('clank'); api.dust(84, 268 + dyOf(), '#ece8dc', 3); }
          if (phase === 'lift' && pt > 0.85) { phase = 'aim'; if (reps >= need) api.levelUp(); }
          if (phase === 'fail' && pt > 0.9) phase = 'aim';
        }
        if (faceT > 0) faceT -= dt;
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, py0 = ch > RH ? 56 : 44, lampY = ch > RH ? 68 : 22;
        const y0 = 64 + Math.round(dy * 0.45), y1 = 236 + dy, my = 268 + dy;
        ctx.drawImage(bgGym(ch), 0, 0);
        mgDiffuse(ctx, 90, lampY + 6, 68, 34, '#e8f6ff', 0.20, { bounce: [84, my + 4, 62, 16, 0.12, '#cfe8ff'] });
        // pixel-stepped fluorescent gym light beam (zero vector polygon fill)
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.11;
        for (let y = lampY + 4; y < my + 8; y += 3) {
          const u = (y - (lampY + 4)) / Math.max(1, my - lampY);
          const lx = Math.round(48 - u * 18), rx = Math.round(136 + u * 24);
          P.r(lx, y, rx - lx, 2, '#e8f8ff');
        }
        ctx.restore();
        let pose = 'liftLow', shake = 0; const p = mp(1.0, { pose }); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
        if (phase === 'aim') { const br = Math.floor(M.gT * 3.2) & 3; p.bob = [0, 0.5, 1, 0.5][br]; p.hy = [0, 0, 0.5, 0][br]; }
        if (phase === 'lift') {
          const k = pt;
          if (k < 0.14) { p.pose = 'liftLow'; p.legs = 'tuck'; p.hy = 2; p.ear = -1; }
          else if (k < 0.34) { p.pose = 'liftLow'; p.legs = 'stand'; p.hy = 0; p.ear = 0; }
          else if (k < 0.68) { const trm = Math.round(Math.sin(k * 52) * (k < 0.56 ? 1 : 0)); p.pose = 'liftHigh'; p.legs = 'spread'; p.hy = -1; p.hx = trm; p.ear = 1; }
          else { p.pose = 'liftLow'; p.legs = 'stand'; p.hy = 0; p.ear = 0; }
          p.eyes = { mode: k < 0.64 ? 'closed' : 'happy', brow: k < 0.64 ? 'angry' : null };
          p.mouth = k < 0.64 ? 'flat' : 'laugh';
          p.sweat = (GAME.fat() > 0.3 || k > 0.25) ? 1 : 0;
        }
        if (phase === 'fail') { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; shake = Math.round(Math.sin(M.gT * 50) * 1.5); }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawGymMirror(ctx, P, dy, () => {
          const rm = SPR.get(Object.assign({}, p, { s: GS(0.62), back: 1 }), 'mirror');
          const rx = 88 + shake, ry = 148 + dy;
          ctx.drawImage(rm.cv, Math.round(rx - rm.ox), Math.round(ry - rm.oy));
          if (!api.over_ && rm.handL && rm.handR) {
            const by = Math.round(ry + rm.handR.y), plates = Math.min(4, 1 + Math.floor((api.level - 1) / 3)), pCols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'], half = 18 + (plates - 1) * 2;
            P.r(rx - half, by, half * 2, 2, '#3b2433');
            for (let k = 0; k < plates; k++) {
              const px0 = half - 1 - k * 3, ph0 = Math.max(5, 9 - k);
              P.r(rx - px0 - 2, by - (ph0 >> 1), 3, ph0, pCols[k]); P.r(rx + px0 - 1, by - (ph0 >> 1), 3, ph0, pCols[k]);
            }
          }
        });
        P.shadow(84, my, 34 * GK(1) * sp.sx, 6, 0.32);
        const sprM = drawM(ctx, p, 84 + shake, my, sp);
        if (!api.over_ && sprM.handL && sprM.handR) drawBar(ctx, P, 84 + shake + (sprM.handL.x + sprM.handR.x) / 2, my + sprM.handR.y * sp.sy + 1, Math.abs(sprM.handR.x - sprM.handL.x));
        else drawBar(ctx, P, 84, my + 2, 30);
        // meter
        P.rbox(MX0 - 2, y0 - 6, 18, y1 - y0 + 12, ['#3b2433', '#2a2430', '#4a4252', '#5a5262']);
        ROOMS.vgrad(P, MX0 + 1, y0 - 3, 12, y1 - y0 + 6, ['#ef5a5a', '#ffd04a', '#ef5a5a']);
        P.r(MX0 + 1, Math.round(zoneY), 12, Math.round(zoneH), '#3b2433'); P.r(MX0 + 2, Math.round(zoneY) + 1, 10, Math.round(zoneH) - 2, '#6cc24a'); P.hl(MX0 + 2, Math.round(zoneY) + 1, 10, '#a8e888');
        const midY = Math.round(zoneY + zoneH / 2);
        P.r(MX0 + 2, midY - 2, 10, 5, '#4fae3a'); P.r(MX0 + 2, midY - 1, 10, 3, '#ffd23a'); P.hl(MX0 + 2, midY, 10, '#fff4a8');
        P.p(MX0 + 1, midY, '#ffe066'); P.p(MX0 + 12, midY, '#ffe066');
        const cy = Math.round(cur), inZ = phase === 'aim' && cur >= zoneY - 1 && cur <= zoneY + zoneH + 1, inP = inZ && Math.abs(cur - (zoneY + zoneH / 2)) < 3;
        if (inZ) mgDiffuse(ctx, MX0 + 7, cy, 14, 12, inP ? '#ffe866' : '#88ff88', inP ? 0.45 : 0.35);
        P.r(MX0 - 6, cy - 2, 6, 5, '#3b2433'); P.r(MX0 - 5, cy - 1, 5, 3, inP ? '#ffe066' : inZ ? '#aef898' : '#ffffff'); P.p(MX0 - 7, cy, '#3b2433'); P.r(MX0 + 15, cy - 1, 2, 3, '#3b2433');
        // reps pips
        for (let i = 0; i < need; i++) { const x = 10 + (i % 10) * 8, y = py0 + Math.floor(i / 10) * 8; P.r(x, y, 6, 6, '#3b2433'); P.r(x + 1, y + 1, 4, 4, i < reps ? '#ffd04a' : '#5a5262'); }
      },
      down() { if (phase !== 'aim') return; const dy = dyOf(); if (cur >= zoneY - 1 && cur <= zoneY + zoneH + 1) { reps++; perfect = Math.abs(cur - (zoneY + zoneH / 2)) < 3; perfStreak = perfect ? perfStreak + 1 : 0; phase = 'lift'; pt = 0; clanked = false; snd('lift'); gSquish(sp, 0.84, 1.22); api.dust(84, 268 + dy, '#ece8dc', 6); api.ring(84, 254 + dy, 4, 24, perfect ? '#ffd23a' : '#bfe6ff', 0.36, 0.55); if (perfect) { api.stars(84, 224 + dy, '#ffd23a', 7); api.hitStop(0.035); api.shake(3.5); if (perfStreak > 0 && perfStreak % 3 === 0) api.bonus(1, 60, 140 + dy); } flt(60, 150 + dy, perfect ? 'Идеально!' : '+1'); for (let k = 0; k < 4; k++) fx.spawn('drop', 84 + rnd(-14, 14), 190 + dy, { c: '#bfe6ff', vx: rnd(-30, 30), vy: rnd(-60, -20), g: 300, life: 0.6 }); api.prog(reps / need); newZone(); }
        else { perfStreak = 0; phase = 'fail'; pt = 0; gSquish(sp, 1.22, 0.82); snd('nope'); api.hurt(); } },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowUp')) g.down(); },
    };
    function setup(L) { const e = easeOf('gym'); reps = 0; need = 5 + Math.floor(L / 2); speed = Math.min(380, 120 + L * 15) * (1 - e * 0.75); zoneH = Math.max(13, 48 - L * 2.4) * (1 + e * 0.9); cur = MY1(); dir = -1; phase = 'aim'; pt = 0; faceT = 0; newZone(); api.prog(0); }
    function newZone() { zoneY = rnd(MY0() + 4, MY1() - zoneH - 4); }
    function drawBar(ctx, P, cx, y, span) {
      const L = api.level, plates = Math.min(4, 1 + Math.floor((L - 1) / 3)), half = Math.max(30, span / 2 + 16);
      P.r(Math.round(cx - half), Math.round(y) - 1, Math.round(half * 2), 3, '#3b2433'); P.hl(Math.round(cx - half) + 1, Math.round(y), Math.round(half * 2) - 2, '#c8ccd8');
      const cols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'];
      for (const sd of [-1, 1]) for (let k = 0; k < plates; k++) { const px = Math.round(cx + sd * (half - 4 - k * 5)) - 2, h = 18 - k * 2; P.r(px, Math.round(y - h / 2), 5, h, '#3b2433'); P.r(px + 1, Math.round(y - h / 2) + 1, 3, h - 2, cols[k]); P.vl(px + 1, Math.round(y - h / 2) + 1, h - 2, PX.shade(cols[k], 1.3)); }
    }
    return g;
  }

  return Gym;
});
