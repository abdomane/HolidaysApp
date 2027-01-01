// Passage des données à la version actuelle : copie de secours, rien d'ajouté en félicitations, étoiles inchangées.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {CLE, fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

test('des données de la version 2 sont copiées à part et migrées sans fête', async ({page}) => {
  const k = enfant('k1', 'Enfant A', {
    jours: {[jour(19)]: journee({sourates: 20})},
    seen: ['perle1'],
  });
  const avant = JSON.stringify(famille([k]));
  const erreurs = await ouvrir(page, avant);
  await expect(page.locator('#hstars')).toBeVisible();
  await expect(async () => {
    const copie = await page.evaluate(() => localStorage.getItem('mesVacances.avantPlans'));
    expect(copie).toBe(avant);
  }).toPass();
  await fermer(page);
  // 20 sourates révisées en un jour : badge atteint, mais déjà acquis à la mise à jour, donc sans fenêtre
  await expect(page.locator('#sheet')).toBeHidden();
  const donnees = await lire(page);
  expect(donnees.v).toBe(4);
  expect(donnees.kids[0].pl).toEqual([]);
  expect(donnees.kids[0].s.pid).toMatch(/^[A-Za-z0-9]{4,40}$/);
  expect(donnees.kids[0].seen).toContain('rev20');
  expect(erreurs).toEqual([]);
  // Les données déjà migrées ne sont pas recopiées par-dessus la copie de secours.
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('mesVacances.avantPlans'))).toBe(avant);
  expect(await page.evaluate(c => JSON.parse(localStorage.getItem(c)).v, CLE)).toBe(4);
});
