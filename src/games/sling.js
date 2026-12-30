'use strict';
MINI.register('sling', (M) => {
  const { RW, RH, pick, rnd, clamp, once, SPX, IT, snd, laterSfx, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, pxText, ARTG, api } = M;

  const WALL_L = 6, WALL_R = RW - 6;
  const SLING_X = 90;
  const FORK_L = SLING_X - 10, FORK_R = SLING_X + 10;
  const GRAVITY = 285;
  const MAX_PULL = 42;
  const MIN_PULL = 10;
  const SPEED_SCALE = 8.4;
  const COCO_R = 5;
  const TREMOR_DELAY = 2.2;

  const SL_SKIES = [
    ['#2074cc', '#3896e4', '#5cb6f2', '#8cd4f8', '#bceaf8', '#e6f6e8', '#fff4cc'], // Lagoon Pier
    ['#4a2868', '#8c3c72', '#cc5662', '#ea8048', '#f8b252', '#fcd680', '#fff0b4'], // Sunset Jungle Cove
    ['#101230', '#201842', '#3c2254', '#6c3252', '#a84c46', '#e07a44', '#f8b85c'], // Volcano Dusk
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

  // Organic curved ridge helper (no flat triangles)
  function drawCurvedRidge(P, x0, x1, baseY, maxH, seed, bodyCol, rimCol, midCol) {
    const span = x1 - x0;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / span;
      const env = Math.pow(Math.sin(u * Math.PI), 0.78);
      const ridge = 0.68 + 0.22 * Math.sin(u * Math.PI * 3.0 + seed) + 0.14 * Math.sin(u * Math.PI * 7.2 + seed * 2.1) + 0.06 * Math.cos(u * Math.PI * 13.0 + seed * 0.7);
      const h = Math.round(maxH * env * Math.max(0, ridge));
      if (h > 0) {
        const topY = baseY - h;
        P.vl(x, topY, h, bodyCol);
        if (midCol && h > 6) P.vl(x, topY + 2, Math.min(h - 2, Math.floor(h * 0.45)), midCol);
        if (rimCol) P.p(x, topY, rimCol);
      }
    }
  }

  function drawDistantPalm(P, px, baseY, h, col, hiCol) {
    const sway = (px % 2 === 0) ? 2 : -2;
    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h);
      const cx = px + Math.round(Math.sin(t * 1.4) * sway);
      P.p(cx, baseY - i, col);
      if (i < h * 0.6) P.p(cx + (sway > 0 ? 1 : -1), baseY - i, col);
    }
    const tx = px + Math.round(Math.sin(1.4) * sway);
    const ty = baseY - h;
    P.hl(tx - 6, ty, 13, col);
    P.hl(tx - 5, ty - 1, 11, hiCol || col);
    P.hl(tx - 7, ty + 1, 4, col);
    P.hl(tx + 4, ty + 1, 4, col);
    P.p(tx - 8, ty + 2, col);
    P.p(tx + 8, ty + 2, col);
  }

  function bgSling(ch = RH, biome = 0) {
    const b = biome % 3;
    return once('bgSling_v2_' + ch + '_' + b, () => tile(RW, ch, (P, x) => {
      const horY = ch - 94;
      mgSkyBand(P, 0, horY + 2, SL_SKIES[b]);

      if (b === 0) {
        // Lagoon Pier: warm tropical sky, distant multi-ridge volcanic islands
        const sunY = ch > RH ? 88 : 66;
        x.globalAlpha = 0.28; P.circ(140, sunY, 22, '#fff8d4'); x.globalAlpha = 1;
        P.circ(140, sunY, 12, '#ffe474'); P.circ(137, sunY - 3, 5, '#fffce6');

        // Far hazy archipelago
        drawCurvedRidge(P, 6, 86, horY, 26, 0.8, '#588cb0', '#a8d4e8', '#6ca4c4');
        drawCurvedRidge(P, 96, 174, horY, 34, 2.3, '#4e80a4', '#9ecce4', '#6098bc');
        // Closer lush green cove ridges
        drawCurvedRidge(P, 0, 62, horY, 16, 1.5, '#3c7a6c', '#74b898', '#4c927e');
        drawCurvedRidge(P, 118, 179, horY, 22, 3.1, '#347064', '#6eb292', '#448a78');
        // Distant palm silhouettes
        drawDistantPalm(P, 26, horY - 12, 11, '#2a5e52', '#428470');
        drawDistantPalm(P, 146, horY - 16, 13, '#265448', '#3e7c6a');
        drawDistantPalm(P, 158, horY - 14, 10, '#2a5c50', '#448470');
      } else if (b === 1) {
        // Sunset Jungle Cove: low glowing sunset sun + warm layered cove hills
        const sunY = horY - 14;
        x.globalAlpha = 0.30; P.circ(90, sunY, 28, '#ffd28a'); x.globalAlpha = 1;
        P.circ(90, sunY, 16, '#ffb85c'); P.circ(88, sunY - 3, 8, '#fff2b0');

        drawCurvedRidge(P, -4, 78, horY, 32, 1.2, '#623656', '#c8726e', '#7c4462');
        drawCurvedRidge(P, 102, 184, horY, 38, 2.9, '#562e4e', '#bc6868', '#703c5a');
        drawCurvedRidge(P, 0, 56, horY, 18, 0.4, '#36263a', '#8c5460', '#483248');
        drawCurvedRidge(P, 126, 180, horY, 20, 4.1, '#322238', '#864e5a', '#442e44');
        drawDistantPalm(P, 20, horY - 15, 13, '#22182a', '#4a3242');
        drawDistantPalm(P, 152, horY - 17, 14, '#22182a', '#4a3242');
        drawDistantPalm(P, 164, horY - 13, 10, '#261a2c', '#523648');
      } else {
        // Volcano Dusk: stars, crescent moon, organic caldera silhouette
        for (let k = 0; k < 34; k++) {
          const sx = Math.floor(PX.hash(k, 1, 93) * RW);
          const sy = 12 + Math.floor(PX.hash(k, 2, 93) * Math.max(60, horY - 70));
          P.p(sx, sy, k % 5 === 0 ? '#fff8dc' : k % 3 === 0 ? '#ffd8b0' : '#c8b8f0');
        }
        const moonY = ch > RH ? 88 : 56;
        P.circ(38, moonY, 9, '#fff0b8');
        P.circ(42, moonY - 2, 8, SL_SKIES[2][1]);

        // Smooth curved volcanic caldera (not a flat triangle)
        drawCurvedRidge(P, 4, 176, horY, 54, 1.55, '#26162c', '#6e3a4c', '#3c2038');
        // Flatten & indent glowing crater rim gently at center
        for (let cx = 78; cx <= 102; cx++) {
          const d = Math.abs(cx - 90);
          const rimY = horY - 50 + Math.floor((d * d) / 36);
          if (d < 8) {
            P.r(cx, rimY - 2, 1, 4, d < 5 ? '#ffae42' : '#e05832');
            P.p(cx, rimY - 3, '#ffe478');
          }
        }
        // Subtle glowing lava veins descending slope
        const veins = [[88, horY - 46], [87, horY - 42], [86, horY - 38], [87, horY - 33], [93, horY - 45], [95, horY - 40], [96, horY - 36]];
        for (const [vx, vy] of veins) {
          P.p(vx, vy, '#ff8038');
          P.p(vx + 1, vy + 1, '#a83428');
        }
        // Foreground headland ridges
        drawCurvedRidge(P, -4, 54, horY, 20, 0.7, '#1c1022', '#4c2c3c', '#2a182e');
        drawCurvedRidge(P, 130, 184, horY, 22, 2.5, '#1c1022', '#4c2c3c', '#2a182e');
        drawDistantPalm(P, 18, horY - 14, 11, '#140c1a', '#3a2232');
        drawDistantPalm(P, 160, horY - 16, 12, '#140c1a', '#3a2232');
      }

      // Base ocean fill behind live animated waves
      const seaCol = b === 2 ? '#1c142a' : b === 1 ? '#26506c' : '#18789e';
      P.r(0, horY, RW, ch - horY, seaCol);
    }));
  }

  function deckTile(biome = 0) {
    const b = biome % 3;
    return once('slingDeck_v2_' + b, () => tile(RW, 48, (P) => {
      const top = b === 2 ? '#5a3f4a' : b === 1 ? '#96623c' : '#cf9652';
      const mid = b === 2 ? '#3d2a34' : b === 1 ? '#6e4628' : '#a46e38';
      const hi = b === 2 ? '#886472' : b === 1 ? '#c68a58' : '#ecc07c';
      const sh = b === 2 ? '#241820' : b === 1 ? '#422816' : '#6c421e';
      const out = '#24161a';

      // Deep under-pier shadow strip & wooden pilings
      P.r(0, 14, RW, 34, out);
      P.r(0, 14, RW, 34, b === 2 ? '#140e1c' : b === 1 ? '#1c384a' : '#125a78');

      // Heavy wooden pilings dropping into the lagoon
      for (const px of [18, 56, 124, 162]) {
        P.r(px - 4, 10, 9, 38, out);
        P.r(px - 3, 10, 7, 38, sh);
        P.r(px - 2, 10, 3, 38, mid);
        P.r(px - 2, 10, 1, 38, hi);
        // Rope wrap band
        P.hl(px - 4, 18, 9, '#d8b478');
        P.hl(px - 4, 19, 9, '#9a7842');
      }

      // Pier deck apron & horizontal planks
      P.r(0, 0, RW, 16, out);
      P.r(0, 1, RW, 6, top);
      P.hl(0, 1, RW, hi);
      P.hl(0, 6, RW, sh);
      P.r(0, 7, RW, 8, mid);
      P.hl(0, 7, RW, top);
      P.hl(0, 14, RW, sh);

      // Vertical plank seams, wood grain & brass nails
      for (let x = 0; x < RW; x += 15) {
        P.vl(x, 1, 6, sh);
        P.vl(x + 7, 7, 8, out);
        P.p(x + 2, 3, out);
        P.p(x + 12, 3, out);
        P.p(x + 3, 9, out);
        P.p(x + 12, 12, out);
        // Subtle wood grain line
        P.hl(x + 4, 4, 6, hi);
        P.hl(x + 2, 11, 5, sh);
      }

      // Left & right wooden mooring bollards
      for (const bx of [16, RW - 16]) {
        P.r(bx - 4, 1, 8, 9, out);
        P.r(bx - 3, 2, 6, 7, mid);
        P.r(bx - 3, 2, 2, 7, hi);
        P.hl(bx - 4, 0, 8, out);
        P.hl(bx - 3, 1, 6, hi);
        // Coiled rope
        P.hl(bx - 4, 6, 8, '#e2be82');
        P.hl(bx - 4, 7, 8, '#a48046');
      }
    }));
  }

  // ---------- 3D SPX Sprites (cached via once) ----------
  function slingSpr(wide) {
    return once('slingY_' + (wide ? 'w' : 'n'), () => SPX(36, 40, (a) => {
      const sp = wide ? 3 : 0;
      const wood = a.mat('slW', '#8a5228', 1, { spec: 0.35, rim: 0.25, bounce: 0.15 });
      const vine = a.mat('slV', '#4ea836', 2, { spec: 0.28, rim: 0.28 });
      const brass = a.mat('slB', '#e0a838', 0, { spec: 0.75, rim: 0.3 });
      // Main handle trunk
      a.tube([[18, 38, 3.6], [18, 30, 3.2], [18, 22, 3.0]], IT, wood);
      // Left & right carved curved Y-forks
      a.tube([[17, 23, 2.8], [13 - sp * 0.4, 17, 2.5], [8 - sp, 10, 2.2], [8 - sp, 5, 2.1]], IT, wood);
      a.tube([[19, 23, 2.8], [23 + sp * 0.4, 17, 2.5], [28 + sp, 10, 2.2], [28 + sp, 5, 2.1]], IT, wood);
      // Leafy vine wraps at grip & fork tips
      a.rbox(14, 24, 22, 27, 1, IT, vine);
      a.rbox(5 - sp, 7, 11 - sp, 10, 1, IT, vine);
      a.rbox(25 + sp, 7, 31 + sp, 10, 1, IT, vine);
      // Brass studs
      a.ell(18, 25.5, 1.3, 1.3, IT, brass);
      a.ell(8 - sp, 8.5, 1.1, 1.1, IT, brass);
      a.ell(28 + sp, 8.5, 1.1, 1.1, IT, brass);
    }, (d) => {
      const sp = wide ? 3 : 0;
      // Wood grain lines & crisp speculars
      d.px(16, 29, '#c48652'); d.px(16, 31, '#c48652'); d.px(16, 34, '#c48652');
      d.px(19, 30, '#4e2c14'); d.px(19, 33, '#4e2c14'); d.px(19, 36, '#4e2c14');
      // Sprouting little leaf on left grip
      d.px(13, 23, '#7ae04e'); d.px(12, 22, '#9cf870');
      d.px(23, 24, '#7ae04e'); d.px(24, 23, '#9cf870');
      // Brass glints
      d.px(17, 25, '#fff4b0');
      d.px(7 - sp, 8, '#fff4b0');
      d.px(27 + sp, 8, '#fff4b0');
    }));
  }

  function pouchSpr() {
    return once('slingPouch', () => SPX(12, 10, (a) => {
      const lea = a.mat('slP', '#704020', 2, { spec: 0.35, rim: 0.25 });
      const rim = a.mat('slPr', '#b87640', 0, { spec: 0.4 });
      a.ell(6, 5, 4.6, 3.3, IT, lea);
      a.rbox(2, 3.5, 10, 5.5, 1, IT, rim);
    }, (d) => {
      d.px(4, 4, '#e0a870'); d.px(7, 4, '#e0a870');
      d.px(3, 5, '#3b2010'); d.px(8, 5, '#3b2010');
    }));
  }

  function barrelSpr() {
    return once('slBarrel_v2', () => SPX(22, 22, (a) => {
      const wd = a.mat('brW', '#9c6030', 1, { spec: 0.28, rim: 0.22, bounce: 0.14 });
      const ir = a.mat('brI', '#4c5868', 0, { spec: 0.65, rim: 0.3 });
      // Curved barrel silhouette
      a.ell(11, 11, 8.2, 9.0, IT, wd);
      // Iron hoops
      a.rbox(3, 5.2, 19, 7.6, 1, IT, ir);
      a.rbox(3, 14.4, 19, 16.8, 1, IT, ir);
    }, (d) => {
      // Wood stave seams
      for (let y = 3; y <= 18; y++) {
        d.px(8, y, '#5e3418');
        d.px(14, y, '#5e3418');
        if (y > 4 && y < 17) d.px(6, y, '#ca8e54');
      }
      // Iron hoop rivets & speculars
      for (const ry of [6, 15]) {
        d.px(5, ry, '#b8c8dc'); d.px(11, ry, '#dce8f6'); d.px(16, ry, '#b8c8dc');
        d.hline(6, 15, ry, '#7a8a9e');
      }
      // Painted pirate skull emblem
      d.hline(9, 12, 9, '#f6eee0');
      d.hline(8, 13, 10, '#f6eee0');
      d.hline(8, 13, 11, '#f6eee0');
      d.hline(9, 12, 12, '#f6eee0');
      d.px(9, 10, '#2a1820'); d.px(12, 10, '#2a1820');
      d.px(10, 12, '#2a1820'); d.px(11, 12, '#2a1820');
    }));
  }

  function pinataSpr() {
    return once('slPinata_v2', () => SPX(24, 24, (a) => {
      const pk = a.mat('pnP', '#f04a7e', 2, { spec: 0.4, rim: 0.3 });
      const yl = a.mat('pnY', '#ffd238', 2, { spec: 0.45, rim: 0.3 });
      const tl = a.mat('pnT', '#38d49c', 2, { spec: 0.38, rim: 0.3 });
      // Star-ear festive cones
      a.poly([[12, 1], [15, 7], [9, 7]], IT, yl);
      a.poly([[2, 10], [8, 8], [8, 14]], IT, tl);
      a.poly([[22, 10], [16, 8], [16, 14]], IT, pk);
      // Striped round-diamond body
      a.ell(12, 12, 7.6, 7.2, IT, pk);
    }, (d) => {
      // Bright festive horizontal crepe stripes
      d.hline(7, 17, 7, '#ff568a');
      d.hline(6, 18, 9, '#ffd844'); d.hline(6, 18, 10, '#f8b824');
      d.hline(5, 19, 11, '#3ee0a4'); d.hline(5, 19, 12, '#28b888');
      d.hline(6, 18, 13, '#58b8ff'); d.hline(6, 18, 14, '#3a90e0');
      d.hline(7, 17, 15, '#ff8844'); d.hline(8, 16, 16, '#ffe066');
      // White sparkle highlights
      d.px(12, 2, '#fff8dc');
      d.px(9, 9, '#fffce8'); d.px(8, 11, '#d8fff0');
    }));
  }

  function toucanSpr(fr) {
    return once('slToucan_' + fr, () => SPX(22, 16, (a) => {
      const wy = fr ? -3 : 2;
      const body = a.mat('tcB', '#262436', 2, { spec: 0.5, rim: 0.32 });
      const chst = a.mat('tcC', '#fff4d4', 2, { spec: 0.35, rim: 0.28 });
      const beak = a.mat('tcK', '#ff8c28', 0, { spec: 0.55, rim: 0.35 });
      const tipB = a.mat('tcT', '#e83828', 0, { spec: 0.45 });
      // Tail feathers
      a.poly([[1, 8], [6, 7], [6, 11], [1, 12]], IT, body);
      // Body & white chest
      a.ell(9, 9, 5.2, 4.0, IT, body);
      a.ell(11.2, 9.2, 3.0, 2.8, IT, chst);
      // Head
      a.ell(12, 6.2, 3.4, 3.2, IT, body);
      // Huge colorful curved beak
      a.poly([[14, 4.2], [20.5, 5.4], [21.5, 7.6], [14.5, 7.8]], IT, beak);
      a.poly([[18.5, 5.2], [21.2, 6.8], [19.8, 7.8], [18.0, 7.4]], IT, tipB);
      // Flapping wing
      a.poly([[5, 8], [11, 6], [9, 9 + wy], [3, 10 + wy]], IT, body);
    }, (d) => {
      d.px(13, 5, '#46e0ff'); d.px(12, 5, '#14121a');
      d.px(13, 4, '#ffffff');
      d.hline(15, 18, 5, '#ffd844');
      d.px(19, 6, '#ffe066');
      d.px(8, 7, '#586088');
    }));
  }

  function decoySpr() {
    return once('slDecoy_v2', () => SPX(22, 22, (a) => {
      const grn = a.mat('dcG', '#64b82c', 2, { spec: 0.35, rim: 0.32 });
      const dark = a.mat('dcD', '#3c7a1a', 2, { spec: 0.2 });
      // Olive-green mischief plush body + ear tufts
      a.ell(6, 5.5, 2.4, 2.6, IT, dark);
      a.ell(16, 5.5, 2.4, 2.6, IT, dark);
      a.ell(11, 12, 7.4, 7.0, IT, grn);
    }, (d) => {
      // Goofy mischief eyes
      d.hline(7, 9, 9, '#fffef0'); d.hline(7, 9, 10, '#fffef0'); d.hline(7, 9, 11, '#fffef0');
      d.hline(13, 15, 9, '#fffef0'); d.hline(13, 15, 10, '#fffef0'); d.hline(13, 15, 11, '#fffef0');
      d.px(8, 10, '#1a2810'); d.px(14, 10, '#1a2810');
      // Mischief grin
      d.hline(8, 14, 14, '#1c3410');
      d.px(7, 13, '#1c3410'); d.px(15, 13, '#1c3410');
      d.px(10, 14, '#f8f4e0'); d.px(12, 14, '#f8f4e0');
      // Highlight tuft
      d.hline(9, 12, 6, '#a4f458');
    }));
  }

  function drawBambooWall(P, x, ch, flashT) {
    const col = flashT > 0 ? '#d8ff72' : '#588c3c';
    const hi = flashT > 0 ? '#ffffff' : '#96d062';
    const sh = flashT > 0 ? '#84d034' : '#2e5220';
    P.r(x, 0, 6, ch, sh);
    P.r(x + 1, 0, 4, ch, col);
    P.r(x + 1, 0, 1, ch, hi);
    for (let y = 18; y < ch; y += 28) {
      P.hl(x, y, 6, '#203418');
      P.hl(x, y + 1, 6, hi);
      const dir = x < 90 ? 1 : -1;
      const lx = dir > 0 ? x + 6 : x - 3;
      P.r(lx, y - 3, 3, 2, '#4e9638');
      P.p(lx + (dir > 0 ? 3 : -1), y - 4, '#88d85c');
    }
  }

  function drawWindPennant(P, x, y, wind, t) {
    // Tall bamboo pennant pole mounted on right pier post
    P.r(x - 1, y, 2, 22, '#3b2433');
    P.r(x, y + 1, 1, 20, '#8a6034');
    P.p(x - 1, y - 1, '#ffd23a'); P.p(x, y - 1, '#fff4b0');
    const mag = Math.abs(wind);
    if (mag < 0.08) {
      P.r(x + 1, y + 1, 3, 7, '#e8483c');
      P.hl(x + 1, y + 3, 3, '#fff0d0');
      return;
    }
    const dir = wind > 0 ? 1 : -1;
    const len = clamp(Math.round(6 + mag * 0.16), 6, 15);
    const wave = Math.sin(t * (7 + mag * 0.12));
    for (let i = 1; i <= len; i++) {
      const fy = y + 1 + Math.round(wave * (i / len) * 2.2);
      const h = i < len * 0.55 ? 5 : i < len * 0.85 ? 3 : 2;
      const c = (i % 4 < 2) ? '#ff5040' : '#fff4dc';
      P.r(x + dir * i, fy, 1, h, c);
      P.p(x + dir * i, fy + h, '#3b2433');
    }
  }

  function drawChevron(P, x, y, dir, col, out) {
    // Clean pixel chevron arrow (no broken glyphs in pxText!)
    const s = dir > 0 ? 1 : -1;
    P.r(x - 2 * s, y, 3, 1, col);
    P.p(x, y - 2, out); P.p(x + s, y - 1, out); P.p(x + 2 * s, y, out);
    P.p(x + s, y + 1, out); P.p(x, y + 2, out);
    P.p(x, y - 1, col); P.p(x + s, y, col); P.p(x, y + 1, col);
  }

  function drawRedX(P, cx, cy, t) {
    const pulse = (Math.floor(t * 8) & 1) === 0;
    const col = pulse ? '#ff4444' : '#ff8c8c';
    const out = '#2a0c10';
    for (let i = -2; i <= 2; i++) {
      P.p(cx + i, cy + i + 1, out);
      P.p(cx + i, cy - i + 1, out);
    }
    for (let i = -2; i <= 2; i++) {
      P.p(cx + i, cy + i, col);
      P.p(cx + i, cy - i, col);
    }
  }

  function drawTensionRing(P, cx, cy, frac, t) {
    const r = 13;
    const steps = 16;
    const filled = Math.round(frac * steps);
    const col = frac > 0.85 ? '#ff543c' : frac > 0.58 ? '#ffd23a' : '#7ae84c';
    const blink = frac > 0.92 && (Math.floor(t * 14) & 1) === 0;
    for (let i = 0; i < steps; i++) {
      const ang = -Math.PI / 2 + (i / steps) * Math.PI * 2;
      const px = Math.round(cx + Math.cos(ang) * r);
      const py = Math.round(cy + Math.sin(ang) * r);
      if (i < filled) {
        P.r(px, py, 2, 2, '#24161a');
        P.p(px, py, blink ? '#ffffff' : col);
      } else {
        P.p(px, py, 'rgba(36,22,26,0.42)');
      }
    }
  }

  function drawPierLantern(ctx, P, lx, ly, t) {
    // Hanging brass & amber glass dusk lantern on pier post
    P.vl(lx, ly - 16, 16, '#2a1a1c');
    P.hl(lx - 2, ly - 16, 5, '#422c24');
    P.r(lx - 3, ly, 7, 2, '#24161a');
    P.r(lx - 2, ly + 1, 5, 7, '#24161a');
    const flick = 0.85 + Math.sin(t * 9.3) * 0.12 + Math.cos(t * 14.1) * 0.06;
    P.r(lx - 1, ly + 2, 3, 5, flick > 0.9 ? '#fff4b0' : '#ffb844');
    P.p(lx, ly + 3, '#ffffff');
    P.hl(lx - 2, ly + 8, 5, '#24161a');
    mgDiffuse(ctx, lx, ly + 4, 24, 20, '#ffc458', 0.24 * flick, { core: 0.42 });
  }

  function drawOceanWaves(ctx, P, horY, deckY, biome, t) {
    const b = biome % 3;
    const bandA = b === 2 ? '#2c1c36' : b === 1 ? '#36607a' : '#2494b8';
    const bandB = b === 2 ? '#1e1428' : b === 1 ? '#224662' : '#187098';
    const glint = b === 2 ? '#ffa858' : b === 1 ? '#ffce80' : '#a8f2ff';
    const foam = b === 2 ? '#d8b4a8' : b === 1 ? '#ffe8c0' : '#e8fcff';

    P.r(0, horY, RW, Math.max(0, deckY - horY + 12), bandB);
    // Horizontal scrolling wave bands
    for (let row = 0; row < 5; row++) {
      const wy = horY + 3 + row * 12;
      if (wy > deckY + 12) break;
      const spd = 10 + row * 5;
      const off = Math.floor(t * spd * (row % 2 === 0 ? 1 : -1));
      P.r(0, wy, RW, 5, row % 2 === 0 ? bandA : bandB);
      for (let i = -24; i < RW + 24; i += 24) {
        const wx = ((i + off) % (RW + 24) + (RW + 24)) % (RW + 24) - 12;
        const wl = 7 + (row % 3) * 3;
        if (Math.floor(t * 2 + i * 0.1 + row) % 3 !== 0) {
          P.hl(wx, wy + 1, wl, glint);
        }
      }
    }
    // Sunset / moon shimmering reflection column
    if (b === 1 || b === 2) {
      const cx = b === 1 ? 90 : 38;
      for (let ry = horY + 2; ry < deckY; ry += 5) {
        const u = (ry - horY) / Math.max(1, deckY - horY);
        const w = Math.round(14 + u * 26 + Math.sin(t * 4.5 + ry * 0.3) * 4);
        P.hl(cx - Math.floor(w / 2), ry, w, b === 1 ? (u < 0.4 ? '#ffe090' : '#f4a258') : '#d8a878');
      }
    }
    // Lapping white shoreline foam right beneath the pier deck
    const fOff = Math.round(Math.sin(t * 3.1) * 1.4);
    for (let x = 0; x < RW; x += 6) {
      const fy = deckY + 12 + Math.round(Math.sin(t * 3.6 + x * 0.18) * 1.2) + fOff;
      P.hl(x, fy, 4, foam);
    }
  }

  function Sling() {
    let phase, targets, proj, leaves, debris, flashes, ammo, maxAmmo, need, cleared, score, shots, hits, ricochets, wind;
    let holding, dragStart, pullVec, aimAngle, kbCharging, kbPow, aimHoldT;
    let mood, moodT, wallFlashL, wallFlashR, opSq, forkSq, waitT, escapeCooldown, tipT, combo, abHopY, abHopV;
    let demoArc = false, lastFireDir = { x: 0, y: -1 };

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chRef = () => (tall && typeof cv !== 'undefined' && cv ? cv.height : RH);
    const slingY = () => (tall ? chRef() - 46 : RH - 42);
    const forkTopY = () => slingY() - 18;
    const laneTop = () => (tall ? 78 : 62);
    const laneBot = () => (tall ? 188 : 150);

    function targetRadius(kind) {
      return (kind === 'banana' || kind === 'toucan') ? 8 : 9;
    }

    function clearTip() {
      if (tipT > 0) { tipT = 0; tip(null); }
    }

    function launchVelFromPull(px, py) {
      let vx = -px * SPEED_SCALE;
      let vy = -py * SPEED_SCALE;
      const spd = Math.sqrt(vx * vx + vy * vy);
      if (spd > MAX_PULL * SPEED_SCALE) {
        const s = (MAX_PULL * SPEED_SCALE) / spd;
        vx *= s;
        vy *= s;
      }
      if (vy > -120) vy = -120;
      return { vx, vy };
    }

    function spawnDebris(x, y, kind) {
      const count = kind === 'barrel' ? 8 : kind === 'pinata' ? 12 : kind === 'toucan' ? 7 : 6;
      const cols = kind === 'barrel' ? ['#9c6030', '#c88e54', '#5e3418', '#586478', '#b8c8dc']
        : kind === 'pinata' ? ['#ff4a7e', '#ffd238', '#38d49c', '#58b8ff', '#ff8844', '#fff8dc']
        : kind === 'toucan' ? ['#262436', '#fff4d4', '#ff8c28', '#46e0ff']
        : kind === 'decoy' ? ['#64b82c', '#a4f458', '#3c7a1a']
        : ['#ffe040', '#fff8c8', '#ffa820'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + rnd(-0.28, 0.28);
        const spd = rnd(36, 98);
        debris.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rnd(20, 48),
          w: kind === 'barrel' ? (i % 3 === 0 ? 2 : 4) : 2,
          h: kind === 'barrel' ? 2 : (kind === 'pinata' ? 3 : 2),
          c: cols[i % cols.length],
          life: rnd(0.42, 0.85),
          maxL: 0.85,
        });
      }
    }

    function spawnWave(L) {
      const e = easeOf('sling');
      need = Math.min(9, 4 + Math.floor(L / 2));
      maxAmmo = need + Math.max(2, 4 - Math.floor(L / 4)) + (e >= 0.04 ? 1 : 0);
      ammo = maxAmmo;
      cleared = 0;
      targets = [];
      const top = laneTop(), bot = laneBot();
      const rows = Math.min(3, 1 + Math.floor((need + 1) / 3));
      const baseSpd = (20 + L * 3.8) * (1 - e * 0.65);

      for (let i = 0; i < need; i++) {
        const row = i % rows;
        const ry = rows === 1 ? Math.round((top + bot) * 0.45) : Math.round(top + (bot - top) * (row / (rows - 1)));
        const dir = row % 2 === 0 ? 1 : -1;
        const slot = Math.floor(i / rows);
        const cols = Math.ceil(need / rows);
        const spacing = (WALL_R - WALL_L - 30) / Math.max(1, cols);
        const sx = clamp(WALL_L + 17 + slot * spacing + rnd(-6, 6), WALL_L + 15, WALL_R - 15);
        let kind = 'barrel';
        if (i === need - 1 && L >= 1) kind = 'banana';
        else if (L >= 2 && i === 0) kind = 'toucan';
        else if (i % 3 === 1) kind = 'pinata';
        const spd = baseSpd * (kind === 'banana' ? 1.18 : kind === 'toucan' ? 1.24 : kind === 'pinata' ? 1.0 : 0.88);
        targets.push({
          id: i, kind, x: sx, y: ry, baseY: ry,
          vx: dir * spd, r: targetRadius(kind),
          bobPhase: rnd(0, 6.28), bounces: 0,
          maxBounces: 2 + (L >= 5 ? 0 : 1),
          alive: true, decoy: false,
        });
      }

      if (L >= 2) {
        const wMag = Math.min(58, (10 + Math.sqrt(L - 1) * 14) * (1 - e * 0.6));
        wind = (rnd(0, 1) < 0.5 ? -1 : 1) * Math.round(wMag);
      } else {
        wind = 0;
      }
      phase = 'aim';
      proj = null;
      holding = false;
      pullVec = { x: 0, y: 0 };
      aimHoldT = 0;
      kbCharging = false;
      kbPow = 0;
      waitT = 0;
      escapeCooldown = 0;
      api.prog(0);
    }

    function addLeaf() {
      const dir = wind >= 0 ? 1 : -1;
      leaves.push({
        x: dir > 0 ? WALL_L : WALL_R,
        y: rnd(laneTop() - 8, slingY() - 28),
        vx: wind * rnd(0.85, 1.35) + dir * rnd(8, 18),
        vy: rnd(-8, 16),
        c: pick(['#6ac244', '#96dc5c', '#4ca032', '#ffe066']),
        life: rnd(2.2, 4.2),
      });
    }

    function computeTrajectoryDots(ox, oy, vx0, vy0) {
      const dots = [];
      const simWind = wind * 1.15;
      const totalT = 0.58;
      const steps = 10;
      let x = ox, y = oy, vx = vx0, vy = vy0, bounced = false;
      const subDt = 1 / 120;
      const phaseShift = ((M.gT * 2.2) % 1) * (totalT / steps);
      let nextMark = phaseShift;
      for (let t = 0; t <= totalT; t += subDt) {
        vx += simWind * subDt;
        vy += GRAVITY * subDt;
        x += vx * subDt;
        y += vy * subDt;
        if (x < WALL_L + COCO_R) { x = WALL_L + COCO_R + (WALL_L + COCO_R - x); vx = -vx * 0.94; bounced = true; }
        if (x > WALL_R - COCO_R) { x = WALL_R - COCO_R - (x - (WALL_R - COCO_R)); vx = -vx * 0.94; bounced = true; }
        if (t >= nextMark && dots.length < steps) {
          dots.push({ x: Math.round(x), y: Math.round(y), bounced });
          nextMark += totalT / steps;
        }
      }
      return dots;
    }

    function tremorOffset() {
      if (aimHoldT <= TREMOR_DELAY) return { x: 0, y: 0 };
      const k = Math.min(1, (aimHoldT - TREMOR_DELAY) / 1.5);
      return {
        x: Math.sin(M.gT * 12.5) * 3.8 * k,
        y: Math.cos(M.gT * 9.1) * 2.2 * k,
      };
    }

    function fireCoconut(px, py) {
      if (ammo <= 0 || phase !== 'aim') return;
      clearTip();
      const trem = tremorOffset();
      const vel = launchVelFromPull(px + trem.x, py + trem.y);
      const sx = SLING_X, sy = forkTopY() + 2;
      const len = Math.max(1, Math.hypot(vel.vx, vel.vy));
      lastFireDir = { x: vel.vx / len, y: vel.vy / len };
      proj = {
        x: sx, y: sy, vx: vel.vx, vy: vel.vy,
        bounces: 0, hitsThisShot: 0, spin: 0,
        trail: [], alive: true,
      };
      ammo--;
      shots++;
      combo = 0;
      phase = 'fly';
      holding = false;
      kbCharging = false;
      aimHoldT = 0;
      pullVec = { x: 0, y: 0 };
      mood = 'fire';
      moodT = 0.35;
      gSquish(forkSq, 1.26, 0.78);
      gSquish(opSq, 0.82, 1.22);
      api.dust(sx, sy, '#e6d8bc', 4);
      snd('whoosh');
    }

    function spriteForTarget(tg) {
      if (tg.decoy) return decoySpr();
      if (tg.kind === 'banana') return ARTG.gold();
      if (tg.kind === 'pinata') return pinataSpr();
      if (tg.kind === 'toucan') return toucanSpr((Math.floor(M.gT * 8 + tg.id) & 1));
      return barrelSpr();
    }

    function onTargetHit(tg) {
      tg.alive = false;
      hits++;
      combo++;
      proj.hitsThisShot++;

      // White hit-flash ghost overlay
      const spr = spriteForTarget(tg);
      flashes.push({ img: spFlash(spr), x: tg.x, y: tg.y, t: 0.09, flip: tg.kind === 'toucan' && tg.vx < 0 });
      spawnDebris(tg.x, tg.y, tg.decoy ? 'decoy' : tg.kind);

      if (tg.decoy) {
        mood = 'miss';
        moodT = 0.6;
        combo = 0;
        snd('cheeps_splat');
        api.dust(tg.x, tg.y, '#88ec38', 6);
        api.stars(tg.x, tg.y, '#c8ff6c', 4);
        api.popnum(tg.x, tg.y - 6, 'ФУ!', '#c8ff6c', 0.65);
        api.shake(2.4);
        return;
      }

      cleared++;
      let pts = 1;
      let label = '';
      if (proj.bounces >= 1) {
        ricochets++;
        pts = 2;
        label = 'РИКОШЕТ! +2';
        api.bonus(1, tg.x, tg.y - 12);
      }
      if (proj.hitsThisShot >= 2) {
        label = 'ПРОБИТИЕ!';
        api.bonus(1, tg.x, tg.y - 16);
      }
      if (tg.kind === 'banana') {
        ammo = Math.min(maxAmmo + 2, ammo + 1);
        api.bonus(1, tg.x, tg.y - 12);
        flt(tg.x, tg.y - 14, '+1 КОКОС');
        api.stars(tg.x, tg.y, '#fff6a0', 8);
      } else if (tg.kind === 'toucan') {
        api.bonus(1, tg.x, tg.y - 12);
        if (!label) label = 'ТУКАН! +2';
        pts = Math.max(pts, 2);
      }
      score += pts;
      mood = 'hit';
      moodT = 0.68;
      abHopV = -62;
      gSquish(opSq, 0.86, 1.18);
      api.hitStop(0.036);
      api.shake(2.8);
      api.kick(0, 2.0);
      api.ring(tg.x, tg.y, 4, 22, tg.kind === 'banana' ? '#ffe066' : proj.bounces >= 1 ? '#72f8ff' : '#ff9858', 0.34, 0.88);
      api.stars(tg.x, tg.y, tg.kind === 'banana' ? '#ffe066' : '#ffd23a', 6);
      api.dust(tg.x, tg.y, tg.kind === 'barrel' ? '#c8884c' : '#ff7aa8', 5);
      api.popnum(tg.x, tg.y - 4, label || ('+' + pts), proj.bounces >= 1 ? '#72f8ff' : '#ffe066', 0.65);
      snd(tg.kind === 'banana' ? 'coin' : 'crate');
      if (proj.bounces >= 1) laterSfx(45, 'spring');
      api.prog(clamp(cleared / need, 0, 1));
    }

    const g = {
      snapY: 180,
      cheepsAnchor() {
        const alive = targets.find((t) => t.alive && !t.decoy);
        if (alive) return { x: Math.round(alive.x), y: Math.round(alive.y) };
        return { x: WALL_R - 10, y: slingY() - 28 };
      },
      cheepsApply(ev) {
        clearTip();
        const kind = (ev && ev.kind) || (Math.random() < 0.5 ? 'wind' : 'decoy');
        const hasDecoy = targets.some((t) => t.alive && t.decoy);
        if (kind === 'decoy' && !hasDecoy && targets.some((t) => t.alive && !t.decoy)) {
          const ty = Math.round((laneTop() + laneBot()) * 0.52);
          const tx = rnd(0, 1) < 0.5 ? WALL_L + 16 : WALL_R - 16;
          targets.push({
            id: 900 + Math.floor(rnd(1, 99)), kind: 'decoy',
            x: tx, y: ty, baseY: ty, vx: (tx < 90 ? 1 : -1) * 28,
            r: 9, bobPhase: rnd(0, 6.28), bounces: 0, maxBounces: 2,
            alive: true, decoy: true,
          });
          api.stars(tx, ty, '#9eff3a', 4);
          return { pawTarget: { x: tx, y: ty } };
        }
        const dir = (ev && ev.side) ? ev.side : (wind >= 0 ? -1 : 1);
        wind = clamp(dir * Math.max(22, Math.abs(wind) + 14), -62, 62);
        for (let i = 0; i < 6; i++) addLeaf();
        api.dust(WALL_R - 10, slingY() - 26, '#c8ff6c', 4);
        return { pawTarget: { x: WALL_R - 10, y: slingY() - 26 } };
      },
      init(L) {
        leaves = [];
        debris = [];
        flashes = [];
        score = 0;
        shots = 0;
        hits = 0;
        ricochets = 0;
        combo = 0;
        mood = null;
        moodT = 0;
        abHopY = 0;
        abHopV = 0;
        wallFlashL = 0;
        wallFlashR = 0;
        opSq = mkSpring();
        forkSq = mkSpring();
        aimAngle = 0;
        demoArc = false;
        tipT = (L === 1 && !M.quiet) ? 3.2 : 0;
        if (tipT > 0) tip('Тяни вниз и отпускай — сбей мишени!');
        spawnWave(L);
      },
      onLevel(L) {
        flt(90, laneTop() - 4, 'ВОЛНА ' + L + '!');
        spawnWave(L);
      },
      demo() {
        demoArc = true;
        wind = 18;
        ammo = 6;
        maxAmmo = 7;
        need = 5;
        cleared = 1;
        // Frame targets neatly in 180x120 preview crop starting at snapY = 180
        targets = [
          { id: 1, kind: 'barrel', x: 46, y: 204, baseY: 204, vx: 22, r: 9, bobPhase: 0.4, bounces: 0, maxBounces: 3, alive: true, decoy: false },
          { id: 2, kind: 'pinata', x: 102, y: 214, baseY: 214, vx: -20, r: 9, bobPhase: 1.8, bounces: 0, maxBounces: 3, alive: true, decoy: false },
          { id: 3, kind: 'banana', x: 146, y: 198, baseY: 198, vx: -24, r: 8, bobPhase: 3.1, bounces: 0, maxBounces: 3, alive: true, decoy: false },
          { id: 4, kind: 'toucan', x: 74, y: 194, baseY: 194, vx: 26, r: 8, bobPhase: 0.9, bounces: 0, maxBounces: 3, alive: true, decoy: false },
        ];
        holding = true;
        pullVec = { x: -16, y: 28 };
        phase = 'aim';
        for (let i = 0; i < 4; i++) {
          leaves.push({ x: 30 + i * 38, y: 198 + (i % 2) * 26, vx: 18, vy: 4, c: '#7ecc54', life: 2.5 });
        }
      },
      update(dt) {
        gSpring(opSq, 1, 1, 0, dt);
        gSpring(forkSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (wallFlashL > 0) wallFlashL = Math.max(0, wallFlashL - dt);
        if (wallFlashR > 0) wallFlashR = Math.max(0, wallFlashR - dt);
        if (escapeCooldown > 0) escapeCooldown = Math.max(0, escapeCooldown - dt);
        if (tipT > 0) { tipT -= dt; if (tipT <= 0) tip(null); }

        // Abibyan joyful hop physics
        if (abHopY < 0 || abHopV < 0) {
          abHopV += 290 * dt;
          abHopY += abHopV * dt;
          if (abHopY >= 0) { abHopY = 0; abHopV = 0; }
        }

        // Hit-flash ghosts decay
        for (let i = flashes.length - 1; i >= 0; i--) {
          flashes[i].t -= dt;
          if (flashes[i].t <= 0) flashes.splice(i, 1);
        }

        // Flying wood / confetti / feather debris
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.life -= dt;
          d.vy += 220 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.life <= 0 || d.y > chRef() + 10) debris.splice(i, 1);
        }

        // Wind leaves
        if (Math.abs(wind) > 2 && leaves.length < 9 && rnd(0, 1) < dt * (1.4 + Math.abs(wind) * 0.05)) {
          addLeaf();
        }
        for (let i = leaves.length - 1; i >= 0; i--) {
          const lf = leaves[i];
          lf.life -= dt;
          lf.x += lf.vx * dt;
          lf.y += (lf.vy + Math.sin(M.gT * 5 + i) * 14) * dt;
          if (lf.life <= 0 || lf.x < -6 || lf.x > RW + 6 || lf.y > chRef() + 6) leaves.splice(i, 1);
        }

        if (phase === 'aim' && (holding || kbCharging)) aimHoldT += dt;
        else aimHoldT = 0;

        if (phase === 'aim' && kbCharging) {
          kbPow = Math.min(1, kbPow + dt * 1.15);
          const mag = MIN_PULL + kbPow * (MAX_PULL - MIN_PULL);
          pullVec.x = -Math.sin(aimAngle) * mag;
          pullVec.y = Math.cos(aimAngle) * mag;
        }

        let rem = Math.min(dt, 0.05);
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          for (let i = 0; i < targets.length; i++) {
            const tg = targets[i];
            if (!tg.alive) continue;
            tg.x += tg.vx * h;
            tg.bobPhase += h * (tg.kind === 'banana' ? 4.2 : tg.kind === 'toucan' ? 5.2 : 2.6);
            const amp = tg.kind === 'toucan' ? 6.5 : tg.kind === 'pinata' ? 5 : tg.kind === 'banana' ? 4 : 2.5;
            tg.y = tg.baseY + Math.sin(tg.bobPhase) * amp;

            if (tg.x < WALL_L + tg.r + 1) {
              tg.bounces++;
              if (tg.bounces > tg.maxBounces && !tg.decoy && !demoArc) {
                tg.alive = false;
                if (escapeCooldown <= 0 && !api.over_) {
                  escapeCooldown = 0.45;
                  mood = 'miss';
                  moodT = 0.7;
                  flt(tg.x + 12, tg.y, 'УБЕЖАЛ!');
                  const dead = api.hurt();
                  if (!dead) spawnWave(api.level);
                  return;
                }
              } else {
                tg.x = WALL_L + tg.r + 1;
                tg.vx = Math.abs(tg.vx);
                if (tg.bounces > tg.maxBounces && tg.decoy) tg.alive = false;
              }
            } else if (tg.x > WALL_R - tg.r - 1) {
              tg.bounces++;
              if (tg.bounces > tg.maxBounces && !tg.decoy && !demoArc) {
                tg.alive = false;
                if (escapeCooldown <= 0 && !api.over_) {
                  escapeCooldown = 0.45;
                  mood = 'miss';
                  moodT = 0.7;
                  flt(tg.x - 14, tg.y, 'УБЕЖАЛ!');
                  const dead = api.hurt();
                  if (!dead) spawnWave(api.level);
                  return;
                }
              } else {
                tg.x = WALL_R - tg.r - 1;
                tg.vx = -Math.abs(tg.vx);
                if (tg.bounces > tg.maxBounces && tg.decoy) tg.alive = false;
              }
            }
          }

          if (phase === 'fly' && proj && proj.alive) {
            proj.vx += wind * 1.15 * h;
            proj.vy += GRAVITY * h;
            proj.x += proj.vx * h;
            proj.y += proj.vy * h;
            proj.spin += h * 15;

            if (proj.trail.length === 0 || Math.abs(proj.x - proj.trail[proj.trail.length - 1].x) + Math.abs(proj.y - proj.trail[proj.trail.length - 1].y) >= 5) {
              proj.trail.push({ x: proj.x, y: proj.y });
              if (proj.trail.length > 10) proj.trail.shift();
            }

            if (proj.x < WALL_L + COCO_R) {
              proj.x = WALL_L + COCO_R;
              proj.vx = Math.abs(proj.vx) * 0.94;
              proj.bounces++;
              wallFlashL = 0.22;
              api.dust(WALL_L + 3, proj.y, '#c8ff7a', 4);
              spawnDebris(WALL_L + 4, proj.y, 'barrel');
              snd('clank');
            } else if (proj.x > WALL_R - COCO_R) {
              proj.x = WALL_R - COCO_R;
              proj.vx = -Math.abs(proj.vx) * 0.94;
              proj.bounces++;
              wallFlashR = 0.22;
              api.dust(WALL_R - 3, proj.y, '#c8ff7a', 4);
              spawnDebris(WALL_R - 4, proj.y, 'barrel');
              snd('clank');
            }

            for (let i = 0; i < targets.length; i++) {
              const tg = targets[i];
              if (!tg.alive) continue;
              const dx = proj.x - tg.x, dy = proj.y - tg.y;
              const rr = COCO_R + tg.r;
              if (dx * dx + dy * dy <= rr * rr) {
                onTargetHit(tg);
                if (tg.decoy) {
                  proj.alive = false;
                  break;
                }
              }
            }

            if (!proj.alive || proj.y < -28 || proj.y > chRef() + 18) {
              if (proj.hitsThisShot === 0 && proj.alive) {
                mood = 'miss';
                moodT = 0.45;
              }
              proj.alive = false;
              phase = 'wait';
              waitT = 0;
            }
          }
        }

        if (phase === 'wait') {
          waitT += dt;
          if (waitT >= 0.15 && !api.over_) {
            const realLeft = targets.filter((t) => t.alive && !t.decoy).length;
            if (realLeft === 0 || cleared >= need) {
              api.levelUp();
            } else if (ammo <= 0) {
              mood = 'miss';
              moodT = 0.8;
              flt(90, slingY() - 36, 'НЕТ КОКОСОВ!');
              const dead = api.hurt();
              if (!dead) spawnWave(api.level);
            } else {
              phase = 'aim';
              proj = null;
            }
          }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        const biome = Math.floor((api.level - 1) / 2) % 3;
        const horY = ch - 94;
        const sy = slingY();
        const deckY = sy + 14;
        const fy = forkTopY();

        ctx.drawImage(bgSling(ch, biome), 0, 0);

        // Live volumetric sun glow & rays
        if (biome === 0) {
          mgDiffuse(ctx, 140, ch > RH ? 88 : 66, 54, 44, '#fff4cc', 0.20, { core: 0.34 });
          drawSunRays(ctx, ch, M.gT, '#fff4cc', 0.08);
        } else if (biome === 1) {
          mgDiffuse(ctx, 90, horY - 14, 62, 46, '#ffb868', 0.24, { core: 0.36 });
          drawSunRays(ctx, ch, M.gT, '#ffd28a', 0.07);
        } else {
          // Animated volcano crater smoke puffs
          for (let k = 0; k < 3; k++) {
            const pt = ((M.gT * 0.32 + k * 0.33) % 1);
            const px = Math.round(90 + Math.sin(pt * 5 + k) * 9 + pt * 14);
            const py = Math.round(horY - 56 - pt * 36);
            ctx.globalAlpha = 0.22 * (1 - pt);
            P.ell(px, py, 5 + Math.round(pt * 6), 3 + Math.round(pt * 3), '#7a4854');
          }
          ctx.globalAlpha = 1;
          mgDiffuse(ctx, 90, horY - 50, 34, 24, '#ff8038', 0.22, { core: 0.32 });
        }

        // Drifting layered clouds
        const cloudTint = biome === 2 ? 0.22 : biome === 1 ? 0.55 : 0.85;
        ctx.globalAlpha = cloudTint;
        const c1 = ((M.gT * 4.5 + 14) % (RW + 52)) - 26;
        const c2 = ((M.gT * 2.8 + 106) % (RW + 52)) - 26;
        ROOMS.cloud(P, Math.round(c1), (ch > RH ? 76 : 42), 0.58);
        ROOMS.cloud(P, Math.round(c2), (ch > RH ? 102 : 66), 0.44);
        ctx.globalAlpha = 1;

        // Live animated ocean waves & shoreline foam
        drawOceanWaves(ctx, P, horY, deckY, biome, M.gT);

        // Framing swaying palm fronds from ROOMS.fur('tree')
        const palmSpr = ROOMS.fur('tree', ROOMS.FUR.tree);
        const pSway = Math.round(Math.sin(M.gT * 1.45) * 1.5);
        ctx.drawImage(palmSpr, -48 + pSway, -42);
        ctx.save();
        ctx.translate(RW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(palmSpr, -52 - pSway, -30);
        ctx.restore();

        // Pier deck at bottom
        ctx.drawImage(deckTile(biome), 0, deckY);

        // Bamboo side walls
        drawBambooWall(P, 0, ch, wallFlashL);
        drawBambooWall(P, RW - 6, ch, wallFlashR);

        // Dusk pier lantern on left bollard post (glows warmly)
        drawPierLantern(ctx, P, 16, deckY - 6, M.gT);

        // Animated waving wind pennant on right bamboo wall
        drawWindPennant(P, WALL_R - 8, deckY - 22, wind, M.gT);

        // Fluttering wind leaves
        for (let i = 0; i < leaves.length; i++) {
          const lf = leaves[i];
          P.r(Math.round(lf.x), Math.round(lf.y), 2, 1, lf.c);
          P.p(Math.round(lf.x) + 1, Math.round(lf.y) + 1, lf.c);
        }

        // Hanging ropes & 3D SPX Targets
        for (let i = 0; i < targets.length; i++) {
          const tg = targets[i];
          if (!tg.alive) continue;
          const tx = Math.round(tg.x), ty = Math.round(tg.y);
          const warnFlash = !tg.decoy && tg.bounces >= tg.maxBounces && (Math.floor(M.gT * 8) & 1) === 0;
          const spr = spriteForTarget(tg);

          if (tg.kind === 'barrel' || tg.kind === 'pinata' || tg.decoy) {
            P.vl(tx, 0, Math.max(0, ty - 10), tg.decoy ? '#489820' : '#d8c498');
          }

          if (tg.kind === 'banana') {
            const pulse = 0.28 + Math.sin(M.gT * 6) * 0.1;
            mgDiffuse(ctx, tx, ty, 18, 18, '#ffe040', pulse, { core: 0.42 });
            // Orbiting star glints
            const oa = M.gT * 4.2;
            P.p(Math.round(tx + Math.cos(oa) * 9), Math.round(ty + Math.sin(oa) * 7), '#fffce0');
            P.p(Math.round(tx - Math.cos(oa) * 9), Math.round(ty - Math.sin(oa) * 7), '#ffe066');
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

          // Fluttering crepe ribbons on piñata
          if (tg.kind === 'pinata') {
            const sw = Math.round(Math.sin(M.gT * 7.5 + tg.id) * 1.6);
            P.vl(tx - 4 + sw, ty + 8, 5, '#ff4a7e');
            P.vl(tx + sw, ty + 8, 6, '#ffd238');
            P.vl(tx + 4 + sw, ty + 8, 5, '#58b8ff');
          }

          // Warning flash outline glint on last bounce
          if (warnFlash) {
            P.r(tx - 9, ty - 9, 3, 1, '#fff8c8');
            P.r(tx + 6, ty - 9, 3, 1, '#fff8c8');
          }

          // Crisp red X warning glint on Cheeps decoy
          if (tg.decoy) {
            drawRedX(P, tx + 9, ty - 9, M.gT);
          }
        }

        // White hit-flash ghost overlays
        for (let i = 0; i < flashes.length; i++) {
          const fl = flashes[i];
          ctx.globalAlpha = clamp(fl.t / 0.09, 0, 1);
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

        // Flying wood-stave, iron & confetti debris
        for (let i = 0; i < debris.length; i++) {
          const d = debris[i];
          ctx.globalAlpha = clamp(d.life / 0.35, 0, 1);
          P.r(Math.round(d.x), Math.round(d.y), d.w, d.h, d.c);
        }
        ctx.globalAlpha = 1;

        // Ground shadow & 3D Wooden Y-Slingshot
        const isWide = forkSq.sx > 1.08;
        const fdx = isWide ? 3 : 0;
        const slSpr = slingSpr(isWide);
        P.shadow(SLING_X, deckY + 2, 10, 2, 0.35);
        ctx.drawImage(slSpr, SLING_X - 18, sy - 24);

        // Stacked shaded ARTG.coconut() ammo pyramid beside Abibyan
        const cocoSpr = ARTG.coconut();
        const pileX = 24, pileY = deckY - 6;
        const maxDraw = Math.min(ammo, 6);
        const pyramid = [[0, 0], [8, 0], [16, 0], [4, -6], [12, -6], [8, -12]];
        for (let i = 0; i < maxDraw; i++) {
          const cx = pileX + pyramid[i][0];
          const cy = pileY + pyramid[i][1];
          ctx.drawImage(cocoSpr, cx - 7, cy - 7);
        }

        // Abibyan beside slingshot with grounded shadow & Disney animation
        const leanX = (phase === 'aim' && (holding || kbCharging)) ? Math.round(clamp(-pullVec.x * 0.08, -3, 3)) : 0;
        const abX = 56 + leanX;
        const abY = deckY + 2 + Math.round(abHopY);
        P.shadow(56, deckY + 2, 12, 2, 0.38);

        const p = mp(0.5, { legs: 'stand', pose: 'idle' });
        if (api.over_) {
          p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy';
        } else if (moodT > 0 && mood === 'hit') {
          p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1;
        } else if (moodT > 0 && mood === 'miss') {
          p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1;
        } else if (phase === 'aim' && (holding || kbCharging)) {
          const pullLen = Math.hypot(pullVec.x, pullVec.y);
          const lx = pullVec.x < -8 ? 1 : pullVec.x > 8 ? -1 : 1;
          p.eyes = { mode: 'open', look: [lx, -1], brow: 'up' };
          p.ear = pullLen > MAX_PULL * 0.72 ? -1 : 0;
          p.armR = [14 + Math.round(pullVec.x * 0.12), -28 + Math.round(pullVec.y * 0.12)];
        } else if (phase === 'fly' && proj && proj.alive) {
          const lx = proj.x > abX + 10 ? 1 : proj.x < abX - 10 ? -1 : 0;
          p.eyes = { mode: 'open', look: [lx, -1] };
          p.armR = [12, -32];
        } else {
          p.eyes = { mode: 'open', look: [lastFireDir.x >= 0 ? 1 : -1, 0] };
        }
        drawM(ctx, p, abX, abY, opSq);

        // Sweat drop if holding > 2.2s
        if (aimHoldT > TREMOR_DELAY && (Math.floor(M.gT * 6) & 1) === 0) {
          P.r(abX + 8, abY - 22, 2, 3, '#68d8ff');
          P.p(abX + 8, abY - 22, '#ffffff');
        }

        // Elastic bands, leather pouch, power tension ring & marching-ant trajectory
        const trem = (phase === 'aim' && (holding || kbCharging)) ? tremorOffset() : { x: 0, y: 0 };
        const activeAim = phase === 'aim' && (holding || kbCharging);
        const pouchX = activeAim
          ? clamp(Math.round(SLING_X + pullVec.x * 0.54 + trem.x), WALL_L + 10, WALL_R - 10)
          : SLING_X;
        const pouchY = activeAim
          ? clamp(Math.round(fy + 2 + pullVec.y * 0.54 + trem.y), fy - 12, deckY + 4)
          : fy + 2;

        if (activeAim) {
          const pullLen = Math.hypot(pullVec.x, pullVec.y);
          const pullFrac = clamp(pullLen / MAX_PULL, 0, 1);
          drawTensionRing(P, SLING_X, fy + 2, pullFrac, M.gT);

          if (pullLen >= MIN_PULL) {
            const vel = launchVelFromPull(pullVec.x + trem.x, pullVec.y + trem.y);
            const dots = computeTrajectoryDots(SLING_X, fy + 2, vel.vx, vel.vy);
            for (let i = 0; i < dots.length; i++) {
              const d = dots[i];
              if (d.y < 14 || d.y > ch) continue;
              const col = d.bounced ? '#72f8ff' : i < 4 ? '#fffce0' : i < 7 ? '#ffe066' : '#f4a830';
              P.r(d.x - 1, d.y - 1, 3, 3, '#24161a');
              P.p(d.x, d.y, col);
            }
          }
        }

        // Thick dual-tone elastic bands (brighten & vibrate under tension)
        const vib = (aimHoldT > TREMOR_DELAY) ? Math.round(Math.sin(M.gT * 42)) : 0;
        const bandOut = '#24161a';
        const bandHi = aimHoldT > TREMOR_DELAY ? '#ff7840' : '#86eb4c';
        const bandSh = aimHoldT > TREMOR_DELAY ? '#c43a24' : '#4a9e28';
        P.line(FORK_L - fdx, fy + 1, pouchX - 1, pouchY + vib, bandOut);
        P.line(FORK_R + fdx, fy + 1, pouchX + 1, pouchY + vib, bandOut);
        P.line(FORK_L - fdx, fy, pouchX, pouchY + vib, bandSh);
        P.line(FORK_R + fdx, fy, pouchX, pouchY + vib, bandSh);
        P.line(FORK_L - fdx, fy - 1, pouchX, pouchY - 1 + vib, bandHi);
        P.line(FORK_R + fdx, fy - 1, pouchX, pouchY - 1 + vib, bandHi);

        // Coconut loaded in shaded leather pouch
        if (phase === 'aim' && ammo > 0) {
          ctx.drawImage(cocoSpr, pouchX - 7, pouchY - 7);
          ctx.drawImage(pouchSpr(), pouchX - 6, pouchY - 3);
        }

        // Flying spinning 3D coconut projectile (4 discrete 90-degree frames)
        if (proj && proj.alive) {
          for (let i = 0; i < proj.trail.length; i++) {
            const tr = proj.trail[i];
            const big = i > proj.trail.length - 4;
            P.r(Math.round(tr.x) - 1, Math.round(tr.y) - 1, big ? 3 : 2, big ? 3 : 2, proj.bounces > 0 ? '#72f8ff' : '#fff0c8');
          }
          const rotCoco = PX.rot90(cocoSpr, Math.floor(proj.spin) & 3);
          ctx.drawImage(rotCoco, Math.round(proj.x - 7), Math.round(proj.y - 7));
        }

        // Diegetic HUD pips (y >= 62 on tall screens)
        const pipY = ch > RH ? 62 : 16;
        for (let i = 0; i < need; i++) {
          const px0 = 10 + (i % 9) * 7;
          P.r(px0, pipY, 5, 5, '#24161a');
          P.r(px0 + 1, pipY + 1, 3, 3, i < cleared ? '#ffd23a' : '#6a7484');
        }

        // Clean ammo badge (mini coconut pixel icon + plain number on dark pill)
        const abBadgeY = Math.min(ch - 18, deckY + 8);
        P.r(12, abBadgeY - 3, 23, 10, '#24161a');
        P.r(13, abBadgeY - 2, 21, 8, '#3f2820');
        P.circ(18, abBadgeY + 2, 3, '#24161a');
        P.circ(18, abBadgeY + 2, 2, '#9a6438');
        P.p(17, abBadgeY + 1, '#e0ac74');
        pxText(P, String(ammo), 25, abBadgeY - 1, '#fff4d4', 'left', { out: '#24161a' });

        // Clean wind badge (pixel chevron arrow + plain number, no unicode arrows)
        if (wind !== 0) {
          const wSteps = Math.max(1, Math.round(Math.abs(wind) / 12));
          drawChevron(P, WALL_R - 22, pipY + 2, wind > 0 ? 1 : -1, '#b8ff78', '#24161a');
          pxText(P, String(wSteps), WALL_R - 10, pipY - 1, '#d8ff98', 'right', { out: '#24161a' });
        }
      },
      down(x, y) {
        clearTip();
        if (phase !== 'aim' || ammo <= 0) return;
        const lowerTop = tall ? 62 : 44;
        if (y < lowerTop) return;
        holding = true;
        kbCharging = false;
        dragStart = { x, y };
        pullVec = { x: 0, y: 0 };
        aimHoldT = 0;
      },
      move(x, y) {
        if (!holding || !dragStart || phase !== 'aim') return;
        let dx = x - dragStart.x;
        let dy = y - dragStart.y;
        const len = Math.hypot(dx, dy);
        if (len > MAX_PULL) {
          const s = MAX_PULL / len;
          dx *= s;
          dy *= s;
        }
        pullVec = { x: dx, y: dy };
      },
      up() {
        if (!holding) return;
        holding = false;
        const len = Math.hypot(pullVec.x, pullVec.y);
        if (len >= MIN_PULL && phase === 'aim' && ammo > 0) {
          fireCoconut(pullVec.x, pullVec.y);
        } else {
          pullVec = { x: 0, y: 0 };
          aimHoldT = 0;
        }
        dragStart = null;
      },
      key(k, d) {
        if (d) clearTip();
        if (k === 'ArrowLeft' || k === 'KeyA') {
          if (d) aimAngle = clamp(aimAngle - 0.12, -1.04, 1.04);
        } else if (k === 'ArrowRight' || k === 'KeyD') {
          if (d) aimAngle = clamp(aimAngle + 0.12, -1.04, 1.04);
        } else if (k === 'Space' || k === 'Enter') {
          if (d && phase === 'aim' && ammo > 0 && !kbCharging) {
            kbCharging = true;
            kbPow = 0.25;
            aimHoldT = 0;
          } else if (!d && kbCharging) {
            kbCharging = false;
            if (phase === 'aim' && ammo > 0) {
              fireCoconut(pullVec.x, pullVec.y);
            }
          }
        }
      },
      st: () => ({
        phase,
        ammo,
        left: targets.filter((t) => t.alive && !t.decoy).length,
        need,
        wind,
        score,
        shots,
        hits,
        ricochets,
        holding: holding || kbCharging,
      }),
    };

    return g;
  }

  return Sling;
});
