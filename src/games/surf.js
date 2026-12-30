'use strict';
MINI.register('surf', (M) => {
  const { RW, RH, rnd, clamp, once, SPX, IT, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, ARTG, api } = M;

  const SURF_BIOMES = [
    {
      name: 'Coral Lagoon',
      sky: ['#1f6ec2', '#3896dc', '#5ebce8', '#8ad6f8', '#bcebfa', '#e2f6fa', '#f4fbf4'],
      sun: '#ffe88a',
      sunCore: '#fffef2',
      sunBloom: '#fff4c4',
      sunY: 78,
      cloudSs: { dark: 0, sunVis: 1 },
      islFar: '#5ea4b8',
      islFarHi: '#9ad4e0',
      islNear: '#276e6c',
      islNearMid: '#368a80',
      islHi: '#62c2aa',
      beach: '#f0d8a2',
      beachSh: '#c8a872',
      palmTr: '#5e3c24',
      palmTrHi: '#8a5c38',
      palmLf: '#2e8844',
      palmLfHi: '#74d268',
      waterDeep: '#09436b',
      waterTrough: '#0d5b86',
      waterMid: '#1582a6',
      waterTop: '#2cb8cc',
      waterLite: '#6ee0ea',
      caustic: '#9ef2f6',
      crest: '#f6feff',
      crestHi: '#c4f6ff',
      foam: '#ffffff',
      foamShade: '#a8e4f2',
      barrelDeep: '#0b4d70',
      barrelMid: '#1c96b2',
      barrelGlow: '#78eef2',
      bgWave: '#156a92',
      bgWaveMid: '#248ab0',
      bgCrest: '#76e0ec',
      dolphin: '#4d7c98',
      dolphinHi: '#9ad0e8',
      bird: '#324a68',
      rayA: 0.10,
      starMode: false,
    },
    {
      name: 'Tropical Sunset',
      sky: ['#332056', '#62306a', '#9c406a', '#d26258', '#ee9454', '#fac46c', '#ffe8a8'],
      sun: '#ffb05c',
      sunCore: '#fff2be',
      sunBloom: '#ffd088',
      sunY: 118,
      cloudSs: { dark: 0.55, sunVis: 0.9 },
      islFar: '#6e4268',
      islFarHi: '#c07a84',
      islNear: '#382040',
      islNearMid: '#4e2c52',
      islHi: '#b4626e',
      beach: '#d89a70',
      beachSh: '#945e4a',
      palmTr: '#3a1e2c',
      palmTrHi: '#6a3846',
      palmLf: '#2a1a32',
      palmLfHi: '#a65064',
      waterDeep: '#161b40',
      waterTrough: '#1e2c5c',
      waterMid: '#2e4c7c',
      waterTop: '#567ea0',
      waterLite: '#a69ab0',
      caustic: '#ffc898',
      crest: '#ffebd0',
      crestHi: '#ffb886',
      foam: '#fff2e4',
      foamShade: '#e4a694',
      barrelDeep: '#1c244c',
      barrelMid: '#465e88',
      barrelGlow: '#f2b090',
      bgWave: '#24305e',
      bgWaveMid: '#3d4c7c',
      bgCrest: '#e69c84',
      dolphin: '#3e3860',
      dolphinHi: '#d8928a',
      bird: '#2e1e36',
      rayA: 0.11,
      starMode: false,
    },
    {
      name: 'Bioluminescent Midnight',
      sky: ['#060a1c', '#0b1430', '#101f48', '#162d60', '#1c4076', '#24568e', '#2c6c9c'],
      sun: '#b0eeff',
      sunCore: '#f2feff',
      sunBloom: '#4ee6ff',
      sunY: 76,
      cloudSs: { dark: 0.85, sunVis: 0.25 },
      islFar: '#142446',
      islFarHi: '#284c78',
      islNear: '#09142c',
      islNearMid: '#112648',
      islHi: '#3488a8',
      beach: '#1a4264',
      beachSh: '#0e2842',
      palmTr: '#10203a',
      palmTrHi: '#24486c',
      palmLf: '#0e2a44',
      palmLfHi: '#38c8d8',
      waterDeep: '#040a1e',
      waterTrough: '#071634',
      waterMid: '#0a2a54',
      waterTop: '#125884',
      waterLite: '#26a6c4',
      caustic: '#5efaff',
      crest: '#72fcff',
      crestHi: '#c8ffff',
      foam: '#b0ffff',
      foamShade: '#28b8d6',
      barrelDeep: '#071a38',
      barrelMid: '#0e5c82',
      barrelGlow: '#52f8ff',
      bgWave: '#081e3c',
      bgWaveMid: '#103862',
      bgCrest: '#3ee0f0',
      dolphin: '#18446c',
      dolphinHi: '#62f2ff',
      bird: '#6ce2f6',
      rayA: 0.06,
      starMode: true,
    },
    {
      name: 'Golden Dawn',
      sky: ['#4c5294', '#7e66a8', '#b87ca0', '#e49e8a', '#f6c28c', '#fce0a2', '#fff6ce'],
      sun: '#ffe088',
      sunCore: '#ffffea',
      sunBloom: '#ffd898',
      sunY: 108,
      cloudSs: { dark: 0.35, sunVis: 0.95 },
      islFar: '#7c709c',
      islFarHi: '#d4b2b0',
      islNear: '#444068',
      islNearMid: '#5c5480',
      islHi: '#e0b098',
      beach: '#e8cfa4',
      beachSh: '#b49474',
      palmTr: '#463246',
      palmTrHi: '#7a5a68',
      palmLf: '#344c54',
      palmLfHi: '#9ac898',
      waterDeep: '#183260',
      waterTrough: '#224a7e',
      waterMid: '#2e689c',
      waterTop: '#5aa0c4',
      waterLite: '#a6d2e4',
      caustic: '#ffeab8',
      crest: '#fff8de',
      crestHi: '#ffe0a4',
      foam: '#ffffff',
      foamShade: '#d2e4f4',
      barrelDeep: '#1c3c6c',
      barrelMid: '#3a7ca8',
      barrelGlow: '#f8dcb4',
      bgWave: '#224878',
      bgWaveMid: '#3c6e9e',
      bgCrest: '#f4d2a4',
      dolphin: '#42608c',
      dolphinHi: '#d8e4f4',
      bird: '#42385c',
      rayA: 0.10,
      starMode: false,
    },
  ];

  // Crisp 1-2 frame white hit-flash cache (matching space.js)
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

  // Pre-baked sky backdrop per biome & canvas height
  function bgSurf(ch, biome) {
    const b = SURF_BIOMES[biome % 4];
    return once('bgSurf_v2_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, ch, b.sky);
      const sy = Math.min(b.sunY, Math.max(66, Math.round(ch * 0.28)));
      if (b.starMode) {
        for (let k = 0; k < 44; k++) {
          const sx = Math.floor(PX.hash(k, 1, 79) * RW);
          const py = 12 + Math.floor(PX.hash(k, 2, 79) * Math.max(70, ch - 190));
          const c = k % 7 === 0 ? '#ffffff' : k % 4 === 0 ? '#8ef8ff' : k % 3 === 0 ? '#b8d4ff' : '#6c88c4';
          P.p(sx, py, c);
          if (k % 11 === 0) {
            P.p(sx - 1, py, '#4a689c');
            P.p(sx + 1, py, '#4a689c');
          }
        }
        // Crescent moon
        P.circ(140, sy, 10, '#e6f8ff');
        P.circ(144, sy - 2, 9, b.sky[1]);
        P.p(135, sy - 4, '#ffffff');
      } else {
        // Radiant pixel sun disk
        P.circ(138, sy, 15, b.sunBloom);
        P.circ(138, sy, 11, b.sun);
        P.circ(136, sy - 2, 6, b.sunCore);
      }
    }));
  }

  // Cached parallax cloud strip using shaded ROOMS.cloud
  function cloudStrip(biome, layer) {
    const b = SURF_BIOMES[biome % 4];
    const h = layer === 0 ? 44 : 38;
    return once('surfCld_' + biome + '_' + layer, () => tile(RW, h, (P, x) => {
      if (b.starMode) x.globalAlpha = layer === 0 ? 0.24 : 0.34;
      else x.globalAlpha = layer === 0 ? 0.72 : 0.90;
      if (layer === 0) {
        ROOMS.cloud(P, 26, 20, 0.72, b.cloudSs);
        ROOMS.cloud(P, 114, 14, 0.62, b.cloudSs);
        ROOMS.cloud(P, 168, 28, 0.48, b.cloudSs);
      } else {
        ROOMS.cloud(P, 56, 22, 0.88, b.cloudSs);
        ROOMS.cloud(P, 148, 16, 0.68, b.cloudSs);
      }
      x.globalAlpha = 1;
    }));
  }

  // Tiny helper to draw a lush pixel palm tree on the island tile
  function drawIslandPalm(P, bx, by, h, lean, b) {
    let tx = bx, ty = by;
    for (let i = 0; i < h; i++) {
      tx += (i > 2 && i % 3 === 0) ? lean : 0;
      ty = by - i;
      P.r(tx, ty, 2, 1, i % 2 === 0 ? b.palmTr : b.palmTrHi);
    }
    const cx = tx + 1, cy = ty;
    // Left fronds
    P.hl(cx - 7, cy - 1, 7, b.palmLfHi);
    P.hl(cx - 8, cy, 8, b.palmLf);
    P.p(cx - 9, cy + 2, b.palmLf);
    P.p(cx - 5, cy - 3, b.palmLfHi);
    P.hl(cx - 4, cy - 2, 4, b.palmLf);
    // Right fronds
    P.hl(cx, cy - 1, 7, b.palmLfHi);
    P.hl(cx + 1, cy, 7, b.palmLf);
    P.p(cx + 8, cy + 2, b.palmLf);
    P.p(cx + 4, cy - 3, b.palmLfHi);
    P.hl(cx, cy - 2, 4, b.palmLf);
    // Crown coconuts
    P.p(cx - 1, cy + 1, b.palmTr);
    P.p(cx + 1, cy + 1, b.palmTrHi);
  }

  // Layered curved volcanic islands with real pixel palm groves & sandy shoreline
  function islandLayer(biome, far) {
    const b = SURF_BIOMES[biome % 4];
    const h = far ? 46 : 56;
    return once('surfIsl_v2_' + biome + '_' + (far ? 'f' : 'n'), () => tile(RW, h, (P) => {
      if (far) {
        for (let x = 0; x < RW; x++) {
          const d1 = Math.max(0, 1 - Math.abs(x - 38) / 40);
          const d2 = Math.max(0, 1 - Math.abs(x - 134) / 48);
          const d3 = Math.max(0, 1 - Math.abs(x - 86) / 22);
          const ridge = Math.sin(x * 0.25) * 1.4;
          const ph = Math.round(Math.max(d1 * d1 * 28 + ridge, d2 * d2 * 32 + ridge, d3 * d3 * 13));
          if (ph > 0) {
            P.vl(x, h - ph, ph, b.islFar);
            if (ph > 4) P.p(x, h - ph, b.islFarHi);
            if (ph > 6) P.p(x, h - ph + 1, b.islFarHi);
          }
        }
      } else {
        for (let x = 0; x < RW; x++) {
          const v1 = Math.max(0, 1 - Math.abs(x - 34) / 34);
          const v2 = Math.max(0, 1 - Math.abs(x - 126) / 40);
          let ph = Math.round(Math.max(v1 * v1 * 34, v2 * v2 * 26));
          // Volcanic caldera dip on left island peak
          if (Math.abs(x - 34) < 5 && ph > 29) ph = 29 + Math.round(Math.abs(x - 34) * 0.35);
          if (ph > 0) {
            P.vl(x, h - ph, ph, b.islNear);
            // Midtone slope lighting on sun-facing side
            if ((x > 34 && x < 64) || (x > 126 && x < 160)) {
              const band = Math.min(ph, 7);
              P.vl(x, h - ph, band, b.islNearMid);
            }
            // Sunlit top rim
            P.p(x, h - ph, b.islHi);
            if (ph > 3 && x % 2 === 0) P.p(x, h - ph + 1, b.islHi);
            // Sandy beach shoreline lip
            if (ph <= 5) {
              P.r(x, h - 3, 1, 3, b.beach);
              P.p(x, h - 1, b.beachSh);
            }
          }
        }
        // Palm groves tucked on the sunlit slopes
        drawIslandPalm(P, 52, h - 15, 11, 1, b);
        drawIslandPalm(P, 114, h - 22, 13, -1, b);
        drawIslandPalm(P, 124, h - 24, 9, 1, b);
        drawIslandPalm(P, 140, h - 18, 10, 1, b);
        // Tiny beach rock & bush accent
        P.ell(104, h - 4, 5, 3, b.islNearMid);
        P.ell(104, h - 5, 3, 2, b.islHi);
        P.ell(19, h - 4, 4, 2, b.beachSh);
      }
    }));
  }

  // 3D SPX(30, 12) Tropical Surfboard in 5 clean discrete tilt frames (-2, -1, 0, +1, +2)
  // Smooth curved nose, twin hibiscus coral stripes, skeg fin, crisp white rim highlight
  function boardSpr(tilt) {
    const t = clamp(Math.round(tilt), -2, 2);
    return once('surfBrd_v2_' + t, () => SPX(30, 12, (a) => {
      const deck = a.mat('sbDeck', '#ffd23a', 1, { spec: 0.45, rim: 0.35 });
      const tail = a.mat('sbFin', '#e8523c', 1);
      // t = -2 steepest nose-down, +2 steepest nose-up
      const dyL = t * 2;
      const dyR = -t * 2;
      const cx = 15, cy = 6;
      // Underside skeg fin near tail
      a.poly([
        [6, cy + dyL + 1],
        [10, cy + dyL * 0.55 + 1],
        [8, cy + dyL + 4],
        [5, cy + dyL + 4],
      ], IT, tail);
      // Main curved surfboard body polygon (rounded tail on left, pointed upturned nose on right)
      a.poly([
        [2, cy + dyL],
        [6, cy + dyL * 0.72 - 2.1],
        [15, cy - 2.3],
        [23, cy + dyR * 0.65 - 2.0],
        [28, cy + dyR - 0.8],
        [24, cy + dyR * 0.65 + 1.8],
        [15, cy + 2.0],
        [6, cy + dyL * 0.72 + 1.9],
      ], IT, deck);
    }, (d) => {
      const dyL = t * 2;
      const dyR = -t * 2;
      const cy = 6;
      // Twin tropical hibiscus coral stripes + cream highlights
      for (let i = 5; i <= 24; i++) {
        const u = (i - 15) / 11;
        const ym = Math.round(cy + (u < 0 ? -u * dyL : u * dyR));
        if (i >= 6 && i <= 23) d.px(i, ym - 1, '#fff6be');
        if (i === 10 || i === 11 || i === 19 || i === 20) {
          d.px(i, ym, '#ff563a');
          d.px(i, ym + 1, '#c82e28');
        } else if (i >= 7 && i <= 22) {
          d.px(i, ym + 1, '#ff7448');
        }
      }
      // Nose white gleam
      d.px(25, Math.round(cy + dyR * 0.85 - 1), '#ffffff');
      d.px(26, Math.round(cy + dyR * 0.9 - 1), '#fffbe0');
      // Tiny hibiscus blossom pixel cluster on deck
      const fx0 = 14, fy0 = cy;
      d.px(fx0, fy0 - 1, '#ff6884');
      d.px(fx0 + 1, fy0, '#ffe866');
      d.px(fx0, fy0, '#ff4868');
    }));
  }

  // 4-frame SPX(38, 38) Abibyan Flip Sprites using exact plush palette from ARTG.tsypa
  // state: 1 = back-tuck (90 deg), 2 = inverted (180 deg), 3 = forward-tuck (270 deg)
  function flipSpr(state) {
    return once('surfFlip_v2_' + state, () => SPX(38, 38, (a) => {
      const fur = a.mat('sfF', '#8c8690', 1);
      const furD = a.mat('sfFD', '#736d77', 1);
      const face = a.mat('sfM', '#b8a89c', 1);
      const ear = a.mat('sfE', '#9c9498', 1);
      const brd = a.mat('sfB', '#ffd23a', 1, { spec: 0.4, rim: 0.3 });
      const fin = a.mat('sfFn', '#e8523c', 1);

      if (state === 1) {
        // Vertical surfboard on right, Abibyan tucked facing left-up
        a.poly([[27, 5], [30, 10], [31, 20], [29, 31], [26, 32], [25, 22], [25, 11]], IT, brd);
        a.poly([[30, 26], [33, 27], [32, 30], [29, 29]], IT, fin);
        // Feet gripping board
        a.ell(23.5, 13.5, 2.5, 2.2, IT, face);
        a.ell(23.5, 23.0, 2.6, 2.2, IT, face);
        // Tucked plush torso
        a.ell(17.5, 19.0, 6.8, 7.2, IT, fur);
        a.ell(18.5, 21.0, 5.0, 4.6, IT, furD);
        a.ell(14.8, 19.0, 3.8, 4.5, IT, face);
        // Round head pointing left
        a.ell(11.5, 16.5, 5.8, 5.5, IT, fur);
        a.ell(12.8, 10.5, 2.4, 2.0, IT, ear);
        a.ell(8.6, 17.5, 4.2, 3.8, IT, face);
      } else if (state === 2) {
        // Fully inverted: surfboard overhead, Abibyan grinning upside-down underneath
        a.poly([[5, 10], [11, 7], [19, 7], [28, 8], [33, 10], [28, 12], [19, 12], [11, 12]], IT, brd);
        a.poly([[9, 7], [13, 4], [14, 7]], IT, fin);
        // Feet on bottom of board
        a.ell(13.5, 13.5, 2.4, 2.0, IT, face);
        a.ell(23.5, 13.5, 2.4, 2.0, IT, face);
        // Torso hanging tucked below
        a.ell(18.5, 18.8, 7.2, 5.8, IT, fur);
        a.ell(18.5, 19.8, 4.8, 3.8, IT, face);
        // Ears
        a.ell(11.5, 26.2, 2.2, 2.4, IT, ear);
        a.ell(25.5, 26.2, 2.2, 2.4, IT, ear);
        // Head upside-down
        a.ell(18.5, 26.0, 6.2, 5.4, IT, fur);
        a.ell(18.5, 27.6, 4.6, 3.4, IT, face);
      } else {
        // Forward-tuck: vertical surfboard on left, Abibyan tucked facing right
        a.poly([[11, 5], [13, 11], [13, 22], [11, 32], [8, 31], [7, 20], [8, 10]], IT, brd);
        a.poly([[7, 26], [4, 27], [5, 30], [8, 29]], IT, fin);
        // Feet gripping board
        a.ell(14.5, 13.5, 2.5, 2.2, IT, face);
        a.ell(14.5, 23.0, 2.6, 2.2, IT, face);
        // Tucked plush torso
        a.ell(20.5, 19.0, 6.8, 7.2, IT, fur);
        a.ell(19.5, 21.0, 5.0, 4.6, IT, furD);
        a.ell(23.2, 19.0, 3.8, 4.5, IT, face);
        // Round head pointing right
        a.ell(26.5, 16.5, 5.8, 5.5, IT, fur);
        a.ell(25.2, 10.5, 2.4, 2.0, IT, ear);
        a.ell(29.4, 17.5, 4.2, 3.8, IT, face);
      }
    }, (d) => {
      const ol = '#3b2433';
      if (state === 1) {
        // Surfboard stripe & highlight
        for (let y = 8; y <= 28; y++) d.px(27, y, (y > 14 && y < 18) || (y > 22 && y < 25) ? '#ff563a' : '#fff6be');
        d.px(28, 8, '#ffffff');
        // Eye & happy grin
        d.px(8, 16, '#161218'); d.px(9, 16, '#161218'); d.px(8, 15, '#ffffff');
        d.px(7, 19, ol); d.px(8, 20, ol); d.px(9, 20, '#c85a68'); d.px(10, 19, ol);
        d.px(13, 11, '#d8b4b0');
      } else if (state === 2) {
        // Overhead board stripes & gleam
        d.hline(9, 29, 9, '#fff6be');
        d.hline(14, 17, 10, '#ff563a');
        d.hline(23, 26, 10, '#ff563a');
        d.px(29, 8, '#ffffff');
        // Happy upside-down eyes & smile
        d.px(15, 27, '#161218'); d.px(16, 27, '#161218');
        d.px(21, 27, '#161218'); d.px(22, 27, '#161218');
        d.px(15, 28, '#ffffff'); d.px(21, 28, '#ffffff');
        d.px(17, 25, ol); d.px(18, 24, '#c85a68'); d.px(19, 24, '#c85a68'); d.px(20, 25, ol);
      } else {
        // Board stripe & highlight
        for (let y = 8; y <= 28; y++) d.px(10, y, (y > 14 && y < 18) || (y > 22 && y < 25) ? '#ff563a' : '#fff6be');
        d.px(9, 8, '#ffffff');
        // Eye & happy grin
        d.px(29, 16, '#161218'); d.px(30, 16, '#161218'); d.px(29, 15, '#ffffff');
        d.px(28, 19, ol); d.px(29, 20, '#c85a68'); d.px(30, 20, ol); d.px(31, 19, ol);
        d.px(25, 11, '#d8b4b0');
      }
    }));
  }

  // 3D SPX(22, 26) Round Golden Tropical Jump Hoop with true hollow center
  function hoopSpr() {
    return once('surfHoop_v2', () => {
      const sp = SPX(22, 26, (a) => {
        const gold = a.mat('hpG', '#ffd23a', 1, { spec: 0.65, rim: 0.45 });
        a.ell(11, 13, 9.2, 11.2, IT, gold);
      }, (d) => {
        // Top specular glint & coral tropical ribbon knot at top
        d.px(8, 3, '#ffffff'); d.px(9, 3, '#fff8c8'); d.px(7, 4, '#fff8c8');
        d.px(11, 2, '#ff563a'); d.px(12, 2, '#ff8060');
        d.px(10, 23, '#a86414'); d.px(11, 23, '#a86414'); d.px(12, 23, '#c87c1e');
      });
      // Punch hollow oval interior cleanly so the sky shows through!
      const c = PX.canvas(22, 26), x = c.getContext('2d');
      x.drawImage(sp, 0, 0);
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.ellipse(11, 13, 5.2, 7.2, 0, 0, Math.PI * 2);
      x.fill();
      // Draw crisp inner selective outline ring around the cutout
      x.globalCompositeOperation = 'source-over';
      const P = Painter(x);
      for (let i = 0; i < 48; i++) {
        const ang = (i / 48) * Math.PI * 2;
        const ix = Math.round(11 + Math.cos(ang) * 5.2);
        const iy = Math.round(13 + Math.sin(ang) * 7.2);
        P.p(ix, iy, iy < 11 ? '#9e5814' : '#3b2433');
      }
      // Subtle specular arc inside upper-right inner lip
      P.p(15, 9, '#fff6be'); P.p(15, 10, '#fff6be');
      return c;
    });
  }

  // 3D SPX(22, 18) Spiky Red Coral Reef Hazard
  function coralSpr() {
    return once('surfCoral_v2', () => SPX(22, 18, (a) => {
      const red = a.mat('crR', '#e8484c', 1, { spec: 0.25, rim: 0.35 });
      const orange = a.mat('crO', '#ff6a4a', 1, { spec: 0.35, rim: 0.3 });
      const base = a.mat('crB', '#8a2838', 1);
      a.ell(11, 15.2, 8.6, 3.0, IT, base);
      a.poly([[4, 15], [2, 8], [5, 7], [7, 11], [8, 15]], IT, red);
      a.poly([[7, 15], [8, 4], [11, 2], [13, 6], [13, 15]], IT, orange);
      a.poly([[12, 15], [14, 7], [17, 6], [18, 10], [17, 15]], IT, red);
      a.poly([[16, 15], [18, 10], [20, 11], [19, 15]], IT, orange);
    }, (d) => {
      // Bright coral tips + tiny pore dots
      d.px(10, 3, '#ffe0c8'); d.px(11, 3, '#fff0dc');
      d.px(3, 8, '#ffc8b8'); d.px(4, 8, '#ffe0d0');
      d.px(15, 7, '#ffc8b8'); d.px(16, 7, '#ffe0d0');
      d.px(10, 8, '#a42636'); d.px(11, 11, '#a42636');
      d.px(5, 11, '#7a1c2a'); d.px(15, 11, '#7a1c2a');
    }));
  }

  // 3D SPX(20, 18) Floating Spiky Pufferfish Sea Hazard
  function pufferSpr() {
    return once('surfPuff_v2', () => SPX(20, 18, (a) => {
      const top = a.mat('pfT', '#389098', 1, { spec: 0.35, rim: 0.3 });
      const belly = a.mat('pfB', '#f6d892', 1, { spec: 0.3, rim: 0.3 });
      const spk = a.mat('pfS', '#ffe8a8', 1);
      // Outer spikes
      a.poly([[10, 1], [11.5, 4], [8.5, 4]], IT, spk);
      a.poly([[3, 3], [6, 5], [4, 7]], IT, spk);
      a.poly([[17, 3], [16, 7], [14, 5]], IT, spk);
      a.poly([[1, 9], [4, 8], [4, 11]], IT, spk);
      a.poly([[19, 9], [16, 11], [16, 8]], IT, spk);
      a.poly([[4, 15], [7, 13], [5, 12]], IT, spk);
      a.poly([[16, 15], [15, 12], [13, 13]], IT, spk);
      // Puffed round body
      a.ell(10, 9.5, 6.2, 5.8, IT, top);
      a.ell(10, 11.4, 5.2, 3.8, IT, belly);
    }, (d) => {
      // Cute angry eyes & spots
      d.px(7, 8, '#161218'); d.px(7, 7, '#ffffff');
      d.px(12, 8, '#161218'); d.px(12, 7, '#ffffff');
      d.px(9, 10, '#3b2433'); d.px(10, 10, '#3b2433');
      d.px(6, 5, '#58c0c4'); d.px(13, 5, '#58c0c4');
      d.px(8, 13, '#d4a65e'); d.px(12, 13, '#d4a65e');
    }));
  }

  // Sleek pixel dolphin cameo sprite (flip horizontally via scale(-1,1) if needed)
  function dolphinSpr(biome) {
    const b = SURF_BIOMES[biome % 4];
    return once('surfDolph_' + biome, () => SPX(20, 12, (a) => {
      const body = a.mat('dlB', b.dolphin, 1, { spec: 0.4, rim: 0.45 });
      const belly = a.mat('dlU', b.dolphinHi, 1);
      // Arched leaping body
      a.poly([[2, 9], [6, 5], [12, 3], [17, 5], [19, 7], [15, 7], [10, 6], [6, 8], [3, 11]], IT, body);
      // Dorsal fin
      a.poly([[9, 4], [11, 1], [12, 4]], IT, body);
      // Tail fluke
      a.poly([[1, 8], [3, 9], [1, 11]], IT, body);
      // Belly highlight
      a.ell(12, 6.2, 4.2, 1.4, null, belly);
    }, (d) => {
      d.px(16, 5, '#161218');
      d.px(11, 3, '#e8fbff');
      d.px(13, 4, '#ffffff');
    }));
  }

  function Surf() {
    let tall, baseY, waveAmp, waveFreq;
    let camX, px, py, vx, vy, onWave, holding, inv, foamX;
    let flipAngle, flipState, pendingFlips, totalFlips;
    let dist, levelDist, level, carveBonusReady, speedBoostT, kelpSlowT;
    let mood, moodT, sq, boardTilt, flashT, tipT, tipDone;
    let diveCharge;
    let items, hazards, kelpPatches, sprays;
    let dolphin;
    let lastSpawnWx, lastHazardWx;
    let lastFlipSfxState;

    const GRAV = 264;
    const FLIP_OMEGA = 5.0;
    const TWO_PI = Math.PI * 2;

    function recalcLayout(ch) {
      tall = !M.quiet && ch > RH;
      baseY = tall ? ch - 96 : 238;
    }

    // Smoother, wider wave curves so next crest AND trough stay readable on 180px width
    function waveY(wx) {
      const a1 = waveAmp;
      const a2 = waveAmp * 0.24;
      const f1 = waveFreq;
      const f2 = waveFreq * 1.78;
      return baseY + Math.sin(wx * f1) * a1 + Math.cos(wx * f2 + 0.5) * a2;
    }

    function waveSlope(wx) {
      const a1 = waveAmp;
      const a2 = waveAmp * 0.24;
      const f1 = waveFreq;
      const f2 = waveFreq * 1.78;
      return Math.cos(wx * f1) * a1 * f1 - Math.sin(wx * f2 + 0.5) * a2 * f2;
    }

    function bgWaveY(wx) {
      return (baseY - 15) + Math.sin(wx * waveFreq * 0.82 + 1.2) * (waveAmp * 0.42);
    }

    function getFlipState(ang) {
      const norm = ((ang % TWO_PI) + TWO_PI) % TWO_PI;
      if (norm < Math.PI * 0.28 || norm > Math.PI * 1.72) return 0;
      if (norm < Math.PI * 0.78) return 1;
      if (norm < Math.PI * 1.28) return 2;
      return 3;
    }

    function hideTip() {
      if (!tipDone) {
        tipDone = true;
        tipT = 0;
        tip(null);
      }
    }

    function spawnDolphin() {
      dolphin = {
        x: 112 + rnd(-18, 22),
        t: 0,
        dur: 1.15,
        h: 22 + rnd(0, 8),
        baseOff: 0,
      };
    }

    function spawnAhead(targetWx) {
      while (lastSpawnWx < targetWx) {
        const step = 118 + rnd(0, 52);
        lastSpawnWx += step;
        const wx = lastSpawnWx;
        const wy = waveY(wx);
        const slope = waveSlope(wx);
        const roll = Math.random();
        if (roll < 0.62) {
          // Graceful parabolic sky arc tracing the optimal launch path!
          const count = Math.random() < 0.65 ? 5 : 3;
          const mid = (count - 1) / 2;
          const span = count === 5 ? 18 : 22;
          const apexLift = 58 + rnd(0, 12);
          for (let i = 0; i < count; i++) {
            const u = (i - mid) / Math.max(1, mid);
            const bwx = wx + (i - mid) * span;
            const arcLift = apexLift - u * u * 24;
            const isGold = count === 5 ? (i === 2) : (i === 1 && Math.random() < 0.55);
            items.push({
              kind: isGold ? 'gold' : 'banana',
              wx: bwx,
              y: Math.max(76, waveY(bwx) - arcLift),
              got: false,
              bob: rnd(0, 6.28),
            });
          }
        } else {
          // Golden tropical jump hoop framed cleanly above the crest
          items.push({
            kind: 'ring',
            wx,
            y: Math.max(82, wy - 48 - rnd(0, 14)),
            got: false,
            bob: rnd(0, 6.28),
          });
        }
        // Coral reef & pufferfish hazards on select sections at L2+
        if (level >= 2 && wx - lastHazardWx > 195 && Math.abs(slope) < 0.24 && Math.random() < clamp(0.28 + level * 0.04, 0.28, 0.58)) {
          const isPuffer = level >= 3 && Math.random() < 0.45 && wy > baseY - waveAmp * 0.3;
          hazards.push({
            kind: isPuffer ? 'puffer' : 'coral',
            wx,
            hit: false,
            bob: rnd(0, 6.28),
          });
          lastHazardWx = wx;
        }
      }
    }

    function spawnSpray(x, y, vx0, vy0, col, count) {
      for (let i = 0; i < count; i++) {
        if (sprays.length > 84) sprays.shift();
        sprays.push({
          x: x + rnd(-3, 3),
          y: y + rnd(-2, 2),
          vx: vx0 + rnd(-26, 26),
          vy: vy0 + rnd(-24, 6),
          c: col,
          sz: Math.random() < 0.42 ? 2 : 1,
          life: rnd(0.24, 0.50),
          maxLife: 0.50,
        });
      }
    }

    function setup(L) {
      level = L;
      const e = easeOf('surf');
      const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
      recalcLayout(ch);
      waveAmp = clamp(18 + (L - 1) * 1.4, 18, 28);
      waveFreq = 0.029 + Math.min(0.008, (L - 1) * 0.0010);
      levelDist = Math.round(1100 + 260 * Math.sqrt(Math.max(0, L - 1)));
      dist = 0;
      camX = 0;
      px = 68;
      vx = 78 + Math.min(26, (L - 1) * 3) * (1 - e * 0.25);
      vy = 0;
      py = waveY(camX + px);
      onWave = true;
      holding = false;
      inv = 0.6;
      foamX = -16;
      flipAngle = 0;
      flipState = 0;
      pendingFlips = 0;
      totalFlips = 0;
      carveBonusReady = true;
      speedBoostT = 0;
      kelpSlowT = 0;
      diveCharge = 0;
      flashT = 0;
      mood = null;
      moodT = 0;
      boardTilt = 0;
      lastFlipSfxState = 0;
      sq = mkSpring();
      items = [];
      hazards = [];
      kelpPatches = [];
      sprays = [];
      dolphin = null;
      lastSpawnWx = 148;
      lastHazardWx = 190;
      spawnAhead(camX + RW + 280);
      api.prog(0);
    }

    function launchFromWave(forceBoost) {
      if (!onWave) return;
      const wx = camX + px;
      const slope = waveSlope(wx);
      const speedRatio = clamp(vx / 108, 0.58, 1.46);
      const crestBonus = slope < 0.08 ? 1.18 : 0.92;
      vy = -(138 * speedRatio * crestBonus + (forceBoost || 0));
      onWave = false;
      diveCharge = 0;
      flipAngle = 0;
      flipState = 0;
      pendingFlips = 0;
      lastFlipSfxState = 0;
      gSquish(sq, 0.84, 1.22);
      snd('whoosh');
      spawnSpray(px, py, -vx * 0.36, -38, '#ffffff', 8);
      api.dust(px, py, '#e8fbff', 5);
    }

    function stepPhysics(dt) {
      const e = easeOf('surf');
      const biome = Math.floor((level - 1) / 2) % 4;
      const b = SURF_BIOMES[biome];
      const baseCruise = 72 + Math.min(28, (level - 1) * 3.2) * (1 - e * 0.25);
      const maxSpeed = 166 + Math.min(34, (level - 1) * 3);

      gSpring(sq, 1, 1, 0, dt);
      if (inv > 0) inv = Math.max(0, inv - dt);
      if (moodT > 0) moodT = Math.max(0, moodT - dt);
      if (speedBoostT > 0) speedBoostT = Math.max(0, speedBoostT - dt);
      if (kelpSlowT > 0) kelpSlowT = Math.max(0, kelpSlowT - dt);
      if (flashT > 0) flashT = Math.max(0, flashT - dt);
      if (tipT > 0) {
        tipT -= dt;
        if (tipT <= 0) hideTip();
      }

      if (dolphin) {
        dolphin.t += dt;
        if (dolphin.t >= dolphin.dur) dolphin = null;
      }

      const wx = camX + px;
      const wy = waveY(wx);
      const slope = waveSlope(wx);

      if (onWave) {
        if (holding) {
          if (slope > 0.06) {
            // Carving downslope: rapid acceleration + diegetic dive-charge glow & rooster-tail spray!
            vx += (248 * slope + 54) * dt;
            diveCharge = clamp(diveCharge + dt * 1.9, 0, 1);
            if (Math.random() < 0.78) {
              spawnSpray(px - 11, py + 1, -vx * 0.52, -26 - rnd(0, 24), Math.random() < 0.35 ? b.crestHi : b.foam, 1);
            }
            if (carveBonusReady && slope > 0.34 && vx > baseCruise + 26) {
              carveBonusReady = false;
              flt(px, py - 24, 'ИДЕАЛЬНО!');
              api.stars(px - 4, py - 4, '#ffe866', 5);
              api.ring(px, py, 3, 18, b.crestHi, 0.28, 0.45);
              api.hitStop(0.025);
              snd('tick');
            }
          } else if (slope < -0.05) {
            // Holding on an upslope causes drag
            vx -= (162 * Math.abs(slope) + 44) * dt;
            diveCharge = Math.max(0, diveCharge - dt * 2.5);
            if (Math.random() < 0.35) spawnSpray(px - 7, py, -vx * 0.25, -14, b.foamShade, 1);
          } else {
            vx -= 12 * dt;
            diveCharge = Math.max(0, diveCharge - dt * 1.2);
          }
        } else {
          // Gliding freely: gentle settle toward cruise speed
          diveCharge = Math.max(0, diveCharge - dt * 3.0);
          vx += (baseCruise - vx) * (1 - Math.exp(-1.1 * dt));
          if (slope < -0.20 && vx > baseCruise + 22 && wy < baseY - waveAmp * 0.52) {
            launchFromWave(10);
          }
        }

        if (onWave) {
          py = wy;
          vy = slope * vx;
          boardTilt = slope > 0.38 ? -2 : slope > 0.14 ? -1 : slope < -0.36 ? 2 : slope < -0.14 ? 1 : 0;
          if (slope < -0.12) carveBonusReady = true;
          flipAngle = 0;
          flipState = 0;
          pendingFlips = 0;
        }
      } else {
        // Airborne physics
        vy += GRAV * dt;
        py += vy * dt;
        if (py < 64) {
          py = 64;
          if (vy < 0) vy *= 0.2;
        }
        boardTilt = vy < -90 ? 2 : vy < -22 ? 1 : vy > 95 ? -2 : vy > 26 ? -1 : 0;

        if (holding) {
          const prevTurns = Math.floor(flipAngle / TWO_PI);
          flipAngle += FLIP_OMEGA * dt;
          const nextTurns = Math.floor(flipAngle / TWO_PI);
          if (nextTurns > prevTurns) {
            pendingFlips += (nextTurns - prevTurns);
            snd('whoosh');
            api.stars(px, py - 10, '#ffe866', 5);
            api.ring(px, py - 10, 4, 20, '#fff4b8', 0.26, 0.45);
          }
          flipState = getFlipState(flipAngle);
          if (flipState !== lastFlipSfxState && flipState > 0) {
            lastFlipSfxState = flipState;
          }
        } else {
          const norm = ((flipAngle % TWO_PI) + TWO_PI) % TWO_PI;
          if (norm < Math.PI * 0.48) flipAngle -= norm * (1 - Math.exp(-10 * dt));
          else if (norm > Math.PI * 1.52) flipAngle += (TWO_PI - norm) * (1 - Math.exp(-10 * dt));
          flipState = getFlipState(flipAngle);
        }

        // Check landing on wave surface
        if (py >= wy && vy >= 0) {
          py = wy;
          onWave = true;
          const fs = flipState;
          const wipeout = (fs === 2) || (fs === 1 && e < 0.08);
          if (wipeout && inv <= 0) {
            api.hurt();
            inv = 1.2;
            flashT = 0.09;
            vx = Math.max(44, baseCruise * 0.62);
            mood = 'hurt';
            moodT = 0.72;
            gSquish(sq, 1.32, 0.68);
            api.hitStop(0.045);
            api.shake(4.5);
            api.kick(0, 3.5);
            spawnSpray(px, py, 0, -48, b.foam, 14);
            api.ring(px, py, 4, 24, b.foam, 0.36, 0.55);
            snd('splash');
          } else {
            gSquish(sq, 1.22, 0.80);
            spawnSpray(px - 6, py, -vx * 0.32, -30, b.foam, 9);
            if (pendingFlips >= 1) {
              totalFlips += pendingFlips;
              vx = Math.min(maxSpeed, vx + 42 * pendingFlips);
              speedBoostT = 0.90;
              flashT = 0.06;
              mood = 'happy';
              moodT = 0.80;
              api.bonus(1, px, py - 24);
              flt(px, py - 28, pendingFlips > 1 ? 'САЛЬТО X' + pendingFlips + '!' : 'САЛЬТО!');
              api.popnum(px, py - 15, 'X' + pendingFlips, '#ffe866', 0.6);
              api.stars(px, py - 8, '#ffe866', 9);
              api.ring(px, py, 5, 30, '#ffe866', 0.42, 0.6);
              api.hitStop(0.028);
              api.shake(2.8);
              spawnDolphin();
              snd('coin');
            } else if (slope > 0.08) {
              vx = Math.min(maxSpeed, vx + 22);
              speedBoostT = 0.45;
              flt(px, py - 22, 'ЧИСТЫЙ ВХОД!');
              api.ring(px, py, 3, 20, b.crestHi, 0.30, 0.48);
              api.hitStop(0.025);
              snd('splash');
            }
          }
          flipAngle = 0;
          flipState = 0;
          pendingFlips = 0;
          lastFlipSfxState = 0;
          carveBonusReady = true;
        }
      }

      if (speedBoostT > 0) vx = Math.max(vx, baseCruise + 32);
      if (kelpSlowT > 0) vx *= (1 - 1.4 * dt);
      vx = clamp(vx, 34, maxSpeed);

      camX += vx * dt;
      dist += vx * dt;

      const targetPx = clamp(56 + (vx - baseCruise) * 0.52, 44, 108);
      px += (targetPx - px) * (1 - Math.exp(-3.8 * dt));

      // Curling barrel wave wall chase
      const foamChase = (baseCruise * (0.94 + Math.min(0.14, (level - 1) * 0.015))) * (1 - e * 0.32);
      const foamDrift = (foamChase - vx) * 0.56;
      foamX = clamp(foamX + foamDrift * dt, -28, px + 6);
      if (foamX > -8 && Math.random() < 0.38) {
        const wyF = waveY(camX + Math.max(0, foamX));
        spawnSpray(foamX + 8, Math.max(66, wyF - 30 + rnd(-6, 10)), rnd(18, 46), rnd(-24, -4), b.foam, 1);
      }
      if (px <= foamX + 12 && inv <= 0) {
        api.hurt();
        inv = 1.2;
        flashT = 0.09;
        foamX = -24;
        vx = baseCruise * 0.96;
        mood = 'hurt';
        moodT = 0.7;
        api.shake(5);
        api.hitStop(0.05);
        api.kick(3, 0);
        spawnSpray(px, py - 4, 26, -34, b.foam, 14);
        snd('splash');
      }

      // Collectibles (bananas, gold bananas & tropical jump hoops)
      const headY = py - 13;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.got) continue;
        const sx = it.wx - camX;
        const sy = it.y + Math.sin(M.gT * 3.8 + it.bob) * 3;
        if (Math.abs(sx - px) < (it.kind === 'ring' ? 16 : 14) && Math.abs(sy - headY) < (it.kind === 'ring' ? 20 : 16)) {
          it.got = true;
          api.bonus(1, sx, sy);
          if (it.kind === 'ring') {
            vx = Math.min(maxSpeed, vx + 32);
            speedBoostT = 0.65;
            flashT = 0.05;
            api.ring(sx, sy, 6, 28, '#ffe866', 0.38, 0.55);
            api.stars(sx, sy, '#ffe866', 10);
            for (let k = 0; k < 8; k++) {
              const ang = (k / 8) * TWO_PI;
              spawnSpray(sx, sy, Math.cos(ang) * 44, Math.sin(ang) * 44, k % 2 ? '#ffe866' : '#fff8c8', 1);
            }
            flt(sx, sy - 10, 'УСКОР!');
            api.hitStop(0.025);
            snd('coin');
          } else {
            api.stars(sx, sy, it.kind === 'gold' ? '#fff4b8' : '#ffd23a', it.kind === 'gold' ? 7 : 5);
            api.popnum(sx, sy - 6, '+1', '#ffe866', 0.45);
            snd('coin');
          }
        }
      }
      items = items.filter((it) => !it.got && (it.wx - camX) > -30);

      // Coral reef & pufferfish hazards
      for (let i = 0; i < hazards.length; i++) {
        const hz = hazards[i];
        if (hz.hit) continue;
        const sx = hz.wx - camX;
        const wyH = waveY(hz.wx);
        const hTop = hz.kind === 'puffer' ? wyH - 12 : wyH - 11;
        if (Math.abs(sx - px) < 9 && py >= hTop && inv <= 0) {
          hz.hit = true;
          api.hurt();
          inv = 1.2;
          flashT = 0.09;
          vx = Math.max(44, baseCruise * 0.62);
          mood = 'hurt';
          moodT = 0.65;
          api.shake(4);
          api.hitStop(0.04);
          api.kick(-2, 2);
          spawnSpray(sx, wyH - 5, 0, -40, hz.kind === 'puffer' ? '#ffe088' : '#ff6858', 10);
          snd('bonk');
        }
      }
      hazards = hazards.filter((hz) => (hz.wx - camX) > -30);

      // Cheeps lime-kelp patches (telegraphed crest slick)
      for (let i = 0; i < kelpPatches.length; i++) {
        const kp = kelpPatches[i];
        if (kp.hit) continue;
        const sx = kp.wx - camX;
        const wyK = waveY(kp.wx);
        if (onWave && Math.abs(sx - px) < 16 && py >= wyK - 8) {
          kp.hit = true;
          kelpSlowT = 0.65;
          vx = Math.max(40, vx * 0.68);
          spawnSpray(px, py, -18, -32, '#9eff3a', 9);
          flt(px, py - 18, 'ТИНА!');
          snd('splash');
        }
      }
      kelpPatches = kelpPatches.filter((kp) => (kp.wx - camX) > -40);

      // Update spray particles
      for (let i = sprays.length - 1; i >= 0; i--) {
        const sp = sprays[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        if (sp.life <= 0) sprays.splice(i, 1);
      }

      spawnAhead(camX + RW + 280);
      api.prog(clamp(dist / levelDist, 0, 1));
      if (dist >= levelDist) {
        flt(90, Math.max(82, baseY - 64), 'ВОЛНА ПРОЙДЕНА!');
        api.levelUp();
      }
    }

    const g = {
      snapY: 132,
      cheepsAnchor() {
        const targetWx = camX + Math.min(RW - 18, Math.max(120, vx * 1.4));
        return { x: clamp(Math.round(targetWx - camX), 90, RW - 16), y: Math.round(waveY(targetWx)) };
      },
      cheepsApply() {
        hideTip();
        const leadDist = Math.max(RW + 28, vx * 1.45);
        const kWx = camX + leadDist;
        kelpPatches.push({ wx: kWx, hit: false, t: 0 });
        const sx = clamp(Math.round(kWx - camX), 80, RW - 14);
        api.stars(sx, Math.round(waveY(kWx)) - 6, '#a8ff48', 4);
        return { pawTarget: { x: sx, y: Math.round(waveY(kWx)) } };
      },
      init(L) {
        setup(L);
        tipDone = false;
        if (L === 1) {
          tipT = 3.6;
          tip('Держи на спуске — разгон и сальто, отпусти на гребне!');
        } else {
          tipT = 0;
          tipDone = true;
        }
      },
      onLevel(L) {
        setup(L);
        tipT = 0;
        tipDone = true;
      },
      demo() {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        recalcLayout(ch);
        setup(1);
        inv = 0;
        camX = 110;
        px = 92;
        foamX = 28;
        const crestWx = camX + px;
        py = waveY(crestWx) - 46;
        onWave = false;
        vy = -34;
        flipAngle = 0;
        flipState = 0;
        boardTilt = 1;
        items = [
          { kind: 'banana', wx: crestWx + 16, y: py - 16, got: false, bob: 0 },
          { kind: 'gold', wx: crestWx + 36, y: py - 22, got: false, bob: 0 },
          { kind: 'banana', wx: crestWx + 56, y: py - 12, got: false, bob: 0 },
          { kind: 'ring', wx: crestWx + 68, y: py + 6, got: false, bob: 0 },
        ];
        sprays = [
          { x: 64, y: waveY(camX + 64) - 4, vx: -18, vy: -14, c: '#ffffff', sz: 2, life: 0.4, maxLife: 0.4 },
          { x: 74, y: waveY(camX + 74) - 14, vx: -12, vy: -18, c: '#c8f8ff', sz: 2, life: 0.4, maxLife: 0.4 },
          { x: 54, y: waveY(camX + 54) - 8, vx: -20, vy: -10, c: '#ffffff', sz: 1, life: 0.4, maxLife: 0.4 },
          { x: 40, y: waveY(camX + 40) - 24, vx: 22, vy: -14, c: '#e8fcff', sz: 2, life: 0.4, maxLife: 0.4 },
        ];
        dolphin = { x: 146, t: 0.52, dur: 1.15, h: 24, baseOff: 0 };
      },
      update(dt) {
        let rem = Math.min(dt, 0.05);
        while (rem > 0) {
          const step = Math.min(rem, 1 / 60);
          stepPhysics(step);
          rem -= step;
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        if (!M.quiet) recalcLayout(ch);
        const biome = Math.floor((level - 1) / 2) % 4;
        const b = SURF_BIOMES[biome];
        const t = M.gT || 0;

        // 1. Sky + sun atmospheric bloom & rays
        ctx.drawImage(bgSurf(ch, biome), 0, 0);
        const sy = Math.min(b.sunY, Math.max(66, Math.round(ch * 0.28)));
        if (b.starMode) {
          mgDiffuse(ctx, 140, sy, 46, 36, b.sunBloom, 0.16, { core: 0.24 });
          // Twinkling horizon stars
          if ((Math.floor(t * 4) & 1) === 0) P.p(34, 42, '#ffffff');
          if ((Math.floor(t * 3 + 1) & 1) === 0) P.p(96, 56, '#9ef8ff');
        } else {
          mgDiffuse(ctx, 138, sy, 58, 44, b.sun, 0.26, { core: 0.36 });
          drawSunRays(ctx, ch, t, b.sunCore, b.rayA);
        }

        // Multi-speed fluffy shaded parallax clouds
        const cFarX = Math.floor(camX * 0.04 + t * 4) % RW;
        const cNearX = Math.floor(camX * 0.10 + t * 9) % RW;
        const cldFar = cloudStrip(biome, 0);
        const cldNear = cloudStrip(biome, 1);
        const cldY = Math.max(36, Math.round(ch * 0.16));
        ctx.drawImage(cldFar, -cFarX, cldY);
        ctx.drawImage(cldFar, RW - cFarX, cldY);
        ctx.drawImage(cldNear, -cNearX, cldY + 24);
        ctx.drawImage(cldNear, RW - cNearX, cldY + 24);

        // Animated flapping seagulls
        for (let bi = 0; bi < 3; bi++) {
          const bx = Math.round(((bi * 64 + t * (12 + bi * 3.5)) % 208) - 14);
          const by = Math.round(cldY + 12 + bi * 16 + Math.sin(t * 2.8 + bi * 1.4) * 3);
          const flap = Math.floor(t * 6.5 + bi * 1.7) % 3;
          const wy0 = flap === 0 ? -2 : flap === 1 ? 0 : 1;
          P.p(bx - 3, by + wy0, b.bird);
          P.p(bx - 2, by + (wy0 < 0 ? -1 : 0), b.bird);
          P.p(bx - 1, by, b.bird);
          P.p(bx, by + 1, b.bird);
          P.p(bx + 1, by, b.bird);
          P.p(bx + 2, by + (wy0 < 0 ? -1 : 0), b.bird);
          P.p(bx + 3, by + wy0, b.bird);
        }

        // 2. Parallax volcanic islands with real pixel palm groves
        const farScroll = Math.floor(camX * 0.08) % RW;
        const nearScroll = Math.floor(camX * 0.22) % RW;
        const islY = Math.round(baseY - 52);
        const farImg = islandLayer(biome, true);
        const nearImg = islandLayer(biome, false);
        ctx.drawImage(farImg, -farScroll, islY);
        ctx.drawImage(farImg, RW - farScroll, islY);
        ctx.drawImage(nearImg, -nearScroll, islY + 3);
        ctx.drawImage(nearImg, RW - nearScroll, islY + 3);

        // 3. Background parallax ocean swell + shimmering sun-path reflection
        for (let x = 0; x < RW; x++) {
          const by = Math.round(bgWaveY(camX * 0.45 + x));
          if (by < ch) {
            const d = ch - by;
            const topB = Math.min(d, 5);
            P.vl(x, by, topB, b.bgWaveMid);
            if (d > 5) P.vl(x, by + 5, d - 5, b.bgWave);
            P.p(x, by, b.bgCrest);
          }
        }
        // Sun-path water reflection directly below the sun/moon
        const refCx = b.starMode ? 140 : 138;
        const refTop = Math.round(bgWaveY(camX * 0.45 + refCx)) + 2;
        for (let k = 0; k < 9; k++) {
          const ry = refTop + k * 2;
          const rw = Math.max(4, Math.round(18 - k * 1.4 + Math.sin(t * 7 + k * 1.9) * 3));
          const rx = refCx - Math.round(rw / 2) + Math.round(Math.sin(t * 4.5 + k) * 2);
          ctx.globalAlpha = clamp(0.65 - k * 0.06, 0.14, 0.65);
          P.hl(rx, ry, rw, k % 2 === 0 ? b.sunCore : b.sun);
        }
        ctx.globalAlpha = 1;

        // Background Dolphin Jump Cameo on flip combos (or demo)
        if (dolphin) {
          const u = clamp(dolphin.t / dolphin.dur, 0, 1);
          const dx = Math.round(dolphin.x - (u - 0.5) * 34);
          const dyBase = Math.round(bgWaveY(camX * 0.45 + dx));
          const arc = Math.sin(u * Math.PI);
          const dy = Math.round(dyBase - arc * dolphin.h);
          if (dy < dyBase + 2) {
            ctx.drawImage(dolphinSpr(biome), dx - 10, dy - 8);
          }
          // Tiny entry/exit splash droplets
          if (u < 0.25 || u > 0.78) {
            const spl = Math.floor(t * 14) & 1;
            P.p(dx - 4 - spl, dyBase - 2, b.foam);
            P.p(dx + 3 + spl, dyBase - 3, b.crestHi);
          }
        }

        // 4. Floating Golden Jump Hoops & Parabolic Banana Arcs
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.got) continue;
          const sx = Math.round(it.wx - camX);
          const sy0 = Math.round(it.y + Math.sin(t * 3.8 + it.bob) * 3);
          if (sx < -20 || sx > RW + 20) continue;
          if (it.kind === 'ring') {
            const pulse = 0.18 + Math.sin(t * 6 + it.bob) * 0.08;
            mgDiffuse(ctx, sx, sy0, 18, 22, '#ffe866', pulse, { core: 0.14 });
            ctx.drawImage(hoopSpr(), sx - 11, sy0 - 13);
            if (((Math.floor(t * 7) + i) % 3) === 0) {
              P.p(sx + 7, sy0 - 9, '#ffffff');
              P.p(sx - 8, sy0 + 7, '#fff4b8');
            }
          } else {
            const spr = it.kind === 'gold' ? ARTG.gold() : ART.food('banana');
            if (it.kind === 'gold') {
              mgDiffuse(ctx, sx, sy0, 12, 12, '#ffe866', 0.22, { core: 0.18 });
            }
            ctx.drawImage(spr, sx - Math.round(spr.width / 2), sy0 - Math.round(spr.height / 2));
          }
        }

        // 5. Contour-Shaded Rolling Foreground Ocean Wave
        const camInt = Math.floor(camX);
        for (let x = 0; x < RW; x++) {
          const wx = camX + x;
          const wy = Math.round(waveY(wx));
          if (wy >= ch) continue;
          const sl = waveSlope(wx);
          const depth = ch - wy;
          // Crest height factor: thicker sunlit band on crests and front faces
          const crestF = clamp((baseY - wy) / Math.max(1, waveAmp), -1, 1);
          const topH = Math.min(depth, Math.round(5 + Math.max(0, crestF) * 4));
          const midH = Math.min(Math.max(0, depth - topH), Math.round(14 + Math.max(0, crestF) * 5));
          const trH = Math.min(Math.max(0, depth - topH - midH), 16);

          P.vl(x, wy, topH, b.waterTop);
          if (topH >= 4 && crestF > 0.2) P.vl(x, wy + 2, 2, b.waterLite);
          if (midH > 0) P.vl(x, wy + topH, midH, b.waterMid);
          if (trH > 0) P.vl(x, wy + topH + midH, trH, b.waterTrough);
          if (depth > topH + midH + trH) {
            P.vl(x, wy + topH + midH + trH, depth - topH - midH - trH, b.waterDeep);
          }

          // Curling bright foam lip following wave normal/slope
          P.p(x, wy, b.crest);
          P.p(x, wy + 1, b.crestHi);
          if (crestF > 0.35 || sl > 0.25) {
            P.p(x, wy + 2, b.crest);
            if (((x + camInt) & 5) < 3) P.p(x, wy + 3, b.crestHi);
          } else if (((x + camInt) & 7) < 3) {
            P.p(x, wy + 2, b.crestHi);
          }

          // Animated subsurface caustic shimmer streaks
          const ca = (x + Math.floor(camX * 0.72 + t * 14));
          if ((ca % 19) < 3) {
            const cy1 = wy + 6 + ((ca * 3) % 7);
            if (cy1 < ch - 2) P.p(x, cy1, b.caustic);
          }
          if (((x + Math.floor(camX * 0.45 - t * 8)) % 29) < 2) {
            const cy2 = wy + 15 + ((x * 5) % 8);
            if (cy2 < ch - 2) P.p(x, cy2, b.waterLite);
          }
        }

        // Drifting surface foam flecks & diagonal sun glints on foreground wave
        for (let k = 0; k < 6; k++) {
          const sx = (k * 31 + Math.floor(180 - ((t * 16) % 180))) % RW;
          const sy0 = Math.round(waveY(camX + sx)) + 4 + (k % 3) * 6;
          if (sy0 < ch - 3) P.hl(sx, sy0, 2 + (k % 2), k % 2 === 0 ? b.foam : b.crestHi);
        }

        // 6. 3D SPX Coral Reef & Pufferfish Sea Hazards with water foam collars
        for (let i = 0; i < hazards.length; i++) {
          const hz = hazards[i];
          const sx = Math.round(hz.wx - camX);
          if (sx < -16 || sx > RW + 16) continue;
          const wyH = Math.round(waveY(hz.wx));
          const bob = hz.kind === 'puffer' ? Math.round(Math.sin(t * 5 + hz.bob) * 2) : 0;
          if (hz.kind === 'puffer') {
            ctx.drawImage(pufferSpr(), sx - 10, wyH - 13 + bob);
          } else {
            ctx.drawImage(coralSpr(), sx - 11, wyH - 12);
          }
          // Animated white water foam collar
          const fw = (Math.floor(t * 8 + i) & 1) ? 14 : 12;
          P.hl(sx - Math.floor(fw / 2), wyH, fw, b.foam);
          P.p(sx - Math.floor(fw / 2) - 1, wyH + 1, b.crestHi);
          P.p(sx + Math.floor(fw / 2), wyH + 1, b.crestHi);
        }

        // 7. Cheeps lime-kelp patches (shaded waving fronds in glowing slick)
        for (let i = 0; i < kelpPatches.length; i++) {
          const kp = kelpPatches[i];
          const sx = Math.round(kp.wx - camX);
          if (sx < -24 || sx > RW + 24) continue;
          const wyK = Math.round(waveY(kp.wx));
          P.ell(sx, wyK + 1, 13, 3, '#2b6a14');
          P.hl(sx - 11, wyK - 1, 22, '#7ee028');
          P.hl(sx - 8, wyK - 2, 16, '#d8ff72');
          const sway = Math.round(Math.sin(t * 9 + i) * 1.5);
          P.vl(sx - 7 + sway, wyK - 6, 5, '#68d420');
          P.p(sx - 7 + sway, wyK - 6, '#e8ff9a');
          P.vl(sx + 5 - sway, wyK - 5, 4, '#68d420');
          P.p(sx + 5 - sway, wyK - 5, '#e8ff9a');
        }

        // 8. Grounded shadow on wave surface beneath Abibyan
        const wyUnder = Math.round(waveY(camX + px));
        const airH = Math.max(0, wyUnder - py);
        const shRx = Math.max(4, Math.round(12 - airH * 0.10));
        ctx.globalAlpha = clamp(0.32 - airH * 0.004, 0.08, 0.32);
        P.ell(Math.round(px), wyUnder + 1, shRx, 2, '#082438');
        ctx.globalAlpha = 1;

        // 9. Diegetic dive-charge glow beneath surfboard while carving downslope
        if (onWave && diveCharge > 0.12) {
          mgDiffuse(ctx, Math.round(px), Math.round(py) + 1, Math.round(12 + diveCharge * 10), Math.round(6 + diveCharge * 4), '#ffe866', diveCharge * 0.42, { core: 0.35 });
        }

        // 10. Abibyan + 3D Tropical Surfboard (upright drawM OR 4-frame SPX flip sprites)
        const blink = inv > 0 && (Math.floor(t * 18) & 1);
        if (!blink) {
          if (onWave || flipState === 0) {
            const brd = boardSpr(boardTilt);
            ctx.drawImage(flashT > 0 ? spFlash(brd) : brd, Math.round(px) - 15, Math.round(py) - 6);
            const p = mp(0.5, { legs: 'stand', pose: 'idle' });
            const slNow = waveSlope(camX + px);
            if (moodT > 0 && mood === 'hurt') {
              p.pose = 'cover';
              p.eyes = { mode: 'dizzy' };
              p.mouth = 'wavy';
              p.ear = -1;
            } else if (!onWave) {
              p.pose = 'up';
              p.eyes = { mode: 'happy', look: [1, vy < 0 ? -1 : 1] };
              p.mouth = 'laugh';
              p.ear = 1;
            } else if (holding && slNow > 0.08) {
              p.legs = 'tuck';
              p.pose = 'wave';
              p.eyes = { mode: 'happy', look: [1, 1] };
              p.mouth = 'laugh';
              p.ear = 1;
            } else {
              p.eyes = { mode: 'open', look: [1, slNow < -0.18 ? -1 : 0] };
              p.mouth = speedBoostT > 0 ? 'laugh' : 'smile';
              p.ear = speedBoostT > 0 ? 1 : 0;
            }
            if (api.over_) {
              p.pose = 'idle';
              p.eyes = { mode: 'dizzy' };
              p.mouth = 'wavy';
            }
            drawM(ctx, p, Math.round(px), Math.round(py) - 3, sq);
          } else {
            // Golden spin-trail pixel arc around Abibyan during aerial backflips
            const cyF = Math.round(py) - 14;
            for (let k = 0; k < 5; k++) {
              const a0 = flipAngle - 0.55 - k * 0.32;
              const rx0 = Math.round(px + Math.cos(a0) * 16);
              const ry0 = Math.round(cyF + Math.sin(a0) * 16);
              ctx.globalAlpha = clamp(0.85 - k * 0.16, 0.2, 0.85);
              P.r(rx0, ry0, k < 2 ? 2 : 1, k < 2 ? 2 : 1, k === 0 ? '#ffffff' : '#ffe866');
            }
            ctx.globalAlpha = 1;
            const fspr = flipSpr(flipState);
            ctx.drawImage(flashT > 0 ? spFlash(fspr) : fspr, Math.round(px) - 19, Math.round(py) - 32);
          }
        }

        // 11. Spray particles
        for (let i = 0; i < sprays.length; i++) {
          const sp = sprays[i];
          ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0.2, 1);
          P.r(Math.round(sp.x), Math.round(sp.y), sp.sz, sp.sz, sp.c);
        }
        ctx.globalAlpha = 1;

        // 12. True Layered Curling Barrel Wave Wall (left chaser)
        const fxWall = Math.round(foamX);
        if (fxWall > -26) {
          const wyF = Math.round(waveY(camX + Math.max(0, fxWall)));
          const topY = Math.max(58, wyF - 44);
          const wallH = ch - topY;
          for (let y = topY; y < ch; y++) {
            const u = (y - topY) / Math.max(1, wallH);
            // Sweeping curved C-barrel silhouette overhanging at top
            const overhang = Math.sin(Math.min(1, u * 1.45) * Math.PI) * 16;
            const swirl = Math.sin(y * 0.20 + t * 9.5) * 2.5;
            const w = Math.max(0, Math.round(fxWall + overhang + swirl));
            if (w > 0) {
              // Deep hollow barrel interior shadow
              const innerW = Math.max(0, w - 9);
              if (innerW > 0) P.hl(0, y, innerW, b.barrelDeep);
              // Translucent aqua-emerald barrel curve
              const midW = Math.min(w - innerW, 5);
              if (midW > 0) P.hl(innerW, y, midW, b.barrelMid);
              // Inner sunlit rim glow
              const glowX = Math.max(0, w - 4);
              P.hl(glowX, y, Math.min(2, w - glowX), b.barrelGlow);
              // Crisp foamy lip edge
              P.hl(Math.max(0, w - 2), y, 2, u < 0.35 ? b.foam : b.crestHi);
            }
          }
          // Swirling foam crest curls arching over the top of the barrel
          for (let i = 0; i < 5; i++) {
            const ang = i * 0.55;
            const cx0 = Math.max(-4, fxWall + Math.round(Math.sin(ang) * 12) + 4);
            const cy0 = topY + 2 + i * 7 + Math.round(Math.sin(t * 11 + i) * 2);
            const r0 = i === 0 ? 7 : i < 3 ? 6 : 5;
            P.ell(cx0, cy0, r0, r0 - 2, b.foamShade);
            P.ell(cx0 + 1, cy0 - 1, r0 - 1, r0 - 3, b.foam);
            P.p(cx0 + 2, cy0 - 2, '#ffffff');
          }
        }
      },
      down() {
        hideTip();
        holding = true;
      },
      up() {
        if (onWave && holding) {
          const wx = camX + px;
          const slope = waveSlope(wx);
          if (slope < 0.26) {
            launchFromWave(0);
          }
        }
        holding = false;
      },
      key(k, d) {
        if (k === 'Space' || k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter') {
          if (d) g.down();
          else g.up();
        }
      },
      st: () => ({
        x: px,
        y: py,
        vx,
        vy,
        onWave,
        flips: totalFlips,
        flipState,
        dist,
        levelDist,
        foamX,
        holding,
        inv,
      }),
    };

    return g;
  }

  return Surf;
});
