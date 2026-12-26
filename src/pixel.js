'use strict';
// ===== Pixel utilities =====
const PX = (() => {
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return ((0xff << 24) | ((n & 0xff) << 16) | (n & 0xff00) | ((n >> 16) & 0xff)) >>> 0; };
  const hash = (x, y, s = 0) => {
    let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul(((y | 0) + 0x3c6ef372) | 0, 0x85ebca6b) ^ Math.imul(((s | 0) + 0x632be5ab) | 0, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  };
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bayer = (x, y) => B4[((y & 3) << 2) | (x & 3)] / 16 - 0.47;
  function canvas(w, h, read) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', read ? { willReadFrequently: true } : undefined); x.imageSmoothingEnabled = false; return c; }
  function hsl(hexc) {
    const n = parseInt(hexc.slice(1), 16); let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h * 360, s, l];
  }
  function fromHsl(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    let r, g, b; if (s === 0) r = g = b = l; else { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
    const t = (v) => Math.round(v * 255).toString(16).padStart(2, '0'); return '#' + t(r) + t(g) + t(b);
  }
  // 6-step ramp: [outline, dark2, dark1, base, light1, light2] with smooth hue shifting & material profiles
  function ramp(base, kind) {
    const [h, s, l] = hsl(base);
    const c0 = (1 - Math.abs(2 * l - 1)) * s;
    let dl1 = l < 0.25 ? 0.14 : 0.28, dl2 = l < 0.25 ? 0.26 : 0.55;
    let outK = 0.28, d2K = 0.62, d1K = 0.81;
    if (kind === 'metal') { outK = 0.22; d2K = 0.48; d1K = 0.74; dl1 = 0.40; dl2 = 0.78; }
    else if (kind === 'neon') { outK = 0.30; d2K = 0.70; d1K = 0.86; dl1 = 0.45; dl2 = 0.82; }
    else if (kind === 'matte') { outK = 0.28; d2K = 0.64; d1K = 0.84; dl1 = 0.20; dl2 = 0.38; }
    else if (kind === 'fur') { outK = 0.28; d2K = 0.60; d1K = 0.80; dl1 = 0.26; dl2 = 0.50; }
    const l4 = Math.max(l, Math.min(0.985, l + (1 - l) * dl1));
    const l5 = Math.max(l4, Math.min(0.995, l + (1 - l) * dl2));
    if (kind === 'neon') {
      const ns = Math.max(0.85, s);
      return [fromHsl((h + 25) % 360, ns, l * outK), fromHsl((h + 15) % 360, ns, l * d2K), fromHsl((h + 6) % 360, ns, l * d1K), base,
        fromHsl((h - 8 + 360) % 360, Math.min(1, ns * 0.90), l4), fromHsl((h - 12 + 360) % 360, Math.max(0.18, ns * 0.45), l5)];
    }
    if (s < 0.08) {
      const sOut = kind === 'metal' ? 0.14 : (l < 0.25 ? 0.05 : 0.10);
      const sD2 = kind === 'metal' ? 0.10 : (l < 0.25 ? 0.04 : 0.06);
      const sD1 = kind === 'metal' ? 0.07 : (l < 0.25 ? 0.03 : 0.04);
      return [fromHsl(235, sOut, l * outK), fromHsl(235, sD2, l * d2K), fromHsl(235, sD1, l * d1K), base,
        fromHsl(52, kind === 'metal' ? 0.08 : s * 0.6, l4), fromHsl(52, kind === 'metal' ? 0.04 : s * 0.4, l5)];
    }
    const shiftC = (h0, tgt, amt, maxDeg = 20) => {
      const d = ((tgt - h0 + 540) % 360) - 180;
      const step = Math.max(-maxDeg, Math.min(maxDeg, d * amt));
      return (h0 + step + 360) % 360;
    };
    if (l > 0.85 && c0 < 0.16) {
      const hSh = shiftC(h, 30, 0.25, 16);
      return [fromHsl(hSh, Math.min(0.32, c0 * 2.0 + 0.08), l * outK), fromHsl(hSh, Math.min(0.34, c0 * 2.1 + 0.08), l * d2K),
        fromHsl(hSh, Math.min(0.30, c0 * 1.9 + 0.06), l * d1K), base,
        fromHsl(shiftC(h, 50, 0.15, 12), Math.min(1, s * 0.80), l4), fromHsl(shiftC(h, 52, 0.22, 16), Math.min(1, s * 0.65), l5)];
    }
    const warmAmber = h >= 18 && h <= 72;
    const shScale = kind === 'metal' ? 1.25 : 1.0;
    const hOut = warmAmber ? Math.max(14, h - Math.min(24, ((h - 14) * 0.55 + 6) * shScale)) : shiftC(h, 245, 0.30 * shScale, kind === 'metal' ? 26 : 20);
    const hD2 = warmAmber ? Math.max(14, h - Math.min(18, ((h - 14) * 0.42 + 4) * shScale)) : shiftC(h, 245, 0.22 * shScale, kind === 'metal' ? 24 : 20);
    const hD1 = warmAmber ? Math.max(14, h - Math.min(12, ((h - 14) * 0.25 + 2) * shScale)) : shiftC(h, 245, 0.11 * shScale, kind === 'metal' ? 20 : 20);
    const effS = Math.min(s, Math.max(0.20, c0 * 1.45 + 0.14));
    const sOut = l < 0.25 ? Math.min(0.55, effS * 0.85) : Math.min(1, effS * 0.92 + 0.06);
    const sD2 = l < 0.25 ? Math.min(0.65, effS * 0.95) : Math.min(1, effS * 1.04);
    const sL1 = kind === 'metal' ? Math.min(1, s * 0.86) : Math.min(1, s * 0.96);
    const sL2 = kind === 'metal' ? Math.min(1, s * 0.58) : Math.min(1, s * 0.90);
    return [fromHsl(hOut, sOut, l * outK), fromHsl(hD2, sD2, l * d2K), fromHsl(hD1, effS, l * d1K), base,
      fromHsl(shiftC(h, 52, kind === 'metal' ? 0.14 : 0.09, kind === 'metal' ? 18 : 14), sL1, l4),
      fromHsl(shiftC(h, 52, kind === 'metal' ? 0.26 : 0.18, kind === 'metal' ? 22 : 18), sL2, l5)];
  }
  function shade(hexc, k) {
    const [h, s, l] = hsl(hexc);
    const nl = Math.max(0, Math.min(1, l * k));
    if (s < 0.08 || k === 1) return fromHsl(h, s, nl);
    const tgt = k < 1 ? (h >= 20 && h <= 72 ? 26 : 245) : 52;
    const d = ((tgt - h + 540) % 360) - 180;
    const maxDeg = k < 1 ? 12 : 10;
    const nh = (h + Math.max(-maxDeg, Math.min(maxDeg, d * Math.min(0.35, Math.abs(1 - k) * 0.5))) + 360) % 360;
    return fromHsl(nh, s, nl);
  }
  const _rot90 = new WeakMap();
  let _r90Cv = null, _r90Ctx = null;
  function rot90(src, q) {
    q = ((q % 4) + 4) % 4;
    if (q === 0) return src;
    let slots = _rot90.get(src);
    if (slots && slots[q]) return slots[q];
    const sw = src.width, sh = src.height;
    const dw = (q & 1) ? sh : sw, dh = (q & 1) ? sw : sh;
    if (!_r90Cv || _r90Cv.width < sw || _r90Cv.height < sh) {
      _r90Cv = canvas(Math.max(sw, _r90Cv ? _r90Cv.width : 0), Math.max(sh, _r90Cv ? _r90Cv.height : 0), true);
      _r90Ctx = _r90Cv.getContext('2d', { willReadFrequently: true });
    }
    _r90Ctx.clearRect(0, 0, sw, sh);
    _r90Ctx.drawImage(src, 0, 0);
    const out = canvas(dw, dh), sx = _r90Ctx.getImageData(0, 0, sw, sh).data;
    const ox = out.getContext('2d'), od = ox.createImageData(dw, dh), d = od.data;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const dx = q === 1 ? sh - 1 - y : q === 2 ? sw - 1 - x : y;
      const dy = q === 1 ? x : q === 2 ? sh - 1 - y : sw - 1 - x;
      const si = (y * sw + x) * 4, di = (dy * dw + dx) * 4;
      d[di] = sx[si]; d[di + 1] = sx[si + 1]; d[di + 2] = sx[si + 2]; d[di + 3] = sx[si + 3];
    }
    ox.putImageData(od, 0, 0);
    if (!slots) { slots = [src, null, null, null]; _rot90.set(src, slots); }
    slots[q] = out;
    return out;
  }
  return { hex, hash, bayer, canvas, hsl, fromHsl, ramp, shade, rot90 };
})();

// ===== Immediate-mode pixel painter for scene art (integer coordinates) =====
const _painters = new WeakMap();
function Painter(ctx) {
  const hit = _painters.get(ctx);
  if (hit) return hit;
  const P = {
    ctx,
    r(x, y, w, h, c) { if (w <= 0 || h <= 0) return; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    p(x, y, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); },
    hl(x, y, w, c) { P.r(x, y, w, 1, c); },
    vl(x, y, h, c) { P.r(x, y, 1, h, c); },
    ell(cx, cy, rx, ry, c) {
      if (rx <= 0 || ry <= 0) return;
      ctx.fillStyle = c; const y0 = Math.round(cy - ry), y1 = Math.round(cy + ry);
      for (let y = y0; y < y1; y++) { const dy = (y + 0.5 - cy) / ry; const hw = rx * Math.sqrt(Math.max(0, 1 - dy * dy)); const xa = Math.round(cx - hw), xb = Math.round(cx + hw); if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1); }
    },
    circ(cx, cy, r, c) { P.ell(cx, cy, r, r, c); },
    line(x0, y0, x1, y1, c) {
      ctx.fillStyle = c; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    // outlined, shaded box. cols: [outline, dark, base, light]
    box(x, y, w, h, cols, o = {}) {
      const [ol, dk, bs, lt] = cols; P.r(x, y, w, h, ol); P.r(x + 1, y + 1, w - 2, h - 2, bs);
      if (lt) { P.r(x + 1, y + 1, w - 2, 1, lt); if (!o.noSideHi) P.r(x + 1, y + 1, 1, h - 2, lt); }
      if (dk) { P.r(x + 1, y + h - 2, w - 2, 1, dk); if (!o.noSideHi) P.r(x + w - 2, y + 1, 1, h - 2, dk); }
      if (o.round && w >= 4 && h >= 4) { ctx.clearRect(x, y, 1, 1); ctx.clearRect(x + w - 1, y, 1, 1); ctx.clearRect(x, y + h - 1, 1, 1); ctx.clearRect(x + w - 1, y + h - 1, 1, 1); P.p(x + 1, y + 1, ol); P.p(x + w - 2, y + 1, ol); P.p(x + 1, y + h - 2, ol); P.p(x + w - 2, y + h - 2, ol); }
    },
    // rounded box without clearing (draws corners with given bg)
    rbox(x, y, w, h, cols) {
      if (w < 4 || h < 4) { P.r(x, y, w, h, cols[0]); return; }
      const [ol, dk, bs, lt] = cols; P.r(x + 1, y, w - 2, h, ol); P.r(x, y + 1, w, h - 2, ol); P.r(x + 1, y + 1, w - 2, h - 2, bs);
      if (lt) { P.r(x + 2, y + 1, w - 4, 1, lt); P.r(x + 1, y + 2, 1, h - 4, lt); P.p(x + 1, y + 1, lt); }
      if (dk) { P.r(x + 2, y + h - 2, w - 4, 1, dk); P.r(x + w - 2, y + 2, 1, h - 4, dk); P.p(x + w - 2, y + h - 2, dk); }
    },
    shadow(cx, cy, rx, ry, a = 0.22) { ctx.globalAlpha = a; P.ell(cx, cy, rx, ry, '#1a1020'); ctx.globalAlpha = 1; },
    // draw a string-map sprite: rows of chars, pal maps char->color
    map(x, y, rows, pal, sc = 1) {
      for (let j = 0; j < rows.length; j++) { const row = rows[j]; for (let i = 0; i < row.length; i++) { const ch = row[i]; const c = pal[ch]; if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x) + i * sc, Math.round(y) + j * sc, sc, sc); } } }
    },
  };
  _painters.set(ctx, P);
  return P;
}
