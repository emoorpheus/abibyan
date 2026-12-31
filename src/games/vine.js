'use strict';
MINI.register('vine', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, tip, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 2) Лианы — Doodle-Jump-style climbing
  // =====================================================================
  const VZ = [
    ['#163e3c', '#205648', '#347452', '#6a9e5a', '#c8be6a', '#fae298'],
    ['#1e5a50', '#2b745a', '#429060', '#68aa60', '#9ec66c', '#d8dc96'],
    ['#2a78c8', '#4294de', '#64b2f2', '#8acaf8', '#b4e0fc', '#dff4fe'],
    ['#4c3068', '#8a446e', '#c85e5c', '#ea864c', '#f8b862', '#ffeba8'],
    ['#0a1230', '#121f48', '#1a2d5e', '#243c72', '#324886', '#46549c'],
    ['#060410', '#0c0820', '#140e30', '#1e1642', '#2a1f56', '#382a6c'],
  ];
  // far jungle (giant trunks + canopy clumps + buttress roots) for depth; tiles vertically, drawn with slow parallax
  const JH = 360;
  function jungle() { return once('vjungle_v2', () => tile(RW, JH, (P) => {
    const h = PX.hash, sh = '#061c1a', mid = '#0e2e28', rim = '#1e4e3a', moss = '#488c48', warm = '#8ec05a';
    for (let k = 0; k < 6; k++) {
      const tx = Math.floor(8 + h(k, 1, 31) * (RW - 16)), w = 6 + Math.floor(h(k, 2, 31) * 8);
      for (let y = 0; y < JH; y++) {
        const wob = Math.round(Math.sin((y + k * 47) / 29 * Math.PI) * 1.5);
        P.r(tx + wob, y, w, 1, sh);
        P.p(tx + wob, y, rim);
        if (w >= 8) P.p(tx + wob + 1, y, mid);
        if (w >= 7 && (y + k * 5) % 9 < 5) P.p(tx + wob + 2, y, mid);
        if ((y + k * 11) % 23 === 0) {
          P.r(tx + wob + 1, y, Math.max(2, w - 3), 2, moss);
          if (w >= 8) P.p(tx + wob + 1, y, warm);
        }
      }
    }
    for (let k = 0; k < 30; k++) {
      const cx = h(k, 3, 41) * RW, cy = h(k, 4, 41) * JH, r = 7 + h(k, 5, 41) * 11;
      const parts = [[-0.7, 0.15, 0.75], [0, -0.3, 0.85], [0.75, 0.1, 0.7], [0.1, 0.25, 0.9]];
      for (const oy of [-JH, 0, JH]) {
        if (cy + oy < -r * 2 || cy + oy > JH + r * 2) continue;
        for (const [a, b, q] of parts) P.ell(cx + a * r - 1, cy + oy + b * r - 1, r * q, r * q * 0.62, k % 3 === 0 ? moss : rim);
        for (const [a, b, q] of parts) P.ell(cx + a * r, cy + oy + b * r, r * q, r * q * 0.62, sh);
      }
    }
    for (let k = 0; k < 14; k++) {
      const fx0 = Math.floor(h(k, 7, 51) * (RW - 10)), fy0 = Math.floor(h(k, 8, 51) * JH);
      P.vl(fx0, fy0, 9, rim); P.r(fx0 - 2, fy0 + 2, 5, 1, mid); P.r(fx0 - 1, fy0 + 5, 3, 1, moss);
    }
  })); }
  // distant Mayan stone ruin silhouettes for misty jungle floor & sunlit canopy
  const RH_TILE = 260;
  function ruins() { return once('vruins', () => tile(RW, RH_TILE, (P) => {
    const sh = '#0d2624', hi = '#2e624e', warmHi = '#528a56', gly = '#183a32';
    // stepped pyramid silhouette on the right
    const px = 114, py = 205;
    for (let s = 0; s < 5; s++) {
      const tw = 56 - s * 10, tx = px - Math.floor(tw / 2), ty = py - s * 8;
      P.r(tx, ty, tw, 8, sh);
      P.hl(tx, ty, tw, s >= 3 ? warmHi : hi);
      P.r(tx + Math.floor(tw / 2) - 4, ty, 8, 8, gly);
    }
    // temple sanctuary atop pyramid with warm amber hearth glint
    P.r(px - 8, py - 50, 16, 10, sh); P.hl(px - 9, py - 51, 18, warmHi); P.r(px - 2, py - 46, 4, 6, '#081816');
    P.p(px - 1, py - 43, '#ffb84a'); P.p(px, py - 42, '#ffe898');
    // broken mossy stone arch on the left
    P.r(20, 162, 10, 56, sh); P.r(44, 174, 10, 44, sh); P.r(18, 154, 38, 10, sh);
    P.hl(18, 154, 38, hi); P.vl(20, 162, 40, hi); P.vl(44, 174, 30, hi);
    P.r(24, 152, 8, 2, '#488a50'); P.r(42, 152, 10, 3, '#488a50');
    P.p(25, 151, '#8ec05a'); P.p(44, 151, '#8ec05a');
    // stepped pillar near center
    P.r(74, 190, 9, 44, sh); P.hl(74, 190, 9, hi); P.r(72, 186, 13, 4, sh); P.hl(72, 186, 13, warmHi);
    // hanging moss silhouettes along arches
    P.vl(29, 164, 7, '#2f6a3a'); P.vl(38, 164, 11, '#2f6a3a'); P.vl(102, 198, 8, '#2f6a3a');
  })); }
  function vineSky(i, ch = RH) { const ci = ((i % VZ.length) + VZ.length) % VZ.length; return once('vsky_' + ci + '_' + ch, () => tile(RW, ch, (P) => mgSkyBand(P, 0, ch, VZ[Math.min(VZ.length - 1, ci)]))); }
  function Vine() {
    let m, plats, camTop, maxH, nextY, birds, bees, golds, pickups, banners, keys = {}, ptr = null, base, lastBird, lastBee, lastGold, lastCop, dead, curH = RH, sp = mkSpring(), vAcc = 0, lastSolidX = 90;
    let tipT = 3.0, tipJumps = 0, tipOn = true, streakT = 0, jetFxT = 0, wrapGlowT = 0, platSeed = 1, beeSeed = 1, cheepsModeIdx = 0;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
    const LH = 900, GR = 1000;
    const v0 = () => 520 * (1 - 0.08 * GAME.fat()), jumpH = () => v0() * v0() / (2 * GR);
    const pushBanner = (x, y, txt, c) => {
      if (M.quiet) return;
      banners.push({ x: clamp(Math.round(x), 36, RW - 36), y: Math.round(y), txt, c: c || '#ffe066', life: 0.9, age: 0 });
    };
    const g = {
      snapY: 150,
      onLevel(L) { if (L > 1 && L % 2 === 1) api.heal(); },
      get state() { return m ? { x: m.x, y: m.y, vx: m.vx, vy: m.vy, camTop } : null; },
      cheepsAnchor() {
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        return up ? { x: Math.round(up.x), y: Math.round(up.y - camTop) } : { x: 110, y: 140 };
      },
      cheepsApply(ev) {
        hideTip();
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        if (mode === 1) {
          return { pawTarget: up ? { x: Math.round(up.x), y: Math.round(up.y - camTop) } : { x: 110, y: 140 } };
        }
        if (mode === 2) {
          const pad = plats.find((p) => p.type === 'n' && !p.broken && !p.spring && (p.y - camTop) >= 56 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 80)) || up;
          if (pad) {
            pad.boogerPad = 1;
            pad.slimeT = 3.2;
            pad.dip = 4.5; pad.dipT = 0.34;
            api.stars(pad.x, pad.y - camTop, '#9eff3a', 4);
            return { pawTarget: { x: Math.round(pad.x), y: Math.round(pad.y - camTop) }, handledHazards: true };
          }
          return { pawTarget: { x: 110, y: 140 }, handledHazards: true };
        }
        if (up) {
          up.slimeFromX = up.x;
          up.slimeT = 1.6;
          up.dip = 5.5; up.dipT = 0.38;
          up.yankVx = ((ev && ev.side) || 1) * 78;
          up.yankT = 0.28;
          api.stars(up.x, up.y - camTop, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(up.x), y: Math.round(up.y - camTop) }, handledHazards: true };
        }
        return { pawTarget: { x: 110, y: 140 }, handledHazards: true };
      },
      cheepsBonked() {
        if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.clearHazards) CHEEPS.mg.clearHazards();
        for (const p of plats) {
          p.yankT = 0; p.yankVx = 0; p.slimeT = 0; p.slimeFromX = undefined; p.boogerPad = 0;
        }
        const gx = clamp(m.x, 18, RW - 18), gy = m.y - 46;
        golds.push({ x: gx, y: gy });
        api.stars(gx, gy - camTop, '#ffe066', 6);
      },
      init(L) {
        curH = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
        const startY = curH > RH ? curH - 34 : 292;
        m = { x: 90, y: startY - 2, vx: 0, vy: -v0(), sq: 0, happy: 0, inv: 0, jet: 0 };
        sp = mkSpring(); camTop = 0; maxH = 0; base = 0;
        plats = []; birds = []; bees = []; golds = []; pickups = []; banners = [];
        dead = false; lastBird = 0; lastBee = 180; lastGold = 300; lastCop = 600;
        vAcc = 0; lastSolidX = 90; ptr = null; keys = {};
        tipT = 3.0; tipJumps = 0; tipOn = true; streakT = 0; jetFxT = 0; wrapGlowT = 0; platSeed = 1; beeSeed = 1;
        plats.push({ x: 90, y: startY, w: 64, type: 'n', seed: platSeed++ }); nextY = startY; fill(); api.prog(0); tip('Веди пальцем по экрану!');
      },
      update(dt) {
        const L = Math.max(1, api.level || 1);
        if (m.sq > 0) m.sq -= dt; if (m.happy > 0) m.happy -= dt;
        if (m.inv > 0) m.inv = Math.max(0, m.inv - dt);
        if (wrapGlowT > 0) wrapGlowT = Math.max(0, wrapGlowT - dt);
        if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - dt * 5);
        for (let i = banners.length - 1; i >= 0; i--) {
          const bn = banners[i]; bn.age += dt; bn.y -= 18 * dt;
          if (bn.age >= bn.life) banners.splice(i, 1);
        }
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || tipJumps >= 2 || chAct) hideTip();
        }
        // Bamboo-copter soaring ascent FX
        if (m.jet > 0 && !dead) {
          m.jet = Math.max(0, m.jet - dt);
          m.happy = Math.max(m.happy, 0.2);
          if (!M.quiet) {
            jetFxT -= dt;
            if (jetFxT <= 0) {
              jetFxT = 0.03;
              fx.spawn('crumb', m.x + rnd(-5, 5), m.y - camTop + 2, { c: pick(['#ffe066', '#ffb43a', '#ffffff']), sz: 2, vx: rnd(-26, 26), vy: rnd(80, 150), g: 60, life: 0.28 });
              fx.spawn('puff', m.x + rnd(-4, 4), m.y - camTop + 4, { c: '#fff0b8', r0: 1.5, r1: 4.5, vx: rnd(-14, 14), vy: rnd(40, 80), life: 0.24, alpha: 0.65 });
              fx.spawn('streak', m.x + rnd(-16, 16), m.y - camTop - rnd(8, 28), { vx: 0, vy: 280, len: 0.075, life: 0.16, c: '#d8faff', alpha: 0.85 });
            }
          }
          if (m.jet <= 0) { m.vy = -v0() * 0.85; m.inv = Math.max(m.inv, 0.45); }
        } else if (!M.quiet && !dead && m.vy < -560) {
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
            if (ptr.x <= 6 || ptr.x >= RW - 6) {
              m.vx = ptr.x <= 6 ? -155 : 155;
              m.x += m.vx * VSTEP;
              if (m.x < 0) { m.x += RW; wrapGlowT = 0.25; }
              if (m.x >= RW) { m.x -= RW; wrapGlowT = 0.25; }
            } else {
              const tx = clamp(ptr.x, 4, RW - 4);
              const dx = tx - m.x;
              if (Math.abs(dx) <= 0.5) {
                m.x = tx; m.vx = 0;
              } else {
                const stepX = clamp(dx * (1 - Math.exp(-32 * VSTEP)), -420 * VSTEP, 420 * VSTEP);
                m.x += stepX;
                m.vx = stepX / VSTEP;
              }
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
            if (m.x < 0) { m.x += RW; wrapGlowT = 0.25; }
            if (m.x >= RW) { m.x -= RW; wrapGlowT = 0.25; }
          }
          const py = m.y;
          if (m.jet > 0 && !dead) {
            m.vy = -560;
          } else {
            m.vy = Math.min(600, m.vy + GR * VSTEP);
          }
          m.y += m.vy * VSTEP;
          if (!dead && m.jet <= 0 && m.vy > 0) for (const p of plats) {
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
                p.broken = 1; p.shakeT = 0.14; p.fallT = 0; p.vy = 0; snd('crack');
                api.kick(0, 1.4);
                if (!M.quiet) for (let k = 0; k < 8; k++) {
                  fx.spawn('crumb', p.x + rnd(-12, 12), p.y - camTop, { c: k % 3 === 0 ? '#dcc8a8' : k % 2 ? '#b69e7c' : '#6e5844', sz: k < 2 ? 3 : 2, vx: rnd(-56, 56), vy: rnd(-48, 16), g: 420, life: 0.78 });
                }
                continue;
              }
              m.y = p.y; m.vy = -v0(); m.sq = 0.14; tipJumps++; p.dip = p.spring ? 6.0 : 4.8; p.dipT = 0.40;
              if (p.spring) {
                m.vy = -v0() * 1.6; snd('spring'); m.happy = 0.9; p.sprT = 0.42;
                gSquish(sp, 0.72, 1.35); api.kick(0, 2.2);
                api.ring(p.x, p.y - camTop - 4, 3, 24, '#ff7868', 0.36, 0.58);
                api.ring(p.x, p.y - camTop - 4, 2, 16, '#ffe066', 0.28, 0.58);
                api.stars(p.x, p.y - camTop - 6, '#ffe066', 6);
                if (!M.quiet) {
                  const sporeCols = ['#fff4b0', '#ffe066', '#ff9e78', '#d8ff98'];
                  for (let k = 0; k < 10; k++) {
                    const ang = -Math.PI * 0.12 - (k / 9) * Math.PI * 0.76 + rnd(-0.1, 0.1);
                    const spd = rnd(28, 72);
                    fx.spawn('crumb', p.x + rnd(-6, 6), p.y - camTop - 5, { c: sporeCols[k & 3], sz: k % 3 === 0 ? 2 : 1, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 12, g: 55, life: rnd(0.48, 0.85) });
                  }
                }
                pushBanner(p.x, p.y - camTop - 18, 'СУПЕР-ПРЫЖОК!', '#ffe066');
              } else if (p.boogerPad) {
                m.vy = -v0() * 1.32; snd('spring'); m.happy = 0.65;
                gSquish(sp, 0.76, 1.3); api.kick(0, 1.8);
                api.ring(p.x, p.y - camTop - 3, 3, 18, '#9eff3a', 0.3);
                api.stars(p.x, p.y - camTop - 4, '#d8ff72', 5);
                pushBanner(p.x, p.y - camTop - 18, 'ШЛЁП!', '#9eff3a');
                p.boogerPad = 0; p.slimeT = 0;
              } else {
                snd('jump'); gSquish(sp, 0.82, 1.24);
                api.dust(m.x, p.y - camTop, p.type === 'm' ? '#d8f8b0' : '#a4d49e', 4);
                if (!M.quiet && p.type === 'n') {
                  const leafCols = ['#58b448', '#8ee068', '#c8e868', '#3e8c44'];
                  for (let k = 0; k < 5; k++) {
                    fx.spawn('crumb', m.x + rnd(-11, 11), p.y - camTop + 2, { c: leafCols[k & 3], sz: k % 2 ? 2 : 1, vx: rnd(-38, 38), vy: rnd(-28, -4), g: 110, life: rnd(0.55, 0.95) });
                  }
                }
              }
              break;
            }
          }
          for (const p of plats) {
            if (p.type === 'm') {
              p.x += p.vx * VSTEP;
              const loX = p.minX !== undefined ? p.minX : p.w / 2 + 2;
              const hiX = p.maxX !== undefined ? p.maxX : RW - p.w / 2 - 2;
              if (p.x < loX) { p.x = loX; p.vx = Math.abs(p.vx); }
              else if (p.x > hiX) { p.x = hiX; p.vx = -Math.abs(p.vx); }
            }
            if (p.yankT > 0) { p.yankT = Math.max(0, p.yankT - VSTEP); p.x = clamp(p.x + p.yankVx * VSTEP, p.w / 2 + 4, RW - p.w / 2 - 4); }
            if (p.broken) {
              if (p.shakeT > 0) p.shakeT = Math.max(0, p.shakeT - VSTEP);
              else { p.fallT = (p.fallT || 0) + VSTEP; p.vy += GR * VSTEP; p.y += p.vy * VSTEP; }
            }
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
        fill();
        { const cut = camTop + Math.max(RH, curH) + 60; let w = 0; for (let i = 0; i < plats.length; i++) if (plats[i].y < cut) plats[w++] = plats[i]; plats.length = w; }
        // Bamboo-copter pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pk = pickups[i];
          if (!dead && Math.abs(pk.x - m.x) < 16 && Math.abs(pk.y - (m.y - 22 * GK(0.6))) < 22) {
            pickups.splice(i, 1);
            m.jet = 2.8; m.happy = 2.8; m.inv = Math.max(m.inv, 3.0);
            snd('spring'); gSquish(sp, 0.72, 1.35); api.shake(2); api.kick(0, 2);
            api.ring(pk.x, pk.y - camTop, 4, 24, '#7ef8ff', 0.4);
            api.stars(pk.x, pk.y - camTop, '#ffe066', 7);
            pushBanner(pk.x, pk.y - camTop - 16, 'ПОЛЁТ!', '#7ef8ff');
          } else if (pk.y > camTop + Math.max(RH, curH) + 60) pickups.splice(i, 1);
        }
        // Buzzing Jungle Bees (L2+ patrol; stomp from above for +2 super bounce!)
        const sqL = Math.sqrt(Math.max(0, L - 1));
        if (L >= 2 && maxH - lastBee > Math.max(300, 540 - 65 * sqL)) {
          let by = camTop + rnd(44, 108);
          for (let k = 0; k < 4; k++) {
            const clash = bees.some((o) => Math.abs(o.baseY - by) < 54) || birds.some((o) => Math.abs(o.y - by) < 54);
            if (!clash) break;
            by = camTop + rnd(44, 116);
          }
          const okBee = !bees.some((o) => Math.abs(o.baseY - by) < 54) && !birds.some((o) => Math.abs(o.y - by) < 54);
          lastBee = maxH;
          if (okBee) {
            const bdir = Math.random() < 0.5 ? 1 : -1;
            bees.push({ x: clamp(rnd(28, RW - 28), 28, RW - 28), y: by, baseY: by, vx: bdir * (30 + Math.min(35, L * 3.2)) * (1 - easeOf('vine') * 0.55), ph: rnd(0, 6.28), id: beeSeed++, warn: 0.55 });
          }
        }
        for (let i = bees.length - 1; i >= 0; i--) {
          const be = bees[i];
          if (be.warn > 0) { be.warn = Math.max(0, be.warn - dt); continue; }
          be.x += be.vx * dt;
          if (be.x < 14) { be.x = 14; be.vx = Math.abs(be.vx); }
          else if (be.x > RW - 14) { be.x = RW - 14; be.vx = -Math.abs(be.vx); }
          be.y = be.baseY + Math.sin(M.gT * 7 + be.ph) * 2.5;
          if (be.y > camTop + Math.max(RH, curH) + 40) { bees.splice(i, 1); continue; }
          if (!dead) {
            const dxW = Math.min(Math.abs(be.x - m.x), RW - Math.abs(be.x - m.x));
            const dy = (m.y - 16 * GK(0.6)) - be.y;
            if (dxW < 14 && Math.abs(dy) < 16) {
              // Stomp from above!
              if (m.vy > 0 && m.y - 4 <= be.y + 5) {
                bees.splice(i, 1);
                m.vy = -v0() * 1.45; m.happy = 0.8; m.sq = 0.14;
                api.hitStop(0.03); api.shake(2.5); api.kick(0, 2.2);
                gSquish(sp, 0.72, 1.34);
                snd('spring');
                api.bonus(2, be.x, be.y - camTop - 10);
                api.popnum(be.x, be.y - camTop - 14, '+2', '#ffe066', 0.65);
                api.ring(be.x, be.y - camTop, 3, 20, '#ffe066', 0.34);
                api.stars(be.x, be.y - camTop, '#ffd23a', 6);
                if (!M.quiet) for (let k = 0; k < 5; k++) fx.spawn('crumb', be.x, be.y - camTop, { c: k % 2 ? '#ffd23a' : '#2b1822', sz: 2, vx: rnd(-48, 48), vy: rnd(-35, 25), g: 240, life: 0.65 });
              } else if (m.inv <= 0 && m.jet <= 0) {
                bees.splice(i, 1);
                m.inv = 1.15; sp.flash = 0.85;
                gSquish(sp, 1.24, 0.78, 0.16); api.kick(Math.sign(be.vx || 1) * 2.5, 1.5);
                if (!M.quiet) for (let k = 0; k < 5; k++) fx.spawn('crumb', be.x, be.y - camTop, { c: k % 2 ? '#ffd23a' : '#2b1822', sz: 2, vx: rnd(-40, 40), vy: rnd(-40, 20), g: 220, life: 0.7 });
                m.vx += Math.sign(be.vx || 1) * 32;
                m.vy = Math.min(m.vy, -v0() * 0.64);
                api.hurt();
              }
            }
          }
        }
        // birds
        if (L >= 3 && maxH - lastBird > Math.max(340, 640 - 80 * sqL)) {
          let by = camTop + rnd(48, 120);
          for (let k = 0; k < 4; k++) {
            const clash = bees.some((o) => Math.abs(o.baseY - by) < 54) || birds.some((o) => Math.abs(o.y - by) < 54);
            if (!clash) break;
            by = camTop + rnd(48, 128);
          }
          const okBird = !bees.some((o) => Math.abs(o.baseY - by) < 54) && !birds.some((o) => Math.abs(o.y - by) < 54);
          lastBird = maxH;
          if (okBird) {
            const d = Math.random() < 0.5 ? 1 : -1;
            birds.push({ x: d > 0 ? -16 : RW + 16, y: by, vx: d * (45 + L * 5) * (1 - easeOf('vine') * 0.7), c: pick(['#3a7ad8', '#e8453c', '#7a4ad8']), warn: 0.78 });
          }
        }
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; if (b.warn > 0) { b.warn -= dt; continue; } b.x += b.vx * dt; if (b.x < -30 || b.x > RW + 30 || b.y > camTop + Math.max(RH, curH) + 40) { birds.splice(i, 1); continue; }
          if (!dead && Math.abs(b.x - m.x) < 12 && Math.abs(b.y - (m.y - 28 * GK(0.6))) < 16 * (0.5 + 0.5 * GK(0.6))) {
            if (m.vy > 0 && m.y < b.y - 2) {
              birds.splice(i, 1);
              m.vy = -v0() * 1.45; m.happy = 0.8; m.sq = 0.14;
              api.hitStop(0.03); api.shake(2.5); api.kick(0, 2.2);
              gSquish(sp, 0.72, 1.34);
              snd('spring');
              api.bonus(2, b.x, b.y - camTop - 10);
              api.popnum(b.x, b.y - camTop - 14, '+2', '#ffe066', 0.65);
              api.ring(b.x, b.y - camTop, 3, 20, '#ffe066', 0.34);
              api.stars(b.x, b.y - camTop, b.c, 6);
              if (!M.quiet) for (let k = 0; k < 5; k++) fx.spawn('crumb', b.x, b.y - camTop, { c: b.c, sz: 2, vx: rnd(-48, 48), vy: rnd(-35, 25), g: 240, life: 0.65 });
            } else if (m.inv <= 0 && m.jet <= 0) {
              birds.splice(i, 1); snd('flap'); m.inv = 1.15; sp.flash = 0.85;
              gSquish(sp, 1.24, 0.78, 0.16); api.kick(Math.sign(b.vx) * 2.5, 1.5);
              for (let k = 0; k < 6; k++) fx.spawn('crumb', b.x, b.y - camTop, { c: b.c, sz: 2, vx: rnd(-40, 40), vy: rnd(-40, 20), g: 200, life: 0.8 });
              m.vx += Math.sign(b.vx || 1) * 32;
              m.vy = Math.min(m.vy, -v0() * 0.64);
              api.hurt();
            }
          }
        }
        // golden banana clusters
        for (let i = golds.length - 1; i >= 0; i--) { const gd = golds[i]; if (Math.abs(gd.x - m.x) < 14 && Math.abs(gd.y - (m.y - 26 * GK(0.6))) < 20) { golds.splice(i, 1); gSquish(sp, 0.88, 1.16); api.bonus(1, gd.x, gd.y - camTop - 10); api.popnum(gd.x, gd.y - camTop - 12, '+1', '#ffe066', 0.55); api.stars(gd.x, gd.y - camTop, '#ffd23a', 6); api.ring(gd.x, gd.y - camTop, 3, 16, '#fff080', 0.3); } else if (gd.y > camTop + Math.max(RH, curH) + 80) golds.splice(i, 1); }
        if (!M.quiet && !dead && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.abs(h.x - m.x) < 12 && Math.abs(h.y - (m.y - camTop - 26 * GK(0.6))) < 14) {
              CHEEPS.mg.hitHazard(i);
              if (m.inv <= 0 && m.jet <= 0) {
                m.inv = 1.15; sp.flash = 0.85;
                m.vy = Math.min(m.vy, -v0() * 0.64);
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
        const zone = maxH / (LH * 2), zi = clamp(Math.floor(zone), 0, VZ.length - 1), zf = zone - Math.floor(zone);
        ctx.drawImage(vineSky(zi, ch), 0, 0);
        if (zf > 0.65 && zi + 1 < VZ.length) {
          ctx.globalAlpha = (zf - 0.65) / 0.35;
          ctx.drawImage(vineSky(zi + 1, ch), 0, 0);
          ctx.globalAlpha = 1;
        }
        decor(ctx, P, zi, zf, ch);
        if (zi <= 3) {
          const sunY = zi === 3 ? Math.round(ch * 0.68) : 42;
          const sunCol = zi === 3 ? '#ffd890' : zi === 2 ? '#fffaf0' : '#ffe896';
          mgDiffuse(ctx, zi === 3 ? 90 : 138, sunY, zi === 3 ? 64 : 50, zi === 3 ? 42 : 40, sunCol, zi === 0 ? 0.22 : zi === 1 ? 0.24 : zi === 3 ? 0.30 : 0.20);
          drawSunRays(ctx, ch, M.gT, sunCol, zi === 0 ? 0.14 : zi === 1 ? 0.13 : zi === 3 ? 0.16 : 0.10);
        }
        for (const p of plats) drawPlat(ctx, P, p);
        // Drifting pollen / sunset embers / cosmic stardust
        if (!M.quiet) {
          const pColA = zi <= 1 ? '#c8f0a8' : zi === 2 ? '#ffffff' : zi === 3 ? '#ffd080' : '#c8d8ff';
          const pColB = zi <= 1 ? '#ffe888' : zi === 2 ? '#d8f4ff' : zi === 3 ? '#ff9858' : '#ffffff';
          for (let m0 = 0; m0 < 7; m0++) {
            const px0 = (m0 * 37 + Math.round(M.gT * (9 + m0 * 2))) % RW;
            const py0 = (m0 * 67 + Math.round(Math.sin(M.gT * 2 + m0) * 14)) % Math.max(80, ch);
            P.p(px0, py0, m0 % 2 ? pColA : pColB);
          }
        }
        // Floating Banana Clusters
        for (const gd of golds) {
          const gy0 = Math.round(gd.y - camTop + Math.sin(M.gT * 4 + gd.x) * 2.2);
          if (gy0 < -20 || gy0 > ch + 20) continue;
          mgDiffuse(ctx, gd.x, gy0, 15, 15, '#ffd84a', 0.45, { core: 0.35 });
          ctx.drawImage(ARTG.gold(), Math.round(gd.x - 8), gy0 - 8);
          if ((Math.floor(M.gT * 6 + gd.x) % 5) === 0) P.p(Math.round(gd.x + 5), gy0 - 5, '#ffffff');
        }
        // Bamboo-copter pickups
        for (const pk of pickups) {
          const py0 = Math.round(pk.y - camTop + Math.sin(M.gT * 5 + pk.x) * 2.5);
          if (py0 < -24 || py0 > ch + 24) continue;
          mgDiffuse(ctx, pk.x, py0, 16, 12, '#7ef8ff', 0.42, { core: 0.3 });
          drawCopter(P, Math.round(pk.x), py0, M.gT * 18);
        }
        for (const be of bees) drawBee(ctx, P, be);
        for (const b of birds) drawBird(P, b);

        // Expressive 4-phase Disney climber Abibyan:
        // launch stretch -> rising reach -> super-bounce tuck -> falling flail (+ apex hang)
        const apex = Math.abs(m.vy) < 95, rising = m.vy <= -95;
        const launchStretch = rising && m.sq > 0 && m.jet <= 0;
        const superTuck = rising && m.jet <= 0 && (m.vy < -560 || m.happy > 0.35);
        const fastFall = !rising && !apex && m.vy > 280;
        const poseName = m.jet > 0 ? 'up' : superTuck ? 'catch' : apex ? 'catch' : rising ? 'up' : 'fall';
        const legsName = m.jet > 0 ? 'spread'
          : superTuck ? 'tuck'
          : launchStretch ? 'kick'
          : apex ? 'tuck'
          : rising ? 'stand'
          : (fastFall && (Math.floor(M.gT * 14) & 1)) ? 'kick' : 'spread';
        const p = mp(0.6, {
          pose: poseName,
          legs: legsName,
          ear: m.jet > 0 ? 1 : apex ? 0 : rising ? 1 : -1,
          hatLag: m.jet > 0 ? 1 : apex ? 0 : rising ? 1 : -1,
          tailMood: rising || m.jet > 0 ? 'happy' : 'alert',
        });
        p.eyes.look = [Math.abs(m.vx) > 40 ? Math.sign(m.vx) : 0, m.jet > 0 ? -1 : apex ? 0 : rising ? -1 : 1];
        if (m.vy > 320) { p.eyes = { mode: 'wide' }; p.mouth = 'o'; }
        if (m.happy > 0 || m.jet > 0 || superTuck) { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        if (dead) { p.eyes = { mode: 'wide' }; p.mouth = 'open'; p.open = 1; }
        const y = m.y - camTop;
        const blinkInv = m.inv > 0 && m.jet <= 0 && !dead && (Math.floor(M.gT * 16) & 1);
        // Subtle edge-wrap shimmer when crossing side boundary
        if (wrapGlowT > 0 || m.x < 16 || m.x > RW - 16) {
          const ga = clamp(wrapGlowT > 0 ? wrapGlowT * 2.2 : (16 - Math.min(m.x, RW - m.x)) / 24, 0, 0.55);
          ctx.save(); ctx.globalAlpha = ga;
          const sy0 = Math.max(0, Math.round(y - 24));
          P.r(0, sy0, 2, 28, '#9ef8ff');
          P.r(RW - 2, sy0, 2, 28, '#9ef8ff');
          ctx.restore();
        }
        if (blinkInv) { ctx.save(); ctx.globalAlpha = 0.55; }
        drawM(ctx, p, m.x, y, sp);
        if (m.x < 24) drawM(ctx, p, m.x + RW, y, sp);
        if (m.x > RW - 24) drawM(ctx, p, m.x - RW, y, sp);
        if (m.jet > 0) {
          drawCopter(P, Math.round(m.x), Math.round(y - 29 * GK(0.6) - 4), M.gT * 34);
          if (m.x < 24) drawCopter(P, Math.round(m.x + RW), Math.round(y - 29 * GK(0.6) - 4), M.gT * 34);
          if (m.x > RW - 24) drawCopter(P, Math.round(m.x - RW), Math.round(y - 29 * GK(0.6) - 4), M.gT * 34);
        }
        if (blinkInv) ctx.restore();
        // Crisp Cyrillic pixel banners (СУПЕР-ПРЫЖОК! / ПОЛЁТ!)
        for (const bn of banners) {
          const k = bn.age / bn.life;
          ctx.save();
          ctx.globalAlpha = k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1;
          pxText(P, bn.txt, bn.x, bn.y, bn.c, 'center', { shadow: '#2a1628' });
          ctx.restore();
        }
      },
      down(x, y) { hideTip(); ptr = { x, y }; }, move(x, y) { if (ptr) ptr = { x, y }; }, up() { ptr = null; if (m) m.vx *= 0.2; },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') { keys.L = d; if (d) hideTip(); } if (k === 'ArrowRight' || k === 'KeyD') { keys.R = d; if (d) hideTip(); } },
    };
    function fill() {
      const L = Math.max(1, api.level || 1), e = easeOf('vine'), sq = Math.sqrt(Math.max(0, L - 1));
      const maxGap = jumpH() * 0.68;
      while (nextY > camTop - 60) {
        const gap = Math.min(maxGap, (30 + 13 * sq) * rnd(0.84, 1.12)); nextY -= gap;
        const w = Math.max(28, 42 - 4.2 * sq) * rnd(0.92, 1.08) * (1 + e * 0.6); let type = 'n'; const r = Math.random();
        if (L >= 2 && r < Math.min(0.36, 0.08 + 0.09 * sq)) type = 'm';
        const lo = Math.max(w / 2 + 4, lastSolidX - 88), hi = Math.min(RW - w / 2 - 4, lastSolidX + 88);
        const px = rnd(lo, hi); lastSolidX = px;
        const p = { x: px, y: nextY, w, type, seed: platSeed++, vx: (Math.random() < 0.5 ? -1 : 1) * Math.min(68, 25 + L * 5) * (1 - e * 0.7) };
        if (type === 'm') {
          const halfRail = Math.min(48, Math.max(26, Math.round(rnd(26, 48))));
          p.minX = Math.max(w / 2 + 4, Math.round(px - halfRail));
          p.maxX = Math.min(RW - w / 2 - 4, Math.round(px + halfRail));
          if (p.maxX - p.minX < 28) { p.minX = Math.round(w / 2 + 4); p.maxX = Math.round(RW - w / 2 - 4); }
        }
        if (type === 'n' && Math.random() < 0.11) p.spring = 1;
        plats.push(p);
        if (L >= 2 && Math.random() < Math.min(0.35, 0.08 * (L - 1))) {
          plats.push({ x: rnd(20, 160), y: nextY - gap * 0.5, w: 30, type: 'b', seed: platSeed++, mini: Math.random() < 0.42 ? 1 : 0 });
        }
        const startY = curH > RH ? curH - 34 : 292;
        if (startY - nextY - lastGold > 680) { lastGold = startY - nextY; golds.push({ x: p.x, y: nextY - 26 }); }
        if (startY - nextY - lastCop > 1150 && !p.spring && type === 'n') {
          lastCop = startY - nextY + rnd(0, 280);
          pickups.push({ x: clamp(p.x, 18, RW - 18), y: nextY - 18, kind: 'copter' });
        }
      }
    }
    function drawCopter(P, x, y, phase) {
      const s = Math.sin(phase);
      const span = 3 + Math.round(Math.abs(s) * 8);
      const ghost = 5 + Math.round(Math.abs(Math.cos(phase)) * 6);
      // Motion-blur translucent propeller disc sweep
      P.hl(x - ghost, y - 3, ghost * 2, '#9ef8ff');
      // Spinning golden-bamboo propeller blades with selective outline
      P.r(x - span - 1, y - 4, span * 2 + 2, 3, '#2a1822');
      P.hl(x - span, y - 3, span * 2, s >= 0 ? '#ffe066' : '#ffd040');
      P.hl(x - Math.max(1, Math.floor(span * 0.6)), y - 4, Math.max(2, Math.floor(span * 1.2)), '#fffae0');
      P.p(x - span, y - 3, '#ffffff'); P.p(x + span - 1, y - 3, '#ffffff');
      // Twin-tone hub & bamboo shaft
      P.r(x - 2, y - 2, 4, 4, '#2a1822'); P.r(x - 1, y - 1, 2, 2, '#7ef8ff'); P.p(x - 1, y - 1, '#e8ffff');
      P.r(x - 1, y + 2, 2, 4, '#3b2416'); P.p(x, y + 2, '#e2a65c'); P.p(x, y + 4, '#b87c3c');
    }
    function drawPlat(ctx, P, p) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
      const dipK = p.dipT > 0 ? p.dipT / 0.40 : 0;
      const bend = dipK > 0 ? Math.sin(dipK * Math.PI * 2.75) * (p.dip || 4.8) * dipK : 0;
      const dipOff = p.type === 'n' ? 0 : Math.round(bend);
      const x = Math.round(p.x - p.w / 2), y = Math.round(p.y - camTop) + dipOff, w = Math.round(p.w);
      if (y < -28 || y > ch + 28) return;
      if (p.slimeT > 0 && p.slimeFromX !== undefined) {
        const fx0 = Math.round(p.slimeFromX), tx0 = Math.round(p.x), stepD = tx0 >= fx0 ? 5 : -5;
        ctx.save(); ctx.globalAlpha = clamp(p.slimeT / 1.2, 0.25, 0.85);
        for (let sx = fx0; stepD > 0 ? sx < tx0 : sx > tx0; sx += stepD) P.r(sx - 1, y + 2, 3, 2, '#9eff3a');
        ctx.restore();
      }
      if (p.type === 'm') {
        // Subtle bamboo rail track & endpoint markers
        const rL = Math.round((p.minX !== undefined ? p.minX : w / 2 + 2) - w / 2 + 2);
        const rR = Math.round((p.maxX !== undefined ? p.maxX : RW - w / 2 - 2) + w / 2 - 2);
        ctx.save(); ctx.globalAlpha = 0.42;
        for (let rx = rL; rx <= rR; rx += 6) P.p(rx, y + 3, '#d8f8d0');
        P.r(rL - 2, y + 1, 2, 5, '#1e3226'); P.p(rL - 1, y + 2, '#ffe066');
        P.r(rR, y + 1, 2, 5, '#1e3226'); P.p(rR, y + 2, '#ffe066');
        ctx.restore();
        const dir = p.vx >= 0 ? 1 : -1, fl = (Math.floor(M.gT * 10) & 1);
        const wingC = fl ? '#7ef8ff' : '#ffd866';
        // Trailing motion dots behind moving direction
        const trailX = dir > 0 ? x - 6 : x + w + 4;
        ctx.save(); ctx.globalAlpha = 0.55;
        P.p(trailX, y + 3, '#d8faff');
        P.p(trailX - dir * 4, y + 3, '#8cd8ff');
        P.p(trailX - dir * 8, y + 3, '#58b4e8');
        ctx.restore();
        // Sliding brass/cyan endcaps
        P.r(x - 3, y + 1, 3, 5, '#1d3442'); P.r(x - 2, y + 2, 2, 3, wingC); P.p(x - 2, y + 1, '#ffffff');
        P.r(x + w, y + 1, 3, 5, '#1d3442'); P.r(x + w, y + 2, 2, 3, wingC); P.p(x + w + 1, y + 1, '#ffffff');
        P.rbox(x, y, w, 7, ['#1e3226', '#4a8c32', '#78c448', '#d0f890']);
        for (let k = 7; k < w - 3; k += 8) { P.vl(x + k, y + 1, 5, '#2e6020'); P.p(x + k + 1, y + 1, '#e8ffd0'); }
        P.p(x + 2, y + 2, '#e8ffd0'); P.p(x + w - 3, y + 2, '#e8ffd0');
        if (p.slimeT > 0) { P.hl(x + 2, y, w - 4, '#9eff3a'); P.p(x + 4, y + 7, '#7ee028'); P.p(x + w - 5, y + 7, '#9eff3a'); }
        return;
      }
      if (p.type === 'b') {
        const palB = ['#3b2433', '#6e5844', '#b69e7c', '#dcc8a8'];
        if (p.broken) {
          if (p.shakeT > 0) {
            const jx = (Math.floor(M.gT * 60) & 1) ? 2 : -2;
            P.rbox(x + jx, y, w, 5, ['#3b2433', '#8c4430', '#ffd890', '#ffffff']);
            const mx0 = x + jx + Math.floor(w / 2);
            P.vl(mx0, y, 5, '#3b2433');
            P.p(mx0 - 1, y + 2, '#ffe898'); P.p(mx0 + 1, y + 3, '#ffe898');
            return;
          }
          // Split into 2 discrete tumbling pixel halves (pure stepped frames)
          const ft = p.fallT || 0;
          const sep = Math.min(18, Math.round(ft * 46)), hw0 = Math.max(8, Math.floor(w / 2) - 1);
          const tum = Math.floor(ft * 14) & 3;
          ctx.save(); ctx.globalAlpha = clamp(1 - (p.vy || 0) / 520, 0.18, 0.94);
          const drawHalf = (hx, hy, flipSide, phase) => {
            if (phase === 0) {
              P.rbox(hx, hy, hw0, 5, palB);
              P.r(flipSide < 0 ? hx + hw0 - 1 : hx, hy + 1, 2, 3, '#dcc8a8');
            } else if (phase === 1) {
              const s0 = Math.max(4, Math.floor(hw0 / 2));
              P.rbox(hx, hy - flipSide * 2, s0, 5, palB);
              P.rbox(hx + s0 - 1, hy + flipSide * 2, hw0 - s0 + 1, 5, palB);
            } else if (phase === 2) {
              const vx0 = hx + Math.floor(hw0 / 2) - 2;
              P.rbox(vx0, hy - 3, 5, Math.min(12, hw0), palB);
              P.p(vx0 + 1, hy - 2, '#dcc8a8');
            } else {
              const s0 = Math.max(4, Math.floor(hw0 / 2));
              P.rbox(hx, hy + flipSide * 2, s0, 5, palB);
              P.rbox(hx + s0 - 1, hy - flipSide * 2, hw0 - s0 + 1, 5, palB);
            }
          };
          drawHalf(x - sep, y + Math.round(ft * 6), -1, tum);
          drawHalf(x + Math.ceil(w / 2) + 1 + sep, y + 3 + Math.round(ft * 18), 1, (tum + 1) & 3);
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
      // Flexing mossy solid bough: segmented parabolic deflection across width
      const centerBend = Math.round(bend);
      const boughYAt = (sx) => {
        if (Math.abs(bend) < 0.15) return y;
        const u = ((sx - (x + w * 0.5)) / (w * 0.5));
        return y + Math.round(bend * Math.max(0, 1 - u * u));
      };
      const segW = 2;
      for (let i = 0; i < w; i += segW) {
        const sw = Math.min(segW, w - i);
        const sx = x + i;
        const sy = boughYAt(sx + sw * 0.5);
        const isEdge = i === 0 || i + segW >= w;
        // Bark silhouette & hue-shifted cool-shadow / warm-top wood ramp
        P.r(sx, sy, sw, 7, '#2e1a28');
        if (!isEdge) {
          P.r(sx, sy + 1, sw, 5, '#8a5832');
          P.r(sx, sy + 4, sw, 2, '#583624');
          // Moss cap with warm sunlit rim
          P.r(sx, sy, sw, 2, '#1e5a34');
          P.r(sx, sy + 1, sw, 1, '#4aa848');
          if (i >= 2 && i < w - 5) P.r(sx, sy, sw, 1, '#8ee068');
          if (i >= 4 && i < w - 9 && ((i >> 1) % 3 !== 0)) P.p(sx, sy, '#d0f898');
        } else {
          P.r(sx, sy + 2, sw, 3, '#6e4422');
          P.p(sx, sy + 1, '#4aa848');
        }
      }
      // Wood grain knot details
      if (w > 18) {
        const kx1 = x + Math.round(w * 0.35), kx2 = x + Math.round(w * 0.68);
        P.p(kx1, boughYAt(kx1) + 3, '#4a2c1c');
        P.p(kx2, boughYAt(kx2) + 4, '#4a2c1c');
      }
      // Seeded hanging leaf tendrils & occasional tiny tropical orchid
      const ps = p.seed || Math.round(p.y);
      const nDec = Math.max(1, Math.floor(w / 14));
      for (let d = 0; d < nDec; d++) {
        const hv = PX.hash(ps, d, 71);
        const lx = x + 3 + Math.floor(hv * Math.max(2, w - 6));
        const ly = boughYAt(lx);
        const len = 3 + Math.floor(PX.hash(ps, d, 73) * 5);
        const sway = Math.round(Math.sin(M.gT * 2.4 + ps + d) * 0.6);
        P.vl(lx, ly + 6, len, '#1e5a34');
        P.p(lx + 1 + sway, ly + 6 + Math.floor(len * 0.5), '#58b448');
        if (PX.hash(ps, d, 79) > 0.70) {
          const flCol = PX.hash(ps, d, 83) > 0.5 ? '#ff7ab2' : '#ffe866';
          P.p(lx, ly, flCol); P.p(lx + 1, ly, '#fff8e8'); P.p(lx, ly - 1, flCol);
        }
      }
      if (p.boogerPad) {
        const syB = y + centerBend;
        P.r(x + 2, syB - 2, w - 4, 3, '#4e9c22');
        P.hl(x + 3, syB - 2, w - 6, '#9eff3a');
        P.p(x + 5, syB - 1, '#e8ffbe');
        P.r(x + 6, syB + 7, 2, 3, '#7ee028');
        P.r(x + w - 9, syB + 7, 2, 4, '#9eff3a');
      } else if (p.slimeT > 0) {
        const syC = y + centerBend;
        P.hl(x + 2, syC, w - 4, '#9eff3a');
        P.r(x + 5, syC + 7, 2, 3, '#7ee028');
        P.r(x + w - 8, syC + 7, 2, 2, '#9eff3a');
      }
      if (p.spring) {
        // Multi-phase compressing & rebounding red trampoline mushroom
        const u = p.sprT > 0 ? 1 - p.sprT / 0.42 : 1, mx = x + Math.round(w / 2), my = y + centerBend;
        const [stH, capY, crx, cry] = u < 0.18 ? [1, my - 2, 9.0, 2.2]
          : u < 0.45 ? [8, my - 9, 5.2, 4.8]
          : u < 0.72 ? [2, my - 3, 7.8, 2.8]
          : u < 0.90 ? [5, my - 6, 6.2, 3.9]
          : [4, my - 5, 6.8, 3.6];
        P.r(mx - 3, my - stH, 6, stH, '#2e1a28');
        P.r(mx - 2, my - stH, 4, stH, '#e8dcc2');
        P.vl(mx - 2, my - stH, stH, '#fffaf0');
        // Underside gills
        P.ell(mx, capY + 1.2, crx - 0.8, Math.max(1.2, cry * 0.52), '#d8b498');
        // Crisp red-to-coral mushroom cap with spots
        P.ell(mx, capY, crx, cry, '#2e1a28');
        P.ell(mx, capY, crx - 1, Math.max(1, cry - 0.6), '#d83838');
        P.ell(mx, capY - 0.8, Math.max(2, crx - 2.4), Math.max(0.8, cry - 1.5), '#ff5c4a');
        P.p(mx - 3, capY - 2, '#fffaf0'); P.p(mx + 2, capY - 1, '#fffaf0'); P.p(mx, capY - 2, '#ffe888');
      }
    }
    function drawBee(ctx, P, be) {
      const x = Math.round(be.x), y = Math.round(be.y - camTop);
      if (y < -20 || y > Math.max(RH, curH) + 20) return;
      const d = be.vx >= 0 ? 1 : -1;
      const flap = (Math.floor(M.gT * 24 + be.ph) & 1) ? -5 : -3;
      const fading = be.warn > 0;
      if (fading) {
        ctx.save();
        ctx.globalAlpha = clamp(1 - be.warn / 0.55, 0.25, 0.78);
      }
      // Translucent fluttering wings
      P.ell(x - d * 2, y + flap, 3, 2, '#d8f8ff');
      P.ell(x + d * 1, y + flap + 1, 2, 1.5, '#ffffff');
      // Crisp dark outline + yellow/black striped body
      P.ell(x, y, 6, 4.5, '#2b1822');
      P.ell(x, y, 5, 3.5, '#ffd23a');
      P.vl(x - 2, y - 3, 6, '#2b1822'); P.vl(x + 1, y - 3, 6, '#2b1822');
      // Eye highlight & tiny stinger
      P.p(x + d * 3, y - 1, '#2b1822'); P.p(x + d * 3, y - 2, '#ffffff');
      P.r(x - d * 6 - (d > 0 ? 1 : 0), y, 2, 1, '#2b1822');
      if (fading) {
        ctx.restore();
        const bl = Math.floor(M.gT * 14) & 1;
        const wy = clamp(y - 16, 44, Math.max(80, curH) - 24);
        P.r(x - 4, wy, 9, 9, '#3b2433');
        P.r(x - 3, wy + 1, 7, 7, bl ? '#e8453c' : '#ffd23a');
        pxText(P, '!', x, wy + 2, bl ? '#ffffff' : '#3b2433', 'center');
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
    const vineHanging = () => once('vvines_v2', () => tile(RW, 400, (P) => {
      for (let k = 0; k < 7; k++) {
        const x = (k * 37 + 11) % RW, y0 = (k * 97) % 400, len = 62 + (k * 13) % 58;
        for (const oy of [0, -400, 400]) {
          if (y0 + oy + len < 0 || y0 + oy > 400) continue;
          // Curved anchor branch silhouette gripping the vine top so nothing floats in mid-air
          const bx0 = x, by0 = y0 + oy;
          P.r(bx0 - 6, by0 - 2, 13, 3, '#102c26');
          P.hl(bx0 - 5, by0 - 2, 10, '#2a6244');
          P.r(bx0 - 3, by0 + 1, 7, 2, '#163a30');
          // Continuous braided emerald vine stem
          for (let j = 0; j < len; j++) {
            const vx = Math.round(x + Math.sin((j + k * 9) / 10) * 2.2);
            P.r(vx, by0 + j, j < len - 10 ? 2 : 1, 1, '#12362c');
            if (j % 2 === 0 && j < len - 12) P.p(vx, by0 + j, '#2e7246');
          }
          // Paired leaves & tropical blossoms directly attached to the vine stem
          for (let j = 10; j < len - 4; j += 14) {
            const vx = Math.round(x + Math.sin((j + k * 9) / 10) * 2.2);
            const side = ((k + j) % 28 === 0) ? 1 : -1;
            P.ell(vx + side * 3, by0 + j, 3, 1.5, '#2b6a42');
            P.p(vx + side * 4, by0 + j, '#58a854');
            if ((k + j) % 28 === 0) {
              const fc = k % 3 === 0 ? '#ff6472' : k % 2 ? '#ff92cc' : '#ffd858';
              const fx0 = vx + side * 2, fy0 = by0 + j;
              P.p(fx0 - 1, fy0, fc); P.p(fx0 + 1, fy0, fc);
              P.p(fx0, fy0 - 1, fc); P.p(fx0, fy0 + 1, fc);
              P.p(fx0, fy0, '#fff8d0');
            }
          }
          // Attached tip blossom bud hanging cleanly off the bottom end of the vine
          const tx = Math.round(x + Math.sin((len + k * 9) / 10) * 2.2), ty = by0 + len;
          if (ty >= 2 && ty <= 398) {
            const tc = k % 3 === 0 ? '#ff7482' : k % 2 ? '#ffa0d0' : '#ffe066';
            P.p(tx - 1, ty, tc); P.p(tx + 1, ty, tc); P.p(tx, ty + 1, tc); P.p(tx, ty, '#fff8d0');
          }
        }
      }
    }));
    function decor(ctx, P, zi, zf, ch) {
      const par = camTop * 0.35;
      if (zi <= 1) {
        const zone = maxH / (LH * 2);
        const rFade = zi === 0 ? 0.38 : 0.24 * (1 - Math.max(0, (zone - 1 - 0.55) / 0.45));
        if (rFade > 0.01) {
          const ry = ((-camTop * 0.07) % RH_TILE + RH_TILE) % RH_TILE;
          ctx.globalAlpha = rFade;
          ctx.drawImage(ruins(), 0, Math.round(ry) - RH_TILE);
          ctx.drawImage(ruins(), 0, Math.round(ry));
          ctx.globalAlpha = 1;
        }
        // Subtle atmospheric depth fog between ruins and canopy trunks
        if (zi === 0 && ch > 80) {
          ctx.save(); ctx.globalAlpha = 0.10;
          P.r(0, Math.round(ch * 0.56), RW, Math.round(ch * 0.22), '#68b896');
          ctx.restore();
        }
        const fade = zi === 0 ? 0.34 : 0.22 * (1 - Math.max(0, (zone - 1 - 0.6) / 0.4));
        if (fade > 0.01) {
          const oy = ((-camTop * 0.12) % JH + JH) % JH;
          ctx.globalAlpha = fade;
          ctx.drawImage(jungle(), 0, Math.round(oy) - JH);
          ctx.drawImage(jungle(), 0, Math.round(oy));
          ctx.globalAlpha = 1;
        }
        const oy2 = Math.round(((-par) % 400 + 400) % 400), vh = vineHanging();
        ctx.globalAlpha = zi === 0 ? 0.58 : 0.36;
        ctx.drawImage(vh, 0, oy2 - 400); ctx.drawImage(vh, 0, oy2);
        ctx.globalAlpha = 1;
      }
      if (zi >= 1 && zi <= 3) {
        const rimCol = zi === 3 ? '#ffe8b0' : '#fff8e0';
        ctx.globalAlpha = zi === 3 ? 0.78 : 0.88;
        for (let k = 0; k < 5; k++) {
          const y = ((k * 117 - camTop * 0.22) % 460 + 460) % 460 - 50;
          const drift = Math.round(M.gT * (k % 2 ? 3 : -2));
          const cx = ((k * 57 + 20 + drift) % 210 + 210) % 210 - 15;
          ROOMS.cloud(P, cx, y, 0.58 + (k % 3) * 0.22);
          P.hl(Math.round(cx - 6), Math.round(y - 5), 12, rimCol);
        }
        ctx.globalAlpha = 1;
      }
      if (zi >= 4) {
        // Shimmering stratosphere aurora ribbons
        const aurA = zi === 4 ? 0.16 : 0.12;
        const aurCols = ['#38f0b8', '#48d4f8', '#b870f8'];
        ctx.save();
        for (let r = 0; r < 3; r++) {
          const baseY = Math.round(((46 + r * 38 - camTop * 0.04) % (ch + 40) + (ch + 40)) % (ch + 40) - 20);
          ctx.globalAlpha = aurA - r * 0.02;
          for (let sx = 0; sx < RW; sx += 4) {
            const wave = Math.round(Math.sin(sx * 0.045 + M.gT * (0.9 + r * 0.25) + r * 2.1) * 9);
            const h0 = 6 + ((Math.floor(sx / 8) + r) & 3) * 2;
            P.r(sx, baseY + wave, 4, h0, aurCols[r]);
          }
        }
        ctx.restore();
        for (let k = 0; k < 46; k++) {
          const sy = ((PX.hash(k, 2, 7) * 500 - camTop * 0.1) % 500 + 500) % 500 - 90;
          const sx = Math.floor(PX.hash(k, 1, 7) * RW);
          const tw = (k + Math.floor(M.gT * 2.5)) % 7 === 0;
          P.p(sx, sy, tw ? '#ffffff' : k % 3 ? '#c8d2ff' : '#ffd8a8');
          if (tw && k % 5 === 0) { P.p(sx - 1, sy, '#9ab0ff'); P.p(sx + 1, sy, '#9ab0ff'); P.p(sx, sy - 1, '#9ab0ff'); P.p(sx, sy + 1, '#9ab0ff'); }
        }
        if (zi >= 5) {
          const py = ((200 - camTop * 0.05) % 600 + 600) % 600 - 100;
          P.circ(140, py, 14, '#c86ad8'); P.circ(136, py - 3, 6, '#e898f0'); P.hl(118, py + 1, 44, '#f0c8ff');
          // crescent moon high left
          P.circ(38, Math.round(((110 - camTop * 0.03) % 540 + 540) % 540 - 60), 9, '#fff2c4');
          P.circ(42, Math.round(((108 - camTop * 0.03) % 540 + 540) % 540 - 60), 8, '#0a061c');
        }
      }
      // Misty ground haze band near jungle floor
      if (zi === 0 && ch > 80) {
        const hazeA = clamp(0.20 * (1 - maxH / (LH * 0.9)), 0, 0.20);
        if (hazeA > 0.01) {
          ctx.save(); ctx.globalAlpha = hazeA;
          P.r(0, ch - 36, RW, 36, '#84d8a4');
          ctx.restore();
        }
      }
    }
    return g;
  }

  return Vine;
});
