'use strict';
// ===== Балкон — drawn by hand from the user's photo (IMG_7780) =====
// warm wooden lining (вагонка) on the ceiling and the parapet, a long white PVC window with the city outside (lit windows at night);
// left: the palm in a big planter box of soil — Крот Монти lives in it; right: the desk with the computer (3 upgrade steps, tap → mini-games)
// and the black office chair; tulle on the right sash. Round 7: the sill is free for bought things (lava lamp, radio).
// The room is drawn as a layer with transparent glass so clouds (and the bird at the feeder) can drift behind the window frame.
const BALCONY = (() => {
  const SP = MONKEY.sprite, K = MONKEY.K, IT = K.IT, ITC = K.ITC, R = ROOMS, RW = R.RW, RH = R.RH, FLOOR = R.FLOOR, GROUND = R.GROUND, fur = R.fur, hash = PX.hash;
  // ---- layout (canvas px): art, hotspots and tests read these ----
  const CEIL = 22, GL = [0, 32, RW, 96], SILL = 132, SASH = [[4, 58], [62, 118], [122, 176]], DESK = [114, 172], CHAIR = [128, 174], BOX = [-4, 236, 82, 38], TREE = [-14, 54];
  const TREE_Y = [140, 118, 96, 74, 54];
  function treeSlotsPos(stg) {
    const s = Math.min(4, Math.max(0, (stg !== undefined ? stg : (typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4)) | 0));
    const cy = TREE_Y[s];
    return [[20, cy + 6], [27, cy + 12], [14, cy + 10], [22, cy + 18], [31, cy + 20]];
  }
  const MONTY = [48, 256], HAM = [20, 174], TEL = [104, 98], FLO = [78, 112], FEED = [110, 36], LAVA = [160, 96], RADIO = [52, 114], WHITEBOX = [132, 112], LANTERN_TOP = [80, -2], LANTERN_BOT = [80, 139]; // Round 7 #5; v110: bottom lantern below sill; Wave 4A: WHITEBOX/LAVA cleared from bezel, top lantern trimmed 2px
  const PCS = { old: { at: [124, 132], scr: [132, 137, 26, 19] }, laptop: { at: [128, 148], scr: [134, 150, 26, 16] }, tower: { at: [116, 130], scr: [137, 132, 38, 22] } };
  const pcLvl = (it) => (PCS[it.pc] ? it.pc : null); // Round 6 E: null = no computer yet (an empty desk)
  // ---------- sprites ----------
  const S = {
    // old beige CRT monitor + beige keyboard
    old: () => SP(46, 40, (a) => {
      const bg = a.mat('bPcB', '#d8cfb8', 2), bd = a.mat('bPcD', '#bdb39a', 2);
      a.rbox(4, 0, 42, 30, 3, IT, bg, { bulge: 0.3 }); a.rbox(10, 28, 36, 33, 1, IT, bd); a.box(14, 33, 32, 35, IT, bg);
      a.box(7, 4, 35, 25, IT, a.mat('bPcScr', '#2a3a2e'), { flat: 0.8 });
      a.rbox(0, 35, 40, 40, 1, IT, bg, { flat: 0.5 });
    }, (d) => { for (let x = 2; x < 38; x += 2) { d.px(x, 37, '#a89e86'); if (x % 4) d.px(x + 1, 38, '#a89e86'); } d.px(36, 27, '#3fdc7a'); d.hline(31, 34, 27, '#9a917a'); }),
    // silver laptop
    laptop: () => SP(40, 26, (a) => {
      const sv = a.mat('bLap', '#b8bcc4', 2);
      a.rbox(5, 0, 35, 21, 1.5, IT, sv); a.box(6, 2, 34, 19, IT, a.mat('bLapScr', '#1e2a44'), { flat: 0.8 });
      a.poly([[2, 21], [38, 21], [40, 26], [0, 26]], IT, a.mat('bLapB', '#cdd1d8', 2));
    }, (d) => { for (let x = 6; x < 34; x += 2) d.px(x, 23, '#8a8e96'); d.hline(16, 24, 25, '#a4a8b0'); }),
    // black wide monitor + black tower with a blue light + black keyboard with colour keys
    tower: () => SP(64, 44, (a) => {
      const bk = a.mat('bTw', '#1c1c22', 2), bk2 = a.mat('bTw2', '#2a2a32', 2);
      a.rbox(0, 8, 15, 44, 1.5, IT, bk2, { bulge: 0.2 });
      a.rbox(19, 0, 62, 26, 1, IT, bk); a.box(21, 2, 60, 24, IT, a.mat('bTwScr', '#12141c'), { flat: 0.8 });
      a.box(38, 26, 43, 37, IT, bk); a.rbox(30, 37, 51, 40, 1, IT, bk);
      a.rbox(20, 40, 62, 44, 1, IT, bk2, { flat: 0.5 });
    }, (d) => { for (let y = 12; y < 42; y++) d.px(13, y, y % 6 < 3 ? '#3a8cff' : '#59c1ff'); for (let x = 3; x < 11; x += 2) d.px(x, 14, '#4a4a54'); d.px(4, 38, '#3fdc7a');
      const C = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']; for (let x = 22; x < 60; x += 2) d.px(x, 42, C[(x / 2) % 5]); }),
    // black desk: top + two legs (Round 11 #3: no drawer block on the right any more — you see the wall through it)
    desk: () => SP(70, 66, (a) => {
      const bk = a.mat('bDesk', '#24222a', 2), bt = a.mat('bDeskT', '#34323c', 2);
      a.box(0, 0, 70, 5, IT, bt); a.box(2, 5, 6, 66, IT, bk); a.box(64, 5, 68, 66, IT, bk);
    }, (d) => { d.hline(0, 69, 0, '#4a4852'); }),
    // black mesh office chair seen from the back: headrest, sculpted bolster backrest, armrests, gas lift, 2px shaded 5-star base on wheels
    chair: () => SP(44, 92, (a) => {
      const bk = a.mat('bCh', '#1a1a20', 2), ms = a.mat('bChMesh', '#2a2a32', 0), ch = a.mat('chrome', '#c2c8d0');
      a.rbox(12, 0, 32, 9, 3, IT, ms); a.box(20, 9, 24, 14, IT, bk);
      a.rbox(4, 13, 40, 54, 6, IT, ms, { bulge: 0.3 }); a.rbox(8, 17, 36, 50, 4, IT, a.mat('bChIn', '#22222a', 0), { flat: 0.6 });
      a.rbox(0, 48, 8, 52, 1.5, IT, bk); a.rbox(36, 48, 44, 52, 1.5, IT, bk); a.box(2, 52, 5, 58, IT, bk); a.box(39, 52, 42, 58, IT, bk);
      a.rbox(4, 54, 40, 62, 3, IT, bk); a.box(20, 62, 24, 78, IT, ch);
      a.tube([[22, 79, 1.8], [3, 84, 1.5]], IT, bk); a.tube([[22, 79, 1.8], [41, 84, 1.5]], IT, bk); a.tube([[22, 79, 1.8], [12, 87, 1.5]], IT, bk); a.tube([[22, 79, 1.8], [32, 87, 1.5]], IT, bk);
      for (const [x, y] of [[3, 87], [41, 87], [12, 90], [32, 90]]) a.ell(x, y, 2.4, 2.2, IT, a.mat('bChW', '#101014'));
    }, (d) => {
      d.hline(14, 29, 2, '#484856'); d.hline(10, 34, 15, '#464654');
      for (let y = 18; y <= 48; y++) { d.px(7, y, '#383844'); d.px(36, y, '#14141a'); } // side bolsters
      for (let y = 18; y <= 24; y++) { d.hline(10, 33, y, '#2f2f39'); }
      for (let y = 34; y <= 48; y++) { d.hline(11, 32, y, '#18181f'); }
      for (const ry of [23, 30, 37, 44]) { d.hline(10, 33, ry, '#282832'); d.hline(12, 31, ry + 1, '#14141a'); }
      d.hline(12, 31, 40, '#3e3e4c'); // lumbar seam highlight
      for (let y = 63; y <= 76; y++) d.px(21, y, '#eef2f6');
      d.hline(8, 20, 81, '#3a3a46'); d.hline(24, 36, 81, '#2a2a34');
    }),
    // Round 7 #5 (bought): a lava lamp — chrome cap and cone base, glowing magenta/violet glass capsule (the wax blobs are drawn live in dyn)
    lava: () => SP(14, 36, (a) => {
      const cr = a.mat('bLavaC', '#a4aebf', 2);
      a.poly([[5, 0], [9, 0], [10, 6], [4, 6]], IT, cr);
      a.poly([[4, 6], [10, 6], [12, 24], [2, 24]], IT, a.mat('bLavaG', '#64308c', 1), { flat: 0.7 });
      a.poly([[2, 24], [12, 24], [14, 36], [0, 36]], IT, cr);
    }, (d) => {
      // metallic highlights on chrome cap & base + warm magenta inner glow & glossy curved highlight
      d.hline(5, 8, 1, '#eef4ff');
      for (let y = 1; y < 6; y++) d.px(5, y, '#eef4ff');
      for (let y = 8; y < 23; y++) {
        if (y >= 16) d.hline(4, 9, y, y > 19 ? '#9642b8' : '#7a36a0');
        const lx = 4 + Math.floor((y - 6) / 9);
        if (y % 2 === 0) d.px(lx, y, '#e6c8ff');
        if (y < 18 && y % 3 === 0) d.px(lx + 1, y, '#fff0ff');
      }
      for (const [bx, by, bw, bh, c0, c1] of [[6, 9, 3, 3, '#ff68c8', '#ffc2ec'], [4, 14, 4, 3, '#ff8e58', '#ffe298'], [6, 19, 4, 3, '#ff50b8', '#ffaae4']]) {
        for (let dy = 0; dy < bh; dy++) for (let dx = 0; dx < bw; dx++) {
          if ((dx === 0 || dx === bw - 1) && (dy === 0 || dy === bh - 1)) continue;
          d.px(bx + dx, by + dy, (dx === 1 && dy === 0) ? c1 : c0);
        }
      }
      for (let y = 25; y < 35; y++) { d.px(3, y, '#eef4ff'); d.px(11, y, '#6e7688'); }
      d.hline(2, 11, 24, '#eef4ff'); d.hline(1, 12, 30, '#727b8e');
    }),
    // IMG_8173..8177: matte-white gypsum carousel-canopy trinket box with fluted tent lid, spire finial, baroque rim & gold trim
    whitebox: () => SP(18, 20, () => {}, (d) => {
      const out = '#423a35', w1 = '#ffffff', w2 = '#e6e0d6', w3 = '#c4bcb0', fl = '#9e9588', gd = '#d8b464';
      // pointed gold-tipped finial spire (x=8..9, y=0..2)
      d.px(8, 0, gd); d.px(9, 0, gd);
      d.px(8, 1, w1); d.px(9, 1, w2); d.px(7, 2, out); d.px(8, 2, w1); d.px(9, 2, w2); d.px(10, 2, out);
      // swirled fluted conical tent lid (y=3..9)
      for (let y = 3; y <= 9; y++) {
        const hw = Math.min(7, 1 + Math.floor((y - 2) * 0.95));
        for (let dx = -hw; dx <= hw; dx++) {
          const x = 9 + dx, edge = Math.abs(dx) === hw;
          if (edge) d.px(x, y, out);
          else {
            const groove = ((dx + Math.floor(y * 0.45) + 10) % 3 === 0);
            d.px(x, y, groove ? fl : dx < 0 ? w1 : w2);
          }
        }
      }
      // scalloped baroque crown rim with subtle gold trim (y=10..11)
      d.px(1, 10, out); d.hline(2, 15, 10, gd); d.px(16, 10, out);
      for (let x = 2; x <= 15; x++) d.px(x, 11, x % 2 ? w3 : out);
      // cylindrical body with embossed carousel horses & vertical pillars (y=12..17)
      for (let y = 12; y <= 17; y++) {
        d.px(2, y, out); d.px(15, y, out);
        for (let x = 3; x <= 14; x++) {
          const pillar = x === 5 || x === 9 || x === 13;
          const relief = !pillar && (y === 14 || y === 15) && (x === 7 || x === 11);
          d.px(x, y, pillar ? w1 : relief ? gd : x < 9 ? w2 : w3);
        }
      }
      // beaded base rim + soft sill shadow (y=18..19)
      d.px(2, 18, out); for (let x = 3; x <= 14; x++) d.px(x, 18, x % 2 ? w2 : w3); d.px(15, 18, out);
      d.hline(3, 14, 19, out);
    }),
    // Round 7 #5 (bought): a red retro radio — handle, speaker grille, a dial, a telescopic antenna
    radio: () => SP(26, 18, (a) => {
      const rd = a.mat('bRadio', '#c8463a', 2);
      a.tube([[6, 5, 0.8], [8, 1, 0.8], [17, 1, 0.8], [19, 5, 0.8]], IT, a.mat('bRadioH', '#3b2433'));
      a.tube([[21, 5, 0.5], [25, 0, 0.4]], IT, a.mat('chrome', '#c2c8d0'));
      a.rbox(0, 4, 26, 18, 2, IT, rd, { bulge: 0.25 });
      a.rbox(2, 7, 14, 16, 1, IT, a.mat('bRadioG', '#eadcc0', 1), { flat: 0.6 });
      a.ell(19.5, 11, 3.2, 3.2, IT, a.mat('bRadioD', '#f4e8c8', 1));
    }, (d) => { for (let y = 8; y < 16; y += 2) for (let x = 3; x < 14; x += 2) d.px(x + (y % 4 ? 1 : 0), y, '#8a7a64'); d.px(19, 9, '#3b2433'); d.px(19, 10, '#3b2433'); d.hline(16, 23, 16, '#9a2e26'); }),
    // striped hammock strung from the palm trunk to a hook in the wall (same red/yellow as the old yard one)
    hammock: () => SP(86, 36, (a) => {
      const rp = a.mat('bRope', '#d8c49c'), pts = [];
      for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([6 + t * 74, 6 + Math.sin(Math.PI * t) * 24, 1.8 + Math.sin(Math.PI * t) * 2.6]); }
      a.tube([[1, 3, 0.6], [7, 6, 0.6]], IT, rp); a.tube([[1, 9, 0.6], [7, 6, 0.6]], IT, rp); a.tube([[79, 6, 0.6], [85, 2, 0.6]], IT, rp);
      a.tube(pts, IT, a.mat('hamm', '#e8504a', 3)); a.rbox(83, 0, 86, 4, 1, IT, a.mat('chrome', '#c2c8d0'));
    }, (d) => { for (let x = 9; x < 78; x += 5) { const t = (x - 6) / 74, y = Math.round(6 + Math.sin(Math.PI * t) * 24); d.pxk(x, y, '#ffd23a', 1 << IT); d.pxk(x, y + 1, '#ffd23a', 1 << IT); }
      for (let x = 12; x < 76; x += 4) { const t = (x - 6) / 74, y = Math.round(6 + Math.sin(Math.PI * t) * 24) + 3; if (d.on(x, y)) d.px(x, y + 1, '#ffd23a'); } }),
    // tiny telescope on a sturdy 2px tripod (stands on the sill, looks up at the sky)
    telescope: () => SP(26, 34, (a) => {
      const bk = a.mat('bTelL', '#3a3a44');
      a.tube([[13, 20, 0.95], [5, 34, 0.9]], IT, bk); a.tube([[13, 20, 0.95], [21, 34, 0.9]], IT, bk); a.tube([[13, 20, 0.9], [13, 34, 0.85]], IT, bk);
      a.tube([[2, 6, 3.4], [22, 17, 2.4]], IT, a.mat('bTel', '#2e5fae', 2)); a.tube([[1, 5.5, 3.8], [4, 7.2, 3.8]], IT, a.mat('chrome', '#c2c8d0')); a.tube([[22, 17, 1.4], [25, 19, 1.2]], IT, bk);
    }, (d) => {
      d.px(12, 10, '#8cc2ff'); d.px(14, 11, '#8cc2ff');
      d.hline(11, 14, 19, '#d0a448'); d.px(2, 6, '#a8e4ff'); d.px(3, 6, '#ffffff');
    }),
    // planter on the sill with red, yellow and pink flowers
    flowers: () => SP(30, 22, (a) => {
      const st = a.mat('bStem', '#4f9e45');
      for (let k = 0; k < 7; k++) { const x = 3 + k * 4; a.tube([[x, 14, 0.5], [x + (k % 2 ? 1 : -1), 4 + (k % 3) * 2, 0.5]], IT, st); }
      const C = ['#e8403a', '#ffd23a', '#f47aa8', '#ffffff', '#e8403a', '#b48cff', '#ffd23a'];
      for (let k = 0; k < 7; k++) { const x = 3 + k * 4 + (k % 2 ? 1 : -1), y = 4 + (k % 3) * 2; a.ell(x, y, 2.2, 2, IT, a.mat('bFl' + k, C[k])); }
      a.rbox(0, 12, 30, 22, 1, IT, a.mat('bFlBox', '#c8704a', 2), { bulge: 0.2 });
    }, (d) => { for (let k = 0; k < 7; k++) { const x = 3 + k * 4 + (k % 2 ? 1 : -1), y = 4 + (k % 3) * 2; d.px(x, y, '#ffe9a0'); } d.hline(1, 28, 14, '#a85a3a'); }),
    // bird house feeder on a string with shingled roof & perch dowel (hangs outside the window)
    feeder: () => SP(18, 26, (a) => {
      const wd = a.mat('bFeed', '#b07a46', 2);
      a.tube([[9, 0, 0.5], [9, 6, 0.5]], IT, a.mat('bRope', '#d8c49c'));
      a.poly([[0, 13], [9, 5], [18, 13]], IT, a.mat('bFeedR', '#8a4a2a', 2)); a.box(2, 12, 16, 24, IT, wd); a.box(0, 23, 18, 26, IT, wd);
    }, (d) => {
      d.hline(3, 14, 10, '#a6623c'); d.hline(5, 12, 8, '#a6623c');
      d.px(8, 16, '#3a2414'); d.px(9, 16, '#3a2414'); d.px(8, 17, '#3a2414'); d.px(9, 17, '#3a2414');
      d.hline(7, 10, 20, '#d8b478');
      for (const x of [3, 6, 12, 15]) { d.px(x, 23, '#f6d87a'); d.px(x + 1, 23, '#d4a644'); }
    }),
    // the planter box front (drawn over Монти and the gnome: they are IN the soil)
    boxFront: () => SP(BOX[2], RH - BOX[1] - 10, (a) => {
      const wd = a.mat('bBoxW', '#9a6a3e', 2), wd2 = a.mat('bBoxW2', '#86592f', 2);
      for (let k = 0; k < 4; k++) a.box(0, 10 + k * 7, BOX[2], 17 + k * 7, IT, k % 2 ? wd2 : wd);
      a.box(0, 8, BOX[2], 11, IT, a.mat('bBoxTop', '#c28c54', 2)); a.box(BOX[2] - 6, 8, BOX[2], 38, IT, a.mat('bBoxC', '#6a4020', 2));
    }, (d) => {
      d.hline(0, BOX[2] - 1, 8, '#deb076'); d.hline(0, BOX[2] - 7, 11, '#4c2c14');
      for (let k = 1; k < 4; k++) { d.hline(0, BOX[2] - 7, 10 + k * 7, '#4c2c14'); d.hline(0, BOX[2] - 7, 11 + k * 7, '#b4804c'); }
      // iron corner nail heads along the right timber post
      for (let k = 0; k < 4; k++) { d.px(BOX[2] - 4, 13 + k * 7, '#342824'); d.px(BOX[2] - 3, 13 + k * 7, '#8e847c'); }
      for (let k = 0; k < 18; k++) { const x = Math.floor(hash(k, 1, 31) * (BOX[2] - 8)), y = 12 + Math.floor(hash(k, 2, 31) * 24); if (d.on(x, y)) d.shade(x, y, -1); }
    }),
    // Vintage outdoor wall lantern sconce (from IMG_8223..8225): black iron & brushed antique gold patina, pagoda eaves, tapered glass cage, teardrop bulb
    lantern: (on) => SP(20, 34, () => {}, (d) => {
      const iron = '#1c1916', dark = '#312b23', br = '#7a6434', gold = '#c6a64e', hi = '#e2c978';
      const gOut = on ? '#9c7d38' : '#2e3136', gA = on ? '#ffe9a6' : '#5f6772', gB = on ? '#ffd574' : '#747e8a', gC = on ? '#fff9e4' : '#88929e';
      const bEdge = on ? '#ffe498' : '#6c727a', bMid = on ? '#fff9e0' : '#9298a0', bCore = on ? '#ffffff' : '#a6acb4';
      // scalloped wall backplate + mounting screws (y=0..6, centered x=9..10)
      d.hline(8, 11, 0, iron); d.hline(7, 12, 1, iron); d.px(8, 1, br); d.px(9, 1, gold); d.px(10, 1, br); d.px(11, 1, dark);
      d.hline(7, 12, 2, iron); d.px(8, 2, dark); d.px(9, 2, gold); d.px(10, 2, gold); d.px(11, 2, dark);
      d.hline(8, 11, 3, iron); d.px(9, 3, br); d.px(10, 3, br);
      // curved bracket stem & hanging collar (y=4..7)
      d.px(9, 4, iron); d.px(10, 4, iron); d.px(9, 5, gold); d.px(10, 5, br);
      // top finial knob (y=6..8)
      d.px(9, 6, iron); d.px(10, 6, iron);
      d.px(8, 7, iron); d.px(9, 7, hi); d.px(10, 7, gold); d.px(11, 7, iron);
      // domed antique cap (y=8..10)
      d.hline(7, 12, 8, iron); d.px(8, 8, br); d.px(9, 8, gold); d.px(10, 8, hi); d.px(11, 8, dark);
      d.hline(5, 14, 9, iron); d.px(6, 9, br); d.px(7, 9, gold); d.px(8, 9, br); d.px(9, 9, dark); d.px(10, 9, gold); d.px(11, 9, hi); d.px(12, 9, br); d.px(13, 9, dark);
      // wide flared stepped pagoda eaves/roof (y=10..13)
      d.hline(3, 16, 10, iron); for (let x = 4; x <= 15; x++) d.px(x, 10, x % 3 === 0 ? gold : x < 10 ? dark : br);
      d.hline(1, 18, 11, iron); for (let x = 2; x <= 17; x++) d.px(x, 11, (x === 2 || x === 17 || x === 9 || x === 10) ? hi : x % 2 ? br : gold);
      d.hline(2, 17, 12, iron); for (let x = 3; x <= 16; x++) d.px(x, 12, x === 3 || x === 16 ? gold : on ? '#b88d3a' : dark);
      // upper cage rim (y=13)
      d.hline(3, 16, 13, iron); for (let x = 4; x <= 15; x++) d.px(x, 13, x % 2 ? gold : br);
      // 4-sided tapered clear-glass cage (y=14..26)
      for (let y = 14; y <= 26; y++) {
        const inset = Math.floor((y - 14) / 4.2); // 0..3
        const xl = 4 + inset, xr = 15 - inset;
        const ribL = xl + (y < 22 ? 2 : 1), ribR = xr - (y < 22 ? 2 : 1);
        d.px(xl, y, iron); d.px(xr, y, iron);
        for (let x = xl + 1; x < xr; x++) {
          if (x === ribL || x === ribR) {
            d.px(x, y, y % 3 === 0 ? gold : on ? '#b48a3a' : br);
          } else {
            const dist = Math.hypot(x - 9.5, (y - 19.5) * 1.15);
            if (dist < 1.9) d.px(x, y, bCore);
            else if (dist < 2.8 && y >= 16 && y <= 23) d.px(x, y, bMid);
            else if (dist < 3.6 && y >= 15 && y <= 24) d.px(x, y, bEdge);
            else if (x < ribL || x > ribR) d.px(x, y, y < 18 ? gC : gA);
            else d.px(x, y, (x === xl + 1 || x === xr - 1) ? gOut : (y % 2 ? gB : gA));
          }
        }
        // tiny socket above bulb (y=14..15)
        if (y === 14) { d.px(9, y, dark); d.px(10, y, dark); }
        if (y === 15) { d.px(9, y, br); d.px(10, y, gold); }
      }
      // subtle cool glass reflection tick when OFF
      if (!on) { d.px(6, 16, '#8a94a0'); d.px(6, 17, '#8a94a0'); d.px(7, 18, '#78828e'); }
      // tapered bottom cage collar (y=27..29)
      d.hline(6, 13, 27, iron); for (let x = 7; x <= 12; x++) d.px(x, 27, x % 2 ? gold : br);
      d.hline(7, 12, 28, iron); d.px(8, 28, br); d.px(9, 28, gold); d.px(10, 28, gold); d.px(11, 28, dark);
      // rounded bottom finial tip (y=29..32)
      d.hline(8, 11, 29, iron); d.px(9, 29, br); d.px(10, 29, gold);
      d.px(9, 30, iron); d.px(10, 30, iron);
      d.px(9, 31, gold); d.px(10, 31, dark);
      d.px(9, 32, iron);
    }),
  };
  const spr = (k, ...a) => fur('balc_' + k + a.join('_'), () => S[k](...a));
  // ---------- outside: sky + city ----------
  const CITY = { day: ['#b6c9dc', '#8fa3b8', '#dce8f4', '#6d8198'], morning: ['#cbb8d0', '#9f8eb0', '#f4dce0', '#7c6c8e'], evening: ['#8e6e90', '#5a4468', '#ffd27a', '#3f2e4e'], night: ['#1e2850', '#121832', '#ffd27a', '#0a0e20'] };
  const lerpH = (a, b, t) => {
    const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const A = p(a), B = p(b);
    return '#' + [0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(A[i] + (B[i] - A[i]) * t))).toString(16).padStart(2, '0')).join('');
  };
  let cityCv = null, cityKey = '';
  function getCityLayer(ss, ssn) {
    const dk = Math.max(0, Math.min(1, ss.dark || 0));
    const q = Math.round(dk * 16), isMorn = ss.sunVis > 0.15 && (ss.h || 12) < 9.5 ? 1 : 0;
    const key = q + '|' + isMorn + '|' + ssn;
    if (cityCv && cityKey === key) return cityCv;
    const c = PX.canvas(RW, GL[1] + GL[3]), P = Painter(c.getContext('2d'));
    const t = q / 16, mid = isMorn ? CITY.morning : CITY.evening;
    const pal = [0, 1, 2, 3].map((i) => t < 0.45 ? lerpH(CITY.day[i], mid[i], t / 0.45) : lerpH(mid[i], CITY.night[i], (t - 0.45) / 0.55));
    const [far, near, win, nearD] = pal, lit = Math.max(0, (t - 0.32) / 0.68) * 0.45, y1 = GL[1] + GL[3];
    const farHi = PX.shade(far, 1.08), nearHi = PX.shade(near, 1.14), snowC = t > 0.55 ? '#8ca0c0' : '#eef5fc';
    for (let x = 0, k = 0; x < RW; k++) {
      const w = 10 + Math.floor(hash(k, 1, 5) * 14), top = 80 + Math.floor(hash(k, 2, 5) * 18);
      P.r(x, top, w, y1 - top, far); P.r(x, top, w, 1, ssn === 'winter' ? snowC : farHi); P.r(x, top, 1, y1 - top, farHi);
      if (k % 3 === 1 && w >= 12) { P.r(x + 3, top - 3, w - 6, 3, far); if (ssn === 'winter') P.r(x + 3, top - 3, w - 6, 1, snowC); }
      x += w;
    }
    P.r(118, 55, 2, 31, far); P.r(117, 69, 4, 2, far); P.p(118, 54, t > 0.5 ? '#ff5c6c' : farHi);
    for (let x = -4, k = 0; x < RW; k++) {
      const w = 14 + Math.floor(hash(k, 3, 6) * 18), top = 95 + Math.floor(hash(k, 4, 6) * 17);
      P.r(x, top, w, y1 - top, near); P.r(x, top, w, 1, ssn === 'winter' ? snowC : nearHi); P.r(x, top + 1, 2, y1 - top - 1, PX.shade(near, 1.07));
      P.r(x + w - 2, top + 1, 2, y1 - top - 1, nearD);
      if (k % 2 === 0 && w >= 16) { P.r(x + 2, top - 2, 5, 2, near); P.r(x + 2, top - 2, 5, 1, ssn === 'winter' ? snowC : nearHi); }
      else if (k % 3 === 1 && w >= 18) { P.vl(x + (w >> 1), top - 4, 4, nearD); P.p(x + (w >> 1), top - 4, lit > 0.1 ? '#ff7060' : nearHi); }
      const winStepX = k % 3 === 0 ? 5 : 4, winW = k % 3 === 0 ? 3 : 2;
      for (let wy = top + 4; wy < y1 - 3; wy += 4) for (let wx = x + 3; wx < x + w - 4; wx += winStepX) {
        const h = hash(wx, wy, 9);
        if (lit > 0.08) {
          const on = h < lit;
          P.r(wx, wy, winW, 2, on ? (h < lit * 0.35 ? '#fff0a8' : win) : PX.shade(near, 1.18));
        } else {
          if (h > 0.80) continue;
          P.r(wx, wy, winW, 2, h < 0.28 ? win : PX.shade(near, 1.12));
          P.p(wx + 1, wy + 1, nearD);
        }
      }
      x += w + 1;
    }
    P.ctx.globalAlpha = 0.12 + 0.04 * (1 - t); P.r(0, y1 - 12, RW, 12, t > 0.55 ? '#2c3a6e' : ssn === 'autumn' ? '#f8ece0' : '#f4f8fc'); P.ctx.globalAlpha = 1;
    cityCv = c; cityKey = key; return c;
  }
  // ---------- the room (glass left transparent) ----------
  function boards(P, x, y, w, h, base, seed) { // horizontal tongue-and-groove lining
    P.r(x, y, w, h, base); const hi = PX.shade(base, 1.14), gr = PX.shade(base, 0.68), dk = PX.shade(base, 0.86);
    for (let yy = y; yy < y + h; yy += 7) { P.r(x, yy, w, 1, gr); P.r(x, yy + 1, w, 1, hi); }
    for (let k = 0; k < Math.round(w * h / 30); k++) { const gx = x + Math.floor(hash(k, 1, seed) * w), gy = y + Math.floor(hash(k, 2, seed) * h); if ((gy - y) % 7 > 1) P.r(gx, gy, 2 + (k % 4), 1, dk); }
  }
  function windowFrame(ctx, P) {
    const W = '#f4f4f0', Wd = '#d6d6d0', Wl = '#ffffff';
    P.r(0, 28, RW, 4, W); P.r(0, 31, RW, 1, Wd); P.r(0, 128, RW, 4, W); P.r(0, 128, RW, 1, Wd);
    for (const x of [0, 58, 118, 176]) { P.r(x, 28, 4, 104, W); P.r(x + 3, 32, 1, 96, Wd); P.r(x, 32, 1, 96, Wl); }
    for (const [x0, x1] of SASH) if (x0 !== SASH[1][0]) sashBar(P, x0, x1); // the middle sash opens (Round 5 D): its bar + handle are live (dyn)
    // sill
    P.r(0, SILL, RW, 5, '#f8f8f4'); P.r(0, SILL, RW, 1, '#ffffff'); P.r(0, SILL + 5, RW, 1, '#c8c6be');
    ctx.globalAlpha = 0.25; P.r(0, SILL + 6, RW, 4, '#2a1408'); ctx.globalAlpha = 1;
  }
  function sashBar(P, x0, x1, wh) {
    P.r(x0, 32, x1 - x0, 3, '#eceae4'); P.r(x0, 35, x1 - x0, 1, '#c8c6be');
    if ((wh || 0) > 0.45) { P.r(x1 - 7, 78, 5, 2, '#e0e0da'); P.p(x1 - 3, 78, '#ffffff'); }
    else { P.r(x1 - 4, 76, 2, 6, '#e0e0da'); P.p(x1 - 4, 76, '#ffffff'); }
  }
  function tulle(ctx, P, lDark = 0) { // sheer white curtain on the right sash
    const [x0, x1] = SASH[2], kA = 1 - 0.56 * lDark, col = lDark > 0.35 ? '#98a4c0' : '#ffffff';
    for (let x = x0 - 2; x < x1 + 2; x++) { const f = Math.sin((x - x0) / 3.2) * 0.5 + 0.5; ctx.globalAlpha = (0.28 + f * 0.22) * kA; P.r(x, 33, 1, 98, col); }
    ctx.globalAlpha = 0.5 * kA; for (let x = x0; x < x1; x += 4) P.p(x + 1, 129, col); ctx.globalAlpha = 1;
    P.r(x0 - 4, 28, x1 - x0 + 8, 2, '#c8c6be');
  }
  function floor(ctx, P, H = RH, noVig) { // warm travertine ceramic courses with clean staggered masonry joints (zero jagged diagonal lines) + baseboard AO
    P.r(0, FLOOR, RW, H - FLOOR, '#d8cbb2');
    let y = FLOOR, dy = 6, band = 0;
    const TONES = ['#ded4bc', '#d7cab0', '#e3d8c2'];
    while (y < H) {
      const nxt = Math.min(H, y + dy);
      P.r(0, y, RW, nxt - y, TONES[band % 3]);
      P.r(0, y, RW, 1, '#baab90'); P.r(0, y + 1, RW, 1, '#e7decb');
      // clean staggered vertical joints with 1px grout + 1px highlight
      const step = 30 + band * 4, off = (band % 2) ? (step >> 1) : 6;
      for (let jx = off; jx < RW; jx += step) {
        P.r(jx, y + 1, 1, Math.max(1, nxt - y - 1), '#baab90');
        if (jx + 1 < RW) P.r(jx + 1, y + 1, 1, Math.max(1, nxt - y - 1), '#e7decb');
      }
      y = nxt; dy = Math.round(dy * 1.45); band++;
    }
    for (let k = 0; k < 28; k++) { const sx = Math.floor(hash(k, 1, 44) * (RW - 3)), sy = FLOOR + 4 + Math.floor(hash(k, 2, 44) * (H - FLOOR - 6)); P.r(sx, sy, 2, 1, k % 2 ? '#c9ba9e' : '#e6dcc8'); }
    ctx.globalAlpha = 0.30; P.r(0, FLOOR, RW, 1, '#2a1408'); ctx.globalAlpha = 0.20; P.r(0, FLOOR + 1, RW, 1, '#2a1408');
    for (let j = 2; j < 12; j++) { ctx.globalAlpha = 0.2 * (1 - j / 12); P.r(0, FLOOR + j, RW, 1, '#2a1408'); } ctx.globalAlpha = 1;
    if (!noVig) { for (let j = 0; j < 30; j++) { ctx.globalAlpha = 0.12 * (j / 30); P.r(0, H - 30 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1; }
  }
  function soil(P) { // top of the planter box: dark soil + Монти's burrow
    const [x, y, w] = BOX; P.r(x, y, w, 10, '#4a3020'); P.r(x, y, w, 1, '#6a4a32');
    for (let k = 0; k < 40; k++) P.p(x + Math.floor(hash(k, 1, 12) * w), y + 1 + Math.floor(hash(k, 2, 12) * 9), k % 3 ? '#5a3c28' : '#3a2416');
    P.ell(MONTY[0], y + 7, 16, 4, '#2a1a10'); P.ell(MONTY[0] - 11, y + 3, 4, 2, '#5e4030'); P.ell(MONTY[0] + 12, y + 4, 4, 2, '#5e4030');
  }
  function drawRoom(ctx, P, H, ph, curH = RH) {
    const it = H.items, lvl = pcLvl(it);
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    boards(P, 0, 0, RW, CEIL, '#5a3422', 3); if (ty <= 0) for (let j = 0; j < 8; j++) { ctx.globalAlpha = 0.3 * (1 - j / 8); P.r(0, j, RW, 1, '#1a0c06'); } ctx.globalAlpha = 1;
    P.r(0, CEIL, RW, 1, '#3a2014'); boards(P, 0, CEIL + 1, RW, 5, '#7b4a2e', 4); P.r(0, 27, RW, 1, '#4e2a18');
    windowFrame(ctx, P);
    if (it.flowers) { P.shadow(FLO[0] + 15, SILL + 2, 15.5, 1.5, 0.26); R.sprAt(ctx, spr('flowers'), FLO[0], SILL - 20); }
    if (it.radio) { P.shadow(RADIO[0] + 13, SILL + 1, 13.5, 1.4, 0.26); R.sprAt(ctx, spr('radio'), RADIO[0], RADIO[1]); }
    if (it.telescope) { for (const fx of [109, 117, 125]) P.shadow(fx, SILL + 1, 2.5, 1, 0.28); R.sprAt(ctx, spr('telescope'), TEL[0], TEL[1]); }
    // tulle, whitebox & lava drawn in dyn() so Z-order stays strictly tulle -> sill props -> lava blobs
    boards(P, 0, SILL + 6, RW, FLOOR - SILL - 6, '#7b4a2e', 7);
    ctx.globalAlpha = 0.3; P.r(0, SILL + 6, RW, 4, '#2a1408'); ctx.globalAlpha = 1;
    P.r(0, FLOOR - 5, RW, 5, '#4e2a18'); P.r(0, FLOOR - 5, RW, 1, '#6e4428');
    floor(ctx, P, curH);
    // palm & flamingo are live in dyn() for breeze sway, watering bounce, soil darkening & neck sway
    // desk, computer, chair
    P.shadow(DESK[0] + 35, FLOOR + 12, 34, 4, 0.22);
    P.shadow(DESK[0] + 4, FLOOR + 10, 5, 2, 0.30); P.shadow(DESK[0] + 66, FLOOR + 10, 5, 2, 0.30);
    R.sprAt(ctx, spr('desk'), DESK[0], DESK[1]);
    if (lvl) R.sprAt(ctx, spr(lvl), PCS[lvl].at[0], PCS[lvl].at[1]);
    else { P.r(DESK[0] + 22, DESK[1] + 6, 22, 2, '#5a3a24'); ctx.globalAlpha = 0.35; P.r(DESK[0] + 14, DESK[1] + 4, 38, 1, '#f4e6c8'); ctx.globalAlpha = 1; } // a dust-free rectangle where a computer will stand
    P.shadow(150, 264, 22, 3, 0.24);
    for (const [wx, wy] of [[131, 261], [169, 261], [140, 264], [160, 264]]) P.shadow(wx, wy, 3.5, 1.4, 0.32);
    R.sprAt(ctx, spr('chair'), CHAIR[0], CHAIR[1]);
  }
  let layer = null, layerKey = '', cvRef = null;
  function balSeason() {
    if (typeof SEASONS !== 'undefined' && SEASONS.cur) {
      const sc = SEASONS.cur();
      if (sc === 'newyear') return 'winter';
      if (sc === 'halloween') return 'autumn';
      if (sc === 'spring') return 'spring';
      if (sc === 'summer') return 'summer';
    }
    return R.calSeason ? R.calSeason() : 'summer';
  }
  function roomLayer(H, ph) {
    const curCv = typeof cv !== 'undefined' ? cv : (cvRef || (cvRef = (typeof document !== 'undefined' ? document.getElementById('cv') : null)));
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    const H_total = ((curCv && curCv.height) || RH) - ty;
    const stg = typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4;
    const ssn = balSeason();
    const key = (R.itemsKey ? R.itemsKey(H.items) : JSON.stringify(H.items)) + '|' + ph + '|t' + stg + '|' + ssn + '|' + H_total; if (layer && key === layerKey) return layer;
    const c = PX.canvas(RW, H_total), x = c.getContext('2d'); drawRoom(x, Painter(x), H, ph, H_total); layer = c; layerKey = key; return c;
  }
  // ---------- builders ----------
  function bg(ctx, P, H, ph) { // what is behind the glass (city, feeder & room are drawn by dyn on top of drifting clouds)
    R.drawSky(ctx, P, GL[0], GL[1], GL[2], GL[3], ph, true);
  }
  const popDy = (st, key) => {
    const v = (st && (st[key] || st.balLanternPop)) || 0;
    return v > 0 ? Math.round(Math.sin((v / 0.35) * Math.PI)) : 0;
  };
  let feedCv = null, feedCtx = null, feedP = null, lastStar = null;
  function outdoor(ctx, P, H, t, st) {
    const it = H.items, ph = R.phase();
    const ss = R.skyState ? R.skyState() : { dark: ph === 'night' ? 1 : ph === 'evening' ? 0.5 : 0, sunVis: 0, ambA: 0 };
    const ssn = balSeason();
    R.drawSky(ctx, P, GL[0], GL[1], GL[2], GL[3], ph, true);
    if (ph !== 'night') { lastStar = null; ctx.save(); ctx.beginPath(); ctx.rect(GL[0], GL[1], GL[2], 50); ctx.clip(); ctx.globalAlpha = 0.92;
      for (let k = 0; k < 3; k++) { const x = ((t * (2 + k) + k * 70) % (RW + 60)) - 30; R.cloud(P, x, 44 + k * 10, 0.5 + k * 0.12, ss); }
      if (ssn === 'spring' || ssn === 'summer') {
        for (let b = 0; b < 2; b++) {
          const bx = GL[0] + ((t * (8 + b * 2.5) + b * 54) % (GL[2] + 28)) - 14, by = GL[1] + 15 + b * 9 + Math.round(Math.sin(t * 2.4 + b * 1.9) * 3);
          const wf = Math.floor(t * (10 + b * 2) + b) & 3, wy = [-1, 0, 1, 0][wf];
          P.p(bx, by, '#4a4e5c'); P.p(bx - 1, by + wy, '#4a4e5c'); P.p(bx + 1, by + wy, '#4a4e5c');
        }
      }
      ctx.restore(); }
    else {
      ctx.save(); ctx.beginPath(); ctx.rect(GL[0], GL[1], GL[2], 50); ctx.clip();
      for (let k = 0; k < 7; k++) {
        const sx = GL[0] + 10 + Math.floor(hash(k, 7, 19) * (GL[2] - 20)), sy = GL[1] + 6 + Math.floor(hash(k, 8, 19) * 34);
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * (2.0 + k * 0.25) + k * 1.7); P.p(sx, sy, k % 2 ? '#ffffff' : '#c8d6ff');
      }
      const stPh = t % 9;
      if (stPh >= 0 && stPh < 0.90) {
        const u = stPh / 0.90, sx = GL[0] + 20 + u * 48, sy = GL[1] + 8 + u * 16;
        lastStar = { x: Math.round(sx), y: Math.round(sy) };
        ctx.globalAlpha = 1 - u; P.p(lastStar.x, lastStar.y, '#ffffff'); P.p(lastStar.x - 1, lastStar.y - 1, '#c8e4ff');
      } else {
        lastStar = null;
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(getCityLayer(ss, ssn), 0, 0);
    if (ss.dark > 0.25) {
      const bc = ['#52161e', '#a82836', '#ff3848', '#b8323e'][Math.floor(t * 2.5) & 3];
      P.p(118, 54, bc);
      if (bc === '#ff3848') { ctx.globalAlpha = 0.45; P.p(117, 54, '#ff6878'); P.p(119, 54, '#ff6878'); P.p(118, 53, '#ff6878'); ctx.globalAlpha = 1; }
    }
    if (typeof SEASONS !== 'undefined') SEASONS.sky(ctx, P, 'balcony', GL);
    if (it.feeder) {
      if (!feedCv) { feedCv = PX.canvas(28, 32); feedCtx = feedCv.getContext('2d'); feedP = Painter(feedCtx); }
      feedCtx.globalCompositeOperation = 'source-over';
      feedCtx.clearRect(0, 0, 28, 32);
      feedCtx.save();
      feedCtx.translate(-FEED[0], -FEED[1]);
      R.sprAt(feedCtx, spr('feeder'), FEED[0], FEED[1]);
      const cyc = 2.0, idx = Math.floor(t / cyc) % 3, nx = (idx + 1) % 3, pf = (t % cyc) / cyc;
      let moveK = 0, crouch = 0, hopLift = 0, peck = 0;
      if (pf < 0.08) { crouch = 1; }
      else if (pf < 0.30) { moveK = (pf - 0.08) / 0.22; hopLift = Math.round(Math.sin(moveK * Math.PI) * 3); }
      else { moveK = 1; }
      if (pf >= 0.56 && pf < 0.84) {
        const sub = pf < 0.70 ? (pf - 0.56) / 0.14 : (pf - 0.70) / 0.14;
        peck = Math.sin(sub * Math.PI);
      }
      const eMove = moveK > 0 && moveK < 1 ? (1 - Math.cos(moveK * Math.PI)) * 0.5 : moveK;
      const bx = Math.round(FEED[0] + 2 + (idx + (nx - idx) * eMove) * 5);
      const by = Math.round(FEED[1] + 21 + crouch - hopLift + (peck > 0.35 ? 1 : 0));
      const tb = (pf >= 0.30 && pf < 0.56) ? [0, -1, -2, -1][Math.floor(t * 9) & 3] : (pf >= 0.84 ? [0, -1, 0, 1][Math.floor(t * 8) & 3] : 0);
      feedP.ell(bx + 2, by, 2.6, 2, '#8a6a48'); feedP.p(bx, by - 2 + (peck > 0.45 ? 1 : 0), '#6a4a30');
      if (hopLift >= 2) feedP.p(bx + 2, by - 2, '#6a4a30');
      feedP.p(bx - 1, by - 2 + (peck > 0.35 ? 1 : 0), '#e8a030'); feedP.p(bx + 1, by - 2 + (peck > 0.55 ? 1 : 0), '#1a1010');
      feedP.p(bx + 4, by - 1 + tb, '#5a3a24');
      if (peck > 0.6) { feedP.p(bx - 2, by - 1, '#f4d890'); feedP.p(bx - 1, by - 3, '#d8a860'); }
      feedCtx.restore();
      if (ss.dark > 0.05) {
        feedCtx.globalCompositeOperation = 'source-atop';
        feedCtx.fillStyle = `rgba(18,22,54,${(ss.dark * 0.76).toFixed(3)})`;
        feedCtx.fillRect(0, 0, 28, 32);
        feedCtx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(feedCv, FEED[0], FEED[1]);
    }
  }
  function dyn(ctx, P, H, t, st) {
    const it = H.items, ph = R.phase(), lvl = pcLvl(it);
    const ss = R.skyState ? R.skyState() : { dark: ph === 'night' ? 1 : ph === 'evening' ? 0.5 : 0, sunVis: 0, ambA: 0 };
    if (!(st && st.skipOutdoor)) outdoor(ctx, P, H, t, st);
    const g = st.g || {}, wb = (g.win && g.win.balcony) || 0, wh = (g.winH && g.winH.balcony) || 0;
    if (wb > 0) sashOpen(ctx, P, wb, wh);
    ctx.drawImage(roomLayer(H, ph), 0, 0);
    // Keep sill snow & sunlit sill rim highlight strictly BEHIND the palm tree & sill props
    const ssnD = balSeason();
    const onSillProp = (sx) =>
      (it.radio && sx >= RADIO[0] && sx < RADIO[0] + 26) ||
      (it.flowers && sx >= FLO[0] && sx < FLO[0] + 30) ||
      (it.telescope && sx >= TEL[0] && sx < TEL[0] + 26) ||
      (it.whitebox && sx >= WHITEBOX[0] && sx < WHITEBOX[0] + 18) ||
      (it.lava && sx >= LAVA[0] && sx < LAVA[0] + 14);
    const drawSillSpans = (y, h, col) => {
      let sx0 = -1;
      for (let sx = 4; sx < RW - 4; sx++) {
        if (onSillProp(sx)) {
          if (sx0 >= 0) { P.r(sx0, y, sx - sx0, h, col); sx0 = -1; }
        } else if (sx0 < 0) sx0 = sx;
      }
      if (sx0 >= 0) P.r(sx0, y, RW - 4 - sx0, h, col);
    };
    if (ssnD === 'winter') {
      drawSillSpans(SILL - 1, 2, (st.lDark || 0) > 0.45 ? '#8ca0c0' : '#eef6ff');
    }
    const rimA = Math.min(0.18, (ss.sunVis || 0) * (ss.ambA || 0) * 0.65);
    if (rimA > 0.015) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = rimA;
      drawSillSpans(SILL, 1, ss.dark > 0.16 ? '#ffb46e' : '#ffe4bc');
      ctx.restore();
    }
    const stg = typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4;
    const swP = [-1, 0, 1, 0][Math.floor(t * 1.1) & 3];
    const bY = st.palmBounce > 0 ? -Math.round(Math.sin(st.palmBounce * Math.PI * 3) * st.palmBounce * 2) : 0;
    R.sprAt(ctx, fur('tree_' + stg + '_s' + swP, () => R.FUR.tree(stg, swP)), TREE[0], TREE[1] + bY);
    soil(P);
    if (st.palmWet > 0) {
      ctx.globalAlpha = 0.42 * st.palmWet; P.r(BOX[0] + 6, BOX[1] + 2, BOX[2] - 12, 8, '#1a0c04'); ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 0.28; P.r(0, BOX[1] + 38, 78, 2, '#1a0c06'); P.r(78, BOX[1] + 12, 2, 28, '#1a0c06'); ctx.globalAlpha = 1;
    if (it.flamingo) {
      const fBlink = ((t * 0.22) % 1) > 0.94, fPh = fBlink ? 3 : [0, 1, 0, 2][Math.floor(t * 1.0) & 3];
      P.shadow(167, 300, 9, 2, 0.22); P.shadow(167, 300, 4, 1.2, 0.34);
      R.sprAt(ctx, fur('flamingo_' + fPh, () => R.FUR.flamingo(fPh)), 156, 250);
    }
    if (wb <= 0) { sashBar(P, SASH[1][0], SASH[1][1], wh); tulle(ctx, P, st.lDark || 0); } else tulleStir(ctx, P, wb, g.gust || 0, t, st.lDark || 0);
    if (it.whitebox) { P.shadow(WHITEBOX[0] + 9, SILL + 1, 8, 1.3, 0.26); R.sprAt(ctx, spr('whitebox'), WHITEBOX[0], WHITEBOX[1]); }
    if (it.lava) { P.shadow(LAVA[0] + 7, SILL + 1, 7.5, 1.3, 0.26); R.sprAt(ctx, spr('lava'), LAVA[0], LAVA[1]); }
    if (it.gnome) {
      const gn = g.gnome || 0, gImg = fur('gnome', R.FUR.gnome), gx = -1, gy = BOX[1] - 22;
      if (gn > 0.01) {
        const u = Math.min(1, gn), c = 1.7, eb = 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
        const hopY = Math.round(eb * 6), peekX = Math.round(Math.sin(u * Math.PI) * 2);
        R.sprAt(ctx, gImg, gx + peekX, gy - hopY);
      } else { R.sprAt(ctx, gImg, gx, gy); }
    }
    if (it.hammock) {
      const hAmp = g.ham || 0, swAmt = Math.sin(t * 7.2) * hAmp * 6 + Math.sin(t * 1.1) * 0.9, sag = Math.abs(Math.sin(t * 7.2)) * hAmp * 2.5;
      P.shadow(HAM[0] + 43 + Math.round(swAmt * 0.6), FLOOR + 6, 36, 3.5, 0.14);
      P.shadow(HAM[0] + 2, HAM[1] + 4, 2.5, 3, 0.22); P.shadow(HAM[0] + 84, HAM[1] + 4, 2.5, 3, 0.22);
      const hm = spr('hammock'), hw = hm.width, hh = hm.height;
      if (Math.abs(swAmt) < 0.5 && sag < 0.5) {
        ctx.drawImage(hm, HAM[0], HAM[1]);
      } else {
        for (let sy = 0; sy < hh; sy += 2) {
          const sh = Math.min(2, hh - sy), frac = sy / hh;
          const dx = Math.round(swAmt * frac), dy = Math.round(sag * Math.sin(frac * Math.PI));
          ctx.drawImage(hm, 0, sy, hw, sh, HAM[0] + dx, HAM[1] + sy + dy, hw, sh);
        }
      }
    }
    // Round 11 #3: the drawer block (and its «stash» drawer) is gone
    // bananas on the palm (scaled to treeStage and treeMax)
    const ts = st.treeSlots;
    const curSlots = treeSlotsPos(stg);
    const maxN = typeof GAME !== 'undefined' && GAME.treeMax ? GAME.treeMax() : 5;
    for (let k = 0; k < maxN; k++) { if (!ts || !ts[k]) continue; const [x, y] = curSlots[k], sw = Math.sin(t * 2 + k) * 0.6; R.sprAt(ctx, fur('banana1', R.FUR.banana1), x - 11 + sw, y + 8); if ((st.lDark || 0) < 0.35 && ph !== 'night') R.sparkle(P, x - 7 + sw, y + 11, t, k * 0.6, '#fff6a8', 2.6); }
    // Seasonal snow caps / autumn tint on planter & gnome (sill frost draws behind palm tree above)
    if (ssnD === 'winter') {
      const snC = (st.lDark || 0) > 0.45 ? '#8ca0c0' : '#eef6ff';
      P.r(BOX[0] + 4, BOX[1] - 1, BOX[2] - 8, 2, snC);
      if (it.gnome) P.r(5, BOX[1] - 22, 6, 2, snC);
    } else if (ssnD === 'autumn') {
      ctx.globalAlpha = 0.14; P.r(BOX[0] + 4, BOX[1] - 2, BOX[2] - 8, 3, '#c86a22'); ctx.globalAlpha = 1;
    }
    if (lvl) {
      const pcDk = Math.max(st.lDark || 0, ss.dark * 0.65);
      pcScreen(ctx, P, lvl, t, pcDk);
      const [px, py, pw, ph0] = PCS[lvl].scr;
      const litSheen = ss.dark > 0.25 && (st.lDark || 0) <= 0.02 ? 0.05 : 0.02;
      R.pool(ctx, px + pw / 2, py + ph0 / 2, pw * 0.65, ph0 * 0.65, lvl === 'old' ? '#68e890' : '#6cc8ff', litSheen);
    }
    if (it.lava) lava(ctx, P, t, !!st.balLamp, ph, (st.lDark || 0) > 0.02);
    if (it.telescope) {
      if (st.telPeek > 0) P.p(TEL[0] + 6, TEL[1] + 6, '#e8f6ff');
      else if ((st.lDark || 0) < 0.35) R.sparkle(P, TEL[0] + 6, TEL[1] + 6, t, 1.1, '#e8f6ff', 2.8);
      if (st.telPeek > 0) {
        const a = Math.min(1, st.telPeek * 1.6);
        ctx.globalAlpha = a;
        const bx = TEL[0] + 13, by = TEL[1] - 12 - Math.round(Math.sin(t * 3.5) * 1.5);
        P.r(bx - 7, by - 6, 14, 10, '#1e2444'); P.r(bx - 6, by - 5, 12, 8, '#2c3664');
        if (ph === 'night' || ph === 'evening') { P.circ(bx - 2, by - 1, 2.2, '#fff4b8'); P.p(bx + 3, by - 3, '#ffffff'); P.p(bx + 1, by + 1, '#c8e4ff'); }
        else { P.circ(bx - 2, by - 1, 2.0, '#ffd84a'); P.r(bx + 1, by, 4, 2, '#f4f8ff'); }
        ctx.globalAlpha = 1;
      }
    }
    if (it.radio && st.radio) {
      const [x, y] = RADIO, sw = Math.sin(t * 5.2), spPulse = 0.5 + 0.5 * Math.sin(t * 14);
      R.pool(ctx, x + 20, y + 7, 8, 6, '#ffd23a', 0.16);
      P.r(x + 17, y + 6, 6, 2, '#ffd23a');
      P.p(x + 19 + Math.round((sw + 1) * 1.5), y + 10, '#ff5a3a');
      ctx.globalAlpha = 0.4 + 0.5 * spPulse; P.r(x + 1, y + 6, 14, 1, '#ffffff'); ctx.globalAlpha = 1;
    } // continuous dial sweep + pulsing grille + dial glow
    if (it.whitebox && g.whitebox > 0) {
      R.pool(ctx, WHITEBOX[0] + 9, WHITEBOX[1] + 8, 13, 11, '#fff4c8', 0.28 * g.whitebox);
      const figX = WHITEBOX[0] + 9 + Math.round(Math.sin(t * 5.2) * 3.5);
      P.r(figX, WHITEBOX[1] + 2, 2, 3, '#ffd27a'); P.p(figX, WHITEBOX[1] + 1, '#ffffff');
      const ny = WHITEBOX[1] - 1 - Math.round((t * 8) % 6);
      ctx.globalAlpha = Math.max(0, 1 - ((t * 8) % 6) / 6); P.p(WHITEBOX[0] + 12, ny, '#ffe98a'); ctx.globalAlpha = 1;
    } else if (it.whitebox && (st.lDark || 0) < 0.35) {
      R.sparkle(P, WHITEBOX[0] + 7, WHITEBOX[1] + 5, t, 0.3, '#ffffff', 3.0);
    }
    // Vintage balcony lanterns: independent top & bottom split lighting (post-ambient night glow runs in night())
    const topOn = st.balTop !== undefined ? !!st.balTop : st.balLantern !== false;
    const botOn = st.balBot !== undefined ? !!st.balBot : topOn;
    const topDy = popDy(st, 'balTopPop'), botDy = popDy(st, 'balBotPop');
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, RW, 32); ctx.clip();
    R.wallAt(ctx, spr('lantern', topOn ? 1 : 0), LANTERN_TOP[0], LANTERN_TOP[1] + topDy, 2);
    ctx.restore();
    R.sprAt(ctx, spr('lantern', topOn ? 1 : 0), LANTERN_TOP[0], LANTERN_TOP[1] + topDy);
    R.wallAt(ctx, spr('lantern', botOn ? 1 : 0), LANTERN_BOT[0], LANTERN_BOT[1] + botDy, 2);
    const flk = 0.96 + 0.04 * Math.sin(t * 3.8);
    if (ss.dark <= 0.15) {
      if (botOn) R.diffuse(ctx, LANTERN_BOT[0] + 10, LANTERN_BOT[1] + 20 + botDy, 14, 10, '#ffe49c', 0.03 * flk);
    }
  }
  // Zero-alloc vertical window-feathered blitter: 0.0 bleed on sky glass (y=34..125), smooth 10px fade over frame (24..33) & sill (126..134)
  function drawBalSpr(ctx, spr, x0, y0, a) {
    if (a <= 0.004) return;
    const sw = spr.width, sh = spr.height, y1 = y0 + sh;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;
    // Solid upper header slice (y < 24)
    if (y0 < 24) {
      const h = Math.min(24, y1) - y0;
      ctx.globalAlpha = a;
      ctx.drawImage(spr, 0, 0, sw, h, x0, y0, sw, h);
    }
    // Smooth top frame feather (y = 24..33: 1 -> 0)
    const tf0 = Math.max(y0, 24), tf1 = Math.min(y1, 34);
    for (let wy = tf0; wy < tf1; wy++) {
      const u = (34 - wy) / 11;
      ctx.globalAlpha = a * u * u;
      ctx.drawImage(spr, 0, wy - y0, sw, 1, x0, wy, sw, 1);
    }
    // Smooth sill/bezel feather (y = 126..134: 0 -> 1)
    const bf0 = Math.max(y0, 126), bf1 = Math.min(y1, 135);
    for (let wy = bf0; wy < bf1; wy++) {
      const u = (wy - 125) / 10;
      ctx.globalAlpha = a * u * u;
      ctx.drawImage(spr, 0, wy - y0, sw, 1, x0, wy, sw, 1);
    }
    // Solid lower wall/desk/floor slice (y >= 135)
    if (y1 > 135) {
      const sy = Math.max(0, 135 - y0), h = y1 - (y0 + sy);
      ctx.globalAlpha = a;
      ctx.drawImage(spr, 0, sy, sw, h, x0, y0 + sy, sw, h);
    }
    ctx.restore();
  }
  function balPool(ctx, x, y, rx, ry, col, a) {
    if (a <= 0.004 || rx <= 0 || ry <= 0) return;
    const spr = R.radPix(rx, ry, col, 'p');
    drawBalSpr(ctx, spr, Math.round(x - (spr.width >> 1)), Math.round(y - (spr.height >> 1)), Math.max(0, Math.min(1, a)));
  }
  function balDiffuse(ctx, x, y, rx, ry, col, a, opts) {
    if (a <= 0.004 || rx <= 0 || ry <= 0) return;
    const o = opts || {}, spr = R.radPix(rx, ry, col, 'd');
    const ac = Math.max(0, Math.min(1, a));
    drawBalSpr(ctx, spr, Math.round(x - (spr.width >> 1)), Math.round(y - (spr.height >> 1)), ac);
    if (o.core) balPool(ctx, Math.round(x), Math.round(y), Math.max(3, rx * 0.34), Math.max(3, ry * 0.34), o.coreCol || col, ac * o.core);
    if (o.bounce) {
      const b = o.bounce;
      balPool(ctx, b[0], b[1], b[2], b[3], b[5] || col, b[4] !== undefined ? b[4] : ac * 0.45);
    }
  }
  function night(ctx, P, H, t, st, curH = RH) {
    const it = H.items || {}, lvl = pcLvl(it), g = (st && st.g) || {}, wb = (g.win && g.win.balcony) || 0, ph = R.phase();
    const topOn = st && st.balTop !== undefined ? !!st.balTop : !!(st && st.balLantern);
    const botOn = st && st.balBot !== undefined ? !!st.balBot : !!(st && st.balLantern);
    const topDy = popDy(st, 'balTopPop'), botDy = popDy(st, 'balBotPop');
    const flk = 0.96 + 0.04 * Math.sin(t * 3.8);
    const ss = R.skyState ? R.skyState() : { dark: ph === 'night' ? 1 : ph === 'evening' ? 0.5 : 0 };
    const roomDk = (st && typeof st.dark === 'number') ? st.dark : ss.dark;
    const glowK = Math.min(1, Math.max(roomDk, ss.dark) * 1.55);
    if (topOn && botOn && ss.dark > 0.15) {
      R.sprAt(ctx, spr('lantern', 1), LANTERN_TOP[0], LANTERN_TOP[1] + topDy);
      R.sprAt(ctx, spr('lantern', 1), LANTERN_BOT[0], LANTERN_BOT[1] + botDy);
      const k = Math.min(1, ss.dark);
      balDiffuse(ctx, LANTERN_TOP[0] + 10, LANTERN_TOP[1] + 20 + topDy, 48, 28, '#ffe49c', (0.14 + 0.18 * k) * flk, { core: 0.45, coreCol: '#fff4c8' });
      balDiffuse(ctx, LANTERN_TOP[0] + 10, 152 + topDy, 76, 44, '#ffd68c', (0.08 + 0.10 * k) * flk);
      balDiffuse(ctx, LANTERN_BOT[0] + 10, LANTERN_BOT[1] + 20 + botDy, 64, 48, '#ffe49c', (0.16 + 0.22 * k) * flk, { core: 0.45, coreCol: '#fff4c8', bounce: [90, FLOOR + 22, 88, 32, (0.12 + 0.20 * k) * flk, '#ffd278'] });
    } else if (topOn && !botOn) {
      R.sprAt(ctx, spr('lantern', 1), LANTERN_TOP[0], LANTERN_TOP[1] + topDy);
      balDiffuse(ctx, LANTERN_TOP[0] + 10, LANTERN_TOP[1] + 20 + topDy, 56, 36, '#ffe49c', 0.42 * flk * glowK, { core: 0.50, coreCol: '#fff6d0' });
      balDiffuse(ctx, LANTERN_TOP[0] + 10, 186 + topDy, 88, 68, '#ffd68c', 0.36 * flk * glowK, { bounce: [90, FLOOR + 14, 78, 28, 0.24 * flk * glowK, '#ffdfa0'] });
    } else if (botOn && !topOn) {
      R.sprAt(ctx, spr('lantern', 1), LANTERN_BOT[0], LANTERN_BOT[1] + botDy);
      balDiffuse(ctx, LANTERN_BOT[0] + 10, LANTERN_BOT[1] + 20 + botDy, 62, 50, '#ffe49c', 0.42 * flk * glowK, { core: 0.50, coreCol: '#fff6d0' });
      balDiffuse(ctx, LANTERN_BOT[0] + 10, LANTERN_BOT[1] + 54 + botDy, 84, 60, '#ffd68c', 0.34 * flk * glowK, { bounce: [90, FLOOR + 22, 86, 32, 0.36 * flk * glowK, '#ffdfa0'] });
    }
    if (ph === 'night' && !st.dim && wb > 0.05) {
      R.pool(ctx, 90, 92, 46, 52, '#b4d2ff', 0.14 * wb);
      R.pool(ctx, 90, FLOOR + 14, 52, 16, '#9ec2f8', 0.10 * wb);
      ctx.globalAlpha = 0.24 * wb;
      for (let i = 0; i < 3; i++) {
        const mx = Math.round(70 + ((t * 1.6 + i * 13) % 40));
        const my = Math.round(62 + i * 16 + Math.sin(t * 1.2 + i) * 2);
        P.p(mx, my, '#dceaff');
      }
      ctx.globalAlpha = 1;
    }
    if (lvl) {
      pcScreen(ctx, P, lvl, t, Math.max(roomDk, ss.dark * 0.65));
      if (lvl === 'tower') {
        const tx0 = PCS.tower.at[0], ty0 = PCS.tower.at[1];
        for (let yy = 12; yy < 42; yy++) P.p(tx0 + 13, ty0 + yy, yy % 6 < 3 ? '#4aa0ff' : '#7ae0ff');
        const KC = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff'];
        for (let xx = 22; xx < 60; xx += 2) P.p(tx0 + xx, ty0 + 42, KC[(xx / 2) % 5]);
        if (roomDk > 0.02) balPool(ctx, tx0 + 13, ty0 + 27, 16, 20, '#4ea8ff', 0.18 * Math.min(1, roomDk * 1.35));
      }
      if (roomDk > 0.02) {
        const [px, py, pw, ph0] = PCS[lvl].scr;
        const cx = px + pw / 2, cy = py + ph0 / 2;
        const [cHi, cLo] = lvl === 'old' ? ['#68e898', '#42c474'] : lvl === 'laptop' ? ['#74c8ff', '#4da8f2'] : ['#7ad0ff', '#52b4ff'];
        const dk = Math.min(1, roomDk * 1.35);
        balPool(ctx, cx, cy + 2, pw * 1.15, ph0 * 1.10, cHi, 0.30 * dk);
        balPool(ctx, cx - 8, cy + 24, 56, 38, cLo, 0.22 * dk);
        balPool(ctx, 134, FLOOR + 18, 60, 22, cLo, 0.15 * dk);
      }
    }
    if (it.lava && st && st.balLamp && (st.dark || 0) > 0.02) {
      lava(ctx, P, t, true, ph, false);
      P.r(LAVA[0] + 4, LAVA[1] + 6, 6, 1, '#ff98d4');
      P.r(LAVA[0] + 3, LAVA[1] + 24, 8, 1, '#d068a8');
    }
    if (it.radio && (st.dark || 0) > 0.02) {
      P.p(RADIO[0] + 22, RADIO[1] + 15, '#48c070');
      if (st && st.radio) {
        const sw = Math.sin(t * 5.2);
        P.r(RADIO[0] + 17, RADIO[1] + 6, 6, 2, '#ffd23a');
        P.p(RADIO[0] + 19 + Math.round((sw + 1) * 1.5), RADIO[1] + 10, '#ff5a3a');
        R.pool(ctx, RADIO[0] + 20, RADIO[1] + 7, 10, 7, '#ffd23a', 0.22);
      }
    }
  }
  // the lava lamp: three wax blobs rise and sink in the capsule (only while it is on — off they rest at the bottom, the glass is dark)
  function lava(ctx, P, t, on, ph, skipPool) {
    const [x0, y0] = LAVA, half = (y) => 3 + (y - 6) * 0.17; // capsule half-width at row y (sprite coords)
    if (!on) { ctx.globalAlpha = 0.45; for (let y = 7; y < 24; y++) P.r(x0 + 7 - Math.floor(half(y)), y0 + y, Math.floor(half(y)) * 2, 1, '#2a1838'); ctx.globalAlpha = 1; P.ell(x0 + 7, y0 + 22, 3.5, 1.6, '#8a4a2a'); return; }
    if (!skipPool) R.pool(ctx, x0 + 7, y0 + 16, 42, 38, '#ff7ad0', ph === 'night' ? 0.26 : ph === 'evening' ? 0.2 : 0.11);
    ctx.save();
    ctx.beginPath();
    for (let y = 7; y < 24; y++) { const hw = Math.floor(half(y)); ctx.rect(x0 + 7 - hw, y0 + y, hw * 2, 1); }
    ctx.clip();
    for (let k = 0; k < 5; k++) { const vy = Math.cos(t * (0.52 + k * 0.14) + k * 1.8), y = 15 + Math.sin(t * (0.52 + k * 0.14) + k * 1.8) * 7.5, x = 7 + Math.sin(t * 0.75 + k * 1.5) * Math.max(0, half(y) - 3), r = 1.4 + (k === 1 ? 0.7 : 0) + Math.sin(t * 1.2 + k) * 0.3;
      const sx = r * (1 - Math.abs(vy) * 0.16), sy = r * (1.22 + Math.abs(vy) * 0.22);
      P.ell(x0 + x, y0 + y, sx, sy, k % 2 ? '#ff84b8' : '#ff9a3a'); P.p(Math.round(x0 + x - 0.5), Math.round(y0 + y - r * 0.6), '#ffd890'); }
    P.ell(x0 + 7, y0 + 22.5, 4, 1.4, '#ff8a3a');
    ctx.restore();
  }
  // ---------- Round 5 D: the middle sash opens outward (hinged on the left; ~150° → it ends up outside, behind the left sash) ----------
  function sashOpen(ctx, P, wb, wh) {
    const [x0, x1] = SASH[1], a = wb * 2.618, xf = x0 + (x1 - x0) * Math.cos(a), sh = 0.12 * Math.sin(a) * 96, L = Math.floor(Math.min(xf, x0)), Rx = Math.ceil(Math.max(xf, x0));
    for (let x = L; x <= Rx; x++) {
      const u = Math.max(0, Math.min(1, (x - x0) / ((xf - x0) || 1))), top = Math.round(32 + sh * u / 2), bot = Math.round(128 - sh * u / 2), edge = x <= L + 1 || x >= Rx - 1;
      if (edge) { P.r(x, top, 1, bot - top, '#e4e4de'); continue; }
      ctx.globalAlpha = 0.45; P.r(x, top + 3, 1, bot - top - 6, '#dff0ff'); ctx.globalAlpha = 0.7; P.p(x, Math.round(top + 14 + (x - L) * 0.9), '#ffffff'); P.p(x, Math.round(top + 18 + (x - L) * 0.9), '#ffffff'); ctx.globalAlpha = 1;
      P.r(x, top, 1, 3, '#e4e4de'); P.r(x, bot - 3, 1, 3, '#d8d8d2');
    }
    const hx = Math.round(xf + (xf > x0 ? -3 : 2)), u = 1;
    if (Rx - L > 4) {
      if ((wh || 0) > 0.45) P.r(hx - 2, Math.round(77 + sh * u / 4), 4, 2, '#d0d0ca');
      else P.r(hx, Math.round(76 + sh * u / 4), 2, 5, '#d0d0ca');
    }
  }
  let tulleRow = null, tulleW = 0;
  function tulleStir(ctx, P, wb, gust, t, lDark = 0) { // the right sash's tulle + rod sway in the draught
    const [x0, x1] = SASH[2], w = x1 - x0 + 4, A = wb * (1.5 + 2.5 * gust);
    if (!tulleRow || tulleW !== w) {
      tulleW = w; tulleRow = PX.canvas(w, 1);
      const tx = tulleRow.getContext('2d');
      for (let i = 0; i < w; i++) {
        const f = Math.sin((i - 2) / 3.2) * 0.5 + 0.5;
        tx.fillStyle = `rgba(255,255,255,${(0.26 + f * 0.22).toFixed(3)})`;
        tx.fillRect(i, 0, 1, 1);
      }
    }
    ctx.globalAlpha = 1 - 0.56 * lDark;
    for (let y = 33; y < 130; y++) {
      const sw = Math.round(A * Math.sin(y / 10 + t * 2.4));
      ctx.drawImage(tulleRow, x0 - 2 + sw, y);
    }
    ctx.globalAlpha = 1;
    P.r(x0 - 4, 28, x1 - x0 + 8, 2, '#c8c6be');
  }
  const pcBgC = {};
  function pcBg(lvl, w, h, cols) {
    const k = lvl + '_' + w + 'x' + h;
    if (!pcBgC[k]) { const c = PX.canvas(w, h); R.vgrad(Painter(c.getContext('2d')), 0, 0, w, h, cols); pcBgC[k] = c; }
    return pcBgC[k];
  }
  function pcScreen(ctx, P, lvl, t, darkAmt = 0) { // the screen is always on: DOS text (old), a desktop (laptop), a running game (tower)
    const [x, y, w, h] = PCS[lvl].scr;
    const isNight = darkAmt > 0.45;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (lvl === 'old') { P.r(x, y, w, h, '#0e1a12'); const n = Math.floor(t * 2); for (let j = 0; j < 4; j++) { const len = 4 + Math.floor(hash(j + n, 1, 3) * (w - 8)); P.r(x + 2, y + 2 + j * 4, len, 1, '#3fdc7a'); } if (Math.sin(t * 6) > 0) P.r(x + 2, y + 18, 3, 1, '#9affb0'); }
    else if (lvl === 'laptop') {
      if (isNight) {
        P.r(x, y, w, h, '#1a2234');
        for (let j = 0; j < 3; j++) P.r(x + 2, y + 2 + j * 5, 3, 3, ['#ffd23a', '#59c1ff', '#3fdc7a'][j]);
        P.r(x + 9, y + 3, 14, 9, '#222b40'); P.r(x + 9, y + 3, 14, 2, '#3a4a6c');
        P.r(x + 11, y + 7, 6 + Math.floor(t * 3) % 6, 1, '#7ae0ff');
        P.r(x, y + h - 2, w, 2, '#101522');
      } else {
        ctx.drawImage(pcBg(lvl, w, h, ['#2e5fae', '#59a1e8']), x, y); for (let j = 0; j < 3; j++) P.r(x + 2, y + 2 + j * 5, 3, 3, ['#ffd23a', '#f4f4f0', '#3fdc7a'][j]); P.r(x + 9, y + 3, 14, 9, '#f4f4f0'); P.r(x + 9, y + 3, 14, 2, '#3a3a44'); P.r(x + 11, y + 7, 6 + Math.floor(t * 3) % 6, 1, '#59a1e8'); P.r(x, y + h - 2, w, 2, '#1e2a44');
      }
    } else {
      ctx.drawImage(pcBg(isNight ? 'towerN' : lvl, w, h, isNight ? ['#1a2234', '#2c3a5c'] : ['#5aa8e8', '#b8e2fa']), x, y);
      for (let ix = 0; ix < w; ix++) { const hh = 3 + Math.round(Math.sin((ix + t * 8) * 0.2) * 2); P.r(x + ix, y + h - 5 - hh, 1, hh, isNight ? '#2e643a' : '#7ac66a'); }
      P.r(x, y + h - 5, w, 5, isNight ? '#244e2e' : '#46963a'); P.r(x, y + h - 5, w, 1, isNight ? '#4ea65e' : '#8ce068');
      const sc = (t * 14) % 60;
      for (const px of [10, 34, 52]) { const bx = Math.round(x + ((px - sc + 60) % 60) * w / 60); P.r(bx, y + h - 9, 4, 4, '#b87a3e'); P.r(bx, y + h - 9, 4, 1, '#e6b46a'); P.p(bx + 1, y + h - 7, '#6a4018'); }
      const jy = Math.abs(Math.sin(t * 3.2)) * 7;
      P.ell(x + 9, y + h - 8 - jy, 2.5, 2.5, '#8a8890'); P.r(x + 7, Math.round(y + h - 11 - jy), 4, 1, '#e8403a'); P.p(x + 10, y + h - 9 - jy, '#1a1414');
      for (let k = 0; k < 2; k++) { const cx = x + ((k * 23 - t * 4) % w + w) % w; P.r(cx, y + 3 + k * 4, 6, 2, isNight ? '#6a7c9e' : '#ffffff'); }
      P.r(x + w - 7, y + 2, 5, 2, '#ffd23a'); P.p(x + w - 6, y + 2, '#fff6a8');
    }
    ctx.globalAlpha = isNight ? 0.14 : 0.25; P.r(x + 1, y + 1, Math.floor(w * 0.4), 1, '#ffffff'); ctx.globalAlpha = 1;
    ctx.restore();
  }
  // sitting at the PC (walk-to trip): the chair back is in front of him — black frame opaque, the mesh see-through
  let chairBack = null;
  function chairFront() {
    if (chairBack) return chairBack; const c = spr('chair'), o = PX.canvas(c.width, 55), x = o.getContext('2d');
    x.drawImage(c, 0, 0, c.width, 55, 0, 0, c.width, 55); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.5; x.fillRect(9, 18, 26, 32); x.fillRect(14, 1, 16, 7);
    return (chairBack = o);
  }
  function boxFront(ctx) { R.sprAt(ctx, spr('boxFront'), BOX[0], BOX[1]); }
  function front(ctx, P, H, t, st) {
    if (st && st.mkY !== undefined && st.mkY < BOX[1] + BOX[3]) boxFront(ctx);
    if (st.seat > 0) { ctx.globalAlpha = Math.min(1, st.seat); ctx.drawImage(chairFront(), CHAIR[0], CHAIR[1]); ctx.globalAlpha = 1; }
  }
  function spots(it) {
    it = it || {}; const lvl = pcLvl(it), c = lvl ? spr(lvl) : null, at = lvl ? PCS[lvl].at : null;
    const stg = typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4;
    const curSlots = treeSlotsPos(stg);
    return { pc: lvl ? [at[0], at[1], c.width, c.height] : null, screen: lvl ? PCS[lvl].scr.slice() : null, palm: [0, TREE_Y[stg], 44, Math.max(32, Math.min(76, 172 - TREE_Y[stg]))], box: [BOX[0], BOX[1], BOX[2], BOX[3]], slots: curSlots.map((s) => s.slice()),
      lantern: [74, 0, 32, 38], lanternBot: [80, 137, 20, 35],
      gnome: it && it.gnome ? [-1, BOX[1] - 22, 20, 30] : null, flamingo: it && it.flamingo ? [156, 250, 22, 50] : null, hammock: it && it.hammock ? [HAM[0], HAM[1], 86, 36] : null, telescope: it && it.telescope ? [TEL[0], TEL[1], 26, 34] : null, feeder: it && it.feeder ? [FEED[0] - 2, FEED[1] - 2, 22, 30] : null, flowers: it && it.flowers ? [FLO[0], SILL - 20, 30, 22] : null,
      desk: [DESK[0], DESK[1], 70, 66], window: [SASH[1][0], 32, SASH[1][1] - SASH[1][0], 96], lava: it.lava ? [LAVA[0], LAVA[1], 14, 36] : null, radio: it.radio ? [RADIO[0], RADIO[1], 26, 18] : null, whitebox: it.whitebox ? [WHITEBOX[0], WHITEBOX[1], 18, 20] : null, soil: [64, BOX[1] + 2, 10, 12], chair: [CHAIR[0], CHAIR[1], 44, 92], seat: [CHAIR[0] + 22, CHAIR[1] + 57], monty: [MONTY[0], MONTY[1], MONTY[1]], visit: [134, 284], visitFly: [130, 280, 84], party: { pusya: [134, 284], mosq: [112, 282, 94], zhuk: [44, 290] } };
  }
  R.register('balcony', { bg, outdoor, floor, dyn, front, night, spots, thumbs: { pc: (v) => spr(PCS[v] ? v : 'old'), hammock: () => spr('hammock'), feeder: () => spr('feeder'), flowers: () => spr('flowers'), telescope: () => spr('telescope'), lava: () => { const s = spr('lava'), c = PX.canvas(s.width, s.height), cx = c.getContext('2d'); cx.drawImage(s, 0, 0); cx.save(); cx.translate(-LAVA[0], -LAVA[1]); lava(cx, Painter(cx), 0.7, true, 'night', true); cx.restore(); return c; }, radio: () => spr('radio'), whitebox: () => spr('whitebox'), lantern: () => spr('lantern', 1) } });
  return { spots, slots: treeSlotsPos, boxFront, treeStage: () => (typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4), starAt: () => lastStar };
})();
