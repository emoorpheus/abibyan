'use strict';
MINI.register('chef', (M) => {
  const {
    RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, flt,
    easeOf, mp, drawM, mkSpring, gSpring, gSquish, pxText,
    mgSkyBand, mgDiffuse, drawSunRays, tile, api
  } = M;

  // =====================================================================
  // «Блинный шеф» — Cozy 16-bit French/Tropical Bistro Pancake Juggle
  // Pure 1-finger drag X! Catch sizzling round golden pancakes on
  // Abibyan's cast-iron skillet for automatic wrist-flick tosses, steer
  // bounces through floating toppings, and stack golden masterpieces on
  // the right-hand porcelain cake stand.
  // =====================================================================

  const MIN_X = 26;
  const MAX_X = 154;
  const STAND_X = 160;
  const SKILLET_HW = 16;
  const CAKE_HW = 11;
  const GRAVITY = 385;
  const BASE_FLIP_VY = -246;
  const HIGH_FLIP_VY = -268;
  const CHAR_SCALE = 0.52;
  const FLIP_DUR = 0.26;
  const DASH_DUR = 0.22;
  const DASH_CD = 0.65;

  const MOODS = [
    { // 0: Sunny Morning Bakery
      name: 'morning',
      sky: ['#4aa4ec', '#74c2f8', '#aae0fe', '#e4f4ff', '#fff0c8'],
      wallTop: '#d89b6e',
      wallBot: '#c68458',
      tileA: '#fbf2e2',
      tileB: '#e8c29e',
      tileC: '#d89e78',
      grout: '#b68662',
      beam: '#5c341c',
      beamHi: '#8a5230',
      beamDk: '#3a1e0e',
      shelf: '#8c522c',
      shelfHi: '#be7e4c',
      shelfDk: '#522c14',
      cab: '#b87442',
      cabHi: '#dc9a64',
      cabDk: '#6c3e1e',
      counter: '#f2e4ce',
      counterHi: '#fff8ec',
      counterDk: '#c4ab8c',
      stove: '#3a404c',
      stoveHi: '#626a7a',
      stoveDk: '#1e222a',
      floorA: '#f2e4cc',
      floorB: '#9e543a',
      floorLine: '#6e3a26',
      rayCol: '#fff4c4',
      rayA: 0.14,
      lampGlow: '#ffd878',
      lampA: 0.24,
      windowFrame: '#6a3c22',
      windowHi: '#a4683e',
      leafA: '#3e8c3a',
      leafB: '#66bc52',
      cloudCol: '#ffffff',
      night: false,
    },
    { // 1: Golden Honey Cafe
      name: 'honey',
      sky: ['#5c98dc', '#88b4e4', '#d8d4b4', '#f8d888', '#fff2be'],
      wallTop: '#cc8a4e',
      wallBot: '#b6743c',
      tileA: '#faecc8',
      tileB: '#e6b872',
      tileC: '#cf8e48',
      grout: '#a46c36',
      beam: '#4e2c14',
      beamHi: '#7e4a26',
      beamDk: '#2e180a',
      shelf: '#7e4820',
      shelfHi: '#b4723c',
      shelfDk: '#4a260e',
      cab: '#a86430',
      cabHi: '#d0884a',
      cabDk: '#623414',
      counter: '#f4e0be',
      counterHi: '#fff4de',
      counterDk: '#be9e74',
      stove: '#3c3a44',
      stoveHi: '#66606e',
      stoveDk: '#201e24',
      floorA: '#f4dfbe',
      floorB: '#8e5a2e',
      floorLine: '#5c381c',
      rayCol: '#ffe292',
      rayA: 0.17,
      lampGlow: '#ffc856',
      lampA: 0.28,
      windowFrame: '#5c3218',
      windowHi: '#965830',
      leafA: '#487e2c',
      leafB: '#74ac44',
      cloudCol: '#fff4d8',
      night: false,
    },
    { // 2: Sunset Bistro
      name: 'sunset',
      sky: ['#5c4e8a', '#9c5c7e', '#da7668', '#f6a86a', '#ffe0a2'],
      wallTop: '#b46c56',
      wallBot: '#985442',
      tileA: '#f2dcc4',
      tileB: '#d89a7a',
      tileC: '#b86852',
      grout: '#8c4e3e',
      beam: '#422216',
      beamHi: '#6e3a28',
      beamDk: '#26120a',
      shelf: '#6e3824',
      shelfHi: '#a45e40',
      shelfDk: '#401e12',
      cab: '#8c4a32',
      cabHi: '#b86c4c',
      cabDk: '#522618',
      counter: '#e8ceb4',
      counterHi: '#f8e4d0',
      counterDk: '#a8846a',
      stove: '#36303c',
      stoveHi: '#5c5264',
      stoveDk: '#1c1820',
      floorA: '#e8cca8',
      floorB: '#7c3c36',
      floorLine: '#4c2220',
      rayCol: '#ffb878',
      rayA: 0.16,
      lampGlow: '#ffbe62',
      lampA: 0.34,
      windowFrame: '#4a261c',
      windowHi: '#7e4636',
      leafA: '#365834',
      leafB: '#568048',
      cloudCol: '#ffd0b0',
      night: false,
    },
    { // 3: Cozy Lamp-Lit Midnight Kitchen
      name: 'midnight',
      sky: ['#101830', '#1a284e', '#263a68', '#344c7e', '#466094'],
      wallTop: '#4e3834',
      wallBot: '#3c2a28',
      tileA: '#7a5e52',
      tileB: '#5c423a',
      tileC: '#48302a',
      grout: '#2e1e1a',
      beam: '#261612',
      beamHi: '#42261e',
      beamDk: '#140a08',
      shelf: '#462a20',
      shelfHi: '#6e4636',
      shelfDk: '#24140e',
      cab: '#4e3024',
      cabHi: '#744c3a',
      cabDk: '#2a1610',
      counter: '#8e7868',
      counterHi: '#b49e8e',
      counterDk: '#5c4a3e',
      stove: '#242630',
      stoveHi: '#424656',
      stoveDk: '#12141a',
      floorA: '#7a6458',
      floorB: '#462c28',
      floorLine: '#261614',
      rayCol: '#ffe090',
      rayA: 0.05,
      lampGlow: '#ffcf6a',
      lampA: 0.42,
      windowFrame: '#2c1814',
      windowHi: '#523026',
      leafA: '#1e3828',
      leafB: '#32563c',
      cloudCol: '#5a6e98',
      night: true,
    },
  ];

  // =====================================================================
  // Cached 16-bit SPX Sprites & Tile Patterns
  // =====================================================================

  function drawFlipped(ctx, spr, x, y, ox, oy, flipX) {
    if (!flipX) {
      ctx.drawImage(spr, Math.round(x - ox), Math.round(y - oy));
      return;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -Math.round(ox), -Math.round(oy));
    ctx.restore();
  }

  function chefHatSpr() {
    return once('chef_v3_toque', () => SPX(19, 15, (a) => {
      const wht = a.mat('chW', '#f6f2ea', 1, { spec: 0.25, rim: 0.25 });
      const shd = a.mat('chS', '#e0d8cc', 1);
      // Fluted puffy white toque crown
      a.ell(9.5, 4.8, 6.2, 4.2, IT, wht);
      a.ell(4.8, 6.0, 3.6, 3.1, IT, wht);
      a.ell(14.2, 6.0, 3.6, 3.1, IT, wht);
      a.ell(9.5, 8.2, 6.4, 2.8, IT, shd);
      // Crisp fitted headband
      a.rbox(4, 9.5, 15, 14, 1.4, IT, wht);
    }, (d) => {
      // Shade base & bottom rim
      d.hline(5, 13, 12, '#d2c8ba');
      // Vertical pleat ridges
      for (let y = 4; y <= 9; y++) {
        d.px(6, y, '#d2c8ba');
        d.px(9, y, '#d2c8ba');
        d.px(12, y, '#d2c8ba');
      }
      // Top highlights
      d.px(7, 2, '#ffffff'); d.px(8, 2, '#ffffff');
      d.px(9, 1, '#ffffff'); d.px(10, 1, '#ffffff');
      d.px(4, 4, '#ffffff'); d.px(5, 10, '#ffffff');
      d.px(6, 10, '#ffffff'); d.px(7, 10, '#ffffff');
    }));
  }

  // Cast-iron skillet oriented right (+X): grip at (2, 8), pan center at (19, 7)
  function skilletSpr() {
    return once('chef_v3_skillet', () => SPX(31, 14, (a) => {
      const iron = a.mat('skI', '#3a3e4a', 1, { spec: 0.45, rim: 0.35 });
      const rim = a.mat('skR', '#525868', 1, { spec: 0.55 });
      const wood = a.mat('skW', '#9a643c', 1, { spec: 0.25 });
      const cop = a.mat('skC', '#c88446', 1, { spec: 0.65 });
      // Wooden-end cast-iron handle connecting straight into palm at (2, 8)
      a.tube([[1, 8, 1.5], [10, 7.5, 1.6]], IT, iron);
      a.tube([[1, 8, 1.2], [5, 7.8, 1.3]], IT, wood);
      // Deep cast-iron skillet pan bowl
      a.ell(19.5, 7.5, 10.2, 4.2, IT, iron);
      a.ell(19.5, 6.2, 8.6, 2.5, IT, rim);
      // Copper rivet collar
      a.box(9, 6, 12, 9, IT, cop);
    }, (d) => {
      d.px(13, 4, '#8890a4'); d.px(14, 4, '#9aa2b6'); d.px(15, 4, '#8890a4');
      d.px(23, 4, '#7c8498'); d.px(10, 6, '#f4c078');
      d.px(2, 7, '#c88e5c'); d.px(3, 7, '#c88e5c');
    }));
  }

  // Cute wooden butter spatula oriented right/up: grip at (3, 10)
  function spatulaSpr() {
    return once('chef_v3_spatula', () => SPX(14, 16, (a) => {
      const hdl = a.mat('spH', '#9e683e', 1, { spec: 0.2 });
      const bld = a.mat('spB', '#d89a60', 1, { spec: 0.3 });
      a.tube([[3, 11, 1.3], [7, 5, 1.2]], IT, hdl);
      a.rbox(5, 1, 12, 6, 1.2, IT, bld);
    }, (d) => {
      for (let y = 2; y <= 4; y++) { d.px(6, y, '#6e4220'); d.px(9, y, '#6e4220'); }
      d.px(6, 1, '#f4cc92'); d.px(7, 1, '#f4cc92'); d.px(10, 1, '#f4cc92');
    }));
  }

  // 4 hand-crafted flip frames × 3 cook stages for sizzling round golden pancakes
  function pancakeSpr(stage, frame) {
    const k = 'chef_v4_cake_' + stage + '_' + frame;
    return once(k, () => SPX(24, 16, (a) => {
      const topCols = ['#fff8dc', '#ffe078', '#ffc442'];
      const midCols = ['#f6dc9c', '#f0b244', '#e09026'];
      const rimCols = ['#d8b468', '#c47c24', '#a65c14'];
      const top = a.mat('pkT' + stage, topCols[stage], 1, { spec: 0.25, rim: 0.3 });
      const mid = a.mat('pkM' + stage, midCols[stage], 1);
      const rim = a.mat('pkR' + stage, rimCols[stage], 1);
      const butter = a.mat('pkB', '#fff29c', 1, { spec: 0.6 });
      const syrup = a.mat('pkS', '#f0a830', 1, { spec: 0.5 });

      if (frame === 0) {
        a.ell(12, 9.8, 9.8, 3.8, IT, rim);
        a.ell(12, 8.2, 9.6, 3.6, IT, mid);
        a.ell(12, 7.2, 9.0, 3.1, IT, top);
        if (stage === 2) {
          a.ell(12, 7.0, 7.2, 2.3, IT, syrup);
          a.rbox(9.2, 3.6, 14.8, 6.8, 0.9, IT, butter);
        }
      } else if (frame === 1) {
        a.ell(12, 8.6, 9.2, 2.6, IT, rim);
        a.ell(12, 7.4, 8.8, 2.2, IT, mid);
        a.ell(12, 6.8, 8.0, 1.6, IT, top);
        if (stage === 2) a.rbox(9.8, 4.6, 14.2, 6.8, 0.7, IT, butter);
      } else if (frame === 2) {
        a.ell(12, 8.0, 7.6, 1.8, IT, rim);
        a.ell(12, 7.4, 7.2, 1.3, IT, top);
      } else {
        a.ell(12, 9.4, 9.2, 3.5, IT, rim);
        a.ell(12, 7.8, 9.0, 3.3, IT, top);
        if (stage === 2) a.rbox(9.5, 3.8, 14.5, 6.4, 0.8, IT, butter);
      }
    }, (d) => {
      if (frame === 0) {
        if (stage === 0) {
          d.px(8, 7, '#e8ce92'); d.px(14, 7, '#e8ce92'); d.px(11, 6, '#e8ce92');
        } else if (stage === 1) {
          d.hline(8, 11, 7, '#b8681e'); d.hline(13, 16, 8, '#b8681e');
        } else {
          d.px(10, 4, '#ffffff'); d.px(11, 4, '#ffffff'); d.px(16, 7, '#ffea80');
        }
      }
      if (frame !== 2) {
        d.px(7, 6, stage === 2 ? '#fff8c8' : '#fffaf0');
        d.px(8, 5, stage === 2 ? '#fff8c8' : '#fffaf0');
      }
    }));
  }

  function toppingSpr(kind) {
    return once('chef_v3_top_' + kind, () => SPX(13, 13, (a) => {
      if (kind === 'berry') {
        const b1 = a.mat('tpB1', '#e83248', 1, { spec: 0.4 });
        const lf = a.mat('tpLf', '#3e9e42', 1);
        a.ell(6.5, 7.5, 4.0, 4.2, IT, b1);
        a.ell(6.5, 3.2, 3.2, 1.4, IT, lf);
        a.box(6, 1, 7.2, 3.2, IT, lf);
      } else if (kind === 'honey') {
        const h1 = a.mat('tpH1', '#f0a624', 1, { spec: 0.55 });
        const h2 = a.mat('tpH2', '#ffd852', 1, { spec: 0.65 });
        a.ell(6.5, 8.0, 4.0, 3.4, IT, h1);
        a.ell(6.5, 4.2, 1.9, 2.2, IT, h2);
      } else if (kind === 'cream') {
        const c1 = a.mat('tpC1', '#f2efe8', 1, { spec: 0.35 });
        const c2 = a.mat('tpC2', '#ffffff', 1, { spec: 0.45 });
        a.ell(6.5, 8.8, 4.6, 2.4, IT, c1);
        a.ell(6.5, 6.6, 3.6, 2.2, IT, c1);
        a.ell(6.5, 4.5, 2.2, 1.8, IT, c2);
      } else {
        const bt = a.mat('tpBt', '#f8d24c', 1, { spec: 0.5 });
        a.rbox(2.5, 4.0, 10.5, 9.2, 1.2, IT, bt);
      }
    }, (d) => {
      if (kind === 'berry') {
        d.px(4, 6, '#ffc8d0'); d.px(5, 8, '#ffe08a'); d.px(8, 7, '#ffe08a');
      } else if (kind === 'honey') {
        d.px(5, 5, '#fff6b8'); d.px(4, 7, '#fff6b8');
      } else if (kind === 'cream') {
        d.px(5, 4, '#ffffff'); d.px(6, 3, '#ffffff');
      } else {
        d.px(4, 4, '#ffffff'); d.px(5, 4, '#ffffff');
      }
    }));
  }

  function hazardSpr() {
    return once('chef_v3_coal', () => SPX(16, 16, (a) => {
      const ch0 = a.mat('hzC', '#341e22', 1, { spec: 0.2 });
      const rd = a.mat('hzR', '#d83424', 1, { spec: 0.45 });
      const or = a.mat('hzO', '#ff7828', 1, { spec: 0.65 });
      a.ell(8, 8.5, 5.8, 5.0, IT, ch0);
      a.ell(8, 8.0, 3.4, 2.4, IT, rd);
      a.ell(8, 7.2, 2.0, 1.4, IT, or);
      a.box(7, 2, 9, 4.5, IT, or);
    }, (d) => {
      d.px(7, 7, '#ffe066'); d.px(9, 8, '#ff4828');
      d.px(4, 6, '#ff5424'); d.px(12, 7, '#ff5424');
    }));
  }

  function jarSpr(kind) {
    return once('chef_v3_jar_' + kind, () => SPX(11, 14, (a) => {
      const fill = kind === 'berry' ? '#d43a54' : (kind === 'honey' ? '#f0a626' : '#58a862');
      const gls = a.mat('jrG', '#dcecf0', 1, { spec: 0.55 });
      const flm = a.mat('jrF' + kind, fill, 1, { spec: 0.35 });
      const cork = a.mat('jrC', '#b86c3c', 1);
      a.rbox(1.5, 4.5, 9.5, 13, 1.6, IT, gls);
      a.rbox(2.2, 6.2, 8.8, 12, 1.0, IT, flm);
      a.rbox(2.2, 2.2, 8.8, 4.6, 0.8, IT, cork);
    }, (d) => {
      d.px(3, 5, '#ffffff'); d.px(4, 8, '#fff4dc');
    }));
  }

  function hangingPanSpr(size) {
    return once('chef_v3_hpan_' + size, () => SPX(size + 4, size + 12, (a) => {
      const cx = (size + 4) / 2;
      const hdl = a.mat('hpH', '#5e463a', 1);
      const cop = a.mat('hpC', '#d0743c', 1, { spec: 0.55, rim: 0.35 });
      a.box(cx - 1, 1, cx + 1, 10, IT, hdl);
      a.ell(cx, size / 2 + 9, size / 2, size / 2, IT, cop);
    }, (d) => {
      const cx = Math.floor((size + 4) / 2);
      d.px(cx - 2, 11, '#ffe0a8');
    }));
  }

  function kettleSpr() {
    return once('chef_v3_kettle', () => SPX(18, 16, (a) => {
      const hdl = a.mat('ktH', '#4e2c1a', 1);
      const cop = a.mat('ktC', '#d47c42', 1, { spec: 0.6, rim: 0.35 });
      a.tube([[5, 6, 1.1], [9, 2, 1.1], [13, 6, 1.1]], IT, hdl);
      a.tube([[13, 10, 1.3], [16.5, 6.5, 0.9]], IT, cop);
      a.ell(8.8, 10.2, 5.8, 4.4, IT, cop);
      a.box(7.8, 4.6, 10.0, 6.2, IT, hdl);
    }, (d) => {
      d.px(6, 7, '#ffe6b8'); d.px(7, 7, '#ffe6b8');
    }));
  }

  function diamondWallTile(mood) {
    return once('chef_v2_wall_' + mood.name, () => tile(24, 24, (P) => {
      P.r(0, 0, 24, 24, mood.tileA);
      // Warm terracotta-cream diamond check
      for (let dy = 0; dy < 12; dy++) {
        const hw = dy < 6 ? dy : 11 - dy;
        P.r(12 - hw, dy, hw * 2 + 1, 1, mood.tileB);
        P.r(12 - hw, dy + 12, hw * 2 + 1, 1, mood.tileC);
      }
      // Subtle grout dots & corners
      P.p(0, 0, mood.grout);
      P.p(12, 0, mood.grout);
      P.p(0, 12, mood.grout);
      P.p(12, 12, mood.grout);
      P.p(11, 5, '#fff8ec');
    }));
  }

  function floorTile(mood) {
    return once('chef_v2_floor_' + mood.name, () => tile(24, 16, (P) => {
      P.r(0, 0, 12, 8, mood.floorA);
      P.r(12, 0, 12, 8, mood.floorB);
      P.r(0, 8, 12, 8, mood.floorB);
      P.r(12, 8, 12, 8, mood.floorA);
      P.r(0, 0, 24, 1, mood.floorLine);
      P.r(0, 8, 24, 1, mood.floorLine);
    }));
  }

  // =====================================================================
  // Game Instance Factory
  // =====================================================================

  function Chef() {
    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const ch = tall ? cv.height : RH;
    const beamH = tall ? 62 : 44;
    const shelfY = tall ? 104 : 84;
    const abY = tall ? ch - 52 : 302;
    const counterY = abY - 26;
    const standTopY = counterY - 5;

    // Core state
    let moodIdx = 0;
    let level = 1;
    let served = 0;
    let need = 5;
    let flips = 0;
    let combo = 0;
    let dropped = 0;
    let coalsHit = 0;
    let heatSurge = 0;

    // Player state
    let px = 90;
    let prevX = 90;
    let targetX = 90;
    let vx = 0;
    let facing = 1;
    let stride = 0;
    let flipT = 0;
    let dashT = 0;
    let dashCd = 0;
    let serveSmileT = 0;
    let hurtFaceT = 0;
    let hatLagX = 0;
    let hatYOff = 0;
    let hatVy = 0;
    let chefSq = mkSpring();
    let lastPanX = 104;
    let lastPanY = abY - 24;

    // World entities
    let cakes = [];
    let toppings = [];
    let coals = [];
    let flyingServes = [];
    let steamPuffs = [];
    let stackCakes = []; // { topping, offX }
    let stackWobble = 0;
    let spawnT = 0.6;
    let toppingT = 2.0;
    let coalT = 4.5;
    let panSway = 0;
    let panSwayV = 0;
    let tipShown = false;

    // Input
    let ptrDown = false;
    let ptrStartX = 0;
    let ptrStartY = 0;
    let ptrStartT = 0;
    let ptrMoved = false;
    let holdLeft = false;
    let holdRight = false;

    function mood() {
      return MOODS[moodIdx % MOODS.length];
    }

    function hideTip() {
      if (!tipShown) return;
      tipShown = false;
      tip('');
    }

    function kickHangingPans(amount) {
      panSwayV += amount;
    }

    function computeNeed(L) {
      return 5 + Math.min(7, Math.floor((L - 1) * 1.2));
    }

    function spawnCake(xPos, yPos, stageVal, vyVal, vxVal) {
      const x = xPos !== undefined ? xPos : clamp(46 + Math.random() * 88, 38, 138);
      const y = yPos !== undefined ? yPos : beamH + 14;
      cakes.push({
        x,
        y,
        vx: vxVal !== undefined ? vxVal : (Math.random() - 0.5) * 38,
        vy: vyVal !== undefined ? vyVal : 18,
        stage: stageVal !== undefined ? stageVal : 0,
        flipAnim: 0,
        topping: null,
        flashT: 0,
        dropGrace: 0.25,
      });
    }

    function spawnTopping() {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const kinds = ['berry', 'honey', 'cream', 'butter'];
      toppings.push({
        kind: pick(kinds),
        x: dir > 0 ? -8 : RW + 8,
        y: beamH + 30 + Math.random() * 44,
        vx: dir * (24 + Math.random() * 14 + level * 1.4),
        phase: Math.random() * Math.PI * 2,
      });
    }

    function spawnCoal(xOpt) {
      const x = xOpt !== undefined ? xOpt : clamp(32 + Math.random() * 116, 28, 152);
      coals.push({
        x,
        y: beamH + 6,
        vx: (Math.random() - 0.5) * 26,
        vy: 38 + Math.random() * 24 + level * 3.5,
        emberT: 0,
      });
    }

    function triggerDash() {
      if (dashCd > 0) return;
      dashT = DASH_DUR;
      dashCd = DASH_CD;
      gSquish(chefSq, 1.24, 0.80);
      api.dust(px, abY - 2, '#fff4cc', 5);
      snd('whoosh');
    }

    function computeSkilletPos(fxDir, fT) {
      // Matches p.armR = [facing * 18, flipMy, 1] scaled by CHAR_SCALE
      let flipMy = -44;
      if (fT > 0) {
        const u = 1 - fT / FLIP_DUR; // 0 -> 1
        if (u < 0.22) {
          flipMy = -44 + (u / 0.22) * 10; // dip to -34
        } else if (u < 0.6) {
          flipMy = -34 - ((u - 0.22) / 0.38) * 32; // whip up to -66
        } else {
          flipMy = -66 + ((u - 0.6) / 0.4) * 22; // settle to -44
        }
      }
      const handRX = Math.round(px + fxDir * 18 * CHAR_SCALE);
      const handRY = Math.round(abY + flipMy * CHAR_SCALE);
      return {
        handRX,
        handRY,
        panX: handRX + fxDir * 16,
        panY: handRY - 1,
      };
    }

    function launchServe(c) {
      const targetStackY = standTopY - stackCakes.length * 4 - 2;
      flyingServes.push({
        sx: c.x,
        sy: c.y,
        dx: STAND_X,
        dy: targetStackY,
        t: 0,
        dur: 0.44,
        topping: c.topping,
      });
      serveSmileT = 0.85;
      snd('whoosh');
    }

    function finishServe(fs) {
      served++;
      stackCakes.push({
        topping: fs.topping,
        offX: (Math.random() - 0.5) * 2.2,
      });
      if (stackCakes.length > 10) stackCakes.shift();
      stackWobble = 1.0;

      const topY = standTopY - stackCakes.length * 4;
      api.hitStop(0.028);
      api.shake(1.6);
      api.stars(STAND_X, topY, '#ffe066', 7);
      api.ring(STAND_X, topY, 3, 18, '#ffd23a', 0.30, 0.4);
      api.popnum(STAND_X - 10, topY - 8, 'ДИНЬ! +1!', '#ffe468', 0.56);
      api.bonus(fs.topping ? 2 : 1, STAND_X, topY - 14);
      snd('coin');

      if (!M.quiet && typeof GAME !== 'undefined' && GAME.S && GAME.S.stats) {
        GAME.S.stats.pancakes = (GAME.S.stats.pancakes || 0) + 1;
      }

      api.prog(served / need);
      if (served >= need) {
        api.levelUp();
      }
    }

    const g = {
      snapY: 132,

      cheepsAnchor() {
        return { x: 138, y: Math.round(shelfY - 4) };
      },

      cheepsApply(ev) {
        hideTip();
        const ax = 138;
        const ay = Math.round(shelfY - 4);
        if (cakes.length > 0 && Math.random() < 0.55) {
          // Sneaky nudge sideways to one falling pancake (always fair)
          const c = cakes[0];
          c.vx = clamp(c.vx + (c.x < 90 ? 52 : -52), -95, 95);
          api.stars(c.x, c.y, '#ff9838', 5);
        } else {
          spawnCoal(clamp(ax - 12, 34, 142));
        }
        heatSurge = 2.0;
        kickHangingPans(18);
        api.ring(ax, ay, 3, 20, '#ff8838', 0.35, 0.45);
        snd('whoosh');
        return { pawTarget: { x: ax, y: ay } };
      },

      init(L) {
        level = L || 1;
        moodIdx = (level - 1) % MOODS.length;
        served = 0;
        need = computeNeed(level);
        flips = 0;
        combo = 0;
        dropped = 0;
        coalsHit = 0;
        heatSurge = 0;

        px = 90;
        prevX = 90;
        targetX = 90;
        vx = 0;
        facing = 1;
        stride = 0;
        flipT = 0;
        dashT = 0;
        dashCd = 0;
        serveSmileT = 0;
        hurtFaceT = 0;
        hatLagX = 0;
        hatYOff = 0;
        hatVy = 0;
        chefSq = mkSpring();

        cakes = [];
        toppings = [];
        coals = [];
        flyingServes = [];
        steamPuffs = [];
        stackCakes = [];
        stackWobble = 0;
        spawnT = 0.35;
        toppingT = 1.6;
        coalT = level >= 2 ? 3.2 : 5.2;
        panSway = 0;
        panSwayV = 0;
        ptrDown = false;
        holdLeft = false;
        holdRight = false;

        const sp = computeSkilletPos(facing, 0);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        api.prog(0);
        spawnCake(88, beamH + 34, 0, 12, 16);
        if (level === 1 && !M.quiet) {
          tipShown = true;
          tip('ВОДИ ПАЛЬЦЕМ!');
        }
      },

      onLevel(L) {
        level = L || (level + 1);
        moodIdx = (level - 1) % MOODS.length;
        served = 0;
        need = computeNeed(level);
        stackCakes = [];
        stackWobble = 0;
        api.prog(0);
        snd('star');
        api.popnum(90, beamH + 38, 'УРОВЕНЬ ' + level + '!', '#ffe468', 0.65);
        spawnT = 0.45;
      },

      demo() {
        moodIdx = 0;
        level = 2;
        px = 84;
        prevX = 84;
        targetX = 84;
        facing = 1;
        flipT = 0.14;
        serveSmileT = 1.0;
        const sp = computeSkilletPos(facing, flipT);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        cakes = [{
          x: sp.panX + 2,
          y: sp.panY - 46,
          vx: 14,
          vy: -88,
          stage: 2,
          flipAnim: 0.25,
          topping: 'berry',
          flashT: 0,
          dropGrace: 0,
        }];
        toppings = [
          { kind: 'berry', x: 64, y: beamH + 54, vx: 12, phase: 0.4 },
          { kind: 'honey', x: 124, y: beamH + 40, vx: -10, phase: 1.8 },
        ];
        coals = [];
        flyingServes = [];
        stackCakes = [
          { topping: 'honey', offX: 0 },
          { topping: 'berry', offX: 1 },
        ];
        stackWobble = 0.25;
      },

      update(dt) {
        dt = Math.min(dt, 0.05);
        if (dt <= 0) return;

        // Ambient kitchen motion
        panSwayV += (-panSway * 16 - panSwayV * 3.2) * dt;
        panSway += panSwayV * dt;
        if (stackWobble > 0) stackWobble = Math.max(0, stackWobble - dt * 1.4);
        if (heatSurge > 0) heatSurge = Math.max(0, heatSurge - dt);
        if (flipT > 0) flipT = Math.max(0, flipT - dt);
        if (dashT > 0) dashT = Math.max(0, dashT - dt);
        if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
        if (serveSmileT > 0) serveSmileT = Math.max(0, serveSmileT - dt);
        if (hurtFaceT > 0) hurtFaceT = Math.max(0, hurtFaceT - dt);

        // Hat secondary spring bounce
        hatVy += (-hatYOff * 120 - hatVy * 11) * dt;
        hatYOff += hatVy * dt;

        // Keyboard movement
        if (holdLeft) targetX = clamp(targetX - 190 * dt, MIN_X, MAX_X);
        if (holdRight) targetX = clamp(targetX + 190 * dt, MIN_X, MAX_X);

        // Silky-smooth instant 1-finger drag X response (<= 1 frame lag!)
        prevX = px;
        const maxSpeed = dashT > 0 ? 480 : 380;
        const diff = targetX - px;
        if (Math.abs(diff) <= maxSpeed * dt) {
          px = targetX;
        } else {
          px += Math.sign(diff) * maxSpeed * dt;
        }
        px = clamp(px, MIN_X, MAX_X);
        vx = (px - prevX) / dt;
        if (Math.abs(vx) > 8) {
          facing = vx > 0 ? 1 : -1;
          stride += Math.abs(vx) * dt * 0.085;
        } else {
          stride = 0;
        }
        hatLagX += (clamp(-vx * 0.012, -2.5, 2.5) - hatLagX) * Math.min(1, dt * 14);
        gSpring(chefSq, dt);

        const sp = computeSkilletPos(facing, flipT);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        // Spawn ambient kettle steam
        if (Math.random() < dt * 4.5) {
          steamPuffs.push({
            x: 36 + (Math.random() - 0.5) * 4,
            y: counterY - 12,
            vy: -14 - Math.random() * 10,
            life: 0.9 + Math.random() * 0.5,
            age: 0,
          });
        }
        for (let i = steamPuffs.length - 1; i >= 0; i--) {
          const s = steamPuffs[i];
          s.age += dt;
          s.y += s.vy * dt;
          s.x += Math.sin(s.age * 6 + i) * 6 * dt;
          if (s.age >= s.life) steamPuffs.splice(i, 1);
        }

        // Update flying serve arcs
        for (let i = flyingServes.length - 1; i >= 0; i--) {
          const fs = flyingServes[i];
          fs.t += dt;
          if (fs.t >= fs.dur) {
            flyingServes.splice(i, 1);
            if (!M.quiet) finishServe(fs);
          }
        }

        // Spawn pancakes (L3+ allows 2-pancake juggle waves!)
        const maxCakes = level >= 3 ? 2 : 1;
        if (!M.quiet && !api.over_ && (cakes.length + flyingServes.length) < maxCakes) {
          spawnT -= dt;
          if (spawnT <= 0) {
            const xNew = cakes.length > 0
              ? (cakes[0].x < 90 ? 116 + Math.random() * 22 : 42 + Math.random() * 22)
              : undefined;
            spawnCake(xNew, beamH + 12, 0, 14, (Math.random() - 0.5) * 34);
            spawnT = level >= 3 ? 2.1 : 1.15;
          }
        }

        // Spawn floating toppings
        if (!M.quiet && !api.over_) {
          toppingT -= dt;
          if (toppingT <= 0 && toppings.length < 2) {
            spawnTopping();
            toppingT = 2.6 + Math.random() * 2.2;
          }
        }
        for (let i = toppings.length - 1; i >= 0; i--) {
          const tp = toppings[i];
          tp.x += tp.vx * dt;
          tp.phase += dt * 4.5;
          if (tp.x < -18 || tp.x > RW + 18) toppings.splice(i, 1);
        }

        // Spawn glowing red-black burnt charcoal hazards
        if (!M.quiet && !api.over_) {
          coalT -= dt;
          if (coalT <= 0 && coals.length < (level >= 4 ? 2 : 1)) {
            spawnCoal();
            coalT = Math.max(2.6, 6.2 - level * 0.55) + Math.random() * 1.4;
          }
        }

        // Fixed sub-steps for crisp 60Hz/120Hz dt-invariant physics
        let rem = dt;
        const speedMult = heatSurge > 0 ? 1.15 : 1.0;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          // Pancakes
          for (let i = cakes.length - 1; i >= 0; i--) {
            const c = cakes[i];
            if (c.dropGrace > 0) c.dropGrace = Math.max(0, c.dropGrace - h);
            if (c.flashT > 0) c.flashT = Math.max(0, c.flashT - h);

            const prevY = c.y;
            c.vy += GRAVITY * speedMult * h;
            c.x += c.vx * h;
            c.y += c.vy * h;

            if (c.flipAnim > 0) {
              c.flipAnim = Math.max(0, c.flipAnim - h * 2.2);
            }

            // Gentle wall bounces keeping pancakes in the kitchen playfield
            if (c.x < 16 + CAKE_HW) {
              c.x = 16 + CAKE_HW;
              c.vx = Math.abs(c.vx) * 0.78;
            }
            if (c.x > RW - 18 - CAKE_HW) {
              c.x = RW - 18 - CAKE_HW;
              c.vx = -Math.abs(c.vx) * 0.78;
            }
            if (c.y < beamH + 8) {
              c.y = beamH + 8;
              if (c.vy < 0) c.vy = Math.abs(c.vy) * 0.45;
            }

            // Collect floating toppings mid-air!
            if (!M.quiet) {
              for (let j = toppings.length - 1; j >= 0; j--) {
                const tp = toppings[j];
                const ty = tp.y + Math.sin(tp.phase) * 3.5;
                if (Math.abs(c.x - tp.x) <= CAKE_HW + 6 && Math.abs(c.y - ty) <= 10) {
                  c.topping = tp.kind;
                  combo++;
                  const lblMap = {
                    berry: '+ЯГОДА!',
                    honey: '+МЁД!',
                    cream: '+КРЕМ!',
                    butter: '+МАСЛО!',
                  };
                  const colMap = {
                    berry: '#ff6c84',
                    honey: '#ffd44c',
                    cream: '#ffffff',
                    butter: '#fff088',
                  };
                  api.stars(tp.x, ty, colMap[tp.kind], 6);
                  api.popnum(tp.x, ty - 6, combo > 1 ? lblMap[tp.kind] + ' ×' + combo : lblMap[tp.kind], colMap[tp.kind], 0.52);
                  api.bonus(1, tp.x, ty - 12);
                  snd('star');
                  toppings.splice(j, 1);
                }
              }
            }

            // Check skillet catch (automatic athletic wrist-flick toss!)
            if (c.vy > 0 && prevY <= lastPanY + 5 && c.y >= lastPanY - 2) {
              if (Math.abs(c.x - lastPanX) <= SKILLET_HW + 6) {
                if (c.stage >= 2) {
                  // 3rd catch serves the golden masterpiece to the porcelain stand!
                  c.y = lastPanY - 2;
                  flipT = FLIP_DUR;
                  gSquish(chefSq, 1.20, 0.82);
                  hatVy -= 42;
                  kickHangingPans(12);
                  api.dust(c.x, lastPanY - 2, '#fff4b8', 5);
                  cakes.splice(i, 1);
                  if (!M.quiet) launchServe(c);
                  continue;
                }

                // Auto-flip & sear!
                c.stage = Math.min(2, c.stage + 1);
                c.y = lastPanY - 2;
                const aim = clamp((c.x - lastPanX) / SKILLET_HW, -1, 1);
                c.vx = aim * 92 + clamp(vx * 0.22, -26, 26);
                c.vy = (dashT > 0 ? HIGH_FLIP_VY : BASE_FLIP_VY) - Math.random() * 14;
                c.flipAnim = 1.0;
                c.flashT = 0.06;
                flips++;
                flipT = FLIP_DUR;
                gSquish(chefSq, 1.18, 0.83);
                hatVy -= 36;
                kickHangingPans(10);
                api.hitStop(0.024);
                api.dust(c.x, lastPanY - 1, '#fff0b8', 5);
                api.stars(c.x, lastPanY - 4, c.stage === 2 ? '#ffe058' : '#ffb848', 4);
                snd(c.stage === 2 ? 'bounce' : 'pop');
                if (c.stage === 2 && !M.quiet) {
                  api.popnum(c.x, lastPanY - 16, 'ЗОЛОТО!', '#ffe468', 0.45);
                }
                continue;
              }
            }

            // Floor drop = hurt!
            if (c.y >= abY + 4 && c.dropGrace <= 0) {
              cakes.splice(i, 1);
              if (!M.quiet) {
                dropped++;
                combo = 0;
                hurtFaceT = 0.8;
                api.dust(c.x, abY - 2, '#f0d8a8', 7);
                api.shake(3.0);
                snd('thud');
                if (api.hurt()) return;
              }
            }
          }

          // Burning red-black coals
          for (let i = coals.length - 1; i >= 0; i--) {
            const cl = coals[i];
            const prevY = cl.y;
            cl.vy += 120 * h;
            cl.x += cl.vx * h;
            cl.y += cl.vy * h;
            cl.emberT += h;
            if (cl.emberT > 0.14) {
              cl.emberT = 0;
              api.dust(cl.x, cl.y - 4, '#ff6828', 1);
            }

            // Catching a coal on skillet hurts!
            if (cl.vy > 0 && prevY <= lastPanY + 4 && cl.y >= lastPanY - 2) {
              if (Math.abs(cl.x - lastPanX) <= SKILLET_HW + 2) {
                coals.splice(i, 1);
                if (!M.quiet) {
                  coalsHit++;
                  combo = 0;
                  hurtFaceT = 0.9;
                  api.dust(cl.x, lastPanY - 2, '#3a2222', 8);
                  api.stars(cl.x, lastPanY - 4, '#ff4828', 6);
                  api.hitStop(0.04);
                  api.shake(3.5);
                  snd('thud');
                  if (api.hurt()) return;
                }
                continue;
              }
            }

            if (cl.y >= abY + 6) {
              coals.splice(i, 1);
              api.dust(cl.x, abY - 2, '#5a3a36', 4);
            }
          }
        }
      },

      render(ctx, P) {
        const m = mood();
        const t = M.gT || 0;

        // 1) Rich Terracotta-Cream Diamond-Check Backsplash Wall
        const wt = diamondWallTile(m);
        for (let ty = beamH; ty < counterY; ty += 24) {
          for (let tx = 0; tx < RW; tx += 24) {
            ctx.drawImage(wt, tx, ty);
          }
        }

        // Subtle warm wall depth shading below beam
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, beamH, RW, 6);

        // 2) Arched Bistro Window with Sky, Clouds/Stars & Swaying Palm Leaves
        const wx = 58;
        const ww = 64;
        const wy = beamH + 14;
        const wh = 68;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(wx, wy + wh);
        ctx.lineTo(wx, wy + 22);
        ctx.arc(wx + ww / 2, wy + 22, ww / 2, Math.PI, 0, false);
        ctx.lineTo(wx + ww, wy + wh);
        ctx.closePath();
        ctx.clip();
        mgSkyBand(P, wy - 10, wy + wh, m.sky);
        if (m.night) {
          // Twinkling stars + crescent moon
          P.p(wx + 12, wy + 16, '#fff8c8');
          P.p(wx + 48, wy + 12, '#ffffff');
          P.p(wx + 24, wy + 28, '#e8f0ff');
          P.p(wx + 52, wy + 34, '#fff8c8');
          P.r(wx + 38, wy + 14, 8, 8, '#fff4b8');
          P.r(wx + 41, wy + 13, 7, 7, m.sky[0]);
        } else {
          // Gentle drifting pixel clouds
          const cx1 = wx + ((t * 5) % (ww + 24)) - 12;
          P.r(Math.round(cx1), wy + 16, 18, 6, m.cloudCol);
          P.r(Math.round(cx1 + 4), wy + 12, 10, 4, m.cloudCol);
          const cx2 = wx + (((t * 3.5) + 34) % (ww + 24)) - 12;
          P.r(Math.round(cx2), wy + 32, 14, 5, m.cloudCol);
        }
        // Swaying tropical palm leaves framing the window
        const sway = Math.round(Math.sin(t * 2.1) * 2);
        P.r(wx - 2, wy + 44 + sway, 14, 5, m.leafA);
        P.r(wx + 4, wy + 40 + sway, 10, 4, m.leafB);
        P.r(wx + ww - 12, wy + 36 - sway, 14, 5, m.leafA);
        P.r(wx + ww - 15, wy + 32 - sway, 10, 4, m.leafB);
        ctx.restore();

        // Window frame & mullions
        ctx.strokeStyle = m.windowFrame;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx, wy + wh);
        ctx.lineTo(wx, wy + 22);
        ctx.arc(wx + ww / 2, wy + 22, ww / 2, Math.PI, 0, false);
        ctx.lineTo(wx + ww, wy + wh);
        ctx.stroke();
        P.r(wx + ww / 2 - 1, wy - 8, 2, wh + 8, m.windowFrame);
        P.r(wx, wy + 36, ww, 2, m.windowFrame);
        P.r(wx - 4, wy + wh, ww + 8, 4, m.windowFrame);
        P.r(wx - 3, wy + wh, ww + 6, 1, m.windowHi);

        // Morning/sunset angled window rays
        if (!m.night && drawSunRays) {
          drawSunRays(ctx, ch, t, m.rayCol, m.rayA);
        }

        // 3) Timber Ceiling Beam & 2 Hanging Copper Pendant Lamps
        P.r(0, 0, RW, beamH, m.beam);
        for (let bx = 0; bx < RW; bx += 36) {
          P.r(bx, 0, 1, beamH, m.beamDk);
        }
        P.r(0, beamH - 6, RW, 6, m.beamHi);
        P.r(0, beamH - 2, RW, 2, m.beamDk);

        const lampXs = [40, 140];
        for (let i = 0; i < lampXs.length; i++) {
          const lx = lampXs[i];
          const ly = beamH + 10;
          // Cord
          P.r(lx, beamH - 2, 1, 9, '#1e1612');
          // Copper dome shade
          P.r(lx - 8, ly - 3, 16, 4, '#b86234');
          P.r(lx - 6, ly - 5, 12, 3, '#e08e52');
          P.r(lx - 3, ly - 6, 6, 2, '#f8be80');
          // Glowing warm bulb
          P.r(lx - 2, ly + 1, 4, 2, '#fff8c4');
          // Warm diffuse light cones
          mgDiffuse(ctx, lx, ly + 12, 32, 26, m.lampGlow, m.lampA);
          mgDiffuse(ctx, lx, ly + 52, 42, 46, m.lampGlow, m.lampA * 0.45);
        }

        // 4) Flanking Wooden Bistro Shelves (berry jars, honey pots, hanging pans)
        // Left shelf
        P.r(6, shelfY, 44, 4, m.shelf);
        P.r(6, shelfY, 44, 1, m.shelfHi);
        P.r(6, shelfY + 4, 44, 2, m.shelfDk);
        ctx.drawImage(jarSpr('berry'), 10, shelfY - 13);
        ctx.drawImage(jarSpr('honey'), 23, shelfY - 13);
        ctx.drawImage(jarSpr('herb'), 36, shelfY - 13);

        // Right shelf
        P.r(130, shelfY, 44, 4, m.shelf);
        P.r(130, shelfY, 44, 1, m.shelfHi);
        P.r(130, shelfY + 4, 44, 2, m.shelfDk);
        ctx.drawImage(jarSpr('honey'), 134, shelfY - 13);
        ctx.drawImage(jarSpr('berry'), 147, shelfY - 13);

        // Hanging gleaming copper pans (gently sway!)
        const sw = Math.round(panSway);
        ctx.drawImage(hangingPanSpr(12), 14 + sw, shelfY + 5);
        ctx.drawImage(hangingPanSpr(10), 32 - sw, shelfY + 6);
        ctx.drawImage(hangingPanSpr(12), 138 + sw, shelfY + 5);

        // 5) Mid-Background Retro Bistro Stove & Oak Cabinetry (BEHIND Abibyan!)
        // Left & right oak cabinets
        P.r(0, counterY, RW, abY - counterY + 2, m.cab);
        for (let cx = 6; cx < RW; cx += 34) {
          P.r(cx, counterY + 6, 26, abY - counterY - 8, m.cabDk);
          P.r(cx + 1, counterY + 7, 24, abY - counterY - 10, m.cab);
          P.r(cx + 1, counterY + 7, 24, 1, m.cabHi);
          P.r(cx + 18, counterY + 12, 2, 2, '#f0c468');
        }
        // Central retro range stove
        const stL = 48;
        const stW = 84;
        P.r(stL, counterY + 1, stW, abY - counterY, m.stove);
        P.r(stL, counterY + 1, stW, 2, m.stoveHi);
        P.r(stL + 10, counterY + 9, stW - 20, abY - counterY - 11, m.stoveDk);
        // Shimmering cozy oven window glow
        const ovenFlick = 0.20 + Math.sin(t * 7) * 0.04;
        P.r(stL + 16, counterY + 13, stW - 32, 9, '#5e2816');
        mgDiffuse(ctx, stL + stW / 2, counterY + 17, 26, 8, '#ff9838', ovenFlick);
        // Oven handle
        P.r(stL + 14, counterY + 9, stW - 28, 2, '#d8c8b0');
        // Blue stove gas flames
        for (let bi = 0; bi < 3; bi++) {
          const bx = stL + 18 + bi * 24;
          const fl = Math.round(Math.sin(t * 14 + bi * 2) * 1);
          P.r(bx - 5, counterY - 1, 10, 2, '#1e222a');
          P.r(bx - 3, counterY - 3 - fl, 6, 2 + fl, '#4caeff');
          P.r(bx - 1, counterY - 2, 2, 2, '#b8e8ff');
        }
        // Countertop slab across sides
        P.r(0, counterY - 2, stL + 2, 4, m.counter);
        P.r(0, counterY - 2, stL + 2, 1, m.counterHi);
        P.r(stL + stW - 2, counterY - 2, RW - (stL + stW) + 2, 4, m.counter);
        P.r(stL + stW - 2, counterY - 2, RW - (stL + stW) + 2, 1, m.counterHi);

        // Steaming copper kettle on left counter
        ctx.drawImage(kettleSpr(), 20, counterY - 16);
        for (let i = 0; i < steamPuffs.length; i++) {
          const s = steamPuffs[i];
          const a = (1 - s.age / s.life) * 0.48;
          ctx.fillStyle = 'rgba(255,252,244,' + a.toFixed(2) + ')';
          const sz = s.age < 0.4 ? 2 : 3;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
        }

        // 6) Foreground Warm Checkered Floor (clean thumb-drag zone below feet!)
        const ft = floorTile(m);
        for (let ty = abY - 4; ty < ch + 16; ty += 16) {
          for (let tx = 0; tx < RW; tx += 24) {
            ctx.drawImage(ft, tx, ty);
          }
        }
        P.r(0, abY - 4, RW, 2, m.floorLine);

        // 7) Right-side Porcelain Serving Cake Stand with REAL Growing Golden Stack!
        P.r(STAND_X - 3, counterY - 6, 6, 4, '#f0ebe2');
        P.r(STAND_X - 8, counterY - 3, 16, 2, '#d8d0c4');
        P.r(STAND_X - 14, standTopY, 28, 3, '#fffaf2');
        P.r(STAND_X - 12, standTopY + 2, 24, 1, '#c8beb0');
        for (let i = 0; i < stackCakes.length; i++) {
          const sc = stackCakes[i];
          const wob = Math.round(Math.sin(t * 14 + i * 0.7) * stackWobble * 1.4);
          const sy = standTopY - 6 - i * 4;
          const spr = pancakeSpr(2, 0);
          ctx.drawImage(spr, Math.round(STAND_X - spr.width / 2 + sc.offX + wob), Math.round(sy));
          if (i === stackCakes.length - 1 && sc.topping) {
            const tp = toppingSpr(sc.topping);
            ctx.drawImage(tp, Math.round(STAND_X - tp.width / 2 + wob), Math.round(sy - 5));
          }
        }

        // 8) Landing Shadow / Chevron Markers on the Skillet Plane for Readability
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          if (c.vy > 0 && c.y < lastPanY - 12) {
            const dist = clamp(1 - (lastPanY - c.y) / 140, 0.25, 0.9);
            const col = c.stage >= 2 ? '#ffe066' : '#fff0c8';
            ctx.fillStyle = col;
            ctx.globalAlpha = dist * 0.65;
            ctx.fillRect(Math.round(c.x - 4), Math.round(lastPanY + 1), 8, 2);
            ctx.fillRect(Math.round(c.x - 2), Math.round(lastPanY + 3), 4, 1);
            ctx.globalAlpha = 1;
          }
        }

        // 9) Abibyan Soft Floor Contact Shadow
        mgDiffuse(ctx, Math.round(px), Math.round(abY + 1), 16, 4, '#2a160c', 0.42);

        // 10) Abibyan Physical Chef Embodiment (s = 0.52)
        const moving = Math.abs(vx) > 8;
        const bob = Math.sin(t * 6) * 1.2;
        const lowestCake = cakes.length > 0
          ? cakes.reduce((a, b) => (a.y > b.y ? a : b), cakes[0])
          : null;
        const lookX = lowestCake ? clamp((lowestCake.x - px) / 55, -1, 1) : 0;

        let flipMy = -44;
        if (flipT > 0) {
          const u = 1 - flipT / FLIP_DUR;
          if (u < 0.22) flipMy = -44 + (u / 0.22) * 10;
          else if (u < 0.6) flipMy = -34 - ((u - 0.22) / 0.38) * 32;
          else flipMy = -66 + ((u - 0.6) / 0.4) * 22;
        }

        let expr = 'normal';
        if (api.over_ || hurtFaceT > 0) expr = 'dizzy';
        else if (serveSmileT > 0) expr = 'happy';
        else if (cakes.length >= 2) expr = 'wow';

        const p = {
          s: CHAR_SCALE,
          legs: moving ? 'rn' + (Math.floor(stride) % 6) : 'stand',
          wdir: facing,
          hx: clamp(vx * 0.015, -3.5, 3.5),
          ear: moving ? Math.sin(stride * 2.2) * 2.5 : Math.sin(t * 3) * 0.6,
          look: [lookX, -1],
          expr,
          armR: [facing * 20, flipMy, 1],
          armL: [-facing * 24, -42 + bob, 1],
          sq: chefSq,
        };
        const sprM = drawM(ctx, p, Math.round(px), Math.round(abY), chefSq);

        // Pleated white Chef Toque Hat anchored strictly to sprM.head
        if (sprM && sprM.head) {
          const hatX = Math.round(px + sprM.head.x + hatLagX);
          const hatY = Math.round(abY + sprM.head.y - sprM.head.ry + 2 + hatYOff);
          ctx.drawImage(chefHatSpr(), hatX - 9, hatY - 12);
        }

        // Wooden butter spatula welded strictly to sprM.handL
        if (sprM && sprM.handL) {
          const lx = Math.round(px + sprM.handL.x);
          const ly = Math.round(abY + sprM.handL.y);
          drawFlipped(ctx, spatulaSpr(), lx, ly, 3, 11, facing < 0);
        }

        // Cast-iron skillet welded strictly to sprM.handR + 3x3 skin paw-knuckle cap
        if (sprM && sprM.handR) {
          const rx = Math.round(px + sprM.handR.x);
          const ry = Math.round(abY + sprM.handR.y);
          drawFlipped(ctx, skilletSpr(), rx, ry, 2, 8, facing < 0);
          P.r(rx - 1, ry - 1, 3, 3, '#d49a6a');
          P.p(rx - 1, ry - 1, '#ecc092');
        }

        // 11) Floating Glowing Toppings
        for (let i = 0; i < toppings.length; i++) {
          const tp = toppings[i];
          const ty = Math.round(tp.y + Math.sin(tp.phase) * 3.5);
          const glowCol = tp.kind === 'berry' ? '#ff6478' : '#ffe066';
          mgDiffuse(ctx, Math.round(tp.x), ty, 11, 11, glowCol, 0.28);
          const spT = toppingSpr(tp.kind);
          ctx.drawImage(spT, Math.round(tp.x - spT.width / 2), Math.round(ty - spT.height / 2));
        }

        // 12) Airborne Sizzling Round Pancakes
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          let frame = 0;
          if (c.flipAnim > 0) {
            frame = Math.min(3, Math.floor((1 - c.flipAnim) * 4));
          } else if (c.vy < -60) {
            frame = 3;
          }
          if (c.stage >= 2) {
            mgDiffuse(ctx, Math.round(c.x), Math.round(c.y), 16, 12, '#ffe058', 0.34);
          }
          const cSpr = pancakeSpr(c.stage, frame);
          ctx.drawImage(cSpr, Math.round(c.x - cSpr.width / 2), Math.round(c.y - cSpr.height / 2));
          if (c.topping && frame === 0) {
            const tp = toppingSpr(c.topping);
            ctx.drawImage(tp, Math.round(c.x - tp.width / 2), Math.round(c.y - 10));
          }
          if (c.stage >= 2 && (Math.floor(t * 8) + i) % 2 === 0) {
            P.p(Math.round(c.x - 8), Math.round(c.y - 6), '#fff8b8');
            P.p(Math.round(c.x + 8), Math.round(c.y - 5), '#ffe058');
          }
        }

        // 13) Glowing Red-Black Burnt Charcoal Hazards
        for (let i = 0; i < coals.length; i++) {
          const cl = coals[i];
          mgDiffuse(ctx, Math.round(cl.x), Math.round(cl.y), 11, 11, '#ff4824', 0.34);
          const hs = hazardSpr();
          ctx.drawImage(hs, Math.round(cl.x - hs.width / 2), Math.round(cl.y - hs.height / 2));
        }

        // 14) Parabolic Serve Arcs to the Porcelain Pancake Stack
        for (let i = 0; i < flyingServes.length; i++) {
          const fs = flyingServes[i];
          const u = clamp(fs.t / fs.dur, 0, 1);
          const fxPos = Math.round(fs.sx + (fs.dx - fs.sx) * u);
          const fyPos = Math.round(fs.sy + (fs.dy - fs.sy) * u - Math.sin(u * Math.PI) * 58);
          const fSpr = pancakeSpr(2, u < 0.25 ? 0 : u < 0.5 ? 1 : u < 0.75 ? 2 : 3);
          ctx.drawImage(fSpr, Math.round(fxPos - fSpr.width / 2), Math.round(fyPos - fSpr.height / 2));
          if (fs.topping) {
            const tp = toppingSpr(fs.topping);
            ctx.drawImage(tp, Math.round(fxPos - tp.width / 2), Math.round(fyPos - 9));
          }
          if ((Math.floor(t * 16) + i) % 2 === 0) {
            P.p(fxPos - 5, fyPos + 2, '#ffe880');
          }
        }
      },

      down(x, y) {
        hideTip();
        ptrDown = true;
        ptrStartX = x;
        ptrStartY = y;
        ptrStartT = M.gT || 0;
        ptrMoved = false;
        targetX = clamp(x, MIN_X, MAX_X);
      },

      move(x) {
        if (!ptrDown) return;
        targetX = clamp(x, MIN_X, MAX_X);
        if (Math.abs(x - ptrStartX) > 10) ptrMoved = true;
      },

      up() {
        if (!ptrDown) return;
        const dtTap = (M.gT || 0) - ptrStartT;
        if (!ptrMoved && dtTap < 0.24) {
          triggerDash();
        }
        ptrDown = false;
      },

      secondTap() {
        triggerDash();
      },

      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') holdLeft = d;
        if (k === 'ArrowRight' || k === 'KeyD') holdRight = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          triggerDash();
        }
      },

      st: () => ({
        x: Math.round(px),
        served,
        need,
        cakes: cakes.length,
        flips,
        combo,
        dropped,
        coalsHit,
        heatSurge: +heatSurge.toFixed(2),
      }),
    };

    return g;
  }

  return Chef;
});
