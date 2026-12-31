'use strict';
// ===== Прихожая — drawn by hand from the user's photos (IMG_7781 / 7782) =====
// coffered wooden ceiling with painted panels + round frosted plafond; left: open wardrobe & tall wrought-iron mirror (= Гардероб);
// centre: the front door (parcels come in here); two lantern sconces (warm + soft white); folded drying rack.
// Round 6 B: no doors to the Зал / Ванная any more (friends walk in from the edges); on the right the grey 4-tier etagere
// Round 8 (IMG_7819 / 7820 / 7814 / 7818 / 7813 / 7821 / 7811 / 7822–7826): no lamp, no masks — on top the GL.iNet router with two Hornet
// figures (Silksong) behind it, the figurines on the 2nd tray, the Linux TV box on the 3rd, the toys on the bottom one; a robot vacuum dock.
const HALL = (() => {
  const SP = MONKEY.sprite, K = MONKEY.K, IT = K.IT, R = ROOMS, RW = R.RW, FLOOR = R.FLOOR, GROUND = R.GROUND, fur = R.fur, hash = PX.hash;
  // ---- layout (canvas px): art, hotspots and tests read these ----
  const CEIL = 30, WARD = [0, 72, 34, 156], MIRROR = [36, 120, 30, 108] /* Round 15b #2: lower (was 88, 140 tall) */, FRONT = [70, 108, 40, 120];
  const GL1 = Math.round(MIRROR[3] * 0.28), GL2 = Math.round(MIRROR[3] * 0.58); // the two glare streaks on the glass
  // two lanterns flank the front door: warm one over the mirror, soft-white one on the other side (user); folded drying rack leans on the wardrobe
  const SCONCES = [[59, 66, 0], [111, 66, 1]], RACK = [4, 184, 26, 52], RACK_OPEN = [14, 198, 66, 50];
  // Round 7 #2: a small wooden key rack between the front door and the etagere; Жучок hangs on its middle hook by his gold chain
  const KEYS = [112, 95, 19, 4], ZHOOK = [121, 101], ZHUK = [121, 128];
  const DOOR = '#6e3b1f', DOOR_D = '#4e2812', DOOR_L = '#8c5330', CAS = '#5a2f17';
  // ---- the etagere: 4 dark-grey dimpled plastic trays on round poles (Round 8: the drum lamp is gone) ----
  // LIPS = the top of each tray's front rim; things stand on the tray surface just above it (back row 3 px higher)
  const ETAG = [142, 132, 36, 96], LIPS = [154, 177, 200, 223], DOCK = [116, 217, 20, 13], ROUTER = [150, LIPS[0] - 8], PAINTING = [132, 44, 46, 64];
  const TIERS = LIPS.map((L, i) => { const y = i ? LIPS[i - 1] + 4 : ETAG[1]; return [144, y, 32, L + 3 - y]; });
  const TRAY = '#3e4244', TRAY_D = '#33373a', TRAY_L = '#4c5153', RIM = '#5c6163', RIM_L = '#7a7f82', POLE = '#4e5356', POLE_L = '#6e7376', CABLE = '#151618';
  // tiny figurines as pixel maps ('.' = empty), drawn from the photos; tier 1 = top (the Hornets), tier 2 = the figurines (IMG_7814 / 7818), tier 4 = bottom (IMG_7811 / 7822–7826)
  const FP = {
    orang: { o: '#8a4520', d: '#5a2a10', f: '#a07a5e', e: '#120c0a', m: '#3a2418', l: '#a85a28' },
    horse: { b: '#b0a090', d: '#7a6c60', w: '#f4f0ea', k: '#1a1414', r: '#d8302a', s: '#c8c8cc', m: '#ece4d8', p: '#e8a8b0' },
    cat: { w: '#f4f2ee', k: '#2a2a2a', n: '#c87070', b: '#c8ccd4', s: '#8a5a32', g: '#e0dcd4' },
    gnome: { r: '#d8302a', R: '#a82420', w: '#f4f2ee', W: '#d4d0c8', p: '#f0b8a0', g: '#a8a49c' },
    coins: { w: '#f2eee6', d: '#c8c2b8', y: '#e0b440', Y: '#a88420', c: '#b4b4b4', C: '#7a7a7a' },
    spike: { b: '#6a8ad8', e: '#f4f4f4', k: '#141414', y: '#e8e070', r: '#d83030', g: '#6cc070', G: '#4a9a50' }, // Спайк: green, the blue crest, a yellow beak
    shyguy: { r: '#d8302a', R: '#a82420', w: '#f4f2ee', W: '#d6d0c8', k: '#141010', b: '#3a6ad8', v: '#8a4ac8' }, // Скромник (Shy Guy): red robe, the white mask, blue + purple feet
    hornet: { w: '#ede8e2', W: '#c4bcb4', k: '#18141c', r: '#d02a2a', R: '#9a1e1e', p: '#e8b0a8' }, // Хорнет (Silksong): soft warm-shaded horned mask + red cloak
    alien: { g: '#aaa69c', G: '#86827a', k: '#202020' },
    hankey: { r: '#d8302a', w: '#f4f4f4', b: '#7a4a28', B: '#5a3418', k: '#141010', m: '#c83a3a' },
    bear: { b: '#7ab8d8', g: '#7ac890', G: '#5aa070', k: '#202020', p: '#e88aa0', r: '#d83030' },
    mole: { b: '#6a4630', B: '#4e3222', k: '#141010', w: '#f4f2ee' }, // Монти Мол: brown, the white face
    goomba: { b: '#7a4a2a', B: '#5a3418', w: '#f4f4f4', k: '#141010', l: '#e8c8a0' },
    towel: { b: '#4a5ab8', B: '#36428a', w: '#f4f4f4', k: '#141010', y: '#e8c060' },
    tux: { k: '#141418', w: '#f4f4f4', y: '#f0b020' },
  };
  const FM = {
    orang: ['..ooo.oo.', '.ooooo..o', '.offffo.o', '.ofefeo.o', '.offmfo.o', 'oolllloo.', 'o.llll...', 'o.llllo..', '.dd..dd..'],
    // the plush pony sits up, head turned to the tray: white mane + tail, pink ear, light muzzle, the red collar with a silver chain
    horse: ['...pp......', '..wbbb.....', '..wbkbbb...', '.wwbbbbbbm.', '.wbbbbbmmmm', '.wbbbbbmmdm', '.wbbb..mmm.', '.wbbrsrr...', '..bbbbbb...', '.bbbbbbbb..', 'wbbdbbbdbb.', 'wbbdbbbdbbb', '.ddbbbbbdd.'],
    cat: ['w...w..', 'ww.ww..', 'wwwww..', 'wkwkw..', 'wwnww..', '.bbb...', '.wsw..w', '.wwws.w', '.swww.s', '.wsww.w', '.wwwwww'],
    gnome: ['...r.', '..rr.', '.rRr.', 'rRrRr', 'rrrrr', 'wwpww', 'wwwww', 'gwwwg', 'ggWgg'],
    coins: ['.wwwwwwwwwwww.', 'wwcwyywcyywcww', 'wyYwwCyYywwyww', '.dddddddddddd.'],
    spike: ['...b...', '.kbbbk.', '.eebee.', '.yyyyy.', 'yrrrrry', '.yyyyy.', 'ggggggg', 'gGgggGg', '.ggggg.', 'gg...gg'],
    shyguy: ['..rrr..', '.rwwwr.', 'rwkwkwr', 'rwkwkwr', 'rWwkwWr', '.rWwWr.', 'RrkkkrR', '.rrrrr.', '.bb.vv.'],
    hornet: ['w....w.', 'w....w.', '.w..w..', '.wwww..', 'wwwwww.', 'wkwwkw.', 'wkwwkW.', '.wwwW..', '..pr...', '.rrrr..', 'rrrrRr.', 'rrrRRR.'],
    alien: ['.ggg.', 'ggggg', 'gkgkg', 'ggggg', '.ggg.', '..g..', '.ggg.', 'G.g.G', 'g.g.g', '..g..', '.g.g.', '.G.G.'],
    // Mr. Hankey: the Santa hat, eyes, the big smile, thin black arms with white gloves
    hankey: ['....rw.', '...rr..', '..rrr..', '.wwwww.', '.bbbbb.', '.wkbwk.', '.bbbbb.', '.kmmmk.', '.bkkkb.', 'kbbbbbk', 'wbbbbbw', '.bbbBb.', '.bbbBb.', '..bBB..'],
    bear: ['.bb.bb.', '.bbbbb.', '.bkbkb.', '..bpb..', 'bggrggb', 'bgggggb', '.grggr.', '.gg.gg.', '.GG.GG.'],
    mole: ['.bbbbb.', 'bbbbbbb', 'bkbbbkb', 'bbwwwbb', 'bwwkwwb', '.bwwwb.', 'bbwwwbb', 'bwwwwwb', 'BB...BB'],
    goomba: ['.bbbb.', 'bbbbbb', 'bwkkwb', 'bbbbbb', '.lwwl.', 'kk..kk'],
    towel: ['bbbbbbb', 'bwwbwwb', 'bwkbkwb', 'bbbbbbb', 'wwwwwww', 'bbbbbbb', 'wwwwwww', 'BbbbbbB', '.y...y.'],
    tux: ['.kkk.', 'kwkwk', 'kkykk', 'kwwwk', 'kwwwk', 'y...y'],
  };
  // [id, map, x, row (0 = back, 1 = front), line key, mirrored]; drawn back row first, then the front row (array order within a row)
  const FIGS = {
    1: [['hornetL', 'hornet', 144, 0, 'g_hornet'], ['hornetR', 'hornet', 169, 0, 'g_hornet', 1]], // the two Hornets peek out behind the router (it is drawn over them)
    2: [['orangL', 'orang', 143, 1, 'g_toyOrang'], ['horse', 'horse', 148, 0, 'g_toyHorse'], ['gnome1', 'gnome', 155, 1, 'g_toyGnome'], ['coins', 'coins', 158, 1, 'g_toyCoins'],
      ['cat', 'cat', 162, 0, 'g_toyCat'], ['gnome2', 'gnome', 166, 1, 'g_toyGnome'], ['orangR', 'orang', 169, 1, 'g_toyOrang', 1]],
    4: [['spike', 'spike', 143, 0, 'g_figSpike'], ['hankey', 'hankey', 147, 1, 'g_figHankey'], ['alien', 'alien', 152, 0, 'g_figAlien'],
      ['bear', 'bear', 155, 1, 'g_figBear'], ['mole', 'mole', 159, 0, 'g_figMole'], ['goomba', 'goomba', 162, 1, 'g_figGoomba'], ['towel', 'towel', 168, 0, 'g_figTowel'], ['shyguy', 'shyguy', 171, 1, 'g_figShy']], // Round 9 #9/#10: the pink-purple figure and the red «чирик» bird are gone
  };
  const FIG_ORDER = {}; for (const t in FIGS) FIG_ORDER[t] = FIGS[t].filter((f) => !f[3]).concat(FIGS[t].filter((f) => f[3]));
  // Round 9 #2: each shelf is bought — tier 1 the Hornets, tier 2 the toys, tier 4 the Nintendo figurines and (separately) the South Park ones
  const SP_FIGS = ['hankey', 'alien', 'towel'], figOn = (tier, f, it) => !!it && (tier === 1 ? !!it.hornets : tier === 2 ? !!it.toys : SP_FIGS.includes(f[0]) ? !!it.figsSP : !!it.figsN);
  const figList = (tier, it) => FIGS[tier].filter((f) => figOn(tier, f, it));
  const figFoot = (tier, row) => LIPS[tier - 1] - (row ? 1 : 3);
  const pmap = (key, flip) => fur('hfig_' + key + (flip ? '_f' : ''), () => { const rows = FM[key], pal = FP[key], h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = PX.canvas(w, h), x = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(flip ? w - 1 - i : i, y, 1, 1); } })); return c; });
  // ---------- sprites ----------
  const S = {
    // brown panel door with casing (наличник); w,h = outer size incl. casing; glass: small frosted inset (Зал door)
    door: (w, h, kind) => SP(w, h, (a) => {
      const cs = a.mat('hCas', CAS, 0), dr = a.mat('hDoor', DOOR, 0), dl = a.mat('hDoorL', DOOR_L, 0);
      a.box(0, 0, w, h, IT, cs); a.box(0, 0, w, 3, IT, dl);
      a.box(3, 4, w - 3, h, IT, dr);
      const pw = w - 12;
      a.rbox(6, 9, 6 + pw, kind === 'front' ? 52 : 50, 2, IT, dl, { flat: 0.5, bulge: 0.25 });
      a.rbox(6, kind === 'front' ? 58 : 56, 6 + pw, h - 8, 2, IT, dl, { flat: 0.5, bulge: 0.25 });
    }, (d) => {
      d.hline(3, w - 4, 4, '#32170a'); for (let y = 4; y < h; y++) { d.px(3, y, '#32170a'); d.px(w - 4, y, '#864e2e'); }
      // crisp recessed panel molding bevels (top/left shadow, bottom/right highlight)
      const p1b = kind === 'front' ? 52 : 50, p2t = kind === 'front' ? 58 : 56, px1 = w - 7;
      for (const [y0, y1] of [[9, p1b], [p2t, h - 8]]) {
        d.hline(7, px1, y0, '#3e1e0e'); d.hline(7, px1, y1, '#a66a42');
        for (let y = y0 + 1; y < y1; y++) { d.px(6, y, '#3e1e0e'); d.px(px1, y, '#a66a42'); }
      }
      // brass handle + escutcheon plate + peephole
      const hx = kind === 'front' ? w - 9 : w - 8, hy = Math.round(h * 0.52);
      for (let y = hy - 4; y <= hy + 3; y++) d.px(hx + 1, y, '#9c7224');
      d.px(hx + 1, hy - 3, '#f2d06b'); d.px(hx - 2, hy, '#f6dc84'); d.px(hx - 1, hy, '#f2cf6a'); d.px(hx, hy, '#d9a83a'); d.px(hx - 2, hy + 1, '#9c7224'); d.px(hx - 1, hy + 1, '#b98a2a');
      if (kind === 'front') {
        const mx = Math.round(w / 2); d.px(mx, 39, '#e8c464'); d.px(mx, 40, '#120804'); d.px(mx + 1, 40, '#a88034');
        for (const y of [hy - 8, hy + 6]) { d.px(hx, y, '#261208'); d.px(hx + 1, y, '#c49844'); }
      }
      // clean vertical wood-grain clusters instead of noisy speckles
      for (let x = 9; x < w - 9; x += 6) for (let y = 13; y < h - 14; y += 14) if (d.on(x, y)) {
        d.shade(x, y, -1); if (d.on(x, y + 1)) d.shade(x, y + 1, -1); if (d.on(x, y + 2)) d.shade(x, y + 2, -1);
      }
    }),
    // open wardrobe with shelves: folded clothes, a bag, shoe box
    ward: () => SP(WARD[2], WARD[3], (a) => {
      const wd = a.mat('hWard', '#7a5236', 0), wi = a.mat('hWardIn', '#5e3e28', 0), wl = a.mat('hWardL', '#93663f', 0);
      a.box(0, 0, 34, 156, IT, wd); a.box(3, 4, 31, 150, IT, wi, { flat: 0.4 });
      for (const y of [30, 62, 94, 124]) a.box(3, y, 31, y + 3, IT, wl);
      a.box(0, 150, 34, 156, IT, wd);
      const cl = (x0, y0, w, cols) => cols.forEach((c, i) => a.rbox(x0, y0 - (i + 1) * 4, x0 + w, y0 - i * 4, 1.5, IT, a.mat('hCl' + c.slice(1), c)));
      cl(5, 30, 22, ['#e9e2d6', '#c94f6b', '#8fa6c8', '#f0d0a8']);
      cl(6, 62, 12, ['#5d6a80', '#2e3a4e']); a.rbox(19, 46, 29, 62, 2, IT, a.mat('hBag', '#3a3a40'));
      cl(5, 94, 20, ['#ffffff', '#f2e6cc', '#b8b0a8']);
      a.rbox(6, 106, 27, 124, 1, IT, a.mat('hBox', '#c8a06a'));
      a.ell(10, 146, 5, 3, IT, a.mat('hShoe', '#2a2a30')); a.ell(22, 146, 5, 3, IT, a.mat('hShoe2', '#8a5a3a'));
    }, (d) => {
      for (const sy of [33, 65, 97, 127]) { d.hline(4, 30, sy, '#341e12'); d.hline(4, 30, sy + 1, '#442a1a'); }
      for (let y = 14; y < 146; y += 18) { d.px(1, y, '#8f6342'); d.px(1, y + 1, '#8f6342'); d.px(1, y + 2, '#623f27'); }
      d.hline(8, 25, 115, '#a07a48'); d.px(22, 50, '#7a7a84'); d.px(23, 49, '#7a7a84');
    }),
    // tall floor mirror in a black wrought-iron frame with a curly crest
    mirror: () => { const W = MIRROR[2], H = MIRROR[3], c = W / 2; return SP(W, H, (a) => {
      const ir = a.mat('hIron', '#2a2628'); a.rbox(0, 8, W, H, 3, IT, ir);
      a.rbox(2, 11, W - 2, H - 3, 2, IT, a.mat('hGlass', '#c4d4de'), { flat: 0.78 });
      a.tube([[3, 10, 1], [c - 6, 4, 1], [c, 2, 1], [c + 6, 4, 1], [W - 3, 10, 1]], IT, ir); a.ell(c, 5, 2, 2, IT, ir);
    }, (d) => {
      // clean cool-silver glass gradient (no harsh checkerboard noise) + recessed frame edge + double gleam
      for (let y = 12; y < H - 4; y++) {
        const col = y < 34 ? '#d8e6ee' : y < 64 ? '#cad8e2' : '#bccad6';
        d.hline(3, W - 4, y, col);
      }
      d.hline(3, W - 4, 12, '#8fa2b2'); for (let y = 12; y < H - 4; y++) { d.px(3, y, '#8fa2b2'); d.px(W - 4, y, '#e6f2fa'); }
      d.hline(3, W - 4, 13, '#e8f4fc');
      for (let k = 0; k < 14; k++) { d.px(5 + k, GL1 + k * 2, '#f6fbff'); d.px(6 + k, GL1 + k * 2, '#eef6fc'); d.px(10 + k, GL2 + k * 2, '#e8f4fa'); }
      for (let y = H - 36; y < H - 5; y++) if (d.on(14, y)) d.px(14, y, '#a4b4c0');
      d.px(c - 4, 5, '#7a7478'); d.px(c + 4, 5, '#7a7478'); d.px(c, 3, '#8a8488'); d.px(c, 5, '#585256');
    }); },
    // round frosted bowl plafond (like the photo): short bronze stem, dark rim, frosted dome with a lace pattern, a little finial
    plafond: (off) => SP(36, 22, (a) => {
      const br = a.mat('hBr', '#6a4a2a', 2);
      a.tube([[18, 0, 0.8], [18, 4, 0.8]], IT, br); a.ell(18, 4, 4, 1.5, IT, br);
      a.ell(18, 7, 17, 13, IT, a.mat(off ? 'hPlafOff' : 'hPlaf', off ? '#9e978b' : '#f4eee2', 3), { clip: (x, y) => y >= 7 }); a.box(0, 5, 36, 8, IT, br);
      a.ell(18, 20, 2, 1.5, IT, br);
    }, (d) => { for (let k = 0; k < 7; k++) { const an = Math.PI * (0.15 + k * 0.7 / 6), x = Math.round(18 - Math.cos(an) * 12), y = Math.round(8 + Math.sin(an) * 8); d.px(x, y, off ? '#827b70' : '#d8ccb4'); d.px(x + 1, y + 1, off ? '#8d867b' : '#e4dac6'); }
      for (let x = 4; x < 33; x += 3) d.px(x, 9, off ? '#8a8278' : '#e0d4bc'); if (!off) { d.px(10, 11, '#ffffff'); d.px(11, 11, '#ffffff'); d.px(12, 12, '#ffffff'); } d.hline(1, 34, 5, '#8a6a42'); }),
    // lantern sconce: wooden frame, warm frosted glass
    sconce: (soft) => SP(10, 18, (a) => {
      const wd = a.mat('hScW', '#3a2414'); a.box(0, 2, 10, 17, IT, wd); a.box(2, 4, 8, 15, IT, soft ? a.mat('hScS', '#f3f0e8', 3) : a.mat('hScG', '#f5d690', 3));
      a.box(1, 0, 9, 2, IT, wd);
    }, (d) => { const h = soft ? '#ffffff' : '#fff4cc'; d.px(5, 6, h); d.px(4, 7, h); d.hline(2, 7, 9, '#5a3a20'); }),
    // the drying rack, folded flat and leaning on the wardrobe (2px metallic chrome rails, specular rods, pivot brackets & rubber caps)
    rack: () => SP(RACK[2], RACK[3], () => {}, (d) => {
      const W = RACK[2], H = RACK[3], lean = (y) => Math.round(3 * (1 - y / (H - 1))), ch = '#c8ced6', cd = '#626872', cm = '#8e96a0', ck = '#eef4fa';
      for (let y = 0; y < H - 2; y++) {
        const o = lean(y);
        d.px(2 + o, y, ck); d.px(3 + o, y, ch); d.px(4 + o, y, cd);
        d.px(W - 6 + o, y, ck); d.px(W - 5 + o, y, ch); d.px(W - 4 + o, y, cd);
      }
      d.hline(2 + lean(0), W - 4 + lean(0), 0, ck); d.hline(2 + lean(1), W - 4 + lean(1), 1, ch); d.hline(3 + lean(2), W - 5 + lean(2), 2, cd);
      for (let y = 5; y < H - 8; y += 3) {
        const o = lean(y), mid = Math.floor((W - 2) / 2) + o;
        d.hline(5 + o, W - 7 + o, y, (y / 3) % 2 ? ch : '#b4bac2');
        d.px(mid, y, ck); d.px(mid + 1, y, '#dce4ee');
        if (y + 1 < H - 8) d.hline(5 + o, W - 7 + o, y + 1, cm);
      }
      for (const y of [23, 24, 25]) { const o = lean(y); d.px(1 + o, y, '#424750'); d.px(2 + o, y, '#6e747e'); d.px(W - 3 + o, y, '#424750'); d.px(W - 4 + o, y, '#6e747e'); } // pivot brackets
      for (const x of [1, W - 6]) { d.hline(x, x + 4, H - 3, '#4c5058'); d.hline(x, x + 4, H - 2, '#34363c'); d.hline(x, x + 4, H - 1, '#202026'); } // sculpted rubber caps
    }),
    // 3 native pixel intermediate fold stages (no mixel horizontal stretch)
    rackMid1: () => SP(34, 50, () => {}, (d) => {
      const ch = '#c8ced6', cd = '#8a9099', ck = '#eef4fa', dk = '#484e58', ft = '#26262c';
      for (let t = 0; t <= 30; t++) {
        const y = 17 + t, xl = Math.round(10 + t * 0.45), xr = Math.round(23 - t * 0.45);
        d.px(xl, y, cd); d.px(xl + 1, y, ch); d.px(xr, y, cd); d.px(xr - 1, y, ch);
      }
      d.hline(15, 18, 31, dk); d.hline(15, 18, 32, dk);
      for (const fx of [9, 21]) { d.hline(fx, fx + 3, 47, '#3a3a40'); d.hline(fx, fx + 3, 48, ft); }
      d.hline(8, 25, 14, ck); d.hline(8, 25, 15, ch); d.hline(8, 25, 22, cd);
      for (let y = 14; y <= 22; y++) { d.px(8, y, ch); d.px(9, y, cd); d.px(24, y, ch); d.px(25, y, cd); }
      for (const ry of [17, 19, 21]) d.hline(10, 23, ry, ch);
      for (let y = 10; y <= 21; y++) { d.px(6, y, ch); d.px(7, y, cd); d.px(26, y, ch); d.px(27, y, cd); }
    }),
    rackMid2: () => SP(48, 50, () => {}, (d) => {
      const ch = '#c8ced6', cd = '#8a9099', ck = '#eef4fa', dk = '#484e58', ft = '#26262c';
      for (let t = 0; t <= 30; t++) {
        const y = 17 + t, xl = Math.round(13 + t * 0.68), xr = Math.round(34 - t * 0.68);
        d.px(xl, y, cd); d.px(xl + 1, y, ch); d.px(xr, y, cd); d.px(xr - 1, y, ch);
      }
      d.hline(22, 25, 31, dk); d.hline(22, 25, 32, dk);
      for (const fx of [13, 31]) { d.hline(fx, fx + 3, 47, '#3a3a40'); d.hline(fx, fx + 3, 48, ft); }
      d.hline(11, 36, 14, ck); d.hline(11, 36, 15, ch); d.hline(11, 36, 22, cd);
      for (let y = 14; y <= 22; y++) { d.px(11, y, ch); d.px(12, y, cd); d.px(35, y, ch); d.px(36, y, cd); }
      for (const ry of [17, 19, 21]) d.hline(13, 34, ry, ch);
      for (let i = 0; i <= 6; i++) {
        const yt = Math.round(14 - i * 0.6), yb = Math.round(22 - i * 0.6);
        d.px(11 - i, yt, ck); d.px(11 - i, yb, cd); d.px(36 + i, yt, ck); d.px(36 + i, yb, cd);
      }
    }),
    rackMid3: () => SP(58, 50, () => {}, (d) => {
      const ch = '#c8ced6', cd = '#8a9099', ck = '#eef4fa', dk = '#484e58', ft = '#26262c';
      for (let t = 0; t <= 30; t++) {
        const y = 17 + t, xl = Math.round(15 + t * 0.78), xr = Math.round(42 - t * 0.78);
        d.px(xl, y, cd); d.px(xl + 1, y, ch); d.px(xr, y, cd); d.px(xr - 1, y, ch);
      }
      d.hline(27, 30, 31, dk); d.hline(27, 30, 32, dk);
      for (const fx of [16, 38]) { d.hline(fx, fx + 4, 47, '#3a3a40'); d.hline(fx, fx + 4, 48, ft); }
      d.hline(14, 43, 14, ck); d.hline(14, 43, 15, ch); d.hline(14, 43, 22, cd);
      for (let y = 14; y <= 22; y++) { d.px(14, y, ch); d.px(15, y, cd); d.px(42, y, ch); d.px(43, y, cd); }
      for (const ry of [17, 19, 21]) d.hline(16, 41, ry, ch);
      for (let i = 0; i <= 11; i++) {
        const yt = Math.round(14 - i * 0.45), yb = Math.round(22 - i * 0.45);
        d.px(14 - i, yt, ck); d.px(14 - i, yb, cd); d.px(43 + i, yt, ck); d.px(43 + i, yb, cd);
      }
    }),
    // freestanding unfolded winged drying rack (66x50): crossed A-frame legs, central 5-rod deck, angled left/right wings
    rackOpen: () => SP(RACK_OPEN[2], RACK_OPEN[3], () => {}, (d) => {
      const ch = '#c8ced6', cd = '#8a9099', ck = '#eef4fa', dk = '#484e58', ft = '#26262c', fth = '#3a3a40';
      // crossed X-frame chrome legs (from deck corners y=17 down to floor y=47)
      for (let t = 0; t <= 30; t++) {
        const y = 17 + t;
        const xl1 = Math.round(18 + t * 0.85), xr1 = Math.round(47 - t * 0.85);
        const xl2 = Math.round(17 + t * 0.15), xr2 = Math.round(48 - t * 0.15);
        d.px(xl1, y, cd); d.px(xl1 + 1, y, ch);
        d.px(xr1, y, cd); d.px(xr1 - 1, y, ch);
        if (t % 2 === 0) { d.px(xl2, y, '#9ca4ae'); d.px(xr2, y, '#9ca4ae'); }
      }
      // central pivot hinges & rubber floor feet
      d.hline(31, 34, 31, dk); d.hline(31, 34, 32, dk); d.px(32, 31, ck);
      for (const fx of [19, 43]) { d.hline(fx, fx + 4, 47, fth); d.hline(fx, fx + 4, 48, ft); }
      // bottom cross-brace
      d.hline(23, 42, 43, cd); d.hline(23, 42, 44, '#6a707a');
      // central drying deck outer frame (x=16..49, y=14..22)
      d.hline(16, 49, 14, ck); d.hline(16, 49, 15, ch);
      d.hline(16, 49, 22, cd); d.hline(16, 49, 23, '#6e747e');
      for (let y = 14; y <= 23; y++) { d.px(16, y, ch); d.px(17, y, cd); d.px(48, y, ch); d.px(49, y, cd); }
      // central parallel drying rods
      for (const ry of [17, 19, 21]) {
        d.hline(18, 47, ry, ch);
        d.px(22, ry, ck); d.px(33, ry, ck); d.px(42, ry, ck);
      }
      const vline = (x, y0, y1, col) => { for (let yy = y0; yy <= y1; yy++) d.px(x, yy, col); };
      // left unfolded angled wing (x=2..16, y=8..22)
      for (let i = 0; i <= 14; i++) {
        const x = 16 - i, yt = Math.round(14 - i * 0.42), yb = Math.round(22 - i * 0.42);
        d.px(x, yt, ck); d.px(x, yt + 1, ch);
        d.px(x, yb, cd);
        if (i % 3 === 1 && i < 13) vline(x, yt + 2, yb - 1, '#b6bcc6');
      }
      vline(2, 8, 17, ch); vline(3, 8, 17, cd); d.hline(2, 4, 8, ck);
      // wing support strut (left)
      for (let i = 0; i <= 8; i++) d.px(10 + i, 18 + Math.round(i * 0.9), '#9298a2');
      // right unfolded angled wing (x=49..63, y=8..22)
      for (let i = 0; i <= 14; i++) {
        const x = 49 + i, yt = Math.round(14 - i * 0.42), yb = Math.round(22 - i * 0.42);
        d.px(x, yt, ck); d.px(x, yt + 1, ch);
        d.px(x, yb, cd);
        if (i % 3 === 1 && i < 13) vline(x, yt + 2, yb - 1, '#b6bcc6');
      }
      vline(62, 8, 17, cd); vline(63, 8, 17, ch); d.hline(61, 63, 8, ck);
      // wing support strut (right)
      for (let i = 0; i <= 8; i++) d.px(55 - i, 18 + Math.round(i * 0.9), '#9298a2');
      // wing hinge joints
      d.hline(15, 17, 14, dk); d.hline(15, 17, 15, dk);
      d.hline(48, 50, 14, dk); d.hline(48, 50, 15, dk);
    }),
    // IMG_8172: large botanical painting — luminous creamy-white spider-lily blossoms & lush foliage on glowing coral-crimson to burgundy ground
    painting: () => SP(PAINTING[2], PAINTING[3], () => {}, (d) => {
      const W = PAINTING[2], H = PAINTING[3];
      // slim dark espresso frame + warm inner bevel
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (x === 0 || x === W - 1 || y === 0 || y === H - 1) { d.px(x, y, '#241614'); continue; }
        if (x === 1 || x === W - 2 || y === 1 || y === H - 2) { d.px(x, y, '#4a3028'); continue; }
        const dx = (x - W * 0.48) / (W * 0.5), dy = (y - H * 0.34) / (H * 0.55);
        const dist = Math.hypot(dx, dy) + PX.bayer(x, y) * 0.08;
        d.px(x, y, dist < 0.38 ? '#cc4d3d' : dist < 0.65 ? '#b33834' : dist < 0.92 ? '#87262a' : dist < 1.18 ? '#5c1c23' : '#3b131a');
      }
      // grouped 3x3 leafy clusters along bottom and sides
      for (let y = H - 24; y < H - 2; y += 3) {
        for (let x = 2; x < W - 3; x += 3) {
          const h = 10 + Math.round(Math.sin(x * 0.28) * 5 + Math.cos(x * 0.6) * 3);
          if (y >= H - 2 - h) {
            const n = hash(x, y, 7);
            const col = n < 0.16 ? '#638945' : n < 0.30 ? '#b98f3f' : n < 0.62 ? '#2f542c' : '#1e3920';
            d.hline(x, Math.min(W - 3, x + 2), y, col);
            if (y + 1 < H - 2) d.hline(x, Math.min(W - 3, x + 2), y + 1, col);
            if (y + 2 < H - 2 && n > 0.35) d.hline(x, Math.min(W - 3, x + 1), y + 2, '#1e3920');
          }
        }
      }
      // tall slender stems + golden-ochre leaves rising up
      for (const [sx, ty] of [[12, 24], [19, 17], [27, 21], [34, 28], [23, 12]]) {
        for (let y = ty; y < H - 12; y++) d.px(sx + (y % 7 === 0 ? 1 : 0), y, '#456f39');
        d.px(sx - 1, ty + 7, '#caa24d'); d.px(sx - 2, ty + 8, '#b48b3b');
        d.px(sx + 1, ty + 10, '#689149'); d.px(sx + 2, ty + 11, '#456f39');
      }
      // luminous creamy-white spider-lily blossoms with delicate radiating petals/stamens
      const bloom = (cx, cy, r) => {
        for (let a = 0; a < 10; a++) {
          const th = a * Math.PI / 5;
          for (let k = 1; k <= r; k++) {
            const px = Math.round(cx + Math.cos(th) * k), py = Math.round(cy + Math.sin(th) * k);
            if (px > 1 && px < W - 2 && py > 1 && py < H - 2) d.px(px, py, k > r - 2 ? '#e6dac5' : k === 1 ? '#fffdf5' : '#f7f0e0');
          }
        }
        d.px(cx, cy, '#d9b566'); d.px(cx + 1, cy, '#fffdf5'); d.px(cx, cy - 1, '#fffdf5');
      };
      bloom(18, 17, 6);
      bloom(27, 22, 6);
      bloom(12, 26, 5);
      bloom(33, 30, 5);
      bloom(23, 11, 4);
      bloom(21, 33, 5);
    }),
  };
  const spr = (k, ...a) => fur('hall_' + k + a.join('_'), () => S[k](...a));
  // ---------- painted parts ----------
  function ceiling(P) { // dark wood coffers with painted sky panels (blue + clouds, pink floral rim)
    P.r(0, 0, RW, CEIL, '#3e2416');
    for (const [x0, x1] of [[3, 57], [63, 117], [123, 177]]) {
      P.r(x0, 2, x1 - x0, 20, '#5a3420'); P.r(x0 + 2, 4, x1 - x0 - 4, 16, '#2e1a10');
      const ix = x0 + 3, iw = x1 - x0 - 6; R.vgrad(P, ix, 5, iw, 14, ['#90b6d4', '#bdd4e6', '#ebe0ce']);
      P.ctx.globalAlpha = 0.24; P.r(ix, 5, iw, 2, '#3e281e'); P.r(ix, 5, 2, 14, '#3e281e');
      P.ctx.globalAlpha = 0.20; for (let k = 0; k < 10; k++) { P.p(ix + 5 + k, 16 - k, '#ffffff'); P.p(ix + 16 + k, 15 - k, '#ffffff'); } P.ctx.globalAlpha = 1;
      for (let k = 0; k < 3; k++) { const cx = ix + 3 + Math.floor(hash(k, x0, 3) * (iw - 6)), cy = 8 + Math.floor(hash(k, x0, 4) * 8); P.r(cx, cy, 4, 1, '#ffffff'); P.r(cx + 1, cy - 1, 2, 1, '#f6f6f6'); }
      for (const sx of [ix + 2, ix + iw - 11]) { const fl = sx > ix + 5 ? -1 : 1; for (let k = 0; k < 9; k++) { const x = sx + (fl > 0 ? k : 8 - k), y = 12 + Math.round(Math.sin(k * 0.9) * 3); P.p(x, y, '#9a5a32'); if (k % 3 === 0) P.p(x, y - 2, '#c88a56'); } }
      P.r(ix + (iw >> 1), 6, 1, 13, '#6e4226'); // crisp transom mullion divider
      P.p(ix + (iw >> 1), 11, '#a86438'); P.p(ix + (iw >> 1) - 1, 12, '#c88a56'); P.p(ix + (iw >> 1) + 1, 12, '#c88a56');
      for (let x = ix; x < ix + iw; x += 3) { P.p(x, 5, '#d98aa0'); P.p(x + 1, 18, '#e8b0a0'); }
      P.r(x0 + 1, 21, x1 - x0 - 2, 1, '#8a5838');
    }
    P.r(0, 22, RW, 2, '#6b3f24'); P.r(0, 24, RW, 1, '#2e1a10');
    R.cornice(P, 25);
  }
  function walls(P) {
    R.plaster(P, 0, 35, RW, FLOOR - 35, '#e6d1b4', '#dcc5a6', '#efdcc2', 77);
    P.r(0, FLOOR - 6, RW, 6, '#5a2f17'); P.r(0, FLOOR - 6, RW, 1, '#7a4527'); P.r(0, FLOOR - 1, RW, 1, '#2e1a10');
  }
  function floor(ctx, P, H = R.RH, noVig) { // Round 25: H — further down (FILL)
    R.drawFloor(ctx, P, 'cork', FLOOR, H, noVig);
    // grey stone entrance tiles in perspective (with crisp tile grout, subtle mineral grain & metal transition strip)
    for (let y = FLOOR; y < FLOOR + 23; y++) {
      const k = y - FLOOR, w = 26 + k * 0.9, xL = Math.round(90 - w), xW = Math.round(w * 2);
      const isGrout = k === 11 || k === 22;
      P.r(xL, y, xW, 1, isGrout ? '#7e7d7b' : k === 12 ? '#bdbcb9' : '#a8a7a4');
      if (!isGrout) { P.p(xL, y, '#767573'); P.p(xL + xW - 1, y, '#767573'); }
      // vertical perspective grout joints (3 tiles across)
      if (!isGrout) {
        const s1 = Math.round(90 - w * 0.34), s2 = Math.round(90 + w * 0.34);
        P.p(s1, y, '#858481'); P.p(s1 + 1, y, '#b8b7b4');
        P.p(s2, y, '#858481'); P.p(s2 + 1, y, '#b8b7b4');
      }
    }
    for (let k = 0; k < 38; k++) P.p(65 + Math.floor(hash(k, 1, 9) * 50), FLOOR + 1 + Math.floor(hash(k, 2, 9) * 20), k % 2 ? '#9a9996' : '#b7b6b3');
    // metallic transition edge & subtle cast shadow onto the cork floor
    P.r(64, FLOOR, 52, 1, '#706f6d');
    P.r(44, FLOOR + 23, 92, 1, '#7c6244');
    // ribbed woven doormat directly in front of the front door
    for (let y = FLOOR + 2; y < FLOOR + 15; y++) {
      const k = y - (FLOOR + 2), hw = 16 + k * 0.45, xL = Math.round(90 - hw), xW = Math.round(hw * 2);
      const border = k === 0 || k === 12;
      P.r(xL, y, xW, 1, border ? '#363438' : (k % 2 ? '#58555c' : '#4a474e'));
      if (!border) { P.r(xL, y, 2, 1, '#363438'); P.r(xL + xW - 2, y, 2, 1, '#363438'); }
    }
    P.r(68, FLOOR + 15, 44, 1, '#7a7976');
  }
  function frontDoor(ctx, st) { // smooth perspective swing when a parcel comes in
    const r = FRONT, k = Math.max(0, Math.min(1, (st && st.front) || 0));
    if (k > 0.02) {
      const P = Painter(ctx), e = k * k * (3 - 2 * k), lw = Math.max(4, Math.round((r[2] - 6) * (1 - 0.8 * e)));
      P.r(r[0], r[1], r[2], r[3], CAS);
      P.r(r[0] + 3, r[1] + 4, r[2] - 6, r[3] - 4, '#3a3634');
      P.r(r[0] + 3, r[1] + r[3] - 18, r[2] - 6, 18, '#5a5450');
      P.r(r[0] + 3, r[1] + 4, lw, r[3] - 4, DOOR_L);
      P.r(r[0] + 3 + lw - 1, r[1] + 4, 1, r[3] - 4, DOOR_D);
      if (lw > 6) P.p(r[0] + 3 + lw - 3, r[1] + Math.round(r[3] * 0.52), '#e8c454');
    } else R.wallAt(ctx, spr('door', r[2], r[3], 'front'), r[0], r[1], 2);
  }
  // ---------- the etagere ----------
  function tray(P, L) { // dimpled tray: crisp back edge separation, surface, front rim with light top edge, shadow under it
    const x0 = ETAG[0] - 1, w = ETAG[2] + 2;
    P.r(x0 + 2, L - 6, w - 4, 1, '#747a7e'); P.r(x0 + 1, L - 5, w - 2, 5, TRAY);
    for (let x = x0 + 4; x < x0 + w - 3; x += 4) for (const y of [L - 4, L - 2]) { const o = y === L - 2 ? 2 : 0; P.p(x + o, y, TRAY_D); P.p(x + o + 1, y, TRAY_L); }
    P.r(x0, L, w, 3, RIM); P.r(x0, L, w, 1, '#949aa0'); P.r(x0, L + 3, w, 1, '#26292b');
    P.p(x0, L + 1, POLE); P.p(x0 + w - 1, L + 1, '#45494c');
  }
  function etagere(ctx, P, it) {
    const [ex, , ew] = ETAG, top = LIPS[0] - 6;
    P.shadow(ex + ew / 2, FLOOR + 2, ew / 2 + 2, 3, 0.25);
    // back poles + the router's cable running down the back to the wall socket, then the trays, then the front poles over the rims
    for (const x of [ex + 4, ex + ew - 6]) { P.r(x, top, 2, FLOOR - top, '#3e4245'); }
    if (it.router) for (let y = top; y < FLOOR; y++) P.p(ex + ew - 5 + (Math.floor(y / 9) % 2), y, CABLE);
    LIPS.forEach((L) => tray(P, L));
    for (const x of [ex, ex + ew - 2]) { P.r(x, top + 1, 2, FLOOR - top + 1, POLE); P.r(x, top + 1, 1, FLOOR - top + 1, POLE_L); P.r(x - 1, FLOOR, 4, 2, '#2e3133'); P.r(x, top, 2, 1, POLE_L); }
    // tier 3: the Linux TV box (old) or silver aluminum Mini PC (IMG_1072 upgrade) + LED & cables
    if (it.linux && it.linux !== 'none') {
      P.shadow(160, LIPS[2] + 1, 10, 1, 0.3);
      if (it.linux === 'minipc') miniPc(P);
      else linuxBox(P);
    }
    // floor: robot vacuum dock under the bottom tray (basic black tower or Xiaomi Mijia Pro silver station IMG_1073)
    if (it.vacuum && it.vacuum !== 'none') {
      P.shadow(DOCK[0] + DOCK[2] / 2, DOCK[1] + (it.vacuum === 'mijia' ? 17 : DOCK[3]), 12, 1, 0.32);
      dock(P, it.vacuum === 'mijia');
    }
  }
  function miniPc(P) {
    const lx = 150, ly = LIPS[2] - 9;
    P.r(lx + 1, ly - 1, 19, 1, '#eaedf2');
    P.r(lx, ly, 21, 7, '#c4c8ce');
    P.r(lx, ly + 1, 21, 1, '#dce0e6');
    P.r(lx + 15, ly + 1, 5, 5, '#b2b7be');
    P.r(lx, ly + 7, 21, 2, '#92979f');
    P.r(lx + 1, ly + 9, 19, 1, '#4c5058');
    // Front I/O black slot + twin blue USB 3.0 ports + glowing power LED
    P.r(lx + 13, ly + 1, 6, 6, '#14161a');
    P.r(lx + 14, ly + 2, 2, 2, '#2a7ae0'); P.p(lx + 14, ly + 2, '#6ec0ff');
    P.r(lx + 14, ly + 5, 2, 2, '#2a7ae0'); P.p(lx + 14, ly + 5, '#6ec0ff');
    P.p(lx + 17, ly + 2, '#e8f8ff'); P.p(lx + 17, ly + 3, '#6ad4ff');
    // Rear cables & power lead looping cleanly
    for (let k = 0; k <= 9; k++) P.p(lx + 18 + k, ly + 7 + Math.round(Math.sin(k / 9 * Math.PI) * 1.5), CABLE);
    for (let k = 0; k < 8; k++) P.p(lx - 5 + k, LIPS[1] + 5 + Math.round(Math.sin(k / 7 * Math.PI) * 2), CABLE);
  }
  function linuxBox(P) {
    const lx = 151, ly = LIPS[2] - 8;
    P.r(lx + 1, ly - 2, 17, 1, '#2a2a30'); P.r(lx, ly - 1, 19, 4, '#1c1c20'); P.r(lx, ly + 3, 19, 4, '#121215'); P.r(lx, ly + 7, 19, 1, '#0a0a0c');
    for (let k = 0; k < 26; k++) { const a = Math.PI * (0.55 + k * 0.062), rr = 1 - k * 0.018, x = Math.round(lx + 9.5 + Math.cos(a) * 8 * rr), y = Math.round(ly + 0.6 + Math.sin(a) * 2.2 * rr); P.p(x, y, k < 9 ? '#c85a1a' : k < 18 ? '#e8782a' : '#f4b050'); } // the orange swirl
    P.p(lx + 9, ly - 1, '#9a9aa0'); P.p(lx + 8, ly, '#9a9aa0'); P.p(lx + 10, ly, '#7a7a80'); P.p(lx + 11, ly + 1, '#7a7a80'); P.r(lx + 8, ly + 1, 3, 1, '#6a6a70'); // the triangle logo
    P.r(lx + 7, ly + 5, 3, 1, '#3a3a42');
    for (const [x, y] of [[lx + 3, ly + 7], [lx + 3, ly + 8], [lx + 2, ly + 9], [lx + 2, ly + 10], [lx + 1, ly + 11], [lx + 1, ly + 12], [lx + 1, ly + 13], [lx + 2, ly + 14], [lx + 3, ly + 15], [lx + 4, ly + 15]]) P.p(x, y, CABLE); // hangs over the rim
    for (let k = 0; k <= 10; k++) P.p(lx + 16 + k, ly + 6 + Math.round(Math.sin(k / 10 * Math.PI) * 1.5), CABLE);
    for (let k = 0; k < 9; k++) P.p(lx - 6 + k, LIPS[1] + 5 + Math.round(Math.sin(k / 8 * Math.PI) * 2), CABLE); // the power lead loops down from the tray above
  }
  function dock(P, isMijia) {
    if (isMijia) {
      const dx = DOCK[0] - 1, dy = DOCK[1] - 6, dw = 22, dh = 19;
      P.r(dx - 3, dy + dh - 1, dw + 6, 4, '#1b1d21'); P.r(dx - 2, dy + dh - 1, dw + 4, 1, '#2f3239');
      P.r(dx + 1, dy, dw - 2, 1, '#e2e6ec');
      P.r(dx, dy + 1, dw, dh - 2, '#b9bec7');
      P.r(dx, dy + 1, 4, dh - 2, '#d4d9e1');
      P.r(dx + dw - 4, dy + 1, 4, dh - 2, '#999fa8');
      P.r(dx, dy + 6, dw, 1, '#787e88');
      P.p(dx + 11, dy + 3, '#6ad8ff'); P.p(dx + 11, dy + 4, '#3aa8e8');
      P.r(dx + 10, dy + 8, 3, 2, '#3a3d42'); P.p(dx + 11, dy + 9, '#b9bec7');
      P.r(dx + 3, dy + dh - 5, dw - 6, 5, '#131519'); P.r(dx + 4, dy + dh - 5, dw - 8, 1, '#292c33');
      return;
    }
    const [dx, dy, dw, dh] = DOCK; P.r(dx + 1, dy, dw - 2, 1, '#2a2b30'); P.r(dx, dy + 1, dw, dh - 3, '#1e1f23'); P.r(dx + 1, dy + 1, 2, dh - 4, '#33353a'); P.r(dx + 4, dy + 3, dw - 8, 1, '#8a8e96');
    P.r(dx - 1, dy + dh - 2, dw + 2, 2, '#26272b'); P.p(dx + dw / 2, dy + 5, '#e8f4ff');
  }
  function routerLeds(ctx, P, rk, t, glow) {
    const [rx, ry] = ROUTER;
    const ph0 = Math.floor(t * 6);
    for (let i = 0; i < 3; i++) {
      const ph = (ph0 + i) % 4;
      const br = rk >= 0 ? (rk > 0.25 ? (ph === 0 ? 2 : ph === 2 ? 0 : 1) : 0) : (i === 0 ? (ph === 2 ? 1 : 2) : (ph === 0 ? 2 : ph === 1 || ph === 3 ? 1 : 0));
      const col = br === 2 ? (i === 0 ? '#5aa8ff' : '#5aff7a') : br === 1 ? (i === 0 ? '#3c6ea8' : '#3a9c4e') : '#26302a';
      P.p(rx + 3 + i * 2, ry + 5, col);
    }
    P.p(rx + 15, ry + 5, rk >= 0 && rk < 0.25 ? '#26302a' : '#3a8aff');
    if (glow) {
      R.pool(ctx, rx + 6, ry + 5, 5, 4, '#5aa8ff', 0.14);
      R.pool(ctx, rx + 15, ry + 5, 4, 4, '#3a8aff', 0.12);
    }
  }
  function router(ctx, P, rk, t) { // GL.iNet (IMG_7819 / 7820): a wide black body with the vent grille, four tall antennas, the logo, a blue light
    const [rx, ry] = ROUTER;
    for (const [x, h, lean] of [[1, 13, -1], [6, 12, 0], [13, 12, 0], [18, 13, 1]]) { for (let j = 0; j < h; j++) P.p(rx + x + (lean && j > h - 4 ? lean : 0), ry - j - 1, j > h - 2 ? '#4e525c' : '#24262c'); P.p(rx + x, ry - 2, '#5a5e68'); }
    P.r(rx + 1, ry, 18, 1, '#4a4e58'); P.r(rx, ry + 1, 20, 6, '#202228'); P.r(rx, ry + 7, 20, 1, '#0e0e10'); P.r(rx + 1, ry + 1, 18, 1, '#343740');
    for (let x = rx + 7; x < rx + 13; x += 2) P.r(x, ry + 2, 1, 3, '#0c0c0e'); // the vent grille
    P.r(rx + 8, ry + 5, 4, 1, '#c8c8cc'); // «GL·iNet»
    routerLeds(ctx, P, rk, t, false);
    if (rk > 0.25) for (let k = 0; k < 3; k++) { const ph = (t * 2 + k / 3) % 1, r = 2 + Math.round(ph * 6); ctx.globalAlpha = 1 - ph; for (let a = -3; a <= 3; a++) P.p(rx + 10 + Math.round(a / 3 * r), ry - 15 - Math.round(Math.cos(a / 3 * 1.1) * r * 0.5), '#5ac8ff'); ctx.globalAlpha = 1; }
  }
  function linuxLed(ctx, P, isMini, lk, t, glow) {
    const lx = isMini ? 150 : 151, ly = isMini ? LIPS[2] - 9 : LIPS[2] - 8;
    const lPh = Math.floor(t * 5) % 4;
    const c1 = lPh === 0 ? '#ffffff' : lPh === 2 ? '#40b8ff' : '#96dcff';
    const c2 = lPh === 0 ? '#7ad8ff' : lPh === 2 ? '#2a6aff' : '#4e9eff';
    if (isMini) {
      P.p(lx + 17, ly + 2, lk >= 0 ? c1 : '#b8eeff');
      P.p(lx + 17, ly + 3, lk >= 0 ? c2 : '#5aa8ff');
    } else {
      P.p(lx + 13, ly + 5, lk >= 0 ? c2 : '#2a6aff');
    }
    if (glow) R.pool(ctx, isMini ? lx + 17 : lx + 13, isMini ? ly + 2 : ly + 5, 4, 4, '#4ea8ff', 0.14);
  }
  function figs(ctx, P, g, t, it) { // the Hornets, the figurines and the toys (in dyn so the tapped one can hops), the router over the Hornets, the Linux box LED + Tux
    const sel = g.fig;
    for (const tier of [1, 2, 4]) { for (const f of FIG_ORDER[tier]) {
      const [id, map, x, row, , flip] = f; if (!figOn(tier, f, it)) continue;
      const c = pmap(map, flip), up = sel && sel.id === id ? 1 + Math.round(Math.abs(Math.sin(sel.k * Math.PI * 4)) * 4) : 0;
      if (up) P.shadow(x + c.width / 2, figFoot(tier, row) + 1, c.width / 2, 1, 0.3);
      else P.shadow(x + c.width / 2, figFoot(tier, row) + 1, Math.max(3, Math.floor(c.width / 2) - 1), 1, 0.28);
      R.sprAt(ctx, c, x, figFoot(tier, row) - c.height + 1 - up);
    } if (tier === 1 && it.router) { P.shadow(ROUTER[0] + 10, ROUTER[1] + 8, 10, 1, 0.26); router(ctx, P, g.router, t); } }
    if (!it.linux || it.linux === 'none') return;
    const isMini = it.linux === 'minipc';
    const lx = isMini ? 150 : 151, ly = isMini ? LIPS[2] - 9 : LIPS[2] - 8, lk = g.linux;
    linuxLed(ctx, P, isMini, lk, t, false);
    if (isMini) {
      if (lk >= 0) {
        const raw = Math.min(1, lk * 5, (1 - lk) * 5), up = Math.round((raw + Math.sin(raw * Math.PI) * 0.22) * 7), c = pmap('tux');
        if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(lx, ly - 12, 21, 10); ctx.clip(); R.sprAt(ctx, c, lx + 12, ly - 2 - up); ctx.restore(); }
        R.pool(ctx, lx + 17, ly + 3, 5, 4, '#6ee0ff', 0.28 * Math.min(1, lk * 6));
      }
      return;
    }
    if (lk >= 0) { const raw = Math.min(1, lk * 5, (1 - lk) * 5), up = Math.round((raw + Math.sin(raw * Math.PI) * 0.22) * 7), c = pmap('tux'); if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(lx, ly - 12, 19, 10); ctx.clip(); R.sprAt(ctx, c, lx + 12, ly - 2 - up); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * Math.min(1, lk * 6); P.r(lx + 2, ly - 1, 15, 4, '#e8782a'); ctx.restore(); }
  }
  // ---------- builders ----------
  function bg(ctx, P, H, ph, curH = R.RH) {
    const it = H.items;
    walls(P); ceiling(P); floor(ctx, P, curH);
    for (const [x, y, soft] of SCONCES) R.wallAt(ctx, spr('sconce', soft), x, y, 2);
    P.shadow(17, FLOOR + 2, 20, 3, 0.25); R.wallAt(ctx, spr('ward'), WARD[0], WARD[1], 3);
    P.shadow(MIRROR[0] + MIRROR[2] / 2, FLOOR + 1, MIRROR[2] / 2 + 1, 2, 0.25); R.wallAt(ctx, spr('mirror'), MIRROR[0], MIRROR[1], 3);
    etagere(ctx, P, it); keyRack(P);
    if (it.hall_painting) R.wallAt(ctx, spr('painting'), PAINTING[0], PAINTING[1], 1);
  }
  // light from the top-left (pixel-art-sprites: directional, not pillow shading): lit top edge, dark underside, brass hooks
  function keyRack(P) {
    const [x, y, w, h] = KEYS, hk = [x + 3, ZHOOK[0], x + 15];
    P.r(x + 1, y + h, w - 1, 1, '#c4ab8a'); // its shadow on the wall
    P.r(x, y, w, h, '#6e4224'); P.r(x, y, w, 1, '#9a6a40'); P.r(x, y + h - 1, w, 1, '#4a2a14'); P.p(x + 1, y + 1, '#3a2010'); P.p(x + w - 2, y + 1, '#3a2010');
    for (const hx of hk) { P.r(hx, y + h, 1, 2, '#a88420'); P.p(hx + 1, y + h + 1, '#e0b440'); }
    // left: a ring with a silver and a gold key
    const rx = hk[0], ry = y + h + 2; P.r(rx - 1, ry, 3, 1, '#a0a4a8'); P.p(rx - 1, ry + 1, '#a0a4a8'); P.p(rx + 1, ry + 1, '#6e7276'); P.r(rx - 1, ry + 2, 3, 1, '#6e7276');
    P.r(rx - 3, ry + 3, 2, 2, '#c8ccd0'); P.p(rx - 3, ry + 3, '#eef0f2'); P.r(rx - 3, ry + 5, 1, 4, '#a8acb0'); P.p(rx - 2, ry + 7, '#a8acb0'); P.p(rx - 2, ry + 8, '#8a8e92');
    P.r(rx + 1, ry + 3, 2, 2, '#e0b440'); P.p(rx + 1, ry + 3, '#f4d870'); P.r(rx + 2, ry + 5, 1, 5, '#c8962c'); P.p(rx + 3, ry + 8, '#c8962c'); P.p(rx + 3, ry + 9, '#a88420');
    // right: one long key with a red tag
    const qx = hk[2], qy = y + h + 2; P.r(qx - 1, qy, 3, 2, '#b4b8bc'); P.p(qx - 1, qy, '#e4e6e8'); P.r(qx, qy + 2, 1, 6, '#a0a4a8'); P.r(qx + 1, qy + 6, 1, 2, '#8a8e92');
    P.r(qx + 2, qy + 1, 3, 4, '#d8302a'); P.p(qx + 2, qy + 1, '#f06050'); P.r(qx + 2, qy + 4, 3, 1, '#a82420');
  }
  function rack(ctx, P, r, t, ln) { // drying rack: folded leaning OR full freestanding winged rack + real-time drying laundry
    const a = (r && r.a) || 0, f = (r && r.fall) || 0, bnc = Math.round((r && r.bounce) || 0);
    const isOpen = (r && r.open !== undefined) ? r.open : (typeof GAME !== 'undefined' && GAME.rackOpen && GAME.rackOpen() ? 1 : 0);
    if (isOpen > 0.04 && f <= 0.25) {
      const e = isOpen * isOpen * (3 - 2 * isOpen);
      const rx = Math.round(RACK[0] + (RACK_OPEN[0] - RACK[0]) * e);
      const ry = Math.round(RACK[1] + (RACK_OPEN[1] - RACK[1]) * e);
      const wob = a ? Math.round(a * 14) : 0;
      P.shadow(rx + RACK_OPEN[2] / 2 * (0.45 + 0.55 * e), ry + RACK_OPEN[3] - 1, Math.round(13 + 19 * e), 2, 0.24 * (0.6 + 0.4 * e));
      if (e >= 0.94) {
        R.sprAt(ctx, spr('rackOpen'), RACK_OPEN[0] + wob, RACK_OPEN[1]);
      } else {
        const midSp = e < 0.22 ? spr('rack') : e < 0.48 ? spr('rackMid1') : e < 0.74 ? spr('rackMid2') : spr('rackMid3');
        R.sprAt(ctx, midSp, rx + wob, ry);
      }
      if (!ln || e < 0.75) return;
      if (ln.st === 'wet') {
        const bob = Math.round(Math.sin((t || 0) * 4.5) * 2);
        P.circ(RACK_OPEN[0] + 33, RACK_OPEN[1] - 4 + bob, 2.5, '#59c1ff');
        P.p(RACK_OPEN[0] + 32, RACK_OPEN[1] - 5 + bob, '#e8f8ff');
        return;
      }
      if (ln.st === 'drying' || ln.st === 'dryReady') {
        const cols = (ln.cols && ln.cols.length) ? ln.cols : [['#c94f6b', '#8f2f48'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12'], ['#66c278', '#3c8a4a']];
        const damp = ln.st === 'drying', spd = damp ? 2.0 : 2.8, tt = t || 0;
        const m1 = Math.round(Math.sin(tt * spd) * 0.85), b1 = Math.round(Math.sin(tt * spd - 0.9) * 1.35);
        const m2 = Math.round(Math.sin(tt * spd + 1.3) * 0.85), b2 = Math.round(Math.sin(tt * spd + 0.4) * 1.35);
        const rx0 = RACK_OPEN[0] + wob, ry0 = RACK_OPEN[1];
        // left wing garment (pinned top, lagged mid & hem)
        const c0 = cols[0];
        P.r(rx0 + 4, ry0 + 10, 10, 4, '#3b2433'); P.r(rx0 + 4 + m1, ry0 + 14, 10, 5, '#3b2433'); P.r(rx0 + 4 + b1, ry0 + 19, 10, 5, '#3b2433');
        P.r(rx0 + 5, ry0 + 11, 8, 3, c0[0]); P.r(rx0 + 5 + m1, ry0 + 14, 8, 5, damp ? c0[1] : c0[0]); P.r(rx0 + 5 + b1, ry0 + 19, 8, 4, damp ? c0[1] : c0[0]);
        P.r(rx0 + 6 + m1, ry0 + 14, 1, 5, damp ? c0[0] : '#fff8ec'); P.r(rx0 + 6 + b1, ry0 + 19, 1, 3, damp ? c0[0] : '#fff8ec');
        // central bar 1 (shirt with sleeves: pinned shoulders, lagged torso & hem)
        const c1 = cols[1 % cols.length];
        P.r(rx0 + 17, ry0 + 13, 17, 5, '#3b2433'); P.r(rx0 + 19 + m2, ry0 + 18, 13, 5, '#3b2433'); P.r(rx0 + 19 + b2, ry0 + 23, 13, 5, '#3b2433');
        P.r(rx0 + 18, ry0 + 14, 15, 3, c1[0]); P.r(rx0 + 20 + m2, ry0 + 17, 11, 6, damp ? c1[1] : c1[0]); P.r(rx0 + 20 + b2, ry0 + 23, 11, 4, damp ? c1[1] : c1[0]);
        P.r(rx0 + 21 + m2, ry0 + 17, 2, 5, damp ? c1[0] : '#fff8ec'); P.r(rx0 + 21 + b2, ry0 + 22, 2, 4, damp ? c1[0] : '#fff8ec');
        // central bar 2 (pants/shorts: pinned waist, lagged legs)
        const c2 = cols[2 % cols.length];
        P.r(rx0 + 34, ry0 + 15, 12, 5, '#3b2433'); P.r(rx0 + 34 + m1, ry0 + 20, 6, 5, '#3b2433'); P.r(rx0 + 40 + m1, ry0 + 20, 6, 5, '#3b2433');
        P.r(rx0 + 34 + b1, ry0 + 25, 6, 6, '#3b2433'); P.r(rx0 + 40 + b1, ry0 + 25, 6, 6, '#3b2433');
        P.r(rx0 + 35, ry0 + 16, 10, 4, c2[0]);
        P.r(rx0 + 35 + m1, ry0 + 20, 4, 5, damp ? c2[1] : c2[0]); P.r(rx0 + 41 + m1, ry0 + 20, 4, 5, damp ? c2[1] : c2[0]);
        P.r(rx0 + 35 + b1, ry0 + 25, 4, 5, damp ? c2[1] : c2[0]); P.r(rx0 + 41 + b1, ry0 + 25, 4, 5, damp ? c2[1] : c2[0]);
        // right wing garment (socks/cloth)
        const c3 = cols[3 % cols.length];
        P.r(rx0 + 52, ry0 + 10, 9, 4, '#3b2433'); P.r(rx0 + 52 + m2, ry0 + 14, 9, 4, '#3b2433'); P.r(rx0 + 52 + b2, ry0 + 18, 9, 4, '#3b2433');
        P.r(rx0 + 53, ry0 + 11, 7, 3, c3[0]); P.r(rx0 + 53 + m2, ry0 + 14, 7, 4, damp ? c3[1] : c3[0]); P.r(rx0 + 53 + b2, ry0 + 18, 7, 3, damp ? c3[1] : c3[0]);
        P.r(rx0 + 54 + m2, ry0 + 14, 1, 5, damp ? c3[0] : '#fff8ec');
        if (damp) {
          const prog = ln.progress || 0;
          const dropRate = Math.max(0.6, 1.8 - prog * 1.1);
          for (let k = 0; k < 3; k++) {
            const u = (tt * dropRate * 0.6 + k * 0.37) % 1;
            const dx = rx0 + 9 + k * 21 + b1, dy = ry0 + 26 + Math.round(u * 21);
            ctx.globalAlpha = 0.8 * (1 - u);
            P.p(dx, dy, '#9fd8ff');
          }
          ctx.globalAlpha = 1;
        } else {
          R.sparkle(P, rx0 + 10, ry0 + 9, t || 0, 0.0, '#ffffff', 2.4);
          R.sparkle(P, rx0 + 27, ry0 + 12, t || 0, 0.7, '#fff6a8', 2.4);
          R.sparkle(P, rx0 + 42, ry0 + 15, t || 0, 1.3, '#ffffff', 2.4);
          R.sparkle(P, rx0 + 56, ry0 + 9, t || 0, 1.9, '#fff6a8', 2.4);
        }
      }
      return;
    }
    P.shadow(RACK[0] + RACK[2] / 2 + f * 26, RACK[1] + RACK[3], RACK[2] / 2 + f * 16, 2 + f * 2, 0.22);
    if (!a && !f) {
      ctx.globalAlpha = 0.16; P.r(RACK[0] + RACK[2] - 2, RACK[1] + 2, 4, RACK[3] - 2, '#2a1620'); ctx.globalAlpha = 1;
      R.sprAt(ctx, spr('rack'), RACK[0], RACK[1]);
    }
    else if (f < 0.12) {
      const lean = Math.round((a || 0) * 14);
      R.sprAt(ctx, spr('rack'), RACK[0] + lean, RACK[1]);
    } else {
      // Pre-rendered 5-stage pixel-art falling chrome rack sprites (stage 1..4 tilted right, stage 5 flat on floor; pure pixel sprites)
      const stage = f < 0.28 ? 1 : f < 0.46 ? 2 : f < 0.64 ? 3 : f < 0.82 ? 4 : 5;
      const tiltSpr = fur('hall_rack_tilt_' + stage, () => {
        const W = 58, H = 56, cv = PX.canvas(W, H), c2 = cv.getContext('2d'), P2 = Painter(c2);
        const ch = '#c8ced6', cd = '#626872', ck = '#eef4fa', cap = '#2a2c32';
        const px = 4, py = H - 3;
        if (stage < 5) {
          const ang = [0, 0.31, 0.61, 0.92, 1.25][stage];
          const dx = Math.sin(ang), dy = Math.cos(ang);
          const ox = Math.max(2, Math.round(6 * dy)), oy = Math.max(1, Math.round(5 * dx));
          const x1 = px + Math.round(45 * dx), y1 = py - Math.round(45 * dy);
          P2.line(px, py, x1, y1, ck);
          P2.line(px + ox, py - oy, x1 + ox, y1 - oy, cd);
          for (let k = 6; k < 41; k += 5) {
            const x = px + Math.round(k * dx), y = py - Math.round(k * dy);
            P2.line(x, y, x + ox, y - oy, '#b4bac2');
            P2.p(x + 1, y, ck);
          }
          const tx = px + Math.round(46 * dx), ty = py - Math.round(46 * dy);
          P2.r(Math.min(tx, tx + ox), Math.min(ty, ty - oy) - 1, Math.max(2, ox + 2), Math.max(2, oy + 2), ck);
          P2.r(px - 2, py - 2, 6, 3, cap);
        } else {
          P2.r(4, py - 3, 49, 3, ch); P2.r(4, py - 4, 49, 1, ck); P2.r(4, py - 1, 49, 1, cd);
          P2.r(6, py - 7, 46, 2, '#b4bac2'); P2.r(6, py - 7, 46, 1, ck);
          for (let i = 0; i < 6; i++) { P2.r(10 + i * 7, py - 6, 1, 3, '#727884'); P2.p(10 + i * 7, py - 5, ck); }
          P2.r(3, py - 5, 3, 5, '#34363c'); P2.r(51, py - 4, 4, 4, cap);
        }
        return cv;
      });
      R.sprAt(ctx, tiltSpr, RACK[0] + RACK[2] - 6, RACK[1] + RACK[3] - 53 + bnc);
    }
    if (!ln || f > 0.35) return;
    if (ln.st === 'wet') {
      const bob = Math.round(Math.sin((t || 0) * 4.5) * 2);
      P.circ(RACK[0] + 13, RACK[1] - 6 + bob, 2.5, '#59c1ff');
      P.p(RACK[0] + 12, RACK[1] - 7 + bob, '#e8f8ff');
    }
  }

  // Round 6 D: the mirror shows him — a smaller, flipped copy behind the glass (the same pose, a little bluish), only the moving glint (me.shine) stays on top;
  // st.me = { e: his sprite composed at ~0.6 size, x, jy, k: 0..1 how much of him the mirror catches, shine: 0..1 a glint sweeping down }
  const GLASS = [MIRROR[0] + 2, MIRROR[1] + 11, MIRROR[2] - 4, MIRROR[3] - 13];
  const refBuf = { me: { cv: null, grad: null, h: 0 }, ch: { cv: null, grad: null, h: 0 } };
  function reflect(ctx, P, me, cheepsRef) {
    const hasMe = !!(me && me.e && me.k > 0);
    const hasCh = !!(cheepsRef && cheepsRef.e && Math.abs(cheepsRef.x - 51) < 36);
    if (!hasMe && !hasCh) return;
    const [gx, gy, gw, gh] = GLASS;
    const blitFlipped = (slot, cv, ox, oy, W, Hh, cx, fy, alpha, booger, bodyY) => {
      if (!slot.cv) slot.cv = document.createElement('canvas');
      if (slot.cv.width !== W || slot.cv.height !== Hh) { slot.cv.width = W; slot.cv.height = Hh; slot.grad = null; }
      const r = slot.cv.getContext('2d');
      r.setTransform(1, 0, 0, 1, 0, 0);
      r.globalCompositeOperation = 'source-over';
      r.globalAlpha = 1;
      r.clearRect(0, 0, W, Hh);
      r.imageSmoothingEnabled = false;
      r.setTransform(-1, 0, 0, 1, W, 0);
      r.drawImage(cv, 0, 0);
      if (booger && typeof CHEEPS_ART !== 'undefined' && CHEEPS_ART.booger) {
        r.drawImage(CHEEPS_ART.booger(true), Math.round(ox - 6), Math.round(oy + bodyY));
      }
      r.setTransform(1, 0, 0, 1, 0, 0);
      if (!slot.grad || slot.h !== Hh) {
        slot.grad = r.createLinearGradient(0, 0, 0, Hh);
        slot.grad.addColorStop(0, 'rgba(200,224,242,0.16)');
        slot.grad.addColorStop(0.55, 'rgba(195,218,236,0.08)');
        slot.grad.addColorStop(1, 'rgba(195,218,236,0.03)');
        slot.h = Hh;
      }
      r.globalCompositeOperation = 'source-atop';
      r.fillStyle = slot.grad;
      r.fillRect(0, 0, W, Hh);
      r.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha;
      ctx.drawImage(slot.cv, Math.round(cx - (W - ox)), Math.round(fy - oy));
    };
    ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip(); ctx.imageSmoothingEnabled = false;
    const mx = MIRROR[0], my = MIRROR[1];
    if (hasMe) {
      const e = me.e, cx = me.posing ? gx + Math.floor(gw / 2) : Math.round(gx + gw / 2 + (me.x - 51) * 0.72);
      const fy = gy + gh - 3 + Math.round(((me.y || 246) - 246) * 0.32) + Math.round((me.jy || 0) * 0.68);
      blitFlipped(refBuf.me, e.cv, e.ox, e.oy, e.w, e.h, cx, fy, (me.posing ? 0.84 : 0.72) * me.k, !!me.booger, e.body ? e.body.y - 4 : -18);
    }
    if (hasCh) {
      const ce = cheepsRef.e;
      const ck = Math.max(0, Math.min(1, (36 - Math.abs(cheepsRef.x - 51)) / 14));
      const cx = Math.round(gx + gw / 2 + (cheepsRef.x - 51) * 0.72);
      const fy = gy + gh - 3 + Math.round(((cheepsRef.y || 246) - 246) * 0.32);
      blitFlipped(refBuf.ch, ce.cv, ce.ox, ce.oy, ce.w, ce.h, cx, fy, 0.72 * cheepsRef.alpha * ck, false, 0);
    }
    // subtle 1px inner edge vignette inside frame
    ctx.globalAlpha = 0.22;
    P.r(gx, gy, gw, 1, '#243448');
    P.r(gx, gy + gh - 1, gw, 1, '#243448');
    P.r(gx, gy, 1, gh, '#243448');
    P.r(gx + gw - 1, gy, 1, gh, '#243448');
    // crisp diagonal glass sheen OVER reflections so actors sit behind the glass
    ctx.globalAlpha = 0.22 * (hasMe ? me.k : 1);
    for (let k = 0; k < 12; k++) { P.p(mx + 5 + k, my + GL1 + k * 2, '#f4faff'); P.p(mx + 6 + k, my + GL1 + k * 2, '#f4faff'); P.p(mx + 11 + k, my + GL2 + k * 2, '#f4faff'); }
    if (hasMe && me.shine > 0 && me.shine < 1) { // a glint runs down the glass as he strikes a pose
      ctx.globalAlpha = 0.55 * Math.sin(Math.PI * me.shine); const y0 = gy + me.shine * (gh + 40) - 30;
      for (let y = 0; y < 22; y++) P.r(gx + Math.round(y * 0.9), Math.round(y0 + y), 3, 1, '#ffffff');
    }
    ctx.restore();
  }
  function goldAchCount() {
    if (typeof GAME === 'undefined' || !GAME.S || !GAME.S.ach || typeof DATA === 'undefined') return 0;
    const achMap = GAME.S.ach;
    const list = DATA.achList ? DATA.achList(GAME.S) : DATA.ACH;
    if (!list || !list.length) return 0;
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a && a.tier === 'gold' && achMap[a.id]) {
        n++;
        if (n >= 5) break;
      }
    }
    return n;
  }
  function wardPlaques(P, t, lit) {
    const n = goldAchCount();
    if (!n) return;
    for (let i = 0; i < n; i++) {
      const px = WARD[0] + 4 + i * 6, py = WARD[1] + 2;
      P.r(px, py, 3, 4, '#d49a24');
      P.r(px, py, 2, 1, '#ffe98a');
      P.p(px, py, '#fff9d6');
      P.p(px, py + 1, '#f4c842');
      P.p(px + 1, py + 1, '#ffe070');
      P.p(px + 1, py + 2, '#f4c842');
      P.r(px + 2, py + 1, 1, 2, '#8a5610');
      P.r(px, py + 3, 3, 1, '#70420c');
      P.p(px + 2, py + 3, '#583208');
      if (lit && R.sparkle) R.sparkle(P, px + 1, py + 1, t, i * 0.85, '#fff8c8', 3.4);
    }
  }
  function dyn(ctx, P, H, t, st) {
    const g = st.g || {}, scOn = st.sconces !== false, plOn = st.plafond !== false;
    const ln = (typeof GAME !== 'undefined' && GAME.laundryInfo) ? GAME.laundryInfo() : { st: 'idle' };
    reflect(ctx, P, st.me, st.cheepsRef);
    // Hall mirror frame depth, warm sconce rim reflections & periodic glass sheen
    {
      const [gx, gy, gw, gh] = GLASS;
      P.r(gx, gy, gw, 1, '#eef8ff'); P.r(gx, gy, 1, gh, '#d6e6f2');
      if (scOn) { ctx.globalAlpha = 0.14; P.r(gx, gy + 8, 2, 22, '#eedcff'); ctx.globalAlpha = 0.24; P.r(gx + gw - 2, gy + 8, 2, 22, '#ffd898'); ctx.globalAlpha = 1; }
      const sh = ((t * 14) % (gh + 50)) - 20;
      if (sh > 0 && sh < gh) { ctx.globalAlpha = 0.14; P.line(gx + 1, gy + sh, gx + Math.min(gw - 2, 16), gy + Math.max(1, sh - 10), '#ffffff'); ctx.globalAlpha = 1; }
    }
    wardPlaques(P, t, (scOn || plOn) && (st.lDark || 0) < 0.35);
    frontDoor(ctx, st); rack(ctx, P, g.rack, t, ln); figs(ctx, P, g, t, H.items);
    const ph = R.phase(), ss = R.skyState ? R.skyState() : { dark: ph === 'night' ? 1 : 0, starA: 0 };
    if (ss.dark > 0.08 || !plOn) {
      const u = Math.max(0, Math.min(1, (ss.dark - 0.1) / 0.8));
      const dkT = u * u * (3 - 2 * u) * 0.48;
      for (const [tx, ty, tw, th] of [[6, 5, 48, 14], [66, 5, 48, 14], [126, 5, 48, 14]]) {
        if (dkT > 0.01) {
          ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = dkT; ctx.fillStyle = '#182048'; ctx.fillRect(tx, ty, tw, th); ctx.restore();
          if (ss.starA > 0.15) {
            ctx.globalAlpha = ss.starA * 0.75;
            for (let s = 0; s < 5; s++) P.p(tx + 5 + ((s * 11 + tx) % (tw - 10)), ty + 2 + ((s * 7) % (th - 5)), s % 2 ? '#ffffff' : '#c8d6ff');
            ctx.globalAlpha = 1;
          }
        }
        if (!plOn) {
          ctx.globalAlpha = !scOn ? 0.38 : 0.22;
          P.r(tx, ty, tw, th, '#101424');
          ctx.globalAlpha = 1;
        }
      }
    }
    R.sprAt(ctx, spr('plafond', plOn ? 0 : 1), 72, 25);
    const eveK = Math.max(st.lDark || 0, Math.min(1, ss.dark * 1.1));
    const ga = 0.03 + 0.06 * eveK;
    if (plOn) {
      R.diffuse(ctx, 90, 42, 34, 24, '#fff1c0', ga * 2.1, { core: 0.45, coreCol: '#fffbe6' });
      R.diffuse(ctx, 90, 124, 88, 96, '#fff1c0', ga * 1.15, { bounce: [90, FLOOR + 22, 68, 20, ga * 0.95, '#ffeec2'] });
    }
    if (scOn) {
      if (eveK > 0.25) {
        if (!_hConeW) _hConeW = getHourglassCone('#ffba66');
        if (!_hConeC) _hConeC = getHourglassCone('#d6e2ff');
        for (const [x, y, soft] of SCONCES) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.30 * eveK;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(soft ? _hConeC : _hConeW, x + 5 - 26, y + 8 - 42);
          ctx.restore();
        }
      }
      for (const [x, y, soft] of SCONCES) R.diffuse(ctx, x + 5, y + 8, 22, 20, soft ? '#e8ecff' : '#ffcf7a', ga * 1.85, { core: 0.4 });
    } else {
      for (const [x, y, soft] of SCONCES) { ctx.globalAlpha = 0.72; P.r(x + 2, y + 4, 6, 11, soft ? '#b9b6ae' : '#b5a27a'); ctx.globalAlpha = 1; P.r(x + 2, y + 9, 6, 1, '#5a3a20'); P.p(x + 5, y + 6, soft ? '#d4d2cc' : '#cdbb90'); } // switched off: plain frosted glass
    }
    if ((scOn || plOn) && (st.lDark || 0) < 0.35 && H.items.hall_painting) {
      R.sparkle(P, PAINTING[0] + 10, PAINTING[1] + 10, t, 0.9, '#fff8d8', 3.0);
    }
    // Daytime transom daylight spill strictly in upper zone y=24..72 (clear of y=110..150 for verify_v105 #5)
    if (!plOn && !scOn && ss.dark < 0.35) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22 * (1 - ss.dark);
      for (const tx of [6, 66, 126]) {
        P.r(tx + 2, 24, 44, 24, '#b8d6ff');
        ctx.globalAlpha = 0.10 * (1 - ss.dark);
        P.r(tx + 6, 48, 36, 24, '#b8d6ff');
        ctx.globalAlpha = 0.22 * (1 - ss.dark);
      }
      ctx.restore();
    }
    if (H.items.vacuum && H.items.vacuum !== 'none' && (!g.vac || !g.vac.on)) {
      const ph = Math.floor(t * 2.5) % 4;
      const pulse = ph === 0 ? '#7ae2ff' : (ph === 1 || ph === 3) ? '#50b0de' : '#2e688c';
      P.p(DOCK[0] + (H.items.vacuum === 'mijia' ? 10 : DOCK[2] / 2), DOCK[1] + (H.items.vacuum === 'mijia' ? -3 : 5), pulse);
    }
  }
  let _hConeW = null, _hConeC = null;
  function getHourglassCone(col) {
    const w = 52, h = 116, mid = 42, halfW = w * 0.5;
    const c = PX.canvas(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    const n = parseInt(String(col || '#ffba66').replace('#', ''), 16);
    const cr = (n >> 16) & 255, cg = (n >> 8) & 255, cb = n & 255;
    for (let y = 0; y < h; y++) {
      const dist = y < mid ? (mid - y) / mid : (y - mid) / (h - mid);
      const hw = 3.5 + dist * 20.5;
      const axial = Math.pow(Math.max(0, 1 - dist * 0.78), 1.3) * 0.25;
      for (let px = 0; px < w; px++) {
        const dx = Math.abs(px + 0.5 - halfW);
        if (dx >= hw) continue;
        const edge = 1 - dx / hw;
        const a = axial * Math.pow(edge, 1.65);
        if (a <= 0.003) continue;
        const idx = (y * w + px) * 4;
        d[idx] = cr; d[idx + 1] = cg; d[idx + 2] = cb;
        d[idx + 3] = Math.min(255, Math.round(a * 255));
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function night(ctx, P, H, t, st) { // dim/dark: active fixtures keep glowing through dimness; completely dark keeps only tiny LEDs
    const it = H.items, g = (st && st.g) || {};
    if (st && st.plafond !== false) {
      R.sprAt(ctx, spr('plafond', 0), 72, 25);
      const a = st.dim ? 0.16 : 0.22;
      R.diffuse(ctx, 90, 42, 34, 24, '#fff1c0', a, { core: 0.45, coreCol: '#fffbe6' });
      R.diffuse(ctx, 90, 124, 92, 98, '#fff1c0', a * 0.58, { bounce: [90, FLOOR + 22, 68, 20, a * 0.48, '#ffeec2'] });
    }
    if (st && st.sconces !== false) {
      if (!_hConeW) _hConeW = getHourglassCone('#ffba66');
      if (!_hConeC) _hConeC = getHourglassCone('#d6e2ff');
      for (const [x, y, soft] of SCONCES) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = soft ? 0.64 : 0.70;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(soft ? _hConeC : _hConeW, x + 5 - 26, y + 8 - 42);
        ctx.restore();
        R.sprAt(ctx, spr('sconce', soft), x, y);
        if (soft) {
          R.diffuse(ctx, x + 5, 128, 68, 98, '#d6e2ff', 0.23, { bounce: [120, FLOOR + 20, 48, 18, 0.15, '#e8e0ff'] });
          R.diffuse(ctx, x + 5, y + 8, 30, 32, '#f4f6ff', 0.26, { core: 0.45 });
        } else {
          R.diffuse(ctx, x + 5, 128, 68, 98, '#ffba66', 0.25, { bounce: [60, FLOOR + 20, 48, 18, 0.16, '#ffd284'] });
          R.diffuse(ctx, x + 5, y + 8, 30, 32, '#ffe0a0', 0.28, { core: 0.45 });
        }
      }
      R.pool(ctx, 90, 212, 64, 52, '#ffe8d2', 0.12);
    }
    if (it.router) routerLeds(ctx, P, g.router === undefined ? -1 : g.router, t, true);
    if (it.linux && it.linux !== 'none') linuxLed(ctx, P, it.linux === 'minipc', g.linux, t, true);
    if (it.vacuum && it.vacuum !== 'none') {
      const isMijia = it.vacuum === 'mijia';
      const vx = DOCK[0] + (isMijia ? 10 : DOCK[2] / 2), vy = isMijia ? DOCK[1] - 3 : DOCK[1] + 5;
      const ph = Math.floor(t * 2.5) % 4;
      const pulse = ph === 0 ? '#7ae2ff' : (ph === 1 || ph === 3) ? '#50b0de' : '#2e688c';
      P.p(vx, vy, isMijia ? pulse : '#e8f4ff');
      R.pool(ctx, vx, vy, 4, 4, '#6ad8ff', 0.14);
    }
  }
  function front() { } // Round 10 #3: no ficus in the hall any more
  function spots(it) {
    const on = it || {}, wa = null; // Round 10 #3: no wall art
    const ro = (typeof GAME !== 'undefined' && GAME.rackOpen && GAME.rackOpen()) ? true : false;
    return { wardrobe: WARD.slice(), mirror: MIRROR.slice(), doormat: [68, 230, 44, 14], rack: (ro ? RACK_OPEN : RACK).slice(), rackFolded: RACK.slice(), rackOpenRect: RACK_OPEN.slice(), sconces: SCONCES.map(([x, y]) => [x, y, 10, 18]), plafond: [68, 20, 44, 45], wallart: wa, front: FRONT.slice(),
      etagere: ETAG.slice(), tiers: TIERS.map((r) => r.slice()), hornet: on.hornets ? [ETAG[0] + 1, LIPS[0] - 15, ETAG[2] - 2, 15] : null, router: on.router ? [ROUTER[0] + 1, ROUTER[1] - 14, 18, 22] : null, toys: on.toys ? [ETAG[0] + 1, TIERS[1][1], ETAG[2] - 2, LIPS[1] - TIERS[1][1]] : null,
      linux: on.linux && on.linux !== 'none' ? [149, LIPS[2] - 11, 23, 13] : null, figs: on.figsN || on.figsSP ? [ETAG[0] + 1, LIPS[3] - 15, ETAG[2] - 2, 15] : null, hall_painting: on.hall_painting ? PAINTING.slice() : null, vacuum: on.vacuum && on.vacuum !== 'none' ? [DOCK[0] - 6, DOCK[1] - 6, DOCK[2] + 12, 27] : null, keys: KEYS.slice(), zhuk: ZHUK.slice(), zhukHook: ZHOOK.slice(), visit: [146, 276], visitFly: [146, 276, 70], party: { pusya: [40, 278], zhuk: [70, 286], monty: [142, 278], mosq: [118, 276, 82] } };
  }
  // «Дом» thumbnails: the thing drawn where it stands, cut out of an empty room-sized canvas
  const cut = (r, fn) => { const c = PX.canvas(r[2], r[3], true), x = c.getContext('2d'); x.translate(-r[0], -r[1]); fn(x, Painter(x)); return c; };
  const figCut = (tier, only) => { // the figures of one purchase packed side by side (two rows if they don't fit 32 px), feet on a line
    const ms = FIGS[tier].filter((f) => figOn(tier, f, only)).map((f) => pmap(f[1], f[5])), wid = (a) => a.reduce((s, m) => s + m.width + 1, -1);
    const rows = wid(ms) <= 32 ? [ms] : [ms.slice(0, Math.ceil(ms.length / 2)), ms.slice(Math.ceil(ms.length / 2))], hs = rows.map((r) => Math.max(...r.map((m) => m.height)));
    const c = PX.canvas(Math.max(...rows.map(wid)), hs[0] + (hs[1] ? hs[1] + 1 : 0), true), x = c.getContext('2d');
    rows.forEach((r, j) => { let px = Math.floor((c.width - wid(r)) / 2); const by = j ? c.height : hs[0]; for (const m of r) { x.drawImage(m, px, by - m.height); px += m.width + 1; } }); return c; };
  R.register('hall', { bg, floor, dyn, front, night, spots, thumbs: {
    router: () => cut([ROUTER[0] - 1, ROUTER[1] - 14, 22, 23], (c, P) => router(c, P, -1, 0)), linux: (v) => cut([141, LIPS[2] - 13, 38, 28], (c, P) => v === 'minipc' ? miniPc(P) : linuxBox(P)),
    hornets: () => figCut(1, { hornets: 1 }), toys: () => figCut(2, { toys: 1 }), figsN: () => figCut(4, { figsN: 1 }), figsSP: () => figCut(4, { figsSP: 1 }),
    hall_painting: () => spr('painting'),
    vacuum: (v) => cut([104, 208, 44, 42], (c, P) => { dock(P, v === 'mijia'); GAGS.vacBody(P, DOCK[0] + DOCK[2] / 2, 232, false, 0, v === 'mijia'); }) } });
  return { spots, figList, FIGS, FM, FP, figFoot, LIPS, DOCK, GLASS };
})();
