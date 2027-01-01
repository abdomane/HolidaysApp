/* Zahrati : fonctionne hors connexion. Le cache d'une version est rempli à son installation, puis ne change plus : ses
   fichiers vont ensemble. Une publication arrive par un nouveau sw.js, qui remplit son propre cache ; tant que son
   installation n'a pas réussi, l'ancienne version reste entière. */
const CACHE = 'mes-vacances-v6';
const FILES = ['./', './index.html', './fonts.css', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

/* Images « à la demande » (dossier img/) : pas téléchargées à l'installation, gardées dans un cache à part la première
   fois qu'elles servent. Leur nom contient leur empreinte (elles ne changent jamais) : ce cache survit aux versions.
   La liste est écrite à la construction, avec des guillemets doubles (ce ne sont pas des fichiers du noyau). */
const IMG = 'mes-vacances-img';
const IMAGES = [];
const ADRESSES_IMG = new Set(IMAGES.map(f => new URL(f, self.location).href));

/* GitHub Pages autorise le navigateur à garder les fichiers 10 minutes : on les redemande toujours au serveur,
   sinon une nouvelle version peut se remplir avec d'anciens fichiers. */
self.addEventListener('install', e => {
  const neufs = FILES.map(f => new Request(f, {cache: 'no-cache'}));
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(neufs)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mes-vacances-') && k !== CACHE && k !== IMG).map(k => caches.delete(k))))
    /* le cache d'images garde les images encore utilisées, et jette celles des anciennes versions */
    .then(() => caches.open(IMG))
    .then(async c => { for (const r of await c.keys()) if (!ADRESSES_IMG.has(r.url)) await c.delete(r); })
    .then(() => self.clients.claim()));
});

/* Certains hébergeurs (Cloudflare) redirigent index.html vers ./ : gardée telle quelle, une réponse redirigée est
   refusée par le navigateur quand elle sert de page. On la rend sans la trace de la redirection. */
const servir = r => (r && r.redirected ? new Response(r.body, {status: r.status, headers: r.headers}) : r);

self.addEventListener('fetch', e => {
  const req = e.request;
  const {origin, pathname} = new URL(req.url);
  if (req.method !== 'GET' || origin !== location.origin) return;
  if (pathname.includes('/admin/')) return; // la page de l'administrateur : en ligne seulement, jamais gardée
  if (ADRESSES_IMG.has(req.url)) {
    e.respondWith((async () => {
      const c = await caches.open(IMG);
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r && r.ok) c.put(req, r.clone());
      return r;
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) return servir(hit);
    try { return await fetch(req, {cache: 'no-cache'}); }
    /* hors connexion, index.html remplace une page, jamais un script ou un autre fichier */
    catch { return (req.mode === 'navigate' && servir(await c.match('./index.html'))) || Response.error(); }
  })());
});
