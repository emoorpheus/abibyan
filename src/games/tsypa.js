'use strict';
MINI.register('tsypa', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, tip, flt, easeOf, mkSpring, gSpring, gSquish, mgSkyBand, drawGlow, mgDiffuse, drawSunRays, tile, ARTG, api } = M;
  // =====================================================================
  // 3) Обезьянка-цыпа — flappy wingless plush monkey-bird through thorny vines
  // =====================================================================
  const TS_SKIES = [
    ['#4f9ee0', '#6bb8ec', '#8ed0f4', '#b4e4fa', '#d8f4fc', '#f2ecd2'], // Morning
    ['#4482c8', '#689ad4', '#9ab2cc', '#cfa898', '#f0be82', '#ffe6a6'], // Golden Afternoon
    ['#483676', '#7c4884', '#b85c7c', '#e08260', '#f4b468', '#ffeca8'], // Sunset
    ['#0e1432', '#162048', '#202e5e', '#2a4072', '#2f5476', '#2a6258'], // Starlight Jungle
  ];
  function bgTsypa(ch = RH, biome = 0) {
    return once('bgTsypa_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, ch, TS_SKIES[biome % 4]);
      if (biome === 3) {
        for (let k = 0; k < 28; k++) P.p(Math.floor(PX.hash(k, 1, 95) * RW), 16 + Math.floor(PX.hash(k, 2, 95) * Math.max(80, ch - 110)), k % 4 === 0 ? '#ffffff' : '#b8c8ff');
        P.circ(138, ch > RH ? 78 : 50, 9, '#fff2b0'); P.circ(142, ch > RH ? 76 : 48, 8, TS_SKIES[3][1]);
      }
    }));
  }
  function hillsTsypa() { return once('hillsTsypa', () => tile(RW, 90, (P) => {
    for (let i = 0; i < RW; i++) { const h = Math.round(28 + Math.sin(i / 30 * Math.PI) * 10 + Math.sin(i / 9) * 3); P.vl(i, h, 90 - h, '#8bc2a8'); P.p(i, h, '#bce4c6'); P.p(i, h + 1, '#a4d4b6'); }
    for (let i = 0; i < RW; i++) { const h = Math.round(48 + Math.sin(i / 22 * Math.PI + 1.4) * 7 + Math.sin(i / 7) * 2); P.vl(i, h, 90 - h, '#6aa87e'); P.p(i, h, '#8ecc94'); }
  })); }
  function jungleTsypa() { return once('jungleTsypa', () => tile(RW, 60, (P) => {
    for (let i = 0; i < RW; i++) { const h = Math.round(16 + Math.sin(i / 15 * Math.PI) * 6 + Math.sin(i / 5) * 2); P.vl(i, h, 60 - h, '#3a8b38'); P.p(i, h, '#78cf5c'); P.p(i, h + 1, '#58b448'); }
    for (let k = 0; k < 10; k++) { const x = k * 18 + 6; P.ell(x, 24, 9, 6, '#266c2e'); P.ell(x - 1, 21, 7, 4, '#3e923c'); P.ell(x - 3, 19, 4, 2, '#7ad05c'); if (k % 3 === 1) P.p(x + 2, 22, '#ffe868'); }
    // Enriched bottom grass strip + soil + pebbles + tiny toadstool mushrooms
    P.r(0, 48, RW, 12, '#6b4423'); P.hl(0, 48, RW, '#3a8b38'); P.hl(0, 49, RW, '#82d660'); P.hl(0, 50, RW, '#4a2c16');
    for (let i = 2; i < RW; i += 6) { const gh = 2 + (i % 3); P.vl(i, 48 - gh, gh, i % 12 === 2 ? '#98e872' : '#58b448'); }
    for (let k = 0; k < 24; k++) {
      const px = Math.floor(PX.hash(k, 3, 9) * RW), py = 52 + Math.floor(PX.hash(k, 4, 9) * 7);
      if (k % 7 === 0 && px + 3 < RW) { P.r(px, py, 3, 2, '#3a2418'); P.p(px + 1, py, '#a8a098'); }
      else P.p(px, py, k % 2 ? '#8a5e3a' : '#52321a');
    }
    for (const mx of [28, 94, 152]) {
      P.r(mx, 46, 2, 2, '#f0e6d0'); P.r(mx - 1, 44, 4, 2, '#d83834'); P.p(mx, 44, '#ffffff');
    }
  })); }
  function thornTile() { return once('thorn', () => tile(26, 24, (P) => { P.r(4, 0, 18, 24, '#18301c'); P.r(5, 0, 16, 24, '#2a7230'); P.r(7, 0, 7, 24, '#3e963c'); P.vl(8, 0, 24, '#6ec856'); P.vl(19, 0, 24, '#1e5424'); for (let y = 0; y < 24; y += 6) { P.line(5, y, 20, y + 4, '#1e5626'); P.line(6, y + 1, 19, y + 5, '#4ea848'); } P.r(0, 5, 4, 2, '#18301c'); P.p(0, 5, '#fff0cc'); P.p(1, 6, '#e6cc9a'); P.r(22, 16, 4, 2, '#18301c'); P.p(25, 16, '#fff0cc'); P.p(24, 17, '#e6cc9a'); P.ell(3, 13, 3, 2, '#58b448'); P.p(2, 12, '#8ee070'); })); }
  // Outlined conical rose-thorns tucked flush inside cap contour; leftmost upper thorn keeps (3, 1) bright red for verify_stage3_iphone17_ux.js
  function thornCap() { return once('thornCap', () => tile(32, 12, (P) => {
    P.ell(16, 6, 15, 5.5, '#18301c'); P.ell(16, 6, 14, 4.6, '#2a7230'); P.ell(14, 4.8, 10, 2.5, '#58b448'); P.hl(8, 3, 10, '#88dc6c');
    for (let k = 0; k < 5; k++) {
      const tx = 3 + k * 6;
      P.r(tx - 1, 1, 3, 3, '#18301c'); P.p(tx, 0, '#18301c'); P.p(tx, 1, '#ff5448'); P.p(tx, 2, '#d8342e');
      P.r(tx - 1, 8, 3, 3, '#18301c'); P.p(tx, 11, '#18301c'); P.p(tx, 9, '#ff5448'); P.p(tx, 10, '#d8342e');
    }
  })); }
  function thornTileMove() { return once('thornM', () => tile(26, 24, (P) => { P.r(4, 0, 18, 24, '#18301c'); P.r(5, 0, 16, 24, '#2a7230'); P.r(7, 0, 7, 24, '#44a040'); P.vl(8, 0, 24, '#76d45a'); P.vl(19, 0, 24, '#1e5424'); for (let y = 0; y < 24; y += 6) { P.line(5, y, 20, y + 4, '#1e5626'); P.line(6, y + 1, 19, y + 5, '#4ea848'); } P.r(0, 5, 4, 2, '#18301c'); P.p(0, 5, '#ffd23a'); P.p(1, 6, '#e69820'); P.r(22, 16, 4, 2, '#18301c'); P.p(25, 16, '#ffd23a'); P.p(24, 17, '#e69820'); P.ell(10, 9, 2, 2, '#ff9838'); P.p(10, 8, '#fff4a8'); P.ell(16, 19, 2, 2, '#ff9838'); P.p(16, 18, '#fff4a8'); })); }
  function thornCapMove() { return once('thornCapM', () => tile(32, 12, (P) => {
    P.ell(16, 6, 15, 5.5, '#18301c'); P.ell(16, 6, 14, 4.6, '#2a7230'); P.ell(14, 4.8, 10, 2.5, '#58b448'); P.hl(8, 3, 10, '#88dc6c');
    for (let k = 0; k < 5; k++) {
      const tx = 3 + k * 6;
      P.r(tx - 1, 1, 3, 3, '#18301c'); P.p(tx, 0, '#18301c'); P.p(tx, 1, '#ffd23a'); P.p(tx, 2, '#ff9838');
      P.r(tx - 1, 8, 3, 3, '#18301c'); P.p(tx, 11, '#18301c'); P.p(tx, 9, '#ffd23a'); P.p(tx, 10, '#ff9838');
    }
  })); }
  const _tsRes = new WeakMap();
  function tsResamp(src, mode) {
    let slot = _tsRes.get(src);
    if (slot && slot[mode]) return slot[mode];
    const sw = src.width, sh = src.height;
    const nw = mode === 'sq' ? sw + 2 : Math.max(4, sw - 2);
    const nh = mode === 'sq' ? Math.max(4, sh - 2) : sh + 2;
    const tmp = PX.canvas(sw, sh, true), tx = tmp.getContext('2d', { willReadFrequently: true });
    tx.drawImage(src, 0, 0);
    const sd = tx.getImageData(0, 0, sw, sh).data;
    const out = PX.canvas(nw, nh), ox = out.getContext('2d'), od = ox.createImageData(nw, nh), dd = od.data;
    for (let y = 0; y < nh; y++) {
      const sy = Math.floor(y * sh / nh) * sw;
      for (let x = 0; x < nw; x++) {
        const si = (sy + Math.floor(x * sw / nw)) * 4, di = (y * nw + x) * 4;
        dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = sd[si + 3];
      }
    }
    ox.putImageData(od, 0, 0);
    if (!slot) { slot = {}; _tsRes.set(src, slot); }
    slot[mode] = out;
    return out;
  }
  function Tsypa() {
    let m, cols, passed, started, dead, scroll, nextGold, sayCD, talkT, grazeStreak = 0, sp = mkSpring(), bAcc = 0;
    const BX = 56;
    const playH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const floorY = () => { const ph = playH(); return ph - (ph > RH ? 20 : 10); };
    const cheepsOn = () => !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
    const chirp = () => {
      if (M.quiet || dead || cheepsOn()) return;
      const pool = (DATA.LINES && DATA.LINES.g_tsypa) || ['Клюк-клюк!', 'Клюк-клюк, я птичка!'];
      const line = pick(pool);
      talkT = 0.75;
      const minY = playH() > RH ? 76 : 46;
      flt(clamp(m.x + 22, 42, 138), Math.max(minY, m.y - 18), line);
      if (typeof AUDIO !== 'undefined' && AUDIO.say) AUDIO.say(line, { mood: 'happy' });
    };
    const g = {
      snapY: 120,
      init(L) { const mid = Math.round(playH() * 0.46); m = { y: mid, vy: 0, flap: 0, x: BX, grounded: false, inv: 0 }; sp = mkSpring(); cols = []; passed = 0; started = false; dead = false; scroll = 0; nextGold = 5; sayCD = rnd(1.8, 3.2); talkT = 0; grazeStreak = 0; bAcc = 0; api.prog(0); tip('Тапни, чтобы подлететь!'); },
      demo() { tip(null); started = true; m.y = 182; m.vy = -195; m.flap = 0.2; cols.push(mkCol(148, 160, 88)); },
      get cols() { return cols; },
      st: () => ({ x: m.x, y: m.y, vy: m.vy, inv: m.inv, dead, started, passed, hearts: api.hearts }),
      cheepsOpts() {
        const next = cols.find((c) => c.x >= m.x - 10);
        return { gapY: next ? Math.round(next.cy) : Math.round(playH() * 0.5) };
      },
      cheepsAnchor() {
        const nc = cols.find((c) => !c.passed && c.x >= 96 && c.x <= RW + 10);
        return nc ? { x: Math.round(nc.x), y: Math.round(nc.cy - nc.gap / 2 - 4) } : { x: 140, y: 120 };
      },
      cheepsApply() {
        tip(null);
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
        if (!started) { m.y = Math.round(ph * 0.46) + Math.sin(M.gT * 3) * 4; return; }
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
        if (m.inv > 0) m.inv = Math.max(0, m.inv - dt);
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
        { let w = 0; for (let i = 0; i < cols.length; i++) if (cols[i].x > -30) cols[w++] = cols[i]; cols.length = w; }
        const spacing = Math.max(84, 114 - L * 3.5); const last = cols[cols.length - 1];
        if (!last || last.x < RW + 20 - spacing) {
          const e = easeOf('tsypa');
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
          if (!c.passed && c.x + 12 < m.x) {
            c.passed = true; passed++;
            if (Math.abs(m.y - c.cy) < c.gap * 0.16) {
              grazeStreak++;
              snd('spLoot', grazeStreak + 2);
              api.stars(c.x + 6, Math.round(m.y), '#ffe066', 6);
              api.ring(m.x, m.y, 4, 18, '#ffd23a', 0.28);
              const bonusHit = grazeStreak > 0 && grazeStreak % 3 === 0;
              api.popnum(m.x, m.y - 14, bonusHit ? '+1!' : '×' + grazeStreak + '!', '#ffe066', 0.55);
              if (!cheepsOn()) flt(clamp(m.x + 10, 32, 148), Math.max(playH() > RH ? 76 : 46, m.y - 24), bonusHit ? 'Ровно! +1' : 'Ровно!');
              if (bonusHit) api.bonus(1);
            } else {
              grazeStreak = 0; snd('pop');
              api.stars(c.x + 6, clamp(m.y, c.cy - c.gap * 0.35, c.cy + c.gap * 0.35), '#a8f498', 4);
              api.ring(m.x, m.y, 3, 14, '#fff6c0', 0.24);
            }
            api.prog((passed % 10) / 10); if (passed % 10 === 0) api.levelUp();
          }
          if (c.gold && Math.abs(c.x - m.x) < 16 && Math.abs(c.cy - m.y) < 18) { c.gold = 0; gSquish(sp, 0.88, 1.16); api.bonus(1, c.x, c.cy - 10); api.stars(c.x, c.cy, '#ffd23a', 6); api.ring(c.x, c.cy, 3, 16, '#ffe066', 0.3); }
          const x0 = c.x - 10, x1 = c.x + 10, top = c.cy - c.gap / 2, bot = c.cy + c.gap / 2;
          const hitBox = (ry0, ry1) => m.x + rx > x0 + 2 && m.x - rx < x1 - 2 && m.y + ry > ry0 && m.y - ry < ry1;
          if (m.inv <= 0 && (hitBox(-50, top - 1) || hitBox(bot + 1, ph))) { crash('col', c); break; }
        }
        if (m.y + ry > fy) {
          if (m.inv <= 0) crash('floor');
          else { m.y = fy - ry; m.vy = Math.min(m.vy, -170); m.flap = 0.16; }
        }
        if (!M.quiet && !dead && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
          const hz = CHEEPS.mg.hazards();
          for (let i = hz.length - 1; i >= 0; i--) {
            const h = hz[i];
            if (Math.hypot(h.x - m.x, h.y - m.y) < 13) { CHEEPS.mg.hitHazard(i); if (m.inv <= 0) crash('booger'); break; }
          }
        }
        if (m.y - ry < topCap) { m.y = topCap + ry; if (m.vy < -40) fx.spawn('puff', m.x, topCap, { c: '#ffffff', r0: 1.5, r1: 4, vx: -14, vy: 8, life: 0.25 }); m.vy = Math.max(0, m.vy); }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH, gndH = ch > RH ? 20 : 10, sunY = ch > RH ? 76 : 48;
        const biome = Math.floor((api.level - 1) / 2) % 4;
        ctx.drawImage(bgTsypa(ch, biome), 0, 0);
        if (biome !== 3) {
          const fl = 0.94 + 0.06 * Math.sin(M.gT * 2.4);
          mgDiffuse(ctx, 136, sunY, 46, 36, biome === 2 ? '#ffc070' : '#fff8d4', 0.22 * fl, { core: 0.35 });
          drawSunRays(ctx, ch, M.gT, biome === 2 ? '#ffd8a0' : '#fff6d4', 0.12);
          P.p(136, sunY, '#ffffff'); P.p(135, sunY - 1, '#fff4b8');
        }
        if (!M.quiet) for (let wi = 0; wi < 3; wi++) {
          const wx = ((200 - ((scroll * 1.4 + wi * 65) % 210)) + 210) % 210 - 15;
          const wy = (ch > RH ? 88 : 72) + wi * 56;
          ctx.globalAlpha = 0.35; P.r(Math.round(wx), wy, 7, 1, '#ffffff'); ctx.globalAlpha = 1;
        }
        mgDiffuse(ctx, m.x, m.y, 18, 16, '#fff4c8', 0.18);
        // 5x3 2-frame V-wing distant sky birds
        const bCol = biome === 3 ? '#7c92c0' : '#3b4e60', wCol = biome === 3 ? '#a0b4dc' : '#5a7890';
        for (let bi = 0; bi < 3; bi++) {
          const bx = Math.round(((bi * 68 - scroll * 0.22 + M.gT * 8) % 210 + 210) % 210 - 15);
          const by = (ch > RH ? 66 : 42) + bi * 22 + Math.round(Math.sin(M.gT * 4 + bi) * 2);
          const f2 = Math.floor(M.gT * 7 + bi) & 1;
          const wy = f2 ? -1 : 1;
          P.p(bx - 2, by + wy, wCol); P.p(bx - 1, by, bCol); P.p(bx, by + 1, bCol); P.p(bx + 1, by, bCol); P.p(bx + 2, by + wy, wCol);
        }
        ctx.globalAlpha = biome === 3 ? 0.28 : 0.9; for (let k = 0; k < 4; k++) { const x = ((k * 70 - scroll * 0.15) % 260 + 260) % 260 - 40; ROOMS.cloud(P, x, (ch > RH ? 74 : 50) + k * 30, 0.6 + (k % 2) * 0.3); } ctx.globalAlpha = 1;
        const hx = -((scroll * 0.3) % RW), jx = -((scroll) % RW), gOff = gndH - 10;
        ctx.drawImage(hillsTsypa(), Math.round(hx), ch - 110 - gOff); ctx.drawImage(hillsTsypa(), Math.round(hx + RW), ch - 110 - gOff);
        ctx.drawImage(jungleTsypa(), Math.round(jx), ch - 58 - gOff); ctx.drawImage(jungleTsypa(), Math.round(jx + RW), ch - 58 - gOff);
        for (const c of cols) drawCol(ctx, P, c);
        // Ground soil strip covers vine bases while keeping lower thorn caps 100% visible in front of bushes
        ctx.drawImage(jungleTsypa(), 0, 48, RW, 12, Math.round(jx), ch - gndH, RW, 12);
        ctx.drawImage(jungleTsypa(), 0, 48, RW, 12, Math.round(jx + RW), ch - gndH, RW, 12);
        if (gndH > 12) { P.r(0, ch - gndH + 12, RW, gndH - 12, '#422614'); for (let k = 0; k < 14; k++) P.p((k * 17 + Math.round(jx + RW)) % RW, ch - gndH + 14 + (k % 4), '#6b4423'); }
        // Обезьянка-цыпа (native pixel poses + discrete integer squash/stretch — zero mixels!)
        const tPose = dead ? 'dead' : (m.flap > 0 || m.vy < -70 || talkT > 0) ? 'climb' : m.vy > 105 ? 'dive' : 'glide';
        const baseSpr = ARTG.tsypa(tPose);
        const sqMode = sp.sy <= 0.88 ? 'sq' : sp.sy >= 1.12 ? 'st' : null;
        const spr = sqMode ? tsResamp(baseSpr, sqMode) : baseSpr;
        if (!dead && m.flap > 0) {
          ctx.globalAlpha = 0.55;
          P.r(Math.round(m.x - 16), Math.round(m.y + 4), 5, 1, '#ffffff');
          P.r(Math.round(m.x - 20), Math.round(m.y + 7), 4, 1, '#e8f6ff');
          ctx.globalAlpha = 1;
        }
        const blinkInv = m.inv > 0 && !dead && (Math.floor(M.gT * 14) & 1);
        if (blinkInv) { ctx.save(); ctx.globalAlpha = 0.45; }
        const ky = clamp(Math.round((1 - sp.sy) * 6), -2, 2), kx = clamp(Math.round((1 - sp.sx) * 4), -1, 1);
        ctx.drawImage(spr, Math.round(m.x + kx - spr.width / 2), Math.round(m.y + ky - spr.height / 2));
        if (blinkInv) ctx.restore();
      },
      down() {
        if (dead) return;
        if (!started) tip(null);
        started = true; m.vy = -205 * (1 + 0.08 * GAME.fat()); m.flap = 0.22; snd('flap'); gSquish(sp, 1.20, 0.82);
        api.ring(m.x - 4, m.y + 8, 2, 10, '#e8f6ff', 0.22, 0.55);
        for (let k = 0; k < 3; k++) fx.spawn('puff', m.x - 8 + rnd(-4, 4), m.y + 8 + rnd(-2, 3), { c: '#d8d4dc', r0: 1.5, r1: 4, vx: -18 + rnd(-8, 4), vy: 12 + rnd(-4, 8), life: 0.3 });
      },
      key(k, d) { if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter')) g.down(); },
    };
    function mkCol(x, cy, gap = 88) { return { x, cy, gap, passed: false, vy: 0 }; }
    function crash(why, col) {
      if (dead || m.inv > 0) return;
      grazeStreak = 0;
      const died = api.hurt();
      gSquish(sp, 1.32, 0.70);
      for (let k = 0; k < (died ? 10 : 6); k++) {
        const a = rnd(0, Math.PI * 2);
        fx.spawn('leaf', m.x, m.y, { c: k % 3 === 0 ? '#e4dce4' : k % 2 ? '#b8b2bc' : '#d8c8bc', vx: Math.cos(a) * rnd(30, 75), vy: Math.sin(a) * rnd(25, 65) - 18, g: 55, drag: 1.5, wob: 7, life: rnd(0.55, 1.0) });
      }
      fx.spawn('ring', m.x, m.y, { r0: 4, r1: 16, life: 0.3 });
      if (died) {
        dead = true; if (AUDIO.hush) AUDIO.hush(); snd('pop'); api.hitStop(0.05); api.shake(6); m.vy = -60;
        return;
      }
      m.inv = 1.45;
      const ph = playH(), fy = floorY(), topCap = ph > RH ? 60 : 34;
      if (why === 'floor') { m.y = fy - 12; m.vy = -215; }
      else if (col) {
        const safeY = clamp(col.cy, topCap + 20, fy - 24);
        m.y = m.y + (safeY - m.y) * 0.45;
        m.vy = m.y > safeY ? -165 : -95;
      } else { m.vy = -135; }
      m.flap = 0.22; bAcc = 0;
    }
    function drawCol(ctx, P, c) {
      const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH, mv = !!c.vy;
      const x = Math.round(c.x - 13), top = Math.round(c.cy - c.gap / 2), bot = Math.round(c.cy + c.gap / 2);
      const tl = mv ? thornTileMove() : thornTile(), cap = mv ? thornCapMove() : thornCap();
      for (let y = top - 24; y > -24; y -= 24) ctx.drawImage(tl, x, y); for (let y = bot; y < ch; y += 24) ctx.drawImage(tl, x, y);
      // Contact shadows + side moss tufts tucked flush against vine shaft
      ctx.save(); ctx.globalAlpha = 0.30; P.r(x + 4, top - 11, 18, 3, '#0c1c10'); P.r(x + 4, bot + 7, 18, 3, '#0c1c10'); ctx.restore();
      P.r(x + 2, top - 18, 2, 4, '#58b448'); P.r(x + 22, bot + 12, 2, 4, '#58b448');
      ctx.drawImage(cap, x - 3, top - 8); ctx.drawImage(cap, x - 3, bot - 4);
      if (mv) {
        const ax = Math.round(c.x), up = c.vy < 0;
        for (const cy0 of [top - 4, bot + 1]) {
          P.r(ax - 2, cy0, 5, 3, '#18301c');
          if (up) { P.p(ax, cy0, '#fff6c0'); P.r(ax - 1, cy0 + 1, 3, 1, '#fff6c0'); }
          else { P.r(ax - 1, cy0, 3, 1, '#fff6c0'); P.p(ax, cy0 + 1, '#fff6c0'); }
        }
      }
      if (c.gold) { const gy0 = Math.round(c.cy + Math.sin(M.gT * 4) * 2); drawGlow(ctx, c.x, gy0, 12, '#ffd84a', 0.52); ctx.drawImage(ARTG.gold(), Math.round(c.x - 8), gy0 - 8); if (Math.floor(M.gT * 8) % 4 === 0) ctx.drawImage(FX.G.spark, Math.round(c.x + 3), gy0 - 10); }
    }
    return g;
  }

  return Tsypa;
});
