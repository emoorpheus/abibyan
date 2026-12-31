const CACHE = 'abibyan-v149-5bebeae1d9';
const VOICE_CACHE = 'abibyan-voice-253b67f153-2e2612a800';
const PRIO_VOICE_URL = './voice_prio.js?v=v36_2e2612a800';
const CORE = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const cleanHtml = (res) => (res && res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res);
const offlinePage = () => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#1d1622;color:#fff4e2;font-family:sans-serif;text-align:center;padding:40px"><h3>Нет связи</h3><p>Проверь интернет и нажми «Обновить».</p><button onclick="location.reload()" style="padding:10px 18px;font-weight:700">Обновить</button></body>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(CORE)),
    caches.open(VOICE_CACHE).then((vc) => vc.match(PRIO_VOICE_URL).then((hit) => hit || vc.add(PRIO_VOICE_URL))).catch(() => {})
  ]));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/test.html') || u.pathname.endsWith('/fresh.html')) return;
  if (u.pathname.endsWith('/voice1.txt') || u.pathname.endsWith('/voice_prio.js')) {
    e.respondWith(
      caches.open(VOICE_CACHE).then((vc) => vc.match(r).then((cached) => {
        if (cached) return cached;
        return fetch(r).then((res) => {
          if (res && res.status === 200 && !res.redirected) {
            const copy = res.clone();
            vc.keys().then((ks) => Promise.all(ks.filter((k) => new URL(k.url).pathname === u.pathname && k.url !== r.url).map((k) => vc.delete(k)))).then(() => vc.put(r, copy)).catch(() => {});
          }
          return res;
        }).catch(() => vc.match(r, { ignoreSearch: true }).then((c) => c || new Response('', { status: 503 })));
      })).catch(() => new Response('', { status: 503 }))
    );
    return;
  }
  const isHtml = r.mode === 'navigate' || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/') || !!(r.headers.get('accept') && r.headers.get('accept').includes('text/html'));
  if (isHtml) {
    const req = new Request(r.url, { cache: 'no-cache' });
    if (u.searchParams.has('_t')) {
      e.respondWith(fetch(req).then((res) => {
        const out = cleanHtml(res);
        if (out && out.status === 200 && !res.redirected) caches.open(CACHE).then((c) => c.put('./index.html', out.clone()).catch(() => {}));
        return out;
      }).catch(() => caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage())));
      return;
    }
    e.respondWith(caches.open(CACHE).then((cache) => cache.match('./index.html').then((cached) => {
      const net = fetch(req).then((res) => {
        const out = cleanHtml(res);
        if (out && out.status === 200 && !res.redirected) cache.put('./index.html', out.clone()).catch(() => {});
        return out;
      }).catch(() => null);
      if (cached) { e.waitUntil(net); return cleanHtml(cached); }
      return net.then((res) => res || caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage()));
    })).catch(() => caches.match('./index.html').then((c) => cleanHtml(c) || offlinePage())));
    return;
  }
  e.respondWith(caches.open(CACHE).then((cache) => cache.match(r, { ignoreSearch: true }).then((cached) => {
    const net = fetch(r).then((res) => {
      if (res && res.status === 200 && !res.redirected) cache.put(r, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return net.then((res) => res || caches.match(r, { ignoreSearch: true }).then((c) => c || new Response('', { status: 503 })));
  })).catch(() => new Response('', { status: 503 })));
});
