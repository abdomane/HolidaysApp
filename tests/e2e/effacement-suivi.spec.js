// L'administrateur suit l'effacement automatique depuis sa page : il lit, et ne peut rien lancer ni arrêter.
import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';
import {AUJOURDHUI} from '../fixtures/jeux.js';

const ADRESSE = 'https://dev.exemple.pages.dev';
const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const TYPES = {html: 'text/html', js: 'text/javascript', css: 'text/css'};
const ENTETES = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const dossier = new URL('../../dist-essai/', import.meta.url);

const ligne = (passage_le, type, familles, lignes, plus) => ({
  passage_le,
  type,
  etat: 'ok',
  a_blanc: false,
  familles,
  lignes,
  duree_ms: 12,
  erreur: null,
  ...plus,
});
const passage = (jour, familles, plus) => {
  const le = `${jour}T03:17:00.12+00:00`;
  return [
    ligne(le, 'familles', familles, familles * 42, plus),
    ligne(le, 'demandes', 0, 6, plus),
    ligne(le, 'comptes', 0, 0, plus),
    ligne(le, 'codes', 0, 3, plus),
  ];
};
/* La réponse de public.suivi_effacement(). */
const suivi = plus => ({
  mode: 'actif',
  dernier: '2026-12-20T03:17:00.12+00:00',
  retard: false,
  alerte: false,
  depassees: 0,
  etat: 'ok',
  attente: [
    {le: '2026-12-24', familles: 1},
    {le: '2026-12-26', familles: 2},
  ],
  journal: [...passage('2026-12-20', 1), ...passage('2026-12-19', 0)],
  ...plus,
});
const BLOQUE = suivi({
  etat: 'alerte',
  alerte: true,
  depassees: 3,
  attente: [{le: '2026-12-18', familles: 3}],
  journal: [
    ligne('2026-12-20T03:17:00.12+00:00', 'passage', 3, 0, {etat: 'bloque', a_blanc: true}),
    ...passage('2026-12-20', 3, {a_blanc: true}),
  ],
});

/* La version d'essai à son adresse, devant une fausse base. base.suivi : {statut, json}, ou null sans réseau. */
async function ouvrir(page, base) {
  const recues = [];
  await page.route(`${ADRESSE}/**`, async route => {
    const chemin = new URL(route.request().url()).pathname.slice(1);
    const nom = chemin.endsWith('/') ? chemin + 'index.html' : chemin;
    const contentType = TYPES[nom.split('.').at(-1)] ?? 'application/octet-stream';
    await route.fulfill({body: await readFile(new URL(nom, dossier)), contentType});
  });
  await page.route(SERVEUR, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const nom = new URL(q.url()).pathname.split('/').pop(),
      rendre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    recues.push(`${q.method()} ${nom}`);
    if (nom === 'token') return rendre(200, {access_token: 'a', refresh_token: 'r', expires_in: 3600});
    if (nom === 'je_suis_administrateur') return rendre(200, true);
    if (nom === 'suivi_effacement')
      return base.suivi ? rendre(base.suivi.statut ?? 200, base.suivi.json) : route.abort();
    return rendre(200, []);
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  await page.goto(`${ADRESSE}/admin/`);
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  await page.click('[data-act="effacement"]');
  return recues;
}
const sansDebordement = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test.use({serviceWorkers: 'block'});

test('état normal : le mode, le dernier passage, ce qui vient et les derniers passages', async ({page}) => {
  const recues = await ouvrir(page, {suivi: {json: suivi()}});
  await expect(page.locator('#titre')).toContainText('Effacement des données');
  await expect(page.locator('#mode')).toHaveText('Actif : efface chaque nuit');
  await expect(page.locator('#dernier')).toHaveText('Dernier passage : dimanche 20 décembre, 04:17');
  await expect(page.locator('#etat')).toHaveText('✔ Rien à signaler');
  await expect(page.locator('#attente li')).toHaveText([
    '24 décembre : 1 famille',
    '26 décembre : 2 familles',
  ]);
  await expect(page.locator('#journal tbody')).toHaveCount(2);
  await expect(page.locator('#journal tbody').first().locator('tr')).toHaveText([
    /dimanche 20 décembre, 04:17/,
    /Retraits d’accord\s*1\s*42\s*effacé/,
    /Réponses\s*0\s*6\s*effacé/,
    /Comptes jamais confirmés\s*0\s*0\s*effacé/,
    /Codes périmés\s*0\s*3\s*effacé/,
  ]);
  expect(await sansDebordement(page)).toBe(true);
  expect(recues.slice(-1)).toEqual(['POST suivi_effacement']);
});

test('l’écran ne fait que lire : ni « lancer », ni « suspendre »', async ({page}) => {
  const recues = await ouvrir(page, {suivi: {json: BLOQUE}});
  await expect(page.locator('#etat')).toBeVisible();
  const actions = await page.locator('button').evaluateAll(l => l.map(b => b.dataset.act));
  expect(actions).toEqual(['langue', 'retour']);
  await page.click('[data-act="retour"]');
  await expect(page.locator('#titre')).toContainText('Décors des tablettes');
  await expect(page.locator('[data-act="ajouter"]')).toBeVisible();
  expect(recues.filter(r => r.endsWith('effacement'))).toEqual(['POST suivi_effacement']);
});

test('une alerte dit ce qui ne va pas, et où lire quoi faire', async ({page}) => {
  await ouvrir(page, {suivi: {json: BLOQUE}});
  const etat = page.locator('#etat');
  await expect(etat).not.toContainText('Rien à signaler');
  await expect(etat).toContainText(
    'Bloqué : trop d’un coup (familles : 3, comptes : 0). Rien n’a été effacé, d’aucun type.',
  );
  await expect(etat).toContainText('3 familles attendent depuis trop longtemps.');
  await expect(etat).toContainText('partie « Migration 16 »');
  await expect(page.locator('#journal')).toContainText('compté');
  await expect(page.locator('#journal')).not.toContainText(/effacé/);
});

test('retard, arrêt, mode d’essai et erreur ont chacun leurs mots', async ({page}) => {
  const base = {suivi: {json: suivi({mode: 'arret', retard: true, etat: 'alerte', attente: []})}};
  await ouvrir(page, base);
  const revoir = async json => {
    base.suivi = {json};
    await page.click('[data-act="retour"]');
    await page.click('[data-act="effacement"]');
  };
  await expect(page.locator('#mode')).toHaveText('Arrêté : rien n’est effacé');
  await expect(page.locator('#etat')).toContainText('La tâche est arrêtée');
  await expect(page.locator('#etat')).toContainText('Aucun passage depuis plus de 26 heures.');
  await expect(page.locator('#attente')).toContainText('Aucune famille n’attend.');

  await revoir(suivi({mode: 'blanc', journal: passage('2026-12-20', 1, {a_blanc: true})}));
  await expect(page.locator('#mode')).toHaveText('À blanc : compte chaque nuit, sans effacer');
  await expect(page.locator('#etat')).toHaveText('✔ Rien à signaler');
  await expect(page.locator('#attente')).toContainText(
    'Rien ne sera effacé tant que le mode n’est pas « Actif ».',
  );

  const panne = {etat: 'erreur', erreur: '23514 defis <img src=x onerror=alert(1)>'};
  const [familles, ...autres] = passage('2026-12-20', 0);
  await revoir(suivi({etat: 'alerte', alerte: true, journal: [{...familles, ...panne}, ...autres]}));
  await expect(page.locator('#etat')).toContainText('Erreur : Retraits d’accord.');
  await expect(page.locator('#journal code')).toHaveText(panne.erreur);
  await expect(page.locator('#journal img')).toHaveCount(0);

  await revoir(suivi({dernier: null, retard: true, etat: 'alerte', journal: [], attente: []}));
  await expect(page.locator('#dernier')).toHaveText('Dernier passage : aucun');
  await expect(page.locator('#etat')).toContainText('Aucun passage');
});

test('un état « alerte » sans raison connue de la page n’est jamais montré comme normal', async ({page}) => {
  await ouvrir(page, {suivi: {json: suivi({etat: 'alerte'})}});
  await expect(page.locator('#etat')).not.toContainText('Rien à signaler');
  await expect(page.locator('#etat')).toContainText('partie « Migration 16 »');
});

test('en arabe : tout se lit de droite à gauche, sans un mot de français, et rien ne dépasse', async ({
  page,
}) => {
  const base = {suivi: {json: BLOQUE}};
  await ouvrir(page, base);
  await page.click('#langue');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#etat')).toContainText('3 عائلات');
  for (const json of [
    BLOQUE,
    suivi(),
    suivi({mode: 'blanc'}),
    suivi({mode: 'arret', retard: true, etat: 'alerte'}),
  ]) {
    base.suivi = {json};
    await page.click('[data-act="retour"]');
    await page.click('[data-act="effacement"]');
    await expect(page.locator('#etat')).toBeVisible();
    expect(await page.locator('#page').innerText()).not.toMatch(/[a-zàéèê]{2,}/i);
    expect(await sansDebordement(page)).toBe(true);
  }
});

test('base sans la migration 16, ou sans réseau : un message clair, et les décors restent là', async ({
  page,
}) => {
  const base = {suivi: {statut: 404, json: {code: 'PGRST202'}}};
  await ouvrir(page, base);
  await expect(page.locator('#message')).toHaveText(
    'L’effacement automatique n’est pas encore installé sur cette base.',
  );
  await expect(page.locator('[data-act="ajouter"]')).toBeVisible();
  base.suivi = null;
  await page.click('[data-act="effacement"]');
  await expect(page.locator('#message')).toContainText('Pas de connexion à Internet.');
});
