// Audit du 2026-12-25, constat 4 : en arabe, le signe reste devant son nombre (« -5 », et non « 5- »).
import {INSTANT, defi, enCours, jour} from '../fixtures/jeux.js';
import {espaceParent, onglet, ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, ouvrirEnfant, serveurParent} from '../support/serveur-parent.js';
import {signes} from '../support/signes.js';
import {expect, test} from '../support/test.js';

/* Des malus qui comptent, des pièces gagnées, une habitude validée et un défi : de quoi montrer des signes. */
function jeu(lang) {
  const d = enCours();
  const k = d.kids[0];
  k.ba = {
    list: [],
    req: [],
    got: [{id: 'action00001', t: 'Ranger', k: '', n: 3, at: INSTANT}],
    conv: [],
    creq: [],
  };
  d.fam.defis = {defi00000001: defi('defi00000001', 'c', [k.gid], {d1: jour(19)})};
  return {...d, lang, mco: {c: 1, u: 1}};
}
const bon = async (page, selecteur) => {
  const {faux, vus} = await signes(page, selecteur);
  expect(faux).toEqual([]);
  expect(vus).toBeGreaterThan(0);
};

for (const lang of ['fr', 'ar']) {
  test(`résultats, malus du parent et bilan : le signe devant le nombre (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    await bon(page, '#tr-earn');
    await bon(page, '#v-tresor');
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/signes-${lang}.png`, fullPage: true});
    await espaceParent(page, 'defis');
    await bon(page, '#c-malus');
    await bon(page, '#v-parent');
    expect(erreurs).toEqual([]);
  });

  test(`téléphone du parent : ce qu’une demande rapporte (${lang})`, async ({page}) => {
    await serveurParent(page, {copies: enfants().map(k => ligne(k))});
    await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    await ouvrirEnfant(page);
    await bon(page, '#sf-body');
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/signes-tel-${lang}.png`, fullPage: true});
  });
}
