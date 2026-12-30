'use strict';
MINI.register('surf', (M) => {
  const { RW, RH, rnd, clamp, once, SPX, IT, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, ARTG, api } = M;

  // 4 cycling tropical biomes: Noon Lagoon, Sunset Bay, Emerald Swell, Bioluminescent Starlight
  const BIOMES = [
    {
      name: 'Turquoise Lagoon Noon',
      sky: ['#1e76d2', '#3aa0e8', '#68c4f4', '#9ce0fc', '#cef2ff', '#f0fbf8'],
      sun: '#ffe878',
      sunCore: '#fffef0',
      sunBloom: '#fff2b0',
      sunX: 132,
      cloudSs: { dark: 0, sunVis: 1 },
      islFar: '#5ea8ba',
      islFarHi: '#9cd8e2',
      islNear: '#276c6a',
      islHi: '#5ac2a6',
      beach: '#f2dba0',
      beachSh: '#caa66e',
      palmTr: '#664026',
      palmLf: '#2e9044',
      palmLfHi: '#78d868',
      waterTop: '#24bcd0',
      waterMid: '#1292b2',
      waterLow: '#0b6d92',
      waterDeep: '#084b6e',
      underReef: '#07526c',
      underShadow: '#053a52',
      ribbon: '#8af0f6',
      ribbonHi: '#e6fcff',
      caustic: '#b0f6fa',
      foam: '#ffffff',
      foamSh: '#a8e6f4',
      wallDeep: '#063d5c',
      wallMid: '#1484a6',
      wallLip: '#e8fcff',
      bird: '#2f4d6a',
      rayA: 0.09,
      starMode: false,
      neon: false,
    },
    {
      name: 'Sunset Coral Bay',
      sky: ['#381f5a', '#6e326a', '#a84462', '#dc6c54', '#f4a25a', '#ffd686'],
      sun: '#ffac4e',
      sunCore: '#fff0b8',
      sunBloom: '#ffc878',
      sunX: 90,
      cloudSs: { dark: 0.5, sunVis: 0.9 },
      islFar: '#6d3e66',
      islFarHi: '#c87e84',
      islNear: '#3b2040',
      islHi: '#b4626e',
      beach: '#dc9a6e',
      beachSh: '#945c48',
      palmTr: '#3e202e',
      palmLf: '#2d1c34',
      palmLfHi: '#b25668',
      waterTop: '#3e7c96',
      waterMid: '#24587c',
      waterLow: '#193b60',
      waterDeep: '#112242',
      underReef: '#1a2e52',
      underShadow: '#0f1c36',
      ribbon: '#e8a27c',
      ribbonHi: '#ffe4be',
      caustic: '#ffc690',
      foam: '#fff2e2',
      foamSh: '#dea492',
      wallDeep: '#12203c',
      wallMid: '#2d587c',
      wallLip: '#ffe8d2',
      bird: '#2c1c36',
      rayA: 0.11,
      starMode: false,
      neon: false,
    },
    {
      name: 'Emerald Storm Swell',
      sky: ['#163440', '#24505c', '#386f78', '#529094', '#7ab2ae', '#b2d8cc'],
      sun: '#e2f4dc',
      sunCore: '#f8fff2',
      sunBloom: '#b4dfd0',
      sunX: 48,
      cloudSs: { dark: 0.65, sunVis: 0.45 },
      islFar: '#2e585a',
      islFarHi: '#6c9c9a',
      islNear: '#173836',
      islHi: '#3d8678',
      beach: '#b4b898',
      beachSh: '#7c8470',
      palmTr: '#2e2a24',
      palmLf: '#1e4d3a',
      palmLfHi: '#60a884',
      waterTop: '#1d9c82',
      waterMid: '#12786a',
      waterLow: '#0b5450',
      waterDeep: '#073638',
      underReef: '#09423e',
      underShadow: '#052b2c',
      ribbon: '#6ae0c0',
      ribbonHi: '#e4fff6',
      caustic: '#90f2d4',
      foam: '#f4fffc',
      foamSh: '#8ad4c4',
      wallDeep: '#052c2e',
      wallMid: '#126e62',
      wallLip: '#dcfff6',
      bird: '#1d3840',
      rayA: 0.07,
      starMode: false,
      neon: false,
    },
    {
      name: 'Bioluminescent Starlight Surf',
      sky: ['#05081a', '#0a1230', '#101f48', '#173060', '#1f4478', '#295b8e'],
      sun: '#a4f0ff',
      sunCore: '#f4feff',
      sunBloom: '#3ee4ff',
      sunX: 136,
      cloudSs: { dark: 0.85, sunVis: 0.25 },
      islFar: '#122242',
      islFarHi: '#2c5482',
      islNear: '#081228',
      islHi: '#3694ba',
      beach: '#1b486c',
      beachSh: '#0e2944',
      palmTr: '#10203a',
      palmLf: '#0f2e4a',
      palmLfHi: '#3ee8f2',
      waterTop: '#0d4e78',
      waterMid: '#083258',
      waterLow: '#051e3e',
      waterDeep: '#031026',
      underReef: '#0a2248',
      underShadow: '#040e24',
      ribbon: '#38f2ff',
      ribbonHi: '#c8ffff',
      caustic: '#62f8ff',
      foam: '#b8ffff',
      foamSh: '#28c4e0',
      wallDeep: '#020c20',
      wallMid: '#0c5280',
      wallLip: '#62f8ff',
      bird: '#6ce2f6',
      rayA: 0.05,
      starMode: true,
      neon: true,
    },
  ];

  // Crisp 3x5 pixel glyphs for bottom control bar Russian labels (pure pixel art, zero blurry canvas font)
  const MINI_GLYPHS = {
    ' ': [0, 0, 0, 0, 0],
    'А': [2, 5, 7, 5, 5],
    'Б': [6, 4, 7, 5, 7],
    'В': [6, 5, 6, 5, 6],
    'Г': [7, 4, 4, 4, 4],
    'Д': [2, 5, 5, 7, 5],
    'Е': [7, 4, 6, 4, 7],
    'Ж': [5, 5, 2, 5, 5],
    'И': [5, 5, 7, 5, 5],
    'Й': [7, 0, 5, 7, 5],
    'К': [5, 6, 4, 6, 5],
    'Л': [3, 5, 5, 5, 5],
    'М': [5, 7, 5, 5, 5],
    'Н': [5, 5, 7, 5, 5],
    'О': [2, 5, 5, 5, 2],
    'П': [7, 5, 5, 5, 5],
    'Р': [6, 5, 6, 4, 4],
    'С': [3, 4, 4, 4, 3],
    'Т': [7, 2, 2, 2, 2],
    'У': [5, 5, 3, 1, 6],
    'Ф': [2, 7, 5, 7, 2],
    'Х': [5, 5, 2, 5, 5],
    'Ч': [5, 5, 3, 1, 1],
    'Ш': [5, 5, 5, 5, 7],
    'Ы': [5, 5, 6, 5, 6],
    'Ю': [5, 7, 5, 7, 5],
    'Я': [3, 5, 3, 5, 5],
    '▲': [0, 2, 7, 7, 0],
    '!': [2, 2, 2, 0, 2],
    '×': [0, 5, 2, 5, 0],
    '0': [7, 5, 5, 5, 7],
    '1': [2, 6, 2, 2, 7],
    '2': [7, 1, 7, 4, 7],
    '3': [7, 1, 7, 1, 7],
    '4': [5, 5, 7, 1, 1],
    '5': [7, 4, 7, 1, 7],
    '6': [7, 4, 7, 5, 7],
    '7': [7, 1, 2, 2, 2],
    '8': [7, 5, 7, 5, 7],
    '9': [7, 5, 7, 1, 7],
    '%': [5, 1, 2, 4, 5],
    '/': [1, 1, 2, 4, 4],
  };

  function drawMiniText(P, str, cx, y0, col, shCol) {
    const s = String(str || '').toUpperCase();
    if (!s.length) return;
    const totalW = s.length * 4 - 1;
    const xStart = Math.round(cx - totalW / 2);
    for (let i = 0; i < s.length; i++) {
      const g = MINI_GLYPHS[s[i]] || MINI_GLYPHS[' '];
      const gx = xStart + i * 4;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if ((g[r] >> (2 - c)) & 1) {
            if (shCol) P.p(gx + c, y0 + r + 1, shCol);
            P.p(gx + c, y0 + r, col);
          }
        }
      }
    }
  }

  // 1-2 frame white flash cache for crisp feedback
  function spFlash(src) {
    if (!src._flash) {
      const c = PX.canvas(src.width, src.height);
      const x = c.getContext('2d');
      x.drawImage(src, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, src.width, src.height);
      src._flash = c;
    }
    return src._flash;
  }

  // Pre-baked compact sky backdrop up to horizonY
  function bgSky(ch, horizonY, biome) {
    const b = BIOMES[biome];
    return once('surfSky_v4_' + ch + '_' + horizonY + '_' + biome, () => tile(RW, horizonY + 2, (P) => {
      mgSkyBand(P, 0, horizonY + 2, b.sky);
      const sy = clamp(Math.round(horizonY * 0.62), 34, horizonY - 14);
      if (b.starMode) {
        for (let k = 0; k < 42; k++) {
          const sx = Math.floor(PX.hash(k, 3, 91) * RW);
          const py = 6 + Math.floor(PX.hash(k, 5, 91) * Math.max(24, horizonY - 18));
          const col = k % 7 === 0 ? '#ffffff' : k % 4 === 0 ? '#8ef8ff' : k % 3 === 0 ? '#b8d4ff' : '#6480bc';
          P.p(sx, py, col);
          if (k % 13 === 0) {
            P.p(sx - 1, py, '#4a689c');
            P.p(sx + 1, py, '#4a689c');
          }
        }
        P.circ(b.sunX, sy, 9, '#e8faff');
        P.circ(b.sunX + 3, sy - 2, 8, b.sky[1]);
        P.p(b.sunX - 4, sy - 3, '#ffffff');
      } else {
        P.circ(b.sunX, sy, 13, b.sunBloom);
        P.circ(b.sunX, sy, 9, b.sun);
        P.circ(b.sunX - 2, sy - 2, 5, b.sunCore);
      }
    }));
  }

  // Shaded parallax cloud strip
  function cloudStrip(biome, layer) {
    const b = BIOMES[biome];
    const h = layer === 0 ? 30 : 26;
    return once('surfCld_v4_' + biome + '_' + layer, () => tile(RW, h, (P, x) => {
      x.globalAlpha = b.starMode ? (layer === 0 ? 0.22 : 0.30) : (layer === 0 ? 0.72 : 0.88);
      if (layer === 0) {
        ROOMS.cloud(P, 26, 15, 0.58, b.cloudSs);
        ROOMS.cloud(P, 118, 11, 0.48, b.cloudSs);
      } else {
        ROOMS.cloud(P, 62, 16, 0.68, b.cloudSs);
        ROOMS.cloud(P, 152, 12, 0.50, b.cloudSs);
      }
      x.globalAlpha = 1;
    }));
  }

  // Cached island silhouette with sandy shoreline (palms drawn live so they sway!)
  function islandTile(biome) {
    const b = BIOMES[biome];
    const h = 34;
    return once('surfIsl_v4_' + biome, () => tile(RW, h, (P) => {
      for (let x = 0; x < RW; x++) {
        const d1 = Math.max(0, 1 - Math.abs(x - 36) / 36);
        const d2 = Math.max(0, 1 - Math.abs(x - 140) / 42);
        const ph = Math.round(Math.max(d1 * d1 * 22, d2 * d2 * 26));
        if (ph > 0) {
          P.vl(x, h - ph, ph, b.islFar);
          P.p(x, h - ph, b.islFarHi);
        }
      }
      for (let x = 0; x < RW; x++) {
        const v1 = Math.max(0, 1 - Math.abs(x - 28) / 28);
        const v2 = Math.max(0, 1 - Math.abs(x - 122) / 34);
        const ph = Math.round(Math.max(v1 * v1 * 16, v2 * v2 * 20));
        if (ph > 0) {
          P.vl(x, h - ph, ph, b.islNear);
          P.p(x, h - ph, b.islHi);
          if (ph <= 5) {
            P.r(x, h - 3, 1, 3, b.beach);
            P.p(x, h - 1, b.beachSh);
          }
        }
      }
      P.ell(18, h - 3, 4, 2, b.beach);
      P.ell(104, h - 3, 6, 2, b.beach);
    }));
  }

  // Dynamic swaying palm tree on the horizon island
  function drawSwayPalm(P, bx, by, h, lean, sway, b) {
    let tx = bx;
    let ty = by;
    for (let i = 0; i < h; i++) {
      const f = i / Math.max(1, h);
      tx = bx + Math.round(lean * f * 2.4 + sway * f * f);
      ty = by - i;
      P.r(tx, ty, 2, 1, b.palmTr);
    }
    const cx = tx + 1;
    const cy = ty;
    P.hl(cx - 6, cy - 1, 6, b.palmLfHi);
    P.hl(cx - 7, cy, 7, b.palmLf);
    P.p(cx - 8, cy + 2, b.palmLf);
    P.hl(cx - 4, cy - 2, 4, b.palmLfHi);
    P.hl(cx, cy - 1, 6, b.palmLfHi);
    P.hl(cx + 1, cy, 6, b.palmLf);
    P.p(cx + 7, cy + 2, b.palmLf);
    P.hl(cx, cy - 2, 4, b.palmLfHi);
    P.p(cx - 1, cy + 1, b.palmTr);
    P.p(cx + 1, cy + 1, b.palmTr);
  }

  // Pre-baked vertical ocean base gradient tile
  function oceanBaseTile(ch, horizonY, biome) {
    const b = BIOMES[biome];
    const h = Math.max(40, ch - horizonY);
    return once('surfSea_v5_' + h + '_' + biome, () => tile(RW, h, (P) => {
      const parseHex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
      const stops = [parseHex(b.waterTop), parseHex(b.waterMid), parseHex(b.waterLow), parseHex(b.waterDeep)];
      const toHex = (r, g, bl) => '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
      for (let y = 0; y < h; y++) {
        const u = (y / Math.max(1, h - 1)) * (stops.length - 1);
        const i0 = Math.min(stops.length - 2, Math.floor(u));
        const f = u - i0;
        const c0 = stops[i0], c1 = stops[i0 + 1];
        const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
        const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
        const bl = Math.round(c0[2] + (c1[2] - c0[2]) * f);
        P.hl(0, y, RW, toHex(r, g, bl));
      }
    }));
  }

  // Underwater sunken coral reef silhouette parallax strip
  function underReefStrip(biome) {
    const b = BIOMES[biome];
    return once('surfUReef_v1_' + biome, () => tile(RW, 128, (P) => {
      const reefs = [
        [20, 26, 18, 12],
        [72, 54, 14, 9],
        [146, 38, 22, 14],
        [34, 88, 24, 16],
        [118, 96, 20, 12],
        [158, 112, 18, 11],
      ];
      for (let i = 0; i < reefs.length; i++) {
        const [rx, ry, rw, rh] = reefs[i];
        P.ell(rx, ry, rw, rh, b.underReef);
        P.ell(rx - Math.round(rw * 0.4), ry - Math.round(rh * 0.45), Math.max(4, Math.round(rw * 0.45)), Math.max(3, Math.round(rh * 0.45)), b.underShadow);
        P.ell(rx + Math.round(rw * 0.45), ry - Math.round(rh * 0.3), Math.max(3, Math.round(rw * 0.35)), Math.max(2, Math.round(rh * 0.4)), b.underShadow);
        // Subtle branching sea fan stalks
        P.vl(rx - 5, ry - rh - 5, 6, b.underShadow);
        P.vl(rx + 4, ry - rh - 7, 8, b.underReef);
        P.p(rx + 3, ry - rh - 5, b.underShadow);
        P.p(rx + 5, ry - rh - 6, b.underShadow);
      }
    }));
  }

  // Gliding underwater manta ray silhouette
  function drawMantaShadow(ctx, P, mx, my, t, col) {
    const flap = Math.round(Math.sin(t * 3.2) * 2);
    ctx.globalAlpha = 0.22;
    P.ell(mx, my, 9, 5, col);
    // Swept pectoral wings
    P.hl(mx - 16, my - 1 + flap, 9, col);
    P.hl(mx - 14, my + flap, 8, col);
    P.hl(mx + 8, my - 1 + flap, 9, col);
    P.hl(mx + 7, my + flap, 8, col);
    // Whip tail
    P.vl(mx, my + 5, 7, col);
    P.p(mx + Math.round(Math.sin(t * 5)), my + 12, col);
    ctx.globalAlpha = 1;
  }

  // 3D SPX(34, 18) Tropical Banana Surfboard with 3 hand-crafted lean frames
  // dir: -1 = carving LEFT, 0 = centered, +1 = carving RIGHT
  function boardSpr(dir) {
    const dKey = dir < 0 ? 'L' : dir > 0 ? 'R' : 'C';
    return once('surfBrd_v4_' + dKey, () => SPX(34, 18, (a) => {
      const deck = a.mat('sbD', '#ffd43b', 1, { spec: 0.5, rim: 0.4 });
      const rail = a.mat('sbR', '#f08a24', 1, { spec: 0.25 });
      const fin = a.mat('sbF', '#e8483c', 1);
      if (dir < 0) {
        a.poly([[21, 12], [25, 13], [24, 17], [20, 16]], IT, fin);
        a.poly([[6, 5], [14, 3], [22, 5], [27, 9], [28, 13], [22, 14], [14, 12], [8, 9]], IT, rail);
        a.poly([[7, 4], [14, 2], [22, 4], [26, 8], [26, 11], [21, 12], [13, 10], [8, 7]], IT, deck);
      } else if (dir > 0) {
        a.poly([[13, 12], [9, 13], [10, 17], [14, 16]], IT, fin);
        a.poly([[28, 5], [20, 3], [12, 5], [7, 9], [6, 13], [12, 14], [20, 12], [26, 9]], IT, rail);
        a.poly([[27, 4], [20, 2], [12, 4], [8, 8], [8, 11], [13, 12], [21, 10], [26, 7]], IT, deck);
      } else {
        a.poly([[15, 13], [19, 13], [18, 17], [16, 17]], IT, fin);
        a.poly([[5, 7], [11, 4], [17, 3], [23, 4], [29, 7], [26, 12], [17, 14], [8, 12]], IT, rail);
        a.poly([[6, 6], [11, 3], [17, 2], [23, 3], [28, 6], [25, 10], [17, 12], [9, 10]], IT, deck);
      }
    }, (d) => {
      if (dir < 0) {
        for (let i = 0; i < 14; i++) {
          const x0 = 9 + i;
          const y0 = 4 + Math.round(i * 0.48);
          d.px(x0, y0, '#fff7c4');
          d.px(x0, y0 + 1, '#ff543c');
          d.px(x0, y0 + 2, i % 3 === 0 ? '#6e3f22' : '#ff543c');
        }
        d.px(8, 5, '#ffffff');
        d.px(9, 4, '#ffffff');
      } else if (dir > 0) {
        for (let i = 0; i < 14; i++) {
          const x0 = 25 - i;
          const y0 = 4 + Math.round(i * 0.48);
          d.px(x0, y0, '#fff7c4');
          d.px(x0, y0 + 1, '#ff543c');
          d.px(x0, y0 + 2, i % 3 === 0 ? '#6e3f22' : '#ff543c');
        }
        d.px(25, 5, '#ffffff');
        d.px(24, 4, '#ffffff');
      } else {
        for (let y = 3; y <= 10; y++) d.px(17, y, '#6e3f22');
        for (let y = 4; y <= 9; y++) {
          d.px(12, y, '#ff543c'); d.px(13, y, '#ff7252');
          d.px(21, y, '#ff543c'); d.px(22, y, '#ff7252');
        }
        d.hline(14, 20, 3, '#fff9ce');
        d.px(16, 4, '#ffffff');
        d.px(18, 4, '#ffffff');
      }
    }));
  }

  // 3D SPX(26, 20) Floating Wooden Wave Ramp with sunlit yellow chevrons
  function rampSpr() {
    return once('surfRamp_v4', () => SPX(26, 20, (a) => {
      const wood = a.mat('rmW', '#b8763e', 1, { spec: 0.3, rim: 0.35 });
      const side = a.mat('rmS', '#7c4824', 1);
      const floatT = a.mat('rmF', '#e6e8ec', 1, { rim: 0.3 });
      a.box(2, 13, 24, 18, IT, floatT);
      a.poly([[3, 14], [6, 3], [20, 3], [23, 14]], IT, wood);
      a.poly([[2, 14], [24, 14], [24, 17], [2, 17]], IT, side);
    }, (d) => {
      d.hline(5, 20, 7, '#6e3e1e');
      d.hline(4, 21, 11, '#6e3e1e');
      d.px(13, 5, '#ffe84a'); d.px(12, 6, '#ffe84a'); d.px(14, 6, '#ffe84a'); d.px(11, 7, '#ffd228'); d.px(15, 7, '#ffd228');
      d.px(13, 9, '#fff6a8'); d.px(12, 10, '#ffe84a'); d.px(14, 10, '#ffe84a'); d.px(11, 11, '#ffd228'); d.px(15, 11, '#ffd228');
    }));
  }

  // 3D SPX(24, 20) Jagged Red-Coral Reef Hazard
  function coralSpr() {
    return once('surfCoral_v4', () => SPX(24, 20, (a) => {
      const base = a.mat('crB', '#7c2032', 1);
      const red = a.mat('crR', '#e84448', 1, { spec: 0.25, rim: 0.35 });
      const hi = a.mat('crH', '#ff7048', 1, { spec: 0.35, rim: 0.35 });
      a.ell(12, 15.8, 9.8, 3.4, IT, base);
      a.poly([[4, 16], [2, 9], [6, 7], [8, 12], [9, 16]], IT, red);
      a.poly([[8, 16], [9, 4], [12, 2], [15, 6], [14, 16]], IT, hi);
      a.poly([[14, 16], [16, 7], [19, 6], [20, 11], [19, 16]], IT, red);
      a.poly([[18, 16], [20, 10], [22, 12], [21, 16]], IT, hi);
    }, (d) => {
      d.px(11, 3, '#ffe8d2'); d.px(12, 3, '#ffffff');
      d.px(4, 8, '#ffd2c2'); d.px(5, 8, '#ffe8d6');
      d.px(17, 7, '#ffd2c2'); d.px(18, 7, '#ffe8d6');
      d.px(11, 9, '#982032'); d.px(12, 12, '#881c2c');
    }));
  }

  // 3D SPX(22, 16) Cruising Cartoon Shark Dorsal Fin (faces RIGHT; mirror via scale(-1,1) for LEFT)
  function sharkSpr() {
    return once('surfShark_v4', () => SPX(22, 16, (a) => {
      const fin = a.mat('skF', '#3d566c', 1, { spec: 0.45, rim: 0.45 });
      const dark = a.mat('skD', '#223446', 1);
      a.poly([[4, 14], [8, 6], [14, 2], [13, 8], [18, 13], [16, 15], [4, 15]], IT, fin);
      a.poly([[13, 3], [14, 9], [17, 13], [13, 13]], IT, dark);
    }, (d) => {
      d.px(12, 3, '#b8d8ee');
      d.px(10, 5, '#9ec4e0');
      d.px(8, 8, '#8ab2d2');
      d.hline(5, 16, 14, '#e8fcff');
    }));
  }

  // 3D SPX(18, 18) Bobbing Pirate Driftwood Barrel
  function barrelSpr() {
    return once('surfBrl_v4', () => SPX(18, 18, (a) => {
      const wood = a.mat('brW', '#9c5a2c', 1, { spec: 0.28, rim: 0.3 });
      const band = a.mat('brB', '#404854', 1, { spec: 0.55 });
      a.ell(9, 9.5, 6.4, 7.0, IT, wood);
      a.box(3, 5.5, 15, 7.5, IT, band);
      a.box(3, 11.5, 15, 13.5, IT, band);
    }, (d) => {
      for (let y = 4; y <= 13; y++) {
        d.px(7, y, '#6e3a18'); d.px(11, y, '#6e3a18');
      }
      d.px(6, 6, '#b8c4d4'); d.px(8, 6, '#d8e4f0');
      d.px(6, 12, '#a8b4c4');
      d.px(9, 3, '#d89a64');
    }));
  }

  // 3D SPX(24, 28) Giant Pop-Up Octopus Tentacle (L3+)
  function tentacleSpr() {
    return once('surfTent_v1', () => SPX(24, 28, (a) => {
      const body = a.mat('tnB', '#a62666', 1, { spec: 0.35, rim: 0.55 });
      const shade = a.mat('tnS', '#5c1442', 1);
      const sucker = a.mat('tnK', '#ffd0de', 1, { spec: 0.4 });
      a.tube([[12, 24, 6.5], [10, 18, 5.6], [13, 12, 4.8], [15, 6, 3.6], [11, 3, 2.2]], IT, body);
      a.tube([[14, 24, 3.2], [12, 18, 2.6], [15, 12, 2.2]], null, shade);
      a.ell(8, 20, 2.1, 1.5, IT, sucker);
      a.ell(8, 15, 1.9, 1.4, IT, sucker);
      a.ell(10, 10, 1.6, 1.2, IT, sucker);
      a.ell(12, 6, 1.3, 1.0, IT, sucker);
    }, (d) => {
      d.px(10, 2, '#ff99bb');
      d.px(15, 6, '#ffc8dc');
      d.px(14, 12, '#ff80ab');
      d.px(7, 19, '#ffffff');
      d.px(7, 14, '#ffffff');
      d.px(9, 9, '#ffffff');
      d.hline(5, 19, 25, '#ff88a8');
    }));
  }

  // 3D SPX(20, 22) Golden Airborne Star Hoop (hollow center!)
  function hoopSpr() {
    return once('surfHoop_v4', () => {
      const sp = SPX(20, 22, (a) => {
        const gold = a.mat('hpG', '#ffd43b', 1, { spec: 0.65, rim: 0.45 });
        a.ell(10, 11, 8.2, 9.6, IT, gold);
      }, (d) => {
        d.px(7, 2, '#ffffff'); d.px(8, 2, '#fff8c8');
        d.px(10, 2, '#ff543c'); d.px(11, 2, '#ff8060');
      });
      const c = PX.canvas(20, 22);
      const x = c.getContext('2d');
      x.drawImage(sp, 0, 0);
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.ellipse(10, 11, 4.6, 5.8, 0, 0, Math.PI * 2);
      x.fill();
      x.globalCompositeOperation = 'source-over';
      const P = Painter(x);
      for (let i = 0; i < 40; i++) {
        const ang = (i / 40) * Math.PI * 2;
        const ix = Math.round(10 + Math.cos(ang) * 4.6);
        const iy = Math.round(11 + Math.sin(ang) * 5.8);
        P.p(ix, iy, iy < 9 ? '#9c5612' : '#3b2433');
      }
      return c;
    });
  }

  // 3D SPX(24, 24) Glowing Aqua Turbo Boost Ring (hollow center!)
  function turboRingSpr() {
    return once('surfTRing_v1', () => {
      const sp = SPX(24, 24, (a) => {
        const aqua = a.mat('trA', '#24f0ff', 1, { spec: 0.75, rim: 0.6 });
        a.ell(12, 12, 9.8, 10.2, IT, aqua);
      }, (d) => {
        d.px(8, 2, '#ffffff'); d.px(12, 2, '#c8ffff'); d.px(16, 2, '#ff78e8');
        d.px(3, 12, '#ffffff'); d.px(21, 12, '#ffffff');
      });
      const c = PX.canvas(24, 24);
      const x = c.getContext('2d');
      x.drawImage(sp, 0, 0);
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.ellipse(12, 12, 5.8, 6.2, 0, 0, Math.PI * 2);
      x.fill();
      x.globalCompositeOperation = 'source-over';
      const P = Painter(x);
      for (let i = 0; i < 44; i++) {
        const ang = (i / 44) * Math.PI * 2;
        const ix = Math.round(12 + Math.cos(ang) * 5.8);
        const iy = Math.round(12 + Math.sin(ang) * 6.2);
        P.p(ix, iy, iy < 10 ? '#d8ffff' : '#0888a8');
      }
      return c;
    });
  }

  // 3D SPX(20, 18) Cheeps Green Slime-Buoy
  function slimeBuoySpr() {
    return once('surfSlime_v1', () => SPX(20, 18, (a) => {
      const ring = a.mat('slR', '#38e84a', 1, { spec: 0.55, rim: 0.45 });
      const blob = a.mat('slB', '#8eff4a', 1, { spec: 0.65, rim: 0.5 });
      const base = a.mat('slD', '#1a8832', 1);
      a.ell(10, 12.6, 7.2, 3.8, IT, base);
      a.ell(10, 11.4, 7.0, 3.4, IT, ring);
      a.ell(10, 7.2, 4.8, 4.6, IT, blob);
    }, (d) => {
      d.px(8, 6, '#14441e'); d.px(12, 6, '#14441e');
      d.px(9, 8, '#14441e'); d.px(11, 8, '#14441e');
      d.px(8, 4, '#ffffff'); d.px(9, 4, '#e6ffc2');
      d.hline(6, 13, 12, '#d8ff72');
      d.px(5, 10, '#c8ff66'); d.px(14, 10, '#c8ff66');
    }));
  }

  // 3D SPX(26, 26) Cheeps on a bright lime inflatable inner tube cameo
  function cheepsRaftSpr() {
    return once('surfCheeps_v4', () => SPX(26, 26, (a) => {
      const ring = a.mat('chR', '#64ee28', 1, { spec: 0.5, rim: 0.45 });
      const stripe = a.mat('chS', '#f4fff0', 1);
      const body = a.mat('chB', '#ffbe42', 1, { spec: 0.3, rim: 0.35 });
      const beak = a.mat('chK', '#ff6828', 1);
      a.ell(13, 17, 10.6, 5.4, IT, ring);
      a.ell(7, 17, 2.5, 4.0, null, stripe);
      a.ell(19, 17, 2.5, 4.0, null, stripe);
      a.ell(13, 11.5, 5.8, 5.6, IT, body);
      a.poly([[12, 6], [13, 3], [15, 6]], IT, body);
      a.poly([[17, 11], [21, 12], [17, 13]], IT, beak);
    }, (d) => {
      d.px(15, 10, '#161218'); d.px(15, 9, '#ffffff');
      d.px(12, 12, '#ff88a0');
      d.hline(8, 17, 14, '#e4ffc4');
    }));
  }

  // 3D SPX(22, 14) Joyful Leaping Companion Dolphin (faces RIGHT; mirror via scale(-1,1))
  function dolphinSpr() {
    return once('surfDolph_v1', () => SPX(22, 14, (a) => {
      const top = a.mat('dlT', '#3e92dc', 1, { spec: 0.65, rim: 0.55 });
      const belly = a.mat('dlB', '#d8f4ff', 1, { spec: 0.35 });
      a.tube([[3, 9, 1.8], [7, 7, 2.8], [12, 5, 3.6], [17, 6, 2.4], [20, 8, 1.3]], IT, top);
      a.ell(12, 8.2, 5.2, 2.0, null, belly);
      // Dorsal fin
      a.poly([[9, 4], [11, 1], [13, 4]], IT, top);
      // Tail flukes
      a.poly([[1, 8], [4, 9], [1, 12]], IT, top);
    }, (d) => {
      d.px(17, 6, '#142438');
      d.px(16, 5, '#ffffff');
      d.px(11, 3, '#b8f0ff');
      d.px(14, 4, '#ffffff');
    }));
  }

  function Surf() {
    let tall, horizonY, chNow;
    let level, dist, goalDist, speed, baseSpeed;
    let px, py, targetX, vx, dragging, dragMoved, lastDragX;
    let airZ, airVz, jumpCd, landT, boostT;
    let trickStage, trickCd, trickPoseT, hydroT;
    let turbo, turboFlashT;
    let inv, flashT, mood, moodT;
    let flowChain, flowTimer, flowMult;
    let abSq, tipT, tipDone;
    let items, hazards, ramps, crests, dolphins, sprays, wakes;
    let spawnDist, rowCount, crestCd, dolphinCd, mantaX, mantaY, mantaDir, schoolPhase;
    let wavePush, wavePushT, cheepsCameo;
    let finishSpawned, finishY;
    let barY, barH, btnX, btnY, btnW, btnH, gaugeX, gaugeY, gaugeW, gaugeH;
    let keys = { l: false, r: false };

    const GRAV = 420;
    const MIN_X = 24;
    const MAX_X = 156;
    const JUMP_VEL = 166;
    const RAMP_VEL = 192;

    function recalcLayout(ch) {
      chNow = ch;
      tall = !M.quiet && ch > RH;
      horizonY = tall ? 104 : 86;
      if (!M.quiet) {
        barH = tall ? 38 : 30;
        barY = tall ? ch - barH - 20 : ch - barH - 4;
        py = tall ? barY - 46 : 230;
        btnW = 58;
        btnH = tall ? 26 : 22;
        btnX = RW - btnW - 8;
        btnY = barY + Math.round((barH - btnH) / 2);
        gaugeX = 10;
        gaugeW = RW - btnW - 26;
        gaugeH = 12;
        gaugeY = barY + Math.round((barH - gaugeH) / 2) + 4;
      } else {
        barH = 0;
        barY = ch;
        py = 238;
      }
    }

    function hideTip() {
      if (!tipDone) {
        tipDone = true;
        tipT = 0;
        tip(null);
      }
    }

    function addFlow(n) {
      flowChain += n;
      flowTimer = 3.4;
      const nm = clamp(1 + Math.floor(flowChain / 4), 1, 5);
      if (nm > flowMult) {
        flowMult = nm;
        api.popnum(Math.round(px), Math.round(py - airZ - 26), 'ВОЛНА ×' + flowMult + '!', '#ffe866', 0.85);
        snd('combo', flowMult);
        if (flowMult >= 3) spawnDolphin();
      }
    }

    function addTurbo(amount, autoIfFull) {
      const prev = turbo;
      turbo = clamp(turbo + amount, 0, 100);
      if (prev < 100 && turbo >= 100) {
        turboFlashT = 0.8;
        api.popnum(Math.round(px), Math.round(py - airZ - 32), 'ТУРБО ГОТОВО!', '#64faff', 0.9);
        snd('happy');
      } else if (autoIfFull && prev >= 100) {
        triggerTurbo();
      }
    }

    function triggerTurbo() {
      if (turbo < 100 && hydroT <= 0) return false;
      turbo = 0;
      hydroT = Math.max(hydroT, 1.8);
      boostT = Math.max(boostT, 1.6);
      api.shake(3.2);
      api.hitStop(0.032);
      api.ring(Math.round(px), Math.round(py + 4), 4, 28, '#5efaff', 0.34, 0.45);
      api.stars(Math.round(px), Math.round(py - 8), '#5efaff', 8);
      api.popnum(Math.round(px), Math.round(py - airZ - 26), 'ГИДРО-ТУРБО!', '#64faff', 0.95);
      spawnSpray(px, py + 4, -30, -34, '#5efaff', 10, 2);
      spawnSpray(px, py + 4, 30, -34, '#ff78e8', 6, 2);
      snd('combo', 4);
      return true;
    }

    function spawnSpray(x, y, vx0, vy0, col, count, sz) {
      for (let i = 0; i < count; i++) {
        if (sprays.length > 110) sprays.shift();
        sprays.push({
          x: x + rnd(-2, 2),
          y: y + rnd(-2, 2),
          vx: vx0 + rnd(-22, 22),
          vy: vy0 + rnd(-20, 10),
          c: col,
          sz: sz || (Math.random() < 0.45 ? 2 : 1),
          life: rnd(0.22, 0.46),
          maxLife: 0.46,
        });
      }
    }

    function spawnChromaSpray(x, y, count) {
      const cols = ['#38f2ff', '#ff64d8', '#ffe866', '#ffffff'];
      for (let i = 0; i < count; i++) {
        spawnSpray(x, y, rnd(-36, 36), rnd(-40, -10), cols[i % cols.length], 1, 2);
      }
    }

    function spawnDolphin() {
      if (dolphins.length >= 2) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      const startX = clamp(px + side * 34, 24, 156);
      dolphins.push({
        x: startX,
        y: py - rnd(2, 22),
        side,
        t: 0,
        dur: 0.95,
        splashedOut: false,
      });
      spawnSpray(startX, py, side * 12, -26, '#e8fcff', 5, 2);
    }

    function triggerJump(vel, fromRamp) {
      if (airZ > 2) return false;
      if (!fromRamp && jumpCd > 0) return false;
      airVz = vel;
      airZ = Math.max(airZ, 1);
      if (!fromRamp) jumpCd = 0.55;
      trickStage = 0;
      trickCd = 0.08;
      trickPoseT = 0;
      gSquish(abSq, 0.80, 1.24);
      snd(fromRamp ? 'jump' : 'whoosh');
      spawnSpray(px, py + 4, -vx * 0.2, -34, '#ffffff', fromRamp ? 12 : 8);
      api.dust(Math.round(px), Math.round(py + 4), '#e8fcff', 4);
      if (fromRamp) {
        addFlow(2);
        addTurbo(10, false);
        api.popnum(Math.round(px), Math.round(py - 26), 'ТРАМПЛИН!', '#ffe866', 0.72);
      }
      return true;
    }

    function triggerTrick() {
      if (airZ <= 6 || trickStage >= 3 || trickCd > 0) return false;
      trickStage++;
      trickCd = 0.14;
      trickPoseT = 0.34;
      // Generous apex hang-time boost so chaining 1 -> 2 -> 3 feels responsive and snappy
      airVz = Math.max(airVz, 68 - trickStage * 10);
      gSquish(abSq, 0.84, 1.20);
      if (trickStage === 1) {
        addFlow(1);
        addTurbo(8, false);
        api.bonus(1, Math.round(px), Math.round(py - airZ - 26));
        api.popnum(Math.round(px), Math.round(py - airZ - 18), 'ИНДИ-ГРЭБ! (+1)', '#ffe866', 0.82);
        api.stars(Math.round(px), Math.round(py - airZ - 10), '#ffe866', 5);
        snd('star');
      } else if (trickStage === 2) {
        addFlow(2);
        addTurbo(12, false);
        api.bonus(2, Math.round(px), Math.round(py - airZ - 28));
        api.ring(Math.round(px), Math.round(py - airZ), 3, 18, '#5efaff', 0.28, 0.8);
        api.popnum(Math.round(px), Math.round(py - airZ - 20), '360 ФЛИП! (+2)', '#64faff', 0.88);
        api.stars(Math.round(px), Math.round(py - airZ - 10), '#64faff', 7);
        snd('happy');
      } else {
        addFlow(3);
        addTurbo(18, false);
        api.bonus(3, Math.round(px), Math.round(py - airZ - 30));
        api.shake(2.4);
        api.ring(Math.round(px), Math.round(py - airZ), 4, 24, '#ffe866', 0.34, 0.9);
        api.ring(Math.round(px), Math.round(py - airZ), 2, 18, '#ff78e8', 0.26, 0.9);
        spawnChromaSpray(px, py - airZ, 10);
        api.popnum(Math.round(px), Math.round(py - airZ - 22), 'СУПЕР-САЛЬТО! (+3)', '#ff90f0', 0.95);
        api.stars(Math.round(px), Math.round(py - airZ - 12), '#ffe866', 10);
        snd('combo', 4);
      }
      return true;
    }

    function triggerJumpOrTrick() {
      hideTip();
      if (airZ > 6) {
        if (!triggerTrick() && turbo >= 100) triggerTurbo();
      } else {
        triggerJump(JUMP_VEL, false);
      }
    }

    function pickSafeLane(blocked) {
      const lanes = [38, 64, 90, 116, 142];
      const free = lanes.filter((lx) => !blocked.some((bx) => Math.abs(bx - lx) < 24));
      if (free.length === 0) return 90;
      return free[Math.floor(Math.random() * free.length)];
    }

    function spawnCrest(yStart) {
      const w = Math.round(38 + Math.random() * 24);
      const cx = clamp(44 + Math.random() * 92, 34 + w * 0.3, 146 - w * 0.3);
      crests.push({ x: cx, y: yStart, w, hit: false, phase: rnd(0, 6.28) });
    }

    function spawnRow(yStart) {
      rowCount++;
      const roll = Math.random();

      // 1. Sweeping S-curve of Golden Bananas
      if (rowCount % 2 === 1 || roll < 0.55) {
        const amp = 28 + rnd(0, 16);
        const dir = rowCount % 4 < 2 ? 1 : -1;
        const center = 90 + rnd(-10, 10);
        const count = 4;
        for (let i = 0; i < count; i++) {
          const u = i / (count - 1);
          const bx = clamp(center + Math.sin(u * Math.PI) * amp * dir, 30, 150);
          const by = yStart - i * 17;
          items.push({ kind: i === 2 ? 'gold' : 'banana', x: bx, y: by, z: 0, got: false, bob: rnd(0, 6.28) });
        }
      }

      // 2. Floating wooden wave ramp + elevated golden airborne hoop
      if (roll < 0.34 || rowCount % 4 === 0) {
        const rx = clamp(42 + Math.random() * 96, 40, 140);
        ramps.push({ x: rx, y: yStart - 6, hit: false });
        items.push({ kind: 'hoop', x: rx, y: yStart - 48, z: 24, got: false, bob: rnd(0, 6.28) });
        items.push({ kind: 'gold', x: rx, y: yStart - 66, z: 28, got: false, bob: rnd(0, 6.28) });
      } else if (rowCount % 3 === 0 || roll > 0.78) {
        // 2b. Glowing Aqua Turbo Boost Ring hovering on a water lane!
        const tx = clamp(36 + Math.random() * 108, 36, 144);
        items.push({ kind: 'turboRing', x: tx, y: yStart - 22, z: 0, got: false, bob: rnd(0, 6.28) });
      }

      // 3. Rolling foaming wave crest for Crest Wave-Boost
      if (crestCd <= 0 && (roll > 0.42 || rowCount % 3 === 1)) {
        spawnCrest(yStart - 34);
        crestCd = 1.6;
      }

      // 4. Fair hazards (always leaving wide safe corridor!)
      const blocked = [];
      const hazChance = clamp(0.62 + level * 0.04, 0.62, 0.90);
      if (Math.random() < hazChance && rowCount > 1) {
        const hCount = (level >= 3 && Math.random() < 0.35) ? 2 : 1;
        for (let k = 0; k < hCount; k++) {
          const hx = pickSafeLane(blocked);
          blocked.push(hx);
          const hr = Math.random();
          if (level >= 3 && hr < 0.24) {
            // Pop-Up Giant Octopus Tentacle with 0.85s crimson-foam whirlpool telegraph!
            hazards.push({
              kind: 'tentacle',
              x: hx,
              y: yStart - 12 - k * 16,
              vx: 0,
              dir: 1,
              hit: false,
              nearMissed: false,
              warnT: 0.85,
              emergeT: 0,
              phase: 'warn',
              bob: rnd(0, 6.28),
            });
          } else if (level >= 2 && hr < 0.50) {
            const sDir = hx < 90 ? 1 : -1;
            hazards.push({
              kind: 'shark',
              x: hx,
              y: yStart - 22 - k * 14,
              vx: sDir * (22 + Math.min(18, level * 2.5)),
              dir: sDir,
              hit: false,
              bob: rnd(0, 6.28),
            });
          } else if (hr < 0.76) {
            hazards.push({
              kind: 'coral',
              x: hx,
              y: yStart - 16 - k * 18,
              vx: 0,
              dir: 1,
              hit: false,
              bob: rnd(0, 6.28),
            });
          } else {
            hazards.push({
              kind: 'barrel',
              x: hx,
              y: yStart - 12 - k * 20,
              vx: 0,
              dir: 1,
              hit: false,
              bob: rnd(0, 6.28),
            });
          }
        }
      }
    }

    function setup(L) {
      level = L;
      const e = easeOf('surf');
      const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
      recalcLayout(ch);
      baseSpeed = (68 + Math.min(34, (L - 1) * 4.5)) * (1 - e * 0.2);
      speed = baseSpeed;
      goalDist = Math.round(1150 + 260 * Math.sqrt(Math.max(0, L - 1)));
      dist = 0;
      px = 90;
      targetX = 90;
      vx = 0;
      dragging = false;
      dragMoved = false;
      lastDragX = 90;
      airZ = 0;
      airVz = 0;
      jumpCd = 0;
      landT = 0;
      trickStage = 0;
      trickCd = 0;
      trickPoseT = 0;
      boostT = 0;
      hydroT = 0;
      turbo = 0;
      turboFlashT = 0;
      inv = 0.6;
      flashT = 0;
      mood = null;
      moodT = 0;
      flowChain = 0;
      flowTimer = 0;
      flowMult = 1;
      abSq = mkSpring();
      items = [];
      hazards = [];
      ramps = [];
      crests = [];
      dolphins = [];
      sprays = [];
      wakes = [];
      spawnDist = 0;
      rowCount = 0;
      crestCd = 0;
      dolphinCd = 0;
      mantaX = -24;
      mantaY = horizonY + 86;
      mantaDir = 1;
      schoolPhase = 0;
      wavePush = 0;
      wavePushT = 0;
      cheepsCameo = null;
      finishSpawned = false;
      finishY = -100;
      keys = { l: false, r: false };

      spawnRow(horizonY + 26);
      spawnRow(horizonY + 78);
      spawnCrest(horizonY + 52);
      api.prog(0);
    }

    function smashHazard(hz, b) {
      hz.hit = true;
      api.hitStop(0.036);
      api.shake(2.6);
      const isSlime = hz.kind === 'slimeBuoy' || hz.kind === 'coconut';
      const bonusPts = isSlime ? 2 : 1;
      api.bonus(bonusPts, Math.round(hz.x), Math.round(hz.y - 10));
      if (isSlime) {
        api.popnum(Math.round(hz.x), Math.round(hz.y - 16), '+2 ЧЕПС-СПЛЭШ!', '#a8ff48', 0.9);
        spawnSpray(hz.x, hz.y, 0, -32, '#8eff4a', 12, 2);
      } else {
        api.popnum(Math.round(hz.x), Math.round(hz.y - 16), 'КРУШИ! +' + bonusPts, '#64faff', 0.78);
        spawnSpray(hz.x, hz.y, 0, -32, '#c88044', 10, 2);
      }
      spawnSpray(hz.x, hz.y, 0, -24, b.foam, 8, 2);
      api.ring(Math.round(hz.x), Math.round(hz.y), 4, 20, isSlime ? '#8eff4a' : '#64faff', 0.28, 0.55);
      api.stars(Math.round(hz.x), Math.round(hz.y - 6), isSlime ? '#a8ff48' : '#ffe866', 6);
      snd('combo', 3);
    }

    function stepPhysics(dt) {
      const b = BIOMES[(level - 1) % 4];
      gSpring(abSq, 1, 1, 0, dt);

      if (inv > 0) inv = Math.max(0, inv - dt);
      if (flashT > 0) flashT = Math.max(0, flashT - dt);
      if (moodT > 0) moodT = Math.max(0, moodT - dt);
      if (jumpCd > 0) jumpCd = Math.max(0, jumpCd - dt);
      if (landT > 0) landT = Math.max(0, landT - dt);
      if (trickCd > 0) trickCd = Math.max(0, trickCd - dt);
      if (trickPoseT > 0) trickPoseT = Math.max(0, trickPoseT - dt);
      if (boostT > 0) boostT = Math.max(0, boostT - dt);
      if (hydroT > 0) hydroT = Math.max(0, hydroT - dt);
      if (turboFlashT > 0) turboFlashT = Math.max(0, turboFlashT - dt);
      if (crestCd > 0) crestCd = Math.max(0, crestCd - dt);

      if (tipT > 0) {
        tipT -= dt;
        if (tipT <= 0) hideTip();
      }

      if (flowTimer > 0) {
        flowTimer -= dt;
        if (flowTimer <= 0) {
          flowChain = 0;
          flowMult = 1;
        }
      }

      if (wavePushT > 0) {
        wavePushT -= dt;
        if (wavePushT <= 0) wavePush = 0;
      }

      if (cheepsCameo) {
        cheepsCameo.t += dt;
        if (cheepsCameo.t >= cheepsCameo.dur) cheepsCameo = null;
      }

      // Keyboard steering
      if (keys.l) targetX = clamp(targetX - 165 * dt, MIN_X, MAX_X);
      if (keys.r) targetX = clamp(targetX + 165 * dt, MIN_X, MAX_X);

      // Smooth responsive carving physics
      const err = targetX - px;
      const desiredVx = clamp(err * 11, -185, 185) + wavePush;
      vx += (desiredVx - vx) * Math.min(1, dt * 13);
      px = clamp(px + vx * dt, MIN_X, MAX_X);

      // Forward ocean scroll speed scaled by Flow combo, crest boost & Hydro-Turbo
      const targetSpd = baseSpeed + (flowMult - 1) * 7 + (boostT > 0 ? 30 : 0) + (hydroT > 0 ? 22 : 0);
      speed += (targetSpd - speed) * Math.min(1, dt * 5);
      const dyScroll = speed * dt;
      dist += dyScroll;

      // Underwater manta ray & fish school parallax movement
      schoolPhase += dt;
      mantaX += mantaDir * 14 * dt;
      mantaY += dyScroll * 0.22;
      if (mantaY > chNow + 24 || mantaX > RW + 30 || mantaX < -30) {
        mantaDir = Math.random() < 0.5 ? 1 : -1;
        mantaX = mantaDir > 0 ? -24 : RW + 24;
        mantaY = horizonY + 28 + Math.random() * Math.max(40, chNow - horizonY - 90);
      }

      // Leaping companion dolphins when ВОЛНА ×3+
      if (flowMult >= 3) {
        dolphinCd -= dt;
        if (dolphinCd <= 0) {
          spawnDolphin();
          dolphinCd = rnd(1.8, 3.0);
        }
      }
      for (let i = dolphins.length - 1; i >= 0; i--) {
        const dl = dolphins[i];
        dl.t += dt;
        dl.y += dyScroll * 0.14;
        if (!dl.splashedOut && dl.t > dl.dur * 0.88) {
          dl.splashedOut = true;
          spawnSpray(dl.x + dl.side * 10, dl.y + 4, dl.side * 18, -22, b.foam, 6, 2);
        }
        if (dl.t >= dl.dur) dolphins.splice(i, 1);
      }

      // Airborne parabolic Big Air Jump & 3-stage trick chain
      if (airZ > 0 || airVz > 0) {
        airZ += airVz * dt;
        airVz -= GRAV * dt;

        // Clean splashdown!
        if (airZ <= 0) {
          airZ = 0;
          airVz = 0;
          landT = 0.22;
          gSquish(abSq, 1.24, 0.76);
          snd('splash');
          spawnSpray(px - 10, py + 4, -36, -24, b.foam, 7, 2);
          spawnSpray(px + 10, py + 4, 36, -24, b.foam, 7, 2);
          if (trickStage >= 2) {
            // Invulnerable Hydro-Turbo Splashdown!
            hydroT = Math.max(hydroT, 1.2);
            boostT = Math.max(boostT, 1.2);
            api.hitStop(0.032);
            api.shake(2.6);
            api.ring(Math.round(px), Math.round(py + 4), 4, 28, '#5efaff', 0.34, 0.45);
            api.ring(Math.round(px), Math.round(py + 4), 2, 20, '#ffffff', 0.26, 0.45);
            spawnChromaSpray(px, py + 2, 8);
            api.popnum(Math.round(px), Math.round(py - 22), 'ГИДРО-СПЛЭШ!', '#64faff', 0.85);
            snd('combo', 3);
          } else if (boostT > 0) {
            api.ring(Math.round(px), Math.round(py + 4), 4, 18, b.ribbonHi, 0.28, 0.45);
          }
          trickStage = 0;
          trickPoseT = 0;
        }
      } else {
        // Carving wake ribbons & rail spray
        if (Math.random() < 0.76) {
          wakes.push({ x: px, y: py + 5, w: Math.abs(vx) > 25 ? 7 : 5, life: 0.48, maxLife: 0.48 });
        }
        if (hydroT > 0 && Math.random() < 0.85) {
          spawnChromaSpray(px, py + 4, 1);
        } else if (Math.abs(vx) > 28) {
          const opp = vx > 0 ? -1 : 1;
          const sprayCol = b.neon ? '#5efaff' : flowMult >= 3 ? '#ffe866' : b.foam;
          spawnSpray(px + opp * 9, py + 3, opp * (22 + Math.abs(vx) * 0.24), -18 - rnd(0, 14), sprayCol, 1, Math.random() < 0.5 ? 2 : 1);
        }
      }

      // Spawn rows steadily until finish buoy arch approaches
      if (!finishSpawned) {
        spawnDist += dyScroll;
        if (dist < goalDist - 180 && spawnDist >= 76) {
          spawnDist -= 76;
          spawnRow(horizonY - 6);
        } else if (dist >= goalDist - 160) {
          finishSpawned = true;
          finishY = horizonY - 12;
        }
      } else {
        finishY += dyScroll;
      }

      // Move & check rolling foaming wave crests (Crest Wave-Boost!)
      for (let i = crests.length - 1; i >= 0; i--) {
        const cr = crests[i];
        cr.y += dyScroll * 0.96;
        if (!cr.hit && airZ < 8 && Math.abs(cr.y - py) < 10 && Math.abs(cr.x - px) < cr.w * 0.5 + 8) {
          cr.hit = true;
          boostT = Math.max(boostT, 0.75);
          addFlow(1);
          addTurbo(12, false);
          api.bonus(1, Math.round(px), Math.round(py - 20));
          api.popnum(Math.round(px), Math.round(py - 18), 'ГРЕБЕНЬ! +1', '#a8faff', 0.82);
          spawnSpray(px - 8, py + 2, -32, -32, '#ffffff', 7, 2);
          spawnSpray(px + 8, py + 2, 32, -32, b.ribbonHi, 7, 2);
          api.ring(Math.round(px), Math.round(py + 4), 3, 18, '#ffffff', 0.26, 0.42);
          snd('whoosh');
        }
        if (cr.y > chNow + 24) crests.splice(i, 1);
      }

      // Move & collect items (golden bananas, airborne hoops, aqua turbo rings)
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += dyScroll;
        if (it.got) {
          items.splice(i, 1);
          continue;
        }
        const dx = Math.abs(it.x - px);
        const dy = Math.abs(it.y - py);
        const hitZ = it.z > 0 ? airZ >= 10 : airZ < 24;
        const radX = (it.kind === 'hoop' || it.kind === 'turboRing') ? 20 : 14;
        const radY = (it.kind === 'hoop' || it.kind === 'turboRing') ? 19 : 14;
        if (dx < radX && dy < radY && hitZ) {
          it.got = true;
          const showY = Math.round(py - airZ - 14);
          if (it.kind === 'turboRing') {
            addFlow(2);
            addTurbo(38, true);
            boostT = Math.max(boostT, 0.95);
            api.shake(2.2);
            api.ring(Math.round(it.x), Math.round(it.y - it.z), 4, 24, '#38f2ff', 0.30, 0.85);
            spawnChromaSpray(it.x, it.y - it.z, 14);
            api.popnum(Math.round(it.x), showY - 8, 'ТУРБО-КОЛЬЦО!', '#5efaff', 0.85);
            snd('combo', 3);
          } else if (it.kind === 'hoop') {
            addFlow(3);
            addTurbo(18, false);
            api.bonus(2, Math.round(it.x), showY);
            api.popnum(Math.round(it.x), showY - 8, 'КОЛЬЦО!', '#ffe866', 0.8);
            api.stars(Math.round(it.x), showY, '#ffe866', 8);
            snd('happy');
          } else if (it.kind === 'gold') {
            addFlow(2);
            addTurbo(6, false);
            api.bonus(1, Math.round(it.x), showY);
            api.stars(Math.round(it.x), showY, '#ffe866', 5);
            snd('coin');
          } else {
            addFlow(1);
            addTurbo(2, false);
            api.stars(Math.round(it.x), showY, '#fff27a', 3);
            snd('coin');
          }
          items.splice(i, 1);
          continue;
        }
        if (it.y > chNow + 26) items.splice(i, 1);
      }

      // Move & trigger wooden wave ramps
      for (let i = ramps.length - 1; i >= 0; i--) {
        const rp = ramps[i];
        rp.y += dyScroll;
        if (!rp.hit && airZ < 10 && Math.abs(rp.x - px) < 18 && Math.abs(rp.y - py) < 13) {
          rp.hit = true;
          triggerJump(RAMP_VEL, true);
        }
        if (rp.y > chNow + 30) ramps.splice(i, 1);
      }

      // Move & collide hazards (coral, shark fins, barrels, octopus tentacles, Cheeps slime-buoys)
      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        hz.y += dyScroll;
        if (hz.vx !== 0) {
          hz.x += hz.vx * dt;
          if (hz.x < 22) { hz.x = 22; hz.vx = Math.abs(hz.vx); hz.dir = 1; }
          if (hz.x > 158) { hz.x = 158; hz.vx = -Math.abs(hz.vx); hz.dir = -1; }
        }
        // Pop-up giant octopus tentacle state machine
        if (hz.kind === 'tentacle') {
          if (hz.phase === 'warn') {
            hz.warnT -= dt;
            if (hz.warnT <= 0) {
              hz.phase = 'up';
              hz.emergeT = 0;
              api.shake(1.8);
              spawnSpray(hz.x, hz.y + 4, 0, -34, '#ff78a8', 10, 2);
              api.ring(Math.round(hz.x), Math.round(hz.y + 4), 3, 18, '#ff5080', 0.28, 0.45);
              snd('splash');
            }
          } else {
            hz.emergeT += dt;
          }
        }

        const isActive = hz.kind !== 'tentacle' || hz.phase === 'up';
        const hitX = Math.abs(hz.x - px) < 13;
        const hitY = Math.abs(hz.y - py) < 11;

        if (isActive && !hz.hit && hitX && hitY) {
          const isSmashable = hz.kind === 'barrel' || hz.kind === 'slimeBuoy' || hz.kind === 'coconut';
          if (airZ >= 8) {
            hz.hit = true;
            if (hz.kind === 'tentacle') {
              api.bonus(2, Math.round(px), Math.round(py - airZ - 16));
              api.popnum(Math.round(px), Math.round(py - airZ - 14), '+2 ОПАСНО!', '#ff88c8', 0.88);
              api.stars(Math.round(px), Math.round(py - airZ - 8), '#ff88c8', 6);
              addFlow(2);
              addTurbo(12, false);
              snd('star');
            } else if (hz.kind === 'slimeBuoy' || hz.kind === 'coconut') {
              api.bonus(2, Math.round(px), Math.round(py - airZ - 16));
              api.popnum(Math.round(px), Math.round(py - airZ - 14), '+2 ЧЕПС-СПЛЭШ!', '#a8ff48', 0.88);
              api.stars(Math.round(px), Math.round(py - airZ - 8), '#a8ff48', 6);
              addFlow(2);
              snd('star');
            } else {
              api.popnum(Math.round(px), Math.round(py - airZ - 14), 'ПЕРЕЛЁТ!', '#a8f8ff', 0.65);
              addFlow(1);
            }
          } else if (hydroT > 0 && isSmashable) {
            smashHazard(hz, b);
          } else if (hydroT > 0 || inv > 0) {
            // Invulnerable pass-through during Hydro-Turbo aura or hit blink
          } else {
            hz.hit = true;
            inv = 1.2;
            flashT = 0.14;
            mood = 'hurt';
            moodT = 0.55;
            flowChain = 0;
            flowMult = 1;
            flowTimer = 0;
            boostT = 0;
            gSquish(abSq, 1.24, 0.78);
            spawnSpray(px, py, -vx * 0.3, -34, b.foam, 12, 2);
            api.ring(Math.round(px), Math.round(py), 4, 18, '#ffffff', 0.3, 0.5);
            if (api.hurt()) return;
          }
        }
        if (hz.y > chNow + 28) hazards.splice(i, 1);
      }

      // Update wakes
      for (let i = wakes.length - 1; i >= 0; i--) {
        const wk = wakes[i];
        wk.y += dyScroll * 0.92;
        wk.w += dt * 18;
        wk.life -= dt;
        if (wk.life <= 0 || wk.y > chNow + 14) wakes.splice(i, 1);
      }

      // Update spray droplets
      for (let i = sprays.length - 1; i >= 0; i--) {
        const sp = sprays[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 150 * dt;
        if (sp.life <= 0) sprays.splice(i, 1);
      }

      api.prog(clamp(dist / goalDist, 0, 1));
      if (dist >= goalDist) {
        api.popnum(90, Math.max(92, py - 56), 'ФИНИШ!', '#ffe866', 0.9);
        api.levelUp();
      }
    }

    const g = {
      snapY: 162,
      cheepsAnchor() {
        const side = px < 90 ? 1 : -1;
        return { x: side > 0 ? 162 : 18, y: clamp(horizonY + 58, 120, 210) };
      },
      cheepsApply(ev) {
        hideTip();
        const side = px < 90 ? 1 : -1;
        const cx = side > 0 ? 162 : 18;
        const cy = horizonY + 54;
        cheepsCameo = { x: cx, y: cy, side, t: 0, dur: 2.3 };
        const mode = (ev && typeof ev.mode === 'number') ? (ev.mode & 1) : (Math.random() < 0.5 ? 0 : 1);

        if (mode === 0) {
          // Mode 0: Cheeps pops up on bright lime inner-tube kicking a telegraphed sideways wave push
          wavePush = side > 0 ? -44 : 44;
          wavePushT = 1.45;
          api.popnum(90, horizonY + 34, 'ВОЛНА ЧЕПСА!', '#9eff78', 0.85);
          spawnSpray(cx, cy + 8, side > 0 ? -36 : 36, -18, '#a8ff48', 8, 2);
        } else {
          // Mode 1: Cheeps tosses a bobbing green slime-buoy ahead (+2 ЧЕПС-СПЛЭШ! on jump/smash)
          const tx = clamp(px + (Math.random() < 0.5 ? -20 : 20), 34, 146);
          hazards.push({ kind: 'slimeBuoy', x: tx, y: horizonY + 8, vx: 0, dir: 1, hit: false, bob: rnd(0, 6.28) });
          api.stars(Math.round(tx), horizonY + 12, '#8eff4a', 5);
          api.popnum(Math.round(tx), horizonY + 26, 'СЛАЙМ-БУЙ!', '#8eff4a', 0.78);
        }
        return { pawTarget: { x: cx, y: cy } };
      },
      cheepsBonked() {
        const b = BIOMES[(level - 1) % 4];
        const bx = cheepsCameo ? cheepsCameo.x : (px < 90 ? 156 : 24);
        const by = cheepsCameo ? cheepsCameo.y : (horizonY + 54);
        cheepsCameo = null;
        wavePush = 0;
        wavePushT = 0;
        // Remove Cheeps's slime-buoys on bonk!
        for (let i = hazards.length - 1; i >= 0; i--) {
          if (hazards[i].kind === 'slimeBuoy' || hazards[i].kind === 'coconut') {
            spawnSpray(hazards[i].x, hazards[i].y, 0, -24, '#8eff4a', 6, 2);
            hazards.splice(i, 1);
          }
        }
        api.popnum(Math.round(clamp(bx, 34, 146)), Math.round(by - 12), 'СДУЛСЯ!', '#a8ff48', 0.9);
        api.ring(Math.round(bx), Math.round(by), 4, 24, '#a8ff48', 0.34, 0.7);
        api.stars(Math.round(bx), Math.round(by), b.foam, 8);
        spawnSpray(bx, by, 0, -34, '#8eff48', 10, 2);
        spawnSpray(bx, by, 0, -26, b.foam, 8, 2);
        snd('splash');
      },
      init(L) {
        setup(L);
        tipDone = false;
        if (L === 1) {
          tipT = 4.2;
          tip('Тяни влево/вправо; кнопка/тап в воздухе — цепь трюков!');
        } else {
          tipT = 0;
          tipDone = true;
        }
      },
      onLevel(L) {
        setup(L);
        tipT = 0;
        tipDone = true;
      },
      demo() {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        recalcLayout(ch);
        setup(1);
        inv = 0;
        px = 78;
        targetX = 78;
        vx = -52;
        airZ = 0;
        flowMult = 3;
        flowChain = 8;
        turbo = 64;
        items = [
          { kind: 'banana', x: 112, y: horizonY + 38, z: 0, got: false, bob: 0 },
          { kind: 'gold', x: 126, y: horizonY + 62, z: 0, got: false, bob: 0.8 },
          { kind: 'banana', x: 114, y: horizonY + 86, z: 0, got: false, bob: 1.6 },
          { kind: 'turboRing', x: 52, y: horizonY + 52, z: 0, got: false, bob: 0.5 },
        ];
        ramps = [
          { x: 52, y: horizonY + 98, hit: false },
        ];
        crests = [
          { x: 108, y: horizonY + 124, w: 50, hit: false, phase: 0.5 },
        ];
        dolphins = [
          { x: 122, y: py - 10, side: 1, t: 0.36, dur: 0.95, splashedOut: false },
        ];
        hazards = [
          { kind: 'coral', x: 142, y: horizonY + 122, vx: 0, dir: 1, hit: false, bob: 0 },
          { kind: 'shark', x: 44, y: horizonY + 162, vx: 24, dir: 1, hit: false, bob: 1.1 },
        ];
        wakes = [
          { x: 80, y: py + 12, w: 8, life: 0.42, maxLife: 0.48 },
          { x: 85, y: py + 24, w: 12, life: 0.34, maxLife: 0.48 },
          { x: 90, y: py + 38, w: 17, life: 0.24, maxLife: 0.48 },
        ];
        sprays = [
          { x: 90, y: py + 2, vx: 20, vy: -12, c: '#ffffff', sz: 2, life: 0.4, maxLife: 0.46 },
          { x: 96, y: py - 2, vx: 28, vy: -18, c: '#b8f8ff', sz: 2, life: 0.35, maxLife: 0.46 },
          { x: 88, y: py - 6, vx: 14, vy: -22, c: '#ffffff', sz: 1, life: 0.3, maxLife: 0.46 },
        ];
      },
      update(dt) {
        let rem = Math.min(dt, 0.05);
        while (rem > 0) {
          const step = Math.min(rem, 1 / 60);
          stepPhysics(step);
          rem -= step;
        }
      },
      secondTap() {
        triggerJumpOrTrick();
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        if (!M.quiet) recalcLayout(ch);
        const biome = (level - 1) % 4;
        const b = BIOMES[biome];
        const t = M.gT || 0;

        // 1. Compact Scenic Horizon Sky
        ctx.drawImage(bgSky(ch, horizonY, biome), 0, 0);
        const sy = clamp(Math.round(horizonY * 0.62), 34, horizonY - 14);
        if (b.starMode) {
          mgDiffuse(ctx, b.sunX, sy, 36, 26, b.sunBloom, 0.18, { core: 0.22 });
          if ((Math.floor(t * 4) & 1) === 0) P.p(28, 22, '#ffffff');
          if ((Math.floor(t * 3 + 1) & 1) === 0) P.p(92, 18, '#8ef8ff');
        } else {
          mgDiffuse(ctx, b.sunX, sy, 46, 32, b.sun, 0.24, { core: 0.30 });
          drawSunRays(ctx, horizonY, t, b.sunCore, b.rayA);
        }

        // Drifting shaded clouds
        const cFarX = Math.floor(t * 4) % RW;
        const cNearX = Math.floor(t * 8) % RW;
        const cld0 = cloudStrip(biome, 0);
        const cld1 = cloudStrip(biome, 1);
        ctx.drawImage(cld0, -cFarX, 12);
        ctx.drawImage(cld0, RW - cFarX, 12);
        ctx.drawImage(cld1, -cNearX, Math.round(horizonY * 0.34));
        ctx.drawImage(cld1, RW - cNearX, Math.round(horizonY * 0.34));

        // Gliding seagulls
        for (let bi = 0; bi < 3; bi++) {
          const bx = Math.round(((bi * 68 + t * (11 + bi * 3)) % 204) - 12);
          const by = Math.round(18 + bi * 14 + Math.sin(t * 2.6 + bi * 1.4) * 2);
          const flap = Math.floor(t * 6 + bi) % 3;
          const wy0 = flap === 0 ? -2 : flap === 1 ? 0 : 1;
          P.p(bx - 2, by + wy0, b.bird);
          P.p(bx - 1, by, b.bird);
          P.p(bx, by + 1, b.bird);
          P.p(bx + 1, by, b.bird);
          P.p(bx + 2, by + wy0, b.bird);
        }

        // Volcanic sandy island silhouette on horizon + live swaying palm trees
        const islY = horizonY - 32;
        ctx.drawImage(islandTile(biome), 0, islY);
        drawSwayPalm(P, 26, horizonY - 14, 10, -1, Math.sin(t * 2.1) * 1.4, b);
        drawSwayPalm(P, 114, horizonY - 16, 12, 1, Math.sin(t * 1.9 + 1.0) * 1.6, b);
        drawSwayPalm(P, 126, horizonY - 18, 9, -1, Math.sin(t * 2.3 + 2.2) * 1.3, b);

        // 2. Rich Multi-Layer Translucent Ocean & Underwater Parallax
        const oceanH = ch - horizonY;
        ctx.drawImage(oceanBaseTile(ch, horizonY, biome), 0, horizonY);

        // 2a. Dark swaying sunken coral reef silhouettes beneath the surface
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, RW, oceanH);
        ctx.clip();
        const reefTile = underReefStrip(biome);
        const reefOff = Math.floor(dist * 0.26) % 128;
        const reefSway = Math.round(Math.sin(t * 1.3) * 2);
        ctx.globalAlpha = 0.34;
        for (let ry = horizonY - 128 + reefOff; ry < ch; ry += 128) {
          ctx.drawImage(reefTile, reefSway, ry);
        }
        ctx.globalAlpha = 1;

        // 2b. Gliding manta ray shadow beneath the waves
        drawMantaShadow(ctx, P, Math.round(mantaX), Math.round(mantaY), t, b.underShadow);

        // 2c. Darting school-of-fish shadows beneath the waves
        const schX = Math.round(((schoolPhase * 16 + 40) % 210) - 18);
        const schY = Math.round(horizonY + 46 + ((Math.floor(schoolPhase * 0.2) * 53) % Math.max(40, oceanH - 110)));
        ctx.globalAlpha = 0.24;
        for (let f = 0; f < 6; f++) {
          const fx = schX + (f % 3) * 7 - Math.round(Math.sin(t * 4 + f) * 1.5);
          const fy = schY + Math.floor(f / 3) * 5 + Math.round(Math.cos(t * 3 + f) * 1.5);
          P.hl(fx, fy, 4, b.underShadow);
          P.p(fx - 1, fy, b.underShadow);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // 2d. Shimmering sun/moon reflection column on the water
        const refRows = Math.min(18, Math.floor(oceanH / 8));
        for (let k = 0; k < refRows; k++) {
          const ry = horizonY + 4 + k * 6;
          const rw = Math.max(4, Math.round(24 - k * 0.9 + Math.sin(t * 6 + k * 1.7) * 4));
          const rx = b.sunX - Math.round(rw / 2) + Math.round(Math.sin(t * 4 + k) * 2);
          ctx.globalAlpha = clamp(0.54 - k * 0.025, 0.08, 0.54);
          P.hl(rx, ry, rw, k % 2 === 0 ? b.sunCore : b.sun);
        }
        ctx.globalAlpha = 1;

        // 2e. Animated sunlit caustic ribbons scrolling smoothly from horizon down
        const scrollPhase = (dist * 0.018) % 1;
        for (let i = 0; i < 8; i++) {
          const z = ((i / 8) + scrollPhase) % 1;
          const yBand = Math.round(horizonY + 2 + z * z * (oceanH - 6));
          const wob = Math.round(Math.sin(t * 3.5 + i * 2.1) * (4 + z * 5));
          const span = Math.round(32 + z * 98);
          const xStart = clamp(90 - Math.round(span / 2) + wob, 12, 168 - span);
          ctx.globalAlpha = clamp(0.24 + z * 0.34, 0.16, 0.58);
          P.hl(xStart, yBand, span, b.ribbon);
          if (z > 0.35) {
            P.hl(xStart + 6, yBand + 1, Math.max(4, span - 12), b.ribbonHi);
          }
        }
        ctx.globalAlpha = 1;

        // Sparkling diagonal caustic glints across ocean surface
        for (let k = 0; k < 18; k++) {
          const cy = Math.round(horizonY + ((k * 31 + dist * 0.85) % Math.max(20, oceanH - 12)));
          const cx = Math.round(14 + ((k * 47 + Math.sin(t * 2.2 + k) * 12) % 150));
          const len = (k % 3 === 0) ? 5 : 2;
          ctx.globalAlpha = 0.72;
          P.hl(cx, cy, len, (k & 1) === 0 ? b.caustic : b.foam);
        }
        ctx.globalAlpha = 1;

        // Dynamic rolling turquoise wave crest line right at the horizon
        for (let x = 0; x < RW; x += 2) {
          const wy = horizonY + Math.round(Math.sin(x * 0.16 + t * 5.2) * 1.2);
          P.r(x, wy - 1, 2, 2, b.ribbonHi);
          P.r(x, wy + 1, 2, 1, b.ribbon);
        }

        // Soft dark-turquoise outer water framing
        ctx.globalAlpha = 0.28;
        P.r(0, horizonY, 5, oceanH, b.wallDeep);
        P.r(RW - 5, horizonY, 5, oceanH, b.wallDeep);
        ctx.globalAlpha = 0.14;
        P.r(5, horizonY, 3, oceanH, b.wallMid);
        P.r(RW - 8, horizonY, 3, oceanH, b.wallMid);
        ctx.globalAlpha = 1;

        // 2f. 3D Rolling Foaming Wave Crests (boostable lanes!)
        for (let i = 0; i < crests.length; i++) {
          const cr = crests[i];
          const cx = Math.round(cr.x);
          const cy = Math.round(cr.y);
          if (cy < horizonY - 8 || cy > ch + 18) continue;
          const hw = Math.round(cr.w * 0.5);
          const pulse = Math.round(Math.sin(t * 8 + cr.phase));
          // Dark trough shadow beneath crest
          ctx.globalAlpha = 0.36;
          P.ell(cx, cy + 5, hw + 2, 4, b.wallDeep);
          ctx.globalAlpha = 1;
          // Translucent raised wave body
          P.ell(cx, cy + 1, hw, 4, b.wallMid);
          P.ell(cx, cy - 1, Math.max(8, hw - 4), 3, b.ribbon);
          // Curled white foam crest lip
          P.hl(cx - hw + 2, cy - 3, cr.w - 4, b.foam);
          P.hl(cx - hw + 6, cy - 4 + (pulse > 0 ? 0 : 1), Math.max(6, cr.w - 12), '#ffffff');
          // Side curl dots
          P.p(cx - hw, cy - 1, b.foam);
          P.p(cx + hw, cy - 1, b.foam);
        }

        // Tropical Finish Buoy Arch near 100% distance
        if (finishSpawned && finishY > horizonY - 18 && finishY < ch + 20) {
          const fy = Math.round(finishY);
          for (let x = 20; x < 160; x += 6) {
            P.r(x, fy - 2, 6, 4, ((x / 6) & 1) === 0 ? '#ffffff' : '#ff4d4d');
          }
          P.r(14, fy - 14, 6, 16, '#ffffff');
          P.r(14, fy - 10, 6, 4, '#ff4d4d');
          P.r(160, fy - 14, 6, 16, '#ffffff');
          P.r(160, fy - 10, 6, 4, '#ff4d4d');
          const fw = Math.round(Math.sin(t * 9) * 1.5);
          P.r(19, fy - 14 + fw, 6, 4, '#ffe84a');
          P.r(154, fy - 14 - fw, 6, 4, '#ffe84a');
        }

        // Sideways current push telegraph from Cheeps
        if (wavePushT > 0) {
          const dir = wavePush > 0 ? 1 : -1;
          ctx.globalAlpha = 0.58;
          for (let k = 0; k < 5; k++) {
            const wy = horizonY + 30 + k * 38;
            const wx = Math.round(((t * 145 * dir + k * 45) % 180 + 180) % 180);
            P.hl(wx, wy, 14, '#a8ff48');
            P.hl(wx + 2, wy + 1, 10, '#e8ffc8');
          }
          ctx.globalAlpha = 1;
        }

        // 3. Floating Wooden Wave Ramps
        for (let i = 0; i < ramps.length; i++) {
          const rp = ramps[i];
          const rx = Math.round(rp.x);
          const ry = Math.round(rp.y);
          if (ry < horizonY - 12 || ry > ch + 20) continue;
          P.ell(rx, ry + 7, 15, 4, b.foamSh);
          P.ell(rx, ry + 6, 13, 3, b.foam);
          ctx.drawImage(rampSpr(), rx - 13, ry - 12);
        }

        // 4. Hazards (coral, shark, barrel, pop-up octopus tentacle, Cheeps slime-buoy)
        for (let i = 0; i < hazards.length; i++) {
          const hz = hazards[i];
          const hx = Math.round(hz.x);
          const hy = Math.round(hz.y);
          if (hy < horizonY - 12 || hy > ch + 24) continue;
          const foamW = (Math.floor(t * 7 + i) & 1) ? 14 : 12;
          if (hz.kind === 'coral') {
            P.ell(hx, hy + 5, foamW, 4, b.foam);
            P.ell(hx, hy + 5, Math.max(4, foamW - 3), 2, b.ribbon);
            ctx.drawImage(coralSpr(), hx - 12, hy - 14);
          } else if (hz.kind === 'barrel') {
            const bob = Math.round(Math.sin(t * 5 + hz.bob) * 1.2);
            P.ell(hx, hy + 5, 11, 3, b.foam);
            ctx.drawImage(barrelSpr(), hx - 9, hy - 11 + bob);
          } else if (hz.kind === 'slimeBuoy' || hz.kind === 'coconut') {
            const bob = Math.round(Math.sin(t * 6 + hz.bob) * 1.5);
            mgDiffuse(ctx, hx, hy, 12, 8, '#8eff4a', 0.22, { core: 0.16 });
            P.ell(hx, hy + 5, 11, 3, '#c8ff88');
            ctx.drawImage(slimeBuoySpr(), hx - 10, hy - 11 + bob);
          } else if (hz.kind === 'tentacle') {
            if (hz.phase === 'warn') {
              // 0.85s churning crimson-foam whirlpool telegraph!
              const pulse = Math.sin(t * 22);
              const rx = Math.round(11 + pulse * 2.5);
              const ry = Math.round(5 + pulse * 1);
              P.ell(hx, hy + 3, rx + 2, ry + 1, '#ff4070');
              P.ell(hx, hy + 3, rx, ry, '#7c1038');
              P.ell(hx, hy + 3, Math.max(4, rx - 4), Math.max(2, ry - 2), '#32081c');
              // Swirling white/pink bubbles
              for (let kb = 0; kb < 4; kb++) {
                const ang = t * 10 + kb * 1.57;
                const bx = hx + Math.round(Math.cos(ang) * (rx - 1));
                const by = hy + 3 + Math.round(Math.sin(ang) * (ry - 1));
                P.r(bx, by, 2, 2, kb & 1 ? '#ffffff' : '#ff99bb');
              }
            } else {
              const rise = Math.min(1, hz.emergeT / 0.16);
              const dyRise = Math.round((1 - rise) * 20);
              P.ell(hx, hy + 5, 14, 4, '#ff78a8');
              P.ell(hx, hy + 5, 11, 3, '#ffffff');
              ctx.save();
              ctx.beginPath();
              ctx.rect(hx - 14, hy - 26, 28, 32);
              ctx.clip();
              ctx.drawImage(tentacleSpr(), hx - 12, hy - 22 + dyRise);
              ctx.restore();
            }
          } else if (hz.kind === 'shark') {
            const opp = hz.dir > 0 ? -1 : 1;
            P.hl(hx + opp * 14, hy + 4, 10, b.foam);
            P.p(hx + opp * 22, hy + 2, b.ribbonHi);
            P.p(hx + opp * 20, hy + 6, b.ribbonHi);
            if (hz.dir < 0) {
              ctx.save();
              ctx.translate(hx, hy - 10);
              ctx.scale(-1, 1);
              ctx.drawImage(sharkSpr(), -11, 0);
              ctx.restore();
            } else {
              ctx.drawImage(sharkSpr(), hx - 11, hy - 10);
            }
          }
        }

        // 5. Golden Bananas, Airborne Star Hoops & Glowing Aqua Turbo Rings
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const ix = Math.round(it.x);
          const iy = Math.round(it.y - it.z + Math.sin(t * 4.5 + it.bob) * 2);
          if (it.y < horizonY - 10 || it.y > ch + 20) continue;
          if (it.z > 0) {
            ctx.globalAlpha = 0.25;
            P.ell(ix, Math.round(it.y + 4), 7, 2, '#062038');
            ctx.globalAlpha = 1;
          }
          if (it.kind === 'turboRing') {
            const glowA = 0.26 + Math.sin(t * 8 + it.bob) * 0.08;
            mgDiffuse(ctx, ix, iy, 19, 19, '#38f2ff', glowA, { core: 0.20 });
            ctx.drawImage(turboRingSpr(), ix - 12, iy - 12);
            // Orbiting shimmer dot
            const ang = t * 5 + it.bob;
            P.r(ix + Math.round(Math.cos(ang) * 10), iy + Math.round(Math.sin(ang) * 10), 2, 2, '#ff98f0');
          } else if (it.kind === 'hoop') {
            mgDiffuse(ctx, ix, iy, 16, 18, '#ffe866', 0.24, { core: 0.16 });
            ctx.drawImage(hoopSpr(), ix - 10, iy - 11);
          } else {
            const spr = it.kind === 'gold' ? ARTG.gold() : ART.food('banana');
            if (it.kind === 'gold') {
              mgDiffuse(ctx, ix, iy, 11, 11, '#ffe866', 0.22, { core: 0.16 });
            }
            ctx.drawImage(spr, ix - Math.round(spr.width / 2), iy - Math.round(spr.height / 2));
          }
        }

        // 5b. Leaping Companion Dolphins (ВОЛНА ×3+)
        for (let i = 0; i < dolphins.length; i++) {
          const dl = dolphins[i];
          const u = clamp(dl.t / dl.dur, 0, 1);
          const arcZ = Math.sin(u * Math.PI) * 26;
          const dx = Math.round(dl.x + (u - 0.5) * 22 * dl.side);
          const dy = Math.round(dl.y - arcZ);
          ctx.globalAlpha = 0.26;
          P.ell(dx, Math.round(dl.y + 4), 8, 2, b.underShadow);
          ctx.globalAlpha = 1;
          if (dl.side < 0) {
            ctx.save();
            ctx.translate(dx, dy - 7);
            ctx.scale(-1, 1);
            ctx.drawImage(dolphinSpr(), -11, 0);
            ctx.restore();
          } else {
            ctx.drawImage(dolphinSpr(), dx - 11, dy - 7);
          }
        }

        // 6. Trailing V-Shaped Carve Wake Ribbons
        for (let i = 0; i < wakes.length; i++) {
          const wk = wakes[i];
          const a = clamp(wk.life / wk.maxLife, 0, 1);
          ctx.globalAlpha = a * 0.68;
          const col = hydroT > 0 ? (i & 1 ? '#5efaff' : '#ff88f0') : b.neon ? '#58faff' : boostT > 0 ? '#ffe866' : b.foam;
          P.r(Math.round(wk.x - wk.w), Math.round(wk.y), 2, 2, col);
          P.r(Math.round(wk.x + wk.w - 2), Math.round(wk.y), 2, 2, col);
        }
        ctx.globalAlpha = 1;

        // 7. Grounded Contact Shadow on Water Surface
        const shRx = Math.max(5, Math.round(13 - airZ * 0.16));
        ctx.globalAlpha = clamp(0.32 - airZ * 0.005, 0.08, 0.32);
        P.ell(Math.round(px), Math.round(py + 4), shRx, 3, '#052036');
        ctx.globalAlpha = 1;

        // 8. Abibyan + 3D Banana Surfboard (articulated surfer + 3-stage tricks!)
        const boardY = Math.round(py - airZ);
        const blink = inv > 0 && hydroT <= 0 && (Math.floor(t * 18) & 1);
        if (!blink) {
          const leanDir = airZ > 10 ? 0 : vx < -18 ? -1 : vx > 18 ? 1 : 0;
          const brd = boardSpr(leanDir);
          if (hydroT > 0) {
            mgDiffuse(ctx, Math.round(px), boardY - 2, 24, 18, '#38f2ff', 0.42, { core: 0.30 });
            const auraR = 14 + Math.round(Math.sin(t * 18) * 1.5);
            ctx.globalAlpha = 0.55;
            P.ell(Math.round(px), boardY + 4, auraR, 5, '#5efaff');
            ctx.globalAlpha = 1;
          } else if (boostT > 0 && airZ < 4) {
            mgDiffuse(ctx, Math.round(px), boardY + 4, 18, 9, b.neon ? '#5efaff' : '#ffe866', 0.32, { core: 0.25 });
          }
          ctx.drawImage(flashT > 0 ? spFlash(brd) : brd, Math.round(px) - 17, boardY - 5);

          const p = mp(0.5, { legs: 'spread', pose: 'idle', tailMood: 'happy' });
          let isGrab = false;
          let flipMirror = false;
          if (moodT > 0 && mood === 'hurt') {
            p.pose = 'cover';
            p.eyes = { mode: 'dizzy' };
            p.mouth = 'wavy';
            p.ear = -1;
          } else if (airZ > 8 && trickStage === 3) {
            // Stage 3: Super-Salto tucked spin aura!
            p.legs = 'tuck';
            p.armL = [-14, -78];
            p.armR = [14, -78];
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
            p.ear = 2;
            p.bob = 0;
            flipMirror = (Math.floor(t * 18) & 1) === 1;
            mgDiffuse(ctx, Math.round(px), boardY - 12, 22, 20, '#ff88f0', 0.36, { core: 0.22 });
          } else if (airZ > 8 && trickStage === 2) {
            // Stage 2: 360 Flip! (integer mirror flip alternating frames, pure pixel art)
            p.legs = 'tuck';
            p.armL = [-28, -46];
            p.armR = [28, -46];
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
            p.ear = 2;
            p.bob = 0;
            flipMirror = (Math.floor(t * 16) & 1) === 1;
          } else if (airZ > 8) {
            // Stage 1: Indy-Grab Surf Trick!
            isGrab = true;
            p.legs = Math.abs(airVz) < 62 ? 'kick' : 'tuck';
            p.armL = [-11, -14, 1];
            p.armR = [25, -86];
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
            p.ear = 1;
            p.bob = 0;
          } else if (landT > 0) {
            p.legs = 'tuck';
            p.armL = [-26, -48];
            p.armR = [26, -48];
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
            p.bob = 1;
          } else if (vx < -18) {
            p.legs = 'spread';
            p.hx = -2;
            p.ear = -2;
            p.armL = [-26, -28, 1];
            p.armR = [24, -74];
            p.eyes = { mode: 'open', look: [-1, -1] };
            p.mouth = 'laugh';
            p.bob = Math.sin(t * 9) * 1.0;
          } else if (vx > 18) {
            p.legs = 'spread';
            p.hx = 2;
            p.ear = 2;
            p.armR = [26, -28, 1];
            p.armL = [-24, -74];
            p.eyes = { mode: 'open', look: [1, -1] };
            p.mouth = 'laugh';
            p.bob = Math.sin(t * 9) * 1.0;
          } else {
            p.legs = 'spread';
            p.armL = [-24, -56];
            p.armR = [24, -56];
            p.eyes = { mode: 'open', look: [0, -1] };
            p.mouth = flowMult >= 3 ? 'laugh' : 'smile';
            p.bob = Math.sin(t * 7) * 1.2;
          }

          if (api.over_) {
            p.pose = 'idle';
            p.eyes = { mode: 'dizzy' };
            p.mouth = 'wavy';
          }

          let sprM;
          if (flipMirror) {
            ctx.save();
            ctx.translate(Math.round(px), 0);
            ctx.scale(-1, 1);
            sprM = drawM(ctx, p, 0, boardY + 2, abSq);
            ctx.restore();
          } else {
            sprM = drawM(ctx, p, Math.round(px), boardY + 2, abSq);
          }

          if (isGrab && sprM && sprM.handL) {
            const gx = Math.round(px + sprM.handL.x);
            const gy = Math.round(boardY + 2 + sprM.handL.y);
            P.r(gx - 2, gy - 1, 4, 3, '#b8a89c');
            P.p(gx - 1, gy + 1, '#3b2433');
            P.p(gx + 1, gy + 1, '#3b2433');
          }

          if (airZ <= 10 && vx < -18 && sprM && sprM.handL) {
            const sx = Math.round(px + sprM.handL.x);
            const sy0 = Math.round(boardY + 2 + sprM.handL.y);
            P.r(sx - 2, sy0, 2, 2, '#ffffff');
            P.p(sx - 4, sy0 - 2, b.ribbonHi);
            P.p(sx - 1, sy0 - 3, b.neon ? '#5efaff' : '#ffffff');
          } else if (airZ <= 10 && vx > 18 && sprM && sprM.handR) {
            const sx = Math.round(px + sprM.handR.x);
            const sy0 = Math.round(boardY + 2 + sprM.handR.y);
            P.r(sx, sy0, 2, 2, '#ffffff');
            P.p(sx + 3, sy0 - 2, b.ribbonHi);
            P.p(sx + 1, sy0 - 3, b.neon ? '#5efaff' : '#ffffff');
          }
        }

        // 9. Cheeps cameo on bright lime inner tube along the side
        if (cheepsCameo) {
          const u = cheepsCameo.t / cheepsCameo.dur;
          const bob = Math.round(Math.sin(t * 7) * 2);
          const slide = u < 0.2 ? (u / 0.2) : u > 0.8 ? ((1 - u) / 0.2) : 1;
          const cx = Math.round(cheepsCameo.side > 0 ? 186 - slide * 28 : -6 + slide * 28);
          P.ell(cx, cheepsCameo.y + 8 + bob, 11, 3, '#c8ff88');
          ctx.drawImage(cheepsRaftSpr(), cx - 13, cheepsCameo.y - 14 + bob);
        }

        // 10. Spray particles
        for (let i = 0; i < sprays.length; i++) {
          const sp = sprays[i];
          ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0.15, 1);
          P.r(Math.round(sp.x), Math.round(sp.y), sp.sz, sp.sz, sp.c);
        }
        ctx.globalAlpha = 1;

        // 11. Sleek Translucent Bottom Control Bar (!M.quiet)
        if (!M.quiet && barH > 0) {
          ctx.globalAlpha = 0.62;
          P.r(4, barY, RW - 8, barH, '#04192e');
          ctx.globalAlpha = 1;
          // Crisp cyan border rim
          P.hl(5, barY, RW - 10, '#2ab4d8');
          P.hl(5, barY + barH - 1, RW - 10, '#0f4c6c');
          P.vl(4, barY + 1, barH - 2, '#146e8e');
          P.vl(RW - 5, barY + 1, barH - 2, '#146e8e');

          // Turbo Wave Gauge (left side)
          const turboReady = turbo >= 100 || hydroT > 0;
          const labelTxt = hydroT > 0 ? 'ГИДРО-ТУРБО!' : turboReady ? 'ТУРБО!' : 'ТУРБО ' + Math.round(turbo) + '%';
          drawMiniText(P, labelTxt, gaugeX + gaugeW * 0.5, barY + 5, turboReady ? '#ffe866' : '#8ef8ff', '#04101c');
          P.r(gaugeX, gaugeY, gaugeW, gaugeH, '#031222');
          P.hl(gaugeX, gaugeY, gaugeW, '#1e6e88');
          P.hl(gaugeX, gaugeY + gaugeH - 1, gaugeW, '#0d3e54');
          const fillPct = hydroT > 0 ? clamp(hydroT / 1.6, 0, 1) : clamp(turbo / 100, 0, 1);
          const fillW = Math.round((gaugeW - 4) * fillPct);
          if (fillW > 0) {
            const flash = turboReady && ((Math.floor(t * 10) & 1) === 0);
            const gCol = flash ? '#ffe866' : '#14d8f8';
            const gHi = flash ? '#ffffff' : '#a8ffff';
            P.r(gaugeX + 2, gaugeY + 2, fillW, gaugeH - 4, gCol);
            P.hl(gaugeX + 2, gaugeY + 2, fillW, gHi);
            // Animated wave shimmer stripe inside gauge
            const shimX = gaugeX + 2 + (Math.floor(t * 36) % Math.max(4, fillW));
            P.r(shimX, gaugeY + 3, Math.min(3, gaugeX + 2 + fillW - shimX), 2, '#ffffff');
          }

          // Large Right-Side Jump/Trick Rune Button (>= 44x44 screen px!)
          const inAir = airZ > 6;
          const btnActive = inAir && trickStage < 3;
          const btnBg = btnActive ? '#205882' : '#0f3f64';
          const btnTop = btnActive ? '#ffe866' : '#4ee8ff';
          P.r(btnX, btnY, btnW, btnH, btnBg);
          P.hl(btnX + 1, btnY, btnW - 2, btnTop);
          P.hl(btnX + 1, btnY + btnH - 1, btnW - 2, '#08263e');
          P.vl(btnX, btnY + 1, btnH - 2, btnTop);
          P.vl(btnX + btnW - 1, btnY + 1, btnH - 2, btnTop);
          const bLabel = inAir ? (trickStage >= 3 ? 'СУПЕР ▲' : 'ТРЮК ▲') : 'ПРЫЖОК ▲';
          drawMiniText(P, bLabel, btnX + btnW * 0.5, btnY + Math.round((btnH - 5) / 2), btnActive ? '#ffe866' : '#ffffff', '#041220');
        }
      },
      down(x, y) {
        hideTip();
        // Direct hit-test on sleek bottom control bar buttons
        if (!M.quiet && barH > 0 && typeof y === 'number' && y >= barY - 4) {
          if (x >= btnX - 4) {
            triggerJumpOrTrick();
            return;
          }
          if (x >= gaugeX - 4 && x <= gaugeX + gaugeW + 4 && (turbo >= 100 || hydroT > 0)) {
            triggerTurbo();
            return;
          }
        }
        dragging = true;
        dragMoved = false;
        lastDragX = x;
      },
      move(x) {
        if (!dragging) return;
        const dx = x - lastDragX;
        if (Math.abs(dx) > 3) dragMoved = true;
        lastDragX = x;
        targetX = clamp(targetX + dx * 1.15, MIN_X, MAX_X);
      },
      up() {
        if (dragging && !dragMoved) {
          triggerJumpOrTrick();
        }
        dragging = false;
        dragMoved = false;
      },
      key(k, d) {
        if (k === 'ArrowLeft' || k === 'KeyA') keys.l = d;
        if (k === 'ArrowRight' || k === 'KeyD') keys.r = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          triggerJumpOrTrick();
        }
        if (d && (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyE')) {
          triggerTurbo();
        }
      },
      st: () => ({
        x: px,
        y: py,
        vx,
        airZ,
        airVz,
        dist,
        levelDist: goalDist,
        flowMult,
        flowChain,
        trickStage,
        turbo,
        hydroT,
        inv,
      }),
    };

    return g;
  }

  return Surf;
});
