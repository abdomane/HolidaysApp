// Normalisation des données lues : rapport à la restauration, catalogue de départ conservé au rechargement.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {creerProfil, espaceParent, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const restaurer = async (page, donnees) => {
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', JSON.stringify(donnees));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
};

for (const [lang, saine, abimee] of [
  ['fr', 'Sauvegarde restaurée', 'corrigée'],
  ['ar', 'تم استرجاع النسخة الاحتياطية', 'تصحيح'],
])
  test(`restaurer une sauvegarde abîmée : le message dit combien de valeurs ont été corrigées (${lang})`, async ({
    page,
  }) => {
    const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
    const erreurs = await ouvrir(page, {...famille([k]), lang});
    await restaurer(page, {...famille([k]), lang});
    await expect(page.locator('#toast')).toContainText(saine);
    await expect(page.locator('#toast')).not.toContainText(abimee);
    const abime = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}, bonus: 123456});
    await page.waitForTimeout(2600); // le message précédent s'efface
    await restaurer(page, {...famille([abime]), lang});
    await expect(page.locator('#toast')).toContainText(saine);
    await expect(page.locator('#toast')).toContainText(abimee);
    expect(erreurs).toEqual([]);
  });

test('les bonnes actions de départ sont encore là après un rechargement', async ({page}) => {
  const erreurs = await ouvrir(page);
  await creerProfil(page);
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-ba [data-act="ba-ask"]')).toHaveCount(3);
  await page.reload();
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-ba [data-act="ba-ask"]')).toHaveCount(3);
  expect(erreurs).toEqual([]);
});
