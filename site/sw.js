const CACHE = 'abibyan-v85-03e980ca1a';
const VOICE_CACHE = 'abibyan-voice-3ff8f5ece0';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/test.html') || u.pathname.endsWith('/fresh.html')) return;
  if (u.pathname.endsWith('/voice1.txt') || u.pathname.endsWith('/voice2.txt')) {
    e.respondWith(
      caches.open(VOICE_CACHE).then((vc) => vc.match(r, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(r).then((res) => {
          if (res && res.status === 200) { const copy = res.clone(); vc.put(r, copy).catch(() => {}); }
          return res;
        });
      })).catch(() => new Response('', { status: 503 }))
    );
    return;
  }
  const isHtml = r.mode === 'navigate' || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/') || !!(r.headers.get('accept') && r.headers.get('accept').includes('text/html'));
  const req = isHtml ? new Request(r.url, { cache: 'no-cache' }) : r;
  e.respondWith(fetch(req).then((res) => {
    if (res && res.status === 200) {
      const copy = res.clone();
      const copyIdx = isHtml ? res.clone() : null;
      caches.open(CACHE).then((c) => {
        c.put(r, copy).catch(() => {});
        if (copyIdx) c.put('./index.html', copyIdx).catch(() => {});
      });
    }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then((c) => c || (isHtml ? caches.match('./index.html') : null) || new Response('', { status: 503 }))));
});
