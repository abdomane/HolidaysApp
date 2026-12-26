// Retouches de l'audit côté enfant : la phrase de la période dans l'en-tête et un dessin moins haut (2) ; les
// compteurs réduits sur « Récompenses » et « Badges », et le détail des étoiles replié (7).
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {fermer, onglet, ouvrir} from '../support/app.js';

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
    test(`missions : la phrase de saison est dans l’en-tête, le dessin est moins haut (${lang}, ${g})`, async ({
      page,
    }) => {
      const erreurs = await ouvrir(page, jeu(lang, {g}));
      await fermer(page);
      await expect(page.locator('#v-aujourdhui .band #periode')).toHaveText(T.phrase);
      const phrase = await boite(page, '#periode');
      const dessin = await boite(page, '#neck1 svg');
      expect(phrase.y + phrase.height).toBeLessThanOrEqual(dessin.y);
      expect(dessin.height).toBeLessThanOrEqual(125);
      // les missions commencent plus haut qu'avant (685 px avec les mêmes éléments)
      expect((await boite(page, '#panels')).y).toBeLessThan(640);
      await photo(page, `2-${lang}-${g}`);
      await page.setViewportSize({width: 320, height: 640});
      // le collier et la médaille se redessinent juste après (ResizeObserver) : on attend leur nouvelle largeur
      await expect.poll(() => deborde(page)).toBeLessThanOrEqual(0);
      expect(erreurs).toEqual([]);
    });

  for (const c of [0, 1])
    test(`résultats : compteurs réduits et détail replié (${lang}, malus ${c})`, async ({page}) => {
      const erreurs = await ouvrir(page, jeu(lang, {c}));
      await onglet(page, 'tresor');
      const carte = async () => (await boite(page, '.trs')).height;
      const grande = await carte();
      await expect(page.locator('#tr-st .dtb')).toContainText(T.totaux);
      await expect(page.locator('#tr-st .dtl')).toBeHidden();
      await photo(page, `7-resultats-${lang}-${c}`);
      await page.locator('#tr-gains summary').click();
      await expect(page.locator('#tr-st .dtl')).toBeVisible();
      for (const n of [2, 3]) {
        await page.click(`#tr-o${n}`);
        expect(await carte()).toBeLessThan(grande * 0.65);
        await expect(page.locator('#tr-n')).toBeVisible();
        await expect(page.locator('#tr-c')).toBeVisible();
        // le malus suit le coefficient, sur la carte réduite comme sur la grande
        await expect(page.locator('#tr-m')).toBeVisible({visible: c > 0});
        expect(await deborde(page)).toBeLessThanOrEqual(0);
        await photo(page, `7-onglet${n}-${lang}-${c}`);
      }
      // de retour sur « Résultats », la grande carte revient et le détail est resté ouvert
      await page.click('#tr-o1');
      expect(await carte()).toBe(grande);
      await expect(page.locator('#tr-st .dtl')).toBeVisible();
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
    test(`le petit dessin reste entier (${g}, ${b} versets, ${largeur} px)`, async ({page}) => {
      await ouvrir(page, jeu('fr', {g, mem: {n: 2, a: 1, b}, versets: 1}));
      await page.setViewportSize({width: largeur, height: 844});
      await page.reload();
      await fermer(page);
      await expect(page.locator('#neck1 .pe')).toHaveCount(b);
      const depasse = await page.locator('#neck1 svg').evaluate(e => {
        const r = e.getBBox();
        return r.y + r.height > e.height.baseVal.value;
      });
      expect(depasse).toBe(false);
      await photo(page, `2-versets-${g}-${b}-${largeur}`);
    });
