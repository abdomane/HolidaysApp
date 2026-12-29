// Le code parent de la tablette : obligatoire, et impossible à contourner par un enfant.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {composer, espaceParent, lire, ouvrir, versOnglet} from '../support/app.js';

const jeu = (lang = 'fr', plus = {}) => ({...famille([enfant('k1', 'Enfant A')]), lang, ...plus});
const parent = page => page.locator('#v-parent');
const titre = page => page.locator('#sht');
const message = page => page.locator('#toast');

/* Résout le calcul affiché, comme un enfant avec une calculatrice. */
async function calculer(page) {
  const [a, b] = (await page.locator('#shc .lead').innerText()).match(/\d+/g).map(Number);
  await page.fill('#mg-in', String(a * b));
  await page.click('#mg button[type=submit]');
}
async function choisir(page, code, encore = code) {
  await page.fill('#nc-1', code);
  await page.fill('#nc-2', encore);
  await page.click('#nc button[type=submit]');
}
async function changer(page, ancien, code, encore = code) {
  await page.fill('#cc-0', ancien);
  await page.fill('#cc-1', code);
  await page.fill('#cc-2', encore);
  await page.click('#cc button[type=submit]');
}

test('tablette sans code : un calcul, puis le choix du code avant d’entrer', async ({page}) => {
  await ouvrir(page, jeu('fr', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await expect(titre(page)).toHaveText('Choisissez le code parent');
  await expect(parent(page)).toBeHidden();
  await choisir(page, '12');
  await expect(message(page)).toHaveText('Le code doit avoir 4 chiffres.');
  await choisir(page, '4321', '4322');
  await expect(message(page)).toHaveText('Les deux codes ne sont pas identiques.');
  await expect(parent(page)).toBeHidden();
  await choisir(page, '4321');
  await expect(parent(page)).toBeVisible();
  expect((await lire(page)).pin).toBe('4321');
  await page.reload();
  await composer(page, '4321');
  await expect(parent(page)).toBeVisible();
});

test('fermer le choix du code n’ouvre rien', async ({page}) => {
  await ouvrir(page, jeu('fr', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await page.click('#shx');
  await expect(parent(page)).toBeHidden();
  await versOnglet(page, 'parent');
  await expect(page.locator('#mg')).toBeVisible();
});

test('changer le code demande l’ancien, et rien ne le supprime', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await expect(page.getByText('Supprimer le code')).toHaveCount(0);
  await changer(page, '9999', '4321');
  await expect(message(page)).toHaveText('L’ancien code est faux.');
  expect((await lire(page)).pin).toBe('1234');
  await changer(page, '1234', '4321');
  await expect(message(page)).toHaveText('Code parent enregistré');
  expect((await lire(page)).pin).toBe('4321');
  await expect(page.locator('#cc-0')).toHaveValue('');
});

test('annuler une restauration ne ramène pas un ancien code', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', JSON.stringify(jeu('fr', {pin: ''})));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  expect((await lire(page)).pin).toBe('1234');
  await changer(page, '1234', '4321');
  await page.click('[data-act="bk-undo"]');
  await page.click('[data-act="bk-undo-ok"]');
  await expect(message(page)).toHaveText('Restauration annulée');
  expect((await lire(page)).pin).toBe('4321');
});

test('en arabe : le calcul, le choix du code et son changement', async ({page}) => {
  await ouvrir(page, jeu('ar', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await expect(titre(page)).toHaveText('اختاروا رمز الوالدين');
  await choisir(page, '4321', '4322');
  await expect(message(page)).toHaveText('الرمزان غير متطابقين.');
  await choisir(page, '4321');
  await page.click('#pnav [data-v="reglages"]');
  await expect(page.locator('#cc h2')).toHaveText('تغيير رمز الوالدين');
  await changer(page, '1234', '5678');
  await expect(message(page)).toHaveText('الرمز القديم غير صحيح.');
});
