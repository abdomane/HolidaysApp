// Après une publication, la nouvelle version ne doit pas être reconstruite avec d'anciens fichiers
// encore gardés par le navigateur (GitHub Pages autorise 10 minutes).
import {expect, test} from '@playwright/test';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ecrireServiceWorker} from '../../scripts/service-worker.mjs';

const types = {
  '/index.html': 'text/html; charset=utf-8',
  '/': 'text/html; charset=utf-8',
  '/sw.js': 'text/javascript',
};

function publier(dossier, version) {
  writeFileSync(join(dossier, 'index.html'), `<!doctype html><title>${version}</title>`);
  ecrireServiceWorker(dossier, 'src/sw.js');
}

test('la nouvelle version est installée avec des fichiers neufs', async ({page}) => {
  const dossier = mkdtempSync(join(tmpdir(), 'mv-'));
  publier(dossier, 'ancienne');
  const serveur = createServer((req, res) => {
    const chemin = new URL(req.url, 'http://x').pathname;
    if (!types[chemin]) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type': types[chemin], 'Cache-Control': 'max-age=600'});
    res.end(readFileSync(join(dossier, chemin === '/' ? 'index.html' : chemin)));
  });
  await new Promise(pret => serveur.listen(0, '127.0.0.1', pret));
  try {
    await page.goto(`http://127.0.0.1:${serveur.address().port}/index.html`);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect(page).toHaveTitle('ancienne');

    publier(dossier, 'nouvelle');
    await page.evaluate(async () => {
      const remplace = new Promise(fait =>
        navigator.serviceWorker.addEventListener('controllerchange', fait),
      );
      await (await navigator.serviceWorker.getRegistration()).update();
      await remplace;
    });
    // Une seule réouverture suffit.
    await page.reload();
    await expect(page).toHaveTitle('nouvelle');
    await page.reload();
    await expect(page).toHaveTitle('nouvelle');
  } finally {
    serveur.closeAllConnections();
    serveur.close();
    rmSync(dossier, {recursive: true, force: true});
  }
});
