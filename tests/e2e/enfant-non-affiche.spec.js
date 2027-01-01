// Les calculs faits pour un enfant qui n'est pas à l'écran ne doivent pas se mélanger avec ceux de l'autre.
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

test('badges, étoiles et malus restent propres à chaque enfant', async ({page}) => {
  const lecteur = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  const ecrivain = enfant('k2', 'Enfant B', {jours: {[jour(19)]: {e: {p: 10}, tk: ['e']}}});
  const fam = {malus: {[ecrivain.gid]: {mal0000001: malus('mal0000001', 2)}}};
  await ouvrir(page, famille([lecteur, ecrivain], {fam, mco: {c: 1, u: 1}}));
  await page.locator('.kid').nth(0).click();

  await expect(async () => {
    const [a, b] = (await lire(page)).kids;
    expect(a.seen).toContain('perle1');
    expect(a.seen).not.toContain('plume');
    expect(b.seen).toContain('plume');
    expect(b.seen).not.toContain('perle1');
  }).toPass();

  // Enfant A : 5 missions + 2. Enfant B : 1 mission + 2, moins un malus de 2.
  await fermer(page);
  await expect(page.locator('#hstars')).toContainText('7');
  await page.click('#havb');
  await page.locator('.kid').nth(1).click();
  await expect(page.locator('#hstars')).toContainText('1');
});
