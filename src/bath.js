'use strict';
// ===== Ванная — drawn by hand from the user's photos (IMG_7789–7792) =====
// ceiling: the lower arc of the oval angel fresco; walls: beige "marble" tiles with a floral border; centre: shower cabin with dark
// tinted glass, chrome frame and a white tray (= Душ); left: heated towel rail, toilet with a wooden lid; right: the basin with a washing
// machine under it (Round 5), mirror between two sconces (= зеркало); floor: big beige tiles, the cat rug.
const BATH = (() => {
  const SP = MONKEY.sprite, K = MONKEY.K, IT = K.IT, ITC = K.ITC, R = ROOMS, RW = R.RW, RH = R.RH, FLOOR = R.FLOOR, GROUND = R.GROUND, fur = R.fur, hash = PX.hash;
  const CEIL = 27, CAB = [48, 34, 84, 200], HEAD = [90, 50], VAN = [136, 168, 44, 60], WASH = [136, 176, 44, 52], PORT = [158, 204], SINK = [135, 158], SCX = [128, 172], TOP_SCX = [34, 154], TOP_SCY = 44, CATRUG = [127, 232, 50, 28], MIR = [137, 82, 34, 54], WC = [0, 192, 42, 50], RAIL = [6, 76, 22, 62], BORDER = 122, SPONGE = [31, 95, 16, 20];
  const S = {
    cabinBack: () => SP(CAB[2], CAB[3], (a) => { // rear interior: smoky rear wall, inner tile panel, shower column with jets, rain head, chrome outer frame, recessed tray floor
      const ch = a.mat('chrome', '#c2c8d0'), gl = a.mat('bGlass', '#333e4c', 0), gi = a.mat('bGlassIn', '#404d5e', 0), wh = a.mat('bTray', '#eef0f2'), wb = a.mat('bTrayIn', '#dce2ea');
      a.box(0, 0, 84, 168, IT, gl, { flat: 0.52 });
      a.box(26, 8, 58, 166, IT, gi, { flat: 0.42 });                 // inner back panel
      a.rbox(37, 18, 47, 120, 2, IT, ch);                           // shower column with jets + controls
      a.box(0, 0, 84, 4, IT, ch); a.box(0, 0, 3, 170, IT, ch); a.box(81, 0, 84, 170, IT, ch);
      a.ell(42, 14, 9, 2.4, IT, ch);                                // rain head
      a.box(2, 158, 82, 172, IT, wb, { flat: 0.72 });               // interior recessed tray basin floor
      a.rbox(-2, 166, 86, 200, 6, IT, wh, { bulge: 0.25 });         // base tray silhouette (front apron overlays in front layer)
    }, (d) => {
      for (let k = 0; k < 6; k++) { d.px(42, 26 + k * 12, '#5a6472'); d.px(41, 26 + k * 12, '#eef2f6'); }
      d.px(40, 70, '#e8453c'); d.px(44, 70, '#3a8fd8'); d.hline(39, 45, 74, '#8a929c');
      // subtle interior back tile lines
      for (let y = 8; y < 160; y += 30) {
        d.hline(4, 25, y, '#4a5a70');
        d.hline(59, 79, y, '#4a5a70');
        d.hline(27, 57, y, '#52647c');
      }
      for (let tx = 1; tx < 83; tx++) { d.px(tx, 1, '#eef2f6'); d.px(tx, 3, '#8a929c'); }
      for (let y = 4; y < 164; y++) { d.px(1, y, '#eef2f6'); d.px(82, y, '#8a929c'); }
      // interior recessed tray back lip & drain grate
      d.hline(3, 80, 158, '#c6ced8');
      d.hline(3, 80, 159, '#eef2f6');
      d.hline(3, 80, 165, '#cfd6e0');
      for (let dx = 39; dx <= 45; dx++) { d.px(dx, 167, dx % 2 ? '#5a6470' : '#8a94a0'); d.px(dx, 168, '#46505c'); }
      // base apron edge fallback
      d.hline(3, 80, 167, '#eef2f6');
      d.hline(4, 79, 195, '#d6dce4'); d.hline(5, 78, 197, '#bfc6d0');
    }),
    trayApron: () => SP(88, 34, (a) => { // opaque 3D sculpted white front tray lip & apron (covers y=200..234)
      const wh = a.mat('bTray', '#eef0f2');
      a.rbox(0, 0, 88, 34, 6, IT, wh, { bulge: 0.24 });
    }, (d) => {
      d.hline(4, 83, 1, '#ffffff'); d.hline(3, 84, 2, '#f8fafc');
      d.hline(3, 84, 4, '#d4d9e2'); d.hline(4, 83, 5, '#e4e8ee');
      for (let y = 6; y < 29; y++) { d.px(5, y, '#ffffff'); d.px(6, y, '#f8fafc'); d.px(81, y, '#d2d7e0'); d.px(82, y, '#bcc2cc'); }
      d.hline(5, 82, 30, '#d6dce4'); d.hline(6, 81, 32, '#bfc6d0');
      d.hline(36, 52, 18, '#929eac'); d.hline(37, 51, 17, '#ffffff'); d.px(38, 18, '#6e7a88'); d.px(50, 18, '#6e7a88'); // "tino" chrome badge
    }),
    // Round 5 D: the vanity became a basin slab with a washing machine under it (user: «стиралка»)
    sink: () => SP(46, 18, (a) => { // the white basin slab + a tall chrome goose-neck faucet with a lever
      const ch = a.mat('chrome', '#c2c8d0');
      a.rbox(0, 11, 46, 18, 2, IT, a.mat('bBasin', '#ffffff'), { bulge: 0.3 });
      a.tube([[23, 13, 1.1], [23, 3, 1], [18, 3, 0.9], [18, 4.5, 0.8]], IT, ch); a.box(24, 5, 28, 7, IT, ch);
    }, (d) => { d.hline(2, 43, 12, '#ffffff'); d.hline(2, 43, 16, '#cfd5de'); d.px(17, 5, '#6a7480'); d.px(23, 4, '#ffffff'); }),
    washer: () => SP(WASH[2], WASH[3], (a) => { // white body, a control strip with a dial and a display, the chrome porthole, a grey plinth
      const wh = a.mat('bWash', '#eff1f2'), ch = a.mat('chrome', '#bcc4ce');
      a.rbox(0, 0, 44, 48, 2, IT, wh, { flat: 0.72, bulge: 0.14 }); a.box(1, 46, 43, 52, IT, a.mat('bWashP', '#cfd2d6'));
      a.ell(22, 28, 13.4, 13.4, IT, ch, { flat: 0.42 }); a.ell(22, 28, 10.6, 10.6, IT, a.mat('bWGask', '#3a424e'), { flat: 0.5 });
      a.ell(22, 28, 9.5, 9.5, IT, a.mat('bWGlass', '#6b98c2'), { flat: 0.72 });
      a.ell(13, 5, 2.8, 2.8, IT, ch);
    }, (d) => {
      // enamel edge shading & detergent tray seam on top-left
      for (let y = 2; y < 46; y++) { d.px(2, y, '#ffffff'); d.px(41, y, '#d2d6dc'); }
      d.hline(1, 42, 10, '#c6cad2'); d.hline(1, 42, 11, '#ffffff');
      d.hline(2, 8, 2, '#c6cad2'); d.hline(2, 8, 8, '#c6cad2'); for (let y = 2; y <= 8; y++) d.px(9, y, '#c6cad2'); d.hline(4, 7, 7, '#a8aeb8'); // detergent drawer
      d.px(13, 3, '#5a606a'); d.px(12, 4, '#ffffff'); // selector dial
      for (let y = 3; y <= 6; y++) d.hline(26, 39, y, '#1d2826'); d.hline(27, 29, 4, '#44b870'); d.hline(31, 32, 4, '#44b870'); d.hline(34, 37, 5, '#44b870');
      d.px(18, 5, '#3fb6ff'); d.px(21, 5, '#e8453c'); d.px(24, 5, '#7ac86a');
      // chrome porthole top-left highlight & curved glass specular gleam
      for (const [x, y] of [[15, 17], [16, 16], [18, 15], [20, 15], [22, 15]]) d.px(x, y, '#ffffff');
      for (const [x, y] of [[24, 40], [26, 40], [28, 39], [30, 38]]) d.px(x, y, '#7e8692');
      for (const [x, y] of [[16, 21], [15, 22], [15, 23], [16, 22], [17, 20]]) d.px(x, y, '#e6f4ff');
      for (const [x, y] of [[26, 33], [27, 32], [28, 31]]) d.px(x, y, '#96bce0');
      d.hline(4, 10, 50, '#9fa4ac'); d.hline(33, 39, 50, '#9fa4ac');
    }),
    mirror: () => SP(MIR[2], MIR[3], (a) => { a.rbox(0, 0, MIR[2], MIR[3], 2, IT, a.mat('bMirF', '#d2ccc0')); a.box(2, 2, MIR[2] - 2, MIR[3] - 2, IT, a.mat('bMirG', '#c2d2dc'), { flat: 0.78 }); },
      (d) => {
        // clean vertical glass tint + inner frame shadow + crisp double diagonal gleam
        for (let y = 2; y < MIR[3] - 2; y++) {
          const c = y < 14 ? '#d4e2ea' : y < 32 ? '#c4d4de' : '#b2c4d0';
          d.hline(2, MIR[2] - 3, y, c);
        }
        d.hline(2, MIR[2] - 3, 2, '#92a2ae'); for (let y = 2; y < MIR[3] - 2; y++) d.px(2, y, '#92a2ae');
        d.hline(1, MIR[2] - 2, 1, '#f4f0e8');
        for (let k = 0; k < 14; k++) { d.px(4 + k, 28 - k, '#f2f8fc'); d.px(5 + k, 28 - k, '#e6f2f8'); d.px(8 + k, 40 - k, '#e8f2f8'); }
        // soft reflection of the shower cabin column across the room
        for (let y = 14; y < 50; y++) { d.px(12, y, '#647282'); d.px(22, y, '#647282'); } d.hline(12, 22, 14, '#647282');
      }),
    sconce: (on = 1) => SP(8, 16, (a) => { a.box(3, 0, 5, 16, IT, a.mat('chrome', '#c2c8d0')); a.rbox(0, 2, 8, 14, 2, IT, a.mat('bSc' + (on ? '1' : '0'), on ? '#f6ead0' : '#9ca4ae', 3)); }, (d) => { for (let y = 4; y < 13; y += 2) d.hline(1, 6, y, on ? '#e0cfaa' : '#808892'); }),
    wc: () => SP(WC[2], WC[3], (a) => { // wall-hung porcelain toilet seen from the side (ceramic bowl; wooden lid drawn in dyn so it hinges smoothly)
      const wh = a.mat('bWc', '#f2f3f4');
      a.rbox(0, 10, 10, 39, 1.5, IT, wh, { flat: 0.72 });
      a.rbox(5, 12, 37, 22, 4, IT, wh, { bulge: 0.2 });
      a.ellU([[19, 22, 16, 10], [14, 29, 11, 8]], IT, wh);
    }, (d) => {
      d.hline(6, 33, 13, '#ffffff'); d.hline(7, 32, 14, '#ffffff'); d.hline(9, 29, 15, '#e6ebf2');
      d.hline(8, 28, 26, '#e6ebf2'); d.hline(7, 24, 30, '#cfd6e0'); d.hline(5, 19, 34, '#aeb7c4');
      for (let y = 12; y <= 36; y++) d.px(1, y, '#dce1e8');
    }),
    rail: () => SP(RAIL[2], RAIL[3], (a) => { const ch = a.mat('chrome', '#c2c8d0'); a.box(0, 0, 3, 62, IT, ch); a.box(19, 0, 22, 62, IT, ch); for (let y = 6; y < 60; y += 9) a.box(2, y, 20, y + 2, IT, ch);
      a.rbox(4, 20, 16, 50, 2, IT, a.mat('bTowel', '#eadac4', 3), { bulge: 0.3 }); }, (d) => { for (let y = 24; y < 48; y += 3) d.hline(5, 14, y, '#d6c4aa'); }),
    sponge: () => SP(SPONGE[2], SPONGE[3], (a) => { // fluffy bath loofah / washcloth with a hanging loop and chrome wall peg
      const ch = a.mat('chrome', '#c2c8d0'), cord = a.mat('bCord', '#f4ebd8');
      const turq = a.mat('bSp1', '#3ec8a0', 3), turqD = a.mat('bSpD', '#1d8f78', 3), turqL = a.mat('bSpL', '#76f2cc', 3);
      a.box(6, 1, 10, 3.5, IT, ch);
      a.tube([[8, 2, 0.7], [6.5, 4.5, 0.6], [8, 7, 0.6]], IT, cord);
      a.ellU([[8, 13, 6.5, 6], [8, 12, 5.8, 5.2]], IT, turq, { bulge: 0.35 });
      a.ell(5.5, 11.5, 3.5, 3.5, IT, turqL, { flat: 0.6 });
      a.ell(10.5, 12.5, 3.8, 3.8, IT, turq, { flat: 0.5 });
      a.ell(8, 15, 4.5, 3.2, IT, turqD, { flat: 0.7 });
    }, (d) => {
      d.px(7, 1, '#ffffff'); d.px(8, 3, '#7a828e');
      d.px(8, 7, '#e2d4bc');
      d.px(6, 10, '#ffffff'); d.px(7, 10, '#ffffff');
      d.px(10, 11, '#ffffff');
      d.px(5, 13, '#1a7664'); d.px(9, 14, '#1a7664'); d.px(11, 13, '#1a7664');
      d.px(7, 12, '#8affde'); d.px(8, 11, '#8affde'); d.px(9, 13, '#8affde');
      d.px(6, 15, '#76f2cc'); d.px(10, 15, '#76f2cc');
    }),
    // the cat-face bath rug (photo): bigger now and right in front of the sink (user)
    catrug: () => SP(CATRUG[2], CATRUG[3], (a) => { const g = a.mat('bCat', '#e8e6e2', 3); a.ell(25, 17, 24, 10.5, IT, g, { flat: 0.8 }); a.poly([[5, 12], [10, 0], [17, 8]], IT, g); a.poly([[33, 8], [40, 0], [45, 12]], IT, g); },
      (d) => { const E = '#3a3a40', W = '#b8b4ae', PK = '#f2b8c0';
        for (let y = 0; y < CATRUG[3]; y++) for (let x = 0; x < CATRUG[2]; x++) {
          if (!d.on(x, y)) continue;
          const edge = !d.on(x - 1, y) || !d.on(x + 1, y) || !d.on(x, y - 1) || !d.on(x, y + 1);
          if (edge) d.px(x, y, y < 14 || x < 24 ? '#a89e92' : '#847b70');
        }
        for (const x of [14, 31]) { d.px(x, 16, E); d.px(x + 1, 15, E); d.px(x + 2, 15, E); d.px(x + 3, 16, E); } // happy closed eyes
        d.px(24, 18, '#e8909a'); d.px(25, 18, '#e8909a'); d.px(22, 19, E); d.px(23, 20, E); d.px(24, 19, E); d.px(25, 19, E); d.px(26, 20, E); d.px(27, 19, E);
        for (const s of [-1, 1]) for (const [dx, dy] of [[13, 17], [14, 17], [15, 17], [13, 20], [14, 20], [15, 19]]) d.px(25 + s * dx - (s > 0 ? 1 : 0), dy, W);
        for (const [x, y] of [[10, 4], [10, 5], [11, 5], [39, 4], [39, 5], [38, 5]]) d.px(x, y, PK); for (const x of [12, 13, 36, 37]) d.px(x, 19, '#f4ccd0'); }),
    bathmat: () => SP(52, 18, (a) => {
      const c1 = a.mat('bMat1', '#6d869e', 2), c2 = a.mat('bMat2', '#5b748d', 2);
      a.rbox(0, 0, 52, 18, 5, IT, c1, { flat: 0.72, bulge: 0.12 });
      a.rbox(3, 3, 49, 15, 3, IT, c2, { flat: 0.78 });
    }, (d) => {
      // soft plush terrycloth weave clusters & warm stitched piping border
      for (let y = 4; y <= 13; y += 3) for (let x = 5 + (y % 2) * 2; x < 46; x += 4) {
        d.px(x, y, '#7e9ab4'); d.px(x + 1, y, '#8aa7c2'); d.px(x, y + 1, '#4c6278');
      }
      for (let x = 5; x < 47; x++) {
        d.px(x, 1, '#a6c2dc');
        d.px(x, 2, x % 2 ? '#8ca8c4' : '#7a96b2');
        d.px(x, 15, x % 2 ? '#4a6076' : '#587088');
        d.px(x, 16, '#364a5e');
      }
    }),
  };
  const spr = (k, ...a) => fur('bath_' + k + a.join('_'), () => S[k](...a));
  // ---------- painted parts ----------
  let _tallFrescoCv = null, _tallFrescoPad = 0;
  function drawTallCeil(ctx, P, pad) {
    if (pad < 36) return;
    // Uniform top 28px (#efebe6) preserved strictly for Dynamic Island sampling (verify_r65 #4.1)
    // Entire baroque oval angel fresco sits strictly BELOW HUD bottom (room y = 1..25) so ZERO HUD icons cover it!
    if (!_tallFrescoCv || _tallFrescoPad !== pad) {
      _tallFrescoPad = pad;
      const fh = pad + 27; // spans room y = -pad .. +27
      _tallFrescoCv = PX.canvas(RW, fh);
      const fc = _tallFrescoCv.getContext('2d'), Pf = Painter(fc);
      Pf.r(0, 0, RW, fh, '#efebe6');
      // subtle plaster cove framing right below HUD
      Pf.r(8, pad - 1, RW - 16, 1, '#e0d8cc');
      const cx = 90, cy = pad + 13, rx = 56, ry = 12;
      for (let y = Math.max(pad, cy - ry - 3); y <= Math.min(fh - 1, cy + ry + 3); y++) {
        for (let x = cx - rx - 4; x <= cx + rx + 4; x++) {
          const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          if (q < 1) {
            const v = (y - cy + ry) / (2 * ry);
            const pocket = Math.sin(x * 0.095 + 0.4) * Math.cos((y - cy) * 0.24 - 0.3) > 0.32;
            if (pocket) Pf.p(x, y, v < 0.45 ? '#88a6ce' : '#708eb8');
            else Pf.p(x, y, v < 0.28 ? '#f4dca6' : v < 0.56 ? '#e8c488' : v < 0.80 ? '#dca874' : '#d2a26c');
          } else if (q < 1.07) Pf.p(x, y, '#8f6c2e');
          else if (q < 1.15) Pf.p(x, y, '#e8c86a');
          else if (q < 1.24) Pf.p(x, y, '#b89444');
          else if (q < 1.32) Pf.p(x, y, '#ffffff');
          else if (q < 1.40) Pf.p(x, y, '#d8d0c4');
        }
      }
      // lush cumulus clouds inside the oval mural
      for (const [ox, oy, w] of [[-32, 1, 9], [32, -1, 9], [-2, 6, 12], [12, -5, 8]]) {
        Pf.ell(cx + ox, cy + oy + 1, w, 2.3, '#e2cfa8');
        Pf.ell(cx + ox, cy + oy, w * 0.9, 2.0, '#f8f2e4');
        Pf.ell(cx + ox - w * 0.3, cy + oy - 1, w * 0.42, 1.5, '#fffdf6');
      }
      // baroque robes + sunlit cherub wings + golden halos
      Pf.ell(cx + 8, cy + 2, 9, 3.0, '#b8342c'); Pf.ell(cx + 5, cy + 1, 4.5, 1.9, '#d8584a');
      Pf.ell(cx - 18, cy + 3, 7, 2.5, '#3e5a9a'); Pf.ell(cx - 20, cy + 2, 3.5, 1.5, '#5a78b8');
      Pf.ell(cx + 22, cy - 2, 6.5, 2.0, '#eef0f4'); Pf.ell(cx + 25, cy - 3, 3.5, 1.5, '#ffffff');
      Pf.ell(cx - 4, cy - 3, 5.5, 1.8, '#eef0f4'); Pf.ell(cx - 7, cy - 4, 3, 1.3, '#ffffff');
      for (const [ox, oy] of [[-28, -3], [-6, -5], [20, 3], [2, -1]]) {
        Pf.ell(cx + ox, cy + oy + 1, 3.0, 1.9, '#efbe9c');
        Pf.circ(cx + ox - 1.5, cy + oy - 1, 1.6, '#f6d4b6');
        Pf.p(cx + ox - 2, cy + oy - 2, '#c89a3a'); Pf.p(cx + ox - 1, cy + oy - 2, '#ffd86a');
        Pf.ell(cx + ox + 2, cy + oy - 1, 2.0, 1.1, '#ffffff');
      }
    }
    ctx.drawImage(_tallFrescoCv, 0, -pad);
    // Keep corner ceiling spots crisp outside the oval rim
    for (const x of [12, 168]) { P.r(x - 2, 21, 5, 2, '#fbfaf8'); P.p(x, 20, '#c8c0b4'); }
  }
  function ceiling(P) { // compact fresco fallback for non-tall screens
    R.vgrad(P, 0, 0, RW, CEIL, ['#efebe6', '#f2ede6']);
    const tall = typeof HOME !== 'undefined' && HOME.topY && HOME.topY() >= 36;
    if (tall) {
      for (const x of [12, 168]) { P.r(x - 2, 21, 5, 2, '#fbfaf8'); P.p(x, 20, '#c8c0b4'); }
      return;
    }
    const cx = 90, cy = 13, rx = 78, ry = 11.5;
    for (let y = 0; y < CEIL; y++) for (let x = 0; x < RW; x++) {
      const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (q < 1) {
        const v = (y - cy + ry) / (2 * ry);
        const pocket = Math.sin(x * 0.085 + 0.4) * Math.cos(y * 0.24 - 0.3) > 0.36;
        if (pocket) P.p(x, y, v < 0.45 ? '#8ea8cc' : '#7892ba');
        else P.p(x, y, v < 0.28 ? '#f2daa4' : v < 0.56 ? '#e6c288' : v < 0.80 ? '#dca876' : '#d6aa74');
      } else if (q < 1.07) P.p(x, y, '#c9c0b2');
      else if (q < 1.15) P.p(x, y, '#ffffff');
      else if (q < 1.24) P.p(x, y, '#dfd7ca');
    }
    for (const [x, y, w] of [[34, 14, 9], [142, 11, 8], [88, 19, 12], [108, 6, 7]]) { P.ell(x, y + 1, w, 2.5, '#e2d0b4'); P.ell(x, y, w * 0.9, 2.3, '#f8f1e2'); P.ell(x - w * 0.35, y - 1, w * 0.45, 1.8, '#fffcf4'); }   // clustered cumulus clouds
    P.ell(100, 15, 9, 3.2, '#b8342c'); P.ell(97, 14, 4, 2, '#d8584a'); P.ell(62, 16, 7, 2.6, '#3e5a9a'); P.ell(60, 15, 3, 1.5, '#5a78b8');          // robes
    P.ell(117, 10, 6, 2, '#eef0f2'); P.ell(121, 8, 3, 1.5, '#ffffff');                                                                             // a big wing
    for (const [x, y] of [[50, 10], [76, 8], [132, 15], [92, 11]]) { P.ell(x, y + 1, 3.4, 2.2, '#efbe9c'); P.circ(x - 2, y - 1, 1.8, '#f6d2b4'); P.p(x - 3, y - 2, '#c89a3a'); P.ell(x + 2, y - 2, 2, 1.2, '#ffffff'); }  // cherubs
    for (const x of [12, 168]) { P.r(x - 2, 21, 5, 2, '#fbfaf8'); P.p(x, 20, '#c8c0b4'); }
  }
  function tiles(P) { // big beige "marble" tiles with soft veins + the floral border
    const y0 = CEIL + 10; P.r(0, y0, RW, FLOOR - y0, '#dccdb2');
    for (let y = y0; y < FLOOR; y++) for (let x = 0; x < RW; x++) { const n = hash(x >> 2, y >> 2, 21), v = Math.abs(Math.sin((x + y * 0.6) / 9 + hash(x >> 4, y >> 4, 22) * 6)); if (v < 0.05) P.p(x, y, '#c9b896'); else if (n > 0.9) P.p(x, y, '#e6d9c2'); }
    for (let y = y0 + 22; y < FLOOR; y += 30) P.r(0, y, RW, 1, '#c4b294'); for (let x = 0; x < RW; x += 30) P.r(x, y0, 1, FLOOR - y0, '#c4b294');
    P.r(0, BORDER, RW, 7, '#6a4632'); P.r(0, BORDER, RW, 1, '#8a6448'); P.r(0, BORDER + 6, RW, 1, '#4a2e20');
    for (let x = 2; x < RW; x += 6) { P.p(x, BORDER + 3, '#e8a0a8'); P.p(x + 1, BORDER + 2, '#f2c6b0'); P.p(x + 1, BORDER + 4, '#c97a7a'); P.p(x + 3, BORDER + 3, '#9ab07a'); }
  }
  function floor(ctx, P, H = RH, noVig) { // Round 25: H — further down (FILL)
    P.r(0, FLOOR, RW, H - FLOOR, '#d9c6a4');
    for (let y = FLOOR; y < H; y++) for (let x = 0; x < RW; x++) { const n = hash(x >> 1, y >> 1, 33); if (n > 0.93) P.p(x, y, '#e8d8bc'); else if (n < 0.04) P.p(x, y, '#c8b28c'); }
    for (let y = FLOOR + 22; y < H; y += 30) P.r(0, y, RW, 1, '#bba684'); for (let x = 10; x < RW; x += 40) P.r(x, FLOOR, 1, H - FLOOR, '#bba684');
    ctx.globalAlpha = 0.30; P.r(0, FLOOR, RW, 1, '#2a1620'); ctx.globalAlpha = 0.18; P.r(0, FLOOR + 1, RW, 1, '#2a1620');
    for (let j = 2; j < 14; j++) { ctx.globalAlpha = 0.2 * (1 - j / 14); P.r(0, FLOOR + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1;
    if (!noVig) { for (let j = 0; j < 30; j++) { ctx.globalAlpha = 0.12 * (j / 30); P.r(0, H - 30 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1; }
  }
  // ---------- builders ----------
  function bg(ctx, P, H, ph, curH = RH) {
    const it = H.items;
    ceiling(P); tiles(P); R.cornice(P, CEIL); floor(ctx, P, curH);
    R.wallAt(ctx, spr('rail'), RAIL[0], RAIL[1], 2);
    R.wallAt(ctx, spr('mirror'), MIR[0], MIR[1], 2); for (const x of SCX) R.wallAt(ctx, spr('sconce', 1), x, MIR[1] + 8, 1);
    for (const x of TOP_SCX) R.wallAt(ctx, spr('sconce', 1), x, TOP_SCY, 1);
    P.shadow(CAB[0] + CAB[2] / 2, FLOOR + 6, 44, 4, 0.28); R.wallAt(ctx, spr('cabinBack'), CAB[0], CAB[1], 2, FLOOR + 6);
    if (it.washer) P.shadow(158, FLOOR + 2, 22, 3, 0.28); else siphon(P); // Round 9 #2: the washer is bought — till then the sink's chrome trap shows under the counter
    R.wallAt(ctx, spr('sink'), SINK[0], SINK[1], 3);   // the washer itself is live (it shakes): dyn
    for (const [x, c] of [[140, '#f29ab0'], [145, '#7cc87a'], [171, '#59a8ef']]) { P.r(x, 163, 3, 6, c); P.p(x + 1, 162, '#ffffff'); }
    P.shadow(17, WC[1] + 41, 16, 3, 0.24);
    ctx.globalAlpha = 0.14; P.r(0, WC[1] + 12, 4, 28, '#2a1620'); ctx.globalAlpha = 1;
    R.wallAt(ctx, spr('wc'), WC[0], WC[1], 2);
    P.shadow(CATRUG[0] + 25, CATRUG[1] + 19, 25, 11, 0.16);
    R.sprAt(ctx, spr('catrug'), CATRUG[0], CATRUG[1]);
    if (it.bathmat) { P.shadow(90, 246, 26, 9, 0.14); R.sprAt(ctx, spr('bathmat'), 64, 236); }
  }
  function siphon(P) {
    const C = '#b8bec6', D = '#8a929c', L = '#e6eaf0';
    P.r(152, 174, 2, 13, C); P.p(152, 175, L); P.r(152, 186, 7, 2, C); P.r(152, 187, 7, 1, D); P.r(157, 180, 2, 7, C); P.r(157, 180, 8, 2, C); P.r(158, 181, 7, 1, D);
    P.r(165, 178, 2, 6, '#d0d4da'); P.p(165, 178, L); P.r(167, 179, 1, 4, '#9aa2ac'); // the flange on the wall
  }
  // the duck shop thumbnail lives in ui.js; draw our own little one here with sculpted wing & 2-tone beak
  function UI_DUCK() {
    return SP(18, 15, (a) => {
      const dk = a.mat('duck', '#ffd23a');
      a.ell(10, 10, 7, 4.4, IT, dk);
      a.ell(6, 5, 4, 3.8, IT, dk);
      a.ell(1.8, 6.2, 2, 1.2, IT, a.mat('beak', '#ff8a2a'));
    }, (d) => {
      d.px(5, 4, '#1a1a1a'); d.px(6, 3, '#ffffff');
      d.px(2, 6, '#ffb248'); d.px(1, 7, '#d85c14');
      d.px(7, 6, '#ff9eb0');
      d.hline(8, 12, 9, '#ffea80'); d.hline(8, 13, 10, '#f4bc24'); d.hline(9, 12, 11, '#d89a18');
      d.px(15, 7, '#ffe878');
    });
  }
  function drawCabinFront(ctx, P, H, t, doorOpen, wet, inside) {
    const x0 = CAB[0], y0 = CAB[1], w = CAB[2], glassY = y0 + 4, glassH = 162;
    const shift = Math.round(Math.max(0, Math.min(1, doorOpen || 0)) * 16);
    // Fixed side smoky glass panes
    ctx.save();
    ctx.fillStyle = inside ? 'rgba(42,54,68,0.24)' : 'rgba(42,54,68,0.34)';
    ctx.fillRect(x0 + 3, glassY, 21, glassH);
    ctx.fillRect(x0 + 60, glassY, 21, glassH);
    // Fixed side soft stepped vertical glass specular ribbons (no harsh diagonal scratches)
    ctx.globalAlpha = inside ? 0.34 : 0.46;
    P.r(x0 + 6, glassY + 8, 2, glassH - 24, '#8ba4c0');
    P.r(x0 + 8, glassY + 12, 1, glassH - 34, '#b4cadf');
    P.r(x0 + 64, glassY + 16, 2, glassH - 32, '#8ba4c0');
    P.r(x0 + 66, glassY + 20, 1, glassH - 42, '#b4cadf');
    // Two sliding center glass doors (clipped inside cabin frame)
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.rect(x0 + 3, glassY, w - 6, glassH); ctx.clip();
    const drawDoor = (dx, isLeft) => {
      ctx.fillStyle = inside ? 'rgba(54,68,86,0.22)' : 'rgba(51,62,76,0.28)';
      ctx.fillRect(dx, glassY, 15, glassH);
      ctx.globalAlpha = inside ? 0.30 : 0.38;
      P.r(dx + (isLeft ? 3 : 9), glassY + 16, 1, glassH - 36, '#a4c2de');
      P.r(dx + (isLeft ? 4 : 10), glassY + 26, 1, glassH - 58, '#d4e8fa');
      ctx.globalAlpha = 1;
      // Chrome inner edge stile + handle
      const ex = isLeft ? dx + 13 : dx;
      P.r(ex, glassY, 1, glassH, '#dce4ee');
      P.r(isLeft ? dx + 14 : dx + 1, glassY, 1, glassH, '#6a7482');
      const hx = isLeft ? dx + 10 : dx + 3;
      P.r(hx, y0 + 92, 2, 12, '#8a94a0');
      P.r(hx, y0 + 92, 1, 12, '#eef4fa');
    };
    drawDoor(x0 + 27 - shift, true);
    drawDoor(x0 + 42 + shift, false);
    // Wet condensation & streaking droplets during/after shower
    const wk = Math.max(0, Math.min(1, wet || 0));
    if (wk > 0.05) {
      ctx.globalAlpha = 0.48 * wk;
      for (let i = 0; i < 10; i++) {
        const dx = x0 + 6 + ((i * 13) % 72);
        const dy = glassY + 12 + Math.floor((i * 29 + t * (8 + (i % 3) * 4)) % (glassH - 22));
        P.r(dx, dy, 1, 2 + (i & 1), '#dff2ff');
        if (i % 3 === 0) P.p(dx, dy - 1, '#9cc4e4');
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Chrome outer frame & vertical mullions drawn ON TOP of glass, doors, water, and monkey
    P.r(x0, y0, w, 4, '#c2c8d0'); P.r(x0 + 1, y0 + 1, w - 2, 1, '#eef2f6'); P.r(x0 + 1, y0 + 3, w - 2, 1, '#8a929c');
    for (const mx of [x0, x0 + 24, x0 + 57, x0 + 81]) {
      P.r(mx, y0, 3, 166, '#c2c8d0');
      P.r(mx + 1, y0 + 2, 1, 162, '#eef2f6');
      P.r(mx + 2, y0 + 2, 1, 162, '#7d8794');
    }
    // Opaque 3D sculpted white front tray apron (covers y=200..234, hiding feet & lower tray splashes)
    R.sprAt(ctx, spr('trayApron'), x0 - 2, y0 + 166);
    if (H.items.duck) {
      const bob = (wet > 0.25 && Math.sin(t * 7.5) > 0.65) ? -1 : 0;
      P.shadow(x0 + 17, y0 + 166, 7.5, 1.5, 0.24);
      R.sprAt(ctx, fur('duck', () => UI_DUCK()), x0 + 8, y0 + 151 + bob);
    }
  }
  function front(ctx, P, H, t, st) {
    if (st && st.showerInside) {
      drawCabinFront(ctx, P, H, t, st.showerDoor || 0, st.showerWet || 0, true);
    }
    if (H.items.fern) { P.shadow(146 + 17, FLOOR + 12 + 49, 10, 2.5, 0.26); R.sprAt(ctx, fur('fern', R.FUR.fern), 146, FLOOR + 12); }
    if (st && st.aidOpen > 0.05) {
      const k = Math.min(1, st.aidOpen);
      const ax = 8, ay = 44, aw = 20, ah = 18;
      P.r(ax + 1, ay + 1, aw - 2, ah - 2, '#d6dce2');
      P.r(ax + 2, ay + 2, aw - 4, ah - 4, '#eef2f5');
      P.r(ax + 2, ay + 9, aw - 4, 1, '#9aa2ac');
      if (!st.aidTaken) { P.r(ax + 4, ay + 4, 4, 5, '#59c1ff'); P.r(ax + 4, ay + 3, 4, 1, '#f4f4f4'); }
      P.r(ax + 10, ay + 5, 4, 4, '#ffd23a'); P.r(ax + 10, ay + 4, 4, 1, '#e8702a');
      P.r(ax + 4, ay + 11, 5, 5, '#ef5a6a'); P.r(ax + 5, ay + 10, 3, 1, '#ffffff');
      P.r(ax + 11, ay + 11, 4, 5, '#3fdc7a'); P.r(ax + 11, ay + 10, 4, 1, '#ffffff');
      const dw = Math.max(2, Math.round(7 * k));
      P.r(ax + aw, ay, dw, ah, '#f4f4f2');
      P.r(ax + aw + dw - 1, ay, 1, ah, '#b4bac2');
      if (dw >= 4) { P.r(ax + aw + 1, ay + 7, 3, 3, '#c94f4f'); P.p(ax + aw + 2, ay + 8, '#ffffff'); }
    }
  }
  // ---------- live parts (Round 5 D: GAGS.view() → st.g) ----------
  const WCOL = [['#c94f6b', '#8f2f48'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12'], ['#e9e2d6', '#c4baa8']];
  function washerEff(w, ln, t, wc) {
    const wcDoor = wc && wc > 0.05 ? Math.min(1, wc * 1.8) : 0;
    const lnActive = ln && ln.mode === 'washer' && (ln.st === 'wash' || ln.st === 'washReady');
    return w || (wcDoor > 0 ? {
      ph: 'load', k: wc, a: 0, dx: 0, water: 0, door: wcDoor, inCount: wc < 0.55 ? 4 : 0,
      cols: ln && ln.cols && ln.cols.length ? ln.cols : WCOL,
    } : lnActive ? {
      ph: ln.st === 'washReady' ? 'ready' : 'wash', k: ln.progress || 0,
      a: Math.sin(t * 1.4) * 3.2 + t * 1.6,
      dx: ln.st === 'wash' ? ((Math.floor(t * 12) % 6 === 0) ? 1 : (Math.floor(t * 12) % 6 === 3) ? -1 : 0) : 0,
      water: ln.st === 'wash' ? 0.55 : 0, door: 0,
      cols: ln.cols && ln.cols.length ? ln.cols : WCOL,
    } : null);
  }
  function washerDx(eff, t) {
    const spinWob = (eff && eff.ph === 'spin' && eff.k > 0.25 && eff.k < 0.94) ? Math.round(Math.sin(t * 42) * 1.1) : 0;
    return Math.round((eff ? eff.dx : 0) + spinWob);
  }
  function washer(ctx, P, w, t, ln, wc) { // the drum through the porthole: sloshing water, tumbling clothes, suds; real-time wash/ready states; the door swings open to load/unload
    const eff = washerEff(w, ln, t, wc);
    const dx = washerDx(eff, t), cx = PORT[0] + dx, cy = PORT[1], run = eff && eff.ph !== 'done', WC = (eff && eff.cols && eff.cols.length) ? eff.cols : WCOL;
    R.sprAt(ctx, spr('washer'), WASH[0] + dx, WASH[1]);
    if (run) {
      const n = eff.ph === 'load' ? 1 : eff.ph === 'fill' ? 2 : eff.ph === 'wash' ? 3 : 4;
      const ledCol = eff.ph === 'ready' ? ['#3fdc7a', '#66ee90', '#8effa4', '#66ee90'][Math.floor(t * 7) & 3] : '#7af09a';
      for (let i = 0; i < n; i++) P.r(cx + 4 + i * 3, 179, 2, 2, ledCol);
      ctx.globalAlpha = eff.ph === 'ready' ? 1 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 6));
      P.p(cx - 8, 181, eff.ph === 'ready' ? '#6aff88' : '#ffb040');
      ctx.globalAlpha = 1;
    }
    if (!eff) return;
    const door = eff.door || 0;
    if (door > 0.05) { // open: the dark drum + gasket, the door seen edge-on to the left
      P.circ(cx, cy, 11, '#9aa0a8'); P.circ(cx, cy, 10, '#343a44'); P.circ(cx, cy, 8, '#3e4652');
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.p(Math.round(cx + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6), '#59616e'); }
      const lie = eff.ph === 'load' ? Math.min(4, eff.inCount || 0) : 4; for (let i = 0; i < lie; i++) { const c = WC[i % WC.length]; P.ell(cx - 5 + i * 3, cy + 6 - (i % 2), 2.4, 1.6, c[0]); P.p(cx - 5 + i * 3, cy + 5 - (i % 2), c[1]); }
      const rx = Math.max(2, 13 * (1 - 0.8 * door)), ox = Math.round(cx - 13 - door * 4 + (13 - rx));
      P.ell(ox, cy, rx, 13, '#c2c8d0'); P.ell(ox, cy, Math.max(1, rx - 2.5), 10, '#8fb4d8'); P.r(Math.round(ox - rx), cy - 1, 1, 3, '#8a929c');
      return;
    }
    const wlBase = cy + 9 - Math.round(18 * (eff.water || 0)), spin = eff.ph === 'spin' && eff.k > 0.25;
    for (let x = -9; x <= 9; x++) {
      const wave = eff.ph === 'wash' || eff.ph === 'fill' ? Math.round(Math.sin(t * 7 + x * 0.48) * 1.4) : 0;
      const wl = wlBase + wave;
      for (let y = -9; y <= 9; y++) { if (x * x + y * y > 92) continue; const Y = cy + y; P.p(cx + x, Y, eff.ph === 'ready' ? '#4a6484' : Y === wl ? '#d6f0ff' : Y > wl ? ((x + y + Math.floor(t * 8)) % 7 ? '#3f78b0' : '#4f88c0') : '#56769c'); }
    }
    if (spin) { // a colourful blur ring
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + eff.a, r = 4 + (i % 3) * 1.5; P.p(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), WC[i % WC.length][i % 2]); }
      ctx.globalAlpha = 0.35; P.circ(cx, cy, 3, '#e8eef6'); ctx.globalAlpha = 1;
    } else if (eff.ph === 'ready') {
      for (let i = 0; i < 4; i++) { const c = WC[i % WC.length]; P.ell(cx - 5 + i * 3, cy + 5 - (i % 2), 2.4, 1.7, c[0]); P.p(cx - 5 + i * 3, cy + 4 - (i % 2), c[1]); }
      const g3 = Math.floor(t * 4.5) % 3;
      if (g3 === 0) P.p(cx + 4, cy - 5, '#ffffff');
      else if (g3 === 1) P.p(cx - 2, cy - 3, '#c8f6ff');
      else P.p(cx + 1, cy - 6, '#e6fcff');
    } else if (eff.ph !== 'load') {
      const items = [];
      for (let i = 0; i < 4; i++) {
        const a = eff.a + i * Math.PI / 2, r = 4.5 + (i % 2) * 1.5, c = WC[i % WC.length];
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.9 + (eff.ph === 'fill' ? 3 : 0));
        items.push({ x, y, c, top: Math.sin(a) < 0 });
      }
      items.sort((p, q) => p.y - q.y);
      for (const it of items) { P.ell(it.x, it.y, 2.4, 1.7, it.top ? it.c[0] : it.c[1]); P.p(it.x - 1, it.y - 1, it.top ? '#ffffff' : it.c[0]); }
      if (eff.ph === 'wash') {
        const foamN = Math.min(9, 4 + Math.floor((eff.k || 0.3) * 6));
        for (let i = 0; i < foamN; i++) {
          const x = cx - 7 + Math.round(i * (14 / Math.max(1, foamN - 1)) + Math.sin(t * 5 + i) * 0.8);
          const y = wlBase - 1 - (i % 2) + Math.round(Math.sin(t * 7 + (x - cx) * 0.48));
          if ((x - cx) ** 2 + (y - cy) ** 2 < 80) { P.p(x, y, '#ffffff'); P.p(x + 1, y, '#e8f4ff'); }
        }
        for (let b = 0; b < 3; b++) {
          const bp = (t * 1.4 + b * 0.33) % 1, bx = cx - 4 + b * 4, by = cy + 6 - Math.round(bp * 12);
          if ((bx - cx) ** 2 + (by - cy) ** 2 < 72) P.p(bx, by, '#d8f4ff');
        }
      }
    }
    P.p(cx - 6, cy - 5, '#e6f2ff'); P.p(cx - 5, cy - 6, '#e6f2ff'); P.p(cx - 4, cy - 7, '#ffffff'); // glass shine
  }
  function railHeat(ctx, P, k, t) { // the heated towel rail warms up: a copper glow on the chrome + a shimmer above
    const [x0, y0] = RAIL; ctx.globalAlpha = 0.5 * k; const c = '#ff6a2a';
    P.r(x0, y0, 3, 62, c); P.r(x0 + 19, y0, 3, 62, c);
    for (let y = 6; y < 60; y += 9) { if (y > 16 && y < 50) P.r(x0 + 16, y0 + y, 4, 2, c); else P.r(x0 + 2, y0 + y, 18, 2, c); }
    ctx.globalAlpha = 0.3 * k; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const y = y0 - 2 - j * 2 - ((t * 10) % 2), x = x0 + 3 + i * 5 + Math.round(Math.sin(t * 4 + j * 0.9 + i) * 1.2); P.p(x, Math.round(y), '#fff4e8'); }
    ctx.globalAlpha = 1;
  }
  function drawCatEyes(P, g, t, st, inNight) {
    if (!g.cat) return;
    if (inNight) {
      const blink = ((t * 0.42) % 1) > 0.93;
      const px = st && st.mkX !== undefined ? (st.mkX < 136 ? 0 : st.mkX > 158 ? 2 : 1) : 1;
      for (const x of [141, 158]) {
        if (blink) P.r(x, 247, 4, 1, '#588838');
        else { P.r(x, 246, 4, 3, '#8ac85a'); P.r(x + px, 246, 2, 3, '#1e1e22'); P.p(x + (px > 0 ? 0 : 2), 246, '#d8f4b8'); }
      }
      return;
    }
    const ck = g.cat, blink = ck > 0.68 && ck < 0.85, pxOff = ck < 0.15 ? 1 : Math.round(1.5 + Math.sin((ck - 0.15) / 0.53 * Math.PI * 2) * 0.9);
    for (const x of [141, 158]) {
      if (blink) P.r(x, 247, 4, 1, '#8ac85a');
      else { P.r(x, 246, 4, 3, '#8ac85a'); P.r(x + pxOff, 246, 2, 3, '#1e1e22'); P.p(x, 246, '#d8f4b8'); }
    }
  }
  function dyn(ctx, P, H, t, st) {
    const g = (st && st.g) || {};
    const ln = (typeof GAME !== 'undefined' && GAME.laundryInfo) ? GAME.laundryInfo() : { st: 'idle' };
    const blOn = !st || st.bathLight !== false;
    const ssB = R.skyState ? R.skyState() : { dark: 0 };
    const eveK = Math.max(st.lDark || 0, Math.min(1, ssB.dark * 1.1));
    const scK = 0.35 + 0.65 * eveK;
    if (blOn) {
      for (const x of TOP_SCX) R.pool(ctx, x + 4, TOP_SCY + 8, 13, 12, '#fff1c0', 0.14 * scK);
      for (const x of [12, 168]) R.pool(ctx, x, 26, 12, 10, '#fff2c8', 0.10 * eveK);
    } else {
      for (const x of TOP_SCX) R.sprAt(ctx, spr('sconce', 0), x, TOP_SCY);
      for (const x of [12, 168]) { P.r(x - 2, 21, 5, 2, '#7a746c'); P.p(x, 20, '#5a544c'); }
    }
    // Bath mirror depth: subtle bevel highlight, sconce rim reflections, reflection hint & shower steam fog
    const gx = MIR[0] + 3, gy = MIR[1] + 3, gw = MIR[2] - 6, gh = MIR[3] - 6;
    P.r(gx, gy, gw, 1, '#e8f4fc'); P.r(gx, gy, 1, gh, '#d8e8f4');
    if (g.bsc !== false) {
      for (const x of SCX) R.pool(ctx, x + 4, MIR[1] + 16, 12, 11, '#fff1c0', 0.14 * scK);
      ctx.globalAlpha = 0.28; P.r(gx, gy + 4, 2, 14, '#ffe8b4'); P.r(gx + gw - 2, gy + 4, 2, 14, '#ffe8b4');
      ctx.globalAlpha = 0.16 + Math.sin(t * 1.8) * 0.05;
      P.line(MIR[0] + 4, MIR[1] + 8, MIR[0] + 11, MIR[1] + 3, '#ffffff');
      const shOff = Math.floor((t * 9) % (gh + 14)) - 7;
      if (shOff > 1 && shOff < gh - 3) { ctx.globalAlpha = 0.14; P.line(gx + 2, gy + shOff, gx + Math.min(gw - 2, 12), gy + Math.max(1, shOff - 6), '#ffffff'); }
      ctx.globalAlpha = 1;
    } else for (const x of SCX) R.sprAt(ctx, spr('sconce', 0), x, MIR[1] + 8); // clean off sconce sprite
    const me = st && st.me;
    if (me && me.e && me.k > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
      ctx.imageSmoothingEnabled = false;
      const rx = Math.round(gx + gw / 2 + (me.x - 154) * 0.25);
      const ry = Math.round(gy + gh + 10 + ((me.y || 246) - 246) * 0.25);
      ctx.globalAlpha = 0.50 * me.k;
      ctx.translate(rx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(me.e.cv, -me.e.ox, ry - me.e.oy);
      ctx.restore();
    }
    const steam = (st && st.bathSteam) || 0;
    if (steam > 0.04) {
      ctx.globalAlpha = Math.min(0.68, steam * 0.68);
      P.r(gx, gy, gw, gh, '#edf6fc');
      ctx.globalAlpha = Math.min(0.55, steam * 0.55);
      for (let i = 0; i < 6; i++) {
        const dx = gx + 3 + ((i * 7) % Math.max(4, gw - 6));
        const dy = gy + 4 + Math.floor(((i * 9 + t * (1.2 + i * 0.3)) % Math.max(6, gh - 8)));
        P.p(dx, dy, '#ffffff'); P.p(dx, dy + 1, '#c8e4f6');
      }
      ctx.globalAlpha = 1;
    }
    if (!(st && (st.showerInside || st.cheepsInShower))) {
      drawCabinFront(ctx, P, H, t, (st && st.showerDoor) || 0, (st && st.bathSteam) || 0, false);
    }
    if (st && st.spongeHeld) {
      P.r(SPONGE[0] + 6, SPONGE[1] + 1, 4, 2, '#c2c8d0'); P.p(SPONGE[0] + 7, SPONGE[1] + 1, '#ffffff');
    } else {
      const wig = st && st.spongeWig > 0 ? Math.round(Math.sin(t * 36) * (st.spongeWig / 0.45) * 1.5) : 0;
      R.wallAt(ctx, spr('sponge'), SPONGE[0] + wig, SPONGE[1], 2);
    }
    if (H.items.washer) washer(ctx, P, g.wash, t, ln, st && st.washCollect);
    const sinkSoak = ln && ln.mode === 'sink' && (ln.st === 'sink' || ln.st === 'washReady');
    if (sinkSoak || (g.sinkWash && g.sinkWash.ph !== 'wait')) {
      const activeSw = g.sinkWash && g.sinkWash.ph !== 'wait' ? g.sinkWash : null;
      const cols = (activeSw && activeSw.cols && activeSw.cols.length) ? activeSw.cols : (ln.cols && ln.cols.length ? ln.cols : WCOL);
      const isWash = (activeSw && activeSw.ph === 'wash') || (sinkSoak && ln.st === 'sink');
      const wob = isWash ? Math.round(Math.sin(t * (activeSw ? 11 : 2.8)) * (activeSw ? 1.5 : 0.8)) : 0;
      P.r(139, 168, 35, 3, '#bfe8ff'); P.r(140, 167, 33, 1, '#e6f8ff');
      for (let i = 0; i < Math.min(3, cols.length); i++) {
        const c = cols[i], cx = 147 + i * 8 + wob, cy = 169 - (i % 2);
        P.ell(cx, cy, 4, 2.2, c[0]); P.p(cx - 1, cy - 1, c[1]);
      }
      for (let i = 0; i < 7; i++) {
        const rise = isWash ? ((t * 1.8 + i * 0.27) % 1) : 0;
        const bx = 142 + i * 5 + Math.sin(t * 4.5 + i) * 1.2, by = 167 - (i & 1) - rise * 3.5;
        ctx.globalAlpha = isWash ? (1 - rise * 0.45) : 1;
        P.ell(bx, by, 2.1 + rise * 0.5, 1.4 + rise * 0.4, i % 3 ? '#ffffff' : '#d8f0ff');
      }
      ctx.globalAlpha = 1;
      if (sinkSoak && ln.st === 'washReady') {
        const s3 = Math.floor(t * 5) % 3;
        if (s3 === 0) P.p(146, 162, '#ffffff');
        else if (s3 === 1) P.p(160, 161, '#c8f8ff');
        else P.p(154, 159, '#fff6a8');
      }
    }
    if (g.tap > 0) { // the faucet runs
      ctx.globalAlpha = Math.min(1, g.tap * 1.5); for (let y = 164; y < 170; y++) { P.p(152, y, (y + Math.floor(t * 20)) % 3 ? '#9fd8ff' : '#e6f6ff'); P.p(153, y, '#c8ecff'); }
      const spA = (t * 2.8) % 1, spR = Math.round(spA * 3);
      ctx.globalAlpha = Math.min(1, g.tap * 1.5) * (1 - spA * 0.5); P.p(149 - spR, 168, '#bfe6ff'); P.p(156 + spR, 168, '#bfe6ff');
      ctx.globalAlpha = Math.min(1, g.tap * 1.5); P.r(148, 169, 10, 1, '#d8f0ff');
      const dph = (t * 6) % 1; P.p(149 - Math.round(dph * 2), 167 - Math.round(Math.sin(dph * Math.PI) * 2), '#e8f8ff'); P.p(156 + Math.round(dph * 2), 167 - Math.round(Math.sin(dph * Math.PI) * 2), '#e8f8ff');
      if (!g.sinkWash) { for (let i = 0; i < 4; i++) P.ell(147 + i * 4, 169 - (i & 1), 1.6, 1.1, i % 2 ? '#ffffff' : '#dff2ff'); }
      ctx.globalAlpha = 1;
    } else {
      // slow ambient faucet water droplet (~8s cycle)
      const dc = t % 8;
      if (dc < 0.72) {
        const dy = Math.round(163 + (dc / 0.72) * (dc / 0.72) * 7);
        P.p(152, dy, '#bfe8ff');
        if (dc > 0.58) { P.p(151, 169, '#d8f4ff'); P.p(153, 169, '#d8f4ff'); }
      }
    }
    if (g.rail > 0) railHeat(ctx, P, g.rail, t);
    { // hinged wooden toilet lid: 4 crisp integer-pixel steps (closed, 30 deg, 60 deg, upright open — zero ctx.rotate)
      const wl = Math.max(0, Math.min(1, (st && st.wcLid) || 0));
      if (wl <= 0.04) {
        P.r(WC[0] + 1, WC[1] + 6, 37, 5, '#64381c'); P.r(WC[0] + 2, WC[1] + 6, 35, 3, '#86502c');
        P.r(WC[0] + 4, WC[1] + 7, 31, 1, '#a86e42'); P.r(WC[0] + 4, WC[1] + 10, 31, 1, '#361a0a');
        P.p(WC[0] + 5, WC[1] + 9, '#d8dee6'); P.p(WC[0] + 6, WC[1] + 9, '#ffffff'); P.p(WC[0] + 7, WC[1] + 9, '#9aa2ae');
      } else {
        P.r(WC[0] + 4, WC[1] + 9, 34, 3, '#64381c');
        P.r(WC[0] + 5, WC[1] + 9, 32, 2, '#86502c');
        P.r(WC[0] + 7, WC[1] + 9, 28, 1, '#a86e42');
        P.r(WC[0] + 5, WC[1] + 12, 32, 1, '#361a0a');
        const hx = WC[0] + 6, hy = WC[1] + 9;
        if (wl < 0.42) {
          for (let i = 0; i < 28; i++) {
            const yy = hy - Math.round(i * 0.52);
            P.r(hx + i, yy - 3, 2, 4, '#64381c'); P.r(hx + i, yy - 3, 2, 2, '#86502c'); P.p(hx + i, yy - 2, '#a86e42');
          }
        } else if (wl < 0.78) {
          for (let i = 0; i < 24; i++) {
            const xx = hx + Math.round(i * 0.46), yy = hy - i;
            P.r(xx - 1, yy - 2, 4, 3, '#64381c'); P.r(xx, yy - 2, 2, 2, '#86502c'); P.p(xx, yy - 1, '#a86e42');
          }
        } else {
          P.r(hx - 2, hy - 31, 5, 32, '#64381c'); P.r(hx - 1, hy - 30, 3, 30, '#86502c'); P.vl(hx, hy - 28, 26, '#a86e42');
        }
        P.p(WC[0] + 5, WC[1] + 9, '#d8dee6'); P.p(WC[0] + 6, WC[1] + 9, '#ffffff');
      }
    }
    drawCatEyes(P, g, t, st, false);
    if (blOn && (st.lDark || 0) < 0.35 && H.items.duck) R.sparkle(P, CAB[0] + 14, CAB[1] + 153, t, 0.4, '#fff8c8', 2.8);
  }
  function litSconce(ctx, P, x, y, rList, alpha) {
    R.sprAt(ctx, spr('sconce', 1), x, y);
    R.diffuse(ctx, x + 4, y + 8, (rList[0] || 14) * 1.15, (rList[0] || 14) * 1.05, '#ffe9a8', alpha * 1.85, { core: 0.45, coreCol: '#fff8d8' });
  }
  function night(ctx, P, H, t, st) { // dim/dark: whichever lamp group stays on glows through dimness; completely dark keeps cat eyes & washer LED
    const g = (st && st.g) || {};
    if (st && st.bathLight !== false) {
      for (const x of TOP_SCX) {
        litSconce(ctx, P, x, TOP_SCY, [20, 14, 8], 0.14);
        R.diffuse(ctx, x - (x > 90 ? 12 : 0) + 4, TOP_SCY + 34, 44, 42, '#ffe9b8', 0.18);
      }
      for (const x of [12, 168]) R.pool(ctx, x, 24, 14, 12, '#fff2c8', 0.14);
      R.diffuse(ctx, 84, 124, 84, 74, '#ffebb8', 0.14, { bounce: [90, FLOOR + 18, 76, 22, 0.12, '#ffe4a8'] });
    }
    if (g.bsc !== false) {
      for (const x of SCX) litSconce(ctx, P, x, MIR[1] + 8, [22, 14, 7], st && st.dim ? 0.13 : 0.16);
      R.diffuse(ctx, MIR[0] + MIR[2] / 2, MIR[1] + 28, 70, 72, '#ffe9b8', st && st.dim ? 0.24 : 0.28, { core: 0.55, coreCol: '#fff4cc', bounce: [146, FLOOR + 16, 58, 18, st && st.dim ? 0.17 : 0.20, '#ffe4a8'] });
    }
    drawCatEyes(P, g, t, st, true);
    if (H.items.washer) {
      const ln = (typeof GAME !== 'undefined' && GAME.laundryInfo) ? GAME.laundryInfo() : { st: 'idle' };
      const eff = washerEff(g.wash, ln, t, st && st.washCollect);
      const cx = PORT[0] + washerDx(eff, t);
      if (eff && eff.ph !== 'done') {
        const phName = eff.ph;
        const n = phName === 'load' ? 1 : phName === 'fill' ? 2 : phName === 'wash' ? 3 : 4;
        const ledC = phName === 'ready' ? ['#3fdc7a', '#66ee90', '#8effa4', '#66ee90'][Math.floor(t * 7) & 3] : '#7af09a';
        for (let i = 0; i < n; i++) P.r(cx + 4 + i * 3, 179, 2, 2, ledC);
        ctx.globalAlpha = phName === 'ready' ? 1 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 6));
        P.p(cx - 8, 181, phName === 'ready' ? '#6aff88' : '#ffb040');
        ctx.globalAlpha = 1;
      } else {
        P.p(cx - 8, 181, '#3c8868');
      }
    }
  }
  function spots(it) {
    return { catrug: CATRUG.slice(), shower: [CAB[0], CAB[1], CAB[2], 150], head: HEAD.slice(), mirror: MIR.slice(), sink: VAN.slice(), toilet: WC.slice(), sponge: SPONGE.slice(), duck: it && it.duck ? [CAB[0] + 8, CAB[1] + 150, 18, 15] : null,
      washer: it.washer ? WASH.slice() : null, porthole: it.washer ? PORT.slice() : null, faucet: [148, 158, 16, 16], rail: RAIL.slice(), aid: [8, 44, 20, 18], fern: it.fern ? [146, 240, 34, 50] : null, fresco: [0, 0, 180, 27], bathmat: it.bathmat ? [64, 236, 52, 18] : null,
      bathStool: [110, 207, 20, 29], bathStoolAt: [152, 232],
      topSconces: TOP_SCX.map((x) => [x - 2, TOP_SCY - 2, 12, 20]), light: [TOP_SCX[1] - 2, TOP_SCY - 2, 12, 20], ceilingLight: [TOP_SCX[0] - 2, TOP_SCY - 2, 12, 20],
      sconceL: [SCX[0], MIR[1] + 8, 8, 16], sconceR: [SCX[1], MIR[1] + 8, 8, 16],
      kit: [8, 44], mosq: [30, 168, 254], visit: [150, 278], visitFly: [146, 276, 70], party: { pusya: [150, 252], monty: [52, 282], zhuk: [130, 290] } };
  }
  R.register('bath', { bg, floor, dyn, front, night, spots, thumbs: { washer: () => spr('washer'), bathmat: () => spr('bathmat'), duck: () => fur('duck', () => UI_DUCK()) } });
  return { spots, CAB, HEAD, drawCabinFront, drawTallCeil };
})();
