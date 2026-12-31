'use strict';
// ===== Cheeps (Ч-Е-Е-Е-ПС) procedural pixel-art sprite engine =====
// Faithfully matches owner photos (IMG_8279..8285.jpg):
// plump curly olive-moss sheep body, matching head wool tuft, small round curly tail (back/flee),
// elongated jet-black snout, huge bulging white googly eyes with darting black pupils,
// two orange-ochre dot nostrils, subtle stitched orange-ochre smirk, floppy horizontal black ears,
// four long thin dangly black limbs ending in hoof nubs, plus tiny sparkling shiv & green booger.
// Strictly zero canvas rotation calls and integer pixel art only.
const CHEEPS_ART = (() => {
  const K = MONKEY.K, cache = new Map(), MAXC = 160;
  const OLIVE = ['#2d360e', '#49561b', '#657526', '#7b8b33', '#96a844', '#b2c45c'];
  const BLK = ['#0a0a0e', '#141418', '#1e1e26', '#2b2b34', '#3b3b46', '#4c4c58'];
  const bit = (...ks) => ks.reduce((a, k) => a | (1 << k), 0);

  function cached(key, fn) {
    let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); return e; }
    e = fn();
    cache.set(key, e);
    while (cache.size > MAXC) cache.delete(cache.keys().next().value);
    return e;
  }

  function woolCurls(d, cx, cy, rx, ry, mask, seed, seam) {
    const BM = mask;
    for (let y = Math.floor(cy - ry + 1); y <= Math.ceil(cy + ry - 1); y++) {
      for (let x = Math.floor(cx - rx + 1); x <= Math.ceil(cx + rx - 1); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 0.94) continue;
        const h = PX.hash(x >> 1, y >> 1, seed);
        if ((x % 3 === 0 && y % 3 === 0) && h > 0.48) {
          d.pxk(x, y, h > 0.78 ? OLIVE[5] : OLIVE[4], BM);
          d.pxk(x + 1, y + 1, OLIVE[1], BM);
        } else if (((x + 1) % 3 === 0 && (y + 2) % 3 === 0) && h < 0.36) {
          d.pxk(x, y, OLIVE[1], BM);
        }
      }
    }
    if (seam) {
      for (let y = Math.floor(cy - ry + 3); y <= Math.ceil(cy + ry - 3); y++) {
        d.pxk(Math.round(cx), y, y % 2 ? OLIVE[1] : OLIVE[0], BM);
      }
    }
  }

  function drawGooglyEyes(d, lx, ly, ex, ey, wide, FM) {
    const r = wide ? 3.5 : 3.2;
    for (const cx of [ex - 2.9, ex + 2.9]) {
      for (let y = Math.floor(ey - r); y <= Math.ceil(ey + r); y++) {
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - ey);
          if (dist > r) continue;
          const rim = dist > r - 0.8;
          d.pxk(x, y, rim ? '#22242c' : dist > r - 1.5 ? '#dfe4ec' : '#ffffff', FM);
        }
      }
      const px = Math.round(cx + lx), py = Math.round(ey + ly);
      d.pxk(px, py, '#0a0a0e', FM);
      d.pxk(px + 1, py, '#0a0a0e', FM);
      d.pxk(px, py + 1, '#0a0a0e', FM);
      d.pxk(px + 1, py + 1, '#0a0a0e', FM);
      d.pxk(Math.round(cx - 1), Math.round(ey - 1.4), '#ffffff', FM);
    }
  }

  function drawShiv(d, hx, hy, f) {
    // Comically small, gleaming prison-style mini-shiv with cloth-wrapped handle & animated star glint
    const glint = (f & 1) === 0;
    // cloth handle
    d.px(hx, hy, '#a89678'); d.px(hx + 1, hy, '#d4c4a6');
    d.px(hx + 1, hy - 1, '#8c7a5c'); d.px(hx + 2, hy - 1, '#c8b89a');
    // tiny metallic guard
    d.px(hx + 2, hy - 2, '#5a606c'); d.px(hx + 3, hy - 2, '#b0b8c4');
    // steel blade pointing up-right
    for (let i = 0; i < 6; i++) {
      const bx = hx + 3 + i, by = hy - 3 - i;
      d.px(bx, by, i < 2 ? '#c4ccd8' : '#e8eff6');
      d.px(bx, by + 1, '#586270');
      if (i < 4) d.px(bx - 1, by, '#8a96a6');
    }
    const tx = hx + 8, ty = hy - 8;
    d.px(tx, ty, '#ffffff');
    if (glint) {
      d.px(tx - 1, ty, '#e8f4ff'); d.px(tx + 1, ty, '#ffffff');
      d.px(tx, ty - 1, '#ffffff'); d.px(tx, ty + 1, '#e8f4ff');
      d.px(tx - 2, ty, '#ffe690'); d.px(tx + 2, ty, '#ffe690');
      d.px(tx, ty - 2, '#ffe690'); d.px(tx, ty + 2, '#ffe690');
    } else {
      d.px(tx - 1, ty - 1, '#d8f0ff'); d.px(tx + 1, ty + 1, '#ffe690');
    }
  }

  function drawBoogerBlob(d, cx, cy, splat) {
    const c1 = '#2d5c10', c2 = '#4a8f1c', c3 = '#7cd82a', c4 = '#b8ff5c';
    if (splat) {
      const M = [
        '..11...1..',
        '.1331.121.',
        '1234312321',
        '134433321.',
        '.12333321.',
        '.1322321..',
        '..1..121..',
      ];
      const pal = { 1: c1, 2: c2, 3: c3, 4: c4 };
      M.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const ch = row[rx];
          if (pal[ch]) d.px(cx - 5 + rx, cy - 3 + ry, pal[ch]);
        }
      });
      return;
    }
    const B = [
      '..111..',
      '.13431.',
      '1234321',
      '1233321',
      '.12221.',
      '..111..',
    ];
    const pal = { 1: c1, 2: c2, 3: c3, 4: c4 };
    B.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (pal[ch]) d.px(cx - 3 + rx, cy - 3 + ry, pal[ch]);
      }
    });
  }

  function buildLurk(f, blink, look, ear) {
    // 22×16 compact stealth-peeking head: curly olive wool tuft, tiny horizontal black ear tips, googly eyes
    const fr = (f | 0) & 3;
    const lk = look ? (look < 0 ? -1 : 1) : 0;
    const er = ear === 1 ? 1 : ear === 2 ? 2 : 0;
    const lx = lk || [0, 1, 0, -1][fr], ly = fr === 2 ? -1 : 0;
    const cv = MONKEY.sprite(22, 16, (a) => {
      const ol = a.matR('chOlive', OLIVE, 1), bk = a.matR('chBlk', BLK, 0);
      a.ell(11, 5.5, 4.8, 3.8, K.TUFT, ol, { sp: { n: 9, a: 0.9, seed: 19 } });
      a.tube([[7, 7, 1.5], [2.5, er === 1 ? 7.3 : 8.8, 1.6]], K.EAR, bk);
      a.tube([[15, 7, 1.5], [19.5, er === 2 ? 7.3 : 8.8, 1.6]], K.EAR, bk);
      a.ell(11, 11, 5.0, 4.2, K.HEAD, bk);
    }, (d) => {
      const FM = bit(K.HEAD, K.TUFT, K.EAR);
      woolCurls(d, 11, 5.5, 4, 3, bit(K.TUFT), 47, false);
      if (blink) {
        for (const ex of [8, 13]) { d.pxk(ex - 1, 9, '#ffffff', FM); d.pxk(ex, 9, '#2a2228', FM); d.pxk(ex + 1, 9, '#2a2228', FM); }
      } else {
        drawGooglyEyes(d, lx, ly, 11, 9.2, false, FM);
      }
    }, { ox: 0, s: 1 });
    return { cv, w: 22, h: 16, ox: 11, oy: 15, head: [11, 2], key: 'ch_lurk_' + fr + (blink ? '_b' : '') + '_' + lk + '_' + er };
  }

  function buildPeek(f) {
    // 26×18 compact peeking sprite: olive head tuft, twitching black ears, blinking googly eyes
    const fr = (f | 0) & 3;
    const blink = fr === 3;
    const lx = [0, 1, 0, -1][fr], ly = fr === 2 ? -1 : 0;
    const earL = fr === 1 ? -1.5 : 0;
    const earR = fr === 2 ? -1.5 : 0;
    const cv = MONKEY.sprite(26, 18, (a) => {
      const ol = a.matR('chOlive', OLIVE, 1), bk = a.matR('chBlk', BLK, 0);
      a.ell(13, 6, 5.2, 4.2, K.TUFT, ol, { sp: { n: 10, a: 1.0, seed: 13 } });
      a.tube([[9, 7, 1.8], [3, 9.5 + earL, 2.0]], K.EAR, bk);
      a.tube([[17, 7, 1.8], [23, 9.5 + earR, 2.0]], K.EAR, bk);
      a.ell(13, 12.5, 5.8, 5.0, K.HEAD, bk);
    }, (d) => {
      const FM = bit(K.HEAD, K.TUFT, K.EAR);
      woolCurls(d, 13, 6, 5, 4, bit(K.TUFT), 41, false);
      if (blink) {
        for (const ex of [10, 16]) {
          d.pxk(ex - 1, 10, '#dfe4ec', FM); d.pxk(ex, 10, '#ffffff', FM);
          d.pxk(ex - 2, 11, '#22242c', FM); d.pxk(ex - 1, 11, '#2a2228', FM);
          d.pxk(ex, 11, '#2a2228', FM); d.pxk(ex + 1, 11, '#22242c', FM);
        }
      } else {
        drawGooglyEyes(d, lx, ly, 13, 10.5, true, FM);
      }
      // tiny ochre nostrils peeking over darkness
      d.pxk(11, 15, '#d68528', FM);
      d.pxk(15, 15, '#d68528', FM);
    }, { ox: 0, s: 1 });
    return { cv, w: 26, h: 18, ox: 13, oy: 17, head: [13, 2], key: 'ch_peek_' + fr };
  }

  function buildFull(pose, f) {
    const fr = (f | 0) & 3;
    const isFlee = pose === 'flee';
    const isSteal = pose === 'steal';
    const isMunch = pose === 'munch';
    const isWhisper = pose === 'whisper';
    const isShiv = pose === 'shiv';
    const bob = (pose === 'scream' || isFlee) ? [0, -2, 0, -1][fr] : isShiv ? (fr & 1 ? -1 : 0) : isWhisper ? 1 : [0, 0, 1, 0][fr];
    const wide = pose === 'scream' || isShiv || pose === 'booger' || isSteal;
    const lx = pose === 'idle' ? [0, 1, 0, -1][fr] : pose === 'scream' ? [0, -1, 1, 0][fr] : isWhisper ? [1, 1, -1, 0][fr] : (isShiv || isSteal) ? 1 : 0;
    const ly = pose === 'scream' ? -1 : pose === 'booger' && fr < 2 ? -1 : isMunch ? 1 : 0;
    const bxBase = pose === 'booger' ? (fr < 2 ? 21 : 23) : isWhisper ? 23 : 22;
    const byBase = 25 + bob;

    // Strictly native 1:1 pixel density (s: 1) so API geometry and DAPI decals align to the exact pixel!
    const W = 44, H = 46;
    const cv = MONKEY.sprite(W, H, (a) => {
      const ol = a.matR('chOlive', OLIVE, 1), bk = a.matR('chBlk', BLK, 0);
      const bx = bxBase, by = byBase;

      // 4 long thin dangly black limbs ending in rounded hoof nubs
      if (isFlee) {
        const lKick = [-4, 2, -2, 4][fr], rKick = [4, -2, 2, -4][fr];
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5 + lKick * 0.4, by + 15, 1.3], [bx - 7.5 + lKick, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 7.5 + lKick, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5 + rKick * 0.4, by + 15, 1.3], [bx + 7.5 + rKick, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 7.5 + rKick, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        // flailing arms behind
        a.tube([[bx - 8.5, by - 4, 1.4], [bx - 14.5, by - 8 + (fr & 1) * 3, 1.2], [bx - 18.5, by - 6 + (fr & 1) * 3, 1.6]], K.ARM, bk);
        a.tube([[bx + 8.5, by - 4, 1.4], [bx + 14.5, by - 8 - (fr & 1) * 3, 1.2], [bx + 18.5, by - 6 - (fr & 1) * 3, 1.6]], K.ARM, bk);
      } else if (pose === 'scream') {
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 8.5, by + 15, 1.3], [bx - 10, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 10, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 8.5, by + 15, 1.3], [bx + 10, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 10, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        const up = [0, -2, -1, -3][fr];
        a.tube([[bx - 8.5, by - 4, 1.4], [bx - 14.5, by - 10 + up, 1.3], [bx - 17.5, by - 14 + up, 1.7]], K.ARM, bk);
        a.tube([[bx + 8.5, by - 4, 1.4], [bx + 14.5, by - 10 - up, 1.3], [bx + 17.5, by - 14 - up, 1.7]], K.ARM, bk);
      } else if (pose === 'booger') {
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5, by + 15.5, 1.3], [bx - 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5, by + 15.5, 1.3], [bx + 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx - 8.5, by - 3, 1.4], [bx - 14.5, by + 2, 1.3], [bx - 16.5, by + 5, 1.7]], K.ARM, bk);
        // throwing arm raises high on frames 0-1 (wind-up), extends forward on 2-3 (follow-through)
        if (fr < 2) a.tube([[bx + 8.5, by - 4, 1.4], [bx + 14, by - 10, 1.3], [bx + 16.5, by - 15, 1.8]], K.ARM, bk);
        else a.tube([[bx + 8.5, by - 4, 1.4], [bx + 14.5, by - 2, 1.3], [bx + 18, by + 1, 1.8]], K.ARM, bk);
      } else if (isShiv) {
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5, by + 15.5, 1.3], [bx - 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 7.5, by + 15.5, 1.3], [bx + 8.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 8.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx - 8.5, by - 3, 1.4], [bx - 13.5, by + 1, 1.3], [bx - 15.5, by + 4, 1.7]], K.ARM, bk);
        // right arm raised shaking sparkling tiny shiv
        const sh = (fr & 1) ? -2 : 0;
        a.tube([[bx + 8.5, by - 3, 1.4], [bx + 12.5, by - 6 + sh, 1.3], [bx + 13.5, by - 10 + sh, 1.8]], K.ARM, bk);
      } else if (isSteal) {
        // Frantic dash leaning forward with golden coin sack slung over back
        const lKick = [-5, 3, -3, 5][fr], rKick = [5, -3, 3, -5][fr];
        a.tube([[bx - 4.5, by + 8.5, 1.5], [bx - 5.5 + lKick * 0.5, by + 15, 1.3], [bx - 6.5 + lKick, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5 + lKick, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5 + rKick * 0.5, by + 15, 1.3], [bx + 7.5 + rKick, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 7.5 + rKick, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        // Right arm reaching forward in dash, left arm clutching sack strap over shoulder
        a.tube([[bx + 8.5, by - 3, 1.4], [bx + 14.5, by - 2 + (fr & 1) * 2, 1.3], [bx + 18.5, by + 1 + (fr & 1) * 2, 1.7]], K.ARM, bk);
        a.tube([[bx - 7.5, by - 4, 1.4], [bx - 11.5, by - 9, 1.3], [bx - 9.5, by - 12, 1.7]], K.ARM, bk);
        // Bulging golden coin sack slung behind shoulder
        const sk = a.matR('chSack', ['#6e4618', '#9c6824', '#c48c34', '#e8b830', '#ffe066', '#fff288'], 1);
        a.ell(bx - 12.5, by - 1.5, 6.2, 7.6, K.TAIL, sk);
        a.ell(bx - 10.5, by - 9.5, 3.2, 2.6, K.TAIL, sk);
      } else if (isMunch) {
        const chomp = (fr & 1) ? -1 : 0;
        const tap = fr === 2 ? -1 : 0;
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5, by + 15.5, 1.3], [bx - 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5, by + 15.5 + tap * 0.5, 1.3], [bx + 6.5, by + 18 + tap, 1.5]], K.LEG, bk);
        a.ell(bx + 6.5, by + 18.5 + tap, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx - 8.5, by - 3, 1.4], [bx - 13.5, by + 1, 1.3], [bx - 15.5, by + 4, 1.7]], K.ARM, bk);
        a.tube([[bx + 8.5, by - 3, 1.4], [bx + 12.5, by - 3 + chomp, 1.3], [bx + 9.5, by - 4 + chomp, 1.7]], K.ARM, bk);
      } else if (isWhisper) {
        // Crouched secretive stance: feet stay planted while body crouches +1px and leans +1px
        const fy = 25;
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5, fy + 15.5, 1.3], [bx - 6.5, fy + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5, fy + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5, fy + 15.5, 1.3], [bx + 6.5, fy + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 6.5, fy + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx - 8.5, by - 3, 1.4], [bx - 13, by + 2, 1.3], [bx - 14.5, by + 5, 1.7]], K.ARM, bk);
      } else {
        // idle: plump sheep with dangly arms & legs
        const sw = [0, 1, 0, -1][fr];
        a.tube([[bx - 5.5, by + 8.5, 1.5], [bx - 6.5, by + 15.5, 1.3], [bx - 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx - 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx + 5.5, by + 8.5, 1.5], [bx + 6.5, by + 15.5, 1.3], [bx + 6.5, by + 18, 1.5]], K.LEG, bk);
        a.ell(bx + 6.5, by + 18.5, 2.2, 1.8, K.FOOT, bk);
        a.tube([[bx - 8.5, by - 3, 1.4], [bx - 14.5, by + 1 + sw, 1.3], [bx - 17, by + 4 + sw, 1.7]], K.ARM, bk);
        a.tube([[bx + 8.5, by - 3, 1.4], [bx + 14.5, by + 1 - sw, 1.3], [bx + 17, by + 4 - sw, 1.7]], K.ARM, bk);
      }

      // Plump curly olive-moss fleece body
      a.ell(bx, by, 11.2, 10.6, K.BODY, ol, { sp: { n: 18, a: 1.2, seed: 7 } });

      if (isFlee) {
        // Back view: head tuft & trailing floppy ears peeking above fleece, small round curly olive tail on rear!
        const earOff = [0, -1, 0, 1][fr];
        a.tube([[bx - 4, by - 10.5, 1.7], [bx - 10.5, by - 12.5 + earOff, 2.0], [bx - 14, by - 10.5 + earOff, 1.5]], K.EAR, bk);
        a.tube([[bx + 4, by - 10.5, 1.7], [bx + 10.5, by - 12.5 + earOff, 2.0], [bx + 14, by - 10.5 + earOff, 1.5]], K.EAR, bk);
        a.ell(bx, by - 13.5, 5.4, 4.6, K.TUFT, ol, { sp: { n: 12, a: 0.9, seed: 19 } });
        // Signature round curly olive tail (IMG_8281 / IMG_8283)
        a.ell(bx, by + 6 + (fr & 1 ? -1 : 1), 3.6, 3.4, K.TAIL, ol, { sp: { n: 8, a: 0.85, seed: 29 } });
      } else {
        // Front view: fluffy olive head wool tuft behind black snout + horizontal floppy jet-black ears
        a.ell(bx, by - 15.5, 5.2, 4.2, K.TUFT, ol, { sp: { n: 11, a: 0.95, seed: 11 } });
        const earY = (pose === 'scream' ? -14.5 : isShiv ? -13.5 : -12.5) + (isMunch ? (fr & 1) : 0);
        const flap = pose === 'scream' ? [-2, 0, -3, -1][fr] : isSteal ? [0, -1, 0, 1][fr] : isShiv ? ((fr & 1 ? -2 : -1)) : 1;
        const midOff = isSteal ? flap : pose === 'scream' ? Math.round(flap * 0.5) : 0;
        a.tube([[bx - 4, by + earY, 1.8], [bx - 10.5, by + earY - 1.5 + midOff, 2.2], [bx - 15, by + earY + flap, 1.7]], K.EAR, bk);
        a.tube([[bx + 4, by + earY, 1.8], [bx + 10.5, by + earY - 1.5 + midOff, 2.2], [bx + 15, by + earY + flap, 1.7]], K.EAR, bk);
        // Elongated jet-black plush snout
        a.ellU([[bx, by - 11.4, 5.1, 4.9], [bx, by - 6.4, 5.3, 4.7]], K.HEAD, bk, { vb: 0.04 });
        if (isWhisper) {
          // Drawn after snout so shush hoof cleanly sits in front of mouth
          const sh = (fr & 1) ? -1 : 0;
          a.tube([[bx + 8.5, by - 3, 1.4], [bx + 9.5, by - 4 + sh, 1.3], [bx + 2, by - 3.5 + sh, 1.5]], K.ARM, bk);
          a.ell(bx + 1.5, by - 3.5 + sh, 1.9, 1.6, K.HAND, bk);
        }
      }
    }, (d) => {
      const bx = bxBase, by = byBase;
      const BM = bit(K.BODY, K.TAIL, K.TUFT);
      woolCurls(d, bx, by, 11, 10.2, BM, 71, true);
      if (isFlee) {
        woolCurls(d, bx, by - 13.5, 5.2, 4.4, BM, 83, false);
        woolCurls(d, bx, by + 6 + (fr & 1 ? -1 : 1), 3.4, 3.2, BM, 91, false);
        return;
      }
      woolCurls(d, bx, by - 15.5, 5, 3.8, BM, 79, false);
      const FM = bit(K.HEAD, K.TUFT, K.EAR);
      drawGooglyEyes(d, lx, ly, bx, by - 11.6, wide, FM);
      // Two tiny orange-ochre dot nostrils near nose tip (IMG_8280 / IMG_8284)
      d.pxk(bx - 3, by - 4.5, '#d68528', FM);
      d.pxk(bx - 2, by - 4.5, '#f0a040', FM);
      d.pxk(bx + 2, by - 4.5, '#d68528', FM);
      d.pxk(bx + 3, by - 4.5, '#f0a040', FM);
      // Subtle stitched curved smirk underneath (IMG_8279 / IMG_8285)
      if (pose === 'scream') {
        if ((fr & 1) === 0) {
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 3.5, '#5a1618', FM);
          for (let sx = -3; sx <= 3; sx++) {
            d.pxk(bx + sx, by - 2.5, '#2a0808', FM);
            d.pxk(bx + sx, by - 1.5, '#2a0808', FM);
          }
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 0.5, '#5a1618', FM);
        } else {
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 2.5, '#5a1618', FM);
          for (let sx = -1; sx <= 1; sx++) d.pxk(bx + sx, by - 1.5, '#2a0808', FM);
        }
      } else if (isMunch) {
        if (fr & 1) {
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 2.5, '#5a1618', FM);
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 1.5, '#2a0808', FM);
          d.pxk(bx + 2, by - 1.5, '#ffe970', FM);
        } else {
          d.pxk(bx - 3, by - 2.5, '#d68528', FM);
          for (let sx = -2; sx <= 2; sx++) d.pxk(bx + sx, by - 1.5, '#f0a040', FM);
          d.pxk(bx + 3, by - 2.5, '#d68528', FM);
        }
      } else if (isSteal) {
        // Mischievous wide toothy grin
        for (let sx = -4; sx <= 4; sx++) d.pxk(bx + sx, by - 2.5, '#2a0808', FM);
        for (let sx = -3; sx <= 3; sx++) d.pxk(bx + sx, by - 1.5, '#fff4d8', FM);
        d.pxk(bx - 4, by - 3.5, '#f0a040', FM); d.pxk(bx + 4, by - 3.5, '#f0a040', FM);
        // Gleaming bulging golden coins peeking out top of sack + tie cord
        d.px(bx - 13, by - 9, '#5a3210'); d.px(bx - 12, by - 8, '#5a3210');
        d.px(bx - 11, by - 8, '#5a3210'); d.px(bx - 10, by - 8, '#5a3210');
        d.px(bx - 12, by - 11, '#e8b830'); d.px(bx - 11, by - 11, '#fff288');
        d.px(bx - 10, by - 12, '#e8b830'); d.px(bx - 9, by - 11, '#fff288');
        d.px(bx - 8, by - 10, '#e8b830'); d.px(bx - 11, by - 12, '#ffffff');
        // Shimmering gold glint on sack bulge
        const gl = (fr & 1) === 0 ? '#fff288' : '#ffffff';
        d.px(bx - 15, by - 4, gl); d.px(bx - 14, by - 3, '#e8b830');
        d.px(bx - 13, by - 1, '#fff288'); d.px(bx - 12, by + 1, '#e8b830');
      } else {
        d.pxk(bx - 3, by - 2.5, '#a86418', FM);
        d.pxk(bx - 2, by - 1.5, '#d68528', FM);
        d.pxk(bx - 1, by - 1.5, '#d68528', FM);
        d.pxk(bx, by - 1.5, '#a86418', FM);
        d.pxk(bx + 1, by - 1.5, '#d68528', FM);
        d.pxk(bx + 2, by - 1.5, '#d68528', FM);
        d.pxk(bx + 3, by - 2.5, '#a86418', FM);
      }
      // Props drawn directly onto hooves in sprite coordinates (blade tip at bx+20 < 44)
      if (pose === 'shiv') {
        const sh = (fr & 1) ? -2 : 0;
        drawShiv(d, bx + 12, by - 10 + sh, fr);
      } else if (pose === 'booger' && fr < 2) {
        drawBoogerBlob(d, bx + 16, by - 18, false);
      } else if (isMunch) {
        const chomp = (fr & 1) ? -1 : 0;
        const hy = by - 5 + chomp;
        // Yellow pixel banana held near mouth
        d.px(bx + 4, hy + 1, '#5a3c0e'); d.px(bx + 5, hy + 1, '#a67c18');
        d.px(bx + 5, hy, '#f6d63b'); d.px(bx + 6, hy, '#ffe970'); d.px(bx + 7, hy, '#f6d63b');
        d.px(bx + 6, hy - 1, '#ffe970'); d.px(bx + 7, hy - 1, '#f6d63b'); d.px(bx + 8, hy - 1, '#d8aa22');
        d.px(bx + 7, hy - 2, '#f6d63b'); d.px(bx + 8, hy - 2, '#ffe970'); d.px(bx + 9, hy - 2, '#d8aa22');
        d.px(bx + 8, hy - 3, '#a67c18'); d.px(bx + 9, hy - 3, '#5a3c0e');
        d.px(bx + 3, hy, '#f8ecc2'); d.px(bx + 4, hy, '#fff7da');
        // Tiny floating pixel heart above head tuft
        const hty = by - 22 - (fr & 1);
        const htx = bx + 8;
        d.px(htx - 2, hty, '#ff6b8b'); d.px(htx - 1, hty, '#ff9eb5');
        d.px(htx + 1, hty, '#ff6b8b'); d.px(htx + 2, hty, '#ff6b8b');
        for (let hx = -2; hx <= 2; hx++) d.px(htx + hx, hty + 1, '#ff5c7c');
        d.px(htx - 1, hty + 2, '#e84364'); d.px(htx, hty + 2, '#ff6b8b'); d.px(htx + 1, hty + 2, '#e84364');
        d.px(htx, hty + 3, '#d63354');
      }
    }, { ox: 0, s: 1 });

    return { cv, w: W, h: H, ox: 22, oy: 44, head: [22, 7], key: 'ch_' + pose + '_' + fr };
  }

  function sprite(o = {}) {
    const pose = o.pose || 'idle', f = (o.f | 0) & 3, blink = !!o.blink;
    const lk = o.look ? (o.look < 0 ? -1 : 1) : 0, er = o.ear === 1 ? 1 : o.ear === 2 ? 2 : 0;
    if (pose === 'lurk') return cached('spr|lurk|' + f + '|' + (blink ? 1 : 0) + '|' + lk + '|' + er, () => buildLurk(f, blink, lk, er));
    if (pose === 'peek') return cached('spr|peek|' + f, () => buildPeek(f));
    return cached('spr|' + pose + '|' + f, () => buildFull(pose, f));
  }

  function booger(splat) {
    return cached('item_booger|' + (splat ? 1 : 0), () => {
      const cv = PX.canvas(12, 10), ctx = cv.getContext('2d'), d = Painter(ctx);
      drawBoogerBlob({ px: (x, y, c) => d.p(x, y, c) }, 6, 5, !!splat);
      // 1px dark-plum outline (#2a1230) so lime hazards pop off green backgrounds
      const img = ctx.getImageData(0, 0, 12, 10), src = img.data;
      const out = [];
      for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 12; x++) {
          if (src[(y * 12 + x) * 4 + 3] > 0) continue;
          const adj = (x > 0 && src[(y * 12 + x - 1) * 4 + 3] > 0) ||
            (x < 11 && src[(y * 12 + x + 1) * 4 + 3] > 0) ||
            (y > 0 && src[((y - 1) * 12 + x) * 4 + 3] > 0) ||
            (y < 9 && src[((y + 1) * 12 + x) * 4 + 3] > 0);
          if (adj) out.push([x, y]);
        }
      }
      for (let i = 0; i < out.length; i++) d.p(out[i][0], out[i][1], '#2a1230');
      return cv;
    });
  }

  function shivIcon() {
    return cached('item_shiv', () => {
      const cv = PX.canvas(16, 16), d = Painter(cv.getContext('2d'));
      drawShiv({ px: (x, y, c) => d.p(x, y, c) }, 3, 12, 0);
      return cv;
    });
  }

  function drawPawReach(c, P, x0, y0, x1, y1, grabbed, f) {
    // 4th-wall smooth curved jet-black plush arm reaching from screen bezel/HUD to target (x1, y1).
    // Two-pass integer quadratic Bezier tube + olive wool cuff (zero canvas rotation calls).
    const sx = Math.round(x0), sy = Math.round(y0), tx = Math.round(x1), ty = Math.round(y1);
    const dx = tx - sx, dy = ty - sy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist, ny = dx / dist;
    const bend = Math.abs(dy) < 22 ? 6 : Math.min(7, dist * 0.12) * (dx >= 0 ? -1 : 1);
    const mx = (sx + tx) * 0.5 + nx * bend;
    const my = (sy + ty) * 0.5 + ny * bend;
    const steps = Math.max(12, Math.ceil(dist * 1.6));
    // Pass 1: continuous outer ink silhouette
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, iu = 1 - u;
      const px = Math.round(iu * iu * sx + 2 * iu * u * mx + u * u * tx);
      const py = Math.round(iu * iu * sy + 2 * iu * u * my + u * u * ty);
      P.r(px - 2, py - 1, 5, 3, '#0a0a0e');
      P.r(px - 1, py - 2, 3, 5, '#0a0a0e');
    }
    // Pass 2: inner plush body + continuous upper highlight ridge
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, iu = 1 - u;
      const px = Math.round(iu * iu * sx + 2 * iu * u * mx + u * u * tx);
      const py = Math.round(iu * iu * sy + 2 * iu * u * my + u * u * ty);
      P.r(px - 1, py - 1, 3, 3, '#22222c');
      P.p(px, py - 1, '#444452');
      P.p(px - 1, py - 1, '#363642');
    }
    // Olive wool sweater cuff at shoulder (sx, sy)
    P.r(sx - 3, sy - 3, 7, 6, '#364212');
    P.r(sx - 2, sy - 2, 5, 4, '#6b7f2c');
    P.r(sx - 2, sy - 2, 5, 1, '#8ca040');
    P.p(sx - 1, sy, '#546620'); P.p(sx + 1, sy, '#546620');
    P.r(sx - 2, sy + 1, 5, 1, '#48581a');
    // Rounded black hoof-paw nub at (tx, ty)
    P.circ(tx, ty, 4, '#0a0a0e');
    P.circ(tx, ty, 3, '#1e1e26');
    P.p(tx - 1, ty - 1, '#3b3b46');
    P.p(tx + 1, ty + 1, '#141418');
    if (grabbed) {
      const gl = (f & 1) === 0;
      const sp = gl ? '#ffe690' : '#ffffff';
      P.p(tx - 5, ty, sp); P.p(tx + 5, ty, sp);
      P.p(tx, ty - 5, sp); P.p(tx, ty + 5, sp);
      if (gl) { P.p(tx - 3, ty - 3, '#d8ff72'); P.p(tx + 3, ty - 3, '#d8ff72'); }
    }
  }

  let portUrl = null;
  function portrait() {
    if (portUrl) return portUrl;
    const e = sprite({ pose: 'shiv', f: 0, sc: 1 });
    const scale = 2;
    const c = PX.canvas(e.w * scale + 4, e.h * scale + 4), ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(e.cv, 0, 0, e.w, e.h, 2, 2, e.w * scale, e.h * scale);
    portUrl = c.toDataURL();
    return portUrl;
  }

  function glassBooger(w, h) {
    const gw = w || 28, gh = h || 26;
    return cached('item_glass_booger|' + gw + 'x' + gh, () => {
      const cv = PX.canvas(gw, gh), ctx = cv.getContext('2d');
      const d = Painter(ctx);
      const cx = Math.floor(gw / 2), cy = Math.floor(gh * 0.44);
      // Translucent sticky outer slime halo
      ctx.save();
      ctx.globalAlpha = 0.72;
      d.ell(cx, cy, 10, 8, '#2d5c10');
      d.ell(cx - 5, cy - 3, 5, 4, '#2d5c10');
      d.ell(cx + 6, cy - 2, 5, 4, '#2d5c10');
      d.ell(cx + 4, cy + 5, 4, 3, '#2d5c10');
      // 3 oozing drips
      d.r(cx - 7, cy + 4, 3, 7, '#2d5c10');
      d.r(cx - 1, cy + 5, 3, 10, '#2d5c10');
      d.r(cx + 5, cy + 4, 2, 6, '#2d5c10');
      // Mid-tone neon lime body
      ctx.globalAlpha = 0.88;
      d.ell(cx, cy, 8, 6, '#5ab81e');
      d.ell(cx - 4, cy - 2, 4, 3, '#7cd82a');
      d.ell(cx + 5, cy - 1, 4, 3, '#7cd82a');
      d.r(cx - 6, cy + 4, 1, 6, '#7cd82a');
      d.r(cx, cy + 5, 1, 9, '#7cd82a');
      d.r(cx + 5, cy + 4, 1, 5, '#7cd82a');
      // Rounded drip tips
      d.p(cx - 6, cy + 10, '#b8ff5c');
      d.p(cx, cy + 14, '#b8ff5c');
      d.p(cx + 5, cy + 9, '#a6f04a');
      // Glossy specular highlight + tiny bubble specks
      ctx.globalAlpha = 0.96;
      d.r(cx - 5, cy - 4, 4, 2, '#d8ff72');
      d.p(cx - 4, cy - 4, '#ffffff');
      d.p(cx - 3, cy - 3, '#ffffff');
      d.p(cx + 4, cy - 3, '#e8ff9a');
      d.p(cx + 2, cy + 1, '#3a7a14');
      d.p(cx + 3, cy, '#b8ff5c');
      d.p(cx - 2, cy + 2, '#2d5c10');
      d.p(cx - 1, cy + 1, '#c8ff6e');
      ctx.restore();
      return cv;
    });
  }

  return { sprite, booger, glassBooger, shivIcon, drawPawReach, portrait, OLIVE, BLK, clear: () => { cache.clear(); portUrl = null; } };
})();
