// L'administrateur change le décor de toutes les tablettes depuis sa page, sans publier de version.
import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';
import {AID, decor} from '../fixtures/decors.js';
import {AUJOURDHUI, enfant, famille} from '../fixtures/jeux.js';

const ADRESSE = 'https://dev.exemple.pages.dev';
const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const TYPES = {html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json'};
const ENTETES = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const dossier = new URL('../../dist-essai/', import.meta.url);

/* La version d'essai à son adresse, devant une fausse base : {lignes, admin, panne, version}. */
async function preparer(page, base, donnees) {
  const recues = [];
  await page.route(`${ADRESSE}/**`, async route => {
    const chemin = new URL(route.request().url()).pathname.slice(1);
    const nom = !chemin || chemin.endsWith('/') ? chemin + 'index.html' : chemin;
    const contentType = TYPES[nom.split('.').at(-1)] ?? 'application/octet-stream';
    await route.fulfill({body: await readFile(new URL(nom, dossier)), contentType});
  });
  await page.route(SERVEUR, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const url = new URL(q.url()),
      table = url.pathname.split('/').pop(),
      rendre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    recues.push({methode: q.method(), table, corps: q.postData(), session: q.headers().authorization});
    if (base.panne) return route.abort();
    if (table === 'token') {
      const ok = q.postDataJSON().password === 'un mot de passe d’essai';
      return ok ? rendre(200, {access_token: 'a', refresh_token: 'r', expires_in: 3600}) : rendre(400, {});
    }
    if (table === 'je_suis_administrateur') return rendre(200, base.admin !== false);
    if (table === 'decors_publies') {
      const empreinte = JSON.stringify(base.lignes).length + '-' + (base.version || 0);
      const connu = q.postDataJSON().p_connu === empreinte;
      return rendre(200, connu ? {empreinte} : {empreinte, decors: base.lignes});
    }
    if (table === 'decors' && q.method() === 'POST') {
      const d = q.postDataJSON();
      base.lignes = [...base.lignes.filter(x => x.id !== d.id), d];
      return route.fulfill({status: 201, headers: ENTETES});
    }
    if (table === 'decors' && q.method() === 'DELETE') {
      base.lignes = base.lignes.filter(x => 'eq.' + x.id !== url.searchParams.get('id'));
      return route.fulfill({status: 204, headers: ENTETES});
    }
    return table === 'decors' ? rendre(200, base.lignes) : rendre(204, null);
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  if (donnees)
    await page.addInitScript(d => localStorage.setItem('mesVacances.v2', d), JSON.stringify(donnees));
  return recues;
}
const jeu = plus => famille([enfant('k1', 'Enfant A')], plus);
const entrer = async page => {
  await page.goto(`${ADRESSE}/admin/`);
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
};
const dessin = {
  name: 'image.svg',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
};

test.use({serviceWorkers: 'block'});

test('une tablette non reliée reçoit le décor en ligne avec sa photo, puis le garde sans réseau', async ({
  page,
}) => {
  const base = {lignes: [AID]};
  const recues = await preparer(page, base, jeu());
  await page.goto(`${ADRESSE}/`);
  await expect(page.locator('#periode')).toContainText('Aïd moubarak');
  await expect(page.locator('#periode .photo')).toHaveAttribute('src', AID.photo);
  await expect(page.locator('html')).toHaveAttribute('data-periode', 'aid');
  expect(recues.map(r => [r.table, r.corps, r.session])).toEqual([
    ['decors_publies', '{"p_connu":""}', undefined],
  ]);
  base.panne = true;
  await page.reload();
  await expect(page.locator('#periode')).toContainText('Aïd moubarak');
});

test('sans base en ligne, le décor de l’application s’affiche', async ({page}) => {
  await preparer(page, {panne: true, lignes: []}, jeu());
  await page.goto(`${ADRESSE}/`);
  await expect(page.locator('#periode')).toContainText('Belle fin d’année');
});

test('en arabe, un texte piégé reste du texte et rien ne dépasse', async ({page}) => {
  const piege = decor({phrase_ar: 'عيد <img src=x onerror=alert(1)>', photo: AID.photo});
  await preparer(page, {lignes: [piege]}, jeu({lang: 'ar'}));
  await page.goto(`${ADRESSE}/`);
  await expect(page.locator('#periode b')).toHaveText(piege.phrase_ar);
  await expect(page.locator('#periode b img')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('l’administrateur ajoute un décor avec une photo, et la tablette le reçoit', async ({page, context}) => {
  const base = {lignes: []};
  await preparer(page, base);
  await entrer(page);
  await expect(page.locator('article')).toHaveCount(3);
  await expect(page.locator('.info').first()).toHaveText('En ce moment : Fin d’année');
  await page.click('[data-act="ajouter"]');
  await page.fill('#nom_fr', 'Aïd el-Fitr');
  await page.fill('#nom_ar', 'عيد الفطر');
  await page.fill('#phrase_fr', 'Aïd moubarak !');
  await page.fill('#phrase_ar', 'عيد مبارك!');
  await page.fill('#debut', '2026-12-24');
  await page.fill('#fin', '2026-12-20');
  await page.click('#fiche .plein');
  await expect(page.locator('#message')).toHaveText('Le dernier jour est avant le premier.');
  await page.fill('#fin', '2026-12-26');
  await page.fill('#couleur_haut', '#ffff00');
  await page.click('#fiche .plein');
  await expect(page.locator('#message')).toContainText('Couleur trop claire');
  await page.fill('#couleur_haut', '#0f7e60');
  await page.setInputFiles('#fichier', dessin);
  await expect(page.locator('#apercu img')).toBeVisible();
  await page.click('#fiche .plein');
  await expect(page.locator('#message')).toHaveText('Enregistré. Les tablettes le recevront bientôt.');
  await expect(page.locator('article')).toHaveCount(4);
  expect(base.lignes[0]).toMatchObject({id: 'aidelfitr', debut: '2026-12-24', chaque_annee: false});
  expect(base.lignes[0].photo).toMatch(/^data:image\/webp;base64,/);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]); // la session reste dans l'onglet

  const tablette = await context.newPage();
  await preparer(tablette, base, jeu());
  await tablette.goto(`${ADRESSE}/`);
  await expect(tablette.locator('#periode')).toContainText('Aïd moubarak');
  await expect(tablette.locator('#periode .photo')).toBeVisible();
});

test('il change les dates du Ramadan, puis remet le décor d’origine', async ({page}) => {
  const base = {lignes: []};
  await preparer(page, base);
  await entrer(page);
  await page.click('[data-act="modifier"][data-id="ramadan"]');
  await expect(page.locator('#debut')).toHaveValue('2027-02-08');
  await page.fill('#debut', '2027-02-09');
  await page.fill('#fin', '2027-03-10');
  await page.click('#fiche .plein');
  await expect(page.locator('article[data-id="ramadan"]')).toContainText('Du 9 février 2027 au 10 mars 2027');
  await expect(page.locator('article')).toHaveCount(3);
  await page.click('[data-act="modifier"][data-id="ramadan"]');
  await page.click('[data-act="effacer"]');
  expect(base.lignes).toHaveLength(1);
  await page.click('[data-act="effacer-ok"]');
  await expect(page.locator('article[data-id="ramadan"]')).toContainText('Du 8 février 2027');
  expect(base.lignes).toEqual([]);
});

test('mauvais mot de passe, compte sans droit, réseau coupé : un message clair, et la saisie reste', async ({
  page,
}) => {
  const base = {lignes: [], admin: false};
  await preparer(page, base);
  await entrer(page);
  await expect(page.locator('#message')).toHaveText('Ce compte n’est pas administrateur.');
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'faux');
  await page.click('#connexion button');
  await expect(page.locator('#message')).toHaveText('Adresse ou mot de passe incorrect.');
  base.admin = true;
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  await page.click('[data-act="modifier"][data-id="ete"]');
  await page.fill('#phrase_fr', 'Vive l’été !');
  base.panne = true;
  await page.click('#fiche .plein');
  await expect(page.locator('#message')).toHaveText('Pas de connexion à Internet. Rien n’a changé.');
  await expect(page.locator('#phrase_fr')).toHaveValue('Vive l’été !');
});

test('la page de l’administrateur se lit en arabe, et l’application ne la garde pas hors connexion', async ({
  page,
}) => {
  await preparer(page, {lignes: [AID]});
  await entrer(page);
  await expect(page.locator('[data-act="modifier"][data-id="aid"]')).toBeVisible();
  await page.click('#langue');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.click('[data-act="modifier"][data-id="aid"]');
  const visible = await page.locator('#fiche').innerText();
  expect(visible).not.toMatch(/[a-zàéèê]{3,}/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await readFile(new URL('sw.js', dossier), 'utf8')).not.toMatch(/'\.\/admin/);
});
