'use strict';
// ===== Mini-games: framework + 5 games starring the monkey =====
const MINI = (() => {
  const RW = 180, RH = 320; const S = () => GAME.S;
  const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fx = FX.make(); const cache = {}; const once = (k, fn) => cache[k] || (cache[k] = fn());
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
  function drawM(ctx, p, x, y, xf) {
    const sp = SPR.get(p, 'game');
    const leanX = xf && xf.rot ? Math.round(xf.rot * 6) : 0;
    const punchY = xf && xf.sy ? clamp(Math.round((1 - xf.sy) * 9), -3, 2) : 0;
    ctx.drawImage(sp.cv, Math.round(x + leanX - sp.ox), Math.round(y + punchY - sp.oy));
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
    'Е': [7, 4, 6, 4, 7], 'Ё': [5, 7, 4, 6, 7], 'Ж': [5, 5, 7, 5, 5], 'З': [7, 1, 3, 1, 7], 'И': [5, 5, 7, 5, 5],
    'Й': [2, 5, 5, 7, 5], 'К': [5, 5, 6, 5, 5], 'Л': [3, 5, 5, 5, 5], 'М': [5, 7, 5, 5, 5], 'Н': [5, 5, 7, 5, 5],
    'О': [7, 5, 5, 5, 7], 'П': [7, 5, 5, 5, 5], 'Р': [7, 5, 7, 4, 4], 'С': [7, 4, 4, 4, 7], 'Т': [7, 2, 2, 2, 2],
    'У': [5, 5, 7, 1, 6], 'Ф': [2, 7, 7, 2, 2], 'Х': [5, 5, 2, 5, 5], 'Ц': [5, 5, 5, 7, 1], 'Ч': [5, 5, 7, 1, 1],
    'Ш': [5, 5, 5, 5, 7], 'Щ': [5, 5, 5, 7, 1], 'Ъ': [6, 2, 7, 5, 7], 'Ы': [5, 5, 7, 5, 7], 'Ь': [4, 4, 7, 5, 7],
    'Э': [7, 1, 3, 1, 7], 'Ю': [5, 7, 7, 7, 5], 'Я': [7, 5, 7, 3, 5],
    '·': [0, 0, 2, 0, 0], '-': [0, 0, 7, 0, 0], '!': [2, 2, 2, 0, 2], '+': [0, 2, 7, 2, 0], ' ': [0, 0, 0, 0, 0],
  };
  function pxText(P, str, x, y, col, align = 'left') {
    const s = String(str || '').toUpperCase();
    const w = s.length * 4 - 1;
    let x0 = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const y0 = Math.round(y);
    for (let i = 0; i < s.length; i++) {
      const g = PX_FONT[s[i]] || PX_FONT[' '];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((g[r] >> (2 - c)) & 1) P.p(x0 + c, y0 + r, col);
      x0 += 4;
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
  function rot90Raw(src, q) {
    q = ((q % 4) + 4) % 4;
    if (q === 0) return src;
    const sw = src.width, sh = src.height;
    const dw = (q & 1) ? sh : sw, dh = (q & 1) ? sw : sh;
    const out = PX.canvas(dw, dh), sx = src.getContext('2d').getImageData(0, 0, sw, sh).data;
    const ox = out.getContext('2d'), od = ox.createImageData(dw, dh), d = od.data;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const dx = q === 1 ? sh - 1 - y : q === 2 ? sw - 1 - x : y;
      const dy = q === 1 ? x : q === 2 ? sh - 1 - y : sw - 1 - x;
      const si = (y * sw + x) * 4, di = (dy * dw + dx) * 4;
      d[di] = sx[si]; d[di + 1] = sx[si + 1]; d[di + 2] = sx[si + 2]; d[di + 3] = sx[si + 3];
    }
    ox.putImageData(od, 0, 0);
    return out;
  }
  const rot90 = (key, src, q) => once(key + '_r' + (((q % 4) + 4) % 4), () => rot90Raw(src, q));
  const flipSprCache = new Map();
  function rot90Spr(sp, q) {
    q = ((q % 4) + 4) % 4;
    if (q === 0) return sp.cv;
    const k = (sp.key || 'm') + '_r' + q;
    let c = flipSprCache.get(k);
    if (c) { flipSprCache.delete(k); flipSprCache.set(k, c); return c; }
    c = rot90Raw(sp.cv, q);
    flipSprCache.set(k, c);
    if (flipSprCache.size > 120) flipSprCache.delete(flipSprCache.keys().next().value);
    return c;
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
    bee: () => once('bee', () => SPX(16, 13, (a) => { a.ell(8.0, 8.0, 5.4, 3.8, IT, a.mat('bee', '#ffd23a')); }, (d) => {
      for (let y = 4; y < 12; y++) { d.pxk(6, y, '#2a1a10', 1 << 20); d.pxk(7, y, '#2a1a10', 1 << 20); d.pxk(10, y, '#2a1a10', 1 << 20); d.pxk(11, y, '#2a1a10', 1 << 20); }
      d.px(4, 6, '#ffffff'); d.px(5, 6, '#2a1a10'); d.px(4, 7, '#2a1a10'); d.px(5, 7, '#2a1a10');
      d.px(3, 4, '#2a1a10'); d.px(2, 3, '#2a1a10');
      d.px(14, 8, '#2a1a10'); d.px(15, 8, '#2a1a10');
    })),
    bunch: () => once('bunch', () => { const b = ART.food('banana'), c = PX.canvas(24, 22), x = c.getContext('2d'); x.drawImage(b, 0, 4); x.drawImage(b, 8, 6); x.drawImage(b, 4, 0); return c; }),
    balloon: () => once('balloon', () => SPX(24, 29, (a) => { const m = a.mat('balloon', '#ef4d6a'); a.ell(12, 11.5, 10, 11, IT, m); a.poly([[10, 22], [14, 22], [12, 25.5]], IT, m); }, (d) => { d.px(7, 6, '#ffffff'); d.px(8, 5, '#ffffff'); d.px(7, 7, '#ffd0da'); d.px(9, 5, '#ffd0da'); })),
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
        const ink = lit ? '#2c1824' : '#523426', cy = Math.round(topY);
        if (i === 0) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) d.pxk(19 + dx, cy + dy, ink, 1 << 21); }
        else if (i === 1) { d.pxk(19, cy - 1, ink, 1 << 21); for (let dx = -1; dx <= 1; dx++) d.pxk(19 + dx, cy, ink, 1 << 21); for (let dx = -2; dx <= 2; dx++) d.pxk(19 + dx, cy + 1, ink, 1 << 21); }
        else if (i === 2) { for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) d.pxk(19 + dx, cy + dy, ink, 1 << 21); }
        else { d.pxk(19, cy - 1, ink, 1 << 21); for (let dx = -2; dx <= 2; dx++) d.pxk(19 + dx, cy, ink, 1 << 21); d.pxk(19, cy + 1, ink, 1 << 21); }
        for (let x = bx0 + 1; x <= bx1 - 1; x++) { d.pxk(x, 21 + (sq === 1 ? 1 : 0), '#3b2433', 1 << 20); d.pxk(x, 31, '#3b2433', 1 << 20); }
        for (let k = 0; k < 4; k++) { const x = 9 + k * 7; d.pxk(x, 20 + (sq === 1 ? 1 : 0), '#e8e0c8', 1 << 20); d.pxk(x, 30, '#e8e0c8', 1 << 20); }
      });
    }),
  };

  // ---------- framework ----------
  function intro(gid) {
    const g = DATA.GAMES.find((x) => x.id === gid); if (!g) return; const s = S(); const best = s.best[gid] || 0;
    if (!canGo(gid)) return;
    if (!GAME.ageOK(g)) { UI.toast(`Игра откроется на этапе «${DATA.AGES[g.age].name}»`, UI.I('sprout')); return; }
    if (s.st.energy < 10) { const l = pick(DATA.LINES.tooTired); UI.toast(l + ' Сначала поспи.', UI.I('energy')); HOME.say(l, 'sad'); return; }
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
    vine: 'держи палец слева/справа или ← →',
    balloon: 'тапай или пробел',
    bongo: 'тапай барабаны или 1–4',
    gym: 'тапай или пробел',
    stack: 'тапай или пробел — ящик падает',
    super: 'тапай — прыжок, держи — выше',
    race: 'веди пальцем или ← →',
    space: 'веди пальцем или ← → ↑ ↓, 2-й тап / Пробел — мега-бомба',
  };
  const MAXH = { catch: 3, vine: 3, balloon: 1, bongo: 3, gym: 3, stack: 3, super: 2, race: 3, space: 3 };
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
  function duelIntro(fid) {
    const D = DATA.DUELS.find((d) => d.fid === fid), s = S(), rec = s.friends[fid] || {}; if (!D) return;
    if (!canGo(D.id)) return;
    if (s.st.energy < 10) { const l = pick(DATA.LINES.tooTired); UI.toast(l + ' Сначала поспи.', UI.I('energy')); HOME.say(l, 'sad'); return; }
    const shot = snapshot(D.id);
    const w = UI.modal(`<h2>${D.name}</h2><div class="duo"><img class="px" src="${HOME.portrait()}" alt=""><b>VS</b><img src="${FART.portrait(fid)}" alt=""></div><img class="photo" src="${shot}" alt=""><p>${D.desc}</p>
      <p style="opacity:.75">Побед ${rec.w || 0} · поражений ${rec.l || 0} · ${D.hint}</p><div class="bt"><button class="btn g" id="d-go">Дуэль!</button><button class="btn w" data-close>Назад</button></div>`, { dismiss: true });
    w.querySelector('#d-go').onclick = () => { snd('click'); UI.closeModal(w); start(D.id, 1); };
    return w;
  }
  function start(gid, L0) {
    if (typeof document !== 'undefined') { const u = document.getElementById('ui'); if (u) { u.classList.toggle('g-keys', gid === 'd_keys'); u.classList.toggle('g-space', gid === 'space'); } }
    const s = S(); if (!canGo(gid)) { if (G) home(); return; }
    if (s.st.energy < 10) { home(); UI.toast(pick(DATA.LINES.tooTired), UI.I('energy')); return; }
    HOME.pause(); if (HOME.clearFear) HOME.clearFear(); if (AUDIO.stopLive) AUDIO.stopLive(); if (typeof FRIENDS !== 'undefined' && FRIENDS.onLeaveHome) FRIENDS.onLeaveHome(); UI.reset(); APP.setScene('game'); fx.clear(); sfxQ.length = 0; gT = 0;
    const D = DUEL(gid);
    AUDIO.track(AUDIO.TRACKS[gid] ? gid : D && AUDIO.TRACKS[D.base] ? D.base : D ? 'stack' : 'home'); // Round 10 #6: every game has its own tune (Ключики — the swing one)
    st = { gid, level: L0, start: L0, coins: 0, coinRem: 0, lvEffort: 0, skillPts: 0, done: 0, hearts: MAXH[gid] || 0, maxH: MAXH[gid] || 0, prog: 0, over: false, overT: 0, paused: false, shake: 0, trauma: 0, shkPhase: 0, hitStop: 0, kg0: s.kg };
    st.seed = seed || ((Date.now() ^ (Math.random() * 1e9)) >>> 0); seed = 0; // Round 7 #6: every run has a seed (duels: the AI, «Супер Абибян»: the levels)
    if (D) { st.duel = { fid: D.fid, me: 0, fr: 0, first: D.first || 0, win: null, stage: stg() }; rng = mul(mix(st.seed)); }
    UI.gameHud(true, { hint: HINT[gid] || (D && D.hint), duel: D ? { a: s.name, f: fname(D.fid) } : null }); G = GAMES[gid](); if (typeof CHEEPS !== 'undefined') { if (CHEEPS.cancelPursuit) CHEEPS.cancelPursuit(); if (CHEEPS.mg) CHEEPS.mg.reset(gid); } G.init(L0); sync();
    if (D) msg(D.name, (DATA.FRIENDS[D.fid].she ? 'соперница: ' : 'соперник: ') + fname(D.fid)); else { const g = DATA.GAMES.find((x) => x.id === gid); msg(g.name, 'Уровень ' + L0); } snd('whoosh');
  }
  function sync() { if (st && !quiet && st.duel) { UI.gameHudSet({ duel: st.duel }); return; } if (st && !quiet) UI.gameHudSet({ level: st.level, prog: st.prog, coins: st.coins, hearts: st.hearts, maxH: st.maxH }); }
  const api = {
    levelUp() { if (!st || st.over) return;
      const cb = (typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
      st.lvEffort = (st.lvEffort || 0) + lvEffort(st.gid, st.level);
      const effE = st.lvEffort + Math.min((st.skillPts || 0) * 0.045, Math.max(0.22, st.lvEffort * 0.45));
      const target = Math.max(st.done + 1, Math.floor(rawRunCoins(effE) * (1 + cb) + 1e-6));
      const c = Math.max(0, target - st.coins);
      st.coins += c; st.done++; st.level++; st.prog = 0; snd('level'); msg('Уровень ' + st.level + '!', c > 0 ? `+${c} ${coinWord(c)}` : 'Супер!');
      for (let i = 0; i < 18; i++) fx.spawn('confetti', rnd(10, 170), rnd(40, 90), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']), vx: rnd(-30, 30), vy: rnd(-10, 40), g: 80, drag: 0.8, life: rnd(1.2, 2), wob: 5 });
      if ((st.level - 1) % 5 === 0) for (let i = 0; i < 8; i++) fx.spawn('star', rnd(30, 150), rnd(50, 100), { vx: rnd(-40, 40), vy: rnd(-50, -10), g: 120, life: 0.7, c: '#ffd23a' });
      if (G.onLevel) G.onLevel(st.level); sync(); },
    hurt() { if (!st || st.over) return true; st.hearts--; api.shake(4); api.hitStop(0.042); snd('hit'); sync(); if (st.hearts <= 0) { api.over(); return true; } return false; },
    shake(v) { if (!st || quiet) return; st.trauma = Math.min(1, (st.trauma || 0) + Math.min(0.95, (v || 3) * 0.14)); },
    addTrauma(a) { if (!st || quiet) return; st.trauma = Math.min(1, (st.trauma || 0) + (a || 0)); },
    hitStop(sec) { if (!st || quiet) return; st.hitStop = Math.max(st.hitStop || 0, Math.min(0.065, sec || 0.04)); },
    dust(x, y, c, n) { if (quiet) return; const kN = n || 4; for (let k = 0; k < kN; k++) fx.spawn('puff', x + rnd(-6, 6), y + rnd(-2, 2), { c: c || '#e8dcc0', r0: 1.4, r1: 4.2, vx: rnd(-24, 24), vy: rnd(-26, -6), life: rnd(0.24, 0.38), alpha: 0.75 }); },
    stars(x, y, c, n) { if (quiet) return; const kN = n || 5; for (let k = 0; k < kN; k++) fx.spawn(k % 2 ? 'star' : 'spark', x + rnd(-8, 8), y + rnd(-8, 8), { vx: rnd(-46, 46), vy: rnd(-58, -12), g: 120, life: rnd(0.32, 0.52), c: c || '#ffd23a' }); },
    ring(x, y, r0, r1, c, life, sy) { if (quiet) return; fx.spawn('ring', x, y, { r0: r0 || 3, r1: r1 || 16, c: c || '#ffe066', life: life || 0.34, sy: sy || 1 }); },
    heal() { if (!st) return; if (st.hearts < st.maxH) { st.hearts++; snd('happy'); sync(); } },
    bonus(n, x, y) { if (!st) return; st.skillPts = (st.skillPts || 0) + Math.max(1, n || 1);
      const cb = (typeof GAME !== 'undefined' && GAME.bonuses) ? (GAME.bonuses().vals.gameCoins || 0) : 0;
      const baseE = Math.max(st.lvEffort || 0, (st.prog || 0) >= 0.2 ? st.prog * lvEffort(st.gid, st.level) * 0.75 : 0);
      const effE = baseE + Math.min(st.skillPts * 0.045, Math.max(0.22, baseE * 0.45));
      const target = Math.max(st.coins, Math.floor(rawRunCoins(effE) * (1 + cb) + 1e-6));
      const delta = target - st.coins;
      if (delta > 0) { st.coins += delta; snd('coin'); if (x !== undefined) flt(x, y, '+' + delta, UI.I('coin')); }
      else { snd('coin'); if (x !== undefined) flt(x, y, '★', UI.I('star')); }
      sync(); },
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
      fx.update(dt);
      if (st.over && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) results(); }
      return;
    }
    gT += dt;
    if (st.trauma > 0) { st.trauma = Math.max(0, st.trauma - dt * 2.6); st.shkPhase = (st.shkPhase || 0) + dt * 64; }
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
      const gy = (G && G.st && typeof G.st === 'function' && G.st().gy) || 250;
      CHEEPS.mg.update(dt, st.gid, st.level, { ch, minY: 56, gy, g: G, api });
    }
    if (st.over && st.overT > 0) { st.overT -= dt; if (st.overT <= 0) results(); }
  }
  function drawFloorExt(ctx, P, gid, ch) {
    // All tall-screen mini-games now render full-height backgrounds natively
  }
  let shkCv = null, shkCtx = null, shkP = null;
  function render(ctx) {
    if (!G) return;
    const cvEl = ctx.canvas;
    const ch = (cvEl && cvEl.height) || RH;
    const gid = st ? st.gid : '';
    const mag = st && st.trauma > 0 ? st.trauma * st.trauma * 4.5 : 0;
    const dx = mag > 0.15 ? Math.round(Math.sin(st.shkPhase || 0) * mag) : 0;
    const dy = mag > 0.15 ? Math.round(Math.cos((st.shkPhase || 0) * 1.37) * mag * 0.8) : 0;
    if (dx === 0 && dy === 0) {
      ctx.clearRect(0, 0, RW, ch);
      const P = Painter(ctx);
      G.render(ctx, P);
      fx.draw(ctx, P, 0);
      if (!quiet && st && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.draw(ctx, st.gid, st.level, ch, 56);
      if (ch > RH) drawFloorExt(ctx, P, gid, ch);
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
    if (!quiet && st && !st.duel && typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.draw(shkCtx, st.gid, st.level, ch, 56);
    if (ch > RH) drawFloorExt(shkCtx, shkP, gid, ch);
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
    const finalCoins = calcRunCoins(st.gid, st.done, st.prog, st.skillPts, st.start, cb);
    if (finalCoins > st.coins) st.coins = finalCoins;
    const reached = st.done > 0 ? st.level : 0;
    GAME.gameReward(st.gid, st.done, st.coins, reached); const rec = reached > prev; const lost = kg0 - s.kg;
    const tr = (st.done > 0 && typeof TOUR !== 'undefined') ? TOUR.onResult(st.gid, reached) : null; // Round 18: the game of the week → his place in the tournament
    const newBest = Math.max(prev, reached);
    const w = UI.modal(`<h2>${rec ? 'Новый рекорд!' : 'Игра окончена'}</h2><img class="px hero" src="${HOME.portrait()}" alt="">
      <div class="kv"><span>Игра</span><b>${g.name}</b><span>Уровень</span><b>${st.level}</b><span>Пройдено уровней</span><b>${st.done}</b><span>Рекорд</span><b>${newBest ? 'ур. ' + newBest : '—'}</b></div>
      <div class="big">${UI.im(UI.I('coin'))}+${st.coins}</div>${lost > 0.01 ? `<p>Сброшено ${(Math.round(lost * 100) / 100).toString().replace('.', ',')} кг</p>` : ''}${tr ? `<p class="tour">${UI.im(UI.I('trophy'))}Турнир недели: ${tr.place}-е место</p>` : ''}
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
    const w = UI.modal(`<h2>${d.win ? 'Победа!' : fname(d.fid) + (Fd.she ? ' победила!' : ' победил!')}</h2><div class="duo"><img class="px" src="${HOME.portrait()}" alt=""><b>${d.me} : ${d.fr}</b><img src="${FART.portrait(d.fid)}" alt=""></div>
      <p>${fname(d.fid)}: «${d.win ? Fd.lose : Fd.win}»</p><div class="big">${UI.im(UI.I('coin'))}+${coins}</div>
      <div class="bt"><button class="btn g" id="r-again">Реванш</button><button class="btn w" id="r-home">Домой</button></div>`);
    if (d.win) { snd('star'); for (let i = 0; i < 24; i++) fx.spawn('confetti', rnd(10, 170), rnd(30, 80), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']), vx: rnd(-30, 30), vy: rnd(-10, 40), g: 80, drag: 0.8, life: rnd(1.2, 2), wob: 5 }); }
    const gid = st.gid; G.done = true;
    w.querySelector('#r-again').onclick = () => { snd('click'); UI.closeModal(w); start(gid, 1); };
    w.querySelector('#r-home').onclick = () => { snd('click'); UI.closeModal(w); home(); };
  }
  function clearKeys() { if (!G) return; if (G.up) G.up(90, 160); if (G.key) for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter']) G.key(k, false); }
  function home() { if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble(); if (typeof document !== 'undefined') { const u = document.getElementById('ui'); if (u) u.classList.remove('g-keys', 'g-space'); const gh = document.getElementById('ghud'); if (gh) gh.style.transform = ''; } if (AUDIO.hush) AUDIO.hush(); AUDIO.track('home'); if (typeof CHEEPS !== 'undefined' && CHEEPS.mg) CHEEPS.mg.reset(''); G = null; st = null; fx.clear(); sfxQ.length = 0; const gm = document.getElementById('gmsg'); if (gm) gm.remove(); if (UI.clearFloats) UI.clearFloats(); UI.gameHud(false); APP.setScene('home'); UI.setBar(HOME.room); UI.refresh(); }
  function pause() {
    if (!st || st.over || st.paused) return; st.paused = true; if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble(); clearKeys(); if (AUDIO.hush) AUDIO.hush(); const g = DATA.GAMES.find((x) => x.id === st.gid) || DUEL(st.gid);
    const w = UI.modal(`<h2>Пауза</h2>${st.duel ? `<p>${g.name} · счёт ${st.duel.me} : ${st.duel.fr}</p><p style="opacity:.75">Если выйти — дуэль не засчитается.</p>` : `<p>${g.name} · уровень ${st.level}</p><p>Заработано: ${st.coins} ${coinWord(st.coins)}</p>`}<div class="bt"><button class="btn g" id="p-go">Продолжить</button><button class="btn r" id="p-exit">Выйти</button></div>`);
    w.querySelector('#p-go').onclick = () => { snd('click'); UI.closeModal(w); if (st) st.paused = false; };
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
      st = { gid, level: 1, start: 1, coins: 0, done: 0, hearts: 3, maxH: 3, prog: 0, over: false, overT: 0, paused: false, shake: 0, trauma: 0, shkPhase: 0, hitStop: 0 };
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
  const down = (x, y) => { if (G && st && !st.over && !st.paused && G.down) G.down(x, y); };
  const secondTap = (x, y) => { if (G && st && !st.over && !st.paused && G.secondTap) G.secondTap(x, y); };
  const move = (x, y) => { if (G && st && !st.over && !st.paused && G.move) G.move(x, y); };
  const up = (x, y) => { if (G && st && !st.over && !st.paused && G.up) G.up(x, y); };
  const key = (k, d) => { if (k === 'Escape' && d) { pause(); return; } if (G && st && G.key && (!d || (!st.over && !st.paused))) G.key(k, d); };

  // =====================================================================
  // 1) Банановый ливень — catch falling bananas
  // =====================================================================
  function bgCatch(ch = RH, gy = ch - 28) { return once('bgCatch_' + ch + '_' + gy, () => tile(RW, ch, (P, x) => {
    const dy = gy - 292, sunY = ch > RH ? 78 : 56;
    ROOMS.vgrad(P, 0, 0, RW, gy - 4, ['#54aee8', '#7ac4f2', '#a8dcf8', '#daf2fc']);
    x.globalAlpha = 0.45; P.circ(144, sunY, 20, '#fff8d4'); x.globalAlpha = 1; P.circ(144, sunY, 12, '#ffe066'); P.circ(141, sunY - 3, 5, '#fff8c4');
    ROOMS.cloud(P, 36, 60, 0.9); ROOMS.cloud(P, 100, 96, 0.7); ROOMS.cloud(P, 160, 128, 0.6);
    for (let i = 0; i < RW; i++) { const h = Math.round(196 + dy + Math.sin(i / 21) * 9 + Math.sin(i / 7.3) * 3); P.vl(i, h, gy - h, '#8ec994'); P.p(i, h, '#bce8b0'); P.p(i, h + 1, '#a4da9e'); }
    for (let i = 0; i < RW; i++) { const h = Math.round(226 + dy + Math.sin(i / 29 + 2) * 7 + Math.sin(i / 11) * 2); P.vl(i, h, gy - h, '#5cb454'); P.p(i, h, '#94df78'); P.p(i, h + 1, '#78cc64'); }
    for (let k = 0; k < 10; k++) { const bx = k * 20 + 6, br = 9 + (k % 3) * 3, by = gy - 4; P.ell(bx, by, br, 6 + (k % 2) * 2, '#3d8f38'); P.ell(bx - 2, by - 2, br - 3, 4, '#58b448'); P.ell(bx - 3, by - 4, Math.max(2, br - 6), 2, '#86dc68'); }
    const tr = ROOMS.fur('tree', ROOMS.FUR.tree); x.drawImage(tr, -38, 104 + dy); x.save(); x.translate(RW, 0); x.scale(-1, 1); x.drawImage(tr, -40, 118 + dy); x.restore();
    P.r(0, gy - 4, RW, 12, '#4ea03c'); P.hl(0, gy - 4, RW, '#82d660'); P.hl(0, gy - 3, RW, '#6ac24e');
    // Dense varied grass blades, meadow flowers & shaded grass lip
    for (let i = 0; i < RW; i += 2) {
      const gh = 2 + ((i * 7 + (i >> 2)) % 4);
      P.vl(i, gy - 4 - gh, gh, i % 4 === 0 ? '#96e472' : i % 6 === 0 ? '#68bc48' : '#76cc58');
      if (i % 10 === 4) P.p(i + 1, gy - 5, '#3b7e2e');
      if (i % 22 === 8) { P.p(i, gy - 6, '#ffffff'); P.p(i, gy - 5, '#ffe868'); }
      else if (i % 26 === 14) { P.p(i, gy - 5, '#ff8aa8'); P.p(i + 1, gy - 5, '#ffd0e0'); }
    }
    const soilY = gy + 6, soilH = ch - soilY;
    P.r(0, soilY, RW, soilH, '#7d5034'); P.hl(0, soilY, RW, '#56341e'); P.hl(0, soilY + 1, RW, '#946444');
    // Hanging tree roots & grass overhangs along soil lip
    for (let i = 4; i < RW; i += 9) { const d = 2 + (i % 3); P.vl(i, soilY, d, '#3e8432'); if (i < 34 || i > RW - 36) P.vl(i + 2, soilY + 1, d + 2, '#4a2b18'); }
    if (soilH > 26) { const midY = soilY + Math.round(soilH * 0.42); P.r(0, midY, RW, ch - midY, '#663f28'); P.hl(0, midY, RW, '#583520'); P.hl(0, midY + 1, RW, '#784c32'); }
    if (soilH > 58) { const botY = soilY + Math.round(soilH * 0.74); P.r(0, botY, RW, ch - botY, '#52301d'); P.hl(0, botY, RW, '#462818'); }
    for (let k = 0; k < Math.max(36, Math.round(soilH * 1.5)); k++) {
      const px = Math.floor(PX.hash(k, 1, 4) * RW), py = soilY + 4 + Math.floor(PX.hash(k, 2, 4) * Math.max(12, soilH - 6));
      if (k % 13 === 0 && px + 3 < RW && py + 2 < ch) { // shaded pebble
        P.r(px, py, 3, 2, '#9a8a78'); P.p(px, py, '#b8a894'); P.r(px, py + 2, 3, 1, '#482a18');
      } else {
        P.p(px, py, k % 5 === 0 ? '#a87852' : k % 3 === 0 ? '#402414' : k % 2 ? '#5e3a22' : '#906240');
      }
    }
  })); }
  // Round 13c: a jump for the banana games (solo and the duel): ↑ / W / пробел, a swipe up, or a quick tap on Абибян.
  // In the air his hands reach higher (the catch zone rises with him) — his answer to quick Пуся. After landing a short rest
  // (a press in its last 0.25 s waits and fires — not lost); in the air he steers slower. Balanced in tools/duelbal.js.
  const JMP = { T: 0.5, H: 20, CD: 0.6, AIR: 0.4 };
  function jumper(m, canJump, Y) {
    m.jt = 0; m.cd = 0; m.jq = 0;
    let downX = null, downY = null, downT = 0, downOnMk = false, maxMove = 0, swiped = false;
    const hist = [];
    const nowMs = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const J = {
      h: () => (m.jt > 0 ? JMP.H * Math.sin(Math.PI * (1 - m.jt / JMP.T)) : 0),
      press() { if (!canJump() || m.jt > 0) return; if (m.cd > 0) { m.jq = 0.25; return; } m.jt = JMP.T; m.jq = 0; snd('jump'); },
      tick(dt) { if (m.jt > 0) { m.jt -= dt; if (m.jt <= 0) { m.jt = 0; m.cd = JMP.CD; } } else if (m.cd > 0) m.cd -= dt; if (m.jq > 0) { m.jq -= dt; if (m.cd <= 0) J.press(); } },
      stop() { if (m.jt > 0) { m.jt = 0; m.cd = JMP.CD; } m.jq = 0; },
      down(x, y) {
        if (x === undefined || y === undefined) { downX = null; downY = null; hist.length = 0; return; }
        const t = nowMs();
        downX = x; downY = y; downT = t; maxMove = 0; swiped = false;
        downOnMk = Math.abs(x - m.x) <= 24 && y >= Y - 86 && y <= Y + 14;
        hist.length = 0; hist.push({ t, x, y });
      },
      move(x, y) {
        if (y === undefined || downY === null) return;
        const xx = x === undefined ? downX : x, t = nowMs();
        maxMove = Math.max(maxMove, Math.hypot(xx - downX, y - downY));
        hist.push({ t, x: xx, y });
        while (hist.length > 1 && t - hist[0].t > 160) hist.shift();
        let anchor = hist[0];
        for (let i = 1; i < hist.length; i++) if (hist[i].y > anchor.y) anchor = hist[i];
        const dyUp = anchor.y - y, dx = Math.abs(xx - anchor.x);
        if (dyUp >= 22 && dx <= dyUp * 1.2) {
          J.press();
          swiped = true;
          hist.length = 0; hist.push({ t, x: xx, y });
        }
      },
      up() {
        if (!swiped && downOnMk && maxMove <= 10 && nowMs() - downT <= 280) J.press();
        downX = null; downY = null; downOnMk = false; hist.length = 0;
      },
      key(k, d) { if (d && (k === 'ArrowUp' || k === 'KeyW' || k === 'Space')) J.press(); },
    };
    return J;
  }
  function Catch() {
    let m, items, spawnT, caught, need, stun, keys = {}, target = null, faceT = 0, faceE = null, K = 1, J = null, sp = mkSpring(), combo = 0, prevJy = 0;
    const ch0 = (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const Y = ch0 > RH ? ch0 - 28 - Math.round(ch0 * 0.14) : 292;
    const g = {
      snapY: 180,
      init(L) { m = { x: 90, vx: 0, step: 0 }; items = []; spawnT = 0.8; stun = 0; combo = 0; prevJy = 0; sp = mkSpring(); K = GK(0.7); J = jumper(m, () => !api.over_ && stun <= 0, Y); setup(L); },
      zone: () => [Y - 76 * K, Y - 34 * K, (18 + 10 * GAME.fat()) * (0.5 + 0.5 * K)], // Round 10 #7 & Round 59: generous reach for edge-to-edge catching
      get jy() { return J ? J.h() : 0; }, get m() { return m; }, get items() { return items; },
      onLevel(L) { setup(L); api.heal(); },
      demo() { items.push({ type: 'banana', x: 70, y: 210, vy: 0, ph: 0 }, { type: 'coconut', x: 130, y: 190, vy: 0, ph: 0 }, { type: 'gold', x: 40, y: 230, vy: 0, ph: 0 }); },
      cheepsAnchor() {
        const tg = items.find((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 60 && it.y < Y - 75);
        return tg ? { x: Math.round(tg.x), y: Math.round(tg.y) } : { x: 90, y: 120 };
      },
      cheepsApply(ev) {
        const tg = items.find((it) => (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') && it.y > 60 && it.y < Y - 85 && !it.swatted);
        if (tg) {
          const pushDir = tg.x < 48 ? 1 : tg.x > 132 ? -1 : -((ev && ev.side) || 1);
          tg.vx = pushDir * rnd(90, 125);
          tg.vy = Math.max(45, tg.vy * 0.85);
          tg.swatted = 1;
          api.stars(tg.x, tg.y, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(tg.x), y: Math.round(tg.y) } };
        }
        return { pawTarget: { x: 90, y: 118 } };
      },
      update(dt) {
        const L = api.level, f = GAME.fat();
        spawnT -= dt; if (spawnT <= 0 && !api.over_) { spawn(L); spawnT = Math.max(0.32, 0.95 - L * 0.045) * rnd(0.7, 1.3); }
        const spd = 165 * (1 - 0.3 * f); let dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0); if (dir) target = null;
        const spA = spd * (m.jt > 0 ? JMP.AIR : 1);
        if (stun > 0) { stun -= dt; m.vx = 0; } else if (target !== null) { const d = target - m.x; m.vx = Math.sign(d) * Math.min(Math.abs(d) * 12, spA); } else m.vx = dir * spA;
        if (api.over_) m.vx = 0; m.x = clamp(m.x + m.vx * dt, 6, 174); if (Math.abs(m.vx) > 25) m.step += dt; if (faceT > 0) faceT -= dt; J.tick(dt);
        const hw = (18 + 10 * f) * (0.5 + 0.5 * K), jy = J.h();
        if (prevJy === 0 && jy > 0) { gSquish(sp, 0.84, 1.20); api.dust(m.x, Y + 1, '#c8b48c', 4); }
        else if (prevJy > 0 && jy === 0) { gSquish(sp, 1.22, 0.80); api.dust(m.x, Y + 1, '#c8b48c', 5); }
        prevJy = jy;
        const lean = stun > 0 ? Math.sin(gT * 36) * 0.12 : clamp(m.vx * 0.0011, -0.13, 0.13);
        gSpring(sp, 1, 1, lean, dt);
        const atLeft = m.x <= 16, atRight = m.x >= 164;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; it.y += it.vy * dt;
          if (it.vx) {
            it.x += it.vx * dt; it.vx *= Math.exp(-3.2 * dt);
            if (Math.abs(it.vx) < 2) it.vx = 0;
            if (it.x < 10) { it.x = 10; it.vx = Math.abs(it.vx) * 0.6; }
            else if (it.x > 170) { it.x = 170; it.vx = -Math.abs(it.vx) * 0.6; }
          }
          if (it.type === 'bee') it.x = clamp(it.x0 + Math.sin(gT * 3 + it.ph) * 26, 8, 172);
          const isBad = it.type === 'coconut' || it.type === 'bee';
          const hitHw = isBad ? Math.max(8, (12 + 4 * f) * K) : hw;
          const caught = isBad ? Math.abs(it.x - m.x) < hitHw : (Math.abs(it.x - m.x) < hw) || (atLeft && it.x <= m.x + hw) || (atRight && it.x >= m.x - hw);
          if (!api.over_ && it.y > Y - (isBad ? 70 : 76) * K - jy && it.y < Y - 34 * K - jy && caught) { items.splice(i, 1); got(it); continue; }
          if (it.y > Y + 6) { items.splice(i, 1); if (it.type === 'banana' || it.type === 'bunch') for (let k = 0; k < 4; k++) fx.spawn('crumb', it.x, Y + 2, { c: '#f4d03a', vx: rnd(-30, 30), vy: rnd(-50, -20), g: 300, life: 0.5, floor: Y + 4 }); if (it.type === 'coconut') { snd('hit'); fx.spawn('crumb', it.x, Y, { c: '#7a5236', sz: 2, vx: rnd(-20, 20), vy: -40, g: 300, life: 0.6, floor: Y + 4 }); } }
        }
        if (!quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.abs(h.x - m.x) < 12 && h.y > Y - 70 * K - jy && h.y < Y - 30 * K - jy) {
              CHEEPS.mg.hitHazard(i); stun = 0.55; combo = 0; gSquish(sp, 1.24, 0.78, 0.12);
              for (let k = 0; k < 5; k++) fx.spawn('crumb', m.x + rnd(-6, 6), Y - 48 * K - jy, { c: k % 2 ? '#7cd82a' : '#4a8f1c', sz: 2, vx: rnd(-28, 28), vy: rnd(-34, 8), g: 180, life: 0.45 });
            }
          }
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        const gy = (!quiet && ch > RH) ? Y : ch - 28;
        ctx.drawImage(bgCatch(ch, gy), 0, 0);
        for (let wx = 4; wx < RW; wx += 10) {
          const sw = Math.round(Math.sin(gT * 2.4 + wx * 0.17));
          P.p(wx + sw, gy - 8, wx % 20 === 4 ? '#9ee878' : '#82d660');
        }
        mgDiffuse(ctx, 144, ch > RH ? 78 : 56, 44, 34, '#fff4b8', 0.24, { core: 0.35, coreCol: '#fffce0' });
        drawSunRays(ctx, gy, gT, '#fff4cc', 0.13);
        for (const it of items) {
          const hFrac = clamp(1 - (Y - it.y) / Math.max(120, Y), 0.15, 1);
          if (it.y > 40 && it.y < Y) P.shadow(Math.round(it.x), Y + 1, Math.round(3 + 5 * hFrac), 2, 0.12 + 0.14 * hFrac);
          drawItem(ctx, P, it);
        }
        const f = GAME.fat(), jy = J.h(); P.shadow(m.x, Y + 1, (14 + 8 * f) * K * (1 - jy / 60) * sp.sx, 3, 0.25 - jy / 200);
        let near = null; for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.type !== 'coconut' && it.type !== 'bee') { if (!near || it.y > near.y) near = it; } }
        const p = mp(0.7, { pose: 'catch', tailMood: 'happy' }); if (near) p.eyes.look = [Math.abs(near.x - m.x) < 8 ? 0 : Math.sign(near.x - m.x), -1];
        if (Math.abs(m.vx) > 25) { const f6 = Math.floor(m.step * 12) % 6; p.legs = 'w' + f6; p.wdir = Math.sign(m.vx); p.hatDx = -p.wdir; p.hy = (f6 === 1 || f6 === 4) ? 1 : 0; }
        if (stun > 0) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; p.pose = 'fall'; p.ear = -1; } else if (faceT > 0) { p.eyes = faceE === 'happy' ? { mode: 'happy' } : { mode: 'wide' }; p.mouth = 'laugh'; p.ear = 1; }
        if (jy > 0 && stun <= 0) { p.pose = 'up'; p.legs = 'tuck'; p.ear = 1; p.hatLag = 1; }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'idle'; p.tear = 1; }
        drawM(ctx, p, m.x, Y - Math.round(jy), sp);
        if (stun > 0) for (let i = 0; i < 3; i++) { const a = gT * 5 + i * 2.1; ctx.drawImage(FX.G.star, Math.round(m.x + Math.cos(a) * 12 - 3), Math.round(Y - 70 * K + Math.sin(a) * 3 - 3)); }
      },
      down(x, y) { target = x; J.down(x, y); }, secondTap() { J.press(); }, move(x, y) { if (target !== null) target = x; J.move(x, y); }, up() { target = null; J.up(); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; J.key(k, d); },
    };
    function setup(L) { caught = 0; need = 8 + 2 * L; api.prog(0); }
    function spawn(L) {
      const e = easeOf('catch');
      const r = Math.random(), bad = Math.min(0.42, 0.1 + L * 0.03) * (1 - e); let type = 'banana';
      if (r < bad) type = (L >= 4 && Math.random() < 0.4) ? 'bee' : 'coconut';
      else if (r < bad + 0.06) type = 'gold'; else if (L >= 3 && r < bad + 0.12) type = 'bunch';
      const v = Math.min(235, (68 + L * 8) * rnd(0.85, 1.15)) * (type === 'bee' ? 0.7 : 1) * (1 - e * 0.65); const x = rnd(8, 172);
      items.push({ type, x, x0: x, y: -14, vy: v, ph: rnd(0, 6) });
    }
    function got(it) {
      if (it.type === 'coconut' || it.type === 'bee') { stun = 0.75; combo = 0; J.stop(); gSquish(sp, 1.28, 0.74, 0.14); for (let k = 0; k < 5; k++) fx.spawn('star', m.x + rnd(-10, 10), Y - 66 * K, { vx: rnd(-40, 40), vy: rnd(-60, -20), g: 200, life: 0.6 }); api.hurt(); return; }
      faceT = 0.35; faceE = 'happy';
      combo++; caught += it.type === 'bunch' ? 3 : 1; snd('chomp');
      gSquish(sp, 0.90, 1.15);
      api.stars(it.x, it.y, it.type === 'gold' ? '#fff080' : '#ffd23a', it.type === 'gold' ? 7 : 4);
      api.ring(it.x, it.y, 3, it.type === 'gold' ? 18 : 12, it.type === 'gold' ? '#fff080' : '#ffe066', 0.28);
      const isMilestone = combo > 0 && combo % 5 === 0, isOddCombo = !isMilestone && combo >= 3 && combo % 2 === 1;
      if (isMilestone) { api.bonus(1); flt(it.x, it.y - 20, 'x' + combo + '! +1', UI.I('coin')); }
      else if (isOddCombo) flt(it.x, it.y - 14, 'x' + combo + '!');
      if (it.type === 'gold') { api.bonus(2, it.x, (isMilestone || isOddCombo) ? it.y - 2 : it.y - 10); faceE = 'wide'; }
      api.prog(caught / need); if (caught >= need) api.levelUp();
    }
    function drawItem(ctx, P, it) {
      const x = Math.round(it.x), y = Math.round(it.y);
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'bunch') drawGlow(ctx, x, y, it.type === 'gold' ? 13 : 8, '#ffd84a', it.type === 'gold' ? 0.52 : 0.24);
      if (it.type === 'banana' || it.type === 'gold' || it.type === 'coconut') {
        const fr = it.type === 'coconut' ? (Math.floor(gT * 9 + it.ph) & 3) : (Math.floor(gT * 4.5 + it.ph) & 3);
        const base = it.type === 'banana' ? ART.food('banana') : it.type === 'gold' ? ARTG.gold() : ARTG.coconut();
        const img = rot90('it_' + it.type, base, fr);
        ctx.drawImage(img, x - Math.round(img.width / 2), y - Math.round(img.height / 2));
        if (it.type === 'gold' && Math.floor(gT * 8 + it.ph) % 4 === 0) ctx.drawImage(FX.G.spark, x + 3, y - 9);
      }
      else if (it.type === 'bunch') ctx.drawImage(ARTG.bunch(), x - 12, y - 11);
      else if (it.type === 'bee') {
        const bf = Math.floor(gT * 28 + it.ph) & 3, wy = bf === 0 ? y - 6 : bf === 2 ? y - 3 : y - 4;
        ctx.drawImage(ARTG.bee(), x - 8, y - 6);
        P.r(x - 1, wy, 5, 2, '#7ca8c4'); P.r(x, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff');
        ctx.globalAlpha = 0.45; P.p(x - Math.round(Math.cos(gT * 3 + it.ph) * 7), y - 2, '#ffd86a'); ctx.globalAlpha = 1;
      }
    }
    return g;
  }

  // =====================================================================
  // 2) Лианы — Doodle-Jump-style climbing
  // =====================================================================
  const VZ = [['#1f5a3a', '#2f7a46', '#4a9a52'], ['#3f8f5a', '#6fbf7a', '#a8dca0'], ['#5ab0ec', '#8fd0f4', '#c8ecfa'], ['#f08a6a', '#f8b880', '#ffe0a0'], ['#1c2250', '#2c3470', '#4a4a90'], ['#0c0818', '#181030', '#2a1a48']];
  // far jungle (trunks + canopy clumps) for depth; tiles vertically, drawn with slow parallax
  const JH = 360;
  function jungle() { return once('vjungle', () => tile(RW, JH, (P, x) => {
    const h = PX.hash, sh = '#0c3320', mid = '#184b2c', rim = '#3f8a55';
    for (let k = 0; k < 6; k++) { const tx = Math.floor(8 + h(k, 1, 31) * (RW - 16)), w = 5 + Math.floor(h(k, 2, 31) * 7);
      for (let y = 0; y < JH; y++) { const wob = Math.round(Math.sin((y + k * 47) / 29 * Math.PI * 2 / 2) * 1.5); P.r(tx + wob, y, w, 1, sh); P.p(tx + wob, y, rim); if (w >= 7 && (y + k * 5) % 9 < 5) P.p(tx + wob + 2, y, mid); } }
    for (let k = 0; k < 30; k++) { const cx = h(k, 3, 41) * RW, cy = h(k, 4, 41) * JH, r = 7 + h(k, 5, 41) * 11;
      const parts = [[-0.7, 0.15, 0.75], [0, -0.3, 0.85], [0.75, 0.1, 0.7], [0.1, 0.25, 0.9]];
      for (const oy of [-JH, 0, JH]) { if (cy + oy < -r * 2 || cy + oy > JH + r * 2) continue; for (const [a, b, q] of parts) P.ell(cx + a * r - 1, cy + oy + b * r - 1, r * q, r * q * 0.62, rim); for (const [a, b, q] of parts) P.ell(cx + a * r, cy + oy + b * r, r * q, r * q * 0.62, sh); } }
    for (let k = 0; k < 14; k++) { const fx0 = Math.floor(h(k, 7, 51) * (RW - 10)), fy0 = Math.floor(h(k, 8, 51) * JH); P.vl(fx0, fy0, 8, rim); P.r(fx0 - 2, fy0 + 2, 5, 1, mid); P.r(fx0 - 1, fy0 + 5, 3, 1, rim); }
  })); }
  function vineSky(i, ch = RH) { return once('vsky_' + i + '_' + ch, () => tile(RW, ch, (P) => ROOMS.vgrad(P, 0, 0, RW, ch, VZ[Math.min(VZ.length - 1, i)]))); }
  function Vine() {
    let m, plats, camTop, maxH, nextY, birds, golds, keys = {}, ptr = null, base, lastBird, lastGold, dead, curH = RH, sp = mkSpring(), vAcc = 0, lastSolidX = 90;
    const LH = 900, GR = 1000;
    const v0 = () => 520 * (1 - 0.12 * GAME.fat()), jumpH = () => v0() * v0() / (2 * GR);
    const g = {
      snapY: 150,
      get state() { return m ? { x: m.x, y: m.y, vx: m.vx, vy: m.vy, camTop } : null; },
      cheepsAnchor() {
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        return up ? { x: Math.round(up.x), y: Math.round(up.y - camTop) } : { x: 110, y: 140 };
      },
      cheepsApply(ev) {
        const up = plats.find((p) => p.type !== 'b' && !p.broken && (p.y - camTop) >= 72 && (p.y - camTop) <= Math.min(m.y - camTop - 16, curH - 95));
        if (up) {
          up.dip = 5.5; up.dipT = 0.38;
          up.yankVx = ((ev && ev.side) || 1) * 78;
          up.yankT = 0.28;
          api.stars(up.x, up.y - camTop, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(up.x), y: Math.round(up.y - camTop) } };
        }
        return { pawTarget: { x: 110, y: 140 } };
      },
      init(L) {
        curH = (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
        const startY = curH > RH ? curH - 34 : 292;
        m = { x: 90, y: startY - 2, vx: 0, vy: -v0(), sq: 0, happy: 0 }; sp = mkSpring(); camTop = 0; maxH = 0; base = 0; plats = []; birds = []; golds = []; dead = false; lastBird = 0; lastGold = 300; vAcc = 0; lastSolidX = 90; ptr = null; keys = {};
        plats.push({ x: 90, y: startY, w: 64, type: 'n' }); nextY = startY; fill(); api.prog(0); tip('Веди пальцем по экрану!');
      },
      update(dt) {
        const L = api.level, f = GAME.fat();
        if (m.sq > 0) m.sq -= dt; if (m.happy > 0) m.happy -= dt;
        const VSTEP = 1 / 120;
        vAcc = Math.min(0.1, vAcc + dt);
        while (vAcc >= VSTEP) {
          vAcc -= VSTEP;
          if (ptr) {
            const tx = clamp(ptr.x, 4, RW - 4);
            const dx = tx - m.x;
            if (Math.abs(dx) <= 0.5) {
              m.x = tx; m.vx = 0;
            } else {
              const stepX = clamp(dx * (1 - Math.exp(-32 * VSTEP)), -420 * VSTEP, 420 * VSTEP);
              m.x += stepX;
              m.vx = stepX / VSTEP;
            }
          } else {
            const dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
            if (dir !== 0) {
              if (Math.sign(m.vx) === -dir) m.vx = 0;
              const tv = dir * 185;
              m.vx += (tv - m.vx) * (1 - Math.exp(-48 * VSTEP));
            } else {
              m.vx *= Math.exp(-75 * VSTEP);
              if (Math.abs(m.vx) < 8) m.vx = 0;
            }
            m.x += m.vx * VSTEP;
            if (m.x < 0) m.x += RW;
            if (m.x >= RW) m.x -= RW;
          }
          const py = m.y; m.vy = Math.min(600, m.vy + GR * VSTEP); m.y += m.vy * VSTEP;
          if (!dead && m.vy > 0) for (const p of plats) {
            if (p.broken) continue;
            const dxW = Math.min(Math.abs(m.x - p.x), RW - Math.abs(m.x - p.x));
            if (py <= p.y + 3 && m.y >= p.y - 1 && dxW <= p.w / 2 + 9) {
              if (p.type === 'b') { p.broken = 1; p.vy = 0; snd('crack'); for (let k = 0; k < 4; k++) fx.spawn('crumb', p.x + rnd(-10, 10), p.y - camTop, { c: '#b69e7c', sz: 2, vx: rnd(-30, 30), vy: rnd(-20, 20), g: 400, life: 0.8 }); continue; }
              m.y = p.y; m.vy = -v0(); m.sq = 0.12; p.dip = 4.2; p.dipT = 0.34;
              if (p.spring) { m.vy = -v0() * 1.6; snd('spring'); m.happy = 0.9; p.sprT = 0.36; gSquish(sp, 0.76, 1.30); api.ring(p.x, p.y - camTop - 4, 3, 18, '#ff7868', 0.34, 0.6); api.stars(p.x, p.y - camTop - 6, '#ffe066', 5); }
              else { snd('jump'); gSquish(sp, 0.84, 1.20); api.dust(m.x, p.y - camTop, '#a4d49e', 4); }
              break;
            }
          }
          for (const p of plats) {
            if (p.type === 'm') { p.x += p.vx * VSTEP; if (p.x < p.w / 2 + 2) { p.x = p.w / 2 + 2; p.vx = Math.abs(p.vx); } else if (p.x > RW - p.w / 2 - 2) { p.x = RW - p.w / 2 - 2; p.vx = -Math.abs(p.vx); } }
            if (p.yankT > 0) { p.yankT = Math.max(0, p.yankT - VSTEP); p.x = clamp(p.x + p.yankVx * VSTEP, p.w / 2 + 4, RW - p.w / 2 - 4); }
            if (p.broken) { p.vy += GR * VSTEP; p.y += p.vy * VSTEP; }
          }
        }
        for (const p of plats) { if (p.sprT > 0) p.sprT -= dt; if (p.dipT > 0) p.dipT = Math.max(0, p.dipT - dt); }
        gSpring(sp, 1, 1, clamp(m.vx * 0.0009, -0.14, 0.14), dt);
        const startY = curH > RH ? curH - 34 : 292, camAnchor = curH > RH ? Math.round(curH * 0.44) : 140;
        const sy = m.y - camTop; if (sy < camAnchor) camTop = m.y - camAnchor;
        const h = startY - m.y; if (h > maxH) maxH = h;
        if (!api.over_) { const pr = (maxH - base) / LH; if (pr >= 1) { base += LH; api.levelUp(); } api.prog((maxH - base) / LH); }
        fill(); plats = plats.filter((p) => p.y < camTop + Math.max(RH, curH) + 60);
        // birds
        if (L >= 3 && maxH - lastBird > Math.max(260, 620 - L * 30)) { lastBird = maxH; const d = Math.random() < 0.5 ? 1 : -1; birds.push({ x: d > 0 ? -16 : RW + 16, y: camTop + rnd(48, 120), vx: d * (45 + L * 5) * (1 - easeOf('vine') * 0.7), c: pick(['#3a7ad8', '#e8453c', '#7a4ad8']), warn: 0.65 }); }
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; if (b.warn > 0) { b.warn -= dt; continue; } b.x += b.vx * dt; if (b.x < -30 || b.x > RW + 30 || b.y > camTop + Math.max(RH, curH) + 40) { birds.splice(i, 1); continue; }
          if (!dead && Math.abs(b.x - m.x) < 12 && Math.abs(b.y - (m.y - 28 * GK(0.6))) < 16 * (0.5 + 0.5 * GK(0.6))) { birds.splice(i, 1); snd('flap'); gSquish(sp, 1.26, 0.76, 0.18); for (let k = 0; k < 6; k++) fx.spawn('crumb', b.x, b.y - camTop, { c: b.c, sz: 2, vx: rnd(-40, 40), vy: rnd(-40, 20), g: 200, life: 0.8 }); m.vy = Math.max(m.vy, 160); api.hurt(); } }
        // golden bananas
        for (let i = golds.length - 1; i >= 0; i--) { const gd = golds[i]; if (Math.abs(gd.x - m.x) < 12 && Math.abs(gd.y - (m.y - 26 * GK(0.6))) < 20) { golds.splice(i, 1); gSquish(sp, 0.88, 1.16); api.bonus(1, gd.x, gd.y - camTop - 10); api.stars(gd.x, gd.y - camTop, '#ffd23a', 6); api.ring(gd.x, gd.y - camTop, 3, 16, '#fff080', 0.3); } else if (gd.y > camTop + 440) golds.splice(i, 1); }
        if (!quiet && !dead && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.abs(h.x - m.x) < 12 && Math.abs(h.y - (m.y - camTop - 26 * GK(0.6))) < 14) {
              CHEEPS.mg.hitHazard(i); m.vy = Math.max(m.vy, 130); gSquish(sp, 1.24, 0.78, 0.16); api.hurt();
            }
          }
        }
        if (!dead && m.y - camTop > Math.max(RH, curH) + 20) { dead = true; api.over(); }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH; curH = ch;
        const zone = maxH / (LH * 2), zi = Math.floor(zone), zf = zone - zi;
        ctx.drawImage(vineSky(zi, ch), 0, 0); if (zf > 0.7 && zi + 1 < VZ.length) { ctx.globalAlpha = (zf - 0.7) / 0.3; ctx.drawImage(vineSky(zi + 1, ch), 0, 0); ctx.globalAlpha = 1; }
        decor(ctx, P, zi);
        if (zi <= 3) {
          mgDiffuse(ctx, 138, 42, 46, 36, zi === 3 ? '#ffd890' : '#fff4c8', zi === 0 ? 0.14 : zi === 3 ? 0.24 : 0.18);
          drawSunRays(ctx, ch, gT, zi === 3 ? '#ffd890' : '#fff4c8', zi === 0 ? 0.08 : zi === 3 ? 0.14 : 0.10);
        }
        for (const p of plats) drawPlat(ctx, P, p);
        if (!quiet) for (let m0 = 0; m0 < 5; m0++) {
          const px0 = (m0 * 37 + Math.round(gT * (10 + m0 * 2))) % RW;
          const py0 = (m0 * 67 + Math.round(Math.sin(gT * 2 + m0) * 14)) % Math.max(80, ch);
          P.p(px0, py0, m0 % 2 ? '#c8f0a8' : '#ffe888');
        }
        for (const gd of golds) { const gy0 = Math.round(gd.y - camTop + Math.sin(gT * 4 + gd.x) * 2); mgDiffuse(ctx, gd.x, gy0, 14, 14, '#ffd84a', 0.48, { core: 0.4 }); ctx.drawImage(ARTG.gold(), Math.round(gd.x - 8), gy0 - 8); }
        for (const b of birds) drawBird(P, b);
        const rising = m.vy < 0; const p = mp(0.6, { pose: rising ? 'up' : 'fall', legs: rising ? 'tuck' : 'spread', ear: rising ? 1 : -1, hatLag: rising ? 1 : -1, tailMood: rising ? 'happy' : 'alert' });
        p.eyes.look = [Math.abs(m.vx) > 40 ? Math.sign(m.vx) : 0, rising ? -1 : 1]; if (m.vy > 380) { p.eyes = { mode: 'wide' }; p.mouth = 'o'; } if (m.happy > 0) { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
        if (dead) { p.eyes = { mode: 'wide' }; p.mouth = 'open'; p.open = 1; }
        const y = m.y - camTop; drawM(ctx, p, m.x, y, sp); if (m.x < 24) drawM(ctx, p, m.x + RW, y, sp); if (m.x > RW - 24) drawM(ctx, p, m.x - RW, y, sp);
      },
      down(x, y) { ptr = { x, y }; }, move(x, y) { if (ptr) ptr = { x, y }; }, up() { ptr = null; if (m) m.vx *= 0.2; },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d; if (k === 'ArrowRight' || k === 'KeyD') keys.R = d; },
    };
    function fill() {
      const L = api.level, e = easeOf('vine'); const maxGap = jumpH() * 0.72;
      while (nextY > camTop - 60) {
        const gap = Math.min(maxGap, (30 + L * 3.2) * rnd(0.8, 1.2)); nextY -= gap;
        const w = Math.max(24, 40 - L * 1.2) * rnd(0.9, 1.1) * (1 + e * 0.6); let type = 'n'; const r = Math.random();
        if (r < Math.min(0.4, 0.06 * (L - 1))) type = 'm';
        const lo = Math.max(w / 2 + 4, lastSolidX - 110), hi = Math.min(RW - w / 2 - 4, lastSolidX + 110);
        const px = rnd(lo, hi); lastSolidX = px;
        const p = { x: px, y: nextY, w, type, vx: (Math.random() < 0.5 ? -1 : 1) * Math.min(80, 25 + L * 5) * (1 - e * 0.7) };
        if (type === 'n' && Math.random() < 0.07) p.spring = 1; plats.push(p);
        if (L >= 2 && Math.random() < Math.min(0.35, 0.08 * (L - 1))) plats.push({ x: rnd(20, 160), y: nextY - gap * 0.5, w: 30, type: 'b' });
        const startY = curH > RH ? curH - 34 : 292;
        if (startY - nextY - lastGold > 700) { lastGold = startY - nextY; golds.push({ x: p.x, y: nextY - 26 }); }
      }
    }
    function drawPlat(ctx, P, p) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
      const dipOff = p.dipT > 0 ? Math.round(Math.sin((p.dipT / 0.34) * Math.PI * 2.5) * (p.dip || 3.5) * (p.dipT / 0.34)) : 0;
      const x = Math.round(p.x - p.w / 2), y = Math.round(p.y - camTop) + dipOff, w = Math.round(p.w);
      if (y < -20 || y > ch + 20) return;
      if (p.type === 'm') { P.rbox(x, y, w, 7, ['#2a3a1a', '#6a8a22', '#9cc23a', '#d0ec78']); for (let k = 6; k < w - 3; k += 8) P.vl(x + k, y + 1, 5, '#5a7a1a'); P.p(x + 2, y + 2, '#d8f490'); P.p(x + w - 3, y + 2, '#d8f490'); return; }
      if (p.type === 'b') {
        const palB = ['#3b2433', '#6e5844', '#b69e7c', '#dcc8a8'];
        if (p.broken) {
          const sep = Math.min(8, Math.round((p.vy || 0) * 0.025)), hw0 = Math.floor(w / 2) - 1;
          ctx.save(); ctx.globalAlpha = clamp(1 - (p.vy || 0) / 500, 0.25, 0.92);
          P.rbox(x - sep, y, hw0, 5, palB); P.r(x - sep + hw0 - 1, y + 1, 2, 3, '#dcc8a8');
          P.rbox(x + Math.ceil(w / 2) + 1 + sep, y + 3, hw0, 5, palB); P.r(x + Math.ceil(w / 2) + sep, y + 4, 2, 3, '#dcc8a8');
          ctx.restore(); return;
        }
        P.rbox(x, y, w, 5, palB);
        const mx0 = x + Math.floor(w / 2);
        P.p(mx0, y, '#3b2433'); P.p(mx0, y + 1, '#3b2433'); P.p(mx0 + 1, y + 2, '#3b2433'); P.p(mx0, y + 3, '#3b2433'); P.p(mx0, y + 4, '#3b2433');
        P.p(x + 5, y + 1, '#3b2433'); P.p(x + w - 6, y + 3, '#3b2433'); return;
      }
      P.rbox(x, y, w, 7, ['#3b2433', '#6b4423', '#8a5a2e', '#b07a46']); P.hl(x + 3, y + 3, w - 8, '#7a4c26'); P.hl(x + 4, y + 5, w - 10, '#5a361a');
      if (w > 18) { P.p(x + Math.round(w * 0.35), y + 3, '#5a361a'); P.p(x + Math.round(w * 0.68), y + 4, '#5a361a'); }
      P.ell(x + 2, y + 1, 5, 3, '#2f7a32'); P.ell(x + 1, y, 3, 2, '#4f9a4a'); P.p(x + 1, y, '#86dc68'); P.ell(x + w - 2, y + 2, 5, 3, '#2f7a32'); P.ell(x + w - 1, y + 1, 3, 2, '#58ad4a'); P.p(x + w - 1, y + 1, '#86dc68');
      if (p.spring) {
        const u = p.sprT > 0 ? 1 - p.sprT / 0.36 : 1, mx = x + Math.round(w / 2);
        const [stH, capY, crx, cry] = u < 0.22 ? [1, y - 2, 7.8, 2.6] : u < 0.55 ? [7, y - 8, 5.5, 4.5] : u < 0.80 ? [3, y - 4, 7.0, 3.2] : [4, y - 5, 6.5, 3.6];
        P.r(mx - 3, y - stH, 6, stH, '#3b2433'); P.r(mx - 2, y - stH, 4, stH, '#f0e6d0'); P.vl(mx - 2, y - stH, stH, '#fff8e8');
        P.ell(mx, capY, crx, cry, '#3b2433'); P.ell(mx, capY, crx - 1, cry - 0.6, '#e8453c');
        P.p(mx - 3, capY - 2, '#ffffff'); P.p(mx + 2, capY - 1, '#ffffff'); P.p(mx, capY - 3, '#ffffff');
      }
    }
    function drawBird(P, b) {
      if (b.warn > 0) {
        const ex = b.vx > 0 ? 4 : RW - 13, ey = clamp(Math.round(b.y - camTop) - 5, 56, Math.max(80, curH) - 24);
        const blink = Math.floor(gT * 14) & 1;
        P.r(ex, ey, 9, 11, '#3b2433'); P.r(ex + 1, ey + 1, 7, 9, blink ? '#e8453c' : '#ffd23a');
        pxText(P, '!', ex + 3, ey + 3, blink ? '#ffffff' : '#3b2433');
        P.r(b.vx > 0 ? ex + 9 : ex - 2, ey + 4, 2, 3, '#ffd23a');
        return;
      }
      const x = Math.round(b.x), y = Math.round(b.y - camTop), d = Math.sign(b.vx), wph = Math.floor(gT * 10 + b.x * 0.05) & 3, wy = [-5, -2, 2, -2][wph]; P.ell(x, y, 6, 4, '#3b2433'); P.ell(x, y, 5, 3, b.c); P.circ(x + d * 5, y - 2, 3, b.c); P.p(x + d * 6, y - 3, '#ffffff'); P.r(x + d * 8 - (d < 0 ? 2 : 0), y - 2, 3, 2, '#ffb02a'); P.r(x - d * 2 - 1, y + wy, 4, 3, PX.shade(b.c, 0.75)); P.r(x - d * 7 - 1, y - 1, 3, 2, PX.shade(b.c, 0.7)); }
    const vineHanging = () => once('vvines', () => tile(RW, 400, (P) => {
      for (let k = 0; k < 7; k++) {
        const x = (k * 37 + 11) % RW, y0 = (k * 97) % 400, len = 50 + (k * 13) % 50;
        for (const oy of [0, -400, 400]) {
          if (y0 + oy + len < 0 || y0 + oy > 400) continue;
          for (let j = 0; j < len; j++) P.p(x + Math.sin((j + k * 9) / 9) * 2, y0 + oy + j, '#1e4a2a');
          for (let j = 8; j < len; j += 12) P.ell(x + 2, y0 + oy + j, 3, 1.5, '#2f6a3a');
        }
      }
    }));
    function decor(ctx, P, zi) {
      const par = camTop * 0.35;
      if (zi <= 1) { const zone = maxH / (LH * 2), fade = zi === 0 ? 0.36 : 0.24 * (1 - Math.max(0, (zone - 1 - 0.6) / 0.4)); if (fade > 0.01) { const oy = ((-camTop * 0.12) % JH + JH) % JH; ctx.globalAlpha = fade; ctx.drawImage(jungle(), 0, Math.round(oy) - JH); ctx.drawImage(jungle(), 0, Math.round(oy)); ctx.globalAlpha = 1; } }
      if (zi <= 1) { const oy = Math.round(((-par) % 400 + 400) % 400), vh = vineHanging(); ctx.globalAlpha = zi === 0 ? 0.55 : 0.35; ctx.drawImage(vh, 0, oy - 400); ctx.drawImage(vh, 0, oy); ctx.globalAlpha = 1; }
      if (zi >= 1 && zi <= 3) { ctx.globalAlpha = 0.85; for (let k = 0; k < 4; k++) { const y = ((k * 131 - camTop * 0.25) % 420 + 420) % 420 - 50; ROOMS.cloud(P, (k * 61 + 20) % 200 - 10, y, 0.6 + (k % 2) * 0.3); } ctx.globalAlpha = 1; }
      if (zi >= 4) { for (let k = 0; k < 40; k++) { const y = ((PX.hash(k, 2, 7) * 500 - camTop * 0.1) % 500 + 500) % 500 - 90; P.p(Math.floor(PX.hash(k, 1, 7) * RW), y, (k + Math.floor(gT * 2)) % 7 ? '#c8d2ff' : '#ffffff'); } if (zi >= 5) { const y = ((200 - camTop * 0.05) % 600 + 600) % 600 - 100; P.circ(140, y, 14, '#c86ad8'); P.circ(136, y - 3, 6, '#e898f0'); P.hl(118, y + 1, 44, '#f0c8ff'); } }
    }
    return g;
  }

  // =====================================================================
  // 3) Обезьянка-цыпа — flappy wingless plush monkey-bird through thorny vines
  // =====================================================================
  function bgBalloon(ch = RH) { return once('bgBal_' + ch, () => tile(RW, ch, (P) => { ROOMS.vgrad(P, 0, 0, RW, ch, ['#7cc4f0', '#a6dcf6', '#d6f0fa', '#f4e8c8']); })); }
  function hillsBal() { return once('hillsBal', () => tile(RW, 90, (P) => {
    for (let i = 0; i < RW; i++) { const h = Math.round(28 + Math.sin(i / 30 * Math.PI) * 10 + Math.sin(i / 9) * 3); P.vl(i, h, 90 - h, '#8bc2a8'); P.p(i, h, '#bce4c6'); P.p(i, h + 1, '#a4d4b6'); }
    for (let i = 0; i < RW; i++) { const h = Math.round(48 + Math.sin(i / 22 * Math.PI + 1.4) * 7 + Math.sin(i / 7) * 2); P.vl(i, h, 90 - h, '#6aa87e'); P.p(i, h, '#8ecc94'); }
  })); }
  function jungleBal() { return once('jungleBal', () => tile(RW, 60, (P) => {
    for (let i = 0; i < RW; i++) { const h = Math.round(16 + Math.sin(i / 15 * Math.PI) * 6 + Math.sin(i / 5) * 2); P.vl(i, h, 60 - h, '#3a8b38'); P.p(i, h, '#78cf5c'); P.p(i, h + 1, '#58b448'); }
    for (let k = 0; k < 10; k++) { const x = k * 18 + 6; P.ell(x, 24, 9, 6, '#266c2e'); P.ell(x - 1, 21, 7, 4, '#3e923c'); P.ell(x - 3, 19, 4, 2, '#7ad05c'); if (k % 3 === 1) P.p(x + 2, 22, '#ffe868'); }
    P.r(0, 48, RW, 12, '#6b4423'); P.hl(0, 48, RW, '#4a2c16'); P.hl(0, 49, RW, '#8a5a34');
    for (let k = 0; k < 20; k++) P.p(Math.floor(PX.hash(k, 3, 9) * RW), 51 + Math.floor(PX.hash(k, 4, 9) * 8), k % 2 ? '#8a5e3a' : '#52321a');
  })); }
  function thornTile() { return once('thorn', () => tile(26, 24, (P) => { P.r(4, 0, 18, 24, '#18301c'); P.r(5, 0, 16, 24, '#2a7230'); P.r(7, 0, 7, 24, '#3e963c'); P.vl(8, 0, 24, '#6ec856'); P.vl(19, 0, 24, '#1e5424'); for (let y = 0; y < 24; y += 6) { P.line(5, y, 20, y + 4, '#1e5626'); P.line(6, y + 1, 19, y + 5, '#4ea848'); } P.r(0, 5, 4, 2, '#18301c'); P.p(0, 5, '#fff0cc'); P.p(1, 6, '#e6cc9a'); P.r(22, 16, 4, 2, '#18301c'); P.p(25, 16, '#fff0cc'); P.p(24, 17, '#e6cc9a'); P.ell(3, 13, 3, 2, '#58b448'); P.p(2, 12, '#8ee070'); })); }
  function thornCap() { return once('thornCap', () => tile(32, 12, (P) => { P.ell(16, 6, 15, 5.5, '#18301c'); P.ell(16, 6, 14, 4.6, '#2a7230'); P.ell(14, 4.8, 10, 2.5, '#58b448'); P.hl(8, 3, 10, '#88dc6c'); for (let k = 0; k < 6; k++) { const x = 3 + k * 5; P.p(x, 1, '#ff5448'); P.p(x, 10, '#d8342e'); } })); }
  function thornTileMove() { return once('thornM', () => tile(26, 24, (P) => { P.r(4, 0, 18, 24, '#18301c'); P.r(5, 0, 16, 24, '#2a7230'); P.r(7, 0, 7, 24, '#44a040'); P.vl(8, 0, 24, '#76d45a'); P.vl(19, 0, 24, '#1e5424'); for (let y = 0; y < 24; y += 6) { P.line(5, y, 20, y + 4, '#1e5626'); P.line(6, y + 1, 19, y + 5, '#4ea848'); } P.r(0, 5, 4, 2, '#18301c'); P.p(0, 5, '#ffd23a'); P.p(1, 6, '#e69820'); P.r(22, 16, 4, 2, '#18301c'); P.p(25, 16, '#ffd23a'); P.p(24, 17, '#e69820'); P.ell(10, 9, 2, 2, '#ff9838'); P.p(10, 8, '#fff4a8'); P.ell(16, 19, 2, 2, '#ff9838'); P.p(16, 18, '#fff4a8'); })); }
  function thornCapMove() { return once('thornCapM', () => tile(32, 12, (P) => { P.ell(16, 6, 15, 5.5, '#18301c'); P.ell(16, 6, 14, 4.6, '#2a7230'); P.ell(14, 4.8, 10, 2.5, '#58b448'); P.hl(8, 3, 10, '#88dc6c'); for (let k = 0; k < 6; k++) { const x = 3 + k * 5; P.p(x, 1, '#ffd23a'); P.p(x, 10, '#ff9838'); } })); }
  function Balloon() {
    let m, cols, passed, started, dead, scroll, nextGold, sayCD, talkT, sp = mkSpring(), bAcc = 0;
    const BX = 56;
    const playH = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const floorY = () => { const ph = playH(); return ph - (ph > RH ? 20 : 10); };
    const chirp = () => {
      if (quiet || dead) return;
      const pool = (DATA.LINES && DATA.LINES.g_tsypa) || ['Клюк-клюк!', 'Клюк-клюк, я птичка!'];
      const line = pick(pool);
      talkT = 0.75;
      const minY = playH() > RH ? 76 : 46;
      flt(clamp(m.x + 22, 42, 138), Math.max(minY, m.y - 18), line);
      if (typeof AUDIO !== 'undefined' && AUDIO.say) AUDIO.say(line, { mood: 'happy' });
    };
    const g = {
      snapY: 120,
      init(L) { const mid = Math.round(playH() * 0.46); m = { y: mid, vy: 0, flap: 0, x: BX, grounded: false }; sp = mkSpring(); cols = []; passed = 0; started = false; dead = false; scroll = 0; nextGold = 5; sayCD = rnd(1.8, 3.2); talkT = 0; bAcc = 0; api.prog(0); tip('Тапни, чтобы подлететь!'); },
      demo() { started = true; m.y = 182; m.vy = -195; m.flap = 0.2; cols.push(mkCol(148, 160, 88)); },
      get cols() { return cols; },
      cheepsAnchor() {
        const nc = cols.find((c) => !c.passed && c.x >= 96 && c.x <= RW + 10);
        return nc ? { x: Math.round(nc.x), y: Math.round(nc.cy - nc.gap / 2 - 4) } : { x: 140, y: 120 };
      },
      cheepsApply() {
        const ph = playH(), fy = floorY(), topCap = ph > RH ? 60 : 34;
        const nc = cols.find((c) => !c.passed && c.x >= 110 && c.x <= RW + 10);
        if (started && !dead && nc) {
          const lo = topCap + 14 + nc.gap / 2, hi = fy - 18 - nc.gap / 2;
          const want = clamp(m.y + (Math.random() < 0.5 ? -20 : 20), lo, hi);
          const diff = clamp(want - nc.cy, -18, 18);
          nc.nudgeT = 0.26; nc.nudgeVy = diff / 0.26;
          api.stars(nc.x, nc.cy - nc.gap / 2, '#d8ff72', 3);
          return { pawTarget: { x: Math.round(nc.x), y: Math.round(nc.cy - nc.gap / 2 - 4) } };
        }
        return { pawTarget: { x: 140, y: 120 } };
      },
      update(dt) {
        const L = api.level, f = GAME.fat(), ph = playH(), fy = floorY();
        const topCap = ph > RH ? 60 : 34;
        gSpring(sp, 1, 1, 0, dt);
        if (!started) { m.y = Math.round(ph * 0.46) + Math.sin(gT * 3) * 4; return; }
        const gr = 620 * (1 + 0.25 * f), BSTEP = 1 / 120;
        if (!m.grounded) {
          bAcc = Math.min(0.1, bAcc + dt);
          while (bAcc >= BSTEP) { bAcc -= BSTEP; m.vy = Math.min(330, m.vy + gr * BSTEP); m.y += m.vy * BSTEP; }
        }
        if (m.flap > 0) m.flap -= dt; if (talkT > 0) talkT -= dt;
        if (dead) {
          if (!m.grounded) {
            m.x -= 10 * dt;
            if (m.y >= fy - 9) { m.y = fy - 9; m.vy = 0; m.grounded = true; gSquish(sp, 1.28, 0.74); api.dust(m.x, fy, '#8a5a34', 5); }
          }
          return;
        }
        sayCD -= dt;
        if (sayCD <= 0) { chirp(); sayCD = rnd(4.0, 6.8); }
        const speed = Math.min(165, 76 + L * 6.5); scroll += speed * dt;
        for (const c of cols) {
          c.x -= speed * dt;
          if (c.vy) {
            c.cy += c.vy * dt;
            const lo = topCap + 14 + c.gap / 2, hi = fy - 18 - c.gap / 2;
            if (c.cy < lo) { c.cy = lo; c.vy = Math.abs(c.vy); }
            else if (c.cy > hi) { c.cy = hi; c.vy = -Math.abs(c.vy); }
          }
          if (c.nudgeT > 0) {
            c.nudgeT = Math.max(0, c.nudgeT - dt);
            const lo = topCap + 14 + c.gap / 2, hi = fy - 18 - c.gap / 2;
            c.cy = clamp(c.cy + c.nudgeVy * dt, lo, hi);
          }
        }
        cols = cols.filter((c) => c.x > -30);
        const spacing = Math.max(84, 114 - L * 3.5); const last = cols[cols.length - 1];
        if (!last || last.x < RW + 20 - spacing) {
          const e = easeOf('balloon');
          const gap = (Math.max(58, 92 - L * 3.5) + 5 * f) * (1 + e * 0.5);
          const prev = last ? last.cy : Math.round(ph * 0.48);
          const cy = clamp(prev + rnd(-1, 1) * (66 + L * 5), topCap + 14 + gap / 2, fy - 18 - gap / 2);
          const c = mkCol(RW + 24, cy, gap);
          if (L >= 2 && Math.random() < Math.min(0.5, 0.16 * (L - 1))) {
            c.vy = (Math.random() < 0.5 ? -1 : 1) * Math.min(46, 16 + L * 4) * (1 - e * 0.7);
          }
          if (--nextGold <= 0) { c.gold = 1; nextGold = Math.round(rnd(8, 12)); }
          cols.push(c);
        }
        const rx = 12, ry = 9.5;
        for (const c of cols) {
          if (!c.passed && c.x + 12 < m.x) { c.passed = true; passed++; snd('pop'); api.stars(c.x + 6, clamp(m.y, c.cy - c.gap * 0.35, c.cy + c.gap * 0.35), '#a8f498', 4); api.ring(m.x, m.y, 3, 14, '#fff6c0', 0.24); api.prog((passed % 10) / 10); if (passed % 10 === 0) api.levelUp(); }
          if (c.gold && Math.abs(c.x - m.x) < 16 && Math.abs(c.cy - m.y) < 18) { c.gold = 0; gSquish(sp, 0.88, 1.16); api.bonus(1, c.x, c.cy - 10); api.stars(c.x, c.cy, '#ffd23a', 6); api.ring(c.x, c.cy, 3, 16, '#ffe066', 0.3); }
          const x0 = c.x - 10, x1 = c.x + 10, top = c.cy - c.gap / 2, bot = c.cy + c.gap / 2;
          const hitBox = (ry0, ry1) => m.x + rx > x0 + 2 && m.x - rx < x1 - 2 && m.y + ry > ry0 && m.y - ry < ry1;
          if (hitBox(-50, top - 1) || hitBox(bot + 1, ph)) { crash(); break; }
        }
        if (m.y + ry > fy) crash();
        if (!quiet && !dead && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.hypot(h.x - m.x, h.y - m.y) < 13) { CHEEPS.mg.hitHazard(i); crash(); break; }
          }
        }
        if (m.y - ry < topCap) { m.y = topCap + ry; if (m.vy < -40) fx.spawn('puff', m.x, topCap, { c: '#ffffff', r0: 1.5, r1: 4, vx: -14, vy: 8, life: 0.25 }); m.vy = Math.max(0, m.vy); }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, gndH = ch > RH ? 20 : 10, sunY = ch > RH ? 76 : 48;
        ctx.drawImage(bgBalloon(ch), 0, 0);
        const fl = 0.94 + 0.06 * Math.sin(gT * 2.4);
        mgDiffuse(ctx, 136, sunY, 46, 36, '#fff8d4', 0.22 * fl, { core: 0.35 });
        drawSunRays(ctx, ch, gT, '#fff6d4', 0.12);
        P.p(136, sunY, '#ffffff'); P.p(135, sunY - 1, '#fff4b8');
        if (!quiet) for (let wi = 0; wi < 3; wi++) {
          const wx = ((200 - ((scroll * 1.4 + wi * 65) % 210)) + 210) % 210 - 15;
          const wy = (ch > RH ? 88 : 72) + wi * 56;
          ctx.globalAlpha = 0.35; P.r(Math.round(wx), wy, 7, 1, '#ffffff'); ctx.globalAlpha = 1;
        }
        mgDiffuse(ctx, m.x, m.y, 18, 16, '#fff4c8', 0.18);
        for (let bi = 0; bi < 3; bi++) {
          const bx = ((bi * 68 - scroll * 0.22 + gT * 8) % 210 + 210) % 210 - 15;
          const by = (ch > RH ? 66 : 42) + bi * 22 + Math.round(Math.sin(gT * 4 + bi) * 2);
          const flp = [-1, 0, 1, 0][Math.floor(gT * 8 + bi * 2) & 3];
          P.p(bx - 2, by + flp, '#5a7890'); P.p(bx, by, '#3b4e60'); P.p(bx + 2, by + flp, '#5a7890');
        }
        ctx.globalAlpha = 0.9; for (let k = 0; k < 4; k++) { const x = ((k * 70 - scroll * 0.15) % 260 + 260) % 260 - 40; ROOMS.cloud(P, x, (ch > RH ? 74 : 50) + k * 30, 0.6 + (k % 2) * 0.3); } ctx.globalAlpha = 1;
        const hx = -((scroll * 0.3) % RW), jx = -((scroll) % RW), gOff = gndH - 10;
        ctx.drawImage(hillsBal(), Math.round(hx), ch - 110 - gOff); ctx.drawImage(hillsBal(), Math.round(hx + RW), ch - 110 - gOff);
        ctx.drawImage(jungleBal(), Math.round(jx), ch - 58 - gOff); ctx.drawImage(jungleBal(), Math.round(jx + RW), ch - 58 - gOff);
        for (const c of cols) drawCol(ctx, P, c);
        // Ground soil strip covers vine bases while keeping lower thorn caps 100% visible in front of bushes
        ctx.drawImage(jungleBal(), 0, 48, RW, 12, Math.round(jx), ch - gndH, RW, 12);
        ctx.drawImage(jungleBal(), 0, 48, RW, 12, Math.round(jx + RW), ch - gndH, RW, 12);
        if (gndH > 12) { P.r(0, ch - gndH + 12, RW, gndH - 12, '#422614'); for (let k = 0; k < 14; k++) P.p((k * 17 + Math.round(jx + RW)) % RW, ch - gndH + 14 + (k % 4), '#6b4423'); }
        // Обезьянка-цыпа (native pixel poses: climb / glide / dive / dead — zero fractional ctx.scale!)
        const tPose = dead ? 'dead' : (m.flap > 0 || m.vy < -70 || talkT > 0) ? 'climb' : m.vy > 105 ? 'dive' : 'glide';
        const spr = ARTG.tsypa(tPose);
        if (!dead && m.flap > 0) {
          ctx.globalAlpha = 0.55;
          P.r(Math.round(m.x - 16), Math.round(m.y + 4), 5, 1, '#ffffff');
          P.r(Math.round(m.x - 20), Math.round(m.y + 7), 4, 1, '#e8f6ff');
          ctx.globalAlpha = 1;
        }
        const ky = clamp(Math.round((1 - sp.sy) * 10), -3, 3), kx = clamp(Math.round((1 - sp.sx) * 6), -2, 2);
        ctx.drawImage(spr, Math.round(m.x + kx - spr.width / 2), Math.round(m.y + ky - spr.height / 2));
      },
      down() {
        if (dead) return;
        if (!started) tip(null);
        started = true; m.vy = -205 * (1 + 0.08 * GAME.fat()); m.flap = 0.22; snd('flap'); gSquish(sp, 1.20, 0.82);
        for (let k = 0; k < 3; k++) fx.spawn('puff', m.x - 8 + rnd(-4, 4), m.y + 8 + rnd(-2, 3), { c: '#d8d4dc', r0: 1.5, r1: 4, vx: -18 + rnd(-8, 4), vy: 12 + rnd(-4, 8), life: 0.3 });
      },
      key(k, d) { if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter')) g.down(); },
    };
    function mkCol(x, cy, gap = 88) { return { x, cy, gap, passed: false, vy: 0 }; }
    function crash() {
      if (dead) return; dead = true; if (AUDIO.hush) AUDIO.hush(); snd('pop'); gSquish(sp, 1.32, 0.70); api.hitStop(0.05); api.shake(6);
      for (let k = 0; k < 10; k++) { const a = rnd(0, Math.PI * 2); fx.spawn('leaf', m.x, m.y, { c: k % 3 === 0 ? '#e4dce4' : k % 2 ? '#b8b2bc' : '#d8c8bc', vx: Math.cos(a) * rnd(30, 75), vy: Math.sin(a) * rnd(25, 65) - 18, g: 55, drag: 1.5, wob: 7, life: rnd(0.75, 1.2) }); }
      fx.spawn('ring', m.x, m.y, { r0: 4, r1: 16, life: 0.3 }); m.vy = -60; api.over();
    }
    function drawCol(ctx, P, c) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, mv = !!c.vy;
      const x = Math.round(c.x - 13), top = Math.round(c.cy - c.gap / 2), bot = Math.round(c.cy + c.gap / 2);
      const tl = mv ? thornTileMove() : thornTile(), cap = mv ? thornCapMove() : thornCap();
      for (let y = top - 24; y > -24; y -= 24) ctx.drawImage(tl, x, y); for (let y = bot; y < ch; y += 24) ctx.drawImage(tl, x, y);
      ctx.drawImage(cap, x - 3, top - 8); ctx.drawImage(cap, x - 3, bot - 4);
      if (mv) {
        const ax = Math.round(c.x), up = c.vy < 0;
        for (const cy0 of [top - 4, bot + 1]) {
          P.r(ax - 2, cy0, 5, 3, '#18301c');
          if (up) { P.p(ax, cy0, '#fff6c0'); P.r(ax - 1, cy0 + 1, 3, 1, '#fff6c0'); }
          else { P.r(ax - 1, cy0, 3, 1, '#fff6c0'); P.p(ax, cy0 + 1, '#fff6c0'); }
        }
      }
      if (c.gold) { const gy0 = Math.round(c.cy + Math.sin(gT * 4) * 2); drawGlow(ctx, c.x, gy0, 12, '#ffd84a', 0.52); ctx.drawImage(ARTG.gold(), Math.round(c.x - 8), gy0 - 8); if (Math.floor(gT * 8) % 4 === 0) ctx.drawImage(FX.G.spark, Math.round(c.x + 3), gy0 - 10); }
    }
    return g;
  }

  // =====================================================================
  // 4) Бонго-память — Simon-says on four bongos
  // =====================================================================
  function bgBongo(ch = RH) { return once('bgBongo_' + ch, () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, flY = 236 + dy, flH = ch - flY, ly = 30 + Math.round(dy * 0.6);
    ROOMS.vgrad(P, 0, 0, RW, flY + 4, ['#231230', '#321b48', '#442656']);
    for (let k = 0; k < 24; k++) { const sx = Math.floor(PX.hash(k, 1, 72) * RW), sy = 16 + Math.floor(PX.hash(k, 2, 72) * Math.max(40, flY - 30)); P.p(sx, sy, k % 3 === 0 ? '#9872b8' : '#6e4e90'); }
    for (let k = 0; k < 9; k++) { const bx = 14 + k * 19; P.circ(bx, ly, 3, '#3b2433'); P.circ(bx, ly, 2, k % 2 ? '#ffd23a' : '#ff8ad0'); x.globalAlpha = 0.22; P.circ(bx, ly, 6, '#fff0b0'); x.globalAlpha = 1; } P.hl(0, ly - 4, RW, '#1a1020');
    for (const sd of [0, 1]) {
      for (let i = 0; i < 34; i++) {
        const xx = sd ? RW - 1 - i : i;
        const fold = Math.sin(i / 4.2) * 0.5 + 0.5;
        const col = fold > 0.78 ? '#dc4658' : fold > 0.52 ? '#ba3244' : fold > 0.25 ? '#962436' : '#6c1828';
        P.vl(xx, 0, flY - Math.max(0, (34 - i) * 0.6), col);
      }
      // Gold curtain tie-back & tassel
      const tx0 = sd ? RW - 12 : 4, ty0 = Math.round(flY * 0.58);
      P.r(tx0, ty0, 8, 2, '#f0c438'); P.r(tx0 + (sd ? 0 : 6), ty0 + 2, 2, 5, '#d8a224'); P.p(tx0 + (sd ? 0 : 6), ty0 + 7, '#ffe88a');
    }
    P.r(0, 0, RW, 14, '#7a1c2b'); for (let i = 0; i < RW; i += 12) { P.ell(i + 6, 14, 6, 4, '#a82a3c'); P.p(i + 6, 16, '#ffd23a'); } P.hl(0, 10, RW, '#e8b830'); P.hl(0, 11, RW, '#b8821c');
    P.r(0, flY, RW, flH, '#7a4a26'); for (let y = flY + 4; y < ch; y += 8) P.hl(0, y, RW, '#5a361a'); for (let k = 0; k < 22; k++) P.vl((k * 29) % RW, flY + (k % Math.max(1, Math.floor(flH / 8))) * 8, 8, '#5a361a'); P.hl(0, flY, RW, '#b8804e'); P.hl(0, flY + 1, RW, '#946238');
    for (let k = 0; k < 5; k++) { const fx0 = 22 + k * 34; P.r(fx0, flY - 2, 6, 3, '#3b2433'); P.r(fx0 + 1, flY - 1, 4, 1, '#fff0b8'); }
  })); }
  function Bongo() {
    let seq, phase, idx, timer, lit, hitT, hitI, faceT, faceM, missI, wantI, missT, hadMiss = false, sp = mkSpring();
    const DX = [27, 69, 111, 153];
    const dyOf = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.65) : 0;
    const g = {
      snapY: 160,
      cheepsAnchor(ev) {
        const ch = (!quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        return { x: (ev && ev.side > 0) ? 114 : 66, y: ch > RH ? 361 : 311 };
      },
      cheepsApply(ev) {
        const ch = (!quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        return { pawTarget: { x: (ev && ev.side > 0) ? 114 : 66, y: ch > RH ? 361 : 311 } };
      },
      init(L) { seq = []; for (let i = 0; i < L + 2; i++) seq.push(Math.floor(Math.random() * 4)); lit = [0, 0, 0, 0]; sp = mkSpring(); phase = 'pre'; timer = 1.2; idx = 0; hitT = 0; faceT = 0; missI = -1; wantI = -1; missT = 0; hadMiss = false; api.prog(0); },
      onLevel(L) { while (seq.length < L + 2) seq.push(Math.floor(Math.random() * 4)); phase = 'pre'; timer = 0.9; idx = 0; missT = 0; hadMiss = false; api.prog(0); },
      update(dt) {
        const L = api.level, chBoost = (!quiet && !api.duel && L > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 0.88 : 1;
        const iv = Math.max(0.24, 0.62 - L * 0.022) * (1 + easeOf('bongo') * 0.8) * chBoost;
        for (let i = 0; i < 4; i++) lit[i] = Math.max(0, lit[i] - dt);
        gSpring(sp, 1, 1, 0, dt);
        if (hitT > 0) hitT -= dt; if (faceT > 0) faceT -= dt; if (missT > 0) missT -= dt;
        if (phase === 'pre') { timer -= dt; if (timer <= 0) { phase = 'show'; idx = 0; timer = 0.2; msg('Слушай!'); } }
        else if (phase === 'show') { timer -= dt; if (timer <= 0) { if (idx < seq.length) { hit(seq[idx]); idx++; timer = iv; } else { phase = 'input'; idx = 0; msg('Повтори!'); } } }
        else if (phase === 'ok') { timer -= dt; if (timer <= 0) { if (!hadMiss) api.bonus(1); api.levelUp(); } }
        else if (phase === 'bad') { timer -= dt; if (timer <= 0 && !api.over_) { phase = 'show'; idx = 0; timer = 0.3; msg('Ещё раз!'); } }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, DY = 268 + dy, my = 250 + dy;
        ctx.drawImage(bgBongo(ch), 0, 0);
        for (let s0 = 0; s0 < 5; s0++) ROOMS.sparkle(P, 42 + s0 * 24, 52 + dy * 0.4 + (s0 % 2) * 26, gT, s0 * 0.65, '#ffe69a', 2.8);
        mgDiffuse(ctx, 90, 32 + Math.round(dy * 0.6), 76, 26, '#ffe49c', 0.22, { bounce: [90, my + 4, 82, 20, 0.14, '#ffd480'] });
        // pixel-stepped stage spotlight bands (no vector polygon cones)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sw = Math.sin(gT * 1.1) * 14;
        for (let y = 4; y < my; y += 3) {
          const u = y / Math.max(1, my);
          ctx.globalAlpha = 0.13 * (1 - u * 0.35);
          const w0 = Math.round(28 + u * 84), cx0 = Math.round(90 + sw * 0.45 * u);
          P.r(cx0 - (w0 >> 1), y, w0, 2, '#fff0b8');
          ctx.globalAlpha = 0.06 * (1 - u * 0.3);
          P.r(Math.round(32 - sw * u + u * 10), y, Math.round(18 + u * 34), 2, '#ffd0f0');
          P.r(Math.round(142 + sw * u - u * 36), y, Math.round(18 + u * 34), 2, '#a8dcff');
        }
        for (let m0 = 0; m0 < 6; m0++) { const mx = 36 + ((m0 * 23 + gT * 8) % 108), my0 = 36 + ((m0 * 41 + Math.sin(gT + m0) * 18) % Math.max(60, my - 48)); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(gT * 2 + m0); ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(mx), Math.round(my0), 1, 1); }
        ctx.restore();
        P.shadow(90, my, 34 * GK(1) * sp.sx, 6, 0.3);
        const p = mp(1.0, { pose: 'idle', tailMood: 'happy' }); p.eyes.look = [0, 1];
        if (phase === 'input') {
          const rf = Math.floor(gT * 5) & 3;
          p.bob = [0, 0.5, 1, 0.5][rf]; p.hy = [0, 0.5, 1, 0.5][rf];
          p.hx = [-0.5, 0, 0.5, 0][rf]; p.ear = [0, 1, 0, -1][rf];
        }
        if (hitT > 0) { p.pose = hitI < 2 ? 'drumL' : 'drumR'; p.mouth = 'o'; p.hy = 1; p.hx = hitI < 2 ? -1 : 1; p.ear = hitI < 2 ? -1 : 1; p.eyes.look = [hitI < 2 ? -1 : 1, 1]; }
        else if (phase === 'input') { p.eyes.look = [0, 0]; p.mouth = 'smile'; }
        if (faceT > 0) { if (faceM === 'ok') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.pose = 'up'; p.ear = 1; } else { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.pose = 'shrug'; p.ear = -1; } }
        if (api.over_) { p.eyes = { mode: 'closed' }; p.mouth = 'frown'; p.tear = 1; }
        drawM(ctx, p, 90, my, sp);
        for (let i = 0; i < 4; i++) {
          const on = lit[i] > 0, sq = lit[i] > 0.16 ? 1 : lit[i] > 0.08 ? 2 : 0, dr = ARTG.drum(i, on, sq);
          P.shadow(DX[i], DY + 10, 15, 3, 0.28);
          if (on) drawGlow(ctx, DX[i], DY - 14, 20, ['#ff8a80', '#ffe080', '#90f080', '#80c0ff'][i], 0.45);
          ctx.drawImage(dr, DX[i] - 19, DY - 30);
          if (missT > 0 && i === missI && (Math.floor(gT * 14) & 1)) {
            P.r(DX[i] - 16, DY - 24, 32, 2, '#ff4858'); P.r(DX[i] - 16, DY - 14, 32, 2, '#ff4858');
          }
          if (missT > 0 && i === wantI) {
            P.r(DX[i] - 3, DY - 34, 6, 2, '#ffd23a'); P.p(DX[i], DY - 32, '#fff4a8');
          }
        }
        if (phase === 'input') for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + Math.sin(gT * 4 + i) * 0.2; P.r(DX[i] - 1, DY + 14, 3, 3, '#fff6d8'); ctx.globalAlpha = 1; }
        const nDots = seq.length, sx0 = 90 - Math.round((nDots * 6 - 2) / 2);
        for (let i = 0; i < nDots; i++) {
          const dc = phase === 'ok' ? '#6cc24a' : (phase === 'bad' && i === idx) ? '#ff5c6c' : (phase === 'input' && i < idx) ? '#ffd23a' : (phase === 'show' && i < idx) ? '#8ad8ff' : '#605868';
          P.r(sx0 + i * 6, 300 + dy, 4, 4, '#3b2433'); P.r(sx0 + i * 6 + 1, 301 + dy, 2, 2, dc);
        }
      },
      down(x, y) { if (phase !== 'input' || y < 190) return; let best = -1, bd = 99; for (let i = 0; i < 4; i++) { const d = Math.abs(x - DX[i]); if (d < bd) { bd = d; best = i; } } if (bd < 22) tap(best); },
      key(k, d) { if (!d || phase !== 'input') return; const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }; if (k in map) tap(map[k]); },
    };
    function hit(i) { const DY = 268 + dyOf(), cols = ['#ff8a80', '#ffe080', '#90f080', '#80c0ff']; lit[i] = 0.26; hitT = 0.18; hitI = i; snd('drum', i); gSquish(sp, 0.94, 1.07, i < 2 ? -0.05 : 0.05); api.ring(DX[i], DY - 18, 4, 22, cols[i], 0.32, 0.55); api.stars(DX[i], DY - 24, cols[i], 3); fx.spawn('note', DX[i] + rnd(-6, 6), DY - 40, { vy: -24, vx: rnd(-8, 8), life: 0.9, wob: 4, c: i % 3 }); }
    function tap(i) {
      if (seq[idx] === i) { hit(i); idx++; api.prog(idx / seq.length); if (idx >= seq.length) { phase = 'ok'; timer = 0.8; faceT = 0.8; faceM = 'ok'; gSquish(sp, 0.86, 1.18); api.stars(90, 220 + dyOf(), '#ffd23a', 6); snd('happy'); } }
      else { lit[i] = 0.12; hitT = 0.15; hitI = i; missI = i; wantI = seq[idx]; missT = 0.85; hadMiss = true; phase = 'bad'; timer = 1.2; faceT = 1; faceM = 'bad'; snd('nope'); api.hurt(); }
    }
    return g;
  }

  // =====================================================================
  // 5) Качалка — timing meter weightlifting (burns kilos)
  // =====================================================================
  function bgGym(ch = RH, duel = false) { return once('bgGym_' + ch + (duel ? '_d' : ''), () => tile(RW, ch, (P, x) => {
    const dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, flY = 236 + dy, flH = ch - flY, lampY = ch > RH ? 68 : 22;
    P.r(0, 0, RW, flY, '#6a7a96'); for (let y = 0; y < flY; y += 12) { P.hl(0, y, RW, '#5e6c88'); for (let i = (y / 12) % 2 ? 0 : 12; i < RW; i += 24) P.vl(i, y, Math.min(12, flY - y), '#5e6c88'); }
    // Overhead fluorescent gym lights (clears #ghud & reps pips)
    for (const lx of [36, 108]) { P.vl(lx + 18, 0, lampY, '#3b4458'); P.r(lx, lampY, 36, 4, '#3b2433'); P.r(lx + 1, lampY + 1, 34, 2, '#eef8ff'); }
    P.r(0, 168 + dy, RW, 68, '#4a5670'); P.hl(0, 168 + dy, RW, '#8a98b4'); P.hl(0, 169 + dy, RW, '#3a4458'); P.hl(0, flY - 2, RW, '#2a3244');
    // Brushed-metal mirror frame
    P.rbox(40, 50 + dy, 100, 92, ['#3b2433', '#7d92ad', '#b8d8ee', '#e8f6ff']); P.hl(42, 51 + dy, 96, '#ffffff');
    if (!duel) {
      P.rbox(8, 44 + dy, 26, 34, ['#3b2433', '#c8384a', '#e8504a', '#ff8a7a']); x.drawImage(ART.icon('barbell'), 15, 52 + dy); P.hl(12, 70 + dy, 18, '#ffd0c0'); P.hl(12, 73 + dy, 12, '#ffd0c0');
      P.rbox(8, 86 + dy, 26, 34, ['#3b2433', '#2f6fbf', '#59a8ef', '#9cd0ff']); x.drawImage(ART.icon('star'), 15, 94 + dy); P.hl(12, 112 + dy, 18, '#d8ecff');
      P.r(6, 196 + dy, 30, 4, '#3b3742'); P.r(6, 214 + dy, 30, 4, '#3b3742'); P.vl(8, 190 + dy, 46, '#2a2630'); P.vl(33, 190 + dy, 46, '#2a2630'); for (const [yy, c] of [[192 + dy, '#e8453c'], [210 + dy, '#3f86d8']]) for (let k = 0; k < 3; k++) { P.r(10 + k * 8, yy, 6, 4, '#3b2433'); P.r(11 + k * 8, yy + 1, 4, 2, c); }
    }
    P.ell(141, 228 + dy, 8, 7, '#3b2433'); P.ell(141, 228 + dy, 7, 6, '#4a4a56'); P.r(137, 218 + dy, 8, 4, '#3b2433'); P.p(138, 225 + dy, '#8a8a98');
    P.r(0, flY, RW, flH, '#3a3a44'); for (let y = flY; y < ch; y += 21) P.hl(0, y, RW, '#2a2a32'); for (let i = 0; i < RW; i += 30) P.vl(i, flY, flH, '#2a2a32'); for (let k = 0; k < Math.round(flH * 0.8); k++) P.p(Math.floor(PX.hash(k, 1, 3) * RW), flY + 1 + Math.floor(PX.hash(k, 2, 3) * Math.max(1, flH - 2)), k % 4 ? '#4c4c58' : '#5e5e6c');
    if (flH > 32) {
      const mh = Math.min(flH - 18, 92);
      P.r(24, flY + 6, 132, mh, '#282c3a'); P.hl(24, flY + 6, 132, '#4a5268'); P.hl(24, flY + 6 + mh - 1, 132, '#181a24');
      P.r(30, flY + 10, 120, mh - 8, '#32384a'); P.hl(30, flY + 10, 120, '#5a647e');
      P.r(68, flY + 16, 44, 2, '#d8dde8'); P.r(74, flY + 19, 32, 1, '#9ca6bc');
    }
  })); }
  function drawGymMirror(ctx, P, dy, fn) {
    const gx = 42, gy = 52 + dy, gw = 96, gh = 88;
    ctx.save();
    ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    P.r(gx, gy, gw, gh, '#cfe6f6');
    P.r(gx, gy, gw, 20, '#ddf0fc');
    ctx.globalAlpha = 0.50;
    fn();
    ctx.globalAlpha = 0.18;
    P.r(gx, gy, gw, gh, '#a8d4f0');
    ctx.globalAlpha = 0.42;
    for (let k = 0; k < 3; k++) P.line(gx + 12 + k * 24, gy + gh - 4, gx + 42 + k * 24, gy + 4, '#ffffff');
    ctx.restore();
  }
  function Gym() {
    let reps, need, cur, dir, zoneY, zoneH, speed, phase, pt, faceT, perfect, perfStreak = 0, clanked = false, sp = mkSpring();
    const MX0 = 158;
    const dyOf = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.6) : 0;
    const MY0 = () => 64 + Math.round(dyOf() * 0.45), MY1 = () => 236 + dyOf();
    const g = {
      snapY: 140,
      cheepsAnchor() { return { x: MX0 + 4, y: Math.round(cur) }; },
      cheepsApply() {
        if (phase === 'aim' && Math.abs(cur - (zoneY + zoneH / 2)) > zoneH * 1.5) {
          zoneY = clamp(zoneY + (Math.random() < 0.5 ? -12 : 12), MY0() + 4, MY1() - zoneH - 4);
        }
        api.stars(MX0 + 4, Math.round(cur), '#d8ff72', 3);
        return { pawTarget: { x: MX0 + 4, y: Math.round(cur) } };
      },
      init(L) { sp = mkSpring(); setup(L); }, onLevel(L) { setup(L); flt(90, 120 + dyOf(), '−0,15 кг', UI.I('scale')); },
      update(dt) {
        const y0 = MY0(), y1 = MY1();
        gSpring(sp, 1, 1, 0, dt);
        if (phase === 'aim') {
          const gBoost = (!quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn()) ? 1.22 : 1;
          cur += dir * speed * gBoost * dt;
          if (cur < y0) { cur = y0; dir = 1; } if (cur > y1) { cur = y1; dir = -1; }
        }
        else {
          pt += dt;
          if (phase === 'lift' && !clanked && pt >= 0.68) { clanked = true; snd('clank'); api.dust(84, 268 + dyOf(), '#ece8dc', 3); }
          if (phase === 'lift' && pt > 0.85) { phase = 'aim'; if (reps >= need) api.levelUp(); }
          if (phase === 'fail' && pt > 0.9) phase = 'aim';
        }
        if (faceT > 0) faceT -= dt;
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.6) : 0, py0 = ch > RH ? 56 : 44, lampY = ch > RH ? 68 : 22;
        const y0 = 64 + Math.round(dy * 0.45), y1 = 236 + dy, my = 268 + dy;
        ctx.drawImage(bgGym(ch, false), 0, 0);
        mgDiffuse(ctx, 90, lampY + 6, 68, 34, '#e8f6ff', 0.20, { bounce: [84, my + 4, 62, 16, 0.12, '#cfe8ff'] });
        // pixel-stepped fluorescent gym light beam (zero vector polygon fill)
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.11;
        for (let y = lampY + 4; y < my + 8; y += 3) {
          const u = (y - (lampY + 4)) / Math.max(1, my - lampY);
          const lx = Math.round(48 - u * 18), rx = Math.round(136 + u * 24);
          P.r(lx, y, rx - lx, 2, '#e8f8ff');
        }
        ctx.restore();
        let pose = 'liftLow', shake = 0; const p = mp(1.0, { pose }); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
        if (phase === 'aim') { const br = Math.floor(gT * 3.2) & 3; p.bob = [0, 0.5, 1, 0.5][br]; p.hy = [0, 0, 0.5, 0][br]; }
        if (phase === 'lift') {
          const k = pt;
          if (k < 0.14) { p.pose = 'liftLow'; p.legs = 'tuck'; p.hy = 2; p.ear = -1; }
          else if (k < 0.34) { p.pose = 'liftLow'; p.legs = 'stand'; p.hy = 0; p.ear = 0; }
          else if (k < 0.68) { const trm = Math.round(Math.sin(k * 52) * (k < 0.56 ? 1 : 0)); p.pose = 'liftHigh'; p.legs = 'spread'; p.hy = -1; p.hx = trm; p.ear = 1; }
          else { p.pose = 'liftLow'; p.legs = 'stand'; p.hy = 0; p.ear = 0; }
          p.eyes = { mode: k < 0.64 ? 'closed' : 'happy', brow: k < 0.64 ? 'angry' : null };
          p.mouth = k < 0.64 ? 'flat' : 'laugh';
          p.sweat = (GAME.fat() > 0.3 || k > 0.25) ? 1 : 0;
        }
        if (phase === 'fail') { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; shake = Math.round(Math.sin(gT * 50) * 1.5); }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawGymMirror(ctx, P, dy, () => {
          const rm = SPR.get(Object.assign({}, p, { s: GS(0.62), back: 1 }), 'mirror');
          const rx = 88 + shake, ry = 148 + dy;
          ctx.drawImage(rm.cv, Math.round(rx - rm.ox), Math.round(ry - rm.oy));
          if (!api.over_ && rm.handL && rm.handR) {
            const by = Math.round(ry + rm.handR.y), plates = Math.min(4, 1 + Math.floor((api.level - 1) / 3)), pCols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'], half = 18 + (plates - 1) * 2;
            P.r(rx - half, by, half * 2, 2, '#3b2433');
            for (let k = 0; k < plates; k++) {
              const px0 = half - 1 - k * 3, ph0 = Math.max(5, 9 - k);
              P.r(rx - px0 - 2, by - (ph0 >> 1), 3, ph0, pCols[k]); P.r(rx + px0 - 1, by - (ph0 >> 1), 3, ph0, pCols[k]);
            }
          }
        });
        P.shadow(84, my, 34 * GK(1) * sp.sx, 6, 0.32);
        const sprM = drawM(ctx, p, 84 + shake, my, sp);
        if (!api.over_ && sprM.handL && sprM.handR) drawBar(ctx, P, 84 + shake + (sprM.handL.x + sprM.handR.x) / 2, my + sprM.handR.y * sp.sy + 1, Math.abs(sprM.handR.x - sprM.handL.x));
        else drawBar(ctx, P, 84, my + 2, 30);
        // meter
        P.rbox(MX0 - 2, y0 - 6, 18, y1 - y0 + 12, ['#3b2433', '#2a2430', '#4a4252', '#5a5262']);
        ROOMS.vgrad(P, MX0 + 1, y0 - 3, 12, y1 - y0 + 6, ['#ef5a5a', '#ffd04a', '#ef5a5a']);
        P.r(MX0 + 1, Math.round(zoneY), 12, Math.round(zoneH), '#3b2433'); P.r(MX0 + 2, Math.round(zoneY) + 1, 10, Math.round(zoneH) - 2, '#6cc24a'); P.hl(MX0 + 2, Math.round(zoneY) + 1, 10, '#a8e888');
        const midY = Math.round(zoneY + zoneH / 2);
        P.r(MX0 + 2, midY - 2, 10, 5, '#4fae3a'); P.r(MX0 + 2, midY - 1, 10, 3, '#ffd23a'); P.hl(MX0 + 2, midY, 10, '#fff4a8');
        P.p(MX0 + 1, midY, '#ffe066'); P.p(MX0 + 12, midY, '#ffe066');
        const cy = Math.round(cur), inZ = phase === 'aim' && cur >= zoneY - 1 && cur <= zoneY + zoneH + 1, inP = inZ && Math.abs(cur - (zoneY + zoneH / 2)) < 3;
        if (inZ) mgDiffuse(ctx, MX0 + 7, cy, 14, 12, inP ? '#ffe866' : '#88ff88', inP ? 0.45 : 0.35);
        P.r(MX0 - 6, cy - 2, 6, 5, '#3b2433'); P.r(MX0 - 5, cy - 1, 5, 3, inP ? '#ffe066' : inZ ? '#aef898' : '#ffffff'); P.p(MX0 - 7, cy, '#3b2433'); P.r(MX0 + 15, cy - 1, 2, 3, '#3b2433');
        // reps pips
        for (let i = 0; i < need; i++) { const x = 10 + (i % 10) * 8, y = py0 + Math.floor(i / 10) * 8; P.r(x, y, 6, 6, '#3b2433'); P.r(x + 1, y + 1, 4, 4, i < reps ? '#ffd04a' : '#5a5262'); }
      },
      down() { if (phase !== 'aim') return; const dy = dyOf(); if (cur >= zoneY - 1 && cur <= zoneY + zoneH + 1) { reps++; perfect = Math.abs(cur - (zoneY + zoneH / 2)) < 3; perfStreak = perfect ? perfStreak + 1 : 0; phase = 'lift'; pt = 0; clanked = false; snd('lift'); gSquish(sp, 0.84, 1.22); api.dust(84, 268 + dy, '#ece8dc', 6); api.ring(84, 254 + dy, 4, 24, perfect ? '#ffd23a' : '#bfe6ff', 0.36, 0.55); if (perfect) { api.stars(84, 224 + dy, '#ffd23a', 7); api.hitStop(0.035); api.shake(3.5); if (perfStreak > 0 && perfStreak % 3 === 0) api.bonus(1, 60, 140 + dy); } flt(60, 150 + dy, perfect ? 'Идеально!' : '+1'); for (let k = 0; k < 4; k++) fx.spawn('drop', 84 + rnd(-14, 14), 190 + dy, { c: '#bfe6ff', vx: rnd(-30, 30), vy: rnd(-60, -20), g: 300, life: 0.6 }); api.prog(reps / need); newZone(); }
        else { perfStreak = 0; phase = 'fail'; pt = 0; gSquish(sp, 1.22, 0.82); snd('nope'); api.hurt(); } },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowUp')) g.down(); },
    };
    function setup(L) { const e = easeOf('gym'); reps = 0; need = 5 + Math.floor(L / 2); speed = Math.min(380, 120 + L * 15) * (1 - e * 0.75); zoneH = Math.max(13, 48 - L * 2.4) * (1 + e * 0.9); cur = MY1(); dir = -1; phase = 'aim'; pt = 0; faceT = 0; newZone(); api.prog(0); }
    function newZone() { zoneY = rnd(MY0() + 4, MY1() - zoneH - 4); }
    function drawBar(ctx, P, cx, y, span) {
      const L = api.level, plates = Math.min(4, 1 + Math.floor((L - 1) / 3)), half = Math.max(30, span / 2 + 16);
      P.r(Math.round(cx - half), Math.round(y) - 1, Math.round(half * 2), 3, '#3b2433'); P.hl(Math.round(cx - half) + 1, Math.round(y), Math.round(half * 2) - 2, '#c8ccd8');
      const cols = ['#e8453c', '#3f86d8', '#f0b830', '#4fb04a'];
      for (const sd of [-1, 1]) for (let k = 0; k < plates; k++) { const px = Math.round(cx + sd * (half - 4 - k * 5)) - 2, h = 18 - k * 2; P.r(px, Math.round(y - h / 2), 5, h, '#3b2433'); P.r(px + 1, Math.round(y - h / 2) + 1, 3, h - 2, cols[k]); P.vl(px + 1, Math.round(y - h / 2) + 1, h - 2, PX.shade(cols[k], 1.3)); }
    }
    return g;
  }

  // =====================================================================
  // Duels with friends (same scenery as the solo games, a rival on screen)
  // =====================================================================
  const gauss = () => { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // ---- 1) Банановая дуэль vs Пуся: shared banana rain, first to 15 points ----
  function DuelCatch() {
    // Round 13b & Round 54: balanced vs Pusya — slightly weakened to be fun and beatable, without being impossible or sluggish
    const ch0 = (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const Y = ch0 > RH ? ch0 - 28 - Math.round(ch0 * 0.14) : 292;
    const AIS = [0.89, 0.92, 0.96, 1.00, 1.04], REP = [0.39, 0.36, 0.33, 0.30, 0.26], DIS = [0.19, 0.17, 0.14, 0.12, 0.10], NZ = [12, 10, 8, 6, 4];
    const VY = 1.4, SW = 18, SWW = 2.5; // fall speed ×, sway amplitude px, sway rad/s
    const ZM = [Y - 76, Y - 34], ZP = [Y - 76, Y - 22]; let MK = 1; // catch heights: monkey (arms up) / Пуся (paws up + a hop). Round 10 #7: a small one keeps the grown-up's reach (fair vs Пуся) — he jumps for it
    let m, p, items, spawnT, keys = {}, target = null, sg, J = null, spM = mkSpring(), spP = mkSpring(), prevJy = 0;
    const R = (a, b) => a + rng() * (b - a);
    const g = {
      snapY: 180,
      init() { sg = api.duel ? api.duel.stage : 0; MK = GK(0.7); m = { x: 124, vx: 0, step: 0, stun: 0, face: 0 }; spM = mkSpring(); spP = mkSpring(); prevJy = 0; J = jumper(m, () => !api.over_ && m.stun <= 0, Y); p = { x: 56, vx: 0, step: 0, stun: 0, tgt: 56, rep: 0, wash: 0, face: 0, hop: 0, hopH: 0 }; items = []; spawnT = 1.1; target = null; keys = {}; },
      demo() { items.push({ type: 'banana', x: 70, y: 210, vy: 0 }, { type: 'coconut', x: 130, y: 190, vy: 0 }, { type: 'gold', x: 40, y: 230, vy: 0 }); },
      update(dt) {
        const over = api.over_, f = GAME.fat();
        if (!over) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = R(0.42, 0.72); } }
        const sp = 165 * (1 - 0.3 * f); const dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0); if (dir) target = null;
        const spA = sp * (m.jt > 0 ? JMP.AIR : 1);
        if (m.stun > 0) { m.stun -= dt; m.vx = 0; } else if (target !== null) { const d = target - m.x; m.vx = Math.sign(d) * Math.min(Math.abs(d) * 12, spA); } else m.vx = dir * spA;
        if (over) m.vx = 0; m.x = clamp(m.x + m.vx * dt, 14, RW - 14); if (Math.abs(m.vx) > 25) m.step += dt; if (m.face > 0) m.face -= dt; J.tick(dt); const jy = J.h();
        if (prevJy === 0 && jy > 0) { gSquish(spM, 0.84, 1.20); api.dust(m.x, Y + 1, '#c8b48c', 4); }
        else if (prevJy > 0 && jy === 0) { gSquish(spM, 1.22, 0.80); api.dust(m.x, Y + 1, '#c8b48c', 4); }
        prevJy = jy;
        gSpring(spM, 1, 1, m.stun > 0 ? Math.sin(gT * 36) * 0.12 : clamp(m.vx * 0.0011, -0.13, 0.13), dt);
        gSpring(spP, 1, 1, p.stun > 0 ? Math.sin(gT * 36) * 0.12 : clamp(p.vx * 0.0011, -0.12, 0.12), dt);
        if (!over) ai(dt); else p.vx = 0; if (p.face > 0) p.face -= dt;
        const hwM = (18 + 10 * f) * (0.5 + 0.5 * MK), hwP = 14; if (m.hop > 0) m.hop -= dt; if (p.hop > 0) p.hop -= dt;
        const atLeftM = m.x <= 18, atRightM = m.x >= RW - 18;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; it.y += it.vy * dt; if (it.x0 === undefined) { it.x0 = it.x; it.ph = 0; } if (it.vy) { it.ph += SWW * dt; it.x = clamp(it.x0 + Math.sin(it.ph) * SW, 10, 170); }
          if (!over) {
            const caughtM = Math.abs(it.x - m.x) < hwM || (atLeftM && it.x <= m.x + hwM) || (atRightM && it.x >= m.x - hwM);
            const inM = m.stun <= 0 && it.y > ZM[0] - jy && it.y < ZM[1] - jy && caughtM, inP = p.stun <= 0 && it.y > ZP[0] && it.y < ZP[1] && Math.abs(it.x - p.x) < hwP;
            if (inM || inP) { const who = inM && inP ? (Math.abs(it.x - m.x) <= Math.abs(it.x - p.x) ? 'me' : 'fr') : inM ? 'me' : 'fr'; items.splice(i, 1); got(who, it); if (who === 'me' && MK < 0.95 && !(m.jt > 0)) m.hop = 0.34; continue; }
          }
          if (it.y > Y + 6) { items.splice(i, 1); if (it.type !== 'coconut') for (let k = 0; k < 4; k++) fx.spawn('crumb', it.x, Y + 2, { c: '#f4d03a', vx: rnd(-30, 30), vy: rnd(-50, -20), g: 300, life: 0.5, floor: Y + 4 }); else fx.spawn('crumb', it.x, Y, { c: '#7a5236', sz: 2, vx: rnd(-20, 20), vy: -40, g: 300, life: 0.6, floor: Y + 4 }); }
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        const gy = (!quiet && ch > RH) ? Y : ch - 28;
        ctx.drawImage(bgCatch(ch, gy), 0, 0);
        for (let wx = 4; wx < RW; wx += 10) {
          const sw = Math.round(Math.sin(gT * 2.4 + wx * 0.17));
          P.p(wx + sw, gy - 8, wx % 20 === 4 ? '#9ee878' : '#82d660');
        }
        mgDiffuse(ctx, 144, ch > RH ? 78 : 56, 44, 34, '#fff4b8', 0.24, { core: 0.35, coreCol: '#fffce0' });
        drawSunRays(ctx, gy, gT, '#fff4cc', 0.13);
        for (const it of items) {
          const x = Math.round(it.x), y = Math.round(it.y);
          const hFrac = clamp(1 - (Y - it.y) / Math.max(120, Y), 0.15, 1);
          if (it.y > 40 && it.y < Y) P.shadow(x, Y + 1, Math.round(3 + 5 * hFrac), 2, 0.12 + 0.14 * hFrac);
          if (it.type !== 'coconut') drawGlow(ctx, x, y, it.type === 'gold' ? 13 : 8, '#ffd84a', it.type === 'gold' ? 0.52 : 0.24);
          const fr = it.type === 'coconut' ? (Math.floor(gT * 9 + (it.ph || 0)) & 3) : (Math.floor(gT * 4.5 + (it.ph || 0)) & 3);
          const base = it.type === 'banana' ? ART.food('banana') : it.type === 'gold' ? ARTG.gold() : ARTG.coconut();
          const img = rot90('it_' + it.type, base, fr);
          ctx.drawImage(img, x - Math.round(img.width / 2), y - Math.round(img.height / 2));
          if (it.type === 'gold' && Math.floor(gT * 8) % 4 === 0) ctx.drawImage(FX.G.spark, x + 3, y - 9);
        }
        const over = api.over_, d = api.duel || {};
        // Пуся
        const pn = nearest(p.x); let pose = 'idle'; const o = {};
        if (p.stun > 0) pose = 'dizzy'; else if (p.wash > 0) pose = 'wash'; else if (p.face > 0) pose = 'happy'; else if (Math.abs(p.vx) > 25 || (pn && pn.y > 150)) pose = 'catch';
        if (over) { pose = d.win ? 'idle' : 'happy'; if (d.win) o.eyes = 'closed'; }
        if (p.hop > 0 && pose !== 'dizzy') pose = 'catch';
        if (pn && pose !== 'dizzy') o.look = [Math.abs(pn.x - p.x) < 8 ? 0 : Math.sign(pn.x - p.x), -1];
        const pMove = Math.abs(p.vx) > 25;
        const e = FART.sprite('pusya', Object.assign({ pose, f: pMove ? (Math.floor(p.step * 10) & 3) : (Math.floor(gT * 2.5) & 3), tail: Math.floor(gT * 6) % 6, ear: p.face > 0 ? 1 : 0 }, o)), bob = pMove ? -Math.abs(Math.sin(p.step * 18)) * 1.4 : 0;
        const hopP = p.hop > 0 ? Math.round(Math.sin(p.hop / 0.3 * Math.PI) * p.hopH) : 0; // Round 13b: she hops for the high ones
        const pLean = Math.round((spP.rot || 0) * 6);
        const pPunchY = spP.sy > 1.05 ? -2 : spP.sy < 0.90 ? 1 : 0;
        P.shadow(Math.round(p.x + pLean), Y + 1, Math.max(7, Math.round(13 * (1 - hopP / 60))), 3, Math.max(0.10, 0.25 - hopP / 200));
        ctx.drawImage(e.cv, Math.round(p.x + pLean - e.ox), Math.round(Y + (hopP ? -hopP : bob) + pPunchY - e.oy));
        if (p.stun > 0) for (let i = 0; i < 3; i++) { const a = gT * 5 + i * 2.1; ctx.drawImage(FX.G.star, Math.round(p.x + Math.cos(a) * 11 - 3), Math.round(Y - 46 + Math.sin(a) * 3 - 3)); }
        // Абибян
        const f = GAME.fat(), jy = J.h();
        const near = nearest(m.x); const q = mp(0.7, { pose: 'catch', tailMood: 'happy' }); if (near) q.eyes.look = [Math.abs(near.x - m.x) < 8 ? 0 : Math.sign(near.x - m.x), -1];
        if (Math.abs(m.vx) > 25) { const f6 = Math.floor(m.step * 12) % 6; q.legs = 'w' + f6; q.wdir = Math.sign(m.vx); q.hatDx = -q.wdir; q.hy = (f6 === 1 || f6 === 4) ? 1 : 0; }
        if (m.stun > 0) { q.eyes = { mode: 'dizzy' }; q.mouth = 'wavy'; q.pose = 'fall'; } else if (m.face > 0) { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; }
        if (over) { if (d.win) { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.pose = 'up'; } else { q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.pose = 'idle'; q.tear = 1; } }
        const hopY = Math.max(m.hop > 0 ? Math.round(Math.sin(m.hop / 0.34 * Math.PI) * 76 * (1 - MK)) : 0, Math.round(jy)); if (hopY && m.stun <= 0 && !over) { q.pose = 'up'; q.legs = 'tuck'; }
        P.shadow(m.x, Y + 1, Math.max(7, Math.round((14 + 8 * f) * MK * (1 - hopY / 70))), 3, Math.max(0.10, 0.25 - hopY / 200));
        drawM(ctx, q, m.x, Y - hopY, { sy: spM.sy, rot: spM.rot });
        if (m.stun > 0) for (let i = 0; i < 3; i++) { const a = gT * 5 + i * 2.1; ctx.drawImage(FX.G.star, Math.round(m.x + Math.cos(a) * 12 - 3), Math.round(Y - 70 * MK + Math.sin(a) * 3 - 3)); }
      },
      down(x, y) { target = x; J.down(x, y); }, secondTap() { J.press(); }, move(x, y) { if (target !== null) target = x; J.move(x, y); }, up(x) { target = null; J.up(); },
      key(k, dn) { if (k === 'ArrowLeft' || k === 'KeyA') keys.L = dn; if (k === 'ArrowRight' || k === 'KeyD') keys.R = dn; J.key(k, dn); },
      get m() { return m; }, get p() { return p; }, get items() { return items; }, get jy() { return J ? J.h() : 0; },
    };
    function nearest(x) { let b = null; for (const it of items) if (it.type !== 'coconut' && (!b || it.y > b.y)) b = it; return b; }
    function spawn() { const r = rng(); const type = r < 0.2 ? 'coconut' : r < 0.27 ? 'gold' : 'banana'; const x0 = R(10, 170); items.push({ type, x: x0, x0, ph: rng() * 6.28, y: -14, vy: R(95, 128) * VY }); }
    function ai(dt) {
      const spd = 165 * AIS[sg];
      if (p.stun > 0) { p.stun -= dt; p.vx = 0; return; }
      if (p.wash > 0) { p.wash -= dt; p.vx = 0; return; }
      if (rng() < DIS[sg] * dt) { p.wash = 0.9; return; }
      p.rep -= dt; if (p.rep <= 0) { p.rep = REP[sg]; p.tgt = plan(spd); }
      const d = p.tgt - p.x; p.vx = Math.sign(d) * Math.min(Math.abs(d) * 10, spd); p.x = clamp(p.x + p.vx * dt, 10, 170); if (Math.abs(p.vx) > 25) p.step += dt;
      if (p.hop <= 0) for (const it of items) if (it.type !== 'coconut' && it.y > Y - 104 && it.y < Y - 72 && Math.abs(it.x - p.x) < 16) { p.hop = 0.3; p.hopH = 22; break; }
    }
    function plan(spd) {
      let best = null, bs = -1;
      const sm = 165 * (1 - 0.3 * GAME.fat());
      for (const it of items) {
        if (it.type === 'coconut') continue; const tc = (ZP[1] - 6 - it.y) / it.vy; if (tc < 0) continue; const need = Math.max(0, Math.abs(it.x - p.x) - 10) / spd; if (need > tc + 0.05) continue;
        const tm = (ZM[1] - 6 - it.y) / it.vy, nm = Math.max(0, Math.abs(it.x - m.x) - 10) / sm; // he is closer and gets there first → leave it to him
        if (nm < tm && (ZM[0] - it.y) / it.vy < Math.max(need, (ZP[0] - it.y) / it.vy) - 0.02 && Math.abs(it.x - m.x) < Math.abs(it.x - p.x)) continue;
        const v = it.type === 'gold' ? 3 : 1; const sc = v / (tc + 0.4 + need); if (sc > bs) { bs = sc; best = it; }
      }
      let tx = best ? best.x + (rng() - 0.5) * NZ[sg] : 90 + (rng() - 0.5) * 50;
      for (const it of items) if (it.type === 'coconut') { const tc = (ZP[0] - it.y) / it.vy; if (tc > -0.3 && tc < 0.7 && Math.abs(it.x - tx) < 20 && rng() > 0.15) tx = it.x + (tx >= it.x ? 22 : -22); }
      return clamp(tx, 10, 170);
    }
    function got(who, it) {
      const c = who === 'me' ? m : p, spc = who === 'me' ? spM : spP;
      if (it.type === 'coconut') { c.stun = 1.0; gSquish(spc, 1.28, 0.74, 0.14); if (who === 'me') { J.stop(); api.hitStop(0.04); api.shake(4.5); } snd('hit'); for (let k = 0; k < 5; k++) fx.spawn('star', c.x + rnd(-10, 10), Y - (who === 'me' ? 66 : 44), { vx: rnd(-40, 40), vy: rnd(-60, -20), g: 200, life: 0.6 }); return; }
      const n = it.type === 'gold' ? 3 : 1; c.face = 0.35; gSquish(spc, 0.88, 1.16); snd(who === 'me' ? 'chomp' : 'pop'); if (who === 'fr' && p.hop <= 0) { p.hop = 0.3; p.hopH = 12; }
      api.stars(it.x, it.y, it.type === 'gold' ? '#fff080' : '#ffd23a', it.type === 'gold' ? 6 : 3);
      api.ring(it.x, it.y, 3, it.type === 'gold' ? 16 : 10, '#ffe066', 0.25);
      flt(c.x, Y - (who === 'me' ? 84 : 58), '+' + n); api.duelPts(who, n);
    }
    return g;
  }

  // ---- 2) Бонго-дуэль vs Монти: he plays, you repeat + add a beat, he repeats + adds… first mistake loses ----
  function bongoCone(h, swIdx) {
    const sw = [-8, -4, 0, 4, 8][swIdx];
    return once('bCone_' + h + '_' + swIdx, () => tile(96, Math.max(20, h), (P) => {
      for (let y = 0; y < h; y++) {
        const u = y / Math.max(1, h - 1);
        const cx = 48 + Math.round(sw * u), hw = 14 + Math.round(30 * u);
        for (let x = cx - hw; x <= cx + hw; x++) {
          if (x < 0 || x >= 96) continue;
          const edge = Math.abs(x - cx) / Math.max(1, hw);
          const cov = (1 - edge * edge * 0.72) * (1 - u * 0.42);
          if (cov > PX.bayer(x, y) * 0.85 + 0.12) P.p(x, y, '#fff2c0');
        }
      }
    }));
  }
  function DuelBongo() {
    const DX = [27, 69, 111, 153], MXA = 58, MXF = 128;
    const dyOf = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.65) : 0;
    let seq, phase, idx, timer, pTimer, lit, hitT, hitI, faceT, faceM, mT, mArm, mPose, mPoseT, mumbleT, sg, errs, spA = mkSpring(), spF = mkSpring(), drumSq = [];
    const g = {
      snapY: 160,
      init() { sg = api.duel ? api.duel.stage : 0; seq = [Math.floor(rng() * 4), Math.floor(rng() * 4), Math.floor(rng() * 4)]; lit = [0, 0, 0, 0]; drumSq = [mkSpring(), mkSpring(), mkSpring(), mkSpring()]; spA = mkSpring(); spF = mkSpring(); phase = 'pre'; timer = 1.2; pTimer = 3.0; idx = 0; hitT = 0; faceT = 0; mT = 0; mArm = ''; mPose = 'idle'; mPoseT = 0; mumbleT = 7; errs = 0; },
      update(dt) {
        for (let i = 0; i < 4; i++) { lit[i] = Math.max(0, lit[i] - dt); gSpring(drumSq[i], 1, 1, 0, dt); }
        gSpring(spA, 1, 1, 0, dt); gSpring(spF, 1, 1, 0, dt);
        if (hitT > 0) hitT -= dt; if (faceT > 0) faceT -= dt; if (mT > 0) mT -= dt; if (mPoseT > 0) mPoseT -= dt;
        const iv = Math.max(0.24, 0.44 - sg * 0.026 - Math.max(0, seq.length - 3) * 0.018);
        if (phase === 'pre') { timer -= dt; if (timer <= 0) { phase = 'fshow'; idx = 0; timer = 0.2; msg('Монти играет…'); } }
        else if (phase === 'fshow') { timer -= dt; if (timer <= 0) { if (idx < seq.length) { fhit(seq[idx]); idx++; timer = iv; } else toInput(); } }
        else if (phase === 'pin' || phase === 'padd') {
          pTimer -= dt;
          if (pTimer <= 0) {
            phase = 'pbad'; timer = 1.3; faceT = 1.3; faceM = 'bad'; mPose = 'happy'; mPoseT = 9; snd('nope'); msg('Не успел!');
          }
          mumbleT -= dt; if (mumbleT <= 0) { mumbleT = 7; mPose = 'talk'; mPoseT = 1; snd('mumble'); tip(phase === 'pin' ? 'Повтори ритм Монти' : 'Добавь свой удар — любой барабан'); }
        }
        else if (phase === 'fwait') { timer -= dt; if (timer <= 0) { phase = 'fturn'; idx = 0; timer = 0.3; msg('Ход Монти…'); } }
        else if (phase === 'fturn') { timer -= dt; if (timer <= 0) {
          if (idx < seq.length) { const n = seq[idx]; if (rng() < errP(idx)) { errs++; fhit((n + 1 + Math.floor(rng() * 3)) % 4); phase = 'ferr'; timer = 1.3; mPose = 'sad'; mPoseT = 9; snd('nope'); laterSfx(350, 'mumble'); } else { fhit(n); idx++; timer = iv; } }
          else { phase = 'fadd'; timer = 0.45; } } }
        else if (phase === 'fadd') { timer -= dt; if (timer <= 0) { const n = Math.floor(rng() * 4); seq.push(n); fhit(n); api.duelPts('fr', 1); mPose = 'happy'; mPoseT = 0.6; phase = 'fdone'; timer = 0.7; } }
        else if (phase === 'fdone') { timer -= dt; if (timer <= 0) toInput(); }
        else if (phase === 'ferr') { timer -= dt; if (timer <= 0) api.duelEnd(true); }
        else if (phase === 'pbad') { timer -= dt; if (timer <= 0) api.duelEnd(false); }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, dy = ch > RH ? Math.round((ch - RH) * 0.65) : 0, DY = 268 + dy, my = 250 + dy;
        ctx.drawImage(bgBongo(ch), 0, 0);
        for (let s0 = 0; s0 < 5; s0++) ROOMS.sparkle(P, 42 + s0 * 24, 52 + dy * 0.4 + (s0 % 2) * 26, gT, s0 * 0.65, '#ffe69a', 2.8);
        mgDiffuse(ctx, 90, 32 + Math.round(dy * 0.6), 76, 26, '#ffe49c', 0.22, { bounce: [90, my + 4, 82, 20, 0.14, '#ffd480'] });
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18;
        const swIdx = Math.min(4, Math.max(0, Math.round((Math.sin(gT * 1.2) + 1) * 2)));
        const cone = bongoCone(my, swIdx);
        for (const cx of [MXA, MXF]) ctx.drawImage(cone, cx - 48, 0);
        ctx.restore();
        const myTurn = phase === 'pin' || phase === 'padd', over = api.over_, d = api.duel || {};
        // turn marker: a bouncing arrow over whoever plays now
        if (!over && phase !== 'pre') { const ax = myTurn ? MXA : MXF, ay = (myTurn ? 156 : 186) + dy + Math.round(Math.sin(gT * 5) * 1.4); P.r(ax - 3, ay, 7, 2, '#3b2433'); P.r(ax - 2, ay + 2, 5, 2, '#3b2433'); P.r(ax - 1, ay + 4, 3, 2, '#3b2433'); P.r(ax - 2, ay, 5, 1, '#ffd23a'); P.r(ax - 1, ay + 2, 3, 1, '#ffd23a'); P.p(ax, ay + 4, '#ffd23a'); }
        P.shadow(MXA, my, 26 * GK(0.85), 5, 0.3); P.shadow(MXF, 250 + dy, 22, 4, 0.3);
        const q = mp(0.85, { pose: 'idle' }); q.eyes.look = [1, 1];
        if (hitT > 0 && hitI.who === 'me') { q.pose = hitI.i < 2 ? 'drumL' : 'drumR'; q.mouth = 'o'; q.eyes.look = [hitI.i < 2 ? -1 : 1, 1]; q.ear = 1; q.hy = hitT > 0.10 ? -1 : 0; }
        else if (!myTurn) { q.eyes.look = [1, 0]; }
        if (faceT > 0) { if (faceM === 'ok') { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; } else { q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.pose = 'shrug'; } }
        if (over) { if (d.win) { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.pose = 'up'; } else { q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; } }
        drawM(ctx, q, MXA, my, spA);
        // Монти on a crate behind the drums
        P.r(MXF - 16, 238 + dy, 32, 12, '#3b2433'); P.r(MXF - 15, 239 + dy, 30, 10, '#8a5a32'); P.hl(MXF - 15, 239 + dy, 30, '#b07a46');
        P.shadow(MXF, 240 + dy, 13, 2, 0.25);
        let pose = mPoseT > 0 ? mPose : myTurn ? 'think' : 'idle'; if (over) pose = d.win ? 'sad' : 'happy';
        const e = FART.sprite('monty', { pose, f: Math.floor(gT * (pose === 'talk' ? 8 : 5)) & 3, breath: Math.floor(gT * 2.4) % 4, nose: (Math.floor(gT * 5) % 8 === 0) ? 1 : 0, eyes: over ? (d.win ? 'sleep' : 'happy') : 'squint', arm: mT > 0 ? mArm : '' });
        const mHop = spF.sy > 1.04 ? -2 : spF.sy < 0.92 ? 1 : 0;
        ctx.drawImage(e.cv, Math.round(MXF - e.ox), Math.round(239 + dy + mHop - e.oy));
        for (let i = 0; i < 4; i++) {
          const on = lit[i] > 0, sq = lit[i] > 0.16 ? 1 : lit[i] > 0.08 ? 2 : 0, dr = ARTG.drum(i, on, sq);
          P.shadow(DX[i], DY + 10, 14, 3, 0.28);
          if (on) drawGlow(ctx, DX[i], DY - 14, 20, ['#ff8a80', '#ffe080', '#90f080', '#80c0ff'][i], 0.45);
          ctx.drawImage(dr, DX[i] - 19, DY + 10 - 40 + (on ? 1 : 0));
        }
        if (myTurn) {
          for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + Math.sin(gT * 4 + i) * 0.2; P.r(DX[i] - 1, DY + 16, 3, 3, '#fff6d8'); ctx.globalAlpha = 1; }
          const frac = clamp(pTimer / 3.0, 0, 1), bw = Math.round(90 * frac);
          P.r(44, 291 + dy, 92, 6, '#3b2433');
          P.r(45, 292 + dy, 90, 4, '#2a1824');
          if (bw > 0) P.r(45, 292 + dy, bw, 4, frac < 0.30 ? '#ef5a5a' : frac < 0.55 ? '#ffb84a' : '#7ae868');
        }
        // sequence pips: neutral dots indicating rhythm length and player's progress (does not cheat-leak colors)
        for (let i = 0; i < seq.length; i++) {
          const x = 90 - seq.length * 3.5 + i * 7, y = 300 + dy;
          const hit = (phase === 'pin' && i < idx) || phase === 'padd' || phase === 'fwait' || phase === 'fturn';
          P.r(Math.round(x), y, 5, 5, '#3b2433');
          P.r(Math.round(x) + 1, y + 1, 3, 3, hit ? '#ffd23a' : '#605868');
        }
      },
      down(x, y) { if ((phase !== 'pin' && phase !== 'padd') || y < 190) return; let best = -1, bd = 99; for (let i = 0; i < 4; i++) { const dd = Math.abs(x - DX[i]); if (dd < bd) { bd = dd; best = i; } } if (bd < 22) tap(best); },
      key(k, dn) { if (!dn || (phase !== 'pin' && phase !== 'padd')) return; const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }; if (k in map) tap(map[k]); },
      get phase() { return phase; }, get seq() { return seq; }, get idx() { return idx; }, errP: (i) => errP(i), get errs() { return errs; },
    };
    function errP(i) {
      if (seq.length < 8) return 0; // buffed Monty plays cleanly up to 7 beats without early blunders
      const lenFactor = (seq.length - 7) * 0.008;
      return Math.min(0.10, lenFactor + (i === seq.length - 1 ? 0.022 : 0.004));
    }
    function toInput() { phase = 'pin'; idx = 0; pTimer = 3.0; mumbleT = 7; msg('Повтори!'); }
    function lightUp(i, who) { const DY = 268 + dyOf(), cols = ['#ff8a80', '#ffe080', '#90f080', '#80c0ff']; lit[i] = 0.26; hitT = 0.18; hitI = { i, who }; snd('drum', i); gSquish(drumSq[i], 1.22, 0.80); gSquish(who === 'me' ? spA : spF, 0.94, 1.07); api.ring(DX[i], DY - 18, 4, 20, cols[i], 0.30, 0.55); api.stars(DX[i], DY - 24, cols[i], 2); fx.spawn('note', DX[i] + rnd(-6, 6), DY - 40, { vy: -24, vx: rnd(-8, 8), life: 0.9, wob: 4, c: i % 3 }); }
    function fhit(i) { lightUp(i, 'fr'); mT = 0.2; mArm = i < 2 ? 'L' : 'R'; }
    function tap(i) {
      lightUp(i, 'me'); tip(null); mumbleT = 7; pTimer = 2.75;
      if (phase === 'padd') { seq.push(i); api.duelPts('me', 1); faceT = 0.6; faceM = 'ok'; phase = 'fwait'; timer = 0.8; return; }
      if (seq[idx] === i) { idx++; if (idx >= seq.length) { phase = 'padd'; msg('Добавь свой удар!'); snd('happy'); } }
      else { phase = 'pbad'; timer = 1.3; faceT = 1.3; faceM = 'bad'; mPose = 'happy'; mPoseT = 9; snd('nope'); }
    }
    return g;
  }

  // ---- 3) Силач-дуэль vs Москит: two meters, first to 10 reps; centre of the zone = +2 ----
  function DuelGym() {
    const dyOf = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? Math.round((cv.height - RH) * 0.6) : 0;
    const MY0 = () => 64 + Math.round(dyOf() * 0.45), MY1 = () => 236 + dyOf();
    const ZH = 26, SIG = [6, 5, 4.2, 3.5, 3], SPD = [150, 156, 162, 168, 174];
    let A, B, sg, spd, spA = mkSpring(), spB = mkSpring();
    const R = (a, b) => a + rng() * (b - a);
    const mkL = (x0, ai) => ({ x0, ai, cur: MY1(), dir: -1, zone: 0, phase: 'aim', pt: 0, aim: 0, hes: false, perfect: false, clank: false });
    const g = {
      snapY: 140,
      init() { sg = api.duel ? api.duel.stage : 0; spd = SPD[sg]; spA = mkSpring(); spB = mkSpring(); A = mkL(158, false); B = mkL(8, true); B.cur = MY0() + 40; B.dir = 1; newZone(A); newZone(B); },
      update(dt) {
        const y0 = MY0(), y1 = MY1();
        gSpring(spA, 1, 1, 0, dt);
        gSpring(spB, 1, 1, 0, dt);
        for (const L of [A, B]) {
          // the cursor keeps sliding during a miss lock — otherwise mashing becomes a systematic scan
          const prev = L.cur; if (L.phase !== 'lift') { L.cur += L.dir * spd * dt; if (L.cur < y0) { L.cur = y0; L.dir = 1; } if (L.cur > y1) { L.cur = y1; L.dir = -1; } }
          if (L.phase === 'aim') {
            if (L.ai && !api.over_ && (prev - L.aim) * (L.cur - L.aim) <= 0 && prev !== L.cur) { if (L.hes) L.hes = false; else lift(L, 'fr'); }
          } else { L.pt += dt; if (!L.ai && L.phase === 'lift' && !L.clank && L.pt >= 0.20) { L.clank = true; snd('clank'); } if ((L.phase === 'lift' && L.pt > 0.6) || (L.phase === 'fail' && L.pt > 1.0)) L.phase = 'aim'; }
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, dy0 = ch > RH ? Math.round((ch - RH) * 0.6) : 0, my = 268 + dy0, lampY = ch > RH ? 68 : 22;
        ctx.drawImage(bgGym(ch, true), 0, 0);
        mgDiffuse(ctx, 90, lampY + 4, 68, 34, '#e8f6ff', 0.20, { bounce: [84, my + 4, 68, 16, 0.12, '#cfe8ff'] });
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.11;
        for (let y = lampY + 6; y < my + 8; y += 3) {
          const u = (y - (lampY + 6)) / Math.max(1, my - lampY + 2);
          const lx = Math.round(48 - u * 18), rx = Math.round(136 + u * 24);
          P.r(lx, y, rx - lx, 2, '#e8f8ff');
        }
        ctx.restore();
        const over = api.over_, d = api.duel || {};
        meter(P, A, dy0); meter(P, B, dy0);
        // Москит pumps a tiny dumbbell with 4-stage press curve
        const mK = B.phase === 'lift' ? B.pt / 0.6 : -1;
        const up = mK >= 0.16 && mK < 0.78, by = 250 + dy0 + Math.round(Math.sin(gT * 3) * 2), bHop = spB.sy > 1.05 ? -2 : spB.sy < 0.92 ? 1 : 0;
        const dbOff = mK < 0 ? -12 : mK < 0.16 ? -10 : mK < 0.45 ? -25 : mK < 0.78 ? -24 + (Math.floor(gT * 24) & 1) : -14;
        P.shadow(64, my, 7, 2, 0.2);
        const e = FART.sprite('mosq', { pose: over ? (d.win ? 'idle' : 'happy') : B.phase === 'fail' ? 'idle' : up ? 'lift' : 'idle', f: Math.floor(gT * 10) & 3, wing: Math.floor(gT * 24) % 4, ant: (Math.floor(gT * 4) % 9 === 0) ? 1 : 0, look: [1, 0], k: 1 });
        ctx.drawImage(e.cv, Math.round(64 - e.ox), Math.round(by + bHop - e.oy));
        const dy = by + bHop + dbOff; P.r(56, dy, 16, 2, '#3b2433'); P.hl(57, dy, 14, '#c8ccd8'); for (const sx of [54, 70]) { P.r(sx, dy - 3, 3, 7, '#3b2433'); P.r(sx + 1, dy - 2, 1, 5, '#e8453c'); }
        if (B.phase === 'fail') for (let k = 0; k < 2; k++) P.p(60 + k * 8, by - 22 - (Math.floor(gT * 8 + k) % 3), '#bfe6ff');
        // Абибян
        const q = mp(0.95, { pose: 'liftLow' }); q.eyes = { mode: 'open', look: [1, 0] }; q.mouth = 'flat'; let shake = 0;
        if (A.phase === 'aim' && (Math.floor(gT * 2.4) & 3) === 1) q.hy = 1;
        if (A.phase === 'lift') { const k = A.pt / 0.6; q.pose = k < 0.15 ? 'liftLow' : k < 0.7 ? 'liftHigh' : 'liftLow'; q.hy = k < 0.15 ? 1 : k < 0.7 ? -1 : 0; q.ear = k < 0.7 ? 1 : 0; q.eyes = { mode: k < 0.7 ? 'closed' : 'happy', brow: k < 0.7 ? 'angry' : null }; q.mouth = k < 0.7 ? 'flat' : 'laugh'; }
        if (A.phase === 'fail') { q.eyes = { mode: 'closed' }; q.mouth = 'wavy'; q.sweat = 1; shake = Math.round(Math.sin(gT * 50) * 1.5); }
        if (over) { if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; } else { q.pose = 'idle'; q.eyes = { mode: 'dizzy' }; q.mouth = 'wavy'; } }
        drawGymMirror(ctx, P, dy0, () => {
          const rxM = 66, ryM = 136 + dy0 + Math.round((by + bHop - 250 - dy0) * 0.6);
          ctx.drawImage(e.cv, Math.round(rxM - e.ox), Math.round(ryM - e.oy));
          const rdy = ryM + Math.round(dbOff * 0.8); P.r(rxM - 6, rdy, 12, 1, '#3b2433'); P.r(rxM - 7, rdy - 2, 2, 5, '#e8453c'); P.r(rxM + 5, rdy - 2, 2, 5, '#e8453c');
          const rm = SPR.get(Object.assign({}, q, { s: GS(0.56), back: 1 }), 'mirror');
          const rx = 108 + shake, ry = 148 + dy0;
          ctx.drawImage(rm.cv, Math.round(rx - rm.ox), Math.round(ry - rm.oy));
          if (!over && rm.handL && rm.handR) {
            const rby = Math.round(ry + rm.handR.y);
            P.r(rx - 15, rby, 30, 2, '#3b2433'); P.r(rx - 16, rby - 3, 3, 7, '#e8453c'); P.r(rx + 13, rby - 3, 3, 7, '#e8453c');
          }
        });
        P.shadow(110, my, 30 * GK(0.95), 6, 0.32);
        const sprA = drawM(ctx, q, 110 + shake, my, { sy: spA.sy, rot: spA.rot });
        if (!over && sprA.handL && sprA.handR) bar(P, 110 + shake + (sprA.handL.x + sprA.handR.x) / 2, my + sprA.handR.y + 1, Math.abs(sprA.handR.x - sprA.handL.x));
        else bar(P, 110, my + 2, 30);
      },
      down() { if (A.phase === 'aim' && !api.over_) lift(A, 'me'); },
      key(k, dn) { if (dn && (k === 'Space' || k === 'Enter' || k === 'ArrowUp')) g.down(); },
      get A() { return A; }, get B() { return B; },
    };
    function newAim(L) { L.aim = L.zone + ZH / 2 + gauss() * SIG[sg]; L.hes = rng() < 0.15; }
    function newZone(L) { L.zone = R(MY0() + 4, MY1() - ZH - 4); if (L.ai) newAim(L); }
    function lift(L, who) {
      const dy0 = dyOf();
      if (L.cur >= L.zone - 1 && L.cur <= L.zone + ZH + 1) {
        L.perfect = Math.abs(L.cur - (L.zone + ZH / 2)) <= 3; L.phase = 'lift'; L.pt = 0; L.clank = false; const n = L.perfect ? 2 : 1;
        if (who === 'me') { gSquish(spA, 0.85, 1.20); snd('lift'); api.dust(110, 268 + dy0, '#ece8dc', 5); api.ring(110, 254 + dy0, 4, 22, L.perfect ? '#ffd23a' : '#bfe6ff', 0.34, 0.55); if (L.perfect) { api.stars(110, 224 + dy0, '#ffd23a', 6); api.hitStop(0.032); api.shake(3); } flt(116, 150 + dy0, L.perfect ? 'Идеально! +2' : '+1'); for (let k = 0; k < 4; k++) fx.spawn('drop', 110 + rnd(-14, 14), 190 + dy0, { c: '#bfe6ff', vx: rnd(-30, 30), vy: rnd(-60, -20), g: 300, life: 0.6 }); }
        else { gSquish(spB, 0.85, 1.20); snd('buzz'); flt(52, 170 + dy0, L.perfect ? '+2' : '+1'); }
        newZone(L); api.duelPts(who, n);
      } else { L.phase = 'fail'; L.pt = 0; if (who === 'me') { gSquish(spA, 1.20, 0.84); api.shake(3); snd('nope'); } else newAim(L); }
    }
    function meter(P, L, dy0 = 0) {
      const x0 = L.x0, y0 = 64 + Math.round(dy0 * 0.45), y1 = 236 + dy0; P.rbox(x0 - 2, y0 - 6, 18, y1 - y0 + 12, ['#3b2433', '#2a2430', '#4a4252', '#5a5262']);
      ROOMS.vgrad(P, x0 + 1, y0 - 3, 12, y1 - y0 + 6, ['#ef5a5a', '#ffd04a', '#ef5a5a']);
      const zy = Math.round(L.zone); P.r(x0 + 1, zy, 12, ZH, '#3b2433'); P.r(x0 + 2, zy + 1, 10, ZH - 2, L.phase === 'fail' ? '#8a8a8a' : '#6cc24a'); P.hl(x0 + 2, zy + 1, 10, '#a8e888'); P.r(x0 + 2, Math.round(L.zone + ZH / 2) - 3, 10, 7, L.phase === 'fail' ? '#9a9a9a' : '#4fae3a'); P.hl(x0 + 2, Math.round(L.zone + ZH / 2), 10, '#ffe066');
      const cy = Math.round(L.cur);
      const inZ = L.cur >= L.zone - 1 && L.cur <= L.zone + ZH + 1;
      const inPerf = Math.abs(L.cur - (L.zone + ZH / 2)) <= 3;
      const curCol = !L.ai && L.phase === 'aim' ? (inPerf ? '#ffe066' : inZ ? '#aef898' : '#ffffff') : '#ffffff';
      if (L.ai) { P.r(x0 + 15, cy - 2, 6, 5, '#3b2433'); P.r(x0 + 15, cy - 1, 5, 3, curCol); P.p(x0 + 21, cy, '#3b2433'); } else { P.r(x0 - 6, cy - 2, 6, 5, '#3b2433'); P.r(x0 - 5, cy - 1, 5, 3, curCol); P.p(x0 - 7, cy, '#3b2433'); }
    }
    function bar(P, cx, y, span) {
      const half = Math.max(30, span / 2 + 16); P.r(Math.round(cx - half), Math.round(y) - 1, Math.round(half * 2), 3, '#3b2433'); P.hl(Math.round(cx - half) + 1, Math.round(y), Math.round(half * 2) - 2, '#c8ccd8');
      for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const px = Math.round(cx + sd * (half - 4 - k * 5)) - 2, h = 18 - k * 2; P.r(px, Math.round(y - h / 2), 5, h, '#3b2433'); P.r(px + 1, Math.round(y - h / 2) + 1, 3, h - 2, ['#e8453c', '#3f86d8'][k]); }
    }
    return g;
  }

  // ---- 4) «Ключики» vs Жучок (Round 7 #2b): memory pairs. 18 keyring tags lie face down (9 pairs). Open two: a pair is yours and you go
  // again; no pair → both flip back and it is the other one's turn. First to 5 pairs wins (9 pairs → never a draw).
  // puzzle: the board model B is the single source of truth, the view only reads it; input is locked while two tags are open.
  // game-ai: Жучок is a small FSM (think → go → flip → think2 → go → flip → wait) — the decision layer picks a tag, the motion layer
  // flies him to the board and walks him from tag to tag; he remembers a tag he has seen with a probability that grows with the stage.
  const KCOL = 6, KTW = 24, KTH = 32, KGX = 4, KGY = 6, KX0 = 8, KY0 = 74, KREST = [146, 250];
  const KICONS = ['keyG', 'keyS', 'banana', 'coin', 'home', 'heart', 'star', 'sprout', 'lock'], KMEM = [0.35, 0.48, 0.6, 0.7, 0.8];
  function keyIcon(gold) { return once(gold ? 'keyG' : 'keyS', () => MONKEY.sprite(12, 12, (a) => { const m = gold ? a.mat('gold', '#f2bf33') : a.mat('lockS', '#a7adb8'); a.ell(3.4, 5.6, 3.1, 3.1, MONKEY.K.IT, m); a.box(5.8, 4.8, 11.6, 6.6, MONKEY.K.IT, m); a.box(8.2, 6.2, 9.6, 9.2, MONKEY.K.IT, m); a.box(10.3, 6.2, 11.6, 8.4, MONKEY.K.IT, m); },
    (d) => { d.px(3, 5, '#3b2433'); d.px(3, 6, '#3b2433'); d.px(4, 5, '#3b2433'); d.px(4, 6, '#3b2433'); d.px(2, 3, gold ? '#fff6c0' : '#ffffff'); d.px(7, 5, gold ? '#fff6c0' : '#ffffff'); })); }
  function keyArt(ic) { return ic === 'keyG' ? keyIcon(true) : ic === 'keyS' ? keyIcon(false) : ic === 'banana' ? ART.food('banana') : ART.icon(ic); }
  function bgKeys(dy = 0, ch = RH) { return once('bgKeys_' + dy + '_' + ch, () => tile(RW, ch, (P, x) => {
    const flY = 210 + dy;
    ROOMS.vgrad(P, 0, 0, RW, flY, ['#d8bf9c', '#e6d1b4', '#ecdcc2']); for (let k = 0; k < 40; k++) P.p(Math.floor(PX.hash(k, 3, 7) * RW), 50 + dy + Math.floor(PX.hash(k, 4, 7) * 150), '#d4bc98');
    // Hallway wainscoting panel trim
    P.r(0, 166 + dy, RW, flY - (166 + dy) - 4, '#c8aa82'); P.hl(0, 166 + dy, RW, '#b49266'); P.hl(0, 167 + dy, RW, '#f0dfc4');
    for (let px = 6; px < RW - 16; px += 34) { P.r(px, 173 + dy, 28, Math.max(10, flY - (173 + dy) - 10), '#bfa076'); P.hl(px + 1, 174 + dy, 26, '#d8be98'); }
    P.r(0, flY - 4, RW, 4, '#8a5a32'); P.hl(0, flY - 4, RW, '#b07a46'); P.r(0, flY, RW, ch - flY, '#b88a58');
    for (let y = flY + 8; y < ch; y += 9) P.hl(0, y, RW, '#a07444');
    const planks = Math.max(1, Math.floor((ch - flY) / 9));
    for (let k = 0; k < 24; k++) P.vl((k * 37 + (k % 3) * 11) % RW, flY + (k % planks) * 9 + 1, 8, '#a07444');
    // the felt mat under the tags (the hall key-rack wood frames it + stitched inner border + corner brass tacks)
    P.rbox(3, 66 + dy, RW - 6, 128, ['#3b2433', '#5a3418', '#7a4a26', '#a06a3c']); P.rbox(6, 69 + dy, RW - 12, 122, ['#2a3a2a', '#2e5a3a', '#3a7048', '#4a8458']);
    for (let k = 0; k < 60; k++) P.p(8 + Math.floor(PX.hash(k, 5, 9) * (RW - 16)), 71 + dy + Math.floor(PX.hash(k, 6, 9) * 118), '#35663f');
    for (let sx = 9; sx < RW - 9; sx += 4) { P.p(sx, 71 + dy, '#5a9a66'); P.p(sx, 188 + dy, '#5a9a66'); }
    for (const [tx0, ty0] of [[5, 68 + dy], [RW - 6, 68 + dy], [5, 191 + dy], [RW - 6, 191 + dy]]) P.p(tx0, ty0, '#f0cc58');
    // the hall key rack above the mat: a plank, three brass hooks; the middle one — Жучок's, with his gold chain hanging empty
    P.shadow(90, 46 + dy, 36, 2, 0.16); P.rbox(56, 36 + dy, 68, 8, ['#3b2433', '#5a3418', '#8a5a32', '#b07a46']); for (const hx of [70, 90, 110]) { P.r(hx - 1, 44 + dy, 3, 6, '#3b2433'); P.r(hx, 44 + dy, 1, 5, '#e8c860'); P.p(hx + 1, 49 + dy, '#3b2433'); P.p(hx + 1, 48 + dy, '#e8c860'); }
    for (let k = 0; k < 4; k++) P.p(90 + (k % 2), 50 + dy + k * 2, k % 2 ? '#c8962a' : '#ffd23a');
  })); }
  function DuelKeys() {
    let B, turn, phase, open, resT, sg, memP, mem, ai, pop, cur, curOn, idleT, lastWho, spM = mkSpring();
    const keysH = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const keysDy = () => { const ch = keysH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const cell = (i) => [KX0 + (i % KCOL) * (KTW + KGX), KY0 + keysDy() + Math.floor(i / KCOL) * (KTH + KGY), KTW, KTH];
    const ctr = (i) => { const c = cell(i); return [c[0] + c[2] / 2, c[1] + c[3] / 2]; };
    const free = (i) => !B[i].owner && !B[i].up;
    const g = {
      snapY: 70,
      init() {
        sg = api.duel ? api.duel.stage : 0; memP = KMEM[sg];
        const ic = []; for (const k of KICONS) ic.push(k, k); for (let i = ic.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ic[i], ic[j]] = [ic[j], ic[i]]; }
        B = ic.map((icon) => ({ icon, up: false, owner: null, flip: 0, pop: 0, miss: 0 })); turn = 'me'; phase = 'pick'; open = []; resT = 0; mem = {}; pop = 0; cur = 0; curOn = false; idleT = 0; lastWho = null; spM = mkSpring();
        const dy = keysDy();
        ai = { st: 'rest', x: KREST[0], y: KREST[1] + dy, tx: KREST[0], ty: KREST[1] + dy, t: 0, pick: -1, face: 0, fly: false, hop: 0 };
      },
      demo() { const j = B.findIndex((b, k) => k > 0 && b.icon === B[0].icon); for (const i of [0, j]) { B[i].up = true; B[i].owner = 'me'; B[i].flip = 1; } const m = B.findIndex((b, k) => free(k)); B[m].up = true; B[m].flip = 1; const c = cell(m); ai.x = c[0] + c[2] / 2 + 3; ai.y = c[1] + c[3] + 2; ai.st = 'look'; },
      update(dt) {
        for (const b of B) { const to = b.up ? 1 : 0; b.flip += (to - b.flip) * (1 - Math.exp(-14 * dt)); if (Math.abs(to - b.flip) < 0.01) b.flip = to; if (b.pop > 0) b.pop -= dt; if (b.miss > 0) b.miss = Math.max(0, b.miss - dt); }
        gSpring(spM, 1, 1, 0, dt);
        if (pop > 0) pop -= dt; if (ai.face > 0) ai.face -= dt;
        if (phase === 'res') { resT -= dt; if (resT <= 0) resolve(); }
        else if (turn === 'me' && !api.over_) { idleT += dt; if (idleT > 7) { idleT = 0; tip('Открой две карточки — найди одинаковые!'); } }
        stepAI(dt);
      },
      render(ctx, P) {
        const ch = keysH(), dy = keysDy(), matB = 200 + dy;
        ctx.drawImage(bgKeys(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 128 + dy, 76, 58, '#fff2c4', 0.24, { core: 0.22, bounce: [90, 224 + dy, 68, 22, 0.14, '#ffe8b0'] });
        const over = api.over_, d = api.duel || {};
        for (let i = 0; i < B.length; i++) {
          drawTag(ctx, P, i);
          if (B[i].pop > 0) {
            const c = cell(i);
            ctx.globalAlpha = Math.min(0.65, B[i].pop);
            P.r(c[0] + 1, c[1] + 1, c[2] - 2, 2, '#fff8c0');
            ctx.globalAlpha = 1;
          }
        }
        if (curOn && turn === 'me' && phase === 'pick' && !over) { const c = cell(cur); ctx.globalAlpha = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(gT * 8)); P.r(c[0] - 2, c[1] - 2, c[2] + 4, 1, '#ffe066'); P.r(c[0] - 2, c[1] + c[3] + 1, c[2] + 4, 1, '#ffe066'); P.r(c[0] - 2, c[1] - 2, 1, c[3] + 4, '#ffe066'); P.r(c[0] + c[2] + 1, c[1] - 2, 1, c[3] + 4, '#ffe066'); ctx.globalAlpha = 1; }
        // turn marker: a bouncing arrow over whoever plays now
        if (!over && (turn === 'me' || ai.y > matB)) { const me = turn === 'me', ax = me ? 46 : Math.round(ai.x), ay = me ? 214 + dy : Math.round(ai.y) - 30; /* on the board his walk shows the turn — no arrow over the tags */ const by = ay + Math.round(Math.sin(gT * 5) * 1.4); P.r(ax - 3, by, 7, 2, '#3b2433'); P.r(ax - 2, by + 2, 5, 2, '#3b2433'); P.r(ax - 1, by + 4, 3, 2, '#3b2433'); P.r(ax - 2, by, 5, 1, '#ffd23a'); P.r(ax - 1, by + 2, 3, 1, '#ffd23a'); P.p(ax, by + 4, '#ffd23a'); }
        // Абибян at the table, watching the tags
        const mY = 304 + dy;
        P.shadow(46, mY, 26 * GK(0.78), 5, 0.3);
        const q = mp(0.78, { pose: 'idle' }); q.eyes = { mode: 'open', look: turn === 'me' ? [0, -1] : [1, -1] };
        if (pop > 0 && lastWho === 'me') { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.pose = 'up'; }
        else if (pop > 0 && lastWho === 'meMiss') { q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.pose = 'shrug'; }
        if (over) { if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; } else { q.pose = 'idle'; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; } }
        drawM(ctx, q, 46, mY, spM);
        // Жучок: a shadow on the mat / floor, flaps over long hops, walks on the tags
        const onMat = ai.y < matB, sy = onMat ? ai.y + 1 : KREST[1] + dy + 1; P.shadow(Math.round(ai.x), Math.round(sy), 6, 1.5, ai.fly ? 0.12 : 0.24);
        let pose = ai.fly ? 'fly' : ai.st === 'go' ? 'walk' : ai.face > 0 ? (lastWho === 'fr' ? 'happy' : 'look') : ai.st === 'think' || ai.st === 'think2' ? 'look' : 'idle';
        if (over) pose = d.win ? 'look' : 'happy';
        const e = FART.sprite('zhuk', { pose, f: Math.floor(gT * (ai.fly ? 14 : 6)) & 3, wing: ai.fly ? Math.floor(gT * 20) % 4 : 0, eyes: (!ai.fly && (gT % 3.4) > 3.25) ? 'half' : 'open', look: ai.st === 'think' || ai.st === 'think2' ? [Math.sin(gT * 3) > 0 ? 1 : -1, 0] : null });
        const hy = ai.fly ? -6 - Math.round(Math.sin(gT * 9) * 1.5) : -Math.round(ai.hop);
        ctx.drawImage(e.cv, Math.round(ai.x - e.ox), Math.round(ai.y - e.oy + hy));
      },
      down(x, y) {
        if (turn !== 'me' || phase !== 'pick' || api.over_) return;
        for (let i = 0; i < B.length; i++) { const c = cell(i); if (x >= c[0] - 1 && x < c[0] + c[2] + 1 && y >= c[1] - 2 && y < c[1] + c[3] + 2) { flipI(i, 'me'); return; } }
      },
      key(k, dn) {
        if (!dn || turn !== 'me' || phase !== 'pick') return;
        const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -KCOL, ArrowDown: KCOL }[k];
        if (mv) { if (curOn) cur = (cur + mv + B.length) % B.length; curOn = true; snd('tab'); return; }
        if (k === 'Space' || k === 'Enter') { if (!curOn) { curOn = true; return; } flipI(cur, 'me'); }
      },
      cell, get board() { return B; }, get turn() { return turn; }, get phase() { return phase; }, get ai() { return ai; }, get memP() { return memP; },
    };
    function flipI(i, who) {
      if (!B[i] || !free(i) || open.length >= 2) return false;
      B[i].up = true; open.push(i); idleT = 0; tip(null); snd('flip');
      if (rng() < memP) mem[i] = B[i].icon; // whoever opened it, Жучок may remember what he saw
      if (open.length === 2) { phase = 'res'; resT = B[open[0]].icon === B[open[1]].icon ? 0.55 : 0.95; }
      return true;
    }
    function resolve() {
      const [a, b] = open; open = []; phase = 'pick';
      if (B[a].icon === B[b].icon) {
        B[a].owner = B[b].owner = turn; B[a].pop = B[b].pop = 0.5; delete mem[a]; delete mem[b]; lastWho = turn; pop = 0.8;
        const [x, y] = ctr(a), [x2, y2] = ctr(b);
        for (const [px, py] of [[x, y], [x2, y2]]) { api.stars(px, py, '#ffd23a', 6); api.ring(px, py, 4, 18, '#ffe066', 0.34); }
        if (turn === 'me') { gSquish(spM, 0.86, 1.18); snd('keys'); snd('coin'); flt(x2, y2 - 20, 'Пара! +1'); } else { snd('keys'); snd('chirr'); ai.face = 0.8; }
        api.duelPts(turn, 1); if (turn === 'fr' && !api.over_) { ai.st = 'think'; ai.t = 0.5 + rng() * 0.3; }
      } else {
        B[a].up = B[b].up = false; B[a].miss = B[b].miss = 0.45; snd('nope'); lastWho = turn === 'me' ? 'meMiss' : 'frMiss'; pop = 0.6; if (turn === 'fr') ai.face = 0.6;
        turn = turn === 'me' ? 'fr' : 'me';
        if (turn === 'fr') { ai.st = 'think'; ai.t = 0.6 + rng() * 0.4; msg('Ход Жучка…'); } else { ai.st = 'home'; setT(KREST[0], KREST[1] + keysDy()); msg('Твой ход!'); }
      }
    }
    // decision layer: a remembered pair first, else an unseen tag; for the 2nd tag — the twin he remembers, else another unseen one
    function choose(first) {
      const o = B.map((b, i) => i).filter((i) => free(i) && i !== first);
      if (first < 0) { const by = {}; for (const i of o) if (mem[i] !== undefined) (by[mem[i]] = by[mem[i]] || []).push(i); const pr = Object.values(by).find((q) => q.length >= 2); if (pr) return pr[0]; }
      else { const j = o.find((i) => mem[i] === B[first].icon); if (j !== undefined) return j; }
      const u = o.filter((i) => mem[i] === undefined), L = u.length ? u : o; return L[Math.floor(rng() * L.length)];
    }
    function setT(x, y) { const matB = 200 + keysDy(); ai.tx = x; ai.ty = y; ai.fly = Math.hypot(x - ai.x, y - ai.y) > 46 || ai.y > matB || y > matB; }
    // motion layer + FSM (one state at a time, transitions inside the states)
    function stepAI(dt) {
      if (ai.hop > 0) ai.hop = Math.max(0, ai.hop - dt * 20);
      const moving = ai.st === 'go' || ai.st === 'home';
      if (moving) { const dx = ai.tx - ai.x, dy = ai.ty - ai.y, dd = Math.hypot(dx, dy), sp = ai.fly ? 150 : 80, stp = Math.min(dd, sp * dt * Math.min(1, 0.35 + dd / 24));
        if (dd > 0.5) { ai.x += dx / dd * stp; ai.y += dy / dd * stp; if (!ai.fly) ai.hop = Math.abs(Math.sin(gT * 18)) * 2; } else { ai.x = ai.tx; ai.y = ai.ty; ai.fly = false; ai.st = ai.st === 'go' ? 'flip' : 'rest'; ai.t = 0.18; } }
      if (api.over_ || turn !== 'fr') return;
      if (ai.st === 'think' || ai.st === 'think2') { ai.t -= dt; if (ai.t <= 0) { ai.pick = choose(ai.st === 'think2' ? open[0] : -1); const c = cell(ai.pick); setT(c[0] + c[2] / 2 + 3, c[1] + c[3] + 2); ai.st = 'go'; /* he stands at the tag's lower edge and reaches up: its picture stays visible */ } }
      else if (ai.st === 'flip') { ai.t -= dt; if (ai.t <= 0) { flipI(ai.pick, 'fr'); ai.hop = 3; if (open.length === 1) { ai.st = 'think2'; ai.t = 0.35 + rng() * 0.35; } else ai.st = 'wait'; } }
    }
    function drawTag(ctx, P, i) {
      const b = B[i], [x, y, w, h] = cell(i), f = b.flip, cVal = Math.cos(f * Math.PI), sx = Math.abs(cVal), face = f > 0.5, cx = x + w / 2;
      const edgeW = sx < 0.3 ? Math.round((1 - sx / 0.3) * 2) : 0;
      const ww = Math.max(2, Math.round(w * sx)), shk = b.miss > 0 ? Math.round(Math.sin(b.miss * 55) * 1.5) : 0, xx = Math.round(cx - ww / 2) + shk, lift = b.pop > 0 ? -Math.round(Math.sin((0.5 - b.pop) / 0.5 * Math.PI) * 4) : (sx < 0.85 && sx > 0.05 ? -2 : 0), yy = y + lift;
      P.r(xx + 1, y + h, ww - 1, 1, 'rgba(20,10,20,0.35)');
      if (edgeW > 0) P.r(cVal >= 0 ? xx + ww : xx - edgeW, yy + 1, edgeW, h - 2, '#5a2e14');
      if (!face) { // the back: a brass-rimmed leather tag with a little key hole
        const bRim = b.miss > 0 ? ['#3b2433', '#b83232', '#ef5a5a', '#ffa8a8'] : ['#3b2433', '#6e3a1c', '#9a5428', '#c07a40'];
        P.rbox(xx, yy, ww, h, bRim);
        if (ww > 10) { P.r(cx + shk - 3, yy + 3, 6, 3, '#3b2433'); P.r(cx + shk - 2, yy + 4, 4, 1, '#e8c860'); P.circ(cx + shk, yy + h / 2, 3.5, '#5a2e14'); P.circ(cx + shk, yy + h / 2, 2.2, '#3b2433'); P.r(cx + shk - 1, yy + h / 2, 2, 5, '#3b2433'); P.p(cx + shk - 2, yy + h / 2 - 2, '#c07a40'); for (const [px, py] of [[4, 10], [w - 5, 10], [4, h - 5], [w - 5, h - 5]]) P.p(xx + px * sx, yy + py, '#e8c860'); }
      } else {
        const own = b.owner, rim = b.miss > 0 ? ['#3b2433', '#b83232', '#ef5a5a', '#ffa8a8'] : own === 'me' ? ['#3b2433', '#c8962a', '#ffd23a', '#fff0a0'] : own === 'fr' ? ['#3b2433', '#7a5430', '#cca06a', '#f0d4a4'] : ['#3b2433', '#b89e78', '#e8d4b2', '#faecd2'];
        P.rbox(xx, yy, ww, h, rim); P.r(xx + 2, yy + 2, ww - 4, h - 4, own === 'me' ? '#fff3c8' : '#f5e8ce'); if (ww > 4) P.hl(xx + 3, yy + 2, ww - 6, own === 'me' ? '#fffbe6' : '#faecd2');
        const avail = ww - 8;
        if (avail >= 4) { const im = keyArt(b.icon), cw = Math.min(im.width, avail), sx0 = Math.floor((im.width - cw) / 2); ctx.drawImage(im, sx0, 0, cw, im.height, Math.round(cx + shk - cw / 2), Math.round(yy + 11 - im.height / 2), cw, im.height); }
        if (own && ww > 12) { const c = own === 'me' ? '#e8a020' : '#8a6238'; P.r(cx + shk - 3, yy + h - 7, 6, 3, c); P.hl(cx + shk - 2, yy + h - 7, 4, own === 'me' ? '#ffe066' : '#d8ae74'); } // a little ribbon: whose pair it is
      }
    }
    return g;
  }

  // =====================================================================
  // 6) Банановая башня (Round 6 E, the powerful computer) — a tower crane carries banana crates; tap → the crate drops onto the tower,
  // whatever hangs over the edge is sawn off (the next crate is that narrow); a perfect drop keeps the width (+2 back) and every 3rd in a
  // row gives a coin; a full miss costs a heart. Each level = a storey: a concrete slab goes on top and the width is full again.
  // He rides the crane trolley on top of the jib and pulls the lever.
  // =====================================================================
  const SCH = 13, SBW = 60, SGND = 300, STOP = 236, SBEAM = 80, SHANG = 106;
  function bgStack(ch = RH) { return once('bgStack_' + ch, () => tile(RW, ch, (P) => {
    ROOMS.vgrad(P, 0, 0, RW, ch, ['#5aa8e8', '#8cc8f0', '#c4e4f8', '#f4ead0']);
    for (let k = 0; k < 4; k++) ROOMS.cloud(P, 14 + k * 46, 30 + (k % 2) * 26 + k * 8, 0.6 + (k % 3) * 0.15);
  })); }
  function cityStack() { return once('cityStack', () => tile(RW, 70, (P) => {
    for (let k = 0; k < 9; k++) { const w = 14 + Math.floor(PX.hash(k, 1, 9) * 12), h = 22 + Math.floor(PX.hash(k, 2, 9) * 40), x = k * 21 - 4; P.r(x, 70 - h, w, h, '#9ab0c8'); P.r(x, 70 - h, w, 1, '#b4c8dc');
      for (let yy = 70 - h + 4; yy < 66; yy += 6) for (let xx = x + 3; xx < x + w - 2; xx += 5) P.r(xx, yy, 2, 3, PX.hash(xx, yy, 4) > 0.6 ? '#f4e8a8' : '#7a90a8'); }
  })); }
  function crate(ctx, P, x, y, w, tilt, chOvr) { // a wooden banana crate, w × SCH; integer-pixel shear/tumble (zero ctx.rotate mixels)
    if (w < 1) return; x = Math.round(x); y = Math.round(y); w = Math.round(w);
    const H = Math.max(6, Math.round(chOvr || SCH));
    if (tilt && Math.abs(tilt) > 0.7) { // falling sawn-off chip tumble
      const fr = Math.floor(Math.abs(tilt) * 2) & 3;
      if (fr === 1 || fr === 3) {
        const cw = Math.max(3, Math.min(H, w)), ch0 = Math.max(4, Math.min(12, w));
        P.r(x, y, cw, ch0, '#3b2433');
        if (cw > 2 && ch0 > 2) P.r(x + 1, y + 1, cw - 2, ch0 - 2, fr === 1 ? '#c8893a' : '#a86a28');
        return;
      }
    }
    const sh = tilt ? Math.max(-2, Math.min(2, Math.round(tilt * 7))) : 0;
    if (!sh) {
      P.r(x, y, w, H, '#3b2433'); if (w > 2) { P.r(x + 1, y + 1, w - 2, H - 2, '#c8893a'); P.r(x + 1, y + Math.min(6, H - 3), w - 2, 1, '#a86a28'); P.r(x + 1, y + 1, w - 2, 1, '#e0a858'); }
      for (let k = x + 3; k < x + w - 3; k += 7) { P.p(k, y + 2, '#ffd23a'); P.p(k + 1, y + 2, '#ffd23a'); P.p(k + 2, y + 3, '#e8b820'); }
      for (let k = x + 9; k < x + w - 4; k += 14) P.r(k, y + 2, 1, H - 4, '#a86a28');
      if (w > 22 && H >= 11) { const c = Math.round(x + w / 2), ly = y + Math.round(H * 0.62); P.r(c - 3, ly, 6, 3, '#f4e6c8'); P.p(c - 1, ly + 1, '#ffd23a'); P.p(c, ly + 1, '#ffd23a'); }
      return;
    }
    for (let r = 0; r < H; r++) {
      const dx = Math.round(((r / (H - 1)) - 0.5) * sh), rx = x + dx, ry = y + r;
      P.r(rx, ry, w, 1, '#3b2433');
      if (r > 0 && r < H - 1 && w > 2) {
        P.r(rx + 1, ry, w - 2, 1, r === 1 ? '#e0a858' : r === 6 ? '#a86a28' : '#c8893a');
        if (r >= 2 && r <= H - 3) for (let k = rx + 9; k < rx + w - 4; k += 14) P.p(k, ry, '#a86a28');
        if (r === 2) for (let k = rx + 3; k < rx + w - 3; k += 7) { P.p(k, ry, '#ffd23a'); P.p(k + 1, ry, '#ffd23a'); }
        if (r === 3) for (let k = rx + 3; k < rx + w - 3; k += 7) P.p(k + 2, ry, '#e8b820');
        if (w > 22 && r >= 8 && r <= 10) {
          const c = Math.round(rx + w / 2);
          P.r(c - 3, ry, 6, 1, '#f4e6c8');
          if (r === 9) { P.p(c - 1, ry, '#ffd23a'); P.p(c, ry, '#ffd23a'); }
        }
      }
    }
  }
  function Stack() {
    let tower, top, w, hx, dir, v, phase, pt, fall, chips, cam, placed, need, perf, streak, mood, moodT, landSq = mkSpring(), swing = 0, swingV = 0, prevVx = 0, sawCut = null;
    const tall = !quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const sgnd = tall ? cv.height - 24 : SGND;
    const bY = tall ? 114 : 86, hY = bY + 26, stopY = tall ? sgnd - 72 : STOP;
    const hookPos = () => { const tx = Math.round(hx), cLen = hY - bY - 10; return { tx, swX: Math.round(tx + Math.sin(swing) * cLen), swY: Math.round(bY + 8 + Math.cos(swing) * cLen) }; };
    const g = {
      snapY: 150,
      cheepsAnchor() { const hp = hookPos(); return { x: hp.swX, y: bY + 8 }; },
      cheepsApply(ev) {
        if (phase === 'aim') {
          swingV += ((ev && ev.side) || 1) * 1.35;
          api.stars(hookPos().swX, bY + 8, '#d8ff72', 3);
        }
        return { pawTarget: { x: hookPos().swX, y: bY + 8 } };
      },
      init(L) { tower = []; top = { x: 90 - SBW / 2, w: SBW, y: sgnd }; chips = []; cam = 0; streak = 0; landSq = mkSpring(); swing = 0; swingV = 0; prevVx = 0; sawCut = null; setup(L); },
      onLevel(L) { // the storey is done: a concrete slab on top, full width again
        const sx = 90 - SBW / 2 - 2; tower.push({ x: sx, w: SBW + 4, y: top.y - 4, slab: 1 }); top = { x: 90 - SBW / 2, w: SBW, y: top.y - 4 }; setup(L); flt(90, 150, 'Этаж готов!'); snd('clank');
      },
      demo() { for (let i = 0; i < 6; i++) { const x = top.x + (i % 3 - 1) * 3, ov = top.w - 3 * (i % 2); tower.push({ x, w: ov, y: top.y - SCH }); top = { x, w: ov, y: top.y - SCH }; } w = top.w; cam = Math.max(0, stopY - top.y); },
      update(dt) {
        cam += (Math.max(0, stopY - top.y) - cam) * (1 - Math.exp(-5 * dt));
        gSpring(landSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (sawCut) { sawCut.t -= dt; if (sawCut.t <= 0) sawCut = null; }
        for (const c of chips) { c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; } chips = chips.filter((c) => c.y + cam < 460);
        if (phase === 'aim') {
          const prevDir = dir;
          const sBoost = (!quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.boostOn());
          hx += dir * v * (sBoost ? 1.18 : 1) * dt;
          if (sBoost) swingV += Math.sin(gT * 10) * 0.45 * dt;
          const lo = Math.max(18, w / 2 + 4), hi = Math.min(RW - 18, RW - w / 2 - 4);
          if (hx < lo) { hx = lo + (lo - hx); dir = 1; }
          if (hx > hi) { hx = hi - (hx - hi); dir = -1; }
          if (dir !== prevDir) swingV -= (dir * v - prevVx) * 0.0018;
          prevVx = dir * v;
        }
        let sRem = Math.min(dt, 0.05), sK = phase === 'aim' ? 36 : 42, sD = phase === 'aim' ? 3.6 : 5, sLim = phase === 'aim' ? 0.26 : 0.2;
        while (sRem > 0) {
          const h = Math.min(sRem, 1 / 60);
          swingV += (-sK * swing - sD * swingV) * h;
          swing = Math.max(-sLim, Math.min(sLim, swing + swingV * h));
          sRem -= h;
        }
        if (phase !== 'aim') {
          if (phase === 'drop') {
            let fRem = Math.min(dt, 0.1);
            while (fRem > 0) {
              const h = Math.min(fRem, 1 / 120); fRem -= h;
              fall.vy += 900 * h; fall.y += fall.vy * h;
              if (fall.miss && fall.hurtDone) fall.rot = (fall.rot || 0) + (fall.vr || 2.5) * h;
              if (!fall.miss && fall.y + SCH >= top.y) { land(); break; }
              else if (fall.miss && !fall.hurtDone && fall.y + SCH >= top.y) {
                fall.hurtDone = true; mood = 'miss'; moodT = 0.9; streak = 0; snd('crate');
                if (tower.length === 0) api.dust(fall.x + fall.w / 2, sgnd + cam, '#a88a64', 5);
                api.hurt();
              } else if (fall.miss && fall.y + cam > sgnd + 30) { phase = 'wait'; pt = 0; break; }
            }
          } else if (phase === 'wait') { pt += dt; if (pt > 0.35 && !api.over_) { phase = 'aim'; hx = dir > 0 ? Math.max(18, w / 2 + 4) : Math.min(RW - 18, RW - w / 2 - 4); } }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        ctx.drawImage(bgStack(ch), 0, 0);
        mgDiffuse(ctx, 140, 46, 46, 36, '#fff6d0', 0.22, { core: 0.35 });
        drawSunRays(ctx, ch, gT, '#fff4cc', 0.12);
        const cy = Math.round(sgnd - 64 + cam * 0.35);
        ctx.drawImage(cityStack(), 0, cy);
        const gy = Math.round(sgnd + cam);
        if (gy > cy + 70) P.r(0, cy + 70, RW, Math.min(ch, gy) - (cy + 70), '#9ab0c8');
        if (gy < ch) { P.r(0, gy, RW, ch - gy, '#8a6a48'); P.r(0, gy, RW, 2, '#6a4a30'); for (let k = 0; k < 30; k++) P.p(Math.floor(PX.hash(k, 3, 5) * RW), gy + 3 + Math.floor(PX.hash(k, 4, 5) * Math.max(16, ch - gy)), '#a88a64');
          P.r(90 - SBW / 2 - 6, gy - 3, SBW + 12, 4, '#3b2433'); P.r(90 - SBW / 2 - 5, gy - 2, SBW + 10, 2, '#a8aeb8'); } // the foundation
        for (let bi = 0; bi < tower.length; bi++) {
          const b = tower[bi], y = b.y + cam; if (y > ch || y < -SCH) continue;
          if (b.slab) { P.r(Math.round(b.x), Math.round(y), b.w, 4, '#3b2433'); P.r(Math.round(b.x) + 1, Math.round(y) + 1, b.w - 2, 2, '#b4bac4'); }
          else if (bi === tower.length - 1 && (Math.abs(landSq.sx - 1) > 0.01 || Math.abs(landSq.sy - 1) > 0.01)) {
            const dw = Math.round((landSq.sx - 1) * 10), dh = clamp(Math.round((landSq.sy - 1) * 10), -2, 1);
            crate(ctx, P, b.x - Math.round(dw / 2), y - dh, Math.max(4, b.w + dw), 0, Math.max(6, SCH + dh));
          } else crate(ctx, P, b.x, y, b.w);
        }
        for (const c of chips) crate(ctx, P, c.x, c.y + cam, c.w, c.rot);
        // the crane: a lattice jib at bY across the screen, the trolley at hx, the rope and the hook
        P.r(0, bY - 4, RW, 9, '#3b2433'); P.r(0, bY - 3, RW, 2, '#ffc22a'); P.r(0, bY + 2, RW, 2, '#ffc22a');
        for (let x = 0; x < RW; x += 8) { P.line(x, bY - 1, x + 4, bY + 1, '#e8a810'); P.line(x + 4, bY + 1, x + 8, bY - 1, '#e8a810'); }
        const { tx, swX, swY } = hookPos(); P.r(tx - 7, bY + 4, 14, 4, '#3b2433'); P.r(tx - 6, bY + 5, 12, 2, '#5a6270');
        if (phase === 'aim') {
          P.line(tx, bY + 8, swX, swY, '#3b3742'); P.r(swX - 2, swY - 1, 5, 3, '#3b2433');
          if (!quiet && Math.abs((swX - w / 2) - top.x) <= perf) {
            ctx.globalAlpha = 0.35;
            for (let gy0 = swY + SCH + 2; gy0 < Math.round(top.y + cam) - 2; gy0 += 4) P.p(swX, gy0, '#ffe880');
            ctx.globalAlpha = 1;
          }
          crate(ctx, P, swX - w / 2, swY + 2, w, swing * 0.7);
        }
        else { P.vl(tx, bY + 8, hY - bY - 14, '#3b3742'); P.r(tx - 2, hY - 7, 5, 3, '#3b2433'); }
        if (sawCut) {
          const sx = Math.round(sawCut.x), sy = Math.round(sawCut.y + cam), a = Math.min(1, sawCut.t / 0.24);
          ctx.globalAlpha = a * 0.72; P.r(sx - 1, sy - 3, 3, SCH + 6, '#ffd23a');
          ctx.globalAlpha = a; P.r(sx, sy - 4, 1, SCH + 8, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (phase === 'drop' && fall) crate(ctx, P, fall.x, fall.y + cam, fall.w, fall.miss && fall.hurtDone ? fall.rot : 0);
        // Абибян on the trolley, legs tucked, one hand on the lever
        const p = mp(0.5, { legs: 'tuck', pose: 'idle' }); p.eyes = { mode: 'open', look: [0, 1] };
        if (moodT > 0 && mood === 'perfect') { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
        else if (moodT > 0 && mood === 'cut') { p.eyes = { mode: 'wide', look: [0, 1], brow: 'up' }; p.mouth = 'o'; p.open = 0.67; p.ear = -1; }
        else if (moodT > 0 && mood === 'miss') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
        else if (phase === 'aim') { p.armR = [14, -34]; }
        if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        drawM(ctx, p, tx, bY - 3);
        // storey counter on the left (kept cleanly below #ghud on iPhone 17)
        const pipY = ch > RH ? 51 : 20;
        for (let i = 0; i < need; i++) { const x = 6 + (i % 12) * 7, y = pipY + Math.floor(i / 12) * 7; P.r(x, y, 5, 5, '#3b2433'); P.r(x + 1, y + 1, 3, 3, i < placed ? '#ffd23a' : '#6a7484'); }
      },
      down() { if (phase !== 'aim') return; phase = 'drop'; const { swX, swY } = hookPos();
        fall = { x: swX - w / 2, y: (swY + 2) - cam, w, vy: 0, miss: false, hurtDone: false, rot: 0, vr: 0 };
        const ov = Math.min(fall.x + w, top.x + top.w) - Math.max(fall.x, top.x);
        if (ov <= 0) { fall.miss = true; fall.vr = (fall.x + w / 2 < top.x + top.w / 2) ? -3.2 : 3.2; }
        snd('whoosh'); },
      key(k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'ArrowDown')) g.down(); },
      // test hooks
      st: () => ({ phase, hx, swX: hookPos().swX, fallX: fall ? fall.x : null, w, top: Object.assign({}, top), placed, need, cam, chips: chips.length, streak, n: tower.length, v, perf }),
      dropAt(x) { if (phase !== 'aim') return false; swing = 0; swingV = 0; hx = clamp(x, Math.max(18, w / 2 + 4), Math.min(RW - 18, RW - w / 2 - 4)); g.down(); return true; },
    };
    function setup(L) { const e = easeOf('stack'); w = SBW; placed = 0; need = Math.min(12, 6 + Math.floor(L / 2)); v = Math.min(150, 45 + 8 * L) * (1 - e * 0.75); perf = Math.max(1, 3 - Math.floor(L / 4)) + (e >= 0.04 ? 1 : 0); phase = 'aim'; dir = 1; hx = w / 2 + 4; pt = 0; fall = null; mood = null; moodT = 0; api.prog(0); }
    function land() {
      const x = fall.x, l = Math.max(x, top.x), r = Math.min(x + w, top.x + top.w), y = top.y - SCH;
      if (Math.abs(x - top.x) <= perf) { // perfect: snapped, nothing to saw, a bit of width back
        const nw = Math.min(SBW, top.w + 2), nx = Math.min(top.x, RW - 4 - nw); tower.push({ x: nx, w: nw, y }); top = { x: nx, w: nw, y }; streak++; mood = 'perfect'; moodT = 0.7;
        gSquish(landSq, 1.16, 0.84); api.dust(nx + nw / 2, y + cam + SCH, '#e8dcc0', 5); api.ring(nx + nw / 2, y + cam + SCH / 2, 4, 24, '#ffd23a', 0.36, 0.45);
        api.hitStop(0.038); api.shake(2.8);
        snd('crate'); flt(nx + nw / 2, 150, streak >= 2 ? 'Идеально! x' + streak : 'Идеально!'); if (streak % 3 === 0) api.bonus(1, nx + nw / 2, 140);
        api.stars(nx + nw / 2, y + cam, '#ffd23a', 6);
      } else {
        const nw = r - l; tower.push({ x: l, w: nw, y }); const cx = x < top.x ? x : r, cw = w - nw; // the overhang goes off with the saw
        chips.push({ x: cx, y, w: cw, vx: x < top.x ? -40 : 40, vy: -60, rot: 0, vr: x < top.x ? -3 : 3 });
        const cutX = x < top.x ? l : r, side = x < top.x ? -1 : 1;
        sawCut = { x: cutX, y, t: 0.24 };
        for (let i = 0; i < 4; i++) fx.spawn('spark', cutX, y + cam + rnd(1, SCH - 1), { vx: side * rnd(18, 52), vy: rnd(-50, -18), life: 0.35 });
        for (let i = 0; i < 6; i++) fx.spawn('crumb', cutX, y + cam + rnd(1, SCH - 1), { c: pick(['#c8893a', '#e0a858', '#a86a28', '#f4e6c8']), sz: pick([1, 2]), vx: side * rnd(24, 65), vy: rnd(-70, -18), g: 240, life: rnd(0.32, 0.55) });
        top = { x: l, w: nw, y }; streak = 0; mood = 'cut'; moodT = 0.6;
        gSquish(landSq, 1.12, 0.88); api.dust(l + nw / 2, y + cam + SCH, '#d8c8a8', 4); api.hitStop(0.03); api.shake(2.5);
        snd('crate'); laterSfx(60, 'saw');
      }
      w = top.w; placed++; api.prog(placed / need); phase = 'wait'; pt = 0; fall = null;
      if (placed >= need) api.levelUp();
    }
    return g;
  }

  // =====================================================================
  // 7) Супер Абибян (Round 7 #6, Nintendo Switch 2) — a one-button auto-runner. He runs right by himself; press = jump, hold = higher
  // (gravity is lighter while held and rising, a release cuts the rise), a press just before landing is buffered. Pipes: the short one
  // needs a medium hold, the tall one a long hold (a tap clears neither); pits up to a full jump wide; angry mushrooms walk at him — land
  // on one to squash it (bounce; a 2nd in the same air = +1); bees fly just over his head (any jump into one hurts); «?» blocks: bonk one
  // from below = +1. The flag at the end: the higher he grabs it, the more (+2 / +1); then «Уровень N». 3 hearts: pipe sides, mushrooms,
  // bees and pits take one (a pit drops him back in after it). Pays ×3 per level (DATA.GAMES.pay).
  // =====================================================================
  const SU = { GY: 250, MS: 0.34, MW: 12, MH: 26, JV: 250, GH: 500, G: 1100, CUT: 90, VMAX: 420, PW: 18, SHORT: 14, TALL: 30, PIT_MAX: 48, BEE_Y: 42, BEE_LOW: 37, BLOCK: 44, EW: 12, EH: 11 };
  const suV = (L) => 82 + 16 * Math.sqrt(Math.max(0, L - 1));
  function suGen(L, seed) { // harder & tighter layout (bees + pairs from L1, taller pipes, faster pacing)
    const r = mul(mix(seed * 7919 + L * 104729)), v = suV(L), len = 1480 + 140 * Math.min(L, 10), obs = [], blocks = [];
    const pickW = (a) => { let s = 0; for (const q of a) s += q[1]; let k = r() * s; for (const q of a) { k -= q[1]; if (k <= 0) return q[0]; } return a[0][0]; };
    const kinds = [['pipeS', 1.8], ['pipeT', 2.4], ['pit', 3], ['enemy', 3], ['pair', L >= 2 ? 1.8 : 1.0], ['bee', 1.8 + Math.min(1.6, L * 0.2)]];
    let x = 140, prev = null;
    while (true) {
      const k = pickW(kinds), base = Math.max(46, v * 0.62) + 6, extra = (k === 'enemy' || k === 'pair' ? 34 : k === 'bee' ? 46 : 0) + (prev === 'bee' ? 22 : 0);
      if (obs.length) x += base + extra + r() * Math.max(20, 96 - 8 * Math.min(L, 10));
      if (x > len - 150) break;
      if (k === 'pipeS' || k === 'pipeT') obs.push({ type: 'pipe', x, w: SU.PW, h: k === 'pipeT' ? SU.TALL + (L >= 3 && r() < 0.45 ? 4 : 0) : SU.SHORT });
      else if (k === 'pit') obs.push({ type: 'pit', x: Math.ceil(x / 12) * 12, w: [24, 36, 48][Math.min(2, Math.floor(r() * (L >= 2 ? 3 : 2.7)))] });
      else if (k === 'enemy') obs.push({ type: 'enemy', x, w: SU.EW });
      else if (k === 'pair') { obs.push({ type: 'enemy', x, w: SU.EW, pairA: 1 }); x += 18; obs.push({ type: 'enemy', x, w: SU.EW, pair: 1 }); }
      else obs.push({ type: 'bee', x, w: 10 });
      x = obs[obs.length - 1].x + obs[obs.length - 1].w; prev = k === 'pair' ? 'enemy' : k;
    }
    const force = (test, make) => { if (obs.some(test)) return; const c = obs.filter((o) => !o.pair && !o.pairA && !(o.type === 'pipe' && o.h >= SU.TALL) && !(o.type === 'pit' && o.w >= 36)); const o = c.length ? c[Math.floor(r() * c.length)] : null; if (!o) return; const w0 = o.w, x0 = o.x; Object.assign(o, make()); if (o.type === 'pit') o.x = Math.ceil(o.x / 12) * 12; const d = (o.x + o.w) - (x0 + w0); for (const q of obs) if (q !== o && q.x > x0) q.x += d; };
    force((o) => o.type === 'pipe' && o.h >= SU.TALL, () => ({ type: 'pipe', w: SU.PW, h: SU.TALL }));
    force((o) => o.type === 'pit' && o.w >= 36, () => ({ type: 'pit', w: 36 + (r() < 0.5 ? 12 : 0) }));
    for (const o of obs) if (o.type === 'pit') o.x = Math.ceil(o.x / 12) * 12; // pits on the 12-px tile grid (the bricks are cut cleanly)
    // «?» blocks over long flat stretches (not over a pit / pipe), at least one
    const flatAt = (x0) => !obs.some((o) => x0 > o.x - 30 && x0 < o.x + o.w + 30);
    for (let i = 0; i <= obs.length; i++) { const a = i ? obs[i - 1].x + obs[i - 1].w : 60, b = i < obs.length ? obs[i].x : len - 120; if (b - a > 92 && r() < 0.55) { const bx = Math.round((a + b) / 2 - 6); if (flatAt(bx)) blocks.push({ x: bx, y: SU.BLOCK }); } }
    if (!blocks.length) blocks.push({ x: obs.length ? Math.min(100, obs[0].x - 40) : 100, y: SU.BLOCK });
    return { obs, blocks, flag: len - 40, len, v };
  }
  function bgSuper(ch = RH, gy = SU.GY) {
    return once('bgSuper_' + ch + '_' + gy, () => tile(RW, ch, (P) => {
      ROOMS.vgrad(P, 0, 0, RW, gy, ['#4aa8f0', '#7cc4f4', '#b8e2fa', '#dff2fc']);
      if (ch > gy) ROOMS.vgrad(P, 0, gy, RW, ch - gy, ['#6ea0c4', '#384a68', '#1c2238', '#0e101e']);
    }));
  }
  function hillsSuper() { return once('hillsSuper', () => tile(240, 60, (P) => { // far hills (parallax), a repeating 240-px strip
    for (const [cx, w, h, c, hi] of [[40, 70, 44, '#70c258', '#9ae478'], [150, 90, 56, '#5cb048', '#86d668'], [215, 60, 34, '#70c258', '#9ae478']]) for (let x = -w; x <= w; x++) { const y = Math.round(h * Math.sqrt(Math.max(0, 1 - (x / w) ** 2))); for (const dx of [0, 240, -240]) { P.r(cx + x + dx, 60 - y, 1, y, c); if (y > 1) P.p(cx + x + dx, 60 - y, hi); } }
    for (let k = 0; k < 28; k++) { const hx = Math.floor(PX.hash(k, 1, 7) * 240), hy = 36 + Math.floor(PX.hash(k, 2, 7) * 20); P.r(hx, hy, 2, 1, '#4a9836'); P.p(hx, hy - 1, '#8ce06c'); if (k % 5 === 0) P.p(hx + 1, hy - 1, k % 10 === 0 ? '#ffe868' : '#ffffff'); }
  })); }
  function suStrata(P, sx, y, row, col) {
    if (row === 0) { suBrick(P, sx, y); P.p(sx + 2, y, '#3f9f2a'); P.p(sx + 8, y, '#3f9f2a'); return; }
    if (row <= 2) { // rich sienna earth with pebbles & root tendrils
      P.r(sx, y, 12, 12, '#6a3d22'); P.hl(sx, y, 12, row === 1 ? '#7d4b2c' : '#5e351c');
      P.r(sx + 2, y + 3, 3, 2, '#8b6246'); P.p(sx + 2, y + 3, '#a47a5c');
      P.r(sx + 7, y + 7, 3, 2, '#4d2a16'); P.p(sx + 8, y + 2, '#442412'); P.p(sx + 4, y + 9, '#542e18');
      if (row === 1) { P.vl(sx + 5, y, 4, '#3e2110'); P.p(sx + 6, y + 4, '#3e2110'); }
    } else if (row <= 4) { // upper bedrock with buried pipe sections & gold ore
      const h = PX.hash(col, row, 17);
      P.r(sx, y, 12, 12, '#3d251b'); P.hl(sx, y, 12, row === 3 ? '#583828' : '#2e1b13'); P.hl(sx, y + 6, 12, '#321e15');
      if (row === 3 && ((col % 4 + 4) % 4 === 1)) {
        P.r(sx + 2, y + 3, 7, 5, '#4c703c'); P.hl(sx + 2, y + 3, 7, '#76a45c');
      } else if (h > 0.78) {
        P.r(sx + 3, y + 4, 2, 2, '#f2c83a'); P.p(sx + 3, y + 4, '#fff6b0');
      } else {
        P.r(sx + 1, y + 2, 4, 3, '#523628'); P.p(sx + 1, y + 2, '#684836');
        P.r(sx + 7, y + 7, 4, 3, '#291710'); P.p(sx + 8, y + 3, '#5a3d2c');
      }
    } else if (row <= 7) { // deep dark-shale strata with fossils & crystal flecks
      const h = PX.hash(col, row, 29);
      P.r(sx, y, 12, 12, '#2c1d1a'); P.hl(sx, y, 12, '#3a2722'); P.hl(sx, y + 7, 12, '#221513');
      if (h > 0.82) { P.r(sx + 3, y + 4, 5, 1, '#d8d0bc'); P.p(sx + 2, y + 3, '#d8d0bc'); P.p(sx + 8, y + 5, '#b8b09c'); }
      else if (h < 0.2) { P.r(sx + 6, y + 3, 2, 2, '#4ea8e8'); P.p(sx + 6, y + 3, '#b8ecff'); }
      else { P.r(sx + 2, y + 2, 4, 2, '#3d2a26'); P.r(sx + 7, y + 8, 3, 2, '#1e1210'); }
    } else { // deep volcanic basalt with cracks & warm ember ore glints
      const h = PX.hash(col, row, 43);
      P.r(sx, y, 12, 12, '#1e1418'); P.hl(sx, y, 12, '#2a1d22');
      P.r(sx + 1, y + 4, 5, 2, '#140c10'); P.r(sx + 7, y + 8, 4, 2, '#2e2026');
      if (h > 0.8) { P.p(sx + 4, y + 6, '#e86838'); P.p(sx + 5, y + 6, '#ffd268'); }
    }
  }
  function suShrSprite(fr, flat) {
    return once('suShr_' + (flat ? 'flat' : fr), () => tile(14, 14, (P) => {
      if (flat) {
        P.r(1, 10, 12, 4, '#3b1a0a'); P.r(2, 11, 10, 2, '#c8542c'); P.r(4, 12, 6, 1, '#f4d8a8');
        P.p(3, 11, '#ffe4b8'); P.p(9, 11, '#ffe4b8'); return;
      }
      const bob = (fr === 1 || fr === 3) ? 1 : 0;
      const y = 1 + bob;
      P.r(2, y, 10, 1, '#581e12'); P.r(1, y + 1, 12, 5, '#581e12');
      P.r(2, y + 1, 10, 5, '#c84e2c'); P.r(3, y + 1, 8, 2, '#e47242'); P.r(4, y + 1, 4, 1, '#f49a64');
      P.p(3, y + 2, '#fff0d0'); P.p(4, y + 3, '#f4d8b0'); P.p(9, y + 2, '#fff0d0'); P.p(10, y + 3, '#f4d8b0');
      P.r(3, y + 6, 8, 4, '#581e12'); P.r(4, y + 6, 6, 3, '#f4d8a8'); P.hl(4, y + 6, 6, '#fff0cc');
      P.p(4, y + 6, '#3b1a0a'); P.p(9, y + 6, '#3b1a0a');
      P.p(5, y + 7, '#1a0a04'); P.p(8, y + 7, '#1a0a04');
      const lY = fr === 0 ? y + 9 : y + 10, rY = fr === 2 ? y + 9 : y + 10;
      P.r(2, Math.min(12, lY), 4, 2, '#2a120a'); P.p(3, Math.min(12, lY), '#582e1c');
      P.r(8, Math.min(12, rY), 4, 2, '#2a120a'); P.p(9, Math.min(12, rY), '#582e1c');
    }));
  }
  function suBrick(P, x, y) { P.r(x, y, 12, 12, '#c87038'); P.r(x, y, 12, 1, '#eb9f64'); P.r(x, y + 6, 12, 1, '#e08e52'); P.r(x, y + 5, 12, 1, '#7a3e1c'); P.r(x, y + 11, 12, 1, '#7a3e1c'); P.r(x + 5, y, 1, 5, '#7a3e1c'); P.r(x + 2, y + 6, 1, 5, '#7a3e1c'); P.r(x + 9, y + 6, 1, 5, '#7a3e1c'); P.p(x + 1, y + 1, '#f8c28a'); P.p(x + 4, y + 7, '#f4b47c'); }
  function suPipe(P, x, top, h) { const w = SU.PW; x = Math.round(x); const y = Math.round(top);
    P.r(x + 1, y + 6, w - 2, h - 6, '#123a12'); P.r(x + 2, y + 6, w - 4, h - 6, '#3fae3a'); P.r(x + 4, y + 6, 3, h - 6, '#7fe06a'); P.r(x + w - 5, y + 6, 2, h - 6, '#1f7a1f');
    P.r(x - 1, y, w + 2, 7, '#123a12'); P.r(x, y + 1, w, 5, '#3fae3a'); P.r(x + 2, y + 1, 3, 5, '#8af07a'); P.r(x + w - 4, y + 1, 3, 5, '#1f7a1f'); }
  function suBlock(P, x, y, used, bump) { x = Math.round(x); y = Math.round(y - bump);
    P.r(x, y, 12, 12, '#5a2a0a'); P.r(x + 1, y + 1, 10, 10, used ? '#a8743a' : '#f4b82a'); if (used) { P.r(x + 1, y + 1, 10, 1, '#c8945a'); return; }
    P.r(x + 1, y + 1, 10, 1, '#ffe08a'); P.r(x + 1, y + 10, 10, 1, '#c8841a'); for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.p(x + a, y + b, '#8a4a12');
    for (const [a, b] of [[5, 3], [6, 3], [7, 4], [6, 5], [5, 6], [5, 8]]) P.p(x + a, y + b, '#ffffff'); P.p(x + 8, y + 4, '#8a4a12'); P.p(x + 6, y + 9, '#8a4a12'); }
  function suCoinSpr() {
    return once('suCoin', () => tile(8, 8, (P) => {
      P.r(2, 0, 4, 8, '#3b2433'); P.r(1, 1, 6, 6, '#3b2433');
      P.r(2, 1, 4, 6, '#f2bf33'); P.p(3, 1, '#fff6c0'); P.p(3, 2, '#fff6c0');
      P.vl(4, 2, 4, '#fff2a8'); P.vl(5, 3, 3, '#c89620');
    }));
  }
  function suShroom(ctx, x, gy, step, flat) {
    const ix = Math.round(x);
    if (flat) { ctx.drawImage(suShrSprite(0, true), ix - 7, gy - 14); return; }
    const fr = Math.floor(step * 10) & 3;
    ctx.drawImage(suShrSprite(fr, false), ix - 7, gy - 13);
  }
  function Super() {
    let lv, m, en, bees, used, cam, v, phase, pt, flagH, stomps, chain, heldBtn, buf, coy, step, mood, moodT, hop, sp = mkSpring(), sAcc = 0;
    const GY = (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height - 46 - Math.round(cv.height * 0.23) : SU.GY;
    const groundAt = (x) => !lv.obs.some((o) => o.type === 'pit' && x - SU.MW / 2 + 1 > o.x && x + SU.MW / 2 - 1 < o.x + o.w); // he stands while any part of him is over ground
    const pipeAt = (x) => lv.obs.find((o) => o.type === 'pipe' && x + SU.MW / 2 > o.x && x - SU.MW / 2 < o.x + o.w);
    const blockAt = (x) => lv.blocks.find((b) => x + SU.MW / 2 > b.x && x - SU.MW / 2 < b.x + 12);
    function jump() { m.vy = -SU.JV; m.ground = false; coy = 0; buf = 0; snd('jump'); gSquish(sp, 0.85, 1.18); api.dust(m.x - cam, GY - m.h, '#e8dcc0', 3); }
    function phys(q, dt, hold) { const gr = hold && q.vy < 0 ? SU.GH : SU.G; q.vy = Math.min(SU.VMAX, q.vy + gr * dt); q.h -= q.vy * dt; } // q.h = feet height above the ground (up = +)
    const g = {
      snapY: SU.GY - 110, TUNE: SU,
      init(L) { stomps = 0; setup(L); },
      onLevel(L) { setup(L); },
      demo() { m.h = 26; m.vy = -40; m.ground = false; m.x = 120; cam = m.x - 52; const p0 = lv.obs.find((o) => o.type === 'pipe'); if (p0) { p0.x = 150; p0.h = SU.TALL; } en.push({ x: 196, vx: -18, alive: 1, flat: 0, step: 0 }); lv.blocks.push({ x: 104, y: SU.BLOCK }); },
      update(dt) {
        const L = api.level; step += dt; if (moodT > 0) moodT -= dt;
        gSpring(sp, 1, 1, phase === 'run' && m.kb <= 0 ? (m.ground ? 0.04 : clamp(-m.vy * 0.0003, -0.1, 0.1)) : 0, dt);
        for (const b of lv.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt);
        for (const c of hop) c.t += dt; hop = hop.filter((c) => c.t < 0.5);
        if (phase === 'dead') { m.vy += SU.G * dt; m.h -= m.vy * dt; return; }
        if (phase === 'flag') { pt += dt; if (m.h > 0) m.h = Math.max(0, m.h - 70 * dt); else { m.x += 40 * dt; m.step += dt; } cam += (m.x - 52 - cam) * (1 - Math.exp(-3 * dt));
          if (pt > 1.5 && !api.over_) { phase = 'next'; api.levelUp(); } return; }
        if (phase !== 'run') return;
        const SSTEP = 1 / 240;
        sAcc = Math.min(0.1, sAcc + dt);
        while (sAcc >= SSTEP) {
          sAcc -= SSTEP;
          if (phase !== 'run') break;
          if (m.inv > 0) m.inv -= SSTEP;
          const x0 = m.x; if (m.kb > 0) { m.kb -= SSTEP; m.x -= 34 * SSTEP; } else { m.x += v * SSTEP; m.step += SSTEP; }
          const pp = pipeAt(m.x); if (pp && m.h < pp.h - 0.5) {
            m.x = Math.min(x0, pp.x - SU.MW / 2 - 0.5); if (m.kb <= 0) { m.kb = 0.3; m.vy = -110; m.ground = false; if (m.inv <= 0) hurt('pipe'); else snd('thunk'); } }
          const hold = heldBtn, ph0 = m.h; phys(m, SSTEP, hold);
          if (m.vy < 0) { const b = blockAt(m.x); if (b && m.h + SU.MH > b.y && m.h < b.y + 10) { m.h = Math.min(m.h, b.y - SU.MH); m.vy = 40; if (b.used) snd('thunk'); else bonk(b); } }
          let floor = groundAt(m.x) ? 0 : -999; const pq = pipeAt(m.x); if (pq) floor = Math.max(floor, pq.h); const bq = blockAt(m.x); if (bq && ph0 >= bq.y + 12 - 1) floor = Math.max(floor, bq.y + 12);
          if (m.vy >= 0 && m.h <= floor && ph0 >= floor - 0.01) { const air = !m.ground; m.h = floor; m.vy = 0; m.ground = true; coy = 0.06; chain = 0; if (air) { landFx(); if (buf > 0) jump(); } }
          else if (m.h > floor + 0.01 || floor < -900) { if (m.ground) { m.ground = false; } }
          if (!m.ground && coy > 0) coy -= SSTEP; if (buf > 0) buf -= SSTEP;
          if (m.h < -34) { pitFall(); return; }
          for (const e of en) { if (!e.alive) { e.flat -= SSTEP; continue; } if (e.x - cam > RW + 12) continue; e.step += SSTEP; const nx = e.x + e.vx * SSTEP;
            const blocked = lv.obs.some((o) => (o.type === 'pit' && nx > o.x - 4 && nx < o.x + o.w + 4) || (o.type === 'pipe' && nx + 6 > o.x && nx - 6 < o.x + o.w)); if (blocked) e.vx = -e.vx; else e.x = nx;
            if (Math.abs(e.x - m.x) < (SU.MW + SU.EW) / 2 - 1 && m.h < SU.EH && m.h + SU.MH > 0) {
              if (m.vy > 0 && ph0 >= SU.EH - 7) stomp(e); else if (m.inv <= 0) { hurt('shroom'); m.kb = 0.3; m.vy = -140; m.ground = false; } } }
          for (const b of bees) { if (b.x - cam > RW + 12) continue; b.x -= 28 * (1 - easeOf('super') * 0.7) * SSTEP; b.ph += SSTEP; b.y = SU.BEE_Y + Math.sin(b.ph * 4.5) * 3.5;
            if (b.alive && Math.abs(b.x - m.x) < (SU.MW + 9) / 2 && m.h + SU.MH > b.y - 4 && m.h < b.y + 4) { if (m.vy > 0 && ph0 >= b.y + 1) { b.alive = 0; stomp(b); } else if (m.inv <= 0) { hurt('bee'); b.alive = 0; for (let k = 0; k < 5; k++) fx.spawn('crumb', b.x - cam, GY - b.y, { c: '#ffd23a', sz: 2, vx: rnd(-40, 40) - v, vy: rnd(-40, 20), g: 200, life: 0.6 }); } } }
          if (!quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
            const hz = CHEEPS.mg.hazards(), sx = m.x - cam, sy = GY - m.h;
            for (let hi = hz.length - 1; hi >= 0; hi--) {
              const h = hz[hi];
              if (Math.abs(h.x - sx) < 11 && sy > h.y - 12 && sy - SU.MH < h.y + 6) {
                CHEEPS.mg.hitHazard(hi);
                if (m.vy > 0 && sy <= h.y + 2) { m.vy = -180; api.bonus(1, h.x, h.y - 10); flt(h.x, h.y - 14, 'Чмок!'); }
                else if (m.inv <= 0) { hurt('booger'); }
              }
            }
          }
          bees = bees.filter((b) => b.alive && b.x > cam - 20);
          cam = Math.max(cam, m.x - 52); api.prog(Math.min(1, m.x / lv.flag));
          if (m.x >= lv.flag - 4) { phase = 'flag'; pt = 0; flagH = m.h; const n = m.h >= 46 ? 1 : 0; snd('star'); if (n) api.bonus(n, lv.flag - cam, GY - m.h - 30); flt(lv.flag - cam, GY - 70, n === 1 ? 'Высоко!' : 'Флаг!'); m.x = lv.flag - 3; m.vy = 0; break; }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        ctx.drawImage(bgSuper(ch, GY), 0, 0);
        mgDiffuse(ctx, 138, 44, 48, 36, '#fff6d0', 0.22, { core: 0.32 });
        drawSunRays(ctx, GY, step, '#fff6d4', 0.12);
        const clY = (!quiet && ch > RH) ? 68 : 40;
        for (let k = 0; k < 4; k++) { const cx = ((k * 70 + 30 - cam * 0.12) % 280 + 280) % 280 - 50; ROOMS.cloud(P, cx, clY + (k % 2) * 22 + k * 6, 0.55 + (k % 3) * 0.12); }
        const hx = Math.round(-((cam * 0.3) % 240)); ctx.drawImage(hillsSuper(), hx, GY - 60); ctx.drawImage(hillsSuper(), hx + 240, GY - 60);
        // ground (layered underground strata with grass lip), with the pits cut out
        const x0 = Math.floor(cam / 12) * 12;
        for (let x = x0; x < cam + RW + 12; x += 12) { if (!groundTile(x)) continue; const sx = Math.round(x - cam), col = Math.floor(x / 12); for (let y = GY, r = 0; y < ch; y += 12, r++) suStrata(P, sx, y, r, col); P.r(sx, GY - 1, 12, 3, '#3f9f2a'); P.r(sx, GY - 1, 12, 1, '#7fdf5a'); for (let k = 0; k < 3; k++) P.p(sx + 2 + k * 4, GY - 2, '#5fbf3a'); if (!groundTile(x - 12)) P.r(sx, GY - 1, 1, ch - GY + 1, '#5a2a0a'); if (!groundTile(x + 12)) P.r(sx + 11, GY - 1, 1, ch - GY + 1, '#5a2a0a'); }
        // the flag and the little castle
        const fx0 = Math.round(lv.flag - cam); if (fx0 > -40 && fx0 < RW + 40) {
          P.r(fx0, GY - 92, 1, 92, '#e8e8ec'); P.r(fx0 + 1, GY - 92, 1, 92, '#a8a8b4'); P.ell(fx0 + 0.5, GY - 94, 2.2, 2.2, '#3fdc7a'); P.r(fx0 - 4, GY - 3, 10, 3, '#5a5a66');
          const fy = Math.round(GY - 88 + (phase === 'flag' || phase === 'next' ? Math.min(70, pt * 70) : 0)); P.r(fx0 - 15, fy, 15, 10, '#ffd23a'); P.r(fx0 - 15, fy, 15, 1, '#fff08a'); P.r(fx0 - 15, fy + 9, 15, 1, '#c89a12'); P.ell(fx0 - 8, fy + 5, 3.5, 2, '#a86a28'); P.p(fx0 - 9, fy + 4, '#f4d8a8');
          const cx = fx0 + 36; for (let y = GY - 36; y < GY; y += 12) for (let x = cx; x < cx + 36; x += 12) suBrick(P, x, y); for (let k = 0; k < 3; k++) suBrick(P, cx + k * 12 + 2, GY - 44); P.r(cx + 14, GY - 18, 8, 18, '#1a0a04'); P.r(cx + 15, GY - 20, 6, 2, '#1a0a04'); }
        for (const o of lv.obs) if (o.type === 'pipe') { const sx = o.x - cam; if (sx > -24 && sx < RW + 4) suPipe(P, sx, GY - o.h, o.h + 2); }
        for (const b of lv.blocks) { const sx = b.x - cam; if (sx > -14 && sx < RW + 2) { if (!b.used) drawGlow(ctx, sx + 6, GY - b.y - 6, 10, '#ffd84a', 0.25 + 0.1 * Math.sin(step * 4 + b.x)); suBlock(P, sx, GY - b.y - 12, b.used, b.bump > 0 ? Math.sin(Math.PI * (1 - b.bump / 0.15)) * 3 : 0); } }
        for (const e of en) { const sx = e.x - cam; if (sx < -14 || sx > RW + 14) continue; if (e.alive) suShroom(ctx, sx, GY, e.step, false); else if (e.flat > 0) suShroom(ctx, sx, GY, 0, true); }
        const bee = ARTG.bee(); for (const b of bees) { const sx = Math.round(b.x - cam); if (sx > -14 && sx < RW + 14) { const by = Math.round(GY - b.y - 7); ctx.drawImage(bee, sx - 8, by); const bf = Math.floor(step * 28 + b.x) & 3; const wy = bf === 0 ? by : bf === 2 ? by + 2 : by + 1; P.r(sx - 1, wy, 5, 2, '#7ca8c4'); P.r(sx, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff'); } }
        // Абибян: run cycle / jump / fall; blinks while hurt; looks ahead
        const air = !m.ground && phase !== 'next', f6 = Math.floor(m.step * 15) % 6;
        if (!quiet && !air && phase === 'run' && (f6 === 1 || f6 === 4)) {
          P.p(Math.round(m.x - cam - 5), GY, '#e8dcc0');
        }
        if (!(m.inv > 0 && phase === 'run' && Math.floor(step * 14) % 2)) {
          const p = mp(SU.MS, { pose: phase === 'dead' ? 'idle' : air ? (m.vy < 0 ? 'up' : 'fall') : 'idle', legs: air ? (m.vy < 0 ? 'tuck' : 'spread') : 'rn' + f6, wdir: 1, hatDx: air ? 0 : -1, hy: !air && (f6 === 1 || f6 === 4) ? 1 : 0, tailMood: 'alert' }, 1); p.eyes = { mode: 'open', look: [1, 0] };
          if (!air && phase === 'run') p.bob = [0, 0.5, 1, 0.5][f6 & 3];
          if (phase === 'dead') { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
          else if (moodT > 0 && mood === 'hurt') { p.eyes = { mode: 'wide', look: [1, 0] }; p.mouth = 'o'; p.open = 0.67; }
          else if ((moodT > 0 && mood === 'yay') || phase === 'flag' || phase === 'next') { p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
          else if (air) { p.mouth = 'o'; p.open = 0.34; }
          if (phase === 'flag' && m.h > 0) { p.pose = 'up'; p.armL = [-6, -60]; p.armR = [6, -64]; }
          const flSh = groundTile(m.x) ? 0 : null;
          if (flSh !== null && phase === 'run') { const shK = clamp(1 - m.h / 75, 0.25, 1); P.shadow(m.x - cam, GY + 1, Math.round(9 * sp.sx * shK), 2, 0.24 * shK); }
          const runTilt = (!air && phase === 'run') ? 0.06 : (air ? (m.vy < 0 ? -0.05 : 0.07) : 0);
          drawM(ctx, p, m.x - cam, GY - m.h, { sx: sp.sx, sy: sp.sy, rot: sp.rot + runTilt });
        }
        // the coins popping out of the blocks
        for (const c of hop) { const k = c.t / 0.5; if (k > 1) continue; const img = suCoinSpr(); const cx0 = Math.round(c.x - cam + 6), cy0 = Math.round(GY - c.y - 14 - Math.sin(Math.PI * k) * 22); drawGlow(ctx, cx0, cy0 + 4, 8, '#ffd23a', 0.45 * (1 - k)); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.drawImage(img, cx0 - 4, cy0); ctx.globalAlpha = 1; }
      },
      down() { if (phase !== 'run') return; tip(null); heldBtn = true; if (m.ground || coy > 0) jump(); else buf = 0.12; },
      up() { heldBtn = false; if (phase !== 'run') return; if (m.vy < -SU.CUT) m.vy = -SU.CUT; },
      key(k, d) { if (k === 'Space' || k === 'ArrowUp' || k === 'Enter' || k === 'KeyW') { if (d) g.down(); else g.up(); } },
      // test hooks
      st: () => { const ah = ahead(); return { x: m.x, y: m.h, gy: GY, vy: m.vy, ground: m.ground, phase, v, len: lv.flag, cam, inv: m.inv, stomps, used: lv.blocks.filter((b) => b.used).length, ahead: ah, hearts: api.hearts }; },
      cheepsAnchor() { return { x: 168, y: GY - 6 }; },
      cheepsApply() { return { pawTarget: { x: 168, y: GY - 6 }, hudShake: 0.65 }; },
      lab(tau) { const q = { h: 0, vy: -SU.JV }, dt = 1 / 240; let t = 0, apex = 0, above = { short: 0, tall: 0 };
        while (t < 3) { const hold = t < tau; phys(q, dt, hold); if (!hold && q.vy < -SU.CUT && t - dt < tau) q.vy = -SU.CUT; t += dt; apex = Math.max(apex, q.h); if (q.h >= SU.SHORT) above.short += dt; if (q.h >= SU.TALL) above.tall += dt; if (q.h <= 0 && q.vy > 0) break; }
        const need = (SU.PW + SU.MW) / suV(1); return { apex, air: t, dist: t * suV(1), clear: { short: above.short >= need, tall: above.tall >= need } }; },
      gen: (L, seed) => suGen(L, seed),
      place(kind, dx, w) { const x = m.x + SU.MW / 2 + dx; lv.obs = lv.obs.filter((o) => o.x > x + 160 || o.x + o.w < m.x - 40); en = en.filter((e) => e.x > x + 160 || e.x < m.x - 40); bees = [];
        if (kind === 'enemy') en.push({ x: x + SU.EW / 2, vx: -18, alive: 1, flat: 0, step: 0 }); else if (kind === 'block') lv.blocks.push({ x: x - 6, y: SU.BLOCK }); else if (kind === 'pit') lv.obs.push({ type: 'pit', x, w: w || 36 }); else if (kind === 'pipe') lv.obs.push({ type: 'pipe', x, w: SU.PW, h: w || SU.TALL }); },
    };
    function groundTile(x) { return !lv.obs.some((o) => o.type === 'pit' && x >= o.x - 0.5 && x + 12 <= o.x + o.w + 0.5); }
    function ahead() { // the next thing in his way (for the bots / tests): pipe / pit / live mushroom / bee, dx = from his front edge to its left edge
      const front = m.x + SU.MW / 2, back = m.x - SU.MW / 2, c = [];
      for (const o of lv.obs) if (o.type === 'pipe' || o.type === 'pit') if (o.x + o.w > back) c.push({ type: o.type, dx: o.x - front, w: o.w, h: o.h || 0 });
      for (const e of en) if (e.alive && e.x + SU.EW / 2 > back) c.push({ type: 'enemy', dx: e.x - SU.EW / 2 - front, w: SU.EW, h: SU.EH });
      for (const b of bees) if (b.x + 5 > back) c.push({ type: 'bee', dx: b.x - 5 - front, w: 10, h: b.y });
      c.sort((a, b) => a.dx - b.dx); return c[0] || null; }
    function setup(L) {
      const e = easeOf('super');
      lv = suGen(L, (api.seed() + L * 31) >>> 0); v = lv.v * (1 - e * 0.65); en = []; bees = []; hop = []; used = 0; chain = 0; heldBtn = false; buf = 0; coy = 0; step = 0; sAcc = 0; mood = null; moodT = 0;
      for (const o of lv.obs) { if (o.type === 'enemy') en.push({ x: o.x + SU.EW / 2, vx: -18 * (1 - e * 0.7), alive: 1, flat: 0, step: 0 }); if (o.type === 'bee') bees.push({ x: o.x + 5, y: SU.BEE_Y, ph: o.x, alive: 1 }); }
      lv.obs = lv.obs.filter((o) => o.type === 'pipe' || o.type === 'pit'); for (const b of lv.blocks) { b.used = false; b.bump = 0; }
      m = { x: 30, h: 0, vy: 0, ground: true, kb: 0, inv: 0, step: 0 }; sp = mkSpring(); cam = 0; phase = 'run'; pt = 0; api.prog(0);
      if (L === api.st0) tip('Тапай — прыжок, держи — выше!');
    }
    function landFx() { gSquish(sp, 1.20, 0.82); api.dust(m.x - cam, GY - m.h, '#e8e0c8', 4); for (let k = 0; k < 3; k++) fx.spawn('crumb', m.x - cam + rnd(-5, 5), GY - m.h, { c: '#e8e0c8', sz: 2, vx: rnd(-20, 20) - v * 0.5, vy: rnd(-30, -10), g: 200, life: 0.35 }); }
    function bonk(b) { b.used = true; b.bump = 0.15; used++; snd('pop'); gSquish(sp, 1.14, 0.88); api.stars(b.x - cam + 6, GY - b.y - 12, '#ffd23a', 4); api.ring(b.x - cam + 6, GY - b.y - 6, 3, 14, '#ffe066', 0.28); if (used === 1 || used === 3) { hop.push({ x: b.x, y: b.y + 12, t: 0 }); api.bonus(1, b.x - cam + 6, GY - b.y - 34); } else flt(b.x - cam + 6, GY - b.y - 24, 'Пусто!'); }
    function stomp(e) { e.alive = 0; e.flat = 0.45; stomps++; chain++; mood = 'yay'; moodT = 0.5; snd('squeak'); m.vy = -(heldBtn ? 230 : 190); m.ground = false; gSquish(sp, 0.82, 1.24); api.hitStop(0.04); api.shake(4);
      const sx = e.x - cam, sy = GY - (e.y !== undefined ? e.y : 6);
      api.ring(sx, sy, 3, 18, '#ffd23a', 0.32, 0.5);
      for (let k = 0; k < 5; k++) fx.spawn('spark', sx + rnd(-6, 6), sy + rnd(-4, 4), { life: 0.35, vx: -v }); if (chain >= 3) api.bonus(1, sx, sy - 24); else flt(sx, sy - 20, 'Бум!'); }
    function hurt(why) { mood = 'hurt'; moodT = 0.6; m.inv = 0.85; gSquish(sp, 1.26, 0.76, -0.14); if (api.hurt()) die(); }
    function pitFall() { const o = lv.obs.find((q) => q.type === 'pit' && m.x > q.x - SU.MW && m.x < q.x + q.w + SU.MW); mood = 'hurt'; moodT = 0.6;
      if (api.hurt()) { die(); return; } m.inv = 1.5; m.x = o ? o.x + o.w + SU.MW : m.x + 30; m.h = 64; m.vy = 0; m.ground = false; m.kb = 0; snd('whoosh'); }
    function die() { phase = 'dead'; m.vy = -260; snd('fail'); }
    return g;
  }

  // =====================================================================
  // Round 7 #6b: «Банановые гонки» (PS5 Pro) — a pseudo-3D racer (a road of projected segments drawn front to back row by row, sprites back to front):
  // the car speeds up by itself; steer by dragging (the car goes under the finger; let go and it keeps to the nearest lane, but a sharp curve still
  // pushes it out) or by holding ← →. Traffic at one speed (never all three lanes at once), bananas (+1 s), golden bananas (+1 coin), peels (a skid)
  // from level 3; off the road is slow, a crash costs a heart and most of the speed; reach the finish before the clock runs out (time left → coins)
  const RA = { SEG: 200, RWID: 1000, CAMH: 2200, PZ: 1500, D: 112.5, HZ: 128, DRAW: 110, RUMB: 3, LANES: [-0.66, 0, 0.66], PX: 45, CAMF: 0.4, STEER: 2.4, HOLD: 0.8, DRIFT: 0.3, CK: 1.2,
    OFF: 1.05, XMAX: 1.75, CW: 0.5, ZA: -200, ZB: 300, REL: 3300, OFFV: 0.45, ACC: 1 / 3, BRAKE: 0.7, INV: 1.4, PEEL: 0.3, GRAB: 0.36 };
  const raV = (L) => 6000 + 900 * Math.sqrt(Math.max(0, L - 1)), raT = (v) => Math.max(0.45 * v, v - RA.REL); // top speed; the traffic's speed (he closes in on it at about the same rate on every level)
  const RSP = RA.D / RA.PZ, RY0 = RA.HZ + RSP * RA.CAMH; // the scale (px per world unit) and the screen y of the road at the car
  const ZSEG = { curve: 0, y: 0 };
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
    return { segs, cars, bananas, peels, len, n, vmax, vt, time: Math.round((len / (0.87 * vmax) + 3) * 10) / 10 };
  }
  function raDeco(tr) { // roadside things per segment: palms, bushes, banana billboards, chevrons on the outside of the curves
    const out = []; for (let i = -12; i < tr.segs.length; i++) { const q = [], h = (k) => PX.hash(i, k, 91), c = i >= 0 ? tr.segs[i].curve : 0;
      if (h(1) < 0.2) q.push({ k: 'palm', x: -(1.5 + h(2) * 1.3), f: h(9) < 0.5 }); if (h(3) < 0.2) q.push({ k: 'palm', x: 1.5 + h(4) * 1.3, f: h(8) < 0.5 });
      if (h(5) < 0.12) q.push({ k: 'bush', x: (h(6) < 0.5 ? -1 : 1) * (1.3 + h(7) * 0.5) });
      if (Math.abs(c) >= 1.5 && i % 4 === 0) q.push({ k: c > 0 ? 'chevR' : 'chevL', x: c > 0 ? -1.3 : 1.3 });
      else if (h(10) < 0.018) q.push({ k: 'board', x: (h(11) < 0.5 ? -1 : 1) * 2.1 });
      out[i + 12] = q; }
    return (i) => out[i + 12] || [];
  }
  // art (all drawn at the scale of the car's depth; further away they are scaled down)
  const RCOL = ['#e0483e', '#3f7fd8', '#3fae5a', '#e8e8f0', '#9a62d8', '#f08a3a'];
  function raCars() { return once('raCars', () => RCOL.map((c, k) => { const lt = PX.shade(c, 1.2), dk = PX.shade(c, 0.72), ol = '#2a1a28', van = k % 3 === 2;
    return van ? tile(38, 34, (P) => { P.r(3, 27, 7, 7, '#1a1a22'); P.r(28, 27, 7, 7, '#1a1a22'); P.p(5, 29, '#6a6a78'); P.p(30, 29, '#6a6a78'); P.r(1, 1, 36, 29, ol); P.r(2, 2, 34, 27, c); P.r(2, 2, 34, 1, lt); P.r(2, 24, 34, 4, dk);
      P.r(5, 4, 28, 9, '#2a3a5a'); P.r(6, 5, 8, 1, '#9ac4ec'); P.line(7, 12, 13, 5, '#5a7ea4'); P.r(18, 4, 2, 9, c); P.r(3, 17, 5, 4, '#e8283a'); P.r(30, 17, 5, 4, '#e8283a'); P.p(4, 17, '#ff9aa0'); P.p(31, 17, '#ff9aa0'); P.r(14, 19, 10, 4, '#f4f4f4'); P.r(15, 20, 8, 1, '#8a8a96'); P.r(2, 27, 34, 3, '#4a4a56'); P.r(2, 27, 34, 1, '#7a7a86'); P.r(29, 30, 3, 2, '#2a2a30'); })
      : tile(40, 28, (P) => { P.r(3, 21, 7, 7, '#1a1a22'); P.r(30, 21, 7, 7, '#1a1a22'); P.p(5, 23, '#6a6a78'); P.p(32, 23, '#6a6a78'); P.r(6, 1, 28, 2, ol); P.r(4, 3, 32, 10, ol); P.r(6, 2, 28, 11, c); P.r(5, 4, 30, 9, c); P.r(6, 2, 28, 1, lt);
      P.r(1, 9, 3, 2, ol); P.r(36, 9, 3, 2, ol); P.p(2, 9, lt); P.p(37, 9, lt); // side mirrors
      P.r(8, 4, 24, 7, '#2a3a5a'); P.r(9, 5, 7, 1, '#9ac4ec'); P.line(10, 10, 14, 5, '#5a7ea4'); P.r(1, 12, 38, 12, ol); P.r(2, 12, 36, 11, c); P.r(2, 12, 36, 1, lt); P.r(2, 19, 36, 4, dk); P.r(3, 14, 7, 3, '#e8283a'); P.r(30, 14, 7, 3, '#e8283a'); P.p(4, 14, '#ff9aa0'); P.p(31, 14, '#ff9aa0');
      P.r(15, 16, 10, 4, '#f4f4f4'); P.r(16, 17, 8, 1, '#8a8a96'); P.r(2, 21, 36, 2, '#4a4a56'); P.r(2, 21, 36, 1, '#7a7a86'); P.r(30, 23, 3, 2, '#2a2a30'); }); })); }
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
  function raPalm(f) { return once('raPalm' + (f ? 'f' : ''), () => tile(40, 72, (P, x) => {
    for (let y = 16; y < 72; y++) { const t = (72 - y) / 56, cx = Math.round(15 + Math.sin(t * 1.5) * 6); P.r(cx, y, 4, 1, (y % 5 < 2) ? '#7a4a22' : '#a8743a'); P.p(cx, y, '#5a3a1a'); P.p(cx + 3, y, '#c8945a'); }
    const tx = 21, ty = 16; for (const [a, l] of [[-2.9, 17], [-2.3, 18], [-1.75, 13], [-1.05, 13], [-0.5, 18], [0.1, 16], [-1.4, 9]]) for (let k = 0; k <= l; k++) { const u = k / l, px = tx + Math.cos(a) * k, py = ty + Math.sin(a) * k + u * u * 9; P.r(px, py, 2, 2 + (u < 0.7 ? 1 : 0), u < 0.5 ? '#2f8a32' : '#4fae3a'); if (k % 3 === 1) P.p(px, py + 3, '#1f6a2a'); }
    P.ell(tx - 1, ty + 3, 2.4, 2.4, '#6a4a2a'); P.ell(tx + 2, ty + 4, 2.4, 2.4, '#5a3a1a'); P.p(tx - 2, ty + 2, '#9a7a4a');
    if (f) { const id = x.getImageData(0, 0, 40, 72), o = x.createImageData(40, 72); for (let yy = 0; yy < 72; yy++) for (let xx = 0; xx < 40; xx++) for (let c = 0; c < 4; c++) o.data[(yy * 40 + xx) * 4 + c] = id.data[(yy * 40 + 39 - xx) * 4 + c]; x.putImageData(o, 0, 0); } })); }
  function raBush() { return once('raBush', () => tile(28, 14, (P) => { P.ell(8, 9, 8, 5, '#2f7a32'); P.ell(18, 8, 9, 6, '#3f8f3a'); P.ell(14, 6, 6, 4, '#4fae3a'); P.p(12, 4, '#7fd06a'); P.p(20, 5, '#7fd06a'); P.p(7, 9, '#e8453c'); P.p(22, 10, '#ffd23a'); })); }
  function raChev(right) { return once('raChev' + right, () => tile(16, 24, (P) => { P.r(7, 10, 2, 14, '#8a8a96'); P.r(0, 0, 16, 12, '#2a1a28'); P.r(1, 1, 14, 10, '#ffd23a');
    for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) { const xx = 3 + k * 5 + (right ? j : 3 - j); P.r(xx, 2 + j, 2, 1, '#2a1a28'); P.r(xx, 9 - j, 2, 1, '#2a1a28'); } })); }
  function raBoard() { return once('raBoard', () => tile(56, 44, (P, x) => { P.r(10, 26, 3, 18, '#6a6a76'); P.r(43, 26, 3, 18, '#6a6a76'); P.r(0, 0, 56, 28, '#2a1a28'); P.r(1, 1, 54, 26, '#3fa8e8'); P.r(1, 1, 54, 3, '#7fd0f8'); P.r(1, 20, 54, 7, '#2a7ac8');
    const b = ART.food('banana'); x.drawImage(b, 20, 4); P.p(15, 11, '#fff4a8'); P.p(40, 11, '#fff4a8'); P.r(4, 22, 48, 3, '#ffd23a'); for (let k = 0; k < 6; k++) P.r(6 + k * 8, 23, 4, 1, '#c89a12'); })); }
  function raPeel() { return once('raPeel2', () => tile(22, 12, (P) => {
    P.ell(5.5, 8, 5.2, 2.6, '#3b2433'); P.ell(16.5, 8, 5.2, 2.6, '#3b2433'); P.ell(11, 4.8, 3.0, 4.0, '#3b2433');
    P.ell(5.5, 7.6, 4.2, 1.8, '#b07814'); P.ell(16.5, 7.6, 4.2, 1.8, '#b07814'); P.ell(11, 4.8, 2.1, 3.2, '#b07814');
    P.ell(5.8, 7.2, 3.4, 1.3, '#d49b24'); P.ell(16.2, 7.2, 3.4, 1.3, '#d49b24'); P.ell(11, 4.6, 1.4, 2.4, '#e4ae34');
    P.ell(11, 8, 3.2, 1.8, '#ead498');
    P.r(10, 1, 2, 2, '#4e2a10'); P.p(4, 7, '#4e2a10'); P.p(6, 8, '#6b3a16'); P.p(15, 8, '#4e2a10'); P.p(17, 7, '#6b3a16'); P.p(11, 5, '#4e2a10');
  })); }
  function raSky(h = RA.HZ + 2) { return once('raSky_' + h, () => tile(RW, h, (P) => { ROOMS.vgrad(P, 0, 0, RW, h, ['#2f7fd8', '#4f9ae4', '#7cbcf0', '#b4dcf6', '#e4f2f8']); })); }
  function raMtn() { return once('raMtn', () => tile(360, 46, (P) => { for (let xx = 0; xx < 360; xx++) { const a = xx / 360 * 6.2832;
      const h1 = Math.round(26 + Math.sin(a * 2 + 1) * 9 + Math.sin(a * 5 + 2) * 6 + Math.sin(a * 11) * 2), h2 = Math.round(14 + Math.sin(a * 3 + 4) * 6 + Math.sin(a * 7 + 1) * 3);
      P.r(xx, 46 - h1, 1, h1, '#9ab0d8'); P.p(xx, 46 - h1, '#c8d8f0'); P.r(xx, 46 - h2, 1, h2, '#7a92c4'); } })); }
  function raTrees() { return once('raTrees', () => tile(360, 22, (P) => { for (let xx = 0; xx < 360; xx++) { const a = xx / 360 * 6.2832, h = Math.round(7 + Math.sin(a * 9) * 2 + Math.sin(a * 23 + 1) * 1.5); P.r(xx, 22 - h, 1, h, '#2f7a3a'); }
    for (let k = 0; k < 14; k++) { const px = Math.floor(PX.hash(k, 3, 5) * 352) + 4, ph = 12 + Math.floor(PX.hash(k, 4, 5) * 7); P.r(px, 22 - ph, 1, ph, '#3a5a2a'); for (const d of [-3, -2, 2, 3]) P.p(px + d, 22 - ph + Math.abs(d) - 1, '#2a6a32'); P.r(px - 2, 22 - ph - 1, 5, 1, '#2a6a32'); } })); }
  const RDG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
  function raNum(P, x, y, s, k, c, sh) { for (let j = 0; j < s.length; j++) { const g = RDG[+s[j]]; if (!g) continue; for (let q = 0; q < 15; q++) if (g[q] === '1') { const px = x + j * 4 * k + (q % 3) * k, py = y + Math.floor(q / 3) * k; if (sh) P.r(px, py + k, k, k, sh); P.r(px, py, k, k, c); } } }
  function Race() {
    let tr, deco, z, x, vx, speed, vmax, time, phase, pt, why, crashes, inv, spin, off, tx, finger, kl, kr, cars, peels, bananas, skyOff, step, engT, dustT, exhT, skidT, lastSec, flash, mood, moodT, pal, overtakes, carSq = mkSpring();
    const SEG = RA.SEG, segAt = (i) => (i >= 0 && i < tr.segs.length ? tr.segs[i] : ZSEG);
    const roadY = (zz) => { const i = Math.floor(zz / SEG), u = zz / SEG - i; return segAt(i).y + (segAt(i + 1).y - segAt(i).y) * u; };
    const nearLane = (v) => RA.LANES.reduce((b, l) => (Math.abs(l - v) < Math.abs(b - v) ? l : b), RA.LANES[0]);
    const carSX = () => 90 + x * RA.PX;
    const raceH = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const raceHz = () => { const ch = raceH(); return ch > RH ? RA.HZ + Math.round((ch - RH) * 0.62) : RA.HZ; };
    const raceRy0 = () => raceHz() + RSP * RA.CAMH;
    const N = RA.DRAW + 2, EZ = new Float64Array(N), EX = new Float64Array(N), ED = new Float64Array(N), EY = new Float64Array(N), SX = new Float64Array(N), SY = new Float64Array(N), SW = new Float64Array(N), CLIP = new Float64Array(N);
    const g = {
      snapY: 178, TUNE: RA,
      cheepsAnchor(ev) {
        const ch = raceH();
        const sx = (ev && ev.smudgeTarget === 0) ? 22 : 158;
        return { x: sx, y: ch > RH ? ch - 46 : ch - 34 };
      },
      cheepsApply(ev) {
        const ch = raceH();
        const sx = (ev && ev.smudgeTarget === 0) ? 22 : 158;
        return { pawTarget: { x: sx, y: ch > RH ? ch - 46 : ch - 34 } };
      },
      init(L) { crashes = 0; setup(L); },
      onLevel(L) { setup(L); },
      demo() { let i = tr.segs.findIndex((q) => Math.abs(q.curve) >= 2); if (i < 0) i = 40; z = Math.max(4000, i * SEG - 2600); speed = vmax; x = -0.66; tx = -0.66; finger = true;
        cars = [{ z: z + 3800, x: 0, v: tr.vt, type: 1, bump: 0 }, { z: z + 7600, x: 0.66, v: tr.vt, type: 0, bump: 0 }, { z: z + 11000, x: -0.66, v: tr.vt, type: 2, bump: 0 }];
        bananas = [{ z: z + 5600, x: -0.66, gold: false, taken: 0 }, { z: z + 6300, x: -0.66, gold: true, taken: 0 }]; peels = []; },
      update(dt) {
        if (!dt || dt <= 0) return;
        step += dt; if (inv > 0) inv -= dt; if (spin > 0) spin -= dt; if (moodT > 0) moodT -= dt; if (flash > 0) flash -= dt;
        gSpring(carSq, 1, 1, clamp((vx || 0) * 0.04, -0.09, 0.09), dt);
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
        // speed: up by itself; off the road it slows right down; a skid brakes
        const top = (off ? RA.OFFV : 1) * vmax;
        if (spin > 0) speed = Math.max(0, speed - vmax * 0.3 * dt); else if (speed < top) speed = Math.min(top, speed + RA.ACC * vmax * dt); else speed = Math.max(top, speed - RA.BRAKE * vmax * dt);
        z += speed * dt; moveCars(dt);
        if (!quiet) {
          if (off && speed > vmax * 0.2) {
            dustT -= dt;
            if (dustT <= 0) { dustT = 0.065; fx.spawn('puff', carSX() + rnd(-16, 16), raceRy0() - 2, { c: '#d8c088', r0: 1.5, r1: 5, vx: rnd(-20, 20), vy: rnd(-30, -10), life: 0.45 }); }
          } else dustT = 0;
          if (speed > vmax * 0.75) {
            exhT -= dt;
            if (exhT <= 0) { exhT = 0.15; fx.spawn('puff', Math.round(carSX()) + (Math.random() < 0.5 ? -12 : 12), Math.round(raceRy0()) - 2, { c: '#d8dce4', r0: 1, r1: 3, vx: rnd(-6, 6), vy: -8, life: 0.28, alpha: 0.4 }); }
          } else exhT = 0;
          if (spin > 0) {
            skidT -= dt;
            if (skidT <= 0) { skidT = 0.065; fx.spawn('puff', Math.round(carSX()) + pick([-17, 17]), Math.round(raceRy0()) - 2, { c: '#e8e8f0', r0: 2, r1: 6, vx: rnd(-20, 20), vy: rnd(-25, -5), life: 0.5 }); }
          } else skidT = 0;
        }
        if (inv <= 0) for (const c of cars) { const d = c.z - z; if (d > RA.ZA && d < RA.ZB && Math.abs(c.x - x) < RA.CW) { crash(c); if (phase !== 'race') return; break; } }
        for (const b of bananas) if (!b.taken && b.z - z < 200 && b.z - z > -60 && Math.abs(b.x - x) < RA.GRAB) grab(b);
        for (const p of peels) if (!p.hit && p.z - z < 200 && p.z - z > -60 && Math.abs(p.x - x) < RA.PEEL) slip(p);
        if (!quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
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
        const hz = (!quiet && ch > RH) ? RA.HZ + Math.round((ch - RH) * 0.62) : RA.HZ;
        const skyDy = Math.round((hz - RA.HZ) * 0.65);
        const zc = z - RA.PZ, base = Math.floor(zc / SEG), f = zc / SEG - base, camY = roadY(z) + RA.CAMH, cK = (i) => segAt(i).curve * RA.CK;
        // the edges of the segments ahead: the road centre bends with the curves (X), rises and falls with the hills (Y)
        let X = 0.5 * cK(base) * (1 - f) * (1 - f), dX = cK(base) * (1 - f); EZ[0] = base * SEG; EX[0] = 0.5 * cK(base) * f * f; EY[0] = segAt(base).y;
        for (let n = 1; n <= RA.DRAW; n++) { EZ[n] = (base + n) * SEG; EX[n] = X; EY[n] = segAt(base + n).y; X += dX + 0.5 * cK(base + n); dX += cK(base + n); }
        const m0 = Math.floor(z / SEG) - base, u0 = z / SEG - (base + m0); const xoP = m0 >= 1 ? EX[m0] + (EX[m0 + 1] - EX[m0]) * u0 : EX[1] * u0;
        const camX = x * RA.RWID * RA.CAMF + xoP;
        for (let n = 0; n <= RA.DRAW; n++) { const d = Math.max(10, EZ[n] - zc), s = RA.D / d; ED[n] = d; SX[n] = 90 + s * (EX[n] - camX); SY[n] = hz + s * (camY - EY[n]); SW[n] = s * RA.RWID; }
        // the sky, the sun, clouds, far hills and the palm line (they slide with the curves)
        ctx.drawImage(raSky(hz + 2), 0, 0);
        mgDiffuse(ctx, 142, 56 + skyDy, 44, 34, '#fff4b0', 0.30, { core: 0.45, coreCol: '#fffce0' });
        P.circ(142, 56 + skyDy, 13, '#fff8d8'); P.circ(142, 56 + skyDy, 10, '#fff2a8'); P.circ(142, 56 + skyDy, 8, '#ffffff');
        for (let k = 0; k < 4; k++) { const cx = ((k * 64 + 20 - skyOff * 0.25 - step * 2) % 256 + 256) % 256 - 38; ROOMS.cloud(P, cx, 44 + skyDy + (k % 2) * 20 + k * 5, 0.5 + (k % 3) * 0.12); }
        const mo = Math.round(((skyOff * 0.5) % 360 + 360) % 360) % 360, to = Math.round((skyOff % 360 + 360) % 360) % 360;
        ctx.drawImage(raMtn(), -mo, hz - 46); ctx.drawImage(raMtn(), 360 - mo, hz - 46); ctx.drawImage(raTrees(), -to, hz - 22); ctx.drawImage(raTrees(), 360 - to, hz - 22);
        if (!quiet) P.r(0, hz - 1, RW, 1, '#fff0c8');
        P.r(0, hz, RW, ch - hz, pal[5][0].g);
        // the road, front to back, row by row; rows already covered by a nearer stretch (a hill crest) are skipped
        let maxy = ch;
        for (let n = 0; n < RA.DRAW; n++) {
          CLIP[n] = maxy; const i = base + n; if (ED[n + 1] <= 12) continue;
          const ya = SY[n + 1], yb = SY[n]; if (ya >= maxy || ya >= yb) continue;
          const y0 = Math.max(0, Math.ceil(ya - 0.5)), y1 = Math.min(maxy, Math.ceil(yb - 0.5)), band = Math.min(5, Math.floor(n / RA.DRAW * 7)), c = pal[band][(((Math.floor(i / RA.RUMB)) % 2) + 2) % 2], lanes = (((Math.floor(i / RA.RUMB)) % 2) + 2) % 2 === 1;
          const fin = i === tr.n, st0 = i === 0;
          for (let y = y0; y < y1; y++) { const t = (yb - y - 0.5) / (yb - ya), cx = SX[n] + (SX[n + 1] - SX[n]) * t, w = SW[n] + (SW[n + 1] - SW[n]) * t, rw = w / 7, gr = w / 16;
            P.r(0, y, RW, 1, c.g); if (lanes && w > 8) { P.r(Math.round(cx - w * 1.45), y, Math.max(1, Math.round(w * 0.14)), 1, '#4ca432'); P.r(Math.round(cx + w * 1.31), y, Math.max(1, Math.round(w * 0.14)), 1, '#4ca432'); }
            P.r(cx - w - rw - gr, y, 2 * (w + rw + gr), 1, '#9c8862'); P.r(cx - w - rw, y, 2 * (w + rw), 1, c.r); P.r(cx - w, y, 2 * w, 1, c.a);
            if (fin) { const q = Math.max(1, (2 * w) / 10), row = (y - y0) < (y1 - y0) / 2 ? 0 : 1; for (let k = 0; k < 10; k++) if ((k + row) % 2) P.r(cx - w + k * q, y, q + 0.5, 1, '#1a1a22'); else P.r(cx - w + k * q, y, q + 0.5, 1, '#f4f4f4'); }
            else if (st0) { if (t > 0.35 && t < 0.65) P.r(cx - w, y, 2 * w, 1, '#f4f4f4'); }
            else if (lanes && w > 10) { const lw = Math.max(1, w / 28); P.r(cx - w / 3 - lw / 2, y, lw, 1, c.l); P.r(cx + w / 3 - lw / 2, y, lw, 1, c.l); } }
          maxy = Math.min(maxy, y0);
        }
        // sprites, back to front (and the car among them)
        const L = [];
        const at = (zw, xu, lift) => { const d = zw - zc; if (d < 120 || d > RA.DRAW * SEG - SEG) return null; const n = Math.floor(zw / SEG) - base; if (n < 0 || n >= RA.DRAW) return null; const u = zw / SEG - (base + n);
          const Xc = EX[n] + (EX[n + 1] - EX[n]) * u, Yc = EY[n] + (EY[n + 1] - EY[n]) * u, s = RA.D / d; return { d, s, k: s / RSP, sx: 90 + s * (Xc + xu * RA.RWID - camX), sy: hz + s * (camY - Yc - (lift || 0)), clip: CLIP[n] }; };
        const put = (img, zw, xu, o) => { const q = at(zw, xu, o && o.lift); if (!q) return; L.push({ d: q.d, img, q, o: o || {} }); };
        for (let n = RA.DRAW - 1; n >= 1; n--) { const i = base + n; if (CLIP[n] <= hz - 40) continue; for (const it of deco(i)) { const zw = i * SEG + SEG / 2;
          if (it.k === 'palm') put(raPalm(it.f), zw, it.x, { sc: 1.6 }); else if (it.k === 'bush') put(raBush(), zw, it.x); else if (it.k === 'board') put(raBoard(), zw, it.x, { sc: 1.4 }); else put(raChev(it.k === 'chevR'), zw, it.x); } }
        for (const gz of [300, tr.len]) { const q = at(gz, 0); if (q && q.d >= RA.PZ + 150) L.push({ d: q.d, q, gate: gz === 300 ? 'start' : 'fin' }); }
        const ban = ART.food('banana'), gold = ARTG.gold(), carsI = raCars();
        for (const b of bananas) if (!b.taken) put(b.gold ? gold : ban, b.z, b.x, { lift: 260 + Math.sin(step * 5 + b.z) * 50, sc: 1.6, shadow: 1 });
        for (const p of peels) put(raPeel(), p.z, p.x, { sc: 1.5 });
        for (const c of cars) put(carsI[c.type % carsI.length], c.z, c.x, { bump: c.bump, carSh: 1 });
        L.push({ d: RA.PZ, me: 1 });
        L.sort((a, b) => b.d - a.d);
        for (const e of L) { if (e.me) { drawMe(ctx, P); continue; } if (e.gate) { gate(P, e.q, e.gate); continue; } spr(ctx, P, e); }
        // nitro speed lines at high speed
        if (phase === 'race' && speed > vmax * 0.85 && !quiet) {
          ctx.save(); ctx.globalAlpha = 0.25 * ((speed / vmax - 0.85) / 0.15); ctx.fillStyle = '#ffffff';
          for (let k = 0; k < 4; k++) { const lx = k < 2 ? 4 + k * 6 : RW - 6 - (k - 2) * 6, ly = hz + 24 + ((Math.floor(step * 40) * 19 + k * 37) % Math.max(40, ch - hz - 32)); P.r(lx, ly, 1, 10, '#ffffff'); }
          ctx.restore();
        }
        // the clock (red and pulsing for the last five seconds, green for a moment after a banana)
        const clockY = ch > RH ? 56 : 17;
        const tS = String(Math.max(0, Math.ceil(time - 1e-6))), low = time <= 5 && phase === 'race', k = 2, w = tS.length * 4 * k - k + 12;
        ctx.globalAlpha = 0.82; P.r(90 - w / 2 - 4, clockY, w + 8, 16, '#2a1a28'); P.r(90 - w / 2 - 3, clockY - 1, w + 6, 18, '#2a1a28'); ctx.globalAlpha = 1;
        const cx0 = Math.round(90 - w / 2); P.circ(cx0 + 4, clockY + 8, 4, '#f4f4f4'); P.circ(cx0 + 4, clockY + 8, 3, low ? '#ff8a96' : '#59c1ff'); P.r(cx0 + 4, clockY + 5, 1, 3, '#2a1a28'); P.r(cx0 + 4, clockY + 8, 2, 1, '#2a1a28');
        const col = flash > 0 ? '#7fff9a' : low ? (Math.floor(step * 4) % 2 ? '#ff5c6c' : '#ffffff') : '#ffffff'; raNum(P, cx0 + 12, clockY + 3, tS, k, col, '#000000');
      },
      down(sx) { finger = true; tx = (sx - 90) / RA.PX; tip(null); },
      move(sx) { if (finger) tx = (sx - 90) / RA.PX; },
      up() { finger = false; tx = nearLane(x); },
      key(k, d) { if (k === 'ArrowLeft' || k === 'KeyA') kl = d; else if (k === 'ArrowRight' || k === 'KeyD') kr = d; else return; if (kl || kr) { tx = null; tip(null); } else tx = nearLane(x); },
      // test hooks
      st: () => ({ phase: phase === 'next' ? 'fin' : phase, z, x, speed, vmax, time, off, crashes, why, len: tr.len, cars: cars.filter((c) => c.z - z > -2500 && c.z - z < 20000).map((c) => ({ dz: c.z - z, x: c.x })), peels: peels.filter((p) => !p.hit && p.z - z > -500).map((p) => ({ dz: p.z - z, x: p.x })) }),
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
      cars = tr.cars.map((c, k) => ({ z: c.z, x: c.x, v: tr.vt, type: (k * 5 + L) % RCOL.length, bump: 0, passed: 0 }));
      bananas = tr.bananas.map((b) => Object.assign({ taken: 0 }, b)); peels = tr.peels.map((p) => Object.assign({ hit: 0 }, p));
      z = 0; x = 0; vx = 0; speed = 0; phase = 'race'; pt = 0; why = null; inv = 0; spin = 0; off = false; tx = null; finger = false; kl = kr = false; skyOff = 0; step = 0; engT = 0; dustT = 0; exhT = 0; skidT = 0; lastSec = Math.ceil(time); flash = 0; mood = null; moodT = 0; overtakes = 0; carSq = mkSpring();
      pal = raPal(); api.prog(0); snd('beepGo');
      if (L === api.st0) tip('Веди пальцем — машина поедет за ним!');
    }
    function moveCars(dt) { // traffic keeps its lane at one speed; a car that catches up with him from behind brakes; a bumped one rolls off onto the shoulder
      for (const c of cars) { if (c.bump > 0) c.bump -= dt;
        if (c.side) { c.x += clamp(c.side * 1.45 - c.x, -2.2 * dt, 2.2 * dt); c.v = Math.max(0, c.v - vmax * 0.5 * dt); }
        let nz = c.z + c.v * dt; if (c.z - z <= RA.ZA && nz - z > RA.ZA && Math.abs(c.x - x) < RA.CW + 0.08) nz = z + RA.ZA - 0.5; c.z = nz;
        if (phase === 'race' && !c.passed && !c.side && c.z < z - 45 && speed > vmax * 0.72) {
          c.passed = 1; overtakes++;
          if (!quiet) api.stars(carSX(), raceRy0() - 18, '#9ce8ff', 2);
          if (overtakes % 3 === 0) { api.bonus(1, carSX(), raceRy0() - 48); flt(carSX(), raceRy0() - 56, 'Обгон! +1'); }
        }
      }
    }
    function crash(c) {
      const ry0 = raceRy0();
      crashes++; inv = RA.INV; spin = 0.5; speed *= 0.25; c.z = Math.max(c.z, z + RA.ZB + 30); c.bump = 0.5; c.side = c.x > 0.01 ? 1 : c.x < -0.01 ? -1 : (x <= 0 ? 1 : -1); mood = 'hurt'; moodT = 0.9; snd('crash');
      gSquish(carSq, 1.24, 0.78, 0.14); api.hitStop(0.045); api.shake(5.5);
      for (let k = 0; k < 10; k++) fx.spawn('crumb', carSX() + rnd(-10, 10), ry0 - 18 + rnd(-4, 4), { c: pick(['#cfcfd8', '#8a8a96', '#ffd23a', '#ffffff']), sz: 2, vx: rnd(-70, 70), vy: rnd(-90, -20), g: 240, life: 0.7 });
      for (let k = 0; k < 5; k++) fx.spawn('puff', carSX() + rnd(-12, 12), ry0 - 10, { c: '#b8b8c4', r0: 2, r1: 7, vx: rnd(-25, 25), vy: rnd(-40, -15), life: 0.7 });
      if (api.hurt()) { why = 'crash'; phase = 'wreck'; mood = 'sad'; moodT = 9; msg('Авария!'); } else flt(carSX(), ry0 - 40, 'Бам!');
    }
    function grab(b) { const ry0 = raceRy0(); b.taken = 1; time += 1; flash = 0.35; const sx = carSX(), sy = ry0 - 44; gSquish(carSq, 0.92, 1.12); api.stars(sx, ry0 - 28, '#ffd23a', b.gold ? 6 : 4); api.ring(sx, ry0 - 24, 4, 18, b.gold ? '#fff080' : '#ffe066', 0.28, 0.6);
      if (b.gold) { api.bonus(2, sx, sy); mood = 'yay'; moodT = 0.6; } else { snd('pop'); flt(sx, sy, '+1 с'); } }
    function slip(p) { p.hit = 1; spin = 0.7; speed *= 0.6; mood = 'hurt'; moodT = 0.7; gSquish(carSq, 1.18, 0.84, -0.16); api.shake(3); snd('skid'); flt(carSX(), raceRy0() - 40, 'Скользко!'); }
    function finish() { phase = 'fin'; pt = 0; const left = time, n = left >= 8 ? 5 : left >= 4 ? 2 : 1; snd('star'); mood = 'yay'; moodT = 3;
      msg('Финиш!', 'осталось ' + Math.floor(left) + ' с' + (n ? ' · +' + n : '')); if (n) api.bonus(n, 90, raceRy0() - 73);
      for (let k = 0; k < 16; k++) fx.spawn('confetti', rnd(20, 160), rnd(60, 120), { c: pick(['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#ffffff']), vx: rnd(-30, 30), vy: rnd(-20, 30), g: 70, drag: 0.8, life: rnd(1, 1.8), wob: 5 }); }
    function spr(ctx, P, e) { const { img, q, o } = e; const k = q.k * (o.sc || 1), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      if (w < 2 && h < 2) return; let sx = Math.round(q.sx - w / 2); const sy = Math.round(q.sy - h); if (sx > RW || sx + w < 0 || sy > q.clip) return; if (o.bump > 0) sx += Math.round(Math.sin(o.bump * 40) * 2 * q.k);
      const clip = sy + h > q.clip; if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, RW, q.clip); ctx.clip(); }
      if (o.shadow) P.shadow(q.sx, q.sy + q.s * (o.lift || 0), Math.max(1, w * 0.4), Math.max(1, w * 0.14), 0.25);
      if (o.carSh) P.shadow(sx + w * 0.5, q.sy - Math.max(0, Math.round(h * 0.04)), Math.max(2, Math.round(w * 0.48)), Math.max(1, Math.round(h * 0.12)), 0.34);
      ctx.drawImage(img, sx, sy, w, h); if (clip) ctx.restore(); }
    function gate(P, q, kind) { const s = q.s, w = s * RA.RWID * 1.22, top = q.sy - s * 2100, bh = Math.max(2, s * 380), pw = Math.max(1, s * 70); if (q.sy - s * 2100 > q.clip || bh > 90) return;
      const cx = q.sx - (s * (x * RA.RWID * RA.CAMF)) * 0, L0 = cx - w, R0 = cx + w; P.r(L0 - pw / 2, top, pw, q.sy - top, '#8a8a96'); P.r(R0 - pw / 2, top, pw, q.sy - top, '#8a8a96');
      const n = 14, cw = (R0 - L0) / n; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) P.r(L0 + k * cw, top + j * bh / 2, cw + 0.5, bh / 2 + 0.5, kind === 'fin' ? ((k + j) % 2 ? '#1a1a22' : '#f4f4f4') : ((k + j) % 2 ? '#e8453c' : '#f4f4f4'));
      if (kind === 'start' && s > 0.02) { const r = Math.max(1, s * 55), gap = s * 150, ly = top + bh + s * 90; P.r(cx - gap - r * 2, ly - r * 1.8, gap * 2 + r * 4, r * 3.6, '#1a1a22'); for (let k = 0; k < 3; k++) P.circ(cx + (k - 1) * gap, ly, r, k === 2 ? '#3fdc7a' : '#4a2a2a'); } }
    function drawMe(ctx, P) { // Абибян in the yellow convertible, from behind: leans into the turns, shakes after a bump, blinks while he can't be hurt
      if (inv > 0 && phase === 'race' && Math.floor(step * 14) % 2) return;
      const lean = Math.max(-1, Math.min(1, vx * 0.42)), wob = spin > 0 ? Math.round(Math.sin(step * 50) * 2.5) : 0, bob = off ? (Math.floor(step * 24) % 2) : (speed > vmax * 0.6 && Math.floor(step * 8) % 5 === 0 ? 1 : 0);
      const sqOff = Math.round((carSq.rot || 0) * 8), sqY = clamp(Math.round((1 - carSq.sy) * 8), -2, 3);
      const sx = Math.round(carSX()) + wob + sqOff, sy = Math.round(raceRy0()) + bob + sqY;
      P.shadow(sx, Math.round(raceRy0()) - 1, 21, 3, 0.34);
      const p = mp(0.3, { back: 1, tail: -1, pose: 'idle', legs: 'stand', hatDx: -Math.round(lean), ear: Math.abs(lean) > 0.35 ? 1 : 0 }, 1); p.hx = Math.round(lean);
      if ((mood === 'yay' && moodT > 0) || phase === 'fin' || phase === 'next') { p.pose = 'up'; const w = Math.sin(step * 8) * 3; p.armL = [-23, -90 + w]; p.armR = [23, -86 - w]; } /* waving both arms over his head */
      ctx.save(); ctx.translate(sx, sy);
      drawM(ctx, p, Math.round(lean * 1.5), -10);
      const steer = lean < -0.25 ? -1 : lean > 0.25 ? 1 : 0;
      const car = raMyCar(steer); ctx.drawImage(car, -24, -26);
      const wf = Math.floor(z * 0.04) & 3;
      for (const tx of [-19 + steer + (steer < 0 ? 1 : 0), 15 + steer + (steer > 0 ? -1 : 0)]) { P.r(tx, -9 + wf, 3, 1, '#585868'); P.r(tx, -5 - wf, 3, 1, '#32323c'); }
      if (speed > vmax * 0.72 && phase === 'race') {
        const ef = Math.floor(step * 24) & 3;
        for (const ex of [-10 + steer, 7 + steer]) { P.r(ex, -2, 2, 1 + (ef & 1), '#ff8a2a'); P.p(ex + (ef === 2 ? 1 : 0), -1 + (ef & 1), '#fff2a8'); }
      }
      if (spin > 0 || off || phase !== 'race') { P.r(-20 + steer, -14, 7, 2, '#ff4a5a'); P.r(13 + steer, -14, 7, 2, '#ff4a5a'); P.r(-19 + steer, -14, 3, 1, '#ffd0d4'); P.r(14 + steer, -14, 3, 1, '#ffd0d4'); }
      ctx.restore();
    }
    function raPal() { return once('raPal', () => { const hz = '#cfe4ee', mixc = (a, b, t) => { const rgb = (c) => [1, 3, 5].map((o) => parseInt(c.slice(o, o + 2), 16)), A = rgb(a), B = rgb(b); const h2 = (v) => Math.round(v).toString(16).padStart(2, '0'); return '#' + h2(A[0] + (B[0] - A[0]) * t) + h2(A[1] + (B[1] - A[1]) * t) + h2(A[2] + (B[2] - A[2]) * t); };
      const P0 = [{ g: '#5fb83e', r: '#e8453c', a: '#6c6c76', l: '#f4f4f4' }, { g: '#56ab36', r: '#f4f4f4', a: '#666670', l: '#f4f4f4' }];
      const out = []; for (let b = 0; b < 6; b++) out.push(P0.map((c) => ({ g: mixc(c.g, hz, b * 0.1), r: mixc(c.r, hz, b * 0.1), a: mixc(c.a, hz, b * 0.1), l: mixc(c.l, hz, b * 0.1) }))); return out; }); }
    return g;
  }
  // =====================================================================
  // 11) «Космо-Абибян» (PS5 Pro) — Chicken-Invaders-style arcade shmup
  // =====================================================================
  const SP_WEAPS = [
    { id: 'banana', name: 'Банан', col: '#ffd23a', dark: '#a86b10', glow: '#fff2a8' },
    { id: 'energy', name: 'Энергетик', col: '#4ae4ff', dark: '#136d9e', glow: '#d8faff' },
    { id: 'kettle', name: 'Пар-мортира', col: '#ff7b36', dark: '#9e2c14', glow: '#ffd6a8' },
  ];
  const SP_BOSSES = [
    { id: 'fridge', name: 'МЕГА-ХОЛОДИЛЬНИК' },
    { id: 'vacuum', name: 'ПЫЛЕСОС MIJIA' },
    { id: 'micro', name: 'КИБЕР-ПЕЧЬ' },
    { id: 'goomba', name: 'КОРОЛЬ-ГУМБА' },
  ];
  const SP_LOOT_FOODS = ['banana', 'pancake', 'pelmeni', 'shawarma', 'icecream', 'cake', 'watermelon', 'burger'];

  function spFlash(src) {
    if (!src._flash) {
      const cv0 = PX.canvas(src.width, src.height), c = cv0.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, src.width, src.height);
      src._flash = cv0;
    }
    return src._flash;
  }

  function spBg(ch = RH) {
    return once('spBg_v122_' + ch, () => tile(RW, ch, (P) => {
      ROOMS.vgrad(P, 0, 0, RW, ch, ['#030510', '#070a1c', '#100c28', '#050612']);
      for (let y = 0; y < ch; y++) for (let x = 0; x < RW; x++) {
        const d1 = Math.hypot((x - 134) / 62, (y - 96) / 48);
        const d2 = Math.hypot((x - 40) / 54, (y - (ch * 0.56)) / 42);
        const bay = PX.bayer(x, y) + 0.5;
        if (d1 < 1.0 && (1.0 - d1) > bay) P.p(x, y, (d1 < 0.55 && (0.55 - d1) / 0.55 > bay) ? '#341e6a' : '#1b103c');
        else if (d2 < 1.0 && (1.0 - d2) > bay) P.p(x, y, (d2 < 0.55 && (0.55 - d2) / 0.55 > bay) ? '#16426c' : '#0d2644');
      }
    }));
  }

  function spPlanetSpr(kind) {
    return once('spPl_v123_' + kind, () => SPX(28, 28, (a) => {
      if (kind === 'ring') {
        a.ell(14, 14, 7.5, 7.5, IT, a.mat('plR', '#d87848', 3));
        a.poly([[1, 16], [9, 12], [19, 12], [27, 16], [19, 19], [9, 19]], IT, a.mat('plRg', '#ffd690', 2));
      } else if (kind === 'lava') {
        a.ell(14, 14, 6.8, 6.8, IT, a.mat('plL', '#4a1c38', 3));
      } else {
        a.ell(14, 14, 6.2, 6.2, IT, a.mat('plM', '#d8c272', 3));
      }
    }, (d) => {
      if (kind === 'ring') { d.hline(8, 20, 10, '#f4a868'); d.hline(7, 21, 12, '#b05830'); d.hline(5, 23, 15, '#ffe8b8'); d.hline(6, 22, 17, '#c89246'); }
      else if (kind === 'lava') { d.px(11, 10, '#ff683a'); d.px(12, 11, '#ffd23a'); d.px(13, 12, '#ff683a'); d.px(15, 13, '#ff4878'); d.px(16, 14, '#ffd23a'); d.px(11, 16, '#ff683a'); d.px(12, 16, '#ffd23a'); }
      else { d.px(11, 10, '#a08438'); d.px(12, 10, '#8a6e28'); d.px(15, 13, '#a08438'); d.px(16, 14, '#8a6e28'); d.px(12, 16, '#a08438'); d.px(10, 12, '#fff4b8'); }
    }));
  }

  function spUpSpr(kind) {
    return once('spUp_v122_' + kind, () => SPX(14, 14, (a) => {
      const col = kind === 'w0' ? '#ffd23a' : kind === 'w1' ? '#4ae4ff' : kind === 'w2' ? '#ff7b36' : kind === 'shield' ? '#3a90ff' : '#ff3a5c';
      a.rbox(1, 1, 13, 13, 3, IT, a.mat('up_' + kind, col, 2));
    }, (d) => {
      d.hline(4, 9, 2, '#ffffff');
      if (kind === 'w0') {
        d.px(8, 4, '#fff8c8'); d.px(8, 5, '#ffffff'); d.px(7, 6, '#ffffff'); d.px(6, 7, '#ffffff'); d.px(5, 8, '#fff8c8'); d.px(4, 8, '#a86b10');
      } else if (kind === 'w1') {
        d.px(7, 4, '#ffffff'); d.px(6, 5, '#ffffff'); d.px(6, 6, '#d8faff'); d.px(7, 6, '#ffffff'); d.px(7, 7, '#ffffff'); d.px(6, 8, '#ffffff');
      } else if (kind === 'w2') {
        d.hline(5, 8, 5, '#ffffff'); d.hline(4, 9, 6, '#ffffff'); d.hline(4, 9, 7, '#ffd6a8'); d.hline(5, 8, 8, '#ffd6a8'); d.px(6, 4, '#ffffff');
      } else if (kind === 'shield') {
        d.hline(5, 8, 4, '#ffffff'); d.hline(4, 9, 5, '#d8f4ff'); d.hline(4, 9, 6, '#d8f4ff'); d.hline(5, 8, 7, '#ffffff'); d.hline(6, 7, 8, '#ffffff');
      } else {
        d.px(6, 4, '#fff4a8'); d.px(7, 4, '#fff4a8'); d.hline(5, 8, 5, '#ffffff'); d.hline(4, 9, 6, '#fff4a8'); d.hline(5, 8, 7, '#ffffff'); d.px(6, 8, '#ffd23a'); d.px(7, 8, '#ffd23a');
      }
    }));
  }

  function spShipBack(bank, tier) {
    return once('spShB_' + bank + '_' + tier, () => SPX(28, 28, (a) => {
      const wx = bank * 2;
      const wing = a.mat('sbW', '#d83834', 2), hull = a.mat('sbH', '#ffd23a', 2), dark = a.mat('sbD', '#1a2644', 2);
      const mt = a.mat('sbM', '#8cd8ff', 2);
      a.poly([[11 + wx, 10], [2 + Math.max(0, bank), 19], [4 + Math.max(0, bank), 23], [12 + wx, 21]], IT, wing);
      a.poly([[17 + wx, 10], [26 + Math.min(0, bank), 19], [24 + Math.min(0, bank), 23], [16 + wx, 21]], IT, wing);
      if (tier >= 2) {
        a.rbox(1 + Math.max(0, bank), 16, 4 + Math.max(0, bank), 22, 1, IT, mt);
        a.rbox(24 + Math.min(0, bank), 16, 27 + Math.min(0, bank), 22, 1, IT, mt);
      }
      if (tier >= 3) {
        a.rbox(5 + Math.max(0, bank), 12, 8 + Math.max(0, bank), 19, 1, IT, hull);
        a.rbox(20 + Math.min(0, bank), 12, 23 + Math.min(0, bank), 19, 1, IT, hull);
      }
      a.poly([[14 + wx, 1], [19 + wx, 12], [18 + wx, 25], [10 + wx, 25], [9 + wx, 12]], IT, hull);
      a.ell(14 + wx, 12, 4.4, 4.8, IT, dark);
    }, (d) => {
      const wx = bank * 2;
      d.px(14 + wx, 2, '#fff8c8'); d.px(14 + wx, 3, '#fff090');
      d.hline(12 + wx, 16 + wx, 8, '#386098');
      d.hline(5 + Math.max(0, bank), 9 + wx, 19, '#fff4e0'); d.hline(19 + wx, 23 + Math.min(0, bank), 19, '#fff4e0');
      if (tier >= 2) { d.px(2 + Math.max(0, bank), 18, '#ffffff'); d.px(25 + Math.min(0, bank), 18, '#ffffff'); }
      if (tier >= 4) { d.px(2 + Math.max(0, bank), 17, '#fff4a8'); d.px(25 + Math.min(0, bank), 17, '#fff4a8'); }
    }));
  }

  function spShipFront(bank, tier) {
    return once('spShF_' + bank + '_' + tier, () => SPX(28, 28, (a) => {
      const wx = bank * 2;
      const hull = a.mat('sfH', '#ffd23a', 2), rim = a.mat('sfR', '#6ee0ff', 2), eng = a.mat('sfE', '#74829c', 2);
      a.poly([[9 + wx, 15], [19 + wx, 15], [18 + wx, 24], [10 + wx, 24]], IT, hull);
      a.rbox(9 + wx, 14, 19 + wx, 16, 1, IT, rim);
      a.rbox(11 + wx, 22, 17 + wx, 25, 1, IT, eng);
    }, (d) => {
      const wx = bank * 2;
      d.hline(11 + wx, 17 + wx, 15, '#d8f8ff');
      d.hline(11 + wx, 17 + wx, 16, '#26385c');
      d.px(12 + wx, 17, '#ff5a5a'); d.px(14 + wx, 17, '#64ff90'); d.px(16 + wx, 17, '#ffd23a');
      d.hline(12 + wx, 16 + wx, 23, '#b8c4da');
    }));
  }

  function spEnemySpr(kind, fr, dmg) {
    return once('spEn_v122_' + kind + '_' + fr + '_' + (dmg || 0), () => {
      if (kind === 'pigeon') {
        const wy = [0, -2, 0, 2][fr % 4];
        return SPX(18, 16, (a) => {
          const body = a.mat('pgB', '#9ca8ba', 2), wing = a.mat('pgW', '#6e7c92', 2);
          a.poly([[2, 7 + wy], [7, 5], [7, 10], [1, 10 + wy]], IT, wing);
          a.poly([[16, 7 + wy], [11, 5], [11, 10], [17, 10 + wy]], IT, wing);
          a.ell(9, 8, 4.2, 4.8, IT, body);
          a.ell(9, 4.5, 2.8, 2.5, IT, body);
        }, (d) => {
          d.px(8, 6, '#58c898'); d.px(10, 6, '#b868e8');
          d.px(8, 4, '#18141c'); d.px(10, 4, '#18141c'); d.px(9, 5, '#ffb83a');
          d.px(7, 13, '#ff7888'); d.px(11, 13, '#ff7888');
        });
      }
      if (kind === 'washer') {
        return SPX(18, 18, (a) => {
          const cab = a.mat('wsC', dmg ? '#c4d2e0' : '#eef4fa', 2), drum = a.mat('wsD', '#3278b8', 2);
          a.rbox(2, 1, 16, 17, 2, IT, cab);
          a.ell(9, 10, 4.4, 4.4, IT, drum);
        }, (d) => {
          d.hline(4, 13, 3, '#98aac0');
          d.px(4, 2, '#ff5050'); d.px(13, 2, '#50e898');
          const sx = [7, 10, 10, 7][fr % 4], sy = [8, 8, 11, 11][fr % 4];
          d.px(sx, sy, '#c8f0ff'); d.px(9, 10, '#ffffff');
          if (dmg) {
            d.px(5, 6, '#1a2030'); d.px(6, 7, '#1a2030'); d.px(12, 13, '#1a2030');
            if (fr % 2) { d.px(4, 5, '#ffd23a'); d.px(14, 12, '#ffd23a'); }
          }
        });
      }
      if (kind === 'mosq') {
        const wy = fr % 2 ? -2 : 2;
        return SPX(16, 16, (a) => {
          const body = a.mat('mqB', '#5a4458', 2), wing = a.mat('mqW', '#c8e4ff', 2);
          a.ell(4, 5 + wy, 3.2, 1.8, IT, wing);
          a.ell(12, 5 + wy, 3.2, 1.8, IT, wing);
          a.ell(8, 8, 2.6, 4.4, IT, body);
        }, (d) => {
          d.px(7, 5, '#ff4050'); d.px(9, 5, '#ff4050');
          d.px(8, 12, '#ff6878'); d.px(8, 13, '#ffe0e0');
          d.px(5, 11, '#3c2c3a'); d.px(11, 11, '#3c2c3a');
        });
      }
      if (kind === 'kettle') {
        return SPX(18, 16, (a) => {
          const steel = a.mat('ktS', '#6ea4d8', 2), lid = a.mat('ktL', '#2c4260', 2);
          a.poly([[5, 4], [13, 4], [15, 13], [3, 13]], IT, steel);
          a.rbox(5, 2, 13, 5, 1, IT, lid);
          a.poly([[13, 6], [17, 7], [14, 11]], IT, lid);
          a.poly([[4, 6], [1, 5], [4, 9]], IT, steel);
        }, (d) => {
          d.hline(6, 12, 12, '#ff6838');
          d.px(7 + (fr % 2), 9, '#d8f4ff'); d.px(10, 8, '#ffffff');
          if (fr % 2) { d.px(2, 3, '#e8f6ff'); d.px(1, 2, '#b8dcf8'); }
        });
      }
      if (kind === 'coco') {
        const base = once('spCocoBase_' + (dmg || 0), () => SPX(16, 16, (a) => {
          a.ell(8, 8, 6.2, 5.6, IT, a.mat('ccB', '#7b4c28', 3));
        }, (d) => {
          d.px(6, 5, '#462612'); d.px(9, 6, '#462612'); d.px(7, 8, '#462612');
          d.px(11, 10, '#a86c3c');
          if (dmg) {
            d.px(7, 6, '#fff8e8'); d.px(8, 7, '#fff8e8'); d.px(9, 7, '#fff8e8');
            d.px(6, 7, '#2a1608'); d.px(10, 8, '#2a1608');
          }
        }));
        return rot90('spCocoR_' + (dmg || 0) + '_' + (fr % 4), base, fr % 4);
      }
      return SPX(18, 14, (a) => {
        const fur = a.mat('msF', '#e6dde6', 2), ear = a.mat('msE', '#ff90b8', 2), sled = a.mat('msS', '#5ae0ff', 2);
        a.rbox(2, 9, 16, 12, 1, IT, sled);
        a.ell(9, 7, 4.8, 3.2, IT, fur);
        a.ell(6, 3.5, 2.2, 2.2, IT, ear);
        a.ell(12, 3.5, 2.2, 2.2, IT, ear);
      }, (d) => {
        d.px(7, 6, '#201828'); d.px(11, 6, '#201828'); d.px(9, 7, '#ff6090');
        d.px(fr % 2 ? 1 : 2, 10, '#ffffff'); d.px(fr % 2 ? 16 : 15, 10, '#ffffff');
      });
    });
  }

  function spBossSpr(id, fr, p2) {
    const f4 = fr & 3;
    return once('spBs_v132_' + id + '_' + f4 + '_' + (p2 ? 1 : 0), () => {
      if (id === 'fridge') {
        const sh = f4 === 1 ? -1 : f4 === 3 ? 1 : 0;
        return SPX(44, 40, (a) => {
          const body = a.mat('bfB', p2 ? '#b4d0ec' : '#d8eaf8', 3), core = a.mat('bfC', p2 ? ((f4 & 1) ? '#ff5078' : '#ff809a') : ((f4 & 1) ? '#4ae4ff' : '#7af0ff'), 2);
          const trim = a.mat('bfT', '#5c7898', 2);
          a.rbox(8, 2, 36, 38, 3, IT, body);
          a.rbox(2, 10 + sh, 9, 26 + sh, 2, IT, trim);
          a.rbox(35, 10 - sh, 42, 26 - sh, 2, IT, trim);
          a.rbox(14, 12, 30, 26, 2, IT, core);
        }, (d) => {
          d.hline(10, 34, 10, '#6a88a8');
          d.hline(11, 13, 13, '#5c7898'); d.hline(11, 13, 15 + (f4 & 1), '#8cb8e0');
          if (f4 === 3) { d.hline(17, 19, 17, '#1a2030'); d.hline(24, 26, 17, '#1a2030'); }
          else { d.px(18, 17, '#ffffff'); d.px(25, 17, '#ffffff'); }
          d.hline(17, 26, 21, p2 ? '#ffccd8' : '#d8f8ff');
          if (f4 === 1 || f4 === 2) { d.px(19, 22, '#ffffff'); d.px(24, 22, '#ffffff'); }
          d.px(14, 5, '#ff98b8'); d.px(16, 5, '#ff98b8'); d.px(15, 6, '#f4eef4');
          if (p2) { d.px(11, 8, '#1a2030'); d.px(12, 9, '#1a2030'); d.px(31, 30, '#1a2030'); d.px(32, 31, '#1a2030'); if (f4 & 1) { d.px(21, 15, '#fff4a8'); d.px(22, 16, '#ff3a68'); } }
        });
      }
      if (id === 'vacuum') {
        return SPX(40, 34, (a) => {
          const shell = a.mat('bvS', p2 ? '#44324e' : '#303848', 3), lid = a.mat('bvL', p2 ? '#ff4a68' : '#44d8ff', 2);
          a.ell(20, 17, 17.5, 13.5, IT, shell);
          a.ell(20, 14, 7.2, 5.2, IT, lid);
        }, (d) => {
          const bx = [0, 1, 2, 1][f4], lx = [16, 19, 23, 20][f4];
          d.hline(4 + bx, 7 + bx, 21 + (f4 & 1), '#a8e8ff'); d.hline(33 - bx, 36 - bx, 21 + ((f4 + 1) & 1), '#a8e8ff');
          d.px(lx, 13, '#ffffff'); d.px(16, 14, f4 === 0 ? '#ffffff' : '#9ce8ff'); d.px(24, 14, f4 === 2 ? '#ffffff' : '#9ce8ff');
          d.hline(16, 24, 21, p2 ? ((f4 & 1) ? '#ff6a80' : '#ffd23a') : ((f4 & 1) ? '#74f0ff' : '#ffffff'));
          if (p2) { d.px(9 + (f4 & 1), 11, '#ffd23a'); d.px(30 - (f4 & 1), 12, '#ffd23a'); }
        });
      }
      if (id === 'micro') {
        return SPX(42, 32, (a) => {
          const box = a.mat('bmB', '#8a96a8', 3), win = a.mat('bmW', p2 ? '#ff5840' : '#ff9838', 2), pnl = a.mat('bmP', '#263040', 2);
          a.rbox(2, 3, 40, 29, 3, IT, box);
          a.rbox(5, 7, 29, 25, 2, IT, win);
          a.rbox(31, 7, 37, 25, 1, IT, pnl);
        }, (d) => {
          d.px(34, 10, p2 ? '#ff4050' : (f4 & 1 ? '#5eff8a' : '#a8ffc0'));
          d.px(34, 14, f4 === 2 ? '#ffffff' : '#ffd23a'); d.px(34, 18, f4 === 0 ? '#ffffff' : '#59c1ff');
          const gx = [10, 14, 19, 15][f4];
          d.hline(gx, gx + 4, 16, '#fff8c8'); d.hline(10, 24, 21, '#ffd690');
          d.hline(9, 11, 9 + (f4 & 1), '#ffe8b8');
          if (p2) { d.px(8, 10, '#18141c'); d.px(9, 11, '#18141c'); d.px(24, 12, '#18141c'); if (f4 === 1) d.px(16, 13, '#fff8c8'); }
        });
      }
      const cy = f4 === 1 || f4 === 3 ? 1 : 0, lfY = f4 === 0 ? 29 : 31, rfY = f4 === 2 ? 29 : 31;
      return SPX(40, 36, (a) => {
        const cap = a.mat('bgC', p2 ? '#a83424' : '#c05828', 3), stem = a.mat('bgS', '#ecc898', 2), cr = a.mat('bgK', '#ffd23a', 2);
        a.poly([[12, 8 + cy], [15, 2 + cy], [20, 6 + cy], [25, 2 + cy], [28, 8 + cy]], IT, cr);
        a.ell(20, 17 + cy, 16.5, 10.5, IT, cap);
        a.rbox(12, 23, 28, 33, 2, IT, stem);
        a.rbox(7, lfY, 16, lfY + 4, 2, IT, a.mat('bgF', '#3a2216', 2));
        a.rbox(24, rfY, 33, rfY + 4, 2, IT, a.mat('bgF2', '#3a2216', 2));
      }, (d) => {
        d.hline(14, 17, 15 + cy, '#ffffff'); d.hline(23, 26, 15 + cy, '#ffffff');
        d.px(16, 16 + cy, p2 ? '#ff3048' : '#18141c'); d.px(24, 16 + cy, p2 ? '#ff3048' : '#18141c');
        d.px(14, 20 + cy - (f4 & 1), '#fff4e0'); d.px(26, 20 + cy - (f4 & 1), '#fff4e0');
        d.px(20, 5 + cy, f4 === 2 ? '#fff4b8' : '#ff4878');
        if (p2 && (f4 & 1)) { d.px(11, 13 + cy, '#ffd23a'); d.px(29, 13 + cy, '#ffd23a'); }
      });
    });
  }
  function Space() {
    let px = 90, py = 264, vx = 0, bank = 0;
    let bullets = [], eBullets = [], enemies = [], ups = [], loots = [], exps = [], stars = [], planets = [];
    let boss = null, finger = null, step = 0, fireT = 0, warnT = 0;
    let clearActive = false, clearEl = 0, clearMin = 1.1, clearMax = 3.8;
    let wt = 0, tier = 1, shield = 0, bombs = 1, bombCharge = 0, combo = 0, comboT = 0;
    let cheerT = 0, hurtT = 0, invT = 0, bombFlashT = 0, bombX = 90, bombY = 260, courierT = 0, muzzleT = 0;
    let waveIdx = 0, totalWaves = 2;
    const keys = { L: 0, R: 0, U: 0, D: 0 };
    const shipSp = mkSpring();
    const ch0 = () => (!quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const minY = () => (ch0() > RH ? 64 : 40);
    const maxY = () => (ch0() > RH ? ch0() - 68 : 260);
    const bombBtnPos = () => ({ x: RW - 18, y: ch0() > RH ? ch0() - 38 : ch0() - 30, r: 12 });

    function addExp(x, y, col, big) {
      if (exps.length >= 28) exps.shift();
      exps.push({ x, y, t: 0, dur: big ? 0.44 : 0.28, col: col || '#ffd23a', big: !!big });
      api.dust(x, y, col || '#ff8a3a', big ? 10 : 5);
    }

    function dropPod(x, y, forceKind) {
      if (ups.length >= 8) return;
      let kind = forceKind;
      if (!kind) {
        const r = Math.random();
        if (r < 0.27) kind = 'w0';
        else if (r < 0.54) kind = 'w1';
        else if (r < 0.81) kind = 'w2';
        else if (r < 0.91 && shield === 0) kind = 'shield';
        else kind = 'bomb';
      }
      if (kind === 'shield' && shield > 0) kind = 'w' + ((Math.random() * 3) | 0);
      ups.push({ x: clamp(x, 14, RW - 14), y, vy: 36, ph: rnd(0, 6), kind });
    }

    function dropLoot(x, y, isCoin) {
      if (loots.length >= 26) return;
      const food = isCoin ? null : SP_LOOT_FOODS[(Math.random() * SP_LOOT_FOODS.length) | 0];
      loots.push({ x: clamp(x, 10, RW - 10), y, vx: rnd(-24, 24), vy: rnd(-46, -24), food, t: 0 });
    }

    function startClearWindow(isBoss) {
      clearActive = true;
      clearEl = 0;
      clearMin = isBoss ? 1.6 : 1.1;
      clearMax = isBoss ? 4.4 : 3.8;
      cheerT = isBoss ? 1.8 : 1.1;
    }

    function triggerBomb() {
      if (bombs <= 0 || bombFlashT > 0.1 || api.over_) return false;
      bombs--;
      bombFlashT = 0.55; bombX = px; bombY = py;
      eBullets = [];
      snd('spBomb');
      api.addTrauma(0.78);
      api.hitStop(0.055);
      api.ring(px, py, 8, 170, '#ffd23a', 0.42);
      api.ring(px, py, 4, 120, '#ffffff', 0.28);
      flt(px, py - 18, 'МЕГА-БОМБА!');
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.hp -= 6;
        e.hitF = 0.14;
        if (e.hp <= 0) killEnemy(i, true);
      }
      if (boss) {
        const bDmg = Math.max(8, Math.min(20, Math.round(boss.maxHp * 0.16)));
        damageBoss(bDmg, boss.x, boss.y);
      }
      return true;
    }

    function damageBoss(dmg, hx, hy) {
      if (!boss || boss.enterT > 0) return;
      if (boss.turrets && boss.turrets.length) {
        for (const t of boss.turrets) {
          if (t.hp > 0 && Math.abs(hx - (boss.x + t.dx)) < 12) {
            t.hp -= dmg; t.hitF = 0.12;
            api.stars(boss.x + t.dx, boss.y + t.dy, '#59c1ff', 4);
            if (t.hp <= 0) {
              snd('spBoom', 1);
              addExp(boss.x + t.dx, boss.y + t.dy, '#59c1ff', true);
              flt(boss.x + t.dx, boss.y - 10, 'Турель!');
              dropPod(boss.x + t.dx, boss.y + 8);
            }
            return;
          }
        }
      }
      const hadP2 = boss.p2;
      boss.hp -= dmg;
      boss.hitF = 0.09;
      api.stars(hx, hy, '#ffd23a', 2);
      api.prog(Math.max(0, Math.min(1, 1 - boss.hp / boss.maxHp)));
      if (!hadP2 && boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
        boss.p2 = true;
        snd('spWarn');
        api.shake(3.5);
        api.hitStop(0.04);
        addExp(boss.x, boss.y, '#ff5c6c', true);
        flt(boss.x, boss.y - 16, 'ФАЗА 2!');
      }
      if (boss.hp <= 0) {
        const bx = boss.x, by = boss.y;
        boss = null;
        eBullets = [];
        snd('spBoom', 1);
        api.addTrauma(0.95);
        api.hitStop(0.06);
        for (let k = 0; k < 4; k++) addExp(bx + rnd(-16, 16), by + rnd(-12, 12), k % 2 ? '#ffd23a' : '#ff6848', true);
        api.ring(bx, by, 6, 84, '#fff2a8', 0.45);
        for (let k = 0; k < 6; k++) dropLoot(bx + rnd(-16, 16), by + rnd(-8, 8), false);
        for (let k = 0; k < 2; k++) dropLoot(bx + rnd(-14, 14), by + rnd(-6, 6), true);
        dropPod(bx - 12, by, 'w' + ((wt + 1) % 3));
        dropPod(bx + 12, by, 'bomb');
        const bossBonus = Math.min(5, 2 + Math.floor(api.level / 6));
        api.bonus(bossBonus, bx, by);
        flt(bx, by - 14, 'БОСС ПОВЕРЖЕН!');
        startClearWindow(true);
      }
    }

    function killEnemy(idx, fromBomb) {
      const e = enemies[idx];
      if (!e) return;
      enemies.splice(idx, 1);
      snd('spBoom', e.maxHp >= 3 ? 1 : 0);
      addExp(e.x, e.y, e.kind === 'washer' ? '#59c1ff' : e.kind === 'coco' ? '#d89048' : '#ffd23a', e.maxHp >= 3);
      if (!fromBomb && e.maxHp >= 3) api.hitStop(e.maxHp >= 4 ? 0.035 : 0.025);
      if (e.kind === 'coco' && api.level >= 5 && !fromBomb) {
        const shardSpd = 68 * (1 - easeOf('space') * 0.35);
        spawnEBullet(e.x, e.y, -42, shardSpd, { kind: 'dot' });
        spawnEBullet(e.x, e.y, 42, shardSpd, { kind: 'dot' });
      }
      if (e.kind === 'mouse') {
        dropPod(e.x, e.y, 'w' + ((wt + (Math.random() < 0.5 ? 0 : 1)) % 3));
        dropLoot(e.x, e.y, true);
        flt(e.x, e.y - 8, 'Курьер!');
        api.bonus(2, e.x, e.y);
      } else {
        if (Math.random() < (e.maxHp >= 2 ? 0.28 : 0.11)) dropPod(e.x, e.y);
        if (e.maxHp >= 2 && Math.random() < 0.12) dropLoot(e.x, e.y, true);
        else if (Math.random() < 0.58) dropLoot(e.x, e.y, false);
      }
    }

    function spawnEBullet(x, y, vx0, vy0, opts) {
      if (eBullets.length >= 68) return;
      const o = opts || {};
      eBullets.push({
        x, y, vx: vx0, vy: vy0, t: 0,
        kind: o.kind || 'dot',
        waveAmp: o.waveAmp || 0,
        waveFreq: o.waveFreq || 6.5,
        bounces: o.bounces || 0,
      });
    }

    function spawnWave(L, idx) {
      enemies = [];
      const ez = easeOf('space');
      const patterns = ['grid', 'swoop', 'meteor', 'ring', 'pincer'];
      const pat = patterns[(L - 1 + idx) % patterns.length];
      const baseY = minY() + 20;
      const spdMul = (1 + Math.min(1.5, (L - 1) * 0.065)) * (1 - ez * 0.35);
      const gruntHp = 1 + Math.floor((L - 1) / 3);
      const armorHp = 2 + Math.floor((L - 1) / 2);
      const cocoHp = 2 + Math.floor(L / 2);
      const shootCd = Math.max(0.42, 1 - (L - 1) * 0.038) * (1 + ez * 0.45);

      if (pat === 'grid') {
        const cols = 5, rows = L >= 9 ? 4 : L >= 3 ? 3 : 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const kind = r === 0 ? (L >= 2 ? 'washer' : 'pigeon') : (r === 1 && L >= 4 && c % 2 === 0 ? 'kettle' : (c % 2 ? 'pigeon' : 'mosq'));
          const hp = (kind === 'washer' || kind === 'kettle') ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: 30 + c * 30, y: baseY - 36 - r * 20, tx: 30 + c * 30, ty: baseY + r * 20, vx: 22 * spdMul, vy: 0, hp, maxHp: hp, shootT: rnd(0.9, 2.2) * shootCd, ph: c * 0.5 + r, hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'swoop') {
        const n = Math.min(14, 7 + L);
        for (let i = 0; i < n; i++) {
          const kind = i % 3 === 0 ? 'kettle' : 'mosq';
          const hp = kind === 'kettle' ? armorHp : gruntHp;
          const side = i % 2 ? -1 : 1, k = i >> 1;
          enemies.push({ kind, pat, x: side < 0 ? (-10 - k * 14) : (RW + 10 + k * 14), y: baseY + 12 + (i % 7) * 12, vx: -side * 48 * spdMul, vy: 0, hp, maxHp: hp, shootT: rnd(0.8, 1.9) * shootCd, ph: i * 0.6, hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'meteor') {
        const n = Math.min(14, 6 + L);
        for (let i = 0; i < n; i++) {
          enemies.push({ kind: 'coco', pat, x: rnd(16, RW - 16), y: minY() - 16 - i * 24, vx: rnd(-22, 22), vy: (38 + L * 2.5) * (1 - ez * 0.35), hp: cocoHp, maxHp: cocoHp, shootT: 99, ph: rnd(0, 6), hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'ring') {
        const n = Math.min(12, 8 + Math.floor(L / 3));
        for (let i = 0; i < n; i++) {
          const kind = i % 2 ? 'pigeon' : 'kettle';
          const hp = kind === 'kettle' ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: 90, y: baseY + 26, ang: (i * Math.PI * 2) / n, rad: 44, hp, maxHp: hp, shootT: rnd(1.0, 2.2) * shootCd, ph: i * 0.4, hitF: 0, tel: 0, alt: 0 });
        }
      } else {
        const n = Math.min(12, 8 + Math.floor(L / 3) * 2);
        const half = n >> 1;
        for (let i = 0; i < n; i++) {
          const side = i < half ? -1 : 1, k = i % half;
          const kind = k === 0 ? 'washer' : k % 2 === 0 ? 'kettle' : 'mosq';
          const hp = (kind === 'washer' || kind === 'kettle') ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: side < 0 ? -12 - k * 16 : RW + 12 + k * 16, y: baseY + (k % 4) * 18, vx: -side * 42 * spdMul, vy: 8 * spdMul, hp, maxHp: hp, shootT: rnd(0.9, 2.0) * shootCd, ph: k * 0.7, hitF: 0, tel: 0, alt: 0 });
        }
      }
    }

    function spawnBoss(L) {
      const bi = (Math.floor(L / 3) - 1) % SP_BOSSES.length;
      const spec = SP_BOSSES[bi];
      const maxHp = Math.round(32 + L * 9 + Math.max(0, L - 6) * 5);
      boss = {
        id: spec.id, name: spec.name,
        x: 90, y: minY() - 24, ty: minY() + 44, enterT: 0.75,
        vx: (36 + L * 1.8), hp: maxHp, maxHp, p2: false,
        shootT: 0.9, hitF: 0, ang: 0,
        atk: 0, atkStep: 0, telT: 0, dashState: 0, dashTx: 90, dashTy: minY() + 44,
        lanes: null, stompX: null, ringDelay: 0,
        turrets: spec.id === 'fridge' ? [{ dx: -18, dy: 4, hp: 6 + L, maxHp: 6 + L, hitF: 0 }, { dx: 18, dy: 4, hp: 6 + L, maxHp: 6 + L, hitF: 0 }] : null,
      };
      warnT = 1.1;
      tip(null);
      snd('spWarn');
      msg('ВНИМАНИЕ! БОСС!', spec.name);
    }

    function firePlayer() {
      const w = SP_WEAPS[wt];
      const sx = Math.round(px) + bank * 2, sy = Math.round(py) - 13;
      const addB = (ox, oy, vx0, vy0, dmg, pierceLeft, splash) => {
        if (bullets.length < 48) bullets.push({ x: sx + ox, y: sy + oy, vx: vx0, vy: vy0, dmg, pierceLeft: pierceLeft || 0, hitSet: null, splash: splash || 0, col: w.col, glow: w.glow });
      };
      if (wt === 0) {
        if (tier === 1) addB(0, 0, 0, -235, 1);
        else if (tier === 2) { addB(-5, 2, -16, -235, 1); addB(5, 2, 16, -235, 1); }
        else if (tier === 3) { addB(0, -1, 0, -242, 1); addB(-6, 3, -38, -230, 1); addB(6, 3, 38, -230, 1); }
        else { addB(0, -2, 0, -248, 1); addB(-5, 1, -28, -236, 1); addB(5, 1, 28, -236, 1); addB(-9, 5, -62, -220, 1); addB(9, 5, 62, -220, 1); }
      } else if (wt === 1) {
        if (tier === 1) addB(0, -2, 0, -280, 0.95, 2);
        else if (tier === 2) { addB(-5, 0, 0, -285, 1.0, 2); addB(5, 0, 0, -285, 1.0, 2); }
        else if (tier === 3) { addB(0, -3, 0, -295, 1.1, 2); addB(-7, 2, -12, -285, 0.95, 2); addB(7, 2, 12, -285, 0.95, 2); }
        else { addB(-3, -2, 0, -305, 1.15, 2); addB(3, -2, 0, -305, 1.15, 2); addB(-9, 3, -18, -290, 0.95, 2); addB(9, 3, 18, -290, 0.95, 2); }
      } else {
        const spR = 16 + tier * 4;
        if (tier === 1) addB(0, 0, 0, -195, 1.5, 0, spR);
        else if (tier === 2) { addB(-6, 2, -14, -198, 1.4, 0, spR); addB(6, 2, 14, -198, 1.4, 0, spR); }
        else if (tier === 3) { addB(0, -2, 0, -205, 1.7, 0, spR); addB(-8, 4, -36, -192, 1.3, 0, spR - 4); addB(8, 4, 36, -192, 1.3, 0, spR - 4); }
        else { addB(-4, -1, -10, -210, 1.6, 0, spR); addB(4, -1, 10, -210, 1.6, 0, spR); addB(-10, 4, -46, -195, 1.4, 0, spR - 4); addB(10, 4, 46, -195, 1.4, 0, spR - 4); }
      }
      muzzleT = 0.055;
      snd('spLaser', wt);
      gSquish(shipSp, 1.07, 0.92, 0);
    }

    function executeBossAttack(ez) {
      if (!boss) return;
      const L = api.level;
      const bSpd = (92 + Math.min(88, L * 4.5)) * (boss.p2 ? 1.18 : 1) * (1 - ez * 0.38);
      const cdBase = Math.max(0.55, 1 - L * 0.025) * (1 + ez * 0.4);
      const atk = boss.atk % 3;

      if (boss.id === 'fridge') {
        if (atk === 0) {
          const n = boss.p2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const ang = Math.PI * 0.5 + (i - (n - 1) / 2) * 0.28;
            spawnEBullet(boss.x, boss.y + 16, Math.cos(ang) * bSpd, Math.sin(ang) * bSpd, { kind: 'ice' });
          }
          if (boss.turrets) for (const t of boss.turrets) if (t.hp > 0) {
            const a = Math.atan2(py - (boss.y + t.dy), px - (boss.x + t.dx));
            spawnEBullet(boss.x + t.dx, boss.y + t.dy + 6, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'ice' });
          }
          boss.shootT = (boss.p2 ? 0.72 : 1.0) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (!boss.lanes) {
            boss.lanes = [clamp(px - 22, 18, RW - 18), clamp(px + 22, 18, RW - 18)];
            boss.telT = 0.55;
            boss.atkStep = 0;
            boss.shootT = 0.55;
            return;
          }
          for (const lx of boss.lanes) spawnEBullet(lx, boss.y + 18, 0, bSpd * 1.45, { kind: 'ice' });
          boss.atkStep++;
          if (boss.atkStep < 3) { boss.shootT = 0.14; return; }
          boss.lanes = null;
          boss.shootT = (boss.p2 ? 0.85 : 1.1) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else {
          const dens = boss.p2 ? 12 : 8;
          boss.ang += 0.32;
          for (let i = 0; i < dens; i++) {
            const a = boss.ang + (i * Math.PI * 2) / dens;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.85, Math.sin(a) * bSpd * 0.85, { kind: 'ice' });
          }
          if (boss.p2 && boss.ringDelay <= 0) {
            boss.ringDelay = 0.28;
          }
          boss.shootT = (boss.p2 ? 0.85 : 1.15) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else if (boss.id === 'vacuum') {
        if (atk === 0) {
          const arm = boss.p2 ? 6 : 4;
          boss.ang += 0.42;
          for (let i = 0; i < arm; i++) {
            const a = boss.ang + (i * Math.PI * 2) / arm;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'zap' });
          }
          boss.atkStep++;
          if (boss.atkStep < (boss.p2 ? 4 : 3)) { boss.shootT = 0.14; return; }
          boss.atkStep = 0;
          boss.shootT = (boss.p2 ? 0.78 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (boss.dashState === 0) {
            boss.dashState = 1;
            boss.telT = 0.5;
            boss.dashTx = clamp(px, 26, RW - 26);
            boss.dashTy = Math.max(boss.ty + 40, py - 72);
            boss.shootT = 0.5;
            return;
          }
        } else {
          const dens = boss.p2 ? 14 : 10;
          boss.ang += 0.28;
          for (let i = 0; i < dens; i++) {
            const a = boss.ang + (i * Math.PI * 2) / dens;
            if (Math.sin(a) > 0.1 || boss.p2) spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.84, Math.sin(a) * bSpd * 0.84, { kind: 'bubble' });
          }
          if (boss.p2) {
            const aim = Math.atan2(py - boss.y, px - boss.x);
            for (let k = -1; k <= 1; k++) spawnEBullet(boss.x, boss.y + 10, Math.cos(aim + k * 0.16) * bSpd * 1.15, Math.sin(aim + k * 0.16) * bSpd * 1.15, { kind: 'zap' });
          }
          boss.shootT = (boss.p2 ? 0.82 : 1.1) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else if (boss.id === 'micro') {
        if (atk === 0) {
          const n = boss.p2 ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const ox = (i - (n - 1) / 2) * 18;
            spawnEBullet(clamp(boss.x + ox, 12, RW - 12), boss.y + 12, 0, bSpd * 0.88, { kind: 'wave', waveAmp: 46, waveFreq: 6.5 });
          }
          boss.shootT = (boss.p2 ? 0.78 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          boss.ang += 0.45;
          for (let k = -2; k <= 2; k++) {
            const a = Math.PI * 0.5 + Math.sin(boss.ang) * 0.28 + k * 0.22;
            spawnEBullet(boss.x + k * 6, boss.y + 12, Math.cos(a) * bSpd, Math.sin(a) * bSpd, { kind: 'wave', waveAmp: boss.p2 ? 26 : 0, waveFreq: 5.5 });
          }
          if (boss.p2) {
            for (let k = -1; k <= 1; k++) {
              const a = Math.PI * 0.5 - Math.sin(boss.ang) * 0.28 + k * 0.28;
              spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'wave' });
            }
          }
          boss.shootT = (boss.p2 ? 0.72 : 1.0) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else {
          for (let k = 0; k < (boss.p2 ? 8 : 6); k++) {
            const a = Math.PI * 0.15 + (k / ((boss.p2 ? 8 : 6) - 1)) * Math.PI * 0.7;
            spawnEBullet(boss.x, boss.y + 10, Math.cos(a) * bSpd * 0.9, Math.sin(a) * bSpd * 0.9, { kind: 'steam' });
          }
          if (enemies.length < 4) {
            const mk = boss.p2 ? 'kettle' : 'mosq';
            const hp = mk === 'kettle' ? 2 + Math.floor(L / 3) : 1 + Math.floor(L / 4);
            enemies.push({ kind: mk, pat: 'swoop', x: boss.x - 18, y: boss.y + 10, vx: -34, vy: 18, hp, maxHp: hp, shootT: 1.1, ph: 0, hitF: 0, tel: 0, alt: 0 });
            enemies.push({ kind: mk, pat: 'swoop', x: boss.x + 18, y: boss.y + 10, vx: 34, vy: 18, hp, maxHp: hp, shootT: 1.1, ph: 2, hitF: 0, tel: 0, alt: 0 });
          }
          boss.shootT = (boss.p2 ? 0.9 : 1.2) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else {
        // goomba
        if (atk === 0) {
          const n = boss.p2 ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const a = Math.PI * 0.22 + (i / (n - 1)) * Math.PI * 0.56;
            spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 1.04, Math.sin(a) * bSpd * 1.04, { kind: 'spore', bounces: 1 });
          }
          boss.shootT = (boss.p2 ? 0.76 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (boss.dashState === 0) {
            boss.dashState = 1;
            boss.telT = 0.55;
            boss.stompX = boss.x;
            boss.dashTx = boss.x;
            boss.dashTy = Math.max(boss.ty + 50, py - 56);
            boss.shootT = 0.55;
            return;
          }
        } else {
          const aim = Math.atan2(py - boss.y, px - boss.x);
          const cnt = boss.p2 ? 5 : 3;
          for (let i = 0; i < cnt; i++) {
            const a = aim + (i - (cnt - 1) / 2) * 0.2;
            spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 1.08, Math.sin(a) * bSpd * 1.08, { kind: 'dot' });
          }
          if (enemies.length < 4) {
            const mk = boss.p2 ? 'coco' : 'pigeon';
            const hp = 1 + Math.floor(L / 4);
            enemies.push({ kind: mk, pat: mk === 'coco' ? 'meteor' : 'swoop', x: boss.x - 16, y: boss.y + 10, vx: -30, vy: mk === 'coco' ? 46 : 18, hp, maxHp: hp, shootT: 1.2, ph: 0, hitF: 0, tel: 0, alt: 0 });
            enemies.push({ kind: mk, pat: mk === 'coco' ? 'meteor' : 'swoop', x: boss.x + 16, y: boss.y + 10, vx: 30, vy: mk === 'coco' ? 46 : 18, hp, maxHp: hp, shootT: 1.2, ph: 2, hitF: 0, tel: 0, alt: 0 });
          }
          boss.shootT = (boss.p2 ? 0.85 : 1.15) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      }
    }

    function updateBoss(dt, ez) {
      if (!boss) return;
      if (boss.enterT > 0) {
        boss.enterT = Math.max(0, boss.enterT - dt);
        boss.y += (boss.ty - boss.y) * (1 - Math.exp(-6 * dt));
        return;
      }
      if (boss.hitF > 0) boss.hitF = Math.max(0, boss.hitF - dt);
      if (boss.telT > 0) boss.telT = Math.max(0, boss.telT - dt);
      if (boss.turrets) for (const t of boss.turrets) if (t.hitF > 0) t.hitF = Math.max(0, t.hitF - dt);

      if (boss.ringDelay > 0) {
        boss.ringDelay -= dt;
        if (boss.ringDelay <= 0) {
          const bSpd = (92 + Math.min(88, api.level * 4.5)) * 0.95 * (1 - ez * 0.38);
          for (let i = 0; i < 10; i++) {
            const a = boss.ang + 0.16 + (i * Math.PI * 2) / 10;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd, Math.sin(a) * bSpd, { kind: 'ice' });
          }
        }
      }

      if (boss.dashState > 0) {
        if (boss.dashState === 1) {
          if (boss.telT <= 0) boss.dashState = 2;
        } else if (boss.dashState === 2) {
          const dx = boss.dashTx - boss.x, dy = boss.dashTy - boss.y, d = Math.hypot(dx, dy);
          const sp = boss.id === 'goomba' ? 240 : 210;
          if (d < 8) {
            boss.x = boss.dashTx; boss.y = boss.dashTy;
            boss.dashState = 3;
            boss.stompX = null;
            if (boss.id === 'goomba') {
              snd('spBoom', 0); api.shake(3.5);
              const bSpd = (92 + Math.min(88, api.level * 4.5)) * (1 - ez * 0.38);
              for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI * 2) / 8;
                spawnEBullet(boss.x, boss.y + 6, Math.cos(a) * bSpd * 0.85, Math.sin(a) * bSpd * 0.85, { kind: 'spore' });
              }
            }
          } else {
            boss.x += (dx / d) * sp * dt;
            boss.y += (dy / d) * sp * dt;
            if (boss.id === 'vacuum' && Math.floor(step * 12) !== Math.floor((step - dt) * 12)) {
              spawnEBullet(boss.x, boss.y + 8, rnd(-25, 25), 75 * (1 - ez * 0.35), { kind: 'dot' });
            }
          }
        } else {
          boss.y += (boss.ty - boss.y) * (1 - Math.exp(-6 * dt));
          if (Math.abs(boss.y - boss.ty) < 3) {
            boss.y = boss.ty;
            boss.dashState = 0;
            boss.shootT = boss.p2 ? 0.72 : 1.0;
            boss.atk = (boss.atk + 1) % 3;
          }
        }
        if (Math.hypot(boss.x - px, boss.y - py) < 22) hitPlayer();
        return;
      }

      if (!boss.lanes) {
        const spMul = (boss.p2 ? 1.32 : 1) * (1 - ez * 0.35);
        boss.x += boss.vx * spMul * dt;
        if (boss.x < 26) { boss.x = 26; boss.vx = Math.abs(boss.vx); }
        if (boss.x > RW - 26) { boss.x = RW - 26; boss.vx = -Math.abs(boss.vx); }
        boss.y = boss.ty + Math.sin(step * 2.1) * 4;
      }

      boss.shootT -= dt;
      if (boss.shootT <= 0) executeBossAttack(ez);

      if (boss.p2 && Math.floor(step * 10) !== Math.floor((step - dt) * 10)) {
        api.dust(boss.x + rnd(-12, 12), boss.y - 6, '#9098aa', 1);
      }
    }

    function hitPlayer() {
      if (invT > 0) return false;
      if (shield > 0) {
        shield = 0; invT = 0.85;
        snd('pop');
        api.ring(px, py, 4, 22, '#59c1ff', 0.32);
        flt(px, py - 14, 'Щит!');
        return false;
      }
      hurtT = 0.65; invT = 1.1; combo = 0;
      if (tier > 1) tier--;
      snd('spBoom', 0);
      api.addTrauma(0.08);
      return api.hurt();
    }

    const g = {
      snapY: 165,
      init(L) { setup(L); },
      onLevel(L) { setup(L, true); if (L > 1 && L % 3 === 1) api.heal(); },
      demo() {
        enemies = [
          { kind: 'pigeon', pat: 'grid', x: 46, y: minY() + 26, tx: 46, ty: minY() + 26, vx: 18, vy: 0, hp: 1, maxHp: 1, shootT: 2, ph: 0, hitF: 0, tel: 0, alt: 0 },
          { kind: 'washer', pat: 'grid', x: 90, y: minY() + 26, tx: 90, ty: minY() + 26, vx: 18, vy: 0, hp: 2, maxHp: 2, shootT: 2, ph: 1, hitF: 0, tel: 0, alt: 0 },
          { kind: 'kettle', pat: 'grid', x: 134, y: minY() + 26, tx: 134, ty: minY() + 26, vx: 18, vy: 0, hp: 2, maxHp: 2, shootT: 2, ph: 2, hitF: 0, tel: 0, alt: 0 },
        ];
        ups = [{ x: 64, y: minY() + 72, vy: 30, ph: 0, kind: 'w1' }];
        loots = [{ x: 118, y: minY() + 84, vx: 0, vy: 28, food: 'banana', t: 0 }];
        bullets = [{ x: 90, y: py - 24, vx: 0, vy: -220, dmg: 1, pierceLeft: 0, col: '#ffd23a', glow: '#fff2a8' }];
      },
      update(dt) {
        step += dt;
        const ch = ch0(), ez = easeOf('space');
        if (cheerT > 0) cheerT = Math.max(0, cheerT - dt);
        if (hurtT > 0) hurtT = Math.max(0, hurtT - dt);
        if (invT > 0) invT = Math.max(0, invT - dt);
        if (bombFlashT > 0) bombFlashT = Math.max(0, bombFlashT - dt);
        if (warnT > 0) warnT = Math.max(0, warnT - dt);
        if (muzzleT > 0) muzzleT = Math.max(0, muzzleT - dt);
        if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }

        const warpOn = clearActive && ((loots.length === 0 && ups.length === 0) || clearEl >= clearMax - 0.45);
        const starMul = warpOn ? 3.4 : 1;
        for (const s of stars) {
          s.y += s.sp * starMul * dt;
          if (s.y > ch) { s.y -= ch; s.x = rnd(2, RW - 2); }
        }
        for (const p of planets) {
          p.y += p.sp * dt;
          if (p.y > ch + 22) { p.y = -22; p.x = rnd(20, RW - 20); }
        }

        const ox = px;
        if (finger) {
          const kf = 1 - Math.exp(-16 * dt);
          px += (clamp(finger.x, 14, RW - 14) - px) * kf;
          py += (clamp(finger.y, minY() + 48, maxY()) - py) * kf;
        } else {
          const sp = 128;
          px = clamp(px + (keys.R - keys.L) * sp * dt, 14, RW - 14);
          py = clamp(py + (keys.D - keys.U) * sp * dt, minY() + 48, maxY());
        }
        vx = (px - ox) / Math.max(dt, 0.001);
        bank = vx < -22 ? -1 : vx > 22 ? 1 : 0;
        gSpring(shipSp, 1, 1, 0, dt);

        if (fireT < 0) fireT = 0;
        fireT -= dt;
        if (fireT <= 0 && !clearActive) {
          const rate = wt === 1 ? 0.175 : wt === 2 ? 0.285 : 0.21;
          fireT = Math.max(0, fireT + Math.max(0.13, rate - (tier - 1) * 0.012));
          firePlayer();
        }

        courierT -= dt;
        if (courierT <= 0 && !boss && !clearActive) {
          courierT = rnd(11, 16);
          const dir = Math.random() < 0.5 ? 1 : -1;
          enemies.push({ kind: 'mouse', pat: 'courier', x: dir > 0 ? -12 : RW + 12, y: minY() + 24, vx: dir * 68, vy: 0, hp: 1, maxHp: 1, shootT: 99, ph: 0, hitF: 0, tel: 0, alt: 0 });
        }

        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y < -10 || b.x < -10 || b.x > RW + 10) { bullets.splice(i, 1); continue; }
          let retired = false;
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (e._dead || (b.hitSet && b.hitSet.has(e))) continue;
            if (Math.abs(b.x - e.x) < 11 && Math.abs(b.y - e.y) < 10) {
              e.hp -= b.dmg; e.hitF = 0.08;
              if (b.splash > 0) {
                addExp(b.x, b.y, '#ff9848', false);
                api.ring(b.x, b.y, 2, b.splash, '#ff9848', 0.22);
                for (let k = enemies.length - 1; k >= 0; k--) {
                  const ek = enemies[k];
                  if (k !== j && !ek._dead && Math.hypot(ek.x - b.x, ek.y - b.y) <= b.splash) {
                    ek.hp -= b.dmg * 0.65; ek.hitF = 0.08;
                    if (ek.hp <= 0) ek._dead = true;
                  }
                }
              } else {
                api.stars(b.x, b.y, b.col, 2);
              }
              if (e.hp <= 0) e._dead = true;
              if (b.pierceLeft > 1) {
                b.pierceLeft--;
                if (!b.hitSet) b.hitSet = new Set();
                b.hitSet.add(e);
              } else {
                bullets.splice(i, 1);
                retired = true;
                break;
              }
            }
          }
          for (let j = enemies.length - 1; j >= 0; j--) {
            if (enemies[j]._dead) killEnemy(j);
          }
          if (!retired && boss && boss.enterT <= 0 && Math.abs(b.x - boss.x) < 22 && Math.abs(b.y - boss.y) < 19) {
            damageBoss(b.dmg, b.x, b.y);
            bullets.splice(i, 1);
            retired = true;
          }
          if (!retired && !quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
            const hz = CHEEPS.mg.hazards();
            for (let hi = hz.length - 1; hi >= 0; hi--) {
              const h = hz[hi];
              if (Math.hypot(b.x - h.x, b.y - h.y) < 9) {
                CHEEPS.mg.hitHazard(hi);
                api.stars(h.x, h.y, '#7cd82a', 4);
                bullets.splice(i, 1);
                retired = true;
                break;
              }
            }
          }
        }
        if (!quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && invT <= 0) {
          const hz = CHEEPS.mg.hazards();
          for (let hi = hz.length - 1; hi >= 0; hi--) {
            const h = hz[hi];
            if (Math.hypot(h.x - px, h.y - py) < 8) {
              CHEEPS.mg.hitHazard(hi);
              if (hitPlayer()) return;
              break;
            }
          }
        }

        for (let i = eBullets.length - 1; i >= 0; i--) {
          const b = eBullets[i];
          b.t += dt;
          b.x += b.vx * dt + (b.waveAmp ? Math.cos(b.t * (b.waveFreq || 6.5)) * b.waveAmp * dt : 0);
          b.y += b.vy * dt;
          if (b.bounces > 0 && (b.x < 5 || b.x > RW - 5)) {
            b.x = clamp(b.x, 5, RW - 5);
            b.vx = -b.vx;
            b.bounces--;
            api.stars(b.x, b.y, '#c870ff', 2);
          }
          if (b.y > ch + 10 || b.y < -12 || b.x < -12 || b.x > RW + 12) { eBullets.splice(i, 1); continue; }
          if (invT <= 0 && Math.hypot(b.x - px, b.y - py) < 5.5) {
            eBullets.splice(i, 1);
            if (hitPlayer()) return;
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.hitF > 0) e.hitF = Math.max(0, e.hitF - dt);
          e.ph += dt * 3;
          if (e.pat === 'grid') {
            if (e.swoopT > 0) {
              e.swoopT -= dt;
              e.x += (px - e.x) * (1 - Math.exp(-1.4 * dt));
              e.y += 42 * dt;
              if (e.swoopT <= 0 || e.y > py - 42) { e.swoopT = 0; }
            } else {
              if (Math.abs(e.y - e.ty) > 1) e.y += (e.ty - e.y) * (1 - Math.exp(-5 * dt));
              e.tx += e.vx * dt;
              if (e.tx < 16 || e.tx > RW - 16) e.vx = -e.vx;
              e.x = e.tx;
              e.y += Math.sin(e.ph) * 5 * dt;
              if (e.kind === 'pigeon' && api.level >= 3 && !e.didSwoop && Math.random() < dt * 0.08) {
                e.didSwoop = 1;
                e.tel = 0.4;
                e.swoopT = 1.1;
              }
            }
          } else if (e.pat === 'ring') {
            e.ang += 1.4 * dt;
            e.x = 90 + Math.cos(e.ang) * e.rad;
            e.y = minY() + 44 + Math.sin(e.ang) * 24;
          } else if (e.pat === 'courier') {
            e.x += e.vx * dt;
            e.y += Math.sin(e.ph * 2) * 14 * dt;
            if (e.x < -20 || e.x > RW + 20) { enemies.splice(i, 1); continue; }
          } else {
            e.x += e.vx * dt;
            e.y += e.vy * dt + (e.pat === 'swoop' ? Math.sin(e.ph) * 22 * dt : 0);
            if (e.pat === 'swoop') {
              if (e.x < 12 && e.vx < 0) { e.x = 12; e.vx = -e.vx; e.y += 12; }
              else if (e.x > RW - 12 && e.vx > 0) { e.x = RW - 12; e.vx = -e.vx; e.y += 12; }
            }
            if (e.pat === 'pincer') {
              if (e.x < 14 && e.vx < 0) e.vx = -e.vx;
              if (e.x > RW - 14 && e.vx > 0) e.vx = -e.vx;
            }
            if (e.y > ch + 18) { enemies.splice(i, 1); continue; }
          }

          if (e.kind === 'coco' && api.level >= 3 && !e.dived && e.y > minY() + 36 && e.y < py - 50) {
            e.tel = Math.max(e.tel, 0.35);
            if (!e.diveT) e.diveT = 0.35;
          }
          if (e.diveT > 0) {
            e.diveT -= dt;
            if (e.diveT <= 0) { e.dived = 1; e.vy *= 1.65; }
          }

          if (e.kind !== 'coco' && e.kind !== 'mouse') {
            e.shootT -= dt;
            if (e.shootT <= 0.38 && e.tel <= 0) e.tel = 0.38;
            if (e.tel > 0) e.tel = Math.max(0, e.tel - dt);
            if (e.shootT <= 0) {
              const cd = Math.max(0.42, 1 - (api.level - 1) * 0.038) * (1 + ez * 0.45);
              e.shootT = rnd(1.4, 2.7) * cd;
              if (e.y < py - 24) {
                const spd = (92 + Math.min(88, api.level * 4.5)) * (1 - ez * 0.38);
                if (e.kind === 'pigeon') {
                  spawnEBullet(e.x - 3, e.y + 6, -26, spd * 0.9, { kind: 'feather' });
                  spawnEBullet(e.x + 3, e.y + 6, 26, spd * 0.9, { kind: 'feather' });
                } else if (e.kind === 'washer') {
                  if (e.hp <= Math.ceil(e.maxHp * 0.55)) {
                    for (const [vx0, vy0] of [[-spd * 0.65, spd * 0.65], [spd * 0.65, spd * 0.65], [-spd * 0.85, 0], [spd * 0.85, 0]]) {
                      spawnEBullet(e.x, e.y + 6, vx0, vy0, { kind: 'bubble' });
                    }
                  } else {
                    for (let k = -1; k <= 1; k++) {
                      const a = Math.PI * 0.5 + k * 0.3;
                      spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 0.9, Math.sin(a) * spd * 0.9, { kind: 'bubble' });
                    }
                  }
                } else if (e.kind === 'mosq') {
                  const a = Math.atan2(py - e.y, px - e.x);
                  spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 1.18, Math.sin(a) * spd * 1.18, { kind: 'zap' });
                  if (api.level >= 5) spawnEBullet(e.x, e.y + 2, Math.cos(a) * spd * 1.0, Math.sin(a) * spd * 1.0, { kind: 'zap' });
                } else if (e.kind === 'kettle') {
                  e.alt = (e.alt || 0) + 1;
                  if (e.alt % 2 === 1) {
                    const a = Math.atan2(py - e.y, px - e.x);
                    spawnEBullet(e.x - 4, e.y + 6, Math.cos(a - 0.14) * spd, Math.sin(a - 0.14) * spd, { kind: 'steam' });
                    spawnEBullet(e.x + 4, e.y + 6, Math.cos(a + 0.14) * spd, Math.sin(a + 0.14) * spd, { kind: 'steam' });
                  } else {
                    const cnt = api.level >= 6 ? 4 : 3;
                    for (let k = 0; k < cnt; k++) {
                      const a = Math.PI * 0.5 + (k - (cnt - 1) / 2) * 0.28;
                      spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 0.92, Math.sin(a) * spd * 0.92, { kind: 'steam' });
                    }
                  }
                }
              }
            }
          }

          if (invT <= 0 && Math.hypot(e.x - px, e.y - py) < 12) {
            if (e.hp <= 2) killEnemy(i, true);
            else { e.hp -= 2; e.hitF = 0.14; addExp(e.x, e.y, '#ff5c6c', false); }
            if (hitPlayer()) return;
          }
        }

        updateBoss(dt, ez);

        for (let i = ups.length - 1; i >= 0; i--) {
          const u = ups[i];
          u.ph += dt * 4;
          const isUtil = u.kind === 'shield' || u.kind === 'bomb';
          if (clearActive && clearEl >= 0.45 && isUtil) {
            const dx = px - u.x, dy = py - u.y, d = Math.hypot(dx, dy);
            const pull = 190 + (clearEl - 0.45) * 240;
            if (d > 1) { u.x += (dx / d) * pull * dt; u.y += (dy / d) * pull * dt; }
          } else {
            u.y += (clearActive ? 60 : u.vy) * dt;
          }
          if (u.y > ch + 14) { ups.splice(i, 1); continue; }
          if (Math.hypot(u.x - px, u.y - py) < 16) {
            ups.splice(i, 1);
            snd('spPower');
            api.ring(px, py, 4, 22, '#ffd23a', 0.25);
            if (u.kind === 'shield') {
              shield = 1;
              flt(px, py - 14, 'ЩИТ!');
            } else if (u.kind === 'bomb') {
              bombs = Math.min(3, bombs + 1);
              flt(px, py - 14, '+БОМБА!');
            } else {
              const newWt = u.kind === 'w0' ? 0 : u.kind === 'w1' ? 1 : 2;
              if (newWt === wt) {
                if (tier < 4) { tier++; flt(px, py - 14, SP_WEAPS[wt].name + ' Lv' + tier); }
                else { bombCharge = Math.min(12, bombCharge + 3); api.bonus(1, px, py); flt(px, py - 14, 'MAX +1'); }
              } else {
                wt = newWt;
                flt(px, py - 14, SP_WEAPS[wt].name + '!');
              }
            }
          }
        }

        for (let i = loots.length - 1; i >= 0; i--) {
          const l = loots[i];
          l.t += dt;
          if (clearActive && clearEl >= 0.45) {
            const dx = px - l.x, dy = py - l.y, d = Math.hypot(dx, dy);
            const pull = 190 + (clearEl - 0.45) * 240;
            if (d > 1) { l.x += (dx / d) * pull * dt; l.y += (dy / d) * pull * dt; }
          } else {
            l.vy = Math.min(92, l.vy + 140 * dt);
            l.x = clamp(l.x + l.vx * dt, 8, RW - 8);
            l.y += l.vy * dt;
          }
          if (l.y > ch + 14) { loots.splice(i, 1); continue; }
          if (Math.hypot(l.x - px, l.y - py) < 16) {
            loots.splice(i, 1);
            combo++; comboT = 2.8;
            if (l.food) {
              bombCharge++;
              if (bombCharge >= 12) {
                bombCharge = 0;
                if (bombs < 3) { bombs++; flt(px, py - 18, '+БОМБА!'); }
              }
              if (combo % 5 === 0) api.bonus(1, l.x, l.y);
            } else {
              api.bonus(1, l.x, l.y);
            }
            snd('spLoot', combo);
            api.stars(px, py - 6, '#ffd23a', 2);
            if (combo >= 3 && combo % 3 === 0) flt(px, py - 14, 'Комбо x' + combo);
          }
        }

        for (let i = exps.length - 1; i >= 0; i--) {
          exps[i].t += dt;
          if (exps[i].t >= exps[i].dur) exps.splice(i, 1);
        }

        if (!boss) {
          const nonCourier = enemies.filter((e) => e.kind !== 'mouse').length;
          if (nonCourier === 0 && !clearActive) {
            if (waveIdx + 1 < totalWaves) {
              waveIdx++;
              cheerT = 0.65;
              spawnWave(api.level, waveIdx);
              api.prog(waveIdx / totalWaves);
            } else {
              api.prog(1);
              flt(90, minY() + 60, 'Волна пройдена!');
              startClearWindow(false);
            }
          }
        }
        if (clearActive) {
          clearEl += dt;
          if ((clearEl >= clearMin && loots.length === 0 && ups.length === 0) || clearEl >= clearMax) {
            api.levelUp();
            return;
          }
        }
      },
      render(ctx, P) {
        const ch = ch0();
        ctx.drawImage(spBg(ch), 0, 0);
        for (const p of planets) ctx.drawImage(spPlanetSpr(p.kind), Math.round(p.x - 14), Math.round(p.y - 14));
        const warpOn = clearActive && ((loots.length === 0 && ups.length === 0) || clearEl >= clearMax - 0.45);
        for (const s of stars) {
          const sy = Math.round(s.y);
          P.p(Math.round(s.x), sy, s.col);
          if (warpOn && s.sp > 20) P.vl(Math.round(s.x), sy - 3, 4, s.col);
        }

        // Boss active telegraph lanes (rendered underneath boss & bullets)
        if (boss && boss.telT > 0) {
          const pulse = (Math.floor(step * 18) % 2) ? 0.34 : 0.16;
          if (boss.lanes) {
            for (const lx of boss.lanes) {
              ctx.fillStyle = `rgba(80, 232, 255, ${pulse})`;
              ctx.fillRect(Math.round(lx - 4), Math.round(boss.y + 14), 8, ch - Math.round(boss.y + 14));
              P.vl(Math.round(lx), Math.round(boss.y + 14), ch, '#d8faff');
            }
          }
          if (boss.stompX !== null) {
            ctx.fillStyle = `rgba(255, 64, 96, ${pulse})`;
            ctx.fillRect(Math.round(boss.stompX - 16), Math.round(boss.y + 10), 32, ch - Math.round(boss.y + 10));
          }
          if (boss.id === 'vacuum' && boss.dashState === 1) {
            mgDiffuse(ctx, boss.x, boss.y, 26, 22, '#ff3a5c', 0.45);
          }
        }

        for (const l of loots) {
          const sp = l.food ? ART.food(l.food) : ARTG.gold();
          ctx.drawImage(sp, Math.round(l.x - sp.width / 2), Math.round(l.y - sp.height / 2));
        }

        for (const u of ups) {
          const sp = spUpSpr(u.kind), ux = Math.round(u.x - 7), uy = Math.round(u.y - 7 + Math.sin(u.ph) * 1.5);
          mgDiffuse(ctx, u.x, u.y, 11, 11, u.kind === 'w0' ? '#ffd23a' : u.kind === 'w1' ? '#4ae4ff' : u.kind === 'w2' ? '#ff7b36' : '#3a90ff', 0.24);
          ctx.drawImage(sp, ux, uy);
        }

        for (const e of enemies) {
          const fr = Math.floor(step * 7 + e.ph) % 4;
          const dmgState = (e.hp < e.maxHp && e.hp <= Math.ceil(e.maxHp * 0.55)) ? 1 : 0;
          const sp = spEnemySpr(e.kind, fr, dmgState);
          if (e.tel > 0) {
            mgDiffuse(ctx, e.x, e.y, 11, 11, '#ff4060', 0.35);
            if (e.kind === 'coco' || e.kind === 'pigeon') {
              const ex = Math.round(e.x), ey = Math.round(e.y - 12);
              P.r(ex - 1, ey - 4, 2, 3, '#ffd23a'); P.p(ex, ey, '#ff4060');
            }
          }
          ctx.drawImage(e.hitF > 0 ? spFlash(sp) : sp, Math.round(e.x - sp.width / 2), Math.round(e.y - sp.height / 2));
        }

        if (boss) {
          const sp = spBossSpr(boss.id, Math.floor(step * 4), boss.p2);
          ctx.drawImage(boss.hitF > 0 ? spFlash(sp) : sp, Math.round(boss.x - sp.width / 2), Math.round(boss.y - sp.height / 2));
          if (boss.turrets) for (const t of boss.turrets) if (t.hp > 0) {
            const tx = Math.round(boss.x + t.dx), ty = Math.round(boss.y + t.dy);
            P.r(tx - 5, ty - 4, 10, 7, '#142038');
            P.r(tx - 4, ty - 3, 8, 5, t.hitF > 0 ? '#ffffff' : '#4a98e0');
            P.p(tx - 3, ty - 2, '#b8ecff');
            P.r(tx - 2, ty + 2, 4, 3, '#1c3252'); P.r(tx - 1, ty + 2, 2, 2, '#7ab8f0');
          }
          const by = minY() + 2;
          P.r(18, by, 144, 15, '#0c1022');
          P.r(19, by + 1, 142, 13, '#1a1428');
          pxText(P, boss.name + (boss.p2 ? ' · ФАЗА 2' : ''), 90, by + 2, boss.p2 ? '#ff7898' : '#fff4d0', 'center');
          P.r(21, by + 9, 138, 4, '#2a1c38');
          const bw = Math.max(0, Math.round(138 * (boss.hp / boss.maxHp)));
          P.r(21, by + 9, bw, 3, boss.p2 ? '#ff3a68' : '#ff6b4a');
          P.r(21, by + 9, bw, 1, '#ffd0d8');
        }

        for (const b of bullets) {
          const bx = Math.round(b.x), by = Math.round(b.y);
          P.r(bx - 1, by - 4, 2, 6, b.col);
          P.p(bx, by - 4, b.glow);
          if (b.splash) P.r(bx - 2, by - 2, 4, 4, b.col);
        }
        for (const b of eBullets) {
          const bx = Math.round(b.x), by = Math.round(b.y);
          if (b.kind === 'feather') {
            P.r(bx - 1, by - 2, 2, 4, '#d060ff'); P.p(bx, by + 2, '#ff68b8'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'bubble') {
            P.r(bx - 2, by - 2, 5, 5, '#ff48a8'); P.r(bx - 1, by - 1, 3, 3, '#3a1048'); P.p(bx - 1, by - 1, '#ffffff');
          } else if (b.kind === 'zap') {
            P.r(bx - 1, by - 3, 2, 6, '#ff2868'); P.r(bx, by - 2, 1, 4, '#fff4a8');
          } else if (b.kind === 'steam') {
            P.r(bx - 2, by - 2, 5, 5, '#ff2e54'); P.r(bx - 1, by - 1, 3, 3, '#ff88a0'); P.p(bx, by, '#fff4f8');
          } else if (b.kind === 'ice') {
            P.r(bx - 2, by - 1, 5, 3, '#ff3a78'); P.r(bx - 1, by - 2, 3, 5, '#ff3a78'); P.r(bx - 1, by - 1, 3, 3, '#d8f6ff'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'wave') {
            P.r(bx - 3, by - 1, 6, 3, '#ff38c8'); P.r(bx - 1, by - 1, 2, 2, '#fff0ff');
          } else if (b.kind === 'spore') {
            P.r(bx - 2, by - 2, 4, 4, '#b850ff'); P.p(bx, by, '#ffe880');
          } else {
            P.r(bx - 2, by - 2, 4, 4, '#ff2e63'); P.p(bx, by, '#ffffff');
          }
        }

        for (const ex of exps) {
          const p = ex.t / ex.dur, x0 = Math.round(ex.x), y0 = Math.round(ex.y);
          const rad = Math.max(2, Math.round((ex.big ? 15 : 9) * (0.35 + p * 0.75)));
          mgDiffuse(ctx, x0, y0, rad * 1.4, rad * 1.4, ex.col, 0.36 * (1 - p));
          if (p < 0.18) {
            P.r(x0 - rad, y0 - 1, rad * 2 + 1, 3, '#ffffff');
            P.r(x0 - 1, y0 - rad, 3, rad * 2 + 1, '#fff6a8');
          } else if (p < 0.42) {
            P.circ(x0, y0, Math.max(2, rad - 1), '#ff8a3a');
            P.circ(x0, y0, Math.max(1, rad - 3), ex.col);
            for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.r(x0 + dx * rad, y0 + dy * rad, 2, 2, '#fff088');
          } else if (p < 0.66) {
            const rr = Math.max(2, rad - 2), steps = ex.big ? 16 : 12;
            for (let s = 0; s < steps; s++) {
              const a = (s / steps) * Math.PI * 2;
              P.r(Math.round(x0 + Math.cos(a) * rr), Math.round(y0 + Math.sin(a) * rr), s % 2 ? 1 : 2, s % 2 ? 1 : 2, s % 3 === 0 ? '#ffd23a' : '#ff6838');
            }
          } else if (p < 0.84) {
            for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.r(x0 + dx * (rad - 2), y0 + dy * (rad - 2), 2, 2, '#ff7840');
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.p(x0 + dx * (rad - 1), y0 + dy * (rad - 1), '#6a5878');
          } else {
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.r(x0 + dx * (rad - 2), y0 + dy * (rad - 2), 2, 2, '#9a8ca8');
          }
        }

        const sx = Math.round(px), sy = Math.round(py);
        if (invT <= 0 || Math.floor(step * 14) % 2 === 0) {
          const fl = Math.floor(step * 24) & 3, fLen = [3, 5, 4, 6][fl], fx0 = sx + bank * 2;
          P.r(fx0 - 2, sy + 11, 4, fLen - 1, '#ff5a2a');
          P.r(fx0 - 1, sy + 11, 2, fLen, '#ffaa32');
          P.p(fx0, sy + 12 + (fl & 1), '#fff8c8');
          if (fl === 1 || fl === 3) P.p(fx0 + (fl === 1 ? -1 : 1), sy + 12 + fLen, '#ffd27a');
          if (muzzleT > 0) P.r(sx + bank * 2 - 1, sy - 16, 3, 3, '#fff6c0');

          const recY = muzzleT > 0 ? 1 : 0;
          ctx.save(); ctx.translate(sx, sy + recY); ctx.imageSmoothingEnabled = false;
          ctx.drawImage(spShipBack(bank, tier), -14, -14);

          const pilot = mp(0.30, {
            back: 0, tail: -1, pose: cheerT > 0 ? 'up' : 'idle', legs: 'stand',
            hatDx: -bank, ear: bank !== 0 ? 1 : 0,
          }, 1);
          pilot.hx = bank;
          if (hurtT > 0) {
            pilot.eyes = { mode: 'closed' }; pilot.mouth = 'frown';
          } else if (cheerT > 0) {
            pilot.eyes = { mode: 'happy' }; pilot.mouth = 'open';
            const w = Math.sin(step * 10) * 3;
            pilot.armL = [-22, -88 + w]; pilot.armR = [22, -84 - w];
          } else if (pilot.eyes) {
            pilot.eyes.look = [bank, 0];
          }
          ctx.save();
          ctx.beginPath();
          ctx.rect(-18, -32, 36, 35);
          ctx.clip();
          drawM(ctx, pilot, bank * 2, 12);
          ctx.restore();

          ctx.drawImage(spShipFront(bank, tier), -14, -14);
          ctx.restore();
        }

        if (shield > 0) {
          mgDiffuse(ctx, sx, sy, 18, 18, '#59c1ff', 0.24);
          for (let a = 0; a < 16; a++) {
            const ang = (a * Math.PI) / 8 + step * 2.6;
            P.p(Math.round(sx + Math.cos(ang) * 14), Math.round(sy + Math.sin(ang) * 15), a % 2 ? '#59c1ff' : '#d8f4ff');
          }
        }

        if (bombFlashT > 0) {
          const bk = 1 - bombFlashT / 0.55;
          ctx.fillStyle = `rgba(180, 235, 255, ${(bombFlashT / 0.55 * 0.15).toFixed(2)})`;
          ctx.fillRect(0, 0, RW, ch);
          ROOMS.pool(ctx, bombX, bombY, Math.round(16 + bk * 110), Math.round(16 + bk * 110), '#7ad8ff', (1 - bk) * 0.35);
        }

        if (!quiet) {
          const w = SP_WEAPS[wt], hy = ch > RH ? ch - 38 : ch - 30;
          P.r(6, hy - 9, 58, 16, '#0c1224');
          P.r(7, hy - 8, 56, 14, '#18223c');
          ctx.drawImage(spUpSpr('w' + wt), 8, hy - 8);
          for (let k = 0; k < 4; k++) P.r(24 + k * 9, hy - 3, 7, 5, k < tier ? w.col : '#2a3654');
          if (combo >= 2) {
            P.r(68, hy - 7, 24, 12, '#281840');
            pxText(P, 'X' + combo, 80, hy - 3, '#ffd23a', 'center');
          }
          const bb = bombBtnPos();
          P.circ(bb.x, bb.y, bb.r, bombs > 0 ? '#5c1828' : '#181e30');
          P.circ(bb.x, bb.y, bb.r - 2, bombs > 0 ? '#d83848' : '#263048');
          P.r(bb.x - 3, bb.y - 3, 6, 6, bombs > 0 ? '#fff4a8' : '#687490');
          P.p(bb.x, bb.y - 5, bombs > 0 ? '#ffffff' : '#687490');
          for (let k = 0; k < 3; k++) P.r(bb.x - 7 + k * 5, bb.y + bb.r - 3, 3, 2, k < bombs ? '#ffd23a' : '#2a344c');
          if (bombs < 3 && bombCharge > 0) P.r(bb.x - 8, bb.y + bb.r + 1, Math.round(16 * (bombCharge / 12)), 2, '#59c1ff');
        }
      },
      down(x, y) {
        tip(null);
        const bb = bombBtnPos();
        if (Math.hypot(x - bb.x, y - bb.y) <= bb.r + 6) { triggerBomb(); return; }
        finger = { x, y: y - 18 };
      },
      secondTap() { triggerBomb(); },
      move(x, y) { if (finger) finger = { x, y: y - 18 }; },
      up() { finger = null; },
      key(k, d) {
        if (d) tip(null);
        if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d;
        if (k === 'ArrowRight' || k === 'KeyD') keys.R = d;
        if (k === 'ArrowUp' || k === 'KeyW') keys.U = d;
        if (k === 'ArrowDown' || k === 'KeyS') keys.D = d;
        if (d && (k === 'Space' || k === 'KeyB')) triggerBomb();
      },
      probe(cmd) {
        if (!cmd) return g.st();
        if (cmd.setWeapon !== undefined) wt = clamp(cmd.setWeapon | 0, 0, 2);
        if (cmd.setTier !== undefined) tier = clamp(cmd.setTier | 0, 1, 4);
        if (cmd.setBombs !== undefined) bombs = clamp(cmd.setBombs | 0, 0, 3);
        if (cmd.setShield !== undefined) shield = cmd.setShield ? 1 : 0;
        if (cmd.forceBossAtk !== undefined && boss) {
          boss.enterT = 0; boss.atk = cmd.forceBossAtk | 0; boss.shootT = 0; boss.lanes = null; boss.dashState = 0; boss.stompX = null;
        }
        if (cmd.damageBoss && boss) { boss.enterT = 0; damageBoss(cmd.damageBoss, boss.x, boss.y); }
        if (cmd.spawnPod) dropPod(px, py - 24, cmd.spawnPod);
        if (cmd.spawnLoot) loots.push({ x: px, y: py - 24, vx: 0, vy: 28, food: 'pancake', t: 0 });
        if (cmd.spawnCourier) enemies.push({ kind: 'mouse', pat: 'courier', x: 30, y: minY() + 24, vx: 60, vy: 0, hp: 1, maxHp: 1, shootT: 99, ph: 0, hitF: 0, tel: 0, alt: 0 });
        if (cmd.bomb) triggerBomb();
        if (cmd.clearWave) { enemies = []; boss = null; }
        if (cmd.skipClear && clearActive) { clearEl = clearMax; }
        return g.st();
      },
      cheepsAnchor() {
        if (boss && boss.enterT <= 0 && boss.hp > 0) {
          const bw = Math.max(0, Math.round(138 * (boss.hp / boss.maxHp)));
          return { x: 21 + bw, y: minY() + 11 };
        }
        return { x: 90, y: minY() + 20 };
      },
      cheepsApply() {
        if (boss && boss.enterT <= 0 && boss.hp > 0 && !clearActive) {
          const heal = Math.max(4, Math.round(boss.maxHp * 0.14));
          boss.hp = Math.min(boss.maxHp, boss.hp + heal);
          api.prog(clamp(1 - boss.hp / boss.maxHp, 0, 1));
          const bw = Math.max(0, Math.round(138 * (boss.hp / boss.maxHp)));
          const px0 = 21 + bw, py0 = minY() + 11;
          api.stars(px0, py0, '#ff6868', 5);
          flt(Math.max(30, Math.min(150, px0)), py0 + 10, '+' + heal + ' HP!');
          return { pawTarget: { x: px0, y: py0 } };
        }
        if (!boss && !clearActive && enemies.length < 12) {
          const hp = 1 + Math.floor((api.level - 1) / 3);
          for (const sideX of [44, 136]) {
            enemies.push({ kind: 'mosq', pat: 'swoop', x: sideX, y: minY() + 22, vx: sideX < 90 ? 28 : -28, vy: 18, hp, maxHp: hp, shootT: 1.4, ph: sideX * 0.1, hitF: 0, tel: 0, alt: 0 });
          }
          api.stars(90, minY() + 22, '#d8ff72', 4);
          return { pawTarget: { x: 90, y: minY() + 22 } };
        }
        return { pawTarget: { x: 90, y: minY() + 18 } };
      },
      st: () => ({
        px, py, bank, wt, tier, shield, bombs, combo,
        coins: st ? st.coins : 0,
        clearActive, clearEl,
        enemies: enemies.length, bullets: bullets.length, eBullets: eBullets.length,
        eBulletKinds: Array.from(new Set(eBullets.map((b) => b.kind))),
        enemyHpSample: enemies.length ? enemies[0].maxHp : 0,
        ups: ups.length, loots: loots.length,
        boss: !!boss, bossId: boss ? boss.id : null, bossName: boss ? boss.name : null,
        bossAtk: boss ? boss.atk : 0,
        bossHp: boss ? boss.hp : 0, bossMaxHp: boss ? boss.maxHp : 0, bossP2: boss ? !!boss.p2 : false,
        waveIdx, totalWaves, bombBtnY: bombBtnPos().y,
      }),
    };

    function setup(L, keepLoadout) {
      const ch = ch0();
      px = 90; py = ch > RH ? ch - 76 : 254; vx = 0; bank = 0;
      bullets = []; eBullets = []; enemies = []; ups = []; loots = []; exps = []; boss = null;
      step = 0; fireT = 0.08; warnT = 0; cheerT = 0; hurtT = 0; invT = 0; bombFlashT = 0; muzzleT = 0;
      clearActive = false; clearEl = 0;
      finger = null; courierT = rnd(9, 14);
      if (!keepLoadout) { wt = 0; tier = 1; shield = 0; bombs = 1; bombCharge = 0; combo = 0; comboT = 0; }
      waveIdx = 0;
      totalWaves = L % 3 === 0 ? 1 : (L >= 7 ? 3 : 2);
      if (L % 3 === 0) spawnBoss(L);
      else spawnWave(L, 0);

      stars = [];
      for (let i = 0; i < 44; i++) stars.push({ x: rnd(2, RW - 2), y: rnd(0, ch), sp: i % 3 === 0 ? 54 : i % 2 ? 30 : 14, col: i % 5 === 0 ? '#9ce0ff' : i % 7 === 0 ? '#ffd88a' : '#cfd6f0' });
      planets = [
        { x: 36, y: minY() + 48, sp: 7, kind: 'ring' },
        { x: 142, y: minY() + 148, sp: 10, kind: 'lava' },
        { x: 64, y: minY() + 228, sp: 12, kind: 'moon' },
      ];
      api.prog(0);
      if (L === api.st0 && !keepLoadout && !boss) tip('Веди пальцем, лови капсулы пушек! 2-й тап — бомба');
    }
    return g;
  }
  const GAMES = { catch: Catch, vine: Vine, balloon: Balloon, bongo: Bongo, gym: Gym, stack: Stack, super: Super, race: Race, space: Space, d_catch: DuelCatch, d_bongo: DuelBongo, d_gym: DuelGym, d_keys: DuelKeys };
  return { intro, duelIntro, coinsFor, calcRunCoins, calcDuelCoins, ecoOf, easeOf, duelParams: () => ({ pusya: { AIS: [0.89, 0.92, 0.96, 1.00, 1.04], REP: [0.39, 0.36, 0.33, 0.30, 0.26], DIS: [0.19, 0.17, 0.14, 0.12, 0.10], NZ: [12, 10, 8, 6, 4] }, monty: { startLen: 3, ivMin: 0.24, ivBase: 0.44, pStart: 3.0, pStep: 2.75, errFreeLen: 8, errCap: 0.10 } }), seed: (n) => { seed = n >>> 0; }, start, update, render, down, secondTap, move, up, key, clearKeys, pause, home, api, get active() { return !!G; }, get st() { return st; }, get G() { return G; }, fx };
})();
