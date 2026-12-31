#!/usr/bin/env bash
# One command for the full check: build + compat + active verification suite.
set -uo pipefail
cd "$(dirname "$0")/.."
LOG=/tmp/abibyan_tests; mkdir -p "$LOG" test/gallery; bad=0

# Auto-detect Playwright & Chromium if not explicitly set
if [ -z "${NODE_PATH:-}" ]; then
  for np in \
    "$HOME/.cache/abibyan-pw/node_modules" \
    "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"; do
    if [ -d "$np" ]; then export NODE_PATH="$np"; break; fi
  done
fi
if [ -z "${CHROMIUM_PATH:-}" ]; then
  for c in \
    "$HOME/Library/Caches/ms-playwright"/chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell \
    "$HOME/Library/Caches/ms-playwright"/chromium_headless_shell-*/chrome-headless-shell-mac-x64/chrome-headless-shell \
    "$HOME/.cache/ms-playwright"/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
    /usr/local/bin/chromium; do
    if [ -x "$c" ]; then export CHROMIUM_PATH="$c"; break; fi
  done
fi

step() { # name, command...
  local n=$1; shift; local t0=$SECONDS
  if "$@" >"$LOG/$n.log" 2>&1 && ! grep -qE 'pageerror|^console:|ERRORS:|^FAIL|PROBE FAIL|AssertionError' "$LOG/$n.log"; then
    echo "ok   $n ($((SECONDS-t0)) s)"
  else
    echo "FAIL $n — see $LOG/$n.log"
    tail -15 "$LOG/$n.log"
    bad=1
  fi
}

step build python3 build.py
step compat node tools/compat.js
step stage1 node test/verify_stage1_build_pwa.js
step stage2 node test/verify_stage2_runtime.js
step stage3 node test/verify_stage3_iphone17_ux.js
step stage4 node test/verify_stage4_content_perf.js
step r75 node test/verify_r75_audit_fixes.js
step r74 node test/verify_r74.js
step r73 node test/verify_r73_lights_ducks.js
step r72 node test/verify_r72_laundry.js
step r71 node test/verify_r71_voice.js
step r70 node test/verify_r70.js
step r66 node test/verify_r66.js
step r65 node test/verify_r65_iphone17.js
step r63 node test/verify_r63_bongo_sounds.js
step r62 node test/verify_r62_single_stage_gold.js
step r61 node test/verify_r61_ach_contrast.js
step r60 node test/verify_r60_scroll.js
step r59 node test/verify_r59_catch.js
step r58 node test/verify_r58_comprehensive.js
step drums node test/test_drum_synthesis.js
step r36 node test/verify_r36.js
step r92 node test/verify_r92_update.js
step v105 node test/verify_v105_heists_lights.js
step v106 node test/verify_v106_lamp_photo_ui.js
step v107 node test/verify_v107.js
step v108 node test/verify_v108.js
step v109 node test/verify_v109.js
step v110 node test/verify_v110.js
step v111 node test/verify_v111_audit.js
step v112 node test/verify_v112.js
step v113 node test/verify_v113_art_ui.js
step v114 node test/verify_v114_mg_anim.js
step v115 node test/verify_v115_games.js
step v116 node test/verify_v116.js
step v117 node test/verify_v117_bonuses.js
step v118 node test/verify_v118_wave1.js
step v119 node test/verify_v119_wave2.js
step v120 node test/verify_v120_wave3.js
step v121 node test/verify_v121_wave4.js
step v122 node test/verify_v122_space_arcade.js
step v130 node test/verify_v130_wave1.js
step v131 node test/verify_v131_wave2.js
step v132 node test/verify_v132_wave3.js
step v133 node test/verify_v133_wave4.js
step v135 node test/verify_v135_lighting.js
step v136 node test/verify_v136_economy_decor_nowant.js
step v137 node test/verify_v137_friends_desires_vine_prices.js
step stage1_refactor node test/verify_stage1_duels_tsypa.js
step stage2_bugfixes node test/verify_stage2_bugfixes.js
step stage5_duels node test/verify_stage5_duels.js
step polish_pass node test/verify_polish_pass.js
step cake_party node test/verify_cake_party.js
step cheeps_wreath_shower node test/verify_cheeps_wreath_shower.js
step wave1 node test/verify_wave1.js
step wave4b node test/verify_wave4b.js
step cheeps_new5 node test/verify_cheeps_queue_and_new_games.js
step v146 node test/verify_v146_energy_and_balance.js

[ $bad = 0 ] && echo "ALL GREEN" || { echo "SOME FAILED"; exit 1; }
