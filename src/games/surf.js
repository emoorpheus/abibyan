'use strict';
MINI.register('surf', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, laterSfx, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, api } = M;

  const SURF_BIOMES = [
    {
      name: 'Coral Lagoon',
      sky: ['#2a78c8', '#48a4e4', '#72c8f4', '#a8e2fa', '#d4f2fc', '#eefaf4'],
      sun: '#fff6c8',
      sunCore: '#ffffff',
      sunY: 74,
      islFar: '#5ea4b8',
      islNear: '#2d7a7e',
      islHi: '#56b4a6',
      waterDeep: '#0c527a',
      waterMid: '#1888a8',
      waterTop: '#32c4d4',
      crest: '#f4feff',
      crestHi: '#c8f8ff',
      foam: '#ffffff',
      foamShade: '#bceef8',
      bgWave: '#167096',
      bgCrest: '#6ad8e8',
    },
    {
      name: 'Tropical Sunset',
      sky: ['#3e2862', '#7a3b72', '#be5468', '#e68252', '#f8b862', '#ffe49c'],
      sun: '#ffbc68',
      sunCore: '#fff0b8',
      sunY: 112,
      islFar: '#6e4468',
      islNear: '#3d2444',
      islHi: '#9a546a',
      waterDeep: '#181f48',
      waterMid: '#2a4678',
      waterTop: '#4c7ea0',
      crest: '#ffe4c4',
      crestHi: '#ffba8a',
      foam: '#fff0e0',
      foamShade: '#f0b89c',
      bgWave: '#243462',
      bgCrest: '#d8987e',
    },
    {
      name: 'Neon Bioluminescence',
      sky: ['#090f24', '#0e1938', '#142652', '#1c366e', '#244a88', '#2f62a0'],
      sun: '#9ee8ff',
      sunCore: '#e8fcff',
      sunY: 72,
      islFar: '#16284c',
      islNear: '#0c1832',
      islHi: '#285c88',
      waterDeep: '#050c20',
      waterMid: '#0a2448',
      waterTop: '#104e7a',
      crest: '#5efaff',
      crestHi: '#b8ffff',
      foam: '#9effff',
      foamShade: '#2ad4e8',
      bgWave: '#0a2042',
      bgCrest: '#32c8dc',
    },
    {
      name: 'Golden Dawn',
      sky: ['#5e62a0', '#9676b2', '#d28ea4', '#f2b28e', '#fad49c', '#fff2c4'],
      sun: '#ffe498',
      sunCore: '#ffffe4',
      sunY: 102,
      islFar: '#867aa2',
      islNear: '#4d4870',
      islHi: '#d4a498',
      waterDeep: '#1a3868',
      waterMid: '#2a6298',
      waterTop: '#5698c0',
      crest: '#fff8dc',
      crestHi: '#ffe0a0',
      foam: '#ffffff',
      foamShade: '#d8e8f8',
      bgWave: '#244e80',
      bgCrest: '#f0cfa0',
    },
  ];

  function bgSurf(ch, biome) {
    const b = SURF_BIOMES[biome % 4];
    return once('bgSurf_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      mgSkyBand(P, 0, ch, b.sky);
      const sy = Math.min(b.sunY, Math.max(66, Math.round(ch * 0.3)));
      if (biome === 2) {
        for (let k = 0; k < 36; k++) {
          const sx = Math.floor(PX.hash(k, 1, 73) * RW);
          const py = 18 + Math.floor(PX.hash(k, 2, 73) * Math.max(70, ch - 180));
          P.p(sx, py, k % 5 === 0 ? '#ffffff' : k % 3 === 0 ? '#9ef4ff' : '#8cb0e8');
        }
        P.circ(142, sy, 9, '#e6f8ff');
        P.circ(146, sy - 2, 8, b.sky[1]);
      } else {
        P.circ(138, sy, 12, b.sun);
        P.circ(138, sy, 8, b.sunCore);
        for (let k = 0; k < 3; k++) {
          ROOMS.cloud(P, 18 + k * 54, 58 + (k % 2) * 24, 0.56 + (k % 2) * 0.14);
        }
      }
    }));
  }

  function islandLayer(biome, far) {
    const b = SURF_BIOMES[biome % 4];
    const h = far ? 40 : 48;
    const col = far ? b.islFar : b.islNear;
    const hi = far ? b.sky[4] : b.islHi;
    return once('surfIsl_' + biome + '_' + (far ? 'f' : 'n'), () => tile(RW, h, (P) => {
      if (far) {
        for (let x = 0; x < RW; x++) {
          const d1 = Math.max(0, 1 - Math.abs(x - 42) / 36);
          const d2 = Math.max(0, 1 - Math.abs(x - 134) / 42);
          const ph = Math.round(Math.max(d1 * d1 * 22, d2 * d2 * 26));
          if (ph > 0) {
            P.vl(x, h - ph, ph, col);
            if (ph > 2 && x % 3 === 0) P.p(x, h - ph, hi);
          }
        }
      } else {
        for (let x = 0; x < RW; x++) {
          const v1 = Math.max(0, 1 - Math.abs(x - 32) / 28);
          const v2 = Math.max(0, 1 - Math.abs(x - 118) / 34);
          let ph = Math.round(Math.max(v1 * v1 * 32, v2 * v2 * 24));
          if (Math.abs(x - 32) < 4) ph = Math.min(ph, 29);
          if (ph > 0) {
            P.vl(x, h - ph, ph, col);
            if (x > 26 && x < 34) P.p(x, h - ph, hi);
            if (x > 108 && x < 120) P.p(x, h - ph, hi);
          }
        }
        // Tiny pixel palm silhouette on near island
        const tx = 114, ty = h - 22;
        P.vl(tx, ty - 10, 10, col);
        P.hl(tx - 5, ty - 10, 5, hi);
        P.hl(tx + 1, ty - 10, 5, hi);
        P.p(tx - 6, ty - 9, col); P.p(tx + 6, ty - 9, col);
        P.p(tx - 3, ty - 12, hi); P.p(tx + 3, ty - 12, hi);
      }
    }));
  }

  // Discrete crisp surfboard (24×6 integer pixel silhouette)
  function drawBoard(P, x, y, tilt) {
    const bx = Math.round(x) - 12, by = Math.round(y) - 2;
    if (tilt === 0) {
      // Flat surfboard
      P.r(bx + 2, by, 20, 5, '#3b2433');
      P.r(bx + 3, by + 1, 18, 3, '#ffd23a');
      P.hl(bx + 3, by + 1, 16, '#fff29c');
      P.hl(bx + 5, by + 3, 14, '#ff6840');
      P.p(bx + 1, by + 1, '#3b2433'); P.p(bx + 1, by + 2, '#3b2433');
      P.p(bx + 22, by + 1, '#3b2433'); P.p(bx + 22, by + 2, '#ffd23a');
      P.p(bx + 23, by + 1, '#3b2433');
    } else if (tilt > 0) {
      // Nose-up stair-stepped board (for upslope / takeoff)
      for (let i = 0; i < 6; i++) {
        const sx = bx + i * 4, sy = by + 2 - i;
        P.r(sx, sy, 5, 4, '#3b2433');
        P.r(sx + 1, sy + 1, 3, 2, i >= 4 ? '#fff29c' : '#ffd23a');
        P.p(sx + 1, sy + 2, '#ff6840');
      }
    } else {
      // Nose-down stair-stepped board (for carving downslope)
      for (let i = 0; i < 6; i++) {
        const sx = bx + i * 4, sy = by - 2 + i;
        P.r(sx, sy, 5, 4, '#3b2433');
        P.r(sx + 1, sy + 1, 3, 2, i >= 4 ? '#fff29c' : '#ffd23a');
        P.p(sx + 1, sy + 2, '#ff6840');
      }
    }
  }

  // Discrete 4-frame aerial pixel flip silhouettes (no canvas rotation)
  // state: 1 = back-tuck (90 deg CCW), 2 = inverted (180 deg), 3 = forward-tuck (270 deg)
  function drawFlipSprite(P, x, y, state) {
    const cx = Math.round(x), cy = Math.round(y) - 10;
    const OUT = '#3b2433', FUR = '#8c8690', FUR2 = '#b0a8b4', BELLY = '#e8d8cc', BRD = '#ffd23a', STR = '#ff6840', EYE = '#241424';
    if (state === 1) {
      // Back-tuck (board vertical on right, tucked monkey ball on left)
      P.r(cx + 5, cy - 10, 5, 22, OUT);
      P.r(cx + 6, cy - 9, 3, 20, BRD);
      P.vl(cx + 8, cy - 8, 18, STR);
      P.r(cx - 8, cy - 6, 13, 13, OUT);
      P.r(cx - 7, cy - 5, 11, 11, FUR);
      P.r(cx - 6, cy - 3, 6, 6, BELLY);
      // Tucked head pointing left
      P.r(cx - 10, cy - 4, 6, 8, OUT);
      P.r(cx - 9, cy - 3, 5, 6, FUR2);
      P.p(cx - 7, cy - 2, EYE); P.p(cx - 7, cy + 1, EYE);
      // Ear nubs
      P.r(cx - 8, cy - 6, 3, 2, OUT); P.p(cx - 7, cy - 5, BELLY);
      // Motion arc sparks
      P.p(cx - 12, cy + 5, '#fff4b8'); P.p(cx + 11, cy - 8, '#fff4b8');
    } else if (state === 2) {
      // Fully inverted (board on top, Abibyan tucked upside-down below)
      P.r(cx - 11, cy - 10, 22, 5, OUT);
      P.r(cx - 10, cy - 9, 20, 3, BRD);
      P.hl(cx - 9, cy - 8, 18, STR);
      P.r(cx - 7, cy - 5, 14, 11, OUT);
      P.r(cx - 6, cy - 4, 12, 9, FUR);
      P.r(cx - 4, cy - 3, 8, 5, BELLY);
      // Upside-down happy head
      P.r(cx - 6, cy + 4, 12, 7, OUT);
      P.r(cx - 5, cy + 4, 10, 6, FUR2);
      P.p(cx - 3, cy + 7, EYE); P.p(cx + 2, cy + 7, EYE);
      P.hl(cx - 1, cy + 6, 3, '#ff9090');
      // Ears downward
      P.r(cx - 8, cy + 6, 2, 3, OUT); P.r(cx + 6, cy + 6, 2, 3, OUT);
      P.p(cx - 12, cy - 1, '#fff4b8'); P.p(cx + 12, cy + 2, '#fff4b8');
    } else if (state === 3) {
      // Forward-tuck (board vertical on left, tucked monkey ball on right)
      P.r(cx - 10, cy - 10, 5, 22, OUT);
      P.r(cx - 9, cy - 9, 3, 20, BRD);
      P.vl(cx - 8, cy - 8, 18, STR);
      P.r(cx - 5, cy - 6, 13, 13, OUT);
      P.r(cx - 4, cy - 5, 11, 11, FUR);
      P.r(cx, cy - 3, 6, 6, BELLY);
      // Tucked head pointing right
      P.r(cx + 4, cy - 4, 6, 8, OUT);
      P.r(cx + 4, cy - 3, 5, 6, FUR2);
      P.p(cx + 6, cy - 2, EYE); P.p(cx + 6, cy + 1, EYE);
      // Ear nubs
      P.r(cx + 5, cy - 6, 3, 2, OUT); P.p(cx + 6, cy - 5, BELLY);
      // Motion arc sparks
      P.p(cx + 11, cy + 5, '#fff4b8'); P.p(cx - 12, cy - 8, '#fff4b8');
    }
  }

  function Surf() {
    let tall, baseY, waveAmp, waveFreq;
    let camX, px, py, vx, vy, onWave, holding, inv, foamX;
    let flipAngle, flipState, pendingFlips, totalFlips;
    let dist, levelDist, level, carveBonusReady, speedBoostT, kelpSlowT;
    let mood, moodT, sq, boardTilt;
    let items, hazards, kelpPatches, sprays;
    let lastSpawnWx, lastHazardWx;
    let lastFlipSfxState;

    const GRAV = 268;
    const FLIP_OMEGA = 4.9;
    const TWO_PI = Math.PI * 2;

    function recalcLayout(ch) {
      tall = !M.quiet && ch > RH;
      baseY = tall ? ch - 96 : 238;
    }

    function waveY(wx) {
      const a1 = waveAmp;
      const a2 = waveAmp * 0.34;
      const f1 = waveFreq;
      const f2 = waveFreq * 1.9;
      return baseY + Math.sin(wx * f1) * a1 + Math.cos(wx * f2 + 0.6) * a2;
    }

    function waveSlope(wx) {
      const a1 = waveAmp;
      const a2 = waveAmp * 0.34;
      const f1 = waveFreq;
      const f2 = waveFreq * 1.9;
      return Math.cos(wx * f1) * a1 * f1 - Math.sin(wx * f2 + 0.6) * a2 * f2;
    }

    function bgWaveY(wx) {
      return (baseY - 14) + Math.sin(wx * waveFreq * 0.85 + 1.1) * (waveAmp * 0.48);
    }

    function getFlipState(ang) {
      const norm = ((ang % TWO_PI) + TWO_PI) % TWO_PI;
      if (norm < Math.PI * 0.28 || norm > Math.PI * 1.72) return 0;
      if (norm < Math.PI * 0.78) return 1;
      if (norm < Math.PI * 1.28) return 2;
      return 3;
    }

    function spawnAhead(targetWx) {
      while (lastSpawnWx < targetWx) {
        const step = 110 + rnd(0, 56);
        lastSpawnWx += step;
        const wx = lastSpawnWx;
        const wy = waveY(wx);
        const slope = waveSlope(wx);
        // Encourage arcs above crests and descending waves
        const roll = Math.random();
        if (roll < 0.56) {
          const count = Math.random() < 0.45 ? 3 : 1;
          for (let i = 0; i < count; i++) {
            const bwx = wx + (i - Math.floor(count / 2)) * 22;
            const arcLift = count === 3 ? (i === 1 ? 46 : 32) : 42;
            items.push({ kind: 'banana', wx: bwx, y: Math.max(76, waveY(bwx) - arcLift - rnd(0, 14)), got: false, bob: rnd(0, 6.28) });
          }
        } else {
          items.push({ kind: 'ring', wx, y: Math.max(82, wy - 48 - rnd(0, 18)), got: false, bob: rnd(0, 6.28) });
        }
        // Coral reef spikes on select crests at L2+
        if (level >= 2 && wx - lastHazardWx > 190 && Math.abs(slope) < 0.25 && wy < baseY - waveAmp * 0.42 && Math.random() < clamp(0.28 + level * 0.04, 0.28, 0.58)) {
          hazards.push({ kind: 'coral', wx, hit: false });
          lastHazardWx = wx;
        }
      }
    }

    function spawnSpray(x, y, vx0, vy0, col, count) {
      for (let i = 0; i < count; i++) {
        if (sprays.length > 72) sprays.shift();
        sprays.push({
          x: x + rnd(-3, 3),
          y: y + rnd(-2, 2),
          vx: vx0 + rnd(-26, 26),
          vy: vy0 + rnd(-22, 6),
          c: col,
          sz: Math.random() < 0.4 ? 2 : 1,
          life: rnd(0.22, 0.46),
          maxLife: 0.46,
        });
      }
    }

    function setup(L) {
      level = L;
      const e = easeOf('surf');
      const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
      recalcLayout(ch);
      waveAmp = clamp(18 + (L - 1) * 1.4, 18, 28);
      waveFreq = 0.036 + Math.min(0.01, (L - 1) * 0.0012);
      levelDist = Math.round(1100 + 260 * Math.sqrt(Math.max(0, L - 1)));
      dist = 0;
      camX = 0;
      px = 68;
      vx = 78 + Math.min(26, (L - 1) * 3) * (1 - e * 0.25);
      vy = 0;
      py = waveY(camX + px);
      onWave = true;
      holding = false;
      inv = 0.6;
      foamX = -16;
      flipAngle = 0;
      flipState = 0;
      pendingFlips = 0;
      totalFlips = 0;
      carveBonusReady = true;
      speedBoostT = 0;
      kelpSlowT = 0;
      mood = null;
      moodT = 0;
      boardTilt = 0;
      lastFlipSfxState = 0;
      sq = mkSpring();
      items = [];
      hazards = [];
      kelpPatches = [];
      sprays = [];
      lastSpawnWx = 140;
      lastHazardWx = 180;
      spawnAhead(camX + RW + 260);
      api.prog(0);
    }

    function launchFromWave(forceBoost) {
      if (!onWave) return;
      const wx = camX + px;
      const slope = waveSlope(wx);
      const speedRatio = clamp(vx / 110, 0.55, 1.45);
      const crestBonus = slope < 0.08 ? 1.18 : 0.9;
      vy = -(136 * speedRatio * crestBonus + (forceBoost || 0));
      onWave = false;
      flipAngle = 0;
      flipState = 0;
      pendingFlips = 0;
      lastFlipSfxState = 0;
      gSquish(sq, 0.82, 1.24);
      snd('whoosh');
      spawnSpray(px, py, -vx * 0.35, -36, '#ffffff', 7);
      api.dust(px, py, '#e8fbff', 4);
    }

    function stepPhysics(dt) {
      const e = easeOf('surf');
      const biome = Math.floor((level - 1) / 2) % 4;
      const b = SURF_BIOMES[biome];
      const baseCruise = 72 + Math.min(28, (level - 1) * 3.2) * (1 - e * 0.25);
      const maxSpeed = 162 + Math.min(34, (level - 1) * 3);

      gSpring(sq, 1, 1, 0, dt);
      if (inv > 0) inv = Math.max(0, inv - dt);
      if (moodT > 0) moodT = Math.max(0, moodT - dt);
      if (speedBoostT > 0) speedBoostT = Math.max(0, speedBoostT - dt);
      if (kelpSlowT > 0) kelpSlowT = Math.max(0, kelpSlowT - dt);

      const wx = camX + px;
      const wy = waveY(wx);
      const slope = waveSlope(wx);

      if (onWave) {
        if (holding) {
          if (slope > 0.07) {
            // Diving down a descending wave face: rapid carving acceleration!
            vx += (240 * slope + 52) * dt;
            if (Math.random() < 0.65) {
              spawnSpray(px - 8, py + 1, -vx * 0.45, -24 - rnd(0, 22), b.foam, 1);
            }
            if (carveBonusReady && slope > 0.42 && vx > baseCruise + 28) {
              carveBonusReady = false;
              flt(px, py - 24, 'ИДЕАЛЬНО!');
              api.stars(px - 4, py - 4, b.crest, 4);
              snd('tick');
            }
          } else if (slope < -0.05) {
            // Holding on an upslope causes heavy drag!
            vx -= (165 * Math.abs(slope) + 46) * dt;
            if (Math.random() < 0.35) spawnSpray(px - 6, py, -vx * 0.25, -14, b.foamShade, 1);
          } else {
            vx -= 14 * dt;
          }
        } else {
          // Gliding freely: gentle settle toward cruise speed
          vx += (baseCruise - vx) * (1 - Math.exp(-1.1 * dt));
          if (slope < -0.22 && vx > baseCruise + 22 && wy < baseY - waveAmp * 0.55) {
            // Natural air off a fast crest!
            launchFromWave(10);
          }
        }

        if (onWave) {
          py = wy;
          vy = slope * vx;
          boardTilt = slope > 0.24 ? -1 : slope < -0.22 ? 1 : 0;
          if (slope < -0.15) carveBonusReady = true;
          flipAngle = 0;
          flipState = 0;
          pendingFlips = 0;
        }
      } else {
        // Airborne physics
        vy += GRAV * dt;
        py += vy * dt;
        if (py < 64) {
          py = 64;
          if (vy < 0) vy *= 0.2;
        }
        boardTilt = vy < -25 ? 1 : vy > 35 ? -1 : 0;

        if (holding) {
          const prevTurns = Math.floor(flipAngle / TWO_PI);
          flipAngle += FLIP_OMEGA * dt;
          const nextTurns = Math.floor(flipAngle / TWO_PI);
          if (nextTurns > prevTurns) {
            pendingFlips += (nextTurns - prevTurns);
            snd('whoosh');
            api.stars(px, py - 10, '#ffe866', 4);
          }
          flipState = getFlipState(flipAngle);
          if (flipState !== lastFlipSfxState && flipState > 0) {
            lastFlipSfxState = flipState;
          }
        } else {
          // Releasing gently levels out if near upright
          const norm = ((flipAngle % TWO_PI) + TWO_PI) % TWO_PI;
          if (norm < Math.PI * 0.45) flipAngle -= norm * (1 - Math.exp(-10 * dt));
          else if (norm > Math.PI * 1.55) flipAngle += (TWO_PI - norm) * (1 - Math.exp(-10 * dt));
          flipState = getFlipState(flipAngle);
        }

        // Check landing on wave surface
        if (py >= wy && vy >= 0) {
          py = wy;
          onWave = true;
          const fs = flipState;
          // With easeOf('surf'), slightly widen safe landing forgiveness
          const wipeout = (fs === 2) || (fs === 1 && e < 0.08);
          if (wipeout && inv <= 0) {
            // Belly-flop wipeout!
            api.hurt();
            inv = 1.2;
            vx = Math.max(44, baseCruise * 0.62);
            mood = 'hurt';
            moodT = 0.7;
            gSquish(sq, 1.32, 0.68);
            api.hitStop(0.045);
            api.shake(4.5);
            api.kick(0, 3.5);
            spawnSpray(px, py, 0, -48, b.foam, 14);
            api.ring(px, py, 4, 24, b.foam, 0.36, 0.55);
            snd('splash');
          } else {
            // Clean upright landing!
            gSquish(sq, 1.22, 0.8);
            spawnSpray(px - 6, py, -vx * 0.3, -28, b.foam, 8);
            if (pendingFlips >= 1) {
              totalFlips += pendingFlips;
              vx = Math.min(maxSpeed, vx + 40 * pendingFlips);
              speedBoostT = 0.85;
              mood = 'happy';
              moodT = 0.75;
              api.bonus(1, px, py - 24);
              flt(px, py - 26, 'САЛЬТО ×' + pendingFlips + '!');
              api.popnum(px, py - 14, '×' + pendingFlips, '#ffe866', 0.6);
              api.stars(px, py - 8, '#ffe866', 8);
              api.ring(px, py, 5, 28, '#ffe866', 0.4, 0.55);
              api.hitStop(0.032);
              api.shake(2.8);
              snd('coin');
            } else if (slope > 0.08) {
              vx = Math.min(maxSpeed, vx + 18);
              snd('splash');
            }
          }
          flipAngle = 0;
          flipState = 0;
          pendingFlips = 0;
          lastFlipSfxState = 0;
          carveBonusReady = true;
        }
      }

      if (speedBoostT > 0) vx = Math.max(vx, baseCruise + 32);
      if (kelpSlowT > 0) vx *= (1 - 1.4 * dt);
      vx = clamp(vx, 34, maxSpeed);

      camX += vx * dt;
      dist += vx * dt;

      // Dynamic screen position tracks relative speed
      const targetPx = clamp(54 + (vx - baseCruise) * 0.55, 42, 108);
      px += (targetPx - px) * (1 - Math.exp(-3.8 * dt));

      // Curling foam wall chase logic
      const foamChase = (baseCruise * (0.94 + Math.min(0.14, (level - 1) * 0.015))) * (1 - e * 0.32);
      const foamDrift = (foamChase - vx) * 0.58;
      foamX = clamp(foamX + foamDrift * dt, -26, px + 6);
      if (px <= foamX + 12 && inv <= 0) {
        api.hurt();
        inv = 1.2;
        foamX = -22;
        vx = baseCruise * 0.96;
        mood = 'hurt';
        moodT = 0.7;
        api.shake(5);
        api.hitStop(0.05);
        api.kick(3, 0);
        spawnSpray(px, py - 4, 26, -34, b.foam, 14);
        snd('splash');
      }

      // Collectibles (bananas & sky rings)
      const headY = py - 12;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.got) continue;
        const sx = it.wx - camX;
        const sy = it.y + Math.sin(M.gT * 3.8 + it.bob) * 3;
        if (Math.abs(sx - px) < (it.kind === 'ring' ? 16 : 14) && Math.abs(sy - headY) < (it.kind === 'ring' ? 20 : 16)) {
          it.got = true;
          api.bonus(1, sx, sy);
          if (it.kind === 'ring') {
            vx = Math.min(maxSpeed, vx + 30);
            speedBoostT = 0.6;
            api.ring(sx, sy, 6, 26, '#ffe866', 0.38, 0.55);
            api.stars(sx, sy, '#ffe866', 7);
            flt(sx, sy - 10, 'УСКОР!');
            snd('coin');
          } else {
            api.stars(sx, sy, '#ffd23a', 5);
            api.popnum(sx, sy - 6, '+1', '#ffe866', 0.45);
            snd('coin');
          }
        }
      }
      items = items.filter((it) => !it.got && (it.wx - camX) > -30);

      // Coral reef spikes
      for (let i = 0; i < hazards.length; i++) {
        const hz = hazards[i];
        if (hz.hit) continue;
        const sx = hz.wx - camX;
        const wyH = waveY(hz.wx);
        if (Math.abs(sx - px) < 9 && py >= wyH - 11 && inv <= 0) {
          hz.hit = true;
          api.hurt();
          inv = 1.2;
          vx = Math.max(44, baseCruise * 0.62);
          mood = 'hurt';
          moodT = 0.65;
          api.shake(4);
          api.hitStop(0.04);
          api.kick(-2, 2);
          spawnSpray(sx, wyH - 4, 0, -40, '#ff6858', 10);
          snd('bonk');
        }
      }
      hazards = hazards.filter((hz) => (hz.wx - camX) > -30);

      // Cheeps lime-kelp patches (fair >1.2s telegraphed crest slick)
      for (let i = 0; i < kelpPatches.length; i++) {
        const kp = kelpPatches[i];
        if (kp.hit) continue;
        const sx = kp.wx - camX;
        const wyK = waveY(kp.wx);
        if (onWave && Math.abs(sx - px) < 16 && py >= wyK - 8) {
          kp.hit = true;
          kelpSlowT = 0.65;
          vx = Math.max(40, vx * 0.68);
          spawnSpray(px, py, -18, -32, '#9eff3a', 9);
          flt(px, py - 18, 'ТИНА!');
          snd('splash');
        }
      }
      kelpPatches = kelpPatches.filter((kp) => (kp.wx - camX) > -40);

      // Update spray particles
      for (let i = sprays.length - 1; i >= 0; i--) {
        const sp = sprays[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        if (sp.life <= 0) sprays.splice(i, 1);
      }

      spawnAhead(camX + RW + 260);
      api.prog(clamp(dist / levelDist, 0, 1));
      if (dist >= levelDist) {
        flt(90, Math.max(82, baseY - 64), 'ВОЛНА ПРОЙДЕНА!');
        api.levelUp();
      }
    }

    const g = {
      snapY: 130,
      cheepsAnchor() {
        const targetWx = camX + Math.min(RW - 18, Math.max(120, vx * 1.4));
        return { x: clamp(Math.round(targetWx - camX), 90, RW - 16), y: Math.round(waveY(targetWx)) };
      },
      cheepsApply(ev) {
        const leadDist = Math.max(RW + 28, vx * 1.45);
        const kWx = camX + leadDist;
        kelpPatches.push({ wx: kWx, hit: false, t: 0 });
        const sx = clamp(Math.round(kWx - camX), 80, RW - 14);
        api.stars(sx, Math.round(waveY(kWx)) - 6, '#a8ff48', 4);
        return { pawTarget: { x: sx, y: Math.round(waveY(kWx)) } };
      },
      init(L) {
        setup(L);
      },
      onLevel(L) {
        setup(L);
      },
      demo() {
        const ch = (!M.quiet && typeof cv !== 'undefined' && cv && cv.height) || RH;
        recalcLayout(ch);
        setup(1);
        camX = 120;
        px = 92;
        foamX = 28;
        const crestWx = camX + px;
        py = waveY(crestWx) - 46;
        onWave = false;
        vy = -30;
        flipAngle = 0;
        flipState = 0;
        boardTilt = 1;
        items = [
          { kind: 'banana', wx: crestWx + 18, y: py - 14, got: false, bob: 0 },
          { kind: 'ring', wx: crestWx + 62, y: py + 8, got: false, bob: 0 },
        ];
        sprays = [
          { x: 64, y: waveY(camX + 64) - 4, vx: -18, vy: -14, c: '#ffffff', sz: 2, life: 0.4, maxLife: 0.4 },
          { x: 74, y: waveY(camX + 74) - 14, vx: -12, vy: -18, c: '#c8f8ff', sz: 2, life: 0.4, maxLife: 0.4 },
          { x: 54, y: waveY(camX + 54) - 8, vx: -20, vy: -10, c: '#ffffff', sz: 1, life: 0.4, maxLife: 0.4 },
        ];
      },
      update(dt) {
        let rem = Math.min(dt, 0.05);
        while (rem > 0) {
          const step = Math.min(rem, 1 / 60);
          stepPhysics(step);
          rem -= step;
        }
      },
      render(ctx, P) {
        const ch = (ctx.canvas && ctx.canvas.height) || RH;
        if (!M.quiet) recalcLayout(ch);
        const biome = Math.floor((level - 1) / 2) % 4;
        const b = SURF_BIOMES[biome];

        // 1. Sky + sun glow + gentle rays
        ctx.drawImage(bgSurf(ch, biome), 0, 0);
        const sy = Math.min(b.sunY, Math.max(66, Math.round(ch * 0.3)));
        if (biome !== 2) {
          mgDiffuse(ctx, 138, sy, 52, 40, b.sun, 0.24, { core: 0.38 });
          drawSunRays(ctx, ch, M.gT, b.sunCore, 0.09);
        } else {
          mgDiffuse(ctx, 142, sy, 42, 34, '#70f0ff', 0.16, { core: 0.24 });
        }

        // Distant pixel seagulls
        for (let bi = 0; bi < 3; bi++) {
          const bx = ((bi * 68 + M.gT * (10 + bi * 3)) % 204) - 12;
          const by = 68 + bi * 18 + Math.round(Math.sin(M.gT * 3.2 + bi) * 2);
          const wing = (Math.floor(M.gT * 6 + bi) & 1) ? -1 : 1;
          const bcol = biome === 2 ? '#6ad8f0' : '#3a4a64';
          P.p(bx - 2, by + wing, bcol); P.p(bx - 1, by, bcol); P.p(bx, by + 1, bcol);
          P.p(bx + 1, by, bcol); P.p(bx + 2, by + wing, bcol);
        }

        // 2. Parallax volcanic islands
        const farScroll = Math.floor(camX * 0.08) % RW;
        const nearScroll = Math.floor(camX * 0.22) % RW;
        const islY = Math.round(baseY - 46);
        const farImg = islandLayer(biome, true);
        const nearImg = islandLayer(biome, false);
        ctx.drawImage(farImg, -farScroll, islY);
        ctx.drawImage(farImg, RW - farScroll, islY);
        ctx.drawImage(nearImg, -nearScroll, islY + 6);
        ctx.drawImage(nearImg, RW - nearScroll, islY + 6);

        // 3. Background parallax ocean swell
        for (let x = 0; x < RW; x++) {
          const by = Math.round(bgWaveY(camX * 0.5 + x));
          if (by < ch) {
            P.vl(x, by, ch - by, b.bgWave);
            P.hl(x, by, 1, b.bgCrest);
          }
        }

        // 4. Floating rings & golden bananas
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.got) continue;
          const sx = Math.round(it.wx - camX);
          const sy0 = Math.round(it.y + Math.sin(M.gT * 3.8 + it.bob) * 3);
          if (sx < -16 || sx > RW + 16) continue;
          if (it.kind === 'ring') {
            P.r(sx - 6, sy0 - 11, 12, 22, '#3b2433');
            P.r(sx - 5, sy0 - 10, 10, 20, '#ffd23a');
            P.r(sx - 3, sy0 - 8, 6, 16, b.sky[3]);
            P.p(sx - 4, sy0 - 9, '#fff8c8');
            P.p(sx + 3, sy0 + 7, '#e89020');
          } else {
            // Crisp pixel golden banana
            P.r(sx - 4, sy0 - 3, 8, 6, '#3b2433');
            P.r(sx - 3, sy0 - 2, 6, 4, '#ffd23a');
            P.p(sx - 2, sy0 - 3, '#fff6b0');
            P.p(sx - 3, sy0 + 1, '#e89820');
            P.p(sx + 3, sy0 - 2, '#5a3a1a');
            P.p(sx - 4, sy0 + 2, '#5a3a1a');
          }
        }

        // 5. Foreground rolling wave surface with layered pixel crests
        for (let x = 0; x < RW; x++) {
          const wy = Math.round(waveY(camX + x));
          if (wy >= ch) continue;
          const depth = ch - wy;
          const band1 = Math.min(depth, 7);
          const band2 = Math.min(Math.max(0, depth - 7), 18);
          P.vl(x, wy, band1, b.waterTop);
          if (band2 > 0) P.vl(x, wy + 7, band2, b.waterMid);
          if (depth > 25) P.vl(x, wy + 25, depth - 25, b.waterDeep);
          // Crisp animated white/bio crest line
          P.p(x, wy, b.crest);
          P.p(x, wy + 1, b.crestHi);
          if (((x + Math.floor(camX)) & 7) < 3) P.p(x, wy + 2, b.crest);
        }

        // Sun shimmer sparkles on water surface
        if (biome !== 2) {
          for (let k = 0; k < 5; k++) {
            const sx = 114 + ((k * 13 + Math.floor(M.gT * 18)) % 48);
            const sy0 = Math.round(waveY(camX + sx)) + 5 + (k % 3) * 7;
            if (sy0 < ch - 2) P.hl(sx, sy0, 4 + (k % 2) * 2, b.sunCore);
          }
        }

        // 6. Coral reef spikes (L2+)
        for (let i = 0; i < hazards.length; i++) {
          const hz = hazards[i];
          const sx = Math.round(hz.wx - camX);
          if (sx < -12 || sx > RW + 12) continue;
          const wyH = Math.round(waveY(hz.wx));
          P.r(sx - 5, wyH - 4, 10, 6, '#3b2433');
          P.r(sx - 4, wyH - 6, 3, 7, '#e84848');
          P.r(sx, wyH - 9, 4, 10, '#ff5c48');
          P.r(sx + 3, wyH - 5, 3, 6, '#d83848');
          P.p(sx + 1, wyH - 9, '#ffd0c0');
          P.p(sx - 3, wyH - 6, '#ffc0b0');
        }

        // 7. Cheeps lime-kelp patches (telegraphed glowing green slick)
        for (let i = 0; i < kelpPatches.length; i++) {
          const kp = kelpPatches[i];
          const sx = Math.round(kp.wx - camX);
          if (sx < -22 || sx > RW + 22) continue;
          const wyK = Math.round(waveY(kp.wx));
          P.r(sx - 12, wyK - 2, 24, 5, '#2b6a14');
          P.hl(sx - 11, wyK - 2, 22, '#7ee028');
          P.hl(sx - 8, wyK - 3, 16, '#d8ff72');
          const bob = Math.floor(M.gT * 8) & 1;
          P.p(sx - 7, wyK - 4 - bob, '#b8ff58');
          P.p(sx + 5, wyK - 5 + bob, '#e8ff9a');
        }

        // 8. Abibyan + Surfboard (upright drawM OR discrete 4-frame flip silhouettes)
        const blink = inv > 0 && (Math.floor(M.gT * 18) & 1);
        if (!blink) {
          if (onWave || flipState === 0) {
            drawBoard(P, px, py, boardTilt);
            const p = mp(0.5, { legs: 'stand', pose: 'idle' });
            if (moodT > 0 && mood === 'hurt') {
              p.pose = 'cover';
              p.eyes = { mode: 'dizzy' };
              p.mouth = 'wavy';
              p.ear = -1;
            } else if (!onWave) {
              p.pose = 'up';
              p.eyes = { mode: 'happy' };
              p.mouth = 'laugh';
              p.ear = 1;
            } else if (holding && waveSlope(camX + px) > 0.1) {
              p.legs = 'tuck';
              p.pose = 'wave';
              p.eyes = { mode: 'happy' };
              p.mouth = 'laugh';
              p.ear = 1;
            } else {
              p.eyes = { mode: 'open', look: [1, 0] };
              p.mouth = 'smile';
            }
            if (api.over_) {
              p.pose = 'idle';
              p.eyes = { mode: 'dizzy' };
              p.mouth = 'wavy';
            }
            drawM(ctx, p, Math.round(px), Math.round(py) - 2, sq);
          } else {
            drawFlipSprite(P, px, py, flipState);
          }
        }

        // 9. Spray particles
        for (let i = 0; i < sprays.length; i++) {
          const sp = sprays[i];
          ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0.2, 1);
          P.r(Math.round(sp.x), Math.round(sp.y), sp.sz, sp.sz, sp.c);
        }
        ctx.globalAlpha = 1;

        // 10. Curling animated white pixel foam wall chasing from the left
        const fxWall = Math.round(foamX);
        if (fxWall > -24) {
          const wyF = Math.round(waveY(camX + Math.max(0, fxWall)));
          const topY = Math.max(60, wyF - 38);
          for (let y = topY; y < ch; y++) {
            const prog = (y - topY) / Math.max(1, ch - topY);
            const curl = Math.round(Math.sin(y * 0.22 + M.gT * 10) * 3 + Math.sin(prog * Math.PI) * 14);
            const w = Math.max(0, fxWall + curl);
            if (w > 0) {
              P.hl(0, y, Math.max(0, w - 3), b.foamShade);
              P.hl(Math.max(0, w - 3), y, 3, b.foam);
            }
          }
          // Overhead curling lip puffs
          for (let i = 0; i < 4; i++) {
            const py0 = topY + i * 9 + Math.round(Math.sin(M.gT * 12 + i) * 2);
            const rx = Math.max(0, fxWall + 4 + (3 - i) * 2);
            P.r(rx - 6, py0 - 3, 10, 6, b.foam);
            P.hl(rx - 5, py0 - 3, 8, '#ffffff');
          }
        }
      },
      down() {
        holding = true;
      },
      up() {
        if (onWave && holding) {
          const wx = camX + px;
          const slope = waveSlope(wx);
          if (slope < 0.26) {
            launchFromWave(0);
          }
        }
        holding = false;
      },
      key(k, d) {
        if (k === 'Space' || k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter') {
          if (d) g.down();
          else g.up();
        }
      },
      st: () => ({
        x: px,
        y: py,
        vx,
        vy,
        onWave,
        flips: totalFlips,
        flipState,
        dist,
        levelDist,
        foamX,
        holding,
        inv,
      }),
    };

    return g;
  }

  return Surf;
});
