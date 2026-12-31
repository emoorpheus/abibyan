'use strict';
// ===== Round 10 #8: seasonal events =====
// After the first week of care (7 care days) a new event comes every 7 care days, in turn and round again:
// Хэллуин → Новый год → Весна балдёжная → Лето-солнышко → День Абибяна (his birthday — our own idea) → Хэллуин …
// Each event: its weather behind the zal and the balcony windows, its thing on the zal windowsill with a trick of its own,
// a toast + a coin gift when it begins (once: S.season is saved). Preview any of them without saving: index.html#season=newyear
const SEASONS = (() => {
  const S = () => GAME.S;
  const LIST = [
    { id: 'halloween', name: 'Хэллуин', verb: 'Наступил', gift: 30, snd: 'boo', dates: '24 окт – 3 нояб', kind: 'holiday', col: '#e8781e', what: 'тыква-фонарик, за окном кружат рыжие листья' },
    { id: 'newyear', name: 'Новый год', verb: 'Наступил', gift: 40, snd: 'jingle', dates: '15 дек – 15 янв', kind: 'holiday', col: '#3a8fd8', what: 'ёлочка с огоньками, за окном снег' },
    { id: 'spring', name: 'Весна балдёжная', verb: 'Наступила', gift: 30, snd: 'chirp', dates: '1 мар – 31 май', kind: 'season', col: '#ff70a6', what: 'тюльпаны и птичка, за окном летят лепестки' },
    { id: 'summer', name: 'Лето-солнышко', verb: 'Наступило', gift: 30, snd: 'fan', dates: '1 июн – 31 авг', kind: 'season', col: '#e8a810', what: 'вентилятор, за окном жаркое солнце' },
    { id: 'bday', name: 'День Абибяна', verb: 'Наступил', gift: 50, snd: 'pop', dates: 'годовщина', kind: 'holiday', col: '#9e5ce6', what: 'его день рождения: шарики и конфетти' },
  ];
  const BY = Object.fromEntries(LIST.map((e) => [e.id, e])), FIRST = 7, WEEK = 7;
  const CAL_NAME = { winter: 'Зима', spring: 'Весна', summer: 'Лето', autumn: 'Осень' };
  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'нояб', 'дек'];
  const WDAYS = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const WDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const PRIO = ['newyear', 'halloween', 'bday', 'spring', 'summer'];
  const midn = (y, m, d) => new Date(y, m, d, 0, 0, 0, 0);
  const diffDays = (a, b) => Math.round((midn(a.getFullYear(), a.getMonth(), a.getDate()) - midn(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
  const fmtRange = (a, b) => `${a.getDate()} ${MONTHS_SHORT[a.getMonth()]} – ${b.getDate()} ${MONTHS_SHORT[b.getMonth()]}`;
  function bornDate() {
    const s = S(), ts = (s && s.grow && s.grow.born) || (s && s.created) || Date.now();
    const bd = new Date(ts);
    return midn(bd.getFullYear(), bd.getMonth(), bd.getDate());
  }
  function eventWindow(id, year) {
    if (id === 'spring') {
      const start = midn(year, 2, 1), end = midn(year, 4, 31);
      return { start, end, label: fmtRange(start, end) };
    }
    if (id === 'summer') {
      const start = midn(year, 5, 1), end = midn(year, 7, 31);
      return { start, end, label: fmtRange(start, end) };
    }
    if (id === 'halloween') {
      const start = midn(year, 9, 24), end = midn(year, 10, 3);
      return { start, end, label: fmtRange(start, end) };
    }
    if (id === 'newyear') {
      const start = midn(year, 11, 15), end = midn(year + 1, 0, 15);
      return { start, end, label: fmtRange(start, end) };
    }
    if (id === 'bday') {
      const bd = bornDate(), bm = bd.getMonth(), bday = bd.getDate();
      const target = midn(year, bm, bday);
      const start = new Date(target.getTime() - 3 * 864e5), end = new Date(target.getTime() + 3 * 864e5);
      return { start, end, label: fmtRange(start, end) };
    }
    return null;
  }
  function dayEvents(year, month, day) {
    const dt = midn(year, month, day), bd = bornDate(), out = [];
    for (const e of LIST) {
      let hit = false;
      if (e.id === 'newyear') {
        const w1 = eventWindow('newyear', year - 1), w2 = eventWindow('newyear', year);
        hit = (dt >= w1.start && dt <= w1.end) || (dt >= w2.start && dt <= w2.end);
      } else if (e.id === 'bday') {
        if (diffDays(dt, bd) > 25) {
          const w = eventWindow('bday', year);
          hit = dt >= w.start && dt <= w.end;
        }
      } else {
        const w = eventWindow(e.id, year);
        hit = !!(w && dt >= w.start && dt <= w.end);
      }
      if (hit) out.push(e);
    }
    if (DATA.DASHA && month === DATA.DASHA.m - 1 && day === DATA.DASHA.d) {
      out.push({ id: 'dasha_bday', name: 'День рождения Дашулика', kind: 'holiday', col: '#ff4f9a', dasha: true });
    }
    return out;
  }
  function calHoliday(d = new Date()) {
    const evs = dayEvents(d.getFullYear(), d.getMonth(), d.getDate());
    for (const id of PRIO) if (evs.some((e) => e.id === id)) return id;
    return null;
  }
  function schedule(ref = new Date()) {
    const y = ref.getFullYear(), m = ref.getMonth(), d = ref.getDate();
    const today = midn(y, m, d), bd = bornDate();
    const calId = (typeof ROOMS !== 'undefined' && ROOMS.calSeason) ? ROOMS.calSeason(ref) : 'summer';
    const got = (S() && S().season && S().season.got) || {};
    const active = [], upcoming = [], past = [];
    for (const e of LIST) {
      let yr = y;
      if (e.id === 'newyear' && m === 0 && d <= 15) yr = y - 1;
      let w = eventWindow(e.id, yr);
      if (e.id === 'bday' && diffDays(w.start, bd) <= 25) {
        yr = y + 1;
        w = eventWindow('bday', yr);
      }
      const isPreview = ovr === e.id;
      const inWin = today >= w.start && today <= w.end;
      const item = {
        ...e,
        start: w.start,
        end: w.end,
        datesLabel: w.label,
        yearKey: yr + '-' + e.id,
        gotGift: !!got[yr + '-' + e.id] || !!got[y + '-' + e.id],
      };
      if (inWin || isPreview) {
        item.daysLeft = inWin ? diffDays(w.end, today) : 0;
        item.preview = isPreview && !inWin;
        active.push(item);
      } else if (today < w.start) {
        item.daysUntil = diffDays(w.start, today);
        upcoming.push(item);
      } else {
        item.daysAgo = diffDays(today, w.end);
        past.push(item);
      }
    }
    upcoming.sort((a, b) => a.start - b.start);
    past.sort((a, b) => a.start - b.start);
    return {
      today, y, m, d,
      dateStr: `${d} ${MONTHS_GEN[m]} ${y}`,
      weekday: WDAYS[ref.getDay()],
      seasonId: calId,
      seasonName: CAL_NAME[calId] || 'Лето',
      activeId: cur(),
      active, upcoming, past,
    };
  }
  const at = (days) => (days >= FIRST ? LIST[Math.floor((days - FIRST) / WEEK) % LIST.length].id : null);
  const left = (days) => (days < FIRST ? FIRST - days : WEEK - ((days - FIRST) % WEEK));
  let ovr = null, t = 0, last = null; const V = { jump: 0, ghost: -1, lights: 0, bird: -1, fast: 0, popped: -1, popT: 0 }, timers = [];
  const later = (s, fn) => timers.push({ at: t + s, fn });
  try { const m = /season=([a-z]+)/.exec(location.hash || ''); if (m && BY[m[1]]) ovr = m[1]; } catch (e) { }
  const cur = () => ovr || calHoliday(new Date());
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (k, mood) => { const L = DATA.LINES[k]; if (L && !S().sleeping && !GAME.ageDef().babble) HOME.say(pick(L), mood); };

  function check() { // synced with real calendar dates & holidays (one gift per holiday/season per year)
    const s = S(), d = new Date(), id = calHoliday(d);
    const yr = (id === 'newyear' && d.getMonth() === 0 && d.getDate() <= 15) ? d.getFullYear() - 1 : d.getFullYear();
    const yKey = yr + '-' + (id || 'none');
    const prev = s.season || {};
    if (prev.key === yKey || (!prev.key && prev.id === id)) return null;
    const got = Object.assign({}, prev.got || {});
    if (prev.key && prev.id) got[prev.key] = 1;
    const alreadyGot = !!got[yKey];
    if (id) got[yKey] = 1;
    s.season = { id, key: yKey, day: s.grow.days || 0, got };
    ovr = null; resetV();
    if (id && !alreadyGot) begin(BY[id]);
    else GAME.save(true);
    return id;
  }
  function begin(e) {
    GAME.addCoins(e.gift, 'season'); AUDIO.play('season');
    UI.toast(`${e.verb} ${e.name}! Подарок: +${e.gift}`, UI.I('gift'), 'gold');
    try { HOME.fx.spawn && confetti(14); } catch (er) { }
    later(1.4, () => { try { if (APP.scene === 'home' && !S().sleeping) say('s_' + e.id, 'happy'); } catch (er) { } });
    GAME.save(true);
  }
  function set(id) { ovr = BY[id] ? id : null; resetV(); return cur(); } // preview (tests, #season=…): not saved
  function resetV() { timers.length = 0; Object.assign(V, { jump: 0, ghost: -1, lights: 0, bird: -1, fast: 0, popped: -1, popT: 0 }); }
  function update(dt) {
    t += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].at) { const fn = timers[i].fn; timers.splice(i, 1); try { fn(); } catch (er) { } }
    V.jump = Math.max(0, V.jump - dt); V.lights = Math.max(0, V.lights - dt); V.fast = Math.max(0, V.fast - dt); if (V.ghost >= 0) { V.ghost += dt; if (V.ghost > 1.8) V.ghost = -1; } if (V.bird >= 0) { V.bird += dt; if (V.bird > 3.2) V.bird = -1; } if (V.popped >= 0) { V.popT -= dt; if (V.popT <= 0) V.popped = -1; }
  }
  function confetti(n) { const cs = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff', '#ffffff']; for (let i = 0; i < n; i++) HOME.fx.spawn('confetti', rnd(70, 130), rnd(70, 110), { c: pick(cs), vx: rnd(-40, 40), vy: rnd(-60, -10), g: 120, life: rnd(1.2, 2) }); }

  // ---------- weather behind the glass ----------
  let zPaneWin = null, zPaneCache = null;
  const ZPANES = () => {
    const win = ROOMS.WIN.zal;
    if (win === zPaneWin && zPaneCache) return zPaneCache;
    zPaneWin = win;
    const [x, y, w, h] = win, m = x + w / 2 - 1;
    zPaneCache = [[x, y, m - x, 18], [m + 2, y, x + w - m - 2, 18], [x, y + 20, m - x, h - 20], [m + 2, y + 20, x + w - m - 2, h - 20]];
    return zPaneCache;
  };
  const LEAF = ['#e8781e', '#d4561a', '#f0a030', '#c8401a', '#e89a2a'], PET = ['#ff9cc8', '#f8b4d4', '#ffa6cc', '#ffffff'], CONF = ['#ff4a5a', '#ffd23a', '#4ad06a', '#4a9aff', '#c07aff', '#ff8a3a'];
  function sky(ctx, P, room, r, tt) { // r: the glass rect; clipped to the panes in the zal
    const id = cur(), cal = (typeof ROOMS !== 'undefined' && ROOMS.calSeason) ? ROOMS.calSeason() : 'summer';
    const ph = (typeof ROOMS !== 'undefined' && ROOMS.phase) ? ROOMS.phase() : 'day';
    const mode = id || (cal === 'winter' ? 'winter' : cal === 'autumn' ? 'autumn' : cal);
    if (!mode) return;
    tt = tt === undefined ? t : tt; const [x0, y0, w, h] = r, big = room !== 'zal';
    ctx.save(); ctx.beginPath(); if (room === 'zal') for (const q of ZPANES()) ctx.rect(q[0], q[1], q[2], q[3]); else ctx.rect(x0, y0, w, h); ctx.clip();
    const n = Math.max(14, Math.round(w * h / (big ? 150 : 62))), fx = (k, sp, ph0) => x0 + (((k * 0.618034 + 0.13) % 1 * (w + 10) + ph0 + tt * sp) % (w + 10) + w + 10) % (w + 10) - 5, fy = (k, sp) => y0 + (((k * 0.754878 + 0.31) % 1 * (h + 10) + tt * sp) % (h + 10)) - 5; // golden-ratio scatter
    if (mode === 'halloween') {
      if (ph === 'evening' || ph === 'night') {
        ctx.globalAlpha = 0.16; P.r(x0, y0, w, h, '#2c1846'); ctx.globalAlpha = 1;
        const bx = x0 + ((tt * 14) % (w + 30)) - 15, by = y0 + (big ? 22 : 12) + Math.sin(tt * 3) * 3, w4 = Math.floor(tt * 10) & 3, wg = [1, 0, -1, 0][w4];
        P.r(bx - 1, by, 3, 2, '#1a1020'); P.p(bx - 2 - Math.abs(wg), by - wg, '#1a1020'); P.p(bx - 3, by - (wg > 0 ? 1 : 0), '#1a1020'); P.p(bx + 2 + Math.abs(wg), by - wg, '#1a1020'); P.p(bx + 3, by - (wg > 0 ? 1 : 0), '#1a1020');
      }
      for (let k = 0; k < n; k++) { const x = fx(k, 9 + (k % 3) * 5, Math.sin(tt * 1.7 + k) * 4), y = fy(k, 13 + (k % 4) * 4), c = LEAF[k % LEAF.length], fl = Math.floor(tt * 6 + k * 1.3) & 3; if (fl === 0) P.r(x, y, 2, 1, c); else if (fl === 1) { P.p(x, y, c); P.p(x + 1, y + 1, c); } else if (fl === 2) P.r(x, y, 1, 2, c); else P.p(x, y, c); }
    } else if (mode === 'autumn') {
      for (let k = 0; k < Math.round(n * 0.7); k++) { const x = fx(k, 8 + (k % 3) * 4, Math.sin(tt * 1.5 + k) * 4), y = fy(k, 11 + (k % 4) * 3), c = LEAF[k % LEAF.length], fl = Math.floor(tt * 5.5 + k * 1.1) & 3; if (fl === 0) P.r(x, y, 2, 1, c); else if (fl === 1) { P.p(x, y, c); P.p(x + 1, y + 1, c); } else if (fl === 2) P.r(x, y, 1, 2, c); else P.p(x, y, c); }
    } else if (mode === 'newyear' || mode === 'winter') {
      if (ph === 'night' || ph === 'evening') { ctx.globalAlpha = ph === 'night' ? 0.10 : 0.06; P.r(x0, y0, w, h, '#203058'); ctx.globalAlpha = 1; }
      for (let k = 0; k < n * (mode === 'newyear' ? 1.3 : 1.0); k++) { const x = fx(k, 3 + (k % 3), Math.sin(tt * 1.3 + k * 1.7) * 3), y = fy(k, 9 + (k % 5) * 3); if (k % 4 === 0) { P.p(x, y, '#ffffff'); P.p(x - 1, y, '#ffffff'); P.p(x + 1, y, '#ffffff'); P.p(x, y - 1, '#ffffff'); P.p(x, y + 1, '#ffffff'); } else P.r(x, y, k % 3 ? 1 : 2, k % 3 ? 1 : 2, '#ffffff'); }
      const snHi = ph === 'night' ? '#8ea6cc' : '#eef6ff', snLo = ph === 'night' ? '#5e769c' : '#a8c4e0';
      if (room === 'zal') {
        const zp = ZPANES();
        for (let pi = 2; pi < zp.length; pi++) { const q = zp[pi]; P.r(q[0], q[1] + q[3] - 3, q[2], 3, snLo); P.r(q[0], q[1] + q[3] - 3, q[2], 2, snHi); P.hl(q[0] + 2, q[1] + q[3] - 4, q[2] - 5, snHi); }
      } else {
        for (const sx of [x0 + 4, x0 + 62, x0 + 122]) { P.r(sx, y0 + h - 3, 54, 3, snLo); P.r(sx, y0 + h - 3, 54, 2, snHi); P.hl(sx + 4, y0 + h - 4, 46, snHi); }
      }
    } else if (mode === 'spring') {
      if (ph !== 'night') { ctx.globalAlpha = 0.12; P.r(x0, y0, w, h, '#ffe0f0'); ctx.globalAlpha = 1; }
      const bx = big ? x0 + 5 : x0 + 1, by = big ? y0 + 8 : y0 + 5;
      P.line(bx - 2, by + 6, bx + 11, by, ph === 'night' ? '#3a2824' : '#6a4a3a'); P.line(bx + 5, by + 3, bx + 8, by + 8, ph === 'night' ? '#3a2824' : '#6a4a3a');
      const pA = ph === 'night' ? 0.55 : 1; ctx.globalAlpha = pA;
      for (const [dx, dy] of [[2, 4], [6, 1], [10, -1], [8, 7], [4, 6]]) { P.p(bx + dx, by + dy, '#ff9cc8'); P.p(bx + dx + 1, by + dy, '#ffd0e4'); P.p(bx + dx, by + dy + 1, '#ff9cc8'); }
      for (let k = 0; k < n * 0.8; k++) { const x = fx(k, 12 + (k % 3) * 6, Math.sin(tt * 2.2 + k) * 5), y = fy(k, 7 + (k % 4) * 3), c = PET[k % PET.length], ph4 = Math.floor(tt * 6 + k * 1.4) & 3; if (ph4 === 0) P.r(x, y, 2, 1, c); else if (ph4 === 1) { P.p(x, y, c); P.p(x + 1, y + 1, c); } else if (ph4 === 2) P.r(x, y, 1, 2, c); else P.p(x, y, c); }
      ctx.globalAlpha = 1;
    } else if (mode === 'summer') {
      if (ph !== 'night') {
        if (big) {
          ctx.globalAlpha = 0.08; P.r(x0, y0, w, h, '#ffe680');
          ctx.globalAlpha = 0.22;
          for (let k = 0; k < 3; k++) {
            const sy = y0 + h * (0.64 + k * 0.11) + Math.round(Math.sin(tt * 1.8 + k) * 1);
            for (let x = x0 + ((k * 3) % 4); x < x0 + w; x += 4) P.p(x, sy, '#fff6d0');
          }
          ctx.globalAlpha = 0.45;
          for (let k = 0; k < 5; k++) {
            const mx = fx(k, 4 + (k % 2) * 3, Math.sin(tt * 1.4 + k) * 3), my = y0 + 10 + ((k * 17) % Math.max(12, h - 20));
            if (Math.sin(tt * 3 + k * 1.9) > -0.2) P.p(mx, my, '#fffbe0');
          }
          ctx.globalAlpha = 0.85;
          for (let d = 0; d < 2; d++) {
            const dx = x0 + ((tt * (11 + d * 4) + d * 48) % (w + 24)) - 12;
            const dy = y0 + 16 + d * 18 + Math.round(Math.sin(tt * 2.6 + d * 2.1) * 2.5);
            const wf = Math.floor(tt * 10 + d * 2) & 3, wy = [-1, 0, 1, 0][wf];
            P.r(Math.round(dx) - 1, dy, 3, 1, '#3a4a5e');
            P.p(Math.round(dx) - 2, dy + wy, '#566a82');
            P.p(Math.round(dx) + 2, dy + wy, '#566a82');
          }
          ctx.globalAlpha = 1;
        } else {
          ctx.globalAlpha = 0.10; P.r(x0, y0, w, h, '#ffe680');
          ctx.globalAlpha = 0.28;
          for (let k = 0; k < 2; k++) { const y = y0 + h * (0.62 + k * 0.16) + Math.round(Math.sin(tt * 1.8 + k) * 1); for (let x = x0 + (k & 1); x < x0 + w; x += 3) P.p(x, y, '#fff6d0'); }
          ctx.globalAlpha = 0.45;
          for (let k = 0; k < 3; k++) { const mx = fx(k, 3 + k, Math.sin(tt * 1.4 + k) * 2), my = y0 + 14 + ((k * 13) % Math.max(10, h - 18)); if (Math.sin(tt * 3 + k * 1.7) > -0.2) P.p(mx, my, '#fffbe0'); }
          ctx.globalAlpha = 1;
        }
      }
    } else if (mode === 'bday') {
      for (let k = 0; k < n; k++) { const x = fx(k, 4 + (k % 3) * 3, Math.sin(tt * 2 + k) * 4), y = fy(k, 16 + (k % 4) * 5), c = CONF[k % CONF.length], f4 = Math.floor(tt * 10 + k * 1.4) & 3; if (f4 === 0) P.r(x, y, 2, 1, c); else if (f4 === 1) { P.p(x, y, c); P.p(x + 1, y + 1, c); } else if (f4 === 2) P.r(x, y, 1, 2, c); else P.p(x, y, c); }
    }
    ctx.restore();
  }

  // ---------- the thing on the zal windowsill (bottom centre: x 100, y 128) ----------
  const SILL = [100, 128];
  const RECT = { halloween: [89, 114, 22, 14], newyear: [90, 96, 20, 32], spring: [91, 102, 18, 26], summer: [91, 104, 18, 24], bday: [84, 76, 32, 52] };
  const PUMP18 = [
    '.......ggg........',
    '.......gg.........',
    '...ooOOoooOOoo....',
    '..oOOooOOoooOOo...',
    '.oOoooOoooOoooOo..',
    '.oOoYYoOooYoYYoO..',
    '.oOoooOoooOoooOo..',
    '.oOooooYooYoooOo..',
    '.oOoYoYYYYYoYoOo..',
    '..oOOoooooooOOo...',
    '...ooOOoooOOoo....',
    '.....ooooooo......',
  ];
  const fanBlades = {};
  function getFanBlade(f4) {
    if (fanBlades[f4]) return fanBlades[f4];
    const c = PX.canvas(13, 13), P = Painter(c.getContext('2d')), a0 = (f4 / 4) * (Math.PI * 2 / 3);
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * Math.PI * 2 / 3;
      for (let r = 1.5; r <= 5.2; r += 0.5) {
        const bx = Math.round(6 + Math.cos(a) * r), by = Math.round(6 + Math.sin(a) * r);
        P.p(bx, by, '#59a8e8');
        if (r > 2.2) P.p(Math.round(6 + Math.cos(a + 0.34) * r), Math.round(6 + Math.sin(a + 0.34) * r), '#8ac8ff');
      }
    }
    return (fanBlades[f4] = c);
  }
  function decor(ctx, P, id, x, y, tt) { // x, y: bottom centre
    tt = tt === undefined ? t : tt;
    if (id === 'halloween') {
      const j = V.jump > 0 ? Math.round(Math.sin((0.6 - V.jump) / 0.6 * Math.PI) * 4) : 0, fl = 0.75 + Math.sin(tt * 9) * 0.15 + Math.sin(tt * 23) * 0.1;
      const glow = fl > 0.85 ? '#ffea84' : fl > 0.74 ? '#ffd052' : '#ffae30';
      P.shadow(x, y - 1, 10, 2, 0.25);
      P.map(x - 9, y - 12 - j, PUMP18, { g: '#4a7a2a', o: '#e8781e', O: '#b85012', Y: glow }, 1);
      P.r(x - 6, y - 9 - j, 2, 1, '#f8a040'); P.p(x - 7, y - 7 - j, '#f8a040');
      ROOMS.pool(ctx, x, y - 6 - j, 14, 12, '#ff9a30', 0.08 + 0.08 * Math.max(0, fl - 0.6));
      if (V.ghost >= 0) { const k = V.ghost / 1.8, gy = y - 16 - k * 34 + Math.sin(tt * 5) * 1.2, gx = x + Math.sin(k * 9) * 4, w4 = Math.floor(tt * 10) & 3; ctx.globalAlpha = Math.max(0, 1 - k * 0.9); P.map(Math.round(gx - 5), Math.round(gy - 10), ['..wwwwww..', '.wwwwwwww.', 'wwkwwwkwww', 'wwkwwwkwww', 'wwwwwwwwww', 'wwwwkkwwww', 'wwwwkkwwww', 'wwwwwwwwww', ['ww.ww.ww.w', '.ww.ww.ww.', 'w.ww.ww.ww', '.ww.ww.ww.'][w4], ['w...w...w.', '.w...w...w', '..w...w...', '.w...w...w'][w4]], { w: '#f4f4ff', k: '#2a2040' }, 1); ctx.globalAlpha = 1; }
    } else if (id === 'newyear') {
      P.shadow(x, y - 1, 6, 1.5, 0.22);
      P.r(x - 4, y - 6, 9, 6, '#c8343a'); P.r(x - 4, y - 6, 9, 1, '#e8545a'); P.r(x - 4, y - 1, 9, 1, '#8a1e24'); P.r(x - 1, y - 8, 3, 2, '#6a3a20'); // pot + trunk
      for (const [b, top, bot] of [[8, -16, -8], [6, -21, -14], [4, -26, -19]]) for (let yy = top; yy <= bot; yy++) { const k = (yy - top) / (bot - top), hw = Math.round(1 + (b - 1) * k); P.r(x - hw, y + yy, hw * 2 + 1, 1, yy === bot ? '#1f6a30' : '#2e8a3e'); P.p(x - hw, y + yy, '#3fa44e'); P.p(x + hw, y + yy, '#1f6a30'); }
      const s4 = Math.floor(tt * 4) & 3, starCol = ['#ffd23a', '#ffe866', '#fff4a0', '#ffe866'][s4];
      P.r(x - 1, y - 29, 3, 3, starCol); P.p(x, y - 30, '#fff4a0'); P.p(x - 2, y - 28, '#ffd23a'); P.p(x + 2, y - 28, '#ffd23a'); // star
      const L = [[-5, -9], [3, -11], [-2, -13], [5, -9], [-3, -16], [2, -17], [-1, -20], [1, -23], [-6, -10], [4, -14]], C = ['#ff4a5a', '#ffd23a', '#59c1ff', '#ff8cf0'];
      L.forEach(([dx, dy], i) => { const w4 = Math.floor(tt * (V.lights > 0 ? 12 : 3.5) + i) & 3; if (w4 > 0) P.p(x + dx, y + dy, w4 === 3 ? '#fff8d0' : C[i % 4]); });
      if (V.lights > 0) ROOMS.pool(ctx, x, y - 14, 15, 15, '#fff0a0', 0.22);
    } else if (id === 'spring') {
      P.shadow(x, y - 1, 6.5, 1.5, 0.22);
      const sw = V.bird >= 0 ? Math.sin(tt * 10) * 1.2 : Math.sin(tt * 1.6) * 0.6;
      P.r(x - 5, y - 7, 11, 7, '#c8643a'); P.r(x - 6, y - 8, 13, 2, '#e07a4a'); P.r(x - 4, y - 1, 9, 1, '#8a3a1e');
      const F = [[-4, -20, '#e84a5a', '#ff7a8a'], [0, -24, '#ff8cc0', '#ffc0dc'], [4, -19, '#ffd23a', '#fff07a']];
      F.forEach(([dx, dy, c, hl], i) => { const fx0 = Math.round(x + dx + sw * (i - 1)); P.line(x + dx * 0.4, y - 8, fx0, y + dy + 4, '#4caf50'); P.r(fx0 - 1, y + dy, 3, 4, c); P.p(fx0 - 2, y + dy, c); P.p(fx0 + 2, y + dy, c); P.p(fx0, y + dy, hl); });
      P.line(x - 2, y - 8, x - 6, y - 13, '#3f9a45'); P.p(x - 5, y - 12, '#4caf50'); P.line(x + 2, y - 8, x + 6, y - 12, '#3f9a45'); P.p(x + 5, y - 11, '#4caf50'); P.p(x - 4, y - 11, '#5cc060'); P.p(x + 4, y - 10, '#5cc060');
      if (V.bird >= 0) { const k = V.bird, land = k > 0.7 && k < 2.6, uIn = Math.min(1, k / 0.7), uOut = Math.max(0, (k - 2.6) / 0.6), eIn = 1 - Math.pow(1 - uIn, 2), eOut = uOut * uOut, bx = land ? x + 10 : k <= 0.7 ? x + 52 - 42 * eIn : x + 10 - 44 * eOut, by = land ? y - 3 : k <= 0.7 ? y - 3 - 28 * (1 - eIn) - Math.sin(uIn * Math.PI) * 8 : y - 3 - 34 * eOut - Math.sin(uOut * Math.PI) * 6, hop = land ? Math.round(Math.max(0, Math.sin(k * 9)) * 1.4) : 0, wg = !land ? [1, 0, -1, 0][Math.floor(k * 14) & 3] : 0, tailDip = land ? [0, 1, 0, -1][Math.floor(k * 8) & 3] : 0;
        P.ell(bx, by - hop - 2, 3, 2.2, '#5a8ad8'); P.r(bx - 1, by - hop - 1, 3, 1, '#ffd0a0'); P.p(bx - 3, by - hop - 3, '#3a6ab8'); P.p(bx - 3, by - hop - 4, '#1a1020'); P.p(bx - 4, by - hop - 3, '#f0a030'); P.p(bx + 3, by - hop - 2 + tailDip, '#3a6ab8'); P.p(bx + 1, by - hop - 4 - Math.max(0, wg), '#3a6ab8'); }
    } else if (id === 'summer') {
      P.shadow(x, y - 1, 6, 1.5, 0.22);
      const sp = 9 + (V.fast > 0 ? 25 * (V.fast / 2.2) : 0), f4 = Math.floor(tt * sp * 1.4) & 3, cx = x, cy = y - 15;
      P.r(x - 5, y - 2, 11, 2, '#8a8e98'); P.r(x - 5, y - 2, 11, 1, '#b8bcc6'); P.r(x - 1, y - 8, 2, 6, '#9aa0aa'); P.p(x + 2, y - 2, V.fast > 0 ? '#ff4a5a' : '#4ad06a');
      P.circ(cx, cy, 7, '#7a808c'); P.circ(cx, cy, 6, '#dfe6f0');
      ctx.drawImage(getFanBlade(f4), cx - 6, cy - 6);
      P.circ(cx, cy, 1.5, '#4a505c'); P.p(cx, cy, '#c8ccd6');
      if (V.fast > 0) { ctx.globalAlpha = 0.6; for (let k = 0; k < 4; k++) { const ly = cy - 5 + k * 3, lx = cx - 10 - ((tt * 50 + k * 7) % 18); P.hl(lx - 4, ly, 4, '#e8f6ff'); } ctx.globalAlpha = 1; }
    } else if (id === 'bday') {
      P.shadow(x + 4, y - 1, 10, 1.5, 0.22);
      P.r(x + 6, y - 7, 9, 7, '#ff6ab0'); P.r(x + 6, y - 7, 9, 1, '#ff9ad0'); P.r(x + 9, y - 7, 2, 7, '#ffd23a'); P.r(x + 6, y - 4, 9, 1, '#ffd23a'); P.p(x + 8, y - 9, '#ffd23a'); P.p(x + 11, y - 9, '#ffd23a'); P.p(x + 9, y - 8, '#ffd23a'); P.p(x + 10, y - 8, '#ffd23a'); // a present
      const B = [[-8, -36, '#ff4a5a', '#ff9aa4'], [0, -44, '#ffd23a', '#fff0a0'], [7, -34, '#4a9aff', '#a8d0ff']];
      B.forEach(([dx, dy, c, hl], i) => { if (V.popped === i) return; const recoil = V.popped >= 0 && V.popT > 3.5 ? Math.sin((4 - V.popT) * 28) * (i < V.popped ? -3 : 3) * ((V.popT - 3.5) / 0.5) : 0, bx = x + dx + recoil + Math.sin(tt * 1.4 + i * 2) * 1.5, by = y + dy + Math.sin(tt * 1.9 + i) * 1.2; P.line(x - 2, y - 1, bx, by + 7, '#e8e4dc'); P.ell(bx, by, 5, 6, c); P.p(bx - 2, by - 3, hl); P.p(bx - 2, by - 2, hl); P.p(bx - 1, by - 3, hl); P.r(bx - 1, by + 6, 2, 1, c); });
      P.r(x - 4, y - 2, 4, 2, '#d8d4cc'); // the weight the strings are tied to
    }
  }
  function night(ctx, P, room, tt) {
    const id = cur(); if (!id || room !== 'zal') return;
    tt = tt === undefined ? t : tt;
    const [x, y] = SILL;
    if (id === 'halloween') {
      const j = V.jump > 0 ? Math.round(Math.sin((0.6 - V.jump) / 0.6 * Math.PI) * 4) : 0, fl = 0.75 + Math.sin(tt * 9) * 0.15 + Math.sin(tt * 23) * 0.1;
      const glow = fl > 0.85 ? '#ffea84' : fl > 0.74 ? '#ffd052' : '#ffae30';
      P.map(x - 9, y - 12 - j, PUMP18, { Y: glow }, 1);
      ROOMS.pool(ctx, x, y - 6 - j, 22, 18, '#ff9a30', 0.28 + (fl - 0.75) * 0.25);
    } else if (id === 'newyear') {
      const s4 = Math.floor(tt * 4) & 3, starCol = ['#ffd23a', '#ffe866', '#fff4a0', '#ffe866'][s4];
      P.r(x - 1, y - 29, 3, 3, starCol); P.p(x, y - 30, '#fff4a0'); P.p(x - 2, y - 28, '#ffd23a'); P.p(x + 2, y - 28, '#ffd23a');
      const L = [[-5, -9], [3, -11], [-2, -13], [5, -9], [-3, -16], [2, -17], [-1, -20], [1, -23], [-6, -10], [4, -14]], C = ['#ff4a5a', '#ffd23a', '#59c1ff', '#ff8cf0'];
      L.forEach(([dx, dy], i) => { const w4 = Math.floor(tt * (V.lights > 0 ? 12 : 3.5) + i) & 3; if (w4 > 0) P.p(x + dx, y + dy, w4 === 3 ? '#fff8d0' : C[i % 4]); });
      ROOMS.pool(ctx, x, y - 16, 22, 24, '#ffd884', V.lights > 0 ? 0.34 : 0.18);
    }
  }
  function draw(ctx, P, room) { // zal only (from ZAL.dyn, between the window and what stands in front of it)
    const id = cur(); if (!id || room !== 'zal') return; decor(ctx, P, id, SILL[0], SILL[1]);
  }
  const curtainShut = () => { try { return (GAGS.view().curtain || 0) > 0.5; } catch (e) { return false; } };
  function spots(room) { const id = cur(); if (!id || room !== 'zal' || curtainShut()) return null; return { decor: RECT[id].slice() }; }
  function hit(room, x, y) { const sp = spots(room); if (!sp) return null; const r = sp.decor; return x >= r[0] - 2 && x < r[0] + r[2] + 2 && y >= r[1] - 2 && y < r[1] + r[3] + 2 ? () => gag(cur()) : null; }
  function gag(id) { // the event's thing does its own trick
    last = id; AUDIO.play(BY[id].snd);
    const inZal = () => APP.scene === 'home' && HOME.room === 'zal' && !S().sleeping;
    if (id === 'halloween') { V.jump = 0.6; V.ghost = 0; HOME.face('wide', 'o', 1.4); later(0.7, () => { if (inZal()) say('g_boo', 'happy'); }); }
    else if (id === 'newyear') { V.lights = 2.4; AUDIO.play('star'); for (let i = 0; i < 8; i++) HOME.fx.spawn('spark', SILL[0] + rnd(-9, 9), SILL[1] - rnd(4, 28), { vy: rnd(-20, -6), life: 0.9 }); later(0.4, () => { if (inZal()) say('g_newyear', 'happy'); }); }
    else if (id === 'spring') { V.bird = 0; later(1.3, () => { if (inZal()) AUDIO.play('chirp'); }); later(0.9, () => { if (inZal()) say('g_spring', 'happy'); }); }
    else if (id === 'summer') { V.fast = 2.2; HOME.face('happy', 'smile', 2); later(0.5, () => { if (inZal()) say('g_summer', 'happy'); }); }
    else if (id === 'bday') { V.popped = Math.floor(Math.random() * 3); V.popT = 4; const bx = SILL[0] + [-8, 0, 7][V.popped], by = SILL[1] + [-36, -44, -34][V.popped]; for (let i = 0; i < 16; i++) HOME.fx.spawn('confetti', bx + rnd(-3, 3), by + rnd(-3, 3), { c: pick(CONF), vx: rnd(-50, 50), vy: rnd(-60, 10), g: 140, life: rnd(1, 1.6) }); HOME.face('wide', 'laugh', 1.2); later(0.6, () => { if (inZal()) say('g_bday', 'happy'); }); }
  }
  function thumb(id) { // for the growth sheet
    if (!thumb.c) thumb.c = {}; if (thumb.c[id]) return thumb.c[id];
    const c = PX.canvas(36, 54), P = Painter(c.getContext('2d')), v = Object.assign({}, V); Object.assign(V, { jump: 0, ghost: -1, lights: 0, bird: -1, fast: 0, popped: -1, popT: 0 }); decor(c.getContext('2d'), P, id, 18, 52, 0.3); Object.assign(V, v);
    return (thumb.c[id] = c.toDataURL());
  }
  function sheet(im) { // «Сезонные события» on the growth tab
    const now = cur(), cal = (typeof ROOMS !== 'undefined' && ROOMS.calSeason) ? ROOMS.calSeason() : 'summer';
    return `<div class="hint" style="text-align:left;margin-top:6px"><b>Время года и события</b> · сейчас по календарю: <b>${CAL_NAME[cal] || 'Лето'}</b>${now ? ` · событие: <b>${BY[now].name}</b>` : ''}. События идут по реальному календарю.</div>
      <div class="list">${LIST.map((e) => `<div class="li notch ${e.id === now ? 'cur done' : ''}"><img class="px ic" src="${thumb(e.id)}" alt=""><div class="tx"><div class="t1">${e.name}${e.id === now ? ' · сейчас' : ''} <span style="opacity:.65;font-weight:400">(${e.dates})</span></div><div class="t2">${e.what}</div></div></div>`).join('')}</div>`;
  }
  function fmtUntil(n) { return n === 0 ? 'сегодня' : n === 1 ? 'завтра' : `через ${n} дн.`; }
  function calendarHtml(im, viewY, viewM, selDay, slideDir) {
    const now = new Date(), sc = schedule(now), s = S();
    const y = viewY !== undefined ? viewY : sc.y, m = viewM !== undefined ? viewM : sc.m;
    const isCurMonth = y === sc.y && m === sc.m;
    const sel = selDay || (isCurMonth ? sc.d : 1);
    const dim = new Date(y, m + 1, 0).getDate();
    const firstWd = (new Date(y, m, 1).getDay() + 6) % 7; // 0 = Пн .. 6 = Вс
    const mSeason = (typeof ROOMS !== 'undefined' && ROOMS.calSeason) ? CAL_NAME[ROOMS.calSeason(new Date(y, m, 15))] : '';

    // Daily status
    const todayKey = typeof GAME !== 'undefined' && GAME.dayStr ? GAME.dayStr(now) : '';
    const dailyGot = !!(s && s.daily && s.daily.last === todayKey && todayKey);
    const streak = (s && s.daily && s.daily.streak) || 0;
    const care = Math.floor((s && s.grow && s.grow.today) || 0);
    const nextUp = sc.upcoming[0];

    let cells = '';
    for (let i = 0; i < firstWd; i++) cells += '<div class="cal-d empty"></div>';
    for (let day = 1; day <= dim; day++) {
      const dt = midn(y, m, day), evs = dayEvents(y, m, day);
      const isToday = y === sc.y && m === sc.m && day === sc.d;
      const isSel = day === sel;
      const status = dt < sc.today ? 'past' : dt > sc.today ? 'next' : 'now';
      const dots = evs.slice(0, 2).map((e) => `<i class="cal-dot ${status} ${e.kind === 'season' ? 'sea' : 'hol'}" style="background:${e.col}"></i>`).join('');
      cells += `<button class="cal-d${isToday ? ' today' : ''}${isSel ? ' sel' : ''}${evs.length ? ' has' : ''}" data-day="${day}" type="button"><b>${day}</b><span class="cal-dots">${dots}</span></button>`;
    }

    const selEvs = dayEvents(y, m, Math.min(dim, Math.max(1, sel)));
    const selDt = midn(y, m, Math.min(dim, Math.max(1, sel)));
    const selDiff = diffDays(selDt, sc.today);
    const selRel = selDiff === 0 ? 'сегодня' : selDiff > 0 ? `через ${selDiff} дн.` : `${Math.abs(selDiff)} дн. назад`;
    const selText = selEvs.length
      ? `${Math.min(dim, sel)} ${MONTHS_GEN[m]} (${selRel}): ${selEvs.map((e) => `${e.name}`).join(', ')}`
      : `${Math.min(dim, sel)} ${MONTHS_GEN[m]} (${selRel}) — обычные будни`;

    const card = (e, badge, cls = '') => `<div class="li notch ${cls}">
      <img class="px ic" src="${thumb(e.id)}" alt="">
      <div class="tx">
        <div class="t1">${e.name}<span class="cal-cd">${badge}</span></div>
        <div class="t2">${e.datesLabel} · +${e.gift} ${im(UI.I('coin'))}${e.gotGift ? ' ✓' : ''} · ${e.what}</div>
      </div>
    </div>`;

    return `
      <div class="cal-today notch">
        <div class="cal-date">${sc.dateStr} · ${sc.weekday}</div>
        <div class="cal-pills">
          <span class="cal-pill">Сезон: <b>${sc.seasonName}</b></span>
          ${sc.active.length ? sc.active.map((e) => `<span class="cal-pill act">${e.name}</span>`).join('') : (nextUp ? `<span class="cal-pill">До «${nextUp.name}»: <b>${fmtUntil(nextUp.daysUntil)}</b></span>` : '')}
        </div>
        <div class="cal-daily">
          <span>Подарок дня: <b>${dailyGot ? 'получен ✓' : 'ждёт'}</b></span>
          <span>Стрик: <b>${streak} дн.</b></span>
          <span>Забота: <b>${care}/${DATA.GROW.cap}</b></span>
        </div>
      </div>
      <div class="cal-box notch${slideDir < 0 ? ' slide-l' : slideDir > 0 ? ' slide-r' : ''}">
        <div class="cal-head">
          <button class="btn sm cal-nav" id="cal-prev" aria-label="Предыдущий месяц" type="button">‹</button>
          <div class="cal-m">${MONTHS[m]} ${y}<span>${mSeason}</span></div>
          ${isCurMonth ? '' : '<button class="btn sm cal-go" id="cal-now" type="button">Сегодня</button>'}
          <button class="btn sm cal-nav" id="cal-next" aria-label="Следующий месяц" type="button">›</button>
        </div>
        <div class="cal-grid cal-wds">${WDAYS_SHORT.map((w) => `<div class="cal-wd">${w}</div>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-day-info">${selText}</div>
        <div class="cal-leg"><span><i class="cal-dot past"></i>Прошло</span><span><i class="cal-dot now"></i>Сейчас</span><span><i class="cal-dot next"></i>Скоро</span></div>
      </div>
      ${sc.active.length ? `<div class="cal-sec">Сейчас идёт</div><div class="list">${sc.active.map((e) => card(e, e.preview ? 'просмотр' : (e.daysLeft > 0 ? `ещё ${e.daysLeft} дн.` : 'последний день'), 'cur done')).join('')}</div>` : ''}
      ${sc.upcoming.length ? `<div class="cal-sec">Будут скоро</div><div class="list">${sc.upcoming.map((e) => card(e, fmtUntil(e.daysUntil))).join('')}</div>` : ''}
      ${sc.past.length ? `<div class="cal-sec">Прошедшие</div><div class="list">${sc.past.map((e) => card(e, 'прошло', 'cal-past')).join('')}</div>` : ''}
    `;
  }
  function calendarBind(body, state, onChange) {
    const p = body.querySelector('#cal-prev'), n = body.querySelector('#cal-next'), nowB = body.querySelector('#cal-now');
    if (p) p.onclick = () => { AUDIO.play('tab'); state.dir = -1; state.m--; if (state.m < 0) { state.m = 11; state.y--; } state.sel = 1; onChange(); };
    if (n) n.onclick = () => { AUDIO.play('tab'); state.dir = 1; state.m++; if (state.m > 11) { state.m = 0; state.y++; } state.sel = 1; onChange(); };
    if (nowB) nowB.onclick = () => { AUDIO.play('tab'); state.dir = -1; const d = new Date(); state.y = d.getFullYear(); state.m = d.getMonth(); state.sel = d.getDate(); onChange(); };
    body.querySelectorAll('.cal-d[data-day]').forEach((b) => {
      b.onclick = () => { AUDIO.play('click'); state.dir = 0; state.sel = +b.dataset.day; onChange(); };
    });
  }
  const busy = () => !!(V.jump > 0 || V.ghost >= 0 || V.lights > 0 || V.bird >= 0 || V.fast > 0 || V.popped >= 0);
  return { LIST, at, left, check, set, cur, update, sky, draw, night, spots, hit, gag, sheet, thumb, schedule, dayEvents, calendarHtml, calendarBind, active: () => !!cur(), busy, info: () => ({ id: cur(), gag: last, saved: S().season ? S().season.id : null }), _V: V };
})();
