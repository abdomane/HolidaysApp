import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {onglet, ouvrir} from '../support/app.js';

test('F-05 : la mise à jour ne supprime que les anciens caches de l’application', async ({page}) => {
  await page.goto('/index.html');
  const restants = await page.evaluate(async () => {
    await caches.open('autre-site-v1');
    await caches.open('mes-vacances-v1');
    const enregistrement = await navigator.serviceWorker.register('/sw.js');
    const worker = enregistrement.installing ?? enregistrement.waiting ?? enregistrement.active;
    await new Promise(fini => {
      if (worker.state === 'activated') return fini();
      worker.addEventListener('statechange', () => worker.state === 'activated' && fini());
    });
    return caches.keys();
  });
  expect(restants).toContain('autre-site-v1');
  expect(restants).not.toContain('mes-vacances-v1');
});

test('après une première visite, l’application démarre sans connexion', async ({page, context}) => {
  await page.goto('/index.html');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
  });
  const {pathname} = new URL(page.url());
  await context.setOffline(true);
  await page.goto(pathname);
  await expect(page.locator('#accueil')).toBeVisible();
  const manquants = await page.evaluate(async () => {
    const liste = [...(await (await fetch('sw.js')).text()).matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
    const etats = await Promise.all(liste.map(async f => ((await caches.match(f)) ? null : f)));
    return etats.filter(Boolean);
  });
  expect(manquants).toEqual([]);
});

const unEnfantAvecCadeau = () => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  k.rw = {list: [{id: 'r1', t: 'Un cadeau', c: 5, ic: 'gift'}], req: [], got: []};
  return famille([k]);
};
const enregistrer = page =>
  page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
  });

test('le cache d’images garde les images encore utilisées et jette celles des anciennes versions', async ({
  page,
}) => {
  await page.goto('/index.html');
  const {images, gardees, restants} = await page.evaluate(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    const sw = await (await fetch('/sw.js')).text();
    const images = [...sw.matchAll(/"\.\/(img\/[^"]+)"/g)].map(m => '/' + m[1]);
    const c = await caches.open('mes-vacances-img');
    await c.put(images[0], new Response('courante'));
    await c.put('/img/obsolete-AAAAAAAA.webp', new Response('ancienne'));
    await caches.open('mes-vacances-v1');
    const enregistrement = await navigator.serviceWorker.register('/sw.js');
    const worker = enregistrement.installing ?? enregistrement.waiting ?? enregistrement.active;
    await new Promise(fini => {
      if (worker.state === 'activated') return fini();
      worker.addEventListener('statechange', () => worker.state === 'activated' && fini());
    });
    return {
      images,
      gardees: (await c.keys()).map(r => new URL(r.url).pathname),
      restants: await caches.keys(),
    };
  });
  expect(images.length).toBeGreaterThan(0);
  // l'image encore utilisée reste, l'ancienne part, et le cache d'images lui-même survit à l'activation
  expect(gardees).toContain(images[0]);
  expect(gardees).not.toContain('/img/obsolete-AAAAAAAA.webp');
  expect(restants).toContain('mes-vacances-img');
  expect(restants).not.toContain('mes-vacances-v1');
});

test('une image à la demande, vue une fois, reste affichée sans connexion', async ({page, context}) => {
  const erreurs = await ouvrir(page, unEnfantAvecCadeau());
  await enregistrer(page);
  await onglet(page, 'tresor');
  await page.click('#tr-o2');
  const image = page.locator('#tr-rw .rwi img');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  // l'image est entrée dans le cache d'images, et pas dans le noyau
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('mes-vacances-img')).keys()).length))
    .toBeGreaterThan(0);
  await context.setOffline(true);
  await page.reload();
  const hors = page.locator('#tr-rw .rwi img');
  await expect(hors).toBeVisible();
  await expect.poll(() => hors.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  expect(erreurs).toEqual([]);
});

/* Les images du cache, et celles que l'application demande. */
const gardees = page =>
  page.evaluate(async () =>
    (await (await caches.open('mes-vacances-img')).keys()).map(r => new URL(r.url).pathname).sort(),
  );
const attendues = async page =>
  [...(await (await page.request.get('/sw.js')).text()).matchAll(/"\.\/(img\/[^"]+)"/g)]
    .map(m => '/' + m[1])
    .sort();

test('au premier lancement, toutes les images sont gardées et s’affichent sans connexion', async ({
  page,
  context,
}) => {
  const erreurs = await ouvrir(page, unEnfantAvecCadeau());
  await enregistrer(page);
  const toutes = await attendues(page);
  expect(toutes.length).toBeGreaterThanOrEqual(15);
  await expect.poll(() => gardees(page)).toEqual(toutes);
  await context.setOffline(true);
  await page.reload();
  await onglet(page, 'jardin'); // jamais ouvert en ligne
  const pousse = page.locator('#garden .gd.fut img').first();
  await expect.poll(() => pousse.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(page.locator('#v-jardin svg.repli')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('coupure au milieu : les images manquées arrivent au lancement suivant', async ({page, context}) => {
  let coupure = true,
    n = 0;
  await context.route('**/img/**', route => (coupure && ++n > 5 ? route.abort() : route.continue()));
  await ouvrir(page, unEnfantAvecCadeau());
  await enregistrer(page);
  const toutes = await attendues(page);
  await expect.poll(() => n).toBeGreaterThanOrEqual(toutes.length);
  expect((await gardees(page)).length).toBeLessThan(toutes.length);
  coupure = false;
  await page.reload();
  await expect.poll(() => gardees(page)).toEqual(toutes);
});

test('avec l’économiseur de données, seules les images vues sont gardées', async ({page}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, 'connection', {get: () => ({saveData: true})}),
  );
  await ouvrir(page, unEnfantAvecCadeau());
  await enregistrer(page);
  await page.waitForTimeout(1500);
  expect((await gardees(page)).length).toBeLessThan((await attendues(page)).length);
});

test('une image à la demande jamais vue et hors connexion est remplacée par son émoji', async ({page}) => {
  await page.route('**/img/**', route => route.abort());
  await ouvrir(page, unEnfantAvecCadeau());
  await onglet(page, 'tresor');
  await page.click('#tr-o2');
  await expect(page.locator('#tr-rw .rwi svg.repli text')).toHaveText('🎁');
  await expect(page.locator('#tr-rw .rwi img')).toHaveCount(0);
});
