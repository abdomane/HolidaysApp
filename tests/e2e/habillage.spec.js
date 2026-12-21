import {expect, test} from '@playwright/test';
import {enCours} from '../fixtures/jeux.js';
import {fermer, ouvrir} from '../support/app.js';

for (const lang of ['fr', 'ar'])
  test(`habillage : le hibou ne cache rien et le bouton central est en relief (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...enCours(), lang});
    await fermer(page);
    const hibou = await page.locator('#v-aujourdhui .mascotte').boundingBox();
    const pastille = await page.locator('#hrecit').boundingBox();
    expect(hibou).not.toBeNull();
    // aucune intersection entre le hibou et la pastille de récitation, dans les deux sens d'écriture
    const croise =
      hibou.x < pastille.x + pastille.width &&
      pastille.x < hibou.x + hibou.width &&
      hibou.y < pastille.y + pastille.height &&
      pastille.y < hibou.y + hibou.height;
    expect(croise).toBe(false);
    const centre = await page.locator('.tabs [data-v="jardin"] svg').boundingBox();
    const autre = await page.locator('.tabs [data-v="tresor"] svg').boundingBox();
    expect(centre.y).toBeLessThan(autre.y - 20);
    expect(erreurs).toEqual([]);
  });
