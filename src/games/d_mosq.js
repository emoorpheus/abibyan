'use strict';
MINI.register('d_mosq', (M) => {
  const { RW, RH, once, snd, flt, mp, drawM, mkSpring, gSpring, gSquish, drawGlow, mgDiffuse, tile, clamp, rng, api } = M;

  function bgMosq(dy, ch) {
    return once('bgMosq_' + dy + '_' + ch, () => tile(RW, ch, (P) => {
      const flY = 258 + dy;
      // Pastel tiled bathroom wall (matches bath.js)
      P.r(0, 0, RW, flY, '#e6ecea');
      for (let y = 0; y < flY; y += 22) {
        P.hl(0, y, RW, '#c2d2d0');
        for (let x = 0; x < RW; x += 30) {
          P.vl(x, y, 22, '#c8d6d4');
          if (((x / 30 + y / 22) | 0) % 2 === 0) P.r(x + 1, y + 1, 28, 20, '#dce6e4');
        }
      }
      // Floral mosaic border strip
      const by = 122 + dy;
      P.r(0, by, RW, 6, '#90b2ae');
      for (let x = 4; x < RW; x += 12) {
        P.r(x, by + 1, 4, 4, '#f2e8d8');
        P.p(x + 1, by + 2, '#e89aa8');
      }
      // Tinted shower glass frame & chrome rails in center
      P.rbox(22, 56 + dy, 136, 198, ['#333e4c', '#404d5e', '#4c5c70', '#607288']);
      P.r(26, 60 + dy, 128, 190, '#3a4a5a');
      P.r(22, 56 + dy, 136, 4, '#c2c8d0');
      P.r(22, 56 + dy, 4, 198, '#c2c8d0');
      P.r(154, 56 + dy, 4, 198, '#c2c8d0');
      // Rain shower head at top
      P.ell(90, 68 + dy, 11, 3, '#c2c8d0');
      // Subtle vertical glass streaks
      P.vl(42, 70 + dy, 170, '#4d5f72');
      P.vl(138, 70 + dy, 170, '#4d5f72');
      // Tiled bathroom floor
      P.r(0, flY, RW, ch - flY, '#cfd8d6');
      P.hl(0, flY, RW, '#f2f6f5');
      for (let y = flY + 14; y < ch; y += 16) P.hl(0, y, RW, '#b4c2c0');
      for (let x = 0; x < RW; x += 26) P.vl(x, flY, ch - flY, '#b4c2c0');
    }));
  }

  function DuelMosq() {
    let phase, spawnT, popT, bx, by, vx, vy, pressure, popAt, holdT, mosqX, mosqPoseT, lastHitPower, whiffT, tickT, round, sg, spM = mkSpring();
    const gH = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const gDy = () => { const ch = gH(); return ch > RH ? Math.min(34, Math.round((ch - RH) * 0.45)) : 0; };
    const mosqY = () => 98 + gDy();
    const midY = () => 176 + gDy();
    const catchTop = () => 196 + gDy();
    const sweetY = () => 226 + gDy();
    const catchBot = () => 256 + gDy();
    const abY = () => 298 + gDy();

    function spawnBubble() {
      phase = 'spawn';
      spawnT = 0.42;
      bx = 90;
      by = 152 + gDy();
      vx = (rng() - 0.5) * 26;
      vy = 0;
      pressure = 0.08;
      popAt = 0.88 + rng() * 0.24;
      holdT = 0;
      mosqX = 90;
      mosqPoseT = 0;
      lastHitPower = false;
      whiffT = 0;
      tickT = 0.34;
    }

    function triggerPop(onMosq) {
      phase = 'pop';
      popT = 0.78;
      snd('pop');
      snd('splash');
      api.shake(4);
      api.hitStop(0.045);
      api.dust(bx, by, '#f0fbff', 9);
      api.stars(bx, by, onMosq ? '#ffe066' : '#9be4ff', 8);
      api.ring(bx, by, 6, 26, onMosq ? '#ffd23a' : '#ff6b6b', 0.38);
      if (onMosq) {
        snd('buzz');
        mosqPoseT = 0.8;
        gSquish(spM, 0.86, 1.18);
        flt(bx, by - 14, 'Лопнул! +1');
        api.duelPts('me', 1);
      } else {
        snd('nope');
        gSquish(spM, 1.14, 0.86);
        flt(bx, by - 14, 'Плюх!');
        api.duelPts('fr', 1);
      }
    }

    function batBubble() {
      if (api.over_ || phase !== 'play' || whiffT > 0) return;
      if (vy > 0 && by >= catchTop() && by <= catchBot()) {
        const isPower = pressure >= 0.62 || by >= sweetY();
        if (isPower) {
          vy = -215;
          pressure += 0.14;
          snd('spring');
          api.stars(bx, by, '#ffd23a', 7);
          api.ring(bx, by, 5, 24, '#ffd23a', 0.36);
          api.shake(2.5);
          api.hitStop(0.03);
          gSquish(spM, 0.84, 1.2);
          flt(bx, by - 16, 'Мощно!');
        } else {
          vy = -152;
          pressure += 0.10;
          snd('bubble');
          api.ring(bx, by, 4, 16, '#9be4ff', 0.28);
          gSquish(spM, 0.9, 1.12);
        }
        vx = clamp((mosqX - bx) * 0.9 + (rng() - 0.5) * 32, -48, 48);
        lastHitPower = isPower;
        // Clamp just below burst on player bat so a Power Volley rockets up to explode in Mosq's face
        if (pressure >= popAt) pressure = popAt - 0.04;
      } else {
        whiffT = 0.28;
        snd('whoosh');
        gSquish(spM, 1.08, 0.92);
      }
    }

    const g = {
      snapY: 92,
      init() {
        sg = api.duel ? api.duel.stage : 0;
        round = 0;
        spM = mkSpring();
        spawnBubble();
      },
      demo() {
        phase = 'play';
        bx = 92;
        by = 178;
        vx = 18;
        vy = 110;
        pressure = 0.64;
      },
      update(dt) {
        gSpring(spM, 1, 1, 0, dt);
        if (whiffT > 0) whiffT = Math.max(0, whiffT - dt);
        if (mosqPoseT > 0) mosqPoseT = Math.max(0, mosqPoseT - dt);
        if (api.over_) return;

        if (phase === 'spawn') {
          spawnT -= dt;
          if (spawnT <= 0) {
            phase = 'play';
            vy = 118 + sg * 8 + round * 4;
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

        // Smooth Mosq horizontal tracking
        mosqX += (clamp(bx, 48, 132) - mosqX) * Math.min(1, dt * 6);

        // Pressure ticking audio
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
            mosqPoseT = 0.28;
            snd('flap');
            if (pressure >= popAt) { triggerPop(true); return; }
          }
          return;
        }

        pressure += (0.085 + round * 0.008 + sg * 0.008) * dt;
        bx += vx * dt;
        by += vy * dt;

        if (bx < 42) { bx = 42; vx = Math.abs(vx); }
        if (bx > 138) { bx = 138; vx = -Math.abs(vx); }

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
          holdT = Math.max(0.10, (lastHitPower ? 0.26 : 0.15) + rng() * 0.14 - sg * 0.015);
        }
      },
      render(ctx, P) {
        const ch = gH(), dy = gDy();
        ctx.drawImage(bgMosq(dy, ch), 0, 0);
        mgDiffuse(ctx, 90, 152 + dy, 66, 78, '#b8f0ff', 0.16);

        // Dashed catch-zone band for Abibyan
        const cTop = catchTop(), cSw = sweetY(), cBot = catchBot();
        const inZone = phase === 'play' && vy > 0 && by >= cTop && by <= cBot;
        const inSweet = inZone && (by >= cSw || pressure >= 0.62);
        ctx.globalAlpha = inSweet ? 0.30 : inZone ? 0.20 : 0.10;
        ctx.fillStyle = inSweet ? '#ffd23a' : '#80dcff';
        ctx.fillRect(30, cTop, 120, cBot - cTop);
        ctx.globalAlpha = 1;
        for (let x = 30; x < 148; x += 8) {
          P.r(x, cTop, 4, 1, inZone ? '#ffffff' : '#9ac4d4');
          P.r(x, cBot, 4, 1, inZone ? '#ffd23a' : '#80a8b8');
        }

        // Right-side vertical pressure gauge
        const px = 166, py = 92 + dy, ph = 112;
        P.rbox(px, py, 8, ph, ['#2c343e', '#3e4c5a', '#526476', '#72889e']);
        const pct = clamp(pressure / Math.max(0.5, popAt), 0, 1);
        const fh = Math.round((ph - 4) * pct);
        const pCol = pressure >= 0.75 ? '#ef4444' : pressure >= 0.45 ? '#ffd23a' : '#59c1ff';
        if (fh > 0) P.r(px + 2, py + ph - 2 - fh, 4, fh, pCol);

        // Mosq hovering near top
        const mPose = phase === 'pop' && by < midY() ? 'startled' : mosqPoseT > 0 ? 'bite' : holdT > 0 ? 'lift' : 'idle';
        const mSp = FART.sprite('mosq', { pose: mPose, wing: Math.floor(M.gT * 20) % 4, f: Math.floor(M.gT * 8) & 3 });
        const mBob = Math.round(Math.sin(M.gT * 8) * 2);
        P.shadow(Math.round(mosqX), mosqY() + 14, 10, 2, 0.16);
        ctx.drawImage(mSp.cv, Math.round(mosqX - mSp.ox), Math.round(mosqY() - mSp.oy + mBob));

        // Hot soap bubble (color shifts sky blue -> warm yellow -> glowing red)
        if (phase !== 'pop') {
          const r = 11 + Math.round(pressure * 10);
          const wob = (0.6 + pressure * 2.4);
          const rx = r + Math.sin(M.gT * (10 + pressure * 16)) * wob;
          const ry = r - Math.sin(M.gT * (10 + pressure * 16)) * wob;
          const bFill = pressure >= 0.75 ? '#ff5a5f' : pressure >= 0.45 ? '#ffd84d' : '#7dd8ff';
          const bCore = pressure >= 0.75 ? '#ff9aa0' : pressure >= 0.45 ? '#fff09c' : '#c6f0ff';
          const bRim = pressure >= 0.75 ? '#b8252a' : pressure >= 0.45 ? '#c49014' : '#3a8fc4';
          drawGlow(ctx, Math.round(bx), Math.round(by), r + 6, bFill, 0.25 + pressure * 0.28);
          P.ell(Math.round(bx), Math.round(by), rx + 1, ry + 1, bRim);
          P.ell(Math.round(bx), Math.round(by), rx, ry, bFill);
          P.ell(Math.round(bx - 2), Math.round(by - 2), Math.max(3, rx * 0.62), Math.max(3, ry * 0.62), bCore);
          P.r(Math.round(bx - rx * 0.45), Math.round(by - ry * 0.45), 3, 2, '#ffffff');
          P.p(Math.round(bx + rx * 0.35), Math.round(by + ry * 0.35), '#ffffff');
        }

        // Abibyan below
        const ay = abY();
        P.shadow(90, ay, 20, 4, 0.24);
        const q = mp(0.72, {
          pose: phase === 'pop' && by >= midY() ? 'cover' : whiffT > 0 ? 'shrug' : (vy < 0 && by > midY()) ? 'up' : 'idle',
          eyes: phase === 'pop' && by >= midY() ? { mode: 'wide' } : { mode: 'open', look: [0, -1] },
          mouth: phase === 'pop' && by >= midY() ? 'o' : 'smile',
        });
        if (api.over_) {
          const d = api.duel || {};
          if (d.win) { q.pose = 'up'; q.eyes = { mode: 'happy' }; q.mouth = 'laugh'; }
          else { q.pose = 'idle'; q.eyes = { mode: 'closed' }; q.mouth = 'frown'; q.tear = 1; }
        }
        drawM(ctx, q, 90, ay, spM);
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
    };

    return g;
  }

  return DuelMosq;
});
