'use strict';
// ===== Round 5 D: every thing in the flat does something when tapped — each in its own way, with a joke =====
// Big ones: the stove (pancakes from milk; «первый блин — комом»; one may land on his head), the washing machine under the bathroom
// sink (load → fill → wash → spin → ding; watching the drum makes him dizzy; the lost sock), windows that open (street sounds, a breeze
// with leaves, a pigeon on the zal sill, a paper plane on the balcony; he closes it when he gets cold).
// Round 6 C: the zal curtains close on a tap (an open window is shut first and the pigeon flies off) and open again.
// Small ones: zal radiator (the neighbours knock back), poster corner, star night-light, garland modes, the bed (feathers);
// hall doorbell (a parcel once a day), the drying rack (wobbles, falls), a moth at the plafond;
// Round 6 B / Round 8, the hall etagere: the Hornets, toys / figurines that hop and get a line each, the router reboots (Wi-Fi arcs), the Linux
// box shows Tux, and the robot vacuum drives a loop round the hall (he hops over it) and docks again;
// kitchen cabinet doors and drawers, a coin in the sofa, table candles, the clock (cuckoo), a gondola on the Venice mural, the cactus,
// the chair; bath faucet, heated towel rail, first-aid kit (a plaster), cat rug, a frog in the fern, angels on the ceiling, bath mat,
// sconces; balcony flamingo, hammock, flowers (sneeze), a butterfly in the flower box, the gnome, digging in Монти's soil.
// Room files draw their own live parts from GAGS.view(); GAGS draws the free-flying things (pigeon, moth, parcel, plaster, pancakes…).
const GAGS = (() => {
  const S = () => GAME.S, L = DATA.LINES;
  const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const inR = (x, y, r) => !!r && x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];
  const today = () => GAME.dayStr(new Date());
  const G = () => { const s = S(); if (!s.gags) s.gags = {}; return s.gags; };
  const sfx = (n, a) => AUDIO.play(n, a);
  const here = (r) => HOME.room === r && APP.scene === 'home';
  const spots = (r) => ROOMS.spots(r, S().home.items) || {};
  const zzz = () => S().sleeping;
  const line = (k, mood) => { const l = L[k]; if (l && !zzz()) HOME.say(pick(l), mood); }; // all his gag lines live in DATA.LINES (voiced by tools/tts.py)
  const fxs = (...a) => HOME.fx.spawn(...a);
  const ag = () => GAME.ageDef().s;
  let t = 0, last = null, nHit = 0, timers = [], force = {};
  const later = (d, fn, keep) => timers.push({ at: t + d, fn, room: typeof HOME !== 'undefined' ? HOME.room : '', keep: !!keep });

  // ---------- what the rooms draw ----------
  const V = { win: { zal: 0, balcony: 0 }, winH: { zal: 0, balcony: 0 }, gust: 0, cook: null, cab: null, drawer: null, candles: false, commodeCand: false, commodeClock: 0, commodeFan: 0, whitebox: 0, clock: -1, gondola: -1, chair: 0,
    wash: null, sinkWash: null, tap: 0, rail: 0, aid: 0, cat: 0, bsc: true, poster: 0, stars: 0, garland: 0, front: 0, rack: { a: 0, fall: 0, open: 0 }, wink: 0, ham: 0, desk: 0,
    curtain: 0, torsher: false, fig: null, router: -1, linux: -1, mask: -1, fmouse: -1, vac: { x: 126, y: 234, on: false, t: 0 },
    rad: { vib: 0, v: 0 }, bandaid: null,
    knob: { st: 'on', x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, bounces: 0, w: 0, n: 0, nT: 0, puff: 0 } }; // Round 10 #5: the radiator's right valve knob
  const anim = {}; // id → { t, dur } one-shot timelines (k = t / dur)
  const play = (id, dur) => { anim[id] = { t: 0, dur }; };
  const ak = (id) => (anim[id] ? Math.min(1, anim[id].t / anim[id].dur) : -1);
  const overshoot = (u) => { const c = Math.max(0, Math.min(1, u)), e = 1 - Math.pow(1 - c, 3); return e + Math.sin(c * Math.PI) * 0.14 * (1 - c); };

  // ================= Round 10 #5: the radiator's right knob — tapped a lot, it falls off; he puts it back (HOME trip 'knob') =================
  function knobTap() {
    const k = V.knob; if (k.st !== 'on' && k.st !== 'wobble') return;
    k.n++; k.nT = 4; k.w = 0.45; k.st = 'wobble'; V.rad.v += 18;
    if (k.n >= 7) { Object.assign(k, { st: 'fall', x: 112, y: 163, vx: 3, vy: -76, rot: 0, vrot: 15, bounces: 0, n: 0, w: 0, puff: 0.6 }); sfx('clatter'); later(0.55, () => { if (!zzz()) { HOME.face('wide', 'o', 1.3); line('g_knob'); } }); }
  }
  function knobTick(dt) {
    let rem = dt;
    while (rem > 1e-5) {
      const h = Math.min(1 / 60, rem); rem -= h;
      V.rad.v += (-420 * V.rad.vib - 18 * V.rad.v) * h;
      V.rad.vib += V.rad.v * h;
    }
    const k = V.knob;
    if (k.st === 'wobble') { k.w -= dt; if (k.w <= 0) k.st = 'on'; }
    if (k.nT > 0) { k.nT -= dt; if (k.nT <= 0) k.n = 0; }
    if (k.st === 'fall') {
      k.vy += 480 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vrot * dt;
      if (k.y >= 242) {
        k.y = 242;
        if (Math.abs(k.vy) > 48 || k.bounces < 2) {
          for (let i = 0; i < 3; i++) fxs('puff', k.x + 2 + rnd(-2, 2), 243, { vx: rnd(-16, 16), vy: rnd(-14, -4), r0: 1, r1: 2.5, c: '#e8e0d4', life: 0.45, alpha: 0.5 });
          k.vy = -Math.max(26, Math.abs(k.vy) * 0.44); k.vx *= 0.62; k.vrot *= 0.58; k.bounces++;
          if (Math.abs(k.vy) > 22) sfx('tink');
        } else { k.st = 'floor'; k.vx = 0; k.vy = 0; k.vrot = 0; k.rot = 0; }
      }
    }
    if (k.st !== 'on' && k.st !== 'wobble' && k.st !== 'fix' && here('zal') && V.curtain < 0.5) { k.puff -= dt; if (k.puff <= 0) { k.puff = 1.3; fxs('puff', 114, 161, { vx: 5, vy: -16, r0: 1, r1: 4, c: '#f4f2ee', life: 0.9 }); } } // the open spindle hisses a little
  }
  const knobPick = () => { V.knob.st = 'held'; sfx('pop'); };
  const knobFix = () => { V.knob.st = 'on'; V.knob.n = 0; V.knob.rot = 0; V.knob.vrot = 0; sfx('screw'); later(0.35, () => line('g_knobFix', 'happy')); };

  // ================= windows =================
  const WIN = {
    zal: { want: 0, _t: 0, pos: 0, vel: 0, h: 0, cold: 0, gustT: 0, sndT: 0, pigT: 0, plane: false, said: false },
    balcony: { want: 0, _t: 0, pos: 0, vel: 0, h: 0, cold: 0, gustT: 0, sndT: 0, pigT: 0, plane: false, said: false },
  };
  let pig = null; // the pigeon on the zal sill: { st: 'in' | 'sit' | 'off', t, x, y, cooT }
  function winSeason() {
    const sc = typeof SEASONS !== 'undefined' ? SEASONS.cur() : null;
    if (sc === 'newyear') return 'winter';
    if (sc === 'halloween') return 'autumn';
    if (sc === 'spring' || sc === 'summer') return sc;
    if (typeof ROOMS !== 'undefined' && ROOMS.calSeason) return ROOMS.calSeason();
    const m = new Date().getMonth();
    if (m === 11 || m === 0 || m === 1) return 'winter';
    if (m >= 2 && m <= 4) return 'spring';
    if (m >= 5 && m <= 7) return 'summer';
    return 'autumn';
  }
  function winTap(r) {
    const w = WIN[r]; w.want = w.want ? 0 : 1; sfx('window');
    if (w.want) {
      Object.assign(w, { cold: 0, gustT: 1.4, sndT: 0.5, pigT: rnd(6, 12), plane: false, said: false });
      if (here(r)) {
        const bx = r === 'zal' ? 102 : 90, by = r === 'zal' ? 92 : 76;
        for (let i = 0; i < 4; i++) fxs('puff', bx + rnd(-8, 8), by + rnd(-10, 12), { vx: rnd(-14, 14), vy: rnd(4, 16), r0: 1, r1: 3, c: '#eef8ff', life: 0.7, alpha: 0.45 });
      }
      later(0.55, () => { if (here(r) && !HOME.busy()) line('g_air', 'happy'); });
    } else if (r === 'zal' && pig && pig.st !== 'off') pigeonOff();
  }
  function winClose(r) {
    const w = WIN[r]; if (!w) return;
    if (w.want || V.win[r] > 0) {
      w.want = 0; sfx('window');
      if (r === 'zal' && pig && pig.st !== 'off') pigeonOff();
    }
  }
  function winOpen(r) {
    const w = WIN[r]; if (!w) return;
    if (!w.want) winTap(r);
  }
  function gust(r) {
    V.gust = 1; sfx('wind'); const ph = ROOMS.phase(); if (ph === 'night') return;
    const box = r === 'zal' ? [102, 84, 12, 36] : [66, 40, 50, 80];
    const ssn = winSeason();
    if (ssn === 'winter') {
      for (let i = 0; i < 6; i++) fxs('leaf', box[0] + rnd(0, box[2]), box[1] + rnd(0, box[3]), { vx: rnd(-36, 12), vy: rnd(4, 18), g: 24, wob: 4, life: rnd(2.5, 4), c: i % 2 ? '#ffffff' : '#e8f4fc', floor: rnd(238, 292) });
    } else if (ssn === 'spring') {
      const C = ['#ffb0c8', '#ffa2c0', '#ffffff', '#ffd0e0'];
      for (let i = 0; i < 4; i++) fxs('leaf', box[0] + rnd(0, box[2]), box[1] + rnd(0, box[3]), { vx: rnd(-30, 16), vy: rnd(-4, 14), g: 14, wob: 6, life: rnd(3, 4.5), c: pick(C), floor: rnd(238, 292) });
    } else {
      const C = ssn === 'autumn' ? ['#e8702a', '#e8b030', '#c8401a', '#9ad06a'] : ['#6cbf4a', '#8ad05a', '#a0df70'];
      for (let i = 0; i < 3; i++) fxs('leaf', box[0] + rnd(0, box[2]), box[1] + rnd(0, box[3]), { vx: rnd(-34, 16), vy: rnd(-6, 12), g: 16, wob: 5, life: rnd(3, 4.2), c: pick(C), floor: rnd(238, 292) });
    }
  }
  function pigeonIn() { pig = { st: 'in', t: 0, x: 112, y: 96, cooT: 1.2 }; sfx('flap'); later(0.8, () => { if (here('zal')) line('g_pigeon'); }); }
  function pigeonOff() { if (!pig) return; pig.st = 'off'; pig.t = 0; sfx('flap'); for (let i = 0; i < 3; i++) fxs('crumb', pig.x + rnd(-3, 3), pig.y - 4, { c: '#c8ccd4', vx: rnd(-20, 20), vy: rnd(-30, -5), g: 60, life: 1.1, wob: 6 }); }
  function winTick(dt) {
    for (const r of ['zal', 'balcony']) {
      const w = WIN[r];
      w.h = w.want ? Math.min(1, w.h + dt / 0.14) : (w.pos < 0.06 ? Math.max(0, w.h - dt / 0.16) : w.h);
      const target = w.want ? (w.h >= 0.45 ? 1 : 0) : 0;
      const kSp = w.want ? 72 : 86, cSp = w.want ? 13.5 : 15.5;
      let remW = dt;
      while (remW > 1e-5) {
        const hw = Math.min(1 / 60, remW); remW -= hw;
        w.vel += ((target - w.pos) * kSp - w.vel * cSp) * hw;
        w.pos += w.vel * hw;
      }
      if (!w.want && w.pos < 0) { w.pos = 0; if (w.vel < -0.6) w.vel = -w.vel * 0.22; else w.vel = 0; }
      w._t = Math.max(0, Math.min(1, w.pos));
      V.win[r] = w._t;
      V.winH[r] = w.h;
      if (!w.want) continue; w.cold += dt;
      if (here(r) && V.win[r] >= 1) {
        w.sndT -= dt; if (w.sndT <= 0) { w.sndT = 3.1; sfx('street', r); }
        w.gustT -= dt; if (w.gustT <= 0) { w.gustT = rnd(4.5, 8); gust(r); }
        if (r === 'zal' && !pig) { w.pigT -= dt; if (w.pigT <= 0 || force.pigeon) { force.pigeon = false; pigeonIn(); } }
        if (r === 'balcony' && !w.plane && w.cold > 6) { w.plane = true; planeIn(); }
      }
      const ssn = winSeason();
      if (ssn !== 'winter') continue; // only winter cold breeze triggers window closing
      const coldMax = 2.5;
      if (w.cold >= coldMax && !w.said) {
        w.said = true;
        if (here(r) && !zzz()) {
          HOME.face('closed', 'wavy', 2.0);
          HOME.act('shrug');
          try {
            const ht = HOME.headTop ? HOME.headTop() : 200;
            fxs('puff', HOME.mk.x, ht + 22, { vx: rnd(-4, 4), vy: -12, r0: 1.5, r1: 6, c: '#e8f4fc', life: 1.0 });
          } catch (e) {}

          let friendInRoom = null;
          try {
            if (typeof FRIENDS !== 'undefined' && FRIENDS._F) {
              const friends = FRIENDS._F;
              for (const fid in friends) {
                if (friends[fid].room === r && friends[fid].mode !== 'leave') {
                  friendInRoom = friends[fid];
                  break;
                }
              }
            }
          } catch (e) {}

          if (friendInRoom) {
            friendInRoom.pose = 'talk';
            friendInRoom.poseUntil = t + 2.0;
            const frLines = {
              monty: ['Брр! Ну и сквозняк…', 'Бу-бу… прохладно старику стало…', 'Бу-бу… зябко! Закрыть бы окошко…'],
              pusya: ['Мяу… прохладно, лапки мёрзнут…', 'Брр… дует же!'],
              zhuk: ['Ж-ж-холодно…', 'Брр! Мороз!'],
              mosq: ['З-з-з… крылышки мерзнут!', 'З-з… сквозняк!']
            };
            const fLine = pick(frLines[friendInRoom.id] || ['Брр! Холодно…']);
            if (typeof FRIENDS !== 'undefined' && FRIENDS.say) FRIENDS.say(friendInRoom.id, fLine);
            else {
              const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
              UI.fbubble(fLine, friendInRoom.x, (friendInRoom.headY || (friendInRoom.y - 30)) + ty - 3 - ((typeof HOME !== 'undefined' && HOME.camY) || 0), 2200);
              const fSnd = { monty: 'mumble', pusya: 'mew', zhuk: 'chirr', mosq: 'buzz' };
              sfx(fSnd[friendInRoom.id] || 'pop');
            }
          }

          // Monkey always closes the window herself!
          line('g_cold');
          later(friendInRoom ? 1.0 : 0.6, () => {
            if (w.want) {
              if (typeof HOME !== 'undefined' && HOME.closeWindow && (r === 'balcony' || r === 'zal')) {
                const ok = HOME.closeWindow(r);
                if (!ok && w.want) winClose(r);
              } else if (w.want) {
                winClose(r);
              }
            }
          });
        } else {
          w.want = 0;
          if (r === 'zal' && pig) pig = null;
        }
      }
    }
    V.gust = Math.max(0, V.gust - dt * 0.6);
    if (pig) {
      pig.t += dt;
      if (pig.st === 'in') { const k = Math.min(1, pig.t / 0.7); pig.x = 112 - 6 * k; pig.y = 96 + 31 * k - Math.sin(k * Math.PI) * 6; if (k >= 1) { pig.st = 'sit'; pig.t = 0; } }
      else if (pig.st === 'sit') { pig.cooT -= dt; if (pig.cooT <= 0) { pig.cooT = rnd(2.2, 4); if (here('zal')) sfx('coo'); } }
      else {
        if (!pig.feath) {
          pig.feath = true;
          for (let k = 0; k < 3; k++) fxs('crumb', pig.x + rnd(-4, 4), pig.y - 3, { c: k % 2 ? '#b8bec8' : '#e6ecf4', vx: rnd(-14, 14), vy: rnd(-28, -10), g: 45, life: 1.1 });
        }
        const k = Math.min(1, pig.t / 0.8);
        pig.x += dt * (22 + 54 * k);
        pig.y -= dt * (34 + 92 * k);
        if (k >= 1) pig = null;
      }
    }
  }
  function drawPigeon(c, P) {
    const p = pig; if (!p) return; const x = Math.round(p.x), y = Math.round(p.y), fly = p.st !== 'sit';
    const peck = !fly && p.cooT < 0.65 ? Math.round(Math.sin(((0.65 - p.cooT) / 0.65) * Math.PI * 2) * 1.2) : 0;
    const bob = !fly ? Math.max(0, peck) : Math.round(Math.sin(t * 9) * 0.8);
    if (p.st === 'off') c.globalAlpha = Math.max(0, 1 - p.t / 0.8);
    P.r(x - 4, y - 5, 8, 4, '#9aa0aa'); P.r(x - 3, y - 6, 6, 1, '#aab0ba'); P.r(x + 3, y - 5, 2, 2, '#7a808a');
    P.r(x - 5, y - 8 + bob, 3, 3, '#8a909a'); P.p(x - 6, y - 7 + bob, '#e0a060'); P.p(x - 5, y - 8 + bob, '#ffb040');
    P.p(x - 3, y - 6, '#5aa088'); P.p(x - 2, y - 5, '#8a5aa0');
    if (fly) {
      const wf = Math.sin(t * 22);
      const wy = wf > 0.35 ? -9 : wf < -0.35 ? -5 : -7;
      P.r(x - 2, y + wy, 5, 2, '#b8bec8');
      if (wf > 0.35) P.r(x - 1, y + wy - 1, 3, 1, '#dce2ec');
    } else {
      P.r(x - 2, y - 5, 4, 2, '#b0b6c0'); P.p(x - 1, y - 4, '#5a606a'); P.p(x + 1, y - 4, '#5a606a');
      P.p(x - 2, y - 1, '#e07a7a'); P.p(x + 1, y - 1, '#e07a7a');
    }
    c.globalAlpha = 1;
  }
  function planeIn() { // a paper plane glides in through the open balcony sash and lands on the floor
    sfx('whoosh'); later(0.4, () => { if (here('balcony')) line('g_plane', 'happy'); });
    fxs('fn', 96, 58, { life: 5.5, vx: -24, vy: 26, drag: 0.15, floor: 288, fn: (c, P, p, x, y) => { const on = p.y >= 287; P.r(x - 4, y, 9, 1, '#ffffff'); P.r(x - 3, y - 1, 6, 1, '#e8eef4'); P.p(x + 5, y, '#d8dee6'); P.p(x - 2, y + 1, '#c8ced6'); if (!on) { P.p(x + 1, y - 2, '#f4f8fc'); } } });
  }

  // ================= the stove: pancakes =================
  let cook = null;
  const CP = { heat: 0.9, pour: 0.6, fry: 1.3, flip: 0.75, head: 2.4, fry2: 0.9, toss: 0.7, done: 1.1 };
  function stoveTap() {
    if (cook) { line('g_busyCook'); return; }
    if (HOME.trip && HOME.trip.kind === 'stove') return;
    if (zzz()) return;
    if (!(S().inv.milk > 0)) { sfx('nope'); HOME.act('shrug'); line('g_noMilk'); UI.toast('Для блинчиков нужно молочко — купи его в холодильнике', UI.F('milk')); return; }
    HOME.tripStart('stove');
  }
  function cookGo() { // he is at the stove (the walk-to trip waits while we cook)
    const s = S(); if (!(s.inv.milk > 0) || cook) return; s.inv.milk--; if (!s.inv.milk) delete s.inv.milk; GAME.emit('inv');
    const g = G(), d = today(), burnt = g.blin !== d; g.blin = d; GAME.save();
    cook = { ph: 'heat', t: 0, n: 0, burnt, head: false, spread: 0, done: 0, glow: 0, lump: false, smokeT: 0, first: true, spentMilk: true };
    sfx('hob'); line('g_cook', 'happy');
  }
  function cookPh(c, ph) { c.ph = ph; c.t = 0; }
  function pancakeDone(c) {
    const s = S(); c.n++; s.inv.pancake = (s.inv.pancake || 0) + 1; s.stats.pancakes = (s.stats.pancakes || 0) + 1; GAME.emit('inv');
    const pn = panXY(), ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; fxs('img', pn[0], pn[1] - 5, { img: ART.food('pancake'), vx: rnd(10, 30), vy: -90, g: 120, life: 0.9 }); UI.float(pn[0] + 8, pn[1] + ty - 21 - HOME.camY, '+1', UI.F('pancake')); sfx('pop');
    if (c.n >= 2) cookPh(c, 'done'); else { cookPh(c, 'pour'); c.spread = 0; c.done = 0; c.head = false; sfx('fry'); }
  }
  const panXY = () => { const p = (spots('kitchen') || {}).pan || [94, 152, 20, 12]; return [p[0] + 10, p[1] + 3]; }; // Round 14b #9: from the kitchen's spots (the unit is lower now)
  function cookTick(dt) {
    const c = cook; if (!c) return; c.t += dt; const k = Math.min(1, c.t / CP[c.ph]);
    c.glow = c.ph === 'done' ? Math.max(0, 1 - k * 1.4) : Math.min(1, c.glow + dt / 0.7);
    if (c.burnt && (c.ph === 'fry' || c.ph === 'flip' || c.ph === 'toss') && c.done > 0.35) { c.smokeT -= dt; if (c.smokeT <= 0) { c.smokeT = 0.16; fxs('puff', panXY()[0] + rnd(-4, 4), panXY()[1] - 3, { c: '#6a6468', r0: 1.5, r1: 6, vy: -16, vx: rnd(-4, 4), life: 1.3, alpha: 0.55 }); } }
    else if ((c.ph === 'fry' || c.ph === 'fry2') && Math.random() < dt * 3) fxs('puff', panXY()[0] + rnd(-4, 4), panXY()[1] - 3, { c: '#ffffff', r0: 1, r1: 4, vy: -14, life: 0.9, alpha: 0.35 });
    if (c.ph === 'heat' && k >= 1) { cookPh(c, 'pour'); sfx('fry'); HOME.squish(1.05, 0.96); }
    else if (c.ph === 'pour') { c.spread = k * k * (3 - 2 * k); if (k >= 1) cookPh(c, 'fry'); }
    else if (c.ph === 'fry') { c.done = (c.burnt ? 1 : 0.5) * k; if (k >= 1) { cookPh(c, 'flip'); sfx('flip'); HOME.squish(0.91, 1.11); HOME.lookAt(panXY()[0], panXY()[1] - 18, 0.7); c.head = !c.burnt && (force.head || (!c.first && Math.random() < 0.18)); force.head = false; c.first = false; } }
    else if (c.ph === 'flip') { if (k >= 1) {
      if (c.burnt) { c.lump = true; sfx('fail'); line('g_burnt'); HOME.face('closed', 'wavy', 1.2); HOME.squish(1.09, 0.92); cookPh(c, 'toss'); }
      else if (c.head) { sfx('splat'); line('g_head'); HOME.squish(1.13, 0.88); HOME.act('wow'); if (GAME.soilCloth && S().wear && S().wear.hat) GAME.soilCloth(S().wear.hat, 18); cookPh(c, 'head'); }
      else { sfx('pop'); HOME.squish(1.05, 0.96); cookPh(c, 'fry2'); sfx('fry'); }
    } }
    else if (c.ph === 'head') { if (k >= 1) pancakeDone(c); }
    else if (c.ph === 'fry2') { c.done = 0.5 + 0.5 * k; if (k >= 1) pancakeDone(c); }
    else if (c.ph === 'toss') { if (k >= 1) { c.burnt = false; c.lump = false; c.spread = 0; c.done = 0; cookPh(c, 'pour'); sfx('fry'); } }
    else if (c.ph === 'done') { if (k >= 1) cookEnd(true); }
  }
  function cookEnd(ok) {
    if (!cook) return; const c = cook; cook = null; AUDIO.stop('fry');
    if (ok) { sfx('switch'); line('g_pancakes', 'happy'); GAME.stat('fun', 4); GAME.care(2, 'cook'); GAME.addXP(2); GAME.checkAch(); GAME.save(); }
    else if (c.spentMilk && c.n === 0) { const s = S(); s.inv.milk = (s.inv.milk || 0) + 1; GAME.emit('inv'); GAME.save(); }
  }
  function cookView() {
    const c = cook; if (!c) return null; const k = Math.min(1, c.t / CP[c.ph]);
    return { ph: c.ph, k, glow: c.glow, spread: c.ph === 'heat' ? 0 : c.spread, done: c.done, burnt: c.burnt, lump: c.lump, inPan: c.ph !== 'heat' && c.ph !== 'flip' && c.ph !== 'head' && c.ph !== 'done' && !(c.ph === 'toss' && k > 0.15) };
  }
  function pcol(done, burnt) { // batter → golden → (burnt) dark
    if (burnt && done > 0.6) return ['#3a2418', '#5a3a26']; if (burnt && done > 0.3) return ['#8a5a30', '#a8703a'];
    return done < 0.15 ? ['#f2e2a8', '#fff2c8'] : done < 0.4 ? ['#ecc878', '#f8e0a0'] : ['#d89a48', '#f0c070'];
  }
  function drawPancakeFly(c, P) { // the flip (over the pan, or onto his head) and the burnt lump being tossed
    const cv = cookView(); if (!cv) return; const mk = HOME.mk, s = ag();
    const pan = panXY(), hx = mk.x, hy = HOME.headTop() + 3;
    if (cv.ph === 'flip') {
      const k = cv.k, head = cook.head, x = head ? pan[0] + (hx - pan[0]) * k : pan[0], top = head ? Math.min(pan[1], hy) - 34 : pan[1] - 32;
      const y = head ? (1 - k) * (1 - k) * pan[1] + 2 * (1 - k) * k * top + k * k * hy : pan[1] - Math.sin(k * Math.PI) * 32;
      const spin = k * Math.PI * 3.0, ry = Math.max(0.7, Math.abs(Math.cos(spin)) * 2.8), rx = 5.5 + (1 - Math.abs(Math.cos(spin))) * 0.8;
      const col = cv.burnt ? pcol(1, true) : pcol(0.5, false);
      // golden smear arc behind the tumbling pancake
      if (k > 0.08 && k < 0.92) {
        c.globalAlpha = 0.35;
        const kp = Math.max(0, k - 0.1), xp = head ? pan[0] + (hx - pan[0]) * kp : pan[0];
        const yp = head ? (1 - kp) * (1 - kp) * pan[1] + 2 * (1 - kp) * kp * top + kp * kp * hy : pan[1] - Math.sin(kp * Math.PI) * 32;
        P.ell(Math.round(xp), Math.round(yp), 3.6, 1.4, '#fff2c4');
        c.globalAlpha = 1;
      }
      P.ell(Math.round(x), Math.round(y), rx, ry, col[0]);
      if (ry > 1.2) P.r(Math.round(x) - 3, Math.round(y - ry * 0.4), 6, 1, col[1]);
      else P.r(Math.round(x) - 4, Math.round(y), 8, 1, col[1]);
    } else if (cv.ph === 'head') {
      const w = Math.round(9 * Math.max(0.7, s)), x = Math.round(hx), y = Math.round(hy), col = pcol(0.5, false);
      const drip = Math.min(4, Math.round(cv.k * 6));
      P.ell(x, y, w, 2.2, col[0]); P.r(x - w + 2, y - 1, w * 2 - 4, 1, col[1]);
      P.r(x - w, y + 1, 1, 2 + Math.floor(drip * 0.7), col[0]); P.r(x + w - 1, y + 1, 1, 2 + drip, col[0]);
      P.r(x - 1, y - 2, 3, 2, '#ffe478'); P.p(x, y - 2, '#fff8c8'); // curling butter pat
      P.p(x - 3, y, '#c88838'); P.p(x + 4, y - 1, '#c88838');
    } else if (cv.ph === 'toss' && cv.k > 0.15) { const k = (cv.k - 0.15) / 0.85, x = pan[0] - k * 60, y = pan[1] - Math.sin(k * Math.PI) * 20 + k * 40; P.ell(Math.round(x), Math.round(y), 3, 2, '#2a1a12'); P.p(Math.round(x) - 1, Math.round(y) - 1, '#5a3a26'); }
  }

  // ================= the washing machine & sink laundry =================
  let wash = null, sinkWash = null;
  const WP = { load: 2.2, fill: 1.4, wash: 4.8, spin: 3.0, done: 1.6 };
  const SWP = { wash: 3.4, rinse: 1.2, done: 0.4 };
  const WCOL_DEF = [['#c94f6b', '#8f2f48'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12'], ['#e9e2d6', '#c4baa8']];
  const WSHAPE_DEF = ['shirt', 'pants', 'sock', 'shirt'];
  const CLOTH_COL = {
    tshirt: ['#d8453f', '#9a2a26'], tank: ['#e9e6e0', '#b8b3aa'], hoodie: ['#4f9a4a', '#316a2e'], sailor: ['#e9e6e0', '#2f4a8a'],
    hawaii: ['#2aa5a0', '#186a66'], tux: ['#3a3540', '#1e1a22'], foncor_hoodie: ['#3a3540', '#3fb6ff'], cyber_jacket: ['#3a3540', '#00b4c8'],
    kimono: ['#8f3446', '#5a1e2a'], leather: ['#4b3129', '#2b1a14'], royal_robe: ['#521888', '#f0c43a'],
    sweats: ['#2d3550', '#1b2032'], shorts: ['#4d78b5', '#2d4e7d'], cargo: ['#d9c78e', '#9c8a56'], royal_pants: ['#521888', '#330d58'],
    slippers: ['#8f3446', '#5a1e2a'], sneakers: ['#e9e6e0', '#d8453f'], keds: ['#3e6fd2', '#234796'], cyber_boots: ['#3a3540', '#00f0ff'], golden_boots: ['#e8b830', '#a87d14'],
    headband: ['#d8453f', '#9a2a26'], cap: ['#d8453f', '#ffe14d'], bonnet: ['#a6cdf2', '#6fa2d4'], panama: ['#d9c78e', '#2f4a8a'],
    ushanka: ['#7a5236', '#d9c7a8'], propeller: ['#f0c43a', '#3fb6ff'], party_hat: ['#e98aa8', '#f0c43a'], headphones: ['#3a3540', '#d8453f'],
    beret: ['#3a3540', '#1e1a22'], fedora: ['#6b5847', '#3a2d22'], cowboy: ['#a86f3c', '#5c3418'], tophat: ['#3a3540', '#c23a3a'],
    sombrero: ['#d9c78e', '#d8453f'], viking: ['#707886', '#e8b830'], crown: ['#e8b830', '#9c6a0c'], halo: ['#e8b830', '#fff6c8'], bday_hat: ['#f0c43a', '#7ed4cf'],
    scarf: ['#d8453f', '#9a2a26'], bib: ['#e9e6e0', '#a6cdf2'], bowtie: ['#d8453f', '#8f2422'], tie: ['#d8453f', '#2f4a8a'],
    medal: ['#e8b830', '#3b6fd8'], chain: ['#e8b830', '#c98f12'], diamond_chain: ['#5cb6e8', '#00a8cc'], cape: ['#c8283a', '#7e1a2c'],
    round: ['#b8862a', '#7a5614'], sun: ['#3a3540', '#16121a'], aviator: ['#e8b830', '#304858'], pixel: ['#3a3540', '#16121a'], monocle: ['#e8b830', '#8f6614'], cyber_visor: ['#00f0ff', '#00a8cc'],
  };
  function clothShape(id) {
    if (/^(shorts|sweats|cargo|royal_pants)$/.test(id)) return 'pants';
    if (/^(slippers|sneakers|keds|cyber_boots|golden_boots)$/.test(id)) return 'sock';
    return 'shirt';
  }
  function washItems(dirty) {
    const cols = [], shapes = [];
    const pushId = (id) => { if (cols.length < 4 && CLOTH_COL[id]) { cols.push(CLOTH_COL[id]); shapes.push(clothShape(id)); } };
    for (const id of dirty || []) pushId(id);
    for (const id of Object.values(S().wear || {})) if (id) pushId(id);
    for (let i = 0; cols.length < 4; i++) { cols.push(WCOL_DEF[i % WCOL_DEF.length]); shapes.push(WSHAPE_DEF[i % WSHAPE_DEF.length]); }
    return { cols, shapes };
  }
  function washTap() {
    const ln = GAME.laundryInfo ? GAME.laundryInfo() : { st: 'idle' };
    if (ln.st === 'wash' && ln.mode === 'washer') {
      sfx('boop');
      if (HOME.react) HOME.react(158, 204, 'cozy');
      UI.toast(`Стирка в машинке · осталось ${ln.leftMin} мин`, UI.I('clean'));
      line('g_washOpen');
      return;
    }
    if (ln.st === 'washReady' && ln.mode === 'washer') {
      if ((HOME.trip && HOME.trip.kind !== 'walk' && HOME.trip.ph !== 'back') || (HOME.showerOn && HOME.showerOn())) { sfx('boop'); return; }
      const done = () => {
        if (!GAME.collectWetLaundry || !GAME.collectWetLaundry()) return;
        sfx('washDone');
        for (let i = 0; i < 6; i++) fxs('spark', 158 + rnd(-12, 12), 202 + rnd(-10, 6), { life: 0.7 });
        UI.toast('Мокрые вещи готовы! Повесь их на сушилку в Прихожей', UI.I('clean'), 'gold', 4200);
        if (HOME.react) HOME.react(158, 204, 'happy');
        line('g_clean', 'happy');
      };
      if (!zzz() && HOME.tripStart) HOME.tripStart('washCollect', done, true);
      else done();
      return;
    }
    if (ln.st === 'wet' || ln.st === 'drying' || ln.st === 'dryReady') {
      sfx('boop');
      if (HOME.react) HOME.react(158, 204, 'cozy');
      const msg = ln.st === 'wet' ? 'Мокрые вещи ждут сушилку в Прихожей!' : ln.st === 'drying' ? `Бельё сушится в Прихожей · осталось ${ln.leftMin} мин` : 'Бельё уже высохло на сушилке в Прихожей!';
      UI.toast(msg, UI.I('clean'));
      return;
    }
    if (wash) { if (wash.ph === 'done') return; sfx('boop'); HOME.face('wide', 'o', 0.8); line('g_washOpen'); return; }
    if ((HOME.trip && HOME.trip.kind !== 'walk' && HOME.trip.ph !== 'back') || (HOME.showerOn && HOME.showerOn())) { sfx('boop'); return; }
    const dirty = GAME.dirtyClothes ? GAME.dirtyClothes() : [], { cols, shapes } = washItems(dirty);
    wash = { ph: 'load', t: 0, a: 0, dir: 1, dx: 0, walk: 0, dizzy: false, dirty, cols, shapes, thrown: 0, inCount: 0, ready: false, readyT: 0, closeT: null, throwAt: -9 };
    sfx('click'); line('g_wash', 'happy');
    if (S().cheeps && S().cheeps.clothBooger && HOME.onBoogerCleaned) later(0.45, () => HOME.onBoogerCleaned());
    if (!zzz() && HOME.tripStart) HOME.tripStart('wash', null, true);
  }
  function washTick(dt) {
    const w = wash; if (!w) return; w.t += dt; const k = Math.min(1, w.t / WP[w.ph]), inB = here('bath'), next = (ph) => { w.ph = ph; w.t = 0; return ph; };
    if (w.ph === 'load') {
      const tr = HOME.trip;
      const arrived = !inB || !tr || tr.kind !== 'wash' || tr.ph === 'do' || w.t >= 0.65;
      if (!w.ready && arrived && w.t >= 0.14) { w.ready = true; w.readyT = w.t; }
      if (w.ready && w.thrown < 4 && w.t >= w.readyT + w.thrown * 0.25) {
        const i = w.thrown++, [c, d] = w.cols[i % w.cols.length], shape = w.shapes[i % w.shapes.length];
        w.throwAt = t;
        if (inB) {
          const mk = HOME.mk, s = ag(), x0 = mk.x + 18 * s, y0 = mk.y - 54 * s, T = 0.34, tx = 158 + rnd(-2, 2), ty = 204 + rnd(-2, 2);
          fxs('cloth', x0, y0, { c, d, shape, vx: (tx - x0) / T, vy: (ty - y0 - 0.5 * 320 * T * T) / T, g: 320, life: T });
          if (!zzz() && mk.jy >= 0) HOME.hop(42);
          sfx('whoosh');
          later(T, () => {
            if (wash !== w) return;
            w.inCount = Math.min(4, (w.inCount || 0) + 1);
            if (here('bath')) { sfx('pop'); fxs('puff', 158 + rnd(-3, 3), 205, { c: '#f2f0e8', r0: 1, r1: 3.5, life: 0.35, alpha: 0.65 }); }
            if (w.inCount >= 4 && w.closeT === null) w.closeT = w.t;
          });
        } else {
          w.inCount = Math.min(4, (w.inCount || 0) + 1);
          if (w.inCount >= 4 && w.closeT === null) w.closeT = w.t;
        }
      }
      if ((w.closeT !== null && w.t >= w.closeT + 0.24) || k >= 1) {
        w.inCount = 4;
        if (GAME.startLaundry && GAME.startLaundry('washer', w.cols, w.shapes, !!(w.dirty && w.dirty.length))) {
          wash = null;
          if (inB) { sfx('thunk'); sfx('fill'); UI.toast('Стирка запущена! Готово через 10 мин', UI.I('clean'), 'gold'); }
          return;
        }
        next('fill'); if (inB) { sfx('thunk'); sfx('fill'); }
      }
    }
    else if (w.ph === 'fill') { if (k >= 1) { next('wash'); if (inB) sfx('wash'); } }
    else if (w.ph === 'wash') {
      const rev = Math.sin(w.t * 1.9);
      w.a += dt * 3.0 * rev;
      const r4 = Math.floor(t * 14) & 3;
      w.dx = Math.abs(rev) > 0.55 ? (r4 === 0 ? 1 : r4 === 2 ? -1 : 0) : 0;
      if (inB && Math.random() < dt * 2.4) fxs('bubble', 158 + rnd(-8, 8), 186, { r: Math.floor(rnd(0, 2)), vy: rnd(-20, -10), vx: rnd(-6, 6), wob: 4, life: 1.1 });
      if (inB) HOME.lookAt(158, 204, 0.3);
      if (!w.dizzy && w.t > 2 && inB && !zzz() && !HOME.trip) { w.dizzy = true; HOME.mk.dizzy = 2.4; sfx('whoosh'); later(0.25, () => line('g_dizzyWash')); }
      if (k >= 1) { next('spin'); if (inB) sfx('spin'); }
    } else if (w.ph === 'spin') {
      if (k < 0.18) {
        w.a += dt * (4 + 20 * (k / 0.18));
        w.dx = (Math.floor(t * 18) & 3) === 0 ? 1 : 0;
      } else if (k < 0.78) {
        w.a += dt * 38;
        w.dx = (Math.floor(t * 42) & 1) ? 1 : -1;
        w.walk = -Math.min(2, Math.floor((k - 0.18) * 4));
      } else if (k < 0.94) {
        const bk = 1 - (k - 0.78) / 0.16, r4 = Math.floor(t * 24) & 3;
        w.a += dt * (8 + 30 * bk);
        w.dx = r4 === 0 ? 1 : r4 === 2 ? -1 : 0;
      } else {
        w.a += dt * 3;
        w.dx = 0;
      }
      if (inB && Math.random() < dt * 5) fxs('bubble', 158 + rnd(-10, 10), 190, { r: Math.floor(rnd(0, 3)), vy: rnd(-26, -12), vx: rnd(-8, 8), wob: 4, life: 1.4 });
      if (k >= 1) { next('done'); w.dx = 0; washDone(inB); }
    } else if (w.ph === 'done') { w.dx = k < 0.35 ? ((Math.floor(k * 20) & 1) ? 1 : -1) : 0; w.walk = Math.round(w.walk * (1 - k)); if (k >= 1) { wash = null; if (inB) sfx('thunk'); } }
  }
  function washDone(inB) {
    const s = S(), hadDirty = !!(wash && wash.dirty && wash.dirty.length);
    if (hadDirty && GAME.washClothes) { GAME.washClothes(); GAME.stat('fun', 4); GAME.stat('clean', 6); GAME.care(3, 'wash'); GAME.addXP(3); }
    else { GAME.stat('fun', 3); GAME.care(1, 'wash'); }
    s.stats.washes = (s.stats.washes || 0) + 1; GAME.checkAch(); GAME.save();
    if (!inB) {
      if (hadDirty) UI.toast('Вещи постираны в машинке!', UI.I('clean'), 'gold');
      return;
    }
    sfx('washDone');
    if (hadDirty) {
      for (let i = 0; i < 6; i++) fxs('spark', HOME.mk.x + rnd(-20, 20), HOME.mk.y - rnd(20, 85), { life: rnd(0.5, 0.9) });
      UI.toast('Вещи постираны в машинке!', UI.I('clean'), 'gold');
    }
    later(0.5, () => { const lost = !hadDirty && (Math.random() < 0.35 || force.sock); force.sock = false; fxs('cloth', 150, 206, { c: '#ffffff', d: '#c8c8d0', shape: 'sock', vx: -50, vy: -70, g: 300, life: 3.2, floor: 262 }); later(0.5, () => { if (lost) { line('g_sock'); HOME.act('look'); } else line('g_clean', 'happy'); }); });
  }
  function washView() { const w = wash; if (!w) return null; const k = Math.min(1, w.t / WP[w.ph]); return { ph: w.ph, k, a: w.a, dx: w.dx + w.walk, cols: w.cols, inCount: w.inCount || 0, water: w.ph === 'fill' ? 0.55 * k : w.ph === 'wash' ? 0.55 : w.ph === 'spin' ? 0.55 * (1 - Math.min(1, k * 2)) : 0, door: w.ph === 'load' ? (w.t < 0.18 ? w.t / 0.18 : w.closeT !== null ? Math.max(0, 1 - Math.max(0, (w.t - w.closeT) / 0.22)) : 1) : w.ph === 'done' ? Math.min(1, k * 3) : 0 }; }

  function sinkTap(sp, it) {
    const ln = GAME.laundryInfo ? GAME.laundryInfo() : { st: 'idle' };
    if (ln.st === 'sink') {
      sfx('boop');
      if (HOME.react) HOME.react(156, 168, 'cozy');
      UI.toast(`Вещи замочены в раковине · осталось ${ln.leftMin} мин`, UI.I('clean'));
      line('g_sinkWashBusy');
      return;
    }
    if (ln.st === 'washReady' && ln.mode === 'sink') {
      const done = () => {
        if (!GAME.collectWetLaundry || !GAME.collectWetLaundry()) return;
        sfx('washDone');
        for (let i = 0; i < 6; i++) fxs('spark', 154 + rnd(-12, 12), 166 + rnd(-8, 6), { life: 0.7 });
        UI.toast('Мокрые вещи готовы! Повесь их на сушилку в Прихожей', UI.I('clean'), 'gold', 4200);
        if (HOME.react) HOME.react(156, 168, 'happy');
        line('g_sinkDone', 'happy');
      };
      if (!zzz() && HOME.tripStart) HOME.tripStart('sinkCollect', done, true);
      else done();
      return;
    }
    if (!it.washer && sinkWash) { sfx('boop'); line('g_sinkWashBusy'); return; }
    if (HOME.trip && HOME.trip.kind === 'sink' && (HOME.trip.ph !== 'back' || HOME.trip.t < ((HOME.trip.D && HOME.trip.D.lead) || 0.4))) { sfx('boop'); return; }
    const dirty = !it.washer && ln.st === 'idle' && GAME.dirtyClothes ? GAME.dirtyClothes() : [];
    if (dirty.length > 0) {
      const { cols, shapes } = washItems(dirty);
      sinkWash = { ph: 'wait', t: 0, sudsT: 0, scrubT: 0, thrown: 0, dirty, cols, shapes };
      if (!zzz() && HOME.tripStart) HOME.tripStart('sink', 'wash', true);
      else sinkTurnOn('wash');
      if (S().cheeps && S().cheeps.clothBooger && HOME.onBoogerCleaned) later(0.45, () => HOME.onBoogerCleaned());
      else later(0.25, () => line('g_sinkWash', 'happy'));
      return;
    }
    if (!zzz() && HOME.tripStart) HOME.tripStart('sink', 'paws', true);
    else { play('tap', 3.4); sfx('faucet'); GAME.stat('clean', 1); }
    later(0.3, () => line('g_paws', 'happy'));
  }
  function sinkTurnOn(mode) {
    if (!here('bath')) return;
    sfx('switch'); sfx('faucet');
    if (mode === 'wash') {
      if (sinkWash && sinkWash.ph === 'wait') { sinkWash.ph = 'wash'; sinkWash.t = 0; }
      play('tap', SWP.wash + SWP.rinse + 0.25);
    } else {
      play('tap', 2.4);
      GAME.stat('clean', 1);
    }
  }
  function sinkWashTick(dt) {
    const sw = sinkWash; if (!sw) return; sw.t += dt;
    if (sw.ph === 'wait') { if (sw.t > 8) sinkWash = null; return; }
    const k = Math.min(1, sw.t / SWP[sw.ph]), inB = here('bath');
    if (sw.ph === 'wash') {
      if (inB && sw.thrown < 3 && sw.t >= 0.08 + sw.thrown * 0.16) {
        const i = sw.thrown++, [c, d] = sw.cols[i % sw.cols.length], shape = sw.shapes[i % sw.shapes.length];
        const mk = HOME.mk, s = ag(), x0 = mk.x, y0 = mk.y - 36 * s, T = 0.24, tx = 152 + rnd(-4, 4), ty = 168;
        fxs('cloth', x0, y0, { c, d, shape, vx: (tx - x0) / T, vy: (ty - y0 - 0.5 * 260 * T * T) / T, g: 260, life: T });
      }
      sw.sudsT -= dt; sw.scrubT -= dt;
      if (inB && sw.sudsT <= 0) { sw.sudsT = 0.2; fxs('bubble', 154 + rnd(-11, 11), 165, { r: Math.floor(rnd(0, 3)), vy: rnd(-20, -10), vx: rnd(-7, 7), wob: 4, life: 1.0 }); fxs('drop', 153 + rnd(-6, 6), 166, { vx: rnd(-10, 10), vy: rnd(-18, -8), g: 220, life: 0.38, c: '#c8ecff' }); }
      if (inB && sw.scrubT <= 0) { sw.scrubT = 0.55; sfx('scrub'); HOME.squish(1.04, 0.97, -0.025); }
      if (k >= 1) {
        if (GAME.startLaundry && GAME.startLaundry('sink', sw.cols, sw.shapes, true)) {
          sinkWash = null;
          if (inB) UI.toast('Вещи замочены в раковине · готово через 30 мин', UI.I('clean'), 'gold', 4200);
          return;
        }
        sw.ph = 'rinse'; sw.t = 0; if (inB) sfx('splash');
      }
    } else if (sw.ph === 'rinse') {
      if (inB && Math.random() < dt * 8) fxs('drop', 153 + rnd(-6, 6), 166, { vx: rnd(-14, 14), vy: rnd(-20, -6), g: 220, life: 0.45, c: '#c8ecff' });
      if (k >= 1) { sw.ph = 'done'; sw.t = 0; sinkWashDone(inB); }
    } else if (sw.ph === 'done') {
      if (k >= 1) sinkWash = null;
    }
  }
  function sinkWashDone(inB) {
    if (GAME.washClothes) GAME.washClothes();
    const s = S(); s.stats.washes = (s.stats.washes || 0) + 1;
    GAME.stat('clean', 3); GAME.care(2, 'wash'); GAME.addXP(2); GAME.checkAch(); GAME.save();
    if (!inB) return;
    sfx('washDone');
    for (let i = 0; i < 6; i++) fxs('spark', 156 + rnd(-16, 16), 166 + rnd(-10, 6), { life: rnd(0.5, 0.9) });
    for (let i = 0; i < 4; i++) fxs('spark', HOME.mk.x + rnd(-16, 16), HOME.mk.y - rnd(20, 75), { life: rnd(0.5, 0.8) });
    UI.toast('Вещи постираны в раковине!', UI.I('clean'), 'gold');
    later(0.35, () => line('g_sinkDone', 'happy'));
  }
  function sinkWashView() { const sw = sinkWash; if (!sw) return null; return { ph: sw.ph, k: sw.ph === 'wait' ? 0 : Math.min(1, sw.t / SWP[sw.ph]), cols: sw.cols }; }

  // ================= the doorbell & the parcel =================
  let parcel = null, parcelPending = false, frontWant = 0;
  const FOODS = ['banana', 'apple', 'icecream', 'watermelon', 'cake', 'pelmeni', 'puree', 'porridge'];
  function bell() {
    sfx('dingdong'); HOME.lookAt(90, 150, 1.6); const g = G();
    if (g.parcel !== today() && !parcel) {
      g.parcel = today(); GAME.save(); parcelPending = true;
      later(1.1, () => { parcelPending = false; if (!here('hall')) { g.parcel = ''; GAME.save(); return; } frontWant = 1; sfx('creak');
        later(0.35, () => { parcel = { st: 'in', t: 0, x: 90, y: 244 }; sfx('scrape'); });
        later(1.5, () => { frontWant = 0; sfx('thunk'); line('g_parcel', 'happy'); }); });
      return;
    }
    later(0.9, () => { if (!here('hall')) return; if (Math.random() < 0.25) { sfx('mew'); line('g_catDoor'); } else line('g_nobody'); });
  }
  function parcelFinish(p) {
    if (!p || p.st === 'done') return;
    p.st = 'done'; p.t = 0;
    const pool = FOODS.filter((id) => DATA.FOODS[id] && GAME.ageOK(DATA.FOODS[id])), id = pick(pool.length ? pool : ['banana']), s = S();
    s.inv[id] = (s.inv[id] || 0) + 1; GAME.emit('inv'); GAME.save();
    for (let i = 0; i < 6; i++) fxs('crumb', p.x + rnd(-6, 6), p.y - 10, { c: i % 2 ? '#e8d8b0' : '#f4e6c8', sz: 2, vx: rnd(-48, 48), vy: rnd(-70, -28), g: 240, life: 0.75 });
    for (let i = 0; i < 7; i++) fxs('spark', p.x + rnd(-12, 12), p.y - 14, { vx: rnd(-28, 28), vy: rnd(-44, -16), life: 0.8 });
    fxs('img', p.x, p.y - 8, { img: ART.food(id), vy: -78, g: 82, life: 1.3 }); sfx('coin');
    UI.toast('В посылке: ' + DATA.FOODS[id].name, UI.F(id), 'gold');
    line('g_parcelOpen', 'happy');
    return id;
  }
  function parcelOpen() {
    const p = parcel; if (!p || p.st !== 'wait') return;
    if (!zzz() && HOME.parcelTrip && HOME.parcelTrip(p, () => parcelFinish(p))) {
      p.st = 'walk'; p.t = 0;
      return;
    }
    p.st = 'open'; p.t = 0; sfx('rustle');
    parcelFinish(p);
  }
  function parcelTick(dt) {
    V.frontT = frontWant ? Math.min(0.28, (V.frontT || 0) + dt) : Math.max(0, (V.frontT || 0) - dt * (0.28 / 0.24));
    const fu = (V.frontT || 0) / 0.28; V.front = fu * fu * (3 - 2 * fu);
    const p = parcel; if (!p) return; p.t += dt;
    if (p.st === 'in') { const k = Math.min(1, p.t / 0.7), e = 1 - Math.pow(1 - k, 3), tx = (GAME.rackOpen && GAME.rackOpen()) ? 86 : 48; p.x = 90 + (tx - 90) * e; p.y = 244 + 10 * e - Math.sin(k * Math.PI) * 3; if (k >= 1) { p.st = 'wait'; p.t = 0; p.y = 254; fxs('spark', p.x, p.y - 8, { life: 0.5, vy: -10 }); } }
    else if (p.st === 'done' && p.t > 1.35) parcel = null;
  }
  function drawParcel(c, P) {
    const p = parcel; if (!p) return; const x = Math.round(p.x), y = Math.round(p.y);
    let bounce = 0, shakeX = 0;
    if (p.st === 'wait') {
      if (p.t < 0.28) bounce = Math.round(Math.sin(p.t / 0.28 * Math.PI) * 2.5);
      else if ((p.t % 2.6) < 0.36) { const u = (p.t % 2.6) / 0.36; bounce = Math.round(Math.sin(u * Math.PI) * 2.5); shakeX = Math.round(Math.sin(u * Math.PI * 6)); }
    } else if (p.st === 'open' && p.t < 0.32) {
      bounce = Math.round(Math.sin(p.t / 0.32 * Math.PI) * 3);
    }
    if (p.st === 'done') c.globalAlpha = Math.max(0, 1 - Math.max(0, p.t - 0.35) / 1.0);
    P.shadow(x, y + 1, 10, 2, 0.25);
    const bx = x + shakeX;
    P.r(bx - 9, y - 10 - bounce, 18, 11 + bounce, '#c8955a'); P.r(bx - 9, y - 10 - bounce, 18, 1, '#e0b47a'); P.r(bx - 1, y - 10 - bounce, 2, 11 + bounce, '#e8d8b0'); P.r(bx - 9, y - 5 - bounce, 18, 1, '#a87a48');
    if (p.st === 'open' || p.st === 'done') {
      const fl = Math.min(1, p.t / 0.28), ov = Math.sin(fl * Math.PI) * 2;
      const fy = Math.round(5 * fl + ov);
      // angular swinging flaps bursting outward with overshoot
      P.r(bx - 14 - Math.round(fl * 2), y - 10 - bounce - fy, 9, 3, '#d8a46a');
      P.r(bx + 5 + Math.round(fl * 2), y - 10 - bounce - fy, 9, 3, '#d8a46a');
      P.r(bx - 7, y - 11 - bounce, 14, 2, '#5a3a20');
    } else {
      P.r(bx + 3, y - 8 - bounce, 4, 2, '#ffffff'); P.p(bx + 4, y - 7 - bounce, '#e8453c');
    }
    c.globalAlpha = 1;
  }

  // ================= little flyers: the moth, the butterfly, the frog, the plaster, projected stars =================
  let moth = null, fly = null, plaster = 0;
  function drawMoth(c, P) {
    if (!moth) return;
    const a = moth.t * 3.1, ms = Math.sin(moth.t * 1.9), su = Math.max(0, Math.min(1, (ms - 0.52) / 0.34)), pause = 1 - 0.65 * (su * su * (3 - 2 * su)), out = Math.max(0, moth.t - 5) * 60;
    const x = Math.round(90 + Math.cos(a) * 15 * pause + Math.sin(a * 0.6) * 5 + out);
    const y = Math.round(40 + Math.sin(a * 1.7) * 6 + Math.cos(a * 2.3) * 2 - out * 0.6);
    const f3 = Math.floor(moth.t * 14) % 3, wy = f3 === 0 ? -2 : f3 === 1 ? -1 : 0, wx = f3 === 2 ? 1 : 2;
    P.r(x, y, 2, 1, '#6a5a48');
    // 3-frame pixel-outlined wings
    P.r(x - wx - 1, y + wy - 1, 3, 2, '#5a4a38'); P.r(x - wx, y + wy, 2, 1, '#d8c8aa');
    P.r(x + wx, y + wy - 1, 3, 2, '#5a4a38'); P.r(x + wx + 1, y + wy, 2, 1, '#d8c8aa');
    if (Math.sin(moth.t * 18) > 0.7) P.p(x - 1, y + 2, '#eee2c8');
  }
  function drawFly(c, P) {
    if (!fly) return;
    const a = fly.t * 2.4, x = Math.round(93 + Math.sin(a) * 20 + Math.cos(a * 1.5) * 5 + fly.t * 6);
    const y = Math.round(110 - fly.t * 9 + Math.sin(a * 2.2) * 6);
    const f3 = Math.floor(fly.t * 15) % 3, wy = f3 === 0 ? -2 : f3 === 1 ? -1 : 0;
    c.globalAlpha = Math.min(1, (5 - fly.t) / 0.6);
    P.r(x, y, 1, 3, '#3a2433');
    P.r(x - 3, y + wy - 1, 3, 3, '#6e2858'); P.r(x - 2, y + wy, 2, 2, '#ff8ad0');
    P.r(x + 1, y + wy - 1, 3, 3, '#9a6814'); P.r(x + 1, y + wy, 2, 2, '#ffd23a');
    if (Math.sin(fly.t * 15) > 0.55) { c.globalAlpha *= 0.7; P.p(x - 3, y + 2, '#fff0a8'); P.p(x + 3, y + 1, '#ffe89a'); }
    c.globalAlpha = 1;
  }
  function drawFrog(c, P) {
    const k = ak('frog'); if (k < 0) return;
    const x = 161, cr = k < 0.16 ? 1 : k > 0.24 && k < 0.36 ? 1 : 0;
    const up = k < 0.16 ? 0 : Math.min(1, Math.sin(Math.min(1, (k - 0.16) / 0.84) * Math.PI) * 1.15);
    const y = Math.round(268 - up * 7 + cr); if (up <= 0 && k >= 0.16) return;
    if (k > 0.16 && k < 0.35) { const rr = Math.round((k - 0.16) * 42); c.globalAlpha = 0.45 * (1 - (k - 0.16) / 0.19); P.ell(x, 271, 4 + rr, 1.5, '#a8d8f0'); c.globalAlpha = 1; }
    P.r(x - 4, y, 9, 5 - cr, '#5aae46'); P.r(x - 4, y - 2, 3, 3, '#6cc24a'); P.r(x + 2, y - 2, 3, 3, '#6cc24a');
    P.p(x - 3, y - 1, '#1a1a1a'); P.p(x + 3, y - 1, '#1a1a1a'); P.r(x - 2, y + 2 - cr, 5, 1, '#2e6a2a');
    if (k > 0.32 && k < 0.68) {
      const th = 1.4 + Math.sin((k - 0.32) * Math.PI * 5) * 0.7;
      P.ell(x, y + 4, 2.4, th, '#f4f0a0');
      if (k > 0.44 && k < 0.56) P.r(x - 1, y + 2, 3, 1, '#ff7a8a');
    }
  }
  function drawAid(c, P) {
    const k = V.aid;
    if (k > 0) {
      const kp = spots('bath').kit;
      if (kp) {
        const [x, y] = kp, ek = overshoot(Math.min(1, k)), up = Math.round(5 * ek);
        P.r(x + 2, y + 1, 16, 4, '#6a2a2a'); P.r(x + 3, y + 2, 4, 2, '#f0c8a0'); P.r(x + 8, y + 2, 4, 2, '#f4d8b8'); P.r(x + 13, y + 2, 4, 2, '#f0c8a0');
        P.r(x + 1, y + 1 - up, 18, 3, '#e8453c'); P.r(x + 1, y + 1 - up, 18, 1, '#ff7a6a'); P.r(x + 9, y + 1 - up, 2, 3, '#ffffff');
      }
    }
    if (V.bandaid && HOME.mk && HOME.mk.sp) {
      const b = V.bandaid, u = Math.min(1, b.t / b.dur), eu = 1 - Math.pow(1 - u, 2), mk = HOME.mk, sp = mk.sp, s = ag();
      const tx = Math.round(mk.x - 10 * s), ty = Math.round(mk.y + mk.jy + sp.head.y - 2 * s);
      const bx = Math.round(b.x0 + (tx - b.x0) * eu), by = Math.round(b.y0 + (ty - b.y0) * eu - Math.sin(u * Math.PI) * 26);
      const fr = Math.floor(u * 12) & 3;
      if (fr === 0) { P.r(bx - 3, by - 1, 6, 2, '#f0c8a0'); P.p(bx, by, '#d8a07a'); }
      else if (fr === 2) { P.r(bx - 1, by - 3, 2, 6, '#f0c8a0'); P.p(bx, by, '#d8a07a'); }
      else { const sd = fr === 1 ? 1 : -1; for (let i = -2; i <= 2; i++) { P.p(bx + i, by + sd * i, '#f0c8a0'); P.p(bx + i + 1, by + sd * i, '#e8b890'); } P.p(bx, by, '#d8a07a'); }
    }
  }
  function drawPlaster(c, P) { if (plaster <= 0 || HOME.room === undefined) return; const mk = HOME.mk, sp = mk.sp; if (!sp || S().sleeping) return; const s = ag(), x = Math.round(mk.x - 10 * s), y = Math.round(mk.y + mk.jy + sp.head.y - 2 * s); c.globalAlpha = Math.min(1, plaster / 0.5); for (let i = -3; i <= 3; i++) { P.p(x + i, y + i, '#f0c8a0'); P.p(x + i + 1, y + i, '#e8b890'); P.p(x + i, y - i, '#f0c8a0'); P.p(x + i + 1, y - i, '#e8b890'); } P.p(x, y, '#d8a07a'); c.globalAlpha = 1; }
  function drawStars(c, P) { // the star night-light projects slowly turning stars on the walls and ceiling
    const a = anim.stars; if (!a) return; const e = Math.max(0, Math.min(1, a.t / 0.25, (a.dur - a.t) / 0.8)), cx = 96, cy = 120, ph = ROOMS.phase(), dark = !S().light || ph === 'night';
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (dark ? 0.24 : 0.14) * e; for (const r of [24, 16, 10]) P.circ(cx, cy, r, '#ffd27a'); c.restore();
    c.globalAlpha = (dark ? 0.95 : 0.6) * e;
    for (let i = 0; i < 18; i++) {
      const layer = (i % 2) ? 0.35 : 0.22;
      const a0 = i / 18 * Math.PI * 2 + t * layer, rr = 32 + (i % 3) * 22, x = Math.round(cx + Math.cos(a0) * rr * 1.3), y = Math.round(cy - 10 + Math.sin(a0) * rr * 0.75);
      if (y < 4 || y > 226) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * 4.2 + i * 1.3);
      c.globalAlpha = (dark ? 0.95 : 0.6) * e * (0.45 + 0.55 * tw);
      P.p(x, y, '#fff2b0');
      if (tw > 0.65) { P.p(x - 1, y, '#ffd27a'); P.p(x + 1, y, '#ffd27a'); P.p(x, y - 1, '#ffd27a'); P.p(x, y + 1, '#ffd27a'); }
    }
    if ((a.t % 2.4) < 0.45) {
      const su = (a.t % 2.4) / 0.45, sx = Math.round(36 + su * 108), sy = Math.round(44 + su * 28);
      c.globalAlpha = (1 - su) * 0.8 * e;
      P.line(sx - 5, sy - 1, sx, sy, '#fff6c8'); P.p(sx, sy, '#ffffff');
    }
    c.globalAlpha = 1;
  }

  // ================= zal curtains (Round 6 C): V.curtain 0 = tied back … 1 = drawn shut =================
  const curt = { want: 0, said: true, t: 0 };
  function curtainTap() {
    const close = !curt.want;
    if (close && (WIN.zal.want || V.win.zal > 0)) { if (WIN.zal.want) winTap('zal'); if (pig && pig.st !== 'off') pigeonOff(); later(0.45, () => curtainGo(1)); } // shut the window first
    else curtainGo(close ? 1 : 0);
  }
  function curtainGo(w) { curt.want = w; curt.said = false; sfx('curtain'); if (!zzz()) HOME.lookAt(100, 110, 1.6); }
  function curtainTick(dt) {
    const prevT = curt.t;
    curt.t = curt.want ? Math.min(1, curt.t + dt / 1.0) : Math.max(0, curt.t - dt / 0.9);
    const u = curt.t;
    V.curtain = u * u * (3 - 2 * u);
    if (curt.t !== prevT && here('zal') && HOME.syncHud) HOME.syncHud();
    if (!curt.want && curt.t <= 0.45 && here('zal') && S().sleeping && HOME.onCurtainSleep) HOME.onCurtainSleep(false);
    if (!curt.said && (curt.t >= 1 || curt.t <= 0)) {
      curt.said = true;
      if (here('zal')) {
        if (curt.want && HOME.onCurtainSleep && HOME.onCurtainSleep(true)) return;
        const ph = ROOMS.phase();
        line(curt.want ? (ph === 'evening' || ph === 'night' ? 'g_curtainNight' : 'g_curtainDay') : 'g_curtainOpen', 'happy');
      }
    }
  }
  function drawDim(c) { // handled smoothly inside unified lighting engine in home.js (keep no-op for clean layering)
    void c;
  }

  // ================= the hall etagere-torsher + the robot vacuum (Round 6 B) =================
  const VAC_PATH = [[126, 234], [122, 248], [26, 250], [22, 284], [118, 287], [130, 256], [126, 234]], VAC_V = 52;
  let vac = null, figSel = null; // vac: { i, x, y, t, hop } while it drives its loop; figSel: { tier, id }
  function vacTap() { // Round 8 #12: a tap sends him over — he climbs on and rides it round the hall (asleep / busy elsewhere: it drives alone)
    if (vac) { sfx('boop'); return; }
    if (HOME.trip && HOME.trip.kind !== 'walk' && HOME.trip.ph !== 'back') { sfx('boop'); return; }
    if (here('hall') && !zzz() && HOME.vacRide && HOME.vacRide()) return;
    vacGo(false);
  }
  function vacGo(ride) { // the drive itself; ride: he is standing on top
    const isMijia = S().home.items.vacuum === 'mijia';
    vac = { i: 0, x: VAC_PATH[0][0], y: VAC_PATH[0][1], t: 0, hop: !!ride, ride: !!ride, dx: 0, turnT: 0, lean: -0.7 }; sfx('vacuum'); later(0.3, () => line(ride ? 'g_vacRide' : (isMijia ? 'g_vacMijia' : 'g_vacuum'), 'happy'));
  }
  function vacTick(dt) {
    const v = vac, o = V.vac; if (!v) { o.x = VAC_PATH[0][0]; o.y = VAC_PATH[0][1]; o.on = false; o.lean = 0; return; }
    const baseSpd = S().home.items.vacuum === 'mijia' ? 64 : VAC_V;
    v.t += dt; v.totalT = (v.totalT || 0) + dt;
    v.lean = (v.lean || 0) * Math.exp(-5 * dt);
    if (v.turnT > 0) {
      v.turnT = Math.max(0, v.turnT - dt);
      Object.assign(o, { x: v.x, y: v.y, on: true, t: v.t, dx: v.dx, lean: v.lean });
      return;
    }
    const obs = [];
    if (!v.ride && here('hall')) {
      if (typeof FRIENDS !== 'undefined' && FRIENDS._F) {
        for (const id of Object.keys(FRIENDS._F)) {
          const f = FRIENDS._F[id];
          if (f && f.room === 'hall' && f.id !== 'mosq' && !(f.id === 'zhuk' && f.y < 180)) {
            obs.push([f.x, f.y - 2, 20, 13]);
          }
        }
      }
      const mk0 = HOME.mk;
      if (mk0 && !(HOME.trip && HOME.trip.kind === 'vac')) obs.push([mk0.x, mk0.y - 2, 20, 13]);
    }
    if (v.i < VAC_PATH.length - 2 && obs.length) {
      const [wx, wy] = VAC_PATH[v.i + 1];
      if (obs.some(([ox, oy, rx, ry]) => Math.hypot((wx - ox) / rx, (wy - oy) / ry) < 0.92)) v.i++;
    }
    const nxt = VAC_PATH[v.i + 1], distTo = nxt ? Math.hypot(nxt[0] - v.x, nxt[1] - v.y) : 99;
    const decel = distTo < 10 ? 0.55 + 0.45 * (distTo / 10) : 1;
    let step = baseSpd * decel * dt; const x0 = v.x;
    while (step > 0 && v.i < VAC_PATH.length - 1) {
      const [tx, ty] = VAC_PATH[v.i + 1], dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
      if (d <= step) {
        v.x = tx; v.y = ty; v.i++; step = 0;
        if (here('hall')) fxs('puff', v.x, v.y + 2, { c: '#d8d2c4', r0: 1, r1: 2.8, vy: -8, vx: rnd(-8, 8), life: 0.35, alpha: 0.5 });
        if (v.i < VAC_PATH.length - 1) {
          const [nx, ny] = VAC_PATH[v.i + 1];
          v.turnT = 0.12;
          v.lean = Math.sign(nx - v.x) || -(v.dx || 1);
        }
      } else { v.x += dx / d * step; v.y += dy / d * step; step = 0; }
    }
    if (obs.length && v.i < VAC_PATH.length - 1) {
      for (const [ox, oy, rx, ry] of obs) {
        const nx = (v.x - ox) / rx, ny = (v.y - oy) / ry, nd = Math.hypot(nx, ny);
        if (nd < 1) {
          const ux = nd > 0.001 ? nx / nd : 0, uy = nd > 0.001 ? ny / nd : 1;
          v.x = Math.max(18, Math.min(162, ox + ux * (rx + 1)));
          v.y = Math.max(230, Math.min(296, oy + uy * (ry + 1)));
        }
      }
    }
    if (Math.abs(v.x - x0) > 1e-3) v.dx = Math.sign(v.x - x0);
    const mk = HOME.mk; // it drives right under his feet: he hops over it
    if (!v.hop && here('hall') && Math.abs(v.x - mk.x) < 18 && Math.abs(v.y - mk.y) < 12 && !zzz()) { v.hop = true; HOME.hop(115); later(0.2, () => line('g_vacuumHop')); }
    if (v.ride && Math.random() < dt * 5) fxs('puff', v.x + rnd(-12, 12), v.y + 4, { c: '#d8d2c4', r0: 1, r1: 3, vy: rnd(-6, -2), vx: -v.dx * rnd(4, 10), life: 0.6, alpha: 0.45 }); // a little dust trail
    Object.assign(o, { x: v.x, y: v.y, on: true, t: v.t, dx: v.dx, lean: v.lean });
    if (v.i >= VAC_PATH.length - 1 || v.totalT >= 16) { vac = null; AUDIO.stop('vacuum'); sfx('beep'); }
  }
  function drawVac(c, P, layer) { // always render strictly in 'floor' layer behind all characters & friends
    const vMode = S().home.items.vacuum;
    if (HOME.room !== 'hall' || !vMode || vMode === 'none' || layer !== 'floor') return;
    const o = V.vac;
    const bob = o.on ? Math.round(Math.sin(o.t * 18) * 0.7) : 0;
    const f4 = o.on ? (Math.floor(o.t * 14) & 3) : 0;
    vacBody(P, Math.round(o.x), Math.round(o.y) + bob, o.on, f4, vMode === 'mijia');
  }
  function vacBody(P, x, y, on, f4, isMijia) {
    const f = (f4 & 1), brX = [-2, 0, 2, 0][f4], brY = [3, 4, 3, 2][f4];
    const ledC = on ? ['#28b8e0', '#4ee8ff', '#9af4ff', '#4ee8ff'][f4] : '#4ee8ff';
    if (isMijia) {
      // Low-profile matte charcoal/slate Xiaomi Mijia Pro robot without tall turret, with glowing cyan arc LED & brass front contacts
      P.shadow(x, y + 3, 16, 3, 0.34);
      P.ell(x, y, 14, 4.6, '#14161b'); P.ell(x, y - 2, 14, 4.2, '#252830'); P.ell(x, y - 3, 13, 3.8, '#323640');
      P.ell(x - 1, y - 3.5, 9, 2.2, '#414652'); P.r(x - 13, y - 1, 26, 1, '#4c525f'); P.r(x - 10, y + 1, 20, 1, '#1c1e24');
      P.r(x - 2, y - 5, 5, 1, ledC); // 4-phase pulsing cyan ring LED bar
      P.p(x + 4, y - 4, on ? ledC : '#2aa8cc');
      P.p(x - 2, y + 1, '#d4b46a'); P.p(x + 1, y + 1, '#d4b46a'); // brass charging contacts
      if (on) {
        for (const sx of [-12, 12]) { P.p(x + sx + (sx < 0 ? brX : -brX), y + brY, '#d8dde4'); P.p(x + sx, y + 4 - f, '#9aa4b2'); }
        if (f4 === 1 || f4 === 3) { P.p(x - 13 + f4, y + 4, '#c8bca8'); P.p(x + 11 - f4, y + 4, '#c8bca8'); }
      }
      return;
    }
    P.shadow(x, y + 3, 16, 3, 0.32); P.ell(x, y, 14, 5, '#141518'); P.ell(x, y - 2, 14, 4.6, '#2a2c31'); P.ell(x, y - 3, 13, 4.2, '#383b42');
    P.ell(x - 3, y - 4, 7, 1.8, '#4a4e57'); P.r(x - 13, y - 1, 26, 1, '#55585f'); P.r(x - 11, y + 1, 22, 1, '#202125');
    P.r(x - 3, y - 8, 7, 3, '#1f2025'); P.r(x - 2, y - 8, 5, 1, '#5d6068'); P.p(x + 3, y - 7, '#2c2e33'); // the lidar turret
    P.p(x + 8, y - 4, on ? ledC : '#5aff7a'); P.p(x + 9, y - 4, on ? '#1f5a7a' : '#2fa84a');
    if (on) { // 4-phase spinning side brushes + crumbs
      for (const sx of [-12, 12]) { P.p(x + sx + (sx < 0 ? brX : -brX), y + brY, '#c8c8c8'); P.p(x + sx, y + 4 - f, '#a8a8a8'); }
      if (f4 === 1 || f4 === 3) { P.p(x - 13 + f4, y + 4, '#c8bca8'); P.p(x + 11 - f4, y + 4, '#c8bca8'); }
    }
  }
  function figTap(tier, x) { // the nearest toy hops and gets its own line
    const list = HALL.figList(tier, S().home.items); let best = null, bd = 1e9;
    for (const f of list) { const c = ROOMS.fur('hfig_' + f[1] + (f[5] ? '_f' : ''), () => null), w = c ? c.width : 6, d = Math.abs(f[2] + w / 2 - x); if (d < bd) { bd = d; best = f; } }
    if (!best) return; figSel = { tier, id: best[0] }; play('fig', 1.8);
    if (HOME.react) HOME.react(best[2] + 6, HALL.figFoot(tier, best[3]) - 6, 'happy');
    sfx(best[0] === 'coins' ? 'clink' : 'squeak'); later(0.3, () => line(best[4], 'happy'));
  }

  // ================= the hit table: room → [id, rect(sp, it), fn, pre?] =================
  const C = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
  const T = {
    zal: [
      ['pigeon', () => (pig && pig.st === 'sit' ? [pig.x - 7, pig.y - 10, 14, 11] : null), () => { pigeonOff(); if (HOME.react) HOME.react(106, 120, 'startle'); line('g_shoo'); }, 1],
      ['bed', (sp) => sp.bed, (sp) => { sfx('pop'); for (let i = 0; i < 7; i++) fxs('crumb', sp.bed[0] + 30 + rnd(-14, 14), sp.bed[1] + 40, { c: '#ffffff', sz: 2, vx: rnd(-25, 25), vy: rnd(-50, -20), g: 30, wob: 6, life: 2 }); if (!zzz()) { if (HOME.react) HOME.react(sp.bed[0] + 36, sp.bed[1] + 34, 'cozy'); const needCurt = HOME.zalCanSleep && !HOME.zalCanSleep(); UI.toast((needCurt ? 'Выключи весь свет и закрой шторы — и ' : 'Выключи весь свет — и ') + S().name + ' уснёт', UI.I('moon')); } }, 1],
      ['valveR', (sp) => (V.curtain > 0.5 ? null : sp.knobR), (sp) => { knobTap(); if (V.knob.st !== 'fall') { sfx('valve'); fxs('spark', sp.knobR[0] + 3, sp.knobR[1] + 3, { life: 0.45, vy: -8 }); HOME.face('open', 'o', 0.6); } }, 1],
      ['valve', (sp) => (V.curtain > 0.5 ? null : sp.knobL), (sp) => { sfx('valve'); fxs('spark', sp.knobL[0] + 3, sp.knobL[1] + 3, { life: 0.45, vy: -8 }); if (HOME.react) HOME.react(88, 160, 'wow'); play('valveL', 0.5); later(0.3, () => line('g_valve')); }, 1],
      ['curtains', (sp) => sp.curtainL, () => curtainTap()], ['curtains', (sp) => sp.curtainR, () => curtainTap()],
      ['window', (sp) => (V.curtain > 0 ? null : sp.window), () => winTap('zal')],
      ['knob', (sp) => (V.knob.st === 'floor' ? sp.knobFloor : null), () => { HOME.tripStart('knob'); }, 1],
      ['radiator', (sp) => (V.curtain > 0.5 ? null : sp.radiator), (sp) => { knobTap(); const a = anim.knock && anim.knock.t < 6; sfx('knock'); V.rad.v += 42; HOME.face('open', 'o', 1.2, { pose: 'ear' }); fxs('ring', C(sp.radiator)[0], C(sp.radiator)[1], { r0: 2, r1: 10, life: 0.35 });
        if (a) later(0.5, () => { sfx('knockAngry'); V.rad.v -= 62; line('g_angry'); }); else later(0.9, () => { sfx('knockBack'); V.rad.v -= 52; line('g_neigh'); }); play('knock', 6); }],
      ['rug', (sp) => sp.rug, () => { if (zzz() || (HOME.mk.act && HOME.mk.act.name === 'jig') ) return; const R = ZAL.RUG, cx = R[0] + R[2] / 2, cy = Math.min(272, R[1] + R[3] / 2); HOME.walkTo(cx, cy, () => { if (zzz() || HOME.room !== 'zal') return; sfx('spring'); HOME.act('jig'); }); }],
      ['dreamcatcher', (sp, it) => (it.dreamcatcher ? sp.dreamcatcher : null), (sp) => { sfx('star'); if (ZAL.dreamTap) ZAL.dreamTap(); if (HOME.react) HOME.react(sp.dreamcatcher[0] + 14, sp.dreamcatcher[1] + 24, 'admire'); for (let i = 0; i < 4; i++) fxs('spark', sp.dreamcatcher[0] + 14 + rnd(-7, 7), sp.dreamcatcher[1] + 44 + rnd(-5, 8), { life: 0.7, vy: 8 }); line('g_dreamcatcher', 'happy'); }],
      ['commode_fan', (sp, it) => (it.commode_fan ? sp.commode_fan : null), (sp) => { play('commodeFan', 1.8); sfx('whoosh'); sfx('rustle'); if (HOME.react) HOME.react(sp.commode_fan[0] + 6, sp.commode_fan[1] + 8, 'cozy'); for (let i = 0; i < 3; i++) fxs('puff', sp.commode_fan[0] + 2, sp.commode_fan[1] + 4 + i * 3, { vx: rnd(-18, -8), vy: rnd(-3, 2), r0: 1, r1: 3, c: '#f4f0e8', life: 0.7, alpha: 0.65 }); line('g_commode_fan', 'happy'); }, 1],
      ['commode_cand', (sp, it) => (it.commode_cand ? sp.commode_cand : null), (sp) => { V.commodeCand = !V.commodeCand; if (V.commodeCand) { sfx('match'); if (HOME.react) HOME.react(sp.commode_cand[0] + 6, sp.commode_cand[1] + 4, 'happy'); for (let i = 0; i < 4; i++) fxs('spark', sp.commode_cand[0] + 6 + rnd(-5, 5), sp.commode_cand[1] + 1, { life: 0.6, vy: -10 }); line('g_commode_cand', 'happy'); } else { sfx('blow'); if (HOME.react) HOME.react(sp.commode_cand[0] + 6, sp.commode_cand[1] + 4, 'blow'); for (let i = 0; i < 5; i++) fxs('puff', sp.commode_cand[0] + 1 + i * 2.5, sp.commode_cand[1] + 1 - (i & 1), { c: i % 2 ? '#d4d0d8' : '#b8b4c0', r0: 1, r1: 3.5, vx: rnd(-3, 3), vy: -10 - i * 1.4, life: 0.9 + i * 0.08, alpha: 0.55 }); line('g_wish', 'happy'); } }, 1],
      ['commode_clock', (sp, it) => (it.commode_clock ? sp.commode_clock : null), (sp) => { play('commodeClock', 3.0); sfx('boop'); if (HOME.react) HOME.react(sp.commode_clock[0] + 6, sp.commode_clock[1] + 6, 'happy'); fxs('note', sp.commode_clock[0] + 6, sp.commode_clock[1] + 1, { vy: -14, life: 1.0, c: 1 }); fxs('note', sp.commode_clock[0] + 9, sp.commode_clock[1] + 3, { vy: -16, life: 1.1, c: 2 }); line('g_commode_clock', 'happy'); }, 1],
      ['commode_jewel', (sp, it) => (it.commode_jewel ? sp.commode_jewel : null), (sp) => { sfx('clink'); sfx('star'); if (HOME.react) HOME.react(sp.commode_jewel[0] + 6, sp.commode_jewel[1] + 8, 'admire'); for (let i = 0; i < 4; i++) fxs('spark', sp.commode_jewel[0] + 6 + rnd(-4, 4), sp.commode_jewel[1] + 6 + rnd(-3, 4), { life: 0.65, vy: -8 }); line('g_commode_jewel', 'happy'); }, 1],
    ],
    hall: [
      ['parcel', () => (parcel && parcel.st === 'wait' ? [parcel.x - 11, parcel.y - 13, 22, 16] : null), () => parcelOpen(), 1],
      ['rack', (sp) => (V.rack.fall > 0.5 ? [24, 214, 62, 26] : (GAME.rackOpen && GAME.rackOpen() ? sp.rackOpenRect : sp.rackFolded)), () => rackTap(), 1],
      ['bell', (sp) => sp.front, () => bell(), 1],
      ['plafond', (sp) => sp.plafond, () => { if (!moth) { moth = { t: 0 }; sfx('buzz'); later(0.5, () => line('g_moth')); } if (HOME.react) HOME.react(90, 40, 'wow'); }],
      ['router', (sp) => sp.router, (sp) => { if (ak('router') >= 0) return; play('router', 2.8); sfx('beep'); fxs('spark', sp.router[0] + 10, sp.router[1] + 2, { life: 0.45, vy: -8 }); later(0.5, () => sfx('modem')); later(0.6, () => line('g_router', 'happy')); if (HOME.react) HOME.react(C(sp.router)[0], C(sp.router)[1], 'switch'); }, 1],
      ['linux', (sp) => sp.linux, (sp) => { if (ak('linux') >= 0) return; const isMini = S().home.items.linux === 'minipc'; play('linux', 3); sfx('boot'); fxs('spark', sp.linux[0] + 10, sp.linux[1] + 2, { life: 0.45, vy: -8 }); later(0.6, () => line(isMini ? 'g_minipc' : 'g_linux', 'happy')); if (HOME.react) HOME.react(C(sp.linux)[0], C(sp.linux)[1], 'wow'); }],
      ['hornet', (sp) => sp.hornet, (sp, it, x) => figTap(1, x)],
      ['toys', (sp) => sp.toys, (sp, it, x) => figTap(2, x)],
      ['figs', (sp) => sp.figs, (sp, it, x) => figTap(4, x)],
      ['vacuum', (sp) => (vac ? [V.vac.x - 15, V.vac.y - 9, 30, 14] : sp.vacuum), () => vacTap()],
      ['hall_painting', (sp, it) => (it.hall_painting ? sp.hall_painting : null), (sp) => { sfx('star'); if (HOME.react) HOME.react(sp.hall_painting[0] + 23, sp.hall_painting[1] + 32, 'admire'); for (let i = 0; i < 6; i++) fxs('leaf', sp.hall_painting[0] + rnd(4, 40), sp.hall_painting[1] + rnd(8, 28), { vx: rnd(-10, 10), vy: rnd(8, 18), g: 12, wob: 5, life: 1.8, c: i % 2 ? '#ffffff' : '#f4dce0' }); line('g_hall_painting', 'happy'); }],
    ],
    kitchen: [
      ['fridgeMouse', (sp) => (HOME.fridgeOpen ? [sp.fridge[0], sp.fridge[1], 22, 26] : null), () => fmouseTap(), 1],
      ['oven', (sp) => sp.oven, () => ovenTap(), 1],
      ['stove', (sp) => sp.stove, () => stoveTap(), 1],
      ['magnets', (sp, it) => (it.magnets && !HOME.fridgeOpen ? sp.magnets : null), (sp) => { sfx('clink'); if (HOME.react) HOME.react(sp.magnets[0] + 10, sp.magnets[1] + 16, 'admire'); for (let i = 0; i < 4; i++) fxs('spark', sp.magnets[0] + rnd(2, 18), sp.magnets[1] + rnd(4, 34), { life: 0.6, vy: -8 }); line('g_magnets', 'happy'); }, 1],
      ['wall_clock', (sp, it) => (it.wall_clock ? sp.wall_clock : null), (sp) => { sfx('click'); later(0.12, () => sfx('star')); if (typeof KITCHEN !== 'undefined' && KITCHEN.clockTap) KITCHEN.clockTap(); if (HOME.react) HOME.react(sp.wall_clock[0] + 14, sp.wall_clock[1] + 14, 'admire'); for (let i = 0; i < 3; i++) fxs('spark', sp.wall_clock[0] + 14 + rnd(-6, 6), sp.wall_clock[1] + 14 + rnd(-6, 6), { life: 0.6, vy: -8 }); const d = new Date(), hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0'); UI.toast(`Сейчас ${hh}:${mm}`, UI.I('star')); if (!zzz()) { const ph = ROOMS.phase(), k = 'clock_' + ph; line(L[k] ? k : 'clock_tap', ph === 'night' ? 'tired' : 'happy'); } }, 1],
      ['cabinet', (sp) => sp.cabs && sp.cabs.find((r) => r), (sp, it, x, y) => cabTap(sp.cabs.findIndex((r) => inR(x, y, r)))],
      ['drawer', (sp) => sp.drawers && sp.drawers[0], (sp, it, x, y) => drawerTap(sp.drawers.findIndex((r) => inR(x, y, r)))],
      ['candles', (sp) => sp.candles, () => { V.candles = !V.candles; if (V.candles) { sfx('match'); if (HOME.react) HOME.react(126, 204, 'happy'); } else { sfx('blow'); if (HOME.react) HOME.react(126, 204, 'blow'); for (let i = 0; i < 2; i++) fxs('puff', 124 + i * 5, 199 + i * 3, { c: '#c8c4cc', r0: 1, r1: 4, vy: -12, life: 1.2, alpha: 0.6 }); line('g_wish', 'happy'); } }],
      ['chair', (sp) => sp.chair2, () => { play('chair', 0.7); sfx('creak'); if (HOME.react) HOME.react(148, 210, 'cozy'); }],
      ['sofa', (sp) => sp.sofa, () => sofaTap()],
      ['gondola', (sp) => sp.mural, () => { if (V.gondola < 0) { play('gondola', 7); sfx('gondola'); if (HOME.react) HOME.react(45, 90, 'admire'); later(0.8, () => line('g_venice', 'happy')); } }],
    ],
    bath: [
      ['washer', (sp) => sp.washer, () => washTap()],
      ['duck', (sp, it) => (it.duck ? sp.duck : null), (sp) => { sfx('squeak'); const [dx, dy] = sp.duck; if (HOME.react) HOME.react(dx + 9, dy + 6, 'happy'); fxs('ring', dx + 9, dy + 9, { r0: 2, r1: 9, life: 0.35 }); fxs('note', dx + 9, dy - 2, { vy: -14, life: 1, c: 1 }); for (let i = 0; i < 3; i++) fxs('drop', dx + 9 + rnd(-4, 4), dy + 6, { vx: rnd(-18, 18), vy: rnd(-26, -12), g: 180, life: 0.4, c: '#c8ecff' }); line('g_duck', 'happy'); }],
      ['sconce', (sp) => sp.sconceL, () => bscTap(), 1], ['sconce', (sp) => sp.sconceR, () => bscTap(), 1],
      ['sink', (sp, it) => (it && it.washer ? [135, 152, 45, 24] : [135, 152, 45, 76]), (sp, it) => sinkTap(sp, it || {})],
      ['rail', (sp) => sp.rail, (sp) => { play('rail', 5); sfx('switch'); sfx('hum'); if (HOME.react) HOME.react(C(sp.rail)[0], C(sp.rail)[1], 'cozy'); later(1.2, () => line('g_warm', 'happy')); }],
      ['aid', (sp) => sp.aid, (sp) => { play('aid', 1.4); sfx('rustle'); if (HOME.react) HOME.react(C(sp.aid)[0], C(sp.aid)[1], 'wow'); V.bandaid = { t: 0, dur: 0.48, x0: C(sp.aid)[0], y0: C(sp.aid)[1] }; later(0.5, () => { V.bandaid = null; plaster = 9; sfx('pop'); line('g_aid'); }); }],
      ['cat', (sp) => sp.catrug, (sp) => { play('cat', 1.6); sfx('mew'); if (HOME.react) HOME.react(C(sp.catrug)[0], C(sp.catrug)[1], 'happy'); later(0.5, () => line('g_cat')); }],
      ['bathmat', (sp, it) => (it.bathmat ? sp.bathmat : null), () => { if (HOME.wipePawsOn && HOME.wipePawsOn(90, 246, { wet: true })) later(0.45, () => { if (!zzz()) line('g_feet', 'happy'); }); else { sfx('rustle'); if (!zzz()) HOME.hop(60); line('g_feet', 'happy'); } }],
      ['fresco', (sp) => sp.fresco, () => { sfx('choir'); if (HOME.react) HOME.react(90, 10, 'admire'); for (let i = 0; i < 8; i++) fxs('spark', rnd(20, 160), rnd(4, 24), { life: rnd(0.6, 1.2), vy: rnd(4, 10) }); later(0.6, () => line('g_angels', 'happy')); }],
    ],
    balcony: [
      ['feeder', (sp, it) => (it.feeder ? sp.feeder : null), (sp) => { sfx('flap'); if (HOME.react) HOME.react(sp.feeder[0] + 9, sp.feeder[1] + 12, 'happy'); for (let i = 0; i < 5; i++) fxs('crumb', sp.feeder[0] + 8 + rnd(-5, 5), sp.feeder[1] + 18, { c: i % 2 ? '#e8c070' : '#b88440', vx: rnd(-18, 18), vy: rnd(-24, -6), g: 180, life: 0.7 }); fxs('spark', sp.feeder[0] + 8, sp.feeder[1] + 10, { life: 0.6, vy: -10 }); line('g_feeder', 'happy'); }, 1],
      ['gnome', (sp, it) => (it.gnome ? sp.gnome : null), (sp) => { sfx('spring'); if (HOME.react) HOME.react(sp.gnome[0] + 9, sp.gnome[1] + 12, 'happy'); fxs('note', sp.gnome[0] + 9, sp.gnome[1] - 4, { vy: -14, life: 1, c: 2 }); play('gnome', 0.6); line('g_gnome', 'happy'); }, 1],
      ['flowers', (sp, it) => (it.flowers ? sp.flowers : null), (sp) => { sfx('rustle'); const [x, y] = C(sp.flowers); if (HOME.react) HOME.react(x, y, 'cozy'); for (let i = 0; i < 8; i++) fxs('crumb', x + rnd(-12, 12), y - 6, { c: '#ffe066', vx: rnd(-20, 20), vy: rnd(-20, 0), g: 10, wob: 4, life: 1.6 }); later(0.7, () => { sfx('sneeze'); if (HOME.react) HOME.react(x, y, 'sneeze'); line('g_sneeze'); }); if (!fly && Math.random() < 0.5) { fly = { t: 0 }; later(0.3, () => sfx('flap')); } }],
      ['window', (sp) => sp.window, () => winTap('balcony')],
      ['flamingo', (sp, it) => (it.flamingo ? sp.flamingo : null), (sp) => { sfx('honk'); if (HOME.react) HOME.react(sp.flamingo[0] + 11, sp.flamingo[1] + 16, 'startle'); for (let i = 0; i < 4; i++) fxs('crumb', sp.flamingo[0] + 11 + rnd(-6, 6), sp.flamingo[1] + 18, { c: '#f47aa8', sz: 2, vx: rnd(-20, 20), vy: rnd(-30, -10), g: 40, wob: 5, life: 1.6 }); later(0.6, () => line('g_flamingo')); }, 1],
      ['hammock', (sp, it) => (it.hammock ? sp.hammock : null), (sp) => { play('ham', 4); sfx('creak'); if (HOME.react) HOME.react(sp.hammock[0] + 20, sp.hammock[1] + 10, 'cozy'); for (let i = 0; i < 3; i++) fxs('leaf', sp.hammock[0] + rnd(6, 30), sp.hammock[1] + 6, { vx: rnd(-8, 8), vy: rnd(4, 12), g: 14, wob: 4, life: 1.2 }); line('g_hammock', 'happy'); }],
      ['whitebox', (sp, it) => (it.whitebox ? sp.whitebox : null), (sp) => { play('whitebox', 2.4); sfx('star'); if (HOME.react) HOME.react(sp.whitebox[0] + 9, sp.whitebox[1] + 6, 'admire'); fxs('note', sp.whitebox[0] + 9, sp.whitebox[1], { vy: -15, life: 1.1, c: 0 }); for (let i = 0; i < 4; i++) fxs('spark', sp.whitebox[0] + 9 + rnd(-6, 6), sp.whitebox[1] + 4 + rnd(-4, 4), { life: 0.7, vy: -9 }); line('g_whitebox', 'happy'); }],
      ['dig', (sp) => sp.soil, (sp) => { sfx('dig'); const [x, y] = C(sp.soil); if (HOME.react) HOME.react(x, y, 'wow'); for (let i = 0; i < 6; i++) fxs('crumb', x + rnd(-4, 4), y, { c: i % 2 ? '#5a3c28' : '#3a2416', sz: 2, vx: rnd(-30, 30), vy: rnd(-70, -30), g: 260, life: 0.9, floor: y + 4 }); later(0.6, () => line('g_dig')); }],
    ],
  };
  function bscTap() { V.bsc = !V.bsc; sfx('switch'); fxs('spark', 130, 88, { life: 0.45, vy: -8 }); fxs('spark', 174, 88, { life: 0.45, vy: -8 }); if (HOME.syncHud) HOME.syncHud(); if (!V.bsc && !zzz()) HOME.face('open', 'o', 0.6); }
  function rackTap() {
    const r = V.rack;
    const ln = GAME.laundryInfo ? GAME.laundryInfo() : { st: 'idle' };
    const isOpen = GAME.rackOpen ? GAME.rackOpen() : false;
    if (r.fall > 0.5) { if (!r.held && HOME.rackLift && HOME.rackLift()) return; if (r.held) return; anim.rack = { t: 0, dur: 0.5, up: true }; sfx('lift'); line('g_rackUp'); return; }
    if (ln.st === 'wet') {
      if (!isOpen) {
        const unfoldDone = () => {
          if (GAME.setRackOpen) GAME.setRackOpen(true);
          anim.rack = { t: 0, dur: 0.55, wob: true };
          sfx('clank'); sfx('creak');
          for (let i = 0; i < 4; i++) fxs('puff', 26 + i * 12, 246, { c: '#dfd3c0', r0: 1, r1: 2.8, vx: rnd(-10, 10), vy: rnd(-8, -2), life: 0.4, alpha: 0.55 });
          UI.toast('Сушилка разложена! Нажми ещё раз, чтобы развесить бельё', UI.I('clean'));
          if (HOME.react) HOME.react(44, 224, 'happy');
        };
        if (!zzz() && HOME.tripStart) HOME.tripStart('rackUnfold', unfoldDone, true);
        else unfoldDone();
        return;
      }
      const done = () => {
        if (!GAME.hangLaundry || !GAME.hangLaundry()) return;
        anim.rack = { t: 0, dur: 0.7, wob: true };
        sfx('rustle');
        for (let i = 0; i < 4; i++) fxs('drop', 22 + i * 14, 216, { vx: rnd(-8, 8), vy: rnd(-10, 4), g: 180, life: 0.45, c: '#9fd8ff' });
        UI.toast('Бельё на сушилке! Высохнет через 15 мин', UI.I('clean'), 'gold', 4200);
        if (HOME.react) HOME.react(46, 216, 'happy');
        line('g_wash', 'happy');
      };
      if (!zzz() && HOME.tripStart) HOME.tripStart('rackHang', done, true);
      else done();
      return;
    }
    if (ln.st === 'drying') {
      anim.rack = { t: 0, dur: 0.8, wob: true }; sfx('clank');
      if (HOME.react) HOME.react(46, 216, 'cozy');
      UI.toast(`Бельё сохнет · осталось ${ln.leftMin} мин`, UI.I('clean'));
      return;
    }
    if (ln.st === 'dryReady') {
      const done = () => {
        const res = GAME.collectDryLaundry ? GAME.collectDryLaundry() : null;
        if (!res) return;
        sfx('washDone');
        sfx('clank');
        for (let i = 0; i < 8; i++) fxs('spark', 46 + rnd(-22, 22), 214 + rnd(-12, 16), { life: 0.8 });
        UI.toast('Вещи высохли и снова чистые! ✨', UI.I('clean'), 'gold', 4200);
        if (HOME.react) HOME.react(46, 216, 'happy');
        if (HOME.act) HOME.act('freshLaundry');
        line('g_clean', 'happy');
      };
      if (!zzz() && HOME.tripStart) HOME.tripStart('rackCollect', done, true);
      else done();
      return;
    }
    if (isOpen) {
      const foldDone = () => {
        if (GAME.setRackOpen) GAME.setRackOpen(false);
        anim.rack = { t: 0, dur: 0.5, wob: true };
        sfx('clank');
        for (let i = 0; i < 3; i++) fxs('puff', 16 + i * 10, 246, { c: '#dfd3c0', r0: 1, r1: 2.5, vx: rnd(-8, 8), vy: rnd(-7, -2), life: 0.35, alpha: 0.5 });
        UI.toast('Сушилка сложена к стене', UI.I('clean'));
      };
      if (!zzz() && HOME.tripStart) HOME.tripStart('rackFold', foldDone, true);
      else foldDone();
      return;
    }
    if (anim.rack && anim.rack.wob && anim.rack.t < 4) { anim.rack = { t: 0, dur: 0.45, down: true }; later(0.4, () => { sfx('clank'); sfx('crack'); line('g_rack'); }); return; }
    anim.rack = { t: 0, dur: 1.6, wob: true }; sfx('clank'); if (HOME.react) HOME.react(18, 210, 'wow'); line('g_wobble');
  }
  function cabTap(i) {
    if (i < 0) return; anim.cab = { t: 0, dur: 2.4, i }; sfx('creak');
    if (i === 0) { if (HOME.react) HOME.react(78, 86, 'startle'); later(0.35, () => { const sp = spots('kitchen') || {}, cb = (sp.cabs || [[70, 70]])[0], ct = sp.counter ? sp.counter[1] : 164; sfx('clank'); fxs('fn', cb[0] + 10, cb[1] + 14, { vx: 10, vy: 10, g: 340, life: 1.6, floor: ct - 2, fn: (c, P, p, x, y) => { const f4 = p.vy !== 0 ? (Math.floor(p.age * 14) & 3) : 0; const rat = (p.vy === 0 && p.age < 1.35) ? Math.round(Math.sin(p.age * 36) * Math.max(0, 1 - (p.age - 0.5) / 0.85)) : 0; const rx = x + rat; if (f4 === 0) { P.r(rx - 3, y, 7, 1, '#c2c8d0'); P.p(rx, y - 1, '#8a9099'); P.p(rx - 2, y, '#eef4fa'); } else if (f4 === 2) { P.r(rx - 1, y - 3, 2, 7, '#c2c8d0'); P.p(rx + 1, y, '#8a9099'); } else { const d = f4 === 1 ? 1 : -1; P.line(rx - 3, y - d, rx + 3, y + d, '#c2c8d0'); P.p(rx + d, y - 1, '#8a9099'); P.p(rx - 1, y, '#eef4fa'); } } }); later(0.4, () => sfx('clank')); line('g_lid'); }); }
    else if (i === 1) { sfx('clink'); if (HOME.react) HOME.react(102, 86, 'admire'); later(0.4, () => line('g_china', 'happy')); }
    else { if (HOME.react) HOME.react(124, 86, 'happy'); later(0.4, () => { sfx('chomp'); GAME.stat('food', 2); fxs('crumb', HOME.mk.x, HOME.headTop() + 30, { c: '#d8a860', vx: 10, vy: -20, g: 200, life: 0.6 }); line('g_cookie', 'happy'); }); }
  }
  function drawerTap(i) {
    if (i < 0) return; anim.drawer = { t: 0, dur: 1.8, i }; sfx('drawer');
    if (i === 0) { if (HOME.react) HOME.react(98, 180, 'startle'); later(0.2, () => sfx('clatter')); later(0.4, () => line('g_spoons')); }
    else { if (HOME.react) HOME.react(122, 180, 'happy'); later(0.3, () => { sfx('rustle'); const dr = ((spots('kitchen') || {}).drawers || [0, [114, 173]])[1]; for (let j = 0; j < 3; j++) fxs('cloth', dr[0] + 10, dr[1] + 7, { c: '#f4f4f0', d: '#d0d0c8', vx: rnd(-30, 30), vy: rnd(-90, -60), g: 300, life: 1.2, floor: 228 }); line('g_bags', 'happy'); }); }
  }
  function sofaTap() {
    sfx('rustle'); const g = G();
    if (g.sofa !== today()) { g.sofa = today(); if (HOME.react) HOME.react(12, 198, 'happy'); later(0.4, () => { GAME.addCoins(3, 'sofa'); sfx('coin'); const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; UI.float(12, 192 + ty - HOME.camY, '+3', UI.I('coin')); line('g_sofaCoin', 'happy'); }); return; }
    if (HOME.react) HOME.react(12, 198, 'cozy');
    for (let i = 0; i < 4; i++) fxs('crumb', 12 + rnd(-6, 6), 202, { c: '#d8a860', vx: rnd(-20, 20), vy: rnd(-50, -20), g: 200, life: 0.8, floor: 232 });
    later(0.3, () => line('g_sofa'));
  }
  function mark(id, room) { last = id; nHit++; const g = G(); if (!g.seen) g.seen = {}; if (!g.where) g.where = {}; if (room) g.where[room + ':' + id] = 1; if (!g.seen[id]) { g.seen[id] = 1; GAME.checkAch(); } } // «Всё потрогал»: 25 different gags
  // Round 16: the gag map (the album page «Приколы»): every gag place by room — found per room (the zal and the balcony window are two)
  const FALL = { pigeon: 'window', parcel: 'front', window: 'window', valve: 'knobL', curtains: 'curtainL', sconce: 'sconceL' };
  function map() {
    const it = S().home.items, out = {};
    for (const room in T) { const sp = spots(room), have = new Set(); out[room] = [];
      for (const [id, rect] of T[room]) { if (have.has(id)) continue; have.add(id); let r = null; try { r = rect(sp, it); } catch (e) { r = null; }
        if (!r && FALL[id]) r = sp[FALL[id]] || null; out[room].push({ id, r: r ? r.slice(0, 4) : null }); } }
    return out;
  }
  function found(room, id) { const g = G(), w = g.where || {}; if (w[room + ':' + id]) return true; if (!(g.seen || {})[id]) return false; return !Object.keys(w).some((k) => k.endsWith(':' + id)); } // an old save: seen without a room
  function hit(room, x, y, pre) {
    const list = T[room]; if (!list) return null; const s = S(), it = s.home.items, sp = spots(room);
    for (const [id, rect, fn, isPre] of list) {
      if (!!isPre !== !!pre) continue; const r = rect(sp, it); if (!r || !inR(x, y, r)) continue;
      if (id === 'cabinet' && !sp.cabs.some((q) => inR(x, y, q))) continue;
      if (id === 'drawer' && !sp.drawers.some((q) => inR(x, y, q))) continue;
      if (s.sleeping && !['bed', 'window', 'pigeon', 'curtains'].includes(id)) return null;
      return { fn: () => { mark(id, room); fn(sp, it, x, y); } };
    }
    if (room === 'kitchen' && !pre) { for (const [id, key] of [['cabinet', 'cabs'], ['drawer', 'drawers']]) { const i = (sp[key] || []).findIndex((q) => inR(x, y, q)); if (i >= 0) return { fn: () => { mark(id, room); (id === 'cabinet' ? cabTap : drawerTap)(i); } }; } }
    return null;
  }

  function ovenTap() {
    if (zzz()) return;
    const ov = GAME.ovenInfo ? GAME.ovenInfo() : { st: 'idle' };
    if (ov.st === 'ready') {
      const id = GAME.takeOven();
      if (!id) return;
      sfx('ding'); later(0.14, () => sfx('star'));
      const sp = spots('kitchen') || {}, r = sp.oven || [92, 173, 20, 59];
      const launchRoast = () => {
        const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
        fxs('img', r[0] + 10, r[1] + 22, { img: ART.food(id), vx: 0, vy: -68, g: 100, life: 1.1 });
        UI.float(r[0] + 10, r[1] + ty - 14 - HOME.camY, '+1', UI.F(id));
      };
      if (HOME.takeOvenAnim) HOME.takeOvenAnim(launchRoast);
      else launchRoast();
      UI.toast('Жаркое готово! Положили в холодильник', UI.F(id), 'gold', 3800);
      if (UI.carUpdate) UI.carUpdate();
      line('g_ovenReady', 'happy');
      return;
    }
    if (ov.st === 'baking') {
      sfx('sizzle');
      const sp = spots('kitchen') || {}, r = sp.oven || [92, 173, 20, 59];
      for (let i = 0; i < 3; i++) fxs('puff', r[0] + 6 + i * 4, r[1] + 8, { c: '#fff4dc', r0: 1, r1: 4, vy: -14, vx: rnd(-4, 4), life: 0.9, alpha: 0.65 });
      UI.toast(`Жаркое в духовке · осталось ${ov.leftMin} мин`, UI.F('roast'));
      line('g_ovenWait', 'happy');
      return;
    }
    const w = UI.modal(`<h2>Духовка</h2><img class="px" style="width:56px;height:56px;display:block;margin:8px auto" src="${UI.F('roast')}" alt=""><p>Поставить <b>Жаркое</b> в духовку?<br><span style="opacity:.78">Запекается 25 минут в реальном времени — даже когда телефон заблокирован. Никогда не подгорит!</span></p><div class="bt"><button class="btn g" id="ov-go">Поставить</button><button class="btn w" data-close>Позже</button></div>`, { dismiss: true, room: 'kitchen' });
    const go = w.querySelector('#ov-go');
    if (go) go.onclick = () => {
      UI.closeModal(w);
      if (GAME.startOven && GAME.startOven('roast')) {
        UI.toast('Жаркое в духовке! Готово через 25 мин', UI.F('roast'), 'gold');
        if (typeof HOME !== 'undefined' && HOME.ovenCook && HOME.ovenCook()) return;
        sfx('switch'); sfx('hob');
        const sp = spots('kitchen') || {}, r = sp.oven || [92, 173, 20, 59];
        for (let i = 0; i < 5; i++) fxs('spark', r[0] + 10 + rnd(-7, 7), r[1] + 14 + rnd(-4, 8), { life: 0.7, vy: -12 });
        line('g_ovenStart', 'happy');
      }
    };
  }
  function fmouseTap() {
    if (ak('fmouse') >= 0) return;
    play('fmouse', 1.5); sfx('squeak');
    if (HOME.holdFridge) HOME.holdFridge();
    if (!zzz()) { HOME.hop(85); HOME.face('wide', 'o', 0.9); HOME.lookAt(147, 178, 1.8); }
    later(0.25, () => line('g_fridgeMouse', 'happy'));
  }

  // ---------- tick ----------
  function update(dt) {
    t += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); try { f(); } catch (e) { console.error(e); } }
    for (const id in anim) { const a = anim[id]; a.t += dt; if (a.t >= a.dur && !a.hold) delete anim[id]; }
    knobTick(dt);
    winTick(dt); cookTick(dt); washTick(dt); sinkWashTick(dt); parcelTick(dt); vacTick(dt); curtainTick(dt);
    V.fig = anim.fig && figSel ? { id: figSel.id, k: ak('fig') } : null; V.router = ak('router'); V.linux = ak('linux'); V.mask = ak('mask'); V.fmouse = ak('fmouse');
    if (moth) { moth.t += dt; if (moth.t > 6) moth = null; }
    if (fly) { fly.t += dt; if (fly.t > 5) fly = null; }
    if (plaster > 0) plaster -= dt;
    // poster corner: animate toward the wanted state
    { const a = anim.poster; if (a) V.poster = a.want ? Math.min(1, a.t / a.dur) : Math.max(0, 1 - a.t / a.dur); if (a && a.t >= a.dur) { V.poster = a.want ? 1 : 0; } }
    { const a = anim.rack, r = V.rack; const tgtOpen = (typeof GAME !== 'undefined' && GAME.rackOpen && GAME.rackOpen()) ? 1 : 0; if (r.open === undefined) r.open = tgtOpen; if (r.open < tgtOpen) r.open = Math.min(tgtOpen, r.open + dt / 0.42); else if (r.open > tgtOpen) r.open = Math.max(tgtOpen, r.open - dt / 0.38); if (r.held) { r.bounce = 0; } /* Round 14b: Абибян is lifting it (HOME.rackTrip sets fall / a) */ else if (a && a.wob) { r.a = Math.sin(a.t * 11) * 0.12 * (1 - a.t / a.dur); r.bounce = 0; } else if (a && a.down) { const u = Math.min(1, a.t / a.dur); r.fall = u * u; r.a = r.fall * 1.42; r.bounce = u > 0.85 ? -Math.sin((u - 0.85) / 0.15 * Math.PI) * 3 : 0; if (u >= 0.85 && !a.hit) { a.hit = true; if (here('hall')) for (let k = 0; k < 4; k++) fxs('puff', 52 + rnd(-22, 22), 235, { c: '#d8d0c4', r0: 1.2, r1: 3.2, vx: rnd(-14, 14), vy: rnd(-18, -6), life: 0.45, alpha: 0.55 }); } } else if (a && a.up) { r.fall = Math.max(0, 1 - a.t / a.dur); r.a = r.fall * 1.42; r.bounce = 0; if (a.t >= a.dur) { r.fall = 0; r.a = 0; } } else if (r.fall < 0.5) { r.a = 0; r.bounce = 0; } else r.bounce = 0; }
    if (V.bandaid) { V.bandaid.t += dt; if (V.bandaid.t >= V.bandaid.dur) V.bandaid = null; }
    V.cab = anim.cab ? { i: anim.cab.i, k: anim.cab.t < 0.25 ? overshoot(anim.cab.t / 0.25) : Math.max(0, Math.min(1, (anim.cab.dur - anim.cab.t) / 0.25)) } : null;
    V.drawer = anim.drawer ? { i: anim.drawer.i, k: anim.drawer.t < 0.2 ? overshoot(anim.drawer.t / 0.2) : Math.max(0, Math.min(1, (anim.drawer.dur - anim.drawer.t) / 0.2)) } : null;
    V.clock = ak('clock'); V.gondola = ak('gondola'); V.chair = anim.chair ? Math.sin(anim.chair.t * 30) * (1 - anim.chair.t / anim.chair.dur) : 0;
    V.tap = anim.tap ? Math.min(1, anim.tap.t / 0.15, (anim.tap.dur - anim.tap.t) / 0.3) : 0;
    V.rail = anim.rail ? Math.min(1, anim.rail.t / 0.6, (anim.rail.dur - anim.rail.t) / 1) : 0;
    V.aid = anim.aid ? (anim.aid.t < 0.22 ? overshoot(anim.aid.t / 0.22) : Math.max(0, Math.min(1, (anim.aid.dur - anim.aid.t) / 0.22))) : 0;
    V.cat = anim.cat ? Math.min(1, anim.cat.t / anim.cat.dur) : 0; V.wink = anim.wink ? 1 : 0;
    V.ham = anim.ham ? Math.sin(anim.ham.t * 3.4) * (1 - anim.ham.t / anim.ham.dur) : 0;
    V.commodeClock = anim.commodeClock ? 1 : 0;
    V.commodeFan = ak('commodeFan') > 0 ? 1 : 0;
    V.whitebox = anim.whitebox ? Math.sin(ak('whitebox') * Math.PI) : 0;
    V.gnome = anim.gnome ? Math.abs(Math.sin(anim.gnome.t * 14)) * (1 - anim.gnome.t / anim.gnome.dur) : 0;
    V.cook = cookView(); V.wash = washView(); V.sinkWash = sinkWashView(); V.washThrow = wash ? wash.throwAt : -9;
  }
  function leave(from) { // he left the room: the pancakes stop (hob off), little flyers go
    timers = timers.filter((q) => q.keep || q.room !== from); UI.fhideBubble();
    if (WIN[from] && WIN[from].want === 1) WIN[from].said = false;
    if (from === 'kitchen' && cook) cookEnd(false);
    if (from === 'zal') {
      if (pig) pig = null;
      if (V.knob.st === 'held') Object.assign(V.knob, { st: 'on', t: 0, x: ZAL.KNOB.R[0], y: ZAL.KNOB.R[1], rot: 0, vrot: 0 });
      else if (V.knob.st === 'fall') Object.assign(V.knob, { st: 'floor', y: 242, vx: 0, vy: 0, t: 0 });
    }
    if (from === 'hall') {
      moth = null;
      if (V.rack && V.rack.held) rackSet(0, true);
      if (parcelPending) { parcelPending = false; G().parcel = ''; GAME.save(); }
      if (parcel) {
        if (parcel.st === 'open' || parcel.st === 'walk') { parcel.st = 'wait'; parcel.t = 0; }
        else if (parcel.st === 'in') { G().parcel = ''; GAME.save(); parcel = null; }
        else if (parcel.st !== 'wait') parcel = null;
      }
      frontWant = 0; if (vac) { vac = null; AUDIO.stop('vacuum'); }
    }
    if (from === 'balcony') fly = null;
    AUDIO.stop('fry'); AUDIO.stop('gondola'); if (from === 'bath') { AUDIO.stop('wash'); AUDIO.stop('spin'); sinkWash = null; V.sinkWash = null; delete anim.tap; V.tap = 0; } // the machine keeps going, quietly
    for (const id of ['stars', 'cab', 'drawer', 'tap', 'aid', 'frog', 'cat', 'chair', 'ham', 'desk', 'clock', 'gondola', 'wink', 'fig', 'router', 'linux', 'mask', 'fmouse']) delete anim[id];
  }
  function draw(c, P, layer) {
    const r = HOME.room;
    if (layer === 'floor') { if (r === 'hall') drawVac(c, P, 'floor'); return; }
    if (layer === 'mid') { if (r === 'zal') { drawStars(c, P); drawPigeon(c, P); } if (r === 'hall') { drawParcel(c, P); drawMoth(c, P); } if (r === 'bath') drawAid(c, P); }
    else { if (r === 'kitchen') drawPancakeFly(c, P); if (r === 'zal') drawDim(c); if (r === 'bath') drawFrog(c, P); if (r === 'balcony') drawFly(c, P); drawPlaster(c, P); }
  }
  function info() {
    const c = cook, w = wash;
    return { last, n: nHit, win: { zal: V.win.zal >= 1 ? 'open' : V.win.zal <= 0 ? 'closed' : 'moving', balcony: V.win.balcony >= 1 ? 'open' : V.win.balcony <= 0 ? 'closed' : 'moving' },
      cook: c ? { ph: c.ph, n: c.n, burnt: c.burnt, head: c.head } : null, wash: w ? { ph: w.ph, dx: w.dx + w.walk } : null, sinkWash: sinkWash ? { ph: sinkWash.ph } : null,
      pigeon: pig ? pig.st : null, pigeonAt: pig ? [Math.round(pig.x), Math.round(pig.y - 5)] : null, parcel: parcel && parcel.st !== 'open' ? parcel.st : null, parcelAt: parcel ? [Math.round(parcel.x), Math.round(parcel.y - 5)] : null,
      candles: V.candles, garland: V.garland, poster: V.poster, rack: V.rack.fall > 0.5 ? 'down' : 'up', sconces: V.bsc, plaster: plaster > 0,
      curtain: V.curtain >= 1 ? 'closed' : V.curtain <= 0 ? 'open' : 'moving', torsher: V.torsher, vacuum: vac ? 'go' : 'dock', vacRide: !!(vac && vac.ride), vacAt: [Math.round(V.vac.x), Math.round(V.vac.y)], fig: V.fig ? V.fig.id : null, knob: V.knob.st };
  }
  // Round 14b: the rack in Абибян's paws — fall 1 (flat) … 0 (upright), its angle follows; settle: the last push, a clank and a small wobble
  function rackSet(f, settle) { const r = V.rack; delete anim.rack; r.held = !settle; r.fall = Math.max(0, Math.min(1, f)); r.a = r.fall * 1.42; if (settle) { r.fall = 0; r.a = 0; anim.rack = { t: 0, dur: 0.7, wob: true }; sfx('clank'); } }
  function cookPose() { return cook ? cook.ph : null; }
  function mothTap() { if (!moth) { moth = { t: 0 }; sfx('buzz'); later(0.5, () => line('g_moth')); } HOME.lookAt(90, 40, 3); }
  function syncItems(it) {
    if (!it) return;
    if (!it.candles) V.candles = false;
    if (!it.commode_cand) V.commodeCand = false;
    if (!it.torsher) V.torsher = false;
    if (!it.garland) V.garland = 0;
  }
  const ids = () => [...new Set(Object.values(T).flat().map((e) => e[0]))]; // every gag there is (with everything bought)
  const active = () => !!(cook || wash || sinkWash || vac || pig || moth || fly || parcel || Object.keys(anim).length > 0);
  return { hit, update, draw, leave, info, ids, map, found, active, vacBody, knobPick, knobFix, sinkTap, sinkTurnOn, washTap, mothTap, ovenTap, syncItems, view: () => V, cooking: () => !!cook, cookGo, rackSet, cookPose, front: () => V.front, vacGo, vacTap, vacRiding: () => !!(vac && vac.ride),
    winClose, winOpen, winTap,
    _reset: () => { Object.assign(V.knob, { st: 'on', n: 0, nT: 0, w: 0, rot: 0, vrot: 0, bounces: 0 }); V.rad = { vib: 0, v: 0 }; V.bandaid = null; for (const id in anim) delete anim[id]; V.rack.held = false; timers = []; pig = null; moth = null; fly = null; plaster = 0; parcel = null; parcelPending = false; frontWant = 0; if (cook) cookEnd(false); wash = null; sinkWash = null; V.sinkWash = null; for (const r in WIN) Object.assign(WIN[r], { want: 0, _t: 0, pos: 0, vel: 0, h: 0 }); V.win.zal = V.win.balcony = 0; V.winH.zal = V.winH.balcony = 0; V.candles = false; V.commodeCand = false; V.commodeClock = 0; V.commodeFan = 0; V.whitebox = 0; V.garland = 0; V.poster = 0; V.rack = { a: 0, fall: 0, open: 0 }; V.bsc = true; last = null;
      curt.want = 0; curt.said = true; V.curtain = 0; if (vac) AUDIO.stop('vacuum'); vac = null; figSel = null; V.torsher = false; V.fig = null; V.router = V.linux = V.mask = V.fmouse = -1; V.vac = { x: VAC_PATH[0][0], y: VAC_PATH[0][1], on: false, t: 0 }; },
    _force: (o) => Object.assign(force, o), get t() { return t; } };
})();
