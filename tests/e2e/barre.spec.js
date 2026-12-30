// La barre du bas : cinq onglets ; la sourate est dans le Jardin.
import {expect, test} from '@playwright/test';
import {defi, enCours, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {fermer, onglet, ouvrir} from '../support/app.js';

const DUEL = {defitest01: defi('defitest01', 'c', ['GIDTEST000k1', 'GIDTEST000k2'])};
const actif = page => page.locator('.tabs [aria-current="page"]');

for (const lang of ['fr', 'ar'])
  test(`cinq onglets lisibles, même sur un petit téléphone (${lang})`, async ({page}) => {
    await ouvrir(page, {...enCours(), lang, fam: {defis: DUEL}});
    await fermer(page);
    await page.setViewportSize({width: 320, height: 640});
    const attendus =
      lang === 'fr'
        ? ['Missions', 'Habitudes', 'Jardin', 'Résultats', 'Défis']
        : ['مهامي', 'عاداتي', 'حديقتي', 'نتائجي', 'تحدياتي'];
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

const visibles = page => page.locator('.tabs button:visible');
const duo = page => page.locator('#duo');
const choix = (page, vue) => page.locator(`#duo [data-v="${vue}"]`);
const photo = async (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});

for (const [lang, noms, jardin] of [
  ['fr', ['Mes fleurs', 'Ma sourate'], 'Jardin'],
  ['ar', ['أزهاري', 'سورتي'], 'حديقتي'],
])
  test(`le Jardin et la Sourate : un sélecteur commun, dans les deux sens (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, famille([enfant('k1', 'Enfant A')], {lang}));
    await expect(duo(page)).toBeHidden();
    await visibles(page).nth(2).click();
    await expect(duo(page).locator('button')).toHaveText(noms);
    await expect(choix(page, 'jardin')).toHaveAttribute('aria-current', 'page');
    const place = await duo(page).boundingBox();
    await photo(page, `duo-jardin-${lang}`);
    await choix(page, 'hashr').click();
    await expect(page.locator('#v-hashr')).toBeVisible();
    await expect(page).toHaveURL(/#hashr$/);
    await expect(choix(page, 'hashr')).toHaveAttribute('aria-current', 'page');
    await expect(choix(page, 'jardin')).not.toHaveAttribute('aria-current');
    await expect(actif(page)).toHaveText(jardin);
    expect(await duo(page).boundingBox()).toEqual(place);
    for (const b of await duo(page).locator('button').all())
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await photo(page, `duo-sourate-${lang}`);
    await page.setViewportSize({width: 1024, height: 768});
    await photo(page, `duo-tablette-${lang}`);
    // « retour » du navigateur, puis l'onglet du bas : le Jardin
    await page.goBack();
    await expect(page.locator('#v-jardin')).toBeVisible();
    await page.goForward();
    await expect(page.locator('#v-hashr')).toBeVisible();
    await choix(page, 'jardin').click();
    await expect(page.locator('#v-jardin')).toBeVisible();
    await choix(page, 'hashr').click();
    await actif(page).click();
    await expect(page.locator('#v-jardin')).toBeVisible();
    await visibles(page).first().click();
    await expect(duo(page)).toBeHidden();
    expect(erreurs).toEqual([]);
  });

/* D'un écran à l'autre, rien ne bouge : même bandeau, et la carte des chiffres au même endroit. */
for (const lang of ['fr', 'ar'])
  for (const [g, b] of [
    ['f', 3],
    ['f', 60],
    ['m', 60],
  ])
    test(`Jardin et Sourate : même bandeau, le dessin dans une carte (${lang}, ${g}, ${b} versets)`, async ({
      page,
    }) => {
      const k = enfant('k1', 'Enfant A', {
        reglages: {g, mem: {n: 2, a: 1, b}},
        jours: {[jour(22)]: journee({versets: 2})},
      });
      const erreurs = await ouvrir(page, famille([k], {lang}));
      await visibles(page).nth(2).click();
      const boite = s => page.locator(s).boundingBox();
      for (const [largeur, hauteur] of [
        [320, 640],
        [390, 844],
        [1024, 768],
      ]) {
        await page.setViewportSize({width: largeur, height: hauteur});
        await choix(page, 'jardin').click();
        const avant = [await boite('#duo'), await boite('#v-jardin .band'), await boite('#jfigs')];
        const fleurs = await boite('#garden');
        await photo(page, `carte-fleurs-${lang}-${g}-${b}-${largeur}`);
        await choix(page, 'hashr').click();
        const apres = [await boite('#duo'), await boite('#v-hashr .band'), await boite('#hs-figs')];
        expect(apres.slice(0, 2)).toEqual(avant.slice(0, 2));
        for (const cote of ['x', 'y', 'width']) expect(apres[2][cote]).toBe(avant[2][cote]);
        // le dessin a pris la place des fleurs, à la largeur de sa carte
        await expect(page.locator('#v-hashr .band .neck')).toHaveCount(0);
        const chiffres = apres[2],
          carte = await boite('.collier');
        expect(carte.y).toBeGreaterThanOrEqual(chiffres.y + chiffres.height);
        expect(carte.width).toBe(fleurs.width);
        await expect(page.locator('#neck2 .pe')).toHaveCount(b);
        await expect
          .poll(async () => Math.abs((await boite('#neck2 svg')).width - (await boite('#neck2')).width))
          .toBeLessThanOrEqual(1);
        await expect(page.locator('#hs-ar')).toBeVisible({visible: lang === 'fr'});
        // le sélecteur reste sur une ligne
        for (const t of await duo(page).locator('button').all())
          expect(await t.evaluate(e => e.scrollWidth <= e.clientWidth && e.clientHeight < 60)).toBe(true);
        await photo(page, `carte-sourate-${lang}-${g}-${b}-${largeur}`);
      }
      expect(erreurs).toEqual([]);
    });

test('enfant sans sourate : le Jardin sans sélecteur', async ({page}) => {
  const sans = enfant('k1', 'Enfant A', {reglages: {tasks: ['l', 'e']}});
  await ouvrir(page, famille([sans]), {hash: '#hashr'});
  await expect(page.locator('#v-aujourdhui')).toBeVisible();
  await onglet(page, 'jardin');
  await expect(duo(page)).toBeHidden();
});

for (const [lang, nom] of [
  ['fr', 'Défis'],
  ['ar', 'تحدياتي'],
])
  test(`l’onglet Défis apparaît avec le premier défi, et suit l’enfant affiché (${lang})`, async ({page}) => {
    await ouvrir(page, famille([enfant('k1', 'Enfant A'), enfant('k3', 'Enfant B')], {lang}));
    await page.locator('.kid').first().click();
    await expect(visibles(page)).toHaveCount(4);
    await page.evaluate(x => {
      window.__mv.store.fam.defis = x;
    }, DUEL);
    await onglet(page, 'jardin');
    await expect(visibles(page)).toHaveCount(5);
    await visibles(page).last().click();
    await expect(page.locator('#v-defis')).toBeVisible();
    await expect(actif(page)).toHaveText(nom);
    await photo(page, `defis-${lang}`);
    await page.click('#havb');
    await page.locator('.kid').nth(1).click();
    await expect(visibles(page)).toHaveCount(4);
  });

test('sur tablette, le rail de côté a les mêmes cinq entrées', async ({page}) => {
  await ouvrir(page, {...enCours(), fam: {defis: DUEL}});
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
