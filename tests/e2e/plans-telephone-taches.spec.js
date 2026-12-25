// Les tâches, les pièces par tâche et les histoires par jour d'un plan : depuis le téléphone du parent, et l'aperçu
// « avant → après » sur la tablette pour les mêmes réglages.
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, malgreLApercu, ouvrir} from '../support/app.js';
import {JOURS, ligneDe, monter, ouvrirPlan, photo, tient} from '../support/plans-telephone.js';

const PLEINE = {...JOURS, [AUJOURDHUI]: journee()};
/* L'écriture du 19 a été faite hors de la liste du jour : une pièce d'or. */
const HORS_LISTE = {...JOURS, [jour(19)]: {...journee(), tk: ['h', 'j', 'l', 'a']}};

const TEXTES = {
  fr: {
    taches: 'Tâches du plan',
    enregistre: 'Enregistré. La tablette le recevra bientôt.',
    apercu: 'Ce changement retire des étoiles',
    pertes: 'Ce changement retire ce qui était gagné',
    jour: 'Il compte dès aujourd’hui. Les jours passés ne changent pas.',
    passe: 'Il recalcule aussi les jours passés de ce plan.',
    garder: 'Ne rien changer',
    change: 'Modifié depuis un autre appareil',
    idee: 'Sport',
  },
  ar: {
    taches: 'مهام الخطة',
    enregistre: 'تمّ الحفظ. ستستلمه اللوحة قريبًا.',
    apercu: 'هذا التغيير ينقص النجوم',
    pertes: 'هذا التغيير ينقص ما تم كسبه',
    jour: 'يُحتسب ابتداءً من اليوم. لا تتغير الأيام الماضية.',
    passe: 'يعيد أيضًا حساب الأيام الماضية في هذه الخطة.',
    garder: 'إبقاء كل شيء',
    change: 'عُدِّل من جهاز آخر',
    idee: 'الرياضة',
  },
};
const geste = (page, q, id = '', v = '') =>
  page.click(`#sheet [data-q="${q}"][data-id="${id}"][data-v="${v}"]`);
const enregistrer = page => page.click('#pln-form button[type=submit]');
const noms = page => page.locator('#pln-vif .tkf > b');
async function fenetre(page, r, pid = 'planhiver1') {
  await ouvrirPlan(page, pid);
  await page.click(`[data-act="fa-pl-regle"][data-r="${r}"]`);
}
/* La note ☆ tient sur une ligne, dans la fenêtre. */
const noteTient = page =>
  page.locator('.etn').evaluate(n => n.scrollWidth <= n.clientWidth && n.scrollHeight < 30);

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`changer les tâches et leurs pièces, ajouter une idée (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'taches');
    await expect(page.locator('#sht')).toHaveText(T.taches);
    await expect(noms(page)).toHaveCount(5);
    expect(await noteTient(page)).toBe(true);
    expect(await tient(page)).toBe(true);
    await photo(page, `taches-${lang}`);
    await expect(page.locator('[data-q="monter"][data-id="h"]')).toBeDisabled();
    await geste(page, 'descendre', 'h');
    await expect(page.locator('[data-q="descendre"][data-id="h"]')).toBeFocused();
    await geste(page, 'pieces', 'e', 1);
    await geste(page, 'pieces', 'e', 1);
    await page.click('#pt-plus summary');
    await geste(page, 'idee', 'sport');
    await expect(page.locator('#pt-name')).toHaveValue(T.idee);
    await photo(page, `taches-ajout-${lang}`);
    await geste(page, 'ajouter');
    await expect(noms(page)).toHaveCount(6);
    await expect(noms(page).last()).toHaveText(T.idee);
    expect(base.ecrits).toEqual([]); // rien ne part avant « Enregistrer »
    await enregistrer(page);
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    await expect(page.locator('#sheet')).toBeHidden();
    const {contenu, version} = ligneDe(base, 'planhiver1');
    const neuve = contenu.tasks.at(-1);
    expect(version).toBe(2);
    expect(contenu.tasks.slice(0, 5)).toEqual(['j', 'h', 'l', 'e', 'a']);
    expect(contenu.pcm).toEqual({e: 3});
    expect(neuve).toMatch(/^c[a-z0-9]{1,16}$/); // la forme que la base accepte
    expect(contenu.cust).toEqual({
      [neuve]: {t: T.idee, ic: 'ball', col: 'turq', note: false, lg: '', k: 'sport'},
    });
    expect(erreurs).toEqual([]);
  });

  test(`retirer, remettre, et un nom écrit sans toucher « Ajouter » (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'taches', 'planfutur1');
    for (const id of ['h', 'j', 'l', 'e']) await geste(page, 'retirer', id);
    await expect(page.locator('[data-q="retirer"][data-id="a"]')).toBeDisabled(); // il en reste toujours une
    await geste(page, 'remettre', 'l');
    await page.click('#pt-plus summary');
    await page.fill('#pt-name', 'Échecs');
    await photo(page, `taches-retirees-${lang}`);
    await enregistrer(page);
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    const {contenu} = ligneDe(base, 'planfutur1');
    expect(contenu.tasks.slice(0, 2)).toEqual(['a', 'l']);
    expect(contenu.cust[contenu.tasks[2]]).toMatchObject({t: 'Échecs', k: ''});
    expect(erreurs).toEqual([]);
  });

  test(`plus d’histoires un jour déjà complet : l’aperçu d’abord (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang, donnees: {jours: PLEINE}});
    const monterA4 = async () => {
      await page.click('[data-act="fa-pl-regle"][data-r="histoires"]');
      expect(await noteTient(page)).toBe(true);
      await geste(page, 'regler', 'goal', 1);
      await expect(page.locator('#pln-vif output')).toHaveText('4');
      await photo(page, `histoires-${lang}`);
      await enregistrer(page);
      await expect(page.locator('#sht')).toHaveText(T.apercu);
      await expect(page.locator('#sheet .lead')).toHaveText(T.jour);
    };
    await ouvrirPlan(page, 'planhiver1');
    await monterA4();
    expect(await tient(page)).toBe(true);
    await photo(page, `histoires-apercu-${lang}`);
    await page.getByRole('button', {name: T.garder}).click();
    expect(base.ecrits).toEqual([]);
    await monterA4();
    await page.click('[data-act="fa-pl-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planhiver1').contenu.goal).toBe(4);
    expect(erreurs).toEqual([]);
  });

  test(`moins de pièces pour une tâche déjà faite hors liste : l’aperçu (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang, donnees: {jours: HORS_LISTE}});
    await fenetre(page, 'taches');
    await geste(page, 'pieces', 'e', -1);
    await enregistrer(page);
    await expect(page.locator('#sht')).toHaveText(T.pertes);
    await expect(page.locator('#sheet .lead')).toHaveText(T.passe);
    await photo(page, `pieces-apercu-${lang}`);
    await page.click('[data-act="fa-pl-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planhiver1').contenu.pcm).toEqual({e: 0});
    expect(erreurs).toEqual([]);
  });

  test(`tâches modifiées ailleurs : la version en ligne revient, avec un avis (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'taches', 'planfutur1');
    await geste(page, 'pieces', 'l', 1);
    const l = ligneDe(base, 'planfutur1');
    Object.assign(l, {version: 2, contenu: {...l.contenu, tasks: ['l', 'e']}});
    await enregistrer(page);
    await expect(page.locator('#pln-avis')).toContainText(T.change);
    await expect(noms(page)).toHaveCount(2);
    await expect(page.locator('#pln-vif output').first()).toHaveText('1');
    expect(l).toMatchObject({version: 2, contenu: {pcm: {}}});
    expect(erreurs).toEqual([]);
  });

  test(`sur la tablette, le même aperçu pour les tâches et les histoires (${lang})`, async ({page}) => {
    const kid = enfant('k1', 'Enfant A', {jours: PLEINE});
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page, 'plans');
    const reglages = async () => (await lire(page)).kids[0].s;
    // plus d'histoires : aujourd'hui n'est plus complet
    const plus = '#c-plans [data-act="st"][data-k="goal"][data-v="1"]';
    await page.click(plus);
    await expect(page.locator('#sht')).toHaveText(T.apercu);
    await expect(page.locator('#sheet .lead')).toHaveText(T.jour);
    expect(await tient(page)).toBe(true);
    await photo(page, `histoires-apercu-tablette-${lang}`);
    await page.getByRole('button', {name: T.garder}).click();
    await expect(page.locator('#sheet')).toBeHidden();
    expect((await reglages()).goal).toBe(3);
    await page.click(plus);
    await malgreLApercu(page);
    await expect.poll(async () => (await reglages()).goal).toBe(4);
    await page.click('#c-plans [data-act="st"][data-k="goal"][data-v="-1"]'); // rien ne baisse : tout de suite
    await expect.poll(async () => (await reglages()).goal).toBe(3);
    // une tâche de plus : refusée d'abord, le nom écrit reste ; puis ajoutée
    await page.fill('#tk-name', 'Échecs');
    await page.click('[data-act="tk-add"]');
    await expect(page.locator('#sht')).toHaveText(T.apercu);
    await page.getByRole('button', {name: T.garder}).click();
    await expect(page.locator('#tk-name')).toHaveValue('Échecs');
    expect((await reglages()).tasks).toHaveLength(5);
    await page.click('[data-act="tk-add"]');
    await malgreLApercu(page);
    await expect.poll(async () => (await reglages()).tasks).toHaveLength(6);
    expect(erreurs).toEqual([]);
  });
}

test('sans la tâche Histoires, l’objectif se lit seulement ; un plan terminé aussi', async ({page}) => {
  await monter(page, {donnees: {tasks: ['h', 'j']}});
  await ouvrirPlan(page, 'planhiver1');
  await expect(page.locator('[data-act="fa-pl-regle"][data-r="taches"]')).toHaveCount(1);
  await expect(page.locator('[data-act="fa-pl-regle"][data-r="histoires"]')).toHaveCount(0);
  await page.click('#sf-ret');
  await ouvrirPlan(page, 'planpasse1');
  await expect(page.locator('[data-act="fa-pl-regle"]')).toHaveCount(0);
});
