'use strict';
// ===== Friends & bed pillows: procedural pixel-art sprites (from the owner's photos) =====
// Same shaded rasterizer as the monkey (MONKEY.sprite): light from top-left, colour outline = darkest ramp step.
const FART = (() => {
  const K = MONKEY.K, cache = new Map();
  const MAXC = 480;
  // pad: extra columns on both sides (a well-fed friend grows wider than the base canvas); shapes shift via the sprite origin, decals via a shifted API
  // sc (Round 8): the friend's own size — shapes are re-rasterized at that scale (crisp), decal pixels are mapped: shrinking keeps every
  // stroke (one pixel each, the last one wins), growing fills each pixel's whole block (no holes)
  function get(key, w, h, ax, ay, draw, decal, meta, pad = 0, sc = 1) {
    let e = cache.get(key); if (e) { cache.delete(key); cache.set(key, e); return e; }
    let dec = decal;
    if (decal && (pad || sc !== 1)) dec = (d) => {
      const done = new Set(), F = Math.floor;
      const each = (x, y, fn) => { x += pad; if (sc === 1) return fn(F(x), F(y)); if (sc < 1) return fn(F((x + 0.5) * sc), F((y + 0.5) * sc));
        const x0 = F(F(x) * sc), x1 = Math.max(x0, Math.ceil((F(x) + 1) * sc) - 1), y0 = F(F(y) * sc), y1 = Math.max(y0, Math.ceil((F(y) + 1) * sc) - 1);
        for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) fn(xx, yy); };
      const px = (x, y, c) => each(x, y, (X, Y) => d.px(X, Y, c)), pxk = (x, y, c, m) => each(x, y, (X, Y) => d.pxk(X, Y, c, m));
      decal({ px, pxk, on: (x, y) => { let r = false; each(x, y, (X, Y) => { r = r || d.on(X, Y); }); return r; },
        shade: (x, y, k) => each(x, y, (X, Y) => { const i = Y * 4096 + X; if (done.has(i)) return; done.add(i); d.shade(X, Y, k); }), col: d.col,
        hline: (x0, x1, y, c, m) => { for (let x = x0; x <= x1; x++) each(x, y, (X, Y) => d.pxk(X, Y, c, m || 0)); } });
    };
    const W = Math.ceil((w + 2 * pad) * sc), H = Math.ceil(h * sc), R = Math.round;
    const cv = MONKEY.sprite(W, H, draw, dec, { ox: pad * sc, s: sc });
    const m = Object.assign({}, meta || {}); for (const k of ['head', 'mouth']) if (m[k]) m[k] = [R((m[k][0] + pad) * sc), R(m[k][1] * sc)];
    e = Object.assign({ cv, w: W, h: H, ox: R((ax + pad) * sc), oy: R(ay * sc), key, sc, _obb: cv._obb }, m); cache.set(key, e); while (cache.size > MAXC) cache.delete(cache.keys().next().value);
    return e;
  }
  const fatQ = (o) => Math.max(0, Math.min(1, Math.round((o.fat || 0) * 4) / 4)); // fed friends get chubbier in 4 steps
  // ---- decal helpers ----
  function line(d, x0, y0, x1, y1, c, mask) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); mask ? d.pxk(x, y, c, mask) : d.px(x, y, c); } }
  function arc(d, cx, cy, r, up, c, mask) { // closed-eye arc: up=1 "︶"-ish smile eyes (happy), up=-1 "⌒"
    let py = null; for (let x = Math.round(cx - r); x <= Math.round(cx + r) - 1; x++) { const dx = (x + 0.5 - cx) / r; const y = Math.round(cy - up * (1 - dx * dx) * 0.55 * r); mask ? d.pxk(x, y, c, mask) : d.px(x, y, c); if (py !== null && Math.abs(py - y) > 1) for (let yy = Math.min(py, y) + 1; yy < Math.max(py, y); yy++) mask ? d.pxk(x, yy, c, mask) : d.px(x, yy, c); py = y; }
  }
  const bit = (...ks) => ks.reduce((a, k) => a | (1 << k), 0);

  // ================= Пуся: dark fluffy cat, huge yellow sad-kind eyes, pink nose, red collar =================
  // o: {pose: idle|talk|happy|knead|wash|catch|dizzy, f: 0/1}
  const CAT = ['#0d0c11', '#1c1a21', '#28252d', '#343139', '#4a4756', '#666378'];
  function catEye(d, cx, cy, r, side, o) {
    const FM = bit(K.HEAD);
    if (o.eyes === 'happy' || o.eyes === 'closed') { arc(d, cx, cy + (o.eyes === 'happy' ? 0.5 : 0.2), r * 0.95, o.eyes === 'happy' ? 1 : -1, '#e8c440', FM); return; }
    if (o.eyes === 'dizzy') { for (let t = -2; t <= 2; t++) { d.pxk(cx + t, cy + t, '#f2c21a', FM); d.pxk(cx + t, cy - t, '#f2c21a', FM); } return; }
    const lx = (o.look ? o.look[0] : 0) * 0.9, ly = (o.look ? o.look[1] : 0) * 0.6;
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dd = Math.hypot(dx / r, dy / (r * 1.04)); if (dd > 1) continue;
      const lid = -r * 0.16 + side * dx * 0.2 + (o.lid || 0) * r; // droopy upper lid, lower on the outer side: gentle sad-kind look
      if (dy < lid - 0.5) continue; // fur stays above the lid
      let c = dy < lid + 0.6 ? '#0a090c' : dd > 0.8 ? '#7a5a08' : dy > r * 0.3 ? '#ffe36a' : dy > -r * 0.1 ? '#f5c51e' : '#d9a412';
      if (Math.hypot(dx - lx, (dy - 0.6 - ly) * 0.9) < r * 0.5 && dy >= lid + 0.6) c = '#120d08';
      d.pxk(x, y, c, FM);
    }
    d.pxk(Math.round(cx - r * 0.35 + lx), Math.round(cy - r * 0.05 + ly), '#ffffff', FM);
    d.pxk(Math.round(cx - r * 0.35 + lx) + 1, Math.round(cy - r * 0.05 + ly), '#fff6d0', FM);
  }
  function pusya(o = {}) {
    const fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    const br = o.breath !== undefined ? [0, 0.35, 0.7, 0.35][o.breath & 3] : 0;
    const p = o.pose || 'idle', tail = o.tail !== undefined ? o.tail : ((p === 'idle' || p === 'happy') ? fr : 0), ear = o.ear !== undefined ? o.ear : (p === 'sniff' ? [0, 1, 0, -1][fr] : (p === 'idle' || p === 'happy') && fr === 2 ? 1 : (p === 'sulky' || p === 'sad' ? -1 : 0)), kn = o.knead !== undefined ? o.knead : fr, st = o.stretch !== undefined ? o.stretch : (p === 'arch' ? 1.6 : 0), b = (o.breath !== undefined ? br : ((p === 'idle' || p === 'talk') ? [0, 0.35, 0.7, 0.35][fr] : p === 'sniff' ? [0, -0.6, -1.1, -0.5][fr] : p === 'walk' ? (fr & 1 ? -0.7 : 0) : 0)) - st * 0.8;
    const lid = o.lid !== undefined ? o.lid : (p === 'sulky' || p === 'sad' ? 0.35 : 0);
    const fz = fatQ(o), key = 'pusya|' + (o.big ? 'B|' : '') + p + '|' + fr + '|' + (o.breath | 0) + '|' + tail + '|' + ear + '|' + kn + '|' + st + '|' + lid + '|' + (o.eyes || '') + '|' + (o.look ? o.look.join(',') : '') + '|' + (o.mouth || '') + '|' + (o.blush ? 1 : 0) + '|' + fz;
    const lx = 3.5 * fz, tx = 4 * fz;
    return get(key, 42, 46, 21, 43, (a) => {
      const fur = a.matR('pusyaFur', CAT, 1), red = a.mat('pusyaCollar', '#d23a2e'), tag = a.mat('pusyaTag', '#f2c64a');
      // tail curls up the right side (6-phase traveling wave)
      const tPh = tail * Math.PI / 3, sw1 = Math.sin(tPh) * 1.4, sw2 = Math.sin(tPh - 1.1) * 1.9;
      a.tube([[30 + tx, 39, 2.6], [36 + tx + sw1 * 0.5, 35, 2.6], [38.5 + tx + sw1, 28, 2.4], [37 + tx + sw2, 21, 2.2], [34.5 + tx + sw2 * 1.1, 18 - st * 1.2, 2]], K.TAIL, fur);
      const wL = p === 'walk' ? [-1.5, 0, 1.5, 0][fr] : 0, wR = p === 'walk' ? [1.5, 0, -1.5, 0][fr] : 0;
      a.ell(12 - lx + wL, 36 - (p === 'walk' && fr === 2 ? 1 : 0), 7, 6.5, K.LEG, fur); a.ell(30 + lx + wR, 36 - (p === 'walk' && fr === 0 ? 1 : 0), 7, 6.5, K.LEG, fur);
      a.ellU([[21, 32 - 0.4 * fz - st * 0.7 - br * 0.5, 11 + 6 * fz, 10 + 1.4 * fz], [21, 26 - st * 0.9 - br * 0.6, 8.5 + 2.8 * fz, 7 + 0.5 * fz]], K.BODY, fur, { vb: 0.05 });
      a.tube([[13.5 - 2 * fz, 24.6 - st * 0.5, 1.7], [21, 26.6 - st * 0.5, 1.8], [28.5 + 2 * fz, 24.6 - st * 0.5, 1.7]], K.ACC, red);
      a.ell(21, 28.6 - st * 0.5, 1.7, 1.7, K.ACC, tag);
      // front legs / paws by pose
      const dir = (o.look && o.look[0]) || 0;
      const isGroom = p === 'wash' || p === 'groom';
      let L = [[16.5 - 1.5 * fz, 28], [16 - 1.5 * fz, 39.5]], R = [[25.5 + 1.5 * fz, 28], [26 + 1.5 * fz, 39.5]];
      if (p === 'knead') {
        const lLift = [0, -5, -2, 0][kn % 4], rLift = [-2, 0, 0, -5][kn % 4];
        if (dir > 0) { L = [[17, 27], [29, 35 + lLift]]; R = [[23, 27], [35, 35 + rLift]]; }
        else if (dir < 0) { L = [[19, 27], [7, 35 + lLift]]; R = [[25, 27], [13, 35 + rLift]]; }
        else { L[1] = [16.5, 39.5 + lLift]; R[1] = [25.5, 39.5 + rLift]; }
      }
      if (isGroom) R[1] = p === 'groom' ? [[23, 23], [23.5, 22], [22.5, 21.5], [22, 22.5]][fr] : [23.5, 22.5];
      if (p === 'arch') { L[1] = [13.5, 41]; R[1] = [28.5, 41]; }
      if (p === 'sniff') { L[1] = [16, 33 - f * 2]; R[1] = [26, 33 + f * 2]; }
      if (p === 'nuzzle') { L[1] = [16.5, 36]; R[1] = [25.5, 36]; }
      if (p === 'catch') { L[1] = [12, 18]; R[1] = [30, 18]; }
      if (p === 'walk') { L[1] = [16 - 1.5 * fz + wR, 39.5 - (fr === 0 ? 2 : 0)]; R[1] = [26 + 1.5 * fz + wL, 39.5 - (fr === 2 ? 2 : 0)]; }
      if (p === 'eat') { L[1] = [17, 25]; R[1] = [25, 25]; }
      a.tube([[L[0][0], L[0][1], 2.7], [L[1][0], L[1][1] - 1, 2.6]], K.ARM, fur); a.ell(L[1][0], L[1][1], 3.3, 2.5, K.HAND, fur);
      if (!isGroom) { a.tube([[R[0][0], R[0][1], 2.7], [R[1][0], R[1][1] - 1, 2.6]], K.ARM, fur); a.ell(R[1][0], R[1][1], 3.3, 2.5, K.HAND, fur); }
      // round folded ears, fluffy head
      const ey = 7.5 + b + (ear < 0 ? 1.4 : ear > 0 ? -1.1 : 0);
      a.ell(10, ey, 3.8, 3.3, K.EAR, fur); a.ell(32, ey, 3.8, 3.3, K.EAR, fur);
      a.ell(21, 14.5 + b, 13.2 + 1.2 * fz, 10.6 + 0.3 * fz, K.HEAD, fur, { sp: { n: 24, a: 0.85, seed: 5 } });
      if (isGroom) { a.tube([[R[0][0], R[0][1], 2.6], [R[1][0], R[1][1] - 0.5, 2.4]], K.ARM, fur); a.ell(R[1][0], R[1][1], 3.2, 2.4, K.HAND, fur); }
    }, (d) => {
      const y = 14.5 + b, FM = bit(K.HEAD);
      const eyes = o.eyes || (p === 'happy' || p === 'knead' || p === 'eat' || p === 'nuzzle' || p === 'arch' ? 'happy' : (p === 'wash' || p === 'groom' || p === 'sleep' || p === 'drowsy') ? 'closed' : p === 'dizzy' ? 'dizzy' : 'open');
      catEye(d, 14.6, y + 0.2, 4.9, -1, { eyes, look: o.look, lid }); catEye(d, 27.4, y + 0.2, 4.9, 1, { eyes, look: o.look, lid });
      // pink nose + tiny mouth
      const ny = Math.round(y + 4.5 + (p === 'sniff' ? [0, -1, -1, 0][fr] : 0)); d.pxk(20, ny, '#f095a8', FM); d.pxk(21, ny, '#f7b3c0', FM); d.pxk(22, ny, '#f095a8', FM); d.pxk(21, ny + 1, '#c96b80', FM);
      const m = o.mouth || (p === 'talk' && f ? 'open' : p === 'happy' || p === 'knead' || p === 'eat' || p === 'nuzzle' ? 'smile' : p === 'sulky' || p === 'sad' ? 'frown' : '');
      if (m === 'open') { d.pxk(20, ny + 2, '#4a1a26', FM); d.pxk(21, ny + 2, '#4a1a26', FM); d.pxk(22, ny + 2, '#4a1a26', FM); d.pxk(21, ny + 3, '#c96b80', FM); }
      else if (m === 'smile') { d.pxk(19, ny + 2, '#050407', FM); d.pxk(20, ny + 3, '#050407', FM); d.pxk(22, ny + 3, '#050407', FM); d.pxk(23, ny + 2, '#050407', FM); d.pxk(21, ny + 2, '#050407', FM); }
      else if (m === 'frown') { d.pxk(19, ny + 3, '#050407', FM); d.pxk(20, ny + 2, '#050407', FM); d.pxk(21, ny + 2, '#050407', FM); d.pxk(22, ny + 2, '#050407', FM); d.pxk(23, ny + 3, '#050407', FM); }
      else { d.pxk(20, ny + 2, '#050407', FM); d.pxk(22, ny + 2, '#050407', FM); }
      if (p === 'sulky' || p === 'sad') { d.pxk(12, Math.round(y - 3), '#050407', FM); d.pxk(13, Math.round(y - 2), '#050407', FM); d.pxk(29, Math.round(y - 3), '#050407', FM); d.pxk(28, Math.round(y - 2), '#050407', FM); }
      if (o.blush || p === 'happy' || p === 'knead' || p === 'eat' || p === 'nuzzle') { for (const bx of [10, 30]) { d.pxk(bx, Math.round(y + 4), '#7a3a4e', FM); d.pxk(bx + 1, Math.round(y + 4), '#8c4458', FM); } }
      if (p === 'wash' || p === 'groom') { d.pxk(21, ny + 2, '#d0687e', FM | (1 << K.HAND)); d.pxk(22, ny + 2, '#e07f92', FM | (1 << K.HAND)); d.pxk(22, ny + 3, '#e07f92', 1 << K.HAND); d.pxk(23, ny + 3, '#d0687e', 1 << K.HAND); }
    }, { head: [21, 3], mouth: [21, 20] }, 2 + (fz ? 4 : 0), o.big ? 1 : 0.85);
  }

  // ================= Крот Монти: round orange mole, white muzzle + belly, glossy black nose, buck teeth, whiskers =================
  function monty(o = {}) {
    const fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    const p = o.pose || 'idle', br = o.breath !== undefined ? o.breath : ((p === 'idle' || p === 'talk') ? fr : 0);
    const b = (p === 'sleep' || p === 'drowsy') ? (1.2 + [0, 0.4, 0.85, 0.4][fr]) : p === 'walk' ? [-0.9, 0.3, -0.9, 0.3][fr] : p === 'peekPop' ? -0.9 : [0, 0.5, 1.0, 0.5][br % 4];
    const nose = o.nose !== undefined ? o.nose : (p === 'peekPop' ? (1 + f) : 0), eyes = o.eyes || (p === 'sad' || p === 'sleep' || p === 'drowsy' ? 'sleep' : (p === 'happy' || p === 'bellyPat') ? 'happy' : p === 'peekPop' ? 'peek' : 'squint');
    const nyOff = nose === 1 ? -0.8 : nose === 2 ? -0.4 : 0;
    const fz = fatQ(o), key = 'monty|' + p + '|' + fr + '|' + br + '|' + nose + '|' + eyes + '|' + (o.blush ? 1 : 0) + '|' + (o.arm || '') + '|' + fz, ax = 4.8 * fz, fx2 = 2.4 * fz;
    const lFY = p === 'walk' ? [-2.6, -0.7, 0, 0][fr] : 0, rFY = p === 'walk' ? [0, 0, -2.6, -0.7][fr] : 0;
    const M_ = 1.2, bM = b * M_, nyM = nyOff * M_;
    return get(key, 60, 48, 30, 47, (a) => {
      const or = a.mat('montyFur', '#e08d2c', 4), wh = a.mat('montyWhite', '#f6f1e6'), bk = a.mat('montyBlack', '#1d1b20'), so = a.mat('montySole', '#f4e2b0');
      a.ell(19.2 - fx2, 42.6 + lFY, 8.2, 4.3, K.FOOT, or); a.ell(40.8 + fx2, 42.6 + rFY, 8.2, 4.3, K.FOOT, or);
      a.ell(19.2 - fx2, 44.6 + lFY, 6.2, 1.9, K.FOOT, so, { edge: 0 }); a.ell(40.8 + fx2, 44.6 + rFY, 6.2, 1.9, K.FOOT, so, { edge: 0 });
      a.ell(30, 25.2 + bM + 1.0 * fz, 19.2 + 7.2 * fz, 18.4 + 1.4 * fz, K.BODY, or);
      a.ell(30, 31.9 + bM + 0.7 * fz, 16.3 + 5.4 * fz, 11.5 + 1.9 * fz, K.BELLY, wh, { flat: 0.82 });
      const arm = o.arm || (p === 'talk' && f ? 'wave' : '');
      const aL = (arm === 'L' || arm === 'both' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [-6, -3, 0, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [-4.5, -1, 1.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
      const aR = (arm === 'R' || arm === 'both' || arm === 'wave' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [0, -3, -6, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [1.5, -1, -4.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
      if (p === 'eat' || arm === 'clap' || p === 'bellyPat' || p === 'sleep' || p === 'drowsy' || p === 'sulky' || p === 'sad') {
        const cx = (arm === 'clap' ? [19, 17, 15, 17][fr] : p === 'bellyPat' ? [19, 17.5, 16, 17.5][fr] : (p === 'sulky' || p === 'sad') ? 18.5 : (p === 'sleep' || p === 'drowsy') ? 16 : 17) * M_, cxR = 60 - cx;
        const py = (p === 'bellyPat' ? [24, 25, 26, 25][fr] : (p === 'sleep' || p === 'drowsy') ? 25.5 : (p === 'sulky' || p === 'sad') ? 24 : 23) * M_;
        a.ell(cx, py + bM, 5.3, 4.2, K.ARM, or); a.ell(cx + 3.6, py - 1.7 + bM, 2.9, 2.5, K.HAND, bk);
        a.ell(cxR, py + bM, 5.3, 4.2, K.ARM, or); a.ell(cxR - 3.6, py - 1.7 + bM, 2.9, 2.5, K.HAND, bk);
      } else {
        a.ell(9.6 - ax, 27.6 + aL + bM, 5.3, 4.2, K.ARM, or); a.ell(5.3 - ax, 28.3 + aL + bM, 2.5, 2.4, K.HAND, bk);
        a.ell(50.4 + ax, 27.6 + aR + bM, 5.3, 4.2, K.ARM, or); a.ell(54.7 + ax, 28.3 + aR + bM, 2.5, 2.4, K.HAND, bk);
      }
      a.ellU([[22.3, 21.6 + bM, 9.1, 5.6], [37.7, 21.6 + bM, 9.1, 5.6]], K.FACE, wh);
      a.ell(30, 15.8 + bM + nyM, 5.5 + (nose === 3 ? 0.5 : 0), 4.6, K.NOSE, bk);
    }, (d) => {
      const y = bM, FM = bit(K.FACE, K.BODY, K.NOSE, K.BELLY), LN = '#2b1608';
      // crisp 1px native eyes on 60x48
      if (eyes === 'sleep' || p === 'sad') { arc(d, 21, 12.7 + y, 3.4, -1, LN, FM); arc(d, 39, 12.7 + y, 3.4, -1, LN, FM); }
      else if (eyes === 'happy') { arc(d, 21, 11.5 + y, 3.6, 1, LN, FM); arc(d, 39, 11.5 + y, 3.6, 1, LN, FM); }
      else if (eyes === 'peek') {
        arc(d, 21, 11.5 + y, 3.6, -1, LN, FM);
        const ex = 39, ey = Math.round(11.5 + y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) d.pxk(ex + dx, ey + dy, '#141216', FM);
        d.pxk(ex - 1, ey - 1, '#ffffff', FM);
      }
      else { arc(d, 21, 11.5 + y, 3.6, -1, LN, FM); arc(d, 39, 11.5 + y, 3.6, -1, LN, FM); d.pxk(17, Math.round(12.2 + y), LN, FM); d.pxk(42, Math.round(12.2 + y), LN, FM); }
      if (p === 'sulky' || p === 'sad') { line(d, 18, 8.4 + y, 23, 10.2 + y, LN, FM); line(d, 42, 8.4 + y, 37, 10.2 + y, LN, FM); }
      else if (p === 'think') { d.pxk(19, Math.round(8.4 + y), LN, FM); d.pxk(20, Math.round(7.8 + y), LN, FM); d.pxk(40, Math.round(7.8 + y), LN, FM); d.pxk(41, Math.round(8.4 + y), LN, FM); }
      // nose shine
      d.px(27, Math.round(13.2 + y + nyM), '#ffffff'); d.px(28, Math.round(13.2 + y + nyM), '#9a98a4'); d.px(27, Math.round(14.2 + y + nyM), '#6a6874');
      // single big buck tooth below muzzle gap, hidden mid-mumble
      const ty = Math.round(24 + y);
      if (!(p === 'talk' && f)) {
        for (let x = 27; x <= 32; x++) {
          d.px(x, ty - 1, '#7a6a5a');
          d.px(x, ty, '#ffffff');
          d.px(x, ty + 1, '#ffffff');
          d.px(x, ty + 2, '#ede6da');
          d.px(x, ty + 3, '#7a6a5a');
        }
        for (let dy = 0; dy <= 2; dy++) {
          d.px(26, ty + dy, '#7a6a5a');
          d.px(33, ty + dy, '#7a6a5a');
        }
      } else {
        for (let x = 28; x <= 31; x++) d.px(x, ty, '#5a2a1a');
        d.px(29, ty + 1, '#5a2a1a'); d.px(30, ty + 1, '#5a2a1a');
      }
      // crisp 1px whiskers
      const w = (p === 'talk' ? [0, 1, 0, -1][fr] : p === 'peekPop' ? (f ? -1 : 0) : p === 'happy' ? -2 : (p === 'sulky' || p === 'sad') ? 2 : p === 'idle' ? (nose > 0 ? -1 : br === 2 ? -0.5 : 0) : 0) * M_, W = '#141216';
      line(d, 13, 20.4 + y, 2, 18 + y + w, W); line(d, 13, 22.8 + y, 1, 24 + y, W); line(d, 14.4, 25.2 + y, 3.6, 31.2 + y - w * 0.5, W);
      line(d, 46, 20.4 + y, 57, 18 + y + w, W); line(d, 46, 22.8 + y, 58, 24 + y, W); line(d, 44.6, 25.2 + y, 55.4, 31.2 + y - w * 0.5, W);
      if (o.blush || p === 'happy' || p === 'eat' || p === 'bellyPat') { d.pxk(14, Math.round(18 + y), '#f0a0a0', FM); d.pxk(15, Math.round(18 + y), '#f0a0a0', FM); d.pxk(44, Math.round(18 + y), '#f0a0a0', FM); d.pxk(45, Math.round(18 + y), '#f0a0a0', FM); }
      const cs = Math.round(fx2), FT = bit(K.FOOT); for (const fx of [13, 17, 20]) d.pxk(fx - cs, Math.round(44.4 + lFY), '#3a2210', FT); for (const fx of [40, 43, 47]) d.pxk(fx + cs, Math.round(44.4 + rFY), '#3a2210', FT);
    }, { head: [30, 6], mouth: [30, 24] }, fz ? 5 : 0, 1);
  }

  // ================= Москит: fuzzy brown mosquito, googly eyes, long proboscis, cream wings, rope legs =================
  // Round 8: in the rooms Москит became a hand-placed pixel map (googly eyes, cream wings, orange chest, striped tummy, the proboscis,
  // black rope legs); the big rasterized one (k > 1) stays for his card portrait and the gym duel.
  // Round 9 #5: ×1.5 — a new 25×24 map (was 15×16): 4×4 eyes with 2×2 pupils, longer wings and legs, a 10-row striped tummy
  // Round 9 #8: six legs (a hind pair from the tummy) and a long cream nose from his mouth down past the tip of his tummy (25×26)
  const QM = ['.....k.............k.....', '......k...........k......', '.......l.........l.......', '........ooooooooo........', 'V......owwwwowwwwo......V', 'WV.....owkkwowkkwo.....VW',
    'WWV....owkkwHwkkwo....VvW', 'WWWV...owwwwHwwwwo...VvvW', '.WWWV...oooohoooo...VvvV.', '..WWWV..oHHhnhhdo..VvvV..', '...WWVV..oCCncco..VVvV...', '....VVV..oCCnCso..VvV....',
    '......ll.oBBnbbo.ll......', '.....l...oBBnbbo...l.....', '....l...lOrrRrrOl...l....', '...l...l.oBBbbbo.l...l...', '..l...l...oBbbo...l...l..', '..l...l..lOrRrOl..l...l..',
    '.l...l...loBbbOl...l...l.', 'kk...l...loBbbOl...l...kk', '....l...l..OrO..l...l....', '....l...l..OOO..l...l....', '...kk..l.........l..kk...', '......kk.........kk......', '.........................', '.........................'];
  const QC = { o: '#4d2b16', O: '#2d180c', H: '#bd864f', h: '#9e6a3a', d: '#764a24', w: '#f7f3ea', k: '#1c1518', W: '#fbf4de', V: '#cdb486', v: '#9e8254', c: '#ec7a2a', C: '#ffae5c', s: '#c45a1a', n: '#f2dcaa', N: '#cfa870', p: '#fff4d4', B: '#cfa26e', b: '#b08250', r: '#7a4c28', R: '#58341a', l: '#2c2224', M: '#5a2a1a', E: '#ffffff' };
  const QBODY = { 9: 'h', 10: 'c', 11: 'C', 12: 'B', 13: 'b', 14: 'r', 15: 'B', 16: 'b', 17: 'r', 18: 'b', 19: 'b', 20: 'r', 21: 'O', 22: '.', 23: '.', 24: '.', 25: '.' }; // under the proboscis
  const QNOSE = (g) => { g[9][11] = g[9][13] = 'n'; for (let y = 9; y <= 25; y++) g[y][12] = y === 25 ? 'r' : y === 24 ? 'N' : y < 14 ? 'p' : 'n'; }; // crisp tip contrast on proboscis
  function mosqPx(o, p, f, fz) {
    const wg = o.wing !== undefined ? o.wing % 4 : (f ? 2 : 0), tr = o.trail || 0, ant = o.ant || 0;
    const eyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' || p === 'eat' ? 'happy' : p === 'startled' ? 'startled' : 'open');
    const key = 'mosqpx|' + p + '|' + f + '|' + wg + '|' + tr + '|' + ant + '|' + eyes + '|' + (o.look ? o.look.map(Math.sign).join(',') : '') + '|' + fz;
    const hit = cache.get(key); if (hit) return hit;
    const g = QM.map((r) => [...r]); QNOSE(g); const at = (x, y, c) => { if (g[y] && x >= 0 && x < g[y].length) g[y][x] = c; }, MX = (x) => 24 - x, both = (x, y, c) => { at(x, y, c); at(MX(x), y, c); };
    // eyes: closed eyelids on sleep/drowsy, clean happy ^ ^ without X-merge, startled wide, or 2×2 pupils following look
    const lx = o.look ? Math.sign(o.look[0]) : 0, ly = o.look && o.look[1] < 0 ? -1 : 0;
    for (const e0 of [8, 13]) {
      if (eyes === 'closed') {
        for (let x = e0; x < e0 + 4; x++) { at(x, 4, 'H'); at(x, 5, 'H'); at(x, 6, 'k'); at(x, 7, 'h'); }
      } else if (eyes === 'happy') {
        for (let y = 4; y <= 5; y++) for (let x = e0; x < e0 + 4; x++) at(x, y, 'w');
        at(e0 + 1, 5, 'k'); at(e0 + 2, 5, 'k');
        at(e0, 6, 'h'); at(e0 + 1, 6, 'H'); at(e0 + 2, 6, 'H'); at(e0 + 3, 6, 'h');
        for (let x = e0; x < e0 + 4; x++) at(x, 7, 'H');
      } else {
        for (let y = 4; y <= 7; y++) for (let x = e0; x < e0 + 4; x++) at(x, y, 'w');
        if (eyes === 'startled') { at(e0 + 1, 5, 'k'); at(e0 + 2, 4, 'E'); }
        else {
          for (let y = 5 + ly; y <= 6 + ly; y++) for (let x = e0 + 1 + lx; x <= e0 + 2 + lx; x++) at(x, y, 'k');
          at(e0 + 1 + lx, 5 + ly, 'E');
        }
      }
    }
    if (ant) { const ad = (ant & 1) ? 1 : -1; at(5, 0, '.'); at(19, 0, '.'); at(6, 1, '.'); at(18, 1, '.'); at(5 + ad, 0, 'k'); at(19 - ad, 0, 'k'); at(6 + ad, 1, 'k'); at(18 - ad, 1, 'k'); }
    if (p === 'sulky' || p === 'sad') {
      both(9, 4, 'o'); both(10, 4, 'o'); both(11, 5, 'k');
    }
    if (p === 'talk' && f) { at(11, 9, 'M'); at(13, 9, 'M'); }
    // 4-phase wing flutter (uniform soft edges, no flashing corner dots)
    if (wg > 0 && p !== 'lift') {
      for (let y = 4; y <= 11; y++) for (let x = 0; x <= 7; x++) if (g[y][x] === 'W' || g[y][x] === 'V' || g[y][x] === 'v' || g[y][x] === 'O') both(x, y, '.');
      if (wg === 1) {
        for (let x = 1; x <= 6; x++) both(x, 7, 'V');
        for (let x = 0; x <= 7; x++) both(x, 8, (x === 0 || x === 7) ? 'V' : 'W');
        for (let x = 1; x <= 6; x++) both(x, 9, (x === 1 || x === 6) ? 'v' : 'V');
      } else if (wg === 2) {
        for (let x = 1; x <= 6; x++) both(x, 8, (x === 1 || x === 6) ? 'V' : 'W');
        for (let x = 0; x <= 7; x++) both(x, 9, (x === 0 || x === 7) ? 'V' : 'W');
        for (let x = 1; x <= 6; x++) both(x, 10, (x === 1 || x === 6) ? 'v' : 'V');
      } else {
        for (let x = 2; x <= 8; x++) both(x, 9, 'V');
        for (let x = 1; x <= 7; x++) both(x, 10, (x === 1 || x === 7) ? 'V' : 'W');
        for (let x = 2; x <= 7; x++) both(x, 11, 'v');
      }
    }
    const legLag = [0, -1, 0, 1][wg];
    if (legLag !== 0 && p !== 'lift' && p !== 'groomAnt') {
      both(3, 22, '.'); both(4, 22, '.'); both(6, 23, '.'); both(7, 23, '.');
      both(3 + legLag, 22, 'k'); both(4 + legLag, 22, 'k'); both(6 + legLag, 23, 'k'); both(7 + legLag, 23, 'k');
    }
    if (tr && p !== 'bite') { at(12, 24, '.'); at(12, 25, '.'); at(12 - tr, 24, 'N'); at(12 - tr, 25, 'r'); }
    // pumping the dumbbell / grooming antennae: front legs lift cleanly (6 legs total!)
    if (p === 'lift') { for (const [x, y] of [[6, 12], [7, 12], [5, 13], [4, 14], [3, 15], [2, 16], [2, 17], [1, 18], [0, 19], [1, 19]]) both(x, y, '.'); for (const [x, y] of [[7, 11], [6, 10], [5, 9], [5, 8], [4, 7], [4, 6]]) both(x, y, 'l'); both(4, 5, 'k'); both(3, 5, 'k'); }
    if (p === 'checkup') { at(4, 14, 'w'); at(3, 14, 'k'); at(3, 15, 'w'); at(4, 15, 'n'); }
    if (p === 'groomAnt') {
      for (const [x, y] of [[6, 12], [7, 12], [5, 13], [4, 14], [3, 15], [2, 16], [2, 17], [1, 18], [0, 19], [1, 19]]) both(x, y, '.');
      for (const [x, y] of [[8, 10], [7, 9], [6, 8], [6, 6], [5, 4], [5, 2], [6, 3]]) both(x, y, 'l');
    }
    if (p === 'buzzShake') { const wy = wg === 1 ? 7 : wg === 2 ? 9 : 10; both(0, wy, 'V'); both(0, wy + 1, 'v'); }
    if (p === 'bite') { for (const y in QBODY) if (+y >= 10) at(12, +y, QBODY[y]); for (const [x, y] of [[13, 10], [14, 11], [15, 12], [16, 13], [17, 13], [18, 13]]) at(x, y, 'n'); at(19, 13, 'r'); }
    // well fed: widen body cleanly without splitting pupils/eyelids; keep symmetric alignment
    if (fz) {
      const n = Math.round(fz * 4), lw = n - (n >> 1), rw = n >> 1;
      g.forEach((r, y) => {
        if (y >= 4 && y <= 7) {
          for (let i = 0; i < lw; i++) r.splice(8, 0, 'o');
          for (let i = 0; i < rw; i++) r.splice(17 + lw, 0, 'o');
          return;
        }
        const c = r[12], fill = y <= 2 ? '.' : y === 9 ? 'n' : 'nNpr'.includes(c) ? (QBODY[y] || 'b') : c;
        r.splice(13, 0, ...Array(rw).fill(fill)); r.splice(12, 0, ...Array(lw).fill(fill));
      });
    }
    const w = g[0].length, h = g.length, cv = PX.canvas(w, h), x = cv.getContext('2d');
    g.forEach((r, y) => r.forEach((c, i) => { if (QC[c]) { x.fillStyle = QC[c]; x.fillRect(i, y, 1, 1); } }));
    const m = Math.floor(w / 2), e = { cv, w, h, ox: m, oy: h - 1, key, head: [m, 1], mouth: [m, 9], sting: [m, 13], fly: 1, small: 1 };
    cache.set(key, e); while (cache.size > MAXC) cache.delete(cache.keys().next().value); return e;
  }
  function mosq(o = {}) {
    const p = o.pose || 'idle', fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    if (!(o.k > 1)) return mosqPx(o, p, f, fatQ(o));
    const fz = fatQ(o), eyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' ? 'happy' : 'open');
    const key = 'mosq|' + p + '|' + fr + '|' + eyes + '|' + (o.look ? o.look.join(',') : '') + '|' + fz, wx = 3 * fz, lgx = 2 * fz, kb = 1 + 0.7 * fz;
    const wgY = [14, 18, 22, 18][fr], wgTipY = [8.5, 15, 22, 15][fr];
    return get(key, 48, 50, 24, 49, (a) => {
      const br = a.mat('mosqFur', '#8f5b30', 1), hd = a.mat('mosqHead', '#9e6a3a', 1), or = a.mat('mosqChest', '#ec7a2a', 1), bk = a.mat('mosqBlack', '#1f1c22'), wg = a.mat('mosqWing', '#efe2c0'), wh = a.mat('mosqEye', '#f7f3ea'), pr = a.mat('mosqNose', '#f2dcaa');
      // 4-phase wings
      a.tube([[19 - wx, 22, 1.3], [12 - wx, wgY, 4.4], [5.5 - wx, wgTipY, 2.2]], K.EAR, wg);
      a.tube([[29 + wx, 22, 1.3], [36 + wx, wgY, 4.4], [42.5 + wx, wgTipY, 2.2]], K.EAR, wg);
      // legs: black ropes with knots
      const legs = p === 'lift' ? [[[19, 25], [12, 21], [10, 16]], [[19, 27], [11, 29], [9, 35]], [[20, 29], [15, 35], [14, 41]]] : [[[19, 25], [12, 27], [9, 33]], [[19, 27], [13, 32], [12, 39]], [[20, 29], [17, 36], [17, 43]]];
      for (const L of legs) for (const sd of [1, -1]) { const P = L.map(([x, y]) => [sd > 0 ? x - lgx : 48 - x + lgx, y, 0.6]); a.tube(P, K.LEG, bk); const e = P[P.length - 1]; a.ell(e[0], e[1] + 0.5, 1.1, 1.1, K.FOOT, bk); }
      a.tube([[24, 28, 4.7 * kb], [24.4, 35, 4.3 * kb], [25, 41, 2.6 * (1 + 0.6 * fz)], [25.6, 45, 1.2 * (1 + 0.4 * fz)]], K.BODY, br);
      a.ell(24, 24, 5.8 + 2 * fz, 4.8 + 0.6 * fz, K.BELLY, or, { sp: { n: 16, a: 0.5, seed: 9 } });
      a.tube([[21, 8, 1.4], [17.5, 3.5, 1.4], [15.5, 1.6, 1.2]], K.ACC, bk); a.tube([[27, 8, 1.4], [30.5, 3.5, 1.4], [32.5, 1.6, 1.2]], K.ACC, bk);
      a.ell(24, 14, 7.6, 6.8, K.HEAD, hd);
      a.ell(20, 12.5, 3.8, 4.2, K.FACE, wh); a.ell(28.2, 12.3, 3.6, 4, K.FACE, wh);
      const tip = p === 'bite' ? [[24, 17.5, 1.9], [28, 23, 1.4], [34, 29, 0.8]] : [[24, 17.5, 2], [24, 31, 1.6], [24, 46, 1.15]]; // Round 9 #8: a long nose
      a.tube(tip, K.NOSE, pr);
    }, (d) => {
      const lx = o.look ? o.look[0] : 0, ly = o.look ? o.look[1] : 0, FM = bit(K.FACE);
      if (eyes === 'happy') { arc(d, 20, 13, 2.6, 1, '#1a1012', FM); arc(d, 28.2, 13, 2.5, 1, '#1a1012', FM); }
      else if (eyes === 'closed') { arc(d, 20, 13, 2.6, -1, '#1a1012', FM); arc(d, 28.2, 13, 2.5, -1, '#1a1012', FM); }
      else { for (const [x, y] of [[20 + lx, 13 + ly], [28 + lx, 13 + ly]]) { d.pxk(x - 1, y, '#141016', FM); d.pxk(x, y, '#141016', FM); d.pxk(x - 1, y + 1, '#141016', FM); d.pxk(x, y + 1, '#141016', FM); d.pxk(x - 1, y - 1, '#141016', FM); d.pxk(x, y - 1, '#2a2430', FM); } d.pxk(19 + lx, 12 + ly, '#ffffff', FM); }
      // abdomen rings
      const rw = Math.round(3 * fz), vw = Math.round(wx); for (const yy of [31, 34, 37, 40]) for (let x = 20 - rw; x <= 29 + rw; x++) d.pxk(x, yy + ((x === 20 - rw || x === 29 + rw) ? -1 : 0), '#5e3818', 1 << K.BODY);
      // wing veins
      const WG = 1 << K.EAR; line(d, 18 - vw, 20 + (fr & 1), 8 - vw, wgTipY + 2, '#cbb88e', WG); line(d, 30 + vw, 20 + (fr & 1), 40 + vw, wgTipY + 2, '#cbb88e', WG);
      // proboscis seam
      if (p !== 'bite') { for (let yy = 18; yy <= 46; yy++) d.pxk(24, yy, '#f2dcaa', 1 << K.NOSE); for (let yy = 19; yy < 39; yy += 2) d.pxk(25, yy, '#c8a474', 1 << K.NOSE); } // the lit ridge of the long nose
      if (p === 'talk' && f) { d.pxk(22, 18, '#5a2a1a', bit(K.HEAD)); d.pxk(26, 18, '#5a2a1a', bit(K.HEAD)); }
      if (p === 'sulky' || p === 'sad') { const HM = bit(K.HEAD); d.pxk(17, 9, '#1a1012', HM); d.pxk(18, 9, '#1a1012', HM); d.pxk(19, 10, '#1a1012', HM); d.pxk(30, 9, '#1a1012', HM); d.pxk(29, 9, '#1a1012', HM); d.pxk(28, 10, '#1a1012', HM); }
    }, { head: [24, 2], mouth: [24, 18], fly: 1 }, fz ? 4 : 0);
  }

  // ================= Жучок (IMG_7806/7807/7808): a beige fluffy keychain bug the size of Абибян's paw =================
  // big head with the two googly eyes in black rims (+ lashes) on top, an embroidered mouth, three stitched rolls getting smaller downwards,
  // two brown felt leaf wings behind, black cord arms with knots, cord legs with round black feet, the chain loop on top of the head.
  // o: {pose: idle|talk|happy|brush|walk|fly|hang, f, look, fat, k}; k = re-rasterized size (the card portrait), never canvas-scaled
  // in the room (k 1) he is a hand-placed pixel map — at ~18 px the shaded rasterizer turns him to mush; the card portrait (k 3) is rasterized
  // Round 8: two columns thinner (17 px, was 19), the same height.
  // Round 9 #4: ≈15 % smaller again — a 13×16 map (was 17×18), mostly narrower: the same googly eyes, a shorter body, small wings
  const ZM = ['..k.k.Y.k.k..', '..kkkg.Gkkk..', '.kwwwkYkwwwk.', '.kwkwkokwkwk.', '.kwwwkHkwwwk.', '.okkkFHFkkkO.', '.oHFFFFFFFdO.', '.oFFmFmFmfDO.',
    '..offfffddO..', 'llofffffddOll', 'lBoddDDdddObl', '.BbOfffffOBb.', '..BbOddDObB..', '..bB.OdO.Bb..', '....l...l....', '...kkk.kkk...'];
  const ZC = { o: '#7e522a', O: '#543418', H: '#fae2b8', F: '#e6c088', f: '#d2a468', d: '#ad7c46', D: '#8a5d30', w: '#f8f6f0', k: '#241c20', l: '#382c30', g: '#d8a830', G: '#9c7218', Y: '#ffe67a', B: '#a86e38', b: '#764820', m: '#6a3a20', h: '#f0d4a4', M: '#3a1810', E: '#ffffff' };
  function zhukPx(o, p, f, fz) {
    const fr = (o.f | 0) & 3; f = (fr === 1 || fr === 2) ? 1 : 0;
    const wg = o.wing !== undefined ? o.wing % 4 : (p === 'fly' && f ? 2 : 0), arm = o.arm || '';
    const zEyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' || p === 'eat' ? 'happy' : 'open');
    const key = 'zhukpx|' + p + '|' + fr + '|' + wg + '|' + arm + '|' + (o.look ? o.look.join(',') : '') + '|' + zEyes + '|' + fz;
    const hit = cache.get(key); if (hit) return hit;
    const g = ZM.map((r) => [...r]), at = (x, y, c) => { if (g[y] && x >= 0 && x < g[y].length) g[y][x] = c; }, MX = (x) => 12 - x;
    // eyes: closed eyelids have 0 white pixels; happy ^ ^; sulky brows
    const lx = o.look ? Math.sign(o.look[0]) : 0, ly = o.look && o.look[1] < 0 ? -1 : 0;
    for (const e0 of [2, 8]) {
      if (zEyes === 'closed') {
        for (let y = 2; y <= 4; y++) for (let x = e0; x < e0 + 3; x++) at(x, y, y === 3 ? 'k' : (y === 2 ? 'h' : 'F'));
      } else {
        for (let y = 2; y <= 4; y++) for (let x = e0; x < e0 + 3; x++) at(x, y, 'w');
        if (zEyes === 'happy') {
          at(e0 + 1, 2, 'k'); at(e0, 3, 'k'); at(e0 + 1, 3, 'w'); at(e0 + 2, 3, 'k');
          for (let x = e0; x < e0 + 3; x++) { at(x, 4, 'H'); at(x, 5, 'H'); }
        } else if (zEyes === 'half') {
          for (let x = e0; x < e0 + 3; x++) at(x, 2, 'k'); at(e0 + 1 + lx, 3, 'k');
        } else {
          at(e0 + 1 + lx, 3 + ly, 'k'); at(e0 + (lx > 0 ? 1 : 2), 2, 'E');
        }
      }
    }
    if (p === 'sulky' || p === 'sad') {
      at(2, 1, 'k'); at(3, 2, 'k'); at(4, 2, 'k');
      at(10, 1, 'k'); at(9, 2, 'k'); at(8, 2, 'k');
      at(5, 7, 'm'); at(6, 6, 'm'); at(7, 7, 'm');
    }
    // mouth: stitched; open while talking; a smile when happy/eating
    if (p === 'talk' && f) { for (let x = 5; x <= 7; x++) at(x, 7, 'M'); at(6, 8, 'M'); }
    else if (p === 'happy' || p === 'eat') { at(4, 6, 'm'); at(8, 6, 'm'); at(4, 7, 'F'); at(8, 7, 'F'); for (let x = 5; x <= 7; x++) at(x, 7, 'm'); }
    // 4-phase wing flutter BEFORE arms so flapping wings never sever arms
    if (wg > 0) for (const sd of [-1, 1]) {
      const X = (x) => (sd < 0 ? x : MX(x));
      for (const [x, y] of [[1, 10], [1, 11], [2, 11], [1, 12], [2, 12], [3, 12], [2, 13], [3, 13]]) at(X(x), y, y === 10 && x === 1 ? 'o' : '.');
      if (wg === 1) { for (const [x, y] of [[0, 9], [1, 9], [1, 10]]) at(X(x), y, 'B'); }
      else if (wg === 2) { for (const [x, y] of [[0, 8], [1, 8], [0, 7]]) at(X(x), y, 'B'); }
      else { for (const [x, y] of [[0, 10], [1, 10], [1, 11]]) at(X(x), y, 'B'); }
    }
    // arms: drawn AFTER wings so arms remain intact
    const armUp = (sd) => arm === 'both' || (arm === 'waveL' && sd < 0) || (arm === 'waveR' && sd > 0) || p === 'happy' || p === 'spinHop' || p === 'hover' || (p === 'brush' && (sd < 0) === !f) || (p === 'fly' && f);
    if (p === 'eat' || arm === 'cling' || p === 'scheme' || p === 'sulky' || p === 'sad') {
      for (const sd of [-1, 1]) {
        const X = (x) => (sd < 0 ? x : MX(x)); at(X(0), 9, '.'); at(X(0), 10, '.');
        for (const [x, y] of [[2, 10], [3, 10], [4, 9]]) at(X(x), y, 'k');
      }
    } else {
      for (const sd of [-1, 1]) if (armUp(sd)) {
        const X = (x) => (sd < 0 ? x : MX(x)); at(X(0), 9, '.'); at(X(0), 10, '.'); at(X(1), 9, '.');
        for (const [x, y] of [[1, 9], [0, 8], [0, 7], [0, 6], [0, 5]]) at(X(x), y, 'k');
      }
    }
    // walking: 4-phase foot cycle (left up -> planted -> right up -> planted) + antennae/arm bounce
    if (p === 'walk' && (fr === 0 || fr === 2)) {
      const sd = fr === 0 ? -1 : 1, X = (x) => (sd < 0 ? x : MX(x));
      for (const x of [3, 4, 5]) { at(X(x), 15, '.'); at(X(x), 14, 'k'); }
      if (!armUp(sd)) { at(X(0), 9, '.'); at(X(0), 8, 'l'); }
    }
    if (p === 'walk' || p === 'happy' || p === 'fly' || p === 'spinHop') {
      const ab = [0, 1, 0, -1][fr];
      if (ab !== 0) { at(2, 0, '.'); at(10, 0, '.'); at(2 + ab, 0, 'k'); at(10 - ab, 0, 'k'); }
    }
    // well fed: widen center cleanly and keep keychain ring intact & centered
    if (fz) {
      const n = Math.round(fz * 2);
      g.forEach((r, y) => { for (let i = 0; i < n; i++) r.splice(6, 0, y <= 1 || y >= 14 ? '.' : r[6]); });
      const nw = g[0].length, mid = Math.floor(nw / 2);
      for (let x = 4; x < nw - 4; x++) {
        if (g[0][x] === 'Y') g[0][x] = '.';
        if (g[1][x] === 'g' || g[1][x] === 'G') g[1][x] = '.';
      }
      g[0][mid] = 'Y';
      if (g[1][mid - 1] !== 'k') g[1][mid - 1] = 'g';
      g[1][mid] = '.';
      if (g[1][mid + 1] !== 'k') g[1][mid + 1] = 'G';
      if (g[2][mid] !== 'k') g[2][mid] = 'Y';
    }
    const w = g[0].length, h = g.length, cv = PX.canvas(w, h), x = cv.getContext('2d');
    g.forEach((r, y) => r.forEach((c, i) => { if (ZC[c]) { x.fillStyle = ZC[c]; x.fillRect(i, y, 1, 1); } }));
    const e = { cv, w, h, ox: Math.floor(w / 2), oy: h - 1, key, head: [Math.floor(w / 2), 1], mouth: [Math.floor(w / 2), 7], small: 1 };
    cache.set(key, e); while (cache.size > MAXC) cache.delete(cache.keys().next().value); return e;
  }
  function zhuk(o = {}) {
    const p = o.pose || 'idle', fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0, k = o.k || 1, fz = fatQ(o);
    if (k === 1) return zhukPx(o, p, f, fz);
    const zEyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' ? 'happy' : 'open');
    const key = 'zhuk|' + p + '|' + fr + '|' + (o.look ? o.look.join(',') : '') + '|' + zEyes + '|' + fz + '|' + k, wx = 1.6 * fz;
    const W = 24, H = 24, X = 12;
    return get(key, W * k, H * k, X * k, H * k - 1, (a) => {
      const fur = a.matR('zhukFurR', ['#5a3a1e', '#8a6238', '#b48450', '#d8ae74', '#e4be86', '#f0d4a4'], 1), fur2 = a.matR('zhukRollR', ['#5a3a1e', '#7a5430', '#a87a48', '#cca06a', '#d8ae74', '#e6c290'], 1), felt = a.matR('zhukFeltR', ['#3a2010', '#5a3418', '#6e4420', '#8a5428', '#9a6430', '#b07840'], 4), bk = a.mat('zhukCord', '#1d1b20'), wh = a.mat('zhukEye', '#f7f4ec');
      const E = (x, y, rx, ry, kind, m, op) => a.ell(x * k, y * k, rx * k, ry * k, kind, m, op), T = (pts, kind, m) => a.tube(pts.map(([x, y, r]) => [x * k, y * k, r * k]), kind, m);
      // felt wings (4-phase flutter when flying / happy)
      const wPh = (p === 'fly' || p === 'happy') ? fr : 0;
      for (const sd of [-1, 1]) {
        const mx = (x) => X + sd * (x - X);
        const wPts = wPh === 0 ? [[mx(10), 11.4, 0.8], [mx(7.4 - wx), 14.4, 2.3], [mx(7.8 - wx), 18.4, 0.8]]
          : wPh === 1 ? [[mx(10.1), 11.2, 0.8], [mx(6.6 - wx), 11.4, 2.2], [mx(4.6 - wx), 13.0, 0.8]]
          : wPh === 2 ? [[mx(10.2), 11, 0.8], [mx(6.2 - wx), 8.6, 2.2], [mx(3.2 - wx), 8.8, 0.8]]
          : [[mx(10.1), 11.2, 0.8], [mx(6.8 - wx), 11.8, 2.2], [mx(5.0 - wx), 14.2, 0.8]];
        T(wPts, K.EAR, felt);
      }
      // cord legs + round feet (4-phase step)
      const lg = p === 'walk' ? [[-0.9, 0], [-0.3, 0], [0, -0.9], [0, -0.3]][fr] : [0, 0];
      for (const [sd, i] of [[-1, 0], [1, 1]]) { const x0 = X + sd * 1.5, x1 = X + sd * 1.9, y1 = 20.3 + lg[i]; T([[x0, 17.6, 0.45], [x1, y1, 0.45]], K.LEG, bk); E(x1 + sd * 0.3, y1 + 1, 1.3, 0.9, K.FOOT, bk); }
      // cord arms with knotted ends
      for (const sd of [-1, 1]) {
        const up = p === 'happy' || (p === 'brush' && (sd < 0) === !f) || (p === 'fly' && f);
        const ax = X + sd * (7.6 + wx), ay = up ? 8.6 : p === 'hang' ? 14.2 : 12.8;
        T([[X + sd * (4.2 + wx), 12.2, 0.45], [ax, ay, 0.45]], K.ARM, bk); E(ax + sd * 0.2, ay, 0.9, 0.9, K.HAND, bk);
      }
      // three stitched rolls (lowest first: each one tucks under the one above), then the big head
      E(X, 16.7, 3.1 + wx * 0.6, 1.7, K.BODY, fur2); E(X, 14.6, 4 + wx * 0.8, 2, K.BODY, fur2); E(X, 12.3, 4.6 + wx, 2.2, K.BELLY, fur2);
      E(X, 7.7, 5.4 + wx * 0.7, 4.8, K.HEAD, fur);
      // the googly eyes stick up over the head: black rims, white
      for (const sd of [-1, 1]) { E(X + sd * 2.5, 4.3, 2.4, 2.3, K.ACC, bk, { edge: 0 }); E(X + sd * 2.5, 4.3, 1.5, 1.45, K.FACE, wh, { edge: 0 }); }
    }, (d) => {
      const B = '#141216', px = (x, y, c, m) => { for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) m ? d.pxk(x * k + u, y * k + v, c, m) : d.px(x * k + u, y * k + v, c); };
      const FM = bit(K.FACE), lx = o.look ? Math.max(-1, Math.min(1, o.look[0])) : 0, ly = o.look ? Math.max(-1, Math.min(0, o.look[1])) : 0;
      // pupils (or happy ^ ^ / closed sleeping lids); lashes on top of each rim
      for (const sd of [-1, 1]) {
        const cx = X + sd * 2.5 - 0.5;
        if (zEyes === 'happy') { px(Math.round(cx - 1), 4, B, FM); px(Math.round(cx), 3, B, FM); px(Math.round(cx + 1), 4, B, FM); }
        else if (zEyes === 'closed') { px(Math.round(cx - 1), 4, B, FM); px(Math.round(cx), 4, B, FM); px(Math.round(cx + 1), 4, B, FM); }
        else { px(Math.round(cx + lx * 0.6), Math.round(4 + ly * 0.6), B, FM); if (k > 1) d.pxk(Math.round(cx + lx * 0.6) * k, Math.round(4 + ly * 0.6) * k, '#ffffff', FM); }
        for (const q of [-1, 0, 1]) px(Math.round(cx + q * 1.2), q ? 1 : 0, B);
      }
      if (p === 'sulky' || p === 'sad') { px(X - 4, 2, B); px(X - 3, 3, B); px(X + 3, 2, B); px(X + 2, 3, B); }
      // the embroidered mouth (stitches), open while he talks
      const HM = bit(K.HEAD);
      if (p === 'talk' && f) { px(X - 1, 9, '#5a2a1a', HM); px(X, 9, '#5a2a1a', HM); px(X - 1, 10, '#3a1810', HM); px(X, 10, '#3a1810', HM); }
      else if (p === 'happy') { px(X - 2, 9, '#6a4024', HM); px(X - 1, 10, '#6a4024', HM); px(X, 10, '#6a4024', HM); px(X + 1, 9, '#6a4024', HM); }
      else { px(X - 2, 9, '#6a4024', HM); px(X, 9, '#6a4024', HM); px(X + 1, 9, '#7a5030', HM); }
      // stitches along the rolls
      const RM = bit(K.BODY, K.BELLY); for (const [y, w] of [[13.6, 4], [15.8, 3], [17.7, 2]]) for (let x = Math.round(X - w); x < Math.round(X + w); x += 2) px(x, Math.round(y), '#a87a48', RM);
      // the chain loop on top of the head
      if (p !== 'fly') { px(X - 1, 1, '#c8a040'); px(X, 1, '#e8c860'); px(X - 1, 2, '#a88030'); px(X, 2, '#a88030'); }
    }, { head: [X * k, 2 * k], mouth: [X * k, 9 * k], small: 1 }, fz ? 2 * k : 0);
  }

  // ================= bed pillows: carrot (shy) & pepper (confident) =================
  // sq: 0 rest, 1 squashed, 2 squeezed, -1 stretched; mood: idle|shy|hide|sleep|wink|proud
  function carrot(o = {}) {
    const sq = o.sq || 0, m = o.mood || 'idle', lean = o.lie ? 1 : 0, fr = (o.f | 0) & 3, bl = o.blink ? 1 : 0, k = o.k || 1; // k: re-rasterized size (never canvas-scaled)
    const key = 'carrot|' + sq + '|' + m + '|' + lean + '|' + fr + '|' + bl + '|' + k;
    const H0 = 66, W = Math.ceil((lean ? 74 : 30) * k), H = Math.ceil((lean ? 34 : H0) * k);
    const ky = 1 - 0.07 * sq, kx = 1 + 0.06 * sq; // squash keeps volume-ish
    // standing: tip at the bottom; lying (hugged in bed): transposed, leaves left, tip right
    const T = lean ? (x, y) => [y + 3.5, x + 4] : (x, y) => [x + 2, y];
    const BX = 13, BY = H0 - 1; const P = (x, y) => { const q = T(BX + (x - BX) * kx, BY - (BY - y) * ky); return [q[0] * k, q[1] * k]; };
    return get(key, W, H, Math.round((lean ? 28 : 15) * k), H - 1, (a) => {
      const og = a.mat('carrotOr', '#f08b3a'), lf = a.mat('carrotLeaf', '#62c871');
      const leafT = m === 'hide' ? [[[14, 22], [6, 26], [2, 34]], [[13, 21], [9, 28], [8, 37]], [[13, 21], [17, 28], [18, 36]], [[12, 22], [20, 26], [24, 32]]]
        : [[[11, 21], [5, 14], [1, 9]], [[12, 20], [9, 10], [8, 2]], [[14, 20], [16, 10], [18, 3]], [[15, 21], [21, 14], [25, 10]]];
      const wob = m === 'shy' ? [0, 1.3, 0, -1.3][fr] : 0;
      const leaves = () => leafT.forEach((L, i) => {
        const pts = L.map(([x, y], j) => { const q = P(x + (j ? wob * (i % 2 ? 1 : -1) : 0), y); return [q[0], q[1], (j === 0 ? 2.1 : j === 1 ? 1.8 : 1.4) * k]; });
        a.tube(pts, K.EAR, lf);
        const e = pts[2], mid = pts[1], sgn = i < 2 ? -1 : 1;
        const eOff = lean ? [1.5 * k, sgn * k] : [sgn * k, 1.5 * k], mOff = lean ? [-k, sgn * 1.6 * k] : [sgn * 1.6 * k, -k];
        a.ell(e[0] + eOff[0], e[1] + eOff[1], 1.2 * k, 1.2 * k, K.EAR, lf); a.ell(mid[0] + mOff[0], mid[1] + mOff[1], 1.1 * k, 1.1 * k, K.EAR, lf);
      });
      if (m !== 'hide') leaves();
      const pts = [[13, 25, 8.4], [13.2, 38, 7.6], [13.4, 50, 5.4], [13.6, 59, 2.6], [13.6, 63.5, 1]].map(([x, y, r]) => { const q = P(x, y); return [q[0], q[1], r * (lean ? 1 : kx) * k]; });
      a.tube(pts, K.BODY, og);
      if (m === 'hide') leaves();
    }, (d) => {
      const BD = 1 << K.BODY, E = '#1a0e0a', bs = Math.max(1, Math.round(k));
      const at = (x, y, c, s = bs) => { const q = P(x, y), x0 = Math.round(q[0] - (s - 1) / 2), y0 = Math.round(q[1] - (s - 1) / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) d.pxk(x0 + i, y0 + j, c, BD); };
      // soft vertical pile lines (velour): thin streaks along the body
      for (let y = 32; y < 60; y += 5) for (let u = 0; u < 2; u += 1 / k) { at(9, y + u, '#d8722a', 1); at(17, y + 2 + u, '#f6a056', 1); }
      if (m === 'hide') return;
      if (m === 'shy' || m === 'sleep' || (m === 'idle' && bl)) { for (const ex of [10, 16]) { at(ex - 1, 35, E); at(ex, 35.6, E); at(ex + 1, 35, E); } }
      else { for (const ex of [10, 16]) { at(ex, 34, E); at(ex, 35, E); if (k >= 1.5) at(ex - 0.2, 33.7, '#ffffff', 1); } if (k < 1.5) at(10, 33.6, '#5a3020'); }
      // smile
      if (m === 'shy') { at(12, 39.5, E); at(13, 40, E); at(14, 39.5, E); } else if (m !== 'sleep') { at(10, 38.4, E); at(11, 39.4, E); at(12, 39.8, E); at(13, 39.8, E); at(14, 39.8, E); at(15, 39.4, E); at(16, 38.4, E); }
      else { at(12, 39.2, E); at(13, 39.2, E); at(14, 39.2, E); }
      if (m === 'shy' || o.blush) {
        const bHi = m === 'shy' && (fr === 1 || fr === 3) ? '#ff8090' : '#f2687a';
        at(7.5, 37.5, bHi); at(8.5, 37.5, '#f58a96'); at(18, 37.5, bHi); at(19, 37.5, '#f58a96');
      }
    }, { head: [13, 2] });
  }
  function pepper(o = {}) {
    const sq = o.sq || 0, m = o.mood || 'idle', f = o.f ? 1 : 0, blk = o.blink ? 1 : 0, k = o.k || 1, lean = o.lie ? 1 : 0;
    const key = 'pepper|' + sq + '|' + m + '|' + f + '|' + blk + '|' + k + '|' + lean;
    const W = Math.ceil((lean ? 74 : 32) * k), H = Math.ceil((lean ? 34 : 66) * k), ky = 1 - 0.07 * sq, kx = 1 + 0.06 * sq, BX = 14, BY = 65;
    // lying on the bed (like the carrot): transposed — stem/face toward the headboard (left), tip curls down at the right
    const T = lean ? (x, y) => [y + 2, x + 3] : (x, y) => [x + 1, y];
    const P = (x, y) => { const q = T(BX + (x - BX) * kx, BY - (BY - y) * ky); return [q[0] * k, q[1] * k]; };
    return get(key, W, H, Math.round((lean ? 28 : 15) * k), H - 1, (a) => {
      const rd = a.mat('pepperRed', '#d22a22'), gr = a.mat('pepperGreen', '#6fd08e'), st = a.mat('pepperStem', '#4fae62');
      const body = [[14, 22, 8.2], [13.6, 34, 8], [14.4, 46, 6.2], [17, 55, 3.6], [21.5, 61, 1.8], [24.5, 63, 1]].map(([x, y, r]) => { const q = P(x, y); return [q[0], q[1], r * kx * k]; });
      a.tube(body, K.BODY, rd);
      // calyx: five soft lobes + curly stem
      const c = P(14, 16.5), E2 = (dx, dy, rx, ry) => (lean ? [c[0] + dy * k, c[1] + dx * k, ry * k, rx * k] : [c[0] + dx * k, c[1] + dy * k, rx * k, ry * k]); // lobe offsets/radii follow the lying transpose
      [[-7, 1.5, 3.6, 2.6], [-3.6, -0.6, 3.4, 2.8], [0, -1.2, 3.4, 2.9], [3.6, -0.6, 3.4, 2.8], [7, 1.5, 3.6, 2.6]].forEach(([dx, dy, rx, ry]) => { const [x, y, ex, ey] = E2(dx, dy + 1.5, rx, ry); a.ell(x, y, ex, ey, K.HEAD, gr); });
      a.ellU([E2(0, 2.6, 8.4, 2.6)], K.HEAD, gr);
      a.tube([[14, 13, 1.7], [15, 8, 1.5], [18, 4.5, 1.3], [21, 5, 1.1]].map(([x, y, r]) => { const q = P(x, y); return [q[0], q[1], r * k]; }), K.ACC, st);
    }, (d) => {
      const BD = 1 << K.BODY, E = '#1a0808', bs = Math.max(1, Math.round(k));
      const at = (x, y, c, s = bs) => { const q = P(x, y), x0 = Math.round(q[0] - (s - 1) / 2), y0 = Math.round(q[1] - (s - 1) / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) d.pxk(x0 + i, y0 + j, c, BD); };
      // satin highlight streak along the body
      if (k < 1.5) for (let y = 26; y < 48; y += 3) { if (m === 'sleep' && y === 29) continue; at(9, y, '#f0645a'); } else for (let y = 26; y < 48; y += 1 / k) { at(9, y, '#f0645a', 2); if (y > 29 && y < 44) at(9.8, y, '#f68a80', 1); }
      // eyes: small ovals; wink = closed right eye; blink/sleep = both closed
      const pSleep = m === 'sleep' || blk;
      if (!pSleep) { at(10, 30, E); at(10, 31, E); if (k < 1.5) at(10, 29.2, '#4a1010'); }
      if (m === 'wink' && !blk) { at(16, 30.6, E); at(17, 30, E); at(15, 30, E); } else if (pSleep) { at(15, 30.6, E); at(16, 30.9, E); at(17, 30.6, E); } else { at(16, 30, E); at(16, 31, E); if (k < 1.5) at(16, 29.2, '#4a1010'); else at(15.8, 29.7, '#ffffff', 1); }
      if (k >= 1.5 && !pSleep) at(9.8, 29.7, '#ffffff', 1);
      if (pSleep) { at(9, 30.6, E); at(10, 30.9, E); at(11, 30.6, E); }
      // confident brows
      const by = m === 'proud' || m === 'wink' ? 26.6 : 27.4; at(9, by + 0.5, E); at(10, by, E); at(11, by, E); at(15, by, E); at(16, by, E); at(17, by - 0.6, E);
      // little "<" nose and a smirk + cheek lines (embroidered, like the real pillow)
      at(13, 32.5, E); at(12.4, 33.5, E); at(13, 34.4, E);
      if (m === 'sleep') { at(12, 37, E); at(13, 37, E); at(14, 37, E); }
      else { at(10, 36.4, E); at(11, 37.2, E); at(12, 37.6, E); at(13, 37.6, E); at(14, 37.4, E); at(15, 36.8, E); at(16, 36, E); at(17, 35.2, E); }
      at(7.6, 34.5, E); at(7.4, 35.8, E); at(19.6, 33.8, E); at(19.8, 35.2, E);
    }, { head: [14, 2] });
  }
  const BY = { pusya, monty, mosq, zhuk, carrot, pepper };
  function sprite(id, o) { return BY[id](o || {}); }
  // big portrait for cards (integer nearest-neighbour scale matching exact in-room sprite + fat)
  const pcache = new Map();
  function portrait(id, opts) {
    const fat = (opts && opts.fat !== undefined) ? opts.fat : (typeof GAME !== 'undefined' && GAME.S && GAME.S.friends && GAME.S.friends[id] ? (GAME.S.friends[id].fat || 0) : 0);
    const fz = fatQ({ fat });
    const pk = id + '|' + fz;
    if (pcache.has(pk)) return pcache.get(pk);
    const e = sprite(id, { pose: 'idle', f: 0, breath: 0, wing: 0, k: 1, fat });
    let x0 = e.w, y0 = e.h, x1 = -1, y1 = -1;
    if (e._obb) {
      x0 = e._obb[0]; y0 = e._obb[1]; x1 = e._obb[2] - 1; y1 = e._obb[3] - 1;
    } else {
      const d = e.cv.getContext('2d').getImageData(0, 0, e.w, e.h).data;
      for (let y = 0; y < e.h; y++) for (let x = 0; x < e.w; x++) {
        if (d[(y * e.w + x) * 4 + 3] > 0) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < x0 || y1 < y0) { x0 = 0; y0 = 0; x1 = e.w - 1; y1 = e.h - 1; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const scale = id === 'zhuk' ? 5 : id === 'mosq' ? 4 : id === 'pusya' ? 3 : 2;
    const pad = (id === 'zhuk' ? 1 : 2) * scale;
    const c = PX.canvas(bw * scale + pad * 2, bh * scale + pad * 2), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(e.cv, x0, y0, bw, bh, pad, pad, bw * scale, bh * scale);
    const url = c.toDataURL();
    pcache.set(pk, url);
    if (pcache.size > 48) pcache.delete(pcache.keys().next().value);
    return url;
  }
  // alpha-mask hit test in sprite-local pixels, with a little finger padding
  function hit(e, lx, ly, pad = 0) {
    if (!e) return false; if (!e.mask) { const d = e.cv.getContext('2d').getImageData(0, 0, e.w, e.h).data, m = new Uint8Array(e.w * e.h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 0 ? 1 : 0; e.mask = m; }
    const x0 = Math.floor(lx), y0 = Math.floor(ly);
    for (let dy = -pad; dy <= pad; dy++) for (let dx = -pad; dx <= pad; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < e.w && y < e.h && e.mask[y * e.w + x]) return true; }
    return false;
  }
  return { sprite, portrait, hit, clear() { cache.clear(); pcache.clear(); } };
})();
