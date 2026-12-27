// Offline copy of the guide. Change the number whenever any file changes, so installed phones pick up the update.
const CACHE = 'kovil-v1.15.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'data/temples.json', 'data/map.json', 'data/chidambaram.json', 'data/govindaraja.json', 'data/thillai-kali.json',
  'data/ilamaiyakkinar.json', 'data/anantheeswaran.json', 'data/thirunaraiyur.json', 'data/melakadambur.json',
  'data/srimushnam.json', 'data/vadalur.json', 'data/sirkazhi.json', 'data/vaitheeswaran.json',
  'data/thiruppunkur.json', 'data/thiruvenkadu.json', 'data/keezhaperumpallam.json', 'data/thirukkadaiyur.json',
  'data/thirunallar.json', 'data/gangaikonda.json', 'data/suriyanar.json', 'data/kanjanur.json',
  'data/thirunageswaram.json', 'data/kumbeswarar.json', 'data/sarangapani.json', 'data/darasuram.json',
  'data/swamimalai.json', 'data/alangudi.json', 'data/thingalur.json', 'data/thanjavur.json', 'data/thiruvarur.json',
  'data/srirangam.json', 'data/thiruvanaikaval.json', 'data/samayapuram.json', 'data/ekambareswarar.json',
  'data/kamakshi.json', 'data/varadharaja.json', 'data/mahabalipuram.json', 'data/kapaleeshwarar.json',
  'data/parthasarathy.json', 'data/thiruvalangadu.json', 'data/tiruttani.json', 'data/srikalahasti.json',
  'data/tiruvannamalai.json', 'data/madurai.json', 'data/thiruparankundram.json', 'data/azhagar.json',
  'data/pazhamudircholai.json', 'data/palani.json', 'data/pillaiyarpatti.json', 'data/srivilliputhur.json',
  'data/avudaiyarkoil.json', 'data/kudumiyanmalai.json', 'data/rameswaram.json', 'data/uthirakosamangai.json',
  'data/thirupullani.json', 'data/devipattinam.json', 'data/kothandaramar.json', 'data/chidambaram-plan.json',
  'data/srimushnam-plan.json', 'data/vadalur-plan.json', 'data/sirkazhi-plan.json', 'data/vaitheeswaran-plan.json',
  'data/thiruvenkadu-plan.json', 'data/thirukkadaiyur-plan.json', 'data/thirunallar-plan.json',
  'data/gangaikonda-plan.json', 'data/suriyanar-plan.json', 'data/thirunageswaram-plan.json',
  'data/kumbeswarar-plan.json', 'data/darasuram-plan.json', 'data/swamimalai-plan.json', 'data/alangudi-plan.json',
  'data/thanjavur-plan.json', 'data/thiruvarur-plan.json', 'data/srirangam-plan.json',
  'data/thiruvanaikaval-plan.json', 'data/samayapuram-plan.json', 'data/ekambareswarar-plan.json',
  'data/varadharaja-plan.json', 'data/mahabalipuram-plan.json', 'data/kapaleeshwarar-plan.json',
  'data/parthasarathy-plan.json', 'data/thiruvalangadu-plan.json', 'data/tiruttani-plan.json',
  'data/srikalahasti-plan.json', 'data/tiruvannamalai-plan.json', 'data/madurai-plan.json',
  'data/thiruparankundram-plan.json', 'data/azhagar-plan.json', 'data/pazhamudircholai-plan.json',
  'data/palani-plan.json', 'data/pillaiyarpatti-plan.json', 'data/srivilliputhur-plan.json',
  'data/avudaiyarkoil-plan.json', 'data/kudumiyanmalai-plan.json', 'data/rameswaram-plan.json',
  'data/uthirakosamangai-plan.json', 'data/thirupullani-plan.json', 'data/devipattinam-plan.json',
  'data/kothandaramar-plan.json',
  'fonts/anek-tamil-la.woff2', 'fonts/anek-tamil-ta.woff2', 'fonts/tiro-tamil-la.woff2', 'fonts/tiro-tamil-ta.woff2',
  'photos/nataraja.webp', 'photos/g-tank.webp', 'photos/g-night.webp', 'photos/g-roof.webp', 'photos/g-dancers.webp',
  'photos/g-mangrove.webp', 'photos/g-north.webp', 'photos/g-morning.webp', 'photos/g-elephant.webp',
  'photos/sambandar.jpg',
  'photos/s/chidambaram.webp', 'photos/s/thillai-kali.webp', 'photos/s/thirunaraiyur.webp',
  'photos/s/melakadambur.webp', 'photos/s/srimushnam.webp', 'photos/s/vadalur.webp', 'photos/s/sirkazhi.webp',
  'photos/s/vaitheeswaran.webp', 'photos/s/thiruppunkur.webp', 'photos/s/thiruvenkadu.webp',
  'photos/s/keezhaperumpallam.webp', 'photos/s/thirukkadaiyur.webp', 'photos/s/thirunallar.webp',
  'photos/s/gangaikonda.webp', 'photos/s/suriyanar.webp', 'photos/s/kanjanur.webp', 'photos/s/thirunageswaram.webp',
  'photos/s/kumbeswarar.webp', 'photos/s/sarangapani.webp', 'photos/s/darasuram.webp', 'photos/s/swamimalai.webp',
  'photos/s/alangudi.webp', 'photos/s/thingalur.webp', 'photos/s/thanjavur.webp', 'photos/s/thiruvarur.webp',
  'photos/s/srirangam.webp', 'photos/s/thiruvanaikaval.webp', 'photos/s/samayapuram.webp',
  'photos/s/ekambareswarar.webp', 'photos/s/kamakshi.webp', 'photos/s/varadharaja.webp', 'photos/s/mahabalipuram.webp',
  'photos/s/kapaleeshwarar.webp', 'photos/s/parthasarathy.webp', 'photos/s/tiruttani.webp',
  'photos/s/srikalahasti.webp', 'photos/s/tiruvannamalai.webp', 'photos/s/madurai.webp',
  'photos/s/thiruparankundram.webp', 'photos/s/azhagar.webp', 'photos/s/pazhamudircholai.webp', 'photos/s/palani.webp',
  'photos/s/pillaiyarpatti.webp', 'photos/s/srivilliputhur.webp', 'photos/s/avudaiyarkoil.webp',
  'photos/s/rameswaram.webp', 'photos/s/uthirakosamangai.webp', 'photos/s/nellaiappar.webp',
  'photos/s/courtallam.webp', 'photos/s/tiruchendur.webp', 'photos/s/suchindram.webp', 'photos/s/kanyakumari.webp',
  'photos/s/perur.webp'];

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
