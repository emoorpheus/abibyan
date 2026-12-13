'use strict';
// ===== Procedural pixel-art monkey (based on the grey shaggy plush) =====
const MONKEY = (() => {
  const K = { TAIL: 1, LEG: 2, FOOT: 3, BODY: 4, BELLY: 5, ARM: 6, HAND: 7, EAR: 8, HEAD: 9, FACE: 10, NOSE: 11, HOOD: 12, HAT: 13, ACC: 14, TUFT: 15, IT: 20, ITC: 21, ITR: 22 };
  const SL = { top: 1, bottom: 2, feet: 3, hat: 4, neck: 5, glasses: 6 };
  const bit = (...ks) => ks.reduce((a, k) => a | (1 << k), 0);
  const mats = []; const M = {};
  function defMat(name, cols, fur = 0) { if (M[name] !== undefined) return M[name]; M[name] = mats.length; mats.push({ ramp: cols.map(PX.hex), hx: cols, fur, tex: fur }); return M[name]; }
  const cmat = (name, base, fur = 0) => defMat(name, PX.ramp(base), fur);
  defMat('none', Array(6).fill('#ff00ff'));
  // v95 cozy natural neutral-grey plush & soft warm-ivory muzzle (matches grey plush toy, zero brown/beige overcorrection!)
  defMat('fur', ['#342d2b', '#625e5e', '#827e7e', '#9e9a98', '#b8b4b0', '#cfcbc6'], 1);
  defMat('furL', ['#342d2b', '#6c6868', '#8d8988', '#aaa6a4', '#c4c0bc', '#dad6d0'], 1);
  defMat('skin', ['#4c423b', '#8e847b', '#afa59b', '#ccc2b7', '#dfd6cc', '#eee7de']);
  defMat('skinD', ['#453b35', '#7f756d', '#9f958c', '#bcb2a7', '#d0c7bd', '#e2dad0']);
  // cloth
  cmat('red', '#d8453f'); cmat('white', '#e9e6e0'); cmat('green', '#4f9a4a'); cmat('navy', '#2f4a8a'); cmat('teal', '#2aa5a0');
  cmat('black', '#3a3540'); cmat('navy2', '#2d3550'); cmat('denim', '#4d78b5'); cmat('maroon', '#8f3446'); cmat('yellow', '#f0c43a');
  cmat('gold', '#e8b830'); cmat('brownfur', '#7a5236', 1); cmat('sheep', '#d9c7a8', 1); cmat('tan', '#a86f3c'); cmat('pink', '#e98aa8');
  cmat('purple', '#7c5ab8'); cmat('orange', '#ee8a2e'); cmat('grey', '#8a8f98'); cmat('sky', '#5cb6e8');
  // Round 17: the stage gifts
  cmat('babyblue', '#a6cdf2'); cmat('khaki', '#d9c78e'); cmat('leather', '#4b3129'); cmat('blue', '#3e6fd2'); cmat('felt', '#6b5847'); cmat('cape', '#c8283a'); cmat('capeIn', '#7e1a2c'); cmat('silver', '#c8ccd4');
  cmat('neon', '#00f0ff'); cmat('royal', '#521888'); cmat('iron', '#707886'); cmat('mint', '#7ed4cf');

  const LX = -0.446, LY = -0.595, LZ = 0.669, AMB = 0.1, DIF = 0.92;
  let W = 0, H = 0, S = 1, OX = 0, OY = 0, zc = 0, AGEH = 1;
  let gk, gm, gv, gt, gu, gz, gcol, gside, gla, glb, gq, mark, gslot, curSlot = 0;
  const zKind = new Uint8Array(256), zEdge = new Uint8Array(256), zEM = new Uint32Array(256);
  function alloc(w, h) {
    if (w !== W || h !== H) {
      W = w; H = h; const n = w * h;
      gk = new Uint8Array(n); gm = new Uint16Array(n); /* Round 13b: material ids go past 255 in a long session (shop, wardrobe, games) — a Uint8 wrapped them into other colours (the bongo drums) */ gv = new Float32Array(n); gt = new Float32Array(n); gu = new Float32Array(n);
      gz = new Uint8Array(n); gcol = new Uint32Array(n); gside = new Int8Array(n); gla = new Float32Array(n); glb = new Float32Array(n); gq = new Uint8Array(n); mark = new Uint8Array(n); gslot = new Uint8Array(n);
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
  function newZ(kind, edge, em) { const z = ++zc; zKind[z] = kind; zEdge[z] = edge === undefined ? 1 : edge; zEM[z] = em || 0; return z; }
  function put(i, z, kind, mat, v, t, u, side, la, lb) { gk[i] = kind; gm[i] = mat; gv[i] = v; gz[i] = z; gt[i] = t; gu[i] = u; gside[i] = side; gla[i] = la; glb[i] = lb; }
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
        put(y * W + x, z, kind, mat, v, ny * 0.5 + 0.5, nx, o.side || 0, px / S, py / S);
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
      let best = 9, bnx = 0, bny = 0, bvb = 0;
      for (const e of E) { const nx = (x + 0.5 - e[0]) / e[2], ny = (y + 0.5 - e[1]) / e[3]; const d = nx * nx + ny * ny; if (d <= 1 && d - e[4] < best) { best = d - e[4]; bnx = nx; bny = ny; bvb = e[4]; } }
      if (best === 9) continue;
      let v = lit(bnx, bny) + (o.vb || 0);
      put(y * W + x, z, kind, mat, v, bny * 0.5 + 0.5, bnx, o.side || 0, (x + 0.5 - OX) / S, (y + 0.5 - OY) / S);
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
      const v = (o.flat !== undefined ? o.flat - cross / rr * 0.1 : lit(bdx / rr, bdy / rr)) + (o.vb || 0);
      put(y * W + x, z, kind, mat, v, tpos, cross / rr, o.side || 0, tpos * tot / S, cross / S);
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
      const nx = (x + 0.5 - cx) / hw * 0.85; const v = lit(nx, -0.15) + (o.vb || 0) - ((y - y0) / Math.max(1, y1 - y0)) * (o.vgrad || 0);
      put(y * W + x, z, kind, mat, v, (y - y0) / Math.max(1, y1 - y0), nx, 0, (x - cx) / S, (y - y0) / S);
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
      put(y * W + x, z, kind, mat, v, (qy - Y0) / (Y1 - Y0), (qx - cx) / hw, 0, (qx - OX) / S, (qy - OY) / S);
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
      if (m.tex === 2) { const n = PX.hash(Math.floor(gla[i] / 7 + PX.hash(0, Math.floor(glb[i] / 1.6), gz[i]) * 5), Math.floor(glb[i] / 1.6), gz[i] + 3); if (n < 0.22) v -= 0.11; else if (n > 0.9) v += 0.07; }
      else if (m.tex === 3) v += PX.bayer(x, y) * 0.13;
      else if (m.tex === 4) { const n = PX.hash(x >> 1, y >> 1, gz[i]); if (n < 0.2) v -= 0.08; else if (n > 0.85) v += 0.06; }
      if (m.tex === 1) {
        const la = gla[i] * NS, lb = glb[i] * NS; let n;
        if (k === K.ARM || k === K.LEG || k === K.TAIL) n = PX.hash(Math.round(lb * 1.25), Math.floor(la / 2.4), gz[i]);
        else n = PX.hash(Math.floor(la + lb * 0.45), Math.floor(lb / 2.3), gz[i] * 7 + 1);
        if (n < 0.17) v -= 0.18 * NA; else if (n > 0.83) v += 0.16 * NA;
      }
      let q = quant(v);
      if (SHADOW_RECV[k]) {
        const z = gz[i];
        if ((x > 0 && y > 0 && gz[i - W - 1] > z && SHADOW_CAST[gk[i - W - 1]] && gk[i - W - 1] !== k) || (x > 0 && y > 1 && gz[i - 2 * W - 1] > z && SHADOW_CAST[gk[i - 2 * W - 1]] && gk[i - 2 * W - 1] !== k)) q = Math.max(1, q - 1);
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
        // v93 selective colored outline (selout) on sunlit top-left fur/skin edges for soft 32-bit plush warmth
        const soft = (bm === M.fur || bm === M.furL || bm === M.skin || bm === M.skinD) &&
          ((x + 1 < W && gk[i + 1]) || (y + 1 < H && gk[i + W])) && !(x > 0 && gk[i - 1]) && !(y > 0 && gk[i - W]);
        oc[i] = mats[bm].ramp[soft ? 1 : 0];
      }
    }
    for (let i = 0; i < W * H; i++) if (mark[i]) { gcol[i] = oc[i]; gk[i] = 31; gz[i] = 0; }
  }
  // decal helpers (pixel coords)
  const toPX = (mx) => Math.floor(OX + mx * S), toPY = (my) => Math.floor(OY + my * S);
  function dpx(x, y, col, allow) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (allow && !(allow & (1 << gk[i]))) return; gcol[i] = col; if (curSlot) gslot[i] = curSlot; }
  const hx = PX.hex;
  const C = { eyeP: hx('#1a100c'), eyeI: hx('#301d14'), eyeL: hx('#66412b'), eyeH: hx('#ffffff'), eyeH2: hx('#e2cbb6'), line: hx('#3e2a1f'), mouthIn: hx('#441c1f'), tongue: hx('#c95e6e'), tongueL: hx('#e48592'), blush: hx('#e69a94'), blushL: hx('#f3b8ae'), dirt: hx('#5d4838'), dirtD: hx('#47362a'), clothDirt: hx('#634b39'), clothDirtD: hx('#473427'), clothDirtL: hx('#8c7763'), clothDirtLD: hx('#6f5b4a'), white: hx('#ffffff'), sweat: hx('#8fd3ff'), sweatD: hx('#4a9fd8'), tear: hx('#7cc6ff') };
  const FACE_OK = bit(K.FACE, K.HEAD, K.NOSE, K.TUFT, 31), FACE_ONLY = bit(K.FACE);

  function drawEye(cx, cy, r, side, e) {
    // cx,cy pixel center (float); e: {mode, look:[lx,ly], lid: [a,b] }
    const mode = e.mode || 'open';
    if (r < 2.3 && (mode === 'open' || mode === 'wide')) {
      const lx = e.look ? Math.round(e.look[0] * 0.7) : 0, ly = e.look ? Math.round(e.look[1] * 0.5) : 0;
      const x0 = Math.round(cx - 1) + lx, y0 = Math.round(cy - 1.5) + ly; const lidOn = e.lid && e.lid[0] > -0.55;
      for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 2; xx++) dpx(x0 + xx, y0 + yy, (yy === 0 && lidOn) ? C.line : (yy === 2 && xx === 1 ? C.eyeI : C.eyeP), FACE_OK);
      if (!lidOn) dpx(x0, y0, C.eyeH, FACE_OK); else dpx(x0, y0 + 1, C.eyeI, FACE_OK);
      return;
    }
    if (mode === 'closed' || mode === 'happy' || mode === 'sleep') {
      const sgn = mode === 'happy' ? -1 : 1; let py = null;
      for (let x = Math.round(cx - r); x <= Math.round(cx + r) - 1; x++) {
        const dx = (x + 0.5 - cx) / r; const y = Math.round(cy + (mode === 'happy' ? 0.5 * r : 0.15 * r) + sgn * (1 - dx * dx) * 0.55 * r - (mode === 'happy' ? 0.5 * r : 0));
        dpx(x, y, C.line, FACE_OK); if (py !== null && Math.abs(py - y) > 1) for (let yy = Math.min(py, y) + 1; yy < Math.max(py, y); yy++) dpx(x, yy, C.line, FACE_OK); py = y;
      }
      return;
    }
    if (mode === 'dizzy') { const R = Math.max(1.5, r * 0.85); for (let t = -R; t <= R; t += 0.5) { dpx(cx + t, cy + t, C.line, FACE_OK); dpx(cx + t, cy - t, C.line, FACE_OK); } return; }
    const rr = mode === 'wide' ? r * 1.12 : r; const lx = (e.look ? e.look[0] : 0) * Math.max(0.6, r * 0.28), ly = (e.look ? e.look[1] : 0) * Math.max(0.5, r * 0.22);
    const pr = rr * (mode === 'wide' ? 0.42 : 0.7);
    for (let y = Math.floor(cy - rr - 1); y <= Math.ceil(cy + rr); y++) for (let x = Math.floor(cx - rr - 1); x <= Math.ceil(cx + rr); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy; const d = Math.hypot(dx, dy); if (d > rr) continue;
      let col = C.eyeI;
      if (Math.hypot(dx - lx * 0.8, dy - ly * 0.8) <= pr) col = C.eyeP;
      else if (d > rr * 0.55 && (dx * 0.6 + dy * 0.8) / d > 0.5) col = C.eyeL;
      if (e.lid) { const sx = dx * side; const lidY = e.lid[0] * rr + e.lid[1] * sx; if (dy < lidY - 1) col = mats[M.skin].ramp[3]; else if (dy < lidY) col = C.line; }
      dpx(x, y, col, FACE_OK);
    }
    // highlights
    const hl = !e.lid || e.lid[0] < -0.55;
    if (hl) {
      const hx0 = Math.round(cx - rr * 0.42 + lx * 0.5 - 0.5), hy0 = Math.round(cy - rr * 0.45 + ly * 0.5 - 0.5);
      dpx(hx0, hy0, C.eyeH, FACE_OK); if (r >= 2.6) { dpx(hx0 + 1, hy0, C.eyeH, FACE_OK); dpx(hx0, hy0 + 1, C.eyeH, FACE_OK); }
      if (r >= 2.6) dpx(Math.round(cx + rr * 0.35), Math.round(cy + rr * 0.3), C.eyeH2, FACE_OK);
    }
  }
  function lineCurve(xa, xb, fy, col, allow) { // pixel x range, fy(x)->y
    let py = null;
    for (let x = Math.round(xa); x <= Math.round(xb); x++) { const y = Math.round(fy(x + 0.5)); dpx(x, y, col, allow); if (py !== null && Math.abs(py - y) > 1) { const st = py < y ? 1 : -1; for (let yy = py + st; yy !== y; yy += st) dpx(x - (st > 0 ? 0 : 0), yy, col, allow); } py = y; }
  }

  // ---------- poses ----------
  const POSES = {
    idle: { l: [-17, -15], r: [17, -15] }, wave: { l: [-17, -15], r: [25, -84] }, up: { l: [-23, -90], r: [23, -90] },
    eat: { l: [-17, -15], r: [6, -57, 1] }, ear: { l: [-17, -15], r: [19, -66, 1] }, scratch: { l: [-17, -15], r: [9, -84, 1] },
    hips: { l: [-19, -33], r: [19, -33] }, belly: { l: [-8, -30, 1], r: [8, -30, 1] }, cover: { l: [-6, -68, 1], r: [6, -68, 1] },
    liftLow: { l: [-18, -42], r: [18, -42] }, liftHigh: { l: [-21, -92], r: [21, -92] },
    drumL: { l: [-13, -27], r: [19, -40] }, drumR: { l: [-19, -40], r: [13, -27] }, drumBoth: { l: [-13, -27], r: [13, -27] },
    balloon: { l: [-17, -15], r: [11, -95] }, catch: { l: [-23, -78], r: [23, -78] }, fall: { l: [-27, -66], r: [27, -66] },
    hold: { l: [-7, -40, 1], r: [7, -40, 1] }, think: { l: [-17, -15], r: [5, -54, 1] }, shrug: { l: [-24, -46], r: [24, -46] },
  };
  const CLOTHES = {
    // slot, material, extras
    tshirt: { slot: 'top', mat: 'red', sl: 0.4, print: 'banana' }, tank: { slot: 'top', mat: 'white', sl: 0, tank: 1 },
    hoodie: { slot: 'top', mat: 'green', sl: 0.86, hood: 1, pocket: 1 }, sailor: { slot: 'top', mat: 'white', sl: 0.62, stripes: 'navy' },
    hawaii: { slot: 'top', mat: 'teal', sl: 0.36, flowers: 1 }, tux: { slot: 'top', mat: 'black', sl: 0.88, tux: 1 },
    foncor_hoodie: { slot: 'top', mat: 'black', sl: 0.86, hood: 1, pocket: 1, foncor: 1 },
    cyber_jacket: { slot: 'top', mat: 'black', sl: 0.88, open: 1, cyber: 1 },
    kimono: { slot: 'top', mat: 'maroon', sl: 0.72, kimono: 1 },
    royal_robe: { slot: 'top', mat: 'royal', sl: 0.88, robe: 1 },
    sweats: { slot: 'bottom', mat: 'navy2', full: 1, lampas: 1 }, shorts: { slot: 'bottom', mat: 'denim', full: 0 },
    cargo: { slot: 'bottom', mat: 'khaki', full: 1 },
    royal_pants: { slot: 'bottom', mat: 'royal', full: 1, lampas: 1 },
    slippers: { slot: 'feet', mat: 'maroon' }, sneakers: { slot: 'feet', mat: 'white', sole: 'red' },
    leather: { slot: 'top', mat: 'leather', sl: 0.88, open: 1 }, keds: { slot: 'feet', mat: 'blue', sole: 'white', toe: 1 }, // Round 17
    cyber_boots: { slot: 'feet', mat: 'black', sole: 'neon', toe: 1 },
    golden_boots: { slot: 'feet', mat: 'gold', sole: 'yellow' },
  };

  // ---------- hair (plush yarn fur) ----------
  // puffy mop of curls (lumps) + a few loose yarn wisps at the silhouette, like the shaggy plush
  const MOPL = [[-112, 0.86, 3.3], [-95, 0.9, 3.8], [-78, 0.9, 4.2], [-61, 0.9, 4.5], [-44, 0.88, 4.7], [-27, 0.86, 4.6], [-10, 0.87, 4.9],
    [7, 0.86, 4.7], [24, 0.88, 4.8], [41, 0.87, 4.5], [58, 0.9, 4.6], [75, 0.9, 4.2], [92, 0.9, 3.8], [109, 0.86, 3.3]];
  const WISP = [[-100, 3.0, 0.9], [-70, 3.8, -1.1], [-48, 3.2, 1.2], [-20, 4.2, -1.0], [-2, 3.4, 1.3], [16, 4.4, -1.2], [33, 3.0, 1.0], [52, 3.9, -1.3], [80, 3.4, 1.1], [104, 2.8, -0.9]];
  function hairMop(hc, hr, hat) {
    const pt = (ad, fr) => { const a = ad * Math.PI / 180; return [hc[0] + Math.sin(a) * hr[0] * fr, hc[1] - Math.cos(a) * hr[1] * fr]; };
    // back row first (crown), then sides
    const order = MOPL.map((m, i) => i).sort((a, b) => Math.abs(MOPL[a][0]) - Math.abs(MOPL[b][0]));
    for (const i of order) {
      const [ad, fr, r0] = MOPL[i]; if (hat && Math.abs(ad) < 72) continue;
      if (AGEH < 1 && Math.abs(ad) > 20 && PX.hash(i, 6, 91) > 0.22 + 0.78 * AGEH) continue; // babies: thin hair, grows into a mop
      const r = r0 * (0.74 + 0.26 * AGEH);
      const jx = (PX.hash(i, 1, 91) - 0.5) * 1.2, jy = (PX.hash(i, 2, 91) - 0.5) * 1.0;
      const [x, y] = pt(ad, fr); ell(x + jx, y + jy, r * (1.04 + 0.1 * PX.hash(i, 3, 91)), r * (0.92 + 0.1 * PX.hash(i, 4, 91)), K.TUFT, M.fur, { edge: 0, sp: { n: 7, a: 0.7, seed: 50 + i } });
    }
    if (S < 0.62 || AGEH < 0.45) return;
    for (let i = 0; i < WISP.length; i++) {
      const [ad, len, bend] = WISP[i]; if (hat && Math.abs(ad) < 72) continue; if (AGEH < 0.9 && i % 3 === 0) continue;
      if (S < 0.8 && (i & 1)) continue;
      const a = ad * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), px = -dy, py = dx;
      const [x0, y0] = pt(ad, 1.12); const r0 = S < 0.8 ? 1.25 : 1.05;
      tube([[x0 - dx * 1.5, y0 - dy * 1.5, r0], [x0 + dx * len * 0.5 + px * bend, y0 + dy * len * 0.5 + py * bend, r0 * 0.8], [x0 + dx * len + px * bend * 0.3, y0 + dy * len + py * bend * 0.3 + 0.6, 0.55]], K.TUFT, M.fur, { edge: 0, seed: 71 + i });
    }
  }
  // fringe: small curls along the hairline over the forehead + two loose strands (kept above the eyes)
  const FRL = [[-9.2, 2.2], [-6.6, 2.6], [-3.8, 2.4], [-1.1, 2.7], [1.6, 2.5], [4.3, 2.6], [7.0, 2.4], [9.4, 2.1]];
  function fringe(bob, f) {
    const top = (x) => -68.3 + bob - 6.6 * Math.sqrt(Math.max(0, 1 - (x / (10.2 + 0.6 * f)) ** 2));
    for (let i = 0; i < FRL.length; i++) {
      const [x, r] = FRL[i]; if (AGEH < 0.3 ? Math.abs(x) > 4.5 : AGEH < 0.6 && (i & 1)) continue; const y = top(x) - 1.4 + (PX.hash(i, 5, 93) - 0.5) * 0.8;
      ell(x, y, r * 1.08, r * 0.92, K.TUFT, M.fur, { edge: 0, vb: -0.04 });
    }
    if (S < 0.8 || AGEH < 0.6) return;
    tube([[-2.2, top(-2.2) - 1.2, 1.05], [-1.2, top(-1.2) + 1.6, 0.8], [-1.9, top(-1.9) + 3.1, 0.5]], K.TUFT, M.fur, { edge: 0, seed: 81 });
    tube([[6.6, top(6.6) - 1.0, 1.0], [7.6, top(7.6) + 1.2, 0.75], [8.6, top(8.6) + 2.2, 0.5]], K.TUFT, M.fur, { edge: 0, seed: 82 });
  }

  // the plush's stitched mouth: two long stitches meeting just right of centre with a small step down,
  // left one dips gently, right one starts lower and rises to the corner (wonky, uneven smile)
  function stitchSmile(mw, ym, f) {
    const L = OX - mw * S, Rr = OX + mw * S, xc = OX + 0.6 * S, step = Math.max(1, Math.round(0.75 * S));
    const yL = (x) => OY + (ym + 0.75 - 2.2 * Math.pow(Math.min(1, (xc - x) / (xc - L)), 1.7)) * S;
    const yR = (x) => OY + (ym + 0.75 - 2.75 * Math.pow(Math.min(1, (x - xc) / (Rr - xc)), 1.45)) * S + step;
    let py = null;
    const put1 = (x, y) => { dpx(x, y, C.line, FACE_ONLY); if (py !== null && Math.abs(py - y) > 1) { const st = py < y ? 1 : -1; for (let yy = py + st; yy !== y; yy += st) dpx(x, yy, C.line, FACE_ONLY); } py = y; };
    const xa = Math.round(L), xb = Math.round(Rr) - 1, xk = Math.floor(xc);
    for (let x = xa; x <= xk; x++) put1(x, Math.round(yL(x + 0.5)));
    py = null; // the right stitch starts a pixel lower and overlaps the left one by a pixel
    for (let x = xk; x <= xb; x++) put1(x, Math.round(yR(x + 0.5)));
    if (S >= 1.6) { py = null; for (let x = xa + 1; x <= xb - 1; x++) dpx(x, Math.round((x <= xk ? yL(x + 0.5) : yR(x + 0.5))) + 1, C.line, FACE_ONLY); }
  }

  // ---------- main compose ----------
  function compose(p) {
    const s = p.s || 1, f = Math.max(0, Math.min(1, p.f || 0));
    // age 0 = newborn baby ... 1 = adult: bigger head & eyes, thinner hair; the head is scaled around the neck
    const age = p.age === undefined ? 1 : Math.max(0, Math.min(1, p.age)), kh = 1 + 0.32 * (1 - age); AGEH = age;
    const w = Math.ceil(124 * s) + 8, h = Math.ceil(140 * s) + 8;
    alloc(w, h); zc = 0; S = s; OX = Math.floor(w / 2); OY = h - Math.ceil(5 * s) - 2;
    const bob = (p.bob || 0) / s;   // pixel bob -> model
    // p.hx: the head shifts sideways (head shake) — in screen pixels, scaled a little with the size so even a tiny baby shows it
    const OY0 = OY, OX0 = OX, HX = Math.round((p.hx || 0) * Math.max(0.6, s)), PIV = -49 + bob; const hOn = () => { S = s * kh; OY = OY0 + PIV * s * (1 - kh); OX = OX0 + HX; }, hOff = () => { S = s; OY = OY0; OX = OX0; };
    const hmy = (my) => PIV + (my - PIV) * kh; // head model y -> body model y
    const cl = p.cloth || {}; const top = CLOTHES[cl.top], bot = CLOTHES[cl.bottom], feet = CLOTHES[cl.feet];
    const pose = POSES[p.pose || 'idle'] || POSES.idle; const armL = p.armL || pose.l, armR = p.armR || pose.r;
    const legs = p.legs || 'stand';
    // geometry
    const hc = [0, -67 + bob], hr = [17 + 2.2 * f, 15 + 0.8 * f];
    const bc = [0, -35 + 2 * f + bob * 0.5], br = [12 + 12.5 * f, 16.5 + 3.2 * f];
    const ec = [0, -28.5 + 3.2 * f + bob * 0.4], er = [5 + 16.5 * f, 6 + 12 * f];
    const shY = -47 + bob, shX = 9.5 + 8 * f;
    const hipX = 5 + 5 * f, ankX = 8 + 6 * f;
    const SM = s * kh < 0.8; const ym = -55.6 + bob - (SM ? 1.3 : 0); // mouth line
    const fatX = 11 * f;
    // p.back: seen from behind (walking off to the fridge / the PC chair / the wardrobe): no face or belly, the arms go behind the body, the tail over it
    const back = !!p.back;
    // tail
    const tp = p.tail || 0; const sw = Math.sin(tp) * 3, sw2 = Math.sin(tp - 0.9) * 4;
    const tail = () => {
      if (p.tail === -1) return; const m = back ? -1 : 1;
      // short shaggy tail with a little hook (the plush's tail is short and thin)
      const pts = [[4, -22, 2.2], [14, -17, 2.1], [22 + fatX, -16.5 + sw * 0.2, 1.9], [26.5 + fatX + sw2 * 0.3, -20 + sw * 0.5, 1.7], [27.5 + fatX + sw2 * 0.6, -25 + sw * 0.7, 1.5], [25.5 + fatX + sw2 * 0.8, -28.5 + sw * 0.8, 1.3]];
      tube(pts.map(([x, y, r]) => [x * m, y, r]), K.TAIL, M.fur, { jit: 1.0, seed: 11 });
    };
    if (!back) tail();
    // legs
    let lankY = -6, lhip = -24, rankY = -6;
    let lAnk = [-ankX, -6], rAnk = [ankX, -6];
    if (legs === 'tuck') { lAnk = [-ankX - 2, -13]; rAnk = [ankX + 2, -13]; }
    else if (legs === 'spread') { lAnk = [-ankX - 5, -7]; rAnk = [ankX + 5, -7]; }
    else if (legs === 'kick') { lAnk = [-ankX - 1, -6]; rAnk = [ankX + 3, -12]; }
    else if (legs === 'walkL') { lAnk = [-ankX + 1, -10]; } // walking: one foot lifted a little under the body
    else if (legs === 'walkR') { rAnk = [ankX - 1, -10]; }
    else if (legs === 'hidden') { lAnk = null; }
    if (lAnk) {
      tube([[-hipX, -24, 5 + 1.3 * f], [lAnk[0], lAnk[1], 4.6 + f]], K.LEG, M.fur, { jit: 1.0, seed: 21, side: -1 });
      tube([[hipX, -24, 5 + 1.3 * f], [rAnk[0], rAnk[1], 4.6 + f]], K.LEG, M.fur, { jit: 1.0, seed: 22, side: 1 });
      ell(lAnk[0] - 1, lAnk[1] + 2.6, 7 + 0.8 * f, 4.3, K.FOOT, M.skinD, { side: -1 });
      ell(rAnk[0] + 1, rAnk[1] + 2.6, 7 + 0.8 * f, 4.3, K.FOOT, M.skinD, { side: 1 });
    }
    const hood = () => { if (top && top.hood) tube([[-13 - 4 * f, -52 + bob, 4.6], [0, -48 + bob, 5], [13 + 4 * f, -52 + bob, 4.6]], K.HOOD, M[top.mat], { edge: 1 }); };
    // arms
    const arm = (hand, side, front) => {
      const sh = [side * shX, shY];
      const mid = [(sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2]; const dx = hand[0] - sh[0], dy = hand[1] - sh[1]; const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len, ny = dx / len; if (nx * side < 0) { nx = -nx; ny = -ny; }
      const bend = Math.min(6, len * 0.16);
      const ctrl = [mid[0] + nx * bend, mid[1] + ny * bend];
      const pts = bez(sh, ctrl, hand, 8, 4.4 + 0.6 * f, 3.7);
      tube(pts, K.ARM, M.fur, { jit: 1.15, seed: 31 + side, side });
      ell(hand[0], hand[1] + (hand[1] > shY ? 1.2 : -1.0), 4.4, 4.9, K.HAND, M.skinD, { side });
      return { sh, ctrl, hand };
    };
    const aL = [armL[0] - (armL[1] > -45 ? fatX : 0), armL[1] + bob], aR = [armR[0] + (armR[1] > -45 ? fatX : 0), armR[1] + bob];
    const armsInfo = {};
    if (back) { armsInfo.l = arm(aL, -1); armsInfo.r = arm(aR, 1); } // from behind both arms are behind the body: only what sticks out shows
    else hood(); // hood (behind head)
    // Round 17: the cape hangs behind him (from the front only its sides show past the body); from behind it covers his back
    const capeCloth = () => { if (cl.neck !== 'cape') return; const w0 = shX + 1.5, w1 = br[0] + 5.5; polyPart([[-w0, -50 + bob], [w0, -50 + bob], [w1, -11], [w1 * 0.5, -9.5], [0, -10.6], [-w1 * 0.5, -9.5], [-w1, -11]], K.ACC, back ? M.cape : M.capeIn); }; // its dark lining shows from the front
    if (!back) capeCloth();
    // body + belly
    ell(bc[0], bc[1], br[0], br[1], K.BODY, M.fur, { sp: { n: 18, a: 1.6, seed: 5, mask: (t) => (t < -2.2 || t > -0.9) ? 1 : 0.15 } });
    if (f > 0.12 && !back) ell(ec[0], ec[1], er[0], er[1], K.BELLY, M.furL, { edge: 1, em: bit(K.LEG, K.FOOT, K.TAIL), vb: 0.05 });
    if (back) { hood(); tail(); capeCloth(); }
    else { if (!armL[2]) armsInfo.l = arm(aL, -1); if (!armR[2]) armsInfo.r = arm(aR, 1); }
    // ears + head (head space)
    hOn();
    ell(-hr[0] - 0.5, hc[1] + 1.5, 5.4, 5.6, K.EAR, M.skin, { side: -1 }); ell(hr[0] + 0.5, hc[1] + 1.5, 5.4, 5.6, K.EAR, M.skin, { side: 1 });
    ell(hc[0], hc[1], hr[0], hr[1], K.HEAD, M.fur, { sp: { n: 24, a: 2.1, seed: 9, rot: 0.5, mask: (t) => (t > 0.5 && t < 2.6) ? 0.25 : 1 } });
    const hatOn = !!(cl.hat && cl.hat !== 'headband' && cl.hat !== 'headphones'); // Round 17: headphones keep his hair
    // shaggy yarn mop like the plush: many loopy strands around the crown + wisps over the ears
    if (!hatOn) hairMop(hc, hr, false); else hairMop(hc, hr, true);
    if (back) { // the back of the head: the yarn mop goes all the way down (thinner on babies)
      const n = AGEH < 0.45 ? 4 : 10;
      for (let i = 0; i < n; i++) { const a = PX.hash(i, 1, 33) * Math.PI * 2, r = Math.sqrt(PX.hash(i, 2, 33)) * 0.66, rr = (3.4 + PX.hash(i, 3, 33)) * (0.74 + 0.26 * AGEH);
        if (hatOn && Math.sin(a) < -0.2) continue; ell(hc[0] + Math.cos(a) * hr[0] * r, hc[1] - 1 + Math.sin(a) * hr[1] * r * 0.9, rr, rr * 0.9, K.TUFT, M.fur, { edge: 0, sp: { n: 7, a: 0.7, seed: 60 + i } }); }
    } else {
      const faceL = [[0, -68.3 + bob, 10.2 + 0.6 * f, 6.6], [0, -59.3 + bob, 14.4 + 2.4 * f, 9.3 + 1.1 * f, 0.15]];
      if (f > 0.45) faceL.push([0, -52.6 + bob + 1.2 * f, 6 + 8 * f, 1.5 + 2.6 * (f - 0.45) / 0.55, 0.05]);
      ellU(faceL, K.FACE, M.skin, { edge: 1 });
      ellU([[0, -65.5 + bob, 1.75, 2.3], [0, -63.3 + bob, 2.65, 2.1]], K.NOSE, M.skin, { edge: 0, vb: 0.12 });
      if (!hatOn) fringe(bob, f);
    }
    if (!hatOn && age < 0.5) { const tt = hc[1] - hr[1]; tube([[0.4, tt + 1.2, 1.5], [1.2, tt - 2.6, 1.2], [3.2, tt - 4.4, 0.95], [4.9, tt - 3.4, 0.7]], K.TUFT, M.fur, { edge: 0, seed: 79 }); } // baby curl
    // hats & neck accessories (parts)
    drawHatParts(cl.hat, hc, hr, p.t || 0, back);
    hOff();
    if (cl.neck === 'bib' && !back) { // Round 17: a baby bib on the chest (a blue rim, white cloth)
      ell(0, -43.2 + bob, 10.4 + 3 * f, 8.8, K.ACC, M.babyblue, { edge: 1, clip: (mx, my) => my >= -50.5 + bob }); ell(0, -43.6 + bob, 9 + 2.8 * f, 7.4, K.ACC, M.white, { edge: 0, clip: (mx, my) => my >= -49.6 + bob });
    }
    if (cl.neck === 'bib' && back) tube([[-7, -50 + bob, 1.2], [7, -50 + bob, 1.2]], K.ACC, M.babyblue);
    if (cl.neck === 'cape') { // Round 17: the legend's cape — a red collar over the shoulders with a gold clasp (the cloth itself is behind him)
      tube([[-shX - 1.5, -49.5 + bob, 2.4], [0, -50.5 + bob, 2.2], [shX + 1.5, -49.5 + bob, 2.4]], K.ACC, M.cape, { edge: 1 });
      if (!back) ell(0, -49.6 + bob, 2.3, 2.3, K.ACC, M.gold);
    }
    if (cl.neck === 'scarf') {
      const sm = M.red; tube([[-11 - 3.5 * f, -51.5 + bob, 2.9], [0, -49.2 + bob, 3.1], [11 + 3.5 * f, -51.5 + bob, 2.9]], K.ACC, sm, { edge: 1 });
      if (!back) tube([[6, -50 + bob, 2.6], [8, -40 + bob, 2.5]], K.ACC, sm, { edge: 1 });
    }
    if (!back) { if (armL[2]) armsInfo.l = arm(aL, -1); if (armR[2]) armsInfo.r = arm(aR, 1); }

    // ----- clothing recolor (before shading) -----
    const hem = -19.5 - 13.5 * smooth(0.3, 1.0, f), waist = -23 + 1.5 * f;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = gk[i]; if (!k) continue; const mx = (x + 0.5 - OX) / S, my = (y + 0.5 - OY) / S;
      if (k === K.HOOD) gslot[i] = SL.top;
      else if (k === K.HAT) gslot[i] = SL.hat;
      else if (k === K.ACC) gslot[i] = SL.neck;
      if (top && (k === K.BODY || k === K.BELLY || (k === K.ARM && gt[i] < top.sl))) {
        let ok = k === K.ARM || my <= (k === K.BELLY ? hem : hem + 1.5);
        if (top.tank && (k === K.BODY || k === K.BELLY)) { const yy = my - bob, ax = Math.abs(mx), inner = shX - 6.4;
          if (yy < -38) { const t = (yy + 47) / 9; if (ax < inner * Math.sqrt(Math.max(0, 1 - t * t))) ok = false; }
          if (yy < -40 && ax > shX - 2.4 + (yy + 47) * 1.1) ok = false; }
        if (ok) { let mm = M[top.mat]; if (top.stripes && (Math.floor((my - bob) / 2.2) & 1)) mm = M[top.stripes]; if (top.tux && !back && k !== K.ARM && Math.abs(mx) < 1.2 + Math.max(0, (my - (-50 + bob))) * 0.32 && my < -30 + bob) mm = M.white; if (top.open && !back && k !== K.ARM && Math.abs(mx) < 1.8 + Math.max(0, (my - (-50 + bob))) * 0.09) mm = M.white; gm[i] = mm; gslot[i] = SL.top; if (mats[mm].fur === 0) gv[i] = gv[i] * 0.9 + 0.08; }
      }
      if (bot && (k === K.LEG || (k === K.BODY && my >= waist))) {
        const legOk = k === K.LEG ? (bot.full || gt[i] < 0.6) : true;
        if (legOk) { gm[i] = M[bot.mat]; gslot[i] = SL.bottom; if (bot.lampas && k === K.LEG && gu[i] * gside[i] < -0.45 && gu[i] * gside[i] > -0.85) gm[i] = M.white; }
      }
      if (feet && k === K.FOOT) { gm[i] = (feet.sole && my > -2.2) ? M[feet.sole] : M[feet.mat]; gslot[i] = SL.feet; }
    }
    shadePass(); edgePass(); outlinePass();

    // ----- decals -----
    const R = mats[M.skin].ramp, RD = mats[M.skinD].ramp;
    // ear inner
    if (!back) { hOn(); for (const sd of [-1, 1]) { const ex = toPX(sd * (hr[0] + 0.9)) + 0.5, ey = OY + (hc[1] + 1.8) * S; const rr = 3.1 * S; for (let y = Math.floor(ey - rr); y <= Math.ceil(ey + rr); y++) for (let x = Math.floor(ex - rr); x <= Math.ceil(ex + rr); x++) { const d = Math.hypot((x + 0.5 - ex) / rr, (y + 0.5 - ey) / (rr * 1.1)); if (d <= 1) dpx(x, y, d > 0.55 || (x + 0.5 - ex) * sd < 0 ? R[2] : R[1], bit(K.EAR)); } } hOff(); }
    // toe & thumb seams (front only)
    if (!back) {
    if (lAnk && !feet) for (const [a, sd] of [[lAnk, -1], [rAnk, 1]]) { const fx = toPX(a[0] + sd * 1 - sd * 1.4), fy = toPY(a[1] + 2.6); for (let yy = 0; yy < Math.max(2, Math.round(3.4 * S)); yy++) dpx(fx, fy + yy, RD[1], bit(K.FOOT)); }
    if (feet && feet.sole && lAnk) for (const [a] of [[lAnk], [rAnk]]) { const fx = toPX(a[0]), fy = toPY(a[1] + 0.8); dpx(fx - 1, fy, hx('#9aa0aa'), bit(K.FOOT)); dpx(fx + 1, fy, hx('#9aa0aa'), bit(K.FOOT)); dpx(fx, fy + 1, hx('#9aa0aa'), bit(K.FOOT)); }
    for (const sd of [-1, 1]) { const ai = sd < 0 ? armsInfo.l : armsInfo.r; if (!ai) continue; const hh = ai.hand; if (hh[1] > -45) { const x = toPX(hh[0] - sd * 1.2), y = toPY(hh[1] + 1.8); dpx(x, y, RD[1], bit(K.HAND)); dpx(x, y + 1, RD[1], bit(K.HAND)); if (S > 0.8) dpx(x, y + 2, RD[1], bit(K.HAND)); } }
    // nose detail
    hOn(); { const nx = toPX(0), ny = toPY(-63.4 + bob); const nr = Math.max(1, Math.round(2.8 * S)); for (let x = nx - nr + 1; x <= nx + nr - 2; x++) dpx(x, ny + Math.max(1, Math.round(2.2 * S)) + 0, R[2], FACE_ONLY); dpx(nx - Math.max(1, Math.round(1.2 * S)), ny - Math.round(1 * S), R[5], bit(K.NOSE)); } hOff();
    // belly button
    const showBB = f > 0.33 && (!top || ec[1] + er[1] * 0.35 > hem);
    if (showBB) { const bx = toPX(0), by = toPY(ec[1] + er[1] * 0.38); dpx(bx, by, mats[M.furL].ramp[1], bit(K.BELLY)); dpx(bx - 1, by, mats[M.furL].ramp[2], bit(K.BELLY)); dpx(bx, by - 1, mats[M.furL].ramp[2], bit(K.BELLY)); }
    } // front only
    // dirt (only on uncovered skin/fur pixels so clean clothes stay spotless)
    if (p.dirt > 0.05) { const n = Math.ceil(p.dirt * 9); for (let k2 = 0; k2 < n; k2++) { if (k2 % 3 === 0) hOn(); else hOff(); const a = PX.hash(k2, 3, 77), b = PX.hash(k2, 9, 77); let mx, my; if (k2 % 3 === 0) { mx = (a - 0.5) * 26; my = -76 + b * 8; } else { mx = (a - 0.5) * (br[0] * 1.6); my = bc[1] - br[1] * 0.6 + b * br[1] * 1.4; } const cx = OX + mx * S, cy = OY + (my + bob) * S, rr = (1.3 + PX.hash(k2, 5, 7) * 1.4) * S; for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr - 1); x <= cx + rr + 1; x++) { if (x < 0 || y < 0 || x >= W || y >= H || gslot[y * W + x]) continue; const d = Math.hypot((x + 0.5 - cx) / (rr * 1.3), (y + 0.5 - cy) / rr); if (d <= 1 && PX.hash(x, y, 5) > 0.15) dpx(x, y, d > 0.6 ? C.dirt : C.dirtD, bit(K.BODY, K.BELLY, K.HEAD, K.ARM, K.LEG)); } } }
    hOff();
    // cloth decals (prints, pocket, chain, bow tie are on the front)
    if (!back) {
    if (top) { curSlot = SL.top; clothDecals(top, bc, br, ec, er, hem, bob, f); curSlot = 0; }
    curSlot = SL.neck;
    if (cl.neck === 'chain') { const cy0 = -49.2 + bob; for (let x = Math.round(-8.5 - 2.5 * f); x <= Math.round(8.5 + 2.5 * f); x++) { const yy = cy0 + 0.045 * x * x * (1 - f * 0.3); const px = toPX(x), py = toPY(yy); dpx(px, py, (x & 1) ? hx('#ffe27a') : hx('#c98f12'), 0); if (S > 0.8) dpx(px, py + 1, hx('#8a5c08'), 0); } const pxc = toPX(0), pyc = toPY(cy0 + 3); [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [1, 2], [-1, 2]].forEach(([a, b]) => dpx(pxc + a, pyc + b, (a + b) & 1 ? hx('#ffe27a') : hx('#e8b830'), 0)); }
    if (cl.neck === 'diamond_chain') {
      const cy0 = -49.2 + bob;
      for (let x = Math.round(-9 - 2.5 * f); x <= Math.round(9 + 2.5 * f); x++) {
        const yy = cy0 + 0.045 * x * x * (1 - f * 0.3);
        const px = toPX(x), py = toPY(yy);
        dpx(px, py, (x & 1) ? hx('#ffffff') : hx('#b0c4de'), 0);
      }
      const pxc = toPX(0), pyc = toPY(cy0 + 3.2);
      [[-1, 0], [0, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2], [0, 3]].forEach(([a, b]) => {
        dpx(pxc + a, pyc + b, (a === 0 && b === 0) ? hx('#ffffff') : hx('#00f0ff'), 0);
      });
      dpx(pxc, pyc + 1, hx('#ffffff'), 0);
    }
    if (cl.neck === 'medal') {
      const cy0 = -49 + bob, px0 = toPX(0);
      for (let y = toPY(cy0); y <= toPY(cy0 + 4); y++) {
        for (let x = -2; x <= 2; x++) dpx(px0 + x, y, (x < 0 ? hx('#3b6fd8') : hx('#d8453f')), 0);
      }
      const pyc = toPY(cy0 + 5.5);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy <= 5) dpx(px0 + dx, pyc + dy, (dx === -1 && dy === -1) ? hx('#ffffff') : hx('#e8b830'), 0);
      }
    }
    if (cl.neck === 'tie') { // Round 17: a school tie — a knot under the chin, a long striped blade down the chest
      const CB = bit(K.BODY, K.BELLY, K.ACC), tx = toPX(0), y0 = toPY(-49 + bob), y1 = toPY(-34.5 + bob + 2 * f), kn = Math.max(2, Math.round(1.8 * S)), red = hx('#d8453f'), rd = hx('#8f2422'), nv = hx('#2f4a8a');
      for (let y = y0; y < y0 + kn + 1; y++) for (let x = tx - kn; x <= tx + kn - 1; x++) dpx(x, y, y === y0 ? red : rd, CB);
      for (let y = y0 + kn + 1; y <= y1; y++) { const k2 = (y - y0) / Math.max(1, y1 - y0), hw2 = Math.max(1, Math.round((1.4 + 1.9 * Math.min(1, k2 * 1.3)) * S * (y > y1 - 2 ? 0.5 : 1)));
        for (let x = tx - hw2; x <= tx + hw2 - 1; x++) dpx(x, y, ((x + y) % 4 === 0) ? nv : (x === tx - hw2 ? rd : red), CB); }
    }
    if (top && top.open) { // Round 17: the jacket's zip edges and the collar
      curSlot = SL.top;
      const CB = bit(K.BODY, K.BELLY), y0 = toPY(-49 + bob), y1 = toPY(hem - 0.5), sv = hx('#c8ccd4'), dk = mats[M.leather].ramp[0];
      for (let y = y0 + 1; y <= y1; y++) { const my2 = (y + 0.5 - OY) / S, hw2 = (1.8 + Math.max(0, my2 - (-50 + bob)) * 0.09) * S; dpx(Math.floor(OX - hw2) - 1, y, (y & 1) ? sv : dk, CB); dpx(Math.ceil(OX + hw2), y, (y & 1) ? sv : dk, CB); }
      for (const sd of [-1, 1]) for (let a = 0; a < Math.round(3 * S); a++) dpx(OX + sd * (Math.round(3.4 * S) + a) - (sd > 0 ? 1 : 0), y0 + a, dk, CB);
    }
    curSlot = SL.feet;
    if (feet && feet.toe && lAnk) for (const a of [lAnk, rAnk]) { const fx = toPX(a[0]), fy = toPY(a[1] + 1.6), r2 = Math.max(1, Math.round(1.6 * S)); for (let x = fx - r2; x <= fx + r2; x++) dpx(x, fy, hx('#f4f2ee'), bit(K.FOOT)); dpx(fx, fy - 1, hx('#f4f2ee'), bit(K.FOOT)); } // Round 17: keds' white toe caps
    curSlot = SL.neck;
    if (cl.neck === 'bowtie' || (top && top.tux)) { curSlot = top && top.tux && cl.neck !== 'bowtie' ? SL.top : SL.neck; const bx = toPX(0), by = toPY(-48.6 + bob); const col = cl.neck === 'bowtie' ? hx('#d8453f') : hx('#1e1a22'), cd = cl.neck === 'bowtie' ? hx('#8f2422') : hx('#000000'); const sc = Math.max(1, Math.round(S * 1.2)); for (let a = -3 * sc; a <= 3 * sc; a++) { const hh = Math.round(Math.abs(a) * 0.55) + (Math.abs(a) < sc ? 0 : 0); for (let b = -hh; b <= hh; b++) dpx(bx + a, by + b, Math.abs(a) < sc ? cd : (b === -hh || b === hh ? cd : col), 0); } }
    curSlot = 0;
    }
    // face: eyes, mouth, blush, stubble (head space)
    hOn();
    if (!back) {
    const ex = 5, eyY = -68.4 + bob, eR = Math.max(1.6, 3.35 * S) * (1 + 0.12 * (1 - age));
    const ee = p.eyes || {}; const mode = ee.mode || 'open';
    let lid = ee.lid || null;
    if (!lid && mode === 'open' && f >= 0.72 && age >= 1 && !ee.noSkuf) lid = [-0.25, 0];
    for (const sd of [-1, 1]) drawEye(OX + sd * ex * S + (sd > 0 ? 0 : 0), OY + eyY * S, eR, sd, { mode, look: ee.look, lid });
    const mw = (11.6 + 1.6 * f) * (SM ? 0.84 : 1), mouth = p.mouth || 'smile', open = p.open || 0;
    const MY = (mx) => OY + (ym + (mouth === 'frown' ? 1.6 - 2.6 * (1 - (mx / mw) ** 2) : -1.3 + 2.5 * (1 - (mx / (mw)) ** 2))) * S;
    if (f >= 0.72 && age >= 1 && !p.noStubble) { for (let y = toPY(ym - 2.5); y <= toPY(ym + 5); y++) for (let x = toPX(-mw - 1); x <= toPX(mw + 1); x++) if (PX.hash(x - OX, y - OY, 3) < 0.2) dpx(x, y, R[2], FACE_ONLY); }
    if (mouth === 'open' || mouth === 'talk' || mouth === 'laugh') {
      const a = mouth === 'laugh' ? 1 : open; const cx = OX, cy = OY + (ym + 1.4 + 1.8 * a) * S, rx = (3.2 + 2.6 * a) * S, ry = (0.9 + 2.9 * a) * S;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) { const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d > 1) continue; let col = C.mouthIn; if ((y + 0.5 - cy) / ry > 0.25) col = (y + 0.5 - cy) / ry > 0.62 || Math.abs(x + 0.5 - cx) > rx * 0.55 ? C.tongue : C.tongueL; dpx(x, y, col, FACE_ONLY); }
    }
    if (mouth === 'o') { const cx = OX, cy = OY + (ym + 1.2) * S, r1 = Math.max(1.2, 2.1 * S); for (let y = Math.floor(cy - r1 - 1); y <= cy + r1; y++) for (let x = Math.floor(cx - r1 - 1); x <= cx + r1; x++) { const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 0.9); if (d <= r1) dpx(x, y, d > r1 - 1 ? C.line : C.mouthIn, FACE_ONLY); } }
    else if (mouth === 'flat') lineCurve(OX - 5 * S, OX + 5 * S - 1, () => OY + (ym + 0.6) * S, C.line, FACE_ONLY);
    else if (mouth === 'wavy') lineCurve(OX - 6 * S, OX + 6 * S - 1, (x) => OY + (ym + 0.6 + Math.sin((x - OX) / S * 1.1) * 0.9) * S, C.line, FACE_ONLY);
    else if (mouth === 'chew') lineCurve(OX - 6.5 * S, OX + 6.5 * S - 1, (x) => OY + (ym + 0.4 + 1.2 * (1 - ((x - OX) / S / 6.5) ** 2)) * S, C.line, FACE_ONLY);
    if (mouth === 'smile') stitchSmile(mw, ym, f);
    else if (mouth !== 'o' && mouth !== 'flat' && mouth !== 'wavy' && mouth !== 'chew') {
      const xa = OX - mw * S, xb = OX + mw * S - 1;
      lineCurve(xa, xb, (x) => { const mx = (x - OX) / S; let yy = MY(mx); if (Math.abs(mx) < 0.8 / S && mouth === 'smile') yy -= 1; return yy; }, C.line, FACE_ONLY);
    }
    if (f > 0.5) { const cw = 3.5 + 6 * f; lineCurve(OX - cw * S, OX + cw * S - 1, (x) => OY + (ym + 4.4 + 0.8 * f + 1.3 * (1 - (((x - OX) / S) / cw) ** 2)) * S, R[2], FACE_ONLY); }
    if (p.blush) for (const sd of [-1, 1]) { const bx = toPX(sd * (8.7 + 0.9 * f)), by = toPY(ym - 3.6); for (let a = -1; a <= 1; a++) dpx(bx + a, by, a === 0 ? C.blushL : C.blush, FACE_ONLY); if (S > 0.8) { dpx(bx - 1, by + 1, C.blush, FACE_ONLY); dpx(bx + 1, by + 1, C.blush, FACE_ONLY); dpx(bx, by + 1, C.blush, FACE_ONLY); } }
    if (p.tear) { const tx = toPX(-6.5), ty = toPY(eyY + 3); dpx(tx, ty, C.tear, 0); dpx(tx, ty + 1, C.tear, 0); dpx(tx - 1, ty + 1, C.sweat, 0); }
    if (p.sweat) { const tx = toPX(hr[0] - 2), ty = toPY(hc[1] - 6); dpx(tx, ty, C.white, 0); dpx(tx, ty + 1, C.sweat, 0); dpx(tx - 1, ty + 2, C.sweat, 0); dpx(tx, ty + 2, C.sweat, 0); dpx(tx, ty + 3, C.sweatD, 0); }
    curSlot = SL.glasses; drawGlasses(cl.glasses, eyY, hr, bob); curSlot = 0;
    }
    curSlot = SL.hat; drawHatDecals(cl.hat, hc, hr, p.t || 0, back); curSlot = 0;
    hOff();
    if (p.cDirt) drawClothDirt(p.cDirt, br, hem, waist, bob, hc, hr, lAnk, rAnk, hOn, hOff);

    // output
    const cv = PX.canvas(W, H), cctx = cv.getContext('2d');
    const anyCloth = !!(cl.top || cl.bottom || cl.feet || cl.hat || cl.glasses || cl.neck);
    const eyeMode = (p.eyes && p.eyes.mode) || 'open';
    const useSheet = !anyCloth && !back && legs === 'stand' && (!p.pose || p.pose === 'idle') && f < 0.25 && (!p.mouth || p.mouth === 'smile') &&
      !p.dirt && !p.cDirt && !p.tear && !p.sweat && !(p.hx) && (eyeMode === 'open' || eyeMode === 'closed' || eyeMode === 'happy') &&
      typeof CSPR !== 'undefined' && CSPR.frame('abibyan', 0);
    if (useSheet) {
      const fi = eyeMode === 'closed' ? 2 : (eyeMode === 'happy' || p.blush) ? 3 : ((p.bob || 0) > 0 ? 1 : 0);
      const fr = CSPR.frame('abibyan', fi);
      const th = Math.max(24, Math.round(100 * s)), tw = Math.max(18, Math.round(th * fr.w / fr.h));
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(fr.cv, Math.round(OX - tw / 2), Math.round(OY - th + 1), tw, th);
    } else {
      const id = new ImageData(new Uint8ClampedArray(gcol.buffer.slice(0)), W, H); cctx.putImageData(id, 0, 0);
    }
    return { cv, w: W, h: H, ox: OX, oy: OY, s,
      mouth: { x: 0, y: hmy(ym) * s }, head: { x: 0, y: hmy(hc[1]) * s, rx: hr[0] * kh * s, ry: hr[1] * kh * s }, nose: { x: 0, y: hmy(-63.4 + bob) * s, r: 4.6 * kh * s }, age, body: { x: 0, y: bc[1] * s, rx: br[0] * s, ry: br[1] * s },
      belly: { x: 0, y: ec[1] * s, rx: er[0] * s, ry: er[1] * s }, handR: armsInfo.r ? { x: armsInfo.r.hand[0] * s, y: armsInfo.r.hand[1] * s } : null, handL: armsInfo.l ? { x: armsInfo.l.hand[0] * s, y: armsInfo.l.hand[1] * s } : null,
      armL: armsInfo.l ? { sh: [armsInfo.l.sh[0] * s, armsInfo.l.sh[1] * s], ctrl: [armsInfo.l.ctrl[0] * s, armsInfo.l.ctrl[1] * s], hand: [armsInfo.l.hand[0] * s, armsInfo.l.hand[1] * s] } : null,
      armR: armsInfo.r ? { sh: [armsInfo.r.sh[0] * s, armsInfo.r.sh[1] * s], ctrl: [armsInfo.r.ctrl[0] * s, armsInfo.r.ctrl[1] * s], hand: [armsInfo.r.hand[0] * s, armsInfo.r.hand[1] * s] } : null };
  }
  function smooth(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function drawHatParts(hat, hc, hr, t, back) {
    if (!hat) return; const top = hc[1] - hr[1]; const hw = hr[0];
    if (hat === 'cap') { ell(0, top + 5.5, hw * 0.84, 8.2, K.HAT, M.red, { clip: (mx, my) => my <= top + 6.5 }); ell(-1, top + 6.8, hw * 0.92, 2.6, K.HAT, M.red, { vb: -0.06, clip: (mx, my) => my >= top + 5.2 }); }
    else if (hat === 'ushanka') {
      ell(0, top + 5, hw * 0.98, 9, K.HAT, M.brownfur, { clip: (mx, my) => my <= top + 7, sp: { n: 14, a: 1.0, seed: 3 } });
      tube([[-hw * 0.95, top + 11, 3.4], [hw * 0.95, top + 11, 3.4]], K.HAT, M.sheep, { edge: 1, jit: 0.8 });
      tube([[-hw - 0.5, top + 11, 4.2], [-hw - 1.5, top + 22, 3.8]], K.HAT, M.sheep, { edge: 1, jit: 0.8, seed: 5 });
      tube([[hw + 0.5, top + 11, 4.2], [hw + 1.5, top + 22, 3.8]], K.HAT, M.sheep, { edge: 1, jit: 0.8, seed: 6 });
    }
    else if (hat === 'crown') {
      const z0 = top + 7; const pts = [[-0.62, 0], [-0.62, -10], [-0.4, -4.5], [-0.2, -12], [0, -5.5], [0.2, -12], [0.4, -4.5], [0.62, -10], [0.62, 0]];
      polyPart(pts.map(([a, b]) => [a * hw * 1.05, z0 + b]), K.HAT, M.gold);
    }
    else if (hat === 'cowboy') { box(-hw * 0.62, top - 7, hw * 0.62, top + 4, K.HAT, M.tan, { clip: (mx, my) => !(my < top - 5 && Math.abs(mx) < 2.5) && !(my < top - 6 && Math.abs(mx) > hw * 0.5) }); ell(0, top + 4.6, hw * 1.5, 3.4, K.HAT, M.tan, { vb: 0.05 }); }
    else if (hat === 'propeller') { ell(0, top + 5.5, hw * 0.86, 8.4, K.HAT, M.yellow, { clip: (mx, my) => my <= top + 8 }); }
    else if (hat === 'tophat') { box(-hw * 0.56, top - 13, hw * 0.56, top + 4, K.HAT, M.black); ell(0, top + 4.3, hw * 1.08, 2.7, K.HAT, M.black, { vb: 0.05 }); }
    else if (hat === 'nightcap') {
      ell(0, top + 5.8, hw * 0.9, 8.6, K.HAT, M.navy, { clip: (mx, my) => my <= top + 8 });
      tube([[-3, top - 0.5, 6.2], [6, top - 6.5, 4.6], [14, top - 7.5, 3.4], [20, top - 3, 2.4], [22, top + 2, 1.8]], K.HAT, M.navy);
      tube([[-hw * 0.94, top + 8.2, 2.6], [0, top + 7.2, 2.8], [hw * 0.94, top + 8.2, 2.6]], K.HAT, M.sheep, { edge: 1, jit: 0.7 });
      ell(22.5, top + 4.6, 3.6, 3.6, K.HAT, M.sheep, { sp: { n: 10, a: 0.8, seed: 9 } });
    }
    // Round 17: the stage gifts — a baby bonnet with a frill and ties, a soft panama, headphones, a felt fedora
    else if (hat === 'bonnet') {
      const fl = (mx) => top + 8.6 + Math.pow(Math.min(1, Math.abs(mx) / hw), 2) * 12; // the lower edge: over the forehead, down over the ears at the sides
      ell(0, top + 9, hw * 1.08, 13, K.HAT, M.babyblue, { clip: (mx, my) => my <= fl(mx) });
      tube([-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => [k * hw * 0.98, fl(k * hw * 0.98) - 0.6, 1.9]), K.HAT, M.white, { edge: 1, jit: 0.6 });
      for (const sd of [-1, 1]) tube([[sd * hw * 0.84, fl(hw * 0.84) + 1, 1], [sd * 2.6, hc[1] + hr[1] + 1.6, 0.9]], K.HAT, M.babyblue);
      ell(-2.2, hc[1] + hr[1] + 2, 2.2, 1.5, K.HAT, M.babyblue); ell(2.2, hc[1] + hr[1] + 2, 2.2, 1.5, K.HAT, M.babyblue);
    }
    else if (hat === 'panama') {
      ell(0, top + 5.5, hw * 0.86, 8.4, K.HAT, M.khaki, { clip: (mx, my) => my <= top + 8 });
      tube([[-hw * 0.86, top + 7.4, 1.4], [0, top + 6.4, 1.5], [hw * 0.86, top + 7.4, 1.4]], K.HAT, M.navy);
      ell(0, top + 9, hw * 1.34, 3, K.HAT, M.khaki, { vb: 0.06, clip: (mx, my) => my >= top + 7.4 });
    }
    else if (hat === 'headphones') {
      tube([[-hw - 1.2, top + 13, 1.5], [-hw * 0.72, top + 2.4, 1.7], [0, top - 1.4, 1.9], [hw * 0.72, top + 2.4, 1.7], [hw + 1.2, top + 13, 1.5]], K.HAT, M.black);
      for (const sd of [-1, 1]) { ell(sd * (hw + 0.8), hc[1] + 1.2, 4.4, 5.6, K.HAT, M.red, { side: sd }); ell(sd * (hw + 2.6), hc[1] + 1.2, 1.6, 3.4, K.HAT, M.black, { side: sd }); }
    }
    else if (hat === 'fedora') {
      box(-hw * 0.64, top - 6, hw * 0.64, top + 4, K.HAT, M.felt, { clip: (mx, my) => !(my < top - 4 && Math.abs(mx) < 2.2) && !(my < top - 5 && Math.abs(mx) > hw * 0.52) });
      box(-hw * 0.64, top + 0.6, hw * 0.64, top + 3.4, K.HAT, M.black);
      ell(0, top + 4.6, hw * 1.32, 2.8, K.HAT, M.felt, { vb: 0.05 });
    }
    else if (hat === 'headband') { tube([[-hw * 0.98, top + 10.5, 2.3], [0, top + 8.6, 2.4], [hw * 0.98, top + 10.5, 2.3]], K.HAT, M.red); tube([[hw * 0.9, top + 10.5, 1.6], [hw + 5, top + 15, 1.4]], K.HAT, M.red); tube([[hw * 0.9, top + 10.8, 1.5], [hw + 3, top + 17, 1.3]], K.HAT, M.red); }
    else if (hat === 'halo') {
      const z0 = top - 8;
      tube([[-hw * 0.65, z0, 1.4], [0, z0 - 2, 1.6], [hw * 0.65, z0, 1.4], [0, z0 + 2, 1.6], [-hw * 0.65, z0, 1.4]], K.HAT, M.gold);
    }
    else if (hat === 'viking') {
      ell(0, top + 5, hw * 0.94, 9, K.HAT, M.iron || M.silver, { clip: (mx, my) => my <= top + 8 });
      tube([[-hw * 0.94, top + 7.5, 1.8], [0, top + 6.5, 2.0], [hw * 0.94, top + 7.5, 1.8]], K.HAT, M.gold);
      tube([[-hw * 0.75, top + 4, 2.4], [-hw * 1.15, top - 2, 2.0], [-hw * 1.35, top - 11, 1.2], [-hw * 1.25, top - 16, 0.6]], K.HAT, M.white);
      tube([[hw * 0.75, top + 4, 2.4], [hw * 1.15, top - 2, 2.0], [hw * 1.35, top - 11, 1.2], [hw * 1.25, top - 16, 0.6]], K.HAT, M.white);
    }
    else if (hat === 'sombrero') {
      ell(0, top - 2, hw * 0.65, 11, K.HAT, M.khaki, { clip: (mx, my) => my <= top + 6 });
      ell(0, top + 7, hw * 1.55, 3.8, K.HAT, M.khaki);
      tube([[-hw * 1.55, top + 8.5, 1.2], [0, top + 8.5, 1.4], [hw * 1.55, top + 8.5, 1.2]], K.HAT, M.red);
    }
    else if (hat === 'beret') {
      ell(2, top + 4, hw * 1.12, 6.5, K.HAT, M.black);
      tube([[2, top - 2.5, 0.8], [2, top - 5, 0.6]], K.HAT, M.black);
    }
    else if (hat === 'party_hat') {
      polyPart([[0, top - 16], [-hw * 0.52, top + 6], [hw * 0.52, top + 6]], K.HAT, M.pink);
      ell(0, top - 17, 2.2, 2.2, K.HAT, M.yellow);
    }
    else if (hat === 'bday_hat') {
      polyPart([[0, top - 18], [-hw * 0.52, top + 5.5], [hw * 0.52, top + 5.5]], K.HAT, M.yellow);
      ell(0, top + 6.8, hw * 0.72, 3.4, K.HAT, M.white, { vb: 0.05 });
      ell(0, top - 19.5, 3.0, 3.0, K.HAT, M.mint, { sp: { n: 8, a: 0.6, seed: 15 } });
      if (!back) {
        tube([[-hw * 0.48, top + 6.5, 0.8], [-hw * 0.35, hc[1] + hr[1] + 1.2, 0.7]], K.HAT, M.yellow);
        tube([[hw * 0.48, top + 6.5, 0.8], [hw * 0.35, hc[1] + hr[1] + 1.2, 0.7]], K.HAT, M.yellow);
        ell(0, hc[1] + hr[1] + 1.5, 1.4, 1.1, K.HAT, M.yellow);
      }
    }
  }
  function polyPart(pts, kind, mat) {
    const z = newZ(kind, 1); const P = pts.map(([a, b]) => [OX + a * S, OY + b * S]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
      const qx = x + 0.5, qy = y + 0.5; let inside = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (((yi > qy) !== (yj > qy)) && qx < (xj - xi) * (qy - yi) / (yj - yi) + xi) inside = !inside; }
      if (!inside) continue; const nx = (qx - (x0 + x1) / 2) / ((x1 - x0) / 2 + 0.01) * 0.8;
      put(y * W + x, z, kind, mat, lit(nx, -0.2) + 0.05, (qy - y0) / (y1 - y0 + 0.01), nx, 0, (qx - OX) / S, (qy - OY) / S);
    }
  }
  function drawHatDecals(hat, hc, hr, t, back) {
    if (!hat) return; const top = hc[1] - hr[1], hw = hr[0]; const HB = bit(K.HAT);
    if (hat === 'cap' && !back) { const bx = toPX(0), by = toPY(top - 2.4); dpx(bx, by, hx('#ffffff'), HB); dpx(bx - 1, by, hx('#ffffff'), HB); 
      // banana logo
      const lx = toPX(-2), ly = toPY(top + 2); [[0, 1], [1, 2], [2, 2], [3, 2], [4, 1], [3, 1]].forEach(([a, b]) => dpx(lx + a, ly + b, hx('#ffe14d'), HB)); }
    if (hat === 'crown') { const y = toPY(top + 4.5); [[-0.4, '#3fb6ff'], [0, '#ff4d6d'], [0.4, '#3fdc7a']].forEach(([a, c]) => { const x = toPX(a * hw); dpx(x, y, hx(c), HB); dpx(x - 1, y, hx(c), HB); dpx(x, y - 1, hx('#ffffff'), HB); }); for (let x = toPX(-0.6 * hw); x <= toPX(0.6 * hw); x++) dpx(x, toPY(top + 6.4), hx('#9c6a0c'), HB); }
    if (hat === 'nightcap') { [[-6, 2], [3, -2], [9, -5], [-1, 5]].forEach(([a, b]) => { const x = toPX(a), y = toPY(top + b); dpx(x, y, hx('#ffe14d'), HB); }); }
    if (hat === 'cowboy') { for (let x = toPX(-hw * 0.6); x <= toPX(hw * 0.6) - 1; x++) { dpx(x, toPY(top + 1.6), hx('#4a2a14'), HB); dpx(x, toPY(top + 2.6), hx('#5c3418'), HB); } }
    if (hat === 'tophat') { for (let x = toPX(-hw * 0.55); x <= toPX(hw * 0.55) - 1; x++) { dpx(x, toPY(top + 0.5), hx('#c23a3a'), HB); dpx(x, toPY(top + 1.6), hx('#8f2424'), HB); } }
    if (hat === 'propeller') {
      // segments
      for (let y = toPY(top - 3); y <= toPY(top + 8); y++) for (let x = toPX(-hw); x <= toPX(hw); x++) { const i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || gk[i] !== K.HAT) continue; const mx = (x + 0.5 - OX) / S; const seg = Math.floor((mx + hw) / (hw * 0.5)); const cols = [M.red, M.sky, M.green, M.red]; if (seg & 1) gcol[i] = mats[cols[seg]].ramp[gq[i] || 3]; }
      const sx = toPX(0), sy = toPY(top - 3.2); dpx(sx, sy, hx('#3a3540'), 0); dpx(sx, sy - 1, hx('#3a3540'), 0); dpx(sx - 1, sy - 1, hx('#3a3540'), 0);
      const ph = Math.floor(t * 12) % 4; const span = [6, 3, 1, 3][ph] * Math.max(1, S * 1.1); const by = sy - 2;
      for (let a = -Math.round(span); a <= Math.round(span); a++) { dpx(sx + a, by, a < 0 ? hx('#ff4d6d') : hx('#3fb6ff'), 0); if (S > 0.8 && Math.abs(a) > 1) dpx(sx + a, by - 1, a < 0 ? hx('#b52a45') : hx('#1f7fc1'), 0); }
      dpx(sx, by, hx('#ffe14d'), 0);
    }
    if (hat === 'halo') {
      const z0 = toPY(top - 8);
      dpx(toPX(0), z0 - 2, hx('#ffffff'), 0);
      dpx(toPX(-hw * 0.3), z0 - 1, hx('#fff6c8'), 0);
      dpx(toPX(hw * 0.3), z0 - 1, hx('#fff6c8'), 0);
    }
    if (hat === 'sombrero' && !back) {
      const y0 = toPY(top + 7);
      for (let x = toPX(-hw * 1.3); x <= toPX(hw * 1.3); x += 3) {
        dpx(x, y0, hx('#3fb6ff'), HB);
        dpx(x + 1, y0, hx('#ff4d6d'), HB);
      }
    }
    if (hat === 'party_hat' && !back) {
      [[-2, -8], [2, -4], [-1, 0], [3, 2]].forEach(([a, b]) => {
        dpx(toPX(a), toPY(top + b), hx('#ffffff'), HB);
      });
    }
    if (hat === 'bday_hat' && !back) {
      const yRuff = toPY(top + 7.4);
      for (let x = toPX(-hw * 0.7); x <= toPX(hw * 0.7); x += 2) {
        dpx(x, yRuff + (Math.abs(x) % 2 ? 1 : 0), hx('#ffffff'), HB);
        dpx(x, yRuff + 1, hx('#e8e4dc'), HB);
      }
      [
        [-hw * 0.35, top + 4.0, '#fcaec4'],
        [-hw * 0.12, top + 4.8, '#ffea57'],
        [hw * 0.12, top + 4.8, '#8edbd5'],
        [hw * 0.35, top + 4.0, '#fcaec4']
      ].forEach(([mx, my, col]) => {
        const px = toPX(mx), py = toPY(my);
        dpx(px, py, hx(col), HB);
        dpx(px + 1, py, hx(col), HB);
        dpx(px, py - 1, hx('#ffffff'), HB);
      });
      for (let my = top - 15; my <= top + 2; my += 3) {
        const y = toPY(my);
        const span = ((my - (top - 18)) / 23.5) * hw * 0.48;
        for (let mx = -span; mx <= span; mx += 2) {
          dpx(toPX(mx), y, hx('#fff9a6'), HB);
        }
      }
      const ppx = toPX(0), ppy = toPY(top - 19.5);
      dpx(ppx - 1, ppy - 1, hx('#bcf3ef'), HB);
      dpx(ppx, ppy - 1, hx('#ffffff'), HB);
      dpx(ppx + 1, ppy + 1, hx('#58aba5'), HB);
    }
  }
  function clothStain(slotId, n, seed, hOn, hOff, boxFn) {
    for (let k = 0; k < n; k++) {
      const a = PX.hash(k, 3, seed), b = PX.hash(k, 9, seed);
      const [mx, my, rrBase, headSpace] = boxFn(k, a, b);
      if (headSpace) hOn(); else hOff();
      const cx = OX + mx * S, cy = OY + my * S, rr = (rrBase + PX.hash(k, 5, seed + 17) * 1.1) * S;
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) {
        for (let x = Math.floor(cx - rr - 1); x <= cx + rr + 1; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const i = y * W + x; if (gslot[i] !== slotId) continue;
          const d = Math.hypot((x + 0.5 - cx) / (rr * 1.25), (y + 0.5 - cy) / rr);
          if (d <= 1 && PX.hash(x, y, seed + 29) > 0.14) {
            const p32 = gcol[i], lum = (p32 & 0xff) + ((p32 >> 8) & 0xff) + ((p32 >> 16) & 0xff);
            const darkBg = lum < 245;
            gcol[i] = d > 0.55 ? (darkBg ? C.clothDirtL : C.clothDirt) : (darkBg ? C.clothDirtLD : C.clothDirtD);
          }
        }
      }
    }
    hOff();
  }
  function drawClothDirt(cd, br, hem, waist, bob, hc, hr, lAnk, rAnk, hOn, hOff) {
    const q = (sl) => Math.max(0, Math.min(4, cd[sl] | 0));
    if (q('top')) clothStain(SL.top, 1 + q('top') * 2, 113, hOn, hOff, (k, a, b) => {
      const topY = -47 + bob, botY = Math.max(topY + 8, hem - 1);
      return [(a - 0.5) * br[0] * 1.65, topY + b * (botY - topY), 1.35, 0];
    });
    if (q('bottom')) clothStain(SL.bottom, 1 + Math.ceil(q('bottom') * 1.5), 217, hOn, hOff, (k, a, b) => {
      return [(a - 0.5) * br[0] * 1.6, waist + b * Math.max(10, -7 - waist), 1.3, 0];
    });
    if (q('feet') && lAnk) clothStain(SL.feet, 1 + q('feet'), 319, hOn, hOff, (k, a, b) => {
      const ak = (k & 1) ? rAnk : lAnk;
      return [ak[0] + (a - 0.5) * 9, ak[1] + 0.5 + b * 4.5, 1.2, 0];
    });
    if (q('hat')) clothStain(SL.hat, 1 + q('hat'), 421, hOn, hOff, (k, a, b) => {
      const top = hc[1] - hr[1];
      return [(a - 0.5) * hr[0] * 1.4, top - 3 + b * 11, 1.15, 1];
    });
    if (q('neck')) clothStain(SL.neck, 1 + q('neck'), 523, hOn, hOff, (k, a, b) => [(a - 0.5) * 14, -49 + bob + b * 14, 1.1, 0]);
    if (q('glasses')) clothStain(SL.glasses, Math.min(3, q('glasses')), 631, hOn, hOff, (k, a, b) => [(k & 1 ? 5 : -5) + (a - 0.5) * 5, -69 + bob + (b - 0.5) * 3, 0.9, 1]);
  }
  function drawGlasses(g, eyY, hr, bob) {
    if (!g) return; const ok = bit(K.FACE, K.HEAD, K.NOSE, K.TUFT, K.EAR, 31);
    const cy = OY + eyY * S; const ex = 5;
    if (g === 'cyber_visor') {
      const vw = 11.5 * S, vh = 3.6 * S;
      for (let y = Math.floor(cy - vh); y <= Math.ceil(cy + vh); y++) {
        for (let x = Math.floor(OX - vw); x <= Math.ceil(OX + vw); x++) {
          const rx = (x - OX) / vw, ry = (y - cy) / vh;
          if (rx * rx + ry * ry <= 1.0) {
            const col = ry < -0.4 ? hx('#ffffff') : ry > 0.4 ? hx('#00a8cc') : hx('#00f0ff');
            dpx(x, y, col, ok);
          }
        }
      }
      for (const sd of [-1, 1]) for (let a = 0; a < Math.round(3 * S); a++) dpx(Math.round(OX + sd * vw + sd * a), Math.round(cy), hx('#16121a'), ok);
    }
    if (g === 'monocle') {
      const r = 4.2 * S, cx = OX + 5 * S;
      for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) {
        for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d <= r && d > r - 1) dpx(x, y, hx('#e8b830'), ok);
          else if (d <= r - 1 && d > r - 2 && (x - cx < -0.5 && y - cy < -0.5)) dpx(x, y, hx('#ffffff'), ok);
        }
      }
      for (let i = 0; i < Math.round(7 * S); i++) dpx(Math.round(cx + r - 0.5 + Math.sin(i * 0.4) * 1.5), Math.round(cy + r * 0.5 + i), hx('#c89a20'), ok);
    }
    if (g === 'aviator') {
      const aw = 4.8 * S, ah = 3.8 * S;
      for (const sd of [-1, 1]) {
        const cx = OX + sd * 5 * S;
        for (let y = Math.floor(cy - ah * 0.6); y < Math.ceil(cy + ah); y++) {
          for (let x = Math.floor(cx - aw); x < Math.ceil(cx + aw); x++) {
            const rx = (x + 0.5 - cx) / aw, ry = (y + 0.5 - cy) / ah;
            if (rx * rx + (ry > 0 ? ry * 0.8 : ry * 1.2) ** 2 <= 0.85) {
              const col = ry < -0.2 ? hx('#304858') : hx('#182430');
              dpx(x, y, col, ok);
            } else if (rx * rx + (ry > 0 ? ry * 0.8 : ry * 1.2) ** 2 <= 1.05) {
              dpx(x, y, hx('#e8b830'), ok);
            }
          }
        }
        dpx(Math.round(cx - aw * 0.4), Math.round(cy - ah * 0.2), hx('#ffffff'), ok);
      }
      for (let x = Math.round(OX - 1.5 * S); x <= Math.round(OX + 1.5 * S); x++) {
        dpx(x, Math.round(cy - ah * 0.5), hx('#e8b830'), ok);
        dpx(x, Math.round(cy - ah * 0.1), hx('#e8b830'), ok);
      }
    }
    if (g === 'sun' || g === 'pixel') {
      const lw = (g === 'pixel' ? 4.4 : 4.6) * S, lh = (g === 'pixel' ? 2.4 : 2.8) * S;
      for (const sd of [-1, 1]) { const cx = OX + sd * ex * S; for (let y = Math.floor(cy - lh); y < Math.ceil(cy + lh); y++) for (let x = Math.floor(cx - lw); x < Math.ceil(cx + lw); x++) { const ry = (y + 0.5 - cy) / lh, rx = (x + 0.5 - cx) / lw; if (g === 'sun' && rx * rx * 0.4 + ry * ry > 1.05) continue; let col = hx('#16121a'); if (g === 'sun' && ry < -0.45) col = hx('#3b3446'); if (g === 'pixel' && ((Math.floor(x - cx + 50) + Math.floor(y - cy + 50)) % 2 === 0) && rx < -0.2 && ry < 0.1 && rx > -0.75) col = hx('#ffffff'); dpx(x, y, col, ok); }
        if (g === 'sun') { dpx(Math.round(cx - lw * 0.4), Math.round(cy - lh * 0.15), hx('#ffffff'), ok); dpx(Math.round(cx - lw * 0.4) + 1, Math.round(cy - lh * 0.15) - 1, hx('#ffffff'), ok); } }
      const by = Math.round(cy - lh * (g === 'pixel' ? 1 : 0.5)); for (let x = Math.round(OX - ex * S + lw - 1); x <= Math.round(OX + ex * S - lw); x++) dpx(x, by, hx('#16121a'), ok);
      for (const sd of [-1, 1]) for (let a = 0; a < Math.round(3.5 * S); a++) dpx(Math.round(OX + sd * (ex * S + lw) + sd * a - (sd > 0 ? 1 : 0)), by, hx('#16121a'), ok);
      if (g === 'pixel') for (let x = Math.round(OX - ex * S - lw); x < Math.round(OX + ex * S + lw); x++) dpx(x, Math.round(cy - lh) - 1, hx('#16121a'), ok);
    }
    if (g === 'round') {
      const r = 4.3 * S; for (const sd of [-1, 1]) { const cx = OX + sd * ex * S; for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r && d > r - 1) dpx(x, y, hx('#b8862a'), ok); } dpx(Math.round(cx - r * 0.5), Math.round(cy - r * 0.55), hx('#ffffff'), ok); }
      const by = Math.round(cy - 1); dpx(OX - 1, by, hx('#b8862a'), ok); dpx(OX, by, hx('#b8862a'), ok);
    }
  }
  function clothDecals(top, bc, br, ec, er, hem, bob, f) {
    const CB = bit(K.BODY, K.BELLY);
    if (top.print === 'banana') { const bx = toPX(-3), by = toPY(-41 + bob); const sc = Math.max(1, Math.round(S)); const pix = [[0, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 0], [1, 0], [4, 0], [6, -1]]; pix.forEach(([a, b]) => { for (let u = 0; u < sc; u++) for (let v = 0; v < sc; v++) dpx(bx + a * sc + u, by + b * sc + v, a === 6 ? hx('#6b4a1f') : b === 1 ? hx('#e0a91a') : hx('#ffe14d'), CB); }); }
    if (top.flowers) { for (let k = 0; k < 14; k++) { const mx = (PX.hash(k, 1, 9) - 0.5) * br[0] * 1.8, my = -48 + bob + PX.hash(k, 2, 9) * 28; const x = toPX(mx), y = toPY(my); const c = k & 1 ? hx('#ff8fb1') : hx('#ffe14d'); [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const i = (y + b) * W + x + a; if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && gm[i] === M.teal) dpx(x + a, y + b, a === 0 && b === 0 ? hx('#ffffff') : c, CB | bit(K.ARM)); }); } }
    if (top.pocket) { const y0 = toPY(Math.max(hem - 7, -33 + bob)), y1 = toPY(Math.max(hem - 2, -27 + bob)), hw2 = Math.round((5.5 + 4 * f) * S); for (let x = OX - hw2; x <= OX + hw2; x++) { dpx(x, y0, mats[M.green].ramp[1], CB); } for (let y = y0; y <= y1; y++) { dpx(OX - hw2, y, mats[M.green].ramp[1], CB); dpx(OX + hw2, y, mats[M.green].ramp[1], CB); }
      for (const sd of [-1, 1]) for (let a = 0; a < Math.round(5 * S); a++) dpx(OX + sd * Math.round(2.5 * S) - (sd > 0 ? 1 : 0), toPY(-49 + bob) + a, hx('#f2efe6'), CB); }
    if (top.tux) { for (let k = 0; k < 2; k++) dpx(OX, toPY(-42 + bob + k * 4), hx('#1e1a22'), CB); }
    if (top.foncor) {
      const fx = toPX(-4.5), fy = toPY(-42 + bob);
      dpx(fx, fy, hx('#ffffff'), CB); dpx(fx + 1, fy, hx('#ffffff'), CB);
      dpx(fx, fy + 1, hx('#3fb6ff'), CB); dpx(fx + 1, fy + 1, hx('#3fb6ff'), CB);
      dpx(fx + 2, fy, hx('#ffffff'), CB);
    }
    if (top.cyber) {
      const y0 = toPY(-49 + bob), y1 = toPY(hem - 0.5);
      for (let y = y0; y <= y1; y += 2) {
        dpx(OX - Math.round(5 * S), y, hx('#00f0ff'), CB);
        dpx(OX + Math.round(5 * S), y, hx('#00f0ff'), CB);
      }
    }
    if (top.kimono) {
      const y0 = toPY(-49 + bob), y1 = toPY(hem - 2);
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / Math.max(1, y1 - y0);
        dpx(Math.round(OX - 4 * S + k * 3 * S), y, hx('#f0c43a'), CB);
      }
      const by0 = toPY(hem - 6), by1 = toPY(hem - 2);
      for (let y = by0; y <= by1; y++) for (let x = toPX(-br[0] * 0.8); x <= toPX(br[0] * 0.8); x++) dpx(x, y, hx('#1a1620'), CB);
    }
    if (top.robe) {
      const y0 = toPY(-50 + bob), y1 = toPY(-43 + bob);
      for (let y = y0; y <= y1; y++) {
        for (let x = toPX(-br[0] * 0.9); x <= toPX(br[0] * 0.9); x++) {
          const isDot = ((x + y) % 5 === 0) && y > y0 + 1;
          dpx(x, y, isDot ? hx('#16121a') : hx('#f4f4f0'), CB);
        }
      }
      dpx(toPX(0), toPY(-46 + bob), hx('#ffd23a'), CB);
    }
    if (top.tank) { /* armholes rim */ }
  }
  // ---------- generic shaded sprite builder (items, icons, furniture) ----------
  const hcache = {}; const hc = (c) => hcache[c] || (hcache[c] = PX.hex(c));
  const API = { ell, ellU, tube, box, rbox, poly: (pts, kind, mat) => polyPart(pts, kind, mat), bez, M, K,
    mat: (name, base, tex = 0) => cmat(name, base, tex), matR: (name, cols, tex = 0) => defMat(name, cols, tex) };
  const DAPI = { px: (x, y, c) => dpx(x, y, hc(c), 0), pxk: (x, y, c, mask) => dpx(x, y, hc(c), mask), on: (x, y) => x >= 0 && y >= 0 && x < W && y < H && gk[(y | 0) * W + (x | 0)] !== 0,
    shade: (x, y, k) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (!gk[i] || gk[i] === 31) return; const q = Math.max(0, Math.min(5, gq[i] + k)); gcol[i] = mats[gm[i]].ramp[q]; },
    col: (name, q) => mats[M[name]].hx[q], hline: (x0, x1, y, c, mask) => { for (let x = x0; x <= x1; x++) dpx(x, y, hc(c), mask || 0); } };
  function sprite(w, h, draw, decal, o = {}) {
    alloc(w, h); zc = 0; S = o.s || 1; OX = o.ox || 0; OY = o.oy || 0;
    draw(API); shadePass(); edgePass(); if (!o.noOutline) outlinePass();
    if (decal) decal(DAPI);
    const cv = PX.canvas(W, H); cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(gcol.buffer.slice(0)), W, H), 0, 0);
    return cv;
  }
  // ========== v95 COHESIVE PIXEL-ART ABIBYAN (44x64) + REAL WEIGHT WARPING + LIVE ANIMATIONS + ALL ~55 CLOTHES ==========
  const hdCache = new Map(), HD_MAX = 128;
  const hdCompCache = new Map(), HDC_MAX = 48;
  const HD_PX = 20, HD_PY = 18, HD_W = 84, HD_H = 88;
  const rgbOf = (u32) => [u32 & 255, (u32 >> 8) & 255, (u32 >> 16) & 255];

  function drawHDNeckBack(P, cl, cx, ny, wy, bw) {
    if (cl.neck !== 'cape') return;
    const cIn = '#7e1a2c', cOut = '#3d0b14', cEd = '#c8283a', wAdd = Math.round(bw);
    for (let y = ny; y <= wy + 11; y++) {
      const k = (y - ny) / Math.max(1, wy + 11 - ny);
      const hw = Math.round(11 + wAdd + k * 6);
      P.r(cx - hw - 1, y, (hw + 1) * 2, 1, cOut);
      P.r(cx - hw, y, hw * 2, 1, cIn);
      P.r(cx - hw, y, 2, 1, cEd); P.r(cx + hw - 2, y, 2, 1, cEd);
    }
    P.r(cx - 17 - wAdd, wy + 11, (17 + wAdd) * 2, 2, cOut);
  }

  function drawHDNeckFront(P, cl, top, cx, ny, wy, bw) {
    const n = cl.neck, wAdd = Math.max(0, Math.round(bw * 0.5));
    if (n === 'cape') {
      P.r(cx - 11 - wAdd, ny - 1, 22 + wAdd * 2, 4, '#461018'); P.r(cx - 10 - wAdd, ny, 20 + wAdd * 2, 2, '#c8283a');
      P.r(cx - 9 - wAdd, ny, 18 + wAdd * 2, 1, '#ea5466');
      P.r(cx - 2, ny, 4, 4, '#6e4a0c'); P.r(cx - 1, ny + 1, 2, 2, '#f4c842'); P.p(cx - 1, ny + 1, '#fff6be');
    }
    if (n === 'scarf') {
      P.r(cx - 11 - wAdd, ny - 2, 22 + wAdd * 2, 5, '#5a1618'); P.r(cx - 10 - wAdd, ny - 1, 20 + wAdd * 2, 3, '#d8453f');
      P.r(cx - 9 - wAdd, ny - 1, 18 + wAdd * 2, 1, '#f06e66');
      P.r(cx + 4 + wAdd, ny + 2, 5, 10, '#5a1618'); P.r(cx + 5 + wAdd, ny + 2, 3, 9, '#d8453f');
      P.r(cx + 5 + wAdd, ny + 3, 1, 7, '#f06e66');
    }
    if (n === 'bib') {
      P.ell(cx, ny + 6, 8 + wAdd, 6, '#3a5d8a'); P.ell(cx, ny + 6, 7 + wAdd, 5, '#a6cdf2');
      P.ell(cx, ny + 5, 5 + wAdd, 4, '#f8f6f0');
      P.r(cx - 8 - wAdd, ny - 1, 16 + wAdd * 2, 2, '#a6cdf2');
    }
    if (n === 'tie') {
      P.r(cx - 3, ny, 6, 3, '#5a1618'); P.r(cx - 2, ny + 1, 4, 2, '#d8453f');
      for (let y = 0; y < 12; y++) {
        const hw = y < 9 ? Math.round(1 + (y / 9) * 1.6) : Math.max(1, 12 - y);
        P.r(cx - hw - 1, ny + 3 + y, (hw + 1) * 2, 1, '#5a1618');
        for (let x = cx - hw; x < cx + hw; x++) P.p(x, ny + 3 + y, ((x + y) % 4 === 0) ? '#2f4a8a' : '#d8453f');
      }
    }
    if (n === 'bowtie' || (top && top.tux && !n)) {
      const col = n === 'bowtie' ? '#d8453f' : '#26222c', hi = n === 'bowtie' ? '#f27870' : '#464050', dk = '#1c1214';
      for (let a = -5; a <= 5; a++) {
        const hh = Math.max(1, Math.round(Math.abs(a) * 0.45));
        P.r(cx + a, ny + 1 - hh - 1, 1, hh * 2 + 2, dk);
        P.r(cx + a, ny + 1 - hh, 1, hh * 2, Math.abs(a) < 2 ? dk : (a < 0 ? hi : col));
      }
      P.r(cx - 1, ny, 2, 2, hi);
    }
    if (n === 'chain' || n === 'diamond_chain') {
      const isD = n === 'diamond_chain';
      for (let x = -8 - wAdd; x <= 8 + wAdd; x++) {
        const yy = Math.round(ny + 1 + 0.05 * x * x);
        P.p(cx + x, yy, isD ? ((x & 1) ? '#ffffff' : '#9ec2e6') : ((x & 1) ? '#ffe27a' : '#c98f12'));
        P.p(cx + x, yy + 1, isD ? '#4a6480' : '#7a4e08');
      }
      if (isD) {
        P.r(cx - 3, ny + 4, 6, 4, '#3b5878'); P.r(cx - 2, ny + 5, 4, 2, '#00e6ff'); P.p(cx - 1, ny + 5, '#ffffff');
      } else {
        P.r(cx - 2, ny + 4, 4, 4, '#6e4406'); P.r(cx - 1, ny + 5, 2, 2, '#ffe27a'); P.p(cx - 1, ny + 5, '#ffffff');
      }
    }
    if (n === 'medal') {
      P.r(cx - 3, ny, 3, 5, '#3b6fd8'); P.r(cx, ny, 3, 5, '#d8453f');
      P.circ(cx, ny + 7, 3.5, '#6e480a'); P.circ(cx, ny + 7, 2.5, '#f0c43a'); P.p(cx - 1, ny + 6, '#fff5b8');
    }
  }

  function drawHDGlasses(P, g, lx, rx, ey) {
    if (!g) return;
    if (g === 'round') {
      for (const gx of [lx, rx]) {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const d = Math.hypot(dx, dy);
          if (d >= 2.7 && d <= 3.9) P.p(gx + dx, ey + dy, d > 3.3 ? '#5e3c0e' : '#e8ba42');
        }
        P.p(gx - 2, ey - 2, '#ffffff');
      }
      P.r(lx + 3, ey, rx - lx - 6, 1, '#c89626');
    } else if (g === 'sun' || g === 'pixel') {
      const lh = g === 'pixel' ? 2 : 3;
      for (const gx of [lx, rx]) {
        P.r(gx - 4, ey - lh - 1, 9, lh * 2 + 2, '#141018');
        P.r(gx - 3, ey - lh, 7, lh * 2, '#241e2e');
        P.r(gx - 2, ey - lh + 1, 3, 1, g === 'pixel' ? '#ffffff' : '#645c76');
      }
      P.r(lx + 4, ey - lh, rx - lx - 8, 2, '#141018');
      P.r(lx - 7, ey - lh, 4, 1, '#141018'); P.r(rx + 4, ey - lh, 4, 1, '#141018');
    } else if (g === 'aviator') {
      for (const gx of [lx, rx]) {
        P.ell(gx, ey + 1, 4.4, 3.6, '#d8a62a'); P.ell(gx, ey + 1, 3.4, 2.6, '#1c2b3a');
        P.r(gx - 2, ey - 1, 2, 1, '#5a7a92'); P.p(gx - 2, ey - 1, '#ffffff');
      }
      P.r(lx + 3, ey - 2, rx - lx - 6, 1, '#e8b830'); P.r(lx + 3, ey, rx - lx - 6, 1, '#e8b830');
    } else if (g === 'monocle') {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.hypot(dx, dy);
        if (d >= 2.7 && d <= 3.9) P.p(rx + dx, ey + dy, d > 3.3 ? '#6e480a' : '#f0c43a');
      }
      P.p(rx - 2, ey - 2, '#ffffff');
      for (let i = 0; i < 8; i++) P.p(rx + 3 + (i > 4 ? 1 : 0), ey + 2 + i, '#d8a62a');
    } else if (g === 'cyber_visor') {
      P.r(lx - 5, ey - 3, rx - lx + 11, 7, '#14101c');
      P.r(lx - 4, ey - 2, rx - lx + 9, 5, '#00c8e8');
      P.r(lx - 3, ey - 1, rx - lx + 7, 1, '#b8ffff');
      P.r(lx - 3, ey + 2, rx - lx + 7, 1, '#007898');
    }
  }

  function drawHDHat(P, hat, cx, topY) {
    if (!hat) return;
    const y0 = topY + 5; // snugly seated on top of fluffy grey crown!
    if (hat === 'cap') {
      P.ell(cx, y0 + 1, 12, 6.5, '#5a1618'); P.ell(cx, y0 + 1, 11, 5.5, '#d8453f'); P.ell(cx - 1, y0 - 1, 7, 2.5, '#f06e66');
      P.r(cx - 14, y0 + 3, 28, 3, '#5a1618'); P.r(cx - 13, y0 + 4, 26, 2, '#b82e2a'); P.r(cx - 12, y0 + 4, 24, 1, '#e85a54');
      P.r(cx - 2, y0 - 5, 4, 2, '#ffe26a');
    } else if (hat === 'headband') {
      P.r(cx - 12, y0 + 3, 24, 4, '#5a1618'); P.r(cx - 11, y0 + 4, 22, 2, '#d8453f'); P.r(cx - 10, y0 + 4, 20, 1, '#f47a72');
      P.r(cx + 11, y0 + 5, 4, 5, '#d8453f'); P.r(cx + 13, y0 + 6, 3, 4, '#a82c28');
    } else if (hat === 'ushanka') {
      P.ell(cx, y0 + 1, 13, 7, '#3a2214'); P.ell(cx, y0 + 1, 12, 6, '#7a5236');
      P.r(cx - 13, y0 + 2, 26, 5, '#5a4430'); P.r(cx - 12, y0 + 3, 24, 3, '#e2d2b4');
      P.r(cx - 16, y0 + 5, 5, 11, '#5a4430'); P.r(cx - 15, y0 + 6, 3, 9, '#e2d2b4');
      P.r(cx + 11, y0 + 5, 5, 11, '#5a4430'); P.r(cx + 12, y0 + 6, 3, 9, '#e2d2b4');
      P.r(cx - 2, y0 + 3, 4, 3, '#d8453f');
    } else if (hat === 'crown') {
      const gy = y0 + 3;
      P.r(cx - 9, gy - 3, 18, 5, '#6e4608'); P.r(cx - 8, gy - 2, 16, 3, '#f0c43a');
      for (const [px, ph] of [[-7, 7], [-2, 9], [2, 9], [7, 7]]) {
        P.r(cx + px - 1, gy - ph - 1, 3, ph, '#6e4608'); P.r(cx + px, gy - ph, 1, ph - 1, '#ffe26a');
      }
      P.r(cx - 1, gy - 1, 2, 2, '#e24040'); P.r(cx - 6, gy - 1, 2, 2, '#40a8f0'); P.r(cx + 5, gy - 1, 2, 2, '#58c850');
    } else if (hat === 'panama') {
      P.ell(cx, y0, 11, 5.5, '#6e5c36'); P.ell(cx, y0, 10, 4.5, '#e2d09c');
      P.r(cx - 10, y0 + 2, 20, 2, '#2f4a8a');
      P.ell(cx, y0 + 4, 16, 3, '#6e5c36'); P.ell(cx, y0 + 4, 15, 2, '#ebd9a8');
    } else if (hat === 'bonnet') {
      P.ell(cx, y0 + 2, 13, 8, '#3c628c'); P.ell(cx, y0 + 2, 12, 7, '#a6cdf2');
      P.r(cx - 12, y0 + 4, 24, 3, '#ffffff');
    } else if (hat === 'headphones') {
      for (let a = -90; a <= 90; a += 9) {
        const rad = a * Math.PI / 180;
        const hx = Math.round(cx + Math.sin(rad) * 14), hy = Math.round(y0 + 10 - Math.cos(rad) * 14);
        P.r(hx - 1, hy - 1, 3, 3, '#24202a'); P.p(hx, hy, '#585266');
      }
      P.r(cx - 17, y0 + 7, 5, 9, '#24202a'); P.r(cx - 16, y0 + 8, 3, 7, '#d8453f');
      P.r(cx + 12, y0 + 7, 5, 9, '#24202a'); P.r(cx + 13, y0 + 8, 3, 7, '#d8453f');
    } else if (hat === 'fedora' || hat === 'cowboy') {
      const col = hat === 'cowboy' ? '#b87a42' : '#6b5847', dk = '#36261a', brW = hat === 'cowboy' ? 18 : 16;
      P.r(cx - 10, y0 - 5, 20, 9, dk); P.r(cx - 9, y0 - 4, 18, 7, col);
      P.r(cx - 9, y0, 18, 2, hat === 'cowboy' ? '#5a2e14' : '#1e1a24');
      P.ell(cx, y0 + 4, brW, 3, dk); P.ell(cx, y0 + 4, brW - 1, 2, col);
    } else if (hat === 'tophat') {
      P.r(cx - 8, y0 - 11, 16, 15, '#141018'); P.r(cx - 7, y0 - 10, 14, 13, '#2f2b38');
      P.r(cx - 5, y0 - 9, 2, 10, '#4c4658'); P.r(cx - 7, y0, 14, 2, '#c83430');
      P.ell(cx, y0 + 4, 14, 2.8, '#141018'); P.ell(cx, y0 + 4, 13, 1.8, '#2f2b38');
    } else if (hat === 'propeller') {
      P.ell(cx, y0 + 1, 12, 6, '#5a3c12'); P.ell(cx, y0 + 1, 11, 5, '#f0c43a');
      P.r(cx - 9, y0 - 3, 9, 6, '#4f9be0'); P.r(cx, y0 - 3, 9, 6, '#e25850');
      P.r(cx - 1, y0 - 7, 2, 3, '#484852'); P.r(cx - 7, y0 - 8, 15, 2, '#d8453f'); P.r(cx - 1, y0 - 8, 3, 2, '#ffe26a');
    } else if (hat === 'party_hat' || hat === 'bday_hat') {
      const col = hat === 'bday_hat' ? '#e87aa4' : '#4f9be0';
      for (let i = 0; i < 13; i++) {
        const w2 = Math.max(1, Math.round(1 + i * 0.72));
        P.r(cx - w2 - 1, y0 - 9 + i, (w2 + 1) * 2, 1, '#3a2234');
        P.r(cx - w2, y0 - 9 + i, w2 * 2, 1, (i % 4 === 0) ? '#ffe26a' : col);
      }
      P.circ(cx, y0 - 10, 2.5, '#fff6e2');
    } else if (hat === 'beret') {
      P.ell(cx + 1, y0, 14, 5, '#4a1828'); P.ell(cx + 1, y0, 13, 4, '#a83452'); P.ell(cx - 1, y0 - 1, 9, 2, '#ce5272');
      P.r(cx + 1, y0 - 6, 2, 3, '#4a1828');
    } else if (hat === 'sombrero') {
      P.ell(cx, y0 - 2, 9, 7, '#6e5224'); P.ell(cx, y0 - 2, 8, 6, '#e6cb82');
      P.ell(cx, y0 + 4, 19, 3.2, '#6e5224'); P.ell(cx, y0 + 4, 18, 2.2, '#e6cb82');
      P.r(cx - 16, y0 + 4, 32, 1, '#d8453f');
    } else if (hat === 'viking') {
      P.ell(cx, y0 + 1, 13, 6.5, '#2a303c'); P.ell(cx, y0 + 1, 12, 5.5, '#7c8696');
      P.r(cx - 12, y0 + 3, 24, 2, '#e8b830');
      for (const sd of [-1, 1]) {
        P.r(cx + sd * 11 - 2, y0 - 2, 4, 5, '#5a4e3c'); P.r(cx + sd * 11 - 1, y0 - 1, 2, 3, '#f6f0e2');
        P.r(cx + sd * 13 - 1, y0 - 7, 3, 6, '#5a4e3c'); P.r(cx + sd * 13, y0 - 6, 1, 4, '#ffffff');
      }
    } else if (hat === 'halo') {
      for (let a = 0; a < 28; a++) {
        const r = a * Math.PI / 14;
        P.r(Math.round(cx + Math.cos(r) * 10), Math.round(y0 - 9 + Math.sin(r) * 2.5), 2, 1, a % 4 === 0 ? '#ffffff' : '#ffe25a');
      }
    } else if (hat === 'nightcap') {
      P.ell(cx, y0 + 1, 13, 6, '#1c284a'); P.ell(cx, y0 + 1, 12, 5, '#324d8e');
      P.r(cx + 4, y0 - 5, 10, 6, '#324d8e'); P.r(cx + 11, y0 - 2, 6, 5, '#324d8e');
      P.circ(cx + 17, y0 + 2, 3, '#f4efe4');
      P.r(cx - 12, y0 + 3, 24, 3, '#f4efe4');
    }
  }

  function hdSprite(p) {
    if (typeof CSPR === 'undefined') return null;
    const meta = CSPR.abiMeta();
    if (!meta || !meta.zones) return null;
    const cl = p.cloth || {}, eMode = (p.eyes && p.eyes.mode) || 'open', mouth = p.mouth || 'smile';
    const bob = (p.bob || 0) > 0 ? 1 : 0;
    // ALWAYS breathe cleanly between frame 0 and 1 even when happy/blushing!
    const fi = (eMode === 'closed' || eMode === 'sleep') ? 2 : bob;
    const fr = CSPR.frame('abibyan', fi);
    if (!fr) return null;
    const pose = p.pose || 'idle', legs = p.legs || 'stand', noTail = p.tail === -1 ? 1 : 0;
    const fQ = Math.round(Math.max(0, Math.min(1, p.f || 0)) * 10) / 10;
    const tailIdx = noTail ? 0 : (Math.round((p.tail || 0) / (Math.PI / 2)) & 3);
    const lx = (p.eyes && p.eyes.look) ? Math.sign(p.eyes.look[0] || 0) : 0;
    const ly = (p.eyes && p.eyes.look) ? Math.sign(p.eyes.look[1] || 0) : 0;
    const blush = (eMode === 'happy' || p.blush) ? 1 : 0;
    const stubble = (fQ >= 0.72 && (p.age || 0) >= 0.6 && !p.noStubble) ? 1 : 0;
    const dirtQ = p.dirt > 0.05 ? Math.min(3, Math.ceil(p.dirt * 3)) : 0;
    const k = `${fi}|${fQ}|${pose}|${legs}|${tailIdx}|${noTail}|${lx},${ly}|${blush}|${stubble}|${cl.hat||''}.${cl.glasses||''}.${cl.top||''}.${cl.bottom||''}.${cl.neck||''}.${cl.feet||''}|${mouth}|${p.open?1:0}|${eMode}|${dirtQ}|${p.tear?1:0}|${p.sweat?1:0}`;
    let hit = hdCache.get(k);
    if (hit) { hdCache.delete(k); hdCache.set(k, hit); return hit; }

    const c = PX.canvas(HD_W, HD_H), ctx = c.getContext('2d'), P = Painter(ctx);
    const cx = HD_PX + meta.cx, ny = HD_PY + meta.neckY + (bob && fi !== 2 ? 1 : 0), wy = HD_PY + meta.waistY;
    // Real visible pixel-art weight warp: fQ=0 skinny (0.85x), fQ=0.25 normal (1.0x), fQ=0.55 chubby (1.20x), fQ=0.85+ skuf (1.36x+)
    const baseTorsoK = 0.85 + 0.56 * fQ;
    const bellyExtra = Math.max(0, fQ - 0.22) * 0.24;
    const armShift = Math.round((baseTorsoK - 1) * 11 + bellyExtra * 8);
    const bw = Math.max(0, armShift);

    // 1. Back layer (cape)
    if (legs !== 'hidden') drawHDNeckBack(P, cl, cx, ny, wy, bw);

    // 2. Recolor base 44x64 sprite clothing zones FIRST so clothes warp snugly with skinny/chubby/skuf body!
    const top = CLOTHES[cl.top], bot = CLOTHES[cl.bottom], feet = CLOTHES[cl.feet];
    const tmp = PX.canvas(meta.w, meta.h), tx = tmp.getContext('2d');
    tx.drawImage(fr.cv, 0, 0);
    const imgD = tx.getImageData(0, 0, meta.w, meta.h), d = imgD.data, Z = meta.zones;
    const slY = top ? Math.round(meta.armY0 + (meta.armY1 - meta.armY0) * (top.sl || 0)) : 0;
    const applyMat = (idx, matId, forceCol) => {
      if (forceCol) { d[idx] = forceCol[0]; d[idx + 1] = forceCol[1]; d[idx + 2] = forceCol[2]; return; }
      const lum = (d[idx] * 0.3 + d[idx + 1] * 0.59 + d[idx + 2] * 0.11) / 255;
      const ramp = mats[matId].ramp;
      const q = lum < 0.28 ? 0 : Math.max(1, Math.min(5, Math.round((lum - 0.32) / 0.11)));
      const rgb = rgbOf(ramp[q]);
      d[idx] = rgb[0]; d[idx + 1] = rgb[1]; d[idx + 2] = rgb[2];
    };
    for (let y = 0; y < meta.h; y++) {
      for (let x = 0; x < meta.w; x++) {
        const pi = y * meta.w + x, idx = pi * 4;
        if (d[idx + 3] === 0) continue;
        const z = Z[pi];
        if ((legs === 'hidden' && (z === 5 || z === 6 || z === 7)) || (noTail && z === 8)) {
          d[idx + 3] = 0; continue;
        }
        if (top && (z === 2 || ((z === 3 || z === 4) && top.sl > 0 && y <= slY))) {
          let ok = true;
          if (top.tank && z === 2 && y < meta.neckY + 5 && Math.abs(x - meta.cx) < 5) ok = false;
          if (ok) {
            let mm = M[top.mat];
            if (top.stripes && (Math.floor((y - meta.neckY) / 2) & 1)) mm = M[top.stripes];
            if (top.tux && z === 2 && Math.abs(x - meta.cx) < Math.max(1, Math.round((meta.waistY - y) * 0.25)) && y < meta.neckY + 13) mm = M.white;
            if (top.open && z === 2 && Math.abs(x - meta.cx) < 3) mm = M.white;
            const isHem = (z === 2 && y === meta.waistY - 1) || ((z === 3 || z === 4) && y === slY) || (y === meta.neckY);
            if (isHem) applyMat(idx, mm, rgbOf(mats[mm].ramp[0]));
            else applyMat(idx, mm);
          }
        }
        if (bot && (z === 5 || (bot.full && z === 6))) {
          let mm = M[bot.mat];
          if (bot.lampas && ((x > 0 && Z[pi - 1] === 0) || (x + 1 < meta.w && Z[pi + 1] === 0))) mm = M.white;
          const isHem = (!bot.full && y === 52) || (bot.full && y === meta.footY - 1);
          if (isHem) applyMat(idx, mm, rgbOf(mats[mm].ramp[0]));
          else applyMat(idx, mm);
        }
        if (feet && z === 7) {
          let mm = (feet.sole && y >= meta.h - 3) ? M[feet.sole] : M[feet.mat];
          if (feet.toe && y >= meta.h - 4 && y < meta.h - 2 && Math.abs(x - meta.cx) > 5 && Math.abs(x - meta.cx) < 11) mm = M.white;
          applyMat(idx, mm);
        }
      }
    }

    // 3. Pixel-crisp anatomical composition onto HD_W x HD_H with REAL weight warping + LIVE limb/tail animations!
    const outImg = ctx.getImageData(0, 0, HD_W, HD_H), od = outImg.data;
    const putPx = (dx, dy, si) => {
      if (dx < 0 || dy < 0 || dx >= HD_W || dy >= HD_H || d[si + 3] === 0) return;
      const di = (dy * HD_W + dx) * 4;
      od[di] = d[si]; od[di + 1] = d[si + 1]; od[di + 2] = d[si + 2]; od[di + 3] = 255;
    };
    const rowScale = (y) => {
      if (y < meta.neckY) return fQ >= 0.72 && y >= meta.neckY - 7 ? 1.07 : 1.0;
      if (y <= meta.waistY + 5) {
        const u = Math.max(0, Math.min(1, (y - meta.neckY) / Math.max(1, meta.waistY + 4 - meta.neckY)));
        return baseTorsoK + bellyExtra * Math.sin(u * Math.PI);
      }
      return 0.92 + 0.22 * fQ;
    };

    // 3A. Tail (z=8): live wagging short tail!
    if (!noTail) {
      const twx = [0, 1, 0, -1][tailIdx] + Math.max(0, armShift - 1);
      const twy = [-1, 0, 1, 0][tailIdx];
      for (let y = 0; y < meta.h; y++) for (let x = 0; x < meta.w; x++) {
        const pi = y * meta.w + x;
        if (Z[pi] === 8) putPx(HD_PX + x + twx, HD_PY + y + twy, pi * 4);
      }
    }

    // 3B. Legs & Feet (z=5,6,7) with real walking/jumping/kicking stride!
    const legOffL = legs === 'walkL' ? [-1, -2] : legs === 'walkR' ? [0, 1] : legs === 'spread' ? [-2, 0] : legs === 'tuck' ? [0, -2] : [0, 0];
    const legOffR = legs === 'walkR' ? [1, -2] : legs === 'walkL' ? [0, 1] : legs === 'spread' ? [2, 0] : legs === 'kick' ? [2, -3] : legs === 'tuck' ? [0, -2] : [0, 0];
    const legK = 0.92 + 0.22 * fQ;
    for (let y = meta.waistY; y < meta.h; y++) {
      for (let dx = -24; dx <= 24; dx++) {
        const sx = Math.floor(meta.cx + (dx + 0.5) / legK);
        if (sx < 0 || sx >= meta.w) continue;
        const pi = y * meta.w + sx, z = Z[pi];
        if (z !== 5 && z !== 6 && z !== 7) continue;
        const isR = sx >= meta.cx;
        const off = y >= meta.inseamY ? (isR ? legOffR : legOffL) : [0, 0];
        putPx(cx + dx + off[0], HD_PY + y + off[1], pi * 4);
      }
    }

    // 3C. Torso (z=2) with smooth round pixel belly warp!
    for (let y = meta.neckY; y < meta.waistY + 2; y++) {
      const rk = rowScale(y);
      const halfSpan = Math.ceil(16 * rk) + 2;
      for (let dx = -halfSpan; dx <= halfSpan; dx++) {
        const sx = Math.floor(meta.cx + (dx + 0.5) / rk);
        if (sx < 0 || sx >= meta.w) continue;
        const pi = y * meta.w + sx;
        if (Z[pi] === 2) putPx(cx + dx, HD_PY + y, pi * 4);
      }
    }

    // 3D. Arms & Hands (z=3,4,9) with outward belly shift + REAL animated raised/waving/walking poses!
    const armUpL = pose === 'up' || pose === 'catch' || pose === 'fall' || pose === 'drumBoth' || pose === 'drumL' || pose === 'shrug';
    const armUpR = pose === 'wave' || pose === 'up' || pose === 'catch' || pose === 'fall' || pose === 'balloon' || pose === 'scratch' || pose === 'eat' || pose === 'drumBoth' || pose === 'drumR' || pose === 'shrug' || pose === 'ear' || pose === 'think';
    const armIn = pose === 'hold' || pose === 'belly' || pose === 'cover';
    const shY = meta.neckY + 3;
    for (let y = meta.neckY; y < meta.h; y++) {
      for (let x = 0; x < meta.w; x++) {
        const pi = y * meta.w + x, z = Z[pi];
        if (z !== 3 && z !== 4 && z !== 9) continue;
        const isL = x < meta.cx;
        const isUp = isL ? armUpL : armUpR;
        const sd = isL ? -1 : 1;
        let dx = HD_PX + x + sd * armShift;
        let dy = HD_PY + y;
        if (isUp) {
          // Pivot arm pixels cleanly upward around shoulder (y -> shY - (y - shY)*0.85)!
          const relY = y - shY;
          const raiseK = (pose === 'shrug' || pose === 'drumL' || pose === 'drumR' || pose === 'drumBoth') ? 0.55 : 0.92;
          dy = HD_PY + Math.round(shY - relY * raiseK);
          const tilt = (pose === 'eat' || pose === 'scratch' || pose === 'think') ? -sd * Math.round(relY * 0.25) : sd * Math.round(relY * 0.14);
          dx += tilt;
        } else if (armIn) {
          const relY = Math.max(0, y - shY);
          dx -= sd * Math.round(relY * 0.32);
          dy -= Math.round(relY * (pose === 'cover' ? 0.85 : 0.30));
        } else if (legs === 'walkL' || legs === 'walkR') {
          const swing = (legs === 'walkL') === isL ? 2 : -2;
          dy += swing;
        }
        putPx(dx, dy, pi * 4);
      }
    }

    // 3E. Head (z=1) cleanly on top of neck/shoulders (plumper cheeks at full skuf!)
    for (let y = 0; y < meta.neckY + 2; y++) {
      const hk = rowScale(y);
      const halfSpan = Math.ceil(18 * hk) + 2;
      for (let dx = -halfSpan; dx <= halfSpan; dx++) {
        const sx = Math.floor(meta.cx + (dx + 0.5) / hk);
        if (sx < 0 || sx >= meta.w) continue;
        const pi = y * meta.w + sx;
        if (Z[pi] === 1) putPx(cx + dx, HD_PY + y, pi * 4);
      }
    }
    ctx.putImageData(outImg, 0, 0);

    // 4. Garment Details (scaled to 44x64 + dynamic belly width!)
    if (top) {
      if (top.print === 'banana') {
        const bx = cx - 3, by = ny + 6;
        [[0,1],[1,2],[2,2],[3,2],[4,1],[5,0],[1,1],[3,1]].forEach(([a,b]) => P.p(bx + a, by + b, a === 5 ? '#6b4a1f' : b === 2 ? '#e0a91a' : '#ffe14d'));
      }
      if (top.pocket) {
        const pw = 6 + Math.max(0, Math.round(bw * 0.5));
        P.r(cx - pw, wy - 6, pw * 2, 5, '#264d24'); P.r(cx - pw + 1, wy - 5, pw * 2 - 2, 3, mats[M[top.mat]].hx[2]);
        P.r(cx - 3, ny + 1, 1, 5, '#f4f0e4'); P.r(cx + 2, ny + 1, 1, 5, '#f4f0e4');
      }
      if (top.foncor) { P.r(cx - 4, ny + 7, 8, 2, '#ffffff'); P.r(cx - 3, ny + 9, 6, 1, '#3fb6ff'); }
      if (top.flowers) {
        for (const [fx, fy, col] of [[-5,5,'#ff8fb1'],[5,7,'#ffe14d'],[-4,12,'#ffe14d'],[4,13,'#ff8fb1'],[0,9,'#ff8fb1']]) {
          P.r(cx+fx-1, ny+fy, 3, 1, col); P.r(cx+fx, ny+fy-1, 1, 3, col); P.p(cx+fx, ny+fy, '#ffffff');
        }
      }
      if (top.tux) { P.p(cx, ny + 7, '#18141c'); P.p(cx, ny + 11, '#18141c'); }
      if (top.open) { for (let y = ny + 1; y < wy - 1; y += 2) { P.p(cx - 3, y, '#d8dce4'); P.p(cx + 3, y, '#d8dce4'); } }
      if (top.cyber) { for (let y = ny + 1; y < wy - 1; y += 2) { P.p(cx - 5 - bw, y, '#00f0ff'); P.p(cx + 5 + bw, y, '#00f0ff'); } }
      if (top.kimono) {
        for (let i = 0; i < 14; i++) P.p(cx - 4 + Math.round(i * 0.4), ny + i, '#f0c43a');
        P.r(cx - 8 - bw, wy - 4, 16 + bw * 2, 4, '#1a1620'); P.r(cx - 7 - bw, wy - 3, 14 + bw * 2, 1, '#342c3c');
      }
      if (top.robe) {
        P.r(cx - 9 - bw, ny, 18 + bw * 2, 5, '#f6f4ee');
        for (let x = cx - 7 - bw; x <= cx + 7 + bw; x += 4) P.p(x, ny + 2, '#1c1822');
        P.r(cx - 1, ny + 2, 3, 2, '#ffd23a');
      }
    }

    // 5. Dynamic Face Expressions (live eye-look, happy blush, dizzy X, skuf stubble, talking/chewing mouth, tear, sweat, dirt!)
    const eyY = HD_PY + meta.eyeY + (bob && fi !== 2 ? 1 : 0);
    const exL = HD_PX + meta.eyeLX, exR = HD_PX + meta.eyeRX;
    if ((eMode === 'open' || eMode === 'wide') && (lx || ly)) {
      for (const gx of [exL, exR]) {
        P.r(gx - 1, eyY - 1, 3, 3, '#1a1414');
        P.p(gx - 1 + lx, eyY - 1 + ly, '#ffffff');
      }
    }
    if (eMode === 'dizzy') {
      for (const gx of [exL, exR]) {
        P.r(gx - 2, eyY - 2, 5, 5, '#dfd6cc');
        for (let i = -1; i <= 1; i++) { P.p(gx + i, eyY + i, '#342824'); P.p(gx + i, eyY - i, '#342824'); }
      }
    }
    if (blush) {
      P.r(exL - 4, eyY + 3, 3, 2, '#ea9290'); P.r(exR + 2, eyY + 3, 3, 2, '#ea9290');
    }
    if (stubble) {
      for (let x = cx - 5; x <= cx + 5; x += 2) P.p(x, HD_PY + 25 + (bob ? 1 : 0), '#4a4444');
      for (let x = cx - 4; x <= cx + 4; x += 2) P.p(x, HD_PY + 26 + (bob ? 1 : 0), '#3a3434');
    }
    const my = HD_PY + 23 + (bob && fi !== 2 ? 1 : 0);
    if (mouth === 'open' || mouth === 'talk' || mouth === 'laugh' || mouth === 'o' || mouth === 'chew') {
      const mh = mouth === 'laugh' || p.open > 0.5 ? 4 : 3, mw = mouth === 'o' ? 3 : 4;
      P.ell(cx, my, mw, mh * 0.55, '#441c1f');
      if (mh >= 4) P.r(cx - 1, my + 1, 3, 1, '#e07a8a');
    } else if (mouth === 'frown') {
      P.r(cx - 2, my + 1, 5, 1, '#3c2e28'); P.p(cx - 3, my + 2, '#3c2e28'); P.p(cx + 3, my + 2, '#3c2e28');
    } else if (mouth === 'wavy') {
      P.p(cx - 2, my, '#3c2e28'); P.p(cx - 1, my + 1, '#3c2e28'); P.p(cx, my, '#3c2e28'); P.p(cx + 1, my + 1, '#3c2e28'); P.p(cx + 2, my, '#3c2e28');
    }
    if (p.tear) { P.r(exL - 1, eyY + 3, 1, 3, '#7cc6ff'); P.p(exL - 1, eyY + 3, '#ffffff'); }
    if (p.sweat) { P.r(HD_PX + meta.headR - 4, HD_PY + 9, 2, 3, '#8fd3ff'); P.p(HD_PX + meta.headR - 4, HD_PY + 10, '#ffffff'); }
    if (dirtQ > 0) {
      for (const [dx, dy] of [[-7, 11], [6, 14], [-4, 34], [5, 38], [-5, 49]].slice(0, dirtQ + 2)) {
        P.ell(cx + dx, HD_PY + dy, 2, 1.4, '#6d523c'); P.p(cx + dx - 1, HD_PY + dy, '#4a3626');
      }
    }

    // 6. Neck Accessories, Glasses & Hats anchored pixel-perfect to 44x64 Abibyan!
    drawHDNeckFront(P, cl, top, cx, ny, wy, bw);
    drawHDGlasses(P, cl.glasses, exL, exR, eyY);
    drawHDHat(P, cl.hat, cx, HD_PY + meta.headTop + (bob && fi !== 2 ? 1 : 0));

    hit = { cv: c, w: HD_W, h: HD_H, ox: cx, oy: HD_PY + meta.h - 1, bodyH: meta.h };
    hdCache.set(k, hit);
    while (hdCache.size > HD_MAX) hdCache.delete(hdCache.keys().next().value);
    return hit;
  }

  // Draw crisp v95 pixel-art Abibyan directly onto #hd — handles ALL growth stages & ALL weight states (0..1)!
  function drawHD(hdCtx, xPx, yPx, p, sp, sc, opt) {
    const o = opt || {};
    const pose = p.pose || 'idle', f = p.f || 0;
    const specialPose = p.back || pose === 'guitar' || pose === 'liftHigh' || pose === 'liftLow';
    let sx = o.sx || 1, sy = o.sy || 1, rot = o.rot || 0;
    if (!specialPose && sx === 1 && sy === 1 && !rot) {
      if (pose === 'up' || pose === 'catch' || pose === 'balloon') { sx = 0.96; sy = 1.05; }
      else if (pose === 'fall') { sx = 1.04; sy = 0.95; }
      else if (pose === 'drumL') { sx = 1.04; sy = 0.96; rot = -0.05; }
      else if (pose === 'drumR') { sx = 1.04; sy = 0.96; rot = 0.05; }
      else if (pose === 'drumBoth') { sx = 1.06; sy = 0.94; }
    }
    hdCtx.save();
    hdCtx.imageSmoothingEnabled = false;
    hdCtx.translate(Math.round(xPx), Math.round(yPx));
    if (rot) hdCtx.rotate(rot);
    if (sx !== 1 || sy !== 1) hdCtx.scale(sx, sy);
    if (!specialPose) {
      const hs = hdSprite(p);
      if (hs) {
        const targetBodyH = Math.round(((sp ? sp.s : p.s) * 100) * sc);
        const k = targetBodyH / hs.bodyH;
        const dw = Math.round(hs.w * k), dh = Math.round(hs.h * k);
        hdCtx.drawImage(hs.cv, Math.round(-hs.ox * k), Math.round(-hs.oy * k), dw, dh);
        hdCtx.restore();
        return true;
      }
    }
    // Back view / guitar / barbell lift: compose at 2.2x Hi-DPI with matching grey plush palette
    const s2 = (p.s || 0.45) * 2.2;
    const ck = JSON.stringify([s2.toFixed(2), p.age, f.toFixed(2), pose, p.legs, p.back ? 1 : 0, p.cloth, p.eyes && p.eyes.mode, p.mouth, p.open, p.bob, p.blush ? 1 : 0]);
    let hc2 = hdCompCache.get(ck);
    if (!hc2) {
      hc2 = compose(Object.assign({}, p, { s: s2 }));
      hdCompCache.set(ck, hc2);
      while (hdCompCache.size > HDC_MAX) hdCompCache.delete(hdCompCache.keys().next().value);
    }
    const k2 = (sc / 2.2);
    hdCtx.drawImage(hc2.cv, Math.round(-hc2.ox * k2), Math.round(-hc2.oy * k2), Math.round(hc2.w * k2), Math.round(hc2.h * k2));
    hdCtx.restore();
    return true;
  }

  return { compose, sprite, hdSprite, drawHD, clearHD() { hdCache.clear(); hdCompCache.clear(); }, POSES, CLOTHES, K, M };
})();
