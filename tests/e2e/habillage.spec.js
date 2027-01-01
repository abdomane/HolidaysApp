import {enCours} from '../fixtures/jeux.js';
import {fermer, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

for (const lang of ['fr', 'ar'])
  test(`le hibou guide vers la mission à faire, en tête, et les onglets sont alignés (${lang})`, async ({
    page,
  }) => {
    const erreurs = await ouvrir(page, {...enCours(), lang});
    await fermer(page);
    // un seul hibou, dans la carte « à faire maintenant », juste sous un en-tête court
    await expect(page.locator('#v-aujourdhui .mascotte')).toHaveCount(0);
    const hibou = await page.locator('#focus .fh').boundingBox();
    const bande = await page.locator('#v-aujourdhui .band').boundingBox();
    const carte = await page.locator('#focus').boundingBox();
    const jour = await page.locator('#dayhead').boundingBox();
    expect(carte.y).toBeLessThan(jour.y);
    // la mission à faire se voit sans faire défiler, au-dessus de la barre
    expect(carte.y + carte.height).toBeLessThan((await page.locator('.tabs').boundingBox()).y);
    // le hibou reste sous la bande, dans les deux sens d'écriture
    expect(hibou.y).toBeGreaterThanOrEqual(bande.y + bande.height);
    const icones = await page
      .locator('.tabs button:visible svg')
      .evaluateAll(l => l.map(e => e.getBoundingClientRect()).map(r => [Math.round(r.y), r.width]));
    expect(icones).toHaveLength(4);
    expect(new Set(icones.map(String)).size).toBe(1);
    expect(erreurs).toEqual([]);
  });
