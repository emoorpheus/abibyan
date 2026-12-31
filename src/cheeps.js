'use strict';
// ===== Cheeps (Ч-Е-Е-Е-ПС) — Nemesis Controller (v2) =====
// Handles:
// - 16 multi-room ambush hiding spots across all 5 rooms (telegraph -> popout -> booger/shiv -> smooth eased flee)
// - Multi-target pranks: Abibyan + ALL friends/pillows present in room, with visible booger stain & tap-to-clean
// - Cross-room pursuit (max 3 hops) when player flees without shooing Cheeps
// - Staggered text-only bubble choreography (Cheeps 0.0s -> Abibyan ~0.65s -> 1 friend ~1.55s)
// - Raid light-switch sabotage (32% chance, 1.65s fair tap window, smooth flee on deflection)
// - 4th-wall-breaking paw-meddling minigame sabotage director for ALL 9 solo minigames STRICTLY when level > 5
// - Dossier modal (lore: Chips, Chaps, «Фармленд», stats)
const CHEEPS = (() => {
  const S = () => GAME.S;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
  const easeIn = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * c; };
  const easeOutBack = (u) => {
    const c = Math.max(0, Math.min(1, u));
    const c1 = 1.4, c3 = c1 + 1;
    return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
  };

  // 23 distinct room-native ambush/peek spots across all 5 rooms (with stealth lurk clip metadata)
  const SPOTS = {
    hall: [
      { id: 'wardrobe', label: 'шкаф', peek: [22, 146], pop: [44, 248], dir: 1, lurk: { x: 18, y: 74, dx: 0, dy: 14, clip: [0, 0, 180, 72] } },
      { id: 'hallMirror', label: 'зеркало', peek: [51, 122], pop: [56, 248], dir: 1, lurk: { x: 51, y: 122, dx: 0, dy: 14, clip: [0, 0, 180, 120] } },
      { id: 'frontDoor', label: 'входная дверь', peek: [88, 174], pop: [90, 246], dir: 1, lurk: { x: 90, y: 110, dx: 0, dy: 14, clip: [0, 0, 180, 108] } },
      { id: 'etagere', label: 'этажерка', peek: [142, 186], pop: [130, 248], dir: -1, lurk: { x: 141, y: 186, dx: 14, dy: 0, clip: [0, 0, 141, 320] } },
    ],
    bath: [
      { id: 'showerCabin', label: 'душевая кабинка', peek: [90, 162], pop: [90, 208], dir: 1, inShower: true, lurk: { x: 90, y: 199, dx: 0, dy: 14, clip: [51, 38, 78, 162] } },
      { id: 'toilet', label: 'унитаз', peek: [26, 196], pop: [42, 250], dir: 1, lurk: { x: 20, y: 202, dx: 0, dy: 14, clip: [0, 0, 180, 200] } },
      { id: 'washer', label: 'стиралка', peek: [138, 194], pop: [132, 252], dir: -1, lurk: { x: 166, y: 171, dx: 0, dy: 14, clip: [0, 0, 180, 169] } },
      { id: 'mirror', label: 'зеркало', peek: [154, 84], pop: [132, 252], dir: -1, lurk: { x: 154, y: 84, dx: 0, dy: 14, clip: [0, 0, 180, 82] } },
      { id: 'towelRail', label: 'полотенцесушитель', peek: [17, 78], pop: [44, 252], dir: 1, lurk: { x: 17, y: 78, dx: 0, dy: 14, clip: [0, 0, 180, 76] } },
    ],
    zal: [
      { id: 'commode', label: 'комод', peek: [154, 178], pop: [148, 250], dir: -1, lurk: { x: 127, y: 204, dx: 14, dy: 0, clip: [0, 0, 128, 320] } },
      { id: 'bed', label: 'кровать', peek: [46, 232], pop: [54, 260], dir: 1, lurk: { x: 52, y: 132, dx: 0, dy: 14, clip: [0, 0, 180, 129] } },
      { id: 'bedFoot', label: 'изножье кровати', peek: [96, 204], pop: [108, 256], dir: 1, lurk: { x: 96, y: 204, dx: -14, dy: 0, clip: [94, 0, 86, 320] } },
      { id: 'curtains', label: 'шторы', peek: [72, 148], pop: [90, 244], dir: 1, lurk: { x: 86, y: 144, dx: -14, dy: 0, clip: [84, 0, 96, 320] } },
      { id: 'tv', label: 'телевизор', peek: [136, 126], pop: [134, 246], dir: -1, lurk: { x: 153, y: 112, dx: 0, dy: 14, clip: [0, 0, 180, 108] } },
    ],
    kitchen: [
      { id: 'fridge', label: 'холодильник', peek: [138, 152], pop: [126, 248], dir: -1, lurk: { x: 138, y: 124, dx: 14, dy: 0, clip: [0, 0, 138, 320] } },
      { id: 'cabinet', label: 'шкафчик', peek: [102, 92], pop: [102, 244], dir: 1, lurk: { x: 96, y: 71, dx: 0, dy: 14, clip: [0, 0, 180, 68] } },
      { id: 'cabLeft', label: 'полка', peek: [66, 92], pop: [78, 246], dir: -1, lurk: { x: 67, y: 92, dx: 14, dy: 0, clip: [0, 0, 68, 320] } },
      { id: 'sofa', label: 'диван', peek: [48, 182], pop: [58, 252], dir: 1, lurk: { x: 52, y: 183, dx: 0, dy: 14, clip: [0, 0, 180, 180] } },
      { id: 'table', label: 'стол', peek: [112, 224], pop: [104, 254], dir: -1, lurk: { x: 113, y: 224, dx: 14, dy: 0, clip: [0, 0, 114, 320] } },
    ],
    balcony: [
      { id: 'planter', label: 'кашпо', peek: [34, 224], pop: [96, 286], dir: 1, lurk: { x: 64, y: 247, dx: 0, dy: 14, clip: [0, 0, 180, 244] } },
      { id: 'planterSide', label: 'борт кашпо', peek: [80, 260], pop: [100, 286], dir: 1, lurk: { x: 80, y: 260, dx: -14, dy: 0, clip: [78, 0, 102, 320] } },
      { id: 'desk', label: 'стол', peek: [136, 224], pop: [110, 288], dir: -1, lurk: { x: 131, y: 206, dx: 14, dy: 0, clip: [0, 0, 132, 320] } },
      { id: 'tulle', label: 'тюль', peek: [152, 118], pop: [104, 284], dir: -1, lurk: { x: 123, y: 78, dx: 14, dy: 0, clip: [0, 0, 124, 320] } },
    ],
  };

  const SWITCH_AT = {
    kitchen: [130, 120],
    bath: [158, 126],
    hall: [18, 128],
    zal: [162, 134],
    balcony: [92, 156],
  };

  const ROOM_PRANK = {
    hall: 'doorbell',
    kitchen: 'fridgeRaid',
    zal: 'curtainSnap',
    bath: 'bubbleFoam',
    balcony: 'palmShake',
  };
  const FRIEND_BOOGER_MS = 15 * 60e3;
  const LURE_COOLDOWN_MS = 20e3;
  const TRUCE_MS = 5 * 60e3;
  const MUNCH_GIFT_CD_MS = 30 * 60e3;
  const TIMED_PRANK_PH = { doorbell: 1, fridgeRaid: 1, curtainSnap: 1, palmShake: 1 };

  // ---------- Ambush, Stealth Lurking & Pursuit state ----------
  let t = 0, st = null, proj = null, glassBooger = null, foamBubbles = [], foamCoins = 0, timers = [], pursuit = null;
  let abQ = [], frQ = [], frBusyUntil = 0, abLastStartedAt = -99;
  let lastBub = { x: 0, y: 0, until: 0 }, cbShownAt = -99;
  let nextAmbushAt = 42, nextLurkAt = 10;
  const COOLDOWN_MIN = 38, COOLDOWN_MAX = 66;
  const LURK_CD_MIN = 22, LURK_CD_MAX = 42;
  const LURK_SPAWN_WEIGHT = 0.65;
  const later = (d, fn) => timers.push({ at: t + d, fn, room: HOME.room });
  const cState = () => {
    const s = S();
    if (!s.cheeps || typeof s.cheeps !== 'object') {
      s.cheeps = { met: 0, encounters: 0, shooed: 0, boogers: 0, raidsBusted: 0, raidsDeflected: 0, furBooger: 0, clothBooger: 0, friendBoogers: {}, lastAt: 0 };
    }
    const cs = s.cheeps;
    if (!cs.friendBoogers || typeof cs.friendBoogers !== 'object') cs.friendBoogers = {};
    if (typeof cs.shooStreak !== 'number') cs.shooStreak = 0;
    if (typeof cs.bestStreak !== 'number') cs.bestStreak = 0;
    if (typeof cs.coinsRecovered !== 'number') cs.coinsRecovered = 0;
    if (typeof cs.lightsSaved !== 'number') cs.lightsSaved = 0;
    if (typeof cs.glassCleaned !== 'number') cs.glassCleaned = 0;
    if (typeof cs.mgShooed !== 'number') cs.mgShooed = 0;
    if (typeof cs.lureAt !== 'number') cs.lureAt = 0;
    if (typeof cs.lurksFound !== 'number') cs.lurksFound = 0;
    if (typeof cs.cakesSaved !== 'number') cs.cakesSaved = 0;
    if (typeof cs.bribes !== 'number') cs.bribes = 0;
    if (typeof cs.truceUntil !== 'number') cs.truceUntil = 0;
    if (typeof cs.boops !== 'number') cs.boops = 0;
    if (typeof cs.vacShoos !== 'number') cs.vacShoos = 0;
    if (typeof cs.munchGiftAt !== 'number') cs.munchGiftAt = 0;
    return cs;
  };
  function truceLeft() {
    return Math.max(0, (cState().truceUntil || 0) - Date.now());
  }
  function bond() {
    const bribes = cState().bribes || 0;
    if (bribes >= 6) return { label: 'Банановый кореш', level: 3, bribes };
    if (bribes >= 3) return { label: 'Почти приятель', level: 2, bribes };
    if (bribes >= 1) return { label: 'Помнит банан', level: 1, bribes };
    return { label: 'Вредина', level: 0, bribes };
  }
  function isRoomLit(r) {
    if (typeof HOME === 'undefined') return false;
    if (typeof HOME.lightOn === 'function') return !!HOME.lightOn(r);
    if (typeof HOME.lightMode === 'function') return HOME.lightMode(r) !== 'dark';
    return false;
  }
  function recordShooStreak(cs) {
    cs.shooStreak = (cs.shooStreak || 0) + 1;
    if (cs.shooStreak > (cs.bestStreak || 0)) cs.bestStreak = cs.shooStreak;
    if (cs.shooStreak > 0 && cs.shooStreak % 3 === 0) {
      if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(5, 'cheeps_streak');
      if (typeof UI !== 'undefined' && UI.toast) UI.toast(`Охотник на Чепса! ×${cs.shooStreak} (+5)`, UI.I ? UI.I('coin') : undefined);
    }
    if (typeof GAME !== 'undefined' && GAME.checkAch) GAME.checkAch();
  }
  function recordShoo(extraField) {
    const cs = cState();
    cs.shooed = (cs.shooed || 0) + 1;
    if (extraField) cs[extraField] = (cs[extraField] || 0) + 1;
    recordShooStreak(cs);
    GAME.save();
    return cs.shooed;
  }
  const isLurkPh = (ph) => ph === 'lurk' || ph === 'lurkBusted' || ph === 'lurkHide';
  const active = () => !!(st || proj || foamBubbles.length || (raid && (raid.active || raid.fleeing)));
  const inShower = () => !!(st && st.spot && st.spot.inShower && st.room === 'bath' && (st.ph !== 'flee' || st.t < 0.44));
  const showerDoor = () => {
    if (!inShower()) return 0;
    if (isLurkPh(st.ph)) return 0.08;
    if (st.ph === 'telegraph') return 0.18;
    if (st.ph === 'flee') {
      const u = Math.max(0, Math.min(1, (st.t - 0.10) / 0.34));
      return Math.max(0, 1 - ease(u));
    }
    return 1;
  };
  function getCollider() {
    if (!st || st.room !== HOME.room || inShower()) return null;
    if (st.ph === 'popout' || st.ph === 'action' || st.ph === 'lights' || st.ph === 'steal' || TIMED_PRANK_PH[st.ph]) return { x: st.x, y: st.y, rx: 16, ry: 11 };
    return null;
  }
  function mirrorSprite(roomId) {
    if (!st || st.room !== roomId) return null;
    if (st.ph !== 'popout' && st.ph !== 'action' && !(st.ph === 'flee' && st.t < 0.36)) return null;
    const pose = st.ph === 'flee' ? 'scream' : 'flee';
    return {
      e: CHEEPS_ART.sprite({ pose, f: st.f }),
      x: st.x, y: st.y,
      alpha: st.ph === 'flee' ? Math.max(0, Math.min(1, st.alpha)) : 1,
    };
  }
  function validSpotsFor(r) {
    const list = SPOTS[r] || [];
    return list.filter((sp) => {
      if (r === 'zal' && sp.id === 'tv') {
        const rs = typeof ROOMS !== 'undefined' && ROOMS.spots ? ROOMS.spots('zal', S().home.items) : null;
        return !!(rs && rs.tv);
      }
      return true;
    });
  }
  function lurkSpec(room, sp) {
    const base = sp.lurk || { x: sp.peek[0], y: sp.peek[1], dx: 0, dy: 12, clip: null };
    if (room === 'zal' && sp.id === 'tv') {
      const rs = typeof ROOMS !== 'undefined' && ROOMS.spots ? ROOMS.spots('zal', S().home.items) : null;
      if (rs && rs.tv) {
        const tv = rs.tv;
        return { x: Math.round(tv[0] + tv[2] / 2), y: tv[1] + 2, dx: 0, dy: 14, clip: [0, 0, 180, tv[1]] };
      }
    }
    if (room === 'zal' && sp.id === 'commode') {
      const rs = typeof ROOMS !== 'undefined' && ROOMS.spots ? ROOMS.spots('zal', S().home.items) : null;
      if (rs && rs.guitar) {
        const gx = Math.round(rs.guitar[0]) + 1;
        return { x: gx, y: 214, dx: 14, dy: 0, clip: [0, 0, gx, 320] };
      }
    }
    if (room === 'zal' && sp.id === 'curtains') {
      const gv = typeof GAGS !== 'undefined' && GAGS.view ? GAGS.view() : {};
      if ((gv.curtain || 0) >= 0.5) return { x: 66, y: 144, dx: 14, dy: 0, clip: [0, 0, 68, 320] };
    }
    return base;
  }

  function showBubble(txt, x, y, durMs, force) {
    if (!force && t - cbShownAt < 1.2 && t < lastBub.until) return;
    const ms = durMs || 2200;
    lastBub = { x, y, until: t + ms / 1000 };
    cbShownAt = t;
    if (typeof UI !== 'undefined' && UI.cbubble) {
      const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
      const camY = (typeof HOME !== 'undefined' && HOME.camY) ? HOME.camY : 0;
      UI.cbubble(txt, x, y + ty - camY, ms);
    }
  }

  function hideBubble() {
    lastBub.until = 0;
    if (typeof UI !== 'undefined' && UI.chideBubble) UI.chideBubble();
  }

  function cancelDeferredSpeech() {
    abQ.length = 0;
    frQ.length = 0;
    frBusyUntil = 0;
  }

  function clearAll() {
    st = null; proj = null; timers = [];
    foamBubbles = []; foamCoins = 0; glassBooger = null;
    abQ.length = 0; frQ.length = 0; frBusyUntil = 0;
    nextLurkAt = Math.max(nextLurkAt, t + 10);
    hideBubble();
    if (typeof HOME !== 'undefined' && HOME.clearFear) HOME.clearFear();
  }

  function onLeaveHome() {
    pursuit = null;
    raidClear();
    clearAll();
  }

  function cancelPursuit() {
    pursuit = null;
  }

  function onRoomChange(r) {
    abQ.length = 0;
    frQ.length = 0;
    frBusyUntil = 0;
    hideBubble();
    if (st && st.room !== r) {
      const canChase = (st.act === 'booger' || st.act === 'shiv') &&
        st.ph !== 'flee' && !isLurkPh(st.ph) && st.ph !== 'munch' &&
        !TIMED_PRANK_PH[st.ph] && st.ph !== 'lights' && st.ph !== 'steal' && st.ph !== 'glass' &&
        !st.shooed && !st.didThrow &&
        !((cState().truceUntil || 0) > Date.now());
      const prevHops = pursuit ? pursuit.count : 0;
      const actKeep = st.act;
      const manKeep = !!st.manual;
      clearAll();
      if (canChase && prevHops < 3 && !raid) {
        pursuit = { count: prevHops + 1, act: actKeep, delay: 0.55, room: r, manual: manKeep };
      } else {
        pursuit = null;
      }
    } else if (pursuit && pursuit.room !== r) {
      pursuit.room = r;
      pursuit.delay = 0.55;
    } else if (!st && !proj && !raid && !pursuit) {
      if (r === 'hall' && canWhisper() && Math.random() < 0.08) {
        triggerWhisper();
      } else if (t >= nextLurkAt && canAmbush() && Math.random() < 0.52) {
        startLurk(r);
      }
    }
  }

  function allSpots() {
    const out = [];
    for (const r in SPOTS) for (const sp of SPOTS[r]) out.push(Object.assign({ room: r }, sp));
    return out;
  }

  function canAmbush() {
    const s = S();
    if (st || proj || raid || s.sleeping || APP.scene !== 'home') return false;
    if ((s.cheeps && s.cheeps.truceUntil) > Date.now()) return false;
    if (typeof ROUTINE !== 'undefined' && ROUTINE.off) return false;
    if (typeof UI !== 'undefined' && (UI.hasModal() || UI.sheetOpen)) return false;
    if (typeof HOME !== 'undefined' && (HOME.showerOn && HOME.showerOn() || HOME.trip || HOME.fearT > 0 || (HOME.sleepAnim && HOME.sleepAnim()))) return false;
    if (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) return false;
    if (typeof FRIENDS !== 'undefined' && (FRIENDS.hosting && FRIENDS.hosting() || FRIENDS.busy && FRIENDS.busy())) return false;
    return true;
  }

  function canWhisper() {
    const s = S();
    if (st || proj || raid || pursuit || foamBubbles.length || s.sleeping || APP.scene !== 'home') return false;
    if (typeof ROUTINE !== 'undefined' && ROUTINE.off) return false;
    if (typeof UI !== 'undefined' && (UI.hasModal() || UI.sheetOpen)) return false;
    if (typeof HOME !== 'undefined' && ((HOME.showerOn && HOME.showerOn()) || HOME.trip || HOME.fearT > 0 || (HOME.sleepAnim && HOME.sleepAnim()))) return false;
    if (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) return false;
    if (typeof FRIENDS !== 'undefined' && ((FRIENDS.hosting && FRIENDS.hosting()) || (FRIENDS.busy && FRIENDS.busy()) || (FRIENDS.partyOn && FRIENDS.partyOn()) || (FRIENDS.heistActive && FRIENDS.heistActive()))) return false;
    return true;
  }

  function triggerWhisper() {
    if (HOME.room !== 'hall') HOME.goTo('hall', true);
    clearAll();
    pursuit = null;
    const fx = 110, fy = 246;
    st = {
      room: 'hall',
      spot: { id: 'whisper_hall', label: 'прихожая', peek: [44, 248], pop: [fx, fy], dir: 1 },
      ph: 'whisper', t: 0, act: 'whisper',
      x: fx, y: fy, didThrow: false, shooed: false, f: 0,
      target: 'zhuk', isPursuit: false, manual: true, alpha: 1,
    };
    const cs = cState();
    cs.encounters++;
    cs.lastAt = Date.now();
    if (!cs.met) cs.met = 1;
    GAME.save();
    AUDIO.play('pop');
    showBubble(CHEEPS_LINES.scream('whisper'), fx, fy - 44, 3400, true);
    const zhukHere = (typeof FRIENDS !== 'undefined' && FRIENDS._F && FRIENDS._F.zhuk && FRIENDS._F.zhuk.room === 'hall' && FRIENDS._F.zhuk.mode !== 'leave');
    if (zhukHere && typeof FRIENDS.quip === 'function') {
      const zLine = pick([
        'Жу-жу… тише, я только ключи сторожу!',
        'Псс… барашки? Не видел, чес-слово!',
        'Тсс! Тут только пылесос и роутер!',
      ]);
      later(1.2, () => {
        if (st && st.ph === 'whisper' && st.room === 'hall' && HOME.room === 'hall') {
          try { FRIENDS.quip('zhuk', zLine, 'idle', { keepMonkey: true, dur: 2500 }); } catch (_) {}
        }
      });
    }
    nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
    nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
    return true;
  }

  function startLurk(room, spotId) {
    const r = room || HOME.room;
    const list = validSpotsFor(r);
    if (!list.length) return false;
    const sp = spotId ? list.find((s) => s.id === spotId) : pick(list);
    if (!sp) return false;
    const ls = lurkSpec(r, sp);
    st = {
      room: r, spot: sp, ph: 'lurk', t: 0, act: Math.random() < 0.58 ? 'booger' : 'shiv',
      x: ls.x + ls.dx, y: ls.y + ls.dy,
      lurk: ls, lurkDur: rnd(4.5, 7.0), lurkRise: 0,
      blinkT: rnd(1.5, 3.0), blinkLeft: 0,
      earT: rnd(1.4, 2.8), earTwitch: 0, earLeft: 0,
      dartT: rnd(1.2, 2.3), dartDir: 0,
      didThrow: false, shooed: false, f: 0,
      target: 'abibyan', isPursuit: false,
      manual: !!spotId, alpha: 1,
    };
    nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
    return true;
  }

  function beginFlee(shooed) {
    if (!st || st.ph === 'flee') return;
    st.ph = 'flee';
    st.t = 0;
    st.shooed = !!shooed;
    st.fx0 = st.x;
    st.fy0 = st.y;
    st.tx = st.spot.peek[0];
    st.ty = st.spot.peek[1];
    st.fleeDur = 0.56;
    st.alpha = 1;
  }

  function friendHasBooger(id) {
    const fb = cState().friendBoogers;
    const ts = fb && fb[id];
    if (!ts) return false;
    if (Date.now() - ts > FRIEND_BOOGER_MS) {
      delete fb[id];
      return false;
    }
    return true;
  }

  function cleanFriendBooger(id) {
    if (!friendHasBooger(id)) return false;
    const cs = cState();
    delete cs.friendBoogers[id];
    GAME.save();
    AUDIO.play('scrub');
    AUDIO.play('pop');
    const tg = (typeof FRIENDS !== 'undefined' && FRIENDS.targetsInRoom)
      ? FRIENDS.targetsInRoom(HOME.room).find((q) => q.id === id)
      : null;
    if (tg && typeof HOME !== 'undefined' && HOME.fx) {
      for (let i = 0; i < 6; i++) {
        HOME.fx.spawn(i % 2 ? 'spark' : 'crumb', tg.x + rnd(-8, 8), tg.y + rnd(-6, 6), {
          c: i % 2 ? '#fff4a8' : '#7cd82a', sz: 2, vx: rnd(-24, 24), vy: rnd(-28, -4), g: 140, life: 0.45,
        });
      }
    }
    const ln = CHEEPS_LINES.friendLine(id, 'cleaned');
    if (ln && typeof FRIENDS !== 'undefined' && FRIENDS.quip) {
      FRIENDS.quip(id, ln.text, ln.mood, { keepMonkey: true, dur: 2700 });
    }
    return true;
  }

  function isDeferredBlocked(room, allowBusy) {
    if (APP.scene !== 'home' || HOME.room !== room) return true;
    if (S().sleeping || (HOME.sleepAnim && HOME.sleepAnim())) return true;
    if (typeof UI !== 'undefined' && (UI.hasModal() || UI.sheetOpen)) return true;
    if (typeof HOME !== 'undefined' && HOME.showerOn && HOME.showerOn()) return true;
    if (!allowBusy && typeof FRIENDS !== 'undefined' && ((FRIENDS.busy && FRIENDS.busy()) || (FRIENDS.heistActive && FRIENDS.heistActive()) || (FRIENDS.partyOn && FRIENDS.partyOn()))) return true;
    if (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) return true;
    return false;
  }

  function enqueueAbibyan(kind, opts) {
    const o = opts || {};
    const line = o.line || (typeof CHEEPS_LINES !== 'undefined' && CHEEPS_LINES.abibyanLine ? CHEEPS_LINES.abibyanLine(kind) : null);
    if (!line) return false;
    const rm = o.room || HOME.room;
    const minDelay = o.minDelay !== undefined ? o.minDelay : 0.45;
    const dur = o.dur !== undefined ? o.dur : 2700;
    const beat = o.beat !== undefined ? o.beat : rnd(0.32, 0.44);
    const onFire = o.onFire || null;
    const immediateIfIdle = !!o.immediateIfIdle;
    const allowBusy = !!o.allowBusy;
    const rep = o.replaceUnstartedKinds;
    if (rep && rep.length) {
      abQ = abQ.filter((item) => !rep.includes(item.kind));
    }
    if (abQ.length && abQ[abQ.length - 1].kind === kind) return false;
    const spk = !!(typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking());
    if (immediateIfIdle && !abQ.length && !spk && !isDeferredBlocked(rm, allowBusy) && minDelay <= 0) {
      if (onFire) onFire();
      if (typeof HOME !== 'undefined' && HOME.say) HOME.say(line.text, line.mood, { dur, face: true });
      abLastStartedAt = t;
      return true;
    }
    if (abQ.length >= 4) abQ.shift();
    abQ.push({
      kind, line, room: rm, cx: o.cx, cy: o.cy,
      minAt: t + minDelay,
      beat,
      beatLeft: -1,
      sawSpeaking: false,
      maxWaitAt: t + 18,
      dur,
      onFire,
      allowBusy,
    });
    return true;
  }

  function enqueueFriend(who, line, opts) {
    if (!who || !line) return false;
    const o = opts || {};
    const rm = o.room || HOME.room;
    const minDelay = o.minDelay !== undefined ? o.minDelay : 0.95;
    const dur = o.dur !== undefined ? o.dur : 2700;
    const gap = o.gap !== undefined ? o.gap : 0.40;
    const onFire = o.onFire || null;
    const kind = o.kind || '';
    const rep = o.replaceUnstartedKinds;
    if (rep && rep.length) {
      frQ = frQ.filter((item) => !rep.includes(item.kind));
    }
    if (frQ.length >= 4) frQ.shift();
    frQ.push({
      who, kind, line, room: rm,
      minAt: t + minDelay,
      dur, gap,
      maxWaitAt: t + 18,
      onFire,
    });
    return true;
  }

  function tickSpeechQueues(dt) {
    while (abQ.length) {
      const head = abQ[0];
      if (isDeferredBlocked(head.room, head.allowBusy) || t >= head.maxWaitAt) {
        abQ.shift();
        continue;
      }
      const spk = !!(typeof HOME !== 'undefined' && HOME.speaking && HOME.speaking());
      if (spk) {
        head.sawSpeaking = true;
        head.beatLeft = -1;
        break;
      }
      if (t < head.minAt) break;
      if (head.sawSpeaking) {
        if (head.beatLeft < 0) {
          head.beatLeft = head.beat;
          break;
        }
        head.beatLeft -= dt;
        if (head.beatLeft > 0) break;
      }
      abQ.shift();
      if (head.onFire) head.onFire();
      if (typeof HOME !== 'undefined' && HOME.say && head.line) {
        HOME.say(head.line.text, head.line.mood, { dur: head.dur || 2700, face: true });
      }
      abLastStartedAt = t;
      break;
    }

    while (frQ.length) {
      const head = frQ[0];
      if (APP.scene !== 'home' || HOME.room !== head.room || S().sleeping || t >= head.maxWaitAt) {
        frQ.shift();
        continue;
      }
      if (t < head.minAt || t < frBusyUntil) break;
      if (abLastStartedAt >= 0 && t - abLastStartedAt < 0.65) break;
      frQ.shift();
      if (head.onFire) head.onFire();
      let d = 0;
      if (typeof FRIENDS !== 'undefined' && FRIENDS.quip) {
        d = FRIENDS.quip(head.who, head.line.text, head.line.mood, { keepMonkey: true, dur: head.dur }) || 0;
      }
      frBusyUntil = t + Math.max((head.dur || 2700) / 1000, d || 2.4) + (head.gap || 0.40);
      break;
    }
  }

  function pickFriendResponder(room) {
    if (typeof FRIENDS === 'undefined' || !FRIENDS.targetsInRoom) return null;
    const tgs = FRIENDS.targetsInRoom(room);
    return tgs && tgs.length ? pick(tgs).id : null;
  }

  function staggerReactions(kind, cx, cy, skipFriend, skipAbibyan, opts) {
    const r = HOME.room;
    const replaceUnstarted = opts && opts.replaceUnstarted;
    if (!skipAbibyan) {
      enqueueAbibyan(kind, {
        room: r, cx, cy, minDelay: 0.50, dur: 2700,
        replaceUnstartedKinds: replaceUnstarted,
        onFire: () => { if (HOME.cheepsReact) HOME.cheepsReact(kind, cx, cy); },
      });
    }
    const present = (typeof FRIENDS !== 'undefined' && FRIENDS.reactAll)
      ? FRIENDS.reactAll(r, kind, cx, cy)
      : [];
    const candidates = skipFriend ? present.filter((id) => id !== skipFriend) : present;
    if (candidates && candidates.length) {
      const responder = pick(candidates);
      const frLine = CHEEPS_LINES.friendLine(responder, kind);
      if (frLine) {
        enqueueFriend(responder, frLine, {
          room: r, minDelay: 1.25, dur: 2700, kind,
          replaceUnstartedKinds: replaceUnstarted,
        });
      }
    }
  }

  function trigger(room, spotId, action, targetId, isPursuit) {
    const r = room || HOME.room;
    const list = SPOTS[r];
    if (!list || !list.length) return false;
    if (r !== HOME.room) HOME.goTo(r, true);
    clearAll();
    const sp = spotId ? list.find((s) => s.id === spotId) : pick(list);
    if (!sp) return false;
    const act = (action === 'booger' || action === 'shiv') ? action : (Math.random() < 0.58 ? 'booger' : 'shiv');
    let chosenTarget = targetId || 'abibyan';
    if (!targetId && act === 'booger' && typeof FRIENDS !== 'undefined' && FRIENDS.targetsInRoom) {
      const tgs = FRIENDS.targetsInRoom(r);
      if (tgs && tgs.length && Math.random() < 0.48) {
        chosenTarget = pick(tgs).id;
      }
    }
    st = {
      room: r, spot: sp, ph: isPursuit ? 'popout' : 'telegraph', t: 0, act,
      x: isPursuit ? sp.pop[0] : sp.peek[0], y: isPursuit ? sp.pop[1] : sp.peek[1],
      didThrow: false, shooed: false, f: 0,
      target: chosenTarget, isPursuit: !!isPursuit,
      manual: !isPursuit, alpha: 1,
    };
    const cs = cState();
    cs.encounters++;
    cs.lastAt = Date.now();
    if (!cs.met) cs.met = 1;
    GAME.save();
    if (isPursuit) {
      AUDIO.play('cheeps_scream');
      showBubble(CHEEPS_LINES.scream('pop'), st.x, st.y - 44, 2400, true);
      for (let i = 0; i < 6; i++) {
        HOME.fx.spawn('puff', st.x + rnd(-10, 10), st.y - rnd(8, 28), { vx: rnd(-24, 24), vy: rnd(-22, -4), r0: 1.5, r1: 4, c: '#d8e4b0', life: 0.5, alpha: 0.7 });
      }
      enqueueAbibyan('pursuit', {
        room: r, minDelay: 0.45, dur: 2700,
        onFire: () => { if (HOME.cheepsReact) HOME.cheepsReact('ambush', st ? st.x : 90, st ? st.y : 240); },
      });
    }
    return true;
  }

  function startPopout() {
    if (!st) return;
    st.ph = 'popout'; st.t = 0;
    let popX = st.spot.pop[0], popY = st.spot.pop[1];
    if (!st.spot.inShower && HOME.room === st.room && Math.abs(popX - HOME.mk.x) < 22 && Math.abs(popY - HOME.mk.y) < 14) {
      const push = popX < HOME.mk.x ? -1 : 1;
      popX = Math.max(20, Math.min(160, HOME.mk.x + push * 28));
    }
    st.leapFrom = [st.x, st.y];
    st.leapTo = [popX, popY];
    st.leapT = 0;
    st.leapDur = 0.18;
    st.leapH = 0;
    st.leapLanded = false;
    AUDIO.play('cheeps_scream');
    showBubble(CHEEPS_LINES.scream('pop'), popX, popY - 44, 2400, true);
    for (let i = 0; i < 6; i++) {
      HOME.fx.spawn('puff', popX + rnd(-10, 10), popY - rnd(8, 28), { vx: rnd(-24, 24), vy: rnd(-22, -4), r0: 1.5, r1: 4, c: '#d8e4b0', life: 0.5, alpha: 0.7 });
    }
    staggerReactions('ambush', popX, popY);
  }

  function launchBooger() {
    if (!st || st.didThrow) return;
    st.didThrow = true;
    const sx = st.x + 8, sy = st.y - 26;
    let tx = HOME.mk.x, ty = HOME.mk.y - 34, targetId = 'abibyan';
    if (st.target && st.target !== 'abibyan' && typeof FRIENDS !== 'undefined' && FRIENDS.targetsInRoom) {
      const tg = FRIENDS.targetsInRoom(st.room).find((q) => q.id === st.target);
      if (tg) { tx = tg.x; ty = tg.y; targetId = tg.id; }
    }
    proj = { x0: sx, y0: sy, x1: tx, y1: ty, x: sx, y: sy, t: 0, dur: 0.92, room: st.room, target: targetId };
    showBubble(CHEEPS_LINES.scream('booger'), st.x, st.y - 44, 1800);
    AUDIO.play('whoosh');
  }

  function applyBoogerHit(targetId) {
    const s = S(), cs = cState();
    cs.boogers++;
    const tid = targetId || 'abibyan';
    if (tid !== 'abibyan') {
      cs.friendBoogers[tid] = Date.now();
      AUDIO.play('cheeps_splat');
      AUDIO.play('cheeps_yuck');
      const tg = (typeof FRIENDS !== 'undefined' && FRIENDS.targetsInRoom)
        ? FRIENDS.targetsInRoom(HOME.room).find((q) => q.id === tid)
        : null;
      const fxX = tg ? tg.x : HOME.mk.x, fxY = tg ? tg.y : HOME.mk.y - 30;
      for (let i = 0; i < 8; i++) {
        HOME.fx.spawn('crumb', fxX + rnd(-8, 8), fxY + rnd(-8, 8), { c: i % 2 ? '#7cd82a' : '#4a8f1c', sz: 2, vx: rnd(-30, 30), vy: rnd(-34, 8), g: 170, life: 0.55 });
      }
      GAME.save();
      if (typeof FRIENDS !== 'undefined' && FRIENDS.reactOne) FRIENDS.reactOne(tid, 'boogerHit', st ? st.x : 90, st ? st.y : 240);
      const r = HOME.room;
      const frLine = CHEEPS_LINES.friendLine(tid, 'hitMe');
      if (frLine) enqueueFriend(tid, frLine, { room: r, minDelay: 0.15, dur: 2800, kind: 'hitMe' });
      enqueueAbibyan('friendBoogerHit', { room: r, cx: fxX, cy: fxY, minDelay: 1.15, dur: 2800, replaceUnstartedKinds: ['ambush', 'pursuit'] });
      pursuit = null;
      return;
    }
    const wornIds = Object.values(s.wear || {}).filter((id) => id && s.ownedC && s.ownedC[id]);
    let soiledAny = false;
    if (wornIds.length) {
      for (const cid of wornIds) {
        if (GAME.soilCloth(cid, 38)) soiledAny = true;
      }
      cs.clothBooger = 1;
    } else {
      GAME.stat('clean', -18);
      cs.furBooger = 1;
    }
    AUDIO.play('cheeps_splat');
    AUDIO.play('cheeps_yuck');
    const mx = HOME.mk.x, my = HOME.mk.y - 34;
    for (let i = 0; i < 8; i++) {
      HOME.fx.spawn('crumb', mx + rnd(-8, 8), my + rnd(-8, 8), { c: i % 2 ? '#7cd82a' : '#4a8f1c', sz: 2, vx: rnd(-34, 34), vy: rnd(-38, 10), g: 180, life: 0.55 });
    }
    GAME.save();
    pursuit = null;
    const hitKind = soiledAny ? 'boogerHit' : 'boogerHitNaked';
    if (HOME.cheepsReact) HOME.cheepsReact(hitKind, mx, my);
    enqueueAbibyan(hitKind, { cx: mx, cy: my, minDelay: 0.35, dur: 2800, replaceUnstartedKinds: ['ambush', 'pursuit'] });
    staggerReactions(hitKind, mx, my, null, true, { replaceUnstarted: ['ambush', 'pursuit'] });
  }

  function prankPoolFor(r) {
    const pool = ['steal', 'glass', 'booger', 'shiv'];
    if (SWITCH_AT[r] && typeof HOME !== 'undefined' && HOME.setRoomLight && isRoomLit(r)) pool.push('lights');
    if (ROOM_PRANK[r]) pool.push(ROOM_PRANK[r]);
    return pool;
  }

  function startTimedPrank(r, k, x, y, label, dur, screamKind) {
    clearAll();
    const sp = { id: k + '_' + r, label, peek: [x < 90 ? -18 : 198, y], pop: [x, y], dir: x < 90 ? 1 : -1 };
    st = {
      room: r, spot: sp, ph: k, t: 0, act: k,
      x, y, winT: dur, maxWin: dur,
      didThrow: false, shooed: false, f: 0,
      target: 'abibyan', isPursuit: false, manual: true, alpha: 1, giggleT: 0,
    };
    const cs = cState();
    cs.encounters++; cs.lastAt = Date.now(); if (!cs.met) cs.met = 1;
    GAME.save();
    AUDIO.play('cheeps_scream');
    showBubble(CHEEPS_LINES.scream(screamKind || k), x, y - 40, Math.round(dur * 1000), true);
    const responder = pickFriendResponder(r);
    if (responder) {
      const frPrank = CHEEPS_LINES.friendLine(responder, 'prank');
      if (frPrank) enqueueFriend(responder, frPrank, { room: r, minDelay: 0.9, dur: 2700, kind: 'prank' });
    }
    return true;
  }

  function triggerPrank(kind) {
    const r = HOME.room;
    const canLights = !!(SWITCH_AT[r] && typeof HOME !== 'undefined' && HOME.setRoomLight && isRoomLit(r));
    let k = kind;
    if (!k) k = pick(prankPoolFor(r));
    if (k === 'booger' || k === 'shiv') return trigger(r, null, k);
    if (k === 'doorbell') {
      const ok = startTimedPrank(r, 'doorbell', 88, 246, 'входная дверь', 1.9, 'doorbell');
      if (ok) AUDIO.play('bell');
      return ok;
    }
    if (k === 'fridgeRaid') {
      return startTimedPrank(r, 'fridgeRaid', 126, 248, 'холодильник', 2.1, 'fridgeRaid');
    }
    if (k === 'curtainSnap') {
      return startTimedPrank(r, 'curtainSnap', 90, 244, 'шторы', 1.9, 'curtainSnap');
    }
    if (k === 'palmShake') {
      return startTimedPrank(r, 'palmShake', 96, 286, 'пальма', 2.0, 'palmShake');
    }
    if (k === 'bubbleFoam') {
      clearAll();
      foamBubbles = [];
      foamCoins = 0;
      const count = 4 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        foamBubbles.push({
          room: r,
          x: 28 + Math.round(rnd(0, 124)),
          y: 120 + Math.round(rnd(0, 126)),
          vy: -rnd(8, 15),
          phase: rnd(0, 6.28),
          r: 9 + Math.floor(rnd(0, 3)),
          life: 10,
        });
      }
      const cs = cState();
      cs.encounters++; cs.lastAt = Date.now(); if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('cheeps_scream');
      AUDIO.play('pop');
      showBubble(CHEEPS_LINES.scream('bubbleFoam'), 90, 148, 1800, true);
      const responder = pickFriendResponder(r);
      if (responder) {
        const frPrank = CHEEPS_LINES.friendLine(responder, 'prank');
        if (frPrank) enqueueFriend(responder, frPrank, { room: r, minDelay: 0.9, dur: 2700, kind: 'prank' });
      }
      return true;
    }
    if (k === 'lights') {
      if (!canLights) return triggerPrank('steal');
      clearAll();
      const sw = SWITCH_AT[r];
      const sp = { id: 'switch_' + r, label: 'выключатель', peek: [sw[0], sw[1]], pop: [sw[0], sw[1]], dir: sw[0] < 90 ? 1 : -1 };
      st = {
        room: r, spot: sp, ph: 'lights', t: 0, act: 'lights',
        x: sw[0], y: sw[1], winT: 1.85, maxWin: 1.85,
        didThrow: false, shooed: false, f: 0,
        target: 'abibyan', isPursuit: false, manual: true, alpha: 1, giggleT: 0,
      };
      const cs = cState();
      cs.encounters++; cs.lastAt = Date.now(); if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('cheeps_scream');
      showBubble(CHEEPS_LINES.scream('raid'), st.x, st.y - 34, 1850, true);
      return true;
    }
    if (k === 'steal') {
      clearAll();
      const fromLeft = Math.random() < 0.5;
      const sx = fromLeft ? -16 : 196;
      const ex = fromLeft ? 198 : -18;
      const fy = r === 'balcony' ? 286 : 224;
      const sp = { id: 'dash_' + r, label: 'пол', peek: [ex, fy], pop: [90, fy], dir: fromLeft ? 1 : -1 };
      st = {
        room: r, spot: sp, ph: 'steal', t: 0, act: 'steal',
        x: sx, y: fy, sx, ex, dashDur: 2.6, dashDir: fromLeft ? 1 : -1,
        didThrow: false, shooed: false, f: 0,
        target: 'abibyan', isPursuit: false, manual: true, alpha: 1, sparkAcc: 0,
      };
      const cs = cState();
      cs.encounters++; cs.lastAt = Date.now(); if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('cheeps_scream');
      showBubble(CHEEPS_LINES.scream('pop'), fromLeft ? 34 : 146, fy - 44, 1800, true);
      return true;
    }
    if (k === 'glass') {
      clearAll();
      const gx = 72 + Math.round(rnd(0, 36));
      const gy = (r === 'balcony' ? 210 : 176) + Math.round(rnd(-14, 20));
      const sp = { id: 'glass_' + r, label: 'стекло', peek: [gx < 90 ? -18 : 198, gy + 28], pop: [gx, gy + 28], dir: gx < 90 ? 1 : -1 };
      st = {
        room: r, spot: sp, ph: 'glass', t: 0, act: 'glass',
        x: gx, y: gy + 28, gx, gy, slapped: false,
        didThrow: false, shooed: false, f: 0,
        target: 'abibyan', isPursuit: false, manual: true, alpha: 1,
      };
      const cs = cState();
      cs.encounters++; cs.lastAt = Date.now(); if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('cheeps_scream');
      showBubble(CHEEPS_LINES.scream('booger'), gx, gy - 18, 1700, true);
      return true;
    }
    return false;
  }

  function shoo(deflected) {
    if (!st && !proj && !foamBubbles.length) return false;
    foamBubbles = []; foamCoins = 0;
    const cs = cState();
    cs.shooed++;
    recordShooStreak(cs);
    pursuit = null;
    GAME.save();
    const savedFriend = (deflected && proj && proj.target && proj.target !== 'abibyan') ? proj.target : null;
    if (proj) {
      for (let i = 0; i < 6; i++) {
        HOME.fx.spawn('crumb', proj.x + rnd(-4, 4), proj.y + rnd(-4, 4), { c: '#7cd82a', sz: 2, vx: rnd(-30, 30), vy: rnd(-30, -6), g: 160, life: 0.45 });
      }
      proj = null;
    }
    AUDIO.play('cheeps_flee');
    if (savedFriend) {
      const r = HOME.room;
      const sv = CHEEPS_LINES.friendLine(savedFriend, 'saved');
      if (sv) {
        enqueueFriend(savedFriend, sv, {
          room: r, minDelay: 0.70, dur: 2600, kind: 'saved',
          replaceUnstartedKinds: ['ambush', 'shiv', 'booger'],
          onFire: () => { if (typeof FRIENDS !== 'undefined' && FRIENDS.reactOne) FRIENDS.reactOne(savedFriend, 'saved'); },
        });
      }
    }
    if (st) {
      beginFlee(true);
      showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 44, 1500, true);
      for (let i = 0; i < 5; i++) HOME.fx.spawn('spark', st.x + rnd(-8, 8), st.y - rnd(10, 34), { vy: -18, life: 0.45 });
      staggerReactions('shoo', st.x, st.y, savedFriend, false, { replaceUnstarted: ['ambush', 'shiv', 'pursuit'] });
    } else {
      staggerReactions('shoo', HOME.mk.x, HOME.mk.y - 24, savedFriend, false, { replaceUnstarted: ['ambush', 'shiv', 'pursuit'] });
    }
    if (deflected) AUDIO.play('pop');
    nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
    nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
    return true;
  }

  function tap(x, y) {
    const cs = cState();
    // 0. Check bathroom bubbleFoam prank popping
    if (foamBubbles.length) {
      for (let i = foamBubbles.length - 1; i >= 0; i--) {
        const fb = foamBubbles[i];
        if (fb.room !== HOME.room) continue;
        if (Math.hypot(x - fb.x, y - fb.y) <= fb.r + 12) {
          foamBubbles.splice(i, 1);
          AUDIO.play('pop');
          if (typeof HOME !== 'undefined' && HOME.fx) {
            for (let k = 0; k < 5; k++) HOME.fx.spawn('spark', fb.x + rnd(-6, 6), fb.y + rnd(-6, 6), { c: k % 2 ? '#b8ff5c' : '#e8fff8', vy: -18, life: 0.4 });
          }
          if (foamCoins < 3) {
            foamCoins++;
            if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(1, 'cheeps_foam');
            if (typeof UI !== 'undefined' && UI.toast) UI.toast('Пузырь лопнул! +1', UI.I ? UI.I('coin') : undefined);
          }
          if (!foamBubbles.length) {
            cs.shooed++;
            recordShooStreak(cs);
            GAME.save();
          }
          return true;
        }
      }
    }
    // 1. Check 4th-wall glass booger scrubbing
    if (glassBooger && glassBooger.room === HOME.room) {
      if (Math.hypot(x - glassBooger.x, y - glassBooger.y) <= 22) {
        const gx = glassBooger.x, gy = glassBooger.y;
        glassBooger = null;
        cs.glassCleaned = (cs.glassCleaned || 0) + 1;
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(1, 'cheeps_glass');
        AUDIO.play('scrub');
        AUDIO.play('pop');
        if (typeof HOME !== 'undefined' && HOME.fx) {
          for (let i = 0; i < 7; i++) {
            HOME.fx.spawn(i % 2 ? 'spark' : 'puff', gx + rnd(-10, 10), gy + rnd(-8, 8), {
              c: i % 2 ? '#c4f8ff' : '#e8fff8', sz: 2, r0: 1.5, r1: 3.5, vx: rnd(-26, 26), vy: rnd(-30, -4), life: 0.48,
            });
          }
        }
        if (typeof UI !== 'undefined' && UI.toast) UI.toast('Стекло чистое! +1', UI.I ? UI.I('coin') : undefined);
        GAME.save();
        return true;
      }
    }
    // 2. Check new home pranks: lights sabotage & coin-sack sprint dash
    if (st && st.room === HOME.room && st.ph === 'lights' && st.giggleT <= 0) {
      if (Math.hypot(x - st.x, y - (st.y - 10)) <= 28) {
        cs.lightsSaved = (cs.lightsSaved || 0) + 1;
        cs.shooed++;
        recordShooStreak(cs);
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(2, 'cheeps_lights');
        GAME.save();
        AUDIO.play('cheeps_flee');
        AUDIO.play('pop');
        for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', st.x + rnd(-10, 10), st.y - 10 + rnd(-8, 8), { c: '#ffe866', vy: -20, life: 0.48 });
        if (typeof UI !== 'undefined' && UI.toast) UI.toast('Свет спасён! +2', UI.I ? UI.I('coin') : undefined);
        showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 34, 1400, true);
        enqueueAbibyan('raidDeflected', { room: st.room, minDelay: 0.25, dur: 2500, allowBusy: true });
        beginFlee(true);
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        return true;
      }
    }
    if (st && st.room === HOME.room && st.ph === 'steal') {
      if (Math.hypot(x - st.x, y - (st.y - 20)) <= 30) {
        const amt = 3 + Math.floor(Math.random() * 3);
        cs.coinsRecovered = (cs.coinsRecovered || 0) + amt;
        cs.shooed++;
        recordShooStreak(cs);
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(amt, 'cheeps_steal');
        GAME.save();
        AUDIO.play('cheeps_flee');
        AUDIO.play('pop');
        for (let i = 0; i < 8; i++) HOME.fx.spawn('spark', st.x + rnd(-12, 12), st.y - rnd(10, 32), { c: i % 2 ? '#fff288' : '#e8b830', vy: -24, life: 0.52 });
        if (typeof UI !== 'undefined' && UI.toast) UI.toast(`Поймал Чепса! +${amt}`, UI.I ? UI.I('coin') : undefined);
        showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 44, 1400, true);
        enqueueAbibyan('shoo', { room: st.room, minDelay: 0.25, dur: 2500 });
        beginFlee(true);
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        return true;
      }
    }
    // 2b. Check room-signature timed pranks
    if (st && st.room === HOME.room && TIMED_PRANK_PH[st.ph] && st.giggleT <= 0) {
      if (Math.hypot(x - st.x, y - (st.y - 20)) <= 32) {
        const pk = st.ph;
        cs.shooed++;
        recordShooStreak(cs);
        const rew = pk === 'fridgeRaid' ? 3 : 2;
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(rew, 'cheeps_' + pk);
        AUDIO.play('cheeps_flee');
        AUDIO.play('pop');
        for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', st.x + rnd(-10, 10), st.y - rnd(10, 32), { c: '#ffe866', vy: -20, life: 0.48 });
        let msg = `Поймал Чепса! +${rew}`;
        if (pk === 'palmShake' && S().tree && S().tree.n < (GAME.treeMax ? GAME.treeMax() : 3)) {
          S().tree.t = (S().tree.t || Date.now()) - 15 * 60e3;
          if (typeof GAME !== 'undefined' && GAME.tickTree) GAME.tickTree();
          msg = 'Пальма встряхнута! +2 -15м';
        }
        if (typeof UI !== 'undefined' && UI.toast) UI.toast(msg, UI.I ? UI.I('coin') : undefined);
        showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 44, 1400, true);
        if (pk === 'curtainSnap') {
          const cheerWho = (typeof FRIENDS !== 'undefined' && FRIENDS.quip) ? (Math.random() < 0.5 ? 'carrot' : 'pepper') : null;
          if (cheerWho) {
            try { FRIENDS.quip(cheerWho, 'Ура! Подушки спасены!', 'happy', { keepMonkey: true, dur: 2200 }); } catch (_) {}
          }
          enqueueAbibyan('shoo', { room: st.room, minDelay: 0.25, dur: 2500 });
        } else {
          enqueueAbibyan(pk === 'doorbell' ? 'lurkFound' : 'shoo', { room: st.room, minDelay: 0.25, dur: 2500, allowBusy: true });
        }
        GAME.save();
        beginFlee(true);
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        return true;
      }
    }
    // Check stealth peeking head discovery first
    if (st && st.room === HOME.room && st.ph === 'lurk' && st.lurk) {
      if (Math.hypot(x - st.lurk.x, y - (st.lurk.y - 6)) <= 20) {
        st.ph = 'lurkBusted'; st.t = 0; st.shooed = true;
        st.x = st.lurk.x; st.y = st.lurk.y - 4;
        cs.shooed++;
        cs.lurksFound = (cs.lurksFound || 0) + 1;
        recordShooStreak(cs);
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(1, 'cheeps_lurk');
        GAME.save();
        AUDIO.play('cheeps_scream');
        if (typeof UI !== 'undefined' && UI.toast) UI.toast('Нашёл Чепса! +1', UI.I ? UI.I('coin') : undefined);
        showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 26, 1300, true);
        for (let i = 0; i < 4; i++) HOME.fx.spawn('spark', st.x + rnd(-6, 6), st.y - rnd(4, 14), { vy: -16, life: 0.45 });
        const r = st.room;
        enqueueAbibyan('lurkFound', {
          room: r, minDelay: 0.35, dur: 2700,
          onFire: () => { if (HOME.cheepsReact) HOME.cheepsReact('shoo', HOME.mk.x, HOME.mk.y - 20); },
        });
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
        return true;
      }
    }
    // Check wiping Cheeps booger stain (works both clothed and naked!)
    if ((!st || isLurkPh(st.ph)) && !proj && (cs.furBooger || cs.clothBooger)) {
      const sp = HOME.mk.sp;
      const by = HOME.mk.y + (HOME.mk.jy || 0) + (sp && sp.body ? sp.body.y - 4 : -28);
      if (Math.hypot(x - HOME.mk.x, y - by) < 22) {
        cs.furBooger = 0;
        cs.clothBooger = 0;
        GAME.stat('clean', 8);
        AUDIO.play('scrub');
        for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', HOME.mk.x + rnd(-8, 8), by + rnd(-8, 8), { vy: -14, life: 0.45 });
        if (HOME.onBoogerCleaned) HOME.onBoogerCleaned();
        GAME.save();
        return true;
      }
    }
    if (proj && Math.hypot(x - proj.x, y - proj.y) <= 22) {
      return shoo(true);
    }
    if (st && st.ph === 'munch' && st.room === HOME.room) {
      if (Math.hypot(x - st.x, y - (st.y - 20)) <= 28) {
        AUDIO.play('pop');
        if (typeof HOME !== 'undefined' && HOME.fx) {
          for (let i = 0; i < 5; i++) HOME.fx.spawn(i % 2 ? 'heart' : 'spark', st.x + rnd(-10, 10), st.y - rnd(14, 34), { c: i % 2 ? '#ff9eb5' : '#ffe970', vy: -20, life: 0.55 });
        }
        let gaveGift = false;
        if ((cs.bribes || 0) >= 3 && Date.now() - (cs.munchGiftAt || 0) >= MUNCH_GIFT_CD_MS) {
          cs.munchGiftAt = Date.now();
          gaveGift = true;
          if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(2, 'cheeps_munch_gift');
          if (typeof UI !== 'undefined' && UI.toast) UI.toast('Чепс поделился монеткой! +2', UI.I ? UI.I('coin') : undefined);
          GAME.save();
        }
        showBubble(CHEEPS_LINES.scream(gaveGift ? 'munchGift' : 'munchTap'), st.x, st.y - 46, 1800, true);
        return true;
      }
      return false;
    }
    if (st && st.ph === 'whisper' && st.room === HOME.room) {
      if (Math.hypot(x - st.x, y - (st.y - 20)) <= 28) {
        cs.shooed = (cs.shooed || 0) + 1;
        recordShooStreak(cs);
        if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(2, 'cheeps_whisper');
        GAME.save();
        AUDIO.play('cheeps_flee');
        AUDIO.play('pop');
        if (typeof HOME !== 'undefined' && HOME.fx) {
          for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', st.x + rnd(-10, 10), st.y - rnd(12, 32), { c: '#ffe866', vy: -20, life: 0.48 });
        }
        if (typeof UI !== 'undefined' && UI.toast) UI.toast('Подслушал шёпот Чепса! +2', UI.I ? UI.I('coin') : undefined);
        showBubble('ТСС! СПАЛИЛИ!', st.x, st.y - 44, 1400, true);
        beginFlee(true);
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
        return true;
      }
      return false;
    }
    if (!st || st.ph === 'flee' || st.ph === 'munch' || st.ph === 'whisper' || isLurkPh(st.ph) || st.room !== HOME.room) return false;
    const hitR = st.ph === 'telegraph' ? 20 : 28;
    const cy = st.ph === 'telegraph' ? st.y - 6 : st.y - 22;
    if (Math.hypot(x - st.x, y - cy) <= hitR) {
      return shoo(false);
    }
    return false;
  }

  // ---------- Raid Sabotage ----------
  let raid = null, forceRaid = false;
  function forceNextRaid(on) { forceRaid = !!on; }

  function onRaidStart(target, room) {
    pursuit = null;
    const chance = forceRaid ? 1 : 0.32;
    forceRaid = false;
    const willFire = Math.random() < chance;
    const sw = SWITCH_AT[room] || [64, 132];
    raid = {
      target, room, armed: willFire, active: false, fleeing: false, fleeT: 0,
      resolved: false, deflected: false, busted: false,
      x: sw[0], y: sw[1], winT: 0, maxWin: 1.65,
      triggerProg: rnd(0.24, 0.56), triggerAge: 2.2,
    };
  }

  function raidTick(dt, g) {
    if (!raid) return false;
    if (raid.fleeing) {
      raid.fleeT += dt;
      if (raid.fleeT >= 0.48) raid.fleeing = false;
      return false;
    }
    if (raid.resolved || !raid.armed) return false;
    if (!raid.active) {
      if (g.age >= raid.triggerAge || g.prog >= raid.triggerProg) {
        raid.active = true;
        raid.winT = raid.maxWin;
        AUDIO.play('cheeps_scream');
        showBubble(CHEEPS_LINES.scream('raid'), raid.x, raid.y - 28, 1750, true);
      }
      return false;
    }
    raid.winT -= dt;
    if (raid.winT <= 0) {
      raid.resolved = true;
      raid.busted = true;
      raid.active = false;
      raid.fleeing = true;
      raid.fleeT = 0;
      const cs = cState();
      cs.raidsBusted++;
      if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('switch');
      AUDIO.play('cheeps_scream');
      if (HOME.setRoomLight) HOME.setRoomLight(raid.room, true);
      showBubble(CHEEPS_LINES.scream('flee'), raid.x, raid.y - 28, 2200, true);
      if (HOME.cheepsReact) HOME.cheepsReact('raidBusted', raid.x, raid.y);
      enqueueAbibyan('raidBusted', { room: raid.room, minDelay: 0.45, dur: 2800, allowBusy: true });
      const tgt = raid.target;
      const frL = CHEEPS_LINES.friendLine(tgt, 'raidBusted');
      if (frL) enqueueFriend(tgt, frL, { room: raid.room, minDelay: 1.35, dur: 2800, kind: 'raidBusted' });
      return true;
    }
    return false;
  }

  function raidTap(x, y) {
    if (!raid || !raid.active || raid.resolved) return false;
    if (Math.hypot(x - raid.x, y - (raid.y - 8)) <= 28) {
      raid.resolved = true;
      raid.deflected = true;
      raid.active = false;
      raid.fleeing = true;
      raid.fleeT = 0;
      const cs = cState();
      cs.raidsDeflected++;
      if (!cs.met) cs.met = 1;
      GAME.save();
      AUDIO.play('cheeps_flee');
      showBubble(CHEEPS_LINES.scream('flee'), raid.x, raid.y - 28, 1300, true);
      for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', raid.x + rnd(-10, 10), raid.y - 8 + rnd(-8, 8), { vy: -18, life: 0.45 });
      enqueueAbibyan('raidDeflected', { room: raid.room, minDelay: 0, immediateIfIdle: true, dur: 2500, allowBusy: true });
      const zl = CHEEPS_LINES.friendLine('zhuk', 'raidDeflected');
      if (zl) enqueueFriend('zhuk', zl, { room: raid.room, minDelay: 0.95, dur: 2500, kind: 'raidDeflected' });
      return true;
    }
    return false;
  }

  function raidClear() {
    raid = null;
    hideBubble();
  }

  function bribeBanana() {
    const s = S();
    if (!s.inv || !(s.inv.banana > 0)) return false;
    s.inv.banana--;
    if (!s.inv.banana) delete s.inv.banana;
    if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('inv');
    const cs = cState();
    cs.bribes = (cs.bribes || 0) + 1;
    cs.truceUntil = Date.now() + TRUCE_MS;
    if (!cs.met) cs.met = 1;
    if (typeof GAME !== 'undefined') {
      if (GAME.stat) GAME.stat('fun', 10);
      if (GAME.addCoins) GAME.addCoins(3, 'cheeps_bribe');
      if (GAME.save) GAME.save();
    }
    const r = HOME.room;
    const fx = 90, fy = r === 'balcony' ? 284 : 238;
    clearAll();
    foamBubbles = [];
    st = {
      room: r,
      spot: { id: 'munch_' + r, label: 'банан', peek: [fx, fy + 24], pop: [fx, fy], dir: 1 },
      ph: 'munch', t: 0, act: 'munch',
      x: fx, y: fy, didThrow: false, shooed: false, f: 0,
      target: 'abibyan', isPursuit: false, manual: true, alpha: 1,
    };
    AUDIO.play('pop');
    if (typeof HOME !== 'undefined' && HOME.fx) {
      for (let i = 0; i < 8; i++) HOME.fx.spawn('spark', fx + rnd(-14, 14), fy - rnd(12, 34), { c: i % 2 ? '#ffe970' : '#ff9eb5', vy: -22, life: 0.55 });
    }
    showBubble(CHEEPS_LINES.munchLine(bond().level), fx, fy - 46, 2800, true);
    const abLine = CHEEPS_LINES.bribeAbLine ? CHEEPS_LINES.bribeAbLine() : { text: 'Победа! Никто не продавал твоих братьев!', mood: 'happy', textOnly: false };
    enqueueAbibyan('shoo', {
      room: r, minDelay: 0.35, dur: 2900, allowBusy: true,
      line: abLine,
    });
    const responder = pickFriendResponder(r);
    if (responder) {
      const frBribe = CHEEPS_LINES.friendLine(responder, 'bribe');
      if (frBribe) enqueueFriend(responder, frBribe, { room: r, minDelay: 1.0, dur: 2900, kind: 'bribe' });
    }
    if (typeof UI !== 'undefined' && UI.toast) UI.toast('Перемирие 5 мин! +3', UI.I ? UI.I('coin') : undefined);
    nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
    nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
    return true;
  }

  function onVacuumStart() {
    if (!st || st.room !== 'hall') return false;
    if (st.ph !== 'lurk' && st.ph !== 'telegraph' && st.ph !== 'popout' && st.ph !== 'action' && st.ph !== 'lights' && st.ph !== 'steal' && st.ph !== 'doorbell') return false;
    const cs = cState();
    cs.vacShoos = (cs.vacShoos || 0) + 1;
    cs.shooed++;
    recordShooStreak(cs);
    if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(3, 'cheeps_vac');
    GAME.save();
    AUDIO.play('cheeps_flee');
    AUDIO.play('pop');
    if (typeof HOME !== 'undefined' && HOME.fx) {
      for (let i = 0; i < 8; i++) HOME.fx.spawn('spark', st.x + rnd(-12, 12), st.y - rnd(8, 30), { c: i % 2 ? '#c4f8ff' : '#ffe866', vy: -24, life: 0.5 });
    }
    if (typeof UI !== 'undefined' && UI.toast) UI.toast('Пылесос прогнал Чепса! +3', UI.I ? UI.I('coin') : undefined);
    showBubble(CHEEPS_LINES.scream('vacBump'), st.x, st.y - 42, 1600, true);
    if (st.ph === 'lurk') { st.ph = 'lurkBusted'; st.t = 0; st.shooed = true; }
    else beginFlee(true);
    if (typeof DATA !== 'undefined' && DATA.LINES && DATA.LINES.g_vacuum && typeof HOME !== 'undefined' && HOME.say) {
      HOME.say(DATA.LINES.g_vacuum[0], 'happy', { dur: 2200, face: true });
    }
    if (typeof ALBUM !== 'undefined' && ALBUM.moment) {
      ALBUM.moment('cheeps_vac', { title: 'Пылесос против Чепса', cap: 'Шайтан-колесо в прихожей!', delay: 0.4, room: 'hall' });
    }
    nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
    nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
    return true;
  }

  // ---------- Room update & render ----------
  function update(dt) {
    t += dt;
    for (let i = timers.length - 1; i >= 0; i--) {
      if (t >= timers[i].at) {
        const fn = timers[i].fn;
        timers.splice(i, 1);
        try { fn(); } catch (e) { console.error(e); }
      }
    }
    tickSpeechQueues(dt);
    if (raid && raid.fleeing) {
      raid.fleeT += dt;
      if (raid.fleeT >= 0.48) raid.fleeing = false;
    }
    // Cross-room pursuit execution after room transition settles
    if (pursuit && !st && !proj && !raid && APP.scene === 'home' && !HOME.inTrans()) {
      const okState = !S().sleeping && !(HOME.showerOn && HOME.showerOn()) &&
        !(typeof UI !== 'undefined' && (UI.hasModal() || UI.sheetOpen)) &&
        !(typeof FRIENDS !== 'undefined' && FRIENDS.hosting && FRIENDS.hosting()) &&
        !(typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) &&
        (pursuit.manual || !(typeof ROUTINE !== 'undefined' && ROUTINE.off));
      if (okState && HOME.room === pursuit.room) {
        pursuit.delay -= dt;
        if (pursuit.delay <= 0) {
          const pAct = pursuit.act;
          trigger(HOME.room, null, pAct, null, true);
          nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
          nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
        }
      }
    } else if (!st && !proj && !raid && !pursuit && canAmbush()) {
      if (t >= nextAmbushAt) {
        const roll = Math.random();
        if (roll < 0.34) startLurk(HOME.room);
        else if (roll < 0.54 && ROOM_PRANK[HOME.room]) { triggerPrank(ROOM_PRANK[HOME.room]); if (st) st.manual = false; }
        else if (roll < 0.68) { triggerPrank('steal'); if (st) st.manual = false; }
        else if (roll < 0.80) { triggerPrank('glass'); if (st) st.manual = false; }
        else if (roll < 0.90 && SWITCH_AT[HOME.room] && isRoomLit(HOME.room) && HOME.setRoomLight) { triggerPrank('lights'); if (st) st.manual = false; }
        else { trigger(HOME.room); if (st) st.manual = false; }
        nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
        nextLurkAt = t + rnd(LURK_CD_MIN, LURK_CD_MAX);
      } else if (t >= nextLurkAt) {
        if (Math.random() < 0.55) startLurk(HOME.room);
        else nextLurkAt = t + rnd(10, 18);
      }
    }
    if (glassBooger) {
      glassBooger.life -= dt;
      glassBooger.alpha = Math.min(1, Math.max(0, glassBooger.life / 1.5));
      if (glassBooger.life <= 0) glassBooger = null;
    }
    if (foamBubbles.length) {
      for (let i = foamBubbles.length - 1; i >= 0; i--) {
        const fb = foamBubbles[i];
        fb.life -= dt;
        fb.y += fb.vy * dt;
        fb.x += Math.sin(t * 2.4 + fb.phase) * 9 * dt;
        if (fb.y < 86) { fb.y = 86; fb.vy = Math.abs(fb.vy) * 0.7; }
        if (fb.y > 250) { fb.y = 250; fb.vy = -Math.abs(fb.vy) * 0.8; }
        if (fb.life <= 0 || fb.room !== HOME.room) foamBubbles.splice(i, 1);
      }
    }
    if ((st || proj || foamBubbles.length || glassBooger) && (S().sleeping || (typeof FRIENDS !== 'undefined' && ((FRIENDS.partyOn && FRIENDS.partyOn()) || (FRIENDS.heistActive && FRIENDS.heistActive()))) || (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()))) {
      st = null;
      proj = null;
      foamBubbles = []; foamCoins = 0; glassBooger = null;
      cancelDeferredSpeech();
      if (!raid || !raid.active) hideBubble();
    }
    if (st) {
      st.t += dt;
      st.f = Math.floor(t * 7) & 3;
      if (st.ph === 'glass' || (st.ph === 'action' && st.act === 'booger')) {
        st.f = !st.didThrow ? (st.t < 0.25 ? 0 : 1) : (st.t < 0.55 ? 2 : 3);
      }
      if (st.ph === 'lurk') {
        const ls = st.lurk;
        const ru = Math.min(1, st.t / 0.42);
        const ke = 1 - Math.pow(1 - ru, 3);
        st.lurkRise = ke;
        const bob = st.t > 0.42 ? Math.sin((st.t - 0.42) * 3.1) * 0.8 : 0;
        st.x = ls.x + ls.dx * (1 - ke);
        st.y = ls.y + ls.dy * (1 - ke) + bob;
        if (st.blinkLeft > 0) st.blinkLeft = Math.max(0, st.blinkLeft - dt);
        else {
          st.blinkT -= dt;
          if (st.blinkT <= 0) { st.blinkLeft = 0.14; st.blinkT = rnd(1.6, 3.2); }
        }
        if (st.earLeft > 0) {
          st.earLeft = Math.max(0, st.earLeft - dt);
          if (st.earLeft === 0) st.earTwitch = 0;
        } else {
          st.earT -= dt;
          if (st.earT <= 0) { st.earTwitch = st.earTwitch === 1 ? 2 : 1; st.earLeft = 0.18; st.earT = rnd(1.4, 2.8); }
        }
        st.dartT -= dt;
        if (st.dartT <= 0) {
          st.dartDir = Math.random() < 0.45 ? 0 : (Math.random() < 0.5 ? -1 : 1);
          st.dartT = rnd(0.9, 1.9);
        }
        if (st.t >= st.lurkDur) {
          if (Math.random() < 0.78) {
            st.ph = 'lurkHide'; st.t = 0;
          } else {
            st.ph = 'telegraph'; st.t = 0;
            st.x = st.spot.peek[0]; st.y = st.spot.peek[1];
            nextAmbushAt = t + rnd(COOLDOWN_MIN, COOLDOWN_MAX);
          }
        }
      } else if (st.ph === 'lurkBusted') {
        const ls = st.lurk;
        if (st.t < 0.18) {
          const u = st.t / 0.18;
          st.x = ls.x; st.y = ls.y - Math.sin(u * Math.PI) * 5;
          st.alpha = 1;
        } else {
          const u = Math.min(1, (st.t - 0.18) / 0.46), ke = easeIn(u);
          st.x = ls.x + ls.dx * ke;
          st.y = ls.y + ls.dy * ke;
          st.alpha = Math.max(0, 1 - Math.max(0, (u - 0.65) / 0.35));
        }
        if (st.t >= 0.65) { st = null; }
      } else if (st.ph === 'lurkHide') {
        const ls = st.lurk, u = Math.min(1, st.t / 0.42), ke = easeIn(u);
        st.x = ls.x + ls.dx * ke;
        st.y = ls.y + ls.dy * ke;
        st.alpha = Math.max(0, 1 - Math.max(0, (u - 0.6) / 0.4));
        if (st.t >= 0.42) { st = null; }
      } else if (st.ph === 'telegraph') {
        if (st.t >= 1.2) startPopout();
      } else if (st.ph === 'popout') {
        if (st.leapFrom && st.leapTo && !st.leapLanded) {
          st.leapT = (st.leapT || 0) + dt;
          const ld = st.leapDur || 0.18;
          const lu = Math.min(1, st.leapT / ld);
          const ke = 1 - Math.pow(1 - lu, 2);
          const arc = Math.sin(lu * Math.PI) * 14;
          st.leapH = arc;
          st.x = st.leapFrom[0] + (st.leapTo[0] - st.leapFrom[0]) * ke;
          st.y = st.leapFrom[1] + (st.leapTo[1] - st.leapFrom[1]) * ke - arc;
          if (lu >= 1) {
            st.leapLanded = true;
            st.leapH = 0;
            st.x = st.leapTo[0];
            st.y = st.leapTo[1];
            if (typeof HOME !== 'undefined' && HOME.fx) {
              for (let i = 0; i < 3; i++) {
                HOME.fx.spawn('puff', st.x + rnd(-7, 7), st.y + rnd(-2, 2), { vx: rnd(-18, 18), vy: rnd(-10, -3), r0: 1.5, r1: 3.5, c: '#d8d4c8', life: 0.38, alpha: 0.7 });
              }
            }
          }
        }
        if (st.t >= 0.85) {
          st.ph = 'action'; st.t = 0;
          if (st.act === 'booger') launchBooger();
          else {
            AUDIO.play('cheeps_shiv');
            showBubble(CHEEPS_LINES.scream('shiv'), st.x, st.y - 44, 2400);
            staggerReactions('shiv', st.x, st.y);
          }
        }
      } else if (st.ph === 'action') {
        if (st.act === 'shiv' && Math.floor((st.t - dt) * 1.4) !== Math.floor(st.t * 1.4)) {
          AUDIO.play('cheeps_shiv');
        }
        const limit = st.act === 'booger' ? 2.4 : 3.6;
        if (st.t >= limit) {
          if (st.act === 'shiv' && !st.shooed) {
            GAME.stat('fun', -4);
            if (HOME.startFear) HOME.startFear(3.1, st.x, st.y);
          }
          pursuit = null;
          beginFlee(false);
          AUDIO.play('cheeps_flee');
          showBubble(CHEEPS_LINES.scream('flee'), st.x, st.y - 44, 1200, true);
        }
      } else if (st.ph === 'munch') {
        if (st.t >= 2.8) { beginFlee(false); }
      } else if (st.ph === 'whisper') {
        if (st.t >= 4.2) { beginFlee(false); }
      } else if (TIMED_PRANK_PH[st.ph]) {
        if (st.giggleT > 0) {
          st.giggleT -= dt;
          if (st.giggleT <= 0) { beginFlee(false); }
        } else {
          st.winT -= dt;
          if (st.winT <= 0) {
            const cs = cState();
            cs.shooStreak = 0;
            const pk = st.ph;
            if (pk === 'doorbell') {
              AUDIO.play('bell');
              if (typeof DATA !== 'undefined' && DATA.LINES && DATA.LINES.g_nobody && typeof HOME !== 'undefined' && HOME.say) {
                HOME.say(DATA.LINES.g_nobody[0], 'wide', { dur: 2200, face: true });
              }
            } else if (pk === 'fridgeRaid') {
              AUDIO.play('squeak');
              showBubble('ЧЕЕЕПС!', st.x, st.y - 40, 1200, true);
            } else {
              AUDIO.play('cheeps_scream');
              showBubble('ХИ-ХИ!', st.x, st.y - 38, 1000, true);
            }
            st.giggleT = 0.72;
            GAME.save();
          }
        }
      } else if (st.ph === 'lights') {
        if (st.giggleT > 0) {
          st.giggleT -= dt;
          if (st.giggleT <= 0) { beginFlee(false); }
        } else {
          st.winT -= dt;
          if (st.winT <= 0) {
            const cs = cState();
            cs.shooStreak = 0;
            if (typeof HOME !== 'undefined' && HOME.setRoomLight) HOME.setRoomLight(st.room, false);
            AUDIO.play('switch');
            AUDIO.play('cheeps_scream');
            showBubble('ХИ-ХИ!', st.x, st.y - 30, 900, true);
            st.giggleT = 0.72;
            GAME.save();
          }
        }
      } else if (st.ph === 'steal') {
        const u = Math.min(1, st.t / st.dashDur);
        st.x = st.sx + (st.ex - st.sx) * u;
        if (st.f !== st.lastStepF && (st.f === 0 || st.f === 2) && typeof HOME !== 'undefined' && HOME.fx) {
          HOME.fx.spawn('puff', st.x - st.dashDir * 4, st.y + 1, { vx: -st.dashDir * rnd(8, 16), vy: rnd(-7, -2), r0: 1.2, r1: 3.0, c: '#d8d4c8', life: 0.34, alpha: 0.55 });
        }
        st.lastStepF = st.f;
        st.sparkAcc = (st.sparkAcc || 0) + dt;
        if (st.sparkAcc >= 0.14 && typeof HOME !== 'undefined' && HOME.fx) {
          st.sparkAcc = 0;
          HOME.fx.spawn('spark', st.x - st.dashDir * 10, st.y - rnd(8, 22), { c: '#fff288', vy: -12, life: 0.4 });
        }
        if (u >= 1) {
          const cs = cState();
          cs.shooStreak = 0;
          if ((S().coins || 0) >= 15) {
            S().coins = Math.max(14, S().coins - 1);
            if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('coins', { n: -1, why: 'cheeps_steal' });
            if (typeof UI !== 'undefined' && UI.coinLoss) UI.coinLoss();
            if (typeof UI !== 'undefined' && UI.updateBar) UI.updateBar();
          }
          GAME.save();
          st = null;
        }
      } else if (st.ph === 'glass') {
        if (!st.slapped && st.t >= 0.34) {
          st.slapped = true;
          glassBooger = { x: st.gx, y: st.gy, life: 14, room: st.room, alpha: 1 };
          AUDIO.play('cheeps_splat');
          if (typeof HOME !== 'undefined' && HOME.fx) {
            for (let i = 0; i < 6; i++) {
              HOME.fx.spawn('crumb', st.gx + rnd(-10, 10), st.gy + rnd(-8, 8), { c: i % 2 ? '#7cd82a' : '#b8ff5c', sz: 2, vx: rnd(-28, 28), vy: rnd(-30, 8), g: 160, life: 0.45 });
            }
          }
          beginFlee(false);
        }
      } else if (st.ph === 'flee') {
        // 3-beat smooth eased exit: 0..0.10 recoil -> 0.10..0.44 easeInCubic slide back to peek -> 0.44..0.56 fade behind furniture
        const fd = st.fleeDur || 0.56;
        if (st.t < 0.10) {
          const u = st.t / 0.10;
          st.x = st.fx0 - st.spot.dir * Math.sin(u * Math.PI) * 3;
          st.y = st.fy0 - Math.sin(u * Math.PI) * 3;
          st.alpha = 1;
        } else if (st.t < 0.44) {
          const u = Math.min(1, (st.t - 0.10) / 0.34), ke = easeIn(u);
          st.x = st.fx0 + (st.tx - st.fx0) * ke;
          st.y = st.fy0 + (st.ty - st.fy0) * ke - Math.sin(u * Math.PI) * 6;
          st.alpha = 1 - Math.max(0, (u - 0.72) / 0.28) * 0.35;
          if (st.f !== st.lastStepF && (st.f === 0 || st.f === 2) && typeof HOME !== 'undefined' && HOME.fx) {
            HOME.fx.spawn('puff', st.x + rnd(-3, 3), st.y + 1, { vx: rnd(-10, 10), vy: rnd(-6, -2), r0: 1.0, r1: 2.8, c: '#d8d4c8', life: 0.30, alpha: 0.5 });
          }
          st.lastStepF = st.f;
        } else {
          const u = Math.min(1, (st.t - 0.44) / 0.12);
          st.x = st.tx;
          st.y = st.ty;
          st.alpha = Math.max(0, 0.65 * (1 - u));
        }
        if (st.t >= fd) {
          st = null;
        }
      }
    }
    if (proj) {
      proj.t += dt;
      const u = Math.min(1, proj.t / proj.dur);
      proj.x = proj.x0 + (proj.x1 - proj.x0) * u;
      proj.y = proj.y0 + (proj.y1 - proj.y0) * u - Math.sin(u * Math.PI) * 38;
      if (u >= 1) {
        const tgt = proj.target;
        proj = null;
        applyBoogerHit(tgt);
      }
    }
  }

  function positionUI() {
    const ty = (typeof HOME !== 'undefined' && HOME.topY) ? HOME.topY() : 0;
    const camY = (typeof HOME !== 'undefined' && HOME.camY) ? HOME.camY : 0;
    if (raid && raid.active && typeof UI !== 'undefined' && UI.cbubbleTick) {
      UI.cbubbleTick(raid.x, raid.y - 30 + ty - camY);
    } else if (st && st.ph !== 'telegraph' && typeof UI !== 'undefined' && UI.cbubbleTick) {
      UI.cbubbleTick(st.x, st.y - 44 + ty - camY);
    } else if (typeof FRIENDS !== 'undefined' && FRIENDS._cakeHeist && FRIENDS._cakeHeist() && !FRIENDS._cakeHeist().done && typeof UI !== 'undefined' && UI.cbubbleTick) {
      const h = FRIENDS._cakeHeist();
      UI.cbubbleTick(h.x, h.y - (h.carryingCake ? 54 : 44) + ty - camY);
    } else if (lastBub.until > t && typeof UI !== 'undefined' && UI.cbubbleTick) {
      UI.cbubbleTick(lastBub.x, lastBub.y + ty - camY);
    } else if (typeof UI !== 'undefined' && UI.cbubbleTick) {
      UI.cbubbleTick(0, 0);
    }
  }

  function render(c, P, layer) {
    const drawFull = (alpha) => {
      const pose = st.ph === 'flee' ? 'flee' : st.ph === 'popout' ? 'scream' : st.ph === 'munch' ? 'munch' : st.ph === 'whisper' ? 'whisper' : (st.ph === 'lights' || TIMED_PRANK_PH[st.ph]) ? (st.giggleT > 0 ? 'peek' : 'idle') : st.ph === 'steal' ? 'steal' : st.ph === 'glass' ? 'booger' : st.act;
      const e = CHEEPS_ART.sprite({ pose, f: st.f });
      c.save();
      c.globalAlpha = alpha;
      if ((st.ph === 'lights' || TIMED_PRANK_PH[st.ph]) && st.giggleT <= 0) {
        const ratio = Math.max(0, Math.min(1, st.winT / st.maxWin));
        c.save();
        c.globalAlpha = 0.42 + 0.22 * Math.sin(t * 18);
        P.ell(st.x, st.y - 10, 18, 19, ratio < 0.38 ? '#ff4a4a' : '#ffe044');
        c.restore();
      }
      const lift = (st.leapH || 0) + ((pose === 'scream' || pose === 'flee') ? [0, 2, 0, 1][st.f] : pose === 'shiv' ? (st.f & 1 ? 1 : 0) : 0);
      const shW = Math.max(7, Math.round(12 - lift * 0.28));
      const shA = Math.max(0.10, 0.24 - lift * 0.008);
      if (st.ph !== 'flee' || st.t < 0.25) P.shadow(st.x, st.y + (st.leapH || 0) + 1, shW, 3, shA);
      if (st.ph === 'steal' && st.dashDir < 0) {
        c.translate(Math.round(st.x), Math.round(st.y));
        c.scale(-1, 1);
        c.drawImage(e.cv, -e.ox, -e.oy);
      } else {
        c.drawImage(e.cv, Math.round(st.x - e.ox), Math.round(st.y - e.oy));
      }
      c.restore();
      if ((st.ph === 'lights' || TIMED_PRANK_PH[st.ph]) && st.giggleT <= 0) {
        const ratio = Math.max(0, Math.min(1, st.winT / st.maxWin));
        const barY = st.ph === 'lights' ? st.y - 38 : st.y - 46;
        P.r(st.x - 14, barY, 28, 4, '#1a1020');
        P.r(st.x - 13, barY + 1, Math.round(26 * ratio), 2, ratio < 0.38 ? '#ff4a4a' : '#ffe852');
      }
      if (st.ph === 'action' && st.act === 'shiv') {
        if ((Math.floor(t * 8) & 1) === 0) {
          P.r(Math.round(st.x - 1), Math.round(st.y - 48), 2, 5, '#ff5c6c');
          P.p(Math.round(st.x - 1), Math.round(st.y - 42), '#ffd23a');
        }
      }
    };
    const isSh = inShower();
    const isExposed = st && st.room === HOME.room && !isLurkPh(st.ph) && st.ph !== 'telegraph' && !(st.ph === 'flee' && st.t >= 0.36);
    const drawExposedInBack = isExposed && (isSh || st.y <= HOME.mk.y);
    if (layer === 'back') {
      if (st && st.room === HOME.room && isLurkPh(st.ph)) {
        const ls = st.lurk;
        const lk = st.dartDir !== 0 ? st.dartDir : Math.sign((HOME.mk ? HOME.mk.x : 90) - st.x);
        const e = CHEEPS_ART.sprite({ pose: 'lurk', f: st.f, blink: st.blinkLeft > 0 && st.ph === 'lurk', look: lk, ear: st.ph === 'lurk' ? (st.earTwitch || 0) : 0 });
        c.save();
        if (ls && ls.clip) { c.beginPath(); c.rect(ls.clip[0], ls.clip[1], ls.clip[2], ls.clip[3]); c.clip(); }
        c.globalAlpha = st.ph === 'lurk' ? 1 : Math.max(0, Math.min(1, st.alpha));
        c.drawImage(e.cv, Math.round(st.x - e.ox), Math.round(st.y - e.oy));
        c.restore();
      } else if (st && st.room === HOME.room && st.ph === 'telegraph') {
        const jx = (Math.floor(t * 20) & 1) ? 1 : -1;
        const e = CHEEPS_ART.sprite({ pose: 'peek', f: st.f });
        c.drawImage(e.cv, Math.round(st.x - e.ox + jx), Math.round(st.y - e.oy));
      } else if (st && st.room === HOME.room && st.ph === 'flee' && st.t >= 0.36) {
        const e = CHEEPS_ART.sprite({ pose: 'peek', f: st.f });
        c.save();
        c.globalAlpha = Math.max(0, Math.min(1, st.alpha));
        c.drawImage(e.cv, Math.round(st.x - e.ox), Math.round(st.y - e.oy));
        c.restore();
      } else if (drawExposedInBack) {
        drawFull(st.ph === 'flee' ? Math.max(0, Math.min(1, st.alpha)) : 1);
      }
      return;
    }
    if (layer === 'front') {
      if (isExposed && !drawExposedInBack) {
        drawFull(st.ph === 'flee' ? Math.max(0, Math.min(1, st.alpha)) : 1);
      }
      if (proj && proj.room === HOME.room) {
        const b = CHEEPS_ART.booger(false);
        c.drawImage(b, Math.round(proj.x - 6), Math.round(proj.y - 5));
      }
      return;
    }
    if (layer === 'top') {
      if (foamBubbles.length) {
        for (let i = 0; i < foamBubbles.length; i++) {
          const fb = foamBubbles[i];
          if (fb.room !== HOME.room) continue;
          const bx = Math.round(fb.x), by = Math.round(fb.y), br = fb.r;
          c.save();
          c.globalAlpha = Math.min(0.9, fb.life < 1.5 ? fb.life / 1.5 : 0.85);
          P.circ(bx, by, br, '#2a1230');
          P.circ(bx, by, br - 1, '#7cd82a');
          P.circ(bx - 1, by - 1, Math.max(2, br - 3), '#b8ff5c');
          P.r(bx - 3, by - 4, 2, 2, '#ffffff');
          c.restore();
        }
      }
      if (glassBooger && glassBooger.room === HOME.room && CHEEPS_ART.glassBooger) {
        const gb = CHEEPS_ART.glassBooger(28, 26);
        const gx = Math.round(glassBooger.x), gy = Math.round(glassBooger.y);
        c.save();
        c.globalAlpha = glassBooger.alpha * 0.94;
        c.drawImage(gb, gx - 14, gy - 13);
        // Subtle wipe-hint shimmer ticks
        const sh = (Math.floor(t * 6) & 1);
        c.globalAlpha = glassBooger.alpha * (sh ? 0.85 : 0.35);
        const sc = sh ? '#ffffff' : '#c8f8ff';
        P.r(gx - 15, gy - 12, 3, 1, sc); P.r(gx - 15, gy - 12, 1, 3, sc);
        P.r(gx + 13, gy - 12, 3, 1, sc); P.r(gx + 15, gy - 12, 1, 3, sc);
        P.r(gx - 15, gy + 11, 3, 1, sc); P.r(gx - 15, gy + 9, 1, 3, sc);
        P.r(gx + 13, gy + 11, 3, 1, sc); P.r(gx + 15, gy + 9, 1, 3, sc);
        c.restore();
      }
      if (raid && raid.room === HOME.room && (raid.active || raid.fleeing)) {
      let rx = raid.x, ry = raid.y, a = 1, pose = 'scream';
      if (raid.fleeing) {
        const u = Math.min(1, raid.fleeT / 0.48), ke = easeIn(u);
        rx = raid.x + (raid.x < 90 ? -42 : 42) * ke;
        ry = raid.y - 18 * ke;
        a = Math.max(0, 1 - u);
        pose = 'flee';
      }
      const e = CHEEPS_ART.sprite({ pose, f: Math.floor(t * 10) & 3 });
      c.save();
      c.globalAlpha = a;
      if (!raid.fleeing) {
        c.save();
        c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 18);
        P.ell(rx, ry - 12, 19, 20, '#d8ff60');
        c.restore();
      }
      c.drawImage(e.cv, Math.round(rx - e.ox), Math.round(ry - e.oy + 10));
      if (!raid.fleeing) {
        const ratio = Math.max(0, Math.min(1, raid.winT / raid.maxWin));
        P.r(rx - 14, ry - 34, 28, 4, '#1a1020');
        P.r(rx - 13, ry - 33, Math.round(26 * ratio), 2, ratio < 0.35 ? '#ff4a4a' : '#b8ff44');
        P.r(rx + 12, ry - 36, 3, 6, '#ff4a4a');
        P.p(rx + 13, ry - 29, '#ffd23a');
      }
      c.restore();
      }
    }
  }

  // ---------- Dossier Modal ----------
  function hunterRank(shooed) {
    if (shooed >= 30) return 'Легенда Анти-Чепса';
    if (shooed >= 15) return 'Гроза Чепса';
    if (shooed >= 5) return 'Страж квартиры';
    return 'Новичок';
  }
  function openDossier() {
    const cs = cState(), L = CHEEPS_LINES.lore;
    const rank = hunterRank(cs.shooed || 0);
    const bd = bond();
    const truceSec = Math.ceil(truceLeft() / 1000);
    const statusTxt = truceSec > 0
      ? `Перемирие: ${Math.floor(truceSec / 60)}м ${truceSec % 60}с`
      : 'Прячется в квартире…';
    const hasBanana = !!(S().inv && S().inv.banana > 0);
    const cdLeft = Math.max(0, Math.ceil(((cs.lureAt || 0) + LURE_COOLDOWN_MS - Date.now()) / 1000));
    const lureLbl = cdLeft > 0 ? `Выманить Чепса (${cdLeft}с)` : 'Выманить Чепса!';
    const html = `
      <div><span class="cheeps-badge">${UI.esc(L.badge)}</span><span class="cheeps-rank">${UI.esc(rank)}</span></div>
      <h2>${UI.esc(L.name)}</h2>
      <div class="cheeps-status${truceSec > 0 ? ' truce' : ''}">${UI.esc(statusTxt)} · ${UI.esc(bd.label)}</div>
      <img class="cheeps-dossier-port" src="${CHEEPS_ART.portrait()}" alt="Чепс">
      <div class="cheeps-grudge" id="ch-grudge"></div>
      <div class="cheeps-bio">${UI.esc(L.bio)}</div>
      <div class="cheeps-stats">
        <div>Прогнан: <b>${cs.shooed || 0} / ${cs.mgShooed || 0}</b></div>
        <div>Серия (тек / рек): <b>${cs.shooStreak || 0} / ${cs.bestStreak || 0}</b></div>
        <div>Монет отбито: <b>${cs.coinsRecovered || 0}</b></div>
        <div>Свет спасён: <b>${cs.lightsSaved || 0}</b></div>
        <div>Стёкол отмыто: <b>${cs.glassCleaned || 0}</b></div>
        <div>Козявок стёрто: <b>${cs.boogers || 0}</b></div>
        <div>Засад найдено: <b>${cs.lurksFound || 0}</b></div>
        <div>Тортиков спасено: <b>${cs.cakesSaved || 0}</b></div>
        <div>Подкупов бананом: <b>${cs.bribes || 0}</b></div>
        <div>Пылесосом: <b>${cs.vacShoos || 0}</b></div>
      </div>
      <div class="bt">
        ${hasBanana ? `<button class="btn sm" id="ch-bribe">${UI.im(UI.F('banana'))}Угостить бананом</button>` : ''}
        <button class="btn g sm" id="ch-lure"${cdLeft > 0 ? ' disabled aria-disabled="true"' : ''}>${lureLbl}</button>
        <button class="btn w sm" data-close>Закрыть</button>
      </div>`;
    const m = UI.modal(html, { dismiss: true });
    const port = m && m.querySelector('.cheeps-dossier-port');
    const grudgeEl = m && m.querySelector('#ch-grudge');
    if (port) {
      port.onclick = () => {
        port.classList.remove('boop');
        void port.offsetWidth;
        port.classList.add('boop');
        cs.boops = (cs.boops || 0) + 1;
        AUDIO.play('cheeps_scream');
        if (grudgeEl && CHEEPS_LINES.grudge) grudgeEl.textContent = CHEEPS_LINES.grudge();
        if (cs.boops === 5) {
          if (typeof GAME !== 'undefined' && GAME.addCoins) GAME.addCoins(5, 'cheeps_boop5');
          if (typeof UI !== 'undefined' && UI.toast) UI.toast('Тыкнул Чепса ×5! +5', UI.I ? UI.I('coin') : undefined);
        }
        GAME.save();
      };
    }
    const bb = m && m.querySelector('#ch-bribe');
    if (bb) {
      bb.onclick = () => {
        if (bribeBanana()) UI.closeModal(m);
      };
    }
    const lb = m && m.querySelector('#ch-lure');
    if (lb) {
      lb.onclick = () => {
        const rem = Math.max(0, Math.ceil(((cs.lureAt || 0) + LURE_COOLDOWN_MS - Date.now()) / 1000));
        if (rem > 0) return;
        cs.lureAt = Date.now();
        GAME.save();
        UI.closeModal(m);
        triggerPrank(pick(prankPoolFor(HOME.room)));
      };
    }
    return m;
  }

  // ---------- 4th-Wall Minigame Sabotage Director (STRICTLY level > 5!) ----------
  let mgSt = null;
  function clearHudShake() {
    if (typeof document !== 'undefined') {
      const gh = document.getElementById('ghud');
      if (gh) gh.style.transform = '';
    }
  }
  function applyHudShake(mag) {
    if (typeof document === 'undefined') return;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const gh = document.getElementById('ghud');
    if (!gh) return;
    if (mag <= 0.05) gh.style.transform = '';
    else gh.style.transform = `translate3d(${Math.round(Math.sin(t * 58) * mag)}px, ${Math.round(Math.cos(t * 47) * mag * 0.6)}px, 0)`;
  }

  function mgEdgeFor(gid, side, ch, minY) {
    if (gid === 'catch' || gid === 'stack' || gid === 'space') {
      const topY = gid === 'catch' ? Math.max(102, (minY || 56) + 46) : Math.max(98, (minY || 56) + 42);
      const tx = gid === 'space' ? 148 : (side < 0 ? 34 : 146);
      return { edge: 'top', x: tx, y: topY, ox: tx, oy: (minY || 56) - 34 };
    }
    if (gid === 'bongo') {
      const by = ch > 320 ? ch - 26 : ch - 18;
      return { edge: 'bottom', x: side < 0 ? 32 : 148, y: by, ox: side < 0 ? 32 : 148, oy: ch + 38 };
    }
    if (gid === 'race') {
      const cornerX = side < 0 ? 22 : 158;
      const by = ch > 320 ? ch - 30 : ch - 22;
      return { edge: 'bottom', x: cornerX, y: by, ox: cornerX, oy: ch + 38 };
    }
    if (gid === 'pong') {
      const sy = Math.max(108, (minY || 56) + 52);
      const sx = side < 0 ? 20 : 160;
      return { edge: side < 0 ? 'left' : 'right', x: sx, y: sy, ox: side < 0 ? -30 : 210, oy: sy };
    }
    if (gid === 'dig') {
      const sy = Math.max(126, (minY || 56) + 70);
      const sx = side < 0 ? 18 : 162;
      return { edge: side < 0 ? 'left' : 'right', x: sx, y: sy, ox: side < 0 ? -30 : 210, oy: sy };
    }
    if (gid === 'zuma') {
      const sy = Math.round(ch > 320 ? Math.max(198, ch * 0.56) : 186);
      const sx = side < 0 ? 22 : 158;
      return { edge: side < 0 ? 'left' : 'right', x: sx, y: sy, ox: side < 0 ? -30 : 210, oy: sy };
    }
    // vine, tsypa, gym, super -> lean out from side bezel
    const sy = gid === 'gym' ? 148 : gid === 'super' ? 132 : 118;
    const sx = side < 0 ? (gid === 'gym' ? 22 : 18) : 162;
    return { edge: side < 0 ? 'left' : 'right', x: sx, y: sy, ox: side < 0 ? -30 : 210, oy: sy };
  }

  function mgReset(gid) {
    clearHudShake();
    if (typeof UI !== 'undefined' && UI.mgHideBubble) UI.mgHideBubble();
    const initTimer = gid === 'space' ? rnd(2.2, 3.4) : gid === 'catch' ? rnd(3.2, 4.6) : gid === 'race' ? rnd(3.6, 5.2) : rnd(5.0, 7.5);
    mgSt = {
      gid: gid || '',
      timer: initTimer,
      active: false,
      ph: 'idle', // idle | enter | meddle | exit
      t: 0,
      enterDur: (gid === 'catch' || gid === 'race' || gid === 'space') ? 0.38 : 0.34,
      meddleDur: 1.38,
      exitDur: 0.56,
      x: 162, y: 118, ox: 210, oy: 118, edge: 'right', side: 1,
      mode: null,
      immediate: false,
      pose: 'scream',
      msg: '', msgT: 0,
      abMsg: '', abMsgT: 0,
      abDelay: 0, abSpoken: false,
      lastBx: 90, lastBy: 100, lastAx: 90, lastAy: 140,
      smudge: 0, smudgeTarget: 0,
      boost: 0,
      hudShake: 0,
      spawnPeel: 0,
      meddled: false,
      bonked: false,
      bonkable: false,
      truceSkipped: false,
      curPx: null, curPy: null,
      lastG: null, lastApi: null,
      pawTarget: null,
      hazards: [],
    };
  }
  mgReset('');

  function mgApplyEffect(gid, gObj, opts) {
    if (!mgSt || mgSt.meddled) return null;
    mgSt.meddled = true;
    let res = null;
    if (gObj && typeof gObj.cheepsApply === 'function') {
      res = gObj.cheepsApply({ gid, side: mgSt.side, mode: mgSt.mode, immediate: !!mgSt.immediate, smudgeTarget: mgSt.smudgeTarget, opts });
      if (res && res.pawTarget) mgSt.pawTarget = res.pawTarget;
      if (res && res.hudShake) mgSt.hudShake = res.hudShake;
    }
    return res;
  }

  function mgStart(gid, level, opts, immediate) {
    if (!(level > 5)) return false;
    if (!mgSt || mgSt.gid !== gid) mgReset(gid);
    const gObj = opts && opts.g;
    if (!mgSt.truceSkipped && truceLeft() > 0) {
      mgSt.truceSkipped = true;
      mgSt.timer = (gObj && typeof gObj.cheepsCooldown === 'function') ? gObj.cheepsCooldown() : rnd(5.5, 8.0);
      const aRef = (opts && opts.api) || mgSt.lastApi;
      const ty = ((opts && opts.minY) || 56) + 34;
      if (aRef && aRef.stars) aRef.stars(90, ty, '#ffe866', 8);
      else if (aRef && aRef.fx) aRef.fx(90, ty, '#ffe866', 8);
      else if (typeof HOME !== 'undefined' && HOME.fx) {
        for (let i = 0; i < 6; i++) HOME.fx.spawn('spark', 90 + rnd(-12, 12), ty + rnd(-8, 8), { c: '#ffe866', vy: -18, life: 0.5 });
      }
      if (typeof UI !== 'undefined' && UI.toast) UI.toast(CHEEPS_LINES.scream('truceSkip'), UI.F ? UI.F('banana') : undefined, 'gold', 2400);
      AUDIO.play('pop');
      return false;
    }
    if (gObj && typeof gObj.cheepsCanTrigger === 'function' && !gObj.cheepsCanTrigger(opts)) return false;
    const ch = (opts && opts.ch) || 391;
    const minY = (opts && opts.minY) || 56;
    mgSt.active = true;
    mgSt.immediate = !!immediate;
    const isBossSpace = gid === 'space' && gObj && typeof gObj.st === 'function' && gObj.st().boss;
    mgSt.side = (opts && opts.side) || (gid === 'gym' ? -1 : ((gid === 'tsypa' || gid === 'super' || isBossSpace) ? 1 : (Math.random() < 0.5 ? -1 : 1)));
    mgSt.mode = (opts && opts.mode) || ((gObj && typeof gObj.cheepsPickMode === 'function') ? gObj.cheepsPickMode(!!immediate) : null);
    const customEdge = (gObj && typeof gObj.cheepsEdge === 'function') ? gObj.cheepsEdge(mgSt.side, ch, minY, { mode: mgSt.mode, immediate: !!immediate, opts }) : null;
    const ed = customEdge || mgEdgeFor(gid, mgSt.side, ch, minY);
    mgSt.edge = ed.edge; mgSt.x = ed.x; mgSt.y = ed.y; mgSt.ox = ed.ox; mgSt.oy = ed.oy;
    mgSt.enterDur = (gid === 'catch' || gid === 'race' || gid === 'space') ? 0.38 : 0.34;
    mgSt.pose = (gid === 'catch' || gid === 'stack' || gid === 'bongo' || gid === 'race' || gid === 'super') ? 'booger' : 'shiv';
    mgSt.msg = CHEEPS_LINES.scream(mgSt.pose === 'booger' ? 'booger' : 'shiv');
    mgSt.msgT = 2.1;
    mgSt.abMsg = CHEEPS_LINES.abibyanLine('minigame').text;
    mgSt.abMsgT = 0;
    mgSt.abDelay = 0.45;
    mgSt.abSpoken = false;
    mgSt.timer = (gObj && typeof gObj.cheepsCooldown === 'function') ? gObj.cheepsCooldown() : rnd(5.5, 8.0);
    mgSt.meddled = false;
    mgSt.pawTarget = null;
    AUDIO.play(mgSt.pose === 'booger' ? 'cheeps_scream' : 'cheeps_shiv');
    if (gid === 'bongo') { mgSt.smudge = 2.6; mgSt.smudgeTarget = mgSt.side < 0 ? (Math.random() < 0.5 ? 0 : 1) : (Math.random() < 0.5 ? 2 : 3); mgSt.boost = 2.0; }
    else if (gid === 'gym') { mgSt.boost = 1.4; }
    else if (gid === 'stack') { mgSt.boost = 1.8; mgSt.smudge = 1.8; }
    else if (gid === 'race' && !(gObj && typeof gObj.cheepsPickMode === 'function')) { mgSt.smudge = 2.4; mgSt.smudgeTarget = mgSt.side < 0 ? 1 : 0; mgSt.spawnPeel = 1; }
    else if (gid === 'super') { mgSt.hudShake = 0.65; }
    if (immediate) {
      mgSt.ph = 'meddle';
      mgSt.t = mgSt.enterDur + 0.08;
      const res = gObj ? mgApplyEffect(gid, gObj, opts) : null;
      if (!(res && res.handledHazards) && (gid === 'catch' || gid === 'vine' || gid === 'tsypa' || gid === 'super' || gid === 'space')) {
        spawnMgHazard(gid, opts);
      }
    } else {
      mgSt.ph = 'enter';
      mgSt.t = 0;
    }
    return true;
  }

  function mgTriggerNow(gid, level, opts) {
    return mgStart(gid, level, opts, true);
  }

  function spawnMgHazard(gid, opts) {
    const ch = (opts && opts.ch) || 320;
    if (gid === 'catch') {
      const sx = Math.max(22, Math.min(158, mgSt.x + (mgSt.side < 0 ? 18 : -18)));
      mgSt.hazards.push({ x: sx, y: 74, vx: -mgSt.side * 22, vy: 82, r: 6, kind: 'booger', life: 4 });
    } else if (gid === 'vine') {
      mgSt.hazards.push({ x: mgSt.x, y: 78, vx: -mgSt.side * 58, vy: 28, r: 6, kind: 'booger', life: 4 });
    } else if (gid === 'tsypa') {
      const gy = (opts && opts.gapY) || Math.round(ch * 0.5);
      mgSt.hazards.push({ x: 184, y: gy, vx: -62, vy: 0, r: 6, kind: 'booger', life: 4 });
    } else if (gid === 'super') {
      const groundY = (opts && opts.gy) || 250;
      mgSt.hazards.push({ x: 168, y: groundY - 6, vx: -58, vy: 0, r: 6, kind: 'booger', groundY, bounce: 0, life: 5 });
    } else if (gid === 'space') {
      const y0 = (opts && opts.minY ? opts.minY + 32 : 92);
      for (const ang of [-0.32, 0, 0.32]) {
        mgSt.hazards.push({ x: 90, y: y0 + 8, vx: Math.sin(ang) * 74, vy: Math.cos(ang) * 74, r: 5, kind: 'booger', life: 4 });
      }
    }
  }

  function mgTap(x, y, ch, gObj, apiObj) {
    if (!mgSt) return false;
    const aRef = apiObj || mgSt.lastApi;
    if (mgSt.smudge > 0) {
      if (mgSt.gid === 'race') {
        const sx = mgSt.smudgeTarget === 0 ? 22 : 158;
        const sy = (ch || 391) > 320 ? (ch || 391) - 46 : (ch || 391) - 34;
        if (Math.hypot(x - sx, y - sy) <= 22) {
          mgSt.smudge = 0;
          AUDIO.play('scrub');
          if (aRef && aRef.bonus) aRef.bonus(1, sx, sy);
          return true;
        }
      } else if (mgSt.gid === 'bongo') {
        const dy = (ch || 391) > 320 ? Math.round(((ch || 391) - 320) * 0.65) : 0;
        const sx = [27, 69, 111, 153][mgSt.smudgeTarget % 4];
        const sy = 268 + dy - 20;
        if (Math.hypot(x - sx, y - sy) <= 22) {
          mgSt.smudge = 0;
          AUDIO.play('scrub');
          if (aRef && aRef.bonus) aRef.bonus(1, sx, sy);
          if (aRef && aRef.popnum) aRef.popnum(sx, sy - 10, 'Очистил!', '#d8ff72');
          if (typeof MINI !== 'undefined' && MINI.api && MINI.api.stars) MINI.api.stars(sx, sy, '#d8ff72', 4);
          return true;
        }
      } else if (mgSt.gid === 'stack') {
        const sx = 90, sy = Math.max(82, ((mgSt.minY || 56) + 26));
        if (Math.hypot(x - sx, y - sy) <= 24) {
          mgSt.smudge = 0;
          mgSt.boost = 0;
          AUDIO.play('scrub');
          if (aRef && aRef.bonus) aRef.bonus(1, sx, sy);
          if (aRef && aRef.popnum) aRef.popnum(sx, sy - 10, 'Очистил!', '#d8ff72');
          if (aRef && aRef.stars) aRef.stars(sx, sy, '#d8ff72', 4);
          return true;
        }
      }
    }
    // Universal Bonk-to-Shoo in mini-games!
    if (mgSt.active && !mgSt.bonked && (mgSt.ph === 'enter' || mgSt.ph === 'meddle') && mgSt.curPx != null) {
      if (Math.hypot(x - mgSt.curPx, y - mgSt.curPy) <= 28) {
        mgSt.bonked = true;
        mgSt.bonkable = false;
        mgSt.meddled = true;
        mgSt.boost = 0;
        mgSt.smudge = 0;
        mgSt.pose = 'flee';
        mgSt.ph = 'exit';
        mgSt.t = mgSt.enterDur + mgSt.meddleDur;
        const gRef = gObj || mgSt.lastG;
        if (gRef && typeof gRef.cheepsBonked === 'function') gRef.cheepsBonked();
        const cs = cState();
        cs.mgShooed = (cs.mgShooed || 0) + 1;
        recordShooStreak(cs);
        GAME.save();
        AUDIO.play('cheeps_flee');
        AUDIO.play('pop');
        if (aRef) {
          if (aRef.bonus) aRef.bonus(1, mgSt.curPx, mgSt.curPy);
          if (aRef.popnum) aRef.popnum(mgSt.curPx, mgSt.curPy - 12, 'ПОПАЛ! +1', '#ffe866');
          if (aRef.stars) aRef.stars(mgSt.curPx, mgSt.curPy, '#ffe866', 6);
        }
        return true;
      }
    }
    return false;
  }

  function mgUpdate(dt, gid, level, opts) {
    if (!mgSt || mgSt.gid !== gid) mgReset(gid);
    mgSt.lastG = (opts && opts.g) || null;
    mgSt.lastApi = (opts && opts.api) || null;
    if (!(level > 5)) {
      if (mgSt.active || mgSt.hazards.length) mgReset(gid);
      return null;
    }
    if (mgSt.msgT > 0) mgSt.msgT = Math.max(0, mgSt.msgT - dt);
    if (mgSt.abDelay > 0) {
      mgSt.abDelay -= dt;
      if (mgSt.abDelay <= 0 && !mgSt.abSpoken && mgSt.abMsg) {
        mgSt.abDelay = 0;
        mgSt.abSpoken = true;
        const r = (typeof AUDIO !== 'undefined' && AUDIO.say && !(AUDIO.speaking && AUDIO.speaking())) ? AUDIO.say(mgSt.abMsg, { mood: 'wide' }) : null;
        mgSt.abMsgT = Math.max(2.4, (r && r.dur ? r.dur + 0.55 : 2.4));
      }
    }
    if (mgSt.abMsgT > 0) mgSt.abMsgT = Math.max(0, mgSt.abMsgT - dt);
    if (mgSt.smudge > 0) mgSt.smudge = Math.max(0, mgSt.smudge - dt);
    if (mgSt.boost > 0) mgSt.boost = Math.max(0, mgSt.boost - dt);
    if (mgSt.hudShake > 0) {
      mgSt.hudShake = Math.max(0, mgSt.hudShake - dt);
      applyHudShake(mgSt.hudShake * 3.5);
    } else {
      clearHudShake();
    }
    for (let i = mgSt.hazards.length - 1; i >= 0; i--) {
      const h = mgSt.hazards[i];
      h.life -= dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.groundY) {
        h.bounce += dt * 7;
        h.y = h.groundY - 5 - Math.abs(Math.sin(h.bounce)) * 8;
      }
      if (h.life <= 0 || h.x < -20 || h.x > 200 || h.y > ((opts && opts.ch) || 400) + 20) {
        mgSt.hazards.splice(i, 1);
      }
    }
    if (mgSt.active) {
      mgSt.t += dt;
      const eEnd = mgSt.enterDur;
      const mEnd = eEnd + mgSt.meddleDur;
      const xEnd = mEnd + mgSt.exitDur;
      if (opts && opts.g && typeof opts.g.cheepsAnchor === 'function') {
        const anc = opts.g.cheepsAnchor(mgSt);
        if (anc) mgSt.pawTarget = anc;
      }
      if (mgSt.t < eEnd) {
        mgSt.ph = 'enter';
        mgSt.bonkable = !mgSt.bonked;
      } else if (mgSt.t < mEnd) {
        mgSt.ph = 'meddle';
        mgSt.bonkable = !mgSt.bonked;
        if (!mgSt.meddled && mgSt.t >= eEnd + 0.06) {
          const res = (opts && opts.g) ? mgApplyEffect(gid, opts.g, opts) : null;
          if (!(res && res.handledHazards) && (gid === 'catch' || gid === 'vine' || gid === 'tsypa' || gid === 'super' || gid === 'space')) {
            spawnMgHazard(gid, opts);
          }
        }
      } else if (mgSt.t < xEnd) {
        mgSt.ph = 'exit';
        mgSt.bonkable = false;
      } else {
        mgSt.active = false;
        mgSt.ph = 'idle';
        mgSt.bonkable = false;
        mgSt.bonked = false;
        mgSt.curPx = null; mgSt.curPy = null;
        mgSt.pawTarget = null;
      }
    } else {
      mgSt.timer -= dt;
      if (mgSt.timer <= 0) {
        if (opts && opts.g && typeof opts.g.cheepsCanTrigger === 'function' && !opts.g.cheepsCanTrigger(opts)) {
          mgSt.timer = 1.4;
          return mgSt;
        }
        mgStart(gid, level, opts, false);
      }
    }
    return mgSt;
  }

  let mgCtx = null, mgP = null;
  function mgDraw(c, gid, level, ch, minY) {
    if (!(level > 5) || !mgSt) return;
    if (c !== mgCtx) { mgCtx = c; mgP = Painter(c); }
    const P = mgP;
    // Draw active booger / rotten-peel hazards
    const bg = CHEEPS_ART.booger(false);
    for (const h of mgSt.hazards) {
      const hx = Math.round(h.x), hy = Math.round(h.y);
      if (h.kind === 'rotten') {
        // Distinct dark-olive / purple-brown spoiled peel silhouette
        P.ell(hx, hy + 1, 7, 5, '#2a1230');
        P.ell(hx, hy, 6, 4, '#5a4a18');
        P.r(hx - 4, hy - 2, 8, 3, '#7b6a24');
        P.r(hx - 5, hy + 2, 3, 2, '#4a2820');
        P.r(hx + 2, hy + 2, 3, 2, '#4a2820');
        P.p(hx - 2, hy - 2, '#b2a044');
        P.p(hx + 1, hy - 1, '#3a2018');
        P.p(hx, hy - 4, '#362018');
      } else {
        c.save();
        c.globalAlpha = 0.32 + 0.14 * Math.sin(t * 14);
        P.circ(hx, hy, 7, '#a8ff44');
        c.restore();
        c.drawImage(bg, hx - 6, hy - 5);
      }
    }
    // Stack: tappable pulley booger near top crane trolley
    if (gid === 'stack' && mgSt.smudge > 0) {
      mgSt.minY = minY || 56;
      const sx = 90, sy = Math.max(82, (minY || 56) + 26);
      c.save();
      c.globalAlpha = Math.min(0.9, 0.4 + mgSt.smudge * 0.35);
      c.drawImage(CHEEPS_ART.booger(true), sx - 6, sy - 5);
      c.restore();
      if ((Math.floor(t * 6) & 1) === 0) {
        P.r(sx - 8, sy - 7, 3, 1, '#fff9c4'); P.r(sx - 8, sy - 7, 1, 3, '#fff9c4');
        P.r(sx + 6, sy - 7, 3, 1, '#fff9c4'); P.r(sx + 8, sy - 7, 1, 3, '#fff9c4');
      }
    }
    // Bongo: wipeable drum head smudge + labeled metronome tempo chip
    if (gid === 'bongo' && (mgSt.smudge > 0 || mgSt.boost > 0)) {
      const dy = ch > 320 ? Math.round((ch - 320) * 0.65) : 0;
      const DY = 268 + dy;
      if (mgSt.smudge > 0) {
        const dx = [27, 69, 111, 153][mgSt.smudgeTarget % 4];
        const sx = Math.round(dx), sy = Math.round(DY - 20);
        c.save();
        c.globalAlpha = Math.min(0.82, mgSt.smudge * 0.55);
        c.drawImage(CHEEPS_ART.booger(true), sx - 6, sy - 5);
        c.restore();
        if ((Math.floor(t * 6) & 1) === 0) {
          P.r(sx - 8, sy - 7, 3, 1, '#fff9c4'); P.r(sx - 8, sy - 7, 1, 3, '#fff9c4');
          P.r(sx + 6, sy - 7, 3, 1, '#fff9c4'); P.r(sx + 8, sy - 7, 1, 3, '#fff9c4');
          P.r(sx - 8, sy + 7, 3, 1, '#fff9c4'); P.r(sx - 8, sy + 5, 1, 3, '#fff9c4');
          P.r(sx + 6, sy + 7, 3, 1, '#fff9c4'); P.r(sx + 8, sy + 5, 1, 3, '#fff9c4');
        }
      }
      if (mgSt.boost > 0) {
        const pipY = Math.min(ch - 32, 300 + dy);
        const by = ch > 320 ? Math.min(ch - 32, pipY + 8) : 304;
        P.r(60, by, 60, 12, '#242c0c'); P.r(61, by + 1, 58, 10, '#4e5e1c'); P.r(62, by + 1, 56, 1, '#8ca040');
        // Animated pixel metronome triangle + swinging needle
        P.r(65, by + 8, 7, 2, '#d6e4a8'); P.r(66, by + 5, 5, 3, '#b8cc78'); P.r(67, by + 3, 3, 2, '#d6e4a8');
        const mAng = Math.floor(t * 10) & 3;
        const tipX = [66, 68, 70, 68][mAng];
        P.line(68, by + 8, tipX, by + 2, '#fff9c4'); P.p(tipX, by + 2, '#ffd23a');
        // Crisp 3x5 label: "X1.1"
        const dg = { X: [5, 5, 2, 5, 5], '1': [2, 6, 2, 2, 7], '.': [0, 0, 0, 0, 2], '2': [7, 1, 7, 4, 7] };
        const txt = 'X1.1', tx0 = 78, ty0 = by + 3;
        for (let i = 0; i < txt.length; i++) {
          const g0 = dg[txt[i]];
          for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if ((g0[r] >> (2 - q)) & 1) {
            P.p(tx0 + i * 4 + q, ty0 + r + 1, '#1d2408');
            P.p(tx0 + i * 4 + q, ty0 + r, '#fff9c4');
          }
        }
        // Subtle tempo chevron at right
        P.p(111, by + 4, '#ffd23a'); P.p(112, by + 5, '#ffd23a'); P.p(113, by + 6, '#ffd23a'); P.p(112, by + 7, '#ffd23a'); P.p(111, by + 8, '#ffd23a');
      }
    }
    // Race: translucent corner windshield splat w/ animated drip pixels & pulsing [TAP] ring (strictly outside lanes 60..120!)
    if (gid === 'race' && mgSt.smudge > 0) {
      const cx = mgSt.smudgeTarget === 0 ? 22 : 158;
      const cy = ch > 320 ? ch - 46 : ch - 34;
      const pulse = (Math.floor(t * 7) & 1);
      const drip = Math.floor(t * 4) % 3;
      c.save();
      c.globalAlpha = Math.min(0.85, 0.35 + mgSt.smudge * 0.25);
      P.ell(cx, cy, 8, 6, '#3a6e14');
      P.ell(cx, cy - 1, 7, 5, '#7ee028');
      P.ell(cx - 2, cy - 2, 3, 2, '#d8ff72');
      P.p(cx - 3, cy - 3, '#f2ffd0');
      P.r(cx - 3, cy + 5, 2, 2 + drip, '#7ee028');
      P.r(cx + 2, cy + 4, 2, 1 + ((drip + 1) % 3), '#9eff3a');
      c.globalAlpha = pulse ? 0.85 : 0.45;
      const rc = pulse ? '#ffffff' : '#74f0ff';
      P.r(cx - 10, cy - 8, 4, 1, rc); P.r(cx - 10, cy - 8, 1, 4, rc);
      P.r(cx + 7, cy - 8, 4, 1, rc); P.r(cx + 10, cy - 8, 1, 4, rc);
      P.r(cx - 10, cy + 8, 4, 1, rc); P.r(cx - 10, cy + 5, 1, 4, rc);
      P.r(cx + 7, cy + 8, 4, 1, rc); P.r(cx + 10, cy + 5, 1, 4, rc);
      c.restore();
    }
    if (!mgSt.active) {
      if (typeof UI !== 'undefined' && UI.mgBubble && UI.mgHideBubble) {
        if (mgSt.msgT > 0 && mgSt.msg) UI.mgBubble('cheeps', mgSt.msg, mgSt.lastBx, mgSt.lastBy);
        else UI.mgHideBubble('cheeps');
        if (mgSt.abMsgT > 0 && mgSt.abMsg) UI.mgBubble('abibyan', mgSt.abMsg, mgSt.lastAx, mgSt.lastAy);
        else UI.mgHideBubble('abibyan');
      }
      return;
    }

    // Compute smooth 4th-wall bezel entrance/meddle/exit position
    let px = mgSt.x, py = mgSt.y, alpha = 1, pawK = 0;
    const eEnd = mgSt.enterDur;
    const mEnd = eEnd + mgSt.meddleDur;
    if (mgSt.ph === 'enter') {
      const u = Math.min(1, mgSt.t / mgSt.enterDur), ke = easeOutBack(u);
      px = mgSt.ox + (mgSt.x - mgSt.ox) * ke;
      py = mgSt.oy + (mgSt.y - mgSt.oy) * ke;
      pawK = Math.max(0, (u - 0.35) / 0.65);
    } else if (mgSt.ph === 'meddle') {
      px = mgSt.x; py = mgSt.y;
      pawK = 1;
    } else if (mgSt.ph === 'exit') {
      const u = Math.min(1, (mgSt.t - mEnd) / mgSt.exitDur);
      if (u < 0.18) {
        const ru = u / 0.18;
        px = mgSt.x + (mgSt.ox > mgSt.x ? -3 : mgSt.ox < mgSt.x ? 3 : 0) * Math.sin(ru * Math.PI);
        py = mgSt.y - 3 * Math.sin(ru * Math.PI);
        pawK = 1 - ru * 0.35;
        alpha = 1;
      } else {
        const su = (u - 0.18) / 0.82, ke = easeIn(su);
        px = mgSt.x + (mgSt.ox - mgSt.x) * ke;
        py = mgSt.y + (mgSt.oy - mgSt.y) * ke;
        pawK = Math.max(0, 0.65 * (1 - su * 1.4));
        alpha = Math.max(0, 1 - Math.max(0, (su - 0.55) / 0.45));
      }
    }

    // 4th-wall reaching paw drawn from Cheeps's shoulder straight to the live minigame element
    const pt = mgSt.pawTarget || {
      x: gid === 'space' ? 148 : gid === 'gym' ? 160 : gid === 'stack' ? 90 : gid === 'bongo' ? 90 : gid === 'race' ? (mgSt.smudgeTarget === 0 ? 22 : 158) : 90,
      y: gid === 'space' ? (minY || 56) + 19 : gid === 'bongo' ? (ch > 320 ? 361 : 311) : gid === 'race' ? (ch > 320 ? ch - 46 : ch - 34) : py + 8,
    };
    const shX = px + (pt.x > px ? 8 : -8), shY = py - 14;
    if (pawK > 0.04) {
      const tx = shX + (pt.x - shX) * pawK;
      const ty = shY + (pt.y - shY) * pawK;
      c.save();
      c.globalAlpha = alpha;
      CHEEPS_ART.drawPawReach(c, P, shX, shY, tx, ty, pawK > 0.9, Math.floor(mgSt.t * 10) & 3);
      c.restore();
    }

    const pose = mgSt.ph === 'exit' ? 'flee' : mgSt.pose;
    const e = CHEEPS_ART.sprite({ pose, f: Math.floor(mgSt.t * 9) & 3 });
    mgSt.curPx = Math.round(px);
    mgSt.curPy = Math.round(py - 20);
    c.save();
    c.globalAlpha = alpha;
    if (gid === 'race') P.shadow(Math.round(px), Math.round(py) + 1, 10, 3, 0.36);
    c.drawImage(e.cv, Math.round(px - e.ox), Math.round(py - e.oy));
    if (mgSt.bonkable) {
      const rr = 14 + (Math.floor(t * 10) & 1);
      const rcx = Math.round(px), rcy = Math.round(py - 20);
      P.r(rcx - rr, rcy - rr, 4, 1, '#ffe866'); P.r(rcx - rr, rcy - rr, 1, 4, '#ffe866');
      P.r(rcx + rr - 3, rcy - rr, 4, 1, '#ffe866'); P.r(rcx + rr, rcy - rr, 1, 4, '#ffe866');
      P.r(rcx - rr, rcy + rr, 4, 1, '#ffe866'); P.r(rcx - rr, rcy + rr - 3, 1, 4, '#ffe866');
      P.r(rcx + rr - 3, rcy + rr, 4, 1, '#ffe866'); P.r(rcx + rr, rcy + rr - 3, 1, 4, '#ffe866');
    }
    if (mgSt.ph === 'enter') {
      const gx = Math.round(px + (px < 90 ? 12 : -12)), gy = Math.round(py - 16);
      const gc = (Math.floor(mgSt.t * 18) & 1) ? '#fff68a' : '#d8ff72';
      P.r(gx - 4, gy, 9, 1, gc);
      P.r(gx, gy - 4, 1, 9, gc);
      P.p(gx, gy, '#ffffff');
    }
    c.restore();

    if (typeof UI !== 'undefined' && UI.mgBubble && UI.mgHideBubble) {
      if (mgSt.msgT > 0 && mgSt.msg) {
        const bx = gid === 'bongo' ? (px < 90 ? 44 : 136) : mgSt.edge === 'top' ? (px < 90 ? px + 48 : px - 48) : px;
        const by = gid === 'space' ? Math.max((minY || 56) + 40, py + 12) : gid === 'bongo' ? Math.max((minY || 56) + 26, ch > 320 ? ch - 118 : ch - 96) : mgSt.edge === 'top' ? Math.max((minY || 56) + 24, py - 10) : Math.max((minY || 56) + 20, py - 48);
        mgSt.lastBx = bx; mgSt.lastBy = by;
        UI.mgBubble('cheeps', mgSt.msg, bx, by);
      } else {
        UI.mgHideBubble('cheeps');
      }
      if (mgSt.abMsgT > 0 && mgSt.abMsg) {
        const dyB = ch > 320 ? Math.round((ch - 320) * 0.65) : 0;
        const spSt = (gid === 'space' && typeof MINI !== 'undefined' && MINI.G && MINI.G.st) ? MINI.G.st() : null;
        const ax = gid === 'bongo' ? 90 : spSt ? Math.max(38, Math.min(142, Math.round(spSt.px))) : (px < 90 ? 128 : 52);
        const ay = spSt ? Math.max((minY || 56) + 28, Math.round(spSt.py) - 24) : gid === 'bongo' ? Math.max((minY || 56) + 26, 236 + dyB - 66) : mgSt.edge === 'bottom' ? (minY || 56) + 26 : Math.min(ch - 14, (minY || 56) + 52);
        mgSt.lastAx = ax; mgSt.lastAy = ay;
        UI.mgBubble('abibyan', mgSt.abMsg, ax, ay);
      } else {
        UI.mgHideBubble('abibyan');
      }
    }
  }

  return {
    SPOTS, SWITCH_AT, allSpots,
    active, inShower, showerDoor, getCollider, mirrorSprite,
    cooldown: () => ({ nextAmbushAt, nextLurkAt, t, baseRange: [COOLDOWN_MIN, COOLDOWN_MAX], lurkRange: [LURK_CD_MIN, LURK_CD_MAX], lurkWeight: LURK_SPAWN_WEIGHT }),
    trigger, triggerPrank, triggerLurk: startLurk, triggerWhisper, truceLeft, bond, shoo, recordShoo, bribeBanana, onVacuumStart, tap, clearAll, cancelPursuit, cancelDeferredSpeech, enqueueAbibyan, enqueueFriend, onLeaveHome, onRoomChange, update, positionUI, render,
    glassState: () => glassBooger ? Object.assign({}, glassBooger) : null,
    speechBusy: () => abQ.length > 0 || frQ.length > 0,
    deferredSpeech: () => abQ.length ? { kind: abQ[0].kind, room: abQ[0].room, beatLeft: abQ[0].beatLeft, sawSpeaking: abQ[0].sawSpeaking, queueLen: abQ.length } : null,
    friendHasBooger, cleanFriendBooger,
    pursuit: () => pursuit ? Object.assign({}, pursuit) : null,
    onRaidStart, raidTick, raidTap, raidClear, forceNextRaid,
    raidActive: () => !!(raid && raid.active),
    raidBusted: () => !!(raid && raid.busted),
    raidInfo: () => raid ? Object.assign({}, raid) : null,
    openDossier,
    state: () => st ? { room: st.room, spot: st.spot.id, ph: st.ph, act: st.act, target: st.target, x: Math.round(st.x), y: Math.round(st.y), alpha: Number((st.alpha || 1).toFixed(2)), didThrow: st.didThrow, isPursuit: !!st.isPursuit } : null,
    proj: () => proj ? { x: Math.round(proj.x), y: Math.round(proj.y), target: proj.target } : null,
    mg: {
      reset: mgReset,
      update: mgUpdate,
      draw: mgDraw,
      tap: mgTap,
      triggerNow: mgTriggerNow,
      state: () => mgSt ? { gid: mgSt.gid, active: mgSt.active, ph: mgSt.ph, mode: mgSt.mode, hazards: mgSt.hazards.length, smudge: mgSt.smudge, boost: mgSt.boost, meddled: !!mgSt.meddled, pawTarget: mgSt.pawTarget, curPx: mgSt.curPx, curPy: mgSt.curPy, bonkable: !!mgSt.bonkable, truceSkipped: !!mgSt.truceSkipped } : null,
      hazards: () => (mgSt ? mgSt.hazards : []),
      addHazard: (h) => { if (mgSt && h) mgSt.hazards.push(h); },
      setSmudge: (dur, lane) => { if (mgSt) { mgSt.smudge = Math.max(0, dur || 0); if (lane !== undefined) mgSt.smudgeTarget = lane; } },
      hitHazard: (i) => { if (mgSt && mgSt.hazards[i]) { mgSt.hazards.splice(i, 1); AUDIO.play('cheeps_splat'); } },
      consumePeel: () => { if (mgSt && mgSt.spawnPeel) { mgSt.spawnPeel = 0; return mgSt.smudgeTarget; } return -1; },
      boostOn: () => !!(mgSt && mgSt.boost > 0),
      smudgeLane: () => (mgSt && mgSt.smudge > 0 ? mgSt.smudgeTarget : -1),
      clearHazards: () => {
        if (!mgSt) return;
        const api = mgSt.lastApi;
        if (api && api.stars) {
          for (let i = 0; i < mgSt.hazards.length; i++) {
            const h = mgSt.hazards[i];
            api.stars(Math.round(h.x), Math.round(h.y), '#a8ff44', 4);
          }
        }
        mgSt.hazards = [];
      },
    },
  };
})();
