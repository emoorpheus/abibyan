'use strict';
MINI.register('d_pusya', (M) => {
  const { RW, RH, once, snd, flt, clamp, fx, SPX, IT, mp, drawM, mkSpring, gSpring, gSquish, mgDiffuse, tile, rng, api } = M;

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

  // Pre-baked 1px-sloped Bayer-4x4 dithered vision cone (zero staircase rectangles, zero .rotate!)
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function coneSpr(h) {
    return once('dp_cone_' + h, () => tile(RW, h, (P) => {
      for (let row = 0; row < h; row++) {
        const u = row / Math.max(1, h);
        const hw = Math.round(16 + u * 70);
        const bRow = (row & 3) * 4;
        const x0 = Math.max(0, 90 - hw), x1 = Math.min(RW - 1, 90 + hw);
        for (let x = x0; x <= x1; x++) {
          const edge = (x === x0 || x === x1 || x === x0 + 1 || x === x1 - 1);
          const dist = Math.abs(x - 90) / Math.max(1, hw);
          const thr = (1 - u * 0.45) * (1 - dist * 0.42) * 14;
          if (edge) P.p(x, row, '#ff8888');
          else if (BAYER4[bRow + (x & 3)] < thr) P.p(x, row, dist < 0.35 ? '#ff5454' : '#ff3240');
        }
      }
    }));
  }

  function bgPusya(dy, ch) {
    return once('bgPusya2_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const wallB = 82 + dy, ctrY = 82 + dy, flY = 114 + dy;
      ROOMS.vgrad(P, 0, 0, RW, wallB, ['#ecdcc2', '#f4e6ce', '#f8efe0']);
      for (let y = 32 + dy; y < ctrY; y += 10) {
        P.hl(0, y, RW, '#dfd4c2');
        const off = ((y / 10) | 0) % 2 ? 12 : 0;
        for (let x = off; x < RW; x += 24) P.vl(x, y, 10, '#dfd4c2');
      }
      // Subtle range-hood / backsplash shelf bezel mounting lamp & stopwatch bar
      P.r(10, 56 + dy, 36, 26, '#3a2a24');
      P.r(11, 57 + dy, 34, 24, '#56443d');
      P.hl(11, 57 + dy, 34, '#8c7264');
      P.r(114, 58 + dy, 58, 22, '#3a2a24');
      P.r(115, 59 + dy, 56, 20, '#504038');
      P.hl(115, 59 + dy, 56, '#846a5c');
      P.r(0, ctrY, RW, 8, '#64391f');
      P.hl(0, ctrY, RW, '#825030');
      P.r(0, ctrY + 8, RW, flY - (ctrY + 8), '#4a2a19');
      for (let px = 4; px < RW - 4; px += 44) {
        P.r(px, ctrY + 12, 38, 16, '#3a2012');
        P.hl(px + 1, ctrY + 13, 36, '#5c3622');
      }
      P.r(0, flY - 3, RW, 3, '#2e1a0f');
      for (let y = flY; y < ch; y += 16) {
        for (let x = 0; x < RW; x += 18) {
          const alt = ((((x / 18) | 0) + (((y - flY) / 16) | 0)) & 1) === 0;
          P.r(x, y, 18, 16, alt ? '#eadbc0' : '#dfcca8');
          if (alt) P.hl(x, y, 18, '#f2e6cf');
          else P.hl(x, y, 18, '#d4bf98');
        }
      }
      const goalY = 128 + dy;
      P.r(16, goalY - 2, RW - 32, 4, '#c89b6e');
      for (let x = 20; x < RW - 20; x += 8) P.r(x, goalY - 1, 5, 2, '#fff4dc');
      P.r(56, goalY + 4, 68, ch - (goalY + 4), '#d8bfa0');
      P.vl(56, goalY + 4, ch - (goalY + 4), '#b8946e');
      P.vl(123, goalY + 4, ch - (goalY + 4), '#b8946e');
      for (let y = goalY + 16; y < ch; y += 22) P.hl(60, y, 60, '#cbb08e');
      // Brass-bracket pixel wall sconces (replacing flat sticky-note rectangles)
      for (const sx of [58, 108]) {
        const sy = 44 + dy;
        P.r(sx - 1, sy + 6, 3, 5, '#8c6626'); P.r(sx, sy + 6, 1, 4, '#f0cc58');
        P.r(sx - 4, sy, 9, 7, '#3b2433'); P.r(sx - 3, sy + 1, 7, 5, '#fff0b8');
        P.hl(sx - 3, sy + 1, 7, '#ffffff'); P.hl(sx - 3, sy + 5, 7, '#e8c060');
      }
    }));
  }

  function DuelPusya() {
    let phase, phT, y, holding, holdT, wasHolding, grace, resT, round, stepT, stepSide, walkDist, sprintT, sg;
    let fakeTwitchT = -1, fakeTwitchVis = 0, didDoubleCheck = false, doubleCheckArmed = false, freezeFlashT = 0, sweatT = 0, goalSide = 1, sprintTickT = 0;
    let spM = mkSpring(), spP = mkSpring();
    const pOpts = { pose: 'idle', eyes: 'closed', look: null, ear: 0, tail: 0, mouth: null, breath: 0, f: 0 };
    const mXf = { sx: 1, sy: 1, rot: 0, flash: 0 };
    const motes = [];
    for (let i = 0; i < 10; i++) motes.push({ x: 18 + (i * 17) % 144, y: 60 + (i * 29) % 210, vx: (i % 2 ? 1 : -1) * (2.5 + (i % 3)), vy: -2.2 - (i % 4) * 0.7, ph: i * 1.1 });
    const FP_MAX = 14;
    const footprints = [];
    for (let i = 0; i < FP_MAX; i++) footprints.push({ on: false, x: 90, y: 0, life: 0, side: 1 });
    let fpIdx = 0;

    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const goalY = () => 128 + gDy();
    const startY = () => 286 + gDy();
    const progress = () => clamp((startY() - y) / Math.max(1, startY() - goalY()), 0, 1);
    const tension = () => 1 + round * 0.16 + sg * 0.14 + (api.duel ? api.duel.me * 0.12 : 0);
    const maxSprint = () => Math.max(8.8, 10.8 - round * 0.38 - sg * 0.3);

    function stampFootprint(side, py) {
      const fp = footprints[fpIdx];
      fpIdx = (fpIdx + 1) % FP_MAX;
      fp.on = true;
      fp.x = 90 + side * 6;
      fp.y = Math.round(py) + 1;
      fp.life = 2.4;
      fp.side = side;
    }

    function clearFootprints() {
      for (let i = 0; i < FP_MAX; i++) footprints[i].on = false;
    }

    function enterSafe(shortDoubleCheck) {
      phase = 'safe';
      if (shortDoubleCheck) {
        phT = 0.30 + rng() * 0.11;
        doubleCheckArmed = true;
        fakeTwitchT = -1;
      } else {
        phT = Math.max(0.54, (1.10 + rng() * 0.78) / Math.sqrt(tension()) * (1 - progress() * 0.32));
        doubleCheckArmed = false;
        const earlyPt = round === 0 && (!api.duel || api.duel.me === 0);
        fakeTwitchT = (progress() > 0.24 && phT > 0.70 && rng() < (earlyPt ? 0.30 : 0.44)) ? phT * (0.4 + rng() * 0.25) : -1;
      }
      fakeTwitchVis = 0;
    }

    function enterWarn(fast) {
      phase = 'warn';
      // Fair iOS touch reaction floor: >= 0.38s warn + grace >= 0.07s = >= 450ms total
      phT = fast ? 0.38 : Math.max(0.38, (0.48 + rng() * 0.13 - progress() * 0.08) / Math.sqrt(1 + round * 0.08 + sg * 0.08));
      fakeTwitchVis = 0;
      gSquish(spP, 1.16, 0.86);
      snd('beep');
    }

    function enterWatch() {
      phase = 'watch';
      phT = Math.max(0.68, (0.95 + rng() * 0.62) / Math.sqrt(1 + round * 0.06 + sg * 0.06));
      grace = Math.max(0.12, 0.155 - progress() * 0.02 - round * 0.004);
      gSquish(spP, 0.86, 1.18);
    }

    function nextSprint() {
      y = startY();
      holding = false;
      wasHolding = false;
      holdT = 0;
      sprintT = 0;
      sprintTickT = 0;
      stepT = 0;
      walkDist = 0;
      didDoubleCheck = false;
      doubleCheckArmed = false;
      fakeTwitchT = -1;
      fakeTwitchVis = 0;
      freezeFlashT = 0;
      clearFootprints();
      round++;
      enterSafe(false);
    }

    const g = {
      snapY: 74,
      init() {
        sg = api.duel ? api.duel.stage : 0;
        round = 0;
        y = startY();
        holding = false;
        wasHolding = false;
        holdT = 0;
        grace = 0;
        resT = 0;
        stepT = 0;
        stepSide = 1;
        walkDist = 0;
        sprintT = 0;
        sprintTickT = 0;
        didDoubleCheck = false;
        doubleCheckArmed = false;
        fakeTwitchT = -1;
        fakeTwitchVis = 0;
        freezeFlashT = 0;
        sweatT = 0;
        clearFootprints();
        spM = mkSpring();
        spP = mkSpring();
        enterSafe(false);
      },
      demo() {
        y = 205;
        phase = 'warn';
        phT = 0.5;
        holding = false;
        walkDist = 14;
        stampFootprint(-1, 240);
        stampFootprint(1, 224);
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        gSpring(spP, 1, 1, 0, dt);
        if (freezeFlashT > 0) freezeFlashT = Math.max(0, freezeFlashT - dt);
        if (fakeTwitchVis > 0) fakeTwitchVis = Math.max(0, fakeTwitchVis - dt);

        const ch = gH();
        for (let i = 0; i < motes.length; i++) {
          const mt = motes[i];
          mt.x += (mt.vx + Math.sin(M.gT * 1.4 + mt.ph) * 2) * dt;
          mt.y += mt.vy * dt;
          if (mt.x < 10) mt.x = RW - 10;
          else if (mt.x > RW - 10) mt.x = 10;
          if (mt.y < 42) mt.y = ch - 20;
        }
        for (let i = 0; i < FP_MAX; i++) {
          const fp = footprints[i];
          if (fp.on) {
            fp.life -= dt;
            if (fp.life <= 0) fp.on = false;
          }
        }

        if (api.over_) return;

        if (phase === 'hit' || phase === 'goal') {
          resT -= dt;
          if (resT <= 0) nextSprint();
          return;
        }

        const lim = maxSprint();
        sprintT += dt * (phase === 'watch' ? 0.35 : 1);
        const rem = lim - sprintT;
        if (rem > 0 && rem < 2.5) {
          sprintTickT -= dt;
          if (sprintTickT <= 0) {
            sprintTickT = 0.5;
            snd('tab');
          }
        } else {
          sprintTickT = 0;
        }
        if (sprintT >= lim) {
          phase = 'hit';
          resT = 0.90;
          holding = false;
          gSquish(spM, 1.18, 0.84);
          gSquish(spP, 0.88, 1.16);
          snd('mew');
          snd('nope');
          flt(90, goalY() + 2, 'Не успел!');
          api.duelPts('fr', 1);
          return;
        }

        if (wasHolding && !holding && (phase === 'warn' || (phase === 'watch' && grace > 0))) {
          gSquish(spM, 1.12, 0.90);
          freezeFlashT = 0.22;
          api.ring(90, Math.round(y) - 10, 6, 18, '#fff4a8', 0.24);
          if (phase === 'watch') {
            fx.spawn('drop', 98, Math.round(y) - 34, { vx: 12, vy: -18, g: 160, life: 0.45, c: '#bfe6ff' });
            flt(90, Math.round(y) - 38, 'Фух!');
          }
        }
        wasHolding = holding;

        if (holding) {
          holdT += dt;
          const ramp = holdT < 0.06 ? holdT / 0.06 : 1;
          const spd = (62 + sg * 3) * ramp;
          y -= spd * dt;
          walkDist += spd * dt;
          stepT += dt;
          if (stepT >= 0.16) {
            stepT = 0;
            stepSide = -stepSide;
            stampFootprint(stepSide, y);
            api.dust(90 + stepSide * 7, Math.round(y) + 2, '#f0e2c8', 2);
            snd('tab');
          }
          if (y <= goalY()) {
            y = goalY();
            phase = 'goal';
            goalSide = (round & 1) ? 1 : -1;
            resT = 0.90;
            holding = false;
            gSquish(spM, 0.82, 1.24);
            gSquish(spP, 1.24, 0.78);
            api.stars(90 + goalSide * 14, goalY() - 10, '#ffd23a', 9);
            api.ring(90 + goalSide * 14, goalY() - 10, 4, 24, '#ffe066', 0.38);
            snd('coin');
            snd('happy');
            flt(90, goalY() - 18, 'Вкусняшка! +1');
            api.duelPts('me', 1);
            return;
          }
        } else {
          holdT = 0;
          stepT = 0;
        }

        if (phase === 'warn') {
          sweatT -= dt;
          if (sweatT <= 0) {
            sweatT = 0.22;
            fx.spawn('drop', 99, Math.round(y) - 32, { vx: 14, vy: -14, g: 160, life: 0.42, c: '#bfe6ff' });
          }
        } else {
          sweatT = 0;
        }

        phT -= dt;
        if (phase === 'safe') {
          if (fakeTwitchT > 0 && phT <= fakeTwitchT) {
            fakeTwitchT = -1;
            fakeTwitchVis = 0.30;
            gSquish(spP, 1.09, 0.92);
            snd('chirp');
          }
          if (phT <= 0) enterWarn(doubleCheckArmed);
        } else if (phase === 'warn') {
          if (phT <= 0) enterWatch();
        } else if (phase === 'watch') {
          if (grace > 0) grace = Math.max(0, grace - dt);
          else if (holding) {
            phase = 'hit';
            resT = 0.90;
            holding = false;
            gSquish(spM, 1.18, 0.82);
            gSquish(spP, 0.82, 1.24);
            api.shake(3.8);
            api.hitStop(0.045);
            api.ring(90, Math.round(y) - 18, 4, 22, '#ff6b6b', 0.34);
            snd('mew');
            snd('nope');
            flt(90, Math.round(y) - 36, 'Попался!');
            api.duelPts('fr', 1);
            return;
          }
          if (phT <= 0) {
            if (progress() > 0.28 && !didDoubleCheck && rng() < Math.min(0.48, 0.28 + round * 0.05)) {
              didDoubleCheck = true;
              enterSafe(true);
            } else {
              didDoubleCheck = false;
              enterSafe(false);
            }
          }
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy(), gy = goalY(), sy0 = startY();
        ctx.drawImage(bgPusya(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 92 + dy, 74, 46, '#fff2c4', 0.22);

        // Progress chevron strip glowing on the kitchen runner
        for (let cy = sy0 - 8; cy >= gy + 12; cy -= 18) {
          const lit = y <= cy;
          const col = lit ? '#ffd23a' : '#cbb08e';
          P.r(84, cy, 4, 1, col);
          P.r(92, cy, 4, 1, col);
          P.r(88, cy - 2, 4, 1, col);
        }

        // Batched fading sneaking footprints (3 alpha buckets, zero per-print save/restore)
        const AL = [0.50, 0.30, 0.15];
        for (let b = 0; b < 3; b++) {
          let startedB = false;
          for (let i = 0; i < FP_MAX; i++) {
            const fp = footprints[i];
            if (!fp.on) continue;
            const k = clamp(fp.life / 2.4, 0, 1);
            const bk = k > 0.66 ? 0 : k > 0.33 ? 1 : 2;
            if (bk !== b) continue;
            if (!startedB) { ctx.globalAlpha = AL[b]; startedB = true; }
            P.ell(fp.x, fp.y, 3, 2, '#9a7a56');
          }
        }
        ctx.globalAlpha = 1;

        // Status traffic lamp housed cleanly inside range-hood bezel above counter lip
        const lampX = 28, lampY = 69 + dy;
        const lampCol = phase === 'watch' || phase === 'hit' ? '#ef4444' : phase === 'warn' ? '#ffd23a' : fakeTwitchVis > 0 ? '#8cf0d8' : '#42cc6c';
        P.rbox(lampX - 10, lampY - 8, 20, 16, ['#3b2433', '#4a3022', '#6a4630', '#8c6044']);
        P.circ(lampX, lampY, 5, lampCol);
        P.p(lampX - 2, lampY - 2, '#ffffff');

        // Anti-idle sprint timer bar + pixel stopwatch icon & 4 segment pips
        const swX = 122, swY = 69 + dy;
        P.circ(swX, swY, 4, '#3b2433'); P.circ(swX, swY, 3, '#f0e8dc');
        P.r(swX - 1, swY - 5, 2, 1, '#ffd23a');
        P.p(swX, swY - 1, '#3b2433'); P.p(swX + 1, swY, '#ef4444');
        const tbX = 129, tbY = 66 + dy, tbW = 40;
        const tLeft = Math.max(0, 1 - sprintT / maxSprint());
        P.rbox(tbX, tbY, tbW, 6, ['#3b2433', '#523426', '#6b4836', '#8a624a']);
        const fillW = Math.max(0, Math.round((tbW - 2) * tLeft));
        if (fillW > 0) P.r(tbX + 1, tbY + 1, fillW, 4, tLeft < 0.25 ? '#ef4444' : tLeft < 0.5 ? '#ffd23a' : '#58c878');
        for (let k = 1; k < 4; k++) P.vl(tbX + Math.round(tbW * k / 4), tbY + 1, 4, '#3b2433');

        // Pre-baked 1px-sloped Bayer-4x4 red vision cone + 2 subtle descending scan ticks
        if (phase === 'watch' || phase === 'hit') {
          const cH = Math.max(120, Math.min(200, ch - gy + 8));
          ctx.globalAlpha = 0.24 + 0.08 * Math.sin(M.gT * 18);
          ctx.drawImage(coneSpr(cH), 0, gy - 8);
          ctx.globalAlpha = 0.42;
          const scA = Math.round(((M.gT * 85) % cH));
          const scB = Math.round(((M.gT * 85 + cH * 0.5) % cH));
          for (const sr of [scA, scB]) {
            const hw = Math.round(16 + (sr / cH) * 70);
            P.hl(90 - hw + 4, gy - 8 + sr, Math.max(8, hw * 2 - 8), '#ffe8a0');
          }
          ctx.globalAlpha = 1;
        }

        // Pusya behind the treat bowl (side-by-side offset on 'goal' so Abibyan never buries her!)
        const pYBase = 98 + dy;
        const pDrawX = phase === 'goal' ? (90 - goalSide * 18) : 90;
        let pPose = (Math.floor(M.gT * 0.85) & 1) ? 'groom' : 'wash';
        let pEyes = 'closed', pLook = null, pEar = 0, pTail = Math.floor(M.gT * 5) % 6, pBounce = 0, pMouth = null;
        if (fakeTwitchVis > 0 && phase === 'safe') {
          pPose = 'sniff'; pEyes = 'open'; pLook = [0, 1]; pEar = 1; pTail = 5;
        } else if (phase === 'warn') {
          pPose = 'sniff'; pEyes = 'open'; pLook = [0, 1]; pEar = 1; pTail = 5;
          pBounce = -Math.round(Math.abs(Math.sin(M.gT * 20)) * 2);
        } else if (phase === 'watch') {
          pPose = 'catch'; pEyes = 'open'; pLook = [Math.round(Math.sin(M.gT * 4.5)), 1]; pTail = Math.floor(M.gT * 10) % 6;
        } else if (phase === 'hit') {
          pPose = 'happy'; pEyes = 'happy'; pMouth = 'smile'; pTail = Math.floor(M.gT * 12) % 6;
          pBounce = -Math.round(Math.abs(Math.sin(M.gT * 15)) * 7);
        } else if (phase === 'goal') {
          pPose = 'startled'; pEyes = 'dizzy'; pEar = 1; pMouth = 'open'; pTail = 5;
          pBounce = -Math.round(Math.sin(clamp((0.9 - resT) / 0.45, 0, 1) * Math.PI) * 9);
        }
        pOpts.pose = pPose; pOpts.eyes = pEyes; pOpts.look = pLook; pOpts.ear = pEar;
        pOpts.tail = pTail; pOpts.mouth = pMouth;
        pOpts.breath = Math.floor(M.gT * 3) & 3; pOpts.f = Math.floor(M.gT * 6) & 3;
        const pSp = FART.sprite('pusya', pOpts);
        const pSpY = clamp(Math.round((1 - spP.sy) * 10), -2, 3);
        const pDrawY = Math.round(pYBase + pBounce + pSpY);
        P.shadow(pDrawX, pYBase, 16, 3, 0.22);
        ctx.drawImage(pSp.cv, Math.round(pDrawX - pSp.ox), Math.round(pDrawY - pSp.oy));

        // Pupil-aligned eye glints read directly from FART.sprite('pusya') anchors
        if (phase === 'watch' && pSp.eyeL && pSp.eyeR) {
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(M.gT * 22);
          const oxP = Math.round(pDrawX - pSp.ox), oyP = Math.round(pDrawY - pSp.oy);
          for (const ep of [pSp.eyeL, pSp.eyeR]) {
            const ex = oxP + ep[0], ey = oyP + ep[1];
            P.r(ex - 1, ey, 2, 1, '#fffce0');
            P.p(ex, ey - 1, '#ffe866');
            P.p(ex, ey + 1, '#ffe866');
          }
          ctx.globalAlpha = 1;
        }

        // Distinct pale-cyan/lavender '?' ear-flick cue for fakeTwitch (never collides with yellow 'warn'!)
        if (fakeTwitchVis > 0 && phase === 'safe') {
          const bx = 108, by = pYBase - 40 - Math.round(Math.sin(M.gT * 26) * 2);
          P.rbox(bx - 5, by - 7, 10, 12, ['#263244', '#5878a8', '#c8f0ff', '#e8d8ff']);
          P.r(bx - 1, by - 4, 3, 1, '#263244');
          P.r(bx + 1, by - 3, 1, 2, '#263244');
          P.p(bx, by - 1, '#263244');
          P.p(bx, by + 2, '#263244');
        }

        // Fair warning telegraph '!' badge (solid yellow reserved strictly for real 'warn')
        if (phase === 'warn') {
          const bounce = Math.round(Math.sin(M.gT * 26) * 2);
          const bx = 90, by = pYBase - 46 + bounce;
          P.rbox(bx - 6, by - 9, 12, 15, ['#3b2433', '#b87414', '#ffd23a', '#fff4a8']);
          P.r(bx - 1, by - 6, 2, 6, '#3b2433');
          P.r(bx - 1, by + 2, 2, 2, '#3b2433');
        }

        // Treat bowl with animated subtle 1px diagonal rim sheen (replacing thick '+' cross)
        const bw = bowlSpr();
        P.shadow(90, 114 + dy, 12, 2.5, 0.22);
        ctx.drawImage(bw, 76, 100 + dy);
        const shF = Math.floor(M.gT * 6) & 7;
        if (shF < 4) {
          const sx = 80 + shF * 5, sy = 105 + dy;
          P.p(sx, sy, '#ffffff');
          P.p(sx + 1, sy - 1, '#fff6c8');
        }

        // Abibyan with authentic sneaking / silhouette freeze flash / side-by-side goal staging
        const my = Math.round(y);
        let ax = 90, ay = my, jx = 0;
        const isMoving = holding && phase !== 'hit' && phase !== 'goal';
        const q = mp(0.72, {
          pose: 'idle',
          legs: 'stand',
          eyes: { mode: 'open', look: [0, -1] },
          mouth: 'smile',
          tailMood: 'idle',
        });

        if (phase === 'goal') {
          const u = clamp((0.9 - resT) / 0.45, 0, 1);
          const gj = Math.round(Math.sin(u * Math.PI) * 16);
          ax = 90 + goalSide * 20;
          ay = my - gj;
          q.pose = 'up';
          q.legs = gj > 3 ? 'tuck' : 'stand';
          q.wdir = (Math.floor(M.gT * 14) & 1) ? 1 : -1;
          q.eyes = { mode: 'happy' };
          q.mouth = 'laugh';
          q.tailMood = 'happy';
          q.ear = 1;
        } else if (phase === 'hit') {
          const hb = Math.round(Math.min(1, (0.9 - resT) / 0.25) * 14);
          const hj = Math.round(Math.sin(clamp((0.9 - resT) / 0.35, 0, 1) * Math.PI) * 14);
          ay = Math.min(ch - 14, my + hb) - hj;
          q.pose = 'cover';
          q.legs = 'spread';
          q.eyes = { mode: 'wide' };
          q.mouth = 'o';
          q.sweat = 1;
          q.ear = -2;
          q.tailMood = 'alert';
          P.rbox(90 - 5, ay - 62, 10, 13, ['#3b2433', '#b8252a', '#ff5c6c', '#ffd0d4']);
          P.r(89, ay - 59, 2, 5, '#ffffff');
          P.r(89, ay - 52, 2, 2, '#ffffff');
        } else if (isMoving) {
          const sn = Math.floor(walkDist * 0.26) % 6;
          const sw = Math.round(Math.sin(walkDist * 0.36) * 4);
          ay = my + ((sn === 1 || sn === 4) ? -2 : 0);
          q.legs = 'sn' + sn;
          q.armL = [-18, -34 + sw, 1];
          q.armR = [18, -34 - sw, 1];
          q.bob = (sn === 1 || sn === 4) ? -2 : 0;
          q.hatDx = (sn & 1) ? 1 : -1;
          q.tailMood = 'sneak';
          q.mouth = 'flat';
          if (phase === 'warn') {
            q.sweat = 1;
            q.ear = -1;
            q.eyes = { mode: 'wide', look: [0, -1] };
            q.mouth = 'o';
            jx = (Math.floor(M.gT * 28) & 1) ? 1 : -1;
          }
        } else if (phase === 'watch') {
          q.armL = [-24, -46, 1];
          q.armR = [24, -46, 1];
          q.legs = 'spread';
          q.eyes = { mode: 'wide', look: [0, -1] };
          q.mouth = 'flat';
          q.ear = 1;
          q.tailMood = 'alert';
        } else if (phase === 'warn') {
          q.sweat = 1;
          q.ear = -1;
          q.eyes = { mode: 'wide', look: [0, -1] };
          q.mouth = 'o';
          q.tailMood = 'alert';
          jx = (Math.floor(M.gT * 26) & 1) ? 1 : -1;
        }

        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.legs = 'stand'; q.armL = null; q.armR = null; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.tailMood = 'happy'; }
          else { q.pose = 'idle'; q.legs = 'stand'; q.armL = null; q.armR = null; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        P.shadow(ax, my + 2, 16, 3.5, 0.26);
        mXf.sx = spM.sx; mXf.sy = spM.sy; mXf.rot = spM.rot;
        mXf.flash = freezeFlashT > 0 ? clamp(freezeFlashT * 3.0, 0, 0.85) : 0;
        drawM(ctx, q, ax + jx, ay, mXf);

        // Ambient sunlit floating dust motes
        ctx.save();
        ctx.fillStyle = '#fff8dc';
        for (let i = 0; i < motes.length; i++) {
          const mt = motes[i];
          ctx.globalAlpha = 0.25 + 0.18 * Math.sin(M.gT * 2.2 + mt.ph);
          ctx.fillRect(Math.round(mt.x), Math.round(mt.y), (i % 3 === 0) ? 2 : 1, (i % 3 === 0) ? 2 : 1);
        }
        ctx.restore();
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
