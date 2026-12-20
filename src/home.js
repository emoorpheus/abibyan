'use strict';
// ===== Shared monkey sprite cache: LRU + compose budget per frame =====
const SPR = (() => {
  const cache = new Map(), MAX = 420, lastBy = {}; let budget = 3, hits = 0, misses = 0;
  const q2 = (v) => Math.round((+v || 0) * 2) / 2;
  const q4 = (v) => Math.round((+v || 0) * 4) / 4;
  const qA = (a) => (a ? a.map((v, i) => (i < 2 ? q2(v) : v)) : null);
  const J = (a) => (a ? a.join(',') : '');
  function quant(p) {
    const qp = Object.assign({}, p, {
      s: p.s === undefined ? 1 : Math.round(p.s * 100) / 100, f: Math.round((+p.f || 0) * 50) / 50, bob: q2(p.bob), tail: q4(p.tail), open: q4(p.open), t: q4(p.t),
      hx: q2(p.hx), hy: q2(p.hy), hatLag: q2(p.hatLag), hatDx: q2(p.hatDx),
    });
    if (p.armL) qp.armL = qA(p.armL);
    if (p.armR) qp.armR = qA(p.armR);
    return qp;
  }
  function key(p) {
    const e = p.eyes || {}, c = p.cloth || {}, cd = p.cDirt;
    return `${p.s}|${p.f}|${p.bob || 0}|${p.pose || ''}|${J(p.armL)}|${J(p.armR)}|${p.legs || ''}|${p.tail || 0}|${p.tailMood || ''}|${e.mode || ''}|${J(e.look)}|${J(e.lid)}|${e.brow || ''}|${e.noSkuf ? 1 : 0}|${p.mouth || ''}|${p.open || 0}|${p.vis || 0}|${c.hat || ''}.${c.glasses || ''}.${c.top || ''}.${c.bottom || ''}.${c.neck || ''}.${c.feet || ''}|${p.dirt || 0}|${cd ? `${cd.hat || 0}.${cd.glasses || 0}.${cd.top || 0}.${cd.bottom || 0}.${cd.neck || 0}.${cd.feet || 0}` : 0}|${p.blush ? 1 : 0}${p.tear ? 1 : 0}${p.sweat ? 1 : 0}|${p.t || 0}|${p.noStubble ? 1 : 0}|${p.age === undefined ? 1 : p.age}|${p.hx || 0}|${p.hy || 0}|${p.ear || 0}|${p.hatLag || 0}|${p.hatDx || 0}|${p.back ? 1 : 0}|${p.wdir || 0}|${p.armOv ? 1 : 0}`;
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
  function make() {
    const list = [];
    function spawn(type, x, y, o) { const p = Object.assign({ type, x, y, vx: 0, vy: 0, g: 0, life: 1, age: 0, seed: Math.random() * 10 }, o); list.push(p); if (list.length > 300) list.shift(); return p; }
    function update(dt, onFloor) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]; p.age += dt; if (p.age >= p.life || p.dead) { list.splice(i, 1); continue; }
        p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
        p.x += p.vx * dt + (p.wob ? Math.sin(p.age * p.wob + p.seed) * 21 * dt : 0); p.y += p.vy * dt;
        if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; if (p.type === 'drop') { p.dead = 1; if (onFloor) onFloor(p); continue; } p.vy *= -0.35; p.vx *= 0.6; if (Math.abs(p.vy) < 14) { p.vy = 0; p.g = 0; p.vx *= 0.5; } }
        if (p.hit && p.hit(p)) { p.dead = 1; }
      }
    }
    function draw(ctx, P, layer) {
      for (const p of list) {
        if ((p.layer || 0) !== (layer || 0)) continue;
        const k = p.age / p.life; let a = k > 0.7 ? (1 - k) / 0.3 : 1; if (p.fadeIn && p.age < p.fadeIn) a *= p.age / p.fadeIn; ctx.globalAlpha = Math.max(0, Math.min(1, a * (p.alpha || 1)));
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
    return { list, spawn, update, draw, clear() { list.length = 0; } };
  }
  return { make, G, glyph };
})();

// ===== Home scene: rooms, the plush monkey and all care interactions =====
const HOME = (() => {
  const RW = ROOMS.RW, RH = ROOMS.RH, GY = ROOMS.GROUND, SC = 1.2, MX = 90;
  const rest = { x: MX, y: GY }; // Round 10 #4: where he stands — a tap on the floor sends him there; a new room puts him back in the middle
  const WALK = { x0: 12, x1: 168, y0: 236, y1: 304 };
  const S = () => GAME.S, L = DATA.LINES, IDS = DATA.ROOMS.map((r) => r.id);
  const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), q3 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 3) / 3;
  const off = PX.canvas(RW, RH), oc = off.getContext('2d'), ocP = Painter(oc); let P = ocP;
  const snapC = PX.canvas(RW, RH), snapX = snapC.getContext('2d');
  const indoorC = PX.canvas(RW, RH), indoorX = indoorC.getContext('2d'), inP = Painter(indoorX);
  const darkC = PX.canvas(RW, RH), darkX = darkC.getContext('2d');
  function ensureOffH(h) {
    if (off.height !== h) {
      off.height = h;
      snapC.height = h;
      indoorC.height = h;
      darkC.height = h;
      oc.imageSmoothingEnabled = false;
      snapX.imageSmoothingEnabled = false;
      indoorX.imageSmoothingEnabled = false;
      darkX.imageSmoothingEnabled = false;
    }
  }
  let cvRef = null;
  const getCv = () => cvRef || (cvRef = (typeof document !== 'undefined' ? document.getElementById('cv') : (typeof cv !== 'undefined' ? cv : null)));
  const safeTop = () => {
    const curCv = getCv();
    const curH = (curCv && curCv.height) || RH;
    if (curH <= RH) return 0;
    const u = (typeof APP !== 'undefined' && APP.lay && APP.lay.u) || (402 / 180);
    const saT = (typeof APP !== 'undefined' && APP.lay && APP.lay.saTopPx) || 62;
    return Math.max(28, Math.ceil((saT + 2) / u));
  };
  const topY = () => {
    const curCv = getCv();
    const curH = (curCv && curCv.height) || RH;
    const extraH = Math.max(0, curH - RH);
    if (extraH <= 0) return 0;
    // 2 compact enlarged HUD rows (y=64..156px) -> room starts cleanly right below at 70 logical px (156.3 CSS px)
    return Math.min(extraH, Math.max(70, safeTop() + 41));
  };
  const curHeaderY = () => {
    const ty = topY();
    if (ty <= 0) return 0;
    if (typeof DASHA !== 'undefined' && DASHA.giftOn && DASHA.giftOn()) return safeTop();
    return Math.max(safeTop(), ty - Math.round(camY));
  };
  function drawTopPanel(c, hdrH) {
    if (hdrH <= 0) return;
    const th = curRoomTheme();
    c.fillStyle = th.hdr;
    c.fillRect(0, 0, RW, hdrH);
    if (hdrH >= 3) {
      c.fillStyle = 'rgba(' + th.rgb + ',.5)';
      c.fillRect(0, hdrH - 1, RW, 1);
    }
  }
  const fx = FX.make();
  let t = 0, room = 'zal', trans = null, camY = 0, camT = 0, preview = false, tvOn = true, tryCloth = null, flash = 0, tailPh = 0;
  let tool = null, press = null, taps = [], timers = [], foam = [], falling = [], showerSt = null, shDrops = [], shSplashes = [], shSteam = [], shBubbles = [], watering = null, lastSay = 0, hoverPt = null, bubbleOn = false, portraitC = new Map(), balCeilC = null;
  const mic = { on: false, rec: false, pb: null, pbT: 0, quiet: 0 };
  const tree = [false, false, false, false, false];
  const mk = { x: MX, y: GY, jy: 0, vy: 0, act: null, face: null, blinkT: 2.5, blink: 0, look: null, lookUntil: 0, glance: null, glanceT: 3, talk: null, eat: null, scrub: 0, dizzy: 0, fearT: 0, fearFxT: 0, fearX: MX, fearY: GY - 20, sp: null, x0: 0, y0: 0, nextIdle: 5, nextTalk: 18, petCD: 0, tickleCD: 0, zT: 0, snoreT: 1.5, flyT: 3, sleepyCD: 0, sx: 1, sy: 1, vsx: 0, vsy: 0, rot: 0, vrot: 0, walkY: 0, walkRot: 0, petTail: 0, hatLag: 0, hatV: 0, hatDx: 0, ear: 0, earT: 2.6, hy: 0 };
  const later = (d, fn) => timers.push({ at: t + d, fn });
  const FOODC = { milk: '#ffffff', puree: '#ffb04a', banana: '#f4d03a', apple: '#e8453c', salad: '#6cc24a', porridge: '#efe0b8', roast: '#c86832', watermelon: '#ef5a6a', coffee: '#8a5a32', icecream: '#fff4e2', kvass: '#c08a3a', doshirak: '#f2c14e', pelmeni: '#f4ead0', shawarma: '#d8a060', burger: '#c8803a', cake: '#ff9ab8', energy: '#59c1ff', tea: '#a8d868', potion: '#c77dff' };
  const kgStr = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');

  // ---------- actions ----------
  const ACTS = {
    wave: { dur: 1.6, pose: (k, p) => { if (k < 0.14) { p.pose = 'idle'; p.hy = 1; p.armR = [20, -24]; return; } p.pose = 'wave'; const w = Math.sin((k - 0.14) * Math.PI * 7); p.armR = [Math.round(24 + w * 3), Math.round(-83 + w * 4)]; p.ear = 1; p.eyes.mode = 'happy'; p.eyes.brow = 'up'; p.mouth = 'smile'; } },
    scratch: { dur: 1.6, pose: (k, p) => { p.pose = 'scratch'; const ph = k * Math.PI * 8; p.armR = [Math.round(10 + Math.cos(ph) * 2), Math.round(-83 + Math.sin(ph) * 2), 1]; p.ear = 2; p.hy = 1; p.eyes.look = [-1, -1]; p.mouth = 'flat'; } },
    think: { dur: 1.9, pose: (k, p) => {
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.look = [0, 0]; return; }
      if (k < 0.78) {
        p.pose = 'think'; p.eyes.look = [1, -1]; p.eyes.brow = 'brow'; p.mouth = 'flat';
        const tap = Math.sin(k * Math.PI * 6); p.armR = [Math.round(12 + tap), Math.round(-56 + Math.abs(tap) * 2), 1];
        p.ear = tap > 0.4 ? 1 : 0; p.hy = k > 0.48 && k < 0.68 ? 1 : 0;
      } else { p.pose = 'idle'; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.hy = -1; p.ear = 1; }
    } },
    shrug: { dur: 1.2, pose: (k, p) => { if (k < 0.12) { p.hy = 1; p.ear = -1; return; } p.pose = k < 0.88 ? 'shrug' : 'idle'; p.hy = k < 0.88 ? -1 : 0; p.eyes.brow = 'up'; p.mouth = 'flat'; } },
    look: { dur: 2.4, pose: (k, p) => {
      if (k < 0.1) { p.hy = 1; return; }
      if (k < 0.38) { p.eyes.look = [-1, 0]; p.hx = -1; p.ear = 2; }
      else if (k < 0.48) { p.eyes.mode = 'half'; p.hx = 0; p.ear = 0; }
      else if (k < 0.78) { p.eyes.look = [1, 0]; p.hx = 1; p.ear = -2; }
      else { p.eyes.look = [0, 0]; p.hx = 0; p.ear = 1; p.mouth = 'smile'; }
    } },
    yawn: { dur: 1.9, start: () => AUDIO.play('yawn'), pose: (k, p) => { if (k < 0.12) { p.hy = 1; p.ear = -1; return; } p.pose = k < 0.86 ? 'up' : 'idle'; p.hy = k < 0.86 ? -1 : 1; p.mouth = 'open'; p.open = q3(Math.sin(Math.max(0, (k - 0.1) / 0.8) * Math.PI) * 1.2); p.eyes.mode = 'closed'; } },
    belly: { dur: 1.7, pose: (k, p) => { p.pose = 'belly'; const ph = k * Math.PI * 6, cx = Math.cos(ph) * 2, cy = Math.sin(ph) * 2.5; p.armL = [Math.round(-9 + cx), Math.round(-28 + cy), 1]; p.armR = [Math.round(9 - cx), Math.round(-28 - cy), 1]; p.hx = Math.round(Math.sin(ph * 0.5)); p.eyes.mode = 'happy'; p.mouth = 'smile'; } },
    rub: { dur: 2.4, pose: (k, p) => { p.pose = 'belly'; const ph = k * Math.PI * 5, cx = Math.cos(ph) * 2, cy = Math.sin(ph) * 2.5; p.armL = [Math.round(-8 + cx), Math.round(-29 + cy), 1]; p.armR = [Math.round(8 - cx), Math.round(-29 - cy), 1]; p.hx = Math.round(Math.sin(ph * 0.5)); p.eyes.mode = 'closed'; p.mouth = 'smile'; } },
    hop: { dur: 0.9, start: () => { hop(150); if (Math.random() < 0.6) AUDIO.play('happy'); }, pose: (k, p) => { if (mk.jy < -2) { p.pose = 'up'; p.legs = 'tuck'; p.ear = 1; } p.eyes.mode = 'happy'; p.mouth = 'laugh'; } },
    // Round 9 #3: on the rug — his own jig: a giggle and a little tune, hops from foot to foot, brown fluff off the rug on every landing,
    // notes popping just over HIS head (by his height), «та-да» with both arms up at the end
    jig: { dur: 3.3, fast: 1, start: (a) => { a.beat = -1; a.air = false; AUDIO.play('giggle'); AUDIO.play('jig'); },
      tick: (a) => {
        const b = Math.floor(a.t * 3.6), R = ZAL.RUG, pal = ZAL.RUG_PAL;
        if (b !== a.beat && a.t < 2.9) { a.beat = b; if (b % 2 === 0) hop(110); fx.spawn('note', mk.x + rnd(-12, 12), headTop() - rnd(6, 18), { vy: -18, vx: rnd(-10, 10), life: 1.1, wob: 4, c: b % 3 }); }
        if (mk.jy < -1) a.air = true; else if (a.air) { a.air = false; for (let i = 0; i < 3; i++) fx.spawn('puff', Math.max(R[0] + 6, Math.min(R[0] + R[2] - 6, mk.x + rnd(-10, 10))), Math.min(R[1] + R[3] - 6, mk.y + rnd(-3, 3)), { vx: rnd(-18, 18), vy: rnd(-14, -4), life: 0.6, r0: 1, r1: 3, c: pal[4 + (i % 3)] }); }
      },
      end: () => AUDIO.play('tada'),
      pose: (k, p, a) => {
        if (a.t >= 2.9) { p.pose = 'up'; p.legs = 'stand'; p.ear = 1; }
        else {
          const ph = a.t * 3.6, b = Math.floor(ph) % 4, sub = ph - Math.floor(ph);
          p.pose = b % 2 ? 'hips' : (sub > 0.72 ? 'up' : 'shrug');
          p.legs = b % 2 ? 'spread' : 'stand';
          p.hx = b === 1 ? 2 : b === 3 ? -2 : 0;
          p.hy = sub < 0.3 ? 1 : 0; p.ear = b % 2 ? 1 : -1;
        }
        p.eyes.mode = 'happy'; p.mouth = 'laugh';
      } },
    dance: { dur: 3.4, fast: 1, start: (a) => { a.beat = -1; if (!a.noMoment && (!FRIENDS.partyKind || FRIENDS.partyKind() !== 'dasha')) ALBUM.moment('dance', { title: 'Первый танец', delay: 1.3, room }); }, tick: (a) => { const b = Math.floor(a.t * 3.5); if (b !== a.beat) { a.beat = b; if (b % 2 === 0) hop(95); fx.spawn('note', mk.x + rnd(-26, 26), mk.y - rnd(70, 100), { vy: -16, life: 1.3, wob: 4, c: b % 3 }); } }, pose: (k, p, a) => {
      const ph = a.t * 3.5, b = Math.floor(ph) % 4, sub = ph - Math.floor(ph);
      p.pose = ['up', 'hips', 'shrug', 'hips'][b]; p.legs = b % 2 ? 'spread' : 'stand';
      p.hx = Math.round(Math.sin(ph * Math.PI) * 1.5); p.hy = sub < 0.25 ? 1 : 0; p.ear = b % 2 ? 1 : -1;
      p.eyes.mode = 'happy'; p.mouth = 'laugh';
    } },
    stretch: { dur: 2.2, start: () => AUDIO.play('yawn'),
      tick: (a) => { if (a.t > 1.75 && !a.exhaled) { a.exhaled = 1; fx.spawn('puff', mk.x + 6, headTop() + 16, { vx: 5, vy: -12, r0: 1.5, r1: 4, life: 0.7, c: '#eef6ff', alpha: 0.5 }); } },
      pose: (k, p) => {
        if (k < 0.22) { // sleepy half-lid eye rub
          const rub = Math.sin(k * Math.PI * 12);
          p.eyes.mode = 'half'; p.mouth = 'o'; p.open = 0.25; p.hy = 1; p.ear = -1;
          p.armL = [-16, -24]; p.armR = [Math.round(8 + rub * 3), -76, 1];
        } else if (k < 0.78) { // arched overhead stretch with gentle tremble
          const u = (k - 0.22) / 0.56, tr = Math.round(Math.sin(k * 42) * (u > 0.3 && u < 0.85 ? 1 : 0));
          p.pose = 'up'; p.armL = [-22 + tr, Math.round(-88 - Math.sin(u * Math.PI) * 14)]; p.armR = [22 - tr, Math.round(-88 - Math.sin(u * Math.PI) * 14)];
          p.hy = -2; p.ear = 1; p.eyes.mode = 'closed'; p.mouth = 'open'; p.open = q3(Math.sin(u * Math.PI) * 1.15);
        } else { // exhale settle
          p.pose = 'idle'; p.hy = 1; p.ear = 0; p.eyes.mode = 'happy'; p.mouth = 'smile';
          const u = (k - 0.78) / 0.22; p.armL = [-18, Math.round(-48 + 30 * u)]; p.armR = [18, Math.round(-48 + 30 * u)];
        }
      } },
    twirl: { dur: 1.15, fast: 1,
      start: () => { AUDIO.play('star'); squish(1.08, 0.90); },
      tick: (a, dt) => {
        if (a.t > 0.16 && !a.jumped) { a.jumped = 1; hop(115); fx.spawn('ring', mk.x, mk.y - 36, { r0: 6, r1: 30, life: 0.45, c: '#ffe88a', sy: 0.38 }); }
        if (a.t > 0.2 && a.t < 0.85) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.05) { a.fxAcc -= 0.05; fx.spawn('spark', mk.x + rnd(-22, 22), mk.y - rnd(20, 82), { vy: -14, life: 0.55 }); } }
      },
      pose: (k, p) => {
        if (k < 0.16) { p.legs = 'tuck'; p.hy = 1; p.ear = -1; p.armL = [-20, -24]; p.armR = [20, -24]; }
        else if (k < 0.34) { p.pose = 'hips'; p.hx = 2; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'smile'; }
        else if (k < 0.66) { p.back = 1; p.pose = 'up'; p.legs = 'spread'; p.hx = k < 0.50 ? 1 : -1; p.ear = 1; }
        else if (k < 0.82) { p.pose = 'up'; p.hx = -2; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'laugh'; }
        else { p.pose = 'wave'; p.hx = 0; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; }
      } },
    shy: { dur: 1.3, pose: (k, p) => {
      p.blush = 1;
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.mode = 'wide'; p.mouth = 'o'; return; }
      p.pose = 'cover'; p.ear = k > 0.78 ? 0 : -1; p.hx = Math.round(Math.sin(k * Math.PI * 4) * 1.4);
      p.eyes.mode = k > 0.68 ? 'half' : 'closed'; p.mouth = 'smile';
    } },
    massage: {
      dur: 4.5,
      keep: true,
      start: () => { face('happy', 'smile', 4.5, { blush: 1 }); },
      pose: (k, p) => {
        p.pose = 'belly';
        p.legs = 'tuck';
        p.eyes = { mode: 'happy' };
        p.mouth = 'smile';
        p.blush = 1;
        p.hx = Math.round(Math.sin(k * Math.PI * 6) * 3) / 2;
      }
    },
    sad: { dur: 1.9, pose: (k, p) => {
      p.mouth = 'frown'; p.eyes.look = [0, 1]; p.eyes.brow = 'sad'; p.ear = -1; p.tear = 1;
      if (k < 0.25) { p.hy = 1; p.armL = [-17, -14]; p.armR = [17, -14]; }
      else if (k < 0.75) { p.hy = 2; p.hx = Math.round(Math.sin(k * Math.PI * 8) * 0.8); p.armL = [-16, -12]; p.armR = [16, -12]; }
      else { p.hy = 1; p.mouth = 'flat'; }
    } },
    shake: { dur: 1.05, wig: 2,
      start: (a) => { a.sprayed = 0; squish(1.12, 0.88); AUDIO.play('splash'); },
      tick: (a) => {
        if (a.t > 0.16 && a.sprayed < 3 && a.t >= 0.16 + a.sprayed * 0.18) {
          a.sprayed++;
          for (let i = 0; i < 10; i++) {
            const ang = rnd(0, Math.PI * 2);
            fx.spawn('drop', mk.x + Math.cos(ang) * 15, mk.y - 52 + Math.sin(ang) * 24, { vx: Math.cos(ang) * rnd(55, 118), vy: Math.sin(ang) * 58 - 46, g: 390, life: 0.95, floor: GY + rnd(-6, 4) });
          }
        }
        if (a.t > 0.78 && !a.fluffed) { a.fluffed = 1; squish(0.92, 1.12); fx.spawn('spark', mk.x - 16, mk.y - 68, { vy: -12, life: 0.55 }); fx.spawn('spark', mk.x + 16, mk.y - 62, { vy: -14, life: 0.55 }); }
      },
      pose: (k, p) => {
        if (k < 0.15) { p.legs = 'tuck'; p.hy = 2; p.ear = -2; p.eyes.mode = 'closed'; p.mouth = 'flat'; p.armL = [-14, -22]; p.armR = [14, -22]; }
        else if (k < 0.76) {
          const ph = Math.sin(k * Math.PI * 16);
          p.hx = Math.round(ph * 3); p.ear = ph > 0 ? 2 : -2; p.eyes.mode = 'closed'; p.mouth = 'wavy';
          p.armL = [-24 + Math.round(ph * 4), -48]; p.armR = [24 + Math.round(ph * 4), -48];
        } else {
          p.hx = 0; p.ear = 1; p.hy = -1; p.eyes.mode = 'happy'; p.mouth = 'smile';
          p.armL = [-20, -28]; p.armR = [20, -28];
        }
      } },
    tickle: { dur: 0.9, wig: 1, pose: (k, p) => {
      const f4 = Math.floor(k * 12) & 3, sq = Math.sin(k * Math.PI * 10);
      p.pose = 'belly'; p.armL = [Math.round(-10 + sq * 3), [-33, -29, -27, -31][f4], 1]; p.armR = [Math.round(10 - sq * 3), [-27, -31, -33, -29][f4], 1];
      p.hx = [0, 2, 0, -2][f4]; p.ear = [1, 2, -1, 0][f4]; p.eyes.mode = f4 === 1 ? 'closed' : 'happy'; p.mouth = 'laugh'; p.open = f4 & 1 ? 0.67 : 0.34; p.blush = 1;
    } },
    pose: { dur: 1.4, start: (a) => { a.v = pick(['wave', 'hips', 'up', 'shrug', 'belly']); }, pose: (k, p, a) => {
      if (k < 0.14) { p.legs = 'tuck'; p.hy = 1; p.ear = -1; return; }
      p.pose = k > 0.86 ? 'idle' : a.v; p.hy = k < 0.28 ? -1 : 0; p.ear = 1; p.eyes.mode = a.v === 'belly' || k > 0.78 ? 'happy' : 'open'; p.mouth = k > 0.86 ? 'smile' : 'laugh';
    } },
    tv: { dur: 3.2, pose: (k, p) => {
      p.eyes.look = [1, k > 0.25 && k < 0.4 ? -1 : 0]; p.hx = k > 0.45 && k < 0.72 ? 1 : 0;
      if (k > 0.48 && k < 0.74) { p.eyes.mode = 'happy'; p.mouth = 'laugh'; p.hy = -1; p.ear = 1; p.armL = [-19, -22]; p.armR = [19, -22]; }
      else { p.mouth = k > 0.74 ? 'smile' : 'o'; p.open = k > 0.74 ? 0 : 0.2; }
    } },
    mirror: { dur: 1.6, pose: (k, p) => {
      if (k < 0.15) { p.hy = 1; p.eyes.look = [1, 0]; return; }
      p.pose = 'hips'; p.hx = k < 0.55 ? -1 : k < 0.85 ? 1 : 0; p.ear = k > 0.5 ? 1 : 0;
      p.eyes.look = [1, -1]; p.eyes.mode = k > 0.72 ? 'happy' : 'open'; p.mouth = k > 0.72 ? 'laugh' : 'smile'; p.blush = 1;
    } },
    wow: { dur: 1.2, pose: (k, p) => {
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.mode = 'open'; return; }
      p.pose = k < 0.82 ? 'up' : 'idle'; p.ear = 1; p.hy = k < 0.3 ? -1 : 0;
      p.eyes.mode = k > 0.72 ? 'happy' : 'wide'; p.mouth = k > 0.82 ? 'smile' : 'laugh';
    } },
    sway: { dur: 2.5, fast: 1, pose: (k, p) => { const w = Math.sin(k * Math.PI * 4); p.hx = Math.round(w * 2); p.legs = w > 0.35 ? 'walkR' : w < -0.35 ? 'walkL' : 'stand'; p.armL = [Math.round(-19 - w * 3), Math.round(-19 - w * 7)]; p.armR = [Math.round(19 - w * 3), Math.round(-19 + w * 7)]; p.bob = Math.abs(w) < 0.3 ? -1 : 0; p.eyes.mode = 'happy'; p.mouth = 'smile'; } },
    peek: { dur: 2.2, pose: (k, p) => { const side = k < 0.5 ? -1 : 1, sw = Math.sin(Math.min(1, (k % 0.5) / 0.5) * Math.PI); p.hx = Math.round(side * 2 * sw); p.ear = side > 0 ? -2 : 2; p.eyes.look = [side, 0]; p.eyes.brow = 'brow'; p.armL = side < 0 ? [-22, Math.round(-15 - 29 * sw)] : [-17, -15]; p.armR = side > 0 ? [22, Math.round(-15 - 29 * sw)] : [17, -15]; p.mouth = 'o'; p.open = 0.2; } },
    whine: { dur: 1.5, pose: (k, p) => { const u = k / 0.84, damp = u < 1 ? Math.sin(u * Math.PI * 5) * (1 - u * 0.4) : 0; p.hx = k < 0.84 ? Math.round(damp * 3.2) : 0; p.hy = k < 0.84 ? 1 : 0; p.ear = -1; p.eyes.mode = 'closed'; p.eyes.brow = 'angry'; p.mouth = 'open'; p.open = 1; p.tear = 1; p.blush = 1; p.pose = k < 0.84 ? 'shrug' : 'idle'; } },
    // Round 14: morning exercise on the balcony — jumping jacks + eased side bends; he counts
    exercise: { dur: 6.4, fast: 1, start: (a) => { a.b = -1; if (L.rt_ex) say(pick(L.rt_ex), 'happy'); }, tick: (a) => { const b = Math.floor(a.t / 0.4); if (b !== a.b) { a.b = b; if (a.t < 3.2 && b % 2 === 0) { hop(85); AUDIO.play('step'); } } },
      pose: (k, p) => { const tt = k * 6.4, ph = Math.sin(tt * Math.PI / 0.4); p.eyes.mode = ph > 0 ? 'open' : 'happy'; if (!mk.talk) p.mouth = 'smile';
        if (tt < 3.2) { if (ph > 0.2) { p.pose = 'up'; p.legs = 'spread'; } else if (ph < -0.5) { p.legs = 'tuck'; p.hy = 1; } } else { p.pose = 'up'; const sw = Math.sin((tt - 3.2) * Math.PI / 0.4); p.armL = [Math.round(-21 + sw * 6), Math.round(-72 - sw * 26)]; p.armR = [Math.round(21 + sw * 6), Math.round(-72 + sw * 26)]; p.hx = Math.round(-sw * 2); } } },
    // v110: Situational & mood-driven animations
    hungrySniff: { dur: 2.2, tick: (a, dt) => { if (a.t > 0.4 && a.t < 1.8) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.07) { a.fxAcc -= 0.07; fx.spawn('puff', mk.x + rnd(-6, 6), headTop() + 14, { vx: rnd(-4, 4), vy: -14, r0: 1, r1: 2.2, c: '#ffe8b0', life: 0.6, alpha: 0.45 }); } } },
      pose: (k, p) => { const ph = Math.sin(k * Math.PI * 5); p.pose = 'belly'; p.armL = [Math.round(-9 + ph * 2), -28, 1]; p.armR = [Math.round(9 - ph * 2), -28, 1]; p.hx = Math.round(Math.sin(k * Math.PI * 3) * 2); p.hy = k > 0.3 && k < 0.7 ? -1 : 0; p.eyes.look = [0, -1]; p.eyes.brow = 'sad'; p.mouth = 'o'; p.open = 0.25; } },
    drowsyNod: { dur: 2.4, pose: (k, p) => { if (k < 0.68) { const nd = Math.sin((k / 0.68) * Math.PI * 0.5); p.hy = Math.round(nd * 3); p.ear = -1; p.eyes.mode = k > 0.35 ? 'closed' : 'half'; p.mouth = 'flat'; } else if (k < 0.82) { p.hy = -1; p.ear = 1; p.eyes.mode = 'wide'; p.mouth = 'o'; p.open = 0.3; } else { p.hy = 0; p.ear = 0; p.eyes.mode = 'half'; p.mouth = 'flat'; } } },
    dirtyShudder: { dur: 1.8, tick: (a, dt) => { if (a.t > 0.2 && a.t < 1.2) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.06) { a.fxAcc -= 0.06; fx.spawn('puff', mk.x + rnd(-10, 10), mk.y - 45, { vx: rnd(-6, 6), vy: -14, r0: 1, r1: 2.5, c: '#a8b878', life: 0.6, alpha: 0.45 }); } } },
      pose: (k, p) => { if (k < 0.45) { const sh = Math.sin(k * Math.PI * 16); p.hx = Math.round(sh * 2.5); p.pose = 'shrug'; p.eyes.mode = 'closed'; p.mouth = 'wavy'; p.ear = sh > 0 ? 1 : -1; } else { p.pose = 'scratch'; p.armR = [10, Math.round(-82 + Math.sin(k * 22) * 2), 1]; p.eyes.look = [-1, -1]; p.mouth = 'frown'; } } },
    joyBounce: { dur: 2.1, fast: 1, tick: (a) => { const b = Math.floor(a.t * 3); if (b !== a.b) { a.b = b; if (b % 2 === 0) hop(75); fx.spawn('note', mk.x + rnd(-12, 12), headTop() - 8, { vy: -16, life: 1.0, c: b % 3 }); } },
      pose: (k, p) => { const w = Math.sin(k * Math.PI * 6); p.pose = 'up'; p.armL = [-21, Math.round(-68 + w * 8)]; p.armR = [21, Math.round(-68 - w * 8)]; p.ear = w > 0 ? 1 : -1; p.eyes.mode = 'happy'; p.mouth = 'laugh'; } },
    warmPaws: { dur: 2.4, tick: (a, dt) => { if (a.t > 0.3 && a.t < 2.0) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.06) { a.fxAcc -= 0.06; fx.spawn('spark', mk.x + 14 + rnd(-4, 4), mk.y - 34, { vy: -12, life: 0.45 }); } } },
      pose: (k, p) => { const rub = Math.sin(k * Math.PI * 8); p.hx = 1; p.eyes.look = [1, 0]; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; p.armL = [Math.round(8 + rub * 2), -36, 1]; p.armR = [Math.round(14 - rub * 2), -34, 1]; } },
    watchSky: { dur: 2.3, pose: (k, p) => {
      const lx = k < 0.3 ? -1 : k < 0.65 ? 0 : 1;
      p.hx = lx; p.eyes.look = [lx, -1]; p.ear = k > 0.4 ? 1 : 0;
      p.eyes.mode = k > 0.7 ? 'happy' : 'wide'; p.mouth = k > 0.7 ? 'smile' : 'o'; p.open = k > 0.7 ? 0 : 0.2;
    } },
    sunBask: { dur: 2.2, tick: (a, dt) => { if (a.t > 0.4 && a.t < 1.8) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.07) { a.fxAcc -= 0.07; fx.spawn('spark', mk.x + rnd(-16, 16), mk.y - rnd(24, 70), { vy: -10, life: 0.55 }); } } },
      pose: (k, p) => {
        const u = Math.sin(k * Math.PI);
        p.hy = k < 0.25 ? -1 : 1; p.ear = 1; p.eyes.mode = k < 0.16 ? 'open' : 'happy'; p.mouth = 'smile'; p.blush = 1;
        p.armL = [Math.round(-18 - u * 5), Math.round(-18 - u * 10)]; p.armR = [Math.round(18 + u * 5), Math.round(-18 - u * 10)];
      } },
    chillyShiver: { dur: 1.6, tick: (a) => { if (a.t > 0.3 && !a.puffed) { a.puffed = 1; fx.spawn('puff', mk.x + 4, headTop() + 16, { vx: 5, vy: -10, r0: 1, r1: 3, c: '#dff4ff', life: 0.65, alpha: 0.6 }); } },
      pose: (k, p) => { const sh = Math.sin(k * Math.PI * 18) * (1 - k * 0.4); p.hx = Math.round(sh * 2.5); p.legs = 'tuck'; p.armL = [-10, -32, 1]; p.armR = [10, -32, 1]; p.eyes.mode = 'closed'; p.mouth = 'wavy'; p.ear = -1; } },
    freshLaundry: { dur: 1.9, tick: (a, dt) => { if (a.t > 0.35 && a.t < 1.5) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.05) { a.fxAcc -= 0.05; fx.spawn('spark', mk.x + rnd(-14, 14), mk.y - rnd(26, 60), { vy: -12, life: 0.55 }); } } },
      pose: (k, p) => { const w = Math.sin(k * Math.PI * 3); p.pose = 'belly'; p.armL = [-9, -30, 1]; p.armR = [9, -30, 1]; p.hx = Math.round(w * 1.5); p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; p.ear = 1; } },
    admireDecor: { dur: 1.8, tick: (a) => { if (a.t > 0.25 && !a.hopped) { a.hopped = 1; hop(70); fx.spawn('spark', mk.x + rnd(-12, 12), headTop() - 4, { vy: -14, life: 0.5 }); } },
      pose: (k, p) => {
        if (k < 0.22) { p.legs = 'tuck'; p.hy = 1; p.eyes.mode = 'wide'; p.mouth = 'o'; p.open = 0.3; return; }
        p.pose = k < 0.78 ? 'up' : 'idle'; p.hx = k < 0.45 ? -1 : k < 0.72 ? 1 : 0; p.eyes.mode = k > 0.5 ? 'happy' : 'wide'; p.mouth = k > 0.8 ? 'smile' : 'laugh'; p.ear = 1;
      } },
    wipePaws: { dur: 1.18,
      start: (a) => { a.sndT = 0.04; a.fxT = 0.08; },
      tick: (a, dt) => {
        a.sndT -= dt; if (a.sndT <= 0) { a.sndT = 0.28; AUDIO.play('rustle'); }
        a.fxT -= dt; if (a.fxT <= 0) {
          a.fxT = 0.14;
          const fxX = mk.x + rnd(-9, 9), fxY = mk.y - 3;
          if (a.wet) fx.spawn('drop', fxX, fxY, { vx: rnd(-20, 20), vy: rnd(-24, -8), g: 180, life: 0.35, floor: mk.y + 3, c: '#9cd8ff' });
          else fx.spawn('puff', fxX, fxY, { vx: rnd(-16, 16), vy: rnd(-12, -3), r0: 1, r1: 2.6, life: 0.32, c: '#dfd3c0', alpha: 0.6 });
          if (Math.random() < 0.5) fx.spawn('spark', mk.x + rnd(-10, 10), mk.y - 2, { vy: -12, life: 0.38 });
        }
      },
      pose: (k, p) => {
        const wf = Math.floor(k * 9.5) & 3;
        p.legs = (wf & 1) ? 'w1' : 'w4';
        p.wdir = (wf < 2) ? -1 : 1;
        p.hx = (wf < 2) ? -1 : 1; p.hy = 1;
        p.bob = (wf & 1) ? 1 : 0; p.ear = (wf & 1) ? 1 : -1;
        p.armL = [-18, wf < 2 ? -20 : -32];
        p.armR = [18, wf < 2 ? -32 : -20];
        p.eyes = { mode: 'happy', look: [0, 1] }; p.mouth = 'smile'; p.blush = 1;
      } },
  };
  function wipePawsOn(tx, ty, opts) {
    if (S().sleeping || showerSt || mk.fearT > 0 || APP.scene !== 'home' || trans) return false;
    return walkTo(tx, ty, () => {
      act('wipePaws', { wet: !!(opts && opts.wet), then: opts && opts.then });
      if (opts && opts.say) later(0.35, () => { if (!S().sleeping) say(opts.say, 'happy'); });
    }, true);
  }
  function act(name, o) {
    if (mk.fearT > 0 && !(o && o.allowFear)) return;
    const def = ACTS[name]; if (!def) return; if (mk.act && mk.act.keep && !(o && o.keep)) return;
    mk.act = Object.assign({ name, def, t: 0, dur: def.dur }, o);
    if (name === 'wow') squish(0.91, 1.12, -0.04);
    else if (name === 'shrug' || name === 'whine') squish(1.07, 0.94, name === 'whine' ? 0.04 : 0);
    else if (name === 'sad' || name === 'shy') squish(1.04, 0.95, 0.03);
    else if (name === 'wave' || name === 'mirror') squish(0.95, 1.06, -0.03);
    else if (name === 'belly' || name === 'rub') squish(1.05, 0.96);
    else if (name === 'scratch' || name === 'think') squish(0.97, 1.03, 0.02);
    if (def.start) def.start(mk.act);
  }
  function face(eyes, mouth, dur, o = {}) { mk.face = Object.assign({ eyes, mouth, until: t + dur }, o); }
  function stepSpring(st, tx, ty, tr, dt) {
    let rem = Math.min(0.1, dt);
    const kS = 260, cS = 19, kR = 220, cR = 17;
    while (rem > 1e-5) {
      const h = Math.min(1 / 60, rem);
      rem -= h;
      st.vsx += ((tx - st.sx) * kS - st.vsx * cS) * h;
      st.vsy += ((ty - st.sy) * kS - st.vsy * cS) * h;
      st.vrot += ((tr - st.rot) * kR - st.vrot * cR) * h;
      st.sx = Math.max(0.80, Math.min(1.24, st.sx + st.vsx * h));
      st.sy = Math.max(0.78, Math.min(1.24, st.sy + st.vsy * h));
      st.rot = Math.max(-0.16, Math.min(0.16, st.rot + st.vrot * h));
    }
    if (Math.abs(tx - st.sx) < 0.002 && Math.abs(st.vsx) < 0.01) { st.sx = tx; st.vsx = 0; }
    if (Math.abs(ty - st.sy) < 0.002 && Math.abs(st.vsy) < 0.01) { st.sy = ty; st.vsy = 0; }
    if (Math.abs(tr - st.rot) < 0.002 && Math.abs(st.vrot) < 0.01) { st.rot = tr; st.vrot = 0; }
  }
  function squish(sx, sy, rot = 0) {
    mk.sx = Math.max(0.80, Math.min(1.24, sx));
    mk.sy = Math.max(0.78, Math.min(1.24, sy));
    if (rot) mk.rot = Math.max(-0.16, Math.min(0.16, rot));
  }
  function hop(v) { if (mk.jy >= 0) { mk.vy = -v * (1 - 0.25 * GAME.fat()); squish(0.89, 1.13); } }

  // ---------- room management ----------
  const CEIL_COLS = {
    zal: () => (roomLightMode('zal') === 'dark' ? '#373a66' : '#eee6d8'),
    kitchen: () => (kitchenLamp === false ? '#14162c' : '#ece7e0'),
    hall: () => {
      const m = roomLightMode('hall');
      return m === 'dark' ? '#0e090a' : m === 'dim' ? '#20130f' : '#42281a';
    },
    bath: () => {
      const m = roomLightMode('bath');
      return m === 'dark' ? '#141730' : m === 'dim' ? '#383a56' : '#e8e4de';
    },
    balcony: () => {
      const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
      return ph === 'night' ? '#181828' : ph === 'evening' ? '#e89078' : '#9ed2ea';
    }
  };
  const ROOM_HUD = {
    zal: () => {
      const m = roomLightMode('zal');
      if (m === 'dark') return { rgb: '14,18,42', pill: 'rgba(18,22,50,.86)', ceil: '#131630', hdr: '#12152d', topA: 0.42 };
      if (m === 'dim') return { rgb: '38,34,54', pill: 'rgba(42,38,62,.84)', ceil: '#34304a', hdr: '#2c2840', topA: 0.36 };
      const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
      return ph === 'night'
        ? { rgb: '24,26,48', pill: 'rgba(30,32,58,.82)', ceil: '#25263c', hdr: '#24253a', topA: 0.36 }
        : ph === 'evening'
          ? { rgb: '62,38,24', pill: 'rgba(72,44,28,.80)', ceil: '#5a3a26', hdr: '#4e3120', topA: 0.28 }
          : { rgb: '56,36,24', pill: 'rgba(68,42,28,.80)', ceil: '#4c3424', hdr: '#442e20', topA: 0.28 };
    },
    kitchen: () => {
      const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
      if (kitchenLamp === false) return { rgb: '20,22,44', pill: 'rgba(24,26,52,.88)', ceil: '#14162c', hdr: '#111326', topA: 0.44 };
      return ph === 'night'
        ? { rgb: '30,28,46', pill: 'rgba(38,36,56,.82)', ceil: '#2b293f', hdr: '#27253a', topA: 0.36 }
        : { rgb: '66,46,28', pill: 'rgba(84,56,34,.80)', ceil: '#573f2a', hdr: '#4b3624', topA: 0.28 };
    },
    bath: () => {
      const m = roomLightMode('bath');
      if (m === 'dark') return { rgb: '20,23,48', pill: 'rgba(24,27,54,.88)', ceil: '#141730', hdr: '#111428', topA: 0.44 };
      if (m === 'dim') return { rgb: '56,58,86', pill: 'rgba(48,50,76,.86)', ceil: '#383a56', hdr: '#2e3048', topA: 0.36 };
      const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
      return ph === 'night'
        ? { rgb: '26,34,52', pill: 'rgba(36,48,70,.84)', ceil: '#253147', hdr: '#212c40', topA: 0.36 }
        : { rgb: '44,58,74', pill: 'rgba(56,74,94,.82)', ceil: '#3c4c5d', hdr: '#344252', topA: 0.28 };
    },
    hall: () => {
      const m = roomLightMode('hall');
      if (m === 'dark') return { rgb: '14,9,10', pill: 'rgba(20,14,18,.86)', ceil: '#0e090a', hdr: '#0e090a', topA: 0.44 };
      if (m === 'dim') return { rgb: '32,19,15', pill: 'rgba(30,18,16,.84)', ceil: '#20130f', hdr: '#1c110d', topA: 0.32 };
      return { rgb: '62,36,22', pill: 'rgba(48,26,16,.80)', ceil: '#3e2416', hdr: '#382014', topA: 0.14 };
    },
    balcony: () => {
      const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
      const m = roomLightMode('balcony');
      if (m === 'dark') return { rgb: '24,26,52', pill: 'rgba(28,30,58,.86)', ceil: '#26202a', hdr: '#211c25', topA: 0.40 };
      if (m === 'dim') return { rgb: '52,36,44', pill: 'rgba(46,32,40,.84)', ceil: '#462a26', hdr: '#3d2420', topA: 0.28 };
      return ph === 'night'
        ? { rgb: '78,44,32', pill: 'rgba(54,30,22,.80)', ceil: '#4e2c20', hdr: '#46261a', topA: 0.14 }
        : ph === 'evening'
          ? { rgb: '90,49,29', pill: 'rgba(66,36,22,.80)', ceil: '#5a311d', hdr: '#4e2a18', topA: 0.14 }
          : { rgb: '90,52,34', pill: 'rgba(66,36,22,.80)', ceil: '#5a3422', hdr: '#4e2a18', topA: 0.14 };
    }
  };
  function curRoomTheme(r) {
    const fn = ROOM_HUD[r || room] || ROOM_HUD.zal;
    return fn();
  }
  function updateCeilColor(r) {
    const th = curRoomTheme(r);
    const stretch = topY() > 0;
    const col = stretch ? th.ceil : (() => {
      const c = CEIL_COLS[r || room];
      return typeof c === 'function' ? c() : (c || '#ece7e0');
    })();
    const rs = document.documentElement.style;
    rs.setProperty('--ceil-bg', col);
    rs.setProperty('--hud-rgb', th.rgb);
    rs.setProperty('--hud-pill', th.pill);
    rs.setProperty('--hud-scrim', 'linear-gradient(180deg, rgba(' + th.rgb + ',' + (th.topA * 0.75).toFixed(2) + ') 0%, rgba(' + th.rgb + ',' + (th.topA * 0.35).toFixed(2) + ') 55%, rgba(' + th.rgb + ',0) 100%)');
    const tightA = Math.min(0.46, th.topA + 0.12);
    rs.setProperty('--hud-scrim-tight', 'linear-gradient(180deg, rgba(' + th.rgb + ',' + (tightA * 0.80).toFixed(2) + ') 0%, rgba(' + th.rgb + ',' + (tightA * 0.36).toFixed(2) + ') 58%, rgba(' + th.rgb + ',0) 100%)');
    const uiEl = document.getElementById('ui');
    if (uiEl) {
      const lm = roomLightMode(r || room);
      uiEl.classList.toggle('hud-dark', lm === 'dark');
      uiEl.classList.toggle('hud-dim', lm === 'dim');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', col);
  }
  let homeBound = false;
  function syncHiddenRuntime() {
    const it = S().home.items || {};
    if (!it.radio && th.radio) { th.radio = null; AUDIO.stop('radio'); }
    if (!it.kettle && th.kettle) { th.kettle = null; AUDIO.stop('boil'); }
    if (!it.micro && th.micro) { th.micro = null; AUDIO.stop('micro'); }
    if (!it.lamp && th.kitchenFloorLamp) th.kitchenFloorLamp = false;
    if (typeof GAGS !== 'undefined' && GAGS.syncItems) GAGS.syncItems(it);
    updateCeilColor(room);
  }
  function init() {
    const s = S(); room = IDS.includes(s.room) ? s.room : 'zal';
    if (s.sleeping && room !== 'zal') { s.sleeping = false; s.light = true; }
    if (room === 'zal' && !s.light && !zalSpotsOn() && zalCanSleep()) s.sleeping = true;
    else if (s.sleeping && (s.light || zalSpotsOn() || !zalCanSleep())) s.sleeping = false;
    if (!homeBound && typeof GAME !== 'undefined' && GAME.on) {
      homeBound = true;
      GAME.on((ev) => { if (ev === 'home') syncHiddenRuntime(); });
    }
    syncTree(true); UI.setBar(room); updateCeilColor(room);
  }
  function finishPendingLaundryTrip(tr) {
    if (tr && !tr.done && typeof tr.con === 'function' && (tr.kind === 'washCollect' || tr.kind === 'sinkCollect' || tr.kind === 'rackUnfold' || tr.kind === 'rackHang' || tr.kind === 'rackCollect')) {
      tr.done = true;
      try { tr.con(); } catch (e) {}
    }
  }
  function setRoom(r, instant) {
    if (r === room) return; const s = S();
    bedHop = null; ovenTake = null; clearFear();
    finishPendingLaundryTrip(trip);
    UI.fhideBubble();
    if (typeof FRIENDS !== 'undefined' && FRIENDS.leaveRoom) FRIENDS.leaveRoom(room, r);
    if (typeof CHEEPS !== 'undefined' && CHEEPS.onRoomChange) CHEEPS.onRoomChange(r);
    if (typeof FRIENDS === 'undefined' || !FRIENDS.hosting || !FRIENDS.hosting()) { UI.hideBubble(); bubbleOn = false; }
    if (typeof UI !== 'undefined' && UI.closeRoomModals) UI.closeRoomModals(room);
    GAGS.leave(room); rest.x = MX; rest.y = GY; if (trip && trip.kind === 'walk') trip = null;
    if (th.radio) { th.radio = null; AUDIO.stop('radio'); } // the radio is switched off when he leaves
    if (th.kettle) { th.kettle = null; AUDIO.stop('boil'); }
    if (th.micro) { th.micro = null; AUDIO.stop('micro'); }
    if (mk.act && mk.act.name === 'jig') { mk.act = null; AUDIO.stop('jig'); for (const q of fx.list) if (q.type === 'note') q.dead = 1; fx.list.splice(0, fx.list.length, ...fx.list.filter((q) => !q.dead)); } // Round 12 #1: the dance (and its tune) stays in the zal
    if (room === 'zal' && s.sleeping) wakeUp(false, true);
    if (mic.on) micStop();
    if (showerSt) { showerSt = null; shDrops = []; shSplashes = []; shSteam = []; shBubbles = []; AUDIO.stop('shower'); for (const q of fx.list) if (q.type === 'drop' || q.type === 'puff' || q.layer === 2 || q.layer === 3) q.dead = 1; fx.list.splice(0, fx.list.length, ...fx.list.filter((q) => !q.dead)); }
    foam.length = 0; timers.length = 0;
    cancelTool(); trip = null; stool = 'home'; bathStool = 'home'; chairDx = 0; chairMv = false; room = r; s.room = r; press = null; falling = []; watering = null; th.palmWet = 0; th.palmBounce = 0;
    if (r === 'zal' && !s.light && !zalSpotsOn()) { s.light = true; s.home.zalSpots = true; }
    if (r === 'balcony') { syncTree(true); const [bx, by] = balClamp(mk.x, mk.y); rest.x = mk.x = bx; rest.y = mk.y = by; }
    UI.setBar(r); updateCeilColor(r); if (!instant) UI.showRoomTitle(DATA.ROOMS.find((x) => x.id === r).name); GAME.save();
    mk.nextIdle = Math.min(mk.nextIdle, rnd(1, 3));
    DUCKS.moved(); // Round 9 #12: the duck parade shuffles on while he changes rooms
  }
  function go(d) {
    if (trans || APP.scene !== 'home' || DASHA.busy()) return;
    if (typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive()) return;
    const i = IDS.indexOf(room); const r = IDS[(i + d + IDS.length) % IDS.length];
    const fromDark = roomDarkFactor(room);
    snapX.clearRect(0, 0, RW, off.height); snapX.drawImage(off, 0, 0);
    AUDIO.play('whoosh'); setRoom(r); squish(1.07, 0.93, d * 0.04);
    trans = { dir: d, t: 0, dur: 0.28, fromDark, toDark: roomDarkFactor(r) };
  }
  function goTo(r, instant) { if (r === room || !IDS.includes(r)) return; if (!instant && typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive()) return; if (instant) { trans = null; setRoom(r, true); } else { const d = (IDS.indexOf(r) > IDS.indexOf(room)) ? 1 : -1; const fromDark = roomDarkFactor(room); snapX.clearRect(0, 0, RW, off.height); snapX.drawImage(off, 0, 0); setRoom(r); squish(1.07, 0.93, d * 0.04); trans = { dir: d, t: 0, dur: 0.28, fromDark, toDark: roomDarkFactor(r) }; } }

  // ---------- compose params ----------
  function clothes() {
    const w = Object.assign({}, S().wear);
    if (tryCloth && DATA.CLOTHES[tryCloth]) w[DATA.CLOTHES[tryCloth].slot] = tryCloth;
    const isParty = typeof FRIENDS !== 'undefined' && FRIENDS.partyOn && FRIENDS.partyOn();
    const isBdayGreeting = typeof DASHA !== 'undefined' && DASHA.isGreeting && DASHA.isGreeting();
    if (isParty || isBdayGreeting) {
      w.hat = 'bday_hat';
    }
    const capSleep = S().sleeping ? (!bedHop || bedHop.capOn) : (bedHop && bedHop.mode === 'fromBed' && bedHop.capOn);
    if (capSleep) w.hat = 'nightcap';
    return w;
  }
  function params() {
    const s = S(), st = s.st; const f = Math.round(GAME.fat() * 50) / 50;
    const ag = GAME.ageDef(), cl = clothes(); const p = { s: ag.s, age: ag.age, f, cloth: cl, pose: 'idle', legs: 'stand', eyes: { mode: 'open' }, mouth: 'smile', open: 0 };
    if (GAME.clothDirtTier) { const cd = {}; let anyD = 0; for (const sl in cl) { const id = cl[sl], qt = id && s.ownedC[id] ? GAME.clothDirtTier(id) : 0; if (qt) { cd[sl] = qt; anyD = 1; } } if (anyD) p.cDirt = cd; }
    p.tail = (Math.floor(tailPh / (Math.PI / 4)) % 8) * (Math.PI / 4);
    p.tailMood = sneaking ? 'sneak' : (dashing || (mk.act && (mk.act.name === 'wow' || mk.act.name === 'hop' || mk.act.name === 'dance'))) ? 'alert' : (GAME.mood() > 75 || mk.petTail > 0) ? 'happy' : 'idle';
    p.bob = [0, 0.5, 1, 0.5][Math.floor(t * (s.sleeping ? 1.8 : 2.8)) & 3];
    p.hy = Math.round(mk.hy || 0);
    p.ear = mk.ear || 0;
    p.hatLag = Math.round(Math.max(-2, Math.min(3, mk.hatLag || 0)));
    p.hatDx = Math.round(Math.max(-2, Math.min(2, mk.hatDx || 0)));
    if (cl.hat === 'propeller') {
      const fast = mk.jy < -2 || (mk.act && (mk.act.name === 'hop' || mk.act.name === 'dance' || mk.act.name === 'twirl' || mk.act.name === 'joyBounce'));
      p.t = ((Math.floor(t * (fast ? 18 : 10)) & 3) + 0.5) / 12;
    }
    p.dirt = st.clean < 65 ? Math.min(1, Math.ceil((65 - st.clean) / 65 * 4) / 4) : 0;
    const low = Math.min(st.food, st.fun, st.energy, st.clean);
    if (low < 30) p.mouth = 'flat'; if (low < 14) { p.mouth = 'frown'; p.eyes.brow = 'sad'; if (st.fun < 14 || st.food < 14) p.tear = 1; }
    if (st.energy < 25) p.eyes.lid = [-0.05, 0];
    if (GAME.mood() > 82 && low > 50) p.blush = 1;
    const look = (mk.look && t < mk.lookUntil) ? mk.look : mk.glance; if (look) p.eyes.look = look;
    if (mk.act && mk.act.def.pose) mk.act.def.pose(Math.min(1, mk.act.t / mk.act.dur), p, mk.act);
    if (mk.talk) {
      if (mk.talk.env) {
        const e = mk.talk.env(mk.talk.t);
        p.mouth = e > 0.14 ? 'talk' : 'smile';
        p.vis = e > 0.65 ? 3 : e > 0.38 ? 2 : e > 0.14 ? 1 : 0;
        p.open = e > 0.14 ? Math.max(1 / 3, q3(e)) : 0;
      } else {
        const seq = [1, 3, 2, 0, 2, 1];
        p.vis = seq[Math.floor(mk.talk.t * 12) % 6];
        p.mouth = p.vis === 0 ? 'smile' : 'talk';
        p.open = p.vis / 3;
      }
    }
    if (mk.face) { if (mk.face.eyes) p.eyes.mode = mk.face.eyes; if (mk.face.mouth) { p.mouth = mk.face.mouth; p.open = mk.face.open || 0; } if (mk.face.blush) p.blush = 1; if (mk.face.pose) p.pose = mk.face.pose; if (mk.face.lid) p.eyes.lid = mk.face.lid; }
    if (tool && tool.kind === 'food' && !tool.back) { if (tool.near > 0.05) { p.mouth = 'open'; p.open = q3(tool.near * 1.15); p.eyes.mode = tool.near > 0.6 ? 'wide' : 'open'; p.eyes.lid = null; } }
    if (mk.scrub > t) { p.eyes.mode = 'happy'; p.mouth = 'laugh'; p.blush = 1; }
    if (showerSt) {
      const shPh = showerSt.ph || 'wash', stT = showerSt.t;
      if (shPh === 'walkIn' || shPh === 'walkBack') {
        const f6 = Math.floor(t * 11) % 6;
        p.legs = 'w' + f6; p.wdir = shPh === 'walkIn' ? (Math.sign(90 - showerSt.x0) || 1) : (Math.sign(showerSt.rx - 90) || 1);
        p.eyes.mode = 'happy'; p.mouth = 'smile'; p.bob = [0, 0.5, 1, 0.5][f6 & 3];
      } else if (shPh === 'crouchIn' || shPh === 'crouchOut') {
        p.legs = 'stand'; p.hy = 2;
        p.armL = [-20, -18]; p.armR = [20, -18];
        p.eyes = { mode: 'open', look: [0, -1] }; p.mouth = 'smile';
      } else if (shPh === 'hopIn' || shPh === 'hopOut') {
        const hu = showerSt.hopU || 0;
        if (hu < 0.22) {
          p.legs = 'stand'; p.pose = 'idle'; p.hy = -1;
          p.armL = [-19, -34]; p.armR = [19, -34];
        } else if (hu < 0.78) {
          p.legs = 'tuck'; p.pose = shPh === 'hopIn' ? 'up' : 'idle'; p.ear = 1; p.hy = shPh === 'hopIn' ? -1 : 0;
          p.armL = [-20, shPh === 'hopIn' ? -48 : -28]; p.armR = [20, shPh === 'hopIn' ? -48 : -28];
        } else {
          p.legs = 'stand'; p.pose = 'idle'; p.hy = 1;
          p.armL = [-19, -24]; p.armR = [19, -24];
        }
        if (shPh === 'hopIn') { p.eyes = { mode: 'open', look: [0, -1] }; p.mouth = 'o'; p.open = 0.28; }
        else { p.eyes = { mode: 'happy', look: [0, 1] }; p.mouth = 'smile'; }
      } else if (shPh === 'closeDoor') {
        p.armR = [20, -68]; p.armL = [-16, -24]; p.eyes.look = [1, -1]; p.mouth = 'smile';
      } else if (shPh === 'wash') {
        if (stT < 1.24) {
          p.eyes.mode = 'wide'; p.mouth = 'o'; p.open = 0.45; p.hy = 1; p.ear = -1; p.armL = [-22, -72]; p.armR = [22, -72];
        } else if (stT < 2.92) {
          const zone = Math.floor((stT - 1.24) / 0.62) % 3, osc = Math.sin(stT * 11);
          p.eyes.mode = zone === 1 ? 'happy' : 'closed';
          p.mouth = zone === 0 ? 'o' : 'smile';
          p.ear = Math.round(osc);
          p.hx = Math.round(Math.sin(stT * 6.5));
          if (zone === 0) { p.armL = [Math.round(-12 + osc * 3), -84, 1]; p.armR = [Math.round(12 - osc * 3), -80, 1]; p.hy = osc > 0 ? 1 : 0; }
          else if (zone === 1) { p.armL = [Math.round(-10 + osc * 2), -32, 1]; p.armR = [Math.round(10 - osc * 2), -28, 1]; p.hy = 0; }
          else { p.armL = [-18, -30]; p.armR = [Math.round(16 + osc * 5), Math.round(-48 + osc * 3), 1]; }
        } else {
          p.armR = [20, -68]; p.armL = [-16, -26]; p.eyes = { mode: 'happy', look: [1, -1] }; p.mouth = 'smile';
        }
      } else if (shPh === 'openDoor' || shPh === 'closeOut') {
        p.armR = [18, -56]; p.armL = [-16, -24];
        p.eyes = { mode: 'happy', look: [0, 1] }; p.mouth = 'smile';
      } else if (shPh === 'wipeMat') {
        const wf = Math.floor(stT * 9.5) & 3;
        p.legs = (wf & 1) ? 'w1' : 'w4';
        p.wdir = (wf < 2) ? -1 : 1;
        p.hx = (wf < 2) ? -1 : 1; p.hy = 1;
        p.bob = (wf & 1) ? 1 : 0; p.ear = (wf & 1) ? 1 : -1;
        p.armL = [-18, wf < 2 ? -20 : -32];
        p.armR = [18, wf < 2 ? -32 : -20];
        p.eyes = { mode: 'happy', look: [0, 1] }; p.mouth = 'laugh'; p.blush = 1;
      }
    }
    if (mk.eat) {
      const k = mk.eat.t, dur = mk.eat.dur || 1.25;
      if (mk.eat.drink) {
        if (k < 0.24) {
          const u = ease(k / 0.24);
          p.mouth = 'o'; p.open = 0.25; p.eyes.mode = 'open'; p.armR = [Math.round(16 - 6 * u), Math.round(-20 - 36 * u), 1];
        } else if (k < dur - 0.18) {
          const ph = Math.floor((k - 0.24) * 8) & 3;
          p.mouth = ph & 1 ? 'o' : 'smile'; p.open = ph & 1 ? 0.34 : 0; p.hy = -1; p.ear = ph === 2 ? 1 : 0;
          p.eyes.mode = mk.eat.yuck ? 'closed' : 'happy';
          p.armL = [-16, -18]; p.armR = [10, -56 - (ph & 1 ? 2 : 0), 1];
        } else {
          p.mouth = 'smile'; p.hy = 0; p.eyes.mode = 'happy'; p.ear = 1; p.armL = [-16, -20]; p.armR = [16, -20];
        }
      } else if (k < 0.28) { // bite-in anticipation
        const u = k / 0.28;
        p.mouth = 'open'; p.open = q3(0.4 + 0.6 * u); p.eyes.mode = 'wide'; p.hy = Math.round(-u);
        p.armL = [-10, Math.round(-36 - 24 * u), 1]; p.armR = [10, Math.round(-36 - 24 * u), 1];
      } else if (k < dur - 0.2) { // articulated alternating paw-to-cheek chew
        const ph = (k - 0.28) * 10.5, alt = Math.sin(ph);
        p.vis = Math.floor((k - 0.28) * 9.5) % 4; p.mouth = 'chew'; p.hy = alt > 0.35 ? 1 : 0; p.ear = alt > 0 ? 1 : -1;
        p.eyes.mode = mk.eat.yuck ? 'closed' : 'happy';
        p.armL = [-12 + Math.round(alt * 2), Math.round(-54 + alt * 5), 1];
        p.armR = [12 - Math.round(alt * 2), Math.round(-54 - alt * 5), 1];
      } else { // gulp / swallow stretch
        p.mouth = 'o'; p.open = 0.25; p.hy = -1; p.eyes.mode = 'closed'; p.ear = 1;
        p.armL = [-16, -24]; p.armR = [16, -24];
      }
    }
    if (mic.on) { if (mic.pb) { const e = mic.pb.env(mic.pbT); p.mouth = e > 0.12 ? 'talk' : 'smile'; p.vis = e > 0.6 ? 3 : e > 0.35 ? 2 : e > 0.12 ? 1 : 0; p.open = q3(e); p.eyes.mode = 'open'; p.pose = 'idle'; } else if (mic.rec) { p.pose = 'ear'; p.eyes.look = [1, 0]; p.eyes.mode = 'open'; p.mouth = 'o'; } else { p.eyes.look = [0, 0]; } }
    if (mk.dizzy > 0) { p.eyes.mode = 'dizzy'; p.mouth = 'wavy'; p.pose = 'idle'; }
    if (bedHop) {
      p.armL = null; p.armR = null;
      if (bedHop.ph === 'walk') {
        const f6 = Math.floor(t * 11) % 6;
        p.legs = 'w' + f6; p.wdir = bedHop.mode === 'toBed' ? -1 : 1; p.bob = [0, 0.5, 1, 0.5][f6 & 3];
        if (bedHop.mode === 'toBed') { p.eyes = { mode: 'open', lid: [0.35, 0] }; p.mouth = 'o'; p.open = 0.35; }
        else { p.eyes = { mode: 'happy' }; p.mouth = 'smile'; }
      } else if (bedHop.ph === 'hop') {
        p.legs = 'tuck'; p.pose = bedHop.mode === 'fromBed' ? 'idle' : 'up'; p.ear = 1;
        p.eyes = { mode: bedHop.mode === 'toBed' ? 'closed' : 'happy' };
        p.mouth = bedHop.mode === 'toBed' ? 'flat' : 'smile';
      } else if (bedHop.ph === 'arrange') {
        const u = bedHop.arrU || 0;
        p.legs = 'hidden'; p.tail = -1; p.blush = 0; p.tear = 0; p.pose = 'idle';
        p.eyes = { mode: 'happy', look: u < 0.45 ? [-1, 0] : [0, 1] };
        p.mouth = 'smile';
        if (u < 0.45) {
          const pat = Math.round(Math.sin((u / 0.45) * Math.PI * 2) * 4);
          p.armL = [-22, -38 + pat, 1];
          p.armR = [14, -22, 1];
          p.hx = -1;
        } else {
          const cu = (u - 0.45) / 0.55, pat = Math.round(Math.sin(cu * Math.PI * 2) * 4);
          p.armL = [-15, -24 + pat, 1];
          p.armR = [15, -24 - pat, 1];
          p.hx = 0; p.bob = pat > 1 ? 1 : 0;
        }
      } else if (bedHop.ph === 'tuck') {
        p.eyes = { mode: 'sleep' }; p.mouth = 'flat'; p.pose = 'idle'; p.legs = 'hidden'; p.tail = -1; p.blush = 0; p.tear = 0;
      } else if (bedHop.ph === 'untuck') {
        p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.legs = 'hidden'; p.tail = -1;
      }
    } else if (s.sleeping) { p.eyes = { mode: 'sleep' }; p.mouth = (mk.snoreT > 2.4) ? 'o' : 'flat'; p.pose = 'idle'; p.legs = room === 'zal' ? 'hidden' : 'stand'; if (room === 'zal') p.tail = -1; p.blush = 0; p.tear = 0; if (mk.face && t < mk.face.until && mk.face.poke) { p.eyes = { mode: 'open', lid: [0.15, 0] }; p.mouth = 'wavy'; } }
    if (mk.blink > 0 && (p.eyes.mode === 'open' || p.eyes.mode === 'wide')) p.eyes.mode = (mk.blink > 0.10 || mk.blink < 0.05) ? 'half' : 'closed';
    if (mk.fearT > 0 && !s.sleeping && !bedHop && !trip) {
      p.eyes = { mode: 'wide', brow: 'up', look: p.eyes && p.eyes.look ? p.eyes.look : [0, 0] };
      p.mouth = (Math.floor(t * 14) & 1) ? 'wavy' : 'o';
      p.open = 0.25;
      p.hx = (Math.floor(t * 36) & 1) ? 1 : -1;
      p.hy = 1;
      p.ear = -2;
      p.legs = 'tuck';
      p.armL = [-10, -36, 1];
      p.armR = [10, -36, 1];
      p.sweat = 1;
      p.tailMood = 'alert';
    }
    if (p.eyes.mode === 'wide' && !p.eyes.brow) p.eyes.brow = 'up';
    if (trip) tripPose(p);
    else if (phoneOn()) { p.pose = 'hold'; p.armL = null; p.armR = null; p.eyes.look = [0, 1]; if (!mk.talk) p.mouth = 'smile'; }
    if (!trip && !s.sleeping && !phoneOn() && p.pose === 'idle' && !p.armL && !p.armR) {
      const bArmX = Math.round(17 + p.bob * 1.5), bArmY = Math.round(-15 - p.bob * 3);
      p.armL = [-bArmX, bArmY];
      p.armR = [bArmX, bArmY];
      if (p.bob >= 1 && !p.ear) p.ear = 1;
    }
    return p;
  }

  // ---------- update ----------
  function busy(lax) { const s = S(); return !!((trip && !(lax && trip.kind === 'walk' && trip.filler)) || (mk.act && !(lax && mk.act.filler)) || mk.talk || mk.eat || tool || showerSt || mic.on || s.sleeping || mk.dizzy > 0 || mk.fearT > 0 || preview || trans || UI.sheetOpen || UI.hasModal() || FRIENDS.busy()); }
  let movedT = -9, lastMX = 0, lastMY = 0, lastPh = '', bedHop = null, ovenTake = null;
  const ease = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  function update(dt) {
    t += dt; const s = S(); const ag = GAME.ageDef();
    if (typeof ROOMS !== 'undefined' && ROOMS.phase) { const ph = ROOMS.phase(); if (ph !== lastPh) { lastPh = ph; updateCeilColor(room); } }
    { const x = trip && trip.mx !== undefined ? trip.mx : mk.x, y = trip && trip.my !== undefined ? trip.my : mk.y; if (x !== lastMX || y !== lastMY) { movedT = t; lastMX = x; lastMY = y; } } // Round 20: he walks → lively()
    AUDIO.setRate(ag.voice * (GAME.isSkuf() ? 0.92 : 1));
    if (ag.legend && !s.sleeping && room !== 'zal' && Math.random() < dt * 0.6) fx.spawn('spark', mk.x + rnd(-26, 26), mk.y - rnd(20, 110), { life: 0.7, vy: -6 });
    if (s.sleeping && room === 'zal' && Math.random() < dt * 1.1) fx.spawn('puff', rnd(18, 72), rnd(145, 220), { c: '#ffe8a8', r0: 0.8, r1: 1.4, vx: rnd(-3, 3), vy: rnd(-7, -2), life: 1.6, alpha: 0.28, ambient: 1 });
    for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); try { f(); } catch (e) { console.error(e); } }
    if (trans) { trans.t += dt; if (trans.t >= trans.dur) trans = null; }
    if (ovenTake) { ovenTake.t += dt; ovenTake.door = ovenTake.t < 0.22 ? ease(ovenTake.t / 0.22) : ovenTake.t < 0.34 ? 1 : Math.max(0, 1 - ease((ovenTake.t - 0.34) / 0.28)); if (!ovenTake.popped && ovenTake.door >= 0.7) { ovenTake.popped = 1; if (ovenTake.fn) ovenTake.fn(); } if (ovenTake.t >= 0.62) ovenTake = null; }
    const shopHome = preview && UI.sheetKind === 'shop' && UI.sheetTab === 'home';
    const curCv = getCv(), curH = (curCv && curCv.height) || RH;
    const wardCam = Math.max(106, Math.round(mk.y + topY() - (curH - 176 - 10)));
    const target = preview ? Math.min(146, Math.max(0, (shopHome ? Math.max(24, topY() - safeTop()) : wardCam) - APP.lay.cb)) : 0; camY += (target - camY) * (1 - Math.exp(-10 * dt)); if (Math.abs(target - camY) < 0.6) camY = target; camT = target;
    if (!showerSt && (mk.jy < 0 || mk.vy !== 0)) {
      const wasAir = mk.jy < 0, prevVy = mk.vy;
      mk.vy += 900 * dt; mk.jy += mk.vy * dt;
      if (mk.jy >= 0) {
        mk.jy = 0; mk.vy = 0;
        if (wasAir && prevVy > 60) {
          const amp = Math.min(0.18, Math.max(0.06, prevVy / 950));
          squish(1 + amp, 1 - amp * 0.85);
          if (prevVy > 105 && room !== 'zal' || (prevVy > 105 && !s.sleeping)) {
            for (let i = 0; i < 2; i++) fx.spawn('puff', mk.x + (i ? 5 : -5), mk.y + 1, { vx: (i ? 1 : -1) * rnd(12, 22), vy: rnd(-10, -4), r0: 1, r1: 2.8, life: 0.28, c: '#dfd3c0', alpha: 0.55 });
          }
        }
      }
    }
    const isWalking = !!(trip && (trip.ph === 'go' || (trip.ph === 'back' && trip.t >= trip.D.lead) || (trip.kind === 'oven' && trip.ph === 'carry')));
    mk.petTail = Math.max(0, (mk.petTail || 0) - dt);
    tailPh += dt * (isWalking ? 5.2 : mk.petTail > 0 ? 7.2 : (mk.act && mk.act.def.fast) ? 6 : s.sleeping ? 0.6 : GAME.mood() > 70 ? 2.4 : 1.4);
    if (isWalking) {
      const ph = trip.stepPh * Math.PI * 0.5;
      const ty = -Math.abs(Math.sin(ph)) * (sneaking ? 1.2 : 2.6);
      const tr = Math.sin(ph) * (sneaking ? 0.035 : 0.055) + (trip.dir || 1) * (sneaking ? 0.055 : 0.025);
      const kW = 1 - Math.exp(-18 * dt);
      mk.walkY += (ty - mk.walkY) * kW;
      mk.walkRot += (tr - mk.walkRot) * kW;
    } else {
      const dW = Math.exp(-18 * dt);
      mk.walkY *= dW; if (Math.abs(mk.walkY) < 0.05) mk.walkY = 0;
      mk.walkRot *= dW; if (Math.abs(mk.walkRot) < 0.002) mk.walkRot = 0;
    }
    let stx = 1, sty = 1, str = mk.walkRot;
    if (s.sleeping) {
      stx = 1; sty = 1;
    } else if (!trip) {
      if (showerSt && showerSt.ph === 'wipeMat') {
        str = Math.sin(showerSt.t * 15) * 0.065;
        stx = 1 + Math.sin(showerSt.t * 30) * 0.035;
        sty = 1 - Math.sin(showerSt.t * 30) * 0.03;
      } else if (mk.act) {
        const nm = mk.act.name, kA = Math.min(1, mk.act.t / mk.act.dur);
        if (nm === 'stretch' || nm === 'yawn') { const p2 = Math.sin(Math.PI * kA); stx -= p2 * 0.06; sty += p2 * 0.07; }
        else if (nm === 'dance' || nm === 'jig' || nm === 'sway') {
          const bWave = Math.sin(mk.act.t * 9.5);
          str += Math.sin(mk.act.t * 7.5) * 0.065;
          stx += bWave * 0.035; sty -= bWave * 0.035;
        }
        else if (nm === 'wipePaws') {
          str = Math.sin(mk.act.t * 15) * 0.065;
          stx = 1 + Math.sin(mk.act.t * 30) * 0.035;
          sty = 1 - Math.sin(mk.act.t * 30) * 0.03;
        }
        else if (nm === 'exercise') { const bWave = Math.sin(mk.act.t * 7.8); stx += bWave * 0.04; sty -= bWave * 0.04; }
        else if (nm === 'peek') { str += (kA < 0.5 ? -1 : 1) * 0.055; }
        else if (nm === 'wave') { str -= 0.04; }
        else if (nm === 'sad' || nm === 'whine') { stx += 0.03; sty -= 0.03; }
      }
    } else if (trip && trip.kind === 'oven' && trip.oven && trip.oven.pot === 'held') {
      str += Math.sin(trip.stepPh * Math.PI) * 0.045;
    }
    stepSpring(mk, stx, sty, str, dt);
    {
      const ht = Math.max(-2, Math.min(3, mk.vy * 0.008 + (mk.sy - 1) * 16));
      const vLean = (trip && trip.ride && typeof GAGS !== 'undefined' && GAGS.view) ? (GAGS.view().vac.lean || 0) : 0;
      const hdx = isWalking ? -(trip.dir || 1) * (dashing ? 1.5 : 0.7) : vLean * 1.9;
      const kh = 1 - Math.exp(-16 * dt);
      let rem = Math.min(0.1, dt);
      while (rem > 1e-5) {
        const h = Math.min(1 / 60, rem); rem -= h;
        mk.hatV += ((ht - mk.hatLag) * 180 - mk.hatV * 14) * h;
        mk.hatLag = Math.max(-2.5, Math.min(3.5, mk.hatLag + mk.hatV * h));
      }
      mk.hatDx += (hdx - mk.hatDx) * kh;
      mk.earT -= dt;
      if (mk.earT <= 0) { mk.ear = mk.ear ? 0 : pick([-2, 1, 2]); mk.earT = mk.ear ? 0.25 : rnd(2.2, 5.0); }
    }
    mk.blinkT -= dt; if (mk.blinkT <= 0) { mk.blink = 0.15; mk.blinkT = rnd(2.2, 5.5); if (Math.random() < 0.22) later(0.18, () => { mk.blink = 0.11; }); } if (mk.blink > 0) mk.blink -= dt;
    mk.glanceT -= dt; if (mk.glanceT <= 0) { mk.glance = Math.random() < 0.5 ? null : [pick([-1, 0, 1]), pick([-1, 0, 0, 1])]; mk.glanceT = rnd(1.4, 4); }
    if (hoverPt && t - hoverPt.t < 1.2) lookAt(hoverPt.x, hoverPt.y, 0.3);
    if (mk.act) { const a = mk.act; a.t += dt; if (a.def.tick) a.def.tick(a, dt); if (a.t >= a.dur) { mk.act = null; if (a.def.end) a.def.end(a); if (a.then) a.then(); } }
    if (mk.face && t > mk.face.until) mk.face = null;
    if (mk.talk) { mk.talk.t += dt; if (mk.talk.t >= mk.talk.dur) mk.talk = null; }
    if (mk.eat) eatTick(dt);
    if (mk.dizzy > 0) mk.dizzy -= dt;
    if (mk.fearT > 0) {
      mk.fearT = Math.max(0, mk.fearT - dt);
      mk.fearFxT -= dt;
      if (mk.fearFxT <= 0) {
        mk.fearFxT = 0.26;
        const side = Math.random() < 0.5 ? -1 : 1;
        fx.spawn('drop', mk.x + side * rnd(10, 15), headTop() + rnd(4, 14), { c: '#8ad8ff', vx: side * rnd(12, 22), vy: rnd(-24, -12), g: 180, life: 0.45 });
      }
      if (mk.fearT <= 0) { mk.fearT = 0; mk.fearFxT = 0; squish(1.05, 0.96); }
    }
    if (s.sleeping) sleepTick(dt);
    if (trip) tripTick(dt);
    if (stool !== 'home' && !(trip && trip.stool)) stool = 'home'; // a cancelled trip: it is back by the sofa
    if (bathStool !== 'home' && !(trip && trip.bStool)) bathStool = 'home';
    chairTick(dt);
    if (trip) { bedHop = null; mk.x = trip.mx; mk.y = trip.my; }
    else if (bedHop) {
      bedHop.t += dt;
      if (bedHop.mode === 'toBed') {
        const dArr = bedHop.dArrange || 0;
        if (bedHop.t < bedHop.dWalk) {
          bedHop.ph = 'walk';
          const u = easeIO(bedHop.t / bedHop.dWalk);
          mk.x = bedHop.x0 + (bedHop.bx - bedHop.x0) * u;
          mk.y = bedHop.y0 + (bedHop.by - bedHop.y0) * u;
          mk.jy = 0; bedHop.tuck = 0; bedHop.arrU = 0; bedHop.capOn = false;
        } else if (bedHop.t < bedHop.dWalk + bedHop.dHop) {
          bedHop.ph = 'hop';
          const u = Math.min(1, (bedHop.t - bedHop.dWalk) / bedHop.dHop), ke = easeIO(u);
          mk.x = bedHop.bx + (bedHop.x1 - bedHop.bx) * ke;
          mk.y = bedHop.by + (bedHop.y1 - bedHop.by) * ke;
          mk.jy = -Math.round(Math.sin(Math.pow(u, 0.85) * Math.PI) * 14);
          bedHop.capOn = u >= 0.55; bedHop.tuck = 0; bedHop.arrU = 0;
        } else if (dArr > 0 && bedHop.t < bedHop.dWalk + bedHop.dHop + dArr) {
          if (!bedHop.landed) { bedHop.landed = true; squish(1.07, 0.94); }
          bedHop.ph = 'arrange';
          const u = Math.min(1, (bedHop.t - bedHop.dWalk - bedHop.dHop) / Math.max(0.01, dArr));
          bedHop.arrU = u;
          mk.x = bedHop.x1; mk.y = bedHop.y1; mk.jy = 0;
          bedHop.capOn = true; bedHop.tuck = 0;
          if (u >= 0.36 && !bedHop.pPuff && pilVis('pepper')) {
            bedHop.pPuff = true; AUDIO.play('rustle');
            fx.spawn('puff', 16, 182, { r0: 1.2, r1: 4, c: '#ffe8d6', life: 0.4, alpha: 0.55 });
          }
          if (u >= 0.72 && !bedHop.cPuff && pilVis('carrot')) {
            bedHop.cPuff = true; AUDIO.play('squeak');
            fx.spawn('puff', 38, 198, { r0: 1.5, r1: 4.5, c: '#ffe8d6', life: 0.42, alpha: 0.55 });
            fx.spawn('heart', 38, 186, { vy: -14, life: 0.85, wob: 3 });
          }
        } else if (bedHop.t < bedHop.dWalk + bedHop.dHop + dArr + bedHop.dTuck) {
          if (!bedHop.landed) { bedHop.landed = true; squish(1.07, 0.94); }
          bedHop.ph = 'tuck';
          bedHop.arrU = 1;
          const u = Math.min(1, (bedHop.t - bedHop.dWalk - bedHop.dHop - dArr) / bedHop.dTuck);
          mk.x = bedHop.x1; mk.y = bedHop.y1; mk.jy = 0;
          bedHop.capOn = true; bedHop.tuck = easeIO(u);
        } else {
          mk.x = bedHop.x1; mk.y = bedHop.y1; mk.jy = 0; bedHop = null;
        }
      } else {
        if (bedHop.t < bedHop.dUntuck) {
          bedHop.ph = 'untuck';
          const u = Math.min(1, bedHop.t / bedHop.dUntuck);
          bedHop.untU = u;
          mk.x = bedHop.x0; mk.y = bedHop.y0; mk.jy = 0;
          bedHop.tuck = 1 - easeIO(u); bedHop.capOn = u < 0.55;
        } else if (bedHop.t < bedHop.dUntuck + bedHop.dHop) {
          bedHop.ph = 'hop';
          bedHop.untU = 1;
          const u = Math.min(1, (bedHop.t - bedHop.dUntuck) / bedHop.dHop), ke = easeIO(u);
          mk.x = bedHop.x0 + (bedHop.bx - bedHop.x0) * ke;
          mk.y = bedHop.y0 + (bedHop.by - bedHop.y0) * ke;
          mk.jy = -Math.round(Math.sin(Math.pow(u, 0.9) * Math.PI) * 12);
          bedHop.tuck = 0; bedHop.capOn = false;
        } else if (bedHop.t < bedHop.dUntuck + bedHop.dHop + bedHop.dWalk) {
          if (!bedHop.landed) {
            bedHop.landed = true; squish(1.10, 0.91);
            fx.spawn('puff', bedHop.bx, bedHop.by + 1, { r0: 1.5, r1: 4.5, c: '#dfd3c0', life: 0.35, alpha: 0.55 });
          }
          bedHop.ph = 'walk';
          bedHop.untU = 1;
          const u = easeIO(Math.min(1, (bedHop.t - bedHop.dUntuck - bedHop.dHop) / bedHop.dWalk));
          mk.x = bedHop.bx + (bedHop.x1 - bedHop.bx) * u;
          mk.y = bedHop.by + (bedHop.y1 - bedHop.by) * u;
          mk.jy = 0; bedHop.tuck = 0; bedHop.capOn = false;
        } else {
          mk.x = bedHop.x1; mk.y = bedHop.y1; mk.jy = 0; bedHop = null; squish(1.06, 0.95);
          if (!mk.act) act('stretch');
        }
      }
    }
    else if (!showerSt) { const inBed = s.sleeping && room === 'zal', sl = inBed && (ROOMS.spots('zal', s.home.items) || {}).sleep; mk.x = inBed ? (sl ? sl[0] : 40) : rest.x; mk.y = inBed ? (sl ? sl[1] : 236) : rest.y; }
    if (showerSt) showerTick(dt);
    if (mic.on) micTick(dt);
    if (tool) toolTick(dt);
    thingsTick(dt);
    if (watering) {
      const s = Math.min(4, Math.max(0, (watering.stg !== undefined ? watering.stg : (typeof GAME !== 'undefined' && GAME.treeStage ? GAME.treeStage() : 4)) | 0));
      if (watering.hold && (!trip || trip.kind !== 'waterPalm')) {
        watering = null;
      } else if (watering.hold) {
        if (trip.ph === 'go') {
          watering.t = 0;
          lookAt(26, 224, 0.3);
        } else if (trip.ph === 'do') {
          watering.t = trip.t;
          lookAt(26, 224, 0.4);
          if (watering.t > 0.28 && watering.t < 1.92) {
            const cg = waterCanGeom(mk.sp);
            watering.acc = (watering.acc || 0) + dt;
            while (watering.acc >= 0.032) {
              watering.acc -= 0.032;
              fx.spawn('drop', cg.spoutX + rnd(-1, 1), cg.spoutY, {
                vx: rnd(-14, -3), vy: rnd(14, 34), g: 320, life: 0.9,
                floor: Math.max(242, cg.spoutY + 12) + rnd(-2, 3)
              });
              if (Math.random() < 0.35) {
                fx.spawn('spark', 24 + rnd(-8, 8), 232 + rnd(-10, 6), { vx: rnd(-4, 4), vy: rnd(-14, -6), life: 0.45, c: '#d8f4ff' });
              }
            }
          }
        }
      } else {
        watering.t += dt;
        lookAt(26, 224, 0.4);
        if (watering.t > 0.25 && watering.t < 1.85) {
          const cg = waterCanGeom(mk.sp);
          watering.acc = (watering.acc || 0) + dt;
          while (watering.acc >= 0.032) {
            watering.acc -= 0.032;
            fx.spawn('drop', cg.spoutX + rnd(-1, 1), cg.spoutY, {
              vx: rnd(-14, -3), vy: rnd(14, 34), g: 320, life: 0.9,
              floor: Math.max(242, cg.spoutY + 12) + rnd(-2, 3)
            });
            if (Math.random() < 0.32) {
              fx.spawn('spark', 24 + rnd(-8, 8), 232 + rnd(-10, 6), { vx: rnd(-4, 4), vy: rnd(-14, -6), life: 0.45, c: '#d8f4ff' });
            }
          }
        }
        if (watering.t > 2.3) watering = null;
      }
    }
    for (const b of foam) if (b.k < 1) b.k = Math.min(1, b.k + dt * 7);
    if (room === 'balcony') { syncTree(); fallTick(dt); }
    if (press && press.fr && press.fr.kind === 'pillow' && !press.held && press.moved < 12 && t - press.t > 0.45) { press.held = true; FRIENDS.hold(press.fr.id); }
    FRIENDS.update(dt); if (typeof CHEEPS !== 'undefined' && CHEEPS.update) CHEEPS.update(dt); GAGS.update(dt); if (typeof ALBUM !== 'undefined') ALBUM.update(dt); DUCKS.update(dt); SEASONS.update(dt); if (typeof ROUTINE !== 'undefined' && APP.scene === 'home') ROUTINE.tick(dt);
    if (trip && trip.ride) { const o = GAGS.view().vac; trip.mx = o.x; trip.my = o.y - VAC_TOP; trip.shY = null; if (o.dx) trip.dir = o.dx; mk.x = trip.mx; mk.y = trip.my; } // stays on top of the vacuum
    if (!busy() && APP.scene === 'home') {
      mk.nextIdle -= dt; if (mk.nextIdle <= 0) { idleAct(); mk.nextIdle = rnd(2.8, 6.0); }
      mk.nextTalk -= dt; if (mk.nextTalk <= 0) { if (!FRIENDS.busy()) idleTalk(); mk.nextTalk = rnd(14, 24); } // not over a friend's scene
    }
    if (s.st.clean < 30 && !showerSt) { mk.flyT -= dt; if (mk.flyT <= 0) { mk.flyT = rnd(4, 8); AUDIO.play('fly'); } }
    fx.update(dt, (p) => { if (p.type === 'drop' && Math.random() < 0.5) fx.spawn('crumb', p.x, p.y, { c: '#bfe6ff', vx: rnd(-20, 20), vy: rnd(-30, -10), g: 300, life: 0.25, layer: p.layer || 0 }); });
    if (flash > 0) flash = Math.max(0, flash - dt * 3);
    positionUI();
  }
  function idleAct() {
    if (mk.fearT > 0) return;
    const s = S(), st = s.st, f = GAME.fat(); const skuf = f >= 0.72;
    const ph = typeof ROOMS !== 'undefined' && ROOMS.phase ? ROOMS.phase() : 'day';
    const isNight = ph === 'night', isCold = isNight || ph === 'evening' || (typeof SEASONS !== 'undefined' && SEASONS.id && (SEASONS.id() === 'winter' || SEASONS.id() === 'newyear'));
    const gv = typeof GAGS !== 'undefined' && GAGS.view ? GAGS.view() : {};
    const winOpen = gv.win && gv.win[room] > 0.3;
    const curtOpen = !(gv.curtain >= 0.5);
    const ovenReady = room === 'kitchen' && typeof GAME !== 'undefined' && GAME.ovenInfo && GAME.ovenInfo().st === 'ready';
    const W = [['look', 2.0], ['peek', 1.2], ['sway', st.fun > 45 && st.energy > 30 ? 1.5 : 0.4], ['stroll', room !== 'bath' && st.energy > 28 && !preview && !UI.sheetOpen && !FRIENDS.busy() ? 2.1 : 0], ['wave', 1.0], ['scratch', 1.2], ['think', 0.9], ['shrug', 0.6], ['hop', (st.fun > 60 || ovenReady) ? 1.4 : 0.2], ['dance', st.fun > 75 && st.energy > 45 ? 1.0 : 0], ['joyBounce', st.fun > 75 && st.energy > 55 ? 1.5 : 0], ['hungrySniff', st.food < 35 ? 2.6 : 0], ['drowsyNod', (st.energy < 35 || isNight) ? 2.6 : 0], ['dirtyShudder', st.clean < 35 ? 2.6 : 0], ['warmPaws', room === 'zal' && isCold ? 1.8 : 0], ['watchSky', (room === 'zal' && curtOpen) || room === 'balcony' ? 1.6 : 0], ['sunBask', ph === 'day' && ((room === 'zal' && curtOpen) || room === 'balcony') ? 1.5 : 0], ['chillyShiver', winOpen && isCold ? 2.2 : 0], ['belly', (f > 0.3 || st.food < 40) ? 1.8 : 0.4], ['rub', skuf ? 2.0 : 0], ['yawn', (st.energy < 38 || isNight) ? 2.4 : 0.35], ['sad', (st.food < 20 || st.fun < 20) ? 2.2 : 0], ['tv', room === 'zal' && tvOn ? 1.4 : 0]];
    let sum = 0; for (const w of W) sum += w[1]; let r = Math.random() * sum; for (const [n, w] of W) { r -= w; if (r <= 0) {
      if (n === 'stroll') {
        const maxX = room === 'balcony' ? 108 : 154;
        const dir = mk.x < 52 ? 1 : mk.x > maxX - 24 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        const tx = Math.max(26, Math.min(maxX, Math.round(mk.x + dir * rnd(28, 52))));
        const ty = Math.round(rnd(246, Math.min(286, maxWalkY() - 6)));
        if (walkTo(tx, ty, () => { if (!busy()) act(pick(['look', 'peek', 'sway']), { filler: 1 }); }, true)) {
          if (trip && trip.kind === 'walk') trip.filler = true;
        }
        return;
      }
      act(n, { filler: 1 }); return;
    } } // Round 17: a fidget — «живёт сам» may drop it
  }
  function dropFiller() { if (mk.act && mk.act.filler) mk.act = null; if (trip && trip.kind === 'walk' && trip.filler) { rest.x = trip.mx; rest.y = trip.my; trip = null; } }
  const OFF_TOPIC = ['Интереееесный Вариаант', 'Это мой любимый персонаж - ГУМБА!!'];
  function wantLine(w) {
    if (!w) return 'Хочу кое-что!';
    if (w.type === 'food') { const f = DATA.FOODS[w.id]; return f ? 'Хочу ' + (f.acc || f.name.toLowerCase()) + '!' : 'Хочу кое-что!'; }
    return { play: 'Давай поиграем в игру!', pet: 'Погладь меня по голове!', wash: 'Хочу в душ ш мыльной пеной!', harvest: 'Шорви мне банан ш дерева!', tickle: 'Пощекочи мне пузико!' }[w.type] || 'Хочу кое-что!';
  }
  function idleTalk() {
    const s = S(), st = s.st; let pool = L.idle;
    if (s.want && Math.random() < 0.45) { say(wantLine(s.want)); return; }
    if (!GAME.ageDef().babble && Math.random() < 0.35) { say(pick(OFF_TOPIC)); return; }
    if (st.food < 25) pool = L.hungry; else if (st.energy < 20) pool = L.tired; else if (st.clean < 25) pool = L.dirty; else if (st.fun < 25) pool = L.bored;
    else if (GAME.dirtyClothes && L.dirtyCloth && Object.values(s.wear || {}).some((id) => id && GAME.isClothDirty(id)) && Math.random() < 0.45) pool = L.dirtyCloth;
    else if (GAME.isSkuf() && !GAME.ageDef().babble && Math.random() < 0.65) pool = L.skuf;
    else if (GAME.ageDef().babble && Math.random() < 0.55) { whine(); return; }
    else if (GAME.ageDef().lines && Math.random() < 0.6) pool = L[GAME.ageDef().lines];
    else if (Math.random() < 0.25) return;
    say(pick(pool));
  }
  const lisp = (s) => String(s).replace(/с/g, 'ш').replace(/С/g, 'Ш');
  function sayBubble(text, dur = 2400) {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return 0;
    if (S().sleeping) return 0;
    lastSay = t;
    text = lisp(text);
    const sec = Math.max(0.8, dur / 1000);
    AUDIO.play('boop');
    mk.talk = { t: 0, dur: Math.min(1.4, sec) };
    const ty = topY();
    UI.bubble(text, mk.x, headTop() + ty - 12 - camY, dur);
    bubbleOn = true;
    return sec;
  }
  // Text-only speech bubble for Cheeps reactions (never calls AUDIO.say() or touches voicebank)
  function quip(text, mood, dur = 2600) {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return 0;
    if (S().sleeping) return 0;
    const sec = sayBubble(text, dur);
    if (mood === 'happy') face('happy', 'smile', Math.min(1.2, sec));
    else if (mood === 'wide' || mood === 'scared') face('wide', 'o', Math.min(1.2, sec));
    else if (mood === 'sad' || mood === 'disgust') face('closed', 'wavy', Math.min(1.2, sec));
    return sec;
  }
  function onBoogerCleaned() {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return;
    if (S().sleeping) return;
    if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.abibyanLine) {
      const ln = CHEEPS_LINES.abibyanLine('boogerClean');
      if (ln) say(ln.text, 'sad', { dur: 2800, face: true });
    }
  }
  function cheepsReact(kind, cx, cy) {
    if (S().sleeping) return;
    if (cx !== undefined && cy !== undefined) lookAt(cx, cy, 1.4);
    const dir = cx !== undefined ? (Math.sign(cx - mk.x) || 1) : 1;
    if (kind === 'ambush') {
      face('wide', 'o', 0.9); hop(88); squish(1.13, 0.88, -dir * 0.06);
      fx.spawn('drop', mk.x + dir * 10, headTop() + 6, { c: '#8ad8ff', vx: dir * 10, vy: -18, g: 160, life: 0.45 });
    } else if (kind === 'boogerHit' || kind === 'boogerHitNaked') {
      face('closed', 'wavy', 1.1); squish(1.15, 0.86, -dir * 0.07);
    } else if (kind === 'shiv') {
      face('wide', 'o', 1.2); hop(70); squish(0.90, 1.12, -dir * 0.08);
      fx.spawn('drop', mk.x - dir * 10, headTop() + 8, { c: '#8ad8ff', vx: -dir * 12, vy: -20, g: 160, life: 0.5 });
    } else if (kind === 'shoo') {
      face('happy', 'laugh', 1.0); hop(75); squish(0.92, 1.09, dir * 0.04);
      for (let i = 0; i < 3; i++) fx.spawn('spark', mk.x + rnd(-12, 12), headTop() + rnd(0, 20), { vy: -14, life: 0.45 });
    } else if (kind === 'raidBusted') {
      face('closed', 'wavy', 1.2); squish(1.12, 0.89);
    }
  }
  function say(text, mood, opts) {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return;
    if (S().sleeping && !(opts && opts.force)) return 0;
    lastSay = t;
    text = lisp(text);
    if (!mood && S().st.energy < 20) mood = 'tired';
    const r = AUDIO.say(text, { mood }); let dur = (r && r.dur) || 0; if (!dur) dur = Math.min(2.2, 0.35 + text.length * 0.045);
    if (!S().sleeping) mk.talk = { t: 0, dur: Math.max(0.45, dur), env: r && r.env };
    const ty = topY();
    UI.bubble(text, mk.x, headTop() + ty - 12 - camY, Math.max((opts && opts.dur) || 2300, dur * 1000 + 1400)); bubbleOn = true;
    if (opts && opts.face) {
      const fd = Math.min(1.2, Math.max(0.8, dur));
      if (mood === 'happy') face('happy', 'smile', fd);
      else if (mood === 'wide' || mood === 'scared') face('wide', 'o', fd);
      else if (mood === 'sad' || mood === 'disgust') face('closed', 'wavy', fd);
    } else if (mood === 'happy') face('happy', null, Math.max(0.8, dur));
    return dur;
  }
  function stopTalk(hideBub) {
    mk.talk = null;
    if (hideBub) { UI.hideBubble(); bubbleOn = false; }
  }
  // Кроха and Малыш don't talk yet: a whiny «Э-э-э-э-э!» (synth cry, no voice clip) and the head shaking
  function whine(o) {
    if ((APP.scene !== 'home' && APP.scene !== 'boot') || S().sleeping) return; lastSay = t;
    if (mk.talk) { mk.talk = null; AUDIO.hush(); } mk.face = null; // a whine cuts in: he stops talking, the cry is on his face (r22: the long hello after the gift)
    const ty = topY();
    AUDIO.play('whine'); if (!o || !o.noAct) act('whine'); UI.bubble('Э-э-э-э-э!', mk.x, headTop() + ty - 12 - camY, 1900); bubbleOn = true;
  }
  const HAT_TOP = { bday_hat: 24, party_hat: 20, viking: 18, tophat: 14, sombrero: 14, halo: 13, nightcap: 12, cowboy: 8, crown: 8, propeller: 8, fedora: 7, beret: 6 };
  function headTop() { const sp = mk.sp; let y = mk.y + mk.jy + (sp ? sp.head.y - sp.head.ry : -100); const h = clothes().hat; if (h) { const hs = sp ? sp.head.ry / 15 : GAME.ageDef().s; y -= Math.round((HAT_TOP[h] || 5) * hs); } return y; }
  function mouthPos() { const sp = mk.sp; return { x: mk.x, y: mk.y + mk.jy + (sp ? sp.mouth.y : -67) + 1 }; }
  function lookAt(x, y, dur) { const sp = mk.sp; const hy = mk.y + (sp ? sp.head.y : -80); const dx = x - mk.x, dy = y - hy; mk.look = [Math.abs(dx) < 10 ? 0 : Math.sign(dx), dy > 14 ? 1 : dy < -22 ? -1 : 0]; mk.lookUntil = t + dur; }
  function positionUI() {
    const ty = topY();
    if (bubbleOn) bubbleOn = UI.bubbleTick(mk.x, headTop() + ty - 12 - camY);
    if (typeof CHEEPS !== 'undefined' && CHEEPS.positionUI) CHEEPS.positionUI();
  }

  // ---------- render ----------
  function render(ctx) {
    renderScene();
    ctx.imageSmoothingEnabled = false;
    const curCv = getCv();
    const curH = (curCv && curCv.height) || RH;
    if (trans) {
      const k = Math.min(1, trans.t / trans.dur), e = 1 - Math.pow(1 - k, 3), d = trans.dir;
      ctx.fillStyle = '#3a2216';
      ctx.fillRect(0, 0, RW, curH);
      const sx = Math.round(-d * e * RW), ox = Math.round(d * (1 - e) * RW);
      ctx.drawImage(snapC, sx, 0);
      ctx.drawImage(off, ox, 0);
      // warm 3-px pixel doorframe mullion moving cleanly along the seam
      const seamX = d > 0 ? ox - 2 : ox + RW - 1;
      ctx.fillStyle = '#28160c'; ctx.fillRect(seamX, 0, 1, curH);
      ctx.fillStyle = '#6e4428'; ctx.fillRect(seamX + 1, 0, 1, curH);
      ctx.fillStyle = '#4a2d1b'; ctx.fillRect(seamX + 2, 0, 1, curH);
      const dd = (trans.toDark || 0) - (trans.fromDark || 0);
      if (Math.abs(dd) > 0.15) {
        ctx.save();
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.14 * Math.abs(dd);
        ctx.fillStyle = dd > 0 ? '#1e1a2e' : '#fff6e2';
        ctx.fillRect(0, 0, RW, curH);
        ctx.restore();
      }
    } else {
      const cy = Math.round(camY);
      if (cy) {
        const fl = ROOMS.floorExt && ROOMS.floorExt(room, 2);
        const mc = fl && fl.mean ? 'rgb(' + fl.mean.map((v) => Math.round(v)).join(',') + ')' : curRoomTheme().hdr;
        ctx.fillStyle = mc;
        ctx.fillRect(0, curH - cy, RW, cy);
        if (fl && fl.cv) {
          const stripH = 48, sy = Math.max(0, Math.min(fl.cv.height - stripH, (ROOMS.RH || 320) - stripH));
          for (let fy = curH - cy; fy < curH; fy += stripH) {
            const dh = Math.min(stripH, curH - fy);
            ctx.drawImage(fl.cv, 0, sy, RW, dh, 0, fy, RW, dh);
          }
          const extDk = roomDarkFactor(room);
          ROOMS.ambient(ctx, room, extDk, curH, curH - cy);
          if (extDk > 0.02 && ROOMS.nightStrip) {
            ctx.save();
            ctx.globalCompositeOperation = 'multiply';
            ROOMS.fillPattern(ctx, ROOMS.nightStrip(extDk, cy), 0, curH - cy, RW, cy, 0, curH - cy);
            ctx.restore();
          }
        }
      }
      ctx.drawImage(off, 0, -cy);
      const hdrH = curHeaderY();
      if (hdrH > 0 && !trans && cy > 0) {
        ctx.drawImage(off, 0, 0, RW, hdrH, 0, 0, RW, hdrH);
        if (cy > topY() - hdrH) {
          ctx.save();
          for (let fy = 0; fy < 12; fy++) {
            ctx.globalAlpha = 0.85 * (1 - fy / 12);
            ctx.drawImage(off, 0, 0, RW, 1, 0, hdrH + fy, RW, 1);
          }
          ctx.restore();
        }
      }
    }
    if (flash > 0) {
      const f = Math.min(1, flash), fe = f * f;
      ctx.globalAlpha = fe;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, RW, curH);
      if (f > 0.15) {
        ctx.globalAlpha = Math.min(0.45, f * 0.42);
        ctx.fillStyle = '#fff8e8';
        ctx.fillRect(0, 0, RW, 4); ctx.fillRect(0, curH - 4, RW, 4);
        ctx.fillRect(0, 0, 4, curH); ctx.fillRect(RW - 4, 0, 4, curH);
      }
      ctx.globalAlpha = 1;
    }
  }
  function mirrorMe(pp, sp) {
    if (trans) return null;
    const s = S();
    const hasBooger = !showerSt && !!(s.cheeps && (s.cheeps.furBooger || (s.cheeps.clothBooger && Object.values(s.wear || {}).some(Boolean))));
    if (room === 'bath') {
      const mAct = !!(mk.act && mk.act.name === 'mirror');
      if (!mAct && mk.x <= 96) return null;
      const k = mAct ? 0.85 : Math.max(0, Math.min(1, (58 - Math.abs(mk.x - 154)) / 24));
      if (!k) return null;
      const e = SPR.get(Object.assign({}, pp, { s: Math.round(pp.s * 0.66 * 100) / 100, back: 0, wdir: 0 }), 'mirror', true);
      return { e, x: mk.x, y: mk.y, jy: mk.jy, k, posing: mAct, booger: hasBooger, shine: 0 };
    }
    const posing = !!(trip && trip.kind === 'mirror' && trip.ph === 'do');
    const dist = Math.abs(mk.x - 51);
    const k = posing ? 1 : Math.max(0, Math.min(1, (44 - dist) / 18));
    if (!k) return null;
    const refBack = (posing || pp.back || (mk.act && !pp.back)) ? 0 : 1;
    const e = SPR.get(Object.assign({}, pp, { s: Math.round(pp.s * 0.68 * 100) / 100, back: refBack, wdir: posing ? 0 : pp.wdir }), 'mirror', true);
    return { e, x: mk.x, y: mk.y, jy: mk.jy, k, posing, booger: !refBack && hasBooger, shine: posing ? Math.min(1, (trip.pt || 0) / 0.8) : 0 };
  }
  function renderScene() {
    if (typeof DUCKS !== 'undefined' && DUCKS.startFrame) DUCKS.startFrame();
    const curCv = getCv();
    const curH = (curCv && curCv.height) || RH;
    ensureOffH(curH);
    const ty = topY(), pad = ty;
    const s = S(), H = s.home, c = oc; const f = GAME.fat();
    c.save();
    try {
    if (ty > 0) c.translate(0, ty);
    c.clearRect(0, -ty, RW, curH);
    const roomH = curH - ty;
    const bgCv = ROOMS.build(room, H, roomH);
    const pp = params(), sp = mk.sp = SPR.get(pp), lDark = roomDarkFactor(room);
    const wcLid = (trip && trip.kind === 'toilet') ? (trip.ph === 'sit' ? ease(trip.t / 0.45) : trip.ph === 'do' ? 1 : trip.ph === 'back' ? 1 - ease(trip.t / ((trip.D && trip.D.lead) || 0.35)) : 0) : 0;
    const oAnim = (trip && trip.kind === 'oven' && trip.oven) ? trip.oven : (ovenTake ? { door: ovenTake.door, pot: ovenTake.popped ? 'none' : 'idle', heat: 0 } : null);
    const gView = GAGS.view();
    const shIn = !!(showerSt && showerSt.inside), shDoor = showerSt ? (showerSt.door || 0) : 0;
    const chInSh = typeof CHEEPS !== 'undefined' && CHEEPS.inShower ? CHEEPS.inShower() : false;
    const chDoor = typeof CHEEPS !== 'undefined' && CHEEPS.showerDoor ? CHEEPS.showerDoor() : 0;
    const dynSt = { lDark, me: (room === 'hall' || room === 'bath') ? mirrorMe(pp, sp) : null, cheepsRef: (typeof CHEEPS !== 'undefined' && CHEEPS.mirrorSprite) ? CHEEPS.mirrorSprite(room) : null, tvOn, light: s.light, zalSpots: zalSpotsOn(), treeSlots: tree, front: GAGS.front(), g: gView, lamp: kitchenLamp, kitchenFloorLamp: !!th.kitchenFloorLamp, bathLight, bathSteam: th.bathSteam || 0, mkX: mk.x, mkY: mk.y, showerOn: !!showerSt, showerInside: shIn, showerDoor: Math.max(shDoor, chDoor), showerWet: th.bathSteam || 0, cheepsInShower: chInSh, sleeping: s.sleeping, th, balLamp: balLampOn(), balLantern: balLanternOn(), balTop: balTopOn(), balBot: balBotOn(), balLanternPop: th.balLanternPop || 0, balTopPop: th.balTopPop || 0, balBotPop: th.balBotPop || 0, telPeek: th.telPeek || 0, radio: !!th.radio, guitar: guitarCase(), bagDx: bagDx(), sbOn: sbOn(), tvGame: tvGame(), con: trip && trip.con, sconces: th.sconces, plafond: th.plafond, fridge: trip && trip.kind === 'fridge' ? trip.door : 0, aidOpen: trip && trip.kind === 'heistAid' ? (trip.aidDoor || 0) : 0, washCollect: (trip && trip.kind === 'washCollect' && trip.ph === 'do') ? Math.sin(Math.min(1, trip.t / (trip.D.dur || 0.55)) * Math.PI) : 0, wcLid, spongeHeld: !!(tool && tool.kind === 'soap' && !tool.back), spongeWig: th.spongeWig || 0, ovenAnim: oAnim, chairDx, palmWet: th.palmWet || 0, palmBounce: th.palmBounce || 0 };
    const nightSt = { g: gView, th, light: s.light, zalSpots: zalSpotsOn(), bathLight, sconces: th.sconces, plafond: th.plafond, lamp: kitchenLamp, kitchenFloorLamp: !!th.kitchenFloorLamp, balLamp: balLampOn(), balLantern: balLanternOn(), balTop: balTopOn(), balBot: balBotOn(), balLanternPop: th.balLanternPop || 0, balTopPop: th.balTopPop || 0, balBotPop: th.balBotPop || 0, radio: !!th.radio, tvOn, tvGame: tvGame(), con: trip && trip.con, fridge: trip && trip.kind === 'fridge' ? trip.door : 0, ovenAnim: oAnim, dim: lDark < 0.72, dark: lDark, mkX: mk.x };
    const curt = (gView && gView.curtain) || 0;
    const splitSky = lDark > 0.01 && (room === 'balcony' || (room === 'zal' && curt < 0.95));

    const drawBackdrop = (tc, tP) => {
      if (!(splitSky && room === 'balcony')) tc.drawImage(bgCv, 0, 0);
      if (pad > 0) {
        if (room === 'kitchen') {
          tc.fillStyle = '#ece7e0'; tc.fillRect(0, -pad, RW, pad);
        } else if (room === 'bath') {
          tc.fillStyle = '#efebe6'; tc.fillRect(0, -pad, RW, pad);
        } else if (room === 'hall') {
          tc.fillStyle = '#3e2416'; tc.fillRect(0, -pad, RW, pad);
        } else if (room === 'balcony') {
          if (!balCeilC || balCeilC.height !== pad) {
            balCeilC = PX.canvas(RW, pad);
            const bc = balCeilC.getContext('2d'), Pb = Painter(bc);
            Pb.r(0, 0, RW, pad, '#5a3422');
            for (let yy = 0; yy < pad; yy++) {
              const ph7 = ((yy - pad) % 7 + 7) % 7;
              if (ph7 === 0) Pb.r(0, yy, RW, 1, '#3d2317');
              else if (ph7 === 1) Pb.r(0, yy, RW, 1, '#673c27');
            }
            for (let k = 0; k < Math.round(RW * pad / 42); k++) {
              const gx = Math.floor(PX.hash(k, 1, 13) * RW), gy = Math.floor(PX.hash(k, 2, 13) * pad);
              if (((gy - pad) % 7 + 7) % 7 > 1) Pb.r(gx, gy, 2 + (k % 4), 1, '#4c2c1c');
            }
          }
          tc.drawImage(balCeilC, 0, -pad);
        } else {
          tc.drawImage(bgCv, 0, 0, RW, 1, 0, -pad, RW, pad);
        }
      }
      ROOMS.dyn(tc, room, H, t, splitSky ? Object.assign({}, dynSt, { skipOutdoor: true }) : dynSt);
      if (room === 'balcony') drawYardBack(tc);
    };
    const drawActors = (tc, tP) => {
      const fgPar = trans ? Math.round(trans.dir * (1 - (1 - Math.pow(1 - Math.min(1, trans.t / trans.dur), 3))) * 14) : 0;
      if (fgPar) { tc.save(); tc.translate(fgPar, 0); }
      GAGS.draw(tc, tP, 'floor');
      if (room === 'bath' && !shIn && !chInSh) drawStool(tc, 'bathHome');
      DASHA.draw(tc, tP, 'back');
      if (typeof CHEEPS !== 'undefined' && CHEEPS.render) CHEEPS.render(tc, tP, 'back');
      if (room === 'bath' && chInSh && !shIn && typeof BATH !== 'undefined' && BATH.drawCabinFront) {
        BATH.drawCabinFront(tc, tP, H, t, Math.max(shDoor, chDoor), th.bathSteam || 0, true);
        drawStool(tc, 'bathHome');
      }
      FRIENDS.render(tc, tP, 'back');
      if (typeof DUCKS !== 'undefined' && DUCKS.render) DUCKS.render(tc, tP, (d) => d.y <= mk.y);
      GAGS.draw(tc, tP, 'mid');
      if (trip && trip.kind === 'guitar') drawGuitar(tc, null, 0, 0, false);
      drawStool(tc, false);
      let dx = 0;
      if (mk.act && mk.act.def.wig) dx = Math.round(Math.sin(t * 38) * mk.act.def.wig);
      if ((mk.act && mk.act.name === 'wipePaws') || (showerSt && showerSt.ph === 'wipeMat')) dx += Math.round(Math.sin(t * 22) * 1.5);
      if (mk.dizzy > 0) dx = Math.round(Math.sin(t * 5) * 2);
      if (mk.fearT > 0) dx = (Math.floor(t * 42) & 1) ? 1 : -1;
      if (trip && trip.ph === 'do' && trip.kind !== 'pc' && trip.kind !== 'stove' && trip.kind !== 'mirror' && trip.kind !== 'guitar' && trip.kind !== 'console' && trip.kind !== 'heistAid') dx = Math.round(Math.sin(t * 22));
      const inBed = (room === 'zal') && (bedHop ? (bedHop.ph === 'arrange' || bedHop.ph === 'tuck' || bedHop.ph === 'untuck') : !!s.sleeping);
      const bedTuck = bedHop ? (bedHop.tuck || 0) : (inBed ? 1 : 0);
      const lift = mk.jy + (mk.walkY || 0); const sk = Math.max(0.45, 1 + lift / 90), shY = inBed ? null : trip ? trip.shY : mk.y; mk.shY = shY;
      const hid = DASHA.hideMk();
      if (shIn && room === 'bath') {
        tc.save(); tc.beginPath(); tc.rect(51, 38, 78, 164); tc.clip();
        drawShowerLayer(tc, 0);
        fx.draw(tc, tP, 2);
        tc.restore();
      } else if (showerSt && !shIn && room === 'bath') {
        tc.save(); tc.beginPath(); tc.rect(51, 38, 78, 164); tc.clip();
        drawShowerLayer(tc, 0);
        fx.draw(tc, tP, 2);
        drawStream(tc);
        drawShowerLayer(tc, 1);
        fx.draw(tc, tP, 3);
        tc.restore();
      }
      if (!inBed && shY !== null && !hid) {
        const ks = sp.s / 1.2;
        if (shIn) {
          const sA = showerSt && (showerSt.ph === 'hopIn' || showerSt.ph === 'hopOut') ? Math.max(0.04, 0.18 * (1 - Math.abs(mk.jy) / 28)) : 0.18;
          tP.shadow(mk.x, 200, 14 * ks, 2.5, sA);
        } else {
          const sA = showerSt && (showerSt.ph === 'hopIn' || showerSt.ph === 'hopOut') ? Math.max(0.04, 0.2 * sk * (1 - Math.abs(mk.jy) / 30)) : 0.2 * sk;
          const rx = (20 + 13 * f) * sk * ks * (mk.sx || 1), ry = 4.2 * sk * Math.sqrt(ks);
          tP.shadow(mk.x, shY + 1, rx, ry, sA);
          tP.shadow(mk.x, shY + 1, rx * 0.66, ry * 0.7, sA);
        }
      }
      const x0 = Math.round(mk.x - sp.ox + dx), y0 = Math.round(mk.y + mk.jy - sp.oy); mk.x0 = x0; mk.y0 = y0;
      if (trip && trip.kind === 'oven' && trip.oven && trip.oven.pot === 'counter') { const pi = ART.food('roast'); if (pi) tc.drawImage(pi, 72, 148); }
      const isShHop = !!(showerSt && (showerSt.ph === 'hopIn' || showerSt.ph === 'hopOut'));
      if (shIn && room === 'bath') {
        tc.save(); tc.beginPath();
        if (isShHop) tc.rect(51, 20, 78, 214);
        else tc.rect(51, 38, 78, 174);
        tc.clip();
      }
      if (!hid) {
        const noXform = (trip && trip.kind === 'guitar' && trip.ph === 'do');
        const rUse = inBed ? 0 : mk.rot;
        const leanX = noXform ? 0 : Math.round((rUse || 0) * 8);
        const wy = Math.round(mk.walkY);
        if (noXform || (Math.abs(mk.sx - 1) <= 0.003 && Math.abs(mk.sy - 1) <= 0.003)) {
          tc.drawImage(sp.cv, x0 + leanX, y0 + wy);
        } else {
          const ax = Math.round(mk.x + dx + leanX), ay = Math.round(mk.y + mk.jy + wy);
          tc.save();
          tc.imageSmoothingEnabled = false;
          tc.translate(ax, ay);
          tc.scale(mk.sx, mk.sy);
          tc.drawImage(sp.cv, -sp.ox, -sp.oy);
          tc.restore();
        }
      }
      if (trip && trip.kind === 'oven' && trip.oven && trip.oven.pot === 'held') { const pi = ART.food('roast'); if (pi) tc.drawImage(pi, Math.round(mk.x + dx - pi.width / 2), Math.round(mk.y + mk.jy - 42 * GAME.ageDef().s)); }
      if (room === 'zal' && gView.knob && gView.knob.st === 'held') { const hr = sp.handR || sp.handL; ZAL.knobUp(tP, Math.round(mk.x + dx + (hr ? hr.x : 6)) - 2, Math.round(mk.y + mk.jy + (hr ? hr.y : -30)) - 4, ZAL.KBROWN); }
      if (phoneOn()) drawPhone(tc, sp);
      if (trip && trip.kind === 'console' && (trip.ph === 'do' || trip.ph === 'wait')) drawPad(tc, sp);
      if (trip && trip.kind === 'guitar') drawGuitar(tc, sp, x0, y0, true);
      if (watering) drawCan(tc, sp);
      if (foam.length) drawFoam(tc, mk.x + dx, mk.y + mk.jy);
      if (!hid && (!showerSt || !showerSt.boogerRinsed) && s.cheeps && (s.cheeps.furBooger || (s.cheeps.clothBooger && Object.values(s.wear || {}).some(Boolean))) && typeof CHEEPS_ART !== 'undefined' && CHEEPS_ART.booger) {
        const bg = CHEEPS_ART.booger(true);
        const by = Math.round(mk.y + mk.jy + (sp && sp.body ? sp.body.y - 4 : -28));
        tc.drawImage(bg, Math.round(mk.x + dx - 6), by);
      }
      if (shIn && room === 'bath') tc.restore();
      drawStool(tc, true);
      if (shIn && showerSt && room === 'bath') {
        tc.save(); tc.beginPath(); tc.rect(51, 38, 78, 164); tc.clip();
        drawStream(tc);
        drawShowerLayer(tc, 1);
        fx.draw(tc, tP, 3);
        tc.restore();
      }
      FRIENDS.render(tc, tP, 'fur');
      if (inBed) ROOMS.bedFront(tc, H, mk.x, bedTuck);
      if (room === 'zal') FRIENDS.render(tc, tP, 'hug');
      if (s.st.clean < 20 && !showerSt) drawStink(tc);
      if (typeof CHEEPS !== 'undefined' && CHEEPS.render) CHEEPS.render(tc, tP, 'front');
      ROOMS.front(tc, room, H, t, { mkY: mk.y, showerInside: shIn, showerDoor: Math.max(shDoor, chDoor), showerWet: th.bathSteam || 0, cheepsInShower: chInSh, behind: !!((trip && trip.kind === 'fridge' && !trip.climb && !trip.heistHold && trip.my < 250) || (room === 'kitchen' && FRIENDS.behindTable && FRIENDS.behindTable())), seat: trip && trip.kind === 'pc' ? trip.seat : 0, aidOpen: trip && trip.kind === 'heistAid' ? (trip.aidDoor || 0) : 0, aidTaken: !!(trip && trip.kind === 'heistAid' && trip.aidTaken), chairDx, g: gView });
      if (room === 'bath' && shIn) drawStool(tc, 'bathHome');
      if (fgPar) tc.restore();
      if (trip && trip.kind === 'heistAid' && (trip.ph === 'do' || trip.ph === 'wait')) drawHeistRod(tc, tP, sp);
      if (typeof DUCKS !== 'undefined' && DUCKS.render) DUCKS.render(tc, tP);
      GAGS.draw(tc, tP, 'top');
    };

    const drawIndoor = (tc, tP) => { drawBackdrop(tc, tP); drawActors(tc, tP); };
    const useNightBack = ROOMS.hasNightBack && ROOMS.hasNightBack(room) && (splitSky || lDark > 0.02);
    const drawDarkPass = (fn) => {
      indoorX.setTransform(1, 0, 0, 1, 0, 0);
      indoorX.clearRect(0, 0, RW, curH);
      indoorX.save();
      if (ty > 0) indoorX.translate(0, ty);
      P = inP;
      try { fn(indoorX, inP); }
      finally { P = ocP; indoorX.restore(); }
      darkX.setTransform(1, 0, 0, 1, 0, 0);
      darkX.globalCompositeOperation = 'source-over';
      darkX.clearRect(0, 0, RW, curH);
      darkX.drawImage(indoorC, 0, 0);
      ROOMS.ambient(darkX, room, lDark, curH, 0);
      ROOMS.nightDark(darkX, lDark, curH, 0);
      darkX.globalCompositeOperation = 'destination-in';
      darkX.drawImage(indoorC, 0, 0);
      darkX.globalCompositeOperation = 'source-over';
      c.drawImage(darkC, 0, -pad);
    };
    if (useNightBack) {
      if (splitSky) {
        ROOMS.outdoor(c, room, H, t, Object.assign({}, dynSt, { splitSky: true }));
        drawDarkPass(drawBackdrop);
      } else {
        if (room === 'zal') ROOMS.outdoor(c, room, H, t, dynSt);
        drawBackdrop(c, P);
        ROOMS.ambient(c, room, lDark, roomH, -pad);
        ROOMS.nightDark(c, lDark, roomH, -pad);
      }
      const splitSt = Object.assign({}, nightSt, { splitNightBack: true });
      ROOMS.nightBack(c, H, t, roomH, -pad, room, splitSt);
      drawDarkPass(drawActors);
      ROOMS.nightEmissives(c, H, t, roomH, -pad, room, splitSt);
    } else if (splitSky) {
      ROOMS.outdoor(c, room, H, t, Object.assign({}, dynSt, { splitSky: true }));
      drawDarkPass(drawIndoor);
      ROOMS.nightEmissives(c, H, t, roomH, -pad, room, nightSt);
    } else {
      if (room === 'zal') ROOMS.outdoor(c, room, H, t, dynSt);
      drawIndoor(c, P);
      ROOMS.ambient(c, room, lDark, roomH, -pad);
      if (lDark > 0.02 || (room === 'balcony' && ROOMS.skyState().dark > 0.15)) ROOMS.night(c, H, t, roomH, -pad, room, nightSt);
    }
    if (pad > 0 && lDark > 0.02 && (room === 'zal' || room === 'kitchen' || room === 'bath')) {
      const fadeEnd = room === 'bath' ? 4 : 8;
      const og = c.createLinearGradient(0, -pad, 0, fadeEnd);
      og.addColorStop(0, curRoomTheme(room).ceil);
      og.addColorStop(1, 'rgba(0,0,0,0)');
      c.save();
      c.globalAlpha = Math.min(0.95, lDark * 0.92);
      c.fillStyle = og;
      c.fillRect(0, -pad, RW, pad + fadeEnd);
      c.restore();
    }
    if (roomLightMode(room) === 'dark' && typeof DUCKS !== 'undefined' && DUCKS.renderGlow) DUCKS.renderGlow(c, P);
    if (trip && trip.kind === 'heistAid' && (trip.ph === 'do' || trip.ph === 'wait')) drawHeistRodGlow(c, P, sp);
    FRIENDS.render(c, P, 'top');
    DASHA.draw(c, P, 'top'); // Round 22: the gift box, her cake and its candlelight
    if (typeof CHEEPS !== 'undefined' && CHEEPS.render) CHEEPS.render(c, P, 'top');
    if (s.st.clean < 30 && !showerSt) drawFlies(c);
    if (mk.dizzy > 0) { const hy = headTop() + 2; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; c.drawImage(FX.G.star, Math.round(mk.x + Math.cos(a) * 18 - 3), Math.round(hy + Math.sin(a) * 4 - 3)); } }
    fx.draw(c, P, 0);
    if (tool) drawTool(c);
    } finally {
      c.restore();
    }
  }
  const streamMistC = new Map();
  function getStreamMist(topI, botI) {
    const k = topI + '|' + botI;
    let pair = streamMistC.get(k);
    if (pair) return pair;
    const spanI = Math.max(1, botI - topI);
    pair = [0, 1].map((par) => {
      const cvM = PX.canvas(45, spanI), xm = cvM.getContext('2d');
      xm.fillStyle = '#bfe6ff';
      for (let y = topI; y < botI; y += 2) {
        const u = (y - topI) / spanI, lx = Math.round(80 - u * 12), rx = Math.round(100 + u * 12);
        for (let x = lx + ((y + par) & 1); x <= rx; x += 2) xm.fillRect(x - 68, y - topI, 1, 1);
      }
      return cvM;
    });
    streamMistC.set(k, pair);
    if (streamMistC.size > 8) streamMistC.delete(streamMistC.keys().next().value);
    return pair;
  }
  function drawShowerLayer(c, layer) {
    // Strictly clipped to interior shower cabin bounds (called inside rect(51, 38, 78, 164))
    if (layer === 0) {
      for (const s of shSteam) {
        const u = s.t / s.life;
        c.globalAlpha = 0.28 * Math.sin(u * Math.PI);
        c.fillStyle = '#eef8ff';
        const rr = Math.round(s.r0 + (s.r1 - s.r0) * u);
        c.fillRect(Math.round(s.x - rr), Math.round(s.y - rr * 0.7), rr * 2, Math.max(2, Math.round(rr * 1.4)));
      }
      c.globalAlpha = 0.72;
      for (const p of shDrops) {
        if (p.layer !== 0) continue;
        c.fillStyle = p.hi ? '#dff6ff' : '#80c6f4';
        c.fillRect(Math.round(p.x), Math.round(p.y), 1, p.len);
      }
      c.globalAlpha = 1;
      return;
    }
    for (const p of shDrops) {
      if (p.layer !== 1) continue;
      c.globalAlpha = 0.78;
      c.fillStyle = p.hi ? '#f0fbff' : '#96d6fc';
      c.fillRect(Math.round(p.x), Math.round(p.y), 1, p.len);
    }
    for (const s of shSplashes) {
      const u = s.t / s.life;
      c.globalAlpha = 0.75 * (1 - u);
      c.fillStyle = s.c;
      c.fillRect(Math.round(s.x), Math.round(s.y), s.sz, s.sz);
    }
    for (const b of shBubbles) {
      const u = b.t / b.life;
      c.globalAlpha = 0.85 * Math.min(1, u * 4) * (1 - u * 0.6);
      const bx = Math.round(b.x), by = Math.round(b.y), r = b.r;
      c.fillStyle = '#dff6ff'; c.fillRect(bx - r, by - r, r * 2 + 1, r * 2 + 1);
      c.fillStyle = '#ffffff'; c.fillRect(bx - Math.max(0, r - 1), by - Math.max(0, r - 1), 1, 1);
    }
    c.globalAlpha = 1;
  }
  function drawStream(c) {
    // pixel-native Bayer-dithered mist rows + 2-tone droplets + interior tray splash ripples (strictly inside cabin!)
    const sh = showerSt;
    if (!sh || sh.t < 0.38 || sh.t > 3.30) return;
    const k = Math.min(1, (sh.t - 0.38) / 0.22) * Math.min(1, (3.30 - sh.t) / 0.22 + 0.0001);
    if (k <= 0) return;
    const top = ((ROOMS.spots('bath', S().home.items) || {}).head || [90, 50])[1];
    const bot = Math.max(top + 10, Math.min(200, headTop() + 6)), span = bot - top;
    const topI = Math.round(top), botI = Math.round(bot);
    const f4 = Math.floor(t * 14) & 3;
    c.save();
    c.globalAlpha = 0.20 * k;
    c.drawImage(getStreamMist(topI, botI)[f4 & 1], 68, topI);
    c.globalAlpha = 0.62 * k;
    for (let pass = 0; pass < 2; pass++) {
      c.fillStyle = pass ? '#e8f8ff' : '#8fd0f8';
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9, x0 = 81 + u * 18, x1 = 71 + u * 38, len = 5 + (i * 5) % 6, sp = 148 + (i * 37) % 58;
        for (let j = pass; j < 3; j += 2) {
          const ph = ((t * sp / span + i * 0.37 + j / 3) % 1), y = top + ph * span, x = Math.round(x0 + (x1 - x0) * ph);
          c.fillRect(x, Math.round(y), 1, Math.min(len, bot - y));
        }
      }
    }
    // animated splash glints strictly on the interior tray rim line (y=199, behind white apron y=200..234)
    const fy = 199, fx = Math.round(mk.x);
    for (let s = 0; s < 2; s++) {
      const sp2 = ((t * 2.4 + s * 0.5) % 1), sr = Math.round(4 + sp2 * 12);
      c.globalAlpha = 0.55 * k * (1 - sp2); c.fillStyle = '#e8f8ff';
      c.fillRect(Math.max(54, fx - sr), fy, 2, 1);
      c.fillRect(Math.min(124, fx + sr - 1), fy, 2, 1);
    }
    c.restore();
  }
  function drawFoam(c, ox, oy) {
    for (const b of foam) { const r = b.r * b.k, x = ox + b.x, y = oy + b.y; P.circ(x, y, r + 1, '#9cc6e4'); P.circ(x, y, r, '#eef8ff'); if (r > 2) P.circ(x - 0.6, y - 0.6, r - 1.2, '#ffffff'); }
    for (const b of foam) { if (b.r > 3 && b.k >= 1) P.p(ox + b.x - 1, oy + b.y - 2, '#ffffff'); }
  }
  function drawStink(c) {
    const sp = mk.sp, sc = sp ? sp.s : GAME.ageDef().s, ht = headTop(), hPx = Math.max(24, mk.y + mk.jy - ht);
    const span = Math.max(7, Math.round((sp ? Math.max(sp.body.rx, sp.head.rx) : 14 * sc) * 0.95));
    const baseY = ht + Math.round(hPx * 0.25), rise = Math.round(hPx * 0.52), wLen = Math.max(6, Math.round(hPx * 0.20));
    c.globalAlpha = 0.55;
    for (let i = 0; i < 3; i++) { const bx = mk.x + (i - 1) * span, ph = (t * 0.6 + i * 0.33) % 1; for (let j = 0; j < wLen; j++) { const y = baseY - ph * rise - j; P.p(bx + Math.sin((y + t * 20) / 3) * 1.4, y, j < (wLen >> 1) ? '#9ac05a' : '#b8d878'); } }
    c.globalAlpha = 1;
  }
  function drawFlies(c) {
    const sp = mk.sp, sc = sp ? sp.s : GAME.ageDef().s, ht = headTop(), hPx = Math.max(24, mk.y + mk.jy - ht);
    const cy = mk.y + mk.jy + (sp ? (sp.head.y + sp.body.y) * 0.5 : -hPx * 0.52);
    const rxBase = Math.max(12, Math.round((sp ? Math.max(sp.body.rx, sp.head.rx) : 14 * sc) + 7));
    const ry = Math.max(10, Math.round(hPx * 0.48));
    const n = S().st.clean < 15 ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = t * (2.2 + i * 0.4) + i * 2; const x = Math.round(mk.x + Math.cos(a * 1.3) * (rxBase + i * 3)), y = Math.round(cy + Math.sin(a * 2.1) * ry); P.r(x, y, 2, 1, '#2a2430'); P.p(x + 2, y, '#4a4450'); const w4 = Math.floor(t * 28 + i) & 3, wy = [-2, -1, 0, -1][w4]; c.globalAlpha = w4 & 1 ? 0.55 : 0.8; P.p(x, y + wy, '#e8f4ff'); P.p(x + 1, y + wy, '#e8f4ff'); c.globalAlpha = 1; }
  }
  const canSprs = [null, null, null, null, null], banRots = [null, null, null, null];
  function getCanSpr(ph) {
    if (canSprs[ph]) return canSprs[ph];
    const dy = [0, 1, 1, 2, 2][ph], sy = [5, 8, 10, 12, 14][ph], by = [6, 7, 8, 9, 10][ph];
    return (canSprs[ph] = MONKEY.sprite(26, 18, (a) => {
      const m = a.mat('can', '#5fae45');
      a.rbox(6, by, 19, Math.min(17, by + 10), 2, a.K.IT, m);
      a.tube([[7, by + 5, 1.4], [2, sy, 1.1]], a.K.IT, m);
      a.tube([[11, by, 1.0], [16, by - 4 + dy, 1.0], [21, by + 2, 1.0]], a.K.IT, a.mat('canH', '#3d7a33'));
    }, (d) => {
      d.hline(8, 17, by + 2, '#8fd36c');
      d.px(1, sy, '#a8e482');
      d.px(1, sy + 1, '#3d7a33');
    }));
  }
  function waterCanGeom(sp) {
    const agS = GAME.ageDef().s;
    const holdActive = !!(watering && watering.hold && trip && trip.kind === 'waterPalm');
    const k = watering ? watering.t : 0;
    const tilt = holdActive && trip.ph === 'go' ? 0 : (k < 0.32 ? ease(k / 0.32) : k > 1.9 ? 1 - ease((k - 1.9) / 0.4) : 1);
    const ph = Math.min(4, Math.max(0, Math.floor(tilt * 4.99)));
    let drawX = 24, drawY = 214;
    if (holdActive) {
      if (trip.ph === 'back') return null;
      const hl = (sp && sp.handL) || { x: -24 * agS, y: -52 * agS };
      drawX = Math.round(mk.x + hl.x - 18);
      drawY = Math.min(222, Math.round(mk.y + mk.jy + hl.y - 7));
    } else {
      const arcK = k < 0.25 ? ease(k / 0.25) : k > 1.9 ? 1 - ease((k - 1.9) / 0.4) : 1;
      drawY = Math.round(226 - 12 * arcK);
    }
    const sy = [5, 8, 10, 12, 14][ph];
    return { drawX, drawY, ph, spoutX: drawX + 1, spoutY: drawY + sy };
  }
  function drawCan(c, sp) {
    const cg = waterCanGeom(sp || mk.sp);
    if (!cg) return;
    c.drawImage(getCanSpr(cg.ph), cg.drawX, cg.drawY);
  }
  function drawTool(c) { const im = tool.img; const x = Math.round(tool.x - im.width / 2), y = Math.round(tool.y + tool.dy - im.height / 2); if (!tool.back) P.shadow(tool.x, tool.y + tool.dy + 10, 6, 2, 0.15); c.globalAlpha = tool.back ? Math.max(0, 1 - tool.back.t) : 1; c.drawImage(im, x, y); c.globalAlpha = 1; }
  function getBanRot(im, q) {
    q = ((q % 4) + 4) % 4; if (!q) return im;
    if (banRots[q]) return banRots[q];
    const sw = im.width, sh = im.height, dw = (q & 1) ? sh : sw, dh = (q & 1) ? sw : sh;
    const c = PX.canvas(dw, dh), sx = im.getContext('2d').getImageData(0, 0, sw, sh).data, ox = c.getContext('2d'), od = ox.createImageData(dw, dh), d = od.data;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const dx = q === 1 ? sh - 1 - y : q === 2 ? sw - 1 - x : y, dy = q === 1 ? x : q === 2 ? sh - 1 - y : sw - 1 - x;
      const si = (y * sw + x) * 4, di = (dy * dw + dx) * 4;
      d[di] = sx[si]; d[di + 1] = sx[si + 1]; d[di + 2] = sx[si + 2]; d[di + 3] = sx[si + 3];
    }
    ox.putImageData(od, 0, 0); return (banRots[q] = c);
  }
  function drawYardBack(c) { for (const b of falling) { const base = ROOMS.fur('banana1', ROOMS.FUR.banana1), q = b.st === 'fall' ? (Math.floor((b.rot || 0) * 2) & 3) : 0, im = getBanRot(base, q); c.globalAlpha = b.st === 'ground' ? Math.max(0, 1 - b.t * 2) : 1; c.drawImage(im, Math.round(b.x - im.width / 2), Math.round(b.y - im.height / 2)); c.globalAlpha = 1; } }
  function heistRodGeom(tr, sp) {
    const s = (sp && sp.s) || GAME.ageDef().s;
    const hx = Math.round(mk.x - 14 * s), hy = Math.round(mk.y + mk.jy - 48 * s);
    const jx = Math.round(mk.x - 9 * s), jy = Math.round(mk.y + mk.jy - 48 * s);
    const bend = tr.aidPh === 'cast' ? Math.sin(tr.aidCast * Math.PI) * 5 : tr.aidPh === 'reel' ? 3 + Math.sin(tr.t * 14) * 1.5 : 0;
    const tx = hx - 22, ty = hy - 34 + Math.round(bend);
    let kx = tx, ky = ty + 4;
    if (tr.aidPh === 'aim') {
      kx = tx - 2 + Math.round(Math.sin(tr.t * 5) * 1.5); ky = ty + 10;
    } else if (tr.aidPh === 'cast') {
      const u = Math.min(1, tr.aidCast), e = 1 - Math.pow(1 - u, 2);
      kx = Math.round(tx + (18 - tx) * e);
      ky = Math.round(ty + (53 - ty) * e - Math.sin(u * Math.PI) * 26);
    } else if (tr.aidPh === 'reel') {
      const u = Math.min(1, tr.aidReel), e = u * u * (3 - 2 * u);
      kx = Math.round(18 + (hx - 4 - 18) * e + Math.sin(tr.t * 10) * 2 * (1 - u));
      ky = Math.round(53 + (hy - 4 - 53) * e);
    }
    const midX = Math.round((tx + kx) / 2 + (tr.aidPh === 'cast' ? -4 : Math.sin(tr.t * 7) * 2)), midY = Math.round((ty + ky) / 2 + 6);
    return { hx, hy, jx, jy, tx, ty, midX, midY, kx, ky };
  }
  function drawHeistRod(c, P, sp) {
    const tr = trip; if (!tr || tr.kind !== 'heistAid') return;
    const g = heistRodGeom(tr, sp);
    if (tr.aidPh === 'catch') {
      P.r(g.jx - 2, g.jy - 3, 4, 5, '#59c1ff'); P.r(g.jx - 2, g.jy - 4, 4, 1, '#ffffff'); P.p(g.jx - 1, g.jy - 2, '#d8f6ff');
      return;
    }
    P.line(g.hx + 3, g.hy + 4, g.hx - 2, g.hy - 2, '#6a4020');
    P.r(g.hx - 1, g.hy - 2, 3, 3, '#2d2d36'); P.p(g.hx, g.hy - 1, '#c8a040');
    P.line(g.hx - 2, g.hy - 2, Math.round((g.hx + g.tx) / 2 - 2), Math.round((g.hy + g.ty) / 2 - (g.tx - g.hx + 22) * 0), '#8c5a2b');
    P.line(Math.round((g.hx + g.tx) / 2 - 2), Math.round((g.hy + g.ty) / 2), g.tx, g.ty, '#b88446');
    c.globalAlpha = 0.85;
    P.line(g.tx, g.ty, g.midX, g.midY, '#e8f4ff'); P.line(g.midX, g.midY, g.kx, g.ky, '#e8f4ff');
    c.globalAlpha = 1;
    P.p(g.kx, g.ky, '#c8d0d8'); P.p(g.kx - 1, g.ky + 1, '#c8d0d8'); P.p(g.kx, g.ky + 2, '#eef6ff');
    if (tr.aidTaken && tr.aidPh === 'reel') {
      P.r(g.kx - 2, g.ky + 2, 4, 5, '#59c1ff'); P.r(g.kx - 2, g.ky + 1, 4, 1, '#ffffff'); P.p(g.kx - 1, g.ky + 3, '#d8f6ff');
    }
  }
  function drawHeistRodGlow(c, P, sp) {
    const tr = trip; if (!tr || tr.kind !== 'heistAid') return;
    const g = heistRodGeom(tr, sp);
    if (tr.aidPh !== 'catch') {
      c.globalAlpha = 0.6;
      P.line(g.tx, g.ty, g.midX, g.midY, '#ccecff'); P.line(g.midX, g.midY, g.kx, g.ky, '#ccecff');
      c.globalAlpha = 1;
      P.r(g.kx - 1, g.ky, 3, 3, '#8cd4ff');
      P.p(g.kx, g.ky, '#ffffff'); P.p(g.kx, g.ky + 1, '#eef8ff'); P.p(g.kx, g.ky + 2, '#eef8ff');
    }
    const jarAt = tr.aidPh === 'catch' ? [g.jx, g.jy] : (tr.aidTaken && tr.aidPh === 'reel') ? [g.kx, g.ky + 4] : null;
    if (jarAt) {
      const [gx, gy] = jarAt;
      ROOMS.pool(c, gx, gy, 10, 10, '#78dcff', 0.35);
      P.r(gx - 2, gy - 3, 4, 5, '#59c1ff'); P.r(gx - 2, gy - 4, 4, 1, '#ffffff'); P.p(gx - 1, gy - 2, '#d8f6ff');
    }
    const snag = (tr.aidPh === 'cast' && tr.aidCast > 0.78) || (tr.aidPh === 'reel' && tr.aidReel < 0.28) || tr.aidPh === 'catch';
    if (snag) {
      const sx = jarAt ? jarAt[0] : g.kx, sy = jarAt ? jarAt[1] - 4 : g.ky;
      const f4 = Math.floor(t * 12) & 3;
      const sc = (f4 === 0 || f4 === 2) ? '#ffffff' : '#9ef0ff';
      P.p(sx, sy, '#ffffff');
      if (f4 === 0) { P.p(sx - 2, sy, sc); P.p(sx + 2, sy, sc); P.p(sx, sy - 2, sc); P.p(sx, sy + 2, sc); }
      else if (f4 === 1) { P.p(sx - 1, sy - 1, sc); P.p(sx + 1, sy - 1, sc); P.p(sx - 1, sy + 1, sc); P.p(sx + 1, sy + 1, sc); }
      else if (f4 === 2) { P.p(sx - 3, sy, '#d8f6ff'); P.p(sx + 3, sy, '#d8f6ff'); P.p(sx, sy - 3, '#d8f6ff'); P.p(sx, sy + 3, '#d8f6ff'); P.p(sx - 1, sy, sc); P.p(sx + 1, sy, sc); P.p(sx, sy - 1, sc); P.p(sx, sy + 1, sc); }
      else { P.p(sx - 2, sy - 2, sc); P.p(sx + 2, sy + 2, sc); P.p(sx - 1, sy + 1, '#d8f6ff'); P.p(sx + 1, sy - 1, '#d8f6ff'); }
    }
  }

  // ---------- pointer input (scene coords) ----------
  function sceneY(y) { return y - topY() + camY; }
  function monkeyPart(x, y) {
    const sp = mk.sp; if (!sp || !SPR.hit(sp, x - mk.x0, y - mk.y0)) return null;
    const lx = x - mk.x, ly = y - (mk.y + mk.jy);
    const ns = sp.nose; if (ns && Math.hypot(lx - ns.x, ly - ns.y) < Math.max(4.2, ns.r)) return 'nose';
    const hd = sp.head; if (((lx - hd.x) / (hd.rx + 5)) ** 2 + ((ly - hd.y) / (hd.ry + 4)) ** 2 < 1) return 'head';
    const bd = sp.body; if (((lx - bd.x) / (bd.rx + 2)) ** 2 + ((ly - bd.y) / (bd.ry + 2)) ** 2 < 1) return 'belly';
    return 'body';
  }
  let ignoreUntil = 0;
  function ignoreTapUntil(ts) { ignoreUntil = Math.max(ignoreUntil, ts); }
  function down(x, y, e) {
    if (performance.now() < ignoreUntil) { press = null; return; }
    if (typeof CHEEPS !== 'undefined' && CHEEPS.raidTap && CHEEPS.raidTap(x, sceneY(y))) { press = null; AUDIO.init(); return; }
    if (typeof FRIENDS !== 'undefined' && FRIENDS.cakeHeistTap && FRIENDS.cakeHeistTap(x, sceneY(y))) { press = null; AUDIO.init(); return; }
    if (typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive()) { press = null; return; }
    if (!(typeof DASHA !== 'undefined' && DASHA.giftOn && DASHA.giftOn()) && y < curHeaderY()) { press = null; return; }
    if (typeof FRIENDS !== 'undefined' && FRIENDS.sceneActive && FRIENDS.sceneActive()) {
      if (FRIENDS.tapScene && FRIENDS.tapScene()) { press = null; return; }
    }
    if (typeof ROUTINE !== 'undefined') ROUTINE.poke(); // Round 14: a tap stops whatever he set off to do by himself
    if (DASHA.down(x, sceneY(y))) { press = null; AUDIO.init(); return; } // Round 22: the gift box, blowing out her candles with a finger, her party
    if (typeof CHEEPS !== 'undefined' && CHEEPS.tap && CHEEPS.tap(x, sceneY(y))) { press = null; AUDIO.init(); return; }
    if (mk.fearT > 0) { squish(0.96, 1.04); AUDIO.play('boop'); press = null; return; }
    if (trans || tool) return; y = sceneY(y); AUDIO.init();
    const spSpots = ROOMS.spots(room, S().home.items) || {};
    if (room === 'bath' && spSpots.sponge && inR(x, y, ...spSpots.sponge) && !S().sleeping) {
      press = null;
      startTool('soap', e, 'sponge');
      return;
    }
    const sinkTapBox = room === 'bath' && trip && trip.kind === 'sink' && ((spSpots.faucet && inR(x, y, ...spSpots.faucet)) || (spSpots.sink && inR(x, y, ...spSpots.sink)) || inR(x, y, 136, 154, 44, 24));
    const dk = DUCKS.at(x, y);
    const pilHit = (!dk && !sinkTapBox && S().sleeping && room === 'zal') ? FRIENDS.at(x, y) : null;
    const pilWin = pilHit && pilHit.kind === 'pillow' ? pilHit : null;
    const part = dk || sinkTapBox || pilWin ? null : monkeyPart(x, y);
    const sn = dk || part || pilWin ? null : SEASONS.hit(room, x, y);
    const fr = pilWin || (part || dk || sn ? null : FRIENDS.at(x, y)); // Round 10 #2: the ducks walk in front of him — they win the tap; #8: the event's thing on the sill before the window
    press = { x, y, x0: x, y0: y, part, fr, dk, sn, moved: 0, acc: 0, t: t, hs: part || fr || dk || sn ? null : hotspot(x, y) };
    if (part) lookAt(x, y, 1);
  }
  function move(x, y, e) {
    if (tool) { toolMove(e || { clientX: x, clientY: y, _logical: true }); return; }
    y = sceneY(y); hoverPt = { x, y, t }; if (DASHA.move(x, y)) return;
    if (!press) return; const d = Math.hypot(x - press.x, y - press.y); press.moved += d; press.x = x; press.y = y;
    if (press.part === 'head' || press.part === 'nose') { press.acc += d; if (monkeyPart(x, y) === 'head' || monkeyPart(x, y) === 'nose') { while (press.acc > 22) { press.acc -= 22; pet(x, y); } } }
    if (press.part === 'belly' && press.moved > 30) { press.acc += d; while (press.acc > 34) { press.acc -= 34; tickle(x, y); } }
  }
  function up(x, y, e) {
    if (tool) { toolUp(e); return; }
    y = sceneY(y); if (DASHA.up(x, y)) { press = null; return; }
    if (e && e.type === 'pointercancel') { const pr = press; press = null; if (pr && pr.held) FRIENDS.release(pr.fr.id); return; }
    const pr = press; press = null; if (!pr) return;
    const dx = x - pr.x0, dy = y - pr.y0;
    if (pr.held) { FRIENDS.release(pr.fr.id); return; }
    if (pr.fr && pr.moved < 10) { FRIENDS.tap(pr.fr); return; }
    if (pr.dk && pr.moved < 10) { DUCKS.tap(pr.dk); return; }
    if (pr.sn && pr.moved < 10) { pr.sn(); return; }
    if (pr.moved < 10) {
      if (pr.part) { tapMonkey(pr.part, x, y); return; }
      if (pr.hs) { pr.hs.fn(); return; }
      if (y >= ROOMS.FLOOR + 6) {
        if (walkTo(x, y)) { if (typeof TUT !== 'undefined') TUT.on('walk'); return; } // Round 10 #4: the bare floor (Round 13: a tour step)
      }
    }
    if (!pr.part && Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.15 && camY < 1 && !(typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive())) { go(dx < 0 ? 1 : -1); return; }
    if (pr.part === 'head' && pr.moved >= 10 && pr.moved < 22) pet(x, y);
  }
  const maxWalkY = () => {
    const curCv = getCv();
    const padBot = room === 'kitchen' ? 46 : 18;
    return curCv && curCv.height > 320 ? Math.max(WALK.y0, curCv.height - topY() - padBot) : WALK.y1;
  };
  const balClearY = () => Math.min(maxWalkY(), 292);
  // Parametric segment vs axis-aligned rectangle intersection test
  function segHitsRect(x0, y0, x1, y1, rx0, ry0, rx1, ry1) {
    let t0 = 0, t1 = 1;
    const dx = x1 - x0, dy = y1 - y0;
    for (const [p, q] of [[-dx, x0 - rx0], [dx, rx1 - x0], [-dy, y0 - ry0], [dy, ry1 - y0]]) {
      if (Math.abs(p) < 1e-8) { if (q < 0) return false; }
      else {
        const u = q / p;
        if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; }
        else { if (u < t0) return false; if (u < t1) t1 = u; }
      }
    }
    return t0 <= t1;
  }
  // v108 Req #3 + v121 strict planter box exclusion: BOX=[-4,236,82,38] (+ sprite half-width -> x<98, y<boxY) and desk/chair (x>112, y<284)
  function balClamp(x, y) {
    const my = maxWalkY(), boxY = Math.min(my, 288);
    if (x < 98 && y < boxY) {
      if (x >= 84 && y >= 248) x = 98;
      else y = boxY;
    }
    if (x > 112 && y < Math.min(my, 284)) y = Math.min(my, 288);
    return [x, y];
  }
  function balRoute(x0, y0, x1, y1) {
    const cy = balClearY(), boxY = Math.min(287, cy - 1), deskY = Math.min(283, cy - 1);
    [x1, y1] = balClamp(x1, y1);
    const hitBox = segHitsRect(x0, y0, x1, y1, -10, 0, 97, boxY);
    const hitDesk = segHitsRect(x0, y0, x1, y1, 113, 0, 190, deskY);
    if (hitBox || hitDesk) {
      const raw = [];
      if (x0 < 98 && y0 < cy) raw.push([Math.max(20, x0), cy]);
      raw.push([104, cy]);
      if (x1 >= 98 && x1 <= 112 && y1 < cy) raw.push([104, y1]);
      raw.push([x1, y1]);
      const pts = [];
      for (const p of raw) {
        if (!pts.length || Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) > 2) pts.push(p);
      }
      if (pts.length) return pts;
    }
    return [[x1, y1]];
  }
  function cheepsCol() {
    return (typeof CHEEPS !== 'undefined' && CHEEPS.getCollider) ? CHEEPS.getCollider() : null;
  }
  function bathClamp(x, y) {
    const cx = Math.max(18, Math.min(162, x));
    const minY = cx < 46 ? 248 : 244;
    const cy = Math.max(minY, Math.min(maxWalkY(), y));
    return [cx, cy];
  }
  function clampToWalkBounds(x, y) {
    x = Math.max(WALK.x0, Math.min(WALK.x1, x));
    y = Math.max(WALK.y0, Math.min(maxWalkY(), y));
    if (room === 'hall' && GAME.rackOpen && GAME.rackOpen() && x < 84 && y < 252) x = 84;
    if (room === 'balcony') [x, y] = balClamp(x, y);
    if (room === 'bath') [x, y] = bathClamp(x, y);
    return [x, y];
  }
  function clampAwayFromCheeps(tx, ty, fx, fy) {
    const col = cheepsCol();
    if (!col) return [tx, ty];
    const hw = col.rx + 9, hh = col.ry + 4;
    const x0 = col.x - hw, x1 = col.x + hw, y0 = col.y - hh, y1 = col.y + hh;
    if (tx > x0 && tx < x1 && ty > y0 && ty < y1) {
      const dx = fx - col.x, dy = fy - col.y;
      if (Math.abs(dx) >= Math.abs(dy)) tx = dx < 0 ? x0 : x1;
      else ty = dy < 0 ? y0 : y1;
      [tx, ty] = clampToWalkBounds(tx, ty);
    }
    return [tx, ty];
  }
  function segEntryRect(x0, y0, x1, y1, rx0, ry0, rx1, ry1) {
    let t0 = 0, t1 = 1;
    const dx = x1 - x0, dy = y1 - y0;
    for (const [p, q] of [[-dx, x0 - rx0], [dx, rx1 - x0], [-dy, y0 - ry0], [dy, ry1 - y0]]) {
      if (Math.abs(p) < 1e-8) { if (q < 0) return -1; }
      else {
        const u = q / p;
        if (p < 0) { if (u > t1) return -1; if (u > t0) t0 = u; }
        else { if (u < t0) return -1; if (u < t1) t1 = u; }
      }
    }
    return t0 <= t1 ? t0 : -1;
  }
  function walkTo(x, y, then, quiet) { // Round 10 #4: tap on the floor → he walks over there (in scene coords); Round 11 #6: then() when he is there
    const s = S(); if (s.sleeping || trans || tool || APP.scene !== 'home' || mk.eat || showerSt || mk.fearT > 0) return false;
    if (trip && trip.kind !== 'walk') return false;
    [x, y] = clampToWalkBounds(x, y);
    const col = cheepsCol();
    if (col) {
      const hw = col.rx + 9, hh = col.ry + 4;
      [x, y] = clampAwayFromCheeps(x, y, mk.x, mk.y);
      const tHit = segEntryRect(mk.x, mk.y, x, y, col.x - hw, col.y - hh, col.x + hw, col.y + hh);
      if (tHit > 0) {
        const sx = mk.x + (x - mk.x) * tHit, sy = mk.y + (y - mk.y) * tHit;
        const dd = Math.hypot(x - mk.x, y - mk.y) || 1;
        x = sx - (x - mk.x) / dd * 1.5;
        y = sy - (y - mk.y) / dd * 1.5;
        [x, y] = clampToWalkBounds(x, y);
      } else if (tHit === 0 && Math.abs(mk.x - col.x) < hw && Math.abs(mk.y - col.y) < hh) {
        // Already touching edge: allow moving away, block moving deeper
        if (Math.hypot(x - col.x, y - col.y) < Math.hypot(mk.x - col.x, mk.y - col.y)) return false;
      }
    }
    const pts = room === 'balcony' ? balRoute(mk.x, mk.y, x, y) : [[x, y]];
    const tx = pts[pts.length - 1][0], ty = pts[pts.length - 1][1];
    if (trip) { trip.path = pts; trip.i = 0; trip.then = then || null; trip.filler = false; }
    else {
      if (Math.hypot(tx - mk.x, ty - mk.y) < 3) { if (then) then(); return true; } mk.act = null;
      trip = { kind: 'walk', D: TRIPS.walk, ph: 'go', t: 0, i: 0, mx: mk.x, my: mk.y, path: pts, dir: Math.sign(pts[0][0] - mk.x) || 1, stepPh: 0, step: 0, door: 0, seat: 0, opened: false, shY: mk.y, fxT: 0.15, sndT: 0, left: false }; trip.then = then || null;
    }
    if (!quiet) { mk.nextIdle = Math.max(mk.nextIdle, rnd(5.0, 8.5)); fx.spawn('ring', tx, ty + 1, { r0: 2, r1: 8, life: 0.35 }); } return true;
  }
  // Round 14 («Живёт сам»): he goes to another room by himself — walks out at the side towards it, the view slides after him (like a swipe),
  // he walks in from the other edge to (x, y), then(). A tap on the way (stopTravel) keeps him in the room he is in.
  const clampW = (x, y) => {
    let cx = Math.max(WALK.x0, Math.min(WALK.x1, x)), cy = Math.max(WALK.y0, Math.min(maxWalkY(), y));
    if (room === 'balcony') [cx, cy] = balClamp(cx, cy);
    if (room === 'bath') [cx, cy] = bathClamp(cx, cy);
    return [cx, cy];
  };
  function walkTrip(x0, y0, path, then) { trip = { kind: 'walk', D: TRIPS.walk, ph: 'go', t: 0, i: 0, mx: x0, my: y0, path, dir: Math.sign(path[0][0] - x0) || 1, stepPh: 0, step: 0, door: 0, seat: 0, opened: false, shY: y0, fxT: 0.15, sndT: 0, left: false, travel: true }; trip.then = then || null; }
  function travel(r, x, y, then, opts) {
    const s = S(); if (s.sleeping || trans || tool || mk.eat || showerSt || mk.fearT > 0 || APP.scene !== 'home' || !IDS.includes(r)) return false;
    if (trip && trip.kind !== 'walk') return false;
    const tx = Math.max(WALK.x0, Math.min(WALK.x1, x)), ty = Math.max(WALK.y0, Math.min(maxWalkY(), y));
    if (r === 'balcony') [x, y] = balClamp(tx, ty);
    else [x, y] = [tx, ty];
    mk.act = null;
    if (r === room) { if (trip) { rest.x = trip.mx; rest.y = trip.my; trip = null; } const pts = room === 'balcony' ? balRoute(mk.x, mk.y, x, y) : [[x, y]]; walkTrip(mk.x, mk.y, pts, then); return true; }
    const fromRoom = room, d = IDS.indexOf(r) > IDS.indexOf(room) ? 1 : -1, y0 = clampW(mk.x, mk.y)[1];
    if (trip) trip = null;
    const exitY = balClearY();
    const outPath = (fromRoom === 'balcony')
      ? (mk.y < exitY - 2 ? [[Math.max(98, Math.min(mk.x, 108)), exitY], [d > 0 ? RW + 30 : -30, exitY]] : [[d > 0 ? RW + 30 : -30, Math.max(mk.y, exitY)]])
      : [[d > 0 ? RW + 30 : -30, y0]];
    walkTrip(mk.x, mk.y, outPath, () => {
      const fromDark = roomDarkFactor(room);
      snapX.clearRect(0, 0, RW, off.height); snapX.drawImage(off, 0, 0); AUDIO.play('whoosh'); setRoom(r);
      trans = { dir: d, t: 0, dur: 0.4, fromDark, toDark: roomDarkFactor(r) };
      const forceRight = !!(opts && opts.enterSide === 'right');
      const sx = forceRight ? RW + 24 : (d > 0 ? -30 : RW + 30);
      const sy = (r === 'balcony') ? balClearY() : forceRight ? Math.max(256, y) : (fromRoom === 'balcony' ? y : y0);
      rest.x = sx; rest.y = sy; mk.x = sx; mk.y = sy;
      const inPath = forceRight
        ? [[152, Math.max(258, y)], [x, y]]
        : (r === 'balcony')
          ? balRoute(sx, sy, x, y)
          : [[x, y]];
      walkTrip(sx, sy, inPath, then);
    });
    return true;
  }
  // Round 14b: his own TV time in the zal — he switches it on and watches (two rounds of the 'tv' face); stands left of the screen, looking right at it
  function watchTv() { if (room !== 'zal' || !GAME.hasUp('tv') || S().sleeping) return false; if (!tvOn) { tvOn = true; AUDIO.play('click'); } act('tv', { keep: true, then: () => act('tv', { keep: true }) }); return true; }
  function tvSpot() { const sp = ROOMS.spots('zal', S().home.items) || {}, tv = sp.tv; return tv ? clampW(Math.round(tv[0] + tv[2] / 2 - 26), 262) : [90, 262]; }
  function stopTravel() { dashing = false; if (mk.act && mk.act.keep) { mk.act = null; if (!trip) return true; } if (!trip || !trip.travel) return false; const [x, y] = clampW(trip.mx, trip.my); trip.path = [[x, y]]; trip.i = 0; trip.then = null; trip.travel = false; return true; }
  // Round 14: hungry, he opens the fridge himself: pick() at the open fridge says what he takes (or null — empty), after(id) once he is back
  function fridgeSnack(pick, after) { if (trip || S().sleeping || room !== 'kitchen') return false; tripStart('fridge', null, true); if (!trip || trip.kind !== 'fridge') return false; trip.auto = { pick, after, interactive: !!(typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive) }; trip.heistHold = !!(typeof FRIENDS !== 'undefined' && FRIENDS.heistFor && FRIENDS.heistFor('pusya')); return true; }
  function heistRaid(target, pickLoot, after) {
    if (trip || S().sleeping) return false;
    const kind = target === 'mosq' ? 'heistAid' : target === 'monty' ? 'heistBurrow' : null;
    if (!kind || (target === 'mosq' && room !== 'bath') || (target === 'monty' && room !== 'balcony')) return false;
    tripStart(kind, null, true);
    if (!trip || trip.kind !== kind) return false;
    trip.auto = { pick: pickLoot, after };
    trip.heistHold = true;
    trip.aidDoor = 0; trip.aidPh = 'aim'; trip.aidCast = 0; trip.aidReel = 0; trip.aidTaken = false;
    return true;
  }
  function setRaidVisual(o) {
    if (!trip || !o) return;
    if (o.door !== undefined && trip.kind === 'fridge') trip.door = Math.max(0, Math.min(1, o.door));
    if (trip.kind === 'heistAid') {
      if (o.aidPh !== undefined) trip.aidPh = o.aidPh;
      if (o.aidCast !== undefined) trip.aidCast = o.aidCast;
      if (o.aidReel !== undefined) trip.aidReel = o.aidReel;
      if (o.aidDoor !== undefined) trip.aidDoor = Math.max(0, Math.min(1, o.aidDoor));
      if (o.aidTaken !== undefined) trip.aidTaken = !!o.aidTaken;
    }
    if (o.digPulse && trip.kind === 'heistBurrow') {
      AUDIO.play('dig');
      squish(1.07, 0.93);
      for (let i = 0; i < 4; i++) fx.spawn('crumb', 68 + rnd(-10, 10), 252, { c: i % 2 ? '#5a3c28' : '#ffd23a', sz: 2, vx: rnd(-28, 28), vy: rnd(-52, -18), g: 220, life: 0.72, floor: 260 });
    }
  }
  function finishRaid(won, lootFood) {
    const tr = trip;
    if (!tr || !tr.heistHold) return false;
    tr.heistHold = false;
    tr.opened = true;
    tr.food = won ? lootFood : null;
    if (won && lootFood) {
      const im = ART.food(lootFood);
      if (im) fx.spawn('img', mk.x, headTop() + 30, { img: im, vx: 0, vy: -42, g: 0, life: 0.65 });
      if (tr.kind === 'heistAid') { tr.aidPh = 'catch'; tr.aidTaken = true; tr.aidDoor = 1; tr.aidReel = 1; }
    } else if (tr.kind === 'heistAid') {
      tr.aidPh = 'aim'; tr.aidTaken = false;
    }
    tr.ph = 'back'; tr.t = 0;
    tripLeave(tr);
    return true;
  }
  function ovenCook() {
    if (room !== 'kitchen' || S().sleeping || showerSt || mk.eat || APP.scene !== 'home' || trans) return false;
    if (trip && trip.kind === 'walk') { rest.x = trip.mx; rest.y = trip.my; trip = null; }
    if (trip) return false;
    tripStart('oven', null, true);
    if (!trip || trip.kind !== 'oven') return false;
    trip.oven = { ph: 'go', door: 0, pot: 'counter', heat: 0, knobbed: false, closedSnd: false };
    return true;
  }
  function hover(x, y) { hoverPt = { x, y: sceneY(y), t }; }
  function tapMonkey(part, x, y) {
    const s = S(); if (s.sleeping) { sleepyPoke(); return; }
    taps.push(t); taps = taps.filter((q) => t - q < 2.2);
    if (taps.length >= 7) { taps = []; dizzy(); return; }
    if (part === 'nose') boop(); else if (part === 'head') pet(x, y); else if (part === 'belly') tickle(x, y); else poke(x, y);
  }
  function pet(x, y) {
    const s = S(); if (s.sleeping) return sleepyPoke(); if (t < mk.petCD) return; mk.petCD = t + 0.22;
    s.stats.petted++; GAME.stat('fun', 1.2); GAME.care(0.5, 'pet'); GAME.fulfill('pet'); GAME.checkAch();
    if (!mk.eat) face('happy', 'smile', 0.9, { blush: 1 });
    const side = x ? Math.sign(x - mk.x) : 0;
    squish(1.09, 0.92, side * 0.045); mk.petTail = Math.max(mk.petTail || 0, 1.1);
    fx.spawn('heart', (x || mk.x) + rnd(-6, 6), (y || headTop() + 10) - 6, { vy: -24, vx: rnd(-8, 8), life: 1.1, wob: 5 });
    if (Math.random() < 0.3) AUDIO.play('happy'); else AUDIO.play('bubble');
    if (Math.random() < 0.1 && t - lastSay > 4) say(pick(L.pet));
  }
  function tickle(x, y) {
    const s = S(); if (s.sleeping) return sleepyPoke(); if (t < mk.tickleCD) return; mk.tickleCD = t + 0.4;
    AUDIO.play('giggle'); s.stats.tickled = (s.stats.tickled || 0) + 1; GAME.stat('fun', 2.2); GAME.care(0.5, 'pet'); GAME.fulfill('tickle'); act('tickle'); hop(70);
    squish(1.13, 0.89, rnd(-0.08, 0.08));
    for (let i = 0; i < 3; i++) fx.spawn('spark', (x || mk.x) + rnd(-12, 12), (y || mk.y - 40) + rnd(-8, 8), { vy: -10, life: 0.6 });
    if (Math.random() < 0.3 && t - lastSay > 3) say(pick(L.tickle));
  }
  function boop() {
    AUDIO.play('boop'); const m = mouthPos(); fx.spawn('ring', mk.x, m.y - 9, { r0: 2, r1: 9, life: 0.35, c: '#ffffff' });
    squish(1.14, 0.87, -0.075);
    face('wide', 'o', 0.35); later(0.35, () => face('closed', 'laugh', 0.5)); hop(60);
    if (Math.random() < 0.3 && t - lastSay > 3) say(pick(L.boop));
  }
  function poke(x, y) { AUDIO.play('giggle'); squish(1.08, 0.93, (x < mk.x ? 1 : -1) * 0.05); face('closed', 'laugh', 0.6); hop(50); fx.spawn('spark', x, y, { life: 0.4 }); if (!GAME.ageDef().babble && t - lastSay > 3.5 && Math.random() < 0.28) say(pick(OFF_TOPIC)); }
  function dizzy() { mk.dizzy = 2.6; mk.act = null; AUDIO.play('whoosh'); later(0.3, () => say(pick(L.dizzy), 'sad')); }
  function sleepyPoke() { if (t < mk.sleepyCD) return; mk.sleepyCD = t + 2.5; face(null, null, 1.2, { poke: 1 }); say(pick(L.sleepy), 'tired', { force: true }); }

  let kitchenLamp = true, bathLight = true;
  // ---------- live things: kettle, microwave, balcony table lamp, hall sconces, independent kitchen floor lamp, bath mirror steam ----------
  const th = { kettle: null, micro: null, balLamp: null, balLanternPop: 0, balTopPop: 0, balBotPop: 0, telPeek: 0, spongeWig: 0, spongeHintAt: -9, sconces: true, plafond: true, radio: null, kitchenFloorLamp: false, bathSteam: 0 };
  function zalSpotsOn() { return S().home.zalSpots !== false; }
  function balTopOn() { return S().home.balLight !== false; }
  function balBotOn() { const h = S().home; return h.balLightBot !== undefined ? !!h.balLightBot : h.balLight !== false; }
  function balLanternOn() { return balTopOn() || balBotOn(); }
  function toggleZalSpots() {
    const s = S(); if (room !== 'zal') return false;
    AUDIO.play('switch');
    const next = !zalSpotsOn();
    s.home.zalSpots = next;
    if (next && s.sleeping) wakeUp(false, false, true);
    else if (!next && !s.light && !s.sleeping) {
      if (zalCanSleep()) enterZalSleep();
      else tooBrightToSleep();
    } else if (!next && s.light && !s.sleeping && !GAME.ageDef().babble) {
      react(90, 12, 'switch');
    }
    updateCeilColor(room); UI.updateBar(); GAME.save();
    return next;
  }
  function setRoomLight(r, on) {
    const v = !!on;
    if (r === 'kitchen') kitchenLamp = v;
    else if (r === 'bath') { bathLight = v; if (typeof GAGS !== 'undefined' && GAGS.view) GAGS.view().bsc = v; }
    else if (r === 'hall') { th.plafond = v; th.sconces = v; }
    else if (r === 'balcony') { S().home.balLight = v; S().home.balLightBot = v; }
    else if (r === 'zal') { S().light = v; S().home.zalSpots = v; }
    updateCeilColor(room);
  }
  function toggleBalLight(which) {
    const ss = (typeof ROOMS !== 'undefined' && ROOMS.skyState) ? ROOMS.skyState() : { dark: 0 };
    let next;
    if (which === 'top') {
      next = !balTopOn();
      S().home.balLight = next;
      th.balTopPop = 0.35;
      if (next && ss.dark > 0.25) for (let i = 0; i < 3; i++) fx.spawn('spark', 90 + rnd(-5, 5), 20 + rnd(-4, 4), { vy: -10, life: 0.55 });
    } else if (which === 'bot') {
      next = !balBotOn();
      S().home.balLightBot = next;
      th.balBotPop = 0.35;
      if (next && ss.dark > 0.25) for (let i = 0; i < 3; i++) fx.spawn('spark', 90 + rnd(-5, 5), 159 + rnd(-4, 4), { vy: -10, life: 0.55 });
    } else {
      next = !balLanternOn();
      S().home.balLight = next;
      S().home.balLightBot = next;
      th.balLanternPop = 0.35;
      if (next && ss.dark > 0.25) {
        for (let i = 0; i < 3; i++) {
          fx.spawn('spark', 90 + rnd(-5, 5), 20 + rnd(-4, 4), { vy: -10, life: 0.55 });
          fx.spawn('spark', 90 + rnd(-5, 5), 159 + rnd(-4, 4), { vy: -10, life: 0.55 });
        }
      }
    }
    AUDIO.play('switch');
    updateCeilColor('balcony');
    GAME.save();
    return next;
  }
  function roomDarkFactor(r = room) {
    const ss = (typeof ROOMS !== 'undefined' && ROOMS.skyState) ? ROOMS.skyState() : { dark: 0 };
    const curt = (typeof GAGS !== 'undefined' && GAGS.view) ? (GAGS.view().curtain || 0) : 0;
    if (r === 'zal') {
      const extDark = Math.max(ss.dark, curt * 0.94);
      const chOn = S().light !== false, spOn = zalSpotsOn();
      if (chOn && spOn) return 0;
      if (chOn || spOn) return Math.min(extDark, 0.62);
      // Both interior lights OFF: sunlit during day if curtains OPEN, dark if curtains CLOSED or night!
      return extDark;
    }
    if (r === 'kitchen') return kitchenLamp === false ? 1 : 0;
    if (r === 'hall') {
      const scOn = th.sconces !== false, plOn = th.plafond !== false;
      if (scOn && plOn) return 0;
      if (!scOn && !plOn) return 1;
      return 0.62;
    }
    if (r === 'bath') {
      const topOn = bathLight !== false;
      const sinkOn = typeof GAGS !== 'undefined' && GAGS.view ? GAGS.view().bsc !== false : true;
      if (topOn && sinkOn) return 0;
      if (!topOn && !sinkOn) return 1;
      return 0.62;
    }
    if (r === 'balcony') {
      const topOn = balTopOn(), botOn = balBotOn();
      if (topOn && botOn) return 0;
      if (topOn || botOn) return Math.min(ss.dark, 0.46);
      return ss.dark;
    }
    return 0;
  }
  function roomLightMode(r = room) {
    if (r === 'zal') {
      const chOn = S().light !== false, spOn = zalSpotsOn();
      if (chOn && spOn) return 'lit';
      if (chOn || spOn) return 'dim';
      const d = roomDarkFactor('zal');
      return d < 0.25 ? 'lit' : d < 0.65 ? 'dim' : 'dark';
    }
    if (r === 'kitchen') return kitchenLamp === false ? 'dark' : 'lit';
    if (r === 'hall') {
      const scOn = th.sconces !== false, plOn = th.plafond !== false;
      if (scOn && plOn) return 'lit';
      if (!scOn && !plOn) return 'dark';
      return 'dim';
    }
    if (r === 'bath') {
      const topOn = bathLight !== false;
      const sinkOn = typeof GAGS !== 'undefined' && GAGS.view ? GAGS.view().bsc !== false : true;
      if (topOn && sinkOn) return 'lit';
      if (!topOn && !sinkOn) return 'dark';
      return 'dim';
    }
    if (r === 'balcony') {
      const d = roomDarkFactor('balcony');
      if (d < 0.22) return 'lit';
      if (d < 0.62) return 'dim';
      return 'dark';
    }
    return 'lit';
  }
  const roomLightOn = (r = room) => r === 'zal' ? (S().light !== false || zalSpotsOn()) : roomLightMode(r) === 'lit';
  const balLampOn = () => !S().home.items.lava ? false : th.balLamp === null ? (ROOMS.phase() === 'evening' || ROOMS.phase() === 'night') : th.balLamp; // the bought lava lamp (Round 7 #5): on by default in the evening
  const RADIO_T = 6.4;
  // Round 7 #7: the soundbar — its LED is on with the TV; a tap plays a bass test: a boom, sound rings from both ends, he bops to it
  let sbT = -9;
  const sbOn = () => !!S().home.items.soundbar && GAME.hasUp('tv') && ((tvOn && !S().sleeping) || t - sbT < 1.6);
  function sbTap(r) {
    sbT = t; AUDIO.play('bass'); for (const [x, d] of [[r[0] + 3, 0], [r[0] + r[2] - 3, 0.12]]) { later(d, () => fx.spawn('ring', x, r[1] + 3, { r0: 2, r1: 11, life: 0.45 })); later(d + 0.42, () => fx.spawn('ring', x, r[1] + 3, { r0: 2, r1: 9, life: 0.35 })); }
    if (S().sleeping || busy()) return; hop(70); later(0.42, () => hop(55)); face('wide', 'o', 0.6);
    if (!GAME.ageDef().babble && Math.random() < 0.6) later(0.7, () => { if (!mk.talk) say(pick(DATA.LINES.soundbar), 'happy'); });
  }
  function radioTap() { // Round 7 #5: the sill radio plays a short tune (notes fly out, he dances); a second tap switches it off
    if (th.radio) { th.radio = null; AUDIO.stop('radio'); AUDIO.play('switch'); return; }
    th.radio = { t: 0, n: 0 }; AUDIO.play('switch'); AUDIO.play('radio'); if (!busy()) { act('dance'); if (Math.random() < 0.6) say(pick(L.radio)); }
  }
  function thingsTick(dt) {
    if (th.balLanternPop > 0) th.balLanternPop = Math.max(0, th.balLanternPop - dt);
    if (th.balTopPop > 0) th.balTopPop = Math.max(0, th.balTopPop - dt);
    if (th.balBotPop > 0) th.balBotPop = Math.max(0, th.balBotPop - dt);
    if (th.telPeek > 0) th.telPeek = Math.max(0, th.telPeek - dt);
    if (th.spongeWig > 0) th.spongeWig = Math.max(0, th.spongeWig - dt);
    if (th.palmWet > 0) th.palmWet = Math.max(0, th.palmWet - dt / 8);
    if (th.palmBounce > 0) th.palmBounce = Math.max(0, th.palmBounce - dt * 1.35);
    if (th.bathSteam > 0 && !showerSt) th.bathSteam = Math.max(0, th.bathSteam - dt * 0.012);
    const rd = th.radio; if (rd) { rd.t += dt; if (room === 'balcony' && rd.t > rd.n * 0.45) { rd.n++; const sp = ROOMS.spots('balcony', S().home.items).radio; if (sp) fx.spawn('note', sp[0] + 8 + rnd(-4, 6), sp[1] + 2, { vx: rnd(-8, 8), vy: -16, life: 1.3, c: rd.n % 3, wob: 4 }); } if (rd.t >= RADIO_T) { th.radio = null; AUDIO.stop('radio'); } }
    const k = th.kettle; if (k) { k.t += dt; if (k.ph === 'boil' && k.t >= 5) { th.kettle = { ph: 'steam', t: 0 }; AUDIO.play('switch'); if (room === 'kitchen' && !busy()) face('happy', 'smile', 1.2); } else if (k.ph === 'steam' && k.t >= 4.5) th.kettle = null; }
    const m = th.micro; if (m) { m.t += dt; if (m.ph === 'run' && m.t >= 4) { th.micro = { ph: 'ding', t: 0 }; AUDIO.play('ding'); if (room === 'kitchen' && !busy()) { hop(40); face('happy', 'smile', 1); } } else if (m.ph === 'ding' && m.t >= 1.6) th.micro = null; }
  }
  function things() { return { kettle: th.kettle ? th.kettle.ph : 'off', micro: th.micro ? th.micro.ph : 'off', lamp: balLampOn(), balLantern: balLanternOn(), radio: th.radio ? 'on' : 'off', guitar: guitarCase(), bag: bagDx() || (trip && trip.kind === 'guitar' && trip.baby && trip.shake > 0) ? 'shake' : 'still', soundbar: sbOn() ? 'on' : 'off', tvGame: tvGame(), sconces: th.sconces, plafond: th.plafond, floorLamp: kitchenLamp, bathLight, fridge: trip && trip.kind === 'fridge' && trip.door > 0.5 ? 'open' : 'closed', chair: chairDx >= CHAIR_DX - 0.5 ? 'pulled' : chairDx <= 0.5 ? 'in' : 'moving', stool, bathStool }; }
  function kettleTap(r) {
    AUDIO.play('switch'); lookAt(r[0] + r[2] / 2, r[1] + r[3] / 2, 1.6);
    if (th.kettle && th.kettle.ph === 'boil') { th.kettle = null; AUDIO.stop('boil'); return; }
    th.kettle = { ph: 'boil', t: 0 }; AUDIO.play('boil'); face('open', 'o', 0.7);
    fx.spawn('spark', r[0] + r[2] / 2, r[1] + 6, { life: 0.55, vy: -10 });
  }
  function microTap(r) {
    lookAt(r[0] + r[2] / 2, r[1] + r[3] / 2, 1.6);
    if (th.micro && th.micro.ph === 'run') { th.micro = null; AUDIO.stop('micro'); AUDIO.play('click'); return; }
    th.micro = { ph: 'run', t: 0 }; AUDIO.play('micro');
    fx.spawn('spark', r[0] + r[2] / 2, r[1] + 6, { life: 0.55, vy: -8 });
  }
  // ---------- walk-to trips: tapping the fridge / the computer (or its chair) / the wardrobe sends him there first ----------
  // he walks over (legs alternate, soft steps), turns his back to us and rummages in the fridge / hops onto the office chair and types /
  // digs in the shelves, and only then the sheet opens. At the fridge and the PC he stays while their sheet (or the game it started) is open;
  // from the wardrobe he comes back to the middle at once, so you see him try things on. Bar buttons stay instant; a second tap on the
  // thing while he is on his way opens the sheet right away; leaving the room cancels the trip.
  let trip = null;
  // Round 14b #8: the wooden step stool — 'home' (by the sofa) | 'held' (in his paws) | 'placed' (at the counter, he stands on it to cook)
  // Round 15b #4: the zal radiator knob is high up — he climbs onto the bed's corner: floor in front of the footboard → bed rail → the footboard post; knob = where his paw goes
  const HOP_T = 0.42, KNOB_BED = { foot: [86, 246], hops: [[82, 213], [93, 176]], knob: [112, 161] };
  let stool = 'home', bathStool = 'home'; const STOOL_TOP = 24, BATH_STOOL_TOP = 27;
  let sneaking = false, dashing = false; const sneak = (on) => { sneaking = !!on; }; const dash = (on) => { dashing = !!on; }; // Round 15b #3: the heist with Жучок — on tiptoe, paws up, looking around
  let chairDx = 0, chairMv = false; const CHAIR_DX = 9; // the kitchen chair by the fridge: pulled aside while he squeezes past the table
  const TRIPS = {
    fridge: { path: [[104, 240], [150, 236]], dur: 1.05, wait: true, lead: 0.25, open: () => UI.openShop('food') },
    pc: { path: [[150, GY]], sit: true, dur: 0.85, wait: true, lead: 0.4, open: (tr) => { if (tr && tr.gid) MINI.intro(tr.gid); else UI.openGames('pc'); } },
    wardrobe: { path: [[44, 242], [27, 238]], dur: 1.15, wait: false, lead: 0, open: () => UI.openWardrobe() },
    // Round 5 D: the stove — he stands left of the pan (so it stays in sight) and waits there while GAGS cooks the pancakes
    stove: { path: [[78, 246]], dur: 0.25, wait: true, lead: 0.2, hold: () => GAGS.cooking(), open: () => GAGS.cookGo() },
    // Round 6 D: the hall mirror — he stands right of it, faces us and strikes a pose; his reflection repeats it (no wardrobe any more)
    mirror: { path: [[84, 246]], dur: 2.9, wait: false, lead: 0, open: () => {} },
    // Round 7 #8: the guitar — he stands left of the bag, unzips it, takes the guitar out, strums (badly), puts it back and zips it up
    guitar: { path: [[88, 250]], dur: 8.5, wait: false, lead: 0, open: () => {} },
    // Round 7 #6: a console — he sits down on the floor in front of the TV (back to us) with the controller, the TV shows the console's menu
    console: { path: [[150, 266]], sit: true, floor: true, dur: 0.7, wait: true, lead: 0.35, open: (tr) => { if (tr && tr.gid) { MINI.intro(tr.gid); return; } if (tr && tr.con) { const cg = DATA.GAMES.filter((g) => g.dev === tr.con); if (cg.length === 1) { MINI.intro(cg[0].id); return; } UI.openConsolePicker(tr.con); return; } UI.openGames('tv'); } },
    // Round 8 #12: the robot vacuum — he walks over, hops on and rides it round the hall (GAGS drives it), hops off at the dock and comes back
    vac: { path: [[112, 244]], dur: 99, wait: false, lead: 0.4, open: () => {} },
    // Round 10 #5: the radiator knob on the floor — he picks it up, reaches up to the radiator and screws it back on
    knob: { path: [[88, 246]], dur: 1.95, wait: false, lead: 0, open: () => GAGS.knobFix() },
    // Round 14b #7: the fallen drying rack — he walks to its loose end, squats, grabs it and heaves it up (as high as his paws reach), a last push, «Фух!»
    rack: { path: [[82, 239]], dur: 99, wait: false, lead: 0, open: () => {} },
    // Round 10 #4: a tap on the floor — he just walks there and stays (walkTo)
    walk: { path: [[MX, GY]], dur: 0, wait: false, lead: 0, open: () => {} },
    // window closing when cold (jumps on desk->sill on balcony, on bed footboard in zal)
    winClose: { path: [[86, 248]], dur: 1.35, wait: false, lead: 0, open: () => {} },
    // toilet trip in bath
    toilet: { path: [[28, 246]], sit: true, dur: 4.2, wait: false, lead: 0.35, open: () => {} },
    // washer loading in bath: walks up by the door, tosses dirty clothes in, waits for door to close
    wash: { path: [[116, 242]], dur: 0.5, wait: true, lead: 0, hold: () => !!(GAGS.view().wash && GAGS.view().wash.ph === 'load'), open: () => {} },
    // bath sink trip: moves stool near sink under the faucet, hops on it to wash paws or laundry
    sink: { path: [[118, 236], [150, 232]], dur: 2.3, wait: false, lead: 0.35, open: () => {} },
    // oven roast prep + carry + open door + load + turn knob
    oven: { path: [[76, 246]], dur: 3.4, wait: false, lead: 0, open: () => {} },
    // sneaky heist raids with Жучок
    heistAid: { path: [[76, 258]], dur: 2.35, wait: false, lead: 0.35, open: () => {} },
    heistBurrow: { path: [[102, 286], [96, 272]], dur: 1.35, wait: false, lead: 0.28, open: () => {} },
    // v107: real-time laundry collect/hang & full parcel opening choreography
    washCollect: { path: [[118, 242]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    sinkCollect: { path: [[126, 244]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackUnfold: { path: [[44, 248]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackFold: { path: [[44, 248]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackHang: { path: [[84, 248]], dur: 0.9, wait: false, lead: 0, open: () => {} },
    rackCollect: { path: [[84, 248]], dur: 0.75, wait: false, lead: 0, open: () => {} },
    waterPalm: { path: [[78, 256]], dur: 2.35, wait: false, lead: 0, open: () => {} },
    parcel: { path: [[64, 254]], dur: 2.27, wait: false, lead: 0, open: () => {} },
  };
  const VAC_TOP = 4; // his feet on the vacuum's lid
  function vacTrip(tr, dt) {
    const s = GAME.ageDef().s, o = GAGS.view().vac;
    if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'sit'; tr.t = 0; tr.x0 = tr.mx; tr.y0 = tr.my; AUDIO.play('jump'); } return; }
    if (tr.ph === 'sit') { // a hop up onto the lid
      const k = Math.min(1, tr.t / 0.42), ke = ease(k); tr.mx = tr.x0 + (o.x - tr.x0) * ke; tr.my = tr.y0 + (o.y - VAC_TOP - tr.y0) * ke - Math.sin(Math.PI * k) * 12 * Math.max(0.6, s); tr.shY = k < 0.5 ? tr.y0 : null;
      if (k >= 1) { tr.ph = 'do'; tr.t = 0; tr.ride = true; tr.mx = o.x; tr.my = o.y - VAC_TOP; AUDIO.play('step'); GAGS.vacGo(true); }
      return;
    }
    if (tr.ph === 'do') { if (!GAGS.vacRiding()) { tr.ph = 'back'; tr.t = 0; tr.ride = false; tr.x0 = tr.mx; tr.y0 = tr.my; tr.lx = tr.mx - 16; tr.ly = tr.my + VAC_TOP + 10; } return; }
    if (tr.t < tr.D.lead) { const k = tr.t / tr.D.lead, ke = ease(k); tr.mx = tr.x0 + (tr.lx - tr.x0) * ke; tr.my = tr.y0 + (tr.ly - tr.y0) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s); tr.shY = k > 0.5 ? tr.ly : null; tr.dir = -1; return; } // hops off
    if (!tr.left) { tr.left = true; tr.mx = tr.lx; tr.my = tr.ly; AUDIO.play('step'); tr.path = [[rest.x, rest.y]]; tr.i = 0; }
    tr.shY = tr.my; if (walkTick(tr, dt)) trip = null;
  }
  function rackEnd(f) {
    const rk = (ROOMS.spots('hall', S().home.items) || {}).rackFolded || [4, 184, 26, 52];
    const px = rk[0] + rk[2] - 2, py = rk[1] + rk[3];
    const ang = Math.max(0, Math.min(1, f)) * (Math.PI * 0.48);
    return [px + Math.sin(ang) * 47, py - 4 - Math.cos(ang) * 46];
  }
  function rackLift() {
    if (trip || S().sleeping || room !== 'hall' || APP.scene !== 'home' || trans || mk.eat) return false;
    tripStart('rack'); if (!trip || trip.kind !== 'rack') return false;
    const e = rackEnd(1), s = GAME.ageDef().s, standY = 239;
    trip.path = [[Math.round(Math.max(40, Math.min(92, e[0] + 5 + 4 * s))), standY]];
    const reach = 92 * s; let fs = 1; while (fs > 0.05 && standY - rackEnd(fs - 0.02)[1] < reach * 0.9) fs -= 0.02; trip.fs = Math.max(0.05, fs); // how far up his paws can take it
    return true;
  }
  function rackTrip(tr, dt) {
    const LIFT = 1.5, ease = (k) => k * k * (3 - 2 * k);
    if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'grab'; tr.t = 0; tr.dir = -1; tr.x0 = tr.mx; AUDIO.play('step'); } return; }
    tr.shY = tr.my;
    if (tr.ph === 'grab') { if (tr.t >= 0.45) { tr.ph = 'lift'; tr.t = 0; AUDIO.play('lift'); if (!GAME.ageDef().babble) say(pick(L.g_rackUp || ['Подниму!'])); else AUDIO.play('giggle'); } return; }
    if (tr.ph === 'lift') {
      const k = Math.min(1, tr.t / LIFT), f = 1 - (1 - tr.fs) * ease(k); GAGS.rackSet(f); const e = rackEnd(f);
      tr.mx = Math.max(38, Math.min(tr.x0, Math.round(e[0] + 5 + 4 * GAME.ageDef().s))); // steps leftward right along with the rising bar
      tr.my = 239;
      tr.fxT -= dt; if (tr.fxT <= 0) { tr.fxT = 0.45; AUDIO.play('creak'); fx.spawn('drop', mk.x + rnd(-6, 6), headTop() + 6, { c: '#bfe6ff', vx: rnd(-20, 20), vy: -30, g: 200, life: 0.5 }); }
      if (k >= 1) { tr.ph = 'push'; tr.t = 0; tr.f0 = f; AUDIO.play('jump'); }
      return;
    }
    if (tr.ph === 'push') { const k = Math.min(1, tr.t / 0.3); if (k < 1) GAGS.rackSet(tr.f0 * (1 - ease(k))); else { GAGS.rackSet(0, true); tr.ph = 'phew'; tr.t = 0; } return; }
    if (tr.ph === 'phew' && tr.t >= 0.9) { rest.x = tr.mx; rest.y = tr.my; trip = null; GAME.stat('fun', 2); if (!GAME.ageDef().babble) say(pick(L.g_rackDone || ['Фух!']), 'happy'); else face('happy', 'laugh', 0.8); }
  }
  function rackPose(p, tr) { // squats and grabs the loose end, both paws glued on the rising rail; the push: arms left; «фух»: wipes his brow
    const ph = tr.ph, sc = p.s || 1;
    const hand = (dx, dy) => {
      const e = rackEnd(GAGS.view().rack.fall);
      const rx = (e[0] + dx - mk.x) / sc, ry = (e[1] + dy - mk.y - mk.jy) / sc;
      return [Math.round(Math.max(-34, Math.min(12, rx)) * 2) / 2, Math.round(Math.max(-102, Math.min(-4, ry)) * 2) / 2];
    };
    p.back = 0; p.pose = 'idle';
    if (ph === 'grab') { p.legs = 'tuck'; p.eyes = { mode: 'open', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.3; p.armL = hand(-1, 0); p.armR = hand(1, 1); return; }
    if (ph === 'lift') { const l4 = Math.floor(tr.t * 10) & 3; p.legs = ['walkL', 'stand', 'walkR', 'stand'][l4]; p.bob = Math.round(Math.sin(tr.t * 14) * 0.6); p.eyes = { mode: 'closed' }; p.mouth = 'flat'; p.sweat = 1; p.blush = 1; p.armL = hand(-1, 0); p.armR = hand(1, 1); return; }
    if (ph === 'push') { p.legs = 'stand'; p.eyes = { mode: 'wide', look: [-1, -1] }; p.mouth = 'o'; p.open = 0.5; p.armL = [-26, -74]; p.armR = [-14, -78]; return; }
    p.legs = 'stand'; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.armL = [-17, -15];
    if (tr.t < 0.6) { const w = tr.t / 0.6; p.armR = [Math.round(-4 + 16 * w), -84, 1]; } else p.armR = [17, -15]; // smooth brow-wipe arc
  }
  function vacRide() { if (trip || S().sleeping || room !== 'hall' || APP.scene !== 'home' || trans) return false; tripStart('vac'); return !!trip; }
  const MIRROR_POSES = ['flex', 'hips', 'comb', 'kiss', 'wave'];
  function mirrorPose(tr, id) { // picks (or is told) a pose, says a line about it, a glint runs down the glass
    tr.pose = id || pick(MIRROR_POSES.filter((q) => q !== tr.pose)); tr.pt = 0; const L = DATA.LINES;
    const k = tr.pose === 'hips' && GAME.isSkuf() ? 'm_skuf' : tr.pose === 'hips' && GAME.ageDef().age < 0.4 ? 'm_cute' : 'm_' + tr.pose;
    AUDIO.play('star'); if (L[k]) say(pick(L[k]), 'happy');
    if (tr.pose === 'kiss') later(0.7, () => { if (trip === tr) fx.spawn('heart', mk.x - 16, headTop() + 14, { vx: -26, vy: -18, life: 1.1 }); });
  }
  const TRIP_FOOD = ['banana', 'apple', 'milk', 'salad', 'porridge', 'puree', 'cake', 'watermelon'];
  const CLOTH_C = [['#e9e2d6', '#c4baa8'], ['#c94f6b', '#8f2f48'], ['#8fa6c8', '#5d7090'], ['#f0d0a8', '#c8a070'], ['#5d6a80', '#3a4456'], ['#ffffff', '#c8c8d0'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12']];
  function tripStart(kind, con, quiet) {
    if (mk.fearT > 0) return;
    if (trip && trip.kind === 'walk') { rest.x = trip.mx; rest.y = trip.my; trip = null; } // a thing tapped on the way: he goes from where he is
    if (trip) {
      if (trip.kind === kind && !trip.opened && (trip.ph === 'go' || trip.ph === 'sit' || trip.ph === 'do') && !(trip.stool && trip.ph !== 'do') && !(trip.bStool && trip.ph !== 'do')) tripOpen(); // impatient second tap
      else if (trip.ph === 'back' && trip.t >= trip.D.lead && !UI.sheetOpen) { finishPendingLaundryTrip(trip); trip = null; stool = 'home'; bathStool = 'home'; tripStart(kind, con, quiet); } // changed his mind on the way back
      return;
    }
    const D = TRIPS[kind]; if (!D || S().sleeping || showerSt || mk.eat || APP.scene !== 'home' || trans) return;
    if (kind === 'pc' && !GAME.hasUp('pc')) { noPc(); return; } // Round 6 E: the desk is empty until a computer is bought
    if (kind === 'console' && !conOf(con)) return;
    if (!quiet) AUDIO.play('click'); mk.act = null; cancelTool();
    if (kind === 'knob' && GAGS.view().knob.st !== 'floor') return false; // only a knob that really lies on the floor
    trip = { kind, D, ph: 'go', t: 0, i: 0, mx: mk.x, my: mk.y, path: D.path.map((q) => q.slice()), dir: 1, stepPh: 0, step: 0, door: 0, seat: 0, opened: false, shY: mk.y, fxT: 0.15, sndT: 0, left: false };
    if (kind === 'pc') { const sp = ROOMS.spots('balcony', S().home.items) || {}; if (sp.seat) trip.path = mk.x < 104 ? [[104, balClearY()], [sp.seat[0], Math.max(balClearY(), 286)], [sp.seat[0], GY]] : [[sp.seat[0], GY]]; }
    if (kind === 'heistBurrow') { trip.path = balRoute(mk.x, mk.y, 102, balClearY()).concat([[98, 272]]); }
    if (typeof con === 'function') trip.con = con;
    if (kind === 'console') trip.con = conOf(con);
    if (kind === 'knob') { const k = GAGS.view().knob; // Round 15b #4: picks it up, then climbs onto the corner of the bed (rail → footboard post) and reaches the radiator from there
      trip.path = [[Math.round(Math.max(20, Math.min(160, k.x + 1))), Math.round(Math.max(244, k.y + 4))], [KNOB_BED.foot[0], KNOB_BED.foot[1]]]; trip.climb = true; trip.hops = KNOB_BED.hops.map((q) => q.slice()); trip.cy = KNOB_BED.hops[KNOB_BED.hops.length - 1][1];
      trip.D = Object.assign({}, D, { lead: KNOB_BED.hops.length * HOP_T }); }
    if (kind === 'guitar') trip.baby = !!GAME.ageDef().babble; // Round 9 #1: Кроха, Малыш, Карапуз can't open the bag yet
    if (kind === 'guitar') trip.path = [[Math.round(116 - (24 + 8 * GAME.fat()) * GAME.ageDef().s), 250]]; // just left of the bag, so it stays in sight
    if (kind === 'mirror') trip.path = [[Math.round(Math.max(82, 70 + GAME.ageDef().s * (18 + 9 * GAME.fat()))), 246]]; // clear of mirror glass so raised arms stay visible
    if (kind === 'stove') { const sp = ROOMS.spots('kitchen', S().home.items) || {}, st = sp.stool, at = sp.stoolAt; // Round 14b #8: fetch the stool, stand on it at the counter
      if (st && at) { stool = 'home'; trip.stool = true; trip.climb = true; trip.cy = at[1] - STOOL_TOP; trip.sAt = [st[0] + st[2] / 2, st[1]]; trip.sk = 0;
        trip.D = Object.assign({}, D, { path: [[st[0] + st[2] + 8, st[1] + 2], [at[0], at[1] + 10]], lead: 0.5 }); trip.path = trip.D.path.map((q) => q.slice()); } }
    if (kind === 'sink') {
      const sp = ROOMS.spots('bath', S().home.items) || {}, st = sp.bathStool, at = sp.bathStoolAt || [152, 232];
      const isWash = con === 'wash';
      bathStool = 'home'; trip.bStool = true; trip.climb = true; trip.mode = isWash ? 'wash' : 'paws';
      trip.cy = at[1] - BATH_STOOL_TOP; trip.sAt = st ? [st[0] + st[2] / 2, st[1] + st[3]] : [120, 236]; trip.sk = 0;
      trip.D = Object.assign({}, D, { path: [[120, 238], [at[0], at[1] + 5]], dur: isWash ? 0.5 : 2.5, wait: isWash, hold: isWash ? () => !!GAGS.view().sinkWash : null, lead: 0.38 });
      trip.path = trip.D.path.map((q) => q.slice());
    }
    if (kind === 'fridge' && GAME.little()) { // too small for the shelves: climbs onto the chair in front of the fridge
      const ch = (ROOMS.spots('kitchen', S().home.items) || {}).chair || [152, 198, 22, 52];
      trip.climb = true; trip.cy = ch[1] + 30; trip.D = Object.assign({}, D, { path: [[ch[0] + ch[2] / 2, ch[1] + ch[3] + 6]], lead: 0.45 }); trip.path = trip.D.path.map((q) => q.slice());
    }
    if (kind === 'winClose') {
      const r = con || room;
      trip.winRoom = r;
      if (r === 'balcony') {
        trip.path = mk.x < 102 ? [[104, balClearY()], [124, 248]] : [[124, 248]];
        trip.climb = true;
        trip.hops = [[124, 172], [96, 132]];
        trip.cy = 132;
        trip.D = Object.assign({}, D, { dur: 1.35, lead: 2 * HOP_T, open: () => { if (!trip.winClosed && typeof GAGS !== 'undefined' && GAGS.winClose) { trip.winClosed = true; GAGS.winClose('balcony'); } } });
      } else {
        trip.path = [[86, 248]];
        trip.climb = true;
        trip.hops = [[82, 213], [86, 178]];
        trip.cy = 178;
        trip.D = Object.assign({}, D, { dur: 1.35, lead: 2 * HOP_T, open: () => { if (!trip.winClosed && typeof GAGS !== 'undefined' && GAGS.winClose) { trip.winClosed = true; GAGS.winClose('zal'); } } });
      }
    }
    if (kind === 'waterPalm') {
      const agS = GAME.ageDef().s, wx = Math.round(46 + 22 * agS), wy = Math.round(276 + 5 * agS), cy = balClearY();
      trip.path = (mk.x > 106 && mk.y < cy) ? [[104, cy], [wx, wy]] : [[wx, wy]];
    }
    return true;
  }
  // ---------- Round 6 E: the phone (HUD button) and the computer ----------
  // he takes the phone out (holds it in both hands, looks down at it) and the games sheet opens on «В телефоне»; he keeps it while the sheet is open
  let phoneT = -1;
  const phoneOn = () => phoneT >= 0 && APP.scene === 'home' && !trip && (t - phoneT < 0.7 || (UI.sheetKind === 'games' && UI.gamesDev === 'phone'));
  function phone() {
    if (APP.scene !== 'home' || trans || mk.fearT > 0) return; const s = S();
    if (s.sleeping) { UI.toast('Тсс, ' + s.name + ' спит', UI.I('moon')); return; }
    if (!GAME.hasPhone()) { AUDIO.play('nope'); later(0.2, () => say(pick(DATA.LINES.noPhone))); UI.openShop('tech'); return; }
    if (trip) return; mk.act = null; cancelTool(); phoneT = t; AUDIO.play('phone'); if (Math.random() < 0.5) say(pick(DATA.LINES.phone));
    later(0.6, () => { if (APP.scene === 'home' && !UI.sheetOpen && !UI.hasModal()) UI.openGames('phone'); });
  }
  // Round 7 #6: the consoles — the one asked for if it is there, else whichever is (null: none, or no TV)
  const conOf = (con) => { const ok = (k) => GAME.placed(k) && GAME.hasUp('tv'); return con && ok(con) ? con : DATA.CONSOLES.find(ok) || null; };
  function conOn(tr) { tvOn = true; AUDIO.play(tr.con === 'ps5' ? 'bootPs' : 'bootSw'); if (!GAME.ageDef().babble && Math.random() < 0.5) later(0.5, () => { if (!mk.talk) say(pick(DATA.LINES.console), 'happy'); }); }
  const tvGame = () => (trip && trip.kind === 'console' && (trip.ph === 'do' || trip.ph === 'wait') ? 'menu' : null);
  function toTv(con, gid) { // «К ТВ» in the phone's console tab: he runs to the zal and sits down at the TV
    if (typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive()) return;
    if (!conOf(con)) return; phoneT = -1; say(pick(DATA.LINES.toTv), 'happy'); goTo('zal', true); UI.showRoomTitle(DATA.ROOMS.find((x) => x.id === 'zal').name); tripStart('console', con);
    if (trip && gid) trip.gid = gid;
  }
  function drawPad(c, sp) { // the controller in his paws, seen from behind: a white DualSense / the red and blue Joy-Con grips peek out by his paws
    const hl = sp.handL, hr = sp.handR; if (!hl || !hr) return; const s = sp.s / 1.2, y = Math.round(mk.y + mk.jy + (hl.y + hr.y) / 2), xl = Math.round(mk.x + hl.x), xr = Math.round(mk.x + hr.x), w = Math.max(3, Math.round(4 * s));
    if (trip.con === 'ps5') { P.r(xl + 1, y - 2, w + 1, 4, '#3a3a44'); P.r(xl + 1, y - 2, w, 3, '#f4f5f8'); P.r(xr - w - 1, y - 2, w + 1, 4, '#3a3a44'); P.r(xr - w, y - 2, w, 3, '#f4f5f8'); }
    else { P.r(xl + 1, y - 3, w, 5, '#e8403a'); P.p(xl + 1, y - 3, '#ff7a6a'); P.r(xr - w, y - 3, w, 5, '#2f8ff0'); P.p(xr - 1, y - 3, '#8cc8ff'); }
  }
  function noPc() { AUDIO.play('nope'); say(pick(DATA.LINES.noPc), 'sad'); UI.openShop('tech'); }
  function toPc(gid) { // «К ПК» in the phone's computer tab: he runs to the balcony and sits down at the computer
    if (typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive()) return;
    if (!GAME.hasUp('pc')) { noPc(); return; }
    phoneT = -1; say(pick(DATA.LINES.toPc), 'happy'); goTo('balcony', true); UI.showRoomTitle(DATA.ROOMS.find((x) => x.id === 'balcony').name); tripStart('pc');
    if (trip && gid) trip.gid = gid;
  }
  function drawPhone(c, sp) { // the back of a black phone in his hands, the screen glow on his face
    const hl = sp.handL, hr = sp.handR; const x = Math.round(mk.x + (hl && hr ? (hl.x + hr.x) / 2 : 0)), y = Math.round(mk.y + mk.jy + (hr ? hr.y : -40));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16; c.fillStyle = '#7cd0ff'; c.beginPath(); c.ellipse(x, y - 9, 9, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
    P.r(x - 4, y - 8, 9, 13, '#16161c'); P.r(x - 3, y - 7, 7, 11, '#34343e'); P.r(x - 3, y - 7, 7, 1, '#4a4a56'); P.r(x - 2, y - 6, 2, 2, '#0c0c10'); P.p(x - 2, y - 6, '#5a6a8a'); P.p(x + 2, y - 2, '#4a4a56');
    c.fillStyle = '#a8e4ff'; c.globalAlpha = 0.8; c.fillRect(x - 4, y - 9, 9, 1); c.globalAlpha = 1;
  }
  // Round 35: Smooth guitar unpack & pack with bag lock animation and seamless arm layering
  const GT = { reach: 0.2, zip: 0.8, open: 1.0, take: 1.0, strum: 2.0, pack: 5.8, settle: 7.0, zip2: 7.3, shut: 8.0 };
  const gSmall = () => GAME.little();
  const gDir = (a) => { const r = a * Math.PI / 180; return { hx: Math.sin(r), hy: -Math.cos(r), ux: Math.cos(r), uy: Math.sin(r) }; }; // towards the head / across the strings
  function guitarCase() { const tr = trip; return tr && tr.kind === 'guitar' && !tr.baby && tr.ph === 'do' && tr.t >= GT.zip && tr.t < GT.shut ? 'open' : 'closed'; }
  function gHeld() { // held across him (body at his right hip, the neck up to his left) — a little one props it on the floor beside him
    const s = GAME.ageDef().s; return gSmall() ? { x: mk.x - 15 * s - 10, y: mk.y - 15, a: 10, sc: 1 } : { x: mk.x - 8 * s, y: mk.y + mk.jy - 25 * s, a: 62, sc: 1 }; // Round 8: the guitar is 1.25× (built into ZAL.guitarSpr) — a grown-up holds it almost his own height
  }
  function gPos(tr) { // where the guitar is now: { x, y (its body centre), a (degrees), inCase }
    const C = { x: ZAL.GO[0], y: ZAL.GO[1], a: 0, sc: 1, inCase: true }, t = tr.t; if (tr.ph !== 'do') return C;
    const mv = (k, from, to) => { const e = k * k * (3 - 2 * k); return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * k) * 8, a: from.a + (to.a - from.a) * e, sc: from.sc + (to.sc - from.sc) * e, inCase: false }; };
    if (t < GT.take || t >= GT.settle) return C;
    if (t < GT.strum) return mv((t - GT.take) / (GT.strum - GT.take), C, gHeld());
    if (t < GT.pack) return Object.assign(gHeld(), { inCase: false });
    return mv((t - GT.pack) / (GT.settle - GT.pack), gHeld(), C);
  }
  // Round 9 #1: a baby (Кроха, Малыш, Карапуз) can't unzip the bag — he slaps it three times (a dull «бздынь», the bag shakes on its stand),
  // then whines «Э-э-э-э-э!» and a hint says the guitar opens from «Детёныш»; then he toddles back
  const GB = { slaps: [0.2, 0.75, 1.3], whine: 1.8, end: 3.4 };
  function babyGuitar(tr, dt) {
    const t = tr.t; tr.shake = Math.max(0, (tr.shake || 0) - dt); tr.gp = t < GB.whine ? 'slap' : 'whine';
    tr.sl = tr.sl || 0;
    while (tr.sl < GB.slaps.length && t >= GB.slaps[tr.sl]) {
      tr.sl++; tr.slapT = t; tr.shake = 0.32; AUDIO.play('bzdyn');
      fx.spawn('puff', ZAL.GTR[0] + 4 + rnd(-2, 2), ZAL.GTR[1] + ZAL.GH - 30 + rnd(-4, 4), { life: 0.4 });
    }
    if (t >= GB.whine && !tr.wh) { tr.wh = 1; whine({ noAct: true }); UI.toast('Гитару откроет, когда подрастёт до «Детёныш»', UI.I('lock')); }
    if (t >= GB.end) tr.t = tr.D.dur; // → the generic loop sends him back
  }
  const bagDx = () => (trip && trip.kind === 'guitar' && trip.baby && trip.shake > 0 ? Math.round(Math.sin(trip.shake * 55) * 1.6 * (trip.shake / 0.32 + 0.3)) : 0);
  function guitarTick(tr, dt) {
    if (tr.baby) { babyGuitar(tr, dt); return; }
    const t = tr.t, L = DATA.LINES, ag = GAME.ageDef();
    tr.gp = t < GT.take ? 'open' : t < GT.strum ? 'take' : t < GT.pack ? 'strum' : t < GT.settle ? 'pack' : 'zip';
    if (t >= GT.reach && !tr.z1) { tr.z1 = 1; AUDIO.play('zip'); }
    if (t >= GT.zip2 && !tr.z2) { tr.z2 = 1; AUDIO.play('zip'); }
    tr.wince = Math.max(0, (tr.wince || 0) - dt);
    if (tr.gp === 'strum') {
      tr.sp = (tr.sp || 0) + dt;
      if (!tr.n || tr.sp >= tr.iv) {
        tr.n = (tr.n || 0) + 1; tr.sp = 0; tr.iv = rnd(0.36, 0.56); // never quite in time
        const bad = tr.n === 3 || (tr.n > 3 && !tr.bad && Math.random() < 0.3), g = gPos(tr), d = gDir(g.a); tr.bad = bad; AUDIO.play('strum');
        if (bad) { // a wrong string: twang, a crooked grey note, he winces
          AUDIO.play('twang'); tr.wince = 0.5; fx.spawn('spark', g.x + d.hx * 3, g.y + d.hy * 3, { life: 0.4 });
          fx.spawn('fn', g.x + rnd(-4, 4), g.y - 8, { vx: rnd(-16, 16), vy: -20, life: 1.3, fn: crookedNote });
          if (!ag.babble && !mk.talk && !tr.s2) { tr.s2 = 1; say(pick(L.gTwang), 'sad'); }
        } else fx.spawn('note', g.x + rnd(-6, 6), g.y - 6, { vx: rnd(-30, 30), vy: rnd(-28, -16), life: 1.2, c: tr.n % 3, wob: 7 });
        if (tr.n === 1) { if (ag.babble) { AUDIO.play('giggle'); face('happy', 'laugh', 0.9); } else say(pick(L.guitar), 'happy'); }
      }
    }
    if (tr.gp === 'pack' && !tr.s3) { tr.s3 = 1; GAME.stat('fun', 6); if (!ag.babble && !mk.talk && Math.random() < 0.6) say(pick(L.gEnd)); }
  }
  function crookedNote(ctx, P, p, x, y, k) { // an out-of-tune note: grey, leaning, its stem wobbling
    const G = ['...nn', '..n.n', '..n..', '.n...', 'nn...', 'nn...'], w = Math.round(Math.sin(p.age * 11)); ctx.globalAlpha = Math.max(0, 1 - k * k);
    G.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'n') P.p(Math.round(x) - 2 + i + (j < 3 ? w : 0), Math.round(y) - 3 + j, j > 3 ? '#6a7088' : '#9aa0b8'); }); ctx.globalAlpha = 1;
  }
  function guitarPose(p, tr) {
    p.legs = 'stand'; p.back = 0; if (tr.ph !== 'do') return;
    if (tr.baby) { // slaps: the right paw up, then flat on the bag; the whine: eyes shut, mouth open, a tear, the head shaking
      const s = GAME.ageDef().s, M = (x, y) => [Math.round((x - mk.x) / s), Math.round((y - mk.y - mk.jy) / s), 1];
      if (tr.gp === 'slap') { const d = tr.t - (tr.slapT == null ? -9 : tr.slapT), hy = ZAL.GTR[1] + ZAL.GH - 32; p.armR = d < 0.08 ? M(ZAL.GTR[0] - 4, hy - 18) : d < 0.18 ? M(ZAL.GTR[0] + 6, hy) : M(ZAL.GTR[0] - 2, hy - 14); p.armL = [-17, -15]; p.eyes.look = [1, 0]; if (d < 0.18) { p.eyes.mode = 'closed'; p.mouth = 'o'; } p.bob = d < 0.1 ? 1 : 0; return; }
      const k = tr.t - GB.whine; p.hx = k < 1.3 ? Math.round(Math.sin(k * Math.PI * 5) * (1 - (k / 1.3) * 0.4) * 3) : 0; p.eyes.mode = 'closed'; p.mouth = 'open'; p.open = 1; p.tear = 1; p.blush = 1; p.pose = k < 1.3 ? 'shrug' : 'idle'; return;
    }
    const s = GAME.ageDef().s, g = gPos(tr), d = gDir(g.a), gp = tr.gp, b4 = Math.floor(tr.t * 5) & 3;
    const M = (x, y) => [Math.round((x - mk.x) / s), Math.round((y - mk.y - mk.jy) / s), 1]; // a screen point → an arm target (in front of him)
    if (gp === 'open') { // reaches for the lock, runs the zip down the bag's side, then looks in pleased
      if (tr.t < GT.reach) { p.armR = M(ZAL.GTR[0] + 8, ZAL.GTR[1] + 8); p.armL = [-17, -15]; p.eyes.look = [1, 0]; return; }
      const k = Math.min(1, (tr.t - GT.reach) / (GT.zip - GT.reach));
      const zy = Math.max(ZAL.GTR[1] + 7 + 43 * k, mk.y - 70 * s);
      p.armR = M(ZAL.GTR[0] + (zy - ZAL.GTR[1] < 33 ? 8 : 3), zy); p.armL = [-17, -15]; p.eyes.look = [1, zy < mk.y - 60 * s ? -1 : 0];
      if (tr.t >= GT.zip) { p.eyes.mode = 'happy'; if (!mk.talk) p.mouth = 'smile'; }
      return;
    }
    if (gp === 'zip') { // zips the case back up: hand pulls from bottom to top lock
      if (tr.t >= GT.shut) { p.armR = [19, -40]; p.armL = [-17, -15]; p.eyes.mode = 'happy'; if (!mk.talk) p.mouth = 'smile'; return; }
      const k = Math.max(0, Math.min(1, (tr.t - GT.zip2) / (GT.shut - GT.zip2)));
      const zy = Math.max(ZAL.GTR[1] + 7 + 43 * (1 - k), mk.y - 70 * s);
      p.armR = M(ZAL.GTR[0] + (zy - ZAL.GTR[1] < 33 ? 8 : 3), zy); p.armL = [-17, -15]; p.eyes.look = [1, 0];
      return;
    }
    if (gp === 'take' || gp === 'pack') { p.armR = M(g.x + d.hx * 14, g.y + d.hy * 14); p.armL = M(g.x - d.ux * 2, g.y - d.uy * 2); p.armOv = 1; p.eyes.look = [g.x > mk.x + 4 ? 1 : 0, 1]; return; }
    // strum: a fast down-stroke on each strum, then the paw drifts back up
    const k = tr.sp < 0.09 ? tr.sp / 0.09 : 1 - (tr.sp - 0.09) / Math.max(0.1, (tr.iv || 0.45) - 0.09), st = -4 + 8 * Math.max(0, Math.min(1, k)), sx = g.x - d.hx * 4 * g.sc + d.ux * st, sy = g.y - d.hy * 4 * g.sc + d.uy * st; // over the lower bout, so the sound hole stays in sight
    if (gSmall()) { p.armL = M(sx, sy); p.armR = [[19, -50], [22, -56], [23, -58], [20, -53]][b4]; p.hy = b4 === 1 ? -1 : 0; p.eyes.look = [-1, 1]; }
    else { const kf = 25 * ZAL.GK * g.sc; p.armL = M(sx, sy); p.armR = M(g.x + d.hx * kf, g.y + d.hy * kf); p.eyes.look = [-1, 1]; }
    p.armOv = 1;
    p.bob = tr.sp < 0.15 ? 1 : 0;
    if (tr.wince > 0) { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; }
    else if (!mk.talk && !mk.face) p.mouth = 'smile';
  }
  function drawGuitar(c, sp, x0, y0, front) { // in the open bag: behind him; on the way and in his hands: over him, his paws over the strings
    const tr = trip; if (!tr || tr.ph !== 'do' || tr.baby) return; const g = gPos(tr);
    if (g.inCase ? front || guitarCase() !== 'open' : !front) return;
    const gc = ZAL.guitarSpr(g.a, g.sc); c.drawImage(gc, Math.round(g.x) - gc.width / 2, Math.round(g.y) - gc.height / 2);
    if (!g.inCase && tr.sp < 0.28) {
      const f4 = Math.floor(t * 28) & 3, sy0 = [0, -1, 0, 1][f4];
      c.save();
      c.globalAlpha = 0.72;
      c.fillStyle = '#fff4c8';
      c.fillRect(Math.round(g.x) - 3, Math.round(g.y) + sy0, 7, 1);
      c.restore();
    }
    if (sp && sp.armOv) {
      c.save();
      c.globalAlpha = 1;
      c.imageSmoothingEnabled = false;
      c.drawImage(sp.armOv, x0, y0);
      c.restore();
    }
  }
  function tripOpen() { const tr = trip; if (!tr || tr.opened) return; tr.opened = true;
    if (tr.auto) { tr.food = tr.auto.pick(); if (tr.food) fx.spawn('img', mk.x, headTop() + 30, { img: ART.food(tr.food), vx: 0, vy: -40, g: 0, life: 0.6 }); else AUDIO.play('nope'); return; } // Round 14: by himself — no shop sheet
    if (!UI.sheetOpen && !UI.hasModal() && APP.scene === 'home') tr.D.open(tr); }
  function seatY() { const sp = ROOMS.spots('balcony', S().home.items) || {}; return (sp.seat ? sp.seat[1] : 231) + (18.5 - 5.2 * GAME.fat()) * GAME.ageDef().s; }
  function walkTick(tr, dt) { // follow the path with acceleration, deceleration & footplant squash
    const ag = GAME.ageDef(), v = (62 + 30 * ag.s) * (1 - 0.2 * GAME.fat()) * (dashing ? 1.55 : sneaking ? 0.55 : 1);
    tr.spd = Math.min(1, (tr.spd || 0.72) + dt * (dashing ? 10 : 7.0));
    const lastPt = tr.path[tr.path.length - 1];
    const remD = tr.i === tr.path.length - 1 && lastPt ? Math.hypot(lastPt[0] - tr.mx, lastPt[1] - tr.my) : 99;
    const decel = remD < 5 ? Math.max(0.7, remD / 5) : 1;
    let left = v * tr.spd * decel * dt;
    while (left > 1e-6 && tr.i < tr.path.length) {
      const q = tr.path[tr.i], dx = q[0] - tr.mx, dy = q[1] - tr.my, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.5) tr.dir = Math.sign(dx);
      if (d <= left) { tr.mx = q[0]; tr.my = q[1]; tr.i++; left -= d; } else { tr.mx += dx / d * left; tr.my += dy / d * left; left = 0; }
    }
    if (tr.kind === 'walk') {
      const col = cheepsCol();
      if (col) {
        const hw = col.rx + 9, hh = col.ry + 4;
        if (Math.abs(tr.mx - col.x) < hw && Math.abs(tr.my - col.y) < hh) {
          const dLeft = Math.abs(tr.mx - (col.x - hw)), dRight = Math.abs(col.x + hw - tr.mx);
          const dTop = Math.abs(tr.my - (col.y - hh)), dBot = Math.abs(col.y + hh - tr.my);
          const mn = Math.min(dLeft, dRight, dTop, dBot);
          if (mn === dLeft) tr.mx = col.x - hw;
          else if (mn === dRight) tr.mx = col.x + hw;
          else if (mn === dTop) tr.my = col.y - hh;
          else tr.my = col.y + hh;
          [tr.mx, tr.my] = clampToWalkBounds(tr.mx, tr.my);
          squish(1.06, 0.94); lookAt(col.x, col.y - 20, 0.8);
          tr.i = tr.path.length;
        }
      }
    }
    if (room === 'balcony' && tr.kind === 'walk' && tr.mx < 96 && tr.my < Math.min(284, balClearY() - 1)) {
      tr.my = Math.min(maxWalkY(), 286);
    }
    tr.stepPh += dt * Math.min(16, v * tr.spd / Math.max(5, 11 * ag.s)); const st = Math.floor(tr.stepPh);
    if (st !== tr.step) {
      tr.step = st;
      if (st % 2 === 0 || dashing) {
        AUDIO.play('step');
        squish(dashing ? 1.08 : sneaking ? 1.03 : 1.05, dashing ? 0.92 : sneaking ? 0.97 : 0.96);
        if (!sneaking) fx.spawn('puff', tr.mx - tr.dir * (6 * ag.s), tr.my + 1, { vx: -tr.dir * rnd(10, dashing ? 32 : 22), vy: rnd(-8, -2), r0: 1, r1: dashing ? 3.2 : 2.5, life: 0.3, c: '#dfd3c0', alpha: 0.5 });
      }
    }
    const done = tr.i >= tr.path.length;
    if (done) squish(1.06, 0.95);
    return done;
  }
  function ovenTrip(tr, dt) {
    const ov = tr.oven || (tr.oven = { ph: 'go', door: 0, pot: 'counter', heat: 0, knobbed: false, closedSnd: false });
    tr.shY = tr.my;
    if (tr.ph === 'go') {
      if (walkTick(tr, dt)) { tr.ph = 'prep'; ov.ph = 'prep'; tr.t = 0; ov.pot = 'counter'; tr.fxT = 0.08; tr.sndT = 0.1; }
      return;
    }
    if (tr.ph === 'prep') {
      tr.fxT -= dt; tr.sndT -= dt;
      if (tr.sndT <= 0) { tr.sndT = 0.28; AUDIO.play('pop'); squish(1.04, 0.97); }
      if (tr.fxT <= 0) { tr.fxT = 0.16; fx.spawn('crumb', 80 + rnd(-5, 5), 156 + rnd(-3, 2), { c: pick(['#e88a3a', '#66b848', '#f2d680']), sz: 1, vx: rnd(-16, 16), vy: rnd(-28, -10), g: 160, life: 0.55 }); }
      if (tr.t >= 1.25) { AUDIO.play('lift'); squish(1.10, 0.90); ov.pot = 'held'; tr.ph = 'carry'; ov.ph = 'carry'; tr.t = 0; tr.path = [[82, 248]]; tr.i = 0; }
      return;
    }
    if (tr.ph === 'carry') {
      if (walkTick(tr, dt)) { tr.ph = 'open'; ov.ph = 'open'; tr.t = 0; AUDIO.play('creak'); squish(1.05, 0.96, 0.03); }
      return;
    }
    if (tr.ph === 'open') {
      const u = Math.min(1, tr.t / 0.45);
      ov.door = 1 - Math.pow(1 - u, 3);
      if (tr.t >= 0.55) { tr.ph = 'load'; ov.ph = 'load'; tr.t = 0; ov.pot = 'rack'; AUDIO.play('thunk'); squish(1.07, 0.94, 0.04); }
      return;
    }
    if (tr.ph === 'load') {
      if (tr.t < 0.45) { ov.door = 1; ov.pot = 'rack'; }
      else if (tr.t < 0.80) { const u = (tr.t - 0.45) / 0.35; ov.door = Math.max(0, 1 - u * u); if (!ov.closedSnd && tr.t >= 0.76) { ov.closedSnd = true; AUDIO.play('fridgeClose'); squish(1.04, 0.96); } }
      else {
        ov.door = 0;
        if (!ov.knobbed) {
          ov.knobbed = true; ov.heat = 1;
          AUDIO.play('switch'); AUDIO.play('hob'); squish(0.93, 1.09);
          for (let i = 0; i < 6; i++) fx.spawn('spark', 102 + rnd(-7, 7), 187 + rnd(-4, 8), { life: 0.7, vy: -14 });
          if (!GAME.ageDef().babble) say(pick(DATA.LINES.g_ovenStart), 'happy');
        }
      }
      if (tr.t >= 1.05) { tr.ph = 'back'; ov.ph = 'back'; tr.t = 0; tr.path = [[rest.x, rest.y]]; tr.i = 0; tr.oven = null; }
      return;
    }
    if (tr.ph === 'back') {
      if (walkTick(tr, dt)) { rest.x = tr.mx; rest.y = tr.my; trip = null; }
    }
  }
  function tripTick(dt) {
    const tr = trip, D = tr.D, s = GAME.ageDef().s, held = () => UI.sheetOpen || UI.hasModal() || APP.scene !== 'home' || !!(D.hold && D.hold()); tr.t += dt;
    if (tr.kind === 'oven') { ovenTrip(tr, dt); return; }
    if (tr.kind === 'vac') { vacTrip(tr, dt); return; }
    if (tr.kind === 'rack') { rackTrip(tr, dt); return; }
    if (tr.kind === 'parcel') { parcelTripTick(tr, dt); return; }
    if (tr.kind === 'waterPalm') {
      if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'do'; tr.t = 0; squish(0.94, 1.07); AUDIO.play('water'); } return; }
      if (tr.ph === 'do') {
        if (watering) watering.t = tr.t;
        if (tr.t >= 0.55 && !tr.snd2) { tr.snd2 = 1; AUDIO.play('water'); }
        if (tr.t >= 1.15 && !tr.snd3) { tr.snd3 = 1; AUDIO.play('water'); }
        if (tr.t >= 0.45 && !tr.bounced) { tr.bounced = 1; th.palmBounce = 1; }
        if (tr.t >= tr.D.dur) { watering = null; tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
        return;
      }
      tr.shY = tr.my; if (walkTick(tr, dt)) trip = null;
      return;
    }
    if (tr.kind === 'washCollect' || tr.kind === 'sinkCollect' || tr.kind === 'rackUnfold' || tr.kind === 'rackFold' || tr.kind === 'rackHang' || tr.kind === 'rackCollect') {
      if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'do'; tr.t = 0; squish(0.92, 1.09); } return; }
      if (tr.ph === 'do') {
        if (!tr.done && tr.t >= (tr.D.dur || 0.6) * 0.55) {
          tr.done = true;
          if (tr.con && typeof tr.con === 'function') tr.con();
          if (tr.kind === 'rackCollect' || tr.kind === 'washCollect' || tr.kind === 'sinkCollect') hop(60);
        }
        if (tr.t >= (tr.D.dur || 0.6)) { tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
        return;
      }
      tr.shY = tr.my; if (walkTick(tr, dt)) trip = null;
      return;
    }
    if (tr.stool && stoolTick(tr, dt)) return;
    if (tr.bStool && bathStoolTick(tr, dt)) return;
    if (tr.kind === 'walk') { tr.shY = tr.my; if (walkTick(tr, dt)) { rest.x = tr.mx; rest.y = tr.my; trip = null; if (tr.then) tr.then(); } return; }
    if (tr.kind === 'knob' && tr.ph === 'go' && !tr.got && tr.i >= 1) { tr.ph = 'pick'; tr.t = 0; tr.got = true; squish(1.08, 0.92); return; }
    if (tr.kind === 'knob' && tr.ph === 'pick') {
      tr.shY = tr.my;
      if (!tr.picked && tr.t >= 0.22) {
        tr.picked = true; GAGS.knobPick();
        fx.spawn('spark', tr.mx + 4, tr.my - 10, { life: 0.45, vy: -14 });
        if (!GAME.ageDef().babble) say(pick(DATA.LINES.g_knobPick || ['Ага, вот ты где!']));
      }
      if (tr.t >= 0.42) { tr.ph = 'go'; tr.t = 0; hop(35); squish(0.92, 1.09); }
      return;
    }
    if (tr.ph === 'go') {
      tr.shY = tr.my;
      if (walkTick(tr, dt)) { tr.t = 0; if (D.sit || tr.climb) { tr.ph = 'sit'; tr.y0 = tr.my; tr.x0 = tr.mx; tr.seatY = tr.kind === 'toilet' ? 208 : (tr.climb ? tr.cy : D.floor ? tr.my + (18.5 - 5.2 * GAME.fat()) * s : seatY()); if (!tr.stool) { AUDIO.play('jump'); squish(0.90, 1.12); } } else { tr.ph = 'do'; if (tr.kind === 'fridge') AUDIO.play('fridge'); if (tr.kind === 'mirror') mirrorPose(tr); } }
    } else if (tr.ph === 'sit' && tr.hops) { // Round 15b #4: up in a few hops (onto the bed rail, then the footboard post)
      if (tr.x0h === undefined) tr.x0h = tr.mx; const H = tr.hops, i = Math.min(H.length - 1, Math.floor(tr.t / HOP_T)), k = Math.min(1, (tr.t - i * HOP_T) / HOP_T), ke = ease(k), a = i ? H[i - 1] : [tr.x0h, tr.y0], b = H[i];
      if ((tr.hopN || 0) <= i) { tr.hopN = i + 1; if (i) AUDIO.play('creak'); }
      tr.mx = a[0] + (b[0] - a[0]) * ke; tr.my = a[1] + (b[1] - a[1]) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s); tr.shY = b[1]; tr.dir = 1;
      if (tr.t >= H.length * HOP_T) { tr.ph = 'do'; tr.t = 0; tr.mx = b[0]; tr.my = b[1]; tr.shY = b[1]; }
    } else if (tr.ph === 'sit') { // hop up onto the office chair / toilet, turning around in the air
      const k = Math.min(1, tr.t / 0.45), ke = ease(k);
      const targetX = tr.kind === 'toilet' ? 22 : tr.mx;
      tr.mx = (tr.x0 !== undefined ? tr.x0 : tr.mx) + (targetX - (tr.x0 !== undefined ? tr.x0 : tr.mx)) * ke;
      tr.my = tr.y0 + (tr.seatY - tr.y0) * ke - Math.sin(Math.PI * k) * (D.floor ? 6 : 14) * Math.max(0.6, s);
      tr.seat = k > 0.5 ? 1 : 0; tr.shY = tr.climb || D.floor ? tr.y0 : GY;
      if (k >= 1) { tr.ph = 'do'; tr.t = 0; tr.mx = targetX; tr.my = tr.seatY; tr.shY = tr.climb ? tr.seatY : D.floor ? tr.y0 : null; squish(1.10, 0.91); if (D.floor) conOn(tr); else AUDIO.play('creak'); if (tr.climb && tr.kind === 'fridge') AUDIO.play('fridge'); }
    } else if (tr.ph === 'do' || tr.ph === 'wait') {
      if (tr.kind === 'fridge' && !tr.heistHold) {
        const prevD = tr.door;
        tr.doorT = Math.min(0.3, (tr.doorT || 0) + dt);
        tr.door = ease(tr.doorT / 0.3);
        if (prevD < 0.4 && tr.door >= 0.4) {
          for (let i = 0; i < 3; i++) fx.spawn('puff', 148 + rnd(-4, 6), 210 + rnd(-12, 10), { c: '#dff4ff', r0: 1.5, r1: 4.5, vx: rnd(-10, 4), vy: rnd(8, 18), life: 0.75, alpha: 0.5 });
        }
      }
      if (tr.kind === 'heistAid' && !tr.heistHold) {
        if (tr.t < 0.45) {
          tr.aidPh = 'aim'; tr.aidCast = 0; tr.aidReel = 0; tr.aidDoor = 0;
        } else if (tr.t < 1.00) {
          if (tr.aidPh !== 'cast') { AUDIO.play('whoosh'); squish(0.92, 1.09, -0.05); }
          tr.aidPh = 'cast'; tr.aidCast = ease((tr.t - 0.45) / 0.55); tr.aidDoor = 0;
        } else if (tr.t < 1.75) {
          if (tr.aidPh !== 'reel') { AUDIO.play('creak'); later(0.12, () => AUDIO.play('pop')); }
          tr.aidPh = 'reel'; tr.aidDoor = ease((tr.t - 1.00) / 0.25);
          tr.aidReel = ease((tr.t - 1.00) / 0.75);
          if (!tr.aidTaken && tr.t >= 1.12) { tr.aidTaken = true; fx.spawn('spark', 18, 53, { life: 0.5, vy: -12 }); }
        } else {
          if (tr.aidPh !== 'catch') { AUDIO.play('coin'); squish(1.10, 0.91); fx.spawn('spark', mk.x - 10, mk.y - 36, { life: 0.55, vy: -16 }); }
          tr.aidPh = 'catch'; tr.aidDoor = 1; tr.aidReel = 1;
        }
      }
      tripBusy(tr, dt);
      if (tr.heistHold) return;
      if (tr.ph === 'do' && tr.t >= D.dur) { if (!tr.opened) tripOpen(); tr.t = 0; tr.ph = D.wait && held() ? 'wait' : 'back'; if (tr.ph === 'back') tripLeave(tr); }
      else if (tr.ph === 'wait' && !held()) { tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
    } else if (tr.ph === 'back') {
      if (tr.t < D.lead) { // first shut the fridge / hop off the chair
        const k = Math.min(1, tr.t / D.lead), ke = ease(k); if (tr.kind === 'fridge') tr.door = 1 - ke; if (tr.kind === 'heistAid') tr.aidDoor = 1 - ke;
        if (tr.kind === 'toilet') {
          if (!tr.flushed) {
            tr.flushed = true; AUDIO.play('splash');
            for (let i = 0; i < 7; i++) fx.spawn('drop', 18 + rnd(-6, 6), 206, { vx: rnd(-15, 15), vy: rnd(-35, -10), g: 260, life: 0.6, c: '#8fd0f8' });
          }
          const y1 = tr.y0 || GY, x1 = tr.x0 || 28;
          tr.my = tr.seatY + (y1 - tr.seatY) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s);
          tr.mx = 22 + (x1 - 22) * ke;
          tr.shY = y1;
        } else if (tr.kind === 'pc' || D.floor) {
          const y1 = D.floor ? tr.y0 : GY; tr.my = tr.seatY + (y1 - tr.seatY) * ke - Math.sin(Math.PI * k) * (D.floor ? 6 : 10) * Math.max(0.6, s); tr.seat = k < 0.5 ? 1 : 0; tr.shY = y1;
        }
        if (tr.hops) { const H = [[tr.x0h, tr.y0], ...tr.hops].reverse(), i = Math.min(H.length - 2, Math.floor(tr.t / HOP_T)), q = Math.min(1, (tr.t - i * HOP_T) / HOP_T), qe = ease(q), a = H[i], b = H[i + 1];
          tr.mx = a[0] + (b[0] - a[0]) * qe; tr.my = a[1] + (b[1] - a[1]) * qe - Math.sin(Math.PI * q) * 8 * Math.max(0.6, s); tr.shY = b[1]; return; } // hops back down the same way
        if (tr.climb) { const j = Math.max(0, (k - 0.4) / 0.6), je = ease(j); tr.my = tr.seatY + (tr.y0 - tr.seatY) * je - Math.sin(Math.PI * j) * 8 * Math.max(0.6, s); tr.shY = j > 0 ? tr.y0 : tr.seatY; } // shuts the door, then hops down
        return;
      }
      if (!tr.left) { tr.left = true; tr.door = 0; tr.seat = 0; if (tr.kind === 'fridge') AUDIO.play('fridgeClose'); if (tr.kind === 'pc' || tr.kind === 'toilet' || tr.climb || D.floor) { tr.my = tr.climb || D.floor ? tr.y0 : GY; if (tr.kind === 'toilet') tr.mx = tr.x0 || 28; else if (tr.hops) tr.mx = tr.x0h; AUDIO.play('step'); } }
      tr.shY = tr.my; if (walkTick(tr, dt)) { trip = null; if (tr.auto) tr.auto.after(tr.food || null); }
    }
  }
  function chairTick(dt) { // slides out of his way once he is past the table's left edge, scrapes, and goes back after him
    const want = room === 'kitchen' && trip && trip.kind === 'fridge' && !trip.climb && trip.mx > 108 ? CHAIR_DX : 0, d = want - chairDx;
    if (Math.abs(d) < 0.01) { chairMv = false; return; }
    if (!chairMv) { chairMv = true; AUDIO.play('scrape'); }
    chairDx += Math.sign(d) * Math.min(Math.abs(d), dt * 48);
  }
  // Round 14b #8: the stool in his paws — lifted from the floor (0.4 s), carried in front of him, put down at the counter, climbed;
  // after the pancakes he hops down, picks it up again and carries it back to its place by the sofa
  function carryStoolTick(tr, dt, o) {
    const sp = ROOMS.spots(o.room, S().home.items) || {}, st = sp[o.spot], at = sp[o.at]; if (!st || !at) return false;
    const hf = o.homeFeet(st), grab = (x, y) => { tr.sAt = [x, y]; tr.sk = 0; o.set('held'); AUDIO.play('lift'); squish(1.07, 0.94); };
    if (tr.ph === 'go' && tr.i >= 1 && !tr.got) {
      if (o.get() !== 'held') { grab(hf[0], hf[1]); tr.dir = -1; }
      tr.sk = Math.min(1, tr.sk + dt / o.grabT); tr.shY = tr.my; if (tr.sk < 1) return true; tr.got = true; return false;
    }
    if (tr.ph === 'sit' && !tr.placed) {
      if (!tr.lower) { tr.lower = true; tr.sAt = [at[0], at[1]]; tr.dir = 1; }
      tr.sk = Math.max(0, tr.sk - dt / o.putT); tr.t = 0; tr.shY = tr.my;
      if (tr.sk > 0) return true; tr.placed = true; o.set('placed'); AUDIO.play('thunk'); AUDIO.play('jump'); squish(0.89, 1.13); return true;
    }
    if (tr.ph === 'back' && tr.left && !tr.got2) {
      if (o.get() === 'placed') grab(at[0], at[1]);
      tr.sk = Math.min(1, tr.sk + dt / o.grabT); tr.shY = tr.my; if (tr.sk < 1) return true; tr.got2 = true; return false;
    }
    if (tr.ph === 'back' && tr.got2 && tr.i >= 1 && o.get() === 'held') {
      if (!tr.lower2) { tr.lower2 = true; tr.sAt = [hf[0], hf[1]]; tr.dir = -1; }
      tr.sk = Math.max(0, tr.sk - dt / o.putT); tr.shY = tr.my; if (tr.sk > 0) return true; o.set('home'); AUDIO.play('thunk'); return false;
    }
    return false;
  }
  const stoolTick = (tr, dt) => carryStoolTick(tr, dt, { room: 'kitchen', spot: 'stool', at: 'stoolAt', grabT: 0.4, putT: 0.3, get: () => stool, set: (v) => { stool = v; }, homeFeet: (st) => [st[0] + st[2] / 2, st[1]] });
  const bathStoolTick = (tr, dt) => carryStoolTick(tr, dt, { room: 'bath', spot: 'bathStool', at: 'bathStoolAt', grabT: 0.22, putT: 0.18, get: () => bathStool, set: (v) => { bathStool = v; }, homeFeet: (st) => [st[0] + st[2] / 2, st[1] + st[3]] });
  function stoolArt(P, cx, by) { // a light wooden step stool: a top with a hand hole, one step, splayed legs, a brace
    const x = Math.round(cx) - 10, y = Math.round(by) - 26, W = '#d6a466', L = '#eec68a', D = '#a8743c', DD = '#6e4624';
    for (let j = 5; j < 26; j++) { const o = j >= 16 ? 1 : 0; P.r(x + 4 + o, y + j, 2, 1, DD); P.r(x + 14 - o, y + j, 2, 1, DD); } // the back legs
    for (let j = 5; j < 26; j++) { const o = j >= 16 ? 1 : 0; P.r(x + 1 - o, y + j, 3, 1, W); P.p(x + 3 - o, y + j, D); P.r(x + 16 + o, y + j, 3, 1, W); P.p(x + 16 + o, y + j, L); }
    P.r(x + 1, y + 13, 18, 2, L); P.r(x + 1, y + 15, 18, 2, W); P.r(x + 1, y + 17, 18, 1, D); // the step
    P.r(x + 2, y + 22, 16, 1, D); // the brace
    P.r(x, y, 20, 2, L); P.r(x, y + 2, 20, 3, W); P.r(x, y + 5, 20, 1, D); P.r(x + 7, y + 3, 6, 1, DD); P.p(x, y, W); P.p(x + 19, y, W); // the top, the hand hole
  }
  function bathStoolArt(P, cx, by) { // taller 2-step bathroom step-stool (29px): white molded body, teal non-slip pad, two rungs, chrome legs
    const x = Math.round(cx) - 9, y = Math.round(by) - 29, WH = '#f4f4f2', SH = '#d6d8dc', CH = '#9aa2ac', PAD = '#6d869e', PAD_L = '#96b2cc';
    for (let j = 5; j < 29; j++) { const o = j >= 18 ? 1 : 0; P.r(x + 3 + o, y + j, 2, 1, CH); P.r(x + 13 - o, y + j, 2, 1, CH); }
    for (let j = 4; j < 29; j++) { const o = j >= 18 ? 1 : 0; P.r(x + 1 - o, y + j, 2, 1, WH); P.r(x + 15 + o, y + j, 2, 1, SH); }
    P.r(x + 2, y + 11, 14, 2, WH); P.r(x + 2, y + 13, 14, 1, CH);
    P.r(x + 2, y + 20, 14, 2, WH); P.r(x + 2, y + 22, 14, 1, CH);
    P.r(x + 1, y + 25, 16, 1, CH);
    P.r(x, y + 1, 18, 3, WH); P.r(x, y + 4, 18, 1, SH);
    P.r(x + 2, y, 14, 2, PAD); P.r(x + 3, y, 12, 1, PAD_L);
    for (let px = x + 4; px <= x + 13; px += 3) P.p(px, y + 1, '#587088');
  }
  function stoolPosFor(state, homePt, atPt, hPx, isBath) {
    if (state === 'home') return homePt;
    if (state === 'placed') return atPt || null;
    const tr = trip, k = tr && (tr.stool || tr.bStool) ? tr.sk : 1, from = tr && tr.sAt ? tr.sAt : [mk.x, mk.y], sp2 = mk.sp, hy = mk.y + mk.jy + (sp2 && sp2.handR ? sp2.handR.y : -20);
    const top = Math.min(hy - 5, mk.y + mk.jy - (isBath ? 27 : 30)), e = k * k * (3 - 2 * k);
    return [from[0] + (mk.x - from[0]) * e, from[1] + (top + hPx - from[1]) * e];
  }
  function drawStool(c, front) { // front: after him (in his paws, or he stands behind it)
    if (room === 'kitchen') {
      const sp = ROOMS.spots('kitchen', S().home.items) || {}, st = sp.stool, at = sp.stoolAt; if (!st) return;
      const q = stoolPosFor(stool, [st[0] + st[2] / 2, st[1]], at && [at[0], at[1]], 26, false); if (!q) return;
      const isFront = stool === 'held' || (stool === 'home' && mk.y < q[1]); if (isFront !== front) return;
      if (stool !== 'held') P.shadow(q[0], q[1], 12, 2, 0.25); stoolArt(P, q[0], q[1]);
    } else if (room === 'bath') {
      const sp = ROOMS.spots('bath', S().home.items) || {}, st = sp.bathStool, at = sp.bathStoolAt; if (!st) return;
      const q = stoolPosFor(bathStool, [st[0] + st[2] / 2, st[1] + st[3]], at && [at[0], at[1]], 29, true); if (!q) return;
      if (bathStool === 'home') { if (front !== 'bathHome') return; }
      else if (bathStool === 'placed') { if (front !== false) return; }
      else { if (front !== true) return; }
      if (bathStool !== 'held') P.shadow(q[0], q[1], 10, 2, 0.24); bathStoolArt(P, q[0], q[1]);
    }
  }
  function tripLeave(tr) {
    if (room === 'balcony') {
      const pts = tr.D.path.slice(0, -1).reverse().map((q) => q.slice()).concat(balRoute(tr.mx, tr.my, rest.x, rest.y));
      tr.path = pts;
    } else {
      tr.path = tr.D.path.slice(0, -1).reverse().map((q) => q.slice()).concat([[rest.x, rest.y]]);
    }
    tr.i = 0; if (!tr.D.lead) tr.left = true;
  }
  function tripBusy(tr, dt) { // rummaging: rustle, food / clothes flying out, keys clacking
    if (tr.kind === 'toilet') {
      if (!tr.puk && tr.t > 1.2) {
        tr.puk = true;
        AUDIO.play('puk');
        fx.spawn('ring', mk.x, mk.y - 12, { r0: 2, r1: 10, life: 0.4, c: '#ffffff' });
        face('wide', 'o', 0.5);
        later(0.5, () => { if (trip === tr) face('closed', 'smile', 2.0); });
        later(0.6, () => { if (trip === tr && !mk.talk) say(pick((DATA.LINES && DATA.LINES.toilet) || ['Фу-у-х!', 'Уединение...', 'Не подглядывай!', 'Кайф!', 'Жур-жур!']), 'happy'); });
        GAME.stat('clean', 2);
      }
      return;
    }
    if (tr.kind === 'mirror') { tr.pt = (tr.pt || 0) + dt; return; }
    if (tr.kind === 'winClose') {
      if (!tr.closed && tr.t > 0.45) {
        tr.closed = true;
        tr.opened = true;
        if (tr.D.open) tr.D.open();
        if (!GAME.ageDef().babble && Math.random() < 0.6) say('Фух! Теперь тепло.');
      }
      if (!tr.winClosed && tr.t >= 0.30) { tr.winClosed = true; if (typeof GAGS !== 'undefined' && GAGS.winClose) GAGS.winClose(tr.winRoom); }
      if (!tr.winLock && tr.t >= 0.88) { tr.winLock = true; AUDIO.play('click'); squish(1.06, 0.94); }
      return;
    }
    if (tr.kind === 'knob') {
      if (!tr.scr1 && tr.t >= 0.55) { tr.scr1 = true; AUDIO.play('screw'); }
      if (!tr.scr2 && tr.t >= 1.05) { tr.scr2 = true; AUDIO.play('screw'); }
      if (!tr.scr3 && tr.t >= 1.55) { tr.scr3 = true; squish(0.92, 1.08); fx.spawn('spark', KNOB_BED.knob[0], KNOB_BED.knob[1], { life: 0.5, vy: -12 }); }
      return;
    }
    if (tr.kind === 'guitar') { guitarTick(tr, dt); return; }
    if (tr.kind === 'wash') return;
    if (tr.kind === 'sink') {
      if (tr.ph === 'do') {
        if (!tr.tapOn && tr.t >= 0.22) {
          tr.tapOn = true;
          squish(1.06, 0.95, 0.04);
          if (typeof GAGS !== 'undefined' && GAGS.sinkTurnOn) GAGS.sinkTurnOn(tr.mode);
        }
        if (tr.tapOn && tr.mode === 'paws') {
          tr.fxT -= dt; tr.sndT -= dt;
          if (tr.sndT <= 0) { tr.sndT = 0.45; AUDIO.play('scrub'); squish(1.04, 0.97, -0.025); }
          if (tr.fxT <= 0) {
            tr.fxT = 0.26;
            fx.spawn('bubble', 152 + rnd(-6, 6), 165, { r: Math.floor(rnd(0, 2)), vy: rnd(-18, -9), vx: rnd(-6, 6), wob: 3, life: 0.8 });
            fx.spawn('drop', 152 + rnd(-5, 5), 167, { vx: rnd(-12, 12), vy: rnd(-16, -6), g: 200, life: 0.4, c: '#c8ecff' });
          }
        }
      }
      return;
    }
    if (tr.kind === 'stove') { tr.fxT -= dt; if (GAME.little() && !tr.stool && mk.jy >= 0 && tr.fxT <= 0 && GAGS.cooking() && GAGS.cookPose() !== 'head') { tr.fxT = rnd(0.6, 1.0); hop(60); } return; } // the little one hops to see into the pan
    const fast = tr.ph === 'do'; tr.fxT -= dt; tr.sndT -= dt; if (!fast) return;
    const sp = mk.sp, hy = mk.y + (sp ? sp.head.y : -70);
    if (tr.kind === 'pc') { if (tr.sndT <= 0) { tr.sndT = rnd(0.25, 0.4); AUDIO.play('keys'); } return; }
    if (tr.kind === 'console') { if (tr.sndT <= 0) { tr.sndT = rnd(0.3, 0.5); AUDIO.play('pad'); } return; }
    if (tr.sndT <= 0) { tr.sndT = rnd(0.15, 0.28); AUDIO.play('rustle'); }
    if (tr.fxT > 0) return;
    if (tr.kind === 'fridge' && tr.door >= 1 && GAME.little() && mk.jy >= 0 && Math.random() < 0.5) hop(75); // the little one jumps to reach the shelves
    if (tr.kind === 'fridge' && tr.door >= 1 && !tr.heistHold) { tr.fxT = rnd(0.28, 0.42); const ids = TRIP_FOOD.filter((id) => DATA.FOODS[id]); fx.spawn('img', mk.x + rnd(-9, 9), hy - rnd(2, 12), { img: ART.food(pick(ids)), vx: rnd(-55, 55), vy: rnd(-120, -75), g: 380, life: 0.75 }); }
    if (tr.kind === 'heistAid') {
      if (tr.aidPh === 'reel' && (tr.aidDoor || 0) >= 0.7) { tr.fxT = 0.22; fx.spawn('spark', 18 + rnd(-6, 6), 54 + rnd(-4, 6), { life: 0.5, vy: -12 }); }
      return;
    }
    if (tr.kind === 'heistBurrow') { if (!tr.heistHold) { tr.fxT = 0.22; AUDIO.play('dig'); for (let i = 0; i < 3; i++) fx.spawn('crumb', 68 + rnd(-10, 10), 252, { c: i % 2 ? '#5a3c28' : '#ffd23a', sz: 2, vx: rnd(-24, 24), vy: rnd(-48, -18), g: 220, life: 0.7, floor: 260 }); } return; }
    if (tr.kind === 'wardrobe') { tr.fxT = rnd(0.12, 0.2); const [c, d] = pick(CLOTH_C), s = GAME.ageDef().s; fx.spawn('cloth', mk.x - 14 * s + rnd(-5, 5), mk.y - 62 * s + rnd(-8, 8), { c, d, vx: rnd(25, 95), vy: rnd(-125, -65), g: 340, life: 1.4, floor: rnd(242, 264) }); }
  }
  function tripPose(p) {
    const tr = trip, ph = tr.ph, walking = ph === 'go' || (ph === 'back' && tr.t >= tr.D.lead);
    const back = () => { p.back = 1; p.eyes = { mode: 'open' }; p.mouth = 'smile'; p.open = 0; p.blush = 0; p.tear = 0; p.sweat = 0; p.pose = 'idle'; p.hx = 0; };
    if (tr.kind === 'oven') {
      if (tr.ph === 'prep') { back(); const phO = tr.t * 14; p.bob = Math.round(Math.sin(phO) * 0.7); p.armL = [Math.round(-10 + Math.cos(phO) * 2), Math.round(-70 + Math.sin(phO) * 4)]; p.armR = [Math.round(12 - Math.cos(phO) * 2), Math.round(-70 - Math.sin(phO) * 4)]; return; }
      if (tr.ph === 'carry') { const f6 = Math.floor((tr.stepPh || 0) * 1.5) % 6; p.legs = 'w' + f6; p.wdir = tr.dir || 1; p.hy = (f6 === 1 || f6 === 4) ? 1 : 0; p.armL = [-14, -36]; p.armR = [14, -36]; p.eyes.look = [1, 0]; return; }
      if (tr.ph === 'open') { back(); p.armR = [18, -56]; p.armL = [-14, -22]; return; }
      if (tr.ph === 'load') { back(); if (tr.t < 0.45) { p.armL = [4, -46]; p.armR = [20, -46]; } else if (tr.t < 0.80) { p.armR = [18, -50]; p.armL = [-12, -24]; } else { p.armR = [20, -68]; p.armL = [-14, -20]; } return; }
    }
    if (tr.kind === 'heistAid' && (ph === 'do' || ph === 'wait')) {
      p.back = 0; p.legs = 'stand'; p.eyes = { mode: tr.aidPh === 'catch' ? 'happy' : 'open', look: [-1, -1] }; p.ear = 1;
      p.mouth = tr.aidPh === 'catch' ? 'laugh' : 'o'; p.open = tr.aidPh === 'catch' ? 0.67 : 0.25;
      if (tr.aidPh === 'aim') { p.armL = [-20, -48]; p.armR = [-4, -44, 1]; p.hx = -1; }
      else if (tr.aidPh === 'cast') { p.armL = [-22, -64]; p.armR = [-6, -54, 1]; p.hx = -2; }
      else if (tr.aidPh === 'reel') { const phR = tr.t * 15, cR = Math.cos(phR), sR = Math.sin(phR); p.armL = [Math.round(-18 + cR * 2), Math.round(-54 + sR * 2)]; p.armR = [Math.round(-4 + sR * 3), Math.round(-46 - cR * 2), 1]; p.hx = -1; }
      else { p.armL = [-14, -46]; p.armR = [14, -56]; p.hx = 0; }
      return;
    }
    if (tr.kind === 'heistBurrow' && (ph === 'do' || ph === 'wait')) { p.legs = 'tuck'; p.back = 0; p.eyes.look = [-1, 1]; const phB = tr.t * 14, sB = Math.sin(phB); p.armL = [-16, Math.round(-26 + sB * 4)]; p.armR = [-6, Math.round(-26 - sB * 4)]; return; }
    if (walking) {
      const f6 = ((Math.floor((tr.stepPh || 0) * 1.5) % 6) + 6) % 6;
      p.legs = dashing ? 'rn' + f6 : sneaking ? 'sn' + f6 : 'w' + f6;
      p.wdir = tr.dir;
      p.bob = 0;
      p.hy = (f6 === 1 || f6 === 4) ? 1 : (f6 === 2 || f6 === 5) ? -1 : 0;
      p.hx = dashing ? tr.dir * 2 : (f6 === 0 || f6 === 3) ? tr.dir : 0;
      p.eyes.look = [tr.dir, 0];
      if (dashing) p.sweat = 1;
      if (p.pose === 'idle') {
        const sw = Math.sin((tr.stepPh || 0) * Math.PI * 0.5) * (dashing ? 1.35 : 1);
        p.armL = [Math.round(-19 - sw * 6), Math.round(-20 - sw * 13)];
        p.armR = [Math.round(19 + sw * 6), Math.round(-20 + sw * 13)];
      }
      if (sneaking) {
        p.armL = (f6 === 0 || f6 === 1) ? [-15, -50] : (f6 === 3 || f6 === 4) ? [-12, -44] : [-13, -46];
        p.armR = (f6 === 0 || f6 === 1) ? [12, -44] : (f6 === 3 || f6 === 4) ? [15, -50] : [13, -46];
        const scan = Math.sin(t * 1.4);
        p.eyes.look = [scan > 0.35 ? tr.dir : scan < -0.35 ? -tr.dir : 0, 0];
        p.mouth = 'flat';
      }
      if (((tr.stool && stool === 'held') || (tr.bStool && bathStool === 'held'))) {
        const sk = ease(tr.sk || 0), ay = Math.round(-24 - 16 * sk);
        p.armL = [-15, ay];
        p.armR = [15, ay];
        if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; p.hx = 0; p.wdir = 0; p.eyes.look = [tr.dir, 1]; }
      }
      return;
    }
    if (tr.kind === 'wash') {
      p.legs = 'stand'; p.back = 0; p.eyes.look = [1, 0];
      const dtW = (GAGS.t || 0) - (GAGS.view().washThrow || -9);
      if (dtW < 0.10) { p.armR = [14, -30]; p.armL = [-16, -24]; p.mouth = 'o'; }
      else if (dtW < 0.24) { p.armR = [28, -58]; p.armL = [-14, -34]; p.mouth = 'laugh'; p.bob = 1; }
      else if (dtW < 0.38) { p.armR = [24, -48]; p.armL = [-8, -38]; p.mouth = 'smile'; }
      else { p.armR = [18, -44]; p.armL = [10, -42]; p.mouth = 'smile'; }
      return;
    }
    if (tr.kind === 'sink') {
      if (bathStool === 'held') { p.armL = [-15, -36]; p.armR = [15, -36]; p.eyes.look = [tr.dir || 0, 1]; if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; } return; }
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; }
      if (ph === 'back' && tr.t < tr.D.lead) {
        back(); p.legs = tr.t >= tr.D.lead * 0.4 ? 'tuck' : 'stand';
        if (tr.t < 0.25 && tr.mode === 'paws') { const sh = Math.round(Math.sin(tr.t * 42) * 8); p.armL = [-16 + sh, -42]; p.armR = [16 - sh, -42]; }
        return;
      }
      back(); p.legs = 'stand'; if (ph === 'back') return;
      const sc = p.s || 1;
      if (!tr.tapOn) {
        p.bob = 0;
        p.armL = [Math.round((143 - mk.x) / sc), Math.round(Math.max(-68, (170 - mk.y) / sc))];
        p.armR = [Math.round((161 - mk.x) / sc), Math.round(Math.max(-72, (164 - mk.y) / sc))];
        return;
      }
      const fast = tr.mode === 'wash' ? 9.5 : 6.8, sph = tr.t * fast;
      p.bob = Math.round(Math.sin(sph) * 0.6);
      p.armL = [Math.round((144 + Math.cos(sph) * 3.2 - mk.x) / sc), Math.round(Math.max(-68, (167 + Math.sin(sph * 2) * 2.2 - mk.y) / sc))];
      p.armR = [Math.round((159 - Math.cos(sph) * 3.2 - mk.x) / sc), Math.round(Math.max(-68, (167 - Math.sin(sph * 2) * 2.2 - mk.y) / sc))];
      return;
    }
    if (tr.kind === 'waterPalm') {
      if (ph === 'do') {
        p.back = 0; p.legs = 'stand'; p.eyes = { mode: 'happy', look: [-1, 0] }; p.mouth = 'smile';
        const k = tr.t, lift = k < 0.32 ? ease(k / 0.32) : k > 1.9 ? 1 - ease((k - 1.9) / 0.4) : 1;
        p.armL = [Math.round(-20 - 8 * lift), Math.round(-44 - 18 * lift)];
        p.armR = [14, -22];
        return;
      }
      if (ph === 'go') {
        p.eyes = { mode: 'happy', look: [-1, 0] };
        p.armL = [-18, -32];
      }
    }
    if (tr.kind === 'washCollect' || tr.kind === 'sinkCollect' || tr.kind === 'rackUnfold' || tr.kind === 'rackFold' || tr.kind === 'rackHang' || tr.kind === 'rackCollect') {
      const k = Math.min(1, tr.t / (tr.D.dur || 0.6));
      p.back = 0; p.legs = 'stand'; p.mouth = tr.done ? 'smile' : 'o'; p.open = tr.done ? 0 : 0.2;
      if (tr.kind === 'washCollect') {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [1, 0] };
        const reach = Math.sin(k * Math.PI);
        p.armR = [Math.round(14 + 14 * reach), Math.round(-36 - 8 * reach)];
        p.armL = tr.done ? [-6, -34, 1] : [-14, -22];
      } else if (tr.kind === 'sinkCollect') {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [1, -1] };
        const reach = Math.sin(k * Math.PI);
        p.armR = [Math.round(14 + 10 * reach), Math.round(-44 - 18 * reach)];
        p.armL = tr.done ? [-6, -34, 1] : [-14, -24];
      } else {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [-1, -1] };
        const reach = Math.sin(k * Math.PI);
        p.armL = [Math.round(-16 - 10 * reach), Math.round(-40 - 22 * reach)];
        p.armR = [Math.round(-6 - 6 * reach), Math.round(-34 - 18 * reach), 1];
      }
      return;
    }
    if (tr.kind === 'parcel') {
      p.back = 0; p.legs = 'stand';
      if (ph === 'do') {
        if (tr.pPh === 'antic') { p.armL = [-24, -52]; p.armR = [24, -52]; p.eyes = { mode: 'happy', look: [-1, 1] }; p.mouth = 'smile'; p.bob = 1; }
        else if (tr.pPh === 'rip') { const w = Math.round(Math.sin(tr.t * 28) * 4); p.armL = [-18 + w, -38]; p.armR = [10 - w, -40]; p.eyes = { mode: 'open', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.35; }
        else if (tr.pPh === 'peek') { p.armL = [-18, -32]; p.armR = [14, -32]; p.eyes = { mode: 'wide', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.4; }
        else if (tr.pPh === 'reveal') { p.armL = [-20, -90]; p.armR = [20, -90]; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.open = 0.55; }
      }
      return;
    }
    if (tr.kind === 'toilet') {
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; return; }
      p.legs = 'tuck';
      const kt = tr.t;
      if (kt < 0.9) { // whistling settle
        const sw = Math.sin(kt * 4.5);
        p.hx = Math.round(sw * 1.5); p.bob = Math.round(Math.abs(sw) * 0.6);
        p.armL = [-12, -32]; p.armR = [12, -32];
        p.eyes = { mode: 'happy', look: [1, 0] }; p.mouth = 'o'; p.open = 0.2;
      } else if (kt < 2.2) { // blush/sweat effort beat
        const vib = Math.round(Math.sin(kt * 32));
        p.hx = vib; p.ear = -1; p.blush = 1; p.sweat = 1;
        p.armL = [-15, -36]; p.armR = [15, -36];
        p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat';
      } else { // relieved sigh
        p.hx = 0; p.ear = 1; p.blush = 0; p.sweat = 0;
        p.armL = [-16, -24]; p.armR = [16, -24];
        p.eyes = { mode: 'happy' }; p.mouth = 'smile';
      }
      return;
    }
    if (tr.kind === 'winClose') {
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; p.pose = 'catch'; p.eyes = { mode: 'open', look: [1, -1] }; p.mouth = 'o'; return; }
      const sc = GAME.ageDef().s, r = tr.winRoom || 'zal';
      const wOpen = (GAGS.view().win && GAGS.view().win[r]) || 0;
      const baseX = r === 'balcony' ? 92 : 80, baseY = r === 'balcony' ? 108 : 142;
      const pullX = baseX + (r === 'balcony' ? -14 * wOpen : 12 * wOpen);
      p.legs = 'stand'; p.armL = [-16, -30];
      if (tr.t < 0.30) {
        const u = tr.t / 0.30;
        p.armR = [Math.round((pullX - tr.mx) / sc * u + 14 * (1 - u)), Math.round((baseY - tr.my) / sc * u - 30 * (1 - u))];
        p.eyes = { mode: 'open', look: [r === 'balcony' ? -1 : 1, -1] }; p.mouth = 'o';
      } else if (tr.t < 0.82) {
        p.armR = [Math.round((pullX - tr.mx) / sc), Math.round((baseY - tr.my) / sc)];
        p.hx = r === 'balcony' ? -1 : 1; p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat';
      } else if (tr.t < 1.10) {
        const lk = Math.sin(((tr.t - 0.82) / 0.28) * Math.PI);
        p.armR = [Math.round((baseX - tr.mx) / sc), Math.round((baseY - tr.my) / sc + lk * 3)];
        p.eyes = { mode: 'open', look: [0, -1] }; p.mouth = 'flat';
      } else {
        p.armR = [16, -24]; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.bob = 1;
      }
      return;
    }
    if (tr.kind === 'knob') {
      if (ph === 'pick') {
        const u = Math.min(1, tr.t / 0.42), reach = Math.sin(u * Math.PI);
        p.legs = 'tuck'; p.pose = 'idle'; p.back = 0; p.hx = 1; p.hy = Math.round(reach * 2);
        p.armL = [-14, -26]; p.armR = [Math.round(12 + reach * 8), Math.round(-22 + reach * 12)];
        p.eyes = { mode: 'open', look: [1, 1] }; p.mouth = tr.picked ? 'smile' : 'o';
        return;
      }
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; p.pose = 'catch'; p.eyes = { mode: 'open', look: [1, -1] }; p.mouth = 'o'; return; }
      const sc = GAME.ageDef().s, rx0 = Math.round((KNOB_BED.knob[0] - tr.mx) / sc), ry0 = Math.round((KNOB_BED.knob[1] - tr.my) / sc);
      p.legs = 'stand'; p.armL = [-19, -33];
      if (tr.t < 0.45) {
        const u = tr.t / 0.45;
        p.armR = [Math.round(rx0 * u + 14 * (1 - u)), Math.round(ry0 * u - 30 * (1 - u))];
        p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'o';
      } else if (tr.t < 1.55) {
        const tw = tr.t * 14;
        p.armR = [rx0 + Math.round(Math.cos(tw) * 2), ry0 + Math.round(Math.sin(tw) * 2)];
        p.hx = Math.round(Math.sin(tw * 0.5)); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
      } else {
        p.armR = [rx0, ry0]; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.bob = 1;
      }
      return;
    }
    if (tr.kind === 'stove') { // back to us at the stove; the arm with the spatula goes up to the pan; a pancake on the head: he turns round, eyes wide
      const cp = GAGS.cookPose();
      if (tr.stool && stool === 'held') { p.armL = [-15, -40]; p.armR = [15, -40]; p.eyes.look = [tr.dir || 0, 1]; if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; } return; } // carrying the stool / bending to it
      if (tr.stool && ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; } // scrambling up onto the stool
      if (tr.stool && ph === 'back' && tr.t < tr.D.lead) { back(); p.legs = tr.t >= tr.D.lead * 0.4 ? 'tuck' : 'stand'; return; } // hopping down
      if (cp === 'head') { p.legs = 'stand'; p.pose = 'idle'; p.eyes = { mode: 'wide', look: [0, -1] }; p.mouth = 'o'; p.open = 0.67; p.armL = [-23, -86]; p.armR = [23, -86]; return; }
      back(); p.legs = 'stand'; if (ph === 'back') return;
      const phS = tr.t * 10, ck = (GAGS.view().cook && GAGS.view().cook.k) || 0, u = GAME.little() ? 1.18 : 1; // Round 14b #8: the little one stretches higher (on the stool his paw just reaches into the pan)
      if (cp === 'flip' || cp === 'toss') { const fy = Math.round(Math.sin(Math.min(1, ck) * Math.PI) * 7); p.armL = [-12, -92 * u - fy]; p.armR = [24, -98 * u - fy]; p.bob = fy > 3 ? -1 : 0; }
      else if (cp === 'pour') { p.armL = [-17, -15]; p.armR = [27, Math.round(-94 * u - Math.sin(ck * Math.PI) * 4)]; }
      else if (cp === 'fry' || cp === 'fry2') { p.armL = [-17, -15]; p.armR = [Math.round(25.5 + Math.cos(phS) * 2), Math.round(-88 * u + Math.sin(phS) * 2)]; }
      else { p.armL = [-17, -15]; p.armR = [22, -82 * u]; }
      return;
    }
    if (tr.kind === 'vac') { // on the vacuum: facing us, arms out, laughing; on the hop: arms up
      const sv = Math.sin(tr.t * 10); p.legs = 'stand'; p.back = 0; p.pose = 'idle'; p.eyes = { mode: 'happy', look: [tr.dir || 0, 0] }; p.blush = 1;
      if (!mk.talk) { p.mouth = 'laugh'; p.open = 0.5; }
      if (ph === 'do') { p.armL = [-29, Math.round(-63 - sv * 3)]; p.armR = [29, Math.round(-63 + sv * 3)]; p.bob = Math.round(Math.abs(sv) * 0.8); } else { p.armL = [-24, -74]; p.armR = [24, -74]; }
      return;
    }
    if (tr.kind === 'mirror') { // continuous multi-phase poses for all 5 mirror animations
      p.legs = 'stand'; p.back = 0; p.eyes.look = [-1, 0]; p.blush = 1; if (!mk.talk && p.mouth !== 'laugh') p.mouth = 'smile';
      if (ph !== 'do') return; const pt = tr.pt || 0, q = tr.pose, sw = Math.sin(pt * 5.2), cw = Math.cos(pt * 5.2);
      if (q === 'flex') {
        const pump = Math.sin(pt * 6.5);
        p.pose = 'idle'; p.armL = [Math.round(-27 - pump * 2), Math.round(-71 - pump * 4)]; p.armR = [Math.round(27 + pump * 2), Math.round(-71 - pump * 4)];
        p.hy = pump > 0.3 ? -1 : 0; p.ear = 1; if (!mk.talk) p.mouth = 'laugh';
      } else if (q === 'hips') {
        p.pose = 'hips'; p.armL = null; p.armR = null; p.hx = Math.round(sw * 2); p.hy = Math.round(Math.abs(sw) * 0.8);
      } else if (q === 'comb') {
        p.pose = 'idle'; p.armL = [-17, -15];
        p.armR = [Math.round(10 + cw * 4.5), Math.round(-89 + sw * 3.5), 1];
        p.eyes.look = [-1, -1]; p.hx = Math.round(sw * 0.8);
      } else if (q === 'kiss') {
        const k = pt % 1.4, send = k >= 0.55;
        p.pose = 'idle'; p.armR = [17, -15];
        if (!send) { const u = k / 0.55; p.armL = [Math.round(-14 + 8 * u), Math.round(-36 - 26 * u), 1]; if (!mk.talk) { p.mouth = 'o'; p.open = 0.34; } p.eyes.mode = 'happy'; }
        else { const u = ease(Math.min(1, (k - 0.55) / 0.45)); p.armL = [Math.round(-6 - 20 * u), Math.round(-62 - 14 * u), 1]; if (!mk.talk) p.mouth = 'smile'; p.eyes.mode = 'open'; }
      } else {
        p.pose = 'idle'; p.armL = [-17, -15];
        p.armR = [Math.round(23 + Math.sin(pt * 8.5) * 4.5), Math.round(-82 + Math.cos(pt * 8.5) * 4)];
        p.ear = Math.sin(pt * 8.5) > 0 ? 1 : 0;
      }
      return;
    }
    if (tr.kind === 'guitar') { guitarPose(p, tr); return; }
    if (tr.kind === 'console') { // sitting on the floor with his back to us, the controller in both paws, thumbs going
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) { back(); p.legs = 'hidden'; } return; }
      if (ph === 'back') { p.legs = 'tuck'; return; } // getting up
      back(); p.legs = 'hidden'; p.bob = 0; const phc = tr.t * (ph === 'do' ? 9 : 3), dy = Math.round(Math.sin(phc) * 2.5); p.hx = Math.round(Math.sin(tr.t * 2.3) * 1.5); p.armL = [-16, -40 + dy]; p.armR = [16, -40 - dy]; return;
    }
    if (tr.kind === 'pc') {
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; }
      if (ph === 'back') { p.legs = 'tuck'; return; } // hopping off the chair
      back(); p.legs = 'hidden'; p.bob = 0; const phP = tr.t * (ph === 'do' ? 16 : 6), spP = Math.sin(phP); p.armL = [-19, Math.round(-41 - spP * 2)]; p.armR = [19, Math.round(-41 + spP * 2)]; return;
    }
    if (tr.climb && ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; } // scrambling up onto the chair, turning to the fridge
    if (tr.climb && ph === 'back' && tr.t >= tr.D.lead * 0.4) { p.legs = 'tuck'; return; } // hopping down
    back(); p.legs = 'stand';
    if (ph === 'back') { p.armL = [-22, -62]; p.armR = [17, -15]; return; } // pushes the fridge door shut
    const phR = tr.t * (ph === 'wait' ? 2.8 : tr.kind === 'wardrobe' ? 7.5 : 6.2), swR = Math.sin(phR), cwR = Math.cos(phR);
    p.bob = Math.round(Math.abs(swR) * 0.8);
    if (tr.kind === 'fridge') {
      p.armL = [Math.round(-18 - swR * 4), Math.round(-66 + cwR * 12)];
      p.armR = [Math.round(18 - swR * 4), Math.round(-66 - cwR * 12)];
    } else {
      p.armL = [Math.round(-25 + cwR * 3), Math.round(-55 + swR * 8)];
      p.armR = [Math.round(14 + swR * 6), Math.round(-54 + cwR * 7)];
    }
  }
  // ---------- room hotspots ----------
  function inR(x, y, rx, ry, w, h) { return x >= rx && y >= ry && x < rx + w && y < ry + h; }
  function furR(key, fn, x, y) { const c = ROOMS.fur(key, fn); return [x, y, c.width, c.height]; }
  // every thing in the flat: GAGS first takes a few taps before the old handlers (pigeon, bed, parcel, doorbell, stove, gnome), then the rest after them
  function hotspot(x, y) {
    const spZ = room === 'zal' ? ROOMS.spots('zal', S().home.items) : null;
    if (spZ && spZ.knobFloor && inR(x, y, ...spZ.knobFloor)) return { fn: () => tripStart('knob') };
    return GAGS.hit(room, x, y, true) || (room === 'zal' && GAME.placed('guitar') && ZAL.guitarHit(x, y) ? { fn: () => tripStart('guitar') } : null) || hotspot0(x, y) || GAGS.hit(room, x, y, false);
  } // the guitar bag stands in front of the drape / radiator; fallen radiator knob has top priority
  function soapTap() {
    if (room !== 'bath' || S().sleeping || trip) return;
    AUDIO.play('pop');
    if (!mk.scrubSnd || t - mk.scrubSnd > 0.13) { mk.scrubSnd = t; AUDIO.play('scrub'); }
    for (let i = 0; i < 6; i++) {
      addFoam(mk.x + rnd(-14, 14), mk.y - rnd(25, 75));
    }
    if (showerSt) showerSt.soaped = true;
    GAME.stat('clean', 5);
    say(pick(['Мылимшя!', 'Школько пены!', 'Пенная вечеринка!']), 'happy');
  }
  function wreathTap(r) {
    if (typeof ZAL !== 'undefined' && ZAL.wreathTap) ZAL.wreathTap();
    AUDIO.play('wreath_chime');
    const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    for (let i = 0; i < 7; i++) {
      fx.spawn(i % 2 ? 'spark' : 'crumb', cx + rnd(-12, 12), cy + rnd(-8, 6), {
        c: i % 3 === 0 ? '#ffd86b' : '#eef8ff',
        sz: i % 2 ? 1 : 2,
        vx: rnd(-14, 14), vy: rnd(-20, 8), g: 45, life: rnd(0.65, 1.1),
      });
    }
    if (!S().sleeping && typeof CHEEPS_LINES !== 'undefined') {
      const ln = CHEEPS_LINES.pickBag('wr', CHEEPS_LINES.wreath);
      if (ln) say(ln.text, 'happy', { dur: 2400, face: true });
    }
  }
  function hotspot0(x, y) {
    const it = S().home.items, F = ROOMS.FUR, FL = ROOMS.FLOOR;
    const H = (r, fn) => (r && inR(x, y, ...r) ? { fn } : null);
    const sp = ROOMS.spots(room, it) || {}, flip = () => { AUDIO.play('click'); }, tvTap = () => { tvOn = !tvOn; AUDIO.play('click'); if (S().sleeping) return; if (tvOn) act('tv'); else face('open', 'o', 0.6); };
    if (room === 'zal') {
      return H(sp.zalSpots, () => toggleZalSpots())
        || H(sp.light, () => toggleLight())
        || H(sp.tv, tvTap)
        || H(sp.soundbar, () => sbTap(sp.soundbar))
        || H(sp.switch2, () => tripStart('console', 'switch2'))
        || H(sp.ps5, () => tripStart('console', 'ps5'))
        || H(sp.commode_wreath, () => wreathTap(sp.commode_wreath))
        || H(sp.fire, () => fireTap(sp.fire));
    }
    if (room === 'hall') {
      const sc = (sp.sconces || []).find((r) => inR(x, y, r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4));
      if (sc) return { fn: () => { AUDIO.play('switch'); th.sconces = !th.sconces; fx.spawn('spark', sc[0] + sc[2] / 2, sc[1] + 4, { life: 0.45, vy: -8 }); updateCeilColor(room); } };
      return H(sp.plafond, () => { AUDIO.play('switch'); th.plafond = !th.plafond; fx.spawn('spark', sp.plafond[0] + sp.plafond[2] / 2, sp.plafond[1] + 4, { life: 0.45, vy: -8 }); updateCeilColor(room); if (th.plafond && GAGS.mothTap) GAGS.mothTap(); })
        || H(sp.wardrobe, () => { if (trip && trip.kind === 'wardrobe') tripOpen(); else tripStart('wardrobe'); })
        || H(sp.mirror, () => tripStart('mirror'))
        || H(sp.doormat, () => wipePawsOn(90, 240, { wet: false, say: pick(DATA.LINES.g_feet) }));
    }
    if (room === 'kitchen') {
      return H(sp.kettle, () => kettleTap(sp.kettle))
        || H(sp.micro, () => microTap(sp.micro))
        || H(sp.friendMenu, () => { AUDIO.play('click'); fx.spawn('spark', sp.friendMenu[0] + sp.friendMenu[2] / 2, sp.friendMenu[1] + 4, { life: 0.4, vy: -6 }); FRIENDS.openMenuBook(); })
        || H(sp.fridge, () => { if (trip && trip.kind === 'fridge') tripOpen(); else tripStart('fridge'); })
        || (it.disco ? H(sp.disco, () => { AUDIO.play('star'); fx.spawn('spark', sp.disco[0] + sp.disco[2] / 2, sp.disco[1] + 4, { life: 0.5, vy: -8 }); act('dance'); }) : null)
        || (it.lamp ? H(sp.lamp, () => { AUDIO.play('switch'); th.kitchenFloorLamp = !th.kitchenFloorLamp; fx.spawn('spark', 62, 160, { life: 0.45, vy: -8 }); if (!S().sleeping) react(62, 160, 'switch'); updateCeilColor(room); }) : null)
        || H(sp.ceilingLight, () => { AUDIO.play('switch'); kitchenLamp = !kitchenLamp; fx.spawn('spark', 90, 14, { life: 0.45, vy: -8 }); if (!S().sleeping) react(90, 12, 'switch'); updateCeilColor(room); })
        || H(sp.light, () => { AUDIO.play('switch'); kitchenLamp = !kitchenLamp; fx.spawn('spark', 90, 14, { life: 0.45, vy: -8 }); if (!S().sleeping) react(90, 12, 'switch'); updateCeilColor(room); });
    }
    if (room === 'bath') {
      const ts = (sp.topSconces || []).find((r) => inR(x, y, ...r));
      if (ts) return { fn: () => { AUDIO.play('switch'); bathLight = !bathLight; fx.spawn('spark', ts[0] + ts[2] / 2, ts[1] + 4, { life: 0.45, vy: -8 }); updateCeilColor(room); } };
      return H(sp.light, () => { AUDIO.play('switch'); bathLight = !bathLight; fx.spawn('spark', 90, 14, { life: 0.45, vy: -8 }); updateCeilColor(room); })
        || H(sp.mirror, () => {
          if (th.bathSteam > 0.15) {
            th.bathSteam = 0; AUDIO.play('scrub');
            const mr = sp.mirror || [138, 78, 36, 48];
            for (let i = 0; i < 6; i++) fx.spawn('spark', mr[0] + rnd(4, mr[2] - 4), mr[1] + rnd(4, mr[3] - 4), { life: 0.65, vy: -8 });
            if (!trip && !S().sleeping) { act('mirror'); say('Блештю!'); }
            return;
          }
          const mr = sp.mirror || [138, 78, 36, 48];
          fx.spawn('spark', mr[0] + mr[2] / 2, mr[1] + 8, { life: 0.5, vy: -8 });
          if (!trip) { act('mirror'); say(pick(['Крашавчик!', 'Ну я и пушиштик!', GAME.isSkuf() ? 'Шолидный мужчина.' : GAME.ageDef().age < 0.4 ? 'Какой я милашка!' : 'Какой штройный!'])); }
        })
        || H(sp.shower, () => shower())
        || H(sp.toilet, () => { if (trip && trip.kind === 'toilet') { if (trip.ph === 'do') { trip.ph = 'back'; trip.t = 0; tripLeave(trip); } } else tripStart('toilet'); })
        || (bathStool === 'home' ? H(sp.bathStool, () => GAGS.sinkTap(sp, it)) : null);
    }
    if (room === 'balcony') {
      const bi = treeAt(x, y); if (bi >= 0) return { fn: () => harvestAt(bi) };
      return H(sp.lantern, () => toggleBalLight('top')) || H(sp.lanternBot, () => toggleBalLight('bot'))
      || H(sp.palm, () => {
        if (S().inv.fertilizer > 0 && S().tree.n < GAME.treeMax()) fertilize();
        else waterTree();
      })
      || H(sp.lava, () => { AUDIO.play('switch'); th.balLamp = !balLampOn(); if (th.balLamp) { for (let i = 0; i < 3; i++) fx.spawn('spark', sp.lava[0] + 7 + rnd(-4, 4), sp.lava[1] + 12, { life: 0.6, vy: -10 }); if (L.g_lava && !S().sleeping) say(pick(L.g_lava), 'happy'); } }) || H(sp.radio, () => radioTap())
      || H(sp.pc, () => tripStart('pc')) || H(sp.chair, () => tripStart('pc')) || (!sp.pc ? H(sp.desk, () => noPc()) : null)
      || (it.telescope ? H(sp.telescope, () => { th.telPeek = 2.2; AUDIO.play('star'); act('wow'); fx.spawn('spark', sp.telescope[0] + 6, sp.telescope[1] + 4, { vy: -12, life: 0.65 }); say(pick(ROOMS.phase() === 'night' ? ['Звёзды!', 'Вижу Луну!'] : ['Вижу голубей!', 'Вон наш двор!'])); }) : null);
    }
    return null;
  }

  // ---------- yard: banana tree ----------
  function bananaRect(k) {
    const sp = ROOMS.spots('balcony', S().home.items);
    const slots = (sp && sp.slots) || [[14, 60], [25, 66], [36, 60], [19, 72], [31, 74]];
    const [x, y] = slots[k] || [25, 66];
    return [x - 11, y + 8, 10, 12];
  }
  function treeAt(x, y) {
    const maxN = typeof GAME !== 'undefined' && GAME.treeMax ? GAME.treeMax() : 5;
    for (let k = maxN - 1; k >= 0; k--) {
      if (!tree[k]) continue;
      const [bx, by, w, h] = bananaRect(k);
      if (inR(x, y, bx - 3, by - 3, w + 6, h + 6)) return k;
    }
    return -1;
  }
  function syncTree(silent) {
    const maxN = typeof GAME !== 'undefined' && GAME.treeMax ? GAME.treeMax() : 5;
    const n = Math.max(0, Math.min(maxN, S().tree.n));
    let have = tree.filter(Boolean).length;
    while (have < n) {
      const k = tree.indexOf(false);
      if (k < 0 || k >= maxN) break;
      tree[k] = true;
      have++;
      if (!silent) {
        const [bx, by] = bananaRect(k);
        for (let i = 0; i < 4; i++) fx.spawn('spark', bx + 5 + rnd(-6, 6), by + 6 + rnd(-6, 6), { life: 0.7 });
      }
    }
    while (have > n) { const k = tree.lastIndexOf(true); tree[k] = false; have--; }
  }
  function harvestAt(k) {
    if (!tree[k]) return; tree[k] = false; if (!GAME.harvest()) { tree[k] = true; return; }
    const [bx, by] = bananaRect(k); falling.push({ x: bx + 5, y: by + 6, vx: rnd(-8, 14), vy: -30, rot: 0, vr: rnd(-6, 6), st: 'fall', t: 0, bounced: 0 });
    AUDIO.play('pop'); for (let i = 0; i < 3; i++) fx.spawn('leaf', bx + 5, by, { vx: rnd(-20, 20), vy: rnd(0, 30), g: 40, life: 1.2, wob: 6 });
    lookAt(bx, by, 1.2); face('wide', 'o', 0.6);
  }
  function fallTick(dt) {
    for (let i = falling.length - 1; i >= 0; i--) {
      const b = falling[i]; b.t += dt;
      if (b.st === 'fall') { b.vy += 520 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.rot += b.vr * dt; const gy = 258; if (b.y >= gy) { b.y = gy; if (!b.bounced && b.vy > 80) { b.vy = -b.vy * 0.35; b.bounced = 1; AUDIO.play('hit'); } else { b.st = 'ground'; b.t = 0; b.rot = 0; } } }
      else if (b.t > 0.25 && !b.got) { b.got = 1; AUDIO.play('harvest'); const ty = topY(); UI.float(b.x, b.y + ty - 14 - camY, '+1', UI.F('banana')); fx.spawn('spark', b.x, b.y - 4, { life: 0.5 }); face('happy', 'laugh', 0.9); if (Math.random() < 0.4) say(pick(['Швежий банан!', 'Прямо ш ветки!', 'Урожай!'])); }
      if (b.st === 'ground' && b.t > 0.6) falling.splice(i, 1);
    }
  }
  function waterTree() {
    if (room !== 'balcony') return; const s = S();
    const res = GAME.water();
    const nextM = GAME.treeNextMin ? GAME.treeNextMin() : 0;
    if (!res) {
      const m = Math.max(1, Math.ceil((s.tree.water - Date.now()) / 60e3));
      UI.toast(nextM > 0 ? `Уже полито (${m} мин). Следующий банан через ~${nextM} мин` : `Уже полито (${m} мин). На пальме максимум бананов!`, UI.I('can'));
      AUDIO.play('nope');
      return;
    }
    const stg = GAME.treeStage();
    watering = { t: 0, stg, hold: false, acc: 0 }; th.palmWet = 1; th.palmBounce = 0;
    if (!s.sleeping && !showerSt && !tool && (!trip || trip.kind === 'walk') && tripStart('waterPalm', null, true)) watering.hold = true;
    if (!watering.hold) {
      AUDIO.play('water'); later(0.5, () => AUDIO.play('water')); later(1.1, () => AUDIO.play('water'));
    }
    const names = ['Саженец', 'Молодая пальма', 'Подросшая пальма', 'Пышная пальма', 'Взрослая пальма'];
    if (res === 'grew') {
      AUDIO.play('star');
      UI.toast(`Пальма подросла: «${names[stg]}»! (Урожай до ${GAME.treeMax()} бананов) 🌱✨`, UI.I('sprout'), 'gold', 4500);
      celebrate();
    } else {
      UI.toast(`Полито! (${names[stg]}, урожай: до ${GAME.treeMax()} бананов).${nextM > 0 ? ` Следующий банан через ~${nextM} мин` : ' Бананы растут быстрее'} 💧`, UI.I('can'));
      face('happy', 'smile', 1.5);
    }
    syncTree();
  }
  function fertilize() {
    if (room !== 'balcony') return; if (!GAME.fertilize()) { AUDIO.play('nope'); return; }
    AUDIO.play('star'); for (let i = 0; i < 14; i++) fx.spawn('spark', 30 + rnd(-24, 24), 70 + rnd(-16, 16), { life: rnd(0.5, 1.1), vy: -8 });
    UI.toast('Удобрено! На дереве выросли бананы', UI.F('fertilizer')); syncTree(); UI.setBar('balcony');
  }

  // ---------- tools: food & soap ----------
  function startTool(kind, e, id) {
    if (tool || trans || APP.scene !== 'home' || trip || mk.fearT > 0) return; AUDIO.init();
    if (APP.resetRect) APP.resetRect();
    const p = (e && e.clientX !== undefined) ? APP.toLogical(e.clientX, e.clientY) : (id && id.x ? id : { x: 90, y: 160 });
    const from = e && e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : null;
    let home = from ? APP.toLogical(from.left + from.width / 2, from.top + from.height / 2) : { x: p.x, y: p.y };
    if (kind === 'soap') {
      const sp = ROOMS.spots('bath', S().home.items) || {};
      if (sp.sponge) home = { x: sp.sponge[0] + sp.sponge[2] / 2, y: sp.sponge[1] + sp.sponge[3] / 2 };
    }
    if (kind === 'food' && S().sleeping) { sleepyPoke(); return; }
    const ty = topY();
    const homeY = kind === 'soap' ? home.y : home.y - ty + camY;
    tool = { kind, id, x: p.x, y: p.y - ty + camY, dy: (e && e.pointerType === 'touch') ? -16 : -4, pid: e ? e.pointerId : undefined, img: ART.food(kind === 'soap' ? 'soap' : id), home: { x: home.x, y: homeY }, near: 0, back: null, acc: 0, rubbed: false, foamAdded: 0, spoke: false, lx: p.x, ly: p.y };
    AUDIO.play('pop');
    window.addEventListener('pointermove', toolMove, { passive: false }); window.addEventListener('pointerup', toolUp); window.addEventListener('pointercancel', toolUp);
  }
  function unbind() { window.removeEventListener('pointermove', toolMove); window.removeEventListener('pointerup', toolUp); window.removeEventListener('pointercancel', toolUp); }
  function cancelTool() { if (tool) { unbind(); tool = null; } }
  function toolMove(e) {
    if (!tool || tool.back || (tool.pid !== undefined && e.pointerId !== tool.pid)) return;
    if (e && e.cancelable) e.preventDefault();
    const p = e && e._logical ? { x: e.clientX, y: e.clientY } : APP.toLogical(e.clientX, e.clientY); const nx = p.x, ny = p.y - topY() + camY; const d = Math.hypot(nx - tool.x, ny - tool.y); tool.x = nx; tool.y = ny;
    if (tool.kind === 'soap') {
      const px = tool.x, py = tool.y + tool.dy, agS = Math.max(0.85, GAME.ageDef().s);
      const hitAt = (hx, hy) => (mk.sp && SPR.hit(mk.sp, hx - mk.x0, hy - mk.y0))
        || Math.hypot((hx - mk.x) / (24 * agS), (hy - (mk.y + mk.jy - 44 * agS)) / (42 * agS)) < 1;
      const hitSponge = hitAt(px, py), hitFinger = !hitSponge && hitAt(tool.x, tool.y);
      if (hitSponge || hitFinger) {
        const fxX = hitSponge ? px : tool.x, fxY = hitSponge ? py : tool.y;
        mk.scrub = t + 0.4;
        if (showerSt) showerSt.soaped = true;
        if (d > 0.4) { tool.rubbed = true; tool.acc += d; }
        while (tool.acc > 3.5) {
          tool.acc -= 3.5;
          addFoam(fxX, fxY);
          tool.foamAdded = (tool.foamAdded || 0) + 1;
          squish(1.05, 0.96, rnd(-0.04, 0.04));
          if (!mk.eat) face('happy', 'laugh', 0.45);
        }
        if ((tool.foamAdded || 0) >= 6 && !tool.spoke) {
          tool.spoke = true;
          say(pick(['Мылимшя!', 'Школько пены!', 'Пенная вечеринка!']), 'happy');
        }
      }
    }
  }
  function toolUp(e) {
    if (!tool || tool.back || (tool.pid !== undefined && e && e.pointerId !== undefined && e.pointerId !== tool.pid)) return; unbind();
    const cancelled = !!(e && e.type === 'pointercancel');
    if (!cancelled && tool.kind === 'food') { const m = mouthPos(); const d = Math.hypot(tool.x - m.x, tool.y + tool.dy - m.y); if (d < 24 && feed(tool.id)) { tool = null; return; } }
    if (!cancelled && tool.kind === 'soap') {
      if (!tool.rubbed) {
        th.spongeWig = 0.45;
        AUDIO.play('pop');
        if (!th.spongeHintAt || t - th.spongeHintAt > 4) {
          th.spongeHintAt = t;
          UI.toast('Проведи мочалкой по Абибяну, чтобы намылить!', UI.I('clean'));
        }
      }
    }
    tool.back = { t: 0, x0: tool.x, y0: tool.y };
  }
  function toolTick(dt) {
    if (tool.back) { const b = tool.back; b.t += dt * 4; const k = ease(Math.min(1, b.t)); tool.x = b.x0 + (tool.home.x - b.x0) * k; tool.y = b.y0 + (tool.home.y - tool.dy - b.y0) * k; if (b.t >= 1) tool = null; return; }
    if (tool.kind === 'food') { const m = mouthPos(); const d = Math.hypot(tool.x - m.x, tool.y + tool.dy - m.y); tool.near = d < 44 ? Math.min(1, 1 - (d - 12) / 32) : 0; lookAt(tool.x, tool.y + tool.dy, 0.25); }
  }
  function addFoam(x, y) {
    if (foam.length < 90) { foam.push({ x: x - mk.x + rnd(-2.5, 2.5), y: y - (mk.y + mk.jy) + rnd(-2.5, 2.5), r: rnd(2, 4.4), k: 0 }); GAME.stat('clean', 0.8); }
    if (foam.length >= 6 && S().cheeps && S().cheeps.furBooger) { S().cheeps.furBooger = 0; GAME.save(); onBoogerCleaned(); }
    if (!mk.scrubSnd || t - mk.scrubSnd > 0.13) { mk.scrubSnd = t; AUDIO.play('scrub'); }
    if (Math.random() < 0.25) fx.spawn('bubble', x + rnd(-6, 6), y + rnd(-4, 4), { r: Math.floor(rnd(0, 3)), vy: rnd(-26, -12), vx: rnd(-8, 8), life: rnd(0.8, 1.4), wob: 4 });
    if (Math.random() < 0.035) AUDIO.play('giggle');
  }
  function feed(id) {
    const s = S(); if (s.sleeping) { sleepyPoke(); return false; }
    if (mk.fearT > 0) return false;
    if (!GAME.ageOK(DATA.FOODS[id])) { AUDIO.play('nope'); say('Мне такое ещё рано!', 'sad'); UI.toast(`${DATA.FOODS[id].name} — с этапа «${DATA.AGES[DATA.FOODS[id].age].name}»`, UI.I('sprout')); return false; }
    const r = GAME.eat(id); if (!r) { AUDIO.play('nope'); return false; }
    const drink = /^(milk|coffee|kvass|tea|potion|energy)$/.test(id);
    AUDIO.play(drink ? 'gulp' : 'chomp'); UI.carUpdate(); mk.act = null; mk.talk = null; UI.hideBubble(); bubbleOn = false;
    mk.eat = { t: 0, dur: 1.25, id, drink, yuck: id === 'salad', over: r.over, dk: r.dk, cT: 0 };
    const m = mouthPos(), ty = topY(); UI.float(m.x + 16, m.y + ty - 18 - camY, '+' + Math.round(r.F.food || 0), UI.I('food'));
    if (Math.abs(r.dk) >= 0.3) later(0.55, () => UI.float(mk.x - 30, mk.y + ty - 44 - camY, (r.dk > 0 ? '+' : '−') + kgStr(Math.abs(r.dk)) + ' кг', UI.I('scale')));
    return true;
  }
  function eatTick(dt) {
    const e = mk.eat; e.t += dt; e.cT -= dt; const m = mouthPos();
    if (e.cT <= 0 && e.t < e.dur - 0.2) {
      e.cT = e.drink ? 0.16 : 0.11; squish(1.06, 0.95);
      if (e.drink) {
        const dc = e.id === 'milk' ? '#f8f6ee' : e.id === 'coffee' ? '#6a4028' : e.id === 'kvass' ? '#9e5420' : e.id === 'potion' ? '#d470ff' : '#bfe6ff';
        fx.spawn('drop', m.x + rnd(-3, 3), m.y + 1, { c: dc, vx: rnd(-12, 12), vy: rnd(8, 22), g: 240, life: 0.45, floor: GY + rnd(-2, 2) });
        if (e.id === 'coffee' || e.id === 'tea') fx.spawn('puff', m.x + rnd(-3, 3), m.y - 4, { c: '#fff8ee', r0: 0.8, r1: 2.2, vx: rnd(-4, 4), vy: -12, life: 0.55, alpha: 0.45 });
        if (Math.random() < 0.45) AUDIO.play('gulp');
      } else {
        const c = FOODC[e.id] || '#e8c070'; fx.spawn('crumb', m.x + rnd(-5, 5), m.y + 2, { c, sz: Math.random() < 0.4 ? 2 : 1, vx: rnd(-30, 30), vy: rnd(-40, -10), g: 320, life: 1, floor: GY + rnd(-3, 3) });
        if (Math.random() < 0.4) AUDIO.play('chomp');
      }
    }
    if (e.t >= e.dur) {
      mk.eat = null; AUDIO.play('gulp'); squish(e.yuck ? 1.07 : 0.94, e.yuck ? 0.94 : 1.08, e.yuck ? -0.06 : 0); const id = e.id;
      if (e.over) { later(0.3, () => { AUDIO.play('burp'); const mm = mouthPos(); for (let i = 0; i < 4; i++) fx.spawn('puff', mm.x + rnd(-4, 4), mm.y + rnd(-2, 2), { c: '#cfe8a0', r0: 1, r1: rnd(4, 7), vx: rnd(-20, 20), vy: rnd(-25, -8), life: 0.7, alpha: 0.7 }); face('closed', 'o', 0.6); later(0.6, () => say(pick(L.full))); }); return; }
      if (e.yuck) { face('closed', 'wavy', 1); later(0.14, () => squish(1.05, 0.95, 0.06)); later(0.3, () => say(pick(L.yuck), 'sad')); return; }
      if (id === 'coffee' || id === 'energy') { act('wow'); for (let i = 0; i < 6; i++) fx.spawn('spark', mk.x + rnd(-24, 24), mk.y - rnd(40, 100), { life: 0.6 }); if (Math.random() < 0.6) later(0.2, () => say(id === 'coffee' ? 'Бодрячком!' : 'Вжух! Я заряжен!', 'happy')); return; }
      if (id === 'potion') { for (let i = 0; i < 8; i++) fx.spawn('heart', mk.x + rnd(-26, 26), mk.y - rnd(40, 100), { vy: -20, life: 1.2, wob: 5 }); act('dance'); return; }
      if (id === 'cake') { confetti(24); }
      if (id === 'roast') { for (let i = 0; i < 5; i++) fx.spawn('heart', mk.x + rnd(-20, 20), mk.y - rnd(30, 80), { vy: -20, life: 1.1, wob: 4 }); for (let i = 0; i < 6; i++) fx.spawn('spark', mk.x + rnd(-22, 22), mk.y - rnd(20, 70), { life: 0.7 }); face('happy', 'laugh', 1.4); later(0.25, () => say(pick(L.g_roastYum || L.yum), 'happy')); return; }
      if (id === 'tea') { for (let i = 0; i < 6; i++) fx.spawn('spark', mk.x + rnd(-20, 20), mk.y - rnd(20, 60), { life: 0.8 }); later(0.2, () => say('Чувштвую лёгкошть!', 'happy')); return; }
      if (GAME.fat() > 0.45 && Math.random() < 0.6) act('belly'); else face('happy', 'smile', 1);
      if (Math.random() < 0.45) later(0.25, () => say(pick(L.yum), 'happy'));
    }
  }
  function confetti(n) { const cs = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff', '#ffffff']; for (let i = 0; i < n; i++) fx.spawn('confetti', rnd(10, 170), rnd(30, 90), { c: pick(cs), vx: rnd(-30, 30), vy: rnd(-20, 30), g: 90, drag: 0.8, life: rnd(1.4, 2.4), wob: 5 }); }

  // ---------- bath: shower (strict 5-layer interior cabin compositing + smooth anticipation/arc hops + bathmat paw wipe) ----------
  const easeIO = (u) => { const c = Math.max(0, Math.min(1, u)); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
  const easeSine = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));
  const SH_IN_X = 90, SH_IN_Y = 212;
  function hasBathMat() {
    const s = S();
    return !!(s.owned && s.owned.bathmat && (!s.hidden || !s.hidden.bathmat) && s.home && s.home.items && s.home.items.bathmat);
  }
  function startShower() {
    if (room !== 'bath' || showerSt || S().sleeping || mk.fearT > 0 || (trip && trip.kind !== 'walk')) return false;
    if (trip && trip.kind === 'walk') { rest.x = trip.mx; rest.y = trip.my; trip = null; }
    mk.act = null; mk.vy = 0; mk.jy = 0;
    shDrops = []; shSplashes = []; shSteam = []; shBubbles = [];
    const wm = hasBathMat();
    const hadBg = !!(S().cheeps && (S().cheeps.furBooger || S().cheeps.clothBooger));
    showerSt = {
      t: 0, dur: wm ? 5.60 : 4.56, x0: mk.x, y0: mk.y, rx: rest.x, ry: rest.y,
      foam0: foam.length, snd: 0, dropAcc: 0, bubAcc: 0, steamAcc: 0,
      tapOn: 0, tapOff: 0, door: 0, inside: false, ph: 'walkIn', hopU: 0,
      wipeMat: wm, exitX: 90, exitY: 246,
      crouchedIn: 0, launchedIn: 0, landedIn: 0,
      crouchedOut: 0, launchedOut: 0, landedOut: 0,
      wipeSnd: 0, wipeDrop: 0,
      hadBooger: hadBg, boogerRinsed: false,
    };
    UI.updateBar(); later(1.05, () => { if (showerSt) say(pick(['Ля-ля-ля!', 'Тёпленькая!', 'Буль-буль!'])); });
    return true;
  }
  function shower() {
    if (room !== 'bath' || showerSt || S().sleeping || mk.fearT > 0 || (trip && trip.kind !== 'walk')) return false;
    return startShower();
  }
  function showerTick(dt) {
    const sh = showerSt; sh.t += dt; sh.snd -= dt; th.bathSteam = Math.min(1, (th.bathSteam || 0) + dt * 0.25);
    mk.vy = 0;
    const thrX = 90, thrY = 240;
    if (sh.t < 0.22) {
      sh.ph = 'walkIn';
      const u = easeSine(sh.t / 0.22);
      mk.x = sh.x0 + (thrX - sh.x0) * u;
      mk.y = sh.y0 + (thrY - sh.y0) * u;
      mk.jy = 0;
      sh.door = easeSine(sh.t / 0.22) * 0.88;
      sh.inside = false; sh.hopU = 0;
    } else if (sh.t < 0.32) {
      sh.ph = 'crouchIn';
      if (!sh.crouchedIn) { sh.crouchedIn = 1; squish(1.10, 0.90); }
      mk.x = thrX; mk.y = thrY; mk.jy = 0;
      sh.door = 0.88 + 0.12 * easeSine((sh.t - 0.22) / 0.10);
      sh.inside = false; sh.hopU = 0;
    } else if (sh.t < 0.78) {
      sh.ph = 'hopIn';
      if (!sh.launchedIn) { sh.launchedIn = 1; squish(0.92, 1.10); }
      const u = Math.min(1, (sh.t - 0.32) / 0.46), ke = easeSine(u);
      sh.hopU = u;
      mk.x = thrX;
      mk.y = thrY + (SH_IN_Y - thrY) * ke;
      mk.jy = -Math.round(Math.sin(Math.PI * u) * 24);
      sh.door = 1;
      sh.inside = u >= 0.50;
    } else if (sh.t < 1.04) {
      sh.ph = 'closeDoor';
      if (!sh.landedIn) { sh.landedIn = 1; squish(1.11, 0.90); }
      sh.door = 1 - easeSine((sh.t - 0.78) / 0.26);
      mk.x = SH_IN_X; mk.y = SH_IN_Y; mk.jy = 0;
      sh.inside = true; sh.hopU = 0;
    } else if (sh.t < 3.12) {
      sh.ph = 'wash';
      sh.door = 0;
      mk.x = SH_IN_X; mk.y = SH_IN_Y; mk.jy = 0;
      sh.inside = true; sh.hopU = 0;
    } else if (sh.t < 3.38) {
      sh.ph = 'openDoor';
      sh.door = easeSine((sh.t - 3.12) / 0.26);
      mk.x = SH_IN_X; mk.y = SH_IN_Y; mk.jy = 0;
      sh.inside = true; sh.hopU = 0;
    } else if (sh.t < 3.48) {
      sh.ph = 'crouchOut';
      if (!sh.crouchedOut) { sh.crouchedOut = 1; squish(1.09, 0.91); }
      mk.x = SH_IN_X; mk.y = SH_IN_Y; mk.jy = 0;
      sh.door = 1; sh.inside = true; sh.hopU = 0;
    } else if (sh.t < 3.94) {
      sh.ph = 'hopOut';
      if (!sh.launchedOut) { sh.launchedOut = 1; squish(0.92, 1.10); }
      const u = Math.min(1, (sh.t - 3.48) / 0.46), ke = easeSine(u);
      sh.hopU = u;
      mk.x = SH_IN_X;
      mk.y = SH_IN_Y + (sh.exitY - SH_IN_Y) * ke;
      mk.jy = -Math.round(Math.sin(Math.PI * u) * 26);
      sh.door = 1;
      sh.inside = u < 0.50;
    } else if (sh.t < 4.20) {
      sh.ph = 'closeOut';
      if (!sh.landedOut) { sh.landedOut = 1; squish(1.11, 0.90); }
      sh.door = 1 - easeSine((sh.t - 3.94) / 0.26);
      mk.x = sh.exitX; mk.y = sh.exitY; mk.jy = 0;
      sh.inside = false; sh.hopU = 0;
    } else if (sh.wipeMat && sh.t < 5.28) {
      sh.ph = 'wipeMat';
      sh.door = 0; sh.inside = false;
      mk.x = 90; mk.y = 246; mk.jy = 0;
      sh.wipeSnd -= dt; sh.wipeDrop -= dt;
      if (sh.wipeSnd <= 0) { sh.wipeSnd = 0.28; AUDIO.play('rustle'); }
      if (sh.wipeDrop <= 0) {
        sh.wipeDrop = 0.14;
        fx.spawn('drop', mk.x + rnd(-10, 10), mk.y - 4, { vx: rnd(-20, 20), vy: rnd(-26, -10), g: 180, life: 0.35, floor: mk.y + 3, c: '#9cd8ff' });
        if (Math.random() < 0.45) fx.spawn('spark', mk.x + rnd(-10, 10), mk.y - 2, { vy: -12, life: 0.38 });
      }
    } else {
      sh.ph = 'walkBack';
      sh.door = 0; sh.inside = false;
      const t0 = sh.wipeMat ? 5.28 : 4.20;
      const durW = sh.wipeMat ? 0.32 : 0.36;
      const u = easeSine((sh.t - t0) / durW);
      mk.x = 90 + (sh.rx - 90) * u;
      mk.y = 246 + (sh.ry - 246) * u;
      mk.jy = 0;
    }
    if (sh.t >= 0.24 && !sh.tapOn) { sh.tapOn = 1; AUDIO.play('pop'); }
    if (sh.t >= 3.12 && !sh.tapOff) { sh.tapOff = 1; AUDIO.play('pop'); }
    if (sh.snd <= 0 && sh.t >= 0.24 && sh.t < 3.12) { AUDIO.play('shower'); sh.snd = 0.22; }
    const headY = ((ROOMS.spots('bath', S().home.items) || {}).head || [90, 50])[1];
    // Spawn strictly interior particles: water drops live on HOME.fx layers 2/3 (clipped inside cabin, never layer 0!)
    if (sh.t >= 0.24 && sh.t < 3.12) {
      sh.steamAcc += dt;
      while (sh.steamAcc >= 0.34) {
        sh.steamAcc -= 0.34;
        shSteam.push({ x: Math.max(58, Math.min(122, mk.x + rnd(-22, 22))), y: rnd(72, 148), vx: rnd(-4, 4), vy: -rnd(8, 16), r0: rnd(2, 4), r1: rnd(5, 8), t: 0, life: rnd(0.9, 1.5) });
      }
      const rate = sh.t < 0.78 ? 85 + (sh.t - 0.24) / 0.54 * 60 : 145;
      sh.dropAcc += dt * rate;
      while (sh.dropAcc >= 1) {
        sh.dropAcc -= 1;
        const x = 83 + Math.random() * 14;
        const ly = Math.random() < 0.35 ? 2 : 3;
        fx.spawn('drop', x, headY, { vx: (x - 90) * rnd(0.45, 0.9), vy: rnd(130, 175), g: 120, life: 1.3, floor: rnd(197, 202), layer: ly, long: 1, c: Math.random() < 0.45 ? '#dff4ff' : '#6cc0f4' });
      }
      if (sh.t >= 0.72) {
        sh.bubAcc += dt;
        const bIv = (foam.length > 0 || sh.soaped) ? 0.16 : 0.30;
        while (sh.bubAcc >= bIv) {
          sh.bubAcc -= bIv;
          shBubbles.push({ x: Math.max(56, Math.min(124, mk.x + rnd(-18, 18))), y: rnd(124, 194), vx: rnd(-6, 6), vy: rnd(-24, -12), r: Math.random() < 0.4 ? 2 : 1, t: 0, life: rnd(0.6, 1.1) });
        }
      }
    } else if (sh.t >= 3.12 && sh.t < 3.38) {
      sh.dropAcc += dt * 14;
      while (sh.dropAcc >= 1) {
        sh.dropAcc -= 1;
        const x = 87 + Math.random() * 6;
        fx.spawn('drop', x, headY, { vx: rnd(-3, 3), vy: rnd(90, 120), g: 120, life: 1.2, floor: rnd(197, 201), layer: 3, long: 1, c: '#dff4ff' });
      }
    }
    const sp = mk.sp;
    for (let i = shDrops.length - 1; i >= 0; i--) {
      const d = shDrops[i];
      d.vy += 260 * dt;
      d.x = Math.max(54, Math.min(126, d.x + d.vx * dt));
      d.y += d.vy * dt;
      let hit = false;
      if (d.layer === 1 && d.y >= 132 && sp && SPR.hit(sp, d.x - mk.x0, d.y - mk.y0) && Math.random() < 0.52) {
        hit = true;
        if (Math.random() < 0.5 && shSplashes.length < 48) {
          shSplashes.push({ x: d.x, y: d.y, vx: rnd(-32, 32), vy: rnd(-38, -10), t: 0, life: 0.28, sz: 1, c: Math.random() < 0.5 ? '#cfeeff' : '#ffffff' });
        }
      } else if (d.y >= d.floor) {
        hit = true;
        if (Math.random() < 0.35 && shSplashes.length < 48) {
          shSplashes.push({ x: d.x, y: Math.min(199, d.floor), vx: rnd(-20, 20), vy: rnd(-22, -8), t: 0, life: 0.22, sz: 1, c: '#dff4ff' });
        }
      }
      if (hit) shDrops.splice(i, 1);
    }
    for (let i = shSplashes.length - 1; i >= 0; i--) {
      const s = shSplashes[i]; s.t += dt; s.vy += 280 * dt;
      s.x = Math.max(53, Math.min(127, s.x + s.vx * dt));
      s.y = Math.min(200, s.y + s.vy * dt);
      if (s.t >= s.life) shSplashes.splice(i, 1);
    }
    for (let i = shSteam.length - 1; i >= 0; i--) {
      const s = shSteam[i]; s.t += dt; s.x = Math.max(56, Math.min(124, s.x + s.vx * dt)); s.y = Math.max(44, s.y + s.vy * dt);
      if (s.t >= s.life) shSteam.splice(i, 1);
    }
    for (let i = shBubbles.length - 1; i >= 0; i--) {
      const b = shBubbles[i]; b.t += dt; b.x = Math.max(55, Math.min(125, b.x + (b.vx + Math.sin(t * 4 + i) * 4) * dt)); b.y += b.vy * dt;
      if (b.t >= b.life || b.y < 44) shBubbles.splice(i, 1);
    }
    const front = 138 + Math.min(1, Math.max(0, sh.t - 0.4) / 1.7) * 140;
    for (let i = foam.length - 1; i >= 0; i--) { const b = foam[i]; if (mk.y + b.y < front && Math.random() < dt * 5) { shBubbles.push({ x: Math.max(55, Math.min(125, mk.x + b.x)), y: Math.max(50, Math.min(196, mk.y + b.y)), vx: rnd(-6, 6), vy: rnd(-20, -8), r: 1, t: 0, life: 0.5 }); foam.splice(i, 1); } }
    if (sh.t >= 1.9 && !sh.boogerRinsed) {
      const sC = S().cheeps;
      if (sC && (sC.furBooger || sC.clothBooger)) {
        sh.boogerRinsed = true; sh.hadBooger = true;
        sC.furBooger = 0; sC.clothBooger = 0;
        for (let k = 0; k < 8; k++) {
          fx.spawn('drop', mk.x + rnd(-8, 8), mk.y - 26 + rnd(-6, 6), { vx: rnd(-24, 24), vy: rnd(-16, 12), g: 150, life: 0.45, floor: 199, layer: 3, c: k % 2 ? '#8ce842' : '#dff4ff' });
        }
        GAME.save();
      }
    }
    GAME.stat('clean', dt * 4);
    if (sh.t >= sh.dur) {
      showerSt = null; shDrops = []; shSplashes = []; shSteam = []; shBubbles = [];
      for (const q of fx.list) if (q.layer === 2 || q.layer === 3) q.dead = 1;
      fx.list.splice(0, fx.list.length, ...fx.list.filter((q) => !q.dead));
      const washed = sh.foam0 >= 6 || sh.soaped; foam = []; UI.updateBar(); const s = S();
      let hadBg = !!sh.hadBooger;
      if (s.cheeps && (s.cheeps.furBooger || s.cheeps.clothBooger)) {
        hadBg = true; s.cheeps.furBooger = 0; s.cheeps.clothBooger = 0;
      }
      if (washed) {
        s.stats.washed++; GAME.stat('clean', 15); GAME.care(6, 'wash'); GAME.fulfill('wash'); GAME.checkAch(); GAME.addXP(2);
        for (let i = 0; i < 8; i++) fx.spawn('spark', mk.x + rnd(-24, 24), mk.y - rnd(20, 100), { life: rnd(0.5, 1) });
        if (hadBg) later(0.25, () => onBoogerCleaned());
        else later(1, () => say(pick(['Чиштенький!', 'Швежешть!', 'Блештю!']), 'happy'));
      } else if (hadBg) {
        GAME.stat('clean', 6); GAME.save();
        for (let i = 0; i < 6; i++) fx.spawn('spark', mk.x + rnd(-18, 18), mk.y - rnd(24, 80), { life: rnd(0.45, 0.85) });
        later(0.25, () => onBoogerCleaned());
      } else later(1, () => say('Шначала намыль меня!'));
      act('shake');
    }
  }

  // ---------- зал: fireplace crackles + sparks ----------
  let fireCD = 0;
  function fireTap([x, y, w, h]) {
    AUDIO.play('sizzle'); later(0.12, () => AUDIO.play('pop'));
    for (let i = 0; i < 9; i++) fx.spawn('spark', x + w / 2 + rnd(-w / 2.5, w / 2.5), y + h - 10 - rnd(0, 10), { vx: rnd(-16, 16), vy: rnd(-55, -25), life: 0.6 + rnd(0, 0.4) });
    if (!S().sleeping && t > fireCD) { fireCD = t + 6; later(0.4, () => say(pick(['Тёпленько!', 'Трещит!', 'Люблю камин.', 'Уютно у наш.']))); }
  }
  // ---------- bedroom: sleep (v107 Req #8: BOTH chandelier & 3 ceiling spots must be OFF to sleep; v112: daytime also requires closed curtains) ----------
  function zalCanSleep() {
    const ss = (typeof ROOMS !== 'undefined' && ROOMS.skyState) ? ROOMS.skyState() : { dark: 0 };
    const curt = (typeof GAGS !== 'undefined' && GAGS.view) ? (GAGS.view().curtain || 0) : 0;
    return ss.dark >= 0.45 || curt >= 0.55;
  }
  function tooBrightToSleep() {
    AUDIO.play('boop');
    react(100, 100, 'cozy');
    face('half', 'flat', 1.3);
    squish(1.05, 0.96);
    say('Шлишком шветло! Закрой шторы — тогда ушну!', 'tired');
    UI.toast('Слишком светло! Закрой шторы на окне — тогда усну', UI.I('moon'));
  }
  function onCurtainSleep(closed) {
    const s = S();
    if (room !== 'zal') return false;
    if (closed) {
      if (!s.sleeping && !s.light && !zalSpotsOn() && zalCanSleep()) {
        enterZalSleep();
        updateCeilColor('zal');
        UI.updateBar();
        GAME.save();
        return true;
      }
      return false;
    }
    if (s.sleeping && !zalCanSleep()) {
      wakeUp(false, false, true);
      UI.toast('Солнышко разбудило ' + s.name + 'а!', UI.I('star'));
      return true;
    }
    return false;
  }
  const pilVis = (id) => !(S().hidden && S().hidden[id]);
  function sleepPillowState() {
    if (room !== 'zal') return null;
    const s = S();
    if (!bedHop) {
      if (!s.sleeping) {
        return {
          hugPaws: false,
          carrot: { layer: 'back', x: 26, y: 203, lie: 1, sleeping: false, sq: 0, br: 0 },
          pepper: { layer: 'back', x: 31, y: 188, lie: 1, sleeping: false, sq: 0, br: 0 },
        };
      }
      const br = [0, 0, 1, 0][Math.floor(t * 1.8) & 3];
      return {
        hugPaws: true,
        carrot: { layer: 'hug', x: 28, y: 217 + br, lie: 1, sleeping: true, sq: 0, br },
        pepper: { layer: 'back', x: 10, y: 200 + br, lie: 0, sleeping: true, sq: 0, br },
      };
    }
    if (bedHop.mode === 'toBed') {
      if (bedHop.ph === 'walk' || bedHop.ph === 'hop') {
        return {
          hugPaws: false,
          carrot: { layer: 'back', x: 26, y: 203, lie: 1, sleeping: false, sq: 0, br: 0 },
          pepper: { layer: 'back', x: 31, y: 188, lie: 1, sleeping: false, sq: 0, br: 0 },
        };
      }
      if (bedHop.ph === 'arrange') {
        const u = bedHop.arrU || 0;
        const pU = Math.min(1, u / 0.48), pE = easeIO(pU), pArc = Math.round(Math.sin(pU * Math.PI) * 7);
        const cU = Math.max(0, Math.min(1, (u - 0.40) / 0.60)), cE = easeIO(cU), cArc = Math.round(Math.sin(cU * Math.PI) * 6);
        return {
          hugPaws: false,
          pepper: {
            layer: 'back',
            x: Math.round(31 + (10 - 31) * pE),
            y: Math.round(188 + (200 - 188) * pE - pArc),
            lie: pU < 0.52 ? 1 : 0,
            sleeping: pU >= 0.52,
            sq: (pU > 0.72 && pU < 0.96) ? 1 : 0,
            br: 0,
          },
          carrot: {
            layer: cU >= 0.22 ? 'hug' : 'back',
            x: Math.round(26 + (28 - 26) * cE),
            y: Math.round(203 + (217 - 203) * cE - cArc),
            lie: 1,
            sleeping: cU >= 0.65,
            sq: (cU > 0.68 && cU < 0.95) ? 1 : 0,
            br: 0,
          },
        };
      }
      return {
        hugPaws: (bedHop.tuck || 0) > 0.35,
        carrot: { layer: 'hug', x: 28, y: 217, lie: 1, sleeping: true, sq: 0, br: 0 },
        pepper: { layer: 'back', x: 10, y: 200, lie: 0, sleeping: true, sq: 0, br: 0 },
      };
    }
    if (bedHop.ph === 'untuck') {
      const u = bedHop.untU || 0, e = easeIO(u);
      const pArc = Math.round(Math.sin(u * Math.PI) * 6);
      const cArc = Math.round(Math.sin(u * Math.PI) * 5);
      return {
        hugPaws: u < 0.18,
        pepper: {
          layer: 'back',
          x: Math.round(10 + (31 - 10) * e),
          y: Math.round(200 + (188 - 200) * e - pArc),
          lie: u >= 0.48 ? 1 : 0,
          sleeping: u < 0.48,
          sq: (u > 0.80 && u < 0.96) ? 1 : 0,
          br: 0,
        },
        carrot: {
          layer: u < 0.72 ? 'hug' : 'back',
          x: Math.round(28 + (26 - 28) * e),
          y: Math.round(217 + (203 - 217) * e - cArc),
          lie: 1,
          sleeping: u < 0.40,
          sq: (u > 0.78 && u < 0.96) ? 1 : 0,
          br: 0,
        },
      };
    }
    return {
      hugPaws: false,
      carrot: { layer: 'back', x: 26, y: 203, lie: 1, sleeping: false, sq: 0, br: 0 },
      pepper: { layer: 'back', x: 31, y: 188, lie: 1, sleeping: false, sq: 0, br: 0 },
    };
  }
  function startFear(dur = 3.1, fxX, fxY) {
    if (S().sleeping || showerSt || APP.scene !== 'home') return false;
    if (trip && trip.kind === 'walk') { rest.x = trip.mx; rest.y = trip.my; trip = null; }
    mk.act = null; cancelTool(); press = null;
    mk.fearT = Math.max(0.5, dur);
    mk.fearFxT = 0.08;
    mk.fearX = fxX !== undefined ? fxX : mk.x;
    mk.fearY = fxY !== undefined ? fxY : mk.y - 20;
    lookAt(mk.fearX, mk.fearY, mk.fearT);
    squish(0.90, 1.12); hop(55);
    if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.abibyanLine) {
      const ln = CHEEPS_LINES.abibyanLine('shivFear');
      if (ln) say(ln.text, 'scared', { dur: Math.round(mk.fearT * 1000), face: true });
    }
    return true;
  }
  function clearFear() { mk.fearT = 0; mk.fearFxT = 0; }
  function enterZalSleep() {
    const s = S(); clearFear();
    finishPendingLaundryTrip(trip);
    if (trip) {
      if (trip.kind === 'knob' && trip.got) GAGS.knobFix();
      if (trip.kind === 'winClose' && trip.D && trip.D.open) trip.D.open();
      if (trip.kind === 'rack') GAGS.rackSet(0, true);
      trip = null;
    }
    rest.x = MX; rest.y = GY; stopTravel();
    if (room === 'zal') {
      if (typeof CHEEPS !== 'undefined' && CHEEPS.cancelPursuit) CHEEPS.cancelPursuit();
      const sl = (ROOMS.spots('zal', s.home.items) || {}).sleep || [44, 236];
      const hasPil = pilVis('carrot') || pilVis('pepper');
      if (Math.hypot(mk.x - sl[0], mk.y - sl[1]) > 4) {
        bedHop = { mode: 'toBed', t: 0, ph: 'walk', x0: mk.x, y0: mk.y, bx: 78, by: 254, x1: sl[0], y1: sl[1], dWalk: 0.34, dHop: 0.42, dArrange: hasPil ? 0.58 : 0, dTuck: 0.32, tuck: 0, arrU: 0, capOn: false, landed: false, pPuff: false, cPuff: false };
      }
    }
    s.light = false; s.home.zalSpots = false; s.sleeping = true; mk.act = null; mk.talk = null; UI.hideBubble(); bubbleOn = false; mk.snoreT = 2; mk.zT = 0.6; squish(1.06, 0.93); AUDIO.play('yawn'); if (mic.on) micStop();
  }
  function toggleLight() {
    const s = S(); if (room !== 'zal') return; AUDIO.play('click');
    if (s.light) {
      if (zalSpotsOn()) {
        s.light = false;
        if (!s.sleeping) { react(90, 10, 'switch'); UI.toast('Выключи ещё потолочные лампочки — тогда усну!', UI.I('moon')); }
      } else if (zalCanSleep()) {
        enterZalSleep();
      } else {
        s.light = false;
        tooBrightToSleep();
      }
    } else if (s.sleeping) {
      s.light = true;
      wakeUp(false, false, true);
    } else {
      s.light = true;
    }
    updateCeilColor(room); UI.updateBar(); GAME.save();
  }
  function wakeUp(auto, silent, keepCur) {
    const s = S(); s.sleeping = false; clearFear();
    if (room === 'zal' && !silent && Math.hypot(mk.x - rest.x, mk.y - rest.y) > 4) {
      bedHop = { mode: 'fromBed', t: 0, ph: 'untuck', x0: mk.x, y0: mk.y, bx: 76, by: 256, x1: rest.x, y1: rest.y, dUntuck: 0.44, dHop: 0.40, dWalk: 0.30, tuck: 1, untU: 0, capOn: true, landed: false };
    }
    if (!keepCur) { s.light = true; s.home.zalSpots = true; }
    GAME.checkAch(); updateCeilColor(room); UI.updateBar(); GAME.save(true);
    if (silent) return; squish(0.90, 1.14); if (!bedHop) act('stretch'); fx.spawn('puff', rest.x + 8, rest.y - 68, { vx: 4, vy: -10, r0: 1, r1: 3.5, life: 0.7, c: '#ffffff', alpha: 0.45 });
    if (auto) later(1.6, () => say(pick(['Вышпалшя!', 'Доброе утро!', 'Я полон шил!']), 'happy')); else if (s.st.energy < 60) later(1.6, () => say('Ну вот, разбудили...', 'sad'));
  }
  function sleepTick(dt) {
    const s = S(), sr = (GAME.bonuses ? GAME.bonuses().vals.sleepRec : 0);
    GAME.stat('energy', dt * 0.32 * (1 + sr)); s.stats.slept += dt; mk.sleepAcc = (mk.sleepAcc || 0) + dt; if (mk.sleepAcc >= 6) { GAME.care(mk.sleepAcc / 60, 'sleep'); mk.sleepAcc = 0; }
    if (!bedHop || bedHop.ph === 'tuck') {
      mk.zT -= dt; if (mk.zT <= 0) { mk.zT = 1.15; fx.spawn('z', mk.x + 14, headTop() + 8, { vx: rnd(7, 12), vy: -15, life: 2.3, wob: 3, fadeIn: 0.2 }); }
      mk.snoreT -= dt; if (mk.snoreT <= 0) { mk.snoreT = 3.4; AUDIO.play('snore'); }
    }
    if (s.st.energy >= 99.5) wakeUp(true);
  }

  // ---------- living room: mic disabled per user request ----------
  async function micToggle() {}
  function onMic() {}
  function micTick() {}
  function micStop() { mic.on = false; mic.rec = false; mic.pb = null; }
  function micFallback() {}
  function repeatText() {}
  // Round 14b (user: «в фотоальбоме текст налазит друг на друга», «кнопка Сохранить ничего не делает»): the caption and the date get a line
  // each (shrunk to fit), drawn only once the game font is loaded (no monospace fallback); «Сохранить» → the share sheet with the PNG
  // (on a phone: «Сохранить изображение»), else a download; the photo itself can be long-pressed on iOS.
  // Round 16: the polaroid, the font wait and «Сохранить» moved to ALBUM (album.js); every photo also goes into the album
  function snap(top) { // the room right now: 1:1 150x150 frame fitting floor characters and head
    const sw = 150, sh = 150, sx = 15;
    const ty = topY();
    const targetBottom = 296 + ty;
    let sy;
    if (top !== undefined) {
      sy = Math.max(ty, Math.min(targetBottom - sh, Math.round(top + ty)));
    } else {
      sy = Math.max(ty, Math.min(off.height - sh, Math.round(headTop() + ty - 30)));
      if (sy + sh < targetBottom) sy = Math.max(ty, Math.min(off.height - sh, targetBottom - sh));
    }
    const cw = 150, ch = 150;
    const c = PX.canvas(cw, ch); const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, sx, sy, sw, sh, 0, 0, cw, ch);
    return c;
  }
  function photo(o = {}) {
    if (trans) return; act('pose'); AUDIO.play('click');
    later(0.55, () => {
      AUDIO.play('camera'); flash = 1.2; const s = S(); s.stats.photos++; GAME.care(1, 'photo'); GAME.checkAch(); GAME.save();
      const shot = snap(o.top); // the moment of the click, before the font wait
      const e = ALBUM.add({ k: o.k || 'photo', title: o.title || 'Фото на память', cap: o.cap || s.name, src: shot.toDataURL('image/png') });
      const draw = () => {
        const p = ALBUM.polaroid(shot, e.cap, e.sub, e.d); lastPhoto = p;
        later(0.35, () => {
          const safeUrl = (UI.safeImg && UI.safeImg(p.url)) || p.url;
          const w = UI.modal(`<h2>${UI.esc(e.title)}</h2><img class="photo" src="${safeUrl}" alt="Фото"><div class="bt"><button class="btn g" data-save>Сохранить</button><button class="btn w" data-close>Закрыть</button></div>`, { dismiss: true });
          const b = w.querySelector('[data-save]'); if (b) b.addEventListener('click', () => ALBUM.save(p.url, p.fn, p.file));
        });
      };
      if (ALBUM.fontsOK()) draw(); else ALBUM.fontsReady().then(draw); // at once when the fonts are in (they load at the start)
    });
  }
  let lastPhoto = null;
  function portrait(stage) {
    const s = S(); const cur = stage === undefined || stage === s.grow.stage, A = DATA.AGES[cur ? s.grow.stage : stage] || DATA.AGES[0];
    const f = cur ? GAME.fat() : Math.min(0.6, GAME.fat()), k = JSON.stringify(s.wear) + '|' + f.toFixed(2) + '|' + A.id;
    if (portraitC.has(k)) return portraitC.get(k);
    const sp = MONKEY.compose({ s: 0.6 * (0.8 + 0.2 * A.age), age: A.age, f, cloth: s.wear, pose: 'wave', eyes: { mode: 'happy' }, mouth: 'smile', blush: 1, noStubble: A.age < 1 ? 1 : 0 });
    const c = PX.canvas(64, 64), x = c.getContext('2d'), Pp = Painter(x);
    Pp.circ(32, 32, 31, '#3b2433'); Pp.circ(32, 32, 30, '#ffd98a'); Pp.circ(32, 30, 25, '#ffe6a8'); Pp.circ(32, 28, 19, '#fff0c8');
    const m = PX.canvas(64, 64), mx = m.getContext('2d'); mx.drawImage(sp.cv, Math.round(32 - sp.ox), Math.round(61 - sp.oy)); const mk2 = PX.canvas(64, 64); Painter(mk2.getContext('2d')).circ(32, 32, 30, '#000'); mx.globalCompositeOperation = 'destination-in'; mx.drawImage(mk2, 0, 0);
    x.drawImage(m, 0, 0); const url = c.toDataURL();
    if (portraitC.size >= 24) portraitC.delete(portraitC.keys().next().value);
    portraitC.set(k, url);
    return url;
  }

  // ---------- misc API ----------
  function parcelTrip(p, onReveal) {
    if (!p || room !== 'hall' || S().sleeping || showerSt || mk.eat || APP.scene !== 'home' || trans) return false;
    if (trip && trip.kind === 'walk') { rest.x = trip.mx; rest.y = trip.my; trip = null; }
    if (trip) return false;
    tripStart('parcel', null, true);
    if (!trip || trip.kind !== 'parcel') return false;
    const px = Math.round(p.x || 48), py = Math.round(p.y || 254);
    trip.path = [[Math.min(156, px + 18), py]];
    trip.parcel = p;
    trip.onReveal = onReveal;
    trip.pPh = 'go';
    return true;
  }
  function parcelTripTick(tr, dt) {
    const px = (tr.parcel && tr.parcel.x) || 48, py = (tr.parcel && tr.parcel.y) || 254;
    if (tr.ph === 'go') {
      tr.shY = tr.my;
      if (walkTick(tr, dt)) { tr.ph = 'do'; tr.pPh = 'antic'; tr.t = 0; tr.dir = -1; squish(1.12, 0.89); hop(55); }
      return;
    }
    if (tr.ph === 'do') {
      if (tr.pPh === 'antic' && tr.t >= 0.32) {
        tr.pPh = 'rip'; tr.t = 0; if (tr.parcel) { tr.parcel.st = 'open'; tr.parcel.t = 0; } AUDIO.play('rustle'); squish(0.92, 1.10, -0.05);
        for (let i = 0; i < 4; i++) fx.spawn('crumb', px + rnd(-5, 5), py - 10, { c: i % 2 ? '#e8d8b0' : '#f4e6c8', sz: 2, vx: rnd(-44, 44), vy: rnd(-65, -24), g: 240, life: 0.65 });
      } else if (tr.pPh === 'rip' && tr.t >= 0.55) {
        tr.pPh = 'peek'; tr.t = 0; face('wide', 'o', 0.45); lookAt(px, py - 4, 0.6);
      } else if (tr.pPh === 'peek' && tr.t >= 0.45) {
        tr.pPh = 'reveal'; tr.t = 0; hop(85); squish(0.88, 1.14); face('happy', 'laugh', 1.1);
        const fid = tr.onReveal ? tr.onReveal() : null;
        tr.revealId = fid;
      } else if (tr.pPh === 'reveal' && tr.t >= 0.95) {
        tr.ph = 'back'; tr.t = 0; tripLeave(tr);
      }
      return;
    }
    tr.shY = tr.my;
    if (walkTick(tr, dt)) trip = null;
  }
  function react(xOrType, y, kind) {
    if (typeof xOrType === 'string') {
      const type = xOrType;
      if (type === 'happy') { face('happy', 'laugh', 0.8); hop(110); squish(0.92, 1.10, -0.04); for (let i = 0; i < 3; i++) fx.spawn('spark', mk.x + rnd(-16, 16), mk.y - rnd(24, 72), { life: 0.55, vy: -14 }); }
      else if (type === 'sad') { act('sad'); }
      return;
    }
    if (S().sleeping) return;
    const x = xOrType;
    if (x !== undefined && y !== undefined) lookAt(x, y, 1.5);
    const dir = x !== undefined ? (Math.sign(x - mk.x) || 1) : 1;
    if (kind === 'happy') { face('happy', 'laugh', 0.9); hop(65); squish(0.93, 1.09, dir * 0.04); }
    else if (kind === 'wow') { face('wide', 'o', 0.9); hop(55); squish(0.91, 1.11, -dir * 0.04); }
    else if (kind === 'startle') { face('wide', 'o', 0.8); hop(85); squish(1.13, 0.88, -dir * 0.06); }
    else if (kind === 'sneeze') { face('closed', 'wavy', 0.9); hop(50); squish(1.15, 0.86, dir * 0.08); fx.spawn('puff', mk.x + dir * 8, headTop() + 14, { c: '#fff8e0', r0: 1.5, r1: 4.5, vx: dir * 24, vy: -8, life: 0.55, alpha: 0.6 }); }
    else if (kind === 'blow') { face('closed', 'o', 0.7); squish(1.06, 0.95, dir * 0.05); fx.spawn('puff', mk.x + dir * 8, headTop() + 14, { c: '#e8eef4', r0: 1, r1: 3.5, vx: dir * 22, vy: -6, life: 0.5, alpha: 0.55 }); }
    else if (kind === 'admire') { face('happy', 'smile', 1.2); squish(0.96, 1.05, dir * 0.03); }
    else if (kind === 'switch') { face('open', 'o', 0.55); squish(1.04, 0.96, dir * 0.02); }
    else { face('happy', 'smile', 0.9); squish(1.05, 0.96, dir * 0.025); }
  }
  function celebrate() { AUDIO.play('star'); confetti(30); face('happy', 'laugh', 1.2); squish(1.10, 0.90); later(0.08, () => { hop(155); squish(0.90, 1.14); fx.spawn('ring', mk.x, mk.y - 36, { r0: 4, r1: 28, life: 0.45, c: '#ffd23a' }); }); for (let i = 0; i < 6; i++) fx.spawn('spark', mk.x + rnd(-22, 22), mk.y - rnd(25, 85), { life: 0.65, vy: -16 }); }
  function stageFx(a) { confetti(20); for (let i = 0; i < 6; i++) fx.spawn('puff', mk.x + rnd(-30, 30), mk.y - rnd(10, 90), { c: '#ffffff', r0: 2, r1: 8, life: 0.6, alpha: 0.8 }); if (a.after === 'Скуф') ALBUM.moment('skuf', { title: 'Настоящий скуф!', delay: 1.2, room }); later(0.6, () => say(a.after === 'Скуф' ? 'Я штал наштоящим шкуфом!' : a.up ? 'Кажетшя, я поправилшя...' : 'Я похудел!', 'happy')); }
  function onWant(w) { if (w && APP.scene === 'home' && !S().sleeping && t - lastSay > 2) later(0.4, () => say(wantLine(w))); }
  function onWantDone(a) { const rew = (a && a.coins) || 3; const ht = headTop(), ty = topY(); UI.float(mk.x + 34, ht + ty + 4 - camY, '+' + rew, UI.I('coin')); AUDIO.play('coin'); for (let i = 0; i < 5; i++) fx.spawn('heart', mk.x + rnd(-20, 20), ht + rnd(0, 30), { vy: -22, life: 1.1, wob: 5 }); later(0.2, () => say(pick(['Шпашибо!', 'Ура, ты лучший!', 'Обожаю тебя!']), 'happy')); }
  function growFx() {
    mk.act = null; mk.eat = null; confetti(40); flash = 0.6; AUDIO.play('star');
    for (let i = 0; i < 10; i++) fx.spawn('puff', mk.x + rnd(-30, 30), mk.y - rnd(10, 100), { c: '#ffffff', r0: 2, r1: 9, life: 0.7, alpha: 0.85 });
    for (let i = 0; i < 8; i++) fx.spawn('star', mk.x + rnd(-34, 34), mk.y - rnd(30, 120), { vy: -18, life: 1.3, wob: 4 });
    later(0.35, () => { AUDIO.play('call'); act('hop'); }); later(1.9, () => say(pick(L.grew), 'happy'));
  }
  function setPreview(on) { preview = !!on; if (on) { cancelTool(); UI.hideBubble(); bubbleOn = false; } }
  function closeWindow(r) {
    if (trip || S().sleeping || trans) return false;
    r = r || room;
    if (r !== 'balcony' && r !== 'zal') return false;
    if (room !== r) {
      goTo(r);
      later(0.35, () => {
        if (room === r && !trip) tripStart('winClose', r);
      });
      return true;
    }
    tripStart('winClose', r);
    return true;
  }
  function stageHero(x, y, then) {
    mk.act = null;
    if (trip && trip.kind === 'walk') trip = null;
    rest.x = x; rest.y = y;
    if (Math.hypot(x - mk.x, y - mk.y) < 3) {
      mk.x = x; mk.y = y;
      if (then) then();
      return true;
    }
    if (!walkTo(x, y, then, true)) {
      mk.x = x; mk.y = y;
      if (then) then();
    }
    return true;
  }
  function key(k) { if (k === 'ArrowLeft') go(-1); else if (k === 'ArrowRight') go(1); }
  function pause() { cancelTool(); if (press && press.held) FRIENDS.release(press.fr.id); press = null; if (mic.on) micStop(); }
  return {
    // Round 20 (battery): something moves on its own → main.js draws at full 60 fps (a room slide, a walk, a jump, the camera, guests)
    lively: () => !!trans || !!bedHop || !!ovenTake || t - movedT < 0.25 || mk.jy < 0 || mk.dizzy > 0 || mk.fearT > 0 || camY !== camT || flash > 0.05 || !!trip || !!showerSt || !!watering || !!tool || !!mk.act || !!mk.eat || fx.list.some((p) => p.type !== 'z' && !p.ambient) || falling.length > 0 || (!!th.kettle && th.kettle !== 'off') || (!!th.micro && th.micro !== 'off') || (!!th.radio && th.radio !== 'off') || (typeof GAME !== 'undefined' && GAME.laundryInfo && ((room === 'bath' && (GAME.laundryInfo().st === 'wash' || GAME.laundryInfo().st === 'washReady')) || (room === 'hall' && (GAME.laundryInfo().st === 'drying' || GAME.laundryInfo().st === 'dryReady')))) || Math.abs(mk.vsx || 0) > 0.12 || Math.abs(mk.vsy || 0) > 0.12 || Math.abs(mk.vrot || 0) > 0.06 || (typeof FRIENDS !== 'undefined' && (FRIENDS.busy() || (FRIENDS.moving && FRIENDS.moving()))) || (typeof CHEEPS !== 'undefined' && CHEEPS.active && CHEEPS.active()) || (typeof GAGS !== 'undefined' && GAGS.active && GAGS.active()) || (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) || (typeof DUCKS !== 'undefined' && DUCKS.active && DUCKS.active()) || (typeof SEASONS !== 'undefined' && SEASONS.busy && SEASONS.busy()),
    SPR,
    init, update, render, down, move, up, hover, key, pause, go, goTo, slide: () => (trans ? { e: 1 - Math.pow(1 - Math.min(1, trans.t / trans.dur), 3), dir: trans.dir } : null), // Round 25: FILL slides the floor below along
    say, sayBubble, quip, cheepsReact, onBoogerCleaned, startFear, clearFear, get fearT() { return mk.fearT; }, stopTalk, wake: (silent) => wakeUp(false, silent), react, celebrate, squish, onWant, onWantDone, wantLine, stageFx, growFx, portrait, photo, snap, inTrans: () => !!trans, flashOn: (v) => { flash = Math.max(flash, v); },
    showerState: () => showerSt ? { ph: showerSt.ph, t: showerSt.t, door: showerSt.door, inside: showerSt.inside, wipeMat: showerSt.wipeMat } : null,
    wipePawsOn,
    sleepAnim: () => bedHop ? { mode: bedHop.mode, ph: bedHop.ph, tuck: bedHop.tuck, t: bedHop.t, arrU: bedHop.arrU || 0, untU: bedHop.untU || 0 } : null,
    sleepPillowState,
    micToggle, micActive: () => mic.on, toggleLight, toggleZalSpots, zalSpotsOn, zalCanSleep, onCurtainSleep, setRoomLight, toggleBalLight, balLanternOn, balTopOn, balBotOn, lightMode: (r) => roomLightMode(r), isDark: (r) => roomLightMode(r) === 'dark', lightOn: (r) => roomLightOn(r), roomDarkFactor, syncHud: () => updateCeilColor(room), waterTree, fertilize, shower, showerOn: () => !!showerSt, startTool, setPreview, closeWindow,
    monkeyAt: (x, y) => monkeyPart(x, y), clearTry: () => { tryCloth = null; }, dropFiller, tryOn: (id) => { tryCloth = id; }, tryId: () => tryCloth, feed, act, fx, face, lookAt, hop, headTop, busy, things, whine, tripStart, parcelTrip, stageHero, _params: () => params(), _mk: () => ({ x0: mk.x0, y0: mk.y0, cv: mk.sp && mk.sp.cv }),
    sneak, dash, get sneaking() { return sneaking; }, get dashing() { return dashing; },     get camY() { return camY; }, get tvOn() { return tvOn && GAME.hasUp('tv'); }, get trip() { return trip ? Object.assign({ kind: trip.kind, ph: trip.ph }, trip.climb ? { climb: true } : {}, trip.kind === 'mirror' ? { pose: trip.pose || null } : {}, trip.kind === 'guitar' ? { gp: trip.gp || null } : {}) : null; },
    phone, toPc, toTv, vacRide, rackLift, get phoneOn() { return phoneOn(); }, guitarHold: () => { const g = gHeld(); return { a: g.a, sc: g.sc, small: gSmall() }; }, ignoreTapUntil,
    _mirror: (id) => { if (trip && trip.kind === 'mirror' && trip.ph === 'do') { trip.t = 0; mirrorPose(trip, id); } },
    get room() { return room; }, get mk() { return mk; }, get walking() { return !!(trip && trip.kind === 'walk'); }, get rest() { return { x: rest.x, y: rest.y }; }, walkTo, travel, stopTravel, fridgeSnack, heistRaid, setRaidVisual, finishRaid, ovenCook, takeOvenAnim: (fn) => { ovenTake = { t: 0, door: 0, popped: 0, fn }; }, ovenState: () => (trip && trip.kind === 'oven' && trip.oven) ? Object.assign({ ph: trip.ph }, trip.oven) : null, watchTv, tvSpot, get lastPhoto() { return lastPhoto; }, fontsReady: () => ALBUM.fontsReady(), get trans() { return !!trans; }, get off() { return off; }, get foam() { return foam; }, clothes, soapTap, get tool() { return tool; }, topY: () => topY(),
    idleTalk, get fridgeOpen() { return !!(trip && trip.kind === 'fridge' && trip.door > 0.45); }, holdFridge: () => { if (trip && trip.kind === 'fridge' && trip.ph === 'do' && !trip.opened) trip.t = Math.min(trip.t, -0.45); },
  };
})();
