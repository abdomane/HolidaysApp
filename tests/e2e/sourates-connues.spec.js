// Espace parent : les sourates déjà connues donnent leur badge, sans étoile ni pièce.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, onglet, ouvrir} from '../support/app.js';
import {sourates} from '../../src/core/plans.js';
import {possedees} from '../../src/core/pieces.js';
import {badgesCumules} from '../../src/core/etoiles.js';
import {expect, test} from '../support/test.js';

const RECITEE = {n: 112, a: 1, b: 4, d: '2026-11-10'};
const jeu = ({lang = 'fr', ...plus} = {}) =>
  famille([enfant('k1', 'Enfant A', {jours: {[jour(22)]: journee()}, old: [RECITEE], ...plus})], {lang});
const kid = page => page.evaluate(() => structuredClone(window.__mv.store.kids[0]));
const etoiles = page =>
  page.evaluate(() => {
    const m = window.__mv,
      k = m.store.kids[0];
    return m.stars(k, m.plan(k));
  });
const mems = k =>
  badgesCumules(k)
    .filter(b => /^mem/.test(b.id) && b.ok)
    .map(b => b.id);
const ouvrirListe = async page => {
  await espaceParent(page, 'plans');
  await page.click('#k-pick summary');
};
const cocher = (page, n) => page.click(`#k-pick [data-n="${n}"]`);

for (const lang of ['fr', 'ar'])
  test(`cocher donne le badge, sans étoile ni pièce ; décocher le retire (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu({lang}));
    const avant = await etoiles(page),
      pieces = possedees(await kid(page));
    await ouvrirListe(page);
    // déjà récitée ici : cochée, non modifiable
    await expect(page.locator('#k-pick [data-n="112"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#k-pick [data-n="112"]')).toBeDisabled();
    await cocher(page, 114);
    await cocher(page, 113);
    await expect(page.locator('#k-pick [data-n="113"]')).toHaveAttribute('aria-pressed', 'true');
    let k = await kid(page);
    expect(k.conn).toEqual([114, 113]);
    expect(sourates(k)).toBe(3);
    expect(mems(k)).toEqual(['mem3']);
    expect(await etoiles(page)).toEqual(avant);
    expect(possedees(k)).toBe(pieces);
    await page.waitForTimeout(600);
    await expect(page.locator('#sheet')).toBeHidden(); // pas de fête chez le parent
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (process.env.VUE)
      await page.locator('#c-conn').screenshot({path: `${process.env.VUE}/conn-${lang}.png`});
    await onglet(page, 'hashr');
    const badge = page.locator('#hs-mes li', {hasText: lang === 'ar' ? 'الناس' : /An.{0,3}Nâs/});
    await expect(badge.locator('small')).toHaveText(lang === 'ar' ? 'محفوظة من قبل' : 'Déjà connue');
    await expect(badge.locator('button')).toHaveCount(0); // aucun certificat
    await expect(page.locator('#hs-mes button.sou')).toHaveCount(1);
    if (process.env.VUE)
      await page.locator('#hs-mes').screenshot({path: `${process.env.VUE}/conn-enfant-${lang}.png`});
    await espaceParent(page, 'plans');
    await cocher(page, 114);
    k = await kid(page);
    expect(k.conn).toEqual([113]);
    expect(mems(k)).toEqual([]);
    expect(await etoiles(page)).toEqual(avant);
    expect(erreurs).toEqual([]);
  });

test('un juz entier : badges 3, 5 et 10, sans double compte avec les récitées', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'plans');
  await page.click('[data-act="connj"][data-k="30"]');
  await expect(page.locator('[data-act="connj"][data-k="30"]')).toHaveAttribute('aria-pressed', 'true');
  let k = await kid(page);
  expect(k.conn).toHaveLength(36);
  expect(k.conn).not.toContain(112);
  expect(sourates(k)).toBe(37);
  expect(mems(k)).toEqual(['mem3', 'mem5', 'mem10']);
  await page.click('[data-act="connj"][data-k="30"]');
  await expect(page.locator('[data-act="connj"][data-k="30"]')).toHaveAttribute('aria-pressed', 'false');
  k = await kid(page);
  expect(k.conn).toBeUndefined();
  expect(sourates(k)).toBe(1);
});

test('les révisions ne changent que si le parent touche « Ajouter »', async ({page}) => {
  await ouvrir(page, jeu());
  await ouvrirListe(page);
  await cocher(page, 67);
  expect((await kid(page)).s.rev.l).not.toContain(67);
  await page.click('[data-act="conn-rev"]');
  await expect(page.locator('[data-act="conn-rev"]')).toHaveCount(0);
  const l = (await kid(page)).s.rev.l;
  expect(l).toContain(67);
  expect(l).toHaveLength(38);
});

test('plan terminé : la liste reste modifiable, sans toucher aux révisions du plan', async ({page}) => {
  await ouvrir(page, jeu({reglages: {start: jour(1), end: jour(20)}, jours: {[jour(2)]: journee()}}));
  await ouvrirListe(page);
  await cocher(page, 67);
  expect((await kid(page)).conn).toEqual([67]);
  await expect(page.locator('[data-act="conn-rev"]')).toHaveCount(0);
});

test('sauvegarde puis restauration : la liste est gardée', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ouvrir(page, jeu({conn: [114, 67]}));
  await espaceParent(page, 'reglages');
  await page.click('[data-act="bk-copy"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  const texte = await page.evaluate(() => navigator.clipboard.readText());
  expect(JSON.parse(texte).kids[0].conn).toEqual([114, 67]);
  await espaceParent(page, 'plans');
  await page.click('#k-pick summary');
  await cocher(page, 67);
  expect((await kid(page)).conn).toEqual([114]);
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', texte);
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde restaurée');
  expect((await kid(page)).conn).toEqual([114, 67]);
  await fermer(page);
});
