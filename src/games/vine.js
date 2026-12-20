'use strict';
MINI.register('vine', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, tip, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 2) Лианы — Doodle-Jump-style climbing
  // =====================================================================
  const VZ = [['#1f5a3a', '#2f7a46', '#4a9a52'], ['#3f8f5a', '#6fbf7a', '#a8dca0'], ['#5ab0ec', '#8fd0f4', '#c8ecfa'], ['#f08a6a', '#f8b880', '#ffe0a0'], ['#1c2250', '#2c3470', '#4a4a90'], ['#0c0818', '#181030', '#2a1a48']];
  // far jungle (trunks + canopy clumps) for depth; tiles vertically, drawn with slow parallax
  const JH = 360;
  function jungle() { return once('vjungle', () => tile(RW, JH, (P, x) => {
    const h = PX.hash, sh = '#0c3320', mid = '#184b2c', rim = '#3f8a55';
    for (let k = 0; k < 6; k++) { const tx = Math.floor(8 + h(k, 1, 31) * (RW - 16)), w = 5 + Math.floor(h(k, 2, 31) * 7);
      for (let y = 0; y < JH; y++) { const wob = Math.round(Math.sin((y + k * 47) / 29 * Math.PI * 2 / 2) * 1.5); P.r(tx + wob, y, w, 1, sh); P.p(tx + wob, y, rim); if (w >= 7 && (y + k * 5) % 9 < 5) P.p(tx + wob + 2, y, mid); } }
    for (let k = 0; k < 30; k++) { const cx = h(k, 3, 41) * RW, cy = h(k, 4, 41) * JH, r = 7 + h(k, 5, 41) * 11;
      const parts = [[-0.7, 0.15, 0.75], [0, -0.3, 0.85], [0.75, 0.1, 0.7], [0.1, 0.25, 0.9]];
      for (const oy of [-JH, 0, JH]) { if (cy + oy < -r * 2 || cy + oy > JH + r * 2) continue; for (const [a, b, q] of parts) P.ell(cx + a * r - 1, cy + oy + b * r - 1, r * q, r * q * 0.62, rim); for (const [a, b, q] of parts) P.ell(cx + a * r, cy + oy + b * r, r * q, r * q * 0.62, sh); } }
    for (let k = 0; k < 14; k++) { const fx0 = Math.floor(h(k, 7, 51) * (RW - 10)), fy0 = Math.floor(h(k, 8, 51) * JH); P.vl(fx0, fy0, 8, rim); P.r(fx0 - 2, fy0 + 2, 5, 1, mid); P.r(fx0 - 1, fy0 + 5, 3, 1, rim); }
  })); }
  function vineSky(i, ch = RH) { return once('vsky_' + i + '_' + ch, () => tile(RW, ch, (P) => ROOMS.vgrad(P, 0, 0, RW, ch, VZ[Math.min(VZ.length - 1, i)]))); }
  function Vine() {
    let m, plats, camTop, maxH, nextY, birds, golds, keys = {}, ptr = null, base, lastBird, lastGold, dead, curH = RH, sp = mkSpring(), vAcc = 0, lastSolidX = 90;
    const LH = 900, GR = 1000;
    const v0 = () => 520 * (1 - 0.12 * GAME.fat()), jumpH = () => v0() * v0() / (2 * GR);
    const g = {
      snapY: 150,
      get state() { return m ? { x: m.x, y: m.y, vx: m.vx, vy: m.vy, camTop } : null; },
      cheepsAnchor() {
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        return up ? { x: Math.round(up.x), y: Math.round(up.y - camTop) } : { x: 110, y: 140 };
      },
      cheepsApply(ev) {
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        if (up) {
          up.dip = 5.5; up.dipT = 0.38;
          up.yankVx = ((ev && ev.side) || 1) * 78;
          up.yankT = 0.28;
          api.stars(up.x, up.y - camTop, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(up.x), y: Math.round(up.y - camTop) } };
        }
        return { pawTarget: { x: 110, y: 140 } };
      },
      init(L) {
        curH = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
        const startY = curH > RH ? curH - 34 : 292;
        m = { x: 90, y: startY - 2, vx: 0, vy: -v0(), sq: 0, happy: 0 }; sp = mkSpring(); camTop = 0; maxH = 0; base = 0; plats = []; birds = []; golds = []; dead = false; lastBird = 0; lastGold = 300; vAcc = 0; lastSolidX = 90; ptr = null; keys = {};
        plats.push({ x: 90, y: startY, w: 64, type: 'n' }); nextY = startY; fill(); api.prog(0); tip('Веди пальцем по экрану!');
      },
      update(dt) {
        const L = api.level;
        if (m.sq > 0) m.sq -= dt; if (m.happy > 0) m.happy -= dt;
        const VSTEP = 1 / 120;
        vAcc = Math.min(0.1, vAcc + dt);
        while (vAcc >= VSTEP) {
          vAcc -= VSTEP;
          if (ptr) {
            const tx = clamp(ptr.x, 4, RW - 4);
            const dx = tx - m.x;
            if (Math.abs(dx) <= 0.5) {
              m.x = tx; m.vx = 0;
            } else {
              const stepX = clamp(dx * (1 - Math.exp(-32 * VSTEP)), -420 * VSTEP, 420 * VSTEP);
              m.x += stepX;
              m.vx = stepX / VSTEP;
            }
          } else {
            const dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
            if (dir !== 0) {
              if (Math.sign(m.vx) === -dir) m.vx = 0;
              const tv = dir * 185;
              m.vx += (tv - m.vx) * (1 - Math.exp(-48 * VSTEP));
            } else {
              m.vx *= Math.exp(-75 * VSTEP);
              if (Math.abs(m.vx) < 8) m.vx = 0;
            }
            m.x += m.vx * VSTEP;
            if (m.x < 0) m.x += RW;
            if (m.x >= RW) m.x -= RW;
          }
          const py = m.y; m.vy = Math.min(600, m.vy + GR * VSTEP); m.y += m.vy * VSTEP;
          if (!dead && m.vy > 0) for (const p of plats) {
            if (p.broken) continue;
            const dxW = Math.min(Math.abs(m.x - p.x), RW - Math.abs(m.x - p.x));
            if (py <= p.y + 3 && m.y >= p.y - 1 && dxW <= p.w / 2 + 9) {
              if (p.type === 'b') { p.broken = 1; p.vy = 0; snd('crack'); for (let k = 0; k < 4; k++) fx.spawn('crumb', p.x + rnd(-10, 10), p.y - camTop, { c: '#b69e7c', sz: 2, vx: rnd(-30, 30), vy: rnd(-20, 20), g: 400, life: 0.8 }); continue; }
              m.y = p.y; m.vy = -v0(); m.sq = 0.12; p.dip = 4.2; p.dipT = 0.34;
              if (p.spring) { m.vy = -v0() * 1.6; snd('spring'); m.happy = 0.9; p.sprT = 0.36; gSquish(sp, 0.76, 1.30); api.ring(p.x, p.y - camTop - 4, 3, 18, '#ff7868', 0.34, 0.6); api.stars(p.x, p.y - camTop - 6, '#ffe066', 5); }
              else { snd('jump'); gSquish(sp, 0.84, 1.20); api.dust(m.x, p.y - camTop, '#a4d49e', 4); }
              break;
            }
          }
          for (const p of plats) {
            if (p.type === 'm') { p.x += p.vx * VSTEP; if (p.x < p.w / 2 + 2) { p.x = p.w / 2 + 2; p.vx = Math.abs(p.vx); } else if (p.x > RW - p.w / 2 - 2) { p.x = RW - p.w / 2 - 2; p.vx = -Math.abs(p.vx); } }
            if (p.yankT > 0) { p.yankT = Math.max(0, p.yankT - VSTEP); p.x = clamp(p.x + p.yankVx * VSTEP, p.w / 2 + 4, RW - p.w / 2 - 4); }
            if (p.broken) { p.vy += GR * VSTEP; p.y += p.vy * VSTEP; }
          }
        }
        for (const p of plats) { if (p.sprT > 0) p.sprT -= dt; if (p.dipT > 0) p.dipT = Math.max(0, p.dipT - dt); }
        gSpring(sp, 1, 1, clamp(m.vx * 0.0009, -0.14, 0.14), dt);
        const startY = curH > RH ? curH - 34 : 292, camAnchor = curH > RH ? Math.round(curH * 0.44) : 140;
        const sy = m.y - camTop; if (sy < camAnchor) camTop = m.y - camAnchor;
        const h = startY - m.y; if (h > maxH) maxH = h;
        if (!api.over_) { const pr = (maxH - base) / LH; if (pr >= 1) { base += LH; api.levelUp(); } api.prog((maxH - base) / LH); }
        fill(); { const cut = camTop + Math.max(RH, curH) + 60; let w = 0; for (let i = 0; i < plats.length; i++) if (plats[i].y < cut) plats[w++] = plats[i]; plats.length = w; }
        // birds
        if (L >= 3 && maxH - lastBird > Math.max(260, 620 - L * 30)) { lastBird = maxH; const d = Math.random() < 0.5 ? 1 : -1; birds.push({ x: d > 0 ? -16 : RW + 16, y: camTop + rnd(48, 120), vx: d * (45 + L * 5) * (1 - easeOf('vine') * 0.7), c: pick(['#3a7ad8', '#e8453c', '#7a4ad8']), warn: 0.65 }); }
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; if (b.warn > 0) { b.warn -= dt; continue; } b.x += b.vx * dt; if (b.x < -30 || b.x > RW + 30 || b.y > camTop + Math.max(RH, curH) + 40) { birds.splice(i, 1); continue; }
          if (!dead && Math.abs(b.x - m.x) < 12 && Math.abs(b.y - (m.y - 28 * GK(0.6))) < 16 * (0.5 + 0.5 * GK(0.6))) { birds.splice(i, 1); snd('flap'); gSquish(sp, 1.26, 0.76, 0.18); for (let k = 0; k < 6; k++) fx.spawn('crumb', b.x, b.y - camTop, { c: b.c, sz: 2, vx: rnd(-40, 40), vy: rnd(-40, 20), g: 200, life: 0.8 }); m.vy = Math.max(m.vy, 160); api.hurt(); } }
        // golden bananas
        for (let i = golds.length - 1; i >= 0; i--) { const gd = golds[i]; if (Math.abs(gd.x - m.x) < 12 && Math.abs(gd.y - (m.y - 26 * GK(0.6))) < 20) { golds.splice(i, 1); gSquish(sp, 0.88, 1.16); api.bonus(1, gd.x, gd.y - camTop - 10); api.stars(gd.x, gd.y - camTop, '#ffd23a', 6); api.ring(gd.x, gd.y - camTop, 3, 16, '#fff080', 0.3); } else if (gd.y > camTop + 440) golds.splice(i, 1); }
        if (!M.quiet && !dead && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.abs(h.x - m.x) < 12 && Math.abs(h.y - (m.y - camTop - 26 * GK(0.6))) < 14) {
              CHEEPS.mg.hitHazard(i); m.vy = Math.max(m.vy, 130); gSquish(sp, 1.24, 0.78, 0.16); api.hurt();
            }
          }
        }
        if (!dead && m.y - camTop > Math.max(RH, curH) + 20) { dead = true; api.over(); }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH; curH = ch;
        const zone = maxH / (LH * 2), zi = Math.floor(zone), zf = zone - zi;
        ctx.drawImage(vineSky(zi, ch), 0, 0); if (zf > 0.7 && zi + 1 < VZ.length) { ctx.globalAlpha = (zf - 0.7) / 0.3; ctx.drawImage(vineSky(zi + 1, ch), 0, 0); ctx.globalAlpha = 1; }
        decor(ctx, P, zi);
        if (zi <= 3) {
          mgDiffuse(ctx, 138, 42, 46, 36, zi === 3 ? '#ffd890' : '#fff4c8', zi === 0 ? 0.14 : zi === 3 ? 0.24 : 0.18);
          drawSunRays(ctx, ch, M.gT, zi === 3 ? '#ffd890' : '#fff4c8', zi === 0 ? 0.08 : zi === 3 ? 0.14 : 0.10);
        }
        for (const p of plats) drawPlat(ctx, P, p);
        if (!M.quiet) for (let m0 = 0; m0 < 5; m0++) {
          const px0 = (m0 * 37 + Math.round(M.gT * (10 + m0 * 2))) % RW;
          const py0 = (m0 * 67 + Math.round(Math.sin(M.gT * 2 + m0) * 14)) % Math.max(80, ch);
          P.p(px0, py0, m0 % 2 ? '#c8f0a8' : '#ffe888');
        }
        for (const gd of golds) { const gy0 = Math.round(gd.y - camTop + Math.sin(M.gT * 4 + gd.x) * 2); mgDiffuse(ctx, gd.x, gy0, 14, 14, '#ffd84a', 0.48, { core: 0.4 }); ctx.drawImage(ARTG.gold(), Math.round(gd.x - 8), gy0 - 8); }
        for (const b of birds) drawBird(P, b);
        const rising = m.vy < 0; const p = mp(0.6, { pose: rising ? 'up' : 'fall', legs: rising ? 'tuck' : 'spread', ear: rising ? 1 : -1, hatLag: rising ? 1 : -1, tailMood: rising ? 'happy' : 'alert' });
        p.eyes.look = [Math.abs(m.vx) > 40 ? Math.sign(m.vx) : 0, rising ? -1 : 1]; if (m.vy > 380) { p.eyes = { mode: 'wide' }; p.mouth = 'o'; } if (m.happy > 0) { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        if (dead) { p.eyes = { mode: 'wide' }; p.mouth = 'open'; p.open = 1; }
        const y = m.y - camTop; drawM(ctx, p, m.x, y, sp); if (m.x < 24) drawM(ctx, p, m.x + RW, y, sp); if (m.x > RW - 24) drawM(ctx, p, m.x - RW, y, sp);
      },
      down(x, y) { ptr = { x, y }; }, move(x, y) { if (ptr) ptr = { x, y }; }, up() { ptr = null; if (m) m.vx *= 0.2; },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; },
    };
    function fill() {
      const L = api.level, e = easeOf('vine'); const maxGap = jumpH() * 0.72;
      while (nextY > camTop - 60) {
        const gap = Math.min(maxGap, (30 + L * 3.2) * rnd(0.8, 1.2)); nextY -= gap;
        const w = Math.max(24, 40 - L * 1.2) * rnd(0.9, 1.1) * (1 + e * 0.6); let type = 'n'; const r = Math.random();
        if (r < Math.min(0.4, 0.06 * (L - 1))) type = 'm';
        const lo = Math.max(w / 2 + 4, lastSolidX - 110), hi = Math.min(RW - w / 2 - 4, lastSolidX + 110);
        const px = rnd(lo, hi); lastSolidX = px;
        const p = { x: px, y: nextY, w, type, vx: (Math.random() < 0.5 ? -1 : 1) * Math.min(80, 25 + L * 5) * (1 - e * 0.7) };
        if (type === 'n' && Math.random() < 0.07) p.spring = 1; plats.push(p);
        if (L >= 2 && Math.random() < Math.min(0.35, 0.08 * (L - 1))) plats.push({ x: rnd(20, 160), y: nextY - gap * 0.5, w: 30, type: 'b' });
        const startY = curH > RH ? curH - 34 : 292;
        if (startY - nextY - lastGold > 700) { lastGold = startY - nextY; golds.push({ x: p.x, y: nextY - 26 }); }
      }
    }
    function drawPlat(ctx, P, p) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
      const dipOff = p.dipT > 0 ? Math.round(Math.sin((p.dipT / 0.34) * Math.PI * 2.5) * (p.dip || 3.5) * (p.dipT / 0.34)) : 0;
      const x = Math.round(p.x - p.w / 2), y = Math.round(p.y - camTop) + dipOff, w = Math.round(p.w);
      if (y < -20 || y > ch + 20) return;
      if (p.type === 'm') { P.rbox(x, y, w, 7, ['#2a3a1a', '#6a8a22', '#9cc23a', '#d0ec78']); for (let k = 6; k < w - 3; k += 8) P.vl(x + k, y + 1, 5, '#5a7a1a'); P.p(x + 2, y + 2, '#d8f490'); P.p(x + w - 3, y + 2, '#d8f490'); return; }
      if (p.type === 'b') {
        const palB = ['#3b2433', '#6e5844', '#b69e7c', '#dcc8a8'];
        if (p.broken) {
          const sep = Math.min(8, Math.round((p.vy || 0) * 0.025)), hw0 = Math.floor(w / 2) - 1;
          ctx.save(); ctx.globalAlpha = clamp(1 - (p.vy || 0) / 500, 0.25, 0.92);
          P.rbox(x - sep, y, hw0, 5, palB); P.r(x - sep + hw0 - 1, y + 1, 2, 3, '#dcc8a8');
          P.rbox(x + Math.ceil(w / 2) + 1 + sep, y + 3, hw0, 5, palB); P.r(x + Math.ceil(w / 2) + sep, y + 4, 2, 3, '#dcc8a8');
          ctx.restore(); return;
        }
        P.rbox(x, y, w, 5, palB);
        const mx0 = x + Math.floor(w / 2);
        P.p(mx0, y, '#3b2433'); P.p(mx0, y + 1, '#3b2433'); P.p(mx0 + 1, y + 2, '#3b2433'); P.p(mx0, y + 3, '#3b2433'); P.p(mx0, y + 4, '#3b2433');
        P.p(x + 5, y + 1, '#3b2433'); P.p(x + w - 6, y + 3, '#3b2433'); return;
      }
      P.rbox(x, y, w, 7, ['#3b2433', '#6b4423', '#8a5a2e', '#b07a46']); P.hl(x + 3, y + 3, w - 8, '#7a4c26'); P.hl(x + 4, y + 5, w - 10, '#5a361a');
      if (w > 18) { P.p(x + Math.round(w * 0.35), y + 3, '#5a361a'); P.p(x + Math.round(w * 0.68), y + 4, '#5a361a'); }
      P.ell(x + 2, y + 1, 5, 3, '#2f7a32'); P.ell(x + 1, y, 3, 2, '#4f9a4a'); P.p(x + 1, y, '#86dc68'); P.ell(x + w - 2, y + 2, 5, 3, '#2f7a32'); P.ell(x + w - 1, y + 1, 3, 2, '#58ad4a'); P.p(x + w - 1, y + 1, '#86dc68');
      if (p.spring) {
        const u = p.sprT > 0 ? 1 - p.sprT / 0.36 : 1, mx = x + Math.round(w / 2);
        const [stH, capY, crx, cry] = u < 0.22 ? [1, y - 2, 7.8, 2.6] : u < 0.55 ? [7, y - 8, 5.5, 4.5] : u < 0.80 ? [3, y - 4, 7.0, 3.2] : [4, y - 5, 6.5, 3.6];
        P.r(mx - 3, y - stH, 6, stH, '#3b2433'); P.r(mx - 2, y - stH, 4, stH, '#f0e6d0'); P.vl(mx - 2, y - stH, stH, '#fff8e8');
        P.ell(mx, capY, crx, cry, '#3b2433'); P.ell(mx, capY, crx - 1, cry - 0.6, '#e8453c');
        P.p(mx - 3, capY - 2, '#ffffff'); P.p(mx + 2, capY - 1, '#ffffff'); P.p(mx, capY - 3, '#ffffff');
      }
    }
    function drawBird(P, b) {
      if (b.warn > 0) {
        const ex = b.vx > 0 ? 4 : RW - 13, ey = clamp(Math.round(b.y - camTop) - 5, 56, Math.max(80, curH) - 24);
        const blink = Math.floor(M.gT * 14) & 1;
        P.r(ex, ey, 9, 11, '#3b2433'); P.r(ex + 1, ey + 1, 7, 9, blink ? '#e8453c' : '#ffd23a');
        pxText(P, '!', ex + 3, ey + 3, blink ? '#ffffff' : '#3b2433');
        P.r(b.vx > 0 ? ex + 9 : ex - 2, ey + 4, 2, 3, '#ffd23a');
        return;
      }
      const x = Math.round(b.x), y = Math.round(b.y - camTop), d = Math.sign(b.vx), wph = Math.floor(M.gT * 10 + b.x * 0.05) & 3, wy = [-5, -2, 2, -2][wph]; P.ell(x, y, 6, 4, '#3b2433'); P.ell(x, y, 5, 3, b.c); P.circ(x + d * 5, y - 2, 3, b.c); P.p(x + d * 6, y - 3, '#ffffff'); P.r(x + d * 8 - (d < 0 ? 2 : 0), y - 2, 3, 2, '#ffb02a'); P.r(x - d * 2 - 1, y + wy, 4, 3, PX.shade(b.c, 0.75)); P.r(x - d * 7 - 1, y - 1, 3, 2, PX.shade(b.c, 0.7)); }
    const vineHanging = () => once('vvines', () => tile(RW, 400, (P) => {
      for (let k = 0; k < 7; k++) {
        const x = (k * 37 + 11) % RW, y0 = (k * 97) % 400, len = 50 + (k * 13) % 50;
        for (const oy of [0, -400, 400]) {
          if (y0 + oy + len < 0 || y0 + oy > 400) continue;
          for (let j = 0; j < len; j++) P.p(x + Math.sin((j + k * 9) / 9) * 2, y0 + oy + j, '#1e4a2a');
          for (let j = 8; j < len; j += 12) P.ell(x + 2, y0 + oy + j, 3, 1.5, '#2f6a3a');
        }
      }
    }));
    function decor(ctx, P, zi) {
      const par = camTop * 0.35;
      if (zi <= 1) { const zone = maxH / (LH * 2), fade = zi === 0 ? 0.36 : 0.24 * (1 - Math.max(0, (zone - 1 - 0.6) / 0.4)); if (fade > 0.01) { const oy = ((-camTop * 0.12) % JH + JH) % JH; ctx.globalAlpha = fade; ctx.drawImage(jungle(), 0, Math.round(oy) - JH); ctx.drawImage(jungle(), 0, Math.round(oy)); ctx.globalAlpha = 1; } }
      if (zi <= 1) { const oy = Math.round(((-par) % 400 + 400) % 400), vh = vineHanging(); ctx.globalAlpha = zi === 0 ? 0.55 : 0.35; ctx.drawImage(vh, 0, oy - 400); ctx.drawImage(vh, 0, oy); ctx.globalAlpha = 1; }
      if (zi >= 1 && zi <= 3) { ctx.globalAlpha = 0.85; for (let k = 0; k < 4; k++) { const y = ((k * 131 - camTop * 0.25) % 420 + 420) % 420 - 50; ROOMS.cloud(P, (k * 61 + 20) % 200 - 10, y, 0.6 + (k % 2) * 0.3); } ctx.globalAlpha = 1; }
      if (zi >= 4) { for (let k = 0; k < 40; k++) { const y = ((PX.hash(k, 2, 7) * 500 - camTop * 0.1) % 500 + 500) % 500 - 90; P.p(Math.floor(PX.hash(k, 1, 7) * RW), y, (k + Math.floor(M.gT * 2)) % 7 ? '#c8d2ff' : '#ffffff'); } if (zi >= 5) { const y = ((200 - camTop * 0.05) % 600 + 600) % 600 - 100; P.circ(140, y, 14, '#c86ad8'); P.circ(136, y - 3, 6, '#e898f0'); P.hl(118, y + 1, 44, '#f0c8ff'); } }
    }
    return g;
  }

  return Vine;
});
