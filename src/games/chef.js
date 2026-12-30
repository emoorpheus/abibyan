'use strict';
MINI.register('chef', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, tile, api } = M;
  // =====================================================================
  // «Блинный шеф» — Cozy kitchen gas stove pancake juggling game.
  // Drag Abibyan & his cast-iron skillet left/right across the range.
  // Pancakes cook on the side facing down (cream → golden → dark → burnt).
  // Tap / flick up / Space / ↑ tosses the pancake, flipping sideA ↔ sideB
  // through floating toppings (butter, strawberry, honey star).
  // Both sides golden → cleanly served onto the side stack plate!
  // L3+ introduces 2-pancake juggling with staggered drops.
  // =====================================================================
  const STOVE_L = 12;
  const STOVE_R = 138;
  const STOVE_W = STOVE_R - STOVE_L;
  const PLATE_X = 160;
  const SKILLET_HW = 18;
  const CAKE_HW = 12;
  const GRAVITY = 420;
  const FLIP_VY = -238;
  const FLIP_CD = 0.22;

  const MOODS = [
    { // 0: Morning Sun
      name: 'morning',
      sky: ['#68b8f0', '#96d4fa', '#c8eaff', '#fff2d0'],
      wall: '#f6ebd6',
      tileA: '#f8f0df',
      tileB: '#efe3ca',
      grout: '#d8c7a6',
      trim: '#d27c54',
      counter: '#c88c58',
      counterHi: '#e0ab74',
      stoveTop: '#4e525c',
      stoveBody: '#e8dcc6',
      stoveShade: '#c7b89c',
      floorA: '#c9a67a',
      floorB: '#b38d62',
      glow: 'rgba(255,232,160,0.16)',
      windowFrame: '#8c5a38',
      night: false,
    },
    { // 1: Cozy Afternoon
      name: 'afternoon',
      sky: ['#e89064', '#f4b474', '#ffd898', '#fff0c4'],
      wall: '#f0dcc2',
      tileA: '#f2e0c4',
      tileB: '#e6cfac',
      grout: '#cfa982',
      trim: '#b85a44',
      counter: '#b67446',
      counterHi: '#d4925c',
      stoveTop: '#444650',
      stoveBody: '#dfc9b0',
      stoveShade: '#bda388',
      floorA: '#b88b62',
      floorB: '#9e734e',
      glow: 'rgba(255,196,120,0.18)',
      windowFrame: '#6e3e28',
      night: false,
    },
    { // 2: Warm Evening
      name: 'evening',
      sky: ['#1b1f3b', '#2b325c', '#454878', '#785a7c'],
      wall: '#3d3038',
      tileA: '#4e3c42',
      tileB: '#44333a',
      grout: '#2b2026',
      trim: '#b86842',
      counter: '#7a4a34',
      counterHi: '#9c6244',
      stoveTop: '#2f323c',
      stoveBody: '#6e5c54',
      stoveShade: '#4f403a',
      floorA: '#543c32',
      floorB: '#422e26',
      glow: 'rgba(255,168,84,0.22)',
      windowFrame: '#2a1c18',
      night: true,
    },
  ];

  function bgKitchen(ch, moodIdx, stoveTop, shelfY, rackY, floorY) {
    return once('chefBg_' + ch + '_' + moodIdx, () => tile(RW, ch, (P) => {
      const M0 = MOODS[moodIdx];
      // Upper wall & backsplash
      P.r(0, 0, RW, stoveTop, M0.wall);
      const tStart = shelfY + 6;
      for (let yy = tStart; yy < stoveTop; yy += 8) {
        const off = ((yy - tStart) / 8) % 2 === 0 ? 0 : 6;
        for (let xx = -6; xx < RW; xx += 12) {
          const bx = xx + off;
          const h = PX.hash(bx, yy, 13 + moodIdx * 7);
          P.r(bx, yy, 11, 7, h > 0.5 ? M0.tileA : M0.tileB);
          P.hl(bx, yy, 11, M0.grout);
          P.vl(bx, yy, 7, M0.grout);
          if (h > 0.82) P.p(bx + 2, yy + 2, M0.night ? '#6a5258' : '#ffffff');
        }
      }
      // Subtle top shadow strip under HUD
      P.r(0, 0, RW, 56, M0.night ? '#261d24' : '#e6d6bc');
      P.r(0, 56, RW, 3, M0.trim);

      // Side kitchen window (left side, clearly visible in snapY 130..250)
      const wx = 12, wy = rackY + 18, ww = 38, wh = 44;
      P.r(wx - 2, wy - 2, ww + 4, wh + 4, '#2f1e18');
      P.r(wx - 1, wy - 1, ww + 2, wh + 2, M0.windowFrame);
      for (let i = 0; i < M0.sky.length; i++) {
        const y0 = wy + Math.floor(i * wh / M0.sky.length);
        const y1 = wy + Math.floor((i + 1) * wh / M0.sky.length);
        P.r(wx, y0, ww, Math.max(1, y1 - y0), M0.sky[i]);
      }
      // Window details
      if (M0.night) {
        P.circ(wx + 28, wy + 12, 5, '#ffe89e');
        P.circ(wx + 30, wy + 11, 4, M0.sky[0]);
        for (let i = 0; i < 8; i++) {
          const sx = wx + 3 + Math.floor(PX.hash(i, 1, 55) * (ww - 6));
          const sy = wy + 3 + Math.floor(PX.hash(i, 2, 55) * (wh - 12));
          P.p(sx, sy, i % 3 === 0 ? '#ffffff' : '#d8e0ff');
        }
      } else if (moodIdx === 0) {
        P.circ(wx + 29, wy + 11, 5, '#fff4a8');
        P.r(wx + 5, wy + 18, 12, 4, '#ffffff');
        P.r(wx + 8, wy + 16, 6, 3, '#ffffff');
      } else {
        P.circ(wx + 24, wy + 22, 6, '#ffe082');
        P.r(wx + 4, wy + 14, 14, 3, '#ffebd2');
      }
      // Window mullions & sill
      P.r(wx + Math.floor(ww / 2) - 1, wy, 2, wh, M0.windowFrame);
      P.r(wx, wy + Math.floor(wh / 2), ww, 2, M0.windowFrame);
      P.r(wx - 3, wy + wh + 1, ww + 6, 3, M0.counterHi);
      P.hl(wx - 3, wy + wh + 4, ww + 6, '#2f1e18');
      // Tiny potted herb on sill
      P.r(wx + 6, wy + wh - 5, 6, 5, '#b85c38');
      P.r(wx + 5, wy + wh - 6, 8, 2, '#d47448');
      P.p(wx + 7, wy + wh - 8, '#58a848');
      P.p(wx + 9, wy + wh - 9, '#72c458');
      P.p(wx + 11, wy + wh - 8, '#4a8e3c');

      // Right mini window / wall clock above plate
      const cx = 156, cy = rackY + 34;
      P.circ(cx, cy, 9, '#2f1e18');
      P.circ(cx, cy, 8, '#b88448');
      P.circ(cx, cy, 6, '#f6f0de');
      P.p(cx, cy - 4, '#3b2433'); P.p(cx + 4, cy, '#3b2433'); P.p(cx, cy + 4, '#3b2433'); P.p(cx - 4, cy, '#3b2433');
      P.vl(cx, cy - 3, 4, '#3b2433');
      P.hl(cx, cy, 3, '#c84838');

      // Wooden wall shelf (y >= 62 safe clearance)
      P.r(6, shelfY, RW - 12, 4, '#2f1e18');
      P.r(7, shelfY, RW - 14, 2, M0.counterHi);
      P.r(7, shelfY + 2, RW - 14, 2, M0.counter);
      // Shelf brackets
      P.r(18, shelfY + 4, 3, 5, '#4c3224');
      P.r(RW - 21, shelfY + 4, 3, 5, '#4c3224');
      // Spice jars, sugar bowl, honey pot
      const jars = [
        [26, '#e87848', '#f6f0de'],
        [36, '#6ca854', '#f6f0de'],
        [46, '#d8a838', '#ffe484'],
      ];
      for (let i = 0; i < jars.length; i++) {
        const [jx, jc, cap] = jars[i];
        P.r(jx, shelfY - 9, 7, 9, '#2f1e18');
        P.r(jx + 1, shelfY - 7, 5, 6, jc);
        P.r(jx + 1, shelfY - 10, 5, 2, cap);
      }
      // Honey pot
      P.r(114, shelfY - 8, 9, 8, '#2f1e18');
      P.r(115, shelfY - 7, 7, 6, '#e8a828');
      P.r(115, shelfY - 5, 7, 2, '#f8cc48');
      P.r(116, shelfY - 9, 5, 2, '#b84838');
      // Flour tin
      P.r(128, shelfY - 11, 10, 11, '#2f1e18');
      P.r(129, shelfY - 10, 8, 9, '#ede6d2');
      P.r(130, shelfY - 7, 6, 3, '#6898c0');
      P.r(128, shelfY - 12, 10, 2, '#c86444');

      // Hanging brass rail & copper pans
      P.r(58, rackY, 82, 2, '#2f1e18');
      P.r(59, rackY, 80, 1, '#d4a654');
      const pans = [
        [72, 14, 14],
        [98, 11, 11],
        [124, 16, 12],
      ];
      for (let i = 0; i < pans.length; i++) {
        const [px, pw, ph] = pans[i];
        // Hook + handle
        P.vl(px, rackY + 1, 7, '#2f1e18');
        P.vl(px - 1, rackY + 2, 5, '#d4a654');
        P.r(px - 1, rackY + 6, 3, 6, '#2f1e18');
        P.p(px, rackY + 7, '#c87248');
        // Pan body
        const r = Math.floor(pw / 2);
        P.circ(px, rackY + 12 + Math.floor(ph / 2), r + 1, '#2f1e18');
        P.circ(px, rackY + 12 + Math.floor(ph / 2), r, '#b85c34');
        P.circ(px - 1, rackY + 11 + Math.floor(ph / 2), Math.max(2, r - 2), '#dc804c');
        P.p(px - 2, rackY + 10 + Math.floor(ph / 2), '#f2aa74');
      }

      // Countertop ledge
      P.r(0, stoveTop, RW, 5, '#2f1e18');
      P.r(0, stoveTop + 1, RW, 2, M0.counterHi);
      P.r(0, stoveTop + 3, RW, 2, M0.counter);

      // Gas stove cooktop deck
      P.r(STOVE_L - 2, stoveTop, STOVE_W + 4, 8, '#202228');
      P.r(STOVE_L, stoveTop + 1, STOVE_W, 5, M0.stoveTop);
      P.hl(STOVE_L, stoveTop + 1, STOVE_W, '#727886');

      // Stove body & oven panel
      P.r(STOVE_L - 2, stoveTop + 6, STOVE_W + 4, floorY - stoveTop - 6, '#2f1e18');
      P.r(STOVE_L, stoveTop + 7, STOVE_W, floorY - stoveTop - 8, M0.stoveBody);
      P.r(STOVE_L, stoveTop + 7, STOVE_W, 3, M0.stoveShade);
      // Rotary gas knobs
      for (let i = 0; i < 4; i++) {
        const kx = STOVE_L + 16 + i * 28;
        const ky = stoveTop + 15;
        P.circ(kx, ky, 4, '#2f1e18');
        P.circ(kx, ky, 3, '#4c4844');
        P.vl(kx, ky - 2, 2, '#f0e6d0');
      }
      // Oven door
      const odY = stoveTop + 23;
      const odH = Math.max(12, floorY - odY - 5);
      P.r(STOVE_L + 10, odY, STOVE_W - 20, odH, '#2f1e18');
      P.r(STOVE_L + 11, odY + 1, STOVE_W - 22, odH - 2, M0.night ? '#3d302c' : '#cfc2aa');
      P.r(STOVE_L + 14, odY + 4, STOVE_W - 28, Math.max(4, odH - 8), '#262024');
      // Oven warm interior glow
      if (odH > 14) {
        P.r(STOVE_L + 16, odY + 6, STOVE_W - 32, odH - 12, M0.night ? '#4e2c18' : '#3a2c28');
      }
      // Oven handle
      P.r(STOVE_L + 18, odY + 2, STOVE_W - 36, 2, '#d8c8b0');

      // Right cabinet under plate
      P.r(STOVE_R + 2, stoveTop + 5, RW - STOVE_R - 2, floorY - stoveTop - 5, M0.counter);
      P.r(STOVE_R + 4, stoveTop + 8, RW - STOVE_R - 8, Math.max(10, floorY - stoveTop - 13), M0.counterHi);
      P.r(STOVE_R + 6, stoveTop + 10, RW - STOVE_R - 12, Math.max(6, floorY - stoveTop - 17), M0.counter);
      P.p(STOVE_R + 8, stoveTop + 15, '#d4a654');

      // Left cabinet edge
      P.r(0, stoveTop + 5, STOVE_L - 2, floorY - stoveTop - 5, M0.counter);

      // Ceramic serving plate on right counter
      const py = stoveTop;
      P.r(PLATE_X - 15, py - 2, 30, 4, '#2f1e18');
      P.r(PLATE_X - 14, py - 2, 28, 3, '#f6f2e8');
      P.hl(PLATE_X - 12, py - 2, 24, '#ffffff');
      P.hl(PLATE_X - 11, py + 1, 22, '#c8c0b4');

      // Checkered kitchen floor down to ch
      for (let yy = floorY; yy < ch; yy += 10) {
        const row = Math.floor((yy - floorY) / 10);
        for (let xx = 0; xx < RW; xx += 12) {
          const col = Math.floor(xx / 12);
          P.r(xx, yy, 12, 10, (row + col) % 2 === 0 ? M0.floorA : M0.floorB);
        }
      }
      P.hl(0, floorY, RW, '#2f1e18');

      // Subtle trim border on backsplash
      P.r(0, stoveTop - 2, RW, 2, M0.trim);
    }));
  }

  // Pancake doneness color ramp: cream -> pale yellow -> warm golden -> amber -> dark brown -> charred black
  function cakePalette(d) {
    if (d < 0.25) return { body: '#f5e4bc', top: '#fff2d2', shade: '#e0c694', edge: '#8a6842' };
    if (d < 0.50) return { body: '#efd08a', top: '#fae4a8', shade: '#d4ae64', edge: '#7a5230' };
    if (d < 0.55) return { body: '#e8b65c', top: '#f4ce7c', shade: '#c8923c', edge: '#6a4024' };
    if (d < 0.85) return { body: '#d88c2c', top: '#f0b24c', shade: '#a8601c', edge: '#4e2c18' };
    if (d < 0.94) return { body: '#a4541c', top: '#c46c28', shade: '#743414', edge: '#341c12' };
    return { body: '#4a3228', top: '#624234', shade: '#2c1c18', edge: '#180f0c' };
  }

  function drawTopping(P, kind, x, y) {
    x = Math.round(x); y = Math.round(y);
    if (kind === 'butter') {
      P.r(x - 3, y - 3, 6, 4, '#2f1e18');
      P.r(x - 2, y - 2, 4, 2, '#ffe868');
      P.hl(x - 2, y - 2, 4, '#fff8b8');
      P.p(x + 2, y, '#f4d040');
    } else if (kind === 'berry') {
      P.r(x - 3, y - 4, 6, 5, '#2f1e18');
      P.r(x - 2, y - 3, 4, 3, '#e83848');
      P.r(x - 1, y - 4, 2, 1, '#58b848');
      P.p(x - 1, y - 2, '#ff98a4');
      P.p(x + 1, y - 1, '#ffd8a8');
    } else if (kind === 'honey') {
      P.r(x - 1, y - 5, 2, 6, '#2f1e18');
      P.r(x - 3, y - 3, 6, 2, '#2f1e18');
      P.p(x, y - 4, '#ffe458');
      P.r(x - 2, y - 2, 4, 1, '#ffd028');
      P.p(x, y - 1, '#f4a818');
      P.p(x, y - 2, '#fff8b8');
    }
  }

  function Chef() {
    let x, targetX, facing, cakes, pickups, served, need, flips, burned, dropped;
    let flipCD, spawnT, pickupT, heatSurge, moodIdx, cookRate, goldLo, goldHi, ease;
    let maxCakes, chefSq, panSq, holdLeft, holdRight, ptrDown, ptrStartX, ptrStartY, ptrStartT, ptrMoved;
    let stackToppings, flamePhase;

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const ch = tall ? cv.height : RH;
    const shelfY = tall ? 74 : 66;
    const rackY = shelfY + 14;
    const stoveTop = tall ? ch - 96 : 242;
    const skilletY = stoveTop - 10;
    const floorY = tall ? ch - 36 : 292;
    const flipTopY = rackY + 24;
    const minX = STOVE_L + SKILLET_HW;
    const maxX = STOVE_R - SKILLET_HW;

    function resetVars(L) {
      ease = easeOf('chef');
      moodIdx = Math.floor((L - 1) / 2) % 3;
      need = Math.min(7, 3 + Math.floor(L / 2));
      cookRate = (0.165 + Math.min(0.085, (L - 1) * 0.013)) * (1 - ease * 0.22);
      goldLo = 0.55 - ease * 0.05;
      goldHi = 0.92 + ease * 0.03;
      maxCakes = L >= 3 ? 2 : 1;
      served = 0;
      api.prog(0);
    }

    function spawnCake(dropFromSide) {
      const startX = dropFromSide !== undefined
        ? clamp(dropFromSide, STOVE_L + 22, STOVE_R - 22)
        : clamp(x + rnd(-12, 12), STOVE_L + 24, STOVE_R - 24);
      cakes.push({
        x: startX,
        y: flipTopY + 4,
        vx: (startX < 75 ? 1 : -1) * rnd(8, 22),
        vy: 18,
        air: true,
        onPan: false,
        sideA: 0,
        sideB: 0,
        faceUp: 'A',
        flipT: 0,
        flipping: false,
        topping: null,
        goldNotifiedA: false,
        goldNotifiedB: false,
        sizzleT: 0,
        smokeT: 0,
        graceT: 0.75,
        dropIn: true,
      });
    }

    function spawnPickup() {
      const kinds = ['butter', 'berry', 'honey'];
      const kind = pick(kinds);
      const fromLeft = M.rng() < 0.5;
      pickups.push({
        kind,
        x: fromLeft ? STOVE_L - 6 : STOVE_R + 6,
        y: Math.round(rnd(flipTopY + 12, skilletY - 46)),
        vx: (fromLeft ? 1 : -1) * rnd(20, 34),
        phase: rnd(0, 6.28),
      });
    }

    function triggerFlip() {
      if (flipCD > 0) return false;
      // Pick the first pancake sitting on the skillet
      let target = null;
      for (let i = 0; i < cakes.length; i++) {
        const c = cakes[i];
        if (!c.air && c.onPan) { target = c; break; }
      }
      if (!target) return false;
      flipCD = FLIP_CD;
      target.air = true;
      target.onPan = false;
      target.vy = FLIP_VY;
      // Slight gentle drift back toward center if near edge so it stays playable
      const edgeBias = (75 - target.x) * 0.35;
      target.vx = clamp(rnd(-14, 14) + edgeBias, -38, 38);
      target.flipping = true;
      target.flipT = 0;
      target.faceUp = target.faceUp === 'A' ? 'B' : 'A';
      target.graceT = 0;
      flips++;
      gSquish(panSq, 1.18, 0.82);
      gSquish(chefSq, 0.90, 1.14);
      api.dust(target.x, skilletY - 2, '#f6ebd2', 3);
      snd('whoosh');
      return true;
    }

    function serveCake(c) {
      served++;
      stackToppings.push(c.topping || null);
      if (stackToppings.length > 7) stackToppings.shift();
      const topY = stoveTop - 4 - stackToppings.length * 3;
      gSquish(chefSq, 1.16, 0.84);
      gSquish(panSq, 1.12, 0.88);
      api.hitStop(0.032);
      api.shake(1.8);
      api.kick(0, 1.5);
      api.stars(PLATE_X, topY, '#ffe066', 6);
      api.ring(PLATE_X, topY, 3, 18, '#ffd23a', 0.32, 0.4);
      api.popnum(PLATE_X, topY - 6, c.topping ? '+1★' : '+1', '#ffe066', 0.58);
      if (c.topping) {
        api.bonus(1, PLATE_X, topY - 10);
        snd('happy');
      } else {
        snd('coin');
      }
      api.prog(served / need);
      if (served >= need) {
        api.levelUp();
      }
    }

    function burnCake(c) {
      burned++;
      api.dust(c.x, skilletY - 2, '#3c3230', 7);
      api.stars(c.x, skilletY - 6, '#ff6838', 4);
      api.hitStop(0.045);
      api.shake(3.4);
      api.kick(0, 2.2);
      flt(c.x, skilletY - 18, 'Подгорел!');
      snd('crack');
      api.hurt();
    }

    function splatCake(c) {
      dropped++;
      api.dust(c.x, floorY - 2, '#f0d8a8', 6);
      api.shake(3.0);
      api.kick(0, 2.5);
      flt(c.x, floorY - 18, 'Шлёп!');
      snd('hit');
      api.hurt();
    }

    const g = {
      snapY: 130,
      cheepsAnchor() {
        return { x: Math.round(STOVE_L + STOVE_W / 2), y: Math.round(stoveTop + 2) };
      },
      cheepsApply(ev) {
        heatSurge = 2.2;
        const ax = Math.round(STOVE_L + STOVE_W / 2);
        const ay = Math.round(stoveTop + 1);
        api.stars(ax, ay, '#ff9838', 6);
        api.ring(ax, ay, 4, 24, '#ff7828', 0.4, 0.5);
        snd('whoosh');
        return { pawTarget: { x: ax, y: ay } };
      },
      init(L) {
        x = Math.round((STOVE_L + STOVE_R) / 2);
        targetX = x;
        facing = 1;
        cakes = [];
        pickups = [];
        stackToppings = [];
        flips = 0;
        burned = 0;
        dropped = 0;
        flipCD = 0;
        spawnT = 0.2;
        pickupT = 1.4;
        heatSurge = 0;
        flamePhase = 0;
        holdLeft = false;
        holdRight = false;
        ptrDown = false;
        ptrMoved = false;
        chefSq = mkSpring();
        panSq = mkSpring();
        resetVars(L);
        spawnCake(x);
      },
      onLevel(L) {
        resetVars(L);
        pickups = [];
        stackToppings = [];
        cakes = [];
        spawnT = 0.35;
        flt(75, flipTopY + 26, 'Новый уровень!');
        snd('level');
      },
      demo() {
        x = 76;
        targetX = 76;
        served = 3;
        stackToppings = ['butter', null, 'berry'];
        cakes = [{
          x: 78,
          y: 168,
          vx: 0,
          vy: -20,
          air: true,
          onPan: false,
          sideA: 0.72,
          sideB: 0.38,
          faceUp: 'A',
          flipT: 0.45,
          flipping: true,
          topping: null,
          goldNotifiedA: true,
          goldNotifiedB: false,
          sizzleT: 0,
          smokeT: 0,
          graceT: 0,
          dropIn: false,
        }];
        pickups = [
          { kind: 'berry', x: 54, y: 158, vx: 0, phase: 0 },
          { kind: 'butter', x: 108, y: 166, vx: 0, phase: 1.5 },
        ];
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        flamePhase += dt * (heatSurge > 0 ? 18 : 9);
        if (flipCD > 0) flipCD = Math.max(0, flipCD - dt);
        if (heatSurge > 0) heatSurge = Math.max(0, heatSurge - dt);

        gSpring(chefSq, 1, 1, 0, dt);
        gSpring(panSq, 1, 1, 0, dt);

        // Keyboard direct move
        if (holdLeft && !holdRight) {
          targetX = clamp(targetX - 150 * dt, minX, maxX);
          facing = -1;
        } else if (holdRight && !holdLeft) {
          targetX = clamp(targetX + 150 * dt, minX, maxX);
          facing = 1;
        }

        // Snappy direct X tracking (zero slippery ice)
        const dx = targetX - x;
        if (Math.abs(dx) > 0.8) facing = dx > 0 ? 1 : -1;
        x = clamp(x + dx * Math.min(1, 28 * dt), minX, maxX);

        // Spawn logic (L3+ staggered 2nd pancake)
        if (!api.over_ && !M.quiet && cakes.length < maxCakes) {
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnCake();
            spawnT = maxCakes >= 2 ? 2.1 : 0.65;
          }
        }

        // Floating topping pickups
        if (!M.quiet) {
          pickupT -= dt;
          if (pickupT <= 0 && pickups.length < 2) {
            spawnPickup();
            pickupT = rnd(3.2, 5.2);
          }
        }
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.phase += dt * 4.5;
          if (!M.quiet) p.x += p.vx * dt;
          if (p.x < STOVE_L - 14 || p.x > STOVE_R + 14) {
            pickups.splice(i, 1);
          }
        }

        // Fixed sub-steps for crisp framerate-independent physics
        const rateMult = heatSurge > 0 ? 1.35 : 1;
        let rem = dt;
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          for (let i = cakes.length - 1; i >= 0; i--) {
            const c = cakes[i];
            if (c.graceT > 0) c.graceT = Math.max(0, c.graceT - h);

            if (c.air) {
              c.vy += GRAVITY * h;
              c.x += c.vx * h;
              c.y += c.vy * h;
              if (c.flipping) {
                c.flipT += h * 2.35;
                if (c.flipT >= 1) { c.flipT = 0; c.flipping = false; }
              }

              // Bounce gently off side walls
              if (c.x < STOVE_L + CAKE_HW) { c.x = STOVE_L + CAKE_HW; c.vx = Math.abs(c.vx) * 0.7; }
              if (c.x > STOVE_R - CAKE_HW) { c.x = STOVE_R - CAKE_HW; c.vx = -Math.abs(c.vx) * 0.7; }

              // Check pickup collision while airborne
              if (!M.quiet) {
                for (let j = pickups.length - 1; j >= 0; j--) {
                  const p = pickups[j];
                  const py = p.y + Math.sin(p.phase) * 3;
                  if (Math.abs(c.x - p.x) <= CAKE_HW + 5 && Math.abs(c.y - py) <= 8) {
                    c.topping = p.kind;
                    api.stars(p.x, py, p.kind === 'berry' ? '#ff6478' : '#ffe458', 5);
                    api.popnum(p.x, py - 6, '★', '#ffe458', 0.45);
                    snd('star');
                    pickups.splice(j, 1);
                  }
                }
              }

              // Check skillet catch (when falling down)
              const prevY = c.y - c.vy * h;
              if (c.vy > 0 && prevY <= skilletY + 3 && c.y >= skilletY - 1) {
                if (Math.abs(c.x - x) <= SKILLET_HW + 5) {
                  c.y = skilletY - 1;
                  c.vy = 0;
                  c.vx = 0;
                  c.air = false;
                  c.onPan = true;
                  c.flipping = false;
                  c.flipT = 0;
                  c.dropIn = false;
                  gSquish(panSq, 1.15, 0.85);
                  gSquish(chefSq, 1.08, 0.92);
                  api.dust(c.x, skilletY - 1, '#f4e4bc', 3);

                  // Serve if BOTH sides are golden!
                  if (c.sideA >= goldLo && c.sideA <= goldHi && c.sideB >= goldLo && c.sideB <= goldHi) {
                    cakes.splice(i, 1);
                    serveCake(c);
                    continue;
                  } else {
                    snd('pop');
                  }
                }
              }

              // Dropped onto floor
              if (c.y >= floorY) {
                cakes.splice(i, 1);
                if (!M.quiet) splatCake(c);
                continue;
              }
            } else {
              // Resting & sizzling on the skillet
              c.x = clamp(x + (c.x - x) * 0.85, x - 6, x + 6);
              c.y = skilletY - 1;
              const downKey = c.faceUp === 'A' ? 'sideB' : 'sideA';
              if (c.graceT <= 0 && !M.quiet) {
                c[downKey] += cookRate * rateMult * h;
              }

              // Notify golden window once per side
              if (c.sideA >= goldLo && !c.goldNotifiedA) {
                c.goldNotifiedA = true;
                api.stars(c.x, c.y - 4, '#ffe458', 3);
                snd('boop');
              }
              if (c.sideB >= goldLo && !c.goldNotifiedB) {
                c.goldNotifiedB = true;
                api.stars(c.x, c.y - 4, '#ffe458', 3);
                snd('boop');
              }

              // Tiny steam / sizzle / warning smoke
              c.sizzleT += h;
              if (c.sizzleT >= (heatSurge > 0 ? 0.14 : 0.24)) {
                c.sizzleT = 0;
                const d = c[downKey];
                const col = d >= 0.90 ? '#524440' : d >= goldLo ? '#ffe898' : '#fff8ec';
                fx.spawn('crumb', c.x + rnd(-7, 7), skilletY - 3, {
                  c: col,
                  sz: d >= 0.90 ? 2 : 1,
                  vx: rnd(-6, 6),
                  vy: rnd(-24, -12),
                  g: -10,
                  life: 0.42,
                });
              }

              // Check burn!
              if (!M.quiet && (c.sideA >= 1.0 || c.sideB >= 1.0)) {
                cakes.splice(i, 1);
                burnCake(c);
                continue;
              }
            }
          }
        }
      },
      render(ctx, P) {
        const M0 = MOODS[moodIdx];
        // Cached cozy kitchen background
        ctx.drawImage(bgKitchen(ch, moodIdx, stoveTop, shelfY, rackY, floorY), 0, 0);

        // Soft warm ambient glow behind stove
        if (M0.night || heatSurge > 0) {
          ctx.fillStyle = heatSurge > 0 ? 'rgba(255,140,48,0.18)' : M0.glow;
          ctx.fillRect(STOVE_L, stoveTop - 36, STOVE_W, 42);
        }

        // Flickering gas burner flames beneath skillet
        const bx = Math.round(x);
        const by = stoveTop;
        const surge = heatSurge > 0;
        const fCount = 5;
        for (let i = 0; i < fCount; i++) {
          const fx0 = bx - 12 + i * 6;
          const flick = Math.floor((Math.sin(flamePhase + i * 1.9) + 1) * (surge ? 2.6 : 1.4));
          const fh = (surge ? 5 : 3) + flick;
          P.r(fx0 - 1, by - fh + 1, 3, fh, surge ? '#ff6a1a' : '#2890f0');
          P.r(fx0, by - Math.max(2, fh - 2), 1, Math.max(1, fh - 2), surge ? '#ffe058' : '#a8e8ff');
        }

        // Cast-iron grates across cooktop
        for (let gx = STOVE_L + 8; gx < STOVE_R - 4; gx += 16) {
          P.r(gx, stoveTop - 1, 10, 2, '#1e1e24');
          P.hl(gx + 1, stoveTop - 1, 8, '#3d3f4a');
        }

        // Served golden pancake stack on right ceramic plate
        for (let i = 0; i < stackToppings.length; i++) {
          const sy = stoveTop - 5 - i * 3;
          P.r(PLATE_X - 10, sy, 20, 3, '#4e2c18');
          P.r(PLATE_X - 9, sy, 18, 2, '#d88c2c');
          P.hl(PLATE_X - 8, sy, 16, '#f4ba54');
          if (i === stackToppings.length - 1 && stackToppings[i]) {
            drawTopping(P, stackToppings[i], PLATE_X, sy);
          }
        }

        // Chef Abibyan standing behind the range (squashing on catch/toss!)
        const isAir = cakes.length > 0 && cakes[0].air;
        const mPos = mp(0.55, {
          pose: isAir ? 'up' : 'idle',
          mouth: heatSurge > 0 ? 'o' : (isAir ? 'grin' : 'smile'),
          tailMood: heatSurge > 0 ? 'panic' : (isAir ? 'happy' : 'idle'),
        });
        ctx.save();
        if (facing < 0) {
          ctx.translate(bx, 0);
          ctx.scale(-1, 1);
          ctx.translate(-bx, 0);
        }
        drawM(ctx, mPos, bx, stoveTop + 8, chefSq);
        ctx.restore();

        // Tiny white pixel chef hat perched neatly above Abibyan
        const hatX = bx;
        const hatY = stoveTop - 36;
        P.r(hatX - 6, hatY - 2, 12, 4, '#2f1e18');
        P.r(hatX - 5, hatY - 1, 10, 2, '#f6f4ec');
        P.r(hatX - 7, hatY - 7, 14, 5, '#2f1e18');
        P.r(hatX - 6, hatY - 6, 12, 4, '#ffffff');
        P.r(hatX - 4, hatY - 8, 8, 2, '#ffffff');

        // Floating pickups (butter, strawberry, honey star)
        for (let i = 0; i < pickups.length; i++) {
          const p = pickups[i];
          const py = Math.round(p.y + Math.sin(p.phase) * 3);
          // Soft subtle shimmer backing
          P.p(Math.round(p.x) - 5, py - 5, '#fff6b8');
          drawTopping(P, p.kind, p.x, py);
        }

        // Cast-iron skillet (drawn in front of chef)
        const panW = Math.round(SKILLET_HW * 2 * (panSq.sx > 1.05 ? 1.06 : 1));
        const px0 = Math.round(bx - panW / 2);
        const py0 = Math.round(skilletY);
        // Handle extending opposite facing direction
        const hSide = facing >= 0 ? 1 : -1;
        P.r(hSide > 0 ? px0 + panW - 1 : px0 - 11, py0 + 1, 12, 3, '#1e1a1c');
        P.hl(hSide > 0 ? px0 + panW : px0 - 10, py0 + 1, 10, '#6a4834');
        // Pan rim & heavy base
        P.r(px0 - 1, py0, panW + 2, 5, '#141216');
        P.r(px0, py0 + 1, panW, 3, '#2d2c34');
        P.hl(px0 + 1, py0, panW - 2, '#626270');
        P.hl(px0 + 2, py0 + 4, panW - 4, '#141216');

        // Pancakes
        for (let i = 0; i < cakes.length; i++) {
          const c = cakes[i];
          const cx = Math.round(c.x);
          const cy = Math.round(c.y);
          const topSide = c.faceUp === 'A' ? c.sideA : c.sideB;
          const botSide = c.faceUp === 'A' ? c.sideB : c.sideA;
          const palTop = cakePalette(topSide);
          const palBot = cakePalette(botSide);
          // Integer-pixel flip animation (no .rotate, no fractional .scale!)
          let th = 4;
          if (c.flipping) {
            const s = Math.abs(Math.cos(c.flipT * Math.PI));
            th = Math.max(2, Math.round(2 + s * 4));
          }
          const hw = CAKE_HW;
          P.r(cx - hw - 1, cy - th + 1, hw * 2 + 2, th + 1, palTop.edge);
          P.r(cx - hw, cy - th + 1, hw * 2, Math.max(1, th - 1), palTop.top);
          P.r(cx - hw, cy, hw * 2, 1, palBot.shade);
          P.hl(cx - hw + 2, cy - th + 1, hw * 2 - 4, palTop.body);

          // Tiny golden indicator sparkle on pancake when ready!
          if (topSide >= goldLo && topSide <= goldHi && ((Math.floor(M.gT * 6) + i) % 2 === 0)) {
            P.p(cx - hw + 3, cy - th - 1, '#fff6b0');
            P.p(cx + hw - 3, cy - th, '#ffe058');
          }
          // Diegetic bottom-side doneness rim pips (so player knows when to flip!)
          const dBarW = Math.round(clamp(botSide, 0, 1) * (hw * 2 - 2));
          if (dBarW > 0 && !c.air) {
            const dCol = botSide >= 0.90 ? '#ff4a28' : botSide >= goldLo ? '#ffd23a' : '#f4e098';
            P.r(cx - hw + 1, skilletY + 5, dBarW, 1, dCol);
          }
          if (c.topping) {
            drawTopping(P, c.topping, cx, cy - th);
          }
        }
      },
      down(px, py) {
        ptrDown = true;
        ptrStartX = px;
        ptrStartY = py;
        ptrStartT = M.gT;
        ptrMoved = false;
        targetX = clamp(px, minX, maxX);
      },
      move(px, py) {
        if (!ptrDown) return;
        targetX = clamp(px, minX, maxX);
        if (Math.abs(px - ptrStartX) > 10) ptrMoved = true;
        // Quick swipe up tosses the pancake
        if (py - ptrStartY < -18) {
          triggerFlip();
          ptrStartY = py;
          ptrMoved = true;
        }
      },
      up(px, py) {
        if (!ptrDown) return;
        const dtTap = M.gT - ptrStartT;
        if (!ptrMoved && dtTap < 0.28) {
          triggerFlip();
        }
        ptrDown = false;
      },
      secondTap() {
        triggerFlip();
      },
      key(k, d) {
        if (k === 'ArrowLeft' || k === 'KeyA') holdLeft = d;
        if (k === 'ArrowRight' || k === 'KeyD') holdRight = d;
        if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) {
          triggerFlip();
        }
      },
      st: () => ({
        x: Math.round(x),
        served,
        need,
        cakes: cakes.length,
        heatSurge: +heatSurge.toFixed(2),
        flips,
        burned,
        dropped,
      }),
    };
    return g;
  }

  return Chef;
});
