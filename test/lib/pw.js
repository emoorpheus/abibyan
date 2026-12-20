'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function resolvePlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    'playwright',
    path.join(os.homedir(), '.cache/abibyan-pw/node_modules/playwright'),
    path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      return require(c);
    } catch (_) {}
  }
  throw new Error('Playwright not found. Set PLAYWRIGHT_PATH or NODE_PATH.');
}

function resolveChromium() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const cacheDirs = [
    path.join(os.homedir(), 'Library/Caches/ms-playwright'),
    path.join(os.homedir(), '.cache/ms-playwright'),
  ];
  for (const dir of cacheDirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir).filter((e) => e.startsWith('chromium')).sort().reverse();
    for (const e of entries) {
      const bins = [
        path.join(dir, e, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'),
        path.join(dir, e, 'chrome-headless-shell-mac-x64/chrome-headless-shell'),
        path.join(dir, e, 'chrome-linux/chrome'),
        path.join(dir, e, 'chrome-headless-shell-linux64/chrome-headless-shell'),
      ];
      for (const b of bins) {
        if (fs.existsSync(b)) return b;
      }
    }
  }
  return undefined;
}

async function launch(opts = {}) {
  const pw = resolvePlaywright();
  const executablePath = opts.executablePath || resolveChromium();
  const args = ['--no-sandbox', ...(opts.args || [])];
  return pw.chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    ...opts,
    args,
  });
}

function shotsDir(sub = '') {
  const dir = path.join(__dirname, '..', 'shots', sub);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function listSrcJs(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? path.join(rel, e.name) : e.name;
    if (e.isDirectory()) out.push(...listSrcJs(path.join(dir, e.name), r));
    else if (e.name.endsWith('.js')) out.push(r);
  }
  return out.sort();
}

module.exports = { resolvePlaywright, resolveChromium, launch, shotsDir, listSrcJs };
