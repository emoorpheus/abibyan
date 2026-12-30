'use strict';
MINI.register('sling', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, laterSfx, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, pxText, api } = M;

  const WALL_L = 6, WALL_R = RW - 6;
  const SLING_X = 90;
  const FORK_L = SLING_X - 9, FORK_R = SLING_X + 9;
  const GRAVITY = 285;
  const MAX_PULL = 42;
  const MIN_PULL = 10;
  const SPEED_SCALE = 8.4;
  const COCO_R = 4;
  const TREMOR_DELAY = 2.2;

  const SL_SKIES = [
    ['#2a7ed0', '#48a2e6', '#72c4f4', '#a4defa', '#ccf2fc', '#fff0c8'], // Lagoon Pier
    ['#2c6858', '#48886e', '#72a880', '#a4c890', '#cde0a4', '#f0f0c8'], // Bamboo Grove
    ['#2a183c', '#582856', '#983c54', '#d46244', '#f29448', '#fcd074'], // Volcano Dusk
  ];

  function bgSling(ch = RH, biome = 0) {
    return once('bgSling_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      const b = biome % 3;
      mgSkyBand(P, 0, ch, SL_SKIES[b]);
      if (b === 0) {
        // Lagoon Pier: distant volcano island, clouds, turquoise sea horizon
        for (let k = 0; k < 3; k++) {
          ROOMS.cloud(P, 16 + k * 56, 52 + (k % 2) * 24, 0.56 + (k % 2) * 0.12);
        }
        const horY = ch - 78;
        // Distant misty island
        for (let x = 22; x < 76; x++) {
          const d = Math.abs(x - 49);
          const h = Math.max(0, 18 - Math.floor(d * 0.65));
          if (h > 0) P.r(x, horY - h, 1, h, d < 8 ? '#6a9ab8' : '#588aa8');
        }
        for (let x = 112; x < 166; x++) {
          const d = Math.abs(x - 138);
          const h = Math.max(0, 24 - Math.floor(d * 0.85));
          if (h > 0) P.r(x, horY - h, 1, h, d < 6 ? '#76a6c0' : '#5684a4');
        }
        // Sea bands
        P.r(0, horY, RW, 20, '#2c92b8');
        P.hl(0, horY, RW, '#6ad2e8');
        P.r(0, horY + 18, RW, 26, '#1f749c');
        for (let x = 8; x < RW; x += 22) {
          P.hl(x, horY + 6 + (x % 3) * 4, 8, '#8ae2f2');
          P.hl(x + 9, horY + 24 + (x % 2) * 5, 10, '#44a8cc');
        }
        // Distant palm silhouettes on right island
        P.vl(152, horY - 22, 16, '#2d5c50');
        P.hl(146, horY - 23, 6, '#3c7a62');
        P.hl(153, horY - 24, 6, '#3c7a62');
        P.hl(148, horY - 21, 10, '#2d5c50');
      } else if (b === 1) {
        // Bamboo Grove: layered misty bamboo silhouettes & canopy leaves
        for (let i = 0; i < 14; i++) {
          const bx = Math.floor(PX.hash(i, 1, 71) * RW);
          const bw = 2 + (i % 3);
          const col = i % 3 === 0 ? '#5c8c6e' : i % 3 === 1 ? '#447056' : '#325642';
          P.r(bx, 0, bw, ch - 40, col);
          for (let y = 14; y < ch - 44; y += 22 + (i % 4) * 4) {
            P.hl(bx, y, bw, '#78aa84');
            if ((i + y) % 5 === 0) {
              P.hl(bx + bw, y - 2, 4, '#6aa068');
              P.p(bx + bw + 4, y - 3, '#8ec27a');
            }
          }
        }
        // Canopy top fringe
        for (let x = 0; x < RW; x += 12) {
          const lh = 10 + Math.floor(PX.hash(x, 3, 71) * 14);
          P.r(x, 0, 14, lh, '#1e3c2e');
          P.r(x + 2, lh, 10, 4, '#2c543e');
        }
      } else {
        // Volcano Dusk: stars, glowing volcano cone, lava fissure, basalt sea
        for (let k = 0; k < 26; k++) {
          const sx = Math.floor(PX.hash(k, 1, 93) * RW);
          const sy = 14 + Math.floor(PX.hash(k, 2, 93) * Math.max(70, ch - 180));
          P.p(sx, sy, k % 4 === 0 ? '#fff6d0' : '#f4b8c8');
        }
        const horY = ch - 78;
        // Volcano silhouette
        for (let x = 34; x < 148; x++) {
          const d = Math.abs(x - 91);
          const h = Math.max(0, 62 - Math.floor(d * 1.12));
          if (h > 0) {
            const topY = horY - h;
            P.r(x, topY, 1, h, d < 12 ? '#442238' : '#2e1628');
            if (d < 8 && h >= 54) P.r(x, topY, 1, 3, '#ff7832');
          }
        }
        // Crater glow
        P.r(82, horY - 56, 18, 3, '#ff9c38');
        P.r(85, horY - 58, 12, 2, '#ffe066');
        // Dark volcanic water with sunset reflection
        P.r(0, horY, RW, 44, '#26142a');
        P.hl(0, horY, RW, '#f27848');
        for (let r = 0; r < 6; r++) {
          const rw = 42 - r * 5;
          P.hl(91 - Math.floor(rw / 2), horY + 4 + r * 5, rw, r < 2 ? '#ffc85c' : '#e46840');
        }
      }
      // Subtle lower horizon haze
      P.r(0, ch - 46, RW, 46, b === 2 ? '#221420' : b === 1 ? '#2a4228' : '#5e4028');
    }));
  }

  function deckTile(biome = 0) {
    return once('slingDeck_' + biome, () => tile(RW, 48, (P) => {
      const b = biome % 3;
      const top = b === 2 ? '#4c3844' : b === 1 ? '#6a9644' : '#c89250';
      const mid = b === 2 ? '#342430' : b === 1 ? '#4e6e32' : '#9c6834';
      const dark = b === 2 ? '#20141c' : b === 1 ? '#364c22' : '#643e1c';
      const hi = b === 2 ? '#785866' : b === 1 ? '#92c05c' : '#e6b874';
      P.r(0, 0, RW, 48, dark);
      P.r(0, 2, RW, 46, mid);
      P.r(0, 0, RW, 5, top);
      P.hl(0, 0, RW, '#2a1a1c');
      P.hl(0, 1, RW, hi);
      // Planks / mossy stones
      if (b === 0) {
        for (let x = 0; x < RW; x += 18) {
          P.vl(x, 1, 47, dark);
          P.p(x + 2, 3, '#3c2414');
          P.p(x + 15, 3, '#3c2414');
        }
        P.hl(0, 16, RW, dark);
        P.hl(0, 32, RW, dark);
      } else if (b === 1) {
        for (let x = 4; x < RW; x += 14) {
          P.r(x, 1, 4, 2, '#9ed068');
          P.r(x + 2, 8 + (x % 3) * 8, 8, 5, '#5a6a58');
          P.hl(x + 2, 8 + (x % 3) * 8, 8, '#7e8e7a');
        }
      } else {
        for (let x = 0; x < RW; x += 16) {
          P.r(x + 1, 7, 13, 8, '#3d2b38');
          P.hl(x + 2, 7, 11, '#584050');
          P.r(x + 7, 18, 12, 8, '#34222e');
        }
      }
      // Subtle floor lip
      P.hl(0, 5, RW, dark);
    }));
  }

  function drawBambooWall(P, x, ch, flashT) {
    const col = flashT > 0 ? '#d8ff72' : '#588c3c';
    const hi = flashT > 0 ? '#ffffff' : '#8ec45a';
    const sh = flashT > 0 ? '#84d034' : '#325624';
    P.r(x, 0, 6, ch, sh);
    P.r(x + 1, 0, 4, ch, col);
    P.r(x + 1, 0, 1, ch, hi);
    for (let y = 18; y < ch; y += 28) {
      P.hl(x, y, 6, '#263a1c');
      P.hl(x, y + 1, 6, hi);
      // Leaf tuft
      const dir = x < 90 ? 1 : -1;
      const lx = dir > 0 ? x + 6 : x - 3;
      P.r(lx, y - 3, 3, 2, '#4e9638');
      P.p(lx + (dir > 0 ? 3 : -1), y - 4, '#7ecc54');
    }
  }

  function drawWindFlag(P, x, y, wind, t) {
    // Small pole anchored to right bamboo wall
    P.r(x - 1, y, 2, 16, '#3b2433');
    P.p(x, y - 1, '#ffd23a');
    const mag = Math.abs(wind);
    if (mag < 0.08) {
      // Limp cloth hanging down
      P.r(x + 1, y + 1, 3, 6, '#e8483c');
      P.hl(x + 1, y + 2, 3, '#fff0d0');
      return;
    }
    const dir = wind > 0 ? 1 : -1;
    const len = clamp(Math.round(5 + mag * 1.4), 5, 13);
    const wave = Math.sin(t * (6 + mag * 1.8));
    for (let i = 1; i <= len; i++) {
      const fy = y + 1 + Math.round(wave * (i / len) * 2);
      const h = i < len * 0.6 ? 4 : i < len * 0.85 ? 3 : 2;
      const c = (i % 4 < 2) ? '#ff5848' : '#fff4dc';
      P.r(x + dir * i, fy, 1, h, c);
    }
  }

  function drawCoconut(P, x, y, r, hi) {
    x = Math.round(x); y = Math.round(y);
    P.circ(x, y, r, '#3b2433');
    P.circ(x, y, Math.max(1, r - 1), '#7e4e2a');
    P.p(x - 1, y - 1, hi || '#c88c52');
    P.p(x, y - 1, '#a86e3c');
    // Three coconut dots
    P.p(x + 1, y, '#3b2433');
    P.p(x, y + 1, '#3b2433');
  }

  function drawBarrel(P, x, y, warnFlash) {
    x = Math.round(x); y = Math.round(y);
    const out = warnFlash ? '#ffe066' : '#2a1a24';
    P.r(x - 7, y - 7, 14, 14, out);
    P.r(x - 6, y - 6, 12, 12, '#9e6232');
    // Staves
    P.vl(x - 3, y - 6, 12, '#784620');
    P.vl(x + 2, y - 6, 12, '#784620');
    P.vl(x - 5, y - 5, 10, '#c8884c');
    // Iron hoops
    P.hl(x - 6, y - 4, 12, '#4a5464');
    P.hl(x - 6, y + 3, 12, '#4a5464');
    P.p(x - 5, y - 4, '#9aa8bc');
    P.p(x + 4, y - 4, '#9aa8bc');
    // Pirate skull emblem
    P.r(x - 2, y - 2, 4, 3, '#f4ecdc');
    P.p(x - 1, y - 1, '#2a1a24');
    P.p(x + 1, y - 1, '#2a1a24');
    P.r(x - 1, y + 1, 2, 1, '#f4ecdc');
  }

  function drawPinata(P, x, y, t, warnFlash) {
    x = Math.round(x); y = Math.round(y);
    const out = warnFlash ? '#ffe066' : '#2a1a24';
    // Hanging string
    P.vl(x, y - 14, 7, '#f4e6c8');
    // Diamond festive piñata body
    P.r(x - 5, y - 6, 10, 12, out);
    P.r(x - 7, y - 4, 14, 8, out);
    P.r(x - 4, y - 5, 8, 2, '#ff4e7c');
    P.r(x - 6, y - 3, 12, 2, '#ffd23a');
    P.r(x - 6, y - 1, 12, 2, '#3ad89e');
    P.r(x - 4, y + 1, 8, 2, '#58b4ff');
    P.r(x - 4, y + 3, 8, 2, '#ff7840');
    // Center white highlight
    P.p(x - 2, y - 3, '#fff8dc');
    // Fluttering paper tassels
    const sway = Math.round(Math.sin(t * 7 + x * 0.1) * 1);
    P.vl(x - 3 + sway, y + 6, 4, '#ff4e7c');
    P.vl(x + sway, y + 6, 5, '#ffd23a');
    P.vl(x + 3 + sway, y + 6, 4, '#58b4ff');
  }

  function drawGoldBanana(P, x, y, t, warnFlash) {
    x = Math.round(x); y = Math.round(y);
    // Subtle pulsing sparkle aura
    if (Math.floor(t * 6) % 2 === 0 || warnFlash) {
      P.p(x - 7, y - 5, '#fff8c8');
      P.p(x + 7, y + 4, '#fff8c8');
      P.p(x + 6, y - 6, '#ffe066');
    }
    const out = warnFlash ? '#ffffff' : '#4a2e10';
    // Curved golden banana silhouette
    P.r(x - 4, y - 5, 4, 3, out);
    P.r(x - 5, y - 2, 5, 5, out);
    P.r(x - 3, y + 2, 7, 4, out);
    P.r(x + 2, y + 1, 4, 3, out);
    // Golden fill
    P.r(x - 3, y - 4, 2, 2, '#ffe040');
    P.r(x - 4, y - 2, 3, 4, '#ffd020');
    P.r(x - 2, y + 2, 5, 2, '#f8be18');
    P.r(x + 2, y + 2, 3, 1, '#ffd020');
    // Gloss highlight
    P.p(x - 3, y - 3, '#fffad0');
    P.p(x - 3, y - 1, '#fffad0');
    P.p(x - 1, y + 2, '#fff09a');
    // Stem tip
    P.p(x - 2, y - 6, '#6a4420');
  }

  function drawCheepsDecoy(P, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    // Dangling slime vine
    P.vl(x, y - 14, 7, '#58b824');
    // Lime-green decoy body with Cheeps eyes
    P.r(x - 7, y - 7, 14, 14, '#1c3c14');
    P.r(x - 6, y - 6, 12, 12, '#6ed828');
    P.hl(x - 5, y - 5, 10, '#c8ff6c');
    P.hl(x - 5, y + 4, 10, '#449e18');
    // Goofy angry Cheeps eyes
    P.r(x - 4, y - 3, 3, 3, '#fffef0');
    P.r(x + 1, y - 3, 3, 3, '#fffef0');
    const look = Math.round(Math.sin(t * 4) * 1);
    P.p(x - 3 + (look > 0 ? 1 : 0), y - 2, '#182414');
    P.p(x + 2 + (look < 0 ? -1 : 0), y - 2, '#182414');
    // Smirk mouth
    P.hl(x - 2, y + 2, 5, '#1c3c14');
    P.p(x - 2, y + 1, '#1c3c14');
    P.p(x + 2, y + 1, '#1c3c14');
  }

  function Sling() {
    let phase, targets, proj, leaves, ammo, maxAmmo, need, cleared, score, shots, hits, ricochets, wind;
    let holding, dragStart, pullVec, aimAngle, kbCharging, kbPow, aimHoldT;
    let mood, moodT, wallFlashL, wallFlashR, opSq, forkSq, waitT, escapeCooldown;
    let demoArc = false;

    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chRef = () => (tall && typeof cv !== 'undefined' && cv ? cv.height : RH);
    const slingY = () => (tall ? chRef() - 46 : RH - 42);
    const forkTopY = () => slingY() - 16;
    const laneTop = () => (tall ? 78 : 62);
    const laneBot = () => (tall ? 185 : 148);

    function targetRadius(kind) {
      return kind === 'banana' ? 7 : 8;
    }

    function launchVelFromPull(px, py) {
      // px, py is drag displacement (pull down => py > 0 => launch up vy < 0)
      let vx = -px * SPEED_SCALE;
      let vy = -py * SPEED_SCALE;
      const spd = Math.sqrt(vx * vx + vy * vy);
      if (spd > MAX_PULL * SPEED_SCALE) {
        const s = (MAX_PULL * SPEED_SCALE) / spd;
        vx *= s;
        vy *= s;
      }
      // Guarantee upward shot so aiming down/side always arcs into sky
      if (vy > -120) vy = -120;
      return { vx, vy };
    }

    function spawnWave(L) {
      const e = easeOf('sling');
      need = Math.min(9, 4 + Math.floor(L / 2));
      maxAmmo = need + Math.max(2, 4 - Math.floor(L / 4)) + (e >= 0.04 ? 1 : 0);
      ammo = maxAmmo;
      cleared = 0;
      targets = [];
      const top = laneTop(), bot = laneBot();
      const rows = Math.min(3, 1 + Math.floor((need + 1) / 3));
      const baseSpd = (20 + L * 3.8) * (1 - e * 0.65);

      for (let i = 0; i < need; i++) {
        const row = i % rows;
        const ry = rows === 1 ? Math.round((top + bot) * 0.45) : Math.round(top + (bot - top) * (row / (rows - 1)));
        const dir = row % 2 === 0 ? 1 : -1;
        const slot = Math.floor(i / rows);
        const cols = Math.ceil(need / rows);
        const spacing = (WALL_R - WALL_L - 28) / Math.max(1, cols);
        const sx = clamp(WALL_L + 16 + slot * spacing + rnd(-6, 6), WALL_L + 14, WALL_R - 14);
        const kind = (i === need - 1 && L >= 1) ? 'banana' : (i % 3 === 1 ? 'pinata' : 'barrel');
        const spd = baseSpd * (kind === 'banana' ? 1.18 : kind === 'pinata' ? 1.0 : 0.88);
        targets.push({
          id: i,
          kind,
          x: sx,
          y: ry,
          baseY: ry,
          vx: dir * spd,
          r: targetRadius(kind),
          bobPhase: rnd(0, 6.28),
          bounces: 0,
          maxBounces: 2 + (L >= 5 ? 0 : 1),
          alive: true,
          hitFlash: 0,
          decoy: false,
        });
      }

      if (L >= 2) {
        const wMag = Math.min(58, (10 + Math.sqrt(L - 1) * 14) * (1 - e * 0.6));
        wind = (rnd(0, 1) < 0.5 ? -1 : 1) * Math.round(wMag);
      } else {
        wind = 0;
      }
      phase = 'aim';
      proj = null;
      holding = false;
      pullVec = { x: 0, y: 0 };
      aimHoldT = 0;
      kbCharging = false;
      kbPow = 0;
      waitT = 0;
      escapeCooldown = 0;
      api.prog(0);
    }

    function addLeaf() {
      const ch = chRef();
      const dir = wind >= 0 ? 1 : -1;
      leaves.push({
        x: dir > 0 ? WALL_L : WALL_R,
        y: rnd(laneTop() - 8, slingY() - 28),
        vx: wind * rnd(0.85, 1.35) + dir * rnd(8, 18),
        vy: rnd(-8, 16),
        c: pick(['#6ac244', '#96dc5c', '#4ca032', '#ffe066']),
        life: rnd(2.2, 4.2),
        maxL: 4.2,
      });
    }

    function computeTrajectoryDots(ox, oy, vx0, vy0) {
      const dots = [];
      const simWind = wind * 1.15;
      // Compute first ~40% of typical flight (~0.52s) split into 8 evenly spaced dots
      const totalT = 0.52;
      const steps = 8;
      let x = ox, y = oy, vx = vx0, vy = vy0;
      const subDt = 1 / 120;
      let nextMark = totalT / steps;
      for (let t = 0; t <= totalT; t += subDt) {
        vx += simWind * subDt;
        vy += GRAVITY * subDt;
        x += vx * subDt;
        y += vy * subDt;
        if (x < WALL_L + COCO_R) { x = WALL_L + COCO_R + (WALL_L + COCO_R - x); vx = -vx * 0.94; }
        if (x > WALL_R - COCO_R) { x = WALL_R - COCO_R - (x - (WALL_R - COCO_R)); vx = -vx * 0.94; }
        if (t >= nextMark && dots.length < 8) {
          dots.push({ x: Math.round(x), y: Math.round(y) });
          nextMark += totalT / steps;
        }
      }
      return dots;
    }

    function tremorOffset() {
      if (aimHoldT <= TREMOR_DELAY) return { x: 0, y: 0 };
      const k = Math.min(1, (aimHoldT - TREMOR_DELAY) / 1.5);
      return {
        x: Math.sin(M.gT * 11.5) * 3.8 * k,
        y: Math.cos(M.gT * 8.3) * 2.2 * k,
      };
    }

    function fireCoconut(px, py) {
      if (ammo <= 0 || phase !== 'aim') return;
      const trem = tremorOffset();
      const vel = launchVelFromPull(px + trem.x, py + trem.y);
      const sx = SLING_X, sy = forkTopY() + 2;
      proj = {
        x: sx,
        y: sy,
        vx: vel.vx,
        vy: vel.vy,
        bounces: 0,
        hitsThisShot: 0,
        trail: [],
        alive: true,
      };
      ammo--;
      shots++;
      phase = 'fly';
      holding = false;
      kbCharging = false;
      aimHoldT = 0;
      pullVec = { x: 0, y: 0 };
      mood = 'fire';
      moodT = 0.35;
      gSquish(forkSq, 1.18, 0.82);
      gSquish(opSq, 1.10, 0.90);
      api.dust(sx, sy, '#e6d8bc', 3);
      snd('whoosh');
    }

    function onTargetHit(tg) {
      tg.alive = false;
      hits++;
      proj.hitsThisShot++;
      const isDecoy = !!tg.decoy;
      if (isDecoy) {
        mood = 'miss';
        moodT = 0.55;
        snd('cheeps_splat');
        api.dust(tg.x, tg.y, '#88ec38', 6);
        api.stars(tg.x, tg.y, '#c8ff6c', 4);
        api.popnum(tg.x, tg.y - 6, 'ФУ!', '#c8ff6c', 0.6);
        api.shake(2);
        return;
      }

      cleared++;
      let pts = 1;
      let label = '';
      if (proj.bounces >= 1) {
        ricochets++;
        pts = 2;
        label = 'РИКОШЕТ! ×2';
        api.bonus(1, tg.x, tg.y - 12);
      }
      if (proj.hitsThisShot >= 2) {
        label = 'ПРОБИТИЕ!';
        api.bonus(1, tg.x, tg.y - 16);
      }
      if (tg.kind === 'banana') {
        ammo = Math.min(maxAmmo + 2, ammo + 1);
        api.bonus(1, tg.x, tg.y - 12);
        flt(tg.x, tg.y - 14, '+1 КОКОС');
        api.stars(tg.x, tg.y, '#fff6a0', 7);
      }
      score += pts;
      mood = 'hit';
      moodT = 0.65;
      gSquish(opSq, 0.88, 1.14);
      api.hitStop(0.036);
      api.shake(2.6);
      api.kick(0, 1.8);
      api.ring(tg.x, tg.y, 3, 20, tg.kind === 'banana' ? '#ffe066' : '#ff9858', 0.34, 0.85);
      api.stars(tg.x, tg.y, tg.kind === 'banana' ? '#ffe066' : '#ffd23a', 6);
      api.dust(tg.x, tg.y, tg.kind === 'barrel' ? '#c8884c' : '#ff7aa8', 5);
      api.popnum(tg.x, tg.y - 4, label || ('+' + pts), proj.bounces >= 1 ? '#72f8ff' : '#ffe066', 0.65);
      snd(tg.kind === 'banana' ? 'coin' : 'crate');
      if (proj.bounces >= 1) laterSfx(45, 'spring');

      api.prog(clamp(cleared / need, 0, 1));
    }

    const g = {
      snapY: 110,
      cheepsAnchor() {
        const alive = targets.find((t) => t.alive && !t.decoy);
        if (alive) return { x: Math.round(alive.x), y: Math.round(alive.y) };
        return { x: WALL_R - 10, y: slingY() - 28 };
      },
      cheepsApply(ev) {
        const kind = (ev && ev.kind) || (Math.random() < 0.5 ? 'wind' : 'decoy');
        const hasDecoy = targets.some((t) => t.alive && t.decoy);
        if (kind === 'decoy' && !hasDecoy && targets.some((t) => t.alive && !t.decoy)) {
          const ty = Math.round((laneTop() + laneBot()) * 0.52);
          const tx = rnd(0, 1) < 0.5 ? WALL_L + 16 : WALL_R - 16;
          targets.push({
            id: 900 + Math.floor(rnd(1, 99)),
            kind: 'decoy',
            x: tx,
            y: ty,
            baseY: ty,
            vx: (tx < 90 ? 1 : -1) * 28,
            r: 8,
            bobPhase: rnd(0, 6.28),
            bounces: 0,
            maxBounces: 2,
            alive: true,
            hitFlash: 0,
            decoy: true,
          });
          api.stars(tx, ty, '#9eff3a', 4);
          return { pawTarget: { x: tx, y: ty } };
        }
        // Wind gust shift
        const dir = (ev && ev.side) ? ev.side : (wind >= 0 ? -1 : 1);
        wind = clamp(dir * Math.max(22, Math.abs(wind) + 14), -62, 62);
        for (let i = 0; i < 6; i++) addLeaf();
        api.dust(WALL_R - 10, slingY() - 26, '#c8ff6c', 4);
        return { pawTarget: { x: WALL_R - 10, y: slingY() - 26 } };
      },
      init(L) {
        leaves = [];
        score = 0;
        shots = 0;
        hits = 0;
        ricochets = 0;
        mood = null;
        moodT = 0;
        wallFlashL = 0;
        wallFlashR = 0;
        opSq = mkSpring();
        forkSq = mkSpring();
        aimAngle = 0;
        demoArc = false;
        spawnWave(L);
      },
      onLevel(L) {
        flt(90, laneTop() - 4, 'ВОЛНА ' + L + '!');
        spawnWave(L);
      },
      demo() {
        demoArc = true;
        wind = 18;
        ammo = 5;
        maxAmmo = 7;
        need = 5;
        cleared = 1;
        const top = laneTop(), bot = laneBot();
        targets = [
          { id: 1, kind: 'barrel', x: 52, y: top + 14, baseY: top + 14, vx: 22, r: 8, bobPhase: 0.4, bounces: 0, maxBounces: 3, alive: true, hitFlash: 0, decoy: false },
          { id: 2, kind: 'pinata', x: 108, y: Math.round((top + bot) * 0.48), baseY: Math.round((top + bot) * 0.48), vx: -24, r: 8, bobPhase: 1.8, bounces: 0, maxBounces: 3, alive: true, hitFlash: 0, decoy: false },
          { id: 3, kind: 'banana', x: 142, y: top + 20, baseY: top + 20, vx: -28, r: 7, bobPhase: 3.1, bounces: 0, maxBounces: 3, alive: true, hitFlash: 0, decoy: false },
        ];
        holding = true;
        pullVec = { x: -16, y: 26 };
        phase = 'aim';
        for (let i = 0; i < 4; i++) {
          leaves.push({ x: 30 + i * 38, y: top + 18 + (i % 2) * 26, vx: 18, vy: 4, c: '#7ecc54', life: 2.5, maxL: 4 });
        }
      },
      update(dt) {
        gSpring(opSq, 1, 1, 0, dt);
        gSpring(forkSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (wallFlashL > 0) wallFlashL = Math.max(0, wallFlashL - dt);
        if (wallFlashR > 0) wallFlashR = Math.max(0, wallFlashR - dt);
        if (escapeCooldown > 0) escapeCooldown = Math.max(0, escapeCooldown - dt);

        // Wind leaves
        if (Math.abs(wind) > 2 && leaves.length < 8 && rnd(0, 1) < dt * (1.2 + Math.abs(wind) * 0.05)) {
          addLeaf();
        }
        for (let i = leaves.length - 1; i >= 0; i--) {
          const lf = leaves[i];
          lf.life -= dt;
          lf.x += lf.vx * dt;
          lf.y += (lf.vy + Math.sin(M.gT * 5 + i) * 14) * dt;
          if (lf.life <= 0 || lf.x < -6 || lf.x > RW + 6 || lf.y > chRef() + 6) leaves.splice(i, 1);
        }

        // Hold tremor timer
        if (phase === 'aim' && (holding || kbCharging)) {
          aimHoldT += dt;
        } else {
          aimHoldT = 0;
        }

        // Keyboard charging
        if (phase === 'aim' && kbCharging) {
          kbPow = Math.min(1, kbPow + dt * 1.15);
          const mag = MIN_PULL + kbPow * (MAX_PULL - MIN_PULL);
          pullVec.x = -Math.sin(aimAngle) * mag;
          pullVec.y = Math.cos(aimAngle) * mag;
        }

        // Fixed-step update for targets & coconut projectile
        let rem = Math.min(dt, 0.05);
        while (rem > 0) {
          const h = Math.min(rem, 1 / 120);
          rem -= h;

          // Move targets
          for (let i = 0; i < targets.length; i++) {
            const tg = targets[i];
            if (!tg.alive) continue;
            if (tg.hitFlash > 0) tg.hitFlash = Math.max(0, tg.hitFlash - h);
            tg.x += tg.vx * h;
            tg.bobPhase += h * (tg.kind === 'banana' ? 4.2 : 2.6);
            tg.y = tg.baseY + Math.sin(tg.bobPhase) * (tg.kind === 'pinata' ? 5 : tg.kind === 'banana' ? 4 : 2.5);

            if (tg.x < WALL_L + tg.r + 1) {
              tg.bounces++;
              if (tg.bounces > tg.maxBounces && !tg.decoy && !demoArc) {
                tg.alive = false;
                if (escapeCooldown <= 0 && !api.over_) {
                  escapeCooldown = 0.45;
                  mood = 'miss';
                  moodT = 0.7;
                  flt(tg.x + 12, tg.y, 'УБЕЖАЛ!');
                  const dead = api.hurt();
                  if (!dead) spawnWave(api.level);
                  return;
                }
              } else {
                tg.x = WALL_L + tg.r + 1;
                tg.vx = Math.abs(tg.vx);
                if (tg.bounces > tg.maxBounces && tg.decoy) tg.alive = false;
              }
            } else if (tg.x > WALL_R - tg.r - 1) {
              tg.bounces++;
              if (tg.bounces > tg.maxBounces && !tg.decoy && !demoArc) {
                tg.alive = false;
                if (escapeCooldown <= 0 && !api.over_) {
                  escapeCooldown = 0.45;
                  mood = 'miss';
                  moodT = 0.7;
                  flt(tg.x - 14, tg.y, 'УБЕЖАЛ!');
                  const dead = api.hurt();
                  if (!dead) spawnWave(api.level);
                  return;
                }
              } else {
                tg.x = WALL_R - tg.r - 1;
                tg.vx = -Math.abs(tg.vx);
                if (tg.bounces > tg.maxBounces && tg.decoy) tg.alive = false;
              }
            }
          }

          // Move projectile
          if (phase === 'fly' && proj && proj.alive) {
            proj.vx += wind * 1.15 * h;
            proj.vy += GRAVITY * h;
            proj.x += proj.vx * h;
            proj.y += proj.vy * h;

            if (proj.trail.length === 0 || Math.abs(proj.x - proj.trail[proj.trail.length - 1].x) + Math.abs(proj.y - proj.trail[proj.trail.length - 1].y) >= 5) {
              proj.trail.push({ x: proj.x, y: proj.y });
              if (proj.trail.length > 9) proj.trail.shift();
            }

            // Bamboo side wall ricochet
            if (proj.x < WALL_L + COCO_R) {
              proj.x = WALL_L + COCO_R;
              proj.vx = Math.abs(proj.vx) * 0.94;
              proj.bounces++;
              wallFlashL = 0.22;
              api.dust(WALL_L + 2, proj.y, '#c8ff7a', 3);
              snd('clank');
            } else if (proj.x > WALL_R - COCO_R) {
              proj.x = WALL_R - COCO_R;
              proj.vx = -Math.abs(proj.vx) * 0.94;
              proj.bounces++;
              wallFlashR = 0.22;
              api.dust(WALL_R - 2, proj.y, '#c8ff7a', 3);
              snd('clank');
            }

            // Target collisions (coconut pierces through targets!)
            for (let i = 0; i < targets.length; i++) {
              const tg = targets[i];
              if (!tg.alive) continue;
              const dx = proj.x - tg.x, dy = proj.y - tg.y;
              const rr = COCO_R + tg.r;
              if (dx * dx + dy * dy <= rr * rr) {
                onTargetHit(tg);
                if (tg.decoy) {
                  proj.alive = false;
                  break;
                }
              }
            }

            // Out of bounds
            if (!proj.alive || proj.y < -28 || proj.y > chRef() + 18) {
              if (proj.hitsThisShot === 0 && proj.alive) {
                mood = 'miss';
                moodT = 0.45;
              }
              proj.alive = false;
              phase = 'wait';
              waitT = 0;
            }
          }
        }

        if (phase === 'wait') {
          waitT += dt;
          if (waitT >= 0.24 && !api.over_) {
            const realLeft = targets.filter((t) => t.alive && !t.decoy).length;
            if (realLeft === 0 || cleared >= need) {
              api.levelUp();
            } else if (ammo <= 0) {
              mood = 'miss';
              moodT = 0.8;
              flt(90, slingY() - 36, 'НЕТ КОКОСОВ!');
              const dead = api.hurt();
              if (!dead) spawnWave(api.level);
            } else {
              phase = 'aim';
              proj = null;
            }
          }
        }
      },
      render(ctx, P) {
        const cvEl = ctx.canvas, ch = (cvEl && cvEl.height) || RH;
        const biome = Math.floor((api.level - 1) / 2) % 3;
        ctx.drawImage(bgSling(ch, biome), 0, 0);
        if (biome !== 2) {
          mgDiffuse(ctx, biome === 0 ? 140 : 90, 56, 48, 38, '#fff4cc', 0.2, { core: 0.34 });
          drawSunRays(ctx, ch, M.gT, '#fff4cc', 0.09);
        }

        // Deck / pier at bottom
        const sy = slingY();
        const deckY = sy + 14;
        ctx.drawImage(deckTile(biome), 0, deckY);

        // Bamboo side walls
        drawBambooWall(P, 0, ch, wallFlashL);
        drawBambooWall(P, RW - 6, ch, wallFlashR);

        // Wind flag on right bamboo wall
        drawWindFlag(P, WALL_R - 7, sy - 34, wind, M.gT);

        // Fluttering wind leaves
        for (let i = 0; i < leaves.length; i++) {
          const lf = leaves[i];
          P.r(Math.round(lf.x), Math.round(lf.y), 2, 1, lf.c);
          P.p(Math.round(lf.x) + 1, Math.round(lf.y) + 1, lf.c);
        }

        // Targets
        for (let i = 0; i < targets.length; i++) {
          const tg = targets[i];
          if (!tg.alive) continue;
          const warnFlash = !tg.decoy && tg.bounces >= tg.maxBounces && (Math.floor(M.gT * 8) & 1) === 0;
          if (tg.decoy) drawCheepsDecoy(P, tg.x, tg.y, M.gT);
          else if (tg.kind === 'banana') drawGoldBanana(P, tg.x, tg.y, M.gT, warnFlash);
          else if (tg.kind === 'pinata') drawPinata(P, tg.x, tg.y, M.gT, warnFlash);
          else drawBarrel(P, tg.x, tg.y, warnFlash);
        }

        // Back vine fork post of slingshot
        const fy = forkTopY();
        const fdx = Math.round((forkSq.sx - 1) * 6);
        P.r(SLING_X - 2, sy - 4, 5, 19, '#3b2433');
        P.r(SLING_X - 1, sy - 3, 3, 17, '#7e4e2a');
        P.line(SLING_X - 1, sy - 2, FORK_L - fdx, fy, '#5c341a');
        P.line(SLING_X + 1, sy - 2, FORK_R + fdx, fy, '#5c341a');
        P.r(FORK_L - 1 - fdx, fy - 1, 3, 5, '#8a5630');
        P.r(FORK_R - 1 + fdx, fy - 1, 3, 5, '#8a5630');
        // Green vine wrap around fork
        P.hl(FORK_L - 1 - fdx, fy + 2, 3, '#58b436');
        P.hl(FORK_R - 1 + fdx, fy + 2, 3, '#58b436');

        // Stacked coconut ammo pile beside Abibyan
        const pileX = 32, pileY = deckY - 3;
        const maxDraw = Math.min(ammo, 10);
        const rows = [[0, 1, 2, 3], [0, 1, 2], [0, 1], [0]];
        let drawn = 0;
        for (let r = 0; r < rows.length && drawn < maxDraw; r++) {
          const cols = rows[r];
          for (let c = 0; c < cols.length && drawn < maxDraw; c++) {
            const cx = pileX + c * 7 + r * 3.5;
            const cy = pileY - r * 6;
            drawCoconut(P, cx, cy, 3, '#c88c52');
            drawn++;
          }
        }

        // Abibyan beside slingshot
        const abX = 56, abY = deckY + 1;
        const p = mp(0.5, { legs: 'stand', pose: 'idle' });
        if (api.over_) { p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
        else if (moodT > 0 && mood === 'hit') { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
        else if (moodT > 0 && mood === 'miss') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
        else if (phase === 'aim' && (holding || kbCharging)) { p.eyes = { mode: 'open', look: [1, -1], brow: 'up' }; p.armR = [14, -28]; }
        else { p.eyes = { mode: 'open', look: [1, 0] }; }
        drawM(ctx, p, abX, abY, opSq);

        // Sweat drop if holding > 2.2s
        if (aimHoldT > TREMOR_DELAY && (Math.floor(M.gT * 6) & 1) === 0) {
          P.r(abX + 8, abY - 22, 2, 3, '#68d8ff');
          P.p(abX + 8, abY - 22, '#ffffff');
        }

        // Slingshot elastic bands + pouch + trajectory dots
        const trem = (phase === 'aim' && (holding || kbCharging)) ? tremorOffset() : { x: 0, y: 0 };
        const pouchX = (phase === 'aim' && (holding || kbCharging))
          ? clamp(Math.round(SLING_X + pullVec.x * 0.52 + trem.x), WALL_L + 10, WALL_R - 10)
          : SLING_X;
        const pouchY = (phase === 'aim' && (holding || kbCharging))
          ? clamp(Math.round(fy + 2 + pullVec.y * 0.52 + trem.y), fy - 12, deckY + 4)
          : fy + 2;

        // Trajectory dots for first ~40% of flight
        if (phase === 'aim' && (holding || kbCharging)) {
          const pullLen = Math.sqrt(pullVec.x * pullVec.x + pullVec.y * pullVec.y);
          if (pullLen >= MIN_PULL) {
            const vel = launchVelFromPull(pullVec.x + trem.x, pullVec.y + trem.y);
            const dots = computeTrajectoryDots(SLING_X, fy + 2, vel.vx, vel.vy);
            for (let i = 0; i < dots.length; i++) {
              const d = dots[i];
              if (d.y < 14 || d.y > ch) continue;
              const col = i < 3 ? '#fff8c8' : i < 6 ? '#ffe066' : '#f0b838';
              P.r(d.x - 1, d.y - 1, 2, 2, '#3b2433');
              P.p(d.x, d.y, col);
            }
          }
        }

        // Elastic bands
        const bandCol = aimHoldT > TREMOR_DELAY ? '#ff8a48' : '#7ae044';
        P.line(FORK_L - fdx, fy, pouchX, pouchY, bandCol);
        P.line(FORK_R + fdx, fy, pouchX, pouchY, bandCol);

        // Coconut loaded in pouch
        if (phase === 'aim' && ammo > 0) {
          drawCoconut(P, pouchX, pouchY, COCO_R, '#d89a5a');
        }

        // Flying coconut + trail
        if (proj && proj.alive) {
          for (let i = 0; i < proj.trail.length; i++) {
            const tr = proj.trail[i];
            P.r(Math.round(tr.x) - 1, Math.round(tr.y) - 1, 2, 2, proj.bounces > 0 ? '#72f8ff' : '#fff0c8');
          }
          drawCoconut(P, proj.x, proj.y, COCO_R, proj.bounces > 0 ? '#a8ffff' : '#d89a5a');
        }

        // Subtle HUD pips for wave progress (y >= 60 on tall screens)
        const pipY = ch > RH ? 62 : 18;
        for (let i = 0; i < need; i++) {
          const px0 = 10 + (i % 9) * 7;
          P.r(px0, pipY, 5, 5, '#2a1a24');
          P.r(px0 + 1, pipY + 1, 3, 3, i < cleared ? '#ffd23a' : '#6a7484');
        }
        // Compact ammo count tag beside coconut pile
        pxText(P, '×' + ammo, pileX + 12, deckY + 8, '#fff4d4', 'center', { shadow: '#2a1a24' });
        if (wind !== 0) {
          const wStr = (wind > 0 ? '→' : '←') + Math.max(1, Math.round(Math.abs(wind) / 12));
          pxText(P, wStr, WALL_R - 14, pipY, '#d8ff98', 'right', { shadow: '#2a1a24' });
        }
      },
      down(x, y) {
        if (phase !== 'aim' || ammo <= 0) return;
        const lowerTop = tall ? 110 : 88;
        if (y < lowerTop) return;
        holding = true;
        kbCharging = false;
        dragStart = { x, y };
        pullVec = { x: 0, y: 0 };
        aimHoldT = 0;
      },
      move(x, y) {
        if (!holding || !dragStart || phase !== 'aim') return;
        let dx = x - dragStart.x;
        let dy = y - dragStart.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > MAX_PULL) {
          const s = MAX_PULL / len;
          dx *= s;
          dy *= s;
        }
        pullVec = { x: dx, y: dy };
      },
      up() {
        if (!holding) return;
        holding = false;
        const len = Math.sqrt(pullVec.x * pullVec.x + pullVec.y * pullVec.y);
        if (len >= MIN_PULL && phase === 'aim' && ammo > 0) {
          fireCoconut(pullVec.x, pullVec.y);
        } else {
          pullVec = { x: 0, y: 0 };
          aimHoldT = 0;
        }
        dragStart = null;
      },
      key(k, d) {
        if (k === 'ArrowLeft' || k === 'KeyA') {
          if (d) aimAngle = clamp(aimAngle - 0.12, -1.04, 1.04);
        } else if (k === 'ArrowRight' || k === 'KeyD') {
          if (d) aimAngle = clamp(aimAngle + 0.12, -1.04, 1.04);
        } else if (k === 'Space' || k === 'Enter') {
          if (d && phase === 'aim' && ammo > 0 && !kbCharging) {
            kbCharging = true;
            kbPow = 0.25;
            aimHoldT = 0;
          } else if (!d && kbCharging) {
            kbCharging = false;
            if (phase === 'aim' && ammo > 0) {
              fireCoconut(pullVec.x, pullVec.y);
            }
          }
        }
      },
      st: () => ({
        phase,
        ammo,
        left: targets.filter((t) => t.alive && !t.decoy).length,
        need,
        wind,
        score,
        shots,
        hits,
        ricochets,
        holding: holding || kbCharging,
      }),
    };

    return g;
  }

  return Sling;
});
