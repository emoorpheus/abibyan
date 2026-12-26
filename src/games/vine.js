'use strict';
MINI.register('vine', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, tip, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 2) Лианы — Doodle-Jump-style climbing
  // =====================================================================
  const VZ = [
    ['#163c28', '#1d4d32', '#26603c', '#327446', '#448a54', '#589e64'],
    ['#266844', '#348054', '#469866', '#5cb278', '#7cc88e', '#a4dca6'],
    ['#368ad2', '#4ea2e4', '#6ab8f0', '#8acef6', '#aedef9', '#d2eefc'],
    ['#6c447e', '#a4567c', '#d87266', '#ee965a', '#f8be74', '#ffe6a8'],
    ['#101536', '#18204c', '#222e64', '#2e3c78', '#3c4a8c', '#4c58a0'],
    ['#080614', '#0e0b22', '#161030', '#1e163e', '#281d4c', '#34265c'],
  ];
  // far jungle (trunks + canopy clumps) for depth; tiles vertically, drawn with slow parallax
  const JH = 360;
  function jungle() { return once('vjungle', () => tile(RW, JH, (P, x) => {
    const h = PX.hash, sh = '#0a2618', mid = '#143824', rim = '#285c3c';
    for (let k = 0; k < 6; k++) { const tx = Math.floor(8 + h(k, 1, 31) * (RW - 16)), w = 5 + Math.floor(h(k, 2, 31) * 7);
      for (let y = 0; y < JH; y++) { const wob = Math.round(Math.sin((y + k * 47) / 29 * Math.PI * 2 / 2) * 1.5); P.r(tx + wob, y, w, 1, sh); P.p(tx + wob, y, rim); if (w >= 7 && (y + k * 5) % 9 < 5) P.p(tx + wob + 2, y, mid); } }
    for (let k = 0; k < 30; k++) { const cx = h(k, 3, 41) * RW, cy = h(k, 4, 41) * JH, r = 7 + h(k, 5, 41) * 11;
      const parts = [[-0.7, 0.15, 0.75], [0, -0.3, 0.85], [0.75, 0.1, 0.7], [0.1, 0.25, 0.9]];
      for (const oy of [-JH, 0, JH]) { if (cy + oy < -r * 2 || cy + oy > JH + r * 2) continue; for (const [a, b, q] of parts) P.ell(cx + a * r - 1, cy + oy + b * r - 1, r * q, r * q * 0.62, rim); for (const [a, b, q] of parts) P.ell(cx + a * r, cy + oy + b * r, r * q, r * q * 0.62, sh); } }
    for (let k = 0; k < 14; k++) { const fx0 = Math.floor(h(k, 7, 51) * (RW - 10)), fy0 = Math.floor(h(k, 8, 51) * JH); P.vl(fx0, fy0, 8, rim); P.r(fx0 - 2, fy0 + 2, 5, 1, mid); P.r(fx0 - 1, fy0 + 5, 3, 1, rim); }
  })); }
  function vineSky(i, ch = RH) { return once('vsky_' + i + '_' + ch, () => tile(RW, ch, (P) => mgSkyBand(P, 0, ch, VZ[Math.min(VZ.length - 1, i)]))); }
  function Vine() {
    let m, plats, camTop, maxH, nextY, birds, golds, keys = {}, ptr = null, base, lastBird, lastGold, dead, curH = RH, sp = mkSpring(), vAcc = 0, lastSolidX = 90;
    let tipT = 3.0, tipJumps = 0, tipOn = true, streakT = 0, platSeed = 1;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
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
        hideTip();
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        if (up) {
          up.slimeFromX = up.x;
          up.slimeT = 1.6;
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
        m = { x: 90, y: startY - 2, vx: 0, vy: -v0(), sq: 0, happy: 0, inv: 0 }; sp = mkSpring(); camTop = 0; maxH = 0; base = 0; plats = []; birds = []; golds = []; dead = false; lastBird = 0; lastGold = 300; vAcc = 0; lastSolidX = 90; ptr = null; keys = {};
        tipT = 3.0; tipJumps = 0; tipOn = true; streakT = 0; platSeed = 1;
        plats.push({ x: 90, y: startY, w: 64, type: 'n', seed: platSeed++ }); nextY = startY; fill(); api.prog(0); tip('Веди пальцем по экрану!');
      },
      update(dt) {
        const L = api.level;
        if (m.sq > 0) m.sq -= dt; if (m.happy > 0) m.happy -= dt;
        if (m.inv > 0) m.inv = Math.max(0, m.inv - dt);
        if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - dt * 5);
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || tipJumps >= 2 || chAct) hideTip();
        }
        if (!M.quiet && !dead && m.vy < -560) {
          streakT -= dt;
          if (streakT <= 0) {
            streakT = 0.035;
            fx.spawn('streak', m.x + rnd(-12, 12), m.y - camTop - rnd(4, 24), { vx: 0, vy: 220, len: 0.055, life: 0.16, c: '#e8ffdf', alpha: 0.75 });
          }
        } else streakT = 0;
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
              if (p.type === 'b') {
                if (p.mini) {
                  p.mini = 0;
                  api.bonus(1, p.x, p.y - camTop - 12);
                  api.popnum(p.x, p.y - camTop - 14, '+1', '#ffe066', 0.5);
                  api.stars(p.x, p.y - camTop - 10, '#ffe066', 4);
                  snd('pop');
                }
                p.broken = 1; p.vy = 0; snd('crack'); for (let k = 0; k < 4; k++) fx.spawn('crumb', p.x + rnd(-10, 10), p.y - camTop, { c: '#b69e7c', sz: 2, vx: rnd(-30, 30), vy: rnd(-20, 20), g: 400, life: 0.8 }); continue;
              }
              m.y = p.y; m.vy = -v0(); m.sq = 0.12; tipJumps++; p.dip = 4.2; p.dipT = 0.34;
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
        // Collect mini-bananas on fragile branches when passing through mid-air
        if (!dead) for (const p of plats) {
          if (p.mini && !p.broken && Math.abs(p.x - m.x) < 14 && Math.abs((p.y - 10) - (m.y - 18 * GK(0.6))) < 16) {
            p.mini = 0;
            api.bonus(1, p.x, p.y - camTop - 12);
            api.popnum(p.x, p.y - camTop - 14, '+1', '#ffe066', 0.5);
            api.stars(p.x, p.y - camTop - 10, '#ffe066', 4);
            snd('pop');
          }
        }
        for (const p of plats) { if (p.sprT > 0) p.sprT -= dt; if (p.dipT > 0) p.dipT = Math.max(0, p.dipT - dt); if (p.slimeT > 0) p.slimeT = Math.max(0, p.slimeT - dt); }
        gSpring(sp, 1, 1, clamp(m.vx * 0.0009, -0.14, 0.14), dt);
        const startY = curH > RH ? curH - 34 : 292, camAnchor = curH > RH ? Math.round(curH * 0.44) : 140;
        const sy = m.y - camTop; if (sy < camAnchor) camTop = m.y - camAnchor;
        const h = startY - m.y; if (h > maxH) maxH = h;
        if (!api.over_) { const pr = (maxH - base) / LH; if (pr >= 1) { base += LH; api.levelUp(); } api.prog((maxH - base) / LH); }
        fill(); { const cut = camTop + Math.max(RH, curH) + 60; let w = 0; for (let i = 0; i < plats.length; i++) if (plats[i].y < cut) plats[w++] = plats[i]; plats.length = w; }
        // birds
        if (L >= 3 && maxH - lastBird > Math.max(260, 620 - L * 30)) { lastBird = maxH; const d = Math.random() < 0.5 ? 1 : -1; birds.push({ x: d > 0 ? -16 : RW + 16, y: camTop + rnd(48, 120), vx: d * (45 + L * 5) * (1 - easeOf('vine') * 0.7), c: pick(['#3a7ad8', '#e8453c', '#7a4ad8']), warn: 0.65 }); }
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; if (b.warn > 0) { b.warn -= dt; continue; } b.x += b.vx * dt; if (b.x < -30 || b.x > RW + 30 || b.y > camTop + Math.max(RH, curH) + 40) { birds.splice(i, 1); continue; }
          if (!dead && m.inv <= 0 && Math.abs(b.x - m.x) < 12 && Math.abs(b.y - (m.y - 28 * GK(0.6))) < 16 * (0.5 + 0.5 * GK(0.6))) {
            birds.splice(i, 1); snd('flap'); m.inv = 0.9; sp.flash = 0.85;
            gSquish(sp, 1.24, 0.78, 0.16); api.kick(Math.sign(b.vx) * 2.5, 1.5);
            for (let k = 0; k < 6; k++) fx.spawn('crumb', b.x, b.y - camTop, { c: b.c, sz: 2, vx: rnd(-40, 40), vy: rnd(-40, 20), g: 200, life: 0.8 });
            m.vx += Math.sign(b.vx || 1) * 55;
            m.vy = Math.min(m.vy, -80);
            api.hurt();
          }
        }
        // golden bananas
        for (let i = golds.length - 1; i >= 0; i--) { const gd = golds[i]; if (Math.abs(gd.x - m.x) < 12 && Math.abs(gd.y - (m.y - 26 * GK(0.6))) < 20) { golds.splice(i, 1); gSquish(sp, 0.88, 1.16); api.bonus(1, gd.x, gd.y - camTop - 10); api.stars(gd.x, gd.y - camTop, '#ffd23a', 6); api.ring(gd.x, gd.y - camTop, 3, 16, '#fff080', 0.3); } else if (gd.y > camTop + 440) golds.splice(i, 1); }
        if (!M.quiet && !dead && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.abs(h.x - m.x) < 12 && Math.abs(h.y - (m.y - camTop - 26 * GK(0.6))) < 14) {
              CHEEPS.mg.hitHazard(i);
              if (m.inv <= 0) {
                m.inv = 0.9; sp.flash = 0.85;
                m.vy = Math.min(m.vy, -80);
                gSquish(sp, 1.24, 0.78, 0.16); api.kick(0, 2);
                api.hurt();
              }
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
        const apex = Math.abs(m.vy) < 85, rising = m.vy <= -85;
        const p = mp(0.6, { pose: apex ? 'catch' : rising ? 'up' : 'fall', legs: rising ? 'tuck' : 'spread', ear: apex ? 0 : rising ? 1 : -1, hatLag: apex ? 0 : rising ? 1 : -1, tailMood: rising ? 'happy' : 'alert' });
        p.eyes.look = [Math.abs(m.vx) > 40 ? Math.sign(m.vx) : 0, apex ? 1 : rising ? -1 : 1];
        if (m.vy > 380) { p.eyes = { mode: 'wide' }; p.mouth = 'o'; } if (m.happy > 0) { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        if (dead) { p.eyes = { mode: 'wide' }; p.mouth = 'open'; p.open = 1; }
        const y = m.y - camTop;
        const blinkInv = m.inv > 0 && !dead && (Math.floor(M.gT * 16) & 1);
        if (blinkInv) { ctx.save(); ctx.globalAlpha = 0.55; }
        drawM(ctx, p, m.x, y, sp); if (m.x < 24) drawM(ctx, p, m.x + RW, y, sp); if (m.x > RW - 24) drawM(ctx, p, m.x - RW, y, sp);
        if (blinkInv) ctx.restore();
      },
      down(x, y) { hideTip(); ptr = { x, y }; }, move(x, y) { if (ptr) ptr = { x, y }; }, up() { ptr = null; if (m) m.vx *= 0.2; },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') { keys.L = d; if (d) hideTip(); } if (k === 'ArrowRight' || k === 'KeyD') { keys.R = d; if (d) hideTip(); } },
    };
    function fill() {
      const L = api.level, e = easeOf('vine'); const maxGap = jumpH() * 0.72;
      while (nextY > camTop - 60) {
        const gap = Math.min(maxGap, (30 + L * 3.2) * rnd(0.8, 1.2)); nextY -= gap;
        const w = Math.max(24, 40 - L * 1.2) * rnd(0.9, 1.1) * (1 + e * 0.6); let type = 'n'; const r = Math.random();
        if (r < Math.min(0.4, 0.06 * (L - 1))) type = 'm';
        const lo = Math.max(w / 2 + 4, lastSolidX - 110), hi = Math.min(RW - w / 2 - 4, lastSolidX + 110);
        const px = rnd(lo, hi); lastSolidX = px;
        const p = { x: px, y: nextY, w, type, seed: platSeed++, vx: (Math.random() < 0.5 ? -1 : 1) * Math.min(80, 25 + L * 5) * (1 - e * 0.7) };
        if (type === 'n' && Math.random() < 0.07) p.spring = 1; plats.push(p);
        if (L >= 2 && Math.random() < Math.min(0.35, 0.08 * (L - 1))) plats.push({ x: rnd(20, 160), y: nextY - gap * 0.5, w: 30, type: 'b', seed: platSeed++, mini: Math.random() < 0.40 ? 1 : 0 });
        const startY = curH > RH ? curH - 34 : 292;
        if (startY - nextY - lastGold > 700) { lastGold = startY - nextY; golds.push({ x: p.x, y: nextY - 26 }); }
      }
    }
    function drawPlat(ctx, P, p) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
      const dipOff = p.dipT > 0 ? Math.round(Math.sin((p.dipT / 0.34) * Math.PI * 2.5) * (p.dip || 3.5) * (p.dipT / 0.34)) : 0;
      const x = Math.round(p.x - p.w / 2), y = Math.round(p.y - camTop) + dipOff, w = Math.round(p.w);
      if (y < -20 || y > ch + 20) return;
      if (p.slimeT > 0 && p.slimeFromX !== undefined) {
        const fx0 = Math.round(p.slimeFromX), tx0 = Math.round(p.x), stepD = tx0 >= fx0 ? 5 : -5;
        ctx.save(); ctx.globalAlpha = clamp(p.slimeT / 1.2, 0.25, 0.85);
        for (let sx = fx0; stepD > 0 ? sx < tx0 : sx > tx0; sx += stepD) P.r(sx - 1, y + 2, 3, 2, '#9eff3a');
        ctx.restore();
      }
      if (p.type === 'm') {
        const dir = p.vx >= 0 ? 1 : -1, fl = (Math.floor(M.gT * 10) & 1);
        const wingC = fl ? '#7ef8ff' : '#ffd866';
        // Trailing motion dots behind moving direction
        const trailX = dir > 0 ? x - 6 : x + w + 4;
        ctx.save(); ctx.globalAlpha = 0.55;
        P.p(trailX, y + 3, '#d8faff');
        P.p(trailX - dir * 4, y + 3, '#8cd8ff');
        P.p(trailX - dir * 8, y + 3, '#58b4e8');
        ctx.restore();
        // Glowing wing endcaps
        P.r(x - 3, y + 1, 3, 5, '#1d3442'); P.r(x - 2, y + 2, 2, 3, wingC); P.p(x - 2, y + 1, '#ffffff');
        P.r(x + w, y + 1, 3, 5, '#1d3442'); P.r(x + w, y + 2, 2, 3, wingC); P.p(x + w + 1, y + 1, '#ffffff');
        P.rbox(x, y, w, 7, ['#1e3226', '#4a8c32', '#78c448', '#d0f890']);
        for (let k = 6; k < w - 3; k += 8) P.vl(x + k, y + 1, 5, '#3e7828');
        P.p(x + 2, y + 2, '#e8ffd0'); P.p(x + w - 3, y + 2, '#e8ffd0');
        if (p.slimeT > 0) { P.hl(x + 2, y, w - 4, '#9eff3a'); P.p(x + 4, y + 7, '#7ee028'); P.p(x + w - 5, y + 7, '#9eff3a'); }
        return;
      }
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
        P.p(x + 5, y + 1, '#3b2433'); P.p(x + w - 6, y + 3, '#3b2433');
        if (p.mini) {
          const bx = mx0, by = y - 10 + Math.round(Math.sin(M.gT * 5 + (p.seed || 0)) * 1.2);
          mgDiffuse(ctx, bx, by, 8, 8, '#ffe066', 0.35);
          P.r(bx - 2, by - 2, 4, 4, '#3b2433'); P.r(bx - 1, by - 2, 2, 3, '#ffd23a');
          P.p(bx + 1, by - 1, '#ffe888'); P.p(bx - 1, by - 3, '#6b4423');
        }
        return;
      }
      P.rbox(x, y, w, 7, ['#3b2433', '#6e4422', '#946234', '#b88248']); P.hl(x + 2, y + 1, w - 4, '#d49a58');
      P.hl(x + 3, y + 3, w - 8, '#7a4c26'); P.hl(x + 4, y + 5, w - 10, '#5a361a');
      if (w > 18) { P.p(x + Math.round(w * 0.35), y + 3, '#5a361a'); P.p(x + Math.round(w * 0.68), y + 4, '#5a361a'); }
      // Seeded hanging leaf tendrils & occasional tiny tropical orchid
      const ps = p.seed || Math.round(p.y);
      const nDec = Math.max(1, Math.floor(w / 14));
      for (let d = 0; d < nDec; d++) {
        const hv = PX.hash(ps, d, 71);
        const lx = x + 3 + Math.floor(hv * Math.max(2, w - 6));
        const len = 3 + Math.floor(PX.hash(ps, d, 73) * 5);
        P.vl(lx, y + 6, len, '#2c6830'); P.p(lx + 1, y + 6 + Math.floor(len * 0.5), '#58b448');
        if (PX.hash(ps, d, 79) > 0.72) {
          const flCol = PX.hash(ps, d, 83) > 0.5 ? '#ff92c2' : '#ffe878';
          P.p(lx, y, flCol); P.p(lx + 1, y, '#fff8e8'); P.p(lx, y - 1, flCol);
        }
      }
      if (p.slimeT > 0) { P.hl(x + 2, y, w - 4, '#9eff3a'); P.r(x + 5, y + 7, 2, 3, '#7ee028'); P.r(x + w - 8, y + 7, 2, 2, '#9eff3a'); }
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
      if (zi <= 1) { const zone = maxH / (LH * 2), fade = zi === 0 ? 0.30 : 0.20 * (1 - Math.max(0, (zone - 1 - 0.6) / 0.4)); if (fade > 0.01) { const oy = ((-camTop * 0.12) % JH + JH) % JH; ctx.globalAlpha = fade; ctx.drawImage(jungle(), 0, Math.round(oy) - JH); ctx.drawImage(jungle(), 0, Math.round(oy)); ctx.globalAlpha = 1; } }
      if (zi <= 1) { const oy = Math.round(((-par) % 400 + 400) % 400), vh = vineHanging(); ctx.globalAlpha = zi === 0 ? 0.55 : 0.35; ctx.drawImage(vh, 0, oy - 400); ctx.drawImage(vh, 0, oy); ctx.globalAlpha = 1; }
      if (zi >= 1 && zi <= 3) { ctx.globalAlpha = 0.85; for (let k = 0; k < 4; k++) { const y = ((k * 131 - camTop * 0.25) % 420 + 420) % 420 - 50; ROOMS.cloud(P, (k * 61 + 20) % 200 - 10, y, 0.6 + (k % 2) * 0.3); } ctx.globalAlpha = 1; }
      if (zi >= 4) { for (let k = 0; k < 40; k++) { const y = ((PX.hash(k, 2, 7) * 500 - camTop * 0.1) % 500 + 500) % 500 - 90; P.p(Math.floor(PX.hash(k, 1, 7) * RW), y, (k + Math.floor(M.gT * 2)) % 7 ? '#c8d2ff' : '#ffffff'); } if (zi >= 5) { const y = ((200 - camTop * 0.05) % 600 + 600) % 600 - 100; P.circ(140, y, 14, '#c86ad8'); P.circ(136, y - 3, 6, '#e898f0'); P.hl(118, y + 1, 44, '#f0c8ff'); } }
    }
    return g;
  }

  return Vine;
});
