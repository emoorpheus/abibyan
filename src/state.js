'use strict';
// ===== Persistent game state & rules =====
const GAME = (() => {
  const TEST = typeof window !== 'undefined' && window.ABI_TEST ? window.ABI_TEST : null; // Round 14b: the test build (dist/abibyan-test.html)
  const KEY = TEST ? (TEST.key || 'martyn_tamagotchi_test_v1') : 'martyn_tamagotchi_v1';
  const BAK_KEY = KEY + '_bak';
  if (TEST && typeof window !== 'undefined' && window.addEventListener) window.addEventListener('hashchange', () => { if (/(^|[#&])fresh\b/.test(location.hash)) location.reload(); }); // Round 23: «#fresh» typed into an open test build
  // a friend: chats, duel wins/losses, special cooldown (ms timestamp); friendship points/level, mood (60 = calm; drifts back), discovered tastes, today's whim, chats today, treats in the last minutes
  const FDEF = () => ({ chat: 0, w: 0, l: 0, cd: 0, duelCd: 0, fp: 0, lv: 0, md: 60, mdAt: 0, known: {}, crave: null, cday: '', cn: 0, eat: [], gday: '', gn: 0 });
  const DEF = () => ({
    v: 9, name: 'Абибян', created: Date.now(), last: Date.now(), named: false, season: null /* Round 10 #8: { id, day } of the seasonal event going on */,
    coins: 60, xp: 0, lvl: 1, totalCoins: 0,
    st: { food: 70, fun: 75, energy: 85, clean: 80 }, kg: 1.28,
    inv: { milk: 3, puree: 1, banana: 2 }, tried: {},
    owned: {}, ownedC: {}, clothDirt: {},
    wear: { hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null },
    home: { items: { tv: 'none', pc: 'none', vacuum: 'none', linux: 'none' }, rackOpen: false }, phone: false, // Round 6 E: no computer at the start; the phone is bought in the tutorial
    room: 'zal', light: true, sleeping: false,
    best: { catch: 0, vine: 0, tsypa: 0, bongo: 0, gym: 0, stack: 0, super: 0, race: 0, space: 0, dig: 0, pong: 0, zuma: 0 },
    stats: { fed: 0, washed: 0, slept: 0, games: 0, bananas: 0, harvested: 0, petted: 0, mic: 0, photos: 0, boughtClothes: 0, boughtDecor: 0, maxKg: 1.28, wants: 0, levels: 0, tickled: 0, gameCoins: 0, watered: 0, tasks: 0, cloth: 0 },
    // growth: care points (pts), stage index in DATA.AGES, care today (capped), days with 30+ care
    grow: { pts: 0, stage: 0, seen: 0, day: '', today: 0, src: {}, capped: 0, days: 0, born: Date.now(), party: 0 }, // party: Round 17 — the growth party still to come (stage)
    tasks: { day: '', list: [], base: {}, bonus: 0 },
    ach: {}, daily: { last: '', streak: 0, best: 0 }, tree: { n: 2, t: Date.now(), water: 0 },
    want: null, nextWant: Date.now() + 90e3, settings: { sfx: true, music: true, voice: true, screenMode: 'stretch' }, hint: { ios: 0 }, tut: 0,
    outfits: [],
    // friends: chats, duel wins/losses, special cooldown (ms timestamp); visitAt = last visit start
    friends: { pusya: FDEF(), monty: FDEF(), mosq: FDEF(), zhuk: FDEF(), visitAt: 0, partyAt: 0, partyDay: '', heistLvl: { pusya: 1, mosq: 1, monty: 1 } },
    // Round 5 D: once-a-day gags (day strings): the coin in the sofa, the parcel at the door, the first (burnt) pancake, the desk stash
    gags: { sofa: '', parcel: '', blin: '', desk: '', seen: {}, where: {} },
    oven: null, // v92: real-time oven cooking { id: 'roast', startAt, readyAt, notified }
    laundry: null,
    // Round 16: the album moments already photographed (the photos themselves live under KEY + '_album', album.js)
    moments: {},
    tour: null, // Round 18: the weekly tournament (tour.js)
    // Round 22: the birthday present — gift: the day the box was opened, start: day 0 of «24 секрета», party/gifts: {year: day done},
    // found: {secret n: ms}, seen: the secrets hint said, more: the last day «new hearts» was told
    dasha: { gift: '', start: '', party: {}, gifts: {}, found: {}, seen: 0, more: '' },
    cheeps: { met: 0, encounters: 0, shooed: 0, boogers: 0, raidsBusted: 0, raidsDeflected: 0, furBooger: 0, clothBooger: 0, friendBoogers: {}, lastAt: 0, shooStreak: 0, bestStreak: 0, coinsRecovered: 0, lightsSaved: 0, glassCleaned: 0, mgShooed: 0, lureAt: 0, lurksFound: 0, cakesSaved: 0, bribes: 0, truceUntil: 0, boops: 0, vacShoos: 0, munchGiftAt: 0 },
    hidden: {},
    dailyGame: { day: '', gid: '', done: 0 },
    lastBackupAt: 0,
  });
  let S = DEF(); let storageOK = true; const listeners = [];
  let xpRem = 0, fpRem = 0;
  function deepMerge(base, o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return base;
    for (const k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k) || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const v = o[k], bv = base[k];
      if (bv && typeof bv === 'object' && !Array.isArray(bv)) {
        if (v && typeof v === 'object' && !Array.isArray(v)) deepMerge(bv, v);
      } else if (v !== undefined) {
        base[k] = v;
      }
    }
    return base;
  }
  // v1 saves (adult «Мартын») start the new growth path as a baby; coins, items and achievements stay
  function normCheeps(s) {
    if (!isPlainObj(s.cheeps)) s.cheeps = { met: 0, encounters: 0, shooed: 0, boogers: 0, raidsBusted: 0, raidsDeflected: 0, furBooger: 0, clothBooger: 0, friendBoogers: {}, lastAt: 0, shooStreak: 0, bestStreak: 0, coinsRecovered: 0, lightsSaved: 0, glassCleaned: 0, mgShooed: 0, lureAt: 0, lurksFound: 0, cakesSaved: 0, bribes: 0, truceUntil: 0, boops: 0, vacShoos: 0, munchGiftAt: 0 };
    for (const ck of ['met', 'encounters', 'shooed', 'boogers', 'raidsBusted', 'raidsDeflected', 'furBooger', 'clothBooger', 'lastAt', 'shooStreak', 'bestStreak', 'coinsRecovered', 'lightsSaved', 'glassCleaned', 'mgShooed', 'lureAt', 'lurksFound', 'cakesSaved', 'bribes', 'truceUntil', 'boops', 'vacShoos', 'munchGiftAt']) {
      if (!Number.isFinite(s.cheeps[ck]) || s.cheeps[ck] < 0) s.cheeps[ck] = 0;
    }
    if (!isPlainObj(s.cheeps.friendBoogers)) s.cheeps.friendBoogers = {};
    for (const fk in s.cheeps.friendBoogers) {
      if (!Number.isFinite(s.cheeps.friendBoogers[fk]) || s.cheeps.friendBoogers[fk] <= 0) delete s.cheeps.friendBoogers[fk];
    }
  }
  function migrate() {
    const v0 = S.v || 1; // the version the save came with (the steps below bump S.v)
    if ((S.v || 1) < 2) { if (S.name === 'Мартын') S.name = 'Абибян'; S.stats.maxKgA = S.stats.maxKg; S.kg = Math.max(DATA.KG0 * DATA.AGES[0].kg, S.kg * DATA.AGES[0].kg); S.inv.milk = (S.inv.milk || 0) + 3; S.grow.born = Date.now(); S.v = 3; }
    // v2 had 5 stages (baby, kid, teen, adult, legend); now 7 with a tiny newborn first: the old baby restarts as «Кроха», the others keep their stage; weight follows the new size
    const V4 = DATA.AGES_V4, v4 = (id) => V4.findIndex((a) => a.id === id);
    if (S.v === 2) { const OLD = [['newborn', 0.32], ['kid', 0.55], ['teen', 0.78], ['adult', 1], ['legend', 1]], G = S.grow, o = OLD[Math.max(0, Math.min(4, G.stage | 0))], n = v4(o[0]);
      S.kg *= V4[n].kg / o[1]; G.stage = n; G.seen = G.seen >= 0 ? v4(OLD[Math.max(0, Math.min(4, G.seen | 0))][0]) : n; if (G.seen > n) G.seen = n; S.v = 3; }
    // v3 → v4 (Round 6 E / Round 7): the computer they had stays (as the old one); the phone must be bought — the tutorial starts at that step
    if (S.v === 3) { const it = S.home.items; if (!it.pc || it.pc === 'none') it.pc = 'old'; S.phone = false; S.tut = TUT_AT('phone'); S.best.stack = S.best.stack || 0; S.v = 4; }
    // v4 → v5 (Round 8): 10 smaller stages — the stage is kept by its id, the weight follows the new size factor
    if (S.v === 4) { const G = S.grow, cl = (i) => Math.max(0, Math.min(V4.length - 1, i | 0)), o = V4[cl(G.stage)], n = DATA.AGE[o.id];
      S.kg *= DATA.AGES[n].kg / o.kg; G.stage = n; G.seen = G.seen >= 0 ? Math.min(n, DATA.AGE[V4[cl(G.seen)].id]) : n; S.v = 5; }
    if (!(S.grow.stage >= 0 && S.grow.stage < DATA.AGES.length)) S.grow.stage = 0;
    if (!(S.tut >= 0)) S.tut = 0;
    // the teddy bear left the bed (big carrot & pepper pillows live there now): refund it
    if (S.owned.teddy) { delete S.owned.teddy; S.coins += 90; refund += 90; }
    if (S.home.items.teddy) delete S.home.items.teddy;
    // the polka-dot kettle decor is gone: the kitchen has the real glass Polaris now (always there, it boils) → refund it
    // (only for saves from before v6 — since Round 9 #2 the kettle is bought again, and a bought one must survive every reload)
    if (v0 < 6) { if (S.owned.kettle) { delete S.owned.kettle; S.coins += 60; refund += 60; kettleRefund += 60; } delete S.home.items.kettle; }
    // Round 8 #2: the bought round rug is gone — the crochet mandala always lies in the zal now → refund it
    if (S.owned.rug) { delete S.owned.rug; S.coins += 80; refund += 80; rugRefund += 80; }
    delete S.home.items.rug;
    // v5 → v6 (Round 9 #2): the kettle, microwave, candles, guitar, vacuum, washer and the etagere's things are bought now — old saves keep them all
    if (S.v === 5) { ownAll(); S.v = 6; shopGift = true; }
    // v6 → v7 (Round 10 #3): the «Банан Лиза» painting, the wall carpet and the ficus left the hall and the shop → refund them
    if (v0 < 7) { for (const [id, c] of Object.entries(HALL10)) if (S.owned[id]) { delete S.owned[id]; S.coins += c; refund += c; hallRefund += c; } delete S.home.items.wallart; delete S.home.items.plant; }
    if (S.v === 6) S.v = 7;
    // v7 → v8 (Round 13): the tutorial got a tour after the phone — a save that had finished the old 4 steps is done, no tour
    if (S.v === 7) { if (S.tut >= 4) S.tut = DATA.TUT.length; S.v = 8; }
    // v8 → v9 (Round 44): screenMode defaults to 'stretch' (fullscreen game area on iOS/mobile without borders/textures)
    if (v0 < 9) {
      if (S.settings && S.settings.screenMode === 'fill') S.settings.screenMode = 'stretch';
      S.v = 9;
    }
    if (!S.settings || typeof S.settings !== 'object') S.settings = { sfx: true, music: true, voice: true, screenMode: 'stretch' };
    if (S.settings.voice === undefined) S.settings.voice = true;
    if (!S.settings.screenMode) S.settings.screenMode = 'stretch';
    if (!Number.isFinite(S.kg) || S.kg <= 0) S.kg = 1.28;
    if (!Number.isFinite(S.coins) || S.coins < 0) S.coins = 0;
    if (!Number.isFinite(S.lvl) || S.lvl < 1) S.lvl = 1;
    if (!S.home || typeof S.home !== 'object') S.home = { items: { tv: 'none', pc: 'none', vacuum: 'none', linux: 'none' } };
    if (!S.home.items || typeof S.home.items !== 'object') S.home.items = { tv: 'none', pc: 'none', vacuum: 'none', linux: 'none' };
    if (!S.st || typeof S.st !== 'object') S.st = { food: 70, fun: 75, energy: 85, clean: 80 };
    for (const k of ['food', 'fun', 'energy', 'clean']) S.st[k] = clamp(Number.isFinite(S.st[k]) ? S.st[k] : 75);
    if (!S.daily || typeof S.daily !== 'object') S.daily = { last: '', streak: 0, best: 0 };
    if (!S.tree || typeof S.tree !== 'object') S.tree = { n: 2, t: Date.now(), water: 0 };
    if (!S.friends || typeof S.friends !== 'object') S.friends = { pusya: FDEF(), monty: FDEF(), mosq: FDEF(), zhuk: FDEF(), visitAt: 0, partyAt: 0, partyDay: '', heistLvl: { pusya: 1, mosq: 1, monty: 1 } };
    if (!S.friends.heistLvl || typeof S.friends.heistLvl !== 'object') S.friends.heistLvl = { pusya: 1, mosq: 1, monty: 1 };
    for (const hk of ['pusya', 'mosq', 'monty']) { const hv = Math.round(Number(S.friends.heistLvl[hk])); S.friends.heistLvl[hk] = Number.isFinite(hv) ? Math.max(1, Math.min(6, hv)) : 1; }
    for (const id of DATA.FIDS) { const f = S.friends[id]; if (f && typeof f === 'object' && (!Number.isFinite(f.duelCd) || f.duelCd < 0)) f.duelCd = 0; }
    if (!S.wear || typeof S.wear !== 'object') S.wear = { hat: null, glasses: null, top: null, bottom: null, neck: null, feet: null };
    if (!S.inv || typeof S.inv !== 'object') S.inv = { milk: 3, puree: 1, banana: 2 };
    if (!S.owned || typeof S.owned !== 'object') S.owned = {};
    if (!S.ownedC || typeof S.ownedC !== 'object') S.ownedC = {};
    if (!S.gags || typeof S.gags !== 'object') S.gags = { sofa: '', parcel: '', blin: '', desk: '', seen: {}, where: {} };
    if (!S.dasha || typeof S.dasha !== 'object') S.dasha = { gift: '', start: '', party: {}, gifts: {}, found: {}, seen: 0, more: '' };
    if (!S.dailyGame || typeof S.dailyGame !== 'object') S.dailyGame = { day: '', gid: '', done: 0 };
    if (!Number.isFinite(S.lastBackupAt) || S.lastBackupAt < 0) S.lastBackupAt = 0;
    normCheeps(S);
    if (S.laundry && typeof S.laundry !== 'object') S.laundry = null;
    if (S.laundry && !['wash', 'sink', 'wet', 'drying'].includes(S.laundry.st)) S.laundry = null;
    if (!S.best || typeof S.best !== 'object') S.best = {};
    if (Object.prototype.hasOwnProperty.call(S.best, 'balloon')) {
      const oldB = Number(S.best.balloon), curT = Number(S.best.tsypa);
      S.best.tsypa = Math.max(Number.isFinite(curT) && curT > 0 ? curT : 0, Number.isFinite(oldB) && oldB > 0 ? oldB : 0);
      delete S.best.balloon;
    }
    for (const oldk of ['roofs', 'brick', 'palmdef', 'maze', 'merge', 'tetris', 'pinball', 'crypt', 'sling', 'chef', 'surf']) {
      if (Object.prototype.hasOwnProperty.call(S.best, oldk)) delete S.best[oldk];
    }
    for (const gk of ['catch', 'vine', 'tsypa', 'bongo', 'gym', 'stack', 'super', 'race', 'space', 'dig', 'pong', 'zuma']) {
      if (!Number.isFinite(S.best[gk]) || S.best[gk] < 0) S.best[gk] = 0;
    }
    if (S.ach && typeof S.ach === 'object') {
      if (Object.prototype.hasOwnProperty.call(S.ach, 'g_balloon')) {
        if (!S.ach.g_tsypa && S.ach.g_balloon) S.ach.g_tsypa = S.ach.g_balloon;
        delete S.ach.g_balloon;
      }
      for (const oldA of ['g_roofs', 'g_brick', 'g_palmdef', 'g_maze', 'g_merge', 'g_tetris', 'g_pinball', 'g_crypt', 'g_sling', 'g_chef', 'g_surf']) {
        if (Object.prototype.hasOwnProperty.call(S.ach, oldA)) delete S.ach[oldA];
      }
    }
    if (S.tour && ['sling', 'chef', 'surf'].includes(S.tour.gid)) S.tour = null;
    if (S.stats && !Number.isFinite(S.stats.wants)) S.stats.wants = 0;
    if (S.want === undefined || (S.want !== null && (typeof S.want !== 'object' || typeof S.want.type !== 'string'))) S.want = null;
    if (!Number.isFinite(S.nextWant)) S.nextWant = Date.now() + 90e3;
    if (!isPlainObj(S.hidden)) S.hidden = {};
    for (const did in DATA.DECOR) {
      const D = DATA.DECOR[did];
      if (!D || D.tech || D.fixed || D.kind !== 'item') { delete S.hidden[did]; continue; }
      if (S.owned && S.owned[did]) {
        if (S.hidden[did]) {
          if (S.home.items[D.key] === D.v) delete S.home.items[D.key];
        } else if (S.home.items[D.key] === undefined) {
          S.hidden[did] = 1;
        }
      } else {
        delete S.hidden[did];
      }
    }
    if (S.tour && S.tour.gid === 'balloon') S.tour.gid = 'tsypa';
    if (S.tour && S.tour.res && S.tour.res.gid === 'balloon') S.tour.res.gid = 'tsypa';
    const deadTour = new Set(['roofs', 'brick', 'palmdef', 'maze', 'merge', 'tetris', 'pinball', 'crypt']);
    if (S.tour && deadTour.has(S.tour.gid)) S.tour = null;
    if (S.tour && S.tour.res && deadTour.has(S.tour.res.gid)) S.tour.res = null;
    migrateOutfits();
    flat();
  }
  const HALL10 = { art_painting: 70, art_carpet: 160, plant: 60 };
  function ownAll() { const it = S.home.items; for (const id of DATA.BOUGHT9) { const D = DATA.DECOR[id]; if (!D) continue; S.owned[id] = 1; it[D.key] = D.v; } it.vacuum = 'basic'; it.linux = 'tvbox'; }
  // the house became the real flat: new room ids; wallpapers, floors, sofas, pool and grill are refunded; plasma owners get the TCL
  const ROOM_OF = { living: 'hall', yard: 'balcony', bed: 'zal' }, GONE = ['sofa', 'pool', 'grill', 'cactus', 'clock', 'disco', 'poster', 'nightlight', 'garland', 'fern'];
  const TV_OF = { plasma: 'tcl', big: 'digma', crt: 'none' }; // the 3-step TVs became 5 real models; the start has no TV at all (the old CRT is gone)
  const REFUND = { wall_banana: 90, wall_hearts: 100, wall_plaid: 110, wall_jungle: 120, wall_sovok: 150, wall_space: 180, floor_lino: 80, floor_checker: 90, floor_parquet: 100, floor_carpet: 120, sofa_leather: 220, sofa_banana: 300, pool: 220, grill: 260 };
  function flat() {
    const it = S.home.items; if (TV_OF[it.tv]) it.tv = TV_OF[it.tv]; S.room = ROOM_OF[S.room] || S.room; if (!DATA.ROOMS.some((r) => r.id === S.room)) S.room = 'zal';
    if (it.vacuum === 1 || it.vacuum === true || (S.owned.vacuum && (!it.vacuum || it.vacuum === 'none'))) it.vacuum = 'basic';
    if (it.linux === 1 || it.linux === true || (S.owned.linux && (!it.linux || it.linux === 'none'))) it.linux = 'tvbox';
    delete S.owned.vacuum; delete S.owned.linux;
    for (const id of Object.keys(S.owned)) { if (DATA.DECOR[id]) continue; if (id === 'tv_plasma' && UP_STEP('tv', it.tv) <= 0) it.tv = 'tcl'; const c = REFUND[id] || 0; S.coins += c; refund += c; if (c) flatRefund += c; delete S.owned[id]; }
    for (const k of GONE) delete it[k]; delete S.home.wall; delete S.home.floor;
    for (const k in DATA.UPGRADES) if (UP_STEP(k, it[k]) < 0) it[k] = DATA.UPGRADES[k].steps[0].v;
  }
  // ---- Round 6 E / Round 7 #4: phone, computers, the tutorial; every game is locked until the tutorial is done AND the phone is bought ----
  const TUT_AT = (id) => Math.max(0, DATA.TUT.findIndex((q) => q.id === id));
  const hasPhone = () => !!S.phone, tutDone = () => S.tut >= DATA.TUT.length, gamesOpen = () => hasPhone() && S.tut > TUT_AT('play'); // Round 13: the games open after the phone step, the tour does not lock them
  const devLvl = () => Math.max(0, DATA.DEVS.indexOf(S.home.items.pc)); // the best computer: 0 = none (only the phone), 1 old, 2 laptop, 3 tower
  const gameDev = (gid) => { const g = DATA.GAMES.find((x) => x.id === gid); return g ? g.dev || 'phone' : 'phone'; };
  const devOK = (gid) => { const d = gameDev(gid); if (DATA.CONSOLES.includes(d)) return placed(d) && hasUp('tv'); /* Round 7 #6: a console game needs its console and the TV */ return d === 'phone' ? hasPhone() : devLvl() >= DATA.DEVS.indexOf(d); };
  const canPlay = (gid) => { const g = DATA.GAMES.find((x) => x.id === gid); return !!g && gamesOpen() && devOK(gid) && ageOK(g); };
  function buyPhone() { if (S.phone || S.coins < DATA.PHONE.price) return false; S.phone = true; spend(DATA.PHONE.price); /* phone first: spend → refresh → TUT.check must not see «no phone, short of coins» and gift */ S.stats.boughtDecor++; addXP(5); emit('home'); save(true); checkAch(); return true; }
  function tutSet(i) { S.tut = Math.max(0, Math.min(DATA.TUT.length, i)); save(true); }
  const UP_STEP = (k, v) => DATA.UPGRADES[k].steps.findIndex((s) => s.v === v);
  function upgradeInfo(k) { const U = DATA.UPGRADES[k], i = Math.max(0, UP_STEP(k, S.home.items[k])); return { U, i, n: U.steps.length, cur: U.steps[i], next: U.steps[i + 1] || null }; }
  const hasUp = (k) => !upgradeInfo(k).cur.none; // false while the upgrade is still at its «nothing yet» step (no TV)
  function upgrade(k) { const u = upgradeInfo(k), nx = u.next; if (!nx || S.lvl < nx.lvl || !spend(nx.price)) return false; S.home.items[k] = nx.v; S.stats.boughtDecor++; addXP(5); emit('home'); save(); checkAch(); return true; }
  let refund = 0, flatRefund = 0, kettleRefund = 0, rugRefund = 0, hallRefund = 0, shopGift = false; const takeRefund = () => { const r = { sum: refund, flat: flatRefund, kettle: kettleRefund, rug: rugRefund, hall: hallRefund, shop: shopGift }; refund = 0; flatRefund = 0; kettleRefund = 0; rugRefund = 0; hallRefund = 0; shopGift = false; return r; };
  // saved dictionaries replace the defaults (otherwise eaten starter food would come back on reload)
  function fromSave(o) { S = deepMerge(DEF(), o); if (o.inv) S.inv = Object.assign({}, o.inv); if (o.home && o.home.items) S.home.items = Object.assign({}, o.home.items); if (!S.clothDirt || typeof S.clothDirt !== 'object') S.clothDirt = {}; xpRem = 0; fpRem = 0; S.v = o.v || 1; }
  function load() {
    // Round 23: «abibyan-test.html#fresh» — the test build starts over (the gift box, her party again); the real save is never touched
    if (TEST && typeof location !== 'undefined' && /(^|[#&])fresh\b/.test(location.hash)) { try { localStorage.removeItem(KEY); localStorage.removeItem(BAK_KEY); localStorage.removeItem(KEY + '_album'); } catch (e) { } try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
    if (TEST && TEST.resetToken) {
      try {
        const tokKey = (TEST.key && TEST.key !== 'martyn_tamagotchi_test_v1') ? ('abi_test_token_' + TEST.key) : 'abi_test_token';
        if (localStorage.getItem(tokKey) !== TEST.resetToken) {
          localStorage.removeItem(KEY); localStorage.removeItem(BAK_KEY); localStorage.removeItem(KEY + '_album');
          localStorage.setItem(tokKey, TEST.resetToken);
        }
      } catch (e) { }
    }
    let raw = null, loadedOk = false, restoredBak = false;
    try { raw = localStorage.getItem(KEY); } catch (e) { storageOK = false; }
    if (raw) {
      try {
        const o = JSON.parse(raw);
        if (isPlainObj(o)) { fromSave(o); loadedOk = true; }
      } catch (e) { console.error('Bad save JSON', e); }
    }
    if (!loadedOk) {
      try {
        const braw = localStorage.getItem(BAK_KEY);
        if (braw) {
          const bo = JSON.parse(braw);
          if (isPlainObj(bo)) { fromSave(bo); loadedOk = true; restoredBak = true; console.warn('Restored save from backup mirror'); }
        }
      } catch (e) { console.error('Bad backup save JSON', e); }
    }
    migrate(); clampClock(); checkTreeGrow(); tasksRoll(); checkMenuReward(true);
    if (restoredBak) { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; } catch (e) { } }
    else if (loadedOk) { try { localStorage.setItem(BAK_KEY, JSON.stringify(S)); } catch (e) { } }
    if (TEST && TEST.coins && !(S.coins >= TEST.coins)) S.coins = TEST.coins; if (TEST && TEST.top) testTop(); return S;
  }
  // Round 15b #1: the test build — the top level any shop item asks for and the last growth stage («Легенда»), so everything is unlocked
  function testTop() {
    let mx = 1; const walk = (o, d) => { if (!o || typeof o !== 'object' || d > 4) return; for (const k in o) { if (k === 'lvl' && typeof o[k] === 'number') mx = Math.max(mx, o[k]); else walk(o[k], d + 1); } };
    walk([DATA.FOODS, DATA.CLOTHES, DATA.DECOR, DATA.UPGRADES, DATA.GAMES], 0); if (!(S.lvl >= mx)) { S.lvl = mx; S.xp = 0; }
    const G = S.grow, last = DATA.AGES.length - 1, A = DATA.AGES[last]; if (G.stage < last) { const k0 = (DATA.AGES[G.stage] || DATA.AGES[0]).kg; G.stage = last; G.seen = last; S.kg *= A.kg / k0; }
    G.pts = Math.max(G.pts || 0, A.pts); G.days = Math.max(G.days || 0, A.days);
    if (TEST && TEST.skipGift) {
      S.phone = true;
      S.tut = Math.max(S.tut || 0, DATA.TUT.length);
      for (const id in DATA.DECOR) {
        const d = DATA.DECOR[id];
        S.owned[id] = 1;
        if (d.key && S.home.items[d.key] === undefined && !(S.hidden && S.hidden[id])) S.home.items[d.key] = d.v;
      }
      for (const k in DATA.UPGRADES) {
        const steps = DATA.UPGRADES[k].steps;
        if (!S.home.items[k] || S.home.items[k] === 'none') S.home.items[k] = steps[steps.length - 1].v;
      }
      for (const id in DATA.CLOTHES) S.ownedC[id] = 1;
      const hash = typeof location !== 'undefined' ? (location.hash || '') : '';
      if (!/(^|[#&])gift\b/.test(hash)) {
        S.named = true; S.name = S.name || 'Абибян';
        const td = dayStr(new Date());
        if (!S.dasha || typeof S.dasha !== 'object') S.dasha = { gift: '', start: '', party: {}, gifts: {}, found: {}, seen: 0, more: '' };
        normCheeps(S);
        if (!S.dasha.gift) S.dasha.gift = td;
        if (!S.dasha.start) S.dasha.start = td;
        if (!S.dasha.party || typeof S.dasha.party !== 'object') S.dasha.party = {};
        if (!/bday/.test(hash)) {
          const yr = new Date().getFullYear();
          S.dasha.party[yr] = S.dasha.party[yr] || td;
        }
        if (!S.daily || !S.daily.last) S.daily = { last: td, streak: 1, best: 1 };
      }
    }
  }
  let saveT = 0; function save(force) { const n = Date.now(); if (!force && n - saveT < 1500) return; saveT = n; S.last = n; try { const json = JSON.stringify(S); localStorage.setItem(KEY, json); storageOK = true; try { localStorage.setItem(BAK_KEY, json); } catch (e2) { } } catch (e) { storageOK = false; } }
  // portable save transfer: compact snapshot + ABIBYAN2 (deflate-raw) + ABIBYAN1 fallback + .txt file
  const b64e = (str) => { const b = new TextEncoder().encode(str); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); };
  const b64d = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  const u8ToB64u = (u8) => { let r = ''; for (let i = 0; i < u8.length; i += 0x8000) r += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(r).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const b64uToU8 = (s) => { const p = s.replace(/-/g, '+').replace(/_/g, '/'); const pad = p.length % 4 ? '='.repeat(4 - p.length % 4) : ''; return Uint8Array.from(atob(p + pad), (c) => c.charCodeAt(0)); };
  function compactSaveSnapshot() {
    save(true);
    const cp = JSON.parse(JSON.stringify(S));
    if (cp.dasha) delete cp.dasha.key;
    if (isPlainObj(cp.st)) for (const k in cp.st) if (Number.isFinite(cp.st[k])) cp.st[k] = Math.round(cp.st[k] * 100) / 100;
    if (Number.isFinite(cp.kg)) cp.kg = Math.round(cp.kg * 100) / 100;
    if (isPlainObj(cp.ach)) for (const k in cp.ach) if (cp.ach[k]) cp.ach[k] = 1;
    if (isPlainObj(cp.clothDirt)) for (const k in cp.clothDirt) if (!(cp.clothDirt[k] > 0)) delete cp.clothDirt[k];
    if (isPlainObj(cp.hidden)) for (const k in cp.hidden) if (!cp.hidden[k]) delete cp.hidden[k];
    if (isPlainObj(cp.inv)) for (const k in cp.inv) if (!(cp.inv[k] > 0)) delete cp.inv[k];
    if (Array.isArray(cp.outfits)) {
      for (const o of cp.outfits) if (o && isPlainObj(o.wear)) {
        for (const sl in o.wear) if (!o.wear[sl]) delete o.wear[sl];
      }
    }
    return cp;
  }
  function exportCode() { return 'ABIBYAN1:' + b64e(JSON.stringify(compactSaveSnapshot())); }
  async function exportCodeAsync() {
    const json = JSON.stringify(compactSaveSnapshot());
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const w = cs.writable.getWriter();
        w.write(new TextEncoder().encode(json));
        w.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        return 'ABIBYAN2:' + u8ToB64u(new Uint8Array(buf));
      } catch (e) { }
    }
    return 'ABIBYAN1:' + b64e(json);
  }
  async function exportFileAsync() {
    const code = await exportCodeAsync();
    const name = 'abibyan-save-' + dayStr(new Date()) + '.txt';
    let file = null;
    try { file = new File([code], name, { type: 'text/plain;charset=utf-8' }); } catch (e) { }
    return { code, name, file };
  }
  function isPlainObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function applyImportedObj(o) {
    if (!isPlainObj(o) || !Number.isFinite(o.coins) || o.coins < 0 || !Number.isFinite(o.kg) || o.kg <= 0 || !isPlainObj(o.st)) return false;
    for (const k of ['food', 'fun', 'energy', 'clean']) { if (o.st[k] !== undefined && !Number.isFinite(o.st[k])) return false; }
    for (const k of ['grow', 'home', 'friends', 'stats', 'wear', 'inv', 'owned', 'ownedC', 'tasks', 'tree', 'daily', 'dailyGame', 'best', 'ach', 'gags', 'settings', 'dasha', 'cheeps', 'clothDirt', 'hidden']) { if (o[k] !== undefined && !isPlainObj(o[k])) return false; }
    if (o.lastBackupAt !== undefined && (!Number.isFinite(o.lastBackupAt) || o.lastBackupAt < 0)) return false;
    if (o.home && o.home.items !== undefined && !isPlainObj(o.home.items)) return false;
    if (o.tasks && o.tasks.list !== undefined && !Array.isArray(o.tasks.list)) return false;
    if (o.outfits !== undefined && !Array.isArray(o.outfits)) return false;
    if (o.oven !== undefined && o.oven !== null && !isPlainObj(o.oven)) return false;
    if (o.laundry !== undefined && o.laundry !== null && (!isPlainObj(o.laundry) || typeof o.laundry.st !== 'string')) o.laundry = null;
    if (o.want !== undefined && o.want !== null && !isPlainObj(o.want)) return false;
    if (o.lvl !== undefined && (!Number.isFinite(o.lvl) || o.lvl < 1)) return false;
    if (o.xp !== undefined && (!Number.isFinite(o.xp) || o.xp < 0)) return false;
    if (o.v !== undefined && (!Number.isFinite(o.v) || o.v < 1 || o.v > 99)) return false;
    if (o.name !== undefined && typeof o.name !== 'string') return false;
    const prev = S;
    try {
      fromSave(o);
      for (const k of ['food', 'fun', 'energy', 'clean']) S.st[k] = clamp(Number.isFinite(S.st[k]) ? S.st[k] : 75);
      S.name = String(S.name || 'Абибян').trim().slice(0, 14) || 'Абибян';
      migrate(); clampClock(); checkTreeGrow(); tasksRoll(); checkMenuReward(true); S.last = Date.now(); saveT = 0; save(true); return storageOK;
    } catch (e) { S = prev; return false; }
  }
  function importCode(code) {
    const raw = String(code || '').trim();
    if (raw.startsWith('{')) {
      try { return applyImportedObj(JSON.parse(raw)); } catch (e) { return false; }
    }
    const m = raw.replace(/\s+/g, '').match(/^(?:ABIBYAN1|MARTYN1):([A-Za-z0-9+/=]+)$/); if (!m) return false;
    let o; try { o = JSON.parse(b64d(m[1])); } catch (e) { return false; }
    return applyImportedObj(o);
  }
  async function importCodeAsync(code) {
    const raw = String(code || '').trim();
    const m2 = raw.replace(/\s+/g, '').match(/^ABIBYAN2:([A-Za-z0-9\-_=]+)$/);
    if (m2) {
      if (typeof DecompressionStream !== 'function') return false;
      try {
        const ds = new DecompressionStream('deflate-raw');
        const w = ds.writable.getWriter();
        w.write(b64uToU8(m2[1]));
        w.close();
        const txt = await new Response(ds.readable).text();
        return applyImportedObj(JSON.parse(txt));
      } catch (e) { return false; }
    }
    return importCode(raw);
  }
  function reset() { S = DEF(); xpRem = 0; fpRem = 0; try { localStorage.removeItem(KEY); localStorage.removeItem(BAK_KEY); localStorage.removeItem(KEY + '_album'); } catch (e) { } save(true); emit('reset'); }
  const on = (fn) => listeners.push(fn); function emit(ev, a) { for (const fn of listeners) try { fn(ev, a); } catch (e) { console.error(e); } }
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  // decay per hour while awake (energy decay increased to 18 per hour)
  const RATE = { food: 20, fun: 16, energy: 18, clean: 11 };
  const CLOTH_RATE = { top: 20, bottom: 22, feet: 26, neck: 14, hat: 10, glasses: 8 };
  const DIRT_TIERS = [10, 32, 60, 82];
  function clothDirt(id) { return S.clothDirt ? Math.round(S.clothDirt[id] || 0) : 0; }
  function clothDirtTier(id) { const v = S.clothDirt ? (S.clothDirt[id] || 0) : 0; let t = 0; for (let i = 0; i < DIRT_TIERS.length; i++) if (v >= DIRT_TIERS[i]) t = i + 1; return t; }
  function isClothDirty(id) { return !!(S.ownedC && S.ownedC[id] && S.clothDirt && (S.clothDirt[id] || 0) >= DIRT_TIERS[0]); }
  function wornDirtAvg() { let sum = 0, n = 0; for (const sl in S.wear) { const id = S.wear[sl]; if (id && S.ownedC[id]) { sum += (S.clothDirt && S.clothDirt[id] || 0) / 100; n++; } } return n ? sum / n : 0; }
  function soilCloth(id, amt, silent) {
    if (!id || !S.ownedC[id] || !(amt > 0)) return false;
    if (!S.clothDirt) S.clothDirt = {};
    const prevT = clothDirtTier(id);
    S.clothDirt[id] = Math.round(clamp((S.clothDirt[id] || 0) + amt) * 100) / 100;
    if (!silent && clothDirtTier(id) !== prevT) emit('wear');
    return true;
  }
  function bonuses(wearOverride) {
    const caps = (DATA && DATA.BONUS_CAPS) || {};
    const raw = {};
    for (const k in caps) raw[k] = 0;
    const sources = { tech: [], home: [], clothes: [], sets: [] };
    const addPerk = (perk, bucket, label) => {
      if (!perk) return;
      for (const k in perk) {
        const v = Number(perk[k]);
        if (v > 0) raw[k] = (raw[k] || 0) + v;
      }
      if (bucket && label) bucket.push({ label, perk });
    };
    const it = (S.home && S.home.items) || {};
    for (const uk in DATA.UPGRADES) {
      const info = upgradeInfo(uk);
      if (info && info.cur && !info.cur.none && info.cur.perk) {
        addPerk(info.cur.perk, sources.tech, info.cur.name);
      }
    }
    for (const did in DATA.DECOR) {
      const D = DATA.DECOR[did];
      if (!D || !D.perk) continue;
      if (S.owned && S.owned[did]) {
        addPerk(D.perk, D.tech ? sources.tech : sources.home, D.name);
      }
    }
    const wearMap = wearOverride || (S.wear || {});
    const wornAllIds = new Set();
    const cleanWornIds = new Set();
    const dirtyWorn = [];
    for (const sl in DATA.SLOTS) {
      const cid = wearMap[sl];
      if (!cid || !(S.ownedC && S.ownedC[cid])) continue;
      wornAllIds.add(cid);
      const C = DATA.CLOTHES[cid];
      if (isClothDirty(cid)) {
        dirtyWorn.push({ id: cid, name: (C && C.name) || cid, slot: sl });
        continue;
      }
      cleanWornIds.add(cid);
      if (C && C.perk) addPerk(C.perk, sources.clothes, C.name);
    }
    const sets = {};
    const activeSets = [];
    if (Array.isArray(DATA.SETS)) {
      for (const st of DATA.SETS) {
        const owned = st.items.filter((id) => !!(S.ownedC && S.ownedC[id])).length;
        const wornTotal = st.items.filter((id) => wornAllIds.has(id)).length;
        const worn = st.items.filter((id) => cleanWornIds.has(id)).length;
        const dirtyCount = wornTotal - worn;
        let tier = null;
        for (const t of st.tiers) if (worn >= t.need) tier = t;
        sets[st.id] = { owned, worn, wornTotal, dirtyCount, total: st.items.length, tier };
        if (tier && tier.perk) {
          addPerk(tier.perk, sources.sets, st.name + ' (' + worn + '/' + st.items.length + ')');
          activeSets.push({ id: st.id, name: st.name, worn, total: st.items.length, tier });
        }
      }
    }
    const vals = {};
    for (const k in caps) {
      vals[k] = Math.round(Math.min(caps[k], Math.max(0, raw[k] || 0)) * 10000) / 10000;
    }
    vals.totalConsoleEase = Math.round(Math.min(caps.consoleEase || 0.22, (vals.gameEase || 0) + (vals.consoleEase || 0)) * 10000) / 10000;
    return { vals, raw, caps, sets, activeSets, sources, dirtyWorn };
  }
  function wearSet(setId) {
    const st = Array.isArray(DATA.SETS) && DATA.SETS.find((x) => x.id === setId);
    if (!st) return false;
    if (!st.items.every((id) => !!(S.ownedC && S.ownedC[id]))) return false;
    for (const id of st.items) {
      const C = DATA.CLOTHES[id];
      if (C) S.wear[C.slot] = id;
    }
    S.stats.cloth = (S.stats.cloth || 0) + 1;
    emit('wear');
    save(true);
    const b = bonuses();
    return { set: st, tier: (b.sets[st.id] && b.sets[st.id].tier) || null };
  }
  function soilWorn(base = 8) {
    const dirtK = 1 - bonuses().vals.clothDirt;
    let ch = false;
    for (const sl in CLOTH_RATE) {
      const id = S.wear[sl]; if (!id || !S.ownedC[id]) continue;
      if (soilCloth(id, base * (CLOTH_RATE[sl] / 20) * dirtK, true)) ch = true;
    }
    if (ch) emit('wear');
    return ch;
  }
  function dirtyClothes() {
    const worn = new Set(Object.values(S.wear || {}).filter(Boolean));
    return Object.keys(S.ownedC || {}).filter((id) => isClothDirty(id)).sort((a, b) => {
      const wa = worn.has(a) ? 1 : 0, wb = worn.has(b) ? 1 : 0;
      if (wa !== wb) return wb - wa;
      return clothDirt(b) - clothDirt(a);
    });
  }
  function wornDirt() {
    const out = {}; let any = false;
    for (const sl in S.wear) { const id = S.wear[sl], qt = id && S.ownedC[id] ? clothDirtTier(id) : 0; if (qt) { out[sl] = qt; any = true; } }
    return any ? out : null;
  }
  function washClothes(ids) {
    if (!S.clothDirt) { S.clothDirt = {}; return 0; }
    const all = !Array.isArray(ids), list = all ? Object.keys(S.clothDirt) : ids;
    let n = 0;
    for (const id of list) { if (S.clothDirt[id] > 0) n++; delete S.clothDirt[id]; }
    if (all) S.clothDirt = {};
    const hadBooger = !!(S.cheeps && S.cheeps.clothBooger);
    if (S.cheeps) S.cheeps.clothBooger = 0;
    emit('wear'); save();
    if (hadBooger && typeof HOME !== 'undefined' && HOME.onBoogerCleaned) HOME.onBoogerCleaned();
    return n;
  }
  // tree growth: depends on treeStage (max 1..3), 60 min normal / 35 min watered
  function tickTree() {
    if (!S || !S.tree) return;
    const maxN = treeMax();
    const per = (Date.now() < S.tree.water ? 35 : 60) * 60e3;
    while (S.tree.n < maxN && Date.now() - S.tree.t > per) { S.tree.n++; S.tree.t += per; }
    if (S.tree.n >= maxN) S.tree.t = Date.now();
  }
  function simulate(dtSec, offline) {
    const h = dtSec / 3600, cAvg = wornDirtAvg(), b = bonuses().vals;
    for (const k in RATE) {
      let r = RATE[k];
      if (k === 'energy' && S.sleeping) r = offline ? -55 * (1 + b.sleepRec) : 0;
      else if (k === 'fun' && S.sleeping) r *= 0.3;
      else if (k === 'food' && S.sleeping) r *= 0.5;
      else if (k === 'fun' || k === 'clean' || (k === 'energy' && !S.sleeping)) r *= (1 - b.moodSlow);
      if (k === 'clean' && cAvg > 0.12) r *= 1 + 0.45 * cAvg;
      let v = S.st[k] - r * h; if (offline) v = Math.max(Math.min(S.st[k], 12), v); S.st[k] = clamp(v);
    }
    // worn clothes periodically get dirty (much slower during sleep; dirty fur transfers faster)
    const sleepK = S.sleeping ? 0.15 : 1, muddy = !S.sleeping && S.st.clean < 40 ? 6 : 0, dirtK = 1 - b.clothDirt;
    let clothCh = false;
    for (const sl in CLOTH_RATE) {
      const id = S.wear[sl]; if (!id || !S.ownedC[id]) continue;
      if (!S.clothDirt) S.clothDirt = {};
      const prevT = clothDirtTier(id), cur = S.clothDirt[id] || 0;
      const add = (CLOTH_RATE[sl] + ((sl === 'top' || sl === 'bottom' || sl === 'neck') ? muddy : 0)) * sleepK * dirtK * h;
      let nv = clamp(cur + add); if (offline) nv = Math.max(cur, Math.min(cur < 75 ? 75 : cur, nv));
      if (nv > 0) S.clothDirt[id] = Math.round(nv * 100) / 100;
      if (clothDirtTier(id) !== prevT) clothCh = true;
    }
    if (clothCh) emit('wear');
    // slow natural weight loss
    S.kg = Math.max(DATA.KG0 * kgK(), S.kg - 0.05 * kgK() * h * (S.st.food < 40 ? 2 : 1));
    tickTree();
  }
  function clampClock() {
    const n = Date.now();
    if (S.created > n) S.created = n;
    if (S.last > n) S.last = n;
    if (S.nextWant > n + 15 * 60e3) S.nextWant = n + 90e3;
    if (S.want && S.want.until > n + 15 * 60e3) S.want.until = n + 10 * 60e3;
    if (S.tree) {
      if (S.tree.t > n) S.tree.t = n;
      if (S.tree.water > n + 2 * 3600e3) S.tree.water = n + 2 * 3600e3;
    }
    if (S.friends) {
      if (S.friends.visitAt > n) S.friends.visitAt = n;
      if (S.friends.partyAt > n) S.friends.partyAt = n;
      if (S.friends.heistAt > n) S.friends.heistAt = n;
      if (S.friends.mosqOutAt > n) S.friends.mosqOutAt = n;
      if (S.friends.montyOutAt > n) S.friends.montyOutAt = n;
      for (const id of DATA.FIDS) {
        const f = S.friends[id];
        if (!f || typeof f !== 'object') continue;
        if (f.mdAt > n) f.mdAt = n;
        const maxCd = ((DATA.FRIENDS[id] && DATA.FRIENDS[id].sp && DATA.FRIENDS[id].sp.cd) || 3600) * 1000;
        if (f.cd > n + maxCd) f.cd = n + maxCd;
        const maxDuelCd = DATA.DUEL_CD || 3600e3;
        if (f.duelCd > n + maxDuelCd) f.duelCd = n + maxDuelCd;
      }
    }
    if (S.oven && typeof S.oven === 'object') {
      if (S.oven.startAt > n) S.oven.startAt = n;
      if (S.oven.readyAt > n + OVEN_MS) S.oven.readyAt = n + OVEN_MS;
    }
    if (S.laundry && typeof S.laundry === 'object') {
      const maxDur = S.laundry.st === 'drying' ? DRY_MS : S.laundry.st === 'sink' ? SINK_WASH_MS : S.laundry.st === 'wash' ? WASH_MS : 0;
      if (S.laundry.startAt > n) S.laundry.startAt = n;
      if (S.laundry.readyAt > n + maxDur) S.laundry.readyAt = n + maxDur;
    }
    if (S.cheeps && typeof S.cheeps === 'object') {
      if (S.cheeps.truceUntil > n + 10 * 60e3) S.cheeps.truceUntil = n + 5 * 60e3;
      if (S.cheeps.lureAt > n) S.cheeps.lureAt = n;
      if (S.cheeps.lastAt > n) S.cheeps.lastAt = n;
      if (S.cheeps.munchGiftAt > n) S.cheeps.munchGiftAt = n;
    }
    S.lastBackupAt = Math.min(S.lastBackupAt || 0, n);
  }
  function catchUp() {
    clampClock();
    const now = Date.now(), dt = Math.min(7 * 86400, Math.max(0, (now - S.last) / 1000));
    S.last = now;
    if (dt > 5) simulate(dt, true);
    if (S.sleeping && dt > 30) { S.stats.slept += Math.min(dt, 12 * 3600); care(Math.min(15, dt / 60), 'sleep'); }
    return dt;
  }
  // ---- economy ----
  function addCoins(n, why) { if (n <= 0) return; S.coins += n; S.totalCoins += n; emit('coins', { n, why }); checkAch(); save(); }
  function spend(n) { if (S.coins < n) return false; S.coins -= n; emit('coins', { n: -n }); save(); return true; }
  function addXP(n) {
    if (n > 0) {
      const xb = bonuses().vals.xpBoost;
      if (xb > 0) {
        const exact = n * (1 + xb) + xpRem;
        n = Math.floor(exact + 1e-6);
        xpRem = Math.max(0, exact - n);
      }
    }
    S.xp += n; let up = false; while (S.xp >= DATA.xpNeed(S.lvl)) { S.xp -= DATA.xpNeed(S.lvl); S.lvl++; up = true; S.coins += 10; S.totalCoins += 10; } if (up) { emit('levelup', S.lvl); checkAch(); } emit('xp'); save();
  }
  function stat(k, d) { S.st[k] = clamp(S.st[k] + d); emit('stat', k); }
  const ageDef = () => DATA.AGES[S.grow.stage] || DATA.AGES[0], little = () => (S.grow.stage | 0) < DATA.AGE.teen, kgK = () => ageDef().kg, adult = () => S.grow.stage >= DATA.AGE.adult;
  const form = () => DATA.stage(S.kg, kgK()), isSkuf = () => fat() >= DATA.SKUF, skufKg = () => DATA.skufKg(kgK());
  function setKg(kg) { const k = kgK(); const prevKg = S.kg; const before = form().name; S.kg = Math.max(DATA.KG0 * k, Math.min((DATA.KG1 + 4) * k, kg)); S.stats.maxKg = Math.max(S.stats.maxKg, S.kg); if (adult()) S.stats.maxKgA = Math.max(S.stats.maxKgA || 0, S.kg); const after = form().name; if (before !== after) emit('stage', { before, after, up: S.kg > prevKg }); checkAch(); }
  function fat() { return DATA.fat(S.kg, kgK()); }
  // ---- growth from care (capped per day so it takes many days) ----
  const dayStr = (d = new Date()) => { const dt = d instanceof Date ? d : new Date(); return dt.getFullYear() + '-' + (dt.getMonth() + 1) + '-' + dt.getDate(); };
  function dayRoll() { const d = dayStr(new Date()), G = S.grow; if (G.day !== d) { G.day = d; G.today = 0; G.src = {}; G.capped = 0; } }
  function care(n, src) {
    if (!(n > 0)) return 0; dayRoll(); const G = S.grow, cap = DATA.GROW.caps[src];
    if (cap !== undefined) { const used = G.src[src] || 0; n = Math.min(n, cap - used); if (n <= 0) return 0; G.src[src] = used + n; }
    n = Math.min(n, DATA.GROW.cap - G.today); if (n <= 0) { if (!G.capped) { G.capped = 1; emit('careCap'); } return 0; }
    const before = G.today; G.today += n; G.pts += n;
    if (before < DATA.GROW.dayMin && G.today >= DATA.GROW.dayMin) { G.days++; checkTreeGrow(); emit('careDay', G.days); }
    emit('care', n); checkGrow(); return n;
  }
  function nextAge() { return DATA.AGES[S.grow.stage + 1] || null; }
  function checkGrow() {
    const G = S.grow, nx = nextAge(); if (!nx || G.pts < nx.pts || G.days < nx.days) return false;
    const k0 = kgK(); G.stage++; S.kg *= kgK() / k0; if (adult()) S.stats.maxKgA = Math.max(S.stats.maxKgA || 0, S.kg); G.grownAt = Date.now(); S.coins += 25; S.totalCoins += 25; addXP(10); checkAch(); save(true); emit('grow', G.stage); return true;
  }
  // ---- daily tasks ----
  function tasksRoll() {
    const d = dayStr(new Date()), T = S.tasks;
    if (T.day === d && T.list.length) {
      const used = new Set(T.list.filter((t) => t && DATA.TASK[t.id]).map((t) => t.id));
      for (let i = 0; i < T.list.length; i++) {
        if (!T.list[i] || !DATA.TASK[T.list[i].id]) {
          const rep = DATA.TASKS.find((q) => !used.has(q.id)) || DATA.TASKS[0];
          used.add(rep.id);
          T.base[rep.k] = S.stats[rep.k] || 0;
          T.list[i] = { id: rep.id, done: 0 };
        }
      }
      return T;
    }
    T.day = d; T.bonus = 0; T.base = {}; for (const t of DATA.TASKS) T.base[t.k] = S.stats[t.k] || 0;
    let seed = 7; for (const ch of d + ':' + S.created) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const careT = DATA.TASKS.filter((t) => t.care), rest = DATA.TASKS.filter((t) => !t.care);
    const take = (arr) => arr.splice(Math.floor(rnd() * arr.length), 1)[0];
    T.list = [take(careT), take(rest), take(rest)].map((t) => ({ id: t.id, done: 0 }));
    return T;
  }
  function taskProg(t) { const D = DATA.TASK[t.id]; return D ? Math.min(D.n, Math.max(0, (Number(S.stats && S.stats[D.k]) || 0) - (Number(S.tasks && S.tasks.base && S.tasks.base[D.k]) || 0))) : 0; }
  function taskReady(t) { const D = DATA.TASK[t.id]; return !!D && !t.done && taskProg(t) >= D.n; }
  function tasksReady() { const T = tasksRoll(); return T.list.filter(taskReady).length + (!T.bonus && T.list.length && T.list.every((t) => t.done) ? 1 : 0); }
  function claimTask(i) {
    const T = tasksRoll(), t = T.list[i]; if (!t || !taskReady(t)) return null; const D = DATA.TASK[t.id];
    t.done = 1; S.stats.tasks = (S.stats.tasks || 0) + 1; addCoins(D.coins, 'task'); addXP(5); care(10, 'task'); checkAch(); save(true); return D;
  }
  function claimBonus() {
    const T = tasksRoll(); if (T.bonus || !T.list.length || !T.list.every((t) => t.done)) return null; T.bonus = 1;
    const pool = DATA.FOOD_ORDER.filter((id) => { const F = DATA.FOODS[id]; return !F.nonfood && !F.special && (F.age || 0) <= S.grow.stage && F.price >= 5; });
    const food = pool[Math.floor(Math.random() * pool.length)] || 'banana'; S.inv[food] = (S.inv[food] || 0) + 1;
    addCoins(30, 'task'); care(15, 'task'); save(true); return { coins: 30, food };
  }
  function eat(id) {
    const F = DATA.FOODS[id]; if (!F || !(S.inv[id] > 0)) return null; S.inv[id]--; if (!S.inv[id]) delete S.inv[id];
    const cb = bonuses().vals.cookBoost;
    const boost = (v) => (v > 0 && cb > 0) ? Math.round(v * (1 + cb)) : (v || 0);
    const over = S.st.food >= 92, hungry = S.st.food < 85;
    stat('food', boost(F.food));
    if (F.fun || (F.cook && cb > 0)) stat('fun', boost(F.fun) + (F.cook && cb > 0 ? 2 : 0));
    if (F.energy) stat('energy', boost(F.energy));
    const dk = (F.kg || 0) * kgK() * (over && F.kg > 0 ? 2 : 1); setKg(S.kg + dk);
    S.stats.fed++; S.tried[id] = 1; addXP(2); if (!F.nonfood) care(hungry ? 3 : 1, 'food'); fulfill('food', id); checkAch(); save();
    return { over, dk, F };
  }
  const ageOK = (o) => !o || (o.age || 0) <= S.grow.stage;
  // treat a friend from the stock: each friend has a ★ favourite, likes and hates (DATA.FRIENDS[id].taste) and a daily whim (crave).
  // Hated food and a full tummy (3 treats in 10 min) are refused and stay in the fridge; the rest is eaten: −1 item, chubbier (kg × 0.12, diet tea slims),
  // friendship + mood by taste; what she thought of it becomes known (shown in the card and the picker).
  function taste(fid, id) { const T = DATA.FRIENDS[fid] && DATA.FRIENDS[fid].taste; if (!T) return 'meh'; return T.fav === id ? 'fav' : T.like.includes(id) ? 'like' : T.bad.includes(id) ? 'bad' : 'meh'; }
  function feedFriend(fid, id) {
    const F = DATA.FOODS[id], fr = S.friends[fid]; if (!F || F.nonfood || !fr || !(S.inv[id] > 0)) return null;
    FCD(fid); const n = Date.now(), kind = taste(fid, id); fr.eat = (fr.eat || []).filter((q) => n - q < 600e3);
    if (fr.eat.length >= 3) { moodAdd(fid, -2); save(); return { kind: 'full', food: F, fp: 0 }; }
    if (kind === 'bad') { fr.known[id] = 'bad'; moodAdd(fid, -15); fgain(fid, -1); save(); return { kind, food: F, fp: -1 }; }
    S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; fr.eat.push(n);
    fr.fat = Math.max(0, Math.min(1, (fr.fat || 0) + F.kg * 0.12)); fr.fed = (fr.fed || 0) + 1; S.stats.friendFed = (S.stats.friendFed || 0) + 1;
    fr.known[id] = kind; const cr = crave(fid), wish = !cr.done && cr.id === id;
    checkMenuReward(false);
    const fp = fgain(fid, { fav: 4, like: 2, meh: 1 }[kind] + (wish ? 3 : 0)); moodAdd(fid, { fav: 25, like: 12, meh: 4 }[kind] + (wish ? 20 : 0));
    if (wish) { cr.done = 1; addCoins(5, 'crave'); }
    stat('fun', 4); care(2, 'friend'); emit('inv'); checkAch(); save(); return { kind, fat: fr.fat, food: F, crave: wish, fp };
  }
  function buyFood(id, n = 1) { const F = DATA.FOODS[id]; if (!F || F.cook || S.lvl < F.lvl || !ageOK(F)) return false; if (!spend(F.price * n)) return false; S.inv[id] = (S.inv[id] || 0) + n; save(); return true; }
  function buyCloth(id) { const C = DATA.CLOTHES[id]; if (!C || S.ownedC[id] || S.lvl < C.lvl || !ageOK(C)) return false; if (!spend(C.price)) return false; S.ownedC[id] = 1; S.stats.boughtClothes++; addXP(5); wear(id); checkAch(); return true; }
  // Round 17: the friends' gift at the growth party — his at once and worn; one he already has → 30 coins instead
  function giftCloth(id) { const C = DATA.CLOTHES[id]; if (!C) return null; if (S.ownedC[id]) { addCoins(30, 'gift'); save(); return 'coins'; } S.ownedC[id] = 1; S.wear[C.slot] = id; S.stats.cloth = (S.stats.cloth || 0) + 1; emit('wear'); checkAch(); save(true); return 'cloth'; }
  function wear(id) { const C = DATA.CLOTHES[id]; if (!C || !S.ownedC[id]) return; S.wear[C.slot] = S.wear[C.slot] === id ? null : id; S.stats.cloth = (S.stats.cloth || 0) + 1; emit('wear'); save(true); }
  function cleanWear(w) {
    const out = {};
    for (const sl in DATA.SLOTS) { const id = w && w[sl]; out[sl] = (id && S.ownedC && S.ownedC[id]) ? id : null; }
    return out;
  }
  function migrateOutfits() {
    if (!Array.isArray(S.outfits)) { S.outfits = []; return; }
    const norm = [];
    S.outfits.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') return;
      if (entry.wear && typeof entry.wear === 'object') {
        const nm = String(entry.name || '').trim().slice(0, 22) || ('Образ ' + (norm.length + 1));
        norm.push({ id: String(entry.id || ('o_' + (norm.length + 1))), name: nm, wear: cleanWear(entry.wear) });
      } else {
        norm.push({ id: 'o_' + (idx + 1), name: 'Образ ' + (idx + 1), wear: cleanWear(entry) });
      }
    });
    S.outfits = norm;
  }
  const outfitsList = () => (Array.isArray(S.outfits) ? S.outfits : (S.outfits = []));
  function findOutfitIdx(idOrIdx) {
    const list = outfitsList();
    if (typeof idOrIdx === 'number') return (idOrIdx >= 0 && idOrIdx < list.length) ? idOrIdx : -1;
    return list.findIndex((o) => o && o.id === idOrIdx);
  }
  function saveOutfit(name) {
    const list = outfitsList();
    if (list.length >= 50) return null;
    const cleanName = String(name || '').trim().slice(0, 22) || ('Образ ' + (list.length + 1));
    const preset = { id: 'o_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), name: cleanName, wear: cleanWear(S.wear) };
    list.push(preset); save(true); return preset;
  }
  function overwriteOutfit(idOrIdx) {
    const idx = findOutfitIdx(idOrIdx); if (idx < 0) return false;
    S.outfits[idx].wear = cleanWear(S.wear); save(true); return true;
  }
  function renameOutfit(idOrIdx, name) {
    const idx = findOutfitIdx(idOrIdx); if (idx < 0) return false;
    const cleanName = String(name || '').trim().slice(0, 22);
    if (!cleanName) return false;
    S.outfits[idx].name = cleanName; save(true); return true;
  }
  function applyOutfit(idOrIdx) {
    const idx = findOutfitIdx(idOrIdx), o = idx >= 0 && S.outfits[idx]; if (!o) return false;
    const w = o.wear || o;
    for (const sl in DATA.SLOTS) { const id = w[sl]; S.wear[sl] = (id && S.ownedC[id]) ? id : null; }
    S.stats.cloth = (S.stats.cloth || 0) + 1; emit('wear'); save(true); return true;
  }
  function clearOutfit(idOrIdx) {
    const idx = findOutfitIdx(idOrIdx); if (idx < 0) return false;
    S.outfits.splice(idx, 1); save(true); return true;
  }
  function outfitMatches(idOrIdx) {
    const idx = findOutfitIdx(idOrIdx), o = idx >= 0 && S.outfits[idx]; if (!o) return false;
    const w = o.wear || o;
    for (const sl in DATA.SLOTS) if ((S.wear[sl] || null) !== (w[sl] || null)) return false;
    return true;
  }
  function menuProgress() {
    let favsFound = 0;
    const list = DATA.FIDS.map((fid) => {
      const fr = S.friends[fid] || {}, kn = fr.known || {}, T = (DATA.FRIENDS[fid] && DATA.FRIENDS[fid].taste) || { fav: '', like: [], bad: [] };
      const fav = kn[T.fav] === 'fav' ? T.fav : null;
      if (fav) favsFound++;
      return { id: fid, fav, likes: (T.like || []).filter((k) => kn[k] === 'like'), bads: (T.bad || []).filter((k) => kn[k] === 'bad') };
    });
    return { favsFound, favsTotal: DATA.FIDS.length, allFavs: favsFound >= DATA.FIDS.length, rewardUnlocked: !!(S.home && S.home.items && S.home.items.friendMenu), list };
  }
  function checkMenuReward(silent) {
    if (!S.home || !S.home.items) return false;
    if (menuProgress().allFavs && !S.home.items.friendMenu) {
      S.home.items.friendMenu = 1; emit('home');
      if (!silent) emit('friendMenu');
      save(true); return true;
    }
    return false;
  }
  function tryCloth() { S.stats.cloth = (S.stats.cloth || 0) + 1; emit('wear'); save(true); }
  function canHideDecor(id) { const D = DATA.DECOR[id]; return !!(D && !D.tech && !D.fixed && D.kind === 'item'); }
  function hasItem(id) { if (DATA.UPGRADES[id]) return hasUp(id); return !!(S.owned && S.owned[id]); }
  function isHidden(id) { return !!(S.hidden && S.hidden[id]); }
  function itemVisible(id) { if (!hasItem(id)) return false; if (DATA.UPGRADES[id]) return true; const D = DATA.DECOR[id]; return !!(D && !isHidden(id) && S.home.items[D.key] === D.v); }
  function setHidden(id, hide) {
    const D = DATA.DECOR[id]; if (!D || !S.owned[id] || !canHideDecor(id)) return false;
    if (!isPlainObj(S.hidden)) S.hidden = {};
    if (hide) { S.hidden[id] = 1; if (S.home.items[D.key] === D.v) delete S.home.items[D.key]; }
    else { delete S.hidden[id]; S.home.items[D.key] = D.v; }
    emit('home'); save(); return true;
  }
  function toggleHidden(id) { return setHidden(id, !isHidden(id)); }
  function buyDecor(id) { const D = DATA.DECOR[id]; if (!D || S.owned[id] || S.lvl < D.lvl || (D.need && !hasUp(D.need))) return false; /* Round 7: TV gear needs a TV */ if (!spend(D.price)) return false; S.owned[id] = 1; S.stats.boughtDecor++; addXP(5); place(id, true); checkAch(); return true; }
  function place(id, force) {
    const D = DATA.DECOR[id]; if (!D || !S.owned[id]) return;
    if (!isPlainObj(S.hidden)) S.hidden = {};
    const cur = S.home.items[D.key];
    if (cur === D.v && !force && !D.fixed) { delete S.home.items[D.key]; if (canHideDecor(id)) S.hidden[id] = 1; }
    else { S.home.items[D.key] = D.v; if (canHideDecor(id)) delete S.hidden[id]; }
    emit('home'); save();
  }
  function placed(id) { if (DATA.UPGRADES[id]) return hasUp(id); const D = DATA.DECOR[id]; if (!D) return false; return S.home.items[D.key] === D.v && !isHidden(id); }
  // ---- games ----
  function gameReward(gid, levelsDone, coins, lastLevel) {
    if (levelsDone > 0 && lastLevel > 0) S.best[gid] = Math.max(S.best[gid] || 0, lastLevel);
    S.stats.games++; S.stats.levels += levelsDone;
    const eCost = Math.max(2, Math.round((5 * levelsDone + 3) * (1 - bonuses().vals.gameEnergy)));
    stat('fun', 4 * levelsDone + 3); stat('energy', -eCost); stat('food', -1.5 * levelsDone); stat('clean', -2 * levelsDone);
    if (levelsDone > 0) soilWorn(11 * levelsDone);
    if (gid === 'gym') setKg(S.kg - 0.15 * levelsDone);
    addXP(3 * levelsDone); if (levelsDone > 0) fulfill('play'); S.stats.gameCoins = (S.stats.gameCoins || 0) + Math.max(0, coins); care(2 * levelsDone, 'game'); addCoins(coins, 'game'); checkAch(); save(true);
  }
  // ---- friends ----
  const FCD = (id) => { const f = S.friends[id] || (S.friends[id] = FDEF()), d = FDEF(); for (const k in d) if (f[k] === undefined || (k === 'known' && !f.known)) f[k] = d[k]; return f; };
  function spLeft(id) { return Math.max(0, (FCD(id).cd || 0) - Date.now()); }
  function duelLeft(id) { return Math.max(0, (FCD(id).duelCd || 0) - Date.now()); }
  // mood 0–100: treats/chats/games move it, it slowly drifts back to a calm 60 (6 points an hour)
  const MD0 = 60, MDH = 6;
  function fmood(id) { const f = FCD(id), n = Date.now(); if (!f.mdAt) f.mdAt = n; const d = MDH * (n - f.mdAt) / 3600e3; if (d > 0) { f.md = f.md > MD0 ? Math.max(MD0, f.md - d) : Math.min(MD0, f.md + d); f.mdAt = n; } return f.md; }
  function moodAdd(id, d) { const f = FCD(id); fmood(id); const fb = d > 0 ? (1 + bonuses().vals.friendBoost * 0.5) : 1; f.md = clamp(f.md + d * fb); f.mdAt = Date.now(); return f.md; }
  const moodOf = (md) => md >= 80 ? 'happy' : md >= 50 ? 'ok' : md >= 30 ? 'meh' : 'sulky';
  // friendship points: a happy friend takes everything 1.5× to heart, a sulky one only half; levels at DATA.FSHIP.at, each pays coins
  function fgain(id, n) {
    const f = FCD(id), md = fmood(id);
    if (n > 0) {
      const mult = (md >= 80 ? 1.5 : md < 30 ? 0.5 : 1) * (1 + bonuses().vals.friendBoost);
      const exact = n * mult + fpRem;
      n = Math.max(1, Math.floor(exact + 1e-6));
      fpRem = Math.max(0, exact - n);
    }
    f.fp = Math.max(0, (f.fp || 0) + n); const FS = DATA.FSHIP;
    while (f.lv < FS.at.length - 1 && f.fp >= FS.at[f.lv + 1]) { f.lv++; addCoins(FS.coins[f.lv], 'friend'); emit('friendLv', { id, lv: f.lv }); }
    while (f.lv > 0 && f.fp < FS.at[f.lv]) f.lv--;
    checkAch(); save(); return n;
  }
  function friendPenalty(id, pts) {
    const f = FCD(id);
    const drop = Math.max(0, Math.round(Number(pts) || 0));
    const before = Math.max(0, f.fp || 0);
    f.fp = Math.max(0, before - drop);
    const FS = DATA.FSHIP;
    while (f.lv > 0 && f.fp < FS.at[f.lv]) f.lv--;
    moodAdd(id, -Math.max(2, Math.round(drop * 0.6)));
    emit('state'); save(true);
    return before - f.fp;
  }
  function friendship(id) {
    const f = FCD(id), FS = DATA.FSHIP, g = DATA.FRIENDS[id] && DATA.FRIENDS[id].she ? 'f' : 'm', md = fmood(id), lv = f.lv || 0, mood = moodOf(md), nx = FS.at[lv + 1];
    return { fp: f.fp || 0, lv, name: FS[g][lv], next: nx === undefined ? null : FS[g][lv + 1], need: nx === undefined ? 0 : nx - f.fp, prog: nx === undefined ? 1 : (f.fp - FS.at[lv]) / (nx - FS.at[lv]),
      md: Math.round(md), mood, moodName: FS.mood[mood][g === 'f' ? 1 : 0], perk: FS.perk[lv], she: g === 'f' };
  }
  // today's whim: one of her favourite/liked foods that Абибян can buy now
  const canHave = (k) => { const F = DATA.FOODS[k]; return !!F && !F.nonfood && (F.lvl || 0) <= S.lvl && ageOK(F); };
  function crave(id) {
    const f = FCD(id), d = dayStr(new Date()), T = DATA.FRIENDS[id] && DATA.FRIENDS[id].taste; if (f.crave && f.crave.day === d) return f.crave;
    const pool = T ? [T.fav, ...T.like].filter(canHave) : []; f.crave = { day: d, id: pool.length ? pool[Math.floor(Math.random() * pool.length)] : (T ? T.fav : 'banana'), done: 0 }; return f.crave;
  }
  // a treat she brings along (something she likes herself); limits per day are the caller's business
  function friendGift(fid) {
    const T = DATA.FRIENDS[fid] && DATA.FRIENDS[fid].taste; if (!T) return null; const pool = [T.fav, ...T.like].filter((k) => { const F = DATA.FOODS[k]; return !!F && !F.nonfood && ageOK(F); });
    if (!pool.length) return null; const id = pool[Math.floor(Math.random() * pool.length)]; S.inv[id] = (S.inv[id] || 0) + 1; S.stats.gifts = (S.stats.gifts || 0) + 1; emit('inv'); save(); return id;
  }
  function giftToday(fid) { const f = FCD(fid), d = dayStr(new Date()); if (f.gday !== d) { f.gday = d; f.gn = 0; } return f.gn; }
  function friendChat(id) {
    const f = FCD(id), d = dayStr(new Date()); f.chat++; if (f.cday !== d) { f.cday = d; f.cn = 0; } f.cn++; S.stats.chats = (S.stats.chats || 0) + 1; stat('fun', 4); care(1, 'friend');
    if (f.cn <= 6) { fgain(id, 1); moodAdd(id, 3); } checkAch(); save();
  }
  function friendSpecial(id) {
    const F = DATA.FRIENDS[id], f = FCD(id); if (!F || spLeft(id) > 0) return false; f.cd = Date.now() + F.sp.cd * 1000 * (f.lv >= 4 ? 0.5 : f.lv >= 2 ? 0.75 : 1); S.stats.specials = (S.stats.specials || 0) + 1;
    if (id === 'pusya') { stat('energy', 12); stat('fun', 10); } else if (id === 'monty') stat('fun', 14); else if (id === 'mosq') stat('energy', 35); else if (id === 'zhuk') stat('clean', 25);
    care(2, 'friend'); fgain(id, 2); moodAdd(id, 6); checkAch(); save(true); return true;
  }
  function duelReward(fid, win, coins) {
    const f = FCD(fid); if (win) f.w++; else f.l++; f.duelCd = Date.now() + (DATA.DUEL_CD || 3600e3); S.stats.duels = (S.stats.duels || 0) + 1; S.stats.games++;
    const eCost = Math.max(2, Math.round(6 * (1 - bonuses().vals.gameEnergy)));
    stat('fun', 6); stat('energy', -eCost); stat('food', -1.5); stat('clean', -2); soilWorn(8); addXP(win ? 4 : 2); fulfill('play'); care(3, 'game'); fgain(fid, 2); moodAdd(fid, 3); addCoins(coins, 'duel'); checkAch(); save(true);
  }
  // ---- wants (voice-only wishes, zero floating bubble or reward banner) ----
  const WANT_TYPES = ['food', 'food', 'play', 'pet', 'wash', 'harvest', 'tickle'];
  function tickWant() {
    const n = Date.now();
    if (S.want && n > S.want.until) { S.want = null; S.nextWant = n + 120e3; emit('want'); }
    if (!S.want && n > S.nextWant && !S.sleeping) {
      let type = WANT_TYPES[Math.floor(Math.random() * WANT_TYPES.length)]; let id = null;
      if (type === 'food') {
        const pool = DATA.FOOD_ORDER.filter((f) => !DATA.FOODS[f].special && !DATA.FOODS[f].nonfood && DATA.FOODS[f].lvl <= S.lvl && ageOK(DATA.FOODS[f]) && (!ageDef().babble || DATA.FOODS[f].kg < 0.3));
        id = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'milk';
      }
      if (type === 'wash' && S.st.clean > 85) type = 'pet';
      if (type === 'harvest' && S.tree.n === 0) type = 'tickle';
      if (type === 'play' && !gamesOpen()) type = 'pet';
      S.want = { type, id, until: n + 10 * 60e3, prog: 0 }; emit('want'); save();
    }
  }
  function wish(type, id) {
    if (S.want && S.want.type === type) return S.want;
    S.want = { type, id: id || null, until: Date.now() + 10 * 60e3, prog: 0 };
    emit('want'); save(); return S.want;
  }
  function fulfill(type, id) {
    const w = S.want; if (!w || w.type !== type) return false; if (type === 'food' && w.id !== id) return false;
    if (type === 'pet' || type === 'tickle') { w.prog = (w.prog || 0) + 1; if (w.prog < (type === 'pet' ? 5 : 3)) { emit('want'); return false; } }
    const rew = (type === 'play' || type === 'wash') ? 4 : type === 'food' ? 3 : 2;
    S.want = null; S.nextWant = Date.now() + (3 + Math.random() * 4) * 60e3; S.stats.wants = (S.stats.wants || 0) + 1;
    stat('fun', 8); addXP(6); addCoins(rew, 'want'); care(4, 'want'); emit('wantDone', { type, coins: rew }); checkAch(); return true;
  }
  // «Все вместе»: a party with all three friends
  function partyReward() {
    S.stats.parties = (S.stats.parties || 0) + 1; stat('fun', 20); care(5, 'friend'); addXP(5);
    for (const id of DATA.FIDS) { fgain(id, 3); moodAdd(id, 15); } addCoins(10, 'party'); checkAch(); save(true);
  }
  // ---- achievements ----
  function checkAch() {
    if (typeof DASHA !== 'undefined' && DASHA.busy && DASHA.busy()) return;
    const achs = DATA.achList ? DATA.achList(S) : DATA.ACH;
    for (const a of achs) { if (S.ach[a.id]) continue; if (a.val(S) >= a.goal) { S.ach[a.id] = Date.now(); S.coins += a.coins; S.totalCoins += a.coins; emit('ach', a); } }
  }
  // ---- daily gift ----
  function dailyAvailable() { return S.daily.last !== dayStr(new Date()); }
  function claimDaily() {
    if (!dailyAvailable()) return null; const y = new Date(); y.setDate(y.getDate() - 1);
    S.daily.streak = S.daily.last === dayStr(y) ? S.daily.streak + 1 : 1; S.daily.last = dayStr(new Date()); S.daily.best = Math.max(S.daily.best || 0, S.daily.streak);
    const coins = (10 + 5 * Math.min(7, S.daily.streak)) * (ageDef().legend ? 2 : 1); let food = null; if (S.daily.streak >= 3) { const pool = ['icecream', 'pelmeni', 'watermelon', 'cake', 'burger'].filter((id) => ageOK(DATA.FOODS[id])); food = pool[Math.floor(Math.random() * pool.length)]; S.inv[food] = (S.inv[food] || 0) + 1; }
    addCoins(coins, 'daily'); care(5, 'daily'); checkAch(); save(true); return { coins, food, streak: S.daily.streak };
  }
  function dailyGameInfo() {
    const day = dayStr(new Date());
    const list = (DATA && DATA.GAMES) ? DATA.GAMES : [];
    let gid = '';
    if (list.length) {
      let h = 2166136261;
      for (let i = 0; i < day.length; i++) {
        h ^= day.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      gid = list[(h >>> 0) % list.length].id;
    }
    if (!S.dailyGame || typeof S.dailyGame !== 'object') S.dailyGame = { day: '', gid: '', done: 0 };
    if (S.dailyGame.day !== day || S.dailyGame.gid !== gid) {
      S.dailyGame.day = day;
      S.dailyGame.gid = gid;
      S.dailyGame.done = 0;
    }
    return { day, gid, done: S.dailyGame.done ? 1 : 0, reward: 12, xp: 8 };
  }
  function claimDailyGame(gid, doneLevels) {
    const info = dailyGameInfo();
    if (!gid || gid !== info.gid || S.dailyGame.done) return false;
    if (doneLevels != null && !(doneLevels > 0)) return false;
    S.dailyGame.done = 1;
    addCoins(info.reward, 'daily_game');
    addXP(info.xp);
    save(true);
    return true;
  }
  function markBackup() {
    S.lastBackupAt = Date.now();
    save(true);
    return S.lastBackupAt;
  }
  function treeStage() {
    if (!S || !S.tree) return 0;
    if (S.tree.stage !== undefined) return Math.min(4, Math.max(0, S.tree.stage | 0));
    const days = (S.grow && S.grow.days) || 0;
    const w = (S.stats && S.stats.watered) || 0;
    const progress = days + Math.floor(w / 3);
    if (progress >= 15) return 4;
    if (progress >= 9) return 3;
    if (progress >= 5) return 2;
    if (progress >= 2) return 1;
    return 0;
  }
  function treeMax() { const s = treeStage(); return s >= 4 ? 3 : s >= 2 ? 2 : 1; }
  function treeNextMin() {
    if (!S || !S.tree || S.tree.n >= treeMax()) return 0;
    const per = (Date.now() < S.tree.water ? 35 : 60) * 60e3;
    return Math.max(1, Math.ceil((per - (Date.now() - (S.tree.t || Date.now()))) / 60e3));
  }
  function checkTreeGrow() {
    if (!S || !S.tree) return false;
    const days = (S.grow && S.grow.days) || 0;
    const xp = (S.tree && S.tree.xp) || 0;
    const reqDays = [2, 5, 9, 15];
    const reqXp = [3, 8, 14, 22];
    let grew = false, cur = treeStage();
    while (cur < 4 && (days >= reqDays[cur] || xp >= reqXp[cur])) {
      cur++;
      S.tree.stage = cur;
      grew = true;
    }
    if (grew) {
      save(true);
      emit('treeGrow', S.tree.stage);
    }
    return grew;
  }
  function harvest() {
    if (S.tree.n <= 0) return false;
    const stg = treeStage();
    const maxN = treeMax();
    S.tree.n--;
    if (S.tree.n === maxN - 1) S.tree.t = Date.now();
    const yieldBananas = 1;
    if (stg === 4 && Math.random() < 0.15) {
      addCoins(3, 'golden_banana');
      if (typeof UI !== 'undefined' && UI.toast) UI.toast('Золотой банан! +1 {banana} и +3 {coin}', UI.I('coin'), 'gold');
    }
    S.inv.banana = (S.inv.banana || 0) + yieldBananas;
    S.stats.harvested = (S.stats.harvested || 0) + yieldBananas;
    addXP(1); care(1, 'harvest'); fulfill('harvest'); checkAch(); save(); return true;
  }
  function water() {
    if (Date.now() < S.tree.water) return false;
    S.tree.water = Date.now() + 2 * 3600e3;
    S.stats.watered = (S.stats.watered || 0) + 1;
    S.tree.xp = (S.tree.xp || 0) + 1;
    const grew = checkTreeGrow();
    addXP(1); care(2, 'water'); save();
    return grew ? 'grew' : true;
  }
  function fertilize() {
    if (!(S.inv.fertilizer > 0)) return false;
    const maxN = treeMax();
    if (S.tree.n >= maxN && Date.now() < S.tree.water) return false;
    S.inv.fertilizer--;
    if (!S.inv.fertilizer) delete S.inv.fertilizer;
    S.tree.n = maxN;
    S.tree.water = Math.max(S.tree.water || 0, Date.now() + 2 * 3600e3);
    S.tree.xp = (S.tree.xp || 0) + 2;
    checkTreeGrow();
    save(); return true;
  }
  // ---- v92: real-time oven cooking («Жаркое в духовке», 25 min real time, never burns) ----
  const OVEN_MS = 25 * 60e3;
  function ovenInfo() {
    const ov = S.oven;
    if (!ov || !Number.isFinite(ov.readyAt)) return { st: 'idle' };
    const leftMs = ov.readyAt - Date.now();
    if (leftMs <= 0) return { st: 'ready', id: ov.id || 'roast', leftMs: 0, leftMin: 0 };
    return { st: 'baking', id: ov.id || 'roast', leftMs, leftMin: Math.max(1, Math.ceil(leftMs / 60e3)), startAt: ov.startAt, readyAt: ov.readyAt };
  }
  function startOven(id = 'roast') {
    if (S.oven) return false;
    const now = Date.now();
    const dur = Math.round(OVEN_MS * (1 - Math.min(0.20, bonuses().vals.cookBoost * 0.8)));
    S.oven = { id, startAt: now, readyAt: now + dur, notified: 0 };
    save(true); emit('oven'); return true;
  }
  function checkOven() {
    const ov = S.oven;
    if (!ov || !Number.isFinite(ov.readyAt)) return false;
    if (Date.now() >= ov.readyAt && !ov.notified) {
      ov.notified = 1; save(true); emit('ovenReady', ov.id || 'roast'); return true;
    }
    return false;
  }
  function takeOven() {
    const inf = ovenInfo();
    if (inf.st !== 'ready') return null;
    const id = inf.id || 'roast';
    S.oven = null;
    S.inv[id] = (S.inv[id] || 0) + 1;
    S.stats.roasts = (S.stats.roasts || 0) + 1;
    addXP(4); care(3, 'cook'); checkAch(); emit('inv'); emit('oven'); save(true);
    return id;
  }
  // ---- v107: real-time laundry cycle (10m washer / 30m sink soaking / 15m drying rack) ----
  const WASH_MS = 10 * 60e3, SINK_WASH_MS = 30 * 60e3, DRY_MS = 15 * 60e3;
  function laundryInfo() {
    const ln = S.laundry;
    if (!ln || typeof ln !== 'object') return { st: 'idle' };
    const now = Date.now(), cols = ln.cols || [], shapes = ln.shapes || [], hadDirty = !!ln.hadDirty, mode = ln.mode === 'sink' ? 'sink' : 'washer';
    if (ln.st === 'wet') return { st: 'wet', mode, cols, shapes, hadDirty, progress: 1, leftMs: 0, leftMin: 0 };
    if (ln.st === 'wash' || ln.st === 'sink') {
      const dur = Math.max(1, (ln.readyAt || now) - (ln.startAt || now));
      const leftMs = (ln.readyAt || 0) - now;
      if (leftMs <= 0) return { st: 'washReady', mode, cols, shapes, hadDirty, progress: 1, leftMs: 0, leftMin: 0 };
      return { st: ln.st, mode, cols, shapes, hadDirty, progress: clamp((now - (ln.startAt || now)) / dur, 0, 1), leftMs, leftMin: Math.max(1, Math.ceil(leftMs / 60e3)), startAt: ln.startAt, readyAt: ln.readyAt };
    }
    if (ln.st === 'drying') {
      const dur = Math.max(1, (ln.readyAt || now) - (ln.startAt || now));
      const leftMs = (ln.readyAt || 0) - now;
      if (leftMs <= 0) return { st: 'dryReady', mode, cols, shapes, hadDirty, progress: 1, leftMs: 0, leftMin: 0 };
      return { st: 'drying', mode, cols, shapes, hadDirty, progress: clamp((now - (ln.startAt || now)) / dur, 0, 1), leftMs, leftMin: Math.max(1, Math.ceil(leftMs / 60e3)), startAt: ln.startAt, readyAt: ln.readyAt };
    }
    return { st: 'idle' };
  }
  function startLaundry(mode, cols, shapes, hadDirty) {
    if (S.laundry) return false;
    const now = Date.now(), isSink = mode === 'sink', dur = isSink ? SINK_WASH_MS : WASH_MS;
    S.laundry = {
      st: isSink ? 'sink' : 'wash',
      booger: (S.cheeps && S.cheeps.clothBooger) ? 1 : 0,
      mode: isSink ? 'sink' : 'washer',
      startAt: now,
      readyAt: now + dur,
      cols: Array.isArray(cols) ? cols.slice(0, 4) : [],
      shapes: Array.isArray(shapes) ? shapes.slice(0, 4) : [],
      hadDirty: !!hadDirty,
      notified: 0,
    };
    save(true); emit('laundry'); return true;
  }
  function collectWetLaundry() {
    if (laundryInfo().st !== 'washReady') return false;
    S.laundry.st = 'wet';
    S.laundry.notified = 0;
    save(true); emit('laundry'); return true;
  }
  function rackOpen() {
    if (S.laundry && (S.laundry.st === 'drying' || S.laundry.st === 'dryReady')) return true;
    return !!(S.home && S.home.rackOpen);
  }
  function setRackOpen(v) {
    if (!S.home || typeof S.home !== 'object') S.home = {};
    S.home.rackOpen = !!v;
    save(true); emit('laundry');
    return S.home.rackOpen;
  }
  function hangLaundry() {
    if (!S.laundry || S.laundry.st !== 'wet') return false;
    const now = Date.now();
    S.laundry.st = 'drying';
    S.laundry.startAt = now;
    S.laundry.readyAt = now + DRY_MS;
    S.laundry.notified = 0;
    if (!S.home || typeof S.home !== 'object') S.home = {};
    S.home.rackOpen = true;
    save(true); emit('laundry'); return true;
  }
  function collectDryLaundry() {
    const inf = laundryInfo();
    if (inf.st !== 'dryReady') return null;
    const hadDirty = !!inf.hadDirty;
    const hadBooger = !!((S.cheeps && S.cheeps.clothBooger) || (S.laundry && S.laundry.booger));
    if ((hadDirty || hadBooger) && typeof washClothes === 'function') washClothes();
    const hasWasher = hasItem('washer');
    S.stats.washes = (S.stats.washes || 0) + 1;
    stat('clean', (hadDirty ? 6 : 3) + (hasWasher ? 2 : 0));
    stat('fun', (hadDirty ? 4 : 3) + (hasWasher ? 1 : 0));
    care(hadDirty ? 3 : 2, 'wash');
    addXP(hadDirty ? 3 : 2);
    S.laundry = null;
    if (S.home && typeof S.home === 'object') S.home.rackOpen = false;
    checkAch(); emit('laundry'); save(true);
    return { hadDirty };
  }
  function checkLaundry() {
    const ln = S.laundry;
    if (!ln || ln.notified || !Number.isFinite(ln.readyAt)) return false;
    if ((ln.st === 'wash' || ln.st === 'sink') && Date.now() >= ln.readyAt) {
      ln.notified = 1; save(true); emit('laundryReady', { stage: 'wash', mode: ln.mode }); return true;
    }
    if (ln.st === 'drying' && Date.now() >= ln.readyAt) {
      ln.notified = 1; save(true); emit('laundryReady', { stage: 'dry', mode: ln.mode }); return true;
    }
    return false;
  }
  function heistLevel(id) {
    const k = id === 'pusya' || id === 'mosq' || id === 'monty' ? id : 'pusya';
    if (!S.friends || typeof S.friends !== 'object') S.friends = {};
    if (!S.friends.heistLvl || typeof S.friends.heistLvl !== 'object') S.friends.heistLvl = { pusya: 1, mosq: 1, monty: 1 };
    const v = Math.round(Number(S.friends.heistLvl[k]));
    return Number.isFinite(v) ? Math.max(1, Math.min(6, v)) : 1;
  }
  function setHeistLevel(id, lvl) {
    const k = id === 'pusya' || id === 'mosq' || id === 'monty' ? id : 'pusya';
    if (!S.friends || typeof S.friends !== 'object') S.friends = {};
    if (!S.friends.heistLvl || typeof S.friends.heistLvl !== 'object') S.friends.heistLvl = { pusya: 1, mosq: 1, monty: 1 };
    const nv = Math.max(1, Math.min(6, Math.round(Number(lvl) || 1)));
    S.friends.heistLvl[k] = nv; save(true); emit('state'); return nv;
  }
  function applyHeistPenalty(coins, preferFood) {
    const want = Math.max(0, Math.round(Number(coins) || 0));
    const have = Math.max(0, Math.round(Number(S.coins) || 0));
    const lostCoins = Math.min(have, want);
    S.coins = Math.max(0, have - lostCoins);
    let lostFood = null;
    if (S.inv && typeof S.inv === 'object') {
      if (preferFood && S.inv[preferFood] > 0) lostFood = preferFood;
      else {
        const order = (DATA && DATA.FOOD_ORDER) || Object.keys(S.inv);
        for (const k of order) {
          const Fo = DATA && DATA.FOODS && DATA.FOODS[k];
          if (S.inv[k] > 0 && Fo && !Fo.nonfood) { lostFood = k; break; }
        }
      }
      if (lostFood) {
        S.inv[lostFood] = Math.max(0, (S.inv[lostFood] | 0) - 1);
        if (!S.inv[lostFood]) delete S.inv[lostFood];
      }
    }
    if (lostCoins > 0) emit('coins', { n: -lostCoins, why: 'heist_penalty' });
    emit('inv'); emit('state'); save(true);
    return { lostCoins, lostFood };
  }
  function mood() { const s = S.st; return (s.food + s.fun + s.energy + s.clean) / 4; }
  return { giftCloth, saveKey: () => KEY, bakKey: () => BAK_KEY, albumKey: () => KEY + '_album', hasPhone, tutDone, gamesOpen, devLvl, gameDev, devOK, canPlay, buyPhone, tutSet, TUT_AT, isSkuf, skufKg, load, save, reset, exportCode, exportCodeAsync, exportFileAsync, importCode, importCodeAsync, on, emit, simulate, catchUp, addCoins, spend, addXP, stat, setKg, fat, form, eat, care, dayRoll, nextAge, ageDef, little, ageOK, adult, hasUp, bonuses, wearSet, get mods() { return bonuses().vals; },
    tasksRoll, taskProg, taskReady, tasksReady, claimTask, claimBonus, buyFood, feedFriend, buyCloth, wear, tryCloth, outfitsList, saveOutfit, overwriteOutfit, renameOutfit, applyOutfit, clearOutfit, outfitMatches, menuProgress, buyDecor, place, placed, canHideDecor, hasItem, isHidden, itemVisible, setHidden, toggleHidden, upgrade, upgradeInfo, gameReward, tickWant, wish, fulfill, checkAch, dailyAvailable, claimDaily, dailyGameInfo, claimDailyGame, markBackup, harvest, water, fertilize, ovenInfo, startOven, checkOven, takeOven, OVEN_MS, laundryInfo, startLaundry, collectWetLaundry, hangLaundry, collectDryLaundry, checkLaundry, rackOpen, setRackOpen, WASH_MS, SINK_WASH_MS, DRY_MS, heistLevel, setHeistLevel, applyHeistPenalty, mood, clamp, takeRefund, spLeft, duelLeft, friendChat, friendSpecial, duelReward, friendship, fgain, friendPenalty, fmood, moodAdd, partyReward, dayStr, crave, taste, friendGift, giftToday,
    treeStage, treeMax, treeNextMin, checkTreeGrow, tickTree,
    clothDirt, clothDirtTier, isClothDirty, dirtyClothes, wornDirt, soilCloth, soilWorn, washClothes,
    _ownAll: () => { ownAll(); emit('home'); }, // tests: every Round 9 #2 thing owned and in its place (the old tests' world)
    get S() { return S; }, get storageOK() { return storageOK; } };
})();
