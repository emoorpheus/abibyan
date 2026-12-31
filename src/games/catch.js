'use strict';
MINI.register('catch', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, flt, easeOf, GK, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, drawGlow, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 1) Банановый ливень — catch falling bananas (S+ Arcade Edition)
  // =====================================================================
  const CATCH_BIOMES = [
    {
      // 0: Morning Canopy
      sky: ['#2d84d4', '#4aa4e6', '#72c2f2', '#9cd8f6', '#c2eafa', '#def4fc', '#f2fae4'],
      sun: '#ffe26a', sunHalo: '#fff8d4', sunCore: '#fffef0',
      rayCol: '#fff4c4', rayA: 0.14,
      moon: false, rain: false, fireflies: false, pollen: '#fff2a8',
      mtnFar: '#5b93a8', mtnFarHi: '#8dc4d4',
      mtnMid: '#4c8e7e', mtnMidHi: '#82c8b0',
      ruinMain: '#8a8572', ruinShad: '#5a5c54', ruinHi: '#c4be9e', ruinVine: '#4ea044',
      hill1: '#64b278', hill1Hi: '#ccf098', hill1Sh: '#2e6e6c',
      hill2: '#388e52', hill2Hi: '#a4e66c', hill2Sh: '#1c544e',
      bush: ['#205c38', '#3c9646', '#86e266'],
      water: ['#5ec4ea', '#d8faff', '#2c7ea8'],
      canopy: ['#1c5234', '#2e7c3e', '#58b848', '#a8ee6e'],
      cloudA: 0.88,
      soil: ['#6e4024', '#4a2a1c', '#26181c'], soilHi: ['#9c683e', '#6c4028', '#3e282e'], soilEdge: '#3a1e12',
      root: ['#7a4c28', '#9c6a3c', '#3c2012'],
      grass: ['#469c3c', '#98ea68', '#6ac64c', '#266034'],
      gems: ['#ffd858', '#5cf2d0', '#c898ff'],
    },
    {
      // 1: Golden Sunset
      sky: ['#4c3070', '#84427c', '#be5a68', '#e48250', '#f4ac54', '#fcd684', '#fff0b8'],
      sun: '#ffc05c', sunHalo: '#ffe4a8', sunCore: '#fff8dc',
      rayCol: '#ffd890', rayA: 0.16,
      moon: false, rain: false, fireflies: false, pollen: '#ffd670',
      mtnFar: '#5f4674', mtnFarHi: '#a47088',
      mtnMid: '#4e565c', mtnMidHi: '#a89474',
      ruinMain: '#8a6c58', ruinShad: '#4e3838', ruinHi: '#e4b878', ruinVine: '#4e7c38',
      hill1: '#647e5c', hill1Hi: '#d4cc7c', hill1Sh: '#2e444a',
      hill2: '#3e6440', hill2Hi: '#a4c45a', hill2Sh: '#20383a',
      bush: ['#22462e', '#407c38', '#98c456'],
      water: ['#86b6d4', '#ffecd2', '#4a6890'],
      canopy: ['#1c3c28', '#346232', '#689844', '#c4d468'],
      cloudA: 0.82,
      soil: ['#623620', '#402218', '#221418'], soilHi: ['#8e5834', '#5e3422', '#3a2224'], soilEdge: '#32180e',
      root: ['#6e4020', '#965c32', '#321a0e'],
      grass: ['#428232', '#a8d458', '#6ea840', '#264e2a'],
      gems: ['#ffaa58', '#ff88a8', '#ffe878'],
    },
    {
      // 2: Monsoon Dusk
      sky: ['#1f2a4c', '#2b3d64', '#385278', '#46688a', '#5a809a', '#749aa8', '#8eb0b2'],
      sun: '#d8e8f8', sunHalo: '#b8d4ec', sunCore: '#f0f8ff',
      rayCol: '#b8e0f4', rayA: 0.08,
      moon: true, rain: true, fireflies: false, pollen: '#bce8ff',
      mtnFar: '#2c405c', mtnFarHi: '#587894',
      mtnMid: '#24464e', mtnMidHi: '#4a7c82',
      ruinMain: '#526266', ruinShad: '#2e3a42', ruinHi: '#86a2a8', ruinVine: '#2e6e48',
      hill1: '#2a565c', hill1Hi: '#62a498', hill1Sh: '#18323e',
      hill2: '#1e4644', hill2Hi: '#4e8e74', hill2Sh: '#10282e',
      bush: ['#143430', '#225c48', '#4ea072'],
      water: ['#5cbce4', '#e8faff', '#2a6890'],
      canopy: ['#102c28', '#1a483a', '#32765a', '#64b28a'],
      cloudA: 0.50,
      soil: ['#4a2e24', '#301c1c', '#1a1218'], soilHi: ['#6c4636', '#4a2c28', '#2e2026'], soilEdge: '#261410',
      root: ['#5a3a26', '#7a5236', '#28160e'],
      grass: ['#2a7044', '#64c272', '#409454', '#184430'],
      gems: ['#68e8ff', '#a8c8ff', '#78ffbe'],
    },
    {
      // 3: Starlight Firefly Glade
      sky: ['#0f1434', '#18224c', '#203262', '#2b4674', '#345c7a', '#2f6c68', '#2c544c'],
      sun: '#fff2b0', sunHalo: '#c8f0d8', sunCore: '#ffffff',
      rayCol: '#c0ffda', rayA: 0.09,
      moon: true, rain: false, fireflies: true, pollen: '#e8ff88',
      mtnFar: '#1e2c4e', mtnFarHi: '#3e5e80',
      mtnMid: '#1c3a4c', mtnMidHi: '#3e7278',
      ruinMain: '#42505a', ruinShad: '#222b36', ruinHi: '#7896a4', ruinVine: '#2a684a',
      hill1: '#204850', hill1Hi: '#4c948c', hill1Sh: '#122836',
      hill2: '#16383a', hill2Hi: '#3e7c66', hill2Sh: '#0c2026',
      bush: ['#122e26', '#1e523a', '#489c5e'],
      water: ['#48d0c4', '#d4fff6', '#1e6a74'],
      canopy: ['#0c2420', '#163e32', '#2a684e', '#5cb47e'],
      cloudA: 0.24,
      soil: ['#422a22', '#2a1a1a', '#141016'], soilHi: ['#644032', '#422826', '#2a1e26'], soilEdge: '#22120e',
      root: ['#503224', '#724a34', '#20120c'],
      grass: ['#28663c', '#62c272', '#3c9050', '#163e28'],
      gems: ['#78ffe4', '#d898ff', '#ffe878'],
    },
  ];

  // Cached deep sky, far mountain silhouettes, Mayan temple ruin, waterfall cliff, canopy hills, bushes & layered earth
  function bgCatch(ch = RH, gy = ch - 66, mood = 0) {
    const mi = ((mood | 0) % 4 + 4) % 4;
    const B = CATCH_BIOMES[mi] || CATCH_BIOMES[0];
    return once('bgCatchV3_' + ch + '_' + gy + '_' + mi, () => tile(RW, ch, (P, x) => {
      const dy = gy - 292;
      const sunY = ch > RH ? 82 : 56;
      mgSkyBand(P, 0, gy - 4, B.sky);

      // Stars & Moon / Sun
      if (B.moon) {
        const starCount = mi === 3 ? 34 : 12;
        for (let k = 0; k < starCount; k++) {
          const sx = Math.floor(PX.hash(k, 1, 91 + mi) * RW);
          const sy = (ch > RH ? 48 : 16) + Math.floor(PX.hash(k, 2, 91 + mi) * Math.max(40, gy - 140));
          P.p(sx, sy, k % 4 === 0 ? '#ffffff' : k % 2 === 0 ? '#c8d8ff' : '#96b4d8');
        }
        x.globalAlpha = mi === 3 ? 0.22 : 0.14;
        P.circ(144, sunY, 17, B.sunHalo);
        x.globalAlpha = 1;
        P.circ(144, sunY, 9, B.sun);
        P.circ(148, sunY - 2, 8, B.sky[1]);
      } else {
        x.globalAlpha = 0.36; P.circ(144, sunY, 21, B.sunHalo); x.globalAlpha = 1;
        P.circ(144, sunY, 12, B.sun); P.circ(141, sunY - 3, 5, B.sunCore);
      }

      // Layer 1: Far atmospheric mountain ridge silhouettes with sunlit right slopes
      for (let i = 0; i < RW; i++) {
        const ridge = Math.round(176 + dy + Math.sin(i / 28 + 0.8) * 14 + Math.sin(i / 11 + 2.1) * 5 + Math.cos(i / 5.7) * 2);
        const ridgeNext = Math.round(176 + dy + Math.sin((i + 1) / 28 + 0.8) * 14 + Math.sin((i + 1) / 11 + 2.1) * 5 + Math.cos((i + 1) / 5.7) * 2);
        P.vl(i, ridge, gy - ridge, B.mtnFar);
        if (ridgeNext >= ridge || (i % 2 === 0)) P.p(i, ridge, B.mtnFarHi);
        if (ridgeNext > ridge) P.vl(i, ridge + 1, 2, B.mtnFarHi);
      }

      // Layer 2: Mid mountain ridge with mossy waterfall cliff notch on the right
      for (let i = 0; i < RW; i++) {
        const notch = (i >= 122 && i <= 140) ? 10 : 0;
        const ridge = Math.round(196 + dy + Math.sin(i / 23 + 3.0) * 11 + Math.sin(i / 9.2) * 4) + notch;
        P.vl(i, ridge, gy - ridge, B.mtnMid);
        P.p(i, ridge, B.mtnMidHi);
        if (i >= 116 && i <= 146) {
          P.vl(i, ridge + 1, Math.min(3, gy - ridge), B.mtnMidHi);
        }
      }

      // Waterfall cliff recess & mossy rocky walls (animated continuous cascade drawn live in render)
      const wfX = 125, wfW = 13, wfTop = 198 + dy, wfH = Math.max(24, gy - wfTop - 10);
      // Wet dark rocky flanking walls
      P.r(wfX - 4, wfTop - 1, 4, wfH + 2, B.mtnMid);
      P.r(wfX + wfW, wfTop - 1, 4, wfH + 2, B.mtnMid);
      P.vl(wfX - 1, wfTop, wfH, B.hill1Sh);
      P.vl(wfX + wfW, wfTop, wfH, B.hill1Sh);
      P.vl(wfX - 3, wfTop + 2, wfH - 4, B.mtnMidHi);
      P.vl(wfX + wfW + 2, wfTop + 1, wfH - 3, B.mtnMidHi);
      // Mossy rock ledges overhanging cliff edges
      for (let ry0 = wfTop + 2; ry0 < wfTop + wfH - 6; ry0 += 11) {
        P.r(wfX - 5, ry0, 4, 2, B.bush[0]); P.hl(wfX - 5, ry0, 3, B.bush[1]);
        P.r(wfX + wfW + 1, ry0 + 4, 4, 2, B.bush[0]); P.hl(wfX + wfW + 2, ry0 + 4, 3, B.bush[2]);
      }
      // Deep water base channel
      P.r(wfX, wfTop, wfW, wfH, B.water[2]);
      P.r(wfX + 2, wfTop, wfW - 4, wfH, B.water[0]);
      // Plunge pool basin nestled behind grass bushes
      P.ell(wfX + 6, wfTop + wfH + 1, 16, 4, B.water[2]);
      P.ell(wfX + 6, wfTop + wfH, 13, 3, B.water[0]);
      P.hl(wfX - 2, wfTop + wfH - 1, 17, B.water[1]);

      // Distant stepped Mayan temple ruin on the left-mid ridge (3-point sunlit/shadowed terraces)
      const rx = 28, ry = 186 + dy;
      const tiers = [
        { w: 40, h: 8, y: ry + 24 },
        { w: 30, h: 8, y: ry + 16 },
        { w: 20, h: 7, y: ry + 9 },
        { w: 12, h: 6, y: ry + 3 },
      ];
      for (const tr of tiers) {
        const tx = Math.round(rx + (40 - tr.w) / 2);
        P.r(tx, tr.y, tr.w, tr.h, B.ruinMain);
        P.vl(tx + tr.w - 3, tr.y, tr.h, B.ruinHi); // sun-facing right rim
        P.vl(tx, tr.y, tr.h, B.ruinShad);          // cool shadow left wall
        P.hl(tx, tr.y, tr.w, B.ruinHi);
        P.hl(tx, tr.y + tr.h - 1, tr.w, B.ruinShad);
        // Subtle block seams
        for (let sx = tx + 5; sx < tx + tr.w - 3; sx += 6) P.vl(sx, tr.y + 1, tr.h - 2, B.ruinShad);
      }
      // Central temple staircase & sanctuary doorway
      P.r(rx + 17, ry + 10, 6, 22, B.ruinShad);
      for (let sy = ry + 11; sy < ry + 31; sy += 2) P.hl(rx + 18, sy, 4, B.ruinHi);
      P.r(rx + 18, ry + 5, 4, 4, '#1b1d24');
      // Overgrown hanging temple vines
      for (const [vx, vh] of [[rx + 7, 5], [rx + 12, 7], [rx + 29, 6], [rx + 33, 4]]) {
        P.vl(vx, ry + 16, vh, B.ruinVine);
        P.p(vx + 1, ry + 16 + vh - 1, B.hill1Hi);
      }

      // Layer 3: Rolling canopy hills with hue-shifted warm sunlit tops -> cool teal-emerald shadows
      for (const [px, py] of [[18, 206 + dy], [84, 198 + dy], [108, 204 + dy], [160, 198 + dy]]) {
        P.vl(px, py - 18, 26, B.hill1Sh);
        P.r(px - 8, py - 18, 17, 2, B.hill1); P.r(px - 6, py - 21, 13, 3, B.hill1);
        P.r(px - 3, py - 22, 7, 2, B.hill1Hi);
        P.p(px + 2, py - 21, B.hill1Hi);
      }
      for (let i = 0; i < RW; i++) {
        const h = Math.round(212 + dy + Math.sin(i / 21) * 8 + Math.sin(i / 7.3) * 3);
        const span = Math.max(0, gy - h);
        P.vl(i, h, span, B.hill1);
        P.p(i, h, B.hill1Hi);
        P.p(i, h + 1, i % 2 === 0 ? B.hill1Hi : B.hill1);
        // Cool teal-emerald shadowed lower slope with gentle ordered dither edge
        const shTop = h + Math.max(9, Math.round(span * 0.44));
        if (shTop < gy) {
          P.vl(i, shTop, gy - shTop, B.hill1Sh);
          if (i % 2 === 0) P.p(i, shTop - 1, B.hill1Sh);
          if ((i & 1) === 1) P.p(i, shTop, B.hill1);
        }
      }
      for (let i = 0; i < RW; i++) {
        const h = Math.round(236 + dy + Math.sin(i / 29 + 2) * 7 + Math.sin(i / 11) * 2);
        const span = Math.max(0, gy - h);
        P.vl(i, h, span, B.hill2);
        P.p(i, h, B.hill2Hi);
        if (i % 2 === 0) P.p(i, h + 1, B.hill2Hi);
        const shTop = h + Math.max(8, Math.round(span * 0.48));
        if (shTop < gy) {
          P.vl(i, shTop, gy - shTop, B.hill2Sh);
          if (i % 2 === 0) P.p(i, shTop - 1, B.hill2Sh);
        }
      }

      // Lush rounded foreground bushes along the tree line (with sunlit top cluster)
      for (let k = 0; k < 10; k++) {
        const bx = k * 20 + 6, br = 9 + (k % 3) * 3, by = gy - 4;
        P.ell(bx, by, br, 6 + (k % 2) * 2, B.bush[0]);
        P.ell(bx - 1, by - 2, br - 3, 4, B.bush[1]);
        P.ell(bx + 1, by - 4, Math.max(2, br - 6), 2, B.bush[2]);
        P.p(bx + 1, by - 5, B.grass[1]);
      }

      // Asymmetric jungle palm trunks tucked at edges (swaying frond clusters rendered live)
      const tr = ROOMS.fur('tree', ROOMS.FUR.tree);
      x.drawImage(tr, -36, 98 + dy);
      x.save(); x.translate(RW, 0); x.scale(-1, 1); x.drawImage(tr, -46, 136 + dy); x.restore();

      // Lush grass top lip + dappled leaf shadows + wildflowers
      P.r(0, gy - 4, RW, 11, B.grass[0]);
      P.hl(0, gy - 4, RW, B.grass[1]);
      P.hl(0, gy - 3, RW, B.grass[2]);
      // Dappled canopy shadow patches across the grass lip
      for (let sx = 6; sx < RW; sx += 26) {
        P.r(sx, gy - 2, 10 + (sx % 5), 2, B.grass[3]);
      }
      for (let i = 0; i < RW; i += 2) {
        const gh = 2 + ((i * 7 + (i >> 2)) % 4);
        P.vl(i, gy - 4 - gh, gh, i % 4 === 0 ? B.grass[1] : i % 6 === 0 ? B.grass[3] : B.grass[2]);
        if (i % 10 === 4) P.p(i + 1, gy - 5, B.grass[3]);
        if (i % 22 === 8) { P.p(i, gy - 6, '#ffffff'); P.p(i, gy - 5, '#ffe868'); }
        else if (i % 26 === 14) { P.p(i, gy - 5, '#ff8aa8'); P.p(i + 1, gy - 5, '#ffd0e0'); }
      }

      // Layered underground earth cutaway: topsoil, organic crooked roots, clay mid-stratum, stones, fossil & glowing gems
      const soilY = gy + 6, soilH = ch - soilY;
      const midY = soilY + Math.round(soilH * 0.36), botY = soilY + Math.round(soilH * 0.68);
      P.r(0, soilY, RW, soilH, B.soil[0]); P.hl(0, soilY, RW, B.soilEdge); P.hl(0, soilY + 1, RW, B.soilHi[0]);
      if (soilH > 20) {
        P.r(0, midY, RW, ch - midY, B.soil[1]);
        P.hl(0, midY, RW, B.soilEdge);
        P.hl(0, midY + 1, RW, B.soilHi[1]);
        for (let dx0 = 0; dx0 < RW; dx0 += 4) P.r(dx0, midY - 1, 2, 1, B.soil[1]);
      }
      if (soilH > 40) {
        P.r(0, botY, RW, ch - botY, B.soil[2]);
        P.hl(0, botY, RW, '#140c10');
        P.hl(0, botY + 1, RW, B.soilHi[2]);
        for (let dx0 = 2; dx0 < RW; dx0 += 4) P.r(dx0, botY - 1, 2, 1, B.soil[2]);
      }
      // Moss overhangs tucked under grass edge
      for (let i = 4; i < RW; i += 8) {
        const d = 2 + Math.floor(PX.hash(i, 1, 17) * 5);
        P.vl(i, soilY, d, B.grass[3]);
        if (d > 3) P.p(i + 1, soilY + 1, B.grass[0]);
      }
      // Organic crooked branching roots tapering into soil
      const rootCols = B.root;
      const drawCrookedRoot = (rx0, rLen, dirSeed) => {
        let cx0 = rx0, cy0 = soilY + 1;
        for (let s = 0; s < rLen; s++) {
          const thick = s < rLen * 0.35 ? 2 : 1;
          const kink = (s > 1 && ((s + dirSeed) % 4 === 0)) ? (PX.hash(rx0, s, 31) > 0.5 ? 1 : -1) : 0;
          cx0 = clamp(cx0 + kink, 2, RW - 4);
          P.r(cx0, cy0, thick, 2, rootCols[2]);
          P.p(cx0, cy0, thick === 2 ? rootCols[1] : rootCols[0]);
          if (thick === 2) P.p(cx0 + 1, cy0 + 1, rootCols[0]);
          // Side rootlet fork
          if (s === Math.floor(rLen * 0.45) || s === Math.floor(rLen * 0.72)) {
            const fd = ((s + rx0) & 1) ? 1 : -1;
            const fx0 = cx0 + fd;
            for (let b = 0; b < 4; b++) {
              P.p(clamp(fx0 + fd * b, 1, RW - 2), cy0 + b, b === 0 ? rootCols[0] : rootCols[2]);
            }
          }
          cy0 += 2;
          if (cy0 >= ch - 2) break;
        }
      };
      for (const [rx0, rLen, dSeed] of [[16, 13, 1], [38, 9, 2], [68, 16, 0], [96, 11, 3], [128, 14, 1], [156, 12, 2]]) {
        if (soilH > 18) drawCrookedRoot(rx0, Math.min(rLen, Math.floor((soilH - 6) / 2)), dSeed);
      }
      // Buried banana peel fossil detail
      if (soilH > 30) {
        const bpX = 46, bpY = Math.min(ch - 14, soilY + Math.round(soilH * 0.54));
        P.r(bpX, bpY, 6, 2, '#9a7a3a'); P.p(bpX + 5, bpY - 1, '#c4a448'); P.r(bpX + 1, bpY + 2, 4, 1, B.soilEdge);
      }
      // Shaded river stones & soil grain
      for (let k = 0; k < Math.max(46, Math.round(soilH * 1.7)); k++) {
        const px = Math.floor(PX.hash(k, 1, 4) * RW);
        const py = soilY + 4 + Math.floor(PX.hash(k, 2, 4) * Math.max(12, soilH - 6));
        if (k % 9 === 0 && px + 5 < RW && py + 3 < ch) {
          P.r(px, py, 5, 3, '#2e1c14'); P.r(px + 1, py, 3, 2, '#867e76'); P.p(px + 1, py, '#bab2aa');
        } else {
          P.p(px, py, k % 5 === 0 ? B.soilHi[0] : k % 3 === 0 ? B.soilEdge : k % 2 ? B.soil[1] : B.soilHi[1]);
        }
      }
      // Faceted glowing crystal gems embedded in deep bedrock stratum
      if (soilH > 40) {
        const gemSpots = [[24, botY + 7, 0], [82, botY + 12, 1], [148, botY + 8, 2], [118, botY + 16, 0], [56, botY + 18, 1], [168, botY + 15, 2]];
        for (const [gx, gy0, gi] of gemSpots) {
          if (gy0 + 5 < ch) {
            x.globalAlpha = 0.28;
            P.ell(gx + 1, gy0 + 1, 5, 4, B.gems[gi]);
            x.globalAlpha = 1;
            P.r(gx - 1, gy0 + 1, 5, 2, B.soilEdge);
            P.r(gx, gy0, 3, 3, B.gems[gi]);
            P.p(gx + 1, gy0 - 1, B.gems[gi]);
            P.p(gx, gy0, '#ffffff');
            P.p(gx + 2, gy0 + 2, B.soilEdge);
          }
        }
      }
    }));
  }

  // Round 13c: jump for the banana games (↑ / W / space, swipe up, or quick tap on Abibyan)
  const JMP = { T: 0.5, H: 20, CD: 0.6, AIR: 0.4 };
  function jumper(m, canJump, Y) {
    m.jt = 0; m.cd = 0; m.jq = 0;
    let downX = null, downY = null, downT = 0, downOnMk = false, maxMove = 0, swiped = false;
    const hist = [];
    const nowMs = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const J = {
      h: () => (m.jt > 0 ? JMP.H * Math.sin(Math.PI * (1 - m.jt / JMP.T)) : 0),
      press() { if (!canJump() || m.jt > 0) return; if (m.cd > 0) { m.jq = 0.25; return; } m.jt = JMP.T; m.jq = 0; snd('jump'); },
      tick(dt) { if (m.jt > 0) { m.jt -= dt; if (m.jt <= 0) { m.jt = 0; m.cd = JMP.CD; } } else if (m.cd > 0) m.cd -= dt; if (m.jq > 0) { m.jq -= dt; if (m.cd <= 0) J.press(); } },
      stop() { if (m.jt > 0) { m.jt = 0; m.cd = JMP.CD; } m.jq = 0; },
      down(x, y) {
        if (x === undefined || y === undefined) { downX = null; downY = null; hist.length = 0; return; }
        const t = nowMs();
        downX = x; downY = y; downT = t; maxMove = 0; swiped = false;
        downOnMk = Math.abs(x - m.x) <= 24 && y >= Y - 86 && y <= Y + 14;
        hist.length = 0; hist.push({ t, x, y });
      },
      move(x, y) {
        if (y === undefined || downY === null) return;
        const xx = x === undefined ? downX : x, t = nowMs();
        maxMove = Math.max(maxMove, Math.hypot(xx - downX, y - downY));
        hist.push({ t, x: xx, y });
        while (hist.length > 1 && t - hist[0].t > 160) hist.shift();
        let anchor = hist[0];
        for (let i = 1; i < hist.length; i++) if (hist[i].y > anchor.y) anchor = hist[i];
        const dyUp = anchor.y - y, dx = Math.abs(xx - anchor.x);
        if (dyUp >= 22 && dx <= dyUp * 1.2) {
          J.press();
          swiped = true;
          hist.length = 0; hist.push({ t, x: xx, y });
        }
      },
      up() {
        if (!swiped && downOnMk && maxMove <= 10 && nowMs() - downT <= 280) J.press();
        downX = null; downY = null; downOnMk = false; hist.length = 0;
      },
      key(k, d) { if (d && (k === 'ArrowUp' || k === 'KeyW' || k === 'Space')) J.press(); },
    };
    return J;
  }

  function cocoHalfSprite(side, fr) {
    const f = ((fr | 0) % 4 + 4) % 4;
    return once('catchCocoHalf_' + side + '_' + f, () => tile(10, 10, (P) => {
      const s = side < 0 ? -1 : 1;
      if (f === 0 || f === 2) {
        // Vertical half cup showing bright white coconut meat rim
        const ox = s < 0 ? 4 : 5;
        P.r(ox - (s < 0 ? 3 : 1), 2, 4, 6, '#2c180e');
        P.r(ox - (s < 0 ? 2 : 0), 3, 2, 4, '#6e4226');
        P.vl(ox + (s < 0 ? 0 : -1), 2, 6, '#ffffff');
        P.vl(ox + (s < 0 ? -1 : 0), 3, 4, '#e6eef2');
      } else {
        // Tilted shell cup
        P.r(2, 4, 6, 4, '#2c180e');
        P.r(3, 5, 4, 2, '#6e4226');
        P.hl(2, f === 1 ? 3 : 7, 6, '#ffffff');
        P.hl(3, f === 1 ? 4 : 6, 4, '#dce8ee');
      }
    }));
  }

  // Pixel-art curved woven bamboo harvest basket (~24px wide) physically gripped by Abibyan's paws
  function drawBasket(ctx, P, bx, by, fillCount, bounceY, fever, gripPaws, gT) {
    const x = Math.round(bx), y = Math.round(by + bounceY);
    // Dynamic mound of golden curved bananas peeking cleanly out above the basket rim
    const pile = clamp(fillCount, 0, 6);
    const spots = [
      [-7, -2, 0], [5, -2, 1], [-2, -3, 0],
      [-5, -4, 1], [3, -4, 0], [0, -5, 0],
    ];
    for (let i = 0; i < pile; i++) {
      const [ox, oy, flip] = spots[i];
      const tx = x + ox, ty = y + oy;
      P.r(tx - 1, ty, 4, 2, '#4a2e10');
      P.r(tx, ty - 1, 3, 3, fever ? '#ffe858' : '#ffd83a');
      P.p(tx + (flip ? 0 : 2), ty - 1, '#fff8b8');
      P.p(tx + (flip ? 2 : 0), ty - 2, '#5a3a18');
      if (fever && i === pile - 1 && (Math.floor((gT || 0) * 10) & 1) === 0) {
        P.p(tx + 1, ty - 2, '#ffffff');
      }
    }
    // Curved side loop handles (left & right)
    for (const s of [-1, 1]) {
      const hx = x + s * 12;
      P.r(hx + (s < 0 ? -1 : 0), y, 2, 4, '#3a2210');
      P.p(hx + (s < 0 ? -1 : 1), y + 1, '#c48e42');
      P.p(hx + (s < 0 ? -1 : 1), y + 2, '#966228');
    }
    // Curved harvest basket outer selout silhouette (~24px wide rim tapering smoothly to rounded base)
    P.r(x - 12, y - 1, 24, 2, '#3a2210');
    P.r(x - 11, y + 1, 22, 2, '#3a2210');
    P.r(x - 10, y + 3, 20, 3, '#3a2210');
    P.r(x - 9, y + 6, 18, 1, '#3a2210');
    P.r(x - 7, y + 7, 14, 1, '#3a2210');
    // Warm sunlit woven crosshatch top rim
    P.hl(x - 11, y, 22, '#eec474');
    for (let col = 0; col < 22; col += 2) {
      P.p(x - 11 + col, y, (col & 2) ? '#f6da94' : '#c89242');
    }
    P.hl(x - 10, y + 1, 20, '#8c5a28');
    // Curved body fill + crosshatch bamboo weave
    P.r(x - 10, y + 2, 20, 1, '#c48e42');
    P.r(x - 9, y + 3, 18, 3, '#c48e42');
    P.r(x - 8, y + 6, 16, 1, '#966228');
    for (let row = 0; row < 4; row++) {
      const span = row === 0 ? 18 : 16;
      const sx = x - (span >> 1);
      for (let col = 0; col < span; col += 2) {
        const dark = ((row + (col >> 1)) & 1) === 0;
        if (dark) P.p(sx + col, y + 2 + row, '#966228');
        else if (row === 0 || row === 2) P.p(sx + col, y + 2 + row, '#e8bc72');
      }
    }
    // Diagonal rim shadow & warm sunlit left curve highlight
    P.vl(x + 8, y + 2, 4, '#7a4a1e');
    P.p(x + 7, y + 6, '#5c3416');
    P.vl(x - 9, y + 2, 3, '#f4d284');
    P.p(x - 8, y + 5, '#e8bc72');
    // Physical gripping plush paw fingers wrapping onto left & right side handles
    if (gripPaws) {
      for (const s of [-1, 1]) {
        const px = x + s * 11 - (s > 0 ? 1 : 2);
        P.r(px, y, 3, 4, '#3a2012');
        P.r(px + (s < 0 ? 0 : 1), y + 1, 2, 2, '#d8a678');
        P.p(px + 1, y + 1, '#f0c8a0');
        // Knuckle seam separating tiny fingers
        P.p(px + 1, y + 3, '#8a5832');
      }
    }
  }

  // Shimmering sapphire-cyan energy shield dome hovering around/above Abibyan when active
  function drawBlueShield(ctx, P, cx, cy, t) {
    const bob = Math.round(Math.sin(t * 6) * 1.2);
    const x = Math.round(cx), y = Math.round(cy + bob);
    drawGlow(ctx, x, y + 2, 18, '#3cbcff', 0.24 + 0.09 * Math.sin(t * 5));
    // Translucent sapphire veil curving down around Abibyan's shoulders
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 7);
    P.ell(x, y + 10, 15, 13, '#2472f2');
    ctx.globalAlpha = 1;
    // Protective crest arc: indigo-navy 1px selout, royal sapphire body, electric cyan rim, ice-cyan highlight
    P.r(x - 13, y + 1, 27, 2, '#0c1b48');
    P.r(x - 11, y - 1, 23, 2, '#0c1b48');
    P.r(x - 8, y - 3, 17, 2, '#0c1b48');
    P.r(x - 4, y - 4, 9, 1, '#0c1b48');
    // Royal sapphire body & cyan crest bevel
    P.r(x - 12, y + 1, 25, 1, '#2472f2');
    P.r(x - 10, y - 1, 21, 2, '#2472f2');
    P.r(x - 7, y - 2, 15, 2, '#4ce2ff');
    P.hl(x - 4, y - 3, 9, '#aef4ff');
    P.hl(x - 10, y, 4, '#4ce2ff');
    P.hl(x + 7, y, 4, '#4ce2ff');
    // Side protective energy curve ticks
    P.vl(x - 13, y + 3, 5, '#0c1b48'); P.vl(x - 12, y + 3, 4, '#4ce2ff');
    P.vl(x + 13, y + 3, 5, '#0c1b48'); P.vl(x + 12, y + 3, 4, '#2472f2');
    P.p(x - 11, y + 8, '#4ce2ff'); P.p(x + 11, y + 8, '#2472f2');
    // Center crest jewel glint
    P.p(x, y - 2, '#ffffff');
    P.p(x, y - 1, '#aef4ff');
    // Orbiting white sparkle glints
    for (let i = 0; i < 3; i++) {
      const a = t * 4.5 + i * (Math.PI * 2 / 3);
      const gx = Math.round(x + Math.cos(a) * 14);
      const gy = Math.round(y + 4 + Math.sin(a) * 5);
      P.p(gx, gy, i === 0 ? '#ffffff' : '#aef4ff');
    }
  }

  function Catch() {
    let m, items, spawnT, caught, need, stun, invT = 0, keys = {}, target = null, faceT = 0, faceE = null, K = 1, J = null, sp = mkSpring(), combo = 0, prevJy = 0;
    let swipes = [], snatchItem = null, cheepsModeIdx = 0, cheepsStats = { swats: 0, snatches: 0, drops: 0 };
    let magnetT = 0, shieldOn = false, basketBounce = 0, prevDir = 0, nearCd = 0;
    let cracks = [], catchHop = 0;
    const ch0 = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const Y = ch0 > RH ? ch0 - 66 : 292;
    const g = {
      snapY: 180,
      init(L) {
        m = { x: 90, vx: 0, step: 0 };
        items = []; swipes = []; cracks = []; snatchItem = null;
        cheepsModeIdx = 0; cheepsStats = { swats: 0, snatches: 0, drops: 0 };
        spawnT = 0.8; stun = 0; invT = 0; combo = 0; prevJy = 0;
        magnetT = 0; shieldOn = false; basketBounce = 0; prevDir = 0; nearCd = 0; catchHop = 0;
        sp = mkSpring(); K = GK(0.7);
        J = jumper(m, () => !api.over_ && stun <= 0, Y);
        setup(L);
      },
      zone: () => [Y - 76 * K, Y - 34 * K, (18 + 10 * GAME.fat()) * (0.5 + 0.5 * K)], // Round 10 #7 & Round 59: generous reach for edge-to-edge catching
      get jy() { return J ? J.h() : 0; }, get m() { return m; }, get items() { return items; }, get invT() { return invT; },
      st: () => ({ need, caught, invT, stun }),
      cheepsStats: () => Object.assign({}, cheepsStats),
      onLevel(L) { setup(L); api.heal(); },
      demo() { items.push({ type: 'banana', x: 70, y: 210, vy: 0, ph: 0 }, { type: 'coconut', x: 130, y: 190, vy: 0, ph: 0 }, { type: 'gold', x: 40, y: 230, vy: 0, ph: 0 }); },
      cheepsCooldown() { return rnd(4.2, 6.0); },
      cheepsPickMode() {
        const mode = ['swat', 'drop'][cheepsModeIdx++ % 2];
        if (mode === 'swat') {
          const hasHi = items.some((it) => (it.type === 'gold' || it.type === 'bunch') && it.y > 40 && it.y < Y - 82 && !it.snatch);
          if (hasHi) return 'snatch';
        }
        return mode;
      },
      cheepsAnchor() {
        if (snatchItem && items.indexOf(snatchItem) >= 0) {
          return { x: Math.round(snatchItem.x), y: Math.round(snatchItem.y) };
        }
        const tg = items.find((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 44 && it.y < Y - 75);
        return tg ? { x: Math.round(tg.x), y: Math.round(tg.y) } : { x: 90, y: 112 };
      },
      cheepsApply(ev) {
        const mode = (ev && ev.opts && ev.opts.mode) || (ev && ev.mode) || 'swat';
        const side = (ev && ev.side) || 1;
        // Mode 1: Snatch golden/bunch banana mid-air unless player intercepts
        if (mode === 'snatch' || mode === 'swat') {
          const hi = items.find((it) => (it.type === 'gold' || it.type === 'bunch') && it.y > 40 && it.y < Y - 82 && !it.snatch);
          if (hi && (mode === 'snatch' || Math.random() < 0.65)) {
            hi.snatch = { t: 0, dur: 1.45, holdY: clamp(hi.y, 88, Y - 96), side };
            hi.vy = -22; hi.vx = 0;
            snatchItem = hi;
            cheepsStats.snatches++;
            api.ring(hi.x, hi.y, 4, 16, '#d8ff72', 0.34);
            snd('cheeps_scream');
            flt(hi.x, hi.y - 12, 'Моё!');
            return { pawTarget: { x: Math.round(hi.x), y: Math.round(hi.y) }, handledHazards: true };
          }
        }
        // Mode 2: Swat up to 2 falling bananas sharply sideways across lanes
        if (mode === 'swat') {
          const cands = items.filter((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 36 && it.y < Y - 76 && !it.swatted && !it.snatch).slice(0, 2);
          if (cands.length) {
            for (const tg of cands) {
              const pushDir = tg.x < 48 ? 1 : tg.x > 132 ? -1 : (tg.x < m.x ? -1 : 1);
              tg.vx = pushDir * rnd(135, 175);
              tg.vy = Math.max(52, tg.vy * 0.9);
              tg.swatted = 1;
              swipes.push({ x: tg.x, y: tg.y, dir: pushDir, t: 0.36, dur: 0.36 });
              api.stars(tg.x, tg.y, '#d8ff72', 5);
            }
            cheepsStats.swats++;
            snd('whoosh');
            return { pawTarget: { x: Math.round(cands[0].x), y: Math.round(cands[0].y) }, handledHazards: true };
          }
        }
        // Mode 3: Drop 1-2 distinct glowing green booger / rotten-peel hazards (always leave safe corridor >= 44px)
        if (!M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.addHazard) {
          const cnt = api.level >= 8 ? 2 : 1;
          const sx0 = clamp(side < 0 ? 52 : 128, 22, 158);
          const bads = items.filter((it) => (it.type === 'coconut' || it.type === 'bee') && it.y < Y - 40);
          const used = [];
          for (let k = 0; k < cnt; k++) {
            const lanes = [34, 72, 108, 146].filter((lx) =>
              used.every((ux) => Math.abs(ux - lx) >= 48) &&
              bads.every((b) => Math.abs(b.x - lx) >= 34)
            );
            const tx = lanes.length ? lanes[Math.floor(Math.random() * lanes.length)] : (k === 0 ? (side < 0 ? 64 : 116) : (side < 0 ? 132 : 48));
            used.push(tx);
            CHEEPS.mg.addHazard({
              x: sx0, y: 74,
              vx: clamp((tx - sx0) * 0.55, -36, 36),
              vy: 94 + Math.min(35, api.level * 2),
              r: 6,
              kind: k === 1 ? 'rotten' : 'booger',
              life: 4.5,
            });
          }
          cheepsStats.drops++;
          snd('cheeps_splat');
          api.stars(sx0, 74, '#9eff3a', 4);
          return { pawTarget: { x: Math.round(sx0), y: 88 }, handledHazards: true };
        }
        return { pawTarget: { x: 90, y: 118 }, handledHazards: true };
      },
      cheepsBonked() {
        if (snatchItem) {
          snatchItem.snatch = false;
          snatchItem.vx = 0;
          snatchItem.vy = Math.max(85, snatchItem.vy || 0);
          snatchItem = null;
        }
        if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.clearHazards) CHEEPS.mg.clearHazards();
      },
      update(dt) {
        const L = api.level, f = GAME.fat();
        spawnT -= dt;
        if (spawnT <= 0 && !api.over_) { spawn(L); spawnT = Math.max(0.38, 0.92 - 0.14 * Math.sqrt(Math.max(0, L - 1))) * rnd(0.78, 1.22); }
        const spd = 165 * (1 - 0.3 * f);
        let dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
        if (dir) target = null;
        const spA = spd * (m.jt > 0 ? JMP.AIR : 1);
        if (stun > 0) { stun -= dt; m.vx = 0; }
        else if (target !== null) { const d = target - m.x; m.vx = Math.sign(d) * Math.min(Math.abs(d) * 12, spA); }
        else m.vx = dir * spA;
        if (api.over_) m.vx = 0;
        m.x = clamp(m.x + m.vx * dt, 6, 174);
        if (Math.abs(m.vx) > 25) m.step += dt;
        if (faceT > 0) faceT -= dt;
        if (invT > 0) invT -= dt;
        if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
        if (nearCd > 0) nearCd = Math.max(0, nearCd - dt);
        if (basketBounce > 0) basketBounce = Math.max(0, basketBounce - dt * 16);
        if (catchHop > 0) catchHop = Math.max(0, catchHop - dt * 15);
        if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - dt * 5);
        J.tick(dt);
        for (let i = swipes.length - 1; i >= 0; i--) {
          swipes[i].t -= dt;
          if (swipes[i].t <= 0) swipes.splice(i, 1);
        }
        for (let i = cracks.length - 1; i >= 0; i--) {
          const c = cracks[i];
          c.t -= dt;
          if (c.t <= 0) { cracks.splice(i, 1); continue; }
          if (c.kind === 'half') {
            c.vy += 290 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.fr += c.spin * dt;
            if (c.y >= Y + 1) {
              c.y = Y + 1;
              c.vy = -Math.abs(c.vy) * 0.34;
              c.vx *= 0.68;
              c.spin *= 0.6;
            }
          } else if (c.kind === 'milk') {
            c.vy += 210 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
          }
        }
        const hw = (18 + 10 * f) * (0.5 + 0.5 * K), jy = J.h();
        // Direction reversal skid dust puffs + grass flecks when turning sharply on ground
        const curDir = Math.abs(m.vx) > 45 ? Math.sign(m.vx) : 0;
        if (curDir !== 0 && prevDir !== 0 && curDir !== prevDir && jy === 0 && stun <= 0) {
          api.dust(m.x - curDir * 6, Y + 1, '#e0cc9c', 5);
          for (let k = 0; k < 3; k++) {
            fx.spawn('crumb', m.x - curDir * 5, Y - 1, { c: k === 0 ? '#98ea68' : '#d8c498', sz: 1, vx: -curDir * rnd(18, 42), vy: rnd(-38, -14), g: 180, life: 0.35, floor: Y + 2 });
          }
          gSquish(sp, 1.12, 0.90, 0.08);
        }
        if (curDir !== 0) prevDir = curDir;

        if (prevJy === 0 && jy > 0) { gSquish(sp, 0.82, 1.22); api.dust(m.x, Y + 1, '#c8b48c', 4); }
        else if (prevJy > 0 && jy === 0) { gSquish(sp, 1.24, 0.78); api.dust(m.x, Y + 1, '#c8b48c', 5); }
        prevJy = jy;
        const lean = stun > 0 ? Math.sin(M.gT * 36) * 0.12 : clamp(m.vx * 0.0011, -0.13, 0.13);
        gSpring(sp, 1, 1, lean, dt);
        const atLeft = m.x <= 16, atRight = m.x >= 164;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it.snatch) {
            it.snatch.t += dt;
            if (it.snatch.t < it.snatch.dur) {
              it.y = it.snatch.holdY - it.snatch.t * 16 + Math.sin(M.gT * 18) * 2;
            } else {
              it.vy = -190;
              it.y += it.vy * dt;
              if (it.y < -18) {
                if (snatchItem === it) snatchItem = null;
                items.splice(i, 1);
                continue;
              }
            }
          } else {
            it.y += it.vy * dt;
          }
          // Rainbow Magnet pulls nearby good fruit toward basket
          const isFruit = it.type === 'banana' || it.type === 'gold' || it.type === 'bunch';
          if (magnetT > 0 && isFruit && !it.snatch && !api.over_) {
            const dxM = m.x - it.x;
            const dyM = (Y - 52 * K - jy) - it.y;
            const distM = Math.hypot(dxM, dyM);
            if (distM < 92 && distM > 2) {
              const pull = (1 - distM / 92) * 260 + 90;
              it.x += (dxM / distM) * pull * dt;
              it.y += (dyM / distM) * pull * 0.55 * dt;
            }
          }
          if (it.vx) {
            it.x += it.vx * dt; it.vx *= Math.exp(-3.2 * dt);
            if (Math.abs(it.vx) < 2) it.vx = 0;
            if (it.x < 10) { it.x = 10; it.vx = Math.abs(it.vx) * 0.6; }
            else if (it.x > 170) { it.x = 170; it.vx = -Math.abs(it.vx) * 0.6; }
          }
          if (it.type === 'bee') it.x = clamp(it.x0 + Math.sin(M.gT * 3 + it.ph) * 26, 8, 172);
          const isBad = it.type === 'coconut' || it.type === 'bee';
          const hitHw = isBad ? Math.max(8, (12 + 4 * f) * K) : hw;
          const snatchReach = (it.snatch && jy > 4) ? 14 : 0;
          const caught = isBad ? Math.abs(it.x - m.x) < hitHw : (Math.abs(it.x - m.x) < hw) || (atLeft && it.x <= m.x + hw) || (atRight && it.x >= m.x - hw);
          if (!api.over_ && (!isBad || invT <= 0) && it.y > Y - (isBad ? 70 : 76) * K - jy - snatchReach && it.y < Y - (isBad ? 34 : 22) * K - jy + snatchReach && caught) {
            const wasSnatch = !!it.snatch;
            if (snatchItem === it) snatchItem = null;
            items.splice(i, 1);
            if (wasSnatch) {
              api.bonus(1, it.x, it.y - 10);
              flt(it.x, it.y - 18, 'Отбил! +1');
              snd('happy');
            }
            got(it);
            continue;
          }
          // Near-miss dodge detection on coconuts passing close to Abibyan
          if (!api.over_ && it.type === 'coconut' && !it.nearMissed && stun <= 0 && it.y > Y - 34 * K - jy && it.y < Y - 8) {
            const dxN = Math.abs(it.x - m.x);
            if (dxN >= hitHw && dxN <= hitHw + 16) {
              it.nearMissed = 1;
              if (nearCd <= 0) {
                nearCd = 1.25;
                api.bonus(1, m.x, Y - 56 * K - jy);
                api.popnum(clamp(m.x, 28, 152), Y - 58 * K - jy, 'БЛИЗКО! +1', '#a8ff88', 0.58);
                api.stars(m.x, Y - 42 * K - jy, '#a8ff88', 4);
                snd('happy');
              }
            }
          }
          if (it.y > Y + 6) {
            items.splice(i, 1);
            if (it.type === 'banana' || it.type === 'bunch') {
              const prevC = combo; combo = 0;
              if (prevC >= 3) api.popnum(clamp(it.x, 16, 164), Y - 8, '×0', '#d8b098', 0.45);
              for (let k = 0; k < 4; k++) fx.spawn('crumb', it.x, Y + 2, { c: '#f4d03a', vx: rnd(-30, 30), vy: rnd(-50, -20), g: 300, life: 0.5, floor: Y + 4 });
            }
            if (it.type === 'coconut') {
              snd('hit');
              api.dust(it.x, Y + 1, '#b8946e', 5);
              // Two spinning cracked coconut shell halves with bright white meat rim
              cracks.push({ kind: 'half', side: -1, x: it.x - 3, y: Y - 3, vx: rnd(-46, -26), vy: rnd(-105, -78), fr: 0, spin: -11, t: 0.92, dur: 0.92 });
              cracks.push({ kind: 'half', side: 1, x: it.x + 3, y: Y - 3, vx: rnd(26, 46), vy: rnd(-105, -78), fr: 1, spin: 11, t: 0.92, dur: 0.92 });
              // White coconut milk splash droplets & puddle ripple
              cracks.push({ kind: 'puddle', x: it.x, y: Y + 1, t: 0.85, dur: 0.85 });
              for (let k = 0; k < 8; k++) {
                cracks.push({
                  kind: 'milk',
                  x: it.x + rnd(-2, 2),
                  y: Y - 2,
                  vx: rnd(-44, 44),
                  vy: rnd(-96, -34),
                  sz: k < 3 ? 2 : 1,
                  t: 0.48 + rnd(0, 0.14),
                  dur: 0.62,
                });
              }
              for (let k = 0; k < 3; k++) {
                fx.spawn('crumb', it.x, Y, { c: '#6e4226', sz: 2, vx: rnd(-26, 26), vy: rnd(-55, -24), g: 280, life: 0.55, floor: Y + 3 });
              }
            }
          }
        }
        // Cheeps L6+ sabotaged hazards
        if (!M.quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (invT <= 0 && Math.abs(h.x - m.x) < 12 && h.y > Y - 70 * K - jy && h.y < Y - 30 * K - jy) {
              const kind = h.kind;
              CHEEPS.mg.hitHazard(i);
              if (shieldOn) {
                consumeShield(h.x, h.y);
                break;
              }
              invT = 0.85; stun = 0.6; combo = 0; sp.flash = 0.85; api.kick(0, 3); J.stop(); gSquish(sp, 1.24, 0.78, 0.14);
              for (let k = 0; k < 6; k++) fx.spawn('crumb', m.x + rnd(-6, 6), Y - 48 * K - jy, { c: k % 2 ? '#9eff3a' : '#4a8f1c', sz: 2, vx: rnd(-32, 32), vy: rnd(-38, 10), g: 180, life: 0.5 });
              flt(m.x, Y - 56 * K, kind === 'rotten' ? 'Гнилушка!' : 'Фу! Козюля!');
              api.hurt();
              break;
            }
          }
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        const gy = (!M.quiet && ch > RH) ? Y : ch - 28;
        const lvlSafe = Math.max(1, api.level || 1);
        const mood = ((Math.floor((lvlSafe - 1) / 2) % 4) + 4) % 4;
        const B = CATCH_BIOMES[mood] || CATCH_BIOMES[0];
        const fever = combo >= 5 && !api.over_;
        ctx.drawImage(bgCatch(ch, gy, mood), 0, 0);

        // Drifting clouds
        ctx.globalAlpha = B.cloudA;
        for (let k = 0; k < 3; k++) {
          const cx = ((k * 72 + M.gT * (4 + k * 1.4)) % 236) - 28;
          ROOMS.cloud(P, cx, (ch > RH ? 76 : 44) + k * 28, 0.72 - k * 0.1);
        }
        ctx.globalAlpha = 1;

        // Continuous frothy animated pixel waterfall cascade, rising mist billows & pool ripples
        const dy = gy - 292;
        const wfX = 125, wfW = 13, wfTop = 198 + dy, wfH = Math.max(24, gy - wfTop - 10);
        const scroll = Math.floor(M.gT * 42);
        // Crest foam spilling over rocky lip
        P.hl(wfX - 1, wfTop, wfW + 2, B.water[1]);
        P.hl(wfX, wfTop + 1, wfW, '#ffffff');
        // Unbroken continuous vertical water ribbons (subtle sinusoidal shimmer across width)
        for (let col = 0; col < wfW; col++) {
          const speed = (col % 3 === 0) ? 1.25 : 0.9;
          const phase = Math.floor(scroll * speed) + col * 7;
          const isEdge = col === 0 || col === wfW - 1;
          const isMain = col === 3 || col === 4 || col === 8 || col === 9;
          if (isEdge) {
            P.vl(wfX + col, wfTop + 2, wfH - 2, B.water[2]);
          } else if (isMain) {
            P.vl(wfX + col, wfTop + 2, wfH - 2, B.water[1]);
            // Subtle darker water wave bands scrolling inside main froth stream (never empty dotted gaps)
            for (let y = (phase % 14); y < wfH - 2; y += 14) {
              P.vl(wfX + col, wfTop + 2 + y, Math.min(4, wfH - 2 - y), B.water[0]);
            }
          } else {
            P.vl(wfX + col, wfTop + 2, wfH - 2, B.water[0]);
            for (let y = ((phase + 5) % 12); y < wfH - 2; y += 12) {
              P.vl(wfX + col, wfTop + 2 + y, Math.min(5, wfH - 2 - y), B.water[1]);
            }
          }
        }
        // Bright continuous vertical center highlight streak
        P.vl(wfX + 6, wfTop + 2, wfH - 2, '#ffffff');
        // Plunge pool animated ripples & rising frothy mist clouds
        const mistY = wfTop + wfH;
        const rip = Math.floor(M.gT * 10) % 6;
        ctx.globalAlpha = 0.55;
        P.hl(wfX - 3 - rip, mistY + 1, 19 + rip * 2, B.water[1]);
        ctx.globalAlpha = 0.28 + 0.10 * Math.sin(M.gT * 4.5);
        const m1 = Math.round(Math.sin(M.gT * 2.8) * 2);
        const m2 = Math.round(Math.cos(M.gT * 3.2) * 2);
        P.ell(wfX + 6, mistY - 1, 11 + m1, 4, B.water[1]);
        P.ell(wfX + 1, mistY - 3 - Math.abs(m2), 5, 2, '#ffffff');
        P.ell(wfX + 11, mistY - 2 - Math.abs(m1), 4, 2, '#ffffff');
        // Soft rising mist wisps blending into grass & cliff
        for (let w = 0; w < 3; w++) {
          const wt = (M.gT * 0.7 + w * 0.33) % 1;
          ctx.globalAlpha = (1 - wt) * 0.24;
          P.ell(wfX + 3 + w * 4 + Math.round(Math.sin(M.gT * 2 + w) * 2), mistY - 3 - Math.round(wt * 12), 3, 2, B.water[1]);
        }
        ctx.globalAlpha = 1;
        // Jumping spray droplets near plunge pool
        for (let sp0 = 0; sp0 < 3; sp0++) {
          const st = (M.gT * 3.2 + sp0 * 0.37) % 1;
          const sx = wfX + 2 + sp0 * 4 + Math.round((sp0 - 1) * st * 8);
          const sy = mistY - 2 - Math.round(Math.sin(st * Math.PI) * 7);
          P.p(sx, sy, '#ffffff');
        }

        // Swaying edge palm frond silhouettes breathing with breeze
        const palmSw = Math.round(Math.sin(M.gT * 1.7) * 2);
        for (const [fx0, fy0, dir] of [[8, 98 + dy, 1], [172, 134 + dy, -1]]) {
          P.r(fx0, fy0, dir * 18, 2, B.bush[1]);
          P.r(fx0 + dir * (14 + palmSw), fy0 + 2, dir * 9, 2, B.bush[2]);
          P.r(fx0 + dir * (6 + palmSw), fy0 - 3, dir * 12, 2, B.bush[2]);
        }

        // Swaying top jungle canopy leaf clusters framing edges below #ghud (never blocking score pills)
        const linY = ch > RH ? 52 : 20;
        const cSway = Math.round(Math.sin(M.gT * 1.4) * 1.5);
        for (const [cx0, cw, side] of [[-4, 34, 1], [RW - 30, 34, -1]]) {
          const ox = side * cSway;
          P.ell(cx0 + cw / 2 + ox, linY + 2, cw / 2, 7, B.canopy[0]);
          P.ell(cx0 + cw / 2 - side * 3 + ox, linY + 1, cw / 2 - 4, 5, B.canopy[1]);
          P.ell(cx0 + (side > 0 ? 10 : cw - 10) + ox, linY, 9, 3, B.canopy[2]);
          P.hl(cx0 + (side > 0 ? 6 : cw - 14) + ox, linY - 1, 7, B.canopy[3]);
          // Individual hanging leaf tips
          for (let lf = 0; lf < 3; lf++) {
            const lx0 = cx0 + 6 + lf * 10 + ox;
            const lTip = linY + 8 + (lf % 2) * 3;
            P.r(lx0, lTip - 2, 3, 2, B.canopy[1]);
            P.p(lx0 + 1, lTip, B.canopy[2]);
          }
        }
        // Hanging top canopy lianas below #ghud
        for (const [lx, len] of [[18, 22], [58, 14], [124, 18], [162, 24]]) {
          const sw = Math.round(Math.sin(M.gT * 1.6 + lx * 0.1) * 1.6);
          for (let y = 0; y < len; y += 3) {
            const ox = Math.round(sw * (y / len));
            P.r(lx + ox, linY + y, 1, 3, B.grass[3]);
            if ((y % 6) === 0) P.p(lx + ox + (lx % 2 ? 1 : -1), linY + y + 1, B.bush[2]);
          }
        }

        // Atmospheric biome particles: pollen / monsoon rain streaks / fireflies
        if (B.rain) {
          ctx.globalAlpha = 0.28;
          for (let r0 = 0; r0 < 14; r0++) {
            const rx0 = Math.round(((r0 * 17 + M.gT * 42) % (RW + 20)) - 10);
            const ry0 = Math.round((r0 * 29 + M.gT * 185) % Math.max(80, gy));
            P.vl(rx0, ry0, 4, '#c8e8ff');
            P.p(rx0 - 1, ry0 + 4, '#e4f4ff');
          }
          ctx.globalAlpha = 1;
        } else if (B.fireflies) {
          for (let f0 = 0; f0 < 10; f0++) {
            const fx0 = Math.round(14 + ((f0 * 29 + M.gT * 6) % 152));
            const fy0 = Math.round(gy - 16 - ((f0 * 19 + Math.sin(M.gT * 1.8 + f0) * 14) % 98));
            ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(M.gT * 3 + f0));
            P.p(fx0, fy0, f0 % 3 === 0 ? '#88ffe4' : '#e8ff88');
          }
          ctx.globalAlpha = 1;
        } else {
          for (let p0 = 0; p0 < 6; p0++) {
            const px0 = Math.round(12 + ((p0 * 37 + M.gT * (7 + p0)) % 156));
            const py0 = Math.round(gy - 22 - ((p0 * 23 + Math.sin(M.gT * 1.3 + p0) * 10) % 92));
            ctx.globalAlpha = 0.32 + 0.38 * Math.abs(Math.sin(M.gT * 2 + p0));
            P.p(px0, py0, B.pollen);
          }
          ctx.globalAlpha = 1;
        }

        // Subterranean animated worm, ant, twinkling crystal gems & drifting earth fireflies
        if (ch - gy > 36) {
          const soilY = gy + 6, soilH = ch - soilY;
          const botY = soilY + Math.round(soilH * 0.68);
          const wx = Math.round(118 + Math.sin(M.gT * 1.1) * 14), wy = gy + 26;
          P.r(wx, wy, 4, 2, '#d88890'); P.p(wx + (Math.floor(M.gT * 4) & 1), wy - 1, '#e8a4aa');
          const ax = Math.round(28 + ((M.gT * 8) % 62)), ay = gy + 18;
          P.p(ax, ay, '#22120c'); P.p(ax + 2, ay, '#22120c');
          // Twinkling subterranean crystal sparkles
          if (soilH > 40) {
            const gemSpark = [[24, botY + 7], [82, botY + 12], [148, botY + 8], [118, botY + 16]];
            const gIdx = Math.floor(M.gT * 2.5) & 3;
            const [gx, gy0] = gemSpark[gIdx];
            if (gy0 + 2 < ch) {
              ctx.globalAlpha = 0.5 + 0.5 * Math.sin(M.gT * 9);
              P.p(gx + 1, gy0 - 1, '#ffffff');
              P.p(gx - 1, gy0 + 1, '#ffffff');
              ctx.globalAlpha = 1;
            }
          }
          // Drifting glowing subterranean fireflies floating through earth pockets
          for (let ef = 0; ef < 4; ef++) {
            const ex = Math.round(22 + ((ef * 43 + M.gT * (4 + ef * 0.8)) % 136));
            const ey = Math.round(soilY + 10 + ((ef * 13 + Math.sin(M.gT * 1.6 + ef * 2.1) * 6) % Math.max(12, soilH - 16)));
            const pulse = 0.25 + 0.75 * Math.abs(Math.sin(M.gT * 2.8 + ef * 1.7));
            ctx.globalAlpha = pulse * 0.35;
            P.ell(ex, ey, 3, 2, B.gems[ef % 3]);
            ctx.globalAlpha = pulse;
            P.p(ex, ey, '#ffffcc');
          }
          ctx.globalAlpha = 1;
        }

        // Animated swaying grass blades
        for (let wx = 4; wx < RW; wx += 10) {
          const sw = Math.round(Math.sin(M.gT * 2.4 + wx * 0.17));
          P.p(wx + sw, gy - 8, wx % 20 === 4 ? B.grass[1] : B.grass[2]);
        }

        // Warm key sun bloom & shifting diagonal god rays through swaying canopy
        if (!B.moon || fever) {
          mgDiffuse(ctx, 144, ch > RH ? 82 : 56, 44, 34, B.sunHalo, fever ? 0.32 : 0.24, { core: 0.35, coreCol: B.sunCore });
          drawSunRays(ctx, gy, M.gT + cSway * 0.12, fever ? '#ffe878' : B.rayCol, fever ? Math.min(0.26, B.rayA + 0.10) : B.rayA);
        }

        // Items + pulsing red impact telegraphs for coconuts + dynamic ground shadows + top ! warnings
        const warnY = ch > RH ? 70 : 34;
        for (const it of items) {
          const isBad = it.type === 'coconut' || it.type === 'bee';
          if (isBad && it.y < 60) {
            const wx = clamp(Math.round(it.x), 8, RW - 8), bl = (Math.floor(M.gT * 14) & 1);
            P.r(wx - 4, warnY - 1, 9, 9, '#2c1824');
            P.r(wx - 3, warnY, 7, 7, bl ? '#ff4858' : '#ffd23a');
            P.r(wx, warnY + 1, 1, 3, '#2c1824'); P.p(wx, warnY + 5, '#2c1824');
          }
          if (it.type === 'coconut' && it.y > 0 && it.y < Y) {
            // Pulsing red ground-impact telegraph circle + growing drop shadow
            const hFrac = clamp(1 - (Y - it.y) / 210, 0.15, 1);
            const pulse = 0.5 + 0.5 * Math.sin(M.gT * (10 + 16 * hFrac));
            const rTel = Math.round(4 + 7 * hFrac);
            const ix = Math.round(it.x);
            ctx.globalAlpha = 0.25 + 0.45 * hFrac * pulse;
            P.ell(ix, Y + 1, rTel + 2, 3, '#ff3848');
            ctx.globalAlpha = 1;
            P.shadow(ix, Y + 1, Math.round(3 + 5 * hFrac), 2, 0.16 + 0.24 * hFrac);
          } else if (it.y > Y - 140 && it.y < Y) {
            const hFrac = clamp(1 - (Y - it.y) / 140, 0.15, 1);
            P.shadow(Math.round(it.x), Y + 1, Math.round(3 + 5 * hFrac), 2, 0.10 + 0.16 * hFrac);
          }
          if (it.snatch) {
            const ix = Math.round(it.x), iy = Math.round(it.y);
            for (let dyS = 8; dyS < iy - 54; dyS += 6) P.r(ix - 1, iy - dyS, 2, 3, '#d8ff72');
            drawGlow(ctx, ix, iy, 15, '#d8ff72', 0.42 + 0.2 * Math.sin(M.gT * 18));
          }
          drawItem(ctx, P, it);
        }

        // Cheeps hazard warning pips
        if (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          for (const h of CHEEPS.mg.hazards()) if (h.y < 60) {
            const wx = clamp(Math.round(h.x), 8, RW - 8);
            P.r(wx - 4, warnY - 1, 9, 9, '#242c0c'); P.r(wx - 3, warnY, 7, 7, '#a8ff44');
            P.r(wx, warnY + 1, 1, 3, '#242c0c'); P.p(wx, warnY + 5, '#242c0c');
          }
        }

        // Cheeps paw swipe trails
        if (swipes.length) {
          for (const sw of swipes) {
            const k = clamp(sw.t / sw.dur, 0, 1);
            const sx = Math.round(sw.x), sy = Math.round(sw.y);
            ctx.save();
            ctx.globalAlpha = k;
            for (let j = -2; j <= 2; j++) {
              const ox = Math.round((2 - Math.abs(j)) * 3 * sw.dir);
              P.r(sx + ox - sw.dir * 6, sy + j * 4, 8, 2, j === 0 ? '#ffffff' : '#d8ff72');
            }
            ctx.restore();
          }
        }

        // Cracking coconut halves & white milk splashes on ground impact
        if (cracks.length) {
          for (const c of cracks) {
            const a = clamp(c.t / c.dur, 0, 1);
            ctx.globalAlpha = a;
            if (c.kind === 'puddle') {
              const rw = Math.round(6 + (1 - a) * 6);
              P.ell(Math.round(c.x), Math.round(c.y), rw, 2, '#f2f6fa');
              P.hl(Math.round(c.x - rw + 2), Math.round(c.y), Math.max(2, rw * 2 - 4), '#ffffff');
            } else if (c.kind === 'milk') {
              P.r(Math.round(c.x), Math.round(c.y), c.sz, c.sz, '#ffffff');
            } else if (c.kind === 'half') {
              const img = cocoHalfSprite(c.side, Math.floor(c.fr));
              ctx.drawImage(img, Math.round(c.x - 5), Math.round(c.y - 5));
            }
          }
          ctx.globalAlpha = 1;
        }

        // Abibyan ground shadow, Combo Fever aura & Rainbow Magnet aura
        const f = GAME.fat(), jy = J.h();
        const hopY = Math.round(Math.sin(clamp(catchHop / 3, 0, 1) * Math.PI) * 3);
        const visJy = Math.round(jy) + hopY;
        P.shadow(m.x, Y + 1, (14 + 8 * f) * K * (1 - visJy / 60) * sp.sx, 3, 0.26 - visJy / 200);
        if (fever) {
          drawGlow(ctx, m.x, Y - 24 * K - visJy, 26, '#ffe066', 0.30 + 0.14 * Math.sin(M.gT * 10));
          for (let g0 = 0; g0 < 3; g0++) {
            const gx = Math.round(m.x + Math.sin(M.gT * 5 + g0 * 2.1) * 15);
            const gyy = Math.round(Y - 12 - ((M.gT * 26 + g0 * 14) % 42) - visJy);
            P.p(gx, gyy, g0 === 0 ? '#fffce0' : '#ffd848');
          }
        }
        if (magnetT > 0 && !api.over_) {
          const rCol = ['#ff78a8', '#ffe066', '#68f2ff', '#a8ff78'][Math.floor(M.gT * 10) & 3];
          drawGlow(ctx, m.x, Y - 30 * K - visJy, 34, rCol, 0.22 + 0.1 * Math.sin(M.gT * 12));
          // Orbiting magnetic spark dots
          for (let s0 = 0; s0 < 4; s0++) {
            const a = M.gT * 6 + s0 * 1.57;
            P.r(Math.round(m.x + Math.cos(a) * 24), Math.round(Y - 32 * K - visJy + Math.sin(a) * 12), 2, 2, rCol);
          }
        }

        // Articulated Abibyan sprite (strictly rn0..rn5 for running, w0..w5 for walking)
        let near = null;
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.type !== 'coconut' && it.type !== 'bee') {
            if (!near || it.y > near.y) near = it;
          }
        }
        const eager = !!(near && near.y > Y - 150 && Math.abs(near.x - m.x) < 62);
        const holdingBasket = !api.over_ && stun <= 0;
        const p = mp(0.7, { pose: holdingBasket ? 'hold' : ((eager || faceT > 0) ? 'catch' : 'idle'), tailMood: 'happy' });
        if (near) p.eyes.look = [Math.abs(near.x - m.x) < 8 ? 0 : Math.sign(near.x - m.x), eager ? -1 : 0];
        if (eager && faceT <= 0 && stun <= 0) { p.eyes.mode = 'wide'; p.mouth = 'o'; }
        const avx = Math.abs(m.vx);
        if (avx > 55) {
          const f6 = Math.floor(m.step * 14) % 6;
          p.legs = 'rn' + f6;
          p.wdir = Math.sign(m.vx);
          p.hatDx = -p.wdir;
          p.hy = (f6 === 1 || f6 === 4) ? 1 : 0;
        } else if (avx > 20) {
          const f6 = Math.floor(m.step * 10) % 6;
          p.legs = 'w' + f6;
          p.wdir = Math.sign(m.vx);
          p.hatDx = -p.wdir;
          p.hy = (f6 === 1 || f6 === 4) ? 1 : 0;
        }
        // Physically anchor Abibyan's foreground arms onto the basket's side handles at chest/waist level
        const bDirPx = avx > 20 ? Math.sign(m.vx) * 2 : 0;
        const bDirM = bDirPx / (0.7 * K);
        const armY = (jy > 0 ? -32 : (eager || faceT > 0) ? -30 : -28) + basketBounce * 1.4;
        if (holdingBasket) {
          p.armL = [-16 + bDirM, armY, 1];
          p.armR = [16 + bDirM, armY, 1];
        }
        if (stun > 0) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; p.pose = 'fall'; p.ear = -1; }
        else if (faceT > 0) { p.eyes = faceE === 'happy' ? { mode: 'happy' } : { mode: 'wide' }; p.mouth = 'laugh'; p.ear = 1; }
        if (jy > 0 && stun <= 0) { p.legs = 'tuck'; p.ear = 1; p.hatLag = 1; }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'idle'; p.tear = 1; }
        const blinkInv = invT > 0 && stun <= 0 && !api.over_ && (Math.floor(M.gT * 16) & 1);
        if (blinkInv) { ctx.save(); ctx.globalAlpha = 0.55; }
        drawM(ctx, p, m.x, Y - visJy, sp);

        // Curved woven bamboo harvest basket held cleanly below Abibyan's face/chin
        if (holdingBasket) {
          const basketY = Y - visJy + Math.round(armY * 0.7 * K);
          const fillCount = Math.min(6, Math.max(Math.floor(caught / 2), combo));
          drawBasket(ctx, P, m.x + bDirPx, basketY, fillCount, 0, fever, true, M.gT);
        }
        // Active Sapphire-Cyan Shield Dome over Abibyan
        if (shieldOn && !api.over_) {
          drawBlueShield(ctx, P, m.x, Y - visJy - 56 * K, M.gT);
        }
        if (blinkInv) ctx.restore();
        if (stun > 0) {
          for (let i = 0; i < 3; i++) {
            const a = M.gT * 5 + i * 2.1;
            ctx.drawImage(FX.G.star, Math.round(m.x + Math.cos(a) * 12 - 3), Math.round(Y - 70 * K + Math.sin(a) * 3 - 3));
          }
        }

        // Crisp upper playfield combo pill & active power-up indicators (below #ghud)
        const hudY = ch > RH ? 58 : 24;
        if (!api.over_ && combo >= 2) {
          const label = fever ? ('ЖАРА ×' + combo) : ('×' + combo);
          const pw = label.length * 4 + 7;
          const px = RW - pw - 4;
          P.r(px, hudY, pw, 9, fever ? '#583008' : '#1e2c24');
          P.r(px + 1, hudY + 1, pw - 2, 7, fever ? '#f4a828' : '#2e5238');
          P.hl(px + 1, hudY + 1, pw - 2, fever ? '#ffe878' : '#5ca468');
          pxText(P, label, px + pw - 3, hudY + 2, fever ? '#fffce0' : '#f4f8e0', 'right', { shadow: '#1c1208' });
        }
        if (!api.over_ && magnetT > 0) {
          const barW = Math.round(24 * clamp(magnetT / 5, 0, 1));
          P.r(4, hudY, 28, 8, '#281838');
          P.r(6, hudY + 2, barW, 4, ['#ff78a8', '#ffe066', '#68f2ff'][Math.floor(M.gT * 8) % 3]);
          pxText(P, 'M', 34, hudY + 1, '#a8f0ff', 'left', { shadow: '#181028' });
        }
        if (!api.over_ && shieldOn) {
          const sy = magnetT > 0 ? hudY + 10 : hudY;
          P.r(4, sy, 11, 8, '#0c1b48');
          P.r(5, sy + 1, 9, 6, '#2472f2');
          P.hl(5, sy + 1, 9, '#4ce2ff');
          pxText(P, 'S', 17, sy + 1, '#aef4ff', 'left', { shadow: '#0c1b48' });
        }
      },
      down(x, y) { target = x; J.down(x, y); }, secondTap() { J.press(); }, move(x, y) { if (target !== null) target = x; J.move(x, y); }, up() { target = null; J.up(); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; J.key(k, d); },
    };

    function setup(L) { caught = 0; need = Math.min(26, 8 + Math.round(1.6 * L)); api.prog(0); }

    function spawn(L) {
      const e = easeOf('catch');
      const sq = Math.sqrt(Math.max(0, L - 1));
      const r = Math.random(), bad = Math.min(0.36, 0.11 + 0.065 * sq) * (1 - e);
      let type = 'banana';
      if (r < bad) type = (L >= 4 && Math.random() < 0.4) ? 'bee' : 'coconut';
      else if (r < bad + 0.06) type = 'gold';
      else if (L >= 3 && r < bad + 0.12) type = 'bunch';
      else if (L >= 2 && magnetT <= 0 && r < bad + 0.165) type = 'magnet';
      else if (L >= 2 && !shieldOn && r < bad + 0.205) type = 'shield';
      const isPower = type === 'magnet' || type === 'shield';
      const isHazard = type === 'coconut' || type === 'bee';
      const v = Math.min(210, (72 + 28 * Math.sqrt(L - 1)) * rnd(0.88, 1.12)) * (type === 'bee' ? 0.72 : isPower ? 0.82 : 1) * (1 - e * 0.65);
      let x = rnd(8, 172);
      if (isHazard) {
        for (let k = 0; k < 6; k++) {
          const cx = rnd(10, 170);
          x = cx;
          let ok = true;
          for (let j = 0; j < items.length; j++) {
            const o = items[j];
            if ((o.type === 'coconut' || o.type === 'bee') && o.y < 60 && Math.abs(o.x - cx) < 26) { ok = false; break; }
            if ((o.type === 'gold' || o.type === 'bunch') && o.y < 40 && Math.abs(o.x - cx) < 18) { ok = false; break; }
          }
          if (ok) break;
        }
      }
      const y0 = isHazard ? -24 : -14;
      items.push({ type, x, x0: x, y: y0, vy: v, ph: rnd(0, 6) });
    }

    function consumeShield(hx, hy) {
      shieldOn = false;
      invT = 0.7;
      sp.flash = 0.45;
      api.hitStop(0.03);
      api.shake(2);
      snd('happy');
      gSquish(sp, 1.18, 0.84, 0.12);
      api.ring(hx, hy, 4, 22, '#4ce2ff', 0.36);
      const sCols = ['#2472f2', '#aef4ff', '#ffffff'];
      for (let k = 0; k < 9; k++) {
        fx.spawn('crumb', m.x + rnd(-8, 8), Y - 46 * K, { c: sCols[k % 3], sz: 2, vx: rnd(-48, 48), vy: rnd(-58, -10), g: 180, life: 0.55 });
      }
      flt(m.x, Y - 60 * K, 'ЩИТ!');
    }

    function got(it) {
      if (it.type === 'coconut' || it.type === 'bee') {
        if (shieldOn) { consumeShield(it.x, it.y); return; }
        invT = 1.05; stun = 0.48; combo = 0; sp.flash = 0.85; api.kick(0, 3); J.stop(); gSquish(sp, 1.28, 0.74, 0.14);
        for (let k = 0; k < 5; k++) fx.spawn('star', m.x + rnd(-10, 10), Y - 66 * K, { vx: rnd(-40, 40), vy: rnd(-60, -20), g: 200, life: 0.6 });
        api.hurt();
        return;
      }
      if (it.type === 'magnet') {
        magnetT = 5.0; faceT = 0.4; faceE = 'wide'; snd('happy');
        basketBounce = 2.5; gSquish(sp, 0.90, 1.15);
        api.hitStop(0.025);
        api.ring(it.x, it.y, 4, 24, '#78f2ff', 0.38);
        api.stars(it.x, it.y, '#ffe066', 7);
        flt(it.x, it.y - 14, 'МАГНИТ!');
        return;
      }
      if (it.type === 'shield') {
        shieldOn = true; faceT = 0.4; faceE = 'happy'; snd('happy');
        basketBounce = 2.2; gSquish(sp, 0.92, 1.12);
        api.ring(it.x, it.y, 4, 20, '#4ce2ff', 0.34);
        api.stars(it.x, it.y, '#aef4ff', 4);
        api.stars(it.x, it.y, '#ffffff', 2);
        flt(it.x, it.y - 14, 'ЩИТ!');
        return;
      }
      faceT = 0.35; faceE = 'happy';
      combo++;
      if (combo === 5) {
        snd('star');
        api.ring(m.x, Y - 34 * K - (J ? J.h() : 0), 6, 28, '#ffe066', 0.42);
      }
      caught += it.type === 'bunch' ? 3 : 1;
      basketBounce = it.type === 'bunch' ? 3.5 : 2.2;
      catchHop = it.type === 'bunch' || it.type === 'gold' ? 3.0 : 2.4;
      snd('chomp');
      gSquish(sp, 0.88, 1.18);
      if (it.type === 'gold') api.hitStop(0.03);
      api.stars(it.x, it.y, it.type === 'gold' ? '#fff080' : '#ffd23a', it.type === 'gold' ? 9 : it.type === 'bunch' ? 8 : 4);
      api.ring(it.x, it.y, 3, it.type === 'gold' ? 20 : it.type === 'bunch' ? 18 : 12, it.type === 'gold' ? '#fff080' : '#ffe066', 0.30);
      const crumbCnt = it.type === 'bunch' ? 8 : 3;
      for (let k = 0; k < crumbCnt; k++) {
        fx.spawn('crumb', it.x + rnd(-4, 4), it.y, { c: it.type === 'gold' ? '#fff4a8' : '#f4d03a', vx: rnd(-42, 42), vy: rnd(-58, -12), g: 220, life: 0.42 });
      }
      const isMilestone = combo > 0 && combo % 5 === 0, isOddCombo = !isMilestone && combo >= 3 && combo % 2 === 1;
      if (isMilestone) {
        api.bonus(1);
        api.popnum(it.x, it.y - 16, '×' + combo + '!', '#ffe066', 0.6);
        flt(it.x, it.y - 24, 'x' + combo + '! +1', UI.I('coin'));
      } else if (isOddCombo) api.popnum(it.x, it.y - 12, '×' + combo + '!', '#fff6d8', 0.5);
      else api.popnum(it.x, it.y - 10, it.type === 'bunch' ? '×3!' : '+1', it.type === 'gold' ? '#ffe066' : '#f4f8e0', 0.48);
      if (it.type === 'gold') { api.bonus(2, it.x, (isMilestone || isOddCombo) ? it.y - 2 : it.y - 10); faceE = 'wide'; }
      api.prog(caught / need);
      if (caught >= need) api.levelUp();
    }

    function drawItem(ctx, P, it) {
      const x = Math.round(it.x), y = Math.round(it.y);
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') {
        drawGlow(ctx, x, y, it.type === 'gold' ? 14 : it.type === 'bunch' ? 11 : 8, '#ffd84a', it.type === 'gold' ? 0.55 : 0.25);
      }
      if (it.type === 'banana' || it.type === 'gold') {
        const fr = Math.floor(M.gT * 5.2 + it.ph) & 3;
        const base = it.type === 'gold' ? ARTG.gold() : ART.food('banana');
        ctx.drawImage(PX.rot90(base, fr), x - 8, y - 8);
        // Sweeping golden gleam pixel across tumbling banana
        const gleam = Math.floor(M.gT * 9 + it.ph * 2) % 8;
        if (gleam < 3) {
          P.p(x - 2 + gleam * 2, y - 2 + (gleam === 1 ? 0 : 1), it.type === 'gold' ? '#ffffff' : '#fff8c8');
        }
        if (it.type === 'gold' && Math.floor(M.gT * 8 + it.ph) % 4 === 0) ctx.drawImage(FX.G.spark, x + 3, y - 9);
      } else if (it.type === 'coconut') {
        const fr = Math.floor(M.gT * 9 + it.ph) & 3;
        ctx.drawImage(PX.rot90(ARTG.coconut(), fr), x - 8, y - 8);
      } else if (it.type === 'bunch') {
        ctx.drawImage(ARTG.bunch(), x - 12, y - 11);
      } else if (it.type === 'magnet') {
        const cols = ['#ff68a0', '#ffe066', '#68f2ff', '#a8ff78'];
        const c0 = cols[Math.floor(M.gT * 8 + it.ph) & 3];
        const c1 = cols[(Math.floor(M.gT * 8 + it.ph) + 2) & 3];
        drawGlow(ctx, x, y, 13, c0, 0.48 + 0.16 * Math.sin(M.gT * 10));
        // Crisp pixel-art rainbow star
        P.r(x - 1, y - 6, 3, 13, c0);
        P.r(x - 6, y - 1, 13, 3, c1);
        P.r(x - 4, y - 4, 9, 9, c0);
        P.r(x - 2, y - 2, 5, 5, '#ffffff');
      } else if (it.type === 'shield') {
        drawGlow(ctx, x, y, 13, '#3cbcff', 0.44 + 0.14 * Math.sin(M.gT * 8));
        // Symmetrical heraldic heater shield (~13x15px) with #0c1b48 1px selout
        P.r(x - 6, y - 7, 13, 7, '#0c1b48');
        P.r(x - 5, y, 11, 2, '#0c1b48');
        P.r(x - 4, y + 2, 9, 2, '#0c1b48');
        P.r(x - 3, y + 4, 7, 1, '#0c1b48');
        P.r(x - 2, y + 5, 5, 1, '#0c1b48');
        P.r(x - 1, y + 6, 3, 1, '#0c1b48');
        P.p(x, y + 7, '#0c1b48');
        // Royal sapphire body tapering to shaded point
        P.r(x - 5, y - 6, 11, 6, '#2472f2');
        P.r(x - 4, y, 9, 2, '#2472f2');
        P.r(x - 3, y + 2, 7, 2, '#2472f2');
        P.r(x - 2, y + 4, 5, 1, '#1644b8');
        P.r(x - 1, y + 5, 3, 1, '#1644b8');
        P.p(x, y + 6, '#1644b8');
        // Electric cyan top rim & left bevel; sapphire right shadow
        P.hl(x - 5, y - 6, 11, '#4ce2ff');
        P.hl(x - 4, y - 5, 9, '#aef4ff');
        P.vl(x - 5, y - 5, 4, '#4ce2ff');
        P.p(x - 4, y, '#4ce2ff');
        P.vl(x + 5, y - 5, 4, '#1644b8');
        P.p(x + 4, y, '#1644b8');
        P.p(x + 3, y + 2, '#1644b8');
        P.p(x + 2, y + 3, '#1644b8');
        // Crisp white center diamond glint & top-left specular dot
        P.p(x, y - 3, '#aef4ff');
        P.hl(x - 1, y - 2, 3, '#ffffff');
        P.hl(x - 2, y - 1, 5, '#aef4ff');
        P.p(x, y - 1, '#ffffff');
        P.hl(x - 1, y, 3, '#ffffff');
        P.p(x, y + 1, '#aef4ff');
        P.p(x - 4, y - 5, '#ffffff');
      } else if (it.type === 'bee') {
        const bf = Math.floor(M.gT * 28 + it.ph) & 3, wy = bf === 0 ? y - 6 : bf === 2 ? y - 3 : y - 4;
        ctx.drawImage(ARTG.bee(), x - 8, y - 6);
        P.r(x - 1, wy, 5, 2, '#7ca8c4'); P.r(x, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff');
        ctx.globalAlpha = 0.45; P.p(x - Math.round(Math.cos(M.gT * 3 + it.ph) * 7), y - 2, '#ffd86a'); ctx.globalAlpha = 1;
      }
    }
    return g;
  }

  return Catch;
});
