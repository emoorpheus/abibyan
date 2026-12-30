'use strict';
MINI.register('sling', (M) => {
  const { RW, RH, rnd, clamp, once, SPX, IT, snd, laterSfx, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, pxText, api } = M;

  const RAIL_L = 13;
  const RAIL_R = 167;
  const AB_MIN_X = 36;
  const AB_MAX_X = 144;
  const CHARGE_TIME = 0.35;
  const RELOAD_TIME = 0.38;
  const MANUAL_RELOAD_TIME = 0.22;
  const HIVE_TIME = 3.4;
  const HIT_R = 14;
  const MAX_AMMO = 6;
  const PROJ_SPEED = 395;
  const PIERCE_SPEED = 475;
  const TNT_RADIUS = 38;
  const LIGHTNING_RADIUS = 48;
  const BUMPER_R = 10;
  const SPECIAL_DURATION = 6.0;
  const FREEZE_MULT = 0.42;
  const COMBO_WINDOW = 2.6;
  const STRIP_H = 46;

  const BIOMES = [
    { // 0: Mayan Canopy Fair
      name: 'CANOPY',
      sky: ['#185fb2', '#2d88d8', '#52b0ee', '#8cd6f6', '#c2eee0', '#e6f6d4', '#fff2c4'],
      far: '#346d68', farRim: '#6ebca0',
      mid: '#225244', midRim: '#489862',
      temple: '#526258', templeSh: '#2e3c3c', templeHi: '#9cb096', templeTrim: '#c8a654',
      colMain: '#687466', colSh: '#3a4240', colHi: '#b4baa2', colMoss: '#4a9642',
      woodTop: '#c48648', woodMid: '#885228', woodHi: '#ecb876', woodSh: '#442614',
      railFar: '#54646c', railFarHi: '#8ca0a4',
      lantern: '#ffd258', bunting: ['#e84a3c', '#ffd238', '#38c8a8', '#fff2d0'],
      rayCol: '#fff4cc', rayAlpha: 0.11,
      mist: '#d8fff4',
    },
    { // 1: Sunset Tiki Pier
      name: 'SUNSET',
      sky: ['#3e1f5e', '#7e2f68', '#c44d58', '#e67844', '#f8ae4e', '#fcd680', '#fff0b4'],
      far: '#5a2e52', farRim: '#cc7066',
      mid: '#3e2238', midRim: '#924850',
      temple: '#583846', templeSh: '#301d2b', templeHi: '#b87a6a', templeTrim: '#f0b848',
      colMain: '#6c444c', colSh: '#3c242e', colHi: '#c88e7c', colMoss: '#6e5234',
      woodTop: '#a86438', woodMid: '#723e20', woodHi: '#de965a', woodSh: '#381c10',
      railFar: '#5c4252', railFarHi: '#a47a84',
      lantern: '#ffaa44', bunting: ['#e84458', '#ffc848', '#48b8d0', '#ffe8be'],
      rayCol: '#ffd28a', rayAlpha: 0.10,
      mist: '#ffdca8',
    },
    { // 2: Waterfall Shrine Range
      name: 'SHRINE',
      sky: ['#144668', '#206a8c', '#3498b0', '#66c2cc', '#a0e2de', '#d2f6ea', '#effff4'],
      far: '#2d5e6c', farRim: '#76b6be',
      mid: '#1e4850', midRim: '#448a86',
      temple: '#4c666e', templeSh: '#283840', templeHi: '#9ac2c8', templeTrim: '#6ce4f0',
      colMain: '#5a6e76', colSh: '#324048', colHi: '#a4bec4', colMoss: '#3ea486',
      woodTop: '#9c7858', woodMid: '#6a4e36', woodHi: '#cab08e', woodSh: '#34261c',
      railFar: '#46626a', railFarHi: '#86acb4',
      lantern: '#88f4ff', bunting: ['#2c98c8', '#88f4ff', '#ffd238', '#e8fcff'],
      rayCol: '#b8f8ff', rayAlpha: 0.09,
      mist: '#e8ffff',
    },
    { // 3: Starlight Firefly Carnival
      name: 'STARLIGHT',
      sky: ['#101432', '#1a2250', '#2a3270', '#423c84', '#664a8c', '#905e8a', '#c48896'],
      far: '#202248', farRim: '#545890',
      mid: '#18223c', midRim: '#385070',
      temple: '#363656', templeSh: '#1c1c34', templeHi: '#7878a8', templeTrim: '#ffd868',
      colMain: '#424062', colSh: '#222238', colHi: '#8884b4', colMoss: '#387670',
      woodTop: '#785046', woodMid: '#4e3230', woodHi: '#ac7c6a', woodSh: '#24161a',
      railFar: '#383a5c', railFarHi: '#6c72a0',
      lantern: '#ffe074', bunting: ['#8e48c8', '#ff80c4', '#ffd868', '#78f0ff'],
      rayCol: '#ffe090', rayAlpha: 0.06,
      mist: '#c8d8ff',
    },
  ];

  // ---------- Cached Helper: White Hit Flash ----------
  function spFlash(src) {
    if (!src._flash) {
      const cv0 = PX.canvas(src.width, src.height);
      const c = cv0.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, src.width, src.height);
      src._flash = cv0;
    }
    return src._flash;
  }

  // ---------- Background & Architectural Art ----------
  function drawCurvedHills(P, x0, x1, baseY, maxH, seed, bodyCol, rimCol, midCol) {
    const span = Math.max(1, x1 - x0);
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / span;
      const env = Math.pow(Math.sin(u * Math.PI), 0.72);
      const r = 0.65 + 0.24 * Math.sin(u * Math.PI * 3.0 + seed) + 0.14 * Math.cos(u * Math.PI * 6.5 + seed * 1.9);
      const h = Math.round(maxH * env * Math.max(0, r));
      if (h > 0) {
        const ty = baseY - h;
        P.vl(x, ty, h, bodyCol);
        if (midCol && h > 10) P.vl(x, ty + 2, Math.min(h - 2, Math.floor(h * 0.48)), midCol);
        if (rimCol) P.p(x, ty, rimCol);
      }
    }
  }

  function drawMayanPyramid(P, cx, baseY, B) {
    // 5 stepped temple tiers with warm key edge (left) & cool fill (right)
    const tiers = [
      { hw: 44, h: 16 },
      { hw: 36, h: 15 },
      { hw: 28, h: 14 },
      { hw: 20, h: 13 },
      { hw: 12, h: 12 },
    ];
    let y = baseY;
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      y -= t.h;
      P.r(cx - t.hw, y, t.hw * 2, t.h, B.templeSh);
      P.r(cx - t.hw, y, t.hw + 4, t.h, B.temple);
      // Warm sunlit top lip & left rim
      P.hl(cx - t.hw, y, t.hw * 2, B.templeHi);
      P.vl(cx - t.hw, y, t.h, B.templeHi);
      // Carved recess band
      P.hl(cx - t.hw + 3, y + 4, t.hw * 2 - 6, B.templeSh);
      P.hl(cx - t.hw + 3, y + t.h - 2, t.hw * 2 - 6, B.templeSh);
    }
    // Summit sanctuary chamber with glowing doorway
    const topY = y;
    P.r(cx - 10, topY - 12, 20, 12, B.templeSh);
    P.r(cx - 9, topY - 11, 13, 11, B.temple);
    P.r(cx - 12, topY - 14, 24, 3, B.templeHi);
    P.hl(cx - 10, topY - 11, 20, B.templeTrim);
    P.r(cx - 3, topY - 7, 6, 7, '#1c1820');
    P.r(cx - 1, topY - 5, 2, 3, B.lantern);
    // Central grand staircase running down pyramid center
    for (let sy = topY; sy < baseY; sy += 3) {
      const frac = (sy - topY) / Math.max(1, baseY - topY);
      const sw = Math.round(6 + frac * 12);
      P.hl(cx - Math.floor(sw / 2), sy, sw, B.templeHi);
      P.hl(cx - Math.floor(sw / 2), sy + 1, sw, B.templeSh);
    }
    // Flanking stone balustrade strips
    for (let sy = topY; sy < baseY; sy += 2) {
      const frac = (sy - topY) / Math.max(1, baseY - topY);
      const sw = Math.round(6 + frac * 12);
      P.p(cx - Math.floor(sw / 2) - 1, sy, B.templeTrim);
      P.p(cx + Math.floor(sw / 2), sy, B.templeSh);
    }
  }

  function drawStoneColumn(P, px, ch, isRight, B) {
    const w = 9;
    const out = '#1c181e';
    P.r(px, 0, w, ch, out);
    // Key light inner facing toward gallery center, shaded outer
    const keyX = isRight ? px + 1 : px + 5;
    const shX = isRight ? px + 5 : px + 1;
    P.r(px + 1, 0, 7, ch, B.colMain);
    P.r(shX, 0, 3, ch, B.colSh);
    P.r(keyX, 0, 2, ch, B.colHi);
    // Carved geometric Mayan block grooves & glyph notches
    for (let gy = 14; gy < ch - 8; gy += 22) {
      P.hl(px + 1, gy, 7, out);
      P.hl(px + 1, gy + 1, 7, B.colHi);
      // Recessed square glyph
      P.r(px + 3, gy + 6, 3, 7, B.colSh);
      P.p(px + 4, gy + 8, B.templeTrim);
      P.p(px + 4, gy + 11, B.colHi);
      // Occasional moss tuft on stone seams
      if ((gy / 22) % 2 === 1) {
        P.hl(isRight ? px + 1 : px + 5, gy - 1, 3, B.colMoss);
        P.p(isRight ? px + 2 : px + 6, gy + 1, B.colMoss);
      }
    }
  }

  function drawPalmFrond(P, ox, oy, dir, len, dark, mid, hi) {
    for (let i = 0; i < len; i++) {
      const x = ox + dir * i;
      const drop = Math.round((i * i) / (len * 1.65));
      const y = oy + drop;
      P.p(x, y, hi);
      if (i % 2 === 0 && i > 2) {
        const leafLen = Math.max(2, Math.round((1 - i / (len + 4)) * 7));
        for (let k = 1; k <= leafLen; k++) {
          P.p(x, y + k, k < leafLen - 1 ? mid : dark);
        }
      }
    }
  }

  function bgGallery(ch, biome, balcY) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingBg_v4_' + ch + '_' + b, () => tile(RW, ch, (P, x) => {
      // 1. Rich layered atmospheric sky
      mgSkyBand(P, 0, balcY + 12, B.sky);

      // 2. Celestial body & stars
      if (b === 0) {
        x.globalAlpha = 0.28; P.circ(132, 82, 26, '#fff8d4'); x.globalAlpha = 1;
        P.circ(132, 82, 13, '#ffe474'); P.circ(129, 79, 5, '#fffce6');
      } else if (b === 1) {
        x.globalAlpha = 0.30; P.circ(90, balcY - 56, 30, '#ffd28a'); x.globalAlpha = 1;
        P.circ(90, balcY - 56, 17, '#ffb85c'); P.circ(87, balcY - 60, 8, '#fff2b0');
      } else if (b === 2) {
        x.globalAlpha = 0.24; P.circ(90, 80, 24, '#e6ffff'); x.globalAlpha = 1;
        P.circ(90, 80, 11, '#d8fcff'); P.circ(87, 77, 5, '#ffffff');
      } else {
        for (let i = 0; i < 48; i++) {
          const sx = Math.floor(PX.hash(i, 1, 91) * RW);
          const sy = 16 + Math.floor(PX.hash(i, 2, 91) * (balcY - 48));
          P.p(sx, sy, i % 5 === 0 ? '#fff8d8' : i % 3 === 0 ? '#ffe0b0' : '#b8c4ff');
        }
        P.circ(38, 92, 10, '#fff0b8');
        P.circ(42, 90, 9, B.sky[1]);
      }

      // 3. Soft distant cloud wisps
      if (b !== 3) {
        x.globalAlpha = b === 1 ? 0.26 : 0.35;
        P.ell(48, Math.round(balcY * 0.36), 24, 5, '#fff8e8');
        P.ell(136, Math.round(balcY * 0.44), 20, 4, '#fff8e8');
        x.globalAlpha = 1;
      }

      // 4. Distant hazy jungle ridges
      drawCurvedHills(P, -4, 110, balcY, 68, 0.9 + b, B.far, B.farRim, B.mid);
      drawCurvedHills(P, 72, 186, balcY, 78, 2.6 + b, B.far, B.farRim, B.mid);

      // 5. Stepped Mayan Temple Pyramid silhouette in open vista
      drawMayanPyramid(P, b === 1 ? 104 : 90, balcY - 4, B);

      // 6. Soft atmospheric mist veil above horizon for strong figure-ground depth
      const mistY = balcY - 28;
      x.globalAlpha = b === 3 ? 0.10 : 0.18;
      P.r(9, mistY, RW - 18, 28, B.mist);
      x.globalAlpha = b === 3 ? 0.16 : 0.24;
      P.r(9, balcY - 12, RW - 18, 12, B.mist);
      x.globalAlpha = 1;

      // 7. Layered foreground jungle palm fronds arching subtly from stone columns
      const fDark = b === 3 ? '#101d28' : '#183c24';
      const fMid = b === 3 ? '#1d3640' : '#286438';
      const fHi = b === 3 ? '#3b6c68' : '#52a84c';
      drawPalmFrond(P, 8, Math.round(balcY * 0.38), 1, 24, fDark, fMid, fHi);
      drawPalmFrond(P, RW - 9, Math.round(balcY * 0.42), -1, 24, fDark, fMid, fHi);
      drawPalmFrond(P, 8, balcY - 26, 1, 18, fDark, fMid, fHi);
      drawPalmFrond(P, RW - 9, balcY - 22, -1, 18, fDark, fMid, fHi);

      // 8. Low stone terrace wall right along balcony line (open vista above!)
      P.r(0, balcY - 6, RW, 6, B.templeSh);
      P.hl(0, balcY - 6, RW, B.templeHi);
      for (let bx = 12; bx < RW - 12; bx += 16) {
        P.vl(bx, balcY - 5, 5, '#1c181e');
      }

      // 9. Carved Mayan Stone Columns flanking gallery edges
      drawStoneColumn(P, 0, ch, false, B);
      drawStoneColumn(P, RW - 9, ch, true, B);

      // 10. Ground base beneath counter
      P.r(0, balcY, RW, ch - balcY, B.woodSh);
    }));
  }

  function railTile(biome, depthIdx) {
    // depthIdx: 0 = far (cool shaded), 1 = mid, 2 = near (warmest timber)
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingRail_v4_' + b + '_' + depthIdx, () => tile(RW, 14, (P) => {
      const out = '#1e1418';
      const body = depthIdx === 0 ? B.railFar : depthIdx === 1 ? B.woodMid : B.woodTop;
      const hi = depthIdx === 0 ? B.railFarHi : B.woodHi;
      const sh = depthIdx === 0 ? '#242c34' : B.woodSh;
      const railH = depthIdx === 0 ? 4 : 5;
      const topOff = depthIdx === 0 ? 8 : 7;

      // Recessed shadow groove behind rail
      P.r(RAIL_L - 2, topOff - 2, RAIL_R - RAIL_L + 4, railH + 3, out);
      P.r(RAIL_L, topOff - 1, RAIL_R - RAIL_L, 3, sh);
      // Front beveled timber/stone rail
      P.r(RAIL_L - 1, topOff + 1, RAIL_R - RAIL_L + 2, railH - 1, body);
      P.hl(RAIL_L - 1, topOff + 1, RAIL_R - RAIL_L + 2, hi);
      P.hl(RAIL_L - 1, topOff + railH - 1, RAIL_R - RAIL_L + 2, sh);

      // Plank seams & brass/gold rivets
      for (let rx = RAIL_L + 10; rx < RAIL_R - 6; rx += 22) {
        P.vl(rx, topOff + 1, railH - 1, sh);
        if (depthIdx >= 1) P.p(rx + 2, topOff + 2, depthIdx === 2 ? '#ffe066' : '#c89a44');
      }
      // Side mounting stone/brass brackets
      for (const bx of [RAIL_L - 4, RAIL_R - 2]) {
        P.r(bx, topOff - 2, 6, railH + 4, out);
        P.r(bx + 1, topOff - 1, 4, railH + 2, depthIdx === 0 ? '#5c6e78' : '#c89228');
        P.vl(bx + 1, topOff - 1, railH + 2, depthIdx === 0 ? '#9ab0b8' : '#ffe078');
      }
    }));
  }

  function balconyTile(biome, deckH) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingBalc_v4_' + b + '_' + deckH, () => tile(RW, deckH, (P) => {
      const out = '#1e1214';
      // Warm carved timber shooting counter parapet
      P.r(0, 0, RW, 11, out);
      P.r(0, 1, RW, 8, B.woodTop);
      P.hl(0, 1, RW, B.woodHi);
      P.hl(0, 2, RW, '#fff0c4');
      P.hl(0, 8, RW, B.woodSh);
      // Brass studs along counter rim
      for (let x = 12; x < RW - 6; x += 20) {
        P.r(x, 4, 2, 2, '#ffd858');
        P.p(x, 4, '#fffce0');
      }
      // Carved timber front panel with recessed diamond motifs
      P.r(0, 11, RW, 11, B.woodSh);
      for (let x = 8; x < RW - 8; x += 18) {
        P.r(x, 12, 12, 9, out);
        P.r(x + 1, 13, 10, 7, B.woodMid);
        P.hl(x + 1, 13, 10, B.woodTop);
        P.p(x + 5, 16, '#ffd258');
        P.p(x + 6, 16, '#ffd258');
      }
      // Gallery timber deck planks
      const floorY = 22;
      P.r(0, floorY, RW, deckH - floorY, out);
      for (let py = floorY + 1; py < deckH; py += 9) {
        P.r(0, py, RW, 8, (py - floorY) % 18 === 1 ? B.woodTop : B.woodMid);
        P.hl(0, py, RW, B.woodHi);
        P.hl(0, py + 7, RW, B.woodSh);
        for (let px = ((py - floorY) % 18 === 1 ? 14 : 4); px < RW; px += 28) {
          P.vl(px, py, 8, out);
          P.p(px + 2, py + 2, out);
        }
      }
      P.hl(0, deckH - 1, RW, out);
    }));
  }

  // ---------- Cached 3D SPX Sprites ----------
  function slingSpr() {
    return once('slingFork_v4', () => SPX(20, 24, (a) => {
      const wood = a.mat('sfW', '#8a5228', 1, { spec: 0.35, rim: 0.25 });
      const vine = a.mat('sfV', '#4ea836', 2, { spec: 0.28, rim: 0.28 });
      const brass = a.mat('sfB', '#e0a838', 0, { spec: 0.75, rim: 0.3 });
      a.tube([[10, 22, 2.2], [10, 14, 2.0]], IT, wood);
      a.tube([[10, 14, 1.9], [6, 9, 1.6], [4, 4, 1.5]], IT, wood);
      a.tube([[10, 14, 1.9], [14, 9, 1.6], [16, 4, 1.5]], IT, wood);
      a.rbox(7, 14, 13, 17, 1, IT, vine);
      a.ell(4, 4.5, 1.4, 1.4, IT, brass);
      a.ell(16, 4.5, 1.4, 1.4, IT, brass);
    }, (d) => {
      d.px(9, 19, '#c88c52'); d.px(11, 19, '#4c2c14');
      d.px(4, 3, '#fff6b8'); d.px(16, 3, '#fff6b8');
      d.px(6, 14, '#8cf058');
    }));
  }

  function cocoSpr() {
    return once('slingCoco_v4', () => SPX(12, 12, (a) => {
      const shell = a.mat('coS', '#6e4226', 2, { spec: 0.32, rim: 0.28, bounce: 0.14 });
      a.ell(6, 6, 4.4, 4.2, IT, shell);
    }, (d) => {
      d.px(4, 3, '#b88258'); d.px(5, 3, '#c89468');
      d.px(3, 4, '#a47048');
      d.px(5, 6, '#28160c'); d.px(7, 6, '#28160c'); d.px(6, 8, '#28160c');
      d.px(4, 8, '#4a2a16');
    }));
  }

  function fireCocoSpr() {
    return once('slingFireCoco_v4', () => SPX(16, 16, (a) => {
      const outer = a.mat('fcO', '#ff5818', 0, { spec: 0.55, rim: 0.4 });
      const core = a.mat('fcC', '#ffe040', 0, { spec: 0.9, rim: 0.3 });
      a.ell(8, 8, 6.2, 6.0, IT, outer);
      a.ell(8, 8, 4.4, 4.2, IT, core);
    }, (d) => {
      d.px(6, 6, '#ffffff'); d.px(7, 5, '#fffce0');
      d.px(8, 8, '#fff8c8'); d.px(9, 7, '#ffaa20');
      d.px(4, 7, '#ff9828'); d.px(12, 8, '#ff9828');
    }));
  }

  function boltCocoSpr() {
    return once('slingBoltCoco_v4', () => SPX(16, 16, (a) => {
      const outer = a.mat('bcO', '#28a8ff', 0, { spec: 0.7, rim: 0.4 });
      const core = a.mat('bcC', '#d8fcff', 0, { spec: 0.95, rim: 0.3 });
      a.ell(8, 8, 5.8, 5.8, IT, outer);
      a.ell(8, 8, 3.8, 3.8, IT, core);
    }, (d) => {
      d.px(7, 6, '#ffffff'); d.px(8, 7, '#ffffff');
      d.px(6, 9, '#78e8ff'); d.px(10, 8, '#78e8ff');
    }));
  }

  function basketSpr() {
    return once('slingBasket_v4', () => SPX(28, 20, (a) => {
      const reed = a.mat('bkR', '#b88644', 1, { spec: 0.25, rim: 0.22 });
      const rim = a.mat('bkRim', '#d8a65c', 1, { spec: 0.32, rim: 0.28 });
      const cBr = a.mat('bkC', '#6a4024', 2, { spec: 0.35, rim: 0.25 });
      const cGr = a.mat('bkG', '#4e9c38', 2, { spec: 0.35, rim: 0.28 });
      a.ell(9, 7, 4.2, 4.0, IT, cBr);
      a.ell(19, 7, 4.2, 4.0, IT, cGr);
      a.ell(14, 5, 4.2, 4.0, IT, cBr);
      a.poly([[2, 9], [26, 9], [23, 18], [5, 18]], IT, reed);
      a.rbox(1, 8, 27, 11, 1, IT, rim);
    }, (d) => {
      for (let y = 12; y <= 16; y += 2) d.hline(5, 23, y, '#785024');
      for (let x = 7; x <= 21; x += 4) {
        d.px(x, 12, '#e2b672'); d.px(x + 1, 14, '#e2b672'); d.px(x, 16, '#e2b672');
      }
      d.px(8, 5, '#b88458'); d.px(13, 3, '#b88458'); d.px(18, 5, '#96e868');
    }));
  }

  function bullseyeSpr() {
    return once('slingBull_v4', () => SPX(24, 24, (a) => {
      const peg = a.mat('blP', '#704222', 1, { spec: 0.2 });
      const red = a.mat('blR', '#e83838', 1, { spec: 0.38, rim: 0.32 });
      const cream = a.mat('blC', '#fff6dc', 1, { spec: 0.32 });
      a.rbox(10, 16, 14, 23, 1, IT, peg);
      a.ell(12, 11, 8.6, 8.6, IT, red);
      a.ell(12, 11, 5.8, 5.8, IT, cream);
      a.ell(12, 11, 3.0, 3.0, IT, red);
    }, (d) => {
      d.px(12, 11, '#ffd838'); d.px(11, 11, '#ffe878');
      d.px(7, 5, '#ff8a8a'); d.px(8, 5, '#ffffff');
    }));
  }

  function pinataSpr() {
    return once('slingPin_v4', () => SPX(24, 24, (a) => {
      const pk = a.mat('pnP', '#f04a7e', 2, { spec: 0.42, rim: 0.3 });
      const yl = a.mat('pnY', '#ffd238', 2, { spec: 0.48, rim: 0.32 });
      const tl = a.mat('pnT', '#38d49c', 2, { spec: 0.4, rim: 0.3 });
      a.poly([[12, 1], [15, 7], [9, 7]], IT, yl);
      a.poly([[2, 10], [8, 8], [8, 14]], IT, tl);
      a.poly([[22, 10], [16, 8], [16, 14]], IT, pk);
      a.poly([[6, 19], [10, 15], [11, 22]], IT, tl);
      a.poly([[18, 19], [14, 15], [13, 22]], IT, yl);
      a.ell(12, 12, 7.2, 6.8, IT, pk);
    }, (d) => {
      d.hline(6, 18, 9, '#ffd844');
      d.hline(5, 19, 11, '#3ee0a4');
      d.hline(6, 18, 13, '#58b8ff');
      d.hline(7, 17, 15, '#ff8844');
      d.px(12, 2, '#fff8dc'); d.px(9, 9, '#fffce8');
    }));
  }

  function tntSpr() {
    return once('slingTnt_v4', () => SPX(22, 24, (a) => {
      const red = a.mat('tnR', '#e02c28', 1, { spec: 0.45, rim: 0.35 });
      const hoop = a.mat('tnH', '#3e4858', 0, { spec: 0.72, rim: 0.3 });
      const band = a.mat('tnB', '#ffe066', 0, { spec: 0.4, rim: 0.25 });
      a.rbox(4, 5, 18, 22, 2, IT, red);
      a.rbox(3, 6, 19, 9, 1, IT, hoop);
      a.rbox(3, 18, 19, 21, 1, IT, hoop);
      a.rbox(4, 11, 18, 16, 0, IT, band);
    }, (d) => {
      // Crisp tiny pixel "TNT" letters on yellow band
      d.hline(6, 8, 12, '#241416'); d.px(7, 13, '#241416'); d.px(7, 14, '#241416');
      d.px(10, 12, '#241416'); d.px(10, 13, '#241416'); d.px(10, 14, '#241416');
      d.px(11, 13, '#241416');
      d.px(12, 12, '#241416'); d.px(12, 13, '#241416'); d.px(12, 14, '#241416');
      d.hline(14, 16, 12, '#241416'); d.px(15, 13, '#241416'); d.px(15, 14, '#241416');
      d.px(6, 7, '#d8e4f0'); d.px(15, 7, '#d8e4f0');
    }));
  }

  function tikiSpr(cracked) {
    return once('slingTiki_v4_' + (cracked ? 'c' : 'f'), () => SPX(24, 26, (a) => {
      const wd = a.mat('tkW', cracked ? '#8a5c44' : '#7a5846', 1, { spec: 0.35, rim: 0.3 });
      const hi = a.mat('tkH', '#c89a64', 0, { spec: 0.45, rim: 0.3 });
      const cr = a.mat('tkC', '#e83838', 0, { spec: 0.4 });
      a.poly([[6, 6], [9, 1], [12, 6]], IT, cr);
      a.poly([[12, 6], [15, 1], [18, 6]], IT, hi);
      a.rbox(4, 6, 20, 22, 3, IT, wd);
      a.rbox(5, 11, 19, 14, 1, IT, hi);
    }, (d) => {
      d.hline(7, 10, 12, cracked ? '#ff6420' : '#ffe048');
      d.hline(14, 17, 12, cracked ? '#ff6420' : '#ffe048');
      d.px(8, 12, '#241418'); d.px(15, 12, '#241418');
      d.hline(7, 17, 18, '#241418');
      d.px(8, 18, '#fff4dc'); d.px(11, 18, '#fff4dc'); d.px(13, 18, '#fff4dc'); d.px(16, 18, '#fff4dc');
      if (cracked) {
        d.px(12, 7, '#241418'); d.px(11, 9, '#241418'); d.px(13, 10, '#241418');
        d.px(12, 13, '#ffe088'); d.px(11, 15, '#241418'); d.px(13, 16, '#241418');
        d.px(12, 17, '#ffe088');
      }
    }));
  }

  function toucanSpr(fr) {
    return once('slingToucan_v4_' + fr, () => SPX(24, 18, (a) => {
      const wy = fr ? -3 : 2;
      const body = a.mat('tcB', '#ffd238', 0, { spec: 0.5, rim: 0.35 });
      const wing = a.mat('tcW', '#2c263e', 2, { spec: 0.45, rim: 0.3 });
      const beak = a.mat('tcK', '#ff7c24', 0, { spec: 0.6, rim: 0.35 });
      a.poly([[2, 9], [7, 8], [7, 12], [2, 13]], IT, wing);
      a.ell(10, 10, 5.2, 4.2, IT, body);
      a.ell(13, 7, 3.6, 3.2, IT, body);
      a.poly([[15, 5], [22, 6.5], [22.5, 8.8], [15.5, 9]], IT, beak);
      a.poly([[6, 9], [12, 7], [10, 10 + wy], [4, 11 + wy]], IT, wing);
    }, (d) => {
      d.px(14, 6, '#241418'); d.px(14, 5, '#ffffff');
      d.hline(16, 20, 6, '#fff088');
      d.px(21, 7, '#ff3838');
    }));
  }

  function bombSpr() {
    return once('slingBomb_v4', () => SPX(24, 26, (a) => {
      const iron = a.mat('bmI', '#2e303c', 0, { spec: 0.65, rim: 0.32 });
      const cap = a.mat('bmC', '#586274', 0, { spec: 0.72, rim: 0.3 });
      a.rbox(9, 4, 15, 8, 1, IT, cap);
      a.ell(12, 15, 8.0, 7.8, IT, iron);
    }, (d) => {
      // Flashing danger skull emblem
      d.hline(10, 14, 12, '#ff5844');
      d.hline(9, 15, 13, '#fff0e0');
      d.hline(9, 15, 14, '#fff0e0');
      d.hline(10, 14, 15, '#fff0e0');
      d.hline(10, 14, 17, '#ff5844');
      d.px(10, 14, '#1c0c10'); d.px(14, 14, '#1c0c10');
      d.px(12, 15, '#1c0c10');
      d.px(7, 10, '#c0d0e0'); d.px(8, 9, '#ffffff');
    }));
  }

  function hiveSpr() {
    return once('slingHive_v4', () => SPX(24, 24, (a) => {
      const wax = a.mat('hvW', '#e8a828', 1, { spec: 0.35, rim: 0.3 });
      const drk = a.mat('hvD', '#a46418', 1, { spec: 0.25 });
      a.ell(12, 7, 5.2, 3.6, IT, wax);
      a.ell(12, 11, 7.2, 4.0, IT, drk);
      a.ell(12, 15, 8.0, 4.2, IT, wax);
      a.ell(12, 19, 5.2, 3.2, IT, drk);
    }, (d) => {
      d.ell(12, 15, 2.2, 2.0, '#2a120a');
      d.hline(8, 10, 11, '#ff3020'); d.hline(14, 16, 11, '#ff3020');
      d.px(9, 11, '#fff080'); d.px(15, 11, '#fff080');
      d.px(8, 6, '#fff098');
    }));
  }

  function bumperSpr() {
    return once('slingBumper_v4', () => SPX(22, 22, (a) => {
      const gold = a.mat('bpG', '#f0b828', 0, { spec: 0.85, rim: 0.35 });
      const amber = a.mat('bpA', '#c46c18', 1, { spec: 0.45, rim: 0.28 });
      const core = a.mat('bpC', '#fff6a0', 0, { spec: 0.95, rim: 0.2 });
      a.ell(11, 11, 8.8, 8.8, IT, amber);
      a.ell(11, 11, 6.8, 6.8, IT, gold);
      a.ell(11, 11, 3.0, 3.0, IT, core);
    }, (d) => {
      // Mayan compass notches around bumper
      d.px(11, 3, '#fffce0'); d.px(11, 19, '#6a3810');
      d.px(3, 11, '#fffce0'); d.px(19, 11, '#6a3810');
      d.px(5, 5, '#fffce0'); d.px(17, 5, '#ffd844');
      d.px(5, 17, '#ffd844'); d.px(17, 17, '#6a3810');
      d.px(10, 10, '#ffffff');
    }));
  }

  function crateSpr(type) {
    const colA = type === 'fire' ? '#ff6420' : type === 'bolt' ? '#28b8ff' : '#58e8ff';
    const colB = type === 'fire' ? '#ffe040' : type === 'bolt' ? '#d8fcff' : '#ffffff';
    return once('slingCrate_v4_' + type, () => SPX(20, 26, (a) => {
      const chute = a.mat('crCh_' + type, colA, 0, { spec: 0.45, rim: 0.3 });
      const box = a.mat('crBx_' + type, '#8c562c', 1, { spec: 0.35, rim: 0.28 });
      const trim = a.mat('crTr_' + type, colB, 0, { spec: 0.7, rim: 0.2 });
      // Curved parachute canopy
      a.poly([[2, 9], [6, 3], [14, 3], [18, 9]], IT, chute);
      // Glowing supply crate underneath
      a.rbox(4, 13, 16, 24, 1, IT, box);
      a.rbox(5, 16, 15, 21, 0, IT, trim);
    }, (d) => {
      // Cords connecting chute to crate
      d.px(4, 10, '#241418'); d.px(5, 12, '#241418');
      d.px(16, 10, '#241418'); d.px(15, 12, '#241418');
      d.px(10, 10, '#241418'); d.px(10, 12, '#241418');
      // Crisp icon symbol
      if (type === 'fire') {
        d.px(10, 17, '#ff3818'); d.hline(9, 11, 18, '#ff5818'); d.hline(9, 11, 19, '#ff2818'); d.px(10, 20, '#241416');
      } else if (type === 'bolt') {
        d.px(11, 17, '#1864d8'); d.hline(9, 11, 18, '#1864d8'); d.px(9, 19, '#1864d8'); d.px(10, 20, '#1864d8');
      } else {
        d.px(10, 17, '#1888b8'); d.hline(8, 12, 18, '#1888b8'); d.px(10, 19, '#1888b8'); d.px(10, 20, '#1888b8');
      }
    }));
  }

  function bossTotemSpr(phase2) {
    return once('slingTotem_v4_' + (phase2 ? 'p2' : 'p1'), () => SPX(40, 42, (a) => {
      const wood = a.mat('btW', phase2 ? '#6e3824' : '#8a4c28', 1, { spec: 0.35, rim: 0.28 });
      const gold = a.mat('btG', '#ffd238', 0, { spec: 0.85, rim: 0.32 });
      const trim = a.mat('btT', phase2 ? '#ff4428' : '#38c8a8', 0, { spec: 0.55, rim: 0.3 });
      const hat = a.mat('btH', '#242034', 0, { spec: 0.5, rim: 0.3 });
      // Winged pirate totem feathers / planks
      a.poly([[2, 18], [9, 14], [9, 25], [2, 27]], IT, trim);
      a.poly([[38, 18], [31, 14], [31, 25], [38, 27]], IT, trim);
      // Heavy carved totem torso
      a.rbox(9, 10, 31, 38, 3, IT, wood);
      // Pirate tricorn hat crown
      a.poly([[5, 11], [14, 3], [26, 3], [35, 11]], IT, hat);
      a.rbox(14, 6, 26, 10, 1, IT, gold);
      // Carved jaw & nose
      a.rbox(17, 21, 23, 27, 1, IT, gold);
    }, (d) => {
      // Crossed bone badge on hat
      d.px(18, 8, '#fff8e8'); d.px(22, 8, '#fff8e8');
      d.px(20, 7, '#241416'); d.px(20, 9, '#241416');
      // Grinning carved teeth
      d.hline(12, 28, 31, '#1e1010');
      d.hline(12, 28, 33, '#1e1010');
      for (let tx = 13; tx <= 27; tx += 3) {
        d.px(tx, 31, '#fff6dc');
        d.px(tx, 32, '#fff6dc');
      }
      if (phase2) {
        // Glowing ember cracks across wood
        d.px(11, 14, '#ff7820'); d.px(12, 16, '#ff4820'); d.px(14, 17, '#ffe040');
        d.px(28, 16, '#ff7820'); d.px(27, 19, '#ff4820'); d.px(26, 22, '#ffe040');
        d.px(13, 26, '#ff4820'); d.px(15, 29, '#ffe040');
      }
    }));
  }

  function cursedBarrelSpr() {
    return once('slingCursed_v4', () => SPX(16, 16, (a) => {
      const dark = a.mat('cbD', '#4e2442', 1, { spec: 0.4, rim: 0.35 });
      const glow = a.mat('cbG', '#ff3878', 0, { spec: 0.85, rim: 0.3 });
      a.rbox(2, 2, 14, 14, 2, IT, dark);
      a.ell(8, 8, 3.0, 3.0, IT, glow);
    }, (d) => {
      d.hline(2, 14, 5, '#1c101c');
      d.hline(2, 14, 11, '#1c101c');
      d.px(7, 7, '#fff6f8'); d.px(9, 7, '#fff6f8');
    }));
  }

  // ---------- Animated Scene Helpers ----------
  function drawWaterfalls(ctx, P, topY, balcY, biome, t) {
    const spots = biome === 2 ? [30, 138] : [26];
    const w = biome === 2 ? 12 : 7;
    const h = balcY - topY;
    const bodyCol = biome === 1 ? '#5c6a88' : biome === 3 ? '#2c4c78' : '#2898b8';
    const foamCol = biome === 1 ? '#ffd8c4' : biome === 3 ? '#a0d8ff' : '#78eef8';
    for (let s = 0; s < spots.length; s++) {
      const wx = spots[s];
      P.r(wx, topY, w, h, bodyCol);
      P.r(wx + 1, topY, w - 2, h, foamCol);
      const off = Math.floor(t * 36) % 10;
      for (let yy = topY + off; yy < balcY; yy += 10) {
        P.hl(wx + 1, yy, w - 2, '#e8ffff');
        if (w >= 10) P.hl(wx + 3, yy + 4, 4, '#ffffff');
      }
      const sw = Math.round(w * 0.7 + Math.sin(t * 8 + wx) * 2);
      mgDiffuse(ctx, wx + Math.floor(w / 2), balcY - 5, sw + 6, 8, foamCol, 0.34);
    }
  }

  function drawBuntingAndLanterns(ctx, P, topY, biome, t) {
    const B = BIOMES[biome % 4];
    const sag = 8;
    // Catenary rope
    for (let x = 8; x <= RW - 8; x += 2) {
      const u = (x - 8) / (RW - 16);
      const y = topY + 2 + Math.round(Math.sin(u * Math.PI) * sag);
      P.p(x, y, '#28181c');
    }
    // Draped festive triangular tiki pennants
    for (let i = 0; i < 11; i++) {
      const px = 16 + i * 14;
      const u = (px - 8) / (RW - 16);
      const py = topY + 3 + Math.round(Math.sin(u * Math.PI) * sag);
      const col = B.bunting[i % B.bunting.length];
      P.hl(px - 3, py, 7, '#241418');
      P.hl(px - 2, py + 1, 5, col);
      P.hl(px - 1, py + 2, 3, col);
      P.p(px, py + 3, col);
      P.p(px - 1, py + 1, '#fff8e8');
    }
    // Glowing swaying paper lanterns with warm mgDiffuse pools
    const pts = [28, 60, 120, 152];
    for (let i = 0; i < pts.length; i++) {
      const lx = pts[i];
      const u = (lx - 8) / (RW - 16);
      const ly = topY + 2 + Math.round(Math.sin(u * Math.PI) * sag);
      const sway = Math.round(Math.sin(t * 2.4 + i * 1.3));
      const flick = 0.86 + Math.sin(t * 7.2 + i * 2.1) * 0.12;
      const col = (biome === 3 && i % 2 === 1) ? '#ff84c8' : B.lantern;
      P.vl(lx, ly, 4, '#28181c');
      P.r(lx + sway - 2, ly + 4, 5, 6, '#241418');
      P.r(lx + sway - 1, ly + 5, 3, 4, col);
      P.p(lx + sway, ly + 5, '#ffffff');
      mgDiffuse(ctx, lx + sway, ly + 7, 16, 16, col, 0.24 * flick);
    }
  }

  function drawFireflies(ctx, P, topY, balcY, t) {
    for (let i = 0; i < 12; i++) {
      const fx = Math.round(16 + ((PX.hash(i, 3, 41) * 148 + t * (6 + (i % 4) * 2)) % 148));
      const fy = Math.round(topY + 18 + PX.hash(i, 4, 41) * (balcY - topY - 30) + Math.sin(t * 2.5 + i) * 5);
      const glow = 0.45 + Math.sin(t * 4.5 + i * 1.7) * 0.45;
      if (glow > 0.2) {
        mgDiffuse(ctx, fx, fy, 8, 8, '#ffe878', 0.26 * glow);
        P.p(fx, fy, '#fffce0');
      }
    }
  }

  function drawLightningArc(P, x0, y0, x1, y1, seed) {
    const segs = 5;
    let px = Math.round(x0), py = Math.round(y0);
    for (let i = 1; i <= segs; i++) {
      const u = i / segs;
      const jitter = i === segs ? 0 : Math.round(Math.sin(seed * 13.7 + i * 4.3) * 5);
      const nx = Math.round(x0 + (x1 - x0) * u + jitter);
      const ny = Math.round(y0 + (y1 - y0) * u + jitter * 0.6);
      P.line(px, py + 1, nx, ny + 1, '#1868c8');
      P.line(px, py, nx, ny, '#88f8ff');
      px = nx; py = ny;
    }
  }

  function drawReticle(ctx, P, rx, ry, isPiercer, chargeFrac, specType, t) {
    const x = Math.round(rx), y = Math.round(ry);
    const pulse = Math.round(Math.sin(t * 10));
    const r = (isPiercer ? 8 : 9) - pulse;
    const col = specType === 'fire' ? '#ff9838'
      : specType === 'bolt' ? '#78f4ff'
      : specType === 'freeze' ? '#c0f8ff'
      : isPiercer ? '#fff8a0' : chargeFrac > 0.15 ? '#ffd238' : '#ffe878';
    const out = '#241416';

    if (isPiercer || specType) {
      mgDiffuse(ctx, x, y, 16, 16, col, 0.28);
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = x + sx * r;
        const cy = y + sy * r;
        P.r(cx - 1, cy - 1, 3, 3, out);
        P.p(cx, cy, col);
        P.p(cx - sx * 2, cy, col);
        P.p(cx, cy - sy * 2, col);
      }
    }
    P.r(x - 1, y - 1, 3, 3, out);
    P.p(x, y, isPiercer ? '#ff6420' : '#ffffff');

    if (chargeFrac > 0.08) {
      const steps = 12;
      const filled = Math.round(chargeFrac * steps);
      for (let i = 0; i < filled; i++) {
        const ang = -Math.PI / 2 + (i / steps) * Math.PI * 2;
        const px = Math.round(x + Math.cos(ang) * (r + 3));
        const py = Math.round(y + Math.sin(ang) * (r + 3));
        P.p(px, py, isPiercer ? '#ffffff' : '#ffae28');
      }
    }
  }

  // Ray-circle intersection helper for bank-shot aim laser preview
  function rayBumperHit(ox, oy, dx, dy, bumpers) {
    let bestT = Infinity;
    let bestB = null;
    for (let i = 0; i < bumpers.length; i++) {
      const b = bumpers[i];
      const fx = ox - b.x;
      const fy = oy - b.y;
      const r = BUMPER_R + 4;
      const a = dx * dx + dy * dy;
      const bv = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = bv * bv - 4 * a * c;
      if (disc < 0) continue;
      const t = (-bv - Math.sqrt(disc)) / (2 * a);
      if (t > 0.05 && t < bestT) {
        bestT = t;
        bestB = b;
      }
    }
    if (!bestB) return null;
    const hx = ox + dx * bestT;
    const hy = oy + dy * bestT;
    const nx = (hx - bestB.x) / Math.max(0.01, Math.hypot(hx - bestB.x, hy - bestB.y));
    const ny = (hy - bestB.y) / Math.max(0.01, Math.hypot(hx - bestB.x, hy - bestB.y));
    const dot = dx * nx + dy * ny;
    return { t: bestT, x: hx, y: hy, rdx: dx - 2 * dot * nx, rdy: dy - 2 * dot * ny };
  }

  function Sling() {
    let targets, projs, debris, flashes, bumpers, bolts, flyStars, hazards;
    let ammo, reloadT, score, shots, hits, cleared, need, waveNum;
    let abX, abVx, stride, abHopY, abHopV, opSq, recoilT;
    let retX, retY, holding, holdT, kbCharging, kbHoldT, kbDirs;
    let mood, moodT, tipT, railBoostT, railBoostIdx, demoMode;
    let bossActive, spawnT, hazardCd, crateCd, bossFireT;
    let specialType, specialT, combo, comboT;

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chRef = () => (tall && typeof cv !== 'undefined' && cv ? cv.height : RH);
    const topYRef = () => (tall ? 58 : 42);
    const railYsRef = () => (tall ? [104, 158, 212] : [88, 134, 180]);
    const balcYRef = () => (tall ? chRef() - 122 : 246);
    const abYRef = () => (tall ? chRef() - 92 : 302);
    const reloadBtnRect = () => {
      const ch = chRef();
      const stripY = ch - STRIP_H;
      return { x: RW - 36, y: stripY + 7, w: 30, h: 30 };
    };

    function clearTip() {
      if (tipT > 0) { tipT = 0; tip(null); }
    }

    function updateReticleFromPointer(x, y) {
      const balcY = balcYRef();
      const topY = topYRef();
      const ry = y > balcY - 30 ? y - 34 : y;
      retX = clamp(x, 14, 166);
      retY = clamp(ry, topY + 10, balcY - 10);
    }

    function startManualReload() {
      if (ammo >= MAX_AMMO || reloadT > 0) return;
      reloadT = MANUAL_RELOAD_TIME;
      snd('click');
      api.dust(Math.round(abX), Math.round(abYRef() - 16), '#ffe066', 4);
    }

    function bumpCombo(x, y) {
      combo++;
      comboT = COMBO_WINDOW;
      if (combo >= 3 && x !== undefined) {
        api.popnum(x, y - 16, '×' + combo, '#ffd238', 0.55);
      }
    }

    function spawnDebris(x, y, kind) {
      const count = kind === 'pinata' ? 14 : kind === 'boss' ? 20 : kind === 'tnt' ? 16 : kind === 'bomb' ? 12 : 8;
      const cols = kind === 'pinata' ? ['#ff4a7e', '#ffd238', '#38d49c', '#58b8ff', '#fff8dc']
        : kind === 'tiki' ? ['#c89a64', '#7a5846', '#ff6420', '#ffe048']
        : kind === 'toucan' ? ['#ffd238', '#2c263e', '#ff7c24', '#fff8dc']
        : kind === 'tnt' ? ['#ff3828', '#ff9820', '#ffe066', '#fffce0']
        : kind === 'bomb' ? ['#ff3828', '#4c5868', '#ffe066', '#241416']
        : kind === 'hive' ? ['#ffd238', '#a46418', '#fff4b0', '#ff6420']
        : kind === 'boss' ? ['#ffd238', '#ff4428', '#38c8a8', '#fff8dc', '#ff9820']
        : kind === 'slime' ? ['#88ff44', '#58d828', '#e8ffbe']
        : ['#e83838', '#fff6dc', '#ffd838', '#8c5428'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + rnd(-0.25, 0.25);
        const spd = rnd(kind === 'boss' ? 48 : 38, kind === 'tnt' || kind === 'boss' ? 145 : 110);
        debris.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rnd(16, 48),
          w: (i % 3 === 0) ? 3 : 2,
          h: (kind === 'pinata' && i % 2 === 0) ? 3 : 2,
          c: cols[i % cols.length],
          life: rnd(0.36, kind === 'boss' ? 0.95 : 0.72),
        });
      }
    }

    function spawnFlyStars(x, y) {
      const tx = 90;
      const ty = topYRef() + 6;
      for (let i = 0; i < 3; i++) {
        flyStars.push({
          x, y,
          vx: (i - 1) * 48 + rnd(-10, 10),
          vy: -rnd(55, 85),
          tx, ty,
          t: 0,
          life: 0.75 + i * 0.08,
        });
      }
    }

    function makeTarget(kind, railIdx, x, vx) {
      const ry = railYsRef()[railIdx];
      return {
        id: Math.floor(rnd(100, 999999)),
        kind, railIdx, x, y: ry - 10, baseY: ry - 10,
        vx,
        hp: kind === 'tiki' ? 2 : kind === 'boss' ? 8 : 1,
        maxHp: kind === 'tiki' ? 2 : kind === 'boss' ? 8 : 1,
        shieldPhase: rnd(0, 6.28),
        shieldCycle: rnd(0, 3.2),
        shieldArmored: (kind === 'tiki' && api.level >= 3),
        bobPhase: rnd(0, 6.28),
        hiveT: 0,
        slimed: false,
        alive: true,
        hitT: 0,
        eyeFlashT: 0,
        crateType: kind === 'crate' ? (['fire', 'bolt', 'freeze'][Math.floor(rnd(0, 3))]) : null,
      };
    }

    function isTikiShieldOpen(tg) {
      if (!tg.shieldArmored) return true;
      // 2.8s cycle: 1.5s closed, 0.55s gold eye gleam telegraph + open window (1.3s open total)
      const p = tg.shieldCycle % 2.8;
      return p >= 1.5;
    }

    function isTikiGleaming(tg) {
      if (!tg.shieldArmored) return false;
      const p = tg.shieldCycle % 2.8;
      return p >= 1.15 && p < 1.7;
    }

    function setupBumpers(L) {
      bumpers = [];
      const rys = railYsRef();
      if (L >= 2) {
        const yMid = Math.round((rys[1] + rys[2]) / 2) - 4;
        if (L === 2) {
          bumpers.push({ x: 90, y: yMid, spin: 0, hitT: 0 });
        } else {
          bumpers.push({ x: 52, y: Math.round((rys[0] + rys[1]) / 2) - 4, spin: 0, hitT: 0 });
          bumpers.push({ x: 128, y: yMid, spin: 1.6, hitT: 0 });
        }
      }
    }

    function spawnWave(L) {
      waveNum = L;
      const e = easeOf('sling');
      targets = [];
      hazards = [];
      bolts = [];
      bossActive = (L >= 4 && L % 4 === 0);
      need = bossActive ? 8 : Math.min(14, 5 + L * 2);
      cleared = 0;
      spawnT = 0;
      hazardCd = Math.max(2.6, 4.4 - L * 0.22);
      crateCd = Math.max(6.5, 9.0 - L * 0.25);
      bossFireT = 2.8;
      railBoostT = 0;
      setupBumpers(L);

      const baseSpd = (26 + Math.min(34, L * 3.8)) * (1 - e * 0.55);
      const railYs = railYsRef();

      if (bossActive) {
        const b = makeTarget('boss', 0, 90, baseSpd * 0.85);
        b.hp = 8 + Math.floor(L / 4) * 2;
        b.maxHp = b.hp;
        b.y = railYs[0] - 12;
        b.baseY = b.y;
        targets.push(b);
      } else {
        targets.push(makeTarget('toucan', 0, 46, baseSpd * 1.32));
        targets.push(makeTarget('bullseye', 0, 128, baseSpd * 0.94));
      }

      targets.push(makeTarget(L >= 2 ? 'tiki' : 'bullseye', 1, 60, -baseSpd * 1.0));
      targets.push(makeTarget('pinata', 1, 132, -baseSpd * 1.0));

      targets.push(makeTarget('bullseye', 2, 42, baseSpd * 0.85));
      targets.push(makeTarget(L >= 2 ? 'tnt' : 'bullseye', 2, 118, baseSpd * 0.85));

      ammo = MAX_AMMO;
      reloadT = 0;
      api.prog(0);
    }

    function replenishTargets() {
      if (demoMode) return;
      const e = easeOf('sling');
      const L = api.level;
      const baseSpd = (28 + Math.min(36, L * 3.8)) * (1 - e * 0.55);
      const aliveScoreables = targets.filter((t) => t.alive && t.kind !== 'bomb' && t.kind !== 'hive' && t.kind !== 'crate');
      const aliveHazards = targets.filter((t) => t.alive && (t.kind === 'bomb' || t.kind === 'hive'));
      const aliveTnt = targets.filter((t) => t.alive && t.kind === 'tnt');
      const aliveCrate = targets.filter((t) => t.alive && t.kind === 'crate');

      if (aliveScoreables.length < (bossActive ? 2 : 5)) {
        const railIdx = bossActive ? (Math.random() < 0.5 ? 1 : 2) : Math.floor(rnd(0, 3));
        const dir = railIdx % 2 === 1 ? -1 : 1;
        const sx = dir > 0 ? RAIL_L - 4 : RAIL_R + 4;
        let kind = 'bullseye';
        const r = Math.random();
        if (aliveTnt.length === 0 && r < 0.16) kind = 'tnt';
        else if (railIdx === 0 && r < 0.36) kind = 'toucan';
        else if (r < 0.28) kind = 'pinata';
        else if (L >= 2 && r < 0.52) kind = 'tiki';
        const spd = baseSpd * (kind === 'toucan' ? 1.38 : kind === 'tiki' ? 0.90 : 1.0);
        targets.push(makeTarget(kind, railIdx, sx, dir * spd));
      }

      if (crateCd <= 0 && aliveCrate.length === 0) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const ct = makeTarget('crate', 0, dir > 0 ? RAIL_L : RAIL_R, dir * 24);
        ct.y = topYRef() + 26;
        ct.baseY = ct.y;
        targets.push(ct);
        crateCd = rnd(8.5, 12.0);
      }

      if (hazardCd <= 0 && aliveHazards.length < (L >= 4 ? 2 : 1)) {
        const railIdx = Math.floor(rnd(0, 3));
        if (!(bossActive && railIdx === 0)) {
          const dir = railIdx % 2 === 1 ? -1 : 1;
          const sx = dir > 0 ? RAIL_L + 4 : RAIL_R - 4;
          const isHive = L >= 2 && Math.random() < 0.45;
          targets.push(makeTarget(isHive ? 'hive' : 'bomb', railIdx, sx, dir * baseSpd * (isHive ? 0.55 : 0.78)));
          hazardCd = Math.max(2.8, 5.4 - L * 0.22);
        }
      }
    }

    function launchShot(isPiercer) {
      if (ammo <= 0 || reloadT > 0) return;
      clearTip();
      const abY = abYRef();
      const ox = Math.round(abX - 6);
      const oy = Math.round(abY - 34);
      const baseAng = Math.atan2(retY - oy, retX - ox);
      const isFire = specialType === 'fire' && specialT > 0;
      const isBolt = specialType === 'bolt' && specialT > 0;
      const spd = (isPiercer || isFire) ? PIERCE_SPEED : PROJ_SPEED;
      const angles = isFire ? [baseAng - 0.24, baseAng, baseAng + 0.24] : [baseAng];

      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        projs.push({
          x: ox, y: oy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          piercer: isPiercer || isFire,
          fire: isFire,
          bolt: isBolt,
          banked: false,
          bounces: 0,
          pierceLeft: (isPiercer || isFire) ? 3 : 1,
          hits: 0,
          hitIds: [],
          trail: [],
          spin: 0,
          alive: true,
        });
      }

      ammo--;
      shots++;
      if (ammo <= 0) reloadT = RELOAD_TIME;
      recoilT = 0.16;
      gSquish(opSq, 0.86, 1.16);
      api.dust(ox, oy, isFire ? '#ff9820' : isBolt ? '#78f4ff' : isPiercer ? '#ffe066' : '#e6d8bc', isPiercer || isFire ? 6 : 3);
      snd(isFire ? 'boom' : isPiercer ? 'spring' : 'whoosh');
    }

    function spriteForTarget(tg) {
      if (tg.kind === 'bullseye') return bullseyeSpr();
      if (tg.kind === 'pinata') return pinataSpr();
      if (tg.kind === 'tnt') return tntSpr();
      if (tg.kind === 'tiki') return tikiSpr(tg.hp <= 1);
      if (tg.kind === 'toucan') return toucanSpr(Math.floor(M.gT * 8 + tg.id) & 1);
      if (tg.kind === 'bomb') return bombSpr();
      if (tg.kind === 'hive') return hiveSpr();
      if (tg.kind === 'crate') return crateSpr(tg.crateType || 'fire');
      return bossTotemSpr(tg.hp <= Math.ceil(tg.maxHp * 0.5));
    }

    function triggerTntBlast(cx, cy, sourceId) {
      api.hitStop(0.05);
      api.shake(4.8);
      api.ring(cx, cy, 4, TNT_RADIUS, '#ff6420', 0.35, 1.0);
      api.ring(cx, cy, 2, TNT_RADIUS * 0.65, '#ffe066', 0.25, 0.9);
      api.popnum(cx, cy - 10, 'БАБАХ!', '#ffe040', 0.8);
      snd('boom');
      let chains = 0;
      for (let i = 0; i < targets.length; i++) {
        const ot = targets[i];
        if (!ot.alive || ot.id === sourceId) continue;
        if (Math.hypot(ot.x - cx, ot.y - cy) <= TNT_RADIUS) {
          if (ot.kind === 'bomb') {
            ot.alive = false;
            spawnDebris(ot.x, ot.y, 'tnt');
          } else if (ot.kind === 'boss') {
            ot.hp = Math.max(0, ot.hp - 2);
            ot.hitT = 0.18;
            if (ot.hp <= 0) destroyTarget(ot, { piercer: true, banked: false, hits: 1, bolt: false });
          } else if (ot.kind === 'tnt') {
            ot.alive = false;
            spawnDebris(ot.x, ot.y, 'tnt');
            triggerTntBlast(ot.x, ot.y, ot.id);
          } else {
            ot.shieldArmored = false;
            destroyTarget(ot, { piercer: true, banked: false, hits: 1, bolt: false });
            chains++;
          }
        }
      }
      if (chains > 0) api.bonus(Math.min(3, chains), cx, cy - 22);
    }

    function triggerLightning(src) {
      const candidates = targets
        .filter((ot) => ot.alive && ot.id !== src.id && ot.kind !== 'bomb')
        .map((ot) => ({ tg: ot, d: Math.hypot(ot.x - src.x, ot.y - src.y) }))
        .filter((item) => item.d <= LIGHTNING_RADIUS)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);

      for (let i = 0; i < candidates.length; i++) {
        const ot = candidates[i].tg;
        bolts.push({ x0: src.x, y0: src.y, x1: ot.x, y1: ot.y, t: 0.22, seed: rnd(0, 100) });
        ot.hp -= 1;
        ot.hitT = 0.14;
        if (ot.hp <= 0) {
          destroyTarget(ot, { piercer: false, banked: false, hits: 1, bolt: false });
        } else {
          api.dust(ot.x, ot.y, '#88f8ff', 4);
        }
      }
      if (candidates.length > 0) snd('spring');
    }

    function destroyTarget(tg, pr) {
      if (!tg.alive) return;
      tg.alive = false;
      hits++;
      spawnDebris(tg.x, tg.y, tg.kind);

      if (tg.kind === 'crate') {
        specialType = tg.crateType || 'fire';
        specialT = SPECIAL_DURATION;
        ammo = MAX_AMMO;
        reloadT = 0;
        const lbl = specialType === 'fire' ? 'ОГОНЬ!' : specialType === 'bolt' ? 'МОЛНИЯ!' : 'ЗАМЕДЛ.!';
        const c = specialType === 'fire' ? '#ff9828' : specialType === 'bolt' ? '#78f4ff' : '#c0f8ff';
        api.popnum(tg.x, tg.y - 8, lbl, c, 0.85);
        api.ring(tg.x, tg.y, 4, 24, c, 0.35, 0.9);
        api.stars(tg.x, tg.y, c, 8);
        snd('coin');
        return;
      }

      cleared++;
      bumpCombo(tg.x, tg.y);

      let pts = 1;
      let label = '+1';
      let col = '#ffe066';

      if (tg.slimed) {
        pts += 2;
        label = 'ЧЕПС-ХИТ! +2';
        col = '#88ff44';
        api.bonus(1, tg.x, tg.y - 16);
      }

      if (tg.kind === 'pinata') {
        pts += 2; label = '+3'; col = '#ff7ad8';
        spawnFlyStars(tg.x, tg.y);
        api.bonus(1, tg.x, tg.y - 10);
        api.stars(tg.x, tg.y, '#ffd238', 8);
      } else if (tg.kind === 'toucan') {
        pts += 2; label = 'ТУКАН! +3'; col = '#ffd238';
        api.bonus(2, tg.x, tg.y - 10);
        api.stars(tg.x, tg.y, '#fff6a0', 8);
      } else if (tg.kind === 'hive') {
        pts += 1; label = 'УЛЕЙ! +2'; col = '#ffaa38';
        api.bonus(1, tg.x, tg.y - 10);
      } else if (tg.kind === 'tnt') {
        pts += 1; label = 'TNT! +2'; col = '#ff9820';
        triggerTntBlast(tg.x, tg.y, tg.id);
      } else if (tg.kind === 'boss') {
        pts += 5; label = 'БОСС! +6'; col = '#fff8a0';
        api.bonus(4, tg.x, tg.y - 16);
        // Dramatic multi-burst fireworks
        for (let f = 0; f < 3; f++) {
          const fx = tg.x + (f - 1) * 18;
          const fy = tg.y + (f === 1 ? -10 : 6);
          api.stars(fx, fy, f === 1 ? '#fff8a0' : '#ff6420', 10);
          api.ring(fx, fy, 4, 28, '#ffd238', 0.45, 0.9);
        }
        hazards = [];
        bossActive = false;
        cleared = need;
      } else if (tg.kind === 'tiki') {
        pts += 1; label = '+2'; col = '#ffa858';
      }

      if (pr.banked) {
        pts += 2;
        label = 'БАНК-ШОТ! +2';
        col = '#fff070';
        api.bonus(1, tg.x, tg.y - 20);
        api.stars(tg.x, tg.y, '#ffd238', 6);
      } else if (pr.piercer && pr.hits >= 2) {
        pts += 1;
        label = 'ПРОБИТИЕ! ×' + pr.hits + '!';
        col = '#fff8a0';
        api.bonus(1, tg.x, tg.y - 18);
      }

      score += pts;
      mood = 'hit';
      moodT = 0.52;
      abHopV = -56;
      gSquish(opSq, 0.88, 1.15);
      if (tg.kind !== 'tnt') {
        api.hitStop(pr.piercer || pr.banked ? 0.04 : 0.028);
        api.shake(tg.kind === 'boss' ? 5.0 : pr.piercer || pr.banked ? 3.2 : 2.2);
      }
      api.ring(tg.x, tg.y, 4, tg.kind === 'boss' ? 32 : 20, col, 0.3, 0.85);
      api.popnum(tg.x, tg.y - 6, label, col, 0.65);
      if (tg.kind !== 'tnt') snd(tg.kind === 'pinata' || tg.kind === 'toucan' || tg.kind === 'boss' ? 'coin' : 'crate');
      if (pr.bolt) triggerLightning(tg);
      if ((pr.piercer && pr.hits >= 2) || pr.banked) laterSfx(45, 'spring');

      api.prog(clamp(cleared / need, 0, 1));
      if (cleared >= need && !api.over_ && !demoMode) {
        api.levelUp();
      }
    }

    function onHitTarget(tg, pr) {
      if (pr.hitIds.indexOf(tg.id) >= 0) return;
      pr.hitIds.push(tg.id);

      const spr = spriteForTarget(tg);
      flashes.push({ img: spFlash(spr), x: tg.x, y: tg.y, t: 0.08, flip: tg.kind === 'toucan' && tg.vx < 0 });

      if (tg.kind === 'bomb') {
        tg.alive = false;
        pr.alive = false;
        combo = 0; comboT = 0;
        spawnDebris(tg.x, tg.y, 'bomb');
        api.shake(4.2);
        api.hitStop(0.05);
        api.ring(tg.x, tg.y, 4, 24, '#ff4430', 0.35, 0.9);
        api.popnum(tg.x, tg.y - 6, 'БОМБА!', '#ff5844', 0.75);
        snd('boom');
        mood = 'hurt'; moodT = 0.65;
        api.hurt();
        return;
      }

      // Armored Tiki shield check (broken by Charge/Fire piercer!)
      if (tg.kind === 'tiki' && tg.shieldArmored && !isTikiShieldOpen(tg)) {
        if (pr.piercer) {
          tg.shieldArmored = false;
          api.dust(tg.x, tg.y, '#c89a64', 6);
          api.popnum(tg.x, tg.y - 10, 'РАСКОЛ!', '#ffe066', 0.6);
        } else {
          pr.vx = -pr.vx * 0.5;
          pr.vy = Math.abs(pr.vy) * 0.45;
          pr.bounces++;
          if (pr.bounces >= 2) pr.alive = false;
          api.dust(tg.x, tg.y + 2, '#c89a64', 4);
          api.popnum(tg.x, tg.y - 10, 'ЩИТ!', '#ffe088', 0.55);
          snd('clank');
          return;
        }
      }

      // Boss flanking coconut shields check (pierced by Power/Fire!)
      if (tg.kind === 'boss' && !pr.piercer) {
        const s1x = tg.x + Math.cos(tg.shieldPhase) * 20;
        const s2x = tg.x - Math.cos(tg.shieldPhase) * 20;
        if (Math.abs(pr.x - s1x) < 8 || Math.abs(pr.x - s2x) < 8) {
          pr.alive = false;
          api.dust(pr.x, tg.y + 4, '#c89a64', 4);
          api.popnum(pr.x, tg.y - 10, 'ЩИТ!', '#ffe088', 0.55);
          snd('clank');
          return;
        }
      }

      tg.hp -= pr.piercer ? 2 : 1;
      tg.hitT = 0.14;
      pr.pierceLeft--;
      pr.hits++;
      if (pr.pierceLeft <= 0) pr.alive = false;

      if (tg.hp > 0) {
        bumpCombo(tg.x, tg.y);
        api.hitStop(0.024);
        api.shake(2.0);
        api.dust(tg.x, tg.y, '#c89a64', 4);
        snd('clank');
        if (pr.bolt) triggerLightning(tg);
        if (tg.kind === 'boss') {
          api.prog(clamp((tg.maxHp - tg.hp) / tg.maxHp, 0, 0.99));
        }
        return;
      }

      destroyTarget(tg, pr);
    }

    const g = {
      snapY: 96,
      cheepsOpts: () => ({}),
      cheepsAnchor() {
        const alive = targets.find((t) => t.alive && t.kind !== 'bomb' && t.kind !== 'hive');
        if (alive) return { x: Math.round(alive.x), y: Math.round(alive.y) };
        return { x: 90, y: railYsRef()[1] - 10 };
      },
      cheepsApply(ev) {
        clearTip();
        const mode = (ev && typeof ev.mode === 'number') ? (ev.mode % 2)
          : (ev && ev.kind === 'slime') ? 1
          : (ev && ev.kind === 'speed') ? 0
          : (Math.random() < 0.5 ? 0 : 1);
        if (mode === 1) {
          const t = targets.find((tg) => tg.alive && tg.kind !== 'bomb' && tg.kind !== 'crate' && !tg.slimed);
          if (t) {
            t.slimed = true;
            api.stars(t.x, t.y, '#88ff44', 5);
            return { pawTarget: { x: Math.round(t.x), y: Math.round(t.y) } };
          }
        }
        railBoostIdx = Math.floor(rnd(0, 3));
        railBoostT = 3.5;
        const ry = railYsRef()[railBoostIdx];
        api.dust(90, ry, '#88ff44', 7);
        return { pawTarget: { x: 90, y: ry } };
      },
      cheepsBonked() {
        let popped = 0;
        if (railBoostT > 0) {
          railBoostT = 0;
          api.dust(90, railYsRef()[railBoostIdx], '#ffe066', 6);
        }
        for (let i = 0; i < targets.length; i++) {
          const tg = targets[i];
          if (tg.alive && tg.slimed) {
            tg.slimed = false;
            popped++;
            score += 1;
            spawnDebris(tg.x, tg.y, 'slime');
            api.popnum(tg.x, tg.y - 8, '+1', '#88ff44', 0.65);
          }
        }
        if (popped > 0) snd('coin');
      },
      init(L) {
        projs = [];
        debris = [];
        flashes = [];
        bolts = [];
        flyStars = [];
        hazards = [];
        bumpers = [];
        score = 0;
        shots = 0;
        hits = 0;
        cleared = 0;
        combo = 0;
        comboT = 0;
        specialType = null;
        specialT = 0;
        abX = 90;
        abVx = 0;
        stride = 0;
        abHopY = 0;
        abHopV = 0;
        recoilT = 0;
        opSq = mkSpring();
        retX = 90;
        retY = railYsRef()[1] - 10;
        holding = false;
        holdT = 0;
        kbCharging = false;
        kbHoldT = 0;
        kbDirs = { l: false, r: false, u: false, d: false };
        mood = null;
        moodT = 0;
        demoMode = false;
        tipT = (L === 1 && !M.quiet) ? 3.5 : 0;
        if (tipT > 0) tip('Тап — выстрел! Зажми для пробития!');
        spawnWave(L);
      },
      onLevel(L) {
        flt(90, railYsRef()[0] - 18, 'ВОЛНА ' + L + '!');
        spawnWave(L);
      },
      demo() {
        demoMode = true;
        const ry = railYsRef();
        ammo = 5;
        need = 8;
        cleared = 2;
        combo = 3;
        comboT = 2.0;
        specialType = 'fire';
        specialT = 4.2;
        abX = 78;
        retX = 116;
        retY = ry[0] - 10;
        holding = true;
        holdT = 0.42;
        bumpers = [{ x: 128, y: Math.round((ry[1] + ry[2]) / 2) - 4, spin: 0.4, hitT: 0 }];
        targets = [
          makeTarget('toucan', 0, 114, 24),
          makeTarget('bullseye', 0, 48, 18),
          makeTarget('pinata', 1, 96, -20),
          makeTarget('tiki', 1, 144, -18),
          makeTarget('bullseye', 2, 54, 22),
          makeTarget('tnt', 2, 128, 16),
        ];
        projs = [{
          x: 96, y: ry[1] - 16, vx: 120, vy: -320,
          piercer: true, fire: true, bolt: false, banked: false, bounces: 0,
          pierceLeft: 2, hits: 1, hitIds: [],
          trail: [{ x: 88, y: ry[1] + 2 }, { x: 92, y: ry[1] - 8 }],
          spin: 2, alive: true,
        }];
        spawnDebris(96, ry[1] - 10, 'pinata');
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        gSpring(opSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (recoilT > 0) recoilT = Math.max(0, recoilT - dt);
        if (railBoostT > 0) railBoostT = Math.max(0, railBoostT - dt);
        if (hazardCd > 0) hazardCd -= dt;
        if (crateCd > 0) crateCd -= dt;
        if (specialT > 0) {
          specialT -= dt;
          if (specialT <= 0) { specialT = 0; specialType = null; }
        }
        if (comboT > 0) {
          comboT -= dt;
          if (comboT <= 0) { comboT = 0; combo = 0; }
        }
        if (tipT > 0) { tipT -= dt; if (tipT <= 0) tip(null); }

        if (reloadT > 0) {
          reloadT -= dt;
          if (reloadT <= 0) {
            ammo = MAX_AMMO;
            snd('click');
          }
        }

        if (abHopY < 0 || abHopV < 0) {
          abHopV += 290 * dt;
          abHopY += abHopV * dt;
          if (abHopY >= 0) { abHopY = 0; abHopV = 0; }
        }

        const kSpeed = 128;
        if (kbDirs.l) retX -= kSpeed * dt;
        if (kbDirs.r) retX += kSpeed * dt;
        if (kbDirs.u) retY -= kSpeed * dt;
        if (kbDirs.d) retY += kSpeed * dt;
        retX = clamp(retX, 14, 166);
        retY = clamp(retY, topYRef() + 10, balcYRef() - 10);

        if (holding) holdT += dt;
        if (kbCharging) kbHoldT += dt;

        const targetAbX = clamp(retX, AB_MIN_X, AB_MAX_X);
        const dxAb = targetAbX - abX;
        abVx = clamp(dxAb * 6.5, -145, 145);
        abX += abVx * dt;
        if (Math.abs(abVx) > 6) stride += Math.abs(abVx) * dt * 0.14;

        for (let i = bumpers.length - 1; i >= 0; i--) {
          bumpers[i].spin += dt * 4.5;
          if (bumpers[i].hitT > 0) bumpers[i].hitT -= dt;
        }
        for (let i = flashes.length - 1; i >= 0; i--) {
          flashes[i].t -= dt;
          if (flashes[i].t <= 0) flashes.splice(i, 1);
        }
        for (let i = bolts.length - 1; i >= 0; i--) {
          bolts[i].t -= dt;
          if (bolts[i].t <= 0) bolts.splice(i, 1);
        }
        for (let i = flyStars.length - 1; i >= 0; i--) {
          const fs = flyStars[i];
          fs.t += dt;
          if (fs.t < 0.22) {
            fs.vy += 180 * dt;
            fs.x += fs.vx * dt;
            fs.y += fs.vy * dt;
          } else {
            fs.x += (fs.tx - fs.x) * Math.min(1, dt * 10);
            fs.y += (fs.ty - fs.y) * Math.min(1, dt * 10);
          }
          if (fs.t >= fs.life) flyStars.splice(i, 1);
        }
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.life -= dt;
          d.vy += 240 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.life <= 0 || d.y > chRef() + 12) debris.splice(i, 1);
        }

        spawnT += dt;
        if (spawnT >= 0.45 && !api.over_) {
          spawnT = 0;
          replenishTargets();
        }

        const freezeMult = (specialType === 'freeze' && specialT > 0) ? FREEZE_MULT : 1.0;

        let rem = dt;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          // Update boss cursed barrel hazards
          for (let i = hazards.length - 1; i >= 0; i--) {
            const hz = hazards[i];
            if (!hz.alive) { hazards.splice(i, 1); continue; }
            hz.y += hz.vy * freezeMult * h;
            hz.x += hz.vx * freezeMult * h;
            if (hz.y >= balcYRef() - 2) {
              hz.alive = false;
              api.shake(3.4);
              api.ring(hz.x, hz.y, 4, 20, '#ff3878', 0.3, 0.9);
              snd('boom');
              mood = 'hurt'; moodT = 0.6;
              api.hurt();
            }
          }

          for (let i = targets.length - 1; i >= 0; i--) {
            const tg = targets[i];
            if (!tg.alive) { targets.splice(i, 1); continue; }
            if (tg.hitT > 0) tg.hitT -= h;

            const boost = (railBoostT > 0 && tg.railIdx === railBoostIdx) ? 1.45 : 1.0;
            const p2 = (tg.kind === 'boss' && tg.hp <= Math.ceil(tg.maxHp * 0.5)) ? 1.55 : 1.0;
            const stepDt = h * boost * p2 * freezeMult;

            tg.x += tg.vx * stepDt;
            tg.bobPhase += stepDt * (tg.kind === 'toucan' ? 5.6 : 2.6);
            tg.shieldPhase += stepDt * 2.4;
            if (tg.shieldArmored) tg.shieldCycle += stepDt;

            const amp = tg.kind === 'toucan' ? 4.5 : tg.kind === 'pinata' ? 2.5 : tg.kind === 'crate' ? 3.5 : 0;
            tg.y = tg.baseY + Math.sin(tg.bobPhase) * amp;

            const pad = tg.kind === 'boss' ? 24 : 12;
            if (tg.x < RAIL_L + pad) { tg.x = RAIL_L + pad; tg.vx = Math.abs(tg.vx); }
            if (tg.x > RAIL_R - pad) { tg.x = RAIL_R - pad; tg.vx = -Math.abs(tg.vx); }

            // Boss cursed barrel telegraph (0.8s ruby eye flash before throw)
            if (tg.kind === 'boss' && !demoMode) {
              bossFireT -= h * freezeMult;
              if (bossFireT <= 0.8 && bossFireT > 0) {
                tg.eyeFlashT = 0.1;
              } else if (bossFireT <= 0) {
                bossFireT = tg.hp <= Math.ceil(tg.maxHp * 0.5) ? 2.6 : 3.6;
                tg.eyeFlashT = 0;
                const ang = Math.atan2(abYRef() - 20 - tg.y, abX - tg.x);
                hazards.push({
                  x: tg.x, y: tg.y + 14,
                  vx: Math.cos(ang) * 76,
                  vy: Math.sin(ang) * 76,
                  alive: true,
                });
                snd('whoosh');
              }
            }

            if (tg.kind === 'hive' && !demoMode) {
              tg.hiveT += h * freezeMult;
              if (tg.hiveT >= HIVE_TIME) {
                tg.alive = false;
                combo = 0; comboT = 0;
                spawnDebris(tg.x, tg.y, 'hive');
                api.shake(3.8);
                api.popnum(tg.x, tg.y - 6, 'УКУС!', '#ff4838', 0.7);
                snd('cheeps_splat');
                mood = 'hurt'; moodT = 0.65;
                api.hurt();
              }
            }
          }

          for (let i = projs.length - 1; i >= 0; i--) {
            const pr = projs[i];
            if (!pr.alive) { projs.splice(i, 1); continue; }
            pr.x += pr.vx * h;
            pr.y += pr.vy * h;
            pr.spin += h * 18;

            if (pr.trail.length === 0 || Math.hypot(pr.x - pr.trail[pr.trail.length - 1].x, pr.y - pr.trail[pr.trail.length - 1].y) >= 6) {
              pr.trail.push({ x: pr.x, y: pr.y });
              if (pr.trail.length > (pr.piercer ? 7 : 5)) pr.trail.shift();
            }

            // Ricochet Golden Bumpers
            if (pr.bounces < 2) {
              for (let b = 0; b < bumpers.length; b++) {
                const bp = bumpers[b];
                const dx = pr.x - bp.x;
                const dy = pr.y - bp.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= BUMPER_R + 4 && dist > 0.01) {
                  const nx = dx / dist, ny = dy / dist;
                  const dot = pr.vx * nx + pr.vy * ny;
                  if (dot < 0) {
                    pr.vx = pr.vx - 2 * dot * nx;
                    pr.vy = pr.vy - 2 * dot * ny;
                    pr.x = bp.x + nx * (BUMPER_R + 5);
                    pr.y = bp.y + ny * (BUMPER_R + 5);
                    pr.banked = true;
                    pr.bounces++;
                    bp.hitT = 0.22;
                    api.hitStop(0.016);
                    api.stars(bp.x, bp.y, '#ffd238', 5);
                    snd('clank');
                  }
                }
              }
            }

            // Shootable boss cursed barrels
            for (let k = 0; k < hazards.length; k++) {
              const hz = hazards[k];
              if (!hz.alive) continue;
              if (Math.hypot(pr.x - hz.x, pr.y - hz.y) <= 11) {
                hz.alive = false;
                pr.alive = false;
                score += 1;
                spawnDebris(hz.x, hz.y, 'tnt');
                api.popnum(hz.x, hz.y - 6, 'СБИТО!', '#ffe066', 0.6);
                snd('crate');
                break;
              }
            }
            if (!pr.alive) continue;

            for (let j = 0; j < targets.length; j++) {
              const tg = targets[j];
              if (!tg.alive) continue;
              const hitRad = tg.kind === 'boss' ? 22 : HIT_R;
              const dx = pr.x - tg.x;
              const dy = pr.y - tg.y;
              if (dx * dx + dy * dy <= hitRad * hitRad) {
                onHitTarget(tg, pr);
                if (!pr.alive) break;
              }
            }

            if (pr.x < -12 || pr.x > RW + 12 || pr.y < -16 || pr.y > chRef() + 12) {
              pr.alive = false;
            }
          }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas;
        const ch = (cvEl && cvEl.height) || RH;
        const biome = Math.floor((Math.max(1, api.level) - 1) / 2) % 4;
        const B = BIOMES[biome];
        const topY = topYRef();
        const railYs = railYsRef();
        const balcY = balcYRef();
        const abY = abYRef();
        const deckH = Math.max(48, ch - balcY);
        const frozen = specialType === 'freeze' && specialT > 0;

        // 1. Deep Atmospheric Mayan Canopy Vista (NO flat green wall!)
        ctx.drawImage(bgGallery(ch, biome, balcY), 0, 0);

        // Volumetric diagonal sunbeams
        drawSunRays(ctx, ch, M.gT, B.rayCol, B.rayAlpha);

        // Animated Waterfall Mist & Fireflies
        drawWaterfalls(ctx, P, Math.round(balcY * 0.48), balcY - 6, biome, M.gT);
        if (biome === 3) drawFireflies(ctx, P, topY, balcY, M.gT);

        // 2. Three Recessed Gallery Depth Rails (far / mid / near)
        for (let i = 0; i < railYs.length; i++) {
          ctx.drawImage(railTile(biome, i), 0, railYs[i] - 8);
          if (frozen) {
            P.hl(RAIL_L, railYs[i], RAIL_R - RAIL_L, '#b8f8ff');
            P.hl(RAIL_L, railYs[i] + 1, RAIL_R - RAIL_L, '#58d8ff');
          } else if (railBoostT > 0 && i === railBoostIdx) {
            P.hl(RAIL_L, railYs[i] + 1, RAIL_R - RAIL_L, '#88ff44');
          }
        }

        // 3. Festive Tiki Bunting & Glowing Paper Lanterns
        drawBuntingAndLanterns(ctx, P, topY, biome, M.gT);

        // 4. Ricochet Golden Bumpers (L2+)
        const bpSpr = bumperSpr();
        for (let i = 0; i < bumpers.length; i++) {
          const bp = bumpers[i];
          const bx = Math.round(bp.x), by = Math.round(bp.y);
          mgDiffuse(ctx, bx, by, 14, 14, bp.hitT > 0 ? '#ffffff' : '#ffd238', bp.hitT > 0 ? 0.55 : 0.25);
          ctx.drawImage(PX.rot90(bpSpr, Math.floor(bp.spin) & 3), bx - 11, by - 11);
        }

        // 5. Targets on Rails
        for (let i = 0; i < targets.length; i++) {
          const tg = targets[i];
          if (!tg.alive) continue;
          const tx = Math.round(tg.x);
          const ty = Math.round(tg.y);
          const spr = spriteForTarget(tg);

          if (tg.kind !== 'crate') {
            P.shadow(tx, railYs[tg.railIdx] + 2, tg.kind === 'boss' ? 16 : 8, 2, 0.36);
          }

          // Danger / Special auras
          if (tg.kind === 'bomb') {
            mgDiffuse(ctx, tx, ty, 15, 15, '#ff3020', 0.28 + Math.sin(M.gT * 14) * 0.14);
            const spk = (Math.floor(M.gT * 16) & 1) === 0;
            P.p(tx, ty - 11, spk ? '#fffce0' : '#ff9820');
          } else if (tg.kind === 'tnt') {
            const spk = (Math.floor(M.gT * 18) & 1) === 0;
            P.r(tx - 1, ty - 12, 3, 2, '#241416');
            P.p(tx, ty - 13, spk ? '#ffffff' : '#ffe040');
            P.p(tx + (spk ? 2 : -2), ty - 14, '#ff6420');
          } else if (tg.kind === 'crate') {
            const gc = tg.crateType === 'fire' ? '#ff9820' : tg.crateType === 'bolt' ? '#78f4ff' : '#c0f8ff';
            mgDiffuse(ctx, tx, ty + 4, 15, 15, gc, 0.32 + Math.sin(M.gT * 6) * 0.12);
          } else if (tg.kind === 'hive') {
            const frac = clamp(tg.hiveT / HIVE_TIME, 0, 1);
            const filled = Math.round(frac * 12);
            for (let s = 0; s < filled; s++) {
              const ang = -Math.PI / 2 + (s / 12) * Math.PI * 2;
              const px = Math.round(tx + Math.cos(ang) * 14);
              const py = Math.round(ty + Math.sin(ang) * 14);
              P.r(px, py, 2, 2, '#241416');
              P.p(px, py, frac > 0.72 ? '#ff3020' : '#ffaa28');
            }
          }

          if (tg.kind === 'toucan' && tg.vx < 0) {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(-1, 1);
            ctx.drawImage(spr, -Math.floor(spr.width / 2), -Math.floor(spr.height / 2));
            ctx.restore();
          } else {
            ctx.drawImage(spr, tx - Math.floor(spr.width / 2), ty - Math.floor(spr.height / 2));
          }

          // Armored Tiki Shield & 0.55s gold eye gleam telegraph
          if (tg.kind === 'tiki' && tg.shieldArmored) {
            if (!isTikiShieldOpen(tg)) {
              P.r(tx - 10, ty - 2, 20, 11, '#241416');
              P.r(tx - 9, ty - 1, 18, 9, '#98602c');
              P.hl(tx - 9, ty - 1, 18, '#dca462');
              P.r(tx - 2, ty + 1, 4, 5, '#ffd858');
            }
            if (isTikiGleaming(tg)) {
              mgDiffuse(ctx, tx - 4, ty - 1, 5, 5, '#fff680', 0.65);
              mgDiffuse(ctx, tx + 4, ty - 1, 5, 5, '#fff680', 0.65);
              P.p(tx - 4, ty - 1, '#ffffff');
              P.p(tx + 4, ty - 1, '#ffffff');
            }
          }

          // Cheeps green booger-shield overlay
          if (tg.slimed) {
            ctx.globalAlpha = 0.62;
            P.ell(tx, ty - 1, 8, 6, '#76e832');
            ctx.globalAlpha = 1;
            P.p(tx - 3, ty - 4, '#d8ff98');
          }

          // Pirate Totem Boss: flanking shields, ruby eye telegraph & HP bar
          if (tg.kind === 'boss') {
            const sOff = Math.round(Math.cos(tg.shieldPhase) * 20);
            const cSpr = cocoSpr();
            ctx.drawImage(cSpr, tx + sOff - 6, ty - 2);
            ctx.drawImage(cSpr, tx - sOff - 6, ty - 2);
            const eyeGlow = tg.eyeFlashT > 0 || tg.hp <= Math.ceil(tg.maxHp * 0.5);
            const eCol = tg.eyeFlashT > 0 ? '#ffffff' : '#ff2448';
            mgDiffuse(ctx, tx - 5, ty - 3, eyeGlow ? 7 : 5, 5, '#ff2040', tg.eyeFlashT > 0 ? 0.75 : 0.45);
            mgDiffuse(ctx, tx + 5, ty - 3, eyeGlow ? 7 : 5, 5, '#ff2040', tg.eyeFlashT > 0 ? 0.75 : 0.45);
            P.r(tx - 7, ty - 4, 4, 3, eCol);
            P.r(tx + 3, ty - 4, 4, 3, eCol);
            // Boss HP bar
            const bw = 32, bx = tx - 16, by = ty - 26;
            P.r(bx - 1, by - 1, bw + 2, 5, '#241416');
            P.r(bx, by, bw, 3, '#4c2024');
            P.r(bx, by, Math.max(1, Math.round(bw * (tg.hp / tg.maxHp))), 3, tg.hp <= Math.ceil(tg.maxHp * 0.5) ? '#ff8820' : '#ff3838');
          }
        }

        // Cursed boss barrels
        const cbSpr = cursedBarrelSpr();
        for (let i = 0; i < hazards.length; i++) {
          const hz = hazards[i];
          if (!hz.alive) continue;
          mgDiffuse(ctx, Math.round(hz.x), Math.round(hz.y), 11, 11, '#ff3878', 0.35);
          ctx.drawImage(cbSpr, Math.round(hz.x - 8), Math.round(hz.y - 8));
        }

        // Lightning chain arcs
        for (let i = 0; i < bolts.length; i++) {
          const bt = bolts[i];
          drawLightningArc(P, bt.x0, bt.y0, bt.x1, bt.y1, bt.seed + M.gT * 20);
        }

        // White hit-flash ghosts
        for (let i = 0; i < flashes.length; i++) {
          const fl = flashes[i];
          ctx.globalAlpha = clamp(fl.t / 0.08, 0, 1);
          if (fl.flip) {
            ctx.save();
            ctx.translate(Math.round(fl.x), Math.round(fl.y));
            ctx.scale(-1, 1);
            ctx.drawImage(fl.img, -Math.floor(fl.img.width / 2), -Math.floor(fl.img.height / 2));
            ctx.restore();
          } else {
            ctx.drawImage(fl.img, Math.round(fl.x - fl.img.width / 2), Math.round(fl.y - fl.img.height / 2));
          }
          ctx.globalAlpha = 1;
        }

        // Debris & Piñata flying mini-stars
        for (let i = 0; i < debris.length; i++) {
          const d = debris[i];
          ctx.globalAlpha = clamp(d.life / 0.3, 0, 1);
          P.r(Math.round(d.x), Math.round(d.y), d.w, d.h, d.c);
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < flyStars.length; i++) {
          const fs = flyStars[i];
          P.r(Math.round(fs.x) - 2, Math.round(fs.y) - 2, 5, 5, '#241416');
          P.r(Math.round(fs.x) - 1, Math.round(fs.y) - 1, 3, 3, '#ffe040');
          P.p(Math.round(fs.x), Math.round(fs.y), '#ffffff');
        }

        // 6. Flying Projectiles & Trails
        const cSpr = cocoSpr();
        const fSpr = fireCocoSpr();
        const bSpr = boltCocoSpr();
        for (let i = 0; i < projs.length; i++) {
          const pr = projs[i];
          if (!pr.alive) continue;
          const tCol = pr.fire ? '#ffe040' : pr.bolt ? '#78f4ff' : pr.banked ? '#ffd238' : '#fff0c8';
          for (let j = 0; j < pr.trail.length; j++) {
            const tr = pr.trail[j];
            const big = j >= pr.trail.length - 2;
            P.r(Math.round(tr.x) - 1, Math.round(tr.y) - 1, big ? 3 : 2, big ? 3 : 2, tCol);
          }
          if (pr.piercer) {
            mgDiffuse(ctx, Math.round(pr.x), Math.round(pr.y), 14, 14, '#ff9820', 0.36);
            ctx.drawImage(fSpr, Math.round(pr.x - 8), Math.round(pr.y - 8));
          } else if (pr.bolt) {
            mgDiffuse(ctx, Math.round(pr.x), Math.round(pr.y), 13, 13, '#48d8ff', 0.38);
            ctx.drawImage(bSpr, Math.round(pr.x - 8), Math.round(pr.y - 8));
          } else {
            ctx.drawImage(PX.rot90(cSpr, Math.floor(pr.spin) & 3), Math.round(pr.x - 6), Math.round(pr.y - 6));
          }
        }

        // 7. Warm Carved Timber Shooting Counter & Basket
        ctx.drawImage(balconyTile(biome, deckH), 0, balcY);
        ctx.drawImage(basketSpr(), 8, balcY + 6);

        // 8. Articulated Abibyan Slingshot Embodiment
        const chargeT = holding ? holdT : (kbCharging ? kbHoldT : 0);
        const chargeFrac = clamp(chargeT / CHARGE_TIME, 0, 1);
        const isPiercer = chargeFrac >= 1.0;
        const aimDir = clamp((retX - abX) / 36, -1, 1);
        const moving = Math.abs(abVx) > 6;

        const drawAx = Math.round(abX);
        const drawAy = Math.round(abY + abHopY);
        P.shadow(drawAx, Math.round(abY) + 2, 13, 3, 0.40);

        const p = mp(0.5, {
          legs: moving ? ('rn' + (Math.floor(stride) % 6)) : 'stand',
          wdir: abVx >= 0 ? 1 : -1,
          pose: 'idle',
        });
        p.armL = [Math.round(aimDir * 8 - 10), -64, 1];
        if (recoilT > 0) p.armR = [-2, -66, 1];
        else if (chargeFrac > 0.04) p.armR = [Math.round(6 + chargeFrac * 10), Math.round(-54 + chargeFrac * 16), 1];
        else p.armR = [6, -54, 1];

        if (api.over_) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        else if (moodT > 0 && mood === 'hurt') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
        else if (moodT > 0 && mood === 'hit') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
        else if (chargeFrac > 0.1) { p.eyes = { mode: 'open', look: [aimDir >= 0 ? 1 : -1, -1], brow: 'angry' }; p.ear = isPiercer ? -1 : 0; }
        else { p.eyes = { mode: 'open', look: [aimDir >= 0 ? 1 : -1, -1] }; }

        const sprM = drawM(ctx, p, drawAx, drawAy, opSq);
        const gripX = Math.round(drawAx + (sprM.handL ? sprM.handL.x : -10));
        const gripY = Math.round(drawAy + (sprM.handL ? sprM.handL.y : -56));
        const pouchX = Math.round(drawAx + (sprM.handR ? sprM.handR.x : 8));
        const pouchY = Math.round(drawAy + (sprM.handR ? sprM.handR.y : -48));
        const forkLX = gripX - 6, forkLY = gripY - 17;
        const forkRX = gripX + 6, forkRY = gripY - 17;

        // Crisp dotted aim laser + bank-angle preview if pointing at a bumper
        if ((holding || kbCharging || demoMode) && !api.over_) {
          const adx = retX - pouchX, ady = retY - pouchY;
          const bHit = rayBumperHit(pouchX, pouchY, adx, ady, bumpers);
          const steps = 8;
          const lCol = isPiercer ? '#fff8a0' : specialType === 'bolt' ? '#78f4ff' : '#ffd238';
          if (bHit && bHit.t <= 1.05) {
            for (let i = 1; i <= 5; i++) {
              const u = (i / 5) * bHit.t;
              const ax0 = Math.round(pouchX + adx * u);
              const ay0 = Math.round(pouchY + ady * u);
              P.r(ax0 - 1, ay0 - 1, 3, 3, '#241416');
              P.p(ax0, ay0, lCol);
            }
            const rLen = Math.max(1, Math.hypot(bHit.rdx, bHit.rdy));
            for (let i = 1; i <= 5; i++) {
              const ax0 = Math.round(bHit.x + (bHit.rdx / rLen) * i * 9);
              const ay0 = Math.round(bHit.y + (bHit.rdy / rLen) * i * 9);
              if (ax0 < 10 || ax0 > RW - 10 || ay0 < topY) break;
              P.r(ax0 - 1, ay0 - 1, 3, 3, '#241416');
              P.p(ax0, ay0, '#fffce0');
            }
          } else {
            for (let i = 1; i < steps; i++) {
              const u = i / steps;
              const ax0 = Math.round(pouchX + adx * u);
              const ay0 = Math.round(pouchY + ady * u);
              P.r(ax0 - 1, ay0 - 1, 3, 3, '#241416');
              P.p(ax0, ay0, lCol);
            }
          }
        }

        ctx.drawImage(slingSpr(), gripX - 10, gripY - 21);

        const vib = isPiercer ? Math.round(Math.sin(M.gT * 48)) : 0;
        const bCol = isPiercer ? '#ffe040' : specialType === 'fire' ? '#ff6420' : specialType === 'bolt' ? '#78f4ff' : chargeFrac > 0.3 ? '#ffa828' : '#7ae84c';
        P.line(forkLX, forkLY + 1, pouchX, pouchY + vib + 1, '#241416');
        P.line(forkRX, forkRY + 1, pouchX, pouchY + vib + 1, '#241416');
        P.line(forkLX, forkLY, pouchX, pouchY + vib, bCol);
        P.line(forkRX, forkRY, pouchX, pouchY + vib, bCol);

        if (ammo > 0 && reloadT <= 0 && !api.over_) {
          if (isPiercer || specialType === 'fire') {
            mgDiffuse(ctx, pouchX, pouchY + vib, 14, 14, '#ffa828', 0.42);
            ctx.drawImage(fSpr, pouchX - 8, pouchY + vib - 8);
          } else if (specialType === 'bolt') {
            mgDiffuse(ctx, pouchX, pouchY + vib, 13, 13, '#48d8ff', 0.42);
            ctx.drawImage(bSpr, pouchX - 8, pouchY + vib - 8);
          } else {
            ctx.drawImage(cSpr, pouchX - 6, pouchY + vib - 6);
          }
        }

        for (const [kx, ky] of [[gripX, gripY], [pouchX, pouchY + vib]]) {
          P.r(kx - 2, ky - 2, 5, 4, '#2a1d20');
          P.r(kx - 1, ky - 1, 3, 2, '#e2c2a8');
          P.hl(kx - 1, ky + 1, 3, '#c99c80');
        }

        // 9. Aiming Reticle
        drawReticle(ctx, P, retX, retY, isPiercer, chargeFrac, specialT > 0 ? specialType : null, M.gT);

        // 10. Sleek Dark-Wood Bottom Control & Status Strip (tall screens only)
        if (tall) {
          const stripY = ch - STRIP_H;
          P.r(0, stripY, RW, STRIP_H, '#1e1210');
          P.hl(0, stripY, RW, '#c89248');
          P.hl(0, stripY + 1, RW, '#ffe090');
          P.r(2, stripY + 3, RW - 4, STRIP_H - 6, '#362016');

          // Glowing coconut ammo pips
          const pipY = stripY + 14;
          for (let i = 0; i < MAX_AMMO; i++) {
            const px = 10 + i * 11;
            P.circ(px + 4, pipY + 4, 4, '#1c100e');
            if (i < ammo && reloadT <= 0) {
              P.circ(px + 4, pipY + 4, 3, specialType === 'fire' ? '#ff6420' : specialType === 'bolt' ? '#38c8ff' : '#8c542c');
              P.p(px + 3, pipY + 3, '#fff0c8');
            } else {
              P.circ(px + 4, pipY + 4, 3, '#281814');
            }
          }
          if (reloadT > 0) {
            const maxR = ammo < MAX_AMMO ? RELOAD_TIME : MANUAL_RELOAD_TIME;
            const rFrac = 1 - clamp(reloadT / maxR, 0, 1);
            P.r(10, stripY + 26, MAX_AMMO * 11 - 2, 4, '#1a0e0c');
            P.r(11, stripY + 27, Math.round((MAX_AMMO * 11 - 4) * rFrac), 2, '#ffe066');
          }

          // Special ammo timer badge or combo multiplier badge
          if (specialType && specialT > 0) {
            const sCol = specialType === 'fire' ? '#ff6420' : specialType === 'bolt' ? '#38c8ff' : '#88f0ff';
            const sLbl = specialType === 'fire' ? 'ОГОНЬ' : specialType === 'bolt' ? 'МОЛНИЯ' : 'ЛЁД';
            P.r(80, stripY + 11, 56, 18, '#1a0e0c');
            P.r(81, stripY + 12, 54, 16, '#2a1812');
            pxText(P, sLbl + ' ' + Math.ceil(specialT), 108, stripY + 16, sCol, 'center', { out: '#180c0a' });
          } else if (combo >= 2) {
            P.r(84, stripY + 12, 46, 16, '#1a0e0c');
            P.r(85, stripY + 13, 44, 14, '#4a2e16');
            pxText(P, '×' + combo, 107, stripY + 16, '#ffd238', 'center', { out: '#180c0a' });
          }

          // Large tap-friendly Reload rune button (30x30 logical = ~67x67px on 402w)
          const rb = reloadBtnRect();
          const canReload = ammo < MAX_AMMO && reloadT <= 0;
          P.r(rb.x, rb.y, rb.w, rb.h, '#180c0a');
          P.r(rb.x + 1, rb.y + 1, rb.w - 2, rb.h - 2, canReload ? '#6a4020' : '#322018');
          P.hl(rb.x + 1, rb.y + 1, rb.w - 2, canReload ? '#dca458' : '#4c3428');
          // Crisp pixel reload arrow icon (↻)
          const cx = rb.x + 15, cy = rb.y + 15;
          const ic = canReload ? '#fff4b8' : '#7a6458';
          P.hl(cx - 4, cy - 5, 8, ic);
          P.hl(cx - 4, cy + 5, 8, ic);
          P.vl(cx - 5, cy - 4, 8, ic);
          P.vl(cx + 5, cy - 4, 5, ic);
          P.p(cx + 4, cy - 6, ic); P.p(cx + 6, cy - 4, ic);
        } else {
          // Compact deck ammo pips for 180x320 snapshot
          const pipY = Math.min(ch - 14, abY + 10);
          const startX = 90 - Math.floor((MAX_AMMO * 11) / 2);
          for (let i = 0; i < MAX_AMMO; i++) {
            const px = startX + i * 11;
            P.circ(px + 4, pipY + 4, 4, '#241416');
            P.circ(px + 4, pipY + 4, 3, (i < ammo && reloadT <= 0) ? '#7a4a2a' : '#3c2a24');
          }
        }

        // Wave progress pips & top-right wave badge
        const wpY = tall ? 66 : 24;
        const maxShow = Math.min(need, 12);
        for (let i = 0; i < maxShow; i++) {
          const wx = 12 + i * 6;
          P.r(wx, wpY, 4, 4, '#241416');
          P.r(wx + 1, wpY + 1, 2, 2, i < Math.floor((cleared / need) * maxShow) ? '#ffd238' : '#586274');
        }
        pxText(P, 'В' + waveNum, RW - 12, wpY - 1, '#fff4d4', 'right', { out: '#241416' });
      },
      down(x, y) {
        clearTip();
        if (tall) {
          const rb = reloadBtnRect();
          if (x >= rb.x - 4 && x <= rb.x + rb.w + 4 && y >= rb.y - 4 && y <= rb.y + rb.h + 4) {
            startManualReload();
            return;
          }
        }
        holding = true;
        holdT = 0;
        updateReticleFromPointer(x, y);
      },
      move(x, y) {
        if (!holding) return;
        updateReticleFromPointer(x, y);
      },
      up() {
        if (!holding) return;
        const isPiercer = holdT >= CHARGE_TIME;
        holding = false;
        holdT = 0;
        launchShot(isPiercer);
      },
      key(k, d) {
        if (d) clearTip();
        if (k === 'ArrowLeft' || k === 'KeyA') kbDirs.l = d;
        else if (k === 'ArrowRight' || k === 'KeyD') kbDirs.r = d;
        else if (k === 'ArrowUp' || k === 'KeyW') kbDirs.u = d;
        else if (k === 'ArrowDown' || k === 'KeyS') kbDirs.d = d;
        else if (k === 'KeyR' && d) startManualReload();
        else if (k === 'Space' || k === 'Enter') {
          if (d && !kbCharging) {
            kbCharging = true;
            kbHoldT = 0;
          } else if (!d && kbCharging) {
            const isPiercer = kbHoldT >= CHARGE_TIME;
            kbCharging = false;
            kbHoldT = 0;
            launchShot(isPiercer);
          }
        }
      },
      st: () => ({
        ammo,
        reloading: reloadT > 0,
        left: Math.max(0, need - cleared),
        need,
        score,
        shots,
        hits,
        wave: waveNum,
        boss: bossActive,
        charging: holding || kbCharging,
        combo,
        special: specialT > 0 ? specialType : null,
      }),
    };

    return g;
  }

  return Sling;
});
