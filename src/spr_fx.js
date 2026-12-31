'use strict';
// ===== Shared monkey sprite cache: LRU + compose budget per frame =====
const SPR = (() => {
  const cache = new Map(), MAX = 640, lastBy = {}; let budget = 3, hits = 0, misses = 0;
  const q2 = (v) => Math.round((+v || 0) * 2) / 2;
  const q4 = (v) => Math.round((+v || 0) * 4) / 4;
  const qA = (a) => (a ? a.map((v, i) => (i < 2 ? q2(v) : v)) : null);
  const J = (a) => (a ? a.join(',') : '');
  function quant(p) {
    const qp = Object.assign({}, p, {
      s: p.s === undefined ? 1 : Math.round(p.s * 100) / 100, f: Math.round((+p.f || 0) * 50) / 50, bob: q2(p.bob), tail: q4(p.tail), open: q4(p.open), t: q4(p.t),
      hx: q2(p.hx), hy: q2(p.hy), hatLag: q2(p.hatLag), hatDx: q2(p.hatDx), sq: p.sq ? Math.sign(p.sq) : 0,
    });
    if (p.armL) qp.armL = qA(p.armL);
    if (p.armR) qp.armR = qA(p.armR);
    if (p.eyes) {
      const e = Object.assign({}, p.eyes);
      if (e.look) e.look = [Math.sign(e.look[0] || 0), Math.sign(e.look[1] || 0)];
      if (e.lid) e.lid = [q4(e.lid[0]), q4(e.lid[1])];
      qp.eyes = e;
    }
    return qp;
  }
  function key(p) {
    const e = p.eyes || {}, c = p.cloth || {}, cd = p.cDirt, bk = p.back ? 1 : 0;
    const hLag = c.hat ? (p.hatLag || 0) : 0, hDx = c.hat ? (p.hatDx || 0) : 0;
    const pt = c.hat === 'propeller' ? (p.t || 0) : 0;
    const em = bk ? '' : (e.mode || ''), el = bk ? '' : J(e.look), eld = bk ? '' : J(e.lid), eb = bk ? '' : (e.brow || ''), es = bk ? 0 : (e.noSkuf ? 1 : 0);
    const mo = bk ? '' : (p.mouth || ''), op = bk ? 0 : (p.open || 0), vi = bk ? 0 : (p.vis || 0);
    const fl = bk ? '000' : `${p.blush ? 1 : 0}${p.tear ? 1 : 0}${p.sweat ? 1 : 0}`, ns = bk ? 0 : (p.noStubble ? 1 : 0);
    const gl = bk ? '' : (c.glasses || '');
    return `${p.s}|${p.f}|${p.bob || 0}|${p.pose || ''}|${J(p.armL)}|${J(p.armR)}|${p.legs || ''}|${p.tail || 0}|${p.tailMood || ''}|${em}|${el}|${eld}|${eb}|${es}|${mo}|${op}|${vi}|${c.hat || ''}.${gl}.${c.top || ''}.${c.bottom || ''}.${c.neck || ''}.${c.feet || ''}|${p.dirt || 0}|${cd ? `${cd.hat || 0}.${cd.glasses || 0}.${cd.top || 0}.${cd.bottom || 0}.${cd.neck || 0}.${cd.feet || 0}` : 0}|${fl}|${pt}|${ns}|${p.age === undefined ? 1 : p.age}|${p.hx || 0}|${p.hy || 0}|${p.ear || 0}|${hLag}|${hDx}|${bk}|${p.wdir || 0}|${p.armOv ? 1 : 0}|${p.sq || 0}`;
  }
  function get(p, ch = 'main', force) {
    const qp = quant(p), k = key(qp); let e = cache.get(k);
    if (e) { hits++; cache.delete(k); cache.set(k, e); return (lastBy[ch] = e); }
    const last = lastBy[ch]; if (budget <= 0 && !force && last && last.s === qp.s && !!last.armOv === !!qp.armOv) return last;
    misses++; budget--; e = MONKEY.compose(qp); e.key = k; cache.set(k, e); while (cache.size > MAX) cache.delete(cache.keys().next().value);
    return (lastBy[ch] = e);
  }
  function mask(e) { if (!e.mask) { const d = e.cv.getContext('2d').getImageData(0, 0, e.w, e.h).data, m = new Uint8Array(e.w * e.h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 0 ? 1 : 0; e.mask = m; } return e.mask; }
  function hit(e, lx, ly) { const x = Math.floor(lx), y = Math.floor(ly); if (!e || x < 0 || y < 0 || x >= e.w || y >= e.h) return false; return mask(e)[y * e.w + x] === 1; }
  return { get, mask, hit, frame() { budget = 2; }, clear() { cache.clear(); for (const k in lastBy) delete lastBy[k]; }, stats: () => ({ hits, misses, rate: hits + misses ? hits / (hits + misses) : 0 }), resetStats: () => { hits = 0; misses = 0; } };
})();

// ===== Particles & tiny glyphs (shared) =====
const FX = (() => {
  function glyph(rows, pal, outline = '#3b2433') {
    const h = rows.length, w = rows[0].length, c = PX.canvas(w + 2, h + 2), P = Painter(c.getContext('2d'));
    if (outline) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rows[j][i] !== '.') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const ii = i + dx, jj = j + dy; if (ii < 0 || jj < 0 || ii >= w || jj >= h || rows[jj][ii] === '.') P.p(ii + 1, jj + 1, outline); }
    P.map(1, 1, rows, pal); return c;
  }
  const G = {
    heart: glyph(['.pp.pp.', 'pwppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], { p: '#ff5c8a', w: '#ffd0de' }),
    z: glyph(['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'], { z: '#ffffff' }, '#2c3266'),
    zS: glyph(['zzz', '.z.', 'zzz'], { z: '#ffffff' }, '#2c3266'),
    note: ['#ffd23a', '#7fe0ff', '#ff8ad0'].map((c) => glyph(['..nn.', '..n.n', '..n..', '..n..', 'nnn..', 'nnn..'], { n: c })),
    spark: glyph(['..y..', '..y..', 'yywyy', '..y..', '..y..'], { y: '#ffe066', w: '#ffffff' }, null),
    star: glyph(['..y..', '.ywy.', 'yyyyy', '.yyy.', '.y.y.'], { y: '#ffd23a', w: '#fff6b8' }),
    bub: [2, 3, 4].map((r) => { const c = PX.canvas(2 * r + 3, 2 * r + 3), x = c.getContext('2d'), P = Painter(x); x.globalAlpha = 0.35; P.circ(r + 1.5, r + 1.5, r, '#e8f6ff'); x.globalAlpha = 1; for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; P.p(r + 1.5 + Math.cos(t) * r - 0.5, r + 1.5 + Math.sin(t) * r - 0.5, '#8ccaf2'); } P.p(r, r - 1, '#ffffff'); return c; }),
  };
  const starC = new Map(), sparkC = new Map();
  const starG = (col) => {
    if (!col || col === '#ffd23a') return G.star;
    let g = starC.get(col); if (g) return g;
    g = glyph(['..y..', '.ywy.', 'yyyyy', '.yyy.', '.y.y.'], { y: col, w: '#ffffff' });
    starC.set(col, g); if (starC.size > 32) starC.delete(starC.keys().next().value);
    return g;
  };
  const sparkG = (col) => {
    if (!col || col === '#ffe066') return G.spark;
    let g = sparkC.get(col); if (g) return g;
    g = glyph(['..y..', '..y..', 'yywyy', '..y..', '..y..'], { y: col, w: '#ffffff' }, null);
    sparkC.set(col, g); if (sparkC.size > 32) sparkC.delete(sparkC.keys().next().value);
    return g;
  };
  const POP_FONT = {
    '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7], '4': [5, 5, 7, 1, 1],
    '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7],
    '+': [0, 2, 7, 2, 0], '-': [0, 0, 7, 0, 0], '−': [0, 0, 7, 0, 0], '×': [0, 5, 2, 5, 0], 'X': [0, 5, 2, 5, 0],
    '!': [2, 2, 2, 0, 2], '*': [5, 2, 7, 2, 5], '.': [0, 0, 0, 0, 2], '%': [5, 1, 2, 4, 5], ' ': [0, 0, 0, 0, 0],
  };
  function drawPopNum(P, str, cx, cy, col, out) {
    const s = String(str || '').toUpperCase();
    if (!s.length) return;
    const w = s.length * 4 - 1, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - 2);
    const oc = out || '#2a1628', fc = col || '#fff8e0';
    for (let i = 0; i < s.length; i++) {
      const g = POP_FONT[s[i]] || POP_FONT[' '];
      const gx = x0 + i * 4;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((g[r] >> (2 - c)) & 1) {
        const px = gx + c, py = y0 + r;
        P.p(px - 1, py, oc); P.p(px + 1, py, oc); P.p(px, py - 1, oc); P.p(px, py + 1, oc);
      }
    }
    for (let i = 0; i < s.length; i++) {
      const g = POP_FONT[s[i]] || POP_FONT[' '];
      const gx = x0 + i * 4;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((g[r] >> (2 - c)) & 1) P.p(gx + c, y0 + r, fc);
    }
  }
  const MAX_FX = 220;
  function make() {
    const list = [];
    const pool = [];
    for (let i = 0; i < MAX_FX; i++) pool.push({});
    function resetSlot(p, type, x, y, o) {
      p.type = type; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.g = 0; p.drag = 0; p.wob = 0;
      p.life = 1; p.age = 0; p.seed = Math.random() * 10; p.c = ''; p.d = '';
      p.r = 0; p.r0 = 0; p.r1 = 0; p.sy = 1; p.sz = 1; p.long = 0; p.alpha = 1; p.fadeIn = 0;
      p.layer = 0; p.floor = undefined; p.dead = 0; p.hit = null; p.img = null; p.fn = null;
      p.shape = ''; p.ambient = 0; p.txt = ''; p.len = 0; p.out = '';
      if (o) { for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) p[k] = o[k]; }
      return p;
    }
    function recycle(p) {
      p.img = null; p.fn = null; p.hit = null; p.dead = 0; p.txt = '';
      if (pool.length < MAX_FX) pool.push(p);
    }
    function spawn(type, x, y, o) {
      let p;
      if (list.length >= MAX_FX) {
        p = list[0];
        list[0] = list[list.length - 1];
        list.length--;
        p.img = null; p.fn = null; p.hit = null;
      } else {
        p = pool.pop() || {};
      }
      resetSlot(p, type, x, y, o);
      list.push(p);
      return p;
    }
    function update(dt, onFloor) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]; p.age += dt;
        if (p.age >= p.life || p.dead) {
          const last = list.pop();
          if (i < list.length) list[i] = last;
          recycle(p);
          continue;
        }
        p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
        p.x += p.vx * dt + (p.wob ? Math.sin(p.age * p.wob + p.seed) * 21 * dt : 0); p.y += p.vy * dt;
        if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; if (p.type === 'drop') { p.dead = 1; if (onFloor) onFloor(p); continue; } p.vy *= -0.35; p.vx *= 0.6; if (Math.abs(p.vy) < 14) { p.vy = 0; p.g = 0; p.vx *= 0.5; } }
        if (p.hit && p.hit(p)) { p.dead = 1; }
      }
    }
    function draw(ctx, P, layer) {
      for (const p of list) {
        if ((p.layer || 0) !== (layer || 0)) continue;
        const k = p.age / p.life; let a = p.type === 'popnum' ? (k > 0.75 ? (1 - k) / 0.25 : 1) : (k > 0.7 ? (1 - k) / 0.3 : 1); if (p.fadeIn && p.age < p.fadeIn) a *= p.age / p.fadeIn; ctx.globalAlpha = Math.max(0, Math.min(1, a * (p.alpha || 1)));
        const x = Math.round(p.x), y = Math.round(p.y);
        switch (p.type) {
          case 'heart': ctx.drawImage(G.heart, x - 4, y - 4); break;
          case 'z': { const zg = k < 0.3 ? G.zS : G.z; ctx.drawImage(zg, x - (zg.width >> 1), y - (zg.height >> 1)); break; }
          case 'note': ctx.drawImage(G.note[p.c | 0] || G.note[0], x - 3, y - 4); break;
          case 'spark': if ((Math.floor(p.age * 14 + p.seed) % 3) !== 0) ctx.drawImage(sparkG(p.c), x - 3, y - 3); break;
          case 'star': ctx.drawImage(starG(p.c), x - 3, y - 3); break;
          case 'crumb': P.r(x, y, p.sz || 1, p.sz || 1, p.c); break;
          case 'drop': P.p(x, y - 1, '#e8f8ff'); P.p(x, y, p.c || '#6cc0f4'); if (p.long) P.p(x, y - 2, '#bfe6ff'); break;
          case 'bubble': { const bi = Math.max(0, Math.min(2, p.r | 0)); ctx.drawImage(G.bub[bi], x - bi - 2, y - bi - 2); break; }
          case 'confetti': { const f4 = Math.floor(p.age * 11 + p.seed) & 3; if (f4 === 0) P.r(x, y, 2, 1, p.c); else if (f4 === 1) { P.p(x, y, p.c); P.p(x + 1, y + 1, p.c); } else if (f4 === 2) P.r(x, y, 1, 2, p.c); else P.p(x, y, '#ffffff'); break; }
          case 'puff': P.circ(x, y, (p.r0 || 2) + k * ((p.r1 || 6) - (p.r0 || 2)), p.c || '#ffffff'); break;
          case 'ring': {
            const r = (p.r0 || 2) + k * ((p.r1 || 10) - (p.r0 || 2)), col = p.c || '#ffffff', sy = p.sy || 1;
            if (Math.abs(sy - 1) < 0.01) {
              const ir = Math.max(1, Math.round(r));
              let cx = 0, cy = ir, d = 1 - ir;
              const pts = (px, py) => {
                P.p(x + px, y + py, col); if (px) P.p(x - px, y + py, col);
                if (py) { P.p(x + px, y - py, col); if (px) P.p(x - px, y - py, col); }
                if (px !== py) {
                  P.p(x + py, y + px, col); if (py) P.p(x - py, y + px, col);
                  if (px) { P.p(x + py, y - px, col); if (py) P.p(x - py, y - px, col); }
                }
              };
              while (cx <= cy) {
                pts(cx, cy);
                if (d < 0) d += 2 * cx + 3;
                else { d += 2 * (cx - cy) + 5; cy--; }
                cx++;
              }
            } else {
              const steps = Math.max(16, Math.min(240, Math.ceil(Math.PI * 2 * Math.max(r, r * sy))));
              let lx = -9999, ly = -9999, fx0 = -9999, fy0 = -9999;
              for (let q = 0; q < steps; q++) {
                const t = q / steps * Math.PI * 2, ix = Math.round(x + Math.cos(t) * r), iy = Math.round(y + Math.sin(t) * r * sy);
                if (q === 0) { fx0 = ix; fy0 = iy; }
                if ((ix !== lx || iy !== ly) && (q < steps - 1 || ix !== fx0 || iy !== fy0)) { P.p(ix, iy, col); lx = ix; ly = iy; }
              }
            }
            break;
          }
          case 'leaf': P.r(x, y, 2, 1, p.c || '#4f9a4a'); P.p(x + 1, y + 1, '#2f6a32'); break;
          case 'streak': { const l = p.len || 0.045; P.line(x, y, x - Math.round(p.vx * l), y - Math.round(p.vy * l), p.c || '#ffffff'); break; }
          case 'popnum': { const rise = k < 0.25 ? Math.round(-6 * (1 - Math.pow(1 - k / 0.25, 2))) : -6; drawPopNum(P, p.txt, x, y + rise, p.c, p.out); break; }
          case 'img': ctx.drawImage(p.img, Math.round(x - p.img.width / 2), Math.round(y - p.img.height / 2)); break;
          case 'fn': p.fn(ctx, P, p, x, y, k); break; // a one-off drawer (gags: the falling pot lid, a paper plane…)
          case 'cloth': {
            const q = Math.floor(p.age * 9 + p.seed) & 3, c = p.c, d = p.d;
            if (p.shape === 'pants') {
              if (q === 0) { P.r(x - 3, y - 2, 6, 2, c); P.r(x - 3, y, 2, 3, c); P.r(x + 1, y, 2, 3, c); P.p(x - 3, y + 2, d); P.p(x + 1, y + 2, d); }
              else if (q === 1) { P.r(x - 2, y - 3, 5, 2, c); P.r(x - 2, y - 1, 2, 3, d); P.r(x + 1, y - 1, 2, 3, c); }
              else if (q === 2) { P.r(x - 3, y, 6, 2, c); P.r(x - 3, y - 3, 2, 3, c); P.r(x + 1, y - 3, 2, 3, c); P.p(x - 3, y - 3, d); P.p(x + 1, y - 3, d); }
              else { P.r(x - 3, y - 2, 2, 5, c); P.r(x - 1, y - 2, 3, 2, d); P.r(x - 1, y + 1, 3, 2, c); }
            } else if (p.shape === 'sock') {
              if (q === 0) { P.r(x - 1, y - 3, 2, 4, c); P.r(x - 1, y + 1, 4, 2, c); P.p(x - 1, y + 1, d); P.p(x + 2, y + 1, d); P.r(x - 1, y - 3, 2, 1, d); }
              else if (q === 1) { P.r(x - 3, y - 1, 4, 2, c); P.r(x + 1, y - 3, 2, 4, c); P.p(x - 3, y - 1, d); P.p(x + 1, y - 3, d); }
              else if (q === 2) { P.r(x - 1, y - 1, 2, 4, c); P.r(x - 3, y - 3, 4, 2, c); P.p(x - 3, y - 3, d); P.p(x, y + 2, d); }
              else { P.r(x - 1, y - 1, 4, 2, c); P.r(x - 3, y - 1, 2, 4, c); P.p(x + 2, y - 1, d); P.p(x - 3, y + 2, d); }
            } else {
              if (q === 0) { P.r(x - 3, y - 2, 6, 4, c); P.r(x - 4, y - 2, 1, 2, d); P.r(x + 3, y - 2, 1, 2, d); P.r(x - 1, y - 2, 2, 1, d); P.r(x - 3, y + 1, 6, 1, d); }
              else if (q === 1) { P.r(x - 2, y - 3, 4, 5, c); P.r(x - 2, y - 4, 1, 1, d); P.r(x + 1, y - 4, 1, 1, d); P.r(x - 2, y + 1, 4, 1, d); }
              else if (q === 2) { P.r(x - 3, y - 2, 6, 4, c); P.r(x - 4, y, 1, 2, d); P.r(x + 3, y, 1, 2, d); P.r(x - 1, y + 1, 2, 1, d); P.r(x - 3, y - 2, 6, 1, d); }
              else { P.r(x - 2, y - 2, 4, 5, c); P.r(x - 2, y + 3, 1, 1, d); P.r(x + 1, y + 3, 1, 1, d); P.r(x - 2, y - 2, 4, 1, d); }
            }
            break;
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    return { list, spawn, update, draw, clear() { for (let i = 0; i < list.length; i++) recycle(list[i]); list.length = 0; } };
  }
  return { make, G, glyph };
})();
