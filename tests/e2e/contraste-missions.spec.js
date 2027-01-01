// Audit du 2026-12-25, constat 9 : le texte blanc des missions se lit (contraste d'au moins 4,5), dans tous les thèmes.
import {THEMES} from '../../src/data/themes.js';
import {enfant, famille} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

/* Le contraste, au sens du WCAG, entre le texte d'un élément et son fond uni. */
const contraste = locator =>
  locator.evaluate(el => {
    const lum = couleur => {
      const [r, g, b] = couleur.match(/[\d.]+/g).map(x => {
        const c = x / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const s = getComputedStyle(el);
    if (s.backgroundImage !== 'none') return 0;
    const [a, b] = [lum(s.color), lum(s.backgroundColor)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });

const CIBLES = {
  '« Ajouter » une histoire': '.m-l .addb',
  'la page choisie': '.m-e .pgb[aria-pressed="true"]',
  'le choix d’anglais coché': '.m-a .chip[aria-pressed="true"]',
};

for (const theme of Object.keys(THEMES))
  test(`texte blanc des missions lisible, thème ${theme}`, async ({page}) => {
    await ouvrir(page, famille([enfant('k1', 'Enfant A', {reglages: {theme}})]));
    await page.click('.m-e .pgb[data-n="2"]');
    await page.locator('.m-a .chip').first().click();
    for (const [quoi, selecteur] of Object.entries(CIBLES)) {
      const cible = page.locator(selecteur).first();
      // la couleur arrive avec une courte transition
      await expect.poll(() => contraste(cible), {message: quoi}).toBeGreaterThanOrEqual(4.5);
    }
    if (process.env.VUE && theme === 'rasp')
      await page.screenshot({path: `${process.env.VUE}/contraste.png`, fullPage: true});
  });
