// Audit du 2026-12-25, constat 12 : « Sport : 1 jour » au lieu de « 1 Sport (jour) », au Jardin et au Bilan.
import {enCours} from '../fixtures/jeux.js';
import {espaceParent, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const TEXTES = {fr: 'Sport : 1 jour', ar: 'Sport: يوم واحد'};
const photo = async (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, fullPage: true});

for (const [lang, attendu] of Object.entries(TEXTES)) {
  test(`une tâche libre se lit « nom : jours », au Jardin et au Bilan (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...enCours(), lang});
    await onglet(page, 'jardin');
    await expect(page.locator('#jfigs .fig', {hasText: 'Sport'})).toHaveText(attendu);
    await photo(page, `sport-jardin-${lang}`);
    await espaceParent(page, 'bilan');
    await expect(page.locator('#v-parent .pf', {hasText: 'Sport'})).toHaveText(attendu);
    await photo(page, `sport-bilan-${lang}`);
    expect(erreurs).toEqual([]);
  });
}
