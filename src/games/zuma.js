'use strict';
MINI.register('zuma', (M) => {
  const { RW, RH, pick, rnd, clamp, once, SPX, IT, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, pxText, api } = M;

  const ORB_D = 12.2;
  const ORB_R = 6;
  const PROJ_SPD = 360;
  const HIT_R = 11.0;
  const COIN_R = 9.5;
  const CX = 90;

  // 4 Mesoamerican temple biomes (saint11 hue-shifted ramps: warm key / cool indigo-slate crevices / rim)
  const BIOMES = [
    { // 0: Crimson Mayan Sun Temple
      name: 'SUN',
      bg: '#1c0c14',
      stoneA: '#542228',
      stoneB: '#3e1820',
      stoneC: '#4a1d26',
      stoneHi: '#9e543c',
      stoneSh: '#160912',
      mossDk: '#244a34',
      mossHi: '#4a8a52',
      accent: '#e4ad42',
      goldHi: '#fff0a8',
      goldSh: '#8a5818',
      grooveIn: '#11060c',
      grooveMid: '#240f18',
      grooveRim: '#a8643c',
      grooveSpec: '#d48a54',
      stud: '#f2c454',
      keyCol: '#ff9a38',
      keyAlpha: 0.19,
      rimCol: '#ffd080',
      brazierFlame: '#ffae34',
      uiBg: '#4c1d20',
      uiHi: '#8f4736',
    },
    { // 1: Emerald Jungle Ruins
      name: 'JUNGLE',
      bg: '#0d1e1c',
      stoneA: '#24483a',
      stoneB: '#18342c',
      stoneC: '#1f3e34',
      stoneHi: '#62a068',
      stoneSh: '#0b1618',
      mossDk: '#1e5e32',
      mossHi: '#58b454',
      accent: '#dec854',
      goldHi: '#fff6b8',
      goldSh: '#7c641c',
      grooveIn: '#071212',
      grooveMid: '#122622',
      grooveRim: '#5ca46e',
      grooveSpec: '#8ed088',
      stud: '#f0dc6c',
      keyCol: '#ffd966',
      keyAlpha: 0.17,
      rimCol: '#98e088',
      brazierFlame: '#ffcf4c',
      uiBg: '#1e3c2e',
      uiHi: '#538e5c',
    },
    { // 2: Obsidian Gold Sanctum
      name: 'SANCTUM',
      bg: '#100e18',
      stoneA: '#282436',
      stoneB: '#1c1828',
      stoneC: '#221f30',
      stoneHi: '#886a42',
      stoneSh: '#0a0812',
      mossDk: '#383022',
      mossHi: '#8a6c30',
      accent: '#f5c242',
      goldHi: '#fff2a4',
      goldSh: '#7a4f12',
      grooveIn: '#07060c',
      grooveMid: '#151220',
      grooveRim: '#c89638',
      grooveSpec: '#f0be58',
      stud: '#ffda62',
      keyCol: '#ff7a28',
      keyAlpha: 0.21,
      rimCol: '#ffba52',
      brazierFlame: '#ff8a2b',
      uiBg: '#231f2a',
      uiHi: '#a47832',
    },
    { // 3: Sapphire Star Shrine
      name: 'STAR',
      bg: '#0c1224',
      stoneA: '#1e2e54',
      stoneB: '#141e3a',
      stoneC: '#1a2748',
      stoneHi: '#5280b8',
      stoneSh: '#080c1a',
      mossDk: '#18425e',
      mossHi: '#4ad0e8',
      accent: '#6ae8ff',
      goldHi: '#d8fbff',
      goldSh: '#22608a',
      grooveIn: '#060a16',
      grooveMid: '#111c36',
      grooveRim: '#4aa6d6',
      grooveSpec: '#82d8ff',
      stud: '#8cf4ff',
      keyCol: '#52d8ff',
      keyAlpha: 0.17,
      rimCol: '#8cecff',
      brazierFlame: '#5ce4ff',
      uiBg: '#1b2848',
      uiHi: '#4c94c4',
    },
  ];

  // 5 vivid colorblind-safe Aztec marble colors
  const ORB_PAL = [
    { name: 'ruby', base: '#e83238', hi: '#ff9ca0', mid: '#c01c24', sh: '#6c0d14', emb: '#fff0d0' },
    { name: 'emerald', base: '#26c456', hi: '#9affb2', mid: '#148e3b', sh: '#0a4820', emb: '#f0ffe0' },
    { name: 'sapphire', base: '#2c88f4', hi: '#9cd0ff', mid: '#165cb8', sh: '#0c2c66', emb: '#e8f8ff' },
    { name: 'gold', base: '#f8c824', hi: '#fff4a8', mid: '#c88e0e', sh: '#6e4606', emb: '#fffde8' },
    { name: 'amethyst', base: '#b248f0', hi: '#e6b2ff', mid: '#7c20b8', sh: '#3e0c62', emb: '#fce8ff' },
  ];

  // 4 distinct portrait-native tracks in offsets relative to pedestal (CX, cy)
  // Every control point keeps generous clearance (>= 32px) from (0, 0)
  const TRACK_DEFS = [
    // Track 0: Outer-to-Inner Mayan Spiral
    [
      [-74, -126], [-20, -130], [42, -124], [70, -96],
      [72, -26], [70, 56], [56, 98], [0, 106],
      [-58, 96], [-72, 46], [-72, -32], [-62, -80],
      [-14, -92], [36, -78], [46, -24], [44, 34],
      [26, 66], [-18, 68], [-44, 42], [-44, -18],
      [-24, -56],
    ],
    // Track 1: Double-S Serpentine Canyon
    [
      [-72, -122], [-18, -126], [42, -122], [72, -104],
      [70, -76], [20, -68], [-38, -68], [-68, -48],
      [-72, 2], [-70, 58], [-58, 96], [0, 104],
      [58, 96], [72, 64], [52, 46], [8, 52],
      [-32, 50], [-48, 22],
    ],
    // Track 2: Twin-Sanctuary Loop
    [
      [70, -122], [72, -52], [72, 24], [64, 92],
      [14, 106], [-44, 98], [-72, 62], [-72, -14],
      [-68, -94], [-34, -124], [24, -118], [48, -76],
      [48, -6], [46, 52], [18, 70], [-26, 62],
      [-44, 24], [-42, -38], [-24, -68],
    ],
    // Track 3: Grand Double-Coil Fortress
    [
      [-68, 104], [-72, 28], [-72, -52], [-62, -114],
      [0, -128], [62, -114], [72, -50], [72, 30],
      [62, 94], [4, 104], [-36, 94], [-46, 50],
      [-46, -24], [-38, -76], [6, -88], [42, -72],
      [46, -18], [42, 42], [20, 62], [20, 38],
    ],
  ];

  // ---------- Cached SPX Sprites ----------
  function biomeAt(idx) {
    const n = BIOMES.length;
    return BIOMES[((idx % n) + n) % n];
  }

  function orbSpr(colIdx, rollFrame) {
    const rf = ((rollFrame % 6) + 6) % 6;
    return once('zuma_orb6_' + colIdx + '_' + rf, () => {
      const p = ORB_PAL[colIdx] || ORB_PAL[0];
      return SPX(12, 12, (a) => {
        const m = a.mat('zorb_' + colIdx, p.base, 0, { spec: 0.44, specPow: 16, rim: 0.20 });
        a.ell(6, 6, 5.2, 5.2, IT, m);
      }, (d) => {
        // Rolling Mayan stone band & emblem locked to roll phase
        const phase = (rf / 6) * Math.PI * 2;
        const sh = Math.sin(phase) * 2.2;
        const sy = Math.cos(phase) * 1.1;
        const ex = Math.round(6 + sh);
        const ey = Math.round(6 + sy);
        const e = p.emb;
        const dk = p.sh;

        // Subtle rolling equatorial sheen arc inside the orb
        const glY = clamp(Math.round(3 + ((rf + 1) % 6) * 1.1), 2, 9);
        d.hline(clamp(ex - 2, 2, 9), clamp(ex + 2, 2, 9), glY, p.mid);

        if (colIdx === 0) {
          // Diamond flame emblem
          d.px(ex, ey - 2, e);
          d.px(ex - 1, ey - 1, e); d.px(ex, ey - 1, p.hi); d.px(ex + 1, ey - 1, e);
          d.px(ex - 2, ey, e); d.px(ex - 1, ey, e); d.px(ex + 1, ey, e); d.px(ex + 2, ey, e);
          d.px(ex - 1, ey + 1, e); d.px(ex, ey + 1, e); d.px(ex + 1, ey + 1, e);
          d.px(ex, ey + 2, e);
        } else if (colIdx === 1) {
          // Jade leaf emblem
          d.px(ex, ey - 2, e); d.px(ex + 1, ey - 2, e);
          d.px(ex - 1, ey - 1, e); d.px(ex, ey - 1, p.hi); d.px(ex + 1, ey - 1, e);
          d.px(ex - 1, ey, e); d.px(ex, ey, dk); d.px(ex + 1, ey, e);
          d.px(ex - 1, ey + 1, e); d.px(ex, ey + 1, e);
          d.px(ex - 2, ey + 2, e);
        } else if (colIdx === 2) {
          // Water wave emblem
          d.hline(ex - 2, ex - 1, ey - 1, e); d.px(ex + 1, ey - 1, e); d.px(ex + 2, ey - 1, e);
          d.hline(ex - 1, ex + 1, ey, p.hi);
          d.px(ex - 2, ey + 1, e); d.hline(ex, ex + 2, ey + 1, e);
        } else if (colIdx === 3) {
          // Sunburst emblem
          d.px(ex, ey - 2, e); d.px(ex, ey + 2, e);
          d.px(ex - 2, ey, e); d.px(ex + 2, ey, e);
          d.px(ex - 1, ey - 1, p.hi); d.px(ex + 1, ey - 1, e);
          d.px(ex - 1, ey + 1, e); d.px(ex + 1, ey + 1, e);
          d.px(ex, ey, dk);
        } else {
          // 4-point star emblem
          d.px(ex, ey - 2, e); d.px(ex, ey - 1, e);
          d.hline(ex - 2, ex + 2, ey, e);
          d.px(ex, ey + 1, e); d.px(ex, ey + 2, e);
          d.px(ex, ey, '#ffffff');
        }
        // Locked top-left key specular highlight + rolling glints
        d.px(3, 2, '#ffffff');
        d.px(4, 2, rf < 3 ? '#ffffff' : p.hi);
        d.px(2, 3, '#ffffff');
        d.px(3, 3, p.hi);
        // Subtle rolling secondary rim glint on bottom-right
        if (rf === 1 || rf === 2) { d.px(8, 8, p.hi); d.px(9, 7, p.hi); }
        else if (rf === 4 || rf === 5) { d.px(7, 9, p.mid); d.px(8, 8, p.mid); }
      });
    });
  }

  function skullSpr(jawState, biomeIdx) {
    return once('zuma_skull_' + jawState + '_' + biomeIdx, () => {
      const st = jawState === 'wide' ? 2 : jawState === 'half' ? 1 : 0;
      const b = biomeAt(biomeIdx);
      return SPX(28, 28, (a) => {
        const stone = a.mat('zsk_' + biomeIdx, '#c8a658', 1, { spec: 0.24, rim: 0.16 });
        const dark = a.mat('zskd_' + biomeIdx, '#4e3c24', 1, { rim: 0.06 });
        const gold = a.mat('zskg', '#f0c048', 0, { spec: 0.42, specPow: 16, rim: 0.22 });
        // Back carved collar
        a.ell(14, 14, 12.4, 11.6, IT, dark);
        // Crown & cheek headdress
        a.box(4, 3, 24, 8, IT, gold);
        a.box(8, 1, 20, 4, IT, gold);
        a.ell(14, 10.5, 9.2, 7.6, IT, stone);
        // Lower jaw shifts down based on danger state
        const jawY = 19 + st * 2;
        a.rbox(7, jawY - 2, 21, Math.min(27, jawY + 4), 2, IT, stone);
        // Side ear plugs
        a.ell(4.5, 13, 2.3, 3.2, IT, gold);
        a.ell(23.5, 13, 2.3, 3.2, IT, gold);
      }, (d) => {
        // Crown bevel highlight
        d.hline(9, 18, 2, '#fff6c4');
        // Dark or fiery maw opening
        const mawTop = 15;
        const mawBot = 17 + st * 3;
        for (let y = mawTop; y <= Math.min(24, mawBot); y++) {
          d.hline(9, 18, y, st === 2 && y >= mawTop + 1 && y <= mawBot - 1 ? '#ff3a18' : st === 1 && y === mawTop + 1 ? '#4a120a' : '#14060a');
        }
        if (st === 2) {
          d.hline(10, 17, mawTop + 2, '#ffae34');
          d.hline(12, 15, mawTop + 2, '#fff4b0');
        }
        // Upper teeth
        for (let tx = 9; tx <= 18; tx += 3) {
          d.px(tx, mawTop, '#fff2d0');
          d.px(tx + 1, mawTop, '#e0c896');
        }
        // Lower teeth
        for (let tx = 10; tx <= 17; tx += 3) {
          d.px(tx, Math.min(24, mawBot), '#f2e0b4');
        }
        // Eyes glow brighter & redder with danger
        const eyeCol = st === 2 ? '#ff321c' : st === 1 ? '#ff9a28' : b.accent;
        const eyeCore = st === 2 ? '#fff488' : '#fffbe0';
        for (const ex of [8, 17]) {
          d.hline(ex, ex + 2, 9, '#1a0a0c');
          d.hline(ex, ex + 2, 10, eyeCol);
          d.hline(ex, ex + 2, 11, eyeCol);
          d.px(ex + 1, 10, eyeCore);
        }
        // Cheek temple glyphs
        d.px(6, 12, '#6a4818'); d.px(21, 12, '#6a4818');
        // Nose cavity
        d.px(13, 13, '#1e0e0e');
        d.px(14, 13, '#1e0e0e');
        // Crown gem
        d.hline(13, 14, 4, st === 2 ? '#ff3838' : b.accent);
        d.hline(13, 14, 5, st === 2 ? '#ffa070' : '#fff6d0');
      });
    });
  }

  function pedestalSpr(biomeIdx) {
    return once('zuma_ped2_' + biomeIdx, () => {
      const b = biomeAt(biomeIdx);
      return SPX(40, 40, (a) => {
        const baseSh = a.mat('zps_' + biomeIdx, b.stoneSh, 1, { rim: 0.05 });
        const stone = a.mat('zpb_' + biomeIdx, b.stoneA, 1, { rim: 0.12 });
        const jade = a.mat('zpj_' + biomeIdx, biomeIdx === 1 ? '#2e6f52' : biomeIdx === 3 ? '#265c8a' : '#2a5e4a', 1, { spec: 0.22, rim: 0.16 });
        const gold = a.mat('zpg2', '#e8b442', 0, { spec: 0.44, specPow: 16, rim: 0.24 });
        const well = a.mat('zpw_' + biomeIdx, b.grooveIn, 1, { rim: 0.04 });
        // Outer carved shadow plinth
        a.ell(20, 21, 18.8, 18.4, IT, baseSh);
        // Sculpted golden outer turntable bezel
        a.ell(20, 20, 18.2, 17.8, IT, gold);
        // Inlaid jade circular track ring
        a.ell(20, 20, 15.8, 15.4, IT, jade);
        // Inner golden collar ring
        a.ell(20, 20, 12.6, 12.2, IT, gold);
        // Recessed dark stone sanctuary well where Abibyan stands
        a.ell(20, 20, 11.0, 10.6, IT, stone);
        a.ell(20, 20.5, 9.2, 8.8, IT, well);
      }, (d) => {
        // Golden rim top specular highlight arc
        d.hline(16, 23, 2, '#fff4be');
        d.px(14, 3, '#fff0b0'); d.px(25, 3, '#fff0b0');
        // 4 cardinal bronze rivets on the jade turntable ring
        for (const [rx, ry] of [[20, 5], [20, 34], [5, 20], [34, 20]]) {
          d.px(rx, ry, '#fff0b8');
          d.px(rx, ry + 1, b.goldSh);
        }
        // Subtle 4 diagonal notches on jade ring
        for (const [nx, ny] of [[9, 9], [30, 9], [9, 30], [30, 30]]) {
          d.px(nx, ny, b.accent);
        }
        // Soft inner well rim bevel
        d.hline(15, 24, 10, b.stoneHi);
        d.hline(15, 24, 29, b.stoneSh);
      });
    });
  }

  function archSpr(biomeIdx) {
    return once('zuma_arch_' + biomeIdx, () => {
      const b = biomeAt(biomeIdx);
      return SPX(26, 26, (a) => {
        const st = a.mat('zar_' + biomeIdx, b.stoneHi, 1, { rim: 0.14 });
        const dk = a.mat('zard_' + biomeIdx, b.stoneSh, 1);
        const gd = a.mat('zarg', '#f0c048', 0, { spec: 0.38, specPow: 16, rim: 0.20 });
        a.rbox(2, 3, 24, 24, 3, IT, st);
        a.ell(13, 14, 7.8, 8.2, IT, dk);
        a.box(4, 2, 22, 6, IT, gd);
        a.box(9, 0, 17, 4, IT, gd);
      }, (d) => {
        // Glowing gold keystone crown
        d.hline(10, 16, 1, '#fff6c4');
        d.hline(6, 19, 3, b.goldHi);
        d.px(12, 3, b.accent); d.px(13, 3, b.accent);
        // Deep shadowed tunnel portal with glowing rune sides
        for (let y = 8; y <= 20; y++) {
          d.hline(9, 16, y, '#0a0408');
        }
        d.px(8, 10, b.accent); d.px(17, 10, b.accent);
        d.px(8, 14, b.goldHi); d.px(17, 14, b.goldHi);
        d.px(8, 18, b.accent); d.px(17, 18, b.accent);
        d.hline(10, 15, 19, '#1b080c');
        // Tiny mossy corner specks
        d.px(3, 21, b.mossDk); d.px(4, 22, b.mossHi);
        d.px(22, 21, b.mossDk); d.px(21, 22, b.mossHi);
      });
    });
  }

  function brazierSpr(biomeIdx) {
    return once('zuma_brz_' + biomeIdx, () => {
      const b = biomeAt(biomeIdx);
      return SPX(14, 15, (a) => {
        const gd = a.mat('zbg', '#d8a238', 0, { spec: 0.34, rim: 0.16 });
        const dk = a.mat('zbd_' + biomeIdx, b.stoneSh, 1);
        a.box(4, 9, 10, 14, IT, dk);
        a.box(3, 12, 11, 14, IT, dk);
        a.rbox(1, 5, 13, 10, 2, IT, gd);
      }, (d) => {
        d.hline(2, 11, 6, '#fff0b8');
        d.hline(3, 10, 5, '#2b1008');
        d.hline(4, 9, 5, '#6a220c');
        d.px(5, 8, b.goldSh); d.px(8, 8, b.goldSh);
      });
    });
  }

  function bonusCoinSpr(frame) {
    const f = frame & 3;
    return once('zuma_bcoin_' + f, () => SPX(12, 12, (a) => {
      const rx = f === 0 ? 4.8 : f === 1 ? 3.5 : f === 2 ? 2.0 : 3.5;
      const gd = a.mat('zbc', '#f8c824', 0, { spec: 0.45, specPow: 16, rim: 0.2 });
      a.ell(6, 6, rx, 4.8, IT, gd);
    }, (d) => {
      d.px(6, 4, '#fffce0');
      d.px(6, 5, '#c4820a');
      d.px(6, 6, '#c4820a');
      d.px(6, 7, '#fffce0');
      if (f === 0) {
        d.px(5, 3, '#ffffff');
        d.px(4, 4, '#fff4a8');
      }
    }));
  }

  // ---------- Catmull-Rom 1px Arc-Length LUT Builder ----------
  function buildTrackLUT(trackIdx, cy, yScale) {
    const pts = TRACK_DEFS[trackIdx % TRACK_DEFS.length].map(([dx, dy]) => [CX + dx, cy + dy * yScale]);
    const n = pts.length;
    const rawX = [];
    const rawY = [];
    const rawS = [0];
    const SAMPLES = 36;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      for (let k = 0; k < SAMPLES; k++) {
        const t = k / SAMPLES;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (
          (2 * p1[0]) +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        );
        const y = 0.5 * (
          (2 * p1[1]) +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        );
        if (rawX.length > 0) {
          const prevX = rawX[rawX.length - 1];
          const prevY = rawY[rawY.length - 1];
          rawS.push(rawS[rawS.length - 1] + Math.hypot(x - prevX, y - prevY));
        }
        rawX.push(x);
        rawY.push(y);
      }
    }
    const last = pts[n - 1];
    rawS.push(rawS[rawS.length - 1] + Math.hypot(last[0] - rawX[rawX.length - 1], last[1] - rawY[rawY.length - 1]));
    rawX.push(last[0]);
    rawY.push(last[1]);

    const totalLen = Math.floor(rawS[rawS.length - 1]);
    const lutX = new Float32Array(totalLen + 1);
    const lutY = new Float32Array(totalLen + 1);
    const lutTX = new Float32Array(totalLen + 1);
    const lutTY = new Float32Array(totalLen + 1);

    let ri = 0;
    for (let s = 0; s <= totalLen; s++) {
      while (ri < rawS.length - 2 && rawS[ri + 1] < s) ri++;
      const seg = Math.max(0.0001, rawS[ri + 1] - rawS[ri]);
      const f = clamp((s - rawS[ri]) / seg, 0, 1);
      lutX[s] = rawX[ri] + (rawX[ri + 1] - rawX[ri]) * f;
      lutY[s] = rawY[ri] + (rawY[ri + 1] - rawY[ri]) * f;
    }
    for (let s = 0; s <= totalLen; s++) {
      const a = Math.max(0, s - 3);
      const b = Math.min(totalLen, s + 3);
      const dx = lutX[b] - lutX[a];
      const dy = lutY[b] - lutY[a];
      const d = Math.hypot(dx, dy) || 1;
      lutTX[s] = dx / d;
      lutTY[s] = dy / d;
    }
    return { lutX, lutY, lutTX, lutTY, len: totalLen };
  }

  // ---------- Cached Sculpted Mayan Temple Courtyard + Beveled Track Channel ----------
  function buildArenaTile(biomeIdx, trackIdx, ch, tall, lut) {
    const key = 'zuma_bg3_' + biomeIdx + '_' + trackIdx + '_' + ch + '_' + (tall ? 1 : 0);
    return once(key, () => tile(RW, ch, (P, c) => {
      const b = biomeAt(biomeIdx);
      const cy = tall ? 212 : 174;
      const yScale = tall ? 1.0 : 0.84;
      const yTop = tall ? 60 : 38;
      const yBot = tall ? ch - 48 : ch - 28;
      const courtH = yBot - yTop;

      // 1. Deep outer temple floor base
      P.r(0, 0, RW, ch, b.bg);

      // 2. Smooth recessed courtyard terrace (clean sandstone/jade/obsidian bowl — NO loud brick grid!)
      P.r(0, yTop, RW, courtH, b.stoneB);

      // Subtle low-contrast Bayer-dithered lighting gradient from center sanctuary toward outer parapet
      for (let y = yTop; y < yBot; y++) {
        for (let x = 0; x < RW; x++) {
          const dx = (x - CX) / 88;
          const dy = (y - cy) / (128 * yScale);
          const dist = Math.sqrt(dx * dx + dy * dy);
          const bayer = ((x & 1) * 2 + (y & 1) * 3) & 3;
          if (dist > 1.02) {
            if (dist > 1.18 || bayer < 2) P.p(x, y, b.stoneSh);
          } else if (dist > 0.86) {
            if (bayer === 0) P.p(x, y, b.stoneSh);
          } else if (dist < 0.72) {
            // Smooth lighter raised inner terrace ring
            if (dist < 0.56) {
              P.p(x, y, b.stoneC);
            } else if (bayer > 0) {
              P.p(x, y, b.stoneA);
            }
          }
        }
      }

      // 3. Tiered elliptical architectural depth rings around central sanctuary
      const drawEllRing = (rx, ry, colOuter, colInner, colHi) => {
        const steps = 160;
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const cs = Math.cos(a);
          const sn = Math.sin(a);
          const x = Math.round(CX + cs * rx);
          const y = Math.round(cy + sn * ry);
          if (y >= yTop + 1 && y < yBot - 1 && x >= 1 && x < RW - 1) {
            if (colOuter) P.p(x, y, colOuter);
            const ix = Math.round(CX + cs * (rx - 1));
            const iy = Math.round(cy + sn * (ry - 1));
            if (colInner) P.p(ix, iy, colInner);
            // Warm top-left architectural bevel highlight
            if (colHi && (cs * -0.6 + sn * -0.8) > 0.35) {
              P.p(x, y, colHi);
            }
          }
        }
      };

      // Outer sunken courtyard rim
      drawEllRing(82, Math.round(118 * yScale), b.stoneSh, b.stoneC, b.stoneHi);
      // Mid stepped terrace ring
      drawEllRing(62, Math.round(90 * yScale), b.stoneSh, b.stoneA, b.stoneHi);
      // Inner sanctuary bowl halo
      drawEllRing(40, Math.round(52 * yScale), b.stoneSh, b.stoneB, b.goldSh);
      drawEllRing(34, Math.round(44 * yScale), b.goldSh, b.grooveMid, b.accent);

      // Subtle filled darker sanctuary bowl right behind the central turntable
      c.save();
      c.fillStyle = b.grooveMid;
      c.globalAlpha = 0.55;
      c.beginPath();
      c.ellipse(CX, cy, 32, Math.round(30 * (tall ? 1.0 : 0.94)), 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Subtle carved golden radial compass ticks around the sanctuary bowl
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r0 = 26;
        const r1 = (i % 2 === 0) ? 33 : 29;
        for (let r = r0; r <= r1; r++) {
          const px = Math.round(CX + Math.cos(a) * r);
          const py = Math.round(cy + Math.sin(a) * r * (tall ? 1.0 : 0.94));
          P.p(px, py, i % 2 === 0 ? b.accent : b.goldSh);
        }
      }

      // Very subtle carved limestone hairline weathering specks (keeps surface organic & calm)
      for (let i = 0; i < 42; i++) {
        const h = ((i * 2654435761) ^ (biomeIdx * 83492791) ^ (trackIdx * 19349663)) >>> 0;
        const sx = 8 + (h % (RW - 16));
        const sy = yTop + 6 + ((h >> 8) % Math.max(8, courtH - 12));
        if (Math.hypot(sx - CX, sy - cy) > 36) {
          P.p(sx, sy, (h & 1) === 0 ? b.stoneSh : b.stoneHi);
        }
      }

      // 4. Soft outer vignette shadow framing the courtyard
      c.save();
      const gradL = c.createLinearGradient(0, 0, 14, 0);
      gradL.addColorStop(0, 'rgba(6,3,8,0.52)');
      gradL.addColorStop(1, 'rgba(6,3,8,0)');
      c.fillStyle = gradL;
      c.fillRect(0, yTop, 14, courtH);

      const gradR = c.createLinearGradient(RW, 0, RW - 14, 0);
      gradR.addColorStop(0, 'rgba(6,3,8,0.52)');
      gradR.addColorStop(1, 'rgba(6,3,8,0)');
      c.fillStyle = gradR;
      c.fillRect(RW - 14, yTop, 14, courtH);

      const gradT = c.createLinearGradient(0, yTop, 0, yTop + 14);
      gradT.addColorStop(0, 'rgba(6,3,8,0.48)');
      gradT.addColorStop(1, 'rgba(6,3,8,0)');
      c.fillStyle = gradT;
      c.fillRect(0, yTop, RW, 14);

      const gradB = c.createLinearGradient(0, yBot, 0, yBot - 14);
      gradB.addColorStop(0, 'rgba(6,3,8,0.48)');
      gradB.addColorStop(1, 'rgba(6,3,8,0)');
      c.fillStyle = gradB;
      c.fillRect(0, yBot - 14, RW, 14);
      c.restore();

      // 5. Carved outer temple parapet ledges with golden trim
      P.r(0, yTop - 3, RW, 3, b.stoneSh);
      P.hl(0, yTop - 2, RW, b.stoneHi);
      P.hl(0, yTop, RW, b.accent);
      P.hl(0, yTop + 1, RW, b.stoneSh);

      P.r(0, yBot + 1, RW, 3, b.stoneSh);
      P.hl(0, yBot, RW, b.accent);
      P.hl(0, yBot + 1, RW, b.goldSh);
      P.hl(0, yBot + 2, RW, b.stoneSh);

      for (let x = 14; x < RW - 14; x += 24) {
        P.r(x, yTop - 2, 8, 2, b.goldSh);
        P.hl(x + 1, yTop - 2, 6, b.goldHi);
        P.r(x, yBot + 1, 8, 2, b.goldSh);
        P.hl(x + 1, yBot + 1, 6, b.accent);
      }

      // 6. Inlaid golden corner temple ornaments
      for (const [cx0, cy0] of [[2, yTop + 3], [RW - 14, yTop + 3], [2, yBot - 13], [RW - 14, yBot - 13]]) {
        P.r(cx0, cy0, 12, 10, b.stoneSh);
        P.r(cx0 + 1, cy0 + 1, 10, 8, b.goldSh);
        P.r(cx0 + 2, cy0 + 2, 8, 6, b.accent);
        P.r(cx0 + 3, cy0 + 3, 6, 4, b.grooveIn);
        P.r(cx0 + 5, cy0 + 4, 2, 2, b.goldHi);
        P.p(cx0 + 1, cy0 + 1, b.goldHi);
        P.p(cx0 + 10, cy0 + 1, b.goldHi);
      }

      // 7. Deeply sculpted high-contrast beveled curved track channel
      const len = lut.len;
      // Pass 1: deep carved outer drop shadow
      for (let s = 0; s <= len; s += 2) {
        P.circ(Math.round(lut.lutX[s]) + 1, Math.round(lut.lutY[s]) + 2, 9, b.stoneSh);
      }
      // Pass 2: warm raised outer rim highlight (top-left bevel)
      for (let s = 0; s <= len; s += 2) {
        P.circ(Math.round(lut.lutX[s]) - 1, Math.round(lut.lutY[s]) - 1, 8, b.grooveSpec);
      }
      // Pass 3: sculpted beveled outer stone rim
      for (let s = 0; s <= len; s += 2) {
        P.circ(Math.round(lut.lutX[s]), Math.round(lut.lutY[s]), 8, b.grooveRim);
      }
      // Pass 4: inner recessed groove wall shadow
      for (let s = 0; s <= len; s += 2) {
        P.circ(Math.round(lut.lutX[s]), Math.round(lut.lutY[s]), 7, b.grooveMid);
      }
      // Pass 5: deep dark channel floor (>4:1 figure-ground contrast for jewel marbles!)
      for (let s = 0; s <= len; s += 2) {
        P.circ(Math.round(lut.lutX[s]), Math.round(lut.lutY[s]), 6, b.grooveIn);
      }
      // Pass 6: subtle carved directional chevrons guiding toward skull
      for (let s = 22; s < len - 20; s += 26) {
        const sx = lut.lutX[s];
        const sy = lut.lutY[s];
        const tx = lut.lutTX[s];
        const ty = lut.lutTY[s];
        const nx = -ty;
        const ny = tx;
        P.p(Math.round(sx + tx * 2), Math.round(sy + ty * 2), b.grooveRim);
        P.p(Math.round(sx - tx + nx * 2), Math.round(sy - ty + ny * 2), b.grooveMid);
        P.p(Math.round(sx - tx - nx * 2), Math.round(sy - ty - ny * 2), b.grooveMid);
        P.p(Math.round(sx + nx), Math.round(sy + ny), b.goldSh);
        P.p(Math.round(sx - nx), Math.round(sy - ny), b.goldSh);
      }
      // Pass 7: tiny recessed golden center studs
      for (let s = 10; s < len - 18; s += 26) {
        const sx = Math.round(lut.lutX[s]);
        const sy = Math.round(lut.lutY[s]);
        P.p(sx, sy, b.goldSh);
      }
    }));
  }

  return () => {
    let ch = M.quiet ? RH : ((typeof cv !== 'undefined' && cv && cv.height) || RH);
    let tall = !M.quiet && ch > RH + 10;
    let cy = tall ? 212 : 174;
    let yScale = tall ? 1.0 : 0.84;

    let biomeIdx = 0;
    let trackIdx = 0;
    let lut = buildTrackLUT(0, cy, yScale);

    let chain = [];
    let projs = [];
    let parts = [];
    let rings = [];
    let puffs = [];

    let curCol = 0;
    let nextCol = 1;
    let aimAng = -Math.PI / 2;
    let aiming = false;
    let fireCd = 0;
    let recoilT = 0;
    let swapAnim = 0;
    let abSq = mkSpring();

    let tipT = 0;
    let tipOn = false;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };

    // Ambient drifting golden temple dust motes
    const motes = [];
    for (let i = 0; i < 14; i++) {
      motes.push({
        x: rnd(8, RW - 8),
        y: rnd(48, RH - 34),
        vx: rnd(-4, 4),
        vy: rnd(-7, -2.5),
        ph: rnd(0, Math.PI * 2),
      });
    }

    let totalOrbs = 36;
    let spawned = 0;
    let popped = 0;
    let baseSpd = 18;
    let numCols = 4;
    let spawnAcc = 0;
    let zumaShown = false;
    let zumaFlash = 0;

    let combo = 0;
    let maxCombo = 0;
    let score = 0;
    let revT = 0;
    let slowT = 0;
    let laserT = 0;
    let surgeT = 0;
    let cheepsModeIdx = 0;
    let hurtFlash = 0;
    let time = 0;
    let levelDone = false;

    let bonusCoin = null;
    let coinTimer = 9;
    let nextPowerSpawn = 8;

    let keyLeft = false;
    let keyRight = false;

    const posAt = (s) => {
      const cs = clamp(s, 0, lut.len);
      const i = Math.floor(cs);
      const j = Math.min(lut.len, i + 1);
      const f = cs - i;
      return [lut.lutX[i] + (lut.lutX[j] - lut.lutX[i]) * f, lut.lutY[i] + (lut.lutY[j] - lut.lutY[i]) * f];
    };

    const tanAt = (s) => {
      const i = clamp(Math.round(s), 0, lut.len);
      return [lut.lutTX[i], lut.lutTY[i]];
    };

    function syncLayout(newCh) {
      const nextTall = !M.quiet && newCh > RH + 10;
      if (newCh === ch && nextTall === tall) return;
      ch = newCh;
      tall = nextTall;
      cy = tall ? 212 : 174;
      yScale = tall ? 1.0 : 0.84;
      lut = buildTrackLUT(trackIdx, cy, yScale);
    }

    function swapBtnRect() {
      if (tall) {
        return { x: 42, y: ch - 42, w: 96, h: 30 };
      }
      return { x: 46, y: ch - 25, w: 88, h: 21 };
    }

    function brazierCoords() {
      const yTop = tall ? 70 : 48;
      const yBot = tall ? ch - 60 : ch - 40;
      return [[10, yTop], [RW - 10, yTop], [10, yBot], [RW - 10, yBot]];
    }

    function aliveColors() {
      const set = [];
      for (let i = 0; i < chain.length; i++) {
        const c = chain[i].col;
        if (set.indexOf(c) < 0) set.push(c);
      }
      return set;
    }

    function pickTurretColor() {
      const alive = aliveColors();
      if (spawned >= totalOrbs && alive.length > 0) return pick(alive);
      if (alive.length > 0 && Math.random() < 0.82) return pick(alive);
      return Math.floor(Math.random() * numCols);
    }

    function ensureValidTurretColors() {
      if (spawned < totalOrbs || chain.length === 0) return;
      const alive = aliveColors();
      if (alive.length === 0) return;
      if (alive.indexOf(curCol) < 0) curCol = pick(alive);
      if (alive.indexOf(nextCol) < 0) nextCol = pick(alive);
    }

    function burst(x, y, col, count) {
      for (let i = 0; i < count; i++) {
        const a = rnd(0, Math.PI * 2);
        const sp = rnd(28, 92);
        parts.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: rnd(0.22, 0.48),
          max: 0.48,
          col: i % 3 === 0 ? '#ffffff' : col,
          sz: i % 2 === 0 ? 2 : 1,
        });
      }
    }

    function addRing(x, y, r0, r1, col, dur) {
      rings.push({ x, y, r0, r1, col, t: 0, dur: dur || 0.32 });
    }

    function addPuff(x, y, col, big) {
      puffs.push({ x, y, col, t: 0, dur: big ? 0.34 : 0.26, big: !!big });
    }

    function spawnOrb(atS) {
      // Cluster colors gently like real Zuma Deluxe so match-3 opportunities flow naturally
      let col;
      if (chain.length > 0 && Math.random() < 0.38) {
        col = chain[0].col;
      } else {
        col = Math.floor(Math.random() * numCols);
      }
      let power = null;
      if (spawned === nextPowerSpawn && spawned < totalOrbs - 3) {
        power = pick(['bomb', 'reverse', 'slow', 'laser']);
        nextPowerSpawn = spawned + 11 + Math.floor(Math.random() * 5);
      }
      chain.unshift({
        col,
        s: atS,
        power,
        insT: 0,
        fromX: 0,
        fromY: 0,
        pullSpd: 0,
        slimed: false,
      });
      spawned++;
    }

    function pushChainForwardFrom(idx) {
      for (let i = idx; i < chain.length - 1; i++) {
        const minS = chain[i].s + ORB_D;
        if (chain[i + 1].s < minS) chain[i + 1].s = minS;
      }
    }

    function activatePower(power, x, y, anchorIdx) {
      if (power === 'bomb') {
        api.popnum(x, y - 6, 'БАБАХ!', '#ffe066', 0.95);
        api.hitStop(0.04);
        api.shake(7);
        snd('hit');
        addRing(x, y, 4, 44, '#ff5a22', 0.44);
        addRing(x, y, 2, 30, '#ffe066', 0.30);
        addPuff(x, y, '#ff8a24', true);
        burst(x, y, '#ff6a22', 14);
        burst(x, y, '#ffe066', 10);
        const blastSet = new Set();
        if (typeof anchorIdx === 'number' && chain.length > 0) {
          const loB = Math.max(0, anchorIdx - 3);
          const hiB = Math.min(chain.length - 1, anchorIdx + 2);
          for (let i = loB; i <= hiB; i++) blastSet.add(i);
        }
        for (let i = 0; i < chain.length; i++) {
          const [ox, oy] = posAt(chain[i].s);
          if (Math.hypot(ox - x, oy - y) <= 36) blastSet.add(i);
        }
        const indices = Array.from(blastSet).sort((a, b) => b - a);
        for (let k = 0; k < indices.length; k++) {
          const idx = indices[k];
          const [ox, oy] = posAt(chain[idx].s);
          addPuff(ox, oy, ORB_PAL[chain[idx].col].hi, false);
          burst(ox, oy, ORB_PAL[chain[idx].col].hi, 5);
          chain.splice(idx, 1);
          popped++;
          score += 15;
        }
        api.bonus(1, x, y - 10);
      } else if (power === 'reverse') {
        revT = Math.max(revT, 1.4);
        api.popnum(x, y - 6, 'НАЗАД!', '#62f0ff', 0.9);
        addRing(x, y, 4, 30, '#52e8ff', 0.36);
        addRing(x, y, 2, 18, '#d8ffff', 0.24);
        burst(x, y, '#52e8ff', 14);
        snd('whoosh');
      } else if (power === 'slow') {
        slowT = 4.5;
        api.popnum(x, y - 6, 'МЕДЛЕННО!', '#88ffdd', 0.9);
        addRing(x, y, 4, 28, '#52f0c8', 0.36);
        burst(x, y, '#52f0c8', 10);
        snd('happy');
      } else if (power === 'laser') {
        laserT = 6.5;
        api.popnum(x, y - 6, 'ЛАЗЕР!', '#ff88ff', 0.9);
        addRing(x, y, 4, 28, '#ff88ff', 0.36);
        burst(x, y, '#ff88ff', 10);
        snd('star');
      }
    }

    function checkMatch(idx, depth) {
      if (idx < 0 || idx >= chain.length) return false;
      const col = chain[idx].col;
      let lo = idx;
      let hi = idx;
      while (lo > 0 && chain[lo - 1].col === col && (chain[lo].s - chain[lo - 1].s) <= ORB_D + 1.5) {
        lo--;
      }
      while (hi < chain.length - 1 && chain[hi + 1].col === col && (chain[hi + 1].s - chain[hi].s) <= ORB_D + 1.5) {
        hi++;
      }
      const count = hi - lo + 1;
      if (count < 3) return false;

      combo = depth;
      if (combo > maxCombo) maxCombo = combo;

      // Compute center for popup/FX and collect powers
      let mx = 0, my = 0;
      const powers = [];
      for (let i = lo; i <= hi; i++) {
        const [ox, oy] = posAt(chain[i].s);
        mx += ox;
        my += oy;
        addPuff(ox, oy, ORB_PAL[col].base, false);
        burst(ox, oy, ORB_PAL[col].base, 7);
        if (chain[i].power) powers.push({ p: chain[i].power, x: ox, y: oy });
      }
      mx /= count;
      my /= count;

      chain.splice(lo, count);
      popped += count;
      score += count * 10 * combo;

      if (combo >= 2) {
        addRing(mx, my, 4, 28 + count * 2 + combo * 4, ORB_PAL[col].base, 0.34);
        addRing(mx, my, 2, 18 + count * 2 + combo * 2, combo >= 3 ? '#ffe066' : '#ffffff', 0.22);
        addPuff(mx, my, combo >= 3 ? '#ffe066' : ORB_PAL[col].hi, true);
        burst(mx, my, ORB_PAL[col].hi, 8 + combo * 3);
        burst(mx, my, '#fff4b0', 6);
        api.hitStop(0.03);
      } else {
        addRing(mx, my, 4, 22 + count * 2, ORB_PAL[col].hi, 0.30);
        api.hitStop(0.022);
      }
      api.shake(clamp(2.2 + combo * 1.1, 2, 6));
      snd('combo', Math.min(8, combo));

      let label = '+' + count;
      let lcol = '#fff6d0';
      if (combo === 2) { label = 'ЦЕПЬ ×2!'; lcol = '#ffe066'; }
      else if (combo === 3) { label = 'ЦЕПЬ ×3!'; lcol = '#ffaa38'; }
      else if (combo >= 4) { label = 'ЦЕПЬ ×' + combo + '!'; lcol = '#ff5c6c'; }
      api.popnum(mx, my - 4, label, lcol, combo >= 2 ? 0.9 : 0.65);

      if (combo >= 2 || count >= 5) {
        api.bonus(1, mx, my - 12);
      }

      for (let k = 0; k < powers.length; k++) {
        activatePower(powers[k].p, powers[k].x, powers[k].y, lo);
      }

      ensureValidTurretColors();
      return true;
    }

    function insertProjectile(proj, hitIdx) {
      const [ox, oy] = posAt(chain[hitIdx].s);
      const [tx, ty] = tanAt(chain[hitIdx].s);
      const dot = (proj.x - ox) * tx + (proj.y - oy) * ty;
      const insIdx = dot >= 0 ? hitIdx + 1 : hitIdx;
      const targetS = dot >= 0 ? chain[hitIdx].s + ORB_D : Math.max(0, chain[hitIdx].s);
      const newOrb = {
        col: proj.col,
        s: targetS,
        power: null,
        insT: 0.14,
        fromX: proj.x,
        fromY: proj.y,
        pullSpd: 0,
        slimed: false,
      };
      if (insIdx < chain.length && dot < 0) {
        chain.splice(insIdx, 0, newOrb);
        chain[insIdx].s = Math.max(0, chain[insIdx + 1].s);
        chain[insIdx + 1].s = chain[insIdx].s + ORB_D;
        pushChainForwardFrom(insIdx + 1);
      } else {
        chain.splice(insIdx, 0, newOrb);
        if (insIdx > 0 && chain[insIdx].s < chain[insIdx - 1].s + ORB_D) {
          chain[insIdx].s = chain[insIdx - 1].s + ORB_D;
        }
        pushChainForwardFrom(insIdx);
      }
      snd('click');
      burst(proj.x, proj.y, ORB_PAL[proj.col].hi, 4);
      if (!checkMatch(insIdx, 1)) combo = 0;
    }

    function fire() {
      hideTip();
      if (fireCd > 0 || levelDone || api.over_) return;
      const dx = Math.cos(aimAng);
      const dy = Math.sin(aimAng);
      const sx = CX + dx * 16;
      const sy = (cy - 2) + dy * 16;
      projs.push({
        x: sx,
        y: sy,
        vx: dx * PROJ_SPD,
        vy: dy * PROJ_SPD,
        col: curCol,
        trail: [],
      });
      curCol = nextCol;
      nextCol = pickTurretColor();
      fireCd = 0.19;
      recoilT = 0.18;
      gSquish(abSq, 1.20, 0.82, dx * 0.28);
      burst(sx, sy, '#fff4cc', 5);
      snd('whoosh');
    }

    function swapOrbs() {
      hideTip();
      const tmp = curCol;
      curCol = nextCol;
      nextCol = tmp;
      swapAnim = 0.24;
      gSquish(abSq, 0.88, 1.12, 0);
      burst(CX, cy - 8, ORB_PAL[curCol].hi, 5);
      snd('click');
    }

    function raycastAim() {
      const dx = Math.cos(aimAng);
      const dy = Math.sin(aimAng);
      const ox = CX + dx * 16;
      const oy = (cy - 2) + dy * 16;
      const maxD = laserT > 0 ? 280 : 190;
      const step = 3;
      let hitX = ox + dx * maxD;
      let hitY = oy + dy * maxD;
      let hitType = 'none';
      let hitIdx = -1;
      const yTop = tall ? 62 : 40;
      const yBot = tall ? ch - 48 : ch - 28;
      for (let d = 6; d <= maxD; d += step) {
        const px = ox + dx * d;
        const py = oy + dy * d;
        if (px < 4 || px > RW - 4 || py < yTop || py > yBot) {
          hitX = px; hitY = py;
          break;
        }
        if (bonusCoin && Math.hypot(px - bonusCoin.x, py - bonusCoin.y) <= COIN_R) {
          hitX = bonusCoin.x; hitY = bonusCoin.y;
          hitType = 'coin';
          break;
        }
        let found = false;
        for (let i = 0; i < chain.length; i++) {
          const [bx, by] = posAt(chain[i].s);
          if (Math.hypot(px - bx, py - by) <= HIT_R) {
            hitX = px; hitY = py;
            hitType = 'orb';
            hitIdx = i;
            found = true;
            break;
          }
        }
        if (found) break;
      }
      return { ox, oy, hitX, hitY, hitType, hitIdx };
    }

    function spawnBonusCoin() {
      const candidates = [
        [CX - 34, cy - 42 * yScale],
        [CX + 34, cy - 42 * yScale],
        [CX - 38, cy + 36 * yScale],
        [CX + 38, cy + 36 * yScale],
        [24, tall ? 84 : 60],
        [RW - 24, tall ? 84 : 60],
      ];
      // Pick one that's clear of the pedestal and track
      let best = candidates[0];
      let bestDist = -1;
      for (let k = 0; k < candidates.length; k++) {
        const [x, y] = candidates[k];
        let minD = Math.hypot(x - CX, y - cy) - 18;
        for (let s = 0; s <= lut.len; s += 8) {
          const d = Math.hypot(x - lut.lutX[s], y - lut.lutY[s]);
          if (d < minD) minD = d;
        }
        const jitter = minD + rnd(-4, 6);
        if (jitter > bestDist) {
          bestDist = jitter;
          best = [x, y];
        }
      }
      bonusCoin = { x: best[0], y: best[1], life: 9.0, max: 9.0 };
    }

    function setupLevel(L) {
      const lv = Math.max(1, L || 1);
      biomeIdx = (lv - 1) % BIOMES.length;
      trackIdx = (lv - 1) % TRACK_DEFS.length;
      ch = M.quiet ? RH : ((typeof cv !== 'undefined' && cv && cv.height) || RH);
      tall = !M.quiet && ch > RH + 10;
      cy = tall ? 212 : 174;
      yScale = tall ? 1.0 : 0.84;
      lut = buildTrackLUT(trackIdx, cy, yScale);

      chain = [];
      projs = [];
      parts = [];
      rings = [];
      puffs = [];
      levelDone = false;
      zumaShown = false;
      zumaFlash = 0;
      revT = 0;
      slowT = 0;
      laserT = 0;
      surgeT = 0;
      combo = 0;
      bonusCoin = null;
      coinTimer = 8;

      const ease = easeOf('zuma') || 0;
      totalOrbs = Math.min(72, 30 + lv * 6);
      numCols = lv >= 3 ? 5 : 4;
      baseSpd = clamp((15 + lv * 2.1) * (1 - ease * 0.65), 11, 34);
      spawned = 0;
      popped = 0;
      spawnAcc = 0;
      nextPowerSpawn = 7 + Math.floor(Math.random() * 4);

      // Seed an immediate lively opening chain along the entrance curve
      const startCount = Math.min(12, totalOrbs);
      for (let i = 0; i < startCount; i++) {
        spawnOrb((startCount - 1 - i) * ORB_D + 12);
      }
      curCol = pickTurretColor();
      nextCol = pickTurretColor();
      aimAng = -Math.PI * 0.55;
      api.prog(0);
    }

    function drawPowerOverlay(ctx, x, y, power, t) {
      const pulse = Math.sin(t * 9) > 0;
      if (power === 'bomb') {
        mgDiffuse(ctx, x, y, 11, 11, pulse ? '#ff5a20' : '#ffae34', pulse ? 0.34 : 0.22);
      } else if (power === 'reverse' || power === 'slow') {
        mgDiffuse(ctx, x, y, 11, 11, '#52e8ff', pulse ? 0.32 : 0.20);
      } else if (power === 'laser') {
        mgDiffuse(ctx, x, y, 11, 11, '#ff78ff', pulse ? 0.30 : 0.18);
      }
      ctx.save();
      // Glowing cardinal rim ticks
      ctx.fillStyle = power === 'bomb'
        ? (pulse ? '#ffe680' : '#ff5a20')
        : (power === 'reverse' || power === 'slow')
          ? (pulse ? '#ffffff' : '#4ee8ff')
          : (pulse ? '#fff8c0' : '#ff88ff');
      ctx.fillRect(x - 6, y - 1, 1, 3);
      ctx.fillRect(x + 6, y - 1, 1, 3);
      ctx.fillRect(x - 1, y - 6, 3, 1);
      ctx.fillRect(x - 1, y + 6, 3, 1);
      if (power === 'bomb') {
        // Flashing fiery skull/bomb rune
        ctx.fillStyle = '#180606';
        ctx.fillRect(x - 3, y - 2, 7, 5);
        ctx.fillRect(x - 2, y - 3, 5, 7);
        ctx.fillStyle = pulse ? '#ff5018' : '#ff9a24';
        ctx.fillRect(x - 2, y - 1, 5, 3);
        ctx.fillRect(x - 1, y - 2, 3, 5);
        ctx.fillStyle = pulse ? '#fff8b0' : '#ff3218';
        ctx.fillRect(x - 1, y - 1, 3, 2);
        // Burning fuse spark
        ctx.fillStyle = pulse ? '#ffffff' : '#ffe066';
        ctx.fillRect(x, y - 4, 2, 1);
      } else if (power === 'reverse') {
        // Glowing cyan hourglass/back-arrow rune
        ctx.fillStyle = '#082230';
        ctx.fillRect(x - 3, y - 2, 7, 5);
        ctx.fillStyle = '#4ee8ff';
        ctx.fillRect(x - 2, y, 5, 1);
        ctx.fillRect(x - 1, y - 1, 2, 3);
        ctx.fillRect(x + 2, y - 1, 1, 3);
        ctx.fillStyle = pulse ? '#ffffff' : '#b8f8ff';
        ctx.fillRect(x - 2, y - 1, 1, 1);
        ctx.fillRect(x - 2, y + 1, 1, 1);
        ctx.fillRect(x - 1, y, 3, 1);
      } else if (power === 'slow') {
        // Glowing cyan hourglass rune
        ctx.fillStyle = '#082230';
        ctx.fillRect(x - 3, y - 3, 7, 7);
        ctx.fillStyle = '#52f0ff';
        ctx.fillRect(x - 2, y - 2, 5, 1);
        ctx.fillRect(x - 1, y - 1, 3, 1);
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(x - 1, y + 1, 3, 1);
        ctx.fillRect(x - 2, y + 2, 5, 1);
        if (pulse) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y - 1, 1, 1);
        }
      } else if (power === 'laser') {
        ctx.fillStyle = '#240828';
        ctx.fillRect(x - 3, y - 1, 7, 3);
        ctx.fillRect(x - 1, y - 3, 3, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 3, y, 7, 1);
        ctx.fillRect(x, y - 3, 1, 7);
        ctx.fillStyle = '#ff88ff';
        ctx.fillRect(x - 1, y - 1, 3, 3);
      }
      ctx.restore();
    }

    return {
      snapY: 112,
      init(L) {
        score = 0;
        maxCombo = 0;
        setupLevel(L || 1);
        tipOn = false;
        tipT = 0;
        if ((L || 1) === api.st0) {
          tip('Тапай — выстрел · внизу — смена шара');
          tipOn = true;
          tipT = 3.5;
        }
      },
      onLevel(L) {
        hideTip();
        if (L % 3 === 1 && L > 1) api.heal();
        setupLevel(L);
      },
      demo() {
        biomeIdx = 0;
        trackIdx = 0;
        ch = RH;
        tall = false;
        cy = 174;
        yScale = 0.84;
        lut = buildTrackLUT(0, cy, yScale);
        chain = [];
        const demoCols = [2, 2, 1, 3, 3, 0, 0, 1, 2, 3, 0, 4, 4, 1, 2, 2, 3, 0, 0, 1, 3];
        for (let i = 0; i < demoCols.length; i++) {
          chain.push({
            col: demoCols[i] % 4,
            s: 28 + i * ORB_D,
            power: i === 10 ? 'bomb' : i === 15 ? 'reverse' : null,
            insT: 0, fromX: 0, fromY: 0, pullSpd: 0, slimed: false,
          });
        }
        spawned = demoCols.length;
        totalOrbs = 36;
        curCol = 0; // Ruby orb ready!
        nextCol = 3; // Gold next
        // Aim squarely at the ruby pair near chain[5..6]
        const [tx, ty] = posAt(chain[6].s);
        aimAng = Math.atan2(ty - (cy - 2), tx - CX);
        bonusCoin = { x: CX + 34, y: cy - 36 * yScale, life: 8, max: 8 };
        projs = [];
        parts = [];
        rings = [];
        puffs = [];
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        time += dt;
        if (tipOn) {
          tipT -= dt;
          if (tipT <= 0 || (!M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active)) {
            hideTip();
          }
        }
        if (fireCd > 0) fireCd -= dt;
        if (recoilT > 0) recoilT -= dt;
        if (swapAnim > 0) swapAnim -= dt;
        if (zumaFlash > 0) zumaFlash -= dt;
        if (hurtFlash > 0) hurtFlash -= dt;
        if (revT > 0) revT = Math.max(0, revT - dt);
        if (slowT > 0) slowT = Math.max(0, slowT - dt);
        if (laserT > 0) laserT = Math.max(0, laserT - dt);
        if (surgeT > 0) surgeT = Math.max(0, surgeT - dt);

        gSpring(abSq, 1, 1, 0, dt);

        // Ambient drifting golden temple dust motes
        const mTop = tall ? 62 : 40;
        const mBot = tall ? ch - 50 : ch - 30;
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.x += (m.vx + Math.sin(time * 1.4 + m.ph) * 2.5) * dt;
          m.y += m.vy * dt;
          if (m.y < mTop) { m.y = mBot; m.x = rnd(8, RW - 8); }
          if (m.x < 6) m.x = RW - 8;
          else if (m.x > RW - 6) m.x = 8;
        }

        // Rising fire sparks from the 4 corner Mayan braziers
        if (!M.quiet && Math.random() < dt * 11) {
          const brzs = brazierCoords();
          const b = biomeAt(biomeIdx);
          const br = brzs[Math.floor(Math.random() * brzs.length)];
          parts.push({
            x: br[0] + rnd(-2, 2),
            y: br[1] - 5,
            vx: rnd(-7, 7),
            vy: -rnd(14, 28),
            life: rnd(0.28, 0.56),
            max: 0.56,
            col: Math.random() < 0.45 ? '#fff6c4' : b.brazierFlame,
            sz: 1,
          });
        }

        // Keyboard aim rotation
        if (keyLeft) aimAng -= 2.8 * dt;
        if (keyRight) aimAng += 2.8 * dt;

        // Bonus golden coin spawner
        if (!M.quiet && !bonusCoin && !levelDone) {
          coinTimer -= dt;
          if (coinTimer <= 0) {
            spawnBonusCoin();
            coinTimer = rnd(11, 16);
          }
        }
        if (bonusCoin) {
          bonusCoin.life -= dt;
          if (bonusCoin.life <= 0) bonusCoin = null;
        }

        // Update cyan reverse-rune trail particles & skull danger embers
        if (!M.quiet && revT > 0 && chain.length > 0 && Math.random() < dt * 20) {
          const ro = chain[Math.floor(Math.random() * chain.length)];
          const [rx, ry] = posAt(ro.s);
          parts.push({
            x: rx + rnd(-4, 4),
            y: ry + rnd(-4, 4),
            vx: rnd(-10, 10),
            vy: -rnd(16, 36),
            life: rnd(0.24, 0.42),
            max: 0.42,
            col: Math.random() < 0.35 ? '#ffffff' : '#52e8ff',
            sz: Math.random() < 0.5 ? 2 : 1,
          });
        }
        if (!M.quiet && chain.length > 0 && (chain[chain.length - 1].s / Math.max(1, lut.len)) >= 0.75 && Math.random() < dt * 10) {
          const [skx, sky] = posAt(lut.len);
          parts.push({
            x: skx + rnd(-8, 8),
            y: sky + rnd(0, 8),
            vx: rnd(-18, 18),
            vy: -rnd(12, 30),
            life: rnd(0.2, 0.36),
            max: 0.36,
            col: Math.random() < 0.4 ? '#ffae34' : '#ff3a24',
            sz: 1,
          });
        }

        // Update particles
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.life -= dt;
          if (p.life <= 0) parts.splice(i, 1);
        }
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.t += dt;
          if (r.t >= r.dur) rings.splice(i, 1);
        }
        for (let i = puffs.length - 1; i >= 0; i--) {
          const pf = puffs[i];
          pf.t += dt;
          if (pf.t >= pf.dur) puffs.splice(i, 1);
        }

        // Insertion easing timers
        for (let i = 0; i < chain.length; i++) {
          if (chain[i].insT > 0) chain[i].insT = Math.max(0, chain[i].insT - dt);
        }

        // Projectile updates & sub-stepped collisions (<= 5px per step)
        const yTop = tall ? 58 : 34;
        const yBot = tall ? ch - 44 : ch - 24;
        const projSteps = Math.max(1, Math.ceil(PROJ_SPD * dt / 5));
        const subDt = dt / projSteps;
        for (let i = projs.length - 1; i >= 0; i--) {
          const pr = projs[i];
          pr.trail.push([pr.x, pr.y]);
          if (pr.trail.length > 5) pr.trail.shift();
          let removed = false;
          for (let st = 0; st < projSteps; st++) {
            pr.x += pr.vx * subDt;
            pr.y += pr.vy * subDt;

            // Bonus coin pickup!
            if (bonusCoin && Math.hypot(pr.x - bonusCoin.x, pr.y - bonusCoin.y) <= COIN_R + 3) {
              api.coin(2, bonusCoin.x, bonusCoin.y);
              api.popnum(bonusCoin.x, bonusCoin.y - 6, 'МОНЕТА!', '#ffe066', 0.9);
              burst(bonusCoin.x, bonusCoin.y, '#ffd838', 12);
              addRing(bonusCoin.x, bonusCoin.y, 3, 20, '#fff29c', 0.3);
              bonusCoin = null;
              projs.splice(i, 1);
              removed = true;
              break;
            }

            // Orb collision
            let hit = -1;
            let bestD = HIT_R;
            for (let j = 0; j < chain.length; j++) {
              const [ox, oy] = posAt(chain[j].s);
              const d = Math.hypot(pr.x - ox, pr.y - oy);
              if (d < bestD) {
                bestD = d;
                hit = j;
              }
            }
            if (hit >= 0) {
              insertProjectile(pr, hit);
              projs.splice(i, 1);
              removed = true;
              break;
            }
          }
          if (removed) continue;

          if (pr.x < -12 || pr.x > RW + 12 || pr.y < yTop - 12 || pr.y > yBot + 12) {
            projs.splice(i, 1);
          }
        }

        // Chain spawning & forward speed
        if (M.quiet) return;

        let curSpd = baseSpd;
        if (revT > 0) curSpd = -baseSpd * 1.45;
        else if (slowT > 0) curSpd *= 0.35;
        if (surgeT > 0) curSpd *= 1.55;

        // Opening roll-in boost
        if (chain.length > 0 && chain[chain.length - 1].s < 70 && revT <= 0) {
          curSpd *= 2.4;
        }

        if (spawned < totalOrbs && !levelDone) {
          if (chain.length === 0) {
            spawnOrb(0);
          } else if (chain[0].s >= ORB_D) {
            spawnAcc += Math.max(0, curSpd) * dt;
            if (chain[0].s >= ORB_D - 0.1) {
              spawnOrb(Math.max(0, chain[0].s - ORB_D));
              spawnAcc = 0;
            }
          }
        }

        if (spawned >= totalOrbs && !zumaShown && chain.length > 0) {
          zumaShown = true;
          zumaFlash = 1.4;
          api.popnum(CX, cy - 30, 'ЗУМА!', '#ffe066', 1.2);
          snd('star');
          ensureValidTurretColors();
        }

        // Advance connected tail group forward (or pull entire chain backward on reverse)
        if (chain.length > 0) {
          if (curSpd < 0) {
            for (let i = 0; i < chain.length; i++) {
              chain[i].s = Math.max(0, chain[i].s + curSpd * dt);
            }
            for (let i = 0; i < chain.length - 1; i++) {
              if (chain[i + 1].s < chain[i].s + ORB_D) chain[i + 1].s = chain[i].s + ORB_D;
            }
          } else {
            chain[0].s += curSpd * dt;
            for (let i = 0; i < chain.length - 1; i++) {
              const minS = chain[i].s + ORB_D;
              if (chain[i + 1].s < minS) {
                chain[i + 1].s = minS;
              }
            }
          }

          // Magnetic pull-back chain reactions across matching gaps!
          for (let i = 0; i < chain.length - 1; i++) {
            const gap = chain[i + 1].s - chain[i].s;
            if (gap > ORB_D + 0.8) {
              if (chain[i].col === chain[i + 1].col && !chain[i].slimed && !chain[i + 1].slimed) {
                const pull = Math.min(195, (chain[i + 1].pullSpd || 70) + 260 * dt);
                chain[i + 1].pullSpd = pull;
                const move = Math.min(gap - ORB_D, pull * dt);
                // Pull front contiguous segment backward together
                let end = i + 1;
                while (end < chain.length - 1 && (chain[end + 1].s - chain[end].s) <= ORB_D + 0.9) end++;
                for (let k = i + 1; k <= end; k++) {
                  chain[k].s -= move;
                }
                if (chain[i + 1].s - chain[i].s <= ORB_D + 0.5) {
                  chain[i + 1].s = chain[i].s + ORB_D;
                  chain[i + 1].pullSpd = 0;
                  for (let k = i + 1; k < end; k++) {
                    if (chain[k + 1].s < chain[k].s + ORB_D) chain[k + 1].s = chain[k].s + ORB_D;
                  }
                  if (!checkMatch(i, Math.max(1, combo) + 1)) {
                    snd('click');
                  }
                  break;
                }
              } else {
                chain[i + 1].pullSpd = 0;
              }
            } else {
              chain[i + 1].pullSpd = 0;
            }
          }
        }

        // Progress HUD
        api.prog(clamp(popped / Math.max(1, totalOrbs), 0, 1));

        // Check level clear
        if (!levelDone && spawned >= totalOrbs && chain.length === 0) {
          levelDone = true;
          api.prog(1);
          burst(CX, cy - 16, '#ffe066', 22);
          api.levelUp();
          return;
        }

        // Check Tiki Skull danger chomp
        if (chain.length > 0 && chain[chain.length - 1].s >= lut.len) {
          const [sx, sy] = posAt(lut.len);
          hurtFlash = 0.45;
          addPuff(sx, sy, '#ff5a24', true);
          burst(sx, sy, '#ff4830', 18);
          addRing(sx, sy, 4, 30, '#ff4830', 0.4);
          const eat = Math.min(4, chain.length);
          for (let e = 0; e < eat; e++) {
            chain.pop();
          }
          spawned = Math.max(0, spawned - eat);
          // Push remaining chain backward safely
          const pushBack = lut.len * 0.32;
          for (let i = 0; i < chain.length; i++) {
            chain[i].s = Math.max(0, chain[i].s - pushBack);
          }
          for (let i = 0; i < chain.length - 1; i++) {
            if (chain[i + 1].s < chain[i].s + ORB_D) chain[i + 1].s = chain[i].s + ORB_D;
          }
          if (api.hurt()) return;
        }
      },
      render(ctx, P) {
        const curCh = (ctx.canvas && ctx.canvas.height) || RH;
        syncLayout(curCh);
        const b = biomeAt(biomeIdx);

        // 1. Pre-baked carved temple arena + recessed track groove
        const bg = buildArenaTile(biomeIdx, trackIdx, ch, tall, lut);
        ctx.drawImage(bg, 0, 0);

        // 1b. Ambient drifting golden temple dust motes
        ctx.save();
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const tw = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 3.4 + m.ph));
          ctx.globalAlpha = tw;
          ctx.fillStyle = tw > 0.52 ? '#fff4b8' : b.accent;
          ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
        }
        ctx.restore();

        // 2. Danger warning runes on final 25% of track when head nears skull
        const leadS = chain.length > 0 ? chain[chain.length - 1].s : 0;
        const dangerRatio = leadS / Math.max(1, lut.len);
        const inDanger = dangerRatio >= 0.75;
        if (dangerRatio > 0.62) {
          const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * (inDanger ? 16 : 8)));
          ctx.save();
          ctx.fillStyle = inDanger && Math.floor(time * 12) % 2 === 0 ? '#ff7828' : '#ff3824';
          ctx.globalAlpha = pulse * clamp((dangerRatio - 0.60) * 2.5, 0, 1);
          const startD = Math.floor(lut.len * 0.75);
          for (let s = startD; s <= lut.len - 8; s += 8) {
            ctx.fillRect(Math.round(lut.lutX[s]) - 2, Math.round(lut.lutY[s]) - 2, 4, 4);
          }
          ctx.restore();
        }

        // 3. Glowing gold stone entrance archway at track start
        const [ax0, ay0] = posAt(0);
        mgDiffuse(ctx, Math.round(ax0), Math.round(ay0), 18, 18, b.accent, 0.14);
        ctx.drawImage(archSpr(biomeIdx), Math.round(ax0 - 13), Math.round(ay0 - 13));

        // 4. Flickering corner Mayan braziers + dual-layer warm mgDiffuse key light pools
        const brzs = brazierCoords();
        const bSpr = brazierSpr(biomeIdx);
        for (let i = 0; i < brzs.length; i++) {
          const [bx, by] = brzs[i];
          const fl = 0.86 + 0.14 * Math.sin(time * 9.5 + i * 2.1);
          mgDiffuse(ctx, Math.round(bx), Math.round(by), Math.round(38 * fl), Math.round(32 * fl), b.keyCol, b.keyAlpha * fl);
          mgDiffuse(ctx, Math.round(bx), Math.round(by - 2), Math.round(16 * fl), Math.round(14 * fl), '#fff0a8', 0.14 * fl);
          ctx.drawImage(bSpr, Math.round(bx - 7), Math.round(by - 8));
          // Animated 3-tone pixel flame
          const fStep = Math.floor(time * 9 + i) % 3;
          const fy = Math.round(by - 6 - (fStep & 1));
          ctx.fillStyle = '#ff6a18';
          ctx.fillRect(Math.round(bx - 3), fy + 1, 7, 3);
          ctx.fillStyle = b.brazierFlame;
          ctx.fillRect(Math.round(bx - 2), fy, 5, 4);
          ctx.fillRect(Math.round(bx - 1), fy - (fStep === 2 ? 3 : 2), 3, fStep === 2 ? 3 : 2);
          ctx.fillStyle = '#fff8d0';
          ctx.fillRect(Math.round(bx - 1), fy + 1, 2, 2);
        }

        // Warm pool around central pedestal
        mgDiffuse(ctx, CX, cy, 32, 28, b.keyCol, 0.14);

        // 5. Crisp Dotted Aim Laser + Pulsing Hollow Target Ring
        const ray = raycastAim();
        const aimPal = ORB_PAL[curCol] || ORB_PAL[0];
        const aimMatch = ray.hitType === 'orb' && ray.hitIdx >= 0 && chain[ray.hitIdx] && chain[ray.hitIdx].col === curCol;
        const beamDist = Math.hypot(ray.hitX - ray.ox, ray.hitY - ray.oy);
        const dotStep = laserT > 0 ? 5 : 7;
        const dotPhase = (time * (laserT > 0 ? 44 : 26)) % dotStep;
        ctx.save();
        for (let d = dotPhase + 4; d < beamDist - 4; d += dotStep) {
          const f = d / Math.max(1, beamDist);
          const px = Math.round(ray.ox + (ray.hitX - ray.ox) * f);
          const py = Math.round(ray.oy + (ray.hitY - ray.oy) * f);
          ctx.globalAlpha = laserT > 0 ? 0.94 : 0.88 - f * 0.24;
          ctx.fillStyle = '#140808';
          ctx.fillRect(px - 1, py - 1, 3, 3);
          ctx.fillStyle = laserT > 0 ? '#ffffff' : aimPal.base;
          ctx.fillRect(px, py, 1, 1);
          if (laserT > 0 || (d < beamDist * 0.65 && Math.floor(d) % 2 === 0)) {
            ctx.fillStyle = aimPal.hi;
            ctx.fillRect(px, py, 1, 1);
          }
        }
        // Pulsing hollow target ring on marble/coin impact
        if (ray.hitType !== 'none') {
          const gx = Math.round(ray.hitX);
          const gy = Math.round(ray.hitY);
          const rad = Math.round(5 + Math.sin(time * (aimMatch ? 16 : 11)) * 1);
          ctx.globalAlpha = aimMatch ? 0.96 : 0.88;
          ctx.strokeStyle = '#140808';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(gx, gy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = aimMatch ? '#ffffff' : aimPal.hi;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(gx, gy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = aimPal.hi;
          ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
        ctx.restore();

        // 6. Rolling marble chain inside the groove
        for (let i = 0; i < chain.length; i++) {
          const o = chain[i];
          let [ox, oy] = posAt(o.s);
          if (o.insT > 0) {
            const f = o.insT / 0.14;
            ox = ox + (o.fromX - ox) * f;
            oy = oy + (o.fromY - oy) * f;
          }
          const ix = Math.round(ox);
          const iy = Math.round(oy);
          // Grounded groove shadow
          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.fillStyle = '#090405';
          ctx.fillRect(ix - 4, iy + 4, 9, 3);
          ctx.restore();

          const rollFrame = Math.floor(o.s / 2.2) % 6;
          ctx.drawImage(orbSpr(o.col, rollFrame), ix - 6, iy - 6);
          if (o.power) {
            drawPowerOverlay(ctx, ix, iy, o.power, time);
          }
          if (o.slimed) {
            const bub = Math.floor(time * 5 + i) % 3;
            ctx.fillStyle = '#385418';
            ctx.fillRect(ix - 5, iy - 6, 10, 1);
            ctx.fillRect(ix - 5, iy - 5, 1, 3);
            ctx.fillRect(ix + 4, iy - 5, 1, 3);
            ctx.fillRect(ix - 5, iy - 2, 10, 1);
            ctx.fillStyle = '#7dff44';
            ctx.fillRect(ix - 4, iy - 5, 8, 3);
            ctx.fillRect(ix - 3, iy - 2, 2, 2);
            ctx.fillRect(ix + 2, iy - 2, 1, 3);
            ctx.fillStyle = '#d8ff72';
            ctx.fillRect(ix - 2 + (bub & 1), iy - 7 - bub, 2, 2);
            ctx.fillRect(ix + 2, iy - 6 - ((bub + 1) % 3), 1, 1);
          }
        }

        // 7. Animated Tiki Skull goal at track end (chattering jaw + warning pulse in final 25%)
        const [skX, skY] = posAt(lut.len);
        let jaw = dangerRatio > 0.72 ? 'wide' : dangerRatio > 0.48 ? 'half' : 'closed';
        let skJx = 0;
        let skJy = 0;
        if (inDanger) {
          jaw = Math.floor(time * 14) % 2 === 0 ? 'wide' : 'half';
          skJx = Math.round(Math.sin(time * 48));
          skJy = Math.round(Math.cos(time * 37));
          const dp = 0.5 + 0.5 * Math.sin(time * 16);
          mgDiffuse(ctx, Math.round(skX), Math.round(skY), 32, 32, dp > 0.5 ? '#ff3a20' : '#ff8a24', 0.28 + 0.16 * dp);
          ctx.save();
          ctx.globalAlpha = 0.45 + 0.4 * dp;
          ctx.strokeStyle = dp > 0.5 ? '#ff3a20' : '#ff9a28';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(Math.round(skX), Math.round(skY), Math.round(14 + dp * 3), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.drawImage(skullSpr(jaw, biomeIdx), Math.round(skX - 14) + skJx, Math.round(skY - 14) + skJy);

        // 8. Bonus golden banana coin
        if (bonusCoin) {
          const bx = Math.round(bonusCoin.x);
          const by = Math.round(bonusCoin.y + Math.sin(time * 5) * 1.5);
          mgDiffuse(ctx, bx, by, 14, 14, '#ffd844', 0.22);
          const cf = Math.floor(time * 7) & 3;
          ctx.drawImage(bonusCoinSpr(cf), bx - 6, by - 6);
        }

        // 9. Sculpted Golden-Jade Turntable Pedestal + Directional Pointer Beak
        const pivX = CX;
        const pivY = cy - 2;
        const dirX = Math.cos(aimAng);
        const dirY = Math.sin(aimAng);
        const perpDX = -dirY;
        const perpDY = dirX;
        const lunge = recoilT > 0.12;
        const push = lunge ? 3 : recoilT > 0 ? 1 : aiming ? -1 : 0;

        ctx.drawImage(pedestalSpr(biomeIdx), CX - 20, cy - 20);

        // Sleek golden directional pointer beak extending past the forward marble nozzle
        const beakTipR = 25 + push;
        const beakBaseR = 17 + push;
        const beakHalfW = 4.2;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(Math.round(pivX + dirX * beakTipR), Math.round(pivY + dirY * beakTipR));
        ctx.lineTo(Math.round(pivX + dirX * beakBaseR + perpDX * beakHalfW), Math.round(pivY + dirY * beakBaseR + perpDY * beakHalfW));
        ctx.lineTo(Math.round(pivX + dirX * beakBaseR - perpDX * beakHalfW), Math.round(pivY + dirY * beakBaseR - perpDY * beakHalfW));
        ctx.closePath();
        ctx.fillStyle = '#180c08';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(Math.round(pivX + dirX * (beakTipR - 1)), Math.round(pivY + dirY * (beakTipR - 1)));
        ctx.lineTo(Math.round(pivX + dirX * beakBaseR + perpDX * (beakHalfW - 1.4)), Math.round(pivY + dirY * beakBaseR + perpDY * (beakHalfW - 1.4)));
        ctx.lineTo(Math.round(pivX + dirX * beakBaseR - perpDX * (beakHalfW - 1.4)), Math.round(pivY + dirY * beakBaseR - perpDY * (beakHalfW - 1.4)));
        ctx.closePath();
        ctx.fillStyle = '#f2c44c';
        ctx.fill();
        ctx.restore();

        // Inlaid rear socket on opposite side of turntable rim (aimAng + Math.PI, r = 14)
        const sockX = Math.round(pivX - dirX * 14);
        const sockY = Math.round(pivY - dirY * 14);
        ctx.save();
        ctx.fillStyle = '#140808';
        ctx.beginPath();
        ctx.arc(sockX, sockY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sockX, sockY, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 10. Expressive Abibyan Centered Inside Turntable (100% unobstructed face tracking aimAng!)
        const lookX = Math.round(dirX);
        const lookY = Math.round(dirY);
        const wdir = dirX < -0.22 ? -1 : dirX > 0.22 ? 1 : 0;
        const abBob = aiming ? 1 : lunge ? -1 : 0;
        const earLag = recoilT > 0 ? -Math.sign(dirX || 1) : swapAnim > 0 ? 1 : 0;
        const qAng = Math.round(aimAng / (Math.PI / 6)) * (Math.PI / 6);
        const qdx = Math.cos(qAng);
        const qdy = Math.sin(qAng);
        const axL = clamp(Math.round(qdx * 8 - qdy * 5), -16, 16);
        const ayL = clamp(Math.round(-42 + qdy * 6 + qdx * 5), -64, -24);
        const axR = clamp(Math.round(qdx * 8 + qdy * 5), -16, 16);
        const ayR = clamp(Math.round(-42 + qdy * 6 - qdx * 5), -64, -24);
        const p = mp(0.38, {
          legs: 'stand',
          wdir,
          hx: Math.round(dirX * 1.2),
          hy: Math.round(dirY * 1.0) + abBob,
          ear: earLag,
          bob: abBob,
          armL: [axL, ayL, 1],
          armR: [axR, ayR, 1],
          mouth: lunge ? 'o' : recoilT > 0 ? 'open' : aiming ? 'grin' : 'smile',
          eyes: { mode: lunge ? 'happy' : 'open', look: [lookX, lookY] },
        });
        drawM(ctx, p, CX, cy + 7 + abBob, abSq);

        // Active loaded marble on forward nozzle rim (r = 16) & next marble on rear socket (r = 14)
        const curX = Math.round(pivX + dirX * (16 + push));
        const curY = Math.round(pivY + dirY * (16 + push));
        if (swapAnim > 0) {
          const sf = 1 - clamp(swapAnim / 0.24, 0, 1);
          const arc = Math.sin(sf * Math.PI);
          // Swing around opposite sides of the turntable so neither marble crosses Abibyan's face!
          const upX = Math.round(sockX + (curX - sockX) * sf + perpDX * arc * 15);
          const upY = Math.round(sockY + (curY - sockY) * sf + perpDY * arc * 15);
          const dnX = Math.round(curX + (sockX - curX) * sf - perpDX * arc * 15);
          const dnY = Math.round(curY + (sockY - curY) * sf - perpDY * arc * 15);
          const spinF = Math.floor(sf * 10) % 6;
          mgDiffuse(ctx, upX, upY, 12, 12, aimPal.hi, 0.26);
          ctx.drawImage(orbSpr(nextCol, (spinF + 3) % 6), dnX - 6, dnY - 6);
          ctx.drawImage(orbSpr(curCol, spinF), upX - 6, upY - 6);
        } else {
          // Next marble cleanly inset in opposite rear rim socket (slightly smaller visual weight via shadow rim)
          ctx.drawImage(orbSpr(nextCol, 0), sockX - 6, sockY - 6);
          // Subtle golden nozzle cradle around active loaded marble
          ctx.save();
          ctx.fillStyle = '#180c08';
          ctx.beginPath();
          ctx.arc(curX, curY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          mgDiffuse(ctx, curX, curY, 13, 13, aimPal.hi, 0.26);
          ctx.drawImage(orbSpr(curCol, Math.floor(time * 5) % 6), curX - 6, curY - 6);
        }

        // 11. Active projectiles with colored comet trails
        for (let i = 0; i < projs.length; i++) {
          const pr = projs[i];
          const pp = ORB_PAL[pr.col] || ORB_PAL[0];
          for (let t = 0; t < pr.trail.length; t++) {
            const tp = pr.trail[t];
            ctx.save();
            ctx.globalAlpha = (t + 1) / (pr.trail.length + 2) * 0.55;
            ctx.fillStyle = pp.hi;
            ctx.fillRect(Math.round(tp[0]) - 2, Math.round(tp[1]) - 2, 4, 4);
            ctx.restore();
          }
          ctx.drawImage(orbSpr(pr.col, Math.floor(time * 22) % 6), Math.round(pr.x - 6), Math.round(pr.y - 6));
        }

        // 12. Shockwave rings, 4-frame pixel shatter puffs & shatter particles
        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          const f = r.t / r.dur;
          const rad = Math.round(r.r0 + (r.r1 - r.r0) * f);
          ctx.save();
          ctx.globalAlpha = (1 - f) * 0.85;
          ctx.strokeStyle = r.col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(Math.round(r.x), Math.round(r.y), Math.max(1, rad), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        for (let i = 0; i < puffs.length; i++) {
          const pf = puffs[i];
          const f = clamp(pf.t / pf.dur, 0, 0.999);
          const fr = Math.floor(f * 4);
          const px = Math.round(pf.x);
          const py = Math.round(pf.y);
          const sc = pf.big ? 2 : 1;
          ctx.save();
          if (fr === 0) {
            // Frame 0: blinding white-hot star core
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px - 3 * sc, py - 3 * sc, 6 * sc, 6 * sc);
            ctx.fillRect(px - 5 * sc, py - 1 * sc, 10 * sc, 2 * sc);
            ctx.fillRect(px - 1 * sc, py - 5 * sc, 2 * sc, 10 * sc);
          } else if (fr === 1) {
            // Frame 1: expanding hue-shifted bloom diamond + cardinal sparks
            ctx.fillStyle = pf.col;
            ctx.fillRect(px - 5 * sc, py - 3 * sc, 10 * sc, 6 * sc);
            ctx.fillRect(px - 3 * sc, py - 5 * sc, 6 * sc, 10 * sc);
            ctx.fillStyle = '#fff8d4';
            ctx.fillRect(px - 2 * sc, py - 2 * sc, 4 * sc, 4 * sc);
          } else if (fr === 2) {
            // Frame 2: 4 outward-flying pixel shards + pale halo
            ctx.fillStyle = pf.col;
            ctx.fillRect(px - 6 * sc, py - 6 * sc, 3 * sc, 3 * sc);
            ctx.fillRect(px + 3 * sc, py - 6 * sc, 3 * sc, 3 * sc);
            ctx.fillRect(px - 6 * sc, py + 3 * sc, 3 * sc, 3 * sc);
            ctx.fillRect(px + 3 * sc, py + 3 * sc, 3 * sc, 3 * sc);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px - 1, py - 7 * sc, 2, 2);
            ctx.fillRect(px - 1, py + 5 * sc, 2, 2);
          } else {
            // Frame 3: dissipating smoke wisps & sparkle specks
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = '#e8dcc8';
            ctx.fillRect(px - 8 * sc, py - 2 * sc, 2 * sc, 2 * sc);
            ctx.fillRect(px + 6 * sc, py - 3 * sc, 2 * sc, 2 * sc);
            ctx.fillRect(px - 2 * sc, py + 6 * sc, 2 * sc, 2 * sc);
            ctx.fillRect(px + 4 * sc, py + 5 * sc, 2 * sc, 2 * sc);
          }
          ctx.restore();
        }
        for (let i = 0; i < parts.length; i++) {
          const pt = parts[i];
          ctx.save();
          ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
          ctx.fillStyle = pt.col;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.sz, pt.sz);
          ctx.restore();
        }

        // 13. Status badges when Reverse / Slow / Laser are active
        let sy = tall ? 64 : 42;
        if (revT > 0) {
          pxText(P, 'НАЗАД', 8, sy, '#88f4ff', 'left', { shadow: '#0e1620' });
          sy += 8;
        }
        if (slowT > 0) {
          pxText(P, 'МЕДЛЕННО', 8, sy, '#88ffaa', 'left', { shadow: '#0e1620' });
          sy += 8;
        }
        if (laserT > 0) {
          pxText(P, 'ЛАЗЕР', 8, sy, '#ff88ff', 'left', { shadow: '#0e1620' });
        }

        // Golden ZUMA! flash banner
        if (zumaFlash > 0) {
          const f = Math.min(1, zumaFlash);
          ctx.save();
          ctx.globalAlpha = f;
          pxText(P, 'ЗУМА!', CX, cy - 42, '#ffe066', 'center', { font: '57', shadow: '#261208' });
          ctx.restore();
        }

        // Screen edge crimson-orange flash on skull chomp or extreme danger
        if (dangerRatio >= 0.85) {
          const vp = 0.14 + 0.14 * (0.5 + 0.5 * Math.sin(time * 16));
          ctx.save();
          ctx.globalAlpha = vp;
          ctx.fillStyle = '#ff381c';
          ctx.fillRect(0, 0, RW, 3);
          ctx.fillRect(0, ch - 3, RW, 3);
          ctx.fillRect(0, 0, 3, ch);
          ctx.fillRect(RW - 3, 0, 3, ch);
          ctx.restore();
        }
        if (hurtFlash > 0) {
          ctx.save();
          ctx.globalAlpha = hurtFlash * 0.55;
          ctx.fillStyle = '#ff2a1c';
          ctx.fillRect(0, 0, RW, ch);
          ctx.restore();
        }

        // 14. Dedicated Bottom ОБМЕН Stone Button (zero-conflict thumb target!)
        const btn = swapBtnRect();
        const pressY = swapAnim > 0 ? 1 : 0;
        P.r(btn.x, btn.y, btn.w, btn.h, b.stoneSh);
        P.r(btn.x + 1, btn.y + 1 + pressY, btn.w - 2, btn.h - 2 - pressY, b.uiBg);
        P.hl(btn.x + 2, btn.y + 1 + pressY, btn.w - 4, b.accent);
        P.hl(btn.x + 2, btn.y + 2 + pressY, btn.w - 4, b.uiHi);
        P.hl(btn.x + 2, btn.y + btn.h - 2, btn.w - 4, b.stoneSh);
        // Crisp color orb preview recessed inside the left side of the button
        const orbBx = btn.x + 13;
        const orbBy = btn.y + Math.floor(btn.h / 2) + pressY;
        ctx.save();
        ctx.fillStyle = '#140a08';
        ctx.beginPath();
        ctx.arc(orbBx, orbBy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.drawImage(orbSpr(nextCol, 0), orbBx - 6, orbBy - 6);
        // Crisp 5x7 Cyrillic label so 'М' is razor-sharp!
        pxText(P, 'ОБМЕН', btn.x + Math.floor(btn.w / 2) + 8, btn.y + Math.floor((btn.h - 7) / 2) + pressY, '#fff6d8', 'center', { font: '57', shadow: '#140a08' });
      },
      down(x, y) {
        hideTip();
        const btn = swapBtnRect();
        if (x >= btn.x - 4 && x <= btn.x + btn.w + 4 && y >= btn.y - 4 && y <= btn.y + btn.h + 4) {
          swapOrbs();
          aiming = false;
          return;
        }
        if (Math.hypot(x - CX, y - cy) < 20) {
          swapOrbs();
          aiming = false;
          return;
        }
        aiming = true;
        aimAng = Math.atan2(y - (cy - 2), x - CX);
      },
      move(x, y) {
        if (!aiming) return;
        aimAng = Math.atan2(y - (cy - 2), x - CX);
      },
      up(x, y) {
        hideTip();
        if (!aiming) return;
        aiming = false;
        const btn = swapBtnRect();
        if (x >= btn.x - 4 && x <= btn.x + btn.w + 4 && y >= btn.y - 4 && y <= btn.y + btn.h + 4) return;
        if (Math.hypot(x - CX, y - cy) < 20) return;
        aimAng = Math.atan2(y - (cy - 2), x - CX);
        fire();
      },
      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') keyLeft = d;
        else if (k === 'ArrowRight' || k === 'KeyD') keyRight = d;
        else if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowUp' || k === 'KeyW')) fire();
        else if (d && (k === 'KeyC' || k === 'KeyS' || k === 'ShiftLeft' || k === 'ShiftRight')) swapOrbs();
      },
      st() {
        return {
          chain: chain.length,
          spawned,
          totalOrbs,
          curCol,
          nextCol,
          aimAng,
          combo,
          revT,
          slowT,
          laserT,
          score,
        };
      },
      cheepsAnchor() {
        if (chain.length > 0) {
          const mid = chain[Math.floor(chain.length / 2)];
          const [ox, oy] = posAt(mid.s);
          return { x: Math.round(ox), y: Math.round(oy) };
        }
        return { x: 24, y: tall ? 96 : 72 };
      },
      cheepsApply(ev) {
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        // Mode 0: slime-coat up to 2 chain orbs
        if (mode === 0 && chain.length > 0) {
          let last = null;
          const picks = Math.min(2, chain.length);
          for (let i = 0; i < picks; i++) {
            const target = chain.find((o) => !o.slimed) || chain[0];
            target.slimed = true;
            const [ox, oy] = posAt(target.s);
            burst(ox, oy, '#88ff44', 6);
            last = { x: Math.round(ox), y: Math.round(oy) };
          }
          if (last) return { pawTarget: last };
        }
        // Mode 2: mischievously swap marble color (nextCol while aiming so shots aren't unfairly hijacked)
        if (mode === 2) {
          const alive = aliveColors();
          if (aiming) {
            const alt = alive.filter((c) => c !== nextCol);
            nextCol = alt.length ? pick(alt) : ((nextCol + 1) % numCols);
          } else {
            const alt = alive.filter((c) => c !== curCol);
            curCol = alt.length ? pick(alt) : ((curCol + 1) % numCols);
          }
          burst(CX, cy - 8, '#9aff44', 8);
          api.popnum(CX, cy - 28, 'ПОДМЕНА!', '#9aff66', 0.8);
          snd('whoosh');
          return { pawTarget: { x: CX, y: cy - 8 } };
        }
        // Mode 1: trigger 1.6s green-sparked chain surge
        surgeT = 1.6;
        burst(CX, cy - 16, '#88ff44', 6);
        api.popnum(CX, cy - 28, 'УСКОРЕНИЕ!', '#9aff66', 0.8);
        return { pawTarget: { x: CX, y: cy - 16 } };
      },
      cheepsBonked() {
        surgeT = 0;
        for (let i = 0; i < chain.length; i++) {
          if (chain[i].slimed) chain[i].slimed = false;
        }
      },
    };
  };
});
