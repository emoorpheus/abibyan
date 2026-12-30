'use strict';
MINI.register('dig', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, easeOf, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgDiffuse, tile, api } = M;

  // =====================================================================
  // dig — «Клад в пещере» (16-bit SNES/GBA Underground Adventure)
  // 7-column x 24x24px autotiled cave digger (7*24 = 168, OX = 6 rock walls).
  // 4 hue-shifted underground biomes (every 2 levels):
  //   0 Terracotta Goldmine, 1 Emerald Crystal Grotto,
  //   2 Sapphire Frost Cavern, 3 Volcanic Magma Core.
  // =====================================================================

  const COLS = 7, T = 24, OX = 6; // 6 + 168 + 6 = 180 (RW)
  const SWING_DUR = 0.16;
  const SLIDE_DUR = 0.095;
  const TREMBLE_DUR = 0.55;
  const INV_DUR = 1.1;

  // Cell types:
  // 0 empty, 1 dirt, 2 rock (2hp), 3 obsidian, 4 gem, 5 boulder, 6 chest, 7 slime, 8 lantern

  const BIOMES = [
    {
      name: 'Terracotta Goldmine',
      wall: '#4a2c20', wallHi: '#784832', wallDk: '#24140e',
      prop: '#8e5a2e', propHi: '#c48648', propDk: '#3b2112',
      back: '#261511', backBand: '#2e1a15', backPillar: '#1d0f0c', backSpeck: '#3d241c',
      dirt: '#9a5836', dirtMid: '#824629', dirtHi: '#c47b4a', dirtDk: '#4f2818', dirtPeb: '#dfa96e',
      crust: '#6e8c3c', crustHi: '#9ec458',
      tendril: '#6b3e22',
      rock: '#6c5a56', rockHi: '#98847e', rockDk: '#3c2e2c', rockCrk: '#201614', vein: '#e2a83c',
      glowTint: '#ffbe55', vigCol: '10,6,14',
    },
    {
      name: 'Emerald Crystal Grotto',
      wall: '#1c342e', wallHi: '#345e52', wallDk: '#0e1d1a',
      prop: '#26c47e', propHi: '#98ffd0', propDk: '#125a3c',
      back: '#11221e', backBand: '#162c27', backPillar: '#0c1816', backSpeck: '#22423a',
      dirt: '#366858', dirtMid: '#2a5446', dirtHi: '#5a9c84', dirtDk: '#1a362e', dirtPeb: '#7fe0b6',
      crust: '#3aa878', crustHi: '#86f4be',
      tendril: '#26664a',
      rock: '#3c5454', rockHi: '#628684', rockDk: '#223232', rockCrk: '#101b1b', vein: '#48ffae',
      glowTint: '#6effb0', vigCol: '6,12,14',
    },
    {
      name: 'Sapphire Frost Cavern',
      wall: '#1e2848', wallHi: '#384b7e', wallDk: '#0e1426',
      prop: '#66c4ff', propHi: '#d8f4ff', propDk: '#24588a',
      back: '#11182e', backBand: '#17213d', backPillar: '#0c1122', backSpeck: '#26365e',
      dirt: '#344c7e', dirtMid: '#283c66', dirtHi: '#5a7ec2', dirtDk: '#1a2748', dirtPeb: '#9ac6f8',
      crust: '#8cd4ff', crustHi: '#e8f8ff',
      tendril: '#56a6e0',
      rock: '#424e6e', rockHi: '#6e80aa', rockDk: '#262d42', rockCrk: '#121624', vein: '#8ae2ff',
      glowTint: '#7ec8ff', vigCol: '6,9,18',
    },
    {
      name: 'Volcanic Magma Core',
      wall: '#321a24', wallHi: '#5a2e3e', wallDk: '#180c12',
      prop: '#ff6e32', propHi: '#ffe072', propDk: '#681c14',
      back: '#1c0f16', backBand: '#28151d', backPillar: '#140a10', backSpeck: '#3d2028',
      dirt: '#643038', dirtMid: '#50242c', dirtHi: '#96484c', dirtDk: '#34161c', dirtPeb: '#e88246',
      crust: '#8a342e', crustHi: '#ff783a',
      tendril: '#ff5c28',
      rock: '#4a363e', rockHi: '#745660', rockDk: '#281c22', rockCrk: '#ff722c', vein: '#ff8a34',
      glowTint: '#ff8238', vigCol: '14,6,10',
    },
  ];

  // Gem palettes: 0 ruby, 1 emerald, 2 sapphire, 3 golden banana nugget
  const GEMS = [
    { name: 'ruby', base: '#e63258', hi: '#ffa6ba', sp: '#fff2f6', glow: '#ff4872' },
    { name: 'emerald', base: '#26c874', hi: '#9affc8', sp: '#f0fff8', glow: '#48ff9c' },
    { name: 'sapphire', base: '#3886f0', hi: '#a6d8ff', sp: '#f0faff', glow: '#5cb2ff' },
    { name: 'gold', base: '#f0b824', hi: '#fff08a', sp: '#fffff0', glow: '#ffd848' },
  ];

  function spFlash(src) {
    if (!src._flash) {
      const cv0 = PX.canvas(src.width, src.height), c = cv0.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, src.width, src.height);
      src._flash = cv0;
    }
    return src._flash;
  }

  // Smooth pre-baked radial darkness vignette (no blocky 6x6 loops!)
  function makeVignette() {
    return once('digVig_v1', () => {
      const sz = 256, c = PX.canvas(sz, sz), g = c.getContext('2d');
      const cx = sz / 2;
      const grad = g.createRadialGradient(cx, cx, sz * 0.14, cx, cx, cx);
      grad.addColorStop(0.0, 'rgba(8,5,14,0)');
      grad.addColorStop(0.38, 'rgba(8,5,14,0.08)');
      grad.addColorStop(0.62, 'rgba(8,5,14,0.34)');
      grad.addColorStop(0.84, 'rgba(8,5,14,0.68)');
      grad.addColorStop(1.0, 'rgba(8,5,14,0.88)');
      g.fillStyle = grad;
      g.fillRect(0, 0, sz, sz);
      return c;
    });
  }

  // Subtle parallax background cavern strata strip (tileable vertically)
  function makeBackStrip(bIdx) {
    return once('digBack_' + bIdx, () => tile(COLS * T, T * 4, (P) => {
      const b = BIOMES[bIdx];
      const w = COLS * T, h = T * 4;
      P.r(0, 0, w, h, b.back);
      // Curved subtle strata bands
      for (let y = 0; y < h; y += 16) {
        const bh = 6 + ((y >> 4) & 1) * 2;
        for (let x = 0; x < w; x++) {
          const wave = Math.round(Math.sin(x * 0.08 + y * 0.1) * 1.4);
          P.vl(x, clamp(y + wave, 0, h - bh), bh, b.backBand);
        }
      }
      // Subtle vertical rock pillars behind tunnels
      for (const px of [18, 76, 134]) {
        P.r(px, 0, 14, h, b.backPillar);
        P.vl(px + 2, 0, h, b.backBand);
        P.vl(px + 12, 0, h, b.backBand);
      }
      // Scattered background pebbles & fossil flecks
      for (let i = 0; i < 42; i++) {
        const sx = Math.floor(PX.hash(i, 1, 71 + bIdx) * (w - 4));
        const sy = Math.floor(PX.hash(i, 2, 83 + bIdx) * (h - 3));
        if (i % 7 === 0) {
          P.r(sx, sy, 3, 2, b.backSpeck);
        } else {
          P.p(sx, sy, b.backSpeck);
        }
      }
    }));
  }

  // Organic 4-bit neighbor autotiled dirt/strata block (24x24)
  // mask bits: 1=top solid, 2=right solid, 4=bottom solid, 8=left solid
  function makeDirtTile(bIdx, mask, variant) {
    const v = variant & 1;
    return once('digD2_' + bIdx + '_' + mask + '_' + v, () => tile(T, T, (P, cx) => {
      const b = BIOMES[bIdx];
      const topOpen = !(mask & 1);
      const rightOpen = !(mask & 2);
      const botOpen = !(mask & 4);
      const leftOpen = !(mask & 8);

      // Base body
      P.r(0, 0, T, T, b.dirt);

      // Horizontal curved strata bands
      const s1 = 6 + v * 3;
      const s2 = 15 - v * 2;
      for (let x = 0; x < T; x++) {
        const w1 = Math.round(Math.sin(x * 0.35 + v * 2) * 0.9);
        const w2 = Math.round(Math.cos(x * 0.3 + v) * 0.8);
        if (s1 + w1 >= 2 && s1 + w1 < T - 2) {
          P.p(x, s1 + w1, b.dirtMid);
          P.p(x, s1 + w1 + 1, b.dirtHi);
        }
        if (s2 + w2 >= 2 && s2 + w2 < T - 2) {
          P.p(x, s2 + w2, b.dirtDk);
          if (x % 2 === 0) P.p(x, s2 + w2 + 1, b.dirtMid);
        }
      }

      // Embedded pebbles / fossils / mineral flecks
      for (let i = 0; i < 6; i++) {
        const px = 3 + Math.floor(PX.hash(i, v + mask, 19 + bIdx) * (T - 7));
        const py = 4 + Math.floor(PX.hash(i, v + mask, 37 + bIdx) * (T - 8));
        if (i === 0) {
          P.r(px, py, 3, 2, b.dirtDk);
          P.p(px, py, b.dirtPeb);
        } else if (i === 1 && v === 1) {
          // Tiny spiral fossil or mineral glint
          P.p(px, py, b.dirtPeb);
          P.p(px + 1, py, b.dirtHi);
          P.p(px + 1, py + 1, b.dirtDk);
          P.p(px, py + 1, b.dirtPeb);
        } else {
          P.p(px, py, i % 2 ? b.dirtDk : b.dirtHi);
        }
      }

      // Subtle internal fracture line
      if (v === 0 && (mask & 1) && (mask & 4)) {
        const fx0 = 6 + (mask % 7);
        P.p(fx0, 9, b.dirtDk);
        P.p(fx0 + 1, 10, b.dirtDk);
        P.p(fx0 + 2, 10, b.dirtDk);
      }

      // Exposed edges: organic dark outline + rounded corners + biome crust/tendrils
      if (topOpen) {
        P.hl(0, 0, T, b.dirtDk);
        P.hl(1, 1, T - 2, b.crust);
        P.hl(2, 2, T - 4, b.crustHi);
        for (let x = 2; x < T - 2; x += 3) {
          const dip = Math.floor(PX.hash(x, v, 53 + bIdx) * 3);
          if (dip > 0) P.vl(x, 2, dip + 1, b.crust);
          if (dip === 2 && x + 1 < T - 2) P.p(x + 1, 2, b.crustHi);
        }
      }
      if (botOpen) {
        P.hl(0, T - 1, T, '#140c10');
        P.hl(0, T - 2, T, b.dirtDk);
        P.hl(1, T - 3, T - 2, b.dirtMid);
        // Hanging root tendrils / frost icicles / ember drips
        for (let x = 3; x < T - 3; x += 5) {
          const tLen = 1 + Math.floor(PX.hash(x, v + bIdx, 97) * 3);
          P.vl(x, T - 2, tLen, b.tendril);
          if (bIdx === 2 && tLen >= 2) P.p(x, T - 1 + tLen - 1, b.crustHi);
          if (bIdx === 3 && tLen >= 2) P.p(x, T - 1 + tLen - 1, '#ffd24a');
        }
      }
      if (leftOpen) {
        P.vl(0, 0, T, '#1a1014');
        P.vl(1, 1, T - 2, b.dirtHi);
        P.vl(2, 2, T - 4, b.dirtMid);
      }
      if (rightOpen) {
        P.vl(T - 1, 0, T, '#140c10');
        P.vl(T - 2, 1, T - 2, b.dirtDk);
      }

      // Rounded outer corners (alpha carve = organic cave rock silhouettes!)
      if (topOpen && leftOpen) {
        cx.clearRect(0, 0, 2, 1); cx.clearRect(0, 1, 1, 1);
        P.p(1, 1, b.dirtDk); P.p(2, 1, b.crustHi);
      }
      if (topOpen && rightOpen) {
        cx.clearRect(T - 2, 0, 2, 1); cx.clearRect(T - 1, 1, 1, 1);
        P.p(T - 2, 1, b.dirtDk);
      }
      if (botOpen && leftOpen) {
        cx.clearRect(0, T - 1, 2, 1); cx.clearRect(0, T - 2, 1, 1);
        P.p(1, T - 2, '#140c10');
      }
      if (botOpen && rightOpen) {
        cx.clearRect(T - 2, T - 1, 2, 1); cx.clearRect(T - 1, T - 2, 1, 1);
        P.p(T - 2, T - 2, '#140c10');
      }
    }));
  }

  function makeRockTile(bIdx, damaged) {
    return once('digRk2_' + bIdx + '_' + (damaged ? 1 : 0), () => SPX(T, T, (a) => {
      const b = BIOMES[bIdx];
      const m = a.mat('rk_' + bIdx, b.rock, 2, { rim: true });
      a.rbox(1, 1, T - 1, T - 1, 4, IT, m);
    }, (d) => {
      const b = BIOMES[bIdx];
      // Top bevel sheen
      d.hline(5, 18, 2, b.rockHi);
      // Mineral vein
      d.px(6, 7, b.vein); d.px(7, 8, b.vein); d.px(8, 8, b.vein);
      d.px(15, 14, b.vein); d.px(16, 15, b.vein); d.px(16, 16, b.vein);
      // Facet cracks
      d.px(9, 11, b.rockCrk); d.px(10, 12, b.rockCrk); d.px(11, 12, b.rockCrk);
      d.px(12, 13, b.rockCrk); d.px(12, 14, b.rockCrk);
      if (damaged) {
        d.hline(4, 9, 6, b.rockCrk);
        d.px(9, 7, b.rockCrk); d.px(10, 8, b.rockCrk); d.px(11, 9, b.rockCrk);
        d.px(12, 10, '#120a0e'); d.px(13, 11, b.rockCrk); d.px(14, 12, b.rockCrk);
        d.px(15, 13, b.rockCrk); d.px(16, 14, b.rockCrk); d.px(17, 15, b.rockCrk);
        d.px(8, 13, b.rockCrk); d.px(7, 15, b.rockCrk); d.px(6, 17, b.rockCrk);
        d.px(5, 18, b.rockHi); d.px(15, 8, b.rockHi);
      }
    }));
  }

  function makeObsidianTile(bIdx) {
    return once('digObs2_' + bIdx, () => SPX(T, T, (a) => {
      const m = a.mat('obs_' + bIdx, '#261b3a', 2, { spec: true });
      a.rbox(1, 1, T - 1, T - 1, 3, IT, m);
    }, (d) => {
      const b = BIOMES[bIdx];
      d.hline(4, 19, 2, '#6a5696');
      d.hline(4, 12, 3, '#9a84cc');
      d.px(5, 15, '#120b1e'); d.px(6, 14, '#120b1e'); d.px(7, 13, '#120b1e');
      d.px(15, 7, b.vein); d.px(16, 8, '#3b2c5c');
      d.hline(5, 18, 19, '#120b1e');
    }));
  }

  function makeSlimeTile() {
    return once('digSlime2', () => SPX(T, T, (a) => {
      const m = a.mat('slm', '#6cd628', 1, { spec: true });
      a.ell(12, 11, 10, 8.5, IT, m);
      a.ell(6, 18, 2.5, 3.2, IT, m);
      a.ell(17, 17, 3.0, 3.8, IT, m);
    }, (d) => {
      d.hline(7, 12, 5, '#e8ffa4');
      d.px(6, 6, '#e8ffa4');
      d.px(15, 9, '#d8ff88');
      d.px(17, 19, '#d8ff88');
      d.px(9, 13, '#3c8c14'); d.px(10, 14, '#3c8c14');
    }));
  }

  function makeSideWall(bIdx, variant) {
    return once('digWall2_' + bIdx + '_' + variant, () => tile(OX, T, (P) => {
      const b = BIOMES[bIdx];
      P.r(0, 0, OX, T, b.wallDk);
      P.r(0, 0, OX - 1, T, b.wall);
      P.vl(OX - 1, 0, T, '#140c10');
      P.vl(OX - 2, 0, T, b.wallHi);
      // Stone mortar seams
      P.hl(0, 8, OX - 1, b.wallDk);
      P.hl(0, 17, OX - 1, b.wallDk);
      if (variant === 0) {
        // Biome architectural prop on rock wall
        if (bIdx === 0) {
          // Wooden mine timber beam + brass bolt
          P.r(1, 2, 4, 20, b.prop);
          P.vl(4, 2, 20, b.propHi);
          P.vl(1, 2, 20, b.propDk);
          P.p(3, 5, '#ffd86a'); P.p(3, 18, '#ffd86a');
        } else if (bIdx === 1) {
          // Glowing emerald crystal cluster
          P.r(2, 6, 3, 5, b.propDk);
          P.r(3, 7, 2, 3, b.prop);
          P.p(4, 7, b.propHi);
        } else if (bIdx === 2) {
          // Frost ice vein
          P.vl(3, 3, 7, b.prop);
          P.p(4, 5, b.propHi); P.p(3, 13, b.propHi);
        } else {
          // Glowing magma crack
          P.p(2, 6, b.propDk); P.p(3, 7, b.prop); P.p(4, 8, b.propHi); P.p(4, 9, b.prop);
        }
      }
    }));
  }

  // 3D SPX Hard Hat with glowing headlamp (16x10)
  function spHardHat() {
    return once('digHat_v1', () => SPX(16, 10, (a) => {
      const yel = a.mat('hatY', '#ffd02a', 1, { spec: true });
      const rim = a.mat('hatR', '#d89a14', 1);
      const lamp = a.mat('hatL', '#e8f8ff', 1, { spec: true });
      a.ell(8, 5, 5.5, 4.0, IT, yel);
      a.rbox(1, 6, 15, 8, 1, IT, rim);
      a.rbox(6, 3, 10, 6, 1, IT, lamp);
    }, (d) => {
      d.hline(5, 9, 2, '#fff8b8');
      d.hline(7, 9, 4, '#ffffff');
      d.px(8, 5, '#c8f4ff');
      d.hline(2, 13, 7, '#a86e0c');
    }));
  }

  // 3D SPX Faceted Gemstones (18x18)
  function spGem(gc) {
    return once('digGem3D_' + gc, () => SPX(18, 18, (a) => {
      const g = GEMS[gc % 4];
      const mat = a.mat('gem_' + g.name, g.base, 2, { spec: true, rim: true });
      if (gc === 3) {
        // Golden banana nugget crystal
        a.poly([[4, 12], [6, 5], [11, 2], [14, 4], [12, 10], [8, 15]], IT, mat);
      } else if (gc === 1) {
        // Emerald octagon cut
        a.poly([[6, 2], [12, 2], [15, 6], [15, 12], [12, 16], [6, 16], [3, 12], [3, 6]], IT, mat);
      } else if (gc === 2) {
        // Sapphire crystal spire
        a.poly([[9, 1], [15, 7], [13, 15], [5, 15], [3, 7]], IT, mat);
      } else {
        // Ruby faceted diamond
        a.poly([[9, 1], [16, 8], [9, 16], [2, 8]], IT, mat);
      }
    }, (d) => {
      const g = GEMS[gc % 4];
      d.px(7, 4, g.sp); d.px(8, 4, g.hi); d.px(6, 5, g.hi);
      d.px(9, 6, g.hi); d.px(11, 12, '#180c18');
    }));
  }

  // 3D SPX Granite Boulder (22x22)
  function spBoulder() {
    return once('digBld3D_v1', () => SPX(22, 22, (a) => {
      const rock = a.mat('bldR', '#786c70', 2, { rim: true });
      a.ell(11, 11, 9.2, 8.8, IT, rock);
      a.ell(8, 6, 4.2, 2.6, IT, a.mat('bldM', '#5c843c', 1));
    }, (d) => {
      d.hline(7, 11, 4, '#92c458');
      d.hline(12, 15, 6, '#c8bebc');
      d.px(13, 11, '#2a2226'); d.px(14, 12, '#2a2226'); d.px(14, 13, '#2a2226');
      d.px(6, 13, '#2a2226'); d.px(7, 14, '#2a2226');
      d.hline(7, 15, 18, '#383034');
    }));
  }

  // 3D SPX Animated Cave Beetle (20x14, 4-frame leg scuttle)
  function spBeetle(fr) {
    return once('digBtl3D_' + (fr & 3), () => SPX(20, 14, (a) => {
      const shell = a.mat('btS', '#a82c5a', 2, { spec: true, rim: true });
      const head = a.mat('btH', '#3e1a2e', 1);
      const leg = a.mat('btL', '#2c1420', 0);
      const ph = fr & 3;
      const ly0 = ph === 1 ? -1 : ph === 3 ? 1 : 0;
      const ly1 = ph === 1 ? 1 : ph === 3 ? -1 : 0;
      // Legs (facing right)
      a.tube([[4, 9, 1], [3, 12 + ly0, 1]], IT, leg);
      a.tube([[9, 9, 1], [9, 12 + ly1, 1]], IT, leg);
      a.tube([[13, 9, 1], [14, 12 + ly0, 1]], IT, leg);
      // Shell & head
      a.ell(9, 7, 6.2, 4.4, IT, shell);
      a.ell(15, 7, 2.8, 2.6, IT, head);
    }, (d) => {
      // Iridescent highlight & wing split
      d.hline(6, 11, 4, '#ff90b8');
      d.px(8, 5, '#ffd4e6');
      d.hline(5, 13, 7, '#641a38');
      // Glowing eye & antenna
      d.px(16, 6, '#ffe866');
      d.px(17, 4, '#ffbe48'); d.px(18, 3, '#fff0a0');
    }));
  }

  // 3D SPX Oil Lantern Pickup (16x18)
  function spLantern() {
    return once('digLan3D_v1', () => SPX(16, 18, (a) => {
      const metal = a.mat('lnM', '#b8882c', 2, { spec: true });
      const glass = a.mat('lnG', '#ffe878', 1, { spec: true });
      a.rbox(5, 2, 11, 5, 1, IT, metal);
      a.rbox(4, 5, 12, 13, 2, IT, glass);
      a.rbox(3, 13, 13, 16, 1, IT, metal);
    }, (d) => {
      d.hline(6, 9, 2, '#fff098');
      d.px(7, 8, '#ffffff'); d.px(8, 8, '#ffffff'); d.px(7, 9, '#ffffff'); d.px(8, 9, '#fff6a0');
      d.px(7, 10, '#ff9428'); d.px(8, 10, '#ff9428');
      d.hline(5, 11, 14, '#e6b848');
    }));
  }

  // 3D SPX Ornate Golden Treasure Chest (24x22, closed & open)
  function spChest(open) {
    return once('digCh3D_' + (open ? 1 : 0), () => SPX(24, 22, (a) => {
      const wood = a.mat('chW', '#9c5222', 2);
      const gold = a.mat('chG', '#ffd23a', 2, { spec: true });
      // Base
      a.rbox(2, 10, 22, 20, 2, IT, wood);
      if (open) {
        // Raised lid
        a.rbox(2, 2, 22, 10, 2, IT, wood);
        a.rbox(2, 8, 22, 11, 1, IT, gold);
        a.ell(12, 11, 7, 3, IT, a.mat('chC', '#ffe648', 1, { spec: true }));
      } else {
        // Closed arched lid
        a.rbox(2, 4, 22, 11, 3, IT, wood);
        a.rbox(2, 10, 22, 12, 1, IT, gold);
      }
      // Gold corner straps
      a.rbox(5, open ? 2 : 5, 7, 20, 0, IT, gold);
      a.rbox(17, open ? 2 : 5, 19, 20, 0, IT, gold);
      // Clasp
      a.rbox(10, 9, 14, 14, 1, IT, gold);
    }, (d) => {
      d.hline(4, 19, open ? 3 : 5, '#e89e52');
      d.px(11, 11, '#fff8c8'); d.px(12, 11, '#fff8c8');
      d.px(11, 12, '#7a4a0c');
      if (open) {
        d.hline(8, 15, 10, '#ffffff');
        d.px(9, 9, '#fff6a8'); d.px(13, 8, '#ffe052');
      } else {
        d.hline(8, 15, 4, '#ffe888');
      }
    }));
  }

  // 4-frame 3D SPX Pickaxe Swing (20x20, facing right; flip with ctx.scale(-1, 1) for left!)
  function spPickaxe(fr) {
    return once('digPick3D_' + (fr & 3), () => SPX(20, 20, (a) => {
      const wood = a.mat('pkW', '#9c5a2a', 1);
      const steel = a.mat('pkS', '#b8cde0', 2, { spec: true, rim: true });
      const f = fr & 3;
      if (f === 0) {
        // High back-swing anticipation
        a.tube([[9, 13, 1.3], [5, 5, 1.3]], IT, wood);
        a.poly([[2, 7], [6, 3], [11, 4], [7, 7]], IT, steel);
      } else if (f === 1) {
        // Overhead whip forward
        a.tube([[8, 13, 1.3], [12, 4, 1.3]], IT, wood);
        a.poly([[8, 3], [15, 3], [17, 7], [11, 5]], IT, steel);
      } else if (f === 2) {
        // Impact strike forward-down
        a.tube([[6, 11, 1.3], [15, 11, 1.3]], IT, wood);
        a.poly([[14, 6], [17, 11], [15, 16], [13, 11]], IT, steel);
      } else {
        // Follow-through settle
        a.tube([[6, 10, 1.3], [14, 15, 1.3]], IT, wood);
        a.poly([[12, 16], [16, 14], [17, 11], [13, 13]], IT, steel);
      }
    }, (d) => {
      const f = fr & 3;
      if (f === 0) { d.px(6, 4, '#ffffff'); d.px(5, 4, '#e0f4ff'); }
      else if (f === 1) { d.hline(10, 14, 3, '#ffffff'); d.px(16, 6, '#e0f4ff'); }
      else if (f === 2) {
        // Bright metallic motion-smear arc!
        d.px(14, 4, '#ffffff'); d.px(16, 6, '#e6f8ff'); d.px(18, 9, '#ffffff');
        d.px(18, 12, '#d8f4ff'); d.px(16, 15, '#ffffff');
      } else { d.px(15, 13, '#d8f4ff'); }
    }));
  }

  function Dig() {
    let L = 1, biome = 0, rows = 0, targetDepth = 14;
    let grid = []; // grid[r][c] = { t, hp, gc, v, bState, bTimer, vy, yOff, flash }
    let beetles = [];
    let pCol = 3, pRow = 0, pDir = 1, pX = 3 * T, pY = 0;
    let slideStartX = 0, slideStartY = 0, slideT = 0, slideDur = SLIDE_DUR;
    let swingT = 0, swingDir = 'D', bufDir = null;
    let torch = 1, maxDepth = 0, inv = 0;
    let camY = 0, targetCamY = 0;
    let pSq = mkSpring();
    let ptrDown = false, ptrX = 0, ptrY = 0, ptrDragged = false;
    let levelCleared = false, clearT = 0, flashT = 0, timeT = 0;
    let tipDismissed = false;
    let embers = [];

    const tall = () => !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chNow = () => (typeof cv !== 'undefined' && cv && cv.height) ? cv.height : RH;
    const topSafe = () => (tall() ? 62 : 0);
    const botSafe = () => (tall() ? chNow() - 18 : chNow());
    const viewTop = () => topSafe() + 18;
    const viewH = () => Math.max(100, botSafe() - viewTop());

    function cellScreenX(c) { return OX + c * T; }
    function cellScreenY(r) { return viewTop() + Math.round(r * T - camY); }

    function emptyCell() { return { t: 0, hp: 0, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 }; }

    function isSolid(r, c) {
      if (c < 0 || c >= COLS || r < 0 || r >= rows) return true;
      return grid[r][c].t !== 0;
    }

    // Solid-dirt neighbor mask for organic 4-bit autotiling (1=N, 2=E, 4=S, 8=W)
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

    function buildLevel(lv) {
      L = lv;
      biome = Math.floor((lv - 1) / 2) % 4;
      targetDepth = Math.min(24, 12 + lv * 2);
      rows = targetDepth + 2;
      grid = [];
      beetles = [];
      embers = [];
      pCol = 3;
      pRow = 0;
      pDir = 1;
      pX = pCol * T;
      pY = pRow * T;
      slideStartX = pX;
      slideStartY = pY;
      slideT = 0;
      swingT = 0;
      bufDir = null;
      torch = 1;
      maxDepth = 0;
      inv = 0;
      camY = 0;
      targetCamY = 0;
      levelCleared = false;
      clearT = 0;
      flashT = 0;
      pSq = mkSpring();

      if (biome === 3) {
        for (let i = 0; i < 14; i++) {
          embers.push({ x: rnd(OX, RW - OX), y: rnd(0, 260), vy: rnd(14, 28), ph: rnd(0, 6.28) });
        }
      }

      // Fill with soft autotiled dirt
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

      // Guaranteed winding path so obsidian never blocks completion
      const safe = {};
      let sc = 3;
      for (let r = 0; r <= targetDepth; r++) {
        safe[r + ',' + sc] = true;
        if (r > 0 && r < targetDepth) {
          const step = Math.floor(rnd(-1, 2));
          const nc = clamp(sc + step, 1, COLS - 2);
          safe[r + ',' + nc] = true;
          sc = nc;
        }
      }
      const dirTo3 = sc < 3 ? 1 : -1;
      for (let c = sc; c !== 3; c += dirTo3) safe[targetDepth + ',' + c] = true;
      safe[targetDepth + ',3'] = true;

      // Starting cavern pocket
      for (let c = 2; c <= 4; c++) {
        grid[0][c] = emptyCell();
        safe['0,' + c] = true;
        safe['1,' + c] = true;
      }

      // Chest pocket at center column 3
      grid[targetDepth][2] = emptyCell();
      grid[targetDepth][3] = { t: 6, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
      grid[targetDepth][4] = emptyCell();
      safe[targetDepth + ',2'] = true;
      safe[targetDepth + ',4'] = true;

      // Hard cracked rock scatter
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

      // Obsidian pillars (never on safe path)
      const obsCount = Math.min(12, 4 + Math.floor(lv * 1.1));
      for (let i = 0; i < obsCount; i++) {
        const r = Math.floor(rnd(2, targetDepth));
        const c = Math.floor(rnd(0, COLS));
        if (safe[r + ',' + c] || grid[r][c].t === 6) continue;
        grid[r][c].t = 3;
        grid[r][c].hp = 99;
      }

      // Beetle corridors (horizontal 3-4 cell tunnels)
      for (let r = 4; r < targetDepth - 1; r += Math.floor(rnd(4, 6))) {
        const len = Math.floor(rnd(3, 5));
        const c0 = Math.floor(rnd(0, COLS - len + 1));
        for (let c = c0; c < c0 + len; c++) {
          if (grid[r][c].t !== 3) grid[r][c] = emptyCell();
        }
        const bc = c0 + Math.floor(len / 2);
        beetles.push({
          row: r,
          x: bc * T + T / 2,
          dir: rnd(0, 1) < 0.5 ? -1 : 1,
          alive: true,
        });
      }

      // Glowing oil-lantern pickups (restore headlamp fuel)
      const lanCount = Math.min(4, 2 + Math.floor(targetDepth / 9));
      for (let i = 0; i < lanCount; i++) {
        const lr = clamp(Math.floor((i + 1) * targetDepth / (lanCount + 1)), 2, targetDepth - 2);
        const lc = Math.floor(rnd(1, COLS - 1));
        if (grid[lr][lc].t !== 3 && grid[lr][lc].t !== 6) {
          grid[lr][lc] = { t: 8, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        }
      }

      // Granite boulders (resting on solid tile, clear of start pocket)
      const bCount = Math.min(10, 4 + Math.floor(lv * 0.8));
      let placedB = 0;
      for (let tries = 0; tries < 90 && placedB < bCount; tries++) {
        const r = Math.floor(rnd(2, targetDepth - 1));
        const c = Math.floor(rnd(0, COLS));
        if (r === 2 && c >= 2 && c <= 4) continue;
        if (grid[r][c].t === 0 || grid[r][c].t === 3 || grid[r][c].t === 6 || grid[r][c].t === 5 || grid[r][c].t === 8) continue;
        if (r + 1 < rows && grid[r + 1][c].t === 0) continue;
        grid[r][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        placedB++;
      }

      // Gem clusters (2-4 orthogonally connected gems of same color, 4 varieties incl. gold banana nugget)
      const clusters = Math.min(10, 5 + Math.floor(lv * 0.5));
      for (let k = 0; k < clusters; k++) {
        const gc = k % 4;
        const size = Math.floor(rnd(2, 4));
        let gr = Math.floor(rnd(1, targetDepth));
        let gcol = Math.floor(rnd(0, COLS));
        for (let s = 0; s < size; s++) {
          if (gr >= 1 && gr < targetDepth && gcol >= 0 && gcol < COLS) {
            const cell = grid[gr][gcol];
            if (cell.t === 1 || cell.t === 2) {
              grid[gr][gcol] = { t: 4, hp: 1, gc, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
            }
          }
          const d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
          gr = clamp(gr + d[0], 1, targetDepth - 1);
          gcol = clamp(gcol + d[1], 0, COLS - 1);
        }
      }

      api.prog(0);
    }

    function hurtPlayer(fromBoulder) {
      if (inv > 0 || levelCleared || api.over_) return;
      inv = INV_DUR;
      gSquish(pSq, 1.28, 0.72, -pDir * 0.14);
      api.stars(cellScreenX(pCol) + 12, cellScreenY(pRow) + 12, '#ff5c6c', 6);
      if (pRow > 0 && grid[pRow - 1][pCol].t !== 3 && grid[pRow - 1][pCol].t !== 6) {
        grid[pRow - 1][pCol] = emptyCell();
      }
      if (fromBoulder) {
        api.dust(cellScreenX(pCol) + 12, cellScreenY(pRow) + 6, '#c8b8b8', 8);
      }
      api.hurt();
    }

    function startSlide() {
      slideStartX = pX;
      slideStartY = pY;
      slideT = slideDur;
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
      const gCol = GEMS[targetColor % 4];
      for (let i = 0; i < hits.length; i++) {
        const hr = hits[i][0], hc = hits[i][1];
        grid[hr][hc] = emptyCell();
        const wx = cellScreenX(hc) + 12, wy = cellScreenY(hr) + 12;
        api.stars(wx, wy, gCol.hi, 5);
        for (let k = 0; k < 2; k++) {
          fx.spawn('crumb', wx, wy, { c: gCol.base, sz: 2, vx: rnd(-46, 46), vy: rnd(-56, -12), g: 190, life: 0.42 });
        }
      }
      const count = hits.length;
      const cx = cellScreenX(sc) + 12, cy = cellScreenY(sr) + 12;
      torch = Math.min(1, torch + 0.14 + count * 0.08);
      api.ring(cx, cy, 4, 18 + count * 4, gCol.hi, 0.34, 1);
      api.popnum(cx, cy - 8, count > 1 ? '+' + count + '!' : '+1', gCol.sp, 0.65);
      api.hitStop(count >= 3 ? 0.042 : 0.025);
      api.shake(count >= 3 ? 3.2 : 2.0);
      snd(count >= 2 ? 'combo' : 'star');
      api.bonus(1, cx, cy - 12);
    }

    function executeDir(dir) {
      if (levelCleared || api.over_) return;
      if (dir === 'L') pDir = -1;
      else if (dir === 'R') pDir = 1;
      const dr = dir === 'D' ? 1 : 0;
      const dc = dir === 'L' ? -1 : dir === 'R' ? 1 : 0;
      const nr = pRow + dr, nc = pCol + dc;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= rows) {
        snd('clank');
        gSquish(pSq, 1.12, 0.9, dir === 'L' ? -0.1 : 0.1);
        return;
      }
      const cell = grid[nr][nc];
      const wx = cellScreenX(nc) + 12, wy = cellScreenY(nr) + 12;

      if (cell.t === 0) {
        pRow = nr; pCol = nc;
        startSlide();
        gSquish(pSq, dir === 'D' ? 0.86 : 1.14, dir === 'D' ? 1.16 : 0.88, dir === 'D' ? 0 : pDir * 0.12);
        api.dust(cellScreenX(pCol) + 12, cellScreenY(pRow) + 20, BIOMES[biome].dirtHi, 2);
        if (pRow > maxDepth) {
          maxDepth = pRow;
          api.prog(clamp(maxDepth / targetDepth, 0, 1));
          if (maxDepth > 0 && maxDepth % 5 === 0) {
            torch = Math.min(1, torch + 0.16);
            api.popnum(cellScreenX(pCol) + 12, cellScreenY(pRow) - 6, '+СВЕТ!', '#ffe078', 0.55);
          }
        }
        return;
      }

      if (cell.t === 8) {
        // Oil lantern pickup!
        pRow = nr; pCol = nc;
        grid[nr][nc] = emptyCell();
        startSlide();
        torch = Math.min(1, torch + 0.48);
        api.ring(wx, wy, 4, 24, '#ffe070', 0.4, 1);
        api.stars(wx, wy, '#fff4a8', 7);
        api.popnum(wx, wy - 8, '+СВЕТ!', '#fff08a', 0.65);
        gSquish(pSq, 0.9, 1.15, 0);
        snd('star');
        if (pRow > maxDepth) {
          maxDepth = pRow;
          api.prog(clamp(maxDepth / targetDepth, 0, 1));
        }
        return;
      }

      if (cell.t === 6) {
        // Treasure chest! Level clear + lid-open coin fountain!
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
        api.shake(3.2);
        api.prog(1);
        api.levelUp();
        return;
      }

      // Pickaxe swing on solid tiles
      swingT = SWING_DUR;
      swingDir = dir;
      gSquish(pSq, dir === 'D' ? 1.18 : 1.14, dir === 'D' ? 0.84 : 0.88, dir === 'D' ? 0 : pDir * 0.14);

      if (cell.t === 3 || cell.t === 5) {
        cell.flash = 0.08;
        snd('clank');
        api.shake(1.2);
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
        api.hitStop(0.025);
        api.shake(1.1);
        snd(isSlime ? 'cheeps_splat' : 'pop');
        if (dir === 'D') {
          pRow = nr; pCol = nc;
          startSlide();
          if (pRow > maxDepth) {
            maxDepth = pRow;
            api.prog(clamp(maxDepth / targetDepth, 0, 1));
            if (maxDepth > 0 && maxDepth % 5 === 0) {
              torch = Math.min(1, torch + 0.16);
              api.popnum(wx, wy - 14, '+СВЕТ!', '#ffe078', 0.55);
            }
          }
        }
        return;
      }

      if (cell.t === 2) {
        cell.hp--;
        cell.flash = 0.09;
        if (cell.hp <= 0) {
          grid[nr][nc] = emptyCell();
          api.dust(wx, wy, BIOMES[biome].rockHi, 6);
          for (let i = 0; i < 6; i++) {
            fx.spawn('crumb', wx, wy, {
              c: i % 2 ? BIOMES[biome].rock : BIOMES[biome].vein,
              sz: 2, vx: rnd(-46, 46), vy: rnd(-58, -6), g: 215, life: 0.42,
            });
          }
          api.hitStop(0.028);
          api.shake(2.0);
          snd('crate');
        } else {
          api.stars(wx, wy, '#fff4dc', 4);
          api.hitStop(0.02);
          api.shake(1.2);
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

    const g = {
      snapY: 120,
      cheepsAnchor() {
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -3; dc <= 3; dc++) {
            const r = pRow + dr, c = pCol + dc;
            if (r >= 0 && r < rows && c >= 0 && c < COLS && grid[r][c].t === 5) {
              return { x: cellScreenX(c) + 12, y: cellScreenY(r) + 12 };
            }
          }
        }
        const tr = clamp(pRow + 3, 0, rows - 1);
        return { x: cellScreenX(pCol) + 12, y: cellScreenY(tr) + 12 };
      },
      cheepsApply() {
        hideTip();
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
          const ax = cellScreenX(best.c) + 12, ay = cellScreenY(best.r) + 12;
          api.stars(ax, ay, '#d8ff72', 4);
          snd('click');
          return { pawTarget: { x: ax, y: ay } };
        }
        const tr = clamp(pRow + 3, 1, targetDepth - 1);
        if (grid[tr][pCol].t !== 3 && grid[tr][pCol].t !== 6) {
          grid[tr][pCol] = { t: 7, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        }
        const sx = cellScreenX(pCol) + 12, sy = cellScreenY(tr) + 12;
        api.stars(sx, sy, '#a8f04a', 5);
        snd('cheeps_splat');
        return { pawTarget: { x: sx, y: sy } };
      },

      init(lv) {
        tipDismissed = false;
        buildLevel(lv);
        if (lv === 1 && !M.quiet) {
          tip('Тапай или смахивай ← → ↓ — копай к кладу!');
        }
      },
      onLevel(lv) { buildLevel(lv); },

      demo() {
        buildLevel(1);
        tipDismissed = true;
        const mid = Math.floor(targetDepth * 0.42);
        for (let r = 0; r <= mid; r++) grid[r][3] = emptyCell();
        grid[mid][2] = emptyCell();
        grid[mid][4] = emptyCell();
        grid[mid][5] = emptyCell();
        pRow = mid; pCol = 3; pDir = 1;
        pX = pCol * T; pY = pRow * T;
        maxDepth = mid;
        // Gem clusters visible on both sides
        grid[mid - 1][1] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[mid][1] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[mid + 1][4] = { t: 4, hp: 1, gc: 1, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[mid + 1][5] = { t: 4, hp: 1, gc: 3, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        grid[mid + 2][2] = { t: 4, hp: 1, gc: 2, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Oil lantern nearby
        grid[mid][5] = { t: 8, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0, flash: 0 };
        // Trembling boulder above right corridor
        grid[mid - 2][4] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'tremble', bTimer: 0.3, vy: 0, yOff: 0, flash: 0 };
        grid[mid - 1][4] = emptyCell();
        // Patrolling beetle below
        beetles = [{ row: mid + 2, x: 4 * T + 12, dir: -1, alive: true }];
        for (let c = 3; c <= 5; c++) grid[mid + 2][c] = emptyCell();
        torch = 0.88;
        camY = Math.max(0, pY - viewH() * 0.38);
        targetCamY = camY;
      },

      update(dt) {
        dt = Math.min(dt, 0.05);
        timeT += dt;
        gSpring(pSq, 1, 1, 0, dt);
        if (flashT > 0) flashT = Math.max(0, flashT - dt);
        if (inv > 0) inv = Math.max(0, inv - dt);
        if (swingT > 0) swingT = Math.max(0, swingT - dt);
        if (levelCleared) clearT += dt;

        // Smooth eased hop/dig slide
        if (slideT > 0) {
          slideT = Math.max(0, slideT - dt);
          const u = 1 - slideT / slideDur;
          const ease = 1 - (1 - u) * (1 - u);
          pX = slideStartX + (pCol * T - slideStartX) * ease;
          pY = slideStartY + (pRow * T - slideStartY) * ease;
        } else {
          pX = pCol * T;
          pY = pRow * T;
        }

        // Buffered 1-step input execution
        if (swingT <= 0 && slideT <= 0 && bufDir) {
          const next = bufDir;
          bufDir = null;
          executeDir(next);
        }

        // Hide first-level tip after ~3.2s automatically
        if (!tipDismissed && timeT > 3.2 && L === 1) hideTip();

        // Smooth camera follow
        const vh = viewH();
        const maxCam = Math.max(0, rows * T - vh);
        targetCamY = clamp(pY - vh * 0.36, 0, maxCam);
        camY += (targetCamY - camY) * (1 - Math.exp(-9 * dt));

        // Magma ambient rising embers
        if (biome === 3) {
          for (let i = 0; i < embers.length; i++) {
            const em = embers[i];
            em.y -= em.vy * dt;
            em.x += Math.sin(timeT * 2 + em.ph) * 8 * dt;
            if (em.y < -10) { em.y = vh + 10; em.x = rnd(OX, RW - OX); }
          }
        }

        // Decay hit flashes on tiles
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c].flash > 0) grid[r][c].flash = Math.max(0, grid[r][c].flash - dt);
          }
        }

        // Torch drain
        if (!levelCleared && !api.over_) {
          const e = easeOf('dig');
          const drain = (0.036 + Math.min(0.024, L * 0.0022)) * (1 - e * 0.45);
          torch = Math.max(0, torch - drain * dt);
          if (torch <= 0) {
            flashT = 0.35;
            torch = 0.85;
            api.popnum(cellScreenX(pCol) + 12, cellScreenY(pRow) - 6, 'ПОГАС!', '#ff9662', 0.65);
            hurtPlayer(false);
          }
        }

        // Update boulders bottom-up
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
              if (rnd(0, 1) < dt * 9) {
                fx.spawn('crumb', cellScreenX(c) + rnd(4, 20), cellScreenY(r) + T, {
                  c: BIOMES[biome].dirtHi, sz: 1, vx: rnd(-12, 12), vy: rnd(12, 32), g: 95, life: 0.32,
                });
              }
              if (cell.bTimer <= 0) {
                cell.bState = 'fall';
                cell.vy = 32;
                cell.yOff = 0;
                snd('whoosh');
              }
            } else if (cell.bState === 'fall') {
              cell.vy = Math.min(230, cell.vy + 420 * dt);
              cell.yOff += cell.vy * dt;

              const curY = r * T + cell.yOff;
              for (let i = 0; i < beetles.length; i++) {
                const bt = beetles[i];
                if (!bt.alive) continue;
                const bx = bt.x, by = bt.row * T + 12;
                if (Math.abs(bx - (c * T + 12)) < 14 && Math.abs(by - (curY + 12)) < 14) {
                  bt.alive = false;
                  const sx = OX + bx, sy = viewTop() + by - camY;
                  api.stars(sx, sy, '#ffe066', 8);
                  api.popnum(sx, sy - 8, '+1!', '#ffe866', 0.65);
                  api.hitStop(0.036);
                  api.shake(2.8);
                  snd('crash');
                  api.bonus(1, sx, sy - 12);
                }
              }

              if (inv <= 0 && c === pCol && Math.abs((pY + 12) - (curY + 12)) < 14) {
                grid[r][c] = emptyCell();
                hurtPlayer(true);
                continue;
              }

              if (cell.yOff >= T) {
                if (r + 1 < rows && grid[r + 1][c].t === 0) {
                  const carry = cell.yOff - T;
                  const vyKeep = cell.vy;
                  grid[r + 1][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'fall', bTimer: 0, vy: vyKeep, yOff: carry, flash: 0 };
                  grid[r][c] = emptyCell();
                } else {
                  cell.bState = 'rest';
                  cell.vy = 0;
                  cell.yOff = 0;
                  cell.flash = 0.08;
                  api.dust(cellScreenX(c) + 12, cellScreenY(r) + T, '#c8b8b8', 6);
                  api.shake(2.2);
                  snd('thunk');
                }
              }
            }
          }
        }

        // Update patrolling beetles
        const e = easeOf('dig');
        const bSpd = (22 + Math.min(28, L * 2.5)) * (1 - e * 0.45);
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const nx = bt.x + bt.dir * bSpd * dt;
          const checkCol = Math.floor((nx + bt.dir * 8) / T);
          if (checkCol < 0 || checkCol >= COLS || isSolid(bt.row, checkCol)) {
            bt.dir = -bt.dir;
          } else {
            bt.x = nx;
          }
          if (inv <= 0 && Math.abs(bt.x - (pX + 12)) < 12 && Math.abs(bt.row * T - pY) < 12) {
            hurtPlayer(false);
          }
        }
      },

      render(ctx, P) {
        const ch = chNow();
        const b = BIOMES[biome];
        const vTop = viewTop();
        const vBot = botSafe();
        const vh = vBot - vTop;

        // Deep subterranean base fill
        P.r(0, 0, RW, ch, b.wallDk);

        // Clip playfield cleanly between HUD beam and bottom ledge
        ctx.save();
        ctx.beginPath();
        ctx.rect(OX, vTop, COLS * T, vh);
        ctx.clip();

        // Parallax background cavern strata strip behind excavated tunnels
        const backStrip = makeBackStrip(biome);
        const stripH = backStrip.height;
        const pScroll = Math.round(camY * 0.45) % stripH;
        for (let by = vTop - pScroll; by < vBot; by += stripH) {
          ctx.drawImage(backStrip, OX, by);
        }

        // Magma rising embers (behind foreground tiles)
        if (biome === 3) {
          for (let i = 0; i < embers.length; i++) {
            const em = embers[i];
            const ey = vTop + Math.round(em.y);
            if (ey < vTop || ey > vBot) continue;
            P.r(Math.round(em.x), ey, 2, 2, i % 2 ? '#ff8234' : '#ffe066');
          }
        }

        const rStart = Math.max(0, Math.floor(camY / T) - 1);
        const rEnd = Math.min(rows - 1, Math.ceil((camY + vh) / T) + 1);

        // Pre-baked entity & tile sprites
        const obsImg = makeObsidianTile(biome);
        const slimeImg = makeSlimeTile();
        const boulderImg = spBoulder();
        const lanternImg = spLantern();

        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + T < vTop - 4 || sy > vBot + 4) continue;
          for (let c = 0; c < COLS; c++) {
            const sx = cellScreenX(c);
            const cell = grid[r][c];
            if (cell.t === 0) continue;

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
              const gCol = GEMS[cell.gc % 4];
              const gImg = spGem(cell.gc);
              const bob = Math.round(Math.sin(timeT * 3.5 + r + c * 1.4) * 1.2);
              mgDiffuse(ctx, sx + 12, sy + 12, 16, 16, gCol.glow, 0.24 + 0.08 * Math.sin(timeT * 4 + c));
              ctx.drawImage(gImg, sx + 3, sy + 3 + bob);
              // Animated diagonal shine sweep pixel
              const sw = Math.floor(timeT * 5 + r * 2 + c) % 10;
              if (sw < 5) {
                P.p(sx + 7 + sw * 2, sy + 6 + bob + sw, gCol.sp);
              }
            } else if (cell.t === 8) {
              const bob = Math.round(Math.sin(timeT * 4 + r) * 1);
              mgDiffuse(ctx, sx + 12, sy + 12, 22, 22, '#ffbe48', 0.34 + 0.1 * Math.sin(timeT * 7));
              ctx.drawImage(lanternImg, sx + 4, sy + 3 + bob);
            } else if (cell.t === 5) {
              const jx = cell.bState === 'tremble' ? (Math.sin(timeT * 62) > 0 ? 1 : -1) : 0;
              const jy = cell.bState === 'fall' ? Math.round(cell.yOff) : 0;
              // Crisp grounded drop shadow
              if (cell.bState === 'rest' || cell.bState === 'tremble') {
                ctx.globalAlpha = 0.32;
                P.r(sx + 4, sy + T - 3, T - 8, 3, '#0a060e');
                ctx.globalAlpha = 1;
              }
              ctx.drawImage(cell.flash > 0 ? spFlash(boulderImg) : boulderImg, sx + 1 + jx, sy + 1 + jy);
              if (cell.bState === 'tremble') {
                const blink = Math.floor(timeT * 14) & 1;
                pxText(P, '!', sx + 12, sy - 6, blink ? '#ffe866' : '#ff4e42', 'center', { out: '#180c14' });
              }
            } else if (cell.t === 6) {
              // Ornate golden treasure chest with pulsing radial beacon rays
              const pulse = 0.34 + 0.14 * Math.sin(timeT * 5);
              mgDiffuse(ctx, sx + 12, sy + 12, 34, 34, '#ffd23a', pulse);
              // Subtle pixel golden beacon rays
              const rOff = Math.floor(timeT * 6) & 1;
              ctx.globalAlpha = 0.25;
              P.vl(sx + 11, sy - 10 + rOff, 10, '#fff29a');
              P.vl(sx + 12, sy - 12 + rOff, 12, '#ffe066');
              P.hl(sx - 6 + rOff, sy + 11, 8, '#fff29a');
              P.hl(sx + T - 2 - rOff, sy + 11, 8, '#fff29a');
              ctx.globalAlpha = 1;
              const open = levelCleared && clearT > 0.05;
              const chImg = spChest(open);
              ctx.drawImage(chImg, sx, sy + 1);
            }
          }
        }

        // Animated cave beetles (4-frame scuttle + shadow)
        const bFr = Math.floor(timeT * 10) & 3;
        const bImg = spBeetle(bFr);
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const by = cellScreenY(bt.row) + 12;
          if (by < vTop - 14 || by > vBot + 14) continue;
          const bx = Math.round(OX + bt.x);
          ctx.globalAlpha = 0.3;
          P.r(bx - 7, by + 6, 14, 2, '#0a060e');
          ctx.globalAlpha = 1;
          if (bt.dir < 0) {
            ctx.save();
            ctx.translate(bx, by - 7);
            ctx.scale(-1, 1);
            ctx.drawImage(bImg, -10, 0);
            ctx.restore();
          } else {
            ctx.drawImage(bImg, bx - 10, by - 7);
          }
        }

        // Player (compact miner Abibyan at 0.36 fixed scale + 3D hard hat + 4-frame pickaxe!)
        const pxS = Math.round(OX + pX + 12);
        const pyS = Math.round(viewTop() + pY - camY + 21);
        const moving = slideT > 0;
        if (!(inv > 0 && (Math.floor(timeT * 16) & 1))) {
          // Grounded drop shadow
          ctx.globalAlpha = 0.36;
          P.r(pxS - 7, pyS - 1, 14, 3, '#0a060e');
          ctx.globalAlpha = 1;

          const p = mp(0.36, {
            pose: swingT > 0 ? 'up' : 'idle',
            legs: moving ? 'run' : 'stand',
            dir: pDir,
          }, true);
          p.eyes = {
            mode: api.over_ ? 'dizzy' : inv > 0 ? 'wide' : 'open',
            look: [pDir, swingDir === 'D' && swingT > 0 ? 1 : 0],
          };
          if (levelCleared) {
            p.pose = 'up';
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
          }
          drawM(ctx, p, pxS, pyS, pSq);

          // 3D Yellow Miner's Hard Hat with glowing headlamp
          const hatImg = spHardHat();
          const hatY = pyS - 21 + (moving ? (Math.floor(timeT * 18) & 1) : 0);
          ctx.drawImage(hatImg, pxS - 8, hatY);

          // 4-frame 3D SPX Pickaxe swing (only drawn right/flipped left, zero rotation!)
          const pFr = swingT > 0 ? clamp(Math.floor((1 - swingT / SWING_DUR) * 4), 0, 3) : 0;
          if (swingT > 0 || !levelCleared) {
            const pkImg = spPickaxe(pFr);
            if (pDir < 0) {
              ctx.save();
              ctx.translate(pxS - 2, pyS - 14);
              ctx.scale(-1, 1);
              ctx.drawImage(pkImg, -8, -4);
              ctx.restore();
            } else {
              ctx.drawImage(pkImg, pxS - 6, pyS - 18);
            }
          }
        }

        // Smooth pre-baked radial headlamp vignette (NO 6x6 Bayer loop!)
        const vig = makeVignette();
        const flick = Math.sin(timeT * 11) * 4 + Math.sin(timeT * 23) * 2;
        const vr = Math.round(68 + torch * 110 + flick);
        const vx = pxS - vr, vy = (pyS - 12) - vr;
        const vw = vr * 2;
        ctx.drawImage(vig, vx, vy, vw, vw);
        // Solid outer darkness fill around the vignette square
        ctx.globalAlpha = 0.88;
        if (vy > vTop) P.r(OX, vTop, COLS * T, vy - vTop, '#08050e');
        if (vy + vw < vBot) P.r(OX, vy + vw, COLS * T, vBot - (vy + vw), '#08050e');
        if (vx > OX) P.r(OX, Math.max(vTop, vy), vx - OX, Math.min(vBot, vy + vw) - Math.max(vTop, vy), '#08050e');
        if (vx + vw < OX + COLS * T) P.r(vx + vw, Math.max(vTop, vy), OX + COLS * T - (vx + vw), Math.min(vBot, vy + vw) - Math.max(vTop, vy), '#08050e');
        ctx.globalAlpha = 1;

        // Warm directional headlamp cone pointing in digging direction
        const coneX = swingDir === 'D' && swingT > 0 ? pxS : pxS + pDir * 22;
        const coneY = swingDir === 'D' && swingT > 0 ? pyS + 8 : pyS - 12;
        mgDiffuse(ctx, coneX, coneY, Math.round(34 + torch * 18), Math.round(28 + torch * 14), b.glowTint, 0.16 + torch * 0.14);

        if (flashT > 0) {
          ctx.globalAlpha = Math.min(0.4, flashT);
          P.r(OX, vTop, COLS * T, vh, '#ff4838');
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // Carved cavern rock side walls (OX = 6 each side)
        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + T < vTop || sy > vBot) continue;
          const wImg = makeSideWall(biome, r & 1);
          ctx.drawImage(wImg, 0, sy);
          ctx.save();
          ctx.translate(RW, sy);
          ctx.scale(-1, 1);
          ctx.drawImage(wImg, 0, 0);
          ctx.restore();
        }

        // Sleek carved wood/stone mine-beam HUD strip (y = 62 on tall screens!)
        const hY = topSafe();
        P.r(0, hY, RW, 18, '#2b1b14');
        P.hl(0, hY, RW, '#6e4934');
        P.hl(0, hY + 1, RW, '#4a2f22');
        P.hl(0, hY + 16, RW, '#1a0f0c');
        P.hl(0, hY + 17, RW, b.wallHi);
        // Brass corner rivets on beam
        P.p(2, hY + 3, '#ffd25a'); P.p(2, hY + 13, '#d89a2a');
        P.p(RW - 3, hY + 3, '#ffd25a'); P.p(RW - 3, hY + 13, '#d89a2a');

        // Animated pixel oil-lantern flame gauge (left)
        const flickF = Math.floor(timeT * 10) & 1;
        P.r(7, hY + 4, 6, 10, '#160d0c');
        P.r(8, hY + 5, 4, 8, '#3a221c');
        P.r(8, hY + 6 + (flickF ? 0 : 1), 4, 4, torch > 0.35 ? '#ff9428' : '#ff4838');
        P.r(9, hY + 5 + flickF, 2, 3, '#fff078');
        P.p(9, hY + 4 + flickF, '#ffffff');
        P.hl(7, hY + 13, 6, '#b8882c');

        // Torch oil bar
        const barX = 16, barY = hY + 5, barW = 68, barH = 8;
        P.r(barX - 1, barY - 1, barW + 2, barH + 2, '#120a0a');
        P.r(barX, barY, barW, barH, '#2e1e20');
        const fw = Math.round(barW * clamp(torch, 0, 1));
        if (fw > 0) {
          const fc = torch > 0.38 ? '#ffbe38' : flickF ? '#ff483c' : '#ff8c30';
          P.r(barX, barY, fw, barH, fc);
          P.hl(barX, barY, fw, '#fff09c');
          P.hl(barX, barY + barH - 1, fw, '#b85c18');
        }

        // Depth-progress rail with mini chest icon (right)
        const dX = 94, dW = 68;
        P.r(dX - 1, barY - 1, dW + 2, barH + 2, '#120a0a');
        P.r(dX, barY, dW, barH, '#1e202e');
        const pw = Math.round(dW * clamp(maxDepth / targetDepth, 0, 1));
        if (pw > 0) {
          P.r(dX, barY, pw, barH, '#48d49c');
          P.hl(dX, barY, pw, '#b2ffe0');
          P.hl(dX, barY + barH - 1, pw, '#228460');
        }
        // Miner pip on rail
        const pipX = dX + clamp(pw - 1, 0, dW - 3);
        P.r(pipX, barY + 1, 3, 6, '#ffd23a');
        P.p(pipX + 1, barY + 2, '#ffffff');
        // Mini golden chest icon right of depth rail
        const chX = dX + dW + 4, chY = hY + 5;
        P.r(chX, chY, 8, 8, '#1a0e0c');
        P.r(chX + 1, chY + 1, 6, 6, '#b8682c');
        P.hl(chX + 1, chY + 3, 6, '#ffd23a');
        P.p(chX + 3, chY + 3, '#fff8c8');
        P.p(chX + 4, chY + 3, '#fff8c8');

        // Bottom cave ledge trim (y >= ch - 18 on tall screens)
        if (vBot < ch) {
          P.r(0, vBot, RW, ch - vBot, b.wallDk);
          P.hl(0, vBot, RW, b.wallHi);
          P.hl(0, vBot + 1, RW, b.wall);
        }
      },

      down(x, y) {
        hideTip();
        ptrDown = true;
        ptrX = x;
        ptrY = y;
        ptrDragged = false;
      },

      move(x, y) {
        if (!ptrDown || ptrDragged) return;
        const dx = x - ptrX, dy = y - ptrY;
        if (dx * dx + dy * dy >= 100) { // generous >= 10px swipe vector
          ptrDragged = true;
          if (Math.abs(dx) > Math.abs(dy)) queueInput(dx < 0 ? 'L' : 'R');
          else if (dy > 0) queueInput('D');
        }
      },

      up(x) {
        if (!ptrDown) return;
        const wasDrag = ptrDragged;
        ptrDown = false;
        ptrDragged = false;
        if (wasDrag) return;
        // Generous thirds tap zones: Left third / Center-Down / Right third
        if (x < RW * 0.34) queueInput('L');
        else if (x > RW * 0.66) queueInput('R');
        else queueInput('D');
      },

      key(k, d) {
        if (!d) return;
        if (k === 'ArrowLeft' || k === 'KeyA') queueInput('L');
        else if (k === 'ArrowRight' || k === 'KeyD') queueInput('R');
        else if (k === 'ArrowDown' || k === 'KeyS') queueInput('D');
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
        beetles: beetles.filter((x) => x.alive).length,
        inv,
      }),
    };

    return g;
  }

  return Dig;
});
