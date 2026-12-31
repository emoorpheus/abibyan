'use strict';
// ===== Friends: Пуся (kitchen sofa), Крот Монти (soil box on the balcony), Москит (bathroom) + bed pillows (Морковка, Перец) =====
// They live at home spots, sometimes visit Абибян (one at a time) and follow him between rooms. Tap → card: chat / special / duel.
const FRIENDS = (() => {
  const S = () => GAME.S, FD = DATA.FRIENDS, PL = DATA.PILLOW_LINES, IDS = DATA.FIDS.slice();
  const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const GY = ROOMS.GROUND;
  // where each friend lives and where visitors stand come from the rooms' own layout (ROOMS.spots: pusya/monty/mosq, visit, visitFly)
  const HOMES = {}, VSPOT = {}, VFLY = {};
  for (const r of DATA.ROOMS) { const sp = ROOMS.spots(r.id, {}) || {}; VSPOT[r.id] = sp.visit || [140, 274]; if (sp.visitFly) VFLY[r.id] = sp.visitFly; for (const id of IDS) if (sp[id]) HOMES[id] = { room: r.id, x: sp[id][0], y: sp[id][1], gy: sp[id][2] }; }
  const vspot = (f, r) => { const v = FLY[f.id] && VFLY[r] || VSPOT[r]; return [v[0], FLY[f.id] ? v[1] - (v[2] || FLYUP) : v[1], v[1]]; };
  const FLY = { mosq: 1 }, FLYUP = 62, SND = { pusya: 'mew', monty: 'mumble', mosq: 'buzz', zhuk: 'chirr' };
  // Round 7 #2: Жучок hangs on the key rack by his chain (no floor shadow, a gentle sway); the hook comes from the hall's layout
  const HOOK = {}; for (const r of DATA.ROOMS) { const sp = ROOMS.spots(r.id, {}) || {}; if (sp.zhukHook) HOOK.zhuk = { room: r.id, x: sp.zhukHook[0], y: sp.zhukHook[1] }; }
  // Round 12 #2: only while he is really at his place under the hook — on Абибян's fur (or anywhere else) he is unhooked, no chain stretched across the hall
  const hanging = (f) => !!HOOK[f.id] && f.mode === 'home' && f.room === HOOK[f.id].room && !f.path && !f.onFur && Math.hypot(f.x - HOMES[f.id].x, f.y - HOMES[f.id].y) < 2;
  const VISIT_GAP = 240e3, VISIT_LEN = 60, VISIT_EXT = 30, VISIT_MAX = 150, FIRST_VISIT = 60;
  let timers = []; const later = (d, fn, keep) => timers.push({ at: t + d, fn, room: HOME.room, keep: !!keep });
  let t = 0, scene = null, checkT = 5, lastRoom = null, greetT = 15, drawn = [], bub = null, kitC = null;
  let HEIST = null, PARTY = null;
  let heist = null, hGame = null, heistMoving = false, offerUntil = 0, offerT = 0;
  let party = null, forceCakeHeist = null;
  const fl = (id, text, pose) => ['f', text, pose || 'happy', id];
  function waitFor(cond, max) { let t0 = null; const fn = () => { if (t0 === null) t0 = t; if (!cond() && t - t0 < max && scene) { scene.q.unshift(fn); return 0.12; } return 0.1; }; return fn; }
  const F = {};
  for (const id of IDS) { const h = HOMES[id]; F[id] = { id, mode: 'home', room: h.room, x: h.x, y: h.y, gy: h.gy || h.y, path: null, pose: null, poseUntil: 0, talkUntil: 0, blinkT: rnd(2, 5), idleT: rnd(5, 10), until: 0, lastChat: -1, jy: 0, vy: 0, hopWait: 0, hopV: 0, dustT: 0, digPhase: -1, bob: 0, look: null, lookUntil: 0, headY: h.y - 40, since: 0, sx: 1, sy: 1, vsx: 0, vsy: 0, rot: 0, vrot: 0, ang: 0, vang: 0, trail: 0, ear: 0, earT: rnd(2, 5) }; }
  // pillows LIE on the bed (user: «положить на кровать и сделать меньше»): carrot on the blanket, pepper on top of her,
  // both with their heads toward the headboard; native art size (k 1 ≈ the baby's height). x/y = sprite anchor (bottom).
  const PK = 1, PIL = {
    carrot: { id: 'carrot', x: 26, y: 203, sh: 6, anim: null, mood: 'idle', moodUntil: 0, taps: [], held: false, holdT: 0, heartT: 0, funCD: 0, jig: 0, top: 174 },
    pepper: { id: 'pepper', x: 31, y: 188, anim: null, mood: 'idle', moodUntil: 0, taps: [], held: false, holdT: 0, heartT: 0, funCD: 0, jig: 0, top: 160 },
  };
  // asleep: he hugs the carrot across his chest (on top of the blanket, paws over her); the pepper sits up against the headboard by his head
  const NIGHT = { carrot: [28, 217], pepper: [10, 200] };

  // ---------- movement ----------
  function moveTo(f, x, y, sp, arc, then, seg) { const d = Math.hypot(x - f.x, y - f.y); f.path = { x0: f.x, y0: f.y, x1: x, y1: y, t: 0, dur: Math.max(0.15, d / sp), arc: arc || 0, then, first: !seg || seg.first !== false, last: !seg || seg.last !== false }; }
  function walkSegs(f, pts, sp, arc, then, idx = 0) {
    const pt = pts[idx], last = idx === pts.length - 1;
    moveTo(f, pt[0], pt[1], sp, last ? (arc || 0) : 0, last ? then : () => walkSegs(f, pts, sp, arc, then, idx + 1), { first: idx === 0, last });
  }
  const crossKitchen = (x0, y0, x1, y1) => Math.min(x0, x1) < 178 && Math.max(x0, x1) > 106 && (y0 < 266 || y1 < 266);
  const crossMonkey = (x0, y0, x1, y1) => {
    if (typeof HOME === 'undefined' || !HOME.mk) return false;
    const mx = HOME.mk.x, my = HOME.mk.y;
    if ((x0 - mx) * (x1 - mx) < 0 && Math.abs(x1 - x0) > 20) {
      const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
      return minY < my + 38 && maxY > my - 45;
    }
    return false;
  };
  function walkTo(f, x, y, sp, arc, then) {
    if (f.room === 'kitchen' && !FLY[f.id] && crossKitchen(f.x, f.y, x, y)) {
      const sp_ = sp || 55;
      const pts = f.y < 272 ? [[f.x, 272], [x, 272], [x, y]] : [[x, 272], [x, y]];
      walkSegs(f, pts, sp_, arc || 0, then);
      return;
    }
    if (!FLY[f.id] && f.room === HOME.room && crossMonkey(f.x, f.y, x, y)) {
      const sp_ = sp || 55;
      const mx = HOME.mk.x, my = HOME.mk.y;
      const detY = Math.min(296, Math.max(290, my + 38));
      const dir = Math.sign(x - f.x) || 1;
      const x1A = dir > 0 ? mx - 36 : mx + 36;
      const x1B = dir > 0 ? mx + 36 : mx - 36;
      const pts = ((dir > 0 && f.x < x1A) || (dir < 0 && f.x > x1A)) ? [[x1A, detY], [x1B, detY], [x, y]] : [[x1B, detY], [x, y]];
      walkSegs(f, pts, sp_, arc || 0, then);
      return;
    }
    moveTo(f, x, y, sp, arc, then);
  }
  const behindTable = () => IDS.some((id) => { const f = F[id]; return f.room === 'kitchen' && !f.onFur && f.y < 252 && f.x >= 106 && f.x <= 178; });
  function anchor(f) { if (f.mode === 'party') { const v = PARTY.pslot(f, f.room); return [v[0], v[1]]; } if (f.mode === 'visit' || f.mode === 'leave') { const v = vspot(f, f.room); return [v[0], v[1]]; } const h = HOMES[f.id]; return [h.x, h.y]; }
  function goHome(f) { const h = HOMES[f.id]; Object.assign(f, { shooing: false, fastLeave: false, onFur: false, plate: false, plateEat: false, ride: false, nap: false, mode: 'home', room: h.room, x: h.x, y: h.y, gy: h.gy || h.y, path: null, jy: 0, vy: 0, hopWait: 0, hopV: 0, dustT: 0, digPhase: -1, pose: null, poseUntil: 0, look: null, lookUntil: 0, sx: 1, sy: 1, vsx: 0, vsy: 0 }); if (f.id === 'zhuk' && Math.abs(f.vang) < 0.05) f.vang = 0.14; }
  function stepFriendSpring(f, tx, ty, tr, dt) {
    let rem = Math.min(0.1, dt);
    const kS = 240, cS = 18, kR = 200, cR = 16;
    while (rem > 1e-5) {
      const h = Math.min(1 / 60, rem);
      rem -= h;
      f.vsx += ((tx - f.sx) * kS - f.vsx * cS) * h;
      f.vsy += ((ty - f.sy) * kS - f.vsy * cS) * h;
      f.vrot += ((tr - f.rot) * kR - f.vrot * cR) * h;
      f.sx = Math.max(0.82, Math.min(1.22, f.sx + f.vsx * h));
      f.sy = Math.max(0.80, Math.min(1.22, f.sy + f.vsy * h));
      f.rot = Math.max(-0.16, Math.min(0.16, f.rot + f.vrot * h));
    }
    if (Math.abs(tx - f.sx) < 0.002 && Math.abs(f.vsx) < 0.01) { f.sx = tx; f.vsx = 0; }
    if (Math.abs(ty - f.sy) < 0.002 && Math.abs(f.vsy) < 0.01) { f.sy = ty; f.vsy = 0; }
    if (Math.abs(tr - f.rot) < 0.002 && Math.abs(f.vrot) < 0.01) { f.rot = tr; f.vrot = 0; }
  }
  function squishF(f, sx, sy, rot = 0) {
    if (!f) return;
    f.sx = Math.max(0.82, Math.min(1.22, sx));
    f.sy = Math.max(0.80, Math.min(1.22, sy));
    if (rot) f.rot = Math.max(-0.16, Math.min(0.16, rot));
  }
  function hop(f, v) {
    if (f.jy >= 0 && !FLY[f.id]) {
      if (!f.hopWait) { f.hopWait = 0.06; f.hopV = v; squishF(f, 1.12, 0.88); }
      else { f.hopV = Math.max(f.hopV || 0, v); }
    }
  }
  const visitorId = () => IDS.find((id) => F[id].mode === 'visit' || F[id].mode === 'leave') || null;

  // ---------- speech ----------
  function speakerPos(who) {
    const camY = HOME.camY || 0;
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    if (F[who]) { const f = F[who]; if (f.room !== HOME.room) return null; return { x: f.x, y: f.headY + ty - 3 - camY }; }
    const p = PIL[who]; if (!p || HOME.room !== 'zal') return null; return { x: p.x, y: p.top + ty - 3 - camY };
  }
  function fsay(who, text, kind) {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return 0;
    const p = speakerPos(who);
    if (!p) return 0;
    const cd = AUDIO.chat(kind || (F[who] ? FD[who].voice : who), text) || 0, dur = Math.max(cd, Math.max(2.4, 0.9 + text.length * 0.05));
    if (F[who]) { F[who].talkUntil = t + Math.max(0.35, cd); squishF(F[who], 1.06, 0.95); }
    UI.hideBubble(); bub = { who }; UI.fbubble(text, p.x, p.y, (dur + 1.2) * 1000);
    return dur;
  }
  // Text-only reaction bubble for friends & zal pillows (no voicebank lookup)
  function quip(who, text, mood, opts) {
    if (APP.scene !== 'home' && APP.scene !== 'boot') return 0;
    const p = speakerPos(who);
    if (!p) return 0;
    const o = opts || {};
    const dur = o.dur ? o.dur / 1000 : Math.max(2.3, 0.9 + text.length * 0.045);
    if (F[who]) {
      F[who].talkUntil = t + Math.min(1.4, dur);
      squishF(F[who], 1.07, 0.94);
    } else if (PIL[who]) {
      PIL[who].mood = who === 'carrot'
        ? (mood === 'happy' ? 'idle' : mood === 'scared' ? 'hide' : 'shy')
        : (mood === 'happy' ? 'wink' : 'proud');
      PIL[who].moodUntil = t + Math.max(1.8, dur);
    }
    if (!o.keepMonkey) UI.hideBubble();
    bub = { who };
    UI.fbubble(text, p.x, p.y, o.dur || Math.round(dur * 1000));
    return dur;
  }
  function reactAll(room, kind, cx, cy) {
    const present = [];
    for (const id of IDS) {
      const f = F[id];
      if (!f || f.room !== room) continue;
      present.push(id);
      if (cx !== undefined) f.look = [Math.sign(cx - f.x) || 1, 0];
      if (kind === 'ambush' || kind === 'shiv') {
        f.pose = kind === 'shiv' ? 'shy' : 'catch';
        f.poseUntil = t + 1.8;
        hop(f, kind === 'shiv' ? 58 : 72);
        squishF(f, 1.12, 0.89);
        if (typeof HOME !== 'undefined' && HOME.fx) {
          HOME.fx.spawn('drop', f.x + 8, f.headY + 2, { c: '#8ad8ff', vx: 10, vy: -16, g: 150, life: 0.45 });
        }
      } else if (kind === 'boogerHit' || kind === 'boogerHitNaked') {
        f.pose = 'shy';
        f.poseUntil = t + 1.6;
        squishF(f, 1.13, 0.88);
      } else if (kind === 'shoo') {
        f.pose = 'happy';
        f.poseUntil = t + 1.8;
        hop(f, 68);
        squishF(f, 0.92, 1.09);
      }
    }
    if (room === 'zal') {
      for (const pid of ['carrot', 'pepper']) {
        const pl = PIL[pid];
        if (!pl) continue;
        present.push(pid);
        pl.mood = pid === 'carrot'
          ? (kind === 'shoo' ? 'idle' : kind === 'shiv' ? 'hide' : 'shy')
          : (kind === 'shoo' ? 'wink' : 'proud');
        pl.moodUntil = t + 2.2;
      }
    }
    return present;
  }
  function reactOne(id, kind, cx, cy) {
    if (F[id]) {
      const f = F[id];
      if (cx !== undefined) f.look = [Math.sign(cx - f.x) || 1, 0];
      if (kind === 'boogerHit' || kind === 'hitMe') {
        f.pose = 'sulky'; f.poseUntil = t + 2.4;
        squishF(f, 1.15, 0.86);
        hop(f, 44);
      } else if (kind === 'cleaned' || kind === 'saved' || kind === 'shoo') {
        f.pose = 'happy'; f.poseUntil = t + 1.6;
        squishF(f, 0.92, 1.09);
        hop(f, 66);
      }
      return true;
    }
    if (PIL[id]) {
      const pl = PIL[id];
      pl.jig = 0.45;
      if (kind === 'boogerHit' || kind === 'hitMe') pl.mood = id === 'carrot' ? 'hide' : 'proud';
      else pl.mood = id === 'carrot' ? 'idle' : 'wink';
      pl.moodUntil = t + 2.2;
      return true;
    }
    return false;
  }
  function targetsInRoom(room) {
    const out = [];
    for (const id of IDS) {
      const f = F[id];
      if (!f || f.room !== room) continue;
      const oy = id === 'monty' ? -22 : id === 'pusya' ? -20 : id === 'mosq' ? -13 : -8;
      out.push({ id, kind: 'friend', x: f.x, y: f.y + f.jy + oy });
    }
    if (room === 'zal') {
      const asleep = S().sleeping && room === 'zal';
      for (const pid of ['carrot', 'pepper']) {
        const pl = PIL[pid];
        if (!pl) continue;
        const [px, py] = asleep ? NIGHT[pid] : [pl.x, pl.y];
        out.push({ id: pid, kind: 'pillow', x: px + 14, y: py - 16 });
      }
    }
    return out;
  }
  function leaveRoom(fromRoom) {
    UI.fhideBubble(); bub = null; offerUntil = 0;
    for (const id of IDS) {
      if (F[id].shooing) {
        F[id].shooing = false;
        F[id].fastLeave = false;
        if (guest && guest.id === id) guest = null;
        goHome(F[id]);
      }
    }
    timers = timers.filter((q) => q.keep || q.room !== fromRoom);
    if (hGame || !heist) {
      if (hGame || (scene && scene.shoo)) cancelScene();
      else {
        const v = visitorId();
        if (scene && scene.id !== v) cancelScene();
      }
    } else if (heist && !heistMoving) {
      cancelScene();
    }
    if (!heist && F.zhuk && (F.zhuk.ride || F.zhuk.onFur)) goHome(F.zhuk);
  }
  let cardT = null;
  function onLeaveHome() {
    if (cardT) { clearTimeout(cardT); cardT = null; }
    UI.fhideBubble(); bub = null; offerUntil = 0; timers = [];
    if (party) PARTY.endParty();
    cancelScene();
    if (heist || hGame) HEIST.endHeist();
    if (F.zhuk && (F.zhuk.ride || F.zhuk.onFur)) goHome(F.zhuk);
  }
  function monkeySay(text, mood) { if (S().sleeping || (APP.scene !== 'home' && APP.scene !== 'boot')) return 0; UI.fhideBubble(); bub = null; const d = HOME.say(text, mood) || 1.8; return Math.max(2.2, d); }

  // ---------- scenes: queue of ['f'|'a', text, mood] lines, ['w', sec] waits and step functions (return seconds to wait) ----------
  function run(id, lines, onEnd, opts) { scene = { id, q: lines.slice(), wait: (opts && typeof opts.wait === 'number') ? opts.wait : 0.45, onEnd, lineT: t, shoo: !!(opts && opts.shoo), isLine: false, onCancel: opts && opts.onCancel }; }
  function cancelScene() {
    if (cardT) { clearTimeout(cardT); cardT = null; }
    if (!scene) return;
    const sid = scene.id, onCancel = scene.onCancel;
    if (F[sid]) {
      F[sid].onFur = false;
      F[sid].ride = false;
      F[sid].plate = false;
      F[sid].plateEat = false;
      F[sid].carryCake = null;
      if (F[sid].mode === 'home' && F[sid].room === HOMES[sid].room) {
        const a = anchor(F[sid]);
        if (Math.hypot(F[sid].x - a[0], F[sid].y - a[1]) > 6) {
          walkTo(F[sid], a[0], a[1], FLY[sid] ? 70 : 60, 0);
        }
      }
    }
    scene = null;
    if (typeof AUDIO !== 'undefined' && AUDIO.hush) AUDIO.hush();
    if (typeof HOME !== 'undefined' && HOME.stopTalk) HOME.stopTalk(false);
    UI.fhideBubble(); bub = null;
    if (heist || hGame) HEIST.endHeist();
    if (!heist && F.zhuk && (F.zhuk.ride || F.zhuk.onFur)) goHome(F.zhuk);
    if (onCancel) onCancel();
  }
  const shooWalk = () => { for (let i = 0; i < IDS.length; i++) { const q = F[IDS[i]]; if (q && q.shooing && q.path) return q; } return null; };
  function sceneActive() { return (!!scene || !!shooWalk()) && !UI.hasModal(); }
  function tapScene() {
    if (UI.hasModal()) return false;
    if (party && party.heist && !party.heist.done) {
      party.heist.done = true; party.heist.ph = 'done';
      if (typeof UI !== 'undefined' && UI.chideBubble) UI.chideBubble();
      return true;
    }
    if (scene) {
      if (!scene.isLine && !scene.shoo) return false;
      const guard = scene.shoo ? 0.25 : 0.35;
      if (scene.lineT && (t - scene.lineT < guard)) return true;
      if (typeof AUDIO !== 'undefined' && AUDIO.hush) AUDIO.hush();
      if (typeof HOME !== 'undefined' && HOME.stopTalk) HOME.stopTalk(false);
      if (scene.q.length === 0) { UI.fhideBubble(); bub = null; }
      scene.wait = 0;
      sceneTick(0);
      return true;
    }
    const sw = shooWalk();
    if (sw) {
      sw.fastLeave = true;
      return true;
    }
    return false;
  }
  function sceneTick(dt) {
    if (!scene || UI.hasModal()) return; scene.wait -= dt; if (scene.wait > 0) return;
    const l = scene.q.shift();
    if (!l) { const s = scene; scene = null; if (s.onEnd) s.onEnd(); return; }
    scene.lineT = t; scene.isLine = false;
    if (typeof l === 'function') { const w = l(); scene.wait = typeof w === 'number' ? w : 0.35; return; }
    if (l[0] === 'w') { scene.wait = l[1]; return; }
    scene.isLine = true;
    const f = F[(l[0] === 'f' && l[3]) || scene.id]; // party scenes: ['f', text, pose, who]
    if (l[0] === 'f') { if (!f || f.room !== HOME.room) { scene.wait = 0.1; return; } const d = fsay(f.id, l[1]); if (l[2]) { f.pose = l[2]; f.poseUntil = t + d + 1.2; } HOME.lookAt(f.x, f.headY, d + 0.5); scene.wait = Math.max(2.6, d + 0.5); return; }
    if (f) HOME.lookAt(f.x, f.headY, 3); const d = monkeySay(l[1], l[2]);
    for (const q of f ? [f] : IDS.map((k) => F[k]).filter((q) => q.room === HOME.room)) { q.look = [Math.sign(HOME.mk.x - q.x), 0]; q.lookUntil = t + 3; }
    scene.wait = Math.max(2.6, Math.max(d, 0.7 + l[1].length * 0.045) + 0.5);
  }

  // ---------- chat / specials ----------
  function pickSeqBag(store, key, len) {
    if (len <= 1) return 0;
    const bags = store._bags || (store._bags = {});
    const last = store._bagLast || (store._bagLast = {});
    let bag = bags[key];
    if (!Array.isArray(bag) || !bag.length) {
      bag = [];
      for (let i = 0; i < len; i++) bag.push(i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === last[key]) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      bags[key] = bag;
    }
    const idx = bag.pop();
    last[key] = idx;
    return idx;
  }
  const pickVal = (v) => Array.isArray(v) ? pick(v) : v;
  function extend(f) { if (f.mode === 'visit') f.until = Math.min(f.since + VISIT_MAX, Math.max(f.until, t + VISIT_EXT)); }
  function chat(id) {
    const f = F[id], L = FD[id].chat, fr = S().friends || (S().friends = {});
    const i = pickSeqBag(fr, 'chat_' + id, L.length);
    f.lastChat = i;
    extend(f); GAME.friendChat(id); for (let k = 0; k < 3; k++) HOME.fx.spawn('heart', (f.x + HOME.mk.x) / 2 + rnd(-10, 10), f.headY + rnd(0, 12), { vy: -20, life: 1.1, wob: 5 });
    run(id, L[i]);
  }
  function spLeftTxt(ms) { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + ' ч ' + (m % 60) + ' мин' : m + ' мин'; }
  function shoulder() { const mk = HOME.mk, sp = mk.sp; if (!sp) return [mk.x - 16, mk.y - 44]; const b = sp.body; return [mk.x + b.x - b.rx * 0.75, mk.y + b.y - b.ry * 0.55]; }
  function special(id) {
    const s = S(), Fd = FD[id], f = F[id];
    if (GAME.friendship(id).mood === 'sulky') { f.look = [-Math.sign(HOME.mk.x - f.x) || 1, 0]; f.lookUntil = t + 2.5; AUDIO.play('nope'); run(id, [['f', Fd.eat.sulk], ['a', pick(DATA.LINES.fSulk), 'sad']]); return 'sulk'; }
    if (GAME.spLeft(id) > 0) { run(id, [['f', Fd.spCd]]); return 'cd'; }
    if (id === 'mosq' && s.st.energy > 85) { run(id, [['f', Fd.spFull]]); return 'full'; }
    if (id === 'zhuk' && s.st.clean > 85) { run(id, [['f', Fd.spFull]]); return 'full'; }
    extend(f);
    const back = () => {
      const a = anchor(f);
      walkTo(f, a[0], a[1], FLY[id] ? 70 : 60, FLY[id] ? 0 : (Math.abs(a[1] - f.y) > 20 ? 18 : 0));
      return (f.path ? f.path.dur : 1.2) + 0.15;
    };
    const ensureBack = () => {
      const a = anchor(f);
      if (Math.hypot(f.x - a[0], f.y - a[1]) > 5) walkTo(f, a[0], a[1], FLY[id] ? 70 : 60, 0);
    };
    if (id === 'pusya') {
      run(id, [
        ...Fd.spGo,
        () => {
          AUDIO.play('purr');
          const side = f.x <= HOME.mk.x ? -1 : 1;
          const tx = HOME.mk.x + side * 12;
          moveTo(f, tx, GY + 2, 75, 0);
          f.look = [side < 0 ? 1 : -1, 0];
          f.lookUntil = t + 5.0;
          return (f.path ? f.path.dur : 0.4) + 0.15;
        },
        () => {
          const side = f.x <= HOME.mk.x ? -1 : 1;
          f.look = [side < 0 ? 1 : -1, 0];
          f.lookUntil = t + 5.0;
          f.pose = 'knead';
          f.poseUntil = t + 4.2;
          f.onFur = true;
          AUDIO.play('purr');
          HOME.act('massage', { keep: true, dur: 4.5 });
          const contactX = HOME.mk.x + (side < 0 ? -4 : 4);
          const contactY = HOME.mk.y - 14;
          for (let k = 0; k < 11; k++) {
            later(k * 0.35, () => {
              if (f.pose !== 'knead') return;
              HOME.fx.spawn('heart', contactX + rnd(-5, 5), contactY + rnd(-8, 8), { vy: -20, life: 1.1, wob: 4 });
              HOME.fx.spawn('spark', contactX + rnd(-4, 4), contactY + rnd(-5, 5), { vy: -14, life: 0.5 });
              if (k === 3 || k === 7) AUDIO.play('purr');
              if (k % 2 === 0) AUDIO.play('pop');
            });
          }
          return 4.2;
        },
        () => {
          f.onFur = false;
          GAME.friendSpecial(id);
          gain('+12', 'energy');
          gain('+10', 'fun');
          AUDIO.play('happy');
          f.pose = 'happy';
          f.poseUntil = t + 1.2;
          HOME.act('hop');
          later(0.3, () => {
            HOME.say(pick((DATA.LINES && DATA.LINES.massage) || ['М-м-м, кайф!', 'Как приятно!', 'Шпашибо, Пушя!', 'Вот это машшаж!']), 'happy');
          });
          const backX = HOME.mk.x + (f.x <= HOME.mk.x ? -26 : 26);
          walkTo(f, backX, GY + 2, 75, 0);
          return 2.6;
        },
        ...Fd.spDone,
        back
      ], () => { f.onFur = false; ensureBack(); });
    } else if (id === 'zhuk') {
      // «Щёточка»: hops off the hook onto his shoulder, scurries over the fur (shoulder → tummy → other side → head), sparkles; he laughs (ticklish)
      const fur = () => { const mk = HOME.mk, ht = HOME.headTop(), h = mk.y - ht; return [[-0.3, 0.42], [-0.12, 0.7], [0.2, 0.62], [0.3, 0.4], [0.05, 0.12]].map(([dx, dy]) => [mk.x + dx * h * 0.62, ht + dy * h + 9]); };
      const step = (i) => () => { const q = fur()[i]; f.onFur = true; f.pose = 'brush'; f.poseUntil = t + 9; moveTo(f, q[0], q[1], 70, i ? 4 : 26); AUDIO.play('brush'); for (let k = 0; k < 4; k++) HOME.fx.spawn('spark', q[0] + rnd(-8, 8), q[1] - rnd(0, 10), { vy: -18, life: 0.6 }); if (i === 1) HOME.face('happy', 'smile', 3, { blush: 1 }); return f.path.dur + 0.12; };
      run(id, [...Fd.spGo, () => { AUDIO.play('jingle'); hop(f, 80); return 0.2; }, step(0), step(1), step(2), step(3), step(4),
        () => { GAME.friendSpecial(id); gain('+25', 'clean'); HOME.act('hop'); AUDIO.play('chirr'); for (let k = 0; k < 10; k++) HOME.fx.spawn('spark', HOME.mk.x + rnd(-24, 24), HOME.mk.y - rnd(10, 80), { vy: -26, life: 0.8 }); return 0.4; },
        ...Fd.spDone, () => { f.poseUntil = 0; f.onFur = false; return back(); }], ensureBack);
    } else if (id === 'monty') {
      run(id, [...pick(Fd.stories), () => { GAME.friendSpecial(id); gain('+14', 'fun'); HOME.act('hop'); return 0.2; }, ...Fd.spDone], ensureBack);
    } else {
      run(id, [...Fd.spGo, () => { const [sx, sy] = shoulder(); moveTo(f, sx - 7, sy + 23, 80, 0); return f.path.dur + 0.1; },
        () => { f.pose = 'bite'; f.poseUntil = t + 0.9; AUDIO.play('bite'); HOME.face('wide', 'o', 0.6); const [sx, sy] = shoulder(); HOME.fx.spawn('ring', sx, sy, { r0: 2, r1: 10, life: 0.35, c: '#ffffff' });
          later(0.18, () => { if (f.room !== HOME.room) return; AUDIO.play('puk'); UI.hideBubble(); const q = speakerPos(id); if (q) { bub = { who: id }; UI.fbubble(Fd.spPuk, q.x, q.y, 1500); } }); return 0.9; }, // Round 7 #1: «Пук!» in a text bubble, not only the sound
        () => { GAME.friendSpecial(id); gain('+35', 'energy'); HOME.hop(130); for (let k = 0; k < 10; k++) HOME.fx.spawn('spark', HOME.mk.x + rnd(-24, 24), HOME.mk.y - rnd(10, 80), { vy: -30, life: 0.8 }); return 0.5; },
        ...Fd.spDone, back], ensureBack);
    }
    return 'ok';
  }
  function gain(txt, icon) { const ht = HOME.headTop(), ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; UI.float(HOME.mk.x + 30, ht + ty - (HOME.camY || 0), txt, UI.I(icon)); AUDIO.play('happy'); }

  // ---------- visits ----------
  function canVisit() { const s = S(); return !visitorId() && !scene && !party && !guest && !heist && !s.sleeping && APP.scene === 'home' && !DASHA.busy() && !UI.hasModal() && !UI.sheetOpen && t >= FIRST_VISIT && Date.now() - (s.friends.visitAt || 0) >= VISIT_GAP; }
  function tryVisit(needed) { // needed: only a friend he needs right now (tired / bored / dirty); else also the random drop-ins
    if (!canVisit()) return false; const s = S(), r = HOME.room, c = [];
    if (s.st.energy < 30 && GAME.spLeft('mosq') <= 0) c.push('mosq');
    if (s.st.fun < 35) c.push('pusya');
    if (s.st.clean < 30 && GAME.spLeft('zhuk') <= 0) c.push('zhuk');
    if (!needed && Math.random() < 0.05) c.push('monty');
    if (!needed) for (const id of IDS) if ((s.friends[id] || {}).lv >= 3 && Math.random() < 0.04) c.push(id);
    const ok = c.filter((id) => HOMES[id].room !== r); return ok.length ? startVisit(ok[0]) : false;
  }
  // the flat is a line (balcony – kitchen – hall – zal – bath, as the arrows go): a friend walks in from the side of the room he comes from
  // (his own room when he visits, the room Абибян has just left when he follows). Round 6 B: the hall has no doors to the zal / bath any
  // more, so there too they simply come in from the edge (zal & bath → right, kitchen & balcony → left). The front door is not for friends.
  const ORDER = DATA.ROOMS.map((q) => q.id), idx = (q) => ORDER.indexOf(q);
  function enterRoom(f, r, fast, from, to) {
    from = from || HOMES[f.id].room; const v = to || vspot(f, r), sp = fast ? 95 : 55;
    f.room = r; f.gy = v[2]; f.jy = 0; f.vy = 0;
    const fromR = idx(from) > idx(r);
    f.x = fromR ? 206 : -26;
    if (r === 'kitchen' && !FLY[f.id] && fromR && v[0] < 178) {
      f.y = 272;
      walkTo(f, v[0], v[1], sp, 0, null);
      return Math.abs(f.x - v[0]) / sp + Math.abs(272 - v[1]) / sp;
    }
    f.y = v[1];
    walkTo(f, v[0], v[1], sp, 0, null); return f.path ? f.path.dur : 0.5;
  }
  function startVisit(id) {
    const f = F[id], r = HOME.room; if (HOMES[id].room === r || visitorId()) return false;
    f.mode = 'visit'; f.since = t; f.until = t + VISIT_LEN; S().friends.visitAt = Date.now(); GAME.save();
    const d = enterRoom(f, r), lv = GAME.friendship(id).lv, g = lv >= 1 && GAME.giftToday(id) < (lv >= 3 ? 2 : 1) && Math.random() < 0.5; if (g) S().friends[id].gn++;
    const vList = FD[id].visits && FD[id].visits.length ? FD[id].visits : [FD[id].visit];
    const vScene = vList[pickSeqBag(S().friends || (S().friends = {}), 'visit_' + id, vList.length)];
    ALBUM.moment('friend:' + id, { title: FD[id].name + ' в гостях', delay: d + 1.6, room: r }); AUDIO.play(SND[id]); run(id, [['w', d + 0.2], ...vScene, ...(g ? [() => { gift(id); return 2.4; }] : [])]); return true;
  }
  function goAway(f) {
    if (f.mode !== 'leave') return; const home = HOMES[f.id].room, out = idx(home) < idx(f.room) ? -30 : 210, sp = 60;
    walkTo(f, out, FLY[f.id] ? f.y : (f.room === 'kitchen' && out > 180 ? 272 : f.y), sp, 0, () => goHome(f));
  }
  let lastShoo = null;
  function canShoo(id) {
    const f = F[id];
    if (!f || f.shooing || heist || party || (scene && scene.id !== 'fchat') || S().sleeping) return false;
    if (f.room === HOMES[id].room) return false;
    return f.mode === 'visit' || (f.mode === 'guest' && guest && guest.id === id && guest.ph === 'there');
  }
  function pickShooExcuse() {
    const pool = DATA.SHOO_EXCUSES && DATA.SHOO_EXCUSES.length ? DATA.SHOO_EXCUSES : ['Ой, мне пора по делам!'];
    const fr = S().friends || (S().friends = {});
    if (!Array.isArray(fr.shooBag) || !fr.shooBag.length) {
      const idx = pool.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      if (idx.length > 1 && idx[idx.length - 1] === fr.shooLast) { [idx[0], idx[idx.length - 1]] = [idx[idx.length - 1], idx[0]]; }
      fr.shooBag = idx;
    }
    const pickIdx = fr.shooBag.pop();
    fr.shooLast = pickIdx;
    return pool[pickIdx] || pool[0];
  }
  function shoo(id) {
    if (!canShoo(id)) return false;
    const f = F[id];
    const wasGuest = !!(guest && guest.id === id);
    if (scene && scene.id === 'fchat') cancelScene();
    const drop = GAME.friendPenalty ? GAME.friendPenalty(id, 4) : 0;
    const excuse = pickShooExcuse();
    const reply = pick((DATA.SHOO_REACT && DATA.SHOO_REACT[id]) || ['Ладно, пошёл домой!']);
    lastShoo = { id, excuse, reply, drop };
    f.shooing = true;
    f.fastLeave = false;
    f.mode = 'leave';
    if (drop > 0) {
      const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
      UI.float(f.x, (f.headY || f.y - 28) + ty - (HOME.camY || 0), '−' + drop, UI.I('heart'));
    }
    const finish = () => {
      f.shooing = false;
      f.fastLeave = false;
      if (wasGuest && guest && guest.id === id) guest = null;
      goHome(f);
    };
    const startWalkOut = () => {
      if (!f.shooing) return;
      UI.fhideBubble(); bub = null;
      if (f.room !== HOME.room) { finish(); return; }
      const hm = HOMES[id].room, out = idx(hm) < idx(f.room) ? -30 : 210, sp = FLY[id] ? 70 : 60;
      walkTo(f, out, FLY[id] ? f.y : (f.room === 'kitchen' && out > 180 ? 272 : f.y), sp, 0, finish);
    };
    run(id, [
      () => {
        if (!f.shooing) return 0;
        if (HOME.lookAt) HOME.lookAt(f.x, f.headY || f.y - 24, 3.2);
        if (HOME.act) HOME.act('shrug');
        f.look = [Math.sign(HOME.mk.x - f.x) || 1, 0];
        f.lookUntil = t + 4.0;
        const d = monkeySay(excuse);
        return Math.max(2.6, Math.max(d, 0.7 + excuse.length * 0.045) + 0.55);
      },
      () => {
        if (!f.shooing) return 0;
        if (f.room !== HOME.room) return 0;
        f.pose = 'sulky'; f.poseUntil = t + 3.0;
        squishF(f, 0.94, 1.07);
        const d = fsay(id, reply);
        if (HOME.lookAt) HOME.lookAt(f.x, f.headY || f.y - 24, d + 0.5);
        return Math.max(2.4, d + 0.5);
      },
    ], startWalkOut, { wait: 0, shoo: true, onCancel: finish });
    sceneTick(0);
    GAME.save();
    return true;
  }
  function leave(f, quiet) {
    if (f.mode !== 'visit') return; f.mode = 'leave'; if (scene && scene.id === f.id) cancelScene();
    const go = () => goAway(f);
    if (quiet || f.room !== HOME.room) go(); else { fsay(f.id, FD[f.id].bye); f.pose = 'happy'; f.poseUntil = t + 1; later(0.9, go); }
  }
  // ---------- Round 15: the friends visit each other (Жучок ↔ Пуся, Москит ↔ Монти) and talk among themselves ----------
  // the guest leaves his room at the side of his friend's room (off the hook / the sofa / out of the box first), sits next to the friend,
  // they talk in turns (Абибян looks at whoever speaks and says something; a tap on them — he joins in), then the guest says bye and goes
  // back the same way. Unseen it just takes a while; at the guest's home Абибян misses him («А где Жучок? Наверное, у Пуси!»).
  const PAIR = { zhuk: 'pusya', pusya: 'zhuk', mosq: 'monty', monty: 'mosq' }, PAIRS = { zhuk: ['pusya', 'monty', 'mosq'], pusya: ['zhuk', 'monty', 'mosq'], mosq: ['monty', 'pusya', 'zhuk'], monty: ['mosq', 'pusya', 'zhuk'] }, FC = DATA.FCHAT, GUEST_LEN = 45, GUEST_GAP = 150;
  const GSPOT = { zhuk: [60, 244], pusya: [130, 262], mosq: [74, 222, 256], monty: [36, 286] }, WALKY = { zhuk: 250, pusya: 246, monty: 270 };
  let guest = null, guestT = 90;
  const gspot = (id) => { const v = GSPOT[id]; return [v[0], v[1], v[2] || v[1]]; };
  const babble = () => !!GAME.ageDef().babble;
  function startGuest(id, targetHost) {
    const host = targetHost || PAIR[id];
    if (id === 'pusya' && host === 'monty' && ROOMS.phase() === 'night') return false;
    const f = F[id], h = host && F[host]; if (!h || guest || party || heist || visitorId() || f.mode !== 'home' || h.mode !== 'home' || f.onFur || f.path || S().sleeping) return false;
    const room = HOMES[host].room, from = HOMES[id].room; if (scene && (scene.id === id || scene.id === host)) cancelScene();
    guest = { id, host, room, from, ph: 'go', until: t + GUEST_LEN, n: 0 }; guestT = t + GUEST_LEN + GUEST_GAP; f.mode = 'guest';
    if (HOME.room === from) { // seen leaving
      const out = idx(room) < idx(from) ? -30 : 210, sp = FLY[id] ? 70 : 60;
      let gy = FLY[id] ? f.y : WALKY[id] || 250;
      if (from === 'kitchen' && !FLY[id] && out > 180) gy = 272;
      const go = () => walkTo(f, out, gy, sp, 0, arrive);
      if (!FLY[id] && Math.abs(f.y - gy) > 3) walkTo(f, f.x + (out < 0 ? -6 : 6), gy, 110, 9, go); else go();
      AUDIO.play(SND[id]); f.pose = 'happy'; f.poseUntil = t + 1;
    } else arrive();
    return true;
  }
  function arrive() {
    const g = guest; if (!g) return; const f = F[g.id], v = gspot(g.id); g.ph = 'there';
    if (HOME.room === g.room) { const d = enterRoom(f, g.room, false, g.from, v); AUDIO.play(SND[g.id]); later(d + 0.3, startChat); return; }
    Object.assign(f, { room: g.room, x: v[0], y: v[1], gy: v[2], path: null, jy: 0, vy: 0 });
    if (HOME.room === g.from) later(0.4, () => { if (guest === g && HOME.room === g.from && !scene) { if (babble()) AUDIO.play('giggle'); else monkeySay(pick(DATA.LINES['fc_away_' + g.id] || ['Ушёл в гошти!'])); } });
  }
  function lookEach(g) { const a = F[g.id], b = F[g.host]; if (a.room !== b.room) return 0.05; a.look = [Math.sign(b.x - a.x) || 1, 0]; b.look = [Math.sign(a.x - b.x) || 1, 0]; a.lookUntil = b.lookUntil = t + 4; return 0.05; }
  function startChat() {
    const g = guest; if (!g || g.ph !== 'there' || HOME.room !== g.room || scene || party || S().sleeping || UI.hasModal() || g.n >= 2) return;
    const fs = S().friends[g.id] || (S().friends[g.id] = {});
    let D = FC[g.id + '>' + g.host] || [];
    if (ROOMS.phase() === 'night') {
      D = D.filter((dl) => !dl.some(([who, text]) => /солн/i.test(text)));
    }
    const i = pickSeqBag(S().friends || (S().friends = {}), 'fc_' + g.id + '_' + g.host, D.length), dl = D[i] || []; fs.fci = i + 1;
    const L = [];
    dl.forEach(([who, text, pose], k) => { L.push(() => lookEach(g), fl(who, text, pose || 'idle')); if (k === 1) L.push(babble() ? () => { AUDIO.play('giggle'); HOME.face('happy', 'smile', 1); return 0.7; } : ['a', pick(DATA.LINES.fc_peek), 'happy']); });
    g.until = Math.max(g.until, t + 25);
    run('fchat', L, () => { if (guest !== g) return; g.n++; if (HOME.room === g.room) g.until = Math.min(g.until, t + 1.6); });
  }
  function joinChat(id) { // a tap on one of them while they talk: Абибян asks to join, the friend answers, everybody's happy
    const g = guest; if (!g || g.joined) return false; g.joined = true;
    const lines = [babble() ? () => { AUDIO.play('giggle'); HOME.hop(60); return 0.8; } : ['a', pick(DATA.LINES.fc_join), 'happy'], () => lookEach(g), fl(id, pickVal(FC.join[id]) || 'Ура!', 'happy'),
      () => { for (const q of [F[g.id], F[g.host]]) { hop(q, 80); HOME.fx.spawn('heart', q.x, q.headY - 2, { vy: -18, life: 1.1, wob: 4 }); } HOME.face('happy', 'smile', 1.4); return 0.8; }];
    GAME.stat('fun', 4); AUDIO.play('happy');
    if (scene && scene.id === 'fchat') scene.q.unshift(...lines); else run('fchat', lines, () => { if (guest === g && HOME.room === g.room) g.until = Math.min(g.until, t + 1.6); });
    g.until = Math.max(g.until, t + 12); return true;
  }
  function guestLeave() {
    const g = guest; if (!g || g.ph !== 'there') return; const f = F[g.id]; g.ph = 'back'; if (scene && scene.id === 'fchat') cancelScene();
    if (HOME.room !== g.room) { comeHome(); return; }
    const d = fsay(g.id, pickVal(FC.bye[g.id]) || 'Пока!'); f.pose = 'happy'; f.poseUntil = t + 1; lookEach(g);
    later(Math.min(1.4, d + 0.2), () => {
      if (guest !== g || f.room !== g.room) return;
      const out = idx(g.from) < idx(g.room) ? -30 : 210, sp = FLY[g.id] ? 70 : 60;
      walkTo(f, out, FLY[g.id] ? f.y : (g.room === 'kitchen' && out > 180 ? 272 : f.y), sp, 0, comeHome);
    });
  }
  function comeHome() {
    const g = guest; if (!g) return; const f = F[g.id], hm = HOMES[g.id];
    if (HOME.room !== g.from) { goHome(f); guest = null; return; }
    const sp = FLY[g.id] ? 70 : 55, fromR = idx(g.room) > idx(g.from);
    let gy = FLY[g.id] ? hm.y : WALKY[g.id] || 250;
    if (g.from === 'kitchen' && !FLY[g.id] && fromR && hm.x < 178) gy = 272;
    f.room = g.from; f.x = fromR ? 206 : -26; f.y = gy; f.gy = hm.gy || hm.y; f.jy = 0; f.vy = 0; g.ph = 'home';
    const done = () => { goHome(f); if (guest === g) guest = null; };
    walkTo(f, hm.x, gy, sp, 0, () => { if (Math.abs(gy - hm.y) > 3) moveTo(f, hm.x, hm.y, 130, 10, done); else done(); });
  }
  function guestTick() {
    const g = guest; if (!g) return; const f = F[g.id];
    if (S().sleeping) { goHome(f); guest = null; return; }
    if (g.ph === 'there' && t > g.until && !(scene && scene.id === 'fchat') && !f.path && !UI.hasModal()) guestLeave();
  }
  function tryGuest() {
    if (guest || !canVisit() || t < guestT || Math.random() > 0.3) return false;
    const r = HOME.room;
    if (Math.random() < 0.7) {
      const ids = IDS.filter((id) => PAIR[id] && F[id].mode === 'home' && F[PAIR[id]].mode === 'home'), seen = ids.filter((id) => HOMES[PAIR[id]].room === r || HOMES[id].room === r);
      const id = (seen.length && Math.random() < 0.85) ? pick(seen) : ids.length ? pick(ids) : null; return id ? startGuest(id, PAIR[id]) : false;
    }
    const ids = IDS.filter((id) => F[id].mode === 'home'); const id = ids.length ? pick(ids) : null; if (!id) return false;
    const hosts = (PAIRS[id] || []).filter((h) => F[h].mode === 'home'); if (!hosts.length) return false;
    return startGuest(id, pick(hosts));
  }
  function onGuestRoom(r, prev) { // returns true when the guest takes over this room (no greeting then)
    const g = guest; if (!g) return false; const f = F[g.id];
    if (f.room === prev && f.path && g.ph === 'go') { f.path = null; arrive(); } // he was walking out in front of us
    else if (f.room === prev && g.ph === 'back') { f.path = null; comeHome(); }
    else if (g.ph === 'home' && f.room === prev) { goHome(f); guest = null; return false; }
    if (!guest) return false;
    if (g.ph === 'there' && r === g.room) { g.until = Math.max(g.until, t + 20); later(0.8, startChat); return true; }
    if (g.ph === 'there' && r === g.from && !g.missed) { g.missed = true; later(0.9, () => { if (guest === g && HOME.room === r && !scene && !S().sleeping) { if (babble()) HOME.face('sad', null, 1); else monkeySay(pick(DATA.LINES['fc_miss_' + g.id] || ['А где он?'])); } }); return true; }
    return g.ph === 'home' && r === g.from;
  }
  function pairTalk() { // a party line pair: one friend speaks to another by name, that one answers
    const D = (FC.party || []).filter((d) => d.every(([who]) => F[who] && F[who].mode === 'party')); if (!D.length) return [];
    const dl = pick(D), [a, b] = [dl[0][0], dl[1][0]], look = () => { const A = F[a], B = F[b]; A.look = [Math.sign(B.x - A.x) || 1, 0]; B.look = [Math.sign(A.x - B.x) || 1, 0]; A.lookUntil = B.lookUntil = t + 4; return 0.05; };
    return [look, ...dl.map(([who, text, pose]) => fl(who, text, pose || 'happy'))];
  }
  function onRoom(r, prev) {
    if (cardT) { clearTimeout(cardT); cardT = null; }
    UI.fhideBubble(); bub = null;
    if (heist) { if (F.zhuk.ride) F.zhuk.room = r; return; } // Round 15b #3: on a heist nobody greets (Жучок rides along)
    if (F.zhuk && (F.zhuk.ride || F.zhuk.onFur)) goHome(F.zhuk);
    if (party) { PARTY.endParty(); UI.toast('Вечеринка закончилась — друзья разошлись по домам', UI.I('balloon')); }
    for (const id of IDS) if (F[id].mode === 'leave') goHome(F[id]);
    const v = visitorId();
    if (scene && scene.id !== v) cancelScene();
    if (v) {
      const f = F[v]; if (f.mode === 'leave') { goHome(f); }
      else if (r === HOMES[v].room) { goHome(f); if (scene) cancelScene(); later(0.7, () => { if (HOME.room === r && APP.scene === 'home') { fsay(v, pick(FD[v].hi)); F[v].pose = 'happy'; F[v].poseUntil = t + 1; } }); }
      else enterRoom(f, r, true, prev);
      return;
    }
    if (onGuestRoom(r, prev)) return;
    const id = IDS.find((k) => HOMES[k].room === r && F[k].mode === 'home');
    if (id && t > greetT && !S().sleeping && (greetNow || Math.random() < 0.5)) { // Round 8: he calls the friend by name (his own recording), the friend answers
      greetNow = false; greetT = t + 60; const ok = () => HOME.room === r && !scene && APP.scene === 'home' && !UI.hasModal();
      later(0.6, () => { if (!ok() || HOME.trip || F[id].mode !== 'home') return; const f = F[id]; f.look = [Math.sign(HOME.mk.x - f.x) || 1, 0]; f.lookUntil = t + 1.5; if (!HOME.busy || !HOME.busy()) HOME.act('wave', { filler: 1 }); monkeySay(pick(CALL[id][GAME.ageDef().babble ? 0 : 1]), 'happy'); });
      later(2.1, () => { if (ok() && F[id].mode === 'home') { fsay(id, pick(FD[id].hi)); F[id].pose = ({ pusya: 'nuzzle', monty: 'peekPop', mosq: 'loop', zhuk: 'hover' }[id]) || 'happy'; F[id].poseUntil = t + 1.4; } });
    }
    if (r === HOMES.zhuk.room && t >= offerT && HEIST.heistOK() && Math.random() < 0.3) { offerT = t + 600; later(3.9, HEIST.offer); } // Round 15b #3: sometimes Жучок whispers «есть дело…»
  }
  // the lines he calls them by (neural TTS: SPEECH.lines); [little ones, the rest]
  const CALL = { pusya: [['Пуся, как я рад!'], ['Привет, Пуся, как дела?']], monty: [['Монти!'], ['Привет, Монти!']], mosq: [['Доктор Москит!'], ['Доктор Москит, а вы болеете?']], zhuk: [['Жучок, привет, малыш!'], ['Ты красавчик, Жучок!']] };
  let greetNow = false;

  // ---------- per-frame ----------
  function tickFriend(f, dt) {
    if (f.ride) {
      if (!heist || (f.id === 'zhuk' && !scene)) { goHome(f); return; }
      const q = HEIST.ridePos(), walking = HOME.walking || (HOME.trip && HOME.trip.ph === 'go');
      f.x = q[0]; f.y = q[1] - (walking ? Math.abs(Math.sin(t * 9.5)) * 1.8 : Math.abs(Math.sin(t * 3.8)) * 0.8);
      f.room = HOME.room; f.jy = 0; f.vy = 0;
      if (heist && heist.ph === 'aid') { f.look = [-1, -1]; f.lookUntil = t + 0.3; f.pose = 'happy'; f.poseUntil = t + 0.3; }
      else if (Math.sin(t * 2.7) > 0.72 && t > f.poseUntil) { f.pose = 'fly'; f.poseUntil = t + 0.35; }
    }
    if (f.nap && f.room === HOME.room && (f.zT = (f.zT || 0) - dt) <= 0) { f.zT = 1.1; HOME.fx.spawn('z', f.x + 8, f.headY - 2, { vy: -12, vx: 6, life: 1.3 }); }
    if (HOOK[f.id]) { const h = hanging(f); if (h && f.hung === false && HOME.room === f.room) AUDIO.play('keys'); f.hung = h; } // Round 12 #2: a little clink when he clips back on
    if (f.path) {
      const p = f.path, spdMul = f.fastLeave ? 3 : 1; p.t += dt * spdMul;
      f.walkT = (f.walkT || 0) + dt * spdMul;
      const k = Math.min(1, p.t / p.dur);
      const ke = (p.first && p.last) ? k * k * (3 - 2 * k) : p.first ? k * k * (2 - k) : p.last ? k * (2 - k) : k;
      f.x = p.x0 + (p.x1 - p.x0) * ke;
      f.y = p.y0 + (p.y1 - p.y0) * ke - p.arc * 4 * k * (1 - k);
      f.bob = (!FLY[f.id] && !p.arc) ? -Math.abs(Math.sin(f.walkT * 11)) * 2.0 : 0;
      if (!FLY[f.id] && !p.arc && !f.onFur && !f.ride && f.room === HOME.room) {
        f.dustT = (f.dustT || 0) - dt * spdMul;
        if (f.dustT <= 0) {
          f.dustT = 0.35;
          if (typeof HOME !== 'undefined' && HOME.fx) HOME.fx.spawn('puff', f.x + rnd(-2, 2), f.y + 1, { vx: -Math.sign(p.x1 - p.x0) * rnd(6, 14), vy: rnd(-6, -2), r0: 1, r1: 2.4, life: 0.28, c: '#dfd3c0', alpha: 0.42 });
        }
      }
      if (k >= 1) { f.path = null; if (p.last) { f.bob = 0; f.walkT = 0; f.dustT = 0; squishF(f, 1.05, 0.96); } if (p.then) p.then(); }
    }
    if (f.hopWait > 0) {
      f.hopWait -= dt;
      if (f.hopWait <= 0) { f.hopWait = 0; f.vy = -(f.hopV || 70); f.hopV = 0; squishF(f, 0.89, 1.13); }
    }
    if (f.jy < 0 || f.vy) {
      const wasAir = f.jy < 0, prevVy = f.vy;
      f.vy += 700 * dt; f.jy += f.vy * dt;
      if (f.jy >= 0) { f.jy = 0; f.vy = 0; if (wasAir && prevVy > 60) squishF(f, 1.15, 0.86); }
    }
    let tx = 1, ty = 1, tr = 0;
    if (hanging(f)) {
      let rem = Math.min(0.05, dt);
      const excite = (f.pose === 'happy' || t < f.talkUntil) ? Math.sin(t * 9.5) * 2.2 : Math.sin(t * 1.4) * 0.22;
      while (rem > 1e-5) {
        const h = Math.min(1 / 60, rem); rem -= h;
        f.vang += (-26 * f.ang - 1.6 * f.vang + excite) * h;
        f.ang = Math.max(-0.26, Math.min(0.26, f.ang + f.vang * h));
      }
      tr = f.ang;
    } else if (f.path && !FLY[f.id]) {
      tr = Math.sin(f.path.t * 11) * 0.05;
    } else if (f.ride) {
      tr = Math.sin(t * 6.5) * 0.08;
    } else if (FLY[f.id]) {
      const vx = f.path ? (f.path.x1 - f.path.x0) / Math.max(0.2, f.path.dur) : Math.cos(t * 1.9 + 0.4) * 3.2 * 1.9;
      f.trail = Math.abs(vx) > 2.8 ? Math.sign(vx) : 0;
      if (f.pose === 'loop' && t < f.poseUntil) tr = Math.cos(t * 6.5) * 0.25;
      else if (f.pose === 'buzzShake' && t < f.poseUntil) tr = Math.sin(t * 36) * 0.09;
      else tr = Math.cos(t * 1.9) * 0.055 + (f.look ? f.look[0] * 0.035 : 0);
    } else if (f.id === 'monty') {
      if (f.pose === 'think' && t < f.poseUntil) tr = 0.045;
    } else if (f.id === 'pusya') {
      if (f.pose === 'nuzzle' && t < f.poseUntil) tr = Math.sin(t * 7) * 0.07;
      if (f.pose === 'arch' && t < f.poseUntil) { tx = 0.94; ty = 1.07; }
    }
    stepFriendSpring(f, tx, ty, tr, dt);
    if (!f.nap) { f.earT -= dt; if (f.earT <= 0) { f.ear = f.ear ? 0 : pick([-1, 1]); f.earT = f.ear ? 0.25 : rnd(2.2, 5.2); } }
    f.blinkT -= dt; if (f.blinkT < -0.16) f.blinkT = rnd(2.5, 5.5);
    if (f.id === 'monty' && f.pose === 'dig' && t < f.poseUntil && f.room === HOME.room && !f.nap) {
      const dp = Math.floor(t * 7.5) & 3;
      if ((dp === 0 || dp === 2) && f.digPhase !== dp) {
        f.digPhase = dp;
        const sd = dp === 0 ? -1 : 1;
        for (let k = 0; k < 2; k++) HOME.fx.spawn('crumb', f.x + sd * rnd(6, 12), f.y - 2, { c: k ? '#6a4a30' : '#4a321e', sz: k ? 1 : 2, vx: sd * rnd(8, 22), vy: rnd(-30, -16), g: 160, life: rnd(0.35, 0.55) });
      }
    } else if (f.id === 'monty') {
      f.digPhase = -1;
    }
    if (!scene || scene.id !== f.id) {
      f.idleT -= dt;
      if (f.idleT <= 0 && !f.path && t > f.poseUntil) {
        f.idleT = f.id === 'monty' ? rnd(3.5, 7.0) : rnd(5.5, 11.0);
        const P = { pusya: ['groom', 'arch', 'sniff', 'nuzzle', 'happy', 'knead', 'idle'], monty: ['peekPop', 'brushPaws', 'bellyPat', 'drowsy', 'think', 'dig', 'happy', 'idle'], mosq: ['loop', 'checkup', 'buzzShake', 'groomAnt', 'happy', 'idle'], zhuk: ['flip', 'hover', 'scheme', 'brush', 'happy', 'idle'] }[f.id] || ['idle'];
        f.pose = pick(P); f.poseUntil = t + rnd(1.4, 2.4);
        if (f.id === 'pusya' && (f.pose === 'happy' || f.pose === 'knead' || f.pose === 'nuzzle')) squishF(f, 1.07, 0.94, rnd(-0.03, 0.03));
        if (f.id === 'monty' && (f.pose === 'happy' || f.pose === 'dig' || f.pose === 'peekPop')) { squishF(f, 0.94, 1.07); if (f.room === HOME.room) HOME.fx.spawn('crumb', f.x + rnd(-8, 8), f.y, { c: '#6a4a30', vx: rnd(-12, 12), vy: -18, g: 120, life: 0.5 }); }
        if (f.id === 'zhuk' && f.pose === 'flip') { f.vang += 1.4; if (f.room === HOME.room) HOME.fx.spawn('spark', f.x, f.headY, { vy: -12, life: 0.5 }); }
        if (f.id !== 'monty' && Math.random() < 0.55) { f.look = [pick([-1, 0, 1]), pick([-1, 0, 0])]; f.lookUntil = t + 2; }
      }
    }
    if (f.mode === 'home' && !f.path && (!scene || scene.id !== f.id) && !party && !f.onFur && !f.ride && f.room === HOMES[f.id].room) {
      const hx = HOMES[f.id].x, hy = HOMES[f.id].y;
      if (Math.hypot(f.x - hx, f.y - hy) > 8) {
        walkTo(f, hx, hy, FLY[f.id] ? 70 : 60, FLY[f.id] ? 0 : (Math.abs(hy - f.y) > 20 ? 18 : 0));
      }
    }
  }
  function tickPillow(p, dt) {
    if (p.anim) { p.anim.t += dt; if (p.anim.t >= p.anim.seq.length * 0.06) p.anim = null; }
    if (p.jig > 0) p.jig -= dt;
    if (p.held) { p.holdT += dt; p.heartT -= dt; if (p.heartT <= 0) { p.heartT = 0.3; HOME.fx.spawn('heart', p.x + rnd(-8, 8), p.top + rnd(4, 16), { vy: -22, vx: rnd(-6, 6), life: 1, wob: 5 }); } }
  }
  // ---------- friendship: level-up window, gifts, moods ----------
  let lvQ = [], lvAt = 0, moodT = 0, heartT = 0; const MOOD = {};
  function hearts(lv) { return `<div class="fhearts">${[0, 1, 2, 3, 4].map((i) => `<img class="${i <= lv ? 'on' : 'off'}" src="${UI.I('heart')}" alt="">`).join('')}</div>`; }
  function levelUp(a) { if (!a || !FD[a.id]) return; lvQ.push(a); lvAt = t + 1.2; }
  function showLv() {
    const a = lvQ.shift(), Fd = FD[a.id], FS = DATA.FSHIP, she = !!Fd.she, name = FS[she ? 'f' : 'm'][a.lv], f = F[a.id];
    AUDIO.play('level'); HOME.face('happy', 'smile', 2.5, { blush: 1 });
    if (f && f.room === HOME.room) { f.pose = 'happy'; f.poseUntil = t + 2; hop(f, 110); for (let k = 0; k < 10; k++) HOME.fx.spawn('heart', f.x + rnd(-16, 16), f.headY + rnd(-4, 20), { vy: -rnd(18, 34), vx: rnd(-10, 10), life: 1.4, wob: 6, fadeIn: k * 0.08 }); }
    const w = UI.modal(`<h2>Дружба крепнет!</h2><img class="fport" src="${FART.portrait(a.id)}" alt="">${hearts(a.lv)}<p>Теперь ${Fd.short || Fd.name} — ${she ? 'твоя' : 'твой'} <b>${name.toLowerCase()}</b>!</p>
      <p class="big">${UI.im(UI.I('coin'))}+${FS.coins[a.lv]}</p><p class="fsc">Бонус: ${FS.perk[a.lv]}</p><button class="btn g" data-close>Ура!</button>`, { dismiss: true });
    w.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) later(0.3, () => monkeySay(pick(DATA.LINES.fLv), 'happy')); });
    return w;
  }
  function gift(id) {
    const g = GAME.friendGift(id); if (!g) return null; const f = F[id], Fd = FD[id], here = f && f.room === HOME.room;
    if (here) {
      fsay(id, Fd.eat.gift); f.pose = 'happy'; f.poseUntil = t + 1.6; hop(f, 80);
      const tx = HOME.mk.x, ty = HOME.headTop() + 18, T = 0.55, gGrav = 260, fx0 = f.x, fy0 = f.headY - 4;
      HOME.fx.spawn('img', fx0, fy0, { img: ART.food(g), vx: (tx - fx0) / T, vy: (ty - fy0 - 0.5 * gGrav * T * T) / T, g: gGrav, life: T + 0.1 });
      later(0.18, () => HOME.fx.spawn('spark', (fx0 + tx) / 2, Math.min(fy0, ty) - 10, { life: 0.45 }));
      later(0.7, () => monkeySay(pick(DATA.LINES.fGift), 'happy'));
    }
    AUDIO.play('coin'); UI.toast(`${Fd.short || Fd.name} ${Fd.she ? 'принесла' : 'принёс'} гостинец: ${DATA.FOODS[g].name}`, UI.F(g), 'gold'); return g;
  }
  // a sulky friend has a little rain cloud over the head
  const CLOUD = ['...oooo.....', '..ommmmo.oo.', '.omllllmommo', 'omllllllmmmo', 'ommmmmmmmmmo', '.oooooooooo.'], CLC = { o: '#3a3440', m: '#8d8798', l: '#b3adbd' };
  function drawMood(P, f) {
    if (MOOD[f.id] !== 'sulky' || t < f.talkUntil) return; const x = Math.round(f.x - 6), y = Math.round(f.headY - 14 + Math.sin(t * 2) * 1);
    P.map(x, y, CLOUD, CLC); for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k * 0.37) % 1; P.r(x + 3 + k * 3, y + 6 + Math.floor(ph * 7), 1, 2, '#6ab0ff'); }
  }
  function update(dt) {
    t += dt; const s = S(), room = HOME.room;
    if ((moodT -= dt) <= 0) { moodT = 1; for (const id of IDS) MOOD[id] = GAME.friendship(id).mood; }
    if ((heartT -= dt) <= 0) { heartT = rnd(3, 5); for (const id of IDS) { const f = F[id]; if (MOOD[id] === 'happy' && f.room === room && !s.sleeping) HOME.fx.spawn('heart', f.x + rnd(-6, 6), f.headY - 2, { vy: -16, life: 1.1, wob: 4 }); } }
    if (lvQ.length && t >= lvAt && !scene && !UI.hasModal() && !UI.sheetOpen && APP.scene === 'home') showLv();
    for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].at) { const fn = timers[i].fn; timers.splice(i, 1); try { fn(); } catch (e) { console.error(e); } }
    if (lastRoom !== room) { if (lastRoom !== null) onRoom(room, lastRoom); lastRoom = room; }
    for (const id of IDS) tickFriend(F[id], dt);
    for (const k in PIL) tickPillow(PIL[k], dt);
    if (hGame) HEIST.heistTick(dt);
    sceneTick(dt);
    if (party) { if (s.sleeping || APP.scene !== 'home') PARTY.endParty(); else PARTY.partyTick(dt); }
    if (scene && F[scene.id] && F[scene.id].room !== room) cancelScene();
    const v = visitorId();
    if (v) { const f = F[v]; if (f.mode === 'visit' && (s.sleeping || (t > f.until && !scene && !UI.hasModal() && !f.path))) leave(f, s.sleeping); }
    guestTick();
    checkT -= dt; if (checkT <= 0) { checkT = 5; if (!tryVisit(true) && !PARTY.tryParty() && !tryVisit(false)) tryGuest(); } // Round 15: a friend he needs first, then «Все вместе», then drop-ins, then the friends among themselves
    if (bub) { const p = speakerPos(bub.who); if (!p) { UI.fhideBubble(); bub = null; } else if (!UI.fbubbleTick(p.x, p.y)) bub = null; }
  }

  // ---------- render ----------
  const OPT_SCRATCH = { pusya: {}, monty: {}, mosq: {}, zhuk: {} };
  function opts(f) {
    const talking = t < f.talkUntil, posed = f.pose && t < f.poseUntil;
    let pose = posed ? f.pose : 'idle', fr = Math.floor(t * 2.8 + f.x * 0.1) & 3;
    if (f.plate && f.plateEat && !talking && !f.path) { pose = 'eat'; fr = Math.floor(t * 6.5) & 3; }
    else if (talking && pose !== 'knead' && pose !== 'bite') { pose = 'talk'; fr = Math.floor(t * 10 + f.x * 0.1) & 3; }
    if (pose === 'knead') fr = Math.floor(t * 7) & 3;
    if (f.path && !FLY[f.id]) fr = Math.floor((f.walkT || f.path.t) * 10) & 3;
    if (FLY[f.id]) fr = Math.floor(t * 24 + f.x * 0.1) & 3;
    if ((f.id === 'zhuk' || f.id === 'monty' || f.id === 'pusya') && f.path && pose === 'idle') pose = 'walk';
    if (pose === 'idle' && !f.nap && !f.path && MOOD[f.id] === 'sulky') pose = 'sulky';
    const o = OPT_SCRATCH[f.id] || {};
    o.pose = pose; o.f = fr; o.fat = (S().friends[f.id] || {}).fat || 0;
    o.hold = 0; o.look = null; o.breath = undefined; o.tail = undefined; o.ear = undefined;
    o.knead = undefined; o.lid = undefined; o.eyes = undefined; o.nose = undefined;
    o.arm = undefined; o.wing = undefined; o.trail = undefined; o.ant = undefined;
    if (f.plate) o.hold = 1;
    if (pose === 'knead') { o.look = [Math.sign(HOME.mk.x - f.x) || (f.x <= HOME.mk.x ? 1 : -1), 0]; }
    else if (f.id !== 'monty') { o.look = (f.look && t < f.lookUntil) ? f.look : (Math.abs(HOME.mk.x - f.x) > 24 ? [Math.sign(HOME.mk.x - f.x), 0] : null); }
    if (f.id === 'pusya') {
      o.breath = Math.floor(t * (f.nap ? 1.5 : 2.2)) & 3;
      o.tail = f.nap ? (Math.floor(t * 0.5) % 2) : Math.floor(t * (pose === 'happy' || pose === 'knead' || pose === 'nuzzle' ? 8 : 3.5)) % 6;
      o.ear = f.ear || 0;
      if (pose === 'knead') o.knead = Math.floor(t * 7) % 4;
      if ((pose === 'idle' || pose === 'talk') && f.blinkT < 0) o.lid = (f.blinkT > -0.04 || f.blinkT < -0.12) ? 0.35 : 0.85;
    }
    if (f.nap && !talking) { o.pose = 'idle'; o.eyes = 'closed'; o.look = null; } // Round 15b #3: Пуся napping on her sofa
    if (f.id === 'monty') {
      if (pose === 'dig' || pose === 'brushPaws' || pose === 'clap') o.f = Math.floor(t * 7.5) & 3;
      else if (pose === 'bellyPat' || pose === 'peekPop' || pose === 'walk' || pose === 'happy') o.f = Math.floor(t * 5.5) & 3;
      if (f.nap && !talking) o.pose = 'sleep';
      o.breath = Math.floor(t * (f.nap || pose === 'drowsy' ? 1.2 : 2.4)) % 4;
      o.nose = pose === 'peekPop' ? (1 + (o.f & 1)) : (!f.nap && (Math.floor(t * 2.5) % 10 === 0) ? 1 : 0);
      o.eyes = f.nap || pose === 'drowsy' ? 'sleep' : (pose === 'happy' || pose === 'eat' || pose === 'bellyPat' ? 'happy' : (pose === 'peek' || pose === 'peekPop') ? 'peek' : 'squint');
      if (pose === 'clap' || pose === 'dig') o.arm = pose;
      else if (pose === 'talk' && !f.plate && (o.f === 1 || o.f === 2)) o.arm = 'wave';
    }
    if (f.id === 'mosq') {
      o.wing = Math.floor(t * (pose === 'buzzShake' || pose === 'loop' ? 32 : 24)) % 4;
      o.trail = f.trail || 0;
      o.ant = pose === 'buzzShake' ? (1 + fr) : ((Math.floor(t * 4) % 9 === 0) ? 1 : 0);
      if (f.eyes && t < f.poseUntil) o.eyes = f.eyes;
    }
    if (f.id === 'zhuk') {
      if (pose === 'spinHop') o.f = Math.floor(t * 9) & 3;
      o.wing = (pose === 'fly' || pose === 'happy' || pose === 'hover' || pose === 'spinHop') ? Math.floor(t * 22) % 4 : 0;
      o.eyes = (f.nap && !talking) ? 'closed' : ((pose === 'idle' || pose === 'talk') && f.blinkT < 0 ? ((f.blinkT > -0.04 || f.blinkT < -0.12) ? 'half' : 'closed') : 'open');
      if (pose === 'scheme') o.look = [fr ? 1 : -1, 0];
      if (f.ride) o.arm = 'cling';
    }
    return o;
  }
  function drawHeldSlice(P, px, py, kind) {
    const x = Math.round(px), y = Math.round(py), INK = '#3b2433';
    if (kind === 'zhuk') {
      P.ell(x, y + 1, 5, 1.8, INK); P.ell(x, y, 4.2, 1.4, '#ffffff');
      P.r(x - 3, y - 5, 6, 5, INK); P.r(x - 2, y - 4, 4, 3, '#ff8fb6'); P.r(x - 2, y - 4, 4, 1, '#fff4e2');
      P.p(x - 1, y - 5, '#e83a4a'); P.p(x, y - 5, '#6cc24a');
      P.p(x - 4, y, '#241c20'); P.p(x + 3, y, '#241c20');
      return;
    }
    if (kind === 'mosq') {
      P.ell(x, y + 1, 6, 2, INK); P.ell(x, y, 5, 1.6, '#ffffff');
      P.r(x - 4, y - 6, 8, 6, INK); P.r(x - 3, y - 5, 6, 4, '#ff8fb6'); P.r(x - 3, y - 5, 6, 2, '#fff4e2');
      P.p(x - 1, y - 6, '#e83a4a'); P.p(x, y - 6, '#6cc24a');
      P.r(x - 5, y - 1, 2, 2, '#1c1518'); P.r(x + 3, y - 1, 2, 2, '#1c1518');
      return;
    }
    P.ell(x, y + 1, 7, 2.5, INK); P.ell(x, y, 6, 2, '#ffffff');
    P.r(x - 4, y - 7, 8, 6, INK);
    P.r(x - 3, y - 6, 6, 4, '#f2c27a');
    P.r(x - 3, y - 4, 6, 1, '#ff8fb6');
    P.r(x - 3, y - 6, 6, 2, '#fff4f8');
    P.p(x - 1, y - 7, '#e83a4a'); P.p(x, y - 7, '#6cc24a');
    if (kind === 'pusya') {
      P.r(x - 6, y - 1, 2, 2, '#28252d'); P.p(x - 5, y - 1, '#4a4756');
      P.r(x + 4, y - 1, 2, 2, '#28252d'); P.p(x + 4, y - 1, '#4a4756');
    } else if (kind === 'monty') {
      P.r(x - 6, y - 2, 2, 3, '#1d1b20'); P.p(x - 5, y - 2, '#3a2210');
      P.r(x + 4, y - 2, 2, 3, '#1d1b20'); P.p(x + 4, y - 2, '#3a2210');
    }
  }
  function drawFriend(c, P, f) {
    const e = FART.sprite(f.id, opts(f)); let x = f.x, y = f.y + f.jy + f.bob;
    const sq = (f.sy <= 0.92 || f.sx >= 1.08) ? 1 : (f.sy >= 1.08 || f.sx <= 0.92) ? -1 : 0;
    const de = sq ? FART.squish(e, sq) : e;
    if (hanging(f)) {
      const hk = HOOK[f.id], x0 = Math.round(x - de.ox), y0 = Math.round(y - de.oy - (f.pose === 'hover' && t < f.poseUntil ? (2.5 + Math.sin(t * 14) * 1.5) : 0));
      const fLean = Math.round((f.rot || 0) * 6);
      const px = x0 + fLean + de.head[0], py = y0 + de.head[1] - 4;
      chainTo(P, hk.x, hk.y, px, py);
      const flipQ = f.pose === 'flip' && t < f.poseUntil ? Math.floor(((t * 5.5) % 1) * 4) % 4 : 0;
      const cvDraw = flipQ ? PX.rot90(de.cv, flipQ) : de.cv;
      c.drawImage(cvDraw, x0 + fLean, y0);
      if (typeof CHEEPS !== 'undefined' && CHEEPS.friendHasBooger && CHEEPS.friendHasBooger(f.id) && typeof CHEEPS_ART !== 'undefined') {
        c.drawImage(CHEEPS_ART.booger(true), Math.round(x0 + fLean + de.ox - 6), Math.round(y0 + 8 - 5));
      }
      drawn.push({ kind: 'friend', id: f.id, e, x0: x0 + fLean, y0 }); f.headY = y0 + de.head[1]; return;
    }
    if (FLY[f.id]) {
      if (f.pose === 'loop' && t < f.poseUntil) {
        x += Math.sin(t * 6.5) * 7;
        y += Math.sin(t * 13) * 3.5;
      } else if (f.pose === 'buzzShake' && t < f.poseUntil) {
        x += Math.sin(t * 42) * 1.6;
        y += Math.sin(t * 3.8) * 1.8;
      } else {
        x += Math.sin(t * 1.9 + 0.4) * 3.2;
        y += Math.sin(t * 3.8) * 1.8 + (party && party.lights > 0.3 ? Math.sin(t * 12.6) * 3 : 0);
      }
      const mh = Math.max(0.55, Math.min(1.15, 1.05 + (y - f.gy) / 140));
      P.shadow(x, f.gy + 1, 8 * mh, 2.2 * mh, 0.16 * mh);
    } else {
      const ks = Math.max(0.5, 1 + f.jy / 60); P.shadow(x, f.y + 1, de.w * 0.36 * ks, 3 * ks, 0.2);
    }
    const fLean = Math.round((f.rot || 0) * 14);
    const x0 = Math.round(x + fLean - de.ox), y0 = Math.round(y - de.oy);
    const spinFlip = f.id === 'zhuk' && f.pose === 'spinHop' && t < f.poseUntil && (Math.floor(t * 9) & 1);
    if (spinFlip) {
      c.save();
      c.translate(x0 + de.ox, 0);
      c.scale(-1, 1);
      c.drawImage(de.cv, -de.ox, y0);
      c.restore();
    } else {
      c.drawImage(de.cv, x0, y0);
    }
    if (typeof CHEEPS !== 'undefined' && CHEEPS.friendHasBooger && CHEEPS.friendHasBooger(f.id) && typeof CHEEPS_ART !== 'undefined') {
      const byOff = f.id === 'monty' ? 24 : f.id === 'pusya' ? Math.round(de.h * 0.52) : f.id === 'mosq' ? 12 : 8;
      c.drawImage(CHEEPS_ART.booger(true), Math.round(x0 + de.ox - 6), Math.round(y0 + byOff - 5));
    }
    drawn.push({ kind: 'friend', id: f.id, e, x0, y0 }); f.headY = y0 + de.head[1];
    if (f.carryCake) {
      PARTY.drawCake(P, Object.assign({ x: Math.round(f.x), y: Math.round(y - 26), full: 1 }, f.carryCake));
    }
    if (f.plate) {
      const gx = de.grip ? (de.grip[0] - de.ox) : 0;
      const gy = de.grip ? (de.grip[1] - de.oy) : -14;
      drawHeldSlice(P, Math.round(x + fLean + gx), Math.round(y + gy), f.id);
    }
  }
  // a little gold ball chain: bright and dark links in turn from the hook down to his head loop
  function chainTo(P, x0, y0, x1, y1) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const k = i / n; P.p(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), i % 2 ? '#a88420' : '#f0cc58'); } }
  const pilVis = (id) => !(S().hidden && S().hidden[id]);
  function pillowOpts(p, st) {
    if (typeof st === 'boolean') st = { lie: (st && p.id === 'carrot') ? 1 : st ? 0 : 1, sleeping: st, sq: 0 };
    const lie = st && st.lie !== undefined ? (st.lie ? 1 : 0) : 1;
    if (st && st.sleeping) return { lie, mood: 'sleep', sq: st.sq || 0, k: PK, f: Math.floor(t * 1.8) & 3 };
    let sq = p.held ? 2 : 0;
    if (p.anim) sq = p.anim.seq[Math.min(p.anim.seq.length - 1, Math.floor(p.anim.t / 0.06))];
    if (st && st.sq) sq = st.sq;
    const mood = t < p.moodUntil ? p.mood : 'idle';
    const rem = Math.max(0, p.moodUntil - t);
    const f = ((mood === 'shy' || mood === 'proud' || mood === 'wink' || p.anim) && (rem > 0.25 || p.anim)) ? (Math.floor(t * 8) & 3) : (party && (party.act === 'disco' || party.act === 'cake' || party.act === 'dance') ? (Math.floor(t * 6) & 3) : 0);
    const ph = p.id === 'carrot' ? 0.4 : 2.3;
    const period = 4.6, cyc = (t + ph) % period;
    const blink = (mood === 'idle' && cyc > period - 0.14) ? 1 : 0;
    const cheer = (party && (party.act === 'disco' || party.act === 'cake' || party.act === 'dance')) ? 1 : 0;
    return { sq, mood, f, blink, k: PK, lie, cheer };
  }
  function drawPillow(c, P, p, st) {
    if (typeof st === 'boolean') {
      const [nx, ny] = st ? NIGHT[p.id] : [p.x, p.y];
      st = { x: nx, y: ny, lie: (st && p.id === 'carrot') ? 1 : st ? 0 : 1, sleeping: st, sq: 0, br: 0 };
    }
    const po = pillowOpts(p, st), e = FART.sprite(p.id, po), x = st.x, y = st.y;
    const jx = p.jig > 0 ? Math.round(Math.sin(p.jig * 42) * Math.min(1, p.jig / 0.3) * 1.5) : 0;
    if (!st.sleeping && p.sh && y <= p.y + 2) P.shadow(x + 10, y - p.sh, e.w * 0.36 * (1 + 0.06 * (po.sq || 0)), 2, 0.14); // contact shadow on the blanket under the bottom pillow
    const x0 = Math.round(x - e.ox + jx), y0 = Math.round(y - e.oy); c.drawImage(e.cv, x0, y0);
    if (typeof CHEEPS !== 'undefined' && CHEEPS.friendHasBooger && CHEEPS.friendHasBooger(p.id) && typeof CHEEPS_ART !== 'undefined') {
      const bx = p.id === 'carrot' ? 40 : (st.lie ? 38 : 15);
      const by = (p.id === 'pepper' && !st.lie) ? 36 : 17;
      c.drawImage(CHEEPS_ART.booger(true), Math.round(x0 + bx - 6), Math.round(y0 + by - 5));
    }
    drawn.push({ kind: 'pillow', id: p.id, e, x0, y0 }); p.top = y0; p.dx = x;
  }
  function kit() { return kitC || (kitC = MONKEY.sprite(20, 18, (a) => { a.rbox(1, 1, 19, 17, 2, MONKEY.K.IT, a.mat('kitW', '#f4f4f0')); a.box(1, 1, 19, 4, MONKEY.K.IT, a.mat('kitT', '#e8453c')); }, (d) => { for (let y = 7; y <= 14; y++) { d.px(9, y, '#e8453c'); d.px(10, y, '#e8453c'); } for (let x = 6; x <= 13; x++) { d.px(x, 10, '#e8453c'); d.px(x, 11, '#e8453c'); } d.px(16, 10, '#b8b8b0'); d.px(16, 11, '#b8b8b0'); })); }
  const backBuf = [], frontBuf = [], boxBuf = [];
  function sortY(arr) { for (let i = 1; i < arr.length; i++) { const v = arr[i]; let j = i - 1; while (j >= 0 && arr[j].y > v.y) { arr[j + 1] = arr[j]; j--; } arr[j + 1] = v; } }
  function render(c, P, layer) {
    const room = HOME.room, asleep = S().sleeping && room === 'zal';
    const ps = (room === 'zal' && typeof HOME !== 'undefined' && HOME.sleepPillowState) ? HOME.sleepPillowState() : null;
    const mky = (typeof HOME !== 'undefined' && HOME.mk) ? HOME.mk.y : 252;
    const heroFront = !!(party && (party.photoStage || party.act === 'photo'));
    if (layer === 'back') {
      drawn = [];
      const kp = room === 'bath' && (ROOMS.spots('bath') || {}).kit; if (kp) ROOMS.wallAt(c, kit(), kp[0], kp[1], 2);
      if (room === 'zal') {
        if (ps) {
          if (pilVis('carrot') && ps.carrot.layer === 'back') drawPillow(c, P, PIL.carrot, ps.carrot);
          if (pilVis('pepper') && ps.pepper.layer === 'back') drawPillow(c, P, PIL.pepper, ps.pepper);
        } else if (asleep) {
          if (pilVis('pepper')) drawPillow(c, P, PIL.pepper, true);
        } else {
          if (pilVis('carrot')) drawPillow(c, P, PIL.carrot, false);
          if (pilVis('pepper')) drawPillow(c, P, PIL.pepper, false);
        }
      }
      backBuf.length = 0;
      for (let i = 0; i < IDS.length; i++) { const f = F[IDS[i]]; if (f.room === room && !f.onFur && (heroFront || f.y <= mky)) backBuf.push(f); }
      if (backBuf.length > 1) sortY(backBuf);
      const zk = F.zhuk, hk = HOOK.zhuk; if (zk && hk && room === hk.room && !hanging(zk)) { const sw = Math.round(Math.sin(t * 2.2) * 1.2); chainTo(P, hk.x, hk.y, hk.x + sw, hk.y + 7); } // Round 12 #2: unhooked — a short loose bit of chain swings on the hook
      let boxDrawn = false;
      for (const f of backBuf) {
        if (room === 'balcony' && mky >= 274 && !boxDrawn && f.y >= 274) {
          boxDrawn = true;
          if (typeof BALCONY !== 'undefined' && BALCONY.boxFront) BALCONY.boxFront(c);
        }
        drawFriend(c, P, f); drawMood(P, f);
      }
      if (room === 'balcony' && mky >= 274 && !boxDrawn && typeof BALCONY !== 'undefined' && BALCONY.boxFront) {
        BALCONY.boxFront(c);
      }
    } else if (layer === 'fur') {
      frontBuf.length = 0;
      for (let i = 0; i < IDS.length; i++) { const f = F[IDS[i]]; if (f.room === room && (f.onFur || (!heroFront && f.y > mky))) frontBuf.push(f); }
      if (frontBuf.length > 1) sortY(frontBuf);
      for (const f of frontBuf) {
        if (typeof DUCKS !== 'undefined' && DUCKS.render) DUCKS.render(c, P, (d) => d.y <= f.y);
        drawFriend(c, P, f); drawMood(P, f);
      }
    } else if (layer === 'hug' && room === 'zal') {
      if (ps) {
        if (pilVis('carrot') && ps.carrot.layer === 'hug') drawPillow(c, P, PIL.carrot, ps.carrot);
        if (pilVis('pepper') && ps.pepper.layer === 'hug') drawPillow(c, P, PIL.pepper, ps.pepper);
        if (ps.hugPaws && pilVis('carrot')) hugPaws(P, ps.carrot.br || 0);
      } else if (asleep && pilVis('carrot')) {
        drawPillow(c, P, PIL.carrot, true); hugPaws(P);
      }
    }
    else if (layer === 'top') { PARTY.drawParty(c, P); if (hGame && HEIST.drawHeistOverlay) HEIST.drawHeistOverlay(c, P); }
  }
  // two sleepy paws wrapped over the carrot, so the hug reads at a glance
  function hugPaws(P, brArg) {
    const cx = HOME.mk.x, br = brArg !== undefined ? brArg : [0, 0, 1, 0][Math.floor(t * 1.8) & 3];
    // rounded fluffy paw (10×7) with toe creases, curled over the top of the carrot
    const PAW = ['..oooooo..', '.ollhhllo.', 'olhhllllmo', 'ollllllmmo', 'olmllmllmo', '.ommdmmdo.', '..oooooo..'], PC = { o: '#2a2228', l: '#a49a9b', h: '#c2b8b6', m: '#867d80', d: '#5e5559' };
    for (const [px, py] of [[cx - 16, 191 + br], [cx + 3, 193 + br]]) P.map(px, py, PAW, PC);
  }

  // ---------- input ----------
  // Round 14b: the opaque boxes of the friends drawn this frame (scene coords) — the want bubble keeps clear of them
  const bbC = new WeakMap();
  function obb(cv) {
    if (cv._obb !== undefined) return cv._obb;
    let b = bbC.get(cv); if (b !== undefined) return b;
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    b = x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1]; bbC.set(cv, b); return b;
  }
  function boxes() { boxBuf.length = 0; for (const d of drawn) { const e = d.e, b = e && (e._obb !== undefined ? e._obb : (e.cv && obb(e.cv))); if (b) boxBuf.push([d.x0 + b[0], d.y0 + b[1], d.x0 + b[2], d.y0 + b[3], d.id]); } return boxBuf; }
  function at(x, y) { for (let i = drawn.length - 1; i >= 0; i--) { const d = drawn[i]; if (FART.hit(d.e, x - d.x0, y - d.y0, d.kind === 'friend' ? 3 : 1)) return { kind: d.kind, id: d.id }; } return null; }
  function tap(h) {
    if (!h) return;
    if (typeof CHEEPS !== 'undefined' && CHEEPS.cleanFriendBooger && CHEEPS.cleanFriendBooger(h.id)) {
      reactOne(h.id, 'cleaned');
      return;
    }
    if (h.kind === 'pillow') return tapPillow(h.id);
    const f = F[h.id]; if (!f || f.mode === 'leave') return;
    AUDIO.play(SND[h.id]); f.pose = 'happy'; f.poseUntil = t + 0.9; hop(f, 90); squishF(f, 1.11, 0.90); HOME.lookAt(f.x, f.headY, 2);
    if (guest && !party && !S().sleeping && guest.ph === 'there' && guest.room === HOME.room && (h.id === guest.id || h.id === guest.host) && joinChat(h.id)) return; // Round 15
    if (h.id === 'zhuk' && t < offerUntil && !scene && HEIST.startHeist('offer')) return; // Round 15b #3: a tap on his whispered offer = «yes»
    if (scene || party || S().sleeping) return; extend(f);
    const tapRoom = HOME.room;
    if (cardT) clearTimeout(cardT);
    cardT = setTimeout(() => {
      cardT = null;
      if (!scene && !party && !S().sleeping && APP.scene === 'home' && HOME.room === tapRoom && !UI.hasModal()) card(h.id);
    }, 40);
  }
  function tapPillow(id) {
    const p = PIL[id], s = S(); s.stats.pillows = (s.stats.pillows || 0) + 1;
    if (s.sleeping) { p.jig = 0.3; AUDIO.play(id === 'carrot' ? 'squeak' : 'bubble'); const [x] = NIGHT[id]; HOME.fx.spawn('z', x + 4, p.top - 2, { vy: -12, vx: 6, life: 1.2 }); return; }
    if (id === 'carrot') {
      p.taps.push(t); p.taps = p.taps.filter((q) => t - q < 1.6); p.anim = { t: 0, seq: [1, 2, 2, 1, 0, -1, 0] }; AUDIO.play('squeak');
      if (p.taps.length >= 3) { p.taps = []; p.mood = 'hide'; p.moodUntil = t + 2.6; if (Math.random() < 0.3) later(0.5, () => monkeySay('Морковка штешняетшя!', 'happy')); }
      else { p.mood = 'shy'; p.moodUntil = t + 1.6; HOME.fx.spawn('heart', p.x + rnd(-5, 5), p.top + 6, { vy: -16, life: 0.9, wob: 4 }); if (Math.random() < 0.25) fsay('carrot', pick(PL.carrot), 'carrot'); }
    } else {
      p.anim = { t: 0, seq: [-1, -1, -1, 0, 1, 0] }; AUDIO.play('sizzle'); p.mood = Math.random() < 0.5 ? 'wink' : 'proud'; p.moodUntil = t + 1.6;
      for (let k = 0; k < 7; k++) HOME.fx.spawn('crumb', p.x + rnd(-7, 7), p.top + rnd(10, 26), { c: pick(['#ff8a2a', '#ffd23a', '#ff5c3c']), sz: Math.random() < 0.5 ? 2 : 1, vx: rnd(-10, 10), vy: rnd(-45, -20), g: -15, life: rnd(0.4, 0.7) });
      if (Math.random() < 0.7) { const d = fsay('pepper', pick(PL.pepper), 'pepper'); if (Math.random() < 0.25) later(d + 0.4, () => monkeySay('Ну ты и хваштун, Перчик!', 'happy')); }
    }
  }
  function hold(id) {
    const p = PIL[id]; if (!p || S().sleeping) return; p.held = true; p.holdT = 0; p.heartT = 0; p.mood = id === 'carrot' ? 'shy' : 'proud'; p.moodUntil = t + 99; AUDIO.play('squeeze');
    if (t > p.funCD) { p.funCD = t + 3; GAME.stat('fun', 1.5); S().stats.hugs = (S().stats.hugs || 0) + 1; }
    if (Math.random() < 0.5) fsay(id, id === 'carrot' ? PL.carrotHug : PL.pepperHug, id);
  }
  function release(id) { const p = PIL[id]; if (!p || !p.held) return; p.held = false; p.anim = { t: 0, seq: [1, 0, -1, -1, 0] }; p.moodUntil = t + 0.8; AUDIO.play('boop'); }

  // ---------- friend card: friendship level (hearts + bar), mood, discovered favourite, today's whim; chat / special / treat / duel ----------
  const foodTxt = (k) => `${UI.im(UI.F(k))}${DATA.FOODS[k] ? DATA.FOODS[k].name : k}`;
  function duelCdTxt(ms) {
    const sec = Math.ceil(ms / 1000);
    if (sec >= 3600) return '60м';
    if (sec >= 60) { const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
    return sec + 'с';
  }
  function card(id) {
    if (typeof TUT !== 'undefined') TUT.on('friend'); // Round 13: the tour waits for a friend's card
    UI.closeSheet(); // the card replaces any open sheet (the friend can be tapped above it)
    const Fd = FD[id], st = S().friends[id] || {}, left = GAME.spLeft(id), D = DATA.DUELS.find((d) => d.fid === id), dl = D && GAME.duelLeft ? GAME.duelLeft(id) : 0, fs = GAME.friendship(id), cr = GAME.crave(id), kn = st.known || {}, pl = PARTY.partyLeft();
    const w = UI.modal(`<button type="button" class="x notch mbox-x" data-close aria-label="Закрыть">✕</button><h2>${Fd.name}</h2>
      <div class="fhead"><img class="fport" src="${FART.portrait(id)}" alt=""><div class="fst"><b>${fs.name}</b>${hearts(fs.lv)}<div class="fbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, fs.prog)).toFixed(4)})"></i></div><small>${fs.next ? `ещё ${fs.need} до «${fs.next}»` : 'дружба навсегда!'}</small></div></div>
      <p>${Fd.tag}</p>${Fd.trait ? `<p class="fsc">Характер: ${Fd.trait}</p>` : ''}
      <div class="finfo"><div>Настроение: <b class="md-${fs.mood}">${fs.moodName}</b></div><div>Любит: ${kn[Fd.taste.fav] === 'fav' ? foodTxt(Fd.taste.fav) : '<b>?</b>'}</div><div>Сегодня хочет: ${foodTxt(cr.id)}${cr.done ? ' ✓' : ''}</div></div>
      <div class="fbt">
        <div class="fbt-main">
          <button class="btn g" id="fr-chat">${UI.im(UI.I('chat'))}Болтать</button>
          <button class="btn" id="fr-feed">${UI.im(UI.F('banana'))}Угостить</button>
          <button class="btn b" id="fr-sp" style="${left > 0 || fs.mood === 'sulky' ? 'filter:grayscale(.6)' : ''}">${UI.im(UI.I(Fd.sp.icon))}${Fd.sp.name}<small>· ${fs.mood === 'sulky' ? (Fd.she ? 'обиделась' : 'обиделся') : left > 0 ? 'через ' + spLeftTxt(left) : Fd.sp.desc}</small></button>
        </div>
        <div class="fbt-sec">
          ${D ? `<button class="btn w sm${dl > 0 ? ' cd' : ''}" id="fr-duel"${dl > 0 ? ' aria-disabled="true"' : ''}>${UI.im(UI.I('game'))}${D.name}${dl > 0 ? `<small>· ${duelCdTxt(dl)}</small>` : ''}</button>` : ''}
          <button class="btn w sm" id="fr-menu">${UI.im(UI.I('star'))}Блокнот вкусов</button>
          <button class="btn w sm ${D ? 'full' : ''}" id="fr-party" style="${pl > 0 ? 'filter:grayscale(.6)' : ''}">${UI.im(UI.I('balloon'))}Все вместе!${pl > 0 ? ` <small>· через ${spLeftTxt(pl)}</small>` : ''}</button>
          ${id === 'zhuk' ? `<button class="btn w sm full out-cta" id="fr-outings">${UI.im(UI.I('star'))}Вылазки с Жучком<small>· к Пусе, Москиту и Монти</small></button>` : ''}
          ${canShoo(id) ? `<button class="btn sm shoo full" id="fr-shoo">${UI.im(UI.I('home'))}Прогнать домой<small>· выдумать предлог</small></button>` : ''}
        </div>
      </div>
      <p class="fsc">Дуэли: побед ${st.w || 0} · поражений ${st.l || 0} · Пухлость: ${Math.round((st.fat || 0) * 100)}%</p>${fs.lv ? `<p class="fsc">Бонус: ${fs.perk}</p>` : ''}<button class="btn w sm" data-close>Пока!</button>`, { dismiss: true });
    const openT = performance.now();
    let down = false;
    w.addEventListener('pointerdown', () => { down = true; }, true);
    const b = (sel, fn) => { const el = w.querySelector(sel); if (el) el.onclick = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } if (e && e.isTrusted && !down && performance.now() - openT < 350) return; AUDIO.play('click'); UI.closeModal(w); if (typeof HOME !== 'undefined' && HOME.ignoreTapUntil) HOME.ignoreTapUntil(performance.now() + 350); fn(); }; };
    b('#fr-chat', () => chat(id)); b('#fr-sp', () => special(id));
    b('#fr-duel', () => {
      const rem = GAME.duelLeft ? GAME.duelLeft(id) : 0;
      if (rem > 0) { AUDIO.play('nope'); UI.toast('Дуэль будет доступна через ' + spLeftTxt(rem), UI.I('game')); return; }
      MINI.duelIntro(id);
    });
    b('#fr-feed', () => feedPick(id)); b('#fr-menu', () => openMenuBook());
    b('#fr-outings', () => HEIST.openOutings());
    b('#fr-shoo', () => shoo(id));
    b('#fr-party', () => { if (!PARTY.startParty()) { AUDIO.play('nope'); const q = PARTY.partyLeft(); UI.toast(q > 0 ? 'Все вместе — через ' + spLeftTxt(q) : 'Сейчас не получится', UI.I('balloon')); } });
    return w;
  }
  // ---------- treat a friend: pick something from the stock (the fridge); what she thinks of it is marked once found out ----------
  const MARK = { fav: '★', like: '♥', bad: '✕' };
  function feedPick(id) {
    const s = S(), Fd = FD[id], st = s.friends[id] || {}, kn = st.known || {}, cr = GAME.crave(id), list = DATA.FOOD_ORDER.filter((f) => s.inv[f] > 0 && !DATA.FOODS[f].nonfood);
    const full = (st.eat || []).filter((q) => Date.now() - q < 600e3).length >= 3, wish = (f) => !cr.done && cr.id === f;
    const btn = (f) => `<button class="btn fd ${MARK[kn[f]] ? kn[f] : ''}${wish(f) ? ' wish' : ''}" data-feed="${f}">${MARK[kn[f]] ? `<i class="tg">${MARK[kn[f]]}</i>` : ''}${wish(f) ? '<i class="wt">хочет!</i>' : ''}${UI.im(UI.F(f), 'px')}<span>${DATA.FOODS[f].name}</span><small>×${s.inv[f]}</small></button>`;
    const w = UI.modal(`<h2>Угостить: ${Fd.name}</h2>${full ? `<p class="fsc">${Fd.short || Fd.name} ${Fd.she ? 'наелась' : 'наелся'} — угости чуть позже</p>` : ''}${list.length ? `<div class="fgrid">${list.map(btn).join('')}</div>`
      : `<p>Холодильник пуст — нечем угостить.</p><button class="btn g" id="fd-shop">${UI.im(UI.I('shop'))}В магазин</button>`}<p class="fsc">Сегодня хочет: ${foodTxt(cr.id)}${cr.done ? ' ✓' : ''}${Object.keys(kn).length ? '<br>★ любит · ♥ нравится · ✕ не ест' : ''}</p><button class="btn w sm" data-close>Отмена</button>`, { dismiss: true });
    const openFeedT = performance.now();
    w.querySelectorAll('[data-feed]').forEach((b) => { b.onclick = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } if (performance.now() - openFeedT < 350) return; UI.closeModal(w); feed(id, b.dataset.feed); }; });
    const sh = w.querySelector('#fd-shop'); if (sh) sh.onclick = () => { AUDIO.play('click'); UI.closeModal(w); UI.openShop('food'); };
    return w;
  }
  function feed(id, food, quiet) {
    const r = GAME.feedFriend(id, food); if (!r) { AUDIO.play('nope'); return false; }
    const f = F[id], d = drawn.find((q) => q.kind === 'friend' && q.id === id), E = FD[id].eat;
    const mx = d ? d.x0 + (d.e.mouth ? d.e.mouth[0] : d.e.w / 2) : f.x, my = d ? d.y0 + (d.e.mouth ? d.e.mouth[1] : d.e.h / 3) : f.headY + 10;
    if (r.kind === 'full' || r.kind === 'bad') {
      // refused: turns the head away, pushes the treat back (it stays in the fridge)
      AUDIO.play('nope'); f.look = [-Math.sign(HOME.mk.x - f.x) || 1, 0]; f.lookUntil = t + 1.8; f.pose = 'sulky'; f.poseUntil = t + 1.8;
      if (d) HOME.fx.spawn('img', mx, my - 6, { img: ART.food(food), vx: Math.sign(HOME.mk.x - f.x) * 40, vy: -60, g: 260, life: 0.6 });
      if (!quiet) { const l = r.kind === 'full' ? E.full : (E.badOf && E.badOf[food]) || pick(E.bad), dd = fsay(id, l); if (r.kind === 'bad' && Math.random() < 0.6) later(dd + 0.3, () => monkeySay(pick(DATA.LINES.fNope), 'sad')); }
      HOME.face('sad', 'o', 1); return r.kind;
    }
    f.pose = ({ pusya: 'nuzzle', monty: 'bellyPat', mosq: 'loop', zhuk: 'spinHop' }[id]) || 'happy'; f.poseUntil = t + 1.8; hop(f, r.kind === 'fav' ? 120 : 70);
    AUDIO.play('chomp'); later(0.26, () => AUDIO.play('chomp'));
    if (d) {
      const hx0 = HOME.mk.x, hy0 = HOME.headTop() + 14, T = 0.28, gGrav = 240;
      HOME.fx.spawn('img', hx0, hy0, { img: ART.food(food), vx: (mx - hx0) / T, vy: (my - hy0 - 0.5 * gGrav * T * T) / T, g: gGrav, life: T + 0.05 });
      later(T, () => {
        for (let i = 0; i < 6; i++) HOME.fx.spawn('crumb', mx + (Math.random() - 0.5) * 8, my, { c: i % 2 ? '#e8c070' : '#c8843a', vx: (Math.random() - 0.5) * 42, vy: -20 - Math.random() * 32, g: 260, life: 0.62 });
        if (id === 'monty') { for (let i = 0; i < 4; i++) HOME.fx.spawn('crumb', f.x + rnd(-10, 10), f.y, { c: '#6a4a30', vx: rnd(-20, 20), vy: -22, g: 200, life: 0.5 }); }
        if (id === 'mosq' || id === 'zhuk') { for (let i = 0; i < 4; i++) HOME.fx.spawn('spark', mx + rnd(-10, 10), my - rnd(4, 14), { vy: -14, life: 0.55 }); }
      });
      const nh = r.kind === 'fav' ? 9 : r.kind === 'like' ? 3 : 1;
      for (let k = 0; k < nh; k++) HOME.fx.spawn('heart', mx + (nh > 1 ? rnd(-14, 14) : 0), my - 14 + rnd(-4, 4), { vy: -rnd(14, 30), vx: nh > 1 ? rnd(-8, 8) : 0, life: 1.2, wob: 5, fadeIn: k * 0.07 });
      if (r.kind === 'fav') HOME.fx.spawn('ring', mx, my - 10, { r0: 4, r1: 22, life: 0.45, c: '#ff8ab0' });
    }
    if (r.kind === 'fav') later(0.5, () => AUDIO.play('happy'));
    if (r.crave) { later(0.7, () => { AUDIO.play('coin'); const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; UI.float(mx, my + ty - 24 - (HOME.camY || 0), '+5', UI.I('coin')); }); }
    HOME.face('happy', 'smile', 1.2);
    if (!quiet) fsay(id, r.food.kg < 0 ? 'Ой, я похудел' + (FD[id].she ? 'а' : '') + '!' : r.crave ? E.crave : r.kind === 'fav' ? E.fav : pick(E[r.kind]));
    return r.kind;
  }

  function hereCoords(room) {
    const out = [];
    for (const id of IDS) if (F[id].room === room) out.push({ id, x: F[id].x, y: F[id].y });
    return out;
  }
  function info() {
    const room = HOME.room, asleep = S().sleeping && room === 'zal';
    const fat = {}, fr = {}; for (const id of IDS) { const st = S().friends[id] || {}, fs = GAME.friendship(id), cr = GAME.crave(id); fat[id] = Math.round((st.fat || 0) * 100) / 100; fr[id] = { fp: fs.fp, lv: fs.lv, md: fs.md, mood: fs.mood, crave: cr.id + (cr.done ? '✓' : ''), known: Object.assign({}, st.known) }; }
    return { fat, f: fr, party: party ? { kind: party.kind, act: party.act, auto: party.auto, lights: Math.round(party.lights * 100) / 100, bites: party.bites } : null, here: IDS.filter((id) => F[id].room === room).map((id) => ({ id, x: Math.round(F[id].x), y: Math.round(F[id].y), mode: F[id].mode })), visitor: visitorId(), scene: scene ? scene.id : null, bubble: UI.fbubbleText || null, speaker: bub ? bub.who : null, guest: guest ? { id: guest.id, host: guest.host, room: F[guest.id].room, ph: guest.ph, mode: F[guest.id].mode } : null, heist: heist ? { target: heist.target || 'pusya', ph: heist.ph, src: heist.src } : null, offer: t < offerUntil, nap: !!(F.pusya.nap || F.mosq.nap || F.monty.nap),
      pillows: room === 'zal' ? { carrot: asleep ? 'hug' : pillowOpts(PIL.carrot).mood, pepper: asleep ? 'sleep' : pillowOpts(PIL.pepper).mood } : null };
  }
  function openMenuBook() {
    const mp = GAME.menuProgress ? GAME.menuProgress() : { favsFound: 0, favsTotal: IDS.length, allFavs: false, rewardUnlocked: false, list: [] };
    const foodChips = (arr) => arr.length ? arr.map((k) => `<img class="mb-f" src="${UI.F(k)}" title="${UI.esc((DATA.FOODS[k] && DATA.FOODS[k].name) || k)}" alt="">`).join('') : '<span class="mb-muted">—</span>';
    const rows = mp.list.map((e) => {
      const Fd = FD[e.id];
      const favHtml = e.fav ? `<img class="mb-f" src="${UI.F(e.fav)}" alt=""><b>${UI.esc(DATA.FOODS[e.fav].name)}</b>` : '<span class="mb-muted">? (попробуй угостить)</span>';
      return `<div class="mb-row notch"><img class="mb-p" src="${FART.portrait(e.id)}" alt=""><div class="mb-tx"><b>${Fd.name}</b><div>★ Любит: ${favHtml}</div><div>♥ Нравится: ${foodChips(e.likes)}</div><div>✕ Не ест: ${foodChips(e.bads)}</div></div></div>`;
    }).join('');
    return UI.modal(`<button type="button" class="x notch mbox-x" data-close aria-label="Закрыть">✕</button><h2>Блокнот вкусов</h2><p class="fsc">Любимых блюд открыто: <b>${mp.favsFound}/${mp.favsTotal}</b></p><div class="mbook">${rows}</div>
      <p class="fsc">${mp.rewardUnlocked ? 'Награда: доска «Меню друзей» висит на кухне ✓' : 'Узнай любимое блюдо каждого друга — откроется памятная доска на кухню!'}</p><button class="btn w sm" data-close>Закрыть</button>`, { dismiss: true });
  }
  const C = {
    F, FLY, FLYUP, HOMES, IDS, S, SND, VSPOT,
    anchor, canVisit, cancelScene, enterRoom, fl, fsay, gain, goAway, goHome,
    hop, idx, later, leave, moveTo, pairTalk, pick, quip, reactAll, rnd, run,
    spLeftTxt, squishF, visitorId, waitFor, walkTo,
    get t() { return t; },
    get scene() { return scene; },
    get guest() { return guest; },
    set guest(v) { guest = v; },
    get party() { return party; },
    set party(v) { party = v; },
    get forceCakeHeist() { return forceCakeHeist; },
    set forceCakeHeist(v) { forceCakeHeist = v; },
    get heist() { return heist; },
    set heist(v) { heist = v; },
    get hGame() { return hGame; },
    set hGame(v) { hGame = v; },
    get heistMoving() { return heistMoving; },
    set heistMoving(v) { heistMoving = v; },
    get offerUntil() { return offerUntil; },
    set offerUntil(v) { offerUntil = v; },
    get offerT() { return offerT; },
    set offerT(v) { offerT = v; },
  };
  function register(kind, init) {
    if (kind === 'heist') HEIST = init(C);
    else if (kind === 'party') PARTY = init(C);
  }
  return { register, behindTable, levelUp, boxes, _gift: gift, party: (o) => PARTY.startParty(o), _party: (o) => PARTY.startParty(Object.assign({ force: true }, o)), _endParty: () => PARTY.endParty(), _tryParty: () => PARTY.tryParty(), partyOn: () => !!party, partyKind: () => (party ? party.kind : null), cakeHeistTap: (x, y) => PARTY.cakeHeistTap(x, y), _forceCakeHeist: (v) => { forceCakeHeist = v; }, _cakeHeist: () => (party && party.heist) ? Object.assign({}, party.heist) : null, _abPlate: () => !!(party && party.abPlate), abCakeState: () => (party && party.abCake) ? party.abCake : null, drawSlice: drawHeldSlice, dashaParty: (b) => PARTY.startParty({ kind: 'dasha', force: true, bday: b }), doorT: () => 0, update, render, at, tap, hold, release, card, chat, special, hereCoords, info, feed, feedPick, openMenuBook, openOutings: () => HEIST.openOutings(), canShoo, shoo, _lastShoo: () => lastShoo, busy: () => !!scene, moving: () => IDS.some((id) => { const f = F[id]; return f.room === (typeof HOME !== 'undefined' ? HOME.room : '') && (!!f.path || f.hopWait > 0 || f.jy < 0 || f.vy !== 0 || t < f.talkUntil || (f.pose && f.pose !== 'idle' && t < f.poseUntil) || Math.abs(f.vsx || 0) > 0.08 || Math.abs(f.vsy || 0) > 0.08 || Math.abs(f.vrot || 0) > 0.04); }), sceneActive, tapScene, hosting: () => !!(party || visitorId() || heist), growParty: (st) => PARTY.startParty({ kind: 'grow', stage: st, force: true }), _cake: () => (party && party.cake) || null, heist: (src) => HEIST.startHeist(src || 'api'), heistOK: () => HEIST.heistOK(), heistLeft: () => HEIST.heistLeft(), heistLightCheck: (target) => HEIST.heistLightCheck(target), heistCoins: (target, lvl) => HEIST.heistCoins(target, lvl), heistEnergy: (target, lvl) => HEIST.heistEnergy(target, lvl), heistInteractive: () => HEIST.heistInteractive(), heistActive: () => HEIST.heistActive(), heistFor: (tId) => HEIST.heistFor(tId), heistState: () => hGame ? Object.assign({}, hGame) : null, heistAct: (type) => HEIST.heistAction(type), outingMosq: () => HEIST.startMosqOuting(), outingMonty: () => HEIST.startMontyOuting(), mosqOutOK: () => HEIST.mosqOutOK(), montyOutOK: () => HEIST.montyOutOK(), mosqOutLeft: () => HEIST.mosqOutLeft(), montyOutLeft: () => HEIST.montyOutLeft(), PAIR, _guest: startGuest, HOMES, VSPOT, IDS, say: fsay, quip, reactAll, reactOne, targetsInRoom, leaveRoom, onLeaveHome,
    _joke: (id) => PARTY.joke(id), _visit: startVisit, _greetNow: () => { greetNow = true; greetT = -1; }, _photoStageInfo: () => ({ hero: { x: Math.round(HOME.mk.x), y: Math.round(HOME.mk.y) }, heroFront: !!(party && (party.photoStage || party.act === 'photo')), friends: IDS.filter((id) => F[id].room === HOME.room).map((id) => ({ id, x: Math.round(F[id].x), y: Math.round(F[id].y) })) }), _stagePhoto: () => PARTY.stagePhoto(), _photoReady: () => PARTY.photoReady(), CALL, _reset: () => { party = null; forceCakeHeist = null; guest = null; heist = null; hGame = null; heistMoving = false; if (typeof UI !== 'undefined' && UI.setHeistHud) UI.setHeistHud(null); if (typeof UI !== 'undefined' && UI.chideBubble) UI.chideBubble(); offerUntil = 0; offerT = 0; HOME.sneak(false); F.pusya.nap = false; F.mosq.nap = false; F.monty.nap = false; F.zhuk.ride = false; F.zhuk.onFur = false; AUDIO.stop('disco'); if (typeof AUDIO !== 'undefined' && /^heist_/.test(AUDIO.trackId)) AUDIO.track('home'); cancelScene(); timers = []; for (const id of IDS) { F[id].carryCake = null; F[id].plate = false; F[id].plateEat = false; goHome(F[id]); } }, _skip: (s) => { t += s; }, _setPose: (id, pose, dur = 2) => { if (F[id]) { F[id].pose = pose; F[id].poseUntil = t + dur; } }, _F: F, _PIL: PIL, get t() { return t; }, get drawn() { return drawn; } };
})();
