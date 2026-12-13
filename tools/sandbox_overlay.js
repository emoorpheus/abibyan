'use strict';
// Local-only QA sandbox harness (compiled ONLY into dist/abibyan-sandbox.html, NEVER into site/).
(function () {
  if (typeof window === 'undefined' || window.__SANDBOX) return;
  let mockHour = null;
  const origGetHours = Date.prototype.getHours;
  Date.prototype.getHours = function () {
    return mockHour !== null ? mockHour : origGetHours.call(this);
  };

  function S() { return typeof GAME !== 'undefined' && GAME.S; }
  function refresh() {
    try {
      if (typeof MONKEY !== 'undefined' && MONKEY.clearHD) MONKEY.clearHD();
      if (typeof FART !== 'undefined' && FART.clear) FART.clear();
      if (typeof HOME !== 'undefined' && HOME.syncHud) HOME.syncHud();
      if (typeof UI !== 'undefined' && UI.update) UI.update();
    } catch (e) {}
  }

  function unlockAll() {
    const s = S(); if (!s) return false;
    s.coins = 99999;
    s.lvl = 15;
    s.xp = 0;
    s.phone = true;
    s.tut = (typeof DATA !== 'undefined' && DATA.TUT ? DATA.TUT.length : 10) + 1;
    s.named = true;
    s.sleeping = false;
    s.st = { food: 95, fun: 95, energy: 95, clean: 95 };
    if (typeof DATA !== 'undefined') {
      for (const id of Object.keys(DATA.CLOTHES || {})) s.ownedC[id] = 1;
      for (const id of Object.keys(DATA.DECOR || {})) {
        const d = DATA.DECOR[id];
        s.owned[id] = 1;
        if (d && d.kind === 'item' && d.key) s.home.items[d.key] = d.v;
      }
      for (const f of (DATA.FOOD_ORDER || [])) s.inv[f] = Math.max(s.inv[f] || 0, 10);
      for (const a of (DATA.ACH || [])) s.ach[a.id] = 1;
      s.home.items.tv = 'lg';
      s.home.items.pc = 'tower';
      s.home.items.vacuum = 'mijia';
      s.home.items.linux = 'minipc';
      s.home.items.friendMenu = 1;
      for (const fid of (DATA.FIDS || [])) {
        if (!s.friends[fid]) s.friends[fid] = {};
        s.friends[fid].lv = 3;
        s.friends[fid].fp = 350;
        s.friends[fid].md = 90;
        s.friends[fid].cd = 0;
      }
    }
    if (!s.outfits || !s.outfits.length) {
      s.outfits = [
        { id: 'sb1', name: 'Морячок', wear: { hat: 'cap', glasses: null, top: 'sailor', bottom: 'shorts', neck: null, feet: 'keds' } },
        { id: 'sb2', name: 'Уличный стиль', wear: { hat: 'headphones', glasses: 'round', top: 'hoodie', bottom: 'sweats', neck: 'chain', feet: 'sneakers' } },
        { id: 'sb3', name: 'Король вечера', wear: { hat: 'crown', glasses: 'monocle', top: 'tux', bottom: 'royal_pants', neck: 'bowtie', feet: 'golden_boots' } },
      ];
    }
    s.dasha = Object.assign(s.dasha || {}, { gift: (typeof GAME !== 'undefined' && GAME.dayStr) ? GAME.dayStr(new Date()) : '2026-12-13' });
    if (typeof DASHA !== 'undefined' && DASHA.giftOn && DASHA.giftOn() && DASHA.openGift) DASHA.openGift();
    if (typeof DASHA !== 'undefined' && DASHA.abort) DASHA.abort();
    if (typeof UI !== 'undefined' && UI.hideBubble) UI.hideBubble();
    const toasts = document.getElementById('toasts'); if (toasts) toasts.innerHTML = '';
    if (typeof GAME !== 'undefined' && GAME.save) GAME.save(true);
    refresh();
    return true;
  }

  function setStage(idx) {
    const s = S(); if (!s || typeof DATA === 'undefined') return false;
    const i = Math.max(0, Math.min(DATA.AGES.length - 1, idx | 0));
    const curF = typeof GAME !== 'undefined' && GAME.fat ? GAME.fat() : 0.25;
    const A = DATA.AGES[i];
    s.grow.stage = i;
    s.grow.seen = i;
    s.grow.pts = A.pts;
    s.grow.days = A.days;
    s.kg = (DATA.KG0 + curF * (DATA.KG1 - DATA.KG0)) * A.kg;
    if (typeof GAME !== 'undefined' && GAME.save) GAME.save(true);
    refresh();
    return { stage: i, name: A.name, s: A.s, kg: Math.round(s.kg * 100) / 100 };
  }

  function setWeight(f) {
    const s = S(); if (!s || typeof DATA === 'undefined') return false;
    const cl = Math.max(0, Math.min(1, Number(f) || 0));
    const A = DATA.AGES[s.grow.stage || 0] || DATA.AGES[0];
    s.kg = (DATA.KG0 + cl * (DATA.KG1 - DATA.KG0)) * A.kg;
    if (typeof GAME !== 'undefined' && GAME.save) GAME.save(true);
    refresh();
    return { f: typeof GAME !== 'undefined' ? GAME.fat() : cl, stage: DATA.stage ? DATA.stage(s.kg, A.kg).name : '' };
  }

  function setFriendWeight(f) {
    const s = S(); if (!s || typeof DATA === 'undefined') return false;
    const cl = Math.max(0, Math.min(1, Number(f) || 0));
    for (const fid of (DATA.FIDS || [])) {
      if (!s.friends[fid]) s.friends[fid] = {};
      s.friends[fid].fat = cl;
    }
    if (typeof GAME !== 'undefined' && GAME.save) GAME.save(true);
    refresh();
    return cl;
  }

  function setHour(h) {
    mockHour = (h === null || h === undefined) ? null : ((Number(h) % 24) + 24) % 24;
    refresh();
    return { hour: mockHour, phase: typeof ROOMS !== 'undefined' ? ROOMS.phase() : 'day' };
  }

  function setLight(room, mode) {
    const r = room || (typeof HOME !== 'undefined' ? HOME.room : 'zal');
    const s = S(); if (!s || typeof HOME === 'undefined') return false;
    if (r === 'zal') {
      s.light = mode !== 'off';
      if (mode === 'off') s.sleeping = false;
      HOME.syncHud();
    } else if (r === 'kitchen') {
      HOME.setRoomLights({ kitchenLamp: mode !== 'off' });
    } else if (r === 'hall') {
      if (mode === 'on') HOME.setRoomLights({ plafond: true, sconces: true });
      else if (mode === 'dim') HOME.setRoomLights({ plafond: false, sconces: true });
      else HOME.setRoomLights({ plafond: false, sconces: false });
    } else if (r === 'bath') {
      if (mode === 'on') HOME.setRoomLights({ bathLight: true, bsc: true });
      else if (mode === 'dim') HOME.setRoomLights({ bathLight: false, bsc: true });
      else HOME.setRoomLights({ bathLight: false, bsc: false });
    }
    refresh();
    return HOME.lightMode ? HOME.lightMode(r) : mode;
  }

  function setRoom(r) {
    if (typeof HOME !== 'undefined' && HOME.goTo) HOME.goTo(r, true);
    refresh();
    return r;
  }

  function setWear(obj) {
    const s = S(); if (!s) return false;
    s.wear = Object.assign({ hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null }, obj || {});
    for (const k in s.wear) if (s.wear[k]) s.ownedC[s.wear[k]] = 1;
    if (typeof GAME !== 'undefined' && GAME.save) GAME.save(true);
    refresh();
    return s.wear;
  }

  function startGame(gid, lv) {
    if (typeof MINI !== 'undefined' && MINI.start) MINI.start(gid, lv || 1);
  }

  function startOuting(id) {
    if (typeof FRIENDS === 'undefined') return;
    if (id === 'pusya') FRIENDS.heist('card');
    else if (id === 'mosq') FRIENDS.outingMosq();
    else if (id === 'monty') FRIENDS.outingMonty();
  }

  let drawerEl = null, btnEl = null;
  function hideUI(hide) {
    if (btnEl) btnEl.style.display = hide ? 'none' : 'block';
    if (drawerEl && hide) drawerEl.style.display = 'none';
  }

  function mountUI() {
    if (btnEl) return;
    btnEl = document.createElement('button');
    btnEl.id = 'sb-toggle';
    btnEl.textContent = '🧪 QA';
    btnEl.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:999990;background:#2a1b14;color:#ffd86a;border:2px solid #f0b840;padding:4px 8px;font:700 11px/1 monospace;cursor:pointer;box-shadow:0 2px 0 #120a08;';
    drawerEl = document.createElement('div');
    drawerEl.id = 'sb-drawer';
    drawerEl.style.cssText = 'display:none;position:fixed;left:8px;right:8px;bottom:42px;z-index:999990;background:#241612;color:#fff4e2;border:2px solid #f0b840;padding:8px;font:600 11px/1.35 system-ui,sans-serif;max-height:58vh;overflow:auto;box-shadow:0 6px 0 rgba(0,0,0,.5);';
    const mkBtn = (txt, fn) => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.style.cssText = 'margin:2px;padding:4px 7px;background:#3e271e;color:#fff4e2;border:1px solid #d4a65a;font:700 10px/1.1 system-ui,sans-serif;cursor:pointer;';
      b.onclick = (e) => { e.stopPropagation(); fn(); };
      return b;
    };
    const row = (label, btns) => {
      const d = document.createElement('div'); d.style.cssText = 'margin:4px 0;';
      const sp = document.createElement('div'); sp.textContent = label; sp.style.cssText = 'color:#ffd86a;font-size:10px;margin-bottom:2px;';
      d.appendChild(sp);
      btns.forEach(([t, fn]) => d.appendChild(mkBtn(t, fn)));
      drawerEl.appendChild(d);
    };
    row('Прогресс', [
      ['🔓 Открыть всё + 99999', unlockAll],
      ['🏆 Все ачивки', () => { unlockAll(); UI.openAch && UI.openAch(); }],
      ['🛍 Магазин', () => UI.openShop && UI.openShop()],
      ['👔 Гардероб', () => UI.openWardrobe && UI.openWardrobe()],
    ]);
    row('Комнаты', ['balcony', 'kitchen', 'hall', 'zal', 'bath'].map((r) => [r, () => setRoom(r)]));
    row('Свет текущей комнаты', [
      ['💡 ON', () => setLight(null, 'on')],
      ['🕯 DIM', () => setLight(null, 'dim')],
      ['🌑 OFF', () => setLight(null, 'off')],
    ]);
    row('Время суток', [
      ['☀️ День (13)', () => setHour(13)],
      ['🌇 Закат (16)', () => setHour(16)],
      ['🌆 Вечер (20)', () => setHour(20)],
      ['🌙 Ночь (23)', () => setHour(23)],
      ['Авто', () => setHour(null)],
    ]);
    row('Стадии роста (0..9)', Array.from({ length: 10 }, (_, i) => [String(i), () => setStage(i)]));
    row('Вес Абибяна', [
      ['Тощий 0.0', () => setWeight(0)],
      ['Норма 0.25', () => setWeight(0.25)],
      ['Пузатик 0.55', () => setWeight(0.55)],
      ['Скуф 0.85', () => setWeight(0.85)],
    ]);
    row('Пухлость друзей', [
      ['Тощие 0.0', () => setFriendWeight(0)],
      ['Норма 0.3', () => setFriendWeight(0.3)],
      ['Пухлые 0.7', () => setFriendWeight(0.7)],
      ['Толстые 1.0', () => setFriendWeight(1.0)],
    ]);
    row('Одежда', [
      ['Голый', () => setWear({})],
      ['Тельняшка+шорты', () => setWear({ top: 'sailor', bottom: 'shorts', feet: 'keds' })],
      ['Худи+кепка+очки', () => setWear({ hat: 'cap', glasses: 'round', top: 'hoodie', bottom: 'sweats', feet: 'sneakers' })],
      ['Смокинг+корона', () => setWear({ hat: 'crown', glasses: 'monocle', top: 'tux', bottom: 'royal_pants', neck: 'bowtie', feet: 'golden_boots' })],
    ]);
    row('Мини-игры и вылазки', [
      ['Бананы', () => startGame('catch')],
      ['Супер Абибян', () => startGame('super')],
      ['Крыши', () => startGame('roofs')],
      ['Вылазка Пуся', () => startOuting('pusya')],
      ['Вылазка Москит', () => startOuting('mosq')],
      ['Вылазка Монти', () => startOuting('monty')],
    ]);
    btnEl.onclick = (e) => { e.stopPropagation(); drawerEl.style.display = drawerEl.style.display === 'none' ? 'block' : 'none'; };
    document.body.appendChild(btnEl);
    document.body.appendChild(drawerEl);
  }

  window.__SANDBOX = { unlockAll, setStage, setWeight, setFriendWeight, setHour, setLight, setRoom, setWear, startGame, startOuting, hideUI, refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
  else mountUI();
})();
