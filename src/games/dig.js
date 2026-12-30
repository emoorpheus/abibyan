'use strict';
MINI.register('dig', (M) => {
  const { RW, RH, pick, rnd, clamp, fx, once, snd, easeOf, mp, drawM, mkSpring, gSpring, gSquish, tile, api } = M;

  // =====================================================================
  // dig — «Клад в пещере»
  // 9-column × scrolling-row vertical pixel cave digger (tile = 18×18, 9×18 = 162, OX = 9).
  // 4 rotating underground strata biomes (every 2 levels):
  //   0 Amber Clay, 1 Emerald Geode, 2 Sapphire Cavern, 3 Magma Core.
  // =====================================================================

  const COLS = 9, T = 18, OX = 9; // 9 + 162 + 9 = 180 (RW)
  const SWING_DUR = 0.16;
  const STEP_CD = 0.085;
  const TREMBLE_DUR = 0.55;
  const INV_DUR = 1.1;
  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // Biome palettes: skyTop, wall, wallHi, wallDk, back, backSpot, dirt, dirtHi, dirtDk, dirtPeb, rock, rockHi, rockDk, rockCrk
  const BIOMES = [
    {
      name: 'Amber Clay',
      wall: '#3a221c', wallHi: '#5c3828', wallDk: '#241410',
      back: '#281713', backSpot: '#331e18',
      dirt: '#8e5a38', dirtHi: '#b4784c', dirtDk: '#623a24', dirtPeb: '#c8986a',
      rock: '#6c5852', rockHi: '#907a72', rockDk: '#4a3a36', rockCrk: '#261a18',
      glowTint: '#ffbe55',
    },
    {
      name: 'Emerald Geode',
      wall: '#1a2d28', wallHi: '#2c4c42', wallDk: '#101d1a',
      back: '#14221f', backSpot: '#1d302c',
      dirt: '#3e6e5c', dirtHi: '#5c947e', dirtDk: '#284a3d', dirtPeb: '#7ec4a6',
      rock: '#4a5a58', rockHi: '#6c807c', rockDk: '#303c3a', rockCrk: '#16201e',
      glowTint: '#7dffb2',
    },
    {
      name: 'Sapphire Cavern',
      wall: '#1c243d', wallHi: '#303e66', wallDk: '#101628',
      back: '#151c30', backSpot: '#1f2844',
      dirt: '#3b5080', dirtHi: '#5874ad', dirtDk: '#263659', dirtPeb: '#8eb2ee',
      rock: '#4a526a', rockHi: '#6c7898', rockDk: '#30364a', rockCrk: '#161b28',
      glowTint: '#7ec8ff',
    },
    {
      name: 'Magma Core',
      wall: '#2b1922', wallHi: '#4a2a36', wallDk: '#1a0e14',
      back: '#1f1218', backSpot: '#301a22',
      dirt: '#6d3538', dirtHi: '#9a4c48', dirtDk: '#462024', dirtPeb: '#e87842',
      rock: '#4e3c44', rockHi: '#725a64', rockDk: '#32242c', rockCrk: '#ff7034',
      glowTint: '#ff8a42',
    },
  ];

  // Gem colors: 0 ruby, 1 emerald, 2 sapphire
  const GEMS = [
    { out: '#3a0e1a', dk: '#b01f44', mid: '#f03e62', hi: '#ff96aa', sp: '#fff0f4' },
    { out: '#0b2d1d', dk: '#1d8a54', mid: '#34d47e', hi: '#96ffc0', sp: '#eefff6' },
    { out: '#101f44', dk: '#2458b8', mid: '#4898ff', hi: '#a6d8ff', sp: '#f0f8ff' },
  ];

  // Cached crisp pixel tile sprites per biome
  function makeDirtTile(bIdx, variant) {
    return once('digDirt_' + bIdx + '_' + variant, () => tile(T, T, (P) => {
      const b = BIOMES[bIdx];
      P.r(0, 0, T, T, b.dirtDk);
      P.r(1, 1, T - 2, T - 2, b.dirt);
      P.hl(1, 1, T - 2, b.dirtHi);
      P.vl(1, 1, T - 3, b.dirtHi);
      P.hl(1, T - 2, T - 2, b.dirtDk);
      P.vl(T - 2, 2, T - 3, b.dirtDk);
      // Strata bands
      const sy = 5 + (variant % 3) * 3;
      P.hl(2, sy, T - 4, b.dirtDk);
      if (sy + 1 < T - 2) P.hl(3, sy + 1, T - 7, b.dirtHi);
      // Pebbles
      for (let i = 0; i < 4; i++) {
        const px = 2 + Math.floor(PX.hash(i, variant, 17 + bIdx) * (T - 5));
        const py = 2 + Math.floor(PX.hash(i, variant, 31 + bIdx) * (T - 5));
        P.p(px, py, i === 0 ? b.dirtPeb : b.dirtDk);
        if (i === 1) P.p(px + 1, py, b.dirtHi);
      }
      if (variant === 2) {
        P.r(4, 10, 3, 2, b.dirtDk);
        P.p(4, 10, b.dirtHi);
      }
    }));
  }

  function makeRockTile(bIdx, damaged) {
    return once('digRock_' + bIdx + '_' + (damaged ? 1 : 0), () => tile(T, T, (P) => {
      const b = BIOMES[bIdx];
      P.r(0, 0, T, T, '#1a1218');
      P.r(1, 1, T - 2, T - 2, b.rockDk);
      P.r(2, 2, T - 4, T - 4, b.rock);
      P.hl(2, 2, T - 4, b.rockHi);
      P.vl(2, 2, T - 5, b.rockHi);
      P.p(3, 3, '#e8e0dc');
      P.r(2, 9, T - 4, 1, b.rockDk);
      P.r(9, 2, 1, 7, b.rockDk);
      P.r(5, 10, 1, T - 12, b.rockDk);
      // Cracks
      P.p(6, 5, b.rockCrk); P.p(7, 6, b.rockCrk); P.p(7, 7, b.rockCrk);
      if (damaged) {
        P.line(3, 4, 13, 13, b.rockCrk);
        P.line(13, 4, 6, 12, b.rockCrk);
        P.p(8, 8, '#1a1218'); P.p(9, 9, '#1a1218');
        P.p(4, 5, b.rockHi); P.p(12, 5, b.rockHi);
      }
    }));
  }

  function makeObsidianTile() {
    return once('digObs', () => tile(T, T, (P) => {
      P.r(0, 0, T, T, '#0d0914');
      P.r(1, 1, T - 2, T - 2, '#1f162e');
      P.r(2, 2, T - 4, T - 4, '#2c2042');
      P.hl(2, 2, T - 4, '#5a467e');
      P.vl(2, 2, T - 5, '#463466');
      P.p(3, 3, '#9a86c8');
      P.line(4, 13, 13, 4, '#181024');
      P.r(12, 12, 3, 3, '#181024');
      P.p(14, 14, '#3c2c58');
    }));
  }

  function makeSlimeTile() {
    return once('digSlime', () => tile(T, T, (P) => {
      P.r(1, 2, T - 2, T - 3, '#2d5c16');
      P.r(2, 3, T - 4, T - 5, '#72cf28');
      P.r(3, 4, T - 6, 5, '#a8f04a');
      P.p(4, 4, '#e6ff9e'); P.p(5, 4, '#e6ff9e');
      // Drips
      P.r(3, 14, 2, 3, '#5ab020');
      P.r(11, 13, 3, 4, '#72cf28');
      P.p(12, 15, '#c6ff6a');
      P.r(7, 8, 2, 2, '#56a61e');
      P.p(13, 6, '#e6ff9e');
    }));
  }

  function makeBoulderTile() {
    return once('digBoulder', () => tile(T, T, (P) => {
      P.r(3, 1, 12, 16, '#261c22');
      P.r(1, 3, 16, 12, '#261c22');
      P.r(2, 2, 14, 14, '#261c22');
      P.r(3, 2, 12, 14, '#5a4e54');
      P.r(2, 3, 14, 12, '#5a4e54');
      P.r(3, 3, 11, 10, '#786a70');
      P.r(4, 3, 8, 5, '#9c8e92');
      P.r(5, 4, 4, 2, '#c8bcbe');
      // Lower shadow crescent
      P.r(4, 13, 10, 2, '#42383e');
      P.r(12, 5, 2, 8, '#483e44');
      // Tiny speck
      P.p(10, 9, '#42383e'); P.p(6, 11, '#42383e');
    }));
  }

  function makeSideWall(bIdx) {
    return once('digWall_' + bIdx, () => tile(OX, T, (P) => {
      const b = BIOMES[bIdx];
      P.r(0, 0, OX, T, b.wallDk);
      P.r(1, 1, OX - 2, T - 2, b.wall);
      P.vl(OX - 1, 0, T, b.wallHi);
      P.hl(1, 6, OX - 2, b.wallDk);
      P.hl(1, 14, OX - 2, b.wallDk);
      P.p(3, 3, b.wallHi);
      P.p(5, 11, b.wallHi);
    }));
  }

  function drawGemSprite(P, x, y, gc, phase) {
    const g = GEMS[gc % 3];
    const cx = x + 9, cy = y + 9;
    const bob = Math.sin(phase) > 0.65 ? -1 : 0;
    const py = cy + bob;
    // Diamond silhouette
    P.r(cx - 2, py - 6, 4, 12, g.out);
    P.r(cx - 4, py - 4, 8, 8, g.out);
    P.r(cx - 6, py - 2, 12, 4, g.out);
    // Body facets
    P.r(cx - 4, py - 2, 8, 4, g.mid);
    P.r(cx - 2, py - 4, 4, 8, g.mid);
    P.r(cx - 1, py - 5, 2, 10, g.mid);
    P.r(cx - 5, py - 1, 10, 2, g.mid);
    // Dark lower-right facet
    P.r(cx, py + 1, 3, 2, g.dk);
    P.r(cx + 1, py, 3, 1, g.dk);
    P.p(cx, py + 4, g.dk);
    // Highlight upper-left facet
    P.r(cx - 3, py - 2, 3, 2, g.hi);
    P.r(cx - 1, py - 4, 2, 2, g.hi);
    // Glint
    if (((Math.floor(phase * 3) + gc) & 3) === 0) {
      P.p(cx - 3, py - 3, g.sp);
      P.p(cx - 4, py - 3, '#ffffff');
      P.p(cx - 3, py - 4, '#ffffff');
    } else {
      P.p(cx - 2, py - 3, g.sp);
    }
  }

  function drawChestSprite(P, x, y, t) {
    const bob = Math.sin(t * 4) > 0.5 ? -1 : 0;
    const cy = y + 2 + bob;
    // Outline
    P.r(x + 1, cy + 1, 16, 13, '#22140c');
    // Body wood
    P.r(x + 2, cy + 2, 14, 11, '#8c4b1f');
    P.r(x + 2, cy + 2, 14, 5, '#b8682c');
    // Lid bevel
    P.hl(x + 2, cy + 2, 14, '#e09a4a');
    P.hl(x + 2, cy + 6, 14, '#5a2d12');
    // Gold bands
    P.r(x + 4, cy + 2, 2, 11, '#ffd23a');
    P.r(x + 12, cy + 2, 2, 11, '#ffd23a');
    P.r(x + 2, cy + 6, 14, 2, '#f0b820');
    // Clasp
    P.r(x + 7, cy + 5, 4, 5, '#22140c');
    P.r(x + 8, cy + 6, 2, 3, '#ffe878');
    // Peeking banana glow
    P.p(x + 7, cy, '#ffe052');
    P.p(x + 8, cy - 1, '#fff6a8');
    P.p(x + 9, cy, '#ffd23a');
  }

  function drawBeetle(P, x, y, dir, t) {
    const leg = Math.floor(t * 10) & 1;
    const cx = Math.round(x), cy = Math.round(y);
    // Legs
    P.p(cx - 4, cy + 4 + leg, '#261420');
    P.p(cx, cy + 5 - leg, '#261420');
    P.p(cx + 3, cy + 4 + leg, '#261420');
    // Shell outline
    P.r(cx - 5, cy - 3, 10, 7, '#22101c');
    P.r(cx - 6, cy - 1, 12, 4, '#22101c');
    // Carapace (amber-crimson iridescent)
    P.r(cx - 4, cy - 2, 8, 5, '#a83458');
    P.r(cx - 5, cy, 10, 2, '#862444');
    P.hl(cx - 3, cy - 2, 6, '#e06082');
    P.p(cx - 2, cy - 1, '#ff9ab4');
    // Wing split
    P.vl(cx, cy - 2, 5, '#421628');
    // Head + glowing eye
    const hx = dir > 0 ? cx + 4 : cx - 6;
    P.r(hx, cy - 1, 2, 4, '#3a1a28');
    P.p(dir > 0 ? cx + 5 : cx - 6, cy, '#ffe66a');
    // Antennae
    P.p(dir > 0 ? cx + 6 : cx - 7, cy - 2, '#e09a4a');
  }

  function drawPickaxe(P, ax, ay, facing, swingPhase) {
    // swingPhase: 0 (windup) -> 1 (strike)
    // Drawn strictly with integer pixels (no ctx.rotate!)
    const f = facing;
    const s = swingPhase < 0.35 ? 0 : swingPhase < 0.72 ? 1 : 2;
    if (s === 0) {
      // Raised back
      P.line(ax, ay, ax - f * 4, ay - 6, '#8a5228');
      P.line(ax - f * 7, ay - 5, ax - f * 1, ay - 8, '#c8d4e0');
      P.p(ax - f * 7, ay - 5, '#7a8a9c');
      P.p(ax - f * 1, ay - 8, '#f0f6ff');
    } else if (s === 1) {
      // Mid arc forward
      P.line(ax, ay, ax + f * 6, ay - 4, '#8a5228');
      P.line(ax + f * 5, ay - 7, ax + f * 8, ay - 1, '#c8d4e0');
      P.p(ax + f * 5, ay - 7, '#f0f6ff');
      P.p(ax + f * 8, ay - 1, '#68788a');
    } else {
      // Impact down-forward
      P.line(ax, ay, ax + f * 7, ay + 2, '#8a5228');
      P.line(ax + f * 5, ay + 5, ax + f * 9, ay - 1, '#c8d4e0');
      P.p(ax + f * 5, ay + 5, '#f0f6ff');
      P.p(ax + f * 9, ay - 1, '#7a8a9c');
    }
  }

  function Dig() {
    let L = 1, biome = 0, rows = 0, targetDepth = 16;
    let grid = []; // grid[r][c] = { t, hp, gc, v, bState, bTimer, vy, yOff }
    let beetles = [];
    let pCol = 4, pRow = 0, pDir = 1, pX = 4 * T, pY = 0;
    let swingT = 0, swingDir = 'D', stepCd = 0, bufDir = null;
    let torch = 1, maxDepth = 0, inv = 0;
    let camY = 0, targetCamY = 0;
    let pSq = mkSpring();
    let ptrDown = false, ptrX = 0, ptrY = 0, ptrDragged = false;
    let levelCleared = false, flashT = 0, timeT = 0;

    const tall = () => !M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH;
    const chNow = () => (typeof cv !== 'undefined' && cv && cv.height) ? cv.height : RH;
    const topSafe = () => (tall() ? 60 : 20);
    const botSafe = () => (tall() ? chNow() - 20 : chNow() - 10);
    const viewTop = () => topSafe() + 18; // leave crisp room for cave header + torch bar
    const viewH = () => Math.max(100, botSafe() - viewTop());

    function cellScreenX(c) { return OX + c * T; }
    function cellScreenY(r) { return viewTop() + Math.round(r * T - camY); }

    function emptyCell() { return { t: 0, hp: 0, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 }; }

    function isSolid(r, c) {
      if (c < 0 || c >= COLS || r < 0 || r >= rows) return true;
      return grid[r][c].t !== 0;
    }

    function countType(t) {
      let n = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) if (grid[r][c].t === t) n++;
      return n;
    }

    function buildLevel(lv) {
      L = lv;
      biome = Math.floor((lv - 1) / 2) % 4;
      targetDepth = Math.min(28, 14 + lv * 2);
      rows = targetDepth + 2;
      grid = [];
      beetles = [];
      pCol = 4;
      pRow = 0;
      pDir = 1;
      pX = pCol * T;
      pY = pRow * T;
      swingT = 0;
      stepCd = 0;
      bufDir = null;
      torch = 1;
      maxDepth = 0;
      inv = 0;
      camY = 0;
      targetCamY = 0;
      levelCleared = false;
      flashT = 0;
      pSq = mkSpring();

      // Fill with soft dirt
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
          if (r === rows - 1) {
            row.push({ t: 3, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 });
          } else {
            row.push({ t: 1, hp: 1, gc: 0, v: Math.floor(rnd(0, 3)), bState: 'rest', bTimer: 0, vy: 0, yOff: 0 });
          }
        }
        grid.push(row);
      }

      // Guaranteed winding path mask so obsidian never blocks completion
      const safe = {};
      let sc = 4;
      for (let r = 0; r <= targetDepth; r++) {
        safe[r + ',' + sc] = true;
        if (r > 0 && r < targetDepth) {
          const step = Math.floor(rnd(-1, 2));
          const nc = clamp(sc + step, 1, COLS - 2);
          safe[r + ',' + nc] = true;
          sc = nc;
        }
      }
      // Connect final row to chest col 4
      const dirTo4 = sc < 4 ? 1 : -1;
      for (let c = sc; c !== 4; c += dirTo4) safe[targetDepth + ',' + c] = true;
      safe[targetDepth + ',4'] = true;

      // Starting cavern pocket
      for (let c = 3; c <= 5; c++) {
        grid[0][c] = emptyCell();
        safe['0,' + c] = true;
        safe['1,' + c] = true;
      }

      // Chest pocket
      grid[targetDepth][3] = emptyCell();
      grid[targetDepth][4] = { t: 6, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
      grid[targetDepth][5] = emptyCell();
      safe[targetDepth + ',3'] = true;
      safe[targetDepth + ',5'] = true;

      // Hard cracked rock scatter
      const rockChance = Math.min(0.24, 0.1 + lv * 0.015);
      for (let r = 2; r < targetDepth; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c].t !== 1) continue;
          if (rnd(0, 1) < rockChance) {
            grid[r][c].t = 2;
            grid[r][c].hp = 2;
          }
        }
      }

      // Obsidian pillars (never on safe path, never directly under start)
      const obsCount = Math.min(18, 5 + Math.floor(lv * 1.4));
      for (let i = 0; i < obsCount; i++) {
        const r = Math.floor(rnd(2, targetDepth));
        const c = Math.floor(rnd(0, COLS));
        if (safe[r + ',' + c] || grid[r][c].t === 6) continue;
        grid[r][c].t = 3;
        grid[r][c].hp = 99;
      }

      // Beetle corridors (horizontal 3-4 cell tunnels)
      const bRows = [];
      for (let r = 4; r < targetDepth - 1; r += Math.floor(rnd(4, 6))) {
        bRows.push(r);
        const len = Math.floor(rnd(3, 5));
        const c0 = Math.floor(rnd(0, COLS - len + 1));
        for (let c = c0; c < c0 + len; c++) {
          if (grid[r][c].t !== 3) grid[r][c] = emptyCell();
        }
        const bc = c0 + Math.floor(len / 2);
        beetles.push({
          row: r,
          x: bc * T + T / 2,
          dir: rnd(0, 1) < 0.5 ? -1 : 1,
          alive: true,
        });
      }

      // Round boulders (resting on solid tile, never inside row 0-1, never on safe start col)
      const bCount = Math.min(14, 5 + Math.floor(lv * 0.9));
      let placedB = 0;
      for (let tries = 0; tries < 90 && placedB < bCount; tries++) {
        const r = Math.floor(rnd(2, targetDepth - 1));
        const c = Math.floor(rnd(1, COLS - 1));
        if (r === 2 && c >= 3 && c <= 5) continue;
        if (grid[r][c].t === 0 || grid[r][c].t === 3 || grid[r][c].t === 6 || grid[r][c].t === 5) continue;
        if (r + 1 < rows && grid[r + 1][c].t === 0) continue; // must start resting
        grid[r][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        placedB++;
      }

      // Gem clusters (2-4 orthogonally connected gems of same color)
      const clusters = Math.min(12, 6 + Math.floor(lv * 0.5));
      for (let k = 0; k < clusters; k++) {
        const gc = k % 3;
        const size = Math.floor(rnd(2, 5));
        let gr = Math.floor(rnd(1, targetDepth));
        let gcol = Math.floor(rnd(0, COLS));
        for (let s = 0; s < size; s++) {
          if (gr >= 1 && gr < targetDepth && gcol >= 0 && gcol < COLS) {
            const cell = grid[gr][gcol];
            if (cell.t === 1 || cell.t === 2) {
              grid[gr][gcol] = { t: 4, hp: 1, gc, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
            }
          }
          const d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
          gr = clamp(gr + d[0], 1, targetDepth - 1);
          gcol = clamp(gcol + d[1], 0, COLS - 1);
        }
      }

      api.prog(0);
    }

    function hurtPlayer(fromBoulder) {
      if (inv > 0 || levelCleared || api.over_) return;
      inv = INV_DUR;
      gSquish(pSq, 1.3, 0.72);
      api.stars(cellScreenX(pCol) + 9, cellScreenY(pRow) + 9, '#ff5c6c', 6);
      // Clear blocking tile above player's head so player is never trapped
      if (pRow > 0 && grid[pRow - 1][pCol].t !== 3 && grid[pRow - 1][pCol].t !== 6) {
        grid[pRow - 1][pCol] = emptyCell();
      }
      if (fromBoulder) {
        api.dust(cellScreenX(pCol) + 9, cellScreenY(pRow) + 4, '#b8a8aa', 8);
      }
      api.hurt();
    }

    function mineGemCluster(sr, sc) {
      const targetColor = grid[sr][sc].gc;
      const q = [[sr, sc]];
      const seen = {};
      seen[sr + ',' + sc] = true;
      const hits = [];
      while (q.length) {
        const cur = q.shift();
        const r = cur[0], c = cur[1];
        hits.push([r, c]);
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let i = 0; i < 4; i++) {
          const nr = r + dirs[i][0], nc = c + dirs[i][1];
          const key = nr + ',' + nc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= COLS || seen[key]) continue;
          if (grid[nr][nc].t === 4 && grid[nr][nc].gc === targetColor) {
            seen[key] = true;
            q.push([nr, nc]);
          }
        }
      }
      const gCol = GEMS[targetColor % 3];
      for (let i = 0; i < hits.length; i++) {
        const hr = hits[i][0], hc = hits[i][1];
        grid[hr][hc] = emptyCell();
        const wx = cellScreenX(hc) + 9, wy = cellScreenY(hr) + 9;
        api.stars(wx, wy, gCol.hi, 4);
        fx.spawn('crumb', wx, wy, { c: gCol.mid, sz: 2, vx: rnd(-40, 40), vy: rnd(-50, -10), g: 180, life: 0.4 });
      }
      const count = hits.length;
      const cx = cellScreenX(sc) + 9, cy = cellScreenY(sr) + 9;
      torch = Math.min(1, torch + 0.14 + count * 0.08);
      api.ring(cx, cy, 4, 16 + count * 3, gCol.hi, 0.34, 1);
      api.popnum(cx, cy - 6, count > 1 ? '×' + count + '!' : '+1', gCol.sp, 0.6);
      api.hitStop(count >= 3 ? 0.042 : 0.028);
      api.shake(count >= 3 ? 3.2 : 2.0);
      snd(count >= 2 ? 'combo' : 'star');
      api.bonus(1, cx, cy - 10);
    }

    function executeDir(dir) {
      if (levelCleared || api.over_) return;
      if (dir === 'L') pDir = -1;
      else if (dir === 'R') pDir = 1;
      const dr = dir === 'D' ? 1 : 0;
      const dc = dir === 'L' ? -1 : dir === 'R' ? 1 : 0;
      const nr = pRow + dr, nc = pCol + dc;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= rows) {
        snd('clank');
        return;
      }
      const cell = grid[nr][nc];
      const wx = cellScreenX(nc) + 9, wy = cellScreenY(nr) + 9;

      if (cell.t === 0) {
        // Walk smoothly into empty cell
        pRow = nr; pCol = nc;
        stepCd = STEP_CD;
        gSquish(pSq, dir === 'D' ? 0.88 : 1.12, dir === 'D' ? 1.14 : 0.9);
        api.dust(cellScreenX(pCol) + 9, cellScreenY(pRow) + 15, BIOMES[biome].dirtHi, 2);
        if (pRow > maxDepth) {
          maxDepth = pRow;
          api.prog(clamp(maxDepth / targetDepth, 0, 1));
          if (maxDepth > 0 && maxDepth % 6 === 0) {
            torch = Math.min(1, torch + 0.16);
            api.popnum(cellScreenX(pCol) + 9, cellScreenY(pRow) - 4, '+Свет!', '#ffe078', 0.55);
          }
        }
        return;
      }

      if (cell.t === 6) {
        // Treasure chest! Level clear!
        pRow = nr; pCol = nc;
        grid[nr][nc] = emptyCell();
        levelCleared = true;
        api.stars(wx, wy, '#ffe066', 10);
        api.ring(wx, wy, 5, 30, '#ffd23a', 0.45, 1);
        api.popnum(wx, wy - 8, 'КЛАД!', '#ffe866', 0.8);
        api.prog(1);
        api.levelUp();
        return;
      }

      // Pickaxe swing on solid tiles
      swingT = SWING_DUR;
      swingDir = dir;
      gSquish(pSq, dir === 'D' ? 1.16 : 1.12, dir === 'D' ? 0.84 : 0.9);

      if (cell.t === 3 || cell.t === 5) {
        // Obsidian or boulder: clank!
        snd('clank');
        api.shake(1.1);
        api.stars(wx, wy, '#d8e4ff', 2);
        return;
      }

      if (cell.t === 1 || cell.t === 7) {
        const isSlime = cell.t === 7;
        grid[nr][nc] = emptyCell();
        api.dust(wx, wy, isSlime ? '#9cf03c' : BIOMES[biome].dirtHi, 4);
        for (let i = 0; i < 4; i++) {
          fx.spawn('crumb', wx, wy, {
            c: isSlime ? '#72cf28' : BIOMES[biome].dirt,
            sz: 2, vx: rnd(-32, 32), vy: rnd(-40, 10), g: 190, life: 0.32,
          });
        }
        api.hitStop(0.018);
        snd(isSlime ? 'cheeps_splat' : 'pop');
        if (dir === 'D') {
          pRow = nr; pCol = nc;
          if (pRow > maxDepth) {
            maxDepth = pRow;
            api.prog(clamp(maxDepth / targetDepth, 0, 1));
            if (maxDepth > 0 && maxDepth % 6 === 0) {
              torch = Math.min(1, torch + 0.16);
              api.popnum(wx, wy - 12, '+Свет!', '#ffe078', 0.55);
            }
          }
        }
        return;
      }

      if (cell.t === 2) {
        cell.hp--;
        if (cell.hp <= 0) {
          grid[nr][nc] = emptyCell();
          api.dust(wx, wy, BIOMES[biome].rockHi, 5);
          for (let i = 0; i < 5; i++) {
            fx.spawn('crumb', wx, wy, { c: BIOMES[biome].rock, sz: 2, vx: rnd(-38, 38), vy: rnd(-50, -5), g: 210, life: 0.38 });
          }
          api.hitStop(0.024);
          api.shake(1.8);
          snd('crate');
        } else {
          api.stars(wx, wy, '#e8e0dc', 3);
          api.shake(1.1);
          snd('crack');
        }
        return;
      }

      if (cell.t === 4) {
        mineGemCluster(nr, nc);
      }
    }

    function queueInput(dir) {
      if (levelCleared || api.over_) return;
      if (swingT > 0 || stepCd > 0) {
        bufDir = dir;
        return;
      }
      executeDir(dir);
    }

    const g = {
      snapY: 120,
      cheepsAnchor() {
        // Pick nearest resting boulder near player, else 3 rows below
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -3; dc <= 3; dc++) {
            const r = pRow + dr, c = pCol + dc;
            if (r >= 0 && r < rows && c >= 0 && c < COLS && grid[r][c].t === 5) {
              return { x: cellScreenX(c) + 9, y: cellScreenY(r) + 9 };
            }
          }
        }
        const tr = clamp(pRow + 3, 0, rows - 1);
        return { x: cellScreenX(pCol) + 9, y: cellScreenY(tr) + 9 };
      },
      cheepsApply() {
        // Nudge nearest resting boulder into tremble (0.55s fair warning!)
        let best = null;
        for (let r = Math.max(0, pRow - 4); r <= Math.min(rows - 2, pRow + 2); r++) {
          for (let c = Math.max(0, pCol - 3); c <= Math.min(COLS - 1, pCol + 3); c++) {
            const cell = grid[r][c];
            if (cell.t === 5 && cell.bState === 'rest' && grid[r + 1][c].t === 0) {
              best = { r, c, cell };
              break;
            }
          }
          if (best) break;
        }
        if (best) {
          best.cell.bState = 'tremble';
          best.cell.bTimer = TREMBLE_DUR;
          const ax = cellScreenX(best.c) + 9, ay = cellScreenY(best.r) + 9;
          api.stars(ax, ay, '#d8ff72', 4);
          snd('click');
          return { pawTarget: { x: ax, y: ay } };
        }
        // Fallback: drop a glowing lime booger-slime tile 3 rows below player
        const tr = clamp(pRow + 3, 1, targetDepth - 1);
        if (grid[tr][pCol].t !== 3 && grid[tr][pCol].t !== 6) {
          grid[tr][pCol] = { t: 7, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        }
        const sx = cellScreenX(pCol) + 9, sy = cellScreenY(tr) + 9;
        api.stars(sx, sy, '#a8f04a', 5);
        snd('cheeps_splat');
        return { pawTarget: { x: sx, y: sy } };
      },

      init(lv) { buildLevel(lv); },
      onLevel(lv) { buildLevel(lv); },

      demo() {
        // Rich mid-depth cavern showcasing gems, trembling boulder, beetle, and torch glow
        buildLevel(1);
        const mid = Math.floor(targetDepth * 0.42);
        // Carve entrance shaft to mid depth
        for (let r = 0; r <= mid; r++) grid[r][4] = emptyCell();
        grid[mid][3] = emptyCell();
        grid[mid][5] = emptyCell();
        grid[mid][6] = emptyCell();
        pRow = mid; pCol = 4; pDir = 1;
        pX = pCol * T; pY = pRow * T;
        maxDepth = mid;
        // Gem clusters visible on both sides
        grid[mid - 1][2] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        grid[mid][2] = { t: 4, hp: 1, gc: 0, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        grid[mid + 1][5] = { t: 4, hp: 1, gc: 1, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        grid[mid + 1][6] = { t: 4, hp: 1, gc: 1, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        grid[mid + 2][3] = { t: 4, hp: 1, gc: 2, v: 0, bState: 'rest', bTimer: 0, vy: 0, yOff: 0 };
        // Trembling boulder above right corridor
        grid[mid - 2][5] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'tremble', bTimer: 0.3, vy: 0, yOff: 0 };
        grid[mid - 1][5] = emptyCell();
        // Patrolling beetle right below
        beetles = [{ row: mid + 2, x: 5 * T + 9, dir: -1, alive: true }];
        for (let c = 3; c <= 6; c++) grid[mid + 2][c] = emptyCell();
        torch = 0.82;
        camY = Math.max(0, pY - viewH() * 0.38);
        targetCamY = camY;
      },

      update(dt) {
        dt = Math.min(dt, 0.05);
        timeT += dt;
        gSpring(pSq, 1, 1, 0, dt);
        if (flashT > 0) flashT = Math.max(0, flashT - dt);
        if (inv > 0) inv = Math.max(0, inv - dt);
        if (stepCd > 0) stepCd = Math.max(0, stepCd - dt);

        if (swingT > 0) {
          swingT = Math.max(0, swingT - dt);
        }
        if (swingT <= 0 && stepCd <= 0 && bufDir) {
          const next = bufDir;
          bufDir = null;
          executeDir(next);
        }

        // Smooth visual player follow
        const easeMove = 1 - Math.exp(-22 * dt);
        pX += (pCol * T - pX) * easeMove;
        pY += (pRow * T - pY) * easeMove;

        // Smooth camera follow
        const vh = viewH();
        const maxCam = Math.max(0, rows * T - vh);
        targetCamY = clamp(pY - vh * 0.36, 0, maxCam);
        camY += (targetCamY - camY) * (1 - Math.exp(-9 * dt));

        // Torch drain (wired to easeOf('dig'))
        if (!levelCleared && !api.over_) {
          const e = easeOf('dig');
          const drain = (0.04 + Math.min(0.026, L * 0.0024)) * (1 - e * 0.45);
          torch = Math.max(0, torch - drain * dt);
          if (torch <= 0) {
            flashT = 0.35;
            torch = 0.85;
            api.popnum(cellScreenX(pCol) + 9, cellScreenY(pRow) - 6, 'Погас!', '#ff9662', 0.65);
            hurtPlayer(false);
          }
        }

        // Update boulders (bottom-up so stacked boulders settle cleanly)
        for (let r = rows - 2; r >= 0; r--) {
          for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (cell.t !== 5) continue;

            if (cell.bState === 'rest') {
              if (r + 1 < rows && grid[r + 1][c].t === 0) {
                cell.bState = 'tremble';
                cell.bTimer = TREMBLE_DUR;
              }
            } else if (cell.bState === 'tremble') {
              cell.bTimer -= dt;
              if (rnd(0, 1) < dt * 8) {
                fx.spawn('crumb', cellScreenX(c) + rnd(3, 15), cellScreenY(r) + T, {
                  c: BIOMES[biome].dirtHi, sz: 1, vx: rnd(-10, 10), vy: rnd(10, 28), g: 90, life: 0.3,
                });
              }
              if (cell.bTimer <= 0) {
                cell.bState = 'fall';
                cell.vy = 28;
                cell.yOff = 0;
                snd('whoosh');
              }
            } else if (cell.bState === 'fall') {
              cell.vy = Math.min(210, cell.vy + 380 * dt);
              cell.yOff += cell.vy * dt;

              // Check beetle crush mid-fall
              const curY = r * T + cell.yOff;
              for (let i = 0; i < beetles.length; i++) {
                const bt = beetles[i];
                if (!bt.alive) continue;
                const bx = bt.x, by = bt.row * T + 9;
                if (Math.abs(bx - (c * T + 9)) < 11 && Math.abs(by - (curY + 9)) < 12) {
                  bt.alive = false;
                  const sx = OX + bx, sy = viewTop() + by - camY;
                  api.stars(sx, sy, '#ffe066', 7);
                  api.popnum(sx, sy - 6, '+1!', '#ffe866', 0.65);
                  api.hitStop(0.036);
                  api.shake(2.8);
                  snd('crash');
                  api.bonus(1, sx, sy - 10);
                }
              }

              // Check player crush
              if (inv <= 0 && c === pCol && Math.abs((pY + 9) - (curY + 9)) < 12) {
                grid[r][c] = emptyCell();
                hurtPlayer(true);
                continue;
              }

              if (cell.yOff >= T) {
                if (r + 1 < rows && grid[r + 1][c].t === 0) {
                  const carry = cell.yOff - T;
                  const vyKeep = cell.vy;
                  grid[r + 1][c] = { t: 5, hp: 99, gc: 0, v: 0, bState: 'fall', bTimer: 0, vy: vyKeep, yOff: carry };
                  grid[r][c] = emptyCell();
                } else {
                  cell.bState = 'rest';
                  cell.vy = 0;
                  cell.yOff = 0;
                  api.dust(cellScreenX(c) + 9, cellScreenY(r) + T, '#c8b8b8', 4);
                  api.shake(1.8);
                  snd('thunk');
                }
              }
            }
          }
        }

        // Update patrolling beetles
        const e = easeOf('dig');
        const bSpd = (18 + Math.min(26, L * 2.5)) * (1 - e * 0.45);
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const nx = bt.x + bt.dir * bSpd * dt;
          const checkCol = Math.floor((nx + bt.dir * 6) / T);
          if (checkCol < 0 || checkCol >= COLS || isSolid(bt.row, checkCol)) {
            bt.dir = -bt.dir;
          } else {
            bt.x = nx;
          }
          // Contact with player
          if (inv <= 0 && Math.abs(bt.x - (pX + 9)) < 10 && Math.abs(bt.row * T - pY) < 10) {
            hurtPlayer(false);
          }
        }
      },

      render(ctx, P) {
        const ch = chNow();
        const b = BIOMES[biome];
        const vTop = viewTop();
        const vBot = botSafe();

        // Deep background cavern fill
        P.r(0, 0, RW, ch, b.wallDk);
        P.r(OX, vTop, COLS * T, vBot - vTop, b.back);

        // Subtle strata speckles in background
        const rStart = Math.max(0, Math.floor(camY / T) - 1);
        const rEnd = Math.min(rows - 1, Math.ceil((camY + (vBot - vTop)) / T) + 1);

        // Side cave walls (tiled cleanly)
        const wallImg = makeSideWall(biome);
        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + T < vTop || sy > vBot) continue;
          ctx.drawImage(wallImg, 0, sy);
          ctx.save();
          ctx.translate(RW, sy);
          ctx.scale(-1, 1);
          ctx.drawImage(wallImg, 0, 0);
          ctx.restore();
        }

        // Grid tiles
        const obsImg = makeObsidianTile();
        const slimeImg = makeSlimeTile();
        const boulderImg = makeBoulderTile();
        for (let r = rStart; r <= rEnd; r++) {
          const sy = cellScreenY(r);
          if (sy + T < vTop || sy > vBot) continue;
          for (let c = 0; c < COLS; c++) {
            const sx = cellScreenX(c);
            const cell = grid[r][c];
            if (cell.t === 0) {
              // Subtle back-wall pebble
              if (PX.hash(c, r, 41) > 0.72) {
                P.r(sx + 6 + (r & 3), sy + 7 + (c & 3), 2, 2, b.backSpot);
              }
              continue;
            }
            if (cell.t === 1) {
              ctx.drawImage(makeDirtTile(biome, cell.v), sx, sy);
            } else if (cell.t === 2) {
              ctx.drawImage(makeRockTile(biome, cell.hp <= 1), sx, sy);
            } else if (cell.t === 3) {
              ctx.drawImage(obsImg, sx, sy);
            } else if (cell.t === 7) {
              ctx.drawImage(slimeImg, sx, sy);
            } else if (cell.t === 4) {
              drawGemSprite(P, sx, sy, cell.gc, timeT * 3 + r + c * 1.7);
            } else if (cell.t === 5) {
              const jx = cell.bState === 'tremble' ? (Math.sin(timeT * 60) > 0 ? 1 : -1) : 0;
              const jy = cell.bState === 'fall' ? Math.round(cell.yOff) : 0;
              ctx.drawImage(boulderImg, sx + jx, sy + jy);
            } else if (cell.t === 6) {
              // Golden aura behind chest
              const pulse = 0.22 + 0.1 * Math.sin(timeT * 6);
              ctx.globalAlpha = pulse;
              P.r(sx - 4, sy - 4, T + 8, T + 8, '#ffd23a');
              ctx.globalAlpha = 1;
              drawChestSprite(P, sx, sy, timeT);
            }
          }
        }

        // Beetles
        for (let i = 0; i < beetles.length; i++) {
          const bt = beetles[i];
          if (!bt.alive) continue;
          const by = cellScreenY(bt.row) + 9;
          if (by < vTop - 10 || by > vBot + 10) continue;
          drawBeetle(P, OX + bt.x, by, bt.dir, timeT);
        }

        // Player (Abibyan + pickaxe)
        const pxS = Math.round(OX + pX + 9);
        const pyS = Math.round(viewTop() + pY - camY + 12);
        if (!(inv > 0 && (Math.floor(timeT * 16) & 1))) {
          const p = mp(0.5, { pose: swingT > 0 ? 'up' : 'idle', dir: pDir });
          p.eyes = { mode: api.over_ ? 'dizzy' : inv > 0 ? 'wide' : 'open', look: [pDir, swingDir === 'D' && swingT > 0 ? 1 : 0] };
          if (levelCleared) { p.pose = 'up'; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; }
          drawM(ctx, p, pxS, pyS, pSq);
          // Animated pickaxe
          const sp = swingT > 0 ? 1 - (swingT / SWING_DUR) : 0.05;
          drawPickaxe(P, pxS + pDir * 5, pyS - 5, pDir, sp);
        }

        // Warm flickering Bayer/pixel radial torch darkness overlay
        const flick = Math.sin(timeT * 11) * 3 + Math.sin(timeT * 23) * 1.5;
        const torchRad = 32 + torch * 68 + flick;
        const blk = 6;
        const tx = pxS, ty = pyS - 4;
        const chestX = cellScreenX(4) + 9;
        const chestY = cellScreenY(targetDepth) + 9;
        for (let yy = vTop; yy < vBot; yy += blk) {
          for (let xx = OX; xx < OX + COLS * T; xx += blk) {
            const dx = (xx + 3) - tx;
            const dy = (yy + 3) - ty;
            const d = Math.sqrt(dx * dx + dy * dy);
            let dark = clamp((d - torchRad * 0.55) / (torchRad * 0.85), 0, 1);
            // Chest lantern pierce
            const cdx = (xx + 3) - chestX, cdy = (yy + 3) - chestY;
            const cd = Math.sqrt(cdx * cdx + cdy * cdy);
            if (cd < 38) dark = Math.min(dark, clamp(cd / 38, 0, 1) * 0.55);
            // Bayer dither stepping for crisp pixel-art falloff
            const thr = BAYER4[(yy >> 2) & 3][(xx >> 2) & 3] / 16;
            let a = 0;
            if (dark > 0.78 + thr * 0.2) a = 0.56;
            else if (dark > 0.48 + thr * 0.22) a = 0.34;
            else if (dark > 0.2 + thr * 0.22) a = 0.14;
            if (a > 0) {
              ctx.globalAlpha = a;
              P.r(xx, yy, blk, Math.min(blk, vBot - yy), '#0b0712');
            }
          }
        }
        ctx.globalAlpha = 1;

        // Subtle warm torch halo around player
        ctx.globalAlpha = 0.08 + torch * 0.06;
        P.r(pxS - 18, pyS - 22, 36, 36, b.glowTint);
        ctx.globalAlpha = 1;

        if (flashT > 0) {
          ctx.globalAlpha = Math.min(0.4, flashT);
          P.r(0, vTop, RW, vBot - vTop, '#ff4838');
          ctx.globalAlpha = 1;
        }

        // Top cave header bar (y >= 60 on tall screens!)
        const hY = topSafe();
        P.r(0, hY, RW, 18, '#18101c');
        P.hl(0, hY + 17, RW, b.wallHi);
        // Torch meter
        const barX = 12, barY = hY + 5, barW = 74, barH = 8;
        P.r(barX - 1, barY - 1, barW + 2, barH + 2, '#0d0810');
        P.r(barX, barY, barW, barH, '#2e2230');
        const fw = Math.round(barW * clamp(torch, 0, 1));
        if (fw > 0) {
          const fc = torch > 0.4 ? '#ffbe3b' : (Math.floor(timeT * 10) & 1) ? '#ff4a3d' : '#ff9038';
          P.r(barX, barY, fw, barH, fc);
          P.hl(barX, barY, fw, '#fff09a');
        }
        // Tiny flame icon left of bar
        P.r(5, hY + 6, 4, 6, '#ff7828');
        P.r(6, hY + 5, 2, 4, '#ffe66a');
        P.p(6, hY + 4, '#ffffff');

        // Depth meter (right side of header)
        const dX = 98, dW = 70;
        P.r(dX - 1, barY - 1, dW + 2, barH + 2, '#0d0810');
        P.r(dX, barY, dW, barH, '#241c2c');
        const pw = Math.round(dW * clamp(maxDepth / targetDepth, 0, 1));
        if (pw > 0) {
          P.r(dX, barY, pw, barH, '#48d0a0');
          P.hl(dX, barY, pw, '#a8ffd8');
        }
        // Mini chest pip at right end
        P.r(dX + dW - 4, barY - 1, 5, 6, '#ffd23a');
        P.p(dX + dW - 2, barY + 1, '#fff8c8');

        // Bottom cave ledge trim
        if (vBot < ch) {
          P.r(0, vBot, RW, ch - vBot, b.wallDk);
          P.hl(0, vBot, RW, b.wallHi);
        }
      },

      down(x, y) {
        ptrDown = true;
        ptrX = x;
        ptrY = y;
        ptrDragged = false;
      },

      move(x, y) {
        if (!ptrDown || ptrDragged) return;
        const dx = x - ptrX, dy = y - ptrY;
        if (dx * dx + dy * dy >= 144) { // >= 12px swipe vector
          ptrDragged = true;
          if (Math.abs(dx) > Math.abs(dy)) queueInput(dx < 0 ? 'L' : 'R');
          else if (dy > 0) queueInput('D');
        }
      },

      up(x, y) {
        if (!ptrDown) return;
        const wasDrag = ptrDragged;
        ptrDown = false;
        ptrDragged = false;
        if (wasDrag) return;
        // Directional zone relative to Abibyan
        const pxS = cellScreenX(pCol) + 9;
        const pyS = cellScreenY(pRow) + 9;
        const dx = x - pxS, dy = y - pyS;
        if (dy > 10 && Math.abs(dx) <= Math.abs(dy) * 1.15) queueInput('D');
        else if (dx < -6) queueInput('L');
        else if (dx > 6) queueInput('R');
        else queueInput('D');
      },

      key(k, d) {
        if (!d) return;
        if (k === 'ArrowLeft' || k === 'KeyA') queueInput('L');
        else if (k === 'ArrowRight' || k === 'KeyD') queueInput('R');
        else if (k === 'ArrowDown' || k === 'KeyS') queueInput('D');
      },

      st: () => ({
        col: pCol,
        row: pRow,
        depth: maxDepth,
        targetDepth,
        torch,
        gems: countType(4),
        boulders: countType(5),
        beetles: beetles.filter((x) => x.alive).length,
        inv,
      }),
    };

    return g;
  }

  return Dig;
});
