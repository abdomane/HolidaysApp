// Fenêtres : le curseur placé à l'ouverture ne doit pas gêner une saisie déjà commencée.
import {expect, test} from '@playwright/test';
import {choisirEnfant, ouvrir} from '../support/app.js';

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
