// Annonce d'une nouvelle version : le bandeau apparaît quand une version prend le relais, jamais seul au rechargement.
import {debutante} from '../fixtures/jeux.js';
import {espaceParent, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const AVEC_VERSION_EN_PLACE = () => Object.defineProperty(navigator.serviceWorker, 'controller', {value: {}});
const prendreLeRelais = page =>
  page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));

test('le bandeau annonce la nouvelle version, et « Plus tard » le range', async ({page}) => {
  await page.addInitScript(AVEC_VERSION_EN_PLACE);
  const erreurs = await ouvrir(page, debutante());
  await expect(page.locator('#maj')).toBeHidden();
  await prendreLeRelais(page);
  await expect(page.locator('#maj')).toBeVisible();
  await expect(page.locator('#maj')).toContainText('nouvelle version');
  await page.click('#maj [data-act="maj-later"]');
  await expect(page.locator('#maj')).toBeHidden();
  await prendreLeRelais(page);
  await expect(page.locator('#maj')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('« Recharger » enregistre puis recharge la page', async ({page}) => {
  await page.addInitScript(AVEC_VERSION_EN_PLACE);
  await ouvrir(page, debutante());
  await prendreLeRelais(page);
  const rechargement = page.waitForEvent('load');
  await page.click('#maj [data-act="maj-ok"]');
  await rechargement;
  await expect(page.locator('#maj')).toBeHidden();
});

test('première installation : rien à annoncer', async ({page}) => {
  await ouvrir(page, debutante());
  await prendreLeRelais(page);
  await expect(page.locator('#maj')).toBeHidden();
});

test('en arabe, le bandeau est traduit', async ({page}) => {
  await page.addInitScript(AVEC_VERSION_EN_PLACE);
  const donnees = debutante();
  donnees.lang = 'ar';
  await ouvrir(page, donnees);
  await prendreLeRelais(page);
  await expect(page.locator('#maj')).toContainText('نسخة جديدة جاهزة');
  await expect(page.locator('#maj [data-act="maj-ok"]')).toHaveText('إعادة التحميل');
});

test('la version de l’application est affichée dans l’espace parent', async ({page}) => {
  await ouvrir(page, debutante());
  await espaceParent(page, 'reglages');
  await expect(page.locator('#p-ver')).toContainText(/Version de l’application\s*: ([0-9a-f]{7}|dev)/);
});
