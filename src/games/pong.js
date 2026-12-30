'use strict';
MINI.register('pong', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, laterSfx, flt, easeOf, mp, drawM, mkSpring, gSpring, gSquish, mgSkyBand, mgDiffuse, drawSunRays, tile, api } = M;
  // =====================================================================
  // 5) Арканоид джунглей (pong) — jungle temple brick-smasher across 4
  // biomes: Mayan Ruins, Waterfall Shrine, Torch Temple, Crystal Cavern.
  // Drag X / A-D / Left-Right moves Abibyan behind the bamboo bumper.
  // Tap / secondTap / Space / Up triggers Power-Pop for SUPER SHOTS.
  // Every 3rd level features the Jungle Totem Idol Boss.
  // =====================================================================
  const WALL_L = 12, WALL_R = RW - 12;
  const GRID_X = 15, COLS = 8, BW = 17, BH = 10, GAP = 2;
  const CELL_W = BW + GAP, CELL_H = BH + GAP;
  const TOP_Y = 62;
  const BRICK_R = 4;
  const BALL_R = 3.5;

  const BIOME_SKIES = [
    ['#1b4540', '#23594a', '#2e6e4e', '#468a58', '#78ae68', '#c8dc92'], // Mayan Ruins
    ['#143046', '#1c445c', '#245d72', '#327b8a', '#5aa2a8', '#9fd2cc'], // Waterfall Shrine
    ['#2a161c', '#46211e', '#683022', '#8e4526', '#b86832', '#df9b4d'], // Torch Temple
    ['#110f28', '#1b1640', '#2a1f5c', '#3c2c7a', '#563c98', '#7c5cb8'], // Crystal Cavern
  ];
  const BIOME_STONE = [
    { d: '#35312c', b: '#5f5b4d', hi: '#8c8770', sh: '#433f36', moss: '#4a9e48', mossHi: '#7ad258', trim: '#c8a654' },
    { d: '#233238', b: '#455e66', hi: '#72949c', sh: '#2f434a', moss: '#38a898', mossHi: '#70e0cc', trim: '#78b8c0' },
    { d: '#331c1a', b: '#63382e', hi: '#965c48', sh: '#42231e', moss: '#c86a2a', mossHi: '#f4a848', trim: '#e0a244' },
    { d: '#1c1630', b: '#392f58', hi: '#645490', sh: '#261e40', moss: '#46c8e0', mossHi: '#a4f4ff', trim: '#d074e8' },
  ];

  function bgPong(ch, biome) {
    return once('bgPong_' + ch + '_' + biome, () => tile(RW, ch, (P) => {
      const b = biome % 4;
      const pal = BIOME_STONE[b];
      mgSkyBand(P, 0, ch, BIOME_SKIES[b]);
      // Distant stepped temple silhouette
      const silCol = ['#183430', '#163442', '#261316', '#161130'][b];
      const silHi = ['#265046', '#245264', '#3f2222', '#2a2252'][b];
      for (let i = 0; i < 3; i++) {
        const w = 132 - i * 28, x = Math.round((RW - w) / 2), y = TOP_Y + 40 - i * 16;
        P.r(x, y, w, ch - y, silCol);
        P.hl(x, y, w, silHi);
      }
      // Subtle masonry brick lines on background wall
      for (let y = TOP_Y; y < ch; y += 16) {
        const off = ((y / 16) & 1) ? 14 : 0;
        for (let x = WALL_L; x < WALL_R; x += 28) {
          P.hl(x + off, y, 22, silHi);
        }
      }
      // Biome-specific atmospheric details
      if (b === 0) {
        // Mayan hanging vines along upper arches
        for (let i = 0; i < 7; i++) {
          const vx = WALL_L + 10 + i * 22 + Math.floor(PX.hash(i, 1, 7) * 6);
          const vl = 18 + Math.floor(PX.hash(i, 2, 7) * 38);
          for (let y = TOP_Y; y < TOP_Y + vl; y += 3) {
            const dx = Math.round(Math.sin(y * 0.14 + i) * 1);
            P.r(vx + dx, y, 2, 3, y % 6 === 0 ? pal.mossHi : pal.moss);
          }
        }
      } else if (b === 1) {
        // Waterfall stone spouts
        const spouts = [42, 138];
        for (let i = 0; i < spouts.length; i++) {
          const sx = spouts[i];
          P.r(sx - 9, TOP_Y - 2, 18, ch - TOP_Y, '#1c4f66');
          P.r(sx - 6, TOP_Y - 2, 12, ch - TOP_Y, '#2e7d94');
          P.r(sx - 11, TOP_Y - 4, 22, 8, pal.d);
          P.r(sx - 10, TOP_Y - 3, 20, 6, pal.b);
          P.hl(sx - 10, TOP_Y - 3, 20, pal.hi);
        }
      } else if (b === 2) {
        // Carved sun-ring relief behind playfield
        const cx = 90, cy = TOP_Y + 76;
        P.circ(cx, cy, 42, '#3a1d1c');
        P.circ(cx, cy, 38, '#4e2620');
        P.circ(cx, cy, 28, '#381a18');
        for (let a = 0; a < 8; a++) {
          const rx = cx + Math.round(Math.cos(a * Math.PI / 4) * 33);
          const ry = cy + Math.round(Math.sin(a * Math.PI / 4) * 33);
          P.r(rx - 2, ry - 2, 4, 4, '#7d442a');
        }
      } else {
        // Crystal Cavern clusters
        const clusters = [
          [26, TOP_Y + 54, '#44d0e8', '#b0f8ff'],
          [150, TOP_Y + 46, '#d064e8', '#f6b8ff'],
          [34, ch - 82, '#c860e0', '#f4b0ff'],
          [144, ch - 96, '#3cc4e0', '#a4f4ff'],
          [90, TOP_Y + 116, '#5a60e0', '#b8c4ff'],
        ];
        for (let i = 0; i < clusters.length; i++) {
          const [cx, cy, c1, c2] = clusters[i];
          P.r(cx - 2, cy - 10, 4, 14, c1); P.r(cx - 1, cy - 9, 2, 10, c2);
          P.r(cx - 6, cy - 4, 3, 8, c1); P.p(cx - 5, cy - 3, c2);
          P.r(cx + 3, cy - 5, 3, 9, c1); P.p(cx + 4, cy - 4, c2);
        }
      }
      // Top temple lintel (clear boundary at TOP_Y)
      P.r(0, TOP_Y - 12, RW, 12, pal.d);
      P.r(0, TOP_Y - 11, RW, 9, pal.b);
      P.hl(0, TOP_Y - 11, RW, pal.hi);
      P.hl(0, TOP_Y - 3, RW, pal.sh);
      for (let x = 10; x < RW - 10; x += 20) {
        P.r(x, TOP_Y - 9, 10, 5, pal.sh);
        P.r(x + 2, TOP_Y - 8, 6, 3, pal.trim);
      }
      // Carved stone side pillars
      for (let side = 0; side < 2; side++) {
        const px0 = side === 0 ? 0 : WALL_R;
        P.r(px0, TOP_Y - 2, WALL_L, ch - TOP_Y + 2, pal.d);
        P.r(px0 + (side === 0 ? 1 : 2), TOP_Y, WALL_L - 3, ch - TOP_Y, pal.b);
        P.vl(px0 + (side === 0 ? WALL_L - 3 : 2), TOP_Y, ch - TOP_Y, pal.hi);
        P.vl(px0 + (side === 0 ? WALL_L - 1 : 0), TOP_Y, ch - TOP_Y, pal.d);
        for (let y = TOP_Y + 12; y < ch; y += 22) {
          P.hl(px0 + 1, y, WALL_L - 2, pal.d);
          P.hl(px0 + 1, y + 1, WALL_L - 2, pal.hi);
          if (PX.hash(side, y, 13) > 0.42) {
            P.r(px0 + (side === 0 ? 2 : 3), y - 2, 5, 3, pal.moss);
            P.p(px0 + (side === 0 ? 3 : 4), y - 2, pal.mossHi);
          }
        }
      }
      // Stone floor strip near bottom safe margin
      P.r(WALL_L, ch - 18, WALL_R - WALL_L, 18, pal.d);
      P.r(WALL_L, ch - 17, WALL_R - WALL_L, 17, pal.sh);
      P.hl(WALL_L, ch - 17, WALL_R - WALL_L, pal.hi);
      for (let x = WALL_L + 4; x < WALL_R - 4; x += 18) {
        P.r(x, ch - 14, 14, 10, pal.b);
        P.hl(x, ch - 14, 14, pal.hi);
      }
    }));
  }

  function brickSprite(type, hp, maxHp) {
    const key = 'pgBr_' + type + '_' + hp + '_' + maxHp;
    return once(key, () => tile(BW, BH, (P) => {
      if (type === 'wood') {
        P.r(0, 0, BW, BH, '#331e14');
        P.r(1, 1, BW - 2, BH - 2, '#b87638');
        P.hl(1, 1, BW - 2, '#e8ae62');
        P.hl(1, BH - 2, BW - 2, '#7d4a20');
        P.hl(2, 4, BW - 4, '#9a5f2a');
        P.p(3, 6, '#845022'); P.p(12, 3, '#845022');
        P.r(2, 2, 1, 1, '#f4d28c'); P.r(BW - 3, 2, 1, 1, '#f4d28c');
      } else if (type === 'stone') {
        P.r(0, 0, BW, BH, '#20262a');
        P.r(1, 1, BW - 2, BH - 2, hp >= 2 ? '#6b7e78' : '#586660');
        P.hl(1, 1, BW - 2, '#9ab2a8');
        P.hl(1, BH - 2, BW - 2, '#404e48');
        // Moss patches
        P.r(2, 1, 4, 2, '#4da64c'); P.p(3, 1, '#86e068');
        P.r(BW - 5, 2, 3, 2, '#4da64c');
        if (hp === 1) {
          // Visible cracks when damaged
          P.line(4, 2, 8, 5, '#1d2224');
          P.line(8, 5, 6, 8, '#1d2224');
          P.line(8, 5, 13, 7, '#1d2224');
          P.p(9, 4, '#b8cec4');
        }
      } else if (type === 'tnt') {
        P.r(0, 0, BW, BH, '#2b1214');
        P.r(1, 1, BW - 2, BH - 2, '#cf3d32');
        P.hl(1, 1, BW - 2, '#ff7b5c');
        P.hl(1, BH - 2, BW - 2, '#8a1e1a');
        // Dark crate straps
        P.r(1, 3, BW - 2, 1, '#3b1c18');
        P.r(1, BH - 4, BW - 2, 1, '#3b1c18');
        // Yellow banana icon in center
        P.r(5, 4, 7, 3, '#3b1c18');
        P.p(6, 5, '#ffd23a'); P.p(7, 4, '#ffe678'); P.p(8, 4, '#ffd23a'); P.p(9, 5, '#ffd23a'); P.p(10, 5, '#e8a818');
      } else if (type === 'gold') {
        P.r(0, 0, BW, BH, '#3b2410');
        P.r(1, 1, BW - 2, BH - 2, '#f0b828');
        P.hl(1, 1, BW - 2, '#fff09c');
        P.hl(1, BH - 2, BW - 2, '#b07212');
        P.r(4, 3, BW - 8, 4, '#ffe066');
        P.r(5, 4, BW - 10, 2, '#c88618');
        P.p(7, 4, '#fff8c8'); P.p(8, 4, '#fff8c8');
      }
    }));
  }

  function makePattern(L) {
    const out = [];
    const pat = (L - 1) % 4;
    const isBoss = (L % 3 === 0);
    if (isBoss) {
      // Compact flanks + top gold/TNT for boss arena
      const cells = [
        [0, 0, 'gold'], [7, 0, 'gold'],
        [0, 1, 'stone'], [7, 1, 'stone'],
        [0, 2, 'tnt'], [7, 2, 'tnt'],
        [1, 0, 'wood'], [6, 0, 'wood'],
      ];
      for (let i = 0; i < cells.length; i++) {
        const [c, r, t] = cells[i];
        out.push(mkBrick(c, r, t));
      }
      return out;
    }
    const rows = pat === 0 ? [
      'swwgwwgs',
      'wtwwwwwt',
      'wwwwwwww',
    ] : pat === 1 ? [
      'swsggsws',
      'wtsssswt',
      'wwswwsww',
      '.wwwwww.',
    ] : pat === 2 ? [
      'gswttwsg',
      'swwwwwws',
      'wwtggwww',
    ] : [
      'ssgwwgss',
      'wtwwwwtw',
      '.swwwws.',
      '..wggw..',
    ];
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = rows[r][c];
        if (!ch || ch === '.') continue;
        const type = ch === 's' ? 'stone' : ch === 't' ? 'tnt' : ch === 'g' ? 'gold' : 'wood';
        out.push(mkBrick(c, r, type));
      }
    }
    // Keep arena compact: 16..26 bricks
    while (out.length > 26) out.pop();
    return out;
  }

  function mkBrick(c, r, type) {
    return {
      c, r,
      x: GRID_X + c * CELL_W,
      y: TOP_Y + 12 + r * CELL_H,
      w: BW, h: BH,
      type,
      hp: type === 'stone' ? 2 : 1,
      maxHp: type === 'stone' ? 2 : 1,
      slime: false, slimeT: 0,
      hitFlash: 0,
      popSq: mkSpring(),
    };
  }

  function Pong() {
    const tall = !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const ch = tall ? cv.height : RH;
    const padY = tall ? ch - 36 : RH - 34;

    let level = 1, biome = 0;
    let px = 90, basePw = 42, pw = 42, padDrag = false;
    let powerPop = 0, popCd = 0;
    let fireT = 0, wideT = 0;
    let noHitT = 0, hurtInv = 0;
    let mood = null, moodT = 0;
    let abSq = mkSpring(), padSq = mkSpring();
    let balls = [], bricks = [], caps = [], pellets = [], chips = [], flies = [];
    let boss = null;
    let keys = { l: false, r: false };
    let totalBricks = 1;
    let levelClearT = 0;
    let serveDelay = 0;
    let popFlash = 0;
    let cheepsSlimeT = 0;
    let bossHitFlash = 0;

    function initFlies() {
      flies = [];
      for (let i = 0; i < 10; i++) {
        flies.push({
          x: rnd(WALL_L + 8, WALL_R - 8),
          y: rnd(TOP_Y + 14, padY - 18),
          vx: rnd(-8, 8), vy: rnd(-6, 6),
          ph: rnd(0, 6.28),
        });
      }
    }

    function baseBallSpeed(L) {
      const e = easeOf('pong');
      return Math.min(188, 128 + (L - 1) * 7) * (1 - e * 0.22);
    }

    function paddleWidthFor(L) {
      const e = easeOf('pong');
      const raw = Math.max(36, 44 - Math.floor((L - 1) / 3) * 2);
      return Math.round(raw * (1 + e * 0.24));
    }

    function spawnBall(stuck, x0, y0, vx0, vy0) {
      const sp = baseBallSpeed(level);
      const ang = rnd(-0.42, 0.42);
      const b = {
        x: x0 !== undefined ? x0 : px,
        y: y0 !== undefined ? y0 : padY - 6,
        vx: vx0 !== undefined ? vx0 : Math.sin(ang) * sp,
        vy: vy0 !== undefined ? vy0 : -Math.cos(ang) * sp,
        stuck: !!stuck,
        superLeft: 0,
        trail: [],
      };
      balls.push(b);
      return b;
    }

    function setupLevel(L) {
      level = L;
      biome = (L - 1) % 4;
      basePw = paddleWidthFor(L);
      pw = wideT > 0 ? Math.min(72, basePw + 18) : basePw;
      px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
      bricks = makePattern(L);
      totalBricks = Math.max(1, bricks.length);
      caps = [];
      pellets = [];
      chips = [];
      balls = [];
      noHitT = 0;
      levelClearT = 0;
      serveDelay = 0.85;
      bossHitFlash = 0;
      if (L % 3 === 0) {
        const e = easeOf('pong');
        const maxHp = 10 + Math.min(10, Math.floor(L / 3) * 2);
        boss = {
          x: 90, y: TOP_Y + 38,
          w: 56, h: 36,
          hp: maxHp, maxHp,
          dir: 1, vx: 22 + Math.min(20, L * 1.4),
          shields: [
            { x: 58, y: TOP_Y + 64, w: 28, h: 7, vx: 38 * (1 - e * 0.25), dir: 1 },
            { x: 122, y: TOP_Y + 76, w: 28, h: 7, vx: 44 * (1 - e * 0.25), dir: -1 },
          ],
          teleT: 0,
          fireCd: 2.1,
          pelletSpd: (92 + Math.min(34, L * 3)) * (1 - e * 0.22),
          sq: mkSpring(),
        };
        api.prog(0);
      } else {
        boss = null;
        api.prog(0);
      }
      spawnBall(true);
      initFlies();
    }

    function launchStuckBalls() {
      let did = false;
      const sp = baseBallSpeed(level);
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (!b.stuck) continue;
        const offset = clamp((b.x - px) / (pw / 2), -0.6, 0.6);
        const ang = offset * 0.55 + rnd(-0.22, 0.22);
        b.vx = Math.sin(ang) * sp;
        b.vy = -Math.cos(ang) * sp;
        b.stuck = false;
        did = true;
      }
      if (did) {
        snd('whoosh');
        gSquish(padSq, 1.12, 0.88);
        api.dust(px, padY - 3, '#fff0b8', 3);
      }
      return did;
    }

    function triggerPowerPop() {
      if (launchStuckBalls()) return;
      if (popCd > 0) return;
      powerPop = 0.18;
      popCd = 0.45;
      popFlash = 0.2;
      gSquish(padSq, 1.18, 0.82);
      gSquish(abSq, 0.9, 1.14);
      snd('jump');
      api.ring(px, padY - 2, 4, 18, '#ffe066', 0.22, 0.45);
      // Check immediate catch if orb is hovering right at paddle
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (b.stuck) continue;
        if (Math.abs(b.x - px) <= pw / 2 + BALL_R + 4 && b.y >= padY - 14 && b.y <= padY + 6 && b.vy > -20) {
          igniteSuper(b);
        }
      }
    }

    function igniteSuper(b) {
      const sp = baseBallSpeed(level) * 1.16;
      const offset = clamp((b.x - px) / (pw / 2), -0.82, 0.82);
      const ang = offset * 0.95;
      b.vx = Math.sin(ang) * sp;
      b.vy = -Math.max(0.45 * sp, Math.cos(ang) * sp);
      b.y = padY - BALL_R - 2;
      b.superLeft = 2;
      mood = 'happy'; moodT = 0.5;
      api.hitStop(0.036);
      api.shake(3.0);
      api.kick(0, -2);
      api.ring(b.x, b.y, 4, 24, '#ffffff', 0.28, 0.8);
      api.stars(b.x, b.y, '#ffe066', 8);
      api.popnum(b.x, b.y - 8, 'СУПЕР!', '#fff078', 0.65);
      api.bonus(1, b.x, b.y - 16);
      snd('combo', 4);
    }

    function spawnCap(x, y) {
      const kind = pick(['multi', 'fire', 'wide']);
      caps.push({ x, y, vy: 52, kind, ph: rnd(0, 6.28) });
    }

    function spawnChips(x, y, type, n) {
      const pal = type === 'wood' ? ['#b87638', '#e8ae62', '#7d4a20']
        : type === 'stone' ? ['#6b7e78', '#9ab2a8', '#4da64c']
        : type === 'tnt' ? ['#cf3d32', '#ff7b5c', '#ffd23a']
        : ['#f0b828', '#fff09c', '#c88618'];
      const cnt = n || 5;
      for (let i = 0; i < cnt; i++) {
        chips.push({
          x: x + rnd(-4, 4), y: y + rnd(-3, 3),
          vx: rnd(-55, 55), vy: rnd(-82, -18),
          c: pick(pal), sz: pick([2, 3]),
          life: rnd(0.35, 0.62),
        });
      }
    }

    function destroyBrick(idx, fromBlast) {
      const br = bricks[idx];
      if (!br) return;
      bricks.splice(idx, 1);
      const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
      noHitT = 0;
      spawnChips(cx, cy, br.type, br.type === 'tnt' ? 9 : 6);
      api.dust(cx, cy, br.type === 'stone' ? '#b8cec4' : '#f4e0a8', 4);
      if (br.type === 'gold') {
        api.stars(cx, cy, '#ffe066', 7);
        api.ring(cx, cy, 3, 20, '#ffd23a', 0.3, 0.7);
        api.bonus(1, cx, cy - 6);
        snd('coin');
      } else if (br.type === 'tnt') {
        api.hitStop(0.04);
        api.shake(4.5);
        api.kick(0, 2.5);
        api.ring(cx, cy, 4, 34, '#ff8838', 0.36, 0.85);
        api.stars(cx, cy, '#ffd23a', 10);
        api.popnum(cx, cy - 4, 'БАБАХ!', '#ffae42', 0.65);
        api.bonus(1, cx, cy - 12);
        snd('boom');
        // 3x3 cluster blast (reference-based so chain reactions never shift indices)
        const blast = [];
        for (let j = bricks.length - 1; j >= 0; j--) {
          const nb = bricks[j];
          if (Math.abs(nb.c - br.c) <= 1 && Math.abs(nb.r - br.r) <= 1) blast.push(nb);
        }
        for (let k = 0; k < blast.length; k++) {
          const j = bricks.indexOf(blast[k]);
          if (j >= 0) destroyBrick(j, true);
        }
      } else {
        snd(fromBlast ? 'crate' : 'pop');
        api.popnum(cx, cy - 2, '+1', '#fff4c4', 0.4);
      }
      if (!fromBlast && M.rng() < 0.26) spawnCap(cx, cy);
      if (!boss) api.prog(clamp(1 - bricks.length / totalBricks, 0, 1));
    }

    function damageBrick(idx, b, isFire, isSuper) {
      const br = bricks[idx];
      if (!br) return;
      noHitT = 0;
      const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
      if (br.slime) {
        br.slime = false;
        api.stars(cx, cy, '#8aff5a', 5);
      }
      if (isFire || isSuper || br.hp <= 1 || br.type === 'tnt') {
        destroyBrick(idx, false);
      } else {
        br.hp--;
        br.hitFlash = 0.14;
        gSquish(br.popSq, 1.16, 0.84);
        spawnChips(cx, cy, br.type, 4);
        api.stars(cx, cy, '#d0e8c8', 3);
        api.hitStop(0.018);
        api.shake(1.6);
        snd('clank');
      }
      if (!boss && bricks.length === 0 && levelClearT <= 0) {
        levelClearT = 0.35;
        mood = 'happy'; moodT = 0.9;
      }
    }

    function damageBoss(b, amt) {
      if (!boss) return;
      noHitT = 0;
      boss.hp = Math.max(0, boss.hp - amt);
      bossHitFlash = 0.14;
      gSquish(boss.sq, 1.12, 0.88);
      api.hitStop(0.028);
      api.shake(3.0);
      api.stars(b.x, b.y, '#ffe066', 6);
      api.ring(boss.x, boss.y, 4, 28, '#ffd23a', 0.26, 0.65);
      api.popnum(boss.x + rnd(-10, 10), boss.y - 12, '-' + amt, '#ffde59', 0.55);
      snd('crate');
      api.prog(clamp(1 - boss.hp / boss.maxHp, 0, 1));
      if (boss.hp <= 0) {
        api.hitStop(0.055);
        api.shake(5.5);
        api.stars(boss.x, boss.y, '#ffe066', 14);
        api.ring(boss.x, boss.y, 6, 48, '#fff078', 0.45, 0.75);
        api.bonus(2, boss.x, boss.y - 10);
        spawnChips(boss.x, boss.y, 'gold', 12);
        snd('boom');
        boss = null;
        levelClearT = 0.45;
        mood = 'happy'; moodT = 1.0;
      }
    }

    function applyCap(kind) {
      snd('power');
      api.ring(px, padY - 2, 4, 24, kind === 'fire' ? '#ff7b32' : kind === 'wide' ? '#58e882' : '#ffe066', 0.32, 0.6);
      mood = 'happy'; moodT = 0.55;
      gSquish(abSq, 0.88, 1.14);
      if (kind === 'multi') {
        api.popnum(px, padY - 12, 'ШАРЫ ×3!', '#ffe066', 0.75);
        const src = balls[0] || { x: px, y: padY - 8, vx: 30, vy: -baseBallSpeed(level) };
        const sp = baseBallSpeed(level);
        while (balls.length < 3) {
          const ang = (balls.length === 1 ? -0.45 : 0.45) + rnd(-0.12, 0.12);
          spawnBall(false, src.x, src.y, Math.sin(ang) * sp, -Math.max(0.55 * sp, Math.cos(ang) * sp));
        }
      } else if (kind === 'fire') {
        fireT = 5.0;
        api.popnum(px, padY - 12, 'ОГОНЬ 5с!', '#ff8838', 0.75);
      } else if (kind === 'wide') {
        wideT = 8.0;
        pw = Math.min(72, basePw + 18);
        px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
        api.popnum(px, padY - 12, 'ШИРЕ 8с!', '#72f094', 0.75);
      }
    }

    function ensureMinVertical(b) {
      const sp = Math.hypot(b.vx, b.vy) || baseBallSpeed(level);
      const minVy = sp * 0.28;
      if (Math.abs(b.vy) < minVy) {
        const sgnY = b.vy >= 0 ? 1 : -1;
        const sgnX = b.vx >= 0 ? 1 : -1;
        b.vy = sgnY * minVy;
        b.vx = sgnX * Math.sqrt(Math.max(1, sp * sp - b.vy * b.vy));
      }
    }

    function stepBall(b, dt) {
      if (b.stuck) {
        b.x = px;
        b.y = padY - BALL_R - 2.5;
        return false;
      }
      // Anti-stall gentle homing toward nearest brick or boss after 7s without a hit
      if (noHitT >= 7.0) {
        let tx = null, ty = null, best = 1e9;
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          const dx = br.x + br.w / 2 - b.x, dy = br.y + br.h / 2 - b.y;
          const d = dx * dx + dy * dy;
          if (d < best) { best = d; tx = br.x + br.w / 2; ty = br.y + br.h / 2; }
        }
        if (boss) {
          tx = boss.x; ty = boss.y;
        }
        if (tx !== null) {
          const sp = Math.hypot(b.vx, b.vy) || baseBallSpeed(level);
          const d = Math.hypot(tx - b.x, ty - b.y) || 1;
          const steer = Math.min(1, dt * 1.4);
          b.vx = b.vx + ((tx - b.x) / d * sp - b.vx) * steer;
          b.vy = b.vy + ((ty - b.y) / d * sp - b.vy) * steer;
          const nsp = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / nsp) * sp;
          b.vy = (b.vy / nsp) * sp;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Side temple walls
      if (b.x - BALL_R < WALL_L) {
        b.x = WALL_L + BALL_R;
        b.vx = Math.abs(b.vx);
        snd('tick');
        api.dust(WALL_L + 1, b.y, '#d8d0b8', 2);
      } else if (b.x + BALL_R > WALL_R) {
        b.x = WALL_R - BALL_R;
        b.vx = -Math.abs(b.vx);
        snd('tick');
        api.dust(WALL_R - 1, b.y, '#d8d0b8', 2);
      }
      // Top temple lintel
      if (b.y - BALL_R < TOP_Y) {
        b.y = TOP_Y + BALL_R;
        b.vy = Math.abs(b.vy);
        snd('tick');
        api.dust(b.x, TOP_Y + 1, '#d8d0b8', 2);
      }

      // Paddle collision
      const pTop = padY - (powerPop > 0 ? 6 : 3);
      if (b.vy > 0 && b.y + BALL_R >= pTop && b.y - BALL_R <= padY + 6 &&
          b.x + BALL_R >= px - pw / 2 - 2 && b.x - BALL_R <= px + pw / 2 + 2) {
        if (powerPop > 0) {
          igniteSuper(b);
        } else {
          const sp = baseBallSpeed(level);
          const off = clamp((b.x - px) / (pw / 2), -0.92, 0.92);
          const ang = off * 1.05;
          b.vx = Math.sin(ang) * sp;
          b.vy = -Math.max(0.38 * sp, Math.cos(ang) * sp);
          b.y = pTop - BALL_R;
          gSquish(padSq, 1.14, 0.86);
          gSquish(abSq, 0.92, 1.1);
          snd('bounce');
          api.dust(b.x, pTop, '#f0d898', 3);
        }
      }

      // Boss shield paddles & boss body
      if (boss) {
        for (let s = 0; s < boss.shields.length; s++) {
          const sh = boss.shields[s];
          if (b.x + BALL_R >= sh.x - sh.w / 2 && b.x - BALL_R <= sh.x + sh.w / 2 &&
              b.y + BALL_R >= sh.y - sh.h / 2 && b.y - BALL_R <= sh.y + sh.h / 2) {
            if (b.superLeft > 0) {
              b.superLeft--;
              api.stars(b.x, b.y, '#fff078', 5);
              snd('crate');
            } else {
              const overlapTop = (b.y + BALL_R) - (sh.y - sh.h / 2);
              const overlapBot = (sh.y + sh.h / 2) - (b.y - BALL_R);
              if (overlapTop < overlapBot) { b.y = sh.y - sh.h / 2 - BALL_R; b.vy = -Math.abs(b.vy); }
              else { b.y = sh.y + sh.h / 2 + BALL_R; b.vy = Math.abs(b.vy); }
              b.vx += (b.x - sh.x) * 1.4;
              snd('clank');
              api.dust(b.x, b.y, '#d0a868', 3);
            }
          }
        }
        if (boss && b.x + BALL_R >= boss.x - boss.w / 2 && b.x - BALL_R <= boss.x + boss.w / 2 &&
            b.y + BALL_R >= boss.y - boss.h / 2 && b.y - BALL_R <= boss.y + boss.h / 2) {
          const amt = (b.superLeft > 0 || fireT > 0) ? 2 : 1;
          if (b.superLeft > 0) b.superLeft--;
          damageBoss(b, amt);
          // Bounce away from totem
          const dx = b.x - (boss ? boss.x : 90), dy = b.y - (boss ? boss.y : TOP_Y + 38);
          if (Math.abs(dx) / 28 > Math.abs(dy) / 18) {
            b.vx = dx >= 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
          } else {
            b.vy = dy >= 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
          }
        }
      }

      // Brick collisions
      for (let i = bricks.length - 1; i >= 0; i--) {
        const br = bricks[i];
        const nearX = clamp(b.x, br.x, br.x + br.w);
        const nearY = clamp(b.y, br.y, br.y + br.h);
        const dx = b.x - nearX, dy = b.y - nearY;
        if (dx * dx + dy * dy <= BALL_R * BALL_R) {
          const pierceFire = (fireT > 0 && br.type === 'wood');
          const pierceSuper = (b.superLeft > 0);
          damageBrick(i, b, fireT > 0, pierceSuper);
          if (pierceSuper) {
            b.superLeft--;
            api.stars(b.x, b.y, '#ffffff', 4);
          } else if (!pierceFire) {
            if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
            else b.vy = -b.vy;
          }
          break;
        }
      }

      ensureMinVertical(b);
      return b.y - BALL_R > ch + 4;
    }

    const g = {
      snapY: 96,
      cheepsAnchor() {
        if (bricks.length > 0) {
          const target = bricks[bricks.length - 1];
          return { x: target.x < 90 ? WALL_L : WALL_R, y: target.y + target.h / 2 };
        }
        return { x: WALL_R, y: TOP_Y + 46 };
      },
      cheepsApply(ev) {
        const side = (ev && ev.side) || 1;
        // Put glowing slime bumper on 1 brick if available, else nudge orb horizontally (never straight down)
        if (bricks.length > 0 && cheepsSlimeT <= 0) {
          const br = pick(bricks);
          br.slime = true;
          br.slimeT = 5.5;
          cheepsSlimeT = 5.5;
          api.stars(br.x + br.w / 2, br.y + br.h / 2, '#9aff5c', 5);
          return { pawTarget: { x: br.x + br.w / 2, y: br.y + br.h / 2 } };
        }
        if (balls.length > 0 && !balls[0].stuck) {
          const b = balls[0];
          b.vx += side * 28;
          if (b.vy > 0) b.vy = Math.max(-b.vy * 0.25, b.vy * 0.65);
          ensureMinVertical(b);
          api.stars(b.x, b.y, '#9aff5c', 4);
          return { pawTarget: { x: b.x, y: b.y } };
        }
        return null;
      },
      init(L) {
        px = 90;
        fireT = 0; wideT = 0; powerPop = 0; popCd = 0; hurtInv = 0; popFlash = 0;
        mood = null; moodT = 0; cheepsSlimeT = 0;
        padDrag = false; keys = { l: false, r: false };
        abSq = mkSpring(); padSq = mkSpring();
        setupLevel(L);
      },
      onLevel(L) {
        setupLevel(L);
      },
      demo() {
        // Vibrant mid-smash scene with glowing orb, flying brick crumbs, and falling power-up
        setupLevel(1);
        bricks = [];
        const demoRows = [
          'swwgwwgs',
          'wt.ww.wt',
          'w.s..s.w',
        ];
        for (let r = 0; r < demoRows.length; r++) {
          for (let c = 0; c < COLS; c++) {
            const ch0 = demoRows[r][c];
            if (ch0 === '.') continue;
            const br = mkBrick(c, r, ch0 === 's' ? 'stone' : ch0 === 't' ? 'tnt' : ch0 === 'g' ? 'gold' : 'wood');
            if (r === 2 && (c === 2 || c === 5)) br.hp = 1; // visibly cracked mossy stone
            bricks.push(br);
          }
        }
        totalBricks = bricks.length;
        px = 94;
        balls = [{
          x: 108, y: TOP_Y + 62, vx: 72, vy: -96, stuck: false, superLeft: 1,
          trail: [
            { x: 103, y: TOP_Y + 68 },
            { x: 98, y: TOP_Y + 74 },
            { x: 92, y: TOP_Y + 80 },
            { x: 86, y: TOP_Y + 86 },
          ],
        }];
        caps = [{ x: 64, y: TOP_Y + 104, vy: 50, kind: 'fire', ph: 1.2 }];
        chips = [
          { x: 96, y: TOP_Y + 34, vx: -34, vy: -42, c: '#e8ae62', sz: 3, life: 0.5 },
          { x: 112, y: TOP_Y + 30, vx: 42, vy: -50, c: '#ffd23a', sz: 2, life: 0.55 },
          { x: 104, y: TOP_Y + 42, vx: 18, vy: -22, c: '#cf3d32', sz: 3, life: 0.45 },
          { x: 88, y: TOP_Y + 38, vx: -22, vy: -18, c: '#9ab2a8', sz: 2, life: 0.5 },
        ];
        fireT = 0;
        wideT = 0;
        powerPop = 0.08;
      },
      update(dt) {
        dt = Math.min(dt, 0.05);
        gSpring(abSq, 1, 1, 0, dt);
        gSpring(padSq, 1, 1, 0, dt);
        if (moodT > 0) moodT -= dt;
        if (powerPop > 0) powerPop = Math.max(0, powerPop - dt);
        if (popCd > 0) popCd = Math.max(0, popCd - dt);
        if (popFlash > 0) popFlash = Math.max(0, popFlash - dt);
        if (hurtInv > 0) hurtInv = Math.max(0, hurtInv - dt);
        if (bossHitFlash > 0) bossHitFlash = Math.max(0, bossHitFlash - dt);
        if (cheepsSlimeT > 0) cheepsSlimeT = Math.max(0, cheepsSlimeT - dt);
        if (fireT > 0) fireT = Math.max(0, fireT - dt);
        if (wideT > 0) {
          wideT = Math.max(0, wideT - dt);
          if (wideT <= 0) {
            pw = basePw;
            px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
          }
        }
        // Keyboard paddle movement
        const pSpd = 152;
        if (keys.l) px -= pSpd * dt;
        if (keys.r) px += pSpd * dt;
        px = clamp(px, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);

        // Update bricks animations
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt);
          if (br.slime) { br.slimeT -= dt; if (br.slimeT <= 0) br.slime = false; }
          gSpring(br.popSq, 1, 1, 0, dt);
        }

        // Handle short auto-serve so play never stalls
        if (serveDelay > 0) {
          serveDelay -= dt;
          if (serveDelay <= 0) launchStuckBalls();
        }

        // Level clear transition
        if (levelClearT > 0) {
          levelClearT -= dt;
          if (levelClearT <= 0) { api.levelUp(); return; }
        }

        // Boss AI
        if (boss) {
          gSpring(boss.sq, 1, 1, 0, dt);
          boss.x += boss.dir * boss.vx * dt;
          if (boss.x - boss.w / 2 < WALL_L + 4) { boss.x = WALL_L + 4 + boss.w / 2; boss.dir = 1; }
          if (boss.x + boss.w / 2 > WALL_R - 4) { boss.x = WALL_R - 4 - boss.w / 2; boss.dir = -1; }
          for (let s = 0; s < boss.shields.length; s++) {
            const sh = boss.shields[s];
            sh.x += sh.dir * sh.vx * dt;
            if (sh.x - sh.w / 2 < WALL_L + 2) { sh.x = WALL_L + 2 + sh.w / 2; sh.dir = 1; }
            if (sh.x + sh.w / 2 > WALL_R - 2) { sh.x = WALL_R - 2 - sh.w / 2; sh.dir = -1; }
          }
          if (boss.teleT > 0) {
            boss.teleT -= dt;
            if (boss.teleT <= 0) {
              // Drop telegraphed vine-pellet
              pellets.push({ x: boss.x - 10, y: boss.y + 12, vy: boss.pelletSpd, ph: 0 });
              if (level >= 6) pellets.push({ x: boss.x + 10, y: boss.y + 12, vy: boss.pelletSpd * 0.94, ph: 1.5 });
              snd('whoosh');
              boss.fireCd = Math.max(1.4, 2.5 - level * 0.08);
            }
          } else {
            boss.fireCd -= dt;
            if (boss.fireCd <= 0) boss.teleT = 0.65;
          }
        }

        // Pellets
        for (let i = pellets.length - 1; i >= 0; i--) {
          const pl = pellets[i];
          pl.y += pl.vy * dt;
          pl.ph += dt * 10;
          if (hurtInv <= 0 && pl.y + 3 >= padY - 3 && pl.y - 3 <= padY + 6 &&
              Math.abs(pl.x - px) <= pw / 2 + 1) {
            pellets.splice(i, 1);
            hurtInv = 1.1;
            mood = 'hurt'; moodT = 0.65;
            api.dust(px, padY, '#68b848', 5);
            if (api.hurt()) return;
            continue;
          }
          if (pl.y > ch + 6) pellets.splice(i, 1);
        }

        // Power-up capsules
        for (let i = caps.length - 1; i >= 0; i--) {
          const cp = caps[i];
          cp.y += cp.vy * dt;
          cp.ph += dt * 6;
          if (cp.y + 5 >= padY - 4 && cp.y - 5 <= padY + 8 && Math.abs(cp.x - px) <= pw / 2 + 5) {
            caps.splice(i, 1);
            applyCap(cp.kind);
            continue;
          }
          if (cp.y > ch + 8) caps.splice(i, 1);
        }

        // Flying brick crumbs
        for (let i = chips.length - 1; i >= 0; i--) {
          const c = chips[i];
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 220 * dt;
          c.life -= dt;
          if (c.life <= 0) chips.splice(i, 1);
        }

        // Drifting jungle fireflies
        for (let i = 0; i < flies.length; i++) {
          const f = flies[i];
          f.ph += dt * 3.2;
          f.x += (f.vx + Math.sin(f.ph) * 6) * dt;
          f.y += (f.vy + Math.cos(f.ph * 0.8) * 5) * dt;
          if (f.x < WALL_L + 4) { f.x = WALL_L + 4; f.vx = Math.abs(f.vx); }
          if (f.x > WALL_R - 4) { f.x = WALL_R - 4; f.vx = -Math.abs(f.vx); }
          if (f.y < TOP_Y + 6) { f.y = TOP_Y + 6; f.vy = Math.abs(f.vy); }
          if (f.y > padY - 12) { f.y = padY - 12; f.vy = -Math.abs(f.vy); }
        }

        // Ball updates (sub-stepped for framerate independence)
        let flyingAny = false;
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          if (!b.stuck) flyingAny = true;
          const steps = b.stuck ? 1 : Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 3.0));
          const sdt = dt / steps;
          let lost = false;
          for (let s = 0; s < steps; s++) {
            if (stepBall(b, sdt)) { lost = true; break; }
            if (levelClearT > 0) break;
          }
          if (!b.stuck) {
            b.trail.unshift({ x: b.x, y: b.y });
            if (b.trail.length > (fireT > 0 || b.superLeft > 0 ? 7 : 5)) b.trail.pop();
          }
          if (lost) balls.splice(i, 1);
        }
        if (flyingAny && levelClearT <= 0) noHitT += dt;
        else if (!flyingAny) noHitT = 0;

        if (balls.length === 0 && levelClearT <= 0) {
          mood = 'hurt'; moodT = 0.7;
          if (api.hurt()) return;
          fireT = 0;
          spawnBall(true);
          serveDelay = 1.25;
        }
      },
      render(ctx, P) {
        const t = M.gT || 0;
        const b = biome % 4;
        ctx.drawImage(bgPong(ch, biome), 0, 0);

        // Biome live ambient animation
        if (b === 0 && !M.quiet) {
          drawSunRays(ctx, 24, TOP_Y, 130, ch - TOP_Y, '#fff2b0', 0.08, 3);
        } else if (b === 1) {
          // Animated waterfall foam stripes
          const spouts = [42, 138];
          for (let i = 0; i < spouts.length; i++) {
            const sx = spouts[i];
            for (let y = TOP_Y + 4; y < ch - 18; y += 12) {
              const fy = TOP_Y + 4 + ((y - TOP_Y - 4 + Math.floor(t * 48)) % Math.max(12, ch - TOP_Y - 22));
              P.r(sx - 4, fy, 2, 5, '#8ee8f4');
              P.r(sx + 2, fy + 3, 2, 4, '#c8fbff');
            }
          }
        }

        // Flickering wall torches on both stone pillars
        const torchYs = tall ? [TOP_Y + 38, TOP_Y + 132, ch - 86] : [TOP_Y + 36, ch - 76];
        for (let i = 0; i < torchYs.length; i++) {
          const ty = torchYs[i];
          const flick = Math.sin(t * 14 + i * 2.1) * 0.14;
          const glowCol = b === 3 ? '#78e8ff' : '#ffaa44';
          mgDiffuse(ctx, WALL_L + 1, ty, 18, 16, glowCol, 0.2 + flick);
          mgDiffuse(ctx, WALL_R - 1, ty, 18, 16, glowCol, 0.2 + flick);
          for (let s = 0; s < 2; s++) {
            const tx = s === 0 ? WALL_L - 2 : WALL_R;
            P.r(tx, ty + 2, 2, 5, '#4c3222');
            const fh = 3 + ((Math.floor(t * 10) + i + s) & 1);
            P.r(tx, ty - fh + 2, 2, fh, b === 3 ? '#4ee4ff' : '#ff7b24');
            P.p(tx + (s === 0 ? 1 : 0), ty - fh + 2, '#fff4a8');
          }
        }

        // Drifting fireflies
        for (let i = 0; i < flies.length; i++) {
          const f = flies[i];
          const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(f.ph));
          ctx.globalAlpha = a;
          P.p(Math.round(f.x), Math.round(f.y), b === 3 ? '#a6f8ff' : '#ffe878');
        }
        ctx.globalAlpha = 1;

        // Bricks
        const pulseLast = (!boss && bricks.length > 0 && bricks.length <= 2);
        const pulseOn = Math.floor(t * 6) & 1;
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          const bx = Math.round(br.x), by = Math.round(br.y);
          if (pulseLast && pulseOn) {
            P.r(bx - 1, by - 1, br.w + 2, br.h + 2, '#fff080');
          }
          if (br.hitFlash > 0) {
            P.r(bx, by, br.w, br.h, '#ffffff');
          } else {
            ctx.drawImage(brickSprite(br.type, br.hp, br.maxHp), bx, by);
          }
          if (br.type === 'gold' && ((Math.floor(t * 5) + i) % 9 === 0)) {
            P.r(bx + 3, by + 2, 2, 2, '#ffffff');
          }
          if (br.type === 'tnt' && ((Math.floor(t * 8) + i) & 1)) {
            P.p(bx + br.w - 3, by, '#ffe868');
          }
          if (br.slime) {
            ctx.globalAlpha = 0.85;
            P.r(bx - 1, by + br.h - 2, br.w + 2, 3, '#72e848');
            P.hl(bx, by + br.h - 2, br.w, '#c8ff8c');
            ctx.globalAlpha = 1;
          }
        }

        // Jungle Totem Idol Boss
        if (boss) {
          const bx = Math.round(boss.x - boss.w / 2);
          const by = Math.round(boss.y - boss.h / 2);
          // Boss HP bar cleanly tucked under top lintel
          const hpW = 84, hpX = Math.round((RW - hpW) / 2), hpY = TOP_Y + 4;
          P.r(hpX - 1, hpY - 1, hpW + 2, 6, '#1c1218');
          P.r(hpX, hpY, hpW, 4, '#441c24');
          const fillW = Math.round(hpW * (boss.hp / boss.maxHp));
          if (fillW > 0) {
            P.r(hpX, hpY, fillW, 4, '#e8483c');
            P.hl(hpX, hpY, fillW, '#ff8e68');
          }
          // Totem body
          const flash = bossHitFlash > 0;
          P.r(bx - 2, by + 4, boss.w + 4, boss.h - 4, '#241816');
          P.r(bx, by, boss.w, boss.h, flash ? '#ffffff' : '#6e4c34');
          if (!flash) {
            P.r(bx + 2, by + 2, boss.w - 4, boss.h - 4, '#8d6442');
            P.hl(bx + 2, by + 2, boss.w - 4, '#be8e5e');
            // Feathered crown
            for (let f = 0; f < 5; f++) {
              const fx0 = bx + 6 + f * 10;
              P.r(fx0, by - 5 - (f === 2 ? 3 : f % 2 === 1 ? 1 : 0), 6, 7, f % 2 ? '#e04838' : '#32b86a');
              P.p(fx0 + 2, by - 4 - (f === 2 ? 3 : 0), '#ffe066');
            }
            // Glowing weak-spot eyes
            const eyeCol = boss.teleT > 0 ? '#fff690' : '#ff5838';
            P.r(bx + 10, by + 10, 12, 8, '#2b1614');
            P.r(bx + 34, by + 10, 12, 8, '#2b1614');
            P.r(bx + 12, by + 12, 8, 4, eyeCol);
            P.r(bx + 36, by + 12, 8, 4, eyeCol);
            mgDiffuse(ctx, boss.x - 12, boss.y - 4, 14, 10, eyeCol, boss.teleT > 0 ? 0.52 : 0.25);
            mgDiffuse(ctx, boss.x + 12, boss.y - 4, 14, 10, eyeCol, boss.teleT > 0 ? 0.52 : 0.25);
            // Grimace mouth
            P.r(bx + 12, by + 23, 32, 8, '#241412');
            for (let tx = bx + 14; tx < bx + 42; tx += 6) {
              P.r(tx, by + 24, 4, 3, '#f0e2c0');
            }
          }
          // Sliding wooden shield paddles
          for (let s = 0; s < boss.shields.length; s++) {
            const sh = boss.shields[s];
            const sx = Math.round(sh.x - sh.w / 2), sy = Math.round(sh.y - sh.h / 2);
            P.r(sx, sy, sh.w, sh.h, '#281812');
            P.r(sx + 1, sy + 1, sh.w - 2, sh.h - 2, '#9c6632');
            P.hl(sx + 1, sy + 1, sh.w - 2, '#d89b52');
            P.p(sx + 3, sy + 3, '#e8e0cc'); P.p(sx + sh.w - 4, sy + 3, '#e8e0cc');
          }
        }

        // Boss vine-pellets
        for (let i = 0; i < pellets.length; i++) {
          const pl = pellets[i];
          const px0 = Math.round(pl.x), py0 = Math.round(pl.y);
          P.r(px0 - 3, py0 - 3, 6, 6, '#1f3618');
          P.r(px0 - 2, py0 - 2, 4, 4, '#64d044');
          P.p(px0 - 1, py0 - 1, '#c8ff8c');
          if ((Math.floor(pl.ph) & 1) === 0) P.p(px0 - 3, py0, '#ff6848');
          else P.p(px0 + 2, py0, '#ff6848');
        }

        // Falling power-up capsules
        for (let i = 0; i < caps.length; i++) {
          const cp = caps[i];
          const cx = Math.round(cp.x), cy = Math.round(cp.y);
          const col = cp.kind === 'fire' ? '#ff6424' : cp.kind === 'wide' ? '#38c86a' : '#f0b828';
          const hi = cp.kind === 'fire' ? '#ffd268' : cp.kind === 'wide' ? '#a4ffb8' : '#fff6a8';
          mgDiffuse(ctx, cx, cy, 10, 8, col, 0.35);
          P.r(cx - 5, cy - 3, 10, 7, '#22141a');
          P.r(cx - 4, cy - 2, 8, 5, col);
          P.hl(cx - 4, cy - 2, 8, hi);
          // Tiny icon pixel mark
          if (cp.kind === 'multi') {
            P.p(cx - 2, cy, '#ffffff'); P.p(cx, cy - 1, '#ffffff'); P.p(cx + 2, cy, '#ffffff');
          } else if (cp.kind === 'fire') {
            P.r(cx - 1, cy - 1, 2, 3, '#fff6a8');
          } else {
            P.hl(cx - 3, cy, 6, '#ffffff');
          }
        }

        // Flying brick crumbs
        for (let i = 0; i < chips.length; i++) {
          const c = chips[i];
          ctx.globalAlpha = clamp(c.life * 2.2, 0, 1);
          P.r(Math.round(c.x), Math.round(c.y), c.sz, c.sz, c.c);
        }
        ctx.globalAlpha = 1;

        // Abibyan behind the carved bamboo bumper-paddle
        if (hurtInv <= 0 || ((Math.floor(t * 16) & 1) === 0)) {
          const p = mp(t * 1.4, { legs: 'stand', pose: 'idle' });
          const lookBall = balls[0];
          const lx = lookBall ? clamp(Math.round((lookBall.x - px) / 28), -1, 1) : 0;
          p.eyes = { mode: 'open', look: [lx, -1] };
          if (moodT > 0 && mood === 'happy') { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.ear = 1; }
          else if (moodT > 0 && mood === 'hurt') { p.pose = 'cover'; p.mouth = 'wavy'; p.ear = -1; }
          else if (powerPop > 0) { p.pose = 'up'; p.eyes = { mode: 'wide', look: [0, -1], brow: 'up' }; p.ear = 1; }
          if (api.over_) { p.pose = 'idle'; p.eyes = { mode: 'dizzy' }; p.mouth = 'wavy'; }
          drawM(ctx, p, Math.round(px), padY + 14, abSq);
        }

        // Carved bamboo bumper-paddle
        const lungeY = powerPop > 0 ? -4 : 0;
        const pLeft = Math.round(px - pw / 2), pTop = Math.round(padY - 3 + lungeY);
        const pCol = popFlash > 0 ? '#fff4a0' : wideT > 0 ? '#5cd872' : '#c8a84e';
        const pHi = popFlash > 0 ? '#ffffff' : wideT > 0 ? '#b2ffc0' : '#f4dc86';
        const pSh = popFlash > 0 ? '#ffd23a' : wideT > 0 ? '#2b7c3e' : '#7c6222';
        if (popFlash > 0) mgDiffuse(ctx, px, pTop + 2, pw * 0.7, 10, '#ffe066', 0.45);
        P.r(pLeft - 1, pTop - 1, pw + 2, 8, '#281812');
        P.r(pLeft, pTop, pw, 6, pCol);
        P.hl(pLeft, pTop, pw, pHi);
        P.hl(pLeft, pTop + 5, pw, pSh);
        // Bamboo node bands
        for (let nx = pLeft + 9; nx < pLeft + pw - 5; nx += 10) {
          P.vl(nx, pTop, 6, pSh);
        }
        // Carved golden end-caps
        P.r(pLeft, pTop, 3, 6, '#e09828');
        P.r(pLeft + pw - 3, pTop, 3, 6, '#e09828');

        // Glowing golden coconut orbs & trails
        for (let i = 0; i < balls.length; i++) {
          const bl = balls[i];
          const isFire = fireT > 0;
          const isSuper = bl.superLeft > 0;
          for (let j = bl.trail.length - 1; j >= 0; j--) {
            const tr = bl.trail[j];
            const ratio = 1 - (j + 1) / (bl.trail.length + 1);
            ctx.globalAlpha = ratio * 0.55;
            const trCol = isFire ? (j % 2 ? '#ff6824' : '#ffd248') : isSuper ? '#fff6a8' : '#ffd23a';
            const r = Math.max(1, Math.round(BALL_R * ratio));
            P.circ(Math.round(tr.x), Math.round(tr.y), r, trCol);
          }
          ctx.globalAlpha = 1;
          const bx0 = Math.round(bl.x), by0 = Math.round(bl.y);
          mgDiffuse(ctx, bx0, by0, 10, 10, isFire ? '#ff7828' : isSuper ? '#ffffff' : '#ffd23a', isSuper || isFire ? 0.48 : 0.28);
          P.circ(bx0, by0, 4, '#3a2210');
          P.circ(bx0, by0, 3, isFire ? '#ff7c24' : isSuper ? '#fff8d4' : '#f2be2e');
          P.p(bx0 - 1, by0 - 1, '#ffffff');
        }

        // Minimalist active power-up timer pips (clear of top HUD)
        const hudY = tall ? 66 : 64;
        if (fireT > 0) {
          P.r(WALL_L + 4, hudY, Math.round((fireT / 5) * 28), 3, '#ff7828');
        }
        if (wideT > 0) {
          P.r(WALL_R - 4 - Math.round((wideT / 8) * 28), hudY, Math.round((wideT / 8) * 28), 3, '#5cd872');
        }
      },
      down(x) {
        padDrag = true;
        px = clamp(x, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
        triggerPowerPop();
      },
      secondTap() {
        triggerPowerPop();
      },
      move(x) {
        if (!padDrag) return;
        px = clamp(x, WALL_L + pw / 2 + 1, WALL_R - pw / 2 - 1);
      },
      up() {
        padDrag = false;
      },
      key(k, d) {
        if (k === 'ArrowLeft' || k === 'KeyA') keys.l = !!d;
        else if (k === 'ArrowRight' || k === 'KeyD') keys.r = !!d;
        else if (d && (k === 'Space' || k === 'ArrowUp' || k === 'KeyW')) triggerPowerPop();
      },
      st: () => ({
        px, pw,
        balls: balls.length,
        bricksLeft: bricks.length,
        boss: !!boss,
        bossHp: boss ? boss.hp : 0,
        powerPop, fireT, wideT, noHitT,
      }),
    };
    return g;
  }

  return Pong;
});
