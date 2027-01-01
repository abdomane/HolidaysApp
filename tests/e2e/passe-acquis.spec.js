// Le passé est acquis, vu à l'écran : note d'un jour passé, saisie tardive, minuit tablette ouverte, récitation.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {CLE, changerLangue, espaceParent, fermer, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const midi = n => new Date(`${jour(n)}T12:00:00+01:00`);
const etoiles = page => page.locator('#hstars');
const donnees = (plus = {}, lang = 'fr') =>
  famille([enfant('k1', 'Enfant A', {jours: {[jour(23)]: journee({histoires: 2})}, ...plus})], {lang});

const TEXTES = {
  fr: 'Cette journée est finie : ce que tu as gagné est à toi.',
  ar: 'انتهى هذا اليوم: ما ربحتِه فهو لكِ.',
};
for (const [lang, texte] of Object.entries(TEXTES))
  test(`un jour passé se note encore, sans rien rapporter (${lang})`, async ({page}, info) => {
    const erreurs = await ouvrir(page, donnees({}, lang));
    await expect(etoiles(page)).toContainText('4');
    await expect(page.locator('#acquis')).toHaveCount(0);
    await page.click('[data-act="prev"]');
    await expect(page.locator('#acquis')).toContainText(texte);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path: info.outputPath(`jour-passe-${lang}.png`)});
    await page.fill('#l-in', 'Histoire de plus');
    await page.click('[data-act="l-add"]');
    await expect(page.locator('#pan-l')).toHaveClass(/done/);
    await fermer(page);
    await expect(async () => expect((await lire(page)).kids[0].d[jour(23)].l).toHaveLength(3)).toPass();
    await page.reload();
    await fermer(page);
    await expect(etoiles(page)).toContainText('4');
    expect(erreurs).toEqual([]);
  });

test('minuit passe tablette ouverte : la veille est figée avant le premier geste', async ({page}) => {
  const erreurs = await ouvrir(page, donnees({jours: {[jour(24)]: journee()}}));
  await expect(etoiles(page)).toContainText('7');
  await page.clock.setFixedTime(midi(25));
  await changerLangue(page, 'ar');
  await expect(async () => {
    const {g} = (await lire(page)).kids[0].d[jour(24)];
    expect(g).toEqual({e: {h: 1, j: 1, l: 1, e: 1, a: 1}, f: 1});
  }).toPass();
  await expect(etoiles(page)).toContainText('7');
  expect(erreurs).toEqual([]);
});

test('une récitation s’annule le jour même, plus le lendemain', async ({page}) => {
  const rec = {d: jour(24), at: midi(24).getTime(), n: 59, a: 1, b: 24};
  const erreurs = await ouvrir(page, donnees({rec}));
  await espaceParent(page, 'plans');
  await expect(page.locator('[data-act="rec-undo"]')).toHaveCount(1);
  await page.clock.setFixedTime(midi(25));
  await page.reload();
  await espaceParent(page, 'plans');
  await expect(page.locator('#c-rec .okm')).toBeVisible();
  await expect(page.locator('[data-act="rec-undo"]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('horloge en avance puis corrigée : la journée touchée se gagne encore', async ({page}) => {
  const erreurs = await ouvrir(page, donnees({jours: {[jour(24)]: journee({pages: 0})}}));
  await expect(etoiles(page)).toContainText('4');
  await page.clock.setFixedTime(midi(26));
  await page.reload();
  await expect(async () => expect((await lire(page)).kids[0].d[jour(24)].g).toBeDefined()).toPass();
  await page.clock.setFixedTime(midi(24));
  await page.reload();
  await page.click('[data-act="e-p"][data-n="1"]');
  await fermer(page);
  await expect(async () => expect((await lire(page)).kids[0].d[jour(24)].g).toBeUndefined()).toPass();
  await page.clock.setFixedTime(midi(25));
  await page.reload();
  await expect(etoiles(page)).toContainText('7');
  expect(erreurs).toEqual([]);
});

const SECOURS = 'mesVacances.avantAcquis';
const lireSecours = page => page.evaluate(cle => localStorage.getItem(cle), SECOURS);
const v3 = () => ({...donnees(), v: 3});

test('les données de la version 3 sont copiées à part, une seule fois, et « Tout effacer » enlève la copie', async ({
  page,
}) => {
  const avant = JSON.stringify(v3());
  await ouvrir(page, avant);
  await expect(etoiles(page)).toContainText('4');
  await expect.poll(async () => (await lire(page)).v).toBe(4);
  expect(await lireSecours(page)).toBe(avant);
  expect(await page.evaluate(() => localStorage.getItem('mesVacances.avantPlans'))).toBeNull();
  await page.reload();
  await expect(etoiles(page)).toContainText('4');
  expect(await lireSecours(page)).toBe(avant);
  await espaceParent(page, 'reglages');
  await page.click('[data-act="reset"]');
  await page.click('[data-act="reset-ok"]');
  await expect.poll(() => lireSecours(page)).toBeNull();
});

test('mémoire pleine : la copie de secours laisse sa place à ce que l’enfant note', async ({page}) => {
  await page.addInitScript(
    ([cle, secours]) => {
      const ecrire = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        const amorce = !sessionStorage.getItem('amorce');
        if (k === cle && !amorce && this.getItem(secours))
          throw new DOMException('plein', 'QuotaExceededError');
        return ecrire.call(this, k, v);
      };
    },
    [CLE, SECOURS],
  );
  await ouvrir(page, v3());
  await page.click('[data-act="e-p"][data-n="1"]');
  await expect.poll(async () => (await lire(page)).kids[0].d[jour(24)]?.e?.p).toBe(1);
  expect(await lireSecours(page)).toBeNull();
  await expect(page.locator('#alerte')).toBeHidden();
});

test('une sauvegarde de la version 3 se restaure avec toutes ses étoiles', async ({page}) => {
  const erreurs = await ouvrir(page, donnees({jours: {}}));
  await expect(etoiles(page)).toContainText('0');
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', JSON.stringify(v3()));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('restaurée');
  await expect(async () => {
    const {v, kids} = await lire(page);
    expect([v, kids[0].d[jour(23)].g]).toEqual([4, {e: {h: 1, j: 1, e: 1, a: 1}}]);
  }).toPass();
  await page.reload();
  await expect(etoiles(page)).toContainText('4');
  expect(erreurs).toEqual([]);
});
