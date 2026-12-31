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
      mush: ['#38f0c8', '#c8fff0', '#188878'],
      bfly: ['#ff6888', '#ffe458', '#68d4ff'],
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
      mush: ['#ffbe48', '#fff2be', '#a85c18'],
      bfly: ['#ff9c40', '#ffe878', '#ff6488'],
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
      mush: ['#88e8ff', '#e8ffff', '#3878a8'],
      bfly: ['#7ef0ff', '#c88aff', '#d8ff98'],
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
      mush: ['#ffb444', '#fff0c0', '#8c5218'],
      bfly: ['#ffa038', '#ffe868', '#ff6448'],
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
        // Waterfall base column with shaded edges & carved stone basin lip
        P.r(cx - 6, 30, 12, 38, '#1a2438');
        P.r(cx - 5, 30, 10, 38, w.water);
        P.vl(cx - 3, 30, 38, w.foam);
        P.vl(cx + 1, 30, 38, '#7ad8ff');
        P.r(cx - 6, 30, 12, 2, w.archSh); P.hl(cx - 5, 30, 10, w.foam);
        // Mossy overgrowth & hanging vine tendrils on top & shoulders
        for (let mx = ax; mx < ax + 52; mx += 4) {
          P.r(mx, 21, 3, 2, w.grass[0]); P.p(mx, 21, w.grass[1]);
          if (((mx / 4) & 1) === 0) {
            P.p(mx + 1, 23, w.grass[0]);
            if (mx === ax + 4 || mx === ax + 44) { P.vl(mx + 1, 23, 8, w.grass[3]); P.p(mx + 2, 27, w.grass[0]); P.p(mx, 30, w.grass[2]); }
          }
        }
        // Subtle weathered stone cracks on pillars
        P.p(ax + 5, 38, w.archSh); P.p(ax + 6, 39, w.archSh); P.p(ax + 6, 40, w.archSh);
        P.p(ax + 43, 50, w.archSh); P.p(ax + 42, 51, w.archSh);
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
  // Organic non-repeating 240px subterranean strata texture (eliminates rigid 12x12 tile grid)
  const CAV_W = 240;
  function suCavernTex(cavH, bi = 0) {
    const b = ((bi % 4) + 4) % 4, w = SU_WORLDS[b];
    return once('suCav_' + cavH + '_' + b, () => tile(CAV_W, cavH, (P) => {
      // Base per-column wavy geological strata (sienna earth -> ochre bedrock -> violet shale -> obsidian)
      for (let x = 0; x < CAV_W; x++) {
        const w1 = Math.sin(x * 0.052 + b) * 3.5 + Math.cos(x * 0.13 + b * 2) * 1.8;
        const w2 = Math.sin(x * 0.044 + 1.4) * 5.0 + Math.cos(x * 0.11 + b) * 2.2;
        const w3 = Math.sin(x * 0.036 + 2.8) * 6.0 + Math.sin(x * 0.095) * 2.6;
        const yEarth = Math.round(30 + w1);
        const yBed = Math.round(54 + w2);
        const yShale = Math.round(86 + w3);
        const yDeep = Math.round(118 + w1 * 1.4);
        P.vl(x, 12, Math.max(0, yEarth - 12), '#643820');
        P.vl(x, yEarth, Math.max(0, yBed - yEarth), '#3e261b');
        P.vl(x, yBed, Math.max(0, yShale - yBed), '#231c2b');
        if (cavH > yShale) P.vl(x, yShale, Math.max(0, Math.min(cavH, yDeep) - yShale), '#171220');
        if (cavH > yDeep) P.vl(x, yDeep, cavH - yDeep, '#100c18');
        // Crisp saint11 hue-shifted geological ledge rim lines (warm top, cool underside)
        if (yEarth > 13 && yEarth < cavH) { P.p(x, yEarth - 1, '#4c2614'); P.p(x, yEarth, '#784a30'); }
        if (yBed > 15 && yBed < cavH) { P.p(x, yBed - 1, '#261610'); P.p(x, yBed, '#3c3048'); }
        if (yShale > 15 && yShale < cavH) { P.p(x, yShale - 1, '#16111e'); P.p(x, yShale, '#2b223a'); }
        if (yDeep > 15 && yDeep < cavH) { P.p(x, yDeep - 1, '#0c0812'); P.p(x, yDeep, '#221a2e'); }
      }
      // Brick cap row (y = 0..11) for razor-sharp floor readability
      for (let x = 0; x < CAV_W; x += 12) {
        suBrick(P, x, 0, b);
        const g0 = w.grass[0]; P.p(x + 2, 0, g0); P.p(x + 8, 0, g0);
      }
      // Seamless upper dirt pebbles, highlights & gnarled hanging roots
      for (let k = 0; k < 28; k++) {
        const rx = Math.floor(PX.hash(k, 1, 11) * (CAV_W - 6)) + 2;
        const ry = 13 + Math.floor(PX.hash(k, 2, 11) * 14);
        if (ry >= cavH - 2) continue;
        if (k % 3 === 0) {
          P.r(rx, ry, 3, 2, '#8b6246'); P.p(rx, ry, '#b48a68'); P.p(rx + 2, ry + 1, '#4a2814');
        } else {
          P.r(rx, ry, 2, 2, '#4a2814'); P.p(rx, ry, '#7c4c2e');
        }
      }
      for (let k = 0; k < 14; k++) {
        const rx = Math.floor(PX.hash(k, 3, 19) * (CAV_W - 8)) + 3;
        const len = 5 + Math.floor(PX.hash(k, 4, 19) * 12);
        let cx = rx;
        for (let dy = 0; dy < len && 12 + dy < cavH; dy++) {
          if (dy % 4 === 2) cx += (k & 1) ? 1 : -1;
          P.p(cx, 12 + dy, '#361c0e');
          if (dy < len - 3 && (dy & 1) === 0) P.p(cx + 1, 12 + dy, '#5c3620');
        }
      }
      // Asymmetrical buried relics, ammonite fossils, gold seams & warp pipe shards
      if (cavH > 46) {
        const pipeX = 28;
        P.r(pipeX, 34, 14, 7, '#143818'); P.r(pipeX + 1, 35, 12, 5, '#205a28');
        P.hl(pipeX + 1, 35, 12, '#62a452'); P.hl(pipeX + 2, 36, 5, '#a8e88c');
        const relicX = 148;
        P.r(relicX, 36, 12, 11, '#423628'); P.r(relicX + 1, 37, 10, 9, '#62523e');
        P.hl(relicX + 1, 37, 10, '#968468');
        P.p(relicX + 3, 40, '#201810'); P.p(relicX + 8, 40, '#201810'); P.hl(relicX + 4, 43, 4, '#201810');
        for (const [fx0, fy0] of [[84, 38], [202, 42], [116, 60]]) {
          if (fy0 + 6 >= cavH) continue;
          P.r(fx0, fy0, 6, 5, '#b8ae98'); P.r(fx0 + 1, fy0 + 1, 4, 3, '#584a3e');
          P.p(fx0 + 2, fy0 + 2, '#dfd8c4'); P.p(fx0 + 4, fy0, '#dfd8c4');
        }
        for (let k = 0; k < 10; k++) {
          const gx = 10 + Math.floor(PX.hash(k, 5, 37) * (CAV_W - 20));
          const gy = 30 + Math.floor(PX.hash(k, 6, 37) * Math.min(34, cavH - 36));
          P.r(gx, gy, 3, 2, '#c89220'); P.p(gx, gy, '#fff4a8'); P.p(gx + 3, gy + 1, '#f2c83a');
        }
      }
      // Tall-screen organic cavern pockets: hanging stalactites, glowing crystal geodes, luminous mushrooms & recessed waterfall alcoves
      const cavities = [[46, 74, 24, 14], [126, 84, 28, 16], [198, 70, 22, 13], [82, 114, 26, 14], [176, 116, 22, 13]];
      for (let i = 0; i < cavities.length; i++) {
        const [cx, cy, rx, ry] = cavities[i];
        if (cy - ry >= cavH - 4) continue;
        // Carved jagged dark cavity pocket
        P.ell(cx, cy, rx, ry, '#0d0914');
        P.ell(cx, cy + 1, rx - 2, ry - 2, '#07050c');
        // Rim highlight on lower rocky lip & shadow overhang above
        for (let dx = -rx + 3; dx <= rx - 3; dx++) {
          const rimY = Math.round(cy + ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2)));
          if (rimY < cavH - 1) { P.p(cx + dx, rimY, '#3a304c'); P.p(cx + dx, rimY + 1, '#261e34'); }
        }
        // Hanging stalactites from pocket ceiling
        for (let s = -2; s <= 2; s++) {
          const sx = cx + s * 6 + ((i * 3 + s) & 1);
          const topY = cy - Math.round(ry * Math.sqrt(Math.max(0, 1 - ((sx - cx) / rx) ** 2))) + 1;
          const sl = 4 + ((i + Math.abs(s) * 2) % 5);
          if (topY + sl >= cavH) continue;
          P.vl(sx, topY, sl, '#2e263e'); P.vl(sx - 1, topY, Math.max(1, sl - 2), '#463a5c');
          if (sl > 5) P.p(sx, topY + sl, '#6e5e88');
        }
        // Glowing crystal geode clusters inside pockets 0, 2, 3
        if (i === 0 || i === 2 || i === 3) {
          const gx = cx - 4 + (i & 1) * 8, gy = cy + Math.floor(ry * 0.45);
          if (gy < cavH - 4) {
            P.vl(gx, gy - 7, 7, w.gem[0]); P.vl(gx + 1, gy - 6, 6, w.gem[2]); P.p(gx, gy - 7, w.gem[1]);
            P.vl(gx - 3, gy - 4, 4, w.gem[0]); P.p(gx - 3, gy - 4, w.gem[1]);
            P.vl(gx + 3, gy - 5, 5, w.gem[0]); P.p(gx + 4, gy - 3, w.gem[2]); P.p(gx + 3, gy - 5, w.gem[1]);
            P.p(gx - 1, gy - 2, w.gem[1]);
          }
        }
        // Luminous underground mushroom cluster inside pockets 1, 4
        if (i === 1 || i === 4) {
          const mx = cx - 5, my = cy + Math.floor(ry * 0.52);
          if (my < cavH - 3) {
            for (const [ox, hh, cw] of [[0, 5, 5], [7, 4, 4], [-5, 3, 3]]) {
              P.vl(mx + ox, my - hh, hh, '#d8d0c4');
              P.r(mx + ox - Math.floor(cw / 2), my - hh - 1, cw, 2, w.mush[0]);
              P.hl(mx + ox - Math.floor(cw / 2) + 1, my - hh - 2, Math.max(1, cw - 2), w.mush[1]);
              P.p(mx + ox + 1, my - hh, w.mush[2]);
            }
          }
        }
      }
      // Subtle recessed subterranean waterfall alcove channel at x=106 (animated foam drawn in render)
      if (cavH > 58) {
        P.r(101, 44, 10, cavH - 44, '#0c1624');
        P.r(103, 44, 6, cavH - 44, '#1b4868');
        P.vl(104, 44, cavH - 44, '#2c789e');
        P.r(100, 42, 12, 3, '#3c3048');
      }
      // Subtle rocky texture speckles so no large flat slabs remain
      for (let k = 0; k < 54; k++) {
        const sx = Math.floor(PX.hash(k, 8, 91) * (CAV_W - 4)) + 2;
        const sy = 50 + Math.floor(PX.hash(k, 9, 91) * Math.max(1, cavH - 54));
        if (sy < cavH - 2) P.p(sx, sy, (k & 1) ? '#2f2640' : '#0e0a16');
      }
    }));
  }
  // 4-frame Goomba squish pancake + lively walking cycle
  function suShrSprite(fr, flat, flash) {
    return once('suShr3_' + (flat >= 0 ? 'f' + flat : fr) + (flash ? '_w' : ''), () => tile(14, 14, (P, x) => {
      if (flat >= 0) {
        if (flat === 0) { // wide impact pancake
          P.r(0, 10, 14, 4, '#361608'); P.r(1, 11, 12, 2, '#e06030'); P.hl(2, 11, 10, '#ffaa68');
          P.r(4, 12, 6, 1, '#fff0cc'); P.p(3, 12, '#1a0a04'); P.p(10, 12, '#1a0a04');
        } else if (flat === 1) { // bouncy recoil wobble
          P.r(2, 9, 10, 5, '#361608'); P.r(3, 10, 8, 3, '#c84e28'); P.hl(4, 10, 6, '#f07c48');
          P.r(4, 12, 6, 1, '#f4d8a8'); P.p(4, 11, '#2a120a'); P.p(9, 11, '#2a120a');
        } else if (flat === 2) { // flat settled pancake with X-eyes
          P.r(1, 11, 12, 3, '#361608'); P.r(2, 12, 10, 1, '#b84624'); P.hl(3, 11, 8, '#e87444');
          P.p(4, 12, '#f4d8a8'); P.p(9, 12, '#f4d8a8');
        } else { // shrinking puff fade
          P.r(3, 11, 8, 2, '#c8b8a8'); P.p(5, 10, '#e8e0d8'); P.p(8, 10, '#fff8f0');
        }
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
    const b = SU_WORLDS[((bi % 4) + 4) % 4].brick;
    P.r(x, y, 12, 12, b[0]); P.r(x, y, 12, 1, b[1]); P.r(x, y + 6, 12, 1, b[2]);
    P.r(x, y + 5, 12, 1, b[3]); P.r(x, y + 11, 12, 1, b[3]);
    P.r(x + 5, y, 1, 5, b[3]); P.r(x + 2, y + 6, 1, 5, b[3]); P.r(x + 9, y + 6, 1, 5, b[3]);
    P.p(x + 1, y + 1, b[4]); P.p(x + 6, y + 1, b[4]); P.p(x + 4, y + 7, b[5]); P.p(x + 10, y + 8, b[3]);
  }
  function suPipe(P, x, top, h, tStep = 0, seed = 0) {
    const w = SU.PW; x = Math.round(x); const y = Math.round(top);
    // Cylindrical multi-band specular emerald body
    P.r(x + 1, y + 6, w - 2, h - 6, '#0d2e10'); P.r(x + 2, y + 6, w - 4, h - 6, '#26942a');
    P.r(x + 3, y + 6, 5, h - 6, '#58d450'); P.r(x + 3, y + 6, 2, h - 6, '#96f884');
    P.r(x + w - 5, y + 6, 2, h - 6, '#18601c'); P.vl(x + w - 3, y + 6, h - 6, '#104416');
    P.vl(x + 4, y + 8, Math.max(1, h - 9), '#ecffe4');
    // Dark overhang shadow right beneath lip collar
    P.hl(x + 2, y + 7, w - 4, '#0a260c'); P.hl(x + 2, y + 8, w - 4, '#144418');
    // Glossy beveled collar rim with sunlit edge
    P.r(x - 1, y, w + 2, 7, '#0d2e10'); P.r(x, y + 1, w, 5, '#30b030');
    P.r(x + 2, y + 1, 5, 5, '#7cf06a'); P.r(x + w - 4, y + 1, 3, 5, '#18641a');
    P.hl(x + 1, y + 1, 7, '#e8ffe0'); P.hl(x, y + 5, w, '#18641a');
    P.p(x, y + 1, '#98f888'); P.p(x + w - 1, y + 1, '#18601c');
    // Animated swaying mossy vine & glistening dewdrop
    const segs = h >= SU.TALL ? 5 : 2;
    const vx0 = h >= SU.TALL ? x + 2 : x + w - 4;
    for (let s = 0; s < segs; s++) {
      const sway = Math.round(Math.sin(tStep * 3.1 + seed * 0.13 + s * 0.65) * (s > 1 ? 1 : 0.4));
      const vy = y + 8 + s * 3;
      if (vy > y + h - 2) break;
      P.r(vx0 + sway, vy, 2, 3, '#1d5822');
      if ((s & 1) === 0) { P.p(vx0 + sway + 2, vy + 1, '#58c848'); P.p(vx0 + sway + 1, vy, '#8ef078'); }
      else P.p(vx0 + sway - 1, vy + 1, '#4ab63c');
      if (s === segs - 1) P.p(vx0 + sway + 1, vy + 3, '#b8f4ff'); // glistening dewdrop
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
    const pulse = Math.floor((tStep || 0) * 5) & 3;
    const bodyCol = pulse === 0 ? '#ffc832' : pulse === 1 ? '#f4b422' : pulse === 2 ? '#e6a018' : '#f4b422';
    const topHi = pulse === 0 ? '#fff6b8' : '#ffe696';
    P.r(x + 1, y + 1, 10, 10, bodyCol);
    P.r(x + 1, y + 1, 10, 1, topHi); P.vl(x + 1, y + 1, 10, '#ffd858');
    P.r(x + 1, y + 10, 10, 1, '#b87212'); P.vl(x + 10, y + 1, 10, '#c88016');
    for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.p(x + a, y + b, '#7a3e0c');
    // Diagonal 4-frame glint sweep
    const gf = Math.floor((tStep || 0) * 7) & 7;
    if (gf < 4) for (let d = 0; d < 10; d++) { const gx = 1 + d, gy = 1 + (gf * 3 - d); if (gy >= 1 && gy <= 10) P.p(x + gx, y + gy, '#fff4b0'); }
    const qy = pulse === 0 ? -1 : 0;
    for (const [a, b] of [[5, 3], [6, 3], [7, 4], [6, 5], [5, 6], [5, 8]]) {
      const py = Math.max(2, Math.min(9, b + (b < 7 ? qy : 0)));
      P.p(x + a + 1, y + py + 1, '#7a3e0c');
      P.p(x + a, y + py, '#ffffff');
    }
  }
  function suCoinSpr(fr = 0) {
    const f = ((fr | 0) % 4 + 4) % 4;
    return once('suCoin4_' + f, () => tile(8, 8, (P) => {
      if (f === 0) { // full front face
        P.r(2, 0, 4, 8, '#3b2433'); P.r(1, 1, 6, 6, '#3b2433');
        P.r(2, 1, 4, 6, '#f2bf33'); P.p(3, 1, '#fff6c0'); P.p(3, 2, '#fff6c0');
        P.vl(4, 2, 4, '#fff2a8'); P.vl(5, 3, 3, '#c89620');
      } else if (f === 1 || f === 3) { // 3/4 spin angle
        P.r(2, 0, 4, 8, '#3b2433'); P.r(2, 1, 4, 6, '#e8a820');
        P.vl(f === 1 ? 3 : 4, 1, 6, '#fff2a8'); P.p(3, 2, '#ffffff');
      } else { // thin bright edge glint
        P.r(3, 0, 2, 8, '#3b2433'); P.vl(3, 1, 6, '#fff6c0'); P.p(4, 3, '#ffd23a');
      }
    }));
  }
  function suShroom(ctx, x, gy, step, flatT, flash) {
    const ix = Math.round(x);
    if (flatT > 0) {
      const k = 1 - Math.min(1, flatT / 0.45);
      const ff = k < 0.22 ? 0 : k < 0.45 ? 1 : k < 0.78 ? 2 : 3;
      ctx.drawImage(suShrSprite(0, ff, flash), ix - 7, gy - 14);
      return;
    }
    const fr = Math.floor(step * 10) & 3;
    ctx.drawImage(suShrSprite(fr, -1, false), ix - 7, gy - 13);
  }
  function Super() {
    let lv, m, en, bees, used, cam, v, phase, pt, stomps, chain, heldBtn, buf, coy, step, mood, moodT, hop, sp = mkSpring(), sAcc = 0, tipT = 3.5, tipOn = false, stompT = 0, lastF6 = -1, cheepsModeIdx = 0;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
    const GY = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height - 46 - Math.round(cv.height * 0.23) : SU.GY;
    const groundAt = (x) => !lv.obs.some((o) => o.type === 'pit' && x - SU.MW / 2 + 1 > o.x && x + SU.MW / 2 - 1 < o.x + o.w); // he stands while any part of him is over ground
    const pipeAt = (x) => lv.obs.find((o) => o.type === 'pipe' && x + SU.MW / 2 > o.x && x - SU.MW / 2 < o.x + o.w);
    const blockAt = (x) => lv.blocks.find((b) => x + SU.MW / 2 > b.x && x - SU.MW / 2 < b.x + 12);
    function jump() { m.vy = -SU.JV; m.ground = false; coy = 0; buf = 0; snd('jump'); gSquish(sp, 0.78, 1.26); api.dust(m.x - cam, GY - m.h, '#e8dcc0', 4); }
    function phys(q, dt, hold) { const gr = hold && q.vy < 0 ? SU.GH : SU.G; q.vy = Math.min(SU.VMAX, q.vy + gr * dt); q.h -= q.vy * dt; } // q.h = feet height above the ground (up = +)
    const g = {
      snapY: SU.GY - 110, TUNE: SU,
      init(L) { stomps = 0; setup(L); },
      onLevel(L) { setup(L); if (L > 1 && L % 2 === 1) api.heal(); },
      demo() {
        m.x = 120; m.h = 18; m.vy = -205; m.ground = false; m.inv = 0; m.kb = 0; heldBtn = true;
        mood = 'yay'; moodT = 1.6; cam = m.x - 52;
        lv.obs = [{ type: 'pipe', x: 170, w: SU.PW, h: SU.SHORT }];
        lv.blocks = [{ x: 202, y: SU.BLOCK, used: false, bump: 0 }];
        en = [{ x: 236, vx: -18, alive: 1, flat: 0, step: 0 }];
        bees = [];
        hop = [
          { x: 174, y: 28, t: -0.32, dur: 0.62, arc: 24, dx: 4 },
          { x: 202, y: SU.BLOCK + 12, t: -0.40, dur: 0.62, arc: 26, dx: 0 },
        ];
      },
      update(dt) {
        step += dt; if (moodT > 0) moodT -= dt; if (stompT > 0) stompT -= dt;
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || chAct) hideTip();
        }
        gSpring(sp, 1, 1, phase === 'run' && m.kb <= 0 ? (m.ground ? 0.04 : clamp(-m.vy * 0.0003, -0.1, 0.1)) : 0, dt);
        for (const b of lv.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt);
        for (const c of hop) c.t += dt;
        { let w = 0; for (let i = 0; i < hop.length; i++) if (hop[i].t < (hop[i].dur || 0.56)) hop[w++] = hop[i]; hop.length = w; }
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
          const pp = pipeAt(m.x); if (pp && m.h < pp.h - 0.5 && !pp.passed) {
            if (m.inv > 0) { pp.passed = true; }
            else {
              m.x = Math.min(x0, pp.x - SU.MW / 2 - 0.5);
              if (m.kb <= 0) { m.kb = 0.3; m.vy = -110; m.ground = false; hurt('pipe'); pp.passed = true; }
            }
          }
          const hold = heldBtn, ph0 = m.h; phys(m, SSTEP, hold);
          if (m.vy < 0) { const b = blockAt(m.x); if (b && m.h + SU.MH > b.y && m.h < b.y + 10) { m.h = Math.min(m.h, b.y - SU.MH); m.vy = 40; if (b.used) snd('thunk'); else bonk(b); } }
          let floor = groundAt(m.x) ? 0 : -999; const pq = pipeAt(m.x); if (pq) floor = Math.max(floor, pq.h); const bq = blockAt(m.x); if (bq && ph0 >= bq.y + 12 - 1) floor = Math.max(floor, bq.y + 12);
          if (m.vy >= 0 && m.h <= floor && ph0 >= floor - 0.01) {
            const air = !m.ground; m.h = floor; m.vy = 0; m.ground = true; coy = 0.095; chain = 0;
            if (pq && pq.greased && m.h >= pq.h - 1) {
              pq.greased = false;
              m.vy = -SU.JV * 1.24; m.ground = false; coy = 0; buf = 0;
              snd('spring'); gSquish(sp, 0.72, 1.34);
              api.stars(m.x - cam, GY - m.h, '#9eff3a', 6);
              api.ring(m.x - cam, GY - m.h, 3, 20, '#9eff3a', 0.3);
              flt(m.x - cam, GY - m.h - 24, 'ПРУЖИНА!');
            } else if (air) { landFx(); if (buf > 0) jump(); }
          }
          else if (m.h > floor + 0.01 || floor < -900) { if (m.ground) { m.ground = false; } }
          if (!m.ground && coy > 0) coy -= SSTEP; if (buf > 0) buf -= SSTEP;
          if (m.h < -34) { pitFall(); return; }
          for (const e of en) { if (!e.alive) { e.flat -= SSTEP; continue; } if (e.x - cam > RW + 12) continue; e.step += SSTEP; const nx = e.x + e.vx * SSTEP;
            const blocked = lv.obs.some((o) => (o.type === 'pit' && nx > o.x - 4 && nx < o.x + o.w + 4) || (o.type === 'pipe' && nx + 6 > o.x && nx - 6 < o.x + o.w)); if (blocked) e.vx = -e.vx; else e.x = nx;
            if (Math.abs(e.x - m.x) < (SU.MW + SU.EW) / 2 - 1 && m.h < SU.EH && m.h + SU.MH > 0) {
              if (m.vy > 0 && ph0 >= SU.EH - 7) stomp(e); else if (m.inv <= 0) { hurt('shroom'); m.kb = 0.3; m.vy = -140; m.ground = false; } } }
          for (const b of bees) { if (b.x - cam > RW + 12) continue; b.x -= 28 * (1 - easeOf('super') * 0.7) * SSTEP; b.ph += SSTEP; b.y = SU.BEE_Y + Math.sin(b.ph * 4.5) * 3.5;
            if (b.alive && Math.abs(b.x - m.x) < (SU.MW + 9) / 2 && m.h + SU.MH > b.y - 4 && m.h < b.y + 4) { if (m.vy > 0 && ph0 >= b.y - 2) { b.alive = 0; stomp(b); } else if (m.inv <= 0) { hurt('bee'); b.alive = 0; for (let k = 0; k < 5; k++) fx.spawn('crumb', b.x - cam, GY - b.y, { c: '#ffd23a', sz: 2, vx: rnd(-40, 40) - v, vy: rnd(-40, 20), g: 200, life: 0.6 }); } } }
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
        const bi = ((Math.max(1, api.level || 1) - 1) % 4 + 4) % 4, w = SU_WORLDS[bi];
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
        // Sunlit Mayan stone arches & live frothy animated cascading waterfalls
        const ax = Math.round(-((cam * 0.28) % 240));
        ctx.drawImage(archesSuper(bi), ax, GY - 68); ctx.drawImage(archesSuper(bi), ax + 240, GY - 68);
        for (const base of [ax, ax + 240]) {
          for (const wfx of SU_WF_X) {
            const sxw = base + wfx;
            if (sxw < -14 || sxw > RW + 14) continue;
            const sy0 = GY - 38;
            // Multi-speed vertical frothy foam streaks
            for (let k = 0; k < 7; k++) {
              const spd = (k & 1) ? 46 : 30;
              const fy = sy0 + Math.floor((step * spd + k * 7) % 36);
              const ox = (k % 3 === 0) ? -3 : (k % 3 === 1) ? 0 : 2;
              P.vl(sxw + ox, fy, (k & 1) ? 5 : 3, w.foam);
            }
            // Bouncing frothy splash plume + droplets at waterfall base
            const sp = Math.floor(step * 14) & 3;
            const pw = 12 + (sp === 1 || sp === 3 ? 2 : 0);
            P.r(sxw - Math.floor(pw / 2), GY - 3, pw, 3, w.foam);
            P.p(sxw - 4 + (sp & 1), GY - 4 - (sp % 2), '#ffffff');
            P.p(sxw + 3 - (sp & 1), GY - 4 - ((sp + 1) % 2), w.foam);
            if (!M.quiet && (sp === 0 || sp === 2)) {
              P.p(sxw - 7, GY - 2 - (sp >> 1), '#ffffff');
              P.p(sxw + 6, GY - 2 - ((sp >> 1) ^ 1), '#ffffff');
            }
          }
        }
        // Layered foreground hills
        const hx = Math.round(-((cam * 0.45) % 240)); ctx.drawImage(hillsSuper(bi), hx, GY - 64); ctx.drawImage(hillsSuper(bi), hx + 240, GY - 64);
        // Fluttering tropical butterflies, drifting sun motes / fireflies / tumbling autumn leaves
        if (!M.quiet) {
          for (let k = 0; k < 7; k++) {
            const px = Math.round(((k * 31 + step * (bi === 3 ? -12 : 6) - cam * 0.2) % RW + RW) % RW);
            const py = Math.round(GY - 26 - k * 14 + Math.sin(step * 2.2 + k * 1.7) * 5);
            if (bi === 2) { P.p(px, py, (Math.floor(step * 5 + k) & 1) ? '#d8ff98' : '#7ef0ff'); }
            else if (bi === 3) {
              const tf = Math.floor(step * 5 + k) & 1;
              P.r(px, py, tf ? 2 : 1, tf ? 1 : 2, k & 1 ? '#e86828' : '#f4b438');
              P.p(px + 1, py, '#ffe898');
            } else { ctx.globalAlpha = 0.55; P.p(px, py, '#fffbe0'); ctx.globalAlpha = 1; }
          }
          // 3 colorful flapping butterflies drifting above the meadows
          const bCount = bi === 2 ? 2 : 3;
          for (let k = 0; k < bCount; k++) {
            const bx = Math.round(((k * 68 + 22 + step * (7 + k * 2) - cam * 0.34) % (RW + 24) + (RW + 24)) % (RW + 24) - 12);
            const by = Math.round(GY - 34 - k * 18 + Math.sin(step * 3.1 + k * 2.3) * 7);
            const flap = Math.floor(step * 14 + k * 3) & 3;
            const bc = w.bfly[k % w.bfly.length];
            P.p(bx, by, '#241a24'); // body
            if (flap === 0 || flap === 1) { // wings spread wide
              P.p(bx - 1, by - 1, bc); P.p(bx + 1, by - 1, bc);
              P.p(bx - 2, by, bc); P.p(bx + 2, by, bc);
              P.p(bx - 1, by, '#ffffff');
            } else if (flap === 2) { // mid flap
              P.p(bx - 1, by - 1, bc); P.p(bx + 1, by - 1, bc);
            } else { // wings folded up
              P.p(bx, by - 1, bc); P.p(bx, by - 2, '#ffffff');
            }
          }
        }
        // Subtle subterranean waterfalls falling down the dark pit chasm backdrop (tall screens)
        const cavH = Math.max(12, ch - GY);
        if (!M.quiet && ch > RH) {
          for (const o of lv.obs) {
            if (o.type !== 'pit') continue;
            const px0 = Math.round(o.x - cam), px1 = Math.round(o.x + o.w - cam);
            if (px1 < -4 || px0 > RW + 4) continue;
            const wfx = Math.round((px0 + px1) / 2);
            ctx.globalAlpha = 0.28;
            P.r(wfx - 3, GY, 6, cavH, w.water);
            ctx.globalAlpha = 0.55;
            for (let k = 0; k < 6; k++) {
              const fy = GY + Math.floor((step * 38 + k * 22) % cavH);
              P.vl(wfx - 1 + (k & 1) * 2, fy, 7, w.foam);
            }
            ctx.globalAlpha = 1;
          }
        }
        // Ground: organic non-repeating 240px subterranean cavern texture sliced per contiguous ground segment
        const cavTex = suCavernTex(cavH, bi);
        const x0 = Math.floor(cam / 12) * 12, xEnd = Math.ceil((cam + RW + 12) / 12) * 12;
        let segStart = null;
        const flushSeg = (endX) => {
          // Blit seamless world-anchored slices of the 240px organic cavern texture
          let cur = segStart;
          while (cur < endX) {
            const srcX = ((cur % CAV_W) + CAV_W) % CAV_W;
            const chunk = Math.min(endX - cur, CAV_W - srcX);
            const dstX = Math.round(cur - cam);
            if (chunk > 0 && dstX + chunk > -2 && dstX < RW + 2) {
              ctx.drawImage(cavTex, srcX, 0, chunk, cavH, dstX, GY, chunk, cavH);
            }
            cur += chunk;
          }
          // Crisp pit wall rims & overhanging moss lips
          const lx = Math.round(segStart - cam), rx = Math.round(endX - cam) - 1;
          if (!groundTile(segStart - 12)) { P.r(lx, GY - 1, 1, cavH + 1, '#3a1a08'); P.p(lx + 1, GY + 4, w.grass[0]); P.p(lx + 1, GY + 6, w.grass[2]); }
          if (!groundTile(endX)) { P.r(rx, GY - 1, 1, cavH + 1, '#3a1a08'); P.p(rx - 1, GY + 4, w.grass[0]); P.p(rx - 1, GY + 6, w.grass[2]); }
          // Animated subterranean cavern life inside visible organic slices (!M.quiet && ch > RH)
          if (!M.quiet && ch > RH) {
            const firstTile = Math.floor(segStart / CAV_W) * CAV_W;
            for (let base = firstTile; base < endX; base += CAV_W) {
              // 1) Animated waterfall foam inside recessed alcove (x=106 in CAV_W)
              const wfWorld = base + 106;
              if (wfWorld > segStart + 6 && wfWorld < endX - 6 && cavH > 58) {
                const sxw = Math.round(wfWorld - cam);
                if (sxw > -6 && sxw < RW + 6) {
                  for (let k = 0; k < 5; k++) {
                    const fy = GY + 44 + Math.floor((step * 28 + k * 14) % Math.max(10, cavH - 46));
                    P.vl(sxw - 1 + (k & 1) * 2, fy, 4, w.foam);
                  }
                }
              }
              // 2) Pulsing crystal geode glows & sparkle twinkles
              for (const [gxOff, gyOff] of [[46, 76], [198, 72], [82, 116]]) {
                const gw = base + gxOff;
                if (gw > segStart + 4 && gw < endX - 4 && gyOff < cavH - 4) {
                  const sxG = Math.round(gw - cam), syG = GY + gyOff;
                  if (sxG > -14 && sxG < RW + 14) {
                    const pulse = 0.14 + 0.1 * Math.sin(step * 2.8 + gxOff);
                    drawGlow(ctx, sxG, syG, 11, w.gem[0], pulse);
                    if (Math.sin(step * 4.2 + gw) > 0.72) P.p(sxG - 1, syG - 4, '#ffffff');
                  }
                }
              }
              // 3) Soft bioluminescent underground mushroom glows
              for (const [mxOff, myOff] of [[126, 87], [176, 118]]) {
                const mw = base + mxOff;
                if (mw > segStart + 4 && mw < endX - 4 && myOff < cavH - 3) {
                  const sxM = Math.round(mw - cam), syM = GY + myOff;
                  if (sxM > -14 && sxM < RW + 14) {
                    drawGlow(ctx, sxM, syM, 10, w.mush[0], 0.16 + 0.08 * Math.sin(step * 2.1 + mxOff));
                  }
                }
              }
              // 4) Occasional animated water drip falling from hanging stalactite
              const dripWorld = base + 126;
              if (dripWorld > segStart + 6 && dripWorld < endX - 6 && cavH > 88) {
                const sxD = Math.round(dripWorld - cam);
                if (sxD > -4 && sxD < RW + 4) {
                  const dt0 = (step * 0.9 + (base * 0.01)) % 2.4;
                  if (dt0 < 0.75) {
                    const dk = dt0 / 0.75;
                    const dy = Math.round(GY + 74 + dk * dk * 22);
                    P.p(sxD, dy, '#c8f4ff');
                    if (dk < 0.85) P.p(sxD, dy - 1, w.water);
                  }
                }
              }
            }
          }
          segStart = null;
        };
        for (let x = x0; x <= xEnd; x += 12) {
          const hasG = x < xEnd && groundTile(x);
          if (hasG && segStart === null) segStart = x;
          else if (!hasG && segStart !== null) flushSeg(x);
        }
        if (segStart !== null) flushSeg(xEnd);
        // Lush mossy grass lip + swaying multi-blade grass tufts & bobbing flowers
        for (let x = x0; x < cam + RW + 12; x += 12) {
          if (!groundTile(x)) continue;
          const sx = Math.round(x - cam), col = Math.floor(x / 12);
          P.r(sx, GY - 1, 12, 3, w.grass[0]); P.r(sx, GY - 1, 12, 1, w.grass[1]);
          for (let k = 0; k < 3; k++) {
            const sway = Math.sin(step * 3.4 + col * 0.8 + k) > 0.35 ? 1 : 0;
            P.p(sx + 2 + k * 4 + sway, GY - 2, w.grass[2]);
            if (k === 1 && ((col & 1) === 0)) { P.p(sx + 5 + sway, GY - 3, w.grass[1]); }
            if (((col + k) & 1) === 0) P.p(sx + 1 + k * 4, GY + 2, w.grass[3]);
          }
          const fh = PX.hash(col, 3, 53);
          if (fh > 0.62) {
            const flx = sx + 3 + ((col * 5) & 5), sway = Math.sin(step * 3 + col) > 0.35 ? 1 : 0;
            P.vl(flx, GY - 4, 3, w.grass[0]);
            P.p(flx + sway, GY - 5, w.flower[col % w.flower.length]);
            P.p(flx + sway, GY - 4, '#ffe048');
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
        for (const o of lv.obs) if (o.type === 'pipe') { const sx = o.x - cam; if (sx > -24 && sx < RW + 4) { suPipe(P, sx, GY - o.h, o.h + 2, step, o.x); if (o.greased) { P.r(Math.round(sx), GY - o.h - 1, SU.PW, 2, '#9eff3a'); P.p(Math.round(sx + 3), GY - o.h + 1, '#7ee028'); P.p(Math.round(sx + SU.PW - 5), GY - o.h + 1, '#9eff3a'); } } }
        for (const b of lv.blocks) { const sx = b.x - cam; if (sx > -14 && sx < RW + 2) { if (!b.used) drawGlow(ctx, sx + 6, GY - b.y - 6, 12, b.slimed ? '#9eff3a' : '#ffd84a', 0.30 + 0.14 * Math.sin(step * 5 + b.x)); const bmp = b.bump > 0 ? Math.sin(Math.PI * (1 - b.bump / 0.15)) * 5 : 0; suBlock(P, sx, GY - b.y - 12, b.used, bmp, step + b.x * 0.01); if (b.slimed && !b.used) { P.hl(Math.round(sx) + 1, Math.round(GY - b.y - 12 - bmp), 10, '#9eff3a'); P.p(Math.round(sx) + 2, Math.round(GY - b.y - 1 - bmp), '#7ee028'); P.p(Math.round(sx) + 9, Math.round(GY - b.y - 1 - bmp), '#9eff3a'); } } }
        for (const e of en) { const sx = e.x - cam; if (sx < -14 || sx > RW + 14) continue; if (e.alive) suShroom(ctx, sx, GY, e.step, 0, false); else if (e.flat > 0) suShroom(ctx, sx, GY, 0, e.flat, e.flat > 0.38); }
        const bee = ARTG.bee(); for (const b of bees) {
          const sx = Math.round(b.x - cam);
          if (sx >= RW && sx <= RW + 92) {
            const wy0 = clamp(Math.round(GY - b.y - 5), 58, GY - 24), bl = (Math.floor(step * 14) & 1);
            P.r(RW - 13, wy0, 11, 11, '#3b2433'); P.r(RW - 12, wy0 + 1, 9, 9, bl ? '#e8453c' : '#ffd23a');
            pxText(P, '!', RW - 9, wy0 + 3, bl ? '#ffffff' : '#3b2433');
            P.p(RW - 4, wy0 + 5, bl ? '#ffffff' : '#3b2433');
          }
          if (sx > -14 && sx < RW + 14) {
            const by = Math.round(GY - b.y - 7);
            const bf = Math.floor(step * 28 + b.x) & 3;
            const wy = bf === 0 ? by : bf === 2 ? by + 2 : by + 1;
            ctx.globalAlpha = 0.4; P.hl(sx + 5, wy, 4, '#d8f4ff'); P.hl(sx + 4, wy + 2, 3, '#ffffff'); ctx.globalAlpha = 1;
            ctx.drawImage(bee, sx - 8, by);
            P.r(sx - 1, wy, 5, 2, '#7ca8c4'); P.r(sx, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff');
          }
        }
        // Абибян: Disney-principle stride puffs, anticipation stretch, lively arms-up stomp bounce
        const air = !m.ground && phase !== 'next', f6 = Math.floor(m.step * 15) % 6;
        if (!M.quiet && !air && phase === 'run' && (f6 === 1 || f6 === 4) && f6 !== lastF6) {
          lastF6 = f6;
          api.dust(m.x - cam - 4, GY, '#e8dcc0', 2);
        } else if (air || phase !== 'run') {
          lastF6 = -1;
        }
        const invBlink = m.inv > 0 && phase === 'run' && (Math.floor(step * 14) & 1);
        const stompPose = air && stompT > 0;
        const p = mp(SU.MS, {
          pose: phase === 'dead' ? 'idle' : stompPose ? 'up' : air ? (m.vy < 0 ? 'up' : 'fall') : 'idle',
          legs: air ? (stompPose ? 'spread' : m.vy < 0 ? 'tuck' : 'spread') : 'rn' + f6,
          wdir: 1,
          hatDx: air ? (m.vy < 0 ? -1 : 0) : -1,
          hy: !air && (f6 === 1 || f6 === 4) ? 1 : (air && m.vy < -80 ? -1 : 0),
          tailMood: stompPose ? 'happy' : 'alert',
        }, 1);
        p.eyes = { mode: 'open', look: [1, 0] };
        if (!air && phase === 'run') p.bob = [0, 0.5, 1, 0.5][f6 & 3];
        if (phase === 'dead') { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        else if (moodT > 0 && mood === 'hurt') { p.eyes = { mode: 'wide', look: [1, 0] }; p.mouth = 'o'; p.open = 0.67; }
        else if ((moodT > 0 && mood === 'yay') || stompPose || phase === 'flag' || phase === 'next') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        else if (air) { p.mouth = 'o'; p.open = 0.34; }
        if (stompPose) { p.armL = [-7, -58]; p.armR = [7, -62]; }
        if (phase === 'flag' && m.h > 0) { p.pose = 'up'; p.armL = [-6, -60]; p.armR = [6, -64]; }
        const flSh = groundTile(m.x) ? 0 : null;
        if (flSh !== null && phase === 'run') { const shK = clamp(1 - m.h / 75, 0.25, 1); P.shadow(m.x - cam, GY + 1, Math.round(9 * sp.sx * shK), 2, 0.24 * shK); }
        const runTilt = (!air && phase === 'run') ? 0.06 : (air ? (m.vy < 0 ? -0.05 : 0.07) : 0);
        if (m.inv > 0 && phase === 'run') { ctx.save(); ctx.globalAlpha = invBlink ? 0.45 : 0.88; }
        drawM(ctx, p, m.x - cam, GY - m.h, { sx: sp.sx, sy: sp.sy, rot: sp.rot + runTilt, flash: invBlink ? 0.55 : 0 });
        if (m.inv > 0 && phase === 'run') ctx.restore();
        // Spinning 4-frame golden coins popping out in juicy parabolic arcs
        for (const c of hop) {
          const dur = c.dur || 0.56, k = c.t / dur;
          if (k > 1) continue;
          const spinFr = Math.floor(c.t * (18 - k * 8)) & 3;
          const img = suCoinSpr(spinFr);
          const cx0 = Math.round(c.x - cam + 6 + (c.dx || 0) * k);
          const cy0 = Math.round(GY - c.y - 14 - Math.sin(Math.PI * k) * (c.arc || 26));
          drawGlow(ctx, cx0, cy0 + 4, 9, '#ffd23a', 0.48 * (1 - k));
          ctx.globalAlpha = k > 0.72 ? (1 - k) / 0.28 : 1;
          ctx.drawImage(img, cx0 - 4, cy0);
          if (k > 0.2 && k < 0.7 && (Math.floor(c.t * 20) & 1)) P.p(cx0 + 4, cy0 - 1, '#ffffff');
          ctx.globalAlpha = 1;
        }
        // Sleek translucent «ПРЫЖОК ▲» touch zone cue inside lower underground cavern on tall screens
        if (!M.quiet && ch > RH && phase === 'run') {
          const bw = 72, bh = 21, bx = Math.round((RW - bw) / 2), by = Math.round(Math.min(ch - 36, GY + (ch - GY) * 0.52) - bh / 2) + (heldBtn ? 1 : 0);
          const pulse = heldBtn ? 0.72 : 0.48 + 0.06 * Math.sin(step * 3.2);
          ctx.globalAlpha = pulse;
          P.r(bx + 1, by + 1, bw - 2, bh - 2, '#0c0f1d');
          ctx.globalAlpha = heldBtn ? 0.95 : 0.68;
          P.hl(bx + 1, by, bw - 2, heldBtn ? '#ffe066' : '#c8e4ff');
          P.hl(bx + 1, by + bh - 1, bw - 2, '#2d3b59');
          P.vl(bx, by + 1, bh - 2, heldBtn ? '#ffe066' : '#7a96c0');
          P.vl(bx + bw - 1, by + 1, bh - 2, heldBtn ? '#ffe066' : '#7a96c0');
          ctx.globalAlpha = heldBtn ? 1 : 0.92;
          const tc = heldBtn ? '#ffe066' : '#f4f8ff';
          pxText(P, 'ПРЫЖОК', bx + 31, by + 7, tc, 'center', { font: '57', shadow: '#0c0e18' });
          const tx = bx + 53, ty = by + 8;
          P.p(tx + 3, ty + 1, '#0c0e18'); P.r(tx + 2, ty + 2, 3, 1, '#0c0e18'); P.r(tx + 1, ty + 3, 5, 2, '#0c0e18');
          P.p(tx + 2, ty, tc); P.r(tx + 1, ty + 1, 3, 1, tc); P.r(tx, ty + 2, 5, 2, tc);
          ctx.globalAlpha = 1;
        }
      },
      down() { if (phase !== 'run') return; hideTip(); heldBtn = true; if (m.ground || coy > 0) jump(); else buf = 0.15; },
      up() { heldBtn = false; if (phase !== 'run') return; if (m.vy < -SU.CUT) m.vy = -SU.CUT; },
      key(k, d) { if (k === 'Space' || k === 'ArrowUp' || k === 'Enter' || k === 'KeyW') { if (d) g.down(); else g.up(); } },
      // test hooks
      get gy() { return GY; },
      st: () => { const ah = ahead(); return { x: m.x, y: m.h, gy: GY, vy: m.vy, ground: m.ground, phase, v, len: lv.flag, cam, inv: m.inv, stomps, used: lv.blocks.filter((b) => b.used).length, ahead: ah, hearts: api.hearts }; },
      cheepsAnchor() { return { x: 168, y: GY - 6 }; },
      cheepsApply(ev) {
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        if (mode === 1) {
          const blk = lv.blocks.find((b) => !b.used && b.x > m.x + 8 && b.x - cam < RW + 40) || lv.blocks.find((b) => !b.used && b.x > m.x);
          if (blk) {
            blk.slimed = true;
            const bx = clamp(Math.round(blk.x - cam + 6), 16, RW - 16), by = Math.round(GY - blk.y - 6);
            api.stars(bx, by, '#9eff3a', 4);
            return { pawTarget: { x: bx, y: by }, handledHazards: true };
          }
          return { pawTarget: { x: 168, y: GY - 6 }, handledHazards: true };
        }
        if (mode === 2) {
          const gp = lv.obs.find((o) => o.type === 'pipe' && o.x > m.x + 6 && o.x - cam < RW + 80) || lv.obs.find((o) => o.type === 'pipe' && o.x > m.x);
          if (gp) {
            gp.greased = true;
            const px = clamp(Math.round(gp.x - cam + SU.PW / 2), 16, RW - 16), py = Math.round(GY - gp.h);
            api.stars(px, py, '#9eff3a', 4);
            return { pawTarget: { x: px, y: py }, handledHazards: true };
          }
          return { pawTarget: { x: 168, y: GY - 6 }, handledHazards: true };
        }
        return { pawTarget: { x: 168, y: GY - 6 }, hudShake: 0.65 };
      },
      cheepsBonked() {
        if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.clearHazards) CHEEPS.mg.clearHazards();
        m.inv = Math.max(m.inv, 1.2);
        api.stars(m.x - cam, GY - m.h - 12, '#ffe066', 8);
        api.ring(m.x - cam, GY - m.h - 10, 4, 22, '#7ef8ff', 0.32);
      },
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
      m = { x: 30, h: 0, vy: 0, ground: true, kb: 0, inv: 0, step: 0 }; sp = mkSpring(); cam = 0; phase = 'run'; pt = 0; stompT = 0; lastF6 = -1; api.prog(0);
      if (L === api.st0) { tipT = 3.5; tipOn = true; tip('Тапай — прыжок, держи — выше!'); }
    }
    function landFx() { gSquish(sp, 1.26, 0.76); api.dust(m.x - cam, GY - m.h, '#e8e0c8', 6); for (let k = 0; k < 4; k++) fx.spawn('crumb', m.x - cam + rnd(-6, 6), GY - m.h, { c: k & 1 ? '#fff4d8' : '#d8c8a8', sz: 2, vx: rnd(-34, 34) - v * 0.4, vy: rnd(-32, -10), g: 200, life: 0.38 }); }
    function bonk(b) { b.used = true; b.bump = 0.16; used++; snd('pop'); gSquish(sp, 1.16, 0.86); const bx = b.x - cam + 6, by = GY - b.y - 12; api.stars(bx, by, b.slimed ? '#9eff3a' : '#ffd23a', 6); api.ring(bx, by + 6, 3, 18, b.slimed ? '#9eff3a' : '#ffe066', 0.30); for (let k = 0; k < 8; k++) fx.spawn('spark', bx + rnd(-4, 4), by, { c: k & 1 ? '#fff8c8' : '#ffd23a', vx: rnd(-54, 54), vy: rnd(-90, -38), g: 220, life: 0.42 }); if (b.slimed) { b.slimed = false; api.bonus(1, bx, GY - b.y - 34); for (let k = 0; k < 6; k++) fx.spawn('crumb', bx + rnd(-4, 4), by, { c: k & 1 ? '#9eff3a' : '#d8ff72', sz: 2, vx: rnd(-46, 46), vy: rnd(-86, -34), g: 220, life: 0.48 }); flt(bx, GY - b.y - 24, 'ШМЯК! +1'); } else if (used === 1 || used === 3) { hop.push({ x: b.x, y: b.y + 12, t: 0, dur: 0.62, arc: 30, dx: 0 }); api.bonus(1, bx, GY - b.y - 34); for (let k = 0; k < 4; k++) fx.spawn('crumb', bx + rnd(-3, 3), by, { c: k & 1 ? '#ffffff' : '#ffe878', sz: 2, vx: rnd(-32, 32), vy: rnd(-86, -48), g: 210, life: 0.45 }); } else flt(bx, GY - b.y - 24, 'Пусто!'); }
    function stomp(e) { e.alive = 0; e.flat = 0.45; stomps++; chain++; mood = 'yay'; moodT = 0.5; stompT = 0.28; snd(chain >= 2 ? 'spLoot' : 'squeak', chain + 2); m.vy = -(heldBtn ? 230 : 190); m.ground = false; gSquish(sp, 0.78, 1.28); api.hitStop(0.035); api.shake(3.4); api.kick(0, 2.5);
      const sx = e.x - cam, sy = GY - (e.y !== undefined ? e.y : 6);
      api.ring(sx, sy, 3, 20, '#ffd23a', 0.34, 0.5);
      api.stars(sx, sy, chain >= 2 ? '#ffe066' : '#ffd23a', chain >= 2 ? 7 : 5);
      api.popnum(sx, sy - 10, chain >= 2 ? '×' + chain + '!' : '+1', chain >= 2 ? '#ffe066' : '#fff8e0', 0.55);
      if (chain >= 2) flt(sx, sy - 26, '×' + chain + '!');
      hop.push({ x: e.x - 6, y: (e.y !== undefined ? e.y : 6), t: 0, dur: 0.58, arc: 28, dx: rnd(-10, 12) });
      api.coin(1, sx, sy - 20);
      for (let k = 0; k < 8; k++) fx.spawn('spark', sx + rnd(-6, 6), sy + rnd(-4, 4), { c: k < 2 ? '#ffffff' : k & 1 ? '#ffe066' : '#ff9c44', life: 0.38, vx: rnd(-48, 48) - v * 0.45, vy: rnd(-58, -14) });
      if (chain >= 3) api.bonus(1, sx, sy - 32); }
    function hurt(why) { mood = 'hurt'; moodT = 0.6; m.inv = 1.15; gSquish(sp, 1.26, 0.76, -0.14); if (api.hurt()) die(); }
    function pitFall() { const o = lv.obs.find((q) => q.type === 'pit' && m.x > q.x - SU.MW && m.x < q.x + q.w + SU.MW); mood = 'hurt'; moodT = 0.6;
      if (api.hurt()) { die(); return; } m.inv = 1.5; m.x = o ? o.x + o.w + SU.MW : m.x + 30; m.h = 64; m.vy = 0; m.ground = false; m.kb = 0; snd('whoosh'); }
    function die() { phase = 'dead'; m.vy = -260; snd('fail'); }
    return g;
  }

  return Super;
});
