'use strict';
// ===== Round 19 & 36: Priority zero-delay voice bank embedded directly in JS bundle =====
// Dasha & Birthday lines, greetings, and reactions are available synchronously on frame 0 (SPEECH.ready = 1)
// Full G1 voice bank (voice1.txt) continues downloading in the background (no voice2.txt).
const SPEECH = {
  lines: /*PRIO_LINES*/{},
  words: {},
  syl: {},
  fx: /*PRIO_FX*/{},
  rec: {},
  ready: 1
};
