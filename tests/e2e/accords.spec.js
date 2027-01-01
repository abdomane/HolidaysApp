// Audit du 2026-12-25, constat 5 : « 1 mission faite », et non « 1 mission faites ».
import {enCours} from '../fixtures/jeux.js';
import {onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

/* La tâche libre « Sport » a été faite un jour ; les autres missions, plusieurs. */
const TEXTES = {fr: '1 mission faite', ar: 'مهمة واحدة'};

for (const [lang, une] of Object.entries(TEXTES)) {
  test(`une mission s’accorde au singulier dans le détail des étoiles (${lang})`, async ({page}) => {
    await ouvrir(page, {...enCours(), lang});
    await onglet(page, 'tresor');
    const detail = page.locator('#tr-st .dtl li', {hasText: 'Sport'}).locator('small');
    await expect(detail).toHaveText(une);
    if (lang === 'fr') await expect(page.locator('#tr-st .dtl')).toContainText(/\d missions faites/);
  });
}
