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
    return once('surfSky_v3_' + ch + '_' + horizonY + '_' + biome, () => tile(RW, horizonY + 2, (P) => {
      mgSkyBand(P, 0, horizonY + 2, b.sky);
      const sy = clamp(Math.round(horizonY * 0.62), 34, horizonY - 14);
      if (b.starMode) {
        for (let k = 0; k < 38; k++) {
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
    return once('surfCld_v3_' + biome + '_' + layer, () => tile(RW, h, (P, x) => {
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
    return once('surfIsl_v3_' + biome, () => tile(RW, h, (P) => {
      // Distant volcanic ridge
      for (let x = 0; x < RW; x++) {
        const d1 = Math.max(0, 1 - Math.abs(x - 36) / 36);
        const d2 = Math.max(0, 1 - Math.abs(x - 140) / 42);
        const ph = Math.round(Math.max(d1 * d1 * 22, d2 * d2 * 26));
        if (ph > 0) {
          P.vl(x, h - ph, ph, b.islFar);
          P.p(x, h - ph, b.islFarHi);
        }
      }
      // Closer sandy tropical island mound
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
    // Left fronds
    P.hl(cx - 6, cy - 1, 6, b.palmLfHi);
    P.hl(cx - 7, cy, 7, b.palmLf);
    P.p(cx - 8, cy + 2, b.palmLf);
    P.hl(cx - 4, cy - 2, 4, b.palmLfHi);
    // Right fronds
    P.hl(cx, cy - 1, 6, b.palmLfHi);
    P.hl(cx + 1, cy, 6, b.palmLf);
    P.p(cx + 7, cy + 2, b.palmLf);
    P.hl(cx, cy - 2, 4, b.palmLfHi);
    // Tiny coconuts
    P.p(cx - 1, cy + 1, b.palmTr);
    P.p(cx + 1, cy + 1, b.palmTr);
  }

  // Pre-baked vertical ocean base gradient tile
  function oceanBaseTile(ch, horizonY, biome) {
    const b = BIOMES[biome];
    const h = Math.max(40, ch - horizonY);
    return once('surfSea_v4_' + h + '_' + biome, () => tile(RW, h, (P) => {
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

  // 3D SPX(34, 18) Tropical Surfboard with 3 hand-crafted lean frames (ZERO .rotate!)
  // dir: -1 = carving LEFT, 0 = centered, +1 = carving RIGHT
  function boardSpr(dir) {
    const dKey = dir < 0 ? 'L' : dir > 0 ? 'R' : 'C';
    return once('surfBrd_v3_' + dKey, () => SPX(34, 18, (a) => {
      const deck = a.mat('sbD', '#ffd43b', 1, { spec: 0.5, rim: 0.4 });
      const rail = a.mat('sbR', '#f08a24', 1, { spec: 0.25 });
      const fin = a.mat('sbF', '#e8483c', 1);
      if (dir < 0) {
        // Leaning left toward viewer: nose aims slightly up-left, tail down-right
        a.poly([[21, 12], [25, 13], [24, 17], [20, 16]], IT, fin);
        a.poly([[6, 5], [14, 3], [22, 5], [27, 9], [28, 13], [22, 14], [14, 12], [8, 9]], IT, rail);
        a.poly([[7, 4], [14, 2], [22, 4], [26, 8], [26, 11], [21, 12], [13, 10], [8, 7]], IT, deck);
      } else if (dir > 0) {
        // Leaning right: nose aims slightly up-right, tail down-left
        a.poly([[13, 12], [9, 13], [10, 17], [14, 16]], IT, fin);
        a.poly([[28, 5], [20, 3], [12, 5], [7, 9], [6, 13], [12, 14], [20, 12], [26, 9]], IT, rail);
        a.poly([[27, 4], [20, 2], [12, 4], [8, 8], [8, 11], [13, 12], [21, 10], [26, 7]], IT, deck);
      } else {
        // Centered top-3/4 sculpted tropical surfboard pointing forward/down-stream
        a.poly([[15, 13], [19, 13], [18, 17], [16, 17]], IT, fin);
        a.poly([[5, 7], [11, 4], [17, 3], [23, 4], [29, 7], [26, 12], [17, 14], [8, 12]], IT, rail);
        a.poly([[6, 6], [11, 3], [17, 2], [23, 3], [28, 6], [25, 10], [17, 12], [9, 10]], IT, deck);
      }
    }, (d) => {
      if (dir < 0) {
        // Coral racing stripe + wooden stringer + specular nose glint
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
        // Center stringer line
        for (let y = 3; y <= 10; y++) d.px(17, y, '#6e3f22');
        // Twin coral racing stripes
        for (let y = 4; y <= 9; y++) {
          d.px(12, y, '#ff543c'); d.px(13, y, '#ff7252');
          d.px(21, y, '#ff543c'); d.px(22, y, '#ff7252');
        }
        // Sunlit white rim & nose gleam
        d.hline(14, 20, 3, '#fff9ce');
        d.px(16, 4, '#ffffff');
        d.px(18, 4, '#ffffff');
      }
    }));
  }

  // 3D SPX(26, 20) Floating Wooden Wave Ramp with sunlit yellow chevrons
  function rampSpr() {
    return once('surfRamp_v3', () => SPX(26, 20, (a) => {
      const wood = a.mat('rmW', '#b8763e', 1, { spec: 0.3, rim: 0.35 });
      const side = a.mat('rmS', '#7c4824', 1);
      const floatT = a.mat('rmF', '#e6e8ec', 1, { rim: 0.3 });
      // White floatation pontoons
      a.box(2, 13, 24, 18, IT, floatT);
      // Angled timber deck
      a.poly([[3, 14], [6, 3], [20, 3], [23, 14]], IT, wood);
      a.poly([[2, 14], [24, 14], [24, 17], [2, 17]], IT, side);
    }, (d) => {
      // Plank seams
      d.hline(5, 20, 7, '#6e3e1e');
      d.hline(4, 21, 11, '#6e3e1e');
      // Bright yellow launch chevrons
      d.px(13, 5, '#ffe84a'); d.px(12, 6, '#ffe84a'); d.px(14, 6, '#ffe84a'); d.px(11, 7, '#ffd228'); d.px(15, 7, '#ffd228');
      d.px(13, 9, '#fff6a8'); d.px(12, 10, '#ffe84a'); d.px(14, 10, '#ffe84a'); d.px(11, 11, '#ffd228'); d.px(15, 11, '#ffd228');
    }));
  }

  // 3D SPX(24, 20) Jagged Red-Coral Reef Hazard
  function coralSpr() {
    return once('surfCoral_v3', () => SPX(24, 20, (a) => {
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
    return once('surfShark_v3', () => SPX(22, 16, (a) => {
      const fin = a.mat('skF', '#3d566c', 1, { spec: 0.45, rim: 0.45 });
      const dark = a.mat('skD', '#223446', 1);
      a.poly([[4, 14], [8, 6], [14, 2], [13, 8], [18, 13], [16, 15], [4, 15]], IT, fin);
      a.poly([[13, 3], [14, 9], [17, 13], [13, 13]], IT, dark);
    }, (d) => {
      d.px(12, 3, '#b8d8ee');
      d.px(10, 5, '#9ec4e0');
      d.px(8, 8, '#8ab2d2');
      // Subtle foam line at base
      d.hline(5, 16, 14, '#e8fcff');
    }));
  }

  // 3D SPX(18, 18) Bobbing Pirate Driftwood Barrel
  function barrelSpr() {
    return once('surfBrl_v3', () => SPX(18, 18, (a) => {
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

  // 3D SPX(20, 22) Golden Airborne Star Hoop (hollow center!)
  function hoopSpr() {
    return once('surfHoop_v3', () => {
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

  // 3D SPX(18, 18) Cheeps Coconut Buoy
  function coconutSpr() {
    return once('surfCoco_v3', () => SPX(18, 18, (a) => {
      const tube = a.mat('ccT', '#7de02e', 1, { spec: 0.35, rim: 0.35 });
      const husk = a.mat('ccH', '#6a4020', 1, { spec: 0.25 });
      a.ell(9, 12.2, 6.8, 3.6, IT, tube);
      a.ell(9, 8.0, 4.8, 4.6, IT, husk);
    }, (d) => {
      // Three coconut dimples
      d.px(7, 7, '#2d180a'); d.px(10, 7, '#2d180a'); d.px(9, 9, '#2d180a');
      // Stripe highlight on lime float
      d.hline(5, 13, 11, '#d8ff72');
      d.px(8, 4, '#b88454');
    }));
  }

  // 3D SPX(26, 26) Cheeps on an inflatable pink-white inner tube cameo
  function cheepsRaftSpr() {
    return once('surfCheeps_v3', () => SPX(26, 26, (a) => {
      const ring = a.mat('chR', '#ff6496', 1, { spec: 0.45, rim: 0.4 });
      const stripe = a.mat('chS', '#fff4f8', 1);
      const body = a.mat('chB', '#ffbe42', 1, { spec: 0.3, rim: 0.35 });
      const beak = a.mat('chK', '#ff6828', 1);
      // Inner tube
      a.ell(13, 17, 10.6, 5.4, IT, ring);
      a.ell(7, 17, 2.5, 4.0, null, stripe);
      a.ell(19, 17, 2.5, 4.0, null, stripe);
      // Plump chick body peeking out
      a.ell(13, 11.5, 5.8, 5.6, IT, body);
      // Tiny crest tuft
      a.poly([[12, 6], [13, 3], [15, 6]], IT, body);
      // Beak
      a.poly([[17, 11], [21, 12], [17, 13]], IT, beak);
    }, (d) => {
      d.px(15, 10, '#161218'); d.px(15, 9, '#ffffff');
      d.px(12, 12, '#ff88a0');
      d.hline(8, 17, 14, '#ffd4e6');
    }));
  }

  function Surf() {
    let tall, horizonY, chNow;
    let level, dist, goalDist, speed, baseSpeed;
    let px, py, targetX, vx, dragging, dragMoved, lastDragX;
    let airZ, airVz, jumpCd, landT, trickDone, boostT;
    let inv, flashT, mood, moodT;
    let flowChain, flowTimer, flowMult;
    let abSq, tipT, tipDone;
    let items, hazards, ramps, sprays, wakes;
    let spawnDist, rowCount;
    let wavePush, wavePushT, cheepsCameo;
    let finishSpawned, finishY;
    let keys = { l: false, r: false };

    const GRAV = 420;
    const MIN_X = 24;
    const MAX_X = 156;
    const JUMP_VEL = 166;
    const RAMP_VEL = 190;

    function recalcLayout(ch) {
      chNow = ch;
      tall = !M.quiet && ch > RH;
      horizonY = tall ? 104 : 86;
      py = tall ? ch - 104 : 238;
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
      flowTimer = 3.2;
      const nm = clamp(1 + Math.floor(flowChain / 4), 1, 5);
      if (nm > flowMult) {
        flowMult = nm;
        api.popnum(Math.round(px), Math.round(py - airZ - 26), 'ВОЛНА ×' + flowMult + '!', '#ffe866', 0.85);
        snd('combo', flowMult);
      }
    }

    function spawnSpray(x, y, vx0, vy0, col, count, sz) {
      for (let i = 0; i < count; i++) {
        if (sprays.length > 96) sprays.shift();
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

    function triggerJump(vel, fromRamp) {
      if (airZ > 2) return false;
      if (!fromRamp && jumpCd > 0) return false;
      airVz = vel;
      airZ = Math.max(airZ, 1);
      if (!fromRamp) jumpCd = 0.8;
      trickDone = false;
      gSquish(abSq, 0.82, 1.22);
      snd(fromRamp ? 'jump' : 'whoosh');
      spawnSpray(px, py + 4, -vx * 0.2, -32, '#ffffff', fromRamp ? 10 : 7);
      api.dust(Math.round(px), Math.round(py + 4), '#e8fcff', 4);
      if (fromRamp) {
        addFlow(2);
        api.popnum(Math.round(px), Math.round(py - 26), 'ТРАМПЛИН!', '#ffe866', 0.72);
      }
      return true;
    }

    function pickSafeLane(blocked) {
      const lanes = [38, 64, 90, 116, 142];
      const free = lanes.filter((lx) => !blocked.some((bx) => Math.abs(bx - lx) < 24));
      if (free.length === 0) return 90;
      return free[Math.floor(Math.random() * free.length)];
    }

    function spawnRow(yStart) {
      rowCount++;
      const roll = Math.random();
      const b = BIOMES[(level - 1) % 4];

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

      // 2. Floating wooden wave ramp + elevated golden airborne hoop!
      if (roll < 0.34 || rowCount % 4 === 0) {
        const rx = clamp(42 + Math.random() * 96, 40, 140);
        ramps.push({ x: rx, y: yStart - 6, hit: false });
        // Airborne golden star hoop perched along the jump arc downstream
        items.push({ kind: 'hoop', x: rx, y: yStart - 48, z: 24, got: false, bob: rnd(0, 6.28) });
        items.push({ kind: 'gold', x: rx, y: yStart - 66, z: 28, got: false, bob: rnd(0, 6.28) });
      }

      // 3. Fair hazards (always leaving wide safe corridor!)
      const blocked = [];
      const hazChance = clamp(0.62 + level * 0.04, 0.62, 0.90);
      if (Math.random() < hazChance && rowCount > 1) {
        const hCount = (level >= 3 && Math.random() < 0.35) ? 2 : 1;
        for (let k = 0; k < hCount; k++) {
          const hx = pickSafeLane(blocked);
          blocked.push(hx);
          const hr = Math.random();
          if (level >= 2 && hr < 0.34) {
            // Cruising shark fin slicing sideways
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
          } else if (hr < 0.68) {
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
      void b;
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
      trickDone = false;
      boostT = 0;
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
      sprays = [];
      wakes = [];
      spawnDist = 0;
      rowCount = 0;
      wavePush = 0;
      wavePushT = 0;
      cheepsCameo = null;
      finishSpawned = false;
      finishY = -100;
      keys = { l: false, r: false };

      // Seed visible initial ocean ahead so frame 1 looks alive and inviting!
      spawnRow(horizonY + 26);
      spawnRow(horizonY + 78);
      api.prog(0);
    }

    function stepPhysics(dt) {
      const b = BIOMES[(level - 1) % 4];
      gSpring(abSq, 1, 1, 0, dt);

      if (inv > 0) inv = Math.max(0, inv - dt);
      if (flashT > 0) flashT = Math.max(0, flashT - dt);
      if (moodT > 0) moodT = Math.max(0, moodT - dt);
      if (jumpCd > 0) jumpCd = Math.max(0, jumpCd - dt);
      if (landT > 0) landT = Math.max(0, landT - dt);
      if (boostT > 0) boostT = Math.max(0, boostT - dt);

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
      if (keys.l) targetX = clamp(targetX - 160 * dt, MIN_X, MAX_X);
      if (keys.r) targetX = clamp(targetX + 160 * dt, MIN_X, MAX_X);

      // Smooth responsive carving physics
      const err = targetX - px;
      const desiredVx = clamp(err * 11, -185, 185) + wavePush;
      vx += (desiredVx - vx) * Math.min(1, dt * 13);
      px = clamp(px + vx * dt, MIN_X, MAX_X);

      // Forward ocean scroll speed scaled by Flow combo and splashdown boost
      const targetSpd = baseSpeed + (flowMult - 1) * 7 + (boostT > 0 ? 32 : 0);
      speed += (targetSpd - speed) * Math.min(1, dt * 5);
      const dyScroll = speed * dt;
      dist += dyScroll;

      // Airborne parabolic Big Air Jump & automatic Indy-Grab trick at apex
      if (airZ > 0 || airVz > 0) {
        const prevVz = airVz;
        airZ += airVz * dt;
        airVz -= GRAV * dt;

        // Joyous Indy-Grab apex trigger
        if (!trickDone && prevVz > 0 && airVz <= 22 && airZ > 12) {
          trickDone = true;
          boostT = 0.9;
          addFlow(2);
          api.bonus(1, Math.round(px), Math.round(py - airZ - 26));
          api.popnum(Math.round(px), Math.round(py - airZ - 18), '+ТРИК!', '#ffe866', 0.8);
          api.stars(Math.round(px), Math.round(py - airZ - 10), '#ffe866', 6);
          snd('star');
        }

        // Clean splashdown!
        if (airZ <= 0) {
          airZ = 0;
          airVz = 0;
          landT = 0.22;
          gSquish(abSq, 1.20, 0.80);
          snd('splash');
          spawnSpray(px - 10, py + 4, -36, -24, b.foam, 6, 2);
          spawnSpray(px + 10, py + 4, 36, -24, b.foam, 6, 2);
          if (boostT > 0) {
            api.ring(Math.round(px), Math.round(py + 4), 4, 18, b.ribbonHi, 0.28, 0.45);
          }
        }
      } else {
        // Carving wake ribbons & rail spray
        if (Math.random() < 0.72) {
          wakes.push({ x: px, y: py + 5, w: Math.abs(vx) > 25 ? 7 : 5, life: 0.48, maxLife: 0.48 });
        }
        if (Math.abs(vx) > 28) {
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

      // Move & collect items (golden bananas, airborne hoops)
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
        const radX = it.kind === 'hoop' ? 18 : 14;
        const radY = it.kind === 'hoop' ? 18 : 14;
        if (dx < radX && dy < radY && hitZ) {
          it.got = true;
          const showY = Math.round(py - airZ - 14);
          if (it.kind === 'hoop') {
            addFlow(3);
            api.bonus(2, Math.round(it.x), showY);
            api.popnum(Math.round(it.x), showY - 8, 'КОЛЬЦО!', '#ffe866', 0.8);
            api.stars(Math.round(it.x), showY, '#ffe866', 8);
            snd('happy');
          } else if (it.kind === 'gold') {
            addFlow(2);
            api.bonus(1, Math.round(it.x), showY);
            api.stars(Math.round(it.x), showY, '#ffe866', 5);
            snd('coin');
          } else {
            addFlow(1);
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

      // Move & collide hazards (coral, shark fins, barrels, Cheeps coconut buoys)
      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        hz.y += dyScroll;
        if (hz.vx !== 0) {
          hz.x += hz.vx * dt;
          if (hz.x < 22) { hz.x = 22; hz.vx = Math.abs(hz.vx); hz.dir = 1; }
          if (hz.x > 158) { hz.x = 158; hz.vx = -Math.abs(hz.vx); hz.dir = -1; }
        }
        if (!hz.hit && Math.abs(hz.x - px) < 13 && Math.abs(hz.y - py) < 10) {
          if (airZ >= 8) {
            // Cleanly jumped over!
            hz.hit = true;
            api.popnum(Math.round(px), Math.round(py - airZ - 14), 'ПЕРЕЛЁТ!', '#a8f8ff', 0.65);
            addFlow(1);
          } else if (inv <= 0) {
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
        cheepsCameo = { x: cx, y: cy, side, t: 0, dur: 2.2 };

        // Either toss a bobbing coconut buoy ahead OR telegraph a gentle sideways current push
        if (Math.random() < 0.55) {
          const tx = clamp(px + (Math.random() < 0.5 ? -20 : 20), 34, 146);
          hazards.push({ kind: 'coconut', x: tx, y: horizonY + 6, vx: 0, dir: 1, hit: false, bob: rnd(0, 6.28) });
          api.stars(Math.round(tx), horizonY + 12, '#a8ff48', 4);
        } else {
          wavePush = side > 0 ? -42 : 42;
          wavePushT = 1.4;
          api.popnum(90, horizonY + 34, 'ВОЛНА!', '#9ef8ff', 0.8);
        }
        void ev;
        return { pawTarget: { x: cx, y: cy } };
      },
      init(L) {
        setup(L);
        tipDone = false;
        if (L === 1) {
          tipT = 3.8;
          tip('Тяни влево/вправо, тап или трамплин — прыжок и трюк!');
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
        items = [
          { kind: 'banana', x: 112, y: horizonY + 38, z: 0, got: false, bob: 0 },
          { kind: 'gold', x: 126, y: horizonY + 62, z: 0, got: false, bob: 0.8 },
          { kind: 'banana', x: 114, y: horizonY + 86, z: 0, got: false, bob: 1.6 },
          { kind: 'banana', x: 94, y: horizonY + 108, z: 0, got: false, bob: 2.4 },
          { kind: 'hoop', x: 52, y: horizonY + 58, z: 24, got: false, bob: 0.5 },
        ];
        ramps = [
          { x: 52, y: horizonY + 98, hit: false },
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
        hideTip();
        triggerJump(JUMP_VEL, false);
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

        // 2. Rich Full-Height Scrolling Ocean
        ctx.drawImage(oceanBaseTile(ch, horizonY, biome), 0, horizonY);

        // Shimmering sun/moon reflection column on the water
        const oceanH = ch - horizonY;
        const refRows = Math.min(18, Math.floor(oceanH / 8));
        for (let k = 0; k < refRows; k++) {
          const ry = horizonY + 4 + k * 6;
          const rw = Math.max(4, Math.round(24 - k * 0.9 + Math.sin(t * 6 + k * 1.7) * 4));
          const rx = b.sunX - Math.round(rw / 2) + Math.round(Math.sin(t * 4 + k) * 2);
          ctx.globalAlpha = clamp(0.54 - k * 0.025, 0.08, 0.54);
          P.hl(rx, ry, rw, k % 2 === 0 ? b.sunCore : b.sun);
        }
        ctx.globalAlpha = 1;

        // Animated perspective wave-crest ribbons scrolling smoothly from horizon down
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
        for (let k = 0; k < 14; k++) {
          const cy = Math.round(horizonY + ((k * 37 + dist * 0.85) % Math.max(20, oceanH - 12)));
          const cx = Math.round(18 + ((k * 53 + Math.sin(t * 2 + k) * 10) % 144));
          const len = (k % 3 === 0) ? 4 : 2;
          P.hl(cx, cy, len, (k & 1) === 0 ? b.caustic : b.foam);
        }

        // Dynamic rolling turquoise wave crest line right at the horizon
        for (let x = 0; x < RW; x += 2) {
          const wy = horizonY + Math.round(Math.sin(x * 0.16 + t * 5.2) * 1.2);
          P.r(x, wy - 1, 2, 2, b.ribbonHi);
          P.r(x, wy + 1, 2, 1, b.ribbon);
        }

        // Soft dark-turquoise outer water framing (left & right edges, no jagged stair-steps)
        ctx.globalAlpha = 0.28;
        P.r(0, horizonY, 5, oceanH, b.wallDeep);
        P.r(RW - 5, horizonY, 5, oceanH, b.wallDeep);
        ctx.globalAlpha = 0.14;
        P.r(5, horizonY, 3, oceanH, b.wallMid);
        P.r(RW - 8, horizonY, 3, oceanH, b.wallMid);
        ctx.globalAlpha = 1;

        // Tropical Finish Buoy Arch near 100% distance
        if (finishSpawned && finishY > horizonY - 18 && finishY < ch + 20) {
          const fy = Math.round(finishY);
          // Checkered foam banner spanning the lane
          for (let x = 20; x < 160; x += 6) {
            P.r(x, fy - 2, 6, 4, ((x / 6) & 1) === 0 ? '#ffffff' : '#ff4d4d');
          }
          // Left & right striped buoys
          P.r(14, fy - 14, 6, 16, '#ffffff');
          P.r(14, fy - 10, 6, 4, '#ff4d4d');
          P.r(160, fy - 14, 6, 16, '#ffffff');
          P.r(160, fy - 10, 6, 4, '#ff4d4d');
          // Fluttering pennant flags
          const fw = Math.round(Math.sin(t * 9) * 1.5);
          P.r(19, fy - 14 + fw, 6, 4, '#ffe84a');
          P.r(154, fy - 14 - fw, 6, 4, '#ffe84a');
        }

        // Sideways current push indicator from Cheeps
        if (wavePushT > 0) {
          const dir = wavePush > 0 ? 1 : -1;
          ctx.globalAlpha = 0.5;
          for (let k = 0; k < 4; k++) {
            const wy = horizonY + 34 + k * 42;
            const wx = Math.round(((t * 140 * dir + k * 45) % 180 + 180) % 180);
            P.hl(wx, wy, 14, '#a8ffff');
          }
          ctx.globalAlpha = 1;
        }

        // 3. Floating Wooden Wave Ramps
        for (let i = 0; i < ramps.length; i++) {
          const rp = ramps[i];
          const rx = Math.round(rp.x);
          const ry = Math.round(rp.y);
          if (ry < horizonY - 12 || ry > ch + 20) continue;
          // Foam collar around base
          P.ell(rx, ry + 7, 15, 4, b.foamSh);
          P.ell(rx, ry + 6, 13, 3, b.foam);
          ctx.drawImage(rampSpr(), rx - 13, ry - 12);
        }

        // 4. Hazards with bright animated foam collars
        for (let i = 0; i < hazards.length; i++) {
          const hz = hazards[i];
          const hx = Math.round(hz.x);
          const hy = Math.round(hz.y);
          if (hy < horizonY - 12 || hy > ch + 20) continue;
          const foamW = (Math.floor(t * 7 + i) & 1) ? 14 : 12;
          if (hz.kind === 'coral') {
            P.ell(hx, hy + 5, foamW, 4, b.foam);
            P.ell(hx, hy + 5, Math.max(4, foamW - 3), 2, b.ribbon);
            ctx.drawImage(coralSpr(), hx - 12, hy - 14);
          } else if (hz.kind === 'barrel') {
            const bob = Math.round(Math.sin(t * 5 + hz.bob) * 1.2);
            P.ell(hx, hy + 5, 11, 3, b.foam);
            ctx.drawImage(barrelSpr(), hx - 9, hy - 11 + bob);
          } else if (hz.kind === 'coconut') {
            const bob = Math.round(Math.sin(t * 6 + hz.bob) * 1.2);
            P.ell(hx, hy + 4, 10, 3, b.foam);
            ctx.drawImage(coconutSpr(), hx - 9, hy - 10 + bob);
          } else if (hz.kind === 'shark') {
            // Bright white V-wake behind dorsal fin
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

        // 5. Golden Bananas & Elevated Airborne Star Hoops
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const ix = Math.round(it.x);
          const iy = Math.round(it.y - it.z + Math.sin(t * 4.5 + it.bob) * 2);
          if (it.y < horizonY - 10 || it.y > ch + 20) continue;
          if (it.z > 0) {
            // Contact shadow on ocean surface directly below airborne item
            ctx.globalAlpha = 0.25;
            P.ell(ix, Math.round(it.y + 4), 7, 2, '#062038');
            ctx.globalAlpha = 1;
          }
          if (it.kind === 'hoop') {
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

        // 6. Trailing V-Shaped Carve Wake Ribbons
        for (let i = 0; i < wakes.length; i++) {
          const wk = wakes[i];
          const a = clamp(wk.life / wk.maxLife, 0, 1);
          ctx.globalAlpha = a * 0.65;
          const col = b.neon ? '#58faff' : boostT > 0 ? '#ffe866' : b.foam;
          P.r(Math.round(wk.x - wk.w), Math.round(wk.y), 2, 2, col);
          P.r(Math.round(wk.x + wk.w - 2), Math.round(wk.y), 2, 2, col);
        }
        ctx.globalAlpha = 1;

        // 7. Grounded Contact Shadow on Water Surface
        const shRx = Math.max(5, Math.round(13 - airZ * 0.16));
        ctx.globalAlpha = clamp(0.32 - airZ * 0.005, 0.08, 0.32);
        P.ell(Math.round(px), Math.round(py + 4), shRx, 3, '#052036');
        ctx.globalAlpha = 1;

        // 8. Abibyan + 3D Tropical Surfboard (articulated surfer embodiment!)
        const boardY = Math.round(py - airZ);
        const blink = inv > 0 && (Math.floor(t * 18) & 1);
        if (!blink) {
          const leanDir = airZ > 10 ? 0 : vx < -18 ? -1 : vx > 18 ? 1 : 0;
          const brd = boardSpr(leanDir);
          if (boostT > 0 && airZ < 4) {
            mgDiffuse(ctx, Math.round(px), boardY + 4, 18, 9, b.neon ? '#5efaff' : '#ffe866', 0.32, { core: 0.25 });
          }
          ctx.drawImage(flashT > 0 ? spFlash(brd) : brd, Math.round(px) - 17, boardY - 5);

          const p = mp(0.5, { legs: 'spread', pose: 'idle', tailMood: 'happy' });
          let isGrab = false;
          if (moodT > 0 && mood === 'hurt') {
            p.pose = 'cover';
            p.eyes = { mode: 'dizzy' };
            p.mouth = 'wavy';
            p.ear = -1;
          } else if (airZ > 10) {
            // Big Air Indy-Grab Surf Trick!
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
            // Carving LEFT: left paw foreground skimming the wave!
            p.legs = 'spread';
            p.hx = -2;
            p.ear = -2;
            p.armL = [-26, -28, 1];
            p.armR = [24, -74];
            p.eyes = { mode: 'open', look: [-1, -1] };
            p.mouth = 'laugh';
            p.bob = Math.sin(t * 9) * 1.0;
          } else if (vx > 18) {
            // Carving RIGHT: right paw foreground skimming the wave!
            p.legs = 'spread';
            p.hx = 2;
            p.ear = 2;
            p.armR = [26, -28, 1];
            p.armL = [-24, -74];
            p.eyes = { mode: 'open', look: [1, -1] };
            p.mouth = 'laugh';
            p.bob = Math.sin(t * 9) * 1.0;
          } else {
            // Cruising straight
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

          const sprM = drawM(ctx, p, Math.round(px), boardY + 2, abSq);

          // Crisp paw-grab knuckle wrap over surfboard rail during Indy-Grab trick
          if (isGrab && sprM && sprM.handL) {
            const gx = Math.round(px + sprM.handL.x);
            const gy = Math.round(boardY + 2 + sprM.handL.y);
            P.r(gx - 2, gy - 1, 4, 3, '#b8a89c');
            P.p(gx - 1, gy + 1, '#3b2433');
            P.p(gx + 1, gy + 1, '#3b2433');
          }

          // Live water-spray sparks right at the skimming paw when carving!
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

        // 9. Cheeps cameo on floating inner tube along the side
        if (cheepsCameo) {
          const u = cheepsCameo.t / cheepsCameo.dur;
          const bob = Math.round(Math.sin(t * 7) * 2);
          const slide = u < 0.2 ? (u / 0.2) : u > 0.8 ? ((1 - u) / 0.2) : 1;
          const cx = Math.round(cheepsCameo.side > 0 ? 186 - slide * 28 : -6 + slide * 28);
          P.ell(cx, cheepsCameo.y + 8 + bob, 11, 3, b.foam);
          ctx.drawImage(cheepsRaftSpr(), cx - 13, cheepsCameo.y - 14 + bob);
        }

        // 10. Spray particles
        for (let i = 0; i < sprays.length; i++) {
          const sp = sprays[i];
          ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0.15, 1);
          P.r(Math.round(sp.x), Math.round(sp.y), sp.sz, sp.sz, sp.c);
        }
        ctx.globalAlpha = 1;
      },
      down(x) {
        hideTip();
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
          triggerJump(JUMP_VEL, false);
        }
        dragging = false;
        dragMoved = false;
      },
      key(k, d) {
        if (k === 'ArrowLeft' || k === 'KeyA') keys.l = d;
        if (k === 'ArrowRight' || k === 'KeyD') keys.r = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          hideTip();
          triggerJump(JUMP_VEL, false);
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
        inv,
      }),
    };

    return g;
  }

  return Surf;
});
