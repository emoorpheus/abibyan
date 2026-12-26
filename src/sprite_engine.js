'use strict';
// ===== Shared 3D-shaded pixel sprite rasterizer & material engine =====
const SPRITE_ENGINE = (() => {
  const K = { TAIL: 1, LEG: 2, FOOT: 3, BODY: 4, BELLY: 5, ARM: 6, HAND: 7, EAR: 8, HEAD: 9, FACE: 10, NOSE: 11, HOOD: 12, HAT: 13, ACC: 14, TUFT: 15, IT: 20, ITC: 21, ITR: 22 };
  const bit = (...ks) => ks.reduce((a, k) => a | (1 << k), 0);
  const mats = [], extM = {}; const M = {};
  function defMat(name, cols, fur = 0, opt = null) {
    if (M[name] !== undefined) return M[name];
    M[name] = mats.length;
    mats.push({
      ramp: cols.map(PX.hex), hx: cols, fur,
      tex: (opt && opt.tex !== undefined) ? opt.tex : fur,
      spec: (opt && opt.spec) || 0,
      specPow: (opt && opt.specPow) || 12,
      rim: (opt && opt.rim) || 0,
      bounce: (opt && opt.bounce) || 0,
    });
    return M[name];
  }
  const cmat = (name, base, fur = 0, opt = null) => (M[name] !== undefined ? M[name] : defMat(name, PX.ramp(base, opt && opt.kind), fur, opt));
  const OPT_METAL = { kind: 'metal', tex: 6, spec: 0.34, specPow: 16, rim: 0.14 };
  const OPT_NEON = { kind: 'neon', spec: 0.22, specPow: 10, rim: 0.18 };
  const OPT_CLOTH = { kind: 'matte', tex: 5, rim: 0.06 };
  const OPT_PLUSH = { kind: 'matte', tex: 7, rim: 0.05 };
  const OPT_SATIN = { spec: 0.18, specPow: 12, rim: 0.14, bounce: 0.08 };
  const OPT_FUR = { kind: 'fur', rim: 0.14, bounce: 0.06 };
  const OPT_SKIN = { rim: 0.05 };
  defMat('none', Array(6).fill('#ff00ff'));
  defMat('fur', ['#2a2228', '#4f464c', '#6a6166', '#867d80', '#a49a9b', '#c2b8b6'], 1, OPT_FUR);
  defMat('furL', ['#2a2228', '#5a5157', '#756c70', '#91888a', '#aea4a4', '#cbc1be'], 1, OPT_FUR);
  defMat('skin', ['#4a362f', '#8a7163', '#a68b7b', '#c1a794', '#d8c1ad', '#ecdccb'], 0, OPT_SKIN);
  defMat('skinD', ['#45332d', '#7b6458', '#957e6e', '#ae9683', '#c6ae9a', '#dac7b5'], 0, OPT_SKIN);
  // cloth & materials
  cmat('red', '#d8453f', 0, OPT_CLOTH); cmat('white', '#e9e6e0', 0, OPT_PLUSH); cmat('green', '#4f9a4a', 0, OPT_CLOTH); cmat('navy', '#2f4a8a', 0, OPT_CLOTH); cmat('teal', '#2aa5a0', 0, OPT_CLOTH);
  cmat('black', '#3a3540', 0, OPT_SATIN); cmat('navy2', '#2d3550', 0, OPT_CLOTH); cmat('denim', '#4d78b5', 0, OPT_CLOTH); cmat('maroon', '#8f3446', 0, OPT_CLOTH); cmat('yellow', '#f0c43a', 0, OPT_CLOTH);
  cmat('gold', '#e8b830', 0, OPT_METAL); cmat('brownfur', '#7a5236', 1, OPT_FUR); cmat('sheep', '#d9c7a8', 1, OPT_FUR); cmat('tan', '#a86f3c', 0, OPT_CLOTH); cmat('pink', '#e98aa8', 0, OPT_CLOTH);
  cmat('purple', '#7c5ab8', 0, OPT_CLOTH); cmat('orange', '#ee8a2e', 0, OPT_CLOTH); cmat('grey', '#8a8f98', 0, OPT_CLOTH); cmat('sky', '#5cb6e8', 0, OPT_CLOTH);
  // Round 17: the stage gifts
  cmat('babyblue', '#a6cdf2', 0, OPT_PLUSH); cmat('khaki', '#d9c78e', 0, OPT_CLOTH); cmat('leather', '#4b3129', 0, OPT_SATIN); cmat('blue', '#3e6fd2', 0, OPT_CLOTH); cmat('felt', '#6b5847', 0, OPT_PLUSH); cmat('cape', '#c8283a', 0, OPT_CLOTH); cmat('capeIn', '#7e1a2c', 0, OPT_CLOTH); cmat('silver', '#c8ccd4', 0, OPT_METAL);
  cmat('neon', '#00f0ff', 0, OPT_NEON); cmat('royal', '#521888', 0, OPT_CLOTH); cmat('iron', '#707886', 0, OPT_METAL); cmat('mint', '#7ed4cf', 0, OPT_CLOTH);

  const LX = -0.446, LY = -0.595, LZ = 0.669, AMB = 0.1, DIF = 0.92;
  const HX = -0.258, HY = -0.344, HZ = 0.903; // precomputed Blinn-Phong half-vector
  let W = 0, H = 0, S = 1, OX = 0, OY = 0, zc = 0;
  let gk, gm, gv, gt, gu, gz, gcol, gside, gla, glb, gnx, gny, gq, mark, gslot, curSlot = 0;
  const zKind = new Uint8Array(512), zEdge = new Uint8Array(512), zEM = new Uint32Array(512);
  let _imgCache = null, _imgW = 0, _imgH = 0;
  function alloc(w, h) {
    if (w !== W || h !== H) {
      W = w; H = h; const n = w * h;
      gk = new Uint8Array(n); gm = new Uint16Array(n); /* Round 13b: material ids go past 255 in a long session */ gv = new Float32Array(n); gt = new Float32Array(n); gu = new Float32Array(n);
      gz = new Uint16Array(n); gcol = new Uint32Array(n); gside = new Int8Array(n); gla = new Float32Array(n); glb = new Float32Array(n); gnx = new Float32Array(n); gny = new Float32Array(n); gq = new Uint8Array(n); mark = new Uint8Array(n); gslot = new Uint8Array(n);
    } else { gk.fill(0); gz.fill(0); gcol.fill(0); gslot.fill(0); }
    curSlot = 0;
  }
  const SHADOW_RECV = new Uint8Array(32), SHADOW_CAST = new Uint8Array(32);
  [K.BODY, K.BELLY, K.FACE, K.LEG, K.HEAD, K.FOOT, K.HOOD, K.ITR].forEach(k => SHADOW_RECV[k] = 1);
  [K.HEAD, K.FACE, K.ARM, K.HAND, K.HAT, K.NOSE, K.ACC, K.TUFT, K.ITC].forEach(k => SHADOW_CAST[k] = 1);

  function spike(th, sp) {
    const n = sp.n; const a = (th + Math.PI) / (2 * Math.PI) * n + (sp.rot || 0);
    const k = Math.floor(a), fr = a - k, kk = ((k % n) + n) % n;
    const amp = sp.a * (0.3 + 0.7 * PX.hash(kk, 7, sp.seed || 1));
    const tri = 1 - Math.abs(fr - 0.5) * 2; let v = amp * tri * tri;
    if (sp.mask) v *= sp.mask(th);
    return v;
  }
  function jitf(along, side, seed) { const a = along / 2.3, k = Math.floor(a), fr = a - k; const tri = 1 - Math.abs(fr - 0.5) * 2; return PX.hash(k, side * 31 + 5, seed) * tri * tri; }
  function newZ(kind, edge, em) { const z = zc < 511 ? ++zc : 511; zKind[z] = kind; zEdge[z] = edge === undefined ? 1 : edge; zEM[z] = em || 0; return z; }
  function put(i, z, kind, mat, v, t, u, side, la, lb, nx = 0, ny = 0) { gk[i] = kind; gm[i] = mat; gv[i] = v; gz[i] = z; gt[i] = t; gu[i] = u; gside[i] = side; gla[i] = la; glb[i] = lb; gnx[i] = nx; gny[i] = ny; }
  const lit = (nx, ny) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return AMB + DIF * Math.max(0, nx * LX + ny * LY + nz * LZ); };

  // ellipse part (model coords)
  function ell(mx, my, rx, ry, kind, mat, o = {}) {
    const z = newZ(kind, o.edge, o.em);
    const cx = OX + mx * S, cy = OY + my * S, Rx = Math.max(0.6, rx * S), Ry = Math.max(0.6, ry * S);
    const sp = o.sp, A = sp ? sp.a * S : 0;
    const x0 = Math.max(0, Math.floor(cx - Rx - A - 1)), x1 = Math.min(W - 1, Math.ceil(cx + Rx + A + 1));
    const y0 = Math.max(0, Math.floor(cy - Ry - A - 1)), y1 = Math.min(H - 1, Math.ceil(cy + Ry + A + 1));
    const mn = Math.min(Rx, Ry);
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - cy;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - cx; let nx = px / Rx, ny = py / Ry; const d2 = nx * nx + ny * ny;
        let lim = 1; if (sp) lim = 1 + spike(Math.atan2(ny, nx), sp) * S / mn;
        if (d2 > lim * lim) continue;
        if (o.clip && !o.clip((x + 0.5 - OX) / S, (y + 0.5 - OY) / S)) continue;
        nx /= lim; ny /= lim;
        let v = o.flat !== undefined ? o.flat + ny * -0.12 : lit(nx, ny); if (o.vb) v += o.vb;
        put(y * W + x, z, kind, mat, v, ny * 0.5 + 0.5, nx, o.side || 0, px / S, py / S, nx, ny);
      }
    }
    return z;
  }
  // union of ellipses as one part
  function ellU(list, kind, mat, o = {}) {
    const z = newZ(kind, o.edge, o.em);
    const E = list.map(e => [OX + e[0] * S, OY + e[1] * S, Math.max(0.6, e[2] * S), Math.max(0.6, e[3] * S), e[4] || 0]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const e of E) { x0 = Math.min(x0, e[0] - e[2]); x1 = Math.max(x1, e[0] + e[2]); y0 = Math.min(y0, e[1] - e[3]); y1 = Math.max(y1, e[1] + e[3]); }
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(W - 1, Math.ceil(x1) + 1); y1 = Math.min(H - 1, Math.ceil(y1) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let best = 9, bnx = 0, bny = 0;
      for (const e of E) { const nx = (x + 0.5 - e[0]) / e[2], ny = (y + 0.5 - e[1]) / e[3]; const d = nx * nx + ny * ny; if (d <= 1 && d - e[4] < best) { best = d - e[4]; bnx = nx; bny = ny; } }
      if (best === 9) continue;
      let v = lit(bnx, bny) + (o.vb || 0);
      put(y * W + x, z, kind, mat, v, bny * 0.5 + 0.5, bnx, o.side || 0, (x + 0.5 - E[0][0]) / S, (y + 0.5 - E[0][1]) / S, bnx, bny);
    }
    return z;
  }
  // tube along polyline [[mx,my,r],...]
  function tube(pts, kind, mat, o = {}) {
    const z = newZ(kind, o.edge);
    const P = pts.map(p => [OX + p[0] * S, OY + p[1] * S, Math.max(0.55, p[2] * S)]);
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = L[L.length - 1] || 1, J = (o.jit || 0) * S;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of P) { x0 = Math.min(x0, p[0] - p[2] - J); x1 = Math.max(x1, p[0] + p[2] + J); y0 = Math.min(y0, p[1] - p[2] - J); y1 = Math.max(y1, p[1] + p[2] + J); }
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(W - 1, Math.ceil(x1) + 1); y1 = Math.min(H - 1, Math.ceil(y1) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5, qy = y + 0.5; let best = 1e9, bs = 0, bi = 0, bdx = 0, bdy = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const ax = P[i][0], ay = P[i][1], ex = P[i + 1][0] - ax, ey = P[i + 1][1] - ay; const ll = ex * ex + ey * ey || 1e-6;
        let tt = ((qx - ax) * ex + (qy - ay) * ey) / ll; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const dx = qx - (ax + ex * tt), dy = qy - (ay + ey * tt), d = dx * dx + dy * dy;
        if (d < best) { best = d; bs = tt; bi = i; bdx = dx; bdy = dy; }
      }
      const r = P[bi][2] + (P[bi + 1][2] - P[bi][2]) * bs, tpos = (L[bi] + (L[bi + 1] - L[bi]) * bs) / tot;
      const ex = P[bi + 1][0] - P[bi][0], ey = P[bi + 1][1] - P[bi][1], el = Math.hypot(ex, ey) || 1;
      const cross = (ex * bdy - ey * bdx) / el; let rr = r;
      if (J) rr += J * jitf(tpos * tot / S, cross >= 0 ? 1 : 0, o.seed || 3);
      const d = Math.sqrt(best); if (d > rr) continue;
      if (o.clip && !o.clip((qx - OX) / S, (qy - OY) / S)) continue;
      const nx = bdx / rr, ny = bdy / rr;
      const v = (o.flat !== undefined ? o.flat - cross / rr * 0.1 : lit(nx, ny)) + (o.vb || 0);
      put(y * W + x, z, kind, mat, v, tpos, cross / rr, o.side || 0, tpos * tot / S, cross / S, nx, ny);
    }
    return z;
  }
  // axis-aligned box with cylindrical (horizontal) shading
  function box(mx0, my0, mx1, my1, kind, mat, o = {}) {
    const z = newZ(kind, o.edge);
    const x0 = Math.max(0, Math.round(OX + mx0 * S)), x1 = Math.min(W - 1, Math.round(OX + mx1 * S) - 1);
    const y0 = Math.max(0, Math.round(OY + my0 * S)), y1 = Math.min(H - 1, Math.round(OY + my1 * S) - 1);
    const cx = (x0 + x1 + 1) / 2, hw = Math.max(1, (x1 - x0 + 1) / 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (o.clip && !o.clip((x + 0.5 - OX) / S, (y + 0.5 - OY) / S)) continue;
      const nx = (x + 0.5 - cx) / hw * 0.85; const v = (o.flat !== undefined ? o.flat : lit(nx, -0.15)) + (o.vb || 0) - ((y - y0) / Math.max(1, y1 - y0)) * (o.vgrad || 0);
      put(y * W + x, z, kind, mat, v, (y - y0) / Math.max(1, y1 - y0), nx, 0, (x - cx) / S, (y - y0) / S, nx, -0.15);
    }
    return z;
  }
  // rounded "cushion" box: soft normals near edges
  function rbox(x0, y0, x1, y1, r, kind, mat, o = {}) {
    const z = newZ(kind, o.edge, o.em);
    const X0 = OX + x0 * S, X1 = OX + x1 * S, Y0 = OY + y0 * S, Y1 = OY + y1 * S, R = Math.max(0.8, r * S);
    const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, hw = (X1 - X0) / 2, hh = (Y1 - Y0) / 2, bl = o.bulge === undefined ? 0.25 : o.bulge;
    for (let y = Math.max(0, Math.floor(Y0)); y < Math.min(H, Math.ceil(Y1)); y++) for (let x = Math.max(0, Math.floor(X0)); x < Math.min(W, Math.ceil(X1)); x++) {
      const qx = x + 0.5, qy = y + 0.5; const ix = Math.max(X0 + R, Math.min(X1 - R, qx)), iy = Math.max(Y0 + R, Math.min(Y1 - R, qy));
      let dx = (qx - ix) / R, dy = (qy - iy) / R; if (dx * dx + dy * dy > 1) continue;
      if (o.clip && !o.clip((qx - OX) / S, (qy - OY) / S)) continue;
      let nx = dx * 0.9 + (qx - cx) / hw * bl, ny = dy * 0.9 + (qy - cy) / hh * bl; const nn = Math.hypot(nx, ny); if (nn > 0.98) { nx *= 0.98 / nn; ny *= 0.98 / nn; }
      const v = (o.flat !== undefined ? o.flat + ny * -0.15 : lit(nx, ny)) + (o.vb || 0);
      put(y * W + x, z, kind, mat, v, (qy - Y0) / (Y1 - Y0), (qx - cx) / hw, 0, (qx - OX) / S, (qy - OY) / S, nx, ny);
    }
    return z;
  }
  const bez = (a, c, b, n, r0, r1) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], r0 + (r1 - r0) * t]); } return out; };

  // ---------- passes ----------
  const quant = (v) => v < 0.3 ? 1 : v < 0.5 ? 2 : v < 0.69 ? 3 : v < 0.86 ? 4 : 5;
  let NS = 1, NA = 1;
  function shadePass() {
    NS = S < 0.8 ? Math.min(1, S * 1.3) : 1; NA = S < 0.8 ? 0.75 : 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = gk[i]; if (!k) continue;
      const m = mats[gm[i]]; let v = gv[i];
      if (k === K.BODY || k === K.LEG) v = 0.08 + (v - 0.1) * 1.06;
      const nx = gnx[i], ny = gny[i], nz2 = 1 - nx * nx - ny * ny, nz = nz2 > 0 ? Math.sqrt(nz2) : 0;
      if (m.spec > 0) {
        const ndh = nx * HX + ny * HY + nz * HZ;
        if (ndh > 0) v += m.spec * Math.pow(ndh, m.specPow);
      }
      if (m.rim > 0 && nz < 0.56) {
        const graze = (1 - nz) * (1 - nz);
        if (nx > 0.15 || ny > 0.2) v += m.rim * graze * 0.72;
        else if (nx < -0.2 && ny < -0.1) v += m.rim * graze * 0.35;
      }
      if ((k === K.ARM || k === K.LEG || k === K.BODY || k === K.HEAD) && v < 0.32 && gu[i] > 0.65) v += 0.05 + (m.bounce || 0) * 0.4;
      if (m.tex === 2) { const n = PX.hash(Math.floor(gla[i] / 7 + PX.hash(0, Math.floor(glb[i] / 1.6), gz[i]) * 5), Math.floor(glb[i] / 1.6), gz[i] + 3); if (n < 0.22) v -= 0.11; else if (n > 0.9) v += 0.07; }
      else if (m.tex === 3) v += PX.bayer(x, y) * 0.13;
      else if (m.tex === 4) { const n = PX.hash(x >> 1, y >> 1, gz[i]); if (n < 0.2) v -= 0.08; else if (n > 0.85) v += 0.06; }
      else if (m.tex === 5) {
        const la = Math.floor(gla[i] * NS), lb = Math.floor(glb[i] * NS);
        if (((la + lb) & 3) === 0) v -= 0.045 * NA;
        else if (PX.hash(la >> 1, lb >> 1, k + 11) > 0.82) v += 0.03 * NA;
      } else if (m.tex === 6) {
        const row = Math.floor(glb[i] * NS * 1.4), n = PX.hash(row, 17, k + 13);
        if (n < 0.28) v -= 0.055 * NA; else if (n > 0.72) v += 0.055 * NA;
      } else if (m.tex === 7) {
        const n = PX.hash(Math.floor(gla[i] * NS * 0.7), Math.floor(glb[i] * NS * 0.7), k + 19);
        if (n < 0.24) v -= 0.065 * NA; else if (n > 0.78) v += 0.055 * NA;
      }
      if (m.tex === 1) {
        const la = gla[i] * NS, lb = glb[i] * NS; let n;
        if (k === K.ARM || k === K.LEG || k === K.TAIL) n = PX.hash(Math.round(lb * 1.25), Math.floor(la / 2.4), k);
        else n = PX.hash(Math.floor(la + lb * 0.45), Math.floor(lb / 2.3), k * 7 + 1);
        if (n < 0.17) v -= 0.18 * NA; else if (n > 0.83) v += 0.16 * NA;
      }
      let q = quant(v);
      if (SHADOW_RECV[k]) {
        const z = gz[i];
        if ((x > 0 && y > 0 && gz[i - W - 1] > z && SHADOW_CAST[gk[i - W - 1]] && gk[i - W - 1] !== k) || (x > 0 && y > 1 && gz[i - 2 * W - 1] > z && SHADOW_CAST[gk[i - 2 * W - 1]] && gk[i - 2 * W - 1] !== k)) q = Math.max(1, q - 1);
        else if (y > 0 && (gk[i - W] === K.HAT || gk[i - W] === K.HEAD) && gk[i - W] !== k && (k === K.HEAD || k === K.FACE || k === K.BODY || k === K.BELLY || k === K.HOOD)) q = Math.max(1, q - 1);
      }
      gq[i] = q; gcol[i] = m.ramp[q];
    }
  }
  function edgePass() {
    mark.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!gk[i]) continue; const z = gz[i], e = zEdge[z]; if (!e) continue; const em = zEM[z];
      const tst = (j) => gk[j] && gz[j] < z && zKind[gz[j]] !== 0 && (!em || (em & (1 << gk[j])));
      if ((x > 0 && tst(i - 1)) || (x < W - 1 && tst(i + 1)) || (y > 0 && tst(i - W)) || (y < H - 1 && tst(i + W))) mark[i] = e;
    }
    for (let i = 0; i < W * H; i++) if (mark[i]) gcol[i] = mats[gm[i]].ramp[mark[i] === 2 ? 0 : Math.min(gq[i], 1)];
  }
  let ocBuf = null;
  function outlinePass() {
    mark.fill(0);
    if (!ocBuf || ocBuf.length < W * H) ocBuf = new Uint32Array(W * H);
    const oc = ocBuf;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (gk[i]) continue; let bz = 0, bm = 0;
      const chk = (j) => { if (gk[j] && gz[j] > bz) { bz = gz[j]; bm = gm[j]; } };
      if (x > 0) chk(i - 1); if (x < W - 1) chk(i + 1); if (y > 0) chk(i - W); if (y < H - 1) chk(i + W);
      if (bz) {
        mark[i] = 1;
        const litTopLeft = (!(x > 0 && gk[i - 1]) && !(y > 0 && gk[i - W])) &&
          ((x < W - 1 && gk[i + 1] && gz[i + 1] === bz && gq[i + 1] >= 4) || (y < H - 1 && gk[i + W] && gz[i + W] === bz && gq[i + W] >= 4));
        oc[i] = litTopLeft ? mats[bm].ramp[1] : mats[bm].ramp[0];
      }
    }
    for (let i = 0; i < W * H; i++) if (mark[i]) { gcol[i] = oc[i]; gk[i] = 31; gz[i] = 0; }
  }
  // decal helpers (pixel coords)
  const toPX = (mx) => Math.floor(OX + mx * S), toPY = (my) => Math.floor(OY + my * S);
  function dpx(x, y, col, allow) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (allow && !(allow & (1 << gk[i]))) return; gcol[i] = col; if (curSlot) gslot[i] = curSlot; }

  function polyPart(pts, kind, mat, o = {}) {
    const z = newZ(kind, o.edge !== undefined ? o.edge : 1); const P = pts.map(([a, b]) => [OX + a * S, OY + b * S]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
      const qx = x + 0.5, qy = y + 0.5; let inside = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (((yi > qy) !== (yj > qy)) && qx < (xj - xi) * (qy - yi) / (yj - yi) + xi) inside = !inside; }
      if (!inside) continue; const nx = (qx - (x0 + x1) / 2) / ((x1 - x0) / 2 + 0.01) * 0.8;
      put(y * W + x, z, kind, mat, (o.flat !== undefined ? o.flat : lit(nx, -0.2) + 0.05) + (o.vb || 0), (qy - y0) / (y1 - y0 + 0.01), nx, 0, (qx - OX) / S, (qy - OY) / S, nx, -0.2);
    }
  }

  // ---------- generic shaded sprite builder (items, icons, furniture) ----------
  const hcache = {}; const hc = (c) => hcache[c] || (hcache[c] = PX.hex(c));
  const API = { ell, ellU, tube, box, rbox, poly: (pts, kind, mat, o) => polyPart(pts, kind, mat, o), bez, M, K,
    mat: (name, base, tex = 0, opt = null) => { const k = name + '|' + base + '|' + tex; if (extM[k] !== undefined) return extM[k]; const id = mats.length, cols = PX.ramp(base, opt && opt.kind); mats.push({ ramp: cols.map(PX.hex), hx: cols, fur: tex, tex, spec: (opt && opt.spec) || 0, specPow: (opt && opt.specPow) || 12, rim: (opt && opt.rim) || 0, bounce: (opt && opt.bounce) || 0 }); return (extM[k] = id); },
    matR: (name, cols, tex = 0, opt = null) => { const k = name + '|' + cols.join(',') + '|' + tex; if (extM[k] !== undefined) return extM[k]; const id = mats.length; mats.push({ ramp: cols.map(PX.hex), hx: cols, fur: tex, tex, spec: (opt && opt.spec) || 0, specPow: (opt && opt.specPow) || 12, rim: (opt && opt.rim) || 0, bounce: (opt && opt.bounce) || 0 }); return (extM[k] = id); } };
  const DAPI = { px: (x, y, c) => dpx(x, y, hc(c), 0), pxk: (x, y, c, mask) => dpx(x, y, hc(c), mask), on: (x, y) => x >= 0 && y >= 0 && x < W && y < H && gk[(y | 0) * W + (x | 0)] !== 0,
    shade: (x, y, k) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (!gk[i] || gk[i] === 31) return; const q = Math.max(0, Math.min(5, gq[i] + k)); gcol[i] = mats[gm[i]].ramp[q]; },
    col: (name, q) => mats[M[name]].hx[q], hline: (x0, x1, y, c, mask) => { for (let x = x0; x <= x1; x++) dpx(x, y, hc(c), mask || 0); } };
  function sprite(w, h, draw, decal, o = {}) {
    alloc(w, h); zc = 0; S = o.s || 1; OX = o.ox || 0; OY = o.oy || 0;
    draw(API); shadePass(); edgePass(); if (!o.noOutline) outlinePass();
    if (decal) decal(DAPI);
    if (!_imgCache || _imgW !== W || _imgH !== H) { _imgW = W; _imgH = H; _imgCache = new ImageData(W, H); }
    _imgCache.data.set(new Uint8ClampedArray(gcol.buffer, 0, W * H * 4));
    const cv = PX.canvas(W, H); cv.getContext('2d').putImageData(_imgCache, 0, 0);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) if ((gcol[row + x] >>> 24) > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    cv._obb = x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
    return cv;
  }
  return {
    K, M, mats, bit, defMat, cmat,
    alloc, ell, ellU, tube, box, rbox, polyPart, bez,
    shadePass, edgePass, outlinePass, toPX, toPY, dpx, hc, sprite,
    get W() { return W; },
    get H() { return H; },
    get S() { return S; }, set S(v) { S = v; },
    get OX() { return OX; }, set OX(v) { OX = v; },
    get OY() { return OY; }, set OY(v) { OY = v; },
    get zc() { return zc; }, set zc(v) { zc = v; },
    get curSlot() { return curSlot; }, set curSlot(v) { curSlot = v; },
    get gk() { return gk; },
    get gm() { return gm; },
    get gv() { return gv; },
    get gt() { return gt; },
    get gu() { return gu; },
    get gz() { return gz; },
    get gcol() { return gcol; },
    get gside() { return gside; },
    get gq() { return gq; },
    get gslot() { return gslot; },
  };
})();
