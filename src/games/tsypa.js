'use strict';
MINI.register('tsypa', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, flt, easeOf, mkSpring, gSpring, gSquish, pxText, mgSkyBand, drawGlow, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // 3) Обезьянка-цыпа — flappy plush monkey-bird through Mayan vine-totems
  // =====================================================================

  // 4 vibrant 16-bit sky biomes: Dawn Lagoon, Sunlit Jungle Canyon, Golden Sunset Clouds, Starlit Firefly Night
  const TS_BIOMES = [
    { // 0: Dawn Lagoon
      sky: ['#4a94d8', '#68b4e6', '#8cd0f2', '#b8e4f6', '#e0f0e8', '#fae8c8'],
      sunCol: '#fff4c4', rayCol: '#fff6d8', rayA: 0.13,
      cloudA: '#fffaf0', cloudB: '#e4eef6', cloudS: '#c2d8ea',
      peakF: '#6a9ab4', peakS: '#4e7c96', peakR: '#b8e2e8',
      aqBody: '#b8a07c', aqShade: '#7a664c', aqRim: '#f0dfbe', waterA: '#54c8dc', waterB: '#d4fcff',
      hillA: '#70b49c', hillAR: '#a8e0c2', hillB: '#4c9678', hillBR: '#84cc9c',
      bushD: '#226430', bushM: '#36883c', bushL: '#74ce5c', grassA: '#94ec74', grassB: '#52b248',
      soilA: '#6a4424', soilB: '#482c16', soilP: '#8c603a', flower: '#ff7890',
      rune: '#72f4ff',
    },
    { // 1: Sunlit Jungle Canyon
      sky: ['#3b82d0', '#5aa2e0', '#86c2ec', '#bce0ea', '#ebd4a8', '#ffe8a8'],
      sunCol: '#fff4b0', rayCol: '#fff0be', rayA: 0.14,
      cloudA: '#ffffff', cloudB: '#ebe8dc', cloudS: '#c6cad6',
      peakF: '#7a8a78', peakS: '#526258', peakR: '#d8cfa4',
      aqBody: '#b69c74', aqShade: '#745e42', aqRim: '#f2dfb0', waterA: '#48c4dc', waterB: '#dcffff',
      hillA: '#7ab076', hillAR: '#b4e08a', hillB: '#4c8e50', hillBR: '#88c866',
      bushD: '#1e5c26', bushM: '#328232', bushL: '#76cc4c', grassA: '#a2ee68', grassB: '#56ac3e',
      soilA: '#6e4220', soilB: '#462812', soilP: '#946238', flower: '#ffd84c',
      rune: '#ffe668',
    },
    { // 2: Golden Sunset Clouds
      sky: ['#442f70', '#7c4284', '#bc5878', '#e47e5c', '#f6b264', '#ffea9e'],
      sunCol: '#ffc870', rayCol: '#ffd89a', rayA: 0.15,
      cloudA: '#ffe4a8', cloudB: '#e89e7c', cloudS: '#9e5874',
      peakF: '#583b66', peakS: '#3a244c', peakR: '#ea9466',
      aqBody: '#785060', aqShade: '#4a3044', aqRim: '#e6a078', waterA: '#7aa4d4', waterB: '#ffe2b8',
      hillA: '#544a62', hillAR: '#c48668', hillB: '#384644', hillBR: '#88945c',
      bushD: '#1d4428', bushM: '#2d6230', bushL: '#6ea848', grassA: '#b8d864', grassB: '#4e8a3c',
      soilA: '#56321c', soilB: '#341c10', soilP: '#784a2c', flower: '#ff9648',
      rune: '#ffbe48',
    },
    { // 3: Starlit Firefly Night
      sky: ['#0c1230', '#141e44', '#1d2d5c', '#263c6e', '#2a5074', '#265c58'],
      sunCol: '#fff2b0', rayCol: '#88c8ff', rayA: 0.06,
      cloudA: '#5a709e', cloudB: '#384a74', cloudS: '#222e4e',
      peakF: '#1c2a4c', peakS: '#101832', peakR: '#4c74a4',
      aqBody: '#283652', aqShade: '#162036', aqRim: '#5c84a8', waterA: '#367ea8', waterB: '#8ae8ff',
      hillA: '#1d4048', hillAR: '#488884', hillB: '#163638', hillBR: '#347260',
      bushD: '#0f2e24', bushM: '#184a32', bushL: '#36844e', grassA: '#58c474', grassB: '#286c40',
      soilA: '#382418', soilB: '#22140e', soilP: '#523828', flower: '#68f0d8',
      rune: '#66f8ff',
    },
  ];

  function bgTsypa(ch = RH, biome = 0) {
    return once('bgTsypa2_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      const B = TS_BIOMES[biome % 4];
      mgSkyBand(P, 0, ch, B.sky);
      if (biome === 3) {
        // Twinkling starfield + crisp crescent moon
        for (let k = 0; k < 34; k++) {
          const sx = Math.floor(PX.hash(k, 1, 95) * RW);
          const sy = 10 + Math.floor(PX.hash(k, 2, 95) * Math.max(80, ch - 115));
          P.p(sx, sy, k % 5 === 0 ? '#ffffff' : k % 3 === 0 ? '#d2e4ff' : '#9ab4e8');
          if (k % 9 === 0) { P.p(sx - 1, sy, '#88a8dc'); P.p(sx + 1, sy, '#88a8dc'); }
        }
        const mx = 138, my = ch > RH ? 76 : 48;
        P.circ(mx, my, 10, '#fff2b0');
        P.circ(mx - 1, my - 1, 8, '#fffce0');
        P.circ(mx + 4, my - 2, 9, B.sky[1]);
      } else if (biome === 2) {
        // High evening stars peeking through violet zenith
        for (let k = 0; k < 12; k++) {
          P.p(Math.floor(PX.hash(k, 3, 41) * RW), 8 + Math.floor(PX.hash(k, 4, 41) * 58), k % 2 ? '#ffe4c4' : '#ffffff');
        }
      }
    }));
  }

  function peaksTsypa(biome = 0) {
    return once('peaksTsypa_' + biome, () => tile(RW, 76, (P) => {
      const B = TS_BIOMES[biome % 4];
      // Multi-ridge distant volcanic peaks with sunlit rim & cool shadow slopes
      const ridge = (x) => {
        const v1 = Math.max(0, 48 - Math.abs(x - 46) * 0.95);
        const v2 = Math.max(0, 38 - Math.abs(x - 108) * 1.05);
        const v3 = Math.max(0, 56 - Math.abs(x - 152) * 1.15);
        const crater = Math.abs(x - 46) < 6 ? -4 : (Math.abs(x - 152) < 5 ? -3 : 0);
        return Math.round(70 - Math.max(v1, v2, v3, 14 + Math.sin(x / 18) * 5) - crater);
      };
      for (let i = 0; i < RW; i++) {
        const h = ridge(i);
        const hR = ridge((i + 1) % RW);
        P.vl(i, h, 76 - h, hR > h ? B.peakS : B.peakF);
        P.p(i, h, B.peakR);
        if (hR <= h) P.p(i, h + 1, B.peakR);
        else P.p(i, h + 1, B.peakS);
      }
      // Subtle atmospheric snow/ash highlight at main volcano rim
      for (const cx of [46, 152]) {
        P.hl(cx - 5, ridge(cx) + 1, 10, B.peakR);
      }
      // Distant stepped temple silhouette on middle peak
      P.r(102, 34, 12, 6, B.peakS);
      P.r(104, 30, 8, 4, B.peakS);
      P.r(106, 27, 4, 3, B.peakF);
      P.hl(106, 27, 4, B.peakR);
    }));
  }

  function aqueductTsypa(biome = 0) {
    return once('aqTsypa2_' + biome, () => tile(RW, 64, (P) => {
      const B = TS_BIOMES[biome % 4];
      const mossD = B.hillB, mossM = B.hillA, mossL = B.hillAR;
      // Stepped sunlit sandstone cornice & water channel parapet
      P.r(0, 11, RW, 3, B.aqShade);
      P.hl(0, 11, RW, B.aqRim);
      P.r(0, 14, RW, 6, B.aqBody);
      P.hl(0, 14, RW, B.aqRim);
      P.hl(0, 19, RW, B.aqShade);
      // Warm alternating sandstone masonry blocks along deck
      for (let x = 0; x < RW; x += 12) {
        if ((x / 12) % 3 === 0) P.r(x + 1, 15, 10, 3, B.aqShade);
        else if ((x / 12) % 3 === 1) P.hl(x + 1, 15, 9, B.aqRim);
        P.vl(x, 14, 6, B.aqShade);
      }
      // Subtle turquoise water shimmer visible in aqueduct trough gap (aligned with waterfall at x=18)
      P.r(17, 13, 12, 2, B.waterA);
      P.hl(18, 13, 10, B.waterB);
      // Arched sandstone piers with recessed vault shadows & lush moss drapes
      for (let a = 0; a < 5; a++) {
        const px = a * 36;
        // Pier shaft
        P.r(px, 20, 10, 44, B.aqBody);
        P.vl(px, 20, 44, B.aqRim);
        P.vl(px + 1, 20, 44, B.aqRim);
        P.vl(px + 8, 20, 44, B.aqShade);
        P.vl(px + 9, 20, 44, B.aqShade);
        // Horizontal stone courses on pier
        for (let y = 26; y < 60; y += 9) {
          P.hl(px + 1, y, 8, B.aqShade);
          P.hl(px + 1, y + 1, 5, B.aqRim);
        }
        // Stepped pier capital & deep arch vault shadow
        P.r(px - 1, 20, 12, 2, B.aqRim);
        P.r(px + 10, 20, 26, 2, B.aqShade);
        // Rounded arched spandrels with sunlit stone rim + deep interior shadow
        P.r(px + 10, 22, 6, 3, B.aqBody); P.r(px + 30, 22, 6, 3, B.aqBody);
        P.r(px + 10, 25, 4, 3, B.aqShade); P.r(px + 32, 25, 4, 3, B.aqShade);
        P.r(px + 10, 28, 2, 4, B.aqShade); P.r(px + 34, 28, 2, 4, B.aqShade);
        P.hl(px + 12, 22, 22, B.aqShade);
        P.hl(px + 15, 21, 16, B.aqRim);
        // Deep recessed arch inner underside shadow
        P.r(px + 16, 22, 14, 2, '#243034');
        P.p(px + 14, 24, '#243034'); P.p(px + 31, 24, '#243034');
        // Moss cushions & cascading emerald vine drapes
        P.r(px + 2, 12, 6, 3, mossM); P.hl(px + 2, 12, 5, mossL);
        if (a % 2 === 0) {
          P.vl(px + 3, 15, 14 + (a * 3) % 7, mossD);
          P.vl(px + 4, 15, 9 + (a * 2) % 5, mossM);
          P.p(px + 4, 15, mossL);
          P.r(px + 29, 13, 5, 2, mossM);
          P.vl(px + 31, 15, 6, mossD);
        } else {
          P.r(px + 19, 13, 6, 2, mossM); P.p(px + 20, 13, mossL);
          P.vl(px + 21, 15, 8, mossD);
          P.vl(px + 6, 15, 10, mossD);
        }
      }
    }));
  }

  function hillsTsypa(biome = 0) {
    return once('hillsTsypa2_' + biome, () => tile(RW, 90, (P) => {
      const B = TS_BIOMES[biome % 4];
      for (let i = 0; i < RW; i++) {
        const h = Math.round(30 + Math.sin(i / 30 * Math.PI) * 10 + Math.sin(i / 9) * 3);
        P.vl(i, h, 90 - h, B.hillA);
        P.p(i, h, B.hillAR);
        P.p(i, h + 1, B.hillAR);
      }
      for (let i = 0; i < RW; i++) {
        const h = Math.round(50 + Math.sin(i / 22 * Math.PI + 1.4) * 7 + Math.sin(i / 7) * 2);
        P.vl(i, h, 90 - h, B.hillB);
        P.p(i, h, B.hillBR);
      }
    }));
  }

  function jungleTsypa(biome = 0) {
    return once('jungleTsypa2_' + biome, () => tile(RW, 60, (P) => {
      const B = TS_BIOMES[biome % 4];
      for (let i = 0; i < RW; i++) {
        const h = Math.round(16 + Math.sin(i / 15 * Math.PI) * 6 + Math.sin(i / 5) * 2);
        P.vl(i, h, 60 - h, B.bushM);
        P.p(i, h, B.bushL);
        P.p(i, h + 1, B.grassB);
      }
      for (let k = 0; k < 10; k++) {
        const x = k * 18 + 6;
        P.ell(x, 24, 9, 6, B.bushD);
        P.ell(x - 1, 21, 7, 4, B.bushM);
        P.ell(x - 3, 19, 4, 2, B.bushL);
        if (k % 3 === 1) { P.p(x + 2, 22, B.flower); P.p(x + 3, 21, '#fff6d0'); }
        if (k % 4 === 2) { P.ell(x + 4, 26, 2, 2, B.flower); P.p(x + 4, 25, '#fff4c8'); }
      }
      // Enriched bottom grass strip + soil + pebbles + roots + toadstool mushrooms
      P.r(0, 48, RW, 12, B.soilA);
      P.hl(0, 48, RW, B.bushM);
      P.hl(0, 49, RW, B.grassA);
      P.hl(0, 50, RW, B.soilB);
      for (let i = 2; i < RW; i += 6) {
        const gh = 2 + (i % 3);
        P.vl(i, 48 - gh, gh, i % 12 === 2 ? B.grassA : B.grassB);
      }
      for (let k = 0; k < 24; k++) {
        const px = Math.floor(PX.hash(k, 3, 9) * RW), py = 52 + Math.floor(PX.hash(k, 4, 9) * 7);
        if (k % 7 === 0 && px + 3 < RW) { P.r(px, py, 3, 2, B.soilB); P.p(px + 1, py, '#a8a098'); }
        else P.p(px, py, k % 2 ? B.soilP : B.soilB);
      }
      for (const mx of [28, 94, 152]) {
        P.r(mx, 46, 2, 2, '#f0e6d0');
        P.r(mx - 1, 44, 4, 2, '#d83834');
        P.p(mx, 44, '#ffffff');
      }
    }));
  }

  function drawCloudBiome(P, x, y, s, B) {
    const cx = Math.round(x), cy = Math.round(y), w = Math.round(14 * s), h = Math.round(5 * s);
    P.ell(cx, cy + 2, w, h, B.cloudS);
    P.ell(cx, cy, w, h, B.cloudB);
    P.ell(cx - Math.round(4 * s), cy - 2, Math.round(7 * s), Math.round(4 * s), B.cloudA);
    P.ell(cx + Math.round(4 * s), cy - 1, Math.round(6 * s), Math.round(3.5 * s), B.cloudA);
    P.hl(cx - Math.round(6 * s), cy - Math.round(4 * s), Math.round(9 * s), B.cloudA);
  }

  // Carved Mayan mossy stone & wrapped vine pillars with hibiscus blossoms
  function thornTile() {
    return once('thorn2', () => tile(26, 24, (P) => {
      // Dark outer silhouette outline
      P.r(4, 0, 18, 24, '#142618');
      // Carved mossy Mayan stone core (cool shadow right, warm lit left)
      P.r(5, 0, 16, 24, '#2d5c3e');
      P.r(5, 0, 10, 24, '#3e784e');
      P.r(6, 0, 4, 24, '#5c9a5e');
      P.vl(19, 0, 24, '#1c3c28');
      // Horizontal carved stone block seams
      for (const sy of [7, 15, 23]) {
        P.hl(5, sy, 16, '#1c3624');
        P.hl(5, sy + 1 < 24 ? sy + 1 : 0, 10, '#6db068');
      }
      // Stepped Mayan glyph carving on stone face
      P.r(10, 2, 6, 3, '#1d402b');
      P.r(11, 3, 4, 1, '#58b468');
      P.r(10, 10, 6, 3, '#1d402b');
      P.p(11, 11, '#4ea860'); P.p(14, 11, '#4ea860');
      // Wrapped diagonal emerald vine coils
      for (let y = 0; y < 24; y += 8) {
        P.line(5, y, 20, y + 5, '#173820');
        P.line(5, y + 1, 20, y + 6, '#368a38');
        P.line(5, y + 2, 16, y + 6, '#76d85a');
      }
      // Sharp bone-cream side thorns
      P.r(0, 5, 4, 2, '#142618'); P.p(0, 5, '#fff4cc'); P.p(1, 6, '#e6cc9a');
      P.r(22, 16, 4, 2, '#142618'); P.p(25, 16, '#fff4cc'); P.p(24, 17, '#e6cc9a');
      // Blooming hibiscus flower + emerald leaf tucked on vine
      P.ell(3, 13, 3, 2, '#58b448'); P.p(2, 12, '#8ee070');
      P.r(16, 17, 4, 4, '#b82848');
      P.r(17, 17, 2, 2, '#ff5a78');
      P.p(17, 19, '#ff5a78'); P.p(19, 18, '#ff5a78');
      P.p(18, 18, '#ffe668');
    }));
  }

  // Outlined conical rose-thorns tucked flush inside cap contour; leftmost upper thorn keeps (3, 1) bright red for verify_stage3_iphone17_ux.js
  function thornCap() {
    return once('thornCap2', () => tile(32, 12, (P) => {
      P.ell(16, 6, 15, 5.5, '#142618');
      P.ell(16, 6, 14, 4.6, '#2a6c34');
      P.ell(14, 4.8, 10, 2.5, '#58b44c');
      P.hl(8, 3, 10, '#8ce46e');
      // Mayan cap gold trim studs
      P.p(6, 6, '#d8b44c'); P.p(25, 6, '#d8b44c');
      for (let k = 0; k < 5; k++) {
        const tx = 3 + k * 6;
        P.r(tx - 1, 1, 3, 3, '#142618'); P.p(tx, 0, '#142618'); P.p(tx, 1, '#ff5448'); P.p(tx, 2, '#d8342e');
        P.r(tx - 1, 8, 3, 3, '#142618'); P.p(tx, 11, '#142618'); P.p(tx, 9, '#ff5448'); P.p(tx, 10, '#d8342e');
      }
    }));
  }

  function thornTileMove() {
    return once('thornM2', () => tile(26, 24, (P) => {
      P.r(4, 0, 18, 24, '#1a2414');
      P.r(5, 0, 16, 24, '#3a5436');
      P.r(5, 0, 10, 24, '#4e7442');
      P.r(6, 0, 4, 24, '#709c54');
      P.vl(19, 0, 24, '#243422');
      // Amber stone seams
      for (const sy of [7, 15, 23]) {
        P.hl(5, sy, 16, '#222c1c');
        P.hl(5, sy + 1 < 24 ? sy + 1 : 0, 10, '#c89c40');
      }
      // Wrapped golden-amber vines
      for (let y = 0; y < 24; y += 8) {
        P.line(5, y, 20, y + 5, '#1e2c18');
        P.line(5, y + 1, 20, y + 6, '#a06a22');
        P.line(5, y + 2, 16, y + 6, '#f0be40');
      }
      // Sharp amber-gold thorns
      P.r(0, 5, 4, 2, '#1a2414'); P.p(0, 5, '#ffd23a'); P.p(1, 6, '#e69820');
      P.r(22, 16, 4, 2, '#1a2414'); P.p(25, 16, '#ffd23a'); P.p(24, 17, '#e69820');
      // Glowing amber energy nodes
      P.ell(10, 9, 2, 2, '#ff9838'); P.p(10, 8, '#fff4a8');
      P.ell(16, 19, 2, 2, '#ff9838'); P.p(16, 18, '#fff4a8');
    }));
  }

  function thornCapMove() {
    return once('thornCapM2', () => tile(32, 12, (P) => {
      P.ell(16, 6, 15, 5.5, '#1a2414');
      P.ell(16, 6, 14, 4.6, '#3a6830');
      P.ell(14, 4.8, 10, 2.5, '#6cb044');
      P.hl(8, 3, 10, '#a8dc66');
      for (let k = 0; k < 5; k++) {
        const tx = 3 + k * 6;
        P.r(tx - 1, 1, 3, 3, '#1a2414'); P.p(tx, 0, '#1a2414'); P.p(tx, 1, '#ffd23a'); P.p(tx, 2, '#ff9838');
        P.r(tx - 1, 8, 3, 3, '#1a2414'); P.p(tx, 11, '#1a2414'); P.p(tx, 9, '#ffd23a'); P.p(tx, 10, '#ff9838');
      }
    }));
  }

  // Shimmering Golden Banana Ring collectible sprite (2 animation frames, zero rotation calls)
  function bananaRingSPX(frame = 0) {
    const f = frame & 1;
    return once('tsBanRingS_' + f, () => SPX(18, 18, (a) => {
      const gold = a.mat('tsBG', '#ffd23a'), hi = a.mat('tsBH', '#fff4a8'), brn = a.mat('tsBB', '#7a4a16');
      // Ring segments built from 4 thick arcs (no hollow fill needed)
      a.tube([[5, 4, 1.5], [9, 2.5, 1.6], [13, 4, 1.5]], IT, hi);
      a.tube([[13, 4, 1.5], [14.5, 9, 1.5], [13, 14, 1.5]], IT, gold);
      a.tube([[13, 14, 1.5], [9, 15.5, 1.6], [5, 14, 1.5]], IT, gold);
      a.tube([[5, 14, 1.5], [3.5, 9, 1.5], [5, 4, 1.5]], IT, hi);
      // Curved mini banana inside
      a.tube([[7, 12, 1.3], [9.5, 11.2, 1.8], [11.2, 8.8, 1.7], [10.4, 6.2, 1.2]], IT, gold);
      a.ell(10.5, 5.2, 1.0, 0.9, IT, brn);
    }, (d) => {
      d.px(9, 2, '#ffffff'); d.px(10, 9, '#fffad0');
      if (f === 0) { d.px(3, 5, '#ffffff'); d.px(14, 12, '#fff6c8'); }
      else { d.px(14, 5, '#ffffff'); d.px(4, 13, '#fff6c8'); }
    }));
  }

  // Shimmering cyan Bubble Shield pickup sprite
  function shieldPickupSPX(frame = 0) {
    const f = frame & 1;
    return once('tsShPick_' + f, () => SPX(16, 16, (a) => {
      const cy = a.mat('tsSC', '#58e4ff'), lt = a.mat('tsSL', '#c8f8ff'), dp = a.mat('tsSD', '#228cc4');
      a.ell(8, 8, 5.8, 5.8, IT, cy);
      a.ell(8.6, 8.8, 4.4, 4.4, IT, dp);
      a.ell(6.8, 6.6, 2.8, 2.2, IT, lt);
    }, (d) => {
      d.px(5, 5, '#ffffff'); d.px(6, 4, '#ffffff'); d.px(4, 6, '#e0fcff');
      if (f === 0) d.px(11, 11, '#c8f8ff');
      else { d.px(10, 12, '#ffffff'); d.px(12, 10, '#c8f8ff'); }
    }));
  }

  // Carved Mayan stone face mask inset (breaks vertical pillar repetition)
  function mayanMaskSpr(mv = false) {
    return once('tsMask_' + (mv ? 1 : 0), () => tile(18, 18, (P) => {
      const dark = mv ? '#1a2414' : '#122416';
      const mid = mv ? '#4a6838' : '#326646';
      const hi = mv ? '#8ab25c' : '#64aa6e';
      const sh = mv ? '#2b3e22' : '#1c402b';
      const gem = mv ? '#ffd858' : '#68f0e8';
      const gold = mv ? '#ffae38' : '#e6be4c';
      // Inset frame
      P.r(1, 0, 16, 18, dark);
      P.r(2, 1, 14, 16, sh);
      P.r(2, 1, 12, 14, mid);
      P.hl(2, 1, 13, hi);
      P.vl(2, 1, 14, hi);
      // Stepped headdress crown
      P.r(3, 2, 12, 2, gold);
      P.hl(3, 2, 9, '#fff2a8');
      P.p(8, 2, gem); P.p(9, 2, gem);
      // Recessed brows & glowing jade/amber eyes
      P.r(4, 5, 4, 2, dark); P.r(10, 5, 4, 2, dark);
      P.p(5, 6, gem); P.p(6, 6, '#ffffff');
      P.p(11, 6, gem); P.p(12, 6, '#ffffff');
      // Sculpted nose bridge + cheek ridges
      P.r(8, 6, 2, 5, hi);
      P.r(7, 9, 4, 2, mid);
      P.p(8, 10, gold); P.p(9, 10, '#fff2a8');
      P.hl(4, 9, 2, sh); P.hl(12, 9, 2, sh);
      // Carved stone grin
      P.r(5, 13, 8, 2, dark);
      P.p(6, 13, '#d8c89c'); P.p(8, 13, '#fff0c8'); P.p(10, 13, '#d8c89c'); P.p(11, 13, '#d8c89c');
      // Rim bottom shadow
      P.hl(2, 16, 14, dark);
    }));
  }

  // Carved golden collar ring band wrapped around pillar shaft
  function goldRingBandSpr(mv = false) {
    return once('tsRingB_' + (mv ? 1 : 0), () => tile(22, 6, (P) => {
      const dark = '#24180c';
      const goldD = mv ? '#9e5c14' : '#9c6e18';
      const goldM = mv ? '#e69828' : '#e4b838';
      const goldH = '#fff4a8';
      const gem = mv ? '#ff6438' : '#58f0e8';
      P.r(0, 0, 22, 6, dark);
      P.r(1, 1, 20, 4, goldM);
      P.hl(1, 1, 16, goldH);
      P.hl(1, 4, 20, goldD);
      P.vl(18, 1, 4, goldD); P.vl(19, 1, 4, goldD); P.vl(20, 1, 4, goldD);
      // Rivet studs
      for (const rx of [3, 6, 15, 18]) { P.p(rx, 2, goldH); P.p(rx, 3, goldD); }
      // Center cabochon gem
      P.r(9, 1, 4, 4, dark);
      P.r(10, 2, 2, 2, gem);
      P.p(10, 2, '#ffffff');
    }));
  }

  // Hero Monkey-Tsypa with luminous cream rim lighting, fluffy tail-feathers & 4-frame smear wingbeat
  function tsypaHeroSpr(mode = 'glide', wFrame = 0) {
    const wf = wFrame & 3;
    const mKey = mode === 'flap' ? 'climb' : mode;
    return once('tsHero4_' + mKey + '_' + wf, () => {
      const climb = mKey === 'climb', dive = mKey === 'dive', dead = mKey === 'dead';
      const dy = climb ? -2 : dive ? 2 : 0;
      const bdy = climb ? 1 : dive ? -1 : 0;
      // 4-frame wing pose offsets: 0=upstroke peak, 1=mid-downstroke smear, 2=downstroke burst, 3=tucked recovery
      const wY = wf === 0 ? -10 : wf === 1 ? -2 : wf === 2 ? 8 : 3;
      const wX = wf === 0 ? -2 : wf === 1 ? 0 : wf === 2 ? 1 : -3;
      const wTipY = wf === 0 ? -14 : wf === 1 ? -3 : wf === 2 ? 12 : 4;
      const wTipX = wf === 0 ? -6 : wf === 1 ? -8 : wf === 2 ? -5 : -7;
      // Tail feather fan reacts to vertical pitch & wing stroke
      const tY = dive ? -1 : climb ? 2 : 0;
      const tLift = wf === 0 ? 1 : wf === 2 ? -1 : 0;
      return SPX(48, 40, (a) => {
        // Luminous saint11-shifted plush fur (cool plum shadow -> warm cream rim!)
        const fur = a.mat('tsH4_F', '#b2a6ba');
        const furD = a.mat('tsH4_FD', '#74667e');
        const face = a.mat('tsH4_M', '#f2d4b4');
        const belly = a.mat('tsH4_B', '#faf0d2');
        const ear = a.mat('tsH4_E', '#cab8c4');
        const wGold = a.mat('tsH4_WG', '#f6c858');
        const wGoldD = a.mat('tsH4_WGD', '#d49030');
        const wCream = a.mat('tsH4_WC', '#fff6d4');
        const crest = a.mat('tsH4_CR', '#ffe058');

        // Back feathered wing (far side, peeks for 3D depth)
        if (!dead) {
          a.tube([[21, 19 + bdy * 0.5, 2.5], [15 + wX, 17 + wY * 0.85, 3.0], [11 + wTipX, 17 + wTipY * 0.8, 2.1]], IT, wGold);
        }

        // Fluffy golden chick tail-feathers fanning behind the torso
        a.tube([[10.5, 21.5 + tY, 2.3], [5.8, 19.0 + tY + tLift, 2.1], [3.5, 17.5 + tY + tLift, 1.3]], IT, wCream);
        a.tube([[10.2, 23.0 + tY, 2.4], [5.0, 22.0 + tY, 2.0], [2.8, 21.8 + tY, 1.2]], IT, wGold);
        a.tube([[10.8, 24.5 + tY, 2.0], [6.5, 25.0 + tY - tLift, 1.6], [4.5, 25.8 + tY - tLift, 1.0]], IT, wGoldD);

        // Tucked little taupe feet neatly pressed at back-bottom
        a.ell(11.5, 28.0 + bdy, 3.8, 2.2, IT, face);
        a.ell(15.5, 29.4 + bdy, 3.5, 2.0, IT, face);

        // Sleek oval bird-monkey torso with warm cream chest highlight
        a.ell(20.0, 22.2 + (dive ? -1 : 0), 11.4, 6.9, IT, fur);
        a.ell(18.0, 24.8 + (dive ? -1 : 0), 8.4, 3.9, IT, furD);
        a.ell(24.6, 23.8 + (dive ? -1 : 0), 4.8, 3.9, IT, belly);

        // Cute golden chick crest tuft on head (3 buoyant plumes!)
        a.tube([[27.8, 7.6 + dy, 1.4], [25.6, 4.4 + dy, 1.2]], IT, crest);
        a.tube([[29.8, 7.3 + dy, 1.5], [29.4, 3.6 + dy, 1.2]], IT, wCream);
        a.tube([[31.4, 8.0 + dy, 1.1], [32.2, 5.4 + dy, 0.9]], IT, crest);

        // Smooth round monkey head pitched by flight pose
        a.ell(29.6, 14.6 + dy, 7.8, 7.4, IT, fur);
        a.ell(24.1, 13.6 + dy, 2.8, 2.3, IT, ear);
        a.ell(33.8, 12.5 + dy, 4.4, 3.6, IT, face);
        a.ell(36.2, 16.2 + dy * 1.15, 5.3, 4.2, IT, face);
        a.ell(40.3, 15.0 + dy * 1.25, 1.8, 1.4, IT, face);

        // Front feathered wing (crisp layered chick-angel wing with cream rim!)
        a.tube([[22.5, 21.5, 3.3], [16.5 + wX, 21 + wY * 0.72, 3.9], [11.2 + wTipX, 21 + wTipY * 0.78, 2.6]], IT, wCream);
        a.tube([[21.5, 23.0, 2.5], [16.0 + wX, 22.8 + wY * 0.78, 3.0], [11.5 + wTipX, 23.0 + wTipY * 0.85, 2.0]], IT, wGold);
        if (wf === 2) {
          // Splayed primary feather tips at full power downstroke
          a.tube([[13.5 + wX, 24.5 + wY * 0.75, 1.7], [9.5 + wTipX, 26.8 + wTipY * 0.7, 1.2]], IT, wCream);
        }
      }, (d) => {
        const ol = '#382034';
        const rim = '#fff8d4';
        // Crisp warm-cream rim light along crown, crest tips, snout bridge & back
        d.hline(26, 8 + dy, 33, rim);
        d.px(24, 9 + dy, rim); d.px(25, 8 + dy, rim);
        d.px(29, 3 + dy, '#ffffff'); d.px(33, 9 + dy, '#ffffff');
        d.hline(14, 16 + (dive ? -1 : 0), 22, rim);
        d.px(11, 17 + (dive ? -1 : 0), '#ffe6a0');
        d.px(24, 13 + dy, '#9c8a98');
        // Golden tail-feather sheen
        d.px(4, 17 + tY + tLift, '#ffffff');
        d.px(3, 21 + tY, '#fff8c8');
        d.px(5, 24 + tY - tLift, '#ffd858');

        // Dual-tone rosy animated cheek blush
        d.px(35, 15 + dy, '#ff9aa4'); d.px(36, 15 + dy, '#f27284');
        if (climb) d.px(34, 15 + dy, '#ffbcc2');

        // Expressive animated eyes
        if (dead) {
          for (let y = 10; y <= 13; y++) for (let x = 33; x <= 36; x++) d.px(x, y, '#ffffff');
          d.px(34, 11, '#161218'); d.px(35, 11, '#161218');
          d.px(34, 12, '#161218'); d.px(35, 12, '#161218');
        } else {
          for (let y = 10 + dy; y <= 13 + dy; y++) for (let x = 33; x <= 35; x++) d.px(x, y, '#16101a');
          // Primary crisp white sparkle catchlight + warm amber lower-iris bounce
          d.px(34, 10 + dy, '#ffffff');
          if (climb) d.px(35, 10 + dy, '#fffbe8');
          d.px(33, 12 + dy, '#ffd898');
          // Subtle expressive brow line
          if (dive) { d.px(33, 9 + dy, ol); d.px(34, 9 + dy, ol); d.px(35, 10 + dy, ol); }
          else if (climb) { d.px(33, 8 + dy, ol); d.px(34, 8 + dy, ol); }
        }

        // Tiny snout nose with top highlight
        d.px(41, Math.round(14.5 + dy * 1.25), '#8c6454');
        d.px(40, Math.round(15.5 + dy * 1.25), '#7a5244');
        d.px(41, Math.round(13.5 + dy * 1.25), '#fff4dc');

        // Mouth / cheerful chirp
        const my = Math.round(17.6 + dy * 1.15);
        if (climb || dead) {
          d.px(37, my, ol); d.px(38, my, ol); d.px(39, my, ol);
          d.px(37, my + 1, '#ee586c'); d.px(38, my + 1, '#ff7a8a'); d.px(39, my + 1, ol);
          d.px(37, my + 2, ol); d.px(38, my + 2, ol);
        } else {
          d.px(34, my, ol); d.px(35, my + 1, ol); d.px(36, my + 1, ol);
          d.px(37, my + 1, ol); d.px(38, my + 1, ol); d.px(39, my, ol);
        }

        // Wing feather notch details + crisp white motion-smear pixel arcs!
        const fy = Math.round(21 + wY * 0.72);
        const fx0 = Math.round(15 + wX);
        d.px(fx0, fy, '#d89a38');
        d.px(fx0 - 2, fy + (wf === 2 ? 2 : -1), '#fffcf0');

        if (!dead && wf === 1) {
          // Mid-downstroke sweeping white smear arc above trailing wing edge
          d.px(6, 13, '#ffffff'); d.px(7, 12, '#fff8d8'); d.px(8, 11, '#fff8d8');
          d.px(5, 15, '#e8f6ff'); d.px(6, 14, '#ffffff');
          d.px(9, 10, '#e8f6ff'); d.px(11, 9, '#fff8d8');
        } else if (!dead && wf === 2) {
          // Full downstroke burst smear arc curling underneath wing
          d.px(6, 29, '#ffffff'); d.px(7, 30, '#fff8d8'); d.px(8, 31, '#e8f6ff');
          d.px(5, 27, '#e8f6ff'); d.px(9, 32, '#ffffff'); d.px(11, 32, '#fff8d8');
          d.px(12, 31, '#e8f6ff');
        } else if (!dead && wf === 0) {
          // Crisp upward anticipation flick pixels
          d.px(7, 7, '#fff8d8'); d.px(8, 6, '#ffffff');
        }

        // Toe tips
        d.px(11, 29 + bdy, '#8c7262'); d.px(15, 30 + bdy, '#8c7262');
      });
    });
  }

  const _tsRes = new WeakMap();
  function tsResamp(src, mode) {
    let slot = _tsRes.get(src);
    if (slot && slot[mode]) return slot[mode];
    const sw = src.width, sh = src.height;
    const nw = mode === 'sq' ? sw + 2 : Math.max(4, sw - 2);
    const nh = mode === 'sq' ? Math.max(4, sh - 2) : sh + 2;
    const tmp = PX.canvas(sw, sh, true), tx = tmp.getContext('2d', { willReadFrequently: true });
    tx.drawImage(src, 0, 0);
    const sd = tx.getImageData(0, 0, sw, sh).data;
    const out = PX.canvas(nw, nh), ox = out.getContext('2d'), od = ox.createImageData(nw, nh), dd = od.data;
    for (let y = 0; y < nh; y++) {
      const sy = Math.floor(y * sh / nh) * sw;
      for (let x = 0; x < nw; x++) {
        const si = (sy + Math.floor(x * sw / nw)) * 4, di = (y * nw + x) * 4;
        dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = sd[si + 3];
      }
    }
    ox.putImageData(od, 0, 0);
    if (!slot) { slot = {}; _tsRes.set(src, slot); }
    slot[mode] = out;
    return out;
  }

  function Tsypa() {
    let m, cols, passed, started, dead, scroll, nextGold, nextShield, sayCD, talkT;
    let grazeStreak = 0, shield = false, streakPopT = 0, sp = mkSpring(), bAcc = 0;
    let colSeq = 0, trail = [], trailT = 0, flapCd = 0, headwindT = 0, cheepsModeIdx = 0;
    const BX = 56;
    const playH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const floorY = () => { const ph = playH(); return ph - (ph > RH ? 20 : 10); };
    const cheepsOn = () => !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
    const chirp = () => {
      if (M.quiet || dead || cheepsOn()) return;
      const pool = (DATA.LINES && DATA.LINES.g_tsypa) || ['Клюк-клюк!', 'Клюк-клюк, я птичка!'];
      const line = pick(pool);
      talkT = 0.75;
      flt(m.x - 10, Math.max(66, m.y - 26), line);
      if (typeof AUDIO !== 'undefined' && AUDIO.say) AUDIO.say(line, { mood: 'happy' });
    };

    const g = {
      snapY: 120,
      init(L) {
        const mid = Math.round(playH() * 0.46);
        m = { y: mid, vy: 0, flap: 0, x: BX, grounded: false, inv: 0, wingT: 0 };
        sp = mkSpring();
        cols = [];
        passed = 0;
        started = false;
        dead = false;
        scroll = 0;
        nextGold = 4;
        nextShield = 11;
        sayCD = rnd(1.8, 3.2);
        talkT = 0;
        grazeStreak = 0;
        streakPopT = 0;
        shield = false;
        bAcc = 0;
        colSeq = 0;
        trail = [];
        trailT = 0;
        flapCd = 0;
        headwindT = 0;
        api.prog(0);
        tip('Тапни, чтобы подлететь!');
      },
      onLevel(L) { if (L > 1 && L % 2 === 1) api.heal(); },
      demo() {
        tip(null);
        started = true;
        m.y = 148;
        m.vy = -195;
        m.flap = 0.2;
        cols.push(mkCol(148, 152, 88));
      },
      get cols() { return cols; },
      st: () => ({ x: m.x, y: m.y, vy: m.vy, inv: m.inv, dead, started, passed, hearts: api.hearts }),
      cheepsOpts() {
        const next = cols.find((c) => c.x >= m.x - 10);
        return { gapY: next ? Math.round(next.cy) : Math.round(playH() * 0.5) };
      },
      cheepsAnchor() {
        const nc = cols.find((c) => !c.passed && c.x >= 96 && c.x <= RW + 10);
        return nc ? { x: Math.round(nc.x), y: Math.round(nc.cy - nc.gap / 2 - 4) } : { x: 140, y: 120 };
      },
      cheepsApply(ev) {
        tip(null);
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        const ph = playH(), fy = floorY(), topCap = ph > RH ? 60 : 34;
        const nc = cols.find((c) => !c.passed && c.x >= 110 && c.x <= RW + 10);
        if (mode === 1) {
          const gy = nc ? Math.round(nc.cy) : Math.round(ph * 0.5);
          return { pawTarget: { x: 152, y: gy } };
        }
        if (mode === 2) {
          headwindT = 1.6;
          api.stars(m.x + 14, m.y, '#9aff66', 4);
          if (!M.quiet) flt(clamp(m.x + 6, 36, 144), Math.max(66, m.y - 26), 'ВЕТЕР!');
          return { pawTarget: { x: 140, y: Math.round(m.y) }, handledHazards: true };
        }
        if (started && !dead && nc) {
          const lo = topCap + 14 + nc.gap / 2, hi = fy - 18 - nc.gap / 2;
          const want = clamp(m.y + (Math.random() < 0.5 ? -20 : 20), lo, hi);
          const diff = clamp(want - nc.cy, -18, 18);
          nc.nudgeT = 0.26; nc.nudgeVy = diff / 0.26;
          api.stars(nc.x, nc.cy - nc.gap / 2, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(nc.x), y: Math.round(nc.cy - nc.gap / 2 - 4) }, handledHazards: true };
        }
        return { pawTarget: { x: 140, y: 120 }, handledHazards: true };
      },
      cheepsBonked() {
        if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.clearHazards) CHEEPS.mg.clearHazards();
        headwindT = 0;
        if (!shield) {
          shield = true;
          api.ring(m.x, m.y, 4, 22, '#88f6ff', 0.34);
          api.stars(m.x, m.y, '#72f4ff', 8);
          if (!M.quiet) flt(clamp(m.x + 8, 32, 148), Math.max(66, m.y - 22), 'Щит!');
        } else {
          api.bonus(1, m.x, m.y - 14);
          api.popnum(m.x, m.y - 18, '+1', '#ffe066', 0.55);
        }
      },
      update(dt) {
        const L = api.level, f = GAME.fat(), ph = playH(), fy = floorY();
        const topCap = ph > RH ? 60 : 34;
        gSpring(sp, 1, 1, 0, dt);
        if (flapCd > 0) flapCd = Math.max(0, flapCd - dt);
        if (headwindT > 0) headwindT = Math.max(0, headwindT - dt);
        if (streakPopT > 0) streakPopT = Math.max(0, streakPopT - dt);
        if (!started) {
          m.y = Math.round(ph * 0.46) + Math.sin(M.gT * 3) * 4;
          m.wingT += dt * 7;
          return;
        }
        const gr = 620 * (1 + 0.25 * f) * (headwindT > 0 ? 1.08 : 1), BSTEP = 1 / 120;
        if (!m.grounded) {
          bAcc = Math.min(0.1, bAcc + dt);
          while (bAcc >= BSTEP) {
            bAcc -= BSTEP;
            m.vy = Math.min(330, m.vy + gr * BSTEP);
            m.y += m.vy * BSTEP;
          }
        }
        if (m.flap > 0) {
          m.flap -= dt;
          m.wingT += dt * 20;
        } else {
          m.wingT += dt * (m.vy > 90 ? 4 : 9);
        }
        if (talkT > 0) talkT -= dt;
        if (dead) {
          if (!m.grounded) {
            m.x -= 10 * dt;
            if (m.y >= fy - 9) {
              m.y = fy - 9; m.vy = 0; m.grounded = true;
              gSquish(sp, 1.28, 0.74);
              api.dust(m.x, fy, '#8a5a34', 5);
            }
          }
          return;
        }
        if (m.inv > 0) m.inv = Math.max(0, m.inv - dt);
        sayCD -= dt;
        if (sayCD <= 0) { chirp(); sayCD = rnd(4.0, 6.8); }
        const speed = Math.min(142, 76 + 22 * Math.sqrt(Math.max(0, L - 1)));
        scroll += speed * dt;
        // Update trailing wind-stream ribbon behind Monkey-Tsypa
        trailT += dt;
        if (trailT >= 0.03) {
          trailT = 0;
          trail.unshift({ x: m.x - 12, y: m.y + 1, f: m.flap > 0 });
          if (trail.length > 8) trail.length = 8;
        }
        for (let ti = 0; ti < trail.length; ti++) trail[ti].x -= speed * dt * 0.92;
        for (const c of cols) {
          c.x -= speed * dt;
          if (c.vy) {
            c.cy += c.vy * dt;
            const lo = topCap + 14 + c.gap / 2, hi = fy - 18 - c.gap / 2;
            if (c.cy < lo) { c.cy = lo; c.vy = Math.abs(c.vy); }
            else if (c.cy > hi) { c.cy = hi; c.vy = -Math.abs(c.vy); }
          }
          if (c.nudgeT > 0) {
            c.nudgeT = Math.max(0, c.nudgeT - dt);
            const lo = topCap + 14 + c.gap / 2, hi = fy - 18 - c.gap / 2;
            c.cy = clamp(c.cy + c.nudgeVy * dt, lo, hi);
          }
        }
        { let w = 0; for (let i = 0; i < cols.length; i++) if (cols[i].x > -30) cols[w++] = cols[i]; cols.length = w; }
        const spacing = Math.max(96, 116 - 6.5 * Math.sqrt(Math.max(0, L - 1)));
        const last = cols[cols.length - 1];
        if (!last || last.x < RW + 20 - spacing) {
          const e = easeOf('tsypa');
          const gap = (Math.max(66, 94 - 9.5 * Math.sqrt(Math.max(0, L - 1))) + 5 * f) * (1 + e * 0.5);
          const prev = last ? last.cy : Math.round(ph * 0.48);
          const dtCol = spacing / speed;
          const maxDelta = Math.min(72, Math.max(46, Math.round(dtCol * 84)));
          const cy = clamp(prev + rnd(-1, 1) * maxDelta, topCap + 14 + gap / 2, fy - 18 - gap / 2);
          const c = mkCol(RW + 24, cy, gap);
          if (L >= 2 && Math.random() < Math.min(0.5, 0.16 * (L - 1))) {
            c.vy = (Math.random() < 0.5 ? -1 : 1) * Math.min(36, 14 + 6.5 * Math.sqrt(Math.max(0, L - 1))) * (1 - e * 0.7);
          }
          if (--nextGold <= 0) {
            c.gold = 1;
            nextGold = Math.round(rnd(5, 8));
          } else if (!shield && --nextShield <= 0) {
            c.shield = 1;
            nextShield = Math.round(rnd(12, 17));
          }
          cols.push(c);
        }

        const rx = 10.5, ry = 8.5;
        for (const c of cols) {
          if (!c.passed && c.x + 12 < m.x) {
            c.passed = true;
            passed++;
            if (Math.abs(m.y - c.cy) < c.gap * 0.24) {
              grazeStreak++;
              streakPopT = 0.35;
              snd('spLoot', Math.min(8, grazeStreak + 2));
              api.stars(c.x + 6, Math.round(m.y), '#ffe066', 7);
              api.ring(m.x, m.y, 4, 20, '#ffd23a', 0.3);
              const bonusHit = grazeStreak > 0 && grazeStreak % 3 === 0;
              api.popnum(m.x, m.y - 14, bonusHit ? '+1!' : '×' + grazeStreak + '!', '#ffe066', 0.58);
              if (!cheepsOn()) flt(clamp(m.x + 10, 32, 148), Math.max(playH() > RH ? 76 : 46, m.y - 24), bonusHit ? 'Ровно! +1' : 'Ровно!');
              if (bonusHit) api.bonus(1);
            } else {
              grazeStreak = 0;
              snd('pop');
              api.stars(c.x + 6, clamp(m.y, c.cy - c.gap * 0.35, c.cy + c.gap * 0.35), '#a8f498', 4);
              api.ring(m.x, m.y, 3, 14, '#fff6c0', 0.24);
            }
            api.prog((passed % 10) / 10);
            if (passed % 10 === 0) api.levelUp();
          }

          // Floating Golden Banana Ring (+2 risk bonus!)
          if (c.gold && Math.abs(c.x - m.x) < 17 && Math.abs(c.cy - m.y) < 19) {
            c.gold = 0;
            gSquish(sp, 0.85, 1.2);
            snd('spLoot', 5);
            api.bonus(2, c.x, c.cy - 12);
            api.popnum(c.x, c.cy - 18, '+2!', '#ffe458', 0.65);
            api.stars(c.x, c.cy, '#ffd23a', 9);
            api.ring(c.x, c.cy, 4, 20, '#ffe066', 0.34);
          }

          // Bubble Shield pickup (absorbs 1 graze!)
          if (c.shield && Math.abs(c.x - m.x) < 17 && Math.abs(c.cy - m.y) < 19) {
            c.shield = 0;
            shield = true;
            gSquish(sp, 1.15, 0.88);
            snd('spLoot', 4);
            api.stars(c.x, c.cy, '#72f4ff', 8);
            api.ring(c.x, c.cy, 4, 20, '#88f6ff', 0.34);
            if (!cheepsOn()) flt(clamp(m.x + 8, 32, 148), Math.max(playH() > RH ? 76 : 46, m.y - 22), 'Щит!');
          }

          const x0 = c.x - 10, x1 = c.x + 10, top = c.cy - c.gap / 2, bot = c.cy + c.gap / 2;
          const hitBox = (ry0, ry1) => m.x + rx > x0 + 2 && m.x - rx < x1 - 2 && m.y + ry > ry0 && m.y - ry < ry1;
          if (m.inv <= 0 && (hitBox(-50, top - 1) || hitBox(bot + 1, ph))) {
            crash('col', c);
            break;
          }
        }
        if (m.y + ry > fy) {
          if (m.inv <= 0) crash('floor');
          else { m.y = fy - ry; m.vy = Math.min(m.vy, -170); m.flap = 0.16; }
        }
        if (!M.quiet && !dead && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.hypot(h.x - m.x, h.y - m.y) < 13) {
              CHEEPS.mg.hitHazard(i);
              if (m.inv <= 0) crash('booger');
              break;
            }
          }
        }
        if (m.y - ry < topCap) {
          m.y = topCap + ry;
          if (m.vy < -40) fx.spawn('puff', m.x, topCap, { c: '#ffffff', r0: 1.5, r1: 4, vx: -14, vy: 8, life: 0.25 });
          m.vy = Math.max(0, m.vy);
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        const gndH = ch > RH ? 20 : 10, gOff = gndH - 10;
        const sunY = ch > RH ? 76 : 48;
        const safeLvl = Math.max(1, api.level || 1);
        const biome = ((Math.floor((safeLvl - 1) / 2) % 4) + 4) % 4;
        const B = TS_BIOMES[biome];

        // 1) Sky gradient + night stars/crescent moon
        ctx.drawImage(bgTsypa(ch, biome), 0, 0);

        // 2) Sun / Moon bloom & diagonal light rays
        const fl = 0.94 + 0.06 * Math.sin(M.gT * 2.4);
        if (biome !== 3) {
          mgDiffuse(ctx, 136, sunY, 48, 38, B.sunCol, 0.24 * fl, { core: 0.36 });
          drawSunRays(ctx, ch, M.gT, B.rayCol, B.rayA);
          P.p(136, sunY, '#ffffff'); P.p(135, sunY - 1, '#fff4b8');
        } else {
          mgDiffuse(ctx, 138, sunY, 34, 28, '#9ec8ff', 0.16 * fl, { core: 0.2 });
        }

        // 3) Subtle air speed wisps + Cheeps green headwind streaks
        if (!M.quiet) {
          for (let wi = 0; wi < 3; wi++) {
            const wx = ((200 - ((scroll * 1.35 + wi * 65) % 210)) + 210) % 210 - 15;
            const wy = (ch > RH ? 88 : 72) + wi * 56;
            ctx.globalAlpha = biome === 3 ? 0.18 : 0.32;
            P.r(Math.round(wx), wy, 7, 1, '#ffffff');
          }
          if (headwindT > 0) {
            ctx.globalAlpha = clamp(headwindT / 0.4, 0.2, 0.62);
            for (let hw = 0; hw < 8; hw++) {
              const hx0 = Math.round(((RW + 24 - ((M.gT * 210 + hw * 41) % (RW + 36))) + RW + 36) % (RW + 36) - 18);
              const hy0 = (ch > RH ? 68 : 42) + ((hw * 37) % Math.max(80, ch - 110));
              P.r(hx0, hy0, 12 + (hw % 3) * 4, 1, hw % 2 ? '#88ff44' : '#c8ff88');
              if (hw % 3 === 0) P.r(hx0 + 4, hy0 + 2, 6, 1, '#72e83a');
            }
          }
          ctx.globalAlpha = 1;
        }

        // 4) Sunlit clouds (slow parallax)
        ctx.globalAlpha = biome === 3 ? 0.38 : 0.94;
        for (let k = 0; k < 4; k++) {
          const cx = ((k * 70 - scroll * 0.14) % 260 + 260) % 260 - 40;
          drawCloudBiome(P, cx, (ch > RH ? 72 : 48) + k * 28, 0.65 + (k % 2) * 0.28, B);
        }
        ctx.globalAlpha = 1;

        // 5) Distant volcanic peaks (0.22x) + gentle crater plume wisps
        const px0 = -((scroll * 0.22) % RW);
        ctx.drawImage(peaksTsypa(biome), Math.round(px0), ch - 134 - gOff);
        ctx.drawImage(peaksTsypa(biome), Math.round(px0 + RW), ch - 134 - gOff);

        // 6) Parallax tropical flocks (far chevron + near sunlit tropical birds)
        if (biome !== 3) {
          const bCol = biome === 2 ? '#442e48' : '#354a5c';
          const wCol = biome === 2 ? '#e68c64' : '#58a8c4';
          const wHi = biome === 2 ? '#ffd288' : '#ffe478';
          // Far chevron flock
          for (let bi = 0; bi < 4; bi++) {
            const bx = Math.round(((bi * 14 - scroll * 0.16 + M.gT * 10 + 180) % 220 + 220) % 220 - 20);
            const by = (ch > RH ? 64 : 42) + (bi % 2) * 5 + Math.round(Math.sin(M.gT * 3.8 + bi) * 1.5);
            const wy = (Math.floor(M.gT * 7 + bi) & 1) ? -1 : 1;
            P.p(bx - 2, by + wy, bCol); P.p(bx - 1, by, bCol); P.p(bx, by + 1, bCol); P.p(bx + 1, by, bCol); P.p(bx + 2, by + wy, bCol);
          }
          // Nearer tropical parrot/toucan flock with bright wing accents
          for (let bi = 0; bi < 3; bi++) {
            const bx = Math.round(((bi * 72 - scroll * 0.25 + M.gT * 14) % 230 + 230) % 230 - 25);
            const by = (ch > RH ? 84 : 58) + bi * 22 + Math.round(Math.sin(M.gT * 4.4 + bi * 1.5) * 2.5);
            const wy = (Math.floor(M.gT * 9 + bi) & 1) ? -2 : 1;
            P.p(bx - 3, by + wy, wCol); P.p(bx - 2, by + Math.round(wy * 0.5), wHi);
            P.p(bx - 1, by, bCol); P.p(bx, by + 1, bCol); P.p(bx + 1, by, wCol);
            P.p(bx + 2, by, wHi); P.p(bx + 3, by + wy, wCol);
          }
        } else {
          // Moonlit distant silhouette flock
          for (let bi = 0; bi < 3; bi++) {
            const bx = Math.round(((bi * 74 - scroll * 0.18 + M.gT * 12) % 220 + 220) % 220 - 20);
            const by = (ch > RH ? 76 : 52) + bi * 20 + Math.round(Math.sin(M.gT * 4.2 + bi) * 2);
            const wy = (Math.floor(M.gT * 8 + bi) & 1) ? -1 : 1;
            P.p(bx - 2, by + wy, '#4c6898'); P.p(bx - 1, by, '#202c48'); P.p(bx, by + 1, '#202c48'); P.p(bx + 1, by, '#202c48'); P.p(bx + 2, by + wy, '#4c6898');
          }
        }

        // 7) Distant Mayan sandstone aqueduct (0.34x) + rich frothy cascading waterfall
        const ax0 = -((scroll * 0.34) % RW);
        const aqY = ch - 110 - gOff;
        ctx.drawImage(aqueductTsypa(biome), Math.round(ax0), aqY);
        ctx.drawImage(aqueductTsypa(biome), Math.round(ax0 + RW), aqY);
        for (const rep of [0, RW]) {
          const wx = Math.round(ax0 + rep + 17);
          if (wx > -18 && wx < RW + 8) {
            P.r(wx, aqY + 14, 11, 47, B.waterA);
            P.vl(wx, aqY + 14, 47, B.waterB);
            P.vl(wx + 10, aqY + 14, 47, B.waterB);
            const wfPhase = Math.floor(M.gT * 16);
            // Thick tumbling white crest foam over the sandstone lip
            P.r(wx - 1, aqY + 14, 13, 3, B.waterB);
            P.hl(wx, aqY + 14, 11, '#ffffff');
            P.p(wx + (wfPhase % 4), aqY + 17, '#ffffff');
            P.p(wx + 5 + ((wfPhase + 2) % 4), aqY + 17, '#ffffff');
            // Layered cascading foam ribbons
            for (let wy = 0; wy < 40; wy += 6) {
              const fy0 = aqY + 19 + ((wy + wfPhase * 2) % 38);
              P.vl(wx + 1, fy0, 4, '#ffffff');
              P.vl(wx + 4, aqY + 19 + ((wy + wfPhase * 2 + 2) % 38), 3, B.waterB);
              P.vl(wx + 6, aqY + 19 + ((wy + wfPhase * 2 + 5) % 38), 4, '#ffffff');
              P.vl(wx + 9, aqY + 19 + ((wy + wfPhase * 2 + 3) % 38), 2, B.waterB);
            }
            // Billowing splash foam & rising mist spray at waterfall base
            ctx.globalAlpha = 0.80;
            P.ell(wx + 5, aqY + 57 + (wfPhase & 1), 8, 3, B.waterB);
            P.r(wx, aqY + 55, 11, 2, '#ffffff');
            P.p(wx - 3 + (wfPhase % 3), aqY + 53 - ((wfPhase >> 1) & 1), '#ffffff');
            P.p(wx + 10 - (wfPhase % 3), aqY + 52 - (wfPhase & 1), '#ffffff');
            P.p(wx + 4, aqY + 52 - ((wfPhase + 1) & 1), B.waterB);
            ctx.globalAlpha = 1;
          }
        }

        // 8) Mid hills & foreground jungle canopy
        const hx = -((scroll * 0.48) % RW), jx = -((scroll) % RW);
        ctx.drawImage(hillsTsypa(biome), Math.round(hx), ch - 96 - gOff);
        ctx.drawImage(hillsTsypa(biome), Math.round(hx + RW), ch - 96 - gOff);
        ctx.drawImage(jungleTsypa(biome), Math.round(jx), ch - 58 - gOff);
        ctx.drawImage(jungleTsypa(biome), Math.round(jx + RW), ch - 58 - gOff);

        // 9) Mayan vine-totem pillars, shimmering gaps, banana rings & shield pickups (drawn IN FRONT of bushes!)
        for (const c of cols) drawCol(ctx, P, c, B);

        // 10) Ground soil strip + live swaying foreground grass & ferns
        const jSpr = jungleTsypa(biome);
        ctx.drawImage(jSpr, 0, 48, RW, 12, Math.round(jx), ch - gndH, RW, 12);
        ctx.drawImage(jSpr, 0, 48, RW, 12, Math.round(jx + RW), ch - gndH, RW, 12);
        for (let gi = 0; gi < 15; gi++) {
          const gx = Math.round(((gi * 13 - scroll * 1.0) % RW + RW) % RW);
          const sway = Math.round(Math.sin(M.gT * 3.4 + gi * 0.9));
          const gy = ch - gndH;
          P.p(gx, gy - 1, B.grassB);
          P.p(gx + sway, gy - 2, B.grassA);
          if (gi % 3 === 0) {
            P.p(gx - 1, gy - 1, B.bushM);
            P.p(gx + 1 + sway, gy - 3, B.grassA);
          }
        }
        if (gndH > 12) {
          P.r(0, ch - gndH + 12, RW, gndH - 12, B.soilB);
          for (let k = 0; k < 14; k++) {
            P.p((k * 17 + Math.round(jx + RW)) % RW, ch - gndH + 14 + (k % 4), B.soilA);
          }
        }

        // 11) Night fireflies (drifting golden-mint sparks)
        if (biome === 3) {
          for (let fi = 0; fi < 10; fi++) {
            const fx0 = ((fi * 29 + M.gT * (fi % 2 ? 10 : -8) - scroll * 0.25) % RW + RW) % RW;
            const fy0 = ch - 30 - gOff - ((fi * 23) % 130) + Math.sin(M.gT * 2.6 + fi) * 7;
            const pulse = 0.35 + 0.65 * Math.abs(Math.sin(M.gT * 3.2 + fi * 1.3));
            ctx.globalAlpha = pulse;
            P.p(Math.round(fx0), Math.round(fy0), fi % 3 === 0 ? '#98ffd0' : '#ffe868');
            if (pulse > 0.72) {
              ctx.globalAlpha = pulse * 0.35;
              P.r(Math.round(fx0) - 1, Math.round(fy0) - 1, 3, 3, fi % 3 === 0 ? '#68f0b8' : '#ffd848');
            }
          }
          ctx.globalAlpha = 1;
        }

        // 12) Subtle trailing wind-stream ribbon + hero backlight glow
        if (!dead && started && trail.length > 1) {
          const ribbonCol = grazeStreak >= 3 ? '#ffe878' : (biome === 3 ? '#b8f4ff' : '#fffaf0');
          for (let ti = 1; ti < trail.length; ti++) {
            const p0 = trail[ti - 1], p1 = trail[ti];
            const fade = (1 - ti / trail.length) * (p0.f ? 0.58 : 0.32);
            ctx.globalAlpha = fade;
            const tx = Math.round((p0.x + p1.x) * 0.5), ty = Math.round((p0.y + p1.y) * 0.5);
            const w = ti < 3 ? 4 : 2;
            const h = ti < 2 && p0.f ? 2 : 1;
            P.r(tx - 1, ty, w, h, ribbonCol);
          }
          ctx.globalAlpha = 1;
        }
        mgDiffuse(ctx, m.x, m.y, 22, 19, biome === 3 ? '#c8f0ff' : '#fff6d0', biome === 3 ? 0.25 : 0.21);

        // 13) Monkey-Tsypa hero sprite (4-frame wingbeat + climb/glide/dive/dead + integer squash/stretch)
        const tPose = dead ? 'dead' : (m.flap > 0 || m.vy < -70 || talkT > 0) ? 'climb' : m.vy > 105 ? 'dive' : 'glide';
        const wFrame = dead ? 3 : (Math.floor(m.wingT) & 3);
        const baseSpr = tsypaHeroSpr(tPose, wFrame);
        const sqMode = sp.sy <= 0.88 ? 'sq' : sp.sy >= 1.12 ? 'st' : null;
        const spr = sqMode ? tsResamp(baseSpr, sqMode) : baseSpr;

        if (!dead && m.flap > 0) {
          ctx.globalAlpha = 0.6;
          P.r(Math.round(m.x - 18), Math.round(m.y + 4), 6, 1, '#fffaf0');
          P.r(Math.round(m.x - 22), Math.round(m.y + 7), 4, 1, '#e8f6ff');
          ctx.globalAlpha = 1;
        }
        const blinkInv = m.inv > 0 && !dead && (Math.floor(M.gT * 14) & 1);
        if (blinkInv) { ctx.save(); ctx.globalAlpha = 0.45; }
        const ky = clamp(Math.round((1 - sp.sy) * 6), -2, 2);
        const kx = clamp(Math.round((1 - sp.sx) * 4), -1, 1);
        ctx.drawImage(spr, Math.round(m.x + kx - spr.width / 2), Math.round(m.y + ky - spr.height / 2));
        if (blinkInv) ctx.restore();

        // 14) Active Bubble Shield around Tsypa
        if (shield && !dead) {
          const sr = 17 + (Math.sin(M.gT * 5) > 0.3 ? 1 : 0);
          mgDiffuse(ctx, m.x, m.y, sr + 4, sr + 3, '#68f0ff', 0.22);
          ctx.save();
          ctx.strokeStyle = '#9cf8ff';
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.78 + 0.18 * Math.sin(M.gT * 6);
          ctx.beginPath();
          ctx.arc(Math.round(m.x), Math.round(m.y), sr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          // Crisp top-left specular glint
          P.p(Math.round(m.x - sr * 0.55), Math.round(m.y - sr * 0.55), '#ffffff');
          P.p(Math.round(m.x - sr * 0.42), Math.round(m.y - sr * 0.68), '#e0fcff');
        }

        // 15) Live streak badge (`×N`) when on a center-pass streak
        if (!dead && grazeStreak >= 1 && !M.quiet) {
          const syHUD = ch > RH ? 88 : 42;
          const pulse = streakPopT > 0 ? '#ffffff' : '#ffe066';
          if (pxText) {
            pxText(P, '×' + grazeStreak, 14, syHUD, '#1a1220', 'left');
            pxText(P, '×' + grazeStreak, 13, syHUD - 1, pulse, 'left');
          }
        }
      },
      down() {
        if (dead || flapCd > 0) return;
        flapCd = 0.045;
        if (!started) tip(null);
        started = true;
        m.vy = -205 * (1 + 0.08 * GAME.fat());
        m.flap = 0.22;
        m.wingT = 0; // Snap to upstroke peak into fast downbeat for punchy wing anticipation!
        snd('flap');
        gSquish(sp, 1.20, 0.82);
        api.ring(m.x - 4, m.y + 8, 2, 10, '#fff4d4', 0.22, 0.55);
        // Feather puff particles on every flap!
        for (let k = 0; k < 4; k++) {
          const fc = k % 2 === 0 ? '#fff6dc' : '#f4ca6e';
          fx.spawn('puff', m.x - 10 + rnd(-4, 4), m.y + 6 + rnd(-3, 4), {
            c: fc, r0: 1.2, r1: 3.2, vx: -22 + rnd(-10, 4), vy: 14 + rnd(-4, 10), life: 0.32,
          });
        }
        fx.spawn('leaf', m.x - 8, m.y + 4, {
          c: '#fff6d8', vx: -34 + rnd(-8, 6), vy: rnd(-8, 12), g: 30, drag: 1.8, wob: 6, life: 0.42,
        });
      },
      key(k, d) {
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter')) g.down();
      },
    };

    function mkCol(x, cy, gap = 88) {
      return { x, cy, gap, passed: false, vy: 0, id: colSeq++ };
    }

    function crash(why, col) {
      if (dead || m.inv > 0) return;

      // Bubble shield absorbs 1 graze without losing a heart!
      if (shield) {
        shield = false;
        m.inv = 1.1;
        gSquish(sp, 1.24, 0.78);
        snd('pop');
        api.hitStop(0.03);
        api.shake(3);
        api.ring(m.x, m.y, 4, 24, '#88f8ff', 0.32);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          fx.spawn('puff', m.x, m.y, {
            c: k % 2 === 0 ? '#c8f8ff' : '#58e4ff',
            r0: 1.5, r1: 3.0, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42, life: 0.35,
          });
        }
        const ph = playH(), fy = floorY(), topCap = ph > RH ? 60 : 34;
        if (why === 'floor') { m.y = fy - 12; m.vy = -215; }
        else if (col) {
          const safeY = clamp(col.cy, topCap + 20, fy - 24);
          m.y = m.y + (safeY - m.y) * 0.48;
          m.vy = m.y > safeY ? -155 : 45;
        } else { m.vy = -135; }
        m.flap = 0.22; bAcc = 0;
        return;
      }

      grazeStreak = 0;
      const died = api.hurt();
      gSquish(sp, 1.32, 0.70);
      for (let k = 0; k < (died ? 10 : 6); k++) {
        const a = rnd(0, Math.PI * 2);
        fx.spawn('leaf', m.x, m.y, {
          c: k % 3 === 0 ? '#fff4d4' : k % 2 ? '#f4c868' : '#d8c8bc',
          vx: Math.cos(a) * rnd(30, 75), vy: Math.sin(a) * rnd(25, 65) - 18,
          g: 55, drag: 1.5, wob: 7, life: rnd(0.55, 1.0),
        });
      }
      fx.spawn('ring', m.x, m.y, { r0: 4, r1: 16, life: 0.3 });
      if (died) {
        dead = true;
        if (AUDIO.hush) AUDIO.hush();
        snd('pop');
        api.hitStop(0.05);
        api.shake(6);
        m.vy = -60;
        return;
      }
      m.inv = 1.45;
      const ph = playH(), fy = floorY(), topCap = ph > RH ? 60 : 34;
      if (why === 'floor') { m.y = fy - 12; m.vy = -215; }
      else if (col) {
        const safeY = clamp(col.cy, topCap + 20, fy - 24);
        m.y = m.y + (safeY - m.y) * 0.45;
        m.vy = m.y > safeY ? -155 : 45;
      } else { m.vy = -135; }
      m.flap = 0.22; bAcc = 0;
    }

    function drawCol(ctx, P, c, B) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, mv = !!c.vy;
      const x = Math.round(c.x - 13), top = Math.round(c.cy - c.gap / 2), bot = Math.round(c.cy + c.gap / 2);
      const tl = mv ? thornTileMove() : thornTile(), cap = mv ? thornCapMove() : thornCap();
      const mask = mayanMaskSpr(mv), ringB = goldRingBandSpr(mv);
      const cid = c.id || 0;

      // Clean natural flight path (no vertical beam stripe cutting through the gap)

      // Vertical carved Mayan stone + wrapped vine shaft
      for (let y = top - 24; y > -24; y -= 24) ctx.drawImage(tl, x, y);
      for (let y = bot; y < ch; y += 24) ctx.drawImage(tl, x, y);

      // Sculpted varied Mayan masks & golden collar rings along columns (breaks vertical repetition!)
      const topMaskY = top - 40 - ((cid % 2) * 20);
      if (topMaskY > -20) ctx.drawImage(mask, x + 4, topMaskY);
      const topRingY = top - 22 - ((cid % 3 === 0) ? 24 : 0);
      if (topRingY > -8) ctx.drawImage(ringB, x + 2, topRingY);

      const botRingY = bot + 14 + ((cid % 2) * 10);
      if (botRingY < ch - 6) ctx.drawImage(ringB, x + 2, botRingY);
      const botMaskY = bot + 28 + (((cid + 1) % 2) * 18);
      if (botMaskY < ch - 10) ctx.drawImage(mask, x + 4, botMaskY);

      // Contact shadows + side moss tufts tucked flush against vine shaft
      ctx.save();
      ctx.globalAlpha = 0.30;
      P.r(x + 4, top - 11, 18, 3, '#0c1c10');
      P.r(x + 4, bot + 7, 18, 3, '#0c1c10');
      ctx.restore();
      P.r(x + 2, top - 18, 2, 4, '#58b448');
      P.r(x + 22, bot + 12, 2, 4, '#58b448');

      // Glowing gap-rim runes on inner stone faces
      const rPulse = Math.floor(M.gT * 4 + c.x * 0.1) & 1;
      const rCol = mv ? '#ffd858' : B.rune;
      P.r(x + 11, top - 15, 4, 2, rPulse ? '#ffffff' : rCol);
      P.r(x + 11, bot + 11, 4, 2, rPulse ? '#ffffff' : rCol);

      // Vine caps (drawn IN FRONT of bushes; preserves red thorn pixel at local (3, 1)!)
      ctx.drawImage(cap, x - 3, top - 8);
      ctx.drawImage(cap, x - 3, bot - 4);

      // Subtle pulsing golden corner-glint runes on unpassed top & bottom totem lips
      if (!c.passed) {
        const gPulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(M.gT * 4.5 + cid * 1.7));
        const gCol = gPulse > 0.78 ? '#fff8c8' : gPulse > 0.55 ? '#ffe066' : '#d8a438';
        ctx.save();
        ctx.globalAlpha = gPulse;
        // Top lip left & right corner runes
        P.r(x - 1, top + 1, 2, 2, '#d8a438'); P.p(x - 1, top + 1, gCol);
        P.r(x + 25, top + 1, 2, 2, '#d8a438'); P.p(x + 26, top + 1, gCol);
        // Bottom lip left & right corner runes (keep outer red thorn at (x, bot-3) clear!)
        P.r(x + 2, bot - 3, 2, 2, '#d8a438'); P.p(x + 2, bot - 2, gCol);
        P.r(x + 22, bot - 3, 2, 2, '#d8a438'); P.p(x + 23, bot - 2, gCol);
        ctx.restore();
      }

      // Swaying hanging blossom vines draped from top pillar caps
      for (let vi = 0; vi < 2; vi++) {
        const vx0 = vi === 0 ? x - 1 : x + 25;
        const vLen = 7 + ((cid + vi * 3) % 6);
        const sway = Math.round(Math.sin(M.gT * 2.8 + cid * 1.3 + vi * 2.1) * 1.3);
        for (let vy = 0; vy < vLen; vy++) {
          const dx = Math.round((sway * vy) / vLen);
          P.p(vx0 + dx, top + 2 + vy, vy % 3 === 0 ? '#74d658' : '#2c7e34');
        }
        const fxV = vx0 + sway, fyV = top + 2 + vLen;
        P.p(fxV, fyV, mv ? '#ffd858' : B.flower);
        P.p(fxV + (vi === 0 ? -1 : 1), fyV, '#fff6d0');
      }

      if (mv) {
        const ax = Math.round(c.x), up = c.vy < 0;
        for (const cy0 of [top - 4, bot + 1]) {
          P.r(ax - 2, cy0, 5, 3, '#18301c');
          if (up) { P.p(ax, cy0, '#fff6c0'); P.r(ax - 1, cy0 + 1, 3, 1, '#fff6c0'); }
          else { P.r(ax - 1, cy0, 3, 1, '#fff6c0'); P.p(ax, cy0 + 1, '#fff6c0'); }
        }
      }

      // Floating Golden Banana Ring (+2 risk bonus!)
      if (c.gold) {
        const gy0 = Math.round(c.cy + Math.sin(M.gT * 4.2) * 2.5);
        const f = Math.floor(M.gT * 5) & 1;
        drawGlow(ctx, c.x, gy0, 14, '#ffd84a', 0.56);
        ctx.drawImage(bananaRingSPX(f), Math.round(c.x - 9), gy0 - 9);
        if (Math.floor(M.gT * 8) % 4 === 0) ctx.drawImage(FX.G.spark, Math.round(c.x + 3), gy0 - 11);
      }

      // Floating Bubble Shield pickup
      if (c.shield) {
        const sy0 = Math.round(c.cy + Math.sin(M.gT * 3.8 + 1.5) * 2.5);
        const f = Math.floor(M.gT * 4) & 1;
        drawGlow(ctx, c.x, sy0, 13, '#58e4ff', 0.52);
        ctx.drawImage(shieldPickupSPX(f), Math.round(c.x - 8), sy0 - 8);
      }
    }

    return g;
  }

  return Tsypa;
});
