'use strict';
MINI.register('dig', (M) => {
  const {
    RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, easeOf,
    mp, drawM, mkSpring, gSpring, gSquish, pxText, mgDiffuse, tile, api,
  } = M;

  // =====================================================================
  // dig — «Клад в пещере» (4-Biome Crystal Cavern Digger)
  // 7 columns x TILE = 22 (gridX = 13, playfield width = 154, 13+154+13 = 180)
  // Flanked by carved wooden mine-shaft support timbers & wall lanterns.
  // =====================================================================

  const COLS = 7;
  const TILE = 22;
  const GRID_X = 13; // 13 + 7*22 + 13 = 180 (RW)
  const GRID_W = COLS * TILE; // 154

  const SWING_DUR = 0.18;
  const SLIDE_DUR = 0.11;
  const TREMBLE_DUR = 0.68;
  const REPEAT_DUR = 0.145;
  const INV_DUR = 1.1;

  // Cell types:
  // 0 empty, 1 dirt, 2 rock (2hp), 3 obsidian, 4 gem, 5 boulder, 6 chest, 7 slime, 8 lantern, 9 tnt, 10 relic

  const BIOMES = [
    {
      name: 'Sandstone & Emerald Roots',
      back: '#341e16', backBand: '#46291c', backBandHi: '#583524', backPillar: '#241410', backSpeck: '#6a442e',
      dirt: '#9e6234', dirtMid: '#864f28', dirtHi: '#d48d4e', dirtDk: '#522c16', dirtPeb: '#f2c278',
      crust: '#2aa856', crustHi: '#78f29c', crustDk: '#1a6c38',
      tendril: '#268448',
      fossil: '#ead2a8', fossilDk: '#6c4828',
      stalCol: '#8a7a72', stalHi: '#e4d4c6', stalDk: '#3a2c26',
      dripCol: '#9ee8ff', sporeCol: '#d8ff88',
      batCol: '#241628', batEye: '#ff6e78',
      rock: '#6c5a56', rockHi: '#a8928a', rockDk: '#382a2a', rockCrk: '#1c1214', vein: '#56e888',
      gemPair: [0, 1], // ruby & emerald
      glowTint: '#ffe888', edgeCol: '#20100c',
      timber: '#844e26', timberHi: '#be7c44', timberDk: '#422212',
      ambientHex: '#20120c', ambientAlpha: 0.14,
      shadowTint: '#0c1428',
    },
    {
      name: 'Sapphire Crystal Grotto',
      back: '#18243e', backBand: '#223456', backBandHi: '#2e4672', backPillar: '#10182a', backSpeck: '#3c5c94',
      dirt: '#344e7a', dirtMid: '#283e66', dirtHi: '#5278b0', dirtDk: '#182642', dirtPeb: '#9ad4ff',
      crust: '#32c6f0', crustHi: '#bdf8ff', crustDk: '#1a7498',
      tendril: '#2c9cc4',
      fossil: '#bce8ff', fossilDk: '#244068',
      stalCol: '#4cc8f4', stalHi: '#d8fcff', stalDk: '#1c5482',
      dripCol: '#a6f4ff', sporeCol: '#7ef4ff',
      batCol: '#141a34', batEye: '#72f6ff',
      rock: '#3a4a6a', rockHi: '#7490c2', rockDk: '#1c243a', rockCrk: '#0c1220', vein: '#54ecff',
      gemPair: [2, 3], // sapphire & topaz
      glowTint: '#8ce8ff', edgeCol: '#101a2e',
      timber: '#704e32', timberHi: '#a47850', timberDk: '#362418',
      ambientHex: '#101c34', ambientAlpha: 0.16,
      shadowTint: '#08142a',
    },
    {
      name: 'Volcanic Gold Foundry',
      back: '#26141a', backBand: '#361e24', backBandHi: '#4a282e', backPillar: '#1a0c12', backSpeck: '#643438',
      dirt: '#503034', dirtMid: '#3e2428', dirtHi: '#784844', dirtDk: '#241216', dirtPeb: '#f8c25c',
      crust: '#ea7620', crustHi: '#ffe062', crustDk: '#9a3614',
      tendril: '#ff6e28',
      fossil: '#ffcb6e', fossilDk: '#4a2018',
      stalCol: '#5e4444', stalHi: '#ffaa54', stalDk: '#221416',
      dripCol: '#ffbe48', sporeCol: '#ff9c38',
      batCol: '#24101a', batEye: '#ffe048',
      rock: '#48343a', rockHi: '#825c62', rockDk: '#24161c', rockCrk: '#ff8a2c', vein: '#ffd648',
      gemPair: [3, 0], // gold nuggets & rubies
      glowTint: '#ffbe62', edgeCol: '#180c10',
      timber: '#784026', timberHi: '#ae683a', timberDk: '#3c1e12',
      ambientHex: '#1c0e0e', ambientAlpha: 0.14,
      shadowTint: '#160c1a',
    },
    {
      name: 'Amethyst Ancient Vault',
      back: '#201434', backBand: '#2e1e4a', backBandHi: '#3e2864', backPillar: '#140c24', backSpeck: '#543884',
      dirt: '#462e66', dirtMid: '#382454', dirtHi: '#6c4a96', dirtDk: '#201234', dirtPeb: '#dfc0ff',
      crust: '#a258ee', crustHi: '#ecc4ff', crustDk: '#5c2898',
      tendril: '#7a3ec2',
      fossil: '#e6c8ff', fossilDk: '#381e5c',
      stalCol: '#b064f4', stalHi: '#f4d8ff', stalDk: '#462076',
      dripCol: '#d8b4ff', sporeCol: '#e4a4ff',
      batCol: '#1a0e2c', batEye: '#ea9aff',
      rock: '#42345c', rockHi: '#7e66a6', rockDk: '#201832', rockCrk: '#120a20', vein: '#e0aaff',
      gemPair: [4, 5], // amethyst & diamond
      glowTint: '#e2c0ff', edgeCol: '#140a22',
      timber: '#6c4436', timberHi: '#9e6e54', timberDk: '#341e1a',
      ambientHex: '#160c28', ambientAlpha: 0.16,
      shadowTint: '#0c0a22',
    },
  ];

  // 6 Faceted gemstone palettes
  const GEMS = [
    { name: 'ruby', base: '#e63258', hi: '#ffa6ba', sp: '#fff4f8', glow: '#ff4872', shape: 'diamond' },
    { name: 'emerald', base: '#16b8c4', hi: '#72ffff', sp: '#f2ffff', glow: '#48f0ff', shape: 'octagon' },
    { name: 'sapphire', base: '#2c84f0', hi: '#a6dcff', sp: '#f2faff', glow: '#54b4ff', shape: 'spire' },
    { name: 'topaz', base: '#f0b822', hi: '#fff08a', sp: '#fffff4', glow: '#ffd848', shape: 'nugget' },
    { name: 'amethyst', base: '#a448e8', hi: '#e6b8ff', sp: '#faf0ff', glow: '#cc68ff', shape: 'octagon' },
    { name: 'diamond', base: '#7cd8f8', hi: '#e0f8ff', sp: '#ffffff', glow: '#a8ecff', shape: 'diamond' },
  ];

  function spFlash(src) {
    if (!src._flash) {
      const c0 = PX.canvas(src.width, src.height);
      const c = c0.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, src.width, src.height);
      src._flash = c0;
    }
    return src._flash;
  }

  // Subtle background cavern strata strip (tileable vertically, Bayer-dithered transitions)
  function makeBackStrip(bIdx) {
    return once('dig5Back_' + bIdx, () => tile(GRID_W, TILE * 4, (P) => {
      const b = BIOMES[bIdx];
      const w = GRID_W, h = TILE * 4;
      P.r(0, 0, w, h, b.back);
      for (let y = 0; y < h; y += 14) {
        const bh = 6 + ((y >> 4) & 1) * 2;
        for (let x = 0; x < w; x++) {
          const wave = Math.round(Math.sin(x * 0.08 + y * 0.11) * 1.4);
          const wy = clamp(y + wave, 0, h - bh);
          P.vl(x, wy, bh, b.backBand);
          // Warm rim highlight on top lip & subtle 2x2 ordered dither transition below
          if ((x & 1) === 0 && wy > 0) P.p(x, wy, b.backBandHi);
          if (wy + bh < h && ((x + wy) & 1) === 0) P.p(x, wy + bh, b.backBand);
        }
      }
      // Subtle recessed stone pillars with cool/warm rim edges
      for (const px of [16, 70, 124]) {
        P.r(px, 0, 13, h, b.backPillar);
        P.vl(px, 0, h, b.edgeCol);
        P.vl(px + 2, 0, h, b.backBand);
        P.vl(px + 3, 0, h, b.backBandHi);
        P.vl(px + 10, 0, h, b.backBand);
        P.vl(px + 12, 0, h, b.edgeCol);
        // Carved stone mortar notches along pillars
        for (let my = 8; my < h; my += 18) {
          P.hl(px + 2, my, 9, b.backPillar);
          P.hl(px + 2, my + 1, 9, b.backBand);
        }
      }
      // Background pebbles, fossils & mineral flecks
      for (let i = 0; i < 40; i++) {
        const sx = Math.floor(PX.hash(i, 1, 73 + bIdx) * (w - 5));
        const sy = Math.floor(PX.hash(i, 2, 89 + bIdx) * (h - 4));
        if (i % 9 === 0) {
          // Subtle recessed background fossil crack
          P.p(sx, sy, b.backBandHi); P.p(sx + 1, sy, b.backSpeck);
          P.p(sx + 2, sy + 1, b.backSpeck); P.p(sx + 1, sy + 2, b.backBandHi);
        } else if (i % 5 === 0) {
          P.r(sx, sy, 3, 2, b.backSpeck);
          P.p(sx, sy, b.backBandHi);
        } else {
          P.p(sx, sy, b.backSpeck);
        }
      }
    }));
  }

  // Protruding ceiling quartz / crystal stalactite cluster (14x9)
  function spStalactite(bIdx, v) {
    const varIdx = v & 1;
    return once('dig5Stal_' + bIdx + '_' + varIdx, () => tile(14, 9, (P) => {
      const b = BIOMES[bIdx];
      if (varIdx === 0) {
        // Double tapered quartz stalactite hanging from y=0
        P.r(2, 0, 5, 2, b.stalDk);
        P.r(3, 0, 3, 5, b.stalCol);
        P.vl(3, 0, 5, b.stalHi);
        P.vl(5, 0, 4, b.stalDk);
        P.p(4, 5, b.stalCol); P.p(4, 6, b.stalHi); P.p(4, 7, '#ffffff');
        // Secondary smaller spire
        P.r(8, 0, 4, 2, b.stalDk);
        P.r(9, 0, 2, 4, b.stalCol);
        P.p(9, 0, b.stalHi); P.p(9, 3, b.stalHi); P.p(10, 4, b.stalDk);
      } else {
        // Angled crystal cluster with glowing tip
        P.r(4, 0, 6, 2, b.stalDk);
        P.r(5, 0, 4, 4, b.stalCol);
        P.vl(5, 0, 4, b.stalHi);
        P.r(6, 4, 2, 3, b.stalCol);
        P.p(6, 5, b.stalHi); P.p(6, 7, '#ffffff'); P.p(7, 6, b.stalDk);
        // Side nubs
        P.p(3, 1, b.stalCol); P.p(3, 2, b.stalHi);
        P.p(10, 1, b.stalDk); P.p(10, 2, b.stalCol);
      }
    }));
  }

  // Fluttering pixel cave bat (14x9, 2-frame wingbeat)
  function spBat(bIdx, fr) {
    const f = fr & 1;
    return once('dig5Bat_' + bIdx + '_' + f, () => tile(14, 9, (P) => {
      const b = BIOMES[bIdx];
      // Body & ears
      P.r(5, 3, 4, 4, b.batCol);
      P.p(5, 2, b.batCol); P.p(8, 2, b.batCol);
      P.p(6, 4, b.batEye); P.p(8, 4, b.batEye);
      if (f === 0) {
        // Wings raised up (anticipation/upstroke)
        P.r(2, 1, 3, 3, b.batCol);
        P.p(1, 0, b.batCol); P.p(0, 1, b.batCol); P.p(2, 1, b.backSpeck);
        P.r(9, 1, 3, 3, b.batCol);
        P.p(12, 0, b.batCol); P.p(13, 1, b.batCol); P.p(11, 1, b.backSpeck);
        P.p(4, 3, b.batCol); P.p(9, 3, b.batCol);
      } else {
        // Wings swept down (power downstroke)
        P.r(2, 4, 3, 3, b.batCol);
        P.p(1, 5, b.batCol); P.p(0, 7, b.batCol); P.p(2, 4, b.backSpeck);
        P.r(9, 4, 3, 3, b.batCol);
        P.p(12, 5, b.batCol); P.p(13, 7, b.batCol); P.p(11, 4, b.backSpeck);
        P.p(4, 5, b.batCol); P.p(9, 5, b.batCol);
      }
    }));
  }

  // Carved wooden mine-shaft support timbers (13 x TILE)
  function makeTimberTile(bIdx, hasLantern) {
    return once('dig4Tim_' + bIdx + '_' + (hasLantern ? 1 : 0), () => tile(GRID_X, TILE, (P) => {
      const b = BIOMES[bIdx];
      // Outer rock wall fill behind post
      P.r(0, 0, GRID_X, TILE, b.edgeCol);
      P.r(0, 0, 5, TILE, b.dirtDk);
      P.p(2, 4, b.dirt); P.p(3, 12, b.dirt); P.p(1, 18, b.dirt);

      // Sturdy vertical wooden shaft post (x: 5..12)
      P.r(5, 0, 7, TILE, b.timber);
      P.vl(5, 0, TILE, b.timberDk);
      P.vl(6, 0, TILE, b.timberDk);
      P.vl(10, 0, TILE, b.timberHi);
      P.vl(11, 0, TILE, b.timberDk);
      P.vl(12, 0, TILE, '#1a0e0a');

      // Subtle vertical wood grain
      P.vl(8, 2, 7, b.timberDk);
      P.vl(9, 11, 8, b.timberHi);

      // Horizontal timber collar & brass rivets
      P.r(4, 0, 8, 3, b.timberDk);
      P.hl(5, 1, 6, b.timberHi);
      P.p(6, 1, '#ffd25a'); P.p(9, 1, '#d89a2a');
      P.p(6, TILE - 3, '#ffd25a'); P.p(9, TILE - 3, '#d89a2a');

      // Diagonal brace bracket
      P.p(4, 4, b.timberDk); P.p(5, 4, b.timberHi);
      P.p(4, 5, b.timber); P.p(3, 6, b.timberDk);

      if (hasLantern) {
        // Wall-mounted iron bracket & tiny brass oil lamp body
        P.r(1, 6, 4, 2, '#2a2224');
        P.r(0, 8, 5, 6, '#382a20');
        P.r(1, 9, 3, 4, '#ffca44');
        P.p(2, 10, '#ffffff');
        P.hl(0, 14, 5, '#b8882c');
      }
    }));
  }

  // Soft stratified dirt block with 4-bit autotiling, mossy/pebble top edges & glowing fossils (22x22)
  function makeDirtTile(bIdx, mask, variant) {
    const v = variant & 1;
    return once('dig5D_' + bIdx + '_' + mask + '_' + v, () => tile(TILE, TILE, (P, cx) => {
      const b = BIOMES[bIdx];
      const topOpen = !(mask & 1);
      const rightOpen = !(mask & 2);
      const botOpen = !(mask & 4);
      const leftOpen = !(mask & 8);

      P.r(0, 0, TILE, TILE, b.dirt);

      // Curved multi-layered strata bands (hue-shifted warm hi -> mid -> cool shadow)
      const s1 = 5 + v * 3;
      const s2 = 13 - v * 2;
      for (let x = 0; x < TILE; x++) {
        const w1 = Math.round(Math.sin(x * 0.36 + v * 2.1) * 0.9);
        const w2 = Math.round(Math.cos(x * 0.30 + v * 1.3) * 0.8);
        if (s1 + w1 >= 2 && s1 + w1 < TILE - 3) {
          P.p(x, s1 + w1, b.dirtMid);
          P.p(x, s1 + w1 + 1, b.dirtHi);
          if ((x & 3) === 0 && s1 + w1 + 2 < TILE - 2) P.p(x, s1 + w1 + 2, b.dirtPeb);
        }
        if (s2 + w2 >= 2 && s2 + w2 < TILE - 3) {
          P.p(x, s2 + w2, b.dirtDk);
          if ((x & 1) === 0) P.p(x, s2 + w2 + 1, b.dirtMid);
        }
      }

      // Embedded pebbles, glowing crystal flecks & occasional spiral ammonite fossil
      for (let i = 0; i < 6; i++) {
        const px = 3 + Math.floor(PX.hash(i, v + mask, 19 + bIdx) * (TILE - 8));
        const py = 4 + Math.floor(PX.hash(i, v + mask, 37 + bIdx) * (TILE - 9));
        if (i === 0) {
          P.r(px, py, 3, 2, b.dirtDk);
          P.p(px, py, b.dirtPeb);
          P.p(px + 2, py + 1, b.dirtMid);
        } else if (i === 1 && v === 1) {
          // Tiny embedded crystal glint shard
          P.p(px, py, b.crustHi);
          P.p(px + 1, py + 1, b.crust);
          P.p(px, py + 1, b.crustDk);
        } else {
          P.p(px, py, i % 2 ? b.dirtDk : b.dirtHi);
        }
      }
      // Subtle embedded fossil spiral on select masked tiles (variant 1, deterministic)
      if (v === 1 && ((mask & 5) === 5) && (mask % 3 === 1)) {
        const fx0 = 11, fy0 = 10;
        P.p(fx0, fy0, b.fossilDk);
        P.p(fx0 + 1, fy0, b.fossil); P.p(fx0 + 2, fy0 + 1, b.fossil);
        P.p(fx0 + 1, fy0 + 2, b.fossil); P.p(fx0, fy0 + 2, b.fossilDk);
        P.p(fx0 - 1, fy0 + 1, b.fossil); P.p(fx0, fy0 - 1, b.fossil);
        P.p(fx0 + 1, fy0 + 1, b.crustHi); // faint mineral glow inside fossil!
      }

      if (topOpen) {
        // Rich auto-tiled mossy / sandstone pebble top crust
        P.hl(0, 0, TILE, b.dirtDk);
        P.hl(1, 1, TILE - 2, b.crust);
        P.hl(2, 2, TILE - 4, b.crustHi);
        P.hl(1, 3, TILE - 2, b.crustDk);
        for (let x = 2; x < TILE - 2; x += 3) {
          const dip = Math.floor(PX.hash(x, v, 53 + bIdx) * 3);
          if (dip > 0) {
            P.vl(x, 2, dip + 2, b.crust);
            P.p(x, 2 + dip + 1, b.crustDk);
          }
          if (dip === 2 && x + 1 < TILE - 2) {
            P.p(x + 1, 1, b.crustHi);
            P.p(x + 1, 2, b.crust);
          }
        }
        // Tiny surface pebble / glowing moss bud sitting right along top edge
        const px0 = 5 + ((v * 7 + (mask & 3) * 3) % 10);
        P.p(px0, 0, b.crustHi);
        P.p(px0 + 1, 0, b.dirtPeb);
        P.p(px0 + 1, 1, b.crustHi);
      }
      if (botOpen) {
        P.hl(0, TILE - 1, TILE, '#160c10');
        P.hl(0, TILE - 2, TILE, b.dirtDk);
        P.hl(1, TILE - 3, TILE - 2, b.dirtMid);
        for (let x = 3; x < TILE - 3; x += 5) {
          const tLen = 1 + Math.floor(PX.hash(x, v + bIdx, 97) * 3);
          P.vl(x, TILE - 2, tLen, b.tendril);
          if (bIdx === 1 && tLen >= 2) P.p(x, TILE - 1, b.crustHi);
          if (bIdx === 2 && tLen >= 2) P.p(x, TILE - 1, '#ffe066');
          if (bIdx === 3 && tLen >= 2) P.p(x, TILE - 1, b.stalHi);
        }
      }
      if (leftOpen) {
        P.vl(0, 0, TILE, '#1a1014');
        P.vl(1, 1, TILE - 2, b.dirtHi);
        P.vl(2, 2, TILE - 4, b.dirtMid);
      }
      if (rightOpen) {
        P.vl(TILE - 1, 0, TILE, '#160c10');
        P.vl(TILE - 2, 1, TILE - 2, b.dirtDk);
      }

      // Rounded outer corners (clean selective outline)
      if (topOpen && leftOpen) {
        cx.clearRect(0, 0, 2, 1); cx.clearRect(0, 1, 1, 1);
        P.p(1, 1, b.dirtDk); P.p(2, 1, b.crustHi);
      }
      if (topOpen && rightOpen) {
        cx.clearRect(TILE - 2, 0, 2, 1); cx.clearRect(TILE - 1, 1, 1, 1);
        P.p(TILE - 2, 1, b.dirtDk);
      }
      if (botOpen && leftOpen) {
        cx.clearRect(0, TILE - 1, 2, 1); cx.clearRect(0, TILE - 2, 1, 1);
        P.p(1, TILE - 2, '#160c10');
      }
      if (botOpen && rightOpen) {
        cx.clearRect(TILE - 2, TILE - 1, 2, 1); cx.clearRect(TILE - 1, TILE - 2, 1, 1);
        P.p(TILE - 2, TILE - 2, '#160c10');
      }
    }));
  }

  // Cracked Stone (2 hits, 22x22)
  function makeRockTile(bIdx, damaged) {
    return once('dig4Rk_' + bIdx + '_' + (damaged ? 1 : 0), () => SPX(TILE, TILE, (a) => {
      const b = BIOMES[bIdx];
      const m = a.mat('rk4_' + bIdx, b.rock, 2, { rim: true });
      a.rbox(1, 1, TILE - 1, TILE - 1, 4, IT, m);
    }, (d) => {
      const b = BIOMES[bIdx];
      d.hline(4, 17, 2, b.rockHi);
      d.px(5, 6, b.vein); d.px(6, 7, b.vein); d.px(7, 7, b.vein);
      d.px(14, 13, b.vein); d.px(15, 14, b.vein); d.px(15, 15, b.vein);
      d.px(8, 10, b.rockCrk); d.px(9, 11, b.rockCrk); d.px(10, 11, b.rockCrk);
      if (damaged) {
        // Bright high-contrast crack lines so player sees it's 1 hit left!
        const hi = bIdx === 2 ? '#ffe078' : '#e6eef8';
        d.hline(4, 9, 6, b.rockCrk);
        d.px(9, 7, b.rockCrk); d.px(10, 8, hi); d.px(11, 9, b.rockCrk);
        d.px(12, 10, hi); d.px(13, 11, b.rockCrk); d.px(14, 12, hi);
        d.px(15, 13, b.rockCrk); d.px(16, 14, b.rockCrk);
        d.px(8, 12, hi); d.px(7, 14, b.rockCrk); d.px(6, 16, hi);
      }
    }));
  }

  // Indestructible Obsidian Pillar (22x22)
  function makeObsidianTile(bIdx) {
    return once('dig4Obs_' + bIdx, () => SPX(TILE, TILE, (a) => {
      const m = a.mat('obs4_' + bIdx, '#2a1e3e', 2, { spec: true });
      a.rbox(1, 1, TILE - 1, TILE - 1, 3, IT, m);
    }, (d) => {
      const b = BIOMES[bIdx];
      d.hline(4, 17, 2, '#6a5696');
      d.hline(4, 11, 3, '#9a84cc');
      d.px(5, 14, '#140c20'); d.px(6, 13, '#140c20');
      d.px(14, 6, b.vein); d.px(15, 7, '#3b2c5c');
      d.hline(5, 16, 18, '#140c20');
    }));
  }

  // Cheeps Green Slime Block (22x22)
  function makeSlimeTile() {
    return once('dig4Slime', () => SPX(TILE, TILE, (a) => {
      const m = a.mat('slm4', '#6cd628', 1, { spec: true });
      a.ell(11, 10, 9.2, 7.8, IT, m);
      a.ell(5.5, 17, 2.3, 3.0, IT, m);
      a.ell(16, 16, 2.8, 3.5, IT, m);
    }, (d) => {
      d.hline(6, 11, 5, '#e8ffa4');
      d.px(5, 6, '#e8ffa4');
      d.px(14, 8, '#d8ff88');
      d.px(16, 18, '#d8ff88');
      d.px(8, 12, '#3c8c14'); d.px(9, 13, '#3c8c14');
    }));
  }

  // Proper Faceted 3D SPX Gemstones (16x16)
  function spGem(gc) {
    return once('dig4Gem_' + gc, () => SPX(16, 16, (a) => {
      const g = GEMS[gc % GEMS.length];
      const mat = a.mat('gm4_' + g.name, g.base, 2, { spec: true, rim: true });
      if (g.shape === 'octagon') {
        a.poly([[5, 2], [11, 2], [14, 5], [14, 11], [11, 14], [5, 14], [2, 11], [2, 5]], IT, mat);
      } else if (g.shape === 'spire') {
        a.poly([[8, 1], [14, 6], [12, 14], [4, 14], [2, 6]], IT, mat);
      } else if (g.shape === 'nugget') {
        a.poly([[4, 11], [5, 4], [10, 2], [13, 4], [12, 10], [8, 14]], IT, mat);
      } else {
        // Classic faceted cut diamond
        a.poly([[8, 1], [14, 7], [8, 14], [2, 7]], IT, mat);
      }
    }, (d) => {
      const g = GEMS[gc % GEMS.length];
      // Crisp white corner highlight + facet bevel
      d.px(6, 4, g.sp); d.px(7, 4, g.sp);
      d.px(5, 5, g.hi); d.px(6, 5, g.hi);
      d.px(8, 5, g.hi); d.px(9, 6, g.hi);
      d.px(10, 11, '#1a0e1a'); d.px(9, 12, '#1a0e1a');
      d.px(4, 9, g.hi);
    }));
  }

  // Heavy Round Mossy Grey Boulder (20x20)
  function spBoulder() {
    return once('dig4Bld', () => SPX(20, 20, (a) => {
      const rock = a.mat('bld4R', '#80767a', 2, { rim: true });
      a.ell(10, 10, 8.4, 8.0, IT, rock);
      a.ell(7.5, 5.5, 3.8, 2.3, IT, a.mat('bld4M', '#5c943c', 1));
    }, (d) => {
      d.hline(6, 10, 4, '#98d65e');
      d.hline(11, 14, 5, '#d4ccca');
      d.px(12, 10, '#2a2226'); d.px(13, 11, '#2a2226'); d.px(13, 12, '#2a2226');
      d.px(5, 12, '#2a2226'); d.px(6, 13, '#2a2226');
      d.hline(6, 14, 16, '#383034');
    }));
  }

  // Glowing Oil Lantern Pickup (16x18)
  function spLantern() {
    return once('dig4Lan', () => SPX(16, 18, (a) => {
      const metal = a.mat('ln4M', '#c49230', 2, { spec: true });
      const glass = a.mat('ln4G', '#ffea7a', 1, { spec: true });
      a.rbox(5, 2, 11, 5, 1, IT, metal);
      a.rbox(4, 5, 12, 13, 2, IT, glass);
      a.rbox(3, 13, 13, 16, 1, IT, metal);
    }, (d) => {
      d.hline(6, 9, 2, '#fff098');
      d.px(7, 8, '#ffffff'); d.px(8, 8, '#ffffff'); d.px(7, 9, '#ffffff'); d.px(8, 9, '#fff6a0');
      d.px(7, 10, '#ff9828'); d.px(8, 10, '#ff9828');
      d.hline(5, 11, 14, '#e6b848');
    }));
  }

  // Ornate Golden Treasure Chest (22x20)
  function spChest(open) {
    return once('dig4Ch_' + (open ? 1 : 0), () => SPX(22, 20, (a) => {
      const wood = a.mat('ch4W', '#9c5222', 2);
      const gold = a.mat('ch4G', '#ffd23a', 2, { spec: true });
      a.rbox(2, 9, 20, 18, 2, IT, wood);
      if (open) {
        a.rbox(2, 2, 20, 9, 2, IT, wood);
        a.rbox(2, 7, 20, 10, 1, IT, gold);
        a.ell(11, 10, 6.2, 2.6, IT, a.mat('ch4C', '#ffe84a', 1, { spec: true }));
      } else {
        a.rbox(2, 4, 20, 10, 3, IT, wood);
        a.rbox(2, 9, 20, 11, 1, IT, gold);
      }
      a.rbox(4, open ? 2 : 5, 6, 18, 0, IT, gold);
      a.rbox(16, open ? 2 : 5, 18, 18, 0, IT, gold);
      a.rbox(9, 8, 13, 13, 1, IT, gold);
    }, (d) => {
      d.hline(4, 17, open ? 3 : 5, '#e89e52');
      d.px(10, 10, '#fff8c8'); d.px(11, 10, '#fff8c8');
      d.px(10, 11, '#7a4a0c');
      if (open) {
        d.hline(7, 14, 9, '#ffffff');
        d.px(8, 8, '#fff6a8'); d.px(12, 7, '#ffe052');
      } else {
        d.hline(7, 14, 4, '#ffe888');
      }
    }));
  }

  // Animated Cave Beetle (18x12, 4-frame leg scuttle)
  function spBeetle(fr) {
    return once('dig4Btl_' + (fr & 3), () => SPX(18, 12, (a) => {
      const shell = a.mat('bt4S', '#a82c5a', 2, { spec: true, rim: true });
      const head = a.mat('bt4H', '#3e1a2e', 1);
      const leg = a.mat('bt4L', '#2c1420', 0);
      const ph = fr & 3;
      const ly0 = ph === 1 ? -1 : ph === 3 ? 1 : 0;
      const ly1 = ph === 1 ? 1 : ph === 3 ? -1 : 0;
      a.tube([[3, 8, 1], [2, 11 + ly0, 1]], IT, leg);
      a.tube([[8, 8, 1], [8, 11 + ly1, 1]], IT, leg);
      a.tube([[12, 8, 1], [13, 11 + ly0, 1]], IT, leg);
      a.ell(8, 6, 5.5, 4.0, IT, shell);
      a.ell(13.5, 6, 2.5, 2.3, IT, head);
    }, (d) => {
      d.hline(5, 10, 3, '#ff90b8');
      d.px(7, 4, '#ffd4e6');
      d.hline(4, 12, 6, '#641a38');
      d.px(14, 5, '#ffe866');
      d.px(15, 3, '#ffbe48');
    }));
  }

  // Miner's Hard Hat with glowing headlamp (18x11, mirrored cleanly for face = -1)
  function helmetSpr(face) {
    const f = face < 0 ? -1 : 1;
    return once('dig4Hat_' + f, () => {
      const base = once('dig4Hat_base', () => SPX(18, 11, (a) => {
        const yel = a.mat('ht4Y', '#ffd02a', 1, { spec: true });
        const rim = a.mat('ht4R', '#d89a14', 1);
        const lamp = a.mat('ht4L', '#fff8c8', 1, { spec: true });
        a.ell(9, 5.5, 6.2, 4.2, IT, yel);
        a.rbox(1, 7, 17, 9, 1, IT, rim);
        a.rbox(11, 3, 16, 7, 1, IT, lamp);
      }, (d) => {
        d.hline(5, 10, 2, '#fff8b8');
        d.hline(12, 15, 4, '#ffffff');
        d.px(14, 5, '#d8f4ff');
        d.hline(2, 15, 8, '#a86e0c');
      }));
      if (f === 1) return base;
      const c0 = PX.canvas(base.width, base.height);
      const cx = c0.getContext('2d');
      cx.save();
      cx.translate(base.width, 0);
      cx.scale(-1, 1);
      cx.drawImage(base, 0, 0);
      cx.restore();
      return c0;
    });
  }

  // Red-banded Cave TNT Barrel with sparking fuse (18x20)
  function spTnt() {
    return once('dig4Tnt', () => SPX(18, 20, (a) => {
      const red = a.mat('tnt4R', '#d62828', 2, { spec: true, rim: true });
      const hoop = a.mat('tnt4H', '#362e34', 1);
      const fuse = a.mat('tnt4F', '#d8b46c', 0);
      a.rbox(3, 5, 15, 18, 2, IT, red);
      a.rbox(2, 6, 16, 8, 1, IT, hoop);
      a.rbox(2, 14, 16, 16, 1, IT, hoop);
      a.tube([[9, 5, 1], [11, 2, 1]], IT, fuse);
    }, (d) => {
      d.hline(5, 12, 9, '#ffd868');
      d.px(5, 10, '#1e1010'); d.px(6, 10, '#fff4c8');
      d.px(8, 10, '#1e1010'); d.px(9, 10, '#fff4c8'); d.px(10, 10, '#1e1010');
      d.px(12, 10, '#fff4c8');
      d.hline(5, 12, 12, '#ff6a4c');
      d.px(12, 1, '#fff8b8'); d.px(13, 2, '#ff9828');
      d.hline(4, 7, 6, '#90848c');
    }));
  }

  // Golden Ancient Idol / Relic (18x18)
  function spRelic() {
    return once('dig4Relic', () => SPX(18, 18, (a) => {
      const gold = a.mat('rl4G', '#f0b822', 2, { spec: true, rim: true });
      const gem = a.mat('rl4E', '#38e8c8', 1, { spec: true });
      const base = a.mat('rl4B', '#b87618', 1);
      a.rbox(4, 13, 14, 16, 1, IT, base);
      a.rbox(5, 7, 13, 13, 2, IT, gold);
      a.ell(9, 5.5, 4.2, 3.6, IT, gold);
      a.ell(9, 10, 1.8, 1.8, IT, gem);
    }, (d) => {
      d.hline(7, 11, 3, '#fff6a8');
      d.px(7, 5, '#1e1208'); d.px(11, 5, '#1e1208');
      d.px(8, 9, '#d8fff4'); d.px(9, 10, '#ffffff');
      d.hline(5, 12, 14, '#ffe066');
    }));
  }

  // Crisp pixel-art Pickaxe sprites (18x18), anchored around handle grip (7, 9)
  // Poses: 'idleR', 'idleL', 'upR', 'slamR', 'upL', 'slamL', 'upD', 'slamD'
  function pickaxeSpr(pose, golden) {
    const key = (golden ? 'dig4PkG_' : 'dig4Pk_') + pose;
    return once(key, () => {
      const mirrorX = (src) => {
        const c0 = PX.canvas(src.width, src.height);
        const cx = c0.getContext('2d');
        cx.save();
        cx.translate(src.width, 0);
        cx.scale(-1, 1);
        cx.drawImage(src, 0, 0);
        cx.restore();
        return c0;
      };
      if (pose === 'idleL') return mirrorX(pickaxeSpr('idleR', golden));
      if (pose === 'upL') return mirrorX(pickaxeSpr('upR', golden));
      if (pose === 'slamL') return mirrorX(pickaxeSpr('slamR', golden));

      return SPX(18, 18, (a) => {
        const wood = a.mat(golden ? 'pk4WG' : 'pk4W', golden ? '#b86c22' : '#9c5a2a', 1);
        const steel = a.mat(golden ? 'pk4SG' : 'pk4S', golden ? '#ffd83a' : '#c8dcf0', 2, { spec: true, rim: true });
        if (pose === 'idleR') {
          a.tube([[6, 11, 1.2], [11, 4, 1.2]], IT, wood);
          a.poly([[7, 2], [14, 3], [16, 7], [10, 5]], IT, steel);
        } else if (pose === 'upR') {
          a.tube([[8, 12, 1.2], [5, 4, 1.2]], IT, wood);
          a.poly([[1, 6], [5, 2], [10, 3], [6, 6]], IT, steel);
        } else if (pose === 'slamR') {
          a.tube([[4, 9, 1.2], [14, 10, 1.2]], IT, wood);
          a.poly([[12, 4], [16, 9], [14, 15], [11, 10]], IT, steel);
        } else if (pose === 'upD') {
          a.tube([[8, 13, 1.2], [8, 3, 1.2]], IT, wood);
          a.poly([[3, 5], [8, 2], [13, 5], [8, 5]], IT, steel);
        } else { // 'slamD'
          a.tube([[7, 4, 1.2], [9, 14, 1.2]], IT, wood);
          a.poly([[4, 12], [9, 16], [14, 12], [9, 13]], IT, steel);
        }
      }, (d) => {
        const hi = golden ? '#fffbe0' : '#ffffff';
        const sub = golden ? '#ffe866' : '#e0f4ff';
        if (pose === 'idleR') {
          d.hline(9, 13, 3, hi);
        } else if (pose === 'upR') {
          d.px(5, 3, hi); d.px(4, 3, sub);
        } else if (pose === 'slamR') {
          // Bright spark crescent smear
          d.px(13, 3, hi); d.px(15, 5, sub);
          d.px(16, 8, hi); d.px(16, 11, '#fff098'); d.px(14, 14, hi);
        } else if (pose === 'upD') {
          d.hline(6, 10, 3, hi);
        } else {
          d.px(6, 14, '#fff098'); d.px(9, 16, hi); d.px(12, 14, '#fff098');
        }
      });
    });
  }

  function Dig() {
    let L = 1, biome = 0, rows = 0, targetDepth = 16;
    let grid = [];
    let beetles = [];
    let pCol = 3, pRow = 1, face = 1;
    let visX = 3 * TILE, visY = 1 * TILE;
    let slideStartX = 0, slideStartY = 0, slideT = 0;
    let swingT = 0, digDir = 0; // -1 left, 0 down, 1 right
    let bufDir = null;
    let stride = 0;
    let torch = 1, torchWarnCd = 0, maxDepth = 0, inv = 0;
    let camY = 0, targetCamY = 0;
    let abSq = mkSpring();
    let ptrDown = false, ptrX = 0, ptrY = 0, ptrDragged = false, ptrMode = null;
    let padPressed = null, heldDir = null, heldKeyDir = null, repeatTimer = 0;
    let levelCleared = false, clearT = 0, flashT = 0, flashLight = 0, timeT = 0;
    let tipDismissed = false;
    let gemChain = 0, gemChainTimer = 0, feverT = 0;
    let cheepsModeIdx = 0, cheepsGustT = 0, cheepsSlimePos = null;
    let hitArcs = [];
    let hitSparks = [];
    let swipeTrail = [];
    let padGlow = { L: 0, D: 0, R: 0 };
    let atmoParticles = [];
    let waterDrops = [];
    let splashRings = [];
    let caveBats = [];
    let fireballs = [];
    let beamSwayX = 0, beamSwayY = 0;
    let lmCv = null, lmCtx = null, lmW = 0, lmH = 0;

    const isTall = () => !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chNow = () => (typeof cv !== 'undefined' && cv && cv.height) ? cv.height : RH;
    const topStripY = () => (isTall() ? 62 : 0);
    const topStripH = () => 16;
    const viewTop = () => topStripY() + topStripH(); // 78 on tall, 16 on 320px
    const padH = () => (isTall() ? 64 : 28);
    const padY = () => chNow() - padH();
    const viewBot = () => padY();
    const viewH = () => Math.max(96, viewBot() - viewTop());

    function padButtons() {
      const py = padY();
      if (isTall()) {
        const y0 = py + 6, h = 52;
        return [
          { dir: 'L', x: 6, y: y0, w: 52, h, glyph: '◄' },
          { dir: 'D', x: 64, y: y0, w: 52, h, glyph: '▼' },
          { dir: 'R', x: 122, y: y0, w: 52, h, glyph: '►' },
        ];
      }
      const y0 = py + 3, h = 22;
      return [
        { dir: 'L', x: 6, y: y0, w: 52, h, glyph: '◄' },
        { dir: 'D', x: 64, y: y0, w: 52, h, glyph: '▼' },
        { dir: 'R', x: 122, y: y0, w: 52, h, glyph: '►' },
      ];
    }

    function hitPad(x, y) {
      const btns = padButtons();
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.dir;
      }
      return null;
    }

    function cellScreenX(c) { return GRID_X + c * TILE; }
    function cellScreenY(r) { return viewTop() + Math.round(r * TILE - camY); }
    function emptyCell() { return { t: 0, hp: 0, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 }; }

    function isSolid(r, c) {
      if (c < 0 || c >= COLS || r < 0 || r >= rows) return true;
      return grid[r][c].t !== 0;
    }

    function dirtMask(r, c) {
      let m = 0;
      const solidForTile = (rr, cc) => {
        if (cc < 0 || cc >= COLS || rr < 0 || rr >= rows) return true;
        const t = grid[rr][cc].t;
        return t === 1 || t === 2 || t === 3;
      };
      if (solidForTile(r - 1, c)) m |= 1;
      if (solidForTile(r, c + 1)) m |= 2;
      if (solidForTile(r + 1, c)) m |= 4;
      if (solidForTile(r, c - 1)) m |= 8;
      return m;
    }

    function countType(t) {
      let n = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) if (grid[r][c].t === t) n++;
      return n;
    }

    function hideTip() {
      if (!tipDismissed) {
        tipDismissed = true;
        tip(null);
      }
    }

    function ensureLightmap(lw, lh) {
      if (!lmCv || lmW !== lw || lmH !== lh) {
        lmCv = PX.canvas(lw, lh);
        lmCtx = lmCv.getContext('2d');
        lmW = lw;
        lmH = lh;
      }
      return lmCtx;
    }

    function punchLight(lctx, x, y, r, alpha) {
      if (r <= 1) return;
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
      g.addColorStop(0.55, 'rgba(0,0,0,' + (alpha * 0.55).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    }

    function spawnHitArc(r, c, dir) {
      const cx = c * TILE + 11;
      const cy = r * TILE + 11;
      const gold = feverT > 0;
      const cell = (grid[r] && grid[r][c]) ? grid[r][c] : null;
      const b = BIOMES[biome];
      hitArcs.push({
        x: cx,
        y: cy,
        dir,
        t: 0.16,
        dur: 0.16,
        gold,
      });
      // Directional pickaxe impact sparks & chunky rock debris biased away from struck block face
      const n = gold ? 10 : 8;
      const ox = dir === 'L' ? -5 : dir === 'R' ? 5 : 0;
      const oy = dir === 'D' ? 6 : 0;
      const chipCol = (cell && cell.t === 2) ? b.rockHi : (cell && cell.t === 7) ? '#9cf03c' : b.dirtHi;
      const chipDk = (cell && cell.t === 2) ? b.rockDk : (cell && cell.t === 7) ? '#4ea81c' : b.dirtDk;
      for (let i = 0; i < n; i++) {
        let vx, vy;
        if (dir === 'D') {
          vx = rnd(-68, 68);
          vy = rnd(-82, -20);
        } else if (dir === 'L') {
          vx = rnd(22, 82);
          vy = rnd(-58, 22);
        } else {
          vx = rnd(-82, -22);
          vy = rnd(-58, 22);
        }
        const isChunk = i >= n - 3;
        const col = isChunk
          ? (i % 2 ? chipCol : chipDk)
          : gold
            ? (i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe852' : '#ffb828')
            : (i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fff0a8' : '#a8e0ff');
        hitSparks.push({
          x: cx + ox + rnd(-2, 2),
          y: cy + oy + rnd(-2, 2),
          vx,
          vy,
          t: rnd(isChunk ? 0.24 : 0.15, isChunk ? 0.36 : 0.26),
          dur: isChunk ? 0.36 : 0.26,
          col,
          sz: isChunk ? 2 : (i % 3 === 0 ? 2 : 1),
          chunk: isChunk,
        });
      }
    }

    function pushSwipePoint(x, y) {
      if (swipeTrail.length >= 24) swipeTrail.shift();
      swipeTrail.push({ x, y, t: 0.26, dur: 0.26, sx: rnd(-1.5, 1.5), sy: rnd(-1.5, 1.5) });
    }

    function buildLevel(lv) {
      L = Math.max(1, lv || 1);
      biome = (((L - 1) % 4) + 4) % 4; // cycles safely through all 4 vibrant biomes!
      targetDepth = Math.min(24, 14 + L * 2);
      rows = targetDepth + 2;
      grid = [];
      beetles = [];
      hitArcs = [];
      hitSparks = [];
      swipeTrail = [];
      padGlow.L = 0; padGlow.D = 0; padGlow.R = 0;
      atmoParticles = [];
      waterDrops = [];
      splashRings = [];
      caveBats = [];
      fireballs = [];
      beamSwayX = 0;
      beamSwayY = 0;
      pCol = 3;
      pRow = 1;
      face = 1;
      visX = pCol * TILE;
      visY = pRow * TILE;
      slideStartX = visX;
      slideStartY = visY;
      slideT = 0;
      swingT = 0;
      digDir = 0;
      bufDir = null;
      stride = 0;
      torch = 1;
      torchWarnCd = 0;
      maxDepth = 1;
      inv = 0;
      camY = 0;
      targetCamY = 0;
      levelCleared = false;
      clearT = 0;
      flashT = 0;
      flashLight = 0;
      gemChain = 0;
      gemChainTimer = 0;
      feverT = 0;
      cheepsGustT = 0;
      cheepsSlimePos = null;
      abSq = mkSpring();
      heldDir = null;
      padPressed = null;

      // Biome atmospheric spore fireflies / volcanic embers
      const pCount = biome === 2 ? 16 : 14;
      for (let i = 0; i < pCount; i++) {
        atmoParticles.push({
          x: rnd(GRID_X + 4, GRID_X + GRID_W - 4),
          y: rnd(0, 220),
          vy: biome === 2 ? rnd(12, 26) : biome === 0 ? rnd(-6, -12) : rnd(3, 9),
          ph: rnd(0, 6.28),
          sz: i % 3 === 0 ? 2 : 1,
        });
      }

      // Dripping cave water droplet pool (spawned under solid ceiling edges)
      for (let i = 0; i < 6; i++) {
        waterDrops.push({
          active: false,
          col: Math.floor(rnd(0, COLS)),
          row: Math.floor(rnd(1, targetDepth - 1)),
          x: 0, y: 0, vy: 0,
          wait: rnd(0.4, 2.8),
          swell: 0,
        });
      }

      // Occasional fluttering pixel cave bats
      const batCount = 2;
      for (let i = 0; i < batCount; i++) {
        caveBats.push({
          x: rnd(GRID_X + 16, GRID_X + GRID_W - 16),
          y: rnd(26, Math.min(180, targetDepth * TILE - 32)),
          vx: (i & 1 ? -1 : 1) * rnd(20, 32),
          ph: rnd(0, 6.28),
          bobAmp: rnd(3, 6),
        });
      }

      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
          if (r === rows - 1) {
            row.push({ t: 3, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 });
          } else {
            row.push({ t: 1, hp: 1, gc: 0, v: Math.floor(rnd(0, 2)), bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 });
          }
        }
        grid.push(row);
      }

      // Guaranteed safe winding path
      const safe = {};
      let sc = 3;
      for (let r = 0; r <= targetDepth; r++) {
        safe[r + ',' + sc] = true;
        if (r > 1 && r < targetDepth) {
          const nc = clamp(sc + Math.floor(rnd(-1, 2)), 1, COLS - 2);
          safe[r + ',' + nc] = true;
          sc = nc;
        }
      }
      const stepTo3 = sc < 3 ? 1 : -1;
      for (let c = sc; c !== 3; c += stepTo3) safe[targetDepth + ',' + c] = true;
      safe[targetDepth + ',3'] = true;

      // Bright sunlit entrance chamber (rows 0..1, cols 2..4)
      for (let r = 0; r <= 1; r++) {
        for (let c = 2; c <= 4; c++) {
          grid[r][c] = emptyCell();
          safe[r + ',' + c] = true;
        }
      }
      // Keep row 2 col 3 safe beneath entrance
      safe['2,3'] = true;

      // Bottom treasure chest room
      grid[targetDepth][2] = emptyCell();
      grid[targetDepth][3] = { t: 6, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
      grid[targetDepth][4] = emptyCell();
      safe[targetDepth + ',2'] = true;
      safe[targetDepth + ',4'] = true;

      // Cracked stone scatter (2 hits)
      const rockChance = Math.min(0.24, 0.1 + lv * 0.015);
      for (let r = 2; r < targetDepth; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c].t !== 1) continue;
          if (rnd(0, 1) < rockChance) {
            grid[r][c].t = 2;
            grid[r][c].hp = 2;
          }
        }
      }

      // Indestructible obsidian blocks (never on safe path)
      const obsCount = Math.min(10, 3 + Math.floor(lv * 0.9));
      for (let i = 0; i < obsCount; i++) {
        const r = Math.floor(rnd(2, targetDepth));
        const c = Math.floor(rnd(0, COLS));
        if (safe[r + ',' + c] || grid[r][c].t === 6) continue;
        grid[r][c].t = 3;
        grid[r][c].hp = 99;
      }

      // Beetle patrol tunnels
      for (let r = 4; r < targetDepth - 1; r += Math.floor(rnd(4, 6))) {
        const len = Math.floor(rnd(3, 5));
        const c0 = Math.floor(rnd(0, COLS - len + 1));
        for (let c = c0; c < c0 + len; c++) {
          if (grid[r][c].t !== 3) grid[r][c] = emptyCell();
        }
        beetles.push({
          row: r,
          x: (c0 + Math.floor(len / 2)) * TILE + TILE / 2,
          dir: rnd(0, 1) < 0.5 ? -1 : 1,
          alive: true,
        });
      }

      // Glowing oil-lantern pickups
      const lanCount = Math.min(4, 2 + Math.floor(targetDepth / 9));
      for (let i = 0; i < lanCount; i++) {
        const lr = clamp(Math.floor((i + 1) * targetDepth / (lanCount + 1)), 2, targetDepth - 2);
        const lc = Math.floor(rnd(1, COLS - 1));
        if (grid[lr][lc].t !== 3 && grid[lr][lc].t !== 6) {
          grid[lr][lc] = { t: 8, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        }
      }

      const isHard = (rr, cc) => (cc < 0 || cc >= COLS || rr >= rows || grid[rr][cc].t === 3 || grid[rr][cc].t === 5);
      const wouldSealAny = (br, bc) => {
        const nbrs = [[br - 1, bc], [br, bc - 1], [br, bc + 1]];
        for (let ni = 0; ni < nbrs.length; ni++) {
          const ar = nbrs[ni][0], ac = nbrs[ni][1];
          if (ar < 0 || ar >= targetDepth || ac < 0 || ac >= COLS) continue;
          if (grid[ar][ac].t === 3 || grid[ar][ac].t === 5) continue;
          const bL = (ac - 1 === bc && ar === br) || isHard(ar, ac - 1);
          const bR = (ac + 1 === bc && ar === br) || isHard(ar, ac + 1);
          const bD = (ar + 1 === br && ac === bc) || isHard(ar + 1, ac);
          if (bL && bR && bD) return true;
        }
        return false;
      };

      // Heavy round boulders (never on safe path or sealing all 3 exits L/R/D)
      const bCount = Math.min(10, 4 + Math.floor(lv * 0.8));
      let placedB = 0;
      for (let tries = 0; tries < 90 && placedB < bCount; tries++) {
        const r = Math.floor(rnd(2, targetDepth - 1));
        const c = Math.floor(rnd(0, COLS));
        if (r === 2 && c >= 2 && c <= 4) continue;
        if (safe[r + ',' + c]) continue;
        if (grid[r][c].t === 0 || grid[r][c].t === 3 || grid[r][c].t === 6 || grid[r][c].t === 5 || grid[r][c].t === 8) continue;
        if (r + 1 < rows && grid[r + 1][c].t === 0) continue;
        if (wouldSealAny(r, c)) continue;
        grid[r][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        placedB++;
      }

      // Faceted gem clusters matching the current biome
      const pair = BIOMES[biome].gemPair;
      const clusters = Math.min(11, 6 + Math.floor(lv * 0.5));
      for (let k = 0; k < clusters; k++) {
        const gc = pair[k & 1];
        const size = Math.floor(rnd(2, 4));
        let gr = Math.floor(rnd(2, targetDepth));
        let gcol = Math.floor(rnd(0, COLS));
        for (let s = 0; s < size; s++) {
          if (gr >= 2 && gr < targetDepth && gcol >= 0 && gcol < COLS) {
            const cell = grid[gr][gcol];
            if (cell.t === 1 || cell.t === 2) {
              grid[gr][gcol] = { t: 4, hp: 1, gc, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
            }
          }
          const d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
          gr = clamp(gr + d[0], 2, targetDepth - 1);
          gcol = clamp(gcol + d[1], 0, COLS - 1);
        }
      }

      // Cave TNT barrels (2-3 per level embedded in rock/dirt clusters)
      const tntTarget = lv >= 2 ? 3 : 2;
      let placedTnt = 0;
      for (let tries = 0; tries < 60 && placedTnt < tntTarget; tries++) {
        const r = Math.floor(rnd(3, targetDepth - 1));
        const c = Math.floor(rnd(0, COLS));
        const cell = grid[r][c];
        if (cell.t === 1 || cell.t === 2) {
          grid[r][c] = { t: 9, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
          placedTnt++;
        }
      }

      // Ancient Relics (1-2 high-value optional rewards tucked off col 3 behind stone)
      const relicTarget = lv >= 2 ? 2 : 1;
      const sideCols = [0, 1, 5, 6];
      let placedRelic = 0;
      for (let tries = 0; tries < 60 && placedRelic < relicTarget; tries++) {
        const r = Math.floor(rnd(3, targetDepth - 1));
        const c = pick(sideCols);
        if (safe[r + ',' + c]) continue;
        const cell = grid[r][c];
        if (cell.t === 1 || cell.t === 2) {
          grid[r][c] = { t: 10, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
          placedRelic++;
        }
      }

      api.prog(0);
    }

    function hurtPlayer(fromBoulder) {
      if (inv > 0 || levelCleared || api.over_) return;
      inv = INV_DUR;
      gSquish(abSq, 1.26, 0.74, -face * 0.12);
      api.stars(cellScreenX(pCol) + 11, cellScreenY(pRow) + 11, '#ff5c6c', 6);
      if (pRow > 0 && grid[pRow - 1][pCol].t !== 3 && grid[pRow - 1][pCol].t !== 6) {
        grid[pRow - 1][pCol] = emptyCell();
      }
      // Crack any trapping boulder below or adjacent obsidian so recovery never softlocks
      if (pRow + 1 < targetDepth && grid[pRow + 1][pCol].t === 5) {
        grid[pRow + 1][pCol] = emptyCell();
        api.dust(cellScreenX(pCol) + 11, cellScreenY(pRow + 1) + 11, '#c8b8b8', 5);
      }
      const adjBlocked = (rr, cc) => (cc < 0 || cc >= COLS || rr >= rows || grid[rr][cc].t === 3 || grid[rr][cc].t === 5);
      if (adjBlocked(pRow, pCol - 1) && adjBlocked(pRow, pCol + 1) && adjBlocked(pRow + 1, pCol)) {
        const freeOpts = [[pRow + 1, pCol], [pRow, pCol - 1], [pRow, pCol + 1]];
        for (let fi = 0; fi < freeOpts.length; fi++) {
          const fr = freeOpts[fi][0], fc = freeOpts[fi][1];
          if (fr >= 0 && fr < targetDepth && fc >= 0 && fc < COLS && (grid[fr][fc].t === 3 || grid[fr][fc].t === 5)) {
            grid[fr][fc] = emptyCell();
            api.dust(cellScreenX(fc) + 11, cellScreenY(fr) + 11, '#c8b8b8', 5);
            break;
          }
        }
      }
      if (fromBoulder) {
        api.dust(cellScreenX(pCol) + 11, cellScreenY(pRow) + 6, '#c8b8b8', 8);
      }
      api.hurt();
    }

    function startSlide() {
      slideStartX = visX;
      slideStartY = visY;
      slideT = SLIDE_DUR;
    }

    function advanceDepth() {
      if (pRow > maxDepth) {
        maxDepth = pRow;
        api.prog(clamp(maxDepth / targetDepth, 0, 1));
        if (maxDepth > 0 && maxDepth % 5 === 0) {
          torch = Math.min(1, torch + 0.16);
          api.popnum(cellScreenX(pCol) + 11, cellScreenY(pRow) - 6, '+СВЕТ!', '#ffe888', 0.55);
        }
      }
    }

    function triggerFever(cx, cy) {
      feverT = 4.5;
      api.ring(cx, cy, 6, 30, '#ffe866', 0.45, 2);
      api.stars(cx, cy, '#fff6a8', 10);
      api.popnum(cx, cy - 16, 'ЗОЛОТАЯ!', '#ffe866', 0.72);
      snd('combo');
    }

    function explodeTnt(sr, sc) {
      const queue = [[sr, sc]];
      const visited = {};
      visited[sr + ',' + sc] = true;
      let totalKills = 0;

      while (queue.length) {
        const cur = queue.shift();
        const tr = cur[0], tc = cur[1];
        const cx = cellScreenX(tc) + 11, cy = cellScreenY(tr) + 11;
        grid[tr][tc] = emptyCell();

        // 4-frame Metal-Slug-style pixel fireball explosion (world coords for camera tracking)
        fireballs.push({
          wx: tc * TILE + 11,
          wy: tr * TILE + 11,
          t: 0,
          dur: 0.44,
          seed: (tr * 7 + tc * 13) & 31,
        });

        api.ring(cx, cy, 6, 40, '#ffbe48', 0.46, 2);
        api.ring(cx, cy, 3, 26, '#ff6832', 0.34, 2);
        api.dust(cx, cy, '#ffbe62', 10);
        for (let k = 0; k < 14; k++) {
          fx.spawn('crumb', cx, cy, {
            c: k % 3 === 0 ? '#fff288' : k % 3 === 1 ? '#ff7a28' : '#d62828',
            sz: k % 2 ? 2 : 3,
            vx: rnd(-82, 82),
            vy: rnd(-88, 30),
            g: 170,
            life: 0.50,
          });
        }

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = tr + dr, nc = tc + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= COLS) continue;
            const cell = grid[nr][nc];
            if (cell.t === 0 || cell.t === 3 || cell.t === 6 || cell.t === 8 || cell.t === 10) continue;
            if (cell.t === 9) {
              const key = nr + ',' + nc;
              if (!visited[key]) {
                visited[key] = true;
                queue.push([nr, nc]);
              }
            } else {
              if (cell.t === 4) totalKills++;
              grid[nr][nc] = emptyCell();
            }
          }
        }

        // Blast nearby beetles
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const bx = bt.x, by = bt.row * TILE + 11;
          if (Math.abs(bx - (tc * TILE + 11)) <= TILE * 1.6 && Math.abs(by - (tr * TILE + 11)) <= TILE * 1.6) {
            bt.alive = false;
            totalKills++;
            api.stars(GRID_X + bx, viewTop() + by - camY, '#ffe066', 6);
          }
        }
      }

      const wx = cellScreenX(sc) + 11, wy = cellScreenY(sr) + 11;
      flashLight = 0.5;
      api.hitStop(0.05);
      api.shake(4.8);
      api.popnum(wx, wy - 10, 'БАБАХ!', '#ff9848', 0.8);
      snd('crash');
      api.bonus(totalKills >= 2 ? 2 : 1, wx, wy - 16);
    }

    function mineGemCluster(sr, sc) {
      const targetColor = grid[sr][sc].gc;
      const q = [[sr, sc]];
      const seen = {};
      seen[sr + ',' + sc] = true;
      const hits = [];
      while (q.length) {
        const cur = q.shift();
        const r = cur[0], c = cur[1];
        hits.push([r, c]);
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let i = 0; i < 4; i++) {
          const nr = r + dirs[i][0], nc = c + dirs[i][1];
          const key = nr + ',' + nc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= COLS || seen[key]) continue;
          if (grid[nr][nc].t === 4 && grid[nr][nc].gc === targetColor) {
            seen[key] = true;
            q.push([nr, nc]);
          }
        }
      }
      const gCol = GEMS[targetColor % GEMS.length];
      for (let i = 0; i < hits.length; i++) {
        const hr = hits[i][0], hc = hits[i][1];
        grid[hr][hc] = emptyCell();
        const wx = cellScreenX(hc) + 11, wy = cellScreenY(hr) + 11;
        api.stars(wx, wy, gCol.hi, 5);
        for (let k = 0; k < 2; k++) {
          fx.spawn('crumb', wx, wy, { c: gCol.base, sz: 2, vx: rnd(-46, 46), vy: rnd(-56, -12), g: 190, life: 0.42 });
        }
      }

      // Gem combo chain window (3.8s)
      if (gemChainTimer > 0) gemChain++;
      else gemChain = 1;
      gemChainTimer = 3.8;

      const count = hits.length;
      const cx = cellScreenX(sc) + 11, cy = cellScreenY(sr) + 11;
      torch = Math.min(1, torch + 0.14 + count * 0.08 + Math.min(0.18, gemChain * 0.04));
      api.ring(cx, cy, 4, 18 + count * 4, gCol.hi, 0.34, 1);
      if (gemChain >= 2) {
        api.popnum(cx, cy - 8, 'ЦЕПЬ ×' + gemChain + '!', '#ffe866', 0.68);
      } else {
        api.popnum(cx, cy - 8, count > 1 ? '+' + count + '!' : '+1', gCol.sp, 0.65);
      }
      api.hitStop(count >= 3 ? 0.04 : 0.024);
      api.shake(count >= 3 ? 3.0 : 1.8);
      snd(gemChain >= 2 || count >= 2 ? 'combo' : 'star');
      api.bonus(1, cx, cy - 12);

      if ((gemChain >= 3 || count >= 4) && feverT <= 0) {
        triggerFever(cx, cy);
      }
    }

    function executeDir(dir) {
      if (levelCleared || api.over_) return;
      if (dir === 'L') { face = -1; digDir = -1; }
      else if (dir === 'R') { face = 1; digDir = 1; }
      else { digDir = 0; }

      const dr = dir === 'D' ? 1 : 0;
      const dc = dir === 'L' ? -1 : dir === 'R' ? 1 : 0;
      const nr = pRow + dr, nc = pCol + dc;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= rows) {
        snd('clank');
        gSquish(abSq, 1.12, 0.9, dir === 'L' ? -0.08 : 0.08);
        return;
      }

      const cell = grid[nr][nc];
      const wx = cellScreenX(nc) + 11, wy = cellScreenY(nr) + 11;

      if (cell.t === 0) {
        pRow = nr; pCol = nc;
        startSlide();
        gSquish(abSq, dir === 'D' ? 0.88 : 1.12, dir === 'D' ? 1.14 : 0.9, 0);
        api.dust(cellScreenX(pCol) + 11, cellScreenY(pRow) + 19, BIOMES[biome].dirtHi, 2);
        advanceDepth();
        return;
      }

      if (cell.t === 8) {
        pRow = nr; pCol = nc;
        grid[nr][nc] = emptyCell();
        startSlide();
        torch = Math.min(1, torch + 0.5);
        api.ring(wx, wy, 4, 24, '#ffe888', 0.42, 1);
        api.stars(wx, wy, '#fff4b8', 8);
        api.popnum(wx, wy - 8, '+СВЕТ!', '#fff08a', 0.65);
        gSquish(abSq, 0.9, 1.14, 0);
        snd('star');
        advanceDepth();
        return;
      }

      if (cell.t === 10) {
        pRow = nr; pCol = nc;
        grid[nr][nc] = emptyCell();
        startSlide();
        torch = Math.min(1, torch + 0.35);
        api.ring(wx, wy, 5, 28, '#ffe866', 0.44, 2);
        api.stars(wx, wy, '#fff6a8', 12);
        api.popnum(wx, wy - 8, 'РЕЛИКВИЯ!', '#ffe866', 0.72);
        api.hitStop(0.036);
        api.shake(2.4);
        gSquish(abSq, 0.88, 1.16, 0);
        snd('combo');
        api.bonus(2, wx, wy - 14);
        advanceDepth();
        return;
      }

      if (cell.t === 6) {
        pRow = nr; pCol = nc;
        levelCleared = true;
        clearT = 0;
        startSlide();
        api.stars(wx, wy, '#ffe066', 14);
        api.ring(wx, wy, 6, 36, '#ffd23a', 0.5, 2);
        for (let i = 0; i < 12; i++) {
          fx.spawn('crumb', wx, wy - 4, {
            c: i % 2 ? '#ffd23a' : '#fff4a8',
            sz: 2, vx: rnd(-65, 65), vy: rnd(-100, -40), g: 190, life: 0.7,
          });
        }
        api.popnum(wx, wy - 12, 'КЛАД!', '#ffe866', 0.85);
        api.hitStop(0.05);
        api.shake(3.0);
        api.prog(1);
        api.levelUp();
        return;
      }

      // 3-phase pickaxe swing on solid tiles
      swingT = SWING_DUR;
      spawnHitArc(nr, nc, dir);
      gSquish(abSq, dir === 'D' ? 1.16 : 1.12, dir === 'D' ? 0.86 : 0.9, 0);

      if (cell.t === 9) {
        explodeTnt(nr, nc);
        return;
      }

      if (cell.t === 5 && feverT > 0) {
        grid[nr][nc] = emptyCell();
        api.dust(wx, wy, '#d4ccca', 8);
        for (let i = 0; i < 8; i++) {
          fx.spawn('crumb', wx, wy, {
            c: i % 2 ? '#80767a' : '#ffe866',
            sz: 2, vx: rnd(-56, 56), vy: rnd(-68, -8), g: 210, life: 0.44,
          });
        }
        api.ring(wx, wy, 4, 24, '#ffe866', 0.34, 2);
        api.popnum(wx, wy - 8, 'КЛАЦ! +1', '#ffe866', 0.68);
        api.hitStop(0.032);
        api.shake(2.6);
        snd('crash');
        api.bonus(1, wx, wy - 12);
        return;
      }

      if (cell.t === 3 || cell.t === 5) {
        cell.flash = 0.08;
        snd('clank');
        api.shake(1.1);
        api.stars(wx, wy, '#d8e4ff', 3);
        return;
      }

      if (cell.t === 1 || cell.t === 7) {
        const isSlime = cell.t === 7;
        grid[nr][nc] = emptyCell();
        api.dust(wx, wy, isSlime ? '#9cf03c' : BIOMES[biome].dirtHi, 5);
        for (let i = 0; i < 5; i++) {
          fx.spawn('crumb', wx, wy, {
            c: isSlime ? '#72cf28' : (i % 2 ? BIOMES[biome].dirt : BIOMES[biome].dirtHi),
            sz: 2, vx: rnd(-40, 40), vy: rnd(-48, 8), g: 200, life: 0.36,
          });
        }
        api.hitStop(0.022);
        api.shake(1.0);
        snd(isSlime ? 'cheeps_splat' : 'pop');
        if (dir === 'D') {
          let beetleNear = false;
          for (let bi = 0; bi < beetles.length; bi++) {
            const bt = beetles[bi];
            if (bt.alive && bt.row === nr && Math.abs(bt.x / TILE - (nc + 0.5)) < 0.8) {
              beetleNear = true;
              break;
            }
          }
          if (!beetleNear) {
            pRow = nr; pCol = nc;
            startSlide();
            advanceDepth();
          }
        }
        return;
      }

      if (cell.t === 2) {
        cell.hp -= (feverT > 0 ? 2 : 1);
        cell.flash = 0.09;
        if (cell.hp <= 0) {
          grid[nr][nc] = emptyCell();
          api.dust(wx, wy, feverT > 0 ? '#ffe866' : BIOMES[biome].rockHi, 6);
          for (let i = 0; i < 6; i++) {
            fx.spawn('crumb', wx, wy, {
              c: i % 2 ? BIOMES[biome].rock : BIOMES[biome].vein,
              sz: 2, vx: rnd(-46, 46), vy: rnd(-58, -6), g: 215, life: 0.42,
            });
          }
          api.hitStop(0.026);
          api.shake(1.9);
          snd('crate');
        } else {
          api.stars(wx, wy, '#fff4dc', 4);
          api.hitStop(0.018);
          api.shake(1.1);
          snd('crack');
        }
        return;
      }

      if (cell.t === 4) {
        mineGemCluster(nr, nc);
      }
    }

    function queueInput(dir) {
      if (levelCleared || api.over_) return;
      hideTip();
      if (swingT > 0 || slideT > 0) {
        bufDir = dir;
        return;
      }
      executeDir(dir);
    }

    function drawDigPad(ctx, P) {
      const py = padY();
      const ph = padH();
      const b = BIOMES[biome];
      const tallMode = isTall();

      // Carved wood & brass control panel backing
      P.r(0, py, RW, ph, '#2a1810');
      P.hl(0, py, RW, '#b88248');
      P.hl(0, py + 1, RW, '#6e4626');
      P.hl(0, py + ph - 1, RW, '#160c08');

      // Subtle wood slats & corner rivets
      if (tallMode) {
        P.hl(0, py + 16, RW, '#22130c');
        P.hl(0, py + 44, RW, '#22130c');
        P.p(3, py + 3, '#ffd25a'); P.p(RW - 4, py + 3, '#ffd25a');
        P.p(3, py + ph - 4, '#d89a2a'); P.p(RW - 4, py + ph - 4, '#d89a2a');
      }

      const btns = padButtons();
      for (let i = 0; i < btns.length; i++) {
        const btn = btns[i];
        const active = padPressed === btn.dir || heldKeyDir === btn.dir;
        const glowPulse = padGlow[btn.dir] || 0;
        const press = active ? 2 : 0;
        const bx = btn.x, by = btn.y + press, bw = btn.w, bh = btn.h - (active ? 2 : 0);

        // Button drop shadow
        P.r(bx, btn.y + btn.h - 2, bw, 3, '#120806');

        // Tactile outer golden bevel halo when pressed or just tapped
        if (active || glowPulse > 0.01) {
          ctx.globalAlpha = active ? 0.85 : clamp(glowPulse * 3.5, 0, 0.75);
          P.r(bx - 1, by - 1, bw + 2, bh + 2, '#ffe86a');
          ctx.globalAlpha = 1;
        }

        // Outer dark trim & brass bevel
        P.r(bx, by, bw, bh, active ? '#fff08a' : glowPulse > 0.02 ? '#e6b848' : '#8c5a2c');
        P.r(bx + 1, by + 1, bw - 2, bh - 2, active ? '#b87a1c' : '#4a2e1c');

        // Inner wood face
        const faceCol = active ? '#7c5228' : '#3d2416';
        P.r(bx + 2, by + 2, bw - 4, bh - 4, faceCol);
        P.hl(bx + 2, by + 2, bw - 4, active ? '#fff8c0' : '#7a5234');
        P.hl(bx + 2, by + bh - 3, bw - 4, active ? '#e6a828' : '#24140c');
        if (active) {
          P.vl(bx + 2, by + 2, bh - 4, '#ffd852');
          P.vl(bx + bw - 3, by + 2, bh - 4, '#ffd852');
          P.hl(bx + 3, by + 3, bw - 6, '#ffe888');
        }

        // Corner brass rivets on tall buttons
        if (tallMode) {
          P.p(bx + 4, by + 4, active ? '#ffffff' : '#c89232');
          P.p(bx + bw - 5, by + 4, active ? '#ffffff' : '#c89232');
          P.p(bx + 4, by + bh - 5, active ? '#fff6a8' : '#9c6c20');
          P.p(bx + bw - 5, by + bh - 5, active ? '#fff6a8' : '#9c6c20');
        }

        // Crisp pixel-art directional arrow glyph centered
        const cx = bx + Math.floor(bw / 2);
        const cy = by + Math.floor(bh / 2);
        const aCol = active ? '#ffffff' : '#ffd878';
        const aShd = '#1a0e0a';
        if (btn.dir === 'L') {
          for (let k = 0; k < 6; k++) P.vl(cx - 4 + k + 1, cy - k + 1, (k + 1) * 2 - 1, aShd);
          P.r(cx + 2, cy - 2, 4, 5, aShd);
          for (let k = 0; k < 6; k++) P.vl(cx - 4 + k, cy - k, (k + 1) * 2 - 1, aCol);
          P.r(cx + 2, cy - 2, 3, 4, aCol);
        } else if (btn.dir === 'R') {
          for (let k = 0; k < 6; k++) P.vl(cx + 4 - k + 1, cy - k + 1, (k + 1) * 2 - 1, aShd);
          P.r(cx - 5, cy - 2, 6, 5, aShd);
          for (let k = 0; k < 6; k++) P.vl(cx + 4 - k, cy - k, (k + 1) * 2 - 1, aCol);
          P.r(cx - 5, cy - 2, 5, 4, aCol);
        } else {
          for (let k = 0; k < 6; k++) P.hl(cx - k + 1, cy + 4 - k + 1, (k + 1) * 2 - 1, aShd);
          P.r(cx - 2, cy - 5, 5, 4, aShd);
          for (let k = 0; k < 6; k++) P.hl(cx - k, cy + 4 - k, (k + 1) * 2 - 1, aCol);
          P.r(cx - 2, cy - 5, 4, 3, aCol);
        }

        if (active || glowPulse > 0.01) {
          const ga = active ? 0.30 : clamp(glowPulse * 1.1, 0, 0.24);
          mgDiffuse(ctx, cx, cy, 24, 16, '#ffe066', ga);
        }
      }
    }

    const g = {
      snapY: 120,
      cheepsAnchor() {
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -3; dc <= 3; dc++) {
            const r = pRow + dr, c = pCol + dc;
            if (r >= 0 && r < rows && c >= 0 && c < COLS && grid[r][c].t === 5) {
              return { x: cellScreenX(c) + 11, y: cellScreenY(r) + 11 };
            }
          }
        }
        const tr = clamp(pRow + 3, 0, rows - 1);
        return { x: cellScreenX(pCol) + 11, y: cellScreenY(tr) + 11 };
      },
      cheepsApply(ev) {
        hideTip();
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        // Mode 0: shake side timber rattling a telegraphed boulder loose (if available)
        if (mode === 0) {
          let best = null;
          for (let r = Math.max(0, pRow - 4); r <= Math.min(rows - 2, pRow + 2); r++) {
            for (let c = Math.max(0, pCol - 3); c <= Math.min(COLS - 1, pCol + 3); c++) {
              const cell = grid[r][c];
              if (cell.t === 5 && cell.bState === 'rest' && grid[r + 1][c].t === 0) {
                best = { r, c, cell };
                break;
              }
            }
            if (best) break;
          }
          if (best) {
            best.cell.bState = 'tremble';
            best.cell.bTimer = TREMBLE_DUR;
            const ax = cellScreenX(best.c) + 11, ay = cellScreenY(best.r) + 11;
            api.stars(ax, ay, '#d8ff72', 4);
            snd('click');
            return { pawTarget: { x: ax, y: ay } };
          }
        }
        // Mode 2: blow green gust dimming 18% of torch glow for 2.5s (cancelable!)
        if (mode === 2) {
          cheepsGustT = 2.5;
          const gx = cellScreenX(pCol) + 11, gy = cellScreenY(pRow) + 6;
          api.stars(gx, gy, '#88ff44', 5);
          api.popnum(gx, gy - 12, 'ПОРЫВ!', '#9aff66');
          snd('whoosh');
          return { pawTarget: { x: gx, y: gy } };
        }
        // Mode 1 (or fallback): drop green slime onto a block ahead
        const tr = clamp(pRow + 3, 1, targetDepth - 1);
        if (grid[tr][pCol].t !== 3 && grid[tr][pCol].t !== 6) {
          grid[tr][pCol] = { t: 7, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
          cheepsSlimePos = { r: tr, c: pCol };
        }
        const sx = cellScreenX(pCol) + 11, sy = cellScreenY(tr) + 11;
        api.stars(sx, sy, '#a8f04a', 5);
        snd('cheeps_splat');
        return { pawTarget: { x: sx, y: sy } };
      },
      cheepsBonked() {
        cheepsGustT = 0;
        torch = Math.min(1, torch + 0.12);
        if (cheepsSlimePos) {
          const { r, c } = cheepsSlimePos;
          if (grid[r] && grid[r][c] && grid[r][c].t === 7) grid[r][c] = emptyCell();
          cheepsSlimePos = null;
        }
      },

      init(lv) {
        tipDismissed = false;
        buildLevel(lv);
        if (lv === 1 && !M.quiet) {
          tip('Жми кнопки или смахивай — копай к кладу!');
        }
      },
      onLevel(lv) {
        if (lv % 3 === 1 && lv > 1) api.heal();
        buildLevel(lv);
      },

      demo() {
        buildLevel(1);
        tipDismissed = true;
        // Bright sunlit-entry sandstone shaft with Abibyan, gems, TNT, relic, lantern & bottom pad
        pRow = 1; pCol = 3; face = 1; digDir = 1;
        visX = pCol * TILE; visY = pRow * TILE;
        maxDepth = 1;
        for (let r = 0; r <= 1; r++) {
          for (let c = 2; c <= 4; c++) grid[r][c] = emptyCell();
        }
        grid[2][3] = emptyCell();
        grid[2][4] = emptyCell();
        // Sparkling ruby & emerald gem cluster flanking the shaft
        grid[1][1] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[2][1] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[3][3] = { t: 4, hp: 1, gc: 1, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[3][4] = { t: 4, hp: 1, gc: 1, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Cave TNT barrel visible on the right
        grid[2][5] = { t: 9, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Ancient golden relic tucked on the left side
        grid[3][0] = { t: 10, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Glowing oil lantern pickup
        grid[1][5] = { t: 8, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Mossy grey boulder clearly visible off to the side
        grid[2][2] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Cracked stone block below
        grid[4][4] = { t: 2, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        beetles = [];
        torch = 0.88;
        camY = 0;
        targetCamY = 0;
      },

      update(dt) {
        dt = Math.min(dt, 0.05);
        timeT += dt;
        gSpring(abSq, 1, 1, 0, dt);
        if (flashT > 0) flashT = Math.max(0, flashT - dt);
        if (flashLight > 0) flashLight = Math.max(0, flashLight - dt);
        if (inv > 0) inv = Math.max(0, inv - dt);
        if (swingT > 0) swingT = Math.max(0, swingT - dt);
        if (feverT > 0) feverT = Math.max(0, feverT - dt);
        if (gemChainTimer > 0) {
          gemChainTimer = Math.max(0, gemChainTimer - dt);
          if (gemChainTimer <= 0) gemChain = 0;
        }
        if (levelCleared) clearT += dt;

        // Decay pickaxe impact slash arcs, directional sparks/chunks, swipe dust trail & button glow
        for (let i = hitArcs.length - 1; i >= 0; i--) {
          hitArcs[i].t -= dt;
          if (hitArcs[i].t <= 0) hitArcs.splice(i, 1);
        }
        for (let i = hitSparks.length - 1; i >= 0; i--) {
          const sp = hitSparks[i];
          sp.t -= dt;
          if (sp.t <= 0) { hitSparks.splice(i, 1); continue; }
          sp.vy += (sp.chunk ? 260 : 190) * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
        }
        for (let i = swipeTrail.length - 1; i >= 0; i--) {
          swipeTrail[i].t -= dt;
          if (swipeTrail[i].t <= 0) swipeTrail.splice(i, 1);
        }
        for (let i = fireballs.length - 1; i >= 0; i--) {
          fireballs[i].t += dt;
          if (fireballs[i].t >= fireballs[i].dur) fireballs.splice(i, 1);
        }
        for (let i = splashRings.length - 1; i >= 0; i--) {
          splashRings[i].t += dt;
          if (splashRings[i].t >= splashRings[i].dur) splashRings.splice(i, 1);
        }
        if (padGlow.L > 0) padGlow.L = Math.max(0, padGlow.L - dt);
        if (padGlow.D > 0) padGlow.D = Math.max(0, padGlow.D - dt);
        if (padGlow.R > 0) padGlow.R = Math.max(0, padGlow.R - dt);

        // Secondary swaying headlamp beam lag synced to Abibyan's step/hop & idle breath
        const targetSwayX = slideT > 0 ? face * 3.5 * Math.sin(stride * 0.9) : Math.sin(timeT * 2.1) * 1.4;
        const targetSwayY = slideT > 0 ? Math.abs(Math.cos(stride * 0.9)) * -2.8 : Math.sin(timeT * 3.2) * 1.6;
        const swayRate = 1 - Math.exp(-10 * dt);
        beamSwayX += (targetSwayX - beamSwayX) * swayRate;
        beamSwayY += (targetSwayY - beamSwayY) * swayRate;

        // Smooth ease-out interpolation between grid cells (0.11s)
        if (slideT > 0) {
          slideT = Math.max(0, slideT - dt);
          const u = 1 - slideT / SLIDE_DUR;
          const ease = 1 - (1 - u) * (1 - u);
          visX = slideStartX + (pCol * TILE - slideStartX) * ease;
          visY = slideStartY + (pRow * TILE - slideStartY) * ease;
          stride += dt * 15;
        } else {
          visX = pCol * TILE;
          visY = pRow * TILE;
        }

        // Silky continuous auto-repeat while holding pad button or key
        const activeHold = heldDir || heldKeyDir;
        if (activeHold && !levelCleared && !api.over_) {
          repeatTimer -= dt;
          if (repeatTimer <= 0) {
            repeatTimer = REPEAT_DUR;
            queueInput(activeHold);
          }
        }

        // Buffered input execution when swing/slide finishes
        if (swingT <= 0 && slideT <= 0 && bufDir) {
          const next = bufDir;
          bufDir = null;
          executeDir(next);
        }

        if (!tipDismissed && timeT > 2.2 && L === 1) hideTip();

        // Smooth dt-invariant camera follow (zero clipping on frame 1!)
        const vh = viewH();
        const maxCam = Math.max(0, rows * TILE - vh);
        targetCamY = clamp(visY - vh * 0.32, 0, maxCam);
        camY += (targetCamY - camY) * (1 - Math.exp(-9 * dt));

        // Biome atmospheric spore fireflies / embers
        for (let i = 0; i < atmoParticles.length; i++) {
          const ap = atmoParticles[i];
          ap.y -= ap.vy * dt;
          ap.x += Math.sin(timeT * (biome === 3 ? 2.6 : 1.8) + ap.ph) * 6 * dt;
          if (ap.y < -8) { ap.y = vh + 8; ap.x = rnd(GRID_X + 4, GRID_X + GRID_W - 4); }
          if (ap.y > vh + 8) { ap.y = -8; ap.x = rnd(GRID_X + 4, GRID_X + GRID_W - 4); }
        }

        // Dripping cave water droplets with ceiling swell anticipation & floor splash rings
        for (let i = 0; i < waterDrops.length; i++) {
          const wd = waterDrops[i];
          if (!wd.active) {
            wd.wait -= dt;
            if (wd.wait <= 0) {
              const rMin = Math.max(1, Math.floor(camY / TILE));
              const rMax = Math.min(rows - 2, Math.ceil((camY + vh) / TILE));
              let found = false;
              for (let tries = 0; tries < 8; tries++) {
                const tc = Math.floor(rnd(0, COLS));
                const tr = Math.floor(rnd(rMin, Math.max(rMin, rMax)));
                if (tr > 0 && tr < rows - 1 && grid[tr][tc].t === 0 && grid[tr - 1][tc].t !== 0) {
                  wd.col = tc; wd.row = tr;
                  wd.x = tc * TILE + 6 + Math.floor(PX.hash(tc, tr, 19) * 10);
                  wd.y = tr * TILE + 2;
                  wd.vy = 0;
                  wd.swell = 0.36;
                  wd.active = true;
                  found = true;
                  break;
                }
              }
              if (!found) wd.wait = rnd(0.5, 1.5);
            }
          } else if (wd.swell > 0) {
            wd.swell = Math.max(0, wd.swell - dt);
            if (wd.swell <= 0) wd.vy = 22;
          } else {
            wd.vy = Math.min(185, wd.vy + 290 * dt);
            wd.y += wd.vy * dt;
            const gr = Math.floor(wd.y / TILE);
            if (gr >= rows || (gr >= 0 && grid[gr][wd.col].t !== 0)) {
              const fy = gr >= rows ? rows * TILE : gr * TILE;
              splashRings.push({ x: wd.x, y: fy, t: 0, dur: 0.24 });
              wd.active = false;
              wd.wait = rnd(1.0, 3.2);
            }
          }
        }

        // Occasional fluttering pixel cave bats
        for (let i = 0; i < caveBats.length; i++) {
          const bt = caveBats[i];
          bt.x += bt.vx * dt;
          if (bt.x < GRID_X + 10) { bt.x = GRID_X + 10; bt.vx = Math.abs(bt.vx); }
          if (bt.x > GRID_X + GRID_W - 10) { bt.x = GRID_X + GRID_W - 10; bt.vx = -Math.abs(bt.vx); }
        }

        // Decay hit flashes
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c].flash > 0) grid[r][c].flash = Math.max(0, grid[r][c].flash - dt);
          }
        }

        // Torch warmth drain
        if (cheepsGustT > 0) cheepsGustT = Math.max(0, cheepsGustT - dt);
        if (!levelCleared && !api.over_) {
          const e = easeOf('dig');
          const drain = (0.032 + Math.min(0.022, L * 0.002)) * (1 - e * 0.45);
          torch = Math.max(0, torch - drain * dt);
          if (torch > 0 && torch < 0.25) {
            torchWarnCd -= dt;
            if (torchWarnCd <= 0) {
              snd('tick');
              torchWarnCd = 0.65;
            }
          } else {
            torchWarnCd = 0;
          }
          if (torch <= 0) {
            flashT = 0.32;
            torch = 0.85;
            api.popnum(cellScreenX(pCol) + 11, cellScreenY(pRow) - 6, 'ПОГАС!', '#ff9662', 0.65);
            hurtPlayer(false);
          }
        }

        // Update boulders bottom-up (0.68s fair wobble before drop)
        for (let r = rows - 2; r >= 0; r--) {
          for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (cell.t !== 5) continue;

            if (cell.bState === 'rest') {
              if (r + 1 < rows && grid[r + 1][c].t === 0) {
                cell.bState = 'tremble';
                cell.bTimer = TREMBLE_DUR;
              }
            } else if (cell.bState === 'tremble') {
              cell.bTimer -= dt;
              if (rnd(0, 1) < dt * 10) {
                fx.spawn('crumb', cellScreenX(c) + rnd(4, 18), cellScreenY(r) + TILE, {
                  c: BIOMES[biome].dirtHi, sz: 1, vx: rnd(-10, 10), vy: rnd(12, 30), g: 95, life: 0.34,
                });
              }
              if (cell.bTimer <= 0) {
                cell.bState = 'fall';
                cell.vy = 34;
                cell.yOff = 0;
                snd('whoosh');
              }
            } else if (cell.bState === 'fall') {
              cell.vy = Math.min(220, cell.vy + 410 * dt);
              cell.yOff += cell.vy * dt;

              const curY = r * TILE + cell.yOff;
              for (let i = 0; i < beetles.length; i++) {
                const bt = beetles[i];
                if (!bt.alive) continue;
                const bx = bt.x, by = bt.row * TILE + 11;
                if (Math.abs(bx - (c * TILE + 11)) < 13 && Math.abs(by - (curY + 11)) < 13) {
                  bt.alive = false;
                  const sx = GRID_X + bx, sy = viewTop() + by - camY;
                  api.stars(sx, sy, '#ffe066', 8);
                  api.popnum(sx, sy - 8, '+1!', '#ffe866', 0.65);
                  api.hitStop(0.032);
                  api.shake(2.6);
                  snd('crash');
                  api.bonus(1, sx, sy - 12);
                }
              }

              if (inv <= 0 && c === pCol && Math.abs((visY + 11) - (curY + 11)) < 13) {
                grid[r][c] = emptyCell();
                hurtPlayer(true);
                continue;
              }

              if (cell.yOff >= TILE) {
                if (r + 1 < rows && grid[r + 1][c].t === 0) {
                  const carry = cell.yOff - TILE;
                  const vyKeep = cell.vy;
                  grid[r + 1][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'fall', bTimer: 0, vy: vyKeep, yOff: carry, flash: 0 };
                  grid[r][c] = emptyCell();
                } else {
                  cell.bState = 'rest';
                  cell.vy = 0;
                  cell.yOff = 0;
                  cell.flash = 0.08;
                  api.dust(cellScreenX(c) + 11, cellScreenY(r) + TILE, '#c8b8b8', 6);
                  api.shake(2.0);
                  snd('thunk');
                }
              }
            }
          }
        }

        // Update patrolling beetles
        const e = easeOf('dig');
        const bSpd = (22 + Math.min(26, L * 2.4)) * (1 - e * 0.45);
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const nx = bt.x + bt.dir * bSpd * dt;
          const checkCol = Math.floor((nx + bt.dir * 8) / TILE);
          if (checkCol < 0 || checkCol >= COLS || isSolid(bt.row, checkCol)) {
            bt.dir = -bt.dir;
          } else {
            bt.x = nx;
          }
          if (Math.abs(bt.x - (visX + 11)) < 11 && Math.abs(bt.row * TILE - visY) < 11) {
            if (feverT > 0) {
              bt.alive = false;
              const sx = GRID_X + bt.x, sy = viewTop() + bt.row * TILE + 11 - camY;
              api.stars(sx, sy, '#ffe866', 8);
              api.ring(sx, sy, 4, 22, '#ffe866', 0.32, 2);
              api.popnum(sx, sy - 8, 'КЛАЦ! +1', '#ffe866', 0.65);
              api.hitStop(0.03);
              api.shake(2.4);
              snd('crash');
              api.bonus(1, sx, sy - 12);
            } else if (inv <= 0) {
              hurtPlayer(false);
            }
          }
        }
      },

      render(ctx, P) {
        const ch = chNow();
        const b = BIOMES[biome];
        const vTop = viewTop();
        const vBot = viewBot();
        const vh = vBot - vTop;

        P.r(0, 0, RW, ch, b.edgeCol);

        // Cleanly clip mine viewport between top strip and bottom tactile dig-pad
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, vTop, RW, vh);
        ctx.clip();

        // Parallax cavern strata background
        const backStrip = makeBackStrip(biome);
        const stripH = backStrip.height;
        const pScroll = Math.round(camY * 0.42) % stripH;
        const veinPal = biome === 0
          ? ['#ffd25a', '#6ee892', '#fff4b8']
          : biome === 1
            ? ['#5ceeff', '#ffe072', '#d4fcff']
            : biome === 2
              ? ['#ffd248', '#ff7a58', '#fff6a8']
              : ['#e2a8ff', '#78f0ff', '#fff0ff'];
        for (let by = vTop - pScroll; by < vBot; by += stripH) {
          ctx.drawImage(backStrip, GRID_X, by);
          // Sparkling embedded ore veins drifting subtly in parallax depth
          for (let v = 0; v < 14; v++) {
            const vx = GRID_X + 6 + Math.floor(PX.hash(v, 5, 113 + biome) * (GRID_W - 14));
            const vy = by + 4 + Math.floor(PX.hash(v, 9, 137 + biome) * (stripH - 8));
            if (vy < vTop - 2 || vy > vBot + 2) continue;
            const vc = veinPal[v % veinPal.length];
            const gl = Math.sin(timeT * (2.4 + (v % 3) * 0.9) + v * 1.9);
            ctx.globalAlpha = 0.28;
            P.p(vx, vy, vc);
            P.p(vx + 1, vy + 1, vc);
            if (gl > 0.72) {
              ctx.globalAlpha = gl > 0.9 ? 0.9 : 0.65;
              P.p(vx, vy, '#ffffff');
              if (gl > 0.9) {
                P.p(vx - 1, vy, vc);
                P.p(vx + 1, vy, vc);
                P.p(vx, vy - 1, vc);
                P.p(vx, vy + 1, vc);
              }
            }
          }
          ctx.globalAlpha = 1;
        }

        // Cozy Sunlit Timbered Mine Entrance on row 0 (visible when near surface)
        const entY = cellScreenY(0);
        if (entY + TILE * 2 > vTop - 4) {
          const openX = cellScreenX(2);
          const openW = TILE * 3;
          // Daylight sky peek inside opening
          P.r(openX, entY, openW, 8, '#7ac8f8');
          P.r(openX, entY + 8, openW, 7, '#a8e4ff');
          P.r(openX, entY + 15, openW, 6, '#ffe8b4');
          // Soft organic sunlit entrance glow fading into upper cavern shaft (zero hard box seams or bars)
          const entCX = openX + Math.round(openW / 2);
          mgDiffuse(ctx, entCX, entY + 18, Math.round(openW * 0.54), 20, '#fff0b8', 0.26);
          mgDiffuse(ctx, entCX, entY + 11, Math.round(openW * 0.42), 11, '#c8f0ff', 0.16);

          // Tiny wooden minecart rails behind Abibyan (cols 3 center)
          const railX = cellScreenX(3) + 5;
          for (let ry = entY + 18; ry < entY + TILE * 2; ry += 5) {
            P.r(railX - 2, ry, 16, 2, '#5c341c');
          }
          P.vl(railX, entY + 16, TILE * 2 - 16, '#8a929e');
          P.vl(railX + 1, entY + 16, TILE * 2 - 16, '#cfd8e4');
          P.vl(railX + 11, entY + 16, TILE * 2 - 16, '#8a929e');
          P.vl(railX + 12, entY + 16, TILE * 2 - 16, '#cfd8e4');

          // Timber header arch beam across top of entrance
          P.r(GRID_X, entY, GRID_W, 5, b.timber);
          P.hl(GRID_X, entY, GRID_W, b.timberHi);
          P.hl(GRID_X, entY + 4, GRID_W, b.timberDk);
          for (let rx = GRID_X + 6; rx < GRID_X + GRID_W - 4; rx += 22) {
            P.p(rx, entY + 2, '#ffd25a');
          }
          // Left/right arch corner braces
          P.r(openX - 2, entY + 5, 4, 10, b.timberDk);
          P.r(openX + openW - 2, entY + 5, 4, 10, b.timberDk);

          // Hanging emerald grass/vines overhang under the header beam
          for (let gx = GRID_X + 2; gx < GRID_X + GRID_W - 2; gx += 4) {
            const vLen = 2 + Math.floor(PX.hash(gx, 3, 41) * 5);
            P.vl(gx, entY + 5, vLen, '#2ea858');
            if (vLen >= 4) P.p(gx, entY + 5 + vLen - 1, '#6ee892');
            if (gx % 8 === 2) P.r(gx + 1, entY + 5, 2, 2, '#3cc468');
          }
        }

        // Biome atmospheric spore fireflies & volcanic embers (pulsing glow)
        for (let i = 0; i < atmoParticles.length; i++) {
          const ap = atmoParticles[i];
          const py = vTop + Math.round(ap.y);
          if (py < vTop || py > vBot) continue;
          const pulse = 0.5 + 0.5 * Math.sin(timeT * 4.2 + ap.ph);
          const pCol = biome === 0
            ? (pulse > 0.65 ? '#fff8c8' : b.sporeCol)
            : biome === 1
              ? (pulse > 0.6 ? '#ffffff' : b.sporeCol)
              : biome === 2
                ? (i % 2 ? '#ff7228' : '#ffe066')
                : (pulse > 0.6 ? '#fff0ff' : b.sporeCol);
          if (biome === 0 && py > vTop + 100 && (i & 1)) continue;
          const axp = Math.round(ap.x);
          ctx.globalAlpha = biome === 0 ? (0.35 + pulse * 0.45) : (0.45 + pulse * 0.50);
          P.r(axp, py, ap.sz, ap.sz, pCol);
          if (pulse > 0.78 && biome !== 2) {
            ctx.globalAlpha = 0.25;
            P.p(axp - 1, py, pCol); P.p(axp + ap.sz, py, pCol);
            P.p(axp, py - 1, pCol); P.p(axp, py + ap.sz, pCol);
          }
        }
        ctx.globalAlpha = 1;

        // Occasional fluttering pixel cave bats in background depth
        const batFr = Math.floor(timeT * 8) & 1;
        for (let i = 0; i < caveBats.length; i++) {
          const bt = caveBats[i];
          const bsy = Math.round(vTop + bt.y - camY * 0.75 + Math.sin(timeT * 5.2 + bt.ph) * bt.bobAmp);
          if (bsy < vTop - 10 || bsy > vBot + 10) continue;
          const bsx = Math.round(bt.x);
          const bSpr = spBat(biome, batFr);
          ctx.globalAlpha = 0.85;
          if (bt.vx < 0) {
            ctx.save();
            ctx.translate(bsx + 7, bsy - 4);
            ctx.scale(-1, 1);
            ctx.drawImage(bSpr, 0, 0);
            ctx.restore();
          } else {
            ctx.drawImage(bSpr, bsx - 7, bsy - 4);
          }
        }
        ctx.globalAlpha = 1;

        const rStart = Math.max(0, Math.floor(camY / TILE) - 1);
        const rEnd = Math.min(rows - 1, Math.ceil((camY + vh) / TILE) + 1);

        const obsImg = makeObsidianTile(biome);
        const slimeImg = makeSlimeTile();
        const boulderImg = spBoulder();
        const lanternImg = spLantern();
        const tntImg = spTnt();
        const relicImg = spRelic();

        // Collect dynamic lights for both half-res lightmap and post-lightmap additive blooms
        const blooms = [];
        let chestBeacon = null;

        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + TILE < vTop - 4 || sy > vBot + 4) continue;
          for (let c = 0; c < COLS; c++) {
            const sx = cellScreenX(c);
            const cell = grid[r][c];
            if (cell.t === 0) {
              // Protruding quartz / crystal stalactites on exposed cavern ceilings
              if (r >= 2 && grid[r - 1][c].t >= 1 && grid[r - 1][c].t <= 3 && ((r * 7 + c * 13) % 3 === 0)) {
                ctx.drawImage(spStalactite(biome, r + c), sx + 4, sy);
              }
              continue;
            }

            if (cell.t === 1) {
              ctx.drawImage(makeDirtTile(biome, dirtMask(r, c), cell.v), sx, sy);
            } else if (cell.t === 2) {
              const rImg = makeRockTile(biome, cell.hp <= 1);
              ctx.drawImage(cell.flash > 0 ? spFlash(rImg) : rImg, sx, sy);
            } else if (cell.t === 3) {
              ctx.drawImage(cell.flash > 0 ? spFlash(obsImg) : obsImg, sx, sy);
            } else if (cell.t === 7) {
              ctx.drawImage(slimeImg, sx, sy);
            } else if (cell.t === 4) {
              const gCol = GEMS[cell.gc % GEMS.length];
              const gImg = spGem(cell.gc);
              const bob = Math.round(Math.sin(timeT * 3.6 + r + c * 1.4) * 1.1);
              ctx.drawImage(gImg, sx + 3, sy + 3 + bob);
              // Animated diagonal glint sweep masked inside gem silhouette
              const band = Math.floor(timeT * 10 + r * 5 + c * 3) % 24;
              if (band >= 2 && band <= 12) {
                for (let gy = 3; gy <= 12; gy++) {
                  const gx = band - gy + 6;
                  if (gx >= 3 && gx <= 12) {
                    const distCenter = Math.abs(gx - 8) + Math.abs(gy - 8);
                    if (distCenter <= 5) {
                      ctx.globalAlpha = 0.85;
                      P.p(sx + 3 + gx, sy + 3 + bob + gy, '#ffffff');
                      if (gx + 1 <= 12 && distCenter <= 4) {
                        ctx.globalAlpha = 0.45;
                        P.p(sx + 3 + gx + 1, sy + 3 + bob + gy, gCol.hi);
                      }
                    }
                  }
                }
                ctx.globalAlpha = 1;
              }
              // Crisp twinkling cross star at apex of glint sweep
              if (band === 5 || band === 6) {
                const tx = sx + 8, ty = sy + 6 + bob;
                P.p(tx, ty, '#ffffff');
                P.p(tx - 1, ty, gCol.hi); P.p(tx + 1, ty, gCol.hi);
                P.p(tx, ty - 1, gCol.hi); P.p(tx, ty + 1, gCol.hi);
              }
              blooms.push({
                x: sx + 11, y: sy + 11, rx: 16, ry: 16, cutR: 26, cutA: 0.72,
                col: gCol.glow, a: 0.28 + 0.08 * Math.sin(timeT * 4 + c),
              });
            } else if (cell.t === 8) {
              const bob = Math.round(Math.sin(timeT * 4 + r) * 1);
              ctx.drawImage(lanternImg, sx + 3, sy + 2 + bob);
              blooms.push({
                x: sx + 11, y: sy + 11, rx: 24, ry: 24, cutR: 40, cutA: 0.92,
                col: '#ffd058', a: 0.36 + 0.08 * Math.sin(timeT * 7),
              });
            } else if (cell.t === 9) {
              // Pulsing crimson swell anticipation on TNT barrel
              const pulse = 0.5 + 0.5 * Math.sin(timeT * 8.5 + r * 2 + c);
              const swell = pulse > 0.78 ? 1 : 0;
              if (swell) {
                ctx.globalAlpha = 0.38;
                P.r(sx + 3, sy + 4, 16, 16, '#ff3434');
                ctx.globalAlpha = 1;
              }
              ctx.drawImage(tntImg, sx + 2, sy + 1 - swell);
              if (pulse > 0.86) {
                ctx.globalAlpha = 0.45;
                P.r(sx + 5, sy + 7 - swell, 12, 11, '#ff9858');
                ctx.globalAlpha = 1;
              }
              // Sizzling fuse sparks + tiny curling smoke wisp
              const spk = Math.floor(timeT * 18 + r * 3 + c) & 3;
              const fx0 = sx + 13, fy0 = sy + 1 - swell;
              P.r(fx0, fy0 + (spk & 1), 2, 2, (spk & 1) ? '#fff8b8' : '#ff7a28');
              P.p(fx0 + (spk === 0 ? -2 : spk === 1 ? 2 : spk === 2 ? -1 : 3), fy0 - 1 - (spk & 1), '#ffe066');
              if (spk === 0 || spk === 2) {
                P.p(fx0 + (spk === 0 ? 1 : -1), fy0 - 3, '#fff6c8');
              } else {
                ctx.globalAlpha = 0.55;
                P.p(fx0 + 1, fy0 - 3, '#b8a8b8');
                ctx.globalAlpha = 1;
              }
              blooms.push({
                x: sx + 13, y: sy + 3, rx: 14 + swell * 4, ry: 14 + swell * 4, cutR: 24, cutA: 0.72,
                col: pulse > 0.75 ? '#ff3a28' : '#ff7a28', a: 0.28 + 0.14 * pulse,
              });
            } else if (cell.t === 10) {
              const bob = Math.round(Math.sin(timeT * 3.2 + r * 2) * 1.1);
              ctx.drawImage(relicImg, sx + 2, sy + 2 + bob);
              // Diagonal golden glint sweep across ancient relic
              const rBand = Math.floor(timeT * 9 + r * 4 + c * 5) % 26;
              if (rBand >= 2 && rBand <= 14) {
                for (let gy = 2; gy <= 14; gy++) {
                  const gx = rBand - gy + 6;
                  if (gx >= 5 && gx <= 13 && gy >= 3 && gy <= 14) {
                    ctx.globalAlpha = 0.78;
                    P.p(sx + 2 + gx, sy + 2 + bob + gy, '#ffffff');
                  }
                }
                ctx.globalAlpha = 1;
              }
              if (rBand === 6 || rBand === 7) {
                const tx = sx + 11, ty = sy + 6 + bob;
                P.p(tx, ty, '#ffffff');
                P.p(tx - 1, ty, '#ffe866'); P.p(tx + 1, ty, '#ffe866');
                P.p(tx, ty - 1, '#ffe866'); P.p(tx, ty + 1, '#ffe866');
              }
              blooms.push({
                x: sx + 11, y: sy + 11, rx: 20, ry: 20, cutR: 32, cutA: 0.85,
                col: '#ffe066', a: 0.32 + 0.1 * Math.sin(timeT * 5),
              });
            } else if (cell.t === 5) {
              const jx = cell.bState === 'tremble' ? (Math.sin(timeT * 64) > 0 ? 1 : -1) : 0;
              const jy = cell.bState === 'fall' ? Math.round(cell.yOff) : 0;
              if (cell.bState === 'tremble') {
                // Pulsing vertical red dotted warning line through empty tiles beneath
                const blink = Math.floor(timeT * 14) & 1;
                const lineCol = blink ? '#ff4a38' : '#ffe866';
                for (let tr = r + 1; tr < rows; tr++) {
                  if (grid[tr][c].t !== 0) break;
                  const ty0 = cellScreenY(tr);
                  for (let dy = 2; dy < TILE; dy += 5) {
                    P.r(sx + 10, ty0 + dy, 2, 3, lineCol);
                  }
                }
              }
              if (cell.bState === 'rest' || cell.bState === 'tremble') {
                ctx.globalAlpha = 0.28;
                P.r(sx + 4, sy + TILE - 3, TILE - 8, 3, '#0e0810');
                ctx.globalAlpha = 1;
              }
              ctx.drawImage(cell.flash > 0 ? spFlash(boulderImg) : boulderImg, sx + 1 + jx, sy + 1 + jy);
              if (cell.bState === 'tremble') {
                const blink = Math.floor(timeT * 14) & 1;
                pxText(P, '!', sx + 11, sy - 6, blink ? '#ffe866' : '#ff3a30', 'center', { out: '#180c14' });
              }
            } else if (cell.t === 6) {
              const pulse = 0.44 + 0.16 * Math.sin(timeT * 5);
              const rOff = Math.floor(timeT * 6) & 1;
              ctx.globalAlpha = 0.30;
              P.vl(sx + 10, sy - 14 + rOff, 14, '#fff29a');
              P.vl(sx + 11, sy - 18 + rOff, 18, '#ffe066');
              P.hl(sx - 6 + rOff, sy + 10, 8, '#fff29a');
              P.hl(sx + TILE - 2 - rOff, sy + 10, 8, '#fff29a');
              ctx.globalAlpha = 1;
              const open = levelCleared && clearT > 0.05;
              ctx.drawImage(spChest(open), sx, sy + 1);
              chestBeacon = { x: sx + 11, y: sy + 6, open };
              blooms.push({
                x: sx + 11, y: sy + 11, rx: 38, ry: 36, cutR: 60, cutA: 0.99,
                col: '#ffd23a', a: pulse,
              });
              blooms.push({
                x: sx + 11, y: sy - 16, rx: 28, ry: 36, cutR: 48, cutA: 0.88,
                col: '#ffe878', a: (open ? 0.34 : 0.22) + 0.08 * Math.sin(timeT * 4.2),
              });
            }
          }
        }

        // Animated cave beetles
        const bFr = Math.floor(timeT * 10) & 3;
        const bImg = spBeetle(bFr);
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const by = cellScreenY(bt.row) + 11;
          if (by < vTop - 12 || by > vBot + 12) continue;
          const bx = Math.round(GRID_X + bt.x);
          ctx.globalAlpha = 0.28;
          P.r(bx - 6, by + 5, 12, 2, '#0e0810');
          ctx.globalAlpha = 1;
          if (bt.dir < 0) {
            ctx.save();
            ctx.translate(bx, by - 6);
            ctx.scale(-1, 1);
            ctx.drawImage(bImg, -9, 0);
            ctx.restore();
          } else {
            ctx.drawImage(bImg, bx - 9, by - 6);
          }
        }

        // Dripping cave water droplets & expanding pixel floor splash rings
        for (let i = 0; i < waterDrops.length; i++) {
          const wd = waterDrops[i];
          if (!wd.active) continue;
          const dxp = Math.round(GRID_X + wd.x);
          const dyp = Math.round(vTop + wd.y - camY);
          if (dyp < vTop - 4 || dyp > vBot + 4) continue;
          if (wd.swell > 0) {
            // Ceiling anticipation droplet swell
            const big = wd.swell < 0.14;
            P.r(dxp, dyp, big ? 2 : 1, big ? 2 : 1, b.dripCol);
            if (big) P.p(dxp, dyp, '#ffffff');
          } else {
            // Falling stretched pixel droplet
            const tail = wd.vy > 90 ? 3 : 2;
            P.vl(dxp, dyp - tail, tail, b.dripCol);
            P.p(dxp, dyp, '#ffffff');
          }
        }
        for (let i = 0; i < splashRings.length; i++) {
          const sr = splashRings[i];
          const u = sr.t / sr.dur;
          const sxp = Math.round(GRID_X + sr.x);
          const syp = Math.round(vTop + sr.y - camY);
          if (syp < vTop - 2 || syp > vBot + 2) continue;
          const spread = Math.round(1 + u * 4);
          ctx.globalAlpha = clamp((1 - u) * 0.95, 0, 1);
          P.p(sxp - spread, syp - 1, b.dripCol);
          P.p(sxp + spread, syp - 1, b.dripCol);
          if (u < 0.55) {
            P.p(sxp - spread + 1, syp - 2, '#ffffff');
            P.p(sxp + spread - 1, syp - 2, '#ffffff');
          }
        }
        ctx.globalAlpha = 1;

        // Detect rumbling or falling boulder overhead for wide-eyed alarmed expression
        let boulderDanger = false;
        for (let br = Math.max(0, pRow - 5); br < pRow; br++) {
          for (let bc = Math.max(0, pCol - 1); bc <= Math.min(COLS - 1, pCol + 1); bc++) {
            const bCell = grid[br][bc];
            if (bCell && bCell.t === 5 && (bCell.bState === 'tremble' || bCell.bState === 'fall')) {
              boulderDanger = true;
              break;
            }
          }
          if (boulderDanger) break;
        }

        // Player — Physical Abibyan Miner (s = 0.38) with Disney 3-phase pickaxe animation!
        const ax = Math.round(GRID_X + visX + 11);
        const ay = Math.round(vTop + visY - camY + 21);
        const moving = slideT > 0;
        const swinging = swingT > 0;
        const swingProg = swinging ? clamp(1 - swingT / SWING_DUR, 0, 1) : 0;
        const hasFever = feverT > 0;
        let headLightX = ax + face * 10;
        let headLightY = ay - 22;

        if (!(inv > 0 && (Math.floor(timeT * 16) & 1))) {
          // Grounded shadow
          ctx.globalAlpha = 0.32;
          P.r(ax - 7, ay - 2, 14, 3, '#0e0810');
          ctx.globalAlpha = 1;

          // Build articulated arm targets & Disney 3-phase pickaxe pose
          // Phase 1 (0..0.34): Anticipation wind-up high
          // Phase 2 (0.34..0.68): Snap-down impact slam
          // Phase 3 (0.68..1.00): Follow-through recoil settle
          let armL = null;
          let armR = [18, -56, 1];
          let activeHand = 'R';
          let pickPose = face < 0 ? 'idleL' : 'idleR';

          if (levelCleared) {
            armL = [-16, -78, 1];
            armR = [16, -78, 1];
            pickPose = face < 0 ? 'upL' : 'upR';
          } else if (swinging) {
            const phaseWind = swingProg < 0.34;
            const phaseSlam = swingProg >= 0.34 && swingProg < 0.68;
            if (digDir === 1) {
              activeHand = 'R';
              if (phaseWind) { armR = [10, -88, 1]; pickPose = 'upR'; }
              else if (phaseSlam) { armR = [25, -28, 1]; pickPose = 'slamR'; }
              else { armR = [20, -44, 1]; pickPose = 'idleR'; }
            } else if (digDir === -1) {
              activeHand = 'L';
              if (phaseWind) { armL = [-10, -88, 1]; pickPose = 'upL'; }
              else if (phaseSlam) { armL = [-25, -28, 1]; pickPose = 'slamL'; }
              else { armL = [-20, -44, 1]; pickPose = 'idleL'; }
            } else {
              activeHand = 'R';
              if (phaseWind) { armR = [10, -90, 1]; pickPose = 'upD'; }
              else if (phaseSlam) { armR = [8, -12, 1]; pickPose = 'slamD'; }
              else { armR = [12, -32, 1]; pickPose = 'slamD'; }
            }
          } else if (face < 0) {
            activeHand = 'L';
            armL = [-18, -56, 1];
            armR = [12, -40, 0];
            pickPose = 'idleL';
          }

          const p = mp(0.38, {
            pose: 'idle',
            legs: moving ? 'rn' + (Math.floor(stride) % 6) : 'stand',
            wdir: face,
          }, true);
          if (armL) p.armL = armL;
          if (armR) p.armR = armR;
          p.eyes = {
            mode: api.over_ ? 'dizzy' : levelCleared ? 'happy' : (inv > 0 || boulderDanger) ? 'wide' : 'open',
            look: boulderDanger ? [0, -1] : [face, swinging && digDir === 0 ? 1 : 0],
          };
          if (levelCleared) p.mouth = 'laugh';

          const sprM = drawM(ctx, p, ax, ay, abSq);
          if (sprM.head) {
            const hx = Math.round(ax + sprM.head.x);
            const hy = Math.round(ay + sprM.head.y - sprM.head.ry);
            ctx.drawImage(helmetSpr(face), hx - 9, hy - 5);
            headLightX = Math.round(hx + (digDir === 0 ? beamSwayX * 0.6 : face * 22 + beamSwayX));
            headLightY = Math.round(hy + (digDir === 0 ? 22 + beamSwayY : beamSwayY));
            // Tiny alarmed pixel sweat drop when boulder rumbles overhead!
            if (boulderDanger && (Math.floor(timeT * 12) & 1)) {
              P.r(hx - face * 8, hy - 2, 2, 3, '#7ce8ff');
              P.p(hx - face * 8, hy - 2, '#ffffff');
            }
          }
          const hand = (activeHand === 'L' ? sprM.handL : sprM.handR) || sprM.handR;
          if (hand) {
            const px0 = Math.round(ax + hand.x);
            const py0 = Math.round(ay + hand.y);
            ctx.drawImage(pickaxeSpr(pickPose, hasFever), px0 - 7, py0 - 9);
            P.r(px0 - 1, py0 - 1, 3, 3, '#d8b298');
            if (hasFever) {
              blooms.push({
                x: px0, y: py0, rx: 14, ry: 14, cutR: 20, cutA: 0.55,
                col: '#ffe866', a: 0.34 + 0.1 * Math.sin(timeT * 12),
              });
            }
          }
        }

        // Crisp curved white/gold pickaxe impact smear arcs
        for (let i = 0; i < hitArcs.length; i++) {
          const ha = hitArcs[i];
          const hx = Math.round(GRID_X + ha.x);
          const hy = Math.round(vTop + ha.y - camY);
          const u = ha.t / ha.dur;
          const col = ha.gold ? '#ffe866' : '#fff6cc';
          const core = '#ffffff';
          ctx.globalAlpha = clamp(u * 1.45, 0, 1);
          if (ha.dir === 'D') {
            P.hl(hx - 7, hy + 4, 14, col);
            P.hl(hx - 5, hy + 5, 10, core);
            P.hl(hx - 9, hy + 1, 3, col);
            P.hl(hx + 6, hy + 1, 3, col);
            P.p(hx - 10, hy - 2, col); P.p(hx + 9, hy - 2, col);
            if (u > 0.5) {
              P.hl(hx - 4, hy + 6, 8, core);
              P.p(hx - 8, hy + 3, core); P.p(hx + 7, hy + 3, core);
            }
          } else if (ha.dir === 'L') {
            P.vl(hx - 4, hy - 7, 14, col);
            P.vl(hx - 5, hy - 5, 10, core);
            P.vl(hx - 1, hy - 9, 3, col);
            P.vl(hx - 1, hy + 6, 3, col);
            P.p(hx + 2, hy - 10, col); P.p(hx + 2, hy + 9, col);
            if (u > 0.5) {
              P.vl(hx - 6, hy - 4, 8, core);
              P.p(hx - 3, hy - 8, core); P.p(hx - 3, hy + 7, core);
            }
          } else {
            P.vl(hx + 4, hy - 7, 14, col);
            P.vl(hx + 5, hy - 5, 10, core);
            P.vl(hx + 1, hy - 9, 3, col);
            P.vl(hx + 1, hy + 6, 3, col);
            P.p(hx - 2, hy - 10, col); P.p(hx - 2, hy + 9, col);
            if (u > 0.5) {
              P.vl(hx + 6, hy - 4, 8, core);
              P.p(hx + 3, hy - 8, core); P.p(hx + 3, hy + 7, core);
            }
          }
        }
        ctx.globalAlpha = 1;

        // Carved wooden mine-shaft support timbers flanking both sides (13px each)
        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + TILE < vTop || sy > vBot) continue;
          const hasLan = (r % 4 === 1);
          const tImg = makeTimberTile(biome, hasLan);
          ctx.drawImage(tImg, 0, sy);
          ctx.save();
          ctx.translate(RW, sy);
          ctx.scale(-1, 1);
          ctx.drawImage(tImg, 0, 0);
          ctx.restore();
          if (hasLan) {
            const flick = 0.24 + 0.08 * Math.sin(timeT * 9 + r);
            blooms.push({
              x: 10, y: sy + 11, rx: 20, ry: 18, cutR: 34, cutA: 0.85,
              col: '#ffd268', a: flick,
            });
            blooms.push({
              x: RW - 10, y: sy + 11, rx: 20, ry: 18, cutR: 34, cutA: 0.85,
              col: '#ffd268', a: flick,
            });
          }
        }

        // === True Dynamic 2D Half-Res Subterranean Lightmap (Warm Key / Cool Fill) ===
        const lw = Math.ceil(RW / 2);
        const lh = Math.ceil(vh / 2);
        const lctx = ensureLightmap(lw, lh);
        const effTorch = cheepsGustT > 0 ? Math.max(0.08, torch * 0.82) : torch;
        const darkAlpha = clamp(0.32 + (1 - effTorch) * 0.34 - (flashLight > 0 ? flashLight * 0.3 : 0), 0.24, 0.70);

        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, lw, lh);
        lctx.globalAlpha = darkAlpha;
        lctx.fillStyle = b.shadowTint;
        lctx.fillRect(0, 0, lw, lh);
        lctx.globalAlpha = 1;

        lctx.globalCompositeOperation = 'destination-out';
        // Sunlit surface entrance daylight cutout
        if (entY + TILE * 2 > vTop - 10) {
          punchLight(lctx, (RW / 2) * 0.5, (entY - vTop + 18) * 0.5, 48, 0.96);
        }
        // Abibyan body halo + directional headlamp cone
        const bodyRad = (34 + torch * 26) * 0.5;
        punchLight(lctx, ax * 0.5, (ay - 12 - vTop) * 0.5, bodyRad, 0.96);
        punchLight(lctx, headLightX * 0.5, (headLightY - vTop) * 0.5, (28 + torch * 22) * 0.5, 0.88);
        // Visible gems, pickups, TNT, relics, wall lanterns & treasure chest
        for (let i = 0; i < blooms.length; i++) {
          const bl = blooms[i];
          punchLight(lctx, bl.x * 0.5, (bl.y - vTop) * 0.5, bl.cutR * 0.5, bl.cutA);
        }
        lctx.globalCompositeOperation = 'source-over';

        ctx.drawImage(lmCv, 0, vTop, RW, vh);

        // Post-lightmap additive warm/colored key blooms for vivid contrast against cool shadows
        for (let i = 0; i < blooms.length; i++) {
          const bl = blooms[i];
          mgDiffuse(ctx, bl.x, bl.y, Math.round(bl.rx), Math.round(bl.ry), bl.col, bl.a);
        }
        mgDiffuse(ctx, headLightX, headLightY, Math.round(22 + torch * 8), Math.round(14 + torch * 5), '#ffe888', 0.24 + torch * 0.10);

        // Dynamic Golden Chest Beacon: upward shimmering light rays & rising sparkle motes
        if (chestBeacon) {
          const bx0 = chestBeacon.x;
          const by0 = chestBeacon.y;
          const rayBoost = chestBeacon.open ? 1.35 : 1;
          const rayDefs = [
            { dx: -9, w: 3, h: 38, ph: 0.0 },
            { dx: -2, w: 5, h: 52, ph: 1.4 },
            { dx: 7, w: 3, h: 36, ph: 2.8 },
          ];
          for (let i = 0; i < rayDefs.length; i++) {
            const rd = rayDefs[i];
            const sh = 0.09 + 0.06 * Math.sin(timeT * 4.5 + rd.ph);
            ctx.globalAlpha = clamp(sh * rayBoost, 0, 0.28);
            const rx = Math.round(bx0 + rd.dx);
            P.r(rx, by0 - rd.h, rd.w, rd.h, '#ffe878');
            P.vl(rx + (rd.w >> 1), by0 - rd.h + 6, rd.h - 6, '#fff8c8');
          }
          // Rising golden sparkle motes drifting upward from chest crown
          for (let i = 0; i < 8; i++) {
            const prog = (timeT * (0.45 + (i % 3) * 0.16) + i * 0.19) % 1;
            const mx = Math.round(bx0 + Math.sin(timeT * 2.5 + i * 1.7) * (6 + prog * 10) + ((i & 1) ? 3 : -3));
            const my = Math.round(by0 - 2 - prog * 46);
            if (my < vTop || my > vBot) continue;
            ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.92;
            const mCol = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe866' : '#ffd23a';
            P.r(mx, my, prog < 0.5 && (i % 3 === 0) ? 2 : 1, prog < 0.5 && (i % 3 === 0) ? 2 : 1, mCol);
          }
          ctx.globalAlpha = 1;
        }

        // Crisp post-lightmap directional pickaxe hit-sparks & rock chunks (pop sharply over dark rock!)
        for (let i = 0; i < hitSparks.length; i++) {
          const sp = hitSparks[i];
          const sxp = Math.round(GRID_X + sp.x);
          const syp = Math.round(vTop + sp.y - camY);
          if (syp < vTop || syp > vBot) continue;
          ctx.globalAlpha = clamp((sp.t / sp.dur) * 1.35, 0, 1);
          P.r(sxp, syp, sp.sz, sp.sz, sp.col);
        }
        ctx.globalAlpha = 1;

        // 4-Frame Metal-Slug-style TNT Pixel Fireball Explosions
        // Frame 0: blinding white-hot core + rays
        // Frame 1: expanding amber/yellow billow with white core
        // Frame 2: scalloped crimson/orange ring clusters
        // Frame 3: drifting cool purple-grey smoke wisps
        for (let i = 0; i < fireballs.length; i++) {
          const fb = fireballs[i];
          const u = fb.t / fb.dur;
          const fx0 = Math.round(GRID_X + fb.wx);
          const fy0 = Math.round(vTop + fb.wy - camY);
          if (fy0 < vTop - 36 || fy0 > vBot + 36) continue;
          if (u < 0.16) {
            // Frame 0: White-hot core burst + cross rays
            P.r(fx0 - 12, fy0 - 12, 24, 24, '#ffae38');
            P.r(fx0 - 9, fy0 - 9, 18, 18, '#fff288');
            P.r(fx0 - 6, fy0 - 6, 12, 12, '#ffffff');
            P.hl(fx0 - 20, fy0 - 1, 40, '#fff8c8');
            P.vl(fx0 - 1, fy0 - 20, 40, '#fff8c8');
          } else if (u < 0.38) {
            // Frame 1: Expanding amber/yellow pixel billow
            const rad = Math.round(14 + (u - 0.16) * 40);
            const lobeOff = [[-6, -5], [6, -4], [-5, 6], [7, 5], [0, -8], [0, 8]];
            for (let k = 0; k < lobeOff.length; k++) {
              const lx = fx0 + Math.round(lobeOff[k][0] * (rad / 14));
              const ly = fy0 + Math.round(lobeOff[k][1] * (rad / 14));
              P.r(lx - 7, ly - 7, 14, 14, '#c8241e');
              P.r(lx - 5, ly - 5, 10, 10, '#ff7a20');
              P.r(lx - 3, ly - 3, 6, 6, '#ffe052');
            }
            P.r(fx0 - 6, fy0 - 6, 12, 12, '#fff8b8');
          } else if (u < 0.68) {
            // Frame 2: Scalloped crimson ring breaking outward
            const spread = Math.round(12 + (u - 0.38) * 38);
            const ringPts = 8;
            for (let k = 0; k < ringPts; k++) {
              const ang = (k / ringPts) * Math.PI * 2 + fb.seed * 0.1;
              const rx = fx0 + Math.round(Math.cos(ang) * spread);
              const ry = fy0 + Math.round(Math.sin(ang) * spread);
              P.r(rx - 4, ry - 4, 8, 8, '#381628');
              P.r(rx - 3, ry - 3, 6, 6, '#d62828');
              P.r(rx - 2, ry - 2, 4, 4, '#ff8e2c');
            }
          } else {
            // Frame 3: Rising cool purple-grey smoke wisps
            const v2 = (u - 0.68) / 0.32;
            ctx.globalAlpha = clamp(1 - v2, 0, 1) * 0.85;
            const puffPts = [[-10, -8], [9, -10], [-4, -14], [12, 2], [-12, 4], [2, 6]];
            for (let k = 0; k < puffPts.length; k++) {
              const px0 = fx0 + puffPts[k][0] + Math.round(v2 * (k % 2 ? 4 : -4));
              const py0 = fy0 + puffPts[k][1] - Math.round(v2 * 12);
              const sz = Math.max(2, Math.round(7 - v2 * 4));
              P.r(px0 - (sz >> 1), py0 - (sz >> 1), sz, sz, k % 2 ? '#5a4a6a' : '#8a7a9c');
            }
            ctx.globalAlpha = 1;
          }
        }

        // Subtle shimmering dust trail on swipe gestures
        if (swipeTrail.length > 0) {
          for (let i = 0; i < swipeTrail.length; i++) {
            const tp = swipeTrail[i];
            const u = tp.t / tp.dur;
            const tx = Math.round(tp.x + tp.sx * (1 - u));
            const ty = Math.round(tp.y + tp.sy * (1 - u));
            if (ty < vTop || ty > vBot) continue;
            ctx.globalAlpha = u * 0.78;
            P.p(tx, ty, u > 0.65 ? '#ffffff' : u > 0.35 ? '#ffe888' : b.glowTint);
            if (i % 3 === 0 && u > 0.45) {
              P.p(tx + 1, ty, '#fff6c0');
              P.p(tx, ty - 1, '#fff6c0');
            }
          }
          ctx.globalAlpha = 1;
        }

        if (flashT > 0) {
          ctx.globalAlpha = Math.min(0.32, flashT);
          P.r(GRID_X, vTop, GRID_W, vh, '#ff4838');
          ctx.globalAlpha = 1;
        }
        if (flashLight > 0) {
          ctx.globalAlpha = Math.min(0.36, flashLight * 0.72);
          P.r(GRID_X, vTop, GRID_W, vh, '#fff4b8');
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // Top clean Torch + Depth strip (y = 62..78 on tall screens)
        const hY = topStripY();
        const hH = topStripH();
        P.r(0, hY, RW, hH, '#2a1a12');
        P.hl(0, hY, RW, feverT > 0 ? '#ffe866' : '#764e34');
        P.hl(0, hY + hH - 1, RW, '#160c08');
        P.p(2, hY + 3, '#ffd25a'); P.p(RW - 3, hY + 3, '#ffd25a');

        // Flame icon
        const ff = Math.floor(timeT * 10) & 1;
        P.r(7, hY + 3, 5, 10, '#160c0a');
        P.r(8, hY + 5 + (ff ? 0 : 1), 3, 5, feverT > 0 ? '#ffe866' : torch > 0.35 ? '#ff9828' : '#ff4838');
        P.r(9, hY + 4 + ff, 1, 3, '#fff6a0');

        // Torch fuel bar (left)
        const barX = 15, barY = hY + 4, barW = 72, barH = 8;
        P.r(barX - 1, barY - 1, barW + 2, barH + 2, '#120a08');
        P.r(barX, barY, barW, barH, '#2e1e1c');
        const fw = Math.round(barW * clamp(torch, 0, 1));
        if (fw > 0) {
          const fc = feverT > 0 ? '#ffe852' : torch > 0.35 ? '#ffbe38' : ff ? '#ff483c' : '#ff8c30';
          P.r(barX, barY, fw, barH, fc);
          P.hl(barX, barY, fw, '#fff09c');
          P.hl(barX, barY + barH - 1, fw, feverT > 0 ? '#d89a14' : '#a85418');
        }

        // Crisp depth progress (e.g. "12-20")
        const depthStr = String(maxDepth) + '-' + String(targetDepth);
        pxText(P, depthStr, 128, hY + 4, feverT > 0 ? '#fff6a8' : '#ffe89c', 'center', { out: '#160c0a' });

        // Mini golden chest icon (right)
        const chX = RW - 14, chY = hY + 4;
        P.r(chX, chY, 8, 8, '#160c0a');
        P.r(chX + 1, chY + 1, 6, 6, '#b8682c');
        P.hl(chX + 1, chY + 3, 6, '#ffd23a');
        P.p(chX + 3, chY + 3, '#fff8c8');
        P.p(chX + 4, chY + 3, '#fff8c8');

        // Floating ×N КОМБО / ЖАР! badge below the top status bar when chaining gems toward Fever Pickaxe
        if (gemChain >= 2 || feverT > 0) {
          const isFever = feverT > 0;
          const label = isFever
            ? '×' + Math.max(3, gemChain) + ' ЖАР!'
            : '×' + gemChain + ' КОМБО';
          const bw = Math.max(58, label.length * 6 + 12), bh = 14;
          const bx = Math.round(RW / 2 - bw / 2);
          const by = hY + hH + 2;
          const pulse = Math.floor(timeT * 10) & 1;
          P.r(bx, by, bw, bh, isFever ? (pulse ? '#fff4a8' : '#ffe04a') : '#e6b83c');
          P.r(bx + 1, by + 1, bw - 2, bh - 2, isFever ? '#5c3208' : '#2a1810');
          const ratio = isFever ? clamp(feverT / 4.5, 0, 1) : clamp(gemChainTimer / 3.8, 0, 1);
          const barW2 = Math.round((bw - 4) * ratio);
          if (barW2 > 0) P.hl(bx + 2, by + bh - 2, barW2, isFever ? '#ffe852' : '#ffbe38');
          pxText(P, label, Math.round(RW / 2), by + 3, isFever ? '#fff8c8' : '#ffe866', 'center', { font: '57', out: '#160c0a' });
        }

        // Tactile bottom 3-button Dig-Pad
        drawDigPad(ctx, P);
      },

      down(x, y) {
        hideTip();
        const padDir = hitPad(x, y);
        if (padDir) {
          ptrDown = true;
          ptrMode = 'pad';
          padPressed = padDir;
          heldDir = padDir;
          padGlow[padDir] = 0.16;
          repeatTimer = REPEAT_DUR;
          queueInput(padDir);
          return;
        }
        ptrDown = true;
        ptrMode = 'view';
        ptrX = x;
        ptrY = y;
        ptrDragged = false;
        pushSwipePoint(x, y);
      },

      move(x, y) {
        if (!ptrDown) return;
        if (ptrMode === 'pad') {
          const padDir = hitPad(x, y);
          if (padDir !== heldDir) {
            padPressed = padDir;
            heldDir = padDir;
            if (padDir) {
              padGlow[padDir] = 0.16;
              repeatTimer = REPEAT_DUR;
              queueInput(padDir);
            }
          }
          return;
        }
        pushSwipePoint(x, y);
        if (ptrDragged) return;
        const dx = x - ptrX, dy = y - ptrY;
        if (dx * dx + dy * dy >= 196) { // >= 14px swipe threshold
          ptrDragged = true;
          for (let s = 1; s <= 4; s++) {
            pushSwipePoint(ptrX + dx * (s / 4), ptrY + dy * (s / 4));
          }
          if (Math.abs(dx) > Math.abs(dy)) queueInput(dx < 0 ? 'L' : 'R');
          else if (dy > 0) queueInput('D');
        }
      },

      up(x, y) {
        if (!ptrDown) return;
        const mode = ptrMode;
        const wasDrag = ptrDragged;
        ptrDown = false;
        ptrMode = null;
        ptrDragged = false;
        padPressed = null;
        heldDir = null;
        if (mode === 'pad' || wasDrag) return;
        // Tap directly on an adjacent tile inside viewport
        const vTop = viewTop(), vBot = viewBot();
        if (y >= vTop && y <= vBot) {
          const tc = Math.floor((x - GRID_X) / TILE);
          const tr = Math.floor((y - vTop + camY) / TILE);
          if (tr === pRow && tc === pCol - 1) { queueInput('L'); return; }
          if (tr === pRow && tc === pCol + 1) { queueInput('R'); return; }
          if (tr === pRow + 1 && tc === pCol) { queueInput('D'); return; }
          const pxCenter = cellScreenX(pCol) + 11;
          const dx = x - pxCenter;
          if (dx < -TILE * 0.65) queueInput('L');
          else if (dx > TILE * 0.65) queueInput('R');
          else queueInput('D');
        }
      },

      key(k, d) {
        let dir = null;
        if (k === 'ArrowLeft' || k === 'KeyA') dir = 'L';
        else if (k === 'ArrowRight' || k === 'KeyD') dir = 'R';
        else if (k === 'ArrowDown' || k === 'KeyS' || k === 'Space') dir = 'D';
        if (!dir) return;
        if (d) {
          if (heldKeyDir !== dir) {
            heldKeyDir = dir;
            padGlow[dir] = 0.16;
            repeatTimer = REPEAT_DUR;
            queueInput(dir);
          }
        } else if (heldKeyDir === dir) {
          heldKeyDir = null;
        }
      },

      st: () => ({
        col: pCol,
        row: pRow,
        depth: maxDepth,
        targetDepth,
        torch,
        gems: countType(4),
        boulders: countType(5),
        lanterns: countType(8),
        tnt: countType(9),
        relics: countType(10),
        gemChain,
        feverT,
        beetles: beetles.filter((x) => x.alive).length,
        inv,
      }),
    };

    return g;
  }

  return Dig;
});
