const CACHE = 'abibyan-v88-464d650c76';
const VOICE_CACHE = 'abibyan-voice-3ff8f5ece0';
const CORE = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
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
  if (isHtml) {
    const req = new Request(r.url, { cache: 'no-cache' });
    if (u.searchParams.has('_t')) {
      e.respondWith(fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy).catch(() => {}));
        }
        return res;
      }).catch(() => caches.match('./index.html').then((c) => c || new Response('', { status: 503 }))));
      return;
    }
    e.respondWith(caches.open(CACHE).then((cache) => cache.match('./index.html').then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200) cache.put('./index.html', res.clone()).catch(() => {});
        return res;
      }).catch(() => null);
      if (cached) { e.waitUntil(net); return cached; }
      return net.then((res) => res || new Response('', { status: 503 }));
    })).catch(() => new Response('', { status: 503 })));
    return;
  }
  e.respondWith(caches.open(CACHE).then((cache) => cache.match(r, { ignoreSearch: true }).then((cached) => {
    const net = fetch(r).then((res) => {
      if (res && res.status === 200) cache.put(r, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return net.then((res) => res || new Response('', { status: 503 }));
  })).catch(() => new Response('', { status: 503 })));
});
