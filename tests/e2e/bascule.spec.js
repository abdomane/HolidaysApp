// La tablette de la famille : passer d'un enfant à l'autre, et de l'enfant au parent, sans se tromper d'espace.
import {enfant, famille} from '../fixtures/jeux.js';
import {composer, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const COULEURS = ['rasp', 'ocean'];
const jeu = (n = 2, lang = 'fr', plus = {}) => ({
  ...famille(
    Array.from({length: n}, (_, i) =>
      enfant(`k${i + 1}`, `Enfant ${'ABCDEFGH'[i]}`, {reglages: {theme: COULEURS[i % 2]}}),
    ),
  ),
  lang,
  ...plus,
});
const rond = page => page.locator('#havb');
const choix = page => page.locator('#shc .qui');
const cartes = page => choix(page).locator('[data-act="kid"]');
const versParent = page => choix(page).locator('[data-act="parent"]');
const parent = page => page.locator('#v-parent');
const missions = page => page.locator('#v-aujourdhui');
const rendre = page => page.locator('[data-act="rendre"]');
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const photo = async (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});
async function entrer(page) {
  if (!(await choix(page).isVisible())) await rond(page).click();
  await versParent(page).click();
  await composer(page);
  await expect(parent(page)).toBeVisible();
}

const TEXTES = {
  fr: ['Qui utilise la tablette ?', 'Parent', 'Avec le code', 'Rendre la tablette aux enfants'],
  ar: ['من يستعمل اللوحة؟', 'أحد الوالدين', 'بالرمز', 'إعادة اللوحة إلى الأطفال'],
};
for (const lang of ['fr', 'ar'])
  test(`l’enfant, la page de choix, le parent, puis le retour (${lang})`, async ({page}) => {
    const [titre, nomParent, code, retour] = TEXTES[lang];
    const erreurs = await ouvrir(page, jeu(2, lang));
    await expect(choix(page)).toBeVisible();
    await expect(page.locator('#sht')).toHaveText(titre);
    await expect(cartes(page)).toHaveText([/Enfant A$/, /Enfant B$/]);
    await expect(versParent(page).locator('b')).toHaveText(nomParent);
    await expect(versParent(page).locator('small')).toHaveText(code);
    await photo(page, `qui-${lang}`);
    await cartes(page).nth(1).click();
    await expect(missions(page)).toBeVisible();
    await expect(rond(page)).toContainText('Enfant B');
    await expect.poll(async () => (await lire(page)).cur).toBe('k2');
    await photo(page, `enfant-${lang}`);
    await entrer(page);
    await expect(rond(page)).toBeHidden();
    await expect(rendre(page)).toHaveText(retour);
    await photo(page, `parent-${lang}`);
    await rendre(page).click();
    await expect(parent(page)).toBeHidden();
    await expect(choix(page)).toBeVisible();
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    expect(erreurs).toEqual([]);
  });

test('un seul enfant : ses missions au démarrage et au retour, et le rond toujours là', async ({page}) => {
  await ouvrir(page, jeu(1));
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(rond(page)).toContainText('Enfant A');
  await rond(page).click();
  await expect(cartes(page)).toHaveCount(1);
  await cartes(page).click();
  await expect(missions(page)).toBeVisible();
  await entrer(page);
  await rendre(page).click();
  await expect(missions(page)).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
});

for (const [l, h] of [
  [390, 844],
  [1024, 768],
])
  test(`huit enfants tiennent à l’écran, avec le parent en bas (${l} × ${h})`, async ({page}) => {
    await ouvrir(page, jeu(8, 'ar'));
    await page.setViewportSize({width: l, height: h});
    await expect(cartes(page)).toHaveCount(8);
    for (const c of await cartes(page).all()) await expect(c).toBeInViewport({ratio: 1});
    await expect(versParent(page)).toBeInViewport({ratio: 1});
    const bas = await cartes(page).last().boundingBox();
    expect((await versParent(page).boundingBox()).y).toBeGreaterThan(bas.y + bas.height);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `huit-${l}`);
  });

test('le rond reste visible sur chaque écran de l’enfant, même en bas de page', async ({page}) => {
  await ouvrir(page, jeu(1));
  for (const vue of ['aujourdhui', 'habitudes', 'jardin', 'tresor', 'hashr']) {
    await onglet(page, vue);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(rond(page)).toBeInViewport({ratio: 1});
  }
  await photo(page, 'rond-en-bas');
});

test('annuler le code ramène à la page de choix', async ({page}) => {
  await ouvrir(page, jeu(2));
  await cartes(page).first().click();
  for (const annuler of [() => page.click('#shx'), () => page.keyboard.press('Escape')]) {
    await rond(page).click();
    await versParent(page).click();
    await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
    await annuler();
    await expect(choix(page)).toBeVisible();
    await cartes(page).first().click();
    await expect(missions(page)).toBeVisible();
  }
});

for (const n of [1, 2])
  test(`le « retour » du navigateur ne rouvre pas l’espace parent (${n} enfant)`, async ({page}) => {
    await ouvrir(page, jeu(n));
    if (n > 1) await cartes(page).first().click();
    await onglet(page, 'jardin');
    await entrer(page);
    await rendre(page).click();
    if (n > 1) await cartes(page).first().click();
    await expect(missions(page)).toBeVisible();
    await page.goBack();
    await expect(page.locator('#v-jardin')).toBeVisible();
    await expect(parent(page)).toBeHidden();
    await expect(page.locator('#sheet')).toBeHidden();
  });

test('« retour » depuis l’espace parent le referme, et « suivant » ne le rouvre pas', async ({page}) => {
  await ouvrir(page, jeu(1));
  await onglet(page, 'jardin');
  await entrer(page);
  await page.goBack();
  await expect(page.locator('#v-jardin')).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/#jardin$/);
  await expect(parent(page)).toBeHidden();
  await expect(page.locator('#sheet')).toBeHidden();
  await rond(page).click();
  await versParent(page).click();
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
});

test('« retour » ferme la page de choix ouverte par le rond', async ({page}) => {
  await ouvrir(page, jeu(2));
  await cartes(page).first().click();
  await onglet(page, 'jardin');
  await rond(page).click();
  await page.goBack();
  await expect(choix(page)).toBeHidden();
  await expect(missions(page)).toBeVisible();
});

test('l’application démarre côté enfant, même si le parent l’utilisait', async ({page}) => {
  await ouvrir(page, jeu(2));
  await entrer(page);
  await page.reload();
  await expect(choix(page)).toBeVisible();
  await expect(parent(page)).toBeHidden();
  await expect(page).toHaveURL(/#aujourdhui$/);
});

test('recharger pour une mise à jour garde l’enfant, son écran et ce qu’il écrivait', async ({page}) => {
  await ouvrir(page, jeu(2));
  await cartes(page).nth(1).click();
  await page.fill('#l-in', 'Le petit chat');
  const maj = () =>
    Promise.all([
      page.waitForEvent('load'),
      page.evaluate(() => {
        document.getElementById('maj').hidden = false;
        document.querySelector('[data-act="maj-ok"]').click();
      }),
    ]);
  await maj();
  await expect(missions(page)).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(rond(page)).toContainText('Enfant B');
  await expect(page.locator('#l-in')).toHaveValue('Le petit chat');
  await onglet(page, 'jardin');
  await maj();
  await expect(page.locator('#v-jardin')).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
  // l'espace parent, lui, ne se rouvre pas
  await entrer(page);
  await maj();
  await expect(choix(page)).toBeVisible();
  // un rechargement ordinaire repart de la page de choix
  await cartes(page).first().click();
  await page.reload();
  await expect(choix(page)).toBeVisible();
});

test('revenir à une autre fenêtre y retrouve son enfant et son écran', async ({page, context}) => {
  const masquer = (p, cachee) =>
    p.evaluate(h => {
      Object.defineProperty(document, 'hidden', {value: h, configurable: true});
      document.dispatchEvent(new Event('visibilitychange'));
    }, cachee);
  await ouvrir(page, jeu(2));
  await cartes(page).first().click();
  await onglet(page, 'habitudes');
  await masquer(page, true);
  const autre = await context.newPage();
  await ouvrir(autre);
  await cartes(autre).nth(1).click();
  await expect.poll(async () => (await lire(autre)).cur).toBe('k2');
  await masquer(autre, true);
  await Promise.all([page.waitForEvent('load'), masquer(page, false)]);
  await expect(page.locator('#v-habitudes')).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(rond(page)).toContainText('Enfant A');
});

test('au clavier : le rond, le titre annoncé, puis Échap rend la main au rond', async ({page}) => {
  await ouvrir(page, jeu(2));
  await expect(page.locator('#sht')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cartes(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(rond(page)).toHaveAccessibleName('Enfant A : changer de personne');
  await rond(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sht')).toBeFocused();
  // ce qui est derrière n'est ni atteint au clavier, ni lu
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(rond(page)).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
});

test('ni sourate ni défi : quatre onglets', async ({page}) => {
  const d = jeu(1);
  d.kids[0].s.tasks = ['l', 'e'];
  await ouvrir(page, d);
  await expect(page.locator('.tabs button:visible')).toHaveCount(4);
  await entrer(page);
});

for (const lang of ['fr', 'ar'])
  test(`grande tablette : le rond, le choix et le retour (${lang})`, async ({page}) => {
    await ouvrir(page, jeu(3, lang));
    await page.setViewportSize({width: 1024, height: 768});
    await photo(page, `qui-tablette-${lang}`);
    await cartes(page).first().click();
    await photo(page, `enfant-tablette-${lang}`);
    await entrer(page);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(rendre(page)).toBeInViewport({ratio: 1});
    await photo(page, `parent-tablette-${lang}`);
  });

/* La langue se choisit sur la page des profils : la page change tout de suite, sans se fermer ni choisir quelqu'un. */
for (const n of [1, 2, 8])
  for (const largeur of [320, 390])
    test(`choisir la langue avec ${n} enfant(s), à ${largeur} px`, async ({page}) => {
      const erreurs = await ouvrir(page, jeu(n));
      await page.setViewportSize({width: largeur, height: 844});
      if (n === 1) await rond(page).click(); // un seul enfant : pas de page au démarrage
      await expect(choix(page)).toBeVisible();
      const langue = v => choix(page).locator(`[data-act="qlang"][data-v="${v}"]`);
      await expect(choix(page).locator('[data-act="qlang"]')).toHaveText(['Français', 'العربية']);
      const verifier = async (v, sens) => {
        await expect(page.locator('html')).toHaveAttribute('dir', sens);
        await expect(page.locator('#sht')).toHaveText(TEXTES[v][0]);
        await expect(langue(v)).toHaveAttribute('aria-pressed', 'true');
        await expect(langue(v === 'fr' ? 'ar' : 'fr')).toHaveAttribute('aria-pressed', 'false');
        await expect(cartes(page)).toHaveCount(n);
        expect((await lire(page)).cur).toBe('k1');
        expect(await deborde(page)).toBeLessThanOrEqual(0);
        for (const b of await choix(page).locator('[data-act="qlang"]').all()) {
          await expect(b.locator('svg.drap')).toBeVisible();
          const {width, height} = await b.boundingBox();
          expect(Math.min(width, height)).toBeGreaterThanOrEqual(48);
        }
        await langue('fr').scrollIntoViewIfNeeded();
        await photo(page, `langue-${n}-${v}-${largeur}`);
      };
      await verifier('fr', 'ltr');
      await langue('ar').click();
      await verifier('ar', 'rtl');
      await expect(langue('ar')).toBeFocused();
      // au clavier : le bouton voisin, puis Entrée
      await page.keyboard.press('Shift+Tab');
      await expect(langue('fr')).toBeFocused();
      await page.keyboard.press('Enter');
      await verifier('fr', 'ltr');
      await expect(langue('fr')).toBeFocused();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      await verifier('ar', 'rtl');
      // la langue reste après le choix de l'enfant, et la page se comporte comme avant
      if (n === 1) {
        await page.keyboard.press('Escape');
        await expect(rond(page)).toBeFocused();
      } else await cartes(page).first().click();
      await expect(missions(page)).toBeVisible();
      await expect.poll(async () => (await lire(page)).lang).toBe('ar');
      await expect(page.locator('#barre svg.drap')).toHaveCount(0);
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      await photo(page, `langue-missions-${n}-${largeur}`);
      expect(erreurs).toEqual([]);
    });
