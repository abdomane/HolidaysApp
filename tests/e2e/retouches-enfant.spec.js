// Retouches de l'audit côté enfant : la phrase de la période dans l'en-tête (2) ; la bande des étoiles, la même sur les
// trois onglets des Résultats, et le détail des étoiles replié (7).
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {fermer, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const MOTS = {
  fr: {phrase: /Belle fin d’année/, gains: /D’où viennent mes étoiles/, totaux: 'Gagnées en tout'},
  ar: {phrase: /نهاية سنة سعيدة/, gains: /من أين جاءت نجومي/, totaux: 'المجموع المكتسب'},
};
const jeu = (lang, {c = 0, g = 'f', mem, versets = 3} = {}) => {
  const k = enfant('k1', lang === 'fr' ? 'Enfant A' : 'سلمى', {
    reglages: {g, ...(mem ? {mem} : {})},
    jours: {[jour(22)]: journee({versets}), [jour(23)]: journee({versets: 0})},
    bonus: 4,
  });
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 3)}}};
  return famille([k], {lang, deco: 'hiver', fam, mco: {c, u: 1}});
};
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const boite = (page, s) => page.locator(s).boundingBox();
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});

for (const lang of ['fr', 'ar']) {
  const T = MOTS[lang];

  for (const g of ['f', 'm'])
    test(`missions : la phrase de saison est dans l’en-tête (${lang}, ${g})`, async ({page}) => {
      const erreurs = await ouvrir(page, jeu(lang, {g}));
      await fermer(page);
      await expect(page.locator('#v-aujourdhui .band #periode')).toHaveText(T.phrase);
      const phrase = await boite(page, '#periode');
      const bande = await boite(page, '#v-aujourdhui .band');
      expect(phrase.y + phrase.height).toBeLessThanOrEqual(bande.y + bande.height);
      // les missions commencent plus haut qu'avec le collier ou la médaille (640 px avec les mêmes éléments)
      expect((await boite(page, '#panels')).y).toBeLessThan(520);
      await photo(page, `2-${lang}-${g}`);
      await page.setViewportSize({width: 320, height: 640});
      await expect.poll(() => deborde(page)).toBeLessThanOrEqual(0);
      expect(erreurs).toEqual([]);
    });

  for (const c of [0, 1])
    test(`résultats : la bande des étoiles ne change pas d’un onglet à l’autre, détail replié (${lang}, malus ${c})`, async ({
      page,
    }) => {
      const erreurs = await ouvrir(page, jeu(lang, {c}));
      await onglet(page, 'tresor');
      await expect(page.locator('#tr-st .dtb')).toContainText(T.totaux);
      await expect(page.locator('#tr-st .dtl')).toBeHidden();
      await photo(page, `7-resultats-${lang}-${c}`);
      await page.locator('#tr-gains summary').click();
      await expect(page.locator('#tr-st .dtl')).toBeVisible();
      for (const n of [2, 3]) {
        await page.click(`#tr-o${n}`);
        await expect(page.locator('#tr-n')).toBeVisible();
        await expect(page.locator('#tr-c')).toBeVisible();
        // le malus suit le coefficient, sur les trois onglets
        await expect(page.locator('#tr-m')).toBeVisible({visible: c > 0});
        expect(await deborde(page)).toBeLessThanOrEqual(0);
        await photo(page, `7-onglet${n}-${lang}-${c}`);
      }
      // de retour sur « Résultats », le détail est resté ouvert
      await page.click('#tr-o1');
      await expect(page.locator('#tr-st .dtl')).toBeVisible();
      // même place, même taille, mêmes textes et mêmes images sur les trois onglets
      const mesurer = () =>
        page.locator('.trs, .trs .trbig, .trs b, .trs span, .trs svg, .trs img').evaluateAll(l =>
          l
            .filter(e => e.offsetParent !== null || e.getClientRects().length)
            .map(e => {
              const {x, y, width, height} = e.getBoundingClientRect();
              return [x, y + scrollY, width, height, parseFloat(getComputedStyle(e).fontSize)];
            }),
        );
      for (const [largeur, hauteur] of [
        [320, 640],
        [390, 844],
        [1100, 800],
      ]) {
        await page.setViewportSize({width: largeur, height: hauteur});
        await page.click('#tr-o1');
        const modele = await mesurer();
        for (const n of [2, 3]) {
          await page.click(`#tr-o${n}`);
          const mesures = await mesurer();
          expect(mesures).toHaveLength(modele.length);
          mesures.flat().forEach((v, i) => expect(Math.abs(v - modele.flat()[i])).toBeLessThanOrEqual(1));
        }
      }
      expect(erreurs).toEqual([]);
    });
}

for (const g of ['f', 'm'])
  for (const [b, largeur] of [
    [1, 320],
    [4, 390],
    [60, 390],
    [4, 600],
  ])
    test(`le dessin de la sourate reste entier (${g}, ${b} versets, ${largeur} px)`, async ({page}) => {
      await ouvrir(page, jeu('fr', {g, mem: {n: 2, a: 1, b}, versets: 1}));
      await page.setViewportSize({width: largeur, height: 844});
      await page.reload();
      await onglet(page, 'hashr');
      await expect(page.locator('#neck2 .pe')).toHaveCount(b);
      const depasse = await page.locator('#neck2 svg').evaluate(e => {
        const r = e.getBBox();
        return r.y + r.height > e.height.baseVal.value;
      });
      expect(depasse).toBe(false);
      await photo(page, `2-versets-${g}-${b}-${largeur}`);
    });
