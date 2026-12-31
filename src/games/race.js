'use strict';
MINI.register('race', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, msg, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, tile, ARTG, mul, mix, api } = M;
  // =====================================================================
  // Round 7 #6b: «Банановые гонки» (PS5 Pro) — a pseudo-3D racer (a road of projected segments drawn front to back row by row, sprites back to front):
  // the car speeds up by itself; steer by dragging (the car goes under the finger; let go and it keeps to the nearest lane, but a sharp curve still
  // pushes it out) or by holding ← →. Traffic at one speed (never all three lanes at once), bananas (+1 s), golden bananas (+1 coin), peels (a skid)
  // from level 3; off the road is slow, a crash costs a heart and most of the speed; reach the finish before the clock runs out (time left → coins)
  const RA = { SEG: 200, RWID: 1000, CAMH: 2200, PZ: 1500, D: 112.5, HZ: 128, DRAW: 110, RUMB: 3, LANES: [-0.66, 0, 0.66], PX: 45, CAMF: 0.4, STEER: 2.75, HOLD: 0.95, DRIFT: 0.3, CK: 1.2,
    OFF: 1.05, XMAX: 1.75, CW: 0.5, ZA: -200, ZB: 300, REL: 3300, OFFV: 0.45, ACC: 0.42, BRAKE: 0.7, INV: 1.4, PEEL: 0.3, GRAB: 0.42 };
  const raV = (L) => 6000 + 900 * Math.sqrt(Math.max(0, L - 1)), raT = (v) => Math.max(0.45 * v, v - RA.REL); // top speed; the traffic's speed (he closes in on it at about the same rate on every level)
  const RSP = RA.D / RA.PZ, RY0 = RA.HZ + RSP * RA.CAMH; // the scale (px per world unit) and the screen y of the road at the car
  const ZSEG = { curve: 0, y: 0 };
  const renderL = [];
  function raGen(L, seed) { // the track: eased curves, gentle hills, traffic groups (1–2 cars, never all 3 lanes), bananas, peels, the clock
    const r = mul(mix(seed * 7919 + L * 104729 + 13)), vmax = raV(L), Lc = Math.min(L, 10), n = 560 + 50 * Lc, len = n * RA.SEG, segs = [];
    const curve = new Array(n + 120).fill(0), ease = (t) => t * t * (3 - 2 * t);
    let i = 14, first = true;
    while (i < n - 30) {
      if (!first && r() < 0.35) { i += 12 + Math.floor(r() * 30); continue; }
      const c = (r() < 0.5 ? -1 : 1) * (2 + r() * (1 + 0.2 * Lc)), a = 8 + Math.floor(r() * 10), h = 14 + Math.floor(r() * (26 + 2 * Lc)), b = 8 + Math.floor(r() * 10);
      for (let k = 0; k < a + h + b && i < n - 10; k++, i++) curve[i] = c * (k < a ? ease((k + 0.5) / a) : k < a + h ? 1 : ease(1 - (k - a - h + 0.5) / b));
      first = false; i += 4 + Math.floor(r() * 16);
    }
    const A = 250 + 40 * Lc, l1 = 110 + r() * 60, l2 = 45 + r() * 25, f1 = r() * 6.28, f2 = r() * 6.28;
    for (let k = 0; k < n + 120; k++) { const env = Math.min(1, k / 30, Math.max(0, (n - 10 - k) / 30)); segs.push({ curve: curve[k], y: env > 0 ? A * env * (Math.sin(k / l1 * 6.283 + f1) + 0.3 * Math.sin(k / l2 * 6.283 + f2)) : 0 }); }
    // traffic: groups of 1–2 cars (2 = side by side, the third lane free), groups ≥ 1800 apart; all drive at one speed vt, placed so he catches them all along the track
    const vt = raT(vmax), cars = [], tEnc = 1.7 / (1 + 0.12 * (Lc - 1)), base = (vmax - vt) * tEnc, zEnd = 0.93 * len * (1 - vt / vmax) - 1.5 * vt;
    for (let zz = 3600; zz < zEnd;) {
      const l1c = cars.length ? Math.floor(r() * 3) : 1; cars.push({ z: zz, lane: l1c }); let w = 0;
      if (L >= 2 && r() < 0.16 + 0.03 * Lc) { let l2c = Math.floor(r() * 2); if (l2c >= l1c) l2c++; w = Math.floor(r() * 250); cars.push({ z: zz + w, lane: l2c }); }
      zz += w + Math.max(1800, base * (0.6 + 0.6 * r()));
    }
    for (const c of cars) c.x = RA.LANES[c.lane];
    // bananas (+1 s each, one or two golden = a coin), from level 3 banana peels (never just by a banana in the same lane)
    const bananas = [], nb = 7 + Math.min(6, L);
    for (let k = 0; k < nb; k++) bananas.push({ z: Math.round((0.06 + 0.9 * (k + 0.2 + 0.6 * r()) / nb) * len), x: RA.LANES[Math.floor(r() * 3)], gold: false });
    for (let k = 0; k < (L >= 4 ? 2 : 1); k++) bananas[Math.floor(r() * nb)].gold = true;
    if (!bananas.some((b) => b.gold)) bananas[0].gold = true;
    const peels = [];
    for (let k = 0, tries = 0; L >= 3 && k < Math.min(6, L - 2) && tries < 60; tries++) { const pz = Math.round((0.15 + 0.75 * r()) * len), px = RA.LANES[Math.floor(r() * 3)];
      const tp = pz / vmax + 1.5; /* where the cars will be when he gets there at full speed: no peel right by a car */
      if (bananas.some((b) => b.x === px && Math.abs(b.z - pz) < 2500) || peels.some((p) => Math.abs(p.z - pz) < 3000) || cars.some((c) => Math.abs(c.z + vt * tp - pz) < 3500)) continue; peels.push({ z: pz, x: px }); k++; }
    return { segs, cars, bananas, peels, len, n, vmax, vt, time: Math.round((len / (0.84 * vmax) + 4.2) * 10) / 10 };
  }
  function raDeco(tr) { // roadside things per segment: palms/cacti, bushes, banana billboards, chevrons on curves, gantries
    const out = []; for (let i = -12; i < tr.segs.length; i++) { const q = [], h = (k) => PX.hash(i, k, 91), c = i >= 0 ? tr.segs[i].curve : 0;
      if (h(1) < 0.2) q.push({ k: 'palm', x: -(1.5 + h(2) * 1.3), f: h(9) < 0.5 }); if (h(3) < 0.2) q.push({ k: 'palm', x: 1.5 + h(4) * 1.3, f: h(8) < 0.5 });
      if (h(5) < 0.12) q.push({ k: 'bush', x: (h(6) < 0.5 ? -1 : 1) * (1.3 + h(7) * 0.5) });
      if (h(12) < 0.04) q.push({ k: 'tire', x: (h(13) < 0.5 ? -1 : 1) * 1.56 });
      else if (h(14) < 0.02) q.push({ k: 'stand', x: (h(15) < 0.5 ? -1 : 1) * 2.45 });
      if (i % 6 === 0) q.push({ k: 'lamp', x: -1.42, f: false }, { k: 'lamp', x: 1.42, f: true });
      if (i > 40 && i < tr.n - 40 && i % 110 === 0) q.push({ k: 'gantry', x: 0 });
      if (Math.abs(c) >= 1.5 && i % 4 === 0) q.push({ k: c > 0 ? 'chevR' : 'chevL', x: c > 0 ? -1.3 : 1.3 });
      else if (h(10) < 0.018) q.push({ k: 'board', x: (h(11) < 0.5 ? -1 : 1) * 2.1 });
      out[i + 12] = q; }
    return (i) => out[i + 12] || [];
  }
  // art (all drawn at the scale of the car's depth; further away they are scaled down)
  const RCOL = ['#e03c3c', '#f4c428', '#3fae5a', '#e8eef6', '#4a7ae8', '#f07c2e'];
  function raCars() { return once('raCars2', () => RCOL.map((c, k) => { const lt = PX.shade(c, 1.24), dk = PX.shade(c, 0.7), ol = '#241826', kind = k % 3;
    if (kind === 2) return tile(38, 34, (P) => { // box delivery truck
      P.r(3, 27, 7, 7, '#181820'); P.r(28, 27, 7, 7, '#181820'); P.p(5, 29, '#6a6a78'); P.p(30, 29, '#6a6a78');
      P.r(1, 1, 36, 29, ol); P.r(2, 2, 34, 27, c); P.r(2, 2, 34, 2, lt); P.r(2, 24, 34, 4, dk);
      P.r(6, 3, 2, 2, '#ff6838'); P.r(30, 3, 2, 2, '#ff6838'); // upper marker lights
      P.r(5, 6, 28, 12, PX.shade(c, 0.88)); P.r(6, 7, 26, 10, '#dce2ec');
      for (let ry = 9; ry <= 15; ry += 2) P.hl(7, ry, 24, '#b8c0cc');
      P.r(16, 15, 6, 1, '#5a6070'); // door handle
      P.r(3, 19, 6, 4, '#e82238'); P.r(29, 19, 6, 4, '#e82238'); P.r(4, 19, 2, 1, '#ff9aa0'); P.r(30, 19, 2, 1, '#ff9aa0');
      P.r(14, 20, 10, 4, '#f4f4f4'); P.r(15, 21, 8, 1, '#7e808c'); P.r(2, 27, 34, 3, '#4a4a56'); P.r(2, 27, 34, 1, '#848494'); P.r(29, 30, 3, 2, '#2a2a30');
    });
    if (kind === 1) return tile(40, 28, (P) => { // arcade taxi / city sedan
      P.r(3, 21, 7, 7, '#181820'); P.r(30, 21, 7, 7, '#181820'); P.p(5, 23, '#6a6a78'); P.p(32, 23, '#6a6a78');
      if (k === 1) { P.r(15, 0, 10, 3, ol); P.r(16, 1, 8, 1, '#fff2a0'); } // taxi roof sign
      P.r(6, 2, 28, 2, ol); P.r(4, 4, 32, 9, ol); P.r(6, 3, 28, 10, c); P.r(5, 5, 30, 8, c); P.r(6, 3, 28, 1, lt);
      P.r(1, 9, 3, 2, ol); P.r(36, 9, 3, 2, ol); P.p(2, 9, lt); P.p(37, 9, lt);
      P.r(8, 5, 24, 6, '#263654'); P.r(9, 6, 8, 1, '#9ac4ec'); P.line(10, 10, 14, 6, '#5a7ea4');
      P.r(1, 12, 38, 12, ol); P.r(2, 12, 36, 11, c); P.r(2, 12, 36, 1, lt); P.r(2, 19, 36, 4, dk);
      if (k === 1) for (let q = 0; q < 18; q++) P.r(2 + q * 2, 13, 1, 1, q % 2 ? '#1a1a22' : '#f4f4f4'); // taxi stripe
      P.r(3, 15, 7, 3, '#e82238'); P.r(30, 15, 7, 3, '#e82238'); P.r(4, 15, 2, 1, '#ff9aa0'); P.r(31, 15, 2, 1, '#ff9aa0');
      P.r(15, 16, 10, 4, '#f4f4f4'); P.r(16, 17, 8, 1, '#8a8a96'); P.r(2, 21, 36, 2, '#4a4a56'); P.r(2, 21, 36, 1, '#848494'); P.r(30, 23, 3, 2, '#2a2a30');
    });
    return tile(40, 28, (P) => { // widebody sports coupe w/ rear spoiler
      P.r(2, 21, 8, 7, '#181820'); P.r(30, 21, 8, 7, '#181820'); P.p(5, 23, '#7a7a88'); P.p(33, 23, '#7a7a88');
      P.r(7, 2, 26, 2, ol); P.r(5, 4, 30, 9, ol); P.r(7, 3, 26, 10, c); P.r(6, 5, 28, 8, c); P.r(7, 3, 26, 1, lt);
      P.r(8, 5, 24, 6, '#222e48'); P.r(10, 6, 7, 1, '#9ac4ec'); P.line(11, 10, 14, 6, '#5c84b2');
      P.r(1, 10, 38, 14, ol); P.r(2, 11, 36, 12, c); P.r(2, 11, 36, 2, lt); P.r(2, 19, 36, 4, dk);
      P.r(3, 9, 34, 3, ol); P.r(4, 10, 32, 1, lt); // rear wing spoiler
      P.r(3, 14, 8, 3, '#e81e34'); P.r(29, 14, 8, 3, '#e81e34');
      P.r(4, 15, 2, 1, '#ffb0b4'); P.r(8, 15, 2, 1, '#ffb0b4'); P.r(30, 15, 2, 1, '#ffb0b4'); P.r(34, 15, 2, 1, '#ffb0b4'); // quad round lenses
      P.r(15, 16, 10, 4, '#f4f4f4'); P.r(16, 17, 8, 1, '#8a8a96'); P.r(2, 21, 36, 2, '#3a3a46'); P.r(2, 21, 36, 1, '#787888');
      P.r(7, 23, 3, 2, '#2a2a30'); P.r(30, 23, 3, 2, '#2a2a30');
    });
  })); }
  function raMyCar(steer = 0) { return once('raMy_' + steer, () => tile(48, 26, (P) => { // 3 native steer poses (-1 left, 0 straight, +1 right) — zero ctx.rotate/scale
    const sx = steer || 0, shL = sx < 0 ? 1 : 0, shR = sx > 0 ? -1 : 0;
    if (sx < 0) P.r(0, 12, 3, 6, '#1a1a22'); else if (sx > 0) P.r(45, 12, 3, 6, '#1a1a22'); // exposed front turn wheel peek
    P.r(3 + sx + shL, 16, 8, 10, '#1a1a22'); P.r(37 + sx + shR, 16, 8, 10, '#1a1a22');
    P.r(4 + sx + shL, 17, 2, 8, '#3a3a44'); P.r(38 + sx + shR, 17, 2, 8, '#3a3a44');
    P.r(16 + sx, 1, 16, 8, '#2a1a28'); P.r(15 + sx, 2, 18, 7, '#2a1a28'); P.r(17 + sx, 2, 14, 7, '#5a2a3a'); P.r(16 + sx, 3, 16, 6, '#5a2a3a'); P.r(17 + sx, 2, 14, 1, '#8a4a5e'); P.r(18 + sx, 4, 3, 3, '#7a3a4e');
    P.r(3 + sx, 7, 42, 15, '#3b2433'); P.r(1 + sx, 10, 46, 11, '#3b2433'); P.r(2 + sx, 6, 10, 2, '#3b2433'); P.r(36 + sx, 6, 10, 2, '#3b2433');
    P.r(4 + sx, 8, 40, 13, '#f4b82a'); P.r(2 + sx, 11, 44, 9, '#f4b82a'); P.r(3 + sx, 7, 8, 2, '#f4b82a'); P.r(37 + sx, 7, 8, 2, '#f4b82a');
    if (sx < 0) P.r(42 + sx, 9, 4, 10, '#c47c14'); else if (sx > 0) P.r(2 + sx, 9, 4, 10, '#c47c14'); // side-fender turn wedge
    P.r(4 + sx, 8, 40, 2, '#ffe07a'); P.r(3 + sx, 7, 8, 1, '#fff0b0'); P.r(37 + sx, 7, 8, 1, '#fff0b0'); P.r(13 + sx, 10, 22, 1, '#e8a422'); P.r(2 + sx, 17, 44, 3, '#d8901a');
    P.r(4 + sx, 12, 7, 3, '#c8283a'); P.r(5 + sx, 12, 3, 1, '#ff8a8a'); P.r(37 + sx, 12, 7, 3, '#c8283a'); P.r(38 + sx, 12, 3, 1, '#ff8a8a'); P.r(4 + sx, 14, 7, 1, '#8a1a2a'); P.r(37 + sx, 14, 7, 1, '#8a1a2a');
    P.r(19 + sx, 13, 10, 5, '#3b2433'); P.r(20 + sx, 14, 8, 3, '#f4f4f4'); P.r(22 + sx, 15, 4, 1, '#f4b82a'); P.p(21 + sx, 14, '#f4b82a'); P.p(26 + sx, 16, '#8a5a1a');
    P.r(3 + sx, 20, 42, 2, '#5a5a66'); P.r(3 + sx, 20, 42, 1, '#8a8a96'); P.r(31 + sx, 22, 3, 2, '#2a2a30'); P.r(14 + sx, 22, 3, 2, '#2a2a30'); P.p(32 + sx, 22, '#8a8a96'); P.p(15 + sx, 22, '#8a8a96');
  })); }
  function raPalmBase() { return once('raPalmBase', () => tile(40, 72, (P) => {
    for (let y = 16; y < 72; y++) { const t = (72 - y) / 56, cx = Math.round(15 + Math.sin(t * 1.5) * 6); P.r(cx, y, 4, 1, (y % 5 < 2) ? '#7a4a22' : '#a8743a'); P.p(cx, y, '#5a3a1a'); P.p(cx + 3, y, '#c8945a'); }
    const tx = 21, ty = 16; for (const [a, l] of [[-2.9, 17], [-2.3, 18], [-1.75, 13], [-1.05, 13], [-0.5, 18], [0.1, 16], [-1.4, 9]]) for (let k = 0; k <= l; k++) { const u = k / l, px = tx + Math.cos(a) * k, py = ty + Math.sin(a) * k + u * u * 9; P.r(px, py, 2, 2 + (u < 0.7 ? 1 : 0), u < 0.5 ? '#2f8a32' : '#4fae3a'); if (k % 3 === 1) P.p(px, py + 3, '#1f6a2a'); }
    P.ell(tx - 1, ty + 3, 2.4, 2.4, '#6a4a2a'); P.ell(tx + 2, ty + 4, 2.4, 2.4, '#5a3a1a'); P.p(tx - 2, ty + 2, '#9a7a4a');
  })); }
  function raPalm(f) {
    if (!f) return raPalmBase();
    return once('raPalmF', () => tile(40, 72, (P, x) => {
      x.save(); x.translate(40, 0); x.scale(-1, 1); x.drawImage(raPalmBase(), 0, 0); x.restore();
    }));
  }
  function raPalmLod() {
    return once('raPalmLod', () => tile(12, 22, (P) => {
      P.r(5, 7, 2, 15, '#5a381c');
      P.ell(6, 5, 5, 3, '#2c7830'); P.ell(6, 4, 4, 2, '#4fae3a');
      P.r(2, 6, 3, 1, '#266a2c'); P.r(7, 6, 3, 1, '#266a2c');
    }));
  }
  function raTireWall() {
    return once('raTire', () => tile(22, 10, (P) => {
      for (const tx of [2, 9, 16]) {
        P.ell(tx + 2, 6, 3.2, 3.6, '#181820');
        P.ell(tx + 2, 6, 2.2, 2.6, tx === 9 ? '#d83834' : '#ececf2');
        P.p(tx + 2, 6, '#181820');
      }
    }));
  }
  function raStand() {
    return once('raStand', () => tile(48, 28, (P) => {
      P.r(2, 2, 44, 4, '#2a1a28'); P.r(3, 3, 42, 2, '#e8453c'); P.hl(3, 3, 42, '#ff8a80');
      P.vl(4, 6, 22, '#6a6a76'); P.vl(43, 6, 22, '#6a6a76');
      P.r(4, 10, 40, 18, '#3a3446');
      for (let r = 0; r < 3; r++) {
        const y = 13 + r * 5;
        P.hl(5, y + 2, 38, '#5a5268');
        for (let sx = 7; sx < 41; sx += 4) P.r(sx, y, 2, 2, ['#ffd23a', '#59c1ff', '#ff6b8a', '#78e878'][(sx + r) & 3]);
      }
    }));
  }
  function raCactus() {
    return once('raCactus', () => tile(24, 44, (P) => {
      P.r(9, 6, 6, 38, '#286432'); P.r(10, 6, 4, 38, '#3d8a3c'); P.r(11, 6, 1, 36, '#62b454');
      P.r(3, 18, 6, 4, '#286432'); P.r(3, 11, 4, 11, '#286432'); P.r(4, 12, 2, 9, '#3d8a3c'); P.r(4, 19, 5, 2, '#3d8a3c');
      P.r(15, 23, 6, 4, '#286432'); P.r(17, 14, 4, 13, '#286432'); P.r(18, 15, 2, 11, '#3d8a3c'); P.r(15, 24, 4, 2, '#3d8a3c');
      P.p(11, 5, '#62b454'); P.p(4, 11, '#62b454'); P.p(18, 14, '#62b454');
    }));
  }
  function raLamp(bi) {
    const b = ((bi % 4) + 4) % 4;
    return once('raLamp_' + b, () => tile(18, 38, (P) => {
      P.r(6, 8, 2, 30, '#44485c'); P.r(7, 8, 1, 30, '#6c728a'); P.r(6, 7, 8, 2, '#2c3040'); P.hl(7, 7, 6, '#848aa4');
      const col = b === 1 ? '#59f0ff' : b === 0 ? '#ffd880' : '#f4f8ff';
      const rim = b === 1 ? '#2c7ea8' : '#7a5c30';
      P.ell(12, 10, 5, 3, rim);
      P.r(10, 9, 4, 2, col); P.r(11, 9, 2, 1, '#ffffff');
    }));
  }
  function raLampGlow(bi) {
    const b = ((bi % 4) + 4) % 4;
    return once('raLampGlow_' + b, () => tile(32, 38, (P) => {
      const outer = b === 1 ? '#1c88b8' : '#b87424';
      const mid = b === 1 ? '#59f0ff' : '#ffd878';
      // Soft stepped halo centered directly on bulb (16, 10) matching raLamp (12, 10)
      P.ell(16, 10, 12, 8, outer);
      P.ell(16, 10, 8, 5, mid);
      P.ell(16, 10, 4, 2, '#fff8e0');
      // Subtle tapered downward light fan toward the road shoulder (no hard gaps)
      for (let i = 0; i < 5; i++) {
        const w = 6 + i * 3;
        P.r(16 - Math.floor(w / 2), 14 + i * 3, w, 3, i < 2 ? mid : outer);
      }
    }));
  }
  function raBush() { return once('raBush', () => tile(28, 14, (P) => { P.ell(8, 9, 8, 5, '#2f7a32'); P.ell(18, 8, 9, 6, '#3f8f3a'); P.ell(14, 6, 6, 4, '#4fae3a'); P.p(12, 4, '#7fd06a'); P.p(20, 5, '#7fd06a'); P.p(7, 9, '#e8453c'); P.p(22, 10, '#ffd23a'); })); }
  function raChev(right) { return once('raChev' + right, () => tile(16, 24, (P) => { P.r(7, 10, 2, 14, '#8a8a96'); P.r(0, 0, 16, 12, '#2a1a28'); P.r(1, 1, 14, 10, '#ffd23a');
    for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) { const xx = 3 + k * 5 + (right ? j : 3 - j); P.r(xx, 2 + j, 2, 1, '#2a1a28'); P.r(xx, 9 - j, 2, 1, '#2a1a28'); } })); }
  function raBoard() { return once('raBoard2', () => tile(56, 44, (P, x) => {
    P.r(10, 26, 3, 18, '#5a5e6e'); P.r(11, 26, 1, 18, '#8a8ea0'); P.r(43, 26, 3, 18, '#5a5e6e'); P.r(44, 26, 1, 18, '#8a8ea0');
    P.r(0, 0, 56, 28, '#1e1226'); P.r(1, 1, 54, 26, '#263468'); P.r(1, 1, 54, 2, '#59d8ff'); P.r(1, 20, 54, 7, '#1b1636');
    const b = ART.food('banana'); x.drawImage(b, 20, 4);
    P.r(4, 22, 48, 3, '#140c1c');
    P.p(15, 11, '#fff4a8'); P.p(40, 11, '#fff4a8');
  })); }
  function raPeel() { return once('raPeel2', () => tile(22, 12, (P) => {
    // Ground hazard shadow & splayed brown/red-orange warning rim for asphalt contrast
    P.ell(11, 9.2, 10.2, 2.8, '#1a0c14');
    P.ell(5.5, 8.2, 5.8, 2.9, '#b83c18'); P.ell(16.5, 8.2, 5.8, 2.9, '#b83c18'); P.ell(11, 4.8, 3.6, 4.4, '#8a2c14');
    P.ell(5.5, 8, 5.2, 2.6, '#3b2433'); P.ell(16.5, 8, 5.2, 2.6, '#3b2433'); P.ell(11, 4.8, 3.0, 4.0, '#3b2433');
    P.ell(5.5, 7.6, 4.2, 1.8, '#b07814'); P.ell(16.5, 7.6, 4.2, 1.8, '#b07814'); P.ell(11, 4.8, 2.1, 3.2, '#b07814');
    P.ell(5.8, 7.2, 3.4, 1.3, '#d49b24'); P.ell(16.2, 7.2, 3.4, 1.3, '#d49b24'); P.ell(11, 4.6, 1.4, 2.4, '#e4ae34');
    P.ell(11, 8, 3.2, 1.8, '#ead498');
    P.r(10, 1, 2, 2, '#4e2a10'); P.p(4, 7, '#4e2a10'); P.p(6, 8, '#6b3a16'); P.p(15, 8, '#4e2a10'); P.p(17, 7, '#6b3a16'); P.p(11, 5, '#4e2a10');
  })); }
  function raBoogerSlick() { return once('raBoogerSlick', () => tile(24, 12, (P) => {
    P.ell(12, 7, 10.5, 4.2, '#224a12');
    P.ell(6, 8, 4.5, 2.6, '#224a12');
    P.ell(18, 8, 4.2, 2.4, '#224a12');
    P.ell(12, 6.8, 9.2, 3.4, '#4eb824');
    P.ell(6.2, 7.6, 3.6, 2.0, '#4eb824');
    P.ell(17.8, 7.6, 3.3, 1.8, '#4eb824');
    P.ell(11, 6.2, 6.2, 2.0, '#8cf038');
    P.r(7, 5, 3, 1, '#e8ff9a');
    P.r(14, 7, 2, 1, '#d8ff72');
    P.p(5, 6, '#e8ff9a');
    P.p(19, 6, '#b8ff58');
  })); }
  const RA_BIOMES = [
    { // 0: Coastal Sunset Palms (L1,5)
      sky: ['#2e2f78', '#7a3e8c', '#c85a7c', '#ee8e5c', '#f8c678', '#fff0b8'],
      sun: '#ffd878', sunCore: '#fff6d0', mtn1: '#6e5288', mtnHi: '#c87ca0', mtn2: '#4c386c', tr: '#285e3e', trC: '#1a422c',
      hz: '#f6c28e', g1: '#489a6a', g2: '#3d8a5e', shd: '#d4b484', r1: '#f04a42', r2: '#fff2d8', a1: '#524e62', a2: '#484458', l: '#ffe89c', st: '#2d7a74',
    },
    { // 1: Neon Night City Expressway (L2,6)
      sky: ['#07091e', '#0d1338', '#171e52', '#242868', '#3a2d7c', '#5b3a8c'],
      sun: '#ff64b4', sunCore: '#ffe0f4', mtn1: '#1a2048', mtnHi: '#42508a', mtn2: '#101430', tr: '#141a36', trC: '#0c1024',
      hz: '#6a469a', g1: '#162038', g2: '#111a2e', shd: '#3e325c', r1: '#ff3ea8', r2: '#44ecff', a1: '#232234', a2: '#1c1b2c', l: '#6cf4ff', st: '#12203a',
    },
    { // 2: Red-Rock Canyon (L3,7)
      sky: ['#2a6ec4', '#4c94d8', '#82b8e4', '#c8d6d8', '#f0cca0', '#ffe4b8'],
      sun: '#fff0a4', sunCore: '#ffffff', mtn1: '#b85a3a', mtnHi: '#e49264', mtn2: '#8e4028', tr: '#9c5c34', trC: '#7a4224',
      hz: '#ecd0a6', g1: '#cc884e', g2: '#be7a42', shd: '#b89668', r1: '#d84232', r2: '#fff4e2', a1: '#565258', a2: '#4c484e', l: '#fff2be', st: '#a86c3a',
    },
    { // 3: Tropical Rainforest Bridge (L4,8)
      sky: ['#1c7c9c', '#38a6be', '#6ecad6', '#a8e2e6', '#d8f4ee', '#f2fcf6'],
      sun: '#fff6bc', sunCore: '#ffffff', mtn1: '#2d7a72', mtnHi: '#6cc8ba', mtn2: '#1e5a56', tr: '#1e6e44', trC: '#145232',
      hz: '#b8ece6', g1: '#2a789c', g2: '#236a8a', shd: '#788492', r1: '#e6c232', r2: '#f4f8fc', a1: '#4c525e', a2: '#444a56', l: '#fff8d4', st: '#1c5a7a',
    },
  ];
  function raSky(h = RA.HZ + 2, bi = 0) {
    const b = ((bi % 4) + 4) % 4, B = RA_BIOMES[b];
    return once('raSky3_' + h + '_' + b, () => tile(RW, h, (P) => {
      mgSkyBand(P, 0, h, B.sky);
      // Warm OutRun horizon glow band with crisp ordered dither transition
      const glow = b === 1 ? '#ff4ab0' : b === 0 ? '#ffbc70' : b === 2 ? '#ffe4a8' : '#d8fcf4';
      const glow2 = b === 1 ? '#6e3aa8' : b === 0 ? '#ee8260' : b === 2 ? '#f4be82' : '#96dcd8';
      for (let xx = 0; xx < RW; xx += 2) P.p(xx, h - 6, glow2);
      P.r(0, h - 5, RW, 2, glow2);
      for (let xx = 1; xx < RW; xx += 2) P.p(xx, h - 3, glow);
      P.r(0, h - 2, RW, 2, glow);
      if (b === 1) {
        for (let k = 0; k < 34; k++) {
          const sx = Math.floor(PX.hash(k, 1, 93) * RW);
          const sy = 6 + Math.floor(PX.hash(k, 2, 93) * Math.max(36, h - 46));
          P.p(sx, sy, k % 3 === 0 ? '#ffffff' : k % 3 === 1 ? '#80e8ff' : '#ffa8d8');
          if (k % 9 === 0) { P.p(sx - 1, sy, '#90b8e8'); P.p(sx + 1, sy, '#90b8e8'); P.p(sx, sy - 1, '#90b8e8'); P.p(sx, sy + 1, '#90b8e8'); }
        }
      }
    }));
  }
  function raMtn(bi = 0) {
    const b = bi % 4, B = RA_BIOMES[b];
    return once('raMtn2_' + b, () => tile(360, 48, (P) => {
      if (b === 1) { // Neon Night City skyline w/ glowing windows
        P.r(0, 40, 360, 8, B.mtn2);
        let xx = 0;
        for (let k = 0; k < 28 && xx < 360; k++) {
          const bw = 9 + Math.floor(PX.hash(k, 1, 77) * 14);
          const bh = 12 + Math.floor(PX.hash(k, 2, 77) * 32);
          P.r(xx, 48 - bh, bw, bh, k % 2 ? B.mtn1 : B.mtn2);
          P.hl(xx, 48 - bh, bw, k % 4 === 0 ? '#ff54b8' : k % 4 === 1 ? '#44e8ff' : B.mtnHi);
          if (k % 5 === 0) P.r(xx + Math.floor(bw / 2), 48 - bh - 3, 1, 3, '#ff4868');
          for (let wy = 48 - bh + 3; wy < 46; wy += 4) {
            for (let wx = xx + 2; wx < xx + bw - 2; wx += 3) {
              if (PX.hash(wx, wy, 19) < 0.42) P.p(wx, wy, PX.hash(wx, wy, 23) < 0.25 ? '#ff7ad0' : PX.hash(wx, wy, 29) < 0.55 ? '#6cf0ff' : '#ffe898');
            }
          }
          xx += bw + 1 + Math.floor(PX.hash(k, 3, 77) * 3);
        }
        return;
      }
      if (b === 2) { // Red-Rock Canyon stepped mesas & strata
        for (let xx = 0; xx < 360; xx++) {
          const a = xx / 360 * 6.2832;
          const raw1 = Math.sin(a * 3 + 0.5) * 14 + Math.sin(a * 7 + 1) * 7;
          const h1 = Math.round(clamp(22 + raw1, 14, 38));
          const qh1 = Math.round(h1 / 6) * 6;
          const h2 = Math.round(12 + Math.sin(a * 4 + 2) * 5 + Math.sin(a * 9) * 3);
          P.r(xx, 48 - qh1, 1, qh1, B.mtn1);
          P.p(xx, 48 - qh1, B.mtnHi);
          if (qh1 > 20) P.p(xx, 48 - qh1 + 8, '#a0482e');
          if (qh1 > 28) P.p(xx, 48 - qh1 + 16, '#cc7246');
          P.r(xx, 48 - h2, 1, h2, B.mtn2);
        }
        return;
      }
      for (let xx = 0; xx < 360; xx++) {
        const a = xx / 360 * 6.2832;
        const h1 = Math.round(26 + Math.sin(a * 2 + 1) * 9 + Math.sin(a * 5 + 2) * 6 + Math.sin(a * 11) * 2), h2 = Math.round(14 + Math.sin(a * 3 + 4) * 6 + Math.sin(a * 7 + 1) * 3);
        P.r(xx, 48 - h1, 1, h1, B.mtn1); P.p(xx, 48 - h1, B.mtnHi); P.r(xx, 48 - h2, 1, h2, B.mtn2);
        if (b === 3 && xx % 92 > 42 && xx % 92 < 46 && h1 > 20) P.r(xx, 48 - h1 + 6, 1, h1 - 6, '#b8f4f0'); // distant waterfall
      }
    }));
  }
  function raTrees(bi = 0) {
    const b = bi % 4, B = RA_BIOMES[b];
    return once('raTrees2_' + b, () => tile(360, 22, (P) => {
      if (b === 1) { // distant expressway barrier & lit skyline base
        P.r(0, 15, 360, 7, B.tr);
        for (let k = 0; k < 36; k++) P.r(k * 10 + 2, 14, 4, 1, k % 2 ? '#44ecff' : '#ff44b0');
        return;
      }
      if (b === 2) { // desert scrub & red rock shelf
        for (let xx = 0; xx < 360; xx++) { const a = xx / 360 * 6.2832, h = Math.round(5 + Math.sin(a * 8) * 2 + Math.sin(a * 19 + 1) * 1.5); P.r(xx, 22 - h, 1, h, B.tr); }
        for (let k = 0; k < 14; k++) { const px = Math.floor(PX.hash(k, 3, 5) * 348) + 6; P.r(px, 14, 2, 8, '#387638'); P.p(px - 1, 17, '#387638'); P.p(px + 2, 16, '#387638'); }
        return;
      }
      for (let xx = 0; xx < 360; xx++) { const a = xx / 360 * 6.2832, h = Math.round(7 + Math.sin(a * 9) * 2 + Math.sin(a * 23 + 1) * 1.5); P.r(xx, 22 - h, 1, h, B.tr); }
      for (let k = 0; k < 16; k++) {
        const px = Math.floor(PX.hash(k, 3, 5) * 348) + 6, ph = 11 + Math.floor(PX.hash(k, 4, 5) * 6);
        P.r(px - 1, 22 - ph + 3, 2, ph - 3, '#3c2e22');
        P.ell(px, 22 - ph + 2, 5, 3, B.trC);
        P.ell(px - 1, 22 - ph + 1, 3, 2, B.tr);
      }
    }));
  }
  const RDG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
  function raNum(P, x, y, s, k, c, sh) { for (let j = 0; j < s.length; j++) { const g = RDG[+s[j]]; if (!g) continue; for (let q = 0; q < 15; q++) if (g[q] === '1') { const px = x + j * 4 * k + (q % 3) * k, py = y + Math.floor(q / 3) * k; if (sh) P.r(px, py + k, k, k, sh); P.r(px, py, k, k, c); } } }
  function Race() {
    let tr, deco, z, x, vx, speed, vmax, time, phase, pt, why, crashes, inv, spin, off, tx, finger, kl, kr, cars, peels, bananas, skyOff, step, engT, dustT, exhT, skidT, driftT, smokeT, turboT, tipT, nmLastT, lastSec, flash, mood, moodT, pal, overtakes, carSq = mkSpring();
    let suspY = 0, suspV = 0, lastRumb = 0, prevRoadY = 0, furLag = 0;
    let cheepsModeIdx = 0, activeYank = null, cheepsStats = { yanks: 0, slicks: 0, smudges: 0 };
    const SEG = RA.SEG, segAt = (i) => (i >= 0 && i < tr.segs.length ? tr.segs[i] : ZSEG);
    const roadY = (zz) => { const i = Math.floor(zz / SEG), u = zz / SEG - i; return segAt(i).y + (segAt(i + 1).y - segAt(i).y) * u; };
    const nearLane = (v) => RA.LANES.reduce((b, l) => (Math.abs(l - v) < Math.abs(b - v) ? l : b), RA.LANES[0]);
    const carSX = () => 90 + x * RA.PX;
    const raceH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const raceHz = () => { const ch = raceH(); return ch > RH ? RA.HZ + Math.round((ch - RH) * 0.62) : RA.HZ; };
    const raceRy0 = () => raceHz() + RSP * RA.CAMH;
    function freeLanesNear(targetZ, ignoreCar) {
      const busy = new Set();
      for (const c of cars) {
        if (c === ignoreCar || c.side) continue;
        if (Math.abs(c.z - targetZ) < 1850) busy.add(RA.LANES.indexOf(nearLane(c.x)));
      }
      return [0, 1, 2].filter((l) => !busy.has(l));
    }
    function projRoadX(zw, xu) {
      const d = Math.max(120, zw - (z - RA.PZ)), s = RA.D / d;
      return { x: Math.round(clamp(90 + s * (xu - x * RA.CAMF) * RA.RWID, 8, RW - 8)), y: Math.round(clamp(raceHz() + s * RA.CAMH, raceHz() + 8, raceH() - 28)) };
    }
    const N = RA.DRAW + 2, EZ = new Float64Array(N), EX = new Float64Array(N), ED = new Float64Array(N), EY = new Float64Array(N), SX = new Float64Array(N), SY = new Float64Array(N), SW = new Float64Array(N), CLIP = new Float64Array(N);
    const g = {
      snapY: 178, TUNE: RA,
      cheepsCooldown() { return rnd(4.4, 6.2); },
      cheepsPickMode(immediate) {
        if (immediate) return cars.some((c) => !c.side && !c.yank && c.z - z >= 3400 && c.z - z <= 9200) ? 'yank' : 'slick';
        return ['yank', 'slick', 'yank', 'smudge'][cheepsModeIdx++ % 4];
      },
      cheepsEdge(side, ch, minY, info) {
        const mode = (info && info.mode) || 'yank';
        if (mode === 'smudge') {
          const sx = side < 0 ? 22 : 158;
          const by = ch > RH ? ch - 30 : ch - 22;
          return { edge: 'bottom', x: sx, y: by, ox: sx, oy: ch + 38 };
        }
        const sy = raceHz() + 56;
        return { edge: side < 0 ? 'left' : 'right', x: side < 0 ? 12 : 168, y: sy, ox: side < 0 ? -30 : 210, oy: sy };
      },
      cheepsAnchor(ev) {
        if (activeYank && activeYank.yank && activeYank.yank.ph !== 'done') {
          return projRoadX(activeYank.z, activeYank.x);
        }
        const ch = raceH();
        const sx = (ev && ev.smudgeTarget === 0) ? 22 : 158;
        return { x: sx, y: ch > RH ? ch - 46 : ch - 34 };
      },
      cheepsApply(ev) {
        const hasExplicitMode = !!(ev && ev.opts && ev.opts.mode);
        const mode = (ev && ev.opts && ev.opts.mode) || (ev && ev.mode) || 'yank';
        // Preserve tappable bottom-corner smudge on default triggerNow() (verify_stage2_bugfixes.js)
        if (ev && ev.immediate && !hasExplicitMode && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.setSmudge) {
          CHEEPS.mg.setSmudge(2.4, ev.side < 0 ? 1 : 0);
          cheepsStats.smudges++;
        }
        if (mode === 'smudge') {
          const lane = (ev && ev.side < 0) ? 1 : 0;
          if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.setSmudge) CHEEPS.mg.setSmudge(2.6, lane);
          cheepsStats.smudges++;
          return { pawTarget: { x: lane === 0 ? 22 : 158, y: raceH() > RH ? raceH() - 46 : raceH() - 34 }, handledHazards: true };
        }
        if (mode === 'yank' && phase === 'race') {
          const plL = RA.LANES.indexOf(nearLane(x));
          const cands = cars.filter((c) => !c.side && !c.yank && c.z - z >= 3400 && c.z - z <= 9200).sort((a, b) => a.z - b.z);
          for (const c of cands) {
            const curL = RA.LANES.indexOf(nearLane(c.x));
            const free = freeLanesNear(c.z, c);
            const adj = [curL - 1, curL + 1].filter((l) => l >= 0 && l <= 2 && free.includes(l));
            if (!adj.length) continue;
            // Verify >= 1 lane remains completely open after moving c to toL
            const safeAdj = adj.filter((toL) => free.some((fl) => fl !== toL));
            if (!safeAdj.length) continue;
            safeAdj.sort((a, b) => (a === plL ? -1 : b === plL ? 1 : Math.abs(a - plL) - Math.abs(b - plL)));
            const toL = safeAdj[0];
            c.yank = { ph: 'tel', t: 0.50, dur: 0.50, fromX: c.x, toX: RA.LANES[toL], dir: toL > curL ? 1 : -1, side: (ev && ev.side) || (toL > curL ? 1 : -1), pullT: 0, pullDur: 0.36 };
            activeYank = c;
            cheepsStats.yanks++;
            snd('spWarn');
            return { pawTarget: projRoadX(c.z, c.x), handledHazards: true };
          }
        }
        if (phase === 'race' && z < tr.len - 5500) {
          const targetZ = z + rnd(4800, 6200);
          const plL = RA.LANES.indexOf(nearLane(x));
          const busy = new Set(cars.filter((c) => !c.side && Math.abs(c.z - targetZ) < 1850).map((c) => RA.LANES.indexOf(nearLane(c.x))));
          const slickBusy = new Set(peels.filter((p) => !p.hit && Math.abs(p.z - targetZ) < 1850).map((p) => RA.LANES.indexOf(nearLane(p.x))));
          const safe = [0, 1, 2].filter((l) => !busy.has(l) && !slickBusy.has(l));
          if (safe.length >= 2) {
            safe.sort((a, b) => (a === plL ? -1 : b === plL ? 1 : 0));
            const laneI = safe[0];
            peels.push({ z: targetZ, x: RA.LANES[laneI], hit: 0, kind: 'booger' });
            cheepsStats.slicks++;
            snd('cheeps_splat');
            return { pawTarget: projRoadX(targetZ, RA.LANES[laneI]), handledHazards: true };
          }
        }
        const ch = raceH();
        const sx = (ev && ev.smudgeTarget === 0) ? 22 : 158;
        return { pawTarget: { x: sx, y: ch > RH ? ch - 46 : ch - 34 }, handledHazards: true };
      },
      cheepsBonked() {
        if (activeYank && activeYank.yank && activeYank.yank.ph !== 'done') {
          const yk = activeYank.yank;
          activeYank.yank = { ph: 'pull', t: 0, dur: 0, fromX: activeYank.x, toX: yk.fromX, dir: -yk.dir, side: yk.side, pullT: 0, pullDur: 0.28 };
          activeYank = null;
        }
        if (typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.setSmudge) CHEEPS.mg.setSmudge(0);
        turboT = Math.max(turboT, 0.9);
        api.popnum(carSX(), raceRy0() - 40, 'ТУРБО!', '#74f0ff', 0.55);
      },
      init(L) { crashes = 0; setup(L); },
      onLevel(L) { setup(L); if (L > 1 && L % 2 === 1) api.heal(); },
      demo() { let i = tr.segs.findIndex((q) => Math.abs(q.curve) >= 2); if (i < 0) i = 40; z = Math.max(4000, i * SEG - 2600); speed = vmax; x = -0.66; tx = -0.66; finger = true;
        cars = [{ z: z + 3800, x: 0, v: tr.vt, type: 1, bump: 0 }, { z: z + 7600, x: 0.66, v: tr.vt, type: 0, bump: 0 }, { z: z + 11000, x: -0.66, v: tr.vt, type: 2, bump: 0 }];
        bananas = [{ z: z + 5600, x: -0.66, gold: false, taken: 0 }, { z: z + 6300, x: -0.66, gold: true, taken: 0 }]; peels = []; },
      update(dt) {
        if (!dt || dt <= 0) return;
        if (tipT > 0) {
          tipT -= dt;
          if (tipT <= 0) { tipT = 0; tip(null); }
        }
        if (!M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active) { tipT = 0; tip(null); }
        step += dt; if (inv > 0) inv -= dt; if (spin > 0) spin -= dt; if (moodT > 0) moodT -= dt; if (flash > 0) flash -= dt; if (turboT > 0) turboT -= dt;
        gSpring(carSq, 1, 1, clamp((vx || 0) * 0.04, -0.09, 0.09), dt);
        furLag += ((vx || 0) - furLag) * Math.min(1, dt * 8.5);
        // Independent vertical suspension spring reacting to rumble strips, hill crests & off-road chatter
        const curSegI = Math.floor(z / SEG), curRumb = (((Math.floor(curSegI / RA.RUMB)) % 2) + 2) % 2;
        const curY = roadY(z), slopeDiff = curY - prevRoadY; prevRoadY = curY;
        if (phase === 'race' && speed > vmax * 0.25) {
          if (curRumb !== lastRumb) { lastRumb = curRumb; if (Math.abs(x) > 0.88 && !off) suspV -= 18 * clamp(speed / vmax, 0.3, 1); }
          if (off) suspV += (Math.sin(step * 42) * 32) * dt;
          if (slopeDiff < -18) suspV -= 16; // light crest lift
          else if (slopeDiff > 18) suspV += 12; // compression in dip
        }
        suspV += (-suspY * 140 - suspV * 14) * dt;
        suspY = clamp(suspY + suspV * dt, -3.5, 3.5);
        const x0 = x;
        if (phase === 'wreck' || phase === 'out') { speed = Math.max(0, speed - vmax * 0.8 * dt); z += speed * dt; moveCars(dt); vx = 0; return; }
        if (phase === 'fin' || phase === 'next') { pt += dt; speed += (vmax * 0.55 - speed) * (1 - Math.exp(-1.5 * dt)); z += speed * dt; x += (nearLane(x) - x) * (1 - Math.exp(-2 * dt)); moveCars(dt); vx = (x - x0) / Math.max(dt, 0.001);
          if (phase === 'fin' && pt > 1.2 && !api.over_) { phase = 'next'; api.levelUp(); } return; }
        if (phase !== 'race') return;
        // the clock (the last five seconds tick)
        time -= dt; const sec = Math.ceil(time); if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0) snd('tick5'); }
        if (time <= 0) { time = 0; why = 'time'; phase = 'out'; mood = 'sad'; moodT = 9; msg('Время вышло!'); api.over(); return; }
        // steering: held keys move the car; a finger pulls it under the finger; else it keeps to its lane, weakly (a sharp curve still pushes it out)
        const sp = speed / vmax, str = RA.STEER * Math.min(1, 0.3 + sp), dir = (kr ? 1 : 0) - (kl ? 1 : 0);
        if (dir) x += dir * str * dt; else if (tx !== null) { const d = tx - x, m = (finger ? str : RA.HOLD) * dt; x += clamp(d, -m, m); }
        const cv = segAt(Math.floor(z / SEG)).curve; x -= cv * sp * RA.DRIFT * dt; skyOff += cv * sp * dt * 16;
        x = clamp(x, -RA.XMAX, RA.XMAX); off = Math.abs(x) > RA.OFF; vx = (x - x0) / Math.max(dt, 0.001);
        // speed: up by itself; off the road it slows right down; a skid brakes; turbo briefly adds +13% peak
        const top = (off ? RA.OFFV : (turboT > 0 ? 1.13 : 1)) * vmax;
        if (spin > 0) speed = Math.max(0, speed - vmax * 0.3 * dt); else if (speed < top) speed = Math.min(top, speed + (turboT > 0 ? 0.65 : RA.ACC) * vmax * dt); else speed = Math.max(top, speed - RA.BRAKE * vmax * dt);
        z += speed * dt; moveCars(dt);
        if (!M.quiet) {
          if (off && speed > vmax * 0.2) {
            dustT -= dt;
            if (dustT <= 0) { dustT = 0.065; fx.spawn('puff', carSX() + rnd(-16, 16), raceRy0() - 2, { c: '#d8c088', r0: 1.5, r1: 5, vx: rnd(-20, 20), vy: rnd(-30, -10), life: 0.45 }); }
          } else dustT = 0;
          if (!off && Math.abs(vx) > 0.72 && speed > vmax * 0.5) {
            driftT -= dt; smokeT -= dt;
            const side = vx > 0 ? -1 : 1;
            const sx = Math.round(carSX()) + side * 15, sy = Math.round(raceRy0()) - 3;
            if (driftT <= 0) {
              driftT = 0.036;
              fx.spawn('spark', sx, sy, { c: turboT > 0 ? pick(['#59f0ff', '#ffffff', '#ffe878']) : pick(['#ffaa28', '#ffe478', '#ff6838']), vx: side * rnd(20, 52), vy: rnd(-28, -8), life: 0.24 });
              if (Math.abs(vx) > 1.15) fx.spawn('spark', sx + side * 2, sy - 1, { c: '#fff8d4', vx: side * rnd(12, 34), vy: rnd(-18, -4), life: 0.16 });
            }
            if (smokeT <= 0) {
              smokeT = 0.065;
              fx.spawn('puff', sx, sy + 1, { c: turboT > 0 ? '#c4f6ff' : '#e6e8f2', r0: 1.8, r1: 5.5, vx: side * rnd(8, 22), vy: rnd(-18, -6), life: 0.36, alpha: 0.58 });
            }
          } else { driftT = 0; smokeT = 0; }
          if (speed > vmax * 0.75 || turboT > 0) {
            exhT -= dt;
            if (exhT <= 0) { exhT = turboT > 0 ? 0.065 : 0.14; fx.spawn('puff', Math.round(carSX()) + (Math.random() < 0.5 ? -10 : 10), Math.round(raceRy0()) - 2, { c: turboT > 0 ? '#74e8ff' : '#d8dce4', r0: 1, r1: turboT > 0 ? 3.5 : 3, vx: rnd(-6, 6), vy: -10, life: 0.26, alpha: turboT > 0 ? 0.55 : 0.4 }); }
          } else exhT = 0;
          if (spin > 0) {
            skidT -= dt;
            if (skidT <= 0) { skidT = 0.06; fx.spawn('puff', Math.round(carSX()) + pick([-17, 17]), Math.round(raceRy0()) - 2, { c: '#e8e8f0', r0: 2, r1: 6.5, vx: rnd(-22, 22), vy: rnd(-28, -6), life: 0.5 }); }
          } else skidT = 0;
        }
        if (inv <= 0) for (const c of cars) { const d = c.z - z; if (d > RA.ZA && d < RA.ZB && Math.abs(c.x - x) < RA.CW) { crash(c); if (phase !== 'race') return; break; } }
        for (const b of bananas) if (!b.taken && b.z - z < 200 && b.z - z > -60 && Math.abs(b.x - x) < RA.GRAB) grab(b);
        for (const p of peels) if (!p.hit && p.z - z < 200 && p.z - z > -60 && Math.abs(p.x - x) < RA.PEEL) slip(p);
        if (!M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const ln = CHEEPS.mg.consumePeel();
          if (ln >= 0 && phase === 'race' && z < tr.len - 7000) {
            const targetZ = z + 6400;
            const busy = new Set(cars.filter((c) => Math.abs(c.z - targetZ) < 1500).map((c) => RA.LANES.indexOf(nearLane(c.x))));
            const free = [0, 1, 2].filter((i) => !busy.has(i));
            const laneI = free.includes(ln % 3) ? (ln % 3) : (free.length ? free[0] : (ln % 3));
            peels.push({ z: targetZ, x: RA.LANES[laneI], hit: 0 });
          }
        }
        engT -= dt; if (engT <= 0) { engT = 0.11; snd('engine', sp); }
        api.prog(Math.min(1, z / tr.len)); if (z >= tr.len) finish();
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        const bi = (((Math.max(1, api.level || 1) - 1) % 4) + 4) % 4, B = RA_BIOMES[bi];
        const hz = (!M.quiet && ch > RH) ? RA.HZ + Math.round((ch - RH) * 0.62) : RA.HZ;
        const skyDy = Math.round((hz - RA.HZ) * 0.65);
        const zc = z - RA.PZ, base = Math.floor(zc / SEG), f = zc / SEG - base, camY = roadY(z) + RA.CAMH, cK = (i) => segAt(i).curve * RA.CK;
        // the edges of the segments ahead: the road centre bends with the curves (X), rises and falls with the hills (Y)
        let X = 0.5 * cK(base) * (1 - f) * (1 - f), dX = cK(base) * (1 - f); EZ[0] = base * SEG; EX[0] = 0.5 * cK(base) * f * f; EY[0] = segAt(base).y;
        for (let n = 1; n <= RA.DRAW; n++) { EZ[n] = (base + n) * SEG; EX[n] = X; EY[n] = segAt(base + n).y; X += dX + 0.5 * cK(base + n); dX += cK(base + n); }
        const m0 = Math.floor(z / SEG) - base, u0 = z / SEG - (base + m0); const xoP = m0 >= 1 ? EX[m0] + (EX[m0 + 1] - EX[m0]) * u0 : EX[1] * u0;
        const camX = x * RA.RWID * RA.CAMF + xoP;
        for (let n = 0; n <= RA.DRAW; n++) { const d = Math.max(10, EZ[n] - zc), s = RA.D / d; ED[n] = d; SX[n] = 90 + s * (EX[n] - camX); SY[n] = hz + s * (camY - EY[n]); SW[n] = s * RA.RWID; }
        // the sky, the sun, clouds, far hills and the palm line (they slide with the curves)
        ctx.drawImage(raSky(hz + 2, bi), 0, 0);
        // Lean pixel-art OutRun sun w/ stepped outer glow ring & horizon scanline slices (zero radial gradients)
        const sunX = 142, sunY = 56 + skyDy;
        P.circ(sunX, sunY, 18, bi === 1 ? '#441a58' : bi === 0 ? '#c46458' : bi === 2 ? '#f6d888' : '#d0f4e8');
        P.circ(sunX, sunY, 15, bi === 1 ? '#8a287c' : bi === 0 ? '#e4825c' : B.sun);
        P.circ(sunX, sunY, 12, B.sun); P.circ(sunX, sunY, 9, B.sunCore);
        if (bi === 0 || bi === 1) {
          P.r(sunX - 13, sunY + 3, 26, 1, B.sky[4]);
          P.r(sunX - 11, sunY + 7, 22, 1, B.sky[3]);
          P.r(sunX - 8, sunY + 11, 16, 1, B.sky[2]);
        }
        ctx.globalAlpha = bi === 1 ? 0.16 : 0.85;
        for (let k = 0; k < 4; k++) { const cx = ((k * 64 + 20 - skyOff * 0.25 - step * 2) % 256 + 256) % 256 - 38; ROOMS.cloud(P, cx, 44 + skyDy + (k % 2) * 20 + k * 5, 0.5 + (k % 3) * 0.12); }
        ctx.globalAlpha = 1;
        const mo = Math.round(((skyOff * 0.5) % 360 + 360) % 360) % 360, to = Math.round((skyOff % 360 + 360) % 360) % 360;
        ctx.drawImage(raMtn(bi), -mo, hz - 48); ctx.drawImage(raMtn(bi), 360 - mo, hz - 48); ctx.drawImage(raTrees(bi), -to, hz - 22); ctx.drawImage(raTrees(bi), 360 - to, hz - 22);
        // Shimmering water reflections on coastal sunset (0), neon night bay (1), and tropical bridge (3)
        if (!M.quiet && bi !== 2) {
          const sf = Math.floor(step * 6);
          const refBase = bi === 1 ? '#ff58b8' : bi === 0 ? '#ffd878' : '#e8fff8';
          const refAlt = bi === 1 ? '#48f0ff' : bi === 0 ? '#ff9c60' : '#a8f0ea';
          P.r(0, hz - 5, RW, 5, bi === 1 ? '#141a38' : bi === 0 ? '#3d4c7c' : '#247292');
          for (let r = 0; r < 4; r++) {
            const ry = hz - 4 + r;
            const rw = Math.max(4, 24 - r * 3 + (((sf + r * 3) & 1) ? 4 : -2));
            const rx = sunX - Math.floor(rw / 2) + Math.round(Math.sin(sf * 0.7 + r * 1.9) * 3);
            P.r(rx, ry, rw, 1, r % 2 === 0 ? refBase : refAlt);
            if (bi === 1) {
              // Distant city neon reflection glints
              const gx = ((r * 37 + sf * 5) % RW);
              P.r(gx, ry, 4 + (r & 1) * 3, 1, r & 1 ? '#48f0ff' : '#ff54b8');
            }
          }
        }
        if (!M.quiet) P.r(0, hz - 1, RW, 1, B.hz);
        P.r(0, hz, RW, ch - hz, pal[5][0].g);
        // the road, front to back, row by row; rows already covered by a nearer stretch (a hill crest) are skipped
        let maxy = ch;
        for (let n = 0; n < RA.DRAW; n++) {
          CLIP[n] = maxy; const i = base + n; if (ED[n + 1] <= 12) continue;
          const ya = SY[n + 1], yb = SY[n]; if (ya >= maxy || ya >= yb) continue;
          const y0 = Math.max(0, Math.ceil(ya - 0.5)), y1 = Math.min(maxy, Math.ceil(yb - 0.5)), band = Math.min(5, Math.floor(n / RA.DRAW * 7)), c = pal[band][(((Math.floor(i / RA.RUMB)) % 2) + 2) % 2], lanes = (((Math.floor(i / RA.RUMB)) % 2) + 2) % 2 === 1;
          const fin = i === tr.n, st0 = i === 0;
          for (let y = y0; y < y1; y++) { const t = (yb - y - 0.5) / (yb - ya), cx = SX[n] + (SX[n + 1] - SX[n]) * t, w = SW[n] + (SW[n + 1] - SW[n]) * t, rw = w / 7, gr = w / 16;
            P.r(0, y, RW, 1, c.g);
            if (lanes && w > 8) { P.r(Math.round(cx - w * 1.45), y, Math.max(1, Math.round(w * 0.14)), 1, B.st); P.r(Math.round(cx + w * 1.31), y, Math.max(1, Math.round(w * 0.14)), 1, B.st); }
            P.r(cx - w - rw - gr, y, 2 * (w + rw + gr), 1, B.shd); P.r(cx - w - rw, y, 2 * (w + rw), 1, c.r); P.r(cx - w, y, 2 * w, 1, c.a);
            if (fin) { const q = Math.max(1, (2 * w) / 10), row = (y - y0) < (y1 - y0) / 2 ? 0 : 1; for (let k = 0; k < 10; k++) if ((k + row) % 2) P.r(cx - w + k * q, y, q + 0.5, 1, '#1a1a22'); else P.r(cx - w + k * q, y, q + 0.5, 1, '#f4f4f4'); }
            else if (st0) { if (t > 0.35 && t < 0.65) P.r(cx - w, y, 2 * w, 1, '#f4f4f4'); }
            else if (lanes && w > 10) { const lw = Math.max(1, w / 28); P.r(cx - w / 3 - lw / 2, y, lw, 1, c.l); P.r(cx + w / 3 - lw / 2, y, lw, 1, c.l); } }
          maxy = Math.min(maxy, y0);
        }
        // Additive twin tapered headlight cones illuminating the Neon Night City highway ahead
        if (bi === 1 && !M.quiet && phase === 'race') {
          const sx0 = Math.round(carSX()), ry0 = Math.round(raceRy0());
          const leanShift = Math.round(clamp(vx * 0.42, -1, 1) * 5);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 7; i++) {
            const fy = ry0 - 23 - i * 7;
            const spread = Math.round(i * 2.1);
            const hw = 6 + i * 3;
            const sh = Math.round(leanShift * (i + 1) / 7);
            const col = i < 2 ? '#ffe89a' : '#9cf4ff';
            ctx.globalAlpha = i < 2 ? 0.20 : i < 4 ? 0.13 : 0.07;
            P.r(sx0 - 15 - spread + sh, fy, hw, 7, col);
            P.r(sx0 + 15 + spread - hw + sh, fy, hw, 7, col);
            // Brighter warm core strip on near beam
            if (i < 3) {
              ctx.globalAlpha = i === 0 ? 0.24 : 0.14;
              const cw = Math.max(2, hw - 4);
              P.r(sx0 - 15 - spread + sh + 2, fy, cw, 6, '#ffe89a');
              P.r(sx0 + 15 + spread - hw + sh + 2, fy, cw, 6, '#ffe89a');
            }
          }
          ctx.restore();
        }
        // Asphalt twin tire-skid ticks during peel spin or hard drift carving
        if ((spin > 0 || (!off && Math.abs(vx) > 0.88 && speed > vmax * 0.55)) && phase === 'race') {
          const sx0 = Math.round(carSX()), ry0 = Math.round(raceRy0());
          ctx.save(); ctx.globalAlpha = spin > 0 ? 0.55 : 0.34;
          const cnt = spin > 0 ? 4 : 3;
          for (let k = 0; k < cnt; k++) { P.r(sx0 - 15 + (k & 1), ry0 - 3 - k * 4, 3, 2, '#18141c'); P.r(sx0 + 12 - (k & 1), ry0 - 3 - k * 4, 3, 2, '#18141c'); }
          ctx.restore();
        }
        // sprites, back to front (and the car among them)
        renderL.length = 0;
        const at = (zw, xu, lift) => { const d = zw - zc; if (d < 120 || d > RA.DRAW * SEG - SEG) return null; const n = Math.floor(zw / SEG) - base; if (n < 0 || n >= RA.DRAW) return null; const u = zw / SEG - (base + n);
          const Xc = EX[n] + (EX[n + 1] - EX[n]) * u, Yc = EY[n] + (EY[n + 1] - EY[n]) * u, s = RA.D / d; return { d, s, k: s / RSP, sx: 90 + s * (Xc + xu * RA.RWID - camX), sy: hz + s * (camY - Yc - (lift || 0)), clip: CLIP[n] }; };
        const put = (img, zw, xu, o) => { const q = at(zw, xu, o && o.lift); if (!q) return; renderL.push({ d: q.d, img, q, o: o || {} }); };
        for (let n = RA.DRAW - 1; n >= 1; n--) { const i = base + n; if (CLIP[n] <= hz - 40) continue; for (const it of deco(i)) { const zw = i * SEG + SEG / 2;
          if (it.k === 'palm') put(bi === 2 ? raCactus() : raPalm(it.f), zw, it.x, { sc: bi === 2 ? 1.45 : 1.6, palm: bi !== 2 });
          else if (it.k === 'bush') put(raBush(), zw, it.x);
          else if (it.k === 'tire') put(raTireWall(), zw, it.x, { sc: 1.1 });
          else if (it.k === 'stand') put(raStand(), zw, it.x, { sc: 1.25 });
          else if (it.k === 'lamp') { if (bi === 1) put(raLamp(bi), zw, it.x, { sc: 1.2, lampGlow: 1, bi }); }
          else if (it.k === 'gantry') { const qg = at(zw, 0); if (qg && qg.d >= RA.PZ + 200) renderL.push({ d: qg.d, q: qg, gate: 'arch', bi }); }
          else if (it.k === 'board') put(raBoard(), zw, it.x, { sc: 1.4, board: 1 });
          else put(raChev(it.k === 'chevR'), zw, it.x); } }
        const qStart = at(300, 0); if (qStart && qStart.d >= RA.PZ + 150) renderL.push({ d: qStart.d, q: qStart, gate: 'start', bi });
        const qFin = at(tr.len, 0); if (qFin && qFin.d >= RA.PZ + 150) renderL.push({ d: qFin.d, q: qFin, gate: 'fin', bi });
        const ban = ART.food('banana'), gold = ARTG.gold(), carsI = raCars();
        for (const b of bananas) if (!b.taken) put(b.gold ? gold : ban, b.z, b.x, { lift: 260 + Math.sin(step * 5 + b.z) * 50, sc: 1.6, shadow: 1 });
        for (const p of peels) put(p.kind === 'booger' ? raBoogerSlick() : raPeel(), p.z, p.x, { sc: 1.5 });
        for (const c of cars) put(carsI[c.type % carsI.length], c.z, c.x, { bump: c.bump, carSh: 1, yank: c.yank, tailGlow: bi === 1 });
        renderL.push({ d: RA.PZ, me: 1 });
        renderL.sort((a, b) => b.d - a.d);
        for (const e of renderL) { if (e.me) { drawMe(ctx, P); continue; } if (e.gate) { gate(P, e.q, e.gate, e.bi || 0); continue; } spr(ctx, P, e); }
        // Slipstream wind lines behind nearby traffic ahead
        if (phase === 'race' && speed > vmax * 0.65 && !M.quiet) {
          for (const c of cars) {
            if (c.side || c.z - z < 400 || c.z - z > 3600 || Math.abs(c.x - x) > 0.62) continue;
            const qc = at(c.z, c.x, 0);
            if (!qc) continue;
            ctx.save(); ctx.globalAlpha = 0.42;
            const wl = Math.max(4, Math.round(12 * qc.k)), wy = Math.round(qc.sy - 6 * qc.k);
            P.r(Math.round(qc.sx - 10 * qc.k), wy, 1, wl, '#e8fbff');
            P.r(Math.round(qc.sx + 10 * qc.k), wy + 2, 1, wl, '#e8fbff');
            ctx.restore();
          }
        }
        // Blinking lane-pull warning arrow above Cheeps-yanked car (duplicate yellow tether removed!)
        for (const c of cars) {
          if (!c.yank || c.yank.ph === 'done') continue;
          const qc = at(c.z, c.x, 0);
          if (!qc) continue;
          const dir = c.yank.dir;
          const blink = (Math.floor(step * 18) & 1) === 0;
          const col = blink ? '#ff4a5a' : '#ffd23a';
          const ay = Math.round(qc.sy - 24 * qc.k - 6);
          const ax = Math.round(qc.sx);
          P.r(ax - 5, ay - 2, 10, 3, '#2a1a28');
          P.r(ax - 4, ay - 1, 8, 1, col);
          P.r(ax + dir * 4, ay - 3, 2, 5, col);
          P.p(ax + dir * 6, ay - 1, col);
        }
        // Crisp border speed-lines at high speed or turbo (angled-stepped streaks, zero rotate)
        if (phase === 'race' && (speed > vmax * 0.84 || turboT > 0) && !M.quiet) {
          const boost = turboT > 0;
          ctx.save(); ctx.globalAlpha = boost ? 0.52 : 0.24 * clamp((speed / vmax - 0.84) / 0.16, 0, 1);
          const colL = boost ? '#74f4ff' : '#ffffff';
          const cnt = boost ? 8 : 4;
          const span = Math.max(40, ch - hz - 34);
          for (let k = 0; k < cnt; k++) {
            const side = k % 2 === 0;
            const lane = Math.floor(k / 2);
            const lx = side ? 2 + lane * 4 : RW - 3 - lane * 4;
            const ly = hz + 16 + ((Math.floor(step * (boost ? 62 : 46)) * 23 + k * 37) % span);
            const len = boost ? 16 + (k & 1) * 6 : 10;
            const cMain = boost && k % 3 === 0 ? '#ffe878' : colL;
            P.r(lx, ly, 1, len, cMain);
            if (boost) {
              P.r(side ? lx + 1 : lx - 1, ly + Math.floor(len * 0.45), 1, Math.floor(len * 0.55), '#ffffff');
            }
          }
          ctx.restore();
        }
        // Beveled clock frame + Bottom Arcade Speedometer & Nitro Gauge on tall screens
        const clockY = ch > RH ? 56 : 17;
        const tS = String(Math.max(0, Math.ceil(time - 1e-6))), low = time <= 5 && phase === 'race', k = 2, w = tS.length * 4 * k - k + 12;
        P.rbox(Math.round(90 - w / 2 - 4), clockY - 1, w + 8, 18, ['#1a1020', '#2a1a28', '#3c2c44', '#6c5878']);
        const cx0 = Math.round(90 - w / 2); P.circ(cx0 + 4, clockY + 8, 4, '#f4f4f4'); P.circ(cx0 + 4, clockY + 8, 3, low ? '#ff8a96' : '#59c1ff'); P.r(cx0 + 4, clockY + 5, 1, 3, '#2a1a28'); P.r(cx0 + 4, clockY + 8, 2, 1, '#2a1a28');
        const col = flash > 0 ? '#7fff9a' : low ? (Math.floor(step * 4) % 2 ? '#ff5c6c' : '#ffffff') : '#ffffff'; raNum(P, cx0 + 12, clockY + 3, tS, k, col, '#000000');
        if (!M.quiet) {
          const spFrac = clamp(speed / Math.max(1, vmax), 0, 1.08);
          if (ch > RH) {
            // Centered sleek arcade speedometer & nitro gauge with animated glow (leaves Cheeps corner smudge zones clear!)
            const gx = 46, gy = ch - 23, gw = 88, gh = 17;
            const boost = turboT > 0;
            const pulse = Math.floor(step * 10);
            if (boost) {
              ctx.save(); ctx.globalAlpha = 0.28 + ((pulse & 1) ? 0.14 : 0);
              P.r(gx - 2, gy - 1, gw + 4, gh + 2, '#58f0ff');
              ctx.restore();
            }
            P.rbox(gx, gy, gw, gh, boost ? ['#102030', '#18243c', '#2e4a72', '#74f0ff'] : ['#140c1a', '#24182e', '#362646', '#604e74']);
            const kmh = String(Math.round(spFrac * 240));
            raNum(P, gx + 4, gy + 4, kmh, 1, boost ? '#74f0ff' : '#ffffff', '#000000');
            // Segmented RPM/Speed bar with traveling sheen highlight
            const sweep = Math.floor(step * 14) % 10;
            for (let b = 0; b < 10; b++) {
              const on = spFrac >= (b + 1) * 0.095;
              const bc = b >= 8 ? '#ff4858' : b >= 6 ? '#ffd23a' : '#4ee87a';
              P.r(gx + 22 + b * 6, gy + 4, 5, 4, on ? bc : '#3a2e46');
              if (on && (b === sweep || (boost && (b + sweep) % 4 === 0))) P.r(gx + 22 + b * 6, gy + 4, 5, 1, '#ffffff');
            }
            // Nitro / Turbo charge strip with crisp animated leading spark
            const ntFrac = boost ? clamp(turboT / 1.85, 0, 1) : clamp((spFrac - 0.5) * 1.4, 0, 0.7);
            P.r(gx + 22, gy + 10, 59, 3, '#1e1628');
            const nw = Math.round(ntFrac * 59);
            if (nw > 0) {
              P.r(gx + 22, gy + 10, nw, 3, boost ? ((pulse & 1) ? '#ffe878' : '#58f0ff') : '#42a8e8');
              P.r(gx + 22, gy + 10, nw, 1, boost ? '#ffffff' : '#8ce4ff');
              P.r(gx + 21 + nw, gy + 10, 1, 3, '#ffffff');
            }
            if (boost) P.r(gx + 4, gy + 11, 14, 2, (pulse & 1) ? '#ffe878' : '#58f0ff');
          } else {
            const bx0 = RW - 16, by0 = ch - 18;
            P.r(bx0 - 1, by0 - 2, 13, 12, '#1a1020'); P.r(bx0, by0 - 1, 11, 10, '#2a2234');
            for (let b = 0; b < 3; b++) {
              const on = spFrac >= (b + 1) * 0.28;
              const bc = b === 2 ? '#ff6838' : b === 1 ? '#ffd23a' : '#58e078';
              P.r(bx0 + 1 + b * 3, by0 + 6 - b * 2, 2, 3 + b * 2, on ? bc : '#443c52');
            }
          }
        }
      },
      down(sx) { finger = true; tx = clamp((sx - 90) / (RA.PX * 1.45), -1.08, 1.08); tipT = 0; tip(null); },
      move(sx) { if (finger) tx = clamp((sx - 90) / (RA.PX * 1.45), -1.08, 1.08); },
      up() { finger = false; tx = nearLane(x); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') kl = d; else if (k === 'ArrowRight' || k === 'KeyD') kr = d; else return; if (kl || kr) { tx = null; tipT = 0; tip(null); } else tx = nearLane(x); },
      // test hooks
      st: () => ({ phase: phase === 'next' ? 'fin' : phase, z, x, speed, vmax, time, off, crashes, why, len: tr.len, yankedCars: cars.filter((c) => !!c.yank).length, boogerSlicks: peels.filter((p) => p.kind === 'booger' && !p.hit).length, cheepsStats: Object.assign({}, cheepsStats), cars: cars.filter((c) => c.z - z > -2500 && c.z - z < 20000).map((c) => ({ dz: c.z - z, x: c.x, lane: RA.LANES.indexOf(nearLane(c.x)), yank: c.yank ? c.yank.ph : null })), peels: peels.filter((p) => !p.hit && p.z - z > -500).map((p) => ({ dz: p.z - z, x: p.x, kind: p.kind || 'peel' })) }),
      gen: (L, seed) => raGen(L, seed),
      place(kind, a) {
        if (kind === 'clear') { cars = []; peels = []; return; }
        if (kind === 'car') cars.push({ z: z + a, x, v: Math.min(tr.vt, speed * 0.5), type: 0, bump: 0 });
        else if (kind === 'banana' || kind === 'gold') bananas.push({ z: z + a, x, gold: kind === 'gold', taken: 0 });
        else if (kind === 'peel') peels.push({ z: z + a, x, hit: 0 });
        else if (kind === 'time') time = a;
      },
    };
    function setup(L) {
      const e = easeOf('race');
      tr = raGen(L, (api.seed() + L * 31) >>> 0); deco = raDeco(tr); vmax = tr.vmax; time = Math.round(tr.time * (1 + e * 0.95) * 10) / 10;
      cars = tr.cars.map((c, k) => ({ z: c.z, x: c.x, v: tr.vt, type: (k * 5 + L) % RCOL.length, bump: 0, passed: 0, yank: null }));
      bananas = tr.bananas.map((b) => Object.assign({ taken: 0 }, b)); peels = tr.peels.map((p) => Object.assign({ hit: 0 }, p));
      z = 0; x = 0; vx = 0; speed = 0; phase = 'race'; pt = 0; why = null; inv = 0; spin = 0; off = false; tx = null; finger = false; kl = kr = false; skyOff = 0; step = 0; engT = 0; dustT = 0; exhT = 0; skidT = 0; driftT = 0; smokeT = 0; turboT = 0; tipT = 0; nmLastT = -9; lastSec = Math.ceil(time); flash = 0; mood = null; moodT = 0; overtakes = 0; carSq = mkSpring();
      suspY = 0; suspV = 0; lastRumb = 0; prevRoadY = 0; furLag = 0;
      cheepsModeIdx = 0; activeYank = null; cheepsStats = { yanks: 0, slicks: 0, smudges: 0 };
      const bi = (((Math.max(1, L || 1) - 1) % 4) + 4) % 4;
      pal = raPal(bi); api.prog(0); snd('beepGo');
      if (L === api.st0) { tip('Веди пальцем — машина поедет за ним!'); tipT = 3.2; }
    }
    function moveCars(dt) { // traffic keeps its lane at one speed; a car that catches up with him from behind brakes; a bumped one rolls off onto the shoulder
      for (const c of cars) { if (c.bump > 0) c.bump -= dt;
        if (c.yank && c.yank.ph === 'tel') {
          c.yank.t -= dt;
          if (c.yank.t <= 0) { c.yank.ph = 'pull'; c.yank.pullT = 0; c.bump = 0.25; snd('skid'); }
        } else if (c.yank && c.yank.ph === 'pull') {
          c.yank.pullT += dt;
          const u = clamp(c.yank.pullT / c.yank.pullDur, 0, 1);
          const e = u * u * (3 - 2 * u);
          c.x = c.yank.fromX + (c.yank.toX - c.yank.fromX) * e;
          if (u >= 1) { c.x = c.yank.toX; c.yank.ph = 'done'; if (activeYank === c) activeYank = null; }
        }
        if (c.side) { c.x += clamp(c.side * 1.45 - c.x, -2.2 * dt, 2.2 * dt); c.v = Math.max(0, c.v - vmax * 0.5 * dt); }
        let nz = c.z + c.v * dt; if (c.z - z <= RA.ZA && nz - z > RA.ZA && Math.abs(c.x - x) < RA.CW + 0.08) nz = z + RA.ZA - 0.5; c.z = nz;
        if (phase === 'race' && !c.nm && !c.side && Math.abs(c.z - z) < 380 && Math.abs(c.x - x) >= RA.CW && Math.abs(c.x - x) < 0.82 && speed > vmax * 0.7) {
          c.nm = 1;
          if (!M.quiet && step - nmLastT >= 1.25) {
            nmLastT = step;
            const side = c.x > x ? 1 : -1;
            for (let k = 0; k < 4; k++) fx.spawn('spark', carSX() + side * 16, raceRy0() - 10 + rnd(-4, 4), { vx: -side * rnd(20, 48), vy: rnd(-30, -8), life: 0.28, c: k % 2 ? '#ffe478' : '#9ce8ff' });
            snd('whoosh');
            api.addTrauma(0.08);
            api.kick(-side * 1.8, 0);
            api.bonus(1);
            api.popnum(carSX(), raceRy0() - 38, 'ОБГОН! +1', '#9ce8ff', 0.55);
          }
        }
        if (phase === 'race' && !c.passed && !c.side && c.z < z - 45 && speed > vmax * 0.72) {
          c.passed = 1; overtakes++;
          if (!M.quiet) api.stars(carSX(), raceRy0() - 18, '#9ce8ff', 2);
          if (overtakes % 3 === 0) { api.bonus(1, carSX(), raceRy0() - 48); flt(carSX(), raceRy0() - 56, 'СЕРИЯ ×3! +1'); }
        }
      }
    }
    function crash(c) {
      const ry0 = raceRy0();
      crashes++; inv = RA.INV; spin = 0.38; speed *= 0.42; c.z = Math.max(c.z, z + RA.ZB + 30); c.bump = 0.5; c.side = c.x > 0.01 ? 1 : c.x < -0.01 ? -1 : (x <= 0 ? 1 : -1); mood = 'hurt'; moodT = 0.9; snd('crash');
      gSquish(carSq, 1.24, 0.78, 0.14); api.hitStop(0.045); api.shake(5.5);
      for (let k = 0; k < 10; k++) fx.spawn('crumb', carSX() + rnd(-10, 10), ry0 - 18 + rnd(-4, 4), { c: pick(['#cfcfd8', '#8a8a96', '#ffd23a', '#ffffff']), sz: 2, vx: rnd(-70, 70), vy: rnd(-90, -20), g: 240, life: 0.7 });
      for (let k = 0; k < 5; k++) fx.spawn('puff', carSX() + rnd(-12, 12), ry0 - 10, { c: '#b8b8c4', r0: 2, r1: 7, vx: rnd(-25, 25), vy: rnd(-40, -15), life: 0.7 });
      if (api.hurt()) { why = 'crash'; phase = 'wreck'; mood = 'sad'; moodT = 9; msg('Авария!'); } else flt(carSX(), ry0 - 40, 'Бам!');
    }
    function grab(b) {
      const ry0 = raceRy0(); b.taken = 1; time += 1.2; flash = 0.35;
      turboT = Math.max(turboT, b.gold ? 1.85 : 1.15);
      const sx = carSX(), sy = ry0 - 44;
      gSquish(carSq, 0.92, 1.12);
      api.stars(sx, ry0 - 28, b.gold ? '#fff080' : '#74f0ff', b.gold ? 6 : 4);
      api.ring(sx, ry0 - 24, 4, 20, b.gold ? '#fff080' : '#74e8ff', 0.28, 0.6);
      if (b.gold) { api.bonus(2, sx, sy); mood = 'yay'; moodT = 0.6; flt(sx, sy - 10, 'ТУРБО!'); }
      else { snd('pop'); flt(sx, sy, '+1.2 с · ТУРБО!'); }
    }
    function slip(p) {
      p.hit = 1;
      if (p.kind === 'booger') {
        const push = x > 0.2 ? -0.38 : x < -0.2 ? 0.38 : (Math.random() < 0.5 ? -0.38 : 0.38);
        x = clamp(x + push, -RA.XMAX, RA.XMAX);
        spin = 0.48; speed *= 0.74; mood = 'hurt'; moodT = 0.8;
        gSquish(carSq, 1.22, 0.80, push > 0 ? 0.2 : -0.2);
        api.shake(3.5); snd('cheeps_splat');
        for (let k = 0; k < 6; k++) fx.spawn('crumb', carSX() + rnd(-10, 10), raceRy0() - 12, { c: k % 2 ? '#9eff3a' : '#4eb824', sz: 2, vx: rnd(-40, 40), vy: rnd(-50, -10), g: 200, life: 0.5 });
        flt(carSX(), raceRy0() - 42, 'Слизь!');
        return;
      }
      spin = 0.45; speed *= 0.72; mood = 'hurt'; moodT = 0.7; gSquish(carSq, 1.18, 0.84, -0.16); api.shake(3); snd('skid'); flt(carSX(), raceRy0() - 40, 'Скользко!');
    }
    function finish() { phase = 'fin'; pt = 0; const left = time, n = left >= 8 ? 5 : left >= 4 ? 2 : 1; snd('star'); mood = 'yay'; moodT = 3;
      msg('Финиш!', 'осталось ' + Math.floor(left) + ' с' + (n ? ' · +' + n : '')); if (n) api.bonus(n, 90, raceRy0() - 73);
      for (let k = 0; k < 16; k++) fx.spawn('confetti', rnd(20, 160), rnd(60, 120), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#ffffff']), vx: rnd(-30, 30), vy: rnd(-20, 30), g: 70, drag: 0.8, life: rnd(1, 1.8), wob: 5 }); }
    function spr(ctx, P, e) {
      const { q, o } = e;
      const useLod = !!(o.palm && q.k < 0.30);
      const img = useLod ? raPalmLod() : e.img;
      const k = q.k * (o.sc || 1), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      if (w < 2 && h < 2) return; let sx = Math.round(q.sx - w / 2); const sy = Math.round(q.sy - h); if (sx > RW || sx + w < 0 || sy > q.clip) return; if (o.bump > 0) sx += Math.round(Math.sin(o.bump * 40) * 2 * q.k);
      const clip = sy + h > q.clip; if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, RW, q.clip); ctx.clip(); }
      if (o.palm && q.k >= 0.25) P.shadow(sx + Math.round(w * 0.7), q.sy - 1, Math.max(2, Math.round(w * 0.5)), Math.max(1, Math.round(h * 0.08)), 0.24);
      if (o.shadow) P.shadow(q.sx, q.sy + q.s * (o.lift || 0), Math.max(1, w * 0.4), Math.max(1, w * 0.14), 0.25);
      if (o.carSh) P.shadow(sx + w * 0.5, q.sy - Math.max(0, Math.round(h * 0.04)), Math.max(2, Math.round(w * 0.48)), Math.max(1, Math.round(h * 0.12)), 0.34);
      if (o.lampGlow) {
        const gImg = raLampGlow(o.bi || 1);
        const gw = Math.max(4, Math.round(gImg.width * k)), gh = Math.max(4, Math.round(gImg.height * k));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.22;
        ctx.drawImage(gImg, sx + Math.round(w * 0.667 - gw / 2), sy, gw, gh);
        ctx.restore();
      }
      ctx.drawImage(img, sx, sy, w, h);
      if (o.board && q.k >= 0.24) {
        // Animated neon highway billboard: scrolling arrow/banana ticker + chasing marquee dots
        const bf = Math.floor(step * 8);
        const tx0 = sx + Math.round(w * 0.12), ty0 = sy + Math.round(h * 0.51), tw = Math.max(4, Math.round(w * 0.76)), th = Math.max(1, Math.round(h * 0.07));
        const dotCount = Math.max(3, Math.min(8, Math.floor(tw / 4)));
        const stepX = tw / dotCount;
        for (let m = 0; m < dotCount; m++) {
          const lit = ((m - bf) % 3 + 3) % 3 === 0;
          if (lit) P.r(tx0 + Math.round(m * stepX), ty0, Math.max(1, Math.round(stepX * 0.55)), th, (m + bf) % 2 ? '#ffd23a' : '#59f0ff');
        }
        // Corner neon chasing pips
        P.r(sx + Math.round(w * 0.04), sy + Math.round(h * 0.06), Math.max(1, Math.round(w * 0.04)), Math.max(1, Math.round(h * 0.04)), (bf & 1) ? '#ff54b8' : '#59f0ff');
        P.r(sx + Math.round(w * 0.92), sy + Math.round(h * 0.06), Math.max(1, Math.round(w * 0.04)), Math.max(1, Math.round(h * 0.04)), (bf & 1) ? '#59f0ff' : '#ffd23a');
      }
      if (o.tailGlow && q.k >= 0.24) {
        const tw = Math.max(2, Math.round(w * 0.24)), th = Math.max(1, Math.round(h * 0.10));
        const ty = sy + Math.round(h * 0.54);
        const lx = sx + Math.round(w * 0.06), rx = sx + Math.round(w * 0.70);
        const braking = !!(o.yank && o.yank.ph !== 'done') || o.bump > 0;
        ctx.save();
        ctx.globalAlpha = braking ? 0.48 : 0.30;
        P.r(lx - 1, ty - 1, tw + 2, th + 2, '#ff2848');
        P.r(rx - 1, ty - 1, tw + 2, th + 2, '#ff2848');
        ctx.globalAlpha = braking ? 0.85 : 0.58;
        P.r(lx, ty, tw, Math.max(1, th - 1), '#ff8fa0');
        P.r(rx, ty, tw, Math.max(1, th - 1), '#ff8fa0');
        ctx.restore();
      }
      if (clip) ctx.restore();
    }
    function gate(P, q, kind, bi = 0) {
      const s = q.s, w = s * RA.RWID * 1.22, top = q.sy - s * 2100, bh = Math.max(2, s * 380), pw = Math.max(1, s * 74);
      if (q.sy - s * 2100 > q.clip || bh > 90) return;
      const cx = q.sx, L0 = cx - w, R0 = cx + w;
      const towerCol = bi === 1 ? '#3a3458' : '#7a7e8a', towerHi = bi === 1 ? '#48ecff' : '#a8acb8';
      P.r(L0 - pw / 2, top, pw, q.sy - top, towerCol); P.r(R0 - pw / 2, top, pw, q.sy - top, towerCol);
      P.r(L0 - pw / 2, top, Math.max(1, pw * 0.3), q.sy - top, towerHi); P.r(R0 - pw / 2, top, Math.max(1, pw * 0.3), q.sy - top, towerHi);
      if (kind === 'arch') {
        const ac = bi === 1 ? '#ff3ea8' : bi === 2 ? '#e07a32' : bi === 3 ? '#2c8a72' : '#2a7ac8';
        const acHi = bi === 1 ? '#48f0ff' : '#ffd878';
        P.r(L0, top, R0 - L0, bh, '#241a28');
        P.r(L0 + 1, top + 1, R0 - L0 - 2, Math.max(1, bh - 2), ac);
        P.r(L0 + 1, top + 1, R0 - L0 - 2, Math.max(1, Math.round(bh * 0.25)), acHi);
        if (bh >= 8) for (let k = 1; k < 6; k++) P.r(L0 + k * (R0 - L0) / 6, top + Math.round(bh * 0.45), Math.max(2, (R0 - L0) / 14), Math.max(1, bh * 0.22), '#fff8d4');
        return;
      }
      const n = 14, cw = (R0 - L0) / n;
      for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) P.r(L0 + k * cw, top + j * bh / 2, cw + 0.5, bh / 2 + 0.5, kind === 'fin' ? ((k + j) % 2 ? '#1a1a22' : '#f4f4f4') : ((k + j) % 2 ? '#e8453c' : '#f4f4f4'));
      P.r(L0 - pw / 2, top - 1, R0 - L0 + pw, Math.max(1, Math.round(bh * 0.14)), kind === 'fin' ? '#ffd23a' : '#ffffff');
      if (s > 0.025) { P.circ(L0, top - 2, Math.max(1, s * 45), kind === 'fin' ? '#ffd23a' : '#44f088'); P.circ(R0, top - 2, Math.max(1, s * 45), kind === 'fin' ? '#ffd23a' : '#44f088'); }
      if (kind === 'start' && s > 0.02) { const r = Math.max(1, s * 55), gap = s * 150, ly = top + bh + s * 90; P.r(cx - gap - r * 2, ly - r * 1.8, gap * 2 + r * 4, r * 3.6, '#1a1a22'); for (let k = 0; k < 3; k++) P.circ(cx + (k - 1) * gap, ly, r, k === 2 ? '#3fdc7a' : '#4a2a2a'); }
    }
    function drawMe(ctx, P) { // Abibyan in the yellow convertible, from behind: leans into turns, suspension spring, 3-frame tires, exhaust jets & taillight bloom
      const bi = (((Math.max(1, api.level || 1) - 1) % 4) + 4) % 4;
      const invBlink = inv > 0 && phase === 'race' && (Math.floor(step * 14) & 1);
      const lean = Math.max(-1, Math.min(1, vx * 0.44)), wob = spin > 0 ? Math.round(Math.sin(step * 50) * 2.5) : 0;
      const sp = speed / Math.max(1, vmax);
      const bob = Math.round(suspY) + (off ? (Math.floor(step * 26) % 2) : (sp > 0.6 && Math.floor(step * 8) % 6 === 0 ? 1 : 0));
      const sqOff = Math.round((carSq.rot || 0) * 8), sqY = clamp(Math.round((1 - carSq.sy) * 8), -2, 3);
      const baseY = Math.round(raceRy0());
      const sx = Math.round(carSX()) + wob + sqOff, sy = baseY + bob + sqY;
      P.shadow(sx, baseY - 1, 22, 3, 0.36);
      const headLean = Math.round(lean * 2.2);
      const driverBob = Math.round(suspY * 1.15);
      const p = mp(0.3, { back: 1, tail: -1, pose: 'idle', legs: 'stand', hatDx: -Math.round(lean * 1.3), ear: Math.abs(lean) > 0.3 ? 1 : 0 }, 1);
      p.hx = Math.round(lean * 1.4);
      const waving = (mood === 'yay' && moodT > 0) || phase === 'fin' || phase === 'next';
      if (waving) {
        p.pose = 'up'; const w = Math.sin(step * 9) * 3.5;
        p.armL = [-23, -90 + w]; p.armR = [23, -86 - w];
      } else if (turboT > 0 && phase === 'race') {
        p.pose = 'up'; const w = Math.sin(step * 14) * 2.5;
        p.armR = [22, -88 + w];
      }
      ctx.save(); ctx.translate(sx, sy); if (invBlink) ctx.globalAlpha = 0.5;
      drawM(ctx, p, headLean, -10 + driverBob);
      // Windswept fur tufts fluttering behind Abibyan's head (secondary motion lagging steering)
      if (sp > 0.4 && phase === 'race') {
        const ft = Math.floor(step * (turboT > 0 ? 22 : 13)) % 3;
        const lagX = Math.round(-furLag * 1.6);
        P.p(headLean - 4 + lagX, -29 + driverBob + (ft & 1), '#5c3c28');
        P.p(headLean - 5 + lagX, -28 + driverBob + (ft === 2 ? 1 : 0), '#8a5d3e');
        P.p(headLean + 4 + lagX, -29 + driverBob + ((ft + 1) & 1), '#5c3c28');
      }
      const steer = lean < -0.25 ? -1 : lean > 0.25 ? 1 : 0;
      const car = raMyCar(steer); ctx.drawImage(car, -24, -26);
      // Subtle biome-matched rim highlight on top edge of rear deck
      const rimCol = bi === 1 ? '#74f4ff' : bi === 0 ? '#ffe090' : '#fff6d8';
      ctx.save(); ctx.globalAlpha = 0.42;
      P.r(-19 + steer, -18, 38, 1, rimCol);
      ctx.restore();
      // 3-frame animated spinning rear tires with crisp tread bands
      const wf = Math.floor(z * 0.045) % 3;
      for (const tx of [-19 + steer + (steer < 0 ? 1 : 0), 15 + steer + (steer > 0 ? -1 : 0)]) {
        P.r(tx, -9 + wf, 4, 1, '#68687a');
        P.r(tx, -6 + ((wf + 1) % 3), 4, 1, '#2f2f3c');
        P.r(tx, -3 - wf, 4, 1, '#585868');
      }
      // Vibrating dual exhaust flames (3-layer jets during TURBO!)
      if ((sp > 0.68 || turboT > 0) && phase === 'race') {
        const ef = Math.floor(step * 30) & 3;
        if (turboT > 0) {
          ctx.save(); ctx.globalAlpha = 0.3;
          P.r(-13 + steer, -1, 8, 5, '#48d8ff'); P.r(5 + steer, -1, 8, 5, '#48d8ff');
          ctx.restore();
          for (const ex of [-10 + steer, 7 + steer]) {
            P.r(ex - 1, -2, 4, 4 + (ef & 1), '#28a8ff');
            P.r(ex, -2, 2, 5 + (ef % 2), '#78f4ff');
            P.p(ex + (ef === 2 ? 1 : 0), -1 + (ef & 1), '#fff8d4');
          }
        } else {
          for (const ex of [-10 + steer, 7 + steer]) {
            P.r(ex, -2, 2, 2 + (ef & 1), '#ff7828');
            P.p(ex + (ef === 2 ? 1 : 0), -1 + (ef & 1), '#fff2a8');
          }
        }
      }
      // Glowing red brake/taillight bloom (active when braking/spinning/off-road/wrecked or night)
      const braking = spin > 0 || off || phase !== 'race';
      if (braking || bi === 1) {
        ctx.save(); ctx.globalAlpha = braking ? 0.50 : 0.28;
        P.r(-21 + steer, -15, 9, 4, '#ff2848');
        P.r(12 + steer, -15, 9, 4, '#ff2848');
        ctx.restore();
        P.r(-20 + steer, -14, 7, 2, braking ? '#ff4a5a' : '#e82842');
        P.r(13 + steer, -14, 7, 2, braking ? '#ff4a5a' : '#e82842');
        P.r(-19 + steer, -14, 3, 1, '#ffd0d4');
        P.r(14 + steer, -14, 3, 1, '#ffd0d4');
      }
      // Amber turn-signal indicator flicker when carving hard
      if (steer !== 0 && phase === 'race' && (Math.floor(step * 12) & 1) === 0) {
        const bx = steer < 0 ? -21 + steer : 19 + steer;
        P.r(bx, -13, 2, 1, '#ffcf48');
      }
      ctx.restore();
    }
    function raPal(bi = 0) {
      const B = RA_BIOMES[bi % 4];
      return once('raPal_' + (bi % 4), () => {
        const hz = B.hz, mixc = (a, b, t) => { const rgb = (c) => [1, 3, 5].map((o) => parseInt(c.slice(o, o + 2), 16)), A = rgb(a), C = rgb(b); const h2 = (v) => Math.round(v).toString(16).padStart(2, '0'); return '#' + h2(A[0] + (C[0] - A[0]) * t) + h2(A[1] + (C[1] - A[1]) * t) + h2(A[2] + (C[2] - A[2]) * t); };
        const P0 = [{ g: B.g1, r: B.r1, a: B.a1, l: B.l }, { g: B.g2, r: B.r2, a: B.a2, l: B.l }];
        const out = []; for (let b = 0; b < 6; b++) out.push(P0.map((c) => ({ g: mixc(c.g, hz, b * 0.1), r: mixc(c.r, hz, b * 0.1), a: mixc(c.a, hz, b * 0.1), l: mixc(c.l, hz, b * 0.1) }))); return out;
      });
    }
    return g;
  }
  return Race;
});
