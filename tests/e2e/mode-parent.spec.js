// Passer un appareil d'enfant en téléphone de parent : avertir, sauvegarder, effacer, puis ouvrir la connexion.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir} from '../support/app.js';
import {serveurParent} from '../support/serveur-parent.js';

const jeu = (plus = {}) => famille([enfant('k1', 'Enfant A', {bonus: 3}), enfant('k2', 'Enfant B')], plus);
const fenetre = page => page.locator('#shc');
const LIAISON = {
  url: 'https://blsocgfhkxlgkjtrpirz.supabase.co',
  famille: 'f1',
  appareil: 'a1',
  enfants: ['GIDTEST000k1'],
  le: '2026-12-22T00:00:00Z',
};

async function demander(page, donnees = jeu()) {
  const recues = await serveurParent(page, {copies: []});
  const erreurs = await ouvrir(page, donnees);
  await espaceParent(page);
  await page.click('[data-act="md-parent"]');
  await expect(fenetre(page)).toBeVisible();
  return {recues, erreurs};
}

test('avertit, puis efface les profils et ouvre la connexion du parent', async ({page}) => {
  const {recues, erreurs} = await demander(page);
  await expect(fenetre(page).locator('.warn')).toContainText('tous les profils d’enfants');
  await expect(fenetre(page).locator('.warn')).toContainText('Enfant A, Enfant B');

  // sans la case, rien n'est effacé
  await page.click('[data-act="md-parent-ok"]');
  await expect(page.locator('#toast')).toContainText('Cochez la case');
  expect((await lire(page)).kids).toHaveLength(2);

  await page.check('#md-coche');
  await page.click('[data-act="md-parent-ok"]');
  await expect(page.locator('#fa-form')).toBeVisible();
  await expect(page.locator('#ob')).toBeHidden();
  await expect(page.locator('.tabs')).toBeHidden();
  expect(JSON.stringify(await lire(page))).not.toMatch(/Enfant [AB]/);
  expect(recues).toEqual([]);

  // rechargé avant de se connecter : le premier lancement, où « Je suis parent » reste proposé
  await page.reload();
  await expect(page.locator('[data-act="fa-ouvrir"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('la sauvegarde faite dans la fenêtre permet de tout retrouver', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await demander(page);
  await fenetre(page).locator('[data-act="bk-copy"]').click();
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  await expect(page.locator('#md-coche')).not.toBeChecked();
  const texte = await page.evaluate(() => navigator.clipboard.readText());
  await page.check('#md-coche');
  await page.click('[data-act="md-parent-ok"]');

  await page.click('[data-act="fa-retour"]');
  await page.fill('#ob-name', 'Provisoire');
  await page.fill('#ob-pin', '1234');
  await page.click('#ob button[type=submit]');
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', texte);
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde restaurée');
  const {kids} = await lire(page);
  expect(kids.map(k => k.s.name)).toEqual(['Enfant A', 'Enfant B']);
  expect(kids[0].bonus).toBe(3);
});

test('annuler ne change rien', async ({page}) => {
  await demander(page);
  const avant = await lire(page);
  await page.check('#md-coche');
  await fenetre(page).locator('[data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#c-suivi')).toBeVisible();
  expect(await lire(page)).toEqual(avant);
});

test('une tablette reliée est celle d’un enfant : la bascule n’est pas proposée', async ({page}) => {
  await serveurParent(page, {copies: []});
  const session = {url: LIAISON.url, acces: 'a', suite: 's', fin: Date.parse('2030-01-01')};
  await page.addInitScript(cles => Object.entries(cles).forEach(([k, v]) => localStorage.setItem(k, v)), {
    'mesVacances.liaison': JSON.stringify(LIAISON),
    'mesVacances.supabase': JSON.stringify(session),
  });
  await ouvrir(page, jeu());
  await espaceParent(page);
  await expect(page.locator('#c-suivi .okm')).toBeVisible();
  await expect(page.locator('[data-act="md-parent"]')).toHaveCount(0);
});

test('famille connectée, base injoignable : on prévient, et la bascule va quand même au bout', async ({
  page,
}) => {
  await page.route('**/*.firebasedatabase.app/**', route => route.abort());
  const sync = {url: 'https://exemple.firebasedatabase.app', fam: 'CleDeFamilleFabriquee000', last: 0};
  await demander(page, jeu({sync}));
  await expect(fenetre(page)).toContainText('autres tablettes de la famille');
  await page.check('#md-coche');
  await page.click('[data-act="md-parent-ok"]');
  await expect(page.locator('#sht')).toHaveText('La base ne répond pas');
  expect((await lire(page)).kids).toHaveLength(2);
  await page.click('[data-act="reset-force"]');
  await expect(page.locator('#fa-form')).toBeVisible();
  expect((await lire(page)).sync).toBeFalsy();
});

test('en arabe : avertissement complet, de droite à gauche', async ({page}) => {
  const arabe = famille([enfant('k1', 'سلمى'), enfant('k2', 'يونس')], {lang: 'ar'});
  await demander(page, arabe);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(fenetre(page).locator('.warn')).toContainText('سلمى، يونس');
  expect(await fenetre(page).innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.click('[data-act="md-parent-ok"]');
  await expect(page.locator('#toast')).toContainText('ضعوا علامة');
  await page.check('#md-coche');
  await page.click('[data-act="md-parent-ok"]');
  await expect(page.locator('#fa-form h2')).toHaveText('تسجيل الدخول');
});
