import {expect, test} from '@playwright/test';
import {enCours} from '../fixtures/jeux.js';
import {fermer, onglet, ouvrir} from '../support/app.js';

for (const [genre, attendu] of [
  ['m', /Médaille de la sourate Al-.?Hashr : \d+ versets appris sur 24/],
  ['f', /24 perles/],
]) {
  test(`dessin de la sourate selon le profil (${genre})`, async ({page}) => {
    const donnees = enCours();
    for (const k of donnees.kids) k.s.g = genre;
    const erreurs = await ouvrir(page, donnees);
    await fermer(page);
    await expect(page.locator('#neck1 svg')).toHaveAttribute('aria-label', attendu);
    await onglet(page, 'hashr');
    await expect(page.locator('#neck2 svg')).toHaveAttribute('aria-label', attendu);
    // sur la carte claire, un verset appris se distingue : doré sur la médaille, plein sur le collier
    const fond = s =>
      page
        .locator(s)
        .first()
        .evaluate(e => getComputedStyle(e).fill);
    expect(await fond('#neck2 .pe.has .pb')).toBe(genre === 'm' ? 'url("#gGold")' : 'rgb(200, 23, 93)');
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/z-${genre}.png`});
    expect(erreurs).toEqual([]);
  });
}
