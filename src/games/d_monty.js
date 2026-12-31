'use strict';
MINI.register('d_monty', (M) => {
  const { RW, RH, once, snd, flt, clamp, fx, SPX, IT, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, rng, api } = M;

  // Radial 6-hole ring around center Abibyan (90, 198 + dy) — zero occlusion!
  const RING = [
    [36, 134], [90, 114], [144, 134],
    [36, 250], [90, 272], [144, 250],
  ];
  const HIT_X = 24, HIT_UP = 34, HIT_DN = 18;

  function flipXCanvas(src) {
    const c = PX.canvas(src.width, src.height);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.translate(src.width, 0);
    x.scale(-1, 1);
    x.drawImage(src, 0, 0);
    return c;
  }

  const MAL_GRIP = {
    ready: [18, 30],
    windup: [13, 29],
    smear: [7, 22],
    impact: [6, 21],
  };

  function malletSpr(state, side) {
    const flip = side < 0 ? 1 : 0;
    const cv = once('dm_mal3_' + state + '_' + flip, () => {
      const base = SPX(38, 34, (a) => {
        const hdl = a.mat('dmHdl3', '#c48a52', 1), head = a.mat('dmHd3', '#ef5350'), cap = a.mat('dmCap3', '#ffd23a');
        if (state === 'ready') {
          // Slight outward rest angle so handle anchors cleanly to outer right shoulder clear of eye
          a.box(16, 15, 20, 32, IT, hdl);
          a.rbox(12, 3, 33, 16, 3, IT, head);
          a.rbox(12, 3, 16, 16, 1, IT, cap);
          a.rbox(29, 3, 33, 16, 1, IT, cap);
        } else if (state === 'windup') {
          a.box(11, 13, 16, 31, IT, hdl);
          a.rbox(4, 2, 24, 15, 3, IT, head);
          a.rbox(4, 2, 8, 15, 1, IT, cap);
          a.rbox(20, 2, 24, 15, 1, IT, cap);
        } else if (state === 'smear') {
          // Continuous wooden handle joined right into curved plush head + trailing smear
          a.box(5, 19, 25, 24, IT, hdl);
          a.rbox(17, 7, 36, 26, 4, IT, head);
          a.rbox(17, 7, 36, 11, 1, IT, cap);
          a.rbox(17, 22, 36, 26, 1, IT, cap);
        } else {
          // 'impact': wide squashed flat plush head slamming target, unbroken handle
          a.box(4, 19, 23, 23, IT, hdl);
          a.rbox(15, 11, 37, 28, 3, IT, head);
          a.rbox(15, 11, 37, 14, 1, IT, cap);
          a.rbox(15, 25, 37, 28, 1, IT, cap);
        }
      }, (d) => {
        if (state === 'ready') {
          d.px(18, 5, '#ffa4a2'); d.px(19, 5, '#ffa4a2'); d.px(18, 6, '#ffffff');
          d.px(17, 21, '#8c5a2c'); d.px(18, 26, '#8c5a2c');
        } else if (state === 'windup') {
          d.px(10, 4, '#ffa4a2'); d.px(11, 4, '#ffffff');
          d.px(12, 21, '#8c5a2c'); d.px(13, 26, '#8c5a2c');
        } else if (state === 'smear') {
          // Connected curved motion smear wrapping behind head (zero severed handle!)
          d.hline(12, 18, 6, '#fff4a8'); d.hline(10, 17, 8, '#ffffff');
          d.hline(8, 16, 11, '#ff9a92'); d.hline(9, 16, 14, '#fff4a8');
          d.hline(7, 19, 20, '#e8b67a');
          d.px(22, 12, '#ffa4a2'); d.px(23, 12, '#ffffff');
        } else {
          d.hline(18, 13, 34, '#fff4a8');
          d.px(20, 16, '#ffffff'); d.px(21, 16, '#ffa4a2');
          d.px(35, 29, '#ffd23a'); d.px(14, 29, '#ffd23a');
        }
      });
      return flip ? flipXCanvas(base) : base;
    });
    const g0 = MAL_GRIP[state] || MAL_GRIP.ready;
    return { cv, gx: flip ? (cv.width - g0[0]) : g0[0], gy: g0[1] };
  }

  function lipSpr() {
    return once('dm_lip', () => tile(44, 16, (P) => {
      // Sculpted overhanging soil mound lip hiding Monty's clipped belly cleanly
      P.ell(22, 9, 21, 6, '#3a2212');
      P.ell(22, 8, 19, 5, '#6a4428');
      P.ell(22, 7, 16, 3.6, '#805434');
      P.ell(10, 7, 7, 3, '#72492b');
      P.ell(34, 7, 7, 3, '#72492b');
      P.p(8, 6, '#9c6a42'); P.p(15, 5, '#a4724a'); P.p(28, 6, '#9c6a42');
      P.p(19, 9, '#4c2e19'); P.p(31, 9, '#4c2e19');
      // Smooth pebbles & two overhanging grass blades
      P.r(12, 8, 3, 2, '#9a928a'); P.p(12, 8, '#c8c0b8');
      P.r(30, 7, 2, 2, '#867e76'); P.p(30, 7, '#b4aca4');
      P.vl(4, 3, 4, '#4e9e4a'); P.p(3, 3, '#70c464'); P.p(5, 4, '#60b254');
      P.vl(39, 3, 4, '#4e9e4a'); P.p(40, 3, '#70c464'); P.p(38, 5, '#3a7a38');
    }));
  }

  function bgMonty(dy, ch) {
    return once('bgMonty3_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const sillY = 66 + dy, boxY = 76 + dy, boxB = 298 + dy;
      ROOMS.vgrad(P, 0, 0, RW, sillY, ['#84c6f4', '#a8dcff', '#c8ecff']);
      for (const [cx, cy, rw, rh] of [[34, 30 + dy, 22, 6], [132, 24 + dy, 26, 7], [86, 44 + dy, 18, 5]]) {
        P.ell(cx, cy, rw, rh, '#f5fbff');
        P.ell(cx - 8, cy + 2, rw * 0.55, rh * 0.7, '#ffffff');
        P.ell(cx + 9, cy + 2, rw * 0.5, rh * 0.7, '#eaf6ff');
      }
      P.r(0, sillY - 4, RW, 6, '#f2f0ea');
      P.hl(0, sillY - 4, RW, '#ffffff');
      P.hl(0, sillY + 2, RW, '#c8c4b8');
      P.r(0, sillY + 3, RW, ch - (sillY + 3), '#c89660');
      for (let x = 0; x < RW; x += 12) P.vl(x, sillY + 3, ch - (sillY + 3), '#b47f48');
      // Planter box with wood rim + watering can (left) & garden trowel (right)
      P.rbox(6, boxY, RW - 12, boxB - boxY, ['#3b2433', '#6a4020', '#8c5a32', '#b07a46']);
      P.r(10, boxY + 6, RW - 20, boxB - boxY - 12, '#4a2e1a');
      P.ell(90, 188 + dy, 74, 96, '#563620');
      P.ell(90, 188 + dy, 56, 72, '#623f26');
      for (let k = 0; k < 150; k++) {
        const sx = 12 + Math.floor(PX.hash(k, 3, 19) * (RW - 24));
        const sy = boxY + 8 + Math.floor(PX.hash(k, 4, 19) * (boxB - boxY - 16));
        if (k % 9 === 0) { P.r(sx, sy, 2, 2, '#8c8076'); P.p(sx, sy, '#b4a89c'); }
        else if (k % 7 === 0) P.r(sx, sy, 2, 1, '#7a5234');
        else P.p(sx, sy, (k % 3 === 0) ? '#724c2e' : '#3e2514');
      }
      // Subtle radial stone border & center stepping-stone medallion for Abibyan
      const cy = 198 + dy;
      P.ell(90, cy + 1, 20, 8, '#3d2515');
      P.ell(90, cy, 18, 7, '#a89680');
      P.ell(90, cy - 1, 15, 5, '#c4b49e');
      P.p(82, cy - 2, '#dcd0bc');
      P.p(96, cy, '#96846e');
      // Overhanging multi-pixel grass tuft clusters (replacing bolt-like 2x4 strips)
      for (const lx of [14, 52, 128, 162]) {
        P.ell(lx, boxY + 2, 6, 3, '#2d6830');
        P.ell(lx, boxY + 1, 5, 2, '#4ea04a');
        P.p(lx - 2, boxY - 1, '#74c864'); P.p(lx + 1, boxY - 1, '#84d872');
        P.p(lx + 3, boxY, '#62b656');
      }
      // Cute watering can on left ledge
      const wcX = 16, wcY = sillY - 12;
      P.r(wcX, wcY + 3, 10, 7, '#3b2433'); P.r(wcX + 1, wcY + 4, 8, 5, '#4ea2d4'); P.hl(wcX + 1, wcY + 4, 8, '#82cef2');
      P.r(wcX + 10, wcY + 2, 3, 2, '#4ea2d4'); P.p(wcX + 13, wcY + 1, '#3b2433'); P.p(wcX + 12, wcY + 1, '#82cef2');
      P.r(wcX + 2, wcY, 6, 2, '#3b2433'); P.hl(wcX + 3, wcY + 1, 4, '#82cef2');
      // Cute garden trowel on right ledge
      const trX = 148, trY = sillY - 7;
      P.r(trX, trY + 1, 7, 3, '#3b2433'); P.hl(trX + 1, trY + 2, 5, '#b8c4cc');
      P.r(trX + 7, trY + 1, 6, 3, '#3b2433'); P.hl(trX + 8, trY + 2, 4, '#e07a3c');
      if (ch > boxB) {
        P.r(0, boxB, RW, ch - boxB, '#d6b084');
        P.hl(0, boxB, RW, '#e6c8a2');
        for (let y = boxB + 12; y < ch; y += 14) P.hl(0, y, RW, '#c0986c');
      }
    }));
  }

  function DuelMonty() {
    let phase, phT, activeHole, decoyHole, decoyHole2, fakePeek, feintHole, feintDone, laughHole, rise, upT, upDur, lockT, bonkT, round, lastHole, cur, curOn, swing, sg, spM = mkSpring();
    let introT = 0.9, preT = 0, preBufT = 0, preBufIdx = -1, pendingHit = null, streak = 0, golden = false;
    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const centerY = () => 198 + gDy();
    const holePos = (i) => [RING[i][0], RING[i][1] + gDy()];
    const DIAG_OPP = [5, 4, 3, 2, 1, 0];

    function pickHole(avoid, preferOpposite, avoid2, avoid3) {
      if (preferOpposite && avoid >= 0) {
        const diag = DIAG_OPP[avoid];
        if (rng() < 0.72 && diag !== avoid2 && diag !== avoid3) return diag;
        const row = avoid < 3 ? [3, 4, 5] : [0, 1, 2];
        const opp = [];
        for (let k = 0; k < row.length; k++) {
          const h = row[k];
          if (h !== avoid && h !== avoid2 && h !== avoid3) opp.push(h);
        }
        if (opp.length) return opp[Math.floor(rng() * opp.length)];
        return row[Math.floor(rng() * row.length)];
      }
      const cands = [];
      for (let h = 0; h < 6; h++) {
        if (h !== avoid && h !== avoid2 && h !== avoid3) cands.push(h);
      }
      if (cands.length) return cands[Math.floor(rng() * cands.length)];
      let idx = Math.floor(rng() * 6);
      if (idx === avoid) idx = (idx + 1 + Math.floor(rng() * 5)) % 6;
      return idx;
    }

    function scheduleNext() {
      phase = 'wait';
      phT = Math.max(0.08, (0.18 + rng() * 0.13) / Math.sqrt(1 + round * 0.18 + sg * 0.12));
      activeHole = -1;
      decoyHole = -1;
      decoyHole2 = -1;
      fakePeek = false;
      feintHole = -1;
      feintDone = false;
      laughHole = -1;
      rise = 0;
      preBufT = 0;
      preBufIdx = -1;
    }

    function popMonty(forceOpp) {
      const av1 = decoyHole, av2 = decoyHole2;
      const oppBias = !!forceOpp || (lastHole >= 0 && rng() < 0.84);
      activeHole = pickHole(lastHole, oppBias, av1, av2);
      lastHole = activeHole;
      decoyHole = -1;
      decoyHole2 = -1;
      fakePeek = false;
      feintHole = -1;
      const wasGolden = golden;
      golden = streak >= 2;
      phase = 'pre';
      preT = 0.14;
      rise = 0;
      const myPts = api.duel ? api.duel.me : 0;
      upDur = Math.max(0.39, (0.68 - sg * 0.028) / Math.sqrt(1 + round * 0.22 + myPts * 0.20));
      upT = upDur;
      const [hx, hy] = holePos(activeHole);
      for (let k = 0; k < 5; k++) {
        fx.spawn('crumb', hx + (rng() - 0.5) * 14, hy + 1, { c: k % 2 ? '#c48a52' : '#7a5030', sz: 2, vx: (rng() - 0.5) * 40, vy: -32 - rng() * 20, g: 180, life: 0.36 });
      }
      if (golden && !wasGolden) {
        api.stars(hx, hy - 14, '#fff48a', 7);
        flt(hx, hy - 26, 'БОНУС!');
      }
      snd('tab');
    }

    function resolveBonk(hit) {
      const { hx, hy, isGold } = hit;
      phase = 'bonk';
      bonkT = 0.26;
      round++;
      streak++;
      gSquish(spM, 0.82, 1.22);
      api.stars(hx, hy - 20, isGold ? '#fff48a' : '#ffd23a', isGold ? 11 : 9);
      api.ring(hx, hy - 14, 4, isGold ? 26 : 22, isGold ? '#fff48a' : '#ffe066', 0.32);
      api.dust(hx, hy + 2, '#8c5e3a', 6);
      for (let k = 0; k < 6; k++) {
        fx.spawn('crumb', hx + (rng() - 0.5) * 16, hy, { c: k % 2 ? '#96643e' : '#4a2b18', sz: 2, vx: (rng() - 0.5) * 58, vy: -42 - rng() * 34, g: 200, life: 0.44 });
      }
      api.shake(3.5);
      if (api.kick) api.kick(0, 2.5);
      api.hitStop(0.05);
      snd('boop');
      snd('coin');
      if (api.popnum) api.popnum(hx, hy - 22, streak >= 3 ? '×' + streak + '!' : '+1', streak >= 3 ? '#ffe066' : '#fff8e0', 0.42);
      else flt(hx, hy - 28, 'Бонк! +1');
      api.duelPts('me', 1);
    }

    function tapHole(idx) {
      if (api.over_ || lockT > 0 || phase === 'bonk' || phase === 'miss' || pendingHit) return;
      const [hx, hy] = holePos(idx);
      if (introT > 0) {
        // Playful warm-up swing during opening #gmsg beat — zero penalty!
        swing = { idx, tx: hx, ty: hy, t: 0, dur: 0.24, hit: false, warmup: true };
        snd('whoosh');
        return;
      }
      if (phase === 'pre' && idx === activeHole) {
        if (preBufT > 0) return;
        preBufT = 0.18;
        preBufIdx = idx;
        swing = { idx, tx: hx, ty: hy, t: 0, dur: 0.28, hit: true };
        snd('whoosh');
        return;
      }
      const isHit = (phase === 'up' && idx === activeHole && rise > 0.2);
      swing = { idx, tx: hx, ty: hy, t: 0, dur: 0.28, hit: isHit };
      if (isHit) {
        // Instant frame-1 input registration; contact FX/score fire at exact mallet contact (u = 0.25)
        phase = 'windhit';
        pendingHit = { idx, hx, hy, isGold: golden };
        snd('whoosh');
      } else {
        phase = 'miss';
        lockT = 0.30;
        streak = 0;
        golden = false;
        laughHole = activeHole >= 0 ? activeHole : (feintHole >= 0 ? feintHole : pickHole(lastHole, false));
        feintHole = -1;
        rise = 1;
        round++;
        gSquish(spM, 1.12, 0.88);
        api.ring(hx, hy - 4, 3, 15, '#ff6b6b', 0.28);
        api.dust(hx, hy + 2, '#6e492c', 5);
        snd('nope');
        snd('mumble');
        flt(hx, hy - 18, 'Мимо!');
        api.duelPts('fr', 1);
      }
    }

    const g = {
      snapY: 98,
      init() {
        sg = api.duel ? api.duel.stage : 0;
        round = 0;
        lastHole = -1;
        activeHole = -1;
        decoyHole = -1;
        decoyHole2 = -1;
        fakePeek = false;
        feintHole = -1;
        feintDone = false;
        laughHole = -1;
        rise = 0;
        upT = 0;
        upDur = 0.62;
        lockT = 0;
        bonkT = 0;
        cur = 0;
        curOn = false;
        swing = null;
        introT = 0.9;
        preT = 0;
        preBufT = 0;
        preBufIdx = -1;
        pendingHit = null;
        streak = 0;
        golden = false;
        spM = mkSpring();
        scheduleNext();
      },
      demo() {
        introT = 0;
        preBufT = 0;
        preBufIdx = -1;
        pendingHit = null;
        activeHole = 1;
        decoyHole = 4;
        phase = 'up';
        rise = 1;
        upT = 0.8;
        const [hx, hy] = holePos(1);
        swing = { idx: 1, tx: hx, ty: hy, t: 0.08, dur: 0.28, hit: true };
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (swing) {
          swing.t += dt;
          if (pendingHit && swing.t >= 0.065) {
            const ph = pendingHit;
            pendingHit = null;
            resolveBonk(ph);
          }
          if (swing.t >= swing.dur) swing = null;
        }
        if (api.over_) return;

        if (introT > 0) {
          introT = Math.max(0, introT - dt);
          return;
        }

        if (phase === 'windhit') {
          if (!swing && pendingHit) {
            const ph = pendingHit;
            pendingHit = null;
            resolveBonk(ph);
          }
          return;
        }

        if (phase === 'pre') {
          preT -= dt;
          if (preBufT > 0) preBufT = Math.max(0, preBufT - dt);
          if (preT <= 0) {
            phase = 'up';
            rise = 0.22;
            snd('pop');
            if (preBufT > 0 && preBufIdx === activeHole) {
              const [hx, hy] = holePos(activeHole);
              preBufT = 0;
              preBufIdx = -1;
              phase = 'windhit';
              pendingHit = { idx: activeHole, hx, hy, isGold: golden };
              if (!swing) swing = { idx: activeHole, tx: hx, ty: hy, t: 0, dur: 0.28, hit: true };
            }
          }
          return;
        }

        if (phase === 'bonk') {
          rise = Math.max(0.18, rise - dt * 3.8);
          bonkT -= dt;
          if (bonkT <= 0) scheduleNext();
          return;
        }
        if (phase === 'miss') {
          lockT = Math.max(0, lockT - dt);
          if (lockT <= 0) scheduleNext();
          return;
        }
        if (phase === 'wait') {
          phT -= dt;
          if (phT <= 0) {
            if ((round >= 1 && rng() < 0.74) || (round === 0 && rng() < 0.50)) {
              phase = 'decoy';
              decoyHole = pickHole(lastHole, false);
              decoyHole2 = (round >= 1 && rng() < 0.75) ? pickHole(decoyHole, false) : -1;
              fakePeek = round >= 1 && rng() < 0.72;
              phT = fakePeek ? 0.18 : 0.14;
              const [dx, dy] = holePos(decoyHole);
              api.dust(dx, dy + 2, '#7a5030', 3);
              if (decoyHole2 >= 0) {
                const [dx2, dy2] = holePos(decoyHole2);
                api.dust(dx2, dy2 + 2, '#7a5030', 2);
              }
              snd('tab');
            } else if (!feintDone && round >= 1 && rng() < 0.52) {
              phase = 'feint';
              feintDone = true;
              feintHole = pickHole(lastHole, false);
              activeHole = -1;
              phT = 0.18;
              const [fxX, fxY] = holePos(feintHole);
              api.dust(fxX, fxY + 2, '#7a5030', 3);
              snd('tab');
            } else {
              popMonty(false);
            }
          }
          return;
        }
        if (phase === 'decoy') {
          phT -= dt;
          if (phT <= 0) {
            if (!feintDone && round >= 2 && rng() < 0.28) {
              phase = 'feint';
              feintDone = true;
              feintHole = pickHole(decoyHole, false, decoyHole2);
              decoyHole = -1;
              decoyHole2 = -1;
              fakePeek = false;
              phT = 0.18;
              const [fxX, fxY] = holePos(feintHole);
              api.dust(fxX, fxY + 2, '#7a5030', 3);
              snd('tab');
            } else {
              popMonty(false);
            }
          }
          return;
        }
        if (phase === 'feint') {
          phT -= dt;
          if (phT <= 0) {
            lastHole = feintHole;
            feintHole = -1;
            popMonty(true);
          }
          return;
        }
        if (phase === 'up') {
          rise = Math.min(1, rise + dt * 17.5);
          upT -= dt;
          if (upT <= 0) {
            const [hx, hy] = holePos(activeHole);
            phase = 'miss';
            streak = 0;
            golden = false;
            laughHole = activeHole;
            rise = 1;
            lockT = 0.30;
            round++;
            snd('nope');
            snd('mumble');
            flt(hx, hy - 22, 'Бу-бу! +1');
            api.duelPts('fr', 1);
          }
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy(), abCY = centerY();
        ctx.drawImage(bgMonty(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 186 + dy, 84, 72, '#fff8d6', 0.16);

        // Compute Abibyan lunge & mallet swing state (exact anchor derived from drawM hand!)
        let abX = 90, abY = abCY, malState = 'ready', malSide = 1, wdir = 0, lookY = 0;
        if (swing) {
          const u = clamp(swing.t / swing.dur, 0, 1);
          malSide = swing.tx < 88 ? -1 : 1;
          wdir = swing.tx < 88 ? -1 : swing.tx > 92 ? 1 : 0;
          lookY = swing.ty < abCY ? -1 : 1;
          let lunge = 0, hopArc = 0;
          if (u < 0.18) {
            lunge = -0.14 * Math.sin((u / 0.18) * (Math.PI * 0.5));
            malState = 'windup';
          } else if (u < 0.34) {
            const k = (u - 0.18) / 0.16;
            lunge = -0.14 + 0.60 * k;
            hopArc = Math.sin(k * Math.PI) * 5;
            malState = 'smear';
          } else if (u < 0.58) {
            lunge = 0.46;
            malState = 'impact';
          } else {
            const k = (u - 0.58) / 0.42;
            lunge = 0.46 * (1 - k);
            hopArc = Math.sin(k * Math.PI) * 4;
            malState = 'ready';
          }
          abX = Math.round(90 + (swing.tx - 90) * lunge);
          abY = Math.round(abCY + (swing.ty - abCY) * lunge - hopArc);
        }

        const lip = lipSpr();
        function drawHole(i) {
          const [hx, hy] = holePos(i);
          P.ell(hx, hy + 2, 19, 8, '#2b190d');
          P.ell(hx, hy + 3, 15, 6, '#1a0e07');

          // Real pre-pop rising mole-mound bulge telegraph
          if (phase === 'pre' && i === activeHole) {
            const k = 1 - clamp(preT / 0.14, 0, 1);
            const mh = 3 + Math.round(k * 5);
            P.ell(hx, hy + 2 - Math.round(mh * 0.4), 10 + Math.round(k * 4), mh, '#6a4428');
            P.ell(hx, hy + 1 - Math.round(mh * 0.5), 7 + Math.round(k * 2), Math.max(2, mh - 2), '#96643e');
            P.p(hx - 4, hy - mh, '#e8c488'); P.p(hx + 4, hy - mh + 1, '#c48a52');
          }

          // Decoy soil shake + tiny worm / pebble (NEVER Monty's orange ears!)
          if ((phase === 'decoy' && (i === decoyHole || i === decoyHole2)) || (phase === 'feint' && i === feintHole)) {
            const sx = Math.round(Math.sin(M.gT * 52) * 2);
            P.r(hx - 7 + sx, hy - 1, 3, 2, '#9a928a');
            P.r(hx + 4 - sx, hy - 2, 3, 2, '#c8c0b8');
            if ((fakePeek && i === decoyHole) || (phase === 'feint' && i === feintHole)) {
              // Cute wriggling pink garden worm decoy tell
              const wx = hx + Math.round(Math.sin(M.gT * 18) * 1);
              P.vl(wx, hy - 6, 6, '#f29cb0');
              P.p(wx, hy - 6, '#ffd2dc');
              P.p(wx + 1, hy - 4, '#d96b88');
              P.p(wx - 1, hy - 2, '#d96b88');
            }
          }

          // Active Monty / Laughing Monty on miss
          const isUp = i === activeHole && (phase === 'up' || phase === 'windhit' || phase === 'bonk');
          const isLaugh = phase === 'miss' && i === laughHole;
          if ((isUp && rise > 0.02) || isLaugh) {
            let pose = 'peekPop', eyes = 'peek', arm = 'dig', bob = 0;
            let showRise = (phase === 'up' && upT < 0.09) ? rise * (0.45 + 0.55 * Math.max(0, upT / 0.09)) : rise;
            if (phase === 'bonk') {
              pose = 'sad'; eyes = 'sleep'; arm = null; showRise = Math.max(0.28, rise * 0.55);
              bob = (Math.floor(M.gT * 36) & 1) ? 1 : -1;
            } else if (isLaugh) {
              pose = 'happy'; eyes = 'happy'; arm = 'clap'; showRise = 1;
              bob = -Math.round(Math.abs(Math.sin(M.gT * 16)) * 4);
            } else if (rise < 0.55) {
              pose = 'peekPop'; eyes = 'peek'; arm = 'dig';
            } else {
              pose = 'peekPop'; eyes = 'peek'; arm = (Math.floor(M.gT * 14) & 1) ? 'dig' : 'both';
            }
            const mSp = FART.sprite('monty', { pose, eyes, arm, nose: Math.floor(M.gT * 10) & 3, f: Math.floor(M.gT * 10) & 3 });
            const maxH = Math.min(mSp.h, 38);
            const visH = Math.max(2, Math.round(maxH * showRise));
            const dx = Math.round(hx - mSp.w / 2);
            const dyM = Math.round(hy + 2 - visH + bob);
            ctx.drawImage(mSp.cv, 0, 0, mSp.w, visH, dx, dyM, mSp.w, visH);

            // Golden bonus helmet perched on Monty's crown when player holds streak >= 2
            if (isUp && golden && phase !== 'bonk' && visH >= 16) {
              P.r(hx - 7, dyM - 1, 14, 3, '#3b2433');
              P.r(hx - 6, dyM - 5, 12, 5, '#ffd23a');
              P.r(hx - 5, dyM - 6, 10, 2, '#fff4a8');
              P.p(hx - 3, dyM - 4, '#ffffff');
            }

            // Orbiting dizzy stars when bonked
            if (phase === 'bonk') {
              for (let s = 0; s < 3; s++) {
                const a = M.gT * 9 + s * 2.094;
                const sx = Math.round(hx + Math.cos(a) * 11);
                const sy = Math.round(dyM - 4 + Math.sin(a) * 3);
                P.r(sx - 1, sy, 3, 1, '#ffd23a');
                P.r(sx, sy - 1, 1, 3, '#fff6a8');
              }
            }
          }

          // Sculpted front soil mound lip covering Monty's bottom edge cleanly
          ctx.drawImage(lip, hx - 22, hy + 1);

          // Keyboard cursor highlight
          if (curOn && cur === i && !api.over_) {
            P.r(hx - 21, hy - 24, 42, 1, '#ffe066');
            P.r(hx - 21, hy + 13, 42, 1, '#ffe066');
          }
        }

        // Top arc holes behind Abibyan
        drawHole(1); drawHole(0); drawHole(2);

        // Center Abibyan holding big pixel plush mallet anchored strictly to his hand
        P.shadow(abX, abY + 1, 16, 4, 0.28);
        const idleBob = swing ? 0 : Math.round(Math.sin(M.gT * 5) * 1);
        const q = mp(0.56, {
          pose: 'idle',
          legs: swing && malState === 'smear' ? 'spread' : 'stand',
          wdir,
          eyes: phase === 'bonk' ? { mode: 'happy' } : phase === 'miss' ? { mode: 'closed' } : { mode: 'open', look: [wdir, lookY] },
          mouth: phase === 'bonk' ? 'laugh' : phase === 'miss' ? 'frown' : 'smile',
          tailMood: phase === 'bonk' ? 'happy' : 'idle',
        });
        if (swing) {
          if (malState === 'windup') {
            q.armL = [-malSide * 18, -56, 1];
            q.armR = [-malSide * 10, -54, 1];
          } else if (malState === 'smear' || malState === 'impact') {
            q.armL = [malSide * 16, -34, 1];
            q.armR = [malSide * 20, -32, 1];
          } else {
            q.armL = [-16, -30, 1];
            q.armR = [22, -38, 1];
          }
        } else {
          q.armL = [-16, -30, 1];
          q.armR = [22, -38, 1];
        }
        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.armL = null; q.armR = null; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.tailMood = 'happy'; }
          else { q.pose = 'idle'; q.armL = null; q.armR = null; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        const abSp = drawM(ctx, q, abX, abY + idleBob, spM);

        // Anchor mallet handle directly to active hand returned by drawM()
        const hand = (swing && malSide < 0 ? (abSp.armL && abSp.armL.hand) : (abSp.armR && abSp.armR.hand)) || [malSide * 14, -22];
        const drawMallet = () => {
          const ms = malletSpr(malState, malSide);
          const hxAnchor = abX + hand[0];
          const hyAnchor = abY + idleBob + hand[1];
          ctx.drawImage(ms.cv, Math.round(hxAnchor - ms.gx), Math.round(hyAnchor - ms.gy));
        };
        if (!swing || swing.idx < 3) drawMallet();

        // Bottom arc holes
        drawHole(3); drawHole(5); drawHole(4);

        // Always draw swinging mallet over bottom holes for crisp impact read
        if (swing && swing.idx >= 3) drawMallet();
      },
      down(x, y) {
        if (api.over_ || lockT > 0 || phase === 'bonk' || phase === 'miss' || pendingHit) return;
        for (let i = 0; i < 6; i++) {
          const [hx, hy] = holePos(i);
          if (x >= hx - HIT_X && x <= hx + HIT_X && y >= hy - HIT_UP && y <= hy + HIT_DN) {
            tapHole(i);
            return;
          }
        }
      },
      key(k, dn) {
        if (!dn || api.over_) return;
        if (k >= 'Digit1' && k <= 'Digit6') { tapHole((+k[5]) - 1); return; }
        const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[k];
        if (mv) { curOn = true; cur = (cur + mv + 6) % 6; snd('tab'); return; }
        if (k === 'Space' || k === 'Enter') { curOn = true; tapHole(cur); }
      },
      holePos,
      get abCenter() { return [90, centerY()]; },
      get swinging() { return !!swing; },
      get activeHole() { return activeHole; },
      get phase() { return phase; },
      get rise() { return rise; },
      get lockT() { return lockT; },
      get round() { return round; },
    };

    return g;
  }

  return DuelMonty;
});
