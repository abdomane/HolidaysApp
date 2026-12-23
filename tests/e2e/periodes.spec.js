// Le décor change selon la période de l'année, et le parent garde la main.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir} from '../support/app.js';

const jeu = plus =>
  famille([enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B', {reglages: {theme: 'ocean'}})], plus);
const fond = page => page.locator('#v-aujourdhui .band').evaluate(e => getComputedStyle(e).backgroundImage);
const periode = page => page.locator('html').getAttribute('data-periode');

test('fin décembre, l’écran de l’enfant prend le décor de fin d’année', async ({page}) => {
  const erreurs = await ouvrir(page, jeu());
  expect(await periode(page)).toBe('hiver');
  await expect(page.locator('#periode')).toContainText('Belle fin d’année');
  await expect(page.locator('#v-aujourdhui .pdeco .ill')).toHaveCount(3);
  expect(erreurs).toEqual([]);
});

test('le parent choisit un autre décor, ou aucun, pour toute la tablette', async ({page}) => {
  await ouvrir(page, jeu());
  const hiver = await fond(page);
  await espaceParent(page, 'reglages');
  const carte = page.locator('#c-deco');
  await expect(carte.locator('input:checked')).toHaveValue('auto');
  await expect(carte).toContainText('En ce moment : Fin d’année');
  await expect(carte).toContainText('Ramadan : du 8 février au 9 mars 2027');
  await expect(carte).toContainText('Été : du 1er juillet au 31 août, chaque année');
  await carte.locator('label', {hasText: 'Ramadan'}).click();
  expect(await periode(page)).toBe('ramadan');
  await expect.poll(async () => (await lire(page)).deco).toBe('ramadan');
  await page.click('.tabs [data-v="aujourdhui"]');
  await expect(page.locator('#periode')).toContainText('Ramadan moubarak');
  expect(await fond(page)).not.toBe(hiver);
  await page.reload();
  expect(await periode(page)).toBe('ramadan');

  await espaceParent(page, 'reglages');
  await page.locator('#c-deco label', {hasText: 'Aucun'}).click();
  await page.click('.tabs [data-v="aujourdhui"]');
  await expect(page.locator('#periode')).toBeHidden();
  await expect(page.locator('.pdeco .ill')).toHaveCount(0);
  expect(await periode(page)).toBe(null);
});

test('chaque enfant garde sa couleur sur ses boutons', async ({page}) => {
  await ouvrir(page, jeu({cur: 'k2'}));
  const couleur = await page.evaluate(() => document.documentElement.style.getPropertyValue('--rasp'));
  expect(couleur).toBe('#1D5FC4');
});

test('en arabe : le décor et le réglage', async ({page}) => {
  await ouvrir(page, jeu({lang: 'ar', deco: 'ramadan'}));
  await expect(page.locator('#periode')).toHaveText(/رمضان مبارك/);
  await espaceParent(page, 'reglages');
  const carte = page.locator('#c-deco');
  await expect(carte).toContainText('من 8 فبراير إلى 9 مارس 2027');
  expect(await carte.innerText()).not.toMatch(/[a-zàéèê]{2,}/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('la fiche à imprimer suit la période de chaque semaine', async ({page}) => {
  const k = enfant('k1', 'Enfant A', {reglages: {start: '2026-12-19', end: '2027-01-14'}});
  await ouvrir(page, famille([k]));
  await espaceParent(page, 'plans');
  await page.click('[data-act="fiche"]');
  const enTetes = page.locator('#fiche .fp:not(.fjeu, .fdiplome) header');
  await expect(enTetes).toHaveCount(4);
  const image = n => enTetes.nth(n).evaluate(e => getComputedStyle(e).backgroundImage);
  expect(await image(0)).not.toBe(await image(3)); // le 24 décembre, puis le 14 janvier
});
