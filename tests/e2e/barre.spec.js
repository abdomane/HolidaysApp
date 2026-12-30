// La barre du bas : cinq onglets ; la sourate et les défis se partagent le dernier.
import {expect, test} from '@playwright/test';
import {defi, enCours, enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, fermer, onglet, ouvrir} from '../support/app.js';

const actif = page => page.locator('.tabs [aria-current="page"]');

for (const lang of ['fr', 'ar'])
  test(`cinq onglets lisibles, même sur un petit téléphone (${lang})`, async ({page}) => {
    await ouvrir(page, {...enCours(), lang});
    await fermer(page);
    await page.setViewportSize({width: 320, height: 640});
    const attendus =
      lang === 'fr'
        ? ['Missions', 'Habitudes', 'Jardin', 'Résultats', 'Sourate']
        : ['مهامي', 'عاداتي', 'حديقتي', 'نتائجي', 'سورتي'];
    await expect(page.locator('.tabs span')).toHaveText(attendus);
    const boites = await page
      .locator('.tabs button')
      .evaluateAll(l =>
        l.map(e => [e.getBoundingClientRect().width, e.querySelector('span').getBoundingClientRect().width]),
      );
    for (const [bouton, texte] of boites) expect(texte).toBeLessThanOrEqual(bouton);
    // dans l'ordre de lecture : le premier onglet est à droite en arabe
    const x = await page.locator('.tabs button').evaluateAll(l => l.map(e => e.getBoundingClientRect().x));
    expect(x[0] < x[4]).toBe(lang === 'fr');
    const fond = await page.locator('.tabs').evaluate(e => getComputedStyle(e).backgroundColor);
    expect(fond).toBe('rgb(255, 255, 255)');
  });

const DUEL = {defitest01: defi('defitest01', 'c', ['GIDTEST000k1', 'GIDTEST000k2'])};
const dernier = page => page.locator('.tabs button').last();
const photo = async (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});

for (const [lang, sourate, defis] of [
  ['fr', 'Sourate', 'Défis'],
  ['ar', 'سورتي', 'تحدياتي'],
])
  test(`une seule rubrique : son onglet à la place de « Plus », ouvert d’un geste (${lang})`, async ({
    page,
  }) => {
    const sansSourate = enfant('k2', 'Enfant B', {reglages: {tasks: ['l', 'e']}});
    const d = famille([enfant('k1', 'Enfant A'), sansSourate], {lang});
    const erreurs = await ouvrir(page, d);
    await page.locator('.kid').first().click();
    await expect(dernier(page)).toHaveText(sourate);
    await expect(dernier(page)).not.toHaveAttribute('aria-haspopup');
    await expect(dernier(page).locator('svg')).toHaveCount(1);
    await dernier(page).click();
    await expect(page.locator('#v-hashr')).toBeVisible();
    await expect(page.locator('#sheet')).toBeHidden();
    await expect(actif(page)).toHaveText(sourate);
    await photo(page, `onglet-sourate-${lang}`);
    // un autre enfant, sans sourate ni défi : quatre onglets
    await page.click('#havb');
    await page.locator('.kid').nth(1).click();
    await expect(dernier(page)).toBeHidden();
    // un défi arrive : son onglet apparaît, puis « Plus » chez l'enfant qui a aussi une sourate
    await page.evaluate(x => {
      window.__mv.store.fam.defis = x;
    }, DUEL);
    await page.click('.tabs [data-v="jardin"]');
    await expect(dernier(page)).toHaveText(defis);
    await dernier(page).click();
    await expect(page.locator('#v-defis')).toBeVisible();
    await expect(actif(page)).toHaveText(defis);
    await page.click('#havb');
    await page.locator('.kid').first().click();
    await expect(dernier(page)).toHaveText(lang === 'fr' ? 'Plus' : 'المزيد');
    expect(erreurs).toEqual([]);
  });

test('deux rubriques : « Plus » les ouvre et reste l’onglet actif', async ({page}) => {
  const erreurs = await ouvrir(page, famille([enfant('k1', 'Enfant A')], {fam: {defis: DUEL}}));
  await expect(dernier(page)).toHaveAttribute('aria-haspopup', 'dialog');
  await onglet(page, 'hashr');
  await expect(actif(page)).toHaveAttribute('data-v', 'plus');
  await expect(page.locator('#sheet')).toBeHidden();
  await dernier(page).click();
  await expect(page.locator('#shc [data-act="tab"]')).toHaveText(['Sourate', 'Défis']);
  await expect(page.locator('#shc [data-v="hashr"]')).toHaveClass(/on/);
  await fermer(page);
  await espaceParent(page, null);
  await expect(actif(page)).toHaveCount(0);
  await onglet(page, 'jardin');
  await expect(actif(page)).toHaveAttribute('data-v', 'jardin');
  expect(erreurs).toEqual([]);
});

test('sur tablette, le rail de côté a les mêmes cinq entrées', async ({page}) => {
  await ouvrir(page, enCours());
  await fermer(page);
  await page.setViewportSize({width: 1100, height: 800});
  const y = await page.locator('.tabs button').evaluateAll(l => l.map(e => e.getBoundingClientRect().y));
  expect(y).toHaveLength(5);
  expect(y).toEqual([...y].sort((a, b) => a - b));
});

for (const lang of ['fr', 'ar'])
  test(`au clavier, « Aller au contenu » passe devant l’en-tête sans changer d’écran (${lang})`, async ({
    page,
  }) => {
    await ouvrir(page, {...enCours(), lang});
    await onglet(page, 'jardin');
    await page.evaluate(() => document.activeElement.blur());
    const saut = page.locator('.saut');
    await expect(saut).toHaveCSS('opacity', '0');
    await saut.focus();
    await expect(saut).toHaveCSS('opacity', '1');
    await expect(saut).toHaveText(lang === 'fr' ? 'Aller au contenu' : 'الانتقال إلى المحتوى');
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await expect(page.locator('#v-jardin')).toBeVisible();
  });

for (const lang of ['fr', 'ar'])
  test(`le planning de la sourate est replié sauf aujourd’hui (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...enCours(), lang});
    await onglet(page, 'hashr');
    const lignes = page.locator('#hs-tl li');
    const bouton = page.locator('[data-act="pl-tout"]');
    await expect(lignes).toHaveCount(1);
    await expect(lignes).toHaveClass(/now/);
    await expect(bouton).toHaveText(lang === 'fr' ? /^Voir tout le planning/ : /^عرض البرنامج كاملًا/);
    await bouton.focus();
    await page.keyboard.press('Enter');
    expect(await lignes.count()).toBeGreaterThan(5);
    await expect(bouton).toBeFocused();
    await expect(bouton).toHaveAttribute('aria-expanded', 'true');
    await expect(bouton).toHaveText(lang === 'fr' ? 'Réduire le planning' : 'عرض أقل');
    // en quittant l'écran, il se replie
    await onglet(page, 'jardin');
    await onglet(page, 'hashr');
    await expect(lignes).toHaveCount(1);
    expect(erreurs).toEqual([]);
  });
