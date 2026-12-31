'use strict';
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DEFAULT_SITE = path.join(ROOT, 'site');

const IPHONE17_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const IPHONE17_CTX = {
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
  userAgent: IPHONE17_UA,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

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

function resolveWebkit(pw) {
  const lib = pw || resolvePlaywright();
  try {
    const exe = lib.webkit.executablePath();
    if (exe && fs.existsSync(exe)) return exe;
  } catch (_) {}
  return undefined;
}

function muteAudioScript() {
  return `(() => {
    if (window.__pwAudioMuted) return;
    window.__pwAudioMuted = true;
    window.__pwZeroHardwareAudio = true;

    // Layer 1: Neutralize navigator.audioSession so WebKit never claims exclusive playback (interrupts AirPods/YouTube)
    try {
      const inertSession = { type: 'ambient', state: 'inactive', addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(navigator, 'audioSession', { get: () => inertSession, configurable: true });
    } catch (_) {
      try {
        if (typeof AudioSession !== 'undefined' && AudioSession.prototype) {
          Object.defineProperty(AudioSession.prototype, 'type', { get: () => 'ambient', set: () => {}, configurable: true });
        }
      } catch (__) {}
    }

    // Layer 2: Short-circuit HTMLMediaElement.play() so silent unlock clip never triggers macOS NowPlaying / WebKit Media Playback
    if (typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype && typeof HTMLMediaElement.prototype.play === 'function') {
      HTMLMediaElement.prototype.play = function () {
        try { this.muted = true; this.volume = 0; } catch (_) {}
        return Promise.resolve();
      };
    }

    // Layer 3: Mute speechSynthesis
    if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.speak === 'function') {
      window.speechSynthesis.speak = function (u) {
        try { if (u) u.volume = 0; } catch (_) {}
      };
    }

    // Layer 4: Replace AudioContext with an OfflineAudioContext-backed virtual context (zero CoreAudio AUHAL hardware opens)
    if (typeof OfflineAudioContext !== 'undefined') {
      const NODE_FACTORIES = [
        'createBuffer', 'createBufferSource', 'createOscillator', 'createBiquadFilter',
        'createDynamicsCompressor', 'createPeriodicWave', 'createChannelSplitter',
        'createChannelMerger', 'createDelay', 'createWaveShaper', 'createStereoPanner',
        'createAnalyser', 'createConvolver', 'createPanner', 'createConstantSource', 'createIIRFilter'
      ];
      class VirtualSilentAudioContext {
        constructor(opts) {
          const sr = (opts && opts.sampleRate) || 44100;
          this._oac = new OfflineAudioContext(2, sr, sr);
          this._state = 'suspended';
          this._elapsed = 0;
          this._runT0 = 0;
          this._listeners = new Map();
          this.onstatechange = null;
        }
        _emitState() {
          const ev = { type: 'statechange', target: this };
          const fire = () => {
            if (typeof this.onstatechange === 'function') {
              try { this.onstatechange(ev); } catch (_) {}
            }
            const ls = this._listeners.get('statechange');
            if (ls) {
              for (const fn of Array.from(ls)) {
                try { fn.call(this, ev); } catch (_) {}
              }
            }
          };
          Promise.resolve().then(fire);
        }
        get state() { return this._state; }
        get currentTime() {
          return this._state === 'running'
            ? this._elapsed + Math.max(0, (performance.now() - this._runT0) / 1000)
            : this._elapsed;
        }
        get sampleRate() { return this._oac.sampleRate; }
        get destination() { return this._oac.destination; }
        get listener() { return this._oac.listener; }
        addEventListener(type, fn) {
          if (typeof fn !== 'function') return;
          let s = this._listeners.get(type);
          if (!s) { s = new Set(); this._listeners.set(type, s); }
          s.add(fn);
        }
        removeEventListener(type, fn) {
          const s = this._listeners.get(type);
          if (s) s.delete(fn);
        }
        dispatchEvent(ev) {
          if (ev && ev.type === 'statechange') this._emitState();
          return true;
        }
        resume() {
          if (this._state === 'closed') return Promise.resolve();
          if (this._state !== 'running') {
            this._state = 'running';
            this._runT0 = performance.now();
            this._emitState();
          }
          return Promise.resolve();
        }
        suspend() {
          if (this._state === 'running') {
            this._elapsed += Math.max(0, (performance.now() - this._runT0) / 1000);
            this._state = 'suspended';
            this._emitState();
          }
          return Promise.resolve();
        }
        close() {
          if (this._state !== 'closed') {
            if (this._state === 'running') {
              this._elapsed += Math.max(0, (performance.now() - this._runT0) / 1000);
            }
            this._state = 'closed';
            this._emitState();
          }
          return Promise.resolve();
        }
        decodeAudioData(ab, ok, err) {
          return this._oac.decodeAudioData(ab, ok, err);
        }
        createGain() {
          const g = this._oac.createGain();
          const param = g.gain;
          for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime']) {
            const orig = param[m];
            if (typeof orig !== 'function') continue;
            param[m] = function (v, ...rest) {
              let ret;
              try { ret = orig.call(this, v, ...rest); } catch (_) { ret = this; }
              if (Number.isFinite(v)) {
                try { this.value = v; } catch (_) {}
              }
              return ret;
            };
          }
          return g;
        }
      }
      for (const name of NODE_FACTORIES) {
        VirtualSilentAudioContext.prototype[name] = function (...args) {
          return this._oac[name](...args);
        };
      }
      window.AudioContext = VirtualSilentAudioContext;
      window.webkitAudioContext = VirtualSilentAudioContext;
    }
  })();`;
}

async function launch(opts = {}) {
  const pw = resolvePlaywright();
  const muteAudio = process.env.PW_AUDIO !== '1';
  if (!resolveWebkit(pw)) {
    throw new Error('Playwright WebKit not found. Run: npx playwright install webkit');
  }
  const wkOpts = Object.assign({ headless: true }, opts);
  delete wkOpts.engine;
  delete wkOpts.args;
  if (!opts.executablePath) delete wkOpts.executablePath;
  const browser = await pw.webkit.launch(wkOpts);
  if (muteAudio) {
    const script = muteAudioScript();
    const origNewContext = browser.newContext.bind(browser);
    browser.newContext = async (...args) => {
      const ctx = await origNewContext(...args);
      await ctx.addInitScript(script);
      return ctx;
    };
    const origNewPage = browser.newPage.bind(browser);
    browser.newPage = async (...args) => {
      const page = await origNewPage(...args);
      await page.addInitScript(script);
      return page;
    };
  }
  browser._engine = 'webkit';
  return browser;
}

function engineName() {
  return 'webkit';
}

async function newMobileContext(browser, overrides = {}) {
  return browser.newContext(Object.assign({}, IPHONE17_CTX, overrides));
}

function startServer(dir = DEFAULT_SITE) {
  const rootDir = path.resolve(dir);
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fp = path.join(rootDir, rel);
      if (!fp.startsWith(rootDir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      resolve({ srv, port, url: `http://localhost:${port}/` });
    });
  });
}

async function unlockAudio(page) {
  try {
    await page.touchscreen.tap(200, 430);
  } catch (_) {
    try { await page.mouse.click(200, 430); } catch (__) {}
  }
  await page.evaluate(async () => {
    const A = window.__game && window.__game.AUDIO;
    if (!A) return;
    if (A.init) A.init();
    if (A.ac && A.ac.state !== 'running' && A.ac.resume) {
      try { await A.ac.resume(); } catch (_) {}
    }
  });
}

function readAppVer() {
  const py = fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8');
  const m = py.match(/^APP_VER\s*=\s*(\d+)/m);
  if (!m) throw new Error('APP_VER not found in build.py');
  return parseInt(m[1], 10);
}

function safeStandaloneScript() {
  return "try { Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); } catch (_) {}";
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

module.exports = {
  resolvePlaywright,
  resolveWebkit,
  launch,
  engineName,
  IPHONE17_UA,
  IPHONE17_CTX,
  newMobileContext,
  startServer,
  unlockAudio,
  readAppVer,
  safeStandaloneScript,
  muteAudioScript,
  shotsDir,
  listSrcJs,
};
