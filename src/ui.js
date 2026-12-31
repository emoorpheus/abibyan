'use strict';
// ===== DOM UI layer =====
const UI = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const U = (n) => `calc(var(--u)*${n})`;
  const UX = (n) => `calc(var(--ux,var(--u))*${n})`;
  const UY = (n) => `calc(var(--uy,var(--u))*${n})`;
  const I = (id) => ART.url('i', id), F = (id) => ART.url('f', id);
  const im = (src, cls = 'px') => `<img class="${cls}" src="${src}" draggable="false" alt="">`;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = (s) => (typeof s === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '');
  const S = () => GAME.S;
  let root, hud, bar, sheet, modalEl, toasts, fx, roomt, ghud, view; let sheetKind = null, sheetTab = null, sheetSub = null; let modalStack = [];
  // ---- tiny painter icons ----
  const picon = (w, h, fn) => { const c = PX.canvas(w, h); fn(Painter(c.getContext('2d'))); return c.toDataURL(); };
  const ARR = {
    L: picon(7, 11, (P) => { for (let i = 0; i < 6; i++) P.r(i, 5 - i, 1, 1 + i * 2, '#3b2433'); }),
    R: picon(7, 11, (P) => { for (let i = 0; i < 6; i++) P.r(6 - i, 5 - i, 1, 1 + i * 2, '#3b2433'); }),
    l: picon(5, 8, (P) => { for (let i = 0; i < 4; i++) P.r(i, 3.5 - i, 1, 1 + i * 2, '#3b2433'); }),
    r: picon(5, 8, (P) => { for (let i = 0; i < 4; i++) P.r(4 - i, 3.5 - i, 1, 1 + i * 2, '#3b2433'); }),
    pause: picon(7, 9, (P) => { P.r(0, 0, 2, 9, '#3b2433'); P.r(5, 0, 2, 9, '#3b2433'); }),
  };
  // ---- thumbnails for decor & clothes (LRU capped at 256 entries) ----
  const thumbs = new Map(), THUMB_MAX = 256;
  function thumbGet(k) { if (!thumbs.has(k)) return null; const v = thumbs.get(k); thumbs.delete(k); thumbs.set(k, v); return v; }
  function thumbSet(k, v) { if (thumbs.has(k)) thumbs.delete(k); else if (thumbs.size >= THUMB_MAX) thumbs.delete(thumbs.keys().next().value); thumbs.set(k, v); return v; }
  let _rdCv = null, _rdCtx = null;
  function readData(cv) {
    const w = cv.width, h = cv.height;
    if (!_rdCv || _rdCv.width < w || _rdCv.height < h) {
      _rdCv = PX.canvas(Math.max(w, _rdCv ? _rdCv.width : 0), Math.max(h, _rdCv ? _rdCv.height : 0), true);
      _rdCtx = _rdCv.getContext('2d', { willReadFrequently: true });
    }
    _rdCtx.clearRect(0, 0, w, h);
    _rdCtx.drawImage(cv, 0, 0);
    return _rdCtx.getImageData(0, 0, w, h).data;
  }
  function fitThumb(cv, box = 32) {
  const sx = readData(cv);
  let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    if (sx[(y * cv.width + x) * 4 + 3] > 16) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  const bw = x1 >= x0 ? x1 - x0 + 1 : cv.width, bh = y1 >= y0 ? y1 - y0 + 1 : cv.height;
  const rx = x1 >= x0 ? x0 : 0, ry = y1 >= y0 ? y0 : 0;
  const c = PX.canvas(box, box), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  let k = Math.floor(Math.min(box / bw, box / bh));
  if (k >= 1) {
    k = Math.min(k, 2); const w = bw * k, h = bh * k;
    x.drawImage(cv, rx, ry, bw, bh, Math.floor((box - w) / 2), Math.floor((box - h) / 2), w, h);
  } else {
    const sc = Math.min((box - 2) / bw, (box - 2) / bh), w = Math.max(1, Math.round(bw * sc)), h = Math.max(1, Math.round(bh * sc));
    x.drawImage(cv, rx, ry, bw, bh, Math.floor((box - w) / 2), Math.floor((box - h) / 2), w, h);
  }
  return c.toDataURL();
}
  const SPX = MONKEY.sprite, IT = MONKEY.K.IT;
  function trim(cv) { // cut a canvas down to its opaque pixels (so a thing drawn in a bigger box fills its thumbnail)
    const w = cv.width, h = cv.height, d = readData(cv); let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return cv; const c = PX.canvas(x1 - x0 + 1, y1 - y0 + 1, true); c.getContext('2d').drawImage(cv, -x0, -y0); return c;
  }
  const DECOR_THUMB = {
    lamp: () => ROOMS.FUR.lamp(), disco: () => ROOMS.FUR.disco(),
    garland: () => SPX(30, 14, (a) => { const cs = ['#ff5c6c', '#ffd23a', '#3fdc7a', '#59c1ff', '#b48cff']; for (let k = 0; k < 5; k++) a.ell(3 + k * 6, 7 + Math.sin(k) * 2, 2, 2.6, IT, a.mat('gl' + k, cs[k])); }),
    magnets: () => SPX(28, 20, (a) => { a.ell(7, 9, 5, 5, IT, a.mat('magR', '#ef4d6a')); a.rbox(13, 2, 26, 18, 1, IT, a.mat('photo', '#ffffff')); }, (d) => { for (let y = 4; y <= 15; y++) d.hline(15, 24, y, y < 10 ? '#8fd3ff' : '#7cc25a'); }),
    clock: () => ROOMS.FUR.clock(), cactus: () => ROOMS.FUR.cactus(),
    duck: () => (typeof ROOMS !== 'undefined' && ROOMS.upThumb && ROOMS.upThumb('duck')) || SPX(18, 15, (a) => { const dk = a.mat('duck', '#ffd23a'); a.ell(10, 10, 7, 4.4, IT, dk); a.ell(6, 5, 4, 3.8, IT, dk); a.ell(1.8, 6.2, 2, 1.2, IT, a.mat('beak', '#ff8a2a')); }, (d) => { d.px(5, 4, '#2a1a10'); d.px(11, 9, '#e8b020'); d.px(12, 9, '#e8b020'); }),
    bathmat: () => ROOMS.upThumb('bathmat') || ROOMS.FUR.mat(), fern: () => ROOMS.FUR.fern(), nightlight: () => ROOMS.FUR.nightlight(), poster: () => ROOMS.FUR.poster(),
    hammock: () => ROOMS.upThumb('hammock'), gnome: () => ROOMS.FUR.gnome(), flamingo: () => ROOMS.FUR.flamingo(),
    feeder: () => ROOMS.upThumb('feeder'), flowers: () => ROOMS.upThumb('flowers'), telescope: () => ROOMS.upThumb('telescope'), lava: () => ROOMS.upThumb('lava'), radio: () => ROOMS.upThumb('radio'), soundbar: () => ROOMS.upThumb('soundbar'),
    dreamcatcher: () => ROOMS.upThumb('dreamcatcher'), whitebox: () => ROOMS.upThumb('whitebox'), hall_painting: () => ROOMS.upThumb('hall_painting'),
    commode_fan: () => ROOMS.upThumb('commode_fan'), commode_cand: () => ROOMS.upThumb('commode_cand'), commode_clock: () => ROOMS.upThumb('commode_clock'), commode_jewel: () => ROOMS.upThumb('commode_jewel'), commode_wreath: () => ROOMS.upThumb('commode_wreath'),
    wall_clock: () => ROOMS.upThumb('wall_clock'),
    ...Object.fromEntries(DATA.BOUGHT9.map((id) => [id, () => trim(ROOMS.upThumb(id))])), // Round 9 #2: drawn by their rooms, cut to their pixels
    switch2: () => ROOMS.upThumb('switch2'), ps5: () => ROOMS.upThumb('ps5'),
  };
  function upIcon(k, v) { const key = 'up_' + k + '_' + v, hit = thumbGet(key); if (hit) return hit; const cv = ROOMS.upThumb(k, v); return thumbSet(key, cv ? fitThumb(cv) : I('home')); }
  function decorThumb(id) {
    const hit = thumbGet(id); if (hit) return hit;
    const fn = DECOR_THUMB[id]; return thumbSet(id, fn ? fitThumb(fn()) : I('home'));
  }
  const CROP = { hat: -74, glasses: -66, top: -36, bottom: -18, neck: -50, feet: -6 };
  function clothThumb(id) {
    const qt = (typeof GAME !== 'undefined' && GAME.clothDirtTier && S().ownedC && S().ownedC[id]) ? GAME.clothDirtTier(id) : 0;
    const tk = 'c_' + id + (qt ? '_' + qt : ''), hit = thumbGet(tk);
    if (hit) return hit;
    const C = DATA.CLOTHES[id], cl = { [C.slot]: id }, cd = qt ? { [C.slot]: qt } : null;
    const age = C.slot === 'hat' && id === 'bonnet' ? 0.1 : undefined;
    let sp = MONKEY.compose({ s: 0.8, age, cloth: cl, cDirt: cd, eyes: { mode: 'open' }, noStubble: 1, slotBox: 1 });
    let b = sp.slotBox && sp.slotBox[C.slot];
    if (b && (b[2] > 28 || b[3] > 28)) {
      sp = MONKEY.compose({ s: 0.56, age, cloth: cl, cDirt: cd, eyes: { mode: 'open' }, noStubble: 1, slotBox: 1 });
      b = sp.slotBox && sp.slotBox[C.slot];
    }
    const c = PX.canvas(32, 32), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
    if (b) {
      const sx = Math.max(0, b[0] - 1), sy = Math.max(0, b[1] - 1);
      const sw = Math.min(sp.cv.width - sx, b[2] + (b[0] - sx) + 1), sh = Math.min(sp.cv.height - sy, b[3] + (b[1] - sy) + 1);
      const sc = Math.min(1, 30 / Math.max(sw, sh));
      const dw = Math.max(1, Math.round(sw * sc)), dh = Math.max(1, Math.round(sh * sc));
      cx.drawImage(sp.cv, sx, sy, sw, sh, Math.floor((32 - dw) / 2), Math.floor((32 - dh) / 2), dw, dh);
    } else {
      cx.drawImage(sp.cv, Math.round(sp.ox - 16), Math.round(sp.oy + CROP[C.slot] * 0.8 - 16), 32, 32, 0, 0, 32, 32);
    }
    return thumbSet(tk, c.toDataURL());
  }
  // ---- init ----
  function init() {
    root = $('#ui');
    root.innerHTML = `
      <div id="topcap" class="np"></div>
      <div id="hud">
        <div class="h-di" id="h-di" role="button" tabindex="0" aria-label="Профиль"><div class="lvl" id="h-lvl">${im(I('star'))}<b>1</b></div><div class="xp notch" id="h-xp"><i></i></div><div class="name" id="h-name"></div><div class="pill notch" id="h-coins">${im(I('coin'))}<span>0</span></div><span class="h-prof-tag" aria-hidden="true">Профиль</span><span class="truce-dot hidden" id="truce-dot" title="Перемирие с Чепсом"></span></div>
        <div class="h-wl" id="h-wl"><button type="button" class="stat notch" id="s-food" title="Еда" aria-label="Еда"><div class="f"></div>${im(I('food'))}</button><button type="button" class="stat notch" id="s-fun" title="Веселье" aria-label="Веселье"><div class="f"></div>${im(I('fun'))}</button><button type="button" class="stat notch" id="s-energy" title="Энергия" aria-label="Энергия"><div class="f"></div>${im(I('energy'))}</button><button type="button" class="stat notch" id="s-clean" title="Чистота" aria-label="Чистота"><div class="f"></div>${im(I('clean'))}</button></div>
        <div class="h-wr" id="h-wr"><button class="ibtn notch gbtn" id="h-grow" aria-label="Рост и задания">${im(I('sprout'))}<i class="gb"><b></b></i><span class="badge hidden">0</span></button><div class="pill notch" id="h-kg" style="cursor:pointer">${im(I('scale'))}<span>6 кг</span></div><button class="ibtn notch" id="h-ach" aria-label="Достижения">${im(I('trophy'))}</button><button class="ibtn notch" id="h-set" aria-label="Настройки">${im(I('gear'))}<span class="upd-dot hidden" id="upd-dot"></span></button></div>
        <button class="ibtn notch" id="h-phone" aria-label="Телефон">${im(I('phone'))}</button><button class="ibtn notch" id="h-shop" aria-label="Магазин">${im(I('shop'))}</button>
      </div>
      <div id="roomt" class="notch"></div>
      <div id="view"><div id="fx" class="np"></div></div>
      <div id="bar"></div>
      <div id="heist-ui" class="hidden"></div>
      <div id="ghud" class="hidden"></div>
      <div id="toasts" class="np" aria-live="polite"></div>
      <div id="sheet"></div>
      <div id="modalw"></div>
      <div id="rot-lock"><div class="rot-card notch2"><b>${im(I('phone'))} Поверни телефон вертикально</b><p>«Мой Абибян» создан для вертикального экрана</p></div></div>`;
    hud = $('#hud'); bar = $('#bar'); view = $('#view'); sheet = $('#sheet'); toasts = $('#toasts'); fx = $('#fx'); roomt = $('#roomt'); ghud = $('#ghud'); modalEl = $('#modalw');
    hudR = {
      coins: $('#h-coins'), coinsSpan: $('#h-coins span'), lvl: $('#h-lvl'), lvlB: $('#h-lvl b'),
      xp: $('#h-xp'), xpI: $('#h-xp i'), name: $('#h-name'), kgSpan: $('#h-kg span'),
      grow: $('#h-grow'), growB: $('#h-grow .gb b'), growBadge: $('#h-grow .badge'),
      updDot: $('#upd-dot'), truceDot: $('#truce-dot'), setBtn: $('#h-set'), stats: {},
    };
    ['food', 'fun', 'energy', 'clean'].forEach((k) => { const e = $('#s-' + k); hudR.stats[k] = { el: e, f: e.firstChild, col: '', low: null }; });
    const heistBlock = () => typeof FRIENDS !== 'undefined' && FRIENDS.heistActive && FRIENDS.heistActive();
    $('#h-shop').onclick = () => { if (heistBlock()) return; click(); openShop('food'); };
    $('#h-phone').onclick = () => { if (heistBlock()) return; click(); HOME.phone(); };
    $('#h-ach').onclick = () => { if (heistBlock()) return; click(); openAch(); };
    $('#h-grow').onclick = () => { if (heistBlock()) return; click(); openGrow(); };
    const setBtn = $('#h-set');
    let setHoldT = null, setHoldFired = false, setHoldResetT = null, setStartX = 0, setStartY = 0;
    const clearSetHold = () => { if (setHoldT) { clearTimeout(setHoldT); setHoldT = null; } };
    setBtn.addEventListener('pointerdown', (e) => {
      if (heistBlock()) return;
      clearSetHold();
      if (setHoldResetT) { clearTimeout(setHoldResetT); setHoldResetT = null; }
      setHoldFired = false;
      setStartX = e.clientX || 0;
      setStartY = e.clientY || 0;
      setHoldT = setTimeout(() => {
        setHoldT = null;
        setHoldFired = true;
        toggleQuickMute();
      }, 460);
    });
    setBtn.addEventListener('pointermove', (e) => {
      if (setHoldT && Math.hypot((e.clientX || 0) - setStartX, (e.clientY || 0) - setStartY) > 10) clearSetHold();
    });
    const endSetHold = () => {
      clearSetHold();
      if (setHoldFired && !setHoldResetT) {
        setHoldResetT = setTimeout(() => { setHoldResetT = null; setHoldFired = false; }, 350);
      }
    };
    setBtn.addEventListener('pointerup', endSetHold);
    setBtn.addEventListener('pointercancel', endSetHold);
    setBtn.addEventListener('pointerleave', clearSetHold);
    setBtn.onclick = (e) => {
      if (setHoldFired) {
        setHoldFired = false;
        if (setHoldResetT) { clearTimeout(setHoldResetT); setHoldResetT = null; }
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (heistBlock()) return;
      click();
      openSettings();
    };
    $('#h-kg').onclick = () => { if (heistBlock()) return; click(); openProfile(); };
    $('#h-name').onclick = () => { if (heistBlock()) return; click(); openProfile(); };
    $('#h-di').onclick = (e) => { if (heistBlock()) return; if (e.target && e.target.closest && e.target.closest('button')) return; click(); openProfile(); };
    $('#h-di').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { if (heistBlock()) return; e.preventDefault(); click(); openProfile(); } });
    ['food', 'fun', 'energy', 'clean'].forEach((k) => { $('#s-' + k).onclick = () => { if (heistBlock()) return; click(); const n = { food: 'Еда', fun: 'Веселье', energy: 'Энергия', clean: 'Чистота' }[k]; const how = { food: 'Корми на кухне', fun: 'Играй и щекочи', energy: 'Спи в зале', clean: 'Мой в ванной' }[k]; toast(`${n}: ${Math.round(S().st[k])}% — ${how}`, I(k)); }; });
    refresh();
    if (typeof window !== 'undefined' && window.__pwaUpdateReady) onUpdateReady();
  }
  let updNotified = false;
  function onUpdateReady() {
    const dot = (hudR && hudR.updDot) || $('#upd-dot');
    if (dot) dot.classList.remove('hidden');
    if (!updNotified && typeof APP !== 'undefined' && APP.scene === 'home' && !hasModal()) {
      updNotified = true;
      toast('Доступна новая версия! Открой Настройки → Обновить', I('star'), 'gold', 4500);
    }
  }
  let preMute = null;
  function toggleQuickMute() {
    const s = S();
    const isMuted = !!(s.settings && !s.settings.sfx && !s.settings.music && s.settings.voice === false);
    if (isMuted) {
      const next = (preMute && (preMute.sfx || preMute.music || preMute.voice))
        ? preMute
        : { sfx: true, music: true, voice: true };
      s.settings.sfx = !!next.sfx;
      s.settings.music = !!next.music;
      s.settings.voice = next.voice !== false;
      preMute = null;
      AUDIO.set('sfx', s.settings.sfx);
      AUDIO.set('music', s.settings.music);
      AUDIO.set('voice', s.settings.voice);
      AUDIO.play('click');
      toast('Звук включён', I('star'));
    } else {
      preMute = { sfx: !!s.settings.sfx, music: !!s.settings.music, voice: s.settings.voice !== false };
      s.settings.sfx = false;
      s.settings.music = false;
      s.settings.voice = false;
      AUDIO.set('sfx', false);
      AUDIO.set('music', false);
      AUDIO.set('voice', false);
      toast('Звук выключен', I('gear'));
    }
    GAME.save(true);
    refresh();
  }
  const click = () => AUDIO.play('click');
  // HUD reward feedback (skill: maximizing-game-feel — counters tick up, the pill pops; spending gives a small nudge)
  let hudR = null, shCoinsSpan = null, gHudR = null;
  let coinShown = null, coinTw = null, lastLvl = null, lastXp = null, lastXpRatio = '', lastName = '', lastKg = ''; const lastSt = {};
  function restartCls(el, cls, group) {
    if (!el) return;
    if (group) el.classList.remove(...group);
    else el.classList.remove(cls);
    el._rcTok = (el._rcTok || 0) + 1;
    const tok = el._rcTok;
    requestAnimationFrame(() => { if (el._rcTok === tok) el.classList.add(cls); });
  }
  const replay = (el, cls) => restartCls(el, cls, ['up', 'down', 'gain']);
  function coinsTo(v) {
    const el = (hudR && hudR.coinsSpan) || $('#h-coins span');
    if (coinShown === null || document.hidden) { if (coinTw && coinTw.tm) clearTimeout(coinTw.tm); coinShown = v; coinTw = null; if (el) el.textContent = v; return; }
    if (coinTw ? coinTw.to === v : coinShown === v) return;
    if (coinTw && coinTw.tm) clearTimeout(coinTw.tm);
    const from = coinShown, dur = Math.min(700, 260 + Math.abs(v - from) * 10);
    const tw = coinTw = { to: v, t0: performance.now(), last: 0, tm: 0 };
    replay((hudR && hudR.coins) || $('#h-coins'), v > from ? 'up' : 'down');
    const step = (now) => {
      if (coinTw !== tw) return;
      const k = Math.min(1, (now - tw.t0) / dur);
      if (k < 1 && tw.last && now - tw.last < 30) { requestAnimationFrame(step); return; }
      tw.last = now;
      const e = 1 - Math.pow(1 - k, 3);
      coinShown = Math.round(from + (v - from) * e);
      if (el) el.textContent = coinShown;
      if (k < 1) requestAnimationFrame(step);
      else { if (tw.tm) clearTimeout(tw.tm); coinTw = null; }
    };
    requestAnimationFrame(step);
    tw.tm = setTimeout(() => { if (coinTw === tw) { coinTw = null; coinShown = v; if (el) el.textContent = v; } }, dur + 400);
  }
  function refresh() {
    const s = S(); if (!hud || !hudR) return;
    if (typeof TUT !== 'undefined') TUT.check();
    coinsTo(s.coins);
    const lvlT = String(s.lvl);
    if (hudR.lvlB.textContent !== lvlT) hudR.lvlB.textContent = lvlT;
    const xpR = Math.max(0, Math.min(1, s.xp / DATA.xpNeed(s.lvl))).toFixed(4);
    if (lastXpRatio !== xpR) { lastXpRatio = xpR; hudR.xpI.style.transform = 'scaleX(' + xpR + ')'; }
    if (lastLvl !== null && s.lvl > lastLvl) replay(hudR.lvl, 'up');
    if (lastXp !== null && (s.xp > lastXp || s.lvl > lastLvl)) replay(hudR.xp, 'gain');
    lastLvl = s.lvl; lastXp = s.xp;
    if (lastName !== s.name) { lastName = s.name; hudR.name.textContent = s.name; }
    const kgT = s.kg.toFixed(1).replace('.', ',') + ' кг';
    if (lastKg !== kgT) { lastKg = kgT; hudR.kgSpan.textContent = kgT; }
    for (const k of ['food', 'fun', 'energy', 'clean']) {
      const v = s.st[k], st = hudR.stats[k];
      if (lastSt[k] !== undefined && v - lastSt[k] >= 2.5) replay(st.el, 'gain');
      lastSt[k] = v;
      const sc = (Math.round(v / 100 * 17) / 17).toFixed(3);
      if (st.sc !== sc) { st.sc = sc; st.f.style.transform = 'scaleY(' + sc + ')'; }
      const col = v > 60 ? 'var(--st-hi)' : v > 30 ? 'var(--st-mid)' : 'var(--st-low)';
      if (st.col !== col) { st.col = col; st.f.style.background = col; }
      const low = v < 18;
      if (st.low !== low) { st.low = low; st.el.classList.toggle('low', low); }
    }
    { const G = s.grow, A = GAME.ageDef(), nx = GAME.nextAge(), k = nx ? Math.max(0, Math.min(1, (G.pts - A.pts) / (nx.pts - A.pts))) : 1;
      const gR = (k > 0 && k < 1 ? Math.max(1, Math.round(k * 12)) / 12 : k).toFixed(4);
      if (hudR.growR !== gR) { hudR.growR = gR; hudR.growB.style.transform = 'scaleX(' + gR + ')'; }
      const n = GAME.tasksReady(), b = hudR.growBadge;
      if (b._n !== n) { b._n = n; b.textContent = n; b.classList.toggle('hidden', !n); }
    }
    if (sheetKind && shCoinsSpan) {
      const cT = String(s.coins);
      if (shCoinsSpan.textContent !== cT) shCoinsSpan.textContent = cT;
    }
    if (hudR.setBtn) {
      const muted = !!(s.settings && !s.settings.sfx && !s.settings.music && s.settings.voice === false);
      hudR.setBtn.classList.toggle('muted', muted);
    }
    if (hudR.truceDot) {
      const tl = (typeof CHEEPS !== 'undefined' && CHEEPS.truceLeft) ? CHEEPS.truceLeft() : 0;
      hudR.truceDot.classList.toggle('hidden', !(tl > 0));
    }
  }
  // ---- bottom bar per room ----
  let barRoom = null, carIdx = 0;
  function setBar(room) {
    barRoom = room;
    if (room === 'kitchen') {
      bar.innerHTML = `<div class="carousel"><button class="arr notch" id="c-l" aria-label="Предыдущая еда">${im(ARR.l)}</button><div class="slot notch" id="c-slot">${im(F('banana'))}</div><button class="arr notch" id="c-r" aria-label="Следующая еда">${im(ARR.r)}</button></div><div class="flabel" id="c-lab"></div>`;
      $('#c-l').onclick = () => { click(); carStep(-1); };
      $('#c-r').onclick = () => { click(); carStep(1); };
      $('#c-slot').addEventListener('pointerdown', (e) => {
        if (typeof FRIENDS !== 'undefined' && FRIENDS.heistActive && FRIENDS.heistActive()) return;
        e.preventDefault();
        const id = carItems()[carIdx];
        if (id && S().inv[id] > 0) HOME.startTool('food', e, id);
        else { AUDIO.play('nope'); toast('Нет еды — нажми на холодильник!', I('shop')); }
      });
      carUpdate();
    } else {
      bar.innerHTML = '';
    }
    updateBar();
  }
  function carItems() { const s = S(); const have = DATA.FOOD_ORDER.filter((f) => s.inv[f] > 0 && !DATA.FOODS[f].nonfood); return have.length ? have : ['banana']; }
  function carStep(d) { const it = carItems(); carIdx = (carIdx + d + it.length) % it.length; carUpdate(); }
  function carUpdate() {
    if (barRoom !== 'kitchen') return; const it = carItems(); if (carIdx >= it.length) carIdx = 0; const id = it[carIdx], n = S().inv[id] || 0;
    const slot = $('#c-slot'); if (!slot) return; slot.innerHTML = im(F(id)) + (n ? `<span class="badge">${n}</span>` : ''); slot.classList.toggle('empty', !n);
    const lab = $('#c-lab'); if (lab) lab.textContent = n ? `${DATA.FOODS[id].name} · тяни в рот` : 'Холодильник пуст';
  }
  function updateBar() {
    carUpdate();
  }
  function showRoomTitle(name) { roomt.textContent = name; roomt.classList.add('show'); clearTimeout(roomt._t); roomt._t = setTimeout(() => roomt.classList.remove('show'), 1100); }
  function homeVisible(v) { hud.classList.toggle('hidden', !v); bar.classList.toggle('hidden', !v); }
  // ---- fx ----
  const TOAST_ICONS = {
    coin: () => im(I('coin')),
    banana: () => im(F('banana')),
    star: () => im(I('star')),
    gear: () => im(I('gear')),
    sprout: () => im(I('sprout')),
    clean: () => im(I('clean')),
    can: () => im(I('can')),
  };
  function fmtToast(text) {
    return String(text).split(/(\{(?:coin|banana|star|gear|sprout|clean|can)\})/).map((part) => {
      if (part.charAt(0) === '{' && part.charAt(part.length - 1) === '}') {
        const key = part.slice(1, -1);
        if (Object.prototype.hasOwnProperty.call(TOAST_ICONS, key)) return TOAST_ICONS[key]();
      }
      return esc(part);
    }).join('');
  }
  function toast(text, icon, cls = '', ms = 3000) { const t = el('div', 'toast notch ' + cls, (icon ? im(icon) : '') + `<span>${fmtToast(text)}</span>`); t.style.setProperty('--toast-d', Math.max(0.5, (ms - 350) / 1000) + 's'); toasts.appendChild(t); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => t.remove(), ms); }
  function float(x, y, text, icon) { const f = el('div', 'float', (icon ? im(icon) : '') + `<span>${esc(text)}</span>`); f.style.left = UX(x); f.style.top = UY(y); fx.appendChild(f); setTimeout(() => f.remove(), 1150); }
  function clearFloats() { if (!fx) return; fx.querySelectorAll('.float').forEach((f) => f.remove()); }
  // speech bubbles: the monkey's (.bubble) + one for friends/pillows (.bubble.fb), each follows its speaker
  function mkBubble(cls) {
    let b = null, until = 0, minBottomVirt = 46;
    const st = { active: false, cx: 90, hw: 30, baseY: 120, y: 120, h: 14, minY: 46, maxY: 260, prio: 1, el: null, rawX: 90 };
    function apply(x, y) {
      if (!b) return;
      const u = APP.lay.ux || APP.lay.u || 2, half = ((b._w || 0) * 1.04) / 2 / u, pad = 4;
      const cx = Math.max(half + pad, Math.min(180 - half - pad, x));
      const cy = Math.max(minBottomVirt, y);
      const cxQ = Math.round(cx * 2) / 2, yQ = Math.round(cy * 2) / 2;
      const txQ = Math.round(Math.max(-(half - 5), Math.min(half - 5, x - cx)) * 2) / 2;
      if (b._lx !== cxQ) { b._lx = cxQ; b.style.setProperty('--bx', UX(cxQ)); }
      if (b._ly !== yQ) { b._ly = yQ; b.style.setProperty('--by', UY(yQ)); }
      if (b._ltx !== txQ) { b._ltx = txQ; b.style.setProperty('--tx', UX(txQ)); }
      st.cx = cxQ; st.hw = half; st.y = yQ;
    }
    function pos(x, y) {
      const uy = APP.lay.uy || APP.lay.u || 2;
      const u = APP.lay.ux || APP.lay.u || 2;
      st.active = !!(b && b._hidden !== true);
      st.rawX = x; st.baseY = y;
      st.hw = ((b && b._w ? b._w : 60) * 1.04) / 2 / u;
      st.h = ((b && b._h ? b._h : 26)) / uy;
      st.minY = minBottomVirt;
      st.maxY = 278;
      st.cx = Math.max(st.hw + 4, Math.min(180 - st.hw - 4, x));
      apply(x, y);
    }
    return {
      _st: st,
      _apply: apply,
      show(text, x, y, dur = 2600) {
        if (!b) { b = el('div', cls, '<div class="bi notch"></div>'); fx.appendChild(b); st.el = b; }
        const changed = b.firstChild.textContent !== text;
        if (changed) b.firstChild.textContent = text;
        if (b._hidden !== false) { b._hidden = false; b.classList.remove('hidden'); }
        b.style.animation = 'none';
        b.style.transform = 'none';
        if (changed || !b._w) {
          const rect = b.getBoundingClientRect();
          b._w = Math.ceil(rect.width || b.offsetWidth);
          b._h = Math.ceil(rect.height || 26);
        }
        const uy = APP.lay.uy || APP.lay.u || 2;
        const viewTop = view ? Math.ceil(view.getBoundingClientRect().top) : 0;
        const topEl = (root.classList.contains('ingame') && ghud && !ghud.classList.contains('hidden')) ? ghud : hud;
        const hudB = topEl ? Math.max(62, Math.ceil(topEl.getBoundingClientRect().bottom)) : 62;
        minBottomVirt = (Math.max(0, hudB - viewTop) + 4 + (b._h || 26)) / uy;
        b.style.transform = ''; b._lx = b._ly = b._ltx = null; pos(x, y); b.style.animation = ''; until = performance.now() + dur;
        resolveBubbles();
      },
      tick(x, y) {
        if (!b) { st.active = false; return false; }
        if (performance.now() > until) {
          if (b._hidden !== true) { b._hidden = true; b.classList.add('hidden'); }
          st.active = false;
          return false;
        }
        pos(x, y);
        return b._hidden !== true;
      },
      hide() {
        if (b && b._hidden !== true) { b._hidden = true; b.classList.add('hidden'); }
        st.active = false;
        until = 0;
      },
      get text() { return b && b._hidden !== true ? b.firstChild.textContent : ''; },
    };
  }
  const MB = mkBubble('bubble'), FB = mkBubble('bubble fb'), CB = mkBubble('bubble cb');
  const MGC = mkBubble('bubble cb mg-bub'), MGA = mkBubble('bubble mg-bub');
  const _BUBS = [MB, FB, CB, MGC, MGA], _ACT_B = [];
  MB._st.prio = 2; FB._st.prio = 1; CB._st.prio = 3; MGC._st.prio = 3; MGA._st.prio = 2;
  function resolveBubbles() {
    _ACT_B.length = 0;
    for (let i = 0; i < _BUBS.length; i++) {
      const b = _BUBS[i];
      if (b._st.active && b._st.el) _ACT_B.push(b);
    }
    if (_ACT_B.length < 2) return;
    // Sort bottom-to-top by baseY (lower on screen placed first, upper pushed upward cleanly)
    _ACT_B.sort((a, b) => (b._st.baseY - a._st.baseY) || (a._st.prio - b._st.prio));
    for (let i = 0; i < _ACT_B.length; i++) _ACT_B[i]._st.y = Math.max(_ACT_B[i]._st.minY, _ACT_B[i]._st.baseY);
    for (let i = 1; i < _ACT_B.length; i++) {
      const hi = _ACT_B[i]._st;
      for (let j = 0; j < i; j++) {
        const lo = _ACT_B[j]._st;
        if (Math.abs(hi.cx - lo.cx) >= hi.hw + lo.hw + 4) continue;
        const gap = (lo.y - lo.h) - hi.y;
        if (gap < 6) {
          const wantY = lo.y - lo.h - 6;
          if (wantY >= hi.minY) {
            hi.y = wantY;
          } else {
            hi.y = hi.minY;
            const pushDown = hi.y + lo.h + 6;
            if (pushDown <= lo.maxY) lo.y = pushDown;
          }
        }
      }
    }
    for (let i = 0; i < _ACT_B.length; i++) _ACT_B[i]._apply(_ACT_B[i]._st.rawX, _ACT_B[i]._st.y);
  }
  const bubble = (text, x, y, dur) => MB.show(text, x, y, dur), bubbleTick = (x, y) => MB.tick(x, y), hideBubble = () => MB.hide();
  const fbubble = (text, x, y, dur) => FB.show(text, x, y, dur), fbubbleTick = (x, y) => FB.tick(x, y), fhideBubble = () => FB.hide();
  const cbubble = (text, x, y, dur) => CB.show(text, x, y, dur), cbubbleTick = (x, y) => CB.tick(x, y), chideBubble = () => CB.hide();
  const mgBubble = (who, text, x, y) => {
    const B = who === 'cheeps' ? MGC : MGA;
    if (B.text === text) { B.tick(x, y); resolveBubbles(); }
    else B.show(text, x, y, 8000);
  };
  const mgHideBubble = (who) => {
    if (!who || who === 'cheeps') MGC.hide();
    if (!who || who === 'abibyan') MGA.hide();
  };
  // ---- sheets ----
  function pulseTab(b) { restartCls(b, 'tab-in'); }
  function justPop(sel, cls = 'just-bought') { const e = sel ? $(sel, sheet) : null; if (e) restartCls(e, cls); }
  function openSheet(kind, title, tabs, tab, render, headExtra = '') {
    sheetKind = kind; sheetTab = tab; HOME.setPreview(true);
    sheet.innerHTML = `<div class="sh-head"><div class="sh-title">${esc(title)}</div>${headExtra}<div class="pill notch" id="sh-coins">${im(I('coin'))}<span>${S().coins}</span></div><button class="x notch" id="sh-x" aria-label="Закрыть">✕</button></div>
      ${tabs ? `<div class="tabs${(kind === 'wardrobe' || tabs.length >= 7) ? ' grid-tabs' : tabs.length >= 4 ? ' many' : ''}">${tabs.map((t) => `<button class="tab notch ${t.id === tab ? 'on' : ''}" data-t="${t.id}">${t.icon ? im(t.icon) : ''}${t.name}</button>`).join('')}</div>` : ''}<div class="sh-body" id="sh-body"></div>`;
    shCoinsSpan = $('#sh-coins span', sheet);
    sheet.classList.add('open'); root.classList.add('sheeting'); if (!APP.lay.ct) hud.classList.add('hidden'); bar.classList.add('hidden');
    $('#sh-x').onclick = () => { click(); closeSheet(); };
    sheet.querySelectorAll('.tab').forEach((b) => b.onclick = () => { AUDIO.play('tab'); sheetTab = b.dataset.t; sheet.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b)); HOME.setPreview(true); render(sheetTab); pulseTab($('#sh-body')); });
    sheet._render = render; render(tab); pulseTab($('#sh-body'));
  }
  function rerender() { if (sheetKind && sheet._render) { const b = $('#sh-body'), st = b ? b.scrollTop : 0; sheet._render(sheetTab); const b2 = $('#sh-body'); if (b2) b2.scrollTop = st; } }
  function closeSheet() { if (!sheetKind) return; sheetKind = null; shCoinsSpan = null; sheet.classList.remove('open'); root.classList.remove('sheeting'); HOME.setPreview(false); HOME.clearTry(); if (APP.scene === 'home') { hud.classList.remove('hidden'); bar.classList.remove('hidden'); } setBar(barRoom); }
  // locked by growth stage («с Детёныша») or by level
  const lockTag = (o, al) => al ? `<div class="lock age">${im(I('sprout'))}<b>${DATA.AGES[o.age].name}</b></div>` : (S().lvl < o.lvl ? `<div class="lock">${im(I('lock'))}<b>ур. ${o.lvl}</b></div>` : '');
  const ageToast = (o, name) => toast(`${name} — когда ${S().name} вырастет до этапа «${DATA.AGES[o.age].name}»`, I('sprout'));
  const isHeist = () => typeof FRIENDS !== 'undefined' && FRIENDS.heistInteractive && FRIENDS.heistInteractive();
  const priceBtn = (price, can, lbl) => `<button class="btn sm" ${can ? '' : 'disabled'} data-buy="1">${lbl || im(I('coin')) + price}</button>`;
  const rarId = (kind, idOrObj) => (DATA.itemRarity ? DATA.itemRarity(kind, idOrObj) : 'common');
  const rarCls = (kind, idOrObj) => 'rar rar-' + rarId(kind, idOrObj);
  // shop
  // step-by-step upgrade card (TV, computer): current step n/N + the next one with its price
  function upCard(k) { const s = S(), u = GAME.upgradeInfo(k), nx = u.next, lock = nx && s.lvl < nx.lvl;
    const rarObj = nx || u.cur, r = rarId('up', rarObj);
    const perkTxt = nx && nx.perk ? ('→ ' + DATA.fmtPerks(nx.perk)) : (!nx && u.cur && u.cur.perk ? DATA.fmtPerks(u.cur.perk) : '');
    return `<div class="card notch up rc-${r}" data-up="${k}">${im(upIcon(k, rarObj.v), 'px ic')}<div class="nm rar rar-${r}">${u.U.name} ${u.U.steps[0].none ? u.i + '/' + (u.n - 1) : u.i + 1 + '/' + u.n}</div><div class="stp">${nx ? (u.i || u.cur.none ? u.cur.name + '<br>' : '') + '→ ' + nx.name : u.cur.name + ' — лучше нет'}</div>${perkTxt ? `<div class="perk ${!nx ? 'on' : ''}">${esc(perkTxt)}</div>` : ''}${nx ? priceBtn(nx.price, s.coins >= nx.price && !lock) : '<button class="btn sm w" data-buy="1">Стоит</button>'}${lock ? `<div class="lock">${im(I('lock'))}<b>ур. ${nx.lvl}</b></div>` : ''}</div>`; }
  // Round 7: TV gear in «Техника» (DATA.DECOR with tech: 1) — locked by level, or until the thing it needs (the TV) is there
  function techCard(id) { const s = S(), D = DATA.DECOR[id], own = s.owned[id], need = !!D.need && !GAME.hasUp(D.need), lock = !own && (s.lvl < D.lvl || need), pt = DATA.fmtPerks(D.perk), r = rarId('decor', id);
    return `<div class="card notch rc-${r} ${own ? 'wearing' : ''}" data-id="${id}">${im(decorThumb(id), 'px ic')}<div class="nm rar rar-${r}">${D.name}</div>${D.desc ? `<div class="stp">${D.desc}</div>` : ''}${pt ? `<div class="perk ${own ? 'on' : ''}">${esc(pt)}</div>` : ''}${own ? '<button class="btn sm w" data-buy="1">Есть</button>' : priceBtn(D.price, s.coins >= D.price && !lock)}${own ? '' : need ? `<div class="lock">${im(I('lock'))}<b>нужен ТВ</b></div>` : lockTag(D)}</div>`; }
  function bindTech(body) {
    body.querySelectorAll('.card[data-id]').forEach((c) => { const id = c.dataset.id, D = DATA.DECOR[id];
      c.onclick = (e) => { const s = S(); const hi = isHeist(); if (!e.target.closest('[data-buy]') || s.owned[id]) { click(); if (s.owned[id] && !hi) HOME.goTo(D.room, true); return; }
        if (D.need && !GAME.hasUp(D.need)) { AUDIO.play('nope'); toast('Сначала купи телевизор', I('lock')); return; }
        if (GAME.buyDecor(id)) { AUDIO.play('buy'); toast('Куплено: ' + D.name, decorThumb(id), 'gold'); if (!hi) HOME.goTo(D.room, true); HOME.celebrate(); if (HOME.act) HOME.act('admireDecor'); rerender(); justPop(`.card[data-id="${id}"]`); refresh(); } else AUDIO.play('nope'); }; });
  }
  function bindUps(body) {
    body.querySelectorAll('[data-up]').forEach((c) => c.onclick = (e) => { const k = c.dataset.up, U = DATA.UPGRADES[k]; const hi = isHeist(); if (!hi) HOME.goTo(U.room, true); if (!e.target.closest('[data-buy]')) { click(); return; }
      const nx = GAME.upgradeInfo(k).next; if (nx && GAME.upgrade(k)) { AUDIO.play('buy'); toast('Обновка: ' + nx.name, upIcon(k, nx.v), 'gold'); HOME.celebrate(); rerender(); justPop(`.card[data-up="${k}"]`); refresh(); } else AUDIO.play('nope'); });
  }
  // Round 6 E: tab «Техника» — the phone (the mini-games live in it), the computer and the TV
  function openShop(tab = 'food', sub) {
    if (tab === 'clothes') { openWardrobe(); return; }
    const tabs = [{ id: 'food', name: 'Еда', icon: F('burger') }, { id: 'special', name: 'Особое', icon: F('potion') }, { id: 'tech', name: 'Техника', icon: I('phone') }, { id: 'home', name: 'Дом', icon: I('home') }];
    if (typeof TUT !== 'undefined' && TUT.step === 'phone' && !S().phone) tab = 'tech'; // the tutorial is waiting for the phone
    if (sub) sheetSub = sub;
    const wardBtn = `<button type="button" class="btn sm sh-nav" id="sh-ward-pill">${im(I('shirt'))}<span>Одежда</span></button>`;
    openSheet('shop', 'Магазин', tabs, tab, (t) => {
      const body = $('#sh-body'); const s = S();
      if (t === 'clothes') { closeSheet(); openWardrobe(); return; }
      if (t === 'tech') {
        const P = DATA.PHONE, can = s.coins >= P.price, tp = typeof TUT !== 'undefined' && TUT.step === 'phone' && !s.phone;
        const techDecor = Object.keys(DATA.DECOR).filter((id) => DATA.DECOR[id].tech && !DATA.DECOR[id].noShop).sort((a, b) => (DATA.DECOR[a].price || 0) - (DATA.DECOR[b].price || 0));
        body.innerHTML = `<div class="grid"><div class="card notch rc-${rarId('phone')} ${s.phone ? 'wearing' : ''} ${tp ? 'tut-hi' : ''}" data-phone="1">${im(I('phone'), 'px ic')}<div class="nm ${rarCls('phone')}">${P.name}</div><div class="stp">${P.desc}</div>${s.phone ? '<button class="btn sm w" data-buy="1">Есть</button>' : priceBtn(P.price, can)}</div>${upCard('pc')}${upCard('tv')}${techDecor.map(techCard).join('')}</div>
          <div class="hint">Телефон: «Банановый ливень», «Бонго», «Кокосовый тир» и «Блинный шеф». Компьютер на балконе: «Лианы» и «Обезьянка-цыпа» — старый, «Качалка» и «Клад в пещере» — ноутбук, «Банановая башня» и «Банановый сёрф» — мощный. Приставки к ТВ: Switch 2 («Супер Абибян») и PS5 Pro («Банановые гонки», «Космо-Абибян» и «Арканоид джунглей»).</div>`;
        body.querySelector('[data-phone]').onclick = (e) => { if (!e.target.closest('[data-buy]') || s.phone) { click(); return; }
          if (GAME.buyPhone()) { AUDIO.play('buy'); toast('Куплено: ' + P.name, I('phone'), 'gold'); HOME.celebrate(); HOME.say(pick(DATA.LINES.phone), 'happy'); rerender(); refresh(); } else AUDIO.play('nope'); };
        bindUps(body); bindTech(body); return;
      }
      if (t === 'food' || t === 'special') {
        const ids = DATA.FOOD_ORDER.filter((f) => ((t === 'food' && (!DATA.FOODS[f].special || f === 'tea')) || (t === 'special' && !!DATA.FOODS[f].special && f !== 'tea')) && !DATA.FOODS[f].cook).sort((a, b) => (DATA.FOODS[a].price || 0) - (DATA.FOODS[b].price || 0));
        body.innerHTML = `<div class="grid">${ids.map((id) => { const f = DATA.FOODS[id], al = !GAME.ageOK(f), lock = s.lvl < f.lvl || al; return `<div class="card notch" data-id="${id}">${im(F(id), 'px ic')}<div class="nm">${f.name}</div>${s.inv[id] ? `<span class="cnt">${s.inv[id]}</span>` : ''}${priceBtn(f.price, s.coins >= f.price && !lock)}${lockTag(f, al)}</div>`; }).join('')}</div><div class="hint">${t === 'special' ? 'Нажми на карточку — узнаешь, что даёт предмет' : 'Нажми на карточку — узнаешь, что даёт еда'}</div>`;
        body.querySelectorAll('.card').forEach((c) => { const id = c.dataset.id, f = DATA.FOODS[id];
          c.onclick = (e) => { if (!GAME.ageOK(f)) { AUDIO.play('nope'); ageToast(f, f.name); return; } if (e.target.closest('[data-buy]')) { if (GAME.buyFood(id)) { AUDIO.play('buy'); float(90, 150, '+1 ' + f.name); rerender(); justPop(`.card[data-id="${id}"]`); refresh(); } else AUDIO.play('nope'); return; }
            click(); const parts = []; if (f.food > 0) parts.push(`+${f.food} еды`); if (f.kg) parts.push((f.kg > 0 ? '+' : '−') + Math.abs(f.kg).toString().replace('.', ',') + ' кг'); if (f.fun) parts.push((f.fun > 0 ? '+' : '') + f.fun + ' веселья'); if (f.energy) parts.push('+' + f.energy + ' энергии'); toast(`${f.name}: ${f.desc}${f.nonfood || !parts.length ? '' : ' (' + parts.join(', ') + ')'}`, F(id)); }; });
      } else if (t === 'home') {
        const subs = DATA.ROOMS.map((r) => [r.id, r.name]);
        if (!subs.some(([id]) => id === sheetSub)) sheetSub = HOME.room;
        const ids = Object.keys(DATA.DECOR).filter((id) => DATA.DECOR[id].room === sheetSub && !DATA.DECOR[id].tech && !DATA.DECOR[id].noShop).sort((a, b) => (DATA.DECOR[a].price || 0) - (DATA.DECOR[b].price || 0)); // TV gear lives in «Техника»
        // step-by-step upgrades of this room (TV, computer): current step n/N + the next one with its price
        const ups = Object.keys(DATA.UPGRADES).filter((k) => DATA.UPGRADES[k].room === sheetSub && k !== 'tv' && k !== 'pc').map(upCard).join('');
        body.innerHTML = `<div class="tabs subs">${subs.map(([id, n]) => `<button class="tab notch ${id === sheetSub ? 'on' : ''}" data-s="${id}">${n}</button>`).join('')}</div>
          <div class="grid">${ups}${ids.map((id) => { const D = DATA.DECOR[id], own = s.owned[id], vis = own && GAME.placed(id), canHide = own && !D.fixed && D.kind === 'item', lock = !own && s.lvl < D.lvl, pt = DATA.fmtPerks(D.perk), r = rarId('decor', id); return `<div class="card notch rc-${r} ${own ? (vis ? 'wearing' : 'is-hidden') : ''}" data-id="${id}">${im(decorThumb(id), 'px ic')}<div class="nm rar rar-${r}">${D.name}</div>${D.desc ? `<div class="stp">${D.desc}</div>` : ''}${pt ? `<div class="perk ${own ? 'on' : ''}">${esc(pt)}</div>` : ''}${own ? (canHide ? `<button class="btn sm vis-tog ${vis ? 'vis-on' : 'vis-off'}" data-buy="1" role="checkbox" aria-checked="${vis ? 'true' : 'false'}" aria-label="${esc(D.name)}: ${vis ? 'видно в комнате' : 'скрыто в комнате'}"><span class="vis-chk" aria-hidden="true">${vis ? '✓' : ''}</span><span>${vis ? 'Видно' : 'Скрыто'}</span></button>` : `<button class="btn sm w" data-buy="1">Стоит</button>`) : priceBtn(D.price, s.coins >= D.price && !lock)}${lock ? `<div class="lock">${im(I('lock'))}<b>ур. ${D.lvl}</b></div>` : ''}</div>`; }).join('')}</div>`;
                body.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { const hi = isHeist(); if (hi) { AUDIO.play('nope'); return; } AUDIO.play('tab'); sheetSub = b.dataset.s; HOME.goTo(sheetSub, true); rerender(); });
        bindUps(body);
        body.querySelectorAll('.card[data-id]').forEach((c) => { const id = c.dataset.id, D = DATA.DECOR[id];
          c.onclick = (e) => { const b = e.target.closest('[data-buy]'); const hi = isHeist(); if (!b) { click(); if (D.room && !hi) HOME.goTo(D.room, true); return; }
            if (s.owned[id]) { if (D.fixed || D.kind !== 'item') return; GAME.toggleHidden(id); AUDIO.play('pop'); if (D.room && !hi) HOME.goTo(D.room, true); }
            else if (GAME.buyDecor(id)) { AUDIO.play('buy'); toast('Куплено: ' + D.name, decorThumb(id), 'gold'); if (D.room && !hi) HOME.goTo(D.room, true); HOME.celebrate(); if (HOME.act) HOME.act('admireDecor'); } else { AUDIO.play('nope'); return; }
            rerender(); justPop(`.card[data-id="${id}"]`); refresh(); }; });
      }
    }, wardBtn);
    const wp = $('#sh-ward-pill', sheet);
    if (wp) wp.onclick = () => { click(); closeSheet(); openWardrobe(); };
  }
  function outfitThumb(wear) {
    const cl = {};
    for (const sl in DATA.SLOTS) if (wear && wear[sl] && S().ownedC && S().ownedC[wear[sl]]) cl[sl] = wear[sl];
    const key = 'of_' + Object.entries(cl).sort().map(([k, v]) => k + '=' + v).join('|');
    const hit = thumbGet(key); if (hit) return hit;
    const sp = MONKEY.compose({ s: 0.50, cloth: cl, eyes: { mode: 'open' }, noStubble: 1 });
    const c = PX.canvas(48, 56), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
    const sx = Math.max(0, Math.min(Math.max(0, sp.cv.width - 48), Math.round(sp.ox - 24)));
    const sy = Math.max(0, Math.min(Math.max(0, sp.cv.height - 56), Math.round(sp.oy - 52)));
    const sw = Math.min(48, sp.cv.width - sx), sh = Math.min(56, sp.cv.height - sy);
    cx.drawImage(sp.cv, sx, sy, sw, sh, Math.floor((48 - sw) / 2), Math.max(0, 56 - sh - 1), sw, sh);
    return thumbSet(key, c.toDataURL());
  }
  function promptOutfitSave(defName, onDone, title = 'Новый образ') {
    const w = modal(`<h2>${esc(title)}</h2><p>Название образа (можно оставить пустым):</p><input type="text" id="of-nm" maxlength="22" placeholder="${esc(defName)}" value="${title === 'Новый образ' ? '' : esc(defName)}" autocomplete="off"><div class="bt"><button class="btn g" id="of-ok">Сохранить</button><button class="btn w" data-close>Отмена</button></div>`, { dismiss: true });
    const inp = $('#of-nm', w);
    try { inp.focus(); inp.select(); } catch (e) {}
    const go = () => { const v = inp.value.trim().slice(0, 22) || defName; closeModal(w); onDone(v); };
    $('#of-ok', w).onclick = go;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }
  function announceNewSets(prevSets) {
    if (!GAME.bonuses) return;
    const now = GAME.bonuses().activeSets || [];
    for (const st of now) {
      const prev = prevSets && prevSets.find((x) => x.id === st.id);
      if (!prev || st.tier.need > prev.tier.need) {
        AUDIO.play('star');
        toast(`Сет «${st.name}» (${st.worn}/${st.total}): ${DATA.fmtPerks(st.tier.perk)}`, I('star'), 'gold', 3600);
        break;
      }
    }
  }
  function openWardrobe(slot) {
    const tabs = [...Object.entries(DATA.SLOTS).map(([id, n]) => ({ id, name: n })), { id: 'sets', name: 'Сеты' }, { id: 'outfits', name: 'Образы' }];
    openSheet('wardrobe', 'Гардероб', tabs, slot || 'hat', (t) => {
      const body = $('#sh-body'), s = S();
      const bon = GAME.bonuses ? GAME.bonuses() : { activeSets: [], sets: {} };
      const dirtyAll = GAME.dirtyClothes ? GAME.dirtyClothes() : [];
      const firstSet = bon.activeSets && bon.activeSets[0];
      const moreSets = bon.activeSets && bon.activeSets.length > 1 ? ` +${bon.activeSets.length - 1}` : '';
      let statusHtml = '';
      if (t !== 'sets' && t !== 'outfits') {
        if (firstSet && dirtyAll.length) {
          statusHtml = `<div class="wstatus notch"><button type="button" class="wstatus-main" id="w-gosets">★ <b>${esc(firstSet.name)}</b> (${firstSet.worn}/${firstSet.total})${moreSets}</button><div class="wstatus-acts"><button type="button" class="btn b sm" id="w-wash">${im(I('clean'))}Стирка (${dirtyAll.length})</button></div></div>`;
        } else if (firstSet) {
          statusHtml = `<div class="wstatus notch"><button type="button" class="wstatus-main" id="w-gosets">★ <b>${esc(firstSet.name)}</b>${moreSets}: ${esc(DATA.fmtPerks(firstSet.tier.perk))}</button><div class="wstatus-acts"><button type="button" class="btn sm" id="w-gosets-btn">Сеты</button></div></div>`;
        } else if (dirtyAll.length) {
          statusHtml = `<div class="wstatus dirty-only notch"><span class="wstatus-main">Грязн. вещей: <b>${dirtyAll.length}</b> (бонус выкл.)</span><div class="wstatus-acts"><button type="button" class="btn b sm" id="w-wash">${im(I('clean'))}Постирать</button></div></div>`;
        }
      } else if (dirtyAll.length) {
        statusHtml = `<div class="wstatus dirty-only notch"><span class="wstatus-main">Грязн. вещей: <b>${dirtyAll.length}</b> (бонус выкл.)</span><div class="wstatus-acts"><button type="button" class="btn b sm" id="w-wash">${im(I('clean'))}Постирать</button></div></div>`;
      }
      if (t === 'sets') {
        const cards = DATA.SETS.map((st) => {
          const info = bon.sets[st.id] || { owned: 0, worn: 0, wornTotal: 0, dirtyCount: 0, total: st.items.length, tier: null };
          const allOwned = info.owned >= info.total;
          const allWorn = (info.wornTotal !== undefined ? info.wornTotal : info.worn) >= info.total;
          const piecesHtml = st.items.map((cid) => {
            const C = DATA.CLOTHES[cid];
            const own = !!(s.ownedC && s.ownedC[cid]);
            const worn = own && s.wear && s.wear[C.slot] === cid;
            const dirty = worn && GAME.isClothDirty && GAME.isClothDirty(cid);
            return `<button type="button" class="set-piece notch ${dirty ? 'dirty' : worn ? 'worn' : own ? 'own' : 'miss'}" data-goitem="${cid}" data-goslot="${C.slot}">${im(clothThumb(cid), 'px')}<span>${esc(C.name)}</span><b>${dirty ? 'грязн.' : worn ? '✓' : own ? 'есть' : C.price}</b></button>`;
          }).join('');
          const tiersHtml = st.tiers.map((tr) => {
            const act = info.worn >= tr.need;
            return `<div class="set-tier ${act ? 'on' : ''}"><b>${tr.need}/${info.total}:</b> <span>${esc(DATA.fmtPerks(tr.perk))}</span></div>`;
          }).join('');
          const btnHtml = allWorn
            ? `<button class="btn sm w" disabled>Надето</button>`
            : allOwned
              ? `<button class="btn sm g" data-wset="${st.id}">Надеть сет</button>`
              : `<span class="set-need">Нужно ещё ${info.total - info.owned} шт.</span>`;
          return `<div class="set-card notch ${info.tier ? 'on' : ''}" data-sid="${st.id}">
            <div class="set-head"><b class="rar rar-set">${esc(st.name)}</b><span class="set-cnt ${info.tier ? 'on' : ''}">${info.worn}/${info.total} чистых${info.dirtyCount ? ` (${info.dirtyCount} грязн.)` : ''} · ${info.owned}/${info.total} есть</span></div>
            <div class="set-pieces">${piecesHtml}</div>
            <div class="set-tiers">${tiersHtml}</div>
            <div class="set-foot">${btnHtml}</div>
          </div>`;
        }).join('');
        body.innerHTML = `${statusHtml}<div class="set-list">${cards}</div><div class="hint">Вещи можно покупать по отдельности или собрать весь сет — нажми на любую вещь, чтобы перейти в её вкладку.</div>`;
        const wb = $('#w-wash', body); if (wb) wb.onclick = () => { click(); closeSheet(); HOME.goTo('bath'); toast(s.home.items.washer ? 'Нажми на стиральную машину!' : 'Стиралки нет — нажми на раковину с краном!', I('clean')); };
        body.querySelectorAll('[data-wset]').forEach((b) => b.onclick = () => {
          const prev = GAME.bonuses ? GAME.bonuses().activeSets : [];
          HOME.clearTry();
          if (GAME.wearSet && GAME.wearSet(b.dataset.wset)) {
            AUDIO.play('pop'); HOME.act('twirl');
            announceNewSets(prev);
            rerender(); justPop(`.set-card[data-sid="${b.dataset.wset}"]`, 'just-applied'); refresh();
          } else AUDIO.play('nope');
        });
        body.querySelectorAll('[data-goitem]').forEach((b) => b.onclick = () => {
          click();
          const sl = b.dataset.goslot;
          const tabEl = sheet.querySelector(`.tab[data-t="${sl}"]`);
          if (tabEl) tabEl.click();
        });
        return;
      }
      if (t === 'outfits') {
        const list = GAME.outfitsList ? GAME.outfitsList() : [];
        const wornNames = Object.keys(DATA.SLOTS).map((sl) => s.wear[sl] && DATA.CLOTHES[s.wear[sl]] && DATA.CLOTHES[s.wear[sl]].name).filter(Boolean);
        const cardsHtml = list.length ? list.map((o) => {
          const active = GAME.outfitMatches && GAME.outfitMatches(o.id);
          const itemTags = Object.keys(DATA.SLOTS).map((sl) => {
            const cid = o.wear && o.wear[sl], C = cid && DATA.CLOTHES[cid];
            return C ? `<span class="${rarCls('cloth', cid)}">${esc(C.name)}</span>` : '';
          }).filter(Boolean);
          const oSets = GAME.bonuses ? GAME.bonuses(o.wear).activeSets : [];
          return `<div class="outfit-card notch ${active ? 'on' : ''}" data-oid="${esc(o.id)}">
            <img class="px outfit-prev" src="${outfitThumb(o.wear)}" alt="">
            <div class="outfit-info">
              <div class="outfit-top"><b>${esc(o.name)}</b>${active ? '<span class="outfit-badge">Надето</span>' : ''}</div>
              ${oSets.length ? `<div class="outfit-set">${oSets.map((x) => `★ Сет «${esc(x.name)}» (${x.worn}/${x.total})`).join(' · ')}</div>` : ''}
              <div class="outfit-tags">${itemTags.length ? itemTags.join('') : '<span class="muted">Без одежды</span>'}</div>
              <div class="outfit-btns">
                <button class="btn sm ${active ? 'w' : 'g'}" data-ogo="${esc(o.id)}"${active ? ' disabled' : ''}>${active ? '✓ Активен' : 'Надеть'}</button>
                <button class="btn sm" data-osave="${esc(o.id)}" title="Перезаписать текущим">Обновить</button>
                <button class="btn sm" data-oren="${esc(o.id)}" title="Переименовать" aria-label="Переименовать">✎</button>
                <button class="btn sm r" data-oclr="${esc(o.id)}" title="Удалить" aria-label="Удалить">×</button>
              </div>
            </div>
          </div>`;
        }).join('') : `<div class="hint" style="margin:6px 0">Пока нет сохранённых образов. Надень любимую комбинацию и нажми «+ Сохранить текущий образ»!</div>`;
        body.innerHTML = `${statusHtml}
          <div class="outfit-head notch">
            <div class="outfit-cur">Сейчас: ${wornNames.length ? esc(wornNames.join(', ')) : 'без одежды'}</div>
            <button class="btn g sm" id="of-add">+ Сохранить текущий образ</button>
          </div>
          <div class="outfit-list">${cardsHtml}</div>
          <div class="hint">Сохраняй сколько угодно образов — можно переименовывать и менять в один тап.</div>`;
        const wb = $('#w-wash', body); if (wb) wb.onclick = () => { click(); closeSheet(); HOME.goTo('bath'); toast(s.home.items.washer ? 'Нажми на стиральную машину!' : 'Стиралки нет — нажми на раковину с краном!', I('clean')); };
        $('#of-add', body).onclick = () => {
          click();
          const defN = 'Образ ' + (list.length + 1);
          promptOutfitSave(defN, (name) => {
            const p = GAME.saveOutfit(name);
            if (p) { AUDIO.play('pop'); toast(`Образ «${p.name}» сохранён!`, I('shirt')); rerender(); }
            else AUDIO.play('nope');
          });
        };
        body.querySelectorAll('[data-ogo]').forEach((b) => b.onclick = () => {
          const prev = GAME.bonuses ? GAME.bonuses().activeSets : [];
          HOME.clearTry();
          if (GAME.applyOutfit(b.dataset.ogo)) { AUDIO.play('pop'); HOME.react('happy'); announceNewSets(prev); rerender(); justPop(`.outfit-card[data-oid="${b.dataset.ogo}"]`, 'just-applied'); refresh(); }
        });
        body.querySelectorAll('[data-osave]').forEach((b) => b.onclick = () => {
          if (GAME.overwriteOutfit(b.dataset.osave)) { AUDIO.play('pop'); toast('Образ обновлён текущей одеждой!', I('shirt')); rerender(); }
        });
        body.querySelectorAll('[data-oren]').forEach((b) => b.onclick = () => {
          click();
          const cur = list.find((x) => x.id === b.dataset.oren);
          promptOutfitSave((cur && cur.name) || 'Образ', (name) => {
            if (GAME.renameOutfit(b.dataset.oren, name)) { AUDIO.play('pop'); rerender(); }
          }, 'Переименовать образ');
        });
        body.querySelectorAll('[data-oclr]').forEach((b) => b.onclick = () => {
          click();
          const cur = list.find((x) => x.id === b.dataset.oclr);
          const nm = (cur && cur.name) || 'образ';
          const mw = modal(`<h2>Удалить образ?</h2><p>Образ «${esc(nm)}» будет удалён. Вещи останутся в гардеробе.</p><div class="bt"><button class="btn r" id="oc-del">Удалить</button><button class="btn w" data-close>Отмена</button></div>`, { dismiss: true });
          const del = $('#oc-del', mw);
          if (del) del.onclick = () => { closeModal(mw); if (GAME.clearOutfit(b.dataset.oclr)) { AUDIO.play('pop'); rerender(); } };
        });
        return;
      }
      const ids = Object.keys(DATA.CLOTHES).filter((id) => DATA.CLOTHES[id].slot === t).sort((a, b) => (DATA.CLOTHES[a].price || 0) - (DATA.CLOTHES[b].price || 0));
      body.innerHTML = `${statusHtml}<div class="grid wgrid">${ids.map((id) => { const C = DATA.CLOTHES[id], own = s.ownedC[id], on = s.wear[C.slot] === id, dirty = own && GAME.isClothDirty && GAME.isClothDirty(id), al = !own && !GAME.ageOK(C), lock = !own && (s.lvl < C.lvl || al);
        const pt = DATA.fmtPerks(C.perk), stObj = DATA.ITEM_SET && DATA.ITEM_SET[id], stInf = stObj && bon.sets && bon.sets[stObj.id], r = rarId('cloth', id);
        return `<div class="card notch rc-${r} ${on ? 'wearing' : ''} ${dirty ? 'dirty' : ''} ${HOME.tryId() === id ? 'sel' : ''}" data-id="${id}">${im(clothThumb(id), 'px ic')}<div class="nm rar rar-${r}">${C.name}</div>${dirty ? '<span class="dtag">Грязн. · 0 стат</span>' : ''}${pt ? `<div class="perk ${dirty ? 'dirty-off' : on ? 'on' : ''}">${esc(pt)}</div>` : ''}${stObj && stInf ? `<div class="stag ${stInf.tier ? 'on' : ''}">${esc(stObj.name)} · ${stInf.worn}/${stInf.total}</div>` : ''}${own ? `<button class="btn sm ${on ? 'w' : 'g'}" data-buy="1">${on ? 'Снять' : 'Надеть'}</button>` : priceBtn(C.price, s.coins >= C.price && !lock)}${own ? '' : lockTag(C, al)}${!own && C.gift !== undefined && (al || s.grow.stage <= C.gift || s.grow.party >= C.gift) ? '<div class="gtag">Подарок на празднике</div>' : ''}</div>`; }).join('')}</div><div class="hint">${dirtyAll.length ? (s.home.items.washer ? 'Грязные вещи не дают бонусы до стирки — постирай в стиралке в ванной!' : 'Грязные вещи не дают бонусы до стирки — постирай в раковине в ванной!') : 'Нажми на вещь, чтобы примерить. Собери полный сет во вкладке «Сеты» для бонуса!'}</div>`;
      const wb = $('#w-wash', body); if (wb) wb.onclick = () => { click(); closeSheet(); HOME.goTo('bath'); toast(s.home.items.washer ? 'Нажми на стиральную машину!' : 'Стиралки нет — нажми на раковину с краном!', I('clean')); };
      const goSets = () => { click(); const te = sheet.querySelector('.tab[data-t="sets"]'); if (te) te.click(); };
      const gs = $('#w-gosets', body); if (gs) gs.onclick = goSets;
      const gsb = $('#w-gosets-btn', body); if (gsb) gsb.onclick = goSets;
      body.querySelectorAll('.card').forEach((c) => { const id = c.dataset.id, C = DATA.CLOTHES[id];
        c.onclick = (e) => { const b = e.target.closest('[data-buy]');
          const prev = GAME.bonuses ? GAME.bonuses().activeSets : [];
          if (!b) {
            click();
            if (s.ownedC[id]) { HOME.clearTry(); GAME.wear(id); HOME.act('twirl'); announceNewSets(prev); }
            else if (HOME.tryId() === id) { HOME.clearTry(); HOME.react('happy'); }
            else { HOME.tryOn(id); GAME.tryCloth(); HOME.act('twirl'); }
            rerender(); refresh(); return;
          }
          if (s.ownedC[id]) { HOME.clearTry(); GAME.wear(id); AUDIO.play('pop'); if (!S().sleeping) HOME.act('twirl'); announceNewSets(prev); }
          else if (!GAME.ageOK(C)) { AUDIO.play('nope'); ageToast(C, C.name); return; }
          else if (C.gift !== undefined && (s.grow.stage <= C.gift || s.grow.party >= C.gift)) {
            click();
            const gAge = (DATA.AGES[C.gift] && DATA.AGES[C.gift].name) || 'празднике';
            const mw = modal(`<h2>Бесплатный подарок!</h2><p>«${esc(C.name)}» дарят бесплатно на этапе «${esc(gAge)}». Точно купить сейчас за ${C.price} монет?</p><div class="bt"><button class="btn g" id="cg-buy">Купить всё равно</button><button class="btn w" data-close>Отмена</button></div>`, { dismiss: true });
            const gb = $('#cg-buy', mw);
            if (gb) gb.onclick = () => { closeModal(mw); if (GAME.buyCloth(id)) { AUDIO.play('buy'); toast('Обновка: ' + C.name, clothThumb(id), 'gold'); HOME.clearTry(); HOME.celebrate(); announceNewSets(prev); } else AUDIO.play('nope'); rerender(); refresh(); };
            return;
          }
          else if (GAME.buyCloth(id)) { AUDIO.play('buy'); toast('Обновка: ' + C.name, clothThumb(id), 'gold'); HOME.clearTry(); HOME.celebrate(); announceNewSets(prev); } else { AUDIO.play('nope'); return; }
          rerender(); refresh(); }; });
    });
  }
  // Round 6 E: the games sheet — tab «В телефоне» (phone games) / «На компьютере» (the balcony computer). dev = where he opened it:
  // 'phone' (the HUD phone) or 'pc' (sitting at the computer). From the phone a computer game says «К ПК» and sends him there.
  let gamesDev = 'phone';
  function openGames(dev) {
    gamesDev = dev === 'pc' || dev === 'tv' ? dev : 'phone'; if (typeof TUT !== 'undefined') TUT.onGames();
    const tabs = [{ id: 'phone', name: 'Телефон', icon: I('phone') }, { id: 'pc', name: 'ПК', icon: I('pc') }, { id: 'tv', name: 'Приставка', icon: I('game') }, { id: 'tour', name: 'Турнир', icon: I('trophy') }]; // Round 18: + the weekly tournament
    const where = (g) => (g.dev === 'phone' ? 'phone' : DATA.CONSOLES.includes(g.dev) ? 'tv' : 'pc'); // Round 7 #6: the consoles' games on their own tab
    openSheet('games', 'Мини-игры', tabs, gamesDev, (t) => {
      if (t === 'tour') { tourTab(); return; }
      const s = S(), body = $('#sh-body'), open = GAME.gamesOpen(), list = DATA.GAMES.filter((g) => where(g) === t);
      const why = !s.phone ? 'Сначала купи телефон' : 'Сначала пройди обучение';
      const dg = (typeof GAME !== 'undefined' && GAME.dailyGameInfo) ? GAME.dailyGameInfo() : null;
      const dgId = dg && (dg.gid || dg.id);
      const dgGame = (dg && dg.game) || (dgId ? DATA.GAMES.find((x) => x.id === dgId) : null);
      const dgBonus = (dg && dg.bonus) || 12;
      const dgDone = !!(dg && dg.done);
      const dgHtml = dgGame
        ? `<div class="dg-card notch${dgDone ? ' done' : ''}" id="dg-card" role="button" tabindex="0">${im(dgGame.iconKind === 'f' ? F(dgGame.icon) : I(dgGame.icon), 'px ic')}<div class="tx"><div class="t1"><span class="dg-tag">Игра дня</span> ${esc(dgGame.name)}</div><div class="t2">${dgDone ? 'Бонус дня уже получен' : `Бонус: +${dgBonus} ${im(I('coin'))}`}</div></div>${dgDone ? '<span class="okm">Выполнено ✓</span>' : '<button class="btn g sm" type="button">Играть</button>'}</div>`
        : '';
      body.innerHTML = `${dgHtml}<div class="list">${list.map((g) => { const al = !GAME.ageOK(g), dv = GAME.devOK(g.id), far = t !== 'phone' && gamesDev !== t;
        const t2 = !dv ? 'Нужен: ' + DATA.DEV_NAME[g.dev] : !open ? why : al ? 'Откроется на этапе «' + DATA.AGES[g.age].name + '»' : (t === 'tv' ? DATA.DEV_NAME[g.dev] + ' · ' : '') + 'Рекорд: ' + (s.best[g.id] ? 'ур. ' + s.best[g.id] : '—');
        const btn = !dv || !open ? `<button class="btn sm" disabled>${im(I('lock'))}</button>` : al ? `<button class="btn sm" disabled>${im(I('sprout'))}</button>` : far ? (t === 'tv' ? '<button class="btn sm" data-totv="1">К ТВ</button>' : '<button class="btn sm" data-topc="1">К ПК</button>') : '<button class="btn g sm" data-play="1">Играть</button>';
        return `<div class="li notch ${!dv || !open || al ? 'locked' : ''}" data-g="${g.id}">${im(g.iconKind === 'f' ? F(g.icon) : I(g.icon), 'px ic')}<div class="tx"><div class="t1">${g.name}</div><div class="t2">${t2}</div></div>${btn}</div>`; }).join('')}</div>
        <div class="bt"><button class="btn sm" id="g-shop">${im(I('shop'))}Магазин техники</button></div>
        <div class="hint">${t === 'phone' ? 'Игры в телефоне — где угодно.' : t === 'tv' ? 'Эти игры — на приставках у телевизора в зале (Switch 2 и PS5 Pro).' : 'Эти игры — на компьютере на балконе. Чем мощнее компьютер, тем больше игр.'} Награда ~10 монет/мин и растёт от уровня и мастерства. Игры тратят энергию и пачкают шерсть.</div>`;
      const launchGame = (gid) => {
        const g = DATA.GAMES.find((x) => x.id === gid); if (!g) return;
        const gt = where(g);
        if (!GAME.devOK(gid)) { AUDIO.play('nope'); toast('Нужен: ' + DATA.DEV_NAME[g.dev], I(gt === 'tv' ? 'game' : 'pc')); return; }
        if (!GAME.gamesOpen()) { AUDIO.play('nope'); toast(why, I('phone')); return; }
        if (!GAME.ageOK(g)) { AUDIO.play('nope'); ageToast(g, 'Игра «' + g.name + '»'); return; }
        if (S().st.energy < 10) { closeSheet(); HOME.tooTiredToPlay(); return; }
        click(); closeSheet(); if (gt === 'pc' && gamesDev !== 'pc') { HOME.toPc(gid); return; } if (gt === 'tv' && gamesDev !== 'tv') { HOME.toTv(g.dev, gid); return; } MINI.intro(gid);
      };
      const dgEl = $('#dg-card', body);
      if (dgEl && dgGame) {
        dgEl.onclick = () => launchGame(dgGame.id);
        dgEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launchGame(dgGame.id); } });
      }
      $('#g-shop').onclick = () => { click(); closeSheet(); openShop('tech'); };
      body.querySelectorAll('.li').forEach((r) => r.onclick = () => launchGame(r.dataset.g));
    });
  }
  function openConsolePicker(con) {
    const cName = DATA.DEV_NAME[con] || 'Приставка';
    const list = DATA.GAMES.filter((g) => g.dev === con);
    if (!list.length) { openGames('tv'); return null; }
    if (list.length === 1) { MINI.intro(list[0].id); return null; }
    const s = S(), open = GAME.gamesOpen();
    const why = !s.phone ? 'Сначала купи телефон' : 'Сначала пройди обучение';
    const w = modal(`<h2>${im(decorThumb(con === 'ps5' ? 'ps5' : 'switch2'), 'px ic')} ${esc(cName)}</h2>
      <div class="list">${list.map((g) => {
        const al = !GAME.ageOK(g), dv = GAME.devOK(g.id);
        const t2 = !dv ? 'Нужен: ' + DATA.DEV_NAME[g.dev] : !open ? why : al ? 'Откроется на этапе «' + DATA.AGES[g.age].name + '»' : 'Рекорд: ' + (s.best[g.id] ? 'ур. ' + s.best[g.id] : '—');
        const btn = !dv || !open || al ? `<button class="btn sm" disabled>${im(I(al ? 'sprout' : 'lock'))}</button>` : `<button class="btn g sm" data-g="${g.id}">Играть</button>`;
        return `<div class="li notch ${!dv || !open || al ? 'locked' : ''}" data-row="${g.id}">${im(g.iconKind === 'f' ? F(g.icon) : I(g.icon), 'px ic')}<div class="tx"><div class="t1">${g.name}</div><div class="t2">${t2}</div></div>${btn}</div>`;
      }).join('')}</div>
      <div class="bt"><button class="btn sm" id="cp-all">${im(I('game'))}Все игры</button><button class="btn w sm" data-close>Закрыть</button></div>`, { dismiss: true });
    w.querySelectorAll('[data-row]').forEach((row) => row.onclick = () => {
      const gid = row.dataset.row, g = DATA.GAMES.find((x) => x.id === gid);
      if (!GAME.devOK(gid)) { AUDIO.play('nope'); toast('Нужен: ' + DATA.DEV_NAME[g.dev], I('game')); return; }
      if (!open) { AUDIO.play('nope'); toast(why, I('phone')); return; }
      if (!GAME.ageOK(g)) { AUDIO.play('nope'); ageToast(g, 'Игра «' + g.name + '»'); return; }
      if (S().st.energy < 10) { closeModal(w); HOME.tooTiredToPlay(); return; }
      click(); closeModal(w); MINI.intro(gid);
    });
    const allBtn = w.querySelector('#cp-all');
    if (allBtn) allBtn.onclick = () => { click(); closeModal(w); openGames('tv'); };
    return w;
  }
  // Round 18: the «Турнир» tab — the game of the week, the table with the friends, «Играть» takes him to that game (or its device)
  function tourTab() {
    const body = $('#sh-body'); body.innerHTML = TOUR.html(); const b = $('#t-play'); if (!b) return;
    b.onclick = () => { const c = TOUR.cur(), g = c && DATA.GAMES.find((x) => x.id === c.gid); if (!g) return;
      if (!GAME.canPlay(g.id)) { AUDIO.play('nope'); toast(!GAME.devOK(g.id) ? 'Нужен: ' + DATA.DEV_NAME[g.dev] : 'Сначала пройди обучение', I('trophy')); return; }
      if (S().st.energy < 10) { closeSheet(); HOME.tooTiredToPlay(); return; }
      const w = g.dev === 'phone' ? 'phone' : DATA.CONSOLES.includes(g.dev) ? 'tv' : 'pc'; click(); closeSheet();
      if (w === 'pc' && gamesDev !== 'pc') { HOME.toPc(g.id); return; } if (w === 'tv' && gamesDev !== 'tv') { HOME.toTv(g.dev, g.id); return; } MINI.intro(g.id); };
  }
  // ---- growth, daily tasks & events calendar ----
  let calYM = null;
  function openGrow(tab) {
    const now = new Date();
    calYM = { y: now.getFullYear(), m: now.getMonth(), sel: now.getDate() };
    const initTab = tab === 'daily' ? 'tasks' : tab === 'stages' ? 'grow' : (tab || 'tasks');
    const tabs = [{ id: 'tasks', name: 'Задания дня', icon: I('tasks') }, { id: 'grow', name: 'Рост', icon: I('sprout') }, { id: 'cal', name: 'Календарь', icon: I('calendar') }];
    openSheet('grow', 'Рост и события', tabs, initTab, (t) => {
      const body = $('#sh-body'), s = S(), G = s.grow; GAME.dayRoll();
      if (t === 'tasks' || t === 'daily') {
        const T = GAME.tasksRoll(), all = T.list.every((x) => x.done);
        const today = Math.floor(G.today), dm = DATA.GROW.dayMin;
        body.innerHTML = `<div class="li notch gtoday">${im(I('sprout'), 'px ic')}<div class="tx"><div class="t1">Забота сегодня: ${today}/${DATA.GROW.cap}</div><div class="t2">${today >= dm ? 'День заботы засчитан ✓' : `Ещё ${dm - today} — и день засчитается`}</div><div class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, today / DATA.GROW.cap)).toFixed(4)})"></i></div></div></div>
          <div class="list">${T.list.map((x, i) => { const D = DATA.TASK[x.id], v = GAME.taskProg(x), ok = GAME.taskReady(x); return `<div class="li notch ${x.done ? 'done' : ''}">${im(D.ic[0] === 'f' ? F(D.ic[1]) : I(D.ic[1]), 'px ic')}<div class="tx"><div class="t1">${D.t}</div><div class="t2">${D.fmt ? D.fmt(v) : v + '/' + D.n} · ${im(I('coin'))}${D.coins} · ${im(I('sprout'))}10</div><div class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, v / D.n)).toFixed(4)})"></i></div></div>${x.done ? '<b class="okm">✓</b>' : `<button class="btn sm ${ok ? 'g' : ''}" ${ok ? '' : 'disabled'} data-i="${i}">Забрать</button>`}</div>`; }).join('')}
          <div class="li notch ${T.bonus ? 'done' : ''}">${im(I('gift'), 'px ic')}<div class="tx"><div class="t1">Сундучок дня</div><div class="t2">За все 3 задания: ${im(I('coin'))}30 · вкусняшка · ${im(I('sprout'))}15</div></div>${T.bonus ? '<b class="okm">✓</b>' : `<button class="btn sm ${all ? 'g' : ''}" ${all ? '' : 'disabled'} data-b="1">Открыть</button>`}</div></div>
          <div class="hint">Новые задания каждый день. Забота растит ${esc(s.name)}: корми, купай, укладывай спать, играй и гладь. Желания Абибян озвучивает вслух — включи звук и голос, чтобы услышать.</div>`;
        body.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { const D = GAME.claimTask(+b.dataset.i); if (!D) { AUDIO.play('nope'); return; } AUDIO.play('coin'); toast(`Задание выполнено! +${D.coins}`, I('coin'), 'gold'); rerender(); refresh(); });
        const bb = body.querySelector('[data-b]'); if (bb) bb.onclick = () => { const r = GAME.claimBonus(); if (!r) { AUDIO.play('nope'); return; } AUDIO.play('star'); HOME.celebrate(); toast(`Сундучок: +${r.coins} и ${DATA.FOODS[r.food].name.toLowerCase()}`, F(r.food), 'gold'); rerender(); refresh(); };
      } else if (t === 'cal') {
        body.innerHTML = SEASONS.calendarHtml(im, calYM.y, calYM.m, calYM.sel, calYM.dir);
        calYM.dir = 0;
        SEASONS.calendarBind(body, calYM, rerender);
      } else {
        const A = GAME.ageDef(), nx = GAME.nextAge(); const sc = (a, b) => Math.max(0, Math.min(1, a / Math.max(1, b))).toFixed(4);
        body.innerHTML = `<div class="gtop">${im(HOME.portrait(), 'px gport')}<div class="tx"><div class="t1">${A.name}</div>
            ${nx ? `<div class="t2">Очки заботы: ${Math.floor(G.pts)} / ${nx.pts}</div><div class="pbar"><i style="transform:scaleX(${sc(G.pts, nx.pts)})"></i></div><div class="t2">Дни заботы: ${G.days} / ${nx.days}</div><div class="pbar"><i style="transform:scaleX(${sc(G.days, nx.days)})"></i></div><div class="t2">Дальше: ${nx.name}</div>` : `<div class="t2">Высший этап! Очки заботы: ${Math.floor(G.pts)} · дней заботы: ${G.days}</div>`}</div></div>
          <div class="hint" style="text-align:left">До ${DATA.GROW.cap} очков заботы в день, день засчитывается с ${DATA.GROW.dayMin}. Чтобы вырасти, нужны и очки, и дни — заходи каждый день!</div>
          <div class="list">${DATA.AGES.map((a, i) => { const u = DATA.unlocks(i); return `<div class="li notch ${i <= G.stage ? 'done' : ''} ${i === G.stage ? 'cur' : ''}">${im(HOME.portrait(i), 'px ic')}<div class="tx"><div class="t1">${a.name}${i === G.stage ? ' · сейчас' : ''}</div><div class="t2">${i ? a.pts + ' очков · ' + a.days + ' дн. заботы' : 'С рождения'}${i && u.length ? '<br>Открывает: ' + u.join(', ') : ''}</div></div></div>`; }).join('')}</div>${SEASONS.sheet(im)}`;
      }
      body.querySelectorAll('.t2 img').forEach((i) => { i.style.width = U(7); i.style.height = U(7); i.style.verticalAlign = 'middle'; });
    });
  }
  const openCalendar = () => openGrow('cal');
  function growUp(stage) {
    const s = S(), A = DATA.AGES[stage]; if (!A) return; const u = DATA.unlocks(stage);
    modal(`<h2>${esc(s.name)} ${A.legend ? 'стал Легендой!' : 'подрос!'}</h2><img class="px hero" src="${HOME.portrait()}" alt=""><p>Теперь он — <b>${A.name}</b></p><div class="big">${im(I('coin'))}+25</div>
      ${u.length ? `<p class="unl">Открыто: ${u.join(', ')}</p>` : ''}<p class="unl">Друзья готовят сюрприз…</p><button class="btn g" data-close>Ура!</button>`);
  }
  function openAch() {
    if (typeof GAME !== 'undefined' && GAME.checkAch) GAME.checkAch();
    openSheet('ach', 'Достижения', null, null, () => {
      const s = S(); const body = $('#sh-body');
      const allAchs = DATA.achList ? DATA.achList(s) : DATA.ACH;
      const achMap = (s && s.ach) || {};
      const doneTotal = allAchs.filter((a) => achMap[a.id]).length;
      const visible = DATA.visibleAchs ? DATA.visibleAchs(s) : allAchs;
      body.innerHTML = `<div class="hint" style="padding:0 0 ${U(3)}">Получено ${doneTotal} из ${allAchs.length}</div><div class="list">${visible.map((a) => {
        const v = Math.min(a.goal, a.val(s)), d = !!achMap[a.id];
        const tier = a.tier || 'bronze';
        const tierName = tier === 'silver' ? 'Серебро' : tier === 'gold' ? 'Золото' : 'Бронза';
        const ic = d ? (tier === 'silver' ? I('trophy_silver') : tier === 'bronze' ? I('trophy_bronze') : I('trophy')) : I('lock');
        return `<div class="li notch ${d ? 'done' : ''} tier-${tier}">${im(ic, 'px ic')}<div class="tx"><div class="t1">${a.name}<span class="ach-tier tier-${tier}">${tierName}</span></div><div class="t2">${a.desc} · ${im(I('coin'))}${a.coins}</div>${d ? '' : `<div class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, v / Math.max(1, a.goal))).toFixed(4)})"></i></div>`}</div></div>`;
      }).join('')}</div>`;
      body.querySelectorAll('.t2 img').forEach((i) => { i.style.width = U(7); i.style.height = U(7); i.style.verticalAlign = 'middle'; });
    });
  }
  // Round 16: the album page — «Сделать фото», the polaroids (newest first; a tap → the big one with «Сохранить»),
  // and «Приколы»: the gag map by room (found → a colour picture + its name, a tap takes him there; not yet → a dark «?»)
  function openAlbum(tab) {
    const tabs = [{ id: 'photos', name: 'Фото', icon: I('camera') }, { id: 'gags', name: 'Приколы', icon: I('star') }];
    if (tab !== 'photos' && tab !== 'gags') tab = 'photos';
    openSheet('album', 'Альбом', tabs, tab || 'photos', (t) => {
      const body = $('#sh-body'), s = S();
      if (t === 'photos') {
        const L = ALBUM.list().reverse();
        body.innerHTML = `<button class="btn g notch alb-shot" id="alb-shot">${im(I('camera'))}<span>Сделать фото</span></button>
          ${L.length ? `<div class="alb">${L.map((e) => `<button type="button" class="ph" data-id="${esc(e.id)}"><img class="px" src="${safeImg(e.src)}" alt=""><div class="pt">${esc(e.title)}</div><div class="pd">${esc(ALBUM.ds(e.d))}</div></button>`).join('')}</div>` : ''}
          <div class="hint">${L.length ? `Фото: ${L.length} из ${ALBUM.MAX}. ` : 'Пока пусто. '}Яркие моменты ${esc(s.name)} снимает сам: первый танец, новый этап роста, гости, «Все вместе», вылазка с Жучком.</div>`;
        $('#alb-shot').onclick = () => { click(); closeSheet(); HOME.photo(); };
        body.querySelectorAll('.ph').forEach((c) => c.onclick = () => { click(); const e = L.find((x) => x.id === c.dataset.id); if (e) bigPhoto(e); });
      } else {
        const M = GAGS.map(), R = DATA.ROOMS.filter((r) => M[r.id]); let n = 0, tot = 0;
        const rows = R.map((r) => { let k = 0; const cells = M[r.id].map((g) => { const f = GAGS.found(r.id, g.id); k += f ? 1 : 0;
          return `<button type="button" class="gm notch ${f ? 'on' : ''}" data-g="${r.id}:${g.id}"><span class="gi">${g.r ? `<img class="px" src="${ALBUM.crop(r.id, g.r, f)}" alt="">` : '<i class="gq"></i>'}${f ? '' : im(I('lock'), 'px gm-lock')}</span><b>${f ? esc(DATA.GAG_NAMES[g.id] || g.id) : 'Секрет'}</b></button>`; });
          n += k; tot += cells.length; return `<div class="gm-room"><div class="gm-t">${r.name} · ${k}/${cells.length}</div><div class="gm-grid">${cells.join('')}</div></div>`; });
        body.innerHTML = `<div class="hint gm-n">Найдено ${n} из ${tot}</div>${rows.join('')}<div class="hint">Трогай всё в квартире — у каждой вещи свой прикол!</div>`;
        body.querySelectorAll('.gm').forEach((c) => c.onclick = () => { const [room, id] = c.dataset.g.split(':'), rn = (DATA.ROOMS.find((r) => r.id === room) || {}).name;
          if (!c.classList.contains('on')) { AUDIO.play('nope'); const hint = DATA.GAG_HINTS && DATA.GAG_HINTS[id]; toast(hint ? `${rn}: ${hint}` : `Этот прикол прячется: ${rn}. Потрогай там всё!`, I('star')); return; }
          click(); closeSheet(); HOME.goTo(room); toast(`${DATA.GAG_NAMES[id] || id} — ${rn}`, I('star')); });
      }
    });
  }
  function bigPhoto(e) {
    const w = modal(`<h2>${esc(e.title)}</h2><img class="photo" src="${safeImg(e.src)}" alt="Фото"><div class="bt"><button class="btn g" data-save disabled>Сохранить</button><button class="btn w" data-close>Закрыть</button></div>`, { dismiss: true });
    ALBUM.view(e).then((p) => { if (!p || !w.isConnected) return; const img = w.querySelector('img.photo'); if (img) img.src = safeImg(p.url) || p.url; const b = w.querySelector('[data-save]'); if (b) { b.disabled = false; b.onclick = () => ALBUM.save(p.url, p.fn, p.file); } });
    return w;
  }
  // ---- modals ----
  function modal(html, opts = {}) {
    const prev = modalStack[modalStack.length - 1];
    if (prev) prev.removeAttribute('id');
    const w = el('div', 'modal-ov', ''); w.id = 'modal'; w.dataset.dismiss = opts.dismiss ? '1' : ''; w.dataset.room = opts.room || ''; w.innerHTML = `<div class="mbox notch2">${html}</div>`; modalEl.appendChild(w); modalStack.push(w);
    const openTime = performance.now();
    w.dataset.opened = String(openTime);
    let boxDown = false;
    w.addEventListener('pointerdown', (e) => { if (e.target !== w) boxDown = true; }, true);
    const guardClick = (e) => {
      if (e.isTrusted && !boxDown && performance.now() - openTime < 350) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    w.addEventListener('click', guardClick, true);
    w.addEventListener('pointerup', guardClick, true);
    if (opts.dismiss) w.addEventListener('pointerdown', (e) => {
      if (e.target === w && performance.now() - openTime >= 150) closeModal(w);
    });
    w.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', (e) => {
      if (e && e.isTrusted && !boxDown && performance.now() - openTime < 350) { e.preventDefault(); e.stopPropagation(); return; }
      click(); closeModal(w);
    }));
    return w;
  }
  function closeModal(w) {
    w = w || modalStack[modalStack.length - 1]; if (!w) return;
    w.remove(); modalStack = modalStack.filter((x) => x !== w);
    const top = modalStack[modalStack.length - 1];
    if (top) top.id = 'modal';
  }
  function closeRoomModals(fromRoom) {
    if (!fromRoom) return;
    const list = modalStack.filter((w) => w.dataset.room === fromRoom);
    for (const w of list) closeModal(w);
  }
  function dismissModal() { const w = modalStack[modalStack.length - 1]; if (w && w.dataset.dismiss === '1') { closeModal(w); return true; } return false; }
  const hasModal = () => modalStack.length > 0;
  // a game / duel takes the whole screen: nothing from the house (sheets, cards, bubbles) may stay on top of it
  function reset() { closeSheet(); while (modalStack.length) closeModal(); if (toasts) toasts.innerHTML = ''; if (gmsgT) { clearTimeout(gmsgT); gmsgT = null; } const gm = $('#gmsg'); if (gm) gm.remove(); hideBubble(); fhideBubble(); chideBubble(); mgHideBubble(); clearFloats(); }
  // Round 20: iPhone / iPad (iPadOS says «Mac» but has touch), installed to the home screen, opened as a website (not a file)
  let platC = null;
  function plat() { if (platC) return platC; const n = navigator, ua = n.userAgent || ''; const ios = /iPad|iPhone|iPod/.test(ua) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
    let sa = false; try { sa = n.standalone === true || (!!window.matchMedia && matchMedia('(display-mode: standalone)').matches); } catch (e) { }
    return (platC = { ios, standalone: sa, web: /^https?:$/.test(location.protocol) }); }
  function fmtBackupMeta(s) {
    const ts = (s && (s.lastBackupAt || (s.settings && s.settings.lastBackupAt) || (s.stats && s.stats.lastBackupAt))) || 0;
    if (!ts) return 'Бэкап ещё не делали';
    try {
      const d = new Date(ts);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `Последний бэкап: ${dd}.${mm}.${d.getFullYear()} ${hh}:${mi}`;
    } catch (e) {
      return 'Бэкап сохранён';
    }
  }
  function openSettings() {
    const s = S();
    const w = modal(`<h2>Настройки</h2>
      <div class="set-sec">
        <div class="set-h">Звук и игра</div>
        <div class="toggle"><span>Звуки</span><button class="btn sm ${s.settings.sfx ? 'g' : 'w'}" id="t-sfx">${s.settings.sfx ? 'Вкл' : 'Выкл'}</button></div>
        <div class="toggle"><span>Голос Абибяна</span><button class="btn sm ${s.settings.voice !== false ? 'g' : 'w'}" id="t-voice">${s.settings.voice !== false ? 'Вкл' : 'Выкл'}</button></div>
        <div class="toggle"><span>Музыка</span><button class="btn sm ${s.settings.music ? 'g' : 'w'}" id="t-mus">${s.settings.music ? 'Вкл' : 'Выкл'}</button></div>
        <div class="bt"><button class="btn" id="t-name">Переименовать</button><button class="btn" id="t-help">Как играть</button></div>
      </div>
      <div class="set-sec">
        <div class="set-h">Сейв и данные</div>
        <p style="font-size:${U(6.2)};opacity:.78;margin:0 0 ${U(1.2)}">Перенос прогресса на другое устройство:</p>
        <div class="bt" style="margin-top:0"><button class="btn g" id="t-exp">Сохранить / передать</button><button class="btn" id="t-imp">Загрузить прогресс</button></div>
        <div class="backup-meta">${esc(fmtBackupMeta(s))}</div>
        <div class="bt"><button class="btn r" id="t-reset">Сброс</button></div>
        ${window.ABI_TEST ? '<div class="bt"><button class="btn g" id="t-again">Начать репетицию заново</button></div>' : ''}
        ${GAME.storageOK ? '' : `<p class="err-tx" style="font-size:${U(6.2)};margin:${U(1.4)} 0 0">Сохранение недоступно в этом окне — прогресс пропадёт после закрытия.</p>`}
      </div>
      <div class="set-sec">
        <div class="set-h">Об игре</div>
        <div class="bt" style="margin-top:0"><button class="btn g" id="t-update">${im(I('star'))}${typeof window !== 'undefined' && window.__pwaUpdateReady ? 'Обновить приложение (есть обнова!)' : 'Обновить приложение'}</button><button class="btn" id="t-clearcache">Очистить кэш</button></div>
        ${plat().ios ? `<p style="font-size:${U(6)};opacity:.78;margin:${U(1.5)} 0 0">${plat().web && !plat().standalone ? 'Чтобы сохранение не стёрлось: «Поделиться» → «На экран „Домой“». ' : ''}Нет звука — выключи режим «Без звука».</p>` : ''}
        <div class="set-ver">Версия /*APP_VER*/ · Озвучка G39 Paced (Qwen3-TTS, 705 фраз), Космо-Абибян, мини-игры, сушилка и балкон</div>
        <details class="upd-notes">
          <summary>Что нового (v151)</summary>
          <ul>
            <li><b>v151:</b> полностью переделана походка Абибяна — плавный 8-кадровый шаг в 3/4, естественные махи руками и спокойный ритм.</li>
            <li><b>v150:</b> пиксельные монетки без эмодзи, много новых фраз про Чепса и банан, улучшенная ходьба и анимации персонажей.</li>
            <li><b>v149:</b> Игра дня (+12 ${im(I('coin'))}), падающая звезда на балконе, быстрый mute (зажать ${im(I('gear'))}), перемирие с Чепсом в HUD, реакции друзей и дата бэкапа.</li>
            <li><b>v148:</b> Оптимизация 60 FPS, доработка ночного освещения и механик Чепса, полировка жизненного цикла PWA.</li>
            <li><b>v147:</b> Большое обновление Чепса (рейды, перемирие, досье), баланс мини-игр и обновлённые спрайты.</li>
          </ul>
        </details>
      </div>
      <button class="btn w" data-close>Закрыть</button>`, { dismiss: true });
    const tg = (id, key) => { const b = $('#' + id, w); b.onclick = () => { const v = (s.settings[key] = !s.settings[key]); AUDIO.set(key, v); AUDIO.play('click'); GAME.save(true); b.className = 'btn sm ' + (v ? 'g' : 'w'); b.textContent = v ? 'Вкл' : 'Выкл'; refresh(); }; };
    tg('t-sfx', 'sfx'); tg('t-voice', 'voice'); tg('t-mus', 'music');
    $('#t-name', w).onclick = () => { click(); closeModal(w); askName(); };
    $('#t-help', w).onclick = () => { click(); closeModal(w); help(); };
    const upBtn = $('#t-update', w);
    if (upBtn) upBtn.onclick = () => {
      click();
      if (navigator.onLine === false) { toast('Нет интернета — обновление сейчас недоступно'); return; }
      toast('Обновляем…');
      if (typeof window !== 'undefined' && typeof window.__pwaApplyUpdate === 'function') {
        window.__pwaApplyUpdate();
      } else {
        window.location.href = window.location.pathname + '?_t=' + Date.now();
      }
    };
    const ccBtn = $('#t-clearcache', w);
    if (ccBtn) ccBtn.onclick = () => {
      click();
      if (navigator.onLine === false) { toast('Нет интернета — очистка кэша сейчас недоступна'); return; }
      toast('Очищаем кэш…');
      if (typeof window !== 'undefined' && typeof window.__pwaClearCache === 'function') window.__pwaClearCache();
      else window.location.href = window.location.pathname + '?_t=' + Date.now();
    };
    $('#t-exp', w).onclick = () => { click(); closeModal(w); exportSave(); };
    $('#t-imp', w).onclick = () => { click(); closeModal(w); importSave(); };
    const ag = $('#t-again', w); if (ag) ag.onclick = () => { click(); GAME.reset(); location.reload(); }; // Round 23: the test build — the gift box and her party again (its own save)
    $('#t-reset', w).onclick = () => { click(); closeModal(w); const c = modal(`<h2>Начать заново?</h2><p>Весь прогресс, монеты и покупки будут удалены.</p><div class="bt"><button class="btn r" id="r-yes">Да, сбросить</button><button class="btn w" data-close>Отмена</button></div>`, { dismiss: true }); $('#r-yes', c).onclick = () => { GAME.reset(); location.reload(); }; };
  }
  function exportSave() {
    const w = modal(`<h2>Перенос сохранения</h2>
      <p>Удобнее всего отправить файл (через AirDrop, Telegram или «Файлы») — так ничего не обрежется. Фотоальбом в файл не входит.</p>
      <div class="bt" style="flex-direction:column;gap:${U(2)}">
        <button class="btn g" id="ex-file-share" disabled>${im(I('phone'))}Отправить файл…</button>
        <button class="btn" id="ex-file-dl" disabled>${im(I('tasks'))}Скачать файл (.txt)</button>
      </div>
      <details style="margin-top:${U(2)};text-align:left">
        <summary style="font-size:${U(6.5)};opacity:.8;cursor:pointer" id="ex-sum">Или скопировать короткий код…</summary>
        <textarea id="ex-code" readonly spellcheck="false" style="margin-top:${U(1.5)};height:${U(22)}">Готовим код…</textarea>
        <div class="bt"><button class="btn" id="ex-copy" disabled>Скопировать код</button></div>
      </details>
      <div class="bt" style="margin-top:${U(2)}"><button class="btn w" data-close>Закрыть</button></div>`, { dismiss: true });
    const ta = $('#ex-code', w), bShare = $('#ex-file-share', w), bDl = $('#ex-file-dl', w), bCopy = $('#ex-copy', w), sum = $('#ex-sum', w);
    const dlFile = (code, name) => {
      try {
        const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
        if (GAME.markBackup) GAME.markBackup();
        toast(plat().ios ? 'Файл открыт — сохрани его через «Поделиться» → «Файлы»' : 'Файл сохранён!');
      } catch (e) { toast('Нажми «Отправить файл» или скопируй код'); }
    };
    const copyTxt = (code) => {
      const fb = () => { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (ok && GAME.markBackup) GAME.markBackup(); toast(ok ? 'Код скопирован!' : 'Выдели код и скопируй вручную'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(() => { if (GAME.markBackup) GAME.markBackup(); toast('Код скопирован!'); }, fb); else fb();
    };
    (GAME.exportFileAsync ? GAME.exportFileAsync() : Promise.resolve({ code: GAME.exportCode(), name: 'abibyan-save.txt', file: null })).then(({ code, name, file }) => {
      if (!w.isConnected) return;
      ta.value = code;
      if (sum) sum.textContent = `Или короткий код (${code.length} симв.)…`;
      const canFileShare = !!(file && typeof navigator !== 'undefined' && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] })));
      bShare.disabled = false; bDl.disabled = false; bCopy.disabled = false;
      bShare.innerHTML = im(I('phone')) + (canFileShare ? 'Отправить файл (AirDrop / Telegram)' : 'Поделиться кодом');
      bShare.onclick = () => {
        click();
        if (canFileShare) {
          if (GAME.markBackup) GAME.markBackup();
          navigator.share({ files: [file], title: 'Сохранение «Мой Абибян»' }).catch((err) => {
            if (err && err.name === 'AbortError') return;
            dlFile(code, name);
          });
        } else if (typeof navigator !== 'undefined' && navigator.share) {
          if (GAME.markBackup) GAME.markBackup();
          navigator.share({ title: 'Сохранение «Мой Абибян»', text: code }).catch(() => {});
        } else {
          dlFile(code, name);
        }
      };
      bDl.onclick = () => { click(); dlFile(code, name); };
      bCopy.onclick = () => { click(); copyTxt(code); };
    });
  }
  function importSave() {
    const w = modal(`<h2>Загрузить прогресс</h2>
      <p>Выбери файл сохранения (.txt) или вставь код. Текущий прогресс на этом устройстве заменится.</p>
      <input type="file" id="im-file" accept=".txt,.json,.abibyan,text/plain,application/json" style="display:none">
      <div class="bt" style="margin-bottom:${U(2)}"><button class="btn g" id="im-pick" style="width:100%">${im(I('tasks'))}Выбрать файл сохранения</button></div>
      <textarea id="im-code" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Или вставь код: ABIBYAN2:… или ABIBYAN1:…" style="height:${U(22)}"></textarea>
      <p id="im-err" class="err-tx" style="font-size:${U(6.5)};display:none">Файл или код не подошёл — проверь, что он выбран целиком.</p>
      <div class="bt"><button class="btn" id="im-paste">${im(I('tasks'))}Вставить</button><button class="btn g" id="im-ok">Загрузить код</button><button class="btn w" data-close>Отмена</button></div>`, { dismiss: true });
    const errEl = $('#im-err', w), inpFile = $('#im-file', w), ta = $('#im-code', w);
    const applyRaw = async (raw) => {
      errEl.style.display = 'none';
      const ok = GAME.importCodeAsync ? await GAME.importCodeAsync(raw) : GAME.importCode(raw);
      if (ok) { closeModal(w); toast('Прогресс загружен!'); setTimeout(() => location.reload(), 700); }
      else errEl.style.display = '';
    };
    $('#im-pick', w).onclick = () => { click(); inpFile.value = ''; inpFile.click(); };
    inpFile.onchange = () => {
      const f = inpFile.files && inpFile.files[0]; if (!f) return;
      if (f.text) f.text().then(applyRaw).catch(() => { errEl.style.display = ''; });
      else { const r = new FileReader(); r.onload = () => applyRaw(r.result); r.onerror = () => { errEl.style.display = ''; }; r.readAsText(f); }
    };
    const pasteBtn = $('#im-paste', w);
    if (pasteBtn) pasteBtn.onclick = () => {
      click();
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then((t) => {
          if (t) { ta.value = t; toast('Вставлено!'); }
          else { toast(plat().ios ? 'Удержи поле ниже → «Вставить»' : 'Нажми и удержи поле ниже → «Вставить»'); ta.focus(); }
        }, () => { toast(plat().ios ? 'Удержи поле ниже → «Вставить»' : 'Нажми и удержи поле ниже → «Вставить»'); ta.focus(); });
      } else { toast(plat().ios ? 'Удержи поле ниже → «Вставить»' : 'Нажми и удержи поле ниже → «Вставить»'); ta.focus(); }
    };
    $('#im-ok', w).onclick = () => { click(); applyRaw(ta.value); };
  }
  function openProfile() {
    const s = S(); const st = GAME.form(); const days = Math.max(1, Math.ceil((Date.now() - s.created) / 86400e3));
    const achs = DATA.achList ? DATA.achList(s) : DATA.ACH;
    const achMap = (s && s.ach) || {};
    const done = achs.filter((a) => achMap[a.id]).length;
    const hero = HOME.portrait();
    const bon = GAME.bonuses ? GAME.bonuses() : { vals: {}, caps: {}, activeSets: [] };
    const rows = [];
    for (const k of DATA.BONUS_ORDER || []) {
      if (k === 'consoleEase') {
        const tv = bon.vals.totalConsoleEase || 0;
        if (tv > (bon.vals.gameEase || 0)) {
          const cap = (bon.caps && bon.caps.consoleEase) || 0.22;
          rows.push(`<span>${esc(DATA.BONUS_META[k].name)}</span><b>−${Math.round(tv * 100)}%${tv >= cap - 1e-4 ? ' (макс)' : ''}</b>`);
        }
        continue;
      }
      const v = bon.vals[k] || 0;
      if (v <= 0) continue;
      const cap = (bon.caps && bon.caps[k]) || 1;
      const sign = (k === 'gameEnergy' || k === 'gameEase' || k === 'clothDirt' || k === 'moodSlow' || k === 'heistCalm') ? '−' : '+';
      rows.push(`<span>${esc(DATA.BONUS_META[k].name)}</span><b>${sign}${Math.round(v * 100)}%${v >= cap - 1e-4 ? ' (макс)' : ''}</b>`);
    }
    const setsHtml = bon.activeSets && bon.activeSets.length
      ? `<div class="bset-list">${bon.activeSets.map((x) => `<span class="bset-pill">★ ${esc(x.name)} (${x.worn}/${x.total})</span>`).join('')}</div>`
      : '';
    const dirtyWarn = bon.dirtyWorn && bon.dirtyWorn.length
      ? `<div class="bdirty-warn">Грязная одежда (${bon.dirtyWorn.length}) не даёт статы до стирки!</div>`
      : '';
    const bHtml = `<details class="bonus-sum notch" id="p-bonuses" open>
      <summary><span>Мои бонусы</span><b>${rows.length ? rows.length + ' активн.' : 'пока нет'}</b></summary>
      <div class="bonus-body">${dirtyWarn}${setsHtml}${rows.length ? `<div class="kv bkv">${rows.join('')}</div>` : '<p class="bonus-empty">Покупай технику, декор и одежду в Магазине и Гардеробе — каждый предмет даёт свой бонус!</p>'}</div>
    </details>`;
    const stats = [
      ['Возраст', GAME.ageDef().name], ['Дней заботы', s.grow.days],
      ['Форма', st.name], ['Вес', s.kg.toFixed(1).replace('.', ',') + ' кг'],
      ['Уровень', s.lvl], ['Дней вместе', days],
      ['Монет всего', s.totalCoins], ['Покормлен', s.stats.fed],
      ['Уровней игр', s.stats.levels], ['Достижения', done + '/' + achs.length],
      ['Стрик входов', s.daily.streak + ' дн.'],
    ];
    const showCheeps = !!(s.cheeps && s.cheeps.met > 0);
    const tl = (typeof CHEEPS !== 'undefined' && CHEEPS.truceLeft) ? CHEEPS.truceLeft() : 0;
    const truceMs = tl > 0 ? ((s.cheeps && s.cheeps.truceUntil > Date.now()) ? (s.cheeps.truceUntil - Date.now()) : (tl > 600 ? tl : tl * 1000)) : 0;
    const truceMin = truceMs > 0 ? Math.max(1, Math.ceil(truceMs / 60000)) : 0;
    const w = modal(`<h2>${esc(s.name)}</h2><img class="px hero" src="${hero}" alt=""><div class="pkv">${stats.map(([k, v]) => `<div class="pkv-it"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
      ${bHtml}
      <p style="font-size:${U(6.2)};opacity:.75">${skufNote()}</p><div class="bt"><button class="btn g" id="p-album">Альбом</button>${showCheeps ? `<button class="btn w" id="p-cheeps">Чепс${truceMin > 0 ? ` (${truceMin} мин)` : ''}</button>` : ''}<button class="btn" data-close>Ок</button></div>`, { dismiss: true });
    $('#p-album', w).onclick = () => { click(); closeModal(w); openAlbum(); };
    const chBtn = $('#p-cheeps', w);
    if (chBtn) chBtn.onclick = () => { click(); closeModal(w); if (typeof CHEEPS !== 'undefined' && CHEEPS.openDossier) CHEEPS.openDossier(); };
  }
  // Round 6: a skuf at any age — the profile says the weight for his current size and how much is left
  function skufNote() { const s = S(), need = GAME.skufKg(), kg = (v) => v.toFixed(1).replace('.', ',') + ' кг';
    return GAME.isSkuf() ? `Настоящий скуф! (от ${kg(need)}) Салат, диет-чай и качалка — помогают похудеть.` : `Скуф — с ${kg(need)}: ещё ${kg(Math.max(0.1, need - s.kg))}. Салат, диет-чай и качалка — помогают похудеть.`; }
  function askName(first) {
    const s = S(); const w = modal(`${first ? `<img class="px hero" src="${HOME.portrait()}" alt="">` : ''}<h2>${first ? 'Привет! Это твоя обезьянка' : 'Новое имя'}</h2><p>Как его зовут?</p><input type="text" id="nm" maxlength="14" value="${esc(s.name)}" autocomplete="off"><button class="btn g" id="nm-ok">Готово</button>`);
    const inp = $('#nm', w); try { inp.focus(); inp.select(); } catch (e) { } setTimeout(() => { try { if (document.activeElement !== inp) { inp.focus(); inp.select(); } } catch (e) { } }, 50);
    const ok = () => { const v = inp.value.trim().slice(0, 14); s.name = v || 'Абибян'; s.named = true; GAME.save(true); closeModal(w); refresh(); AUDIO.init(); AUDIO.play('happy'); if (first) { HOME.say(`Ура! Я ${s.name}!`, 'happy'); setTimeout(() => APP.afterIntro(), 1500); } };
    $('#nm-ok', w).onclick = ok; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  }
  function help() {
    modal(`<h2>Как играть</h2><div class="kv" id="help" style="grid-template-columns:auto 1fr">${DATA.HELP.map(([a, b]) => `<b style="text-align:left">${a}</b><span>${b}</span>`).join('')}</div>
      <p style="font-size:${U(7)}">Пузо растёт от еды. Откорми — и станет настоящим скуфом в любом возрасте (сколько кг нужно — в профиле).</p><button class="btn" data-close>Понятно</button>`, { dismiss: true });
  }
  function daily(r) {
    modal(`<h2>Ежедневный подарок</h2><img class="px hero" src="${I('gift')}" alt=""><p>День ${r.streak} подряд!</p><div class="big">${im(I('coin'))}+${r.coins}</div>${r.food ? `<p>И бонус: ${DATA.FOODS[r.food].name} ${im(F(r.food))}</p>` : '<p>С 3-го дня подряд — ещё и вкусняшка.</p>'}<button class="btn g" data-close>Забрать</button>`);
    modalStack[modalStack.length - 1].querySelectorAll('p img').forEach((i) => { i.style.width = U(12); i.style.height = U(12); i.style.verticalAlign = 'middle'; });
  }
  // ---- game HUD ----
  function gameHud(on, o = {}) {
    const oh = $('#ghint'); if (oh) oh.remove(); gtip(null);
    ghud.classList.toggle('hidden', !on); root.classList.toggle('ingame', !!on); homeVisible(!on);
    if (!on) { ghud.innerHTML = ''; gHudR = null; return; }
    ghud.innerHTML = `<button class="ibtn notch" id="g-pause" aria-label="Пауза">${im(ARR.pause)}</button><div class="pill notch" id="g-lvl">Ур. 1</div><div class="prog notch"><i id="g-prog"></i></div><div class="hearts" id="g-hearts"></div><div class="pill notch" id="g-coins">${im(I('coin'))}<span>0</span></div>`;
    if (o.duel) ghud.innerHTML = `<button class="ibtn notch" id="g-pause" aria-label="Пауза">${im(ARR.pause)}</button><div class="duel"><div class="pill notch me"><span class="nm">${esc(o.duel.a)}</span><b id="g-me">0</b></div><span class="vs">:</span><div class="pill notch fr"><b id="g-fr">0</b><span class="nm">${esc(o.duel.f)}</span></div></div>`;
    gHudR = { me: $('#g-me', ghud), fr: $('#g-fr', ghud), lvl: $('#g-lvl', ghud), prog: $('#g-prog', ghud), coinsSpan: $('#g-coins span', ghud), hearts: $('#g-hearts', ghud) };
    $('#g-pause', ghud).onclick = () => { click(); MINI.pause(); };
    if (o.hint) { const h = el('div', 'np', esc('Управление: ' + o.hint)); h.id = 'ghint'; root.appendChild(h); }
  }
  function gameHudSet(o) {
    if (!gHudR) return;
    if (o.duel) {
      const a = gHudR.me, b = gHudR.fr;
      if (a && a.textContent !== String(o.duel.me)) { a.textContent = o.duel.me; bump(a); }
      if (b && b.textContent !== String(o.duel.fr)) { b.textContent = o.duel.fr; bump(b); }
      return;
    }
    if (!gHudR.lvl) return;
    if (o.level !== undefined) {
      const lv = gHudR.lvl, nt = 'Ур. ' + o.level;
      if (lv.textContent !== nt) { lv.textContent = nt; restartCls(lv, 'bump'); }
    }
    if (o.prog !== undefined && gHudR.prog) {
      const p = gHudR.prog, sc = (Math.round(Math.max(0, Math.min(1, o.prog)) * 200) / 200).toFixed(4);
      if (p._w !== sc) { p._w = sc; p.style.transform = 'scaleX(' + sc + ')'; }
    }
    if (o.coins !== undefined && gHudR.coinsSpan) {
      const cs = gHudR.coinsSpan, ct = '+' + o.coins;
      if (cs.textContent !== ct) { cs.textContent = ct; if (o.coins > 0) bump(cs); }
    }
    if (o.hearts !== undefined && gHudR.hearts) {
      const h = gHudR.hearts;
      if (h._n !== o.hearts + '/' + o.maxH) { h._n = o.hearts + '/' + o.maxH; let s = ''; for (let i = 0; i < o.maxH; i++) s += `<img class="px" src="${I('heart')}" alt="" style="${i < o.hearts ? '' : 'filter:grayscale(1);opacity:.4'}">`; h.innerHTML = s; }
    }
  }
  function bump(e) { restartCls(e && e.parentNode, 'bump'); }
  function gtip(text) { let e = $('#gtip'); if (!text) { if (e) e.remove(); return; } if (!e) { e = el('div', 'np'); e.id = 'gtip'; view.appendChild(e); } e.innerHTML = `<span class="gt-in">${esc(text)}</span>`; }
  function coinLoss() { const e = (hudR && hudR.coins) || $('#h-coins'); if (e) { restartCls(e, 'loss'); clearTimeout(e._lossT); e._lossT = setTimeout(() => e.classList.remove('loss'), 420); } }
  let heistEl = null, heistActKey = '';
  function setHeistHud(st, handlers) {
    if (!heistEl) heistEl = $('#heist-ui');
    if (!heistEl) return;
    if (!st) {
      heistActKey = '';
      if (!heistEl.classList.contains('hidden')) { heistEl.classList.add('hidden'); heistEl.classList.remove('enter', 'danger'); heistEl.innerHTML = ''; }
      if (bar && typeof APP !== 'undefined' && APP.scene === 'home' && !sheetKind) bar.classList.remove('hidden');
      return;
    }
    if (bar && !bar.classList.contains('hidden')) bar.classList.add('hidden');
    const wasHidden = heistEl.classList.contains('hidden');
    heistEl.classList.remove('hidden');
    if (wasHidden) {
      heistEl.classList.add('enter');
      heistEl.addEventListener('animationend', (e) => { if (e.animationName === 'heistIn') heistEl.classList.remove('enter'); }, { once: true });
    }
    heistEl.classList.toggle('danger', !!st.danger);
    const key = st.target + '|' + (st.mode || '') + '|' + (st.btnMode || '');
    if (heistActKey !== key) {
      heistActKey = key;
      const isAim = st.mode === 'aim';
      heistEl.innerHTML = `
        <div class="hi-head"><span class="hi-title"></span><span class="hi-lvl"></span><span class="hi-time"></span></div>
        <div class="hi-status"></div>
        <div class="hi-meters${isAim ? ' aim' : ''}">
          <div class="hi-pwrap"><div class="hi-bar-lbl"><span class="hi-plbl"></span><span class="hi-pval"></span></div><div class="hi-bar"><i class="hi-pfill"></i></div></div>
          <div class="hi-rwrap">
            <div class="hi-bar-lbl"><span class="hi-rlbl"></span><span class="hi-rval"></span></div>
            <div class="hi-bar ${isAim ? 'aim' : 'risk'}">${isAim ? '<div class="hi-zone"></div><div class="hi-cur"></div>' : '<i class="hi-rfill"></i>'}</div>
          </div>
        </div>
        <button class="btn g hi-btn" id="hi-btn" type="button"></button>`;
      const btn = heistEl.querySelector('#hi-btn');
      if (btn && handlers) {
        const down = (e) => { e.preventDefault(); e.stopPropagation(); if (handlers.down) handlers.down(); };
        const up = (e) => { e.preventDefault(); e.stopPropagation(); if (handlers.up) handlers.up(); };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
        btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });
      }
      heistEl._r = {
        ttl: heistEl.querySelector('.hi-title'), lvl: heistEl.querySelector('.hi-lvl'), tm: heistEl.querySelector('.hi-time'),
        st: heistEl.querySelector('.hi-status'), pFill: heistEl.querySelector('.hi-pfill'), pLbl: heistEl.querySelector('.hi-plbl'),
        pVal: heistEl.querySelector('.hi-pval'), rLbl: heistEl.querySelector('.hi-rlbl'), rVal: heistEl.querySelector('.hi-rval'),
        zone: heistEl.querySelector('.hi-zone'), cur: heistEl.querySelector('.hi-cur'), rFill: heistEl.querySelector('.hi-rfill'), btn,
      };
    }
    const r = heistEl._r || {};
    if (r.ttl && r.ttl.textContent !== st.title) r.ttl.textContent = st.title;
    const lvT = 'Ур. ' + st.lvl; if (r.lvl && r.lvl.textContent !== lvT) r.lvl.textContent = lvT;
    const tmT = Math.max(0, st.timeLeft || 0).toFixed(1) + 'с';
    if (r.tm && r.tm.textContent !== tmT) { r.tm.textContent = tmT; const low = (st.timeLeft || 0) < 3.5; if (r._tmLow !== low) { r._tmLow = low; r.tm.classList.toggle('low', low); } }
    if (r.st) {
      if (r.st.textContent !== st.status) r.st.textContent = st.status;
      const stCls = 'hi-status ' + (st.statusCls || 'ok');
      if (r._stCls !== stCls) { r._stCls = stCls; r.st.className = stCls; }
    }
    if (r.pLbl && r.pLbl.textContent !== (st.progLabel || 'Добыча')) r.pLbl.textContent = st.progLabel || 'Добыча';
    if (r.pVal) { const pv = Math.round((st.prog || 0) * 100) + '%'; if (r.pVal.textContent !== pv) r.pVal.textContent = pv; }
    if (r.pFill) { const pf = 'scaleX(' + Math.max(0, Math.min(1, st.prog || 0)).toFixed(3) + ')'; if (r._pT !== pf) { r._pT = pf; r.pFill.style.transform = pf; } }
    if (r.rLbl && r.rLbl.textContent !== (st.riskLabel || '')) r.rLbl.textContent = st.riskLabel || '';
    if (st.mode === 'aim') {
      if (r.zone && st.zone) {
        const zL = (st.zone[0] * 100).toFixed(1) + '%', zW = ((st.zone[1] - st.zone[0]) * 100).toFixed(1) + '%';
        if (r._zL !== zL) { r._zL = zL; r.zone.style.left = zL; }
        if (r._zW !== zW) { r._zW = zW; r.zone.style.width = zW; }
      }
      if (r.cur) { const cT = `translate3d(${Math.max(0, Math.min(100, (st.cursor || 0) * 100)).toFixed(1)}%,0,0)`; if (r._cL !== cT) { r._cL = cT; r.cur.style.transform = cT; } }
      if (r.rVal) { const rv = (st.triesLeft || 0) + ' поп.'; if (r.rVal.textContent !== rv) r.rVal.textContent = rv; }
    } else {
      if (r.rFill) { const rf = 'scaleX(' + Math.max(0, Math.min(1, st.risk || 0)).toFixed(3) + ')'; if (r._rT !== rf) { r._rT = rf; r.rFill.style.transform = rf; } }
      if (r.rVal) { const rv = Math.round((st.risk || 0) * 100) + '%'; if (r.rVal.textContent !== rv) r.rVal.textContent = rv; }
    }
    if (r.btn) {
      if (r.btn.textContent !== st.btnText) r.btn.textContent = st.btnText;
      const bCls = 'btn hi-btn ' + (st.btnCls || 'g');
      if (r._bCls !== bCls) { r._bCls = bCls; r.btn.className = bCls; }
    }
  }
  let gmsgT = null;
  function gmsg(text, sub) { if (gmsgT) { clearTimeout(gmsgT); gmsgT = null; } const old = $('#gmsg'); if (old) old.remove(); const m = el('div', 'np', `<span class="gm-in">${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`); m.id = 'gmsg'; view.appendChild(m); gmsgT = setTimeout(() => { m.remove(); gmsgT = null; }, 1400); }
  return { plat, onUpdateReady, get gamesDev() { return gamesDev; }, esc, safeImg, reset, init, refresh, coinLoss, setHeistHud, setBar, updateBar, carUpdate, showRoomTitle, homeVisible, toast, float, clearFloats, bubble, bubbleTick, hideBubble, fbubble, fbubbleTick, fhideBubble, cbubble, cbubbleTick, chideBubble, mgBubble, mgHideBubble, resolveBubbles, get mgCheepsText() { return MGC.text; }, get mgAbText() { return MGA.text; }, get cbubbleText() { return CB.text; }, get fbubbleText() { return FB.text; }, get bubbleText() { return MB.text; }, openShop, openWardrobe, openGrow, openCalendar, growUp, openGames, openConsolePicker, openAch, openAlbum, bigPhoto, openSettings, openProfile, closeSheet, rerender, modal, closeModal, closeRoomModals, dismissModal, hasModal, askName, help, daily, gameHud, gameHudSet, gmsg, gtip, im, I, F, U, clothThumb, get sheetOpen() { return !!sheetKind; }, get sheetKind() { return sheetKind; }, get sheetTab() { return sheetTab; } };
})();
