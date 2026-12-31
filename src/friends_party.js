'use strict';
// ===== Friend parties, growth/Dasha celebrations, cake heist & group photos =====
FRIENDS.register('party', (C) => {
  const { F, FLY, FLYUP, HOMES, IDS, S, SND, VSPOT, anchor, canVisit, cancelScene, enterRoom, fl, fsay, goAway, goHome, hop, later, leave, moveTo, pairTalk, pick, quip, reactAll, rnd, run, squishF, waitFor, walkTo } = C;
  // ---------- «Все вместе»: all three come over to his room and hang out (disco / cake / group photo / jokes), then go home ----------
  const PT = DATA.PARTY, PARTY_CD = 2 * 3600e3, PKINDS = ['disco', 'cake', 'photo', 'jokes'], PSPOT = {};
  for (const r of DATA.ROOMS) PSPOT[r.id] = (ROOMS.spots(r.id, {}) || {}).party || {};
  const ezIn = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * c; };
  function cakeHeistTap(x, y) {
    const h = C.party && C.party.heist;
    if (!h || h.ph !== 'approach') return false;
    if (Math.hypot(x - h.x, y - (h.y - 22)) > 34) return false;
    h.ph = 'shooed'; h.t = 0; h.outcome = 'saved'; h.fx0 = h.x; h.fy0 = h.y;
    if (typeof CHEEPS !== 'undefined' && CHEEPS.recordShoo) {
      CHEEPS.recordShoo('cakesSaved');
    } else {
      const cs = S().cheeps;
      if (cs) { cs.shooed = (cs.shooed || 0) + 1; cs.cakesSaved = (cs.cakesSaved || 0) + 1; }
    }
    if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(3, 'cheeps_cake');
    AUDIO.play('cheeps_flee'); AUDIO.play('pop');
    if (typeof UI !== 'undefined' && UI.toast) UI.toast('Тортик спасён! +3 🪙', UI.I ? UI.I('coin') : undefined);
    for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', h.x + rnd(-10, 10), h.y - rnd(8, 30), { vy: -18, life: 0.48 });
    if (typeof UI !== 'undefined' && UI.cbubble && typeof CHEEPS_LINES !== 'undefined') {
      UI.cbubble(CHEEPS_LINES.scream('flee'), h.x, h.y + HOME.topY() - 44, 1400);
    }
    if (HOME.cheepsReact) HOME.cheepsReact('shoo', h.x, h.y);
    reactAll(C.party.room, 'shoo', h.x, h.y);
    if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.cakeLine) {
      const ab = CHEEPS_LINES.cakeLine('cakeSavedAb');
      const mo = CHEEPS_LINES.cakeLine('cakeSavedMonty');
      if (typeof CHEEPS !== 'undefined' && CHEEPS.enqueueAbibyan) {
        if (ab) CHEEPS.enqueueAbibyan('cakeSavedAb', { line: ab, room: C.party.room, minDelay: 0.25, dur: 2700, allowBusy: true });
        if (mo && CHEEPS.enqueueFriend) CHEEPS.enqueueFriend('monty', mo, { room: C.party.room, minDelay: 1.0, dur: 2600, kind: 'cakeSavedMonty' });
      } else {
        if (ab) later(0.25, () => { if (HOME.say && !S().sleeping) HOME.say(ab.text, ab.mood, { dur: 2200, face: true }); });
        if (mo) later(1.0, () => { if (F.monty && F.monty.room === HOME.room) quip('monty', mo.text, mo.mood, { keepMonkey: true, dur: 2200 }); });
      }
    }
    return true;
  }
  function montyBringCake(isGrow, num) {
    if (!C.party) return 0.1;
    const m = F.monty;
    const cakeSpec = { lit: 1, grow: isGrow ? 1 : 0, num: num || 0 };
    if (!m || m.room !== C.party.room) {
      C.party.cake = Object.assign({ x: 90, y: 306, stolen: false }, cakeSpec);
      AUDIO.play('pop');
      for (let k = 0; k < 10; k++) HOME.fx.spawn('spark', 90 + rnd(-18, 18), 296 + rnd(-14, 6), { vy: -20, life: 0.7 });
      return 0.9;
    }
    const orig = pslot(m, C.party.room);
    m.carryCake = cakeSpec;
    m.pose = 'happy'; m.poseUntil = C.t + 2.4;
    m.look = [Math.sign(90 - m.x) || 1, 0]; m.lookUntil = C.t + 2.4;
    if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.cakeLine) {
      const ln = CHEEPS_LINES.cakeLine('montyArrive');
      if (ln) quip('monty', ln.text, ln.mood, { keepMonkey: true, dur: 2200 });
    }
    moveTo(m, 90, 294, 66, 0, () => {
      m.carryCake = null;
      if (!C.party) return;
      C.party.cake = Object.assign({ x: 90, y: 306, stolen: false }, cakeSpec);
      AUDIO.play('pop');
      for (let k = 0; k < 12; k++) HOME.fx.spawn('spark', 90 + rnd(-20, 20), 294 + rnd(-16, 6), { vy: -20, life: 0.8 });
      moveTo(m, orig[0], orig[1], 62, 0);
    });
    return Math.max(1.2, (m.path ? m.path.dur : 0.9) + 0.55);
  }
  function cakeHeistStep() {
    if (!C.party || !C.party.cake) return 0.05;
    const shouldHeist = C.forceCakeHeist !== null ? !!C.forceCakeHeist : (Math.random() < 0.6);
    C.forceCakeHeist = null;
    if (!shouldHeist) return 0.05;
    const side = Math.random() < 0.5 ? -1 : 1;
    C.party.heist = {
      ph: 'approach', t: 0, maxT: 1.85, side,
      x: side < 0 ? -18 : 198, y: 304, sx: side < 0 ? -18 : 198, tx: 90 + side * 14,
      carryingCake: null, outcome: null, done: false,
    };
    AUDIO.play('cheeps_scream');
    if (typeof UI !== 'undefined' && UI.cbubble && typeof CHEEPS_LINES !== 'undefined') {
      UI.cbubble(CHEEPS_LINES.scream('pop'), C.party.heist.tx, C.party.heist.y + HOME.topY() - 44, 2100);
    }
    const hx = C.party.heist.tx, hy = C.party.heist.y;
    for (const f of here()) {
      f.pose = f.id === 'pusya' ? 'startled' : f.id === 'mosq' ? 'buzzShake' : 'peekPop';
      f.poseUntil = C.t + 1.9;
      f.look = [Math.sign(hx - f.x) || 1, 0];
      f.lookUntil = C.t + 1.9;
      hop(f, 55);
      HOME.fx.spawn('spark', f.x, f.headY - 8, { c: '#ffd23a', vy: -18, life: 0.45 });
    }
    if (HOME.face) HOME.face('wide', 'o', 1.8);
    return 0.05;
  }
  const partyLeft = () => Math.max(0, (S().friends.partyAt || 0) + PARTY_CD - Date.now());
  // a friend who lives in this room stays at home (Пуся on her sofa, Монти in his box, Москит by the bath); the others get party places
  function pslot(f, r) { const h = HOMES[f.id]; if (h.room === r) return [h.x, h.y, h.gy || h.y]; const v = PSPOT[r][f.id] || VSPOT[r]; return FLY[f.id] ? [v[0], v[1] - (v[2] || FLYUP), v[1]] : [v[0], v[1], v[1]]; }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const phase = (name) => () => { if (C.party) C.party.act = name; return 0.05; };
  const here = () => IDS.map((id) => F[id]).filter((f) => f.mode === 'party' && f.room === HOME.room);
  const arrived = () => IDS.every((id) => F[id].mode === 'party' && F[id].room === (C.party && C.party.room) && !F[id].path);
  function startParty(o = {}) {
    const s = S(), r = HOME.room;
    if (C.party || s.sleeping || APP.scene !== 'home' || (!o.force && partyLeft() > 0)) return false;
    cancelScene(); C.guest = null; const kind = o.kind || pick(PKINDS.filter((k) => k !== s.friends.partyLast));
    C.party = { kind, room: r, auto: !!o.auto, act: 'gather', lights: 0, lt: 0, ball: 0, beat: -1, t0: 0, cake: null, bites: 0, stage: o.stage };
    s.friends.partyAt = Date.now(); if (kind !== 'grow') { s.friends.partyDay = GAME.dayStr(new Date()); s.friends.partyLast = kind; } /* Round 17: a growth party doesn't use up the daily one */ s.friends.visitAt = Date.now(); GAME.save(true);
    let k = 0;
    for (const id of shuffle(IDS)) {
      const f = F[id]; f.until = 0;
      if (f.room === r) { f.mode = 'party'; const v = pslot(f, r); f.gy = v[2]; if (Math.hypot(v[0] - f.x, v[1] - f.y) > 2) walkTo(f, v[0], v[1], FLY[id] ? 70 : 55, 0); continue; }
      goHome(f); f.mode = 'party';
      later(0.4 + 0.9 * k++, () => { if (!C.party || f.mode !== 'party' || HOME.room !== C.party.room) return; const d = enterRoom(f, r, false, null, pslot(f, r)); AUDIO.play(SND[id]); f.pose = 'happy'; f.poseUntil = C.t + d + 0.6; });
    }
    const L = [], two = shuffle(IDS).slice(0, 2), by = pick(IDS);
    if (kind === 'dasha') { run('party', dashaScript(o.bday), finishParty); return true; } // Round 22: her birthday
    if (kind === 'grow') { run('party', [...growScript(o.stage | 0), phase('bye'), ['a', pick(DATA.GPARTY.bye), 'happy'], () => { partyReward(); return 0.6; }, fl(by, PT.bye[by]),
      () => { HOME.act('wave'); for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.2; } return 0.6; }], finishParty); return true; }
    if (o.auto) L.push(waitFor(arrived, 10), fl('pusya', PT.surprise), ['a', pick(DATA.LINES.pWow), 'happy']);
    else L.push(['a', pick(DATA.LINES.pCall), 'happy'], waitFor(arrived, 10));
    L.push(fl(two[0], PT.hi[two[0]]), fl(two[1], PT.hi[two[1]]), ...pairTalk(), ['a', pick(DATA.LINES['p_' + kind]), 'happy'], phase(kind), ...PACT[kind](), phase('bye'),
      ['a', pick(DATA.LINES.pBye), 'happy'], () => { partyReward(); return 0.6; }, fl(by, PT.bye[by]), () => { HOME.act('wave'); for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.2; } return 0.6; });
    run('party', L, finishParty);
    return true;
  }
  // Round 17: the growth party — «Сюрприз!», a cake with the number candle of the stage, he blows it, the friends cheer, one gives the
  // stage gift (it flies to him in a box → puff → he wears it; one he has → 30 coins), cake for all, a countdown photo for the album
  const HERO_PHOTO = [90, 278];
  const PHOTO_SLOTS = {
    default: { monty: [28, 258, 258], zhuk: [58, 262, 262], pusya: [150, 260, 260], mosq: [130, 178, 256] },
    balcony: { monty: [48, 256, 256], zhuk: [124, 288, 288], pusya: [152, 288, 288], mosq: [134, 178, 256] },
  };
  function photoSlot(id, r) {
    const table = PHOTO_SLOTS[r] || PHOTO_SLOTS.default;
    return table[id] || PHOTO_SLOTS.default[id] || [140, 260, 260];
  }
  function stagePhoto() {
    if (!C.party) return 0.1;
    const r = C.party.room || HOME.room;
    C.party.photoStage = true;
    C.party.stageT = C.t;
    if (HOME.stageHero) HOME.stageHero(HERO_PHOTO[0], HERO_PHOTO[1]);
    for (const id of IDS) {
      const f = F[id];
      if (!f || f.room !== r) continue;
      const sl = photoSlot(id, r);
      f.gy = sl[2];
      f.onFur = false;
      if (Math.hypot(sl[0] - f.x, sl[1] - f.y) > 2) walkTo(f, sl[0], sl[1], FLY[id] ? 85 : 70, 0);
      else { f.path = null; f.x = sl[0]; f.y = sl[1]; }
      f.look = [Math.sign(HERO_PHOTO[0] - sl[0]) || 0, 0];
      f.lookUntil = C.t + 5.5;
    }
    return 0.15;
  }
  function photoReady() {
    if (!C.party) return true;
    const r = C.party.room || HOME.room;
    const heroOk = !HOME.walking && Math.hypot(HOME.mk.x - HERO_PHOTO[0], HOME.mk.y - HERO_PHOTO[1]) <= 4;
    const frOk = IDS.every((id) => {
      const f = F[id];
      if (!f || f.room !== r) return true;
      const sl = photoSlot(id, r);
      return !f.path && Math.hypot(f.x - sl[0], f.y - sl[1]) <= 4;
    });
    if ((heroOk && frOk) || C.t - (C.party.stageT || C.t) >= 3.0) {
      if (HOME.stageHero) { HOME.mk.x = HERO_PHOTO[0]; HOME.mk.y = HERO_PHOTO[1]; HOME.stageHero(HERO_PHOTO[0], HERO_PHOTO[1]); }
      for (const id of IDS) {
        const f = F[id];
        if (!f || f.room !== r) continue;
        const sl = photoSlot(id, r);
        f.path = null; f.x = sl[0]; f.y = sl[1]; f.gy = sl[2]; f.bob = 0; f.onFur = false;
        f.pose = 'happy'; f.poseUntil = C.t + 4.8;
        f.look = [Math.sign(HERO_PHOTO[0] - sl[0]) || 0, 0]; f.lookUntil = C.t + 4.8;
      }
      return true;
    }
    return false;
  }
  function growScript(st) {
    const GP = DATA.GPARTY, A = DATA.AGES[st] || DATA.AGES[0], ord = shuffle(IDS), giver = IDS[st % IDS.length], gid = DATA.GIFT(st);
    return [waitFor(arrived, 10), fl(ord[0], GP.surprise[ord[0]]), ['a', pick(GP.wow), 'happy'], phase('cake'),
      () => montyBringCake(true, st),
      fl(ord[1], GP.blow[ord[1]]), ['a', pick(DATA.LINES.pWish), 'happy'],
      () => { if (!C.party || !C.party.cake) return 0.2; C.party.cake.lit = 0; AUDIO.play('blow'); for (let k = 0; k < 6; k++) HOME.fx.spawn('puff', 86 + (k % 3) * 4, 276, { c: '#d8d8e0', r0: 1.5, r1: 4.5, vy: -14, vx: rnd(-4, 4), life: 0.9, alpha: 0.75 }); later(0.5, () => AUDIO.play('cheer'));
        for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.6; hop(f, 90); } HOME.face('happy', 'laugh', 1.4); HOME.hop(90); return 1.2; },
      () => cakeHeistStep(), waitFor(() => !C.party || !C.party.heist || C.party.heist.done, 5.5),
      waitFor(() => !(typeof CHEEPS !== 'undefined' && CHEEPS.speechBusy && CHEEPS.speechBusy()) && !(typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking()), 9),
      fl(ord[2], GP.cheer[ord[2]]), phase('gift'), fl(giver, GP.gift[giver]),
      () => { const f = F[giver], tx = HOME.mk.x, ty = HOME.headTop() + 20, T = 0.7, g = 260, fx0 = f ? f.x : 40, fy0 = f ? f.headY + 8 : 250; AUDIO.play('whoosh');
        HOME.fx.spawn('img', fx0, fy0, { img: ART.icon('gift'), vx: (tx - fx0) / T, vy: (ty - fy0 - 0.5 * g * T * T) / T, g, life: T });
        later(T, () => { const r = gid ? GAME.giftCloth(gid) : (GAME.addCoins(30, 'gift'), 'coins'), C = gid && DATA.CLOTHES[gid]; AUDIO.play('star');
          for (let k = 0; k < 8; k++) HOME.fx.spawn('puff', tx + rnd(-16, 16), ty + rnd(-14, 18), { c: '#ffffff', r0: 2, r1: 7, life: 0.6, alpha: 0.85 });
          for (let k = 0; k < 6; k++) HOME.fx.spawn('heart', tx + rnd(-20, 20), ty - rnd(0, 16), { vy: -22, life: 1.1, wob: 4 });
          if (r === 'cloth') UI.toast('Подарок от друзей: ' + C.name + '!', UI.clothThumb(gid), 'gold'); else UI.toast('Подарок от друзей: 30 монет!', UI.I('coin'), 'gold');
          HOME.face('happy', 'laugh', 1.6); C.scene && C.scene.q.unshift(['a', pick(r === 'cloth' ? GP.thanks : GP.coins), 'happy']); });
        return T + 0.5; },
      ...bitePairSteps(ord[0], ord[1]), ...bitePairSteps(ord[2], ord[3]), ...biteSteps(null), ['a', pick(DATA.LINES.pYum), 'happy'], () => { C.party.cake = null; C.party.abPlate = false; C.party.abCake = null; return 0.3; },
      phase('photo'), stagePhoto, waitFor(photoReady, 3.5), ['a', pick(GP.photo), 'happy'], () => { for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 4.5; } return 0.2; }, () => count(3), () => count(2), () => count(1),
      () => { count(0); const top = Math.min(120, Math.min(HOME.headTop(), ...here().map((f) => f.headY)) - 14); HOME.photo({ title: 'Праздник: ' + A.name, cap: S().name + ' и друзья', top, k: 'grow:' + st });
        const ms = S().moments || (S().moments = {}); ms['grow:' + st] = 1; later(0.9, () => { if (C.party) C.party.photoStage = false; }); return 1.3; }, ['w', 0.3]];
  }
  // Round 22: Дашулик's birthday (DATA.DASHA, dasha.js) — «Сюрприз!», the cake with her candles: she blows them out (the microphone or a
  // finger; the scene waits as long as it takes), cheers, the presents (coins + cakes in the fridge), cake for all, the photo, the hint
  function dashaScript(b) {
    const DP = DATA.DASHA.party, LN = DATA.LINES, ord = shuffle(IDS), giver = pick(IDS);
    const L = [waitFor(arrived, 10), fl(ord[0], DP.surprise[ord[0]]), fl(ord[1], DP.surprise[ord[1]]), ['a', pick(LN.dWow), 'happy'], phase('cake'),
      () => { C.party.cake = { x: 90, y: 306, dasha: 1 }; for (const f of here()) { f.look = [Math.sign(90 - f.x) || 1, 1]; f.lookUntil = C.t + 6; } return DASHA.cakeIn(b); },
      ['a', pick(LN.dWish), 'happy'], () => { DASHA.blowStart(); return 0.3; }, waitFor(() => !DASHA.cakeLit(), 1e7),
      () => { for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.8; hop(f, 95); } return 1.3; },
      fl(ord[2], DP.cheer[ord[2]]), ['a', pick(LN.dYay), 'happy'],
      phase('dance'),
      () => {
        C.party.lt = 1; C.party.danceEnd = C.t + 3.8; C.party.beat = -1; C.party.t0 = C.t;
        AUDIO.play('disco'); AUDIO.duck(true, 'disco'); HOME.act('dance', { noMoment: true });
        for (let k = 0; k < 10; k++) {
          HOME.fx.spawn('spark', rnd(20, 160), rnd(160, 260), { vy: -rnd(20, 45), life: 1.2 });
          HOME.fx.spawn('star', rnd(25, 155), rnd(170, 240), { vy: -rnd(15, 30), life: 1.5 });
        }
        return 0.3;
      },
      fl(ord[0], 'Праздничный танец!', 'happy'),
      () => Math.max(0.1, (C.party ? C.party.danceEnd : 0) - C.t),
      () => {
        if (C.party) C.party.lt = 0; AUDIO.stop('disco'); AUDIO.duck(false, 'disco'); AUDIO.play('cheer');
        for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.5; hop(f, 90); }
        HOME.face('happy', 'laugh', 1.5); HOME.hop(90);
        return 1.0;
      },
      phase('gift'), fl(giver, DP.gift[giver]),
      ...bitePairSteps(ord[0], ord[1]), ...bitePairSteps(ord[2], ord[3]), ...biteSteps(null),
      () => DASHA.gifts(F[giver]), ['a', pick(LN.dGifts), 'happy'], ['a', pick(LN.pYum), 'happy'],
      phase('photo'), stagePhoto, waitFor(photoReady, 3.5), ['a', pick(LN.dPhoto), 'happy'], () => { for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 4.5; } return 0.2; }, () => count(3), () => count(2), () => count(1),
      () => { count(0); const top = Math.min(120, Math.min(HOME.headTop(), ...here().map((f) => f.headY)) - 14); DASHA.photo(top); later(0.9, () => { if (C.party) C.party.photoStage = false; }); return 1.3; }, ['w', 0.3]];
    L.push(() => { C.party.cake = null; DASHA.cakeOut(); return 0.4; }, phase('bye'), ['a', pick(LN.dBye), 'happy'], fl(ord[3], DP.bye[ord[3]]),
      () => { HOME.act('wave'); for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 1.2; } return 0.6; });
    return L;
  }
  function partyReward() {
    GAME.partyReward(); const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; const ht = HOME.headTop() + ty - (HOME.camY || 0); UI.float(HOME.mk.x + 30, ht, '+20', UI.I('fun')); later(0.35, () => { UI.float(HOME.mk.x - 30, ht, '+10', UI.I('coin')); AUDIO.play('coin'); });
    for (const f of here()) for (let k = 0; k < 4; k++) HOME.fx.spawn('heart', f.x + rnd(-8, 8), f.headY + rnd(0, 10), { vy: -rnd(16, 28), life: 1.2, wob: 5, fadeIn: k * 0.12 });
  }
  // everybody goes home their own way (through the hall doors / towards the side of their room); a friend who lives here just stays
  function finishParty() {
    if (!C.party) return; const r = C.party.room; C.party = null; AUDIO.stop('disco'); AUDIO.duck(false, 'disco'); if (typeof UI !== 'undefined' && UI.chideBubble) UI.chideBubble(); let k = 0;
    for (const id of IDS) {
      const f = F[id]; f.plate = false; f.plateEat = false; f.carryCake = null; if (f.mode !== 'party') continue;
      if (HOMES[id].room === r) { const h = HOMES[id]; f.mode = 'home'; if (Math.hypot(h.x - f.x, h.y - f.y) > 2) walkTo(f, h.x, h.y, 55, 0, () => goHome(f)); continue; }
      f.mode = 'leave'; later(0.15 + 0.55 * k++, () => goAway(f));
    }
    S().friends.visitAt = Date.now();
  }
  function endParty() { if (!C.party) return; const was = C.party.kind; C.party = null; C.forceCakeHeist = null; if (typeof UI !== 'undefined' && UI.chideBubble) UI.chideBubble(); if (was === 'dasha') DASHA.abort(); if (C.scene && C.scene.id === 'party') cancelScene(); AUDIO.stop('disco'); AUDIO.duck(false, 'disco'); for (const id of IDS) { F[id].plate = false; F[id].plateEat = false; F[id].carryCake = null; if (F[id].mode === 'party' || F[id].mode === 'leave') goHome(F[id]); } }
  // once a day they come over by themselves. Round 15: any time from 10:00 to 21:59 (was only 17–22, so many never saw it), a few
  // minutes into the visit home (partyAfter: 1.5–4 min of this session), never at night, never twice a day
  let partyAfter = rnd(90, 240);
  function tryParty() {
    const s = S(), hr = new Date().getHours();
    if (hr < 10 || hr >= 22 || C.t < partyAfter || s.friends.partyDay === GAME.dayStr(new Date()) || partyLeft() > 0 || !canVisit()) return false;
    return startParty({ auto: true });
  }
  // ---- the activities ----
  function count(n) { const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0; const ht = HOME.headTop() + ty - (HOME.camY || 0); UI.float(HOME.mk.x, ht - 26, n ? String(n) : 'Банан!', n ? null : UI.I('camera')); AUDIO.play(n ? 'beep' : 'beepGo'); return 0.8; }
  const BITE_STAND = { monty: 16, pusya: 12, zhuk: 7, mosq: 5 };
  const BITE_YOFF = { zhuk: 1, monty: 2, pusya: 3 };
  function cakeReachPos(f, ck, origX) {
    const plateHalfW = ck.dasha ? 30 : 18;
    const side = origX <= ck.x ? -1 : 1;
    const stand = BITE_STAND[f.id] || 12;
    const rx = Math.max(16, Math.min(164, ck.x + side * (plateHalfW + stand)));
    const ry = FLY[f.id] ? ck.y - 8 : ck.y - (BITE_YOFF[f.id] || 2);
    return [rx, ry];
  }
  function biteSteps(id) {
    return [() => startBite(id), waitFor(() => !C.party || !C.party.cake || C.party.cake.stolen || C.party.biteDone, 5.5)];
  }
  function bitePairSteps(idA, idB) {
    let pair = { left: 2 };
    const mark = () => { pair.left--; if (pair.left <= 0 && C.party) C.party.pairDone = true; };
    return [
      () => {
        pair = { left: (idA ? 1 : 0) + (idB ? 1 : 0) };
        if (C.party) C.party.pairDone = pair.left <= 0;
        const ck = C.party && C.party.cake;
        if (!ck || ck.stolen) { if (C.party) C.party.pairDone = true; return 0.05; }
        if (idA) startBite(idA, mark, 0.85);
        if (idB) later(0.35, () => { if (C.party && C.party.cake && !C.party.cake.stolen) startBite(idB, mark, 0.85); else mark(); });
        return 0.05;
      },
      waitFor(() => !C.party || !C.party.cake || C.party.cake.stolen || C.party.pairDone, 6.2),
    ];
  }
  function startBite(id, onDone, eatDur) {
    const ck = C.party && C.party.cake;
    const finish = onDone || (() => { if (C.party) C.party.biteDone = true; });
    const eT = eatDur || 1.15;
    if (!ck || ck.stolen) { finish(); return 0.05; }
    if (!onDone) C.party.biteDone = false;
    const f = id && F[id];
    if (f) {
      const orig = anchor(f), origX = orig[0], origY = orig[1], origGy = f.gy;
      const [rx, ry] = cakeReachPos(f, ck, origX);
      const spGo = FLY[f.id] ? 118 : f.id === 'pusya' ? 72 : f.id === 'monty' ? 68 : 64;
      const spBack = FLY[f.id] ? 110 : f.id === 'pusya' ? 66 : f.id === 'monty' ? 62 : 58;
      f.look = [Math.sign(ck.x - rx) || 1, 1]; f.lookUntil = C.t + 3.0;
      if (FLY[f.id]) f.gy = ck.y + 2;
      moveTo(f, rx, ry, spGo, 0, () => {
        if (!C.party || !C.party.cake || C.party.cake.stolen) { f.plate = false; f.plateEat = false; f.gy = origGy; finish(); return; }
        f.look = [Math.sign(ck.x - f.x) || 1, 1]; f.lookUntil = C.t + 1.2;
        squishF(f, 1.08, 0.93);
        later(0.28, () => {
          if (!C.party || !C.party.cake || C.party.cake.stolen) { f.plate = false; f.plateEat = false; f.gy = origGy; finish(); return; }
          C.party.bites++; AUDIO.play('pop'); f.plate = true; f.plateEat = false; f.pose = null; f.poseUntil = 0;
          const sx = ck.x + (Math.sign(f.x - ck.x) || 1) * 8;
          for (let i = 0; i < 3; i++) HOME.fx.spawn('spark', sx + rnd(-4, 4), ck.y - rnd(6, 14), { vy: -16, life: 0.45 });
          moveTo(f, origX, origY, spBack, 0, () => {
            f.gy = origGy;
            if (!C.party) { f.plate = false; f.plateEat = false; finish(); return; }
            f.plateEat = true; f.pose = 'eat'; f.poseUntil = C.t + eT;
            AUDIO.play('chomp'); later(0.25, () => AUDIO.play('chomp'));
            HOME.fx.spawn('heart', f.x, f.headY - 8, { vy: -16, life: 1 });
            for (let i = 0; i < 6; i++) HOME.fx.spawn('crumb', f.x + rnd(-4, 4), f.headY + 12, { c: i % 2 ? '#fff0f4' : '#f2c27a', vx: rnd(-25, 25), vy: rnd(-35, -15), g: 260, life: 0.6 });
            later(0.30, () => { finish(); });
            later(eT, () => {
              f.plateEat = false; f.plate = false;
              if (C.party) { f.pose = 'happy'; f.poseUntil = C.t + 1.1; hop(f, 75); }
            });
          });
        });
      });
      return 0.05;
    }
    const hx0 = HOME.mk.x, hy0 = HOME.mk.y;
    const onArrive = () => {
      if (!C.party || !C.party.cake || C.party.cake.stolen) { if (C.party) { C.party.abCake = null; C.party.abPlate = false; C.party.biteDone = true; } return; }
      C.party.abCake = { ph: 'reach', t: C.t };
      later(0.28, () => {
        if (!C.party || !C.party.cake || C.party.cake.stolen) { if (C.party) { C.party.abCake = null; C.party.abPlate = false; C.party.biteDone = true; } return; }
        C.party.bites++; C.party.abPlate = true; C.party.abCake = { ph: 'hold', t: C.t };
        AUDIO.play('pop'); HOME.face('happy', 'smile', 1.8);
        for (let i = 0; i < 3; i++) HOME.fx.spawn('spark', ck.x + rnd(-6, 6), ck.y - rnd(6, 14), { vy: -16, life: 0.45 });
        const onBack = () => {
          if (!C.party) return;
          C.party.abCake = { ph: 'eat', t: C.t };
          AUDIO.play('chomp'); later(0.25, () => AUDIO.play('chomp'));
          HOME.fx.spawn('heart', HOME.mk.x, HOME.headTop() + 12, { vy: -18, life: 1 });
          for (let i = 0; i < 6; i++) HOME.fx.spawn('crumb', HOME.mk.x + rnd(-4, 4), HOME.headTop() + 30, { c: i % 2 ? '#fff0f4' : '#f2c27a', vx: rnd(-25, 25), vy: rnd(-35, -15), g: 260, life: 0.6 });
          HOME.hop(65); GAME.stat('food', 6);
          if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.cakeLine && HOME.say && !S().sleeping) {
            const ln = CHEEPS_LINES.cakeLine('abibyanSlice');
            if (ln) HOME.say(ln.text, 'happy', { dur: 2200, face: true });
          }
          later(0.95, () => {
            if (C.party) { C.party.abPlate = false; C.party.abCake = null; C.party.biteDone = true; }
          });
        };
        if (!HOME.walkTo || !HOME.walkTo(hx0, hy0, onBack, true)) onBack();
      });
    };
    if (!HOME.walkTo || !HOME.walkTo(ck.x, ck.y - 6, onArrive, true)) onArrive();
    return 0.05;
  }
  function laugh(teller) {
    AUDIO.play('giggle'); HOME.face('happy', 'laugh', 1.8); HOME.hop(70); let k = 0;
    for (const f of here()) { if (f.id === teller) continue; f.pose = 'happy'; f.poseUntil = C.t + 1.6; later(0.15 * k++, () => { hop(f, 100); AUDIO.play(SND[f.id]); }); }
    for (let i = 0; i < 5; i++) HOME.fx.spawn('note', HOME.mk.x + rnd(-30, 30), HOME.headTop() + rnd(-6, 20), { vy: -18, life: 1.1, wob: 4, c: i % 3 });
    return 0.9;
  }
  const PACT = {
    disco: () => { const [a, b] = shuffle(IDS); return [() => { if (!C.party) return 0.1; C.party.lt = 1; C.party.discoEnd = C.t + 8.2; C.party.beat = -1; C.party.t0 = C.t; AUDIO.play('disco'); AUDIO.duck(true, 'disco'); HOME.act('dance', { noMoment: true }); return 0.3; },
      ['w', 2], fl(a, PT.disco[a]), ['w', 0.5], fl(b, PT.disco[b]), () => Math.max(0.1, (C.party ? C.party.discoEnd : 0) - C.t), () => { if (C.party) C.party.lt = 0; AUDIO.stop('disco'); AUDIO.duck(false, 'disco'); AUDIO.play('cheer'); return 0.9; }]; },
    cake: () => { const order = shuffle(IDS); return [() => montyBringCake(false, 0),
      ['a', pick(DATA.LINES.pWish), 'happy'], () => { if (!C.party || !C.party.cake) return 0.2; C.party.cake.lit = 0; AUDIO.play('blow'); for (let k = 0; k < 6; k++) HOME.fx.spawn('puff', 82 + (k % 3) * 8, 280, { c: '#d8d8e0', r0: 1.5, r1: 4.5, vy: -14, vx: rnd(-4, 4), life: 0.9, alpha: 0.75 }); later(0.5, () => AUDIO.play('cheer')); return 1.2; },
      () => cakeHeistStep(), waitFor(() => !C.party || !C.party.heist || C.party.heist.done, 5.5),
      waitFor(() => !(typeof CHEEPS !== 'undefined' && CHEEPS.speechBusy && CHEEPS.speechBusy()) && !(typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking()), 9),
      ...bitePairSteps(order[0], order[1]), () => (C.party && C.party.cake && !C.party.cake.stolen) ? (fsay(order[0], PT.cake[order[0]]), 0.55) : 0.05,
      ...bitePairSteps(order[2], order[3]), () => (C.party && C.party.cake && !C.party.cake.stolen) ? (fsay(order[2], PT.cake[order[2]]), 0.55) : 0.05,
      ...biteSteps(null), () => { if (C.party) { C.party.cake = null; C.party.abPlate = false; C.party.abCake = null; } return 0.3; }]; },
    photo: () => { const a = pick(IDS); return [stagePhoto, waitFor(photoReady, 3.5), fl(a, PT.photo[a]), () => { for (const f of here()) { f.pose = 'happy'; f.poseUntil = C.t + 4.5; } return 0.2; }, () => count(3), () => count(2), () => count(1),
      () => { count(0); const top = Math.min(HOME.headTop(), ...here().map((f) => f.headY)) - 14; HOME.photo({ title: 'Все вместе!', cap: S().name + ' и друзья', top, k: 'party' }); const ms = S().moments || (S().moments = {}); ms.party = 1; later(0.9, () => { if (C.party) C.party.photoStage = false; }); return 1.3; }, ['w', 0.3]]; },
    jokes: () => { const [a, b] = shuffle(IDS.filter((id) => PT.jokes[id])), ja = joke(a), jb = joke(b), [l1, l2] = shuffle(DATA.LINES.pLaugh);
      return [fl(a, ja[0], 'idle'), fl(a, ja[1], 'happy'), () => laugh(a), ['a', l1, 'happy'], fl(b, jb[0], 'idle'), fl(b, jb[1], 'happy'), () => laugh(b), ['a', l2, 'happy']]; },
  };
  // a bag per friend (S.friends[id].jk = told this round): no joke twice until all are told, never the same one twice in a row
  function joke(id) {
    const L = PT.jokes[id] || [], fs = S().friends[id]; if (!fs || L.length < 2) return L[0] || ['', ''];
    let told = Array.isArray(fs.jk) ? fs.jk.filter((i) => i < L.length) : []; const last = told[told.length - 1]; if (told.length >= L.length) told = [];
    const left = L.map((_, i) => i).filter((i) => !told.includes(i) && i !== last), i = left.length ? pick(left) : 0; told.push(i); fs.jk = told; return L[i];
  }
  function partyTick(dt) {
    const p = C.party;
    if (p.heist && !p.heist.done) {
      const h = p.heist; h.t += dt;
      if (h.ph === 'approach') {
        const u = Math.min(1, h.t / h.maxT);
        h.x = h.sx + (h.tx - h.sx) * (1 - Math.pow(1 - u, 2));
        if (typeof UI !== 'undefined' && UI.cbubbleTick) UI.cbubbleTick(h.x, h.y + HOME.topY() - 44);
        if (h.t >= h.maxT) {
          h.ph = 'escape'; h.t = 0; h.outcome = 'stolen'; h.ex0 = h.x;
          h.carryingCake = p.cake ? Object.assign({}, p.cake, { full: 1, lit: 0 }) : null;
          if (p.cake) p.cake.stolen = true;
          AUDIO.play('cheeps_scream'); AUDIO.play('whoosh');
          if (typeof UI !== 'undefined' && UI.cbubble && typeof CHEEPS_LINES !== 'undefined') {
            UI.cbubble(CHEEPS_LINES.scream('flee'), h.x, h.y + HOME.topY() - 48, 1600);
          }
          if (HOME.cheepsReact) HOME.cheepsReact('ambush', h.x, h.y);
          reactAll(p.room, 'ambush', h.x, h.y);
          if (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.cakeLine) {
            const ab = CHEEPS_LINES.cakeLine('cakeStolenAb');
            const mo = CHEEPS_LINES.cakeLine('cakeStolenMonty');
            const fid = pick(IDS.filter((id) => id !== 'monty' && F[id].room === p.room));
            const frL = fid && CHEEPS_LINES.cakeLine('cakeStolenFriend', fid);
            if (typeof CHEEPS !== 'undefined' && CHEEPS.enqueueAbibyan) {
              if (ab) CHEEPS.enqueueAbibyan('cakeStolenAb', { line: ab, room: p.room, minDelay: 0.3, dur: 2700, allowBusy: true });
              if (mo && CHEEPS.enqueueFriend) CHEEPS.enqueueFriend('monty', mo, { room: p.room, minDelay: 1.05, dur: 2600, kind: 'cakeStolenMonty' });
              if (frL && CHEEPS.enqueueFriend) CHEEPS.enqueueFriend(fid, frL, { room: p.room, minDelay: 1.35, dur: 2600, kind: 'cakeStolenFriend' });
            } else {
              if (ab) later(0.3, () => { if (HOME.say && !S().sleeping) HOME.say(ab.text, ab.mood, { dur: 2400, face: true }); });
              if (mo) later(1.1, () => { if (F.monty && F.monty.room === HOME.room) quip('monty', mo.text, mo.mood, { keepMonkey: true, dur: 2400 }); });
              if (frL) later(2.0, () => { if (F[fid] && F[fid].room === HOME.room) quip(fid, frL.text, frL.mood, { keepMonkey: true, dur: 2400 }); });
            }
          }
        }
      } else if (h.ph === 'shooed') {
        const u = Math.min(1, h.t / 0.55);
        if (u < 0.18) { h.x = h.fx0 - h.side * Math.sin(u / 0.18 * Math.PI) * 3; }
        else { const su = (u - 0.18) / 0.82; h.x = h.fx0 + (h.sx - h.fx0) * ezIn(su); }
        if (typeof UI !== 'undefined' && UI.cbubbleTick) UI.cbubbleTick(h.x, h.y + HOME.topY() - 44);
        if (u >= 1) { h.done = true; }
      } else if (h.ph === 'escape') {
        const u = Math.min(1, h.t / 1.25);
        const ex = h.side < 0 ? -28 : 208;
        h.x = h.ex0 + (ex - h.ex0) * ezIn(u);
        if (Math.random() < dt * 8) HOME.fx.spawn('crumb', h.x + rnd(-6, 6), h.y - 34, { c: Math.random() < 0.5 ? '#ff8ab4' : '#f2c27a', vx: -h.side * rnd(8, 22), vy: rnd(-20, -4), g: 160, life: 0.45 });
        if (typeof UI !== 'undefined' && UI.cbubbleTick) UI.cbubbleTick(h.x, h.y + HOME.topY() - 48);
        if (u >= 1) { h.done = true; }
      }
    }
    p.lights += (p.lt - p.lights) * (1 - Math.exp(-4 * dt)); if (!p.lt && p.lights < 0.01) p.lights = 0; p.ball += ((p.lt ? 1 : 0) - p.ball) * (1 - Math.exp(-3 * dt));
    if (!p.lt) return;
    const b = Math.floor((C.t - p.t0) / 0.5);
    if (b !== p.beat) { p.beat = b; let k = 0; for (const f of here()) { if (!FLY[f.id] && (b + k++) % 2 === 0) hop(f, 75); f.look = [b % 2 ? 1 : -1, 0]; f.lookUntil = C.t + 0.5; f.pose = 'happy'; f.poseUntil = C.t + 0.45; }
      HOME.fx.spawn('note', rnd(20, 160), rnd(150, 230), { vy: -16, life: 1.2, wob: 4, c: b % 3 }); }
    if (!HOME.mk.act && !S().sleeping) HOME.act('dance', { noMoment: true });
  }
  // disco: the room dims, a mirror ball comes down, colour spots sweep the walls; the party cake (with candles until blown out)
  const SPOTC = ['#ff4fa0', '#4fd0ff', '#ffe04f', '#8aff6a'];
  let _discoCone = {};
  function getDiscoCone(col) {
    if (_discoCone[col]) return _discoCone[col];
    const w = 64, h = 150, cv = PX.canvas(w, h), x = cv.getContext('2d');
    const bayer = PX.bayer;
    x.fillStyle = col;
    for (let py = 0; py < h; py += 2) {
      const hw = 3 + (py / h) * 28;
      for (let px = 0; px < w; px += 2) {
        const d = Math.abs(px - w / 2) / hw;
        const dens = (1 - d * d) * (1 - py / h * 0.55);
        if (d < 1 && dens > bayer(px >> 1, py >> 1) + 0.48) x.fillRect(px, py, 2, 2);
      }
    }
    return (_discoCone[col] = cv);
  }
  const TAP_BM = [
    '###..##..###..#',
    '.#..#..#.#.#..#',
    '.#..####.#.#..#',
    '.#..#..#.#.#...',
    '.#..#..#.#.#..#',
  ];
  function drawTapBadge(P, cx, cy, pulse) {
    const col = pulse ? '#ffd23a' : '#ff5a5a';
    const bw = 19, bh = 9, x0 = cx - (bw >> 1), y0 = cy - bh;
    P.r(x0, y0, bw, bh, '#180c18');
    P.r(x0 + 1, y0 + 1, bw - 2, bh - 2, col);
    for (let r = 0; r < 5; r++) {
      const row = TAP_BM[r];
      for (let q = 0; q < row.length; q++) {
        if (row[q] === '#') P.p(x0 + 2 + q, y0 + 2 + r, '#180c18');
      }
    }
    // bobbing downward arrow below badge
    P.r(cx - 2, cy, 5, 1, '#180c18');
    P.r(cx - 1, cy + 1, 3, 1, '#180c18');
    P.p(cx, cy + 2, '#180c18');
    P.r(cx - 1, cy, 3, 1, col);
    P.p(cx, cy + 1, col);
  }
  function drawCakeStand(P, x, y, hw) {
    const INK = '#3b2433';
    P.r(x - hw - 1, y + 1, hw * 2 + 2, 4, INK);
    P.r(x - hw, y + 2, hw * 2, 2, '#f8f2e8');
    for (let sx = x - hw; sx < x + hw; sx += 4) {
      P.r(sx, y + 4, 3, 2, '#fff8f0');
      P.r(sx, y + 6, 3, 1, '#dfd2c0');
      P.p(sx + 3, y + 5, '#b8a898');
    }
    P.r(x - 5, y + 7, 10, 4, INK);
    P.r(x - 4, y + 7, 8, 3, '#a66a3c');
    P.r(x - 4, y + 7, 3, 3, '#c88852');
    P.r(x - 9, y + 10, 18, 3, INK);
    P.r(x - 8, y + 11, 16, 1, '#8c542c');
  }
  function drawParty(c, P) {
    const p = C.party; if (!p) return;
    if (p.cake && !p.cake.dasha) drawCake(P, p.cake); // Round 22: her cake is drawn by dasha.js
    if (p.heist && !p.heist.done && typeof CHEEPS_ART !== 'undefined') {
      const h = p.heist;
      const pose = h.ph === 'approach' ? 'scream' : 'flee';
      const e = CHEEPS_ART.sprite({ pose, f: Math.floor(C.t * 10) & 3 });
      c.drawImage(e.cv, Math.round(h.x - e.ox), Math.round(h.y - e.oy));
      if (h.ph === 'approach') {
        const pulse = Math.floor(C.t * 10) & 1;
        const rc = pulse ? '#ffd23a' : '#ff4a4a';
        const rr = 17 + (pulse ? 2 : 0), rx = Math.round(h.x), ry = Math.round(h.y - 22);
        // 4 crisp integer pixel corner brackets (zero anti-aliased arc)
        const arm = 5;
        P.r(rx - rr - 1, ry - rr - 1, arm + 2, 3, '#180c18'); P.r(rx - rr - 1, ry - rr - 1, 3, arm + 2, '#180c18');
        P.r(rx - rr, ry - rr, arm, 1, rc); P.r(rx - rr, ry - rr, 1, arm, rc);
        P.r(rx + rr - arm - 1, ry - rr - 1, arm + 2, 3, '#180c18'); P.r(rx + rr - 1, ry - rr - 1, 3, arm + 2, '#180c18');
        P.r(rx + rr - arm, ry - rr, arm, 1, rc); P.r(rx + rr, ry - rr, 1, arm, rc);
        P.r(rx - rr - 1, ry + rr - 1, arm + 2, 3, '#180c18'); P.r(rx - rr - 1, ry + rr - arm - 1, 3, arm + 2, '#180c18');
        P.r(rx - rr, ry + rr, arm, 1, rc); P.r(rx - rr, ry + rr - arm, 1, arm, rc);
        P.r(rx + rr - arm - 1, ry + rr - 1, arm + 2, 3, '#180c18'); P.r(rx + rr - 1, ry + rr - arm - 1, 3, arm + 2, '#180c18');
        P.r(rx + rr - arm, ry + rr, arm, 1, rc); P.r(rx + rr, ry + rr - arm, 1, arm, rc);
        const bob = Math.round(Math.sin(C.t * 10) * 2);
        drawTapBadge(P, rx, ry - rr - 6 + bob, pulse);
      }
      if (h.carryingCake) drawCake(P, Object.assign({}, h.carryingCake, { x: Math.round(h.x), y: Math.round(h.y - 40), full: 1, lit: 0, stolen: false }));
    }
    if (p.lights > 0.01) {
      const L = p.lights;
      c.save();
      c.globalAlpha = 0.50 * L;
      c.fillStyle = '#140826';
      c.fillRect(0, -100, 180, ((c.canvas && c.canvas.height) || 320) + 120);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        c.globalAlpha = 0.28 * L;
        const cx = Math.round(90 + Math.sin(C.t * 1.2 + i * 1.65) * 62) - 32;
        const cy = 62 + (i & 1) * 10;
        c.drawImage(getDiscoCone(SPOTC[i]), cx, cy);
      }
      c.restore();
    }
    if (p.ball > 0.02) {
      // anchored cleanly to the zal ceiling cornice (y0 = 42), clear of HUD icons
      const bx = 76, by = Math.round(44 + 28 * p.ball);
      P.vl(bx, 42, Math.max(0, by - 6 - 42), '#6b6b78');
      P.circ(bx, by, 7, '#3b2433'); P.circ(bx, by, 6, '#b8c4d4');
      const ph = Math.floor(C.t * 6);
      for (let y = -5; y <= 5; y += 3) for (let x = -5; x <= 5; x += 3) if (x * x + y * y < 30) P.p(bx + x + (ph % 3) - 1, by + y, (x + y + ph) % 2 ? '#ffffff' : '#7a8698');
      for (let i = 0; i < 16; i++) {
        const a = C.t * 1.1 + i * 0.393, r = 22 + (i % 4) * 20;
        if (Math.sin(C.t * 7 + i * 2.3) > 0) P.r(bx + Math.round(Math.cos(a) * r * 1.7), 232 + Math.round(Math.sin(a) * 28 + (i % 3) * 14), 2, 2, SPOTC[i % 4]);
      }
    }
  }
  // Round 17: the growth cake — two tiers, sprinkles and a big number candle (the stage); after the first bite it is the usual cake
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  function drawGrowCake(P, k, bites = 0) {
    const x = Math.round(k.x), y = Math.round(k.y), INK = '#3b2433';
    if (!k.full) drawCakeStand(P, x, y, 22);
    P.shadow(x, y + 1, 22, 3, 0.22); P.ell(x, y, 21, 4, INK); P.ell(x, y - 0.5, 20, 3.2, '#f4f4f0');
    const bSlice = k.stolen ? 0 : k.full ? 5 : Math.max(0, 5 - bites);
    if (!bSlice) { for (let i = 0; i < 6; i++) P.p(x - 10 + i * 4, y - 1, i % 2 ? '#f7d7e4' : '#a6cdf2'); return; }
    const bw = [0, 8, 15, 22, 29, 36][bSlice], b0 = x - 18, bh = 11, bt = y - bh - 1;
    P.r(b0 - 1, bt - 1, bw + 2, bh + 2, INK); P.r(b0, bt, bw, bh, '#f7d7e4'); P.r(b0, bt + bh - 3, bw, 2, '#e8a8c0'); P.r(b0, bt, bw, 3, '#ffffff');
    for (let i = 1; i < bw - 1; i += 3) P.r(b0 + i, bt + 3, 2, 1 + (i % 2), '#ffffff');
    for (let s = 1; s < bSlice; s++) { const sx = b0 + Math.round((bw / bSlice) * s); P.vl(sx, bt + 1, bh - 2, '#d8a0b8'); }
    if (bSlice < 5) P.vl(b0 + bw - 1, bt + 3, bh - 4, '#e2b8c8');
    if (bites < 3) {
      const tw = [22, 15, 8][bites], t0 = x - 11, th = 8, tt = bt - th;
      P.r(t0 - 1, tt - 1, tw + 2, th + 1, INK); P.r(t0, tt, tw, th, '#a6cdf2'); P.r(t0, tt, tw, 2, '#ffffff'); P.r(t0, tt + th - 2, tw, 1, '#7aa8d8');
      for (let i = 0; i < 5; i++) { const sx = t0 + 2 + i * 4; if (sx < t0 + tw - 1) P.p(sx, tt + 4 + (i % 2), ['#ff6a8a', '#ffd23a', '#7ae07a'][i % 3]); }
      if (bites === 0) {
        const g = DIG[Math.max(0, Math.min(9, k.num | 0))], cx = x - 3, cy = tt - 11; // the number candle, 2× pixels
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') { P.r(cx + c * 2 - 1, cy + r * 2 - 1, 4, 4, INK); }
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') { P.r(cx + c * 2, cy + r * 2, 2, 2, (r + c) % 2 ? '#ffd23a' : '#ffe98a'); }
        P.vl(x, cy - 3, 2, '#3b2433');
        if (k.lit) { const f4 = Math.floor(C.t * 9) & 3, lean = [0, 1, 0, -1][f4], q = (f4 === 0 || f4 === 2) ? 1 : 0; P.r(x - 1, cy - 7 - q, 3, 4 + q, '#ffd23a'); P.p(x + lean, cy - 8 - q, '#ff8a2a'); P.p(x, cy - 5, '#ffffff'); }
      }
    }
    for (let i = 0; i < 9; i++) { const sx = b0 + 3 + ((i * 7) % 31); if (sx < b0 + bw - 1) P.p(sx, bt + 5 + ((i * 3) % 4), ['#ffd23a', '#7ad0ff', '#ff6a8a', '#7ae07a'][i % 4]); }
  }
  function drawCake(P, k) {
    if (k.grow) { drawGrowCake(P, k, k.full ? 0 : (C.party ? C.party.bites || 0 : 0)); return; }
    const x = Math.round(k.x), y = Math.round(k.y), n = k.stolen ? 0 : k.full ? 5 : Math.max(0, 5 - (C.party ? C.party.bites || 0 : 0)), INK = '#3b2433';
    if (!k.full) drawCakeStand(P, x, y, 20);
    P.shadow(x, y + 1, 20, 3, 0.2); P.ell(x, y, 19, 4, INK); P.ell(x, y - 0.5, 18, 3.2, '#f4f4f0');
    if (!n) { for (let i = 0; i < 6; i++) P.p(x - 10 + i * 4, y - 1, i % 2 ? '#f2c27a' : '#ff8ab4'); return; }
    const w = [0, 7, 13, 19, 26, 32][n], x0 = x - 16, h = 14, top = y - h - 1;
    P.r(x0 - 1, top - 1, w + 2, h + 2, INK); P.r(x0, top, w, h, '#f2c27a'); P.r(x0, y - 4, w, 2, '#d89a50');
    P.r(x0, top + 6, w, 2, '#ff8ab4'); P.r(x0, top + 10, w, 1, '#d0305a'); P.r(x0, top, w, 4, '#fff4f8');
    for (let i = 1; i < w - 1; i += 4) P.r(x0 + i, top + 4, 2, 1 + (i % 3), '#fff4f8');
    for (let s = 1; s < n; s++) { const sx = x0 + Math.round((w / n) * s); P.vl(sx, top + 4, h - 5, '#b6723c'); P.vl(sx, top, 4, '#e2c2ce'); }
    if (n < 5) P.vl(x0 + w - 1, top + 4, h - 5, '#e0a860');
    for (let i = 0; i < n; i++) { const cx = x0 + 2 + i * 6; if (cx + 3 > x0 + w) break; P.r(cx, top - 3, 3, 3, '#d81e3a'); P.p(cx, top - 3, '#ff8a9a'); }
    for (let i = 0; i < 3; i++) { const cx = x0 + 7 + i * 9; if (cx + 2 > x0 + w) break; P.r(cx, top - 9, 2, 7, '#7ad0ff'); P.p(cx, top - 7, '#ffffff'); P.p(cx + 1, top - 4, '#ffffff');
      if (k.lit) { const f4 = Math.floor(C.t * 9 + i * 1.7) & 3, lean = f4 === 1 ? 1 : f4 === 3 ? -1 : 0, q = (f4 === 0 || f4 === 2) ? 1 : 0; P.r(cx, top - 12 - q, 2, 3 + q, '#ffd23a'); P.p(cx + lean, top - 13 - q, '#ff8a2a'); } }
  }

  return {
    cakeHeistTap, drawCake, drawParty, endParty, joke, partyLeft,
    partyTick, photoReady, pslot, stagePhoto, startParty, tryParty,
  };
});
