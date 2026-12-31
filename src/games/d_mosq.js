'use strict';
MINI.register('d_mosq', (M) => {
  const { RW, RH, once, snd, flt, mp, drawM, mkSpring, gSpring, gSquish, drawGlow, mgDiffuse, tile, clamp, rng, api } = M;

  // Pre-baked organic curved pixel steam-curl sprites
  function steamSpr(i) {
    return once('dm_steam_' + i, () => tile(8, 8, (P) => {
      if (i === 0) { P.p(3, 6, '#e8f4f8'); P.r(2, 4, 2, 2, '#f4fbff'); P.p(4, 2, '#e8f4f8'); P.p(5, 1, '#ffffff'); }
      else if (i === 1) { P.p(4, 6, '#e8f4f8'); P.r(4, 4, 2, 2, '#f4fbff'); P.p(3, 2, '#e8f4f8'); P.p(2, 1, '#ffffff'); }
      else { P.r(3, 5, 2, 2, '#e8f4f8'); P.p(2, 3, '#f4fbff'); P.p(4, 2, '#e8f4f8'); P.p(3, 0, '#ffffff'); }
    }));
  }

  function bgMosq(dy, ch) {
    return once('bgMosq2_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const flY = 258 + dy;
      P.r(0, 0, RW, flY, '#e6ecea');
      for (let y = 0; y < flY; y += 22) {
        P.hl(0, y, RW, '#c2d2d0');
        for (let x = 0; x < RW; x += 30) {
          P.vl(x, y, 22, '#c8d6d4');
          if (((x / 30 + y / 22) | 0) % 2 === 0) P.r(x + 1, y + 1, 28, 20, '#dce6e4');
        }
      }
      const by = 122 + dy;
      P.r(0, by, RW, 6, '#90b2ae');
      for (let x = 4; x < RW; x += 12) {
        P.r(x, by + 1, 4, 4, '#f2e8d8');
        P.p(x + 1, by + 2, '#e89aa8');
      }
      P.rbox(22, 56 + dy, 136, 198, ['#333e4c', '#404d5e', '#4c5c70', '#607288']);
      P.r(26, 60 + dy, 128, 190, '#3a4a5a');
      P.r(22, 56 + dy, 136, 4, '#c2c8d0');
      P.r(22, 56 + dy, 4, 198, '#c2c8d0');
      P.r(154, 56 + dy, 4, 198, '#c2c8d0');
      // Gooseneck chrome showerhead pipe + spray head + 3 nozzle droplets
      P.r(88, 56 + dy, 4, 9, '#a6aeb8'); P.vl(89, 57 + dy, 8, '#eaf2f6');
      P.r(82, 64 + dy, 16, 4, '#6e7884'); P.r(83, 65 + dy, 14, 2, '#d8e2ea');
      P.hl(80, 68 + dy, 20, '#c2c8d0');
      P.p(84, 71 + dy, '#9be4ff'); P.p(90, 73 + dy, '#c6f0ff'); P.p(96, 71 + dy, '#9be4ff');
      P.vl(42, 70 + dy, 170, '#4d5f72');
      P.vl(138, 70 + dy, 170, '#4d5f72');
      P.r(0, flY, RW, ch - flY, '#cfd8d6');
      P.hl(0, flY, RW, '#f2f6f5');
      for (let y = flY + 14; y < ch; y += 16) P.hl(0, y, RW, '#b4c2c0');
      for (let x = 0; x < RW; x += 26) P.vl(x, flY, ch - flY, '#b4c2c0');
    }));
  }

  function DuelMosq() {
    let phase, spawnT, popT, bx, by, vx, vy, pressure, popAt, holdT, mosqX, mosqPoseT, lastHitPower, whiffT, tickT, round, sg;
    let abX = 90, mosqDive = 0, popOnMosq = false, bubSq = 0, bubSqT = 0, sparkT = 0, trailT = 0, trailIdx = 0;
    const swatAnim = { t: 0, dur: 0.30, power: false, whiff: false };
    let spM = mkSpring();

    // Pre-allocated animation & ambience pools (zero hot-loop allocations)
    const ambBubbles = [];
    for (let i = 0; i < 8; i++) ambBubbles.push({ x: 34 + (i * 15) % 112, y: 72 + (i * 23) % 175, vy: 8 + (i % 4) * 3.5, r: 2 + (i % 3), ph: i * 0.9 });
    const steamPuffs = [];
    for (let i = 0; i < 5; i++) steamPuffs.push({ x: 74 + i * 8, y: 72 + (i * 13) % 36, vy: 6 + (i % 3) * 2, life: (i * 0.4) % 1.8, maxLife: 1.8 });
    const FOAM_N = 18;
    const foamBurst = [];
    for (let i = 0; i < FOAM_N; i++) foamBurst.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 3, life: 0, maxLife: 0.6, col: '#ffffff' });
    const SPARK_N = 10;
    const sparks = [];
    for (let i = 0; i < SPARK_N; i++) sparks.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, col: '#ffd23a' });
    let sparkIdx = 0;
    const TRAIL_N = 6;
    const powerTrail = [];
    for (let i = 0; i < TRAIL_N; i++) powerTrail.push({ on: false, x: 0, y: 0, r: 6, life: 0 });

    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const mosqY = () => 98 + gDy();
    const midY = () => 176 + gDy();
    const catchTop = () => 186 + gDy();
    const sweetY = () => 216 + gDy();
    const catchBot = () => 248 + gDy();
    const abY = () => 298 + gDy();

    function fireFoamBurst(x0, y0, onMosq) {
      for (let i = 0; i < FOAM_N; i++) {
        const ang = (i / FOAM_N) * Math.PI * 2 + (rng() - 0.5) * 0.35;
        const spd = 28 + rng() * 68;
        const p = foamBurst[i];
        p.on = true;
        p.x = x0; p.y = y0;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 20;
        p.r = 2 + (i % 4);
        p.maxLife = 0.45 + rng() * 0.35;
        p.life = p.maxLife;
        p.col = (i % 5 === 0 && onMosq) ? '#ffd23a' : (i % 3 === 0) ? '#b8f0ff' : '#ffffff';
      }
    }

    function clearPools() {
      for (let i = 0; i < FOAM_N; i++) foamBurst[i].on = false;
      for (let i = 0; i < SPARK_N; i++) sparks[i].on = false;
      for (let i = 0; i < TRAIL_N; i++) powerTrail[i].on = false;
    }

    function spawnBubble() {
      phase = 'spawn';
      spawnT = 0.40;
      bx = 90;
      by = 152 + gDy();
      vx = (rng() - 0.5) * 26;
      vy = 0;
      pressure = 0.08;
      popAt = 0.88 + rng() * 0.24;
      holdT = 0;
      mosqX = 90;
      mosqPoseT = 0;
      mosqDive = 0;
      lastHitPower = false;
      whiffT = 0;
      tickT = 0.34;
      bubSq = 0.45;
      bubSqT = 0;
      popOnMosq = false;
    }

    function triggerPop(onMosq) {
      phase = 'pop';
      popOnMosq = !!onMosq;
      popT = 0.82;
      fireFoamBurst(bx, by, onMosq);
      snd('pop');
      snd('splash');
      api.shake(4.2);
      api.hitStop(0.045);
      api.dust(bx, by, '#f0fbff', 9);
      api.stars(bx, by, onMosq ? '#ffe066' : '#9be4ff', 8);
      api.ring(bx, by - 8, 6, 28, onMosq ? '#ffd23a' : '#ff6b6b', 0.4);
      if (onMosq) {
        snd('buzz');
        mosqPoseT = 0.85;
        gSquish(spM, 0.84, 1.2);
        flt(bx, by - 14, 'Лопнул! +1');
        api.duelPts('me', 1);
      } else {
        snd('nope');
        gSquish(spM, 1.16, 0.84);
        flt(bx, by - 14, 'Плюх!');
        api.duelPts('fr', 1);
      }
    }

    function batBubble() {
      if (api.over_ || phase !== 'play' || whiffT > 0) return;
      const r = 11 + Math.round(pressure * 10);
      if (vy > 0 && by + r * 0.55 >= catchTop() && by <= catchBot()) {
        const isPower = pressure >= 0.62 || by >= sweetY();
        swatAnim.t = swatAnim.dur;
        swatAnim.power = isPower;
        swatAnim.whiff = false;
        bubSq = isPower ? 1.0 : 0.65;
        bubSqT = 0;
        if (isPower) {
          vy = -228;
          pressure += 0.15;
          snd('spring');
          api.stars(bx, by, '#ffd23a', 8);
          api.ring(bx, by, 5, 28, '#ffd23a', 0.36);
          api.ring(bx, by, 2, 16, '#ffffff', 0.24);
          api.shake(2.8);
          api.hitStop(0.032);
          gSquish(spM, 0.80, 1.24);
          flt(bx, by - 16, 'Мощно!');
        } else {
          vy = -152;
          pressure += 0.10;
          snd('bubble');
          api.ring(bx, by, 4, 16, '#9be4ff', 0.28);
          gSquish(spM, 0.88, 1.14);
        }
        // Tap-timing lateral aim nudge (early = left, late = right) for volley steering agency
        const timingBias = clamp((sweetY() - by) / 28, -1, 1);
        vx = clamp((mosqX - bx) * 0.65 - timingBias * 28 + (rng() - 0.5) * 18, -54, 54);
        lastHitPower = isPower;
        pressure = Math.min(pressure, popAt - 0.18);
      } else {
        whiffT = 0.20;
        swatAnim.t = 0.22;
        swatAnim.power = false;
        swatAnim.whiff = true;
        snd('whoosh');
        api.dust(abX, abY() - 18, '#cfd8dc', 4);
        if (api.kick) api.kick(0, 1.5);
        flt(abX, abY() - 40, 'Мимо');
        gSquish(spM, 1.08, 0.92);
      }
    }

    const g = {
      snapY: 92,
      init() {
        sg = api.duel ? api.duel.stage : 0;
        round = 0;
        abX = 90;
        swatAnim.t = 0;
        swatAnim.power = false;
        swatAnim.whiff = false;
        clearPools();
        spM = mkSpring();
        spawnBubble();
      },
      demo() {
        phase = 'play';
        bx = 96;
        by = 166;
        vx = 18;
        vy = -140;
        pressure = 0.72;
        lastHitPower = true;
        swatAnim.t = 0.22;
        swatAnim.power = true;
        bubSq = 0.7;
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (whiffT > 0) whiffT = Math.max(0, whiffT - dt);
        if (mosqPoseT > 0) mosqPoseT = Math.max(0, mosqPoseT - dt);
        if (swatAnim.t > 0) swatAnim.t = Math.max(0, swatAnim.t - dt);
        if (mosqDive > 0) mosqDive = Math.max(0, mosqDive - dt * 3.8);
        if (bubSq > 0.01) { bubSq *= Math.exp(-6.5 * dt); bubSqT += dt; } else bubSq = 0;

        // Ambient bathroom bubbles & steam wisps
        const dy = gDy();
        for (let i = 0; i < ambBubbles.length; i++) {
          const ab = ambBubbles[i];
          ab.y -= ab.vy * dt;
          ab.x += Math.sin(M.gT * 2.2 + ab.ph) * 4 * dt;
          if (ab.y < 64 + dy) { ab.y = 244 + dy; ab.x = 34 + (i * 17 + Math.floor(M.gT * 10)) % 112; }
        }
        for (let i = 0; i < steamPuffs.length; i++) {
          const sf = steamPuffs[i];
          sf.life += dt;
          sf.y -= sf.vy * dt;
          if (sf.life >= sf.maxLife) { sf.life = 0; sf.y = 108 + dy; sf.x = 70 + (i * 10); }
        }
        for (let i = 0; i < FOAM_N; i++) {
          const p = foamBurst[i];
          if (!p.on) continue;
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          p.vx *= Math.exp(-2.2 * dt);
          if (p.life <= 0) p.on = false;
        }
        for (let i = 0; i < SPARK_N; i++) {
          const s = sparks[i];
          if (!s.on) continue;
          s.life -= dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.life <= 0) s.on = false;
        }
        for (let i = 0; i < TRAIL_N; i++) {
          const tr = powerTrail[i];
          if (tr.on) { tr.life -= dt; if (tr.life <= 0) tr.on = false; }
        }

        if (api.over_) return;

        if (phase === 'spawn') {
          spawnT -= dt;
          if (spawnT <= 0) {
            phase = 'play';
            vy = 118 + sg * 8 + round * 4;
            bubSq = 0.55;
            snd('bubble');
          }
          return;
        }
        if (phase === 'pop') {
          popT -= dt;
          if (popT <= 0) {
            round++;
            spawnBubble();
          }
          return;
        }

        // Smooth tracking for both characters
        mosqX += (clamp(bx, 48, 132) - mosqX) * Math.min(1, dt * 6.5);
        abX += (clamp(90 + (bx - 90) * 0.24, 74, 106) - abX) * Math.min(1, dt * 8);

        // Sizzling warning sparks at high pressure
        if (pressure >= 0.65) {
          sparkT -= dt;
          if (sparkT <= 0) {
            sparkT = clamp(0.12 - (pressure - 0.65) * 0.2, 0.04, 0.12);
            const sp = sparks[sparkIdx];
            sparkIdx = (sparkIdx + 1) % SPARK_N;
            const ang = rng() * Math.PI * 2;
            const r = 12 + pressure * 10;
            sp.on = true;
            sp.x = bx + Math.cos(ang) * r;
            sp.y = by + Math.sin(ang) * r;
            sp.vx = Math.cos(ang) * (24 + rng() * 28);
            sp.vy = Math.sin(ang) * (24 + rng() * 28);
            sp.life = 0.22;
            sp.col = (sparkIdx & 1) ? '#ffd23a' : '#ff5a5f';
          }
        }
        if (lastHitPower && vy < 0) {
          trailT -= dt;
          if (trailT <= 0) {
            trailT = 0.032;
            const tr = powerTrail[trailIdx];
            trailIdx = (trailIdx + 1) % TRAIL_N;
            tr.on = true;
            tr.x = bx;
            tr.y = by;
            tr.r = 9 + Math.round(pressure * 6);
            tr.life = 0.22;
          }
        }

        tickT -= dt;
        if (tickT <= 0) {
          tickT = clamp(0.36 - pressure * 0.24, 0.12, 0.36);
          snd(pressure >= 0.75 ? 'beep' : 'bubble');
        }

        if (holdT > 0) {
          holdT -= dt;
          pressure += 0.26 * dt;
          bx = mosqX;
          by = mosqY() + 20;
          if (pressure >= popAt) { triggerPop(true); return; }
          if (holdT <= 0) {
            vy = 138 + sg * 8 + round * 5;
            vx = (rng() - 0.5) * 44;
            pressure += 0.10;
            lastHitPower = false;
            mosqPoseT = 0.30;
            mosqDive = 1;
            bubSq = 0.65;
            bubSqT = 0;
            snd('flap');
            if (pressure >= popAt) { triggerPop(true); return; }
          }
          return;
        }

        pressure += (0.085 + round * 0.008 + sg * 0.008) * dt;
        bx += vx * dt;
        by += vy * dt;

        if (bx < 42) { bx = 42; vx = Math.abs(vx); bubSq = 0.4; bubSqT = 0; }
        if (bx > 138) { bx = 138; vx = -Math.abs(vx); bubSq = 0.4; bubSqT = 0; }

        if (pressure >= popAt) {
          triggerPop(by < midY());
          return;
        }
        if (by > catchBot()) {
          triggerPop(false);
          return;
        }
        if (vy < 0 && by <= mosqY() + 22) {
          by = mosqY() + 22;
          vy = 0;
          bubSq = 0.5;
          bubSqT = 0;
          holdT = Math.max(0.14, (lastHitPower ? 0.30 : 0.15) + rng() * 0.14 - sg * 0.015);
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy();
        ctx.drawImage(bgMosq(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 152 + dy, 66, 78, '#b8f0ff', 0.16);

        // Organic curved pixel steam-curls near showerhead (single save/restore batch)
        ctx.save();
        for (let i = 0; i < steamPuffs.length; i++) {
          const sf = steamPuffs[i];
          const k = sf.life / sf.maxLife;
          ctx.globalAlpha = Math.sin(k * Math.PI) * 0.28;
          ctx.drawImage(steamSpr(i % 3), Math.round(sf.x + Math.sin(M.gT * 2 + i) * 3) - 4, Math.round(sf.y) - 4);
        }
        // Ambient tiny soap bubbles drifting up inside shower
        for (let i = 0; i < ambBubbles.length; i++) {
          const ab = ambBubbles[i];
          ctx.globalAlpha = 0.25;
          P.circ(Math.round(ab.x), Math.round(ab.y), ab.r, '#a8e8ff');
          P.p(Math.round(ab.x - 1), Math.round(ab.y - 1), '#ffffff');
        }
        ctx.restore();

        // Shower glass midline divider (pop ownership clarity)
        const mY = midY();
        ctx.globalAlpha = 0.28;
        for (let x = 28; x < 150; x += 6) P.r(x, mY, 3, 1, '#c6f0ff');
        ctx.globalAlpha = 1;

        // Dashed catch-zone band cleanly inside dark shower glass frame (6px above floor curb)
        const cTop = catchTop(), cSw = sweetY(), cBot = catchBot();
        const bubR = 11 + Math.round(pressure * 10);
        const inZone = phase === 'play' && vy > 0 && by + bubR * 0.55 >= cTop && by <= cBot;
        const inSweet = inZone && (by >= cSw || pressure >= 0.62);
        ctx.globalAlpha = inSweet ? 0.30 : inZone ? 0.20 : 0.10;
        ctx.fillStyle = inSweet ? '#ffd23a' : '#80dcff';
        ctx.fillRect(30, cTop, 120, cBot - cTop);
        ctx.globalAlpha = 1;
        for (let x = 30; x < 148; x += 8) {
          P.r(x, cTop, 4, 1, inZone ? '#ffffff' : '#9ac4d4');
          P.r(x, cSw, 3, 1, inSweet ? '#fff4a8' : '#d4aa3a');
          P.r(x, cBot, 4, 1, inZone ? '#ffd23a' : '#80a8b8');
        }

        // Right-side vertical pressure gauge with calibrated brass ticks (0.62 star, 0.75 danger)
        const px = 166, py = 92 + dy, ph = 112;
        const pRatio = clamp(pressure / Math.max(0.5, popAt), 0, 1);
        const dangerRim = pRatio >= 0.80 && (Math.floor(M.gT * 18) & 1);
        P.rbox(px, py, 8, ph, [dangerRim ? '#ff5a5f' : '#2c343e', '#3e4c5a', '#526476', '#72889e']);
        const fh = Math.round((ph - 4) * pRatio);
        const pCol = pressure >= 0.75 ? ((Math.floor(M.gT * 18) & 1) ? '#ff8a90' : '#ef4444') : pressure >= 0.45 ? '#ffd23a' : '#59c1ff';
        if (fh > 0) P.r(px + 2, py + ph - 2 - fh, 4, fh, pCol);
        const ty62 = py + ph - 2 - Math.round((ph - 4) * clamp(0.62 / Math.max(0.5, popAt), 0, 1));
        const ty75 = py + ph - 2 - Math.round((ph - 4) * clamp(0.75 / Math.max(0.5, popAt), 0, 1));
        P.hl(px - 1, ty62, 10, '#ffd23a'); P.p(px - 3, ty62, '#fff6a8');
        P.hl(px - 1, ty75, 10, '#ff5a5f'); P.r(px - 3, ty75 - 2, 1, 2, '#ff5a5f'); P.p(px - 3, ty75 + 1, '#ffd23a');

        // Mosq with lively figure-8 buzzing, dive-bat, panic flap, & dizzy fall
        const panic = lastHitPower && phase === 'play' && (vy < 0 || holdT > 0);
        const figX = Math.sin(M.gT * 4.4) * 7;
        const figY = Math.sin(M.gT * 8.8) * 3.2;
        let mPose = 'idle', mEyes = 'open', mDrawX = mosqX + figX, mDrawY = mosqY() + figY, wingSpd = 28;
        if (phase === 'pop' && popOnMosq) {
          const fk = clamp((0.82 - popT) / 0.65, 0, 1);
          mPose = 'startled'; mEyes = 'startled'; wingSpd = 14;
          mDrawX = mosqX + Math.round(Math.sin(M.gT * 30) * 4);
          mDrawY = mosqY() + Math.round(fk * 26);
        } else if (panic) {
          mPose = 'buzzShake'; mEyes = 'startled'; wingSpd = 48;
          mDrawX = mosqX + figX + ((Math.floor(M.gT * 38) & 1) ? 2 : -2);
          mDrawY = mosqY() + figY - 3;
        } else if (holdT > 0) {
          mPose = 'lift'; mEyes = 'open'; wingSpd = 34;
          mDrawY += 4;
        } else if (mosqPoseT > 0) {
          mPose = 'bite'; mEyes = 'open'; wingSpd = 38;
          mDrawY += Math.round(mosqDive * 12);
        }
        const mSp = FART.sprite('mosq', { pose: mPose, eyes: mEyes, wing: Math.floor(M.gT * wingSpd) % 4, f: Math.floor(M.gT * 14) & 1 });
        P.shadow(Math.round(mDrawX), mosqY() + 18, 10, 2, 0.16);
        ctx.drawImage(mSp.cv, Math.round(mDrawX - mSp.ox), Math.round(mDrawY - mSp.oy));
        if (panic) {
          P.r(Math.round(mDrawX + 12), Math.round(mDrawY - 14), 2, 5, '#ff4a5a');
          P.p(Math.round(mDrawX + 12), Math.round(mDrawY - 8), '#ffd23a');
        }
        if (phase === 'pop' && popOnMosq) {
          for (let s = 0; s < 3; s++) {
            const a = M.gT * 10 + s * 2.094;
            P.r(Math.round(mDrawX + Math.cos(a) * 11) - 1, Math.round(mDrawY - 16 + Math.sin(a) * 3), 3, 1, '#ffd23a');
          }
        }

        // Power-volley golden streak trail (batched save/restore)
        ctx.save();
        for (let i = 0; i < TRAIL_N; i++) {
          const tr = powerTrail[i];
          if (!tr.on) continue;
          ctx.globalAlpha = clamp(tr.life / 0.22, 0, 0.45);
          P.ell(Math.round(tr.x), Math.round(tr.y), tr.r, tr.r * 0.75, '#ffd23a');
        }
        ctx.restore();

        // Hot soap bubble with squishy wobble, rotating glossy highlight & high-pressure tremble
        if (phase !== 'pop') {
          const r = 11 + Math.round(pressure * 10);
          const wob = 0.6 + pressure * 2.2;
          const imp = bubSq > 0 ? Math.sin(bubSqT * 36) * bubSq * 5 : 0;
          const rx = Math.max(6, r + Math.sin(M.gT * (10 + pressure * 16)) * wob + imp);
          const ry = Math.max(6, r - Math.sin(M.gT * (10 + pressure * 16)) * wob - imp);
          const tjx = pressure >= 0.65 ? ((Math.floor(M.gT * 42) & 1) ? 1 : -1) * (pressure >= 0.8 ? 2 : 1) : 0;
          const tjy = pressure >= 0.75 ? ((Math.floor(M.gT * 36) & 1) ? 1 : -1) : 0;
          const bFill = pressure >= 0.75 ? '#ff5a5f' : pressure >= 0.45 ? '#ffd84d' : '#7dd8ff';
          const bCore = pressure >= 0.75 ? '#ff9aa0' : pressure >= 0.45 ? '#fff09c' : '#c6f0ff';
          const bRim = pressure >= 0.75 ? '#b8252a' : pressure >= 0.45 ? '#c49014' : '#3a8fc4';
          const cx = Math.round(bx) + tjx, cy = Math.round(by) + tjy;
          drawGlow(ctx, cx, cy, r + 7, bFill, 0.25 + pressure * 0.30);
          P.ell(cx, cy, rx + 1, ry + 1, bRim);
          P.ell(cx, cy, rx, ry, bFill);
          P.ell(cx - 1, cy - 1, Math.max(3, rx * 0.62), Math.max(3, ry * 0.62), bCore);
          // Rotating glossy specular highlight (zero ctx.rotate)
          const hAng = M.gT * (2.2 + pressure * 3.4);
          const hx = Math.round(cx + Math.cos(hAng) * (rx * 0.46));
          const hy = Math.round(cy + Math.sin(hAng) * (ry * 0.46));
          P.r(hx - 1, hy - 1, 3, 2, '#ffffff');
          const ox = Math.round(cx - Math.cos(hAng) * (rx * 0.38));
          const oy = Math.round(cy - Math.sin(hAng) * (ry * 0.38));
          P.p(ox, oy, '#ffffff');
          // Dark-outlined pixel crack telegraph right before popping (>= 88% of popAt)
          if (pressure >= 0.88 * popAt) {
            P.line(cx - 5, cy - 4, cx - 1, cy, '#2a1018');
            P.line(cx - 1, cy, cx + 3, cy - 2, '#2a1018');
            P.line(cx - 1, cy, cx + 2, cy + 5, '#2a1018');
            P.p(cx - 2, cy - 1, '#ffffff'); P.p(cx + 1, cy + 2, '#ffffff');
          }
        }

        // Sizzling warning sparks
        for (let i = 0; i < SPARK_N; i++) {
          const s = sparks[i];
          if (!s.on) continue;
          P.r(Math.round(s.x), Math.round(s.y), 2, 2, s.col);
        }

        // Multi-particle soap foam burst (single batched save/restore)
        ctx.save();
        for (let i = 0; i < FOAM_N; i++) {
          const p = foamBurst[i];
          if (!p.on) continue;
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          P.circ(Math.round(p.x), Math.round(p.y), p.r, p.col);
        }
        ctx.restore();

        // Abibyan with idle bounce, crouch windup, jumping upward swat & foam-covered sputter
        const ayBase = abY();
        const lookX = bx < abX - 10 ? -1 : bx > abX + 10 ? 1 : 0;
        const crouch = phase === 'play' && vy > 0 && by > midY() - 12 && by <= catchBot() && swatAnim.t <= 0;
        let aDrawX = Math.round(abX), aDrawY = ayBase;
        const q = mp(0.72, {
          pose: 'idle',
          legs: 'stand',
          eyes: { mode: 'open', look: [lookX, by < ayBase - 50 ? -1 : 0] },
          mouth: 'smile',
          tailMood: 'idle',
        });

        if (phase === 'pop' && !popOnMosq) {
          aDrawX += Math.round(Math.sin(M.gT * 42) * 2.5);
          q.pose = 'cover';
          q.legs = 'spread';
          q.eyes = { mode: 'dizzy' };
          q.mouth = 'wavy';
          q.ear = -2;
        } else if (swatAnim.t > 0 && swatAnim.whiff) {
          // Clumsy miss shrug anchored near floor (NEVER plays the ecstatic laughing jump!)
          aDrawX += Math.round(Math.sin(swatAnim.t * 44) * 2);
          aDrawY += 2;
          q.pose = 'shrug';
          q.legs = 'spread';
          q.eyes = { mode: swatAnim.t > 0.11 ? 'wide' : 'closed', look: [lookX, 0] };
          q.mouth = 'frown';
          q.ear = -1;
        } else if (swatAnim.t > 0) {
          const u = 1 - swatAnim.t / swatAnim.dur;
          const jy = Math.round(Math.sin(u * Math.PI) * (swatAnim.power ? 16 : 10));
          aDrawY -= jy;
          q.pose = 'up';
          q.legs = jy > 2 ? 'tuck' : 'stand';
          q.armL = [-18, -68, 1];
          q.armR = [18, -68, 1];
          q.eyes = { mode: swatAnim.power ? 'happy' : 'wide', look: [lookX, -1] };
          q.mouth = 'laugh';
          q.tailMood = 'happy';
          // 3 tapered 1px trailing streaks below heels (replacing '[ ]' ear brackets)
          const mc = swatAnim.power ? '#ffd23a' : '#e8f6ff';
          P.vl(aDrawX - 7, aDrawY - 2, 7, mc);
          P.vl(aDrawX, aDrawY, 6, mc);
          P.vl(aDrawX + 7, aDrawY - 3, 7, mc);
          if (swatAnim.power && swatAnim.t > 0.14) {
            drawGlow(ctx, aDrawX, aDrawY - 38, 22, '#ffd23a', 0.35);
          }
        } else if (crouch) {
          aDrawY += 3;
          q.legs = 'spread';
          q.armL = [-20, -24, 1];
          q.armR = [20, -24, 1];
          q.ear = -1;
          q.eyes = { mode: 'wide', look: [lookX, -1] };
          q.mouth = 'o';
        } else if (whiffT > 0) {
          q.pose = 'shrug';
          q.mouth = 'frown';
        } else {
          aDrawY += Math.round(Math.sin(M.gT * 5.2) * 1.2);
        }

        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.legs = 'stand'; q.armL = null; q.armR = null; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; q.tailMood = 'happy'; }
          else { q.pose = 'idle'; q.legs = 'stand'; q.armL = null; q.armR = null; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        P.shadow(aDrawX, ayBase, 20, 4, 0.24);
        drawM(ctx, q, aDrawX, aDrawY, spM);

        // White soap-foam dollops on hair crown, shoulders & feet (leaving dizzy face 100% readable!)
        if (phase === 'pop' && !popOnMosq) {
          P.circ(aDrawX - 3, aDrawY - 49, 3, '#ffffff');
          P.circ(aDrawX + 5, aDrawY - 48, 3, '#f0fbff');
          P.circ(aDrawX - 13, aDrawY - 26, 3, '#ffffff');
          P.circ(aDrawX + 13, aDrawY - 25, 3, '#d8f4ff');
          P.circ(aDrawX - 9, aDrawY - 4, 2.5, '#f0fbff');
        }
      },
      down() {
        batBubble();
      },
      key(k, dn) {
        if (!dn) return;
        if (k === 'Space' || k === 'Enter' || k === 'ArrowUp' || k === 'KeyW') batBubble();
      },
      get phase() { return phase; },
      get bx() { return bx; },
      get by() { return by; },
      get vy() { return vy; },
      get pressure() { return pressure; },
      get popAt() { return popAt; },
      get catchTop() { return catchTop(); },
      get catchBot() { return catchBot(); },
      get whiffT() { return whiffT; },
      get round() { return round; },
      get swatting() { return swatAnim.t > 0; },
    };

    return g;
  }

  return DuelMosq;
});
