'use strict';
// ===== WebAudio: SFX, monkey voice (SPEECH, tools/tts.py) + synth fallback, chiptune music =====
try {
  if (typeof navigator !== 'undefined' && navigator.audioSession) {
    navigator.audioSession.type = 'playback';
  }
} catch (e) { }

const AUDIO = (() => {
  let ac = null, master, mLim = null, comp = null, sfxG, musG, musDuckG = null, musA = null, musB = null, ambG = null, ambSrc = null, ambF = null, ambRoom = null, voxG, voxIn = null, noiseBuf; const st = { sfx: true, music: true, voice: true };
  let unlockedSession = false, suspended = false, silEl = null, voxDucked = false, voxDuckT = null;

  function isActivatingEvent() {
    try {
      if (typeof window !== 'undefined' && window.event) {
        const tp = window.event.type;
        return tp === 'touchend' || tp === 'click' || tp === 'pointerup' || tp === 'keydown' || tp === 'mouseup';
      }
      if (typeof navigator !== 'undefined' && navigator.userActivation) {
        return !!navigator.userActivation.isActive;
      }
    } catch (e) { }
    return true;
  }

  function unlockSilentSwitch(canPlay) {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        if (navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      }
    } catch (e) { }
    if (!canPlay || unlockedSession || typeof document === 'undefined') return;
    try {
      if (!silEl) {
        silEl = document.createElement('audio');
        silEl.setAttribute('playsinline', '');
        silEl.setAttribute('webkit-playsinline', '');
        silEl.setAttribute('x-webkit-airplay', 'deny');
        silEl.preload = 'auto';
        silEl.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==';
        silEl.volume = 0.01;
      }
      const p = silEl.play();
      if (p && p.then) {
        p.then(() => { unlockedSession = true; }).catch(() => { });
      } else {
        unlockedSession = true;
      }
    } catch (e) { }
  }

  // Round 20 (ios-safari-quirks): main.js calls init() on pointerdown AND on pointerup / touchend / click / keys — on a phone only the
  // latter count as a gesture, and iOS wants resume() plus a sound started right inside it (one silent sample; older iPhones need it)
  let unlockedN = 0;
  function silent() {
    if (!ac) return;
    try {
      const sr = ac.sampleRate || 44100;
      const b = ac.createBuffer(1, 1, sr), src = ac.createBufferSource();
      src.buffer = b;
      src.connect(ac.destination);
      src.start(0);
      unlockedN++;
    } catch (e) { }
  }

  function flushWake() {
    if (!ac || ac.state !== 'running' || suspended || (typeof document !== 'undefined' && document.hidden)) return;
    const pw = SP.pendWake, pf = SP.pendFx, nowT = performance.now();
    SP.pendWake = null; SP.pendFx = null;
    if (st.voice) {
      if (pw && nowT - pw.t <= 12000 && (!pf || pw.t >= pf.t)) say(pw.text, pw.o);
      else if (pf && nowT - pf.t <= 2000) fx(pf.kind, pf.rate, pf.o);
    }
    if (st.music && !duckSrcs.has('pause') && !music.running()) music.start();
    if (ambRoom) setAmbience(ambRoom);
    if (SP.ok && !SP.warm) warm();
  }

  function init() {
    if (typeof document !== 'undefined' && document.hidden) return false;
    const wasSuspended = suspended;
    suspended = false;
    const act = isActivatingEvent();
    unlockSilentSwitch(act);
    if (ac && ac.state === 'closed') {
      ac = null; master = mLim = comp = sfxG = musG = musDuckG = musA = musB = ambG = ambSrc = ambF = voxG = voxIn = noiseBuf = null;
      voxDucked = false; if (voxDuckT) { clearTimeout(voxDuckT); voxDuckT = null; }
      music.resetCtx();
      SP.cache.clear(); SP.cacheSizes.clear(); SP.cacheBytes = 0; SP.warm = 0;
    }
    if (ac) {
      if (ac.state === 'running' && !wasSuspended) {
        if (SP.pendWake || SP.pendFx) flushWake();
        if (st.music && !duckSrcs.has('pause') && !music.running()) music.start();
        if (ambRoom && !ambSrc && st.music) setAmbience(ambRoom);
        return true;
      }
      if (master) {
        try {
          master.gain.cancelScheduledValues(ac.currentTime);
          master.gain.setValueAtTime(0.8, ac.currentTime);
        } catch (e) { }
        try { master.gain.value = 0.8; } catch (e) { }
      }
      if (ac.state !== 'running' && ac.state !== 'closed') {
        try {
          const p = ac.resume();
          if (p && p.then) p.then(flushWake).catch(() => { });
        } catch (e) { }
        silent();
      } else {
        flushWake();
      }
      if (sfxG) sfxG.gain.value = st.sfx ? 0.55 : 0;
      if (voxG) voxG.gain.value = st.voice ? 0.92 : 0;
      if (musG) {
        const mv = (st.music && !quietF && !duckSrcs.size) ? 0.16 : 0;
        try { musG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { }
        musG.gain.value = mv;
      }
      if (st.music && !duckSrcs.has('pause') && !music.running()) music.start();
      if (ambRoom && st.music && ac.state === 'running') setAmbience(ambRoom);
      return true;
    } // iOS: 'interrupted' after calls/background
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    try {
      if (ac.addEventListener) {
        ac.addEventListener('statechange', () => {
          if (ac && ac.state === 'running') flushWake();
        });
      }
    } catch (e) { }
    try {
      const p = ac.resume();
      if (p && p.then) p.then(flushWake).catch(() => { });
    } catch (e) { } // iOS: a fresh context starts 'suspended'
    silent();
    mLim = ac.createDynamicsCompressor();
    mLim.threshold.value = -1; mLim.knee.value = 0; mLim.ratio.value = 20;
    mLim.attack.value = 0.001; mLim.release.value = 0.05;
    mLim.connect(ac.destination);
    master = ac.createGain(); master.gain.value = 0.8; master.connect(mLim);
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxG = ac.createGain(); sfxG.gain.value = st.sfx ? 0.55 : 0; sfxG.connect(comp);
    voxG = ac.createGain(); voxG.gain.value = st.voice ? 0.92 : 0; voxG.connect(master);
    voxIn = ac.createGain(); voxIn.gain.value = 1;
    // G2-TrueClean+ (P2.5): voice is already transparently mastered offline (-2.0 dBTP limiter, 80 Hz HPF, mood contrast).
    // Bypass SFX compressor & old heavy rescue EQ so in-game playback matches the audition stand 1:1.
    let vn = voxIn;
    try {
      const vLim = ac.createDynamicsCompressor();
      vLim.threshold.value = -2; vLim.knee.value = 6; vLim.ratio.value = 4;
      vLim.attack.value = 0.003; vLim.release.value = 0.08;
      vn.connect(vLim); vn = vLim;
    } catch (e) {}
    vn.connect(voxG);
    musDuckG = ac.createGain(); musDuckG.gain.value = 1; musDuckG.connect(comp);
    musG = ac.createGain(); musG.gain.value = st.music ? 0.16 : 0; musG.connect(musDuckG);
    musA = ac.createGain(); musA.gain.value = 1; musA.connect(musG);
    musB = ac.createGain(); musB.gain.value = 0.0001; musB.connect(musG);
    music.bindBuses(musA, musB);
    ambG = ac.createGain(); ambG.gain.value = 0; ambG.connect(comp);
    const sr = ac.sampleRate || 44100;
    noiseBuf = ac.createBuffer(1, sr, sr);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (st.music && ac.state === 'running') { music.start(); if (ambRoom) setAmbience(ambRoom); }
    if (SP.ok) setTimeout(warm, 50);
    return true;
  }

  function suspend() {
    if (suspended) return;
    suspended = true;
    unlockedSession = false;
    SP.pendWake = null;
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'ambient';
      }
    } catch (e) { }
    try { music.stop(); } catch (e) { }
    try { stopAmbience(); } catch (e) { }
    try { hush(); } catch (e) { }
    if (voxDuckT) { clearTimeout(voxDuckT); voxDuckT = null; }
    voxDucked = false;
    if (musDuckG && ac) { try { musDuckG.gain.cancelScheduledValues(ac.currentTime); musDuckG.gain.value = 1; } catch (e) { } }
    if (typeof CHEEPS !== 'undefined' && CHEEPS.cancelDeferredSpeech) CHEEPS.cancelDeferredSpeech();
    if (hbdTimer) { clearTimeout(hbdTimer); hbdTimer = null; }
    if (radioTimer) { clearTimeout(radioTimer); radioTimer = null; }
    const keepPause = duckSrcs.has('pause');
    duckSrcs.clear();
    if (keepPause) duckSrcs.add('pause');
    for (const k in live) {
      try { stop(k); } catch (e) { }
    }
    for (const k in liveT) {
      clearTimeout(liveT[k]); delete liveT[k];
    }
    if (master && ac) {
      try {
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setValueAtTime(0, ac.currentTime);
      } catch (e) { }
      try { master.gain.value = 0; } catch (e) { }
    }
    if (ac && ac.state === 'running') {
      try {
        const p = ac.suspend();
        if (p && p.catch) p.catch(() => { });
      } catch (e) { }
    }
  }

  function resume() {
    if (typeof document !== 'undefined' && document.hidden) return false;
    suspended = false;
    unlockSilentSwitch(isActivatingEvent());
    if (ac && ac.state === 'closed') {
      ac = null; master = mLim = comp = sfxG = musG = musDuckG = musA = musB = ambG = ambSrc = ambF = voxG = voxIn = noiseBuf = null;
      voxDucked = false; if (voxDuckT) { clearTimeout(voxDuckT); voxDuckT = null; }
      music.resetCtx();
      SP.cache.clear(); SP.cacheSizes.clear(); SP.cacheBytes = 0; SP.warm = 0;
      return isActivatingEvent() ? init() : false;
    }
    if (!ac) return false;
    if (master) {
      try {
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setValueAtTime(0.8, ac.currentTime);
      } catch (e) { }
      try { master.gain.value = 0.8; } catch (e) { }
    }
    if (ac.state !== 'running' && ac.state !== 'closed') {
      try {
        const p = ac.resume();
        if (p && p.then) p.then(flushWake).catch(() => { });
      } catch (e) { }
      silent();
    } else {
      flushWake();
    }
    if (sfxG) sfxG.gain.value = st.sfx ? 0.55 : 0;
    if (voxG) voxG.gain.value = st.voice ? 0.92 : 0;
    if (musG) {
      const mv = (st.music && !quietF && !duckSrcs.size) ? 0.16 : 0;
      try { musG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { }
      musG.gain.value = mv;
    }
    if (st.music && ac.state === 'running' && !duckSrcs.has('pause') && !music.running()) music.start();
    if (ambRoom && st.music && ac.state === 'running') setAmbience(ambRoom);
    return true;
  }

  const now = () => ac.currentTime;
  function tone(f, dur, o = {}) {
    if (!ac || !st.sfx || suspended || (typeof document !== 'undefined' && document.hidden)) return; const t = now() + (o.delay || 0);
    const osc = ac.createOscillator(), g = ac.createGain(); osc.type = o.type || 'square'; osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
    const v = Math.max(0.0001, o.vol === undefined ? 0.3 : o.vol), a = o.a || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); if (o.hold) g.gain.setValueAtTime(v, t + Math.max(a, dur - o.hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc; if (o.lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); node = f2; }
    node.connect(g); g.connect(o.bus || sfxG); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, o = {}) {
    if (!ac || !st.sfx || suspended || (typeof document !== 'undefined' && document.hidden)) return; const t = now() + (o.delay || 0);
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const f = ac.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 0.8;
    const g = ac.createGain(); const v = Math.max(0.0001, o.vol === undefined ? 0.3 : o.vol), a = o.a || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); if (o.hold) g.gain.setValueAtTime(v, t + Math.max(a, dur - o.hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxG); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  const rv = (f, s = 0.8) => f * Math.pow(2, R(-s, s) / 12);
  const rvol = (v) => Math.max(0.0001, v * R(0.88, 1.12));
  function stopAmbience() {
    if (ambSrc) {
      try { ambSrc.stop(); } catch (e) { }
      try { ambSrc.disconnect(); } catch (e) { }
      ambSrc = null;
    }
    if (ambF) {
      try { ambF.disconnect(); } catch (e) { }
      ambF = null;
    }
    if (ambG && ac) {
      try { ambG.gain.cancelScheduledValues(ac.currentTime); ambG.gain.setValueAtTime(0.0001, ac.currentTime); } catch (e) { }
      ambG.gain.value = 0;
    }
  }
  function setAmbience(room) {
    ambRoom = room || null;
    if (!ac || !ambG || ac.state !== 'running' || suspended || !st.music || !ambRoom || (typeof document !== 'undefined' && document.hidden)) {
      stopAmbience();
      return;
    }
    stopAmbience();
    try {
      const t = ac.currentTime;
      if (ambRoom === 'kitchen') {
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 116;
        osc.connect(ambG);
        osc.start(t);
        ambSrc = osc;
        ambG.gain.setValueAtTime(0.0001, t);
        ambG.gain.linearRampToValueAtTime(0.014, t + 0.35);
      } else if (noiseBuf) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf; src.loop = true;
        const fl = ac.createBiquadFilter();
        fl.type = ambRoom === 'bath' ? 'bandpass' : 'lowpass';
        fl.frequency.value = ambRoom === 'balcony' ? 320 : ambRoom === 'bath' ? 600 : ambRoom === 'zal' ? 280 : 420;
        fl.Q.value = ambRoom === 'bath' ? 1.2 : 0.6;
        src.connect(fl); fl.connect(ambG);
        src.start(t, Math.random() * 0.5);
        ambSrc = src; ambF = fl;
        const tgt = ambRoom === 'balcony' ? 0.022 : 0.015;
        ambG.gain.setValueAtTime(0.0001, t);
        ambG.gain.linearRampToValueAtTime(tgt, t + 0.4);
      }
    } catch (e) { stopAmbience(); }
  }
  function setVoiceDuck(on, holdSec) {
    if (voxDuckT) { clearTimeout(voxDuckT); voxDuckT = null; }
    voxDucked = !!on;
    if (ac && musDuckG) {
      const t = ac.currentTime;
      const tgt = on ? 0.25 : 1; // -12 dB gentle dip under voice, never hard-muted to 0
      const dur = on ? 0.06 : 0.38;
      try {
        musDuckG.gain.cancelScheduledValues(t);
        musDuckG.gain.setValueAtTime(Math.max(0.0001, musDuckG.gain.value), t);
        musDuckG.gain.linearRampToValueAtTime(tgt, t + dur);
      } catch (e) { musDuckG.gain.value = tgt; }
    }
    if (on && holdSec > 0) {
      voxDuckT = setTimeout(() => {
        voxDuckT = null;
        if (!SP.active.length && ac && ac.currentTime >= SP.busy - 0.05) setVoiceDuck(false);
        else if (!SP.active.length) setVoiceDuck(false);
      }, Math.round((holdSec + 0.08) * 1000));
    }
  }
  // long appliance sounds (kettle, microwave) go through their own gain so a tap can stop them early
  const live = {}, liveT = {};
  let hbdTimer = null, radioTimer = null;
  function liveBus(name, dur) { stop(name); const t = now(), g = ac.createGain(); g.gain.setValueAtTime(1, t); g.connect(sfxG); live[name] = g; liveT[name] = setTimeout(() => { delete liveT[name]; if (live[name] === g) delete live[name]; try { g.disconnect(); } catch (e) { } }, dur * 1000 + 200); return g; }
  function stop(name) {
    if (liveT[name]) { clearTimeout(liveT[name]); delete liveT[name]; }
    if (name === 'hbd' && hbdTimer) { clearTimeout(hbdTimer); hbdTimer = null; }
    if (name === 'radio' && radioTimer) { clearTimeout(radioTimer); radioTimer = null; }
    if (name === 'hbd' || name === 'disco') duck(false, name);
    if (name === 'radio') duck(false, 'radio', 0.55);
    const g = live[name]; if (!g || !ac) return; delete live[name];
    try {
      const t = now(); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      setTimeout(() => { try { g.disconnect(); } catch (e) { } }, 100);
    } catch (e) { }
  }
  const SFX = {
    click: () => tone(rv(1046, 0.6), 0.05, { vol: rvol(0.12) }),
    tab: () => { tone(rv(784, 0.6), 0.04, { vol: rvol(0.1) }); tone(rv(1046, 0.6), 0.05, { vol: rvol(0.1), delay: 0.03 }); },
    coin: () => { tone(rv(988, 0.6), 0.07, { vol: rvol(0.18) }); tone(rv(1319, 0.6), 0.16, { vol: rvol(0.18), delay: 0.06 }); },
    combo: (c) => { const idx = Math.max(0, Math.min(PENTA.length - 1, Math.floor((c || 1) - 1))); const f = 523.25 * Math.pow(2, PENTA[idx] / 12); tone(f, 0.095, { type: 'triangle', vol: 0.14 }); tone(f * 2, 0.06, { type: 'sine', vol: 0.055, delay: 0.015 }); noise(0.028, { f: 5400, q: 1.8, vol: 0.038, delay: 0.01 }); },
    buy: () => { tone(1319, 0.06, { vol: 0.15 }); tone(1568, 0.06, { vol: 0.15, delay: 0.06 }); tone(2093, 0.22, { vol: 0.15, delay: 0.12, type: 'triangle' }); noise(0.12, { f: 6000, vol: 0.08, delay: 0.02 }); },
    nope: () => { tone(rv(220, 0.6), 0.12, { vol: rvol(0.16) }); tone(rv(185, 0.6), 0.18, { vol: rvol(0.16), delay: 0.1 }); },
    chomp: () => { noise(0.07, { f: rv(900, 1.1), q: 1.2, vol: rvol(0.35) }); noise(0.06, { f: rv(700, 1.1), q: 1.2, vol: rvol(0.3), delay: 0.13 }); },
    gulp: () => tone(rv(420, 0.8), 0.14, { type: 'sine', slide: rv(160, 0.8), vol: rvol(0.3) }),
    burp: () => { tone(95, 0.45, { type: 'sawtooth', vib: [24, 18], lp: 600, vol: 0.32, slide: 70 }); noise(0.35, { f: 300, q: 2, vol: 0.12 }); },
    giggle: () => { for (let i = 0; i < 6; i++) tone(R(700, 1050), 0.07, { type: 'triangle', vol: 0.16, delay: i * 0.085, slide: R(900, 1300) }); },
    boop: () => tone(rv(520, 0.8), 0.12, { type: 'sine', slide: rv(1240, 0.8), vol: rvol(0.28) }),
    happy: () => { [659, 784, 988].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.14, delay: i * 0.07 })); },
    sad: () => { tone(392, 0.2, { type: 'triangle', vol: 0.14, slide: 330 }); tone(311, 0.3, { type: 'triangle', vol: 0.14, delay: 0.18, slide: 262 }); },
    pop: () => { noise(0.05, { f: rv(2400, 0.9), q: 1, vol: rvol(0.22) }); tone(rv(880, 0.9), 0.05, { type: 'sine', slide: rv(1500, 0.9), vol: rvol(0.12) }); },
    bubble: () => tone(R(500, 900), 0.06, { type: 'sine', slide: R(1100, 1700), vol: 0.1 }),
    scrub: () => noise(0.06, { f: R(2500, 3800), q: 1.5, vol: 0.07 }),
    splash: () => noise(0.5, { f: 1800, f2: 500, q: 0.6, vol: 0.2 }),
    shower: () => noise(0.25, { f: 4200, q: 0.4, vol: 0.06, a: 0.05 }),
    jump: () => tone(rv(330, 0.7), 0.12, { slide: rv(760, 0.7), vol: rvol(0.12) }),
    spring: () => tone(260, 0.25, { type: 'triangle', slide: 1200, vib: [30, 60], vol: 0.18 }),
    hit: () => { noise(0.015, { f: rv(3100, 0.8), q: 1.8, vol: rvol(0.24) }); tone(rv(150, 0.8), 0.13, { type: 'sine', slide: 42, vol: rvol(0.28) }); noise(0.18, { ft: 'lowpass', f: 500, f2: 140, q: 0.7, vol: rvol(0.26) }); },
    crack: () => { noise(0.1, { f: rv(3000, 0.9), q: 2, vol: rvol(0.2) }); noise(0.08, { f: rv(1500, 0.9), q: 2, vol: rvol(0.18), delay: 0.07 }); },
    whoosh: () => noise(0.25, { f: rv(600, 0.9), f2: rv(2400, 0.9), q: 0.8, vol: rvol(0.12) }),
    flap: () => { tone(rv(300, 0.9), 0.08, { type: 'triangle', slide: rv(520, 0.9), vol: rvol(0.12) }); noise(0.08, { f: rv(1500, 0.9), vol: rvol(0.05) }); },
    level: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, { vol: 0.14, delay: i * 0.08 })); tone(1318, 0.3, { type: 'triangle', vol: 0.14, delay: 0.32 }); },
    fail: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, { vol: 0.14, delay: i * 0.13, type: 'triangle' })); },
    star: () => { for (let i = 0; i < 5; i++) tone(1568 + i * 220, 0.08, { type: 'triangle', vol: 0.08, delay: i * 0.05 }); },
    snore: () => { noise(1.1, { f: 380, q: 3, vol: 0.12, a: 0.5 }); tone(85, 1.0, { type: 'sawtooth', lp: 260, vol: 0.08, a: 0.4 }); },
    yawn: () => tone(520, 0.7, { type: 'sine', slide: 220, vib: [6, 20], vol: 0.18, a: 0.1 }),
    lift: () => { tone(160, 0.25, { type: 'sawtooth', lp: 700, slide: 110, vol: 0.2 }); },
    clank: () => { tone(1800, 0.2, { type: 'square', vol: 0.06 }); tone(2400, 0.15, { type: 'square', vol: 0.05 }); noise(0.1, { f: 5000, vol: 0.08 }); },
    drum: (i) => {
      const idx = (typeof i === 'number') ? Math.min(3, Math.max(0, Math.floor(i))) : 0;
      if (idx === 0) {
        // 0) Красная бочка: глубокий басовый удар (Deep Bass Conga / Tumbadora)
        tone(130, 0.32, { type: 'sine', slide: 55, vol: 0.46, a: 0.003 });
        tone(85, 0.18, { type: 'triangle', slide: 48, lp: 280, vol: 0.28, a: 0.003 });
        noise(0.05, { f: 340, q: 2.2, vol: 0.20, ft: 'bandpass' });
      } else if (idx === 1) {
        // 1) Жёлтая бочка: упругий шлепок конги (Conga Slap / Mid Wood Tom)
        tone(300, 0.22, { type: 'sine', slide: 175, vol: 0.40, a: 0.002 });
        tone(460, 0.11, { type: 'triangle', slide: 250, lp: 1400, vol: 0.18, a: 0.002 });
        noise(0.06, { f: 1400, f2: 750, q: 2.6, vol: 0.26, ft: 'bandpass' });
      } else if (idx === 2) {
        // 2) Зелёная бочка: открытый звонкий бонго (High Open Bongo / Quinto)
        tone(480, 0.25, { type: 'sine', slide: 392, vol: 0.38, a: 0.003, vib: [12, 6] });
        tone(960, 0.13, { type: 'triangle', slide: 784, lp: 2200, vol: 0.16, a: 0.002 });
        noise(0.045, { f: 2800, q: 3.2, vol: 0.18, ft: 'bandpass' });
      } else {
        // 3) Синяя бочка: звонкий стальной римшот / тимбалес (Steel Rimshot / Timbale)
        tone(784, 0.22, { type: 'square', slide: 700, lp: 2600, vol: 0.18, a: 0.002 });
        tone(1480, 0.16, { type: 'sine', slide: 1320, vol: 0.22, a: 0.002 });
        noise(0.05, { f: 6500, q: 3.5, vol: 0.22, ft: 'highpass' });
      }
    },
    fly: () => tone(R(180, 220), 0.12, { type: 'sawtooth', lp: 900, vib: [60, 30], vol: 0.03 }),
    harvest: () => { tone(660, 0.06, { type: 'triangle', vol: 0.15 }); tone(990, 0.12, { type: 'triangle', vol: 0.15, delay: 0.05 }); noise(0.08, { f: 1200, vol: 0.08 }); },
    water: () => { for (let i = 0; i < 4; i++) tone(R(600, 1200), 0.05, { type: 'sine', slide: R(300, 500), vol: 0.08, delay: i * 0.06 }); },
    // friends & pillows (no voices: soft creature sounds)
    purr: () => { for (let i = 0; i < 16; i++) noise(0.045, { f: R(150, 210), q: 1.4, vol: 0.16, delay: i * 0.042, ft: 'lowpass' }); tone(52, 0.7, { type: 'sawtooth', lp: 200, vol: 0.06, a: 0.08 }); },
    mew: () => { tone(620, 0.16, { type: 'triangle', slide: 900, vib: [8, 25], vol: 0.12 }); tone(880, 0.22, { type: 'triangle', slide: 560, vol: 0.1, delay: 0.14 }); },
    mumble: () => { for (let i = 0; i < 3; i++) tone(R(140, 185), 0.12, { type: 'triangle', lp: 650, slide: R(110, 140), vol: 0.22, delay: i * 0.15 }); },
    // Round 7 #2 Жучок (ui-sound-design: «playful» = high + bouncy, short; game-audio mixing: a friend's call sits under the UI, ~0.05): a tiny trill + the keys jingling on his ring
    chirr: () => { for (let i = 0; i < 4; i++) tone(R(2050, 2200) + (i % 2) * 420, 0.04, { type: 'triangle', vol: 0.055, delay: i * 0.05, slide: 2500 + (i % 2) * 320 }); SFX.jingle(0.22); },
    jingle: (d) => { const t0 = typeof d === 'number' ? d : 0; for (let k = 0; k < 3; k++) { tone(R(3700, 4700), 0.12, { type: 'sine', vol: 0.03, delay: t0 + k * 0.065 }); noise(0.035, { f: 7000, q: 4, vol: 0.025, delay: t0 + k * 0.065 }); } },
    // his «Щёточка»: soft scrub strokes over the fur (band-passed noise sweeping up and back)
    brush: () => { for (let k = 0; k < 4; k++) noise(0.16, { f: k % 2 ? 2600 : 1600, f2: k % 2 ? 1600 : 2600, q: 1.2, vol: 0.06, a: 0.03, delay: k * 0.19 }); },
    buzz: () => tone(R(230, 260), 0.5, { type: 'sawtooth', lp: 1500, vib: [26, 28], vol: 0.07, a: 0.06 }),
    squeak: () => { tone(R(1350, 1600), 0.08, { type: 'sine', slide: R(1900, 2300), vol: 0.13 }); tone(R(1100, 1300), 0.07, { type: 'sine', slide: R(1600, 1900), vol: 0.1, delay: 0.09 }); },
    squeeze: () => { tone(900, 0.28, { type: 'sine', slide: 1500, vib: [14, 40], vol: 0.12 }); },
    sizzle: () => { noise(0.4, { f: 5200, ft: 'highpass', q: 0.4, vol: 0.09, a: 0.02 }); for (let i = 0; i < 5; i++) noise(0.02, { f: R(2500, 4200), q: 2, vol: 0.14, delay: R(0, 0.35) }); },
    puk: () => { tone(R(95, 110), 0.22, { type: 'sawtooth', lp: 420, slide: R(70, 80), vib: [32, 18], vol: 0.24, a: 0.01 }); noise(0.18, { f: 260, q: 1.4, vol: 0.12, delay: 0.02 }); }, // Москит's comic «пук» at the bite (a low blat)
    bite: () => { tone(1500, 0.05, { type: 'square', slide: 700, vol: 0.12 }); noise(0.06, { f: 2500, q: 1.5, vol: 0.15, delay: 0.03 }); [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.13, delay: 0.16 + i * 0.06 })); },
    // «Все вместе»: 8 s disco loop (four-on-the-floor kick, off-beat hats, octave bass, bouncy square hook), countdown beeps, candles blown out, a little crowd «yay»
    disco: () => { const bus = liveBus('disco', 8.4), B = 0.5, N = (n) => 440 * Math.pow(2, (n - 69) / 12), bass = [45, 45, 48, 50], mel = [76, 79, 81, 79, 76, -1, 74, 76, 72, -1, 74, 76, 79, -1, 76, -1];
      for (let i = 0; i < 16; i++) { const d = i * B, r = bass[Math.floor(i / 4) % 4], m = mel[i];
        tone(150, 0.16, { type: 'sine', slide: 45, vol: 0.34, delay: d, bus }); noise(0.04, { f: 8000, ft: 'highpass', vol: 0.06, delay: d + B / 2, bus });
        tone(N(r), B * 0.45, { type: 'triangle', vol: 0.16, delay: d, bus }); tone(N(r + 12), B * 0.4, { type: 'triangle', vol: 0.12, delay: d + B / 2, bus });
        if (m > 0) tone(N(m), B * 0.42, { type: 'square', lp: 2600, vol: 0.055, delay: d, bus }); } },
    // Round 7 #5: the sill radio — 6.4 s of a cheerful AM-radio tune (a narrow band-passed square melody + a plucky bass, a little hiss)
    radio: () => { const bus = liveBus('radio', 6.6), B = 0.4, N = (n) => 440 * Math.pow(2, (n - 69) / 12), mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 81, 77, 74, 72], bass = [48, 43, 45, 41];
      if (radioTimer) { clearTimeout(radioTimer); radioTimer = null; }
      duck(true, 'radio', 0.55);
      radioTimer = setTimeout(() => { radioTimer = null; duck(false, 'radio', 0.55); }, 6550);
      noise(6.3, { f: 3200, q: 0.6, vol: 0.018, a: 0.1, bus });
      for (let i = 0; i < 16; i++) { const d = 0.1 + i * B; tone(N(mel[i]), B * 0.7, { type: 'square', lp: 1800, vol: 0.05, delay: d, bus }); if (i % 2 === 0) tone(N(bass[Math.floor(i / 4) % 4]), B * 0.6, { type: 'triangle', vol: 0.14, delay: d, bus }); } },
    // Round 7 #8: the guitar — the bag's zip; a sloppy strum (a few plucked, detuned strings, not quite together); a wrong string: a buzzing twang
    zip: () => { for (let i = 0; i < 16; i++) noise(0.014, { f: 2600 + i * 90 + R(-200, 200), q: 2.4, vol: 0.06, delay: i * 0.024 }); noise(0.42, { f: 1800, f2: 3400, q: 1.1, vol: 0.025 }); },
    strum: () => { const C = [[196, 247, 294, 392, 494], [131, 165, 196, 262, 330], [147, 220, 294, 370, 440], [165, 247, 330, 392, 494]][Math.floor(Math.random() * 4)], seq = Math.random() < 0.4 ? C.slice().reverse().slice(0, 3) : C;
      seq.forEach((f, i) => { const d = f * Math.pow(2, R(-35, 35) / 1200), w = i * R(0.012, 0.032); tone(d, 0.9, { type: 'sawtooth', lp: 1700, vol: 0.045, delay: w }); tone(d * 2.003, 0.35, { type: 'triangle', vol: 0.02, delay: w }); });
      noise(0.025, { f: 3200, q: 0.9, vol: 0.06 }); },
    // Round 9 #1: a baby slaps the closed bag — a soft cloth slap, a hollow body thump and the strings ringing muffled inside
    bzdyn: () => { noise(0.07, { f: 500, q: 0.8, vol: 0.2 }); tone(120, 0.22, { type: 'sine', slide: 55, vol: 0.32 }); [98, 147, 196, 247].forEach((f, i) => tone(f * Math.pow(2, R(-25, 25) / 1200), 0.55, { type: 'triangle', lp: 650, vol: 0.05, delay: 0.012 + i * 0.008 })); },
    twang: () => { const f = R(82, 98); tone(f, 0.75, { type: 'sawtooth', lp: 1100, slide: f * 0.86, vib: [9, 7], vol: 0.13 }); tone(f * 2.04, 0.5, { type: 'square', lp: 900, slide: f * 1.6, vol: 0.04 }); noise(0.16, { f: 240, q: 2.6, vol: 0.1 }); },
    // Round 7 #7: the soundbar's bass test — a deep boom, a sub thump and a wide whoosh
    bass: () => { tone(58, 0.7, { type: 'sine', slide: 38, vol: 0.5 }); tone(116, 0.32, { type: 'triangle', slide: 70, vol: 0.16 }); noise(0.08, { f: 180, q: 1, vol: 0.22 }); noise(0.9, { f: 300, f2: 2600, q: 0.6, vol: 0.05, a: 0.2 }); tone(58, 0.5, { type: 'sine', slide: 40, vol: 0.35, delay: 0.42 }); },
    beep: () => tone(880, 0.12, { type: 'square', lp: 3000, vol: 0.12 }),
    beepGo: () => tone(1320, 0.22, { type: 'square', lp: 3200, vol: 0.13 }),
    blow: () => { noise(0.55, { f: 900, f2: 300, q: 0.5, vol: 0.16, a: 0.05 }); },
    // Round 9 #3: his jig on the rug — a bouncy 6/8 tune on a square «fiddle» over a plucked bass; «та-да» when he finishes
    jig: () => { const N = (n) => 440 * Math.pow(2, (n - 69) / 12), B = 0.19, mel = [74, 78, 81, 78, 74, 78, 81, 83, 81, 78, 76, 74, 76, 78, 74], bus = liveBus('jig', B * mel.length + 0.4); // Round 12 #1: a live sound — cut off when he leaves the zal
      mel.forEach((n, i) => tone(N(n), B * (i === mel.length - 1 ? 1.6 : 0.8), { type: 'square', lp: 2400, vol: 0.055, delay: i * B, bus }));
      for (let i = 0; i < mel.length; i += 3) tone(N(i % 6 ? 45 : 50), B * 1.2, { type: 'triangle', vol: 0.15, delay: i * B, bus }); },
    tada: () => { [[67, 71, 74], [72, 76, 79, 84]].forEach((ch, j) => ch.forEach((n) => { const f = 440 * Math.pow(2, (n - 69) / 12); tone(f, j ? 0.6 : 0.11, { type: 'triangle', vol: 0.09, delay: j * 0.14 }); tone(f, j ? 0.45 : 0.09, { type: 'square', lp: 2600, vol: 0.03, delay: j * 0.14 }); })); },
    cheer: () => { noise(0.7, { f: 1400, f2: 2200, q: 0.4, vol: 0.07, a: 0.06 }); [523, 659, 784].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.1, delay: 0.05 + i * 0.06 })); },
    camera: () => { noise(0.04, { f: 4000, vol: 0.25 }); noise(0.1, { f: 2000, vol: 0.15, delay: 0.06 }); },
    // kitchen & lamps: plastic rocker switch, the kettle swelling to a boil, microwave hum + fan, its three beeps
    switch: () => { noise(0.025, { f: rv(2600, 0.7), q: 1.4, vol: rvol(0.16) }); tone(rv(2200, 0.7), 0.012, { type: 'square', vol: rvol(0.04) }); tone(rv(160, 0.7), 0.045, { type: 'sine', slide: 90, vol: rvol(0.12) }); },
    boil: () => { const bus = liveBus('boil', 5); noise(5, { f: 260, f2: 950, q: 0.7, vol: 0.06, a: 2.6, hold: 0.35, bus }); noise(5, { f: 3200, ft: 'highpass', q: 0.3, vol: 0.012, a: 3.5, hold: 0.3, bus });
      for (let i = 0; i < 24; i++) { const k = i / 23; tone(R(340, 820), 0.045, { type: 'sine', slide: R(700, 1300), vol: 0.025 + 0.035 * k, delay: 1.1 + 3.7 * Math.sqrt(k) + R(-0.08, 0.08), bus }); } },
    micro: () => { const bus = liveBus('micro', 4); tone(2093, 0.07, { type: 'square', lp: 2800, vol: 0.05, bus }); tone(100, 4, { type: 'sawtooth', lp: 320, vol: 0.05, a: 0.12, hold: 0.15, delay: 0.1, bus }); tone(200, 4, { type: 'sine', vol: 0.018, a: 0.15, hold: 0.15, delay: 0.1, bus }); noise(4, { f: 900, q: 0.5, vol: 0.022, a: 0.2, hold: 0.15, delay: 0.1, bus }); },
    // a baby's whiny «Э-э-э-э-э!»: sawtooth voice (rising, wobbling, falling) through 'э' formants + a nasal band, pulsing like crying
    // (the fallback — Round 9 #13: VOX.whine plays his own recording)
    whine: () => {
      if (!ac || !st.sfx || suspended || (typeof document !== 'undefined' && document.hidden)) return;
      const t = now() + 0.02, dur = 1.3, k = (SP.rate || 1) * R(0.97, 1.04);
      const o = ac.createOscillator(); o.type = 'sawtooth'; const fq = o.frequency;
      fq.setValueAtTime(520 * k, t); fq.linearRampToValueAtTime(640 * k, t + 0.24); fq.linearRampToValueAtTime(585 * k, t + 0.52); fq.linearRampToValueAtTime(655 * k, t + 0.8); fq.exponentialRampToValueAtTime(450 * k, t + dur);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 7.5; vg.gain.value = 16 * k; vib.connect(vg); vg.connect(fq);
      const out = ac.createGain(); out.gain.setValueAtTime(0.0001, t);
      const P = [0, 0.27, 0.53, 0.8]; P.forEach((p0, i) => { const top = i === P.length - 1 ? 0.62 : 0.55; out.gain.exponentialRampToValueAtTime(top, t + p0 + 0.05); out.gain.exponentialRampToValueAtTime(i === P.length - 1 ? top * 0.8 : 0.2, t + p0 + 0.24); });
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      for (const [f, q, g] of [[280, 4, 0.5], [750, 6, 1.1], [2400, 10, 0.55], [3400, 12, 0.3]]) { const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const gg = ac.createGain(); gg.gain.value = g; o.connect(bp); bp.connect(gg); gg.connect(out); }
      out.connect(sfxG); o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
    },
    // walk-to trips: soft plush footsteps, the fridge seal + compressor hum, rummaging, the office chair, keyboard clacks (short, quiet, randomised)
    step: () => { noise(0.035, { f: R(380, 560), q: 0.9, vol: 0.045 }); tone(R(95, 120), 0.04, { type: 'sine', slide: 70, vol: 0.045 }); },
    fridge: () => { noise(0.09, { f: 900, f2: 300, q: 0.7, vol: 0.12 }); tone(118, 0.55, { type: 'sine', vol: 0.022, a: 0.08, hold: 0.3, delay: 0.05 }); },
    fridgeClose: () => { tone(85, 0.09, { type: 'sine', slide: 55, vol: 0.2 }); noise(0.05, { f: 420, q: 0.8, vol: 0.1 }); },
    rustle: () => noise(R(0.06, 0.11), { f: R(1800, 3400), q: 0.9, vol: 0.055 }),
    scrape: () => { noise(R(0.14, 0.19), { f: R(380, 520), q: 1.3, vol: 0.05 }); tone(R(150, 175), 0.12, { type: 'sawtooth', slide: R(115, 135), lp: 520, vol: 0.016 }); }, // chair legs on the tiles
    creak: () => { tone(R(240, 280), 0.14, { type: 'sawtooth', slide: R(170, 200), lp: 900, vol: 0.04 }); noise(0.05, { f: 700, q: 2, vol: 0.035, delay: 0.05 }); },
    keys: () => { for (let i = 0; i < 3; i++) noise(0.018, { f: R(3000, 4200), q: 2.2, vol: 0.045, delay: i * R(0.07, 0.11) }); },
    // Round 7 #6: the consoles — controller clicks; boot sounds: a soft synth swell (PS5) / a crisp snap and a little chime (Switch 2)
    pad: () => { for (let i = 0; i < 2; i++) { noise(0.012, { f: R(1800, 2600), q: 3, vol: 0.04, delay: i * R(0.08, 0.13) }); tone(R(520, 640), 0.015, { type: 'square', lp: 1400, vol: 0.012, delay: i * R(0.08, 0.13) }); } },
    bootPs: () => { tone(110, 1.1, { type: 'sine', vol: 0.12, a: 0.35, hold: 0.3 }); tone(220, 1.0, { type: 'triangle', lp: 900, vol: 0.05, a: 0.4, hold: 0.25 }); for (const [f, d] of [[659, 0.45], [988, 0.55], [1319, 0.65]]) tone(f, 0.6, { type: 'sine', vol: 0.03, a: 0.08, delay: d }); },
    bootSw: () => { noise(0.02, { f: 3200, q: 2.5, vol: 0.14 }); tone(1600, 0.02, { type: 'square', lp: 3000, vol: 0.05 }); noise(0.018, { f: 2600, q: 2.5, vol: 0.1, delay: 0.09 }); for (const [f, d] of [[1047, 0.22], [1568, 0.32]]) tone(f, 0.16, { type: 'square', lp: 2400, vol: 0.035, delay: d, hold: 0.04 }); },
    // Round 7 #6b: «Банановые гонки» — the engine (a short buzz every 0.11 s, its pitch follows the speed), a crash, a tyre squeal, the last seconds' tick
    engine: (k) => { k = Math.max(0, Math.min(1, k || 0)); tone(52 + 92 * k, 0.15, { type: 'sawtooth', lp: 340 + 760 * k, vol: 0.03, a: 0.02 }); tone(104 + 184 * k, 0.12, { type: 'square', lp: 520 + 700 * k, vol: 0.009, a: 0.02 }); },
    crash: () => { noise(0.018, { f: rv(3400, 0.9), q: 1.6, vol: rvol(0.22) }); tone(rv(145, 0.8), 0.22, { type: 'sine', slide: 42, vol: rvol(0.28) }); noise(0.36, { ft: 'lowpass', f: 520, f2: 140, q: 0.6, vol: rvol(0.3) }); for (let i = 0; i < 4; i++) tone(R(2300, 3400), 0.05, { type: 'triangle', vol: 0.06, delay: 0.1 + i * R(0.04, 0.08) }); },
    skid: () => { noise(0.5, { f: 2800, f2: 1700, q: 5, vol: 0.12 }); tone(1250, 0.45, { type: 'sawtooth', vib: [17, 40], lp: 2200, vol: 0.025, slide: 980 }); },
    tick5: () => tone(rv(880, 0.6), 0.08, { type: 'square', lp: 2400, vol: rvol(0.1) }),
    ding: () => { for (const d of [0, 0.32, 0.64]) tone(rv(1975, 0.5), 0.16, { type: 'square', lp: 2600, vol: rvol(0.06), delay: d, hold: 0.05 }); },
    spLaser: (wt) => {
      if (wt === 1) tone(rv(1120, 0.9), 0.055, { type: 'square', slide: rv(620, 0.9), lp: 2800, vol: rvol(0.055) });
      else if (wt === 2) { tone(rv(420, 0.8), 0.075, { type: 'triangle', slide: rv(210, 0.8), vol: rvol(0.07) }); tone(rv(760, 0.8), 0.05, { type: 'sine', slide: rv(460, 0.8), vol: rvol(0.04) }); }
      else tone(rv(920, 0.9), 0.05, { type: 'triangle', slide: rv(480, 0.9), lp: 2600, vol: rvol(0.05) });
    },
    spBoom: (big) => {
      noise(0.015, { f: rv(big ? 2800 : 3500, 0.9), q: 1.5, vol: rvol(big ? 0.2 : 0.13) });
      tone(rv(big ? 140 : 155, 0.9), big ? 0.24 : 0.12, { type: 'sine', slide: 42, vol: rvol(big ? 0.24 : 0.14) });
      noise(big ? 0.34 : 0.18, { ft: 'lowpass', f: big ? 520 : 580, f2: 140, q: 0.8, vol: rvol(big ? 0.26 : 0.14) });
    },
    spPower: () => { for (let i = 0; i < 4; i++) tone(523 * Math.pow(1.18, i), 0.07, { type: 'triangle', vol: 0.09, delay: i * 0.045 }); },
    spBomb: () => {
      noise(0.55, { f: 1400, f2: 90, q: 0.6, vol: 0.34 });
      tone(140, 0.45, { type: 'sawtooth', slide: 38, lp: 800, vol: 0.26 });
      tone(660, 0.18, { type: 'sine', slide: 1320, vol: 0.12, delay: 0.05 });
    },
    spWarn: () => { for (const d of [0, 0.24]) { tone(440, 0.11, { type: 'sawtooth', slide: 310, lp: 1800, vol: 0.12, delay: d }); tone(220, 0.11, { type: 'square', lp: 900, vol: 0.07, delay: d }); } },
    spLoot: (combo) => { const idx = Math.max(0, Math.min(PENTA.length - 1, Math.floor(combo || 0))); const f = 659.25 * Math.pow(2, PENTA[idx] / 12); tone(f, 0.06, { type: 'sine', slide: f * 1.25, vol: 0.075 }); },
    // ---- Round 5 D: the things in the flat ----
    window: () => { tone(1400, 0.03, { type: 'square', vol: 0.05 }); noise(0.04, { f: 2200, q: 1.5, vol: 0.1 }); tone(R(230, 260), 0.22, { type: 'sawtooth', slide: R(170, 190), lp: 800, vol: 0.035, delay: 0.05 }); },
    street: (r) => { const k = r === 'balcony' ? 1.6 : 1; noise(2.9, { f: 380, f2: 300, ft: 'lowpass', q: 0.4, vol: 0.02 * k, a: 0.6, hold: 0.8 }); noise(2.4, { f: 1100, q: 0.5, vol: 0.008 * k, a: 0.8, delay: 0.3 });
      for (let i = 0; i < 3; i++) { const d = R(0.2, 2.4), f = R(2600, 3600); tone(f, 0.06, { type: 'sine', slide: f * 1.25, vol: 0.03, delay: d }); tone(f * 1.1, 0.05, { type: 'sine', slide: f * 0.9, vol: 0.025, delay: d + 0.08 }); }
      if (r === 'balcony' && Math.random() < 0.3) { const d = R(0.5, 2); tone(392, 0.22, { type: 'square', lp: 1400, vol: 0.025, delay: d }); tone(494, 0.22, { type: 'square', lp: 1400, vol: 0.02, delay: d }); } },
    wind: () => noise(1.4, { f: 400, f2: 1300, q: 0.9, vol: 0.06, a: 0.5 }),
    coo: () => { for (let i = 0; i < 3; i++) tone(R(300, 340), 0.16, { type: 'sine', slide: R(230, 260), vib: [18, 20], vol: 0.09, delay: i * 0.2 }); },
    knock: () => { for (let i = 0; i < 3; i++) { tone(R(1150, 1250), 0.12, { type: 'triangle', vol: 0.12, delay: i * 0.16 }); tone(R(2350, 2500), 0.08, { type: 'sine', vol: 0.05, delay: i * 0.16 }); noise(0.02, { f: 3000, q: 2, vol: 0.08, delay: i * 0.16 }); } },
    knockBack: () => { for (const d of [0, 0.22, 0.6]) { tone(R(950, 1050), 0.1, { type: 'triangle', vol: 0.07, lp: 1800, delay: d }); noise(0.02, { f: 2200, q: 2, vol: 0.05, delay: d }); } },
    knockAngry: () => { for (let i = 0; i < 7; i++) { tone(R(900, 1100), 0.08, { type: 'triangle', vol: 0.11, lp: 2000, delay: i * 0.09 }); noise(0.02, { f: 2400, q: 2, vol: 0.08, delay: i * 0.09 }); } },
    dingdong: () => { tone(659, 0.5, { type: 'sine', vol: 0.18, hold: 0.1 }); tone(1318, 0.3, { type: 'sine', vol: 0.03 }); tone(523, 0.8, { type: 'sine', vol: 0.18, delay: 0.42, hold: 0.1 }); tone(1046, 0.4, { type: 'sine', vol: 0.03, delay: 0.42 }); },
    thump: () => { noise(0.12, { f: 220, q: 0.8, vol: 0.3 }); tone(90, 0.12, { type: 'sine', slide: 60, vol: 0.2 }); },
    sneeze: () => { tone(420, 0.35, { type: 'triangle', slide: 620, vol: 0.06, a: 0.2 }); noise(0.25, { f: 3200, f2: 1400, q: 0.7, vol: 0.25, delay: 0.38 }); tone(700, 0.12, { type: 'sawtooth', lp: 1800, slide: 300, vol: 0.06, delay: 0.38 }); },
    wink: () => { tone(2093, 0.08, { type: 'triangle', vol: 0.1 }); tone(3136, 0.14, { type: 'sine', vol: 0.06, delay: 0.06 }); },
    ouch: () => { tone(1200, 0.06, { type: 'square', lp: 2600, slide: 1800, vol: 0.06 }); tone(700, 0.2, { type: 'triangle', slide: 1100, vol: 0.1, delay: 0.03 }); },
    ticks: () => { for (let i = 0; i < 10; i++) tone(i % 2 ? 1800 : 1500, 0.02, { type: 'square', lp: 3000, vol: 0.05, delay: i * 0.12 }); },
    cuckoo: () => { for (const d of [0, 0.55]) { tone(784, 0.18, { type: 'sine', vol: 0.18, delay: d, hold: 0.06 }); tone(622, 0.26, { type: 'sine', vol: 0.18, delay: d + 0.2, hold: 0.08 }); } },
    match: () => { noise(0.12, { f: 3500, f2: 1800, q: 0.8, vol: 0.18 }); noise(0.4, { f: 900, q: 0.6, vol: 0.06, delay: 0.1, a: 0.05 }); },
    clink: () => { for (let i = 0; i < 3; i++) { const f = R(2600, 3400); tone(f, 0.18, { type: 'sine', vol: 0.06, delay: i * 0.09 }); tone(f * 1.5, 0.1, { type: 'sine', vol: 0.03, delay: i * 0.09 }); } },
    chirp: () => { for (let i = 0; i < 4; i++) { const d = i * 0.13 + (i > 1 ? 0.12 : 0); tone(R(2600, 3000), 0.07, { type: 'sine', slide: R(3900, 4600), vol: 0.07, delay: d }); tone(R(3800, 4200), 0.05, { type: 'sine', slide: 2900, vol: 0.04, delay: d + 0.06 }); } }, // Round 10 #8: spring birds
    fan: () => { const bus = liveBus('fan', 2.2); noise(2, { ft: 'lowpass', f: 900, vol: 0.09, a: 0.25, hold: 1.4, bus }); for (let i = 0; i < 22; i++) noise(0.05, { f: 1500, q: 1.2, vol: 0.035, delay: 0.1 + i * 0.085, bus }); tone(96, 2, { type: 'triangle', vol: 0.05, a: 0.3, hold: 1.4, bus }); }, // a desk fan whirring
    season: () => { const N = [72, 76, 79, 84, 79, 84]; N.forEach((n, i) => tone(440 * Math.pow(2, (n - 69) / 12), i === N.length - 1 ? 0.5 : 0.12, { type: 'square', lp: 3500, vol: 0.08, delay: i * 0.1, hold: 0.05 })); noise(0.5, { f: 7000, q: 0.7, vol: 0.04, delay: 0.5, a: 0.02 }); }, // an event begins
    valve: () => { tone(620, 0.16, { type: 'square', lp: 2600, slide: 900, vol: 0.04 }); tone(1240, 0.12, { type: 'sine', slide: 1500, vol: 0.05, delay: 0.05 }); noise(0.1, { f: 1800, q: 3, vol: 0.04, delay: 0.02 }); }, // Round 10 #5: a squeaky radiator valve
    tink: () => { tone(R(2900, 3500), 0.12, { type: 'sine', vol: 0.07 }); tone(R(4600, 5200), 0.06, { type: 'sine', vol: 0.025 }); },
    screw: () => { for (let i = 0; i < 6; i++) { noise(0.018, { f: 3800, q: 4, vol: 0.07, delay: i * 0.07 }); tone(1500 + i * 60, 0.02, { type: 'square', lp: 3000, vol: 0.02, delay: i * 0.07 }); } tone(2600, 0.14, { type: 'sine', vol: 0.05, delay: 0.46 }); },
    clatter: () => { for (let i = 0; i < 8; i++) { tone(R(2200, 4200), 0.05, { type: 'square', lp: 5000, vol: 0.03, delay: i * R(0.03, 0.06) }); noise(0.02, { f: 5000, q: 2, vol: 0.04, delay: i * 0.05 }); } },
    drawer: () => { noise(0.22, { f: 500, f2: 800, q: 1.4, vol: 0.06 }); tone(120, 0.06, { type: 'sine', vol: 0.06, delay: 0.2 }); },
    gondola: () => { const bus = liveBus('gondola', 7.4), N = (n) => 440 * Math.pow(2, (n - 69) / 12), b = 0.36; let tt = 0.1; // a little barcarolle on an accordion-ish voice + lapping water
      for (const [n, d] of [[67, 1], [72, 1], [72, 1], [71, 2], [69, 1], [71, 1], [74, 1], [74, 2], [72, 1], [71, 1], [69, 1], [67, 1], [69, 1], [71, 2], [67, 3]]) { tone(N(n), b * d * 0.95, { type: 'triangle', vol: 0.07, vib: [5, 4], delay: tt, hold: 0.1, bus }); tone(N(n - 12), b * d * 0.9, { type: 'sawtooth', lp: 700, vol: 0.015, delay: tt, hold: 0.1, bus }); tt += b * d; }
      for (let i = 0; i < 6; i++) noise(0.9, { f: 500, q: 0.6, vol: 0.02, a: 0.4, delay: i * 1.1, bus }); },
    hob: () => { tone(2200, 0.012, { type: 'square', vol: 0.04 }); tone(140, 0.6, { type: 'sine', vol: 0.03, a: 0.3 }); },
    fry: () => { const bus = liveBus('fry', 1.7); noise(1.6, { f: 5200, ft: 'highpass', q: 0.4, vol: 0.06, a: 0.08, hold: 0.3, bus }); for (let i = 0; i < 14; i++) noise(0.02, { f: R(2500, 4500), q: 2, vol: 0.05, delay: R(0, 1.5), bus }); },
    flip: () => { noise(0.08, { f: 900, f2: 2400, q: 0.8, vol: 0.12 }); tone(500, 0.12, { type: 'sine', slide: 900, vol: 0.06 }); },
    splat: () => { noise(0.14, { f: rv(600, 0.9), f2: 200, q: 0.8, vol: rvol(0.3) }); tone(rv(180, 0.9), 0.12, { type: 'sine', slide: 80, vol: rvol(0.18) }); },
    thunk: () => { noise(0.015, { f: rv(2900, 0.9), q: 1.8, vol: rvol(0.14) }); tone(rv(150, 0.8), 0.11, { type: 'sine', slide: 42, vol: rvol(0.24) }); noise(0.08, { ft: 'lowpass', f: 480, f2: 140, q: 0.8, vol: rvol(0.12) }); },
    fill: () => { noise(1.4, { f: 1200, f2: 700, q: 0.7, vol: 0.07, a: 0.2, hold: 0.3 }); for (let i = 0; i < 8; i++) tone(R(500, 900), 0.05, { type: 'sine', slide: R(900, 1300), vol: 0.03, delay: R(0.2, 1.3) }); },
    wash: () => { const bus = liveBus('wash', 5.2); tone(90, 5, { type: 'sawtooth', lp: 260, vol: 0.03, a: 0.3, hold: 0.3, bus }); for (let i = 0; i < 4; i++) noise(1.1, { f: 500, f2: 900, q: 0.7, vol: 0.06, a: 0.4, delay: i * 1.25, bus });
      for (let i = 0; i < 10; i++) tone(R(300, 600), 0.06, { type: 'sine', slide: R(600, 900), vol: 0.025, delay: R(0.2, 4.8), bus }); },
    spin: () => { const bus = liveBus('spin', 3.4); tone(120, 3.2, { type: 'sawtooth', slide: 520, lp: 1200, vol: 0.04, a: 0.3, hold: 0.4, bus }); tone(240, 3.2, { type: 'sine', slide: 1040, vol: 0.02, a: 0.3, hold: 0.4, bus });
      noise(3.2, { f: 400, f2: 2200, q: 0.6, vol: 0.04, a: 0.5, hold: 0.4, bus }); for (let i = 0; i < 16; i++) noise(0.03, { f: 300, q: 1.5, vol: 0.06, delay: 0.8 + i * 0.14, bus }); },
    washDone: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.1, delay: i * 0.12 })); },
    faucet: () => { noise(2.4, { f: 2600, q: 0.5, vol: 0.06, a: 0.1, hold: 0.4 }); noise(2.4, { f: 700, q: 0.8, vol: 0.03, a: 0.1, hold: 0.4 }); },
    hum: () => tone(100, 1.2, { type: 'sawtooth', lp: 300, vol: 0.03, a: 0.2 }),
    ribbit: () => { for (const d of [0, 0.26]) tone(220, 0.12, { type: 'square', lp: 900, slide: 150, vib: [45, 30], vol: 0.1, delay: d }); },
    choir: () => { for (const f of [523, 659, 784, 1046]) tone(f, 1.6, { type: 'triangle', vib: [5, 6], lp: 2200, vol: 0.04, a: 0.4, hold: 0.5 }); },
    honk: () => { tone(560, 0.16, { type: 'square', lp: 1500, slide: 480, vol: 0.08 }); tone(600, 0.2, { type: 'square', lp: 1500, slide: 430, vol: 0.08, delay: 0.2 }); },
    dig: () => { for (let i = 0; i < 3; i++) noise(0.08, { f: R(500, 800), q: 0.9, vol: 0.12, delay: i * 0.14 }); },
    // Round 6 B, the hall: the robot vacuum (two start chirps, a motor whirr + brush hiss, ~7 s), a dial-up modem chirp (router), a boot chime (Linux box), a spooky «бу» (masks)
    vacuum: () => { const bus = liveBus('vacuum', 7.6); [988, 1319].forEach((f, i) => tone(f, 0.09, { type: 'sine', vol: 0.08, delay: i * 0.1, bus })); tone(170, 7.2, { type: 'sawtooth', lp: 420, vol: 0.035, a: 0.4, hold: 0.5, delay: 0.2, vib: [7, 6], bus }); noise(7.2, { f: 2400, q: 0.6, vol: 0.02, a: 0.5, hold: 0.5, delay: 0.2, bus }); },
    // Round 6 E: the phone comes out (two soft blips), a crate lands (a wooden thud), the overhang is sawn off (a rasp)
    phone: () => { tone(1320, 0.07, { type: 'sine', vol: 0.08 }); tone(1760, 0.09, { type: 'sine', vol: 0.08, delay: 0.09 }); },
    crate: () => { tone(rv(150, 0.8), 0.12, { type: 'triangle', slide: 70, vol: rvol(0.2) }); noise(0.1, { f: rv(700, 0.9), q: 0.8, vol: rvol(0.12) }); },
    saw: () => { for (let i = 0; i < 4; i++) noise(0.07, { f: 2400 + i * 300, q: 2.5, vol: 0.06, delay: i * 0.08 }); },
    modem: () => { [1200, 2100, 1800, 2400, 1300].forEach((f, i) => tone(f, 0.11, { type: 'square', lp: 2600, vol: 0.04, delay: i * 0.12 })); noise(0.5, { f: 1800, q: 1.2, vol: 0.03, delay: 0.6 }); },
    boot: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.09, delay: i * 0.11 })); },
    // Round 6 C: curtain rings sliding along the rod + the swish of heavy fabric
    curtain: () => { noise(0.8, { f: 2600, f2: 1300, q: 0.9, vol: 0.05, a: 0.08 }); noise(0.9, { f: 500, q: 0.5, vol: 0.035, a: 0.2 }); for (let i = 0; i < 6; i++) tone(R(3200, 4200), 0.025, { type: 'square', lp: 5000, vol: 0.025, delay: 0.05 + i * 0.11 + R(0, 0.04) }); },
    boo: () => { tone(320, 0.5, { type: 'sine', slide: 140, vol: 0.12, vib: [9, 14] }); noise(0.4, { f: 600, q: 0.6, vol: 0.05 }); },
    twinkle: () => { [1568, 2093, 2637, 2093, 3136].forEach((f, i) => tone(f, 0.12, { type: 'sine', vol: 0.05, delay: i * 0.09 })); },
    // Round 22: «Happy Birthday» on a music box when her cake comes in (a live bus: blowing / the mic stops it) and a candle going out —
    // a short pure sine blip (no noise: with the mic open our own sound must never look like a blow)
    hbd: () => { if (!ac || !st.sfx || suspended || (typeof document !== 'undefined' && document.hidden)) return; const B = 0.34, M = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 2.5]];
      const tot = M.reduce((a, m) => a + m[1], 0) * B, g = liveBus('hbd', tot + 1); let d = 0.05;
      if (hbdTimer) { clearTimeout(hbdTimer); hbdTimer = null; }
      duck(true, 'hbd');
      hbdTimer = setTimeout(() => {
        hbdTimer = null;
        if (typeof DASHA !== 'undefined' && DASHA.cakeLit && DASHA.cakeLit() > 0 && !quietF && st.sfx) {
          play('hbd');
        } else {
          duck(false, 'hbd');
        }
      }, (tot + 1.2) * 1000);
      for (const [n, b] of M) { const f = 440 * Math.pow(2, (n + 12 - 69) / 12); tone(f, Math.max(0.3, b * B * 1.3), { type: 'triangle', vol: 0.09, delay: d, bus: g }); tone(f * 2, 0.18, { type: 'sine', vol: 0.03, delay: d, bus: g }); d += b * B; }
      [48, 43, 43, 48, 48, 41, 43, 48].forEach((n, i) => tone(440 * Math.pow(2, (n - 69) / 12), B * 2.6, { type: 'triangle', vol: 0.06, delay: 0.05 + (1 + 3 * i) * B, bus: g })); }, // the bass on each bar (3/4 after the pickup): C G G C C F G C
    pff: () => { tone(R(1250, 1450), 0.07, { type: 'sine', slide: 640, vol: 0.05 }); },
    peel: () => noise(0.3, { f: 1800, f2: 4200, q: 1.2, vol: 0.08 }),
    chime: (p) => { const pitch = typeof p === 'number' ? p : 1, f = Math.round(1100 * pitch); tone(f, 0.16, { type: 'sine', vol: 0.14 }); tone(f * 1.5, 0.12, { type: 'triangle', vol: 0.06, delay: 0.02 }); tone(f * 2.01, 0.18, { type: 'sine', vol: 0.04, delay: 0.03 }); },
    wreath_chime: () => { [[1046, 0], [1318, 0.08], [1568, 0.16], [2093, 0.25]].forEach(([f, d]) => { tone(f, 0.38, { type: 'sine', vol: 0.1, delay: d }); tone(f * 2, 0.16, { type: 'triangle', vol: 0.025, delay: d }); }); },
    cheeps_scream: () => { if (cheepsHook && cheepsHook('scream')) return; tone(310, 0.36, { type: 'sawtooth', lp: 1500, slide: 520, vib: [28, 36], vol: 0.14, a: 0.01 }); tone(520, 0.2, { type: 'sawtooth', lp: 1800, slide: 370, vib: [32, 42], vol: 0.1, delay: 0.16 }); noise(0.22, { f: 1150, q: 2.2, vol: 0.09, delay: 0.02 }); },
    cheeps_shiv: () => { if (cheepsHook && cheepsHook('shiv')) return; tone(2200, 0.2, { type: 'sine', slide: 4900, vol: 0.1 }); tone(3100, 0.14, { type: 'triangle', slide: 5600, vol: 0.05, delay: 0.03 }); noise(0.14, { f: 6800, ft: 'highpass', q: 1.5, vol: 0.07 }); },
    cheeps_splat: () => { if (cheepsHook && cheepsHook('splat')) return; noise(0.18, { f: 750, f2: 180, ft: 'lowpass', q: 1.2, vol: 0.24 }); tone(260, 0.14, { type: 'sine', slide: 75, vol: 0.16 }); tone(420, 0.06, { type: 'triangle', slide: 140, vol: 0.09, delay: 0.07 }); },
    cheeps_flee: () => { if (cheepsHook && cheepsHook('flee')) return; for (let i = 0; i < 4; i++) noise(0.035, { f: 700 + i * 120, q: 1, vol: 0.08, delay: i * 0.07 }); tone(460, 0.24, { type: 'sawtooth', lp: 1300, slide: 210, vib: [26, 30], vol: 0.09, delay: 0.04 }); },
    cheeps_yuck: () => { if (cheepsHook && cheepsHook('yuck')) return; tone(360, 0.18, { type: 'triangle', slide: 170, vib: [14, 18], vol: 0.14 }); tone(240, 0.22, { type: 'sawtooth', lp: 900, slide: 120, vol: 0.09, delay: 0.12 }); },
  };
  let cheepsHook = null;
  function setCheepsHook(fn) { cheepsHook = typeof fn === 'function' ? fn : null; }
  function stopLive() { if (hbdTimer) { clearTimeout(hbdTimer); hbdTimer = null; } if (radioTimer) { clearTimeout(radioTimer); radioTimer = null; } for (const k in live) { try { stop(k); } catch (e) { } } if (duckSrcs.size) { duckSrcs.clear(); duck(false); } }
  function play(name, a) { if (!ac || suspended || (typeof document !== 'undefined' && document.hidden)) return; try { if (SP.ok && st.voice && VOX[name]) { if (VOX[name](a)) return; } if (ac.state !== 'running') return; SFX[name] && SFX[name](a); } catch (e) { } }

  // ---------- voice: SPEECH (built by tools/tts.py) — every line pre-spoken in the monkey's voice + word/syllable bank for typed text ----------
  const SP_MAX_CLIPS = 64, SP_MAX_BYTES = 24 * 1024 * 1024;
  const SP = { ok: typeof SPEECH !== 'undefined', cache: new Map(), cacheSizes: new Map(), cacheBytes: 0, maxBytes: SP_MAX_BYTES, maxClips: SP_MAX_CLIPS, rate: 1, active: [], busy: 0, tok: 0, pend: null, pendWake: null, played: 0, warm: 0 };
  // Round 19: the bank arrives after the first frame (src/voicebank.js, build.py) — parse its text into SPEECH (substrings, no copies)
  function voiceText(txt) {
    let sec = null, fx = false;
    for (let ln of txt.split('\n')) {
      ln = ln.trim();
      if (!ln) continue;
      if (ln.charCodeAt(0) === 64) { const n = ln.slice(1); sec = SPEECH[n] || (SPEECH[n] = {}); fx = n === 'fx'; continue; }
      const f = ln.split('\t'), e = [f[1]]; for (let i = 2; i < f.length; i++) e.push(+f[i]);
      if (fx) { const arr = sec[f[0]] || (sec[f[0]] = []); if (!arr.some((x) => x[0] === e[0])) arr.push(e); } else sec[f[0]] = e;
    }
  }
  let v1Done = false;
  // a line said before the voice came is spoken when group 1 arrives (if it waited ≤ 25 s; its bubble is shown already)
  function voiceDone(g) {
    if (g & 1) v1Done = true;
    SPEECH.ready |= g; warm();
    const p = SP.pend; SP.pend = null;
    if (p && performance.now() - p.t <= 25000) {
      if (ac && ac.state === 'running') say(p.text, p.o);
      else SP.pendWake = { text: p.text, o: p.o, t: performance.now() };
    }
  }
  function voiceInline(g) { for (const b of document.querySelectorAll('script.vb[data-g="' + g + '"]')) { voiceText(b.textContent); b.remove(); } voiceDone(g === 1 ? 3 : g); }
  function voiceFetch(n = 0) { // the website: voice1.txt holds the complete G1 voice bank (no voice2.txt)
    const rev = (typeof window !== 'undefined' && window.ABI_REV) || ('v36_' + Date.now());
    const get = (f) => fetch(f + '?v=' + rev, { mode: 'cors', credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); });
    const step = v1Done ? Promise.resolve() : get('voice1.txt').then((t) => { voiceText(t); v1Done = true; voiceDone(3); });
    step.catch(() => { if (n < 4) setTimeout(() => voiceFetch(n + 1), 1500 * (n + 1)); else { SP.failed = 1; SP.pend = null; } }); // no voice files at all → the synth babble
  }
  if (typeof window !== 'undefined' && window.ABI_VOICE === 'files' && SP.ok) voiceFetch();
  function warm() {
    if (!ac || SP.warm) return;
    SP.warm = 1;
    const prio = [
      'привет я так скучал', 'о ты вернулся', 'ура гости', 'привет',
      'это мой любимый персонаж гумба', 'интереееесный вариаант',
      'кто там', 'открой меня', 'доброе утро', 'ням-ням'
    ];
    for (const raw of prio) {
      const k = lisp(normT(raw));
      if (SPEECH.lines && SPEECH.lines[k]) clip('L' + k, SPEECH.lines[k][0]).catch(() => { });
    }
  }
  // Studio G38 Final Tempo neural monkey voice (1-stage Qwen3-TTS-12Hz-1.7B G30 ep03 + Short-ICL, rubberband -3 1.10x + 1.05x/1.00x fallback, 599 base + 69 new Abibyan + 37 protected = 705 clips, aac_at 64k cvbr 44.1 kHz mono)
  const TTS_UP = 1.0, WHINE = 'э-э-э-э-э';
  const normT = (s) => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\- ]+/g, ' ').replace(/(^|\s)-+|-+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  function b2u(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  // decoded clip (LRU cache): {buf, off = first audible sample (skips the mp3 decoder delay), env = 25 ms loudness 0..1}
  function evictCache() {
    while (SP.cache.size > SP_MAX_CLIPS || SP.cacheBytes > SP_MAX_BYTES) {
      const oldest = SP.cache.keys().next().value;
      if (oldest === undefined) break;
      const sz = SP.cacheSizes.get(oldest) || 0;
      SP.cache.delete(oldest);
      SP.cacheSizes.delete(oldest);
      SP.cacheBytes = Math.max(0, SP.cacheBytes - sz);
    }
  }
  function clip(id, b64) {
    let p = SP.cache.get(id);
    if (p) { SP.cache.delete(id); SP.cache.set(id, p); return p; }
    p = new Promise((res, rej) => {
      let done = false;
      const ok = (buf) => {
        if (done) return; done = true;
        try {
          const pre = prep(buf);
          const bytes = (buf.length || 0) * Math.max(1, buf.numberOfChannels || 1) * 4;
          if (SP.cache.has(id)) {
            const prev = SP.cacheSizes.get(id) || 0;
            SP.cacheSizes.set(id, bytes);
            SP.cacheBytes = Math.max(0, SP.cacheBytes - prev) + bytes;
            evictCache();
          }
          res(pre);
        } catch (e) {
          const prev = SP.cacheSizes.get(id) || 0;
          SP.cache.delete(id); SP.cacheSizes.delete(id);
          SP.cacheBytes = Math.max(0, SP.cacheBytes - prev);
          rej(e);
        }
      };
      const bad = (e) => {
        if (done) return; done = true;
        const prev = SP.cacheSizes.get(id) || 0;
        SP.cache.delete(id); SP.cacheSizes.delete(id);
        SP.cacheBytes = Math.max(0, SP.cacheBytes - prev);
        rej(e);
      };
      try {
        if (!ac) { rej(new Error('no ac')); return; }
        const pr = ac.decodeAudioData(b2u(b64).buffer, ok, bad);
        if (pr && pr.then) pr.then(ok, bad);
      } catch (e) { bad(e); }
    });
    SP.cache.set(id, p);
    evictCache();
    return p;
  }
  function prep(buf) {
    // G2-TrueClean+ (P2.5): clips are already transparently mastered offline (-2.0 dBTP limiter, 80 Hz HPF, light glue).
    // Keep runtime prep minimal & transparent: DC removal, safety peak clamp (>0.95), onset trim, 4ms anti-click fades, lip-sync env.
    const d = buf.getChannelData(0), sr = buf.sampleRate, len = d.length;
    if (len < 64) return { buf, off: 0, env: new Float32Array([0]), gain: 1 };
    let mean = 0;
    for (let i = 0; i < len; i++) mean += d[i];
    mean /= len;
    let mx = 0;
    for (let i = 0; i < len; i++) {
      let v = d[i] - mean;
      if (v > 0.95) v = 0.95;
      else if (v < -0.95) v = -0.95;
      d[i] = v;
      const a = Math.abs(v);
      if (a > mx) mx = a;
    }
    let i0 = 0; const th = Math.max(0.0008, mx * 0.003), maxI0 = Math.min(len, Math.round(sr * 0.045));
    while (i0 < maxI0 && Math.abs(d[i0]) < th) i0++;
    const fIn = Math.min(Math.floor(len / 4), Math.round(sr * 0.004));
    const fIn0 = Math.max(0, i0 - Math.round(sr * 0.004));
    for (let i = 0; i < fIn0; i++) d[i] = 0;
    for (let i = 0; i < fIn && fIn0 + i < len; i++) d[fIn0 + i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / Math.max(1, fIn));

    const W = Math.round(sr * 0.025), n = Math.max(1, Math.ceil((len - i0) / W)), env = new Float32Array(n); let em = 1e-4;
    for (let j = 0; j < n; j++) { let q = 0; const a = i0 + j * W, b = Math.min(len, a + W); for (let x = a; x < b; x++) q += d[x] * d[x]; env[j] = Math.sqrt(q / Math.max(1, b - a)); if (env[j] > em) em = env[j]; }
    for (let j = 0; j < n; j++) env[j] = Math.min(1, env[j] / em * 1.3);
    const safeOff = Math.max(0, Math.min(Math.max(0, buf.duration - 0.02), i0 / sr - 0.004));
    return { buf, off: safeOff, env, gain: 1.0 };
  }
  // play a decoded clip at a pitch/speed rate (optional glide to rate*glide); returns wall-clock seconds
  function vsrc(c, when, rate, o = {}) {
    const avail = Math.max(0.02, c.buf.duration - (c.off || 0));
    const clipped = !!(o.cut || (o.len && o.len < avail - 0.005));
    const len = clipped ? Math.max(0.02, Math.min(avail, o.len)) : avail;
    const gl = o.glide || 1, wall = len / (rate * (1 + gl) / 2);
    const src = ac.createBufferSource(); src.buffer = c.buf;
    const tStart = Math.max(ac.currentTime, when), tEnd = tStart + wall;
    try {
      src.playbackRate.setValueAtTime(rate, tStart);
      if (gl !== 1) src.playbackRate.linearRampToValueAtTime(rate * gl, tEnd);
    } catch (e) { try { src.playbackRate.value = rate; } catch (e2) {} }
    const g = ac.createGain(), v = 0.95 * (o.vol || 1) * (c.gain || 1);
    const attackEnd = tStart + Math.min(0.008, wall * 0.25);
    try {
      g.gain.setValueAtTime(0.0001, tStart);
      g.gain.linearRampToValueAtTime(v, attackEnd);
      if (clipped) {
        const fa = Math.min(o.cut ? 0.02 : 0.01, wall / 3), fadeStart = Math.max(attackEnd, tEnd - fa);
        g.gain.setValueAtTime(v, fadeStart);
        g.gain.linearRampToValueAtTime(0.0001, tEnd);
      }
    } catch (e) { try { g.gain.value = v; } catch (e2) {} }
    let node = src; const nodes = [src, g];
    if (o.lp) {
      try { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.lp; b.Q.value = 0.7; node.connect(b); node = b; nodes.push(b); } catch (e) {}
    }
    const targetBus = voxIn || voxG || sfxG || master;
    node.connect(g);
    if (targetBus) g.connect(targetBus);
    const off = Math.max(0, Math.min(Math.max(0, c.buf.duration - 0.02), c.off || 0));
    let started = false;
    try {
      src.start(tStart, off);
      if (clipped) src.stop(tEnd + 0.03);
      started = true;
    } catch (e) { try { src.start(0); started = true; } catch (e2) {} }
    if (!started) {
      for (const nd of nodes) { try { nd.disconnect(); } catch (e) {} }
      return 0;
    }
    const rec = { src, g };
    SP.active.push(rec);
    src.onended = () => {
      const k = SP.active.indexOf(rec); if (k >= 0) SP.active.splice(k, 1);
      for (const nd of nodes) { try { nd.disconnect(); } catch (e) {} }
      if (SP.active.length === 0) setVoiceDuck(false);
    };
    return wall;
  }
  function hush() {
    SP.tok++; SP.pendWake = null; SP.pendFx = null;
    const t = ac ? ac.currentTime : 0;
    for (const x of SP.active.splice(0)) {
      try {
        if (x.g && ac) {
          x.g.gain.cancelScheduledValues(t);
          x.g.gain.setValueAtTime(Math.max(0.0001, x.g.gain.value), t);
          x.g.gain.linearRampToValueAtTime(0.0001, t + 0.015);
          x.src.stop(t + 0.02);
        } else if (x.src) {
          x.src.stop();
        } else {
          x.stop();
        }
      } catch (e) { }
    }
    SP.busy = 0;
    setVoiceDuck(false);
  }
  // ----- text -> clips: a whole pre-spoken line if we have it, otherwise word by word (unknown words by syllables) -----
  const VOW = 'аоуыэяёюие', CON = 'бвгджзйклмнпрстфхцчшщ', IOT = { а: 'я', о: 'ё', у: 'ю', э: 'е', ы: 'и' };
  const U = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const T = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'], H = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
  function num(n) {
    if (!n) return 'ноль'; const tri = (x, fem) => { const r = [], h = Math.floor(x / 100), t = x % 100, u = t < 20 ? t : t % 10; if (h) r.push(H[h]); if (t >= 20) r.push(T[Math.floor(t / 10)]); if (u) r.push(fem && u <= 2 ? ['', 'одна', 'две'][u] : U[u]); return r; };
    const th = Math.floor(n / 1000), o = []; if (th) { const a = th % 100, b = th % 10; o.push(...tri(th, true), a >= 11 && a <= 14 ? 'тысяч' : b === 1 ? 'тысяча' : b >= 2 && b <= 4 ? 'тысячи' : 'тысяч'); }
    o.push(...tri(n % 1000, false)); return o.join(' ');
  }
  const LAT = { ok: 'окей', okay: 'окей', hi: 'хай', hello: 'хеллоу', lol: 'лол', wow: 'вау', yes: 'ес', no: 'ноу', bye: 'бай', love: 'лав', omg: 'омайгад', cool: 'кул', you: 'ю', i: 'ай', me: 'ми', the: 'зе' };
  const LATC = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'й', z: 'з' };
  const translit = (w) => LAT[w] || w.replace(/sh/g, 'ш').replace(/ch/g, 'ч').replace(/zh/g, 'ж').replace(/th/g, 'т').replace(/ph/g, 'ф').replace(/kh/g, 'х').replace(/oo/g, 'у').replace(/ee/g, 'и').replace(/ya/g, 'я').replace(/yu/g, 'ю').replace(/yo/g, 'ё').replace(/[a-z]/g, (c) => LATC[c]);
  function spell(w, segs) { // unknown word -> syllables (consonant clusters/codas are cut from the start of a CV unit)
    const S = SPEECH.syl, ch = [...w].filter((c) => VOW.includes(c) || CON.includes(c) || c === 'ь' || c === 'ъ'); let cl = [], sep = false;
    const cons = (c, soft) => {
      if (c === 'й') { if (S['и']) segs.push({ id: 'Sи', e: S['и'], len: 0.07, r: 1.15 }); return; }
      const k = c + (soft || 'чщ'.includes(c) ? 'и' : 'ы'), u = S[k]; if (u) segs.push({ id: 'S' + k, e: u, len: Math.min(0.13, Math.max(0.04, u[2] || 0.06)), r: 1.1, cut: 1 });
    };
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (CON.includes(c)) { cl.push([c, ch[i + 1] === 'ь']); continue; }
      if (c === 'ь' || c === 'ъ') { if (VOW.includes(ch[i + 1] || '')) sep = true; continue; }
      let last = (!sep && cl.length) ? cl.pop() : null; for (const x of cl) cons(x[0], x[1]); cl = [];
      let v = c; if (sep || (last && last[0] === 'й')) { v = IOT[v] || v; if (last && last[0] === 'й') last = null; } sep = false;
      const k = last ? last[0] + v : v, u = S[k]; if (u) segs.push({ id: 'S' + k, e: u, len: Math.min(u[1], (last ? u[2] || 0.06 : 0) + 0.17), r: 1.12, cut: 1 });
    }
    for (const x of cl) cons(x[0], x[1]);
  }
  function words(k, segs) {
    const L = SPEECH.lines, Wd = SPEECH.words;
    k.replace(/\d+/g, (m) => ' ' + lisp(m.length > 6 ? m.split('').map((c) => num(+c)).join(' ') : num(+m)) + ' ').split(' ').filter(Boolean).map((w) => /[a-z]/.test(w) ? lisp(translit(w)) : w).forEach((w, wi) => {
      if (wi) segs.push({ gap: 0.045 });
      if (Wd[w]) { segs.push({ id: 'W' + w, e: Wd[w] }); return; }
      if (L[w]) { segs.push({ id: 'L' + w, e: L[w] }); return; }
      w.split('-').filter(Boolean).forEach((p, i) => { if (i) segs.push({ gap: 0.03 }); if (Wd[p]) segs.push({ id: 'W' + p, e: Wd[p] }); else spell(p, segs); });
    });
  }
  // whole line if known; otherwise sentence by sentence / clause by clause, the rest word by word. Pure neural TTS (SPEECH.lines).
  function plan(text) {
    const L = SPEECH.lines, k = normT(text); if (L[k]) return [{ id: 'L' + k, e: L[k] }];
    const sents = String(text).match(/[^.!?…]+[.!?…]*/g) || [], cls = (sn) => sn.split(/[,;:—–]+/);
    const segs = [];
    sents.forEach((sn, si) => {
      const ks = normT(sn); if (!ks) return; if (segs.length) segs.push({ gap: 0.2 });
      const n0 = segs.length;
      if (L[ks]) segs.push({ id: 'L' + ks, e: L[ks] });
      else cls(sn).forEach((cl) => { const kc = normT(cl); if (!kc) return; if (segs.length > n0) segs.push({ gap: 0.12 }); if (L[kc]) segs.push({ id: 'L' + kc, e: L[kc] }); else words(kc, segs); });
      const last = segs[segs.length - 1], end = (sn.match(/[.!?…]+\s*$/) || [''])[0].trim(); if (last && !last.gap && !last.id.startsWith('L')) last.end = end.includes('?') ? '?' : end.includes('!') ? '!' : '.';
    });
    return segs;
  }
  // speak a bubble line / typed text; returns {dur, env(t)} for lip sync (t = seconds since the call)
  const lisp = (s) => String(s).replace(/с/g, 'ш').replace(/С/g, 'Ш');
  function say(text, o = {}) {
    if (!st.voice || suspended || (typeof document !== 'undefined' && document.hidden)) return null;
    text = lisp(text);
    if (!ac || ac.state !== 'running') {
      SP.pendWake = { text, o, t: performance.now() };
      return null;
    }
    SP.pendWake = null;
    if (!SP.ok) { const d = voice(text, SP.rate * (o.rate || 1)); return d ? { dur: d } : null; }
    hush();
    const base = SP.rate * (o.rate || 1), lp = 0;
    const segs = plan(text), items = []; let t = 0;
    segs.forEach((s, i) => {
      if (s.gap) { t += s.gap / base; return; }
      if (!s.e || !s.e[0]) return;
      const len = Math.max(0.02, Math.min(s.e[1] || 0.5, s.len || s.e[1] || 0.5)), r = base * (s.r || 1) * TTS_UP, glide = s.end === '?' ? 1.12 : s.end === '!' ? 1.03 : s.end === '.' ? 0.95 : 1;
      const wall = len / (r * (1 + glide) / 2); items.push({ s, t0: t, wall, len, r, glide }); t += wall - (s.cut ? 0.006 : 0);
    });
    if (!items.length) {
      if (!v1Done && !SP.failed) {
        SP.pend = { text, o, t: performance.now() };
        return null;
      }
      const d = voice(text, base);
      return d ? { dur: d } : null;
    }
    const tok = ++SP.tok, t0 = now(), res = { dur: t + 0.18, lag: 0.06, env: null };
    setVoiceDuck(true, Math.max(0.25, t));
    res.env = (x) => { x -= res.lag; for (const it of items) if (x >= it.t0 && x < it.t0 + it.wall) { if (!it.c) return 0.3; const k = Math.floor((x - it.t0) / it.wall * it.len / 0.025); return it.c.env[Math.min(it.c.env.length - 1, k)] || 0; } return 0; };
    Promise.all(items.map((it) => clip(it.s.id, it.s.e[0]).then((c) => { it.c = c; }, () => { }))).then(() => {
      if (tok !== SP.tok || suspended || !st.voice || (typeof document !== 'undefined' && document.hidden)) return;
      if (!ac || ac.state !== 'running') {
        SP.pendWake = { text, o, t: performance.now() };
        return;
      }
      const s0 = Math.max(t0 + 0.06, now() + 0.015);
      res.lag = s0 - t0;
      let playedAny = false, actualT = 0;
      for (const it of items) if (it.c) {
        const w = vsrc(it.c, s0 + it.t0, it.r, { len: it.s.len || (it.s.cut ? it.len : 0), glide: it.glide, lp, cut: it.s.cut });
        actualT = Math.max(actualT, it.t0 + w);
        SP.played++;
        playedAny = true;
      }
      if (!playedAny) {
        setVoiceDuck(false);
        voice(text, base);
      } else {
        setVoiceDuck(true, Math.max(0.35, actualT));
        res.dur = (s0 - t0) + actualT + 0.05;
        SP.busy = s0 + actualT;
      }
    }).catch(() => {
      setVoiceDuck(false);
      voice(text, base);
    });
    SP.busy = t0 + t + 0.1; return res;
  }
  // short non-verbal reactions (giggle, squeal, sigh, yawn, "ой"); return true when handled (otherwise the synth SFX plays)
  const free = () => now() > SP.busy;
  function speaking() {
    if (suspended || !st.voice || !ac || ac.state !== 'running') return false;
    return SP.active.length > 0 || now() < SP.busy;
  }
  function fx(kind, rate, o = {}) {
    const L = SPEECH.fx[kind]; if (!L || !L.length) return false;
    if (!st.voice) return true;
    if (!ac || ac.state !== 'running') {
      if (st.voice && !suspended && !(typeof document !== 'undefined' && document.hidden)) SP.pendFx = { kind, rate, o, t: performance.now() };
      return true;
    }
    const i = Math.floor(Math.random() * L.length), e = L[i], t0 = now(), r = rate * SP.rate * TTS_UP, tok = SP.tok;
    clip('F' + kind + i, e[0]).then((c) => {
      if (tok === SP.tok && SP.active.length === 0 && ac && ac.state === 'running' && !suspended && st.voice && !(typeof document !== 'undefined' && document.hidden) && now() - t0 < 0.5) {
        const w = vsrc(c, Math.max(now() + 0.01, t0 + 0.02), r, o);
        SP.busy = now() + w;
        if (w > 0) setVoiceDuck(true, Math.max(0.25, w));
      } else if (tok === SP.tok && SP.active.length === 0) {
        SP.busy = 0;
      }
    }, () => { if (tok === SP.tok && SP.active.length === 0) SP.busy = 0; });
    SP.busy = t0 + e[1] / r + 0.05; return true;
  }
  const VOX = {
    call: () => free() ? fx('happy', R(1.02, 1.08)) : true,
    happy: () => free() ? fx('happy', R(0.98, 1.06)) : true,
    giggle: () => free() ? fx('giggle', R(1.0, 1.08)) : true,
    sad: () => free() ? fx('sad', 0.95, { lp: 4500 }) : true,
    yawn: () => { hush(); return fx('yawn', 0.9, { glide: 0.9, lp: 3200 }); },
    boop: () => free() ? fx('boop', R(1.05, 1.15)) : true,
    whine: () => free() ? fx('sad', 0.96, { lp: 4200 }) : true,
  };
  function setRate(r) { SP.rate = r > 0 ? r : 1; }
  // animalese-like chatter
  function voice(text, pitch = 1) {
    if (!ac || !st.sfx) return 0; const syl = Math.min(18, Math.max(2, Math.ceil(text.replace(/[^а-яёa-z]/gi, '').length / 2.2))); let t = 0;
    for (let i = 0; i < syl; i++) { const c = text.charCodeAt((i * 2) % text.length) || 60; const f = (430 + (c * 37 % 9) * 38) * pitch; const d = 0.055 + (c % 3) * 0.012; tone(f, d, { type: 'triangle', vol: 0.11, delay: t, slide: f * (0.86 + (c % 5) * 0.06), lp: 2600 }); t += d + 0.022; }
    if (/[?]$/.test(text)) tone(700 * pitch, 0.1, { type: 'triangle', vol: 0.1, delay: t, slide: 1000 * pitch });
    return t;
  }
  // friends' «speech»: creature chatter paced by the text (Пуся мурчит/мяукает, Монти бубнит «бу-бу», Москит жужжит, Морковка пищит, Перец шкворчит); returns seconds
  function chat(kind, text) {
    const n = Math.max(1, Math.min(9, Math.round(String(text).replace(/[^а-яёa-z]/gi, '').length / 3.2))); let t = 0;
    if (!ac || !st.sfx) return 0.25 + n * 0.14;
    for (let i = 0; i < n; i++) {
      const c = (String(text).charCodeAt(i * 3 % text.length) || 60) % 7;
      if (kind === 'purr') { if (i === 0 || i === n - 1) tone(640 + c * 30, 0.15, { type: 'triangle', slide: 860 + c * 20, vib: [8, 25], vol: 0.11, delay: t }); else noise(0.1, { f: 190 + c * 6, q: 1.6, vol: 0.13, ft: 'lowpass', delay: t }); t += 0.15; }
      else if (kind === 'mumble') { tone(135 + c * 9, 0.12, { type: 'triangle', lp: 600, slide: 110 + c * 6, vol: 0.22, delay: t }); t += 0.15 + (c % 3) * 0.02; }
      else if (kind === 'buzz') { tone(300 + c * 40, 0.1, { type: 'sawtooth', lp: 1700, vib: [30, 30], vol: 0.06, slide: 360 + c * 30, delay: t }); t += 0.12; }
      else if (kind === 'chirr') { tone(1900 + c * 70, 0.05, { type: 'triangle', vol: 0.06, slide: 2300 + c * 60, delay: t }); if (i % 3 === 2) tone(2400 + c * 50, 0.04, { type: 'triangle', vol: 0.05, slide: 2100, delay: t + 0.055 }); t += 0.12; }
      else if (kind === 'carrot') { tone(1500 + c * 60, 0.06, { type: 'sine', slide: 1900, vol: 0.07, delay: t }); t += 0.12; if (i > 1) break; }
      else if (kind === 'pepper') { tone(440 + c * 45, 0.08, { type: 'square', lp: 2000, slide: 520 + c * 40, vol: 0.06, delay: t }); if (i % 2 === 0) noise(0.05, { f: 4200, q: 1, vol: 0.06, delay: t }); t += 0.11; }
      else { tone(500 + c * 40, 0.08, { type: 'triangle', vol: 0.1, delay: t }); t += 0.11; }
    }
    if (kind === 'buzz') tone(250, Math.max(0.2, t), { type: 'sawtooth', lp: 1200, vib: [26, 24], vol: 0.035, a: 0.05 });
    return t + 0.1;
  }
  // ---------- chiptune music (lookahead scheduler) · Round 10 #6: a track of its own for home and every mini-game ----------
  // mel: eighth-note steps, 'C5'… a note, '_' holds the previous one, '.' a rest. prog: a chord per bar (midi). bar: eighths per bar (6 = waltz).
  // bass / comp / drum: the groove of the track (see sched). lead: the oscillator of the tune; lv its volume; dur: fixed note length in steps (home).
  const MID = (tok) => { if (tok === '.') return -1; if (tok === '_') return 0; const m = /^([A-G])(#|b)?(\d)$/.exec(tok); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const M = (str) => str.trim().split(/\s+/).map(MID), CH = { C: [60, 64, 67], Dm: [62, 65, 69], Em: [64, 67, 71], F: [65, 69, 72], G: [67, 71, 74], Am: [57, 60, 64], Bb: [70, 74, 77], Gm: [67, 70, 74], Cm: [60, 63, 67], D: [62, 66, 69], E: [64, 68, 71], F7: [65, 69, 75], Fm: [65, 68, 72], Ab: [68, 72, 75], G7: [67, 71, 77], A7: [57, 61, 67], B7: [59, 63, 69] };
  const P = (str) => str.trim().split(/\s+/).map((c) => CH[c]);
  const TRACKS = {
    home: { name: 'Домашняя укулеле', bpm: 104, key: 'C', lead: 'square', lv: 0.11, dur: 1.6, bass: 'bounce', comp: 'off', drum: { H: 'x...x...', h: '..x...x.' }, prog: P('C Am F G'),
      mel: [76, -1, 79, 76, 74, -1, 72, -1, 72, 74, 76, -1, 74, -1, -1, -1, 77, -1, 76, 74, 72, -1, 69, -1, 71, 72, 74, -1, 79, -1, -1, -1,
        76, -1, 79, 81, 79, -1, 76, -1, 72, 74, 76, 74, 72, -1, 69, -1, 77, 76, 74, 72, 74, -1, 71, -1, 72, -1, -1, -1, -1, -1, -1, -1] },
    catch: { name: 'Калипсо с бананами', bpm: 116, key: 'F', lead: 'triangle', lv: 0.2, leg: 0.55, bass: 'calypso', comp: 'marimba', drum: { s: 'xxxxxxxx', c: 'x..x..x.' }, prog: P('F Bb C F F Bb C F'),
      mel: M('C6 . A5 C6 _ A5 F5 .  D6 . Bb5 D6 _ Bb5 F5 .  E5 G5 C6 E6 _ D6 C6 Bb5  A5 _ F5 _ C5 . . .  C6 . A5 C6 . F6 E6 D6  D6 . Bb5 D6 _ F6 D6 Bb5  C6 _ G5 A5 Bb5 A5 G5 E5  F5 _ _ . F6 . . .') },
    vine: { name: 'Джунгли на лианах', bpm: 128, key: 'D dorian', lead: 'square', lv: 0.09, leg: 0.8, bass: 'drive', comp: 'stab', drum: { k: 'x.....x.', t: '..x..x.x', h: 'x.x.x.x.' }, prog: P('Dm C Dm G'),
      mel: M('D5 . F5 G5 A5 . G5 F5  E5 . G5 . C5 . E5 .  D5 . F5 G5 A5 C6 A5 G5  B5 _ A5 G5 B4 . D5 .  A5 . A5 C6 D6 . C6 A5  G5 . E5 G5 C5 _ E5 .  F5 G5 A5 . D6 . A5 F5  G5 _ B4 . D5 _ . .') },
    tsypa: { name: 'Вальс воздушного шарика', bpm: 96, key: 'G', lead: 'triangle', lv: 0.2, leg: 0.95, vib: 1, bar: 6, bass: 'waltz', comp: 'waltz', drum: { h: '..x.x.' }, prog: P('G C D G G Em C D'),
      mel: M('D5 _ G5 _ B5 _  C6 _ _ _ B5 A5  A5 _ F#5 _ D5 _  G5 _ _ _ . .  D5 _ G5 _ B5 _  E6 _ D6 _ B5 _  C6 _ A5 _ E5 G5  F#5 _ _ _ A5 _') },
    bongo: { name: 'Тёплый вечер у бонго', bpm: 90, key: 'A minor', lead: 'sine', lv: 0.2, leg: 1, vib: 1, bass: 'pad', comp: 'pad', drum: {}, prog: P('Am F C G'),
      mel: M('E5 _ _ _ A5 _ _ _  C6 _ _ _ A5 _ _ .  G5 _ _ _ E5 _ C5 _  D5 _ _ _ _ _ . .  A5 _ _ _ C6 _ B5 _  A5 _ _ _ F5 _ _ _  E5 _ G5 _ C6 _ _ _  B5 _ _ _ _ _ . .') },
    gym: { name: 'Зарядка-качалка', bpm: 140, key: 'E minor', lead: 'sawtooth', lv: 0.06, leg: 0.7, lp: 2600, bass: 'drive', comp: 'power', drum: { k: 'x.x.x.x.', S: '..x...x.', h: '.x.x.x.x' }, prog: P('Em C D Em'),
      mel: M('E5 E5 G5 E5 B5 . A5 G5  E5 E5 G5 E5 C6 . B5 G5  D5 D5 F#5 D5 A5 . G5 F#5  E5 _ G5 _ B5 _ . .  E6 . D6 B5 . G5 A5 B5  C6 . B5 G5 . E5 G5 A5  D6 . C6 A5 . F#5 G5 A5  B5 _ G5 . E5 _ . .') },
    stack: { name: 'Свинг высокой башни', bpm: 108, key: 'Bb', lead: 'triangle', lv: 0.19, leg: 0.8, vib: 1, swing: 0.34, bass: 'walk', comp: 'swing', drum: { k: 'x...x...', b: '..x...x.', r: 'x.xxx.xx' }, prog: P('Bb Gm Cm F7'),
      mel: M('D6 . Bb5 C6 D6 . F6 .  D6 _ Bb5 . G5 . . .  Eb6 . C6 D6 Eb6 . G6 .  F6 _ Eb6 . C6 . A5 .  Bb5 . D6 F6 _ D6 Bb5 .  G5 . Bb5 D6 _ . Bb5 .  C6 Eb6 G6 Eb6 C6 . A5 .  Bb5 _ _ . . . . .') },
    super: { name: 'Супер-Абибян 8-бит', bpm: 150, key: 'C', lead: 'pulse', lv: 0.09, leg: 0.7, bass: 'octave', comp: 'arp', drum: { k: 'x...x...', n: '..x...x.', h: 'x.x.x.x.' }, prog: P('C F G C Am F G G'),
      mel: M('E5 G5 C6 . G5 E5 C6 .  F5 A5 C6 . A5 F5 C6 .  G5 B5 D6 . B5 G5 D6 E6  C6 . G5 . C6 _ . .  A5 C6 E6 . C6 A5 E6 .  F5 A5 C6 F6 . C6 A5 .  G5 . A5 B5 D6 . B5 D6  G5 _ . . G4 . . .') },
    space: { name: 'Космический полёт', bpm: 154, key: 'A minor', lead: 'sawtooth', lv: 0.06, leg: 0.65, lp: 3100, bass: 'drive', comp: 'power', drum: { k: 'x.x.x.x.', S: '..x...x.', h: 'xxxxxxxx' }, prog: P('Am F G Em Am F G E'),
      mel: M('A5 . E6 . C6 . A5 .  F5 . C6 . A5 . F5 .  G5 . D6 . B5 . G5 .  E5 G5 B5 E6 _ . . .  A5 C6 E6 A6 _ E6 C6 A5  F5 A5 C6 F6 _ C6 A5 F5  G5 B5 D6 G6 _ D6 B5 G5  E6 _ B5 _ G#5 _ E5 .') },
    race: { name: 'Гонка на полной скорости', bpm: 160, key: 'A minor', lead: 'sawtooth', lv: 0.06, leg: 0.6, lp: 3200, bass: 'drive', comp: 'power', drum: { k: 'x.x.x.x.', S: '..x...x.', h: 'xxxxxxxx' }, prog: P('Am F G E'),
      mel: M('A5 . C6 . E6 . C6 A5  F5 . A5 . C6 . A5 F5  G5 . B5 . D6 . B5 G5  G#5 _ B5 _ E6 _ . .  E6 D6 C6 B5 A5 . E5 .  F5 G5 A5 C6 F6 . C6 .  D6 C6 B5 A5 G5 . B5 D6  E6 _ _ . B5 . G#5 .') },
    d_pusya: { name: 'Тихие лапки на кухне', bpm: 112, key: 'C', lead: 'triangle', lv: 0.18, leg: 0.65, bass: 'walk', comp: 'off', drum: { h: 'x...x...', s: '..x...x.' }, prog: P('C Am F G'),
      mel: M('E5 . G5 . C6 . G5 .  A5 . E5 . C5 . . .  F5 . A5 . C6 . A5 .  G5 . F5 . E5 . D5 .  E5 . G5 A5 G5 . E5 .  D5 . F5 A5 G5 . . .  C5 E5 G5 . F5 A5 C6 .  G5 _ _ . . . . .') },
    d_monty: { name: 'Весёлый крот на балконе', bpm: 132, key: 'F', lead: 'square', lv: 0.08, leg: 0.7, bass: 'calypso', comp: 'marimba', drum: { k: 'x...x...', c: '..x...x.', h: '.x.x.x.x' }, prog: P('F Bb C F'),
      mel: M('F5 A5 C6 . Bb5 A5 G5 .  F5 . D5 . F5 . . .  G5 Bb5 D6 . C6 Bb5 A5 .  G5 _ E5 . C5 . . .  F5 A5 C6 D6 C6 A5 F5 .  Bb5 . D6 . Bb5 . G5 .  C6 . Bb5 A5 G5 . F5 E5  F5 _ _ . F6 . . .') },
    d_mosq: { name: 'Пузырьковый поединок', bpm: 126, key: 'D dorian', lead: 'pulse', lv: 0.09, leg: 0.72, bass: 'bounce', comp: 'arp', drum: { k: 'x...x...', n: '..x...x.', h: 'x.x.x.x.' }, prog: P('Dm G C Am'),
      mel: M('D5 . F5 A5 D6 . A5 F5  G5 . B5 D6 G5 . . .  E5 . G5 C6 E6 . C6 G5  A5 _ G5 . E5 . . .  F5 A5 D6 . C6 A5 F5 .  G5 B5 D6 F6 E6 D6 B5 .  C6 . G5 . E5 G5 C6 .  D5 _ _ . . . . .') },
    d_keys: { name: 'Ключики Жучка', bpm: 118, key: 'G', lead: 'triangle', lv: 0.19, leg: 0.52, lp: 2900, bass: 'pizz', comp: 'marimba', drum: { T: 'x...x...', h: '..x...x.', s: 'x.x.x.x.' }, prog: P('G Em C D G Em Am D'),
      mel: M('G5 . B5 D6 . B5 G5 .  E5 . G5 B5 . G5 E5 .  C5 E5 G5 C6 . B5 A5 G5  A5 _ F#5 . D5 . . .  B5 . D6 G6 . D6 B5 .  G5 . B5 E6 . B5 G5 .  A5 . C6 E6 D6 C6 B5 A5  G5 _ D5 . G5 . . .') },
    heist_pusya: { name: 'Крадёмся к Пусе', bpm: 102, key: 'C minor', lead: 'triangle', lv: 0.16, leg: 0.48, lp: 2100, swing: 0.28, bass: 'sneak', comp: 'noir', drum: { u: 'x.......', T: '..x...x.', p: '.x.x.x.x' }, prog: P('Cm Fm Cm G7 Cm Ab Fm G7'),
      mel: M('C5 . Eb5 . G5 . F#5 G5  F5 . . . C5 . . .  Eb5 . G5 . Bb5 . A5 G5  G5 . F5 . D5 . B4 .  C5 . Eb5 F5 F#5 . G5 .  Ab5 . G5 . Eb5 . . .  F5 . Ab5 . G5 . F5 Eb5  D5 . B4 . C5 . . .') },
    heist_monty: { name: 'Туннель Монти', bpm: 112, key: 'D minor', lead: 'pulse', lv: 0.085, leg: 0.45, lp: 2200, bass: 'pizz', comp: 'tick', drum: { u: 'x...x...', T: '..x..x..', p: 'x.x.x.x.' }, prog: P('Dm Gm Dm A7 Dm Bb Gm A7'),
      mel: M('D5 . F5 . A5 . G#5 A5  G5 . Bb5 . G5 . . .  F5 . A5 . D6 . C#6 A5  A5 . G5 . E5 . C#5 .  D5 . F5 G5 G#5 . A5 .  Bb5 . A5 . F5 . D5 .  G5 . Bb5 A5 G5 . F5 E5  C#5 . E5 . D5 . . .') },
    heist_mosq: { name: 'Миссия у Москита', bpm: 126, key: 'E minor', lead: 'square', lv: 0.075, leg: 0.42, lp: 2400, bass: 'spy', comp: 'pulse', drum: { u: 'x..x....', p: 'xxxxxxxx', T: '..x...x.' }, prog: P('Em Em Am B7 Em C Am B7'),
      mel: M('E5 . G5 . B5 . Bb5 A5  G5 . E5 . . . B4 .  A5 . C6 . B5 . A5 G5  F#5 . D#5 . B4 . . .  E5 G5 B5 . Bb5 A5 G5 .  C6 . B5 . G5 . E5 .  A5 . G5 F#5 E5 . D#5 E5  B4 . F#5 . E5 . . .') },
    sling: { name: 'Кокосовый тир', bpm: 122, key: 'G', lead: 'triangle', lv: 0.19, leg: 0.58, bass: 'calypso', comp: 'marimba', drum: { s: 'x.x.x.x.', c: 'x..x..x.' }, prog: P('G C D G G Em C D'),
      mel: M('G5 . B5 D6 _ B5 G5 .  E5 . G5 C6 _ G5 E5 .  F#5 . A5 D6 _ C6 A5 .  G5 _ D5 _ B4 . . .  B5 . D6 E6 _ D6 B5 .  G5 . B5 E6 _ D6 B5 .  C6 _ G5 A5 B5 A5 G5 E5  D5 _ _ . G5 . . .') },
    chef: { name: 'Блинный шеф', bpm: 126, key: 'C', lead: 'triangle', lv: 0.18, leg: 0.72, swing: 0.3, bass: 'walk', comp: 'swing', drum: { k: 'x...x...', b: '..x...x.', r: 'x.xxx.xx' }, prog: P('C Am Dm G7'),
      mel: M('C6 . A5 G5 E5 . G5 .  A5 _ E5 . C5 . . .  F5 . A5 C6 _ Bb5 A5 .  G5 _ F5 . D5 . . .  E5 G5 C6 . B5 A5 G5 .  A5 C6 E6 _ D6 C6 A5 .  F5 A5 D6 . C6 B5 A5 .  G5 _ _ . C6 . . .') },
    dig: { name: 'Клад в пещере', bpm: 134, key: 'D minor', lead: 'pulse', lv: 0.085, leg: 0.62, lp: 2600, bass: 'pizz', comp: 'tick', drum: { k: 'x...x...', T: '..x...x.', h: 'x.x.x.x.' }, prog: P('Dm Bb C A7 Dm Gm A7 Dm'),
      mel: M('D5 . F5 A5 . G5 F5 .  Bb4 . D5 F5 _ D5 . .  C5 . E5 G5 . F5 E5 .  A4 _ C#5 . E5 . . .  D5 F5 A5 D6 . C6 A5 .  G5 . Bb5 D6 _ Bb5 G5 .  A5 . G5 F5 E5 . C#5 .  D5 _ _ . . . . .') },
    surf: { name: 'Банановый сёрф', bpm: 146, key: 'E minor', lead: 'sawtooth', lv: 0.06, leg: 0.68, lp: 3000, bass: 'octave', comp: 'power', drum: { k: 'x.x.x.x.', S: '..x...x.', h: 'xxxxxxxx' }, prog: P('Em C D Em'),
      mel: M('E5 . G5 B5 . A5 G5 .  C6 . B5 G5 _ E5 . .  D5 . F#5 A5 . G5 F#5 .  E5 _ B4 _ E5 . . .  E6 . D6 B5 . G5 A5 B5  C6 . B5 G5 . E5 G5 A5  D6 . C6 A5 . F#5 G5 A5  B5 _ G5 . E5 _ . .') },
    pong: { name: 'Арканоид джунглей', bpm: 142, key: 'A minor', lead: 'pulse', lv: 0.09, leg: 0.64, bass: 'drive', comp: 'arp', drum: { k: 'x.x.x.x.', n: '..x...x.', h: 'x.x.x.x.' }, prog: P('Am F G Em Am F G E'),
      mel: M('A5 C6 E6 . C6 A5 E6 .  F5 A5 C6 . A5 F5 C6 .  G5 B5 D6 . B5 G5 D6 .  E5 . B5 . G5 . E5 .  A5 C6 E6 A6 . E6 C6 .  F5 A5 C6 F6 . C6 A5 .  G5 B5 D6 G6 . D6 B5 .  E6 _ B5 _ G#5 . E5 .') },
    zuma: { name: 'Зума джунглей', bpm: 128, key: 'D minor', lead: 'pulse', lv: 0.09, leg: 0.56, lp: 2800, bass: 'pizz', comp: 'marimba', drum: { k: 'x...x...', T: '..x..x..', s: '.x.x.x.x', c: 'x..x..x.' }, prog: P('Dm Bb C A7 Dm Gm Bb A7'),
      mel: M('D5 . F5 A5 . F5 G5 A5  Bb5 . A5 G5 . F5 D5 .  C5 . E5 G5 . E5 F5 G5  A5 _ G5 F5 E5 . C#5 .  D5 . F5 A5 D6 . C6 A5  G5 . Bb5 D6 . Bb5 A5 G5  F5 . A5 Bb5 . A5 G5 F5  E5 _ A4 _ D5 . . .') },
  };
  const music = (() => {
    let timer = null, next = 0, step = 0, cur = 'home', pulse = null, busA = null, busB = null, useA = true, intensity = 0; const log = [];
    const curBus = () => (useA ? busA : busB) || musG;
    const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
    function note(f, t, d, type, vol, o = {}) {
      const osc = ac.createOscillator(), g = ac.createGain();
      if (type === 'pulse') { if (!pulse) { const re = new Float32Array(32), im = new Float32Array(32); for (let k = 1; k < 32; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * 0.25); pulse = ac.createPeriodicWave(re, im); } osc.setPeriodicWave(pulse); } // 25 % NES pulse
      else osc.type = type;
      osc.frequency.value = f; if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + d + 0.03); }
      const mv = Math.max(0.0001, vol);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(mv, t + (o.a || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let out = osc; if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; osc.connect(fl); out = fl; }
      out.connect(g); g.connect(curBus()); osc.start(t); osc.stop(t + d + 0.02);
    }
    function nz(t, d, vol, type, f, q) { const mv = Math.max(0.0001, vol); const src = ac.createBufferSource(); src.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; const g = ac.createGain(); g.gain.setValueAtTime(mv, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); src.connect(fl); fl.connect(g); g.connect(curBus()); src.start(t, Math.random() * 0.5); src.stop(t + d + 0.01); }
    function boom(t, f0, f1, d, vol) { const mv = Math.max(0.0001, vol); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(mv, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(curBus()); o.start(t); o.stop(t + d + 0.02); }
    const DRUM = { H: (t) => nz(t, 0.04, 0.12, 'highpass', 7000), h: (t) => nz(t, 0.04, 0.05, 'highpass', 7000), s: (t, i) => nz(t, 0.03, i % 2 ? 0.035 : 0.06, 'highpass', 5200), c: (t) => note(2500, t, 0.05, 'sine', 0.12),
      k: (t) => boom(t, 150, 45, 0.16, 0.7), t: (t, i) => boom(t, i % 4 < 2 ? 220 : 165, i % 4 < 2 ? 120 : 90, 0.14, 0.4), S: (t) => { nz(t, 0.12, 0.14, 'bandpass', 1800, 0.8); boom(t, 240, 160, 0.06, 0.25); },
      b: (t) => nz(t, 0.16, 0.06, 'bandpass', 3000, 0.7), r: (t, i) => { note(i % 2 ? 4200 : 3900, t, 0.12, 'sine', 0.025); nz(t, 0.08, 0.025, 'highpass', 9000); }, n: (t) => nz(t, 0.07, 0.13, 'bandpass', 2400, 0.5),
      T: (t, i) => note(i % 2 ? 1320 : 1080, t, 0.032, 'triangle', 0.09), p: (t, i) => nz(t, 0.024, i % 2 ? 0.035 : 0.07, 'highpass', 8200), u: (t) => boom(t, 112, 42, 0.11, 0.42) };
    function sched() {
      if (!ac || ac.state !== 'running' || suspended || !st.music || quietF || duckSrcs.size > 0 || (typeof document !== 'undefined' && document.hidden)) return;
      if (next < ac.currentTime) next = ac.currentTime + 0.02;
      while (next < ac.currentTime + 0.10) {
        const T = TRACKS[cur], tempoMult = intensity > 0.75 ? (1 + (intensity - 0.75) * 0.24) : 1, SP = 60 / T.bpm / 2 / tempoMult, B = T.bar || 8, s8 = step % B, bi = Math.floor(step / B), ch = T.prog[bi % T.prog.length], nx = T.prog[(bi + 1) % T.prog.length], r = ch[0];
        const tt = next + (T.swing && step % 2 ? SP * T.swing : 0);
        // bass
        if (T.bass === 'bounce') { if (s8 % 4 === 0) note(N(r - 24), tt, SP * 1.8, 'triangle', 0.5); if (s8 % 4 === 2) note(N(r - 12), tt, SP * 0.9, 'triangle', 0.32); }
        else if (T.bass === 'calypso') { const pat = { 0: r - 24, 3: r - 17, 4: r - 12, 6: r - 17 }; if (pat[s8]) note(N(pat[s8]), tt, SP * 1.2, 'triangle', 0.45); }
        else if (T.bass === 'drive') note(N(r - (s8 % 2 ? 12 : 24)), tt, SP * 0.8, 'triangle', s8 % 2 ? 0.3 : 0.48);
        else if (T.bass === 'octave') note(N(r - (s8 % 2 ? 12 : 24)), tt, SP * 0.7, 'triangle', 0.42);
        else if (T.bass === 'waltz') { if (s8 === 0) note(N(r - 24), tt, SP * 1.9, 'triangle', 0.48); }
        else if (T.bass === 'pad') { if (s8 === 0) note(N(r - 24), tt, SP * B * 0.95, 'sine', 0.42, { a: 0.12 }); }
        else if (T.bass === 'walk') { if (s8 % 2 === 0) { const w = [r, ch[1], ch[2], nx[0] + (nx[0] > ch[2] ? -1 : 1)][s8 / 2]; note(N(w - 24 - (w - 24 > 50 ? 12 : 0)), tt, SP * 1.7, 'triangle', 0.48); } }
        else if (T.bass === 'sneak') { if (s8 % 2 === 0) { const w = [r, ch[1], ch[2], ch[2] + (nx[0] > r ? 1 : -1)][s8 / 2]; note(N(w - 24), tt, SP * 1.1, 'triangle', 0.42, { lp: 680 }); } }
        else if (T.bass === 'pizz') { const pat = { 0: r - 24, 3: ch[2] - 24, 4: r - 12, 6: ch[1] - 24 }; if (pat[s8]) note(N(pat[s8]), tt, SP * 0.65, 'triangle', 0.46, { a: 0.004 }); }
        else if (T.bass === 'spy') { const pat = { 0: r - 24, 2: r - 24, 3: r - 17, 5: r - 18, 6: r - 17 }; if (pat[s8]) note(N(pat[s8]), tt, SP * 0.58, 'triangle', 0.44, { lp: 900 }); }
        // comp
        if (T.comp === 'off') { if (s8 % 2 === 1) ch.forEach((n) => note(N(n), tt, SP * 0.5, 'square', 0.05)); }
        else if (T.comp === 'marimba') { if (s8 % 2 === 1 || s8 === 2) note(N(ch[(s8 >> 1) % 3]), tt, SP * 0.6, 'sine', 0.13); }
        else if (T.comp === 'stab') { if (s8 === 2 || s8 === 5) ch.forEach((n) => note(N(n), tt, SP * 0.4, 'square', 0.04)); }
        else if (T.comp === 'waltz') { if (s8 === 2 || s8 === 4) ch.forEach((n) => note(N(n), tt, SP * 0.8, 'triangle', 0.09)); }
        else if (T.comp === 'pad') { if (s8 === 0) ch.forEach((n) => note(N(n - 12), tt, SP * B * 0.95, 'sine', 0.06, { a: 0.4 })); }
        else if (T.comp === 'power') { if (s8 === 0 || s8 === 3 || s8 === 6) [r - 12, r - 5].forEach((n) => note(N(n), tt, SP * 0.7, 'sawtooth', 0.035, { lp: 1600 })); }
        else if (T.comp === 'swing') { if (s8 === 3 || s8 === 6) ch.forEach((n) => note(N(n - 12), tt, SP * 0.7, 'triangle', 0.08)); }
        else if (T.comp === 'arp') note(N(ch[step % 3] + 12), tt, SP * 0.5, 'square', 0.025);
        else if (T.comp === 'noir') { if (s8 === 3 || s8 === 7) ch.forEach((n) => note(N(n - 12), tt, SP * 0.42, 'triangle', 0.065, { lp: 1500 })); }
        else if (T.comp === 'tick') note(N(s8 % 2 === 1 ? ch[step % 3] + 12 : ch[(step + 1) % 3]), tt, SP * 0.35, 'sine', 0.05);
        else if (T.comp === 'pulse') { if (s8 === 2 || s8 === 6) ch.forEach((n) => note(N(n), tt, SP * 0.36, 'square', 0.028, { lp: 1800 })); }
        // tune
        const m = T.mel[step % T.mel.length];
        const lpBoost = intensity > 0.75 && T.lp ? Math.min(3600, Math.round(T.lp * 1.22)) : T.lp;
        if (m > 0) { let d = T.dur || 1; if (!T.dur) for (let k = 1; k < 8 && T.mel[(step + k) % T.mel.length] === 0; k++) d++; note(N(m), tt, SP * d * (T.leg || 1), T.lead, T.lv, { vib: T.vib && d > 1, lp: lpBoost }); }
        // adaptive intensity layers (>0.40 off-beat 16th hat + bar octave shimmer)
        if (intensity > 0.40 && cur !== 'home' && cur !== 'bongo') {
          if (s8 % 2 === 1) nz(tt + SP * 0.5, 0.022, 0.032 * intensity, 'highpass', 8600);
          if (s8 === 0) note(N(ch[2] + 12), tt, SP * 0.45, 'triangle', 0.035 * intensity);
        }
        // drums
        for (const k in T.drum) if (T.drum[k][s8] === 'x') DRUM[k](tt, s8);
        log.push({ tr: cur, s: step, n: m }); if (log.length > 64) log.shift();
        next += SP; step++;
      }
    }
    function track(id) {
      if (!TRACKS[id]) id = 'home';
      if (id === cur) return;
      cur = id; step = 0;
      if (ac) {
        const t = ac.currentTime;
        if (busA && busB) {
          const outB = useA ? busA : busB;
          useA = !useA;
          const inB = useA ? busA : busB;
          try {
            outB.gain.cancelScheduledValues(t);
            outB.gain.setValueAtTime(Math.max(0.0001, outB.gain.value), t);
            outB.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            inB.gain.cancelScheduledValues(t);
            inB.gain.setValueAtTime(0.0001, t);
            inB.gain.linearRampToValueAtTime(1, t + 0.18);
          } catch (e) { outB.gain.value = 0.0001; inB.gain.value = 1; }
          next = t + 0.02;
        } else {
          next = t + 0.05;
          if (musG) {
            const mv = (st.music && !suspended && !quietF && duckSrcs.size === 0) ? 0.16 : 0;
            try {
              musG.gain.cancelScheduledValues(t);
              if (mv > 0) {
                musG.gain.setValueAtTime(0.001, t);
                musG.gain.linearRampToValueAtTime(mv, t + 0.14);
              } else {
                musG.gain.setValueAtTime(0, t);
              }
            } catch (e) { musG.gain.value = mv; }
          }
        }
      }
    }
    return { start() { if (!ac) return; if (timer) clearInterval(timer); next = ac.currentTime + 0.03; timer = setInterval(sched, 25); }, stop() { if (timer) clearInterval(timer); timer = null; next = 0; }, bindBuses(a, b) { busA = a; busB = b; useA = true; }, setIntensity(v) { intensity = Math.max(0, Math.min(1, Number(v) || 0)); }, resetCtx() { pulse = null; busA = null; busB = null; useA = true; }, running: () => !!timer, track, get id() { return cur; }, get intensity() { return intensity; }, log };
  })();
  function track(id) { if (!ac && st.music && !suspended) init(); music.track(id); } // a mini-game starts from a tap, so it's fine to wake the audio up here
  function set(k, v) {
    st[k] = !!v;
    if (!ac) return;
    if (k === 'sfx') {
      try { sfxG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { }
      sfxG.gain.value = v ? 0.55 : 0;
    }
    if (k === 'voice') {
      if (voxG) {
        try { voxG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { }
        voxG.gain.value = v ? 0.92 : 0;
      }
      if (!v) hush();
    }
    if (k === 'music') {
      const hidden = typeof document !== 'undefined' && document.hidden;
      const livePlay = !!(v && !suspended && !hidden && !quietF && duckSrcs.size === 0);
      try { musG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { }
      musG.gain.value = livePlay ? 0.16 : 0;
      if (v && !suspended && !hidden && ac.state === 'running') { music.start(); if (ambRoom) setAmbience(ambRoom); }
      else { music.stop(); stopAmbience(); }
    }
  }
  const duckSrcs = new Set(); let quietF = false;
  function duck(on, key = 'default', dur) { if (on) duckSrcs.add(key); else duckSrcs.delete(key); const ducked = duckSrcs.size > 0; if (ac && musG) { const v = (st.music && !quietF && !ducked) ? 0.16 : 0; const d = (typeof dur === 'number' && dur >= 0) ? dur : (on ? 0.08 : 0.3); try { musG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { } try { musG.gain.setValueAtTime(musG.gain.value, ac.currentTime); musG.gain.linearRampToValueAtTime(v, ac.currentTime + d); } catch (e) { musG.gain.value = v; } if (!on && !ducked && st.music && !suspended && !quietF && ac.state === 'running' && !music.running()) music.start(); } }
  function quiet(on) { quietF = !!on; if (on) stop('hbd'); if (ac && musG) { const v = (st.music && !quietF && duckSrcs.size === 0) ? 0.16 : 0; try { musG.gain.cancelScheduledValues(ac.currentTime); } catch (e) { } try { musG.gain.setValueAtTime(musG.gain.value, ac.currentTime); musG.gain.linearRampToValueAtTime(v, ac.currentTime + 0.08); } catch (e) { musG.gain.value = v; } } }

  // ---------- microphone repeat disabled per user request ----------
  const mic = {
    start: async () => {},
    stop: () => {},
    pause: () => {},
    release: () => {},
    playback: () => null,
    level: () => 0,
    get active() { return false; }
  };
  return { get unlockedN() { return unlockedN; }, voiceInline, voiceState: () => ({ ready: SPEECH.ready, pend: SP.pend ? 1 : 0, played: SP.played }), TRACKS, track, get trackId() { return music.id; }, _musLog: music.log, setIntensity: (v) => music.setIntensity(v), setAmbience, ambGain: () => (ambG ? ambG.gain.value : 0), voiceDuckOn: () => voxDucked, voiceDuckGain: () => (musDuckG ? musDuckG.gain.value : 1), init, suspend, resume, isSuspended: () => suspended, play, has: (n) => !!SFX[n], setCheepsHook, stop, stopLive, liveOn: (n) => !!live[n], voice, chat, say, speaking, setRate, hush, set, duck, duckOn: () => duckSrcs.size > 0, duckKeys: () => [...duckSrcs], musGain: () => (musG ? musG.gain.value : 0), quiet, quietOn: () => quietF, mic, st, get ctx() { return ac; }, get voiceReady() { return SP.ok; }, get _out() { return master; }, _sp: SP, _plan: (t) => SP.ok ? plan(t) : [], _norm: normT, _prep: prep };
})();
