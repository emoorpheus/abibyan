'use strict';
MINI.register('d_pusya', (M) => {
  const { RW, RH, once, snd, flt, SPX, IT, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, rng, api } = M;

  function bowlSpr() {
    return once('dp_bowl', () => SPX(28, 16, (a) => {
      const cer = a.mat('dpCer', '#f4ede2'), rim = a.mat('dpRim', '#d9534f'), milk = a.mat('dpMilk', '#ffffff');
      a.rbox(2, 6, 26, 15, 3, IT, cer);
      a.ell(14, 6.5, 11.5, 3.8, IT, rim);
      a.ell(14, 6.8, 9.2, 2.7, IT, milk, { flat: 0.92 });
    }, (d) => {
      d.px(11, 6, '#e6f6ff'); d.px(12, 6, '#e6f6ff');
      d.px(17, 11, '#d9534f'); d.px(14, 10, '#f29cb0');
      d.px(13, 10, '#f29cb0'); d.px(15, 10, '#f29cb0'); d.px(14, 11, '#f29cb0');
    }));
  }

  function bgPusya(dy, ch) {
    return once('bgPusya_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const wallB = 82 + dy, ctrY = 82 + dy, flY = 114 + dy;
      ROOMS.vgrad(P, 0, 0, RW, wallB, ['#ecdcc2', '#f4e6ce', '#f8efe0']);
      // White subway backsplash tiles
      for (let y = 32 + dy; y < ctrY; y += 10) {
        P.hl(0, y, RW, '#dfd4c2');
        const off = ((y / 10) | 0) % 2 ? 12 : 0;
        for (let x = off; x < RW; x += 24) P.vl(x, y, 10, '#dfd4c2');
      }
      // Dark espresso kitchen counter edge (matches kitchen.js)
      P.r(0, ctrY, RW, 8, '#64391f');
      P.hl(0, ctrY, RW, '#825030');
      P.r(0, ctrY + 8, RW, flY - (ctrY + 8), '#4a2a19');
      for (let px = 4; px < RW - 4; px += 44) {
        P.r(px, ctrY + 12, 38, 16, '#3a2012');
        P.hl(px + 1, ctrY + 13, 36, '#5c3622');
      }
      P.r(0, flY - 3, RW, 3, '#2e1a0f');
      // Warm checkered kitchen floor
      for (let y = flY; y < ch; y += 16) {
        for (let x = 0; x < RW; x += 18) {
          const alt = ((((x / 18) | 0) + (((y - flY) / 16) | 0)) & 1) === 0;
          P.r(x, y, 18, 16, alt ? '#eadbc0' : '#dfcca8');
          if (alt) P.hl(x, y, 18, '#f2e6cf');
          else P.hl(x, y, 18, '#d4bf98');
        }
      }
      // Goal line rug / dashed strip in front of bowl
      const goalY = 128 + dy;
      P.r(16, goalY - 2, RW - 32, 4, '#c89b6e');
      for (let x = 20; x < RW - 20; x += 8) P.r(x, goalY - 1, 5, 2, '#fff4dc');
      // Soft floor runner leading up to treat bowl
      P.r(56, goalY + 4, 68, ch - (goalY + 4), '#d8bfa0');
      P.vl(56, goalY + 4, ch - (goalY + 4), '#b8946e');
      P.vl(123, goalY + 4, ch - (goalY + 4), '#b8946e');
      for (let y = goalY + 16; y < ch; y += 22) P.hl(60, y, 60, '#cbb08e');
      // Corner lamp glow fixture accents on wall
      P.r(18, 54 + dy, 10, 14, '#3a2012'); P.r(19, 55 + dy, 8, 12, '#ffd88a');
      P.r(152, 54 + dy, 10, 14, '#3a2012'); P.r(153, 55 + dy, 8, 12, '#ffd88a');
    }));
  }

  function DuelPusya() {
    let phase, phT, y, holding, holdT, grace, resT, round, stepT, sprintT, sg, spM = mkSpring();
    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const goalY = () => 128 + gDy();
    const startY = () => 286 + gDy();
    const scaleF = () => Math.sqrt(1 + round * 0.14 + sg * 0.12);
    const MAX_SPRINT = 13;

    function enterSafe() {
      phase = 'safe';
      phT = (1.35 + rng() * 0.95) / scaleF();
      if (phT < 0.8) phT = 0.8;
    }

    function enterWarn() {
      phase = 'warn';
      phT = Math.max(0.42, 0.46 + rng() * 0.18);
      snd('beep');
    }

    function enterWatch() {
      phase = 'watch';
      phT = Math.max(0.78, (1.05 + rng() * 0.5) / Math.sqrt(1 + round * 0.08 + sg * 0.08));
      grace = 0.1;
    }

    function nextSprint() {
      y = startY();
      holding = false;
      holdT = 0;
      sprintT = 0;
      round++;
      enterSafe();
    }

    const g = {
      snapY: 74,
      init() {
        sg = api.duel ? api.duel.stage : 0;
        round = 0;
        y = startY();
        holding = false;
        holdT = 0;
        grace = 0;
        resT = 0;
        stepT = 0;
        sprintT = 0;
        spM = mkSpring();
        enterSafe();
      },
      demo() {
        y = 205;
        phase = 'warn';
        phT = 0.5;
        holding = false;
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (api.over_) return;

        if (phase === 'hit' || phase === 'goal') {
          resT -= dt;
          if (resT <= 0) nextSprint();
          return;
        }

        sprintT += dt;
        if (sprintT >= MAX_SPRINT) {
          phase = 'hit';
          resT = 0.85;
          holding = false;
          snd('mew');
          snd('nope');
          flt(90, goalY() + 2, 'Не успел!');
          api.duelPts('fr', 1);
          return;
        }

        if (holding) {
          holdT += dt;
          const ramp = holdT < 0.07 ? holdT / 0.07 : 1;
          const spd = (58 + sg * 3) * ramp;
          y -= spd * dt;
          stepT += dt;
          if (stepT >= 0.18) {
            stepT = 0;
            api.dust(90, Math.round(y) + 2, '#f0e2c8', 2);
            snd('tab');
          }
          if (y <= goalY()) {
            y = goalY();
            phase = 'goal';
            resT = 0.85;
            holding = false;
            gSquish(spM, 0.86, 1.18);
            api.stars(90, goalY() - 10, '#ffd23a', 8);
            api.ring(90, goalY() - 10, 4, 22, '#ffe066', 0.36);
            snd('coin');
            snd('happy');
            flt(90, goalY() - 16, 'Вкусняшка! +1');
            api.duelPts('me', 1);
            return;
          }
        } else {
          holdT = 0;
          stepT = 0;
        }

        phT -= dt;
        if (phase === 'safe') {
          if (phT <= 0) enterWarn();
        } else if (phase === 'warn') {
          if (phT <= 0) enterWatch();
        } else if (phase === 'watch') {
          if (grace > 0) grace = Math.max(0, grace - dt);
          else if (holding) {
            phase = 'hit';
            resT = 0.85;
            holding = false;
            gSquish(spM, 1.14, 0.86);
            api.shake(3.5);
            api.hitStop(0.04);
            api.ring(90, Math.round(y) - 18, 4, 20, '#ff6b6b', 0.32);
            snd('mew');
            snd('nope');
            flt(90, Math.round(y) - 36, 'Попался!');
            api.duelPts('fr', 1);
            return;
          }
          if (phT <= 0) enterSafe();
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy(), gy = goalY();
        ctx.drawImage(bgPusya(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 92 + dy, 74, 46, '#fff2c4', 0.22);

        // Status traffic lamp on backsplash
        const lampX = 28, lampY = 92 + dy;
        const lampCol = phase === 'watch' || phase === 'hit' ? '#ef4444' : phase === 'warn' ? '#ffd23a' : '#42cc6c';
        P.rbox(lampX - 10, lampY - 8, 20, 16, ['#3b2433', '#4a3022', '#6a4630', '#8c6044']);
        P.circ(lampX, lampY, 5, lampCol);
        P.p(lampX - 2, lampY - 2, '#ffffff');

        // Anti-idle sprint timer bar (top right)
        const tbX = 128, tbY = 89 + dy, tbW = 40;
        const tLeft = Math.max(0, 1 - sprintT / MAX_SPRINT);
        P.rbox(tbX, tbY, tbW, 6, ['#3b2433', '#523426', '#6b4836', '#8a624a']);
        const fillW = Math.max(0, Math.round((tbW - 2) * tLeft));
        if (fillW > 0) P.r(tbX + 1, tbY + 1, fillW, 4, tLeft < 0.25 ? '#ef4444' : tLeft < 0.5 ? '#ffd23a' : '#58c878');

        // Red scan cone (stepped pixel rectangles, axis-aligned)
        if (phase === 'watch' || phase === 'hit') {
          ctx.fillStyle = '#ff4444';
          ctx.globalAlpha = 0.14 + 0.04 * Math.sin(M.gT * 18);
          for (let s = 0; s < 10; s++) {
            const ry = gy - 8 + s * 16;
            const hw = 18 + s * 7;
            ctx.fillRect(90 - hw, ry, hw * 2, 16);
          }
          ctx.globalAlpha = 1;
        }

        // Pusya behind the treat bowl
        const pY = 98 + dy;
        let pPose = 'wash', pEyes = 'closed', pLook = null, pEar = 0;
        if (phase === 'warn') { pPose = 'sniff'; pEyes = 'open'; pLook = [0, 1]; pEar = 1; }
        else if (phase === 'watch') { pPose = 'catch'; pEyes = 'open'; pLook = [0, 1]; }
        else if (phase === 'hit') { pPose = 'happy'; pEyes = 'happy'; }
        else if (phase === 'goal') { pPose = 'sad'; pEyes = 'closed'; }
        const pSp = FART.sprite('pusya', { pose: pPose, eyes: pEyes, look: pLook, ear: pEar, f: Math.floor(M.gT * 6) & 3 });
        P.shadow(90, pY, 16, 3, 0.22);
        ctx.drawImage(pSp.cv, Math.round(90 - pSp.ox), Math.round(pY - pSp.oy));

        // Glowing yellow eye glint during watch
        if (phase === 'watch') {
          ctx.fillStyle = '#ffe866';
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(M.gT * 20);
          ctx.fillRect(82, pY - 27, 4, 2);
          ctx.fillRect(94, pY - 27, 4, 2);
          ctx.globalAlpha = 1;
        }

        // Fair warning telegraph '!' badge
        if (phase === 'warn') {
          const bounce = Math.round(Math.sin(M.gT * 24) * 2);
          const bx = 90, by = pY - 46 + bounce;
          P.rbox(bx - 6, by - 9, 12, 15, ['#3b2433', '#b87414', '#ffd23a', '#fff4a8']);
          P.r(bx - 1, by - 6, 2, 6, '#3b2433');
          P.r(bx - 1, by + 2, 2, 2, '#3b2433');
        }

        // Treat bowl
        const bw = bowlSpr();
        P.shadow(90, 114 + dy, 12, 2.5, 0.22);
        ctx.drawImage(bw, 76, 100 + dy);

        // Abibyan sneaking upward (clamped cleanly so demo/start stays crisp)
        const my = Math.round(y);
        const hopBob = holding && phase !== 'hit' && phase !== 'goal' ? Math.round(Math.abs(Math.sin(M.gT * 14)) * 2.5) : 0;
        P.shadow(90, my + 2, 16, 3.5, 0.26);
        const q = mp(0.72, {
          pose: phase === 'goal' ? 'up' : phase === 'hit' ? 'cover' : holding ? 'sneak' : 'idle',
          legs: holding && phase !== 'hit' && phase !== 'goal' ? ((Math.floor(M.gT * 10) & 1) ? 'walk' : 'walk2') : 'stand',
          eyes: phase === 'goal' ? { mode: 'happy' } : phase === 'hit' ? { mode: 'wide' } : { mode: 'open', look: [0, -1] },
          mouth: phase === 'goal' ? 'laugh' : phase === 'hit' ? 'o' : holding ? 'flat' : 'smile',
        });
        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; }
          else { q.pose = 'idle'; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        drawM(ctx, q, 90, my - hopBob, spM);
      },
      down() {
        if (api.over_ || phase === 'hit' || phase === 'goal') return;
        holding = true;
      },
      up() {
        holding = false;
      },
      key(k, dn) {
        if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') {
          if (dn) g.down(); else g.up();
        }
      },
      get phase() { return phase; },
      get y() { return y; },
      get goalY() { return goalY(); },
      get startY() { return startY(); },
      get holding() { return holding; },
      get grace() { return grace; },
      get round() { return round; },
    };

    return g;
  }

  return DuelPusya;
});
