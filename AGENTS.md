# AGENTS.md

Instructions for coding agents working on this repository. This is a private, single-player game; there is no public README by design.

## Project

"Abibyan" is a pixel-art Tamagotchi-style PWA (plain HTML5 Canvas + Web Audio API, no runtime dependencies or frameworks) built for exactly one player on an iPhone. It is published on GitHub Pages and installed to the Home Screen as a standalone PWA.

- Target device: iPhone 17 (402×874), iOS Safari 15+ compatibility is enforced by `tools/compat.js`.
- Logical canvas width is always `RW = 180`; height stretches on tall screens (`cv.height = 391` on the target device).
- UI language of the game and of the working notes (`HANDOFF.md`, `LOG.md`, `NOTES.md`, `docs/`) is Russian. Code identifiers and new technical documentation: English.

## Layout

| Path | Purpose |
|---|---|
| `src/*.js`, `src/style.css` | Game modules, concatenated by `build.py` (order is defined there) |
| `build.py` | Single build script: produces `dist/` (local, git-ignored) and `site/` (committed, deployed) |
| `site/` | Deployed artifacts: `index.html`, `test.html`, `fresh.html`, `sw.js`, `voice1.txt`, `voice2.txt`, icons, manifest |
| `tools/` | Voice pipeline (`tts.py`, `tts_add.py`, `restore_voice.py`), secret encryption (`secret_box.py`), compat check, screenshots |
| `test/` | `all.sh` (full regression), `verify_*.js` (Playwright/Node), `lib/` helpers, `legacy/` archived tests |
| `assets/` | Fonts, icons, source voice samples, voice backups |
| `docs/` | `R85_AUDIT_AND_FIXES.md`, `ROADMAP.md`, `GITHUB_PAGES.md`, `PRIVATE_RELEASE.md`, `superpowers/` plans and specs |
| `HANDOFF.md` | Most complete architecture and module reference; read it before large changes |

## Commands

```bash
python3 build.py        # rebuild dist/ and site/
node tools/compat.js    # iOS/Safari 15 compatibility check, must report 0 problems
bash test/all.sh        # full regression (build + compat + stage1..4 + Playwright/Node checks)
```

Deploy: pushing to `main` triggers `.github/workflows/pages.yml`, which publishes `site/` to GitHub Pages. Pages source is "GitHub Actions" (not a branch).

## Version bump

When `APP_VER` changes, update all three places: `APP_VER` in `build.py`, the `Версия <N>` string in `src/ui.js`, and the `CACHE = 'abibyan-v<N>-'` / `Версия <N>` assertions in `test/verify_r75_audit_fixes.js`.

## Invariants (do not break)

1. In `src/games.js`, any adaptation to tall screens (`cv.height > RH`) must be guarded by `!quiet`; `snapshot()` renders previews on a 180×320 canvas.
2. `api.over()` in `MINI` must check `if (G && G.onOver)`; `G` is null during `snapshot()`.
3. Keep the `localStorage` key `martyn_tamagotchi_v1` and the mini-game id `balloon` unchanged, or the player's saves and records are lost.
4. In CSS written for `build.py`, always write the `u` unit with a leading digit (`0.8u`, not `.8u`).
5. Bottom safe area on the kitchen bar must stay `>= 34px`; HUD must stay below the Dynamic Island (`ghTop >= 62`). Checked by `test/verify_r65_iphone17.js`.
6. Keep the authentic apartment details (two differently colored wall lamps in the hall, black guitar case, plush mouse in the fridge).
7. Economy is tuned for one player (tree and mini-game rewards deliberately limited, shop prices not lowered); do not rebalance without being asked.

## Secrets and private data

- The secret notes are encrypted at build time (`tools/secret_box.py`, AES-GCM-256, PBKDF2-SHA256). The passphrase file lives outside the repository (`$ABIBYAN_PHRASE_FILE` or `~/.config/abibyan/phrase.txt`). Never commit the passphrase, `docs/24-secrets.md` (git-ignored) or plaintext notes.
- This repository is public. Never write internal IP addresses, hostnames of home devices, SSH ports, key names, or absolute local paths into any tracked file; use placeholders such as `<HOMELAB_IP>`, `<SSH_PORT>`, `<SSH_KEY>`. Run a quick grep for `192.168.`, `/Users/` and `ssh -p` before committing.
- Never run `git push`, create tags or rewrite history unless the owner explicitly asks.
