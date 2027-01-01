// Après une publication, la nouvelle version ne doit pas être reconstruite avec d'anciens fichiers
// encore gardés par le navigateur (GitHub Pages autorise 10 minutes).
// Et l'ancienne version doit rester entière tant que la nouvelle n'est pas installée.
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {extname, join} from 'node:path';
import {ecrireServiceWorker} from '../../scripts/service-worker.mjs';
import {expect, test} from '../support/test.js';

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png'};

/* Comme une vraie publication : la page, son script au nom propre à la version, et une icône du noyau. */
function publier(dossier, version) {
  rmSync(join(dossier, 'assets'), {recursive: true, force: true});
  mkdirSync(join(dossier, 'assets'));
  writeFileSync(join(dossier, `assets/app-${version}.js`), `document.body.dataset.demarre = '${version}';`);
  writeFileSync(
    join(dossier, 'index.html'),
    `<!doctype html><title>${version}</title><body>` +
      `<script type="module" src="./assets/app-${version}.js"></script>`,
  );
  writeFileSync(join(dossier, 'icon-192.png'), 'icône');
  ecrireServiceWorker(dossier, 'src/sw.js');
}

/* Le site publié à la version « ancienne », servi et installé. `etat` coupe la connexion : sur un seul fichier
   (`coupe`), ou sur tout (`horsLigne`). */
async function installer(page) {
  const dossier = mkdtempSync(join(tmpdir(), 'mv-'));
  publier(dossier, 'ancienne');
  const etat = {coupe: null, horsLigne: false, coupures: 0};
  const serveur = createServer((req, res) => {
    const chemin = new URL(req.url, 'http://x').pathname;
    if (etat.horsLigne || chemin === etat.coupe) {
      if (chemin === etat.coupe) etat.coupures++;
      return req.socket.destroy();
    }
    const fichier = join(dossier, chemin === '/' ? 'index.html' : chemin);
    if (!existsSync(fichier)) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type': TYPES[extname(fichier)], 'Cache-Control': 'max-age=600'});
    res.end(readFileSync(fichier));
  });
  await new Promise(pret => serveur.listen(0, '127.0.0.1', pret));
  await page.goto(`http://127.0.0.1:${serveur.address().port}/`);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await demarree(page, 'ancienne');
  return {
    dossier,
    etat,
    fermer() {
      serveur.closeAllConnections();
      serveur.close();
      rmSync(dossier, {recursive: true, force: true});
    },
  };
}

/* Le titre ne suffit pas : le script de la page doit s'être exécuté. */
async function demarree(page, version) {
  await expect(page).toHaveTitle(version);
  await expect(page.locator('body')).toHaveAttribute('data-demarre', version);
}

const chercherUneMiseAJour = page =>
  page.evaluate(async () => {
    const remplace = new Promise(fait => navigator.serviceWorker.addEventListener('controllerchange', fait));
    await (await navigator.serviceWorker.getRegistration()).update();
    await remplace;
  });

test('la nouvelle version est installée avec des fichiers neufs', async ({page}) => {
  const site = await installer(page);
  try {
    publier(site.dossier, 'nouvelle');
    await chercherUneMiseAJour(page);
    // Une seule réouverture suffit.
    await page.reload();
    await demarree(page, 'nouvelle');
    await page.reload();
    await demarree(page, 'nouvelle');
  } finally {
    site.fermer();
  }
});

test('mise à jour coupée : l’ancienne version s’ouvre entière sans connexion', async ({page, context}) => {
  const site = await installer(page);
  try {
    publier(site.dossier, 'nouvelle');
    site.etat.coupe = '/icon-192.png';
    await page.reload();
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration()).update().catch(() => {});
    });
    // l'installation a bien été tentée, coupée, puis abandonnée
    await expect.poll(() => site.etat.coupures).toBeGreaterThan(0);
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const r = await navigator.serviceWorker.getRegistration();
          return !r.installing && !r.waiting;
        }),
      )
      .toBe(true);
    await page.waitForTimeout(500); // le temps des rangements en arrière-plan

    site.etat.horsLigne = true;
    await context.setOffline(true);
    await page.reload();
    await demarree(page, 'ancienne');

    // la connexion revient : la mise à jour se termine, puis tient sans connexion
    site.etat.horsLigne = false;
    site.etat.coupe = null;
    await context.setOffline(false);
    await chercherUneMiseAJour(page);
    site.etat.horsLigne = true;
    await context.setOffline(true);
    await page.reload();
    await demarree(page, 'nouvelle');
  } finally {
    site.fermer();
  }
});
