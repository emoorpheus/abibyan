'use strict';
// ===== Abibyan home action poses & behaviors =====
HOME.register('acts', (H) => {
  const { GY, L, face, fx, headTop, hop, mk, pick, q3, rnd, say, squish } = H;
  const qStep = (k, dur) => { const n = Math.max(12, Math.round(dur * 11)); return Math.floor(k * n) / n; };
  // ---------- actions ----------
  const ACTS = {
    wave: { dur: 1.6, pose: (k, p) => { if (k < 0.14) { p.pose = 'idle'; p.hy = 1; p.armR = [20, -24]; return; } p.pose = 'wave'; const w = Math.sin((k - 0.14) * Math.PI * 7); p.armR = [Math.round(24 + w * 3), Math.round(-83 + w * 4)]; p.ear = 1; p.eyes.mode = 'happy'; p.eyes.brow = 'up'; p.mouth = 'smile'; } },
    scratch: { dur: 1.6, pose: (k, p) => {
      if (k < 0.12) { const u = q3(k / 0.12); p.armL = [-17, -15]; p.armR = [Math.round(17 - 7 * u), Math.round(-15 - 68 * u), u > 0.5 ? 1 : 0]; p.hy = 1; p.ear = u > 0.5 ? 1 : 0; p.eyes.look = [-1, -1]; p.mouth = 'flat'; return; }
      if (k > 0.88) { const u = q3((1 - k) / 0.12); p.armL = [-17, -15]; p.armR = [Math.round(17 - 7 * u), Math.round(-15 - 68 * u), u > 0.5 ? 1 : 0]; p.ear = u > 0.5 ? 1 : 0; p.mouth = 'smile'; return; }
      p.pose = 'scratch'; const ph = qStep(k, 1.6) * Math.PI * 8; p.armR = [Math.round(10 + Math.cos(ph) * 2), Math.round(-83 + Math.sin(ph) * 2), 1]; p.ear = 2; p.hy = 1; p.eyes.look = [-1, -1]; p.mouth = 'flat';
    } },
    think: { dur: 1.9, pose: (k, p) => {
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.look = [0, 0]; return; }
      if (k < 0.78) {
        p.pose = 'think'; p.eyes.look = [1, -1]; p.eyes.brow = 'brow'; p.mouth = 'flat';
        const tap = Math.sin(k * Math.PI * 6); p.armR = [Math.round(12 + tap), Math.round(-56 + Math.abs(tap) * 2), 1];
        p.ear = tap > 0.4 ? 1 : 0; p.hy = k > 0.48 && k < 0.68 ? 1 : 0;
      } else { p.pose = 'idle'; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.hy = -1; p.ear = 1; }
    } },
    shrug: { dur: 1.2, pose: (k, p) => { if (k < 0.12) { p.hy = 1; p.ear = -1; return; } p.pose = k < 0.88 ? 'shrug' : 'idle'; p.hy = k < 0.88 ? -1 : 0; p.eyes.brow = 'up'; p.mouth = 'flat'; } },
    look: { dur: 2.4, pose: (k, p) => {
      if (k < 0.1) { p.hy = 1; return; }
      if (k < 0.38) { p.eyes.look = [-1, 0]; p.hx = -1; p.ear = 2; }
      else if (k < 0.48) { p.eyes.mode = 'half'; p.hx = 0; p.ear = 0; }
      else if (k < 0.78) { p.eyes.look = [1, 0]; p.hx = 1; p.ear = -2; }
      else { p.eyes.look = [0, 0]; p.hx = 0; p.ear = 1; p.mouth = 'smile'; }
    } },
    yawn: { dur: 1.9, start: () => AUDIO.play('yawn'), pose: (k, p) => { if (k < 0.12) { p.hy = 1; p.ear = -1; return; } p.pose = k < 0.86 ? 'up' : 'idle'; p.hy = k < 0.86 ? -1 : 1; p.mouth = 'open'; p.open = q3(Math.sin(Math.max(0, (k - 0.1) / 0.8) * Math.PI) * 1.2); p.eyes.mode = 'closed'; } },
    belly: { dur: 1.7, pose: (k, p) => {
      if (k < 0.12) { const u = q3(k / 0.12); p.armL = [Math.round(-17 + 8 * u), Math.round(-15 - 13 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 8 * u), Math.round(-15 - 13 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
      if (k > 0.88) { const u = q3((1 - k) / 0.12); p.armL = [Math.round(-17 + 8 * u), Math.round(-15 - 13 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 8 * u), Math.round(-15 - 13 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
      p.pose = 'belly'; const ph = qStep(k, 1.7) * Math.PI * 6, cx = Math.cos(ph) * 2, cy = Math.sin(ph) * 2.5; p.armL = [Math.round(-9 + cx), Math.round(-28 + cy), 1]; p.armR = [Math.round(9 - cx), Math.round(-28 - cy), 1]; p.hx = Math.round(Math.sin(ph * 0.5)); p.eyes.mode = 'happy'; p.mouth = 'smile';
    } },
    rub: { dur: 2.4, pose: (k, p) => {
      if (k < 0.12) { const u = q3(k / 0.12); p.armL = [Math.round(-17 + 9 * u), Math.round(-15 - 14 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 9 * u), Math.round(-15 - 14 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = u > 0.5 ? 'closed' : 'half'; p.mouth = 'smile'; return; }
      if (k > 0.88) { const u = q3((1 - k) / 0.12); p.armL = [Math.round(-17 + 9 * u), Math.round(-15 - 14 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 9 * u), Math.round(-15 - 14 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = u > 0.5 ? 'closed' : 'happy'; p.mouth = 'smile'; return; }
      p.pose = 'belly'; const ph = qStep(k, 2.4) * Math.PI * 5, cx = Math.cos(ph) * 2, cy = Math.sin(ph) * 2.5; p.armL = [Math.round(-8 + cx), Math.round(-29 + cy), 1]; p.armR = [Math.round(8 - cx), Math.round(-29 - cy), 1]; p.hx = Math.round(Math.sin(ph * 0.5)); p.eyes.mode = 'closed'; p.mouth = 'smile';
    } },
    hop: { dur: 0.9, start: (a) => { a.jumped = 0; squish(1.08, 0.92); if (Math.random() < 0.6) AUDIO.play('happy'); },
      tick: (a) => { if (!a.jumped && a.t >= 0.12) { a.jumped = 1; hop(150); } },
      pose: (k, p) => {
        if (k < 0.14) { p.hy = 2; p.legs = 'tuck'; p.sq = -1; p.ear = -1; p.armL = [-18, -12]; p.armR = [18, -12]; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
        if (k > 0.86) { p.hy = 1; p.sq = -1; p.ear = -1; p.armL = [-19, -14]; p.armR = [19, -14]; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
        if (mk.jy < -2) { p.pose = 'up'; p.legs = 'tuck'; p.sq = 1; p.ear = 1; }
        p.eyes.mode = 'happy'; p.mouth = 'laugh';
      } },
    // Round 9 #3: on the rug — his own jig: a giggle and a little tune, hops from foot to foot, brown fluff off the rug on every landing,
    // notes popping just over HIS head (by his height), «та-да» with both arms up at the end
    jig: { dur: 3.3, fast: 1, start: (a) => { a.beat = -1; a.air = false; AUDIO.play('giggle'); AUDIO.play('jig'); },
      tick: (a) => {
        const b = Math.floor(a.t * 3.6), R = ZAL.RUG, pal = ZAL.RUG_PAL;
        if (b !== a.beat && a.t < 2.9) { a.beat = b; if (b % 2 === 0) hop(110); fx.spawn('note', mk.x + rnd(-12, 12), headTop() - rnd(6, 18), { vy: -18, vx: rnd(-10, 10), life: 1.1, wob: 4, c: b % 3 }); }
        if (mk.jy < -1) a.air = true; else if (a.air) { a.air = false; for (let i = 0; i < 3; i++) fx.spawn('puff', Math.max(R[0] + 6, Math.min(R[0] + R[2] - 6, mk.x + rnd(-10, 10))), Math.min(R[1] + R[3] - 6, mk.y + rnd(-3, 3)), { vx: rnd(-18, 18), vy: rnd(-14, -4), life: 0.6, r0: 1, r1: 3, c: pal[4 + (i % 3)] }); }
      },
      end: () => AUDIO.play('tada'),
      pose: (k, p, a) => {
        if (k < 0.12) {
          const u = q3(k / 0.12); p.armL = [Math.round(-17 - 7 * u), Math.round(-15 - 31 * u)]; p.armR = [Math.round(17 + 7 * u), Math.round(-15 - 31 * u)]; p.hy = u < 0.4 ? 1 : 0;
        } else if (a.t >= 2.9) {
          if (k > 0.92) { const u = q3((1 - k) / 0.08); p.legs = 'stand'; p.ear = u > 0.4 ? 1 : 0; p.armL = [Math.round(-17 - 6 * u), Math.round(-15 - 75 * u)]; p.armR = [Math.round(17 + 6 * u), Math.round(-15 - 75 * u)]; }
          else { p.pose = 'up'; p.legs = 'stand'; p.ear = 1; }
        } else {
          const ph = qStep(k, 3.3) * 3.3 * 3.6, b = Math.floor(ph) % 4, sub = ph - Math.floor(ph);
          p.pose = b % 2 ? 'hips' : (sub > 0.72 ? 'up' : 'shrug');
          p.legs = b % 2 ? 'spread' : 'stand';
          const baseA = b % 2 ? [-19, -33] : (sub > 0.72 ? [-23, -90] : [-24, -46]);
          const sw = Math.round(Math.sin(ph * Math.PI) * 3);
          p.armL = [baseA[0], baseA[1] - sw]; p.armR = [-baseA[0], baseA[1] + sw];
          p.hx = b === 1 ? 2 : b === 3 ? -2 : 0;
          p.hy = sub < 0.3 ? 1 : 0; p.ear = b % 2 ? 1 : -1;
        }
        p.eyes.mode = 'happy'; p.mouth = 'laugh';
      } },
    dance: { dur: 3.4, fast: 1, start: (a) => { a.beat = -1; if (!a.noMoment && (!FRIENDS.partyKind || FRIENDS.partyKind() !== 'dasha')) ALBUM.moment('dance', { title: 'Первый танец', delay: 1.3, room: H.room }); }, tick: (a) => { const b = Math.floor(a.t * 3.5); if (b !== a.beat) { a.beat = b; if (b % 2 === 0) hop(95); fx.spawn('note', mk.x + rnd(-26, 26), mk.y - rnd(70, 100), { vy: -16, life: 1.3, wob: 4, c: b % 3 }); } }, pose: (k, p, a) => {
      if (k < 0.12) { const u = q3(k / 0.12); p.armL = [Math.round(-17 - 6 * u), Math.round(-15 - 55 * u)]; p.armR = [Math.round(17 + 6 * u), Math.round(-15 - 55 * u)]; p.hy = u < 0.4 ? 1 : 0; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
      if (k > 0.88) { const u = q3((1 - k) / 0.12); p.armL = [Math.round(-17 - 3 * u), Math.round(-15 - 22 * u)]; p.armR = [Math.round(17 + 3 * u), Math.round(-15 - 22 * u)]; p.eyes.mode = 'happy'; p.mouth = 'smile'; return; }
      const ph = qStep(k, 3.4) * 3.4 * 3.5, b = Math.floor(ph) % 4, sub = ph - Math.floor(ph);
      const baseA = [[-23, -90], [-19, -33], [-24, -46], [-19, -33]][b];
      const sw = Math.round(Math.sin(ph * Math.PI) * 3);
      p.pose = ['up', 'hips', 'shrug', 'hips'][b]; p.legs = b % 2 ? 'spread' : 'stand';
      p.armL = [baseA[0] + sw, baseA[1] - sw]; p.armR = [-baseA[0] + sw, baseA[1] + sw];
      p.hx = Math.round(Math.sin(ph * Math.PI) * 1.5); p.hy = sub < 0.25 ? 1 : 0; p.ear = b % 2 ? 1 : -1;
      p.eyes.mode = 'happy'; p.mouth = 'laugh';
    } },
    stretch: { dur: 2.2, start: () => AUDIO.play('yawn'),
      tick: (a) => { if (a.t > 1.75 && !a.exhaled) { a.exhaled = 1; fx.spawn('puff', mk.x + 6, headTop() + 16, { vx: 5, vy: -12, r0: 1.5, r1: 4, life: 0.7, c: '#eef6ff', alpha: 0.5 }); } },
      pose: (k, p) => {
        if (k < 0.22) { // sleepy half-lid eye rub
          const rub = Math.sin(k * Math.PI * 12);
          p.eyes.mode = 'half'; p.mouth = 'o'; p.open = 0.25; p.hy = 1; p.ear = -1;
          p.armL = [-16, -24]; p.armR = [Math.round(8 + rub * 3), -76, 1];
        } else if (k < 0.78) { // arched overhead stretch with gentle tremble
          const u = (k - 0.22) / 0.56, tr = Math.round(Math.sin(k * 42) * (u > 0.3 && u < 0.85 ? 1 : 0));
          p.pose = 'up'; p.armL = [-22 + tr, Math.round(-88 - Math.sin(u * Math.PI) * 14)]; p.armR = [22 - tr, Math.round(-88 - Math.sin(u * Math.PI) * 14)];
          p.hy = -2; p.ear = 1; p.eyes.mode = 'closed'; p.mouth = 'open'; p.open = q3(Math.sin(u * Math.PI) * 1.15);
        } else { // exhale settle
          p.pose = 'idle'; p.hy = 1; p.ear = 0; p.eyes.mode = 'happy'; p.mouth = 'smile';
          const u = (k - 0.78) / 0.22; p.armL = [-18, Math.round(-48 + 30 * u)]; p.armR = [18, Math.round(-48 + 30 * u)];
        }
      } },
    twirl: { dur: 1.15, fast: 1,
      start: () => { AUDIO.play('star'); squish(1.08, 0.90); },
      tick: (a, dt) => {
        if (a.t > 0.16 && !a.jumped) { a.jumped = 1; hop(115); fx.spawn('ring', mk.x, mk.y - 36, { r0: 6, r1: 30, life: 0.45, c: '#ffe88a', sy: 0.38 }); }
        if (a.t > 0.2 && a.t < 0.85) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.05) { a.fxAcc -= 0.05; fx.spawn('spark', mk.x + rnd(-22, 22), mk.y - rnd(20, 82), { vy: -14, life: 0.55 }); } }
      },
      pose: (k, p) => {
        const kq = qStep(k, 1.15);
        if (k < 0.12) { const u = q3(k / 0.12); p.legs = 'tuck'; p.hy = 1; p.ear = -1; p.armL = [Math.round(-17 - 3 * u), Math.round(-15 - 9 * u)]; p.armR = [Math.round(17 + 3 * u), Math.round(-15 - 9 * u)]; }
        else if (kq < 0.16) { p.legs = 'tuck'; p.hy = 1; p.ear = -1; p.armL = [-20, -24]; p.armR = [20, -24]; }
        else if (kq < 0.34) { p.pose = 'hips'; p.hx = 2; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'smile'; }
        else if (kq < 0.66) { p.back = 1; p.pose = 'up'; p.legs = 'spread'; p.hx = kq < 0.50 ? 1 : -1; p.ear = 1; }
        else if (kq < 0.82) { p.pose = 'up'; p.hx = -2; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'laugh'; }
        else if (k <= 0.88) { p.pose = 'wave'; p.hx = 0; p.ear = 1; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; }
        else { const u = q3((1 - k) / 0.12); p.pose = 'wave'; p.armL = [-17, -15]; p.armR = [Math.round(17 + 8 * u), Math.round(-15 - 69 * u)]; p.hx = 0; p.ear = u > 0.4 ? 1 : 0; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; }
      } },
    shy: { dur: 1.3, pose: (k, p) => {
      p.blush = 1;
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.mode = 'wide'; p.mouth = 'o'; return; }
      p.pose = 'cover'; p.ear = k > 0.78 ? 0 : -1; p.hx = Math.round(Math.sin(k * Math.PI * 4) * 1.4);
      p.eyes.mode = k > 0.68 ? 'half' : 'closed'; p.mouth = 'smile';
    } },
    massage: {
      dur: 4.5,
      keep: true,
      start: () => { face('happy', 'smile', 4.5, { blush: 1 }); },
      pose: (k, p) => {
        p.pose = 'belly';
        p.legs = 'tuck';
        p.eyes = { mode: 'happy' };
        p.mouth = 'smile';
        p.blush = 1;
        p.hx = Math.round(Math.sin(k * Math.PI * 6) * 3) / 2;
      }
    },
    sad: { dur: 1.9, pose: (k, p) => {
      p.mouth = 'frown'; p.eyes.look = [0, 1]; p.eyes.brow = 'sad'; p.ear = -1; p.tear = 1;
      if (k < 0.25) { p.hy = 1; p.armL = [-17, -14]; p.armR = [17, -14]; }
      else if (k < 0.75) { p.hy = 2; p.hx = Math.round(Math.sin(k * Math.PI * 8) * 0.8); p.armL = [-16, -12]; p.armR = [16, -12]; }
      else { p.hy = 1; p.mouth = 'flat'; }
    } },
    shake: { dur: 1.05, wig: 2,
      start: (a) => { a.sprayed = 0; squish(1.12, 0.88); AUDIO.play('splash'); },
      tick: (a) => {
        if (a.t > 0.16 && a.sprayed < 3 && a.t >= 0.16 + a.sprayed * 0.18) {
          a.sprayed++;
          for (let i = 0; i < 10; i++) {
            const ang = rnd(0, Math.PI * 2);
            fx.spawn('drop', mk.x + Math.cos(ang) * 15, mk.y - 52 + Math.sin(ang) * 24, { vx: Math.cos(ang) * rnd(55, 118), vy: Math.sin(ang) * 58 - 46, g: 390, life: 0.95, floor: GY + rnd(-6, 4) });
          }
        }
        if (a.t > 0.78 && !a.fluffed) { a.fluffed = 1; squish(0.92, 1.12); fx.spawn('spark', mk.x - 16, mk.y - 68, { vy: -12, life: 0.55 }); fx.spawn('spark', mk.x + 16, mk.y - 62, { vy: -14, life: 0.55 }); }
      },
      pose: (k, p) => {
        if (k < 0.15) { p.legs = 'tuck'; p.hy = 2; p.ear = -2; p.eyes.mode = 'closed'; p.mouth = 'flat'; p.armL = [-14, -22]; p.armR = [14, -22]; }
        else if (k < 0.76) {
          const ph = Math.sin(k * Math.PI * 16);
          p.hx = Math.round(ph * 3); p.ear = ph > 0 ? 2 : -2; p.eyes.mode = 'closed'; p.mouth = 'wavy';
          p.armL = [-24 + Math.round(ph * 4), -48]; p.armR = [24 + Math.round(ph * 4), -48];
        } else {
          p.hx = 0; p.ear = 1; p.hy = -1; p.eyes.mode = 'happy'; p.mouth = 'smile';
          p.armL = [-20, -28]; p.armR = [20, -28];
        }
      } },
    tickle: { dur: 0.9, wig: 1, pose: (k, p) => {
      if (k < 0.12) { const u = q3(k / 0.12); p.armL = [Math.round(-17 + 7 * u), Math.round(-15 - 15 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 7 * u), Math.round(-15 - 15 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = 'happy'; p.mouth = 'laugh'; p.open = 0.34; p.blush = 1; return; }
      if (k > 0.88) { const u = q3((1 - k) / 0.12); p.armL = [Math.round(-17 + 7 * u), Math.round(-15 - 15 * u), u > 0.5 ? 1 : 0]; p.armR = [Math.round(17 - 7 * u), Math.round(-15 - 15 * u), u > 0.5 ? 1 : 0]; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; return; }
      const kq = Math.floor(k * 12) / 12, f4 = Math.floor(kq * 12) & 3, sq = Math.sin(kq * Math.PI * 10);
      p.pose = 'belly'; p.armL = [Math.round(-10 + sq * 3), [-33, -29, -27, -31][f4], 1]; p.armR = [Math.round(10 - sq * 3), [-27, -31, -33, -29][f4], 1];
      p.hx = [0, 2, 0, -2][f4]; p.ear = [1, 2, -1, 0][f4]; p.eyes.mode = f4 === 1 ? 'closed' : 'happy'; p.mouth = 'laugh'; p.open = f4 & 1 ? 0.67 : 0.34; p.blush = 1;
    } },
    pose: { dur: 1.4, start: (a) => { a.v = pick(['wave', 'hips', 'up', 'shrug', 'belly']); }, pose: (k, p, a) => {
      if (k < 0.14) { p.legs = 'tuck'; p.hy = 1; p.ear = -1; return; }
      p.pose = k > 0.86 ? 'idle' : a.v; p.hy = k < 0.28 ? -1 : 0; p.ear = 1; p.eyes.mode = a.v === 'belly' || k > 0.78 ? 'happy' : 'open'; p.mouth = k > 0.86 ? 'smile' : 'laugh';
    } },
    tv: { dur: 3.2, pose: (k, p) => {
      p.eyes.look = [1, k > 0.25 && k < 0.4 ? -1 : 0]; p.hx = k > 0.45 && k < 0.72 ? 1 : 0;
      if (k > 0.48 && k < 0.74) { p.eyes.mode = 'happy'; p.mouth = 'laugh'; p.hy = -1; p.ear = 1; p.armL = [-19, -22]; p.armR = [19, -22]; }
      else { p.mouth = k > 0.74 ? 'smile' : 'o'; p.open = k > 0.74 ? 0 : 0.2; }
    } },
    mirror: { dur: 1.6, pose: (k, p) => {
      if (k < 0.15) { p.hy = 1; p.eyes.look = [1, 0]; return; }
      p.pose = 'hips'; p.hx = k < 0.55 ? -1 : k < 0.85 ? 1 : 0; p.ear = k > 0.5 ? 1 : 0;
      p.eyes.look = [1, -1]; p.eyes.mode = k > 0.72 ? 'happy' : 'open'; p.mouth = k > 0.72 ? 'laugh' : 'smile'; p.blush = 1;
    } },
    wow: { dur: 1.2, pose: (k, p) => {
      if (k < 0.14) { p.hy = 1; p.ear = -1; p.eyes.mode = 'open'; return; }
      p.pose = k < 0.82 ? 'up' : 'idle'; p.ear = 1; p.hy = k < 0.3 ? -1 : 0;
      p.eyes.mode = k > 0.72 ? 'happy' : 'wide'; p.mouth = k > 0.82 ? 'smile' : 'laugh';
    } },
    sway: { dur: 2.5, fast: 1, pose: (k, p) => { const w = Math.sin(k * Math.PI * 4); p.hx = Math.round(w * 2); p.legs = w > 0.35 ? 'walkR' : w < -0.35 ? 'walkL' : 'stand'; p.armL = [Math.round(-19 - w * 3), Math.round(-19 - w * 7)]; p.armR = [Math.round(19 - w * 3), Math.round(-19 + w * 7)]; p.bob = Math.abs(w) < 0.3 ? -1 : 0; p.eyes.mode = 'happy'; p.mouth = 'smile'; } },
    peek: { dur: 2.2, pose: (k, p) => { const side = k < 0.5 ? -1 : 1, sw = Math.sin(Math.min(1, (k % 0.5) / 0.5) * Math.PI); p.hx = Math.round(side * 2 * sw); p.ear = side > 0 ? -2 : 2; p.eyes.look = [side, 0]; p.eyes.brow = 'brow'; p.armL = side < 0 ? [-22, Math.round(-15 - 29 * sw)] : [-17, -15]; p.armR = side > 0 ? [22, Math.round(-15 - 29 * sw)] : [17, -15]; p.mouth = 'o'; p.open = 0.2; } },
    whine: { dur: 1.5, pose: (k, p) => { const u = k / 0.84, damp = u < 1 ? Math.sin(u * Math.PI * 5) * (1 - u * 0.4) : 0; p.hx = k < 0.84 ? Math.round(damp * 3.2) : 0; p.hy = k < 0.84 ? 1 : 0; p.ear = -1; p.eyes.mode = 'closed'; p.eyes.brow = 'angry'; p.mouth = 'open'; p.open = 1; p.tear = 1; p.blush = 1; p.pose = k < 0.84 ? 'shrug' : 'idle'; } },
    // Round 14: morning exercise on the balcony — jumping jacks + eased side bends; he counts
    exercise: { dur: 6.4, fast: 1, start: (a) => { a.b = -1; if (L.rt_ex) say(pick(L.rt_ex), 'happy'); }, tick: (a) => { const b = Math.floor(a.t / 0.4); if (b !== a.b) { a.b = b; if (a.t < 3.2 && b % 2 === 0) { hop(85); AUDIO.play('step'); } } },
      pose: (k, p) => { const tt = k * 6.4, ph = Math.sin(tt * Math.PI / 0.4); p.eyes.mode = ph > 0 ? 'open' : 'happy'; if (!mk.talk) p.mouth = 'smile';
        if (tt < 3.2) { if (ph > 0.2) { p.pose = 'up'; p.legs = 'spread'; } else if (ph < -0.5) { p.legs = 'tuck'; p.hy = 1; } } else { p.pose = 'up'; const sw = Math.sin((tt - 3.2) * Math.PI / 0.4); p.armL = [Math.round(-21 + sw * 6), Math.round(-72 - sw * 26)]; p.armR = [Math.round(21 + sw * 6), Math.round(-72 + sw * 26)]; p.hx = Math.round(-sw * 2); } } },
    // v110: Situational & mood-driven animations
    hungrySniff: { dur: 2.2, tick: (a, dt) => { if (a.t > 0.4 && a.t < 1.8) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.07) { a.fxAcc -= 0.07; fx.spawn('puff', mk.x + rnd(-6, 6), headTop() + 14, { vx: rnd(-4, 4), vy: -14, r0: 1, r1: 2.2, c: '#ffe8b0', life: 0.6, alpha: 0.45 }); } } },
      pose: (k, p) => { const ph = Math.sin(k * Math.PI * 5); p.pose = 'belly'; p.armL = [Math.round(-9 + ph * 2), -28, 1]; p.armR = [Math.round(9 - ph * 2), -28, 1]; p.hx = Math.round(Math.sin(k * Math.PI * 3) * 2); p.hy = k > 0.3 && k < 0.7 ? -1 : 0; p.eyes.look = [0, -1]; p.eyes.brow = 'sad'; p.mouth = 'o'; p.open = 0.25; } },
    drowsyNod: { dur: 2.4, pose: (k, p) => { if (k < 0.68) { const nd = Math.sin((k / 0.68) * Math.PI * 0.5); p.hy = Math.round(nd * 3); p.ear = -1; p.eyes.mode = k > 0.35 ? 'closed' : 'half'; p.mouth = 'flat'; } else if (k < 0.82) { p.hy = -1; p.ear = 1; p.eyes.mode = 'wide'; p.mouth = 'o'; p.open = 0.3; } else { p.hy = 0; p.ear = 0; p.eyes.mode = 'half'; p.mouth = 'flat'; } } },
    dirtyShudder: { dur: 1.8, tick: (a, dt) => { if (a.t > 0.2 && a.t < 1.2) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.06) { a.fxAcc -= 0.06; fx.spawn('puff', mk.x + rnd(-10, 10), mk.y - 45, { vx: rnd(-6, 6), vy: -14, r0: 1, r1: 2.5, c: '#a8b878', life: 0.6, alpha: 0.45 }); } } },
      pose: (k, p) => { if (k < 0.45) { const sh = Math.sin(k * Math.PI * 16); p.hx = Math.round(sh * 2.5); p.pose = 'shrug'; p.eyes.mode = 'closed'; p.mouth = 'wavy'; p.ear = sh > 0 ? 1 : -1; } else { p.pose = 'scratch'; p.armR = [10, Math.round(-82 + Math.sin(k * 22) * 2), 1]; p.eyes.look = [-1, -1]; p.mouth = 'frown'; } } },
    joyBounce: { dur: 2.1, fast: 1, tick: (a) => { const b = Math.floor(a.t * 3); if (b !== a.b) { a.b = b; if (b % 2 === 0) hop(75); fx.spawn('note', mk.x + rnd(-12, 12), headTop() - 8, { vy: -16, life: 1.0, c: b % 3 }); } },
      pose: (k, p) => { const w = Math.sin(k * Math.PI * 6); p.pose = 'up'; p.armL = [-21, Math.round(-68 + w * 8)]; p.armR = [21, Math.round(-68 - w * 8)]; p.ear = w > 0 ? 1 : -1; p.eyes.mode = 'happy'; p.mouth = 'laugh'; } },
    warmPaws: { dur: 2.4, tick: (a, dt) => { if (a.t > 0.3 && a.t < 2.0) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.06) { a.fxAcc -= 0.06; fx.spawn('spark', mk.x + 14 + rnd(-4, 4), mk.y - 34, { vy: -12, life: 0.45 }); } } },
      pose: (k, p) => { const rub = Math.sin(k * Math.PI * 8); p.hx = 1; p.eyes.look = [1, 0]; p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; p.armL = [Math.round(8 + rub * 2), -36, 1]; p.armR = [Math.round(14 - rub * 2), -34, 1]; } },
    watchSky: { dur: 2.3, pose: (k, p) => {
      const lx = k < 0.3 ? -1 : k < 0.65 ? 0 : 1;
      p.hx = lx; p.eyes.look = [lx, -1]; p.ear = k > 0.4 ? 1 : 0;
      p.eyes.mode = k > 0.7 ? 'happy' : 'wide'; p.mouth = k > 0.7 ? 'smile' : 'o'; p.open = k > 0.7 ? 0 : 0.2;
    } },
    sunBask: { dur: 2.2, tick: (a, dt) => { if (a.t > 0.4 && a.t < 1.8) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.07) { a.fxAcc -= 0.07; fx.spawn('spark', mk.x + rnd(-16, 16), mk.y - rnd(24, 70), { vy: -10, life: 0.55 }); } } },
      pose: (k, p) => {
        const u = Math.sin(k * Math.PI);
        p.hy = k < 0.25 ? -1 : 1; p.ear = 1; p.eyes.mode = k < 0.16 ? 'open' : 'happy'; p.mouth = 'smile'; p.blush = 1;
        p.armL = [Math.round(-18 - u * 5), Math.round(-18 - u * 10)]; p.armR = [Math.round(18 + u * 5), Math.round(-18 - u * 10)];
      } },
    chillyShiver: { dur: 1.6, tick: (a) => { if (a.t > 0.3 && !a.puffed) { a.puffed = 1; fx.spawn('puff', mk.x + 4, headTop() + 16, { vx: 5, vy: -10, r0: 1, r1: 3, c: '#dff4ff', life: 0.65, alpha: 0.6 }); } },
      pose: (k, p) => { const sh = Math.sin(k * Math.PI * 18) * (1 - k * 0.4); p.hx = Math.round(sh * 2.5); p.legs = 'tuck'; p.armL = [-10, -32, 1]; p.armR = [10, -32, 1]; p.eyes.mode = 'closed'; p.mouth = 'wavy'; p.ear = -1; } },
    freshLaundry: { dur: 1.9, tick: (a, dt) => { if (a.t > 0.35 && a.t < 1.5) { a.fxAcc = (a.fxAcc || 0) + dt; while (a.fxAcc >= 0.05) { a.fxAcc -= 0.05; fx.spawn('spark', mk.x + rnd(-14, 14), mk.y - rnd(26, 60), { vy: -12, life: 0.55 }); } } },
      pose: (k, p) => { const w = Math.sin(k * Math.PI * 3); p.pose = 'belly'; p.armL = [-9, -30, 1]; p.armR = [9, -30, 1]; p.hx = Math.round(w * 1.5); p.eyes.mode = 'happy'; p.mouth = 'smile'; p.blush = 1; p.ear = 1; } },
    admireDecor: { dur: 1.8, tick: (a) => { if (a.t > 0.25 && !a.hopped) { a.hopped = 1; hop(70); fx.spawn('spark', mk.x + rnd(-12, 12), headTop() - 4, { vy: -14, life: 0.5 }); } },
      pose: (k, p) => {
        if (k < 0.22) { p.legs = 'tuck'; p.hy = 1; p.eyes.mode = 'wide'; p.mouth = 'o'; p.open = 0.3; return; }
        p.pose = k < 0.78 ? 'up' : 'idle'; p.hx = k < 0.45 ? -1 : k < 0.72 ? 1 : 0; p.eyes.mode = k > 0.5 ? 'happy' : 'wide'; p.mouth = k > 0.8 ? 'smile' : 'laugh'; p.ear = 1;
      } },
    wipePaws: { dur: 1.18,
      start: (a) => { a.sndT = 0.04; a.fxT = 0.08; },
      tick: (a, dt) => {
        a.sndT -= dt; if (a.sndT <= 0) { a.sndT = 0.28; AUDIO.play('rustle'); }
        a.fxT -= dt; if (a.fxT <= 0) {
          a.fxT = 0.14;
          const fxX = mk.x + rnd(-9, 9), fxY = mk.y - 3;
          if (a.wet) fx.spawn('drop', fxX, fxY, { vx: rnd(-20, 20), vy: rnd(-24, -8), g: 180, life: 0.35, floor: mk.y + 3, c: '#9cd8ff' });
          else fx.spawn('puff', fxX, fxY, { vx: rnd(-16, 16), vy: rnd(-12, -3), r0: 1, r1: 2.6, life: 0.32, c: '#dfd3c0', alpha: 0.6 });
          if (Math.random() < 0.5) fx.spawn('spark', mk.x + rnd(-10, 10), mk.y - 2, { vy: -12, life: 0.38 });
        }
      },
      pose: (k, p) => {
        const wf = Math.floor(k * 9.5) & 3;
        p.legs = (wf & 1) ? 'w1' : 'w4';
        p.wdir = (wf < 2) ? -1 : 1;
        p.hx = (wf < 2) ? -1 : 1; p.hy = 1;
        p.bob = (wf & 1) ? 1 : 0; p.ear = (wf & 1) ? 1 : -1;
        p.armL = [-18, wf < 2 ? -20 : -32];
        p.armR = [18, wf < 2 ? -32 : -20];
        p.eyes = { mode: 'happy', look: [0, 1] }; p.mouth = 'smile'; p.blush = 1;
      } },
  };
  return ACTS;
});
