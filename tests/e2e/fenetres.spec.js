// Fenêtres : le curseur placé à l'ouverture ne doit pas gêner une saisie déjà commencée, et rien derrière une fenêtre
// ne s'atteint.
import {debutante, enfant, famille, jour} from '../fixtures/jeux.js';
import {choisirEnfant, espaceParent, fermer, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

/* Une fenêtre place le curseur un peu après son ouverture (80 ms, plus sur une tablette lente).
   À partir d'ici, ce retard dure jusqu'à placer(), qui dit combien de fenêtres attendaient. */
const retarder = page =>
  page.evaluate(() => {
    const vrai = window.setTimeout;
    const attente = [];
    window.setTimeout = (f, ms, ...reste) => (ms === 80 ? attente.push(f) : vrai(f, ms, ...reste));
    window.__placer = () => attente.splice(0).map(f => f()).length;
  });
const placer = page => page.evaluate(() => window.__placer());

/* Changer de langue rouvre la fenêtre du premier lancement. */
async function rouvrir(page, langue) {
  await choisirEnfant(page);
  if (langue === 'fr') await page.check('input[name="ob-lang"][value="ar"]', {force: true});
  await retarder(page);
  await page.check(`input[name="ob-lang"][value="${langue}"]`, {force: true});
}

for (const langue of ['fr', 'ar'])
  test(`premier lancement (${langue}) : le code en cours de saisie garde le curseur`, async ({page}) => {
    await ouvrir(page);
    await rouvrir(page, langue);
    await page.locator('#ob-pin').focus();
    await page.keyboard.type('12');
    expect(await placer(page)).toBe(1);
    await page.keyboard.type('34');
    await expect(page.locator('#ob-pin')).toBeFocused();
    await expect(page.locator('#ob-pin')).toHaveValue('1234');
  });

test('sans saisie, le curseur va toujours dans la fenêtre qui s’ouvre', async ({page}) => {
  await ouvrir(page);
  await rouvrir(page, 'ar');
  expect(await placer(page)).toBe(1);
  expect(await page.evaluate(() => document.querySelector('#shc').contains(document.activeElement))).toBe(
    true,
  );
});

/* Où mène le clavier : à chaque Tab, dans la fenêtre ouverte ou nulle part (la barre du navigateur). */
async function resteDedans(page, fenetre = '#sheet') {
  for (const touche of ['Tab', 'Shift+Tab'])
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(touche);
      const dehors = await page.evaluate(sel => {
        const a = document.activeElement;
        return a === document.body || a.closest(sel) ? null : a.outerHTML.slice(0, 120);
      }, fenetre);
      expect(dehors).toBeNull();
    }
}
/* Ce que le lecteur d'écran et le clavier ignorent. */
const inertes = page =>
  page.evaluate(() => ['.saut', 'main', '.tabs', '#essai'].map(s => document.querySelector(s).inert));
const FERME = [true, true, true, false]; // la bannière d'essai n'est jamais mise à l'écart
const OUVERT = [false, false, false, false];

for (const langue of ['fr', 'ar'])
  test(`« Tout effacer ? » (${langue}) : le fond est hors d’atteinte, le curseur revient au bouton`, async ({
    page,
  }) => {
    const erreurs = await ouvrir(page, {...debutante(), lang: langue});
    await espaceParent(page, 'reglages');
    await page.click('[data-act="reset"]');
    await expect(page.locator('#shc [data-act="reset-ok"]')).toBeVisible();
    expect(await inertes(page)).toEqual(FERME);
    await resteDedans(page);
    await page.keyboard.press('Escape');
    expect(await inertes(page)).toEqual(OUVERT);
    await expect(page.locator('[data-act="reset"]')).toBeFocused();
    expect(erreurs).toEqual([]);
  });

test('deux fenêtres l’une après l’autre : le curseur revient au rond du haut', async ({page}) => {
  const erreurs = await ouvrir(page, debutante());
  await page.click('#havb');
  await resteDedans(page);
  await page.click('.qui [data-act="qlang"][data-v="ar"]'); // la page se redessine
  await resteDedans(page);
  await page.click('.qui [data-act="parent"]');
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
  expect(await inertes(page)).toEqual(FERME);
  await resteDedans(page);
  await page.keyboard.press('Escape'); // le code abandonné ramène au choix
  await expect(page.locator('.qui')).toBeVisible();
  expect(await inertes(page)).toEqual(FERME);
  await resteDedans(page);
  await page.keyboard.press('Escape');
  expect(await inertes(page)).toEqual(OUVERT);
  await expect(page.locator('#havb')).toBeFocused();
  expect(erreurs).toEqual([]);
});

test('la mission repliée pendant la fenêtre reprend le curseur', async ({page}) => {
  const erreurs = await ouvrir(page, debutante());
  await page.click('[data-act="juz"]');
  await page.click('#shc [data-act="juz-t"][data-n="114"]');
  await resteDedans(page);
  await fermer(page);
  await expect(page.locator('#pan-j .pmod')).toBeFocused();
  expect(erreurs).toEqual([]);
});

test('la feuille à imprimer met aussi le fond hors d’atteinte', async ({page}) => {
  const enCours = enfant('k1', 'Enfant A', {reglages: {start: jour(19)}});
  const erreurs = await ouvrir(page, famille([enCours]));
  await espaceParent(page, 'plans');
  await page.click('[data-act="fiche"]');
  await expect(page.locator('#fiche')).toBeVisible();
  expect(await inertes(page)).toEqual(FERME);
  await resteDedans(page, '#fiche');
  await page.click('[data-act="fiche-fin"]');
  expect(await inertes(page)).toEqual(OUVERT);
  await expect(page.locator('[data-act="fiche"]')).toBeFocused();
  expect(erreurs).toEqual([]);
});
