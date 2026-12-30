'use strict';
MINI.register('sling', (M) => {
  const { RW, RH, pick, rnd, clamp, once, SPX, IT, snd, laterSfx, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, pxText, api } = M;

  const RAIL_L = 12;
  const RAIL_R = 168;
  const AB_MIN_X = 34;
  const AB_MAX_X = 146;
  const CHARGE_TIME = 0.35;
  const RELOAD_TIME = 0.38;
  const HIVE_TIME = 3.4;
  const HIT_R = 14;
  const MAX_AMMO = 6;
  const PROJ_SPEED = 390;
  const PIERCE_SPEED = 470;

  const BIOMES = [
    { // 0: Jungle Canopy Fair
      name: 'CANOPY',
      sky: ['#1e6fc4', '#3896e4', '#5eb8f2', '#94dcf8', '#c6f0e4', '#e8f8d8', '#fff4cc'],
      far: '#3c7a6c', farRim: '#76c0a2',
      mid: '#265c42', midRim: '#4ea85e',
      foliage: '#1a442a', foliageMid: '#2a6838', foliageHi: '#58b44c',
      woodTop: '#c48648', woodMid: '#8c5428', woodHi: '#ecb876', woodSh: '#4c2c16',
      lantern: '#ffd258', awningA: '#e0443c', awningB: '#fff2d0',
      arch: '#687664', archHi: '#9ca894',
      rayCol: '#fff4cc', rayAlpha: 0.08,
    },
    { // 1: Sunset Tiki Pier
      name: 'SUNSET',
      sky: ['#4a2468', '#8a346e', '#ca525e', '#ea7c48', '#f8b252', '#fcd884', '#fff0b8'],
      far: '#623254', farRim: '#d07468',
      mid: '#44263a', midRim: '#984e52',
      foliage: '#2c1e28', foliageMid: '#4c3030', foliageHi: '#96563c',
      woodTop: '#a46438', woodMid: '#724022', woodHi: '#da945c', woodSh: '#3a1e12',
      lantern: '#ffaa44', awningA: '#c83448', awningB: '#ffe2a4',
      arch: '#5c3c46', archHi: '#a46c64',
      rayCol: '#ffd28a', rayAlpha: 0.07,
    },
    { // 2: Waterfall Shrine Range
      name: 'SHRINE',
      sky: ['#164c6e', '#247292', '#3a9eb4', '#6ec6cf', '#a6e4e0', '#d6f6ec', '#f0fff4'],
      far: '#346674', farRim: '#7cb8c0',
      mid: '#225056', midRim: '#4a8e8a',
      foliage: '#163834', foliageMid: '#265c50', foliageHi: '#4ea088',
      woodTop: '#9c7858', woodMid: '#6e523a', woodHi: '#cab08e', woodSh: '#382a1e',
      lantern: '#88f4ff', awningA: '#2c82a8', awningB: '#e8fcff',
      arch: '#5a6a72', archHi: '#9ab0b8',
      rayCol: '#b8f8ff', rayAlpha: 0.07,
    },
    { // 3: Starlight Firefly Carnival
      name: 'STARLIGHT',
      sky: ['#121638', '#1c2454', '#2c3474', '#443e88', '#684c8e', '#94628c', '#c88c98'],
      far: '#22244c', farRim: '#585c94',
      mid: '#1a243e', midRim: '#3c5474',
      foliage: '#12202c', foliageMid: '#1e3842', foliageHi: '#3c726c',
      woodTop: '#765048', woodMid: '#503432', woodHi: '#aa7c6c', woodSh: '#28181c',
      lantern: '#ffe074', awningA: '#7a389e', awningB: '#ffd868',
      arch: '#383656', archHi: '#6c6896',
      rayCol: '#ffd880', rayAlpha: 0.04,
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

  // ---------- Cached Background & Architectural Tiles ----------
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
        if (midCol && h > 8) P.vl(x, ty + 2, Math.min(h - 2, Math.floor(h * 0.48)), midCol);
        if (rimCol) P.p(x, ty, rimCol);
      }
    }
  }

  function drawTempleArch(P, cx, baseY, w, h, col, hiCol) {
    const hw = Math.floor(w / 2);
    const out = '#24181e';
    // Stepped Mayan lintel roof
    P.r(cx - hw - 4, baseY - h, w + 8, 5, out);
    P.r(cx - hw - 3, baseY - h + 1, w + 6, 3, col);
    P.hl(cx - hw - 3, baseY - h + 1, w + 6, hiCol);
    P.r(cx - hw - 2, baseY - h - 4, w + 4, 4, out);
    P.r(cx - hw - 1, baseY - h - 3, w + 2, 2, col);
    P.hl(cx - hw - 1, baseY - h - 3, w + 2, hiCol);
    // Left & right carved pillars
    for (const px of [cx - hw, cx + hw - 6]) {
      P.r(px, baseY - h + 4, 6, h - 4, out);
      P.r(px + 1, baseY - h + 4, 4, h - 4, col);
      P.vl(px + 1, baseY - h + 4, h - 4, hiCol);
      for (let yy = baseY - h + 10; yy < baseY - 4; yy += 12) {
        P.hl(px + 1, yy, 4, out);
      }
    }
  }

  function drawLeafCluster(P, cx, cy, rx, ry, dark, mid, hi) {
    P.ell(cx, cy, rx, ry, dark);
    P.ell(cx - 1, cy - 1, Math.max(1, rx - 2), Math.max(1, ry - 2), mid);
    P.ell(cx - 2, cy - 2, Math.max(1, Math.floor(rx * 0.5)), Math.max(1, Math.floor(ry * 0.45)), hi);
  }

  function bgGallery(ch, biome, balcY) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingBg_v3_' + ch + '_' + b, () => tile(RW, ch, (P, x) => {
      // Sunlit sky band covering upper & midground
      mgSkyBand(P, 0, balcY + 12, B.sky);

      // Sun / Moon & Stars
      if (b === 0) {
        x.globalAlpha = 0.25; P.circ(138, 76, 22, '#fff8d4'); x.globalAlpha = 1;
        P.circ(138, 76, 12, '#ffe474'); P.circ(135, 73, 5, '#fffce6');
      } else if (b === 1) {
        x.globalAlpha = 0.28; P.circ(90, 128, 28, '#ffd28a'); x.globalAlpha = 1;
        P.circ(90, 128, 16, '#ffb85c'); P.circ(87, 124, 8, '#fff2b0');
      } else if (b === 2) {
        x.globalAlpha = 0.22; P.circ(90, 74, 24, '#e6ffff'); x.globalAlpha = 1;
        P.circ(90, 74, 11, '#d8fcff'); P.circ(87, 71, 5, '#ffffff');
      } else {
        // Starlight twinkling stars & crescent moon
        for (let i = 0; i < 42; i++) {
          const sx = Math.floor(PX.hash(i, 1, 77) * RW);
          const sy = 14 + Math.floor(PX.hash(i, 2, 77) * (balcY - 60));
          P.p(sx, sy, i % 5 === 0 ? '#fff8d8' : i % 3 === 0 ? '#ffe0b0' : '#b8c4ff');
        }
        P.circ(36, 86, 10, '#fff0b8');
        P.circ(40, 84, 9, B.sky[1]);
      }

      // Distant temple arch silhouette in center-back
      drawTempleArch(P, 90, balcY, 86, Math.round(balcY * 0.56), B.arch, B.archHi);

      // Far hazy jungle ridges
      drawCurvedHills(P, -6, 98, balcY, 72, 0.7 + b, B.far, B.farRim, B.mid);
      drawCurvedHills(P, 82, 186, balcY, 82, 2.3 + b, B.far, B.farRim, B.mid);

      // Recessed wooden carnival booth wall behind target rails
      const wallCol = b === 3 ? '#1e2036' : b === 1 ? '#422430' : b === 2 ? '#1e3c42' : '#263a2a';
      const wallPlank = b === 3 ? '#2c2e48' : b === 1 ? '#58323c' : b === 2 ? '#2c5458' : '#344e36';
      const wallHi = b === 3 ? '#3c3e5e' : b === 1 ? '#6e4246' : b === 2 ? '#3e6c6e' : '#466844';
      // Back paneling only spans lower 65% behind rails so sunlit sky arches remain visible above!
      const backTop = Math.round(balcY * 0.44);
      P.r(10, backTop, RW - 20, balcY - backTop, wallCol);
      for (let py = backTop; py < balcY; py += 14) {
        P.hl(10, py, RW - 20, wallHi);
        P.r(10, py + 1, RW - 20, 6, wallPlank);
        P.hl(10, py + 13, RW - 20, '#18141a');
      }
      // Subtle vertical slat lines
      for (let px = 22; px < RW - 14; px += 20) {
        P.vl(px, backTop, balcY - backTop, '#18141a');
      }

      // Layered lush jungle canopy foliage framing left & right behind the rails
      for (let k = 0; k < 10; k++) {
        const fy = 68 + k * 24;
        if (fy > balcY) break;
        const off = (k % 2) * 5;
        drawLeafCluster(P, 8 + off, fy, 16, 11, B.foliage, B.foliageMid, B.foliageHi);
        drawLeafCluster(P, RW - 8 - off, fy, 16, 11, B.foliage, B.foliageMid, B.foliageHi);
      }

      // Extra bushy canopy garland just behind balcony parapet
      for (let fx = 14; fx <= RW - 14; fx += 18) {
        drawLeafCluster(P, fx, balcY - 4, 12, 8, B.foliage, B.foliageMid, B.foliageHi);
      }

      // Heavy carved bamboo side pillars framing the gallery
      for (const px of [0, RW - 8]) {
        P.r(px, 0, 8, ch, '#1c2a18');
        P.r(px + 1, 0, 6, ch, b === 3 ? '#3c6244' : '#4e8a38');
        P.r(px + 2, 0, 2, ch, b === 3 ? '#6ca468' : '#8cd45e');
        for (let ny = 18; ny < ch; ny += 28) {
          P.hl(px, ny, 8, '#1a2814');
          P.hl(px + 1, ny + 1, 6, '#a4e874');
        }
      }

      // Ground base beneath balcony
      P.r(0, balcY, RW, ch - balcY, B.woodSh);
    }));
  }

  function awningTile(biome, topY) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingAwning_v3_' + b + '_' + topY, () => tile(RW, topY + 14, (P) => {
      const out = '#241418';
      // Roof fascia above TOP_Y
      P.r(0, 0, RW, topY - 4, out);
      for (let sx = 0; sx < RW; sx += 18) {
        const col = (Math.floor(sx / 18) % 2 === 0) ? B.awningA : B.awningB;
        P.r(sx, 0, 18, topY - 4, col);
        P.vl(sx, 0, topY - 4, out);
      }
      // Scalloped hanging valance flaps
      for (let sx = 0; sx < RW; sx += 18) {
        const col = (Math.floor(sx / 18) % 2 === 0) ? B.awningA : B.awningB;
        P.r(sx, topY - 4, 18, 9, out);
        P.r(sx + 1, topY - 4, 16, 7, col);
        P.r(sx + 3, topY + 3, 12, 3, col);
        P.hl(sx + 3, topY + 6, 12, out);
        P.hl(sx + 1, topY - 4, 16, '#fff8e0');
      }
      // Carved wooden awning beam right along TOP_Y - 2
      P.r(0, topY - 7, RW, 5, out);
      P.r(0, topY - 6, RW, 3, B.woodMid);
      P.hl(0, topY - 6, RW, B.woodHi);
      for (let nx = 14; nx < RW; nx += 24) {
        P.p(nx, topY - 5, '#ffd858');
      }
    }));
  }

  function railTile(biome) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingRail_v3_' + b, () => tile(RW, 14, (P) => {
      const out = '#221416';
      // Back shadow bar
      P.r(RAIL_L - 2, 5, RAIL_R - RAIL_L + 4, 8, out);
      // Carved wooden track slot
      P.r(RAIL_L, 6, RAIL_R - RAIL_L, 5, B.woodSh);
      P.hl(RAIL_L, 7, RAIL_R - RAIL_L, '#180e10');
      // Front beveled wood plank rail
      P.r(RAIL_L - 2, 8, RAIL_R - RAIL_L + 4, 5, out);
      P.r(RAIL_L - 1, 9, RAIL_R - RAIL_L + 2, 3, B.woodMid);
      P.hl(RAIL_L - 1, 9, RAIL_R - RAIL_L + 2, B.woodHi);
      // Plank grain & nail rivets
      for (let x = RAIL_L + 6; x < RAIL_R - 4; x += 22) {
        P.vl(x, 9, 3, B.woodSh);
        P.p(x + 2, 10, '#ffd858');
        P.hl(x + 5, 10, 9, B.woodTop);
      }
      // Left & right brass mounting brackets
      for (const bx of [RAIL_L - 4, RAIL_R - 2]) {
        P.r(bx, 4, 6, 10, out);
        P.r(bx + 1, 5, 4, 8, '#c89228');
        P.vl(bx + 1, 5, 8, '#ffe078');
        P.p(bx + 2, 6, '#24161a');
        P.p(bx + 2, 11, '#24161a');
      }
    }));
  }

  function balconyTile(biome, deckH) {
    const b = biome % 4;
    const B = BIOMES[b];
    return once('slingBalc_v3_' + b + '_' + deckH, () => tile(RW, deckH, (P) => {
      const out = '#201214';
      // Parapet top rounded rail
      P.r(0, 0, RW, 11, out);
      P.r(0, 1, RW, 8, B.woodTop);
      P.hl(0, 1, RW, B.woodHi);
      P.hl(0, 3, RW, '#fff0c0');
      P.hl(0, 8, RW, B.woodSh);
      // Brass studs along parapet lip
      for (let x = 10; x < RW; x += 20) {
        P.r(x, 4, 2, 2, '#ffd858');
        P.p(x, 4, '#fffce0');
      }
      // Vertical decorative balusters behind deck
      P.r(0, 11, RW, 12, B.woodSh);
      for (let x = 6; x < RW; x += 14) {
        P.r(x, 11, 5, 12, out);
        P.r(x + 1, 11, 3, 12, B.woodMid);
        P.vl(x + 1, 11, 12, B.woodTop);
      }
      // Wooden gallery deck floor planks
      const floorY = 23;
      P.r(0, floorY, RW, deckH - floorY, out);
      for (let py = floorY + 1; py < deckH; py += 9) {
        P.r(0, py, RW, 8, py % 18 === floorY + 1 ? B.woodTop : B.woodMid);
        P.hl(0, py, RW, B.woodHi);
        P.hl(0, py + 7, RW, B.woodSh);
        for (let px = ((py - floorY) % 18 === 1 ? 16 : 6); px < RW; px += 28) {
          P.vl(px, py, 8, out);
          P.p(px + 2, py + 2, out);
          P.p(px + 2, py + 6, out);
        }
      }
      // Soft ambient edge shadow at bottom
      P.hl(0, deckH - 2, RW, out);
      P.hl(0, deckH - 1, RW, out);
    }));
  }

  // ---------- Cached 3D SPX Sprites ----------
  function slingSpr() {
    return once('slingFork_v3', () => SPX(20, 24, (a) => {
      const wood = a.mat('sfW', '#8a5228', 1, { spec: 0.35, rim: 0.25 });
      const vine = a.mat('sfV', '#4ea836', 2, { spec: 0.28, rim: 0.28 });
      const brass = a.mat('sfB', '#e0a838', 0, { spec: 0.75, rim: 0.3 });
      // Handle trunk (bottom anchor around x=10, y=22)
      a.tube([[10, 22, 2.2], [10, 14, 2.0]], IT, wood);
      // Curved Y forks (tips around x=4, y=4 and x=16, y=4)
      a.tube([[10, 14, 1.9], [6, 9, 1.6], [4, 4, 1.5]], IT, wood);
      a.tube([[10, 14, 1.9], [14, 9, 1.6], [16, 4, 1.5]], IT, wood);
      // Vine wrap at grip
      a.rbox(7, 14, 13, 17, 1, IT, vine);
      // Brass tip bands
      a.ell(4, 4.5, 1.4, 1.4, IT, brass);
      a.ell(16, 4.5, 1.4, 1.4, IT, brass);
    }, (d) => {
      d.px(9, 19, '#c88c52'); d.px(11, 19, '#4c2c14');
      d.px(4, 3, '#fff6b8'); d.px(16, 3, '#fff6b8');
      d.px(6, 14, '#8cf058');
    }));
  }

  function cocoSpr() {
    return once('slingCoco_v3', () => SPX(12, 12, (a) => {
      const shell = a.mat('coS', '#6e4226', 2, { spec: 0.32, rim: 0.28, bounce: 0.14 });
      a.ell(6, 6, 4.4, 4.2, IT, shell);
    }, (d) => {
      // Crisp rim light & 3 cute coconut eyes
      d.px(4, 3, '#b88258'); d.px(5, 3, '#c89468');
      d.px(3, 4, '#a47048');
      d.px(5, 6, '#28160c'); d.px(7, 6, '#28160c'); d.px(6, 8, '#28160c');
      d.px(4, 8, '#4a2a16');
    }));
  }

  function fireCocoSpr() {
    return once('slingFireCoco_v3', () => SPX(16, 16, (a) => {
      const outer = a.mat('fcO', '#ff6420', 0, { spec: 0.5, rim: 0.4 });
      const core = a.mat('fcC', '#ffe040', 0, { spec: 0.9, rim: 0.3 });
      a.ell(8, 8, 6.2, 6.0, IT, outer);
      a.ell(8, 8, 4.4, 4.2, IT, core);
    }, (d) => {
      d.px(6, 6, '#ffffff'); d.px(7, 5, '#fffce0');
      d.px(8, 8, '#fff8c8'); d.px(9, 7, '#ffaa20');
      d.px(4, 7, '#ff9828'); d.px(12, 8, '#ff9828');
    }));
  }

  function basketSpr() {
    return once('slingBasket_v3', () => SPX(28, 20, (a) => {
      const reed = a.mat('bkR', '#b88644', 1, { spec: 0.25, rim: 0.22 });
      const rim = a.mat('bkRim', '#d8a65c', 1, { spec: 0.32, rim: 0.28 });
      const cBr = a.mat('bkC', '#6a4024', 2, { spec: 0.35, rim: 0.25 });
      const cGr = a.mat('bkG', '#4e9c38', 2, { spec: 0.35, rim: 0.28 });
      // 3 crisp round coconuts peeking out (dark brown + green)
      a.ell(9, 7, 4.2, 4.0, IT, cBr);
      a.ell(19, 7, 4.2, 4.0, IT, cGr);
      a.ell(14, 5, 4.2, 4.0, IT, cBr);
      // Woven basket body
      a.poly([[2, 9], [26, 9], [23, 18], [5, 18]], IT, reed);
      a.rbox(1, 8, 27, 11, 1, IT, rim);
    }, (d) => {
      // Crosshatch weave lines
      for (let y = 12; y <= 16; y += 2) {
        d.hline(5, 23, y, '#785024');
      }
      for (let x = 7; x <= 21; x += 4) {
        d.px(x, 12, '#e2b672'); d.px(x + 1, 14, '#e2b672'); d.px(x, 16, '#e2b672');
      }
      // Coconut speculars
      d.px(8, 5, '#b88458'); d.px(13, 3, '#b88458'); d.px(18, 5, '#96e868');
    }));
  }

  function bullseyeSpr() {
    return once('slingBull_v3', () => SPX(24, 24, (a) => {
      const peg = a.mat('blP', '#704222', 1, { spec: 0.2 });
      const red = a.mat('blR', '#e83838', 1, { spec: 0.35, rim: 0.3 });
      const cream = a.mat('blC', '#fff6dc', 1, { spec: 0.3 });
      // Support peg into rail
      a.rbox(10, 16, 14, 23, 1, IT, peg);
      // Concentric round target face
      a.ell(12, 11, 8.6, 8.6, IT, red);
      a.ell(12, 11, 5.8, 5.8, IT, cream);
      a.ell(12, 11, 3.0, 3.0, IT, red);
    }, (d) => {
      // Golden center & crisp rim highlight
      d.px(12, 11, '#ffd838'); d.px(11, 11, '#ffe878');
      d.px(7, 5, '#ff8a8a'); d.px(8, 5, '#ffffff');
    }));
  }

  function pinataSpr() {
    return once('slingPin_v3', () => SPX(24, 24, (a) => {
      const pk = a.mat('pnP', '#f04a7e', 2, { spec: 0.4, rim: 0.3 });
      const yl = a.mat('pnY', '#ffd238', 2, { spec: 0.45, rim: 0.3 });
      const tl = a.mat('pnT', '#38d49c', 2, { spec: 0.38, rim: 0.3 });
      a.poly([[12, 1], [15, 7], [9, 7]], IT, yl);
      a.poly([[2, 10], [8, 8], [8, 14]], IT, tl);
      a.poly([[22, 10], [16, 8], [16, 14]], IT, pk);
      a.ell(12, 12, 7.6, 7.2, IT, pk);
    }, (d) => {
      d.hline(6, 18, 9, '#ffd844');
      d.hline(5, 19, 11, '#3ee0a4');
      d.hline(6, 18, 13, '#58b8ff');
      d.hline(7, 17, 15, '#ff8844');
      d.px(12, 2, '#fff8dc'); d.px(9, 9, '#fffce8');
    }));
  }

  function tikiSpr(cracked) {
    return once('slingTiki_v3_' + (cracked ? 'c' : 'f'), () => SPX(24, 26, (a) => {
      const wd = a.mat('tkW', cracked ? '#8a5c44' : '#7a5846', 1, { spec: 0.35, rim: 0.3 });
      const hi = a.mat('tkH', '#c89a64', 0, { spec: 0.45, rim: 0.3 });
      const cr = a.mat('tkC', '#e83838', 0, { spec: 0.4 });
      // Crown feathers
      a.poly([[6, 6], [9, 1], [12, 6]], IT, cr);
      a.poly([[12, 6], [15, 1], [18, 6]], IT, hi);
      // Heavy armored mask
      a.rbox(4, 6, 20, 22, 3, IT, wd);
      a.rbox(5, 11, 19, 14, 1, IT, hi);
    }, (d) => {
      // Fierce glowing eyes
      d.hline(7, 10, 12, cracked ? '#ff6420' : '#ffe048');
      d.hline(14, 17, 12, cracked ? '#ff6420' : '#ffe048');
      d.px(8, 12, '#241418'); d.px(15, 12, '#241418');
      // Grinning toothy mouth
      d.hline(7, 17, 18, '#241418');
      d.px(8, 18, '#fff4dc'); d.px(11, 18, '#fff4dc'); d.px(13, 18, '#fff4dc'); d.px(16, 18, '#fff4dc');
      if (cracked) {
        // Jagged bright crack lines
        d.px(12, 7, '#241418'); d.px(11, 9, '#241418'); d.px(13, 10, '#241418');
        d.px(12, 13, '#ffe088'); d.px(11, 15, '#241418'); d.px(13, 16, '#241418');
        d.px(12, 17, '#ffe088');
      }
    }));
  }

  function toucanSpr(fr) {
    return once('slingToucan_v3_' + fr, () => SPX(24, 18, (a) => {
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
    return once('slingBomb_v3', () => SPX(24, 26, (a) => {
      const red = a.mat('bmR', '#e02428', 0, { spec: 0.55, rim: 0.35 });
      const cap = a.mat('bmC', '#4c5868', 0, { spec: 0.6, rim: 0.3 });
      a.rbox(9, 4, 15, 8, 1, IT, cap);
      a.ell(12, 15, 8.2, 8.0, IT, red);
    }, (d) => {
      // Bright warning skull emblem
      d.hline(10, 14, 12, '#fff8e8');
      d.hline(9, 15, 13, '#fff8e8');
      d.hline(9, 15, 14, '#fff8e8');
      d.hline(10, 14, 15, '#fff8e8');
      d.hline(10, 14, 17, '#fff8e8');
      d.px(10, 14, '#241012'); d.px(14, 14, '#241012');
      d.px(12, 15, '#241012');
      // Glossy specular
      d.px(7, 10, '#ffb8b8'); d.px(8, 9, '#ffffff');
    }));
  }

  function hiveSpr() {
    return once('slingHive_v3', () => SPX(24, 24, (a) => {
      const wax = a.mat('hvW', '#e8a828', 1, { spec: 0.35, rim: 0.3 });
      const drk = a.mat('hvD', '#a46418', 1, { spec: 0.25 });
      a.ell(12, 7, 5.2, 3.6, IT, wax);
      a.ell(12, 11, 7.2, 4.0, IT, drk);
      a.ell(12, 15, 8.0, 4.2, IT, wax);
      a.ell(12, 19, 5.2, 3.2, IT, drk);
    }, (d) => {
      // Dark buzzing hole & angry eyes
      d.ell(12, 15, 2.2, 2.0, '#2a120a');
      d.hline(8, 10, 11, '#ff3020'); d.hline(14, 16, 11, '#ff3020');
      d.px(9, 11, '#fff080'); d.px(15, 11, '#fff080');
      d.px(8, 6, '#fff098');
    }));
  }

  function bossSpr() {
    return once('slingBoss_v3', () => SPX(40, 38, (a) => {
      const wood = a.mat('bsW', '#9c5228', 1, { spec: 0.3, rim: 0.25 });
      const iron = a.mat('bsI', '#4c586c', 0, { spec: 0.7, rim: 0.35 });
      const gold = a.mat('bsG', '#ffd238', 0, { spec: 0.8, rim: 0.3 });
      // Barrel boss hull
      a.ell(20, 21, 14.5, 14.0, IT, wood);
      // Heavy iron hoops
      a.rbox(6, 12, 34, 15, 1, IT, iron);
      a.rbox(6, 26, 34, 29, 1, IT, iron);
      // Pirate gold crown
      a.poly([[12, 9], [14, 2], [18, 7], [20, 1], [22, 7], [26, 2], [28, 9]], IT, gold);
    }, (d) => {
      // Stave lines
      for (let y = 9; y <= 33; y++) {
        d.px(14, y, '#582c14'); d.px(26, y, '#582c14');
      }
      // Big angry pirate skull face
      d.hline(16, 24, 17, '#fff6e0'); d.hline(15, 25, 18, '#fff6e0');
      d.hline(15, 25, 19, '#fff6e0'); d.hline(15, 25, 20, '#fff6e0');
      d.hline(16, 24, 21, '#fff6e0');
      d.px(17, 19, '#e02020'); d.px(23, 19, '#e02020');
      d.px(18, 22, '#241416'); d.px(20, 22, '#241416'); d.px(22, 22, '#241416');
      // Brass rivets
      for (const ry of [13, 27]) {
        d.px(10, ry, '#dce8f6'); d.px(20, ry, '#dce8f6'); d.px(30, ry, '#dce8f6');
      }
    }));
  }

  // ---------- Animated Scene Helpers ----------
  function drawWaterfalls(ctx, P, backTop, balcY, t) {
    for (const wx of [34, 134]) {
      const w = 12;
      const h = balcY - backTop;
      P.r(wx, backTop, w, h, '#2898b8');
      P.r(wx + 2, backTop, w - 4, h, '#6ce4f2');
      const off = Math.floor(t * 36) % 10;
      for (let yy = backTop + off; yy < balcY; yy += 10) {
        P.hl(wx + 2, yy, w - 4, '#d8fcff');
        P.hl(wx + 4, yy + 4, 4, '#ffffff');
      }
      // Splash mist at bottom
      const sw = 8 + Math.round(Math.sin(t * 9 + wx) * 2);
      mgDiffuse(ctx, wx + 6, balcY - 2, Math.round(sw + 4), 7, '#e8ffff', 0.35);
    }
  }

  function drawStringLanterns(ctx, P, topY, biome, t) {
    const B = BIOMES[biome % 4];
    const sag = 8;
    // Catenary string wire
    for (let x = 8; x <= RW - 8; x += 2) {
      const u = (x - 8) / (RW - 16);
      const y = topY + 2 + Math.round(Math.sin(u * Math.PI) * sag);
      P.p(x, y, '#28181c');
    }
    const pts = [26, 52, 78, 102, 128, 154];
    for (let i = 0; i < pts.length; i++) {
      const lx = pts[i];
      const u = (lx - 8) / (RW - 16);
      const ly = topY + 2 + Math.round(Math.sin(u * Math.PI) * sag);
      const sway = Math.round(Math.sin(t * 2.4 + i * 1.1) * 1);
      const flick = 0.85 + Math.sin(t * 7.2 + i * 2.1) * 0.12;
      const col = (biome === 3 && i % 2 === 1) ? '#ff84c8' : B.lantern;
      P.vl(lx, ly, 3, '#28181c');
      P.r(lx + sway - 2, ly + 3, 5, 5, '#241418');
      P.r(lx + sway - 1, ly + 4, 3, 3, col);
      P.p(lx + sway, ly + 4, '#ffffff');
      mgDiffuse(ctx, lx + sway, ly + 5, 14, 14, col, 0.20 * flick);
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

  function drawReticle(ctx, P, rx, ry, isPiercer, chargeFrac, t) {
    const x = Math.round(rx), y = Math.round(ry);
    const pulse = Math.round(Math.sin(t * 10) * 1);
    const r = (isPiercer ? 8 : 9) - pulse;
    const col = isPiercer ? '#fff8a0' : chargeFrac > 0.15 ? '#ffd238' : '#ffe878';
    const out = '#241416';

    if (isPiercer) {
      mgDiffuse(ctx, x, y, 16, 16, '#ffa828', 0.30);
    }
    // Crisp 4-corner bracket reticle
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
    // Center dot
    P.r(x - 1, y - 1, 3, 3, out);
    P.p(x, y, isPiercer ? '#ff6420' : '#ffffff');

    // Charge ring when holding >= 0.08s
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

  function Sling() {
    let targets, projs, debris, flashes;
    let ammo, reloadT, score, shots, hits, cleared, need, waveNum;
    let abX, abVx, stride, abHopY, abHopV, opSq, recoilT;
    let retX, retY, holding, holdT, kbCharging, kbHoldT, kbDirs;
    let mood, moodT, tipT, railBoostT, railBoostIdx, demoMode;
    let bossActive, spawnT, hazardCd;

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chRef = () => (tall && typeof cv !== 'undefined' && cv ? cv.height : RH);
    const topYRef = () => (tall ? 58 : 42);
    const railYsRef = () => (tall ? [102, 162, 222] : [88, 136, 184]);
    const balcYRef = () => (tall ? chRef() - 96 : 254);
    const abYRef = () => (tall ? chRef() - 54 : 306);

    function clearTip() {
      if (tipT > 0) { tipT = 0; tip(null); }
    }

    function updateReticleFromPointer(x, y) {
      const balcY = balcYRef();
      const topY = topYRef();
      const ry = y > balcY - 30 ? y - 32 : y;
      retX = clamp(x, 14, 166);
      retY = clamp(ry, topY + 10, balcY - 10);
    }

    function spawnDebris(x, y, kind) {
      const count = kind === 'pinata' ? 14 : kind === 'boss' ? 16 : kind === 'bomb' ? 12 : 8;
      const cols = kind === 'pinata' ? ['#ff4a7e', '#ffd238', '#38d49c', '#58b8ff', '#fff8dc']
        : kind === 'tiki' ? ['#c89a64', '#7a5846', '#ff6420', '#ffe048']
        : kind === 'toucan' ? ['#ffd238', '#2c263e', '#ff7c24', '#fff8dc']
        : kind === 'bomb' ? ['#ff3828', '#ff9820', '#ffe066', '#241416']
        : kind === 'hive' ? ['#ffd238', '#a46418', '#fff4b0', '#ff6420']
        : kind === 'boss' ? ['#ffd238', '#9c5228', '#dce8f6', '#ff6420']
        : ['#e83838', '#fff6dc', '#ffd838', '#8c5428'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + rnd(-0.25, 0.25);
        const spd = rnd(38, 110);
        debris.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rnd(16, 44),
          w: (i % 3 === 0) ? 3 : 2,
          h: (kind === 'pinata' && i % 2 === 0) ? 3 : 2,
          c: cols[i % cols.length],
          life: rnd(0.36, 0.72),
        });
      }
    }

    function makeTarget(kind, railIdx, x, vx) {
      const ry = railYsRef()[railIdx];
      return {
        id: Math.floor(rnd(100, 99999)),
        kind, railIdx, x, y: ry - 10, baseY: ry - 10,
        vx, hp: kind === 'tiki' ? 2 : kind === 'boss' ? 6 : 1,
        maxHp: kind === 'tiki' ? 2 : kind === 'boss' ? 6 : 1,
        shieldPhase: rnd(0, 6.28),
        bobPhase: rnd(0, 6.28),
        hiveT: 0,
        slimed: false,
        alive: true,
        hitT: 0,
      };
    }

    function spawnWave(L) {
      waveNum = L;
      const e = easeOf('sling');
      targets = [];
      bossActive = (L >= 3 && L % 3 === 0);
      need = bossActive ? 6 : Math.min(14, 5 + L * 2);
      cleared = 0;
      spawnT = 0;
      hazardCd = Math.max(2.2, 4.0 - L * 0.25);
      railBoostT = 0;

      const baseSpd = (26 + Math.min(36, L * 4)) * (1 - e * 0.55);
      const railYs = railYsRef();

      if (bossActive) {
        // Giant Pirate Tiki Barrel Boss on top rail
        const b = makeTarget('boss', 0, 90, baseSpd * 0.9);
        b.hp = 6 + Math.floor(L / 3) * 2;
        b.maxHp = b.hp;
        b.y = railYs[0] - 14;
        b.baseY = b.y;
        targets.push(b);
      } else {
        // Populate top rail with toucan or bullseyes
        targets.push(makeTarget('toucan', 0, 46, baseSpd * 1.35));
        targets.push(makeTarget('bullseye', 0, 128, baseSpd * 0.95));
      }

      // Middle rail
      targets.push(makeTarget(L >= 2 ? 'tiki' : 'bullseye', 1, 60, -baseSpd * 1.0));
      targets.push(makeTarget('pinata', 1, 130, -baseSpd * 1.0));

      // Bottom rail
      targets.push(makeTarget('bullseye', 2, 44, baseSpd * 0.85));
      targets.push(makeTarget('bullseye', 2, 118, baseSpd * 0.85));

      ammo = MAX_AMMO;
      reloadT = 0;
      api.prog(0);
    }

    function replenishTargets() {
      if (demoMode) return;
      const e = easeOf('sling');
      const L = api.level;
      const baseSpd = (28 + Math.min(38, L * 4)) * (1 - e * 0.55);
      const aliveScoreables = targets.filter((t) => t.alive && t.kind !== 'bomb' && t.kind !== 'hive');
      const aliveHazards = targets.filter((t) => t.alive && (t.kind === 'bomb' || t.kind === 'hive'));

      if (aliveScoreables.length < (bossActive ? 2 : 5)) {
        const railIdx = bossActive ? (Math.random() < 0.5 ? 1 : 2) : Math.floor(rnd(0, 3));
        const dir = railIdx % 2 === 1 ? -1 : 1;
        const sx = dir > 0 ? RAIL_L - 4 : RAIL_R + 4;
        let kind = 'bullseye';
        const r = Math.random();
        if (railIdx === 0 && r < 0.35) kind = 'toucan';
        else if (r < 0.25) kind = 'pinata';
        else if (L >= 2 && r < 0.52) kind = 'tiki';
        const spd = baseSpd * (kind === 'toucan' ? 1.4 : kind === 'tiki' ? 0.92 : 1.0);
        targets.push(makeTarget(kind, railIdx, sx, dir * spd));
      }

      if (hazardCd <= 0 && aliveHazards.length < (L >= 4 ? 2 : 1)) {
        const railIdx = Math.floor(rnd(0, 3));
        if (!(bossActive && railIdx === 0)) {
          const dir = railIdx % 2 === 1 ? -1 : 1;
          const sx = dir > 0 ? RAIL_L + 4 : RAIL_R - 4;
          const isHive = L >= 2 && Math.random() < 0.45;
          targets.push(makeTarget(isHive ? 'hive' : 'bomb', railIdx, sx, dir * baseSpd * (isHive ? 0.55 : 0.78)));
          hazardCd = Math.max(2.6, 5.2 - L * 0.22);
        }
      }
    }

    function launchShot(isPiercer) {
      if (ammo <= 0 || reloadT > 0) return;
      clearTip();
      const abY = abYRef();
      const ox = Math.round(abX - 6);
      const oy = Math.round(abY - 34);
      let dx = retX - ox;
      let dy = retY - oy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const spd = isPiercer ? PIERCE_SPEED : PROJ_SPEED;
      dx = (dx / dist) * spd;
      dy = (dy / dist) * spd;

      projs.push({
        x: ox, y: oy, vx: dx, vy: dy,
        piercer: isPiercer,
        pierceLeft: isPiercer ? 3 : 1,
        hits: 0,
        hitIds: [],
        trail: [],
        spin: 0,
        alive: true,
      });

      ammo--;
      shots++;
      if (ammo <= 0) reloadT = RELOAD_TIME;
      recoilT = 0.16;
      gSquish(opSq, 0.86, 1.16);
      api.dust(ox, oy, isPiercer ? '#ffe066' : '#e6d8bc', isPiercer ? 6 : 3);
      snd(isPiercer ? 'spring' : 'whoosh');
    }

    function spriteForTarget(tg) {
      if (tg.kind === 'bullseye') return bullseyeSpr();
      if (tg.kind === 'pinata') return pinataSpr();
      if (tg.kind === 'tiki') return tikiSpr(tg.hp <= 1);
      if (tg.kind === 'toucan') return toucanSpr(Math.floor(M.gT * 8 + tg.id) & 1);
      if (tg.kind === 'bomb') return bombSpr();
      if (tg.kind === 'hive') return hiveSpr();
      return bossSpr();
    }

    function onHitTarget(tg, pr) {
      if (pr.hitIds.indexOf(tg.id) >= 0) return;
      pr.hitIds.push(tg.id);

      const spr = spriteForTarget(tg);
      flashes.push({ img: spFlash(spr), x: tg.x, y: tg.y, t: 0.08, flip: tg.kind === 'toucan' && tg.vx < 0 });

      // Red Skull Bomb -> hurts Abibyan!
      if (tg.kind === 'bomb') {
        tg.alive = false;
        pr.alive = false;
        spawnDebris(tg.x, tg.y, 'bomb');
        api.shake(4.2);
        api.hitStop(0.05);
        api.ring(tg.x, tg.y, 4, 24, '#ff4430', 0.35, 0.9);
        api.popnum(tg.x, tg.y - 6, 'БОМБА!', '#ff5844', 0.75);
        snd('boom');
        mood = 'hurt';
        moodT = 0.65;
        if (api.hurt()) return;
        return;
      }

      // Check boss wooden shield block (unless piercer!)
      if (tg.kind === 'boss' && !pr.piercer) {
        const shX = tg.x + Math.sin(tg.shieldPhase) * 10;
        if (Math.abs(pr.x - shX) < 8) {
          pr.alive = false;
          api.dust(shX, tg.y + 4, '#c89a64', 4);
          api.popnum(shX, tg.y - 10, 'ЩИТ!', '#ffe088', 0.55);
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
        // Damaged armored target / boss
        api.hitStop(0.024);
        api.shake(2.0);
        api.dust(tg.x, tg.y, '#c89a64', 4);
        snd('clank');
        if (tg.kind === 'boss') {
          api.prog(clamp((tg.maxHp - tg.hp) / tg.maxHp, 0, 0.99));
        }
        return;
      }

      // Destroyed!
      tg.alive = false;
      hits++;
      cleared++;
      spawnDebris(tg.x, tg.y, tg.kind);

      let pts = 1;
      let label = '+1';
      let col = '#ffe066';

      if (tg.kind === 'pinata') {
        pts = 2; label = '+2'; col = '#ff7ad8';
        api.bonus(1, tg.x, tg.y - 10);
        api.stars(tg.x, tg.y, '#ffd238', 7);
      } else if (tg.kind === 'toucan') {
        pts = 3; label = 'ТУКАН! +3'; col = '#ffd238';
        api.bonus(2, tg.x, tg.y - 10);
        api.stars(tg.x, tg.y, '#fff6a0', 8);
      } else if (tg.kind === 'hive') {
        pts = 2; label = 'УЛЕЙ! +2'; col = '#ffaa38';
        api.bonus(1, tg.x, tg.y - 10);
      } else if (tg.kind === 'boss') {
        pts = 6; label = 'БОСС! +6'; col = '#fff8a0';
        api.bonus(4, tg.x, tg.y - 14);
        api.stars(tg.x, tg.y, '#ffd238', 12);
        bossActive = false;
        cleared = need;
      } else if (tg.kind === 'tiki') {
        pts = 2; label = '+2'; col = '#ffa858';
      }

      if (pr.piercer && pr.hits >= 2) {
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
      api.hitStop(pr.piercer ? 0.04 : 0.028);
      api.shake(tg.kind === 'boss' ? 4.5 : pr.piercer ? 3.2 : 2.2);
      api.ring(tg.x, tg.y, 4, tg.kind === 'boss' ? 30 : 20, col, 0.3, 0.85);
      api.popnum(tg.x, tg.y - 6, label, col, 0.65);
      snd(tg.kind === 'pinata' || tg.kind === 'toucan' || tg.kind === 'boss' ? 'coin' : 'crate');
      if (pr.piercer && pr.hits >= 2) laterSfx(45, 'spring');

      api.prog(clamp(cleared / need, 0, 1));
      if (cleared >= need && !api.over_ && !demoMode) {
        api.levelUp();
      }
    }

    const g = {
      snapY: 96,
      cheepsAnchor() {
        const alive = targets.find((t) => t.alive && t.kind !== 'bomb' && t.kind !== 'hive');
        if (alive) return { x: Math.round(alive.x), y: Math.round(alive.y) };
        return { x: 90, y: railYsRef()[1] - 10 };
      },
      cheepsApply(ev) {
        clearTip();
        const kind = (ev && ev.kind) || (Math.random() < 0.5 ? 'slime' : 'speed');
        if (kind === 'slime') {
          const t = targets.find((tg) => tg.alive && tg.kind !== 'bomb' && !tg.slimed);
          if (t) {
            t.slimed = true;
            api.stars(t.x, t.y, '#88ff44', 5);
            return { pawTarget: { x: Math.round(t.x), y: Math.round(t.y) } };
          }
        }
        railBoostIdx = Math.floor(rnd(0, 3));
        railBoostT = 4.0;
        const ry = railYsRef()[railBoostIdx];
        api.dust(90, ry, '#88ff44', 6);
        return { pawTarget: { x: 90, y: ry } };
      },
      init(L) {
        projs = [];
        debris = [];
        flashes = [];
        score = 0;
        shots = 0;
        hits = 0;
        cleared = 0;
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
        abX = 78;
        retX = 114;
        retY = ry[0] - 10;
        holding = true;
        holdT = 0.42;
        targets = [
          makeTarget('toucan', 0, 114, 24),
          makeTarget('bullseye', 0, 48, 18),
          makeTarget('pinata', 1, 96, -20),
          makeTarget('tiki', 1, 142, -18),
          makeTarget('bullseye', 2, 58, 22),
          makeTarget('bomb', 2, 128, 16),
        ];
        projs = [{
          x: 96, y: ry[1] - 16, vx: 120, vy: -320,
          piercer: true, pierceLeft: 2, hits: 1, hitIds: [],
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
        if (tipT > 0) { tipT -= dt; if (tipT <= 0) tip(null); }

        // Auto-reload
        if (reloadT > 0) {
          reloadT -= dt;
          if (reloadT <= 0) {
            ammo = MAX_AMMO;
            snd('click');
          }
        }

        // Joyful hop physics
        if (abHopY < 0 || abHopV < 0) {
          abHopV += 290 * dt;
          abHopY += abHopV * dt;
          if (abHopY >= 0) { abHopY = 0; abHopV = 0; }
        }

        // Keyboard reticle movement
        const kSpeed = 128;
        if (kbDirs.l) retX -= kSpeed * dt;
        if (kbDirs.r) retX += kSpeed * dt;
        if (kbDirs.u) retY -= kSpeed * dt;
        if (kbDirs.d) retY += kSpeed * dt;
        retX = clamp(retX, 14, 166);
        retY = clamp(retY, topYRef() + 10, balcYRef() - 10);

        // Charge timers
        if (holding) holdT += dt;
        if (kbCharging) kbHoldT += dt;

        // Smooth Abibyan X tracking toward reticle
        const targetAbX = clamp(retX, AB_MIN_X, AB_MAX_X);
        const dxAb = targetAbX - abX;
        const maxStep = 145;
        abVx = clamp(dxAb * 6.5, -maxStep, maxStep);
        abX += abVx * dt;
        if (Math.abs(abVx) > 6) stride += Math.abs(abVx) * dt * 0.14;

        // Hit-flash ghosts decay
        for (let i = flashes.length - 1; i >= 0; i--) {
          flashes[i].t -= dt;
          if (flashes[i].t <= 0) flashes.splice(i, 1);
        }

        // Debris physics
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.life -= dt;
          d.vy += 240 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.life <= 0 || d.y > chRef() + 12) debris.splice(i, 1);
        }

        // Replenish wave targets
        spawnT += dt;
        if (spawnT >= 0.45 && !api.over_) {
          spawnT = 0;
          replenishTargets();
        }

        // Fixed-timestep substeps for dt-invariant physics (60Hz / 120Hz)
        let rem = dt;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          // Update targets along rails
          for (let i = targets.length - 1; i >= 0; i--) {
            const tg = targets[i];
            if (!tg.alive) { targets.splice(i, 1); continue; }
            if (tg.hitT > 0) tg.hitT -= h;

            const boost = (railBoostT > 0 && tg.railIdx === railBoostIdx) ? 1.55 : 1.0;
            tg.x += tg.vx * boost * h;
            tg.bobPhase += h * (tg.kind === 'toucan' ? 5.6 : 2.6);
            tg.shieldPhase += h * 2.2;
            const amp = tg.kind === 'toucan' ? 4.5 : tg.kind === 'pinata' ? 2.5 : 0;
            tg.y = tg.baseY + Math.sin(tg.bobPhase) * amp;

            // Bounce on rails
            const pad = tg.kind === 'boss' ? 22 : 12;
            if (tg.x < RAIL_L + pad) { tg.x = RAIL_L + pad; tg.vx = Math.abs(tg.vx); }
            if (tg.x > RAIL_R - pad) { tg.x = RAIL_R - pad; tg.vx = -Math.abs(tg.vx); }

            // Wasp hive danger timer
            if (tg.kind === 'hive' && !demoMode) {
              tg.hiveT += h;
              if (tg.hiveT >= HIVE_TIME) {
                tg.alive = false;
                spawnDebris(tg.x, tg.y, 'hive');
                api.shake(3.8);
                api.popnum(tg.x, tg.y - 6, 'УКУС!', '#ff4838', 0.7);
                snd('cheeps_splat');
                mood = 'hurt';
                moodT = 0.65;
                if (api.hurt()) return;
              }
            }
          }

          // Update flying coconuts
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

            // Generous target collision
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

        // 1. Rich Sunlit Jungle Carnival Background
        ctx.drawImage(bgGallery(ch, biome, balcY), 0, 0);

        // Sunbeams / ambient sky glow
        if (biome === 0 || biome === 1) {
          drawSunRays(ctx, ch, M.gT, B.rayCol, B.rayAlpha);
        }
        if (biome === 2) {
          drawWaterfalls(ctx, P, Math.round(balcY * 0.44), balcY, M.gT);
        }
        if (biome === 3) {
          drawFireflies(ctx, P, topY, balcY, M.gT);
        }

        // 2. Three Carved Wooden Target Rails
        const rTile = railTile(biome);
        for (let i = 0; i < railYs.length; i++) {
          ctx.drawImage(rTile, 0, railYs[i] - 8);
          if (railBoostT > 0 && i === railBoostIdx) {
            P.hl(RAIL_L, railYs[i] + 1, RAIL_R - RAIL_L, '#88ff44');
          }
        }

        // 3. Wooden Carnival Awning Roof & Swaying String Lanterns
        ctx.drawImage(awningTile(biome, topY), 0, 0);
        drawStringLanterns(ctx, P, topY, biome, M.gT);

        // 4. Targets on Rails (with telegraph rings, shields & shadows)
        for (let i = 0; i < targets.length; i++) {
          const tg = targets[i];
          if (!tg.alive) continue;
          const tx = Math.round(tg.x);
          const ty = Math.round(tg.y);
          const spr = spriteForTarget(tg);

          // Grounded rail shadow
          P.shadow(tx, railYs[tg.railIdx] + 2, tg.kind === 'boss' ? 16 : 8, 2, 0.36);

          // Pulsing danger glow for Bomb
          if (tg.kind === 'bomb') {
            const p = 0.28 + Math.sin(M.gT * 14) * 0.14;
            mgDiffuse(ctx, tx, ty, 15, 15, '#ff3020', p);
            // Sparking fuse at top
            const spk = (Math.floor(M.gT * 16) & 1) === 0;
            P.p(tx, ty - 11, spk ? '#fffce0' : '#ff9820');
            P.p(tx + (spk ? 1 : -1), ty - 12, '#ff4828');
          }

          // Angry Hive telegraph ring (fills red over 3.4s)
          if (tg.kind === 'hive') {
            const frac = clamp(tg.hiveT / HIVE_TIME, 0, 1);
            const steps = 12;
            const filled = Math.round(frac * steps);
            for (let s = 0; s < filled; s++) {
              const ang = -Math.PI / 2 + (s / steps) * Math.PI * 2;
              const px = Math.round(tx + Math.cos(ang) * 14);
              const py = Math.round(ty + Math.sin(ang) * 14);
              P.r(px, py, 2, 2, '#241416');
              P.p(px, py, frac > 0.72 ? '#ff3020' : '#ffaa28');
            }
          }

          // Draw target sprite (flipped if toucan flies left)
          if (tg.kind === 'toucan' && tg.vx < 0) {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(-1, 1);
            ctx.drawImage(spr, -Math.floor(spr.width / 2), -Math.floor(spr.height / 2));
            ctx.restore();
          } else {
            ctx.drawImage(spr, tx - Math.floor(spr.width / 2), ty - Math.floor(spr.height / 2));
          }

          // Cheeps green slime overlay
          if (tg.slimed) {
            ctx.globalAlpha = 0.55;
            P.ell(tx, ty - 2, 7, 5, '#76e832');
            ctx.globalAlpha = 1;
          }

          // Moving wooden shield & HP bar for Pirate Barrel Boss
          if (tg.kind === 'boss') {
            const shX = Math.round(tx + Math.sin(tg.shieldPhase) * 10);
            P.r(shX - 6, ty - 3, 12, 13, '#241416');
            P.r(shX - 5, ty - 2, 10, 11, '#a46834');
            P.hl(shX - 5, ty - 2, 10, '#e0a868');
            P.r(shX - 1, ty + 1, 2, 5, '#ffd858');
            // Boss HP bar
            const bw = 28;
            const bx = tx - 14;
            const by = ty - 24;
            P.r(bx - 1, by - 1, bw + 2, 5, '#241416');
            P.r(bx, by, bw, 3, '#4c2024');
            P.r(bx, by, Math.max(1, Math.round(bw * (tg.hp / tg.maxHp))), 3, '#ff4838');
          }
        }

        // White hit-flash overlays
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

        // Flying confetti / wood / feather debris
        for (let i = 0; i < debris.length; i++) {
          const d = debris[i];
          ctx.globalAlpha = clamp(d.life / 0.3, 0, 1);
          P.r(Math.round(d.x), Math.round(d.y), d.w, d.h, d.c);
        }
        ctx.globalAlpha = 1;

        // 5. Flying Coconut Projectiles & Trails
        const cSpr = cocoSpr();
        const fSpr = fireCocoSpr();
        for (let i = 0; i < projs.length; i++) {
          const pr = projs[i];
          if (!pr.alive) continue;
          for (let j = 0; j < pr.trail.length; j++) {
            const tr = pr.trail[j];
            const big = j >= pr.trail.length - 2;
            P.r(Math.round(tr.x) - 1, Math.round(tr.y) - 1, big ? 3 : 2, big ? 3 : 2, pr.piercer ? '#ffe040' : '#fff0c8');
          }
          if (pr.piercer) {
            mgDiffuse(ctx, Math.round(pr.x), Math.round(pr.y), 14, 14, '#ff9820', 0.36);
            ctx.drawImage(fSpr, Math.round(pr.x - 8), Math.round(pr.y - 8));
          } else {
            ctx.drawImage(PX.rot90(cSpr, Math.floor(pr.spin) & 3), Math.round(pr.x - 6), Math.round(pr.y - 6));
          }
        }

        // 6. Bottom Carved Wooden Balcony Parapet & Ammo Basket
        ctx.drawImage(balconyTile(biome, deckH), 0, balcY);
        ctx.drawImage(basketSpr(), 8, balcY + 10);

        // 7. Physical Abibyan Slingshot Embodiment (s = 0.50)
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

        // Left arm physically holds wooden Y-fork slingshot up-forward
        p.armL = [Math.round(aimDir * 8 - 10), -64, 1];

        // Right arm pulls back along charge, snaps forward on recoil
        if (recoilT > 0) {
          p.armR = [-2, -66, 1];
        } else if (chargeFrac > 0.04) {
          p.armR = [
            Math.round(6 + chargeFrac * 10),
            Math.round(-54 + chargeFrac * 16),
            1,
          ];
        } else {
          p.armR = [6, -54, 1];
        }

        if (api.over_) {
          p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy';
        } else if (moodT > 0 && mood === 'hurt') {
          p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1;
        } else if (moodT > 0 && mood === 'hit') {
          p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1;
        } else if (chargeFrac > 0.1) {
          p.eyes = { mode: 'open', look: [aimDir >= 0 ? 1 : -1, -1], brow: 'angry' };
          p.ear = isPiercer ? -1 : 0;
        } else {
          p.eyes = { mode: 'open', look: [aimDir >= 0 ? 1 : -1, -1] };
        }

        const sprM = drawM(ctx, p, drawAx, drawAy, opSq);

        // Anchor wooden Y-fork slingshot to Abibyan's LEFT paw
        const gripX = Math.round(drawAx + (sprM.handL ? sprM.handL.x : -10));
        const gripY = Math.round(drawAy + (sprM.handL ? sprM.handL.y : -56));
        const pouchX = Math.round(drawAx + (sprM.handR ? sprM.handR.x : 8));
        const pouchY = Math.round(drawAy + (sprM.handR ? sprM.handR.y : -48));
        const forkLX = gripX - 6;
        const forkLY = gripY - 17;
        const forkRX = gripX + 6;
        const forkRY = gripY - 17;

        // Golden dotted aiming arc from slingshot pouch to reticle when charging or in demo
        if ((holding || kbCharging || demoMode) && !api.over_) {
          const steps = 8;
          for (let i = 1; i < steps; i++) {
            const u = i / steps;
            const ax0 = Math.round(pouchX + (retX - pouchX) * u);
            const ay0 = Math.round(pouchY + (retY - pouchY) * u - Math.sin(u * Math.PI) * 8);
            P.r(ax0 - 1, ay0 - 1, 3, 3, '#241416');
            P.p(ax0, ay0, isPiercer ? '#fff8a0' : '#ffd238');
          }
        }

        // Draw SPX carved Y-shaped wooden slingshot
        ctx.drawImage(slingSpr(), gripX - 10, gripY - 21);

        // Live taut rubber bands from both fork tips straight into right-hand pouch
        const vib = isPiercer ? Math.round(Math.sin(M.gT * 48)) : 0;
        const bOut = '#241416';
        const bCol = isPiercer ? '#ffe040' : chargeFrac > 0.3 ? '#ffa828' : '#7ae84c';
        P.line(forkLX, forkLY + 1, pouchX, pouchY + vib + 1, bOut);
        P.line(forkRX, forkRY + 1, pouchX, pouchY + vib + 1, bOut);
        P.line(forkLX, forkLY, pouchX, pouchY + vib, bCol);
        P.line(forkRX, forkRY, pouchX, pouchY + vib, bCol);

        // Coconut loaded inside leather pouch
        if (ammo > 0 && reloadT <= 0 && !api.over_) {
          if (isPiercer) {
            mgDiffuse(ctx, pouchX, pouchY + vib, 14, 14, '#ffa828', 0.42);
            ctx.drawImage(fSpr, pouchX - 8, pouchY + vib - 8);
          } else {
            ctx.drawImage(cSpr, pouchX - 6, pouchY + vib - 6);
          }
        }

        // Crisp skin paw-knuckle caps over slingshot grip & pouch
        for (const [kx, ky] of [[gripX, gripY], [pouchX, pouchY + vib]]) {
          P.r(kx - 2, ky - 2, 5, 4, '#2a1d20');
          P.r(kx - 1, ky - 1, 3, 2, '#e2c2a8');
          P.hl(kx - 1, ky + 1, 3, '#c99c80');
        }

        // 8. Golden Aiming Reticle
        drawReticle(ctx, P, retX, retY, isPiercer, chargeFrac, M.gT);

        // 9. Clean Deck Ammo Pips (below Abibyan's feet on carved deck)
        const pipY = Math.min(ch - 14, abY + 14);
        const startX = 90 - Math.floor((MAX_AMMO * 11) / 2);
        for (let i = 0; i < MAX_AMMO; i++) {
          const px = startX + i * 11;
          P.circ(px + 4, pipY + 4, 4, '#241416');
          if (i < ammo && reloadT <= 0) {
            P.circ(px + 4, pipY + 4, 3, '#7a4a2a');
            P.p(px + 3, pipY + 3, '#c89468');
          } else {
            P.circ(px + 4, pipY + 4, 3, '#3c2a24');
          }
        }

        // Reload pulse bar when auto-reloading
        if (reloadT > 0) {
          const rFrac = 1 - clamp(reloadT / RELOAD_TIME, 0, 1);
          P.r(startX, pipY + 10, MAX_AMMO * 11 - 2, 3, '#241416');
          P.r(startX + 1, pipY + 11, Math.round((MAX_AMMO * 11 - 4) * rFrac), 1, '#ffe066');
        }

        // Wave progress pips cleanly below the scalloped awning fringes
        const wpY = tall ? 74 : 26;
        const maxShow = Math.min(need, 12);
        for (let i = 0; i < maxShow; i++) {
          const wx = 12 + i * 6;
          P.r(wx, wpY, 4, 4, '#241416');
          P.r(wx + 1, wpY + 1, 2, 2, i < Math.floor((cleared / need) * maxShow) ? '#ffd238' : '#586274');
        }

        // Brief wave badge top-right
        pxText(P, 'В' + waveNum, RW - 12, wpY - 1, '#fff4d4', 'right', { out: '#241416' });
      },
      down(x, y) {
        clearTip();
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
      }),
    };

    return g;
  }

  return Sling;
});
