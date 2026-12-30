'use strict';
MINI.register('chef', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, pxText, mgSkyBand, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // «Блинный шеф» — Cozy 16-bit SNES/GBA arcade kitchen pancake juggling.
  // Abibyan stands behind the front range counter with a cast-iron skillet
  // over 3 fixed gas burners. Flip dual-sided pancakes through floating
  // toppings until both sides are caramelized golden, then launch them in
  // a parabolic serve arc onto the right-hand ceramic cake stand!
  // L3+ introduces 2-pancake juggling with staggered drops.
  // =====================================================================
  const STOVE_L = 10;
  const STOVE_R = 136;
  const STOVE_W = STOVE_R - STOVE_L;
  const BURNERS = [34, 73, 112];
  const PLATE_X = 159;
  const SKILLET_HW = 19;
  const CAKE_HW = 12;
  const GRAVITY = 420;
  const FLIP_VY = -242;
  const FLIP_CD = 0.20;
  const FLIP_BUF = 0.15;

  const MOODS = [
    { // 0: Sunlit Morning
      name: 'morning',
      sky: ['#4ea4eb', '#78c2f6', '#aedefe', '#e6f4ff', '#fff0ca'],
      wall: '#f6ebd6',
      wallShade: '#e8d6b8',
      tileA: '#fcf5e6',
      tileB: '#f0e2c8',
      grout: '#d6c29e',
      trim: '#d27c54',
      trimHi: '#eda078',
      counter: '#c88852',
      counterHi: '#e4b078',
      counterDk: '#8a542e',
      stoveTop: '#4a4e5a',
      stoveTopHi: '#747a8c',
      stoveBody: '#ece0c8',
      stoveShade: '#ccbba0',
      stoveDk: '#9a8970',
      floorA: '#d4b082',
      floorB: '#b89062',
      rayCol: '#fff4c8',
      rayA: 0.11,
      glow: 'rgba(255,232,160,0.16)',
      windowFrame: '#8c5634',
      windowHi: '#ba7e52',
      leafA: '#4e9e42',
      leafB: '#74c85a',
      cloudCol: '#ffffff',
      night: false,
    },
    { // 1: Warm Afternoon
      name: 'afternoon',
      sky: ['#cc6e6a', '#e89662', '#f6ba6e', '#fcd894', '#fff2c8'],
      wall: '#f0d8be',
      wallShade: '#dcbe9e',
      tileA: '#f6e2c6',
      tileB: '#e8cfa8',
      grout: '#cca47a',
      trim: '#b8563c',
      trimHi: '#dc7c5e',
      counter: '#b47040',
      counterHi: '#d89660',
      counterDk: '#744222',
      stoveTop: '#424450',
      stoveTopHi: '#686c7c',
      stoveBody: '#e2ccb0',
      stoveShade: '#bfa688',
      stoveDk: '#8c7258',
      floorA: '#c09064',
      floorB: '#a2744a',
      rayCol: '#ffd08a',
      rayA: 0.13,
      glow: 'rgba(255,196,120,0.20)',
      windowFrame: '#6e3c24',
      windowHi: '#9c6040',
      leafA: '#4c7c32',
      leafB: '#7aa446',
      cloudCol: '#ffe8cc',
      night: false,
    },
    { // 2: Cozy Evening
      name: 'evening',
      sky: ['#161a38', '#222854', '#363c70', '#544e82', '#7c6282'],
      wall: '#3c2e38',
      wallShade: '#2c202a',
      tileA: '#4e3c46',
      tileB: '#42323c',
      grout: '#281e24',
      trim: '#b4603c',
      trimHi: '#da865c',
      counter: '#784630',
      counterHi: '#a26444',
      counterDk: '#4a281a',
      stoveTop: '#2c303a',
      stoveTopHi: '#525868',
      stoveBody: '#725e54',
      stoveShade: '#54423a',
      stoveDk: '#382a24',
      floorA: '#543a30',
      floorB: '#402a22',
      rayCol: '#ffb86c',
      rayA: 0.08,
      glow: 'rgba(255,168,84,0.22)',
      windowFrame: '#2a1c18',
      windowHi: '#4c3228',
      leafA: '#223e2c',
      leafB: '#325a3c',
      cloudCol: '#484a70',
      night: true,
    },
  ];

  // White hit-flash cache (matches space.js)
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

  // ---- Cached 3D SPX Sprites ----

  // Pleated puffy white chef toque (3 discrete lean frames: -1, 0, +1)
  function chefHatSpr(lean) {
    return once('chHat_' + lean, () => SPX(22, 16, (a) => {
      const hat = a.mat('chH', '#f8f5ec', 2);
      const band = a.mat('chB', '#eae4d4', 2);
      const sh = lean * 2;
      a.ell(6 + sh, 6, 4.2, 4.2, IT, hat);
      a.ell(11 + sh, 4, 5.2, 4.6, IT, hat);
      a.ell(16 + sh, 6, 4.2, 4.2, IT, hat);
      a.rbox(5, 8, 17, 14, 1, IT, band);
    }, (d) => {
      const sh = lean * 2;
      d.hline(8 + sh, 14 + sh, 1, '#ffffff');
      d.px(5 + sh, 4, '#ffffff');
      d.px(15 + sh, 4, '#fffef8');
      d.hline(7, 15, 9, '#d6ccb4');
      d.px(8, 10, '#c8bca0');
      d.px(11, 10, '#c8bca0');
      d.px(14, 10, '#c8bca0');
      d.hline(6, 16, 13, '#ffffff');
    }));
  }

  // Cast-iron skillet (44x14): pose 0 = flat, pose 1 = kicked up for toss
  function skilletSpr(kick) {
    return once('chPan_' + kick, () => SPX(44, 14, (a) => {
      const iron = a.mat('chI', '#3a3c48', 2);
      const rim = a.mat('chR', '#585c6e', 2);
      const wood = a.mat('chW', '#9c623c', 2);
      const brass = a.mat('chBr', '#d8a642', 2);
      const lift = kick ? -2 : 0;
      // Handle extending right (mirrored via ctx.scale(-1, 1) when facing left)
      a.rbox(31, 4 + lift, 43, 7 + lift, 1, IT, wood);
      a.rbox(29, 4 + lift, 32, 7 + lift, 1, IT, brass);
      // Heavy skillet bowl & beveled rim
      a.poly([[2, 4], [30, 4 + lift], [27, 11], [5, 11]], IT, iron);
      a.rbox(1, 3 + (kick ? 1 : 0), 31, 6 + lift, 1, IT, rim);
    }, (d) => {
      const lift = kick ? -2 : 0;
      d.hline(3, 28, 3 + (kick ? 1 : 0), '#a8b0c8');
      d.hline(4, 26, 4 + (kick ? 1 : 0), '#20222a');
      // Glossy oil sheen in pan center
      d.hline(8, 22, 5, '#4c5060');
      d.hline(12, 18, 5, '#8c94aa');
      // Rivets on brass collar
      d.px(30, 5 + lift, '#fff0a8');
      d.px(31, 6 + lift, '#6e4c14');
      // Wood handle grain & end hole
      d.hline(33, 41, 4 + lift, '#c88c5c');
      d.px(41, 5 + lift, '#2f1e18');
      d.hline(6, 26, 10, '#181820');
    }));
  }

  // Pancake color ramps: 0=raw cream, 1=light tan, 2=caramelized golden, 3=overcooked dark
  const CAKE_RAMPS = [
    { col: '#f2e2b8', hi: '#fff6da', sh: '#ceb884', dot: '#dfcc98' }, // 0: raw
    { col: '#e8c474', hi: '#fae2a0', sh: '#be9444', dot: '#d4a858' }, // 1: tan
    { col: '#d88828', hi: '#f4bc54', sh: '#9a5414', dot: '#b8681c' }, // 2: golden
    { col: '#5c3424', hi: '#824c34', sh: '#2e1812', dot: '#3e2018' }, // 3: dark/burnt
  ];
  function cookIdxOf(d, goldLo, goldHi) {
    if (d < 0.28) return 0;
    if (d < goldLo) return 1;
    if (d <= goldHi) return 2;
    return 3;
  }

  // Plump 3D pancake (28x12) x 4 top cook levels x 4 bot cook levels x 4 flip poses
  // pose 0: flat, 1: 3/4 tilt, 2: vertical mid-flip smear, 3: inverted 3/4 tilt
  function cakeSpr(topIdx, botIdx, pose) {
    return once('chCk_' + topIdx + '_' + botIdx + '_' + pose, () => SPX(28, 12, (a) => {
      const topR = CAKE_RAMPS[topIdx];
      const botR = CAKE_RAMPS[botIdx];
      const mTop = a.mat('ckT' + topIdx, topR.col, 2);
      const mBot = a.mat('ckB' + botIdx, botR.col, 2);
      if (pose === 0) {
        // Thick plump bottom rim + top browned face
        a.ell(14, 7, 12.2, 3.6, IT, mBot);
        a.ell(14, 5, 12.2, 3.2, IT, mTop);
      } else if (pose === 1 || pose === 3) {
        // Angled 3/4 tumble pose (pure pixel art, zero rotate!)
        const leftHigh = pose === 1;
        const pts = leftHigh
          ? [[3, 2], [18, 2], [25, 8], [10, 9]]
          : [[10, 2], [25, 2], [18, 9], [3, 8]];
        const bpts = leftHigh
          ? [[3, 4], [18, 4], [25, 10], [10, 11]]
          : [[10, 4], [25, 4], [18, 11], [3, 10]];
        a.poly(bpts, IT, mBot);
        a.poly(pts, IT, mTop);
      } else {
        // Pose 2: crisp vertical mid-flip smear
        a.ell(14, 6, 4.4, 5.2, IT, mBot);
        a.ell(12, 6, 3.6, 4.8, IT, mTop);
      }
    }, (d) => {
      const topR = CAKE_RAMPS[topIdx];
      const botR = CAKE_RAMPS[botIdx];
      if (pose === 0) {
        d.hline(7, 21, 3, topR.hi);
        d.hline(5, 23, 8, botR.sh);
        if (topIdx === 0) {
          // Raw batter bubbles
          d.px(9, 5, '#ffffff'); d.px(15, 4, '#fff8dc'); d.px(19, 5, '#d4bc88');
        } else if (topIdx === 2) {
          // Caramelized golden sheen
          d.px(8, 4, '#fff0a4'); d.px(11, 5, '#b8681c'); d.px(18, 4, '#ffe484'); d.px(16, 6, '#9a5414');
        } else if (topIdx === 3) {
          // Smoky char speckles + hot rim hint
          d.px(9, 4, '#ff6838'); d.px(14, 5, '#20100c'); d.px(19, 4, '#ff6838');
        } else {
          d.px(10, 5, topR.dot); d.px(17, 5, topR.dot);
        }
      } else if (pose === 2) {
        d.px(11, 3, topR.hi);
        d.px(11, 5, topR.hi);
        d.px(15, 7, botR.sh);
      } else {
        d.px(pose === 1 ? 8 : 16, 3, topR.hi);
        d.px(pose === 1 ? 14 : 12, 5, topR.dot);
        d.px(pose === 1 ? 18 : 8, 9, botR.sh);
      }
    }));
  }

  // Ceramic cake stand / serving plate (34x16)
  function cakeStandSpr() {
    return once('chStand', () => SPX(34, 16, (a) => {
      const cer = a.mat('csC', '#f6f2ea', 2);
      const rim = a.mat('csR', '#e6dfd0', 2);
      // Pedestal foot
      a.poly([[11, 14], [23, 14], [19, 8], [15, 8]], IT, rim);
      a.rbox(9, 13, 25, 15, 1, IT, cer);
      // Platter top
      a.ell(17, 6, 15.6, 3.8, IT, rim);
      a.ell(17, 5, 14.8, 3.0, IT, cer);
    }, (d) => {
      d.hline(6, 28, 3, '#ffffff');
      d.hline(8, 26, 4, '#ffffff');
      d.hline(10, 24, 8, '#c8beb0');
      d.hline(11, 23, 14, '#ffffff');
      d.px(16, 10, '#fffdf8');
    }));
  }

  // Simmering copper soup pot (20x16) for left rear corner
  function soupPotSpr() {
    return once('chPot', () => SPX(20, 16, (a) => {
      const cop = a.mat('cpC', '#c8683a', 2);
      const br = a.mat('cpB', '#dfb054', 2);
      const broth = a.mat('cpS', '#e8a842', 2);
      // Side brass loop handles
      a.rbox(1, 5, 4, 8, 1, IT, br);
      a.rbox(16, 5, 19, 8, 1, IT, br);
      // Rounded copper pot body
      a.rbox(3, 4, 17, 14, 3, IT, cop);
      // Glowing simmering rim
      a.ell(10, 4, 6.2, 2.2, IT, br);
      a.ell(10, 4, 5.0, 1.4, null, broth);
    }, (d) => {
      d.hline(6, 14, 4, '#ffe088');
      d.px(8, 4, '#fff8d4');
      d.px(5, 7, '#f4aa74');
      d.px(5, 8, '#f4aa74');
      d.px(6, 7, '#e68c54');
      d.hline(5, 15, 13, '#723418');
    }));
  }

  // Hanging copper pan (3 sizes: idx 0..2)
  function hangPanSpr(idx) {
    const r = [6, 5, 7][idx % 3];
    const w = r * 2 + 4, h = r * 2 + 12;
    return once('chHP_' + idx, () => SPX(w, h, (a) => {
      const cop = a.mat('hpC' + idx, idx === 1 ? '#d47c44' : '#be6234', 2);
      const br = a.mat('hpB', '#d8a848', 2);
      const cx = Math.floor(w / 2);
      a.rbox(cx - 1, 1, cx + 1, 8, 1, IT, br);
      a.ell(cx, 9 + r, r, r, IT, cop);
    }, (d) => {
      const cx = Math.floor(w / 2);
      d.px(cx, 3, '#fff0b8');
      d.px(cx - 2, 7 + r, '#f4b07c');
      d.px(cx - 1, 6 + r, '#f4b07c');
      d.px(cx, 9 + r, '#883e1c');
    }));
  }

  // 3D SPX floating toppings (12x12)
  function toppingSpr(kind) {
    return once('chTop_' + kind, () => SPX(12, 12, (a) => {
      if (kind === 'butter') {
        a.rbox(2, 4, 10, 9, 1, IT, a.mat('tpBt', '#ffe048', 2));
      } else if (kind === 'berry') {
        a.poly([[6, 10], [2, 5], [4, 3], [8, 3], [10, 5]], IT, a.mat('tpBr', '#e43246', 2));
        a.poly([[3, 3], [6, 1], [9, 3], [6, 4]], IT, a.mat('tpLf', '#56b842', 2));
      } else {
        a.poly([[6, 1], [7.5, 4.2], [11, 4.8], [8.2, 7], [9, 10.5], [6, 8.6], [3, 10.5], [3.8, 7], [1, 4.8], [4.5, 4.2]], IT, a.mat('tpHn', '#ffd028', 2));
      }
    }, (d) => {
      if (kind === 'butter') {
        d.hline(4, 8, 5, '#fffcd0');
        d.px(8, 8, '#e8a818');
      } else if (kind === 'berry') {
        d.px(4, 5, '#ffa4b0');
        d.px(5, 7, '#ffe088');
        d.px(7, 6, '#ffe088');
        d.px(6, 2, '#92e872');
      } else {
        d.px(6, 3, '#fff8c0');
        d.px(6, 5, '#ffffff');
        d.px(4, 5, '#fff098');
      }
    }));
  }

  // ---- Layered Kitchen Background (split into BACK and FRONT so Abibyan stands BEHIND the counter!) ----
  function bgKitchenBack(ch, moodIdx, stoveTop, shelfY, rackY, railY) {
    return once('chefBgB_' + ch + '_' + moodIdx, () => tile(RW, ch, (P) => {
      const M0 = MOODS[moodIdx];
      // Upper wall
      P.r(0, 0, RW, stoveTop, M0.wall);
      // Warm shaded band behind shelf/HUD
      P.r(0, 0, RW, railY - 2, M0.wallShade);
      P.r(0, railY - 2, RW, 2, M0.trim);
      P.hl(0, railY - 2, RW, M0.trimHi);

      // Subtle subway backsplash tiles below shelf
      const tStart = shelfY + 5;
      for (let yy = tStart; yy < stoveTop; yy += 8) {
        const off = (((yy - tStart) / 8) | 0) % 2 === 0 ? 0 : 6;
        for (let xx = -6; xx < RW; xx += 12) {
          const bx = xx + off;
          const h = PX.hash(bx, yy, 13 + moodIdx * 7);
          P.r(bx, yy, 11, 7, h > 0.5 ? M0.tileA : M0.tileB);
          P.hl(bx, yy, 11, M0.grout);
          P.vl(bx, yy, 7, M0.grout);
          if (h > 0.84) P.p(bx + 2, yy + 2, M0.night ? '#6e5662' : '#ffffff');
        }
      }
      // Subtle backsplash trim right above counter
      P.r(0, stoveTop - 3, RW, 3, M0.trim);
      P.hl(0, stoveTop - 3, RW, M0.trimHi);

      // Cozy round wall clock upper-right
      const cx = 158, cy = rackY + 26;
      P.circ(cx, cy, 9, '#2f1e18');
      P.circ(cx, cy, 8, '#c8924c');
      P.circ(cx, cy, 6, '#f8f2e2');
      P.p(cx, cy - 4, '#3b2433'); P.p(cx + 4, cy, '#3b2433'); P.p(cx, cy + 4, '#3b2433'); P.p(cx - 4, cy, '#3b2433');
      P.vl(cx, cy - 3, 4, '#3b2433');
      P.hl(cx, cy, 3, '#c84838');
      P.p(cx - 2, cy - 2, '#ffffff');

      // Small hanging herb bundle next to clock
      P.vl(142, shelfY + 4, 9, '#6e4e2c');
      P.r(140, shelfY + 12, 5, 3, '#4c8e3e');
      P.p(141, shelfY + 15, '#68b44c');
      P.p(143, shelfY + 15, '#3d7432');

      // Wooden spice shelf
      P.r(6, shelfY, RW - 12, 4, '#2f1e18');
      P.r(7, shelfY, RW - 14, 2, M0.counterHi);
      P.r(7, shelfY + 2, RW - 14, 2, M0.counter);
      P.r(18, shelfY + 4, 3, 5, M0.counterDk);
      P.r(RW - 21, shelfY + 4, 3, 5, M0.counterDk);
      // Spice jars
      const jars = [
        [24, '#e87848', '#f6f0de'],
        [34, '#6ca854', '#f6f0de'],
        [44, '#d8a838', '#ffe484'],
      ];
      for (let i = 0; i < jars.length; i++) {
        const [jx, jc, cap] = jars[i];
        P.r(jx, shelfY - 9, 7, 9, '#2f1e18');
        P.r(jx + 1, shelfY - 7, 5, 6, jc);
        P.p(jx + 2, shelfY - 6, '#ffffff');
        P.r(jx + 1, shelfY - 10, 5, 2, cap);
      }
      // Honey pot
      P.r(114, shelfY - 8, 9, 8, '#2f1e18');
      P.r(115, shelfY - 7, 7, 6, '#e8a828');
      P.r(115, shelfY - 5, 7, 2, '#f8cc48');
      P.p(116, shelfY - 6, '#fff6b8');
      P.r(116, shelfY - 9, 5, 2, '#b84838');
      // Flour tin
      P.r(128, shelfY - 11, 11, 11, '#2f1e18');
      P.r(129, shelfY - 10, 9, 9, '#ede6d2');
      P.r(130, shelfY - 7, 7, 3, '#6898c0');
      P.r(128, shelfY - 12, 11, 2, '#c86444');
      // Little trailing vine on left shelf edge
      P.r(9, shelfY + 2, 3, 6, '#4c9c3c');
      P.p(10, shelfY + 8, '#68c250');
      P.p(12, shelfY + 6, '#3d7c30');

      // Brass hanging pot rail
      P.r(58, rackY, 82, 2, '#2f1e18');
      P.r(59, rackY, 80, 1, '#e6b85c');
      P.p(59, rackY - 1, '#fff0b0');
      P.p(138, rackY - 1, '#fff0b0');

      // Soft warm brass pendant shade overhead in evening mood
      if (M0.night) {
        P.vl(90, 0, Math.max(0, railY - 4), '#2a1e18');
        P.r(78, railY - 5, 24, 5, '#2f1e18');
        P.r(79, railY - 4, 22, 3, '#c88c42');
        P.hl(80, railY - 1, 20, '#ffe89c');
      }
    }));
  }

  // Front kitchen counter, stove deck, knobs, oven, cabinets, floor (DRAWN IN FRONT OF ABIBYAN!)
  function bgKitchenFront(ch, moodIdx, stoveTop, floorY) {
    return once('chefBgF_' + ch + '_' + moodIdx, () => tile(RW, ch, (P) => {
      const M0 = MOODS[moodIdx];
      // Countertop ledge left & right
      P.r(0, stoveTop, STOVE_L, 6, '#2f1e18');
      P.r(0, stoveTop + 1, STOVE_L, 2, M0.counterHi);
      P.r(0, stoveTop + 3, STOVE_L, 2, M0.counter);
      P.r(STOVE_R, stoveTop, RW - STOVE_R, 6, '#2f1e18');
      P.r(STOVE_R, stoveTop + 1, RW - STOVE_R, 2, M0.counterHi);
      P.r(STOVE_R, stoveTop + 3, RW - STOVE_R, 2, M0.counter);

      // Gas stove cooktop steel deck
      P.r(STOVE_L - 2, stoveTop, STOVE_W + 4, 8, '#1a1c22');
      P.r(STOVE_L, stoveTop + 1, STOVE_W, 5, M0.stoveTop);
      P.hl(STOVE_L, stoveTop + 1, STOVE_W, M0.stoveTopHi);
      // Burner mounting wells embedded into cooktop
      for (let i = 0; i < BURNERS.length; i++) {
        const bx = BURNERS[i];
        P.r(bx - 12, stoveTop + 1, 24, 3, '#1e2028');
        P.hl(bx - 10, stoveTop + 1, 20, '#3a3e4c');
        // Cast-iron grates
        P.r(bx - 11, stoveTop - 1, 22, 2, '#1a1a22');
        P.hl(bx - 9, stoveTop - 1, 6, '#484c5c');
        P.hl(bx + 3, stoveTop - 1, 6, '#484c5c');
      }

      // Stove front body & beveled trim
      const bodyH = floorY - stoveTop - 6;
      P.r(STOVE_L - 2, stoveTop + 6, STOVE_W + 4, bodyH, '#2f1e18');
      P.r(STOVE_L, stoveTop + 7, STOVE_W, bodyH - 1, M0.stoveBody);
      P.r(STOVE_L, stoveTop + 7, STOVE_W, 3, M0.stoveShade);
      P.hl(STOVE_L, stoveTop + 19, STOVE_W, M0.stoveDk);

      // 4 Rotary gas knobs
      for (let i = 0; i < 4; i++) {
        const kx = STOVE_L + 18 + i * 30;
        const ky = stoveTop + 14;
        P.circ(kx, ky, 4, '#241a18');
        P.circ(kx, ky, 3, '#4c4642');
        P.p(kx - 1, ky - 1, '#78726c');
        P.vl(kx, ky - 2, 2, '#f4ebd6');
      }

      // Oven door with warm glowing interior window
      const odY = stoveTop + 22;
      const odH = Math.max(12, floorY - odY - 4);
      P.r(STOVE_L + 10, odY, STOVE_W - 20, odH, '#2f1e18');
      P.r(STOVE_L + 11, odY + 1, STOVE_W - 22, odH - 2, M0.night ? '#4a3832' : '#d2c2aa');
      P.r(STOVE_L + 15, odY + 5, STOVE_W - 30, Math.max(4, odH - 9), '#20181c');
      if (odH > 13) {
        P.r(STOVE_L + 17, odY + 7, STOVE_W - 34, odH - 13, M0.night ? '#6e3618' : '#4e3022');
        P.r(STOVE_L + 19, odY + 9, STOVE_W - 38, Math.max(2, odH - 17), M0.night ? '#a8521e' : '#74462a');
      }
      // Chrome oven handle
      P.r(STOVE_L + 16, odY + 2, STOVE_W - 32, 2, '#2f1e18');
      P.hl(STOVE_L + 17, odY + 2, STOVE_W - 34, '#e6ecf2');

      // Right cabinet under cake stand
      P.r(STOVE_R + 2, stoveTop + 6, RW - STOVE_R - 2, bodyH, M0.counter);
      P.r(STOVE_R + 4, stoveTop + 9, RW - STOVE_R - 8, Math.max(10, bodyH - 14), M0.counterHi);
      P.r(STOVE_R + 6, stoveTop + 11, RW - STOVE_R - 12, Math.max(6, bodyH - 18), M0.counter);
      P.p(STOVE_R + 8, stoveTop + 16, '#e6ba5c');

      // Left cabinet edge
      P.r(0, stoveTop + 6, STOVE_L - 2, bodyH, M0.counter);
      P.hl(0, stoveTop + 6, STOVE_L - 2, M0.counterDk);

      // Checkered kitchen floor down to ch
      for (let yy = floorY; yy < ch; yy += 10) {
        const row = Math.floor((yy - floorY) / 10);
        for (let xx = 0; xx < RW; xx += 12) {
          const col = Math.floor(xx / 12);
          P.r(xx, yy, 12, 10, (row + col) % 2 === 0 ? M0.floorA : M0.floorB);
          P.hl(xx, yy, 12, row === 0 ? '#2f1e18' : (row + col) % 2 === 0 ? '#e4c89e' : '#a27a50');
        }
      }
      P.hl(0, floorY, RW, '#2f1e18');
      // Subtle floor mat in front of oven
      if (ch - floorY > 18) {
        P.r(42, floorY + 6, 74, 14, '#2f1e18');
        P.r(43, floorY + 7, 72, 12, '#a84e3c');
        P.r(46, floorY + 9, 66, 8, '#c8684e');
        P.hl(46, floorY + 9, 66, '#e28868');
      }
    }));
  }

  function Chef() {
    let x, prevX, targetX, facing, cakes, pickups, flyingServes, served, need, flips, burned, dropped;
    let flipCD, flipBufT, spawnT, pickupT, heatSurge, moodIdx, cookRate, goldLo, goldHi, ease;
    let maxCakes, chefSq, panSq, stackSq, holdLeft, holdRight, ptrDown, ptrStartX, ptrStartY, ptrStartT, ptrMoved;
    let stackToppings, flamePhase, tipHidden, steamT, skilletKickT, panFlashT;
    let hatX, hatVx, hatY, hatVy;
    let panSway, panSwayV;
    let speedX = 0;

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const ch = tall ? cv.height : RH;
    const railY = tall ? 66 : 60;
    const shelfY = tall ? 92 : 82;
    const rackY = shelfY + 14;
    const stoveTop = tall ? ch - 96 : 244;
    const skilletY = stoveTop - 12;
    const floorY = tall ? ch - 36 : 292;
    const flipTopY = rackY + 18;
    const minX = STOVE_L + SKILLET_HW;
    const maxX = STOVE_R - SKILLET_HW;

    // Window coordinates (left backsplash wall, framed cleanly above counter)
    const winX = 10, winY = rackY + 12, winW = 40, winH = Math.min(48, Math.max(36, stoveTop - rackY - 26));

    function hideTip() {
      if (!tipHidden) {
        tipHidden = true;
        tip('');
      }
    }

    function resetVars(L) {
      ease = easeOf('chef');
      moodIdx = Math.floor((L - 1) / 2) % 3;
      need = Math.min(7, 3 + Math.floor(L / 2));
      cookRate = (0.165 + Math.min(0.085, (L - 1) * 0.013)) * (1 - ease * 0.22);
      goldLo = 0.55 - ease * 0.05;
      goldHi = 0.92 + ease * 0.03;
      maxCakes = L >= 3 ? 2 : 1;
      served = 0;
      api.prog(0);
    }

    function kickHangingPans(strength) {
      panSwayV += (M.rng() < 0.5 ? -1 : 1) * strength;
    }

    function spawnCake(dropFromSide) {
      const startX = dropFromSide !== undefined
        ? clamp(dropFromSide, STOVE_L + 22, STOVE_R - 22)
        : clamp(x + rnd(-12, 12), STOVE_L + 24, STOVE_R - 24);
      cakes.push({
        x: startX,
        y: flipTopY + 4,
        vx: (startX < 73 ? 1 : -1) * rnd(8, 22),
        vy: 18,
        air: true,
        onPan: false,
        sideA: 0,
        sideB: 0,
        faceUp: 'A',
        flipT: 0,
        flipping: false,
        topping: null,
        goldNotifiedA: false,
        goldNotifiedB: false,
        sizzleT: 0,
        smokeT: 0,
        graceT: 0.75,
        dropIn: true,
        flashT: 0,
      });
    }

    function spawnPickup() {
      const kinds = ['butter', 'berry', 'honey'];
      const kind = pick(kinds);
      const fromLeft = M.rng() < 0.5;
      pickups.push({
        kind,
        x: fromLeft ? STOVE_L - 6 : STOVE_R + 6,
        y: Math.round(rnd(flipTopY + 12, skilletY - 46)),
        vx: (fromLeft ? 1 : -1) * rnd(20, 34),
        phase: rnd(0, 6.28),
      });
    }

    function executeFlip(target) {
      flipCD = FLIP_CD;
      flipBufT = 0;
      target.air = true;
      target.onPan = false;
      target.vy = FLIP_VY;
      const edgeBias = (73 - target.x) * 0.35;
      target.vx = clamp(rnd(-14, 14) + edgeBias, -38, 38);
      target.flipping = true;
      target.flipT = 0;
      target.faceUp = target.faceUp === 'A' ? 'B' : 'A';
      target.graceT = 0;
      target.flashT = 0.04;
      flips++;
      skilletKickT = 0.14;
      panFlashT = 0.04;
      // Explosive upward toss follow-through
      gSquish(panSq, 0.86, 1.22);
      gSquish(chefSq, 0.84, 1.20);
      hatVy -= 58;
      kickHangingPans(14);
      api.dust(target.x, skilletY - 2, '#fff4cc', 4);
      api.stars(target.x, skilletY - 4, '#ffe478', 3);
      snd('whoosh');
      return true;
    }

    function triggerFlip() {
      hideTip();
      if (flipCD > 0) {
        flipBufT = FLIP_BUF;
        return false;
      }
      let target = null;
      for (let i = 0; i < cakes.length; i++) {
        const c = cakes[i];
        if (!c.air && c.onPan) { target = c; break; }
      }
      if (!target) {
        // Buffer tap if tapped right before pancake lands on skillet!
        flipBufT = FLIP_BUF;
        return false;
      }
      return executeFlip(target);
    }

    function finishServeLand(fs) {
      served++;
      stackToppings.push(fs.topping || null);
      if (stackToppings.length > 7) stackToppings.shift();
      const topY = stoveTop - 10 - stackToppings.length * 4;
      gSquish(stackSq, 1.22, 0.78);
      kickHangingPans(18);
      api.hitStop(0.032);
      api.shake(1.8);
      api.kick(0, 1.5);
      api.stars(PLATE_X, topY, '#ffe066', 6);
      api.ring(PLATE_X, topY, 3, 18, '#ffd23a', 0.32, 0.4);
      api.popnum(PLATE_X, topY - 6, fs.topping ? '+1!' : '+1', '#ffe066', 0.58);
      if (fs.topping) {
        api.bonus(1, PLATE_X, topY - 10);
        snd('happy');
      } else {
        snd('coin');
      }
      api.prog(served / need);
      if (served >= need) {
        api.levelUp();
      }
    }

    function launchServeCake(c) {
      const destY = stoveTop - 10 - (Math.min(7, stackToppings.length + 1)) * 4;
      flyingServes.push({
        sx: c.x,
        sy: skilletY - 2,
        dx: PLATE_X,
        dy: destY,
        t: 0,
        dur: 0.38,
        topping: c.topping || null,
      });
      gSquish(chefSq, 1.16, 0.84);
      gSquish(panSq, 1.14, 0.86);
      panFlashT = 0.06;
      hatVy -= 36;
      api.stars(c.x, skilletY - 6, '#ffe478', 4);
      snd('pop');
    }

    function burnCake(c) {
      burned++;
      kickHangingPans(26);
      api.dust(c.x, skilletY - 2, '#3c3230', 7);
      api.stars(c.x, skilletY - 6, '#ff6838', 5);
      api.hitStop(0.045);
      api.shake(3.4);
      api.kick(0, 2.2);
      flt(c.x, skilletY - 18, 'Подгорел!');
      snd('crack');
      api.hurt();
    }

    function splatCake(c) {
      dropped++;
      kickHangingPans(20);
      api.dust(c.x, floorY - 2, '#f0d8a8', 6);
      api.shake(3.0);
      api.kick(0, 2.5);
      flt(c.x, floorY - 18, 'Шлёп!');
      snd('hit');
      api.hurt();
    }

    const g = {
      snapY: 132,
      cheepsAnchor() {
        return { x: BURNERS[1], y: Math.round(stoveTop + 2) };
      },
      cheepsApply(ev) {
        hideTip();
        heatSurge = 2.4;
        const ax = BURNERS[1];
        const ay = Math.round(stoveTop + 1);
        kickHangingPans(24);
        api.stars(ax, ay, '#ff9838', 6);
        api.ring(ax, ay, 4, 24, '#ff7828', 0.4, 0.5);
        snd('whoosh');
        return { pawTarget: { x: ax, y: ay } };
      },
      init(L) {
        x = Math.round((STOVE_L + STOVE_R) / 2);
        prevX = x;
        targetX = x;
        facing = 1;
        cakes = [];
        pickups = [];
        flyingServes = [];
        stackToppings = [];
        flips = 0;
        burned = 0;
        dropped = 0;
        flipCD = 0;
        flipBufT = 0;
        spawnT = 0.2;
        pickupT = 1.4;
        heatSurge = 0;
        flamePhase = 0;
        steamT = 0;
        skilletKickT = 0;
        panFlashT = 0;
        panSway = 0;
        panSwayV = 0;
        hatX = x;
        hatVx = 0;
        hatY = stoveTop - 35;
        hatVy = 0;
        speedX = 0;
        holdLeft = false;
        holdRight = false;
        ptrDown = false;
        ptrMoved = false;
        tipHidden = false;
        chefSq = mkSpring();
        panSq = mkSpring();
        stackSq = mkSpring();
        resetVars(L);
        spawnCake(x);
        if (L === 1 && !M.quiet) {
          tip('Веди пальцем · тап/свайп вверх — подбросить!');
        }
      },
      onLevel(L) {
        resetVars(L);
        pickups = [];
        flyingServes = [];
        stackToppings = [];
        cakes = [];
        spawnT = 0.35;
        flt(73, flipTopY + 26, 'Новый уровень!');
        snd('level');
      },
      demo() {
        x = 73;
        prevX = 73;
        targetX = 73;
        hatX = 73;
        hatY = stoveTop - 35;
        served = 3;
        stackToppings = ['butter', null, 'berry'];
        cakes = [{
          x: 75,
          y: stoveTop - 68,
          vx: 0,
          vy: -20,
          air: true,
          onPan: false,
          sideA: 0.72,
          sideB: 0.38,
          faceUp: 'A',
          flipT: 0.28,
          flipping: true,
          topping: null,
          goldNotifiedA: true,
          goldNotifiedB: false,
          sizzleT: 0,
          smokeT: 0,
          graceT: 0,
          dropIn: false,
          flashT: 0,
        }];
        pickups = [
          { kind: 'berry', x: 52, y: stoveTop - 84, vx: 0, phase: 0 },
          { kind: 'butter', x: 108, y: stoveTop - 72, vx: 0, phase: 1.5 },
        ];
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        flamePhase += dt * (heatSurge > 0 ? 18 : 9);
        if (flipCD > 0) flipCD = Math.max(0, flipCD - dt);
        if (flipBufT > 0) flipBufT = Math.max(0, flipBufT - dt);
        if (heatSurge > 0) heatSurge = Math.max(0, heatSurge - dt);
        if (skilletKickT > 0) skilletKickT = Math.max(0, skilletKickT - dt);
        if (panFlashT > 0) panFlashT = Math.max(0, panFlashT - dt);

        gSpring(chefSq, 1, 1, 0, dt);
        gSpring(panSq, 1, 1, 0, dt);
        gSpring(stackSq, 1, 1, 0, dt);

        // Hanging copper pans damped pendulum sway
        panSwayV += -panSway * 52 * dt;
        panSwayV *= Math.exp(-3.8 * dt);
        panSway += panSwayV * dt;

        // Ambient steam puffs from simmering soup pot (rear left)
        if (!M.quiet) {
          steamT += dt;
          if (steamT >= 0.42) {
            steamT = 0;
            fx.spawn('crumb', 14 + rnd(-3, 3), stoveTop - 16, {
              c: '#fffaf0',
              sz: 2,
              vx: rnd(-4, 5),
              vy: rnd(-20, -11),
              g: -4,
              life: 0.72,
            });
          }
        }

        // Keyboard direct move
        if (holdLeft && !holdRight) {
          targetX = clamp(targetX - 154 * dt, minX, maxX);
          facing = -1;
        } else if (holdRight && !holdLeft) {
          targetX = clamp(targetX + 154 * dt, minX, maxX);
          facing = 1;
        }

        // Snappy direct X tracking
        prevX = x;
        const dx = targetX - x;
        if (Math.abs(dx) > 0.8) facing = dx > 0 ? 1 : -1;
        x = clamp(x + dx * Math.min(1, 28 * dt), minX, maxX);
        speedX = (x - prevX) / Math.max(0.001, dt);

        // Chef toque secondary spring motion (lags behind head X + bounces on toss/catch)
        const baseHatY = stoveTop - 35 + (chefSq.sy < 0.92 ? 3 : chefSq.sy > 1.08 ? -3 : 0);
        hatVx += (x - hatX) * 190 * dt;
        hatVx *= Math.exp(-12 * dt);
        hatX += hatVx * dt;
        hatVy += (baseHatY - hatY) * 210 * dt;
        hatVy *= Math.exp(-10 * dt);
        hatY += hatVy * dt;

        // Update parabolic flying serve pancakes
        for (let i = flyingServes.length - 1; i >= 0; i--) {
          const fs = flyingServes[i];
          fs.t += dt;
          if (fs.t >= fs.dur) {
            flyingServes.splice(i, 1);
            finishServeLand(fs);
          }
        }

        // Spawn logic (L3+ staggered 2nd pancake)
        if (!api.over_ && !M.quiet && (cakes.length + flyingServes.length) < maxCakes) {
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnCake();
            spawnT = maxCakes >= 2 ? 2.1 : 0.65;
          }
        }

        // Floating topping pickups
        if (!M.quiet) {
          pickupT -= dt;
          if (pickupT <= 0 && pickups.length < 2) {
            spawnPickup();
            pickupT = rnd(3.2, 5.2);
          }
        }
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.phase += dt * 4.5;
          if (!M.quiet) p.x += p.vx * dt;
          if (p.x < STOVE_L - 14 || p.x > STOVE_R + 14) {
            pickups.splice(i, 1);
          }
        }

        // Fixed sub-steps for crisp framerate-independent physics
        const rateMult = heatSurge > 0 ? 1.35 : 1;
        let rem = dt;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          for (let i = cakes.length - 1; i >= 0; i--) {
            const c = cakes[i];
            if (c.graceT > 0) c.graceT = Math.max(0, c.graceT - h);
            if (c.flashT > 0) c.flashT = Math.max(0, c.flashT - h);

            if (c.air) {
              c.vy += GRAVITY * h;
              c.x += c.vx * h;
              c.y += c.vy * h;
              if (c.flipping) {
                c.flipT += h * 2.45;
                if (c.flipT >= 1) { c.flipT = 0; c.flipping = false; }
              }

              // Bounce gently off side walls
              if (c.x < STOVE_L + CAKE_HW) { c.x = STOVE_L + CAKE_HW; c.vx = Math.abs(c.vx) * 0.7; }
              if (c.x > STOVE_R - CAKE_HW) { c.x = STOVE_R - CAKE_HW; c.vx = -Math.abs(c.vx) * 0.7; }

              // Check pickup collision while airborne
              if (!M.quiet) {
                for (let j = pickups.length - 1; j >= 0; j--) {
                  const p = pickups[j];
                  const py = p.y + Math.sin(p.phase) * 3;
                  if (Math.abs(c.x - p.x) <= CAKE_HW + 6 && Math.abs(c.y - py) <= 9) {
                    c.topping = p.kind;
                    api.stars(p.x, py, p.kind === 'berry' ? '#ff6478' : '#ffe458', 5);
                    api.popnum(p.x, py - 6, '+1', '#ffe458', 0.45);
                    snd('star');
                    pickups.splice(j, 1);
                  }
                }
              }

              // Check skillet catch (when falling down)
              const prevY = c.y - c.vy * h;
              if (c.vy > 0 && prevY <= skilletY + 4 && c.y >= skilletY - 1) {
                if (Math.abs(c.x - x) <= SKILLET_HW + 5) {
                  c.y = skilletY - 1;
                  c.vy = 0;
                  c.vx = 0;
                  c.air = false;
                  c.onPan = true;
                  c.flipping = false;
                  c.flipT = 0;
                  c.dropIn = false;
                  c.flashT = 0.05;
                  panFlashT = 0.05;
                  gSquish(panSq, 1.18, 0.82);
                  gSquish(chefSq, 1.18, 0.84);
                  hatVy += 32;
                  kickHangingPans(10);
                  api.dust(c.x, skilletY - 1, '#fff2c4', 4);

                  // Serve if BOTH sides are golden!
                  if (c.sideA >= goldLo && c.sideA <= goldHi && c.sideB >= goldLo && c.sideB <= goldHi) {
                    cakes.splice(i, 1);
                    launchServeCake(c);
                    continue;
                  } else {
                    snd('pop');
                    // Fire buffered flip right on landing!
                    if (flipBufT > 0 && flipCD <= 0) {
                      executeFlip(c);
                    }
                  }
                }
              }

              // Dropped onto floor
              if (c.y >= floorY) {
                cakes.splice(i, 1);
                if (!M.quiet) splatCake(c);
                continue;
              }
            } else {
              // Resting & sizzling on the skillet
              c.x = clamp(x + (c.x - x) * 0.85, x - 6, x + 6);
              c.y = skilletY - 1;
              const downKey = c.faceUp === 'A' ? 'sideB' : 'sideA';
              if (c.graceT <= 0 && !M.quiet) {
                c[downKey] += cookRate * rateMult * h;
              }

              // Notify golden window once per side
              if (c.sideA >= goldLo && !c.goldNotifiedA) {
                c.goldNotifiedA = true;
                api.stars(c.x, c.y - 4, '#ffe458', 4);
                snd('boop');
              }
              if (c.sideB >= goldLo && !c.goldNotifiedB) {
                c.goldNotifiedB = true;
                api.stars(c.x, c.y - 4, '#ffe458', 4);
                snd('boop');
              }

              // Tiny steam / sizzle / warning smoke
              c.sizzleT += h;
              if (c.sizzleT >= (heatSurge > 0 ? 0.14 : 0.24)) {
                c.sizzleT = 0;
                const d = c[downKey];
                const col = d >= 0.90 ? '#524440' : d >= goldLo ? '#ffe898' : '#fff8ec';
                fx.spawn('crumb', c.x + rnd(-7, 7), skilletY - 3, {
                  c: col,
                  sz: d >= 0.90 ? 2 : 1,
                  vx: rnd(-6, 6),
                  vy: rnd(-24, -12),
                  g: -10,
                  life: 0.42,
                });
              }

              // Check burn!
              if (!M.quiet && (c.sideA >= 1.0 || c.sideB >= 1.0)) {
                cakes.splice(i, 1);
                burnCake(c);
                continue;
              }
            }
          }
        }
      },
      render(ctx, P) {
        const M0 = MOODS[moodIdx];
        const t = M.gT;

        // 1) Kitchen back wall, tiles, shelf, clock, pot rail
        ctx.drawImage(bgKitchenBack(ch, moodIdx, stoveTop, shelfY, rackY, railY), 0, 0);

        // 2) Live animated kitchen window (drifting clouds + swaying tree leaves outside!)
        ctx.save();
        ctx.beginPath();
        ctx.rect(winX, winY, winW, winH);
        ctx.clip();
        mgSkyBand(P, winY, winY + winH, M0.sky);
        if (M0.night) {
          P.circ(winX + 29, winY + 11, 5, '#ffe89e');
          P.circ(winX + 31, winY + 10, 4, M0.sky[0]);
          for (let i = 0; i < 8; i++) {
            const sx = winX + 3 + Math.floor(PX.hash(i, 1, 55) * (winW - 6));
            const sy = winY + 3 + Math.floor(PX.hash(i, 2, 55) * (winH - 14));
            if ((Math.floor(t * 2.5) + i) % 3 !== 0) {
              P.p(sx, sy, i % 3 === 0 ? '#ffffff' : '#d8e0ff');
            }
          }
        } else {
          const sunY = moodIdx === 0 ? winY + 11 : winY + 20;
          P.circ(winX + 29, sunY, 6, moodIdx === 0 ? '#fff6b0' : '#ffdc80');
          P.circ(winX + 27, sunY - 2, 2, '#ffffff');
          // Drifting clouds
          const c1x = winX - 10 + ((t * 5) % (winW + 24));
          const c2x = winX - 10 + ((t * 3 + 26) % (winW + 24));
          P.r(Math.round(c1x), winY + 14, 12, 4, M0.cloudCol);
          P.r(Math.round(c1x) + 3, winY + 12, 6, 3, M0.cloudCol);
          P.r(Math.round(c2x), winY + 24, 10, 3, M0.cloudCol);
          P.r(Math.round(c2x) + 2, winY + 22, 6, 2, M0.cloudCol);
        }
        // Swaying tree canopy leaves outside bottom of window
        const sway = Math.round(Math.sin(t * 1.8) * 1.5);
        P.ell(winX + 6 + sway, winY + winH - 2, 11, 8, M0.leafA);
        P.ell(winX + 4 + sway, winY + winH - 5, 7, 5, M0.leafB);
        P.ell(winX + winW - 4 - sway, winY + winH - 1, 9, 6, M0.leafA);
        ctx.restore();

        // Window frame, mullions, diagonal glass sheen, sill & tiny potted herb
        P.r(winX - 2, winY - 2, winW + 4, 2, '#2f1e18');
        P.r(winX - 2, winY + winH, winW + 4, 2, '#2f1e18');
        P.r(winX - 2, winY - 2, 2, winH + 4, '#2f1e18');
        P.r(winX + winW, winY - 2, 2, winH + 4, '#2f1e18');
        P.r(winX - 1, winY - 1, winW + 2, 1, M0.windowHi);
        P.r(winX - 1, winY, 1, winH, M0.windowFrame);
        P.r(winX + winW, winY, 1, winH, M0.windowFrame);
        P.r(winX + Math.floor(winW / 2) - 1, winY, 2, winH, M0.windowFrame);
        P.r(winX, winY + Math.floor(winH / 2), winW, 2, M0.windowFrame);
        P.r(winX - 3, winY + winH + 1, winW + 6, 3, M0.counterHi);
        P.hl(winX - 3, winY + winH + 4, winW + 6, '#2f1e18');
        // Potted herb on sill
        P.r(winX + 6, winY + winH - 4, 6, 5, '#b85c38');
        P.r(winX + 5, winY + winH - 5, 8, 2, '#d47448');
        P.p(winX + 7, winY + winH - 7, '#58a848');
        P.p(winX + 9, winY + winH - 8, '#72c458');
        P.p(winX + 11, winY + winH - 7, '#4a8e3c');

        // 3) Hanging Order Ticket Rail near top (y >= 64 on tall screens!)
        P.r(8, railY, RW - 16, 2, '#2f1e18');
        P.r(9, railY, RW - 18, 1, '#c8ccd8');
        const tGap = 15;
        const totalTW = need * tGap - 3;
        const startTX = Math.round(RW / 2 - totalTW / 2);
        for (let i = 0; i < need; i++) {
          const tx = startTX + i * tGap;
          const done = i < served;
          const ty = railY + 2;
          P.r(tx + 4, railY - 1, 3, 3, '#b88442');
          P.r(tx, ty, 11, 11, '#2f1e18');
          P.r(tx + 1, ty + 1, 9, 9, done ? '#ffe89c' : '#f8f2e4');
          P.hl(tx + 2, ty + 3, 7, done ? '#d88828' : '#c8bca4');
          if (done) {
            P.r(tx + 3, ty + 5, 5, 3, '#d88828');
            P.hl(tx + 4, ty + 5, 3, '#fff6b0');
          } else {
            P.hl(tx + 2, ty + 6, 5, '#c8bca4');
          }
        }

        // 4) Hanging Copper Pans (sway gently on toss/catch/serve!)
        const panPositions = [72, 96, 122];
        for (let i = 0; i < panPositions.length; i++) {
          const spr = hangPanSpr(i);
          const sw = Math.round(panSway * (0.8 + i * 0.25));
          ctx.drawImage(spr, Math.round(panPositions[i] - spr.width / 2 + sw), rackY + 1);
        }

        // 5) Diagonal window sunbeams (Morning/Afternoon) or warm evening light
        if (!M0.night) {
          drawSunRays(ctx, ch, t, M0.rayCol, M0.rayA);
        } else {
          mgDiffuse(ctx, 90, railY + 12, 84, 52, '#ffc870', 0.14);
        }

        // 6) Simmering copper soup pot (far left rear counter ledge)
        const potSpr = soupPotSpr();
        ctx.drawImage(potSpr, 4, stoveTop - potSpr.height + 2);

        // 7) ABIBYAN standing properly BEHIND the front kitchen counter!
        const bx = Math.round(x);
        const moving = Math.abs(speedX) > 10;
        let lookDx = 0;
        if (cakes.length > 0) {
          const c0 = cakes[0];
          lookDx = clamp(Math.round((c0.x - bx) / 14), -1, 1);
        }
        const isAir = cakes.length > 0 && cakes[0].air;
        const mPos = mp(0.55, {
          pose: (isAir || skilletKickT > 0) ? 'up' : 'idle',
          legs: moving ? 'run' : 'idle',
          look: [lookDx, -1],
          mouth: heatSurge > 0 ? 'o' : (isAir ? 'grin' : 'smile'),
          tailMood: heatSurge > 0 ? 'panic' : (isAir ? 'happy' : 'idle'),
        });
        ctx.save();
        if (facing < 0) {
          ctx.translate(bx, 0);
          ctx.scale(-1, 1);
          ctx.translate(-bx, 0);
        }
        // Positioned so his torso/arms/head show cleanly ABOVE counter while lower legs tuck behind!
        drawM(ctx, mPos, bx, stoveTop + 14, chefSq);
        ctx.restore();

        // 3D SPX pleated chef toque perched cleanly ABOVE Abibyan's head (zero eye/hair overlap!)
        const lean = hatVx > 22 ? 1 : hatVx < -22 ? -1 : 0;
        const hSpr = chefHatSpr(lean);
        ctx.drawImage(hSpr, Math.round(hatX - hSpr.width / 2), Math.round(hatY - hSpr.height));

        // 8) FRONT KITCHEN COUNTER / STOVE BODY / KNOBS / OVEN / FLOOR (draws IN FRONT of Abibyan's legs!)
        ctx.drawImage(bgKitchenFront(ch, moodIdx, stoveTop, floorY), 0, 0);

        // 9) 3 FIXED gas burners with animated roaring blue/amber flames
        const surge = heatSurge > 0;
        if (surge) {
          mgDiffuse(ctx, BURNERS[1], stoveTop - 4, 68, 36, '#ff7828', 0.24);
        } else if (M0.night) {
          mgDiffuse(ctx, BURNERS[1], stoveTop - 4, 52, 26, '#3a90ff', 0.14);
        }
        for (let b = 0; b < BURNERS.length; b++) {
          const bpx = BURNERS[b];
          for (let i = 0; i < 4; i++) {
            const fx0 = bpx - 9 + i * 6;
            const flick = Math.floor((Math.sin(flamePhase + b * 1.4 + i * 1.9) + 1) * (surge ? 2.4 : 1.3));
            const fh = (surge ? 5 : 3) + flick;
            P.r(fx0 - 1, stoveTop - fh + 1, 3, fh, surge ? '#ff6a1a' : '#2890f0');
            P.r(fx0, stoveTop - Math.max(2, fh - 2), 1, Math.max(1, fh - 2), surge ? '#ffe058' : '#b8f0ff');
          }
        }

        // 10) Right-hand 3D SPX ceramic cake stand + steaming golden pancake tower!
        const stSpr = cakeStandSpr();
        const standX = Math.round(PLATE_X - stSpr.width / 2);
        const standY = stoveTop - stSpr.height + 5;
        ctx.drawImage(stSpr, standX, standY);
        const sShift = stackSq.sy < 0.9 ? 1 : 0;
        for (let i = 0; i < stackToppings.length; i++) {
          const sy = stoveTop - 10 - i * 4 + sShift;
          const ckSpr = cakeSpr(2, 2, 0);
          ctx.drawImage(ckSpr, Math.round(PLATE_X - ckSpr.width / 2), Math.round(sy - 4));
          // Golden syrup drip highlights on top stack edge
          if (i === stackToppings.length - 1) {
            P.r(PLATE_X - 4, sy + 1, 2, 3, '#e89820');
            P.r(PLATE_X + 3, sy + 1, 2, 2, '#f4b438');
            if (stackToppings[i]) {
              const tp = toppingSpr(stackToppings[i]);
              ctx.drawImage(tp, Math.round(PLATE_X - tp.width / 2), Math.round(sy - 11));
            } else {
              // Default melting butter pat on tower peak
              const bt = toppingSpr('butter');
              ctx.drawImage(bt, Math.round(PLATE_X - bt.width / 2), Math.round(sy - 10));
            }
          }
        }

        // 11) Floating 3D SPX toppings (butter, strawberry, honey star)
        for (let i = 0; i < pickups.length; i++) {
          const p = pickups[i];
          const py = Math.round(p.y + Math.sin(p.phase) * 3);
          const tp = toppingSpr(p.kind);
          if ((Math.floor(t * 7) + i) % 2 === 0) {
            P.p(Math.round(p.x) - 6, py - 5, '#fff6b8');
            P.p(Math.round(p.x) + 6, py + 4, '#ffe078');
          }
          ctx.drawImage(tp, Math.round(p.x - tp.width / 2), Math.round(py - tp.height / 2));
        }

        // 12) Cast-iron skillet (drawn in front of chef & over burners!)
        const kick = skilletKickT > 0 ? 1 : 0;
        const pSprRaw = skilletSpr(kick);
        const pSpr = panFlashT > 0 ? spFlash(pSprRaw) : pSprRaw;
        const py0 = Math.round(skilletY - (kick ? 2 : 0));
        ctx.save();
        if (facing < 0) {
          ctx.translate(bx, 0);
          ctx.scale(-1, 1);
          ctx.translate(-bx, 0);
        }
        ctx.drawImage(pSpr, Math.round(bx - 16), py0 - 3);
        ctx.restore();

        // 13) Diegetic golden-zone sizzle meter directly beneath skillet rim
        let resting = null;
        for (let i = 0; i < cakes.length; i++) {
          if (!cakes[i].air && cakes[i].onPan) { resting = cakes[i]; break; }
        }
        if (resting) {
          const botSide = resting.faceUp === 'A' ? resting.sideB : resting.sideA;
          const mW = 28, mX = Math.round(bx - mW / 2), mY = stoveTop + 1;
          P.r(mX - 1, mY - 1, mW + 2, 5, '#181418');
          P.r(mX, mY, mW, 3, '#2f2c34');
          // Sweet-spot golden bracket tick
          const g0 = Math.round(goldLo * mW);
          const g1 = Math.round(Math.min(1, goldHi) * mW);
          P.r(mX + g0, mY, Math.max(1, g1 - g0), 3, '#3c6e38');
          const fillW = Math.round(clamp(botSide, 0, 1) * mW);
          const fCol = botSide >= 0.90 ? ((Math.floor(t * 14) % 2 === 0) ? '#ff3a28' : '#ffe058')
            : botSide >= goldLo ? '#ffd83a' : '#f4e4a8';
          if (fillW > 0) P.r(mX, mY, fillW, 3, fCol);
        }

        // 14) Plump 3D SPX Pancakes (4 cook states x 4 discrete flip poses)
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          const cx = Math.round(c.x);
          const cy = Math.round(c.y);
          const topSide = c.faceUp === 'A' ? c.sideA : c.sideB;
          const botSide = c.faceUp === 'A' ? c.sideB : c.sideA;
          const topIdx = cookIdxOf(topSide, goldLo, goldHi);
          const botIdx = cookIdxOf(botSide, goldLo, goldHi);
          let pose = 0;
          if (c.flipping) {
            pose = Math.min(3, Math.floor(c.flipT * 4));
          }
          const cSprRaw = cakeSpr(topIdx, botIdx, pose);
          const cSpr = c.flashT > 0 ? spFlash(cSprRaw) : cSprRaw;
          // Warm golden aura halo when BOTH sides are caramelized golden!
          if (topIdx === 2 && botIdx === 2) {
            mgDiffuse(ctx, cx, cy - 2, 20, 14, '#ffd850', 0.25);
          }
          ctx.drawImage(cSpr, Math.round(cx - cSpr.width / 2), Math.round(cy - cSpr.height + 3));
          // Sparkle glint when top side is golden
          if (topIdx === 2 && ((Math.floor(t * 6) + i) % 2 === 0)) {
            P.p(cx - 8, cy - 8, '#fff8b8');
            P.p(cx + 8, cy - 7, '#ffe058');
          }
          if (c.topping && pose === 0) {
            const tp = toppingSpr(c.topping);
            ctx.drawImage(tp, Math.round(cx - tp.width / 2), Math.round(cy - 14));
          }
        }

        // 15) Flying Parabolic Serve Pancakes arcing cleanly to right ceramic cake stand!
        for (let i = 0; i < flyingServes.length; i++) {
          const fs = flyingServes[i];
          const u = clamp(fs.t / fs.dur, 0, 1);
          const px = Math.round(fs.sx + (fs.dx - fs.sx) * u);
          const py = Math.round(fs.sy + (fs.dy - fs.sy) * u - Math.sin(u * Math.PI) * 52);
          const fSpr = cakeSpr(2, 2, u < 0.25 ? 0 : u < 0.5 ? 1 : u < 0.75 ? 2 : 3);
          ctx.drawImage(fSpr, Math.round(px - fSpr.width / 2), Math.round(py - fSpr.height / 2));
          if (fs.topping) {
            const tp = toppingSpr(fs.topping);
            ctx.drawImage(tp, Math.round(px - tp.width / 2), Math.round(py - 11));
          }
          if ((Math.floor(t * 16) + i) % 2 === 0) {
            P.p(px - 6, py + 2, '#ffe880');
          }
        }
      },
      down(px, py) {
        hideTip();
        ptrDown = true;
        ptrStartX = px;
        ptrStartY = py;
        ptrStartT = M.gT;
        ptrMoved = false;
        targetX = clamp(px, minX, maxX);
      },
      move(px, py) {
        if (!ptrDown) return;
        targetX = clamp(px, minX, maxX);
        if (Math.abs(px - ptrStartX) > 10) ptrMoved = true;
        if (py - ptrStartY < -18) {
          triggerFlip();
          ptrStartY = py;
          ptrMoved = true;
        }
      },
      up() {
        if (!ptrDown) return;
        const dtTap = M.gT - ptrStartT;
        if (!ptrMoved && dtTap < 0.28) {
          triggerFlip();
        }
        ptrDown = false;
      },
      secondTap() {
        triggerFlip();
      },
      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') holdLeft = d;
        if (k === 'ArrowRight' || k === 'KeyD') holdRight = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          triggerFlip();
        }
      },
      st: () => ({
        x: Math.round(x),
        served,
        need,
        cakes: cakes.length,
        heatSurge: +heatSurge.toFixed(2),
        flips,
        burned,
        dropped,
      }),
    };
    return g;
  }

  return Chef;
});
