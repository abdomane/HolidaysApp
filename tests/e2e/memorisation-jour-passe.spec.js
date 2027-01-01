// Noter sa mémorisation un jour passé : quand il ne reste rien à noter, ou quand le jour concernait une autre sourate.
import {INSTANT, enfant, famille, jour} from '../fixtures/jeux.js';
import {fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const versets = (n, p = '59:1') => ({h: {n, at: INSTANT, p}});
const donnees = (jours, {lang = 'fr', reglages = {}} = {}) =>
  famille([enfant('k1', 'Enfant A', {jours, reglages: {start: jour(18), ...reglages}})], {lang});
/* Depuis aujourd'hui (le 24), recule jusqu'au jour n de décembre. */
const reculer = async (page, n) => {
  for (let d = 24; d > n; d--) await page.click('[data-act="prev"]');
};
const bouton = (page, act) => page.locator(`#pan-h [data-act="${act}"]`);
const leH = async (page, n) => (await lire(page)).kids[0].d[jour(n)]?.h;
const gains = async page => [
  await page.locator('#hstars').textContent(),
  await page.locator('#hcoins').textContent(),
];

/* Toute la sourate (24 versets) est notée le 22 : il ne reste rien à noter les autres jours. */
const TOUT = {[jour(20)]: versets(0), [jour(22)]: versets(24)};
const TYPES = {[jour(19)]: 'r', [jour(21)]: 'd'};
const REVISE = {fr: ['J’ai tout révisé', 'Super révision'], ar: ['راجعتُ كل شيء', 'مراجعة رائعة']};

for (const [lang, [dire, bravo]] of Object.entries(REVISE))
  test(`tout est noté : un jour passé se coche « J’ai révisé » et ne rapporte rien (${lang})`, async ({
    page,
  }) => {
    const erreurs = await ouvrir(page, donnees(TOUT, {lang, reglages: {types: TYPES}}));
    const avant = await gains(page);
    await reculer(page, 18); // rien n'a été noté ce jour-là
    await expect(bouton(page, 'h-other')).toHaveCount(0);
    await expect(bouton(page, 'h-rev')).toHaveText(dire);
    await bouton(page, 'h-rev').click();
    await fermer(page);
    await expect(page.locator('#pan-h')).toHaveClass(/done/);
    await expect(async () => expect(await leH(page, 18)).toMatchObject({r: true, p: '59:1'})).toPass();
    expect(await gains(page)).toEqual(avant);
    await page.click('#pan-h [data-act="pan-ouvre"]');
    await expect(page.locator('#pan-h .yay')).toContainText(bravo);
    await page.reload();
    await fermer(page);
    expect(await gains(page)).toEqual(avant);
    expect(erreurs).toEqual([]);
  });

for (const [n, quoi] of [
  [20, 'jour noté à zéro verset'],
  [21, 'centre de loisirs sans apprentissage'],
])
  test(`tout est noté, ${quoi} : pas de compteur, « J’ai révisé »`, async ({page}) => {
    const erreurs = await ouvrir(page, donnees(TOUT, {reglages: {types: TYPES}}));
    await reculer(page, n);
    await expect(bouton(page, 'h-other')).toHaveCount(0);
    await expect(page.locator('#pan-h')).not.toContainText('la suite est décalée');
    await expect(page.locator('#pan-h')).not.toContainText('on décale');
    await expect(bouton(page, 'h-rev')).toBeVisible();
    expect(erreurs).toEqual([]);
  });

test('tout est noté, jour de repos : il reste un repos, la révision est possible', async ({page}) => {
  const erreurs = await ouvrir(page, donnees(TOUT, {reglages: {types: TYPES}}));
  await reculer(page, 19);
  await expect(page.locator('#sub-h')).toHaveText('Jour de repos');
  await expect(bouton(page, 'h-other')).toHaveCount(0);
  await bouton(page, 'h-rev').click();
  await expect(async () => expect(await leH(page, 19)).toMatchObject({r: true})).toPass();
  expect(erreurs).toEqual([]);
});

test('tout est noté : le jour qui porte les versets reste modifiable', async ({page}) => {
  const erreurs = await ouvrir(page, donnees(TOUT));
  await reculer(page, 22);
  await page.click('#pan-h [data-act="h-other"]');
  await expect(page.locator('#h-val')).toHaveText('24');
  await bouton(page, 'h-minus').click();
  await bouton(page, 'h-save').click();
  await expect(async () => expect((await leH(page, 22)).n).toBe(23)).toPass();
  await fermer(page);
  await page.click('[data-act="prev"]'); // il reste un verset : le compteur revient
  await expect(bouton(page, 'h-other')).toBeVisible();
  expect(erreurs).toEqual([]);
});

/* Du 13 au 24, la récitation est le week-end des 19 et 20. */
const RECITATION = {start: jour(13), end: jour(24)};

test('tout est noté, jour de récitation : la récitation reste là', async ({page}) => {
  const erreurs = await ouvrir(page, donnees({[jour(18)]: versets(24)}, {reglages: RECITATION}));
  await reculer(page, 20);
  await expect(bouton(page, 'recite')).toBeVisible();
  await expect(bouton(page, 'h-rev')).toHaveCount(0);
  await expect(bouton(page, 'h-other')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

const AUTRE = {fr: 'concernait une autre sourate', ar: 'كان حفظ ذلك اليوم لسورة أخرى'};
const RIEN = {fr: 'Rien de noté', ar: 'لم يُسجَّل شيء'};

for (const [lang, texte] of Object.entries(AUTRE))
  test(`un jour passé d’une autre sourate le dit, et ne se remplace pas (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, donnees({[jour(21)]: versets(3, '112:1')}, {lang}));
    await reculer(page, 21);
    await expect(page.locator('#pan-h')).toContainText(texte);
    await expect(page.locator('#pan-h')).not.toContainText(RIEN[lang]);
    await expect(page.locator('#pan-h [data-act^="h-"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await leH(page, 21)).toEqual(versets(3, '112:1').h);
    expect(erreurs).toEqual([]);
  });

test('autre sourate, celle d’aujourd’hui déjà apprise : « J’ai révisé » ne l’efface pas', async ({page}) => {
  const jours = {[jour(22)]: versets(24), [jour(23)]: versets(3, '112:1')};
  const erreurs = await ouvrir(page, donnees(jours));
  await reculer(page, 23);
  await expect(page.locator('#pan-h')).toContainText(AUTRE.fr);
  await expect(page.locator('#pan-h [data-act^="h-"]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('autre sourate un jour de récitation : on récite, sans remplacer ses versets', async ({page}) => {
  const jours = {[jour(19)]: versets(3, '112:1')};
  const erreurs = await ouvrir(page, donnees(jours, {reglages: RECITATION}));
  await reculer(page, 19);
  await expect(bouton(page, 'recite')).toBeVisible();
  await expect(bouton(page, 'h-other')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
