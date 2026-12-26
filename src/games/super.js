'use strict';
MINI.register('super', (M) => {
  const { RW, RH, rnd, clamp, fx, once, snd, tip, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, pxText, drawGlow, mgDiffuse, drawSunRays, tile, ARTG, mul, mix, api } = M;
  // =====================================================================
  // 7) Супер Абибян (Round 7 #6, Nintendo Switch 2) — a one-button auto-runner. He runs right by himself; press = jump, hold = higher
  // (gravity is lighter while held and rising, a release cuts the rise), a press just before landing is buffered. Pipes: the short one
  // needs a medium hold, the tall one a long hold (a tap clears neither); pits up to a full jump wide; angry mushrooms walk at him — land
  // on one to squash it (bounce; a 2nd in the same air = +1); bees fly just over his head (any jump into one hurts); «?» blocks: bonk one
  // from below = +1. The flag at the end: the higher he grabs it, the more (+2 / +1); then «Уровень N». 3 hearts: pipe sides, mushrooms,
  // bees and pits take one (a pit drops him back in after it). Pays ×3 per level (DATA.GAMES.pay).
  // =====================================================================
  const SU = { GY: 250, MS: 0.34, MW: 12, MH: 26, JV: 250, GH: 500, G: 1100, CUT: 90, VMAX: 420, PW: 18, SHORT: 14, TALL: 30, PIT_MAX: 48, BEE_Y: 42, BLOCK: 44, EW: 12, EH: 11 };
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
  const SU_WORLDS = [
    { // Overworld (L1,5,9)
      sky: ['#3892e0', '#58aef0', '#84caf6', '#b0e0fa', '#d4f0fc', '#eef8e8'],
      mtn: '#7a9ec8', mtnHi: '#a8c6e6',
      h1: '#70c258', h1Hi: '#9ae478', h2: '#5cb048', h2Hi: '#86d668', pine: '#2f6e34',
      brick: ['#c87038', '#eb9f64', '#e08e52', '#7a3e1c', '#f8c28a', '#f4b47c'],
      grass: ['#3f9f2a', '#7fdf5a', '#5fbf3a'],
      ray: '#fff6d4',
    },
    { // Sunset Canyon (L2,6,10)
      sky: ['#5c3e84', '#9e547e', '#d6705c', '#ef9a52', '#f8c870', '#ffebb2'],
      mtn: '#7c5268', mtnHi: '#b47c80',
      h1: '#c87246', h1Hi: '#ee9a64', h2: '#a45232', h2Hi: '#cc7448', pine: '#522c24',
      brick: ['#b85c32', '#df8852', '#d07642', '#6a2e18', '#f2b480', '#ea9e6c'],
      grass: ['#8c7228', '#c8a846', '#a88c34'],
      ray: '#ffdca0',
    },
    { // Twilight Cavern (L3,7,11)
      sky: ['#0f1430', '#182048', '#222e62', '#303c78', '#42468a', '#584e94'],
      mtn: '#202648', mtnHi: '#3a4270',
      h1: '#283658', h1Hi: '#425882', h2: '#1e2844', h2Hi: '#304068', pine: '#12182c',
      brick: ['#48526e', '#6c7a9c', '#5a6686', '#242a3c', '#98a8cc', '#8290b4'],
      grass: ['#286058', '#44a08c', '#328272'],
      ray: '#a8b8ff',
    },
    { // Autumn Woods (L4,8,12)
      sky: ['#4478b4', '#6896cc', '#98b4d8', '#ccbaac', '#eed09c', '#ffe8b8'],
      mtn: '#7c7e98', mtnHi: '#aab0c4',
      h1: '#c87c2e', h1Hi: '#eeaa50', h2: '#a25824', h2Hi: '#c87838', pine: '#5c2c18',
      brick: ['#a85a30', '#cc8050', '#be7042', '#5e2c14', '#e8aa7c', '#de9868'],
      grass: ['#886222', '#c89838', '#a87c2a'],
      ray: '#ffe2a8',
    },
  ];
  function bgSuper(ch = RH, gy = SU.GY, bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('bgSuper_' + ch + '_' + gy + '_' + (bi % 4), () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, gy, w.sky);
      if (bi % 4 === 2) {
        for (let k = 0; k < 28; k++) P.p(Math.floor(PX.hash(k, 1, 77) * RW), 16 + Math.floor(PX.hash(k, 2, 77) * Math.max(60, gy - 80)), k % 4 === 0 ? '#ffffff' : '#b8c8ff');
        P.circ(136, 76, 8, '#fff2b0'); P.circ(140, 74, 7, w.sky[2]);
      }
      if (ch > gy) ROOMS.vgrad(P, 0, gy, RW, ch - gy, ['#6ea0c4', '#384a68', '#1c2238', '#0e101e']);
    }));
  }
  function farMtnsSuper(bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('suMtn_' + (bi % 4), () => tile(240, 72, (P) => {
      for (let x = 0; x < 240; x++) {
        const a = x / 240 * Math.PI * 2;
        const h = Math.round(30 + Math.abs(Math.sin(a * 2 + 0.5)) * 28 + Math.sin(a * 5) * 6);
        P.vl(x, 72 - h, h, w.mtn);
        P.p(x, 72 - h, w.mtnHi);
        if (h > 48) P.vl(x, 72 - h, 2, w.mtnHi);
      }
    }));
  }
  function hillsSuper(bi = 0) {
    const w = SU_WORLDS[bi % 4];
    return once('hillsSuper_' + (bi % 4), () => tile(240, 64, (P) => {
      for (const [cx, rw, h, c, hi] of [[40, 70, 44, w.h1, w.h1Hi], [150, 90, 56, w.h2, w.h2Hi], [215, 60, 34, w.h1, w.h1Hi]]) {
        for (let x = -rw; x <= rw; x++) {
          const y = Math.round(h * Math.sqrt(Math.max(0, 1 - (x / rw) ** 2)));
          for (const dx of [0, 240, -240]) { P.r(cx + x + dx, 64 - y, 1, y, c); if (y > 1) P.p(cx + x + dx, 64 - y, hi); }
        }
      }
      // Midground pines & wooden fence silhouettes
      for (const px of [24, 98, 174, 212]) {
        P.r(px, 54, 2, 10, '#3e2618');
        P.r(px - 5, 50, 12, 4, w.pine); P.r(px - 4, 46, 10, 4, w.pine); P.r(px - 2, 42, 6, 4, w.pine); P.p(px, 40, w.h1Hi);
      }
      for (let fx0 = 56; fx0 < 88; fx0 += 6) {
        P.vl(fx0, 56, 8, '#5a3a22'); P.p(fx0, 56, '#8c6244');
      }
      P.hl(56, 58, 28, '#6e482c'); P.hl(56, 61, 28, '#52341c');
      for (let k = 0; k < 24; k++) {
        const hx = Math.floor(PX.hash(k, 1, 7) * 240), hy = 40 + Math.floor(PX.hash(k, 2, 7) * 20);
        P.r(hx, hy, 2, 1, w.h2); P.p(hx, hy - 1, w.h1Hi);
      }
    }));
  }
  function suStrata(P, sx, y, row, col, bi = 0) {
    if (row === 0) { suBrick(P, sx, y, bi); const g0 = SU_WORLDS[bi % 4].grass[0]; P.p(sx + 2, y, g0); P.p(sx + 8, y, g0); return; }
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
  function suShrSprite(fr, flat, flash) {
    return once('suShr_' + (flat ? 'flat' : fr) + (flash ? '_f' : ''), () => tile(14, 14, (P, x) => {
      if (flat) {
        P.r(1, 10, 12, 4, '#3b1a0a'); P.r(2, 11, 10, 2, '#c8542c'); P.r(4, 12, 6, 1, '#f4d8a8');
        P.p(3, 11, '#ffe4b8'); P.p(9, 11, '#ffe4b8');
      } else {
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
      }
      if (flash) {
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, 14, 14);
        x.globalCompositeOperation = 'source-over';
      }
    }));
  }
  function suBrick(P, x, y, bi = 0) {
    const b = SU_WORLDS[bi % 4].brick;
    P.r(x, y, 12, 12, b[0]); P.r(x, y, 12, 1, b[1]); P.r(x, y + 6, 12, 1, b[2]);
    P.r(x, y + 5, 12, 1, b[3]); P.r(x, y + 11, 12, 1, b[3]);
    P.r(x + 5, y, 1, 5, b[3]); P.r(x + 2, y + 6, 1, 5, b[3]); P.r(x + 9, y + 6, 1, 5, b[3]);
    P.p(x + 1, y + 1, b[4]); P.p(x + 4, y + 7, b[5]);
  }
  function suPipe(P, x, top, h) {
    const w = SU.PW; x = Math.round(x); const y = Math.round(top);
    P.r(x + 1, y + 6, w - 2, h - 6, '#123a12'); P.r(x + 2, y + 6, w - 4, h - 6, '#3fae3a'); P.r(x + 4, y + 6, 3, h - 6, '#7fe06a'); P.r(x + w - 5, y + 6, 2, h - 6, '#1f7a1f');
    P.vl(x + 4, y + 7, Math.max(1, h - 8), '#b4ffa8');
    P.r(x - 1, y, w + 2, 7, '#123a12'); P.r(x, y + 1, w, 5, '#3fae3a'); P.r(x + 2, y + 1, 3, 5, '#8af07a'); P.r(x + w - 4, y + 1, 3, 5, '#1f7a1f');
    P.hl(x + 1, y + 1, 5, '#c8ffc0');
    if (h >= SU.TALL) { // clinging vine leaf on tall pipes
      P.r(x + 1, y + 12, 2, 6, '#266c2a'); P.p(x + 3, y + 14, '#58c448'); P.p(x + 3, y + 17, '#82e068');
    }
  }
  function suBlock(P, x, y, used, bump, tStep) {
    x = Math.round(x); y = Math.round(y - bump);
    P.r(x, y, 12, 12, '#5a2a0a'); P.r(x + 1, y + 1, 10, 10, used ? '#a8743a' : '#f4b82a'); if (used) { P.r(x + 1, y + 1, 10, 1, '#c8945a'); return; }
    P.r(x + 1, y + 1, 10, 1, '#ffe08a'); P.r(x + 1, y + 10, 10, 1, '#c8841a'); for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.p(x + a, y + b, '#8a4a12');
    // Diagonal 4-frame glint sweep (softened so white '?' glyph stays crisp)
    const gf = Math.floor((tStep || 0) * 5) & 7;
    if (gf < 4) for (let d = 0; d < 10; d++) { const gx = 1 + d, gy = 1 + (gf * 3 - d); if (gy >= 1 && gy <= 10) P.p(x + gx, y + gy, '#ffe478'); }
    for (const [a, b] of [[5, 3], [6, 3], [7, 4], [6, 5], [5, 6], [5, 8]]) { P.p(x + a + 1, y + b + 1, '#8a4a12'); P.p(x + a, y + b, '#ffffff'); }
  }
  function suCoinSpr() {
    return once('suCoin', () => tile(8, 8, (P) => {
      P.r(2, 0, 4, 8, '#3b2433'); P.r(1, 1, 6, 6, '#3b2433');
      P.r(2, 1, 4, 6, '#f2bf33'); P.p(3, 1, '#fff6c0'); P.p(3, 2, '#fff6c0');
      P.vl(4, 2, 4, '#fff2a8'); P.vl(5, 3, 3, '#c89620');
    }));
  }
  function suShroom(ctx, x, gy, step, flat, flash) {
    const ix = Math.round(x);
    if (flat) { ctx.drawImage(suShrSprite(0, true, flash), ix - 7, gy - 14); return; }
    const fr = Math.floor(step * 10) & 3;
    ctx.drawImage(suShrSprite(fr, false, false), ix - 7, gy - 13);
  }
  function Super() {
    let lv, m, en, bees, used, cam, v, phase, pt, stomps, chain, heldBtn, buf, coy, step, mood, moodT, hop, sp = mkSpring(), sAcc = 0, tipT = 3.5, tipOn = false;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
    const GY = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height - 46 - Math.round(cv.height * 0.23) : SU.GY;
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
        step += dt; if (moodT > 0) moodT -= dt;
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || chAct) hideTip();
        }
        gSpring(sp, 1, 1, phase === 'run' && m.kb <= 0 ? (m.ground ? 0.04 : clamp(-m.vy * 0.0003, -0.1, 0.1)) : 0, dt);
        for (const b of lv.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt);
        for (const c of hop) c.t += dt;
        { let w = 0; for (let i = 0; i < hop.length; i++) if (hop[i].t < 0.5) hop[w++] = hop[i]; hop.length = w; }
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
          if (!M.quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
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
          { let w = 0; for (let i = 0; i < bees.length; i++) if (bees[i].alive && bees[i].x > cam - 20) bees[w++] = bees[i]; bees.length = w; }
          cam = Math.max(cam, m.x - 52); api.prog(Math.min(1, m.x / lv.flag));
          if (m.x >= lv.flag - 4) { phase = 'flag'; pt = 0; const n = m.h >= 46 ? 1 : 0; snd('star'); if (n) api.bonus(n, lv.flag - cam, GY - m.h - 30); flt(lv.flag - cam, GY - 70, n === 1 ? 'Высоко!' : 'Флаг!'); m.x = lv.flag - 3; m.vy = 0; break; }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        const bi = (api.level - 1) % 4, w = SU_WORLDS[bi];
        ctx.drawImage(bgSuper(ch, GY, bi), 0, 0);
        if (bi !== 2) {
          mgDiffuse(ctx, 138, 44, 48, 36, bi === 1 ? '#ffc880' : '#fff6d0', 0.22, { core: 0.32 });
          drawSunRays(ctx, GY, step, w.ray, 0.12);
        }
        const clY = (!M.quiet && ch > RH) ? 68 : 40;
        ctx.globalAlpha = bi === 2 ? 0.24 : 0.9;
        for (let k = 0; k < 4; k++) { const cx = ((k * 70 + 30 - cam * 0.12) % 280 + 280) % 280 - 50; ROOMS.cloud(P, cx, clY + (k % 2) * 22 + k * 6, 0.55 + (k % 3) * 0.12); }
        ctx.globalAlpha = 1;
        const mx = Math.round(-((cam * 0.16) % 240)); ctx.drawImage(farMtnsSuper(bi), mx, GY - 72); ctx.drawImage(farMtnsSuper(bi), mx + 240, GY - 72);
        const hx = Math.round(-((cam * 0.45) % 240)); ctx.drawImage(hillsSuper(bi), hx, GY - 64); ctx.drawImage(hillsSuper(bi), hx + 240, GY - 64);
        // ground (layered underground strata with grass lip), with the pits cut out
        const x0 = Math.floor(cam / 12) * 12;
        for (let x = x0; x < cam + RW + 12; x += 12) { if (!groundTile(x)) continue; const sx = Math.round(x - cam), col = Math.floor(x / 12); for (let y = GY, r = 0; y < ch; y += 12, r++) suStrata(P, sx, y, r, col, bi); P.r(sx, GY - 1, 12, 3, w.grass[0]); P.r(sx, GY - 1, 12, 1, w.grass[1]); for (let k = 0; k < 3; k++) P.p(sx + 2 + k * 4, GY - 2, w.grass[2]); if (!groundTile(x - 12)) P.r(sx, GY - 1, 1, ch - GY + 1, '#5a2a0a'); if (!groundTile(x + 12)) P.r(sx + 11, GY - 1, 1, ch - GY + 1, '#5a2a0a'); }
        // the flag and the little castle
        const fx0 = Math.round(lv.flag - cam); if (fx0 > -40 && fx0 < RW + 40) {
          P.r(fx0, GY - 92, 1, 92, '#e8e8ec'); P.r(fx0 + 1, GY - 92, 1, 92, '#a8a8b4'); P.ell(fx0 + 0.5, GY - 94, 2.2, 2.2, '#3fdc7a'); P.r(fx0 - 4, GY - 3, 10, 3, '#5a5a66');
          const fy = Math.round(GY - 88 + (phase === 'flag' || phase === 'next' ? Math.min(70, pt * 70) : 0)); P.r(fx0 - 15, fy, 15, 10, '#ffd23a'); P.r(fx0 - 15, fy, 15, 1, '#fff08a'); P.r(fx0 - 15, fy + 9, 15, 1, '#c89a12'); P.ell(fx0 - 8, fy + 5, 3.5, 2, '#a86a28'); P.p(fx0 - 9, fy + 4, '#f4d8a8');
          const cx = fx0 + 36; for (let y = GY - 36; y < GY; y += 12) for (let x = cx; x < cx + 36; x += 12) suBrick(P, x, y, bi); for (let k = 0; k < 3; k++) suBrick(P, cx + k * 12 + 2, GY - 44, bi); P.r(cx + 14, GY - 18, 8, 18, '#1a0a04'); P.r(cx + 15, GY - 20, 6, 2, '#1a0a04'); }
        for (const o of lv.obs) if (o.type === 'pipe') { const sx = o.x - cam; if (sx > -24 && sx < RW + 4) suPipe(P, sx, GY - o.h, o.h + 2); }
        for (const b of lv.blocks) { const sx = b.x - cam; if (sx > -14 && sx < RW + 2) { if (!b.used) drawGlow(ctx, sx + 6, GY - b.y - 6, 10, '#ffd84a', 0.25 + 0.1 * Math.sin(step * 4 + b.x)); suBlock(P, sx, GY - b.y - 12, b.used, b.bump > 0 ? Math.sin(Math.PI * (1 - b.bump / 0.15)) * 3 : 0, step + b.x * 0.01); } }
        for (const e of en) { const sx = e.x - cam; if (sx < -14 || sx > RW + 14) continue; if (e.alive) suShroom(ctx, sx, GY, e.step, false, false); else if (e.flat > 0) suShroom(ctx, sx, GY, 0, true, e.flat > 0.39); }
        const bee = ARTG.bee(); for (const b of bees) {
          const sx = Math.round(b.x - cam);
          if (sx >= RW && sx <= RW + 52) {
            const wy0 = clamp(Math.round(GY - b.y - 5), 58, GY - 24), bl = (Math.floor(step * 14) & 1);
            P.r(RW - 11, wy0, 9, 11, '#3b2433'); P.r(RW - 10, wy0 + 1, 7, 9, bl ? '#e8453c' : '#ffd23a');
            pxText(P, '!', RW - 7, wy0 + 3, bl ? '#ffffff' : '#3b2433');
          }
          if (sx > -14 && sx < RW + 14) { const by = Math.round(GY - b.y - 7); ctx.drawImage(bee, sx - 8, by); const bf = Math.floor(step * 28 + b.x) & 3; const wy = bf === 0 ? by : bf === 2 ? by + 2 : by + 1; P.r(sx - 1, wy, 5, 2, '#7ca8c4'); P.r(sx, wy, 3, 1, bf & 1 ? '#e8f6ff' : '#ffffff'); }
        }
        // Абибян: run cycle / jump / fall; alpha/flash blink while hurt (never vanishes!)
        const air = !m.ground && phase !== 'next', f6 = Math.floor(m.step * 15) % 6;
        if (!M.quiet && !air && phase === 'run' && (f6 === 1 || f6 === 4)) {
          P.p(Math.round(m.x - cam - 5), GY, '#e8dcc0');
        }
        const invBlink = m.inv > 0 && phase === 'run' && (Math.floor(step * 14) & 1);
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
        if (m.inv > 0 && phase === 'run') { ctx.save(); ctx.globalAlpha = invBlink ? 0.45 : 0.88; }
        drawM(ctx, p, m.x - cam, GY - m.h, { sx: sp.sx, sy: sp.sy, rot: sp.rot + runTilt, flash: invBlink ? 0.55 : 0 });
        if (m.inv > 0 && phase === 'run') ctx.restore();
        // the coins popping out of the blocks
        for (const c of hop) { const k = c.t / 0.5; if (k > 1) continue; const img = suCoinSpr(); const cx0 = Math.round(c.x - cam + 6), cy0 = Math.round(GY - c.y - 14 - Math.sin(Math.PI * k) * 22); drawGlow(ctx, cx0, cy0 + 4, 8, '#ffd23a', 0.45 * (1 - k)); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.drawImage(img, cx0 - 4, cy0); ctx.globalAlpha = 1; }
      },
      down() { if (phase !== 'run') return; hideTip(); heldBtn = true; if (m.ground || coy > 0) jump(); else buf = 0.12; },
      up() { heldBtn = false; if (phase !== 'run') return; if (m.vy < -SU.CUT) m.vy = -SU.CUT; },
      key(k, d) { if (k === 'Space' || k === 'ArrowUp' || k === 'Enter' || k === 'KeyW') { if (d) g.down(); else g.up(); } },
      // test hooks
      get gy() { return GY; },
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
      if (L === api.st0) { tipT = 3.5; tipOn = true; tip('Тапай — прыжок, держи — выше!'); }
    }
    function landFx() { gSquish(sp, 1.20, 0.82); api.dust(m.x - cam, GY - m.h, '#e8e0c8', 4); for (let k = 0; k < 3; k++) fx.spawn('crumb', m.x - cam + rnd(-5, 5), GY - m.h, { c: '#e8e0c8', sz: 2, vx: rnd(-20, 20) - v * 0.5, vy: rnd(-30, -10), g: 200, life: 0.35 }); }
    function bonk(b) { b.used = true; b.bump = 0.15; used++; snd('pop'); gSquish(sp, 1.14, 0.88); api.stars(b.x - cam + 6, GY - b.y - 12, '#ffd23a', 4); api.ring(b.x - cam + 6, GY - b.y - 6, 3, 14, '#ffe066', 0.28); if (used === 1 || used === 3) { hop.push({ x: b.x, y: b.y + 12, t: 0 }); api.bonus(1, b.x - cam + 6, GY - b.y - 34); } else flt(b.x - cam + 6, GY - b.y - 24, 'Пусто!'); }
    function stomp(e) { e.alive = 0; e.flat = 0.45; stomps++; chain++; mood = 'yay'; moodT = 0.5; snd(chain >= 2 ? 'spLoot' : 'squeak', chain + 2); m.vy = -(heldBtn ? 230 : 190); m.ground = false; gSquish(sp, 0.82, 1.24); api.hitStop(0.04); api.shake(3.2); api.kick(0, 2.5);
      const sx = e.x - cam, sy = GY - (e.y !== undefined ? e.y : 6);
      api.ring(sx, sy, 3, 18, '#ffd23a', 0.32, 0.5);
      api.popnum(sx, sy - 10, chain >= 2 ? '×' + chain + '!' : '+1', chain >= 2 ? '#ffe066' : '#fff8e0', 0.5);
      hop.push({ x: e.x - 6, y: (e.y !== undefined ? e.y : 6), t: 0 });
      api.coin(1, sx, sy - 20);
      for (let k = 0; k < 5; k++) fx.spawn('spark', sx + rnd(-6, 6), sy + rnd(-4, 4), { life: 0.35, vx: -v }); if (chain >= 3) api.bonus(1, sx, sy - 32); }
    function hurt(why) { mood = 'hurt'; moodT = 0.6; m.inv = 0.85; gSquish(sp, 1.26, 0.76, -0.14); if (api.hurt()) die(); }
    function pitFall() { const o = lv.obs.find((q) => q.type === 'pit' && m.x > q.x - SU.MW && m.x < q.x + q.w + SU.MW); mood = 'hurt'; moodT = 0.6;
      if (api.hurt()) { die(); return; } m.inv = 1.5; m.x = o ? o.x + o.w + SU.MW : m.x + 30; m.h = 64; m.vy = 0; m.ground = false; m.kb = 0; snd('whoosh'); }
    function die() { phase = 'dead'; m.vy = -260; snd('fail'); }
    return g;
  }

  return Super;
});
