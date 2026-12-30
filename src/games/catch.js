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
      hill1: '#72b880', hill1Hi: '#b4e8b4',
      hill2: '#469c4c', hill2Hi: '#88d876',
      bush: ['#2c742e', '#48a440', '#7cd862'],
      water: ['#78dcff', '#c8f6ff', '#48a8d8'],
      cloudA: 0.88,
      soil: ['#6e4024', '#4d2d1a', '#2e1c16'], soilHi: ['#92603c', '#683e26', '#462c22'], soilEdge: '#482612',
      grass: ['#4ea23c', '#86dc64', '#6ec650', '#38762a'],
      gems: ['#ffd858', '#68f2c8', '#c898ff'],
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
      hill1: '#6c845a', hill1Hi: '#b8be7c',
      hill2: '#48703c', hill2Hi: '#8eb45c',
      bush: ['#2c5828', '#488836', '#84b852'],
      water: ['#96c4d8', '#ffe4c4', '#587ca0'],
      cloudA: 0.82,
      soil: ['#623620', '#442416', '#281814'], soilHi: ['#865032', '#5c3420', '#3e241e'], soilEdge: '#3e2010',
      grass: ['#488a32', '#94c852', '#70aa40', '#306224'],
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
      hill1: '#2e5858', hill1Hi: '#588c84',
      hill2: '#224840', hill2Hi: '#447c6a',
      bush: ['#183c30', '#266044', '#469066'],
      water: ['#6ec6e8', '#e4f8ff', '#3c7ea2'],
      cloudA: 0.50,
      soil: ['#4c3024', '#34201a', '#201414'], soilHi: ['#6c4836', '#4a2e26', '#342220'], soilEdge: '#2e1a12',
      grass: ['#2f7644', '#58b468', '#429654', '#205230'],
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
      hill1: '#244c4e', hill1Hi: '#467e78',
      hill2: '#1a3c36', hill2Hi: '#366858',
      bush: ['#163426', '#245838', '#428e54'],
      water: ['#54d8c8', '#c8fff2', '#287e7e'],
      cloudA: 0.24,
      soil: ['#442c22', '#2e1c18', '#1a1214'], soilHi: ['#644234', '#422a24', '#2e2022'], soilEdge: '#281812',
      grass: ['#2c6c3e', '#58b468', '#3e9250', '#1e4a2a'],
      gems: ['#78ffe4', '#d898ff', '#ffe878'],
    },
  ];

  // Cached deep sky, far mountain silhouettes, Mayan temple ruin, waterfall cliff, canopy hills, bushes & layered earth
  function bgCatch(ch = RH, gy = ch - 66, mood = 0) {
    const mi = ((mood | 0) % 4 + 4) % 4;
    const B = CATCH_BIOMES[mi] || CATCH_BIOMES[0];
    return once('bgCatchV2_' + ch + '_' + gy + '_' + mi, () => tile(RW, ch, (P, x) => {
      const dy = gy - 292;
      const sunY = ch > RH ? 82 : 56;
      mgSkyBand(P, 0, gy - 4, B.sky);

      // Stars & Moon / Sun
      if (B.moon) {
        const starCount = mood === 3 ? 34 : 12;
        for (let k = 0; k < starCount; k++) {
          const sx = Math.floor(PX.hash(k, 1, 91 + mood) * RW);
          const sy = (ch > RH ? 48 : 16) + Math.floor(PX.hash(k, 2, 91 + mood) * Math.max(40, gy - 140));
          P.p(sx, sy, k % 4 === 0 ? '#ffffff' : k % 2 === 0 ? '#c8d8ff' : '#96b4d8');
        }
        x.globalAlpha = mood === 3 ? 0.22 : 0.14;
        P.circ(144, sunY, 17, B.sunHalo);
        x.globalAlpha = 1;
        P.circ(144, sunY, 9, B.sun);
        P.circ(148, sunY - 2, 8, B.sky[1]);
      } else {
        x.globalAlpha = 0.36; P.circ(144, sunY, 21, B.sunHalo); x.globalAlpha = 1;
        P.circ(144, sunY, 12, B.sun); P.circ(141, sunY - 3, 5, B.sunCore);
      }

      // Layer 1: Far atmospheric mountain ridge silhouettes
      for (let i = 0; i < RW; i++) {
        const ridge = Math.round(176 + dy + Math.sin(i / 28 + 0.8) * 14 + Math.sin(i / 11 + 2.1) * 5 + Math.cos(i / 5.7) * 2);
        P.vl(i, ridge, gy - ridge, B.mtnFar);
        if (i % 2 === 0) P.p(i, ridge, B.mtnFarHi);
      }

      // Layer 2: Mid mountain ridge with waterfall cliff notch on the right
      for (let i = 0; i < RW; i++) {
        const notch = (i >= 122 && i <= 140) ? 10 : 0;
        const ridge = Math.round(196 + dy + Math.sin(i / 23 + 3.0) * 11 + Math.sin(i / 9.2) * 4) + notch;
        P.vl(i, ridge, gy - ridge, B.mtnMid);
        P.p(i, ridge, B.mtnMidHi);
      }

      // Distant waterfall channel carved down the right cliff (animated shimmer drawn in render)
      const wfX = 126, wfW = 11, wfTop = 200 + dy, wfH = Math.max(20, gy - wfTop - 12);
      P.r(wfX - 2, wfTop, wfW + 4, wfH, B.mtnMid);
      P.r(wfX, wfTop, wfW, wfH, B.water[2]);
      P.r(wfX + 2, wfTop, wfW - 4, wfH, B.water[0]);
      P.vl(wfX + 3, wfTop, wfH, B.water[1]);
      P.vl(wfX + wfW - 3, wfTop, wfH, B.water[1]);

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

      // Layer 3: Rolling canopy hills + distant palm silhouettes
      for (const [px, py] of [[18, 206 + dy], [84, 198 + dy], [108, 204 + dy], [160, 198 + dy]]) {
        P.vl(px, py - 18, 26, B.hill1);
        P.r(px - 8, py - 18, 17, 2, B.hill1); P.r(px - 6, py - 21, 13, 3, B.hill1);
        P.p(px + 2, py - 21, B.hill1Hi);
      }
      for (let i = 0; i < RW; i++) {
        const h = Math.round(212 + dy + Math.sin(i / 21) * 8 + Math.sin(i / 7.3) * 3);
        P.vl(i, h, gy - h, B.hill1);
        P.p(i, h, B.hill1Hi);
      }
      for (let i = 0; i < RW; i++) {
        const h = Math.round(236 + dy + Math.sin(i / 29 + 2) * 7 + Math.sin(i / 11) * 2);
        P.vl(i, h, gy - h, B.hill2);
        P.p(i, h, B.hill2Hi);
      }

      // Lush rounded foreground bushes along the tree line
      for (let k = 0; k < 10; k++) {
        const bx = k * 20 + 6, br = 9 + (k % 3) * 3, by = gy - 4;
        P.ell(bx, by, br, 6 + (k % 2) * 2, B.bush[0]);
        P.ell(bx - 1, by - 2, br - 3, 4, B.bush[1]);
        P.ell(bx + 1, by - 4, Math.max(2, br - 6), 2, B.bush[2]);
      }

      // Asymmetric jungle palm trunks tucked at edges (swaying frond clusters rendered live)
      const tr = ROOMS.fur('tree', ROOMS.FUR.tree);
      x.drawImage(tr, -36, 98 + dy);
      x.save(); x.translate(RW, 0); x.scale(-1, 1); x.drawImage(tr, -46, 136 + dy); x.restore();

      // Lush grass top lip + dappled leaf shadows + flowers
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

      // Layered underground earth cutaway: topsoil, roots, clay mid-stratum, stones, fossil & glowing gems
      const soilY = gy + 6, soilH = ch - soilY;
      const midY = soilY + Math.round(soilH * 0.38), botY = soilY + Math.round(soilH * 0.70);
      P.r(0, soilY, RW, soilH, B.soil[0]); P.hl(0, soilY, RW, B.soilEdge); P.hl(0, soilY + 1, RW, B.soilHi[0]);
      if (soilH > 20) { P.r(0, midY, RW, ch - midY, B.soil[1]); P.hl(0, midY, RW, B.soilEdge); P.hl(0, midY + 1, RW, B.soilHi[1]); }
      if (soilH > 40) { P.r(0, botY, RW, ch - botY, B.soil[2]); P.hl(0, botY, RW, '#1a0e0e'); P.hl(0, botY + 1, RW, B.soilHi[2]); }
      // Moss overhangs & hanging branching roots
      for (let i = 4; i < RW; i += 8) {
        const d = 2 + Math.floor(PX.hash(i, 1, 17) * 5);
        P.vl(i, soilY, d, B.grass[3]);
        if (PX.hash(i, 2, 17) > 0.50) {
          const rLen = d + 5 + Math.floor(PX.hash(i, 3, 17) * 10);
          const rx0 = i + (PX.hash(i, 4, 17) > 0.5 ? 2 : -1);
          P.vl(rx0, soilY + 1, rLen, B.soilEdge);
          P.p(rx0 + (rx0 > i ? 1 : -1), soilY + rLen, B.soilEdge);
          P.p(rx0 + (rx0 > i ? -1 : 1), soilY + Math.max(3, rLen - 3), B.soilHi[0]);
          if (rLen > 10) P.r(rx0 + 1, soilY + rLen - 4, 2, 1, B.soilEdge);
        }
      }
      // Buried banana peel fossil detail
      if (soilH > 30) {
        const bpX = 46, bpY = Math.min(ch - 14, soilY + Math.round(soilH * 0.54));
        P.r(bpX, bpY, 6, 2, '#9a7a3a'); P.p(bpX + 5, bpY - 1, '#c4a448'); P.r(bpX + 1, bpY + 2, 4, 1, B.soilEdge);
      }
      // Shaded river stones & soil grain
      for (let k = 0; k < Math.max(42, Math.round(soilH * 1.6)); k++) {
        const px = Math.floor(PX.hash(k, 1, 4) * RW);
        const py = soilY + 4 + Math.floor(PX.hash(k, 2, 4) * Math.max(12, soilH - 6));
        if (k % 9 === 0 && px + 5 < RW && py + 3 < ch) {
          P.r(px, py, 5, 3, '#2e1c14'); P.r(px + 1, py, 3, 2, '#867e76'); P.p(px + 1, py, '#bab2aa');
        } else {
          P.p(px, py, k % 5 === 0 ? B.soilHi[0] : k % 3 === 0 ? B.soilEdge : k % 2 ? B.soil[1] : B.soilHi[1]);
        }
      }
      // Buried gem flecks in deep bedrock stratum
      if (soilH > 42) {
        const gemSpots = [[24, botY + 8, 0], [82, botY + 13, 1], [148, botY + 9, 2], [118, botY + 17, 0], [56, botY + 19, 1]];
        for (const [gx, gy0, gi] of gemSpots) {
          if (gy0 + 3 < ch) {
            P.r(gx, gy0, 3, 2, B.gems[gi]);
            P.p(gx, gy0, '#ffffff');
            P.p(gx + 1, gy0 + 2, B.soilEdge);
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

  // Pixel-art woven bamboo banana basket anchored near Abibyan's chest/hands
  function drawBasket(ctx, P, bx, by, fill, bounceY) {
    const x = Math.round(bx), y = Math.round(by + bounceY);
    // Peeking yellow banana tips inside basket based on recent catches
    const tips = clamp(fill, 0, 3);
    for (let i = 0; i < tips; i++) {
      const tx = x - 4 + i * 4;
      P.r(tx, y - 3 - (i === 1 ? 1 : 0), 3, 3, '#ffd83a');
      P.p(tx + 1, y - 3 - (i === 1 ? 1 : 0), '#fff4a0');
      P.p(tx, y - 4 - (i === 1 ? 1 : 0), '#5a3a18');
    }
    // Outer dark selout rim & body
    P.r(x - 8, y - 1, 16, 2, '#3a2210');
    P.r(x - 7, y + 1, 14, 5, '#3a2210');
    P.r(x - 6, y + 6, 12, 1, '#3a2210');
    // Warm sunlit bamboo top rim
    P.hl(x - 7, y, 14, '#e6b868');
    P.hl(x - 6, y + 1, 12, '#8c5a28');
    // Cross-hatch woven texture
    P.r(x - 6, y + 2, 12, 4, '#c48e42');
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 12; col += 2) {
        const dark = ((row + (col >> 1)) & 1) === 0;
        if (dark) P.p(x - 6 + col, y + 2 + row, '#966228');
        else if (row === 0 || row === 2) P.p(x - 6 + col, y + 2 + row, '#e2b66a');
      }
    }
    // Cool right-edge shadow & left rim highlight
    P.vl(x + 5, y + 2, 4, '#7a4a1e');
    P.vl(x - 6, y + 2, 3, '#f0ca78');
  }

  // Pixel-art leaf umbrella shield hovering over Abibyan when active
  function drawLeafShield(ctx, P, cx, cy, t) {
    const bob = Math.round(Math.sin(t * 6) * 1.2);
    const x = Math.round(cx), y = Math.round(cy + bob);
    drawGlow(ctx, x, y, 16, '#7dff78', 0.22 + 0.08 * Math.sin(t * 5));
    // Curved tropical leaf dome
    P.r(x - 10, y + 1, 20, 2, '#1c4c24');
    P.r(x - 8, y - 1, 16, 2, '#2d8236');
    P.r(x - 5, y - 3, 10, 2, '#52c250');
    P.hl(x - 4, y - 3, 7, '#a8f888');
    // Leaf veins
    P.p(x, y - 2, '#e8ffbe');
    P.vl(x - 5, y, 2, '#1c4c24');
    P.vl(x + 5, y, 2, '#1c4c24');
    // Thin stem down toward shoulder
    P.vl(x + 7, y + 3, 9, '#38762a');
  }

  function Catch() {
    let m, items, spawnT, caught, need, stun, invT = 0, keys = {}, target = null, faceT = 0, faceE = null, K = 1, J = null, sp = mkSpring(), combo = 0, prevJy = 0;
    let swipes = [], snatchItem = null, cheepsModeIdx = 0, cheepsStats = { swats: 0, snatches: 0, drops: 0 };
    let magnetT = 0, shieldOn = false, basketBounce = 0, prevDir = 0, nearCd = 0;
    const ch0 = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const Y = ch0 > RH ? ch0 - 66 : 292;
    const g = {
      snapY: 180,
      init(L) {
        m = { x: 90, vx: 0, step: 0 };
        items = []; swipes = []; snatchItem = null;
        cheepsModeIdx = 0; cheepsStats = { swats: 0, snatches: 0, drops: 0 };
        spawnT = 0.8; stun = 0; invT = 0; combo = 0; prevJy = 0;
        magnetT = 0; shieldOn = false; basketBounce = 0; prevDir = 0; nearCd = 0;
        sp = mkSpring(); K = GK(0.7);
        J = jumper(m, () => !api.over_ && stun <= 0, Y);
        setup(L);
      },
      zone: () => [Y - 76 * K, Y - 34 * K, (18 + 10 * GAME.fat()) * (0.5 + 0.5 * K)], // Round 10 #7 & Round 59: generous reach for edge-to-edge catching
      get jy() { return J ? J.h() : 0; }, get m() { return m; }, get items() { return items; },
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
      update(dt) {
        const L = api.level, f = GAME.fat();
        spawnT -= dt;
        if (spawnT <= 0 && !api.over_) { spawn(L); spawnT = Math.max(0.32, 0.95 - L * 0.045) * rnd(0.7, 1.3); }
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
        if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - dt * 5);
        J.tick(dt);
        for (let i = swipes.length - 1; i >= 0; i--) {
          swipes[i].t -= dt;
          if (swipes[i].t <= 0) swipes.splice(i, 1);
        }
        const hw = (18 + 10 * f) * (0.5 + 0.5 * K), jy = J.h();
        // Direction reversal dust puffs when turning sharply on ground
        const curDir = Math.abs(m.vx) > 45 ? Math.sign(m.vx) : 0;
        if (curDir !== 0 && prevDir !== 0 && curDir !== prevDir && jy === 0 && stun <= 0) {
          api.dust(m.x - curDir * 6, Y + 1, '#d8c498', 4);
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
          if (!api.over_ && it.y > Y - (isBad ? 70 : 76) * K - jy - snatchReach && it.y < Y - 34 * K - jy + snatchReach && caught) {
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
              api.dust(it.x, Y + 1, '#9c7858', 4);
              fx.spawn('crumb', it.x, Y, { c: '#7a5236', sz: 2, vx: rnd(-20, 20), vy: -40, g: 300, life: 0.6, floor: Y + 4 });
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
        const mood = Math.max(0, Math.floor(((api.level || 1) - 1) / 2)) % 4;
        const B = CATCH_BIOMES[mood];
        const fever = combo >= 5 && !api.over_;
        ctx.drawImage(bgCatch(ch, gy, mood), 0, 0);

        // Drifting clouds
        ctx.globalAlpha = B.cloudA;
        for (let k = 0; k < 3; k++) {
          const cx = ((k * 72 + M.gT * (4 + k * 1.4)) % 236) - 28;
          ROOMS.cloud(P, cx, (ch > RH ? 76 : 44) + k * 28, 0.72 - k * 0.1);
        }
        ctx.globalAlpha = 1;

        // Animated waterfall shimmer bands & mist pool puffs
        const dy = gy - 292;
        const wfX = 126, wfTop = 200 + dy, wfH = Math.max(20, gy - wfTop - 12);
        const shOff = Math.floor(M.gT * 28) % 10;
        for (let y = wfTop + shOff; y < wfTop + wfH - 2; y += 10) {
          P.r(wfX + 2, y, 3, 3, B.water[1]);
          P.r(wfX + 6, (y + 5) % (wfTop + wfH - 2) < wfTop ? wfTop : Math.min(wfTop + wfH - 3, y + 5), 2, 3, B.water[1]);
        }
        const mistY = wfTop + wfH - 3;
        ctx.globalAlpha = 0.45 + 0.15 * Math.sin(M.gT * 4);
        P.ell(wfX + 5, mistY, 9 + Math.round(Math.sin(M.gT * 3)), 3, B.water[1]);
        P.ell(wfX + 1, mistY - 2, 4, 2, '#ffffff');
        ctx.globalAlpha = 1;

        // Swaying edge palm frond silhouettes breathing with breeze
        const palmSw = Math.round(Math.sin(M.gT * 1.7) * 2);
        for (const [fx0, fy0, dir] of [[8, 98 + dy, 1], [172, 134 + dy, -1]]) {
          P.r(fx0, fy0, dir * 18, 2, B.bush[1]);
          P.r(fx0 + dir * (14 + palmSw), fy0 + 2, dir * 9, 2, B.bush[2]);
          P.r(fx0 + dir * (6 + palmSw), fy0 - 3, dir * 12, 2, B.bush[2]);
        }

        // Hanging top canopy lianas below #ghud
        const linY = ch > RH ? 52 : 20;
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

        // Subterranean animated worm, ant & twinkling deep-earth gems
        if (ch - gy > 36) {
          const wx = Math.round(118 + Math.sin(M.gT * 1.1) * 14), wy = gy + 26;
          P.r(wx, wy, 4, 2, '#d88890'); P.p(wx + (Math.floor(M.gT * 4) & 1), wy - 1, '#e8a4aa');
          const ax = Math.round(28 + ((M.gT * 8) % 62)), ay = gy + 18;
          P.p(ax, ay, '#22120c'); P.p(ax + 2, ay, '#22120c');
          if (ch - gy > 46 && (Math.floor(M.gT * 3) & 3) === 0) {
            P.p(82, gy + 6 + Math.round((ch - gy - 6) * 0.70) + 13, '#ffffff');
          }
        }

        // Animated swaying grass blades
        for (let wx = 4; wx < RW; wx += 10) {
          const sw = Math.round(Math.sin(M.gT * 2.4 + wx * 0.17));
          P.p(wx + sw, gy - 8, wx % 20 === 4 ? B.grass[1] : B.grass[2]);
        }

        // Warm key sun bloom & diagonal god rays (boosted during Combo Fever!)
        if (!B.moon || fever) {
          mgDiffuse(ctx, 144, ch > RH ? 82 : 56, 44, 34, B.sunHalo, fever ? 0.32 : 0.24, { core: 0.35, coreCol: B.sunCore });
          drawSunRays(ctx, gy, M.gT, fever ? '#ffe878' : B.rayCol, fever ? Math.min(0.26, B.rayA + 0.10) : B.rayA);
        }

        // Items + pulsing red impact telegraphs for coconuts + dynamic ground shadows + top ! warnings
        const warnY = ch > RH ? 59 : 24;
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

        // Abibyan ground shadow, Combo Fever aura & Rainbow Magnet aura
        const f = GAME.fat(), jy = J.h();
        P.shadow(m.x, Y + 1, (14 + 8 * f) * K * (1 - jy / 60) * sp.sx, 3, 0.26 - jy / 200);
        if (fever) {
          drawGlow(ctx, m.x, Y - 24 * K - jy, 26, '#ffe066', 0.30 + 0.14 * Math.sin(M.gT * 10));
          for (let g0 = 0; g0 < 3; g0++) {
            const gx = Math.round(m.x + Math.sin(M.gT * 5 + g0 * 2.1) * 15);
            const gyy = Math.round(Y - 12 - ((M.gT * 26 + g0 * 14) % 42) - jy);
            P.p(gx, gyy, g0 === 0 ? '#fffce0' : '#ffd848');
          }
        }
        if (magnetT > 0 && !api.over_) {
          const rCol = ['#ff78a8', '#ffe066', '#68f2ff', '#a8ff78'][Math.floor(M.gT * 10) & 3];
          drawGlow(ctx, m.x, Y - 30 * K - jy, 34, rCol, 0.22 + 0.1 * Math.sin(M.gT * 12));
          // Orbiting magnetic spark dots
          for (let s0 = 0; s0 < 4; s0++) {
            const a = M.gT * 6 + s0 * 1.57;
            P.r(Math.round(m.x + Math.cos(a) * 24), Math.round(Y - 32 * K - jy + Math.sin(a) * 12), 2, 2, rCol);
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
        const p = mp(0.7, { pose: (eager || faceT > 0) ? 'catch' : 'idle', tailMood: 'happy' });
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
        if (stun > 0) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; p.pose = 'fall'; p.ear = -1; }
        else if (faceT > 0) { p.eyes = faceE === 'happy' ? { mode: 'happy' } : { mode: 'wide' }; p.mouth = 'laugh'; p.ear = 1; }
        if (jy > 0 && stun <= 0) { p.pose = 'up'; p.legs = 'tuck'; p.ear = 1; p.hatLag = 1; }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'idle'; p.tear = 1; }
        drawM(ctx, p, m.x, Y - Math.round(jy), sp);

        // Woven bamboo basket anchored in front of Abibyan's chest/hands
        if (!api.over_ && stun <= 0) {
          const bDir = avx > 20 ? Math.sign(m.vx) * 2 : 0;
          drawBasket(ctx, P, m.x + bDir, Y - Math.round(jy) - 24 * K, Math.min(3, Math.floor(caught / 2)), basketBounce);
        }
        // Active Leaf Umbrella Shield over Abibyan
        if (shieldOn && !api.over_) {
          drawLeafShield(ctx, P, m.x, Y - Math.round(jy) - 56 * K, M.gT);
        }
        if (stun > 0) {
          for (let i = 0; i < 3; i++) {
            const a = M.gT * 5 + i * 2.1;
            ctx.drawImage(FX.G.star, Math.round(m.x + Math.cos(a) * 12 - 3), Math.round(Y - 70 * K + Math.sin(a) * 3 - 3));
          }
        }

        // Crisp upper playfield combo pill & active power-up indicators (below #ghud)
        const hudY = ch > RH ? 58 : 24;
        if (!api.over_ && combo >= 2) {
          const label = fever ? ('FEVER X' + combo) : ('X' + combo);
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
          P.r(4, sy, 11, 8, '#18381c');
          P.r(6, sy + 2, 7, 4, '#68f278');
          pxText(P, 'S', 17, sy + 1, '#a8ffaa', 'left', { shadow: '#102414' });
        }
      },
      down(x, y) { target = x; J.down(x, y); }, secondTap() { J.press(); }, move(x, y) { if (target !== null) target = x; J.move(x, y); }, up() { target = null; J.up(); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; J.key(k, d); },
    };

    function setup(L) { caught = 0; need = 8 + 2 * L; api.prog(0); }

    function spawn(L) {
      const e = easeOf('catch');
      const r = Math.random(), bad = Math.min(0.42, 0.1 + L * 0.03) * (1 - e);
      let type = 'banana';
      if (r < bad) type = (L >= 4 && Math.random() < 0.4) ? 'bee' : 'coconut';
      else if (r < bad + 0.06) type = 'gold';
      else if (L >= 3 && r < bad + 0.12) type = 'bunch';
      else if (L >= 2 && magnetT <= 0 && r < bad + 0.165) type = 'magnet';
      else if (L >= 2 && !shieldOn && r < bad + 0.205) type = 'shield';
      const isPower = type === 'magnet' || type === 'shield';
      const v = Math.min(235, (68 + L * 8) * rnd(0.85, 1.15)) * (type === 'bee' ? 0.7 : isPower ? 0.8 : 1) * (1 - e * 0.65);
      const x = rnd(8, 172);
      const y0 = (type === 'coconut' || type === 'bee') ? -24 : -14;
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
      api.ring(hx, hy, 4, 22, '#88ff78', 0.36);
      for (let k = 0; k < 8; k++) {
        fx.spawn('crumb', m.x + rnd(-8, 8), Y - 46 * K, { c: k % 2 ? '#58d852' : '#c8ff88', sz: 2, vx: rnd(-48, 48), vy: rnd(-58, -10), g: 180, life: 0.55 });
      }
      flt(m.x, Y - 60 * K, 'ЩИТ!');
    }

    function got(it) {
      if (it.type === 'coconut' || it.type === 'bee') {
        if (shieldOn) { consumeShield(it.x, it.y); return; }
        stun = 0.75; combo = 0; sp.flash = 0.85; api.kick(0, 3); J.stop(); gSquish(sp, 1.28, 0.74, 0.14);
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
        api.ring(it.x, it.y, 4, 20, '#78ff78', 0.34);
        api.stars(it.x, it.y, '#a8ff88', 6);
        flt(it.x, it.y - 14, 'ЩИТ!');
        return;
      }
      faceT = 0.35; faceE = 'happy';
      combo++;
      caught += it.type === 'bunch' ? 3 : 1;
      basketBounce = it.type === 'bunch' ? 3.5 : 2.2;
      snd('chomp');
      gSquish(sp, 0.90, 1.15);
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
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'coconut') {
        const fr = it.type === 'coconut' ? (Math.floor(M.gT * 9 + it.ph) & 3) : (Math.floor(M.gT * 4.5 + it.ph) & 3);
        const base = it.type === 'banana' ? ART.food('banana') : it.type === 'gold' ? ARTG.gold() : ARTG.coconut();
        const img = PX.rot90(base, fr);
        ctx.drawImage(img, x - Math.round(img.width / 2), y - Math.round(img.height / 2));
        if (it.type === 'gold' && Math.floor(M.gT * 8 + it.ph) % 4 === 0) ctx.drawImage(FX.G.spark, x + 3, y - 9);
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
        drawGlow(ctx, x, y, 12, '#78ff78', 0.42 + 0.14 * Math.sin(M.gT * 8));
        // Crisp pixel-art leaf umbrella pickup
        P.r(x - 6, y - 1, 13, 2, '#1c4c24');
        P.r(x - 5, y - 3, 11, 2, '#34983e');
        P.r(x - 3, y - 5, 7, 2, '#68e264');
        P.hl(x - 2, y - 5, 5, '#c8ffa8');
        P.vl(x, y + 1, 5, '#5a3a18');
        P.p(x - 1, y + 5, '#5a3a18');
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
