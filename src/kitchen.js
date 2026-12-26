'use strict';
// ===== Кухня-гостиная — drawn by hand from the user's photos (IMG_7778 / 7779) =====
// left: Venice photo-wallpaper (canal, palazzi with balconies, gondola) with the brown corner sofa in front (Пуся lives there);
// centre: dark wood kitchen (glass-door upper cabinet, white tiled backsplash, light counter); right: white fridge (= food shop);
// front: black metal table with a smoked-glass top and black chairs with beige floral cushions; floor: light tiles with an ornamental "carpet" of rosettes.
const KITCHEN = (() => {
  const SP = MONKEY.sprite, K = MONKEY.K, IT = K.IT, ITC = K.ITC, R = ROOMS, RW = R.RW, RH = R.RH, FLOOR = R.FLOOR, GROUND = R.GROUND, fur = R.fur, hash = PX.hash;
  // Round 14b #9: the unit is lower (counter top 164, was 140; the upper cabinets came down with it)
  const CEIL = 27, MURAL = 64, CAB = [68, 136], UP = [68, 106], CTR = 164, KET = [114, CTR - 26, 22, 26], MW = [68, CTR - 16, 26, 16], FRIDGE = [138, 84, 38, 142], SOFA = [-4, 176, 72, 58], TABLE = [114, 206], CHAIR = [152, 198], CHAIR2 = [126, 192];
  const WALL_CLOCK = [143, 44, 28, 28], FRIEND_MENU = [116, 44, 24, 20];
  const STOOL = [8, 252, 20, 26]; // Round 14b #8: the wooden step stool lives on the floor by the sofa (x, feet y, w, h)
  const WD = '#4a2a19', WD_L = '#64391f', WD_D = '#2e1a0f';
  // Round 5 D: the stove sits between the microwave and the kettle (a glass-ceramic hob in the counter + a frying pan), the oven is the
  // middle lower cabinet; the cactus moved onto the microwave. Upper doors and drawers open, the candles light, the clock cuckoos…
  const PAN = [94, CTR - 12, 20, 12], OVEN = [92, CTR + 9, 20, FLOOR - 5 - (CTR + 9)], CABS = [0, 1, 2].map((i) => [70 + 22 * i, UP[0] + 2, 20, UP[1] - UP[0] - 4]), DRAWERS = [[70, CTR + 9, 20, 11], [114, CTR + 9, 20, 11]], CANDLES = [118, 199, 16, 18];
  const glassL = (y) => 5 - (y - 6) * 0.13, glassR = (y) => 16 + (y - 6) * 0.13; // the jug widens toward the base
  const S = {
    // IMG_8183: round vintage wooden wall clock with dark-espresso carved frame, cream dial, Roman markers & brass pin
    wall_clock: () => SP(28, 28, () => {}, (d) => {
      const cx = 13.5, cy = 13.5;
      for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
        const r = Math.hypot(x - cx, y - cy);
        if (r > 13.6) continue;
        if (r > 12.6) d.px(x, y, '#1d120d');
        else if (r > 11.4) d.px(x, y, y < 12 ? '#593c2b' : '#3a2419');
        else if (r > 10.2) d.px(x, y, '#261710');
        else if (r > 9.4) d.px(x, y, y < 13 ? '#4d3223' : '#2f1c14');
        else if (r > 8.8) d.px(x, y, '#8f7d64');
        else {
          d.px(x, y, '#f2e8d4');
          if (y < 10) d.px(x, y, '#dfd2ba');
          if (r > 7.8) {
            const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
            if (dx < 0.7 || dy < 0.7) d.px(x, y, '#6e4e2a');
          }
        }
      }
      // Roman numerals / cardinal ticks (XII, III, VI, IX) + 8 hour dots + inner minute ring
      for (let a = 0; a < 12; a++) {
        const th = a * Math.PI / 6;
        const rx = Math.round(cx + Math.sin(th) * 7.2), ry = Math.round(cy - Math.cos(th) * 7.2);
        d.px(rx, ry, '#261e1a');
        if (a % 3 === 0) {
          const rx2 = Math.round(cx + Math.sin(th) * 6.2), ry2 = Math.round(cy - Math.cos(th) * 6.2);
          d.px(rx2, ry2, '#3a2f28');
          if (a === 0 || a === 6) { d.px(rx - 1, ry, '#261e1a'); d.px(rx + 1, ry, '#261e1a'); }
          else { d.px(rx, ry - 1, '#261e1a'); d.px(rx, ry + 1, '#261e1a'); }
        }
      }
      for (let a = 0; a < 16; a++) {
        const th = a * Math.PI / 8;
        d.px(Math.round(cx + Math.sin(th) * 5.1), Math.round(cy - Math.cos(th) * 5.1), '#b6a88e');
      }
      // Subtle glass reflection & brass center pin
      d.px(11, 6, '#fffaf0'); d.px(12, 6, '#fffaf0');
      d.px(13, 13, '#d4a64a'); d.px(14, 13, '#b8882e');
    }),
    // wooden-framed chalkboard «Меню друзей» unlocked after discovering all 4 favorites
    friendMenu: () => SP(24, 20, (a) => {
      a.rbox(0, 0, 24, 20, 1, IT, a.mat('kFmW', '#8a5a34', 2));
      a.box(2, 2, 22, 18, IT, a.mat('kFmB', '#2b3438', 1), { flat: 0.8 });
    }, (d) => {
      d.hline(1, 22, 1, '#a87448'); d.px(11, 0, '#ffd23a'); d.px(12, 0, '#ffd23a');
      const rows = [[5, '#ffffff'], [8, '#efe0b8'], [11, '#ef5a6a'], [14, '#f4cc3a']];
      for (const [y, col] of rows) { d.hline(4, 5, y, col); d.hline(4, 5, y + 1, col); d.hline(8, 18, y, '#dce6dc'); d.hline(8, 15, y + 1, '#9aa8a0'); }
    }),
    sofa: () => SP(SOFA[2], SOFA[3], (a) => { // brown corner sofa: big back cushions, seat, rounded arm, chaise toward us
      const fb = a.mat('kSofa', '#5e4030', 3), fl = a.mat('kSofaL', '#71503d', 3), fd = a.mat('kSofaD', '#46301f', 3);
      a.rbox(0, 4, 70, 40, 5, IT, fd);
      a.rbox(2, 2, 26, 30, 6, IT, fl, { bulge: 0.4 }); a.rbox(24, 2, 48, 30, 6, IT, fl, { bulge: 0.4 }); a.rbox(46, 4, 66, 30, 6, IT, fl, { bulge: 0.4 });
      a.rbox(0, 28, 72, 48, 5, IT, fb, { bulge: 0.3 });
      a.rbox(56, 18, 72, 50, 6, IT, fd, { bulge: 0.3 });
      a.box(4, 48, 10, 58, IT, a.mat('kLeg', '#2a1a10')); a.box(60, 48, 66, 58, IT, a.mat('kLeg', '#2a1a10'));
      a.rbox(6, 22, 30, 34, 3, IT, a.mat('kPlaid', '#6e4a3c', 3));
    }, (d) => { for (let x = 4; x < 56; x += 3) d.px(x, 38, '#4a3022'); for (let y = 8; y < 26; y += 4) { d.px(25, y, '#4a3022'); d.px(47, y, '#4a3022'); } }),
    upper: () => SP(CAB[1] - CAB[0], UP[1] - UP[0], (a) => { // upper cabinets: 2 wood doors + a glass door with dishes in the middle
      const w = a.mat('kWd', WD, 2), wl = a.mat('kWdL', WD_L, 2), W = CAB[1] - CAB[0], H = UP[1] - UP[0];
      a.box(0, 0, W, H, IT, w);
      for (const [x0, x1, glass] of [[2, 22, 0], [24, 44, 1], [46, 66, 0]]) {
        a.rbox(x0, 2, x1, H - 2, 1, IT, wl, { flat: 0.5, bulge: 0.2 });
        a.box(x0 + 3, 5, x1 - 3, H - 5, IT, glass ? a.mat('kGlass', '#8c7a68', 3) : w, glass ? { flat: 0.6 } : { flat: 0.45 });
      }
    }, (d) => { for (const y of [14, 26]) d.hline(28, 39, y, '#d8cfc0'); for (const x of [29, 33, 37]) { d.px(x, 12, '#f4f0e8'); d.px(x, 24, '#f4f0e8'); } d.px(20, 30, '#c8ccd4'); d.px(48, 30, '#c8ccd4'); }),
    lower: () => SP(CAB[1] - CAB[0], FLOOR - CTR + 2, (a) => { // counter + lower cabinets with drawers
      const w = a.mat('kWd', WD, 2), wl = a.mat('kWdL', WD_L, 2), W = CAB[1] - CAB[0], H = FLOOR - CTR + 2;
      a.box(-1, 0, W + 1, 6, IT, a.mat('kTop', '#d9cbb4', 3));
      a.box(0, 6, W, H - 4, IT, w); a.box(0, H - 4, W, H, IT, a.mat('kPlinth', WD_D));
      for (const [x0, x1] of [[2, 22], [24, 44], [46, 66]]) { a.rbox(x0, 9, x1, 20, 1, IT, wl, { flat: 0.5, bulge: 0.2 }); a.rbox(x0, 23, x1, H - 7, 1, IT, wl, { flat: 0.5, bulge: 0.2 }); }
    }, (d) => { const W = CAB[1] - CAB[0]; d.hline(-1, W, 1, '#efe4d0'); for (const x of [8, 30, 52]) { d.hline(x, x + 6, 14, '#c8ccd4'); d.px(x + 13, 30, '#c8ccd4'); d.px(x + 13, 31, '#c8ccd4'); } }),
    fridge: (mag) => SP(FRIDGE[2], FRIDGE[3], (a) => { // tall cool-enamel fridge, freezer drawer at the bottom
      const wh = a.mat('kFr', '#dde4ea'), ch = a.mat('chrome', '#bcc4ce');
      a.rbox(0, 0, 38, 142, 3, IT, wh, { bulge: 0.22 });
      a.box(1, 91, 37, 94, IT, a.mat('kFrGap', '#8894a0'));
      a.rbox(30, 22, 33.5, 60, 1, IT, ch); a.rbox(30, 99, 33.5, 118, 1, IT, ch);
      if (mag) {
        // mini heart magnet (red), polaroid photo, mini banana magnet (yellow), mini cat-head magnet (blue/white)
        a.rbox(7, 27, 13, 33, 1.5, IT, a.mat('magR', '#ef4d6a'));
        a.rbox(14, 38, 25, 51, 1, IT, a.mat('photo', '#ffffff'));
        a.rbox(17, 22, 23, 27, 1, IT, a.mat('magY', '#ffd23a'));
        a.ell(8, 59, 3, 2.8, IT, a.mat('magB', '#59a8ef'));
      }
    }, (d) => {
      // cooler enamel bevel & glossy left reflection streak separating fridge cleanly from warm backsplash
      for (let y = 3; y < 139; y++) {
        if (y >= 91 && y <= 93) continue;
        d.px(2, y, '#f4f8fc'); d.px(3, y, '#eef3f8');
        d.px(35, y, '#b8c4ce'); d.px(36, y, '#a4b2be');
      }
      d.hline(3, 34, 1, '#ffffff');
      d.hline(2, 35, 91, '#7a808a'); d.hline(2, 35, 92, '#b4bac2'); d.hline(2, 35, 94, '#ffffff');
      // handle specular highlights & subtle cast shadow to their right
      for (let y = 23; y < 59; y++) { d.px(30, y, '#ffffff'); d.px(34, y + 1, '#cfd4dc'); }
      for (let y = 100; y < 117; y++) { d.px(30, y, '#ffffff'); d.px(34, y + 1, '#cfd4dc'); }
      // subtle bottom kickplate vent slots
      d.hline(3, 34, 136, '#c6cad2');
      for (let x = 6; x <= 30; x += 4) d.hline(x, x + 2, 138, '#969ca6');
      if (mag) {
        d.hline(15, 25, 51, '#c8ccd4'); d.px(25, 40, '#c8ccd4');
        for (let y = 40; y <= 48; y++) d.hline(16, 23, y, y < 44 ? '#7cc4ee' : '#a8dcf6');
        d.hline(16, 23, 46, '#4fa240'); d.hline(16, 23, 47, '#3c8432'); d.px(18, 42, '#ffe878');
        // crisp recognizable magnets: red heart, curved yellow banana, tiny cat face
        d.px(8, 28, '#ff98aa'); d.px(11, 28, '#ff98aa'); d.px(10, 31, '#b82844');
        d.px(18, 23, '#fff6a8'); d.px(19, 24, '#ffe040'); d.px(20, 25, '#e0b020'); d.px(21, 25, '#9a6820');
        d.px(6, 57, '#d8efff'); d.px(10, 57, '#d8efff'); d.px(7, 59, '#1a2838'); d.px(9, 59, '#1a2838');
      }
      d.px(4, 140, '#888c94'); d.px(34, 140, '#888c94');
    }),
    // black metal table with a smoked-glass top (from the photo): thin legs, a low frame near the floor
    table: () => SP(46, 44, (a) => { a.box(0, 11, 46, 15, IT, a.mat('kGlass', '#36424e'), { flat: 0.85 }); a.box(25, 5, 33, 11, IT, a.mat('kBox', '#d8a850')); }, (d) => {
      const bk = '#141418', hi = '#3a3a44', bl = '#2a2a32', Y = 8;
      d.hline(0, 45, 3 + Y, '#8ea2b2'); for (const [x, y] of [[6, 4], [7, 4], [8, 5], [36, 4], [37, 4], [38, 5]]) d.px(x, y + Y, '#b4c6d4');
      d.hline(1, 44, 7 + Y, bk); d.hline(1, 44, 8 + Y, '#22222a');
      for (const x of [7, 38]) for (let y = 9 + Y; y <= 31 + Y; y++) { d.px(x, y, bl); d.px(x + 1, y, '#1c1c24'); }
      d.hline(7, 38, 27 + Y, bl);
      for (const x of [2, 42]) for (let y = 8 + Y; y <= 35 + Y; y++) { d.px(x, y, bk); d.px(x + 1, y, y % 5 ? '#262630' : hi); }
      d.hline(2, 43, 30 + Y, bk); d.hline(4, 41, 31 + Y, '#2e2e38');
      d.hline(2, 4, 35 + Y, '#0c0c10'); d.hline(41, 43, 35 + Y, '#0c0c10');
    }),
    // black metal chair: arched back with two slats, beige floral seat cushion (no towel on it any more)
    chair: () => SP(22, 52, (a) => { a.rbox(1, 27, 21, 34, 2, IT, a.mat('kCush', '#e8dabc', 3), { flat: 0.5 }); }, (d) => {
      const bk = '#141418', hi = '#3a3a44', bl = '#2c2c34';
      for (const x of [5, 16]) for (let y = 35; y <= 47; y++) { d.px(x, y, bl); d.px(x + 1, y, '#1c1c22'); }
      d.hline(5, 16, 43, bl);
      for (const x of [3, 18]) for (let y = 2; y <= 28; y++) { d.px(x, y, bk); d.px(x + 1, y, '#24242c'); }
      d.hline(4, 17, 1, bk); d.hline(3, 18, 2, bk); d.px(3, 1, hi); d.px(18, 1, hi); d.hline(5, 16, 0, bk); // arched top rail
      d.hline(3, 18, 13, bk); d.hline(3, 18, 24, bk);
      for (const x of [8, 13]) for (let y = 3; y <= 13; y++) { d.px(x, y, bk); d.px(x + 1, y, '#22222a'); }
      for (let y = 3; y <= 23; y += 5) { d.px(4, y, hi); d.px(19, y, hi); }
      for (const [x, y, c] of [[4, 29, '#b08e66'], [8, 30, '#8d9b72'], [11, 29, '#b08e66'], [15, 31, '#8d9b72'], [18, 29, '#b08e66'], [6, 32, '#b08e66'], [13, 32, '#b08e66'], [9, 28, '#c9b08a'], [16, 28, '#c9b08a']]) d.px(x, y, c);
      d.hline(1, 20, 35, bk);
      for (const x of [2, 19]) for (let y = 35; y <= 51; y++) { d.px(x, y, bk); d.px(x - 1, y, '#262630'); }
      d.hline(2, 19, 46, bk); d.px(3, 46, hi); d.hline(1, 4, 51, '#0c0c10'); d.hline(17, 20, 51, '#0c0c10');
    }),
    // electric kettle Polaris PWK 1725CGLD (user's): clear tapered glass jug with measurement marks, brushed-steel collar (spout on the left) + bottom band,
    // black angular handle on the right, black round power base; the blue LED lights the water while it boils (drawn live in dyn)
    kettle: () => SP(KET[2], KET[3], (a) => {
      const stl = a.mat('kSteel', '#b9bcc0'), blk = a.mat('kBlk', '#232328'), gl = a.mat('kGlass2', '#d3e3ec');
      a.rbox(2, 22.5, 20, 26, 1.3, IT, blk, { flat: 0.55 });
      a.tube([[16.5, 4.6, 1.15], [20.3, 4.6, 1.15], [20.9, 6.4, 1.15], [20.9, 15.8, 1.15], [19.9, 17.6, 1.15], [17, 17.6, 1.15]], IT, blk, { flat: 0.5 });
      a.box(3.4, 6, 17.6, 18.5, IT, gl, { clip: (x, y) => x >= glassL(y) && x < glassR(y) });
      a.box(3, 18, 18, 22.6, IT, stl);
      a.box(4.6, 3, 16.4, 6.4, IT, stl);
      a.poly([[5.2, 3.1], [0.6, 3.5], [0.6, 4.7], [5.2, 6.4]], IT, stl);
      a.rbox(6, 1, 15, 3.6, 1, IT, stl);
      a.box(9.5, 0, 12, 1.6, IT, blk, { vb: -0.2 });
    }, (d) => {
      for (const y of [9, 12, 15]) { d.px(6, y, '#93a9b6'); d.px(7, y, '#a9bcc8'); } d.px(6, 10.5 | 0, '#a9bcc8');
      for (let y = 7; y < 18; y++) d.px(14, y, y % 4 ? '#f4fbff' : '#e2eef5');
      d.hline(5, 15, 10, '#bdd5e2'); d.hline(4, 17, 19, '#e8eaec'); d.hline(5, 16, 4, '#e4e6e8'); d.px(10, 24, '#3a3a40');
    }),
    // black microwave: smoked dark-blue glass door with bevel, crisp green clock display, buttons, dial
    micro: () => SP(MW[2], MW[3], (a) => {
      a.rbox(0, 0, MW[2], MW[3], 1, IT, a.mat('kMwB', '#22242c'), { flat: 0.5 });
      a.rbox(2, 2, 18, 14, 0.8, IT, a.mat('kMwW', '#161c28'), { flat: 0.4, bulge: 0 });
      a.ell(22.5, 10.5, 2, 2, IT, a.mat('kMwD', '#323540'), { flat: 0.55 });
    }, (d) => {
      d.hline(1, 24, 0, '#3a3d4a'); d.hline(2, 17, 2, '#2a3448'); d.hline(2, 17, 13, '#0e121a');
      d.hline(20, 24, 2, '#102418'); d.hline(20, 24, 3, '#2fbf66'); d.px(20, 3, '#8effbc'); d.px(22, 3, '#8effbc'); d.px(24, 3, '#8effbc');
      for (const x of [20, 22, 24]) d.px(x, 6, '#5a606e');
      d.px(22, 9, '#767c8a'); d.px(23, 10, '#22252c');
      for (let k = 0; k < 5; k++) { d.px(4 + k, 10 - k, '#3c4c68'); d.px(5 + k, 10 - k, '#52688c'); d.px(10 + k, 11 - k, '#2c384e'); }
      d.hline(1, 24, 15, '#121318');
    }),
  };
  const spr = (k, ...a) => fur('kit_' + k + a.join('_'), () => S[k](...a));
  // ---------- painted parts ----------
  function mural(P) { // Venice photo-wallpaper in warm sepia: a canal running away between tall palazzi (arched windows, balconies), sky in the gap, a gondola
    const y0 = CEIL + 10, y1 = FLOOR - 6, W = MURAL, L = [22, 92, 148], Rr = [44, 88, 148];
    R.vgrad(P, 0, y0, W, 118, ['#eeddc0', '#f5e7ca', '#f2d9aa', '#e5c188']);
    // subtle soft clouds in the distant Venetian sky
    P.r(24, 48, 12, 2, '#fbf4e4'); P.r(27, 46, 7, 2, '#fff9ec');
    P.r(34, 55, 9, 2, '#f9efdc');
    // far end of the canal: bell tower (campanile) with belfry + spire, sunlit ochre facades, arched stone bridge
    P.r(L[0], 86, Rr[0] - L[0], 62, '#d8b27c');
    P.r(L[0], 86, Rr[0] - L[0], 2, '#b8764a'); // terracotta roofline
    P.r(29, 60, 6, 28, '#c89b64'); P.r(34, 60, 1, 28, '#a47846'); // campanile shaft + shade
    P.r(28, 58, 8, 3, '#b47448'); P.r(30, 55, 4, 3, '#c48454'); P.r(31, 53, 2, 2, '#9a5e36'); // pyramid spire
    P.r(30, 64, 4, 4, '#6e4428'); P.p(31, 64, '#f0d8a8'); P.p(33, 64, '#f0d8a8'); // belfry arches
    for (let x = L[0] + 2; x < Rr[0] - 1; x += 4) for (let y = 92; y < 134; y += 7) {
      P.r(x, y, 2, 4, '#8e603a'); P.p(x, y, '#c2905c'); P.r(x, y + 4, 2, 1, '#e8cfa4');
    }
    // arched Rialto-style stone bridge + dark water shadow underneath
    for (let x = L[0]; x < Rr[0]; x++) {
      const arch = Math.round(Math.sin((x - L[0]) / (Rr[0] - L[0]) * Math.PI) * 5);
      const y = 138 - arch;
      P.r(x, y, 1, 4, '#e5cfa4'); P.p(x, y, '#faf0d8'); P.p(x, y + 4, '#9a7a52');
      if (arch > 1) P.r(x, y + 5, 1, Math.min(8, 148 - (y + 5)), '#4a5240');
    }
    // facades in perspective: left (warm shadow), right (sunlit Venetian ochre/terracotta)
    const facade = (xa, xb, ya0, ya1, yb0, yb1, c, cRoof, cd, litSide) => {
      const n = Math.abs(xb - xa), sg = Math.sign(xb - xa);
      for (let i = 0; i <= n; i++) {
        const x = xa + sg * i, k = i / n, ta = ya0 + (yb0 - ya0) * k, tb = ya1 + (yb1 - ya1) * k;
        const baseC = PX.shade(c, 1.04 - k * 0.16);
        P.r(x, Math.round(ta), 1, Math.round(tb - ta), baseC);
        P.r(x, Math.round(ta), 1, 3, cRoof);
        if (i % 5 === 0) P.r(x, Math.round(ta) + 3, 1, Math.round(tb - ta) - 3, PX.shade(baseC, 0.94));
      }
      for (let col = 0; col < 5; col++) {
        const k = 1 - Math.pow(0.75, col + 1) * 0.92, k2 = k + Math.pow(0.75, col + 1) * 0.44;
        const x = Math.round(xa + sg * n * k), w = Math.max(2, Math.round(n * (k2 - k) * 0.72));
        const ta = ya0 + (yb0 - ya0) * k, tb = ya1 + (yb1 - ya1) * k, hh = tb - ta;
        for (let r = 0; r < 5; r++) {
          const wy = Math.round(ta + hh * (0.09 + r * 0.17)), wh = Math.max(3, Math.round(hh * 0.095));
          const wx = sg > 0 ? x : x - w + 1;
          P.r(wx, wy, w, wh, cd);
          if (w >= 3) {
            const archC = PX.shade(c, 1 - k * 0.14), trimC = litSide ? '#ebd2a4' : '#caa874';
            P.p(wx, wy, archC); P.p(wx + w - 1, wy, archC);
            if (w >= 5) P.r(wx + 1, wy - 1, w - 2, 1, trimC);
          } // arched top corners with stone trim
          P.r(wx, wy + wh, w, 1, litSide ? '#ebd2a4' : '#caa874'); // stone sill
          if (r % 2 === 1 && w >= 2) { // wrought-iron Venetian balcony
            P.r(wx - 1, wy + wh + 1, w + 2, 1, '#3e2416');
            for (let bx = wx; bx < wx + w; bx += 2) P.p(bx, wy + wh, '#5a3822');
          }
        }
      }
    };
    facade(0, L[0], y0, y1 - 30, L[1] - 6, L[2], '#b4824c', '#8c4c2c', '#563620', false);
    facade(W - 1, Rr[0], y0 + 4, y1 - 40, Rr[1] - 2, Rr[2] - 2, '#ce9a5e', '#a45a36', '#664026', true);
    // canal water: rich teal-olive Venetian water with warm facade reflections & golden ripples
    for (let y = 148; y < y1; y++) {
      const k = (y - 148) / (y1 - 148);
      const xl = Math.round(L[0] * (1 - k) - 2 * k), xr = Math.round(Rr[0] + (W - Rr[0]) * Math.min(1, k * 1.6));
      P.r(xl, y, xr - xl, 1, k < 0.25 ? '#7c8c72' : k < 0.55 ? '#617458' : '#4d5e45');
      // subtle facade reflection bands near canal edges
      P.r(xl, y, Math.min(5, xr - xl), 1, '#7a684a');
      P.r(Math.max(xl, xr - 5), y, Math.min(5, xr - xl), 1, '#8c7450');
    }
    for (let k = 0; k < 36; k++) {
      const y = 150 + Math.floor(hash(k, 2, 51) * (y1 - 152)), x = 6 + Math.floor(hash(k, 1, 51) * (W - 12));
      const gold = k % 4 === 0 && x >= 18 && x <= 42;
      P.r(x, y, 2 + (k % 4), 1, gold ? '#f6d482' : k % 3 === 0 ? '#dfb676' : k % 2 ? '#a2ae8c' : '#404e3a');
    }
    // static moored gondola moved to dyn() so live gondola never collides with it
    // warm sunlit haze at top + 2px vertical wood trim bead & crisp corner shadow next to beige plaster wall
    P.ctx.globalAlpha = 0.14; P.r(0, y0, W, 44, '#fff4d8'); P.ctx.globalAlpha = 0.24; P.r(W - 3, y0, 3, y1 - y0, '#3a2030'); P.ctx.globalAlpha = 1;
    P.r(W - 2, y0, 2, y1 - y0, '#6a4228'); P.r(W - 2, y0, 1, y1 - y0, '#8f5e3b');
  }
  function backsplash(P) { const x0 = CAB[0], w = CAB[1] - CAB[0], y0 = UP[1], h = CTR - UP[1];
    P.r(x0, y0, w, h, '#f2efe8'); for (let y = y0; y < y0 + h; y += 6) P.r(x0, y, w, 1, '#d9d3c8'); for (let y = y0; y < y0 + h; y += 6) for (let x = x0 + ((y - y0) / 6 % 2) * 4; x < x0 + w; x += 8) P.r(x, y, 1, 6, '#d9d3c8');
    // subtle glossy top highlights on tiles + ambient occlusion under upper cabinets
    for (let y = y0 + 1; y < y0 + h; y += 6) P.r(x0, y, w, 1, '#faf8f2');
    P.r(x0 + 22, y0 + 12, 24, 16, '#e3d6bc'); P.r(x0 + 22, y0 + 12, 24, 1, '#cbbba0');
    // 2x2 majolica diamond tiles (no noisy 1px salt-and-pepper dots)
    for (const dx of [26, 32, 38]) for (const dy of [15, 21]) {
      const tc = ((dx + dy) >> 1) % 2 ? '#c46448' : '#b4864e';
      P.r(x0 + dx, y0 + dy, 2, 2, tc);
      P.p(x0 + dx + 2, y0 + dy, '#f5ecda');
      P.p(x0 + dx, y0 + dy + 2, '#9c8a6c');
    }
    P.ctx.globalAlpha = 0.18; P.r(x0, y0, w, 3, '#2e1a0f'); P.ctx.globalAlpha = 0.08; P.r(x0, y0 + 3, w, 2, '#2e1a0f'); P.ctx.globalAlpha = 1;
  }
  function oven(P) { // built-in oven in the middle lower cabinet: black control strip with 4 steel knobs + orange clock, black door with a dark window and a steel bar handle
    const [x, y, w, h] = OVEN; P.r(x, y, w, 10, '#1c1c22'); P.r(x, y, w, 1, '#3a3a44'); P.r(x, y + 9, w, 1, '#101014');
    for (const kx of [94, 98, 106, 110]) { P.r(kx - 1, y + 4, 3, 3, '#b9bcc0'); P.p(kx, y + 4, '#e8eaec'); P.p(kx, y + 6, '#6a6a70'); }
    P.r(101, y + 4, 4, 2, '#1a0c04'); P.p(101, y + 4, '#ffb43a'); P.p(102, y + 5, '#ffb43a'); P.p(104, y + 4, '#ffb43a'); P.p(104, y + 5, '#ffb43a');
    const dy = y + 12, dh = y + h - dy; P.r(x, dy, w, dh, '#26262c'); P.r(x, dy, w, 1, '#44444e'); P.r(x, dy + dh - 1, w, 1, '#141418');
    P.r(x + 2, dy + 2, w - 4, 2, '#c8ccd2'); P.r(x + 2, dy + 4, w - 4, 1, '#7a7e86'); P.p(x + 3, dy + 1, '#9a9ea6'); P.p(x + w - 4, dy + 1, '#9a9ea6');
    P.r(x + 3, dy + 7, w - 6, dh - 12, '#121216'); P.r(x + 3, dy + 7, w - 6, 1, '#2a2a32');
    for (const ry of [dy + 15, dy + 23]) P.r(x + 4, ry, w - 8, 1, '#30303a');
    for (let k = 0; k < 6; k++) P.p(x + 5 + k, dy + 14 - k, '#3a3a46');
  }
  function hob(P) { // glass-ceramic hob set into the counter, seen nearly edge-on (the pan stands on it; it glows red while cooking)
    P.r(PAN[0] - 1, CTR - 1, PAN[2] + 2, 2, '#1e1e24'); P.r(PAN[0] - 1, CTR - 1, PAN[2] + 2, 1, '#3c3c46'); P.p(PAN[0] + 2, CTR - 1, '#6a6a78');
  }
  function floor(ctx, P, H = RH, noVig) { // light tiles + ornamental carpet (border band, rosettes); Round 25: H — further down (FILL)
    P.r(0, FLOOR, RW, H - FLOOR, '#e8dcc4');
    for (let y = FLOOR; y < H; y += 16) P.r(0, y, RW, 1, '#d4c6ac'); for (let y = FLOOR; y < H; y += 16) for (let x = ((y - FLOOR) / 16 % 2) * 15; x < RW; x += 30) P.r(x, y, 1, 16, '#d4c6ac');
    const bx = 14, by = FLOOR + 14, bw = 152, bh = 66;
    P.r(bx, by, bw, 4, '#b98a52'); P.r(bx, by + bh - 4, bw, 4, '#b98a52'); P.r(bx, by, 4, bh, '#b98a52'); P.r(bx + bw - 4, by, 4, bh, '#b98a52');
    for (let x = bx + 2; x < bx + bw - 2; x += 4) { P.p(x, by + 1, '#e8d0a0'); P.p(x + 2, by + bh - 2, '#e8d0a0'); }
    for (const [cx, cy] of [[54, by + 33], [126, by + 33]]) { P.ell(cx, cy, 15, 9, '#d8c49c'); P.ell(cx, cy, 11, 6.5, '#efe2c8'); for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; P.p(Math.round(cx + Math.cos(an) * 9), Math.round(cy + Math.sin(an) * 5.4), '#a8784a'); } P.ell(cx, cy, 3, 2, '#b98a52'); }
    ctx.globalAlpha = 0.30; P.r(0, FLOOR, RW, 1, '#2a1620'); ctx.globalAlpha = 0.20; P.r(0, FLOOR + 1, RW, 1, '#2a1620');
    for (let j = 2; j < 14; j++) { ctx.globalAlpha = 0.18 * (1 - j / 14); P.r(0, FLOOR + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1;
    if (!noVig) { for (let j = 0; j < 30; j++) { ctx.globalAlpha = 0.12 * (j / 30); P.r(0, H - 30 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1; }
  }
  // ---------- builders ----------
  function bg(ctx, P, H, ph, curH = RH) {
    const it = H.items, tall = typeof HOME !== 'undefined' && HOME.topY && HOME.topY() > 0;
    P.r(0, 0, RW, CEIL, '#ece7e0');
    if (tall) { ctx.globalAlpha = 0.06; P.r(0, CEIL - 3, RW, 3, '#3a2030'); ctx.globalAlpha = 1; }
    else R.dither(P, 0, 0, RW, 10, '#e0dad2', '#ece7e0', 0.5);
    for (const x of [30, 90, 150]) { P.r(x - 3, 19, 7, 1, '#bfb6a8'); P.r(x - 2, 20, 5, 1, '#fff8dc'); }
    R.plaster(P, MURAL, CEIL + 10, RW - MURAL, FLOOR - CEIL - 10, '#e9d3b4', '#dfc6a4', '#f0dcc0', 61);
    mural(P);
    R.cornice(P, CEIL);
    P.r(0, FLOOR - 6, RW, 6, '#3a2216'); P.r(0, FLOOR - 6, RW, 1, '#5a3622');
    backsplash(P);
    R.wallAt(ctx, spr('upper'), CAB[0], UP[0], 2);
    R.wallAt(ctx, spr('lower'), CAB[0], CTR, 2, FLOOR + 2);
    oven(P); hob(P);
    if (it.micro) { P.shadow(MW[0] + 13, CTR, 14, 1.5, 0.26); R.sprAt(ctx, spr('micro'), MW[0], MW[1]); } // Round 9 #2: the microwave and the kettle are bought
    if (it.kettle) { P.shadow(KET[0] + 11, CTR, 9, 1.5, 0.25); R.sprAt(ctx, spr('kettle'), KET[0], KET[1]); }
    if (it.cactus) { const cy = cactusY(it); P.shadow(MW[0] + 13, cy + 21, 5.5, 1.3, 0.26); R.sprAt(ctx, fur('cactus', R.FUR.cactus), MW[0] + 6, cy); } // on the microwave, or on the counter without it
    if (it.clock && !it.wall_clock) R.wallAt(ctx, fur('clock', R.FUR.clock), 146, 56, 2);
    if (it.wall_clock) R.wallAt(ctx, spr('wall_clock'), WALL_CLOCK[0], WALL_CLOCK[1], 2);
    if (it.friendMenu) R.wallAt(ctx, spr('friendMenu'), FRIEND_MENU[0], FRIEND_MENU[1], 2);
    P.shadow(157, FLOOR + 2, 20, 3, 0.28); R.wallAt(ctx, spr('fridge', it.magnets ? 1 : 0), FRIDGE[0], FRIDGE[1], 3);
    floor(ctx, P, curH);
    if (it.lamp) { P.shadow(62, FLOOR + 4, 10, 2.5, 0.28); R.wallAt(ctx, fur('lamp', R.FUR.lamp), 50, FLOOR - 92, 3); }
    P.shadow(32, SOFA[1] + SOFA[3] - 1, 36, 4, 0.3); R.sprAt(ctx, spr('sofa'), SOFA[0], SOFA[1]);
    P.shadow(TABLE[0] + 23, TABLE[1] + 44, 28, 3, 0.25);
    P.shadow(TABLE[0] + 4, TABLE[1] + 44, 4, 1.4, 0.30); P.shadow(TABLE[0] + 42, TABLE[1] + 44, 4, 1.4, 0.30);
    P.shadow(STOOL[0] + 10, STOOL[1] + 1, 10, 2.2, 0.26);
  }
  // ---------- live things: the kettle boils (blue LED lights the water, bubbles, then steam), the microwave runs (warm window, turntable) ----------
  function kettleLive(ctx, P, t, k) {
    const [x0, y0] = KET;
    if (k && k.ph === 'boil') {
      const e = Math.min(1, k.t / 0.35), hot = Math.min(1, k.t / 4.5);
      for (let y = 10; y < 18; y++) { const l = Math.ceil(glassL(y)) + 1, r = Math.floor(glassR(y)) - 1; ctx.globalAlpha = (0.62 + 0.12 * hot) * e; P.r(x0 + l, y0 + y, r - l, 1, y < 13 ? '#5ab4ff' : y < 16 ? '#3d8bff' : '#2a6cff'); }
      ctx.globalAlpha = e; P.r(x0 + 8, y0 + 18, 6, 1, '#7fd0ff'); P.r(x0 + 10, y0 + 24, 2, 1, '#8fe0ff');
      const n = 2 + Math.floor(hot * 9);
      for (let i = 0; i < n; i++) { const ph = (t * (1.3 + hot) + i * 0.37) % 1, bx = x0 + 6 + Math.floor(hash(i, 3, 7) * 10); ctx.globalAlpha = 0.9 * e; P.p(bx + (ph > 0.5 ? 1 : 0), Math.round(y0 + 17 - ph * 7), '#e6f6ff'); if (hot > 0.4 && i % 3 === 0) P.p(bx + 1, Math.round(y0 + 16 - ph * 7), '#ffffff'); }
      if (hot > 0.55) { const rck = Math.sin(t * (16 + hot * 18)), lx = rck > 0.35 ? 1 : 0, rx = rck < -0.35 ? 1 : 0; P.r(x0 + 6, y0 + 2 - lx, 5, 2, '#2d2d34'); P.r(x0 + 11, y0 + 2 - rx, 4, 2, '#2d2d34'); P.r(x0 + 7, y0 + 1 - Math.max(lx, rx), 7, 1, '#5a5a64'); }
      if (hot > 0.75) { ctx.globalAlpha = 0.8; for (let i = 0; i < 4; i++) P.p(x0 + 6 + ((t * 9 + i * 3) | 0) % 10, y0 + 10, '#f4fbff'); }
      R.pool(ctx, x0 + 11, y0 + 14, 15, 13, '#3a8cff', 0.14 * e);
      ctx.globalAlpha = 1;
      if (k.t > 2.6) R.steam(ctx, P, x0 + 1, y0 + 2, t * 1.4, '#ffffff');
    } else if (k && k.ph === 'steam') {
      const f = Math.max(0, 1 - k.t / 4.5); ctx.globalAlpha = 0.5 * f; P.r(x0 + 5, y0 + 7, 11, 3, '#ffffff'); ctx.globalAlpha = 1;
      for (let j = 0; j < 2; j++) { const ph = (t * 0.7 + j * 0.5) % 1; ctx.globalAlpha = 0.6 * f * (1 - ph); P.circ(x0 + 1 + Math.sin(ph * 6 + j) * 3, y0 + 2 - ph * 24, 1.6 + ph * 3, '#ffffff'); }
      ctx.globalAlpha = 1;
    }
  }
  function microLive(ctx, P, t, m) {
    const [x0, y0] = MW;
    if (m && m.ph === 'run') {
      const vib = Math.floor(t * 16) & 3;
      const humY = vib === 1 ? -1 : 0, humX = vib === 3 ? 1 : 0;
      const pulse = 0.85 + 0.15 * Math.sin(t * 7);
      const warm = Math.min(1, 0.65 + (m.t || 0) * 0.12) * pulse;
      if (humY) P.r(x0, y0 + humY, 27, 1, '#262630');
      ctx.globalAlpha = 0.88 * warm; P.r(x0 + 3 + humX, y0 + 3 + humY, 14, 10, '#ffcf6a'); ctx.globalAlpha = 1;
      P.r(x0 + 3 + humX, y0 + 3 + humY, 14, 1, '#ffe7a8');
      // rotating glass turntable + orbiting pixel mug with 4-quadrant handle
      const ang = t * 4.2, sw = Math.round(Math.sin(ang) * 3.6), front = Math.cos(ang) > 0;
      P.ell(x0 + 10 + humX, y0 + 11 + humY, 5.5, 1.3, '#e8c070');
      P.p(x0 + 10 + humX + Math.round(Math.sin(ang + 1.5) * 4), y0 + 11 + humY, '#fff2c8');
      const mx = x0 + 8 + humX + sw, my = y0 + 7 + humY + (front ? 1 : 0);
      P.r(mx, my, 5, 4, front ? '#d45840' : '#a83e2c');
      P.r(mx, my, 5, 1, '#f09064');
      const hSide = Math.cos(ang + 1.2);
      if (hSide > 0.35) P.r(mx + 5, my + 1, 1, 2, '#f09064');
      else if (hSide < -0.35) P.r(mx - 1, my + 1, 1, 2, '#d45840');
      else if (front) P.p(mx + 2, my + 2, '#ffe0c0');
      R.pool(ctx, x0 + 10, y0 + 8, 16, 12, '#ffb040', 0.18 * warm);
      const dotPh = Math.floor(t * 8) & 3;
      const ledA = 0.45 + 0.55 * Math.sin(t * 6.5);
      ctx.globalAlpha = ledA; P.r(x0 + 20, y0 + 3, 5, 1, '#7dffb0');
      P.p(x0 + 20 + dotPh, y0 + 5, '#7dffb0'); ctx.globalAlpha = 1;
      // vent heat ripple
      const hp = (t * 0.9) % 1;
      ctx.globalAlpha = 0.35 * (1 - hp); P.r(x0 + 5 + Math.round(Math.sin(hp * 8) * 1.5), y0 - 2 - Math.round(hp * 8), 3, 1, '#ffe6b8'); ctx.globalAlpha = 1;
    } else if (m && m.ph === 'ding') {
      const bounce = m.t < 0.28 ? -Math.round(Math.sin((m.t / 0.28) * Math.PI) * 2) : 0;
      const onA = 0.5 + 0.5 * Math.sin(m.t * 14); ctx.globalAlpha = onA; P.r(x0 + 20, y0 + 3 + bounce, 5, 1, '#b6ffd4'); ctx.globalAlpha = 1;
      if (m.t < 0.38) {
        const rk = m.t / 0.38, rad = Math.round(4 + rk * 9);
        R.pool(ctx, x0 + 10, y0 + 8, 14, 10, '#ffe898', 0.28 * (1 - rk));
        ctx.globalAlpha = 0.85 * (1 - rk);
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) P.r(x0 + 10 + dx * rad, y0 + 8 + dy * Math.round(rad * 0.7), 2, 1, '#fff6c8');
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.p(x0 + 10 + dx * Math.round(rad * 0.7), y0 + 8 + dy * Math.round(rad * 0.5), '#ffd27a');
        ctx.globalAlpha = 1;
      }
      for (let j = 0; j < 3; j++) { const ph = (t * 0.65 + j * 0.33) % 1; ctx.globalAlpha = 0.45 * (1 - ph) * Math.max(0, 1 - m.t / 1.6); P.r(x0 + 6 + j * 4 + Math.round(Math.sin(ph * 6 + j) * 1.5), y0 - 1 - Math.round(ph * 14), 2, 1, '#ffffff'); }
      ctx.globalAlpha = 1;
    }
  }
  // ---------- the fridge opens while he rummages in it (walk-to trip): cold light, glass shelves with food;
  // the door (hinge on the left, handle on the right) swings toward us and ends up as a narrow panel left of the fridge ----------
  function fridgeOpen(ctx, P, t, k, mouseK = -1) {
    const [x0, y0, W] = FRIDGE, DH = 92, e = 1 - Math.pow(1 - Math.min(1, k), 2), ix = x0 + 2, iw = W - 4, iy = y0 + 2, ih = DH - 3, OL = '#2a3d52';
    P.r(ix, iy, iw, ih, '#7394ad'); P.r(ix, iy, iw, 3, '#a4c0d4'); P.r(ix, iy + 3, iw, 2, '#8daac0');
    P.r(ix, iy, 1, ih, '#6a8ba4'); P.r(ix + iw - 1, iy, 1, ih, '#6a8ba4'); P.r(ix, iy + ih - 1, iw, 1, '#587890');
    // Top thermostat dial & cold ceiling bulb housing (IMG_1074 / 1075)
    P.r(ix + 10, iy + 1, 13, 4, '#eef3f6'); P.r(ix + 11, iy + 2, 3, 3, '#d4dbe0'); P.p(ix + 12, iy + 3, '#9aa4ae'); P.r(ix + 16, iy + 1, 6, 3, '#fff9d6'); P.r(ix + 17, iy + 2, 4, 1, '#ffffff');
    for (const r of [27, 51, 73]) { P.r(ix + 1, y0 + r, iw - 2, 1, '#5a7890'); P.r(ix + 1, y0 + r - 1, iw - 2, 1, '#e8f6ff'); }
    // top shelf: milk, cheese, eggs (crisp 1px dark outlines)
    P.r(ix + 2, y0 + 15, 7, 12, OL); P.r(ix + 3, y0 + 16, 5, 10, '#ffffff'); P.r(ix + 3, y0 + 20, 5, 3, '#4f8ee8'); P.r(ix + 4, y0 + 14, 3, 2, '#dcdcdc');
    P.r(ix + 10, y0 + 21, 9, 6, OL); P.r(ix + 11, y0 + 22, 7, 4, '#ffd23a'); P.r(ix + 11, y0 + 22, 7, 1, '#ffe88a'); P.p(ix + 13, y0 + 24, '#e0a91a'); P.p(ix + 16, y0 + 25, '#e0a91a');
    for (const ex of [21, 25, 29]) { P.r(ix + ex - 1, y0 + 22, 4, 5, OL); P.r(ix + ex, y0 + 23, 2, 3, '#fbf2e4'); P.p(ix + ex, y0 + 23, '#ffffff'); }
    // second shelf: jam, apples, bananas
    P.r(ix + 2, y0 + 41, 8, 10, OL); P.r(ix + 3, y0 + 42, 6, 8, '#c8304a'); P.r(ix + 3, y0 + 40, 6, 2, '#e8b830'); P.p(ix + 4, y0 + 44, '#ff7a8a');
    for (const ax of [13, 18]) { P.circ(ix + ax, y0 + 47.5, 3.0, OL); P.circ(ix + ax, y0 + 47.5, 2.2, '#e8453c'); P.p(ix + ax - 1, y0 + 46, '#ff9a8a'); P.p(ix + ax, y0 + 44, '#5a3a20'); }
    P.r(ix + 22, y0 + 46, 11, 4, OL); P.r(ix + 23, y0 + 47, 9, 2, '#f4d03a'); P.r(ix + 23, y0 + 47, 9, 1, '#ffe88a'); P.p(ix + 22, y0 + 48, '#6b4a1f');
    // third shelf: cake, sausage, a bottle
    P.r(ix + 2, y0 + 65, 11, 8, OL); P.r(ix + 3, y0 + 66, 9, 6, '#fff4e2'); P.r(ix + 3, y0 + 66, 9, 2, '#ff9ab8'); P.p(ix + 7, y0 + 65, '#e8453c');
    P.r(ix + 14, y0 + 68, 12, 5, OL); P.r(ix + 15, y0 + 69, 10, 3, '#b04a3a'); P.r(ix + 15, y0 + 69, 10, 1, '#d8705a'); P.p(ix + 15, y0 + 70, '#e8c0a0');
    P.r(ix + 27, y0 + 58, 6, 15, OL); P.r(ix + 28, y0 + 59, 4, 13, '#3f9a4a'); P.r(ix + 29, y0 + 56, 2, 3, '#3f9a4a'); P.p(ix + 29, y0 + 61, '#8fd36c');
    // crisper with greens and a carrot
    P.r(ix + 2, y0 + 76, iw - 4, 12, '#8ab49c'); P.r(ix + 2, y0 + 76, iw - 4, 1, '#e8f8ee');
    for (let j = 0; j < 5; j++) { P.circ(ix + 6 + j * 6, y0 + 80, 3.0, '#2a4a36'); P.circ(ix + 6 + j * 6, y0 + 80, 2.3, j % 2 ? '#6cc24a' : '#4f9a3a'); }
    P.r(ix + 9, y0 + 82, 6, 2, '#f08a2a');
    // Plush dark-grey toy mouse tucked left of the thermostat (bounces/dangles on its black cord tail when tapped)
    if (e > 0.35) {
      const drop = mouseK >= 0 ? Math.sin(Math.min(1, mouseK) * Math.PI) * 11 * Math.abs(Math.cos(mouseK * Math.PI * 2.5)) : 0;
      const sway = mouseK >= 0 ? Math.round(Math.sin(mouseK * Math.PI * 5) * 2.5) : 0;
      const mx = ix + 5 + sway, my = Math.round(y0 + 7 + drop), tw = Math.floor(t * 5) & 3;
      const tx1 = [0, 1, 0, -1][tw], tx2 = [-1, 0, 1, 0][tw], wh = ((t * 0.35) % 1) > 0.92 ? -1 : 0;
      P.line(ix + 5, y0 + 4, mx, my, '#16161a');
      if (mouseK < 0) { P.p(ix + 4 + tx1, y0 + 11, '#16161a'); P.p(ix + 3 + tx2, y0 + 12, '#16161a'); }
      P.ell(mx, my + 1, 3.8, 2.5, '#3b3d42'); P.r(mx - 2, my, 5, 2, '#4e5158'); // plush charcoal body
      P.p(mx - 2, my - 1, '#4b4e56'); P.p(mx + 1, my - 1, '#4b4e56'); // felt ears
      P.p(mx - 1, my + 1, '#0e0e12'); P.p(mx + 2, my + 1, '#0e0e12'); // bead eyes
      P.p(mx - 3, my + 2 + wh, '#e8e4dc'); P.p(mx + 3, my + 2 + wh, '#e8e4dc'); // white whiskers
    }
    if (e > 0.3) {
      ctx.globalAlpha = 0.22 * e;
      for (let m = 0; m < 4; m++) {
        const ph = (t * 0.55 + m * 0.25) % 1, mx = Math.round(ix + 5 + m * 8 + Math.sin(ph * 5 + m) * 2), my = Math.round(y0 + 30 + ph * 56);
        P.ell(mx, my, 4 + ph * 2.5, 2 + ph, '#e6f6ff');
      }
      ctx.globalAlpha = 1;
    }
    R.pool(ctx, x0 + 19, y0 + 11, 18, 10, '#dff4ff', 0.045 * e);
    const xe = Math.round(x0 + W - (W + 12) * e); // the free edge of the door
    if (xe > x0 + 1) { // still turning: its white outside with the handle covers part of the inside
      P.r(x0, y0, xe - x0, DH, '#f2f2ee'); P.r(xe - 1, y0, 1, DH, '#c8c8c4'); P.r(x0, y0, xe - x0, 1, '#ffffff'); if (xe - x0 > 8) P.r(xe - 6, y0 + 22, 2, 38, '#c2c8d0');
    } else if (xe < x0 - 1) { // wide open: its inner side with door shelves (bottles); the free edge is nearer to us, so a bit taller
      const L = x0 - xe, BC = ['#e8453c', '#ffffff', '#f2a03a', '#3f9a4a'];
      for (let x = xe; x < x0; x++) { const fr = (x0 - x) / L, top = Math.round(y0 - 3 * fr), bot = Math.round(y0 + DH + 3 * fr); P.r(x, top, 1, bot - top, x === xe ? '#c8c8c4' : '#eceee8'); P.p(x, top, '#ffffff'); }
      for (const r of [20, 44, 68]) for (let x = xe + 1; x < x0; x++) { const fr = (x0 - x) / L, y = Math.round(y0 + r + (r - DH / 2) / (DH / 2) * 3 * fr); P.p(x, y, '#b4bab4'); P.p(x, y - 1, BC[(x + r) % 4]); P.p(x, y - 2, BC[(x + r) % 4]); }
    }
  }
  // ---------- Round 5 D: live gag parts ----------
  function pcol(done, burnt) { if (burnt && done > 0.6) return ['#3a2418', '#5a3a26']; if (burnt && done > 0.3) return ['#8a5a30', '#a8703a']; return done < 0.15 ? ['#f2e2a8', '#fff2c8'] : done < 0.4 ? ['#ecc878', '#f8e0a0'] : ['#d89a48', '#f0c070']; }
  function stoveLive(ctx, P, t, c) { // the hob glow, the frying pan and what is in it
    const [x0, y0, w] = PAN, cx = x0 + 10, glow = c ? c.glow : 0;
    if (glow > 0) { const col = glow > 0.6 ? '#ff4a1e' : glow > 0.3 ? '#e83a1a' : '#a8301c'; P.r(x0 + 1, CTR - 1, w - 2, 1, col); P.r(x0 + 3, CTR, w - 6, 1, PX.shade(col, 0.8)); if (glow > 0.6) { P.p(x0, CTR - 1, '#c8301a'); P.p(x0 + w - 1, CTR - 1, '#c8301a'); }
      R.pool(ctx, cx, CTR - 1, 14, 6, '#ff5a2a', 0.20 * glow); }
    // the pan: dark body, a lighter rim, the handle sticking out to the left over the microwave corner
    P.r(x0 + 4, y0 + 5, 13, 5, '#2a2a30'); P.r(x0 + 5, y0 + 10, 11, 1, '#1e1e24'); P.r(x0 + 4, y0 + 5, 1, 4, '#3e3e48');
    P.ell(cx + 0.5, y0 + 4.5, 7.5, 2.2, '#4a4a56'); P.ell(cx + 0.5, y0 + 4.6, 6, 1.4, '#16161a');
    P.r(x0 - 3, y0 + 6, 7, 2, '#26262c'); P.r(x0 - 3, y0 + 6, 7, 1, '#4a4a54'); P.p(x0 - 4, y0 + 7, '#1a1a1e');
    if (!c) return;
    if (c.inPan) {
      if (c.lump) { P.ell(cx, y0 + 3, 3.5, 2.2, '#2a1a12'); P.p(cx - 2, y0 + 1, '#3a2418'); P.p(cx + 2, y0 + 2, '#4a2e1c'); P.p(cx, y0 + 1, '#1a100a'); }
      else if (c.spread > 0) { const r = 1 + 4.6 * c.spread, col = pcol(c.done, c.burnt); P.ell(cx + 0.5, y0 + 4.4, r, Math.max(0.6, r * 0.24), col[0]); if (r > 3) P.r(Math.round(cx - r * 0.5), y0 + 4, Math.round(r), 1, col[1]);
        if (c.done > 0.2) { const sx1 = Math.round(Math.cos(t * 9) * 2.5), sx2 = Math.round(Math.sin(t * 11 + 1.5) * 3); P.p(cx + sx1, y0 + 4, '#fff8d8'); if (Math.sin(t * 14) > -0.2) P.p(cx + sx2, y0 + 4, '#fff2b0'); } }
    }
    if (c.ph === 'pour' && c.k < 0.85) { const k = c.k / 0.85, top = Math.round(y0 + 4 - 9 * (1 - k * 0.25)), len = Math.max(2, Math.round(9 * (1 - k * 0.55))); P.r(cx + 2, top, 1, len, '#f2e2a8'); P.p(cx + 2, top, '#fff6d0'); } // tapering batter stream
  }
  function cabsLive(ctx, P, cab) { // an upper cabinet door swung open: dark inside with its shelf and things, the door seen at an angle by its hinge
    if (!cab || cab.k <= 0) return; const [x, y, w, h] = CABS[cab.i], k = cab.k, hingeL = cab.i !== 2;
    P.r(x, y, w, h, '#22130a'); P.r(x, y + 15, w, 2, '#5a3420'); P.r(x, y + h - 2, w, 2, '#4a2a19'); P.r(x, y, w, 1, '#120a05');
    if (cab.i === 0) { for (let j = 0; j < 3; j++) { P.ell(x + 10, y + 13 - j * 2, 7 - j, 1.3, j % 2 ? '#a8aeb6' : '#c2c8d0'); } P.r(x + 3, y + 22, 6, 9, '#8a9099'); P.r(x + 11, y + 24, 7, 7, '#6a7078'); P.r(x + 3, y + 22, 6, 1, '#c2c8d0'); } // pot lids and saucepans
    else if (cab.i === 1) { for (let j = 0; j < 4; j++) P.ell(x + 10, y + 14 - j * 1.5, 7, 1.2, j % 2 ? '#e8e2d8' : '#ffffff'); for (const cx of [x + 4, x + 10, x + 16]) { P.r(cx - 2, y + 26, 5, 5, '#ffffff'); P.p(cx - 1, y + 27, '#3a6ab8'); P.p(cx + 1, y + 28, '#3a6ab8'); P.r(cx + 3, y + 27, 1, 2, '#e8e2d8'); } } // grandma's china
    else { P.r(x + 3, y + 7, 6, 8, '#c8a060'); P.r(x + 3, y + 7, 6, 2, '#e8453c'); P.r(x + 11, y + 9, 6, 6, '#d8c8a8'); P.r(x + 11, y + 9, 6, 1, '#3a8fd8'); P.ell(x + 10, y + 27, 7, 3, '#3a6ab8'); P.ell(x + 10, y + 26, 6, 2, '#5a8ad8'); P.p(x + 7, y + 25, '#d8a860'); P.p(x + 12, y + 26, '#d8a860'); } // jars + the cookie tin
    const dw = Math.max(2, Math.round(7 * k)), ext = Math.round(3 * k); // the door leaf, nearer edge a bit taller
    if (hingeL) { for (let i = 0; i < dw; i++) { const e = Math.round(ext * (i / dw)); P.r(x - i - 1, y - e, 1, h + 2 * e, i === dw - 1 ? WD_D : i % 3 ? WD_L : WD); } }
    else { for (let i = 0; i < dw; i++) { const e = Math.round(ext * (i / dw)); P.r(x + w + i, y - e, 1, h + 2 * e, i === dw - 1 ? WD_D : i % 3 ? WD_L : WD); } }
  }
  function drawersLive(ctx, P, dr) { // a drawer slides out toward us: the dark box opens above its front
    if (!dr || dr.k <= 0) return; const [x, y, w, h] = DRAWERS[dr.i], off = Math.round(4 * dr.k);
    P.r(x - 1, y - 1, w + 2, off + 1, '#140b06');
    if (dr.i === 0) { for (let j = 0; j < 5; j++) P.r(x + 2 + j * 4, y, 2, Math.min(off, 2), j % 2 ? '#c8ccd4' : '#9aa0a8'); } else { for (let j = 0; j < 3; j++) P.r(x + 3 + j * 6, y, 4, Math.min(off, 2), '#f0f0ea'); }
    P.r(x - 1, y + off, w + 2, h + 1, WD_L); P.r(x - 1, y + off, w + 2, 1, '#8a5a34'); P.r(x - 1, y + off + h, w + 2, 1, WD_D); P.r(x + 6, y + off + 6, 7, 1, '#c8ccd4'); P.p(x + 6, y + off + 7, '#8a9099');
  }
  const cactusY = (it) => (it && it.micro ? MW[1] : CTR) - 22;
  // Round 9 #2: the bought candles — two thick white pillar candles in a brass dish on the glass table (drawn over the table)
  function candles(P) {
    P.r(120, 215, 13, 1, '#d8b460'); P.r(121, 216, 11, 1, '#987430'); P.r(121, 215, 5, 1, '#f8e29c');
    for (const [x, y0] of [[123, 203], [128, 206]]) {
      P.r(x, y0, 2, 215 - y0, '#f4efe4'); P.r(x + 1, y0 + 1, 1, 214 - y0, '#d2c8b6');
      P.p(x, y0, '#fffaf0'); P.p(x, y0 + 1, '#ffe6b8'); P.p(x + 1, y0 - 1, '#3a2a1a');
    }
    P.r(122, 206, 1, 2, '#fffaf0'); P.p(127, 209, '#f4efe4'); P.p(128, 210, '#e2d8c6'); // wax drips & brass dish rim
  }
  function candlesLive(ctx, P, t, on) { // the two candles: 4-phase swaying flames + warm glow
    if (!on) return;
    for (const [x, y, i] of [[124, 201, 0], [129, 204, 1]]) {
      const f4 = Math.floor(t * 9 + i * 1.7) & 3, lean = f4 === 1 ? 1 : f4 === 3 ? -1 : 0, tall = (f4 === 0 || f4 === 2);
      P.p(x, y + 1, '#3a2a1a'); P.p(x, y, '#ff8e2a');
      P.p(x, y - 1, '#ffd27a'); P.p(x + lean, y - 2, tall ? '#fff6c8' : '#ffd27a');
      if (tall) P.p(x + lean, y - 3, '#fff6c8');
    }
    R.pool(ctx, 126, 202, 13, 12, '#ffcf6a', 0.22 + Math.sin(t * 9) * 0.03);
  }
  let clkCacheMs = -1, clkH = 0, clkM = 0, clkS = 0, clkMs = 0;
  function nowHMS() {
    const n = Date.now();
    if (n - clkCacheMs >= 1000 || clkCacheMs < 0) {
      clkCacheMs = n;
      const d = new Date(n);
      clkH = d.getHours() % 12; clkM = d.getMinutes(); clkS = d.getSeconds(); clkMs = d.getMilliseconds();
    }
  }
  function clockLive(ctx, P, t, k) { // hands: real time; tapped — they whirl round and the cuckoo pops out of its little door
    nowHMS();
    const cx = 146 + 11, cy = 56 + 11; let hA = (clkH + clkM / 60) / 12 * Math.PI * 2, mA = clkM / 60 * Math.PI * 2;
    if (k >= 0) { const e = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2); hA += e * Math.PI * 2; mA += e * Math.PI * 12; }
    P.line(cx, cy, cx + Math.sin(hA) * 4, cy - Math.cos(hA) * 4, '#3b2433'); P.line(cx, cy, cx + Math.sin(mA) * 6, cy - Math.cos(mA) * 6, '#3b2433');
    if (k > 0.45 && k < 0.95) { const o = Math.min(1, (k - 0.45) * 8, (0.95 - k) * 8), by = 56 - Math.round(7 * o); P.r(cx - 3, 53, 7, 4, '#2a1a10'); P.r(cx - 2, by, 5, 4, '#c8903a'); P.p(cx - 3, by + 1, '#ffb040'); P.p(cx - 1, by, '#1a1010'); P.r(cx + 1, by + 1, 3, 2, '#a8702a'); }
  }
  function gondolaLive(ctx, P, t, k) { // tapped Venice: a gondola glides along the canal (clipped to the wallpaper)
    if (k < 0) return; const u = Math.max(0, Math.min(1, k)), ke = u * u * (3 - 2 * u), x = Math.round(-18 + 84 * ke), y = 168 + Math.round(Math.sin(t * 2.4) * 0.8), r4 = Math.floor(t * 6) & 3, ox = [0, 1, 2, 1][r4];
    ctx.save(); ctx.beginPath(); ctx.rect(0, CEIL + 7, MURAL - 3, FLOOR - CEIL - 13); ctx.clip();
    for (let i = 0; i < 18; i++) { const up = Math.round(Math.pow((i - 9) / 9, 2) * 3); P.r(x + i, y - up, 1, 2 + (i > 3 && i < 15 ? 1 : 0), '#141010'); } P.r(x + 16, y - 6, 1, 4, '#141010'); P.r(x + 15, y - 6, 3, 1, '#c8a050');
    P.r(x + 5, y - 8, 3, 6, '#ffffff'); P.r(x + 5, y - 7, 3, 1, '#1a1a3a'); P.r(x + 5, y - 5, 3, 1, '#1a1a3a'); P.r(x + 5, y - 10, 3, 2, '#e8c090'); P.r(x + 4, y - 11, 5, 1, '#e8d070'); P.r(x + 5, y - 12, 3, 1, '#e8d070'); P.p(x + 5, y - 12, '#c94f4f');
    P.line(x + 8, y - 7, x + 11 + ox, y + 3, '#5a3a22'); ctx.globalAlpha = 0.5; P.r(x - 2, y + 3, 22, 1, '#c9a062'); ctx.globalAlpha = 1; ctx.restore();
  }
  let wallClockTapT = 0, lastClockT = null, clockAng = 0, clockV = 0;
  function clockTap() { wallClockTapT = 0.85; clockV += 4.2; }
  function wallClockLive(ctx, P, t) {
    const dtC = lastClockT === null ? 0.016 : Math.max(0, Math.min(0.05, t - lastClockT));
    lastClockT = t;
    let remC = dtC;
    while (remC > 1e-5) {
      const hC = Math.min(1 / 60, remC); remC -= hC;
      clockV += (-36 * clockAng - 3.6 * clockV) * hC;
      clockAng = Math.max(-0.5, Math.min(0.5, clockAng + clockV * hC));
    }
    const subMs = wallClockTapT > 0 ? (Date.now() % 1000) : clkMs;
    if (wallClockTapT <= 0) nowHMS();
    const sLive = wallClockTapT > 0 ? (Math.floor(Date.now() / 1000) % 60) : clkS;
    const cx = WALL_CLOCK[0] + 14, cy = WALL_CLOCK[1] + 14;
    let hA = (clkH + clkM / 60) / 12 * Math.PI * 2;
    let mA = (clkM + sLive / 60) / 60 * Math.PI * 2;
    const sA = (sLive + subMs / 1000) / 60 * Math.PI * 2;
    if (wallClockTapT > 0 || Math.abs(clockAng) > 0.01) {
      wallClockTapT = Math.max(0, wallClockTapT - dtC);
      hA += clockAng * 0.6; mA += clockAng * 1.8;
    }
    P.line(cx, cy, cx + Math.sin(hA) * 4.2, cy - Math.cos(hA) * 4.2, '#1a1614');
    P.line(cx, cy, cx + Math.sin(mA) * 6.6, cy - Math.cos(mA) * 6.6, '#1a1614');
    P.line(cx, cy, cx + Math.sin(sA) * 7.2, cy - Math.cos(sA) * 7.2, '#b84238');
    P.p(cx, cy, '#d4a64a');
    // subtle brass pendulum bob ticking smoothly below clock frame
    const pb = Math.round(Math.sin(t * Math.PI) * 2.2 + clockAng * 5);
    P.vl(cx + Math.round(pb * 0.5), WALL_CLOCK[1] + 28, 2, '#9c7834');
    P.p(cx + pb, WALL_CLOCK[1] + 30, '#d4a64a');
  }
  function ovenLive(ctx, P, t, ov, anim) {
    const [x, y, w, h] = OVEN, dy = y + 12, dh = y + h - dy;
    if (anim && anim.door > 0.05) {
      const dk = Math.min(1, anim.door);
      // open warm dark oven cavity with wire rack
      P.r(x + 2, dy + 2, w - 4, dh - 4, '#2a160c');
      P.r(x + 3, dy + 3, w - 6, dh - 6, '#3a1f12');
      P.r(x + 3, dy + dh - 13, w - 6, 1, '#8c949e');
      P.r(x + 3, dy + dh - 19, w - 6, 1, '#686e78');
      // terracotta roasting pot inside on rack
      if (anim.pot === 'rack') {
        P.ell(x + w / 2, dy + dh - 15, 5, 3, '#c86832');
        P.r(x + w / 2 - 4, dy + dh - 18, 8, 2, '#9c4e2e');
        P.p(x + w / 2 - 1, dy + dh - 19, '#ffd27a');
        P.p(x + w / 2 + 1, dy + dh - 19, '#86b84e');
      }
      // swung-down open oven door (foreshortened toward viewer)
      const doorLen = Math.max(3, Math.round(14 * dk));
      const dTop = dy + dh - 1;
      P.shadow(x + w / 2, dTop + doorLen + 1, w / 2 + 2, Math.max(1.2, 2.2 * dk), 0.28 * dk);
      P.r(x, dTop, w, doorLen, '#26262e');
      P.r(x + 2, dTop + 2, w - 4, Math.max(1, doorLen - 4), '#18181e');
      if (doorLen >= 6) P.r(x + 3, dTop + 3, w - 6, 1, '#4a4e5a');
      P.r(x + 2, dTop + doorLen - 2, w - 4, 1, '#cfd4dc');
      return;
    }
    if (anim && !anim.heat) return;
    if (!ov || ov.st === 'idle') return;
    const ready = ov.st === 'ready';
    // warm glowing oven glass window
    const pulse = ready ? (0.85 + Math.sin(t * 5) * 0.15) : (0.65 + Math.sin(t * 2.4) * 0.15);
    ctx.globalAlpha = Math.min(1, pulse);
    P.r(x + 3, dy + 7, w - 6, dh - 12, ready ? '#ffcf5c' : '#d86a22');
    P.r(x + 3, dy + 7, w - 6, 3, ready ? '#fff0a8' : '#ffa23a');
    // clay roasting pot silhouette inside
    P.ell(x + w / 2, dy + dh - 13, 5, 3, ready ? '#7a3818' : '#4a1e0c');
    P.r(x + w / 2 - 4, dy + dh - 16, 8, 2, ready ? '#9c4e2e' : '#642c14');
    // indicator LED on control strip
    if (ready) {
      P.r(101, y + 4, 4, 2, '#102412');
      P.p(101, y + 4, '#6aff7a'); P.p(102, y + 4, '#6aff7a'); P.p(103, y + 5, '#ffd23a'); P.p(104, y + 4, '#6aff7a');
    } else {
      ctx.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 5.2));
      P.r(101, y + 4, 4, 2, '#2a0e04'); P.p(102, y + 4, '#ff7a2a'); P.p(103, y + 5, '#ffb43a');
    }
    ctx.globalAlpha = 1;
    // soft warm glow cast onto the kitchen floor
    R.pool(ctx, x + w / 2, dy + 16, ready ? 36 : 28, ready ? 28 : 22, ready ? '#ffd26a' : '#ff8a2a', (ready ? 0.26 : 0.18) * pulse);
    R.pool(ctx, x + w / 2, FLOOR + 14, ready ? 34 : 26, 12, ready ? '#ffd26a' : '#ff8a2a', (ready ? 0.20 : 0.14) * pulse);
    // gentle rising steam / aroma wisps + breathing heat shimmer
    for (let i = 0; i < (ready ? 4 : 2); i++) {
      const ph = (t * (ready ? 0.85 : 0.55) + i * 0.31) % 1;
      ctx.globalAlpha = (ready ? 0.68 : 0.42) * (1 - ph);
      P.circ(x + 5 + i * 4 + Math.sin(ph * 7 + i) * 1.8, y + 10 - ph * 12, 1 + ph * 1.5, ready ? '#fff6d8' : '#ffffff');
    }
    ctx.globalAlpha = 1;
  }
  function dyn(ctx, P, H, t, st) {
    const it = H.items, g = st.g || {};
    if (it.kettle) kettleLive(ctx, P, t, st.th && st.th.kettle); if (it.micro) microLive(ctx, P, t, st.th && st.th.micro);
    stoveLive(ctx, P, t, g.cook); ovenLive(ctx, P, t, typeof GAME !== 'undefined' && GAME.ovenInfo ? GAME.ovenInfo() : null, st.ovenAnim); cabsLive(ctx, P, g.cab); drawersLive(ctx, P, g.drawer);
    if (st.fridge > 0) {
      const fk = Math.min(1, st.fridge);
      R.pool(ctx, FRIDGE[0] - 6, FLOOR + 14, 42, 14, '#cceeff', 0.06 * fk);
      fridgeOpen(ctx, P, t, st.fridge, g.fmouse === undefined ? -1 : g.fmouse);
      // spilling cold mist curls down onto the floor
      for (let m0 = 0; m0 < 4; m0++) {
        const phM = (t * 0.55 + m0 * 0.25) % 1;
        ctx.globalAlpha = 0.18 * (1 - phM) * fk;
        P.circ(FRIDGE[0] + 4 + m0 * 9 + Math.sin(t * 2 + m0) * 3, FRIDGE[1] + 58 + phM * 40, 3 + phM * 4, '#e6f6ff');
      }
      ctx.globalAlpha = 1;
    }
    if (it.kettle && (!st.th || !st.th.kettle)) {
      const phI = (t * 0.32) % 1;
      ctx.globalAlpha = 0.32 * Math.sin(phI * Math.PI);
      P.p(KET[0] + 1 + Math.round(Math.sin(t * 2.5) * 1), KET[1] + 2 - Math.round(phI * 10), '#ffffff');
      ctx.globalAlpha = 1;
    }
    if (it.friendMenu && (st.lDark || 0) < 0.35) {
      R.sparkle(P, FRIEND_MENU[0] + 12, FRIEND_MENU[1] + 10, t, 0.5, '#fff6c8', 2.8);
    }
    // subtle Venice canal water shimmer on mural
    if ((st.lDark || 0) < 0.5) {
      for (let ws = 0; ws < 3; ws++) {
        if (Math.sin(t * 1.8 + ws * 2.3) > 0.3) {
          P.r(10 + ws * 16 + Math.round(Math.sin(t * 0.9 + ws) * 2), 146 + ws * 6, 3, 1, '#f4e09c');
        }
      }
    }
    if (g.gondola === undefined || g.gondola < 0) {
      for (let x = 24; x < 41; x++) { const y = 160 + Math.round(Math.pow((x - 32.5) / 8.5, 2) * -2.2); P.r(x, y, 1, 2, '#1a1416'); }
      P.r(38, 152, 1, 7, '#1a1416'); P.r(37, 151, 3, 1, '#d8b05a'); P.r(29, 158, 4, 2, '#c84244'); P.p(25, 157, '#ffe082');
    } else {
      gondolaLive(ctx, P, t, g.gondola);
    }
    { const dx2 = Math.round((g.chair || 0) * 1.6); P.shadow(CHAIR2[0] + dx2 + 11, CHAIR2[1] + 52, 12, 2, 0.25); R.sprAt(ctx, spr('chair'), CHAIR2[0] + dx2, CHAIR2[1]); } R.sprAt(ctx, spr('table'), TABLE[0], TABLE[1]); if (it.candles) { P.shadow(126.5, 217, 7, 1.4, 0.26); candles(P); candlesLive(ctx, P, t, !!g.candles); }
    { const cx = CHAIR[0] + Math.round(st.chairDx || 0); P.shadow(cx + 11, CHAIR[1] + 52, 12, 2, 0.25); R.sprAt(ctx, spr('chair'), cx, CHAIR[1]); }
    if (it.clock && !it.wall_clock) clockLive(ctx, P, t, g.clock === undefined ? -1 : g.clock);
    if (it.wall_clock) wallClockLive(ctx, P, t);
    if (st.lamp === false) {
      for (const x of [30, 90, 150]) { P.r(x - 3, 19, 7, 1, '#7a746c'); P.r(x - 2, 20, 5, 1, '#5a544c'); }
    } else {
      const ssK = R.skyState ? R.skyState() : { dark: 0 };
      const eveK = Math.max(st.lDark || 0, Math.min(1, ssK.dark * 1.1));
      if (eveK < 0.12) {
        for (const x of [30, 90, 150]) R.pool(ctx, x, 22, 9, 5, '#fff6d8', 0.04);
      } else {
        for (const x of [30, 90, 150]) {
          R.diffuse(ctx, x, 32, 28, 18, '#fff2c4', 0.14 * eveK, { core: 0.35, coreCol: '#fffbe6' });
          R.diffuse(ctx, x, 108, 48, 76, '#ffefc0', 0.09 * eveK);
        }
        R.diffuse(ctx, 90, FLOOR + 12, 62, 16, '#ffedc0', 0.07 * eveK);
      }
    }
    if (it.lamp && st.kitchenFloorLamp) {
      R.diffuse(ctx, 62, FLOOR - 76, 36, 30, '#ffe9a0', 0.22, { core: 0.45, coreCol: '#fff8d4', bounce: [62, FLOOR + 12, 38, 14, 0.11, '#ffe498'] });
    }
    if (it.disco) { P.vl(100, CEIL + 10, 7, '#6b6b78'); R.sprAt(ctx, fur('disco', R.FUR.disco), 91, CEIL + 16);
      for (let k = 0; k < 14; k++) {
        const x = Math.round(90 + Math.sin(t * (0.9 + (k % 3) * 0.2) + k * 1.3) * 82), y = Math.round(62 + (k * 13) % 156 + Math.cos(t * 1.2 + k) * 5);
        ctx.globalAlpha = 0.28 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3.5 + k));
        P.r(x, y, 2, 2, ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff'][k % 5]);
      }
      ctx.globalAlpha = 1;
    }
  }
  function night(ctx, P, H, t, st) { // light off: glowing candles, kettle LED, microwave window, stove glow
    const it = H.items, g = (st && st.g) || {};
    if (it.kettle) {
      if (st.th && st.th.kettle && st.th.kettle.ph === 'boil') {
        kettleLive(ctx, P, t, st.th.kettle);
        R.pool(ctx, KET[0] + 11, KET[1] + 14, 28, 22, '#4ca0ff', 0.24);
      } else {
        P.p(KET[0] + 10, KET[1] + 24, '#e04848');
      }
    }
    if (it.micro) {
      if (st.th && st.th.micro && st.th.micro.ph === 'run') {
        microLive(ctx, P, t, st.th.micro);
        R.pool(ctx, MW[0] + 10, MW[1] + 8, 26, 20, '#ffcf6a', 0.2);
      } else {
        P.p(MW[0] + 20, MW[1] + 3, '#38b878');
        if (Math.sin(t * Math.PI * 2) > 0) P.p(MW[0] + 21, MW[1] + 3, '#68e898');
        P.p(MW[0] + 22, MW[1] + 3, '#38b878');
      }
    }
    if (g.cook && g.cook.glow > 0) stoveLive(ctx, P, t, g.cook);
    const ovInfo = typeof GAME !== 'undefined' && GAME.ovenInfo ? GAME.ovenInfo() : null;
    ovenLive(ctx, P, t, ovInfo, st && st.ovenAnim);
    if ((!st || !st.ovenAnim || !st.ovenAnim.heat) && (!ovInfo || ovInfo.st === 'idle')) {
      P.r(102, OVEN[1] + 4, 2, 1, '#b86834');
    }
    if (st && st.fridge > 0) {
      const fk = Math.min(1, st.fridge);
      // Cast soft cool spill onto the dark room BEFORE drawing the open fridge so groceries & door never blow out
      R.pool(ctx, FRIDGE[0] - 10, FRIDGE[1] + 92, 78, 72, '#b8e0fa', 0.72 * fk);
      R.pool(ctx, FRIDGE[0] - 14, FLOOR + 14, 68, 24, '#a8d6f6', 0.38 * fk);
      fridgeOpen(ctx, P, t, st.fridge, g.fmouse === undefined ? -1 : g.fmouse);
      R.pool(ctx, FRIDGE[0] + 19, FRIDGE[1] + 13, 18, 11, '#d8f0ff', 0.08 * fk);
      for (let m0 = 0; m0 < 4; m0++) {
        const phM = (t * 0.55 + m0 * 0.25) % 1;
        ctx.globalAlpha = 0.15 * (1 - phM) * fk;
        P.circ(FRIDGE[0] + 4 + m0 * 9 + Math.sin(t * 2 + m0) * 3, FRIDGE[1] + 58 + phM * 40, 3 + phM * 4, '#e6f6ff');
      }
      ctx.globalAlpha = 1;
    }
    // Midday corridor doorway light spill strictly along left edge x=0..18 (clear of table x=110..144)
    const ssK = R.skyState ? R.skyState() : { dark: 0 };
    if ((!st || st.lamp === false) && ssK.dark < 0.35 && (!st || !st.kitchenFloorLamp)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.14 * (1 - ssK.dark);
      P.r(0, 120, 10, 100, '#ffe8b8');
      ctx.globalAlpha = 0.08 * (1 - ssK.dark);
      P.r(10, 124, 8, 92, '#ffe8b8');
      ctx.restore();
    }
    if (it.lamp && st && st.kitchenFloorLamp) {
      ctx.drawImage(fur('lamp', R.FUR.lamp), 0, 0, 24, 27, 50, FLOOR - 92, 24, 27);
      R.diffuse(ctx, 62, FLOOR - 74, 42, 36, '#ffe9a0', 0.34, { core: 0.45, coreCol: '#fff8d6', bounce: [62, FLOOR + 14, 42, 14, 0.18, '#ffe290'] });
      R.diffuse(ctx, 62, FLOOR - 26, 48, 56, '#ffe498', 0.16);
    }
    if (it.disco && ((it.lamp && st && st.kitchenFloorLamp) || (it.candles && g.candles))) {
      for (const [gx, gy] of [[97, CEIL + 21], [103, CEIL + 25], [99, CEIL + 29]]) P.p(gx, gy, '#fff4d2');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 14; k++) {
        const x = Math.round(90 + Math.sin(t * (0.9 + (k % 3) * 0.2) + k * 1.3) * 82), y = Math.round(62 + (k * 13) % 156 + Math.cos(t * 1.2 + k) * 5);
        ctx.globalAlpha = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(t * 3.5 + k));
        P.r(x, y, 2, 2, ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff'][k % 5]);
      }
      ctx.restore();
    }
    if (it.candles && g.candles) {
      candles(P); candlesLive(ctx, P, t, true);
      const fl = Math.sin(t * 7.2) * 0.025 + Math.sin(t * 11.7) * 0.015;
      R.diffuse(ctx, 126, 204, 68, 56, '#ffbc54', 0.30 + fl, { core: 0.65, coreCol: '#ffeca8', bounce: [124, 238, 48, 18, 0.24 + fl, '#ffb850'] });
      R.diffuse(ctx, 126, 206, 36, 30, '#ffd478', 0.30 + fl);
    }
  }
  function spots(it) {
    return { fridge: FRIDGE.slice(), sofa: SOFA.slice(), table: [TABLE[0], TABLE[1], 46, 44], chair: [CHAIR[0], CHAIR[1], 22, 52], kettle: it && it.kettle ? KET.slice() : null, micro: it && it.micro ? MW.slice() : null,
      counter: [CAB[0], CTR, CAB[1] - CAB[0], FLOOR - CTR], stool: STOOL.slice(), stoolAt: [PAN[0] - 14, FLOOR + 8], // Round 14b #8: the step stool (its home on the floor; where it stands at the counter)
      stove: [PAN[0] - 2, PAN[1] - 2, PAN[2] + 4, 18], pan: PAN.slice(), oven: OVEN.slice(), magnets: it && it.magnets ? [142, 104, 16, 20] : null, cactus: [MW[0] + 6, cactusY(it), 14, 22], cabs: CABS.map((r) => r.slice()), cabL: CABS[0].slice(), cabR: CABS[2].slice(),
      drawers: DRAWERS.map((r) => r.slice()), drawer: DRAWERS[1].slice(), candles: it && it.candles ? CANDLES.slice() : null, clock: [146, 56, 22, 22], wall_clock: it && it.wall_clock ? WALL_CLOCK.slice() : null, friendMenu: it && it.friendMenu ? FRIEND_MENU.slice() : null, mural: [0, CEIL + 7, MURAL, 140], sofaGap: [4, 198, 16, 16], chair2: [CHAIR2[0], CHAIR2[1], 22, 52], disco: it && it.disco ? [91, CEIL + 16, 18, 18] : null, lamp: it && it.lamp ? [50, FLOOR - 96, 18, 34] : null, ceilingLight: [0, 0, 180, 38], light: [0, 0, 145, 38], pusya: [34, 207], visit: [148, 280], visitFly: [128, 276, 90], party: { monty: [146, 282], mosq: [124, 276, 96], zhuk: [30, 290] } };
  }
  // when he walks behind the table to the fridge, the table and chairs are drawn again over him
  function front(ctx, P, H, t, st) { if (st.behind) { R.sprAt(ctx, spr('chair'), CHAIR2[0] + Math.round(((st.g && st.g.chair) || 0) * 1.6), CHAIR2[1]); R.sprAt(ctx, spr('table'), TABLE[0], TABLE[1]); if (H.items.candles) { candles(P); candlesLive(ctx, P, t, !!(st.g && st.g.candles)); } R.sprAt(ctx, spr('chair'), CHAIR[0] + Math.round(st.chairDx || 0), CHAIR[1]); } }
  const thumb = (fn, w, h, x0, y0) => { const c = PX.canvas(w, h, true), x = c.getContext('2d'); x.translate(-x0, -y0); fn(x, Painter(x)); return c; };
  R.register('kitchen', { bg, floor, dyn, front, night, spots, thumbs: { kettle: () => spr('kettle'), micro: () => spr('micro'), candles: () => thumb((c, P) => { candles(P); candlesLive(c, P, 0.2, true); }, 13, 19, 120, 198), wall_clock: () => { const c = PX.canvas(28, 28), x = c.getContext('2d'), P = Painter(x); x.drawImage(spr('wall_clock'), 0, 0); P.line(13.5, 13.5, 10, 10.5, '#1a1614'); P.line(13.5, 13.5, 19, 9.5, '#1a1614'); P.p(13, 13, '#d4a64a'); return c; } } });
  return { spots, clockTap };
})();
