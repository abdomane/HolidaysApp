// La version d'essai (branche dev), publiée à une autre adresse que les tablettes : bandeau, non indexée, projet de test.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent} from '../support/app.js';

const ADRESSE_ESSAI = 'https://dev.exemple.pages.dev';
const PUBLIEE = 'https://abdomane.github.io';
const TYPES = {html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json'};
const dossier = new URL('../../dist-essai/', import.meta.url);
const jeu = (plus = {}) => famille([enfant('k1', 'Enfant A')], plus);

const fichier = async chemin => {
  const nom = chemin === '/' ? 'index.html' : chemin.slice(1);
  const type = TYPES[nom.split('.').at(-1)] ?? 'application/octet-stream';
  return {body: await readFile(new URL(nom, dossier)), contentType: type};
};

/* Sert la version d'essai construite sous une adresse donnée, et note ce qui part vers Supabase. */
async function visiter(page, adresse, donnees) {
  const versSupabase = [];
  await page.route('**/*.supabase.co/**', route => {
    versSupabase.push(new URL(route.request().url()).hostname);
    return route.fulfill({status: 400, json: {}});
  });
  await page.route(`${adresse}/**`, async route =>
    route.fulfill(await fichier(new URL(route.request().url()).pathname)),
  );
  if (donnees)
    await page.addInitScript(d => localStorage.setItem('mesVacances.v2', d), JSON.stringify(donnees));
  await page.goto(`${adresse}/`);
  return versSupabase;
}

test.describe('à son adresse', () => {
  test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}});

  test('le bandeau se voit, même au premier lancement, et la page n’est pas indexée', async ({page}) => {
    await visiter(page, ADRESSE_ESSAI);
    await expect(page.locator('#accueil')).toBeVisible();
    await expect(page.locator('#essai')).toHaveText('Version d’essai : données de test seulement');
    const devant = await page.locator('#essai').evaluate(el => {
      const r = el.getBoundingClientRect();
      el.style.pointerEvents = 'auto';
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    });
    expect(devant).toBe(true);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test('le suivi à distance s’essaie, et ne parle qu’au projet de test', async ({page}) => {
    const versSupabase = await visiter(page, ADRESSE_ESSAI);
    await page.click('[data-act="fa-ouvrir"]');
    await page.fill('#fa-form input[type="email"]', 'parent@example.test');
    await page.fill('#fa-form input[type="password"]', 'un-mot-de-passe-invente');
    await page.click('#fa-form button[type="submit"]');
    await expect.poll(() => versSupabase.length).toBeGreaterThan(0);
    expect(new Set(versSupabase)).toEqual(new Set(['blsocgfhkxlgkjtrpirz.supabase.co']));
  });

  test('en arabe, le bandeau est traduit et rien ne dépasse', async ({page}) => {
    await visiter(page, ADRESSE_ESSAI, jeu({lang: 'ar'}));
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#essai')).toHaveText('نسخة تجريبية: بيانات اختبار فقط');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  });

  test('servie par erreur à l’adresse des tablettes, elle n’ouvre pas le suivi', async ({page}) => {
    const versSupabase = await visiter(page, PUBLIEE, jeu());
    await espaceParent(page);
    await expect(page.locator('#c-kids')).toBeVisible();
    await expect(page.locator('#c-suivi')).toHaveCount(0);
    expect(versSupabase).toEqual([]);
  });
});

test('la version publiée n’a ni bandeau ni blocage de l’indexation', async ({page}) => {
  await page.goto('/index.html');
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#essai')).toBeHidden();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('un fichier absent donne une vraie erreur sur la version d’essai, sans page gardée hors connexion', async ({
  request,
}) => {
  const page = String((await fichier('/404.html')).body);
  expect(page).toContain('Page absente');
  expect(page).toContain('الصفحة غير موجودة');
  expect(String((await fichier('/sw.js')).body)).not.toContain('404.html');
  expect((await request.get('/404.html')).status()).toBe(404); // rien de plus sur les tablettes
});

/* Cloudflare Pages redirige /index.html vers /. Le pire cas : l'accueil rendu pour toute adresse inconnue. */
test('hors connexion, la version d’essai s’ouvre malgré les redirections de Cloudflare', async ({
  page,
  context,
}) => {
  const serveur = createServer(async (requete, reponse) => {
    const {pathname} = new URL(requete.url, 'http://local');
    if (pathname === '/index.html') return reponse.writeHead(308, {Location: '/'}).end();
    const {body, contentType} = await fichier(pathname).catch(() => fichier('/'));
    reponse.writeHead(200, {'Content-Type': contentType}).end(body);
  });
  await new Promise(pret => serveur.listen(0, '127.0.0.1', pret));
  const adresse = `http://127.0.0.1:${serveur.address().port}`;
  try {
    await page.goto(`${adresse}/`);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    await context.setOffline(true);
    for (const chemin of ['/', '/index.html', '/inconnue']) {
      await page.goto(adresse + chemin);
      await expect(page.locator('#accueil'), chemin).toBeVisible();
    }
  } finally {
    serveur.closeAllConnections();
    serveur.close();
  }
});
