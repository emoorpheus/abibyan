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
  function vgradOff(P, w, h, cols, ox, oy) {
    const n = cols.length - 1; for (let j = 0; j < h; j++) { const tt = j / Math.max(1, h - 1) * n; const k = Math.min(n - 1, Math.floor(tt)), fr = tt - k;
      for (let i = 0; i < w; i++) { P.ctx.fillStyle = (fr > bay(ox + i, oy + j) + 0.5) ? cols[k + 1] : cols[k]; P.ctx.fillRect(i, j, 1, 1); } }
  }
  function vgrad(P, x, y, w, h, cols) {
    const n = cols.length - 1; for (let j = 0; j < h; j++) { const tt = j / Math.max(1, h - 1) * n; const k = Math.min(n - 1, Math.floor(tt)), fr = tt - k;
      for (let i = 0; i < w; i++) { P.ctx.fillStyle = (fr > bay(x + i, y + j) + 0.5) ? cols[k + 1] : cols[k]; P.ctx.fillRect(x + i, y + j, 1, 1); } }
  }
  const skyCache = new Map(), SKY_MAX = 16; let skyHits = 0, skyMiss = 0;
  function tile(w, h, fn) { const c = PX.canvas(w, h); fn(Painter(c.getContext('2d')), w, h); return c; }
  const patMap = new WeakMap();
  function fillPattern(ctx, tl, x, y, w, h, ox = 0, oy = 0) {
    let m = patMap.get(ctx); if (!m) { m = new WeakMap(); patMap.set(ctx, m); }
    let p = m.get(tl); if (!p) { p = ctx.createPattern(tl, 'repeat'); m.set(tl, p); }
    ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = p; ctx.fillRect(x - ox, y - oy, w, h); ctx.restore();
  }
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
    cork: () => tile(96, 30, (P) => { // big cork tiles (48×15), staggered rows, warm grain clusters, soft beveled seams
      const base = ['#c9a271', '#c39b69', '#cda676', '#c69f6d'], TW = 48, TH = 15;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const x0 = k * TW + r * 24 - 24, c = base[(r * 2 + k) % 4];
        for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const x = x0 + i; if (x < 0 || x >= 96) continue; const y = r * TH + j, n = hash(x >> 2, y >> 1, 21 + r * 3 + k);
          P.p(x, y, n < 0.09 ? '#b98f5e' : n > 0.93 ? '#d8b688' : n > 0.89 && hash(x >> 1, y, 5) > 0.5 ? '#b18859' : c); }
        if (x0 >= 0) { P.r(x0, r * TH, 1, TH, '#b28c5c'); P.r(x0 + 1, r * TH + 1, 1, TH - 1, '#d9b98d'); } }
      P.r(0, 0, 96, 1, '#b48f5c'); P.r(0, TH, 96, 1, '#b48f5c'); P.r(0, 1, 96, 1, '#ddc098'); P.r(0, TH + 1, 96, 1, '#ddc098'); }),
  };
  const floorTile = (id) => get('fl_' + id, FLOORS[id] || FLOORS.cork);
  function drawFloor(ctx, P, floor, y0, H = RH, noVig) { // Round 25: H > RH — the floor goes on below the picture (FILL)
    fillPattern(ctx, floorTile(floor), 0, y0, RW, H - y0, 0, y0);
    // baseboard contact AO + depth shading toward the wall + vignette at the front
    ctx.globalAlpha = 0.30; P.r(0, y0, RW, 1, '#2a1620'); ctx.globalAlpha = 0.20; P.r(0, y0 + 1, RW, 1, '#2a1620');
    for (let j = 2; j < 14; j++) { ctx.globalAlpha = 0.22 * (1 - j / 14); P.r(0, y0 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1;
    if (!noVig) { for (let j = 0; j < 30; j++) { ctx.globalAlpha = 0.12 * (j / 30); P.r(0, H - 30 + j, RW, 1, '#2a1620'); } ctx.globalAlpha = 1; }
  }
  // ---------- sky & continuous 24h day/night cycle (v107 Req #10) ----------
  let clockOverride = null, _clkMs = -1, _clkHr = 12, _clkSeason = 'spring', _skyKey = '', _skyObj = null;
  function syncClock() {
    const now = Date.now();
    if (now - _clkMs >= 1000 || _clkMs < 0) {
      _clkMs = now;
      const d = new Date(now);
      _clkHr = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      const m = d.getMonth();
      _clkSeason = (m === 11 || m <= 1) ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
    }
  }
  function setClock(h) { clockOverride = (h === null || h === undefined || !Number.isFinite(Number(h))) ? null : (((Number(h) % 24) + 24) % 24); _skyKey = ''; _skyObj = null; }
  function dayTime(d) {
    if (clockOverride !== null) return clockOverride;
    if (d) return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    syncClock(); return _clkHr;
  }
  function calSeason(d) {
    if (d) { const m = d.getMonth(); return (m === 11 || m <= 1) ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'; }
    syncClock(); return _clkSeason;
  }
  const DAYLIGHT = { winter: [7.5, 9.5, 15.5, 18.0], spring: [6.0, 8.5, 18.5, 21.0], summer: [4.5, 7.5, 20.5, 22.5], autumn: [6.5, 9.0, 17.0, 19.5] };
  const lerp = (a, b, t) => a + (b - a) * t;
  const parseHex = (h) => { const n = parseInt(String(h || '#ffffff').replace('#', ''), 16); const v = Number.isNaN(n) ? 0xffffff : n; return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lerpHex = (a, b, t) => { const A = parseHex(a), B = parseHex(b); return toHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
  const SKY_KEYS = [
    { h: 0.0, sky: ['#0e1430', '#172250', '#223066', '#33437c'], beamCol: '#8da4f0', beamA: 0.0, patchA: 0.0, slant: -0.22, amb: '#c8cce8', ambA: 0.16, dark: 1.0, starA: 1.0, sunVis: 0, moonVis: 1 },
    { h: 5.0, sky: ['#182048', '#2c3468', '#544a7e', '#88688c'], beamCol: '#a6a4dc', beamA: 0.05, patchA: 0.09, slant: 0.34, amb: '#ddd4ee', ambA: 0.10, dark: 0.78, starA: 0.65, sunVis: 0.05, moonVis: 0.65 },
    { h: 6.5, sky: ['#7d9fdc', '#c3b6dc', '#f4c4c0', '#ffe0b4'], beamCol: '#ffd8b8', beamA: 0.11, patchA: 0.24, slant: 0.32, amb: '#ffe4c4', ambA: 0.14, dark: 0.24, starA: 0.0, sunVis: 0.85, moonVis: 0 },
    { h: 8.5, sky: ['#69b9ee', '#8fcdf3', '#bfe6f8', '#e6f6fb'], beamCol: '#fff0ca', beamA: 0.10, patchA: 0.22, slant: 0.22, amb: '#fff8ec', ambA: 0.03, dark: 0.04, starA: 0.0, sunVis: 1.0, moonVis: 0 },
    { h: 12.5, sky: ['#5eb2eb', '#88caf2', '#bce4f8', '#e8f6fc'], beamCol: '#fff4d2', beamA: 0.08, patchA: 0.20, slant: 0.08, amb: '#ffffff', ambA: 0.0, dark: 0.0, starA: 0.0, sunVis: 1.0, moonVis: 0 },
    { h: 16.0, sky: ['#6cb4e8', '#a0c8ee', '#dcdcf0', '#ffeac6'], beamCol: '#ffdfaa', beamA: 0.10, patchA: 0.23, slant: -0.18, amb: '#ffebd0', ambA: 0.09, dark: 0.06, starA: 0.0, sunVis: 1.0, moonVis: 0 },
    { h: 18.5, sky: ['#4a5296', '#9c6fa6', '#ec8886', '#ffbe7a'], beamCol: '#ff9e52', beamA: 0.16, patchA: 0.32, slant: -0.34, amb: '#ffc886', ambA: 0.28, dark: 0.36, starA: 0.18, sunVis: 0.8, moonVis: 0.1 },
    { h: 19.5, sky: ['#363e7e', '#6e5696', '#ac6c8c', '#c89086'], beamCol: '#cc9ee8', beamA: 0.09, patchA: 0.18, slant: -0.32, amb: '#e6bed4', ambA: 0.23, dark: 0.53, starA: 0.45, sunVis: 0.32, moonVis: 0.42 },
    { h: 20.5, sky: ['#262e66', '#464284', '#6c528e', '#926a8e'], beamCol: '#98a6e8', beamA: 0.06, patchA: 0.10, slant: -0.30, amb: '#d4b8dc', ambA: 0.18, dark: 0.72, starA: 0.72, sunVis: 0.0, moonVis: 0.75 },
    { h: 22.0, sky: ['#0e1430', '#172250', '#223066', '#33437c'], beamCol: '#8da4f0', beamA: 0.0, patchA: 0.0, slant: -0.22, amb: '#c8cce8', ambA: 0.16, dark: 1.0, starA: 1.0, sunVis: 0, moonVis: 1 },
    { h: 24.0, sky: ['#0e1430', '#172250', '#223066', '#33437c'], beamCol: '#8da4f0', beamA: 0.0, patchA: 0.0, slant: -0.22, amb: '#c8cce8', ambA: 0.16, dark: 1.0, starA: 1.0, sunVis: 0, moonVis: 1 },
  ];
  function skyState(h) {
    if (h === undefined && clockOverride === null) syncClock();
    const sk = h !== undefined ? 'h:' + Number(h).toFixed(4) : (clockOverride !== null ? 'o:' + clockOverride.toFixed(4) : 't:' + _clkMs + ':' + _clkSeason);
    if (sk === _skyKey && _skyObj) return _skyObj;
    const rawHr = h !== undefined ? (((Number(h) % 24) + 24) % 24) : dayTime();
    let hr = rawHr;
    if (h === undefined && clockOverride === null) {
      const [m0, d0, e0, n0] = DAYLIGHT[calSeason()] || DAYLIGHT.spring;
      if (rawHr >= m0 && rawHr < d0) hr = 6.0 + ((rawHr - m0) / (d0 - m0)) * 2.5;
      else if (rawHr >= d0 && rawHr < e0) hr = 8.5 + ((rawHr - d0) / (e0 - d0)) * 10.0;
      else if (rawHr >= e0 && rawHr < n0) hr = 18.5 + ((rawHr - e0) / (n0 - e0)) * 2.5;
      else {
        const nSpan = (24 - n0) + m0, el = rawHr >= n0 ? (rawHr - n0) : (24 - n0 + rawHr);
        hr = (21.0 + (el / Math.max(0.1, nSpan)) * 9.0) % 24;
      }
    }
    let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (hr >= SKY_KEYS[i].h && hr <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
    }
    const span = Math.max(0.001, b.h - a.h);
    const u = (hr - a.h) / span, k = u * u * (3 - 2 * u), kd = (hr >= 16.0 && hr <= 22.0) ? (0.6 * u + 0.4 * k) : k;
    const sunProg = Math.max(0, Math.min(1, (hr - 5.5) / 14.0));
    const moonProg = hr >= 19.5 ? (hr - 19.5) / 10.5 : (hr + 4.5) / 10.5;
    const sky = [lerpHex(a.sky[0], b.sky[0], k), lerpHex(a.sky[1], b.sky[1], k), lerpHex(a.sky[2], b.sky[2], k), lerpHex(a.sky[3], b.sky[3], k)];
    const sunVis = lerp(a.sunVis, b.sunVis, k);
    _skyKey = sk;
    return (_skyObj = {
      h: hr, sky,
      beamCol: lerpHex(a.beamCol, b.beamCol, k),
      beamA: sunVis > 0.15 ? lerp(a.beamA, b.beamA, k) : 0,
      patchA: sunVis > 0.15 ? lerp(a.patchA, b.patchA, k) : 0,
      slant: lerp(a.slant, b.slant, k),
      amb: lerpHex(a.amb, b.amb, k),
      ambA: lerp(a.ambA, b.ambA, k),
      dark: lerp(a.dark, b.dark, kd),
      starA: lerp(a.starA, b.starA, k),
      sunVis,
      moonVis: lerp(a.moonVis, b.moonVis, k),
      sunX: 0.16 + 0.68 * sunProg,
      sunY: 0.68 - Math.sin(sunProg * Math.PI) * 0.50,
      moonX: 0.18 + 0.64 * Math.max(0, Math.min(1, moonProg)),
      moonY: 0.54 - Math.sin(Math.max(0, Math.min(1, moonProg)) * Math.PI) * 0.34,
    });
  }
  function phase(d) {
    const h = dayTime(d);
    const [m0, d0, e0, n0] = DAYLIGHT[calSeason(d)] || DAYLIGHT.spring;
    return h >= m0 && h < d0 ? 'morning' : h >= d0 && h < e0 ? 'day' : h >= e0 && h < n0 ? 'evening' : 'night';
  }
  function subPhase(d) {
    const h = dayTime(d);
    const [m0, d0, e0, n0] = DAYLIGHT[calSeason(d)] || DAYLIGHT.spring;
    if (h >= m0 && h < d0) return 'morning';
    if (h >= d0 && h < e0 - 1.2) return 'day';
    if (h >= e0 - 1.2 && h < e0 + 0.5) return 'sunset';
    if (h >= e0 + 0.5 && h < n0) return 'evening';
    return 'night';
  }
  const LIGHT_PRESETS = {
    morning: { beamCol: '#ffe2b8', beamA: 0.11, patchA: 0.24, ambMul: '#fff8ec' },
    day: { beamCol: '#fff4d2', beamA: 0.08, patchA: 0.20, ambMul: null },
    sunset: { beamCol: '#ffaa62', beamA: 0.13, patchA: 0.28, ambMul: '#ffe6ca' },
    evening: { beamCol: '#ffb46e', beamA: 0.09, patchA: 0.18, ambMul: '#ffead4' },
    night: { beamCol: '#8da4f0', beamA: 0.03, patchA: 0.05, ambMul: '#d4d4ee' },
  };
  const rgbCache = {};
  function hexRgb(hex) {
    if (rgbCache[hex]) return rgbCache[hex];
    let h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const raw = parseInt(h, 16); const n = Number.isNaN(raw) ? 0xffffff : raw;
    return (rgbCache[hex] = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255));
  }
  const rgba = (hex, a) => 'rgba(' + hexRgb(hex) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const RAD_CACHE = new Map(), RAD_MAX = 128;
  function radPix(rx, ry, col, kind) {
    const rxi = Math.max(2, Math.round(rx / 2) * 2), ryi = Math.max(2, Math.round(ry / 2) * 2);
    const k = rxi + 'x' + ryi + '|' + col + '|' + kind;
    let c = RAD_CACHE.get(k);
    if (c) { RAD_CACHE.delete(k); RAD_CACHE.set(k, c); return c; }
    const w = rxi * 2 + 1, h = ryi * 2 + 1;
    c = PX.canvas(w, h);
    const x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    const [cr, cg, cb] = parseHex(col);
    const hr = lerp(cr, 255, 0.22), hg = lerp(cg, 253, 0.22), hb = lerp(cb, 242, 0.22);
    const warm = cr >= cb;
    const tr = lerp(cr, warm ? 255 : 54, warm ? 0.26 : 0.24);
    const tg = lerp(cg, warm ? 132 : 108, warm ? 0.26 : 0.24);
    const tb = lerp(cb, warm ? 52 : 232, warm ? 0.26 : 0.24);
    const peak = kind === 'd' ? 0.76 : 0.72;
    for (let py = 0; py < h; py++) {
      const ny = (py - ryi) / ryi, ny2 = ny * ny;
      for (let px = 0; px < w; px++) {
        const nx = (px - rxi) / rxi, r2 = nx * nx + ny2;
        if (r2 >= 1) continue;
        const dist = Math.sqrt(r2), t = 1 - r2;
        const a = peak * t * t * (0.58 + 0.42 * t);
        if (a <= 0.004) continue;
        let r, g, b;
        if (dist < 0.42) {
          const u = dist / 0.42;
          r = lerp(hr, cr, u); g = lerp(hg, cg, u); b = lerp(hb, cb, u);
        } else {
          const u = (dist - 0.42) / 0.58;
          r = lerp(cr, tr, u); g = lerp(cg, tg, u); b = lerp(cb, tb, u);
        }
        const idx = (py * w + px) * 4;
        d[idx] = Math.round(r);
        d[idx + 1] = Math.round(g);
        d[idx + 2] = Math.round(b);
        d[idx + 3] = Math.min(255, Math.round(a * 255));
      }
    }
    x.putImageData(img, 0, 0);
    RAD_CACHE.set(k, c);
    while (RAD_CACHE.size > RAD_MAX) RAD_CACHE.delete(RAD_CACHE.keys().next().value);
    return c;
  }
  function pool(ctx, x, y, rx, ry, col, a) {
    if (a <= 0.004 || rx <= 0 || ry <= 0) return;
    const spr = radPix(rx, ry, col, 'p');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, Math.round(x - (spr.width >> 1)), Math.round(y - (spr.height >> 1)));
    ctx.restore();
  }
  function diffuse(ctx, x, y, rx, ry, col, a, opts) {
    if (a <= 0.004 || rx <= 0 || ry <= 0) return;
    const o = opts || {}, spr = radPix(rx, ry, col, 'd');
    ctx.save();
    ctx.globalCompositeOperation = o.blend || 'lighter';
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, Math.round(x - (spr.width >> 1)), Math.round(y - (spr.height >> 1)));
    ctx.restore();
    if (o.core) pool(ctx, Math.round(x), Math.round(y), Math.max(3, rx * 0.34), Math.max(3, ry * 0.34), o.coreCol || col, a * o.core);
    if (o.bounce) {
      const b = o.bounce;
      pool(ctx, b[0], b[1], b[2], b[3], b[5] || col, b[4] !== undefined ? b[4] : a * 0.45);
    }
  }
  const CONE_CACHE = new WeakMap(), CONE_MAX = 64;
  function cone(ctx, x0, y0, w0, x1, y1, w1, col, a) {
    if (a <= 0.004 || y1 <= y0) return;
    let m = CONE_CACHE.get(ctx);
    if (!m) { m = new Map(); CONE_CACHE.set(ctx, m); }
    const ck = y0 + '|' + y1 + '|' + col + '|' + Math.round(a * 100);
    let pair = m.get(ck);
    if (pair) {
      m.delete(ck); m.set(ck, pair);
    } else {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, rgba(col, a * 0.68));
      g.addColorStop(0.45, rgba(col, a * 0.36));
      g.addColorStop(0.8, rgba(col, a * 0.12));
      g.addColorStop(1, rgba(col, 0));
      const g2 = ctx.createLinearGradient(0, y0, 0, y1);
      g2.addColorStop(0, rgba(col, a * 0.45));
      g2.addColorStop(0.55, rgba(col, a * 0.18));
      g2.addColorStop(1, rgba(col, 0));
      pair = [g, g2];
      m.set(ck, pair);
      while (m.size > CONE_MAX) m.delete(m.keys().next().value);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pair[0];
    ctx.beginPath();
    ctx.moveTo(x0 - w0 / 2, y0);
    ctx.lineTo(x0 + w0 / 2, y0);
    ctx.lineTo(x1 + w1 / 2, y1);
    ctx.lineTo(x1 - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pair[1];
    ctx.beginPath();
    ctx.moveTo(x0 - w0 * 0.28, y0);
    ctx.lineTo(x0 + w0 * 0.28, y0);
    ctx.lineTo(x1 + w1 * 0.28, y1);
    ctx.lineTo(x1 - w1 * 0.28, y1);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function moonSpr(r) {
    return get('moon_' + r, () => {
      const pad = 2, sz = (r + pad) * 2, c = PX.canvas(sz, sz), x = c.getContext('2d'), P = Painter(x);
      P.circ(r + pad, r + pad, r, '#fff2b0');
      x.save(); x.globalCompositeOperation = 'destination-out';
      P.circ(r + pad + Math.round(r * 0.45), r + pad - Math.round(r * 0.3), Math.max(2, r - 0.5), '#000000');
      x.restore();
      return c;
    });
  }
  function drawSky(ctx, P, x, y, w, h, ph, big) {
    const ss = skyState();
    const ix = Math.round(x), iy = Math.round(y), iw = Math.round(w), ih = Math.round(h);
    if (iw > 0 && ih > 0) {
      const sk = (ix & 3) + '|' + (iy & 3) + '|' + iw + '|' + ih + '|' + ss.sky.join(',');
      let scv = skyCache.get(sk);
      if (scv) {
        skyHits++;
        skyCache.delete(sk);
        skyCache.set(sk, scv);
      } else {
        skyMiss++;
        scv = PX.canvas(iw, ih);
        vgradOff(Painter(scv.getContext('2d')), iw, ih, ss.sky, ix & 3, iy & 3);
        if (skyCache.size >= SKY_MAX) skyCache.delete(skyCache.keys().next().value);
        skyCache.set(sk, scv);
      }
      ctx.drawImage(scv, ix, iy);
    }
    if (ss.starA > 0.04) {
      ctx.globalAlpha = ss.starA;
      for (let k = 0; k < (big ? 60 : 14); k++) { const sx = x + Math.floor(hash(k, 3, 1) * w), sy = y + Math.floor(hash(k, 4, 1) * h * 0.8); P.p(sx, sy, k % 5 ? '#c8d2ff' : '#ffffff'); }
      ctx.globalAlpha = 1;
    }
    if (big) {
      if (ss.moonVis > 0.05) {
        const mx = Math.round(x + w * ss.moonX), my = Math.round(y + h * ss.moonY), ms = moonSpr(9);
        ctx.globalAlpha = ss.moonVis;
        ctx.drawImage(ms, mx - (ms.width >> 1), my - (ms.height >> 1));
        ctx.globalAlpha = 1;
      }
      if (ss.sunVis > 0.05) {
        const sx = x + w * ss.sunX, sy = y + h * ss.sunY;
        ctx.globalAlpha = 0.25 * ss.sunVis; P.circ(sx, sy, 16, '#fff6c8');
        ctx.globalAlpha = ss.sunVis; P.circ(sx, sy, 10, ss.dark > 0.16 ? '#ffd27a' : '#fff1a0'); P.circ(sx - 2, sy - 2, 6, '#fffbe0');
        ctx.globalAlpha = 1;
      }
    } else if (ss.moonVis > 0.2) {
      ctx.globalAlpha = ss.moonVis;
      const mx = Math.round(x + w * ss.moonX), my = Math.round(y + h * ss.moonY), ms = moonSpr(4);
      ctx.drawImage(ms, mx - (ms.width >> 1), my - (ms.height >> 1));
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = Math.max(0.25, 0.9 * (1 - ss.dark)); cloud(P, x + w * 0.25, y + h * 0.35, 0.6, ss); cloud(P, x + w * 0.8, y + h * 0.6, 0.45, ss); ctx.globalAlpha = 1;
    }
  }
  function cloud(P, x, y, s = 1, ss) {
    const wk = ss && ss.dark > 0.05 && ss.sunVis > 0.05 ? Math.min(1, ss.dark * 1.6) : 0;
    const c = wk ? lerpHex('#ffffff', '#ffdcb8', wk * 0.72) : '#ffffff';
    const sh = wk ? lerpHex('#dbeaf4', '#c88fa2', wk * 0.78) : '#dbeaf4';
    P.ell(x - 3 * s, y + 3.2 * s, 9 * s, 3.2 * s, sh);
    P.ell(x + 5 * s, y + 3.0 * s, 8 * s, 3.0 * s, sh);
    P.ell(x - 6 * s, y, 7 * s, 5.5 * s, c);
    P.ell(x + 3 * s, y - 3 * s, 8 * s, 6.5 * s, c);
    P.ell(x + 10 * s, y + 1 * s, 6 * s, 4.5 * s, c);
    P.ell(x + 1 * s, y + 2 * s, 11 * s, 3.5 * s, c);
  }

  // ---------- furniture sprites ----------
  const FUR = {
    lamp: () => SP(24, 98, (a) => { a.ell(12, 95, 8.5, 2.8, IT, a.mat('lampB', '#5a4a3a')); a.tube([[11.5, 94, 1.1], [11.5, 22, 1.1]], IT, a.mat('brass', '#d0a040')); a.poly([[2, 26], [22, 26], [17, 4], [7, 4]], ITC, a.mat('shade', '#f3dfb0')); },
      (d) => {
        for (let y = 5; y <= 25; y++) { const u = (y - 4) / 22, xL = Math.round(7 - u * 5), xR = Math.round(17 + u * 5);
          d.px(xL + 2, y, '#fff8e2'); d.px(xL + 3, y, '#fff2cf');
          for (let px = xL + 4; px < xR - 2; px += 4) d.px(px, y, '#e8cf9a');
          if (xR - 2 > xL + 4) d.px(xR - 2, y, '#cfb278');
        }
        d.hline(7, 17, 4, '#c8a056'); d.hline(2, 22, 25, '#f6d884'); d.hline(2, 22, 26, '#b8863c');
        for (let y = 27; y < 94; y++) { d.px(11, y, '#ecc464'); d.px(12, y, '#9a6e24'); }
        for (let y = 30; y < 92; y += 9) d.px(11, y, '#fff0a8');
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
    // yard / balcony palm tree with growth stages (0..4) + optional 3-phase breeze sway
    tree: (stg = 4, sw = 0) => SP(100, 186, (a) => {
      const bark = a.mat('bark', '#8f6c44', 2), lf = a.mat('palm', '#4fa043'), lf2 = a.mat('palm2', '#69bb4d'), lfD = a.mat('palmD', '#2e7230');
      const heights = [148, 126, 104, 82, 62];
      const s = Math.min(4, Math.max(0, stg | 0));
      const topY = heights[s];
      const midY1 = 186 - (186 - topY) * 0.35, midY2 = 186 - (186 - topY) * 0.7;
      a.tube([[40, 186, 7.4], [37, midY1, 6.6], [33, midY2, 5.6], [33, topY, 5]], IT, bark);
      const sx = sw * 1.5, sy = Math.abs(sw) * 0.6;
      const leaf = (pts, m) => a.tube(ART.curve([pts[0], [pts[1][0] + sx * 0.5, pts[1][1] + sy * 0.4], [pts[2][0] + sx, pts[2][1] + sy]], 18, (t) => 0.9 + 7.4 * Math.sin(Math.PI * Math.pow(t, 0.8))), ITC, m);
      const cy = topY - 4;
      if (s === 0) {
        leaf([[33, cy], [14, cy - 16], [-2, cy + 2]], lfD);
        leaf([[33, cy], [52, cy - 16], [68, cy + 2]], lf);
        leaf([[33, cy], [33, cy - 24], [35, cy - 32]], lf2);
      } else if (s === 1) {
        leaf([[33, cy], [10, cy - 16], [-6, cy + 4]], lfD);
        leaf([[33, cy], [56, cy - 16], [74, cy + 4]], lf);
        leaf([[33, cy], [20, cy - 26], [10, cy - 34]], lf2);
        leaf([[33, cy], [48, cy - 26], [58, cy - 34]], lf2);
      } else if (s === 2) {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lfD);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 32], [4, cy - 36]], lf2);
        leaf([[33, cy], [52, cy - 32], [68, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 30], [36, cy - 48]], lf);
      } else if (s === 3) {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lfD);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 36], [2, cy - 38]], lf2);
        leaf([[33, cy], [54, cy - 36], [72, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 30], [36, cy - 52]], lf);
        leaf([[33, cy], [12, cy + 10], [4, cy + 30]], lfD);
      } else {
        leaf([[33, cy], [6, cy - 18], [-8, cy + 4]], lfD);
        leaf([[33, cy], [60, cy - 18], [80, cy + 4]], lf);
        leaf([[33, cy], [16, cy - 38], [2, cy - 40]], lf2);
        leaf([[33, cy], [54, cy - 38], [72, cy - 36]], lf2);
        leaf([[33, cy], [30, cy - 32], [36, cy - 54]], lf);
        leaf([[33, cy], [10, cy + 8], [2, cy + 34]], lfD);
        leaf([[33, cy], [58, cy + 10], [66, cy + 36]], lf);
      }
    }, (d) => {
      const heights = [148, 126, 104, 82, 62], topY = heights[Math.min(4, Math.max(0, stg | 0))];
      for (let y = topY + 4; y < 186; y += 7) {
        const arc = Math.round(Math.sin((y - topY) * 0.2));
        for (let x = 25; x < 48; x++) if (d.on(x, y)) { d.px(x, y, '#6a4b2a'); if (d.on(x, y - 1)) d.px(x, y - 1, x < 34 + arc ? '#a88458' : '#7b5a36'); }
      }
      // crisp frond midrib veins & warm sunlit rim pixels facing the balcony window
      for (let y = 8; y < topY + 26; y++) for (let x = 4; x < 84; x++) {
        if (!d.on(x, y)) continue;
        if (!d.on(x, y - 1) && y < topY + 2 && x > 22) d.px(x, y, x > 44 ? '#b8ea7e' : '#9ad866');
        else if ((x + y) % 9 === 0 && d.on(x, y + 1) && d.on(x, y - 1) && y < topY + 12) d.px(x, y, '#82cc58');
      }
    }),
    hammock: () => SP(130, 60, (a) => { const wd = a.mat('woodD', '#6b4426', 2); a.box(120, 0, 126, 60, IT, wd); const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([4 + t * 118, 10 + Math.sin(Math.PI * t) * 26, 2.6 + Math.sin(Math.PI * t) * 1.6]); } a.tube(pts, IT, a.mat('hamm', '#e8504a', 3)); }, (d) => { for (let x = 8; x < 120; x += 5) { const t = (x - 4) / 118; const y = Math.round(10 + Math.sin(Math.PI * t) * 26); d.pxk(x, y, '#ffd23a', 1 << IT); d.pxk(x, y + 1, '#ffd23a', 1 << IT); } }),
    gnome: () => SP(20, 30, (a) => { a.ellU([[10, 22, 7, 7], [10, 28, 8, 2]], IT, a.mat('gnB', '#4f78c8')); a.ell(10, 16, 6.6, 5, ITC, a.mat('beard', '#f4f4f0')); a.ell(10, 11, 4.4, 3.6, IT, a.mat('skin', '#f0c0a0')); a.poly([[4, 10], [16, 10], [12, 0], [9, 1]], ITC, a.mat('gnH', '#e8403a')); }, (d) => { d.px(8, 11, '#2a1a10'); d.px(12, 11, '#2a1a10'); d.px(10, 13, '#f29086'); d.px(7, 12, '#f4a8a0'); d.px(13, 12, '#f4a8a0'); d.px(9, 4, '#ff7a6e'); d.px(10, 3, '#ff988a'); d.hline(5, 14, 23, '#2c2228'); d.px(9, 23, '#ffd23a'); d.px(10, 23, '#ffd23a'); for (const x of [7, 10, 13]) d.px(x, 18, '#dcd6cc'); }),
    flamingo: (ph = 0) => SP(22, 50, (a) => {
      const pk = a.mat('flam', '#f47aa8'), pkL = a.mat('flamL', '#ffa6c4'), leg = a.mat('leg', '#df5a84');
      const hx = ph === 1 ? 1 : ph === 2 ? -1 : 0, hy = ph === 1 || ph === 2 ? 0.5 : 0;
      a.tube([[11, 34, 0.55], [11, 50, 0.55]], IT, leg); a.tube([[13, 34, 0.55], [14, 43, 0.55], [11.5, 44, 0.55]], IT, leg);
      a.ell(12.5, 30, 8, 5.2, IT, pk); a.ell(13.5, 29.5, 5.4, 3, ITC, pkL);
      a.tube(ART.curve([[6, 28], [2.5 + hx * 0.4, 14], [10 + hx * 0.8, 8 + hy], [7 + hx, 2.5 + hy]], 12, () => 1.45), IT, pk);
      a.ell(7.2 + hx, 3.2 + hy, 2.7, 2.4, IT, pk); a.tube([[5 + hx, 3.2 + hy, 1.1], [2.5 + hx, 6.2 + hy, 0.6]], IT, a.mat('beakF', '#2a2228'));
    }, (d) => {
      const hx = ph === 1 ? 1 : ph === 2 ? -1 : 0;
      if (ph === 3) { d.px(7 + hx, 3, '#a0305a'); d.px(8 + hx, 3, '#a0305a'); }
      else { d.px(8 + hx, 2, '#1a1014'); d.px(7 + hx, 2, '#ffffff'); }
      d.px(4 + hx, 3, '#ffd8e4'); d.px(5 + hx, 4, '#ffd8e4'); // white beak base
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
  function beamGeo(room, ph) {
    const w = WIN[room]; if (!w) return null; const ss = skyState(); if (ss.sunVis <= 0.15 || ss.beamA <= 0.01) return null;
    const [x, y, ww, wh] = w, sl = ss.slant, dir = Math.sign(sl) || 1;
    const fy = FLOOR + 24, fh = 13, dx = (fy - y - wh) * sl;
    return { x, y, ww, wh, dir, fy, fh, dx, col: ss.beamCol, beamA: ss.beamA, patchA: ss.patchA };
  }
  function sunbeam(ctx, P, room, ph) {
    const g = beamGeo(room, ph); if (!g) return; const { x, y, ww, wh, dir, fy, fh, dx, col, beamA, patchA } = g;
    const cUse = col;
    const A = [[x, y], [x + ww, y], [x + ww, y + wh], [x, y + wh]], B = [[x + dx, fy], [x + ww + dx, fy], [x + ww + dx + dir * 4, fy + fh], [x + dx + dir * 4, fy + fh]];
    const hull = dir < 0 ? [A[0], A[1], A[2], B[2], B[3], B[0], A[3]] : [A[0], A[1], A[2], B[1], B[2], B[3], A[3]];
    const outer = dir < 0
      ? [[x - 2, y], [x + ww + 2, y], [x + ww + 2, y + wh], [x + ww + dx + dir * 4 + 2, fy + fh], [x + dx + dir * 4 - 2, fy + fh], [x + dx - 2, fy], [x - 2, y + wh]]
      : [[x - 2, y], [x + ww + 2, y], [x + ww + 2, y + wh], [x + ww + dx + 2, fy], [x + ww + dx + dir * 4 + 2, fy + fh], [x + dx + dir * 4 - 2, fy + fh], [x - 2, y + wh]];
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y, RW, fy + fh - y + 4); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = beamA * 0.28; polyFill(P, outer, cUse);
    ctx.globalAlpha = beamA * 0.68; polyFill(P, hull, cUse);
    // inner bright shaft core
    const cx0 = x + ww * 0.18, cw0 = ww * 0.64;
    const C0 = [[cx0, y], [cx0 + cw0, y], [cx0 + cw0, y + wh], [cx0, y + wh]], D0 = [[cx0 + dx, fy], [cx0 + cw0 + dx, fy], [cx0 + cw0 + dx + dir * 4, fy + fh], [cx0 + dx + dir * 4, fy + fh]];
    const inner = dir < 0 ? [C0[0], C0[1], C0[2], D0[2], D0[3], D0[0], C0[3]] : [C0[0], C0[1], C0[2], D0[1], D0[2], D0[3], C0[3]];
    ctx.globalAlpha = beamA * 0.45; polyFill(P, inner, '#fffcf0');
    // floor patch: the four panes, sheared like the beam
    const pw = (ww - 11) / 2, ph2 = (fh - 3) / 2;
    ctx.globalAlpha = patchA;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const y0 = fy + 1 + j * (ph2 + 1), y1 = y0 + ph2, sh = (yy) => dx + dir * 4 * (yy - fy) / fh, x0 = x + 4 + i * (pw + 3);
      polyFill(P, [[x0 + sh(y0), y0], [x0 + pw + sh(y0), y0], [x0 + pw + sh(y1), y1], [x0 + sh(y1), y1]], cUse);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // dust motes drifting in the beam (animated, cheap: 12 pixels)
  function motes(ctx, P, room, t, ph) {
    const g = beamGeo(room, ph); if (!g) return; const { x, y, ww, wh, fy, dx, col } = g;
    const sp = LIGHT_PRESETS[subPhase()] || LIGHT_PRESETS.day;
    for (let k = 0; k < 12; k++) {
      const u = (hash(k, 1, 77) + t * (0.012 + hash(k, 2, 77) * 0.01)) % 1, v = hash(k, 3, 77) + Math.sin(t * 0.7 + k * 2.1) * 0.06;
      const py = y + wh * 0.5 + (fy - y - wh * 0.5) * u, px = x + ww * Math.max(0.05, Math.min(0.95, v)) + dx * u;
      ctx.globalAlpha = (0.38 + 0.35 * Math.sin(t * 1.7 + k * 1.3)) * Math.sin(u * Math.PI); P.p(px, py, k % 3 ? '#fffaf0' : (sp.beamCol || col));
    }
    ctx.globalAlpha = 1;
  }

  function itemsKey(it) { if (!it) return ''; let s = ''; for (const k in it) { const v = it[k]; if (v) s += k + ':' + v + ','; } return s; }
  function build(room, H, curH) {
    const H_total = curH || (typeof cv !== 'undefined' && cv && cv.height) || RH;
    const ph = phase();
    const bucket = Math.floor(dayTime() * 6);
    const sCur = (typeof SEASONS !== 'undefined' && SEASONS.cur) ? (SEASONS.cur() || '') : '';
    const key = room + '|' + itemsKey(H.items) + '|' + ph + '|' + bucket + '|' + calSeason() + '|' + sCur + (EXT[room].key ? '|' + EXT[room].key(H) : '') + '|' + H_total;
    if (cache.bgKey && cache.bgKey[room] === key) return cache.bg[room];
    cache.bgKey = cache.bgKey || {}; cache.bg = cache.bg || {};
    const c = PX.canvas(RW, H_total), ctx = c.getContext('2d'), P = Painter(ctx);
    EXT[room].bg(ctx, P, H, ph, H_total);
    cache.bgKey[room] = key; cache.bg[room] = c; return c;
  }

  // ---------- animated overlays (behind the monkey) ----------
  const TV_COLS = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff'];
  function dyn(ctx, room, H, t, S) {
    const P = Painter(ctx);
    if (room !== 'zal' || !(S && S.g && S.g.curtain >= 0.5)) motes(ctx, P, room, t, phase());
    if (EXT[room] && EXT[room].dyn) EXT[room].dyn(ctx, P, H, t, S);
  }
  // blanket pulled up to the chest when the monkey sleeps in bed (drawn over the monkey)
  function bedFront(ctx, P, cx, tuck) { if (EXT.zal && EXT.zal.bedFront) EXT.zal.bedFront(ctx, P, cx, tuck); }
  function front(ctx, room, H, t, st) {
    const P = Painter(ctx); if (EXT[room] && EXT[room].front) EXT[room].front(ctx, P, H, t, st || {});
  }
  function tvScreen(ctx, P, [x, y, w, h], t, on, nightMode) {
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
      const sp3 = Math.floor(t * 7) % 3;
      if (sp3 === 0) P.p(bx + 4, by - 3, '#ffffff');
      else if (sp3 === 1) P.p(bx + 4, by - 3, '#fff6a8');
    }
    else if (ch === 1) {
      // animated cozy pixel aquarium: deep water gradient, swaying seaweed, rising bubbles, 2 swimming fish
      P.r(x, y, w, h, '#1b4f7a'); P.r(x, y, w, Math.ceil(h * 0.45), '#256b9e'); P.r(x, y + h - 3, w, 3, '#c8b07a');
      for (let s = 0; s < 3; s++) {
        const sx = x + 4 + Math.floor(s * (w - 8) / 2), sw = Math.round(Math.sin(t * 2.4 + s * 1.7));
        for (let k = 0; k < 6; k++) P.p(sx + (k > 2 ? sw : 0), y + h - 4 - k, k % 2 ? '#3fa656' : '#58c868');
      }
      for (let b = 0; b < 3; b++) {
        const by = y + h - 4 - Math.floor(((t * 10 + b * 9) % Math.max(6, h - 6)));
        P.p(x + 6 + Math.floor(b * (w - 12) / 2) + Math.round(Math.sin(t * 5 + b * 1.9) * 0.7), by, '#c8f0ff');
      }
      const f1ph = Math.floor(t * 8) % 4, f1tail = [-1, 0, 1, 0][f1ph];
      const f1x = x + ((Math.floor(t * 7)) % (w - 6)) + 2, f1y = y + Math.floor(h * 0.36 + Math.sin(t * 2.6) * 2);
      P.r(f1x, f1y, 4, 2, '#ff8e3a'); P.p(f1x - 1, f1y + (f1tail > 0 ? 1 : 0), '#ffc24a'); P.p(f1x - 1, f1y + (f1tail < 0 ? 0 : 1), f1tail === 0 ? '#ff8e3a' : '#ffc24a'); P.p(f1x + 3, f1y, '#16161c');
      if (f1ph === 2 && f1x + 5 < x + w) P.p(f1x + 5, f1y - 1, '#c8f0ff');
      const f2ph = Math.floor(t * 7 + 1.5) & 3, f2tail = [-1, 0, 1, 0][f2ph];
      const f2x = x + w - 5 - ((Math.floor(t * 5 + 9)) % (w - 6)), f2y = y + Math.floor(h * 0.62 + Math.cos(t * 2.1) * 1.6);
      P.r(f2x, f2y, 3, 2, '#ff6ea8'); P.p(f2x + 3, f2y + f2tail, '#ffd0e6'); P.p(f2x, f2y, '#16161c');
    }
    else {
      // calm cozy pixel night cityscape (replaces harsh static noise)
      const skyH = Math.ceil(h * 0.55);
      P.r(x, y, w, h, '#202a58'); P.r(x, y, w, skyH, '#13193b');
      const mx = x + w - 8, my = y + 4;
      P.r(mx - 1, my - 1, 3, 3, '#ffe898'); P.p(mx, my - 1, '#13193b'); P.p(mx + 1, my, '#13193b');
      for (let k = 0; k < 6; k++) {
        const sx = x + 3 + Math.floor(hash(k, 1, 19) * Math.max(4, w - 12));
        const sy = y + 2 + Math.floor(hash(k, 2, 19) * Math.max(4, skyH - 2));
        const s3 = Math.floor(t * 2.5 + k * 1.9) % 3;
        P.p(sx, sy, s3 === 0 ? '#607098' : s3 === 1 ? '#a8b8d8' : '#ffffff');
      }
      const su = (t % 4.5) / 0.55;
      if (su < 1) {
        const shx = Math.round(x + 4 + su * (w - 10)), shy = Math.round(y + 2 + su * 5);
        P.p(shx, shy, '#ffffff'); if (shx > x + 1) P.p(shx - 1, shy, '#9ec4ff');
      }
      const bH = [6, 9, 5, 11, 7, 8, 6, 10];
      const bw = Math.max(4, Math.floor(w / bH.length));
      for (let i = 0; i < bH.length; i++) {
        const bx = x + i * bw, ww = i === bH.length - 1 ? Math.max(1, x + w - bx) : bw;
        const bh = Math.min(h - 4, bH[i]);
        P.r(bx, y + h - bh, ww, bh, '#0c1026');
        if (bh >= 6 && ww >= 3 && Math.floor(t * 0.45 + i * 1.7) % 4 !== 0) {
          P.p(bx + 1, y + h - bh + 2, i % 2 ? '#ffd068' : '#ffaa44');
          if (bh >= 9) P.p(bx + 1, y + h - bh + 5, '#ffd068');
        }
      }
    }
    if (nightMode) { ctx.globalAlpha = 0.22; P.r(x, y, w, h, '#10142c'); }
    ctx.globalAlpha = 0.18; for (let j = 0; j < h; j += 2) P.r(x, y + j, w, 1, '#000000'); ctx.globalAlpha = 0.22; P.r(x + 1, y + 1, Math.floor(w * 0.4), 1, '#ffffff'); P.r(x + 1, y + 1, 1, Math.floor(h * 0.4), '#ffffff'); ctx.globalAlpha = 1;
  }
  function vgradCached(ctx, x, y, w, h) { const g = get('tvsky' + w + 'x' + h, () => { const c = PX.canvas(w, h); vgrad(Painter(c.getContext('2d')), 0, 0, w, h, ['#69b9ee', '#bfe6f8']); return c; }); ctx.drawImage(g, x, y); }
  // the garland; Round 5 D: tap → modes 0 twinkle · 1 chase (a bright group runs along) · 2 all flash together · 3 off
  function garland(ctx, P, t, y0, mode = 0, inNight = false) {
    if (inNight && mode === 3) return;
    if (!inNight) for (let x = 0; x < RW; x++) { const y = y0 + 4 + Math.abs(Math.sin(x / 30 * Math.PI)) * 6; P.p(x, Math.round(y), '#3a5a3a'); }
    const head = Math.floor(t * 10) % 18, all4 = Math.floor(t * 3.5) & 3;
    for (let k = 0; k < 18; k++) { const x = 5 + k * 10, y = y0 + 6 + Math.abs(Math.sin(x / 30 * Math.PI)) * 6, c = TV_COLS[k % 5];
      const on = mode === 0 ? (Math.floor(t * 3) + k) % 3 !== 0 : mode === 1 ? (k - head + 18) % 18 < 5 : mode === 2 ? all4 > 0 : false, big = on && mode !== 0;
      if (inNight && !on) continue;
      if (on) { ctx.globalAlpha = mode === 2 ? [0, 0.16, 0.34, 0.46][all4] : big ? 0.4 : 0.3; P.circ(x, y + 1, big ? 5 : 3.5, c); ctx.globalAlpha = 1; }
      P.r(x - 1, y, 3, 3, on ? c : PX.shade(c, mode === 3 ? 0.4 : 0.55)); if (on) P.p(x - 1, y, '#ffffff'); }
  }
  function steam(ctx, P, x, y, t, col = '#ffffff') { for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1; ctx.globalAlpha = 0.55 * (1 - ph); P.circ(x + Math.sin(ph * 6 + k) * 3, y - ph * 22, 1.5 + ph * 2.5, col); } ctx.globalAlpha = 1; }
  // time-of-day ambience over the whole scene (room + monkey): 5-phase color grading (warm-key / cool-fill)
  const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const EVE_CACHE = new Map(), EVE_MAX = 8;
  function eveVig(roomH) {
    const h = Math.max(1, Math.round(roomH));
    let c = EVE_CACHE.get(h);
    if (c) { EVE_CACHE.delete(h); EVE_CACHE.set(h, c); return c; }
    c = PX.canvas(RW, h);
    const x = c.getContext('2d'), img = x.createImageData(RW, h), d = img.data;
    const cx = RW * 0.5, cy = Math.min(h * 0.48, 148), rx = 76, ry = Math.max(90, Math.min(h * 0.44, 122));
    for (let py = 0; py < h; py++) {
      const ny = (py - cy) / ry, ny2 = ny * ny;
      for (let px = 0; px < RW; px++) {
        const nx = (px - cx) / rx;
        const r = Math.sqrt(nx * nx + ny2);
        if (r <= 0.58) continue;
        const u = Math.min(1, (r - 0.58) / 0.96);
        const a = Math.min(0.34, u * u * 0.34);
        if (a <= 0.003) continue;
        const idx = (py * RW + px) * 4;
        d[idx] = 32; d[idx + 1] = 22; d[idx + 2] = 52;
        d[idx + 3] = Math.round(a * 255);
      }
    }
    x.putImageData(img, 0, 0);
    EVE_CACHE.set(h, c);
    while (EVE_CACHE.size > EVE_MAX) EVE_CACHE.delete(EVE_CACHE.keys().next().value);
    return c;
  }
  function ambient(ctx, room, lightOrDark, H = RH, y0 = 0, roomY0) {
    const dk = typeof lightOrDark === 'number' ? Math.max(0, Math.min(1, lightOrDark)) : (lightOrDark ? 0 : 1);
    const ss = skyState();
    const vigY = roomY0 !== undefined ? roomY0 : (y0 < 0 ? 0 : y0);
    const vigH = Math.max(0, H - vigY);
    const hasMain = y0 <= 0 && vigH > 60;
    // Cozy warm-key / cool-plum-periphery evening preset for night_on across ALL 5 rooms (incl. splitSky balcony)
    if (ss.dark > 0.38 && dk <= 0.03) {
      const wk = sm(0.38, 0.88, ss.dark);
      if (wk <= 0.005) return;
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = (room === 'balcony' ? 0.22 : 0.14) * wk;
      ctx.fillStyle = room === 'balcony' ? '#d4c0b4' : '#dcc6b8';
      ctx.fillRect(0, y0, RW, H - y0);
      if (hasMain) {
        ctx.globalAlpha = (room === 'balcony' ? 0.82 : 0.76) * wk;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(eveVig(vigH), 0, vigY);
        const glow = radPix(82, 98, '#ffbe72', 'd');
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = (room === 'balcony' ? 0.095 : 0.095) * wk;
        ctx.drawImage(glow, Math.round(90 - (glow.width >> 1)), Math.round(vigY + 154 - (glow.height >> 1)));
      }
      ctx.restore();
      return;
    }
    const vis = Math.max(0, 1 - dk / 0.55);
    if (vis <= 0.01) return;
    if (ss.ambA <= 0.005) return;
    const rw = room === 'balcony' ? 1.18 : room === 'zal' ? 0.95 : room === 'kitchen' ? 0.35 : 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = Math.min(0.24, ss.ambA * 0.95 * vis * rw);
    ctx.fillStyle = ss.amb;
    ctx.fillRect(0, y0, RW, H - y0);
    if (hasMain && ss.dark > 0.14 && ss.dark <= 0.45) {
      ctx.globalAlpha = 0.38 * sm(0.14, 0.38, ss.dark) * vis * Math.min(1, rw + 0.25);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(eveVig(vigH), 0, vigY);
    }
    const warmK = sm(0.08, 0.45, ss.sunVis) * sm(0.03, 0.24, ss.dark);
    if (warmK > 0.01 && (room === 'balcony' || room === 'zal')) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(0.065, ss.ambA * 0.20 * vis * warmK * (room === 'balcony' ? 1.1 : 0.85));
      ctx.fillStyle = '#ff9c48';
      ctx.fillRect(0, y0, RW, H - y0);
    }
    ctx.restore();
  }
  const VIG_CACHE = new Map(), VIG_MAX = 16;
  function nightVig(dk, totalH) {
    const q = Math.round(dk * 20), k = q + '|' + totalH;
    let c = VIG_CACHE.get(k);
    if (c) { VIG_CACHE.delete(k); VIG_CACHE.set(k, c); return c; }
    c = PX.canvas(RW, totalH);
    const x = c.getContext('2d'), dkQ = q / 20;
    const img = x.createImageData(RW, totalH), d = img.data;
    for (let y = 0; y < totalH; y++) {
      const ny = (y + 0.5) / totalH * 2 - 1;
      const ny2 = ny * ny * 0.54;
      const hBlend = y < 36 ? 0 : y < 72 ? (y - 36) / 36 : 1;
      for (let px = 0; px < RW; px++) {
        const nx = ((px + 0.5) / RW * 2 - 1) * hBlend;
        const dd = Math.max(0, nx * nx * 0.70 + ny2 - 0.36);
        if (dd <= 0) continue;
        const a = Math.min(0.30, dd * dd * 0.34 * dkQ);
        if (a <= 0.003) continue;
        const idx = (y * RW + px) * 4;
        d[idx] = 14; d[idx + 1] = 17; d[idx + 2] = 42;
        d[idx + 3] = Math.round(a * 255);
      }
    }
    x.putImageData(img, 0, 0);
    VIG_CACHE.set(k, c);
    while (VIG_CACHE.size > VIG_MAX) VIG_CACHE.delete(VIG_CACHE.keys().next().value);
    return c;
  }
  function nightStrip(dk, totalH) {
    const key = 'ns3_' + Math.round(dk * 20) + '_' + totalH;
    return get(key, () => {
      const c = PX.canvas(1, totalH), ctx = c.getContext('2d');
      const cols = ['#171a38', '#1c2044', '#232852', '#2b325c'].map((hex) => lerpHex('#ffffff', hex, dk));
      const n = cols.length - 1;
      for (let y = 0; y < totalH; y++) {
        const u = totalH > 1 ? (y / (totalH - 1)) * n : 0;
        const i = Math.min(n - 1, Math.floor(u));
        ctx.fillStyle = lerpHex(cols[i], cols[i + 1], u - i);
        ctx.fillRect(0, y, 1, 1);
      }
      return c;
    });
  }
  function nightDark(ctx, dk, H = RH, y0 = 0) {
    if (!(dk > 0.01)) return;
    const totalH = Math.max(1, H - y0);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    fillPattern(ctx, nightStrip(dk, totalH), 0, y0, RW, totalH, 0, y0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(nightVig(dk, totalH), 0, y0);
    ctx.restore();
  }
  function nightEmissives(ctx, H_state, t, H = RH, y0 = 0, room = 'zal', st = {}) {
    const ext = EXT[room];
    if (ext && ext.night) ext.night(ctx, Painter(ctx), H_state, t, st, H);
  }
  function outdoor(ctx, room, H_state, t, st) {
    const ext = EXT[room];
    if (ext && ext.outdoor) ext.outdoor(ctx, Painter(ctx), H_state, t, st);
  }
  function night(ctx, H_state, t, H = RH, y0 = 0, room = 'zal', st = {}) { // room light off or dim (supports smooth darkness factor st.dark)
    const dk = st && typeof st.dark === 'number' ? Math.max(0, Math.min(1, st.dark)) : (st && st.dim ? 0.5 : 1.0);
    nightDark(ctx, dk, H, y0);
    nightEmissives(ctx, H_state, t, H, y0, room, st);
  }
  // named hotspot rects of a hand-drawn room (one place for the layout: art, taps and tests read the same numbers)
  const spots = (room, items) => (EXT[room] && EXT[room].spots ? EXT[room].spots(items || {}) : null);
  // shared bits of the flat: white ceiling cornice, speckled plaster, shop thumbnails of room things (upgrades, new items)
  function cornice(P, y) { const M = [['#f2ede6', 1], ['#ffffff', 2], ['#ddd4c8', 1], ['#f8f4ee', 2], ['#cfc4b6', 1], ['#efe8de', 2], ['#c5b29a', 1]]; for (const [c, h] of M) { P.r(0, y, RW, h, c); y += h; } P.ctx.globalAlpha = 0.12; P.r(0, y, RW, 6, '#3a2030'); P.ctx.globalAlpha = 1; return y; }
  function plaster(P, x, y, w, h, base, cA, cB, seed) {
    P.r(x, y, w, h, base);
    const n = Math.round(w * h / 95);
    for (let k = 0; k < n; k++) {
      const px = x + Math.floor(hash(k, 1, seed) * Math.max(1, w - 3));
      const py = y + Math.floor(hash(k, 2, seed) * Math.max(1, h - 2));
      const col = (k % 3) ? cA : cB;
      const m = k % 4;
      if (m === 0) P.r(px, py, 2, 1, col);
      else if (m === 1) P.r(px, py, 3, 1, col);
      else if (m === 2) { P.r(px, py, 2, 1, col); P.p(px + 1, py + 1, col); }
      else { P.r(px, py, 2, 1, col); P.p(px, py + 1, col); }
    }
  }
  const upThumb = (k, v) => { for (const r in EXT) { const th = EXT[r].thumbs; if (th && th[k]) return th[k](v); } return null; };
  // Round 25: the floor below the picture (FILL — the home-screen app fills the whole phone): the room's own floor drawn n rows
  // further; rows = the picture's last 8 rows of the bare floor (FILL measures the room's light by them), mean = the colour below
  function floorExt(room, n) {
    const e = EXT[room]; if (!e || !e.floor) return null;
    const k = room + '|' + n; cache.fx = cache.fx || {}; if (cache.fx[k]) return cache.fx[k];
    const cv = PX.canvas(RW, RH + n, true), ctx = cv.getContext('2d'), P = Painter(ctx); e.floor(ctx, P, RH + n, true);
    const rows = ctx.getImageData(0, RH - 8, RW, 8).data; let mean = [0, 0, 0];
    if (n > 0) { const d = ctx.getImageData(0, RH, RW, n).data; for (let i = 0; i < d.length; i += 4) { mean[0] += d[i]; mean[1] += d[i + 1]; mean[2] += d[i + 2]; } mean = mean.map((v) => v / (d.length / 4)); }
    return (cache.fx[k] = { cv, rows, mean });
  }
  function sparkle(P, x, y, t, ph = 0, col = '#fff8c8', period = 3.2) {
    const u = (((t || 0) + ph) % period + period) % period;
    if (u >= 0.30) return;
    const ix = Math.round(x), iy = Math.round(y);
    if (u < 0.09 || u >= 0.21) {
      P.p(ix, iy, col);
    } else {
      P.p(ix, iy, '#ffffff');
      const a0 = P.ctx.globalAlpha;
      P.ctx.globalAlpha = a0 * 0.55;
      P.p(ix - 1, iy, col); P.p(ix + 1, iy, col);
      P.p(ix, iy - 1, col); P.p(ix, iy + 1, col);
      P.ctx.globalAlpha = a0;
    }
  }
  const hasNightBack = (room) => !!(EXT[room] && EXT[room].nightBack);
  function nightBack(ctx, H_state, t, H = RH, y0 = 0, room = 'zal', st = {}) {
    const ext = EXT[room];
    if (ext && ext.nightBack) ext.nightBack(ctx, Painter(ctx), H_state, t, st, H);
  }
  const register = (room, m) => { EXT[room] = m; for (const k in cache) if (k === 'bgKey') delete cache[k]; };
  return { cornice, plaster, upThumb, register, floorExt, spots, glassShine, sunbeam, tvScreen, drawFloor, polyFill, WIN, build, dyn, front, bedFront, night, nightDark, nightEmissives, hasNightBack, nightBack, outdoor, nightStrip, ambient, phase, subPhase, dayTime, skyState, setClock, itemsKey, LIGHT_PRESETS, radPix, pool, diffuse, cone, calSeason, RW, RH, FLOOR, GROUND, FUR, fur, wallAt, drawSky, _skyCacheStats: () => ({ size: skyCache.size, hits: skyHits, misses: skyMiss }), cloud, vgrad, dither, tile, fillPattern, floorTile, sprAt, steam, garland, sparkle };
})();
