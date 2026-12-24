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

  function malletSpr(state, side) {
    const flip = side < 0 ? 1 : 0;
    return once('dm_mal2_' + state + '_' + flip, () => {
      const base = SPX(38, 34, (a) => {
        const hdl = a.mat('dmHdl2', '#c48a52', 1), head = a.mat('dmHd2', '#ef5350'), cap = a.mat('dmCap2', '#ffd23a');
        if (state === 'ready') {
          a.box(16, 14, 21, 32, IT, hdl);
          a.rbox(8, 3, 30, 16, 3, IT, head);
          a.rbox(8, 3, 12, 16, 1, IT, cap);
          a.rbox(26, 3, 30, 16, 1, IT, cap);
        } else if (state === 'windup') {
          a.box(11, 13, 16, 31, IT, hdl);
          a.rbox(4, 2, 24, 15, 3, IT, head);
          a.rbox(4, 2, 8, 15, 1, IT, cap);
          a.rbox(20, 2, 24, 15, 1, IT, cap);
        } else if (state === 'smear') {
          a.box(6, 17, 25, 22, IT, hdl);
          a.rbox(19, 6, 35, 25, 4, IT, head);
          a.rbox(19, 6, 35, 10, 1, IT, cap);
          a.rbox(19, 21, 35, 25, 1, IT, cap);
        } else {
          // 'impact': wide squashed flat plush head slamming target
          a.box(4, 18, 22, 22, IT, hdl);
          a.rbox(16, 11, 37, 28, 3, IT, head);
          a.rbox(16, 11, 37, 14, 1, IT, cap);
          a.rbox(16, 25, 37, 28, 1, IT, cap);
        }
      }, (d) => {
        if (state === 'ready') {
          d.px(14, 5, '#ffa4a2'); d.px(15, 5, '#ffa4a2'); d.px(14, 6, '#ffffff');
          d.px(17, 20, '#8c5a2c'); d.px(18, 25, '#8c5a2c');
        } else if (state === 'windup') {
          d.px(10, 4, '#ffa4a2'); d.px(11, 4, '#ffffff');
        } else if (state === 'smear') {
          d.hline(6, 18, 12, '#ffffff');
          d.hline(4, 14, 10, '#fff4a8');
          d.hline(8, 16, 11, '#ff8a80');
          d.hline(5, 13, 8, '#ffffff');
          d.px(22, 13, '#ffa4a2'); d.px(23, 13, '#ffffff');
        } else {
          d.hline(19, 13, 34, '#fff4a8');
          d.px(21, 16, '#ffffff'); d.px(22, 16, '#ffa4a2');
          d.px(35, 29, '#ffd23a'); d.px(15, 29, '#ffd23a');
        }
      });
      return flip ? flipXCanvas(base) : base;
    });
  }

  function bgMonty(dy, ch) {
    return once('bgMonty2_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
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
      P.rbox(6, boxY, RW - 12, boxB - boxY, ['#3b2433', '#6a4020', '#8c5a32', '#b07a46']);
      P.r(10, boxY + 6, RW - 20, boxB - boxY - 12, '#583922');
      for (let k = 0; k < 160; k++) {
        const sx = 12 + Math.floor(PX.hash(k, 3, 19) * (RW - 24));
        const sy = boxY + 8 + Math.floor(PX.hash(k, 4, 19) * (boxB - boxY - 16));
        P.p(sx, sy, (k % 3 === 0) ? '#6e492c' : '#482c18');
      }
      // Subtle radial stone border & center stepping-stone medallion for Abibyan
      const cy = 198 + dy;
      P.ell(90, cy + 1, 20, 8, '#3d2515');
      P.ell(90, cy, 18, 7, '#a89680');
      P.ell(90, cy - 1, 15, 5, '#c4b49e');
      P.p(82, cy - 2, '#dcd0bc');
      P.p(96, cy, '#96846e');
      for (const lx of [16, 62, 118, 160]) {
        P.r(lx, boxY + 1, 2, 4, '#4e9e4a');
        P.p(lx - 1, boxY, '#68ba5e');
        P.p(lx + 2, boxY, '#68ba5e');
      }
      if (ch > boxB) {
        P.r(0, boxB, RW, ch - boxB, '#d6b084');
        P.hl(0, boxB, RW, '#e6c8a2');
        for (let y = boxB + 12; y < ch; y += 14) P.hl(0, y, RW, '#c0986c');
      }
    }));
  }

  function DuelMonty() {
    let phase, phT, activeHole, decoyHole, decoyHole2, fakePeek, feintHole, feintDone, laughHole, rise, upT, upDur, lockT, bonkT, round, lastHole, cur, curOn, swing, sg, spM = mkSpring();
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
      phase = 'up';
      rise = 0;
      const myPts = api.duel ? api.duel.me : 0;
      upDur = Math.max(0.31, (0.62 - sg * 0.03) / Math.sqrt(1 + round * 0.28 + myPts * 0.26));
      upT = upDur;
      const [hx, hy] = holePos(activeHole);
      for (let k = 0; k < 4; k++) {
        fx.spawn('crumb', hx + (rng() - 0.5) * 14, hy + 2, { c: k % 2 ? '#8c5e3a' : '#58371e', sz: 2, vx: (rng() - 0.5) * 34, vy: -26 - rng() * 22, g: 160, life: 0.42 });
      }
      snd('pop');
    }

    function tapHole(idx) {
      if (api.over_ || lockT > 0 || phase === 'bonk' || phase === 'miss') return;
      const [hx, hy] = holePos(idx);
      const isHit = (phase === 'up' && idx === activeHole && rise > 0.2);
      swing = { idx, tx: hx, ty: hy, t: 0, dur: 0.30, hit: isHit };
      if (isHit) {
        phase = 'bonk';
        bonkT = 0.30;
        round++;
        gSquish(spM, 0.82, 1.22);
        api.stars(hx, hy - 20, '#ffd23a', 9);
        api.ring(hx, hy - 14, 4, 22, '#ffe066', 0.34);
        api.dust(hx, hy + 2, '#8c5e3a', 6);
        for (let k = 0; k < 6; k++) {
          fx.spawn('crumb', hx + (rng() - 0.5) * 16, hy, { c: k % 2 ? '#96643e' : '#4a2b18', sz: 2, vx: (rng() - 0.5) * 58, vy: -42 - rng() * 34, g: 200, life: 0.48 });
        }
        api.shake(3.5);
        api.hitStop(0.045);
        snd('boop');
        snd('coin');
        flt(hx, hy - 28, 'Бонк! +1');
        api.duelPts('me', 1);
      } else {
        phase = 'miss';
        lockT = 0.30;
        laughHole = activeHole >= 0 ? activeHole : (feintHole >= 0 ? feintHole : pickHole(lastHole, false));
        feintHole = -1;
        rise = 1;
        round++;
        gSquish(spM, 1.12, 0.88);
        api.ring(hx, hy - 4, 3, 15, '#ff6b6b', 0.28);
        api.dust(hx, hy + 2, '#6e492c', 5);
        snd('nope');
        snd('mumble');
        flt(hx, hy - 20, 'Мимо!');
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
        spM = mkSpring();
        scheduleNext();
      },
      demo() {
        activeHole = 1;
        decoyHole = 4;
        phase = 'up';
        rise = 1;
        upT = 0.8;
        swing = { idx: 1, tx: 90, ty: 114 + gDy(), t: 0.14, dur: 0.42, hit: true };
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (swing) {
          swing.t += dt;
          if (swing.t >= swing.dur) swing = null;
        }
        if (api.over_) return;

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
            laughHole = activeHole;
            rise = 1;
            lockT = 0.30;
            round++;
            snd('nope');
            snd('mumble');
            flt(hx, hy - 26, 'Бу-бу! +1');
            api.duelPts('fr', 1);
          }
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy(), abCY = centerY();
        ctx.drawImage(bgMonty(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 186 + dy, 84, 72, '#fff8d6', 0.16);

        // Compute Abibyan lunge & mallet swing state
        let abX = 90, abY = abCY, malState = 'ready', malSide = 1, wdir = 0, lookY = 0;
        let malX = 104, malY = abCY - 28;
        if (swing) {
          const u = clamp(swing.t / swing.dur, 0, 1);
          malSide = swing.tx < 88 ? -1 : 1;
          wdir = swing.tx < 88 ? -1 : swing.tx > 92 ? 1 : 0;
          lookY = swing.ty < abCY ? -1 : 1;
          let lunge = 0, hopArc = 0;
          if (u < 0.15) {
            lunge = -0.14 * Math.sin((u / 0.15) * (Math.PI * 0.5));
            malState = 'windup';
          } else if (u < 0.32) {
            const k = (u - 0.15) / 0.17;
            lunge = -0.14 + 0.60 * k;
            hopArc = Math.sin(k * Math.PI) * 5;
            malState = 'smear';
          } else if (u < 0.56) {
            lunge = 0.46;
            malState = 'impact';
          } else {
            const k = (u - 0.56) / 0.44;
            lunge = 0.46 * (1 - k);
            hopArc = Math.sin(k * Math.PI) * 4;
            malState = 'ready';
          }
          abX = Math.round(90 + (swing.tx - 90) * lunge);
          abY = Math.round(abCY + (swing.ty - abCY) * lunge - hopArc);
          if (malState === 'impact') {
            malX = Math.round(swing.tx - malSide * 10);
            malY = Math.round(swing.ty - 14);
          } else if (malState === 'smear') {
            malX = Math.round(abX + (swing.tx - abX) * 0.62);
            malY = Math.round(abY + (swing.ty - abY) * 0.62 - 22);
          } else if (malState === 'windup') {
            malX = Math.round(abX - malSide * 14);
            malY = Math.round(abY - 38);
          } else {
            malX = Math.round(abX + malSide * 14);
            malY = Math.round(abY - 28);
          }
        }

        function drawHole(i) {
          const [hx, hy] = holePos(i);
          P.ell(hx, hy + 2, 19, 8, '#2b190d');
          P.ell(hx, hy + 3, 15, 6, '#1a0e07');

          // Decoy soil shake & quick fake-out half-peek
          if (phase === 'decoy' && (i === decoyHole || i === decoyHole2)) {
            const sx = Math.round(Math.sin(M.gT * 52) * 2);
            P.r(hx - 7 + sx, hy - 1, 4, 3, '#7a5030');
            P.r(hx + 3 + sx, hy - 2, 3, 3, '#8c5e3a');
            if (fakePeek && i === decoyHole) {
              const mSp = FART.sprite('monty', { pose: 'peekPop', eyes: 'peek', arm: 'dig', f: Math.floor(M.gT * 10) & 3 });
              const visH = 14;
              ctx.drawImage(mSp.cv, 0, 0, mSp.w, visH, Math.round(hx - mSp.w / 2), Math.round(hy + 2 - visH), mSp.w, visH);
            }
          }

          // Quick feint / double-pop teaser
          if (phase === 'feint' && i === feintHole) {
            const mSp = FART.sprite('monty', { pose: 'peekPop', eyes: 'peek', arm: 'dig', f: Math.floor(M.gT * 12) & 3 });
            const visH = Math.max(2, Math.round(16 * Math.sin(clamp(phT / 0.18, 0, 1) * Math.PI)));
            ctx.drawImage(mSp.cv, 0, 0, mSp.w, visH, Math.round(hx - mSp.w / 2), Math.round(hy + 2 - visH), mSp.w, visH);
          }

          // Active Monty / Laughing Monty on miss
          const isUp = i === activeHole && (phase === 'up' || phase === 'bonk');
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

          // Front raised soil mound lip covering Monty's bottom edge
          P.ell(hx, hy + 8, 20, 6, '#6a4428');
          P.ell(hx, hy + 7, 17, 4, '#7d5232');
          P.p(hx - 8, hy + 6, '#96643e'); P.p(hx + 6, hy + 7, '#58371e');

          // Keyboard cursor highlight
          if (curOn && cur === i && !api.over_) {
            P.r(hx - 21, hy - 24, 42, 1, '#ffe066');
            P.r(hx - 21, hy + 13, 42, 1, '#ffe066');
          }
        }

        // Top arc holes behind Abibyan
        drawHole(1); drawHole(0); drawHole(2);

        // Center Abibyan holding big pixel plush mallet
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
            q.armL = [-malSide * 18, -58, 1];
            q.armR = [-malSide * 10, -54, 1];
          } else if (malState === 'smear' || malState === 'impact') {
            q.armL = [malSide * 20, -34, 1];
            q.armR = [malSide * 12, -30, 1];
          }
        } else {
          q.armL = [-16, -34, 1];
          q.armR = [16, -40, 1];
        }
        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.armL = null; q.armR = null; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.tailMood = 'happy'; }
          else { q.pose = 'idle'; q.armL = null; q.armR = null; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        drawM(ctx, q, abX, abY + idleBob, spM);

        // Draw mallet behind bottom holes if resting, or ON TOP if swinging
        const drawMallet = () => {
          const ms = malletSpr(malState, malSide);
          ctx.drawImage(ms, Math.round(malX - ms.width / 2), Math.round(malY - ms.height / 2 + idleBob));
        };
        if (!swing || swing.idx < 3) drawMallet();

        // Bottom arc holes
        drawHole(3); drawHole(5); drawHole(4);

        // Always draw swinging mallet over bottom holes for crisp impact read
        if (swing && swing.idx >= 3) drawMallet();
      },
      down(x, y) {
        if (api.over_ || lockT > 0 || phase === 'bonk' || phase === 'miss') return;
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
