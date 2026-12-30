'use strict';
MINI.register('stack', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, laterSfx, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // 6) Банановая башня — tower crane carrying stenciled banana crates.
  // Smooth altitude lighting: sunlit morning -> golden sunset -> starlit night.
  // Perfect-drop chain (ТОЧНО! ×N) flashes gold, adds hit-stop, and restores
  // +2px crate width on ×3+ streaks (capped at SBW). Zero angle transform calls.
  // =====================================================================
  const SCH = 13, SBW = 60, SGND = 300, STOP = 236;
  const ST_SKIES = [
    ['#2e7ed0', '#4ca0e6', '#7ac0f4', '#a8dcfa', '#d0ecfc', '#eef7e2'], // Sunlit Morning
    ['#5a347c', '#9c4e7e', '#d66e5e', '#f09a4e', '#f9c870', '#ffebb4'], // Golden Sunset
    ['#0a0f26', '#11193b', '#1b2754', '#27386e', '#344985', '#475e9c'], // Starlit Night
  ];
  function bgStack(ch = RH, idx = 0) {
    return once('bgStack_v143_' + ch + '_' + idx, () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, ch, ST_SKIES[idx % 3]);
      if (idx === 2) {
        // Twinkling starfield & soft crescent moon baked into night sky
        for (let k = 0; k < 44; k++) {
          const sx = Math.floor(PX.hash(k, 1, 88) * RW);
          const sy = 14 + Math.floor(PX.hash(k, 2, 88) * Math.max(90, ch - 110));
          P.p(sx, sy, k % 6 === 0 ? '#ffffff' : k % 3 === 0 ? '#dce8ff' : '#9ab0e8');
        }
        P.circ(146, 62, 8, '#fff4bf');
        P.circ(150, 60, 7, ST_SKIES[2][1]);
      } else if (idx === 1) {
        // High sunset clouds with warm amber undersides
        for (let k = 0; k < 3; k++) {
          ROOMS.cloud(P, 20 + k * 56, 56 + (k % 2) * 28, 0.56 + (k % 2) * 0.14);
        }
      } else {
        // Crisp sunlit morning clouds
        for (let k = 0; k < 4; k++) {
          ROOMS.cloud(P, 16 + k * 46, 48 + (k % 2) * 30 + k * 10, 0.54 + (k % 3) * 0.14);
        }
      }
    }));
  }
  function drawPalmSil(P, x, baseY, h, lean, col, hi) {
    // Stylized pixel palm silhouette swaying gently
    const topX = Math.round(x + lean);
    const topY = Math.round(baseY - h);
    for (let i = 0; i <= h; i++) {
      const t = i / Math.max(1, h);
      const px = Math.round(x + lean * t * t);
      const py = Math.round(baseY - i);
      P.r(px, py, i < h * 0.35 ? 2 : 1, 1, col);
    }
    // Radiating tropical fronds
    const fronds = [
      [-6, -3], [-8, 0], [-5, 3],
      [6, -3], [8, 0], [5, 3],
      [-2, -5], [2, -5],
    ];
    for (let fi = 0; fi < fronds.length; fi++) {
      const fx0 = fronds[fi][0], fy0 = fronds[fi][1];
      P.line(topX, topY, topX + fx0, topY + fy0, col);
      P.p(topX + Math.round(fx0 * 0.55), topY + Math.round(fy0 * 0.55) - 1, hi);
    }
    P.p(topX, topY + 1, col);
  }
  function farSkyline(idx = 0) {
    return once('stFar_v143_' + idx, () => tile(RW, 118, (P) => {
      const col = ['#7e9ebe', '#8f697e', '#1a264b'][idx % 3];
      const hi = ['#a8c8e2', '#c89296', '#2e4175'][idx % 3];
      const ridge = ['#5f8a7a', '#6d5066', '#14223d'][idx % 3];
      // Distant rounded tropical jungle canopy mounds
      for (let m = 0; m < 7; m++) {
        const mx = m * 29 + 6, mr = 14 + Math.floor(PX.hash(m, 3, 55) * 9);
        P.circ(mx, 116, mr, ridge);
      }
      // Distant skyline towers + antennae
      for (let k = 0; k < 10; k++) {
        const w = 16 + Math.floor(PX.hash(k, 1, 31) * 14);
        const h = 44 + Math.floor(PX.hash(k, 2, 31) * 58);
        const x = k * 19 - 4;
        P.r(x, 118 - h, w, h, col);
        P.hl(x, 118 - h, w, hi);
        if (k % 3 === 1) P.vl(x + (w >> 1), 118 - h - 12, 12, hi);
        if (k % 2 === 0 && h > 52) {
          for (let wy = 118 - h + 6; wy < 110; wy += 9) {
            P.p(x + 3, wy, idx === 2 ? '#ffd978' : hi);
            if (w > 20) P.p(x + w - 5, wy, idx === 2 ? '#ffc860' : hi);
          }
        }
      }
    }));
  }
  const FAR_TIPS = [1, 4, 7].map((k) => {
    const w = 16 + Math.floor(PX.hash(k, 1, 31) * 14);
    const h = 44 + Math.floor(PX.hash(k, 2, 31) * 58);
    return [k * 19 - 4 + (w >> 1), 118 - h - 12];
  });
  function cityStack(idx = 0) {
    return once('cityStack_v143_' + idx, () => tile(RW, 90, (P) => {
      const body = ['#5c728c', '#5e455c', '#151e38'][idx % 3];
      const hi = ['#849eb8', '#8c6472', '#28365e'][idx % 3];
      const win = ['#ffeaa0', '#ffd27a', '#ffe378'][idx % 3];
      const winWarm = ['#ffd068', '#ffad54', '#ffb84a'][idx % 3];
      const wOff = ['#485c74', '#463246', '#0e1529'][idx % 3];
      const palm = ['#2f5a4a', '#3d2c3c', '#0c162b'][idx % 3];
      const palmHi = ['#4c8266', '#6e4c58', '#1d3056'][idx % 3];
      // Mid skyline towers
      for (let k = 0; k < 9; k++) {
        const w = 17 + Math.floor(PX.hash(k, 1, 9) * 11);
        const h = 30 + Math.floor(PX.hash(k, 2, 9) * 48);
        const x = k * 21 - 4;
        P.r(x, 90 - h, w, h, body);
        P.hl(x, 90 - h, w, hi);
        if (k % 4 === 2 && h > 44) {
          // Rooftop water tank
          P.r(x + 4, 90 - h - 8, 8, 6, '#3b2433');
          P.r(x + 5, 90 - h - 7, 6, 4, '#9a8c7e');
          P.vl(x + 5, 90 - h - 2, 2, '#3b2433');
          P.vl(x + 10, 90 - h - 2, 2, '#3b2433');
        } else if (k % 3 === 0 && h > 40) {
          // Rooftop jungle palm terrace silhouette
          drawPalmSil(P, x + (w >> 1), 90 - h, 10, (k % 2 ? 2 : -2), palm, palmHi);
        }
        const litThresh = idx === 2 ? 0.36 : idx === 1 ? 0.48 : 0.64;
        for (let yy = 90 - h + 4; yy < 84; yy += 6) {
          for (let xx = x + 3; xx < x + w - 2; xx += 5) {
            const hVal = PX.hash(xx, yy, 4);
            P.r(xx, yy, 2, 3, hVal > litThresh ? (hVal > 0.8 ? winWarm : win) : wOff);
          }
        }
      }
      // Street-level tropical palm silhouettes flanking the construction zone
      const pSpots = [[10, 19, 3], [28, 15, -2], [150, 17, 2], [169, 21, -3]];
      for (let i = 0; i < pSpots.length; i++) {
        drawPalmSil(P, pSpots[i][0], 89, pSpots[i][1], pSpots[i][2], palm, palmHi);
      }
      // Lush low shrub line along skyline base
      for (let bx = 4; bx < RW; bx += 14) {
        const br = 5 + Math.floor(PX.hash(bx, 7, 19) * 4);
        P.circ(bx, 90, br, palm);
      }
    }));
  }
  function crate(ctx, P, x, y, w, tilt, chOvr, isGold, glintX) {
    // Rich stenciled wooden banana crate; integer-pixel shear/tumble (zero transform mixels)
    if (w < 1) return;
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    const H = Math.max(6, Math.round(chOvr || SCH));
    const outline = isGold ? '#5c3c12' : '#3b2433';
    const plankHi = isGold ? '#ffe588' : '#e8b86a';
    const plankMid = isGold ? '#f0b828' : '#c8893a';
    const plankSeam = isGold ? '#c48610' : '#a86a28';
    const plankLo = isGold ? '#a86c08' : '#965c20';
    const cornerCol = isGold ? '#fff2a6' : '#7a8494';
    const rivetCol = isGold ? '#ffffff' : '#c4ccd8';
    const ropeCol = isGold ? '#fff6c8' : '#d8bc82';
    const ropeSh = isGold ? '#d49a18' : '#9a7c48';

    // Tumbling sawn-off overhang chunk (4 discrete pixel frames)
    if (tilt && Math.abs(tilt) > 0.65) {
      const fr = Math.floor(Math.abs(tilt) * 2.4) & 3;
      const cw = fr === 1 ? Math.max(3, Math.min(H - 1, w)) : fr === 3 ? Math.max(3, Math.min(w - 1, 9)) : Math.max(3, w);
      const ch0 = fr === 1 ? Math.max(4, Math.min(11, w)) : fr === 3 ? Math.max(5, Math.min(H, 10)) : Math.max(4, H - 3);
      P.r(x, y, cw, ch0, outline);
      if (cw > 2 && ch0 > 2) {
        const body = fr === 2 ? plankSeam : plankMid;
        P.r(x + 1, y + 1, cw - 2, ch0 - 2, body);
        if (cw > 3) P.hl(x + 1, y + 1, cw - 2, fr === 2 ? plankLo : plankHi);
        if (cw > 4 && ch0 > 4) P.p(x + 2, y + 2, '#ffd23a');
      }
      return;
    }

    const sh = tilt ? Math.max(-2, Math.min(2, Math.round(tilt * 7))) : 0;
    if (!sh) {
      P.r(x, y, w, H, outline);
      if (w > 2 && H > 2) {
        P.r(x + 1, y + 1, w - 2, H - 2, plankMid);
        P.hl(x + 1, y + 1, w - 2, plankHi);
        P.hl(x + 1, y + Math.min(6, H - 3), w - 2, plankSeam);
        P.hl(x + 1, y + H - 2, w - 2, plankLo);
        // Vertical slat seams
        for (let k = x + 9; k < x + w - 4; k += 14) {
          P.r(k, y + 2, 1, H - 4, plankSeam);
        }
        // Diagonal wooden cross braces near left/right ends
        if (w >= 26 && H >= 10) {
          P.line(x + 2, y + 2, x + 8, y + H - 3, plankSeam);
          P.line(x + w - 3, y + 2, x + w - 9, y + H - 3, plankSeam);
        }
        // Braided rope straps
        if (w >= 20 && H >= 8) {
          const rx1 = Math.round(x + w * 0.24);
          const rx2 = Math.round(x + w * 0.76);
          for (const rx of [rx1, rx2]) {
            P.vl(rx, y + 1, H - 2, ropeSh);
            for (let ry = y + 2; ry < y + H - 2; ry += 3) P.p(rx, ry, ropeCol);
          }
        }
        // Metal (or gleaming gold) corner brackets with rivets
        if (w >= 12 && H >= 9) {
          P.r(x + 1, y + 1, 2, 2, cornerCol); P.p(x + 1, y + 1, rivetCol);
          P.r(x + w - 3, y + 1, 2, 2, cornerCol); P.p(x + w - 2, y + 1, rivetCol);
          P.r(x + 1, y + H - 3, 2, 2, cornerCol);
          P.r(x + w - 3, y + H - 3, 2, 2, cornerCol);
        }
        // Stenciled banana icon label
        if (w >= 22 && H >= 11) {
          const c = Math.round(x + w / 2), ly = y + Math.round(H * 0.31);
          P.r(c - 4, ly, 8, 5, '#f4e6c8');
          P.hl(c - 4, ly, 8, '#fffaf0');
          P.p(c - 2, ly + 2, '#ffd23a');
          P.p(c - 1, ly + 2, '#ffd23a');
          P.p(c, ly + 1, '#ffe566');
          P.p(c + 1, ly + 1, '#e8a810');
          P.p(c + 1, ly + 2, '#a86a28');
        } else {
          for (let k = x + 3; k < x + w - 3; k += 7) {
            P.p(k, y + 2, '#ffd23a');
            P.p(k + 1, y + 2, '#ffd23a');
          }
        }
        // Gleaming shimmer sweep on gold-banded perfect crates
        if (isGold && typeof glintX === 'number' && glintX >= 0 && glintX < w - 2) {
          const gx = x + 1 + Math.floor(glintX);
          P.p(gx, y + 1, '#ffffff');
          if (gx + 1 < x + w - 1) P.p(gx + 1, y + 2, '#fff8c8');
        }
      }
      return;
    }

    // Slight integer-pixel shear while swinging under crane
    for (let r = 0; r < H; r++) {
      const dx = Math.round(((r / (H - 1)) - 0.5) * sh), rx = x + dx, ry = y + r;
      P.r(rx, ry, w, 1, outline);
      if (r > 0 && r < H - 1 && w > 2) {
        const rowCol = r === 1 ? plankHi : r === 6 ? plankSeam : r === H - 2 ? plankLo : plankMid;
        P.r(rx + 1, ry, w - 2, 1, rowCol);
        if (r >= 2 && r <= H - 3) {
          for (let k = rx + 9; k < rx + w - 4; k += 14) P.p(k, ry, plankSeam);
          if (w >= 20) {
            const c1 = Math.round(rx + w * 0.24), c2 = Math.round(rx + w * 0.76);
            P.p(c1, ry, (r & 1) ? ropeCol : ropeSh);
            P.p(c2, ry, (r & 1) ? ropeCol : ropeSh);
          }
        }
        if (w >= 12 && (r === 1 || r === 2 || r === H - 3 || r === H - 2)) {
          P.r(rx + 1, ry, 2, 1, cornerCol);
          P.r(rx + w - 3, ry, 2, 1, cornerCol);
        }
        if (w >= 22 && r >= 4 && r <= 8) {
          const c = Math.round(rx + w / 2);
          P.r(c - 4, ry, 8, 1, '#f4e6c8');
          if (r === 6) { P.p(c - 2, ry, '#ffd23a'); P.p(c - 1, ry, '#ffd23a'); P.p(c, ry, '#e8a810'); }
        }
      }
    }
  }
  function Stack() {
    let tower, top, w, hx, dir, v, phase, pt, fall, chips, cam, placed, need, perf, streak, mood, moodT;
    let landSq = mkSpring(), opSq = mkSpring(), swing = 0, swingV = 0, prevVx = 0, sawCut = null, sway = 0, swayV = 0, leverT = 0;
    let recoilT = 0, perfFlash = null;
    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const sgnd = tall ? cv.height - 24 : SGND;
    const bY = tall ? 114 : 86, hY = bY + 26, stopY = tall ? sgnd - 72 : STOP;
    const hookPos = () => {
      const tx = Math.round(hx);
      const recoilOff = recoilT > 0 ? Math.round(Math.sin((recoilT / 0.22) * Math.PI) * -4) : 0;
      const cLen = hY - bY - 10 + recoilOff;
      return { tx, swX: Math.round(tx + Math.sin(swing) * cLen), swY: Math.round(bY + 8 + Math.cos(swing) * cLen) };
    };
    const floatY = () => Math.max(bY + 26, Math.round(top.y + cam - 16));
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
      init(L) {
        tower = []; top = { x: 90 - SBW / 2, w: SBW, y: sgnd }; chips = []; cam = 0; streak = 0;
        landSq = mkSpring(); opSq = mkSpring(); swing = 0; swingV = 0; prevVx = 0;
        sawCut = null; sway = 0; swayV = 0; leverT = 0; recoilT = 0; perfFlash = null;
        setup(L);
      },
      onLevel(L) {
        const sx = 90 - SBW / 2 - 2;
        tower.push({ x: sx, w: SBW + 4, y: top.y - 4, slab: 1 });
        top = { x: 90 - SBW / 2, w: SBW, y: top.y - 4 };
        setup(L);
        flt(90, floatY(), 'Этаж готов!');
        snd('clank');
      },
      demo() {
        for (let i = 0; i < 6; i++) {
          const x = top.x + (i % 3 - 1) * 3, ov = top.w - 3 * (i % 2);
          tower.push({ x, w: ov, y: top.y - SCH, gold: i === 2 || i === 4 ? 1 : 0 });
          top = { x, w: ov, y: top.y - SCH };
        }
        w = top.w;
        cam = Math.max(0, stopY - top.y);
      },
      update(dt) {
        cam += (Math.max(0, stopY - top.y) - cam) * (1 - Math.exp(-5 * dt));
        gSpring(landSq, 1, 1, 0, dt); gSpring(opSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (leverT > 0) leverT = Math.max(0, leverT - dt);
        if (recoilT > 0) recoilT = Math.max(0, recoilT - dt);
        if (sawCut) { sawCut.t -= dt; if (sawCut.t <= 0) sawCut = null; }
        if (perfFlash) { perfFlash.t -= dt; if (perfFlash.t <= 0) perfFlash = null; }
        if (Math.abs(sway) > 0.05 || Math.abs(swayV) > 0.1) {
          let sr = Math.min(dt, 0.05);
          while (sr > 0) { const h = Math.min(sr, 1 / 60); swayV += (-95 * sway - 8.5 * swayV) * h; sway += swayV * h; sr -= h; }
        } else { sway = 0; swayV = 0; }
        for (const c of chips) {
          c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.tumble += c.vr * dt;
          if (!M.quiet && Math.random() < dt * 16) {
            fx.spawn('crumb', c.x + Math.max(1, c.w * 0.5), c.y + cam + 3, { c: pick(['#e8b86a', '#c8893a', '#f4e6c8']), sz: 1, vx: rnd(-12, 12), vy: rnd(-16, -2), g: 160, life: 0.24 });
          }
        }
        { let k = 0; for (let i = 0; i < chips.length; i++) if (chips[i].y + cam < 460) chips[k++] = chips[i]; chips.length = k; }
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
              if (fall.miss && fall.hurtDone) fall.tumble = (fall.tumble || 0) + (fall.vr || 2.5) * h;
              if (!fall.miss && fall.y + SCH >= top.y) { land(); break; }
              else if (fall.miss && !fall.hurtDone && fall.y + SCH >= top.y) {
                fall.hurtDone = true; mood = 'miss'; moodT = 0.9; streak = 0; snd('crate');
                if (tower.length === 0) api.dust(fall.x + fall.w / 2, sgnd + cam, '#a88a64', 5);
                api.hurt();
              } else if (fall.miss && fall.y + cam > sgnd + 30) { phase = 'wait'; pt = 0; break; }
            }
          } else if (phase === 'wait') {
            pt += dt;
            if (pt > 0.35 && !api.over_) {
              phase = 'aim';
              hx = dir > 0 ? Math.max(18, w / 2 + 4) : Math.min(RW - 18, RW - w / 2 - 4);
            }
          }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        // Smooth altitude lighting: 0 = Morning, 1 = Golden Sunset, 2 = Starlit Night
        const altRaw = M.quiet ? 0.18 : clamp((tower.length + (api.level - 1) * 4) / 22, 0, 1);
        const altPos = altRaw * 2;
        const skyA = Math.min(1, Math.floor(altPos));
        const skyB = Math.min(2, skyA + 1);
        const skyFrac = altPos - skyA;
        const domIdx = skyFrac > 0.5 ? skyB : skyA;

        ctx.drawImage(bgStack(ch, skyA), 0, 0);
        if (skyFrac > 0.02) {
          ctx.globalAlpha = skyFrac;
          ctx.drawImage(bgStack(ch, skyB), 0, 0);
          ctx.globalAlpha = 1;
        }
        // Key sun glow (morning & sunset) descending subtly as altitude rises
        if (altRaw < 0.85) {
          const sunA = clamp((0.85 - altRaw) / 0.55, 0, 1);
          const sunY = Math.round(52 + altRaw * 54);
          const sunCol = altRaw > 0.3 ? '#ffc278' : '#fff6d0';
          mgDiffuse(ctx, 138, sunY, 48, 38, sunCol, 0.22 * sunA, { core: 0.36 });
          drawSunRays(ctx, ch, M.gT, altRaw > 0.3 ? '#ffd898' : '#fff4cc', 0.10 * sunA);
        } else {
          // Soft moonlit wash in starlit night
          mgDiffuse(ctx, 146, 62, 34, 28, '#b8d0ff', 0.16, { core: 0.26 });
        }
        // Subtle twinkling stars at high altitude
        if (altRaw > 0.62) {
          const twA = clamp((altRaw - 0.62) / 0.38, 0, 1);
          ctx.globalAlpha = twA;
          for (let sk = 0; sk < 8; sk++) {
            const sx = 12 + sk * 22 + (sk % 2) * 5;
            const sy = 22 + (sk * 19) % 72;
            if (((Math.floor(M.gT * 3 + sk * 1.7)) & 3) === 0) P.p(sx, sy, '#ffffff');
          }
          ctx.globalAlpha = 1;
        }

        // Drifting sunlit clouds (two parallax speeds)
        ctx.globalAlpha = altRaw > 0.72 ? 0.20 : 0.74;
        for (let k = 0; k < 3; k++) {
          const cx0 = ((k * 78 + M.gT * (4 + k * 2)) % 236) - 28;
          ROOMS.cloud(P, cx0, bY + 38 + (k % 2) * 32 + k * 10, 0.56 - (k % 2) * 0.1);
        }
        ctx.globalAlpha = 1;

        // Gliding pixel V-wing birds (fade out as night deepens)
        if (altRaw < 0.78) {
          ctx.globalAlpha = clamp((0.78 - altRaw) / 0.35, 0, 1);
          const birdCol = altRaw > 0.35 ? '#3a2438' : '#2c3042';
          for (let bi = 0; bi < 3; bi++) {
            const bx = Math.round(((bi * 64 + M.gT * (12 + bi * 2)) % 210) - 15);
            const by = bY + 34 + bi * 22 + Math.round(Math.sin(M.gT * 3 + bi) * 2);
            const f2 = Math.floor(M.gT * 7 + bi) & 1;
            P.p(bx - 2, by + (f2 ? -1 : 1), birdCol);
            P.p(bx - 1, by, birdCol);
            P.p(bx, by + 1, '#1a1e2c');
            P.p(bx + 1, by, birdCol);
            P.p(bx + 2, by + (f2 ? -1 : 1), birdCol);
          }
          ctx.globalAlpha = 1;
        }

        // 2-layer city-meets-jungle skyline parallax + blinking red rooftop beacons
        const farY = Math.round(sgnd - 110 + cam * 0.14);
        const cy = Math.round(sgnd - 84 + cam * 0.32);
        ctx.drawImage(farSkyline(skyA), 0, farY);
        if (skyFrac > 0.04) {
          ctx.globalAlpha = skyFrac;
          ctx.drawImage(farSkyline(skyB), 0, farY);
          ctx.globalAlpha = 1;
        }
        if ((Math.floor(M.gT * 2.5) & 1) === 0) {
          for (let ti = 0; ti < FAR_TIPS.length; ti++) P.p(FAR_TIPS[ti][0], farY + FAR_TIPS[ti][1], '#ff4858');
        }
        ctx.drawImage(cityStack(skyA), 0, cy);
        if (skyFrac > 0.04) {
          ctx.globalAlpha = skyFrac;
          ctx.drawImage(cityStack(skyB), 0, cy);
          ctx.globalAlpha = 1;
        }

        const gy = Math.round(sgnd + cam);
        const fillCol = ['#5c728c', '#5e455c', '#151e38'][domIdx];
        if (gy > cy + 90) P.r(0, cy + 90, RW, Math.min(ch, gy) - (cy + 90), fillCol);

        // Foreground construction curb: hazard stripes, foundation, cones, pallet & girder stub
        if (gy < ch) {
          P.r(0, gy, RW, ch - gy, '#4e484a');
          P.hl(0, gy, RW, '#383034');
          for (let x = 0; x < RW; x += 12) {
            P.r(x, gy + 1, 6, 3, '#ffd23a');
            P.r(x + 6, gy + 1, 6, 3, '#241c24');
          }
          // Concrete foundation pad with rebar bolts
          P.r(90 - SBW / 2 - 6, gy - 3, SBW + 12, 4, '#3b2433');
          P.r(90 - SBW / 2 - 5, gy - 2, SBW + 10, 2, '#b4bac4');
          for (const rx of [90 - SBW / 2 - 3, 90 + SBW / 2 + 2]) P.p(rx, gy - 2, '#5a6270');
          // Traffic cones
          for (const cx of [18, RW - 22]) {
            P.r(cx - 2, gy + 1, 5, 1, '#241c24');
            P.r(cx - 1, gy - 2, 3, 3, '#ff6828');
            P.p(cx, gy - 1, '#ffffff');
            P.p(cx, gy - 3, '#ff6828');
          }
          // Spare crate pallet stack on bottom left
          if (ch - gy > 14) {
            P.r(8, gy + 6, 20, 3, '#6a4424');
            P.r(10, gy + 1, 16, 5, '#b87c38');
            P.hl(10, gy + 1, 16, '#e0a858');
          }
        }

        // Stacked tower crates
        const glintPos = ((M.gT * 26) % (SBW + 18)) - 6;
        for (let bi = 0; bi < tower.length; bi++) {
          const b = tower[bi], y = b.y + cam;
          if (y > ch || y < -SCH) continue;
          const fromTop = tower.length - 1 - bi;
          const swOff = (!b.slab && fromTop < 3) ? clamp(Math.round(sway * [1.0, 0.6, 0.3][fromTop]), -2, 2) : 0;
          if (b.slab) {
            P.r(Math.round(b.x), Math.round(y), b.w, 4, '#3b2433');
            P.r(Math.round(b.x) + 1, Math.round(y) + 1, b.w - 2, 2, '#b4bac4');
            P.hl(Math.round(b.x) + 1, Math.round(y) + 1, b.w - 2, '#e2e6ee');
          } else if (bi === tower.length - 1 && (Math.abs(landSq.sx - 1) > 0.01 || Math.abs(landSq.sy - 1) > 0.01)) {
            const dw = Math.round((landSq.sx - 1) * 10), dh = clamp(Math.round((landSq.sy - 1) * 10), -2, 1);
            crate(ctx, P, b.x + swOff - Math.round(dw / 2), y - dh, Math.max(4, b.w + dw), 0, Math.max(6, SCH + dh), b.gold, glintPos);
          } else {
            crate(ctx, P, b.x + swOff, y, b.w, 0, SCH, b.gold, glintPos);
          }
        }

        // Golden alignment flash bar on perfect drop seam
        if (perfFlash) {
          const fa = clamp(perfFlash.t / 0.28, 0, 1);
          const fy = Math.round(perfFlash.y + cam);
          ctx.globalAlpha = fa * 0.85;
          P.r(Math.round(perfFlash.x - 4), fy - 1, Math.round(perfFlash.w + 8), 3, '#ffd23a');
          ctx.globalAlpha = fa;
          P.hl(Math.round(perfFlash.x - 2), fy, Math.round(perfFlash.w + 4), '#ffffff');
          ctx.globalAlpha = 1;
        }

        // Tumbling cut-off overhang pieces
        for (const c of chips) crate(ctx, P, c.x, c.y + cam, c.w, c.tumble || 0);

        // Detailed riveted lattice crane jib across bY
        P.r(0, bY - 4, RW, 9, '#3b2433');
        P.r(0, bY - 3, RW, 2, '#ffc22a');
        P.hl(0, bY - 3, RW, '#ffe57a');
        P.r(0, bY + 2, RW, 2, '#e8a810');
        for (let x = 0; x < RW; x += 8) {
          P.line(x, bY - 1, x + 4, bY + 1, '#c88c0c');
          P.line(x + 4, bY + 1, x + 8, bY - 1, '#e8a810');
        }
        // Amber jib end beacons
        if ((Math.floor(M.gT * 3) & 1) === 0) {
          P.p(3, bY - 5, '#ffbe32');
          P.p(RW - 4, bY - 5, '#ffbe32');
        }

        const { tx, swX, swY } = hookPos();
        const sBoost = (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn());

        // Undercarriage, cable drum & grooved steel rail wheels
        P.r(tx - 9, bY + 4, 18, 4, '#241c2c');
        P.r(tx - 8, bY + 5, 16, 2, '#5a6270');
        // Cable drum wheel center
        const drumTick = Math.floor(M.gT * (phase === 'drop' ? 20 : 6)) & 1;
        P.r(tx - 2, bY + 5, 4, 2, drumTick ? '#8894a8' : '#3a4252');
        // Release status LED (green aiming, amber drop)
        P.p(tx - 6, bY + 6, phase === 'aim' ? '#58e878' : '#ffb828');
        // Grooved steel rail wheels
        P.circ(tx - 6, bY - 4, 2, '#3b3742'); P.p(tx - 6, bY - 4, '#a8b0c0');
        P.circ(tx + 6, bY - 4, 2, '#3b3742'); P.p(tx + 6, bY - 4, '#a8b0c0');

        if (phase === 'aim') {
          P.line(tx, bY + 8, swX, swY, '#3b3742');
          P.r(swX - 2, swY - 1, 5, 3, '#3b2433');
          P.p(swX, swY, '#c4ccd8');
          if (sBoost) {
            // Slime glob on hook + wind-gust ticks flanking crate
            P.r(swX - 3, swY - 3, 6, 3, '#7ee028'); P.p(swX - 1, swY - 3, '#e8ff9a');
            const wf = Math.floor(M.gT * 14) & 3;
            for (const sd of [-1, 1]) {
              const wx = swX + sd * (w / 2 + 4 + wf);
              P.r(wx - 2, swY + 4, 4, 1, '#d8ff72');
              P.r(wx - 1, swY + 9, 3, 1, '#9eff3a');
            }
          }
          // Subtle dotted vertical alignment guide for onboarding (Level 1, first 2 crates)
          const gxL = Math.round(swX - w / 2), gxR = Math.round(swX + w / 2 - 1), gEnd = Math.round(top.y + cam) - 2;
          if (!M.quiet && api.level === 1 && placed < 2) {
            const tCenter = Math.round(top.x + top.w / 2);
            ctx.globalAlpha = 0.28;
            for (let gy0 = swY + SCH + 2; gy0 < gEnd; gy0 += 5) {
              P.p(tCenter, gy0, '#fff4b8');
              P.p(Math.round(top.x), gy0, '#dce8f6');
              P.p(Math.round(top.x + top.w - 1), gy0, '#dce8f6');
            }
            ctx.globalAlpha = 1;
          }
          // Crate edge drop guides (subtle grey -> pulsing gold inside perf!)
          const inPerf = !M.quiet && Math.abs((swX - w / 2) - top.x) <= perf;
          const glCol = inPerf ? '#ffe866' : '#dce8f6';
          const glA = inPerf ? (0.58 + 0.25 * Math.sin(M.gT * 16)) : 0.16;
          ctx.globalAlpha = glA;
          for (let gy0 = swY + SCH + 2; gy0 < gEnd; gy0 += 4) {
            P.p(gxL, gy0, glCol); P.p(gxR, gy0, glCol);
            if (inPerf) P.p(swX, gy0, '#fff8c8');
          }
          ctx.globalAlpha = 1;
          crate(ctx, P, swX - w / 2, swY + 2, w, swing * 0.7, SCH, streak >= 1, glintPos);
        } else {
          // Recoiled cable hook when dropping/waiting
          const recoilOff = recoilT > 0 ? Math.round(Math.sin((recoilT / 0.22) * Math.PI) * -5) : 0;
          const cH = Math.max(6, hY - bY - 14 + recoilOff);
          P.vl(tx, bY + 8, cH, '#3b3742');
          P.r(tx - 2, bY + 8 + cH - 1, 5, 3, '#3b2433');
          P.p(tx, bY + 8 + cH, '#c4ccd8');
        }

        if (sawCut) {
          const sx = Math.round(sawCut.x), sy = Math.round(sawCut.y + cam), a = Math.min(1, sawCut.t / 0.24);
          ctx.globalAlpha = a * 0.75; P.r(sx - 1, sy - 3, 3, SCH + 6, '#ffd23a');
          ctx.globalAlpha = a; P.r(sx, sy - 4, 1, SCH + 8, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (phase === 'drop' && fall) {
          crate(ctx, P, fall.x, fall.y + cam, fall.w, fall.miss && fall.hurtDone ? (fall.tumble || 0) : 0, SCH, streak >= 1, glintPos);
        }

        // Expressive yellow-and-steel crane cab + Abibyan wearing yellow hard hat
        const cabDx = phase === 'aim' ? clamp(Math.round(swing * 2.5), -1, 1) : 0;
        const cabX = tx + cabDx;
        // Back roll-cage & tinted glass cab wall
        P.r(cabX - 11, bY - 15, 22, 11, '#241c2c');
        P.r(cabX - 10, bY - 14, 20, 9, '#344662');
        P.hl(cabX - 9, bY - 13, 14, '#4e688c'); // soft glass sky sheen
        // Abibyan (cloth.hat cleared so construction hard hat sits cleanly!)
        const p = mp(0.5, { legs: 'tuck', pose: 'idle' });
        p.cloth.hat = null;
        p.eyes = { mode: 'open', look: [0, 1] };
        if (moodT > 0 && mood === 'perfect') { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
        else if (moodT > 0 && mood === 'cut') { p.eyes = { mode: 'wide', look: [0, 1], brow: 'up' }; p.mouth = 'o'; p.open = 0.67; p.ear = -1; }
        else if (moodT > 0 && mood === 'miss') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
        else if (phase === 'aim') { p.armR = [14, -34]; }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawM(ctx, p, cabX, bY - 4, opSq);

        // Crisp yellow construction hard hat tracked to Abibyan's head bounce
        const hatSq = opSq.sy <= 0.9 ? 2 : opSq.sy >= 1.1 ? -2 : 0;
        const hx0 = cabX, hy0 = bY - 22 + hatSq;
        P.r(hx0 - 5, hy0, 10, 1, '#3b2433');       // brim outline
        P.r(hx0 - 4, hy0 - 3, 8, 3, '#3b2433');    // dome outline
        P.r(hx0 - 3, hy0 - 2, 6, 2, '#ffd23a');    // dome fill
        P.hl(hx0 - 2, hy0 - 2, 4, '#fff2a6');      // warm sunlit crown
        P.r(hx0 - 4, hy0, 9, 1, '#e09a14');        // front brim facing right
        P.p(hx0 + 2, hy0 - 1, '#ffffff');          // tiny headlamp lens dot

        // Waist-high yellow steel bumper plate + caution ticks + corner struts
        P.r(cabX - 11, bY - 9, 22, 6, '#3b2433');
        P.r(cabX - 10, bY - 8, 20, 4, '#f0b828');
        P.hl(cabX - 10, bY - 8, 20, '#ffe066');
        P.r(cabX - 9, bY - 6, 3, 2, '#241c24');
        P.r(cabX - 3, bY - 6, 3, 2, '#241c24');
        P.vl(cabX - 10, bY - 15, 8, '#f0b828');
        P.vl(cabX + 9, bY - 15, 8, '#f0b828');
        P.p(cabX - 10, bY - 15, '#ffe066');
        P.p(cabX + 9, bY - 15, '#ffe066');

        // Animated red drop lever
        const lvDx = leverT > 0 ? 4 : -1;
        P.line(cabX + 7, bY - 8, cabX + 7 + lvDx, bY - 15, '#5a6270');
        P.r(cabX + 6 + lvDx, bY - 16, 3, 2, leverT > 0 ? '#ff6848' : '#e8453c');

        // Storey progress pips (kept clear of Pause button & raised arms)
        const pipY = ch > RH ? 59 : 20;
        for (let i = 0; i < need; i++) {
          const x = 6 + (i % 12) * 7, y = pipY + Math.floor(i / 12) * 7;
          P.r(x, y, 5, 5, '#3b2433');
          P.r(x + 1, y + 1, 3, 3, i < placed ? '#ffd23a' : '#6a7484');
        }
      },
      down() {
        if (phase !== 'aim') return;
        phase = 'drop'; leverT = 0.26; recoilT = 0.22;
        gSquish(opSq, 1.12, 0.88);
        const { swX, swY } = hookPos();
        // Release latch spark burst
        for (let i = 0; i < 4; i++) {
          fx.spawn('spark', swX, bY + 8, { vx: rnd(-38, 38), vy: rnd(-26, 22), life: 0.24 });
        }
        fall = { x: swX - w / 2, y: (swY + 2) - cam, w, vy: 0, miss: false, hurtDone: false, tumble: 0, vr: 0 };
        const ov = Math.min(fall.x + w, top.x + top.w) - Math.max(fall.x, top.x);
        if (ov <= 0) { fall.miss = true; fall.vr = (fall.x + w / 2 < top.x + top.w / 2) ? -3.2 : 3.2; }
        snd('whoosh');
      },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowDown')) g.down(); },
      // test hooks
      st: () => ({ phase, hx, swX: hookPos().swX, fallX: fall ? fall.x : null, w, top: Object.assign({}, top), placed, need, cam, chips: chips.length, streak, n: tower.length, v, perf }),
      dropAt(x) { if (phase !== 'aim') return false; swing = 0; swingV = 0; hx = clamp(x, Math.max(18, w / 2 + 4), Math.min(RW - 18, RW - w / 2 - 4)); g.down(); return true; },
    };
    function setup(L) {
      const e = easeOf('stack');
      w = SBW; placed = 0; need = Math.min(12, 6 + Math.floor(L / 2));
      v = Math.min(150, 45 + 8 * L) * (1 - e * 0.75);
      perf = Math.max(1, 3 - Math.floor(L / 4)) + (e >= 0.04 ? 1 : 0);
      phase = 'aim'; dir = 1; hx = w / 2 + 4; pt = 0; fall = null; mood = null; moodT = 0;
      api.prog(0);
    }
    function land() {
      const x = fall.x, l = Math.max(x, top.x), r = Math.min(x + w, top.x + top.w), y = top.y - SCH;
      if (Math.abs(x - top.x) <= perf) {
        // Perfect drop chain: snap cleanly; on ×3+ streak recover +2px width (capped at SBW)
        streak++;
        const bonusW = streak >= 3 ? 2 : 0;
        const nw = Math.min(SBW, top.w + bonusW);
        const grow = nw - top.w;
        const nx = clamp(top.x - Math.floor(grow / 2), 4, RW - 4 - nw);
        tower.push({ x: nx, w: nw, y, gold: 1 });
        top = { x: nx, w: nw, y };
        mood = 'perfect'; moodT = 0.72;
        perfFlash = { x: nx, y: y + SCH, w: nw, t: 0.28 };
        gSquish(landSq, 1.16, 0.84); gSquish(opSq, 0.88, 1.14);
        api.dust(nx + nw / 2, y + cam + SCH, '#ffeab0', 5);
        api.ring(nx + nw / 2, y + cam + SCH / 2, 4, 28, '#ffd23a', 0.38, 0.55);
        api.hitStop(0.04); api.shake(2.8); api.kick(0, 2.5);
        snd('crate');
        const fy = floatY();
        api.popnum(nx + nw / 2, fy + 8, streak >= 2 ? '×' + streak + '!' : '+1', '#ffe066', 0.55);
        flt(nx + nw / 2, fy, streak >= 2 ? 'ТОЧНО! ×' + streak : 'ТОЧНО!');
        if (streak % 3 === 0) api.bonus(1, nx + nw / 2, fy - 12);
        api.stars(nx + nw / 2, y + cam, '#ffd23a', streak >= 3 ? 8 : 6);
      } else {
        const nw = r - l;
        tower.push({ x: l, w: nw, y, gold: 0 });
        const cx = x < top.x ? x : r, cw = w - nw;
        chips.push({ x: cx, y, w: cw, vx: x < top.x ? -42 : 42, vy: -64, tumble: 0, vr: x < top.x ? -3.2 : 3.2 });
        const cutX = x < top.x ? l : r, side = x < top.x ? -1 : 1;
        sawCut = { x: cutX, y, t: 0.24 };
        swayV += side * 24;
        for (let i = 0; i < 5; i++) fx.spawn('spark', cutX, y + cam + rnd(1, SCH - 1), { vx: side * rnd(18, 56), vy: rnd(-54, -18), life: 0.35 });
        for (let i = 0; i < 8; i++) fx.spawn('crumb', cutX, y + cam + rnd(1, SCH - 1), { c: pick(['#c8893a', '#e8b86a', '#a86a28', '#f4e6c8']), sz: pick([1, 2]), vx: side * rnd(24, 68), vy: rnd(-72, -18), g: 240, life: rnd(0.32, 0.56) });
        top = { x: l, w: nw, y }; streak = 0; mood = 'cut'; moodT = 0.6;
        gSquish(landSq, 1.12, 0.88); api.dust(l + nw / 2, y + cam + SCH, '#d8c8a8', 4);
        api.hitStop(0.032); api.shake(2.5); api.kick(side * 1.5, 2.5);
        snd('crate'); laterSfx(60, 'saw');
      }
      w = top.w; placed++; api.prog(placed / need); phase = 'wait'; pt = 0; fall = null;
      if (placed >= need) api.levelUp();
    }
    return g;
  }

  return Stack;
});
