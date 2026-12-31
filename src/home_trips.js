'use strict';
// ===== Abibyan home walk-to trips, guitar, stools, heist rod & parcels =====
HOME.register('trips', (H) => {
  const { GY, L, MX, S, CHAIR_DX, balClearY, balRoute, cancelTool, cheepsCol, clampToWalkBounds, clothes, conOf, conOn, ease, face, finishPendingLaundryTrip, fx, headTop, hop, later, lookAt, maxWalkY, mk, noPc, tooTiredToPlay, pick, rest, rnd, say, squish, th, whine } = H;
  function heistRodGeom(tr, sp) {
    const s = (sp && sp.s) || GAME.ageDef().s;
    const hx = Math.round(mk.x - 14 * s), hy = Math.round(mk.y + mk.jy - 48 * s);
    const jx = Math.round(mk.x - 9 * s), jy = Math.round(mk.y + mk.jy - 48 * s);
    const bend = tr.aidPh === 'cast' ? Math.sin(tr.aidCast * Math.PI) * 5 : tr.aidPh === 'reel' ? 3 + Math.sin(tr.t * 14) * 1.5 : 0;
    const tx = hx - 22, ty = hy - 34 + Math.round(bend);
    let kx = tx, ky = ty + 4;
    if (tr.aidPh === 'aim') {
      kx = tx - 2 + Math.round(Math.sin(tr.t * 5) * 1.5); ky = ty + 10;
    } else if (tr.aidPh === 'cast') {
      const u = Math.min(1, tr.aidCast), e = 1 - Math.pow(1 - u, 2);
      kx = Math.round(tx + (18 - tx) * e);
      ky = Math.round(ty + (53 - ty) * e - Math.sin(u * Math.PI) * 26);
    } else if (tr.aidPh === 'reel') {
      const u = Math.min(1, tr.aidReel), e = u * u * (3 - 2 * u);
      kx = Math.round(18 + (hx - 4 - 18) * e + Math.sin(tr.t * 10) * 2 * (1 - u));
      ky = Math.round(53 + (hy - 4 - 53) * e);
    }
    const midX = Math.round((tx + kx) / 2 + (tr.aidPh === 'cast' ? -4 : Math.sin(tr.t * 7) * 2)), midY = Math.round((ty + ky) / 2 + 6);
    return { hx, hy, jx, jy, tx, ty, midX, midY, kx, ky };
  }
  function drawHeistRod(c, P, sp) {
    const tr = H.trip; if (!tr || tr.kind !== 'heistAid') return;
    const g = heistRodGeom(tr, sp);
    if (tr.aidPh === 'catch') {
      P.r(g.jx - 2, g.jy - 3, 4, 5, '#59c1ff'); P.r(g.jx - 2, g.jy - 4, 4, 1, '#ffffff'); P.p(g.jx - 1, g.jy - 2, '#d8f6ff');
      return;
    }
    P.line(g.hx + 3, g.hy + 4, g.hx - 2, g.hy - 2, '#6a4020');
    P.r(g.hx - 1, g.hy - 2, 3, 3, '#2d2d36'); P.p(g.hx, g.hy - 1, '#c8a040');
    P.line(g.hx - 2, g.hy - 2, Math.round((g.hx + g.tx) / 2 - 2), Math.round((g.hy + g.ty) / 2), '#8c5a2b');
    P.line(Math.round((g.hx + g.tx) / 2 - 2), Math.round((g.hy + g.ty) / 2), g.tx, g.ty, '#b88446');
    c.globalAlpha = 0.85;
    P.line(g.tx, g.ty, g.midX, g.midY, '#e8f4ff'); P.line(g.midX, g.midY, g.kx, g.ky, '#e8f4ff');
    c.globalAlpha = 1;
    P.p(g.kx, g.ky, '#c8d0d8'); P.p(g.kx - 1, g.ky + 1, '#c8d0d8'); P.p(g.kx, g.ky + 2, '#eef6ff');
    if (tr.aidTaken && tr.aidPh === 'reel') {
      P.r(g.kx - 2, g.ky + 2, 4, 5, '#59c1ff'); P.r(g.kx - 2, g.ky + 1, 4, 1, '#ffffff'); P.p(g.kx - 1, g.ky + 3, '#d8f6ff');
    }
  }
  function drawHeistRodGlow(c, P, sp) {
    const tr = H.trip; if (!tr || tr.kind !== 'heistAid') return;
    const g = heistRodGeom(tr, sp);
    if (tr.aidPh !== 'catch') {
      c.globalAlpha = 0.6;
      P.line(g.tx, g.ty, g.midX, g.midY, '#ccecff'); P.line(g.midX, g.midY, g.kx, g.ky, '#ccecff');
      c.globalAlpha = 1;
      P.r(g.kx - 1, g.ky, 3, 3, '#8cd4ff');
      P.p(g.kx, g.ky, '#ffffff'); P.p(g.kx, g.ky + 1, '#eef8ff'); P.p(g.kx, g.ky + 2, '#eef8ff');
    }
    const jarAt = tr.aidPh === 'catch' ? [g.jx, g.jy] : (tr.aidTaken && tr.aidPh === 'reel') ? [g.kx, g.ky + 4] : null;
    if (jarAt) {
      const [gx, gy] = jarAt;
      ROOMS.pool(c, gx, gy, 10, 10, '#78dcff', 0.35);
      P.r(gx - 2, gy - 3, 4, 5, '#59c1ff'); P.r(gx - 2, gy - 4, 4, 1, '#ffffff'); P.p(gx - 1, gy - 2, '#d8f6ff');
    }
    const snag = (tr.aidPh === 'cast' && tr.aidCast > 0.78) || (tr.aidPh === 'reel' && tr.aidReel < 0.28) || tr.aidPh === 'catch';
    if (snag) {
      const sx = jarAt ? jarAt[0] : g.kx, sy = jarAt ? jarAt[1] - 4 : g.ky;
      const f4 = Math.floor(H.t * 12) & 3;
      const sc = (f4 === 0 || f4 === 2) ? '#ffffff' : '#9ef0ff';
      P.p(sx, sy, '#ffffff');
      if (f4 === 0) { P.p(sx - 2, sy, sc); P.p(sx + 2, sy, sc); P.p(sx, sy - 2, sc); P.p(sx, sy + 2, sc); }
      else if (f4 === 1) { P.p(sx - 1, sy - 1, sc); P.p(sx + 1, sy - 1, sc); P.p(sx - 1, sy + 1, sc); P.p(sx + 1, sy + 1, sc); }
      else if (f4 === 2) { P.p(sx - 3, sy, '#d8f6ff'); P.p(sx + 3, sy, '#d8f6ff'); P.p(sx, sy - 3, '#d8f6ff'); P.p(sx, sy + 3, '#d8f6ff'); P.p(sx - 1, sy, sc); P.p(sx + 1, sy, sc); P.p(sx, sy - 1, sc); P.p(sx, sy + 1, sc); }
      else { P.p(sx - 2, sy - 2, sc); P.p(sx + 2, sy + 2, sc); P.p(sx - 1, sy + 1, '#d8f6ff'); P.p(sx + 1, sy - 1, '#d8f6ff'); }
    }
  }
  // ---------- walk-to trips: tapping the fridge / the computer (or its chair) / the wardrobe sends him there first ----------
  // he walks over (legs alternate, soft steps), turns his back to us and rummages in the fridge / hops onto the office chair and types /
  // digs in the shelves, and only then the sheet opens. At the fridge and the PC he stays while their sheet (or the game it started) is open;
  // from the wardrobe he comes back to the middle at once, so you see him try things on. Bar buttons stay instant; a second tap on the
  // thing while he is on his way opens the sheet right away; leaving the room cancels the trip.
  // Round 14b #8: the wooden step stool — 'home' (by the sofa) | 'held' (in his paws) | 'placed' (at the counter, he stands on it to cook)
  // Round 15b #4: the zal radiator knob is high up — he climbs onto the bed's corner: floor in front of the footboard → bed rail → the footboard post; knob = where his paw goes
  const HOP_T = 0.42, KNOB_BED = { foot: [86, 246], hops: [[82, 213], [93, 176]], knob: [112, 161] };
  const STOOL_TOP = 24, BATH_STOOL_TOP = 27;
  const TRIPS = {
    fridge: { path: [[104, 240], [150, 236]], dur: 1.05, wait: true, lead: 0.25, open: () => UI.openShop('food') },
    pc: { path: [[150, GY]], sit: true, dur: 0.85, wait: true, lead: 0.4, open: (tr) => { if (tr && tr.gid) MINI.intro(tr.gid); else UI.openGames('pc'); } },
    wardrobe: { path: [[44, 242], [27, 238]], dur: 1.15, wait: false, lead: 0, open: () => UI.openWardrobe() },
    // Round 5 D: the stove — he stands left of the pan (so it stays in sight) and waits there while GAGS cooks the pancakes
    stove: { path: [[78, 246]], dur: 0.25, wait: true, lead: 0.2, hold: () => GAGS.cooking(), open: () => GAGS.cookGo() },
    // Round 6 D: the hall mirror — he stands right of it, faces us and strikes a pose; his reflection repeats it (no wardrobe any more)
    mirror: { path: [[84, 246]], dur: 2.9, wait: false, lead: 0, open: () => {} },
    // Round 7 #8: the guitar — he stands left of the bag, unzips it, takes the guitar out, strums (badly), puts it back and zips it up
    guitar: { path: [[88, 250]], dur: 8.5, wait: false, lead: 0, open: () => {} },
    // Round 7 #6: a console — he sits down on the floor in front of the TV (back to us) with the controller, the TV shows the console's menu
    console: { path: [[150, 266]], sit: true, floor: true, dur: 0.7, wait: true, lead: 0.35, open: (tr) => { if (tr && tr.gid) { MINI.intro(tr.gid); return; } if (tr && tr.con) { const cg = DATA.GAMES.filter((g) => g.dev === tr.con); if (cg.length === 1) { MINI.intro(cg[0].id); return; } UI.openConsolePicker(tr.con); return; } UI.openGames('tv'); } },
    // Round 8 #12: the robot vacuum — he walks over, hops on and rides it round the hall (GAGS drives it), hops off at the dock and comes back
    vac: { path: [[112, 244]], dur: 99, wait: false, lead: 0.4, open: () => {} },
    // Round 10 #5: the radiator knob on the floor — he picks it up, reaches up to the radiator and screws it back on
    knob: { path: [[88, 246]], dur: 1.95, wait: false, lead: 0, open: () => GAGS.knobFix() },
    // Round 14b #7: the fallen drying rack — he walks to its loose end, squats, grabs it and heaves it up (as high as his paws reach), a last push, «Фух!»
    rack: { path: [[82, 239]], dur: 99, wait: false, lead: 0, open: () => {} },
    // Round 10 #4: a tap on the floor — he just walks there and stays (walkTo)
    walk: { path: [[MX, GY]], dur: 0, wait: false, lead: 0, open: () => {} },
    // window closing when cold (jumps on desk->sill on balcony, on bed footboard in zal)
    winClose: { path: [[86, 248]], dur: 1.35, wait: false, lead: 0, open: () => {} },
    // toilet trip in bath
    toilet: { path: [[28, 246]], sit: true, dur: 4.2, wait: false, lead: 0.35, open: () => {} },
    // washer loading in bath: walks up by the door, tosses dirty clothes in, waits for door to close
    wash: { path: [[116, 242]], dur: 0.5, wait: true, lead: 0, hold: () => !!(GAGS.view().wash && GAGS.view().wash.ph === 'load'), open: () => {} },
    // bath sink trip: moves stool near sink under the faucet, hops on it to wash paws or laundry
    sink: { path: [[118, 236], [150, 232]], dur: 2.3, wait: false, lead: 0.35, open: () => {} },
    // oven roast prep + carry + open door + load + turn knob
    oven: { path: [[76, 246]], dur: 3.4, wait: false, lead: 0, open: () => {} },
    // sneaky heist raids with Жучок
    heistAid: { path: [[76, 258]], dur: 2.35, wait: false, lead: 0.35, open: () => {} },
    heistBurrow: { path: [[102, 286], [96, 272]], dur: 1.35, wait: false, lead: 0.28, open: () => {} },
    // v107: real-time laundry collect/hang & full parcel opening choreography
    washCollect: { path: [[118, 242]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    sinkCollect: { path: [[126, 244]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackUnfold: { path: [[44, 248]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackFold: { path: [[44, 248]], dur: 0.55, wait: false, lead: 0, open: () => {} },
    rackHang: { path: [[84, 248]], dur: 0.9, wait: false, lead: 0, open: () => {} },
    rackCollect: { path: [[84, 248]], dur: 0.75, wait: false, lead: 0, open: () => {} },
    waterPalm: { path: [[78, 256]], dur: 2.35, wait: false, lead: 0, open: () => {} },
    parcel: { path: [[64, 254]], dur: 2.27, wait: false, lead: 0, open: () => {} },
  };
  const VAC_TOP = 4; // his feet on the vacuum's lid
  function vacTrip(tr, dt) {
    const s = GAME.ageDef().s, o = GAGS.view().vac;
    if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'sit'; tr.t = 0; tr.x0 = tr.mx; tr.y0 = tr.my; AUDIO.play('jump'); } return; }
    if (tr.ph === 'sit') { // a hop up onto the lid
      const k = Math.min(1, tr.t / 0.42), ke = ease(k); tr.mx = tr.x0 + (o.x - tr.x0) * ke; tr.my = tr.y0 + (o.y - VAC_TOP - tr.y0) * ke - Math.sin(Math.PI * k) * 12 * Math.max(0.6, s); tr.shY = k < 0.5 ? tr.y0 : null;
      if (k >= 1) { tr.ph = 'do'; tr.t = 0; tr.ride = true; tr.mx = o.x; tr.my = o.y - VAC_TOP; AUDIO.play('step'); GAGS.vacGo(true); }
      return;
    }
    if (tr.ph === 'do') { if (!GAGS.vacRiding()) { tr.ph = 'back'; tr.t = 0; tr.ride = false; tr.x0 = tr.mx; tr.y0 = tr.my; tr.lx = tr.mx - 16; tr.ly = tr.my + VAC_TOP + 10; } return; }
    if (tr.t < tr.D.lead) { const k = tr.t / tr.D.lead, ke = ease(k); tr.mx = tr.x0 + (tr.lx - tr.x0) * ke; tr.my = tr.y0 + (tr.ly - tr.y0) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s); tr.shY = k > 0.5 ? tr.ly : null; tr.dir = -1; return; } // hops off
    if (!tr.left) { tr.left = true; tr.mx = tr.lx; tr.my = tr.ly; AUDIO.play('step'); tr.path = [[rest.x, rest.y]]; tr.i = 0; }
    tr.shY = tr.my; if (walkTick(tr, dt)) H.trip = null;
  }
  function rackEnd(f) {
    const rk = (ROOMS.spots('hall', S().home.items) || {}).rackFolded || [4, 184, 26, 52];
    const px = rk[0] + rk[2] - 2, py = rk[1] + rk[3];
    const ang = Math.max(0, Math.min(1, f)) * (Math.PI * 0.48);
    return [px + Math.sin(ang) * 47, py - 4 - Math.cos(ang) * 46];
  }
  function rackLift() {
    if (H.trip || S().sleeping || H.room !== 'hall' || APP.scene !== 'home' || H.trans || mk.eat) return false;
    tripStart('rack'); if (!H.trip || H.trip.kind !== 'rack') return false;
    const e = rackEnd(1), s = GAME.ageDef().s, standY = 239;
    H.trip.path = [[Math.round(Math.max(40, Math.min(92, e[0] + 5 + 4 * s))), standY]];
    const reach = 92 * s; let fs = 1; while (fs > 0.05 && standY - rackEnd(fs - 0.02)[1] < reach * 0.9) fs -= 0.02; H.trip.fs = Math.max(0.05, fs); // how far up his paws can take it
    return true;
  }
  function rackTrip(tr, dt) {
    const LIFT = 1.5, ease = (k) => k * k * (3 - 2 * k);
    if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'grab'; tr.t = 0; tr.dir = -1; tr.x0 = tr.mx; AUDIO.play('step'); } return; }
    tr.shY = tr.my;
    if (tr.ph === 'grab') { if (tr.t >= 0.45) { tr.ph = 'lift'; tr.t = 0; AUDIO.play('lift'); if (!GAME.ageDef().babble) say(pick(L.g_rackUp || ['Подниму!'])); else AUDIO.play('giggle'); } return; }
    if (tr.ph === 'lift') {
      const k = Math.min(1, tr.t / LIFT), f = 1 - (1 - tr.fs) * ease(k); GAGS.rackSet(f); const e = rackEnd(f);
      tr.mx = Math.max(38, Math.min(tr.x0, Math.round(e[0] + 5 + 4 * GAME.ageDef().s))); // steps leftward right along with the rising bar
      tr.my = 239;
      tr.fxT -= dt; if (tr.fxT <= 0) { tr.fxT = 0.45; AUDIO.play('creak'); fx.spawn('drop', mk.x + rnd(-6, 6), headTop() + 6, { c: '#bfe6ff', vx: rnd(-20, 20), vy: -30, g: 200, life: 0.5 }); }
      if (k >= 1) { tr.ph = 'push'; tr.t = 0; tr.f0 = f; AUDIO.play('jump'); }
      return;
    }
    if (tr.ph === 'push') { const k = Math.min(1, tr.t / 0.3); if (k < 1) GAGS.rackSet(tr.f0 * (1 - ease(k))); else { GAGS.rackSet(0, true); tr.ph = 'phew'; tr.t = 0; } return; }
    if (tr.ph === 'phew' && tr.t >= 0.9) { rest.x = tr.mx; rest.y = tr.my; H.trip = null; GAME.stat('fun', 2); if (!GAME.ageDef().babble) say(pick(L.g_rackDone || ['Фух!']), 'happy'); else face('happy', 'laugh', 0.8); }
  }
  function rackPose(p, tr) { // squats and grabs the loose end, both paws glued on the rising rail; the push: arms left; «фух»: wipes his brow
    const ph = tr.ph, sc = p.s || 1;
    const hand = (dx, dy) => {
      const e = rackEnd(GAGS.view().rack.fall);
      const rx = (e[0] + dx - mk.x) / sc, ry = (e[1] + dy - mk.y - mk.jy) / sc;
      return [Math.round(Math.max(-34, Math.min(12, rx)) * 2) / 2, Math.round(Math.max(-102, Math.min(-4, ry)) * 2) / 2];
    };
    p.back = 0; p.pose = 'idle';
    if (ph === 'grab') { p.legs = 'tuck'; p.eyes = { mode: 'open', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.3; p.armL = hand(-1, 0); p.armR = hand(1, 1); return; }
    if (ph === 'lift') { const l4 = Math.floor(tr.t * 10) & 3; p.legs = ['walkL', 'stand', 'walkR', 'stand'][l4]; p.bob = Math.round(Math.sin(tr.t * 14) * 0.6); p.eyes = { mode: 'closed' }; p.mouth = 'flat'; p.sweat = 1; p.blush = 1; p.armL = hand(-1, 0); p.armR = hand(1, 1); return; }
    if (ph === 'push') { p.legs = 'stand'; p.eyes = { mode: 'wide', look: [-1, -1] }; p.mouth = 'o'; p.open = 0.5; p.armL = [-26, -74]; p.armR = [-14, -78]; return; }
    p.legs = 'stand'; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.armL = [-17, -15];
    if (tr.t < 0.6) { const w = tr.t / 0.6; p.armR = [Math.round(-4 + 16 * w), -84, 1]; } else p.armR = [17, -15]; // smooth brow-wipe arc
  }
  function vacRide() { if (H.trip || S().sleeping || H.room !== 'hall' || APP.scene !== 'home' || H.trans) return false; tripStart('vac'); return !!H.trip; }
  const MIRROR_POSES = ['flex', 'hips', 'comb', 'kiss', 'wave'];
  function mirrorPose(tr, id) { // picks (or is told) a pose, says a line about it, a glint runs down the glass
    tr.pose = id || pick(MIRROR_POSES.filter((q) => q !== tr.pose)); tr.pt = 0; const L = DATA.LINES;
    const k = tr.pose === 'hips' && GAME.isSkuf() ? 'm_skuf' : tr.pose === 'hips' && GAME.ageDef().age < 0.4 ? 'm_cute' : 'm_' + tr.pose;
    AUDIO.play('star'); if (L[k]) say(pick(L[k]), 'happy');
    if (tr.pose === 'kiss') later(0.7, () => { if (H.trip === tr) fx.spawn('heart', mk.x - 16, headTop() + 14, { vx: -26, vy: -18, life: 1.1 }); });
  }
  const TRIP_FOOD = ['banana', 'apple', 'milk', 'salad', 'porridge', 'puree', 'cake', 'watermelon'];
  const CLOTH_C = [['#e9e2d6', '#c4baa8'], ['#c94f6b', '#8f2f48'], ['#8fa6c8', '#5d7090'], ['#f0d0a8', '#c8a070'], ['#5d6a80', '#3a4456'], ['#ffffff', '#c8c8d0'], ['#3fb6ff', '#1f7fc1'], ['#ffd23a', '#c89a12']];
  function tripStart(kind, con, quiet) {
    if (mk.fearT > 0) return;
    if (typeof FRIENDS !== 'undefined' && FRIENDS.heistActive && FRIENDS.heistActive()) {
      if (!(quiet === true && (kind === 'fridge' || kind === 'heistAid' || kind === 'heistBurrow'))) return;
    }
    if (H.trip && H.trip.kind === 'walk') { rest.x = H.trip.mx; rest.y = H.trip.my; H.trip = null; } // a thing tapped on the way: he goes from where he is
    if (H.trip) {
      if (H.trip.kind === kind && !H.trip.opened && (H.trip.ph === 'go' || H.trip.ph === 'sit' || H.trip.ph === 'do') && !(H.trip.stool && H.trip.ph !== 'do') && !(H.trip.bStool && H.trip.ph !== 'do')) tripOpen(); // impatient second tap
      else if (H.trip.ph === 'back' && H.trip.t >= H.trip.D.lead && !UI.sheetOpen) { finishPendingLaundryTrip(H.trip); H.trip = null; H.stool = 'home'; H.bathStool = 'home'; tripStart(kind, con, quiet); } // changed his mind on the way back
      return;
    }
    const D = TRIPS[kind]; if (!D || S().sleeping || H.showerSt || mk.eat || APP.scene !== 'home' || H.trans) return;
    if (kind === 'pc' && !GAME.hasUp('pc')) { noPc(); return; } // Round 6 E: the desk is empty until a computer is bought
    if (kind === 'console' && !conOf(con)) return;
    if ((kind === 'pc' || kind === 'console') && tooTiredToPlay()) return false;
    if (!quiet) AUDIO.play('click'); mk.act = null; cancelTool();
    if (kind === 'knob' && GAGS.view().knob.st !== 'floor') return false; // only a knob that really lies on the floor
    H.trip = { kind, D, ph: 'go', t: 0, i: 0, mx: mk.x, my: mk.y, path: D.path.map((q) => q.slice()), dir: 1, stepPh: 0, step: 0, door: 0, seat: 0, opened: false, shY: mk.y, fxT: 0.15, sndT: 0, left: false };
    if (kind === 'pc') { const sp = ROOMS.spots('balcony', S().home.items) || {}; if (sp.seat) H.trip.path = mk.x < 104 ? [[104, balClearY()], [sp.seat[0], Math.max(balClearY(), 286)], [sp.seat[0], GY]] : [[sp.seat[0], GY]]; }
    if (kind === 'heistBurrow') { H.trip.path = balRoute(mk.x, mk.y, 102, balClearY()).concat([[98, 272]]); }
    if (typeof con === 'function') H.trip.con = con;
    if (kind === 'console') H.trip.con = conOf(con);
    if (kind === 'knob') { const k = GAGS.view().knob; // Round 15b #4: picks it up, then climbs onto the corner of the bed (rail → footboard post) and reaches the radiator from there
      H.trip.path = [[Math.round(Math.max(20, Math.min(160, k.x + 1))), Math.round(Math.max(244, k.y + 4))], [KNOB_BED.foot[0], KNOB_BED.foot[1]]]; H.trip.climb = true; H.trip.hops = KNOB_BED.hops.map((q) => q.slice()); H.trip.cy = KNOB_BED.hops[KNOB_BED.hops.length - 1][1];
      H.trip.D = Object.assign({}, D, { lead: KNOB_BED.hops.length * HOP_T }); }
    if (kind === 'guitar') H.trip.baby = !!GAME.ageDef().babble; // Round 9 #1: Кроха, Малыш, Карапуз can't open the bag yet
    if (kind === 'guitar') H.trip.path = [[Math.round(116 - (24 + 8 * GAME.fat()) * GAME.ageDef().s), 250]]; // just left of the bag, so it stays in sight
    if (kind === 'mirror') H.trip.path = [[Math.round(Math.max(82, 70 + GAME.ageDef().s * (18 + 9 * GAME.fat()))), 246]]; // clear of mirror glass so raised arms stay visible
    if (kind === 'stove') { const sp = ROOMS.spots('kitchen', S().home.items) || {}, st = sp.stool, at = sp.stoolAt; // Round 14b #8: fetch the stool, stand on it at the counter
      if (st && at) { H.stool = 'home'; H.trip.stool = true; H.trip.climb = true; H.trip.cy = at[1] - STOOL_TOP; H.trip.sAt = [st[0] + st[2] / 2, st[1]]; H.trip.sk = 0;
        H.trip.D = Object.assign({}, D, { path: [[st[0] + st[2] + 8, st[1] + 2], [at[0], at[1] + 10]], lead: 0.5 }); H.trip.path = H.trip.D.path.map((q) => q.slice()); } }
    if (kind === 'sink') {
      const sp = ROOMS.spots('bath', S().home.items) || {}, st = sp.bathStool, at = sp.bathStoolAt || [152, 232];
      const isWash = con === 'wash';
      H.bathStool = 'home'; H.trip.bStool = true; H.trip.climb = true; H.trip.mode = isWash ? 'wash' : 'paws';
      H.trip.cy = at[1] - BATH_STOOL_TOP; H.trip.sAt = st ? [st[0] + st[2] / 2, st[1] + st[3]] : [120, 236]; H.trip.sk = 0;
      H.trip.D = Object.assign({}, D, { path: [[120, 238], [at[0], at[1] + 5]], dur: isWash ? 0.5 : 2.5, wait: isWash, hold: isWash ? () => !!GAGS.view().sinkWash : null, lead: 0.38 });
      H.trip.path = H.trip.D.path.map((q) => q.slice());
    }
    if (kind === 'fridge' && GAME.little()) { // too small for the shelves: climbs onto the chair in front of the fridge
      const ch = (ROOMS.spots('kitchen', S().home.items) || {}).chair || [152, 198, 22, 52];
      H.trip.climb = true; H.trip.cy = ch[1] + 30; H.trip.D = Object.assign({}, D, { path: [[ch[0] + ch[2] / 2, ch[1] + ch[3] + 6]], lead: 0.45 }); H.trip.path = H.trip.D.path.map((q) => q.slice());
    }
    if (kind === 'winClose') {
      const r = con || H.room;
      H.trip.winRoom = r;
      if (r === 'balcony') {
        H.trip.path = mk.x < 102 ? [[104, balClearY()], [124, 248]] : [[124, 248]];
        H.trip.climb = true;
        H.trip.hops = [[124, 172], [96, 132]];
        H.trip.cy = 132;
        H.trip.D = Object.assign({}, D, { dur: 1.35, lead: 2 * HOP_T, open: () => { if (!H.trip.winClosed && typeof GAGS !== 'undefined' && GAGS.winClose) { H.trip.winClosed = true; GAGS.winClose('balcony'); } } });
      } else {
        H.trip.path = [[86, 248]];
        H.trip.climb = true;
        H.trip.hops = [[82, 213], [86, 178]];
        H.trip.cy = 178;
        H.trip.D = Object.assign({}, D, { dur: 1.35, lead: 2 * HOP_T, open: () => { if (!H.trip.winClosed && typeof GAGS !== 'undefined' && GAGS.winClose) { H.trip.winClosed = true; GAGS.winClose('zal'); } } });
      }
    }
    if (kind === 'waterPalm') {
      const agS = GAME.ageDef().s, wx = Math.round(46 + 22 * agS), wy = Math.round(276 + 5 * agS), cy = balClearY();
      H.trip.path = (mk.x > 106 && mk.y < cy) ? [[104, cy], [wx, wy]] : [[wx, wy]];
    }
    return true;
  }
  // Round 35: Smooth guitar unpack & pack with bag lock animation and seamless arm layering
  const GT = { reach: 0.2, zip: 0.8, open: 1.0, take: 1.0, strum: 2.0, pack: 5.8, settle: 7.0, zip2: 7.3, shut: 8.0 };
  const gSmall = () => GAME.little();
  const gDir = (a) => { const r = a * Math.PI / 180; return { hx: Math.sin(r), hy: -Math.cos(r), ux: Math.cos(r), uy: Math.sin(r) }; }; // towards the head / across the strings
  function guitarCase() { const tr = H.trip; return tr && tr.kind === 'guitar' && !tr.baby && tr.ph === 'do' && tr.t >= GT.zip && tr.t < GT.shut ? 'open' : 'closed'; }
  function gHeld() { // held across him (body at his right hip, the neck up to his left) — a little one props it on the floor beside him
    const s = GAME.ageDef().s; return gSmall() ? { x: mk.x - 15 * s - 10, y: mk.y - 15, a: 10, sc: 1 } : { x: mk.x - 8 * s, y: mk.y + mk.jy - 25 * s, a: 62, sc: 1 }; // Round 8: the guitar is 1.25× (built into ZAL.guitarSpr) — a grown-up holds it almost his own height
  }
  function gPos(tr) { // where the guitar is now: { x, y (its body centre), a (degrees), inCase }
    const C = { x: ZAL.GO[0], y: ZAL.GO[1], a: 0, sc: 1, inCase: true }, t = tr.t; if (tr.ph !== 'do') return C;
    const mv = (k, from, to) => { const e = k * k * (3 - 2 * k); return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * k) * 8, a: from.a + (to.a - from.a) * e, sc: from.sc + (to.sc - from.sc) * e, inCase: false }; };
    if (t < GT.take || t >= GT.settle) return C;
    if (t < GT.strum) return mv((t - GT.take) / (GT.strum - GT.take), C, gHeld());
    if (t < GT.pack) return Object.assign(gHeld(), { inCase: false });
    return mv((t - GT.pack) / (GT.settle - GT.pack), gHeld(), C);
  }
  // Round 9 #1: a baby (Кроха, Малыш, Карапуз) can't unzip the bag — he slaps it three times (a dull «бздынь», the bag shakes on its stand),
  // then whines «Э-э-э-э-э!» and a hint says the guitar opens from «Детёныш»; then he toddles back
  const GB = { slaps: [0.2, 0.75, 1.3], whine: 1.8, end: 3.4 };
  function babyGuitar(tr, dt) {
    const t = tr.t; tr.shake = Math.max(0, (tr.shake || 0) - dt); tr.gp = t < GB.whine ? 'slap' : 'whine';
    tr.sl = tr.sl || 0;
    while (tr.sl < GB.slaps.length && t >= GB.slaps[tr.sl]) {
      tr.sl++; tr.slapT = t; tr.shake = 0.32; AUDIO.play('bzdyn');
      fx.spawn('puff', ZAL.GTR[0] + 4 + rnd(-2, 2), ZAL.GTR[1] + ZAL.GH - 30 + rnd(-4, 4), { life: 0.4 });
    }
    if (t >= GB.whine && !tr.wh) { tr.wh = 1; whine({ noAct: true }); UI.toast('Гитару откроет, когда подрастёт до «Детёныш»', UI.I('lock')); }
    if (t >= GB.end) tr.t = tr.D.dur; // → the generic loop sends him back
  }
  const bagDx = () => (H.trip && H.trip.kind === 'guitar' && H.trip.baby && H.trip.shake > 0 ? Math.round(Math.sin(H.trip.shake * 55) * 1.6 * (H.trip.shake / 0.32 + 0.3)) : 0);
  function guitarTick(tr, dt) {
    if (tr.baby) { babyGuitar(tr, dt); return; }
    const t = tr.t, L = DATA.LINES, ag = GAME.ageDef();
    tr.gp = t < GT.take ? 'open' : t < GT.strum ? 'take' : t < GT.pack ? 'strum' : t < GT.settle ? 'pack' : 'zip';
    if (t >= GT.reach && !tr.z1) { tr.z1 = 1; AUDIO.play('zip'); }
    if (t >= GT.zip2 && !tr.z2) { tr.z2 = 1; AUDIO.play('zip'); }
    tr.wince = Math.max(0, (tr.wince || 0) - dt);
    if (tr.gp === 'strum') {
      tr.sp = (tr.sp || 0) + dt;
      if (!tr.n || tr.sp >= tr.iv) {
        tr.n = (tr.n || 0) + 1; tr.sp = 0; tr.iv = rnd(0.36, 0.56); // never quite in time
        const bad = tr.n === 3 || (tr.n > 3 && !tr.bad && Math.random() < 0.3), g = gPos(tr), d = gDir(g.a); tr.bad = bad; AUDIO.play('strum');
        if (bad) { // a wrong string: twang, a crooked grey note, he winces
          AUDIO.play('twang'); tr.wince = 0.5; fx.spawn('spark', g.x + d.hx * 3, g.y + d.hy * 3, { life: 0.4 });
          fx.spawn('fn', g.x + rnd(-4, 4), g.y - 8, { vx: rnd(-16, 16), vy: -20, life: 1.3, fn: crookedNote });
          if (!ag.babble && !mk.talk && !tr.s2) { tr.s2 = 1; say(pick(L.gTwang), 'sad'); }
        } else fx.spawn('note', g.x + rnd(-6, 6), g.y - 6, { vx: rnd(-30, 30), vy: rnd(-28, -16), life: 1.2, c: tr.n % 3, wob: 7 });
        if (tr.n === 1) { if (ag.babble) { AUDIO.play('giggle'); face('happy', 'laugh', 0.9); } else say(pick(L.guitar), 'happy'); }
      }
    }
    if (tr.gp === 'pack' && !tr.s3) { tr.s3 = 1; GAME.stat('fun', 6); if (!ag.babble && !mk.talk && Math.random() < 0.6) say(pick(L.gEnd)); }
  }
  function crookedNote(ctx, P, p, x, y, k) { // an out-of-tune note: grey, leaning, its stem wobbling
    const G = ['...nn', '..n.n', '..n..', '.n...', 'nn...', 'nn...'], w = Math.round(Math.sin(p.age * 11)); ctx.globalAlpha = Math.max(0, 1 - k * k);
    G.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'n') P.p(Math.round(x) - 2 + i + (j < 3 ? w : 0), Math.round(y) - 3 + j, j > 3 ? '#6a7088' : '#9aa0b8'); }); ctx.globalAlpha = 1;
  }
  function guitarPose(p, tr) {
    p.legs = 'stand'; p.back = 0; if (tr.ph !== 'do') return;
    if (tr.baby) { // slaps: the right paw up, then flat on the bag; the whine: eyes shut, mouth open, a tear, the head shaking
      const s = GAME.ageDef().s, M = (x, y) => [Math.round((x - mk.x) / s), Math.round((y - mk.y - mk.jy) / s), 1];
      if (tr.gp === 'slap') { const d = tr.t - (tr.slapT == null ? -9 : tr.slapT), hy = ZAL.GTR[1] + ZAL.GH - 32; p.armR = d < 0.08 ? M(ZAL.GTR[0] - 4, hy - 18) : d < 0.18 ? M(ZAL.GTR[0] + 6, hy) : M(ZAL.GTR[0] - 2, hy - 14); p.armL = [-17, -15]; p.eyes.look = [1, 0]; if (d < 0.18) { p.eyes.mode = 'closed'; p.mouth = 'o'; } p.bob = d < 0.1 ? 1 : 0; return; }
      const k = tr.t - GB.whine; p.hx = k < 1.3 ? Math.round(Math.sin(k * Math.PI * 5) * (1 - (k / 1.3) * 0.4) * 3) : 0; p.eyes.mode = 'closed'; p.mouth = 'open'; p.open = 1; p.tear = 1; p.blush = 1; p.pose = k < 1.3 ? 'shrug' : 'idle'; return;
    }
    const s = GAME.ageDef().s, g = gPos(tr), d = gDir(g.a), gp = tr.gp, b4 = Math.floor(tr.t * 5) & 3;
    const M = (x, y) => [Math.round((x - mk.x) / s), Math.round((y - mk.y - mk.jy) / s), 1]; // a screen point → an arm target (in front of him)
    if (gp === 'open') { // reaches for the lock, runs the zip down the bag's side, then looks in pleased
      if (tr.t < GT.reach) { p.armR = M(ZAL.GTR[0] + 8, ZAL.GTR[1] + 8); p.armL = [-17, -15]; p.eyes.look = [1, 0]; return; }
      const k = Math.min(1, (tr.t - GT.reach) / (GT.zip - GT.reach));
      const zy = Math.max(ZAL.GTR[1] + 7 + 43 * k, mk.y - 70 * s);
      p.armR = M(ZAL.GTR[0] + (zy - ZAL.GTR[1] < 33 ? 8 : 3), zy); p.armL = [-17, -15]; p.eyes.look = [1, zy < mk.y - 60 * s ? -1 : 0];
      if (tr.t >= GT.zip) { p.eyes.mode = 'happy'; if (!mk.talk) p.mouth = 'smile'; }
      return;
    }
    if (gp === 'zip') { // zips the case back up: hand pulls from bottom to top lock
      if (tr.t >= GT.shut) { p.armR = [19, -40]; p.armL = [-17, -15]; p.eyes.mode = 'happy'; if (!mk.talk) p.mouth = 'smile'; return; }
      const k = Math.max(0, Math.min(1, (tr.t - GT.zip2) / (GT.shut - GT.zip2)));
      const zy = Math.max(ZAL.GTR[1] + 7 + 43 * (1 - k), mk.y - 70 * s);
      p.armR = M(ZAL.GTR[0] + (zy - ZAL.GTR[1] < 33 ? 8 : 3), zy); p.armL = [-17, -15]; p.eyes.look = [1, 0];
      return;
    }
    if (gp === 'take' || gp === 'pack') { p.armR = M(g.x + d.hx * 14, g.y + d.hy * 14); p.armL = M(g.x - d.ux * 2, g.y - d.uy * 2); p.armOv = 1; p.eyes.look = [g.x > mk.x + 4 ? 1 : 0, 1]; return; }
    // strum: a fast down-stroke on each strum, then the paw drifts back up
    const k = tr.sp < 0.09 ? tr.sp / 0.09 : 1 - (tr.sp - 0.09) / Math.max(0.1, (tr.iv || 0.45) - 0.09), st = -4 + 8 * Math.max(0, Math.min(1, k)), sx = g.x - d.hx * 4 * g.sc + d.ux * st, sy = g.y - d.hy * 4 * g.sc + d.uy * st; // over the lower bout, so the sound hole stays in sight
    if (gSmall()) { p.armL = M(sx, sy); p.armR = [[19, -50], [22, -56], [23, -58], [20, -53]][b4]; p.hy = b4 === 1 ? -1 : 0; p.eyes.look = [-1, 1]; }
    else { const kf = 25 * ZAL.GK * g.sc; p.armL = M(sx, sy); p.armR = M(g.x + d.hx * kf, g.y + d.hy * kf); p.eyes.look = [-1, 1]; }
    p.armOv = 1;
    p.bob = tr.sp < 0.15 ? 1 : 0;
    if (tr.wince > 0) { p.eyes = { mode: 'closed' }; p.mouth = 'wavy'; p.sweat = 1; }
    else if (!mk.talk && !mk.face) p.mouth = 'smile';
  }
  function drawGuitar(c, sp, x0, y0, front) { // in the open bag: behind him; on the way and in his hands: over him, his paws over the strings
    const tr = H.trip; if (!tr || tr.ph !== 'do' || tr.baby) return; const g = gPos(tr);
    if (g.inCase ? front || guitarCase() !== 'open' : !front) return;
    const gc = ZAL.guitarSpr(g.a, g.sc); c.drawImage(gc, Math.round(g.x) - gc.width / 2, Math.round(g.y) - gc.height / 2);
    if (!g.inCase && tr.sp < 0.28) {
      const f4 = Math.floor(H.t * 28) & 3, sy0 = [0, -1, 0, 1][f4];
      c.save();
      c.globalAlpha = 0.72;
      c.fillStyle = '#fff4c8';
      c.fillRect(Math.round(g.x) - 3, Math.round(g.y) + sy0, 7, 1);
      c.restore();
    }
    if (sp && sp.armOv) {
      c.save();
      c.globalAlpha = 1;
      c.imageSmoothingEnabled = false;
      c.drawImage(sp.armOv, x0, y0);
      c.restore();
    }
  }
  function tripOpen() { const tr = H.trip; if (!tr || tr.opened) return; tr.opened = true;
    if (tr.auto) { tr.food = tr.auto.pick(); if (tr.food) fx.spawn('img', mk.x, headTop() + 30, { img: ART.food(tr.food), vx: 0, vy: -40, g: 0, life: 0.6 }); else AUDIO.play('nope'); return; } // Round 14: by himself — no shop sheet
    if (!UI.sheetOpen && !UI.hasModal() && APP.scene === 'home') tr.D.open(tr); }
  function seatY() { const sp = ROOMS.spots('balcony', S().home.items) || {}; return (sp.seat ? sp.seat[1] : 231) + (18.5 - 5.2 * GAME.fat()) * GAME.ageDef().s; }
  function walkTick(tr, dt) { // follow the path with acceleration, deceleration & footplant squash
    const ag = GAME.ageDef(), v = (44 + 22 * ag.s) * (1 - 0.18 * GAME.fat()) * (H.dashing ? 1.65 : H.sneaking ? 0.55 : 1);
    tr.spd = Math.min(1, (tr.spd || 0.30) + dt * (H.dashing ? 8.5 : 5.0));
    const lastPt = tr.path[tr.path.length - 1];
    const remD = tr.i === tr.path.length - 1 && lastPt ? Math.hypot(lastPt[0] - tr.mx, lastPt[1] - tr.my) : 99;
    const decel = remD < 12 ? 0.35 + 0.65 * (remD / 12) : 1;
    tr.turnT = Math.max(0, (tr.turnT || 0) - dt);
    const prevX = tr.mx, prevY = tr.my;
    const curQ = tr.path[tr.i];
    if (curQ) {
      const cdx = curQ[0] - tr.mx, cdy = curQ[1] - tr.my, cd = Math.hypot(cdx, cdy);
      if (Math.abs(cdx) > 0.5) {
        const nd = Math.sign(cdx);
        if (tr.dir && nd !== tr.dir) tr.turnT = 0.08;
        tr.dir = nd;
      }
      tr.vert = Math.abs(cdy) > Math.abs(cdx) * 2.2 && cd > 1;
    } else {
      tr.vert = false;
    }
    let left = tr.turnT > 0 ? 0 : v * tr.spd * decel * dt;
    while (left > 1e-6 && tr.i < tr.path.length) {
      const q = tr.path[tr.i], dx = q[0] - tr.mx, dy = q[1] - tr.my, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.5) {
        const nd = Math.sign(dx);
        if (tr.dir && nd !== tr.dir) { tr.turnT = 0.08; tr.dir = nd; break; }
        tr.dir = nd;
      }
      tr.vert = Math.abs(dy) > Math.abs(dx) * 2.2 && d > 1;
      if (d <= left) { tr.mx = q[0]; tr.my = q[1]; tr.i++; left -= d; } else { tr.mx += dx / d * left; tr.my += dy / d * left; left = 0; }
    }
    const moved = Math.hypot(tr.mx - prevX, tr.my - prevY);
    if (tr.kind === 'walk') {
      const col = cheepsCol();
      if (col) {
        const hw = col.rx + 9, hh = col.ry + 4;
        if (Math.abs(tr.mx - col.x) < hw && Math.abs(tr.my - col.y) < hh) {
          const dLeft = Math.abs(tr.mx - (col.x - hw)), dRight = Math.abs(col.x + hw - tr.mx);
          const dTop = Math.abs(tr.my - (col.y - hh)), dBot = Math.abs(col.y + hh - tr.my);
          const mn = Math.min(dLeft, dRight, dTop, dBot);
          if (mn === dLeft) tr.mx = col.x - hw;
          else if (mn === dRight) tr.mx = col.x + hw;
          else if (mn === dTop) tr.my = col.y - hh;
          else tr.my = col.y + hh;
          [tr.mx, tr.my] = clampToWalkBounds(tr.mx, tr.my);
          squish(1.06, 0.94); lookAt(col.x, col.y - 20, 0.8);
          tr.i = tr.path.length;
        }
      }
    }
    if (H.room === 'balcony' && tr.kind === 'walk' && tr.mx < 96 && tr.my < Math.min(284, balClearY() - 1)) {
      tr.my = Math.min(maxWalkY(), 286);
    }
    const stridePx = Math.max(11, (H.dashing ? 35 : H.sneaking ? 23 : 29) * ag.s);
    tr.stepPh = (tr.stepPh || 0) + moved / stridePx;
    const st = Math.floor(tr.stepPh);
    if (st !== tr.step) {
      tr.step = st;
      AUDIO.play('step');
      squish(H.dashing ? 1.06 : 1.03, H.dashing ? 0.94 : 0.97);
      if (!H.sneaking) {
        const pDir = tr.vert ? 0 : tr.dir;
        fx.spawn('puff', tr.mx - pDir * (6 * ag.s), tr.my + 1, { vx: -pDir * rnd(8, H.dashing ? 28 : 18), vy: rnd(-7, -2), r0: 1, r1: H.dashing ? 3.0 : 2.3, life: 0.28, c: '#dfd3c0', alpha: 0.45 });
      }
    }
    const done = tr.i >= tr.path.length;
    if (done) squish(1.06, 0.95);
    return done;
  }
  function ovenTrip(tr, dt) {
    const ov = tr.oven || (tr.oven = { ph: 'go', door: 0, pot: 'counter', heat: 0, knobbed: false, closedSnd: false });
    tr.shY = tr.my;
    if (tr.ph === 'go') {
      if (walkTick(tr, dt)) { tr.ph = 'prep'; ov.ph = 'prep'; tr.t = 0; ov.pot = 'counter'; tr.fxT = 0.08; tr.sndT = 0.1; }
      return;
    }
    if (tr.ph === 'prep') {
      tr.fxT -= dt; tr.sndT -= dt;
      if (tr.sndT <= 0) { tr.sndT = 0.28; AUDIO.play('pop'); squish(1.04, 0.97); }
      if (tr.fxT <= 0) { tr.fxT = 0.16; fx.spawn('crumb', 80 + rnd(-5, 5), 156 + rnd(-3, 2), { c: pick(['#e88a3a', '#66b848', '#f2d680']), sz: 1, vx: rnd(-16, 16), vy: rnd(-28, -10), g: 160, life: 0.55 }); }
      if (tr.t >= 1.25) { AUDIO.play('lift'); squish(1.10, 0.90); ov.pot = 'held'; tr.ph = 'carry'; ov.ph = 'carry'; tr.t = 0; tr.path = [[82, 248]]; tr.i = 0; }
      return;
    }
    if (tr.ph === 'carry') {
      if (walkTick(tr, dt)) { tr.ph = 'open'; ov.ph = 'open'; tr.t = 0; AUDIO.play('creak'); squish(1.05, 0.96, 0.03); }
      return;
    }
    if (tr.ph === 'open') {
      const u = Math.min(1, tr.t / 0.45);
      ov.door = 1 - Math.pow(1 - u, 3);
      if (tr.t >= 0.55) { tr.ph = 'load'; ov.ph = 'load'; tr.t = 0; ov.pot = 'rack'; AUDIO.play('thunk'); squish(1.07, 0.94, 0.04); }
      return;
    }
    if (tr.ph === 'load') {
      if (tr.t < 0.45) { ov.door = 1; ov.pot = 'rack'; }
      else if (tr.t < 0.80) { const u = (tr.t - 0.45) / 0.35; ov.door = Math.max(0, 1 - u * u); if (!ov.closedSnd && tr.t >= 0.76) { ov.closedSnd = true; AUDIO.play('fridgeClose'); squish(1.04, 0.96); } }
      else {
        ov.door = 0;
        if (!ov.knobbed) {
          ov.knobbed = true; ov.heat = 1;
          AUDIO.play('switch'); AUDIO.play('hob'); squish(0.93, 1.09);
          for (let i = 0; i < 6; i++) fx.spawn('spark', 102 + rnd(-7, 7), 187 + rnd(-4, 8), { life: 0.7, vy: -14 });
          if (!GAME.ageDef().babble) say(pick(DATA.LINES.g_ovenStart), 'happy');
        }
      }
      if (tr.t >= 1.05) { tr.ph = 'back'; ov.ph = 'back'; tr.t = 0; tr.path = [[rest.x, rest.y]]; tr.i = 0; tr.oven = null; }
      return;
    }
    if (tr.ph === 'back') {
      if (walkTick(tr, dt)) { rest.x = tr.mx; rest.y = tr.my; H.trip = null; }
    }
  }
  function tripTick(dt) {
    const tr = H.trip, D = tr.D, s = GAME.ageDef().s, held = () => UI.sheetOpen || UI.hasModal() || APP.scene !== 'home' || !!(D.hold && D.hold()); tr.t += dt;
    if (tr.kind === 'oven') { ovenTrip(tr, dt); return; }
    if (tr.kind === 'vac') { vacTrip(tr, dt); return; }
    if (tr.kind === 'rack') { rackTrip(tr, dt); return; }
    if (tr.kind === 'parcel') { parcelTripTick(tr, dt); return; }
    if (tr.kind === 'waterPalm') {
      if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'do'; tr.t = 0; squish(0.94, 1.07); AUDIO.play('water'); } return; }
      if (tr.ph === 'do') {
        if (H.watering) H.watering.t = tr.t;
        if (tr.t >= 0.55 && !tr.snd2) { tr.snd2 = 1; AUDIO.play('water'); }
        if (tr.t >= 1.15 && !tr.snd3) { tr.snd3 = 1; AUDIO.play('water'); }
        if (tr.t >= 0.45 && !tr.bounced) { tr.bounced = 1; th.palmBounce = 1; }
        if (tr.t >= tr.D.dur) { H.watering = null; tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
        return;
      }
      tr.shY = tr.my; if (walkTick(tr, dt)) H.trip = null;
      return;
    }
    if (tr.kind === 'washCollect' || tr.kind === 'sinkCollect' || tr.kind === 'rackUnfold' || tr.kind === 'rackFold' || tr.kind === 'rackHang' || tr.kind === 'rackCollect') {
      if (tr.ph === 'go') { tr.shY = tr.my; if (walkTick(tr, dt)) { tr.ph = 'do'; tr.t = 0; squish(0.92, 1.09); } return; }
      if (tr.ph === 'do') {
        if (!tr.done && tr.t >= (tr.D.dur || 0.6) * 0.55) {
          tr.done = true;
          if (tr.con && typeof tr.con === 'function') tr.con();
          if (tr.kind === 'rackCollect' || tr.kind === 'washCollect' || tr.kind === 'sinkCollect') hop(60);
        }
        if (tr.t >= (tr.D.dur || 0.6)) { tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
        return;
      }
      tr.shY = tr.my; if (walkTick(tr, dt)) H.trip = null;
      return;
    }
    if (tr.stool && stoolTick(tr, dt)) return;
    if (tr.bStool && bathStoolTick(tr, dt)) return;
    if (tr.kind === 'walk') { tr.shY = tr.my; if (walkTick(tr, dt)) { rest.x = tr.mx; rest.y = tr.my; H.trip = null; if (tr.then) tr.then(); } return; }
    if (tr.kind === 'knob' && tr.ph === 'go' && !tr.got && tr.i >= 1) { tr.ph = 'pick'; tr.t = 0; tr.got = true; squish(1.08, 0.92); return; }
    if (tr.kind === 'knob' && tr.ph === 'pick') {
      tr.shY = tr.my;
      if (!tr.picked && tr.t >= 0.22) {
        tr.picked = true; GAGS.knobPick();
        fx.spawn('spark', tr.mx + 4, tr.my - 10, { life: 0.45, vy: -14 });
        if (!GAME.ageDef().babble) say(pick(DATA.LINES.g_knobPick || ['Ага, вот ты где!']));
      }
      if (tr.t >= 0.42) { tr.ph = 'go'; tr.t = 0; hop(35); squish(0.92, 1.09); }
      return;
    }
    if (tr.ph === 'go') {
      tr.shY = tr.my;
      if (walkTick(tr, dt)) { tr.t = 0; if (D.sit || tr.climb) { tr.ph = 'sit'; tr.y0 = tr.my; tr.x0 = tr.mx; tr.seatY = tr.kind === 'toilet' ? 208 : (tr.climb ? tr.cy : D.floor ? tr.my + (18.5 - 5.2 * GAME.fat()) * s : seatY()); if (!tr.stool) { AUDIO.play('jump'); squish(0.90, 1.12); } } else { tr.ph = 'do'; if (tr.kind === 'fridge') AUDIO.play('fridge'); if (tr.kind === 'mirror') mirrorPose(tr); } }
    } else if (tr.ph === 'sit' && tr.hops) { // Round 15b #4: up in a few hops (onto the bed rail, then the footboard post)
      if (tr.x0h === undefined) tr.x0h = tr.mx; const H = tr.hops, i = Math.min(H.length - 1, Math.floor(tr.t / HOP_T)), k = Math.min(1, (tr.t - i * HOP_T) / HOP_T), ke = ease(k), a = i ? H[i - 1] : [tr.x0h, tr.y0], b = H[i];
      if ((tr.hopN || 0) <= i) { tr.hopN = i + 1; if (i) AUDIO.play('creak'); }
      tr.mx = a[0] + (b[0] - a[0]) * ke; tr.my = a[1] + (b[1] - a[1]) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s); tr.shY = b[1]; tr.dir = 1;
      if (tr.t >= H.length * HOP_T) { tr.ph = 'do'; tr.t = 0; tr.mx = b[0]; tr.my = b[1]; tr.shY = b[1]; }
    } else if (tr.ph === 'sit') { // hop up onto the office chair / toilet, turning around in the air
      const k = Math.min(1, tr.t / 0.45), ke = ease(k);
      const targetX = tr.kind === 'toilet' ? 22 : tr.mx;
      tr.mx = (tr.x0 !== undefined ? tr.x0 : tr.mx) + (targetX - (tr.x0 !== undefined ? tr.x0 : tr.mx)) * ke;
      tr.my = tr.y0 + (tr.seatY - tr.y0) * ke - Math.sin(Math.PI * k) * (D.floor ? 6 : 14) * Math.max(0.6, s);
      tr.seat = k > 0.5 ? 1 : 0; tr.shY = tr.climb || D.floor ? tr.y0 : GY;
      if (k >= 1) { tr.ph = 'do'; tr.t = 0; tr.mx = targetX; tr.my = tr.seatY; tr.shY = tr.climb ? tr.seatY : D.floor ? tr.y0 : null; squish(1.10, 0.91); if (D.floor) conOn(tr); else AUDIO.play('creak'); if (tr.climb && tr.kind === 'fridge') AUDIO.play('fridge'); }
    } else if (tr.ph === 'do' || tr.ph === 'wait') {
      if (tr.kind === 'fridge' && !tr.heistHold) {
        const prevD = tr.door;
        tr.doorT = Math.min(0.3, (tr.doorT || 0) + dt);
        tr.door = ease(tr.doorT / 0.3);
        if (prevD < 0.4 && tr.door >= 0.4) {
          for (let i = 0; i < 3; i++) fx.spawn('puff', 148 + rnd(-4, 6), 210 + rnd(-12, 10), { c: '#dff4ff', r0: 1.5, r1: 4.5, vx: rnd(-10, 4), vy: rnd(8, 18), life: 0.75, alpha: 0.5 });
        }
      }
      if (tr.kind === 'heistAid' && !tr.heistHold) {
        if (tr.t < 0.45) {
          tr.aidPh = 'aim'; tr.aidCast = 0; tr.aidReel = 0; tr.aidDoor = 0;
        } else if (tr.t < 1.00) {
          if (tr.aidPh !== 'cast') { AUDIO.play('whoosh'); squish(0.92, 1.09, -0.05); }
          tr.aidPh = 'cast'; tr.aidCast = ease((tr.t - 0.45) / 0.55); tr.aidDoor = 0;
        } else if (tr.t < 1.75) {
          if (tr.aidPh !== 'reel') { AUDIO.play('creak'); later(0.12, () => AUDIO.play('pop')); }
          tr.aidPh = 'reel'; tr.aidDoor = ease((tr.t - 1.00) / 0.25);
          tr.aidReel = ease((tr.t - 1.00) / 0.75);
          if (!tr.aidTaken && tr.t >= 1.12) { tr.aidTaken = true; fx.spawn('spark', 18, 53, { life: 0.5, vy: -12 }); }
        } else {
          if (tr.aidPh !== 'catch') { AUDIO.play('coin'); squish(1.10, 0.91); fx.spawn('spark', mk.x - 10, mk.y - 36, { life: 0.55, vy: -16 }); }
          tr.aidPh = 'catch'; tr.aidDoor = 1; tr.aidReel = 1;
        }
      }
      tripBusy(tr, dt);
      if (tr.heistHold) return;
      if (tr.ph === 'do' && tr.t >= D.dur) { if (!tr.opened) tripOpen(); tr.t = 0; tr.ph = D.wait && held() ? 'wait' : 'back'; if (tr.ph === 'back') tripLeave(tr); }
      else if (tr.ph === 'wait' && !held()) { tr.ph = 'back'; tr.t = 0; tripLeave(tr); }
    } else if (tr.ph === 'back') {
      if (tr.t < D.lead) { // first shut the fridge / hop off the chair
        const k = Math.min(1, tr.t / D.lead), ke = ease(k); if (tr.kind === 'fridge') tr.door = 1 - ke; if (tr.kind === 'heistAid') tr.aidDoor = 1 - ke;
        if (tr.kind === 'toilet') {
          if (!tr.flushed) {
            tr.flushed = true; AUDIO.play('splash');
            for (let i = 0; i < 7; i++) fx.spawn('drop', 18 + rnd(-6, 6), 206, { vx: rnd(-15, 15), vy: rnd(-35, -10), g: 260, life: 0.6, c: '#8fd0f8' });
          }
          const y1 = tr.y0 || GY, x1 = tr.x0 || 28;
          tr.my = tr.seatY + (y1 - tr.seatY) * ke - Math.sin(Math.PI * k) * 10 * Math.max(0.6, s);
          tr.mx = 22 + (x1 - 22) * ke;
          tr.shY = y1;
        } else if (tr.kind === 'pc' || D.floor) {
          const y1 = D.floor ? tr.y0 : GY; tr.my = tr.seatY + (y1 - tr.seatY) * ke - Math.sin(Math.PI * k) * (D.floor ? 6 : 10) * Math.max(0.6, s); tr.seat = k < 0.5 ? 1 : 0; tr.shY = y1;
        }
        if (tr.hops) { const H = [[tr.x0h, tr.y0], ...tr.hops].reverse(), i = Math.min(H.length - 2, Math.floor(tr.t / HOP_T)), q = Math.min(1, (tr.t - i * HOP_T) / HOP_T), qe = ease(q), a = H[i], b = H[i + 1];
          tr.mx = a[0] + (b[0] - a[0]) * qe; tr.my = a[1] + (b[1] - a[1]) * qe - Math.sin(Math.PI * q) * 8 * Math.max(0.6, s); tr.shY = b[1]; return; } // hops back down the same way
        if (tr.climb) { const j = Math.max(0, (k - 0.4) / 0.6), je = ease(j); tr.my = tr.seatY + (tr.y0 - tr.seatY) * je - Math.sin(Math.PI * j) * 8 * Math.max(0.6, s); tr.shY = j > 0 ? tr.y0 : tr.seatY; } // shuts the door, then hops down
        return;
      }
      if (!tr.left) { tr.left = true; tr.door = 0; tr.seat = 0; if (tr.kind === 'fridge') AUDIO.play('fridgeClose'); if (tr.kind === 'pc' || tr.kind === 'toilet' || tr.climb || D.floor) { tr.my = tr.climb || D.floor ? tr.y0 : GY; if (tr.kind === 'toilet') tr.mx = tr.x0 || 28; else if (tr.hops) tr.mx = tr.x0h; AUDIO.play('step'); } }
      tr.shY = tr.my; if (walkTick(tr, dt)) { H.trip = null; if (tr.auto) tr.auto.after(tr.food || null); }
    }
  }
  function chairTick(dt) { // slides out of his way once he is past the table's left edge, scrapes, and goes back after him
    const tr = H.trip;
    const inHeist = !!(tr && tr.isHeist) || (typeof FRIENDS !== 'undefined' && FRIENDS.heistFor && FRIENDS.heistFor('pusya'));
    let behindPass = false;
    if (!inHeist && H.room === 'kitchen' && tr && tr.kind === 'fridge' && !tr.climb) {
      if (tr.ph === 'go') behindPass = tr.i >= 1 && tr.mx > 108;
      else if (tr.ph === 'do' || tr.ph === 'wait') behindPass = true;
      else if (tr.ph === 'back') behindPass = !tr.left || (tr.i === 0 && tr.mx > 108);
    }
    const want = behindPass ? CHAIR_DX : 0, d = want - H.chairDx;
    if (Math.abs(d) < 0.01) { H.chairDx = want; H.chairMv = false; return; }
    if (!H.chairMv) { H.chairMv = true; AUDIO.play('scrape'); }
    H.chairDx += Math.sign(d) * Math.min(Math.abs(d), dt * 48);
  }
  // Round 14b #8: the stool in his paws — lifted from the floor (0.4 s), carried in front of him, put down at the counter, climbed;
  // after the pancakes he hops down, picks it up again and carries it back to its place by the sofa
  function carryStoolTick(tr, dt, o) {
    const sp = ROOMS.spots(o.room, S().home.items) || {}, st = sp[o.spot], at = sp[o.at]; if (!st || !at) return false;
    const hf = o.homeFeet(st), grab = (x, y) => { tr.sAt = [x, y]; tr.sk = 0; o.set('held'); AUDIO.play('lift'); squish(1.07, 0.94); };
    if (tr.ph === 'go' && tr.i >= 1 && !tr.got) {
      if (o.get() !== 'held') { grab(hf[0], hf[1]); tr.dir = -1; }
      tr.sk = Math.min(1, tr.sk + dt / o.grabT); tr.shY = tr.my; if (tr.sk < 1) return true; tr.got = true; return false;
    }
    if (tr.ph === 'sit' && !tr.placed) {
      if (!tr.lower) { tr.lower = true; tr.sAt = [at[0], at[1]]; tr.dir = 1; }
      tr.sk = Math.max(0, tr.sk - dt / o.putT); tr.t = 0; tr.shY = tr.my;
      if (tr.sk > 0) return true; tr.placed = true; o.set('placed'); AUDIO.play('thunk'); AUDIO.play('jump'); squish(0.89, 1.13); return true;
    }
    if (tr.ph === 'back' && tr.left && !tr.got2) {
      if (o.get() === 'placed') grab(at[0], at[1]);
      tr.sk = Math.min(1, tr.sk + dt / o.grabT); tr.shY = tr.my; if (tr.sk < 1) return true; tr.got2 = true; return false;
    }
    if (tr.ph === 'back' && tr.got2 && tr.i >= 1 && o.get() === 'held') {
      if (!tr.lower2) { tr.lower2 = true; tr.sAt = [hf[0], hf[1]]; tr.dir = -1; }
      tr.sk = Math.max(0, tr.sk - dt / o.putT); tr.shY = tr.my; if (tr.sk > 0) return true; o.set('home'); AUDIO.play('thunk'); return false;
    }
    return false;
  }
  const stoolTick = (tr, dt) => carryStoolTick(tr, dt, { room: 'kitchen', spot: 'stool', at: 'stoolAt', grabT: 0.4, putT: 0.3, get: () => H.stool, set: (v) => { H.stool = v; }, homeFeet: (st) => [st[0] + st[2] / 2, st[1]] });
  const bathStoolTick = (tr, dt) => carryStoolTick(tr, dt, { room: 'bath', spot: 'bathStool', at: 'bathStoolAt', grabT: 0.22, putT: 0.18, get: () => H.bathStool, set: (v) => { H.bathStool = v; }, homeFeet: (st) => [st[0] + st[2] / 2, st[1] + st[3]] });
  function stoolArt(P, cx, by) { // a light wooden step stool: a top with a hand hole, one step, splayed legs, a brace
    const x = Math.round(cx) - 10, y = Math.round(by) - 26, W = '#d6a466', L = '#eec68a', D = '#a8743c', DD = '#6e4624';
    for (let j = 5; j < 26; j++) { const o = j >= 16 ? 1 : 0; P.r(x + 4 + o, y + j, 2, 1, DD); P.r(x + 14 - o, y + j, 2, 1, DD); } // the back legs
    for (let j = 5; j < 26; j++) { const o = j >= 16 ? 1 : 0; P.r(x + 1 - o, y + j, 3, 1, W); P.p(x + 3 - o, y + j, D); P.r(x + 16 + o, y + j, 3, 1, W); P.p(x + 16 + o, y + j, L); }
    P.r(x + 1, y + 13, 18, 2, L); P.r(x + 1, y + 15, 18, 2, W); P.r(x + 1, y + 17, 18, 1, D); // the step
    P.r(x + 2, y + 22, 16, 1, D); // the brace
    P.r(x, y, 20, 2, L); P.r(x, y + 2, 20, 3, W); P.r(x, y + 5, 20, 1, D); P.r(x + 7, y + 3, 6, 1, DD); P.p(x, y, W); P.p(x + 19, y, W); // the top, the hand hole
  }
  function bathStoolArt(P, cx, by) { // taller 2-step bathroom step-stool (29px): white molded body, teal non-slip pad, two rungs, chrome legs
    const x = Math.round(cx) - 9, y = Math.round(by) - 29, WH = '#f4f4f2', SH = '#d6d8dc', CH = '#9aa2ac', PAD = '#6d869e', PAD_L = '#96b2cc';
    for (let j = 5; j < 29; j++) { const o = j >= 18 ? 1 : 0; P.r(x + 3 + o, y + j, 2, 1, CH); P.r(x + 13 - o, y + j, 2, 1, CH); }
    for (let j = 4; j < 29; j++) { const o = j >= 18 ? 1 : 0; P.r(x + 1 - o, y + j, 2, 1, WH); P.r(x + 15 + o, y + j, 2, 1, SH); }
    P.r(x + 2, y + 11, 14, 2, WH); P.r(x + 2, y + 13, 14, 1, CH);
    P.r(x + 2, y + 20, 14, 2, WH); P.r(x + 2, y + 22, 14, 1, CH);
    P.r(x + 1, y + 25, 16, 1, CH);
    P.r(x, y + 1, 18, 3, WH); P.r(x, y + 4, 18, 1, SH);
    P.r(x + 2, y, 14, 2, PAD); P.r(x + 3, y, 12, 1, PAD_L);
    for (let px = x + 4; px <= x + 13; px += 3) P.p(px, y + 1, '#587088');
  }
  function stoolPosFor(state, homePt, atPt, hPx, isBath) {
    if (state === 'home') return homePt;
    if (state === 'placed') return atPt || null;
    const tr = H.trip, k = tr && (tr.stool || tr.bStool) ? tr.sk : 1, from = tr && tr.sAt ? tr.sAt : [mk.x, mk.y], sp2 = mk.sp, hy = mk.y + mk.jy + (sp2 && sp2.handR ? sp2.handR.y : -20);
    const top = Math.min(hy - 5, mk.y + mk.jy - (isBath ? 27 : 30)), e = k * k * (3 - 2 * k);
    return [from[0] + (mk.x - from[0]) * e, from[1] + (top + hPx - from[1]) * e];
  }
  function drawStool(c, front) { // front: after him (in his paws, or he stands behind it)
    if (H.room === 'kitchen') {
      const sp = ROOMS.spots('kitchen', S().home.items) || {}, st = sp.stool, at = sp.stoolAt; if (!st) return;
      const q = stoolPosFor(H.stool, [st[0] + st[2] / 2, st[1]], at && [at[0], at[1]], 26, false); if (!q) return;
      const isFront = H.stool === 'held' || (H.stool === 'home' && mk.y < q[1]); if (isFront !== front) return;
      if (H.stool !== 'held') H.P.shadow(q[0], q[1], 12, 2, 0.25); stoolArt(H.P, q[0], q[1]);
    } else if (H.room === 'bath') {
      const sp = ROOMS.spots('bath', S().home.items) || {}, st = sp.bathStool, at = sp.bathStoolAt; if (!st) return;
      const q = stoolPosFor(H.bathStool, [st[0] + st[2] / 2, st[1] + st[3]], at && [at[0], at[1]], 29, true); if (!q) return;
      if (H.bathStool === 'home') { if (front !== 'bathHome') return; }
      else if (H.bathStool === 'placed') { if (front !== false) return; }
      else { if (front !== true) return; }
      if (H.bathStool !== 'held') H.P.shadow(q[0], q[1], 10, 2, 0.24); bathStoolArt(H.P, q[0], q[1]);
    }
  }
  function tripLeave(tr) {
    if (H.room === 'balcony') {
      const pts = tr.D.path.slice(0, -1).reverse().map((q) => q.slice()).concat(balRoute(tr.mx, tr.my, rest.x, rest.y));
      tr.path = pts;
    } else {
      tr.path = tr.D.path.slice(0, -1).reverse().map((q) => q.slice()).concat([[rest.x, rest.y]]);
    }
    tr.i = 0; if (!tr.D.lead) tr.left = true;
  }
  function tripBusy(tr, dt) { // rummaging: rustle, food / clothes flying out, keys clacking
    if (tr.kind === 'toilet') {
      if (!tr.puk && tr.t > 1.2) {
        tr.puk = true;
        AUDIO.play('puk');
        fx.spawn('ring', mk.x, mk.y - 12, { r0: 2, r1: 10, life: 0.4, c: '#ffffff' });
        face('wide', 'o', 0.5);
        later(0.5, () => { if (H.trip === tr) face('closed', 'smile', 2.0); });
        later(0.6, () => { if (H.trip === tr && !mk.talk) say(pick((DATA.LINES && DATA.LINES.toilet) || ['Фу-у-х!', 'Уединение...', 'Не подглядывай!', 'Кайф!', 'Жур-жур!']), 'happy'); });
        GAME.stat('clean', 2);
      }
      return;
    }
    if (tr.kind === 'mirror') { tr.pt = (tr.pt || 0) + dt; return; }
    if (tr.kind === 'winClose') {
      if (!tr.closed && tr.t > 0.45) {
        tr.closed = true;
        tr.opened = true;
        if (tr.D.open) tr.D.open();
        if (!GAME.ageDef().babble && Math.random() < 0.6) say('Фух! Теперь тепло.');
      }
      if (!tr.winClosed && tr.t >= 0.30) { tr.winClosed = true; if (typeof GAGS !== 'undefined' && GAGS.winClose) GAGS.winClose(tr.winRoom); }
      if (!tr.winLock && tr.t >= 0.88) { tr.winLock = true; AUDIO.play('click'); squish(1.06, 0.94); }
      return;
    }
    if (tr.kind === 'knob') {
      if (!tr.scr1 && tr.t >= 0.55) { tr.scr1 = true; AUDIO.play('screw'); }
      if (!tr.scr2 && tr.t >= 1.05) { tr.scr2 = true; AUDIO.play('screw'); }
      if (!tr.scr3 && tr.t >= 1.55) { tr.scr3 = true; squish(0.92, 1.08); fx.spawn('spark', KNOB_BED.knob[0], KNOB_BED.knob[1], { life: 0.5, vy: -12 }); }
      return;
    }
    if (tr.kind === 'guitar') { guitarTick(tr, dt); return; }
    if (tr.kind === 'wash') return;
    if (tr.kind === 'sink') {
      if (tr.ph === 'do') {
        if (!tr.tapOn && tr.t >= 0.22) {
          tr.tapOn = true;
          squish(1.06, 0.95, 0.04);
          if (typeof GAGS !== 'undefined' && GAGS.sinkTurnOn) GAGS.sinkTurnOn(tr.mode);
        }
        if (tr.tapOn && tr.mode === 'paws') {
          tr.fxT -= dt; tr.sndT -= dt;
          if (tr.sndT <= 0) { tr.sndT = 0.45; AUDIO.play('scrub'); squish(1.04, 0.97, -0.025); }
          if (tr.fxT <= 0) {
            tr.fxT = 0.26;
            fx.spawn('bubble', 152 + rnd(-6, 6), 165, { r: Math.floor(rnd(0, 2)), vy: rnd(-18, -9), vx: rnd(-6, 6), wob: 3, life: 0.8 });
            fx.spawn('drop', 152 + rnd(-5, 5), 167, { vx: rnd(-12, 12), vy: rnd(-16, -6), g: 200, life: 0.4, c: '#c8ecff' });
          }
        }
      }
      return;
    }
    if (tr.kind === 'stove') { tr.fxT -= dt; if (GAME.little() && !tr.stool && mk.jy >= 0 && tr.fxT <= 0 && GAGS.cooking() && GAGS.cookPose() !== 'head') { tr.fxT = rnd(0.6, 1.0); hop(60); } return; } // the little one hops to see into the pan
    const fast = tr.ph === 'do'; tr.fxT -= dt; tr.sndT -= dt; if (!fast) return;
    const sp = mk.sp, hy = mk.y + (sp ? sp.head.y : -70);
    if (tr.kind === 'pc') { if (tr.sndT <= 0) { tr.sndT = rnd(0.25, 0.4); AUDIO.play('keys'); } return; }
    if (tr.kind === 'console') { if (tr.sndT <= 0) { tr.sndT = rnd(0.3, 0.5); AUDIO.play('pad'); } return; }
    if (tr.sndT <= 0) { tr.sndT = rnd(0.15, 0.28); AUDIO.play('rustle'); }
    if (tr.fxT > 0) return;
    if (tr.kind === 'fridge' && tr.door >= 1 && GAME.little() && mk.jy >= 0 && Math.random() < 0.5) hop(75); // the little one jumps to reach the shelves
    if (tr.kind === 'fridge' && tr.door >= 1 && !tr.heistHold) { tr.fxT = rnd(0.28, 0.42); const ids = TRIP_FOOD.filter((id) => DATA.FOODS[id]); fx.spawn('img', mk.x + rnd(-9, 9), hy - rnd(2, 12), { img: ART.food(pick(ids)), vx: rnd(-55, 55), vy: rnd(-120, -75), g: 380, life: 0.75 }); }
    if (tr.kind === 'heistAid') {
      if (tr.aidPh === 'reel' && (tr.aidDoor || 0) >= 0.7) { tr.fxT = 0.22; fx.spawn('spark', 18 + rnd(-6, 6), 54 + rnd(-4, 6), { life: 0.5, vy: -12 }); }
      return;
    }
    if (tr.kind === 'heistBurrow') { if (!tr.heistHold) { tr.fxT = 0.22; AUDIO.play('dig'); for (let i = 0; i < 3; i++) fx.spawn('crumb', 68 + rnd(-10, 10), 252, { c: i % 2 ? '#5a3c28' : '#ffd23a', sz: 2, vx: rnd(-24, 24), vy: rnd(-48, -18), g: 220, life: 0.7, floor: 260 }); } return; }
    if (tr.kind === 'wardrobe') { tr.fxT = rnd(0.12, 0.2); const [c, d] = pick(CLOTH_C), s = GAME.ageDef().s; fx.spawn('cloth', mk.x - 14 * s + rnd(-5, 5), mk.y - 62 * s + rnd(-8, 8), { c, d, vx: rnd(25, 95), vy: rnd(-125, -65), g: 340, life: 1.4, floor: rnd(242, 264) }); }
  }
  function tripPose(p) {
    const tr = H.trip, ph = tr.ph, walking = ph === 'go' || (ph === 'back' && tr.t >= tr.D.lead);
    const back = () => { p.back = 1; p.eyes = { mode: 'open' }; p.mouth = 'smile'; p.open = 0; p.blush = 0; p.tear = 0; p.sweat = 0; p.pose = 'idle'; p.hx = 0; };
    if (tr.kind === 'oven') {
      if (tr.ph === 'prep') { back(); const phO = tr.t * 14; p.bob = Math.round(Math.sin(phO) * 0.7); p.armL = [Math.round(-10 + Math.cos(phO) * 2), Math.round(-70 + Math.sin(phO) * 4)]; p.armR = [Math.round(12 - Math.cos(phO) * 2), Math.round(-70 - Math.sin(phO) * 4)]; return; }
      if (tr.ph === 'carry') { const f8 = ((Math.floor((tr.stepPh || 0) * 4) % 8) + 8) % 8; p.legs = 'w' + f8; p.wdir = tr.dir || 1; p.hy = (f8 === 1 || f8 === 5) ? 1 : 0; p.armL = [-14, -36]; p.armR = [14, -36]; p.eyes.look = [1, 0]; return; }
      if (tr.ph === 'open') { back(); p.armR = [18, -56]; p.armL = [-14, -22]; return; }
      if (tr.ph === 'load') { back(); if (tr.t < 0.45) { p.armL = [4, -46]; p.armR = [20, -46]; } else if (tr.t < 0.80) { p.armR = [18, -50]; p.armL = [-12, -24]; } else { p.armR = [20, -68]; p.armL = [-14, -20]; } return; }
    }
    if (tr.kind === 'heistAid' && (ph === 'do' || ph === 'wait')) {
      p.back = 0; p.legs = 'stand'; p.eyes = { mode: tr.aidPh === 'catch' ? 'happy' : 'open', look: [-1, -1] }; p.ear = 1;
      p.mouth = tr.aidPh === 'catch' ? 'laugh' : 'o'; p.open = tr.aidPh === 'catch' ? 0.67 : 0.25;
      if (tr.aidPh === 'aim') { p.armL = [-20, -48]; p.armR = [-4, -44, 1]; p.hx = -1; }
      else if (tr.aidPh === 'cast') { p.armL = [-22, -64]; p.armR = [-6, -54, 1]; p.hx = -2; }
      else if (tr.aidPh === 'reel') { const phR = tr.t * 15, cR = Math.cos(phR), sR = Math.sin(phR); p.armL = [Math.round(-18 + cR * 2), Math.round(-54 + sR * 2)]; p.armR = [Math.round(-4 + sR * 3), Math.round(-46 - cR * 2), 1]; p.hx = -1; }
      else { p.armL = [-14, -46]; p.armR = [14, -56]; p.hx = 0; }
      return;
    }
    if (tr.kind === 'heistBurrow' && (ph === 'do' || ph === 'wait')) { p.legs = 'tuck'; p.back = 0; p.eyes.look = [-1, 1]; const phB = tr.t * 14, sB = Math.sin(phB); p.armL = [-16, Math.round(-26 + sB * 4)]; p.armR = [-6, Math.round(-26 - sB * 4)]; return; }
    if (walking) {
      if (tr.turnT > 0) {
        p.legs = 'walkPass'; p.wdir = 0; p.hx = 0; p.hy = 0; p.eyes.look = [0, 0];
        if (((tr.stool && H.stool === 'held') || (tr.bStool && H.bathStool === 'held'))) {
          const sk = ease(tr.sk || 0), ay = Math.round(-24 - 16 * sk);
          p.armL = [-15, ay]; p.armR = [15, ay];
          if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; p.eyes.look = [tr.dir, 1]; }
        }
        return;
      }
      const f8 = ((Math.floor((tr.stepPh || 0) * 4) % 8) + 8) % 8;
      p.legs = H.dashing ? 'rn' + f8 : H.sneaking ? 'sn' + f8 : 'w' + f8;
      p.wdir = tr.vert ? 0 : tr.dir;
      p.bob = 0;
      p.sq = 0;
      p.hx = tr.vert ? 0 : tr.dir;
      p.hy = [0, 1, 0, 0, 0, 1, 0, 0][f8];
      p.ear = [0, -1, 0, 1, 0, -1, 0, 1][f8];
      p.hatLag = [0, 1, 0, 0, 0, 1, 0, 0][f8];
      p.tail = [0.0, 0.35, 0.6, 0.35, 0.0, -0.35, -0.6, -0.35][f8];
      p.eyes.look = [tr.vert ? 0 : tr.dir, 0];
      if (H.dashing) p.sweat = 1;
      if (p.pose === 'idle') {
        const sArr = [1.0, 0.72, 0.0, -0.72, -1.0, -0.72, 0.0, 0.72];
        if (tr.vert) {
          const sw = sArr[f8] * (H.dashing ? 1.25 : 1.0);
          p.armL = [-17, Math.round(-17 - sw * 3.5)];
          p.armR = [17, Math.round(-17 + sw * 3.5)];
        } else {
          const d = tr.dir || 1;
          const sNear = -sArr[f8], sFar = sArr[f8];
          const ampX = H.dashing ? 6.6 : 5.0;
          const liftBase = H.dashing ? -23.5 : -16.5;
          const arcY = (s) => Math.round(liftBase - Math.abs(s) * (H.dashing ? 3.5 : 2.8));
          const sL = (d > 0 ? sNear : sFar);
          const zL = (d < 0 && sL < -0.5) ? -1 : 0;
          p.armL = [Math.round(-16.5 + d * sL * ampX), arcY(sL), zL];
          const sR = (d > 0 ? sFar : sNear);
          const zR = (d > 0 && sR < -0.5) ? -1 : 0;
          p.armR = [Math.round(16.5 + d * sR * ampX), arcY(sR), zR];
        }
      }
      if (H.sneaking) {
        p.armL = (f8 === 0 || f8 === 1) ? [-15, -50] : (f8 === 4 || f8 === 5) ? [-12, -44] : [-13, -46];
        p.armR = (f8 === 0 || f8 === 1) ? [12, -44] : (f8 === 4 || f8 === 5) ? [15, -50] : [13, -46];
        const scan = Math.sin(H.t * 1.4);
        p.eyes.look = [scan > 0.35 ? tr.dir : scan < -0.35 ? -tr.dir : 0, 0];
        p.mouth = 'flat';
      }
      if (((tr.stool && H.stool === 'held') || (tr.bStool && H.bathStool === 'held'))) {
        const sk = ease(tr.sk || 0), ay = Math.round(-24 - 16 * sk);
        p.armL = [-15, ay];
        p.armR = [15, ay];
        if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; p.hx = 0; p.wdir = 0; p.eyes.look = [tr.dir, 1]; }
      }
      return;
    }
    if (tr.kind === 'wash') {
      p.legs = 'stand'; p.back = 0; p.eyes.look = [1, 0];
      const dtW = (GAGS.t || 0) - (GAGS.view().washThrow || -9);
      if (dtW < 0.10) { p.armR = [14, -30]; p.armL = [-16, -24]; p.mouth = 'o'; }
      else if (dtW < 0.24) { p.armR = [28, -58]; p.armL = [-14, -34]; p.mouth = 'laugh'; p.bob = 1; }
      else if (dtW < 0.38) { p.armR = [24, -48]; p.armL = [-8, -38]; p.mouth = 'smile'; }
      else { p.armR = [18, -44]; p.armL = [10, -42]; p.mouth = 'smile'; }
      return;
    }
    if (tr.kind === 'sink') {
      if (H.bathStool === 'held') { p.armL = [-15, -36]; p.armR = [15, -36]; p.eyes.look = [tr.dir || 0, 1]; if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; } return; }
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; }
      if (ph === 'back' && tr.t < tr.D.lead) {
        back(); p.legs = tr.t >= tr.D.lead * 0.4 ? 'tuck' : 'stand';
        if (tr.t < 0.25 && tr.mode === 'paws') { const sh = Math.round(Math.sin(tr.t * 42) * 8); p.armL = [-16 + sh, -42]; p.armR = [16 - sh, -42]; }
        return;
      }
      back(); p.legs = 'stand'; if (ph === 'back') return;
      const sc = p.s || 1;
      if (!tr.tapOn) {
        p.bob = 0;
        p.armL = [Math.round((143 - mk.x) / sc), Math.round(Math.max(-68, (170 - mk.y) / sc))];
        p.armR = [Math.round((161 - mk.x) / sc), Math.round(Math.max(-72, (164 - mk.y) / sc))];
        return;
      }
      const fast = tr.mode === 'wash' ? 9.5 : 6.8, sph = tr.t * fast;
      p.bob = Math.round(Math.sin(sph) * 0.6);
      p.armL = [Math.round((144 + Math.cos(sph) * 3.2 - mk.x) / sc), Math.round(Math.max(-68, (167 + Math.sin(sph * 2) * 2.2 - mk.y) / sc))];
      p.armR = [Math.round((159 - Math.cos(sph) * 3.2 - mk.x) / sc), Math.round(Math.max(-68, (167 - Math.sin(sph * 2) * 2.2 - mk.y) / sc))];
      return;
    }
    if (tr.kind === 'waterPalm') {
      if (ph === 'do') {
        p.back = 0; p.legs = 'stand'; p.eyes = { mode: 'happy', look: [-1, 0] }; p.mouth = 'smile';
        const k = tr.t, lift = k < 0.32 ? ease(k / 0.32) : k > 1.9 ? 1 - ease((k - 1.9) / 0.4) : 1;
        p.armL = [Math.round(-20 - 8 * lift), Math.round(-44 - 18 * lift)];
        p.armR = [14, -22];
        return;
      }
      if (ph === 'go') {
        p.eyes = { mode: 'happy', look: [-1, 0] };
        p.armL = [-18, -32];
      }
    }
    if (tr.kind === 'washCollect' || tr.kind === 'sinkCollect' || tr.kind === 'rackUnfold' || tr.kind === 'rackFold' || tr.kind === 'rackHang' || tr.kind === 'rackCollect') {
      const k = Math.min(1, tr.t / (tr.D.dur || 0.6));
      p.back = 0; p.legs = 'stand'; p.mouth = tr.done ? 'smile' : 'o'; p.open = tr.done ? 0 : 0.2;
      if (tr.kind === 'washCollect') {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [1, 0] };
        const reach = Math.sin(k * Math.PI);
        p.armR = [Math.round(14 + 14 * reach), Math.round(-36 - 8 * reach)];
        p.armL = tr.done ? [-6, -34, 1] : [-14, -22];
      } else if (tr.kind === 'sinkCollect') {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [1, -1] };
        const reach = Math.sin(k * Math.PI);
        p.armR = [Math.round(14 + 10 * reach), Math.round(-44 - 18 * reach)];
        p.armL = tr.done ? [-6, -34, 1] : [-14, -24];
      } else {
        p.eyes = { mode: tr.done ? 'happy' : 'open', look: [-1, -1] };
        const reach = Math.sin(k * Math.PI);
        p.armL = [Math.round(-16 - 10 * reach), Math.round(-40 - 22 * reach)];
        p.armR = [Math.round(-6 - 6 * reach), Math.round(-34 - 18 * reach), 1];
      }
      return;
    }
    if (tr.kind === 'parcel') {
      p.back = 0; p.legs = 'stand';
      if (ph === 'do') {
        if (tr.pPh === 'antic') { p.armL = [-24, -52]; p.armR = [24, -52]; p.eyes = { mode: 'happy', look: [-1, 1] }; p.mouth = 'smile'; p.bob = 1; }
        else if (tr.pPh === 'rip') { const w = Math.round(Math.sin(tr.t * 28) * 4); p.armL = [-18 + w, -38]; p.armR = [10 - w, -40]; p.eyes = { mode: 'open', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.35; }
        else if (tr.pPh === 'peek') { p.armL = [-18, -32]; p.armR = [14, -32]; p.eyes = { mode: 'wide', look: [-1, 1] }; p.mouth = 'o'; p.open = 0.4; }
        else if (tr.pPh === 'reveal') { p.armL = [-20, -90]; p.armR = [20, -90]; p.eyes = { mode: 'happy' }; p.mouth = 'laugh'; p.open = 0.55; }
      }
      return;
    }
    if (tr.kind === 'toilet') {
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; return; }
      p.legs = 'tuck';
      const kt = tr.t;
      if (kt < 0.9) { // whistling settle
        const sw = Math.sin(kt * 4.5);
        p.hx = Math.round(sw * 1.5); p.bob = Math.round(Math.abs(sw) * 0.6);
        p.armL = [-12, -32]; p.armR = [12, -32];
        p.eyes = { mode: 'happy', look: [1, 0] }; p.mouth = 'o'; p.open = 0.2;
      } else if (kt < 2.2) { // blush/sweat effort beat
        const vib = Math.round(Math.sin(kt * 32));
        p.hx = vib; p.ear = -1; p.blush = 1; p.sweat = 1;
        p.armL = [-15, -36]; p.armR = [15, -36];
        p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat';
      } else { // relieved sigh
        p.hx = 0; p.ear = 1; p.blush = 0; p.sweat = 0;
        p.armL = [-16, -24]; p.armR = [16, -24];
        p.eyes = { mode: 'happy' }; p.mouth = 'smile';
      }
      return;
    }
    if (tr.kind === 'winClose') {
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; p.pose = 'catch'; p.eyes = { mode: 'open', look: [1, -1] }; p.mouth = 'o'; return; }
      const sc = GAME.ageDef().s, r = tr.winRoom || 'zal';
      const wOpen = (GAGS.view().win && GAGS.view().win[r]) || 0;
      const baseX = r === 'balcony' ? 92 : 80, baseY = r === 'balcony' ? 108 : 142;
      const pullX = baseX + (r === 'balcony' ? -14 * wOpen : 12 * wOpen);
      p.legs = 'stand'; p.armL = [-16, -30];
      if (tr.t < 0.30) {
        const u = tr.t / 0.30;
        p.armR = [Math.round((pullX - tr.mx) / sc * u + 14 * (1 - u)), Math.round((baseY - tr.my) / sc * u - 30 * (1 - u))];
        p.eyes = { mode: 'open', look: [r === 'balcony' ? -1 : 1, -1] }; p.mouth = 'o';
      } else if (tr.t < 0.82) {
        p.armR = [Math.round((pullX - tr.mx) / sc), Math.round((baseY - tr.my) / sc)];
        p.hx = r === 'balcony' ? -1 : 1; p.eyes = { mode: 'closed', brow: 'angry' }; p.mouth = 'flat';
      } else if (tr.t < 1.10) {
        const lk = Math.sin(((tr.t - 0.82) / 0.28) * Math.PI);
        p.armR = [Math.round((baseX - tr.mx) / sc), Math.round((baseY - tr.my) / sc + lk * 3)];
        p.eyes = { mode: 'open', look: [0, -1] }; p.mouth = 'flat';
      } else {
        p.armR = [16, -24]; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.bob = 1;
      }
      return;
    }
    if (tr.kind === 'knob') {
      if (ph === 'pick') {
        const u = Math.min(1, tr.t / 0.42), reach = Math.sin(u * Math.PI);
        p.legs = 'tuck'; p.pose = 'idle'; p.back = 0; p.hx = 1; p.hy = Math.round(reach * 2);
        p.armL = [-14, -26]; p.armR = [Math.round(12 + reach * 8), Math.round(-22 + reach * 12)];
        p.eyes = { mode: 'open', look: [1, 1] }; p.mouth = tr.picked ? 'smile' : 'o';
        return;
      }
      if (ph === 'sit' || ph === 'back') { p.legs = 'tuck'; p.pose = 'catch'; p.eyes = { mode: 'open', look: [1, -1] }; p.mouth = 'o'; return; }
      const sc = GAME.ageDef().s, rx0 = Math.round((KNOB_BED.knob[0] - tr.mx) / sc), ry0 = Math.round((KNOB_BED.knob[1] - tr.my) / sc);
      p.legs = 'stand'; p.armL = [-19, -33];
      if (tr.t < 0.45) {
        const u = tr.t / 0.45;
        p.armR = [Math.round(rx0 * u + 14 * (1 - u)), Math.round(ry0 * u - 30 * (1 - u))];
        p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'o';
      } else if (tr.t < 1.55) {
        const tw = tr.t * 14;
        p.armR = [rx0 + Math.round(Math.cos(tw) * 2), ry0 + Math.round(Math.sin(tw) * 2)];
        p.hx = Math.round(Math.sin(tw * 0.5)); p.eyes = { mode: 'open', look: [1, 0] }; p.mouth = 'flat';
      } else {
        p.armR = [rx0, ry0]; p.eyes = { mode: 'happy' }; p.mouth = 'smile'; p.bob = 1;
      }
      return;
    }
    if (tr.kind === 'stove') { // back to us at the stove; the arm with the spatula goes up to the pan; a pancake on the head: he turns round, eyes wide
      const cp = GAGS.cookPose();
      if (tr.stool && H.stool === 'held') { p.armL = [-15, -40]; p.armR = [15, -40]; p.eyes.look = [tr.dir || 0, 1]; if (tr.sk < 1) { p.legs = 'stand'; p.bob = 0; } return; } // carrying the stool / bending to it
      if (tr.stool && ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; } // scrambling up onto the stool
      if (tr.stool && ph === 'back' && tr.t < tr.D.lead) { back(); p.legs = tr.t >= tr.D.lead * 0.4 ? 'tuck' : 'stand'; return; } // hopping down
      if (cp === 'head') { p.legs = 'stand'; p.pose = 'idle'; p.eyes = { mode: 'wide', look: [0, -1] }; p.mouth = 'o'; p.open = 0.67; p.armL = [-23, -86]; p.armR = [23, -86]; return; }
      back(); p.legs = 'stand'; if (ph === 'back') return;
      const phS = tr.t * 10, ck = (GAGS.view().cook && GAGS.view().cook.k) || 0, u = GAME.little() ? 1.18 : 1; // Round 14b #8: the little one stretches higher (on the stool his paw just reaches into the pan)
      if (cp === 'flip' || cp === 'toss') { const fy = Math.round(Math.sin(Math.min(1, ck) * Math.PI) * 7); p.armL = [-12, -92 * u - fy]; p.armR = [24, -98 * u - fy]; p.bob = fy > 3 ? -1 : 0; }
      else if (cp === 'pour') { p.armL = [-17, -15]; p.armR = [27, Math.round(-94 * u - Math.sin(ck * Math.PI) * 4)]; }
      else if (cp === 'fry' || cp === 'fry2') { p.armL = [-17, -15]; p.armR = [Math.round(25.5 + Math.cos(phS) * 2), Math.round(-88 * u + Math.sin(phS) * 2)]; }
      else { p.armL = [-17, -15]; p.armR = [22, -82 * u]; }
      return;
    }
    if (tr.kind === 'vac') { // on the vacuum: facing us, arms out, laughing; on the hop: arms up
      const sv = Math.sin(tr.t * 10); p.legs = 'stand'; p.back = 0; p.pose = 'idle'; p.eyes = { mode: 'happy', look: [tr.dir || 0, 0] }; p.blush = 1;
      if (!mk.talk) { p.mouth = 'laugh'; p.open = 0.5; }
      if (ph === 'do') { p.armL = [-29, Math.round(-63 - sv * 3)]; p.armR = [29, Math.round(-63 + sv * 3)]; p.bob = Math.round(Math.abs(sv) * 0.8); } else { p.armL = [-24, -74]; p.armR = [24, -74]; }
      return;
    }
    if (tr.kind === 'mirror') { // continuous multi-phase poses for all 5 mirror animations
      p.legs = 'stand'; p.back = 0; p.eyes.look = [-1, 0]; p.blush = 1; if (!mk.talk && p.mouth !== 'laugh') p.mouth = 'smile';
      if (ph !== 'do') return; const pt = tr.pt || 0, q = tr.pose, sw = Math.sin(pt * 5.2), cw = Math.cos(pt * 5.2);
      if (q === 'flex') {
        const pump = Math.sin(pt * 6.5);
        p.pose = 'idle'; p.armL = [Math.round(-27 - pump * 2), Math.round(-71 - pump * 4)]; p.armR = [Math.round(27 + pump * 2), Math.round(-71 - pump * 4)];
        p.hy = pump > 0.3 ? -1 : 0; p.ear = 1; if (!mk.talk) p.mouth = 'laugh';
      } else if (q === 'hips') {
        p.pose = 'hips'; p.armL = null; p.armR = null; p.hx = Math.round(sw * 2); p.hy = Math.round(Math.abs(sw) * 0.8);
      } else if (q === 'comb') {
        p.pose = 'idle'; p.armL = [-17, -15];
        p.armR = [Math.round(10 + cw * 4.5), Math.round(-89 + sw * 3.5), 1];
        p.eyes.look = [-1, -1]; p.hx = Math.round(sw * 0.8);
      } else if (q === 'kiss') {
        const k = pt % 1.4, send = k >= 0.55;
        p.pose = 'idle'; p.armR = [17, -15];
        if (!send) { const u = k / 0.55; p.armL = [Math.round(-14 + 8 * u), Math.round(-36 - 26 * u), 1]; if (!mk.talk) { p.mouth = 'o'; p.open = 0.34; } p.eyes.mode = 'happy'; }
        else { const u = ease(Math.min(1, (k - 0.55) / 0.45)); p.armL = [Math.round(-6 - 20 * u), Math.round(-62 - 14 * u), 1]; if (!mk.talk) p.mouth = 'smile'; p.eyes.mode = 'open'; }
      } else {
        p.pose = 'idle'; p.armL = [-17, -15];
        p.armR = [Math.round(23 + Math.sin(pt * 8.5) * 4.5), Math.round(-82 + Math.cos(pt * 8.5) * 4)];
        p.ear = Math.sin(pt * 8.5) > 0 ? 1 : 0;
      }
      return;
    }
    if (tr.kind === 'guitar') { guitarPose(p, tr); return; }
    if (tr.kind === 'console') { // sitting on the floor with his back to us, the controller in both paws, thumbs going
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) { back(); p.legs = 'hidden'; } return; }
      if (ph === 'back') { p.legs = 'tuck'; return; } // getting up
      back(); p.legs = 'hidden'; p.bob = [0, 0.5, 1, 0.5][Math.floor(H.t * 1.6) & 3]; const phc = tr.t * (ph === 'do' ? 9 : 3), dy = Math.round(Math.sin(phc) * 2.5); p.hx = Math.round(Math.sin(tr.t * 2.3) * 1.5); p.armL = [-16, -40 + dy]; p.armR = [16, -40 - dy]; return;
    }
    if (tr.kind === 'pc') {
      if (ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; }
      if (ph === 'back') { p.legs = 'tuck'; return; } // hopping off the chair
      back(); p.legs = 'hidden'; p.bob = [0, 0.5, 1, 0.5][Math.floor(H.t * 1.6) & 3]; const phP = tr.t * (ph === 'do' ? 16 : 6), spP = Math.sin(phP); p.armL = [-19, Math.round(-41 - spP * 2)]; p.armR = [19, Math.round(-41 + spP * 2)]; return;
    }
    if (tr.climb && ph === 'sit') { p.legs = 'tuck'; if (tr.t / 0.45 > 0.5) back(); return; } // scrambling up onto the chair, turning to the fridge
    if (tr.climb && ph === 'back' && tr.t >= tr.D.lead * 0.4) { p.legs = 'tuck'; return; } // hopping down
    back(); p.legs = 'stand';
    if (ph === 'back') { p.armL = [-22, -62]; p.armR = [17, -15]; return; } // pushes the fridge door shut
    const phR = tr.t * (ph === 'wait' ? 2.8 : tr.kind === 'wardrobe' ? 7.5 : 6.2), swR = Math.sin(phR), cwR = Math.cos(phR);
    p.bob = Math.round(Math.abs(swR) * 0.8);
    if (tr.kind === 'fridge') {
      p.armL = [Math.round(-18 - swR * 4), Math.round(-66 + cwR * 12)];
      p.armR = [Math.round(18 - swR * 4), Math.round(-66 - cwR * 12)];
    } else {
      p.armL = [Math.round(-25 + cwR * 3), Math.round(-55 + swR * 8)];
      p.armR = [Math.round(14 + swR * 6), Math.round(-54 + cwR * 7)];
    }
  }
  function parcelTrip(p, onReveal) {
    if (!p || H.room !== 'hall' || S().sleeping || H.showerSt || mk.eat || APP.scene !== 'home' || H.trans) return false;
    if (H.trip && H.trip.kind === 'walk') { rest.x = H.trip.mx; rest.y = H.trip.my; H.trip = null; }
    if (H.trip) return false;
    tripStart('parcel', null, true);
    if (!H.trip || H.trip.kind !== 'parcel') return false;
    const px = Math.round(p.x || 48), py = Math.round(p.y || 254);
    H.trip.path = [[Math.min(156, px + 18), py]];
    H.trip.parcel = p;
    H.trip.onReveal = onReveal;
    H.trip.pPh = 'go';
    return true;
  }
  function parcelTripTick(tr, dt) {
    const px = (tr.parcel && tr.parcel.x) || 48, py = (tr.parcel && tr.parcel.y) || 254;
    if (tr.ph === 'go') {
      tr.shY = tr.my;
      if (walkTick(tr, dt)) { tr.ph = 'do'; tr.pPh = 'antic'; tr.t = 0; tr.dir = -1; squish(1.12, 0.89); hop(55); }
      return;
    }
    if (tr.ph === 'do') {
      if (tr.pPh === 'antic' && tr.t >= 0.32) {
        tr.pPh = 'rip'; tr.t = 0; if (tr.parcel) { tr.parcel.st = 'open'; tr.parcel.t = 0; } AUDIO.play('rustle'); squish(0.92, 1.10, -0.05);
        for (let i = 0; i < 4; i++) fx.spawn('crumb', px + rnd(-5, 5), py - 10, { c: i % 2 ? '#e8d8b0' : '#f4e6c8', sz: 2, vx: rnd(-44, 44), vy: rnd(-65, -24), g: 240, life: 0.65 });
      } else if (tr.pPh === 'rip' && tr.t >= 0.55) {
        tr.pPh = 'peek'; tr.t = 0; face('wide', 'o', 0.45); lookAt(px, py - 4, 0.6);
      } else if (tr.pPh === 'peek' && tr.t >= 0.45) {
        tr.pPh = 'reveal'; tr.t = 0; hop(85); squish(0.88, 1.14); face('happy', 'laugh', 1.1);
        const fid = tr.onReveal ? tr.onReveal() : null;
        tr.revealId = fid;
      } else if (tr.pPh === 'reveal' && tr.t >= 0.95) {
        tr.ph = 'back'; tr.t = 0; tripLeave(tr);
      }
      return;
    }
    tr.shY = tr.my;
    if (walkTick(tr, dt)) H.trip = null;
  }
  return {
    TRIPS, VAC_TOP, bagDx, chairTick, drawGuitar, drawHeistRod, drawHeistRodGlow,
    drawStool, gHeld, gSmall, guitarCase, mirrorPose, parcelTrip, rackLift,
    tripLeave, tripOpen, tripPose, tripStart, tripTick, vacRide,
  };
});
