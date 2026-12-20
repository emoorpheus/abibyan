'use strict';
MINI.register('d_monty', (M) => {
  const { RW, RH, once, snd, flt, SPX, IT, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, rng, api } = M;

  const COLS = [36, 90, 144];
  const ROW_BASE = [146, 214];
  const HIT_X = 24, HIT_UP = 34, HIT_DN = 16;

  function malletSpr(down) {
    return once('dm_mallet_' + (down ? 1 : 0), () => SPX(28, 28, (a) => {
      const hdl = a.mat('dmHdl', '#c48a52', 1), head = a.mat('dmHd', '#ef5350'), cap = a.mat('dmCap', '#ffd23a');
      if (down) {
        a.box(13, 12, 26, 16, IT, hdl);
        a.rbox(2, 10, 15, 22, 3, IT, head);
        a.rbox(2, 10, 5, 22, 1, IT, cap);
        a.rbox(12, 10, 15, 22, 1, IT, cap);
      } else {
        a.box(12, 10, 16, 26, IT, hdl);
        a.rbox(4, 2, 24, 13, 3, IT, head);
        a.rbox(4, 2, 7, 13, 1, IT, cap);
        a.rbox(21, 2, 24, 13, 1, IT, cap);
      }
    }, (d) => {
      if (down) { d.px(6, 12, '#ffa4a2'); d.px(7, 12, '#ffa4a2'); }
      else { d.px(10, 4, '#ffa4a2'); d.px(11, 4, '#ffa4a2'); }
    }));
  }

  function bgMonty(dy, ch) {
    return once('bgMonty_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const sillY = 92 + dy, wallB = 104 + dy, boxY = 108 + dy, boxB = 250 + dy;
      // Sunny balcony sky
      ROOMS.vgrad(P, 0, 0, RW, sillY, ['#84c6f4', '#a8dcff', '#c8ecff']);
      // Soft clouds
      for (const [cx, cy, rw, rh] of [[34, 48 + dy, 22, 7], [132, 38 + dy, 26, 8], [86, 62 + dy, 18, 6]]) {
        P.ell(cx, cy, rw, rh, '#f5fbff');
        P.ell(cx - 8, cy + 2, rw * 0.55, rh * 0.7, '#ffffff');
        P.ell(cx + 9, cy + 2, rw * 0.5, rh * 0.7, '#eaf6ff');
      }
      // White PVC window sill
      P.r(0, sillY - 4, RW, 6, '#f2f0ea');
      P.hl(0, sillY - 4, RW, '#ffffff');
      P.hl(0, sillY + 2, RW, '#c8c4b8');
      // Warm wooden vagonka wall
      P.r(0, sillY + 3, RW, ch - (sillY + 3), '#c89660');
      for (let x = 0; x < RW; x += 12) P.vl(x, sillY + 3, ch - (sillY + 3), '#b47f48');
      // Wooden balcony planter box
      P.rbox(6, boxY, RW - 12, boxB - boxY, ['#3b2433', '#6a4020', '#8c5a32', '#b07a46']);
      P.r(10, boxY + 6, RW - 20, boxB - boxY - 12, '#583922');
      // Soil texture speckles
      for (let k = 0; k < 120; k++) {
        const sx = 12 + Math.floor(PX.hash(k, 3, 19) * (RW - 24));
        const sy = boxY + 8 + Math.floor(PX.hash(k, 4, 19) * (boxB - boxY - 16));
        P.p(sx, sy, (k % 3 === 0) ? '#6e492c' : '#482c18');
      }
      // Decorative tiny leaf tufts along planter rim
      for (const lx of [16, 62, 118, 160]) {
        P.r(lx, boxY + 1, 2, 4, '#4e9e4a');
        P.p(lx - 1, boxY, '#68ba5e');
        P.p(lx + 2, boxY, '#68ba5e');
      }
      // Bottom floor strip
      if (ch > boxB) {
        P.r(0, boxB, RW, ch - boxB, '#d6b084');
        P.hl(0, boxB, RW, '#e6c8a2');
        for (let y = boxB + 12; y < ch; y += 14) P.hl(0, y, RW, '#c0986c');
      }
    }));
  }

  function DuelMonty() {
    let phase, phT, activeHole, decoyHole, rise, upT, upDur, lockT, bonkT, round, lastHole, cur, curOn, mallet, sg, spM = mkSpring();
    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const holePos = (i) => [COLS[i % 3], ROW_BASE[(i / 3) | 0] + gDy()];

    function pickHole(avoid) {
      let idx = Math.floor(rng() * 6);
      if (idx === avoid) idx = (idx + 1 + Math.floor(rng() * 5)) % 6;
      return idx;
    }

    function scheduleNext() {
      phase = 'wait';
      phT = Math.max(0.28, (0.42 + rng() * 0.30) / Math.sqrt(1 + round * 0.08 + sg * 0.06));
      activeHole = -1;
      decoyHole = -1;
      rise = 0;
    }

    function popMonty() {
      activeHole = pickHole(lastHole);
      lastHole = activeHole;
      decoyHole = -1;
      phase = 'up';
      rise = 0;
      upDur = Math.max(0.62, (1.22 - sg * 0.08) / Math.sqrt(1 + round * 0.18));
      upT = upDur;
      snd('pop');
    }

    function tapHole(idx) {
      if (api.over_ || lockT > 0 || phase === 'bonk' || phase === 'miss') return;
      const [hx, hy] = holePos(idx);
      if (phase === 'up' && idx === activeHole && rise > 0.2) {
        phase = 'bonk';
        bonkT = 0.52;
        mallet = { x: hx, y: hy - 14, t: 0.24, hit: true };
        round++;
        gSquish(spM, 0.86, 1.18);
        api.stars(hx, hy - 22, '#ffd23a', 8);
        api.ring(hx, hy - 16, 4, 20, '#ffe066', 0.34);
        api.dust(hx, hy + 2, '#8c5e3a', 5);
        api.shake(3);
        api.hitStop(0.04);
        snd('boop');
        snd('coin');
        flt(hx, hy - 28, 'Бонк! +1');
        api.duelPts('me', 1);
      } else {
        phase = 'miss';
        lockT = 0.52;
        mallet = { x: hx, y: hy - 6, t: 0.22, hit: false };
        round++;
        gSquish(spM, 1.1, 0.9);
        api.ring(hx, hy - 4, 3, 15, '#ff6b6b', 0.28);
        api.dust(hx, hy + 2, '#6e492c', 4);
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
        rise = 0;
        upT = 0;
        upDur = 1.2;
        lockT = 0;
        bonkT = 0;
        cur = 0;
        curOn = false;
        mallet = null;
        spM = mkSpring();
        scheduleNext();
      },
      demo() {
        activeHole = 1;
        decoyHole = 4;
        phase = 'up';
        rise = 1;
        upT = 0.9;
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (mallet) {
          mallet.t -= dt;
          if (mallet.t <= 0) mallet = null;
        }
        if (api.over_) return;

        if (phase === 'bonk') {
          rise = Math.max(0, rise - dt * 5.5);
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
            if (round > 0 && rng() < 0.38) {
              phase = 'decoy';
              decoyHole = pickHole(lastHole);
              phT = 0.26;
              const [dx, dy] = holePos(decoyHole);
              api.dust(dx, dy + 2, '#7a5030', 3);
              snd('tab');
            } else {
              popMonty();
            }
          }
          return;
        }
        if (phase === 'decoy') {
          phT -= dt;
          if (phT <= 0) {
            popMonty();
          }
          return;
        }
        if (phase === 'up') {
          rise = Math.min(1, rise + dt * 7.8);
          upT -= dt;
          if (upT <= 0) {
            const [hx, hy] = holePos(activeHole);
            phase = 'miss';
            lockT = 0.52;
            round++;
            snd('nope');
            snd('mumble');
            flt(hx, hy - 26, 'Бу-бу! +1');
            api.duelPts('fr', 1);
          }
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy();
        ctx.drawImage(bgMonty(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 178 + dy, 80, 62, '#fff8d6', 0.16);

        for (let i = 0; i < 6; i++) {
          const [hx, hy] = holePos(i);
          // Hole interior dark oval
          P.ell(hx, hy + 2, 19, 8, '#2b190d');
          P.ell(hx, hy + 3, 15, 6, '#1a0e07');

          // Decoy soil shake hint
          if (phase === 'decoy' && i === decoyHole) {
            const sx = Math.round(Math.sin(M.gT * 48) * 2);
            P.r(hx - 6 + sx, hy - 1, 4, 3, '#7a5030');
            P.r(hx + 2 + sx, hy - 2, 3, 3, '#8c5e3a');
          }

          // Monty popping out clipped cleanly at soil lip
          const isTarget = i === activeHole && (phase === 'up' || phase === 'bonk' || phase === 'miss');
          if (isTarget && rise > 0.02) {
            const pose = phase === 'bonk' ? 'sad' : phase === 'miss' ? 'happy' : 'peekPop';
            const eyes = phase === 'bonk' ? 'sleep' : phase === 'miss' ? 'happy' : 'peek';
            const mSp = FART.sprite('monty', { pose, eyes, f: Math.floor(M.gT * 8) & 3 });
            const maxH = Math.min(mSp.h, 38);
            const visH = Math.max(2, Math.round(maxH * rise));
            const dx = Math.round(hx - mSp.w / 2);
            const dyM = Math.round(hy + 2 - visH);
            ctx.drawImage(mSp.cv, 0, 0, mSp.w, visH, dx, dyM, mSp.w, visH);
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

        // Plush mallet swing effect
        if (mallet) {
          const isDown = mallet.t < 0.16;
          const ms = malletSpr(isDown);
          ctx.drawImage(ms, Math.round(mallet.x - 6), Math.round(mallet.y - 16));
        }

        // Abibyan cheering at bottom
        const my = 304 + dy;
        P.shadow(90, my, 20, 4, 0.24);
        const q = mp(0.60, {
          pose: phase === 'bonk' ? 'up' : phase === 'miss' ? 'shrug' : 'idle',
          eyes: phase === 'bonk' ? { mode: 'happy' } : phase === 'miss' ? { mode: 'closed' } : { mode: 'open', look: [0, -1] },
          mouth: phase === 'bonk' ? 'laugh' : phase === 'miss' ? 'frown' : 'smile',
        });
        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; }
          else { q.pose = 'idle'; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        drawM(ctx, q, 90, my, spM);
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
