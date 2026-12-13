'use strict';
// ===== Rooms: backgrounds, furniture sprites, animated overlays =====
const ROOMS = (() => {
  const SP = MONKEY.sprite, K = MONKEY.K, IT = K.IT, ITC = K.ITC;
  const RW = 180, RH = 320, FLOOR = 228, GROUND = 270;
  const cache = {}; const get = (k, fn) => cache[k] || (cache[k] = fn());
  const EXT = {}; // hand-drawn rooms from the real flat register here: { bg, dyn, front, bedFront, night, spots }
  const bay = PX.bayer, hash = PX.hash;
  // ---------- painter helpers ----------
  function dither(P, x, y, w, h, c1, c2, t) { P.r(x, y, w, h, c1); P.ctx.fillStyle = c2; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bay(x + i, y + j) < t - 0.5) P.ctx.fillRect(x + i, y + j, 1, 1); }
  function vgrad(P, x, y, w, h, cols) {
    const n = cols.length - 1; for (let j = 0; j < h; j++) { const tt = j / Math.max(1, h - 1) * n; const k = Math.min(n - 1, Math.floor(tt)), fr = tt - k;
      for (let i = 0; i < w; i++) { P.ctx.fillStyle = (fr > bay(x + i, y + j) + 0.5) ? cols[k + 1] : cols[k]; P.ctx.fillRect(x + i, y + j, 1, 1); } }
  }
  function tile(w, h, fn) { const c = PX.canvas(w, h); fn(Painter(c.getContext('2d')), w, h); return c; }
  function fillPattern(ctx, tl, x, y, w, h, ox = 0, oy = 0) { ctx.save(); ctx.translate(ox, oy); const p = ctx.createPattern(tl, 'repeat'); ctx.fillStyle = p; ctx.fillRect(x - ox, y - oy, w, h); ctx.restore(); }
  const sprAt = (ctx, cv, x, y) => ctx.drawImage(cv, Math.round(x), Math.round(y));
  // furniture against the wall casts a crisp silhouette shadow on it (light from the top-left, like the sprite shading)
  const silh = new WeakMap();
  function silhouette(cv) { let s = silh.get(cv); if (!s) { s = PX.canvas(cv.width, cv.height); const x = s.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3a2030'; x.fillRect(0, 0, cv.width, cv.height); silh.set(cv, s); } return s; }
  function wallAt(ctx, cv, x, y, d = 3, wallY = FLOOR) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, RW, wallY); ctx.clip(); ctx.globalAlpha = 0.16; ctx.drawImage(silhouette(cv), Math.round(x) + d, Math.round(y) + Math.ceil(d * 0.67)); ctx.restore();
    sprAt(ctx, cv, x, y);
  }

  // ---------- floors (the flat's own; shop wallpapers/floors are gone) ----------
  const FLOORS = {
    cork: () => tile(96, 30, (P) => { // big cork tiles (48×15), staggered rows, mottled, soft seams
      const base = ['#c9a271', '#c39b69', '#cda676', '#c69f6d'], TW = 48, TH = 15;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const x0 = k * TW + r * 24 - 24, c = base[(r * 2 + k) % 4];
        for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const x = x0 + i; if (x < 0 || x >= 96) continue; const y = r * TH + j, n = hash(x >> 1, y >> (j % 2), 21 + r * 3 + k);
          P.p(x, y, n < 0.09 ? '#b98f5e' : n > 0.93 ? '#d7b385' : n > 0.9 && hash(x, y, 5) > 0.5 ? '#ad8455' : c); }
        if (x0 >= 0) P.r(x0, r * TH, 1, TH, '#b5905f'); }
      P.r(0, 0, 96, 1, '#b8935f'); P.r(0, TH, 96, 1, '#b8935f'); P.r(0, 1, 96, 1, 'rgba(255,240,210,0.2)'); P.r(0, TH + 1, 96, 1, 'rgba(255,240,210,0.2)'); }),
  };
  const floorTile = (id) => get('fl_' + id, FLOORS[id] || FLOORS.cork);
  function drawFloor(ctx, P, floor, y0, H = RH) { // Round 25: H > RH — the floor goes on below the picture (FILL)
    fillPattern(ctx, floorTile(floor), 0, y0, RW, H - y0, 0, y0);
    // depth shading toward the wall + vignette at the front
    for (let j = 0; j < 14; j++) { ctx.globalAlpha = 0.22 * (1 - j / 14); P.r(0, y0 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1;
    for (let j = 0; j < 30; j++) { ctx.globalAlpha = 0.12 * (j / 30); P.r(0, H - 30 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1;
  }
  // ---------- sky ----------
  const SKY = { day: ['#69b9ee', '#8fcdf3', '#bfe6f8', '#e6f6fb'], morning: ['#7d9fdc', '#c3b6dc', '#f4c4c0', '#ffe0b4'], evening: ['#3e4a8f', '#8a6aa8', '#e8848a', '#ffbe7a'], night: ['#0e1430', '#172250', '#223066', '#33437c'] };
  function calSeason(d = new Date()) { const m = d.getMonth(); return (m === 11 || m <= 1) ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'; }
  const DAYLIGHT = { winter: [7.5, 9.5, 15.5, 18.0], spring: [6.0, 8.5, 18.5, 21.0], summer: [4.5, 7.5, 20.5, 22.5], autumn: [6.5, 9.0, 17.0, 19.5] };
  function phase(d = new Date()) {
    const h = d.getHours() + d.getMinutes() / 60;
    const [m0, d0, e0, n0] = DAYLIGHT[calSeason(d)] || DAYLIGHT.spring;
    return h >= m0 && h < d0 ? 'morning' : h >= d0 && h < e0 ? 'day' : h >= e0 && h < n0 ? 'evening' : 'night';
  }
  function drawSky(ctx, P, x, y, w, h, ph, big) {
    vgrad(P, x, y, w, h, SKY[ph]);
    if (ph === 'night') { for (let k = 0; k < (big ? 60 : 14); k++) { const sx = x + Math.floor(hash(k, 3, 1) * w), sy = y + Math.floor(hash(k, 4, 1) * h * 0.8); P.p(sx, sy, k % 5 ? '#c8d2ff' : '#ffffff'); } }
    if (big) {
      if (ph === 'night') { P.circ(x + w * 0.78, y + 26, 9, '#fff2b0'); P.circ(x + w * 0.78 + 4, y + 23, 8, SKY.night[0]); }
      else { const sx = x + w * (ph === 'morning' ? 0.2 : ph === 'evening' ? 0.82 : 0.75), sy = y + (ph === 'day' ? 22 : 64); ctx.globalAlpha = 0.25; P.circ(sx, sy, 16, '#fff6c8'); ctx.globalAlpha = 1; P.circ(sx, sy, 10, ph === 'evening' ? '#ffd27a' : '#fff1a0'); P.circ(sx - 2, sy - 2, 6, '#fffbe0'); }
    } else if (ph !== 'night') { ctx.globalAlpha = 0.9; cloud(P, x + w * 0.25, y + h * 0.35, 0.6); cloud(P, x + w * 0.8, y + h * 0.6, 0.45); ctx.globalAlpha = 1; }
    else { P.circ(x + w * 0.72, y + h * 0.3, 4, '#fff2b0'); P.circ(x + w * 0.72 + 2, y + h * 0.3 - 1, 3.5, SKY.night[1]); }
  }
  function cloud(P, x, y, s = 1) { const c = '#ffffff', sh = '#dbeaf4'; P.ell(x, y + 2 * s, 14 * s, 5 * s, sh); P.ell(x - 6 * s, y, 7 * s, 6 * s, c); P.ell(x + 3 * s, y - 3 * s, 8 * s, 7 * s, c); P.ell(x + 10 * s, y + 1 * s, 6 * s, 5 * s, c); P.r(x - 13 * s, y + 2 * s, 28 * s, 4 * s, c); }

  // ---------- furniture sprites ----------
  const FUR = {
    painting: () => SP(40, 34, (a) => { a.rbox(0, 0, 40, 34, 2, IT, a.mat('gold', '#f2bf33')); a.box(4, 4, 36, 30, IT, a.mat('canvasG', '#4e6a3a'), { flat: 0.6 }); }, (d) => {
      for (let y = 5; y < 30; y++) for (let x = 5; x < 36; x++) if (bay(x, y) < (y - 5) / 25 - 0.5) d.px(x, y, '#3d5530');
      const B = ['.......bb.', '......yYb.', '.....yYY..', '....yYYY..', '...yYYYw..', '..yYYYYw..', '.yYYYYw...', 'yYYYYw....', 'yYYw......', '.yy.......'];
      const pal = { b: '#6b4a1f', y: '#d9a020', Y: '#f4cc3a', w: '#fff1a6' }; B.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) d.px(14 + i, 9 + j, pal[ch]); }));
      d.px(18, 13, '#2a1810'); d.px(20, 12, '#2a1810'); d.px(17, 16, '#7a3a2a'); d.px(18, 16, '#7a3a2a'); d.px(19, 15, '#7a3a2a');
      d.hline(8, 32, 27, '#6a4a2a'); }),
    carpet: (W = 76, H = 62) => SP(W, H, (a) => { a.rbox(0, 0, W, H - 4, 1, IT, a.mat('carpetR', '#a8323a'), { flat: 0.68, bulge: 0.05 }); }, (d) => {
      const pal = ['#7a1f2a', '#e0b050', '#2c3a6a', '#f2e2c0', '#a8323a', '#c8504a'];
      for (let y = 1; y < H - 5; y++) for (let x = 1; x < W - 1; x++) {
        let c; const u = Math.abs(x - (W - 1) / 2), v = Math.abs(y - (H - 5) / 2);
        if (x < 5 || x > W - 6 || y < 5 || y > H - 10) { c = ((x + y) >> 1) % 3 === 0 ? pal[1] : (x < 3 || x > W - 4 || y < 3 || y > H - 8) ? pal[2] : pal[0]; }
        else if (x < 7 || x > W - 8 || y < 7 || y > H - 12) c = pal[3];
        else { const dd = u / ((W - 20) / 2) + v / ((H - 22) / 2); const band = Math.floor(dd * 7); c = [pal[1], pal[2], pal[4], pal[0], pal[4], pal[5], pal[4], pal[2]][Math.min(7, band)]; if (band >= 5 && ((Math.floor(u / 3) + Math.floor(v / 3)) % 2 === 0) && hash(Math.floor(u / 3), Math.floor(v / 3), 2) > 0.5) c = pal[1]; }
        d.px(x, y, c);
      }
      for (let x = 2; x < W - 2; x += 2) { d.px(x, H - 4, '#f2e2c0'); d.px(x, H - 3, '#f2e2c0'); d.px(x, H - 2, '#e0d0a8'); } }),
    lamp: () => SP(24, 98, (a) => { a.ell(12, 95, 8.5, 2.8, IT, a.mat('lampB', '#5a4a3a')); a.tube([[12, 94, 1.1], [12, 22, 1.1]], IT, a.mat('brass', '#d0a040')); a.poly([[2, 26], [22, 26], [17, 4], [7, 4]], ITC, a.mat('shade', '#f3dfb0')); },
      (d) => {
        for (let y = 5; y <= 25; y++) { const u = (y - 4) / 22, xL = Math.round(7 - u * 5), xR = Math.round(17 + u * 5);
          d.px(xL + 2, y, '#fff8e2'); d.px(xL + 3, y, '#fff2cf');
          if (xR - 2 > xL + 4) d.px(xR - 2, y, '#d8be88');
        }
        d.hline(7, 17, 4, '#c8a056'); d.hline(2, 22, 25, '#c8a056');
        for (let x = 3; x <= 21; x += 2) d.px(x, 26, '#a87e3c');
        for (let y = 30; y < 92; y += 9) d.px(11, y, '#f4d878');
      }),
    plant: () => SP(32, 58, (a) => {
      const lf = a.mat('leafD', '#3f8f3a'), lf2 = a.mat('leafL', '#5fae45');
      a.tube([[16, 44, 1], [14, 26, 0.8], [10, 14, 0.6]], IT, a.mat('stemG', '#4a7a2a')); a.tube([[16, 44, 1], [19, 24, 0.8], [23, 12, 0.6]], IT, a.mat('stemG', '#4a7a2a'));
      [[7, 14, 5, 3.2, lf], [24, 11, 5, 3, lf], [12, 6, 4, 3.5, lf2], [20, 20, 5, 3, lf2], [9, 25, 5, 3, lf2], [25, 29, 4.5, 2.8, lf], [6, 34, 4.4, 2.6, lf], [17, 2.8, 3.2, 2.6, lf2], [16, 14, 4, 3, lf]].forEach(([x, y, rx, ry, m]) => a.ell(x, y, rx, ry, ITC, m));
      a.poly([[6, 42], [26, 42], [23, 57], [9, 57]], IT, a.mat('pot', '#c8643a')); a.box(5, 40, 27, 44, IT, a.mat('pot2', '#d8744a'));
    }),
    disco: () => SP(18, 18, (a) => { a.ell(9, 9, 8, 8, IT, a.mat('mirror', '#b8c4d4')); }, (d) => { for (let y = 1; y < 17; y++) for (let x = 1; x < 17; x++) if (d.on(x, y)) { if (x % 3 === 0 || y % 3 === 0) d.shade(x, y, -1); else if (hash(x, y, 5) > 0.8) d.px(x, y, '#ffffff'); } }),
    clock: () => SP(22, 22, (a) => { a.ell(11, 11, 10, 10, IT, a.mat('clockR', '#e8504a')); a.ell(11, 11, 7.6, 7.6, IT, a.mat('clockF', '#fff8ec'), { flat: 0.8 }); }, (d) => { [[11, 4], [18, 11], [11, 18], [4, 11]].forEach(([x, y]) => d.px(x, y, '#3b3742')); for (const [x, y] of [[6, 6], [16, 6], [6, 16], [16, 16]]) d.px(x, y, '#9a9088'); d.px(7, 5, '#ffffff'); d.px(8, 4, '#ffffff'); }),
    cactus: () => SP(14, 22, (a) => { const cm = a.mat('cact', '#5fae45'); a.ell(7, 8, 3.6, 7, IT, cm); a.tube([[4, 10, 1.4], [1.4, 9, 1.2], [1.4, 5, 1.1]], IT, cm); a.tube([[10, 8, 1.3], [12.4, 7, 1.1], [12.4, 3.6, 1]], IT, cm); a.poly([[2, 14], [12, 14], [11, 21], [3, 21]], IT, a.mat('pot', '#c8643a')); a.box(1.5, 13, 12.5, 15.2, IT, a.mat('pot2', '#d8744a')); }, (d) => { d.px(7, 0, '#ff8fb1'); d.px(6, 1, '#ff6896'); d.px(8, 1, '#ff6896'); d.px(7, 1, '#ffe478'); [[5, 5], [9, 9], [6, 11], [8, 4], [2, 6], [12, 5]].forEach(([x, y]) => d.px(x, y, '#e8f8d0')); d.hline(3, 10, 15, '#964224'); }),
    mat: () => SP(84, 18, (a) => { a.rbox(0, 0, 84, 18, 6, IT, a.mat('matB', '#6aa0d8', 3), { flat: 0.66, bulge: 0.15 }); }, (d) => { for (let x = 4; x < 80; x++) { if (Math.floor(x / 6) % 2) { d.pxk(x, 5, '#ffffff', 1 << IT); d.pxk(x, 12, '#ffffff', 1 << IT); } } }),
    fern: () => SP(34, 50, (a) => {
      const lf = a.mat('fern', '#3f9642'), lf2 = a.mat('fernL', '#6cc452');
      [[[17, 36], [5, 22], [0, 30], lf], [[17, 36], [10, 10], [4, 8], lf2], [[17, 36], [17, 6], [16, 0], lf2], [[17, 36], [25, 10], [31, 9], lf], [[17, 36], [30, 22], [34, 31], lf], [[17, 36], [11, 20], [5, 18], lf2], [[17, 36], [24, 19], [29, 20], lf2]].forEach(([p0, p1, p2, m]) => a.tube(ART.curve([p0, p1, p2], 10, (t) => 0.6 + 2.2 * Math.sin(Math.PI * t)), ITC, m));
      a.box(6, 33, 28, 37, IT, a.mat('potWT', '#f4ede0'));
      a.poly([[7, 36], [27, 36], [24, 50], [10, 50]], IT, a.mat('potW', '#e8e0d4'));
    }, (d) => {
      d.hline(8, 25, 36, '#b8aea0'); d.hline(7, 26, 34, '#ffffff');
      for (let y = 38; y < 49; y++) { d.px(11, y, '#f8f4ec'); d.px(12, y, '#f4ede2'); d.px(22, y, '#c8beb0'); }
      d.hline(11, 22, 42, '#d2c6b6'); d.hline(11, 22, 43, '#b8a894'); // subtle ceramic band
      for (const [x, y] of [[16, 4], [11, 11], [23, 12], [7, 23], [27, 23]]) d.px(x, y, '#a8e878');
    }),
    poster: () => SP(26, 36, (a) => { a.box(0, 0, 26, 36, IT, a.mat('pFrame', '#241c2c'), { flat: 0.5 }); a.box(2, 2, 24, 34, IT, a.mat('paper', '#2a265a'), { flat: 0.65 }); }, (d) => {
      // retro synthwave sunset poster: warm violet-coral sky, striped sun, dark mountain silhouettes, twinkling stars & crisp frame highlight
      const sky = ['#1d1b46', '#2c2564', '#4a2c7c', '#7a3688', '#b84880', '#e66c6c'];
      for (let y = 2; y < 24; y++) { const idx = Math.min(5, Math.floor((y - 2) / 3.8)); d.hline(2, 23, y, sky[idx]); }
      for (const [sx, sy] of [[5, 4], [19, 5], [7, 8], [21, 9], [4, 11]]) d.px(sx, sy, '#fff4d8');
      for (let y = 8; y <= 20; y++) for (let x = 7; x <= 19; x++) {
        const dist = Math.hypot(x - 13, y - 14);
        if (dist <= 5.4) {
          if (y > 14 && (y - 14) % 2 === 0) continue;
          d.px(x, y, y < 12 ? '#fff08a' : y < 15 ? '#ffc43a' : '#ff7e4a');
        }
      }
      // mountains & water reflection
      for (let x = 2; x <= 23; x++) {
        const m1 = 23 - Math.round(Math.max(0, 5 - Math.abs(x - 7) * 0.9, 6 - Math.abs(x - 18) * 0.8));
        for (let y = m1; y <= 25; y++) d.px(x, y, y === m1 ? '#4a306a' : '#241840');
        for (let y = 26; y <= 33; y++) d.px(x, y, y % 2 ? '#1e1a44' : '#2c245a');
      }
      for (let y = 26; y <= 32; y += 2) { const hw = Math.max(1, 5 - ((y - 26) >> 1)); d.hline(13 - hw, 13 + hw, y, y < 29 ? '#ff9860' : '#ffd260'); }
      d.hline(1, 24, 1, '#483e56'); d.px(3, 3, '#9a8ec0'); d.px(4, 3, '#9a8ec0'); d.px(3, 4, '#9a8ec0');
    }),
    nightlight: () => SP(16, 16, (a) => { const pts = []; for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.2 : 7.4; pts.push([8 + Math.cos(an) * r, 8.6 + Math.sin(an) * r]); } a.poly(pts, IT, a.mat('starY', '#ffd23a')); }, (d) => { d.px(7, 8, '#7a5a12'); d.px(9, 8, '#7a5a12'); d.px(8, 10, '#a8781a'); }),
    // yard / balcony palm tree with growth stages (0..4)
    tree: (stg = 4) => SP(100, 186, (a) => {
      const bark = a.mat('bark', '#8f6c44', 2), lf = a.mat('palm', '#4fa043'), lf2 = a.mat('palm2', '#69bb4d');
      const heights = [148, 126, 104, 82, 62];
      const s = Math.min(4, Math.max(0, stg | 0));
      const topY = heights[s];
      const midY1 = 186 - (186 - topY) * 0.35, midY2 = 186 - (186 - topY) * 0.7;
      a.tube([[40, 186, 7.4], [37, midY1, 6.6], [33, midY2, 5.6], [33, topY, 5]], IT, bark);
      const leaf = (pts, m) => a.tube(ART.curve(pts, 18, (t) => 0.9 + 7.4 * Math.sin(Math.PI * Math.pow(t, 0.8))), ITC, m);
      const cy = topY - 4;
      if (s === 0) {
        leaf([[33, cy], [14, cy - 16], [-2, cy + 2]], lf);
        leaf([[33, cy], [52, cy - 16], [68, cy + 2]], lf);
        leaf([[33, cy], [33, cy - 24], [35, cy - 32]], lf2);
      } else if (s === 1) {
        leaf([[33, cy], [10, cy - 16], [-6, cy + 4]], lf);
        leaf([[33, cy], [56, cy - 16], [74, cy + 4]], lf);
        leaf([[33, cy], [20, cy - 26], [10, cy - 34]], lf2);
        leaf([[33, cy], [48, cy - 26], [58, cy - 34]], lf2);
      } else if (s === 2) {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lf);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 32], [4, cy - 36]], lf2);
        leaf([[33, cy], [52, cy - 32], [68, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 30], [36, cy - 48]], lf);
      } else if (s === 3) {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lf);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 36], [2, cy - 38]], lf2);
        leaf([[33, cy], [54, cy - 36], [72, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 30], [36, cy - 52]], lf);
        leaf([[33, cy], [12, cy + 10], [4, cy + 30]], lf2);
      } else {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lf);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 38], [2, cy - 40]], lf2);
        leaf([[33, cy], [54, cy - 38], [72, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 32], [36, cy - 54]], lf);
        leaf([[33, cy], [10, cy + 8], [2, cy + 34]], lf2);
        leaf([[33, cy], [58, cy + 10], [66, cy + 36]], lf2);
      }
    }, (d) => { for (let y = 70; y < 186; y += 7) for (let x = 26; x < 48; x++) if (d.on(x, y)) d.shade(x, y, -1); }),
    hammock: () => SP(130, 60, (a) => { const wd = a.mat('woodD', '#6b4426', 2); a.box(120, 0, 126, 60, IT, wd); const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([4 + t * 118, 10 + Math.sin(Math.PI * t) * 26, 2.6 + Math.sin(Math.PI * t) * 1.6]); } a.tube(pts, IT, a.mat('hamm', '#e8504a', 3)); }, (d) => { for (let x = 8; x < 120; x += 5) { const t = (x - 4) / 118; const y = Math.round(10 + Math.sin(Math.PI * t) * 26); d.pxk(x, y, '#ffd23a', 1 << IT); d.pxk(x, y + 1, '#ffd23a', 1 << IT); } }),
    gnome: () => SP(20, 30, (a) => { a.ellU([[10, 22, 7, 7], [10, 28, 8, 2]], IT, a.mat('gnB', '#4f78c8')); a.ell(10, 16, 6.6, 5, ITC, a.mat('beard', '#f4f4f0')); a.ell(10, 11, 4.4, 3.6, IT, a.mat('skin', '#f0c0a0')); a.poly([[4, 10], [16, 10], [12, 0], [9, 1]], ITC, a.mat('gnH', '#e8403a')); }, (d) => { d.px(8, 11, '#2a1a10'); d.px(12, 11, '#2a1a10'); d.px(10, 13, '#f29086'); d.px(7, 12, '#f4a8a0'); d.px(13, 12, '#f4a8a0'); d.px(9, 4, '#ff7a6e'); d.px(10, 3, '#ff988a'); d.hline(5, 14, 23, '#2c2228'); d.px(9, 23, '#ffd23a'); d.px(10, 23, '#ffd23a'); for (const x of [7, 10, 13]) d.px(x, 18, '#dcd6cc'); }),
    flamingo: () => SP(22, 50, (a) => {
      const pk = a.mat('flam', '#f47aa8'), pkL = a.mat('flamL', '#ffa6c4'), leg = a.mat('leg', '#df5a84');
      a.tube([[11, 34, 0.55], [11, 50, 0.55]], IT, leg); a.tube([[13, 34, 0.55], [14, 43, 0.55], [11.5, 44, 0.55]], IT, leg);
      a.ell(12.5, 30, 8, 5.2, IT, pk); a.ell(13.5, 29.5, 5.4, 3, ITC, pkL);
      a.tube(ART.curve([[6, 28], [2.5, 14], [10, 8], [7, 2.5]], 12, () => 1.45), IT, pk);
      a.ell(7.2, 3.2, 2.7, 2.4, IT, pk); a.tube([[5, 3.2, 1.1], [2.5, 6.2, 0.6]], IT, a.mat('beakF', '#2a2228'));
    }, (d) => {
      d.px(8, 2, '#1a1014'); d.px(7, 2, '#ffffff');
      d.px(4, 3, '#ffd8e4'); d.px(5, 4, '#ffd8e4'); // white beak base
      d.hline(10, 16, 27, '#ffd0e0'); d.hline(12, 17, 29, '#f0689a'); d.hline(11, 16, 31, '#c83e72'); // feathered wing layers
      d.px(11, 41, '#ff98b6'); // knee joint highlight
    }),
    banana1: () => SP(10, 12, (a) => { a.tube(ART.curve([[2, 1], [0.5, 8], [8, 10.5]], 8, (t) => 0.8 + 1.2 * Math.sin(Math.PI * t)), IT, a.mat('banana', '#f4cc3a')); a.tube([[2, 1.4, 0.7], [2.6, -0.5, 0.6]], IT, a.mat('bstem', '#86622e')); }, null),
  };
  const fur = (key, fn) => get('F_' + key, fn);

  // ---------- window light: soft shaft + floor patch with the window cross (daytime only) ----------
  // convex polygon as integer scanline spans: no anti-aliased halo pixels (skill pixel-art: AA halos)
  function glassShine(P, x, y, w, h) { P.ctx.globalAlpha = 0.22; for (let k = 0; k < Math.min(w, h) * 0.5; k++) { P.p(x + 6 + k, y + h * 0.55 - k, '#ffffff'); P.p(x + 7 + k, y + h * 0.55 - k, '#ffffff'); P.p(x + 16 + k, y + h * 0.75 - k, '#ffffff'); } P.ctx.globalAlpha = 1; }
  function polyFill(P, pts, c) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.ceil(y0); y < y1; y++) { const yc = y + 0.5; let xa = Infinity, xb = -Infinity;
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) { const x = ax + (yc - ay) / (by - ay) * (bx - ax); xa = Math.min(xa, x); xb = Math.max(xb, x); } }
      if (xb > xa) P.r(Math.round(xa), y, Math.round(xb) - Math.round(xa), 1, c); }
  }
  const WIN = {}; // window glass x, y, w, h per room (rooms register their own)
  const BEAM = { morning: ['#ffd8b8', 0.3], day: ['#fff4d2', 0.12], evening: ['#ffb46e', -0.36] };   // colour, slant (sun moves east -> west)
  function beamGeo(room, ph) {
    const w = WIN[room], b = BEAM[ph]; if (!w || !b) return null; const [x, y, ww, wh] = w, dir = Math.sign(b[1]);
    const fy = FLOOR + 24, fh = 13, dx = (fy - y - wh) * b[1];
    return { x, y, ww, wh, dir, fy, fh, dx, col: b[0] };
  }
  function sunbeam(ctx, P, room, ph) {
    const g = beamGeo(room, ph); if (!g) return; const { x, y, ww, wh, dir, fy, fh, dx, col } = g;
    const A = [[x, y], [x + ww, y], [x + ww, y + wh], [x, y + wh]], B = [[x + dx, fy], [x + ww + dx, fy], [x + ww + dx + dir * 4, fy + fh], [x + dx + dir * 4, fy + fh]];
    const hull = dir < 0 ? [A[0], A[1], A[2], B[2], B[3], B[0]] : [A[0], A[1], B[1], B[2], B[3], A[3]];
    ctx.globalAlpha = 0.07; polyFill(P, hull, col);
    // floor patch: the four panes, sheared like the beam
    const pw = (ww - 11) / 2, ph2 = (fh - 3) / 2;
    ctx.globalAlpha = 0.2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const y0 = fy + 1 + j * (ph2 + 1), y1 = y0 + ph2, sh = (yy) => dx + dir * 4 * (yy - fy) / fh, x0 = x + 4 + i * (pw + 3);
      polyFill(P, [[x0 + sh(y0), y0], [x0 + pw + sh(y0), y0], [x0 + pw + sh(y1), y1], [x0 + sh(y1), y1]], col);
    }
    ctx.globalAlpha = 1;
  }
  // dust motes drifting in the beam (animated, cheap: 8 pixels)
  function motes(ctx, P, room, t, ph) {
    const g = beamGeo(room, ph); if (!g) return; const { x, y, ww, wh, fy, dx, col } = g;
    for (let k = 0; k < 8; k++) {
      const u = (hash(k, 1, 77) + t * (0.012 + hash(k, 2, 77) * 0.01)) % 1, v = hash(k, 3, 77) + Math.sin(t * 0.7 + k * 2.1) * 0.06;
      const py = y + wh * 0.5 + (fy - y - wh * 0.5) * u, px = x + ww * Math.max(0.05, Math.min(0.95, v)) + dx * u;
      ctx.globalAlpha = (0.35 + 0.35 * Math.sin(t * 1.7 + k * 1.3)) * Math.sin(u * Math.PI); P.p(px, py, k % 3 ? '#fffaf0' : col);
    }
    ctx.globalAlpha = 1;
  }

  function build(room, H, curH) {
    const H_total = curH || (typeof cv !== 'undefined' && cv && cv.height) || RH;
    const ph = phase();
    const key = room + '|' + JSON.stringify(H.items) + '|' + ph + '|' + calSeason() + (EXT[room].key ? '|' + EXT[room].key(H) : '') + '|' + H_total;
    if (cache.bgKey && cache.bgKey[room] === key) return cache.bg[room];
    cache.bgKey = cache.bgKey || {}; cache.bg = cache.bg || {};
    const c = PX.canvas(RW, H_total), ctx = c.getContext('2d'), P = Painter(ctx);
    EXT[room].bg(ctx, P, H, ph, H_total);
    cache.bgKey[room] = key; cache.bg[room] = c; return c;
  }

  // ---------- animated overlays (behind the monkey) ----------
  const TV_COLS = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff'];
  function dyn(ctx, room, H, t, S) {
    const P = Painter(ctx), it = H.items;
    if (room !== 'zal' || S.light !== false) motes(ctx, P, room, t, phase());
    if (EXT[room] && EXT[room].dyn) EXT[room].dyn(ctx, P, H, t, S);
  }
  // blanket pulled up to the chest when the monkey sleeps in bed (drawn over the monkey)
  function bedFront(ctx, H, cx) { if (EXT.zal && EXT.zal.bedFront) EXT.zal.bedFront(ctx, H, cx); }
  function front(ctx, room, H, t, st) {
    const it = H.items, P = Painter(ctx); if (EXT[room] && EXT[room].front) EXT[room].front(ctx, P, H, t, st || {});
  }
  function tvScreen(ctx, P, [x, y, w, h], t, on) {
    if (!on) { P.r(x, y, w, h, '#2a2e36'); P.r(x + 2, y + 2, 4, 1, '#4a5060'); return; }
    const ch = Math.floor(t / 6) % 3;
    if (ch === 0) {
      vgradCached(ctx, x, y, w, h);
      // cozy animated pixel-art jungle/sky channel: clouds, distant hills, lush grass, bouncing golden banana + sparkles
      const clx = x + ((Math.floor(t * 4)) % (w + 10)) - 6;
      P.r(Math.max(x, clx), y + 3, Math.min(8, x + w - Math.max(x, clx)), 2, '#ffffff');
      P.r(Math.max(x, clx + 2), y + 2, Math.min(4, x + w - Math.max(x, clx + 2)), 1, '#ffffff');
      for (let ix = 0; ix < w; ix++) { const hh = 3 + Math.round(Math.sin((ix + t * 5) * 0.22) * 2.2); P.r(x + ix, y + h - 5 - hh, 1, hh, '#7ac46a'); }
      P.r(x, y + h - 5, w, 5, '#46963a'); P.r(x, y + h - 5, w, 1, '#8ce068');
      const bx = x + w / 2 + Math.sin(t * 2.8) * (w * 0.24), by = y + h * 0.58 + Math.abs(Math.sin(t * 5.6)) * -5;
      P.ell(bx, by, 4, 2.4, '#f4cc3a'); P.r(Math.round(bx - 2), Math.round(by - 1), 3, 1, '#fff4a8'); P.p(bx - 3, by - 1, '#7a5218');
      if (Math.floor(t * 6) % 2) P.p(bx + 4, by - 3, '#ffffff');
    }
    else if (ch === 1) { for (let i = 0; i < 5; i++) P.r(x + Math.floor(i * w / 5), y, Math.ceil(w / 5), h - 6, TV_COLS[i]); P.r(x, y + h - 6, w, 6, '#2a2e36'); P.r(x + 4, y + h - 4, w - 8, 2, '#ffffff'); }
    else { for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const v = hash(i, j, Math.floor(t * 20)); P.r(x + i, y + j, 2, 2, v > 0.5 ? '#c8d0dc' : '#5a606c'); } }
    ctx.globalAlpha = 0.18; for (let j = 0; j < h; j += 2) P.r(x, y + j, w, 1, '#000000'); ctx.globalAlpha = 0.25; P.r(x + 1, y + 1, Math.floor(w * 0.4), 1, '#ffffff'); P.r(x + 1, y + 1, 1, Math.floor(h * 0.4), '#ffffff'); ctx.globalAlpha = 1;
  }
  function vgradCached(ctx, x, y, w, h) { const g = get('tvsky' + w + 'x' + h, () => { const c = PX.canvas(w, h); vgrad(Painter(c.getContext('2d')), 0, 0, w, h, ['#69b9ee', '#bfe6f8']); return c; }); ctx.drawImage(g, x, y); }
  // the garland; Round 5 D: tap → modes 0 twinkle · 1 chase (a bright group runs along) · 2 all flash together · 3 off
  function garland(ctx, P, t, y0, mode = 0) {
    for (let x = 0; x < RW; x++) { const y = y0 + 4 + Math.abs(Math.sin(x / 30 * Math.PI)) * 6; P.p(x, Math.round(y), '#3a5a3a'); }
    const head = Math.floor(t * 10) % 18, all = Math.floor(t * 2.5) % 2 === 0;
    for (let k = 0; k < 18; k++) { const x = 5 + k * 10, y = y0 + 6 + Math.abs(Math.sin(x / 30 * Math.PI)) * 6, c = TV_COLS[k % 5];
      const on = mode === 0 ? (Math.floor(t * 3) + k) % 3 !== 0 : mode === 1 ? (k - head + 18) % 18 < 5 : mode === 2 ? all : false, big = on && mode !== 0;
      if (on) { ctx.globalAlpha = big ? 0.4 : 0.3; P.circ(x, y + 1, big ? 5 : 3.5, c); ctx.globalAlpha = 1; }
      P.r(x - 1, y, 3, 3, on ? c : PX.shade(c, mode === 3 ? 0.4 : 0.55)); if (on) P.p(x - 1, y, '#ffffff'); }
  }
  function steam(ctx, P, x, y, t, col = '#ffffff') { for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1; ctx.globalAlpha = 0.55 * (1 - ph); P.circ(x + Math.sin(ph * 6 + k) * 3, y - ph * 22, 1.5 + ph * 2.5, col); } ctx.globalAlpha = 1; }
  // time-of-day ambience over the whole scene (room + monkey): warm evening, dimmer lamp-lit night
  const AMB = { evening: '#fff0dc', night: '#dcd8ee' };
  function ambient(ctx, room, lightOn, H = RH, y0 = 0) {
    if (!lightOn) return; const c = AMB[phase()]; if (!c) return;
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = c; ctx.fillRect(0, y0, RW, H - y0); ctx.restore();
  }
  function nightDetails(ctx, H_state, t, H = RH, y0 = 0, room = 'zal', st = {}) {
    const ext = EXT[room];
    if (ext && ext.night) ext.night(ctx, Painter(ctx), H_state, t, st, H);
  }
  function night(ctx, H_state, t, H = RH, y0 = 0, room = 'zal', st = {}) { // room light off or dim
    const P = Painter(ctx); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = st && st.dim ? '#8488ad' : '#3b4078'; ctx.fillRect(0, y0, RW, H - y0); ctx.restore();
    const ext = EXT[room];
    if (ext && ext.night) ext.night(ctx, P, H_state, t, st, H);
  }
  // named hotspot rects of a hand-drawn room (one place for the layout: art, taps and tests read the same numbers)
  const spots = (room, items) => (EXT[room] && EXT[room].spots ? EXT[room].spots(items || {}) : null);
  // shared bits of the flat: white ceiling cornice, speckled plaster, shop thumbnails of room things (upgrades, new items)
  function cornice(P, y) { const M = [['#f2ede6', 1], ['#ffffff', 2], ['#ddd4c8', 1], ['#f8f4ee', 2], ['#cfc4b6', 1], ['#efe8de', 2], ['#c5b29a', 1]]; for (const [c, h] of M) { P.r(0, y, RW, h, c); y += h; } P.ctx.globalAlpha = 0.12; P.r(0, y, RW, 6, '#3a2030'); P.ctx.globalAlpha = 1; return y; }
  function plaster(P, x, y, w, h, base, cA, cB, seed) { P.r(x, y, w, h, base); const n = Math.round(w * h / 45); for (let k = 0; k < n; k++) P.p(x + Math.floor(hash(k, 1, seed) * w), y + Math.floor(hash(k, 2, seed) * h), k % 3 ? cA : cB); }
  const upThumb = (k, v) => { for (const r in EXT) { const th = EXT[r].thumbs; if (th && th[k]) return th[k](v); } return null; };
  // Round 25: the floor below the picture (FILL — the home-screen app fills the whole phone): the room's own floor drawn n rows
  // further; rows = the picture's last 8 rows of the bare floor (FILL measures the room's light by them), mean = the colour below
  function floorExt(room, n) {
    const e = EXT[room]; if (!e || !e.floor) return null;
    const k = room + '|' + n; cache.fx = cache.fx || {}; if (cache.fx[k]) return cache.fx[k];
    const cv = PX.canvas(RW, RH + n), ctx = cv.getContext('2d'), P = Painter(ctx); e.floor(ctx, P, RH + n);
    const rows = ctx.getImageData(0, RH - 8, RW, 8).data; let mean = [0, 0, 0];
    if (n > 0) { const d = ctx.getImageData(0, RH, RW, n).data; for (let i = 0; i < d.length; i += 4) { mean[0] += d[i]; mean[1] += d[i + 1]; mean[2] += d[i + 2]; } mean = mean.map((v) => v / (d.length / 4)); }
    return (cache.fx[k] = { cv, rows, mean });
  }
  // ========== v94 3x HI-DPI ROOM ATMOSPHERE, SURFACE DEPTH, CONTACT SHADOWS & OLED NIGHT LIGHTING ==========
  function glow(c, x, y, r, col0, col1, col2) {
    const g = c.createRadialGradient(x, y, Math.max(1, r * 0.05), x, y, Math.max(2, r));
    g.addColorStop(0, col0);
    if (col1) g.addColorStop(0.45, col1);
    g.addColorStop(1, col2 || 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  function softShadow(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / Math.max(1, rx));
    glow(c, 0, 0, rx, 'rgba(24,12,6,' + a.toFixed(2) + ')', 'rgba(24,12,6,' + (a * 0.45).toFixed(2) + ')', 'rgba(24,12,6,0)');
    c.restore();
  }
  function renderHDBack(c, room, H_state, t, S, curH, st) {
    const ph = phase(), it = (H_state && H_state.items) || {}, flY = FLOOR * S, w = RW * S, h = (curH || RH) * S;
    c.save();
    // 1. Subtle architectural depth vignette & wall/floor contact AO (eliminates flat washed-out look!)
    const wallAO = c.createLinearGradient(0, flY - 10 * S, 0, flY + 14 * S);
    wallAO.addColorStop(0, 'rgba(32,16,8,0)');
    wallAO.addColorStop(0.42, 'rgba(28,14,6,0.18)');
    wallAO.addColorStop(0.45, 'rgba(28,14,6,0.22)');
    wallAO.addColorStop(1, 'rgba(28,14,6,0)');
    c.fillStyle = wallAO; c.fillRect(0, flY - 10 * S, w, 24 * S);
    // Gentle side framing vignette for cozy OLED depth
    const sideV = c.createLinearGradient(0, 0, w, 0);
    sideV.addColorStop(0, 'rgba(24,12,6,0.14)'); sideV.addColorStop(0.14, 'rgba(24,12,6,0)');
    sideV.addColorStop(0.86, 'rgba(24,12,6,0)'); sideV.addColorStop(1, 'rgba(24,12,6,0.14)');
    c.fillStyle = sideV; c.fillRect(0, 0, w, h);

    // 2. Room-specific surface richness, grounded furniture shadows & warm lighting strictly bound to real room switches!
    if (room === 'bath') {
      const topOn = !st || st.bathLight !== false;
      const mirOn = !st || st.bsc !== false;
      if (topOn || mirOn) {
        const reflK = (topOn && mirOn) ? 1 : 0.45;
        // Crisp diagonal glass reflection streaks on shower enclosure & mirror
        c.save();
        c.globalAlpha = reflK;
        c.beginPath(); c.rect(48 * S, 44 * S, 82 * S, 152 * S); c.clip();
        const shG = c.createLinearGradient(48 * S, 44 * S, 130 * S, 196 * S);
        shG.addColorStop(0, 'rgba(255,255,255,0.14)'); shG.addColorStop(0.28, 'rgba(255,255,255,0.02)');
        shG.addColorStop(0.46, 'rgba(220,244,255,0.12)'); shG.addColorStop(0.56, 'rgba(255,255,255,0)');
        shG.addColorStop(1, 'rgba(180,220,248,0.06)');
        c.fillStyle = shG; c.fillRect(48 * S, 44 * S, 82 * S, 152 * S);
        c.fillStyle = 'rgba(255,255,255,0.20)'; c.fillRect(88 * S, 52 * S, 2 * S, 108 * S);
        c.restore();
        c.save();
        c.globalAlpha = reflK;
        c.beginPath(); c.rect(139 * S, 84 * S, 30 * S, 50 * S); c.clip();
        const mg = c.createLinearGradient(137 * S, 84 * S, 170 * S, 134 * S);
        mg.addColorStop(0, 'rgba(255,255,255,0.24)'); mg.addColorStop(0.35, 'rgba(255,255,255,0.04)');
        mg.addColorStop(0.55, 'rgba(235,248,255,0.18)'); mg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = mg; c.fillRect(139 * S, 84 * S, 30 * S, 50 * S);
        c.restore();
      }
      // Grounded porcelain contact shadows under tub, toilet & sink
      softShadow(c, 89 * S, 232 * S, 46 * S, 5 * S, 0.28);
      softShadow(c, 18 * S, 224 * S, 20 * S, 5 * S, 0.25);
      softShadow(c, 154 * S, 176 * S, 22 * S, 4 * S, 0.16);
      // Warm golden wall-sconce light halos — strictly per-group switch!
      if (topOn || mirOn) {
        c.save(); c.globalCompositeOperation = 'lighter';
        if (topOn) {
          for (const [lx, ly] of [[38, 52], [158, 52]]) {
            glow(c, lx * S, ly * S, 26 * S, 'rgba(255,216,138,0.24)', 'rgba(255,192,102,0.10)', 'rgba(255,180,80,0)');
          }
        }
        if (mirOn) {
          for (const [lx, ly] of [[134, 98], [175, 98]]) {
            glow(c, lx * S, ly * S, 24 * S, 'rgba(255,216,138,0.24)', 'rgba(255,192,102,0.10)', 'rgba(255,180,80,0)');
          }
        }
        c.restore();
      }
    } else if (room === 'zal') {
      const lightOn = !st || st.light !== false;
      const curtShut = !!(st && st.curtainClosed);
      const tvLit = !!(st && st.tvOn && it.tv && it.tv !== 'none');
      // Grounded furniture shadows (bed, fireplace/commode)
      softShadow(c, 42 * S, 234 * S, 46 * S, 6 * S, 0.30);
      softShadow(c, 152 * S, 234 * S, 32 * S, 5 * S, 0.28);
      // Warm diagonal window sunlight beam + smooth golden dust motes (ONLY when curtains open & room lit & daytime/evening)
      if (ph !== 'night' && !curtShut && lightOn) {
        const isEv = ph === 'evening';
        c.save();
        c.globalCompositeOperation = 'lighter';
        const bm = c.createLinearGradient(84 * S, 64 * S, 118 * S, 256 * S);
        bm.addColorStop(0, isEv ? 'rgba(255,192,110,0.22)' : 'rgba(255,244,200,0.18)');
        bm.addColorStop(0.55, isEv ? 'rgba(255,176,92,0.10)' : 'rgba(255,238,186,0.08)');
        bm.addColorStop(1, 'rgba(255,230,170,0)');
        c.fillStyle = bm;
        c.beginPath();
        c.moveTo(84 * S, 64 * S); c.lineTo(114 * S, 64 * S);
        c.lineTo(138 * S, 254 * S); c.lineTo(56 * S, 254 * S);
        c.closePath(); c.fill();
        for (let k = 0; k < 12; k++) {
          const u = (hash(k, 1, 91) + t * (0.015 + hash(k, 2, 91) * 0.012)) % 1;
          const vx = hash(k, 3, 91) + Math.sin(t * 0.8 + k * 1.9) * 0.06;
          const px = (76 + vx * 40 + u * 18) * S, py = (76 + u * 164) * S;
          const al = (0.3 + 0.45 * Math.sin(t * 2.1 + k)) * Math.sin(u * Math.PI);
          glow(c, px, py, 2.2 * S, 'rgba(255,250,224,' + (al * 0.85).toFixed(2) + ')', null, 'rgba(255,240,180,0)');
        }
        c.restore();
      }
      // Lit-room chandelier bloom, hearth warmth & TV screen glow (dark-room glows are drawn AFTER multiply in renderHDPost!)
      if (lightOn) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const flk = 0.88 + Math.sin(t * 9.5) * 0.08 + Math.cos(t * 15.2) * 0.04;
        glow(c, 154 * S, 209 * S, 52 * S, 'rgba(255,152,58,' + (0.24 * flk).toFixed(2) + ')', 'rgba(255,112,38,' + (0.10 * flk).toFixed(2) + ')', 'rgba(255,90,20,0)');
        if (tvLit) glow(c, 152 * S, 118 * S, 42 * S, 'rgba(116,196,255,0.16)', 'rgba(84,168,255,0.06)', 'rgba(84,168,255,0)');
        glow(c, 100 * S, 44 * S, 58 * S, 'rgba(255,232,168,0.18)', 'rgba(255,214,132,0.07)', 'rgba(255,200,110,0)');
        c.restore();
      }
    } else if (room === 'kitchen') {
      const lampOn = !st || st.lamp !== false;
      const candOn = !!(it.candles && st && st.g && st.g.candles);
      softShadow(c, 32 * S, 236 * S, 38 * S, 5 * S, 0.28);
      softShadow(c, 140 * S, 258 * S, 34 * S, 5 * S, 0.26);
      c.save(); c.globalCompositeOperation = 'lighter';
      if (lampOn) {
        glow(c, 90 * S, 36 * S, 76 * S, 'rgba(255,236,184,0.16)', 'rgba(255,216,144,0.06)', 'rgba(255,200,120,0)');
        if (it.lamp) glow(c, 62 * S, 162 * S, 46 * S, 'rgba(255,222,146,0.18)', 'rgba(255,196,112,0.07)', 'rgba(255,180,90,0)');
      }
      if ((st && st.ovenAnim) || (typeof GAME !== 'undefined' && GAME.ovenInfo && GAME.ovenInfo())) {
        const pulse = 0.9 + Math.sin(t * 5) * 0.1;
        glow(c, 102 * S, 190 * S, 32 * S, 'rgba(255,164,64,' + (0.28 * pulse).toFixed(2) + ')', 'rgba(255,120,40,0.10)', 'rgba(255,100,20,0)');
      }
      if (candOn) glow(c, 126 * S, 202 * S, 24 * S, 'rgba(255,204,96,0.24)', 'rgba(255,160,60,0.08)', 'rgba(255,140,40,0)');
      c.restore();
    } else if (room === 'hall') {
      const plOn = !st || st.plafond !== false;
      const scOn = !st || st.sconces !== false;
      softShadow(c, 152 * S, 236 * S, 24 * S, 4 * S, 0.24);
      softShadow(c, 22 * S, 236 * S, 18 * S, 4 * S, 0.22);
      if (plOn || scOn) {
        // Mirror diagonal reflection streak
        c.save(); c.globalAlpha = (plOn && scOn) ? 1 : 0.45;
        c.beginPath(); c.rect(40 * S, 122 * S, 24 * S, 104 * S); c.clip();
        const mgh = c.createLinearGradient(38 * S, 122 * S, 68 * S, 226 * S);
        mgh.addColorStop(0, 'rgba(255,255,255,0.20)'); mgh.addColorStop(0.4, 'rgba(255,255,255,0.04)');
        mgh.addColorStop(0.62, 'rgba(230,244,255,0.18)'); mgh.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = mgh; c.fillRect(40 * S, 122 * S, 24 * S, 104 * S);
        c.restore();
        c.save(); c.globalCompositeOperation = 'lighter';
        if (plOn) glow(c, 90 * S, 38 * S, 46 * S, 'rgba(255,232,168,0.20)', 'rgba(255,210,126,0.08)', 'rgba(255,190,100,0)');
        // Authentic two differently-colored hall wall lamps (left warm amber, right soft white/cool) — strictly bound to st.sconces!
        if (scOn) {
          glow(c, 64 * S, 74 * S, 36 * S, 'rgba(255,214,132,0.24)', 'rgba(255,190,104,0.09)', 'rgba(255,180,90,0)');
          glow(c, 116 * S, 74 * S, 36 * S, 'rgba(240,224,255,0.20)', 'rgba(210,196,255,0.08)', 'rgba(180,170,255,0)');
        }
        c.restore();
      }
    } else if (room === 'balcony') {
      softShadow(c, 42 * S, 274 * S, 42 * S, 5 * S, 0.28);
      softShadow(c, 148 * S, 266 * S, 28 * S, 5 * S, 0.24);
      if (ph !== 'night') {
        c.save(); c.globalCompositeOperation = 'lighter';
        const bg = c.createLinearGradient(0, 32 * S, 0, 220 * S);
        bg.addColorStop(0, ph === 'evening' ? 'rgba(255,186,104,0.22)' : 'rgba(255,246,214,0.16)');
        bg.addColorStop(1, 'rgba(255,230,180,0)');
        c.fillStyle = bg; c.fillRect(0, 32 * S, w, 190 * S);
        for (let k = 0; k < 10; k++) {
          const u = (hash(k, 4, 83) + t * 0.014) % 1;
          const px = (18 + hash(k, 5, 83) * 144 + Math.sin(t * 0.9 + k) * 6) * S;
          const py = (48 + u * 160) * S;
          const al = 0.45 * Math.sin(u * Math.PI);
          glow(c, px, py, 2 * S, 'rgba(255,252,228,' + al.toFixed(2) + ')', null, 'rgba(255,240,180,0)');
        }
        c.restore();
      }
      c.save(); c.globalCompositeOperation = 'lighter';
      if (it.pc && it.pc !== 'none') glow(c, 150 * S, 146 * S, 34 * S, 'rgba(120,204,255,0.18)', 'rgba(90,170,255,0.06)', 'rgba(90,170,255,0)');
      if (st && st.balLamp) glow(c, 165 * S, 114 * S, 28 * S, 'rgba(255,108,214,0.28)', 'rgba(214,82,255,0.10)', 'rgba(180,60,255,0)');
      c.restore();
    }
    c.restore();
  }

  function renderHDPost(c, room, H_state, t, S, curH, pad, lMode, st) {
    const ph = phase(), it = (H_state && H_state.items) || {}, w = RW * S, h = (curH || RH) * S, y0 = -(pad || 0) * S;
    c.save();
    if (lMode === 'lit') {
      // Rich Golden-Hour Sunset & Cozy Lamplit Night grades
      if (ph === 'evening') {
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = '#ffdfb8'; c.fillRect(0, y0, w, h - y0);
        c.globalCompositeOperation = 'lighter';
        glow(c, w * 0.55, 84 * S, 130 * S, 'rgba(255,176,88,0.16)', 'rgba(255,144,64,0.06)', 'rgba(255,120,40,0)');
        c.globalCompositeOperation = 'source-over';
        const evg = c.createRadialGradient(w * 0.5, h * 0.45, w * 0.3, w * 0.5, h * 0.5, h * 0.65);
        evg.addColorStop(0, 'rgba(40,16,8,0)'); evg.addColorStop(1, 'rgba(42,18,12,0.16)');
        c.fillStyle = evg; c.fillRect(0, y0, w, h - y0);
      } else if (ph === 'night') {
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = '#c4c6e6'; c.fillRect(0, y0, w, h - y0);
        c.globalCompositeOperation = 'source-over';
        const nvg = c.createRadialGradient(w * 0.5, h * 0.46, w * 0.25, w * 0.5, h * 0.48, h * 0.64);
        nvg.addColorStop(0, 'rgba(10,12,28,0)'); nvg.addColorStop(1, 'rgba(10,12,28,0.24)');
        c.fillStyle = nvg; c.fillRect(0, y0, w, h - y0);
        c.globalCompositeOperation = 'lighter';
        if (room === 'zal') {
          const flk = 0.88 + Math.sin(t * 9.5) * 0.08;
          glow(c, 154 * S, 209 * S, 58 * S, 'rgba(255,154,58,' + (0.28 * flk).toFixed(2) + ')', 'rgba(255,108,34,' + (0.12 * flk).toFixed(2) + ')', 'rgba(255,80,10,0)');
          if (!st || st.light !== false) glow(c, 100 * S, 48 * S, 76 * S, 'rgba(255,226,154,0.22)', 'rgba(255,204,116,0.08)', 'rgba(255,180,90,0)');
        } else if (room === 'kitchen') {
          if (!st || st.lamp !== false) {
            glow(c, 90 * S, 44 * S, 78 * S, 'rgba(255,228,162,0.22)', 'rgba(255,202,120,0.08)', 'rgba(255,180,90,0)');
            if (it.lamp) glow(c, 62 * S, 162 * S, 52 * S, 'rgba(255,214,132,0.24)', 'rgba(255,184,96,0.09)', 'rgba(255,160,60,0)');
          }
        } else if (room === 'bath') {
          if (!st || st.bathLight !== false) for (const [lx, ly] of [[38, 52], [158, 52]]) glow(c, lx * S, ly * S, 34 * S, 'rgba(255,212,130,0.24)', 'rgba(255,182,92,0.08)', 'rgba(255,160,60,0)');
          if (!st || st.bsc !== false) for (const [lx, ly] of [[134, 98], [175, 98]]) glow(c, lx * S, ly * S, 32 * S, 'rgba(255,212,130,0.24)', 'rgba(255,182,92,0.08)', 'rgba(255,160,60,0)');
        } else if (room === 'hall') {
          if (!st || st.plafond !== false) glow(c, 90 * S, 38 * S, 56 * S, 'rgba(255,226,154,0.22)', 'rgba(255,198,112,0.08)', 'rgba(255,180,80,0)');
          if (!st || st.sconces !== false) {
            glow(c, 64 * S, 74 * S, 42 * S, 'rgba(255,206,120,0.26)', 'rgba(255,176,88,0.09)', 'rgba(255,150,60,0)');
            glow(c, 116 * S, 74 * S, 42 * S, 'rgba(232,212,255,0.22)', 'rgba(192,176,255,0.08)', 'rgba(160,150,255,0)');
          }
        } else if (room === 'balcony' && st && st.balLamp) {
          glow(c, 165 * S, 114 * S, 44 * S, 'rgba(255,104,218,0.34)', 'rgba(196,74,255,0.12)', 'rgba(160,40,255,0)');
        }
      }
      c.restore();
      return;
    }
    // Deep OLED Night / Dim grade — ONLY actually-ON fixtures may emit glow pools!
    const isDim = lMode === 'dim';
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = isDim ? '#686e9a' : '#242952';
    c.fillRect(0, y0, w, h - y0);
    // Deep edge OLED vignette
    c.globalCompositeOperation = 'source-over';
    const vg = c.createRadialGradient(w * 0.5, h * 0.48, w * 0.22, w * 0.5, h * 0.48, h * 0.65);
    vg.addColorStop(0, 'rgba(8,10,24,0)');
    vg.addColorStop(1, isDim ? 'rgba(8,10,24,0.22)' : 'rgba(6,8,20,0.46)');
    c.fillStyle = vg; c.fillRect(0, y0, w, h - y0);
    // Additive luminous pools ONLY for active light sources!
    c.globalCompositeOperation = 'lighter';
    if (room === 'zal') {
      const flk = 0.88 + Math.sin(t * 9.5) * 0.08;
      glow(c, 154 * S, 209 * S, 62 * S, 'rgba(255,148,54,' + (0.40 * flk).toFixed(2) + ')', 'rgba(255,100,32,' + (0.16 * flk).toFixed(2) + ')', 'rgba(255,80,10,0)');
      if (st && st.tvOn && it.tv && it.tv !== 'none') glow(c, 152 * S, 118 * S, 52 * S, 'rgba(110,196,255,0.28)', 'rgba(72,152,255,0.10)', 'rgba(60,120,255,0)');
      if (it.commode_cand && st && st.g && st.g.commodeCand) glow(c, 148 * S, 174 * S, 34 * S, 'rgba(255,204,96,0.38)', 'rgba(255,156,56,0.14)', 'rgba(255,120,24,0)');
      if (it.nightlight && !(st && st.curtainClosed)) glow(c, 96 * S, 120 * S, 36 * S, 'rgba(255,212,126,0.34)', 'rgba(255,180,82,0.12)', 'rgba(255,150,40,0)');
      if (!(st && st.curtainClosed)) glow(c, 100 * S, 96 * S, 50 * S, 'rgba(118,150,235,0.14)', 'rgba(92,126,220,0.05)', 'rgba(80,110,200,0)');
    } else if (room === 'kitchen') {
      if (it.candles && st && st.g && st.g.candles) glow(c, 126 * S, 202 * S, 42 * S, 'rgba(255,194,88,0.42)', 'rgba(255,142,46,0.16)', 'rgba(255,120,24,0)');
      if ((st && st.ovenAnim) || (typeof GAME !== 'undefined' && GAME.ovenInfo && GAME.ovenInfo())) glow(c, 102 * S, 190 * S, 48 * S, 'rgba(255,156,56,0.42)', 'rgba(255,108,30,0.16)', 'rgba(255,80,15,0)');
      if (st && st.fridge > 0) glow(c, 152 * S, 134 * S, 44 * S, 'rgba(204,238,255,0.30)', 'rgba(156,216,255,0.10)', 'rgba(120,180,255,0)');
    } else if (room === 'bath') {
      // STRICT switch binding: when BOTH bathLight=false AND bsc=false -> ZERO glowing sconces!
      if (st && st.bathLight !== false) {
        for (const [lx, ly] of [[38, 52], [158, 52]]) glow(c, lx * S, ly * S, 36 * S, 'rgba(255,208,122,0.34)', 'rgba(255,176,84,0.12)', 'rgba(255,150,60,0)');
      }
      if (st && st.bsc !== false) {
        for (const [lx, ly] of [[134, 98], [175, 98]]) glow(c, lx * S, ly * S, 34 * S, 'rgba(255,208,122,0.34)', 'rgba(255,176,84,0.12)', 'rgba(255,150,60,0)');
      }
    } else if (room === 'hall') {
      // STRICT switch binding: when BOTH plafond=false AND sconces=false -> ZERO glowing lamps!
      if (st && st.plafond !== false) {
        glow(c, 90 * S, 38 * S, 58 * S, 'rgba(255,222,146,0.36)', 'rgba(255,190,100,0.14)', 'rgba(255,160,60,0)');
      }
      if (st && st.sconces !== false) {
        glow(c, 64 * S, 74 * S, 44 * S, 'rgba(255,202,116,0.34)', 'rgba(255,168,84,0.12)', 'rgba(255,150,60,0)');
        glow(c, 116 * S, 74 * S, 44 * S, 'rgba(232,212,255,0.28)', 'rgba(190,174,255,0.10)', 'rgba(150,140,255,0)');
      }
    } else if (room === 'balcony') {
      if (st && st.balLamp) glow(c, 165 * S, 114 * S, 48 * S, 'rgba(255,102,216,0.46)', 'rgba(196,70,255,0.18)', 'rgba(160,40,255,0)');
      if (it.pc && it.pc !== 'none') glow(c, 150 * S, 146 * S, 46 * S, 'rgba(116,204,255,0.28)', 'rgba(72,152,255,0.10)', 'rgba(60,120,255,0)');
      glow(c, 90 * S, 86 * S, 68 * S, 'rgba(128,162,240,0.16)', 'rgba(96,132,224,0.06)', 'rgba(80,110,200,0)');
    }
    c.restore();
  }

  const register = (room, m) => { EXT[room] = m; for (const k in cache) if (k === 'bgKey') delete cache[k]; };
  return { cornice, plaster, upThumb, register, floorExt, spots, glassShine, sunbeam, tvScreen, drawFloor, polyFill, WIN, build, dyn, front, bedFront, night, nightDetails, ambient, renderHDBack, renderHDPost, phase, calSeason, RW, RH, FLOOR, GROUND, FUR, fur, wallAt, drawSky, cloud, vgrad, dither, tile, fillPattern, floorTile, sprAt, steam, garland };
})();
