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

/* L'heure de la tablette, déplacée de `ms` ; les minuteries continuent. */
const avancer = (page, ms) =>
  page.evaluate(() => Date.now()).then(t => page.clock.setFixedTime(new Date(t + ms)));
async function cinqErreurs(page) {
  for (let i = 4; i > 0; i--) {
    await composer(page, '9999');
    await expect(page.locator('#kp-n')).toContainText(String(i));
  }
  await composer(page, '9999');
}
const MINUTE = 60000;

test('cinq codes faux : cinq minutes d’attente, même en rechargeant', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  await cinqErreurs(page);
  await expect(titre(page)).toHaveText('Trop de codes faux');
  await expect(page.locator('#att')).toHaveText('5:00');
  await avancer(page, 4 * MINUTE);
  await expect(page.locator('#att')).toHaveText('1:00');
  await page.click('#shx');
  await page.reload();
  await versOnglet(page, 'parent');
  await expect(page.locator('#att')).toHaveText('1:00');
  await expect(page.locator('[data-act="kp"]')).toHaveCount(0);
  await avancer(page, MINUTE);
  await composer(page);
  await expect(parent(page)).toBeVisible();
});

test('recharger entre deux essais ne remet pas le compte à zéro', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  for (let i = 0; i < 4; i++) await composer(page, '9999');
  await page.click('#shx');
  await page.reload();
  await versOnglet(page, 'parent');
  await composer(page, '9999');
  await expect(titre(page)).toHaveText('Trop de codes faux');
});

test('horloge reculée pendant l’attente : cinq minutes au plus', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  await cinqErreurs(page);
  await avancer(page, MINUTE);
  await expect(page.locator('#att')).toHaveText('4:00');
  await avancer(page, -48 * 60 * MINUTE);
  await expect(page.locator('#att')).toHaveText('5:00');
  await avancer(page, 5 * MINUTE);
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
});

test('l’ancien code des réglages compte aussi comme un essai', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  for (let i = 0; i < 5; i++) await changer(page, '9999', '4321');
  await expect(message(page)).toHaveText('Trop de codes faux. Attendez 5 minutes.');
  await changer(page, '1234', '4321');
  expect((await lire(page)).pin).toBe('1234');
});

const masquer = (page, cachee) =>
  page.evaluate(h => {
    Object.defineProperty(document, 'hidden', {value: h, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, cachee);

test('une minute hors de l’application ferme l’espace parent et ses fenêtres', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await masquer(page, true);
  await avancer(page, 50 * 1000);
  await masquer(page, false);
  await expect(parent(page)).toBeVisible();
  await page.click('[data-act="reset"]');
  await masquer(page, true);
  await avancer(page, MINUTE);
  await masquer(page, false);
  await expect(parent(page)).toBeHidden();
  await expect(page.locator('#sheet')).toBeHidden();
  await versOnglet(page, 'parent');
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
});

test('cinq minutes sans toucher l’écran ferment l’espace parent', async ({page}) => {
  await page.clock.install();
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await page.clock.runFor(4 * MINUTE);
  await page.locator('#cc-0').press('1');
  await page.clock.runFor(4 * MINUTE);
  await expect(parent(page)).toBeVisible();
  await page.clock.runFor(MINUTE + 1000);
  await expect(parent(page)).toBeHidden();
});

test('en arabe : cinq codes faux', async ({page}) => {
  await ouvrir(page, jeu('ar'));
  await versOnglet(page, 'parent');
  await composer(page, '9999');
  await expect(page.locator('#kp-n')).toHaveText('الرمز غير صحيح. المحاولات المتبقية: 4');
  for (let i = 0; i < 4; i++) await composer(page, '9999');
  await expect(titre(page)).toHaveText('رموز خاطئة كثيرة');
  await expect(page.locator('#att')).toHaveText('5:00');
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
