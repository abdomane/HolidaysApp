// Espace parent, « Suivi à distance » : relier la tablette avec un code. Le serveur est toujours simulé ici.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, ouvrir, rubrique} from '../support/app.js';

const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const CODE = 'ABCDEFGH2345';
const jeu = (plus = {}) => famille([enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B')], plus);
const ENTETES = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
const COMPTE = {email: 'tablette@tablettes.invalid', motDePasse: 'secret', famille: 'f1', appareil: 'a1'};

/* Simule Supabase ; renvoie les demandes reçues. `statut` : réponse de la fonction de liaison. */
async function serveur(page, statut = 200) {
  const recues = [];
  await page.route(SERVEUR, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const chemin = new URL(q.url()).pathname;
    recues.push({chemin, corps: q.postDataJSON()});
    const repondre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (chemin.endsWith('/relier-tablette'))
      return repondre(statut, statut === 200 ? COMPTE : {erreur: 'code'});
    if (chemin.endsWith('/token'))
      return repondre(200, {access_token: 'acces', refresh_token: 'suite', expires_in: 3600});
    return route.fulfill({status: 204, headers: ENTETES});
  });
  return recues;
}
const carte = page => page.locator('#c-suivi');
const liaison = page => page.evaluate(() => JSON.parse(localStorage.getItem('mesVacances.liaison')));
async function relier(page, code = CODE) {
  await page.fill('#rl-code', code);
  await page.click('[data-act="rl-go"]');
}

test('relier la tablette pour un seul enfant, puis la délier', async ({page}) => {
  const recues = await serveur(page);
  const erreurs = await ouvrir(page, jeu());
  await espaceParent(page);
  await expect(carte(page).locator('input[name="rl-k"]:checked')).toHaveCount(2);
  await carte(page).getByRole('checkbox', {name: 'Enfant B'}).uncheck();
  await relier(page, 'abcd-efgh-2345');
  await expect(carte(page).locator('.okm')).toContainText('Tablette reliée à votre compte');
  await expect(carte(page).locator('.kch')).toHaveText([/Enfant A/]);
  await expect(page.locator('#rl-code')).toHaveCount(0);
  const [demande] = recues;
  expect(demande.corps).toEqual({code: CODE, enfants: ['GIDTEST000k1']});
  expect((await liaison(page)).enfants).toEqual(['GIDTEST000k1']);

  // la liaison tient après un rechargement
  await page.reload();
  await espaceParent(page);
  await expect(carte(page).locator('.okm')).toBeVisible();

  await page.click('[data-act="rl-quit"]');
  await page.click('[data-act="rl-quit-ok"]');
  await expect(page.locator('#rl-code')).toBeVisible();
  expect(await liaison(page)).toBe(null);
  expect(erreurs).toEqual([]);
});

test('un code mal tapé ou aucun enfant choisi : rien ne part, et la saisie reste', async ({page}) => {
  const recues = await serveur(page);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page, 'ABCD');
  await expect(carte(page).getByRole('alert')).toContainText('12 lettres et chiffres');
  await expect(page.locator('#rl-code')).toHaveValue('ABCD');
  await carte(page).getByRole('checkbox', {name: 'Enfant A'}).uncheck();
  await carte(page).getByRole('checkbox', {name: 'Enfant B'}).uncheck();
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('au moins un enfant');
  await expect(carte(page).locator('input[name="rl-k"]:checked')).toHaveCount(0);
  expect(recues).toEqual([]);
});

test('un code refusé le dit, et laisse la tablette non reliée', async ({page}) => {
  await serveur(page, 403);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('Code refusé');
  expect(await liaison(page)).toBe(null);
});

test('« Tout effacer » efface aussi la liaison', async ({page}) => {
  await serveur(page);
  await ouvrir(page, jeu());
  await espaceParent(page);
  await relier(page);
  await expect(carte(page).locator('.okm')).toBeVisible();
  await rubrique(page, 'reglages');
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect(page.locator('#ob-name')).toBeVisible();
  const restes = await page.evaluate(() => Object.keys(localStorage));
  expect(restes.filter(k => /liaison|supabase/.test(k))).toEqual([]);
});

test('en arabe : la carte se lit de droite à gauche, le code de gauche à droite', async ({page}) => {
  await serveur(page, 403);
  await ouvrir(page, jeu({lang: 'ar'}));
  await espaceParent(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(carte(page).locator('h2')).toHaveText('المتابعة عن بُعد');
  await expect(page.locator('#rl-code')).toHaveCSS('direction', 'ltr');
  await relier(page);
  await expect(carte(page).getByRole('alert')).toContainText('رُفض الرمز');
  // aucun texte français dans la carte, et rien ne dépasse de l'écran
  expect((await carte(page).innerText()).replace(/Enfant [AB]/g, '')).not.toMatch(/[a-zàéèê]{3,}/i);
  const deborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(deborde).toBeLessThanOrEqual(0);
});

test.describe('application publiée', () => {
  test.use({serviceWorkers: 'block'});

  test('la carte n’existe pas, et rien ne part vers Supabase', async ({page, baseURL}) => {
    const versSupabase = [];
    page.on('request', q => q.url().includes('supabase.co') && versSupabase.push(q.url()));
    // l'application construite, servie sous l'adresse des tablettes
    await page.route('https://abdomane.github.io/**', async route => {
      const {pathname} = new URL(route.request().url());
      await route.fulfill({response: await route.fetch({url: baseURL + pathname})});
    });
    await page.addInitScript(d => localStorage.setItem('mesVacances.v2', d), JSON.stringify(jeu()));
    await page.goto('https://abdomane.github.io/index.html');
    await espaceParent(page);
    expect(new URL(page.url()).hostname).toBe('abdomane.github.io');
    await expect(page.locator('#c-kids')).toBeVisible();
    await expect(carte(page)).toHaveCount(0);
    expect(versSupabase).toEqual([]);
  });
});
