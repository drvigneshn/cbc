// Offline copy of the guide. Change the number whenever any file changes, so installed phones pick up the update.
const CACHE = 'kovil-v1.0.0';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'data/temples.json', 'data/map.json', 'data/chidambaram.json', 'data/chidambaram-plan.json',
  'photos/nataraja.webp', 'photos/sambandar.jpg',
  'fonts/anek-tamil-ta.woff2', 'fonts/anek-tamil-la.woff2', 'fonts/tiro-tamil-ta.woff2', 'fonts/tiro-tamil-la.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Only ever delete this app's own old caches.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('kovil-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Network first, so timings are fresh when online; the saved copy when there is no signal.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })
    .then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
