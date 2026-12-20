import {expect, test} from '@playwright/test';

test('F-05 : la mise à jour ne supprime que les anciens caches de l’application', async ({page}) => {
  await page.goto('/LISEZMOI.txt');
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
