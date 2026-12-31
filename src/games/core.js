'use strict';
// ===== Mini-games: framework + 5 games starring the monkey =====
const MINI = (() => {
  const RW = 180, RH = 320; const S = () => GAME.S;
  const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fx = FX.make(); const cache = new Map(), CACHE_MAX = 96;
  const once = (k, fn) => {
    if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return v; }
    const v = fn();
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(k, v);
    return v;
  };
  const SPX = (w, h, d, dc) => MONKEY.sprite(w, h, d, dc); const IT = MONKEY.K.IT;
  let G = null, st = null, gT = 0, quiet = false, sfxQ = [];
  const snd = (n, a) => { if (!quiet) AUDIO.play(n, a); }, laterSfx = (ms, n, okFn) => { if (!quiet && G) sfxQ.push({ t: Math.max(0, ms) / 1000, n, cur: G, okFn }); }, msg = (a, b) => { if (!quiet) UI.gmsg(a, b); }, tip = (t) => { if (!quiet) UI.gtip(t); }, flt = (x, y, t, i) => { if (!quiet) UI.float(x, y, t, i); };
  const RUN_CAP = 26;
  const ecoOf = (gid) => {
    const g = (DATA && DATA.GAMES && DATA.GAMES.find((x) => x.id === gid)) || {};
    return { sec: g.sec || 16, mult: g.pay || 1 };
  };
  const lvEffort = (gid, L) => {
    const e = ecoOf(gid);
    return (e.sec / 60) * e.mult * (1 + 0.035 * Math.min(Math.max(0, (L || 1) - 1), 10));
  };
  const rawRunCoins = (E) => {
    if (!(E > 0)) return 0;
    const base = E <= 1 ? 9.4 * E : 9.4 + 10.2 * (Math.sqrt(1 + (E - 1) * 1.55) - 1);
    return Math.min(RUN_CAP, base);
  };
  function calcRunCoins(gid, done, prog, skillPts, startL = 1, cb = 0) {
    let E = 0;
    for (let i = 0; i < (done || 0); i++) E += lvEffort(gid, startL + i);
    if ((prog || 0) >= 0.2) E += prog * lvEffort(gid, startL + (done || 0)) * 0.75;
    if ((done || 0) > 0 || (prog || 0) >= 0.15 || (skillPts || 0) > 0) {
      E += Math.min(Math.max(0, skillPts || 0) * 0.045, Math.max(0.22, E * 0.45));
    }
    if (!(E > 0)) return 0;
    return Math.max(1, Math.floor(rawRunCoins(E) * (1 + (cb || 0)) + 1e-6));
  }
  function calcDuelCoins(d, cb = 0) {
    if (!d) return 0;
    const me = d.me || 0, fr = d.fr || 0, first = d.first || Math.max(1, me, fr);
    if (d.win) {
      const mRatio = clamp((me - fr) / Math.max(1, first), 0, 1);
      const base = clamp(10 + Math.round(mRatio * 3) + Math.floor((d.stage || 0) / 2), 10, 15);
      return Math.max(base, Math.round(base * (1 + (cb || 0))));
    }
    const ratio = clamp(me / Math.max(1, first), 0, 1);
    return ratio >= 0.5 ? 3 : 2;
  }
  const coinsFor = (L, gid = 'catch') => Math.max(1, Math.round(rawRunCoins(lvEffort(gid, L))));
  function easeOf(gid) {
    if (quiet || typeof GAME === 'undefined' || !GAME.bonuses) return 0;
    const g = DATA.GAMES.find((x) => x.id === gid);
    if (!g) return 0;
    const b = GAME.bonuses().vals;
    const isCon = Array.isArray(DATA.CONSOLES) && DATA.CONSOLES.includes(g.dev);
    return clamp(isCon ? (b.totalConsoleEase || 0) : (b.gameEase || 0), 0, 0.22);
  }
  const coinWord = (n) => { const a = n % 10, b = n % 100; return (a === 1 && b !== 11) ? 'монета' : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? 'монеты' : 'монет'; };
  const fat = () => Math.round(GAME.fat() * 50) / 50;
  // Round 10 #7: he is his age's size in the games too. A game was drawn for the grown-up (home s 0.621) at its own s0;
  // now s0 follows his age and never gets bigger than he is at home (+10 %). Super / race keep their hitbox-sized hero (fixed).
  const AGE_REF = 0.621;
  function GS(s0) { const h = GAME.ageDef().s; return Math.min(s0 * h / AGE_REF, h * 1.1); }
  const GK = (s0) => GS(s0) / s0; // how much smaller than designed (1 = the grown-up's size)
  function mp(s, o, fixed) {
    if (!fixed) s = GS(s);
    const bl = gT % 3.7, em = bl > 3.50 && bl < 3.58 ? 'closed' : bl > 3.45 ? 'half' : 'open';
    return Object.assign({ s, age: GAME.ageDef().age, f: fat(), cloth: Object.assign({}, S().wear), pose: 'idle', legs: 'stand', eyes: { mode: em }, mouth: 'smile', tail: (Math.floor(gT * 3.2) % 8) * (Math.PI / 4), tailMood: 'idle' }, o);
  }
  const _mVar = new WeakMap(), _mFlash = new WeakMap();
  let _rCv = null, _rCtx = null;
  function resampleInt(src, nw, nh) {
    const sw = src.width, sh = src.height;
    if (!_rCv || _rCv.width < sw || _rCv.height < sh) {
      _rCv = PX.canvas(Math.max(sw, _rCv ? _rCv.width : 0), Math.max(sh, _rCv ? _rCv.height : 0), true);
      _rCtx = _rCv.getContext('2d', { willReadFrequently: true });
    }
    _rCtx.clearRect(0, 0, sw, sh);
    _rCtx.drawImage(src, 0, 0);
    const sd = _rCtx.getImageData(0, 0, sw, sh).data;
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
  function flashOf(cv) {
    let f = _mFlash.get(cv);
    if (f) return f;
    f = PX.canvas(cv.width, cv.height);
    const fx2 = f.getContext('2d');
    fx2.drawImage(cv, 0, 0);
    fx2.globalCompositeOperation = 'source-atop';
    fx2.fillStyle = '#ffffff';
    fx2.fillRect(0, 0, cv.width, cv.height);
    _mFlash.set(cv, f);
    return f;
  }
  function drawM(ctx, p, x, y, xf) {
    const sp = SPR.get(p, 'game');
    const leanX = xf && xf.rot ? Math.round(xf.rot * 6) : 0;
    const sqOn = !!(xf && (xf.sy <= 0.90 || xf.sx >= 1.10));
    const stOn = !!(xf && !sqOn && (xf.sy >= 1.10 || xf.sx <= 0.90));
    let drawCv = sp.cv, drawX, drawY;
    if (sqOn || stOn) {
      let vr = _mVar.get(sp.cv);
      if (!vr) { vr = { sq: null, st: null }; _mVar.set(sp.cv, vr); }
      if (sqOn) {
        if (!vr.sq) vr.sq = resampleInt(sp.cv, sp.cv.width + 2, Math.max(4, sp.cv.height - 2));
        drawCv = vr.sq;
        drawX = Math.round(x + leanX - sp.ox - 1);
        drawY = Math.round(y - (sp.oy - 2));
      } else {
        if (!vr.st) vr.st = resampleInt(sp.cv, Math.max(4, sp.cv.width - 2), sp.cv.height + 2);
        drawCv = vr.st;
        drawX = Math.round(x + leanX - sp.ox + 1);
        drawY = Math.round(y - (sp.oy + 2));
      }
    } else {
      const punchY = xf && xf.sy ? clamp(Math.round((1 - xf.sy) * 9), -3, 2) : 0;
      drawX = Math.round(x + leanX - sp.ox);
      drawY = Math.round(y + punchY - sp.oy);
    }
    ctx.drawImage(drawCv, drawX, drawY);
    if (xf && xf.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(xf.flash, 0, 1);
      ctx.drawImage(flashOf(drawCv), drawX, drawY);
      ctx.restore();
    }
    return sp;
  }
  function mkSpring() { return { sx: 1, sy: 1, rot: 0, svx: 0, svy: 0, srot: 0 }; }
  function gSpring(o, tx, ty, tr, dt) {
    let rem = Math.min(dt, 0.05);
    while (rem > 0) {
      const h = Math.min(rem, 1 / 60);
      const ax = (tx - o.sx) * 260 - o.svx * 18;
      const ay = (ty - o.sy) * 260 - o.svy * 18;
      const ar = (tr - o.rot) * 220 - o.srot * 17;
      o.svx += ax * h; o.svy += ay * h; o.srot += ar * h;
      o.sx += o.svx * h; o.sy += o.svy * h; o.rot += o.srot * h;
      rem -= h;
    }
  }
  function gSquish(o, sx, sy, rot) {
    if (!o) return;
    o.sx = sx; o.sy = sy;
    if (rot !== undefined) o.rot = rot;
  }
  const PX_FONT = {
    '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7], '4': [5, 5, 7, 1, 1],
    '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7],
    'A': [2, 5, 7, 5, 5], 'B': [6, 5, 6, 5, 6], 'C': [7, 4, 4, 4, 7], 'D': [6, 5, 5, 5, 6], 'E': [7, 4, 6, 4, 7],
    'F': [7, 4, 6, 4, 4], 'G': [7, 4, 5, 5, 7], 'H': [5, 5, 7, 5, 5], 'I': [7, 2, 2, 2, 7], 'J': [1, 1, 1, 5, 7],
    'K': [5, 5, 6, 5, 5], 'L': [4, 4, 4, 4, 7], 'M': [5, 7, 5, 5, 5], 'N': [5, 7, 7, 5, 5], 'O': [7, 5, 5, 5, 7],
    'P': [7, 5, 7, 4, 4], 'Q': [7, 5, 5, 7, 1], 'R': [7, 5, 6, 5, 5], 'S': [7, 4, 7, 1, 7], 'T': [7, 2, 2, 2, 2],
    'U': [5, 5, 5, 5, 7], 'V': [5, 5, 5, 5, 2], 'W': [5, 5, 5, 7, 5], 'X': [5, 5, 2, 5, 5], 'Y': [5, 5, 2, 2, 2], 'Z': [7, 1, 2, 4, 7],
    'А': [2, 5, 7, 5, 5], 'Б': [7, 4, 7, 5, 7], 'В': [6, 5, 6, 5, 6], 'Г': [7, 4, 4, 4, 4], 'Д': [3, 5, 5, 7, 5],
    'Е': [7, 4, 6, 4, 7], 'Ё': [5, 7, 4, 6, 7], 'Ж': [5, 7, 2, 7, 5], 'З': [7, 1, 3, 1, 7], 'И': [5, 5, 5, 7, 5],
    'Й': [2, 5, 5, 7, 5], 'К': [5, 5, 6, 5, 5], 'Л': [3, 5, 5, 5, 5], 'М': [5, 7, 5, 5, 5], 'Н': [5, 5, 7, 5, 5],
    'О': [7, 5, 5, 5, 7], 'П': [7, 5, 5, 5, 5], 'Р': [7, 5, 7, 4, 4], 'С': [7, 4, 4, 4, 7], 'Т': [7, 2, 2, 2, 2],
    'У': [5, 5, 7, 1, 6], 'Ф': [2, 7, 7, 2, 2], 'Х': [5, 5, 2, 5, 5], 'Ц': [5, 5, 5, 7, 1], 'Ч': [5, 5, 7, 1, 1],
    'Ш': [5, 5, 5, 5, 7], 'Щ': [5, 5, 5, 7, 1], 'Ъ': [6, 2, 7, 5, 7], 'Ы': [5, 5, 7, 5, 7], 'Ь': [4, 4, 7, 5, 7],
    'Э': [7, 1, 3, 1, 7], 'Ю': [5, 7, 7, 7, 5], 'Я': [7, 5, 7, 3, 5],
    '·': [0, 0, 2, 0, 0], '-': [0, 0, 7, 0, 0], '!': [2, 2, 2, 0, 2], '+': [0, 2, 7, 2, 0], '×': [0, 5, 2, 5, 0], ' ': [0, 0, 0, 0, 0],
  };
  const PX_FONT_57 = {
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [30, 1, 1, 14, 1, 1, 30], '4': [2, 6, 10, 18, 31, 2, 2],
    '5': [31, 16, 16, 30, 1, 1, 30], '6': [14, 16, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14],
    'A': [14, 17, 17, 31, 17, 17, 17], 'B': [30, 17, 17, 30, 17, 17, 30], 'C': [14, 17, 16, 16, 16, 17, 14], 'D': [28, 18, 17, 17, 17, 18, 28], 'E': [31, 16, 16, 30, 16, 16, 31],
    'F': [31, 16, 16, 30, 16, 16, 16], 'G': [14, 17, 16, 23, 17, 17, 15], 'H': [17, 17, 17, 31, 17, 17, 17], 'I': [14, 4, 4, 4, 4, 4, 14], 'J': [7, 2, 2, 2, 18, 18, 12],
    'K': [17, 18, 20, 24, 20, 18, 17], 'L': [16, 16, 16, 16, 16, 16, 31], 'M': [17, 27, 21, 21, 17, 17, 17], 'N': [17, 25, 21, 19, 17, 17, 17], 'O': [14, 17, 17, 17, 17, 17, 14],
    'P': [30, 17, 17, 30, 16, 16, 16], 'Q': [14, 17, 17, 17, 21, 18, 13], 'R': [30, 17, 17, 30, 20, 18, 17], 'S': [15, 16, 16, 14, 1, 1, 30], 'T': [31, 4, 4, 4, 4, 4, 4],
    'U': [17, 17, 17, 17, 17, 17, 14], 'V': [17, 17, 17, 17, 17, 10, 4], 'W': [17, 17, 17, 21, 21, 27, 17], 'X': [17, 17, 10, 4, 10, 17, 17], 'Y': [17, 17, 10, 4, 4, 4, 4], 'Z': [31, 1, 2, 4, 8, 16, 31],
    'А': [14, 17, 17, 31, 17, 17, 17], 'Б': [31, 16, 16, 30, 17, 17, 30], 'В': [30, 17, 17, 30, 17, 17, 30], 'Г': [31, 16, 16, 16, 16, 16, 16], 'Д': [14, 10, 10, 10, 10, 31, 17],
    'Е': [31, 16, 16, 30, 16, 16, 31], 'Ё': [10, 31, 16, 30, 16, 16, 31], 'Ж': [21, 21, 14, 4, 14, 21, 21], 'З': [14, 17, 1, 6, 1, 17, 14], 'И': [17, 17, 19, 21, 25, 17, 17],
    'Й': [10, 4, 17, 19, 21, 25, 17], 'К': [17, 18, 20, 24, 20, 18, 17], 'Л': [7, 9, 9, 9, 9, 9, 17], 'М': [17, 27, 21, 21, 17, 17, 17], 'Н': [17, 17, 17, 31, 17, 17, 17],
    'О': [14, 17, 17, 17, 17, 17, 14], 'П': [31, 17, 17, 17, 17, 17, 17], 'Р': [30, 17, 17, 30, 16, 16, 16], 'С': [14, 17, 16, 16, 16, 17, 14], 'Т': [31, 4, 4, 4, 4, 4, 4],
    'У': [17, 17, 17, 15, 1, 17, 14], 'Ф': [4, 14, 21, 21, 21, 14, 4], 'Х': [17, 17, 10, 4, 10, 17, 17], 'Ц': [18, 18, 18, 18, 18, 31, 1], 'Ч': [17, 17, 17, 15, 1, 1, 1],
    'Ш': [21, 21, 21, 21, 21, 21, 31], 'Щ': [21, 21, 21, 21, 21, 31, 1], 'Ъ': [24, 8, 14, 9, 9, 9, 14], 'Ы': [17, 17, 25, 21, 21, 25, 17], 'Ь': [16, 16, 30, 17, 17, 17, 30],
    'Э': [14, 17, 1, 7, 1, 17, 14], 'Ю': [22, 25, 25, 29, 25, 25, 22], 'Я': [15, 17, 17, 15, 5, 9, 17],
    '·': [0, 0, 0, 4, 0, 0, 0], '-': [0, 0, 0, 31, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '+': [0, 4, 4, 31, 4, 4, 0], '×': [0, 17, 10, 4, 10, 17, 0], '%': [25, 25, 2, 4, 8, 19, 19], ':': [0, 4, 0, 0, 0, 4, 0], '/': [1, 1, 2, 4, 8, 16, 16], ' ': [0, 0, 0, 0, 0, 0, 0],
  };
  function pxText(P, str, x, y, col, align = 'left', opts) {
    const s = String(str || '').toUpperCase();
    const big = opts && opts.font === '57';
    const gw = big ? 5 : 3, gh = big ? 7 : 5, step = big ? 6 : 4, font = big ? PX_FONT_57 : PX_FONT;
    const w = s.length * step - 1;
    let x0 = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const y0 = Math.round(y);
    const sh = opts && opts.shadow;
    if (sh) {
      let xs = x0;
      for (let i = 0; i < s.length; i++) {
        const g = font[s[i]] || font[' '];
        for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) if ((g[r] >> (gw - 1 - c)) & 1) P.p(xs + c + 1, y0 + r + 1, sh);
        xs += step;
      }
    }
    const out = opts && opts.out;
    if (out) {
      let xo = x0;
      for (let i = 0; i < s.length; i++) {
        const g = font[s[i]] || font[' '];
        for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) if ((g[r] >> (gw - 1 - c)) & 1) {
          const px = xo + c, py = y0 + r;
          P.p(px - 1, py, out); P.p(px + 1, py, out); P.p(px, py - 1, out); P.p(px, py + 1, out);
        }
        xo += step;
      }
    }
    for (let i = 0; i < s.length; i++) {
      const g = font[s[i]] || font[' '];
      for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) if ((g[r] >> (gw - 1 - c)) & 1) P.p(x0 + c, y0 + r, col);
      x0 += step;
    }
  }
  function mgSkyBand(P, y0, h, stops, w = RW) {
    if (!stops || !stops.length || h <= 0) return;
    const n = stops.length, iy0 = Math.round(y0), ih = Math.round(h), iw = Math.round(w);
    if (n === 1) { P.r(0, iy0, iw, ih, stops[0]); return; }
    for (let i = 0; i < n; i++) {
      const a = Math.round(iy0 + ih * i / n), b = Math.round(iy0 + ih * (i + 1) / n);
      if (b > a) P.r(0, a, iw, b - a, stops[i]);
      if (i < n - 1 && b - a >= 4) {
        const nxt = stops[i + 1];
        for (let dy = 0; dy < 4; dy++) {
          const ry = b - 4 + dy, thr = (dy + 1) / 5 - 0.5;
          for (let rx = 0; rx < iw; rx++) if (PX.bayer(rx, ry) < thr) P.p(rx, ry, nxt);
        }
      }
    }
  }
  function drawGlow(ctx, x, y, r, col, a) {
    if (a <= 0.004 || r <= 0) return;
    if (typeof ROOMS !== 'undefined' && ROOMS.pool) {
      ROOMS.pool(ctx, x, y, r, r, col, Math.min(1, a * 0.92));
      return;
    }
    const P = Painter(ctx), gx = Math.round(x), gy = Math.round(y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * 0.35; P.circ(gx, gy, Math.round(r), col);
    ctx.globalAlpha = a * 0.65; P.circ(gx, gy, Math.max(1, Math.round(r * 0.5)), col);
    ctx.restore();
  }
  function mgDiffuse(ctx, x, y, rx, ry, col, a, opts) {
    if (a <= 0.004 || rx <= 0 || ry <= 0) return;
    if (typeof ROOMS !== 'undefined' && ROOMS.diffuse) {
      ROOMS.diffuse(ctx, x, y, rx, ry, col, a, opts);
      return;
    }
    drawGlow(ctx, x, y, Math.max(rx, ry), col, a);
  }
  function drawSunRays(ctx, h, t, col, a) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.fillStyle = col || '#fff8e0';
    for (let i = 0; i < 3; i++) {
      const wx = Math.round(((i * 68 + t * (2.5 + i * 0.8)) % 220) - 24);
      const wy = Math.round(18 + i * 22 + Math.sin(t * 0.4 + i) * 2);
      const ww = 22 + (i % 2) * 8;
      ctx.globalAlpha = a * 0.65;
      ctx.fillRect(wx + 4, wy, ww - 8, 1);
      ctx.fillRect(wx, wy + 1, ww, 2);
      ctx.globalAlpha = a * 0.35;
      ctx.fillRect(wx + 2, wy + 3, ww - 4, 1);
    }
    ctx.restore();
  }
  const tile = (w, h, fn) => { const c = PX.canvas(w, h); fn(Painter(c.getContext('2d')), c.getContext('2d')); return c; };

  // ---------- shared art ----------
  const ARTG = {
    gold: () => once('gold', () => { const src = ART.food('banana'), c = PX.canvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); const id = x.getImageData(0, 0, c.width, c.height), d = id.data; const ramp = [[168, 98, 18], [222, 156, 32], [252, 204, 62], [255, 236, 140], [255, 252, 222]]; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; if (l < 0.25) continue; const k = Math.min(4, Math.floor((l - 0.25) / 0.75 * 5)); d[i] = ramp[k][0]; d[i + 1] = ramp[k][1]; d[i + 2] = ramp[k][2]; } x.putImageData(id, 0, 0); return c; }),
    coconut: () => once('coco', () => SPX(15, 15, (a) => { a.ell(7.5, 7.5, 6.6, 6.4, IT, a.mat('coco', '#7a5236', 1)); }, (d) => {
      for (const [px, py] of [[4, 3], [5, 3], [6, 2], [3, 4], [3, 5]]) d.pxk(px, py, '#d4aa78', 1 << 20);
      d.pxk(4, 3, '#ecd0a0', 1 << 20); d.pxk(5, 3, '#ecd0a0', 1 << 20);
      d.px(5, 5, '#2a1a10'); d.px(5, 6, '#a0784e'); d.px(9, 5, '#2a1a10'); d.px(9, 6, '#a0784e'); d.px(7, 8, '#2a1a10'); d.px(7, 9, '#a0784e');
    })),
    bee: () => once('bee', () => SPX(16, 13, (a) => { a.ell(8.0, 8.0, 6.4, 4.6, IT, a.mat('bee', '#ffd23a')); }, (d) => {
      for (let y = 4; y < 12; y++) { d.pxk(6, y, '#2a1a10', 1 << 20); d.pxk(7, y, '#2a1a10', 1 << 20); d.pxk(10, y, '#2a1a10', 1 << 20); d.pxk(11, y, '#2a1a10', 1 << 20); }
      d.px(4, 6, '#ffffff'); d.px(5, 6, '#2a1a10'); d.px(4, 7, '#2a1a10'); d.px(5, 7, '#2a1a10');
      d.px(3, 4, '#2a1a10'); d.px(2, 3, '#2a1a10');
      d.px(14, 8, '#2a1a10'); d.px(15, 8, '#2a1a10');
    })),
    bunch: () => once('bunch', () => { const b = ART.food('banana'), c = PX.canvas(24, 22), x = c.getContext('2d'); x.drawImage(b, 0, 4); x.drawImage(b, 8, 6); x.drawImage(b, 4, 0); return c; }),
    // Round 79/81: Обезьянка-цыпа — sleek smooth grey plush monkey in bird-oval pose, tucked paws at back-bottom, NO wings, NO balloon, minimal tidy fur
    tsypa: (mode) => once('tsypa_' + (mode || 'glide'), () => {
      const climb = mode === 'climb' || mode === 'flap', dive = mode === 'dive', dead = mode === 'dead';
      const dy = climb ? -2 : dive ? 2 : 0, bdy = climb ? 1 : dive ? -1 : 0;
      return SPX(44, 36, (a) => {
        const fur = a.mat('tsF', '#8c8690'), furD = a.mat('tsFD', '#736d77'), face = a.mat('tsM', '#b8a89c'), ear = a.mat('tsE', '#9c9498');
        // Tucked little taupe paws/feet neatly pressed at back-bottom
        a.ell(10.0, 26.2 + bdy, 3.8, 2.2, IT, face);
        a.ell(13.8, 27.6 + bdy, 3.4, 2.0, IT, face);
        // Smooth, sleek oval bird-like monkey torso
        a.ell(18.0, 20.6 + (dive ? -1 : 0), 11.2, 6.8, IT, fur);
        a.ell(16.2, 22.8 + (dive ? -1 : 0), 8.2, 4.2, IT, furD);
        // Smooth round monkey head pitched by flight pose (climb / glide / dive / dead)
        a.ell(27.6, 13.0 + dy, 7.6, 7.2, IT, fur);
        a.ell(22.4, 12.0 + dy, 2.5, 2.0, IT, ear);
        a.ell(31.8, 11.0 + dy, 4.2, 3.4, IT, face);
        a.ell(34.2, 14.6 + dy * 1.15, 5.2, 4.1, IT, face);
        a.ell(38.4, 13.4 + dy * 1.25, 1.7, 1.3, IT, face);
      }, (d) => {
        const ol = '#3b2433';
        d.px(26, 5 + dy, '#a8a2ac'); d.px(28, 5 + dy, '#a8a2ac'); d.px(25, 6 + dy, '#736d77');
        d.px(22, 12 + dy, '#7c7478');
        if (dead) {
          for (let y = 9; y <= 12; y++) for (let x = 31; x <= 34; x++) d.px(x, y, '#ffffff');
          d.px(32, 10, '#161218'); d.px(33, 10, '#161218'); d.px(32, 11, '#161218'); d.px(33, 11, '#161218');
        } else {
          for (let y = 9 + dy; y <= 11 + dy; y++) for (let x = 31; x <= 33; x++) d.px(x, y, '#161218');
          d.px(32, 9 + dy, '#ffffff');
        }
        d.px(39, Math.round(13 + dy * 1.25), '#8c7c70'); d.px(38, Math.round(14 + dy * 1.25), '#8c7c70');
        const my = Math.round(16 + dy * 1.15);
        if (climb || dead) {
          d.px(35, my, ol); d.px(36, my, ol); d.px(37, my, ol);
          d.px(35, my + 1, '#c85a68'); d.px(36, my + 1, '#c85a68'); d.px(37, my + 1, ol);
          d.px(35, my + 2, ol); d.px(36, my + 2, ol);
        } else {
          d.px(32, my, ol); d.px(33, my + 1, ol); d.px(34, my + 1, ol); d.px(35, my + 1, ol); d.px(36, my + 1, ol); d.px(37, my, ol);
        }
        d.px(10, 27 + bdy, '#8c7c70'); d.px(14, 28 + bdy, '#8c7c70');
      });
    }),
    drum: (i, lit, sq = 0) => once('drum' + i + (lit ? 'L' : '') + '_s' + sq, () => {
      const cols = ['#e0483e', '#f0b830', '#4fb04a', '#3f86d8'], c = lit ? PX.shade(cols[i], 1.25) : cols[i];
      const topY = sq === 1 ? 12.5 : sq === 2 ? 9.5 : 10.5, rx = sq === 1 ? 15.5 : sq === 2 ? 13.5 : 14.5, ry = sq === 1 ? 4.5 : sq === 2 ? 5.2 : 5;
      const bx0 = sq === 1 ? 4 : sq === 2 ? 6 : 5, bx1 = sq === 1 ? 34 : sq === 2 ? 32 : 33, by0 = Math.round(topY);
      return SPX(38, 42, (a) => {
        const wood = a.mat('drumB' + i + (lit ? 'L' : ''), c, 2);
        a.rbox(bx0, by0, bx1, 40, 4, IT, wood);
        a.ell(19, topY, rx, ry, IT, a.mat('drumT' + (lit ? 'L' : ''), lit ? '#fff6d8' : '#f0dcb0'));
      }, (d) => {
        const mB = 1 << 20, mT = 1 << 21;
        // Subtle top-head hit sheen ring
        if (lit) {
          const cyT = Math.round(topY);
          d.pxk(16, cyT, '#ffffff', mT); d.pxk(17, cyT - 1, '#ffffff', mT); d.pxk(21, cyT, '#fff2b0', mT);
        }
        // Framed drum hoops + brass tension lugs leaving y=20..32 open for front emblem
        const h1 = 18 + (sq === 1 ? 1 : 0), h2 = 34;
        for (let x = bx0 + 1; x <= bx1 - 1; x++) { d.pxk(x, h1, '#3b2433', mB); d.pxk(x, h2, '#3b2433', mB); }
        for (let k = 0; k < 4; k++) { const x = 9 + k * 7; d.pxk(x, h1 - 1, '#f0e2b8', mB); d.pxk(x, h2 - 1, '#f0e2b8', mB); d.pxk(x, h1 + 1, '#b8a67c', mB); }
        // Bold dark-outlined colorblind emblems directly on front barrel face
        const cy = 26 + (sq === 1 ? 1 : 0);
        const fills = ['#fff8e0', '#fffdf0', '#f2ffe8', '#eaf6ff'];
        const outs = ['#3b1620', '#4a3010', '#183b1c', '#162a48'];
        const fc = fills[i], oc = outs[i];
        const stamp = (pts) => {
          for (const [ox, oy] of pts) {
            d.pxk(19 + ox - 1, cy + oy, oc, mB); d.pxk(19 + ox + 1, cy + oy, oc, mB);
            d.pxk(19 + ox, cy + oy - 1, oc, mB); d.pxk(19 + ox, cy + oy + 1, oc, mB);
          }
          for (const [ox, oy] of pts) d.pxk(19 + ox, cy + oy, fc, mB);
        };
        if (i === 0) {
          const pts = []; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 9.5) pts.push([dx, dy]);
          stamp(pts);
        } else if (i === 1) {
          const pts = []; for (let r = 0; r <= 5; r++) { const hw = Math.floor(r * 0.72 + 0.3); for (let dx = -hw; dx <= hw; dx++) pts.push([dx, r - 3]); }
          stamp(pts);
        } else if (i === 2) {
          const pts = []; for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) pts.push([dx, dy]);
          stamp(pts);
        } else {
          const pts = []; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.abs(dx) + Math.abs(dy) <= 3 || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)) pts.push([dx, dy]);
          stamp(pts);
        }
      });
    }),
  };

  // ---------- framework ----------
  function intro(gid) {
    const g = DATA.GAMES.find((x) => x.id === gid); if (!g) return; const s = S(); const best = s.best[gid] || 0;
    if (!canGo(gid)) return;
    if (!GAME.ageOK(g)) { UI.toast(`Игра откроется на этапе «${DATA.AGES[g.age].name}»`, UI.I('sprout')); return; }
    if (s.st.energy < 10) {
      if (typeof HOME !== 'undefined' && HOME.tooTiredToPlay) HOME.tooTiredToPlay();
      else { const l = pick(DATA.LINES.tooTired); snd('nope'); UI.toast(l + ' Сначала поспи.', UI.I('energy')); HOME.say(l, 'sad'); }
      return;
    }
    const cps = [1]; for (let L = 6; L <= best; L += 5) cps.push(L); let chosen = cps[cps.length - 1];
    const shot = snapshot(gid);
    const w = UI.modal(`<h2>${g.name}</h2><img class="photo" src="${shot}" alt=""><p>${g.desc}</p><p style="opacity:.75">Рекорд: ${best ? 'ур. ' + best : '—'} · ${HINT[gid]}</p>
      ${cps.length > 1 ? `<p>Начать с уровня:</p><div class="bt" id="cps">${cps.map((L) => `<button class="btn sm ${L === chosen ? 'g' : 'w'}" data-l="${L}">${L}</button>`).join('')}</div>` : ''}
      <div class="bt"><button class="btn g" id="g-go">Играть</button><button class="btn w" data-close>Назад</button></div>`, { dismiss: true });
    w.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { snd('tab'); chosen = +b.dataset.l; w.querySelectorAll('[data-l]').forEach((x) => { x.classList.toggle('g', x === b); x.classList.toggle('w', x !== b); }); });
    w.querySelector('#g-go').onclick = () => { snd('click'); UI.closeModal(w); start(gid, chosen); };
  }
  const HINT = {
    catch: 'веди пальцем или ← →; прыжок — смахни вверх, тапни по Абибяну или ↑',
    vine: 'веди пальцем по экрану или ← →',
    tsypa: 'тапай или пробел',
    bongo: 'тапай барабаны или 1–4',
    gym: 'тапай или пробел',
    stack: 'тапай или пробел — ящик падает',
    super: 'тапай — прыжок, держи — выше',
    race: 'веди пальцем или ← →',
    space: 'веди пальцем или ← → ↑ ↓, 2-й тап / Пробел — мега-бомба',
    dig: 'жми ◄ ▼ ► внизу или свайпай — копать',
    pong: 'веди пальцем внизу или ← →; кнопка ▲ / тап / Пробел — супер-отбив',
    zuma: 'тапай или тяни — прицел и выстрел; кнопка внизу / C — смена шара',
  };
  const MAXH = { catch: 3, vine: 3, tsypa: 3, bongo: 3, gym: 3, stack: 3, super: 3, race: 3, space: 3, dig: 3, pong: 3, zuma: 3 };
  // Round 6 E / Round 7 #4: no game (or duel) before the tutorial is done and the phone is bought; a computer game needs its computer.
  // Checked at every way in (the sheets, the intro, a friend's duel button, «Ещё раз», MINI.start) — true = may play
  function canGo(gid) { // false (with a toast) while the games are locked or this one needs a better device
    if (!GAME.gamesOpen()) { UI.toast(GAME.hasPhone() ? 'Сначала пройди обучение!' : 'Сначала купи телефон — игры в нём!', UI.I('phone')); return false; }
    if (!DUEL(gid) && !GAME.devOK(gid)) { const d = GAME.gameDev(gid); UI.toast('Нужен: ' + DATA.DEV_NAME[d], UI.I('pc')); return false; }
    return true;
  }
  // ---------- friend duels (seeded rng so AI behaviour is testable) ----------
  let seed = 0, rng = Math.random;
  const mul = (a) => () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const mix = (x) => { x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return (x ^ (x >>> 16)) >>> 0; }; // scramble small seeds (mulberry32 correlates them)
  const DUEL = (gid) => DATA.DUELS.find((d) => d.id === gid), stg = () => Math.round((S().grow.stage || 0) * 4 / (DATA.AGES.length - 1)); // 7 growth stages → duel difficulty 0..4
  const fname = (fid) => DATA.FRIENDS[fid].short || DATA.FRIENDS[fid].name;
  const fmtDuelCd = (ms) => { const sec = Math.ceil(ms / 1000); return sec >= 60 ? Math.ceil(ms / 60000) + ' мин' : sec + ' сек'; };
  function duelIntro(fid) {
    const D = DATA.DUELS.find((d) => d.fid === fid), s = S(), rec = s.friends[fid] || {}; if (!D) return;
    const dl = GAME.duelLeft ? GAME.duelLeft(fid) : 0;
    if (dl > 0) { snd('nope'); UI.toast('Дуэль будет доступна через ' + fmtDuelCd(dl), UI.I('game')); return; }
    if (!canGo(D.id)) return;
    if (s.st.energy < 10) {
      if (typeof HOME !== 'undefined' && HOME.tooTiredToPlay) HOME.tooTiredToPlay();
      else { const l = pick(DATA.LINES.tooTired); snd('nope'); UI.toast(l + ' Сначала поспи.', UI.I('energy')); HOME.say(l, 'sad'); }
      return;
    }
    const shot = snapshot(D.id);
    const w = UI.modal(`<h2>${D.name}</h2><div class="duo"><img class="px" src="${HOME.portrait()}" alt=""><b>VS</b><img src="${FART.portrait(fid)}" alt=""></div><img class="photo" src="${shot}" alt=""><p>${D.desc}</p>
      <p style="opacity:.75">Побед ${rec.w || 0} · поражений ${rec.l || 0} · ${D.hint}</p><div class="bt"><button class="btn g" id="d-go">Дуэль!</button><button class="btn w" data-close>Назад</button></div>`, { dismiss: true });
    w.querySelector('#d-go').onclick = () => { snd('click'); UI.closeModal(w); start(D.id, 1); };
    return w;
  }
  function start(gid, L0) {
    if (typeof document !== 'undefined') { const u = document.getElementById('ui'); if (u) { u.classList.toggle('g-keys', gid === 'd_keys'); u.classList.toggle('g-space', gid === 'space'); } }
    const s = S(); if (!canGo(gid)) { if (G) home(); return; }
    const D = DUEL(gid);
    if (D && GAME.duelLeft && GAME.duelLeft(D.fid) > 0) {
      if (G) home();
      snd('nope');
      UI.toast('Дуэль будет доступна через ' + fmtDuelCd(GAME.duelLeft(D.fid)), UI.I('game'));
      return;
    }
    if (s.st.energy < 10) { home(); UI.toast(pick(DATA.LINES.tooTired), UI.I('energy')); return; }
    HOME.pause(); if (HOME.clearFear) HOME.clearFear(); if (AUDIO.stopLive) AUDIO.stopLive(); if (typeof FRIENDS !== 'undefined' && FRIENDS.onLeaveHome) FRIENDS.onLeaveHome(); if (typeof CHEEPS !== 'undefined' && CHEEPS.onLeaveHome) CHEEPS.onLeaveHome(); UI.reset(); APP.setScene('game'); fx.clear(); sfxQ.length = 0; gT = 0;
    AUDIO.track(AUDIO.TRACKS[gid] ? gid : D && AUDIO.TRACKS[D.base] ? D.base : D ? 'stack' : 'home'); // dedicated tracks for every solo game and all 4 duels
    if (AUDIO.setAmbience) AUDIO.setAmbience(null);
    if (AUDIO.setIntensity) AUDIO.setIntensity(0);
    st = { gid, level: L0, start: L0, coins: 0, directCoins: 0, lvEffort: 0, skillPts: 0, done: 0, hearts: MAXH[gid] || 0, maxH: MAXH[gid] || 0, prog: 0, over: false, overT: 0, paused: false, trauma: 0, shkPhase: 0, hitStop: 0, kickX: 0, kickY: 0, inBuf: null, kg0: s.kg };
    st.seed = seed || ((Date.now() ^ (Math.random() * 1e9)) >>> 0); seed = 0; // Round 7 #6: every run has a seed (duels: the AI, «Супер Абибян»: the levels)
    if (D) { st.duel = { fid: D.fid, me: 0, fr: 0, first: D.first || 0, win: null, stage: stg() }; rng = mul(mix(st.seed)); }
    UI.gameHud(true, { hint: HINT[gid] || (D && D.hint), duel: D ? { a: s.name, f: fname(D.fid) } : null }); G = GAMES[gid](); if (typeof CHEEPS !== 'undefined') { if (CHEEPS.cancelPursuit) CHEEPS.cancelPursuit(); if (CHEEPS.mg) CHEEPS.mg.reset(gid); } G.init(L0); sync();
    if (D) msg(D.name, (DATA.FRIENDS[D.fid].she ? 'соперница: ' : 'соперник: ') + fname(D.fid)); else { const g = DATA.GAMES.find((x) => x.id === gid); msg(g.name, 'Уровень ' + L0); } snd('whoosh');
  }
  function sync() {
    if (st && !quiet && AUDIO.setIntensity) {
      const rawI = st.duel ? Math.min(1, Math.max(st.duel.me, st.duel.fr) / Math.max(1, st.duel.first || 5)) : Math.min(1, (st.level - 1) * 0.14 + (st.hearts === 1 ? 0.35 : 0));
      const qI = Math.round(rawI * 10) / 10;
      if (st._lastI !== qI) { st._lastI = qI; AUDIO.setIntensity(qI); }
    }
    if (st && !quiet && st.duel) { UI.gameHudSet({ duel: st.duel }); return; }
    if (st && !quiet) UI.gameHudSet({ level: st.level, prog: st.prog, coins: st.coins, hearts: st.hearts, maxH: st.maxH });
  }
  const api = {
    levelUp() { if (!st || st.over) return;
      const cb = (typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
      st.lvEffort = (st.lvEffort || 0) + lvEffort(st.gid, st.level);
      const effE = st.lvEffort + Math.min((st.skillPts || 0) * 0.045, Math.max(0.22, st.lvEffort * 0.45));
      const target = Math.max(st.done + 1, Math.floor(rawRunCoins(effE) * (1 + cb) + 1e-6));
      const runCoins = st.coins - (st.directCoins || 0);
      const c = Math.max(0, target - runCoins);
      st.coins += c; st.done++; st.level++; st.prog = 0; snd('level'); msg('Уровень ' + st.level + '!', c > 0 ? `+${c} ${coinWord(c)}` : 'Супер!');
      for (let i = 0; i < 18; i++) fx.spawn('confetti', rnd(10, 170), rnd(40, 90), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']), vx: rnd(-30, 30), vy: rnd(-10, 40), g: 80, drag: 0.8, life: rnd(1.2, 2), wob: 5 });
      if ((st.level - 1) % 5 === 0) for (let i = 0; i < 8; i++) fx.spawn('star', rnd(30, 150), rnd(50, 100), { vx: rnd(-40, 40), vy: rnd(-50, -10), g: 120, life: 0.7, c: '#ffd23a' });
      if (G.onLevel) G.onLevel(st.level); sync(); },
    hurt() { if (!st || st.over) return true; st.hearts--; api.shake(4); api.hitStop(0.042); snd('hit'); sync(); if (st.hearts <= 0) { api.over(); return true; } return false; },
    shake(v) { if (!st || quiet) return; st.trauma = Math.min(1, (st.trauma || 0) + Math.min(0.95, (v || 3) * 0.14)); },
    addTrauma(a) { if (!st || quiet) return; st.trauma = Math.min(1, (st.trauma || 0) + (a || 0)); },
    hitStop(sec) { if (!st || quiet) return; st.hitStop = Math.max(st.hitStop || 0, Math.min(0.065, sec || 0.04)); },
    kick(kx, ky) { if (!st || quiet) return; st.kickX = clamp((st.kickX || 0) + (kx || 0), -4, 4); st.kickY = clamp((st.kickY || 0) + (ky || 0), -4, 4); },
    popnum(x, y, txt, c, life) { if (quiet) return; fx.spawn('popnum', x, y, { txt: String(txt), c: c || '#fff8e0', vy: -22, drag: 2.2, life: life || 0.65 }); },
    dust(x, y, c, n) { if (quiet) return; const kN = n || 4; for (let k = 0; k < kN; k++) fx.spawn('puff', x + rnd(-6, 6), y + rnd(-2, 2), { c: c || '#e8dcc0', r0: 1.4, r1: 4.2, vx: rnd(-24, 24), vy: rnd(-26, -6), life: rnd(0.24, 0.38), alpha: 0.75 }); },
    stars(x, y, c, n) { if (quiet) return; const kN = n || 5; for (let k = 0; k < kN; k++) fx.spawn(k % 2 ? 'star' : 'spark', x + rnd(-8, 8), y + rnd(-8, 8), { vx: rnd(-46, 46), vy: rnd(-58, -12), g: 120, life: rnd(0.32, 0.52), c: c || '#ffd23a' }); },
    ring(x, y, r0, r1, c, life, sy) { if (quiet) return; fx.spawn('ring', x, y, { r0: r0 || 3, r1: r1 || 16, c: c || '#ffe066', life: life || 0.34, sy: sy || 1 }); },
    heal() { if (!st) return; if (st.hearts < st.maxH) { st.hearts++; snd('happy'); sync(); } },
    bonus(n, x, y) { if (!st) return; st.skillPts = (st.skillPts || 0) + Math.max(1, n || 1);
      const cb = (typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
      const baseE = Math.max(st.lvEffort || 0, (st.prog || 0) >= 0.2 ? st.prog * lvEffort(st.gid, st.level) * 0.75 : 0);
      const effE = baseE + Math.min(st.skillPts * 0.045, Math.max(0.22, baseE * 0.45));
      const runCoins = st.coins - (st.directCoins || 0);
      const target = Math.max(runCoins, Math.floor(rawRunCoins(effE) * (1 + cb) + 1e-6));
      const delta = target - runCoins;
      if (delta > 0) { st.coins += delta; snd('coin'); if (x !== undefined) flt(x, y, '+' + delta, UI.I('coin')); }
      else { snd('combo', st.skillPts); if (x !== undefined) flt(x, y, '★', UI.I('star')); }
      sync(); },
    coin(n, x, y) {
      if (!st || !(n > 0)) return;
      const amt = Math.round(n);
      st.directCoins = (st.directCoins || 0) + amt;
      st.coins += amt;
      snd('coin');
      if (x !== undefined) flt(x, y, '+' + amt, UI.I('coin'));
      sync();
    },
    prog(v) { if (!st) return; st.prog = clamp(v, 0, 1); sync(); },
    over() { if (!st || st.over) return; st.over = true; st.overT = 1.3; if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble(); snd('fail'); if (G && G.onOver) G.onOver(); },
    get level() { return st ? st.level : 1; }, get hearts() { return st ? st.hearts : 0; }, get over_() { return st && st.over; },
    // duels: points for 'me' | 'fr'; first to d.first wins
    duelPts(who, n) { if (!st || st.over || !st.duel) return; st.duel[who] += n; sync(); if (st.duel.first && st.duel[who] >= st.duel.first) api.duelEnd(who === 'me'); },
    duelEnd(win) { if (!st || st.over || !st.duel) return; st.over = true; st.overT = 1.7; st.duel.win = !!win; snd(win ? 'level' : 'fail'); const F = DATA.FRIENDS[st.duel.fid]; msg(win ? 'Победа!' : fname(st.duel.fid) + (F.she ? ' победила!' : ' победил!')); if (G && G.onOver) G.onOver(); },
    get duel() { return st && st.duel; }, rng: () => rng(), seed: () => (st && st.seed) || 1, get st0() { return st ? st.start : 1; },
  };
  function update(dt) {
    if (!G || !st || !(dt > 0)) return; if (st.paused || UI.hasModal()) return; dt = Math.min(dt, 0.05);
    if (st.hitStop > 0) {
      st.hitStop = Math.max(0, st.hitStop - dt);
      if (st.inBuf) { st.inBuf.ttl -= dt; if (st.inBuf.ttl <= 0) st.inBuf = null; }
      fx.update(dt);
      if (st.over && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) results(); }
      return;
    }
    if (st.inBuf) {
      const b = st.inBuf; st.inBuf = null;
      if (!st.over) {
        if (b.kind === 'down') {
          if (G.down) G.down(b.a, b.b);
          if (b.released && G.up) G.up(b.released.a, b.released.b);
        } else if (b.kind === 'key') {
          if (G.key) G.key(b.a, b.b);
          if (b.released && G.key) G.key(b.a, false);
        }
      }
    }
    gT += dt;
    if (st.trauma > 0) { st.trauma = Math.max(0, st.trauma - dt * 2.6); st.shkPhase = (st.shkPhase || 0) + dt * 64; }
    if (st.kickX || st.kickY) {
      const kd = Math.exp(-26 * dt);
      st.kickX = Math.abs(st.kickX * kd) < 0.12 ? 0 : st.kickX * kd;
      st.kickY = Math.abs(st.kickY * kd) < 0.12 ? 0 : st.kickY * kd;
    }
    for (let i = sfxQ.length - 1; i >= 0; i--) {
      const q = sfxQ[i]; q.t -= dt;
      if (q.t <= 0) {
        sfxQ.splice(i, 1);
        if (G && G === q.cur && st && !st.paused && !UI.hasModal() && (!q.okFn || q.okFn())) snd(q.n);
      }
    }
    G.update(dt); fx.update(dt);
    if (!quiet && !st.over && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
      const ch = (typeof cv !== 'undefined' && cv && cv.height) || RH;
      const gy = (G && typeof G.gy === 'number') ? G.gy : 250;
      const opts = { ch, minY: 56, gy, g: G, api };
      if (G && typeof G.cheepsOpts === 'function') Object.assign(opts, G.cheepsOpts());
      CHEEPS.mg.update(dt, st.gid, st.level, opts);
    }
    if (st.over && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) results(); }
  }
  let mainCtx = null, mainP = null, shkCv = null, shkCtx = null, shkP = null;
  function render(ctx) {
    if (!G) return;
    const cvEl = ctx.canvas;
    const ch = (cvEl && cvEl.height) || RH;
    const mag = st && st.trauma > 0 ? st.trauma * st.trauma * 4.5 : 0;
    const dx = st ? clamp((mag > 0.15 ? Math.round(Math.sin(st.shkPhase || 0) * mag) : 0) + Math.round(st.kickX || 0), -4, 4) : 0;
    const dy = st ? clamp((mag > 0.15 ? Math.round(Math.cos((st.shkPhase || 0) * 1.37) * mag * 0.8) : 0) + Math.round(st.kickY || 0), -4, 4) : 0;
    if (dx === 0 && dy === 0) {
      ctx.clearRect(0, 0, RW, ch);
      if (ctx !== mainCtx) { mainCtx = ctx; mainP = Painter(ctx); }
      G.render(ctx, mainP);
      fx.draw(ctx, mainP, 0);
      if (!quiet && st && !st.over && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.draw(ctx, st.gid, st.level, ch, 56);
      return;
    }
    if (!shkCv || shkCv.height !== ch) {
      shkCv = PX.canvas(RW, ch);
      shkCtx = shkCv.getContext('2d');
      shkP = Painter(shkCtx);
    }
    shkCtx.clearRect(0, 0, RW, ch);
    G.render(shkCtx, shkP);
    fx.draw(shkCtx, shkP, 0);
    if (!quiet && st && !st.over && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.draw(shkCtx, st.gid, st.level, ch, 56);
    ctx.clearRect(0, 0, RW, ch);
    ctx.drawImage(shkCv, dx, dy);
    if (dy > 0) ctx.drawImage(shkCv, 0, 0, RW, 1, dx, 0, RW, dy);
    if (dy < 0) ctx.drawImage(shkCv, 0, ch - 1, RW, 1, dx, ch + dy, RW, -dy);
    if (dx > 0) {
      ctx.drawImage(shkCv, 0, 0, 1, ch, 0, dy, dx, ch);
      if (dy > 0) ctx.drawImage(shkCv, 0, 0, 1, 1, 0, 0, dx, dy);
      if (dy < 0) ctx.drawImage(shkCv, 0, ch - 1, 1, 1, 0, ch + dy, dx, -dy);
    }
    if (dx < 0) {
      ctx.drawImage(shkCv, RW - 1, 0, 1, ch, RW + dx, dy, -dx, ch);
      if (dy > 0) ctx.drawImage(shkCv, RW - 1, 0, 1, 1, RW + dx, 0, -dx, dy);
      if (dy < 0) ctx.drawImage(shkCv, RW - 1, ch - 1, 1, 1, RW + dx, ch + dy, -dx, -dy);
    }
  }
  function results() {
    if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble();
    if (st.duel) return duelResults();
    const s = S(), g = DATA.GAMES.find((x) => x.id === st.gid); const prev = s.best[st.gid] || 0; const kg0 = s.kg;
    const cb = (typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
    const finalCoins = calcRunCoins(st.gid, st.done, st.prog, st.skillPts, st.start, cb) + (st.directCoins || 0);
    if (finalCoins > st.coins) st.coins = finalCoins;
    const reached = st.done > 0 ? st.level : 0;
    GAME.gameReward(st.gid, st.done, st.coins, reached); const rec = reached > prev; const lost = kg0 - s.kg;
    const tr = (st.done > 0 && typeof TOUR !== 'undefined') ? TOUR.onResult(st.gid, reached) : null; // Round 18: the game of the week → his place in the tournament
    const dg = (typeof GAME !== 'undefined' && GAME.claimDailyGame) ? GAME.claimDailyGame(st.gid, st.done) : false;
    const newBest = Math.max(prev, reached);
    const w = UI.modal(`<h2>${rec ? 'Новый рекорд!' : 'Игра окончена'}</h2><img class="px hero" src="${HOME.portrait(undefined, rec ? 'laugh' : st.done === 0 ? 'sad' : undefined)}" alt="">
      <div class="kv"><span>Игра</span><b>${g.name}</b><span>Уровень</span><b>${st.level}</b><span>Пройдено уровней</span><b>${st.done}</b><span>Рекорд</span><b>${newBest ? 'ур. ' + newBest : '—'}</b></div>
      <div class="big">${UI.im(UI.I('coin'))}+${st.coins}</div>${lost > 0.01 ? `<p>Сброшено ${(Math.round(lost * 100) / 100).toString().replace('.', ',')} кг</p>` : ''}${tr ? `<p class="tour">${UI.im(UI.I('trophy'))}Турнир недели: ${tr.place}-е место</p>` : ''}${dg ? `<p class="tour">${UI.im(UI.I('star'))}Игра дня выполнена: +12 монет!</p>` : ''}
      <div class="bt"><button class="btn g" id="r-again">Ещё раз</button><button class="btn w" id="r-home">Домой</button></div>`);
    if (rec) snd('star');
    const gid = st.gid, L0 = st.start; G.done = true;
    w.querySelector('#r-again').onclick = () => { snd('click'); UI.closeModal(w); start(gid, L0); };
    w.querySelector('#r-home').onclick = () => { snd('click'); UI.closeModal(w); home(); };
  }
  function duelResults() {
    const d = st.duel, Fd = DATA.FRIENDS[d.fid];
    const cb = (d.win && typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
    const coins = calcDuelCoins(d, cb);
    GAME.duelReward(d.fid, d.win, coins);
    const dl = GAME.duelLeft ? GAME.duelLeft(d.fid) : 0;
    const againTxt = dl > 0 ? 'Реванш · 60м' : 'Реванш';
    const w = UI.modal(`<h2>${d.win ? 'Победа!' : fname(d.fid) + (Fd.she ? ' победила!' : ' победил!')}</h2><div class="duo"><img class="px" src="${HOME.portrait(undefined, d.win ? 'laugh' : 'sad')}" alt=""><b>${d.me} : ${d.fr}</b><img src="${FART.portrait(d.fid)}" alt=""></div>
      <p>${fname(d.fid)}: «${d.win ? Fd.lose : Fd.win}»</p><div class="big">${UI.im(UI.I('coin'))}+${coins}</div>
      <div class="bt"><button class="btn ${dl > 0 ? 'w cd' : 'g'}" id="r-again"${dl > 0 ? ' aria-disabled="true"' : ''}>${againTxt}</button><button class="btn w" id="r-home">Домой</button></div>`);
    if (d.win) { snd('star'); for (let i = 0; i < 24; i++) fx.spawn('confetti', rnd(10, 170), rnd(30, 80), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']), vx: rnd(-30, 30), vy: rnd(-10, 40), g: 80, drag: 0.8, life: rnd(1.2, 2), wob: 5 }); }
    const gid = st.gid, fid = d.fid; G.done = true;
    w.querySelector('#r-again').onclick = () => {
      const rem = GAME.duelLeft ? GAME.duelLeft(fid) : 0;
      if (rem > 0) { snd('nope'); UI.toast('Дуэль будет доступна через ' + fmtDuelCd(rem), UI.I('game')); return; }
      snd('click'); UI.closeModal(w); start(gid, 1);
    };
    w.querySelector('#r-home').onclick = () => { snd('click'); UI.closeModal(w); home(); };
  }
  function clearKeys() { if (st) st.inBuf = null; if (!G) return; if (G.up) G.up(90, 160); if (G.key) for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyC', 'Digit1', 'Digit2', 'Digit3', 'Digit4']) G.key(k, false); }
  function home() { if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble(); if (typeof document !== 'undefined') { const u = document.getElementById('ui'); if (u) u.classList.remove('g-keys', 'g-space'); const gh = document.getElementById('ghud'); if (gh) gh.style.transform = ''; } if (AUDIO.hush) AUDIO.hush(); if (AUDIO.duck) AUDIO.duck(false, 'pause'); if (AUDIO.setIntensity) AUDIO.setIntensity(0); AUDIO.track('home'); if (AUDIO.setAmbience && typeof HOME !== 'undefined') AUDIO.setAmbience(HOME.room); if (typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.reset(''); G = null; st = null; fx.clear(); sfxQ.length = 0; const gm = document.getElementById('gmsg'); if (gm) gm.remove(); if (UI.clearFloats) UI.clearFloats(); UI.gameHud(false); APP.setScene('home'); UI.setBar(HOME.room); UI.refresh(); }
  function pause() {
    if (!st || st.over || st.paused) return; st.paused = true; if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble(); const gm = document.getElementById('gmsg'); if (gm) gm.remove(); clearKeys(); if (AUDIO.hush) AUDIO.hush(); if (AUDIO.duck) AUDIO.duck(true, 'pause'); const g = DATA.GAMES.find((x) => x.id === st.gid) || DUEL(st.gid);
    const w = UI.modal(`<h2>Пауза</h2>${st.duel ? `<p>${g.name} · счёт ${st.duel.me} : ${st.duel.fr}</p><p style="opacity:.75">Если выйти — дуэль не засчитается.</p>` : `<p>${g.name} · уровень ${st.level}</p><p>Заработано: ${st.coins} ${coinWord(st.coins)}</p>`}<div class="bt"><button class="btn g" id="p-go">Продолжить</button><button class="btn r" id="p-exit">Выйти</button></div>`);
    w.querySelector('#p-go').onclick = () => { snd('click'); UI.closeModal(w); if (st) st.paused = false; if (AUDIO.duck) AUDIO.duck(false, 'pause'); };
    w.querySelector('#p-exit').onclick = () => {
      snd('click'); UI.closeModal(w);
      if (st.duel) { if (st.duel.me + st.duel.fr > 0) { GAME.stat('energy', -4); GAME.save(true); } home(); return; }
      const c = st.coins, reached = st.done > 0 ? st.level : 0;
      if (st.done > 0 || c > 0) {
        GAME.gameReward(st.gid, st.done, c, reached);
        if (st.done > 0 && typeof TOUR !== 'undefined') TOUR.onResult(st.gid, reached);
      } else if (gT > 3) {
        GAME.stat('energy', -2); GAME.save(true);
      }
      home();
      if (c) UI.toast(`+${c} ${coinWord(c)} за игру`, UI.I('coin'));
    };
  }
  function snapshot(gid) {
    const keepG = G, keepSt = st, keepR = rng, keepGT = gT;
    try {
      quiet = true; gT = 0;
      st = { gid, level: 1, start: 1, coins: 0, directCoins: 0, done: 0, hearts: 3, maxH: 3, prog: 0, over: false, overT: 0, paused: false, trauma: 0, shkPhase: 0, hitStop: 0, kickX: 0, kickY: 0, inBuf: null };
      const D = DUEL(gid); if (D) { st.duel = { fid: D.fid, me: 0, fr: 0, first: D.first || 0, win: null, stage: stg() }; rng = mul(mix(7)); }
      const g = GAMES[gid](); g.init(1); if (g.demo) g.demo();
      for (let i = 0; i < 40; i++) { gT += 1 / 60; g.update(1 / 60); }
      const c = PX.canvas(RW, RH), x = c.getContext('2d'); g.render(x, Painter(x));
      const o = PX.canvas(RW, 120), ox = o.getContext('2d'); ox.drawImage(c, 0, g.snapY || 170, RW, 120, 0, 0, RW, 120);
      return o.toDataURL();
    } catch (e) { console.error(e); return UI.I('game'); }
    finally { G = keepG; st = keepSt; rng = keepR; gT = keepGT; quiet = false; if (!keepG) fx.clear(); }
  }
  // input routing
  const down = (x, y) => {
    if (!G || !st || st.over || st.paused) return;
    if (!quiet && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.tap) {
      const ch = (typeof cv !== 'undefined' && cv && cv.height) || RH;
      if (CHEEPS.mg.tap(x, y, ch, G, api)) { if (G.up) G.up(x, y); return; }
    }
    if (st.hitStop > 0) { st.inBuf = { kind: 'down', a: x, b: y, ttl: 0.14 }; return; }
    if (G.down) G.down(x, y);
  };
  const secondTap = (x, y) => { if (G && st && !st.over && !st.paused && G.secondTap) G.secondTap(x, y); };
  const move = (x, y) => {
    if (!G || !st || st.over || st.paused) return;
    if (st.hitStop > 0 && st.inBuf && st.inBuf.kind === 'down') { st.inBuf.a = x; st.inBuf.b = y; }
    if (G.move) G.move(x, y);
  };
  const up = (x, y) => {
    if (!G || !st || st.over || st.paused) return;
    if (st.hitStop > 0 && st.inBuf && st.inBuf.kind === 'down') { st.inBuf.released = { a: x, b: y }; return; }
    if (G.up) G.up(x, y);
  };
  const key = (k, d) => {
    if (k === 'Escape' && d) { pause(); return; }
    if (G && st && G.key && (!d || (!st.over && !st.paused))) {
      if (st.hitStop > 0) {
        if (d) { st.inBuf = { kind: 'key', a: k, b: d, ttl: 0.14 }; return; }
        if (st.inBuf && st.inBuf.kind === 'key' && st.inBuf.a === k) { st.inBuf.released = { a: k, b: false }; return; }
      }
      G.key(k, d);
    }
  };

  const GAMES = {};
  const CTX = {
    RW, RH, S, pick, rnd, clamp, fx, once, SPX, IT,
    snd, laterSfx, msg, tip, flt, easeOf, GS, GK, mp, drawM,
    mkSpring, gSpring, gSquish, PX_FONT, PX_FONT_57, pxText, mgSkyBand, drawGlow, mgDiffuse, drawSunRays,
    tile, ARTG, mul, mix, api,
    rng: () => rng(),
    get gT() { return gT; },
    get quiet() { return quiet; },
    get st() { return st; },
  };
  function register(id, init) { GAMES[id] = init(CTX); }
  return { register, intro, duelIntro, coinsFor, calcRunCoins, calcDuelCoins, ecoOf, easeOf, seed: (n) => { seed = n >>> 0; }, start, update, render, down, secondTap, move, up, key, clearKeys, pause, home, api, get active() { return !!G; }, get st() { return st; }, get G() { return G; }, fx };
})();
