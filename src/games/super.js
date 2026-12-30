'use strict';
MINI.register('super', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, pxText, drawGlow, mgDiffuse, drawSunRays, tile, ARTG, mul, mix, api } = M;
  // =====================================================================
  // 7) Супер Абибян (Round 7 #6, Nintendo Switch 2) — a one-button auto-runner. He runs right by himself; press = jump, hold = higher
  // (gravity is lighter while held and rising, a release cuts the rise), a press just before landing is buffered. Pipes: the short one
  // needs a medium hold, the tall one a long hold (a tap clears neither); pits up to a full jump wide; angry mushrooms walk at him — land
  // on one to squash it (bounce; a 2nd in the same air = +1); bees fly just over his head (any jump into one hurts); «?» blocks: bonk one
  // from below = +1. The flag at the end: the higher he grabs it, the more (+2 / +1); then «Уровень N». 3 hearts: pipe sides, mushrooms,
  // bees and pits take one (a pit drops him back in after it). Pays ×3 per level (DATA.GAMES.pay).
  // =====================================================================
  const SU = { GY: 250, MS: 0.34, MW: 12, MH: 26, JV: 250, GH: 500, G: 1100, CUT: 90, VMAX: 420, PW: 18, SHORT: 14, TALL: 30, PIT_MAX: 48, BEE_Y: 42, BLOCK: 44, EW: 12, EH: 11 };
  const suV = (L) => 82 + 16 * Math.sqrt(Math.max(0, L - 1));
  function suGen(L, seed) { // harder & tighter layout (bees + pairs from L1, taller pipes, faster pacing)
    const r = mul(mix(seed * 7919 + L * 104729)), v = suV(L), len = 1480 + 140 * Math.min(L, 10), obs = [], blocks = [];
    const pickW = (a) => { let s = 0; for (const q of a) s += q[1]; let k = r() * s; for (const q of a) { k -= q[1]; if (k <= 0) return q[0]; } return a[0][0]; };
    const kinds = [['pipeS', 1.8], ['pipeT', 2.4], ['pit', 3], ['enemy', 3], ['pair', L >= 2 ? 1.8 : 1.0], ['bee', 1.8 + Math.min(1.6, L * 0.2)]];
    let x = 140, prev = null;
    while (true) {
      const k = pickW(kinds), base = Math.max(46, v * 0.62) + 6, extra = (k === 'enemy' || k === 'pair' ? 34 : k === 'bee' ? 46 : 0) + (prev === 'bee' ? 22 : 0);
      if (obs.length) x += base + extra + r() * Math.max(20, 96 - 8 * Math.min(L, 10));
      if (x > len - 150) break;
      if (k === 'pipeS' || k === 'pipeT') obs.push({ type: 'pipe', x, w: SU.PW, h: k === 'pipeT' ? SU.TALL + (L >= 3 && r() < 0.45 ? 4 : 0) : SU.SHORT });
      else if (k === 'pit') obs.push({ type: 'pit', x: Math.ceil(x / 12) * 12, w: [24, 36, 48][Math.min(2, Math.floor(r() * (L >= 2 ? 3 : 2.7)))] });
      else if (k === 'enemy') obs.push({ type: 'enemy', x, w: SU.EW });
      else if (k === 'pair') { obs.push({ type: 'enemy', x, w: SU.EW, pairA: 1 }); x += 18; obs.push({ type: 'enemy', x, w: SU.EW, pair: 1 }); }
      else obs.push({ type: 'bee', x, w: 10 });
      x = obs[obs.length - 1].x + obs[obs.length - 1].w; prev = k === 'pair' ? 'enemy' : k;
    }
    const force = (test, make) => { if (obs.some(test)) return; const c = obs.filter((o) => !o.pair && !o.pairA && !(o.type === 'pipe' && o.h >= SU.TALL) && !(o.type === 'pit' && o.w >= 36)); const o = c.length ? c[Math.floor(r() * c.length)] : null; if (!o) return; const w0 = o.w, x0 = o.x; Object.assign(o, make()); if (o.type === 'pit') o.x = Math.ceil(o.x / 12) * 12; const d = (o.x + o.w) - (x0 + w0); for (const q of obs) if (q !== o && q.x > x0) q.x += d; };
    force((o) => o.type === 'pipe' && o.h >= SU.TALL, () => ({ type: 'pipe', w: SU.PW, h: SU.TALL }));
    force((o) => o.type === 'pit' && o.w >= 36, () => ({ type: 'pit', w: 36 + (r() < 0.5 ? 12 : 0) }));
    for (const o of obs) if (o.type === 'pit') o.x = Math.ceil(o.x / 12) * 12; // pits on the 12-px tile grid (the bricks are cut cleanly)
    // «?» blocks over long flat stretches (not over a pit / pipe), at least one
    const flatAt = (x0) => !obs.some((o) => x0 > o.x - 30 && x0 < o.x + o.w + 30);
    for (let i = 0; i <= obs.length; i++) { const a = i ? obs[i - 1].x + obs[i - 1].w : 60, b = i < obs.length ? obs[i].x : len - 120; if (b - a > 92 && r() < 0.55) { const bx = Math.round((a + b) / 2 - 6); if (flatAt(bx)) blocks.push({ x: bx, y: SU.BLOCK }); } }
    if (!blocks.length) blocks.push({ x: obs.length ? Math.min(100, obs[0].x - 40) : 100, y: SU.BLOCK });
    return { obs, blocks, flag: len - 40, len, v };
  }
  const SU_WORLDS = [
    { // Overworld (L1,5,9)
      sky: ['#2f86da', '#50a6ee', '#7ec6f6', '#aedeFA', '#d2f0fc', '#eef9e6'],
      mtn: '#6890bc', mtnSh: '#4c6e98', mtnHi: '#a4c6e8', peakCap: '#f4f8ff',
      arch: '#9c9278', archHi: '#d4cab0', archSh: '#544c3c', water: '#4cb8f0', foam: '#e6f8ff',
      h1: '#68bc50', h1Hi: '#98e474', h2: '#50a43c', h2Hi: '#7ed260', pine: '#28642e',
      brick: ['#c86e34', '#ee9e60', '#df8c4e', '#6f3518', '#fac890', '#f4b47c'],
      grass: ['#389624', '#80e258', '#5cc236', '#226418'],
      flower: ['#ff5a6e', '#ffe048', '#ffffff'],
      gem: ['#4ce4ff', '#d6faff', '#2298c4'],
      ray: '#fff6d4',
      chasm: ['#243a56', '#16243a', '#0c1424', '#060a14'],
    },
    { // Sunset Canyon (L2,6,10)
      sky: ['#54367c', '#984e7a', '#d46c56', '#ef964e', '#f8c66c', '#ffebb0'],
      mtn: '#764a62', mtnSh: '#523044', mtnHi: '#b87a7c', peakCap: '#f2b88a',
      arch: '#9a684e', archHi: '#d89a74', archSh: '#4e2e20', water: '#f0a870', foam: '#fff0d0',
      h1: '#c66e40', h1Hi: '#ee9a62', h2: '#9e4c2c', h2Hi: '#cc7246', pine: '#4e2820',
      brick: ['#b6582e', '#e0864e', '#ce743e', '#622814', '#f4b882', '#ea9e6a'],
      grass: ['#846c24', '#ccaa44', '#a88c32', '#564414'],
      flower: ['#ffb840', '#ff6450', '#ffe8a8'],
      gem: ['#ff9c44', '#ffe8a8', '#c4581e'],
      ray: '#ffdca0',
      chasm: ['#3a2034', '#241422', '#140c16', '#0a060c'],
    },
    { // Twilight Cavern (L3,7,11)
      sky: ['#0d122c', '#161e44', '#202c60', '#2e3a76', '#404488', '#564c92'],
      mtn: '#1e2446', mtnSh: '#12162e', mtnHi: '#424c80', peakCap: '#7898e0',
      arch: '#38405e', archHi: '#627098', archSh: '#181c2e', water: '#58c0e8', foam: '#c8f4ff',
      h1: '#263456', h1Hi: '#425884', h2: '#1c2642', h2Hi: '#30426a', pine: '#101628',
      brick: ['#46506c', '#6e7ca0', '#5a6688', '#22283a', '#9cace0', '#8492b8'],
      grass: ['#245a52', '#44a892', '#308676', '#163a34'],
      flower: ['#7ef0ff', '#c88aff', '#98ffc8'],
      gem: ['#c068ff', '#f0d4ff', '#7834b8'],
      ray: '#a8b8ff',
      chasm: ['#141a34', '#0e1226', '#080a18', '#04060e'],
    },
    { // Autumn Woods (L4,8,12)
      sky: ['#4074b0', '#6492c8', '#94b2d6', '#cab8aa', '#eccd98', '#ffe8b6'],
      mtn: '#747692', mtnSh: '#50526c', mtnHi: '#aeb4c8', peakCap: '#f4efe6',
      arch: '#8e7c64', archHi: '#c8b496', archSh: '#4a3e2e', water: '#6cc0e4', foam: '#eef8ff',
      h1: '#c6782a', h1Hi: '#eeaa4c', h2: '#a05622', h2Hi: '#c87836', pine: '#5a2a16',
      brick: ['#a6582c', '#ce7e4c', '#be6e40', '#582812', '#eaac7c', '#de9868'],
      grass: ['#845e20', '#cc9836', '#aa7e28', '#543c12'],
      flower: ['#ff7a30', '#ffe066', '#fff4d8'],
      gem: ['#44e098', '#d2ffe8', '#1e905a'],
      ray: '#ffe2a8',
      chasm: ['#2a2028', '#1c141c', '#100c12', '#08060a'],
    },
  ];
  function bgSuper(ch = RH, gy = SU.GY, bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('bgSuper_' + ch + '_' + gy + '_' + (bi % 4), () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, gy, w.sky);
      if (bi % 4 === 2) {
        for (let k = 0; k < 34; k++) {
          const sx = Math.floor(PX.hash(k, 1, 77) * RW);
          const sy = 14 + Math.floor(PX.hash(k, 2, 77) * Math.max(60, gy - 76));
          P.p(sx, sy, k % 5 === 0 ? '#ffffff' : k % 3 === 0 ? '#c8d8ff' : '#8ea4e0');
          if (k % 9 === 0) { P.p(sx - 1, sy, '#8ea4e0'); P.p(sx + 1, sy, '#8ea4e0'); P.p(sx, sy - 1, '#8ea4e0'); P.p(sx, sy + 1, '#8ea4e0'); }
        }
        P.circ(136, 72, 9, '#fff2b0'); P.circ(140, 70, 8, w.sky[2]);
      }
      if (ch > gy) ROOMS.vgrad(P, 0, gy, RW, ch - gy, w.chasm);
    }));
  }
  function farMtnsSuper(bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('suMtn2_' + (bi % 4), () => tile(240, 82, (P) => {
      const peaks = [[36, 56, 48], [108, 72, 68], [176, 50, 44], [218, 60, 56]];
      for (let x = 0; x < 240; x++) {
        let bestH = 14, bestSlope = 0, bestPx = 0, bestCap = false;
        for (const [px, pw, ph] of peaks) {
          for (const ox of [0, 240, -240]) {
            const dx = x - (px + ox);
            const adx = Math.abs(dx);
            if (adx < pw) {
              const t = 1 - adx / pw;
              const jag = Math.sin(x * 0.27 + px) * 2.5 + Math.cos(x * 0.13) * 1.5;
              const h = Math.round(14 + ph * Math.pow(t, 1.15) + jag * t);
              if (h > bestH) { bestH = h; bestSlope = dx; bestPx = adx; bestCap = t > 0.68; }
            }
          }
        }
        const y0 = 82 - bestH;
        const lit = bestSlope <= 0;
        P.vl(x, y0, bestH, lit ? w.mtn : w.mtnSh);
        if (lit) { P.p(x, y0, w.mtnHi); if (bestH > 42) P.p(x, y0 + 1, w.mtnHi); }
        // Volcanic crater dip on the tallest central peak (Overworld / Sunset)
        if (bestPx < 5 && bestH > 64 && (bi % 4 === 0 || bi % 4 === 1)) {
          P.r(x, y0, 1, 3, bi % 4 === 1 ? '#ff7a38' : '#3a3444');
        } else if (bestCap) {
          const capH = Math.max(2, Math.round((bestH - 36) * 0.32));
          P.vl(x, y0, Math.min(capH, bestH - 8), lit ? w.peakCap : w.mtnHi);
        }
      }
      // Subtle atmospheric base mist ribbon
      for (let x = 0; x < 240; x += 2) {
        P.p(x, 80, w.mtnHi);
        if ((x & 2) === 0) P.p(x, 79, w.mtnHi);
      }
    }));
  }
  const SU_WF_X = [64, 184]; // waterfall centers in the 240px arches layer
  function archesSuper(bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('suArch_' + (bi % 4), () => tile(240, 68, (P) => {
      // Two sunlit Mayan stepped stone arches with waterfall channels
      for (const cx of SU_WF_X) {
        const ax = cx - 26;
        // Back wall silhouette & stepped pyramid shoulders
        P.r(ax + 4, 24, 44, 44, w.archSh);
        P.r(ax + 6, 18, 40, 6, w.arch); P.hl(ax + 6, 18, 40, w.archHi);
        P.r(ax + 12, 12, 28, 6, w.arch); P.hl(ax + 12, 12, 28, w.archHi);
        // Main arch pillars (left sunlit, right shaded)
        P.r(ax, 24, 16, 44, w.arch); P.r(ax + 2, 24, 3, 44, w.archHi); P.r(ax + 13, 24, 3, 44, w.archSh);
        P.r(ax + 36, 24, 16, 44, w.arch); P.r(ax + 38, 24, 2, 44, w.archHi); P.r(ax + 49, 24, 3, 44, w.archSh);
        // Top lintel & carved Mayan frieze
        P.r(ax - 2, 22, 56, 8, w.arch); P.hl(ax - 2, 22, 56, w.archHi); P.hl(ax - 2, 29, 56, w.archSh);
        for (let k = 0; k < 7; k++) { P.r(ax + 2 + k * 7, 24, 4, 3, w.archSh); P.p(ax + 3 + k * 7, 25, w.archHi); }
        // Recessed shadow arch opening
        P.r(ax + 16, 30, 20, 38, '#1a2030');
        P.r(ax + 18, 30, 16, 38, '#26344c');
        // Waterfall base column
        P.r(cx - 5, 30, 10, 38, w.water);
        P.vl(cx - 3, 30, 38, w.foam);
        // Mossy overgrowth on top & shoulders
        for (let mx = ax; mx < ax + 52; mx += 4) {
          P.r(mx, 21, 3, 2, w.grass[0]); P.p(mx, 21, w.grass[1]);
          if (((mx / 4) & 1) === 0) P.p(mx + 1, 23, w.grass[0]);
        }
        P.r(ax + 13, 11, 26, 2, w.grass[0]); P.hl(ax + 14, 11, 24, w.grass[1]);
      }
      // Small weathered ruin pillar between arches
      for (const rx of [122, 232]) {
        P.r(rx, 46, 8, 22, w.arch); P.vl(rx + 1, 46, 22, w.archHi); P.vl(rx + 7, 46, 22, w.archSh);
        P.r(rx - 1, 44, 10, 3, w.archHi); P.p(rx + 1, 43, w.grass[1]);
      }
    }));
  }
  function hillsSuper(bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('hillsSuper2_' + (bi % 4), () => tile(240, 64, (P) => {
      for (const [cx, rw, h, c, hi] of [[40, 70, 42, w.h1, w.h1Hi], [150, 90, 52, w.h2, w.h2Hi], [215, 60, 34, w.h1, w.h1Hi]]) {
        for (let x = -rw; x <= rw; x++) {
          const y = Math.round(h * Math.sqrt(Math.max(0, 1 - (x / rw) ** 2)));
          for (const dx of [0, 240, -240]) {
            const px = cx + x + dx;
            P.r(px, 64 - y, 1, y, c);
            if (y > 1) P.p(px, 64 - y, hi);
            if (x < -rw * 0.15 && y > 8) P.p(px, 64 - y + 2, hi);
          }
        }
      }
      // Midground layered pines with warm top rim
      for (const px of [22, 98, 174, 212]) {
        P.r(px, 53, 2, 11, '#3e2618'); P.p(px, 54, '#603e28');
        P.r(px - 6, 49, 14, 4, w.pine); P.hl(px - 5, 49, 10, w.h2);
        P.r(px - 4, 45, 10, 4, w.pine); P.hl(px - 3, 45, 7, w.h1);
        P.r(px - 2, 41, 6, 4, w.pine); P.p(px - 1, 40, w.h1Hi);
      }
      // Classic rounded bushes with tiny berry dots
      for (const bx of [44, 128, 196]) {
        P.r(bx, 58, 14, 6, w.pine); P.r(bx + 2, 56, 10, 2, w.h1); P.hl(bx + 3, 56, 6, w.h1Hi);
        P.p(bx + 4, 59, w.flower[0]); P.p(bx + 9, 60, w.flower[1]);
      }
      // Rustic wooden fence
      for (let fx0 = 58; fx0 < 88; fx0 += 6) {
        P.vl(fx0, 56, 8, '#5a3a22'); P.p(fx0, 56, '#8c6244');
      }
      P.hl(58, 58, 26, '#764e30'); P.hl(58, 61, 26, '#52341c');
      for (let k = 0; k < 24; k++) {
        const hx = Math.floor(PX.hash(k, 1, 7) * 240), hy = 40 + Math.floor(PX.hash(k, 2, 7) * 20);
        P.r(hx, hy, 2, 1, w.h2); P.p(hx, hy - 1, w.h1Hi);
      }
    }));
  }
  function suStrata(P, sx, y, row, col, bi = 0) {
    const w = SU_WORLDS[bi % 4];
    if (row === 0) { suBrick(P, sx, y, bi); const g0 = w.grass[0]; P.p(sx + 2, y, g0); P.p(sx + 8, y, g0); return; }
    if (row <= 2) { // rich sienna earth with pebbles & gnarled roots
      const h = PX.hash(col, row, 11);
      P.r(sx, y, 12, 12, '#643820'); P.hl(sx, y, 12, row === 1 ? '#7c482a' : '#58301a');
      P.hl(sx, y + 6, 12, '#5c331c');
      P.r(sx + 2, y + 3, 3, 2, '#8b6246'); P.p(sx + 2, y + 3, '#b08666');
      P.r(sx + 7, y + 7, 3, 2, '#4a2814'); P.p(sx + 8, y + 2, '#422210'); P.p(sx + 4, y + 9, '#522c16');
      if (row === 1 && h > 0.32) { // gnarled hanging roots
        const rx = sx + 2 + ((col * 3) & 5);
        P.vl(rx, y, 5, '#3a1f10'); P.p(rx + 1, y + 4, '#3a1f10'); P.p(rx + 2, y + 6, '#4c2a16');
        if (h > 0.65) { P.vl(rx + 1, y + 1, 3, '#5c3822'); P.p(rx - 1, y + 3, '#3a1f10'); }
      }
      if (row === 2 && h > 0.68) { // deeper root tip
        P.vl(sx + 5, y, 4, '#321a0c'); P.p(sx + 6, y + 4, '#3e2212');
      }
    } else if (row <= 4) { // upper ochre-slate bedrock with buried ancient relics & gold ore
      const h = PX.hash(col, row, 17);
      P.r(sx, y, 12, 12, '#3a241b'); P.hl(sx, y, 12, row === 3 ? '#583828' : '#2c1a13'); P.hl(sx, y + 6, 12, '#301d15');
      if (row === 3 && ((col % 5 + 5) % 5 === 1)) { // buried emerald warp pipe fragment
        P.r(sx + 2, y + 3, 8, 5, '#205a28'); P.hl(sx + 2, y + 3, 8, '#62a452'); P.hl(sx + 2, y + 7, 8, '#143818');
      } else if (row === 4 && ((col % 6 + 6) % 6 === 3)) { // buried carved Mayan relic face
        P.r(sx + 2, y + 2, 8, 8, '#5c4e3c'); P.hl(sx + 2, y + 2, 8, '#8c7a62');
        P.p(sx + 4, y + 4, '#241c14'); P.p(sx + 7, y + 4, '#241c14'); P.hl(sx + 4, y + 7, 4, '#241c14');
      } else if (h > 0.78) { // gold ore seam
        P.r(sx + 3, y + 4, 3, 2, '#d8a428'); P.p(sx + 3, y + 4, '#fff6b0'); P.p(sx + 6, y + 6, '#f2c83a');
      } else if (h < 0.18) { // spiral ammonite fossil
        P.r(sx + 3, y + 3, 5, 5, '#b8ae98'); P.r(sx + 4, y + 4, 3, 3, '#584a3e'); P.p(sx + 5, y + 5, '#d8d0bc');
      } else {
        P.r(sx + 1, y + 2, 4, 3, '#4e3426'); P.p(sx + 1, y + 2, '#684836');
        P.r(sx + 7, y + 7, 4, 3, '#261610'); P.p(sx + 8, y + 3, '#563a2a');
      }
    } else if (row <= 7) { // deep crystal-strata cavern shale with embedded gems & veins
      const h = PX.hash(col, row, 29);
      P.r(sx, y, 12, 12, '#221c2a'); P.hl(sx, y, 12, '#30263a'); P.hl(sx, y + 7, 12, '#181420');
      if (h > 0.62) { // shimmering crystal vein cluster
        P.vl(sx + 4, y + 2, 6, w.gem[2]); P.vl(sx + 5, y + 1, 7, w.gem[0]); P.p(sx + 5, y + 2, w.gem[1]);
        P.vl(sx + 7, y + 4, 4, w.gem[0]); P.p(sx + 7, y + 4, w.gem[1]);
        P.p(sx + 3, y + 5, w.gem[0]);
      } else if (h < 0.22) { // buried bone fossil
        P.r(sx + 3, y + 5, 5, 1, '#d8d0bc'); P.p(sx + 2, y + 4, '#d8d0bc'); P.p(sx + 8, y + 6, '#b8b09c');
      } else {
        P.r(sx + 2, y + 2, 4, 2, '#322a3e'); P.r(sx + 7, y + 8, 3, 2, '#14101a');
      }
    } else { // deep volcanic obsidian/basalt with recessed strata & ember/geode veins
      const h = PX.hash(col, row, 43);
      P.r(sx, y, 12, 12, '#16111c'); P.hl(sx, y, 12, '#221b2a'); P.hl(sx, y + 11, 12, '#0e0a12');
      P.r(sx + 1, y + 4, 5, 2, '#100c14'); P.r(sx + 7, y + 8, 4, 2, '#261d30');
      if (h > 0.72) { P.p(sx + 4, y + 6, '#e86838'); P.p(sx + 5, y + 6, '#ffd268'); P.p(sx + 6, y + 7, '#a83824'); }
      else if (h < 0.22) { P.p(sx + 8, y + 3, w.gem[0]); P.p(sx + 7, y + 4, w.gem[2]); }
    }
  }
  function suShrSprite(fr, flat, flash) {
    return once('suShr2_' + (flat ? 'flat' : fr) + (flash ? '_f' : ''), () => tile(14, 14, (P, x) => {
      if (flat) {
        P.r(1, 10, 12, 4, '#361608'); P.r(2, 11, 10, 2, '#c84e28'); P.hl(3, 11, 8, '#f07c48');
        P.r(4, 12, 6, 1, '#f4d8a8'); P.p(3, 12, '#2a120a'); P.p(10, 12, '#2a120a');
      } else {
        const bob = (fr === 1 || fr === 3) ? 1 : 0;
        const y = 1 + bob;
        P.r(2, y, 10, 1, '#4c180e'); P.r(1, y + 1, 12, 5, '#4c180e');
        P.r(2, y + 1, 10, 5, '#c84a28'); P.r(3, y + 1, 8, 2, '#e87240'); P.r(4, y + 1, 4, 1, '#ff9c68');
        P.p(3, y + 2, '#fff4d8'); P.p(4, y + 3, '#f4d8b0'); P.p(9, y + 2, '#fff4d8'); P.p(10, y + 3, '#f4d8b0');
        // Angry slanted eyebrows & expressive face
        P.r(3, y + 6, 8, 4, '#4c180e'); P.r(4, y + 6, 6, 3, '#f4d8a8'); P.hl(4, y + 6, 6, '#fff0cc');
        P.p(4, y + 5, '#2a1008'); P.p(5, y + 6, '#2a1008'); P.p(9, y + 5, '#2a1008'); P.p(8, y + 6, '#2a1008');
        P.p(5, y + 7, '#1a0a04'); P.p(8, y + 7, '#1a0a04'); P.p(4, y + 7, '#ffffff'); P.p(9, y + 7, '#ffffff');
        const lY = fr === 0 ? y + 9 : y + 10, rY = fr === 2 ? y + 9 : y + 10;
        P.r(2, Math.min(12, lY), 4, 2, '#281008'); P.p(3, Math.min(12, lY), '#60321e');
        P.r(8, Math.min(12, rY), 4, 2, '#281008'); P.p(9, Math.min(12, rY), '#60321e');
      }
      if (flash) {
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, 14, 14);
        x.globalCompositeOperation = 'source-over';
      }
    }));
  }
  function suBrick(P, x, y, bi = 0) {
    const b = SU_WORLDS[bi % 4].brick;
    P.r(x, y, 12, 12, b[0]); P.r(x, y, 12, 1, b[1]); P.r(x, y + 6, 12, 1, b[2]);
    P.r(x, y + 5, 12, 1, b[3]); P.r(x, y + 11, 12, 1, b[3]);
    P.r(x + 5, y, 1, 5, b[3]); P.r(x + 2, y + 6, 1, 5, b[3]); P.r(x + 9, y + 6, 1, 5, b[3]);
    P.p(x + 1, y + 1, b[4]); P.p(x + 6, y + 1, b[4]); P.p(x + 4, y + 7, b[5]); P.p(x + 10, y + 8, b[3]);
  }
  function suPipe(P, x, top, h) {
    const w = SU.PW; x = Math.round(x); const y = Math.round(top);
    // Cylindrical specular-shaded emerald body
    P.r(x + 1, y + 6, w - 2, h - 6, '#0e3210'); P.r(x + 2, y + 6, w - 4, h - 6, '#2ea42c');
    P.r(x + 3, y + 6, 4, h - 6, '#6ae05e'); P.r(x + w - 5, y + 6, 2, h - 6, '#1a681c');
    P.vl(x + 4, y + 8, Math.max(1, h - 9), '#d4ffca');
    // Dark overhang shadow right beneath lip collar
    P.hl(x + 2, y + 7, w - 4, '#0c2c0e');
    // Glossy beveled collar rim
    P.r(x - 1, y, w + 2, 7, '#0e3210'); P.r(x, y + 1, w, 5, '#34b432');
    P.r(x + 2, y + 1, 4, 5, '#86f274'); P.r(x + w - 4, y + 1, 3, 5, '#18641a');
    P.hl(x + 1, y + 1, 6, '#d8ffd0'); P.hl(x, y + 5, w, '#1a681c');
    if (h >= SU.TALL) { // clinging mossy vine leaf & dewdrop on tall pipes
      P.r(x + 1, y + 12, 2, 7, '#226026'); P.p(x + 3, y + 14, '#58c848'); P.p(x + 3, y + 17, '#84e468'); P.p(x + 4, y + 18, '#b8f4ff');
    }
  }
  function suBlock(P, x, y, used, bump, tStep) {
    x = Math.round(x); y = Math.round(y - bump);
    P.r(x, y, 12, 12, '#4a2006');
    if (used) {
      P.r(x + 1, y + 1, 10, 10, '#8a5e32'); P.hl(x + 1, y + 1, 10, '#b4844e'); P.hl(x + 1, y + 10, 10, '#5a3a1c');
      for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.p(x + a, y + b, '#4a2a10');
      return;
    }
    P.r(x + 1, y + 1, 10, 10, '#f4b422');
    P.r(x + 1, y + 1, 10, 1, '#ffe696'); P.vl(x + 1, y + 1, 10, '#ffd452');
    P.r(x + 1, y + 10, 10, 1, '#b87212'); P.vl(x + 10, y + 1, 10, '#c88016');
    for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.p(x + a, y + b, '#7a3e0c');
    // Diagonal 4-frame glint sweep (keeps white '?' glyph crisp)
    const gf = Math.floor((tStep || 0) * 6) & 7;
    if (gf < 4) for (let d = 0; d < 10; d++) { const gx = 1 + d, gy = 1 + (gf * 3 - d); if (gy >= 1 && gy <= 10) P.p(x + gx, y + gy, '#ffec98'); }
    for (const [a, b] of [[5, 3], [6, 3], [7, 4], [6, 5], [5, 6], [5, 8]]) { P.p(x + a + 1, y + b + 1, '#7a3e0c'); P.p(x + a, y + b, '#ffffff'); }
  }
  function suCoinSpr() {
    return once('suCoin', () => tile(8, 8, (P) => {
      P.r(2, 0, 4, 8, '#3b2433'); P.r(1, 1, 6, 6, '#3b2433');
      P.r(2, 1, 4, 6, '#f2bf33'); P.p(3, 1, '#fff6c0'); P.p(3, 2, '#fff6c0');
      P.vl(4, 2, 4, '#fff2a8'); P.vl(5, 3, 3, '#c89620');
    }));
  }
  function suShroom(ctx, x, gy, step, flat, flash) {
    const ix = Math.round(x);
    if (flat) { ctx.drawImage(suShrSprite(0, true, flash), ix - 7, gy - 14); return; }
    const fr = Math.floor(step * 10) & 3;
    ctx.drawImage(suShrSprite(fr, false, false), ix - 7, gy - 13);
  }
  function Super() {
    let lv, m, en, bees, used, cam, v, phase, pt, stomps, chain, heldBtn, buf, coy, step, mood, moodT, hop, sp = mkSpring(), sAcc = 0, tipT = 3.5, tipOn = false;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
    const GY = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height - 46 - Math.round(cv.height * 0.23) : SU.GY;
    const groundAt = (x) => !lv.obs.some((o) => o.type === 'pit' && x - SU.MW / 2 + 1 > o.x && x + SU.MW / 2 - 1 < o.x + o.w); // he stands while any part of him is over ground
    const pipeAt = (x) => lv.obs.find((o) => o.type === 'pipe' && x + SU.MW / 2 > o.x && x - SU.MW / 2 < o.x + o.w);
    const blockAt = (x) => lv.blocks.find((b) => x + SU.MW / 2 > b.x && x - SU.MW / 2 < b.x + 12);
    function jump() { m.vy = -SU.JV; m.ground = false; coy = 0; buf = 0; snd('jump'); gSquish(sp, 0.85, 1.18); api.dust(m.x - cam, GY - m.h, '#e8dcc0', 3); }
    function phys(q, dt, hold) { const gr = hold && q.vy < 0 ? SU.GH : SU.G; q.vy = Math.min(SU.VMAX, q.vy + gr * dt); q.h -= q.vy * dt; } // q.h = feet height above the ground (up = +)
    const g = {
      snapY: SU.GY - 110, TUNE: SU,
      init(L) { stomps = 0; setup(L); },
      onLevel(L) { setup(L); },
      demo() { m.h = 26; m.vy = -40; m.ground = false; m.x = 120; cam = m.x - 52; const p0 = lv.obs.find((o) => o.type === 'pipe'); if (p0) { p0.x = 150; p0.h = SU.TALL; } en.push({ x: 196, vx: -18, alive: 1, flat: 0, step: 0 }); lv.blocks.push({ x: 104, y: SU.BLOCK }); },
      update(dt) {
        step += dt; if (moodT > 0) moodT -= dt;
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || chAct) hideTip();
        }
        gSpring(sp, 1, 1, phase === 'run' && m.kb <= 0 ? (m.ground ? 0.04 : clamp(-m.vy * 0.0003, -0.1, 0.1)) : 0, dt);
        for (const b of lv.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt);
        for (const c of hop) c.t += dt;
        { let w = 0; for (let i = 0; i < hop.length; i++) if (hop[i].t < 0.5) hop[w++] = hop[i]; hop.length = w; }
        if (phase === 'dead') { m.vy += SU.G * dt; m.h -= m.vy * dt; return; }
        if (phase === 'flag') { pt += dt; if (m.h > 0) m.h = Math.max(0, m.h - 70 * dt); else { m.x += 40 * dt; m.step += dt; } cam += (m.x - 52 - cam) * (1 - Math.exp(-3 * dt));
          if (pt > 1.5 && !api.over_) { phase = 'next'; api.levelUp(); } return; }
        if (phase !== 'run') return;
        const SSTEP = 1 / 240;
        sAcc = Math.min(0.1, sAcc + dt);
        while (sAcc >= SSTEP) {
          sAcc -= SSTEP;
          if (phase !== 'run') break;
          if (m.inv > 0) m.inv -= SSTEP;
          const x0 = m.x; if (m.kb > 0) { m.kb -= SSTEP; m.x -= 34 * SSTEP; } else { m.x += v * SSTEP; m.step += SSTEP; }
          const pp = pipeAt(m.x); if (pp && m.h < pp.h - 0.5) {
            m.x = Math.min(x0, pp.x - SU.MW / 2 - 0.5); if (m.kb <= 0) { m.kb = 0.3; m.vy = -110; m.ground = false; if (m.inv <= 0) hurt('pipe'); else snd('thunk'); } }
          const hold = heldBtn, ph0 = m.h; phys(m, SSTEP, hold);
          if (m.vy < 0) { const b = blockAt(m.x); if (b && m.h + SU.MH > b.y && m.h < b.y + 10) { m.h = Math.min(m.h, b.y - SU.MH); m.vy = 40; if (b.used) snd('thunk'); else bonk(b); } }
          let floor = groundAt(m.x) ? 0 : -999; const pq = pipeAt(m.x); if (pq) floor = Math.max(floor, pq.h); const bq = blockAt(m.x); if (bq && ph0 >= bq.y + 12 - 1) floor = Math.max(floor, bq.y + 12);
          if (m.vy >= 0 && m.h <= floor && ph0 >= floor - 0.01) { const air = !m.ground; m.h = floor; m.vy = 0; m.ground = true; coy = 0.06; chain = 0; if (air) { landFx(); if (buf > 0) jump(); } }
          else if (m.h > floor + 0.01 || floor < -900) { if (m.ground) { m.ground = false; } }
          if (!m.ground && coy > 0) coy -= SSTEP; if (buf > 0) buf -= SSTEP;
          if (m.h < -34) { pitFall(); return; }
          for (const e of en) { if (!e.alive) { e.flat -= SSTEP; continue; } if (e.x - cam > RW + 12) continue; e.step += SSTEP; const nx = e.x + e.vx * SSTEP;
            const blocked = lv.obs.some((o) => (o.type === 'pit' && nx > o.x - 4 && nx < o.x + o.w + 4) || (o.type === 'pipe' && nx + 6 > o.x && nx - 6 < o.x + o.w)); if (blocked) e.vx = -e.vx; else e.x = nx;
            if (Math.abs(e.x - m.x) < (SU.MW + SU.EW) / 2 - 1 && m.h < SU.EH && m.h + SU.MH > 0) {
              if (m.vy > 0 && ph0 >= SU.EH - 7) stomp(e); else if (m.inv <= 0) { hurt('shroom'); m.kb = 0.3; m.vy = -140; m.ground = false; } } }
          for (const b of bees) { if (b.x - cam > RW + 12) continue; b.x -= 28 * (1 - easeOf('super') * 0.7) * SSTEP; b.ph += SSTEP; b.y = SU.BEE_Y + Math.sin(b.ph * 4.5) * 3.5;
            if (b.alive && Math.abs(b.x - m.x) < (SU.MW + 9) / 2 && m.h + SU.MH > b.y - 4 && m.h < b.y + 4) { if (m.vy > 0 && ph0 >= b.y + 1) { b.alive = 0; stomp(b); } else if (m.inv <= 0) { hurt('bee'); b.alive = 0; for (let k = 0; k < 5; k++) fx.spawn('crumb', b.x - cam, GY - b.y, { c: '#ffd23a', sz: 2, vx: rnd(-40, 40) - v, vy: rnd(-40, 20), g: 200, life: 0.6 }); } } }
          if (!M.quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
            const hz = CHEEPS.mg.hazards(), sx = m.x - cam, sy = GY - m.h;
            for (let hi = hz.length - 1; hi >= 0; hi--) {
              const h = hz[hi];
              if (Math.abs(h.x - sx) < 11 && sy > h.y - 12 && sy - SU.MH < h.y + 6) {
                CHEEPS.mg.hitHazard(hi);
                if (m.vy > 0 && sy <= h.y + 2) { m.vy = -180; api.bonus(1, h.x, h.y - 10); flt(h.x, h.y - 14, 'Чмок!'); }
                else if (m.inv <= 0) { hurt('booger'); }
              }
            }
          }
          { let w = 0; for (let i = 0; i < bees.length; i++) if (bees[i].alive && bees[i].x > cam - 20) bees[w++] = bees[i]; bees.length = w; }
          cam = Math.max(cam, m.x - 52); api.prog(Math.min(1, m.x / lv.flag));
          if (m.x >= lv.flag - 4) { phase = 'flag'; pt = 0; const n = m.h >= 46 ? 1 : 0; snd('star'); if (n) api.bonus(n, lv.flag - cam, GY - m.h - 30); flt(lv.flag - cam, GY - 70, n === 1 ? 'Высоко!' : 'Флаг!'); m.x = lv.flag - 3; m.vy = 0; break; }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        const bi = (api.level - 1) % 4, w = SU_WORLDS[bi];
        ctx.drawImage(bgSuper(ch, GY, bi), 0, 0);
        if (bi !== 2) {
          mgDiffuse(ctx, 138, 44, 48, 36, bi === 1 ? '#ffc880' : '#fff6d0', 0.22, { core: 0.32 });
          drawSunRays(ctx, GY, step, w.ray, 0.12);
        }
        const clY = (!M.quiet && ch > RH) ? 68 : 40;
        ctx.globalAlpha = bi === 2 ? 0.28 : 0.92;
        for (let k = 0; k < 4; k++) { const cx = ((k * 70 + 30 - (cam * 0.11 + step * (2 + k * 0.4))) % 280 + 280) % 280 - 50; ROOMS.cloud(P, cx, clY + (k % 2) * 20 + k * 5, 0.56 + (k % 3) * 0.12); }
        ctx.globalAlpha = 1;
        // Far volcanic/snow peaks
        const mx = Math.round(-((cam * 0.15) % 240)); ctx.drawImage(farMtnsSuper(bi), mx, GY - 82); ctx.drawImage(farMtnsSuper(bi), mx + 240, GY - 82);
        // Sunlit Mayan stone arches & live animated cascading waterfalls
        const ax = Math.round(-((cam * 0.28) % 240));
        ctx.drawImage(archesSuper(bi), ax, GY - 68); ctx.drawImage(archesSuper(bi), ax + 240, GY - 68);
        for (const base of [ax, ax + 240]) {
          for (const wfx of SU_WF_X) {
            const sxw = base + wfx;
            if (sxw < -12 || sxw > RW + 12) continue;
            const sy0 = GY - 38;
            for (let k = 0; k < 5; k++) {
              const fy = sy0 + Math.floor((step * 34 + k * 8) % 36);
              P.vl(sxw - 2 + (k & 1) * 4, fy, 4, w.foam);
            }
            const sp = Math.floor(step * 12) & 1;
            P.r(sxw - 6 - sp, GY - 3, 12 + sp * 2, 3, w.foam);
          }
        }
        // Layered foreground hills
        const hx = Math.round(-((cam * 0.45) % 240)); ctx.drawImage(hillsSuper(bi), hx, GY - 64); ctx.drawImage(hillsSuper(bi), hx + 240, GY - 64);
        // Ambient drifting sun motes / fireflies / autumn leaves
        if (!M.quiet) {
          for (let k = 0; k < 7; k++) {
            const px = Math.round(((k * 31 + step * (bi === 3 ? -12 : 6) - cam * 0.2) % RW + RW) % RW);
            const py = Math.round(GY - 26 - k * 14 + Math.sin(step * 2.2 + k * 1.7) * 5);
            if (bi === 2) { P.p(px, py, (Math.floor(step * 5 + k) & 1) ? '#d8ff98' : '#7ef0ff'); }
            else if (bi === 3) { P.r(px, py, 2, 1, k & 1 ? '#e86828' : '#f4b438'); }
            else { ctx.globalAlpha = 0.55; P.p(px, py, '#fffbe0'); ctx.globalAlpha = 1; }
          }
        }
        // Ground: layered crystal-strata cavern with mossy overhangs & blooming flowers
        const x0 = Math.floor(cam / 12) * 12;
        for (let x = x0; x < cam + RW + 12; x += 12) {
          if (!groundTile(x)) continue;
          const sx = Math.round(x - cam), col = Math.floor(x / 12);
          for (let y = GY, r = 0; y < ch; y += 12, r++) suStrata(P, sx, y, r, col, bi);
          // Lush mossy grass lip + uneven overhanging tufts
          P.r(sx, GY - 1, 12, 3, w.grass[0]); P.r(sx, GY - 1, 12, 1, w.grass[1]);
          for (let k = 0; k < 3; k++) {
            P.p(sx + 2 + k * 4, GY - 2, w.grass[2]);
            if (((col + k) & 1) === 0) P.p(sx + 1 + k * 4, GY + 2, w.grass[3]);
          }
          // Blooming pixel flowers swaying gently
          const fh = PX.hash(col, 3, 53);
          if (fh > 0.62) {
            const flx = sx + 3 + ((col * 5) & 5), sway = Math.sin(step * 3 + col) > 0.35 ? 1 : 0;
            P.vl(flx, GY - 4, 3, w.grass[0]);
            P.p(flx + sway, GY - 5, w.flower[col % w.flower.length]);
            P.p(flx + sway, GY - 4, '#ffe048');
          }
          if (!groundTile(x - 12)) { P.r(sx, GY - 1, 1, ch - GY + 1, '#3a1a08'); P.p(sx + 1, GY + 4, w.grass[0]); }
          if (!groundTile(x + 12)) { P.r(sx + 11, GY - 1, 1, ch - GY + 1, '#3a1a08'); P.p(sx + 10, GY + 4, w.grass[0]); }
          // Animated crystal vein twinkle inside the tall-screen underground cavern
          if (!M.quiet && ch > RH) {
            for (let y = GY + 60, r = 5; y < ch - 18 && r < 9; y += 12, r++) {
              const gh = PX.hash(col, r, 29);
              if (gh > 0.66 && Math.sin(step * 3.8 + col * 1.9 + r) > 0.82) {
                P.p(sx + 5, y + 2, '#ffffff');
              }
            }
          }
        }
        // Subtle wind speed lines when running fast / at speed
        if (!M.quiet && phase === 'run' && m.kb <= 0 && (v >= 92 || !m.ground)) {
          ctx.globalAlpha = 0.22;
          for (let k = 0; k < 3; k++) {
            const lx = Math.round(((RW - (step * 180 + k * 67) % (RW + 40))));
            const ly = Math.round(GY - 22 - k * 24 + (k & 1) * 8);
            P.hl(lx, ly, 10 + (k & 1) * 6, '#ffffff');
          }
          ctx.globalAlpha = 1;
        }
        // the flag and the little castle
        const fx0 = Math.round(lv.flag - cam); if (fx0 > -40 && fx0 < RW + 40) {
          P.r(fx0, GY - 92, 1, 92, '#e8e8ec'); P.r(fx0 + 1, GY - 92, 1, 92, '#a8a8b4'); P.ell(fx0 + 0.5, GY - 94, 2.2, 2.2, '#3fdc7a'); P.r(fx0 - 4, GY - 3, 10, 3, '#5a5a66');
          const fy = Math.round(GY - 88 + (phase === 'flag' || phase === 'next' ? Math.min(70, pt * 70) : 0)); P.r(fx0 - 15, fy, 15, 10, '#ffd23a'); P.r(fx0 - 15, fy, 15, 1, '#fff08a'); P.r(fx0 - 15, fy + 9, 15, 1, '#c89a12'); P.ell(fx0 - 8, fy + 5, 3.5, 2, '#a86a28'); P.p(fx0 - 9, fy + 4, '#f4d8a8');
          const cx = fx0 + 36; for (let y = GY - 36; y < GY; y += 12) for (let x = cx; x < cx + 36; x += 12) suBrick(P, x, y, bi); for (let k = 0; k < 3; k++) suBrick(P, cx + k * 12 + 2, GY - 44, bi); P.r(cx + 14, GY - 18, 8, 18, '#1a0a04'); P.r(cx + 15, GY - 20, 6, 2, '#1a0a04'); }
        for (const o of lv.obs) if (o.type === 'pipe') { const sx = o.x - cam; if (sx > -24 && sx < RW + 4) suPipe(P, sx, GY - o.h, o.h + 2); }
        for (const b of lv.blocks) { const sx = b.x - cam; if (sx > -14 && sx < RW + 2) { if (!b.used) drawGlow(ctx, sx + 6, GY - b.y - 6, 11, '#ffd84a', 0.28 + 0.12 * Math.sin(step * 4.5 + b.x)); suBlock(P, sx, GY - b.y - 12, b.used, b.bump > 0 ? Math.sin(Math.PI * (1 - b.bump / 0.15)) * 4 : 0, step + b.x * 0.01); } }
        for (const e of en) { const sx = e.x - cam; if (sx < -14 || sx > RW + 14) continue; if (e.alive) suShroom(ctx, sx, GY, e.step, false, false); else if (e.flat > 0) suShroom(ctx, sx, GY, 0, true, e.flat > 0.39); }
        const bee = ARTG.bee(); for (const b of bees) {
          const sx = Math.round(b.x - cam);
          if (sx >= RW && sx <= RW + 56) {
            const wy0 = clamp(Math.round(GY - b.y - 5), 58, GY - 24), bl = (Math.floor(step * 14) & 1);
            P.r(RW - 13, wy0, 11, 11, '#3b2433'); P.r(RW - 12, wy0 + 1, 9, 9, bl ? '#e8453c' : '#ffd23a');
            pxText(P, '!', RW - 9, wy0 + 3, bl ? '#ffffff' : '#3b2433');
            P.p(RW - 4, wy0 + 5, bl ? '#ffffff' : '#3b2433');
          }
          if (sx > -14 && sx < RW + 14) {
            const by = Math.round(GY - b.y - 7);
            const bf = Math.floor(step * 28 + b.x) & 3;
            const wy = bf === 0 ? by : bf === 2 ? by + 2 : by + 1;
            // Wing-blur telegraph trails behind the buzzing bee
            ctx.globalAlpha = 0.4; P.hl(sx + 5, wy, 4, '#d8f4ff'); P.hl(sx + 4, wy + 2, 3, '#ffffff'); ctx.globalAlpha = 1;
            ctx.drawImage(bee, sx - 8, by);
            P.r(sx - 1, wy, 5, 2, '#7ca8c4'); P.r(sx, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff');
          }
        }
        // Абибян: run cycle / jump / fall; alpha/flash blink while hurt (never vanishes!)
        const air = !m.ground && phase !== 'next', f6 = Math.floor(m.step * 15) % 6;
        if (!M.quiet && !air && phase === 'run' && (f6 === 1 || f6 === 4)) {
          P.p(Math.round(m.x - cam - 5), GY, '#e8dcc0');
        }
        const invBlink = m.inv > 0 && phase === 'run' && (Math.floor(step * 14) & 1);
        const p = mp(SU.MS, { pose: phase === 'dead' ? 'idle' : air ? (m.vy < 0 ? 'up' : 'fall') : 'idle', legs: air ? (m.vy < 0 ? 'tuck' : 'spread') : 'rn' + f6, wdir: 1, hatDx: air ? 0 : -1, hy: !air && (f6 === 1 || f6 === 4) ? 1 : 0, tailMood: 'alert' }, 1); p.eyes = { mode: 'open', look: [1, 0] };
        if (!air && phase === 'run') p.bob = [0, 0.5, 1, 0.5][f6 & 3];
        if (phase === 'dead') { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        else if (moodT > 0 && mood === 'hurt') { p.eyes = { mode: 'wide', look: [1, 0] }; p.mouth = 'o'; p.open = 0.67; }
        else if ((moodT > 0 && mood === 'yay') || phase === 'flag' || phase === 'next') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        else if (air) { p.mouth = 'o'; p.open = 0.34; }
        if (phase === 'flag' && m.h > 0) { p.pose = 'up'; p.armL = [-6, -60]; p.armR = [6, -64]; }
        const flSh = groundTile(m.x) ? 0 : null;
        if (flSh !== null && phase === 'run') { const shK = clamp(1 - m.h / 75, 0.25, 1); P.shadow(m.x - cam, GY + 1, Math.round(9 * sp.sx * shK), 2, 0.24 * shK); }
        const runTilt = (!air && phase === 'run') ? 0.06 : (air ? (m.vy < 0 ? -0.05 : 0.07) : 0);
        if (m.inv > 0 && phase === 'run') { ctx.save(); ctx.globalAlpha = invBlink ? 0.45 : 0.88; }
        drawM(ctx, p, m.x - cam, GY - m.h, { sx: sp.sx, sy: sp.sy, rot: sp.rot + runTilt, flash: invBlink ? 0.55 : 0 });
        if (m.inv > 0 && phase === 'run') ctx.restore();
        // the coins popping out of the blocks
        for (const c of hop) { const k = c.t / 0.5; if (k > 1) continue; const img = suCoinSpr(); const cx0 = Math.round(c.x - cam + 6), cy0 = Math.round(GY - c.y - 14 - Math.sin(Math.PI * k) * 22); drawGlow(ctx, cx0, cy0 + 4, 8, '#ffd23a', 0.45 * (1 - k)); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.drawImage(img, cx0 - 4, cy0); ctx.globalAlpha = 1; }
        // Sleek translucent «ПРЫЖОК ▲» touch zone cue inside lower underground cavern on tall screens
        if (!M.quiet && ch > RH && phase === 'run') {
          const bw = 68, bh = 20, bx = Math.round((RW - bw) / 2), by = Math.round(Math.min(ch - 36, GY + (ch - GY) * 0.52) - bh / 2) + (heldBtn ? 1 : 0);
          const pulse = heldBtn ? 0.5 : 0.24 + 0.08 * Math.sin(step * 3.2);
          ctx.globalAlpha = pulse;
          P.r(bx, by, bw, bh, '#0e1020');
          ctx.globalAlpha = heldBtn ? 0.92 : 0.55;
          P.hl(bx + 1, by, bw - 2, heldBtn ? '#ffe066' : '#c8e4ff');
          P.hl(bx + 1, by + bh - 1, bw - 2, '#3a4a6c');
          P.vl(bx, by + 1, bh - 2, heldBtn ? '#ffe066' : '#7a96c0');
          P.vl(bx + bw - 1, by + 1, bh - 2, heldBtn ? '#ffe066' : '#7a96c0');
          const tc = heldBtn ? '#ffe066' : '#eef6ff';
          pxText(P, 'ПРЫЖОК', bx + 28, by + 7, tc, 'center', { shadow: '#0c0e18' });
          const tx = bx + 53, ty = by + 7;
          P.p(tx + 2, ty, tc); P.r(tx + 1, ty + 1, 3, 1, tc); P.r(tx, ty + 2, 5, 2, tc);
          ctx.globalAlpha = 1;
        }
      },
      down() { if (phase !== 'run') return; hideTip(); heldBtn = true; if (m.ground || coy > 0) jump(); else buf = 0.12; },
      up() { heldBtn = false; if (phase !== 'run') return; if (m.vy < -SU.CUT) m.vy = -SU.CUT; },
      key(k, d) { if (k === 'Space' || k === 'ArrowUp' || k === 'Enter' || k === 'KeyW') { if (d) g.down(); else g.up(); } },
      // test hooks
      get gy() { return GY; },
      st: () => { const ah = ahead(); return { x: m.x, y: m.h, gy: GY, vy: m.vy, ground: m.ground, phase, v, len: lv.flag, cam, inv: m.inv, stomps, used: lv.blocks.filter((b) => b.used).length, ahead: ah, hearts: api.hearts }; },
      cheepsAnchor() { return { x: 168, y: GY - 6 }; },
      cheepsApply() { return { pawTarget: { x: 168, y: GY - 6 }, hudShake: 0.65 }; },
      lab(tau) { const q = { h: 0, vy: -SU.JV }, dt = 1 / 240; let t = 0, apex = 0, above = { short: 0, tall: 0 };
        while (t < 3) { const hold = t < tau; phys(q, dt, hold); if (!hold && q.vy < -SU.CUT && t - dt < tau) q.vy = -SU.CUT; t += dt; apex = Math.max(apex, q.h); if (q.h >= SU.SHORT) above.short += dt; if (q.h >= SU.TALL) above.tall += dt; if (q.h <= 0 && q.vy > 0) break; }
        const need = (SU.PW + SU.MW) / suV(1); return { apex, air: t, dist: t * suV(1), clear: { short: above.short >= need, tall: above.tall >= need } }; },
      gen: (L, seed) => suGen(L, seed),
      place(kind, dx, w) { const x = m.x + SU.MW / 2 + dx; lv.obs = lv.obs.filter((o) => o.x > x + 160 || o.x + o.w < m.x - 40); en = en.filter((e) => e.x > x + 160 || e.x < m.x - 40); bees = [];
        if (kind === 'enemy') en.push({ x: x + SU.EW / 2, vx: -18, alive: 1, flat: 0, step: 0 }); else if (kind === 'block') lv.blocks.push({ x: x - 6, y: SU.BLOCK }); else if (kind === 'pit') lv.obs.push({ type: 'pit', x, w: w || 36 }); else if (kind === 'pipe') lv.obs.push({ type: 'pipe', x, w: SU.PW, h: w || SU.TALL }); },
    };
    function groundTile(x) { return !lv.obs.some((o) => o.type === 'pit' && x >= o.x - 0.5 && x + 12 <= o.x + o.w + 0.5); }
    function ahead() { // the next thing in his way (for the bots / tests): pipe / pit / live mushroom / bee, dx = from his front edge to its left edge
      const front = m.x + SU.MW / 2, back = m.x - SU.MW / 2, c = [];
      for (const o of lv.obs) if (o.type === 'pipe' || o.type === 'pit') if (o.x + o.w > back) c.push({ type: o.type, dx: o.x - front, w: o.w, h: o.h || 0 });
      for (const e of en) if (e.alive && e.x + SU.EW / 2 > back) c.push({ type: 'enemy', dx: e.x - SU.EW / 2 - front, w: SU.EW, h: SU.EH });
      for (const b of bees) if (b.x + 5 > back) c.push({ type: 'bee', dx: b.x - 5 - front, w: 10, h: b.y });
      c.sort((a, b) => a.dx - b.dx); return c[0] || null; }
    function setup(L) {
      const e = easeOf('super');
      lv = suGen(L, (api.seed() + L * 31) >>> 0); v = lv.v * (1 - e * 0.65); en = []; bees = []; hop = []; used = 0; chain = 0; heldBtn = false; buf = 0; coy = 0; step = 0; sAcc = 0; mood = null; moodT = 0;
      for (const o of lv.obs) { if (o.type === 'enemy') en.push({ x: o.x + SU.EW / 2, vx: -18 * (1 - e * 0.7), alive: 1, flat: 0, step: 0 }); if (o.type === 'bee') bees.push({ x: o.x + 5, y: SU.BEE_Y, ph: o.x, alive: 1 }); }
      lv.obs = lv.obs.filter((o) => o.type === 'pipe' || o.type === 'pit'); for (const b of lv.blocks) { b.used = false; b.bump = 0; }
      m = { x: 30, h: 0, vy: 0, ground: true, kb: 0, inv: 0, step: 0 }; sp = mkSpring(); cam = 0; phase = 'run'; pt = 0; api.prog(0);
      if (L === api.st0) { tipT = 3.5; tipOn = true; tip('Тапай — прыжок, держи — выше!'); }
    }
    function landFx() { gSquish(sp, 1.22, 0.80); api.dust(m.x - cam, GY - m.h, '#e8e0c8', 5); for (let k = 0; k < 4; k++) fx.spawn('crumb', m.x - cam + rnd(-6, 6), GY - m.h, { c: k & 1 ? '#fff4d8' : '#d8c8a8', sz: 2, vx: rnd(-34, 34) - v * 0.4, vy: rnd(-32, -10), g: 200, life: 0.38 }); }
    function bonk(b) { b.used = true; b.bump = 0.15; used++; snd('pop'); gSquish(sp, 1.14, 0.88); const bx = b.x - cam + 6, by = GY - b.y - 12; api.stars(bx, by, '#ffd23a', 5); api.ring(bx, by + 6, 3, 15, '#ffe066', 0.28); for (let k = 0; k < 6; k++) fx.spawn('spark', bx + rnd(-4, 4), by, { c: k & 1 ? '#fff8c8' : '#ffd23a', vx: rnd(-46, 46), vy: rnd(-75, -35), g: 220, life: 0.36 }); if (used === 1 || used === 3) { hop.push({ x: b.x, y: b.y + 12, t: 0 }); api.bonus(1, bx, GY - b.y - 34); } else flt(bx, GY - b.y - 24, 'Пусто!'); }
    function stomp(e) { e.alive = 0; e.flat = 0.45; stomps++; chain++; mood = 'yay'; moodT = 0.5; snd(chain >= 2 ? 'spLoot' : 'squeak', chain + 2); m.vy = -(heldBtn ? 230 : 190); m.ground = false; gSquish(sp, 0.80, 1.26); api.hitStop(0.035); api.shake(3.4); api.kick(0, 2.5);
      const sx = e.x - cam, sy = GY - (e.y !== undefined ? e.y : 6);
      api.ring(sx, sy, 3, 19, '#ffd23a', 0.32, 0.5);
      api.stars(sx, sy, chain >= 2 ? '#ffe066' : '#ffd23a', chain >= 2 ? 6 : 4);
      api.popnum(sx, sy - 10, chain >= 2 ? '×' + chain + '!' : '+1', chain >= 2 ? '#ffe066' : '#fff8e0', 0.55);
      if (chain >= 2) flt(sx, sy - 26, '×' + chain + '!');
      hop.push({ x: e.x - 6, y: (e.y !== undefined ? e.y : 6), t: 0 });
      api.coin(1, sx, sy - 20);
      for (let k = 0; k < 6; k++) fx.spawn('spark', sx + rnd(-6, 6), sy + rnd(-4, 4), { life: 0.35, vx: rnd(-40, 40) - v * 0.5 }); if (chain >= 3) api.bonus(1, sx, sy - 32); }
    function hurt(why) { mood = 'hurt'; moodT = 0.6; m.inv = 0.85; gSquish(sp, 1.26, 0.76, -0.14); if (api.hurt()) die(); }
    function pitFall() { const o = lv.obs.find((q) => q.type === 'pit' && m.x > q.x - SU.MW && m.x < q.x + q.w + SU.MW); mood = 'hurt'; moodT = 0.6;
      if (api.hurt()) { die(); return; } m.inv = 1.5; m.x = o ? o.x + o.w + SU.MW : m.x + 30; m.h = 64; m.vy = 0; m.ground = false; m.kb = 0; snd('whoosh'); }
    function die() { phase = 'dead'; m.vy = -260; snd('fail'); }
    return g;
  }

  return Super;
});
