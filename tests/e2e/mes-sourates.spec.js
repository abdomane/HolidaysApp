// « Mes sourates » : un badge par sourate récitée, tous plans confondus ; le collier est la sourate en cours.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {fermer, onglet, ouvrir} from '../support/app.js';
import {sourates} from '../../src/core/plans.js';
import {expect, test} from '../support/test.js';

const T = {
  fr: {
    titre: 'Mes sourates',
    acquise: 'Acquise',
    cours: /^En cours : 3 versets sur 24$/,
    partie: /^Récitée en partie/,
  },
  ar: {titre: 'سوري', acquise: 'محفوظة', cours: /^قيد الحفظ: 3 من 24$/, partie: /^سُمّع جزء منها/},
};
const VERSETS = {
  103: 3,
  105: 5,
  106: 4,
  107: 7,
  108: 3,
  109: 6,
  110: 3,
  111: 5,
  112: 4,
  113: 5,
  114: 6,
  97: 5,
};
const rec = (n, d, b = VERSETS[n]) => ({n, a: 1, b, d});
const jeu = (old, {lang = 'fr', pl = [], ...plus} = {}) =>
  famille([enfant('k1', 'Enfant A', {jours: {[jour(22)]: journee()}, old, pl, ...plus})], {lang});
const autrePlan = old => {
  const {s} = enfant('k9', 'x', {reglages: {start: '2026-10-17', end: '2026-10-31'}});
  return {s: {...s, pid: 'planancien01'}, d: {}, rec: null, old};
};
const mem = async page => sourates(await page.evaluate(() => window.__mv.store.kids[0]));

test('aucune sourate récitée : le collier seul, sans carte vide', async ({page}) => {
  await ouvrir(page, jeu([]));
  await fermer(page);
  await onglet(page, 'hashr');
  await expect(page.locator('#hs-etat')).toHaveText(T.fr.cours);
  await expect(page.locator('#hs-mes')).toBeEmpty();
});

for (const lang of ['fr', 'ar'])
  test(`douze acquises, une partielle, une récitée dans deux plans (${lang})`, async ({page}) => {
    const entieres = Object.keys(VERSETS).map((n, i) => rec(Number(n), `2026-11-${10 + i}`));
    const donnees = jeu([...entieres, rec(67, '2026-12-01', 10)], {
      lang,
      pl: [autrePlan([rec(114, '2026-10-20')])],
    });
    const erreurs = await ouvrir(page, donnees);
    await fermer(page);
    await onglet(page, 'hashr');
    await expect(page.locator('#hs-mes h2')).toHaveText(T[lang].titre);
    await expect(page.locator('#hs-etat')).toHaveText(T[lang].cours);
    const badges = page.locator('#hs-mes .sou');
    await expect(badges).toHaveCount(13);
    const etats = await badges.locator('small').allTextContents();
    expect(etats.slice(0, 12)).toEqual(Array(12).fill(T[lang].acquise));
    expect(etats[12]).toMatch(T[lang].partie);
    // le même compte que les badges cumulés
    expect(await mem(page)).toBe(12);
    for (const [w, h] of [
      [390, 844],
      [1024, 768],
    ]) {
      await page.setViewportSize({width: w, height: h});
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      if (process.env.VUE)
        await page.screenshot({path: `${process.env.VUE}/mes-${lang}-${w}.png`, fullPage: true});
    }
    // An-Nas : récitée dans deux plans, un seul badge et ses deux certificats
    await page.locator('.sou[data-n="114"]').click();
    await expect(page.locator('#shc .cert')).toHaveCount(2);
    await fermer(page);
    await expect(page.locator('.sou[data-n="114"]')).toBeFocused();
    await page.locator('.sou[data-n="67"]').click();
    await expect(page.locator('#shc .cert')).toContainText('10');
    expect(erreurs).toEqual([]);
  });

test('la sourate du plan récitée en entier : collier « Acquise » et un badge', async ({page}) => {
  await ouvrir(page, jeu([], {rec: {n: 59, a: 1, b: 24, d: jour(23)}}));
  await fermer(page);
  await onglet(page, 'hashr');
  await expect(page.locator('#hs-etat')).toHaveText(T.fr.acquise);
  await expect(page.locator('#hs-mes .sou')).toHaveCount(1);
  await expect(page.locator('#neck2 svg')).toBeVisible();
  expect(await mem(page)).toBe(1);
});
