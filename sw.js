/* Boodschappenlijst — service worker: zorgt dat de app opent zonder internet.
   De lijsten zelf komen altijd via api.php en worden in de app bewaard. */
const CACHE = 'boodschappenlijst-v52';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png?v=2',
  './icons/icon-512.png?v=2',
  './icons/apple-touch-icon.png?v=2'
];

self.addEventListener('install', e => {
  // cache:'reload' = echt bij GitHub ophalen, niet een oude kopie uit de browser
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/api.php')) return;

  // Eerst het netwerk (altijd de nieuwste versie), anders de bewaarde kopie.
  e.respondWith(
    // Altijd bij GitHub controleren of er een nieuwere versie is. Een pagina-aanvraag ("navigate") mag je niet
    // met extra opties kopiëren, daarom vragen we dan het adres zelf op.
    (req.mode === 'navigate' ? fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}) : fetch(req, {cache: 'no-cache'}))
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
