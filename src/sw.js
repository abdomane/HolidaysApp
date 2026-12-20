/* Mes vacances : fonctionne hors connexion. Le cache se met à jour en arrière-plan. */
const CACHE = 'mes-vacances-v6';
const FILES = ['./', './index.html', './fonts.css', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

/* GitHub Pages autorise le navigateur à garder les fichiers 10 minutes : on les redemande toujours au serveur,
   sinon une nouvelle version peut se remplir avec d'anciens fichiers. */
self.addEventListener('install', e => {
  const neufs = FILES.map(f => new Request(f, {cache: 'no-cache'}));
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(neufs)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mes-vacances-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; }
    catch (err) { return (await c.match('./index.html')) || Response.error(); }
  })());
});
