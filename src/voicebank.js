'use strict';
// ===== Round 19 & 36: Priority zero-delay voice bank (external site/voice_prio.js or inline dist fallback) =====
// Dasha & Birthday lines, greetings, and reactions are available synchronously on frame 0 (SPEECH.ready = 1)
// Full G1 voice bank (voice1.txt) continues downloading in the background (no voice2.txt).
const SPEECH = (() => {
  const prio = (typeof window !== 'undefined' && window.__ABI_PRIO) || null;
  const lines = (prio && prio.lines) || /*PRIO_LINES*/{};
  const fx = (prio && prio.fx) || /*PRIO_FX*/{};
  if (typeof window !== 'undefined' && '__ABI_PRIO' in window) {
    try { delete window.__ABI_PRIO; } catch (e) { window.__ABI_PRIO = undefined; }
  }
  return {
    lines,
    words: {},
    syl: {},
    fx,
    rec: {},
    ready: 1
  };
})();
