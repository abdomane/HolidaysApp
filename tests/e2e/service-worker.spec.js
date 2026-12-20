import {expect, test} from '@playwright/test';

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
  await expect(page.locator('#ob')).toBeVisible();
  const manquants = await page.evaluate(async () => {
    const liste = [...(await (await fetch('sw.js')).text()).matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
    const etats = await Promise.all(liste.map(async f => ((await caches.match(f)) ? null : f)));
    return etats.filter(Boolean);
  });
  expect(manquants).toEqual([]);
});
