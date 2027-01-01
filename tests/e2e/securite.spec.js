// La politique de sécurité du contenu (scripts/entetes.mjs) : ce qu'elle refuse, et que chaque site ne joint que sa base.
import {mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fichierEntetes, lireEntetes} from '../../scripts/entetes.mjs';
import {ecrireServiceWorker} from '../../scripts/service-worker.mjs';
import {PROJETS} from '../../src/sync/supabase/projets.js';
import {enfant, famille} from '../fixtures/jeux.js';
import {fichierPublie} from '../support/publie.js';
import {espaceParent, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const SITES = [
  ['dist-test', PROJETS.production, PROJETS.test], // main : les tablettes
  ['dist-essai', PROJETS.test, PROJETS.production], // dev : la version d'essai
];

for (const [dossier, sienne, autre] of SITES)
  test(`${dossier} : la politique publiée ne joint que sa base`, () => {
    const entetes = lireEntetes(dossier);
    const csp = entetes['Content-Security-Policy'];
    expect(entetes['X-Frame-Options']).toBe('DENY');
    for (const regle of ["script-src 'self';", "object-src 'none';", "base-uri 'self';"])
      expect(csp).toContain(regle);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp.match(/https:\/\/[^\s;]+/g)).toEqual([sienne.url, 'https://api.mymemory.translated.net']);
    expect(csp).not.toContain(autre.url);
  });

test('la liste des en-têtes n’est pas gardée par le service worker, et la changer change le cache', () => {
  for (const [dossier] of SITES) expect(readFileSync(`${dossier}/sw.js`, 'utf8')).not.toContain('_headers');
  const dossier = mkdtempSync(join(tmpdir(), 'mv-csp-'));
  try {
    writeFileSync(join(dossier, 'index.html'), '<!doctype html>');
    const cache = politique => {
      writeFileSync(join(dossier, '_headers'), politique);
      ecrireServiceWorker(dossier, 'src/sw.js');
      return readFileSync(join(dossier, 'sw.js'), 'utf8').match(/const CACHE = '([^']+)'/)[1];
    };
    expect(cache('/*\n  X-Frame-Options: DENY\n')).not.toBe(cache('/*\n  X-Frame-Options: SAMEORIGIN\n'));
  } finally {
    rmSync(dossier, {recursive: true, force: true});
  }
});

test('tous les tests du navigateur échouent au premier refus de la politique', () => {
  for (const dossier of ['tests/e2e', 'tests/caracterisation'])
    for (const nom of readdirSync(dossier).filter(n => n.endsWith('.spec.js')))
      expect(
        readFileSync(join(dossier, nom), 'utf8'),
        `${nom} : prendre test de support/test.js`,
      ).not.toMatch(/from '@playwright\/test'/);
});

/* Ce qu'une injection écrirait dans la page : un script, un gestionnaire d'événement, du texte évalué. */
const injecter = page =>
  page.evaluate(async () => {
    window.pris = [];
    const script = document.createElement('script');
    script.textContent = 'window.pris.push("script")';
    document.body.append(script);
    const boite = document.createElement('div');
    boite.innerHTML = '<img src="absente.png" onerror="window.pris.push(\'onerror\')">';
    document.body.append(boite);
    setTimeout('window.pris.push("eval")');
    await new Promise(fait => boite.firstChild.addEventListener('error', () => setTimeout(fait, 50)));
    return window.pris;
  });

test.describe('refus voulus', () => {
  test.use({refusAttendus: true});

  test('un script et un gestionnaire injectés ne s’exécutent pas', async ({page, refusCSP}) => {
    await ouvrir(page, famille([enfant('k1', 'Enfant A')]));
    expect(await injecter(page)).toEqual([]);
    await expect.poll(() => refusCSP.join('\n')).toMatch(/script-src-elem[\s\S]*script-src-attr/);
  });

  test('hors connexion, la page gardée par le service worker reste protégée', async ({page, context}) => {
    await page.goto('/index.html');
    /* l'application ne l'inscrit elle-même qu'en https */
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    });
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#accueil')).toBeVisible();
    expect(await injecter(page)).toEqual([]);
  });

  /* Comme Cloudflare : les en-têtes du moment à chaque réponse, et rien n'est gardé sans être redemandé. */
  test('une tablette installée avant la politique la reçoit à la version suivante', async ({
    page,
    context,
  }) => {
    const dossier = mkdtempSync(join(tmpdir(), 'mv-csp-'));
    const publier = (version, entetes) => {
      writeFileSync(join(dossier, 'index.html'), `<!doctype html><title>${version}</title><body>`);
      if (entetes) writeFileSync(join(dossier, '_headers'), entetes);
      ecrireServiceWorker(dossier, 'src/sw.js');
    };
    const serveur = createServer((requete, reponse) => {
      const chemin = new URL(requete.url, 'http://local').pathname;
      const nom = {'/': 'index.html', '/index.html': 'index.html', '/sw.js': 'sw.js'}[chemin];
      if (!nom) return reponse.writeHead(404).end();
      reponse.writeHead(200, {
        ...lireEntetes(dossier),
        'Content-Type': nom === 'sw.js' ? 'text/javascript' : 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      });
      reponse.end(readFileSync(join(dossier, nom)));
    });
    try {
      publier('ancienne');
      await new Promise(pret => serveur.listen(0, '127.0.0.1', pret));
      await page.goto(`http://127.0.0.1:${serveur.address().port}/`);
      await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
      });
      await page.reload();
      expect(await injecter(page)).toContain('script'); // avant : rien n'arrête un script injecté

      publier('nouvelle', fichierEntetes('test'));
      await page.evaluate(async () => {
        const remplace = new Promise(fait => (navigator.serviceWorker.oncontrollerchange = fait));
        await (await navigator.serviceWorker.getRegistration()).update();
        await remplace;
      });
      await expect(page).toHaveTitle('ancienne'); // la page ouverte reste telle quelle
      await page.reload();
      await expect(page).toHaveTitle('nouvelle');
      expect(await injecter(page)).toEqual([]);

      await context.setOffline(true);
      await page.reload();
      await expect(page).toHaveTitle('nouvelle');
      expect(await injecter(page)).toEqual([]);
    } finally {
      serveur.closeAllConnections();
      serveur.close();
      rmSync(dossier, {recursive: true, force: true});
    }
  });

  test('une adresse non prévue est injoignable, même l’autre base', async ({page, refusCSP}) => {
    await page.route('https://zahrati.app/**', async route =>
      route.fulfill(await fichierPublie('dist-test', route.request().url())),
    );
    await page.route('https://*.supabase.co/**', route => route.fulfill({status: 200, body: ''}));
    await page.goto('https://zahrati.app/');
    const joindre = adresse =>
      page.evaluate(
        a =>
          fetch(a, {mode: 'no-cors'}).then(
            () => true,
            () => false,
          ),
        adresse,
      );
    expect(await joindre(`${PROJETS.production.url}/rest/v1/`)).toBe(true);
    expect(await joindre(`${PROJETS.test.url}/rest/v1/`)).toBe(false);
    expect(await joindre('https://exemple.invalid/vol')).toBe(false);
    await expect.poll(() => refusCSP.length).toBe(2);
  });
});

/* Le fichier est fabriqué dans la page (adresse blob:) : la politique ne doit pas l'empêcher. */
test('la sauvegarde se télécharge toujours', async ({page}) => {
  await ouvrir(page, famille([enfant('k1', 'Enfant A')]));
  await espaceParent(page, 'reglages');
  const telechargement = page.waitForEvent('download');
  await page.click('[data-act="bk-dl"]');
  const fichier = readFileSync(await (await telechargement).path(), 'utf8');
  expect(fichier).toContain('Enfant A');
});

test('la page ne s’affiche pas dans le cadre d’un autre site', async ({page}) => {
  await page.route('https://zahrati.app/**', async route =>
    route.fulfill(await fichierPublie('dist-test', route.request().url())),
  );
  await page.route('https://autre.example/', route =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><iframe src="https://zahrati.app/" style="width:390px;height:800px"></iframe>',
    }),
  );
  await page.goto('https://autre.example/', {waitUntil: 'load'});
  await expect(page.locator('iframe')).toBeVisible();
  await expect(page.frameLocator('iframe').locator('#accueil')).toHaveCount(0);
});
