import {expect, test} from '@playwright/test';
import {enCours} from '../fixtures/jeux.js';
import {fermer, ouvrir} from '../support/app.js';

for (const lang of ['fr', 'ar'])
  test(`habillage : le hibou guide vers la mission à faire, en tête, et les cinq onglets sont alignés (${lang})`, async ({
    page,
  }) => {
    const erreurs = await ouvrir(page, {...enCours(), lang});
    await fermer(page);
    // un seul hibou, dans la carte « à faire maintenant », juste sous un en-tête court
    await expect(page.locator('#v-aujourdhui .mascotte')).toHaveCount(0);
    const hibou = await page.locator('#focus .fh').boundingBox();
    const pastille = await page.locator('#hrecit').boundingBox();
    const carte = await page.locator('#focus').boundingBox();
    const jour = await page.locator('#dayhead').boundingBox();
    expect(carte.y).toBeLessThan(jour.y);
    // la mission à faire se voit sans faire défiler, au-dessus de la barre
    expect(carte.y + carte.height).toBeLessThan((await page.locator('.tabs').boundingBox()).y);
    // aucune intersection entre le hibou et la pastille de récitation, dans les deux sens d'écriture
    const croise =
      hibou.x < pastille.x + pastille.width &&
      pastille.x < hibou.x + hibou.width &&
      hibou.y < pastille.y + pastille.height &&
      pastille.y < hibou.y + hibou.height;
    expect(croise).toBe(false);
    const icones = await page
      .locator('.tabs svg')
      .evaluateAll(l => l.map(e => e.getBoundingClientRect()).map(r => [Math.round(r.y), r.width]));
    expect(icones).toHaveLength(5);
    expect(new Set(icones.map(String)).size).toBe(1);
    expect(erreurs).toEqual([]);
  });
