# AGENTS.md

Instructions for coding agents working on this repository. This is a private, single-player game; there is no public README by design.

## Project

"Abibyan" is a pixel-art Tamagotchi-style PWA (plain HTML5 Canvas + Web Audio API, no runtime dependencies or frameworks) built for exactly one player on an iPhone. It is published on GitHub Pages and installed to the Home Screen as a standalone PWA.

- Target device: iPhone 17 (`402×874`, OLED, 60 FPS), iOS Safari 15+ compatibility is enforced by `tools/compat.js`.
- Logical canvas width is always `RW = 180`; height stretches on tall screens (`cv.height = 391` on the target device).
- UI language of the game and of `HANDOFF.md` / `docs/` is Russian. Code identifiers and new technical documentation: English.

## Layout

| Path | Purpose |
|---|---|
| `src/*.js`, `src/style.css` | Game modules, concatenated by `build.py` (order is defined there) |
| `build.py` | Single build script: produces `dist/` (local, git-ignored) and `site/` (committed, deployed) |
| `site/` | Deployed artifacts: `index.html`, `test.html`, `fresh.html`, `sw.js`, `voice1.txt`, icons, manifest |
| `tools/` | Voice pipeline (`tts.py`, `tts_add.py`, `restore_voice.py`), secret encryption (`secret_box.py`), compat check, screenshots |
| `test/` | `all.sh` (full regression), `verify_*.js` (Playwright/Node), `lib/` helpers, `legacy/` archived tests |
| `assets/` | Fonts, icons, source voice samples, voice backups |
| `docs/` | Plans, specs, release notes |
| `HANDOFF.md` | Most complete architecture and module reference; read it before large changes |

## Commands

```bash
python3 build.py        # rebuild dist/ and site/
node tools/compat.js    # iOS/Safari 15 compatibility check, must report 0 problems
bash test/all.sh        # full regression (42 steps: build + compat + WebKit/iOS Safari suite)
```

Test runner defaults (`test/lib/pw.js`):
- **Engine:** Strictly Apple Playwright WebKit (iOS/Safari engine). Zero Chromium fallback or dependency.
- **Zero-CoreAudio silent mode:** Enabled by default so tests never play sound or interrupt host audio (AirPods / YouTube). It neutralizes `navigator.audioSession`, short-circuits `<audio>.play()`, mutes `speechSynthesis.speak`, and replaces `AudioContext` with an `OfflineAudioContext`-backed `VirtualSilentAudioContext`. Set `PW_AUDIO=1` to opt into real hardware audio.
- **Screenshots:** Gated behind `SAVE_SHOTS=1` (or `--shots`).
- **Version sync:** `APP_VER` consistency across `build.py`, `src/ui.js`, and `site/` is checked dynamically by `test/verify_stage1_build_pwa.js`.
- **Headless macOS WebKit note:** `OfflineAudioContext`/`AudioContext.decodeAudioData()` returns `EncodingError` on embedded M4A/AAC clips in the macOS Playwright WebKit build (PCM WAV decodes fine).

Deploy: pushing to `main` triggers `.github/workflows/pages.yml`, which publishes `site/` to GitHub Pages. Pages source is "GitHub Actions" (not a branch).

## Developer Sandbox & Visual QA (Mandatory)

- **ALWAYS run Playwright visual QA, room/lighting checks, UI checks, and feature verification against `site/test.html`** (the unlocked developer build with `skipGift: true` so Abibyan starts immediately in the room with **no intro gift box**, `100 000` coins, full growth, and all rooms/decor/wardrobe unlocked).
- Use `site/index.html` or `site/fresh.html` **ONLY** when specifically testing first-run gift-box onboarding, tutorial flow, or save migration.
- Useful `test.html` hash flags: `#fresh` (reset sandbox state), `#gift` (show intro gift box), `#bday` (Dasha birthday quest), plus runtime `window.__game` (`GAME`, `HOME`, `MINI`, `FRIENDS`, `ROOMS`, `UI`, `GAGS`, `SEASONS`, `DASHA`).
- **Visual QA discipline:** Always visually inspect actual `402×874` rendered screenshots (never trust exit code `0` alone). When touching rooms or lighting, verify Day, Night Lights OFF, Half-Lit (1 lamp ON), and Night Lights ON. Verify `>= 44×44px` tap targets and `#ui.hud-dim` / `#ui.hud-dark` OLED contrast.

## Version bump

When `APP_VER` changes, update all occurrences found via:
```bash
grep -rn -E "abibyan-v<OLD>|Версия <OLD>|APP_VER = <OLD>" build.py src/ test/
```
Specifically: `APP_VER` (and `reset_token` if needed) in `build.py`, `Версия <N>` in `src/ui.js`, and all version assertions in `test/verify_*.js`.

## Invariants (do not break)

1. In `src/games.js`, any adaptation to tall screens (`cv.height > RH`) must be guarded by `!quiet`; `snapshot()` renders previews on a `180×320` canvas.
2. `api.over()` in `MINI` must check `if (G && G.onOver)`; `G` is null during `snapshot()`.
3. Keep the `localStorage` key `martyn_tamagotchi_v1` unchanged. Legacy `balloon` records, achievement `g_balloon`, and tournament IDs migrate one-way to `tsypa` in `src/state.js` `migrate()`.
4. In CSS written for `build.py`, always write the `u` unit with a leading digit (`0.8u`, not `.8u`).
5. Bottom safe area on the kitchen bar must stay `>= 34px`; HUD must stay below the Dynamic Island (`ghTop >= 62`). Checked by `test/verify_r65_iphone17.js`.
6. Keep authentic apartment details (two differently colored wall lamps in the hall, ceiling angel fresco, black guitar case, plush mouse in the fridge, glowing dark mama-duck).
7. Economy (`v137` balanced earning + long-term shop): all 9 solo mini-games share a unified score/effort curve targeting `~8–12` coins/min average with `RUN_CAP = 26` and `GAME.bonuses()` scaling; duels pay `10–15` win / `2–3` effort. Shop prices MUST stay high for long-term progression (`>= 42,000` total buyout excl. food, currently `47,325`) — NEVER cheapen the shop! Voice-only desires (`S.want`) restored in `v137`: Abibyan speaks existing voiced lines from `SPEECH.lines`, with ZERO floating `.want` bubble and ZERO top reward hint banner.
8. Pure pixel-art purity: maintain **strictly `0` `.rotate(` calls** across `src/*.js` and **zero fractional `ctx.scale` mixels** in mini-games/duels and idle sprites.
9. Voiceover protection: NEVER modify `src/speech.js`, `site/voice1.txt`, or external voice assets unless explicitly asked. Current bank (`G38 Final Tempo`): `599` base + `69` new Abibyan (Cheeps, Christmas wreath, Monty's cake) = `668` synthetic/live-laugh + `37` protected = `705` total (`697` `SPEECH.lines` + `8` `SPEECH.fx`; 1-stage `Qwen3-TTS-12Hz-1.7B` `G30 ep03 + Short-ICL`, `rubberband -3` `1.10x` with `1.05x`/`1.00x` fallback, `aac_at 64k cvbr 44.1 kHz mono`). Always keep `test/verify_r74.js` 100% green (`0` unvoiced `say()` calls).
10. Decor visibility (`v136`): `GAME.hasItem(id)` checks ownership (`S.owned[id]`, granting passive bonuses regardless of visibility), while `GAME.itemVisible(id)` / `GAME.placed(id)` checks `!S.hidden[id] && S.home.items[key] === v` for room rendering, night emissives, and hotspots.

## Secrets and private data

- The secret notes are encrypted at build time (`tools/secret_box.py`, AES-GCM-256, PBKDF2-SHA256). The passphrase file lives outside the repository (`$ABIBYAN_PHRASE_FILE` or `~/.config/abibyan/phrase.txt`). Never commit the passphrase, `docs/24-secrets.md` (git-ignored) or plaintext notes.
- This repository is public. Never write internal IP addresses, hostnames of home devices, SSH ports, key names, or absolute local paths into any tracked file; use placeholders such as `<HOMELAB_IP>`, `<SSH_PORT>`, `<SSH_KEY>`. Run `git grep -E '192\.168\.|/Users/|ssh -p'` before committing.
- Never run `git push`, create tags or rewrite history unless the owner explicitly asks.
