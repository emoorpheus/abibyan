'use strict';
MINI.register('d_keys', (M) => {
  const { RW, RH, pick, once, snd, msg, tip, flt, GK, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, rng, api } = M;
  // =====================================================================
  // Duels with friends (same scenery as the solo games, a rival on screen)
  // =====================================================================
  // ---- 4) «Ключики» vs Жучок (Round 7 #2b): memory pairs. 18 keyring tags lie face down (9 pairs). Open two: a pair is yours and you go
  // again; no pair → both flip back and it is the other one's turn. First to 5 pairs wins (9 pairs → never a draw).
  // puzzle: the board model B is the single source of truth, the view only reads it; input is locked while two tags are open.
  // game-ai: Жучок is a small FSM (think → go → flip → think2 → go → flip → wait) — the decision layer picks a tag, the motion layer
  // flies him to the board and walks him from tag to tag; he remembers a tag he has seen with a probability that grows with the stage.
  const KCOL = 6, KTW = 24, KTH = 32, KGX = 4, KGY = 6, KX0 = 8, KY0 = 74, KREST = [146, 250];
  const KICONS = ['keyG', 'keyS', 'banana', 'coin', 'home', 'heart', 'star', 'sprout', 'lock'], KMEM = [0.35, 0.46, 0.56, 0.63, 0.68];
  function keyIcon(gold) { return once(gold ? 'keyG' : 'keyS', () => MONKEY.sprite(12, 12, (a) => { const m = gold ? a.mat('gold', '#f2bf33') : a.mat('lockS', '#a7adb8'); a.ell(3.4, 5.6, 3.1, 3.1, MONKEY.K.IT, m); a.box(5.8, 4.8, 11.6, 6.6, MONKEY.K.IT, m); a.box(8.2, 6.2, 9.6, 9.2, MONKEY.K.IT, m); a.box(10.3, 6.2, 11.6, 8.4, MONKEY.K.IT, m); },
    (d) => { d.px(3, 5, '#3b2433'); d.px(3, 6, '#3b2433'); d.px(4, 5, '#3b2433'); d.px(4, 6, '#3b2433'); d.px(2, 3, gold ? '#fff6c0' : '#ffffff'); d.px(7, 5, gold ? '#fff6c0' : '#ffffff'); })); }
  function keyArt(ic) { return ic === 'keyG' ? keyIcon(true) : ic === 'keyS' ? keyIcon(false) : ic === 'banana' ? ART.food('banana') : ART.icon(ic); }
  function bgKeys(dy = 0, ch = RH, tall = false) { return once('bgKeys2_' + dy + '_' + ch + '_' + (tall ? 1 : 0), () => tile(RW, ch, (P) => {
    const kth = tall ? 36 : KTH, kgy = tall ? 8 : KGY;
    const matH = tall ? (kth * 3 + kgy * 2 + 16) : 128;
    const matB = 66 + dy + matH;
    const flY = tall ? (matB + 12) : (210 + dy);
    ROOMS.vgrad(P, 0, 0, RW, flY, ['#d8bf9c', '#e6d1b4', '#ecdcc2']); for (let k = 0; k < 40; k++) P.p(Math.floor(PX.hash(k, 3, 7) * RW), 50 + dy + Math.floor(PX.hash(k, 4, 7) * 150), '#d4bc98');
    // Hallway wainscoting panel trim
    P.r(0, flY - 44, RW, 40, '#c8aa82'); P.hl(0, flY - 44, RW, '#b49266'); P.hl(0, flY - 43, RW, '#f0dfc4');
    for (let px = 6; px < RW - 16; px += 34) { P.r(px, flY - 37, 28, 26, '#bfa076'); P.hl(px + 1, flY - 36, 26, '#d8be98'); }
    P.r(0, flY - 4, RW, 4, '#8a5a32'); P.hl(0, flY - 4, RW, '#b07a46'); P.r(0, flY, RW, ch - flY, '#b88a58');
    for (let y = flY + 8; y < ch; y += 9) P.hl(0, y, RW, '#a07444');
    const planks = Math.max(1, Math.floor((ch - flY) / 9));
    for (let k = 0; k < 24; k++) P.vl((k * 37 + (k % 3) * 11) % RW, flY + (k % planks) * 9 + 1, 8, '#a07444');
    // Woven hallway runner rug filling empty lower floor
    if (ch - flY > 40) {
      const rTop = flY + 12, rBot = Math.min(ch - 14, flY + 106);
      P.rbox(8, rTop, RW - 16, rBot - rTop, ['#4a2626', '#7a3438', '#a8484c', '#d87a70']);
      P.r(12, rTop + 4, RW - 24, rBot - rTop - 8, '#8a3a3e');
      for (let x = 16; x < RW - 16; x += 8) { P.r(x, rTop + 5, 4, 2, '#f0d494'); P.r(x, rBot - 7, 4, 2, '#f0d494'); }
      for (let x = 22; x < RW - 22; x += 22) {
        const ry = Math.round((rTop + rBot) / 2);
        P.ell(x, ry, 5, 3, '#c89854'); P.p(x, ry, '#fff0c0');
      }
    }
    // Two wooden pair-tray stands beside Abibyan (left) & Zhuk (right)
    const trayY = tall ? (298 + dy) : (264 + dy);
    for (const tx of [66, 104]) {
      P.rbox(tx, trayY, 30, 12, ['#3b2433', '#5a3418', '#7a4a26', '#a87244']);
      P.r(tx + 2, trayY + 2, 26, 8, '#2e5a3a');
      P.hl(tx + 2, trayY + 2, 26, '#488858');
    }
    // the felt mat under the tags (the hall key-rack wood frames it + stitched inner border + corner brass tacks)
    P.rbox(3, 66 + dy, RW - 6, matH, ['#3b2433', '#5a3418', '#7a4a26', '#a06a3c']); P.rbox(6, 69 + dy, RW - 12, matH - 6, ['#2a3a2a', '#2e5a3a', '#3a7048', '#4a8458']);
    for (let k = 0; k < 60; k++) P.p(8 + Math.floor(PX.hash(k, 5, 9) * (RW - 16)), 71 + dy + Math.floor(PX.hash(k, 6, 9) * (matH - 10)), '#35663f');
    for (let sx = 9; sx < RW - 9; sx += 4) { P.p(sx, 71 + dy, '#5a9a66'); P.p(sx, 66 + dy + matH - 6, '#5a9a66'); }
    for (const [tx0, ty0] of [[5, 68 + dy], [RW - 6, 68 + dy], [5, 66 + dy + matH - 3], [RW - 6, 66 + dy + matH - 3]]) P.p(tx0, ty0, '#f0cc58');
    // the hall key rack above the mat (animated swinging chain drawn live in render())
    P.shadow(90, 46 + dy, 36, 2, 0.16); P.rbox(56, 36 + dy, 68, 8, ['#3b2433', '#5a3418', '#8a5a32', '#b07a46']); for (const hx of [70, 90, 110]) { P.r(hx - 1, 44 + dy, 3, 6, '#3b2433'); P.r(hx, 44 + dy, 1, 5, '#e8c860'); P.p(hx + 1, 49 + dy, '#3b2433'); P.p(hx + 1, 48 + dy, '#e8c860'); }
  })); }
  function DuelKeys() {
    let B, turn, phase, open, resT, sg, memP, mem, ai, pop, cur, curOn, idleT, lastWho, spM = mkSpring();
    let cachedCells = [], cachedH = -1;
    const keysH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const isTall = () => keysH() > RH;
    const keysDy = () => { const ch = keysH(); return ch > RH ? Math.min(30, Math.round((ch - RH) * 0.42)) : 0; };
    function ensureCells() {
      const ch = keysH();
      if (ch === cachedH && cachedCells.length === 18) return cachedCells;
      cachedH = ch;
      const dy = keysDy(), tall = ch > RH;
      const kth = tall ? 36 : KTH, kgy = tall ? 8 : KGY, ky0 = tall ? 74 : KY0;
      cachedCells = [];
      for (let i = 0; i < 18; i++) cachedCells.push([KX0 + (i % KCOL) * (KTW + KGX), ky0 + dy + Math.floor(i / KCOL) * (kth + kgy), KTW, kth]);
      return cachedCells;
    }
    const cell = (i) => ensureCells()[i];
    const ctr = (i) => { const c = cell(i); return [c[0] + c[2] / 2, c[1] + c[3] / 2]; };
    const free = (i) => !B[i].owner && !B[i].up;
    const g = {
      snapY: 70,
      init() {
        sg = api.duel ? api.duel.stage : 0; memP = KMEM[sg];
        const ic = []; for (const k of KICONS) ic.push(k, k); for (let i = ic.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ic[i], ic[j]] = [ic[j], ic[i]]; }
        B = ic.map((icon) => ({ icon, up: false, owner: null, flip: 0, pop: 0, miss: 0 })); turn = 'me'; phase = 'pick'; open = []; resT = 0; mem = {}; pop = 0; cur = 0; curOn = false; idleT = 0; lastWho = null; spM = mkSpring();
        cachedH = -1; ensureCells();
        const dy = keysDy(), restY = isTall() ? (298 + dy) : (KREST[1] + dy);
        ai = { st: 'rest', x: KREST[0], y: restY, tx: KREST[0], ty: restY, t: 0, pick: -1, face: 0, fly: false, hop: 0, knew: false, tellT: 0, streak: 0 };
      },
      demo() { const j = B.findIndex((b, k) => k > 0 && b.icon === B[0].icon); for (const i of [0, j]) { B[i].up = true; B[i].owner = 'me'; B[i].flip = 1; } const m = B.findIndex((b, k) => free(k)); B[m].up = true; B[m].flip = 1; const c = cell(m); ai.x = c[0] + c[2] / 2 + 3; ai.y = c[1] + c[3] + 2; ai.st = 'look'; },
      update(dt) {
        for (const b of B) { const to = b.up ? 1 : 0; b.flip += (to - b.flip) * (1 - Math.exp(-14 * dt)); if (Math.abs(to - b.flip) < 0.01) b.flip = to; if (b.pop > 0) b.pop -= dt; if (b.miss > 0) b.miss = Math.max(0, b.miss - dt); }
        gSpring(spM, 1, 1, 0, dt);
        if (pop > 0) pop -= dt; if (ai.face > 0) ai.face -= dt; if (ai.tellT > 0) ai.tellT = Math.max(0, ai.tellT - dt);
        if (phase === 'res') {
          resT -= dt;
          if (open.length === 2 && B[open[0]].icon !== B[open[1]].icon && resT <= 0.26 && B[open[0]].miss <= 0) {
            B[open[0]].miss = B[open[1]].miss = 0.26;
          }
          if (resT <= 0) resolve();
        }
        else if (turn === 'me' && !api.over_) { idleT += dt; if (idleT > 7) { idleT = 0; tip('Открой две карточки — найди одинаковые!'); } }
        stepAI(dt);
      },
      render(ctx, P) {
        const ch = keysH(), tall = ch > RH, dy = keysDy(), matH = tall ? 140 : 128, matB = 66 + dy + matH;
        const trayY = tall ? (298 + dy) : (264 + dy);
        ctx.drawImage(bgKeys(dy, ch, tall), 0, 0);
        // Gently swinging 2px dark-rimmed gold chain hanging from empty middle hook
        const swC = Math.round(Math.sin(M.gT * 2.3) * 1.4);
        for (let k = 0; k < 5; k++) {
          const cx = 90 + Math.round(swC * (k / 4)), cy = 49 + dy + k * 2;
          P.r(cx - 1, cy, 4, 2, '#3b2433');
          P.r(cx, cy, 2, 1, k % 2 ? '#c8962a' : '#ffd23a');
        }
        mgDiffuse(ctx, 90, 128 + dy, 76, 58, '#fff2c4', 0.24, { core: 0.22, bounce: [90, 224 + dy, 68, 22, 0.14, '#ffe8b0'] });
        const over = api.over_, d = api.duel || {};
        for (let i = 0; i < B.length; i++) {
          drawTag(ctx, P, i);
          if (B[i].pop > 0) {
            const c = cell(i);
            ctx.globalAlpha = Math.min(0.85, B[i].pop * 1.8);
            P.r(c[0] - 1, c[1] - 1, c[2] + 2, 1, '#58e078');
            P.r(c[0] - 1, c[1] + c[3], c[2] + 2, 1, '#58e078');
            P.r(c[0] - 1, c[1], 1, c[3], '#58e078');
            P.r(c[0] + c[2], c[1], 1, c[3], '#58e078');
            ctx.globalAlpha = 1;
          }
        }
        // Matched pair-tray mini key-ring pips (progress to 5 right in the world!)
        const mePairs = Math.min(5, d.me || 0), frPairs = Math.min(5, d.fr || 0);
        for (let k = 0; k < 5; k++) {
          const lx = 70 + k * 5;
          P.r(lx, trayY + 4, 3, 4, k < mePairs ? '#3b2433' : '#1e3c28');
          if (k < mePairs) { P.r(lx + 1, trayY + 5, 1, 2, '#ffd23a'); P.p(lx + 1, trayY + 4, '#fff6c0'); }
          const rx = 108 + k * 5;
          P.r(rx, trayY + 4, 3, 4, k < frPairs ? '#3b2433' : '#1e3c28');
          if (k < frPairs) { P.r(rx + 1, trayY + 5, 1, 2, '#d8ae74'); P.p(rx + 1, trayY + 4, '#f0d4a4'); }
        }
        if (curOn && turn === 'me' && phase === 'pick' && !over) { const c = cell(cur); ctx.globalAlpha = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(M.gT * 8)); P.r(c[0] - 2, c[1] - 2, c[2] + 4, 1, '#ffe066'); P.r(c[0] - 2, c[1] + c[3] + 1, c[2] + 4, 1, '#ffe066'); P.r(c[0] - 2, c[1] - 2, 1, c[3] + 4, '#ffe066'); P.r(c[0] + c[2] + 1, c[1] - 2, 1, c[3] + 4, '#ffe066'); ctx.globalAlpha = 1; }
        // Абибян at the table with dynamic rival-turn reactions
        const mY = tall ? (320 + dy) : (304 + dy);
        P.shadow(46, mY, 26 * GK(0.78), 5, 0.3);
        const q = mp(0.78, { pose: 'idle' }); q.eyes = { mode: 'open', look: turn === 'me' ? [0, -1] : [1, -1] };
        if (pop > 0 && lastWho === 'me') { q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.pose = 'up'; }
        else if (pop > 0 && lastWho === 'meMiss') { q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.pose = 'shrug'; }
        else if (pop > 0 && lastWho === 'frMiss') { q.eyes = { mode: 'happy' }; q.mouth = 'smile'; }
        else if (pop > 0 && lastWho === 'fr') { q.eyes = { mode: 'wide' }; q.mouth = 'frown'; q.sweat = 1; }
        else if (turn === 'fr' && open.length === 1 && ai.knew) { q.eyes = { mode: 'wide', look: [1, -1] }; q.mouth = 'o'; q.sweat = 1; }
        if (over) { if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; } else { q.pose = 'idle'; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; } }
        const abSp = drawM(ctx, q, 46, mY, spM);
        // Жучок: a shadow on the mat / floor, flaps over long hops, walks on the tags
        const restY = tall ? (304 + dy) : (KREST[1] + dy);
        const onMat = ai.y < matB, sy = onMat ? ai.y + 1 : restY + 1; P.shadow(Math.round(ai.x), Math.round(sy), 6, 1.5, ai.fly ? 0.12 : 0.24);
        let pose = ai.fly ? 'fly' : ai.st === 'go' ? 'walk' : ai.face > 0 ? (lastWho === 'fr' ? 'happy' : 'look') : ai.st === 'think' || ai.st === 'think2' ? 'look' : 'idle';
        if (over) pose = d.win ? 'look' : 'happy';
        const e = FART.sprite('zhuk', { pose, f: Math.floor(M.gT * (ai.fly ? 14 : 6)) & 3, wing: ai.fly ? Math.floor(M.gT * 20) % 4 : 0, eyes: (!ai.fly && (M.gT % 3.4) > 3.25) ? 'half' : 'open', look: ai.st === 'think' || ai.st === 'think2' ? [Math.sin(M.gT * 3) > 0 ? 1 : -1, 0] : null });
        const hy = ai.fly ? -6 - Math.round(Math.sin(M.gT * 9) * 1.5) : -Math.round(ai.hop);
        const zTopY = Math.round(ai.y - e.oy + hy);
        ctx.drawImage(e.cv, Math.round(ai.x - e.ox), zTopY);
        // Zhuk memory-tell badge ('?' guess vs gold '!' remembered!)
        if (!over && turn === 'fr' && ai.tellT > 0 && ai.st === 'think2') {
          const tx = Math.round(ai.x), ty = zTopY - 13;
          P.rbox(tx - 5, ty - 1, 10, 11, ai.knew ? ['#3b2433', '#b87414', '#ffd23a', '#fffce0'] : ['#263244', '#5878a8', '#c8f0ff', '#e8f8ff']);
          if (ai.knew) { P.r(tx - 1, ty + 1, 2, 4, '#3b2433'); P.r(tx - 1, ty + 6, 2, 2, '#3b2433'); }
          else { P.r(tx - 1, ty + 1, 3, 1, '#263244'); P.p(tx + 1, ty + 2, '#263244'); P.p(tx, ty + 4, '#263244'); P.p(tx, ty + 6, '#263244'); }
        }
        // Uniform turn marker anchored strictly 10px above headY (never touching Zhuk's keychain ring!)
        if (!over && (turn === 'me' || ai.y > matB)) {
          const me = turn === 'me';
          const ax = me ? 46 : Math.round(ai.x);
          const ay = (me ? (mY + (abSp && abSp.head ? Math.round(abSp.head.y - abSp.head.ry) : -54) - 10) : (zTopY - 10));
          const by = ay + Math.round(Math.sin(M.gT * 5) * 1.4);
          P.r(ax - 3, by, 7, 2, '#3b2433'); P.r(ax - 2, by + 2, 5, 2, '#3b2433'); P.r(ax - 1, by + 4, 3, 2, '#3b2433'); P.r(ax - 2, by, 5, 1, '#ffd23a'); P.r(ax - 1, by + 2, 3, 1, '#ffd23a'); P.p(ax, by + 4, '#ffd23a');
        }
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
        for (const [px, py] of [[x, y], [x2, y2]]) { api.stars(px, py, '#58e078', 6); api.ring(px, py, 5, 19, '#58e078', 0.34); }
        if (turn === 'me') { gSquish(spM, 0.86, 1.18); snd('keys'); snd('coin'); flt(x2, y2 - 20, 'Пара! +1'); } else { snd('keys'); snd('chirr'); ai.face = 0.8; }
        api.duelPts(turn, 1);
        if (turn === 'fr' && !api.over_) {
          ai.streak = (ai.streak || 0) + 1;
          if (ai.streak >= 2) {
            ai.streak = 0;
            turn = 'me';
            ai.st = 'home';
            setT(KREST[0], isTall() ? (304 + keysDy()) : (KREST[1] + keysDy()));
            msg('Твой ход!');
          } else {
            ai.st = 'think';
            ai.t = 0.5 + rng() * 0.3;
          }
        }
      } else {
        B[a].up = B[b].up = false; B[a].miss = B[b].miss = 0.45; snd('nope'); lastWho = turn === 'me' ? 'meMiss' : 'frMiss'; pop = 0.6; if (turn === 'fr') ai.face = 0.6;
        ai.streak = 0;
        turn = turn === 'me' ? 'fr' : 'me';
        if (turn === 'fr') { ai.st = 'think'; ai.t = 0.6 + rng() * 0.4; msg('Ход Жучка…'); } else { ai.st = 'home'; setT(KREST[0], isTall() ? (304 + keysDy()) : (KREST[1] + keysDy())); msg('Твой ход!'); }
      }
    }
    // decision layer: a remembered pair first, else an unseen tag; for the 2nd tag — the twin he remembers, else another unseen one
    function choose(first) {
      const o = B.map((b, i) => i).filter((i) => free(i) && i !== first);
      if (first < 0) { const by = {}; for (const i of o) if (mem[i] !== undefined) (by[mem[i]] = by[mem[i]] || []).push(i); const pr = Object.values(by).find((q) => q.length >= 2); if (pr) { ai.knew = true; return pr[0]; } }
      else { const j = o.find((i) => mem[i] === B[first].icon); if (j !== undefined) { ai.knew = true; return j; } }
      ai.knew = false;
      const u = o.filter((i) => mem[i] === undefined), L = u.length ? u : o; return L[Math.floor(rng() * L.length)];
    }
    function setT(x, y) { const matB = 66 + keysDy() + (isTall() ? 140 : 128); ai.tx = x; ai.ty = y; ai.fly = Math.hypot(x - ai.x, y - ai.y) > 46 || ai.y > matB || y > matB; }
    // motion layer + FSM (one state at a time, transitions inside the states)
    function stepAI(dt) {
      if (ai.hop > 0) ai.hop = Math.max(0, ai.hop - dt * 20);
      const moving = ai.st === 'go' || ai.st === 'home';
      if (moving) { const dx = ai.tx - ai.x, dy = ai.ty - ai.y, dd = Math.hypot(dx, dy), sp = ai.fly ? 150 : 80, stp = Math.min(dd, sp * dt * Math.min(1, 0.35 + dd / 24));
        if (dd > 0.5) { ai.x += dx / dd * stp; ai.y += dy / dd * stp; if (!ai.fly) ai.hop = Math.abs(Math.sin(M.gT * 18)) * 2; } else { ai.x = ai.tx; ai.y = ai.ty; ai.fly = false; ai.st = ai.st === 'go' ? 'flip' : 'rest'; ai.t = 0.18; } }
      if (api.over_ || turn !== 'fr') return;
      if (ai.st === 'think' || ai.st === 'think2') { ai.t -= dt; if (ai.t <= 0) { ai.pick = choose(ai.st === 'think2' ? open[0] : -1); const c = cell(ai.pick); setT(c[0] + c[2] / 2 + 3, c[1] + c[3] + 2); ai.st = 'go'; /* he stands at the tag's lower edge and reaches up: its picture stays visible */ } }
      else if (ai.st === 'flip') { ai.t -= dt; if (ai.t <= 0) { flipI(ai.pick, 'fr'); ai.hop = 3; if (open.length === 1) { ai.st = 'think2'; ai.knew = B.some((b, k) => free(k) && k !== open[0] && mem[k] === B[open[0]].icon); ai.tellT = 0.40; ai.t = 0.40 + rng() * 0.30; } else ai.st = 'wait'; } }
    }
    function drawTag(ctx, P, i) {
      const b = B[i], [x, y, w, h] = cell(i), f = b.flip, cVal = Math.cos(f * Math.PI), sx = Math.abs(cVal), face = f > 0.5, cx = x + w / 2;
      const midSheen = f > 0.35 && f < 0.65;
      const edgeW = sx < 0.3 ? Math.round((1 - sx / 0.3) * 2) : 0;
      const ww = Math.max(2, Math.round(w * sx)), shk = b.miss > 0 ? Math.round(Math.sin(b.miss * 55) * 1.5) : 0, xx = Math.round(cx - ww / 2) + shk, lift = b.pop > 0 ? -Math.round(Math.sin((0.5 - b.pop) / 0.5 * Math.PI) * 4) : (sx < 0.85 && sx > 0.05 ? -2 : 0), yy = y + lift;
      P.r(xx + 1, y + h, ww - 1, 1, 'rgba(20,10,20,0.35)');
      if (edgeW > 0) P.r(cVal >= 0 ? xx + ww : xx - edgeW, yy + 1, edgeW, h - 2, '#5a2e14');
      if (midSheen) {
        P.rbox(xx, yy, ww, h, ['#3b2433', '#c8962a', '#fff8c0', '#ffffff']);
        P.vl(Math.round(cx + shk), yy + 3, h - 6, '#ffd23a');
        return;
      }
      if (!face) { // the back: a brass-rimmed leather tag with a little key hole
        const bRim = b.miss > 0 ? ['#3b2433', '#b83232', '#ef5a5a', '#ffa8a8'] : ['#3b2433', '#6e3a1c', '#9a5428', '#c07a40'];
        P.rbox(xx, yy, ww, h, bRim);
        if (ww > 10) { P.r(cx + shk - 3, yy + 3, 6, 3, '#3b2433'); P.r(cx + shk - 2, yy + 4, 4, 1, '#e8c860'); P.circ(cx + shk, yy + h / 2, 3.5, '#5a2e14'); P.circ(cx + shk, yy + h / 2, 2.2, '#3b2433'); P.r(cx + shk - 1, yy + h / 2, 2, 5, '#3b2433'); P.p(cx + shk - 2, yy + h / 2 - 2, '#c07a40'); for (const [px, py] of [[4, 10], [w - 5, 10], [4, h - 5], [w - 5, h - 5]]) P.p(xx + px * sx, yy + py, '#e8c860'); }
      } else {
        const own = b.owner, rim = b.miss > 0 ? ['#3b2433', '#b83232', '#ef5a5a', '#ffa8a8'] : own === 'me' ? ['#3b2433', '#c8962a', '#ffd23a', '#fff0a0'] : own === 'fr' ? ['#3b2433', '#7a5430', '#cca06a', '#f0d4a4'] : ['#3b2433', '#b89e78', '#e8d4b2', '#faecd2'];
        P.rbox(xx, yy, ww, h, rim); P.r(xx + 2, yy + 2, ww - 4, h - 4, own === 'me' ? '#fff3c8' : '#f5e8ce'); if (ww > 4) P.hl(xx + 3, yy + 2, ww - 6, own === 'me' ? '#fffbe6' : '#faecd2');
        const im = keyArt(b.icon);
        if (ww >= im.width + 6) ctx.drawImage(im, Math.round(cx + shk - im.width / 2), Math.round(yy + Math.floor(h * 0.36) - im.height / 2));
        if (own && ww > 12) { const c = own === 'me' ? '#e8a020' : '#8a6238'; P.r(cx + shk - 3, yy + h - 7, 6, 3, c); P.hl(cx + shk - 2, yy + h - 7, 4, own === 'me' ? '#ffe066' : '#d8ae74'); } // a little ribbon: whose pair it is
      }
    }
    return g;
  }

  return DuelKeys;
});
