'use strict';
MINI.register('bongo', (M) => {
  const { RW, RH, rnd, fx, once, snd, msg, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, drawGlow, mgDiffuse, tile, ARTG, api } = M;
  // =====================================================================
  // 4) Бонго-память — Simon-says on four bongos
  // =====================================================================
  const D_COLS = ['#ff6868', '#ffe066', '#6ee86a', '#68b8ff'];
  const D_RIMS = ['#ffb8b8', '#fff4b0', '#c0ffb8', '#b8e0ff'];
  const DX = [27, 69, 111, 153];
  const CONFETTI_COLS = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#ff9ee0', '#fff0a8'];

  function bgBongo(ch = RH) { return once('bgBongo_v144_' + ch, () => tile(RW, ch, (P, x) => {
    const tall = ch > RH;
    const dy = tall ? Math.round((ch - RH) * 0.65) : 0, flY = 236 + dy, flH = ch - flY;
    const valY = tall ? 50 : 0, ly = valY + 20;
    // Deep warm-plum tropical amphitheater backdrop (strong contrast for drums + Abibyan)
    mgSkyBand(P, 0, flY + 4, ['#12071d', '#1c0d2c', '#29153f', '#3c1e54', '#261238']);
    // Lush layered backstage tropical palm silhouettes framing both wings
    for (const sd of [0, 1]) {
      const bx = sd ? RW - 10 : 10, dir = sd ? -1 : 1;
      for (let f = 0; f < 4; f++) {
        const y0 = valY + 34 + f * 24;
        const span = f % 2 === 0 ? 34 : 26;
        for (let t = 0; t < span; t++) {
          const lx = bx + dir * t;
          const arch = Math.round((t * t) / (30 + f * 4)) - f * 2 - Math.round(t * 0.14);
          const ly0 = y0 + arch;
          const thick = Math.max(1, 4 - Math.floor(t / 9));
          // Deep palm frond spine + drooping leaflets (hue-shifted indigo-plum -> teal-magenta rim)
          P.r(lx, ly0, 2, thick, '#1d1030');
          if (t > 3 && t % 4 === 0) {
            const leafH = Math.max(2, 6 - Math.floor(t / 7));
            P.r(lx, ly0 + thick, 1, leafH, '#25143c');
            P.p(lx + dir, ly0 + thick + Math.max(0, leafH - 2), '#331b50');
          }
          if (t > 2 && t % 3 === 0) P.p(lx, ly0, f % 2 === 0 ? '#402660' : '#352256');
        }
      }
    }
    // Twinkling backdrop starfield / stage curtain sequins
    for (let k = 0; k < 34; k++) {
      const sx = Math.floor(PX.hash(k, 1, 72) * RW);
      const sy = ly + 8 + Math.floor(PX.hash(k, 2, 72) * Math.max(40, flY - ly - 24));
      P.p(sx, sy, k % 3 === 0 ? '#a882cc' : k % 5 === 0 ? '#d8a6ff' : '#654684');
    }
    // Subtle vertical golden star-curtain wires behind the stage
    for (let c = 0; c < 11; c++) {
      const cx0 = 24 + c * 13;
      const topY = valY + 15;
      const botY = flY - 18 - ((c * 7) % 14);
      for (let yy = topY; yy < botY; yy += 6) {
        P.p(cx0, yy, '#4e2c52');
      }
    }
    // Overhead lighting truss bar
    P.r(10, valY + 11, RW - 20, 3, '#1e1626');
    P.hl(10, valY + 11, RW - 20, '#4a3d5c');
    for (let k = 0; k < 4; k++) {
      const lx = DX[k];
      P.r(lx - 5, valY + 12, 10, 5, '#2a2234');
      P.r(lx - 4, valY + 13, 8, 3, '#181220');
      P.hl(lx - 4, valY + 12, 8, '#6a5d7c');
    }
    // Side velvet curtains with sculpted folds, golden trim & tie-backs
    for (const sd of [0, 1]) {
      for (let i = 0; i < 30; i++) {
        const xx = sd ? RW - 1 - i : i;
        const fold = Math.sin(i / 4.2) * 0.5 + 0.5;
        const col = fold > 0.78 ? '#e0485a' : fold > 0.52 ? '#bc3244' : fold > 0.25 ? '#962436' : '#681626';
        const cLen = flY - valY - Math.max(0, (30 - i) * 0.45);
        P.vl(xx, valY, cLen, col);
        if (i === 28 || i === 29) P.vl(xx, valY, cLen, i === 28 ? '#f0c438' : '#b8821c');
      }
      const tx0 = sd ? RW - 13 : 4, ty0 = Math.round((valY + flY) * 0.56);
      P.r(tx0, ty0, 9, 2, '#f4cc44'); P.r(tx0 + (sd ? 0 : 7), ty0 + 2, 2, 5, '#d8a224');
      P.r(tx0 + (sd ? 0 : 7), ty0 + 7, 2, 2, '#ffe88a');
    }
    // Dark backstage proscenium above valance so #ghud sits cleanly on top
    if (valY > 0) {
      P.r(0, 0, RW, valY, '#200912');
      for (let i = 0; i < RW; i += 9) P.vl(i, 0, valY, '#16060d');
      P.hl(0, valY - 1, RW, '#4a1828');
    }
    // Scalloped red velvet valance & double golden trim cleanly below #ghud
    P.r(0, valY, RW, 11, '#7a1c2b');
    for (let i = 0; i < RW; i += 12) {
      P.ell(i + 6, valY + 11, 6, 4, '#a82a3c');
      P.p(i + 6, valY + 13, '#ffd23a');
      P.p(i + 5, valY + 13, '#e8a828');
    }
    P.hl(0, valY + 8, RW, '#f2c844'); P.hl(0, valY + 9, RW, '#b8821c');
    // Marquee string lights along canopy
    P.hl(0, ly - 3, RW, '#1a1020');
    for (let k = 0; k < 9; k++) {
      const bx = 14 + k * 19;
      P.circ(bx, ly, 3, '#3b2433'); P.circ(bx, ly, 2, k % 2 ? '#ffd23a' : '#ff8ad0');
      x.globalAlpha = 0.22; P.circ(bx, ly, 5, '#fff0b0'); x.globalAlpha = 1;
    }
    // Warm wooden stage planks with subtle grain & front brass lip
    P.r(0, flY, RW, flH, '#683d20');
    for (let y = flY + 5; y < ch; y += 9) P.hl(0, y, RW, '#4a2a14');
    for (let y = flY + 2; y < ch; y += 9) P.hl(0, y, RW, '#764628');
    P.hl(0, flY, RW, '#cc945c'); P.hl(0, flY + 1, RW, '#946238');
    // Stage speaker stacks on both wings (with dark recessed EQ bay for live bars)
    for (const sx of [2, RW - 18]) {
      const sy = flY - 40;
      P.r(sx, sy, 16, 42, '#1c1626'); P.r(sx + 1, sy + 1, 14, 40, '#2a2138');
      P.hl(sx + 1, sy + 1, 14, '#56496c');
      // Recessed EQ meter bay at top of speaker
      P.r(sx + 2, sy + 3, 12, 10, '#0e0a14');
      P.hl(sx + 2, sy + 13, 12, '#3c324e');
      // Lower bass woofer
      const wy = sy + 27;
      P.circ(sx + 8, wy, 6, '#100c16'); P.circ(sx + 8, wy, 5, '#342e44');
      P.circ(sx + 8, wy, 2, '#181420'); P.p(sx + 7, wy - 1, '#685e7e');
      // Power LED dot
      P.p(sx + 13, sy + 1, '#4ef068');
    }
    // Beveled wooden riser platform centered behind middle drums
    const rx = 62, rw = 56, ry = flY - 12;
    P.r(rx, ry, rw, 14, '#36202e');
    P.r(rx + 1, ry + 1, rw - 2, 4, '#b8804c'); P.hl(rx + 1, ry + 1, rw - 2, '#e0ae78');
    P.r(rx + 1, ry + 5, rw - 2, 8, '#6a3e20');
    for (let i = rx + 6; i < rx + rw - 4; i += 10) P.vl(i, ry + 5, 8, '#4e2e16');
    P.hl(rx + 1, ry + 13, rw - 2, '#24121c');
    // Footlight housings along stage front edge
    for (let k = 0; k < 4; k++) {
      const fx0 = DX[k] - 5;
      P.r(fx0, flY - 2, 10, 3, '#221620'); P.r(fx0 + 1, flY - 1, 8, 1, '#8c7868');
    }
    // Dark audience pit band at bottom edge
    const pitH = tall ? 28 : 16;
    P.r(0, ch - pitH, RW, pitH, '#12081a');
    P.hl(0, ch - pitH, RW, '#3a2234');
  })); }

  function coneSpr(col, wTop, wBot, h) {
    return once('bgCone_v144_' + col + '_' + wTop + '_' + wBot + '_' + h, () => tile(wBot + 4, h, (P, x) => {
      const cx = (wBot + 4) >> 1;
      for (let y = 0; y < h; y++) {
        const u = y / Math.max(1, h - 1);
        const wOut = Math.round(wTop + (wBot - wTop) * u);
        const wIn = Math.max(3, Math.round(wOut * 0.44));
        x.globalAlpha = 0.085 * (1 - u * 0.32);
        P.r(cx - (wOut >> 1), y, wOut, 1, col);
        x.globalAlpha = 0.11 * (1 - u * 0.25);
        P.r(cx - (wIn >> 1), y, wIn, 1, col);
      }
      x.globalAlpha = 1;
    }));
  }

  function drawNeonPalmsAndStars(ctx, P, valY, flY, t, beatAmp, cCol, fever, okPhase) {
    const pulse = okPhase ? 0.95 : Math.min(1, 0.28 + beatAmp * 0.72 + (fever ? 0.18 : 0));
    // Glowing neon rim edges hugging the backstage tropical palm silhouettes
    ctx.save();
    for (const sd of [0, 1]) {
      const bx = sd ? RW - 10 : 10, dir = sd ? -1 : 1;
      const neonCol = okPhase ? '#ffe066' : (sd === 0 ? '#5ef2c8' : '#ff7ae2');
      for (let f = 0; f < 4; f++) {
        const y0 = valY + 34 + f * 24;
        const span = f % 2 === 0 ? 34 : 26;
        const localBeat = 0.45 + 0.55 * Math.sin(t * 5.6 + f * 1.1 + sd * 1.8);
        ctx.globalAlpha = (0.22 + localBeat * 0.28) * pulse;
        ctx.fillStyle = (beatAmp > 0.72 && (f & 1) === 0) ? cCol : neonCol;
        for (let t0 = 4; t0 < span; t0 += 2) {
          const lx = bx + dir * t0;
          const arch = Math.round((t0 * t0) / (30 + f * 4)) - f * 2 - Math.round(t0 * 0.14);
          const ly0 = y0 + arch;
          ctx.fillRect(lx, ly0, 2, 1);
          if (t0 % 4 === 0 && t0 > 6) {
            const leafH = Math.max(2, 6 - Math.floor(t0 / 7));
            ctx.fillRect(lx + dir, ly0 + leafH, 1, 1);
          }
        }
      }
    }
    // Pulsing golden star-curtain synced to the beat
    for (let c = 0; c < 11; c++) {
      const cx0 = 24 + c * 13;
      const topY = valY + 18;
      const botY = flY - 22 - ((c * 7) % 14);
      const colWave = 0.45 + 0.55 * Math.sin(t * 4.2 + c * 0.9);
      for (let yy = topY; yy < botY; yy += 18) {
        const tw = 0.35 + 0.65 * Math.sin(t * 6.8 + c * 1.7 + yy * 0.21);
        const lit = tw > 0.55 || okPhase || (fever && tw > 0.3);
        const sy = yy + ((c * 5) % 9);
        ctx.globalAlpha = Math.min(1, (lit ? 0.58 : 0.22) * pulse * (0.65 + colWave * 0.35));
        ctx.fillStyle = (okPhase || beatAmp > 0.80) ? '#fff6d8' : (lit ? '#ffd23a' : '#c88c32');
        ctx.fillRect(cx0, sy, 1, 1);
        if (lit && (c + yy) % 2 === 0 && tw > 0.72) {
          // Tiny 4-point pixel star sparkle on beat peaks
          ctx.globalAlpha *= 0.75;
          ctx.fillRect(cx0 - 1, sy, 3, 1);
          ctx.fillRect(cx0, sy - 1, 1, 3);
        }
      }
    }
    ctx.restore();
  }

  function drawDiscoCoconut(ctx, P, cx, cy, valY, flY, t, beatAmp, cCol, fever) {
    // Mounting chain from overhead truss bar
    P.vl(cx, valY + 13, Math.max(4, cy - 7 - (valY + 13)), '#685e78');
    P.r(cx - 2, cy - 8, 5, 2, '#b8821c');
    P.hl(cx - 2, cy - 8, 5, '#ffe88a');

    // Soft disco halo glow behind coconut ball
    mgDiffuse(ctx, cx, cy, 14 + Math.round(beatAmp * 5), 14 + Math.round(beatAmp * 5), fever ? '#ffd23a' : cCol, 0.22 + beatAmp * 0.16);

    // Base dark plum-silver coconut sphere
    P.circ(cx, cy, 7, '#1d1228');
    P.circ(cx, cy, 6, '#3a2d4c');

    // Spinning mirror-facet grid (horizontal phase shift gives 3D spin illusion, pure fillRect)
    const spin = t * 2.4;
    const tilePalette = ['#fff8dc', '#ffd23a', '#7ce6ff', '#ff96e0', '#b8f0ff', '#a8ff8e'];
    for (let dy = -5; dy <= 5; dy += 2) {
      const halfW = Math.round(Math.sqrt(Math.max(0, 36 - dy * dy)));
      const rowPhase = dy * 0.35;
      for (let dx = -halfW; dx <= halfW - 1; dx += 2) {
        const u = (dx + halfW) / Math.max(1, halfW * 2);
        const angle = (u - 0.5) * 3.14 + spin + rowPhase;
        const spec = Math.pow(Math.max(0, Math.cos(angle)), 3);
        const colIdx = Math.abs(Math.floor(angle * 1.4 + dy)) % tilePalette.length;
        const baseBright = dy < -1 ? 0.55 : dy < 2 ? 0.38 : 0.22;
        if (spec > 0.62 || (beatAmp > 0.7 && spec > 0.42)) {
          P.r(cx + dx, cy + dy, 2, 1, spec > 0.85 ? '#ffffff' : tilePalette[colIdx]);
        } else if (baseBright + spec * 0.35 > 0.45) {
          P.r(cx + dx, cy + dy, 2, 1, dy < 0 ? '#a89ac4' : '#7a6c94');
        } else {
          P.r(cx + dx, cy + dy, 1, 1, '#584a70');
        }
      }
    }
    // Crisp top-left coconut rim gleam
    P.p(cx - 3, cy - 4, '#ffffff');
    P.p(cx - 2, cy - 5, '#fff4b8');
    // Star glint flare when hit or fever
    if (beatAmp > 0.68 || fever) {
      const gl = beatAmp > 0.82 ? 3 : 2;
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, 0.45 + beatAmp * 0.5);
      ctx.fillStyle = '#fffce8';
      ctx.fillRect(cx - gl - 2, cy - 3, gl * 2 + 1, 1);
      ctx.fillRect(cx - 2, cy - 3 - gl, 1, gl * 2 + 1);
      ctx.restore();
    }

    // Orbiting shimmering pixel light flecks scattered across the stage
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fleetCount = fever ? 16 : 12;
    for (let i = 0; i < fleetCount; i++) {
      const band = i % 3;
      const spd = 0.55 + band * 0.25;
      const ph = t * spd + i * (Math.PI * 2 / fleetCount);
      const sx = Math.round(90 + Math.sin(ph) * (54 + band * 16));
      const sy = Math.round(valY + 34 + band * Math.max(24, (flY - valY - 48) * 0.34) + Math.cos(ph * 1.7 + i) * 14);
      const tw = 0.35 + 0.65 * Math.sin(t * 7.5 + i * 2.1);
      if (tw < 0.25) continue;
      ctx.globalAlpha = Math.min(0.88, tw * (0.38 + beatAmp * 0.42));
      ctx.fillStyle = (i % 4 === 0) ? cCol : tilePalette[(i + Math.floor(t * 2)) % tilePalette.length];
      ctx.fillRect(sx, sy, tw > 0.78 ? 2 : 1, 1);
      if (tw > 0.88 && (i & 1) === 0) {
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }
    ctx.restore();
  }

  function drawWhackSmear(ctx, mkX, my, hitI, hitT, col, rim) {
    // Pure pixel-art directional whack smear arcing from Abibyan's paw to struck drum
    const sx = mkX + (hitI < 2 ? -10 : 10);
    const sy = my - 26;
    const tx = DX[hitI];
    const ty = my + 12;
    const alpha = Math.min(0.95, (hitT - 0.14) * 7.0);
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const u = s / (steps - 1);
      const bx = Math.round(sx + (tx - sx) * u + (hitI < 2 ? -1 : 1) * Math.sin(u * Math.PI) * 5);
      const by = Math.round(sy + (ty - sy) * u - Math.sin(u * Math.PI) * 4);
      const sz = s >= 3 ? 3 : 2;
      ctx.fillStyle = s >= 4 ? '#ffffff' : (s >= 2 ? rim : col);
      ctx.fillRect(bx - 1, by - 1, sz, 2);
      if (s === 4 || s === 5) {
        ctx.fillStyle = rim;
        ctx.fillRect(bx + (hitI < 2 ? -2 : 2), by + 1, 2, 1);
      }
    }
    ctx.restore();
  }

  function fireConfettiWings(flY) {
    if (M.quiet) return;
    for (const sd of [-1, 1]) {
      const ox = sd < 0 ? 12 : RW - 12;
      for (let i = 0; i < 14; i++) {
        fx.spawn('confetti', ox + rnd(-3, 3), flY - 12 + rnd(-6, 4), {
          c: CONFETTI_COLS[(i + (sd > 0 ? 2 : 0)) % CONFETTI_COLS.length],
          vx: -sd * rnd(26, 88),
          vy: rnd(-110, -45),
          g: 120,
          drag: 0.9,
          life: rnd(1.0, 1.8),
          wob: rnd(4, 7)
        });
      }
    }
  }

  function drawEqBars(P, x0, y0, level) {
    const colOf = (row) => row >= 4 ? '#ff6868' : row >= 2 ? '#ffe066' : '#5ef272';
    for (let b = 0; b < 4; b++) {
      const h = Math.max(1, Math.min(5, Math.round(level * (0.7 + 0.55 * Math.sin(M.gT * 11 + b * 1.9)))));
      const bx = x0 + b * 3;
      for (let r = 0; r < h; r++) {
        const by = y0 - r * 2;
        P.r(bx, by, 2, 1, colOf(r));
      }
    }
  }

  function drawAudienceFriend(P, kind, ax, ay, cheer, rimCol, waveT, idx) {
    const sil = '#12081a';
    const rim = cheer ? '#ffe89a' : (rimCol || '#ffbe6b');
    const rimMid = '#9e5d48';
    const waveOff = Math.round(Math.sin(waveT * (cheer ? 13 : 5.5) + idx * 1.4) * (cheer ? 2 : 1));
    // Shoulders with warm stage-bounce rim highlight
    P.ell(ax, ay + 7, 10, 7, sil);
    P.hl(ax - 7, ay + 1, 14, rimMid);
    P.hl(ax - 4, ay, 8, rim);
    if (kind === 0) {
      // Pusya (pointed cat ears + round head)
      P.circ(ax, ay - 2, 6, sil);
      P.r(ax - 6, ay - 7, 3, 4, sil); P.r(ax - 5, ay - 10, 2, 3, sil); P.p(ax - 5, ay - 11, sil);
      P.r(ax + 3, ay - 7, 3, 4, sil); P.r(ax + 3, ay - 10, 2, 3, sil); P.p(ax + 4, ay - 11, sil);
      // Warm rim on ear tips and crown
      P.p(ax - 5, ay - 11, rim); P.p(ax + 4, ay - 11, rim);
      P.p(ax - 4, ay - 9, rimMid); P.p(ax + 4, ay - 9, rimMid);
    } else if (kind === 1) {
      // Monty (round ears + wider head)
      P.circ(ax, ay - 2, 6, sil);
      P.circ(ax - 6, ay - 6, 3, sil); P.circ(ax + 6, ay - 6, 3, sil);
      // Warm rim tracing top arcs of both round ears
      P.hl(ax - 7, ay - 9, 3, rim); P.hl(ax + 5, ay - 9, 3, rim);
      P.p(ax - 8, ay - 8, rimMid); P.p(ax + 8, ay - 8, rimMid);
    } else if (kind === 2) {
      // Mosq (floppy-eared pup / rounded crown)
      P.circ(ax, ay - 2, 6, sil);
      P.ell(ax - 6, ay - 1, 2, 4, sil); P.ell(ax + 6, ay - 1, 2, 4, sil);
      P.hl(ax - 7, ay - 4, 2, rimMid); P.hl(ax + 6, ay - 4, 2, rimMid);
      P.p(ax - 6, ay - 4, rim); P.p(ax + 6, ay - 4, rim);
    } else {
      // Zhuk (beetle feelers / glowing cheering antennae)
      P.circ(ax, ay - 2, 5, sil);
      P.vl(ax - 3, ay - 10, 4, sil); P.vl(ax + 3, ay - 10, 4, sil);
      P.p(ax - 3, ay - 11, cheer ? '#fff8c8' : '#ffe066');
      P.p(ax + 3, ay - 11, cheer ? '#fff8c8' : '#ffe066');
      P.p(ax - 3, ay - 10, rimMid); P.p(ax + 3, ay - 10, rimMid);
    }
    // Raised waving paws (subtle groove wave always, energetic double-wave on cheer)
    const lpY = (cheer ? ay - 6 : ay - 2) + waveOff;
    const rpY = (cheer ? ay - 6 : ay - 2) - waveOff;
    P.r(ax - 9, lpY, 2, 6, sil);
    P.r(ax + 7, rpY, 2, 6, sil);
    P.hl(ax - 9, lpY - 1, 2, rim);
    P.hl(ax + 7, rpY - 1, 2, rim);
    P.p(ax - 9, lpY, rimMid);
    P.p(ax + 8, rpY, rimMid);
    // Warm top head rim highlight
    P.hl(ax - 3, ay - 8, 6, rim);
    P.p(ax - 4, ay - 7, rimMid); P.p(ax + 3, ay - 7, rimMid);
  }

  function Bongo() {
    let seq, phase, idx, timer, lit, hitT, hitI, faceT, faceM, missI, wantI, missT, hadMiss = false;
    let sp = mkSpring(), lastHit = -1, streak = 0, beatAmp = 0.25, auraT = 0, hitByPlayer = false;
    let ripples = [], drumRecoil = [0, 0, 0, 0], drumVel = [0, 0, 0, 0];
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
      init(L) {
        seq = []; for (let i = 0; i < L + 2; i++) seq.push(Math.floor(Math.random() * 4));
        lit = [0, 0, 0, 0]; sp = mkSpring();
        phase = 'pre'; timer = 1.2; idx = 0;
        hitT = 0; faceT = 0; missI = -1; wantI = -1; missT = 0;
        hadMiss = false; lastHit = -1; streak = 0; beatAmp = 0.25; auraT = 0;
        hitByPlayer = false; ripples = [];
        drumRecoil = [0, 0, 0, 0]; drumVel = [0, 0, 0, 0];
        api.prog(0);
      },
      onLevel(L) {
        while (seq.length < L + 2) seq.push(Math.floor(Math.random() * 4));
        phase = 'pre'; timer = 0.9; idx = 0; missT = 0; hadMiss = false;
        api.prog(0);
      },
      update(dt) {
        const L = api.level, chBoost = (!M.quiet && !api.duel && L > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 0.88 : 1;
        const iv = Math.max(0.24, 0.62 - L * 0.022) * (1 + easeOf('bongo') * 0.8) * chBoost;
        for (let i = 0; i < 4; i++) {
          lit[i] = Math.max(0, lit[i] - dt);
          // Damped spring recoil for juicy wooden bongo kick & overshoot settle
          drumVel[i] += (-drumRecoil[i] * 320 - drumVel[i] * 18) * dt;
          drumRecoil[i] += drumVel[i] * dt;
          if (Math.abs(drumRecoil[i]) < 0.02 && Math.abs(drumVel[i]) < 0.05) {
            drumRecoil[i] = 0; drumVel[i] = 0;
          }
        }
        gSpring(sp, 1, 1, 0, dt);
        beatAmp = Math.max(0.18 + 0.08 * Math.sin(M.gT * 5.2), beatAmp - dt * 2.4);
        if (hitT > 0) hitT -= dt;
        if (faceT > 0) faceT -= dt;
        if (missT > 0) missT -= dt;
        if (auraT > 0) auraT -= dt;
        for (let r = ripples.length - 1; r >= 0; r--) {
          ripples[r].t += dt;
          if (ripples[r].t >= ripples[r].life) ripples.splice(r, 1);
        }
        if (phase === 'pre') {
          timer -= dt;
          if (timer <= 0) { phase = 'show'; idx = 0; timer = 0.2; msg('Слушай!'); }
        } else if (phase === 'show') {
          timer -= dt;
          if (timer <= 0) {
            if (idx < seq.length) { hit(seq[idx], false); idx++; timer = iv; }
            else { phase = 'input'; idx = 0; msg('Повтори!'); }
          }
        } else if (phase === 'ok') {
          timer -= dt;
          if (timer <= 0) { if (!hadMiss) api.bonus(1); api.levelUp(); }
        } else if (phase === 'bad') {
          timer -= dt;
          if (timer <= 0 && !api.over_) { phase = 'show'; idx = 0; timer = 0.3; msg('Ещё раз!'); }
        }
      },
      render(ctx, P) {
        const ch = (!M.quiet && ctx.canvas && ctx.canvas.height) || RH;
        const tall = ch > RH;
        const dy = tall ? Math.round((ch - RH) * 0.65) : 0;
        const valY = tall ? 50 : 0, flY = 236 + dy, DY = 268 + dy, my = 236 + dy;
        ctx.drawImage(bgBongo(ch), 0, 0);

        // Live pulsing EQ bars built into both stage speakers
        drawEqBars(P, 4, flY - 29, beatAmp);
        drawEqBars(P, RW - 16, flY - 29, beatAmp);
        if (beatAmp > 0.45) {
          const wg = Math.min(0.45, (beatAmp - 0.45) * 0.8);
          ctx.save(); ctx.globalAlpha = wg;
          P.circ(10, flY - 13, 6, lastHit >= 0 ? D_COLS[lastHit] : '#ffe066');
          P.circ(RW - 10, flY - 13, 6, lastHit >= 0 ? D_COLS[lastHit] : '#ffe066');
          ctx.restore();
        }

        // Subtle focus dim during player input so drum colors pop even harder
        let activeIdx = -1, maxLit = 0;
        for (let i = 0; i < 4; i++) if (lit[i] > maxLit) { maxLit = lit[i]; activeIdx = i; }
        const fever = streak >= 3 && !api.over_;
        const cCol = activeIdx >= 0 ? D_COLS[activeIdx] : (fever ? '#ffd23a' : '#ffe49c');

        // Glowing backstage neon palm rims & pulsing golden star-curtain synced to beat
        drawNeonPalmsAndStars(ctx, P, valY, flY, M.gT, beatAmp, cCol, fever, phase === 'ok');

        if (phase === 'input') {
          ctx.save(); ctx.globalAlpha = 0.16; P.r(0, valY + 10, RW, flY - valY - 20, '#0a0416'); ctx.restore();
        }

        // 4 color-matched overhead moving spotlight beams snapping to active drum
        const coneH = Math.max(82, my - valY + 10);
        const sw = Math.round(Math.sin(M.gT * 1.15) * 6);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 4; k++) {
          const on = lit[k] > 0;
          const beamAlpha = on ? Math.min(0.95, 0.45 + lit[k] * 2.2) : (phase === 'ok' ? 0.55 : 0.18);
          const spr = coneSpr(D_COLS[k], on ? 16 : 8, on ? 56 : 30, coneH);
          const drift = on ? 0 : Math.round(Math.sin(M.gT * 1.6 + k * 1.5) * 4) + (k < 2 ? sw * 0.2 : -sw * 0.2);
          ctx.globalAlpha = beamAlpha;
          ctx.drawImage(spr, Math.round(DX[k] - spr.width / 2 + drift), valY + 13);
        }
        // Dust motes dancing inside overhead beams
        for (let m0 = 0; m0 < 7; m0++) {
          const mx = 24 + ((m0 * 23 + M.gT * 7) % 132);
          const my0 = valY + 26 + ((m0 * 41 + Math.sin(M.gT + m0) * 16) % Math.max(60, my - valY - 36));
          ctx.globalAlpha = 0.20 + 0.15 * Math.sin(M.gT * 2.4 + m0);
          ctx.fillStyle = activeIdx >= 0 ? D_RIMS[activeIdx] : '#fff4c8';
          ctx.fillRect(Math.round(mx), Math.round(my0), 1, 1);
        }
        ctx.restore();

        // Overhead lamp lens glow + active beam bloom
        for (let k = 0; k < 4; k++) {
          const on = lit[k] > 0;
          P.r(DX[k] - 3, valY + 15, 6, 2, on ? '#ffffff' : D_COLS[k]);
          if (on) {
            mgDiffuse(ctx, DX[k], valY + 16, 18, 12, D_COLS[k], 0.42);
            mgDiffuse(ctx, DX[k], my + 6, 28, 10, D_COLS[k], 0.26);
          }
        }
        // Spinning shimmering disco-coconut mirror ball scattering orbiting pixel light flecks
        drawDiscoCoconut(ctx, P, 90, valY + 31, valY, flY, M.gT, beatAmp, cCol, fever);

        // Overhead sparkles for festive amphitheater atmosphere
        for (let s0 = 0; s0 < 5; s0++) {
          ROOMS.sparkle(P, 38 + s0 * 26, valY + 28 + (s0 % 2) * 24, M.gT, s0 * 0.65, '#ffe69a', 2.8);
        }

        // Warm flickering stage footlights along front edge (snap to drum color on hit)
        for (let k = 0; k < 4; k++) {
          const flick = 0.75 + 0.25 * Math.sin(M.gT * 9 + k * 2.1);
          if (lit[k] > 0) {
            P.r(DX[k] - 4, flY - 1, 8, 1, D_RIMS[k]);
            mgDiffuse(ctx, DX[k], flY - 2, 16, 9, D_COLS[k], 0.42);
          } else {
            ctx.save(); ctx.globalAlpha = flick;
            P.r(DX[k] - 4, flY - 1, 8, 1, '#ffd988');
            ctx.restore();
            mgDiffuse(ctx, DX[k], flY - 1, 9, 4, '#ffb858', 0.14 * flick);
          }
        }

        // Broad atmospheric bounce pool linking overhead lamps to stage riser
        mgDiffuse(ctx, 90, valY + 24, 68, 22, cCol, 0.16, { bounce: [90, my + 4, 72, 18, 0.14, cCol] });

        // Golden fever aura behind Abibyan on clean streaks (РИТМ ×N)
        if (fever) {
          const pulse = 0.85 + 0.15 * Math.sin(M.gT * 10);
          mgDiffuse(ctx, 90, my - 26, Math.round(30 * pulse), Math.round(34 * pulse), '#ffd23a', 0.28 + Math.min(0.22, streak * 0.03));
          for (let g0 = 0; g0 < 4; g0++) {
            const ga = M.gT * 3 + g0 * 1.57;
            const gx = Math.round(90 + Math.cos(ga) * 24);
            const gy = Math.round(my - 28 + Math.sin(ga * 1.3) * 14);
            P.p(gx, gy, g0 % 2 ? '#fff4b0' : '#ffd23a');
          }
        }

        // Expressive Drummer Abibyan: rhythmic groove, whack smear & head-bob follow-through, victory dance hop
        let mkX = 90, hopY = 0;
        const p = mp(0.95, { pose: 'idle', tailMood: fever ? 'happy' : 'happy' });
        p.eyes.look = [0, 1];
        if (phase === 'pre') {
          const rf = Math.floor(M.gT * 4.4) & 3;
          p.bob = [0, 1, 0, 0.5][rf];
          p.hy = [0, 0.5, 1, 0.5][rf];
          p.ear = [0, 1, 0, -1][rf];
          p.mouth = 'smile';
        } else if (phase === 'show' && hitT <= 0) {
          const rf = Math.floor(M.gT * 5.6) & 3;
          p.bob = [0, 1.5, 0, 1.5][rf];
          p.hy = [0, 1, 0.5, 1][rf];
          p.hx = [-1, 0, 1, 0][rf];
          p.ear = [-1, 1, 1, -1][rf];
          p.legs = ['stand', 'walkL', 'stand', 'walkR'][rf];
        } else if (phase === 'input' && hitT <= 0) {
          const rf = Math.floor(M.gT * 5.0) & 3;
          const groove = Math.sin(M.gT * 6.5);
          p.bob = Math.round((groove * 0.5 + 0.5) * 1.5);
          p.hy = Math.round(Math.sin(M.gT * 6.5 - 0.5) * 1);
          p.hx = Math.round(Math.sin(M.gT * 3.25) * 1);
          p.ear = groove > 0 ? 1 : -1;
          p.legs = fever ? ['stand', 'walkL', 'stand', 'walkR'][rf] : 'stand';
          p.eyes.look = [0, 0];
          p.mouth = fever ? 'laugh' : 'smile';
        }
        if (hitT > 0) {
          const outer = hitI === 0 || hitI === 3;
          const slam = hitT > 0.19;
          const rebound = hitT <= 0.16 && hitT > 0.06;
          const snapWeight = hitT > 0.16 ? 1 : (hitT / 0.16);
          const targetShift = hitI === 0 ? -7 : hitI === 1 ? -3 : hitI === 2 ? 3 : 7;
          mkX = 90 + Math.round(targetShift * snapWeight);
          p.pose = hitI < 2 ? 'drumL' : 'drumR';
          p.mouth = slam ? 'o' : (hitByPlayer && fever ? 'laugh' : 'smile');
          // Head-bob follow-through: dip sharply on slam, bounce up on rebound
          p.hy = slam ? (outer ? 3 : 2) : (rebound ? -1 : 0);
          p.hx = hitI < 2 ? (outer ? -2 : -1) : (outer ? 2 : 1);
          p.bob = slam ? 1.5 : (rebound ? -1 : 0);
          // Secondary ear lag opposite impact vector
          p.ear = slam ? (hitI < 2 ? -1 : 1) : (hitI < 2 ? 1 : -1);
          p.eyes.look = [hitI < 2 ? -1 : 1, slam ? 1 : 0];
        }
        if (faceT > 0) {
          if (faceM === 'ok') {
            p.eyes = { mode: 'happy' }; p.mouth = 'laugh';
            const hf = Math.floor(M.gT * 10) & 3;
            p.pose = hf % 2 === 0 ? 'up' : (hf === 1 ? 'drumL' : 'drumR');
            p.ear = hf % 2 === 0 ? 1 : -1;
            p.hx = hf === 1 ? -1 : (hf === 3 ? 1 : 0);
            p.legs = hf % 2 === 0 ? 'walkL' : 'walkR';
            hopY = Math.round(Math.abs(Math.sin(M.gT * 12)) * -7);
            p.bob = hopY;
          } else {
            p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'shrug'; p.ear = -1;
          }
        }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.tear = 1; }
        const shScale = hopY < -2 ? 0.80 : 1;
        P.shadow(mkX, my, 30 * GK(1) * sp.sx * shScale, 5, hopY < -2 ? 0.20 : 0.32);
        drawM(ctx, p, mkX, my, sp);

        // Directional pixel whack smear frame arcing to struck drum
        if (hitT > 0.14 && hitI >= 0) {
          drawWhackSmear(ctx, mkX, my, hitI, hitT, D_COLS[hitI], D_RIMS[hitI]);
        }

        // Clean streak badge above riser (well clear of #ghud)
        if (fever && phase !== 'bad') {
          const bY = my - 64 + Math.round(Math.sin(M.gT * 6) * 1.5);
          pxText(P, 'РИТМ ×' + streak, 90, bY, auraT > 0 ? '#fff6c8' : '#ffd23a', 'center', { out: '#2a1220' });
        }

        // 4 color-coded bongos with juicy wooden shell recoil & taut skin vibration rings
        for (let i = 0; i < 4; i++) {
          const on = lit[i] > 0, sq = lit[i] > 0.16 ? 1 : lit[i] > 0.08 ? 2 : 0, dr = ARTG.drum(i, on, sq);
          const recY = Math.round(drumRecoil[i]);
          const recX = (on && lit[i] > 0.18 && (i === 0 || i === 3)) ? ((i === 0 ? -1 : 1) * ((Math.floor(M.gT * 60) & 1) ? 1 : 0)) : 0;
          const drawX = DX[i] + recX;
          const drawY = DY + recY;
          P.shadow(DX[i], DY + 10, 15 + Math.max(0, recY), 3, 0.30);
          if (on) {
            drawGlow(ctx, drawX, drawY - 14, 26, D_COLS[i], 0.56);
          } else if (phase === 'input') {
            ctx.globalAlpha = 0.28 + 0.16 * Math.sin(M.gT * 5 + i * 1.1);
            P.ell(DX[i], DY - 19, 16, 6, D_COLS[i]);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(dr, drawX - 19, drawY - 30);
          // Drum-skin vibration ripple rings & rim glint pixels when struck
          if (on) {
            const vib = Math.sin(lit[i] * 55);
            const ry = drawY - 21 + Math.round(vib);
            ctx.save();
            ctx.globalAlpha = Math.min(0.90, lit[i] * 3.4);
            P.ell(drawX, ry, Math.max(4, 11 - Math.round(lit[i] * 18)), 3, D_RIMS[i]);
            if (lit[i] > 0.18) {
              P.r(drawX - 14, drawY - 22, 2, 1, '#ffffff');
              P.r(drawX + 12, drawY - 22, 2, 1, '#ffffff');
            }
            ctx.restore();
          }
          if (missT > 0 && i === missI && (Math.floor(M.gT * 14) & 1)) {
            P.r(DX[i] - 16, DY - 24, 32, 2, '#ff4858'); P.r(DX[i] - 16, DY - 14, 32, 2, '#ff4858');
          }
          if (missT > 0 && i === wantI) {
            const wy = DY - 34 + Math.round(Math.sin(M.gT * 14) * 2);
            P.r(DX[i] - 4, wy, 8, 2, '#ffd23a'); P.r(DX[i] - 2, wy + 2, 4, 2, '#fff4a8');
          }
          if (phase === 'input') {
            const pulse = 0.70 + 0.30 * Math.sin(M.gT * 6 + i);
            ctx.globalAlpha = pulse;
            pxText(P, String(i + 1), DX[i], DY + 13, '#fff6d8', 'center', { out: '#24101c' });
            ctx.globalAlpha = 1;
          }
        }

        // Expanding double-ring pixel-art acoustic shockwaves layered over drums (fillRect only, zero beginPath)
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const u = rp.t / rp.life;
          const rx = Math.round(8 + u * 22), ry = Math.round(3 + u * 8);
          const ox = DX[rp.i], oy = DY - 20;
          const steps = 22;
          ctx.save();
          // Outer colored acoustic wave ring
          ctx.globalAlpha = Math.max(0, (1 - u) * 0.85);
          ctx.fillStyle = rp.c;
          for (let s = 0; s < steps; s++) {
            const ang = (s / steps) * Math.PI * 2;
            const px = Math.round(ox + Math.cos(ang) * rx);
            const py = Math.round(oy + Math.sin(ang) * ry);
            ctx.fillRect(px, py, 1, 1);
          }
          // Inner bright white-gold echo ring for punchy crispness
          if (u < 0.72) {
            const u2 = u / 0.72;
            const rx2 = Math.round(5 + u2 * 13), ry2 = Math.round(2 + u2 * 5);
            ctx.globalAlpha = Math.max(0, (1 - u2) * 0.90);
            ctx.fillStyle = '#ffffff';
            for (let s = 0; s < 14; s++) {
              const ang = (s / 14) * Math.PI * 2;
              ctx.fillRect(Math.round(ox + Math.cos(ang) * rx2), Math.round(oy + Math.sin(ang) * ry2), 1, 1);
            }
          }
          // Two upward acoustic chime ticks on player hits
          if (rp.strong && u < 0.65) {
            const dyTick = Math.round(u * 14);
            ctx.globalAlpha = (1 - u / 0.65) * 0.9;
            ctx.fillStyle = '#fff6c8';
            ctx.fillRect(ox - 10 - dyTick, oy - 7 - dyTick, 2, 1);
            ctx.fillRect(ox + 9 + dyTick, oy - 7 - dyTick, 2, 1);
          }
          ctx.restore();
        }

        // Glowing progress gems (round sequence dots) with hit / next / miss / show states
        const nDots = seq.length, step = nDots > 14 ? 6 : 7;
        const sx0 = 90 - Math.round((nDots * step - 2) / 2);
        const pipY = Math.min(ch - (tall ? 38 : 26), 300 + dy);
        for (let i = 0; i < nDots; i++) {
          const px = sx0 + i * step;
          const isNext = phase === 'input' && i === idx;
          const isHit = phase === 'input' && i < idx;
          const isShow = phase === 'show' && i < idx;
          const isMiss = phase === 'bad' && i === idx;
          const dc = phase === 'ok' ? '#6ee86a'
            : isMiss ? '#ff5464'
            : isHit ? '#ffd23a'
            : isShow ? '#8ad8ff'
            : isNext ? ((Math.floor(M.gT * 8) & 1) ? '#ffffff' : '#ffe49c')
            : '#4a3854';
          // Outer gem bezel
          P.r(px, pipY, 5, 5, isNext ? '#ffd23a' : '#261428');
          // Inner glowing gem facet
          P.r(px + 1, pipY + 1, 3, 3, dc);
          if (isHit || isShow || phase === 'ok' || isNext) {
            P.p(px + 1, pipY + 1, '#ffffff');
          }
          if (isHit || isNext || phase === 'ok') {
            mgDiffuse(ctx, px + 2, pipY + 2, 5, 5, dc, isNext ? 0.35 : 0.22);
          }
        }

        // Swaying cheering silhouette audience friends with warm stage-bounce rim lighting
        const cheer = phase === 'ok';
        const bounce = cheer ? Math.round(Math.abs(Math.sin(M.gT * 11)) * 4) : (hitT > 0.10 ? 2 : 0);
        const rimCol = activeIdx >= 0 ? D_RIMS[activeIdx] : (fever ? '#ffe88a' : '#ffbe6b');
        if (tall) {
          // Full friend silhouettes (Pusya, Monty, Mosq, Zhuk) on tall screens (!M.quiet)
          const fxList = [20, 56, 90, 124, 160];
          const kinds = [0, 1, 2, 3, 0];
          for (let a = 0; a < fxList.length; a++) {
            const ax = fxList[a] + Math.round(Math.sin(M.gT * 2.2 + a * 1.3) * 1.5);
            const beatBob = (a === lastHit || (hitT > 0 && (a & 1) === (hitI & 1)) || cheer) ? bounce : 0;
            const ay = ch - 13 - Math.round(Math.sin(M.gT * 3.4 + a * 1.4) * 1.1) - beatBob;
            drawAudienceFriend(P, kinds[a], ax, ay, cheer || fever, rimCol, M.gT, a);
          }
        } else {
          // Compact cozy silhouettes with warm stage rim for 180x320 snapshot
          for (let a = 0; a < 6; a++) {
            const ax = 18 + a * 29;
            const bob = Math.round(Math.sin(M.gT * 3 + a * 1.4) * 0.8) + (a === lastHit || (hitT > 0 && (a & 1) === (hitI & 1)) ? bounce : 0);
            const ay = ch - 9 - bob;
            P.ell(ax, ay + 6, 11, 8, '#12081a');
            P.hl(ax - 5, ay - 1, 10, '#7c4838');
            P.circ(ax, ay - 2, 6, '#12081a');
            P.hl(ax - 3, ay - 7, 6, '#e69f5c');
          }
        }
      },
      down(x, y) {
        const minTapY = 185 + Math.round(dyOf() * 0.55);
        if (phase !== 'input' || y < minTapY) return;
        let best = -1, bd = 99;
        for (let i = 0; i < 4; i++) {
          const d = Math.abs(x - DX[i]);
          if (d < bd) { bd = d; best = i; }
        }
        if (bd < 22) tap(best);
      },
      key(k, d) {
        if (!d || phase !== 'input') return;
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
        if (k in map) tap(map[k]);
      },
    };
    function hit(i, byPlayer) {
      const DY = 268 + dyOf();
      lit[i] = 0.28; hitT = 0.28; hitI = i; lastHit = i; hitByPlayer = !!byPlayer;
      drumVel[i] = byPlayer ? 56 : 42;
      beatAmp = 1;
      snd('drum', i);
      const outer = i === 0 || i === 3;
      gSquish(sp, outer ? 1.18 : 1.14, outer ? 0.82 : 0.86, i < 2 ? -0.07 : 0.07);
      api.kick(outer ? (i === 0 ? -0.8 : 0.8) : 0, 1.9);
      api.ring(DX[i], DY - 18, 4, byPlayer ? 28 : 24, D_COLS[i], 0.34, 0.52);
      ripples.push({ i, t: 0, life: 0.32, c: D_RIMS[i], strong: !!byPlayer });
      api.stars(DX[i], DY - 24, D_COLS[i], byPlayer ? 5 : 4);
      if (byPlayer) {
        api.hitStop(0.025);
        api.popnum(DX[i], DY - 34, '+1', D_COLS[i], 0.48);
      }
      fx.spawn('note', DX[i] + rnd(-6, 6), DY - 40, { vy: -26, vx: rnd(-9, 9), life: 0.95, wob: 4, c: i % 3 });
      if (byPlayer && streak >= 3) {
        fx.spawn('note', DX[i] + rnd(-10, 10), DY - 44, { vy: -32, vx: rnd(-12, 12), life: 0.85, wob: 5, c: (i + 1) % 3 });
      }
    }
    function tap(i) {
      if (seq[idx] === i) {
        streak++;
        if (streak === 3 || (streak > 3 && streak % 4 === 0)) auraT = 0.45;
        hit(i, true);
        idx++;
        api.prog(idx / seq.length);
        if (idx >= seq.length) {
          const dy = dyOf();
          phase = 'ok'; timer = 0.9; faceT = 0.9; faceM = 'ok';
          beatAmp = 1;
          gSquish(sp, 0.84, 1.20);
          api.stars(90, 206 + dy, '#ffd23a', 8);
          fireConfettiWings(236 + dy);
          snd('happy');
        }
      } else {
        streak = 0;
        lit[i] = 0.14; hitT = 0.18; hitI = i; hitByPlayer = false;
        missI = i; wantI = seq[idx]; missT = 0.85; hadMiss = true;
        phase = 'bad'; timer = 1.2; faceT = 1; faceM = 'bad';
        beatAmp = 0.2;
        snd('nope');
        api.hurt();
      }
    }
    return g;
  }

  return Bongo;
});
