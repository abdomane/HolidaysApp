// L'administrateur lit les erreurs techniques de l'application : groupées, sans rien pouvoir changer.
import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';

const ADRESSE = 'https://dev.exemple.pages.dev';
const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const TYPES = {html: 'text/html', js: 'text/javascript', css: 'text/css'};
const ENTETES = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const dossier = new URL('../../dist-essai/', import.meta.url);
const erreur = plus => ({
  version: '72d3508',
  type: 'TypeError',
  endroit: '12:3456',
  ecrans: ['jardin', 'missions'],
  nombre: 31,
  premier: '2026-12-18',
  dernier: '2026-12-20',
  ...plus,
});
const suivi = plus => ({
  plein: false,
  menage: true,
  erreurs: [erreur(), erreur({type: 'autre', endroit: 'inconnu', ecrans: ['demarrage'], nombre: 1})],
  ...plus,
});

/* La version d'essai à son adresse, devant une fausse base. base : {statut, json}, ou {} sans réseau. */
async function ouvrir(page, base) {
  await page.route(`${ADRESSE}/**`, async route => {
    const chemin = new URL(route.request().url()).pathname.slice(1);
    const nom = chemin.endsWith('/') ? chemin + 'index.html' : chemin;
    const contentType = TYPES[nom.split('.').at(-1)] ?? 'application/octet-stream';
    await route.fulfill({body: await readFile(new URL(nom, dossier)), contentType});
  });
  await page.route(SERVEUR, route => {
    const nom = new URL(route.request().url()).pathname.split('/').pop(),
      rendre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (route.request().method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    if (nom === 'token') return rendre(200, {access_token: 'a', refresh_token: 'r', expires_in: 3600});
    if (nom === 'je_suis_administrateur') return rendre(200, true);
    if (nom === 'suivi_erreurs') return base.json ? rendre(base.statut ?? 200, base.json) : route.abort();
    return rendre(200, []);
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(`${ADRESSE}/admin/`);
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  await page.click('[data-act="erreurs"]');
}
const sansDebordement = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test.use({serviceWorkers: 'block'});

test('les erreurs dans l’ordre de la base, avec leurs écrans, leur nombre et leurs dates', async ({page}) => {
  await ouvrir(page, {json: suivi()});
  await expect(page.locator('#titre')).toContainText('Erreurs techniques');
  await expect(page.locator('.erreur')).toHaveText([
    /TypeError\s*31 fois\s*Du 18 décembre au 20 décembre\s*Écran : Jardin, Missions\s*Version : 72d3508\s*Endroit du code : 12:3456/,
    /Autre.*1 fois.*Démarrage.*inconnu/s,
  ]);
  // un écran qui lit : revenir et changer de langue, rien d'autre
  const actions = await page.locator('button').evaluateAll(l => l.map(b => b.dataset.act));
  expect(actions).toEqual(['langue', 'retour']);
  expect(await sansDebordement(page)).toBe(true);
  await page.click('[data-act="retour"]');
  await expect(page.locator('[data-act="ajouter"]')).toBeVisible();
});

test('un contenu piégé reste du texte', async ({page}) => {
  const piege = '<img src=x onerror="document.title=1">';
  const json = suivi({
    erreurs: [
      erreur({version: piege, type: piege, endroit: piege, ecrans: [piege, 'constructor'], nombre: piege}),
    ],
  });
  await ouvrir(page, {json});
  await expect(page.locator('.erreur code').first()).toContainText(piege);
  await expect(page.locator('#page img')).toHaveCount(0);
  expect(await page.title()).not.toBe('1');
  expect(await sansDebordement(page)).toBe(true);
});

test('rien, plafond atteint, ménage arrêté, fonction absente, pas de réseau : chacun ses mots', async ({
  page,
}) => {
  const base = {json: suivi({erreurs: []})};
  await ouvrir(page, base);
  await expect(page.locator('#page')).toContainText('Aucune erreur depuis 30 jours.');
  await expect(page.locator('.alerte')).toHaveCount(0);
  const revoir = async () => {
    await page.click('[data-act="retour"]');
    await page.click('[data-act="erreurs"]');
  };
  base.json = suivi({plein: true, menage: false});
  await revoir();
  await expect(page.locator('.alerte')).toContainText('Plafond atteint');
  await expect(page.locator('.alerte')).toContainText('plus de 30 jours');
  Object.assign(base, {statut: 404, json: {code: 'PGRST202'}});
  await revoir();
  await expect(page.locator('#message')).toHaveText(
    'Le signalement des erreurs n’est pas encore installé sur cette base.',
  );
  base.json = null;
  await page.click('[data-act="erreurs"]');
  await expect(page.locator('#message')).toContainText('Pas de connexion à Internet.');
});

test('en arabe : de droite à gauche, sans français, et rien ne dépasse', async ({page}) => {
  await ouvrir(page, {json: suivi({plein: true, menage: false})});
  await page.click('#langue');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.erreur').first()).toContainText('الحديقة');
  // seuls restent le type, la version et l'endroit : des mots du code, écrits de gauche à droite
  const texte = await page.locator('#page').evaluate(e => {
    const copie = e.cloneNode(true);
    copie.querySelectorAll('code').forEach(c => c.remove());
    return copie.textContent;
  });
  expect(texte).not.toMatch(/[a-zàéèê]{2,}/i);
  expect(await sansDebordement(page)).toBe(true);
});
