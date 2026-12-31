'use strict';
// ===== Round 9 #12: the rubber-duck travellers (photos IMG_7836–7842): papa (big, orange beak), three ducklings (one tiny with
// eyelashes), mama last (big, red beak, arched brows, red cheeks). One slow line all over the flat: every time Абибян changes
// rooms they shuffle on a little (STEP px), room by room along ROUTE; in his room they waddle very slowly (SPEED px/s).
const DUCKS = (() => {
  const RW = ROOMS.RW, LANE = 276, STEP = 30, SPEED = 2.4, GAP = 3; // Round 10 #2: LANE 303 → 276 — on a short phone the room buttons cover y ≥ 277 and ate the taps
  const LINE = [{ id: 'mama', kind: 'mama' }, { id: 'lash', kind: 'lash' }, { id: 'kid1', kind: 'kid' }, { id: 'kid2', kind: 'kid2' }, { id: 'papa', kind: 'papa' }]; // Round 11 #4: mama leads, papa closes
  const ROUTE = ['hall', 'kitchen', 'balcony', 'zal', 'bath']; // a loop through the whole flat, «то там, то сям»
  const PAL = { o: '#9e6214', O: '#6e3f0c', H: '#fff268', h: '#ffea64', y: '#ffd42a', g: '#f2b01c', s: '#f2b01c', S: '#d48612', b: '#ff7a1c', B: '#e8661a', r: '#e8303a', R: '#b8222e', p: '#f25560', k: '#1a1010', w: '#ffffff' };
  const BLACK_PAL = Object.assign({}, PAL, { o: '#16161c', O: '#040406', H: '#3c3c48', h: '#2c2c34', y: '#141418', g: '#0b0b0f', s: '#0b0b0f', S: '#07070a', r: '#ff2b38', R: '#b81822', p: '#dc3848', k: '#030305' });
  // shapes facing right, in pixels: body / tail / head ellipses, the beak, the eye; extras per kind
  const KIND = { // Round 10 #1: ~22 % smaller than Round 9 (papa 19×16 → 15×12, the ducklings 13×10 → 10×8)
    papa: { body: [6.3, 7.4, 5.9, 3.3], tail: [1.5, 5.0, 1.4, 1.8], head: [8.4, 3.3, 3.0, 3.0], beak: [[11, 3, 'bb'], [11, 4, 'B']], eye: [9, 2], wing: [[3, 7], [4, 8], [5, 8], [6, 7]] },
    mama: { body: [6.5, 7.0, 6.1, 2.95], tail: [1.5, 4.8, 1.4, 1.6], head: [8.6, 3.3, 3.0, 2.8], beak: [[11, 3, 'rr'], [11, 4, 'RR'], [11, 5, 'R']], eye: [9, 2], brow: [[8, 0], [9, 0], [10, 1]], blush: [[8, 4], [9, 4]], wing: [[3, 8], [4, 8], [5, 8], [6, 7]] },
    kid: { body: [3.9, 4.4, 3.7, 1.9], tail: [1.0, 2.8, 0.95, 1.2], head: [5.3, 2.0, 2.0, 1.9], beak: [[7, 2, 'b'], [7, 3, 'B']], eye: [5, 1], wing: [[2, 4], [3, 5], [4, 4]] },
    kid2: { body: [3.9, 4.4, 3.7, 1.9], tail: [1.0, 2.8, 0.95, 1.2], head: [5.3, 2.0, 2.0, 1.9], beak: [[7, 2, 'b'], [7, 3, 'B']], eye: [5, 1], tuft: [[5, -1], [4, 0]], wing: [[2, 4], [3, 5], [4, 4]] },
    lash: { body: [3.6, 4.3, 3.4, 1.8], tail: [0.9, 2.8, 0.9, 1.1], head: [4.9, 2.0, 1.9, 1.85], beak: [[6, 2, 'b'], [6, 3, 'B']], eye: [5, 1], lash: [[4, 1], [3, 0]], wing: [[2, 4], [3, 4]] },
  };
  const cache = new Map();
  let mamaAuraCv = null;
  function getMamaAura() {
    if (mamaAuraCv) return mamaAuraCv;
    const rx = 17, ry = 13, w = rx * 2 + 1, h = ry * 2 + 1;
    mamaAuraCv = PX.canvas(w, h);
    const x = mamaAuraCv.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    for (let py = 0; py < h; py++) {
      const ny = (py - ry) / ry, ny2 = ny * ny;
      for (let px = 0; px < w; px++) {
        const nx = (px - rx) / rx, r2 = nx * nx + ny2;
        if (r2 >= 1) continue;
        const dist = Math.sqrt(r2), t = 1 - r2;
        const a = 0.74 * t * t * (0.62 + 0.38 * t);
        if (a <= 0.004) continue;
        let r, g, b;
        if (dist < 0.45) {
          const u = dist / 0.45;
          r = 242 + (150 - 242) * u; g = 248 + (198 - 248) * u; b = 255;
        } else {
          const u = (dist - 0.45) / 0.55;
          r = 150 + (74 - 150) * u; g = 198 + (120 - 198) * u; b = 255 + (200 - 255) * u;
        }
        const idx = (py * w + px) * 4;
        d[idx] = Math.round(r); d[idx + 1] = Math.round(g); d[idx + 2] = Math.round(b);
        d[idx + 3] = Math.min(255, Math.round(a * 255));
      }
    }
    x.putImageData(img, 0, 0);
    return mamaAuraCv;
  }
  function grid(kind, dark) {
    const K = KIND[kind], M = 1, topExtra = K.tuft ? 1 : 0, shapes = [K.body, K.tail, [K.head[0], K.head[1], K.head[2], K.head[3]]];
    const W = Math.ceil(Math.max(...shapes.map((e) => e[0] + e[2]), ...K.beak.map(([x, , s]) => x + s.length))) + M * 2, H = Math.ceil(Math.max(...shapes.map((e) => e[1] + e[3]))) + M * 2 + topExtra;
    const g = Array.from({ length: H }, () => Array(W).fill('.')), put = (x, y, c) => { x += M; y += M + topExtra; if (g[y] && x >= 0 && x < W) g[y][x] = c; };
    const ell = ([cx, cy, rx, ry], f) => { for (let y = 0; y < H - M - topExtra; y++) for (let x = 0; x < W - M; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) put(x, y, f(u, v)); } };
    ell(K.tail, (u, v) => v > 0.35 ? 's' : 'y');
    ell(K.body, (u, v) => v > 0.65 ? 'S' : (v > 0.32 || (v > 0.05 && u > 0.65)) ? 's' : (v < -0.6 && u < 0.05) ? 'H' : (v < -0.35 && u < 0.2) ? 'h' : 'y');
    ell(K.head, (u, v) => (u < -0.2 && v < -0.45 && u * u + v * v > 0.2) ? 'H' : (u < 0.1 && v < -0.25) ? 'h' : (v > 0.55 && u > -0.2) ? 's' : 'y');
    for (const [x, y] of K.wing || []) put(x, y, 'g');
    for (const [x, y] of K.tuft || []) put(x, y, 'h');
    for (const [x, y] of K.blush || []) put(x, y, 'p');
    for (const [x, y, s] of K.beak) [...s].forEach((c, i) => put(x + i, y, c));
    put(K.eye[0], K.eye[1], dark ? 'w' : 'k'); if (kind === 'papa' || kind === 'mama') put(K.eye[0], K.eye[1] + 1, 'k');
    for (const [x, y] of (K.brow || []).concat(K.lash || [])) put(x, y, 'k');
    // adaptive selout outline: warmer/lighter on top-left lit edge, deeper on bottom-right shadow edge
    const o = g.map((r) => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (g[y + dy] || [])[x + dx] && g[y + dy][x + dx] !== '.')) {
      const litEdge = !((g[y - 1] || [])[x] && g[y - 1][x] !== '.') && !((g[y] || [])[x - 1] && g[y][x - 1] !== '.');
      o[y][x] = litEdge ? 'o' : 'O';
    }
    return o;
  }
  // 4-phase waddle: f=0..3 (lean + 2px foot stride + wing flap & 1px tail-tip flick on f===2 + peck/quack/blink)
  function sprite(kind, f, dir, dark, opts) {
    const useDark = !!(dark && kind === 'mama'), ph = f % 4;
    const o = opts || {}, peck = !!o.peck, quack = !!o.quack, blink = !!o.blink;
    const key = kind + ph + dir + (useDark ? 'd' : '') + (peck ? 'p' : '') + (quack ? 'q' : '') + (blink ? 'b' : '');
    let c = cache.get(key); if (c) return c;
    const g = grid(kind, useDark).map((r) => r.slice()), H = g.length, W = g[0].length, pal = useDark ? BLACK_PAL : PAL;
    const K = KIND[kind], lean = ph === 1 || ph === 2 ? 1 : 0, M = 1, topExtra = K.tuft ? 1 : 0;
    if (blink) {
      const ex = K.eye[0] + M, ey = K.eye[1] + M + topExtra;
      if (g[ey] && ex >= 0 && ex < W) g[ey][ex] = useDark ? 's' : 'o';
      if ((kind === 'papa' || kind === 'mama') && g[ey + 1] && ex >= 0 && ex < W) g[ey + 1][ex] = 'y';
    }
    if (quack && K.beak && K.beak.length >= 2) {
      for (let b = 1; b < K.beak.length; b++) {
        const [bx, by, bs] = K.beak[b];
        for (let i = 0; i < bs.length; i++) if (g[by + M + topExtra]) g[by + M + topExtra][bx + M + i] = '.';
      }
      const [bx1, by1, bs1] = K.beak[1];
      for (let i = 0; i < bs1.length; i++) if (g[by1 + M + topExtra]) g[by1 + M + topExtra][bx1 + M + i] = 'k';
      for (let b = 1; b < K.beak.length; b++) {
        const [bx, by, bs] = K.beak[b], ny = by + 1 + M + topExtra;
        if (g[ny]) for (let i = 0; i < bs.length; i++) g[ny][bx + M + i] = bs[i];
      }
    }
    if (ph === 2) {
      const ty0 = Math.max(1, Math.floor(K.tail[1] - K.tail[3]) + M + topExtra - 1);
      const ty1 = Math.min(H - 2, Math.ceil(K.tail[1] + K.tail[3]) + M + topExtra);
      let tx = -1, ty = -1;
      for (let x = 0; x <= M + 2 && tx < 0; x++) {
        for (let y = ty0; y <= ty1; y++) if (g[y] && g[y][x] !== '.') { tx = x; ty = y; break; }
      }
      if (tx >= 0 && ty > 0 && g[ty - 1][tx] === '.') {
        g[ty - 1][tx] = 'o';
        if (g[ty][tx] === 'o' && g[ty][tx + 1] !== '.' && g[ty + 1] && g[ty + 1][tx] !== '.') g[ty][tx] = 'y';
      }
    }
    const outW = W + (lean && peck ? 2 : 1);
    c = PX.canvas(outW, H); const x = c.getContext('2d');
    const headMinX = Math.floor(K.head[0] - K.head[2]) + M, headMaxY = Math.ceil(K.head[1] + K.head[3]) + M + topExtra;
    const dxH = (lean ? 1 : 0) + (peck ? 1 : 0), dyH = peck ? 1 : 0;
    const out = Array.from({ length: H }, () => Array(outW).fill('.'));
    g.forEach((r, y) => r.forEach((ch, i) => {
      if (!pal[ch] || (i >= headMinX && y <= headMaxY)) return;
      if (ph === 2 && ch === 'g') {
        if (!out[y][i] || out[y][i] === '.') out[y][i] = 'y';
        if (y > 0) out[y - 1][i] = 'g';
      } else {
        out[y][i] = ch;
      }
    }));
    g.forEach((r, y) => r.forEach((ch, i) => {
      if (!pal[ch] || !(i >= headMinX && y <= headMaxY)) return;
      const sx = i + dxH, sy = Math.min(H - 1, y + dyH);
      if (sx < outW) out[sy][sx] = ch;
    }));
    const maxX = outW - 1;
    out.forEach((r, y) => r.forEach((ch, i) => {
      if (!pal[ch]) return;
      x.fillStyle = pal[ch]; x.fillRect(dir < 0 ? maxX - i : i, y, 1, 1);
    }));
    const fx = Math.floor(W * 0.45) + (ph === 1 ? 2 : ph === 3 ? -2 : 0);
    x.fillStyle = pal.b || '#e87824';
    x.fillRect(dir < 0 ? maxX - fx : fx, H - 1, 1, 1);
    x.fillRect(dir < 0 ? maxX - fx - 1 : fx + 1, H - 1, 1, 1);
    cache.set(key, c); return c;
  }
  const S = () => GAME.S;
  const drawnDucks = new Set();
  let framePos = null;
  function startFrame() { drawnDucks.clear(); framePos = null; }
  function laneY(x, room) {
    let dy = 0;
    if (typeof HOME !== 'undefined' && HOME.room === room && HOME.mk && typeof GAME !== 'undefined' && GAME.S && !GAME.S.sleeping) {
      const mx = HOME.mk.x, my = HOME.mk.y;
      const dx = Math.abs(x - mx);
      if (dx < 32 && my > 220 && my < 290) {
        const targetY = my < 282 ? Math.min(293, my + 14) : Math.max(250, my - 34);
        const w = Math.cos((dx / 32) * (Math.PI / 2));
        const cdy = (targetY - LANE) * w;
        if (Math.abs(cdy) > Math.abs(dy)) dy = cdy;
      }
    }
    if (typeof FRIENDS !== 'undefined' && FRIENDS.hereCoords) {
      const here = FRIENDS.hereCoords(room);
      for (const f of here) {
        if (f.id === 'mosq') continue;
        const fx = f.x, fy = f.y;
        const dx = Math.abs(x - fx);
        if (dx < 34 && fy > 220 && fy <= 292) {
          const targetY = fy < 284 ? Math.min(294, Math.max(288, fy + 12)) : Math.max(250, fy - 34);
          const w = Math.cos((dx / 34) * (Math.PI / 2));
          const cdy = (targetY - LANE) * w;
          if (Math.abs(cdy) > Math.abs(dy)) dy = cdy;
        }
      }
    }
    if (room === 'balcony' && x < 98) {
      const by = 293;
      const w = x <= 80 ? 1 : Math.cos(((x - 80) / 18) * (Math.PI / 2));
      const bdy = (by - LANE) * w;
      if (bdy > dy) dy = bdy;
    }
    if (room === 'zal' && x < 92) {
      const by = 290;
      const w = x <= 74 ? 1 : Math.cos(((x - 74) / 18) * (Math.PI / 2));
      const bdy = (by - LANE) * w;
      if (bdy > dy) dy = bdy;
    }
    return Math.round(LANE + dy);
  }
  function st() { const s = S(); if (!s.ducks || !ROUTE.includes(s.ducks.room)) s.ducks = { room: 'hall', x: 30, dir: 1 }; return s.ducks; }
  const width = (k) => sprite(k, 0, 1).width - 1, LEN = LINE.reduce((a, d) => a + width(d.kind) + GAP, 0);
  const _posOut = LINE.map((d) => ({ id: d.id, kind: d.kind, x: 0, y: 0, w: 0, h: 0 }));
  function pos() {
    if (framePos) return framePos;
    const p = st(); let x = p.x, prevW = 0;
    for (let i = 0; i < LINE.length; i++) {
      const d = LINE[i], w = width(d.kind);
      if (i > 0) x -= p.dir * (prevW / 2 + GAP + w / 2);
      const o = _posOut[i];
      o.x = x; o.y = laneY(x, p.room); o.w = w; o.h = sprite(d.kind, 0, 1).height;
      prevW = w;
    }
    return (framePos = _posOut);
  }
  // past the far edge with the whole line → the next room on the route; they come in at its edge, the other way round
  function walk(dx) {
    framePos = null;
    const p = st(); p.x += p.dir * dx;
    if (p.dir > 0 ? p.x > RW + LEN : p.x < -LEN) { const i = (ROUTE.indexOf(p.room) + 1) % ROUTE.length; p.room = ROUTE[i]; p.dir = i % 2 ? -1 : 1; p.x = p.dir > 0 ? -4 : RW + 4; }
  }
  let t = 0, hop = null, settle = null, wave = null, mamaQuackT = 4.2;
  const quacks = {};
  const blinkT = LINE.map((_, i) => 1.4 + i * 0.85 + Math.random() * 2.0);
  function update(dt) {
    t += dt;
    if (hop) { hop.k += dt / 0.45; if (hop.k >= 1) { settle = { id: hop.id, t: 0.16, dur: 0.16 }; hop = null; } }
    if (settle) { settle.t -= dt; if (settle.t <= 0) settle = null; }
    if (wave) { wave.t += dt; if (wave.t > 0.85) wave = null; }
    for (const k in quacks) { quacks[k] -= dt; if (quacks[k] <= 0) delete quacks[k]; }
    for (let i = 0; i < blinkT.length; i++) { blinkT[i] -= dt; if (blinkT[i] < -0.14) blinkT[i] = 3.0 + Math.random() * 2.0; }
    if (APP.scene === 'home' && HOME.room === st().room && !S().sleeping) {
      walk(SPEED * dt);
      mamaQuackT -= dt;
      if (mamaQuackT <= 0) { quacks.mama = Math.max(quacks.mama || 0, 0.28); mamaQuackT = 5.0 + Math.random() * 5.0; }
    }
  }
  function moved() { walk(STEP); } // HOME: he went to another room
  function render(c, P, filterFn) {
    const p = st(); if (HOME.room !== p.room) return;
    const isDark = !!(HOME.isDark ? HOME.isDark(p.room) : (HOME.lightOn && !HOME.lightOn(p.room)));
    pos().forEach((d, i) => {
      if (filterFn && !filterFn(d)) return;
      if (drawnDucks.has(d.id)) return;
      drawnDucks.add(d.id);
      if (isDark && i === 0) return; // leader duck + halo are rendered once on top in renderGlow()
      let waveUp = 0;
      if (wave) {
        const dist = Math.abs(i - wave.idx), delay = dist * 0.1;
        const wk = (wave.t - delay) / 0.36;
        if (dist > 0 && wk > 0 && wk < 1) waveUp = Math.round(Math.sin(wk * Math.PI) * 3.5);
      }
      const step = waveUp > 0 ? 2 : Math.floor(t * 4.8 + i * 0.7) % 4;
      const hopping = hop && hop.id === d.id, settling = !hopping && settle && settle.id === d.id;
      const peck = !hopping && !settling && !waveUp && Math.sin(t * 1.3 + i * 2.1) > 0.95 ? 1 : 0;
      const up = hopping ? Math.round(Math.sin(hop.k * Math.PI) * 6) : waveUp || (settling && settle.t > settle.dur * 0.4 ? -1 : ((step === 1 || step === 3) ? 1 : 0));
      const cv = sprite(d.kind, step, p.dir, isDark, { peck, quack: (quacks[d.id] || 0) > 0, blink: blinkT[i] < 0 });
      if (d.x < -d.w || d.x > RW + d.w) return;
      P.shadow(d.x, d.y + 1, (d.w / 2) * (1 - up / 18) * (settling ? 1.2 : 1), settling ? 1.8 : 1.5, settling ? 0.28 : 0.22);
      c.drawImage(cv, Math.round(d.x - cv.width / 2), Math.round(d.y - cv.height + 1 - up));
    });
  }
  function renderGlow(c, P) {
    const p = st(); if (HOME.room !== p.room) return;
    const d = pos()[0];
    if (!d || d.x < -d.w || d.x > RW + d.w) return;
    let waveUp = 0;
    if (wave) { const wk = wave.t / 0.36; if (wk > 0 && wk < 1) waveUp = Math.round(Math.sin(wk * Math.PI) * 3.5); }
    const step = waveUp > 0 ? 2 : Math.floor(t * 4.8) % 4;
    const hopping = hop && hop.id === d.id, settling = !hopping && settle && settle.id === d.id;
    const peck = !hopping && !settling && !waveUp && Math.sin(t * 1.3) > 0.95 ? 1 : 0;
    const up = hopping ? Math.round(Math.sin(hop.k * Math.PI) * 6) : waveUp || (settling && settle.t > settle.dur * 0.4 ? -1 : ((step === 1 || step === 3) ? 1 : 0));
    const cv = sprite(d.kind, step, p.dir, true, { peck, quack: (quacks[d.id] || 0) > 0, blink: blinkT[0] < 0 });
    const cx = Math.round(d.x), cy = d.y - Math.round(cv.height / 2) + 1 - up, pulse = 0.85 + 0.15 * Math.sin(t * 2.6);
    P.shadow(d.x, d.y + 1, (d.w / 2) * (1 - up / 18) * (settling ? 1.2 : 1), settling ? 1.8 : 1.5, settling ? 0.28 : 0.22);
    const aura = getMamaAura();
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 0.56 * pulse;
    c.drawImage(aura, cx - (aura.width >> 1), cy - (aura.height >> 1));
    c.restore();
    c.save(); c.globalAlpha = 0.96; c.drawImage(cv, Math.round(d.x - cv.width / 2), d.y - cv.height + 1 - up); c.restore();
  }
  // a finger is fat: a few pixels round each duck count, the nearest one wins
  function at(x, y) { if (HOME.room !== st().room) return null; const c = pos().filter((q) => Math.abs(x - q.x) <= q.w / 2 + 3 && y <= q.y + 5 && y >= q.y - q.h - 4).sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x)); return c.length ? c[0].id : null; }
  function tap(id) {
    const arr = pos(), idx = arr.findIndex((q) => q.id === id), d = arr[idx]; if (!d) return;
    hop = { id, k: 0 }; settle = null; wave = { idx, t: 0 }; quacks[id] = 0.28; AUDIO.play('squeak'); HOME.lookAt(d.x, d.y - 8, 1.6);
    HOME.fx.spawn('ring', d.x, d.y + 1, { r0: 2, r1: 9, life: 0.35, c: '#ffe898', sy: 0.45 });
    HOME.fx.spawn('note', d.x + 2, d.y - d.h - 4, { vy: -22, vx: (Math.random() - 0.5) * 16, life: 0.9 }); // Round 10 #2: a little «кря» note pops up
    if (!GAME.ageDef().babble && Math.random() < 0.7) HOME.say(DATA.LINES.ducks[Math.floor(Math.random() * DATA.LINES.ducks.length)], 'happy');
  }
  return { LINE, ROUTE, KIND, sprite, st, pos, update, moved, render, renderGlow, startFrame, at, tap, active: () => HOME.room === st().room, info: () => ({ room: st().room, x: st().x, dir: st().dir, hop: hop ? hop.id : null }), _place: (room, x, dir) => { framePos = null; Object.assign(st(), { room, x, dir }); }, _hop: (h) => { hop = h; } };
})();
