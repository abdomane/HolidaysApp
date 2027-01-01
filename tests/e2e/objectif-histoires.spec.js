// Chaque journée garde son objectif d'histoires : le changer ne recalcule pas les jours passés.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {
  changerLangue,
  CLE,
  espaceParent,
  fermer,
  lire,
  malgreLApercu,
  onglet,
  ouvrir,
} from '../support/app.js';
import {expect, test} from '../support/test.js';

/* Des données d'avant la mise à jour : aucune journée ne porte d'objectif.
   Le 19 n'a que 2 histoires sur 3 (4 étoiles) ; du 20 au 24, journées complètes (7 étoiles chacune). */
const ETOILES = 39;
function ancien(plus = {}) {
  const jours = {[jour(19)]: journee({histoires: 2})};
  for (let n = 20; n <= 24; n++) jours[jour(n)] = journee();
  return famille([enfant('k1', 'Enfant A', {jours})], plus);
}

const objectifs = async page => {
  const k = (await lire(page)).kids[0];
  return Object.fromEntries(Object.entries(k.d).map(([d, x]) => [d.slice(8), x.goal]));
};
const passes = v => ({19: v, 20: v, 21: v, 22: v, 23: v});

async function changerObjectif(page, pas) {
  await espaceParent(page, 'plans');
  await page.click(`#c-plans [data-act="st"][data-k="goal"][data-v="${pas}"]`);
}

const etoiles = page => page.locator('#hstars');

test('la mise à jour ne change aucune étoile et range l’objectif du moment dans chaque journée', async ({
  page,
}) => {
  const erreurs = await ouvrir(page, ancien());
  await expect(etoiles(page)).toContainText(String(ETOILES));
  await changerLangue(page, 'ar'); // un simple enregistrement
  await expect(async () => expect(await objectifs(page)).toEqual({...passes(3), 24: 3})).toPass();
  await expect(etoiles(page)).toContainText(String(ETOILES));
  expect(erreurs).toEqual([]);
});

test('augmenter l’objectif ne retire rien aux jours passés ; aujourd’hui suit le réglage', async ({page}) => {
  const erreurs = await ouvrir(page, ancien());
  await changerObjectif(page, 1);
  await malgreLApercu(page); // la journée d'aujourd'hui n'est plus complète
  await expect(async () => expect(await objectifs(page)).toEqual({...passes(3), 24: 4})).toPass();
  await onglet(page, 'aujourdhui');
  await fermer(page);
  // seul aujourd'hui n'est plus complet : une mission et la fleur
  await expect(etoiles(page)).toContainText(String(ETOILES - 3));
  await expect(page.locator('#sub-l')).toHaveText('3 sur 4 histoires');
  await page.click('[data-act="prev"]');
  await expect(page.locator('#sub-l')).toHaveText('3 sur 3 histoires');
  await expect(page.locator('#pan-l')).toHaveClass(/done/);

  // le lendemain, le 24 garde l'objectif qu'il avait ce jour-là
  await page.clock.setFixedTime(new Date(`${jour(25)}T12:00:00+01:00`));
  await page.reload();
  await changerObjectif(page, -1);
  await changerObjectif(page, -1);
  await expect(async () => expect(await objectifs(page)).toEqual({...passes(3), 24: 4})).toPass();
  await onglet(page, 'aujourdhui');
  await fermer(page);
  await expect(etoiles(page)).toContainText(String(ETOILES - 3));
  expect(erreurs).toEqual([]);
});

test('baisser l’objectif n’ajoute rien aux jours passés, même après un rechargement', async ({page}) => {
  const erreurs = await ouvrir(page, ancien());
  await changerObjectif(page, -1);
  await expect(async () => expect(await objectifs(page)).toEqual({...passes(3), 24: 2})).toPass();
  await page.reload();
  await fermer(page);
  await expect(etoiles(page)).toContainText(String(ETOILES));
  expect(await objectifs(page)).toEqual({...passes(3), 24: 2});
  expect(erreurs).toEqual([]);
});

test('corriger un jour passé garde son objectif', async ({page}) => {
  const erreurs = await ouvrir(page, ancien());
  await changerObjectif(page, 1);
  await malgreLApercu(page);
  await onglet(page, 'aujourdhui');
  await fermer(page);
  for (let i = 0; i < 5; i++) await page.click('[data-act="prev"]');
  await expect(page.locator('#sub-l')).toHaveText('2 sur 3 histoires');
  await page.fill('#l-in', 'Histoire oubliée');
  await page.click('[data-act="l-add"]');
  await expect(page.locator('#pan-l')).toHaveClass(/done/);
  await expect(async () => expect((await objectifs(page))[19]).toBe(3)).toPass();
  expect(erreurs).toEqual([]);
});

test('la sauvegarde emporte l’objectif de chaque journée et la restauration le rend', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ouvrir(page, ancien());
  await changerObjectif(page, 1);
  await malgreLApercu(page);
  await espaceParent(page, 'reglages');
  await page.click('[data-act="bk-copy"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  const texte = await page.evaluate(() => navigator.clipboard.readText());
  expect(JSON.parse(texte).kids[0].d[jour(20)].goal).toBe(3);

  await page.evaluate(cle => localStorage.removeItem(cle), CLE);
  await page.fill('#bk-in', texte);
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde restaurée');
  await expect(async () => expect(await objectifs(page)).toEqual({...passes(3), 24: 4})).toPass();
});

test('en arabe, un jour passé affiche son propre objectif', async ({page}) => {
  const erreurs = await ouvrir(page, ancien({lang: 'ar'}));
  await changerObjectif(page, 1);
  await malgreLApercu(page);
  await onglet(page, 'aujourdhui');
  await fermer(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#sub-l')).toHaveText('3 من 4 قصص');
  await page.click('[data-act="prev"]');
  await expect(page.locator('#sub-l')).toHaveText('3 من 3 قصص');
  expect(erreurs).toEqual([]);
});

test('à la mise à jour, chaque plan prend son propre objectif', async ({page}) => {
  /* un plan terminé à 2 histoires par jour, avec une journée complète : 7 étoiles de plus */
  const fini = enfant('k9', 'Enfant A', {
    reglages: {start: jour(1), end: jour(10), pid: 'plananc1', goal: 2},
    jours: {[jour(2)]: journee({histoires: 2})},
  });
  const donnees = ancien();
  donnees.kids[0].pl = [{s: fini.s, d: fini.d, rec: null, old: []}];
  const erreurs = await ouvrir(page, donnees);
  await expect(etoiles(page)).toContainText(String(ETOILES + 7));
  await changerObjectif(page, 1);
  await malgreLApercu(page);
  await expect(async () => expect((await lire(page)).kids[0].pl[0].d[jour(2)].goal).toBe(2)).toPass();
  await onglet(page, 'aujourdhui');
  await fermer(page);
  await expect(etoiles(page)).toContainText(String(ETOILES + 7 - 3));
  expect(erreurs).toEqual([]);
});
