import {expect, test} from '@playwright/test';
import {enCours} from '../fixtures/jeux.js';
import {fermer, ouvrir} from '../support/app.js';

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
    await page.click('.tabs [data-v="hashr"]');
    await expect(page.locator('#neck2 svg')).toHaveAttribute('aria-label', attendu);
    expect(erreurs).toEqual([]);
  });
}
