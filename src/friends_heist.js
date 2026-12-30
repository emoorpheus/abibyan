'use strict';
// ===== Sneaky heist outings with Zhuk (Pusya / Mosq / Monty) =====
FRIENDS.register('heist', (C) => {
  const { F, HOMES, S, SND, fsay, gain, goHome, hop, idx, later, moveTo, pick, rnd, run, spLeftTxt, squishF, visitorId, waitFor } = C;
  // ================= Round 15b #3 / v108: Interactive «Вылазки с Жучком» =================
  // Dynamic loot scales from smaller Lv 1 up to high-stakes Lv 6; failure confiscates exact current level stakes.
  const HEIST_CD = 40 * 60e3, LOOT = ['icecream', 'cake', 'pancake', 'watermelon', 'apple', 'banana'], HL = DATA.HEIST;
  const HEIST_SPEC = {
    pusya: {
      coinsByLvl: [3, 4, 5, 6, 8, 9],
      fun: 15, room: 'kitchen', title: 'Холодильник Пуси',
      pickFood: (s) => { const ok = LOOT.filter((k) => { const Fo = DATA.FOODS[k]; return Fo && (Fo.lvl || 0) <= s.lvl && (Fo.age || 0) <= s.grow.stage && (!GAME.ageDef().babble || Fo.kg < 0.3); }); return ok.length ? pick(ok) : 'banana'; },
    },
    mosq: {
      coinsByLvl: [3, 4, 5, 6, 7, 9],
      energyByLvl: [15, 16, 17, 18, 19, 20],
      fun: 15, room: 'bath', title: 'Аптечка Москита',
      pickFood: () => GAME.ageOK(DATA.FOODS.watermelon) ? 'watermelon' : 'apple',
    },
    monty: {
      coinsByLvl: [4, 6, 7, 9, 11, 13],
      fun: 15, room: 'balcony', title: 'Норка Монти',
      pickFood: () => GAME.ageOK(DATA.FOODS.porridge) ? 'porridge' : 'banana',
    },
  };
  const heistCoins = (target, lvl) => {
    const sp = HEIST_SPEC[target] || HEIST_SPEC.pusya;
    const lv = Math.max(1, Math.min(6, Math.round(Number(lvl !== undefined ? lvl : GAME.heistLevel(target)) || 1)));
    return sp.coinsByLvl[lv - 1];
  };
  const hCalm = () => (typeof GAME !== 'undefined' && GAME.bonuses) ? GAME.bonuses().vals.heistCalm : 0;
  const heistEnergy = (target, lvl) => {
    const sp = HEIST_SPEC[target];
    if (!sp || !sp.energyByLvl) return sp ? (sp.energy || 0) : 0;
    const lv = Math.max(1, Math.min(6, Math.round(Number(lvl !== undefined ? lvl : GAME.heistLevel(target)) || 1)));
    return sp.energyByLvl[lv - 1];
  };
  const bagUsed = {};
  function pickBag(key, arr) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    let bag = bagUsed[key];
    if (!bag || !bag.length) {
      bag = arr.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      bagUsed[key] = bag;
    }
    return arr[bag.pop()];
  }
  const heistLeft = () => Math.max(0, (S().friends.heistAt || 0) + HEIST_CD - Date.now());
  const heistInteractive = () => !!C.hGame;
  const heistActive = () => !!(C.heist || C.hGame);
  const heistFor = (tId) => !!(C.heist && (C.heist.target || 'pusya') === tId);
  function heistOK() { const z = F.zhuk, p = F.pusya, s = S(); return !C.heist && !C.scene && !C.party && !C.guest && !visitorId() && !s.sleeping && APP.scene === 'home' && z.mode === 'home' && z.room === HOMES.zhuk.room && !z.onFur && !z.path && p.mode === 'home' && p.room === HOMES.pusya.room && !p.path && heistLeft() <= 0; }
  function ridePos() { const mk = HOME.mk, ht = HOME.headTop(); return [mk.x + 2, ht + 6 + (mk.jy || 0)]; } // on top of his head, in the fur
  const hline = (l) => l[0] === 'p' ? ['f', l[1], l[2] || null, 'pusya'] : l[0] === 'f' ? ['f', l[1], l[2] || null, 'zhuk'] : l;
  function offer() { if (HOME.room !== HOMES.zhuk.room || !heistOK() || UI.hasModal() || HOME.trip) return; const z = F.zhuk; z.pose = 'happy'; z.poseUntil = C.t + 1.5; hop(z, 60); fsay('zhuk', pick(HL.offer)); C.offerUntil = C.t + 10; UI.toast('Жучок зовёт на вылазку — нажми на него!', UI.F('icecream')); }

  function syncHeistMusic(target) {
    if (typeof AUDIO !== 'undefined' && AUDIO.track) AUDIO.track('heist_' + (target || 'pusya'));
  }
  function restoreHomeMusic() {
    if (typeof AUDIO !== 'undefined' && AUDIO.track && /^heist_/.test(AUDIO.trackId) && (typeof APP === 'undefined' || APP.scene === 'home')) AUDIO.track('home');
  }
  function purgeSleepZ(f) {
    if (!f || typeof HOME === 'undefined' || !HOME.fx || !HOME.fx.list) return;
    const list = HOME.fx.list;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.type === 'z' && Math.abs(p.x - (f.x + 8)) < 26 && Math.abs(p.y - (f.headY || f.y - 16)) < 28) p.dead = 1;
    }
  }
  let _vigCv = null, _vigH = 0;
  function getHeistVig(h) {
    if (_vigCv && _vigH === h) return _vigCv;
    _vigH = h;
    _vigCv = PX.canvas(180, h);
    const x = _vigCv.getContext('2d');
    x.fillStyle = '#0c081a';
    const bayer = PX.bayer;
    for (let py = 0; py < h; py++) {
      const ny = (py / h - 0.45) * 2;
      for (let px = 0; px < 180; px++) {
        const nx = (px / 180 - 0.5) * 2;
        const d = Math.hypot(nx * 0.92, ny * 0.88) - 0.72;
        if (d > 0 && d * 1.35 > bayer(px, py) + 0.47) x.fillRect(px, py, 1, 1);
      }
    }
    return _vigCv;
  }
  function drawHeistOverlay(c, P) {
    const g = C.hGame; if (!g || !g.active) return;
    const curH = (c.canvas && c.canvas.height) || 320;
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    c.save();
    c.globalAlpha = Math.min(0.62, 0.28 + (g.risk || 0) * 0.22);
    c.drawImage(getHeistVig(curH), 0, -ty);
    c.restore();
    const tf = F[g.target];
    if (!tf || tf.room !== HOME.room) return;
    const bx = Math.round(tf.x), by = Math.max(12, Math.round((tf.headY || tf.y - 22) - 15));
    const isAlert = (g.target === 'pusya' && g.eye === 'alert') || (g.target === 'mosq' && g.twitch) || (g.target === 'monty' && g.risk > 0.72);
    const isWarn = (g.target === 'pusya' && g.eye === 'warn') || (g.target === 'monty' && !g.snore && !isAlert);
    const pulse = isAlert ? (Math.floor(C.t * 14) & 1) : 0;
    const bgCol = isAlert ? (pulse ? '#ff4a5a' : '#b82838') : isWarn ? '#8a6214' : '#26304c';
    const fgCol = isAlert ? '#fff4d8' : isWarn ? '#ffe878' : '#b8e0ff';
    P.r(bx - 5, by - 5, 11, 10, '#140c1e');
    P.r(bx - 4, by - 4, 9, 8, bgCol);
    if (isAlert) {
      P.r(bx, by - 3, 1, 4, fgCol); P.p(bx, by + 2, fgCol);
    } else if (isWarn) {
      P.r(bx - 1, by - 3, 3, 1, fgCol); P.p(bx + 1, by - 2, fgCol); P.p(bx, by - 1, fgCol); P.p(bx, by, fgCol); P.p(bx, by + 2, fgCol);
    } else {
      P.r(bx - 2, by - 3, 4, 1, fgCol); P.p(bx, by - 2, fgCol); P.p(bx - 1, by - 1, fgCol); P.p(bx - 2, by, fgCol); P.r(bx - 2, by + 1, 4, 1, fgCol);
    }
    if (isAlert || isWarn || g.risk > 0.12) {
      const rw = Math.max(0, Math.min(14, Math.round((g.risk || 0) * 14)));
      P.r(bx - 8, by + 6, 16, 4, '#140c1e');
      P.r(bx - 7, by + 7, 14, 2, '#3a2c44');
      if (rw > 0) P.r(bx - 7, by + 7, rw, 2, isAlert ? '#ff4a5a' : '#ffd23a');
    }
  }
  function beginHeistGame(target) {
    if (typeof UI !== 'undefined' && UI.fhideBubble) UI.fhideBubble();
    const lvl = GAME.heistLevel(target);
    const sp = HEIST_SPEC[target] || HEIST_SPEC.pusya;
    const lootFood = sp.pickFood(S());
    const hc = hCalm();
    if (C.heist) C.heist.targetFood = lootFood;
    syncHeistMusic(target);
    const base = { target, lvl, title: sp.title, lootFood, prog: 0, risk: 0, hold: false, active: true, outcome: null, age: 0 };
    if (target === 'pusya') {
      Object.assign(base, { stage: 'pull', timeLeft: (14 - 0.7 * (lvl - 1)) * (1 + hc * 0.4), eye: 'sleep', eyeT: 1.9 - 0.1 * (lvl - 1), eyeCycle: 0 });
    } else if (target === 'mosq') {
      const hw = ((0.34 - 0.035 * (lvl - 1)) / 2) * (1 + hc * 0.5);
      Object.assign(base, { stage: 'cast', timeLeft: (14.5 - 0.6 * (lvl - 1)) * (1 + hc * 0.4), cursor: 0.15, dir: 1, spd: (1.12 + 0.18 * (lvl - 1)) * (1 - hc * 0.35), zone: [0.5 - hw, 0.5 + hw], triesLeft: 2, twitch: false, twitchT: 1.8, castAnim: 0 });
    } else {
      Object.assign(base, { stage: 'dig', timeLeft: (13 - 0.6 * (lvl - 1)) * (1 + hc * 0.4), snore: true, snoreT: 1.6 });
    }
    C.hGame = base;
    if (typeof CHEEPS !== 'undefined' && CHEEPS.onRaidStart) {
      CHEEPS.onRaidStart(target, (HOMES[target] && HOMES[target].room) || HOME.room);
    }
    syncHeistHud();
  }
  function resolveHeistGame(won) {
    if (!C.hGame || !C.hGame.active) return;
    C.hGame.active = false; C.hGame.hold = false; C.hGame.outcome = won ? 'win' : 'fail';
    const target = C.hGame.target, food = C.hGame.lootFood;
    if (C.heist) {
      C.heist.won = !!won;
      C.heist.got = won ? food : null;
      C.heist.targetFood = food;
      C.heist.back = true;
    }
    if (typeof UI !== 'undefined' && UI.setHeistHud) UI.setHeistHud(null);
    if (typeof HOME !== 'undefined' && HOME.finishRaid) HOME.finishRaid(won, won ? food : null);
    C.hGame = null;
  }
  function heistAction(type) {
    if (!C.hGame || !C.hGame.active) return false;
    if (type === 'win') { resolveHeistGame(true); return true; }
    if (type === 'fail') { resolveHeistGame(false); return true; }
    if (type === 'up') { C.hGame.hold = false; return true; }
    if (type === 'down' || type === 'tap') {
      if (C.hGame.target === 'pusya') {
        C.hGame.hold = true; AUDIO.play('click');
      } else if (C.hGame.target === 'mosq') {
        if (C.hGame.stage === 'cast') {
          const hit = C.hGame.cursor >= C.hGame.zone[0] && C.hGame.cursor <= C.hGame.zone[1];
          if (hit) {
            AUDIO.play('pop');
            C.hGame.stage = 'reel'; C.hGame.castAnim = 1; C.hGame.risk = 0; C.hGame.twitch = false; C.hGame.twitchT = 1.6 - 0.1 * (C.hGame.lvl - 1);
            HOME.setRaidVisual({ aidPh: 'reel', aidCast: 1, aidDoor: 1, aidTaken: true, aidReel: 0 });
            HOME.fx.spawn('spark', 18, 53, { life: 0.45, vy: -12 });
            UI.toast('Попал в защёлку! Тащи витаминку!', UI.I('energy'));
          } else {
            AUDIO.play('tink'); C.hGame.triesLeft--; C.hGame.risk = Math.min(1, C.hGame.risk + 0.4);
            HOME.fx.spawn('ring', 18, 53, { r0: 2, r1: 9, life: 0.35, c: '#ff7868' });
            if (C.hGame.triesLeft <= 0) { AUDIO.play('fail'); resolveHeistGame(false); return true; }
            UI.toast('Мимо! Осталась ' + C.hGame.triesLeft + ' попытка', UI.I('lock'));
          }
        } else {
          C.hGame.hold = true;
        }
      } else if (C.hGame.target === 'monty') {
        const gainP = 0.13 - 0.008 * (C.hGame.lvl - 1);
        const addV = (0.26 + 0.03 * (C.hGame.lvl - 1)) * (C.hGame.snore ? 0.6 : 1.0) * (1 - hCalm());
        C.hGame.prog = Math.min(1, C.hGame.prog + gainP);
        C.hGame.risk = Math.min(1.05, C.hGame.risk + addV);
        HOME.setRaidVisual({ digPulse: true });
        for (let i = 0; i < 3; i++) HOME.fx.spawn('crumb', 102 + rnd(-6, 6), 286, { c: i % 2 ? '#8a5a34' : '#583820', sz: 2, vx: rnd(-18, 18), vy: -rnd(26, 44), g: 160, life: 0.4 });
        if (C.hGame.risk >= 1) { resolveHeistGame(false); return true; }
        if (C.hGame.prog >= 1) { resolveHeistGame(true); return true; }
      }
      syncHeistHud();
      return true;
    }
    return false;
  }
  function syncHeistHud() {
    if (!C.hGame || typeof UI === 'undefined' || !UI.setHeistHud) return;
    const g = C.hGame;
    let payload;
    if (g.target === 'pusya') {
      const stTxt = g.eye === 'alert' ? 'ПУСЯ СМОТРИТ! ОТПУСТИ!' : g.eye === 'warn' ? 'Ушки дёргаются! Приготовься…' : 'Пуся спит — тяни вкусняшку!';
      const stCls = g.eye === 'alert' ? 'bad' : g.eye === 'warn' ? 'warn' : 'ok';
      payload = { target: 'pusya', mode: 'meter', btnMode: 'hold', title: g.title, lvl: g.lvl, timeLeft: g.timeLeft, prog: g.prog, progLabel: 'Дверца холодильника', risk: g.risk, riskLabel: 'Шум / Подозрение', status: stTxt, statusCls: stCls, btnText: g.hold ? 'ТЯНЕМ…' : 'ДЕРЖИ: ТЯНУТЬ', btnCls: g.eye === 'alert' ? 'r' : 'g', danger: g.eye === 'alert' || g.risk > 0.65 };
    } else if (g.target === 'mosq') {
      if (g.stage === 'cast') {
        payload = { target: 'mosq', mode: 'aim', btnMode: 'tap', title: g.title, lvl: g.lvl, timeLeft: g.timeLeft, prog: g.prog, progLabel: 'Витаминка', cursor: g.cursor, zone: g.zone, triesLeft: g.triesLeft, riskLabel: 'Попади в зелёную зону', status: 'Подцепи защёлку аптечки удочкой!', statusCls: 'ok', btnText: 'ЗАБРОСИТЬ!', btnCls: 'g', danger: g.triesLeft === 1 };
      } else {
        const stTxt = g.twitch ? 'МОСКИТ ДЁРГАЕТСЯ! ОСТОРОЖНО!' : 'Тащи баночку плавно вниз!';
        payload = { target: 'mosq', mode: 'meter', btnMode: 'hold', title: g.title, lvl: g.lvl, timeLeft: g.timeLeft, prog: g.prog, progLabel: 'Подмотка лески', risk: g.risk, riskLabel: 'Натяжение / Шум', status: stTxt, statusCls: g.twitch ? 'bad' : 'ok', btnText: g.hold ? 'ТЯНЕМ ЛЕСКУ…' : 'ДЕРЖИ: ТАЩИТЬ', btnCls: g.twitch ? 'r' : 'g', danger: g.twitch || g.risk > 0.7 };
      }
    } else {
      const stTxt = g.snore ? 'Монти храпит — копай смелее!' : 'Тише! Вибрация слышна…';
      payload = { target: 'monty', mode: 'meter', btnMode: 'tap', title: g.title, lvl: g.lvl, timeLeft: g.timeLeft, prog: g.prog, progLabel: 'Клад в норке', risk: g.risk, riskLabel: 'Вибрация земли', status: stTxt, statusCls: g.risk > 0.72 ? 'bad' : g.snore ? 'ok' : 'warn', btnText: 'КОПАТЬ!', btnCls: g.risk > 0.72 ? 'r' : 'g', danger: g.risk > 0.72 };
    }
    UI.setHeistHud(payload, { down: () => heistAction('down'), up: () => heistAction('up') });
  }
  function heistTick(dt) {
    if (!C.hGame || !C.hGame.active) return;
    const g = C.hGame;
    g.age += dt; g.timeLeft -= dt;
    if (g.timeLeft <= 0) { resolveHeistGame(false); return; }
    if (typeof CHEEPS !== 'undefined' && CHEEPS.raidTick && CHEEPS.raidTick(dt, g)) { resolveHeistGame(false); return; }
    if (g.target === 'pusya') {
      const p = F.pusya;
      g.eyeT -= dt;
      if (g.eyeT <= 0) {
        if (g.eye === 'sleep') { g.eye = 'warn'; g.eyeT = Math.max(0.42, 0.72 - 0.06 * (g.lvl - 1)); p.ear = 2; p.pose = 'idle'; }
        else if (g.eye === 'warn') { g.eye = 'alert'; g.eyeT = 0.85 + 0.1 * (g.lvl - 1); p.nap = false; purgeSleepZ(p); p.pose = 'catch'; p.poseUntil = C.t + g.eyeT; p.look = [Math.sign(HOME.mk.x - p.x) || 1, 0]; AUDIO.play('mew'); }
        else { g.eye = 'sleep'; g.eyeT = Math.max(1.2, 2.0 - 0.14 * (g.lvl - 1)); p.nap = true; p.ear = 0; }
      }
      if (g.hold) {
        const riskK = 1 - hCalm();
        g.prog = Math.min(1, g.prog + (0.24 - 0.015 * (g.lvl - 1)) * dt);
        if (g.eye === 'alert') g.risk = Math.min(1, g.risk + (1.45 + 0.18 * (g.lvl - 1)) * riskK * dt);
        else if (g.eye === 'warn') g.risk = Math.min(1, g.risk + 0.25 * riskK * dt);
        else g.risk = Math.max(0, g.risk - 0.35 * dt);
      } else {
        g.risk = Math.max(0, g.risk - 0.42 * dt);
      }
      HOME.setRaidVisual({ door: g.prog });
      if (g.risk >= 1) { resolveHeistGame(false); return; }
      if (g.prog >= 1) { resolveHeistGame(true); return; }
    } else if (g.target === 'mosq') {
      const m = F.mosq;
      if (g.stage === 'cast') {
        g.cursor += g.dir * g.spd * dt;
        if (g.cursor >= 1) { g.cursor = 1; g.dir = -1; }
        if (g.cursor <= 0) { g.cursor = 0; g.dir = 1; }
        HOME.setRaidVisual({ aidPh: 'aim', aidCast: 0, aidDoor: 0, aidTaken: false });
      } else {
        g.twitchT -= dt;
        if (g.twitchT <= 0) {
          g.twitch = !g.twitch;
          g.twitchT = g.twitch ? (0.75 + 0.08 * (g.lvl - 1)) : Math.max(1.0, 1.8 - 0.14 * (g.lvl - 1));
          m.nap = !g.twitch;
          if (g.twitch) { purgeSleepZ(m); m.pose = 'buzzShake'; m.eyes = 'startled'; m.poseUntil = C.t + g.twitchT; AUDIO.play('buzz'); }
          else { m.pose = 'idle'; m.eyes = null; }
        }
        if (g.hold) {
          g.prog = Math.min(1, g.prog + 0.28 * dt);
          g.risk = Math.min(1, g.risk + (0.42 + 0.06 * (g.lvl - 1)) * (g.twitch ? 2.1 : 1.0) * (1 - hCalm()) * dt);
        } else {
          g.risk = Math.max(0, g.risk - 0.65 * dt);
        }
        HOME.setRaidVisual({ aidPh: 'reel', aidDoor: 1, aidTaken: true, aidReel: g.prog });
        if (g.risk >= 1) { resolveHeistGame(false); return; }
        if (g.prog >= 1) { resolveHeistGame(true); return; }
      }
    } else {
      const mo = F.monty;
      g.snoreT -= dt;
      if (g.snoreT <= 0) {
        g.snore = !g.snore;
        g.snoreT = g.snore ? 1.5 : 1.2;
        if (mo) {
          mo.nap = !!g.snore;
          if (g.snore) { mo.pose = 'idle'; mo.zT = 0.12; }
          else { purgeSleepZ(mo); mo.pose = 'peekPop'; mo.poseUntil = C.t + g.snoreT; squishF(mo, 0.94, 1.07); }
        }
      }
      g.risk = Math.max(0, g.risk - 0.46 * dt);
    }
    syncHeistHud();
  }
  function heistLightCheck(target) {
    if (target === 'pusya') {
      if (HOME.lightOn && HOME.lightOn('kitchen')) {
        return { ok: false, hint: pickBag('hint_pusya', HL.lightHints || ['Тсс! На кухне горит свет! Сначала выключи свет на кухне.']) };
      }
      return { ok: true };
    }
    if (target === 'mosq') {
      if (HOME.lightMode && HOME.lightMode('bath') !== 'dark') {
        const mh = (OL.mosq && OL.mosq.lightHints) || ['Тсс! В ванной горит свет! Выключи верхний свет и бра у зеркала.'];
        return { ok: false, hint: pickBag('hint_mosq', mh) };
      }
      return { ok: true };
    }
    if (target === 'monty') {
      if (HOME.balLanternOn && HOME.balLanternOn()) {
        const oh = (OL.monty && OL.monty.lightHints) || ['Тсс! На балконе горит свет! Выключи оба фонаря.'];
        return { ok: false, hint: pickBag('hint_monty', oh) };
      }
      return { ok: true };
    }
    return { ok: true };
  }
  function applyHeistOutcome(target, tf, isWin, lootFood, isPusya) {
    const s = S(), sp = HEIST_SPEC[target] || HEIST_SPEC.pusya;
    const prevLvl = GAME.heistLevel(target);
    const coins = heistCoins(target, prevLvl);
    const winCoins = Math.round(coins * (1 + hCalm() * 0.4));
    const enGain = heistEnergy(target, prevLvl);
    if (isWin && lootFood) {
      const nextLvl = GAME.setHeistLevel(target, Math.min(6, prevLvl + 1));
      const FOOD_QTY = 1;
      const n = s.inv[lootFood] = (s.inv[lootFood] || 0) + FOOD_QTY;
      GAME.emit('inv');
      GAME.addCoins(winCoins, 'heist_' + target);
      if (enGain) GAME.stat('energy', enGain);
      const enTxt = enGain ? ` и +${enGain} бодрости` : '';
      const msg = isPusya
        ? `Добыча у Пуси: +${winCoins} монет и +1 ${DATA.FOODS[lootFood].name} (×${n}) · ур. ${nextLvl}`
        : target === 'mosq'
          ? `Добыча у Москита: +${winCoins} монет${enTxt} · +1 ${DATA.FOODS[lootFood].name} (×${n}) · ур. ${nextLvl}`
          : `Добыча у Монти: +${winCoins} монет и +1 ${DATA.FOODS[lootFood].name} (×${n}) · ур. ${nextLvl}`;
      UI.toast(msg, isPusya ? UI.F(lootFood) : UI.I('coin'), 'gold', 4000);
      ALBUM.moment(isPusya ? 'heist' : 'heist_' + target, { title: isPusya ? 'Удачная вылазка' : target === 'mosq' ? 'Вылазка к Москиту' : 'Вылазка к Монти', cap: s.name + ' и Жучок', delay: 0.3, room: sp.room });
      GAME.save(true);
      return true;
    }
    const nextLvl = GAME.setHeistLevel(target, Math.max(1, prevLvl - 1));
    const pen = GAME.applyHeistPenalty(coins, lootFood || (C.heist && C.heist.targetFood));
    const targetDrop = GAME.friendPenalty ? GAME.friendPenalty(target, 15) : 0;
    const zhukDrop = GAME.friendPenalty ? GAME.friendPenalty('zhuk', 2) : 0;
    if (typeof UI !== 'undefined' && UI.coinLoss) UI.coinLoss();
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    const fy = HOME.headTop() + ty - (HOME.camY || 0);
    UI.float(HOME.mk.x - 10, fy - 4, '−' + pen.lostCoins, UI.I('coin'));
    if (pen.lostFood) later(0.28, () => UI.float(HOME.mk.x + 14, fy - 10, '−1', UI.F(pen.lostFood)));
    const foodTxt = pen.lostFood && DATA.FOODS[pen.lostFood] ? ` и ${DATA.FOODS[pen.lostFood].name}` : '';
    const who = isPusya ? 'Пуся забрала' : target === 'mosq' ? 'Москит забрал' : 'Монти забрал';
    const frName = isPusya ? 'Пуся' : target === 'mosq' ? 'Москит' : 'Монти';
    const lvlTxt = nextLvl < prevLvl ? ` · ур. ${nextLvl}` : '';
    UI.toast(`Попались! ${who}: −${pen.lostCoins} монет${foodTxt} · дружба: ${frName} −${targetDrop}, Жучок −${zhukDrop}${lvlTxt}`, UI.I('lock'), '', 4600);
    AUDIO.play('fail');
    GAME.save(true);
    return false;
  }
  function snatchBackVfx(tf, lootFood) {
    const im = lootFood && ART.food(lootFood);
    const sx = HOME.mk.x, sy = HOME.headTop() + 18;
    const dx = tf.x - sx, dy = (tf.headY || tf.y - 16) - sy;
    if (im) HOME.fx.spawn('img', sx, sy, { img: im, vx: dx * 1.9, vy: dy * 1.9 - 36, g: 120, life: 0.55 });
    for (let i = 0; i < 4; i++) {
      HOME.fx.spawn('crumb', sx + rnd(-6, 6), sy + 6, { c: '#ffd23a', sz: 2, vx: dx * 1.7 + rnd(-16, 16), vy: dy * 1.7 - 48 + rnd(-14, 14), g: 160, life: 0.6 });
    }
  }

  function zhukLightSay(hint) {
    if (HOME.room !== HOMES.zhuk.room) HOME.goTo(HOMES.zhuk.room, true);
    const z = F.zhuk;
    hop(z, 60); squishF(z, 1.12, 0.88);
    z.pose = 'talk'; z.poseUntil = C.t + 2.6;
    z.look = [Math.sign(HOME.mk.x - z.x) || 1, 0]; z.lookUntil = C.t + 3;
    fsay('zhuk', hint, 'warn');
  }
  function buildPlanLines(basePlan, zhukPairs, key, mapFn) {
    if (!zhukPairs || !zhukPairs.length) return basePlan.map(mapFn);
    const pair = pickBag(key, zhukPairs);
    return basePlan.map((l, idx) => mapFn(idx === 1 ? ['f', pair[0]] : idx === 3 ? ['f', pair[1], 'happy'] : l));
  }
  function startHeist(src) {
    if (!heistOK() || (HOME.trip && HOME.trip.kind !== 'walk') || UI.hasModal()) return false;
    if (HOME.stopTravel) HOME.stopTravel(true);
    const lchk = heistLightCheck('pusya');
    if (!lchk.ok) {
      AUDIO.play('nope');
      zhukLightSay(lchk.hint);
      return false;
    }
    if (HOME.room !== HOMES.zhuk.room) HOME.goTo(HOMES.zhuk.room, true);
    const z = F.zhuk, p = F.pusya, s = S(); z.ride = false; z.onFur = false; z.path = null; C.offerUntil = 0; C.heist = { target: 'pusya', ph: 'plan', src, won: false, got: null, targetFood: null }; s.friends.heistAt = Date.now(); GAME.save(true);
    syncHeistMusic('pusya');
    const stop = () => { if (C.scene) C.scene.q.length = 0; return 0.1; }; // something went wrong (a tap stopped him…): wrap up, no loot
    const go = (r, x, y, flag, dash) => () => { HOME.sneak(!dash); if (HOME.dash) HOME.dash(!!dash); C.heistMoving = true; const ok = HOME.travel(r, x, y, () => { C.heistMoving = false; if (C.heist) C.heist[flag] = true; }); if (!ok) C.heistMoving = false; return ok ? 0.3 : stop(); };
    const loot = () => HEIST_SPEC.pusya.pickFood(s);
    const planSeq = src === 'offer' ? HL.yes.map(hline) : buildPlanLines(HL.plan, HL.planZhuk, 'plan_pusya', hline);
    const tipSeq = [...HL.tiptoe.map(hline), ['f', pickBag('tip_pusya', HL.tiptoeZhuk), 'idle', 'zhuk']];
    run('zhuk', [...planSeq,
      () => { AUDIO.play('jingle'); HOME.lookAt(z.x, z.headY, 0.8); z.look = [Math.sign(HOME.mk.x - z.x) || 1, 0]; squishF(z, 1.18, 0.84); hop(z, 85); HOME.squish(1.06, 0.95, 0.05); HOME.hop(45); HOME.fx.spawn('spark', z.x, z.headY, { life: 0.45 }); return 0.25; },
      () => { const q = ridePos(); z.onFur = true; z.pose = 'fly'; z.poseUntil = C.t + 1; moveTo(z, q[0], q[1], 75, 28, () => { if (!C.heist || C.heist.ph === 'done') { goHome(z); return; } z.ride = true; z.onFur = true; HOME.squish(1.10, 0.91); squishF(z, 1.15, 0.86); HOME.fx.spawn('puff', q[0], q[1], { r0: 1, r1: 3, life: 0.35, alpha: 0.5, c: '#dfd3c0' }); }); return z.path.dur + 0.15; },
      () => { C.heist.ph = 'sneak'; p.nap = true; return go('kitchen', 118, 258, 'at')(); }, waitFor(() => C.heist && C.heist.at, 45),
      () => HOME.room === 'kitchen' && C.heist.at ? 0.1 : stop(), ...tipSeq,
      () => { C.heist.ph = 'fridge'; HOME.squish(0.90, 1.13); if (!HOME.fridgeSnack(loot, () => { if (C.heist) C.heist.back = true; })) return stop(); return 0.3; },
      waitFor(() => HOME.trip && HOME.trip.kind === 'fridge' && HOME.trip.ph === 'do', 10),
      () => { if (C.heist && HOME.trip && HOME.trip.kind === 'fridge') beginHeistGame('pusya'); return 0.1; },
      waitFor(() => C.heist && !C.hGame && C.heist.back, 60),
      () => {
        C.heist.ph = 'caught'; HOME.sneak(false);
        p.nap = false; p.pose = 'catch'; p.poseUntil = C.t + 2.4;
        if (!C.heist.won) {
          if (HOME.setRoomLight) HOME.setRoomLight('kitchen', true);
          AUDIO.play('switch');
          moveTo(p, Math.max(46, HOME.mk.x - 28), HOME.mk.y - 2, 78, 0);
          z.ride = false; z.onFur = false;
          moveTo(z, Math.min(168, HOME.mk.x + 22), HOME.mk.y + 6, 84, 10);
          HOME.fx.spawn('drop', z.x, z.headY, { vx: 12, vy: -24, g: 180, life: 0.55, c: '#bfe6ff' });
          return 0.65;
        }
        applyHeistOutcome('pusya', p, true, C.heist.got, true);
        return 0.4;
      },
      waitFor(() => !(typeof CHEEPS !== 'undefined' && CHEEPS.raidBusted && CHEEPS.raidBusted() && ((CHEEPS.speechBusy && CHEEPS.speechBusy()) || (typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking()))), 5.5),
      () => {
        p.look = [Math.sign(HOME.mk.x - p.x) || 1, 0]; p.lookUntil = C.t + 4; squishF(p, 0.80, 1.25); hop(p, 95);
        HOME.fx.spawn('ring', p.x, p.headY, { r0: 2, r1: 11, life: 0.4, c: C.heist.won ? '#ffd23a' : '#ff5c6c' });
        HOME.fx.spawn('spark', p.x + rnd(-6, 6), p.headY - 4, { life: 0.5 });
        AUDIO.play(SND.pusya);
        if (!C.heist.won) {
          snatchBackVfx(p, C.heist.targetFood);
          applyHeistOutcome('pusya', p, false, C.heist.got, true);
          const scold = pickBag('scold_pusya', HL.scoldFail || ['Мяу! Попались! Это мои вкусняшки!']);
          const zfail = pickBag('zfail_pusya', HL.zhukFail || ['Жу-у! Ой, ноги в руки!']);
          C.scene.q.unshift(hline(['p', scold]), () => { HOME.face('wide', 'o', 2.2, { pose: 'cover' }); return 0.4; }, ['a', 'Ой-ой-ой...', 'sad'], ['f', zfail, 'idle', 'zhuk'], ['a', 'Мы… прошто мимо проходили!', 'sad'], () => { moveTo(p, HOMES.pusya.x, HOMES.pusya.y, 70, 0); p.nap = false; return 0.55; });
        } else {
          const ex = pickBag('ex_pusya', HL.excuseWin || [HL.caught]);
          C.scene.q.unshift(hline(ex[0]), () => { HOME.face('wide', 'o', 2.4, { pose: 'cover' }); return 0.5; }, ...ex.slice(1).map(hline), () => { p.nap = true; return 0.6; });
        }
        return 0.2;
      },
      () => { C.heist.ph = 'run'; if (!z.ride && z.room !== 'hall') { const q = ridePos(); moveTo(z, q[0], q[1], 140, 22, () => { if (!C.heist || C.heist.ph === 'done') { goHome(z); return; } z.ride = true; z.onFur = true; HOME.squish(1.06, 0.94); }); return (z.path ? z.path.dur : 0.22); } return 0.05; },
      () => { HOME.hop(85); HOME.squish(0.88, 1.15); HOME.fx.spawn('drop', HOME.mk.x, HOME.headTop() + 4, { vx: -18, vy: -26, g: 200, life: 0.45, c: '#bfe6ff' }); return go('hall', 90, 262, 'home', true)(); }, waitFor(() => C.heist && C.heist.home, 45),
      () => { HOME.sneak(false); if (HOME.dash) HOME.dash(false); p.nap = false; z.ride = false; z.onFur = false; const h = HOMES.zhuk; AUDIO.play('jingle'); moveTo(z, h.x, h.y, 70, 24, () => goHome(z)); return z.path.dur + 0.2; },
      () => {
        if (C.heist && C.heist.won && HOME.room === 'hall') {
          const wline = pickBag('win_pusya', HL.homeWin || ['Жу-хи-хи! Удачная вылазка!']);
          C.scene.q.unshift(['f', wline, 'happy', 'zhuk'], HL.home[1]);
          C.heist.ph = 'done'; GAME.stat('fun', 15); GAME.friendChat('zhuk'); s.stats.heists = (s.stats.heists || 0) + 1; gain('+15', 'fun'); GAME.save(true);
        } else if (C.heist && !C.heist.won && HOME.room === 'hall') {
          const fline = pickBag('fail_home', HL.homeFail || ['Жу-у… Зато без шишек убежали!']);
          C.heist.ph = 'done'; C.scene.q.unshift(['f', fline, 'idle', 'zhuk'], ['a', 'Ладно, потом помиримшя.', 'sad']);
        }
        return 0.1;
      },
    ], endHeist);
    return true;
  }
  function endHeist() { // always: Жучок back on his hook, targets awake, normal walking, heist HUD closed
    const z = F.zhuk; C.heist = null; C.hGame = null; C.heistMoving = false;
    if (typeof CHEEPS !== 'undefined' && CHEEPS.raidClear) CHEEPS.raidClear();
    if (typeof UI !== 'undefined' && UI.setHeistHud) UI.setHeistHud(null);
    restoreHomeMusic();
    HOME.sneak(false); if (HOME.dash) HOME.dash(false);
    for (const id of ['pusya', 'mosq', 'monty']) {
      const tf = F[id]; if (!tf) continue;
      tf.nap = false;
      if (tf.room !== HOMES[id].room || tf.mode !== 'home' || tf.path) goHome(tf);
    }
    if (z.ride || z.onFur || z.room !== HOMES.zhuk.room || z.mode !== 'home' || z.path || z.x !== HOMES.zhuk.x || z.y !== HOMES.zhuk.y) {
      z.ride = false; z.onFur = false; z.path = null;
      goHome(z);
    }
  }

  // ================= v92 / v105: Sneaky Interactive Heist Outings with Жучок =================
  const OL = DATA.OUTINGS || {};
  const mosqOutLeft = () => Math.max(0, (S().friends.mosqOutAt || 0) + HEIST_CD - Date.now());
  const montyOutLeft = () => Math.max(0, (S().friends.montyOutAt || 0) + HEIST_CD - Date.now());
  const targetOK = (target, leftFn) => {
    const z = F.zhuk, tf = F[target], s = S();
    return !C.heist && !C.scene && !C.party && !C.guest && !visitorId() && !s.sleeping && APP.scene === 'home' &&
      z.mode === 'home' && z.room === HOMES.zhuk.room && !z.onFur && !z.path &&
      tf && tf.mode === 'home' && tf.room === HOMES[target].room && !tf.path && leftFn() <= 0;
  };
  const mosqOutOK = () => targetOK('mosq', mosqOutLeft);
  const montyOutOK = () => targetOK('monty', montyOutLeft);
  const tline = (target) => (l) => l[0] === 't' ? ['f', l[1], l[2] || null, target] : l[0] === 'f' ? ['f', l[1], l[2] || null, 'zhuk'] : l;
  function startHeistTarget(target, src) {
    if (target === 'pusya') return startHeist(src || 'card');
    const isMosq = target === 'mosq';
    if (!(isMosq ? mosqOutOK() : montyOutOK()) || (HOME.trip && HOME.trip.kind !== 'walk') || UI.hasModal()) return false;
    if (HOME.stopTravel) HOME.stopTravel(true);
    const lchk = heistLightCheck(target);
    if (!lchk.ok) {
      AUDIO.play('nope');
      zhukLightSay(lchk.hint);
      return false;
    }
    if (HOME.room !== HOMES.zhuk.room) HOME.goTo(HOMES.zhuk.room, true);
    const z = F.zhuk, tf = F[target], s = S(), D = OL[target];
    if (!D) return false;
    z.ride = false; z.onFur = false; z.path = null;
    C.offerUntil = 0;
    C.heist = { target, ph: 'plan', src: src || 'card', won: false, got: null, targetFood: null };
    s.friends[isMosq ? 'mosqOutAt' : 'montyOutAt'] = Date.now();
    GAME.save(true);
    syncHeistMusic(target);
    const stop = () => { if (C.scene) C.scene.q.length = 0; return 0.1; };
    const go = (r, x, y, flag, dash, opts) => () => { HOME.sneak(!dash); if (HOME.dash) HOME.dash(!!dash); C.heistMoving = true; const ok = HOME.travel(r, x, y, () => { C.heistMoving = false; if (C.heist) C.heist[flag] = true; }, opts); if (!ok) C.heistMoving = false; return ok ? 0.3 : stop(); };
    const tgtRoom = isMosq ? 'bath' : 'balcony';
    const tgtAt = isMosq ? [86, 260] : [102, 286];
    const enterOpts = isMosq ? { enterSide: 'right' } : undefined;
    const pickLoot = () => HEIST_SPEC[target].pickFood(s);
    const tl = tline(target);
    const planSeq = buildPlanLines(D.plan, D.planZhuk, 'plan_' + target, tl);
    const tipSeq = [...D.tiptoe.map(tl), ['f', pickBag('tip_' + target, HL.tiptoeZhuk), 'idle', 'zhuk']];
    run('zhuk', [
      ...planSeq,
      () => { AUDIO.play('jingle'); HOME.lookAt(z.x, z.headY, 0.8); z.look = [Math.sign(HOME.mk.x - z.x) || 1, 0]; squishF(z, 1.18, 0.84); hop(z, 85); HOME.squish(1.06, 0.95, 0.05); HOME.hop(45); HOME.fx.spawn('spark', z.x, z.headY, { life: 0.45 }); return 0.25; },
      () => { const q = ridePos(); z.onFur = true; z.pose = 'fly'; z.poseUntil = C.t + 1; moveTo(z, q[0], q[1], 75, 28, () => { if (!C.heist || C.heist.ph === 'done') { goHome(z); return; } z.ride = true; z.onFur = true; HOME.squish(1.10, 0.91); squishF(z, 1.15, 0.86); HOME.fx.spawn('puff', q[0], q[1], { r0: 1, r1: 3, life: 0.35, alpha: 0.5, c: '#dfd3c0' }); }); return z.path.dur + 0.15; },
      () => { C.heist.ph = 'sneak'; tf.nap = true; return go(tgtRoom, tgtAt[0], tgtAt[1], 'at', false, enterOpts)(); }, waitFor(() => C.heist && C.heist.at, 45),
      () => HOME.room === tgtRoom && C.heist && C.heist.at ? 0.1 : stop(),
      ...tipSeq,
      () => { C.heist.ph = isMosq ? 'aid' : 'burrow'; HOME.squish(0.90, 1.13); if (!HOME.heistRaid(target, pickLoot, () => { if (C.heist) C.heist.back = true; })) return stop(); return 0.3; },
      waitFor(() => HOME.trip && HOME.trip.ph === 'do' && (HOME.trip.kind === 'heistAid' || HOME.trip.kind === 'heistBurrow'), 12),
      () => { if (C.heist && HOME.trip) beginHeistGame(target); return 0.1; },
      waitFor(() => C.heist && !C.hGame && C.heist.back, 60),
      () => {
        C.heist.ph = 'caught'; HOME.sneak(false);
        tf.nap = false; tf.pose = isMosq ? 'startled' : 'peek'; tf.poseUntil = C.t + 2.4;
        if (!C.heist.won) {
          if (HOME.setRoomLight) HOME.setRoomLight(tgtRoom, true);
          AUDIO.play('switch');
          moveTo(tf, isMosq ? Math.min(156, HOME.mk.x + 26) : Math.max(40, HOME.mk.x - 24), isMosq ? HOME.mk.y - 26 : 284, 78, isMosq ? 16 : 0);
          z.ride = false; z.onFur = false;
          moveTo(z, Math.min(168, HOME.mk.x + 22), HOME.mk.y + 6, 84, 10);
          HOME.fx.spawn('drop', z.x, z.headY, { vx: 12, vy: -24, g: 180, life: 0.55, c: '#bfe6ff' });
          return 0.65;
        }
        applyHeistOutcome(target, tf, true, C.heist.got, false);
        return 0.4;
      },
      waitFor(() => !(typeof CHEEPS !== 'undefined' && CHEEPS.raidBusted && CHEEPS.raidBusted() && ((CHEEPS.speechBusy && CHEEPS.speechBusy()) || (typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking()))), 5.5),
      () => {
        tf.look = [Math.sign(HOME.mk.x - tf.x) || 1, 0]; tf.lookUntil = C.t + 4; squishF(tf, 0.80, 1.25); hop(tf, 95);
        HOME.fx.spawn('ring', tf.x, tf.headY, { r0: 2, r1: 11, life: 0.4, c: C.heist.won ? '#ffd23a' : '#ff5c6c' });
        HOME.fx.spawn('spark', tf.x + rnd(-6, 6), tf.headY - 4, { life: 0.5 });
        if (!isMosq) for (let i = 0; i < 4; i++) HOME.fx.spawn('crumb', tf.x + rnd(-10, 10), tf.y, { c: '#6a4a30', vx: rnd(-24, 24), vy: -26, g: 140, life: 0.55 });
        AUDIO.play(SND[target] || 'pop');
        if (!C.heist.won) {
          snatchBackVfx(tf, C.heist.targetFood);
          applyHeistOutcome(target, tf, false, C.heist.got, false);
          const scold = pickBag('scold_' + target, D.scoldFail || [isMosq ? 'З-з-з! Попались! Верните монеты!' : 'Бу-бу! Попались! Это моя заначка!']);
          const zfail = pickBag('zfail_' + target, HL.zhukFail || ['Жу-у! Ой, ноги в руки!']);
          C.scene.q.unshift(tl(['t', scold]), () => { HOME.face('wide', 'o', 2.2, { pose: 'cover' }); return 0.4; }, ['a', 'Ой-ой-ой...', 'sad'], ['f', zfail, 'idle', 'zhuk'], ['a', 'Мы… прошто мимо проходили!', 'sad'], () => { moveTo(tf, HOMES[target].x, HOMES[target].y, 70, 0); tf.nap = false; return 0.55; });
        } else {
          const ex = pickBag('ex_' + target, D.excuseWin || [D.caught]);
          C.scene.q.unshift(tl(ex[0]), () => { HOME.face('wide', 'o', 2.4, { pose: 'cover' }); return 0.5; }, ...ex.slice(1).map(tl), () => { tf.nap = true; return 0.6; });
        }
        return 0.2;
      },
      () => { C.heist.ph = 'run'; if (!z.ride && z.room !== 'hall') { const q = ridePos(); moveTo(z, q[0], q[1], 140, 22, () => { if (!C.heist || C.heist.ph === 'done') { goHome(z); return; } z.ride = true; z.onFur = true; HOME.squish(1.06, 0.94); }); return (z.path ? z.path.dur : 0.22); } return 0.05; },
      () => { HOME.hop(85); HOME.squish(0.88, 1.15); HOME.fx.spawn('drop', HOME.mk.x, HOME.headTop() + 4, { vx: -18, vy: -26, g: 200, life: 0.45, c: '#bfe6ff' }); return go('hall', 90, 262, 'home', true)(); }, waitFor(() => C.heist && C.heist.home, 45),
      () => { HOME.sneak(false); if (HOME.dash) HOME.dash(false); tf.nap = false; z.ride = false; z.onFur = false; const h = HOMES.zhuk; AUDIO.play('jingle'); moveTo(z, h.x, h.y, 70, 24, () => goHome(z)); return z.path.dur + 0.2; },
      () => {
        if (C.heist && C.heist.won && HOME.room === 'hall') {
          const wline = pickBag('win_' + target, D.homeWin || ['Жу-хи-хи! Удачная вылазка!']);
          C.scene.q.unshift(['f', wline, 'happy', 'zhuk'], D.home[1]);
          C.heist.ph = 'done'; GAME.stat('fun', 15); GAME.friendChat('zhuk'); s.stats.heists = (s.stats.heists || 0) + 1; gain('+15', 'fun'); GAME.save(true);
        } else if (C.heist && !C.heist.won && HOME.room === 'hall') {
          const fline = pickBag('fail_home', HL.homeFail || ['Жу-у… Зато без шишек убежали!']);
          C.heist.ph = 'done'; C.scene.q.unshift(['f', fline, 'idle', 'zhuk'], ['a', 'Ладно, потом помиримшя.', 'sad']);
        }
        return 0.1;
      },
    ], endHeist);
    return true;
  }
  const startMosqOuting = () => startHeistTarget('mosq', 'card');
  const startMontyOuting = () => startHeistTarget('monty', 'card');
  function openOutings() {
    const hl = heistLeft(), ml = mosqOutLeft(), mol = montyOutLeft();
    const coinWord = (n) => { const a = Math.abs(n) % 100, b = a % 10; return (a >= 11 && a <= 19) ? 'монет' : (b === 1 ? 'монета' : (b >= 2 && b <= 4 ? 'монеты' : 'монет')); };
    const row = (id, title, desc, icon, left, ok, btnId, extraPill) => {
      const lv = GAME.heistLevel(id), curC = heistCoins(id, lv), maxC = heistCoins(id, 6);
      const lchk = heistLightCheck(id);
      const lTxt = lchk.ok ? '<span class="out-b ok">Темно ✓</span>' : '<span class="out-b bad">Выкл. свет</span>';
      const cdTxt = left > 0 ? `<span class="out-cd">Через ${spLeftTxt(left)}</span>` : '<span class="out-cd ok">Готовы</span>';
      const needDark = left <= 0 && ok && !lchk.ok;
      const btnCls = (left > 0 || !ok) ? 'w' : needDark ? '' : 'g';
      const btnLbl = needDark ? `${UI.im(UI.I('moon'))}Выкл. и пойти` : `${UI.im(icon)}Пойти!`;
      return `
      <div class="out-row notch">
        <img class="mb-p" src="${FART.portrait(id)}" alt="">
        <div class="out-info">
          <div class="out-top"><b>${title}</b>${cdTxt}</div>
          <div class="out-badges"><span class="out-b">±${curC} ${coinWord(curC)} (до ${maxC}) · 1 еда${extraPill || ''}</span><span class="out-b">Осторожность: ур. ${lv}/6</span>${lTxt}</div>
          <div class="out-tip">${desc}</div>
        </div>
        <button class="btn sm ${btnCls}" id="${btnId}" ${left > 0 || !ok ? 'disabled' : ''}>${btnLbl}</button>
      </div>`;
    };
    const w = UI.modal(`<button type="button" class="x notch mbox-x" data-close aria-label="Закрыть">✕</button><h2>Вылазки с Жучком</h2>
      <div class="out-list">
        ${row('pusya', 'К Пусе на кухню', 'Держи и замри, когда Пуся смотрит', UI.F('icecream'), hl, F.pusya.mode === 'home', 'out-zhuk')}
        ${row('mosq', 'К Москиту в ванную', 'Подцепи аптечку удочкой и тяни плавно', UI.I('energy'), ml, mosqOutOK(), 'out-mosq', ` · +${heistEnergy('mosq', GAME.heistLevel('mosq'))}${UI.im(UI.I('energy'))}`)}
        ${row('monty', 'К Монти на балкон', 'Копай тихо в такт храпу Монти', UI.I('coin'), mol, montyOutOK(), 'out-monty')}
      </div>
      <div class="bt"><button class="btn w sm" data-close>Закрыть</button></div>`, { dismiss: true });
    const bind = (sel, id, fn) => {
      const el = w.querySelector(sel);
      if (el) el.onclick = () => {
        const lchk = heistLightCheck(id);
        if (!lchk.ok) {
          const rm = HEIST_SPEC[id].room;
          if (HOME.setRoomLight) HOME.setRoomLight(rm, false);
          AUDIO.play('switch');
        } else {
          AUDIO.play('click');
        }
        UI.closeModal(w);
        fn();
      };
    };
    bind('#out-zhuk', 'pusya', () => startHeist('card'));
    bind('#out-mosq', 'mosq', () => startMosqOuting());
    bind('#out-monty', 'monty', () => startMontyOuting());
    return w;
  }

  return {
    drawHeistOverlay, endHeist, heistAction, heistActive, heistCoins, heistEnergy, heistFor, heistInteractive,
    heistLeft, heistLightCheck, heistOK, heistTick, montyOutLeft, montyOutOK,
    mosqOutLeft, mosqOutOK, offer, openOutings, ridePos, startHeist,
    startMontyOuting, startMosqOuting,
  };
});
