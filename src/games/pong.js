'use strict';
MINI.register('pong', (M) => {
  const { RW, RH, pick, rnd, clamp, once, SPX, IT, snd, tip, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // 5) Арканоид джунглей (pong) — 16-bit SNES/GBA jungle temple ricochet
  // across 4 sunlit biomes: Mayan Temple, Waterfall Shrine, Torch Sanctum,
  // Crystal Ruin. Drag X / A-D / Left-Right moves Abibyan behind the
  // carved bamboo shield. Tap / secondTap / Space / Up triggers Power-Pop.
  // =====================================================================
  const WALL_L = 12, WALL_R = RW - 12;
  const GRID_X = 15, COLS = 8, BW = 17, BH = 10, GAP = 2;
  const CELL_W = BW + GAP, CELL_H = BH + GAP;
  const TOP_Y = 62;
  const BALL_R = 4.0;
  const SHADOW_COL = 'rgba(16,12,24,0.38)';

  const BIOME_SKIES = [
    ['#1d4f44', '#266952', '#35845d', '#4fa068', '#80bd72', '#cde49c'], // Sunlit Mayan Temple
    ['#143850', '#1d526c', '#286e84', '#398e9c', '#63b4b8', '#a8ded8'], // Emerald Waterfall Shrine
    ['#30181e', '#502622', '#753826', '#a04f2a', '#c97638', '#ebb05c'], // Amber Torch Sanctum
    ['#171134', '#241a50', '#362674', '#4d3696', '#6b4cb6', '#946ed4'], // Amethyst Crystal Ruin
  ];
  const BIOME_STONE = [
    { d: '#2c2924', b: '#5a5547', hi: '#8e8870', sh: '#3e3a31', moss: '#46a444', mossHi: '#84e060', trim: '#d8b454', tileA: '#4e5d48', tileB: '#445240', mortar: '#2b3628', gem: '#3ee09c', med: '#d8b048', medHi: '#fff098', glow: '#ffaa44' },
    { d: '#1c2b32', b: '#3d5862', hi: '#6d949e', sh: '#283c44', moss: '#2ea898', mossHi: '#72ecda', trim: '#78c8d0', tileA: '#2e5862', tileB: '#264b54', mortar: '#18323a', gem: '#64f4e8', med: '#5cc8c0', medHi: '#d4fff8', glow: '#66e4ff' },
    { d: '#2b1614', b: '#5f3428', hi: '#965a44', sh: '#3d201a', moss: '#c86a2a', mossHi: '#f8b24c', trim: '#e8aa44', tileA: '#5a3626', tileB: '#4c2c1f', mortar: '#2d1812', gem: '#ff9638', med: '#e49838', medHi: '#ffe68c', glow: '#ff9c38' },
    { d: '#18122c', b: '#382c58', hi: '#685496', sh: '#241b3c', moss: '#46c8e0', mossHi: '#aaf6ff', trim: '#d878f0', tileA: '#2e2450', tileB: '#251d42', mortar: '#17112b', gem: '#d470ff', med: '#8c68e4', medHi: '#e4ccff', glow: '#78e8ff' },
  ];

  // White hit-flash cache matching space.js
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

  // Rich sunlit jungle temple courtyard background with flagstones, softly recessed bas-relief alcoves, Mayan sun-disc medallion & lower thumb plinth
  function bgPong(ch, biome, medY) {
    return once('bgPong_v5_' + ch + '_' + biome + '_' + medY, () => tile(RW, ch, (P) => {
      const b = biome % 4;
      const pal = BIOME_STONE[b];
      const isTall = ch > RH;
      const plinthY = isTall ? ch - 48 : ch - 14;
      mgSkyBand(P, 0, ch, BIOME_SKIES[b]);

      // Recessed sunlit courtyard flagstones across the whole playfield (NO empty void!)
      const fh = 12, fw = 18;
      for (let y = TOP_Y; y < plinthY; y += fh) {
        const row = Math.floor((y - TOP_Y) / fh);
        const off = (row & 1) ? 9 : 0;
        for (let x = WALL_L - 9; x < WALL_R; x += fw) {
          const sx = Math.max(WALL_L, x + off);
          const ex = Math.min(WALL_R, x + off + fw);
          const sw = ex - sx;
          if (sw <= 1) continue;
          const sh = Math.min(fh, plinthY - y);
          const h = PX.hash(x, y, b + 11);
          const base = h > 0.52 ? pal.tileA : pal.tileB;
          P.r(sx, y, sw, sh, base);
          // Warm mortar bevel
          P.hl(sx, y, sw, pal.mortar);
          P.vl(sx, y, sh, pal.mortar);
          if (sw > 3 && sh > 3) {
            P.hl(sx + 1, y + 1, sw - 2, pal.hi);
            P.r(sx + 1, y + 1, sw - 2, 1, base);
          }
          // Subtle speckled stone grain
          if (h > 0.80 && sw > 6 && sh > 6) {
            P.p(sx + 3, y + 4, pal.hi);
            P.p(sx + 4, y + 5, pal.mortar);
          }
          // Tiny moss tufts peeking from flagstone seams
          if (h < 0.14 && sw > 5) {
            P.r(sx + 1, y, 4, 2, pal.moss);
            P.p(sx + 2, y, pal.mossHi);
          }
        }
      }

      // Softly recessed Mayan bas-relief alcoves pushed back into temple wall depth
      const alcoveYs = isTall ? [TOP_Y + 56, TOP_Y + 148] : [TOP_Y + 52];
      for (let ai = 0; ai < alcoveYs.length; ai++) {
        const ay = alcoveYs[ai];
        const aw = 22, ah = 42;
        for (let side = 0; side < 2; side++) {
          const ax = side === 0 ? WALL_L + 10 : WALL_R - 10 - aw;
          const acx = ax + Math.round(aw / 2);
          // Subtle carved stone arch lip (blends cleanly into wall tone)
          P.r(ax - 1, ay + 6, aw + 2, ah - 6, pal.sh);
          P.r(ax + 1, ay + 3, aw - 2, 4, pal.sh);
          P.r(ax + 3, ay, aw - 6, 4, pal.sh);
          P.hl(ax + 3, ay, aw - 6, pal.b);
          P.hl(ax + 1, ay + 3, aw - 2, pal.tileA);
          // Shallow muted recess cavity (no dark void hole behind active playfield!)
          P.r(ax + 1, ay + 6, aw - 2, ah - 8, pal.tileB);
          P.r(ax + 3, ay + 4, aw - 6, 3, pal.tileB);
          P.r(ax + 5, ay + 2, aw - 10, 2, pal.sh);
          // Soft top underside bevel
          P.hl(ax + 5, ay + 2, aw - 10, pal.mortar);
          // Muted inner stone plinth ledge
          P.r(ax + 1, ay + ah - 5, aw - 2, 3, pal.tileA);
          P.hl(ax + 1, ay + ah - 5, aw - 2, pal.b);
          // Low-contrast carved glyph bas-relief (zero white/gem pop!)
          P.r(acx - 4, ay + 13, 8, 18, pal.sh);
          P.r(acx - 2, ay + 18, 4, 8, pal.tileA);
          P.r(acx - 3, ay + 20, 6, 4, pal.tileB);
          P.hl(acx - 3, ay + 14, 6, pal.b);
          // Subtle corner notch accents
          P.p(acx - 3, ay + 16, pal.b); P.p(acx + 2, ay + 16, pal.b);
          P.p(acx - 3, ay + 27, pal.b); P.p(acx + 2, ay + 27, pal.b);
          // Delicate moss sprig on outer arch shoulder
          if (PX.hash(side, ay, b + 5) > 0.35) {
            P.r(ax + (side === 0 ? 2 : aw - 6), ay + 3, 4, 1, pal.moss);
          }
        }
      }

      // Soft central sunlight courtyard brightening
      const cx = 90;
      const gR = 68;
      for (let r = gR; r > 12; r -= 14) {
        P.circ(cx, medY, r, b === 3 ? 'rgba(130,90,230,0.06)' : b === 1 ? 'rgba(110,230,220,0.06)' : 'rgba(255,232,150,0.06)');
      }

      // Inlaid Golden Mayan Sun-Disc Floor Medallion centered in mid-courtyard
      P.circ(cx, medY, 39, pal.mortar);
      P.circ(cx, medY, 37, pal.sh);
      P.circ(cx, medY, 34, pal.med);
      P.circ(cx, medY, 31, pal.tileB);
      // 8 radiating sun-rays around the medallion ring
      for (let a = 0; a < 8; a++) {
        const ang = a * Math.PI / 4;
        const rx = cx + Math.round(Math.cos(ang) * 28);
        const ry = medY + Math.round(Math.sin(ang) * 28);
        P.r(rx - 2, ry - 2, 5, 5, pal.mortar);
        P.r(rx - 1, ry - 1, 3, 3, pal.med);
        P.p(rx - 1, ry - 1, pal.medHi);
        // Connecting spoke
        const sx0 = cx + Math.round(Math.cos(ang) * 18);
        const sy0 = medY + Math.round(Math.sin(ang) * 18);
        P.line(sx0, sy0, rx, ry, pal.med);
      }
      // Inner carved rings & jade core
      P.circ(cx, medY, 21, pal.mortar);
      P.circ(cx, medY, 19, pal.med);
      P.circ(cx, medY, 16, pal.tileA);
      P.circ(cx, medY, 10, pal.med);
      P.circ(cx, medY, 7, pal.gem);
      P.p(cx - 2, medY - 2, '#ffffff');
      P.p(cx - 1, medY - 2, '#e8fff8');
      // Subtle diagonal sun-carving notches
      P.r(cx - 1, medY - 15, 2, 3, pal.medHi);
      P.r(cx - 1, medY + 12, 2, 3, pal.med);
      P.r(cx - 15, medY - 1, 3, 2, pal.medHi);
      P.r(cx + 12, medY - 1, 3, 2, pal.med);

      // Biome-specific static architecture in the courtyard
      if (b === 1) {
        // Twin carved waterfall stone spouts
        const spouts = [38, 142];
        for (let i = 0; i < spouts.length; i++) {
          const sx = spouts[i];
          P.r(sx - 8, TOP_Y - 2, 16, plinthY - TOP_Y + 2, '#1a4254');
          P.r(sx - 5, TOP_Y - 2, 10, plinthY - TOP_Y + 2, '#23596e');
          P.r(sx - 11, TOP_Y - 4, 22, 8, pal.d);
          P.r(sx - 10, TOP_Y - 3, 20, 6, pal.b);
          P.hl(sx - 10, TOP_Y - 3, 20, pal.hi);
          // Splash basin foam lip
          P.ell(sx, plinthY - 1, 12, 4, '#246c84');
          P.ell(sx, plinthY - 2, 8, 2, '#a8f6ff');
        }
      } else if (b === 3) {
        // Glowing Amethyst & Cyan crystal clusters along courtyard flanks
        const clusters = [
          [24, TOP_Y + 62, '#44d0e8', '#b8faff'],
          [154, TOP_Y + 54, '#d064e8', '#f6b8ff'],
          [28, plinthY - 62, '#c860e0', '#f4b0ff'],
          [150, plinthY - 72, '#3cc4e0', '#a4f4ff'],
        ];
        for (let i = 0; i < clusters.length; i++) {
          const [kx, ky, c1, c2] = clusters[i];
          P.r(kx - 2, ky - 11, 5, 14, '#18102c');
          P.r(kx - 1, ky - 10, 3, 12, c1); P.r(kx, ky - 9, 1, 9, c2);
          P.r(kx - 5, ky - 4, 3, 7, c1); P.p(kx - 4, ky - 3, c2);
          P.r(kx + 3, ky - 5, 3, 8, c1); P.p(kx + 4, ky - 4, c2);
        }
      }

      // Top temple lintel (clear boundary at TOP_Y)
      P.r(0, TOP_Y - 12, RW, 12, pal.d);
      P.r(0, TOP_Y - 11, RW, 9, pal.b);
      P.hl(0, TOP_Y - 11, RW, pal.hi);
      P.hl(0, TOP_Y - 3, RW, pal.sh);
      for (let x = 10; x < RW - 10; x += 18) {
        P.r(x, TOP_Y - 9, 10, 5, pal.sh);
        P.r(x + 2, TOP_Y - 8, 6, 3, pal.trim);
        P.p(x + 2, TOP_Y - 8, pal.medHi);
      }

      // Carved stone side pillars
      for (let side = 0; side < 2; side++) {
        const px0 = side === 0 ? 0 : WALL_R;
        P.r(px0, TOP_Y - 2, WALL_L, ch - TOP_Y + 2, pal.d);
        P.r(px0 + (side === 0 ? 1 : 2), TOP_Y, WALL_L - 3, ch - TOP_Y, pal.b);
        P.vl(px0 + (side === 0 ? WALL_L - 3 : 2), TOP_Y, ch - TOP_Y, pal.hi);
        P.vl(px0 + (side === 0 ? WALL_L - 1 : 0), TOP_Y, ch - TOP_Y, pal.d);
        for (let y = TOP_Y + 12; y < ch; y += 20) {
          P.hl(px0 + 1, y, WALL_L - 2, pal.d);
          P.hl(px0 + 1, y + 1, WALL_L - 2, pal.hi);
          if (PX.hash(side, y, 17) > 0.40) {
            P.r(px0 + (side === 0 ? 2 : 3), y - 2, 5, 3, pal.moss);
            P.p(px0 + (side === 0 ? 3 : 4), y - 2, pal.mossHi);
          }
        }
      }

      // Bottom carved Mayan control plinth (ch - 48 on tall, ch - 14 on compact)
      const plinthH = ch - plinthY;
      P.r(WALL_L, plinthY, WALL_R - WALL_L, plinthH, pal.d);
      P.r(WALL_L, plinthY + 1, WALL_R - WALL_L, plinthH - 1, pal.sh);
      P.hl(WALL_L, plinthY + 1, WALL_R - WALL_L, pal.hi);
      P.hl(WALL_L, plinthY + 2, WALL_R - WALL_L, pal.trim);
      if (isTall) {
        // Decorative carved stone header blocks
        for (let x = WALL_L + 4; x < WALL_R - 4; x += 18) {
          P.r(x, plinthY + 4, 14, 5, pal.b);
          P.hl(x, plinthY + 4, 14, pal.hi);
          P.hl(x, plinthY + 8, 14, pal.mortar);
        }
        // Recessed dark carved thumb-slider track groove (leaves room for right rune button)
        const trkX = WALL_L + 4, trkW = WALL_R - WALL_L - 38, trkY = plinthY + 13, trkH = 17;
        P.r(trkX, trkY, trkW, trkH, pal.d);
        P.r(trkX + 1, trkY + 1, trkW - 2, trkH - 2, pal.mortar);
        P.hl(trkX + 1, trkY + 1, trkW - 2, '#141210');
        P.hl(trkX + 1, trkY + trkH - 1, trkW - 2, pal.hi);
        // Subtle recessed track rail line
        P.hl(trkX + 6, trkY + 8, trkW - 12, pal.sh);
        P.hl(trkX + 6, trkY + 9, trkW - 12, pal.d);
        // Carved left & right chevron markers hinting horizontal thumb glide
        const chevCol = pal.b;
        const chevHi = pal.hi;
        for (let i = 0; i < 3; i++) {
          const lx = trkX + 12 + i * 14;
          const rx = trkX + trkW - 14 - i * 14;
          for (let cyOff = -3; cyOff <= 3; cyOff++) {
            const dx = Math.abs(cyOff);
            P.p(lx + dx, trkY + 8 + cyOff, dx === 0 ? chevHi : chevCol);
            P.p(rx - dx, trkY + 8 + cyOff, dx === 0 ? chevHi : chevCol);
          }
        }
        // Subtle center diamond notch on track
        const trkMid = trkX + Math.round(trkW / 2);
        P.p(trkMid, trkY + 6, pal.trim);
        P.p(trkMid - 1, trkY + 8, pal.b); P.p(trkMid + 1, trkY + 8, pal.b);
        P.p(trkMid, trkY + 10, pal.trim);
        // Carved brass recess frame for right-end Power-Pop Rune Button
        const rbX = WALL_R - 31, rbY = plinthY + 6, rbW = 27, rbH = 32;
        P.r(rbX, rbY, rbW, rbH, pal.d);
        P.r(rbX + 1, rbY + 1, rbW - 2, rbH - 2, '#2a2016');
        P.hl(rbX + 1, rbY + 1, rbW - 2, pal.trim);
        P.hl(rbX + 1, rbY + rbH - 2, rbW - 2, pal.mortar);
        // Lower carved stone base apron below track groove
        for (let x = WALL_L + 4; x < rbX - 2; x += 22) {
          const aw = Math.min(18, rbX - 2 - x);
          if (aw <= 2) continue;
          P.r(x, plinthY + 34, aw, 9, pal.b);
          P.hl(x, plinthY + 34, aw, pal.hi);
          P.hl(x, plinthY + 42, aw, pal.d);
          if (aw >= 8 && PX.hash(x, plinthY, 23) > 0.65) {
            P.r(x + 2, plinthY + 33, 5, 2, pal.moss);
            P.p(x + 3, plinthY + 33, pal.mossHi);
          }
        }
      } else {
        for (let x = WALL_L + 4; x < WALL_R - 4; x += 18) {
          P.r(x, plinthY + 3, 14, 8, pal.b);
          P.hl(x, plinthY + 3, 14, pal.hi);
          P.hl(x, plinthY + 10, 14, pal.mortar);
        }
      }
    }));
  }

  // 3D SPX beveled temple brick sprites
  function brickSprite(type, hp) {
    return once('pgBr3d_' + type + '_' + hp, () => {
      if (type === 'wood') {
        return SPX(BW, BH, (a) => {
          a.rbox(0.5, 0.5, BW - 0.5, BH - 0.5, 1.5, IT, a.mat('bW', '#be7838', 1, { spec: 0.35 }));
        }, (d) => {
          d.hline(2, BW - 3, 1, '#f4c878');
          d.hline(2, BW - 3, BH - 2, '#6a3c1a');
          d.hline(1, BW - 2, 4, '#885024');
          d.px(4, 6, '#7a441e'); d.px(12, 2, '#7a441e'); d.px(10, 7, '#7a441e');
          // Brass corner studs
          d.px(2, 2, '#ffe89c'); d.px(BW - 3, 2, '#ffe89c');
          d.px(2, BH - 3, '#c89238'); d.px(BW - 3, BH - 3, '#c89238');
        });
      }
      if (type === 'stone') {
        return SPX(BW, BH, (a) => {
          a.rbox(0.5, 0.5, BW - 0.5, BH - 0.5, 1.5, IT, a.mat('bS', hp >= 2 ? '#5d8278' : '#4a645d', 2, { spec: 0.3 }));
        }, (d) => {
          d.hline(2, BW - 3, 1, '#a8d4c8');
          d.hline(2, BW - 3, BH - 2, '#2d443e');
          // Lush mossy patches on top edge
          d.hline(2, 6, 1, '#58c04e'); d.px(3, 1, '#a0f478'); d.px(4, 2, '#429a3e');
          d.hline(BW - 5, BW - 3, 2, '#4ca848');
          if (hp === 1) {
            // Crisp branching crack fissure with inner jade glow edge
            d.px(4, 1, '#1a2422'); d.px(5, 2, '#1a2422'); d.px(6, 3, '#1a2422');
            d.px(7, 4, '#1a2422'); d.px(8, 5, '#1a2422'); d.px(7, 6, '#1a2422');
            d.px(6, 7, '#1a2422'); d.px(5, 8, '#1a2422');
            // Right branch fissure
            d.px(9, 4, '#1a2422'); d.px(10, 5, '#1a2422'); d.px(11, 5, '#1a2422');
            d.px(12, 6, '#1a2422'); d.px(13, 7, '#1a2422');
            // Secondary upper twig
            d.px(10, 3, '#1a2422'); d.px(11, 2, '#1a2422');
            // Lit inner fissure rim
            d.px(6, 2, '#c8ffe8'); d.px(8, 4, '#b8ffe8');
            d.px(9, 5, '#84f4d4'); d.px(7, 5, '#d8fff4');
            d.px(11, 6, '#84f4d4'); d.px(6, 6, '#a0f8e0');
          }
        });
      }
      if (type === 'tnt') {
        return SPX(BW, BH, (a) => {
          a.rbox(0.5, 0.5, BW - 0.5, BH - 0.5, 1.8, IT, a.mat('bT', '#d63e30', 1, { spec: 0.45 }));
        }, (d) => {
          d.hline(2, BW - 3, 1, '#ff9878');
          d.hline(1, BW - 2, 3, '#381614');
          d.hline(1, BW - 2, BH - 3, '#381614');
          // Ember band / Tiki mark
          d.hline(5, 11, 4, '#2a1210'); d.hline(5, 11, 5, '#2a1210');
          d.px(6, 5, '#ffd23a'); d.px(7, 4, '#fff6a8'); d.px(8, 4, '#ffd23a'); d.px(9, 5, '#ffd23a'); d.px(10, 5, '#ff8824');
          // Fuse stub top-right
          d.px(BW - 3, 1, '#d8c498');
        });
      }
      // Gleaming Golden Banana Relief Block
      return SPX(BW, BH, (a) => {
        a.rbox(0.5, 0.5, BW - 0.5, BH - 0.5, 1.5, IT, a.mat('bG', '#f2b824', 2, { spec: 0.72, rim: 0.35 }));
      }, (d) => {
        d.hline(2, BW - 3, 1, '#fff8b8');
        d.hline(2, BW - 3, BH - 2, '#a46410');
        // Embossed banana relief in center
        d.px(5, 5, '#fff4a0'); d.px(6, 6, '#fff8d4'); d.px(7, 6, '#ffffff');
        d.px(8, 6, '#fff8d4'); d.px(9, 5, '#fff4a0'); d.px(10, 4, '#b87414');
        d.px(6, 4, '#b87414'); d.px(7, 4, '#b87414');
      });
    });
  }

  // Round glowing golden-jade ancient temple bumper SPX(18, 18)
  function bumperSpr() {
    return once('pgBump_v2', () => SPX(18, 18, (a) => {
      const gold = a.mat('bmG', '#e8b434', 2, { spec: 0.7, rim: 0.35 });
      const jade = a.mat('bmJ', '#2ec89c', 2, { spec: 0.8 });
      a.ell(9, 9, 8.2, 8.2, IT, gold);
      a.ell(9, 9, 5.4, 5.4, IT, jade);
    }, (d) => {
      d.px(7, 2, '#fff8b8'); d.px(8, 2, '#fff8b8'); d.px(9, 2, '#fff8b8');
      d.px(6, 6, '#d4fff4'); d.px(7, 6, '#ffffff'); d.px(8, 7, '#a8ffea');
      d.px(2, 9, '#a46e18'); d.px(15, 9, '#a46e18');
      d.px(9, 15, '#7e5210');
    }));
  }

  // Spinning 3D Coconut-Gold Orb SPX(11, 11) + PX.rot90 frames
  function ballSpr(kind, rot) {
    const base = once('pgBall_v2_' + kind, () => SPX(11, 11, (a) => {
      if (kind === 'fire') {
        a.ell(5.5, 5.5, 4.6, 4.6, IT, a.mat('blF', '#ff6420', 1, { spec: 0.75 }));
      } else if (kind === 'super') {
        a.ell(5.5, 5.5, 4.6, 4.6, IT, a.mat('blS', '#fff080', 2, { spec: 0.9 }));
      } else {
        a.ell(5.5, 5.5, 4.6, 4.6, IT, a.mat('blN', '#a86e34', 1, { spec: 0.65, rim: 0.35 }));
      }
    }, (d) => {
      if (kind === 'fire') {
        d.px(4, 3, '#fff8d4'); d.px(5, 3, '#ffffff'); d.px(3, 5, '#ffd248'); d.px(7, 6, '#ff2814');
      } else if (kind === 'super') {
        d.px(4, 3, '#ffffff'); d.px(5, 3, '#ffffff'); d.px(4, 4, '#fffce0'); d.px(6, 6, '#ffd23a');
      } else {
        // Golden meridian band + coconut eyes for visible spin!
        d.hline(2, 8, 5, '#ffd23a'); d.hline(3, 7, 4, '#fff0a0');
        d.px(3, 3, '#ffffff'); d.px(4, 3, '#fff8d4');
        d.px(6, 7, '#3a2210'); d.px(4, 7, '#3a2210');
      }
    }));
    return PX.rot90(base, rot & 3);
  }

  // Carved Bamboo & Gold Bumper-Shield SPX sprites
  function paddleSpr(w, style) {
    return once('pgPad_v2_' + w + '_' + style, () => SPX(w + 4, 10, (a) => {
      const col = style === 'pop' ? '#ffe066' : style === 'wide' ? '#46c870' : '#c8a446';
      const cap = a.mat('pdCap', '#e49c24', 2, { spec: 0.72 });
      a.rbox(2, 1, w + 2, 8.5, 3, IT, a.mat('pd_' + style, col, 1, { spec: 0.55, rim: 0.25 }));
      a.rbox(0.5, 1, 5.5, 8.5, 2, IT, cap);
      a.rbox(w - 1.5, 1, w + 3.5, 8.5, 2, IT, cap);
    }, (d) => {
      const hi = style === 'pop' ? '#ffffff' : style === 'wide' ? '#b8ffc8' : '#fff0a4';
      const sh = style === 'pop' ? '#c88c14' : style === 'wide' ? '#246c38' : '#785a1c';
      d.hline(6, w - 2, 2, hi);
      d.hline(6, w - 2, 7, sh);
      for (let nx = 10; nx < w - 4; nx += 10) {
        for (let y = 2; y <= 7; y++) d.px(nx, y, sh);
        d.px(nx + 1, 2, hi);
      }
      d.px(2, 2, '#fff8c8'); d.px(w, 2, '#fff8c8');
    }));
  }

  // Laser coconut blaster turret mounted on paddle tips
  function blasterSpr() {
    return once('pgBlast_v2', () => SPX(7, 9, (a) => {
      a.rbox(1, 0.5, 6, 8, 1.5, IT, a.mat('blst', '#687e92', 2, { spec: 0.65 }));
      a.rbox(2, 0.5, 5, 3, 1, IT, a.mat('blstT', '#4ae4ff', 2, { spec: 0.9 }));
    }, (d) => {
      d.px(3, 1, '#ffffff'); d.px(2, 4, '#d8f4ff');
    }));
  }

  // 3D SPX(16, 12) Power-Up Relics (6 total)
  function capSpr(kind) {
    return once('pgCap_v4_' + kind, () => SPX(16, 12, (a) => {
      const bg = kind === 'fire' ? '#d84824'
        : kind === 'wide' ? '#2a8ce0'
        : kind === 'laser' ? '#2a84d8'
        : kind === 'magnet' ? '#c87e1c'
        : kind === 'shield' ? '#42b8ff'
        : '#d89c20';
      a.rbox(0.5, 0.5, 15.5, 11.5, 3.2, IT, a.mat('cp_' + kind, bg, 2, { spec: 0.65, rim: 0.35 }));
    }, (d) => {
      d.hline(4, 11, 2, kind === 'shield' ? '#fff2a8' : '#fff8d4');
      if (kind === 'multi') {
        // 3 glowing golden orbs
        d.px(4, 6, '#fff8c8'); d.px(5, 6, '#ffffff'); d.px(4, 7, '#ffd23a'); d.px(5, 7, '#ffd23a');
        d.px(7, 4, '#ffffff'); d.px(8, 4, '#ffffff'); d.px(7, 5, '#ffd23a'); d.px(8, 5, '#ffd23a');
        d.px(10, 6, '#fff8c8'); d.px(11, 6, '#ffffff'); d.px(10, 7, '#ffd23a'); d.px(11, 7, '#ffd23a');
      } else if (kind === 'fire') {
        // Blazing pepper flame
        d.px(8, 3, '#fff8d4'); d.hline(6, 9, 4, '#ffffff');
        d.hline(5, 10, 5, '#ffd23a'); d.hline(5, 10, 6, '#ff9028');
        d.hline(6, 9, 7, '#ffd23a'); d.px(7, 8, '#fff8d4');
      } else if (kind === 'wide') {
        // Royal sapphire/cyan expanding wings
        d.hline(3, 12, 5, '#ffffff'); d.hline(4, 11, 6, '#78e4ff');
        d.px(3, 4, '#ffffff'); d.px(12, 4, '#ffffff');
        d.px(3, 6, '#78e4ff'); d.px(12, 6, '#78e4ff');
      } else if (kind === 'magnet') {
        // Golden vine horseshoe magnet
        d.px(4, 4, '#fff8c8'); d.px(5, 4, '#ffffff'); d.px(10, 4, '#ffffff'); d.px(11, 4, '#fff8c8');
        d.px(4, 5, '#ffd23a'); d.px(5, 5, '#ffe888'); d.px(10, 5, '#ffe888'); d.px(11, 5, '#ffd23a');
        d.px(4, 6, '#84e060'); d.px(5, 6, '#ffd23a'); d.px(10, 6, '#ffd23a'); d.px(11, 6, '#84e060');
        d.hline(5, 10, 7, '#ffe888'); d.hline(6, 9, 8, '#fff8d4');
      } else if (kind === 'shield') {
        // Sky-ice gold-rimmed barrier diamond
        d.hline(6, 9, 3, '#fff2a8');
        d.hline(5, 10, 4, '#fff2a8'); d.hline(5, 10, 5, '#42b8ff');
        d.hline(6, 9, 6, '#fff2a8'); d.hline(7, 8, 7, '#ffffff');
        d.px(7, 4, '#ffffff'); d.px(8, 5, '#e8f8ff');
      } else {
        // Twin cyan coconut blaster beams
        d.px(5, 3, '#ffffff'); d.px(5, 4, '#9ef4ff'); d.px(5, 5, '#9ef4ff'); d.px(5, 6, '#ffffff');
        d.px(10, 3, '#ffffff'); d.px(10, 4, '#9ef4ff'); d.px(10, 5, '#9ef4ff'); d.px(10, 6, '#ffffff');
        d.hline(4, 6, 7, '#fff098'); d.hline(9, 11, 7, '#fff098');
      }
    }));
  }

  // Carved Mayan Totem Boss SPX(58, 46)
  function bossSpr(jawOpen) {
    return once('pgBoss_v2_' + (jawOpen ? 1 : 0), () => SPX(58, 46, (a) => {
      const stone = a.mat('bsSt', '#7e5a3c', 2, { spec: 0.3 });
      const gold = a.mat('bsGd', '#d8a438', 2, { spec: 0.65 });
      const jade = a.mat('bsJd', '#389c7e', 2, { spec: 0.45 });
      // Main carved totem mask
      a.rbox(5, 8, 53, 43, 4, IT, stone);
      // Cheek ear-flanges
      a.rbox(1, 14, 7, 30, 2, IT, gold);
      a.rbox(51, 14, 57, 30, 2, IT, gold);
      // Brow ridge & nose bridge
      a.rbox(10, 12, 48, 17, 1.5, IT, jade);
      a.rbox(25, 16, 33, 28, 2, IT, gold);
      // Recessed jaw area
      a.rbox(13, 30, 45, jawOpen ? 41 : 38, 1.5, IT, a.mat('bsDk', '#241210', 1));
    }, (d) => {
      d.hline(9, 48, 9, '#c89a6a');
      d.hline(12, 45, 13, '#7ce8c4');
      // Engraved forehead runes
      d.px(16, 10, '#ffe066'); d.px(29, 10, '#ffe066'); d.px(42, 10, '#ffe066');
      // Eye sockets
      for (let x = 11; x <= 22; x++) for (let y = 19; y <= 26; y++) d.px(x, y, '#1e0e0e');
      for (let x = 35; x <= 46; x++) for (let y = 19; y <= 26; y++) d.px(x, y, '#1e0e0e');
      // Teeth rows
      const ty = jawOpen ? 31 : 31;
      for (let tx = 15; tx <= 41; tx += 6) {
        d.hline(tx, tx + 3, ty, '#f4e8c8');
        d.hline(tx, tx + 3, ty + 1, '#d8c89e');
        if (jawOpen) {
          d.hline(tx, tx + 3, 38, '#f4e8c8');
          d.hline(tx, tx + 3, 39, '#d8c89e');
        }
      }
      // Ear studs
      d.px(3, 17, '#fff4a8'); d.px(54, 17, '#fff4a8');
      d.px(3, 26, '#48e8b8'); d.px(54, 26, '#48e8b8');
    }));
  }

  // Carved boss orbiting shield SPX(30, 9)
  function bossShieldSpr() {
    return once('pgBSh_v2', () => SPX(30, 9, (a) => {
      a.rbox(0.5, 0.5, 29.5, 8.5, 2, IT, a.mat('bsh', '#a86a30', 1, { spec: 0.45 }));
    }, (d) => {
      d.hline(3, 26, 2, '#f0bc68');
      d.hline(3, 26, 7, '#5a3214');
      d.px(4, 4, '#ffe89c'); d.px(14, 4, '#44e4b8'); d.px(25, 4, '#ffe89c');
    }));
  }

  // Flanking floating stone guardian mask SPX(16, 20)
  function bossMaskSpr() {
    return once('pgBMask_v1', () => SPX(16, 20, (a) => {
      const stone = a.mat('bmSt', '#6c523c', 2, { spec: 0.32 });
      const gold = a.mat('bmGd', '#d8a438', 2, { spec: 0.65 });
      const jade = a.mat('bmJd', '#389c7e', 2, { spec: 0.5 });
      a.rbox(2, 2, 14, 18, 2.5, IT, stone);
      a.rbox(0.5, 5, 3, 12, 1, IT, gold);
      a.rbox(13, 5, 15.5, 12, 1, IT, gold);
      a.rbox(3.5, 3, 12.5, 6, 1, IT, jade);
    }, (d) => {
      d.hline(4, 11, 4, '#92f0d2');
      d.px(7, 2, '#fff098'); d.px(8, 2, '#ffe066');
      d.hline(4, 6, 9, '#1e0e0e'); d.hline(4, 6, 10, '#1e0e0e');
      d.hline(9, 11, 9, '#1e0e0e'); d.hline(9, 11, 10, '#1e0e0e');
      d.hline(5, 10, 14, '#241210');
      d.px(6, 14, '#f4e8c8'); d.px(9, 14, '#f4e8c8');
      d.px(2, 7, '#fff4a8'); d.px(13, 7, '#fff4a8');
    }));
  }

  // Precomputed 8-spoke rune positions for central Mayan sun-mandala
  const MANDALA_RUNES = [];
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4;
    MANDALA_RUNES.push({
      dx: Math.round(Math.cos(ang) * 28),
      dy: Math.round(Math.sin(ang) * 28),
      ix: Math.round(Math.cos(ang) * 19),
      iy: Math.round(Math.sin(ang) * 19),
    });
  }

  function makePattern(L) {
    const out = [];
    const pat = (L - 1) % 8;
    const isBoss = (L % 3 === 0);
    if (isBoss) {
      const cells = [
        [0, 0, 'gold'], [7, 0, 'gold'],
        [0, 1, 'stone'], [7, 1, 'stone'],
        [0, 2, 'tnt'], [7, 2, 'tnt'],
        [1, 0, 'wood'], [6, 0, 'wood'],
      ];
      for (let i = 0; i < cells.length; i++) {
        const [c, r, t] = cells[i];
        out.push(mkBrick(c, r, t));
      }
      return out;
    }
    const FORMATIONS = [
      // 0: Pyramid
      [
        '...gg...',
        '..swws..',
        '.wtggtw.',
        'swwwwwws',
      ],
      // 1: Twin Pillars
      [
        'sg.ww.gs',
        'st.gg.ts',
        'sw.ww.ws',
        'sw....ws',
      ],
      // 2: Aztec Mask
      [
        'ssggggss',
        's.w..w.s',
        'swwttwws',
        '.swggws.',
      ],
      // 3: Diamond Vault
      [
        '...ss...',
        '..sggs..',
        '.stwwts.',
        '..swws..',
      ],
      // 4: TNT Chain Maze
      [
        'twsggswt',
        'w.twwt.w',
        'sw.tt.ws',
        'wwswwsww',
      ],
      // 5: Sliding Gate
      [
        'gswwwwsg',
        'wtw..wtw',
        'sw.gg.ws',
        '..wwww..',
      ],
      // 6: Fortress
      [
        's.sggs.s',
        'sswwwwss',
        'wtsssswt',
        'wwgwwgww',
      ],
      // 7: Jewel Crown
      [
        'g..gg..g',
        'swswwsws',
        'wtgttgtw',
        '.swwwws.',
      ],
    ];
    const rows = FORMATIONS[pat];
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = rows[r][c];
        if (!ch || ch === '.') continue;
        const type = ch === 's' ? 'stone' : ch === 't' ? 'tnt' : ch === 'g' ? 'gold' : 'wood';
        out.push(mkBrick(c, r, type));
      }
    }
    while (out.length > 26) out.pop();
    // On non-boss L >= 4, add 2 gently sliding jade bricks below the main formation
    if (L >= 4) {
      const mRow = rows.length;
      const m1 = mkBrick(1, mRow, 'stone');
      m1.vx = 22;
      m1.isMoving = true;
      m1.hp = 2;
      const m2 = mkBrick(6, mRow, 'stone');
      m2.vx = -22;
      m2.isMoving = true;
      m2.hp = 2;
      out.push(m1, m2);
    }
    return out;
  }

  function mkBrick(c, r, type) {
    return {
      c, r,
      x: GRID_X + c * CELL_W,
      y: TOP_Y + 12 + r * CELL_H,
      w: BW, h: BH,
      type,
      hp: type === 'stone' ? 2 : 1,
      maxHp: type === 'stone' ? 2 : 1,
      vx: 0,
      isMoving: false,
      slime: false, slimeT: 0,
      hitFlash: 0,
      popSq: mkSpring(),
    };
  }

  function Pong() {
    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const ch = tall ? cv.height : RH;
    const padY = tall ? ch - 94 : 264;
    const abY = padY + 44;
    const medY = Math.round((TOP_Y + 46 + padY) * 0.5);

    let level = 1, biome = 0;
    let px = 90, prevPx = 90, padVx = 0, stride = 0, basePw = 42, pw = 42, padDrag = false;
    let powerPop = 0, popCd = 0, popBuf = 0;
    let fireT = 0, wideT = 0, laserT = 0, laserCd = 0, magnetT = 0, shieldCharges = 0;
    let downX = 0, downY = 0, downT = 0, didDrag = false;
    let combo = 0, medGlow = 0;
    let noHitT = 0, hurtInv = 0;
    let mood = null, moodT = 0;
    let abSq = mkSpring(), padSq = mkSpring();
    let balls = [], bricks = [], bumpers = [], caps = [], pellets = [], bolts = [], chips = [], flies = [], embers = [];
    let padRipples = [], crescents = [], padHitT = 0, padLean = 0;
    let boss = null, bossDie = null;
    let bossRecoilX = 0, bossRecoilY = 0, bossBlinkT = 2.6, bossBeamParts = [];
    let keys = { l: false, r: false };
    let totalBricks = 1;
    let levelClearT = 0;
    let serveDelay = 0;
    let popFlash = 0;
    let cheepsSlimeT = 0;
    let slimeSlowT = 0;
    let cheepsModeIdx = 0;
    let bossHitFlash = 0;
    let footDustCd = 0, lastPadDir = 0;
    let tipShown = false, tipT = 0;

    function hideTip() {
      tipT = 0;
      if (tipShown) { tip(''); tipShown = false; }
    }

    function initAmbient() {
      flies = [];
      for (let i = 0; i < 10; i++) {
        flies.push({
          x: rnd(WALL_L + 8, WALL_R - 8),
          y: rnd(TOP_Y + 14, padY - 18),
          vx: rnd(-8, 8), vy: rnd(-6, 6),
          ph: rnd(0, 6.28),
        });
      }
      embers = [];
    }

    function initBumpers(L) {
      bumpers = [];
      if (L < 2) return;
      const by = tall ? Math.round(TOP_Y + 130) : 186;
      if (L % 2 === 0 && L % 3 !== 0) {
        // Twin symmetrical glowing temple bumpers
        bumpers.push({ x: 54, y: by, r: 9, cd: 0, flash: 0, sq: mkSpring() });
        bumpers.push({ x: 126, y: by, r: 9, cd: 0, flash: 0, sq: mkSpring() });
      } else {
        // Single central sanctuary bumper
        bumpers.push({ x: 90, y: by, r: 9, cd: 0, flash: 0, sq: mkSpring() });
      }
    }

    function baseBallSpeed(L) {
      const e = easeOf('pong');
      return Math.min(188, 128 + (L - 1) * 7) * (1 - e * 0.22);
    }

    function paddleWidthFor(L) {
      const e = easeOf('pong');
      const raw = Math.max(36, 44 - Math.floor((L - 1) / 3) * 2);
      return Math.round(raw * (1 + e * 0.24));
    }

    function spawnBall(stuck, x0, y0, vx0, vy0) {
      const sp = baseBallSpeed(level);
      const ang = rnd(-0.42, 0.42);
      const b = {
        x: x0 !== undefined ? x0 : px,
        y: y0 !== undefined ? y0 : padY - BALL_R - 4,
        vx: vx0 !== undefined ? vx0 : Math.sin(ang) * sp,
        vy: vy0 !== undefined ? vy0 : -Math.cos(ang) * sp,
        stuck: !!stuck,
        stuckT: 0,
        stuckOff: 0,
        superLeft: 0,
        spin: 0,
        trail: [],
      };
      balls.push(b);
      return b;
    }

    function setupLevel(L) {
      level = L;
      biome = (L - 1) % 4;
      basePw = paddleWidthFor(L);
      pw = wideT > 0 ? Math.min(72, basePw + 18) : basePw;
      px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
      prevPx = px;
      bricks = makePattern(L);
      totalBricks = Math.max(1, bricks.length);
      initBumpers(L);
      caps = [];
      pellets = [];
      bolts = [];
      chips = [];
      balls = [];
      noHitT = 0;
      levelClearT = 0;
      serveDelay = 0.85;
      bossHitFlash = 0;
      bossRecoilX = 0;
      bossRecoilY = 0;
      bossBlinkT = 2.4;
      bossBeamParts = [];
      bossDie = null;
      crescents = [];
      if (L % 3 === 0) {
        const e = easeOf('pong');
        const maxHp = 10 + Math.min(10, Math.floor(L / 3) * 2);
        boss = {
          x: 90, y: TOP_Y + 42,
          w: 56, h: 40,
          hp: maxHp, maxHp,
          phase: 1,
          dir: 1, vx: 22 + Math.min(20, L * 1.4),
          shields: [
            { x: 58, y: TOP_Y + 72, w: 30, h: 8, vx: 38 * (1 - e * 0.25), dir: 1 },
            { x: 122, y: TOP_Y + 84, w: 30, h: 8, vx: 44 * (1 - e * 0.25), dir: -1 },
          ],
          teleT: 0,
          fireCd: 2.1,
          pelletSpd: (92 + Math.min(34, L * 3)) * (1 - e * 0.22),
          sq: mkSpring(),
        };
        api.prog(0);
      } else {
        boss = null;
        api.prog(0);
      }
      spawnBall(true);
      initAmbient();
    }

    function serveAngle(b, t) {
      const offset = clamp((b.x - px) / (pw / 2), -0.6, 0.6);
      return offset * 0.55 + Math.sin((t !== undefined ? t : (M.gT || 0)) * 2.4) * 0.22;
    }

    function launchStuckBalls() {
      let did = false;
      const sp = baseBallSpeed(level);
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (!b.stuck) continue;
        const ang = serveAngle(b);
        b.vx = Math.sin(ang) * sp;
        b.vy = -Math.cos(ang) * sp;
        b.stuck = false;
        b.stuckT = 0;
        b.stuckOff = 0;
        did = true;
      }
      if (did) {
        snd('whoosh');
        gSquish(padSq, 1.14, 0.86);
        gSquish(abSq, 0.90, 1.12);
        api.dust(px, padY - 3, '#fff0b8', 3);
      }
      return did;
    }

    function fireLasers() {
      if (laserT <= 0) return;
      const lx = px - pw / 2 + 3, rx = px + pw / 2 - 3;
      bolts.push({ x: lx, y: padY - 8, vy: -245 });
      bolts.push({ x: rx, y: padY - 8, vy: -245 });
      api.dust(lx, padY - 8, '#8cf6ff', 2);
      api.dust(rx, padY - 8, '#8cf6ff', 2);
      snd('tick');
    }

    function spawnPadRipple(rx, ry, col, maxW, maxT) {
      if (padRipples.length >= 6) padRipples.shift();
      padRipples.push({ x: rx, y: ry, col, w: maxW, t: 0, maxT: maxT || 0.22 });
    }

    function triggerPowerPop() {
      hideTip();
      if (launchStuckBalls()) return;
      popBuf = 0.14;
      if (popCd > 0) return;
      powerPop = 0.24;
      popCd = 0.44;
      popFlash = 0.26;
      padHitT = 0.16;
      gSquish(padSq, 1.28, 0.72);
      gSquish(abSq, 1.18, 0.80);
      snd('jump');
      api.ring(px, padY - 4, 5, 24, '#ffe066', 0.26, 0.58);
      spawnPadRipple(px, padY - 7, '#fff6a8', pw * 1.2, 0.26);
      if (crescents.length >= 4) crescents.shift();
      crescents.push({ x: px, y: padY - 4, w: pw, t: 0, maxT: 0.24 });
      if (laserT > 0 && laserCd <= 0.14) { fireLasers(); laserCd = 0.42; }
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (b.stuck) continue;
        if (Math.abs(b.x - px) <= pw / 2 + BALL_R + 5 && b.y >= padY - 16 && b.y <= padY + 6 && b.vy > -25) {
          popBuf = 0;
          igniteSuper(b);
        }
      }
    }

    function igniteSuper(b) {
      const sp = baseBallSpeed(level) * 1.18;
      const offset = clamp((b.x - px) / (pw / 2), -0.82, 0.82);
      const ang = offset * 0.95;
      b.vx = Math.sin(ang) * sp;
      b.vy = -Math.max(0.46 * sp, Math.cos(ang) * sp);
      b.y = padY - BALL_R - 5;
      b.superLeft = 2;
      mood = 'happy'; moodT = 0.5;
      api.hitStop(0.035);
      api.shake(3.2);
      api.kick(0, -2.5);
      api.ring(b.x, b.y, 4, 26, '#ffffff', 0.28, 0.85);
      api.stars(b.x, b.y, '#ffe066', 8);
      spawnPadRipple(b.x, padY - 6, '#ffffff', pw * 1.25, 0.28);
      padHitT = 0.18;
      padLean = clamp((b.x - px) / (pw / 2), -1, 1) * 1.6;
      api.popnum(b.x, b.y - 8, 'СУПЕР!', '#fff078', 0.65);
      api.bonus(1, b.x, b.y - 16);
      snd('combo', 4);
    }

    function bumpCombo(cx, cy) {
      combo++;
      medGlow = clamp(medGlow + 0.22, 0, 1);
      snd('combo', Math.min(8, combo));
      if (combo >= 4 && combo % 4 === 0) {
        api.popnum(cx, cy - 10, 'КОМБО ×' + combo + '!', '#fff078', 0.72);
        api.ring(cx, cy, 4, 26, '#ffe066', 0.30, 0.78);
        api.stars(cx, cy, '#ffe066', 8);
        api.bonus(1, cx, cy - 10);
      }
    }

    function spawnCap(x, y) {
      const kind = pick(['multi', 'fire', 'wide', 'laser', 'magnet', 'shield']);
      caps.push({ x, y, vy: 52, kind, ph: rnd(0, 6.28) });
    }

    function spawnChips(x, y, type, n) {
      const pal = type === 'wood' ? { m: '#be7838', hi: '#f4c878', sh: '#6a3c1a' }
        : type === 'stone' ? { m: '#5d8278', hi: '#a8d4c8', sh: '#2d443e' }
        : type === 'tnt' ? { m: '#d63e30', hi: '#ff9878', sh: '#681a14' }
        : { m: '#f2b824', hi: '#fff8b8', sh: '#a46410' };
      const cnt = n || 5;
      for (let i = 0; i < cnt; i++) {
        chips.push({
          kind: 'chip',
          x: x + rnd(-4, 4), y: y + rnd(-3, 3),
          vx: rnd(-64, 64), vy: rnd(-96, -24),
          c: pal.m, cHi: pal.hi, cSh: pal.sh,
          sz: pick([2, 3, 4]),
          frame: Math.floor(rnd(0, 4)),
          frRate: rnd(10, 18),
          flashT: 0.08,
          life: rnd(0.38, 0.68),
          maxLife: 0.68,
        });
      }
      if (type === 'tnt') {
        for (let i = 0; i < 4; i++) {
          chips.push({
            kind: 'smoke',
            x: x + rnd(-6, 6), y: y + rnd(-4, 4),
            vx: rnd(-18, 18), vy: rnd(-38, -16),
            c: pick(['#544038', '#3c2d28', '#6e5244']),
            sz: pick([4, 5]),
            frame: 0, frRate: 0, flashT: 0,
            life: rnd(0.35, 0.55),
            maxLife: 0.55,
          });
        }
      }
    }

    function destroyBrick(idx, fromBlast) {
      const br = bricks[idx];
      if (!br) return;
      bricks.splice(idx, 1);
      const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
      noHitT = 0;
      spawnChips(cx, cy, br.type, br.type === 'tnt' ? 10 : 6);
      api.dust(cx, cy, br.type === 'stone' ? '#b8e8d8' : '#f4e0a8', 4);
      if (br.type === 'gold') {
        api.stars(cx, cy, '#ffe066', 8);
        api.ring(cx, cy, 3, 22, '#ffd23a', 0.3, 0.72);
        api.bonus(1, cx, cy - 6);
        snd('coin');
      } else if (br.type === 'tnt') {
        api.hitStop(0.042);
        api.shake(4.8);
        api.kick(0, 2.5);
        api.ring(cx, cy, 4, 36, '#ff8838', 0.38, 0.88);
        api.stars(cx, cy, '#ffd23a', 12);
        api.popnum(cx, cy - 4, 'БАБАХ!', '#ffae42', 0.65);
        api.bonus(1, cx, cy - 12);
        snd('boom');
        const blast = [];
        for (let j = bricks.length - 1; j >= 0; j--) {
          const nb = bricks[j];
          if (Math.abs(nb.c - br.c) <= 1 && Math.abs(nb.r - br.r) <= 1) blast.push(nb);
        }
        for (let k = 0; k < blast.length; k++) {
          const j = bricks.indexOf(blast[k]);
          if (j >= 0) destroyBrick(j, true);
        }
      } else {
        snd(fromBlast ? 'crate' : 'pop');
        api.popnum(cx, cy - 2, '+1', '#fff4c4', 0.4);
      }
      if (!fromBlast && M.rng() < 0.28) spawnCap(cx, cy);
      if (!boss && !bossDie) api.prog(clamp(1 - bricks.length / totalBricks, 0, 1));
    }

    function damageBrick(idx, isFire, isSuper) {
      const br = bricks[idx];
      if (!br) return;
      noHitT = 0;
      const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
      bumpCombo(cx, cy);
      if (br.slime) {
        br.slime = false;
        api.stars(cx, cy, '#8aff5a', 5);
      }
      if (isFire || isSuper || br.hp <= 1 || br.type === 'tnt') {
        destroyBrick(idx, false);
      } else {
        br.hp--;
        br.hitFlash = 0.14;
        gSquish(br.popSq, 1.18, 0.82);
        spawnChips(cx, cy, br.type, 4);
        api.stars(cx, cy, '#d0f8e8', 4);
        api.hitStop(0.018);
        api.shake(1.8);
        snd('clank');
      }
      if (!boss && !bossDie && bricks.length === 0 && levelClearT <= 0) {
        levelClearT = 0.36;
        mood = 'happy'; moodT = 0.9;
      }
    }

    function damageBoss(hx, hy, amt) {
      if (!boss) return;
      noHitT = 0;
      boss.hp = Math.max(0, boss.hp - amt);
      bossHitFlash = 0.14;
      const rdx = boss.x - hx, rdy = boss.y - hy;
      const rd = Math.hypot(rdx, rdy) || 1;
      bossRecoilX = clamp((rdx / rd) * 5.5, -5, 5);
      bossRecoilY = clamp((rdy / rd) * 4.5 - 2.5, -6, 3);
      gSquish(boss.sq, 1.18, 0.82);
      api.hitStop(0.028);
      api.shake(3.0);
      api.stars(hx, hy, '#ffe066', 6);
      api.ring(boss.x, boss.y, 4, 30, '#ffd23a', 0.26, 0.65);
      api.popnum(boss.x + rnd(-10, 10), boss.y - 14, '-' + amt, '#ffde59', 0.55);
      snd('crate');
      api.prog(clamp(1 - boss.hp / boss.maxHp, 0, 1));
      // Phase 2 transition at 50% HP
      if (boss.hp > 0 && boss.hp <= Math.ceil(boss.maxHp * 0.5) && boss.phase === 1) {
        boss.phase = 2;
        boss.vx *= 1.32;
        for (let s = 0; s < boss.shields.length; s++) boss.shields[s].vx *= 1.32;
        caps.push({ x: boss.x, y: boss.y + 16, vy: 52, kind: pick(['multi', 'laser']), ph: rnd(0, 6.28) });
        api.hitStop(0.05);
        api.shake(4.5);
        api.ring(boss.x, boss.y, 6, 38, '#ff7828', 0.36, 0.9);
        api.stars(boss.x, boss.y, '#ffe066', 10);
        api.popnum(boss.x, boss.y - 18, 'ФАЗА 2!', '#ffae42', 0.8);
        snd('boom');
      }
      if (boss.hp <= 0) {
        bossDie = { x: boss.x, y: boss.y, t: 0.72, nextPop: 0 };
        boss = null;
        pellets = [];
        api.hitStop(0.055);
        api.shake(5.5);
        api.bonus(2, bossDie.x, bossDie.y - 10);
        mood = 'happy'; moodT = 1.1;
      }
    }

    function applyCap(kind) {
      snd('power');
      const col = kind === 'fire' ? '#ff7b32'
        : kind === 'wide' ? '#58e882'
        : kind === 'laser' ? '#4ae4ff'
        : kind === 'magnet' ? '#ffd248'
        : kind === 'shield' ? '#3ee09c'
        : '#ffe066';
      api.ring(px, padY - 2, 4, 24, col, 0.32, 0.62);
      mood = 'happy'; moodT = 0.55;
      gSquish(abSq, 0.88, 1.14);
      if (kind === 'multi') {
        api.popnum(px, padY - 12, 'ШАРЫ +3!', '#ffe066', 0.75);
        const src = balls[0] || { x: px, y: padY - 8, vx: 30, vy: -baseBallSpeed(level) };
        const sp = baseBallSpeed(level);
        while (balls.length < 3) {
          const ang = (balls.length === 1 ? -0.45 : 0.45) + rnd(-0.12, 0.12);
          spawnBall(false, src.x, src.y, Math.sin(ang) * sp, -Math.max(0.55 * sp, Math.cos(ang) * sp));
        }
      } else if (kind === 'fire') {
        fireT = 5.0;
        api.popnum(px, padY - 12, 'ОГОНЬ 5С!', '#ff8838', 0.75);
      } else if (kind === 'wide') {
        wideT = 8.0;
        pw = Math.min(72, basePw + 18);
        px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
        api.popnum(px, padY - 12, 'ШИРЕ 8С!', '#72f094', 0.75);
      } else if (kind === 'laser') {
        laserT = 6.0;
        laserCd = 0.12;
        api.popnum(px, padY - 12, 'ЛАЗЕР 6С!', '#78f2ff', 0.75);
      } else if (kind === 'magnet') {
        magnetT = 7.0;
        api.popnum(px, padY - 12, 'МАГНИТ 7С!', '#ffe066', 0.75);
      } else if (kind === 'shield') {
        shieldCharges = 1;
        api.popnum(px, padY - 12, 'ЩИТ!', '#72ffc8', 0.75);
      }
    }

    function ensureMinVertical(b) {
      const sp = Math.hypot(b.vx, b.vy) || baseBallSpeed(level);
      const minVy = sp * 0.28;
      if (Math.abs(b.vy) < minVy) {
        const sgnY = b.vy >= 0 ? 1 : -1;
        const sgnX = b.vx >= 0 ? 1 : -1;
        b.vy = sgnY * minVy;
        b.vx = sgnX * Math.sqrt(Math.max(1, sp * sp - b.vy * b.vy));
      }
    }

    function stepBall(b, dt) {
      if (b.stuck) {
        b.x = clamp(px + (b.stuckOff || 0), WALL_L + BALL_R + 1, WALL_R - BALL_R - 1);
        b.y = padY - BALL_R - 4;
        return false;
      }
      // Anti-stall gentle homing toward nearest brick or boss after 7s without a hit
      if (noHitT >= 7.0) {
        let tx = null, ty = null, best = 1e9;
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          const dx = br.x + br.w / 2 - b.x, dy = br.y + br.h / 2 - b.y;
          const d = dx * dx + dy * dy;
          if (d < best) { best = d; tx = br.x + br.w / 2; ty = br.y + br.h / 2; }
        }
        if (boss) { tx = boss.x; ty = boss.y; }
        if (tx !== null) {
          const sp = Math.hypot(b.vx, b.vy) || baseBallSpeed(level);
          const d = Math.hypot(tx - b.x, ty - b.y) || 1;
          const steer = Math.min(1, dt * 1.4);
          b.vx = b.vx + ((tx - b.x) / d * sp - b.vx) * steer;
          b.vy = b.vy + ((ty - b.y) / d * sp - b.vy) * steer;
          const nsp = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / nsp) * sp;
          b.vy = (b.vy / nsp) * sp;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += dt * 10;

      // Side temple walls
      if (b.x - BALL_R < WALL_L) {
        b.x = WALL_L + BALL_R;
        b.vx = Math.abs(b.vx);
        snd('tick');
        api.dust(WALL_L + 1, b.y, '#d8d0b8', 2);
      } else if (b.x + BALL_R > WALL_R) {
        b.x = WALL_R - BALL_R;
        b.vx = -Math.abs(b.vx);
        snd('tick');
        api.dust(WALL_R - 1, b.y, '#d8d0b8', 2);
      }
      // Top temple lintel
      if (b.y - BALL_R < TOP_Y) {
        b.y = TOP_Y + BALL_R;
        b.vy = Math.abs(b.vy);
        snd('tick');
        api.dust(b.x, TOP_Y + 1, '#d8d0b8', 2);
      }

      // Mid-arena Ancient Temple Bumpers (L2+)
      for (let i = 0; i < bumpers.length; i++) {
        const bm = bumpers[i];
        const dx = b.x - bm.x, dy = b.y - bm.y;
        const dist = Math.hypot(dx, dy);
        const minD = bm.r + BALL_R;
        if (dist < minD) {
          const nx = dist > 0.01 ? dx / dist : 0;
          const ny = dist > 0.01 ? dy / dist : -1;
          b.x = bm.x + nx * (minD + 0.5);
          b.y = bm.y + ny * (minD + 0.5);
          const sp = Math.max(baseBallSpeed(level) * 1.06, Math.hypot(b.vx, b.vy));
          b.vx = nx * sp;
          b.vy = ny * sp;
          bm.flash = 0.16;
          gSquish(bm.sq, 1.28, 0.72);
          api.ring(bm.x, bm.y, 7, 22, '#6effd8', 0.28, 0.78);
          api.stars(b.x, b.y, '#ffe888', 5);
          api.shake(1.8);
          bumpCombo(bm.x, bm.y);
          if (bm.cd <= 0) {
            bm.cd = 0.35;
            api.bonus(1, bm.x, bm.y - 12);
            api.popnum(bm.x, bm.y - 10, '+1', '#9affd4', 0.48);
          }
        }
      }

      // Paddle collision
      const pTop = padY - (powerPop > 0 ? 7 : 3);
      if (b.vy > 0 && b.y + BALL_R >= pTop && b.y - BALL_R <= padY + 6 &&
          b.x + BALL_R >= px - pw / 2 - 2 && b.x - BALL_R <= px + pw / 2 + 2) {
        combo = 0;
        if (powerPop > 0 || popBuf > 0) {
          popBuf = 0;
          igniteSuper(b);
        } else if (magnetT > 0) {
          b.stuck = true;
          b.stuckT = 0.9;
          b.stuckOff = clamp(b.x - px, -pw / 2 + 4, pw / 2 - 4);
          b.x = clamp(px + b.stuckOff, WALL_L + BALL_R + 1, WALL_R - BALL_R - 1);
          b.y = padY - BALL_R - 4;
          b.vx = 0; b.vy = 0;
          padHitT = 0.11;
          padLean = clamp((b.x - px) / (pw / 2), -1, 1) * 0.9;
          spawnPadRipple(b.x, pTop, '#ffd248', pw * 0.68, 0.18);
          gSquish(padSq, 1.12, 0.88);
          api.dust(b.x, pTop, '#ffe066', 3);
          snd('tick');
        } else {
          const sp = baseBallSpeed(level);
          const off = clamp((b.x - px) / (pw / 2), -0.92, 0.92);
          const ang = off * 1.05;
          b.vx = Math.sin(ang) * sp + clamp(padVx * 0.14, -24, 24);
          b.vy = -Math.max(0.38 * sp, Math.cos(ang) * sp);
          const nsp = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / nsp) * sp;
          b.vy = (b.vy / nsp) * sp;
          ensureMinVertical(b);
          b.y = pTop - BALL_R;
          padHitT = 0.14;
          padLean = clamp(off * 1.4, -1.4, 1.4);
          spawnPadRipple(b.x, pTop, '#ffe888', pw * 0.92, 0.22);
          gSquish(padSq, 1.17, 0.83);
          gSquish(abSq, 0.90, 1.12);
          snd('bounce');
          api.dust(b.x, pTop, '#f0d898', 3);
        }
      }

      // Emerald temple barrier shield below paddle
      if (shieldCharges > 0 && b.vy > 0 && b.y + BALL_R >= padY + 34 && b.y - BALL_R <= padY + 38) {
        b.y = padY + 34 - BALL_R;
        b.vy = -Math.abs(b.vy);
        shieldCharges = 0;
        api.ring(b.x, padY + 34, 4, 28, '#3ee09c', 0.34, 0.85);
        api.stars(b.x, padY + 34, '#9effd8', 8);
        api.shake(2.4);
        snd('power');
      }

      // Boss shield paddles & boss body
      if (boss) {
        for (let s = 0; s < boss.shields.length; s++) {
          const sh = boss.shields[s];
          if (b.x + BALL_R >= sh.x - sh.w / 2 && b.x - BALL_R <= sh.x + sh.w / 2 &&
              b.y + BALL_R >= sh.y - sh.h / 2 && b.y - BALL_R <= sh.y + sh.h / 2) {
            if (b.superLeft > 0) {
              b.superLeft--;
              api.stars(b.x, b.y, '#fff078', 5);
              snd('crate');
            } else {
              const overlapTop = (b.y + BALL_R) - (sh.y - sh.h / 2);
              const overlapBot = (sh.y + sh.h / 2) - (b.y - BALL_R);
              if (overlapTop < overlapBot) { b.y = sh.y - sh.h / 2 - BALL_R; b.vy = -Math.abs(b.vy); }
              else { b.y = sh.y + sh.h / 2 + BALL_R; b.vy = Math.abs(b.vy); }
              b.vx += (b.x - sh.x) * 1.4;
              snd('clank');
              api.dust(b.x, b.y, '#d0a868', 3);
            }
          }
        }
        if (boss && b.x + BALL_R >= boss.x - boss.w / 2 && b.x - BALL_R <= boss.x + boss.w / 2 &&
            b.y + BALL_R >= boss.y - boss.h / 2 && b.y - BALL_R <= boss.y + boss.h / 2) {
          const amt = (b.superLeft > 0 || fireT > 0) ? 2 : 1;
          if (b.superLeft > 0) b.superLeft--;
          damageBoss(b.x, b.y, amt);
          const bx0 = boss ? boss.x : 90, by0 = boss ? boss.y : TOP_Y + 42;
          const dx = b.x - bx0, dy = b.y - by0;
          if (Math.abs(dx) / 28 > Math.abs(dy) / 20) {
            b.vx = dx >= 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
          } else {
            b.vy = dy >= 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
          }
        }
      }

      // Brick collisions
      for (let i = bricks.length - 1; i >= 0; i--) {
        const br = bricks[i];
        const nearX = clamp(b.x, br.x, br.x + br.w);
        const nearY = clamp(b.y, br.y, br.y + br.h);
        const dx = b.x - nearX, dy = b.y - nearY;
        if (dx * dx + dy * dy <= BALL_R * BALL_R) {
          const pierceFire = (fireT > 0 && br.type === 'wood');
          const pierceSuper = (b.superLeft > 0);
          const wasSlimed = !!br.slime;
          damageBrick(i, fireT > 0, pierceSuper);
          if (wasSlimed) {
            b.vx *= 0.85;
            b.vy *= 0.85;
            b.vx += (M.rng() - 0.5) * 28;
          }
          if (pierceSuper) {
            b.superLeft--;
            api.stars(b.x, b.y, '#ffffff', 4);
          } else if (!pierceFire) {
            if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
            else b.vy = -b.vy;
          }
          break;
        }
      }

      ensureMinVertical(b);
      return b.y - BALL_R > padY + 42;
    }

    const g = {
      snapY: 96,
      cheepsAnchor() {
        hideTip();
        if (bricks.length > 0) {
          const target = bricks[bricks.length - 1];
          return { x: target.x < 90 ? WALL_L : WALL_R, y: target.y + target.h / 2 };
        }
        return { x: WALL_R, y: TOP_Y + 46 };
      },
      cheepsApply(ev) {
        hideTip();
        const side = (ev && ev.side) || 1;
        const mode = (ev && typeof ev.mode === 'number') ? ev.mode % 3 : (cheepsModeIdx++ % 3);
        // Mode 0: slime-coat up to 2 bricks
        if (mode === 0 && bricks.length > 0) {
          let last = null;
          const picks = Math.min(2, bricks.length);
          for (let i = 0; i < picks; i++) {
            const avail = bricks.filter((b) => !b.slime);
            const br = avail.length ? pick(avail) : pick(bricks);
            br.slime = true;
            br.slimeT = 5.5;
            cheepsSlimeT = 5.5;
            last = br;
            api.stars(br.x + br.w / 2, br.y + br.h / 2, '#9aff5c', 5);
          }
          if (last) return { pawTarget: { x: last.x + last.w / 2, y: last.y + last.h / 2 } };
        }
        // Mode 1: swat flying ball sideways with live pawTarget
        if (mode === 1 && balls.length > 0 && !balls[0].stuck) {
          const b = balls[0];
          b.vx += side * 32;
          if (b.vy > 0) b.vy = Math.max(-b.vy * 0.25, b.vy * 0.65);
          ensureMinVertical(b);
          api.stars(b.x, b.y, '#9aff5c', 4);
          return { pawTarget: { x: b.x, y: b.y } };
        }
        // Mode 2: drop wobbly toxic lime fake "Booger Capsule"
        const cx = clamp(px + side * 26, WALL_L + 14, WALL_R - 14);
        const cy = TOP_Y + 34;
        caps.push({ x: cx, y: cy, vy: 58, kind: 'booger', ph: 0 });
        api.stars(cx, cy, '#a8ff44', 5);
        snd('cheeps_splat');
        return { pawTarget: { x: cx, y: cy } };
      },
      cheepsBonked() {
        for (let i = caps.length - 1; i >= 0; i--) {
          if (caps[i].kind === 'booger') {
            api.stars(caps[i].x, caps[i].y, '#ffe866', 4);
            caps.splice(i, 1);
          }
        }
        for (let i = 0; i < bricks.length; i++) {
          if (bricks[i].slime) {
            bricks[i].slime = false;
            bricks[i].slimeT = 0;
          }
        }
        cheepsSlimeT = 0;
        slimeSlowT = 0;
      },
      init(L) {
        px = 90; prevPx = 90; padVx = 0; stride = 0;
        fireT = 0; wideT = 0; laserT = 0; laserCd = 0; magnetT = 0; shieldCharges = 0;
        powerPop = 0; popCd = 0; popBuf = 0; hurtInv = 0; popFlash = 0;
        combo = 0; medGlow = 0;
        mood = null; moodT = 0; cheepsSlimeT = 0; slimeSlowT = 0;
        padDrag = false; didDrag = false; keys = { l: false, r: false };
        padRipples = []; crescents = []; padHitT = 0; padLean = 0;
        bossRecoilX = 0; bossRecoilY = 0; bossBlinkT = 2.6; bossBeamParts = [];
        footDustCd = 0; lastPadDir = 0;
        abSq = mkSpring(); padSq = mkSpring();
        setupLevel(L);
        if (L === 1) {
          tip('Веди пальцем · тап или ▲ — супер-отбив!');
          tipShown = true;
          tipT = 3.2;
        } else {
          tipT = 0;
        }
      },
      onLevel(L) {
        if (L % 3 === 1 && L > 1) api.heal();
        setupLevel(L);
      },
      demo() {
        setupLevel(4); // Showcase sunlit courtyard, bumpers, moving jade bricks & combo!
        biome = 0;
        bricks = [];
        const demoRows = [
          'swwgwwgs',
          'wt.ww.wt',
          'w.s..s.w',
        ];
        for (let r = 0; r < demoRows.length; r++) {
          for (let c = 0; c < COLS; c++) {
            const ch0 = demoRows[r][c];
            if (ch0 === '.') continue;
            const br = mkBrick(c, r, ch0 === 's' ? 'stone' : ch0 === 't' ? 'tnt' : ch0 === 'g' ? 'gold' : 'wood');
            if (r === 2 && (c === 2 || c === 5)) br.hp = 1;
            bricks.push(br);
          }
        }
        // Moving jade brick showcase
        const jm = mkBrick(3, 3, 'stone');
        jm.vx = 22; jm.isMoving = true; jm.hp = 2;
        bricks.push(jm);
        totalBricks = bricks.length;
        px = 92; prevPx = 92; padVx = 36; stride = 1.4;
        combo = 4; medGlow = 0.6;
        balls = [
          {
            x: 112, y: TOP_Y + 68, vx: 72, vy: -96, stuck: false, stuckT: 0, stuckOff: 0, superLeft: 1, spin: 1.4,
            trail: [
              { x: 106, y: TOP_Y + 74 },
              { x: 100, y: TOP_Y + 80 },
              { x: 94, y: TOP_Y + 86 },
              { x: 88, y: TOP_Y + 92 },
            ],
          },
          {
            x: px, y: padY - BALL_R - 4, vx: 0, vy: 0, stuck: true, stuckT: 0, stuckOff: 0, superLeft: 0, spin: 0, trail: [],
          },
        ];
        caps = [{ x: 64, y: TOP_Y + 102, vy: 50, kind: 'magnet', ph: 1.2 }];
        chips = [
          { kind: 'chip', x: 96, y: TOP_Y + 34, vx: -34, vy: -42, c: '#be7838', cHi: '#f4c878', cSh: '#6a3c1a', sz: 3, frame: 0, frRate: 12, flashT: 0.04, life: 0.5, maxLife: 0.5 },
          { kind: 'chip', x: 112, y: TOP_Y + 30, vx: 42, vy: -50, c: '#f2b824', cHi: '#fff8b8', cSh: '#a46410', sz: 2, frame: 1, frRate: 14, flashT: 0, life: 0.55, maxLife: 0.55 },
          { kind: 'chip', x: 104, y: TOP_Y + 42, vx: 18, vy: -22, c: '#d63e30', cHi: '#ff9878', cSh: '#681a14', sz: 3, frame: 2, frRate: 16, flashT: 0.06, life: 0.45, maxLife: 0.45 },
          { kind: 'chip', x: 88, y: TOP_Y + 38, vx: -22, vy: -18, c: '#5d8278', cHi: '#a8d4c8', cSh: '#2d443e', sz: 2, frame: 3, frRate: 12, flashT: 0, life: 0.5, maxLife: 0.5 },
        ];
        fireT = 0; wideT = 0; laserT = 0; magnetT = 0; shieldCharges = 1; powerPop = 0; popCd = 0;
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        if (tipT > 0) {
          tipT -= dt;
          if (tipT <= 0) hideTip();
        }
        gSpring(abSq, 1, 1, 0, dt);
        gSpring(padSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (powerPop > 0) powerPop = Math.max(0, powerPop - dt);
        if (popCd > 0) popCd = Math.max(0, popCd - dt);
        if (popBuf > 0) popBuf = Math.max(0, popBuf - dt);
        if (popFlash > 0) popFlash = Math.max(0, popFlash - dt);
        if (padHitT > 0) padHitT = Math.max(0, padHitT - dt);
        padLean *= Math.max(0, 1 - dt * 10);
        for (let i = padRipples.length - 1; i >= 0; i--) {
          padRipples[i].t += dt;
          if (padRipples[i].t >= padRipples[i].maxT) padRipples.splice(i, 1);
        }
        for (let i = crescents.length - 1; i >= 0; i--) {
          crescents[i].t += dt;
          if (crescents[i].t >= crescents[i].maxT) crescents.splice(i, 1);
        }
        if (footDustCd > 0) footDustCd = Math.max(0, footDustCd - dt);
        if (medGlow > 0) medGlow = Math.max(0, medGlow - dt * 0.55);
        if (hurtInv > 0) hurtInv = Math.max(0, hurtInv - dt);
        if (bossHitFlash > 0) bossHitFlash = Math.max(0, bossHitFlash - dt);
        if (cheepsSlimeT > 0) cheepsSlimeT = Math.max(0, cheepsSlimeT - dt);
        if (slimeSlowT > 0) slimeSlowT = Math.max(0, slimeSlowT - dt);
        if (fireT > 0) fireT = Math.max(0, fireT - dt);
        if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
        if (wideT > 0) {
          wideT = Math.max(0, wideT - dt);
          if (wideT <= 0) {
            pw = basePw;
            px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
          }
        }
        if (laserT > 0) {
          laserT = Math.max(0, laserT - dt);
          laserCd -= dt;
          if (laserCd <= 0) {
            fireLasers();
            laserCd = 0.42;
          }
        }

        // Keyboard paddle movement + velocity tracking for run stride & lean
        const pSpd = slimeSlowT > 0 ? 156 * 0.65 : 156;
        if (keys.l) px -= pSpd * dt;
        if (keys.r) px += pSpd * dt;
        px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
        padVx = dt > 0.001 ? (px - prevPx) / dt : 0;
        const padDir = padVx > 16 ? 1 : padVx < -16 ? -1 : 0;
        if (Math.abs(padVx) > 8) stride += Math.abs(padVx) * dt * 0.14;
        if (padDir !== 0 && ((padDir !== lastPadDir && lastPadDir !== 0) || (Math.abs(padVx) > 95 && footDustCd <= 0))) {
          api.dust(px - padDir * 4, abY + 1, '#c8b890', 2);
          footDustCd = 0.18;
        }
        if (padDir !== 0) lastPadDir = padDir;
        prevPx = px;

        // Update bricks animations & sliding jade bricks
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          if (br.vx) {
            br.x += br.vx * dt;
            if (br.x < WALL_L + 4) { br.x = WALL_L + 4; br.vx = Math.abs(br.vx); }
            else if (br.x > WALL_R - br.w - 4) { br.x = WALL_R - br.w - 4; br.vx = -Math.abs(br.vx); }
          }
          if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt);
          if (br.slime) { br.slimeT -= dt; if (br.slimeT <= 0) br.slime = false; }
          gSpring(br.popSq, 1, 1, 0, dt);
        }

        // Update bumpers
        for (let i = 0; i < bumpers.length; i++) {
          const bm = bumpers[i];
          if (bm.cd > 0) bm.cd = Math.max(0, bm.cd - dt);
          if (bm.flash > 0) bm.flash = Math.max(0, bm.flash - dt);
          gSpring(bm.sq, 1, 1, 0, dt);
        }

        // Auto-serve delay
        if (serveDelay > 0) {
          serveDelay -= dt;
          if (serveDelay <= 0) launchStuckBalls();
        }

        // Level clear transition
        if (levelClearT > 0) {
          levelClearT -= dt;
          if (levelClearT <= 0) { api.levelUp(); return; }
        }

        // Boss crumbling multi-explosion defeat
        if (bossDie) {
          bossDie.t -= dt;
          bossDie.nextPop -= dt;
          if (bossDie.nextPop <= 0) {
            bossDie.nextPop = 0.14;
            const ex = bossDie.x + rnd(-24, 24), ey = bossDie.y + rnd(-16, 16);
            api.ring(ex, ey, 3, 24, '#ffd23a', 0.28, 0.85);
            api.stars(ex, ey, '#fff8a0', 6);
            spawnChips(ex, ey, 'gold', 5);
            snd('boom');
          }
          if (bossDie.t <= 0) {
            bossDie = null;
            levelClearT = 0.35;
          }
        }

        // Boss AI
        bossRecoilX *= Math.max(0, 1 - dt * 12);
        bossRecoilY *= Math.max(0, 1 - dt * 12);
        if (boss) {
          gSpring(boss.sq, 1, 1, 0, dt);
          boss.x += boss.dir * boss.vx * dt;
          if (boss.x - boss.w / 2 < WALL_L + 4) { boss.x = WALL_L + 4 + boss.w / 2; boss.dir = 1; }
          if (boss.x + boss.w / 2 > WALL_R - 4) { boss.x = WALL_R - 4 - boss.w / 2; boss.dir = -1; }
          for (let s = 0; s < boss.shields.length; s++) {
            const sh = boss.shields[s];
            sh.x += sh.dir * sh.vx * dt;
            if (sh.x - sh.w / 2 < WALL_L + 2) { sh.x = WALL_L + 2 + sh.w / 2; sh.dir = 1; }
            if (sh.x + sh.w / 2 > WALL_R - 2) { sh.x = WALL_R - 2 - sh.w / 2; sh.dir = -1; }
          }
          // Periodic menacing eye blink (disabled during beam telegraph)
          if (boss.teleT <= 0) {
            bossBlinkT -= dt;
            if (bossBlinkT < -0.14) bossBlinkT = rnd(2.2, 3.8);
          } else {
            bossBlinkT = 1.6;
          }
          if (boss.teleT > 0) {
            boss.teleT -= dt;
            // Spawn converging energy particles into active crimson firing ports
            const ports = (level >= 6 || boss.phase === 2) ? [boss.x - 10, boss.x + 10] : [boss.x - 10];
            if (bossBeamParts.length < 18 && M.rng() < dt * 36) {
              const ptx = pick(ports);
              const pty = boss.y + 15;
              const ang = rnd(0, 6.283);
              const dist = rnd(10, 18);
              bossBeamParts.push({
                ox: Math.cos(ang) * dist,
                oy: Math.sin(ang) * dist,
                txOff: ptx - boss.x,
                tyOff: pty - boss.y,
                t: 0,
                maxT: rnd(0.20, 0.34),
                col: pick(['#ff3848', '#ff9848', '#fff6a0']),
              });
            }
            if (boss.teleT <= 0) {
              pellets.push({ x: boss.x - 10, y: boss.y + 14, vy: boss.pelletSpd, ph: 0 });
              if (level >= 6 || boss.phase === 2) pellets.push({ x: boss.x + 10, y: boss.y + 14, vy: boss.pelletSpd * 0.94, ph: 1.5 });
              bossBeamParts = [];
              snd('whoosh');
              boss.fireCd = Math.max(1.2, (boss.phase === 2 ? 1.9 : 2.5) - level * 0.08);
            }
          } else {
            boss.fireCd -= dt;
            if (boss.fireCd <= 0) boss.teleT = 0.65;
          }
        }
        for (let i = bossBeamParts.length - 1; i >= 0; i--) {
          bossBeamParts[i].t += dt;
          if (bossBeamParts[i].t >= bossBeamParts[i].maxT) bossBeamParts.splice(i, 1);
        }

        // Laser bolts
        for (let i = bolts.length - 1; i >= 0; i--) {
          const bt = bolts[i];
          bt.y += bt.vy * dt;
          let hit = false;
          if (boss && Math.abs(bt.x - boss.x) <= boss.w / 2 && Math.abs(bt.y - boss.y) <= boss.h / 2) {
            damageBoss(bt.x, bt.y, 1);
            hit = true;
          } else {
            for (let j = bricks.length - 1; j >= 0; j--) {
              const br = bricks[j];
              if (bt.x >= br.x - 2 && bt.x <= br.x + br.w + 2 && bt.y >= br.y && bt.y <= br.y + br.h) {
                damageBrick(j, false, false);
                hit = true;
                break;
              }
            }
          }
          if (hit || bt.y < TOP_Y) bolts.splice(i, 1);
        }

        // Boss vine-pellets
        for (let i = pellets.length - 1; i >= 0; i--) {
          const pl = pellets[i];
          pl.y += pl.vy * dt;
          pl.ph += dt * 10;
          if (hurtInv <= 0 && pl.y + 3 >= padY - 3 && pl.y - 3 <= padY + 6 &&
              Math.abs(pl.x - px) <= pw / 2 + 1) {
            pellets.splice(i, 1);
            hurtInv = 1.1;
            mood = 'hurt'; moodT = 0.65;
            api.dust(px, padY, '#68b848', 5);
            if (api.hurt()) return;
            continue;
          }
          if (pl.y > padY + 44) pellets.splice(i, 1);
        }

        // Power-up capsules (and Cheeps toxic lime fake booger capsules)
        for (let i = caps.length - 1; i >= 0; i--) {
          const cp = caps[i];
          cp.y += cp.vy * dt;
          cp.ph += dt * 6;
          if (cp.kind === 'booger') {
            cp.x = clamp(cp.x + Math.sin(cp.ph * 1.4) * 24 * dt, WALL_L + 10, WALL_R - 10);
            if (cp.y + 6 >= padY - 4 && cp.y - 6 <= padY + 8 && Math.abs(cp.x - px) <= pw / 2 + 6) {
              caps.splice(i, 1);
              snd('cheeps_splat');
              api.dust(cp.x, padY, '#7cd82a', 6);
              api.popnum(cp.x, padY - 12, 'ФУ!', '#9aff44');
              mood = 'hurt'; moodT = 0.55;
              if (wideT > 0) { wideT = Math.max(0, wideT - 2.5); }
              else { slimeSlowT = 1.8; }
              continue;
            }
          } else if (cp.y + 6 >= padY - 4 && cp.y - 6 <= padY + 8 && Math.abs(cp.x - px) <= pw / 2 + 6) {
            caps.splice(i, 1);
            applyCap(cp.kind);
            continue;
          }
          if (cp.y > padY + 44) caps.splice(i, 1);
        }

        // Flying multi-frame brick crumbs & smoke wisps
        for (let i = chips.length - 1; i >= 0; i--) {
          const c = chips[i];
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.kind === 'smoke') {
            c.vx *= Math.max(0, 1 - dt * 3);
            c.vy -= 14 * dt;
          } else {
            c.vy += 220 * dt;
            c.frame = (c.frame + c.frRate * dt) % 4;
            if (c.flashT > 0) c.flashT = Math.max(0, c.flashT - dt);
          }
          c.life -= dt;
          if (c.life <= 0) chips.splice(i, 1);
        }

        // Rising ember motes from all 6 flickering wall braziers
        if (M.rng() < dt * 14 && embers.length < 28) {
          const torchYs = tall ? [TOP_Y + 38, TOP_Y + 124, padY - 26] : [TOP_Y + 34, Math.round((TOP_Y + 34 + padY - 24) * 0.5), padY - 24];
          const s = M.rng() < 0.5 ? 0 : 1;
          const ty = pick(torchYs);
          const ml = rnd(0.65, 1.25);
          embers.push({
            x: s === 0 ? WALL_L + rnd(0, 2) : WALL_R - 2 - rnd(0, 2),
            y: ty - 2,
            vx: (s === 0 ? 1 : -1) * rnd(3, 12),
            vy: rnd(-28, -14),
            ph: rnd(0, 6.28),
            sz: M.rng() < 0.35 ? 2 : 1,
            life: ml,
            maxLife: ml,
          });
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const em = embers[i];
          em.ph += dt * 7;
          em.x += (em.vx + Math.sin(em.ph) * 6) * dt;
          em.y += em.vy * dt;
          em.life -= dt;
          if (em.life <= 0) embers.splice(i, 1);
        }

        // Drifting jungle fireflies
        for (let i = 0; i < flies.length; i++) {
          const f = flies[i];
          f.ph += dt * 3.2;
          f.x += (f.vx + Math.sin(f.ph) * 6) * dt;
          f.y += (f.vy + Math.cos(f.ph * 0.8) * 5) * dt;
          if (f.x < WALL_L + 4) { f.x = WALL_L + 4; f.vx = Math.abs(f.vx); }
          if (f.x > WALL_R - 4) { f.x = WALL_R - 4; f.vx = -Math.abs(f.vx); }
          if (f.y < TOP_Y + 6) { f.y = TOP_Y + 6; f.vy = Math.abs(f.vy); }
          if (f.y > padY - 14) { f.y = padY - 14; f.vy = -Math.abs(f.vy); }
        }

        // Ball updates (sub-stepped)
        let flyingAny = false;
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          if (b.stuck && b.stuckT > 0) {
            b.stuckT -= dt;
            if (b.stuckT <= 0) {
              const sp = baseBallSpeed(level);
              const ang = serveAngle(b);
              b.vx = Math.sin(ang) * sp;
              b.vy = -Math.cos(ang) * sp;
              b.stuck = false;
              b.stuckT = 0;
              b.stuckOff = 0;
              snd('whoosh');
            }
          }
          if (!b.stuck) flyingAny = true;
          const steps = b.stuck ? 1 : Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 3.0));
          const sdt = dt / steps;
          let lost = false;
          for (let s = 0; s < steps; s++) {
            if (stepBall(b, sdt)) { lost = true; break; }
            if (levelClearT > 0) break;
          }
          if (!b.stuck) {
            b.trail.unshift({ x: b.x, y: b.y });
            const maxTrail = (fireT > 0 || b.superLeft > 0 || combo >= 6) ? 9 : combo >= 3 ? 7 : 6;
            if (b.trail.length > maxTrail) b.trail.pop();
          }
          if (lost) balls.splice(i, 1);
        }
        if (flyingAny && levelClearT <= 0 && !bossDie) noHitT += dt;
        else if (!flyingAny) noHitT = 0;

        if (balls.length === 0 && levelClearT <= 0 && !bossDie) {
          combo = 0;
          mood = 'hurt'; moodT = 0.7;
          if (api.hurt()) return;
          fireT = 0; laserT = 0; magnetT = 0;
          spawnBall(true);
          serveDelay = 1.25;
        }
      },
      render(ctx, P) {
        const t = M.gT || 0;
        const b = biome % 4;
        const pal = BIOME_STONE[b];
        ctx.drawImage(bgPong(ch, biome, medY), 0, 0);

        // Live sunlit courtyard ambient layers
        if (b === 0) {
          drawSunRays(ctx, ch, t, '#fff2b0', 0.09);
          // Swaying hanging temple vines along upper arch
          for (let i = 0; i < 6; i++) {
            const vx = WALL_L + 10 + i * 26;
            const vl = 14 + (i % 3) * 8;
            const sway = Math.sin(t * 1.4 + i * 1.3) * 2;
            for (let y = TOP_Y; y < TOP_Y + vl; y += 3) {
              const frac = (y - TOP_Y) / vl;
              const dx = Math.round(sway * frac);
              P.r(vx + dx, y, 2, 3, (y % 6 === 0) ? pal.mossHi : pal.moss);
            }
          }
        } else if (b === 1) {
          // Animated twin waterfall foam cascades (subtle background layer)
          const spouts = [38, 142];
          const wfBot = tall ? ch - 52 : ch - 18;
          ctx.globalAlpha = 0.42;
          for (let i = 0; i < spouts.length; i++) {
            const sx = spouts[i];
            for (let y = TOP_Y + 4; y < wfBot; y += 14) {
              const fy = TOP_Y + 4 + ((y - TOP_Y - 4 + Math.floor(t * 50)) % Math.max(14, wfBot - TOP_Y - 4));
              P.r(sx - 3, fy, 1, 5, '#8ee8f4');
              P.r(sx + 2, fy + 3, 1, 4, '#d4fcff');
            }
          }
          ctx.globalAlpha = 1;
        } else if (b === 2) {
          // Warm pulsing solar aura over medallion
          mgDiffuse(ctx, 90, medY, 34, 34, '#ffae44', 0.14 + Math.sin(t * 2.2) * 0.05);
        } else if (b === 3) {
          // Shimmering crystal medallion gleam
          mgDiffuse(ctx, 90, medY, 32, 32, '#9a70ff', 0.16 + Math.sin(t * 2.8) * 0.06);
        }

        // Animated gently swaying side hanging jungle vines along both stone pillars (all biomes)
        for (let side = 0; side < 2; side++) {
          const anchorX = side === 0 ? WALL_L : WALL_R - 2;
          const dirIn = side === 0 ? 1 : -1;
          const vineCount = tall ? 4 : 3;
          for (let vi = 0; vi < vineCount; vi++) {
            const vy0 = TOP_Y + 2 + vi * (tall ? 54 : 46);
            const vLen = 18 + ((vi + side) % 3) * 7;
            const segs = 5;
            for (let s = 0; s < segs; s++) {
              const frac = (s + 1) / segs;
              const sway = Math.round(Math.sin(t * 1.6 + vi * 1.7 + side * 2.3 - s * 0.55) * (1.2 + frac * 1.6));
              const vx = anchorX + dirIn * (Math.round(frac * 2) + (sway > 0 ? 1 : 0)) + sway;
              const vy = vy0 + Math.round(frac * vLen);
              P.r(vx, vy, 2, 4, (s & 1) ? pal.moss : pal.mossHi);
              if (s === 2 || s === 4) {
                P.p(vx + dirIn * 2, vy + 1, pal.mossHi);
              }
            }
            // Tiny luminous dew/blossom tip pixel
            const tipSway = Math.round(Math.sin(t * 1.6 + vi * 1.7 + side * 2.3 - segs * 0.55) * 2.8);
            const tipX = anchorX + dirIn * 2 + tipSway;
            const tipY = vy0 + vLen + 2;
            P.p(tipX, tipY, ((Math.floor(t * 3) + vi) & 1) ? '#ffffff' : pal.gem);
          }
        }

        // Animated pulsing jade mosaic relief glow inside recessed stone alcoves
        const alcoveYs = tall ? [TOP_Y + 56, TOP_Y + 148] : [TOP_Y + 52];
        for (let ai = 0; ai < alcoveYs.length; ai++) {
          const ay = alcoveYs[ai];
          const aPulse = 0.45 + 0.55 * Math.sin(t * 2.4 + ai * 1.8);
          for (let side = 0; side < 2; side++) {
            const acx = side === 0 ? WALL_L + 21 : WALL_R - 21;
            const acy = ay + 22;
            ctx.globalAlpha = 0.16 + aPulse * 0.24 + medGlow * 0.25;
            P.r(acx - 2, acy - 4, 4, 8, pal.gem);
            P.r(acx - 4, acy - 2, 8, 4, pal.gem);
            ctx.globalAlpha = 0.45 + aPulse * 0.45;
            P.p(acx - 1, acy - 2, '#ffffff');
            P.p(acx, acy + 1, pal.medHi);
          }
        }
        ctx.globalAlpha = 1;

        // Central Mayan sun-mandala animated pulsing rune ring (pure pixel frames, zero spinning transforms)
        const runeStep = Math.floor(t * 3.0) % 8;
        const oppStep = (runeStep + 4) % 8;
        for (let ri = 0; ri < 8; ri++) {
          const rn = MANDALA_RUNES[ri];
          const rx = 90 + rn.dx, ry = medY + rn.dy;
          const isHot = (ri === runeStep || ri === oppStep);
          const isTrail = (ri === (runeStep + 7) % 8 || ri === (oppStep + 7) % 8);
          if (isHot || isTrail || medGlow > 0.25) {
            ctx.globalAlpha = isHot ? (0.85 + medGlow * 0.15) : isTrail ? 0.5 : (0.25 + medGlow * 0.35);
            const rCol = isHot ? '#ffffff' : isTrail ? pal.medHi : pal.gem;
            P.r(rx - 1, ry - 1, 3, 3, isHot ? pal.gem : rCol);
            P.p(rx, ry, rCol);
            if (isHot) {
              P.p(90 + rn.ix, medY + rn.iy, pal.medHi);
            }
          }
        }
        // Breathing jade core glint in sun-mandala center
        const coreA = 0.45 + 0.5 * Math.sin(t * 3.6);
        ctx.globalAlpha = clamp(coreA + medGlow * 0.4, 0, 1);
        P.r(89, medY - 1, 3, 3, pal.gem);
        P.p(89, medY - 1, '#ffffff');
        ctx.globalAlpha = 1;

        // Combo-reactive medallion pulse glow across all biomes
        if (medGlow > 0.01) {
          mgDiffuse(ctx, 90, medY, Math.round(34 + medGlow * 8), Math.round(34 + medGlow * 8), pal.glow, medGlow * 0.36);
        }

        // All 6 flickering stone wall braziers + warm dual-layer mgDiffuse pools
        const torchYs = tall ? [TOP_Y + 38, TOP_Y + 124, padY - 26] : [TOP_Y + 34, Math.round((TOP_Y + 34 + padY - 24) * 0.5), padY - 24];
        for (let i = 0; i < torchYs.length; i++) {
          const ty = torchYs[i];
          const flick = Math.sin(t * 13 + i * 2.1) * 0.08 + Math.sin(t * 23 + i * 4.7) * 0.04;
          const poolR = 26 + Math.round(flick * 24);
          // Broad warm ambient column spill
          mgDiffuse(ctx, WALL_L + 1, ty, poolR, 22, pal.glow, 0.20 + flick * 0.8);
          mgDiffuse(ctx, WALL_R - 1, ty, poolR, 22, pal.glow, 0.20 + flick * 0.8);
          // Tight bright hearth core near the brazier
          mgDiffuse(ctx, WALL_L + 1, ty, 12, 11, b === 3 ? '#c6fbff' : '#ffe896', 0.24 + flick);
          mgDiffuse(ctx, WALL_R - 1, ty, 12, 11, b === 3 ? '#c6fbff' : '#ffe896', 0.24 + flick);
          for (let s = 0; s < 2; s++) {
            const tx = s === 0 ? WALL_L - 2 : WALL_R - 2;
            P.r(tx, ty + 2, 4, 5, '#2b1e16');
            P.hl(tx, ty + 2, 4, '#7a5c44');
            P.hl(tx + 1, ty + 7, 2, '#1d140e');
            P.p(tx + 1, ty + 4, b === 3 ? '#4ee4ff' : '#ff9c38');
            const fh = 3 + ((Math.floor(t * 10) + i + s) & 1);
            const tipSway = ((Math.floor(t * 7) + i * 2 + s) & 1);
            P.r(tx + 1, ty - fh + 2, 2, fh, b === 3 ? '#4ee4ff' : '#ff6820');
            P.r(tx + 1, ty - fh + 3, 2, Math.max(1, fh - 2), b === 3 ? '#9efaff' : '#ffd248');
            P.p(tx + 1 + tipSway, ty - fh + 1, '#fff8c8');
          }
        }

        // Rising brazier ember motes (white-hot -> gold -> orange fade)
        for (let i = 0; i < embers.length; i++) {
          const em = embers[i];
          const frac = clamp(em.life / (em.maxLife || 1), 0, 1);
          const col = b === 3
            ? (frac > 0.65 ? '#ffffff' : frac > 0.35 ? '#a6f8ff' : '#7864e8')
            : (frac > 0.72 ? '#fff8c8' : frac > 0.40 ? '#ffd248' : '#ff6a28');
          ctx.globalAlpha = clamp(frac * 1.4, 0, 1);
          P.r(Math.round(em.x), Math.round(em.y), em.sz || 1, em.sz || 1, col);
        }
        ctx.globalAlpha = 1;

        // Drifting jungle fireflies
        for (let i = 0; i < flies.length; i++) {
          const f = flies[i];
          ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(f.ph));
          P.p(Math.round(f.x), Math.round(f.y), b === 3 ? '#a6f8ff' : '#ffe878');
        }
        ctx.globalAlpha = 1;

        // Mid-arena Ancient Temple Bumpers (with drop shadows + electric glow)
        const bSpr = bumperSpr();
        const bFlashSpr = spFlash(bSpr);
        for (let i = 0; i < bumpers.length; i++) {
          const bm = bumpers[i];
          const bmx = Math.round(bm.x - 9), bmy = Math.round(bm.y - 9);
          P.circ(Math.round(bm.x) + 2, Math.round(bm.y) + 3, 8, SHADOW_COL);
          mgDiffuse(ctx, bm.x, bm.y, 15, 15, bm.flash > 0 ? '#ffffff' : '#3ee8b8', bm.flash > 0 ? 0.55 : 0.24 + Math.sin(t * 4 + i) * 0.06);
          const offY = bm.sq.sy < 0.9 ? 1 : 0;
          ctx.drawImage(bm.flash > 0 ? bFlashSpr : bSpr, bmx, bmy + offY);
        }

        // 3D SPX Bricks with real drop shadows
        const pulseLast = (!boss && !bossDie && bricks.length > 0 && bricks.length <= 2);
        const pulseOn = Math.floor(t * 6) & 1;
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          const sqOff = br.popSq.sy < 0.9 ? 1 : 0;
          const bx = Math.round(br.x), by = Math.round(br.y) + sqOff;
          // Grounded 3D drop shadow
          P.r(bx + 2, by + 3, br.w, br.h, SHADOW_COL);
          if (pulseLast && pulseOn) {
            P.r(bx - 1, by - 1, br.w + 2, br.h + 2, '#fff080');
          }
          const spr = brickSprite(br.type, br.hp);
          ctx.drawImage(br.hitFlash > 0 ? spFlash(spr) : spr, bx, by);
          // Subtle pulsing crack glint on damaged multi-hit bricks for instant readability
          if (br.maxHp > 1 && br.hp < br.maxHp && br.hitFlash <= 0) {
            const gA = 0.28 + 0.35 * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.4));
            ctx.globalAlpha = gA;
            P.p(bx + 7, by + 4, '#e0fff6');
            P.p(bx + 9, by + 5, '#a0ffe4');
            P.p(bx + 6, by + 6, '#e0fff6');
            ctx.globalAlpha = 1;
          }
          // Moving jade brick glowing trim
          if (br.isMoving) {
            P.hl(bx + 1, by, br.w - 2, '#9effd8');
            P.hl(bx + 1, by + br.h - 1, br.w - 2, '#3ee09c');
            P.p(bx + Math.round(br.w / 2) - 1, by + 4, '#ffffff');
            P.p(bx + Math.round(br.w / 2), by + 4, '#64f4e8');
          }
          // Animated specular sweep across Golden Banana Relief bricks
          if (br.type === 'gold') {
            const sweep = Math.floor(t * 14 + i * 3) % (br.w + 16);
            if (sweep < br.w - 2) {
              P.vl(bx + 1 + sweep, by + 1, br.h - 2, 'rgba(255,255,255,0.65)');
            }
          }
          // Sparking fuse on TNT kegs
          if (br.type === 'tnt' && ((Math.floor(t * 9) + i) & 1)) {
            P.r(bx + br.w - 3, by - 1, 2, 2, '#ffe868');
            P.p(bx + br.w - 2, by - 2, '#ffffff');
          }
          if (br.slime) {
            ctx.globalAlpha = 0.85;
            P.r(bx - 1, by + br.h - 2, br.w + 2, 3, '#72e848');
            P.hl(bx, by + br.h - 2, br.w, '#c8ff8c');
            ctx.globalAlpha = 1;
          }
        }

        // Laser coconut bolts
        for (let i = 0; i < bolts.length; i++) {
          const bt = bolts[i];
          const lx = Math.round(bt.x), ly = Math.round(bt.y);
          mgDiffuse(ctx, lx, ly, 5, 7, '#4ae4ff', 0.45);
          P.r(lx - 1, ly - 4, 2, 7, '#4ae4ff');
          P.r(lx, ly - 3, 1, 4, '#ffffff');
        }

        // 3D Carved Articulated Mayan Totem Boss
        if (boss) {
          const brx = boss.x + bossRecoilX;
          const bry = boss.y + bossRecoilY;
          const bx = Math.round(brx - 29);
          const by = Math.round(bry - 23) + (boss.sq.sy < 0.9 ? 2 : 0);
          const isP2 = boss.phase === 2;
          const isBlinking = (boss.teleT <= 0 && bossBlinkT < 0);
          // Boss HP bar cleanly tucked under top lintel
          const hpW = 84, hpX = Math.round((RW - hpW) / 2), hpY = TOP_Y + 4;
          P.r(hpX - 1, hpY - 1, hpW + 2, 6, '#1c1218');
          P.r(hpX, hpY, hpW, 4, '#441c24');
          const fillW = Math.round(hpW * (boss.hp / boss.maxHp));
          if (fillW > 0) {
            P.r(hpX, hpY, fillW, 4, '#e8483c');
            P.hl(hpX, hpY, fillW, '#ff8e68');
          }
          // Animated flanking floating stone guardian masks
          const mSpr = bossMaskSpr();
          const mDraw = bossHitFlash > 0 ? spFlash(mSpr) : mSpr;
          const eyeColM = boss.teleT > 0 ? '#fff690' : isP2 ? '#ff2848' : '#3ee8b8';
          for (let mi = 0; mi < 2; mi++) {
            const sgn = mi === 0 ? -1 : 1;
            const bob = Math.round(Math.sin(t * 3.4 + mi * 3.14) * 3);
            const mx = Math.round(brx + sgn * 36 - 8);
            const my = Math.round(bry - 10 + bob);
            P.r(mx + 3, my + 5, 12, 14, SHADOW_COL);
            ctx.drawImage(mDraw, mx, my);
            if (bossHitFlash <= 0) {
              if (isBlinking) {
                P.hl(mx + 4, my + 10, 3, '#381e18');
                P.hl(mx + 9, my + 10, 3, '#381e18');
              } else {
                P.r(mx + 4, my + 9, 3, 2, eyeColM);
                P.r(mx + 9, my + 9, 3, 2, eyeColM);
                P.p(mx + 5, my + 9, '#ffffff');
                P.p(mx + 10, my + 9, '#ffffff');
              }
            }
          }
          // Feathered swaying headdress behind crown
          for (let f = 0; f < 5; f++) {
            const fx0 = bx + 9 + f * 9 + Math.round(Math.sin(t * 4 + f) * 1);
            const fh = 8 + (f === 2 ? 4 : (f === 1 || f === 3) ? 2 : 0);
            P.r(fx0, by + 10 - fh, 6, fh, '#221414');
            P.r(fx0 + 1, by + 11 - fh, 4, fh - 1, f % 2 ? '#e04838' : '#32b86a');
            P.p(fx0 + 2, by + 12 - fh, '#ffe066');
          }
          // Telegraph aim-beam columns + converging energy particles during boss.teleT > 0
          if (boss.teleT > 0) {
            const pulseA = 0.28 + 0.30 * Math.abs(Math.sin(t * 24));
            const ports = (level >= 6 || isP2) ? [brx - 10, brx + 10] : [brx - 10];
            ctx.globalAlpha = pulseA;
            for (let pi = 0; pi < ports.length; pi++) {
              const pxB = Math.round(ports[pi]);
              const beamY = Math.round(bry + 16);
              const beamH = Math.max(8, padY + 6 - beamY);
              const beamW = boss.teleT < 0.22 ? 4 : 2;
              P.r(pxB - Math.round(beamW / 2), beamY, beamW, beamH, '#ff3838');
              if (boss.teleT < 0.22) P.r(pxB, beamY, 1, beamH, '#fff6a8');
            }
            ctx.globalAlpha = 1;
            // Blazing port cores
            for (let pi = 0; pi < ports.length; pi++) {
              const pxB = Math.round(ports[pi]), pyB = Math.round(bry + 15);
              P.circ(pxB, pyB, boss.teleT < 0.22 ? 4 : 3, '#ff4848');
              P.r(pxB - 1, pyB - 1, 2, 2, '#fff8c8');
            }
            // Converging pixel energy particles pulling inward
            for (let pi = 0; pi < bossBeamParts.length; pi++) {
              const pt = bossBeamParts[pi];
              const pr = clamp(pt.t / pt.maxT, 0, 1);
              const inv = 1 - pr;
              const pxx = Math.round(brx + pt.txOff + pt.ox * inv);
              const pyy = Math.round(bry + pt.tyOff + pt.oy * inv);
              ctx.globalAlpha = clamp(0.4 + pr * 0.6, 0, 1);
              P.r(pxx, pyy, pr < 0.5 ? 2 : 1, pr < 0.5 ? 2 : 1, pr > 0.72 ? '#ffffff' : pt.col);
            }
            ctx.globalAlpha = 1;
          }
          // Drop shadow
          P.r(bx + 7, by + 12, 48, 35, SHADOW_COL);
          const bSpr0 = bossSpr(boss.teleT > 0);
          ctx.drawImage(bossHitFlash > 0 ? spFlash(bSpr0) : bSpr0, bx, by);
          if (bossHitFlash <= 0) {
            const eyeCol = boss.teleT > 0 ? '#fff690' : isP2 ? '#ff2848' : '#ff5838';
            if (isBlinking) {
              P.hl(bx + 12, by + 23, 10, '#3e1e18');
              P.hl(bx + 36, by + 23, 10, '#3e1e18');
              P.p(bx + 16, by + 23, eyeCol);
              P.p(bx + 40, by + 23, eyeCol);
            } else {
              P.r(bx + 13, by + 21, 8, 4, eyeCol);
              P.r(bx + 37, by + 21, 8, 4, eyeCol);
              if (isP2 || boss.teleT > 0) {
                // Molten crimson-white core eyes & molten gold forehead crack
                P.r(bx + 15, by + 22, 4, 2, '#ffffff');
                P.r(bx + 39, by + 22, 4, 2, '#ffffff');
              } else {
                P.p(bx + 16, by + 22, '#fff6a8');
                P.p(bx + 40, by + 22, '#fff6a8');
              }
              mgDiffuse(ctx, brx - 12, bry - 1, isP2 ? 18 : 14, isP2 ? 13 : 10, eyeCol, boss.teleT > 0 ? 0.62 : isP2 ? 0.45 : 0.28);
              mgDiffuse(ctx, brx + 12, bry - 1, isP2 ? 18 : 14, isP2 ? 13 : 10, eyeCol, boss.teleT > 0 ? 0.62 : isP2 ? 0.45 : 0.28);
            }
            if (isP2) {
              P.p(bx + 28, by + 10, '#ffd23a'); P.p(bx + 29, by + 11, '#fff6a8');
              P.p(bx + 27, by + 12, '#ff8824'); P.p(bx + 28, by + 13, '#ffd23a');
              P.p(bx + 30, by + 14, '#fff6a8'); P.p(bx + 29, by + 15, '#ff8824');
            }
          }
          // Sliding carved wooden shields with drop shadows
          const shSpr = bossShieldSpr();
          for (let s = 0; s < boss.shields.length; s++) {
            const sh = boss.shields[s];
            const sx = Math.round(sh.x - 15), sy = Math.round(sh.y - 4);
            P.r(sx + 2, sy + 3, 30, 8, SHADOW_COL);
            ctx.drawImage(shSpr, sx, sy);
          }
        }

        // Boss crimson-amber fire/thorn pellets
        for (let i = 0; i < pellets.length; i++) {
          const pl = pellets[i];
          const px0 = Math.round(pl.x), py0 = Math.round(pl.y);
          P.circ(px0 + 1, py0 + 2, 3, SHADOW_COL);
          P.r(px0 - 3, py0 - 3, 6, 6, '#5a0818');
          P.r(px0 - 2, py0 - 2, 4, 4, '#ff2e58');
          P.p(px0 - 1, py0 - 1, '#ffd23a');
          if ((Math.floor(pl.ph) & 1) === 0) P.p(px0 - 3, py0, '#ffd23a');
          else P.p(px0 + 2, py0, '#ffd23a');
        }

        // 3D SPX Power-Up Relics with drop shadows & shimmering vertical light aura
        for (let i = 0; i < caps.length; i++) {
          const cp = caps[i];
          const cx = Math.round(cp.x - 8), cy = Math.round(cp.y - 6);
          const col = cp.kind === 'fire' ? '#ff6424'
            : cp.kind === 'wide' ? '#78e4ff'
            : cp.kind === 'laser' ? '#4ae4ff'
            : cp.kind === 'magnet' ? '#ffd248'
            : cp.kind === 'shield' ? '#42b8ff'
            : '#f0b828';
          const shim = 0.5 + 0.5 * Math.sin(t * 8 + cp.ph);
          P.r(cx + 2, cy + 3, 16, 12, SHADOW_COL);
          if (cp.kind === 'booger') {
            const bx0 = Math.round(cp.x), by0 = Math.round(cp.y);
            const drip = (Math.floor(t * 6 + cp.ph) & 1);
            mgDiffuse(ctx, cp.x, cp.y, 12, 9, '#8cff38', 0.30 + shim * 0.14);
            // Asymmetric lumpy toxic lime silhouette with dark-plum outline
            P.r(bx0 - 6, by0 - 3, 12, 7, '#2a1230');
            P.r(bx0 - 4, by0 - 5, 6, 3, '#2a1230');
            P.r(bx0 + 1, by0 - 4, 4, 2, '#2a1230');
            P.r(bx0 - 5, by0 - 2, 10, 5, '#7cd82a');
            P.r(bx0 - 3, by0 - 4, 4, 3, '#7cd82a');
            P.r(bx0 + 1, by0 - 3, 3, 2, '#9aff44');
            P.r(bx0 - 3, by0 - 3, 2, 2, '#d8ff72');
            // Lumpy drips below
            P.r(bx0 - 3, by0 + 3, 2, 3 + drip, '#2a1230');
            P.p(bx0 - 2, by0 + 3, '#7cd82a');
            P.p(bx0 - 2, by0 + 4 + drip, '#9aff44');
            P.r(bx0 + 2, by0 + 3, 2, 2 - drip, '#2a1230');
            P.p(bx0 + 3, by0 + 3, '#7cd82a');
            // Rising stink waves
            const sw = Math.floor(t * 7 + cp.ph) % 3;
            P.p(bx0 - 4, by0 - 7 - sw, '#a8ff44');
            P.p(bx0 + 3, by0 - 6 - ((sw + 1) % 3), '#d8ff72');
          } else {
            // Shimmering vertical light aura beam so beneficial relics pop cleanly
            const beamX = Math.round(cp.x);
            const beamH = 18 + Math.round(shim * 6);
            ctx.globalAlpha = 0.18 + shim * 0.12;
            P.r(beamX - 4, Math.round(cp.y - beamH), 8, beamH * 2, col);
            ctx.globalAlpha = 0.32 + shim * 0.18;
            P.r(beamX - 1, Math.round(cp.y - beamH + 4), 2, (beamH - 4) * 2, '#ffffff');
            ctx.globalAlpha = 1;
            mgDiffuse(ctx, cp.x, cp.y, 14, 11, col, 0.36 + shim * 0.14);
            ctx.drawImage(capSpr(cp.kind), cx, cy);
            // Tiny alternating twinkle pixels flanking the relic
            const twY = Math.round(cp.y + Math.sin(t * 10 + cp.ph) * 4);
            P.p(cx - 2, twY, '#ffffff');
            P.p(cx + 17, Math.round(cp.y - Math.sin(t * 10 + cp.ph) * 4), '#fff6a8');
          }
        }

        // Multi-frame tumbling brick debris chips (white flash frame) & TNT smoke wisps
        for (let i = 0; i < chips.length; i++) {
          const c = chips[i];
          const cx0 = Math.round(c.x), cy0 = Math.round(c.y);
          if (c.kind === 'smoke') {
            ctx.globalAlpha = clamp((c.life / (c.maxLife || 0.55)) * 0.55, 0, 0.55);
            const r0 = Math.round(c.sz * (1.2 - (c.life / (c.maxLife || 0.55)) * 0.4));
            P.r(cx0 - Math.round(r0 / 2), cy0 - Math.round(r0 / 2), r0, r0, c.c);
          } else {
            ctx.globalAlpha = clamp(c.life * 2.4, 0, 1);
            const isFl = c.flashT > 0;
            const cm = isFl ? '#ffffff' : c.c;
            const ch0 = isFl ? '#ffffff' : (c.cHi || c.c);
            const cs = isFl ? '#ffffff' : (c.cSh || c.c);
            const fr = Math.floor(c.frame || 0) & 3;
            const s = c.sz;
            if (fr === 0) {
              // Flat slab tumble frame
              P.r(cx0, cy0, s + 1, Math.max(2, s - 1), cm);
              P.hl(cx0, cy0, s + 1, ch0);
              P.p(cx0 + s, cy0 + Math.max(1, s - 2), cs);
            } else if (fr === 1) {
              // Diagonal shard L
              P.r(cx0, cy0, s, s, cm);
              P.p(cx0 - 1, cy0 + 1, ch0);
              P.p(cx0 + s, cy0 + s - 1, cs);
            } else if (fr === 2) {
              // Vertical slab tumble frame
              P.r(cx0, cy0 - 1, Math.max(2, s - 1), s + 1, cm);
              P.p(cx0, cy0 - 1, ch0);
              P.p(cx0 + Math.max(1, s - 2), cy0 + s - 1, cs);
            } else {
              // Diamond tumble frame
              P.r(cx0, cy0, s, s, cm);
              P.p(cx0 + 1, cy0 - 1, ch0);
              P.p(cx0 + 1, cy0 + s, cs);
            }
          }
        }
        ctx.globalAlpha = 1;

        // Live glowing jade/gold stone thumb-slider indicator + Golden Power-Pop Rune Button inside plinth
        if (tall) {
          const trkY = ch - 35;
          const slX = Math.round(clamp(px, WALL_L + 12, WALL_R - 42));
          const slW = 18;
          const slCol = popFlash > 0 ? '#fff088' : pal.gem;
          mgDiffuse(ctx, slX, trkY + 8, 16, 10, slCol, popFlash > 0 ? 0.55 : 0.28 + Math.sin(t * 3.5) * 0.06);
          P.r(slX - Math.round(slW / 2), trkY + 2, slW, 13, pal.d);
          P.r(slX - Math.round(slW / 2) + 1, trkY + 3, slW - 2, 11, pal.med);
          P.hl(slX - Math.round(slW / 2) + 1, trkY + 3, slW - 2, pal.medHi);
          P.hl(slX - Math.round(slW / 2) + 1, trkY + 13, slW - 2, pal.sh);
          // Jade/gold center jewel + grip ribs
          P.r(slX - 3, trkY + 6, 6, 5, pal.mortar);
          P.r(slX - 2, trkY + 7, 4, 3, slCol);
          P.p(slX - 1, trkY + 7, '#ffffff');
          P.vl(slX - 6, trkY + 5, 7, pal.sh);
          P.vl(slX + 5, trkY + 5, 7, pal.sh);

          // Dedicated Golden Power-Pop Rune Button on right end of carved Mayan plinth
          const rbX = WALL_R - 31, rbY = ch - 42, rbW = 27, rbH = 32;
          const ready = popCd <= 0;
          const rbCx = rbX + 13, rbCy = rbY + 16;
          if (ready) {
            const pGlow = 0.28 + Math.sin(t * 5.0) * 0.10;
            mgDiffuse(ctx, rbCx, rbCy, 16, 18, '#ffd23a', pGlow);
            P.r(rbX + 2, rbY + 2, rbW - 4, rbH - 4, '#5a3a14');
            P.hl(rbX + 2, rbY + 2, rbW - 4, '#ffe888');
            P.hl(rbX + 2, rbY + rbH - 3, rbW - 4, '#36200a');
          } else {
            const cdFrac = clamp(1 - popCd / 0.44, 0, 1);
            P.r(rbX + 2, rbY + 2, rbW - 4, rbH - 4, '#241a12');
            const fillH = Math.round((rbH - 6) * cdFrac);
            if (fillH > 0) P.r(rbX + 3, rbY + rbH - 3 - fillH, rbW - 6, fillH, '#7e5618');
          }
          // Carved ▲ shockwave rune glyph
          const gCol = ready ? '#fff4a0' : '#8a7244';
          const gHi = ready ? '#ffffff' : '#a88c58';
          P.r(rbCx - 1, rbCy - 6, 3, 2, gHi);
          P.r(rbCx - 3, rbCy - 4, 7, 2, gCol);
          P.r(rbCx - 5, rbCy - 2, 11, 2, gCol);
          P.r(rbCx - 7, rbCy, 15, 2, ready ? '#ffd23a' : '#705832');
          // Base shockwave chevron lines below triangle
          P.hl(rbCx - 6, rbCy + 4, 13, ready ? '#ffe888' : '#584428');
          P.hl(rbCx - 4, rbCy + 7, 9, ready ? '#ffd23a' : '#463620');
        }

        // Physical paddle-pushing embodiment: Abibyan grips & pushes the bamboo paddle with BOTH paws
        // Power-Pop phases: anticipation crouch (0.18..0.24) -> upward slam thrust (0.06..0.18) -> settle (0..0.06)
        const popCrouch = powerPop > 0.18;
        const popThrust = powerPop > 0.06 && powerPop <= 0.18;
        const popSettle = powerPop > 0 && powerPop <= 0.06;
        const recoilY = padHitT > 0 ? Math.round((padHitT / 0.14) * 1.6) : 0;
        const lungeY = (popCrouch ? 3 : popThrust ? -8 : popSettle ? -2 : 0) + recoilY;
        const pStyle = popFlash > 0 ? 'pop' : wideT > 0 ? 'wide' : 'normal';
        const pSpr = paddleSpr(pw, pStyle);
        const pLeft = Math.round(px - (pw + 4) / 2), pTop = Math.round(padY - 4 + lungeY);
        const leanPx = Math.round(clamp(padLean + padVx / 90, -2, 2));
        let sprM = null;
        if (hurtInv <= 0 || ((Math.floor(t * 16) & 1) === 0)) {
          const p = mp(0.52, { legs: 'stand', pose: 'idle' });
          const effS = Math.max(0.28, (p.s || 0.52));
          const gripMy = clamp(Math.round((padY + lungeY + 3 - abY) / effS), -90, -68);
          p.armL = [-21, gripMy, 1];
          p.armR = [21, gripMy, 1];
          if (Math.abs(padVx) > 10 && !popCrouch && !popThrust) {
            p.legs = 'rn' + (Math.floor(stride) % 6);
            p.wdir = padVx > 0 ? 1 : -1;
            p.hx = clamp(Math.round(padVx / 44) + Math.round(padLean), -3, 3);
            p.ear = padVx > 0 ? 2 : -2;
          } else if (Math.abs(padLean) > 0.25) {
            p.hx = leanPx;
            p.ear = leanPx > 0 ? 1 : -1;
          }
          const lookBall = balls[0];
          const lx = lookBall ? clamp(Math.round((lookBall.x - px) / 28), -1, 1) : 0;
          p.eyes = { mode: 'open', look: [lx, -1] };
          if (popCrouch) {
            p.legs = 'spread';
            p.bob = 2;
            p.eyes = { mode: 'wide', look: [lx, -1] };
            p.ear = -1;
          } else if (popThrust) {
            p.legs = 'spread';
            p.bob = -4;
            p.eyes = { mode: 'wide', look: [0, -1], brow: 'up' };
            p.mouth = 'o';
            p.ear = 2;
          } else if (popSettle) {
            p.legs = 'spread';
            p.bob = -1;
            p.ear = 1;
          } else if (padHitT > 0) {
            p.legs = 'spread';
            p.bob = 1;
            p.eyes = { mode: 'wide', look: [lx, -1] };
          }
          if (moodT > 0 && mood === 'happy') {
            p.eyes = { mode: 'happy' };
            p.mouth = 'laugh';
            p.ear = 1;
          } else if (moodT > 0 && mood === 'hurt') {
            p.mouth = 'wavy';
            p.ear = -1;
          }
          if (api.over_) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
          // 1. Contact shadow beneath Abibyan's feet
          P.shadow(Math.round(px), abY + 1, popCrouch ? 12 : 10, 2, 0.36);
          // 2. Draw Abibyan and capture hand anchors
          sprM = drawM(ctx, p, Math.round(px), abY + (popCrouch ? 2 : popThrust ? -3 : popSettle ? -1 : 0) + (padHitT > 0 ? 1 : 0), abSq);
        }

        // 3. Sculpted SPX Bamboo & Gold Bumper-Shield gripped in front of Abibyan
        P.r(pLeft + 2, pTop + 3, pw + 4, 8, SHADOW_COL);
        if (popFlash > 0) mgDiffuse(ctx, px, pTop + 4, Math.round(pw * 0.72), 12, '#ffe066', 0.5);
        else if (popCd <= 0) mgDiffuse(ctx, px, pTop + 6, Math.round(pw * 0.56), 10, '#ffd248', 0.16 + Math.sin(t * 4.2) * 0.04);
        ctx.drawImage(pSpr, pLeft, pTop);

        // Sticky green slime drips on paddle during Cheeps booger debuff
        if (slimeSlowT > 0) {
          const sdOff = Math.floor(t * 5) % 2;
          P.hl(pLeft + 4, pTop + 1, pw - 4, '#8cff38');
          P.r(pLeft + 6, pTop + 2, 2, 5 + sdOff, '#7cd82a');
          P.p(pLeft + 6, pTop + 6 + sdOff, '#2a1230');
          P.r(pLeft + Math.round(pw * 0.5), pTop + 3, 3, 5 - sdOff, '#9aff44');
          P.r(pLeft + pw - 6, pTop + 2, 2, 4 + sdOff, '#7cd82a');
        }

        // Active Magnet rim glint along top edge of paddle
        if (magnetT > 0) {
          const mPulse = 0.5 + 0.5 * Math.sin(t * 11);
          mgDiffuse(ctx, px, pTop + 2, Math.round(pw * 0.62), 7, '#ffd248', 0.22 + mPulse * 0.16);
          ctx.globalAlpha = 0.65 + mPulse * 0.35;
          P.hl(pLeft + 5, pTop + 1, pw - 6, '#ffe066');
          const mScan = Math.floor(t * 36) % Math.max(8, pw - 10);
          P.r(pLeft + 5 + mScan, pTop, 3, 2, '#ffffff');
          ctx.globalAlpha = 1;
          // Tiny rising magnetic arc pips
          const mpOff = Math.floor(t * 18) % 5;
          P.p(pLeft + 8, pTop - 1 - mpOff, '#ffe888');
          P.p(pLeft + pw - 5, pTop - 1 - ((mpOff + 2) % 5), '#ffe888');
        }
        // Active Shield rim glint along bottom edge of paddle
        if (shieldCharges > 0) {
          const sPulse = 0.5 + 0.5 * Math.sin(t * 9);
          ctx.globalAlpha = 0.55 + sPulse * 0.35;
          P.hl(pLeft + 6, pTop + 8, pw - 8, '#3ee09c');
          const sScan = Math.floor(t * 28) % Math.max(8, pw - 10);
          P.r(pLeft + 6 + sScan, pTop + 8, 3, 1, '#d8fff0');
          ctx.globalAlpha = 1;
        }

        // Paddle impact horizontal shockwave ripples
        for (let i = 0; i < padRipples.length; i++) {
          const rp = padRipples[i];
          const prog = rp.t / rp.maxT;
          const rw = Math.round(6 + rp.w * prog);
          const rx0 = Math.round(rp.x - rw / 2);
          const ry0 = Math.round(rp.y);
          ctx.globalAlpha = (1 - prog) * 0.85;
          P.hl(rx0, ry0, rw, rp.col);
          if (prog < 0.65) {
            P.hl(rx0 + Math.round(rw * 0.2), ry0 - 1, Math.round(rw * 0.6), '#ffffff');
          }
          // Crisp outer shockwave bracket pips
          P.r(rx0 - 1, ry0 - 1, 2, 3, '#ffffff');
          P.r(rx0 + rw - 1, ry0 - 1, 2, 3, '#ffffff');
        }
        // Golden Power-Pop upward shockwave crescents
        for (let i = 0; i < crescents.length; i++) {
          const cr = crescents[i];
          const pr = clamp(cr.t / cr.maxT, 0, 1);
          const cw = Math.round(cr.w * (0.65 + pr * 0.72));
          const cyBase = Math.round(cr.y - 4 - pr * 18);
          const half = Math.max(6, Math.round(cw * 0.5));
          ctx.globalAlpha = (1 - pr) * 0.92;
          for (let dx = -half; dx <= half; dx += 2) {
            const nf = dx / half;
            const curveY = Math.round(nf * nf * (5 + pr * 4));
            const wx = Math.round(cr.x + dx);
            const wy = cyBase + curveY;
            P.r(wx, wy, 2, 2, Math.abs(nf) < 0.55 ? '#ffffff' : '#fff088');
            P.p(wx, wy + 2, '#ffd23a');
            if (pr < 0.6 && Math.abs(nf) < 0.75) P.p(wx, wy + 3, '#ff9c28');
          }
        }
        ctx.globalAlpha = 1;

        // Glowing carved emerald temple barrier shield below paddle
        if (shieldCharges > 0) {
          const shY = padY + 34;
          mgDiffuse(ctx, 90, shY, 72, 6, '#3ee09c', 0.22 + Math.sin(t * 6) * 0.06);
          P.hl(WALL_L + 2, shY, WALL_R - WALL_L - 4, '#24a874');
          P.hl(WALL_L + 2, shY + 1, WALL_R - WALL_L - 4, '#9effd8');
          for (let nx = WALL_L + 10; nx < WALL_R - 8; nx += 20) {
            const spark = ((Math.floor(t * 8) + nx) & 1) === 0;
            P.r(nx - 1, shY - 1, 3, 4, spark ? '#ffffff' : '#64f4e8');
          }
        }

        // 4. Welded paw-knuckle wraps OVER the bottom rim of the bamboo paddle
        if (sprM) {
          const hands = [];
          if (sprM.handL) hands.push(sprM.handL);
          if (sprM.handR) hands.push(sprM.handR);
          for (let i = 0; i < hands.length; i++) {
            const hx = Math.round(px + hands[i].x) - 2;
            const hy = Math.round(pTop + 5);
            P.hl(hx, hy - 1, 4, '#2a1d20');
            P.r(hx, hy, 4, 2, '#e2c2a8');
            P.hl(hx, hy + 2, 4, '#c99c80');
            P.hl(hx, hy + 3, 4, '#2a1d20');
          }
        }

        // Twin Laser Coconut Blasters mounted on paddle tips when active
        if (laserT > 0) {
          const blSpr = blasterSpr();
          ctx.drawImage(blSpr, pLeft - 1, pTop - 6);
          ctx.drawImage(blSpr, pLeft + pw - 2, pTop - 6);
        }

        // Spinning 3D Coconut-Gold Orbs, comet trails (PX.rot90 frames) & stuck aim trajectory preview
        for (let i = 0; i < balls.length; i++) {
          const bl = balls[i];
          if (bl.stuck) {
            // Crisp swaying dotted golden aim trajectory preview (6 dots, 10px spacing, side-wall bounce)
            const ang = serveAngle(bl, t);
            let dx = Math.sin(ang), dy = -Math.cos(ang);
            let tx = bl.x, ty = bl.y;
            for (let di = 1; di <= 6; di++) {
              tx += dx * 10;
              ty += dy * 10;
              if (tx - BALL_R < WALL_L) { tx = WALL_L + BALL_R + (WALL_L + BALL_R - tx); dx = -dx; }
              else if (tx + BALL_R > WALL_R) { tx = WALL_R - BALL_R - (tx - (WALL_R - BALL_R)); dx = -dx; }
              ctx.globalAlpha = 0.92 - di * 0.11;
              P.r(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3, di <= 2 ? '#ffffff' : '#ffe066');
              P.p(Math.round(tx), Math.round(ty), '#ffffff');
            }
            ctx.globalAlpha = 1;
          }
          const isFire = fireT > 0;
          const isSuper = bl.superLeft > 0;
          // Dynamic color-shifting afterimage ribbon (gold -> fiery orange -> cyan-white as volley combo grows)
          const tLen = bl.trail.length;
          for (let j = tLen - 1; j >= 0; j--) {
            const tr = bl.trail[j];
            const ratio = 1 - (j + 1) / (tLen + 1);
            let trCol;
            if (isFire) {
              trCol = ratio > 0.65 ? '#fff4a8' : ratio > 0.32 ? '#ff9e28' : '#e84818';
            } else if (isSuper) {
              trCol = ratio > 0.62 ? '#ffffff' : ratio > 0.32 ? '#fff6a8' : '#ffd23a';
            } else if (combo >= 8) {
              trCol = ratio > 0.62 ? '#ffffff' : ratio > 0.32 ? '#9ef6ff' : '#36d8ff';
            } else if (combo >= 4) {
              trCol = ratio > 0.62 ? '#fff098' : ratio > 0.32 ? '#ff9e2c' : '#e85a1c';
            } else {
              trCol = ratio > 0.65 ? '#fff4a8' : ratio > 0.32 ? '#ffd23a' : '#c88e1e';
            }
            const r = Math.max(1, Math.round(BALL_R * (0.28 + ratio * 0.68)));
            // Interpolated bridge dot for smooth continuous pixel ribbon on fast rallies
            if (j < tLen - 1) {
              const trPrev = bl.trail[j + 1];
              const mx = Math.round((tr.x + trPrev.x) * 0.5);
              const my = Math.round((tr.y + trPrev.y) * 0.5);
              ctx.globalAlpha = ratio * 0.34;
              P.circ(mx, my, Math.max(1, r - 1), trCol);
            }
            ctx.globalAlpha = ratio * (isFire || isSuper || combo >= 8 ? 0.66 : 0.54);
            P.circ(Math.round(tr.x), Math.round(tr.y), r, trCol);
            if (j <= 2 && (isFire || isSuper || combo >= 4)) {
              ctx.globalAlpha = ratio * 0.72;
              P.p(Math.round(tr.x), Math.round(tr.y), '#ffffff');
            }
          }
          ctx.globalAlpha = 1;
          const bx0 = Math.round(bl.x), by0 = Math.round(bl.y);
          const auraCol = isFire ? '#ff7828' : isSuper ? '#ffffff' : combo >= 8 ? '#66eeff' : combo >= 4 ? '#ff9c38' : '#ffd23a';
          P.circ(bx0 + 2, by0 + 3, 4, SHADOW_COL);
          mgDiffuse(ctx, bx0, by0, isFire || isSuper || combo >= 8 ? 15 : 11, isFire || isSuper || combo >= 8 ? 15 : 11, auraCol, isSuper || isFire || combo >= 8 ? 0.54 : 0.28);
          const kind = isFire ? 'fire' : isSuper ? 'super' : 'normal';
          const oSpr = ballSpr(kind, Math.floor(bl.spin) & 3);
          ctx.drawImage(oSpr, bx0 - 5, by0 - 5);
        }

        // Minimalist active power-up timer pips (clear of top HUD, y >= 62)
        const hudY = tall ? 66 : 64;
        let lPipY = hudY;
        if (fireT > 0) {
          P.r(WALL_L + 4, lPipY, Math.round((fireT / 5) * 26), 3, '#ff7828');
          lPipY += 5;
        }
        if (laserT > 0) {
          P.r(WALL_L + 4, lPipY, Math.round((laserT / 6) * 26), 3, '#4ae4ff');
          lPipY += 5;
        }
        if (magnetT > 0) {
          P.r(WALL_L + 4, lPipY, Math.round((magnetT / 7) * 26), 3, '#ffd248');
        }
        let rPipY = hudY;
        if (wideT > 0) {
          P.r(WALL_R - 4 - Math.round((wideT / 8) * 26), rPipY, Math.round((wideT / 8) * 26), 3, '#78e4ff');
          rPipY += 5;
        }
        if (shieldCharges > 0) {
          P.r(WALL_R - 14, rPipY, 10, 3, '#fff2a8');
        }
      },
      down(x, y) {
        hideTip();
        if (tall && x >= WALL_R - 32 && x <= WALL_R - 1 && y >= ch - 44 && y <= ch - 6) {
          triggerPowerPop();
          return;
        }
        padDrag = true;
        downX = x;
        downY = y;
        downT = M.gT || 0;
        didDrag = false;
        launchStuckBalls();
        const tx = slimeSlowT > 0 ? px + (x - px) * 0.65 : x;
        px = clamp(tx, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
      },
      secondTap() {
        hideTip();
        triggerPowerPop();
      },
      move(x, y) {
        if (!padDrag) return;
        hideTip();
        if (!didDrag && Math.hypot(x - downX, y - downY) >= 8) didDrag = true;
        if (downY - y >= 14) {
          triggerPowerPop();
          downY = y;
          didDrag = true;
        }
        const tx = slimeSlowT > 0 ? px + (x - px) * 0.65 : x;
        px = clamp(tx, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
      },
      up() {
        if (padDrag && !didDrag && ((M.gT || 0) - downT) < 0.22) {
          if (!tall || Math.abs(downX - px) <= pw * 0.7) {
            triggerPowerPop();
          }
        }
        padDrag = false;
      },
      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') keys.l = !!d;
        else if (k === 'ArrowRight' || k === 'KeyD') keys.r = !!d;
        else if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) triggerPowerPop();
      },
      st: () => ({
        px, pw, padY, abY,
        balls: balls.length,
        bricksLeft: bricks.length,
        bumpers: bumpers.length,
        boss: !!boss,
        bossHp: boss ? boss.hp : 0,
        bossPhase: boss ? boss.phase : 0,
        powerPop, fireT, wideT, laserT, noHitT,
        combo, shield: shieldCharges, magnetT,
      }),
    };
    return g;
  }

  return Pong;
});
