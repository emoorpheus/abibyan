'use strict';
// ===== Friends & bed pillows: procedural pixel-art sprites (from the owner's photos) =====
// Same shaded rasterizer as the monkey (MONKEY.sprite): light from top-left, colour outline = darkest ramp step.
const FART = (() => {
  const K = MONKEY.K, cache = new Map();
  const MAXC = 720;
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
    const m = Object.assign({}, meta || {}); for (const k of ['head', 'mouth', 'grip', 'eyeL', 'eyeR']) if (m[k]) m[k] = [R((m[k][0] + pad) * sc), R(m[k][1] * sc)];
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
    const startled = o.eyes === 'startled';
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dd = Math.hypot(dx / r, dy / (r * 1.04)); if (dd > 1) continue;
      const lid = startled ? -r * 0.95 : (-r * 0.16 + side * dx * 0.2 + (o.lid || 0) * r); // droopy upper lid, lower on the outer side: gentle sad-kind look
      if (dy < lid - 0.5) continue; // fur stays above the lid
      let c = dy < lid + 0.6 ? '#0a090c' : dd > 0.8 ? '#7a5a08' : dy > r * 0.3 ? '#ffe36a' : dy > -r * 0.1 ? '#f5c51e' : '#d9a412';
      if (Math.hypot(dx - lx, (dy - 0.6 - ly) * 0.9) < r * (startled ? 0.34 : 0.5) && dy >= lid + 0.6) c = '#120d08';
      d.pxk(x, y, c, FM);
    }
    d.pxk(Math.round(cx - r * 0.35 + lx), Math.round(cy - r * 0.05 + ly), '#ffffff', FM);
    d.pxk(Math.round(cx - r * 0.35 + lx) + 1, Math.round(cy - r * 0.05 + ly), '#fff6d0', FM);
  }
  function pusya(o = {}) {
    const fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    const br = o.breath !== undefined ? [0, 0.3, 0.6, 0.3][o.breath & 3] : 0;
    const p = o.pose || 'idle', hold = !!(o.hold || p === 'eat'), chew = p === 'eat' && (fr & 1), chewY = chew ? -1.2 : 0;
    const startled = p === 'startled';
    const tail = o.tail !== undefined ? o.tail : ((p === 'idle' || p === 'happy') ? fr : startled ? 5 : 0);
    const ear = (o.ear !== undefined && o.ear !== 0) ? o.ear : (p === 'sniff' ? [0, 1, 0, -1][fr] : startled ? 1 : (p === 'idle' || p === 'happy') && fr === 2 ? 1 : (p === 'sulky' || p === 'sad' ? -2 : 0));
    const kn = o.knead !== undefined ? o.knead : fr;
    const st = o.stretch !== undefined ? o.stretch : (p === 'arch' ? 1.4 : startled ? 1.8 : 0);
    const walkDip = p === 'walk' ? [0, 0.5, 0, 0.5][fr] : 0;
    const groomDip = p === 'groom' ? [0, 0.6, 1.0, 0.4][fr] : 0;
    const b = (o.breath !== undefined ? br : ((p === 'idle' || p === 'talk') ? [0, 0.3, 0.6, 0.3][fr] : p === 'sniff' ? [0, -0.5, -0.9, -0.4][fr] : 0)) + walkDip + groomDip - st * 0.7;
    const lid = o.lid !== undefined ? o.lid : (startled ? -0.35 : (p === 'sulky' || p === 'sad') ? 0.35 : 0);
    const frK = (p === 'walk' || p === 'groom' || p === 'sniff' || p === 'talk' || hold) ? fr : 0;
    const knK = p === 'knead' ? kn : 0;
    const lookK = o.look ? o.look.map(Math.sign).join(',') : '';
    const fz = fatQ(o), key = 'pusya2|' + p + (hold ? '|h' : '') + '|' + frK + '|' + (o.breath | 0) + '|' + tail + '|' + ear + '|' + knK + '|' + st + '|' + lid + '|' + (o.eyes || '') + '|' + lookK + '|' + (o.mouth || '') + '|' + (o.blush ? 1 : 0) + '|' + fz;
    const lx = 3.0 * fz, tx = 3.4 * fz, tagX = p === 'walk' ? [0, 0.6, 0, -0.6][fr] : 0;
    const eyeY = 12.7 + b;
    return get(key, 36, 40, 18, 37, (a) => {
      const fur = a.matR('pusyaFur', CAT, 1), red = a.mat('pusyaCollar2', '#e85446'), tag = a.mat('pusyaTag2', '#ffe268');
      // tail curls up the right side (6-phase traveling wave)
      const tPh = tail * Math.PI / 3, sw1 = Math.sin(tPh) * 1.2, sw2 = Math.sin(tPh - 1.1) * 1.6;
      a.tube([[25.5 + tx, 33.2, 2.2], [30.6 + tx + sw1 * 0.5, 29.8, 2.2], [32.7 + tx + sw1, 23.8, 2.0], [31.5 + tx + sw2, 17.8, 1.9], [29.3 + tx + sw2 * 1.1, 15.3 - st * 1.1, 1.7]], K.TAIL, fur);
      const hLX = p === 'walk' ? [-1.5, 0, 1.5, 0][fr] : 0, hRX = p === 'walk' ? [1.5, 0, -1.5, 0][fr] : 0;
      const hLY = p === 'walk' ? [0, -1.5, 0, 0][fr] : 0, hRY = p === 'walk' ? [0, 0, 0, -1.5][fr] : 0;
      a.ell(10.2 - lx + hLX, 30.8 + hLY, 6.0, 5.5, K.LEG, fur); a.ell(25.8 + lx + hRX, 30.8 + hRY, 6.0, 5.5, K.LEG, fur);
      a.ellU([[18, 27.2 - 0.35 * fz - st * 0.6 - br * 0.4 + walkDip, 9.5 + 5.1 * fz, 8.6 + 1.2 * fz], [18, 22.1 - st * 0.8 - br * 0.5 + walkDip, 7.3 + 2.4 * fz, 6.0 + 0.4 * fz]], K.BODY, fur, { vb: 0.05 });
      a.tube([[11.5 - 1.7 * fz, 21.0 - st * 0.5 + walkDip, 1.5], [18, 22.6 - st * 0.5 + walkDip, 1.6], [24.5 + 1.7 * fz, 21.0 - st * 0.5 + walkDip, 1.5]], K.ACC, red);
      a.ell(18 + tagX, 24.4 - st * 0.5 + walkDip, 1.6, 1.6, K.ACC, tag);
      // front legs / paws by pose
      const dir = (o.look && o.look[0]) || 0;
      const isGroom = p === 'wash' || p === 'groom';
      let L = [[14.0 - 1.3 * fz, 23.8], [13.6 - 1.3 * fz, 33.6]], R = [[22.0 + 1.3 * fz, 23.8], [22.4 + 1.3 * fz, 33.6]];
      if (p === 'knead') {
        const lLift = [0, -4, -1.6, 0][kn % 4], rLift = [-1.6, 0, 0, -4][kn % 4];
        if (dir > 0) { L = [[14.5, 23], [24.6, 30 + lLift]]; R = [[19.5, 23], [29.8, 30 + rLift]]; }
        else if (dir < 0) { L = [[16.2, 23], [6.0, 30 + lLift]]; R = [[21.2, 23], [11.0, 30 + rLift]]; }
        else { L[1] = [14.0, 33.6 + lLift]; R[1] = [22.0, 33.6 + rLift]; }
      }
      if (isGroom) R[1] = p === 'groom' ? [[19.6, 19.6], [20.0, 18.7], [19.1, 18.3], [18.7, 19.1]][fr] : [20.0, 19.1];
      if (p === 'arch') { L[1] = [11.5, 34.8]; R[1] = [24.5, 34.8]; }
      if (startled) { L[1] = [10.5, 34.0]; R[1] = [25.5, 34.0]; }
      if (p === 'sniff') { L[1] = [13.6, 28 - f * 1.6]; R[1] = [22.4, 28 + f * 1.6]; }
      if (p === 'nuzzle') { L[1] = [14.0, 30.6]; R[1] = [22.0, 30.6]; }
      if (p === 'catch') { L[1] = [10.2, 15.3]; R[1] = [25.8, 15.3]; }
      // 4-frame contact/passing walk: fr=0 L-contact/R-push, fr=1 R-passing(y-2.5), fr=2 R-contact/L-push, fr=3 L-passing(y-2.5)
      if (p === 'walk') {
        const wLX = [1.6, 0, -1.6, 0][fr], wRX = [-1.6, 0, 1.6, 0][fr];
        const wLY = [0, 0, 0, -2.5][fr], wRY = [0, -2.5, 0, 0][fr];
        L[1] = [13.6 - 1.3 * fz + wLX, 33.6 + wLY];
        R[1] = [22.4 + 1.3 * fz + wRX, 33.6 + wRY];
      }
      if (hold) { L = [[12.8 - 1.0 * fz, 24.6], [14.0, 25.0 + chewY]]; R = [[23.2 + 1.0 * fz, 24.6], [22.0, 25.0 + chewY]]; }
      if (!hold) {
        a.tube([[L[0][0], L[0][1], 2.3], [L[1][0], L[1][1] - 0.8, 2.2]], K.ARM, fur); a.ell(L[1][0], L[1][1], 2.8, 2.1, K.HAND, fur);
        if (!isGroom) { a.tube([[R[0][0], R[0][1], 2.3], [R[1][0], R[1][1] - 0.8, 2.2]], K.ARM, fur); a.ell(R[1][0], R[1][1], 2.8, 2.1, K.HAND, fur); }
      }
      // round folded ears: flat outward on startled/arch, asymmetric single-ear flick on idle/sniff
      const flatEars = startled || p === 'arch';
      const exL = flatEars ? 7.5 : 8.5, exR = flatEars ? 28.5 : 27.5;
      const eyL = 6.5 + b + (flatEars ? 1.5 : (p === 'sulky' || p === 'sad') ? 1.2 : ear === -1 ? -1.0 : 0);
      const eyR = 6.5 + b + (flatEars ? 1.5 : (p === 'sulky' || p === 'sad') ? 1.2 : ear === 1 ? -1.0 : 0);
      a.ell(exL, eyL, 3.3, 2.8, K.EAR, fur); a.ell(exR, eyR, 3.3, 2.8, K.EAR, fur);
      a.ell(18, 12.5 + b, 11.2 + 1.0 * fz, 9.0 + 0.3 * fz, K.HEAD, fur, { sp: { n: 24, a: 0.72, seed: 5 } });
      if (hold) {
        a.tube([[L[0][0], L[0][1], 2.1], [L[1][0], L[1][1] - 0.4, 2.0]], K.ARM, fur); a.ell(L[1][0], L[1][1], 2.6, 2.0, K.HAND, fur);
        a.tube([[R[0][0], R[0][1], 2.1], [R[1][0], R[1][1] - 0.4, 2.0]], K.ARM, fur); a.ell(R[1][0], R[1][1], 2.6, 2.0, K.HAND, fur);
      } else if (isGroom) { a.tube([[R[0][0], R[0][1], 2.2], [R[1][0], R[1][1] - 0.4, 2.0]], K.ARM, fur); a.ell(R[1][0], R[1][1], 2.7, 2.0, K.HAND, fur); }
    }, (d) => {
      const y = 12.5 + b, FM = bit(K.HEAD), AC = 1 << K.ACC;
      // crisp 2x2 gold bell gleam so collar reads clearly at night
      const bxBell = Math.round(17 + tagX), byBell = Math.round(24.4 - st * 0.5 + walkDip);
      d.pxk(bxBell, byBell - 1, '#fff6c0', AC); d.pxk(bxBell + 1, byBell - 1, '#ffe268', AC);
      const eyes = o.eyes || (p === 'happy' || p === 'knead' || p === 'eat' || p === 'nuzzle' || p === 'arch' ? 'happy' : (p === 'wash' || p === 'groom' || p === 'sleep' || p === 'drowsy') ? 'closed' : p === 'dizzy' ? 'dizzy' : startled ? 'startled' : 'open');
      catEye(d, 12.5, eyeY, 4.2, -1, { eyes, look: o.look, lid }); catEye(d, 23.5, eyeY, 4.2, 1, { eyes, look: o.look, lid });
      // symmetric 3px pink nose + tiny mouth
      const ny = Math.round(y + 3.8 + (p === 'sniff' ? [0, -1, -1, 0][fr] : 0)); d.pxk(17, ny, '#f095a8', FM); d.pxk(18, ny, '#f7b3c0', FM); d.pxk(19, ny, '#f095a8', FM); d.pxk(18, ny + 1, '#c96b80', FM);
      const m = o.mouth || (p === 'talk' && f ? 'open' : startled ? 'open' : p === 'eat' ? (chew ? 'open' : 'smile') : p === 'happy' || p === 'knead' || p === 'nuzzle' ? 'smile' : p === 'sulky' || p === 'sad' ? 'frown' : '');
      if (m === 'open') { d.pxk(17, ny + 2, '#4a1a26', FM); d.pxk(18, ny + 2, '#4a1a26', FM); d.pxk(19, ny + 2, '#4a1a26', FM); d.pxk(18, ny + 3, '#c96b80', FM); }
      else if (m === 'smile') { d.pxk(16, ny + 2, '#050407', FM); d.pxk(17, ny + 3, '#050407', FM); d.pxk(19, ny + 3, '#050407', FM); d.pxk(20, ny + 2, '#050407', FM); d.pxk(18, ny + 2, '#050407', FM); }
      else if (m === 'frown') { d.pxk(16, ny + 3, '#050407', FM); d.pxk(17, ny + 2, '#050407', FM); d.pxk(18, ny + 2, '#050407', FM); d.pxk(19, ny + 2, '#050407', FM); d.pxk(20, ny + 3, '#050407', FM); }
      else { d.pxk(17, ny + 2, '#050407', FM); d.pxk(19, ny + 2, '#050407', FM); }
      if (p === 'sulky' || p === 'sad') { d.pxk(10, Math.round(y - 2.5), '#050407', FM); d.pxk(11, Math.round(y - 1.7), '#050407', FM); d.pxk(25, Math.round(y - 2.5), '#050407', FM); d.pxk(24, Math.round(y - 1.7), '#050407', FM); }
      if (o.blush || p === 'happy' || p === 'knead' || p === 'eat' || p === 'nuzzle') { for (const bx of [8, 26]) { d.pxk(bx, Math.round(y + 3.4), '#7a3a4e', FM); d.pxk(bx + 1, Math.round(y + 3.4), '#8c4458', FM); } }
      if (p === 'wash' || p === 'groom') { d.pxk(18, ny + 2, '#d0687e', FM | (1 << K.HAND)); d.pxk(19, ny + 2, '#e07f92', FM | (1 << K.HAND)); d.pxk(19, ny + 3, '#e07f92', 1 << K.HAND); d.pxk(20, ny + 3, '#d0687e', 1 << K.HAND); }
    }, { head: [18, 3], mouth: [18, 17], grip: [18, 25.0 + chewY], eyeL: [12.5, eyeY], eyeR: [23.5, eyeY] }, 2 + (fz ? 4 : 0), 1);
  }

  // ================= Крот Монти: round orange mole, white muzzle + belly, glossy black nose, buck teeth, whiskers =================
  function monty(o = {}) {
    const fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    const p = o.pose || 'idle', hold = !!(o.hold || p === 'eat'), chew = p === 'eat' && (fr & 1), chewY = chew ? -1.5 : 0;
    const br = o.breath !== undefined ? o.breath : ((p === 'idle' || p === 'talk') ? fr : 0);
    const arm = o.arm || (p === 'talk' && f ? 'wave' : '');
    const b = (p === 'sleep' || p === 'drowsy') ? (1.2 + [0, 0.4, 0.85, 0.4][fr]) : (p === 'dig' || arm === 'dig') ? [0, 1.0, -0.5, 1.0][fr] : p === 'walk' ? [-0.9, 0.3, -0.9, 0.3][fr] : p === 'peekPop' ? -0.9 : [0, 0.5, 1.0, 0.5][br % 4];
    const nose = o.nose !== undefined ? o.nose : (p === 'peekPop' ? (1 + f) : 0), eyes = o.eyes || (p === 'sad' || p === 'sleep' || p === 'drowsy' ? 'sleep' : (p === 'happy' || p === 'bellyPat') ? 'happy' : p === 'peekPop' ? 'peek' : 'squint');
    const nyOff = nose === 1 ? -0.8 : nose === 2 ? -0.4 : 0;
    const fz = fatQ(o);
    const frK = (p === 'walk' || p === 'talk' || hold || p === 'dig' || p === 'brushPaws' || p === 'clap' || p === 'bellyPat' || p === 'peekPop' || arm === 'dig' || arm === 'clap') ? fr : 0;
    const key = 'monty|' + p + (hold ? '|h' : '') + '|' + frK + '|' + br + '|' + nose + '|' + eyes + '|' + (o.blush ? 1 : 0) + '|' + (o.arm || '') + '|' + fz, ax = 4.8 * fz, fx2 = 2.4 * fz;
    const swayX = p === 'walk' ? [-1, 0, 1, 0][fr] : 0;
    const lFX = p === 'walk' ? [2.2, 0, -2.0, 0][fr] : 0, rFX = p === 'walk' ? [-2.0, 0, 2.2, 0][fr] : 0;
    const lFY = p === 'walk' ? [-2.6, -0.7, 0, 0][fr] : 0, rFY = p === 'walk' ? [0, 0, -2.6, -0.7][fr] : 0;
    const M_ = 1.2, bM = b * M_, nyM = nyOff * M_;
    return get(key, 60, 48, 30, 47, (a) => {
      const or = a.mat('montyFur', '#e08d2c', 4), wh = a.mat('montyWhite', '#f6f1e6'), bk = a.mat('montyBlack', '#1d1b20'), so = a.mat('montySole', '#f4e2b0');
      a.ell(19.2 - fx2 + lFX, 42.6 + lFY, 8.2, 4.3, K.FOOT, or); a.ell(40.8 + fx2 + rFX, 42.6 + rFY, 8.2, 4.3, K.FOOT, or);
      a.ell(19.2 - fx2 + lFX, 44.6 + lFY, 6.2, 1.9, K.FOOT, so, { edge: 0 }); a.ell(40.8 + fx2 + rFX, 44.6 + rFY, 6.2, 1.9, K.FOOT, so, { edge: 0 });
      a.ell(30 + swayX, 25.2 + bM + 1.0 * fz, 19.2 + 7.2 * fz, 18.4 + 1.4 * fz, K.BODY, or);
      a.ell(30 + swayX, 31.9 + bM + 0.7 * fz, 16.3 + 5.4 * fz, 11.5 + 1.9 * fz, K.BELLY, wh, { flat: 0.82 });
      const aL = (arm === 'L' || arm === 'both' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [-6, -3, 0, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [-4.5, -1, 1.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
      const aR = (arm === 'R' || arm === 'both' || arm === 'wave' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [0, -3, -6, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [1.5, -1, -4.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
      if (hold || arm === 'clap' || p === 'bellyPat' || p === 'sleep' || p === 'drowsy' || p === 'sulky' || p === 'sad') {
        const cx = (hold ? 17.5 : arm === 'clap' ? [19, 17, 15, 17][fr] : p === 'bellyPat' ? [19, 17.5, 16, 17.5][fr] : (p === 'sulky' || p === 'sad') ? 19.6 : (p === 'sleep' || p === 'drowsy') ? 16 : 17) * M_, cxR = 60 - cx;
        const py = (hold ? 23 : p === 'bellyPat' ? [24, 25, 26, 25][fr] : (p === 'sleep' || p === 'drowsy') ? 23.6 : (p === 'sulky' || p === 'sad') ? 25.6 : 23) * M_ + (hold ? chewY : 0);
        a.ell(cx + swayX, py + bM, 5.3, 4.2, K.ARM, or); a.ell(cx + 3.6 + swayX, py - 1.7 + bM, 2.9, 2.5, K.HAND, bk);
        a.ell(cxR + swayX, py + bM, 5.3, 4.2, K.ARM, or); a.ell(cxR - 3.6 + swayX, py - 1.7 + bM, 2.9, 2.5, K.HAND, bk);
      } else {
        a.ell(11.2 - ax + swayX, 27.6 + aL + bM, 5.2, 4.1, K.ARM, or); a.ell(8.2 - ax + swayX, 28.2 + aL + bM, 2.5, 2.3, K.HAND, bk);
        a.ell(48.8 + ax + swayX, 27.6 + aR + bM, 5.2, 4.1, K.ARM, or); a.ell(51.8 + ax + swayX, 28.2 + aR + bM, 2.5, 2.3, K.HAND, bk);
      }
      a.ellU([[22.3 + swayX, 21.6 + bM, 9.1, 5.6], [37.7 + swayX, 21.6 + bM, 9.1, 5.6]], K.FACE, wh);
      a.ell(30 + swayX, 15.8 + bM + nyM, 5.5 + (nose === 3 ? 0.5 : 0), 4.6, K.NOSE, bk);
    }, (d) => {
      const y = bM, sx = swayX, FM = bit(K.FACE, K.BODY, K.NOSE, K.BELLY), LN = '#2b1608';
      // crisp 1px native eyes on 60x48
      if (eyes === 'sleep' || p === 'sad') { arc(d, 21 + sx, 12.7 + y, 3.4, -1, LN, FM); arc(d, 39 + sx, 12.7 + y, 3.4, -1, LN, FM); }
      else if (eyes === 'happy') { arc(d, 21 + sx, 11.5 + y, 3.6, 1, LN, FM); arc(d, 39 + sx, 11.5 + y, 3.6, 1, LN, FM); }
      else if (eyes === 'peek') {
        arc(d, 21 + sx, 11.5 + y, 3.6, -1, LN, FM);
        const ex = 39 + sx, ey = Math.round(11.5 + y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) d.pxk(ex + dx, ey + dy, '#141216', FM);
        d.pxk(ex - 1, ey - 1, '#ffffff', FM);
      }
      else { arc(d, 21 + sx, 11.5 + y, 3.6, -1, LN, FM); arc(d, 39 + sx, 11.5 + y, 3.6, -1, LN, FM); d.pxk(17 + sx, Math.round(12.2 + y), LN, FM); d.pxk(42 + sx, Math.round(12.2 + y), LN, FM); }
      if (p === 'sulky' || p === 'sad') { line(d, 18 + sx, 8.4 + y, 23 + sx, 10.2 + y, LN, FM); line(d, 42 + sx, 8.4 + y, 37 + sx, 10.2 + y, LN, FM); }
      else if (p === 'think') { d.pxk(19 + sx, Math.round(8.4 + y), LN, FM); d.pxk(20 + sx, Math.round(7.8 + y), LN, FM); d.pxk(40 + sx, Math.round(7.8 + y), LN, FM); d.pxk(41 + sx, Math.round(8.4 + y), LN, FM); }
      // nose shine
      d.px(27 + sx, Math.round(13.2 + y + nyM), '#ffffff'); d.px(28 + sx, Math.round(13.2 + y + nyM), '#9a98a4'); d.px(27 + sx, Math.round(14.2 + y + nyM), '#6a6874');
      // single big buck tooth below muzzle gap, chomps in eat, hidden mid-mumble
      const ty = Math.round(24 + y) - (chew ? 1 : 0);
      if (!(p === 'talk' && f)) {
        for (let x = 27 + sx; x <= 32 + sx; x++) {
          d.px(x, ty - 1, '#7a6a5a');
          d.px(x, ty, '#ffffff');
          d.px(x, ty + 1, chew ? '#ede6da' : '#ffffff');
          if (!chew) d.px(x, ty + 2, '#ede6da');
          d.px(x, ty + (chew ? 2 : 3), chew ? '#5a2a1a' : '#7a6a5a');
        }
        for (let dy = 0; dy <= (chew ? 1 : 2); dy++) {
          d.px(26 + sx, ty + dy, '#7a6a5a');
          d.px(33 + sx, ty + dy, '#7a6a5a');
        }
        if (chew) { for (let x = 28 + sx; x <= 31 + sx; x++) d.px(x, ty + 3, '#5a2a1a'); }
      } else {
        for (let x = 28 + sx; x <= 31 + sx; x++) d.px(x, ty, '#5a2a1a');
        d.px(29 + sx, ty + 1, '#5a2a1a'); d.px(30 + sx, ty + 1, '#5a2a1a');
      }
      // crisp 1px warm whiskers shortened cleanly inside paws + subtle paw claw tips
      const w = (p === 'eat' ? [0, -1, 0, 1][fr] : p === 'talk' ? [0, 1, 0, -1][fr] : p === 'peekPop' ? (f ? -1 : 0) : p === 'happy' ? -2 : (p === 'sulky' || p === 'sad') ? 2 : p === 'idle' ? (nose > 0 ? -1 : br === 2 ? -0.5 : 0) : 0) * M_, W = '#3a2010';
      line(d, 13 + sx, 20.4 + y, 4.5 + sx, 18.4 + y + w, W); line(d, 13 + sx, 22.8 + y, 3.5 + sx, 23.8 + y, W); line(d, 14.4 + sx, 25.2 + y, 6.0 + sx, 29.8 + y - w * 0.5, W);
      line(d, 46 + sx, 20.4 + y, 54.5 + sx, 18.4 + y + w, W); line(d, 46 + sx, 22.8 + y, 55.5 + sx, 23.8 + y, W); line(d, 44.6 + sx, 25.2 + y, 53.0 + sx, 29.8 + y - w * 0.5, W);
      const HD = bit(K.HAND);
      if (!(hold || arm === 'clap' || p === 'bellyPat' || p === 'sleep' || p === 'drowsy' || p === 'sulky' || p === 'sad')) {
        const aL0 = (arm === 'L' || arm === 'both' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [-6, -3, 0, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [-4.5, -1, 1.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
        const aR0 = (arm === 'R' || arm === 'both' || arm === 'wave' ? -6 : (arm === 'dig' || p === 'brushPaws') ? [0, -3, -6, -3][fr] : p === 'happy' ? -5 : p === 'walk' ? [1.5, -1, -4.5, -1][fr] : p === 'peekPop' ? -3 : 0) * M_;
        d.pxk(Math.round(6.8 - ax + sx), Math.round(28.0 + aL0 + bM), '#d8c098', HD); d.pxk(Math.round(7.4 - ax + sx), Math.round(29.2 + aL0 + bM), '#d8c098', HD);
        d.pxk(Math.round(53.2 + ax + sx), Math.round(28.0 + aR0 + bM), '#d8c098', HD); d.pxk(Math.round(52.6 + ax + sx), Math.round(29.2 + aR0 + bM), '#d8c098', HD);
      }
      if (o.blush || p === 'happy' || p === 'eat' || p === 'bellyPat') { d.pxk(14 + sx, Math.round(18 + y), '#f0a0a0', FM); d.pxk(15 + sx, Math.round(18 + y), '#f0a0a0', FM); d.pxk(44 + sx, Math.round(18 + y), '#f0a0a0', FM); d.pxk(45 + sx, Math.round(18 + y), '#f0a0a0', FM); }
      const cs = Math.round(fx2), FT = bit(K.FOOT); for (const fx of [13, 17, 20]) d.pxk(Math.round(fx - cs + lFX), Math.round(44.4 + lFY), '#3a2210', FT); for (const fx of [40, 43, 47]) d.pxk(Math.round(fx + cs + rFX), Math.round(44.4 + rFY), '#3a2210', FT);
    }, { head: [30, 6], mouth: [30, 24], grip: [30, 27.4 + bM + chewY] }, fz ? 5 : 0, 1);
  }

  // ================= Москит: fuzzy brown mosquito, googly eyes, long proboscis, cream wings, rope legs =================
  // Round 8: hand-placed pixel map (googly eyes, slate-outlined sky wings, orange chest, striped tummy, proboscis, six rope legs)
  // Round 9 #5: ×1.5 — a new 25×24 map (was 15×16): 4×4 eyes with 2×2 pupils, longer wings and legs, a 10-row striped tummy
  // Round 9 #8: six legs (a hind pair from the tummy) and a long cream nose from his mouth down past the tip of his tummy (25×26)
  const QM = ['.....k.............k.....', '......k...........k......', '.......l.........l.......', '........ooooooooo........', 'V......owwwwowwwwo......V', 'WV.....owkkwowkkwo.....VW',
    'WWV....owkkwHwkkwo....VvW', 'WWWV...owwwwHwwwwo...VvvW', '.WWWV...oooohoooo...VvvV.', '..WWWV..oHHhnhhdo..VvvV..', '...WWVV..oCCncco..VVvV...', '....VVV..oCCnCso..VvV....',
    '......ll.oBBnbbo.ll......', '.....l...oBBnbbo...l.....', '....l...lOrrRrrOl...l....', '...l...l.oBBbbbo.l...l...', '..l...l...oBbbo...l...l..', '..l...l..lOrRrOl..l...l..',
    '.l...l...loBbbOl...l...l.', 'kk...l...loBbbOl...l...kk', '....l...l..OrO..l...l....', '....l...l..OOO..l...l....', '...kk..l.........l..kk...', '......kk.........kk......', '.........................', '.........................'];
  const QC = { o: '#4d2b16', O: '#2d180c', H: '#bd864f', h: '#9e6a3a', d: '#764a24', w: '#f7f3ea', k: '#1c1518', W: '#d8eef6', V: '#746458', v: '#5a4c42', c: '#ec7a2a', C: '#ffae5c', s: '#c45a1a', n: '#f2dcaa', N: '#cfa870', p: '#fff4d4', B: '#cfa26e', b: '#b08250', r: '#7a4c28', R: '#58341a', l: '#2c2224', M: '#5a2a1a', E: '#ffffff' };
  const QBODY = { 9: 'h', 10: 'c', 11: 'C', 12: 'B', 13: 'b', 14: 'r', 15: 'B', 16: 'b', 17: 'r', 18: 'b', 19: 'b', 20: 'r', 21: 'O', 22: '.', 23: '.', 24: '.', 25: '.' }; // under the proboscis
  const QNOSE = (g) => { g[9][11] = g[9][13] = 'n'; for (let y = 9; y <= 25; y++) g[y][12] = y === 25 ? 'r' : y === 24 ? 'N' : y < 14 ? 'p' : 'n'; }; // crisp tip contrast on proboscis
  function mosqPx(o, p, f, fz) {
    const wg = o.wing !== undefined ? o.wing % 4 : (f ? 2 : 0), tr = o.trail || 0, ant = o.ant || 0, hold = !!(o.hold || p === 'eat'), cy = (p === 'eat' && f) ? -1 : 0;
    const eyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' || p === 'eat' ? 'happy' : p === 'startled' ? 'startled' : 'open');
    const fK = (p === 'talk' || hold) ? f : 0;
    const key = 'mosqpx|' + p + (hold ? '|h' : '') + '|' + fK + '|' + wg + '|' + tr + '|' + ant + '|' + eyes + '|' + (o.look ? o.look.map(Math.sign).join(',') : '') + '|' + fz;
    const hit = cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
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
    if ((legLag !== 0 || tr) && p !== 'lift' && p !== 'groomAnt') {
      const offL = tr ? -tr : legLag, offR = tr ? -tr : -legLag;
      // mid-leg trail (y=19..21) + feet (y=22) kept 8-connected
      at(4, 20, '.'); at(4, 21, '.'); at(3, 22, '.'); at(4, 22, '.');
      if (offL < 0) { at(5, 19, '.'); at(4, 19, 'l'); }
      at(4 + offL, 20, 'l'); at(4 + offL, 21, 'l'); at(3 + offL, 22, 'k'); at(4 + offL, 22, 'k');
      at(20, 20, '.'); at(20, 21, '.'); at(20, 22, '.'); at(21, 22, '.');
      if (offR > 0) { at(19, 19, '.'); at(20, 19, 'l'); }
      at(20 + offR, 20, 'l'); at(20 + offR, 21, 'l'); at(20 + offR, 22, 'k'); at(21 + offR, 22, 'k');
      if (legLag !== 0 && !tr) {
        both(6, 23, '.'); both(7, 23, '.');
        if (legLag > 0) { both(7, 22, '.'); both(8, 22, 'l'); }
        both(6 + legLag, 23, 'k'); both(7 + legLag, 23, 'k');
      }
    }
    const noseS1 = tr && p !== 'bite' ? -Math.trunc(tr * 0.5) : 0;
    const noseS2 = tr && p !== 'bite' ? -tr : 0;
    if (tr && p !== 'bite') {
      for (let y = 19; y <= 25; y++) {
        const dx = y <= 21 ? noseS1 : noseS2;
        const ch = y === 25 ? 'r' : y === 24 ? 'N' : 'n';
        at(12, y, QBODY[y] || '.');
        at(12 + dx, y, ch);
      }
    }
    if (p === 'eat' && f && p !== 'bite') {
      at(12 + noseS2, 25, '.');
      at(12 + noseS2, 24, 'r');
      at(12 + noseS2, 23, 'N');
    }
    // pumping the dumbbell / grooming antennae: front legs lift cleanly (6 legs total!)
    if (hold) {
      for (const [x, y] of [[6, 12], [7, 12], [5, 13], [4, 14], [3, 15], [2, 16], [2, 17], [1, 18], [0, 19], [1, 19]]) both(x, y, '.');
      for (const [x, y] of [[7, 13], [7, 14], [8, 15], [8, 16], [9, 17 + cy]]) both(x, y, 'l');
      both(9, 18 + cy, 'k'); both(10, 18 + cy, 'k');
    }
    if (p === 'lift') { for (const [x, y] of [[6, 12], [7, 12], [5, 13], [4, 14], [3, 15], [2, 16], [2, 17], [1, 18], [0, 19], [1, 19]]) both(x, y, '.'); for (const [x, y] of [[7, 11], [6, 10], [5, 9], [5, 8], [4, 7], [4, 6]]) both(x, y, 'l'); both(4, 5, 'k'); both(3, 5, 'k'); }
    if (p === 'checkup') { at(4, 14, 'w'); at(3, 14, 'k'); at(3, 15, 'w'); at(4, 15, 'n'); at(11, 3, 'E'); at(12, 3, 'w'); at(13, 3, 'E'); at(12, 11, 'w'); at(12, 12, 'E'); }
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
    const m = Math.floor(w / 2), e = { cv, w, h, ox: m, oy: h - 1, key, head: [m, 1], mouth: [m, 9], sting: [m, 13], grip: [m, 18 + cy], fly: 1, small: 1 };
    cache.set(key, e); while (cache.size > MAXC) cache.delete(cache.keys().next().value); return e;
  }
  function mosq(o = {}) {
    const p = o.pose || 'idle', fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    return mosqPx(o, p, f, fatQ(o));
  }

  // ================= Жучок (IMG_7806/7807/7808): a beige fluffy keychain bug the size of Абибян's paw =================
  // big head with the two googly eyes in black rims (+ lashes) on top, an embroidered mouth, three stitched rolls getting smaller downwards,
  // two brown felt leaf wings behind, black cord arms with knots, cord legs with round black feet, the chain loop on top of the head.
  // o: {pose: idle|talk|happy|brush|walk|fly|hang, f, look, fat, k}; k = re-rasterized size (the card portrait), never canvas-scaled
  // in the room (k 1) he is a hand-placed pixel map — at ~18 px the shaded rasterizer turns him to mush; the card portrait (k 3) is rasterized
  // Round 8: two columns thinner (17 px, was 19), the same height.
  // Round 9 #4: ≈15 % smaller again — a 13×16 map (was 17×18), mostly narrower: the same googly eyes, a shorter body, small wings
  const ZM = ['..k.k.Y.k.k..', '..k.kg.Gk.k..', '.kwwwkYkwwwk.', '.kwkwkhkwkwk.', '.kwwwkHkwwwk.', '.okkkFHFkkkO.', '.oHFFFFFFFdO.', '.oFFmFmFmfDO.',
    '..offfffddO..', 'llofffffddOll', 'lBoddDDdddObl', '.BbOfffffOBb.', '..BbOddDObB..', '..bB.OdO.Bb..', '....l...l....', '...kkk.kkk...'];
  const ZC = { o: '#7e522a', O: '#543418', H: '#fae2b8', F: '#e6c088', f: '#d2a468', d: '#ad7c46', D: '#8a5d30', w: '#f8f6f0', k: '#241c20', l: '#382c30', g: '#d8a830', G: '#9c7218', Y: '#ffe67a', B: '#a86e38', b: '#764820', m: '#6a3a20', h: '#f0d4a4', M: '#3a1810', E: '#ffffff' };
  function zhukPx(o, p, f, fz) {
    const fr = (o.f | 0) & 3; f = (fr === 1 || fr === 2) ? 1 : 0;
    const wg = o.wing !== undefined ? o.wing % 4 : (p === 'fly' && f ? 2 : 0), arm = o.arm || '', hold = !!(o.hold || p === 'eat'), chew = p === 'eat' && (fr & 1), cy = chew ? -1 : 0;
    const zEyes = o.eyes || (p === 'sleep' || p === 'drowsy' ? 'closed' : p === 'happy' || p === 'eat' ? 'happy' : 'open');
    const frK = (p === 'walk' || p === 'talk' || p === 'happy' || p === 'fly' || p === 'spinHop' || p === 'brush' || p === 'scheme' || hold) ? fr : 0;
    const lookK = o.look ? o.look.map(Math.sign).join(',') : '';
    const key = 'zhukpx|' + p + (hold ? '|h' : '') + '|' + frK + '|' + wg + '|' + arm + '|' + lookK + '|' + zEyes + '|' + fz;
    const hit = cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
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
    // mouth: stitched; open while talking or mid-chew; smile when happy/closed-chew
    if ((p === 'talk' && f) || chew) { for (let x = 5; x <= 7; x++) at(x, 7, 'M'); at(6, 8, 'M'); }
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
    if (hold || arm === 'cling' || p === 'scheme' || p === 'sulky' || p === 'sad') {
      for (const sd of [-1, 1]) {
        const X = (x) => (sd < 0 ? x : MX(x)); at(X(0), 9, '.'); at(X(0), 10, '.');
        for (const [x, y] of [[2, 10], [3, 10], [4, 9 + (hold ? cy : 0)]]) at(X(x), y, 'k');
      }
    } else {
      for (const sd of [-1, 1]) if (armUp(sd)) {
        const X = (x) => (sd < 0 ? x : MX(x)); at(X(0), 9, '.'); at(X(0), 10, '.'); at(X(1), 9, '.');
        for (const [x, y] of [[1, 9], [0, 8], [0, 7], [0, 6], [0, 5]]) at(X(x), y, 'k');
      }
    }
    // distinct 4-frame walk stride + alternating cord-arm swing
    if (p === 'walk') {
      if (fr === 0 || fr === 2) {
        const sd = fr === 0 ? -1 : 1, X = (x) => (sd < 0 ? x : MX(x)), Xo = (x) => (sd < 0 ? MX(x) : x);
        for (const x of [3, 4, 5]) { at(X(x), 15, '.'); at(X(x), 14, '.'); at(X(x), 13, 'k'); }
        if (!armUp(sd) && !hold) { at(X(0), 9, '.'); at(X(0), 8, 'l'); }
        if (!armUp(-sd) && !hold) { at(Xo(0), 10, '.'); at(Xo(0), 11, 'k'); }
      } else {
        const sd = fr === 1 ? -1 : 1, X = (x) => (sd < 0 ? x : MX(x));
        for (const x of [3, 4, 5]) { at(X(x), 15, '.'); at(X(x), 14, 'k'); }
        at(X(4), 13, 'l');
        if (wg === 0) for (const s of [-1, 1]) { const Xs = (x) => (s < 0 ? x : MX(x)); at(Xs(1), 10, '.'); at(Xs(0), 9, 'B'); }
      }
    }
    const ab = (p === 'walk' || p === 'happy' || p === 'fly' || p === 'spinHop') ? [0, 1, 0, -1][fr] : 0;
    if (ab !== 0) {
      at(2, 0, '.'); at(10, 0, '.'); at(2 + ab, 0, 'k'); at(10 - ab, 0, 'k');
      // lagging gold keychain ring (y=0..1) follow-through
      at(6, 0, '.'); at(6 + ab, 0, 'Y');
      at(5, 1, '.'); at(6, 1, '.'); at(7, 1, '.');
      at(ab > 0 ? 6 : 5, 1, 'g'); at(ab > 0 ? 7 : 6, 1, 'G');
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
      g[0][mid + ab] = 'Y';
      if (g[1][mid + ab - 1] !== 'k') g[1][mid + ab - 1] = 'g';
      g[1][mid + ab] = '.';
      if (g[1][mid + ab + 1] !== 'k') g[1][mid + ab + 1] = 'G';
      if (g[2][mid] !== 'k') g[2][mid] = 'Y';
    }
    const w = g[0].length, h = g.length, cv = PX.canvas(w, h), x = cv.getContext('2d');
    g.forEach((r, y) => r.forEach((c, i) => { if (ZC[c]) { x.fillStyle = ZC[c]; x.fillRect(i, y, 1, 1); } }));
    const e = { cv, w, h, ox: Math.floor(w / 2), oy: h - 1, key, head: [Math.floor(w / 2), 1], mouth: [Math.floor(w / 2), 7], grip: [Math.floor(w / 2), 11 + cy], small: 1 };
    cache.set(key, e); while (cache.size > MAXC) cache.delete(cache.keys().next().value); return e;
  }
  function zhuk(o = {}) {
    const p = o.pose || 'idle', fr = (o.f | 0) & 3, f = (fr === 1 || fr === 2) ? 1 : 0;
    return zhukPx(o, p, f, fatQ(o));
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
      const wob = (m === 'shy' || o.cheer) ? [0, 1.3, 0, -1.3][fr] : 0;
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
      if (o.cheer && (fr & 1)) { at(11, 27, '#ffe898'); at(12, 26, '#ffffff'); }
    }, { head: [13, 2] });
  }
  function pepper(o = {}) {
    const sq = o.sq || 0, m = o.mood || 'idle', fr = (o.f | 0) & 3, blk = o.blink ? 1 : 0, k = o.k || 1, lean = o.lie ? 1 : 0;
    const wob = (o.cheer || m === 'proud' || m === 'wink' || m === 'release' || (sq !== 0 && m !== 'sleep')) ? [0, 1.4, 0, -1.4][fr] : 0;
    const sleepBr = m === 'sleep' ? [0, 0, 1, 0][fr] : 0;
    const frK = (wob !== 0 || m === 'sleep' || o.cheer) ? fr : 0;
    const key = 'pepper|' + sq + '|' + m + '|' + frK + '|' + blk + '|' + k + '|' + lean + '|' + (o.cheer ? 1 : 0);
    const W = Math.ceil((lean ? 74 : 32) * k), H = Math.ceil((lean ? 34 : 66) * k), ky = 1 - 0.07 * sq, kx = 1 + 0.06 * sq, BX = 14, BY = 65;
    // lying on the bed (like the carrot): transposed — stem/face toward the headboard (left), tip curls down at the right
    const T = lean ? (x, y) => [y + 2, x + 3] : (x, y) => [x + 1, y];
    const P = (x, y) => { const q = T(BX + (x - BX) * kx, BY - (BY - y) * ky); return [q[0] * k, q[1] * k]; };
    return get(key, W, H, Math.round((lean ? 28 : 15) * k), H - 1, (a) => {
      const rd = a.mat('pepperRed', '#d22a22'), gr = a.mat('pepperGreen', '#6fd08e'), st = a.mat('pepperStem', '#4fae62');
      const body = [[14, 22 + sleepBr, 8.2 + sleepBr * 0.25], [13.6, 34 + sleepBr * 0.5, 8 + sleepBr * 0.25], [14.4, 46, 6.2], [17, 55, 3.6], [21.5, 61, 1.8], [24.5, 63, 1]].map(([x, y, r]) => { const q = P(x, y); return [q[0], q[1], r * kx * k]; });
      a.tube(body, K.BODY, rd);
      // calyx: five soft lobes + curly stem (sway on cheer/proud/wink/release, 1px sleeping breath at night)
      const c = P(14 + wob * 0.2, 16.5 + sleepBr), E2 = (dx, dy, rx, ry) => (lean ? [c[0] + dy * k, c[1] + dx * k, ry * k, rx * k] : [c[0] + dx * k, c[1] + dy * k, rx * k, ry * k]); // lobe offsets/radii follow the lying transpose
      [[-7, 1.5, 3.6, 2.6], [-3.6, -0.6, 3.4, 2.8], [0, -1.2, 3.4, 2.9], [3.6, -0.6, 3.4, 2.8], [7, 1.5, 3.6, 2.6]].forEach(([dx, dy, rx, ry], i) => { const [x, y, ex, ey] = E2(dx + wob * (0.3 + i * 0.08), dy + 1.5, rx, ry); a.ell(x, y, ex, ey, K.HEAD, gr); });
      a.ellU([E2(wob * 0.25, 2.6, 8.4, 2.6)], K.HEAD, gr);
      a.tube([[14 + wob * 0.2, 13 + sleepBr, 1.7], [15 + wob * 0.55, 8 + sleepBr, 1.5], [18 + wob * 0.95, 4.5 + sleepBr, 1.3], [21 + wob * 1.15, 5 + sleepBr, 1.1]].map(([x, y, r]) => { const q = P(x, y); return [q[0], q[1], r * k]; }), K.ACC, st);
    }, (d) => {
      const BD = 1 << K.BODY, E = '#1a0808', bs = Math.max(1, Math.round(k));
      const at = (x, y, c, s = bs) => { const q = P(x, y + sleepBr * 0.5), x0 = Math.round(q[0] - (s - 1) / 2), y0 = Math.round(q[1] - (s - 1) / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) d.pxk(x0 + i, y0 + j, c, BD); };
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
      if (o.cheer) { at(8.4, 24.5, '#ffffff', 1); at(9.4, 24.5, '#fff0b8', 1); }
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
    const scale = id === 'zhuk' ? 4 : id === 'mosq' ? 3 : 2;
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
  // Discrete integer-pixel squash/stretch cache (zero fractional ctx.scale mixels)
  const sqCache = new WeakMap();
  let _sqCv = null, _sqCtx = null;
  function resampNN(src, nw, nh) {
    const sw = src.width, sh = src.height;
    if (!_sqCv || _sqCv.width < sw || _sqCv.height < sh) {
      _sqCv = PX.canvas(Math.max(sw, _sqCv ? _sqCv.width : 0), Math.max(sh, _sqCv ? _sqCv.height : 0), true);
      _sqCtx = _sqCv.getContext('2d', { willReadFrequently: true });
    }
    _sqCtx.clearRect(0, 0, sw, sh);
    _sqCtx.drawImage(src, 0, 0);
    const sd = _sqCtx.getImageData(0, 0, sw, sh).data;
    const out = PX.canvas(nw, nh), ox = out.getContext('2d'), od = ox.createImageData(nw, nh), dd = od.data;
    for (let y = 0; y < nh; y++) {
      const sy = Math.floor(y * sh / nh) * sw;
      for (let x = 0; x < nw; x++) {
        const sx = Math.floor(x * sw / nw);
        const si = (sy + sx) * 4, di = (y * nw + x) * 4;
        dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = sd[si + 3];
      }
    }
    ox.putImageData(od, 0, 0);
    return out;
  }
  function squish(e, sq) {
    if (!e || !sq) return e;
    const k = sq > 0 ? 'sq' : 'st';
    let slot = sqCache.get(e.cv);
    if (!slot) { slot = { sq: null, st: null }; sqCache.set(e.cv, slot); }
    if (slot[k]) return slot[k];
    const dw = sq > 0 ? 2 : -2, dh = sq > 0 ? -2 : 2;
    const nw = Math.max(4, e.w + dw), nh = Math.max(4, e.h + dh);
    const cv = resampNN(e.cv, nw, nh);
    const ox = Math.max(1, e.ox + (sq > 0 ? 1 : -1)), oy = Math.max(1, e.oy + (sq > 0 ? -2 : 2));
    const head = e.head ? [e.head[0] + (sq > 0 ? 1 : -1), e.head[1] + (sq > 0 ? -2 : 2)] : null;
    const grip = e.grip ? [e.grip[0] + (sq > 0 ? 1 : -1), e.grip[1] + (sq > 0 ? -2 : 2)] : null;
    const out = Object.assign({}, e, { cv, w: nw, h: nh, ox, oy, head, grip });
    slot[k] = out;
    return out;
  }
  return { sprite, portrait, hit, squish, clear() { cache.clear(); pcache.clear(); } };
})();
