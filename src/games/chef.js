'use strict';
MINI.register('chef', (M) => {
  const {
    RW, RH, pick, rnd, clamp, fx, once, SPX, IT, snd, tip, flt,
    easeOf, mp, drawM, mkSpring, gSpring, gSquish, pxText,
    mgSkyBand, mgDiffuse, drawSunRays, tile, api
  } = M;

  // =====================================================================
  // «Блинный шеф» v142 — Moody 3-Light Bistro Pancake Juggle
  // Pure 1-finger drag X + right-side Flambé/Dash rune button!
  // Catch sizzling lacy butter pancakes, complete illustrated Order Rail
  // tickets for Chef Fever, nail center sweet-spot crits, and vaporize
  // falling burnt coals with Flambé updraft bursts.
  // =====================================================================

  const MIN_X = 26;
  const MAX_X = 154;
  const STAND_X = 160;
  const SKILLET_HW = 16;
  const SWEET_SPOT_HW = 6;
  const CAKE_HW = 11;
  const GRAVITY = 385;
  const BASE_FLIP_VY = -246;
  const HIGH_FLIP_VY = -268;
  const CHAR_SCALE = 0.52;
  const FLIP_DUR = 0.26;
  const DASH_DUR = 0.24;
  const DASH_CD = 0.72;
  const COAL_TELEGRAPH = 0.75;
  const FEVER_DUR = 7.0;

  const TOPPING_KINDS = ['berry', 'honey', 'cream', 'butter'];

  // Moody 3-light bistro evening palettes (>3:1 figure/ground contrast)
  const MOODS = [
    { // 0: Golden Dawn Espresso Bistro
      name: 'morning',
      sky: ['#1e385c', '#36547e', '#6c6882', '#be7e58', '#f0b874'],
      wallTop: '#4a261e',
      wallBot: '#381c16',
      tileA: '#3e231c',
      tileB: '#4e2c22',
      tileC: '#331b15',
      grout: '#20100c',
      wainscot: '#2c1812',
      wainscotHi: '#5a3222',
      wainscotDk: '#1a0c08',
      beam: '#26140e',
      beamHi: '#48281c',
      beamDk: '#120804',
      shelf: '#46261a',
      shelfHi: '#74422a',
      shelfDk: '#24120c',
      cab: '#3c2016',
      cabHi: '#5c3424',
      cabDk: '#20100a',
      counter: '#5e5652',
      counterHi: '#8a827c',
      counterDk: '#322c2a',
      stove: '#242832',
      stoveHi: '#485062',
      stoveDk: '#12141a',
      floorA: '#3a241e',
      floorB: '#261614',
      floorLine: '#140a08',
      rayCol: '#ffdc96',
      rayA: 0.08,
      lampGlow: '#ffd470',
      lampA: 0.34,
      windowFrame: '#24120c',
      windowHi: '#5a3424',
      leafA: '#1c3e26',
      leafB: '#2e6238',
      cloudCol: '#d8a684',
      railCol: '#c8923a',
      railHi: '#f4c872',
      night: false,
    },
    { // 1: Candlelit Roasted Honey Cafe
      name: 'honey',
      sky: ['#1c2848', '#2f3d62', '#644a56', '#aa6842', '#e8a856'],
      wallTop: '#422818',
      wallBot: '#301c10',
      tileA: '#3a2616',
      tileB: '#4c321c',
      tileC: '#2e1d10',
      grout: '#1c1008',
      wainscot: '#26160c',
      wainscotHi: '#52321e',
      wainscotDk: '#140a04',
      beam: '#22120a',
      beamHi: '#422616',
      beamDk: '#100804',
      shelf: '#422412',
      shelfHi: '#704024',
      shelfDk: '#201008',
      cab: '#381e10',
      cabHi: '#58321c',
      cabDk: '#1c0e06',
      counter: '#62564a',
      counterHi: '#8e7e6c',
      counterDk: '#342c24',
      stove: '#24222c',
      stoveHi: '#464254',
      stoveDk: '#121016',
      floorA: '#382214',
      floorB: '#22140c',
      floorLine: '#120804',
      rayCol: '#ffc868',
      rayA: 0.09,
      lampGlow: '#ffc450',
      lampA: 0.38,
      windowFrame: '#221208',
      windowHi: '#58321a',
      leafA: '#20381e',
      leafB: '#34582a',
      cloudCol: '#d89c6a',
      railCol: '#cc8e32',
      railHi: '#f8cc70',
      night: false,
    },
    { // 2: Deep Burgundy Sunset Bistro
      name: 'sunset',
      sky: ['#1e1836', '#3c2448', '#74324c', '#b44c44', '#e88854'],
      wallTop: '#421c24',
      wallBot: '#30141c',
      tileA: '#3a1a22',
      tileB: '#4e242e',
      tileC: '#2c1218',
      grout: '#1a080c',
      wainscot: '#241014',
      wainscotHi: '#50242c',
      wainscotDk: '#120608',
      beam: '#200e12',
      beamHi: '#401e24',
      beamDk: '#0e0406',
      shelf: '#3e1c1a',
      shelfHi: '#6a342e',
      shelfDk: '#1e0c0a',
      cab: '#341816',
      cabHi: '#542824',
      cabDk: '#180a08',
      counter: '#584e50',
      counterHi: '#827476',
      counterDk: '#2e2628',
      stove: '#221e28',
      stoveHi: '#443c4e',
      stoveDk: '#100e14',
      floorA: '#361c20',
      floorB: '#221014',
      floorLine: '#100608',
      rayCol: '#ffaa70',
      rayA: 0.08,
      lampGlow: '#ffbc5e',
      lampA: 0.42,
      windowFrame: '#1e0e12',
      windowHi: '#52282a',
      leafA: '#1c2e24',
      leafB: '#2c4836',
      cloudCol: '#d47c6e',
      railCol: '#c68a38',
      railHi: '#f4c878',
      night: false,
    },
    { // 3: Indigo-Espresso Midnight Brass Kitchen
      name: 'midnight',
      sky: ['#080e20', '#101c3a', '#182a54', '#223a6c', '#2e4e82'],
      wallTop: '#1e2234',
      wallBot: '#161826',
      tileA: '#1c2032',
      tileB: '#262c42',
      tileC: '#151828',
      grout: '#0c0e18',
      wainscot: '#16141e',
      wainscotHi: '#342c3c',
      wainscotDk: '#0a080e',
      beam: '#181012',
      beamHi: '#322024',
      beamDk: '#0a0608',
      shelf: '#2e1e1a',
      shelfHi: '#54362c',
      shelfDk: '#140c0a',
      cab: '#241a1e',
      cabHi: '#3e2c32',
      cabDk: '#100a0c',
      counter: '#464a54',
      counterHi: '#6c7280',
      counterDk: '#24262c',
      stove: '#181a24',
      stoveHi: '#343a4a',
      stoveDk: '#0c0e14',
      floorA: '#24222c',
      floorB: '#16141c',
      floorLine: '#0a080e',
      rayCol: '#ffe090',
      rayA: 0.04,
      lampGlow: '#ffcf6a',
      lampA: 0.46,
      windowFrame: '#161012',
      windowHi: '#3a2628',
      leafA: '#12241c',
      leafB: '#1e3c2c',
      cloudCol: '#384c74',
      railCol: '#c08c38',
      railHi: '#f4ca74',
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
      a.ell(9.5, 4.8, 6.2, 4.2, IT, wht);
      a.ell(4.8, 6.0, 3.6, 3.1, IT, wht);
      a.ell(14.2, 6.0, 3.6, 3.1, IT, wht);
      a.ell(9.5, 8.2, 6.4, 2.8, IT, shd);
      a.rbox(4, 9.5, 15, 14, 1.4, IT, wht);
    }, (d) => {
      d.hline(5, 13, 12, '#d2c8ba');
      for (let y = 4; y <= 9; y++) {
        d.px(6, y, '#d2c8ba');
        d.px(9, y, '#d2c8ba');
        d.px(12, y, '#d2c8ba');
      }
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
      const rim = a.mat('skR', '#5a6274', 1, { spec: 0.55 });
      const wood = a.mat('skW', '#a86c40', 1, { spec: 0.25 });
      const cop = a.mat('skC', '#d8904a', 1, { spec: 0.65 });
      a.tube([[1, 8, 1.5], [10, 7.5, 1.6]], IT, iron);
      a.tube([[1, 8, 1.2], [5, 7.8, 1.3]], IT, wood);
      a.ell(19.5, 7.5, 10.2, 4.2, IT, iron);
      a.ell(19.5, 6.2, 8.6, 2.5, IT, rim);
      a.box(9, 6, 12, 9, IT, cop);
    }, (d) => {
      d.px(13, 4, '#98a0b8'); d.px(14, 4, '#b0b8ce'); d.px(15, 4, '#98a0b8');
      d.px(23, 4, '#8890a4'); d.px(10, 6, '#f8cc82');
      d.px(2, 7, '#d49860'); d.px(3, 7, '#d49860');
    }));
  }

  function spatulaSpr() {
    return once('chef_v3_spatula', () => SPX(14, 16, (a) => {
      const hdl = a.mat('spH', '#9e683e', 1, { spec: 0.2 });
      const bld = a.mat('spB', '#e0a466', 1, { spec: 0.3 });
      a.tube([[3, 11, 1.3], [7, 5, 1.2]], IT, hdl);
      a.rbox(5, 1, 12, 6, 1.2, IT, bld);
    }, (d) => {
      for (let y = 2; y <= 4; y++) { d.px(6, y, '#6e4220'); d.px(9, y, '#6e4220'); }
      d.px(6, 1, '#f8d89e'); d.px(7, 1, '#f8d89e'); d.px(10, 1, '#f8d89e');
    }));
  }

  // Lush golden lacy butter pancakes: 3 cook stages × 4 flip frames
  function pancakeSpr(stage, frame) {
    const k = 'chef_v5_cake_' + stage + '_' + frame;
    return once(k, () => SPX(24, 16, (a) => {
      const topCols = ['#fff8dc', '#ffe278', '#ffc844'];
      const midCols = ['#f6dc9c', '#f2b644', '#e49222'];
      const rimCols = ['#d4aa5e', '#c0741e', '#9e5210'];
      const top = a.mat('pk5T' + stage, topCols[stage], 1, { spec: 0.3, rim: 0.35 });
      const mid = a.mat('pk5M' + stage, midCols[stage], 1);
      const rim = a.mat('pk5R' + stage, rimCols[stage], 1);
      const butter = a.mat('pk5B', '#fff6a4', 1, { spec: 0.65 });
      const syrup = a.mat('pk5S', '#ee9c22', 1, { spec: 0.55 });

      if (frame === 0) {
        a.ell(12, 10.0, 10.0, 3.8, IT, rim);
        a.ell(12, 8.2, 9.7, 3.6, IT, mid);
        a.ell(12, 7.1, 9.0, 3.0, IT, top);
        if (stage === 2) {
          a.ell(12, 7.0, 7.4, 2.3, IT, syrup);
          a.rbox(9.2, 3.5, 14.8, 6.8, 0.9, IT, butter);
        }
      } else if (frame === 1) {
        a.ell(12, 8.7, 9.4, 2.6, IT, rim);
        a.ell(12, 7.4, 8.9, 2.2, IT, mid);
        a.ell(12, 6.7, 8.0, 1.6, IT, top);
        if (stage === 2) a.rbox(9.8, 4.5, 14.2, 6.7, 0.7, IT, butter);
      } else if (frame === 2) {
        a.ell(12, 8.0, 7.8, 1.8, IT, rim);
        a.ell(12, 7.4, 7.2, 1.3, IT, top);
      } else {
        a.ell(12, 9.5, 9.4, 3.5, IT, rim);
        a.ell(12, 7.8, 9.0, 3.3, IT, top);
        if (stage === 2) a.rbox(9.5, 3.7, 14.5, 6.4, 0.8, IT, butter);
      }
    }, (d) => {
      if (frame === 0) {
        // Lacy golden-brown edge texture
        d.px(4, 9, '#b86c1c'); d.px(19, 9, '#b86c1c');
        d.px(6, 11, '#8c4a10'); d.px(17, 11, '#8c4a10');
        if (stage === 0) {
          d.px(8, 7, '#e8ce92'); d.px(14, 7, '#e8ce92'); d.px(11, 6, '#e8ce92');
        } else if (stage === 1) {
          d.hline(8, 11, 7, '#b8641a'); d.hline(13, 16, 8, '#b8641a');
          d.px(10, 6, '#ffe898');
        } else {
          // Maple syrup sheen & melted butter gleam
          d.px(10, 4, '#ffffff'); d.px(11, 4, '#ffffff');
          d.px(15, 7, '#ffea80'); d.px(8, 8, '#d47c18');
          d.px(12, 10, '#f4b434'); d.px(13, 11, '#cc7214');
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
        const b1 = a.mat('tpB1', '#f23650', 1, { spec: 0.45 });
        const lf = a.mat('tpLf', '#44b84a', 1);
        a.ell(6.5, 7.5, 4.1, 4.2, IT, b1);
        a.ell(6.5, 3.2, 3.2, 1.4, IT, lf);
        a.box(6, 1, 7.2, 3.2, IT, lf);
      } else if (kind === 'honey') {
        const h1 = a.mat('tpH1', '#f2aa24', 1, { spec: 0.55 });
        const h2 = a.mat('tpH2', '#ffe05a', 1, { spec: 0.65 });
        a.ell(6.5, 8.0, 4.0, 3.4, IT, h1);
        a.ell(6.5, 4.2, 1.9, 2.2, IT, h2);
      } else if (kind === 'cream') {
        const c1 = a.mat('tpC1', '#f2efe8', 1, { spec: 0.35 });
        const c2 = a.mat('tpC2', '#ffffff', 1, { spec: 0.45 });
        a.ell(6.5, 8.8, 4.6, 2.4, IT, c1);
        a.ell(6.5, 6.6, 3.6, 2.2, IT, c1);
        a.ell(6.5, 4.5, 2.2, 1.8, IT, c2);
      } else {
        const bt = a.mat('tpBt', '#ffe04c', 1, { spec: 0.55 });
        a.rbox(2.5, 4.0, 10.5, 9.2, 1.2, IT, bt);
      }
    }, (d) => {
      if (kind === 'berry') {
        d.px(4, 6, '#ffd0d8'); d.px(5, 8, '#ffe48a'); d.px(8, 7, '#ffe48a');
      } else if (kind === 'honey') {
        d.px(5, 5, '#fff8c4'); d.px(4, 7, '#fff8c4');
      } else if (kind === 'cream') {
        d.px(5, 4, '#ffffff'); d.px(6, 3, '#ffffff');
      } else {
        d.px(4, 4, '#ffffff'); d.px(5, 4, '#ffffff');
      }
    }));
  }

  // Miniature 7x7 pixel topping icon for the Order Ticket Rail
  function miniToppingIcon(ctx, kind, x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (kind === 'berry') {
      ctx.fillStyle = '#38a83e';
      ctx.fillRect(ix + 2, iy, 3, 1);
      ctx.fillStyle = '#f2324c';
      ctx.fillRect(ix + 1, iy + 1, 5, 4);
      ctx.fillRect(ix + 2, iy + 5, 3, 1);
      ctx.fillStyle = '#ffd0d8';
      ctx.fillRect(ix + 2, iy + 2, 1, 1);
      ctx.fillStyle = '#ffe880';
      ctx.fillRect(ix + 4, iy + 3, 1, 1);
    } else if (kind === 'honey') {
      ctx.fillStyle = '#f4a420';
      ctx.fillRect(ix + 2, iy, 3, 2);
      ctx.fillRect(ix + 1, iy + 2, 5, 3);
      ctx.fillRect(ix + 2, iy + 5, 3, 1);
      ctx.fillStyle = '#fff4a8';
      ctx.fillRect(ix + 2, iy + 2, 1, 2);
    } else if (kind === 'cream') {
      ctx.fillStyle = '#d8d2c6';
      ctx.fillRect(ix + 1, iy + 4, 5, 2);
      ctx.fillStyle = '#f8f6f0';
      ctx.fillRect(ix + 1, iy + 2, 5, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ix + 2, iy + 1, 3, 1);
      ctx.fillRect(ix + 3, iy, 1, 1);
    } else {
      ctx.fillStyle = '#d89c1e';
      ctx.fillRect(ix + 1, iy + 4, 5, 2);
      ctx.fillStyle = '#ffe04c';
      ctx.fillRect(ix + 1, iy + 1, 5, 3);
      ctx.fillStyle = '#fff8c4';
      ctx.fillRect(ix + 2, iy + 1, 2, 1);
    }
  }

  function hazardSpr() {
    return once('chef_v3_coal', () => SPX(16, 16, (a) => {
      const ch0 = a.mat('hzC', '#2c181c', 1, { spec: 0.25 });
      const rd = a.mat('hzR', '#e03420', 1, { spec: 0.45 });
      const or = a.mat('hzO', '#ff8028', 1, { spec: 0.65 });
      a.ell(8, 8.5, 5.8, 5.0, IT, ch0);
      a.ell(8, 8.0, 3.4, 2.4, IT, rd);
      a.ell(8, 7.2, 2.0, 1.4, IT, or);
      a.box(7, 2, 9, 4.5, IT, or);
    }, (d) => {
      d.px(7, 7, '#ffe868'); d.px(9, 8, '#ff4828');
      d.px(4, 6, '#ff5424'); d.px(12, 7, '#ff5424');
    }));
  }

  function jarSpr(kind) {
    return once('chef_v3_jar_' + kind, () => SPX(11, 14, (a) => {
      const fill = kind === 'berry' ? '#e83858' : (kind === 'honey' ? '#f4aa28' : '#4eb862');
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
      const hdl = a.mat('hpH', '#4c382e', 1);
      const cop = a.mat('hpC', '#c86c36', 1, { spec: 0.6, rim: 0.4 });
      a.box(cx - 1, 1, cx + 1, 10, IT, hdl);
      a.ell(cx, size / 2 + 9, size / 2, size / 2, IT, cop);
    }, (d) => {
      const cx = Math.floor((size + 4) / 2);
      d.px(cx - 2, 11, '#ffe2aa');
    }));
  }

  function kettleSpr() {
    return once('chef_v3_kettle', () => SPX(18, 16, (a) => {
      const hdl = a.mat('ktH', '#402416', 1);
      const cop = a.mat('ktC', '#d87c42', 1, { spec: 0.6, rim: 0.4 });
      a.tube([[5, 6, 1.1], [9, 2, 1.1], [13, 6, 1.1]], IT, hdl);
      a.tube([[13, 10, 1.3], [16.5, 6.5, 0.9]], IT, cop);
      a.ell(8.8, 10.2, 5.8, 4.4, IT, cop);
      a.box(7.8, 4.6, 10.0, 6.2, IT, hdl);
    }, (d) => {
      d.px(6, 7, '#ffe8b8'); d.px(7, 7, '#ffe8b8');
    }));
  }

  function diamondWallTile(mood) {
    return once('chef_v5_wall_' + mood.name, () => tile(24, 24, (P) => {
      P.r(0, 0, 24, 24, mood.tileA);
      for (let dy = 0; dy < 12; dy++) {
        const hw = dy < 6 ? dy : 11 - dy;
        P.r(12 - hw, dy, hw * 2 + 1, 1, mood.tileB);
        P.r(12 - hw, dy + 12, hw * 2 + 1, 1, mood.tileC);
      }
      P.p(0, 0, mood.grout);
      P.p(12, 0, mood.grout);
      P.p(0, 12, mood.grout);
      P.p(12, 12, mood.grout);
      P.p(11, 5, mood.wainscotHi);
    }));
  }

  function floorTile(mood) {
    return once('chef_v5_floor_' + mood.name, () => tile(24, 16, (P) => {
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
    const beamH = tall ? 58 : 38;
    const railY = tall ? 62 : 40;
    const railH = 22;
    const shelfY = tall ? 114 : 84;
    const abY = tall ? ch - 80 : 302;
    const counterY = abY - 26;
    const standTopY = counterY - 5;

    // Dedicated right-side bottom Flambé / Dash rune button (logical px)
    // On iPhone 17 (402x874, logical 180x391): 26x26 logical = ~58x58 screen px!
    const btnSize = 26;
    const btnCx = 152;
    const btnCy = tall ? ch - 50 : 292;
    const btnX0 = btnCx - btnSize / 2;
    const btnY0 = btnCy - btnSize / 2;

    // Core state
    let moodIdx = 0;
    let level = 1;
    let served = 0;
    let need = 5;
    let flips = 0;
    let combo = 0;
    let crits = 0;
    let ordersDone = 0;
    let flambes = 0;
    let dropped = 0;
    let coalsHit = 0;
    let heatSurge = 0;
    let fever = 0;
    let feverT = 0;

    // Order ticket rail state
    let ticket = null; // { slots: [{ kind, done }], slideIn: 0..1, flashT: 0 }
    let ticketPopT = 0;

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
    let btnPressT = 0;
    let serveSmileT = 0;
    let hurtFaceT = 0;
    let hatLagX = 0;
    let hatYOff = 0;
    let hatVy = 0;
    let chefSq = mkSpring();
    let lastPanX = 104;
    let lastPanY = abY - 24;
    let afterimages = []; // { x, y, facing, life, age }
    let searRings = [];   // { x, y, r, maxR, col, life, age }

    // World entities
    let cakes = [];
    let toppings = [];
    let coals = [];
    let flyingServes = [];
    let steamPuffs = [];
    let stackCakes = []; // { topping, offX }
    let stackWobble = 0;
    let spawnT = 0.6;
    let toppingT = 1.6;
    let coalT = 4.2;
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

    function makeTicket(L) {
      const count = L >= 3 ? 3 : 2;
      const pool = TOPPING_KINDS.slice();
      const slots = [];
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        const kind = pool.splice(idx, 1)[0] || pick(TOPPING_KINDS);
        slots.push({ kind, done: false });
      }
      return { slots, slideIn: 1.0, flashT: 0 };
    }

    function addFever(amt) {
      if (feverT > 0) return;
      fever = Math.min(1, fever + amt);
      if (fever >= 1 && !M.quiet) {
        feverT = FEVER_DUR;
        fever = 0;
        api.shake(2.2);
        api.ring(90, railY + railH + 20, 6, 48, '#ffd44c', 0.45, 0.55);
        api.stars(90, railY + railH + 8, '#ffe868', 10);
        api.popnum(90, railY + railH + 14, 'ЖАР-ФЕВЕР!', '#ffe468', 0.68);
        snd('star');
      }
    }

    function checkTicketMatch(kind, x, y) {
      if (!ticket) return false;
      let matched = false;
      for (let i = 0; i < ticket.slots.length; i++) {
        const sl = ticket.slots[i];
        if (!sl.done && sl.kind === kind) {
          sl.done = true;
          matched = true;
          break;
        }
      }
      if (!matched) return false;

      ticket.flashT = 0.25;
      const allDone = ticket.slots.every((s) => s.done);
      if (allDone && !M.quiet) {
        ordersDone++;
        ticketPopT = 0.45;
        api.hitStop(0.032);
        api.shake(1.8);
        api.stars(90, railY + 12, '#ffe868', 12);
        api.stars(x, y - 6, '#ffcf48', 7);
        api.ring(90, railY + 12, 4, 28, '#ffd84c', 0.36, 0.5);
        api.popnum(90, railY + railH + 10, 'ШЕФ-ЗАКАЗ! +3', '#ffe868', 0.62);
        api.bonus(3, 90, railY + 10);
        snd('coin');
        snd('star');
        addFever(0.36);
        ticket = makeTicket(level);
      } else {
        addFever(0.10);
      }
      return true;
    }

    function spawnCake(xPos, yPos, stageVal, vyVal, vxVal) {
      const x = xPos !== undefined ? xPos : clamp(46 + Math.random() * 88, 38, 138);
      const y = yPos !== undefined ? yPos : railY + railH + 8;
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
        cheepsGustT: 0,
        steamT: Math.random() * 0.2,
      });
    }

    function spawnTopping() {
      const dir = Math.random() < 0.5 ? 1 : -1;
      // Bias slightly toward toppings needed on the active order ticket!
      let chosen = null;
      if (ticket) {
        const needed = ticket.slots.filter((s) => !s.done).map((s) => s.kind);
        if (needed.length > 0 && Math.random() < 0.65) {
          chosen = pick(needed);
        }
      }
      if (!chosen) chosen = pick(TOPPING_KINDS);
      toppings.push({
        kind: chosen,
        x: dir > 0 ? -8 : RW + 8,
        y: railY + railH + 26 + Math.random() * 44,
        vx: dir * (24 + Math.random() * 14 + level * 1.4),
        phase: Math.random() * Math.PI * 2,
      });
    }

    function spawnCoal(xOpt, fromCheeps) {
      const x = xOpt !== undefined ? xOpt : clamp(32 + Math.random() * 116, 28, 152);
      coals.push({
        x,
        y: railY + railH + 8,
        vx: (Math.random() - 0.5) * 24,
        vy: 0,
        telegraphT: COAL_TELEGRAPH,
        emberT: 0,
        fromCheeps: !!fromCheeps,
      });
    }

    function triggerDashFlambe() {
      if (dashCd > 0) return;
      dashT = DASH_DUR;
      dashCd = DASH_CD;
      btnPressT = 0.16;
      gSquish(chefSq, 1.26, 0.78);
      api.dust(px, abY - 2, '#ffe89c', 6);

      // Flambé Updraft Burst: vaporize nearby falling hot coals for +2!
      let vaporized = 0;
      for (let i = coals.length - 1; i >= 0; i--) {
        const cl = coals[i];
        const dx = cl.x - lastPanX;
        const dy = cl.y - lastPanY;
        if (Math.hypot(dx, dy) <= 56 && cl.y <= lastPanY + 12) {
          vaporized++;
          api.stars(cl.x, cl.y, '#ffbe38', 9);
          api.stars(cl.x, cl.y, '#fff4b8', 5);
          searRings.push({ x: cl.x, y: cl.y, r: 3, maxR: 22, col: '#ff9828', life: 0.30, age: 0 });
          if (!M.quiet) {
            flambes++;
            api.popnum(cl.x, cl.y - 8, '+2 ФЛАМБЕ!', '#ffdc52', 0.58);
            api.bonus(2, cl.x, cl.y - 14);
            addFever(0.18);
          }
          coals.splice(i, 1);
        }
      }

      // Always show crisp flambé updraft sear ring on the skillet
      searRings.push({ x: lastPanX, y: lastPanY, r: 5, maxR: vaporized > 0 ? 32 : 20, col: vaporized > 0 ? '#ff8820' : '#ffcf56', life: 0.28, age: 0 });
      if (vaporized > 0) {
        api.hitStop(0.035);
        api.shake(2.4);
        snd('bounce');
        snd('coin');
      } else {
        snd('whoosh');
      }
    }

    function computeSkilletPos(fxDir, fT) {
      let flipMy = -44;
      if (fT > 0) {
        const u = 1 - fT / FLIP_DUR;
        if (u < 0.22) {
          flipMy = -44 + (u / 0.22) * 10;
        } else if (u < 0.6) {
          flipMy = -34 - ((u - 0.22) / 0.38) * 32;
        } else {
          flipMy = -66 + ((u - 0.6) / 0.4) * 22;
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

    function hitFlambeBtn(x, y) {
      if (M.quiet) return false;
      return x >= btnX0 - 4 && x <= btnX0 + btnSize + 4 && y >= btnY0 - 4 && y <= btnY0 + btnSize + 4;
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
      api.stars(STAND_X, topY, '#ffe066', 8);
      api.ring(STAND_X, topY, 3, 18, '#ffd23a', 0.30, 0.4);
      const bonusAmt = (fs.topping ? 2 : 1) + (feverT > 0 ? 1 : 0);
      api.popnum(STAND_X - 10, topY - 8, feverT > 0 ? 'ФЕВЕР! +' + bonusAmt : 'ДИНЬ! +' + bonusAmt, '#ffe468', 0.56);
      api.bonus(bonusAmt, STAND_X, topY - 14);
      snd('coin');
      addFever(0.14);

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
        const mode = ev && ev.mode !== undefined ? (ev.mode % 2) : (cakes.length > 0 && Math.random() < 0.5 ? 1 : 0);

        if (mode === 1 && cakes.length > 0) {
          // Mode 1: Green gust nudging an airborne pancake sideways
          const c = cakes[0];
          const dir = c.x < 90 ? 1 : -1;
          c.vx = clamp(c.vx + dir * 56, -98, 98);
          c.cheepsGustT = 1.6;
          api.stars(c.x, c.y, '#64ee78', 6);
          searRings.push({ x: ax, y: ay, r: 3, maxR: 22, col: '#58e86c', life: 0.34, age: 0 });
        } else {
          // Mode 0: Sneaky flaming coal hurled from upper shelf
          spawnCoal(clamp(ax - 14, 34, 142), true);
          api.stars(ax - 6, ay, '#68f078', 5);
          searRings.push({ x: ax, y: ay, r: 3, maxR: 22, col: '#ff6428', life: 0.34, age: 0 });
        }

        heatSurge = 2.0;
        kickHangingPans(18);
        api.ring(ax, ay, 3, 20, '#ff8838', 0.35, 0.45);
        snd('whoosh');
        return { pawTarget: { x: ax, y: ay } };
      },

      cheepsBonked() {
        let helped = false;
        // Extinguish Cheeps's flaming coal in midair into harmless golden butter sparkles!
        for (let i = coals.length - 1; i >= 0; i--) {
          const cl = coals[i];
          if (cl.fromCheeps || i === coals.length - 1) {
            api.stars(cl.x, cl.y, '#ffe868', 9);
            api.stars(cl.x, cl.y, '#fff8c8', 5);
            searRings.push({ x: cl.x, y: cl.y, r: 3, maxR: 20, col: '#ffe058', life: 0.30, age: 0 });
            if (!M.quiet) {
              api.popnum(cl.x, cl.y - 6, 'СБИТО!', '#ffe868', 0.52);
            }
            coals.splice(i, 1);
            helped = true;
          }
        }
        // Stabilize any gust-nudged pancakes
        for (let i = 0; i < cakes.length; i++) {
          if (cakes[i].cheepsGustT > 0) {
            cakes[i].cheepsGustT = 0;
            cakes[i].vx *= 0.42;
            api.stars(cakes[i].x, cakes[i].y, '#ffe868', 5);
            helped = true;
          }
        }
        if (helped) snd('star');
        return helped;
      },

      init(L) {
        level = L || 1;
        moodIdx = (level - 1) % MOODS.length;
        served = 0;
        need = computeNeed(level);
        flips = 0;
        combo = 0;
        crits = 0;
        ordersDone = 0;
        flambes = 0;
        dropped = 0;
        coalsHit = 0;
        heatSurge = 0;
        fever = 0;
        feverT = 0;
        ticket = makeTicket(level);
        ticketPopT = 0;

        px = 90;
        prevX = 90;
        targetX = 90;
        vx = 0;
        facing = 1;
        stride = 0;
        flipT = 0;
        dashT = 0;
        dashCd = 0;
        btnPressT = 0;
        serveSmileT = 0;
        hurtFaceT = 0;
        hatLagX = 0;
        hatYOff = 0;
        hatVy = 0;
        chefSq = mkSpring();
        afterimages = [];
        searRings = [];

        cakes = [];
        toppings = [];
        coals = [];
        flyingServes = [];
        steamPuffs = [];
        stackCakes = [];
        stackWobble = 0;
        spawnT = 0.35;
        toppingT = 1.4;
        coalT = level >= 2 ? 3.2 : 4.8;
        panSway = 0;
        panSwayV = 0;
        ptrDown = false;
        holdLeft = false;
        holdRight = false;

        const sp = computeSkilletPos(facing, 0);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        api.prog(0);
        spawnCake(88, railY + railH + 22, 0, 12, 14);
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
        ticket = makeTicket(level);
        api.prog(0);
        snd('star');
        api.popnum(90, railY + railH + 28, 'УРОВЕНЬ ' + level + '!', '#ffe468', 0.65);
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
        fever = 0.65;
        ticket = {
          slots: [
            { kind: 'berry', done: true },
            { kind: 'honey', done: false },
          ],
          slideIn: 0,
          flashT: 0,
        };
        const sp = computeSkilletPos(facing, flipT);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        cakes = [{
          x: sp.panX + 2,
          y: sp.panY - 48,
          vx: 14,
          vy: -86,
          stage: 2,
          flipAnim: 0.25,
          topping: 'berry',
          flashT: 0,
          dropGrace: 0,
          cheepsGustT: 0,
          steamT: 0,
        }];
        toppings = [
          { kind: 'berry', x: 58, y: railY + railH + 48, vx: 12, phase: 0.4 },
          { kind: 'honey', x: 122, y: railY + railH + 34, vx: -10, phase: 1.8 },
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
        if (feverT > 0) feverT = Math.max(0, feverT - dt);
        if (flipT > 0) flipT = Math.max(0, flipT - dt);
        if (dashT > 0) dashT = Math.max(0, dashT - dt);
        if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
        if (btnPressT > 0) btnPressT = Math.max(0, btnPressT - dt);
        if (serveSmileT > 0) serveSmileT = Math.max(0, serveSmileT - dt);
        if (hurtFaceT > 0) hurtFaceT = Math.max(0, hurtFaceT - dt);
        if (ticketPopT > 0) ticketPopT = Math.max(0, ticketPopT - dt);
        if (ticket) {
          if (ticket.slideIn > 0) ticket.slideIn = Math.max(0, ticket.slideIn - dt * 4.5);
          if (ticket.flashT > 0) ticket.flashT = Math.max(0, ticket.flashT - dt);
        }

        // Hat secondary spring bounce
        hatVy += (-hatYOff * 120 - hatVy * 11) * dt;
        hatYOff += hatVy * dt;

        // Keyboard movement
        if (holdLeft) targetX = clamp(targetX - 190 * dt, MIN_X, MAX_X);
        if (holdRight) targetX = clamp(targetX + 190 * dt, MIN_X, MAX_X);

        // Instant silky 1-finger drag X response
        prevX = px;
        const maxSpeed = dashT > 0 ? 520 : 385;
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

        // Dash afterimage trail
        if (dashT > 0 && Math.abs(vx) > 20) {
          afterimages.push({ x: px, y: abY, facing, life: 0.18, age: 0 });
          if (afterimages.length > 6) afterimages.shift();
        }
        for (let i = afterimages.length - 1; i >= 0; i--) {
          afterimages[i].age += dt;
          if (afterimages[i].age >= afterimages[i].life) afterimages.splice(i, 1);
        }

        // Sear / flambé rings
        for (let i = searRings.length - 1; i >= 0; i--) {
          const sr = searRings[i];
          sr.age += dt;
          if (sr.age >= sr.life) searRings.splice(i, 1);
        }

        const sp = computeSkilletPos(facing, flipT);
        lastPanX = sp.panX;
        lastPanY = sp.panY;

        // Ambient kettle steam
        if (Math.random() < dt * 4.5) {
          steamPuffs.push({
            x: 34 + (Math.random() - 0.5) * 3,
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

        // Flying serve arcs
        for (let i = flyingServes.length - 1; i >= 0; i--) {
          const fs = flyingServes[i];
          fs.t += dt;
          if (fs.t >= fs.dur) {
            flyingServes.splice(i, 1);
            if (!M.quiet) finishServe(fs);
          }
        }

        // Spawn pancakes (L3+ allows 2, Chef Fever allows 3!)
        const maxCakes = feverT > 0 ? 3 : (level >= 3 ? 2 : 1);
        if (!M.quiet && !api.over_ && (cakes.length + flyingServes.length) < maxCakes) {
          spawnT -= dt;
          if (spawnT <= 0) {
            const xNew = cakes.length > 0
              ? (cakes[0].x < 90 ? 116 + Math.random() * 22 : 42 + Math.random() * 22)
              : undefined;
            spawnCake(xNew, railY + railH + 8, 0, 14, (Math.random() - 0.5) * 34);
            spawnT = feverT > 0 ? 1.2 : (level >= 3 ? 2.0 : 1.15);
          }
        }

        // Spawn floating toppings
        if (!M.quiet && !api.over_) {
          toppingT -= dt;
          if (toppingT <= 0 && toppings.length < 2) {
            spawnTopping();
            toppingT = 2.4 + Math.random() * 2.0;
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
            spawnCoal(undefined, false);
            coalT = Math.max(2.6, 6.0 - level * 0.52) + Math.random() * 1.4;
          }
        }

        // Fixed sub-steps for crisp dt-invariant physics
        let rem = dt;
        const speedMult = heatSurge > 0 ? 1.14 : 1.0;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          // Pancakes
          for (let i = cakes.length - 1; i >= 0; i--) {
            const c = cakes[i];
            if (c.dropGrace > 0) c.dropGrace = Math.max(0, c.dropGrace - h);
            if (c.flashT > 0) c.flashT = Math.max(0, c.flashT - h);
            if (c.cheepsGustT > 0) c.cheepsGustT = Math.max(0, c.cheepsGustT - h);

            // Curling pixel steam wisps from hot pancakes
            c.steamT -= h;
            if (c.stage >= 1 && c.steamT <= 0) {
              c.steamT = c.stage >= 2 ? 0.14 : 0.24;
              steamPuffs.push({
                x: c.x + (Math.random() - 0.5) * 6,
                y: c.y - 5,
                vy: -16 - Math.random() * 8,
                life: 0.48,
                age: 0,
              });
            }

            const prevY = c.y;
            c.vy += GRAVITY * speedMult * h;
            c.x += c.vx * h;
            c.y += c.vy * h;

            if (c.flipAnim > 0) {
              c.flipAnim = Math.max(0, c.flipAnim - h * 2.2);
            }

            if (c.x < 16 + CAKE_HW) {
              c.x = 16 + CAKE_HW;
              c.vx = Math.abs(c.vx) * 0.78;
            }
            if (c.x > RW - 18 - CAKE_HW) {
              c.x = RW - 18 - CAKE_HW;
              c.vx = -Math.abs(c.vx) * 0.78;
            }
            if (c.y < railY + railH + 6) {
              c.y = railY + railH + 6;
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
                  api.stars(tp.x, ty, colMap[tp.kind], 7);
                  api.popnum(tp.x, ty - 6, combo > 1 ? lblMap[tp.kind] + ' ×' + combo : lblMap[tp.kind], colMap[tp.kind], 0.52);
                  api.bonus(1, tp.x, ty - 12);
                  snd('star');
                  checkTicketMatch(tp.kind, tp.x, ty);
                  toppings.splice(j, 1);
                }
              }
            }

            // Check skillet catch
            if (c.vy > 0 && prevY <= lastPanY + 5 && c.y >= lastPanY - 2) {
              const distFromCenter = Math.abs(c.x - lastPanX);
              if (distFromCenter <= SKILLET_HW + 6) {
                const isCrit = distFromCenter <= SWEET_SPOT_HW;

                if (c.stage >= 2) {
                  c.y = lastPanY - 2;
                  flipT = FLIP_DUR;
                  gSquish(chefSq, 1.22, 0.80);
                  hatVy -= 42;
                  kickHangingPans(12);
                  api.dust(c.x, lastPanY - 2, '#fff4b8', 6);
                  if (isCrit && !M.quiet) {
                    crits++;
                    searRings.push({ x: lastPanX, y: lastPanY, r: 4, maxR: 22, col: '#ffae30', life: 0.28, age: 0 });
                    api.stars(lastPanX, lastPanY - 2, '#ffe868', 7);
                    api.hitStop(0.035);
                    api.popnum(lastPanX, lastPanY - 18, 'ИДЕАЛЬНО! +1', '#ffe868', 0.54);
                    api.bonus(1, lastPanX, lastPanY - 22);
                    addFever(0.12);
                  }
                  cakes.splice(i, 1);
                  if (!M.quiet) launchServe(c);
                  continue;
                }

                // Auto-flip & sear!
                c.stage = Math.min(2, c.stage + 1);
                c.y = lastPanY - 2;
                const aim = clamp((c.x - lastPanX) / SKILLET_HW, -1, 1);
                let nextVx = aim * 92 + clamp(vx * 0.22, -26, 26);

                if (isCrit) {
                  // Sweet-spot pop-arc subtly aimed toward nearest floating topping!
                  if (toppings.length > 0) {
                    const tp = toppings[0];
                    nextVx = clamp((tp.x - c.x) * 0.85, -72, 72);
                  }
                  c.vy = HIGH_FLIP_VY - 10;
                  searRings.push({ x: lastPanX, y: lastPanY, r: 4, maxR: 24, col: '#ffa428', life: 0.28, age: 0 });
                  api.stars(lastPanX, lastPanY - 3, '#ffe868', 8);
                  api.hitStop(0.035);
                  if (!M.quiet) {
                    crits++;
                    api.popnum(lastPanX, lastPanY - 16, 'ИДЕАЛЬНО! +1', '#ffe868', 0.56);
                    api.bonus(1, lastPanX, lastPanY - 20);
                    addFever(0.12);
                  }
                } else {
                  c.vy = (dashT > 0 ? HIGH_FLIP_VY : BASE_FLIP_VY) - Math.random() * 14;
                  api.hitStop(0.024);
                  api.stars(c.x, lastPanY - 4, c.stage === 2 ? '#ffe058' : '#ffb848', 4);
                }

                c.vx = nextVx;
                c.flipAnim = 1.0;
                c.flashT = 0.06;
                flips++;
                flipT = FLIP_DUR;
                gSquish(chefSq, 1.18, 0.83);
                hatVy -= 36;
                kickHangingPans(10);
                api.dust(c.x, lastPanY - 1, '#fff0b8', 5);
                snd(c.stage === 2 ? 'bounce' : 'pop');
                if (!isCrit && c.stage === 2 && !M.quiet) {
                  api.popnum(c.x, lastPanY - 16, 'ЗОЛОТО!', '#ffe468', 0.45);
                }
                continue;
              }
            }

            // Floor drop = hurt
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

          // Burning red-black coals with clear 0.75s telegraph!
          for (let i = coals.length - 1; i >= 0; i--) {
            const cl = coals[i];
            if (cl.telegraphT > 0) {
              cl.telegraphT = Math.max(0, cl.telegraphT - h);
              cl.emberT += h;
              if (cl.emberT > 0.16) {
                cl.emberT = 0;
                api.dust(cl.x, cl.y, cl.fromCheeps ? '#68f078' : '#ff5828', 1);
              }
              if (cl.telegraphT === 0) {
                cl.vy = 42 + Math.random() * 20 + level * 3.2;
              }
              continue;
            }

            const prevY = cl.y;
            cl.vy += 120 * h;
            cl.x += cl.vx * h;
            cl.y += cl.vy * h;
            cl.emberT += h;
            if (cl.emberT > 0.10) {
              cl.emberT = 0;
              api.dust(cl.x, cl.y - 4, cl.fromCheeps ? '#68f078' : '#ff5828', 1);
            }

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
        const feverPulse = feverT > 0 ? (0.10 + Math.sin(t * 14) * 0.06) : 0;

        // 1) Moody Deep Plastered / Diamond-Check Backsplash Wall
        const wt = diamondWallTile(m);
        for (let ty = beamH; ty < counterY; ty += 24) {
          for (let tx = 0; tx < RW; tx += 24) {
            ctx.drawImage(wt, tx, ty);
          }
        }

        // Espresso Walnut Wainscoting dado panel behind cooking line
        const wainY = counterY - 38;
        P.r(0, wainY, RW, 38, m.wainscot);
        P.r(0, wainY, RW, 2, m.wainscotHi);
        P.r(0, wainY + 2, RW, 2, m.wainscotDk);
        for (let wx0 = 4; wx0 < RW; wx0 += 20) {
          P.r(wx0, wainY + 6, 14, 28, m.wainscotDk);
          P.r(wx0 + 1, wainY + 7, 12, 26, m.wainscot);
          P.r(wx0 + 1, wainY + 7, 12, 1, m.wainscotHi);
        }

        // Subtle warm wall depth shading below beam
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, beamH, RW, 8);

        // 2) Glowing Warm Kitchen Pass Window with Outdoor Dusk/Dawn Depth
        const wx = 58;
        const ww = 64;
        const wy = beamH + 30;
        const wh = 62;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(wx, wy + wh);
        ctx.lineTo(wx, wy + 22);
        ctx.arc(wx + ww / 2, wy + 22, ww / 2, Math.PI, 0, false);
        ctx.lineTo(wx + ww, wy + wh);
        ctx.closePath();
        ctx.clip();
        mgSkyBand(P, wy - 6, wh + 10, m.sky);
        if (m.night) {
          P.p(wx + 12, wy + 16, '#fff8c8');
          P.p(wx + 48, wy + 12, '#ffffff');
          P.p(wx + 24, wy + 28, '#e8f0ff');
          P.p(wx + 52, wy + 34, '#fff8c8');
          P.r(wx + 38, wy + 14, 8, 8, '#fff4b8');
          P.r(wx + 41, wy + 13, 7, 7, m.sky[0]);
        } else {
          const cx1 = wx + ((t * 4.5) % (ww + 24)) - 12;
          P.r(Math.round(cx1), wy + 14, 18, 5, m.cloudCol);
          P.r(Math.round(cx1 + 4), wy + 10, 10, 4, m.cloudCol);
          const cx2 = wx + (((t * 3.0) + 34) % (ww + 24)) - 12;
          P.r(Math.round(cx2), wy + 28, 14, 4, m.cloudCol);
        }
        // Subtle distant city/bistro roof silhouette
        P.r(wx, wy + wh - 12, 18, 12, '#140c10');
        P.r(wx + 22, wy + wh - 8, 16, 8, '#140c10');
        P.r(wx + 42, wy + wh - 14, 22, 14, '#140c10');
        P.p(wx + 8, wy + wh - 7, '#ffcf68');
        P.p(wx + 50, wy + wh - 8, '#ffcf68');
        // Swaying palm leaves framing the window
        const sway = Math.round(Math.sin(t * 2.1) * 2);
        P.r(wx - 2, wy + 40 + sway, 14, 4, m.leafA);
        P.r(wx + 4, wy + 36 + sway, 10, 3, m.leafB);
        P.r(wx + ww - 12, wy + 34 - sway, 14, 4, m.leafA);
        P.r(wx + ww - 15, wy + 30 - sway, 10, 3, m.leafB);
        ctx.restore();

        // Pass window frame & mullions
        ctx.strokeStyle = m.windowFrame;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx, wy + wh);
        ctx.lineTo(wx, wy + 22);
        ctx.arc(wx + ww / 2, wy + 22, ww / 2, Math.PI, 0, false);
        ctx.lineTo(wx + ww, wy + wh);
        ctx.stroke();
        P.r(wx + ww / 2 - 1, wy - 6, 2, wh + 6, m.windowFrame);
        P.r(wx, wy + 34, ww, 2, m.windowFrame);
        P.r(wx - 4, wy + wh, ww + 8, 4, m.windowFrame);
        P.r(wx - 3, wy + wh, ww + 6, 1, m.windowHi);

        if (!m.night && drawSunRays) {
          drawSunRays(ctx, ch, t, m.rayCol, m.rayA);
        }

        // 3) Timber Ceiling Beam & Shadowed Copper Pot Rack
        P.r(0, 0, RW, beamH, m.beam);
        for (let bx = 0; bx < RW; bx += 36) {
          P.r(bx, 0, 1, beamH, m.beamDk);
        }
        P.r(0, beamH - 6, RW, 6, m.beamHi);
        P.r(0, beamH - 2, RW, 2, m.beamDk);

        // Shadowed brass/copper pot rack rail spanning behind upper cooking line
        const rackY = shelfY + 12;
        P.r(18, rackY, RW - 36, 2, '#2a1812');
        P.r(18, rackY, RW - 36, 1, '#9c6438');

        // 4) Flanking Wooden Bistro Shelves (berry jars, honey pots, hanging pans)
        P.r(6, shelfY, 44, 4, m.shelf);
        P.r(6, shelfY, 44, 1, m.shelfHi);
        P.r(6, shelfY + 4, 44, 2, m.shelfDk);
        ctx.drawImage(jarSpr('berry'), 10, shelfY - 13);
        ctx.drawImage(jarSpr('honey'), 23, shelfY - 13);
        ctx.drawImage(jarSpr('herb'), 36, shelfY - 13);

        P.r(130, shelfY, 44, 4, m.shelf);
        P.r(130, shelfY, 44, 1, m.shelfHi);
        P.r(130, shelfY + 4, 44, 2, m.shelfDk);
        ctx.drawImage(jarSpr('honey'), 134, shelfY - 13);
        ctx.drawImage(jarSpr('berry'), 147, shelfY - 13);

        const sw = Math.round(panSway);
        ctx.drawImage(hangingPanSpr(12), 14 + sw, shelfY + 5);
        ctx.drawImage(hangingPanSpr(10), 32 - sw, shelfY + 6);
        ctx.drawImage(hangingPanSpr(12), 138 + sw, shelfY + 5);
        ctx.drawImage(hangingPanSpr(10), 156 - sw, shelfY + 6);

        // 5) THREE Warm Brass Pendant Lamps casting overlapping golden spotlight cones!
        const lampXs = [36, 90, 144];
        for (let i = 0; i < lampXs.length; i++) {
          const lx = lampXs[i];
          const ly = railY + railH + 8;
          // Cord
          P.r(lx, beamH - 2, 1, ly - beamH, '#16100c');
          // Brass dome shade
          P.r(lx - 8, ly - 3, 16, 4, '#a66e28');
          P.r(lx - 6, ly - 5, 12, 3, '#d89c42');
          P.r(lx - 3, ly - 6, 6, 2, '#f8d888');
          // Glowing filament bulb
          P.r(lx - 2, ly + 1, 4, 2, '#fff8c8');
          // Overlapping golden diffuse cones onto the cooking line!
          const la = m.lampA + feverPulse;
          mgDiffuse(ctx, lx, ly + 14, 30, 24, m.lampGlow, la);
          mgDiffuse(ctx, lx, ly + 68, 46, 56, m.lampGlow, la * 0.42);
          mgDiffuse(ctx, lx, counterY - 4, 42, 18, m.lampGlow, la * 0.36);
        }

        // 6) Mid-Background Retro Bistro Stove & Dark Oak Cabinetry
        P.r(0, counterY, RW, abY - counterY + 2, m.cab);
        for (let cx = 6; cx < RW; cx += 34) {
          P.r(cx, counterY + 6, 26, abY - counterY - 8, m.cabDk);
          P.r(cx + 1, counterY + 7, 24, abY - counterY - 10, m.cab);
          P.r(cx + 1, counterY + 7, 24, 1, m.cabHi);
          P.r(cx + 18, counterY + 12, 2, 2, '#f4c868');
        }
        const stL = 48;
        const stW = 84;
        P.r(stL, counterY + 1, stW, abY - counterY, m.stove);
        P.r(stL, counterY + 1, stW, 2, m.stoveHi);
        P.r(stL + 10, counterY + 9, stW - 20, abY - counterY - 11, m.stoveDk);
        const ovenFlick = 0.28 + Math.sin(t * 7) * 0.05;
        P.r(stL + 16, counterY + 13, stW - 32, 9, '#6e2a14');
        mgDiffuse(ctx, stL + stW / 2, counterY + 17, 28, 9, '#ff9838', ovenFlick);
        P.r(stL + 14, counterY + 9, stW - 28, 2, '#d8c8b0');
        // Vivid blue gas flames popping against dark backsplash
        for (let bi = 0; bi < 3; bi++) {
          const bx = stL + 18 + bi * 24;
          const fl = Math.round(Math.sin(t * 14 + bi * 2) * 1);
          P.r(bx - 5, counterY - 1, 10, 2, '#141820');
          P.r(bx - 3, counterY - 3 - fl, 6, 2 + fl, '#4caeff');
          P.r(bx - 1, counterY - 2, 2, 2, '#c8f0ff');
        }
        // Stainless countertop slab
        P.r(0, counterY - 2, stL + 2, 4, m.counter);
        P.r(0, counterY - 2, stL + 2, 1, m.counterHi);
        P.r(stL + stW - 2, counterY - 2, RW - (stL + stW) + 2, 4, m.counter);
        P.r(stL + stW - 2, counterY - 2, RW - (stL + stW) + 2, 1, m.counterHi);

        // Steaming copper kettle
        ctx.drawImage(kettleSpr(), 20, counterY - 16);
        for (let i = 0; i < steamPuffs.length; i++) {
          const s = steamPuffs[i];
          const a = (1 - s.age / s.life) * 0.50;
          ctx.fillStyle = 'rgba(255,250,240,' + a.toFixed(2) + ')';
          const sz = s.age < 0.35 ? 2 : 3;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
        }

        // 7) Foreground Moody Checkered Floor (clean thumb-drag zone)
        const ft = floorTile(m);
        for (let ty = abY - 4; ty < ch + 16; ty += 16) {
          for (let tx = 0; tx < RW; tx += 24) {
            ctx.drawImage(ft, tx, ty);
          }
        }
        P.r(0, abY - 4, RW, 2, m.floorLine);

        // 8) Right-side Porcelain Serving Cake Stand with Wobbling Golden Stack
        P.r(STAND_X - 3, counterY - 6, 6, 4, '#f0ebe2');
        P.r(STAND_X - 8, counterY - 3, 16, 2, '#d8d0c4');
        P.r(STAND_X - 14, standTopY, 28, 3, '#fffaf2');
        P.r(STAND_X - 12, standTopY + 2, 24, 1, '#c8beb0');
        for (let i = 0; i < stackCakes.length; i++) {
          const sc = stackCakes[i];
          const wob = Math.round(Math.sin(t * 14 + i * 0.7) * stackWobble * 1.6);
          const sy = standTopY - 6 - i * 4;
          const spr = pancakeSpr(2, 0);
          ctx.drawImage(spr, Math.round(STAND_X - spr.width / 2 + sc.offX + wob), Math.round(sy));
          if (i === stackCakes.length - 1 && sc.topping) {
            const tp = toppingSpr(sc.topping);
            ctx.drawImage(tp, Math.round(STAND_X - tp.width / 2 + wob), Math.round(sy - 5));
          }
        }

        // 9) Crisp Golden Circular Landing-Zone Rings & Coal Warning Telegraphs
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          if (c.vy > 0 && c.y < lastPanY - 10) {
            const frac = clamp(1 - (lastPanY - c.y) / 160, 0.15, 1);
            const rX = Math.round(14 - frac * 6);
            const rY = Math.round(4 - frac * 1.5);
            const col = c.stage >= 2 ? '#ffe058' : '#ffd890';
            ctx.save();
            ctx.globalAlpha = 0.25 + frac * 0.65;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(Math.round(c.x), Math.round(lastPanY + 1), rX, Math.max(2, rY), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        for (let i = 0; i < coals.length; i++) {
          const cl = coals[i];
          const pulse = 0.55 + Math.sin(t * 20 + i) * 0.35;
          const ringCol = cl.fromCheeps ? '#68f078' : '#ff4428';
          // Subtle vertical danger line during telegraph
          if (cl.telegraphT > 0) {
            ctx.save();
            ctx.globalAlpha = 0.22 * pulse;
            ctx.fillStyle = ringCol;
            ctx.fillRect(Math.round(cl.x), Math.round(cl.y + 6), 1, Math.round(lastPanY - cl.y - 6));
            ctx.restore();
          }
          // Pulsing red/green warning ring at catch plane
          ctx.save();
          ctx.globalAlpha = pulse * 0.85;
          ctx.strokeStyle = ringCol;
          ctx.lineWidth = 1;
          const rw = cl.telegraphT > 0 ? Math.round(10 + Math.sin(t * 16) * 3) : 8;
          ctx.beginPath();
          ctx.ellipse(Math.round(cl.x), Math.round(lastPanY + 1), rw, 3, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 10) Abibyan Soft Floor Contact Shadow & Dash Afterimages
        mgDiffuse(ctx, Math.round(px), Math.round(abY + 1), 16, 4, '#0c0604', 0.52);
        for (let i = 0; i < afterimages.length; i++) {
          const ai = afterimages[i];
          const alpha = (1 - ai.age / ai.life) * 0.28;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffd870';
          ctx.fillRect(Math.round(ai.x - 8), Math.round(ai.y - 36), 16, 30);
          ctx.restore();
        }

        // 11) Articulated Abibyan Chef Embodiment (s = 0.52)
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
        else if (serveSmileT > 0 || feverT > 0) expr = 'happy';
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

        if (sprM && sprM.head) {
          const hatX = Math.round(px + sprM.head.x + hatLagX);
          const hatY = Math.round(abY + sprM.head.y - sprM.head.ry + 2 + hatYOff);
          ctx.drawImage(chefHatSpr(), hatX - 9, hatY - 12);
        }

        if (sprM && sprM.handL) {
          const lx = Math.round(px + sprM.handL.x);
          const ly = Math.round(abY + sprM.handL.y);
          drawFlipped(ctx, spatulaSpr(), lx, ly, 3, 11, facing < 0);
        }

        if (sprM && sprM.handR) {
          const rx = Math.round(px + sprM.handR.x);
          const ry = Math.round(abY + sprM.handR.y);
          drawFlipped(ctx, skilletSpr(), rx, ry, 2, 8, facing < 0);
          P.r(rx - 1, ry - 1, 3, 3, '#d49a6a');
          P.p(rx - 1, ry - 1, '#ecc092');
        }

        // Sear / Flambé expanding rings
        for (let i = 0; i < searRings.length; i++) {
          const sr = searRings[i];
          const u = clamp(sr.age / sr.life, 0, 1);
          const rCur = Math.round(sr.r + (sr.maxR - sr.r) * (1 - (1 - u) * (1 - u)));
          ctx.save();
          ctx.globalAlpha = (1 - u) * 0.9;
          ctx.strokeStyle = sr.col;
          ctx.lineWidth = u < 0.4 ? 2 : 1;
          ctx.beginPath();
          ctx.ellipse(Math.round(sr.x), Math.round(sr.y), rCur, Math.max(3, Math.round(rCur * 0.45)), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 12) Floating Glowing Toppings
        for (let i = 0; i < toppings.length; i++) {
          const tp = toppings[i];
          const ty = Math.round(tp.y + Math.sin(tp.phase) * 3.5);
          const glowCol = tp.kind === 'berry' ? '#ff5878' : '#ffe066';
          mgDiffuse(ctx, Math.round(tp.x), ty, 13, 13, glowCol, 0.36);
          const spT = toppingSpr(tp.kind);
          ctx.drawImage(spT, Math.round(tp.x - spT.width / 2), Math.round(ty - spT.height / 2));
          if ((Math.floor(t * 7) + i) % 3 === 0) {
            P.p(Math.round(tp.x - 6), ty - 5, '#fffce0');
            P.p(Math.round(tp.x + 6), ty + 4, '#ffe888');
          }
        }

        // 13) Airborne Sizzling Golden Pancakes
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          let frame = 0;
          if (c.flipAnim > 0) {
            frame = Math.min(3, Math.floor((1 - c.flipAnim) * 4));
          } else if (c.vy < -60) {
            frame = 3;
          }
          if (c.stage >= 2) {
            mgDiffuse(ctx, Math.round(c.x), Math.round(c.y), 18, 13, '#ffe058', 0.42);
          } else if (c.cheepsGustT > 0) {
            mgDiffuse(ctx, Math.round(c.x), Math.round(c.y), 16, 11, '#58e86c', 0.34);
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

        // 14) Glowing Red-Black Burnt Charcoal Hazards
        for (let i = 0; i < coals.length; i++) {
          const cl = coals[i];
          const glowCol = cl.fromCheeps ? '#58e86c' : '#ff4824';
          mgDiffuse(ctx, Math.round(cl.x), Math.round(cl.y), 13, 13, glowCol, 0.44);
          const hs = hazardSpr();
          ctx.drawImage(hs, Math.round(cl.x - hs.width / 2), Math.round(cl.y - hs.height / 2));
        }

        // 15) Parabolic Serve Arcs to the Porcelain Pancake Stack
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

        // 16) Illustrated Top Order Ticket Rail & Chef Fever Gauge
        // Horizontal brass rail
        P.r(16, railY, RW - 32, 3, '#4c3214');
        P.r(16, railY, RW - 32, 1, m.railHi);
        P.r(16, railY + 2, RW - 32, 1, m.railCol);
        P.r(14, railY - 1, 3, 5, m.railHi);
        P.r(RW - 17, railY - 1, 3, 5, m.railHi);

        // Cream paper ticket pinned to brass rail
        if (ticket) {
          const slots = ticket.slots;
          const tw = slots.length * 16 + 10;
          const tx = 22;
          const ty = railY + 2 - Math.round(ticket.slideIn * 8);
          const th = 16;
          // Ticket drop shadow
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(tx + 1, ty + 2, tw, th);
          // Cream parchment paper
          P.r(tx, ty, tw, th, ticket.flashT > 0 ? '#fff6b0' : '#f8f0dc');
          P.r(tx, ty, tw, 1, '#ffffff');
          P.r(tx, ty + th - 1, tw, 1, '#c8b898');
          // Brass push-pin
          P.r(Math.round(tx + tw / 2 - 2), ty - 1, 4, 3, '#d89c36');
          P.p(Math.round(tx + tw / 2 - 1), ty - 1, '#fff0a8');

          // Topping icons & check marks
          for (let i = 0; i < slots.length; i++) {
            const sl = slots[i];
            const ix = tx + 6 + i * 16;
            const iy = ty + 5;
            if (sl.done) {
              P.r(ix - 1, iy - 1, 9, 9, '#d8f4c8');
              miniToppingIcon(ctx, sl.kind, ix, iy);
              P.p(ix + 5, iy + 5, '#1e8c34');
              P.p(ix + 6, iy + 4, '#1e8c34');
              P.p(ix + 4, iy + 4, '#1e8c34');
            } else {
              miniToppingIcon(ctx, sl.kind, ix, iy);
            }
          }
        }

        // Chef Fever Gauge (right side of brass rail)
        const gx = 98;
        const gy = railY + 6;
        const gw = 60;
        const gh = 7;
        P.r(gx - 1, gy - 1, gw + 2, gh + 2, '#1e120a');
        P.r(gx, gy, gw, gh, '#342014');
        const fillFrac = feverT > 0 ? (feverT / FEVER_DUR) : fever;
        const fw = Math.round(clamp(fillFrac, 0, 1) * gw);
        if (fw > 0) {
          P.r(gx, gy, fw, gh, feverT > 0 ? (Math.floor(t * 14) % 2 === 0 ? '#ffe858' : '#ff9824') : '#f0a828');
          P.r(gx, gy, fw, 2, '#fff6b0');
        }
        pxText(P, feverT > 0 ? 'ФЕВЕР!' : 'ЖАР', gx + gw / 2, gy + 1, '#fff8dc', 'center', { shadow: '#180c04' });

        // 17) Dedicated Right-Side Bottom Flambé / Dash Rune Button (!M.quiet only)
        if (!M.quiet) {
          const ready = dashCd <= 0;
          const pressOff = btnPressT > 0 ? 1 : 0;
          const bx = Math.round(btnCx);
          const by = Math.round(btnCy + pressOff);

          if (ready) {
            const pulseA = 0.24 + Math.sin(t * 6) * 0.10;
            mgDiffuse(ctx, bx, by, 18, 18, '#ffbe38', pulseA);
          }

          // Button brass circular socket
          ctx.fillStyle = ready ? '#3a2210' : '#1e1612';
          ctx.beginPath();
          ctx.arc(bx, by, btnSize / 2, 0, Math.PI * 2);
          ctx.fill();

          // Outer brass rim
          ctx.strokeStyle = ready ? '#ffd458' : '#6e5842';
          ctx.lineWidth = ready ? 2 : 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, btnSize / 2 - 1, 0, Math.PI * 2);
          ctx.stroke();

          // Radial cooldown progress arc when recharging (zero rotate!)
          if (!ready) {
            const frac = 1 - clamp(dashCd / DASH_CD, 0, 1);
            ctx.strokeStyle = '#ff9c38';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bx, by, btnSize / 2 - 1, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
            ctx.stroke();
          }

          // Crisp pixel '▲' flame rune icon inside button
          const colA = ready ? '#fff4b8' : '#8c7864';
          const colB = ready ? '#ff9824' : '#604e3e';
          P.r(bx - 1, by - 7, 2, 2, colA);
          P.r(bx - 2, by - 5, 4, 2, colA);
          P.r(bx - 4, by - 3, 8, 2, colB);
          P.r(bx - 5, by - 1, 10, 2, colB);
          P.r(bx - 3, by - 2, 6, 2, colA);
          pxText(P, 'ФЛМ', bx, by + 4, ready ? '#ffe898' : '#8a7662', 'center', { shadow: '#120a04' });

          // Subtle left-side drag-track chevron hint on floor
          if (tall) {
            ctx.save();
            ctx.globalAlpha = 0.30;
            P.r(24, by, 86, 1, '#f4c878');
            P.p(22, by - 1, '#f4c878'); P.p(22, by + 1, '#f4c878');
            P.p(112, by - 1, '#f4c878'); P.p(112, by + 1, '#f4c878');
            ctx.restore();
          }
        }
      },

      down(x, y) {
        hideTip();
        if (hitFlambeBtn(x, y)) {
          triggerDashFlambe();
          return;
        }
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
          triggerDashFlambe();
        }
        ptrDown = false;
      },

      secondTap() {
        triggerDashFlambe();
      },

      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') holdLeft = d;
        if (k === 'ArrowRight' || k === 'KeyD') holdRight = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          triggerDashFlambe();
        }
      },

      st: () => ({
        x: Math.round(px),
        served,
        need,
        cakes: cakes.length,
        flips,
        combo,
        crits,
        ordersDone,
        flambes,
        fever: +fever.toFixed(2),
        feverT: +feverT.toFixed(2),
        dropped,
        coalsHit,
        heatSurge: +heatSurge.toFixed(2),
      }),
    };

    return g;
  }

  return Chef;
});
