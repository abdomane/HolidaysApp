// La sourate, le planning et la révision d'un plan : depuis le téléphone du parent, et l'aperçu « avant → après » sur la
// tablette pour les mêmes réglages.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour} from '../fixtures/jeux.js';
import {espaceParent, lire, malgreLApercu, ouvrir} from '../support/app.js';
import {JOURS, ligneDe, monter, ouvrirPlan, photo, tient} from '../support/plans-telephone.js';

const TEXTES = {
  fr: {
    enregistre: 'Enregistré. La tablette le recevra bientôt.',
    sourate: 'Sourate à mémoriser',
    planning: 'Planning des journées',
    revision: 'Sourates à réviser',
    compte: '3 versets au programme',
    trop: '60 versets au plus par programme.',
    question: 'Nouvelle sourate',
    certificat: /certificat sont gardés\. La récitation compte alors comme une ancienne.: 10 étoiles\./,
    annuler: 'Annuler',
    apercu: 'Ce changement retire des étoiles',
    pertes: 'Ce changement retire ce qui était gagné',
    passe: 'Il recalcule aussi les jours passés de ce plan.',
    garder: 'Ne rien changer',
    amma: 'Juz Amma',
  },
  ar: {
    enregistre: 'تمّ الحفظ. ستستلمه اللوحة قريبًا.',
    sourate: 'سورة الحفظ',
    planning: 'برنامج الأيام',
    revision: 'سور المراجعة',
    compte: 'في البرنامج',
    trop: '60 آية كحد أقصى لكل برنامج.',
    question: 'سورة جديدة؟',
    certificat: /نجوم المهام والشهادة\. ويُحسب التسميع عندها كتسميع سابق: 10 نجوم\./,
    annuler: 'إلغاء',
    apercu: 'هذا التغيير ينقص النجوم',
    pertes: 'هذا التغيير ينقص ما تم كسبه',
    passe: 'يعيد أيضًا حساب الأيام الماضية في هذه الخطة.',
    garder: 'إبقاء كل شيء',
    amma: 'جزء عمّ',
  },
};
const geste = (page, q, id = '', v = '') =>
  page.click(`#sheet [data-q="${q}"][data-id="${id}"][data-v="${v}"]`);
const enregistrer = page => page.click('#pln-form button[type=submit]');
const ouvrirReglage = (page, r) => page.click(`[data-act="fa-pl-regle"][data-r="${r}"]`);
async function fenetre(page, r, pid = 'planhiver1') {
  await ouvrirPlan(page, pid);
  await ouvrirReglage(page, r);
}
const noteTient = page =>
  page.locator('.etn').evaluate(n => n.scrollWidth <= n.clientWidth && n.scrollHeight < 30);

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`changer de sourate avec un certificat : la question d’abord (${lang})`, async ({page}) => {
    const recite = copie => {
      copie.contenu.enfant.rec = {d: jour(23), at: 1, n: 59, a: 1, b: 24};
      return copie;
    };
    const {base, erreurs} = await monter(page, {lang, copie: recite});
    await ouvrirPlan(page, 'planhiver1');
    const choisir108 = async () => {
      await ouvrirReglage(page, 'sourate');
      await expect(page.locator('#sht')).toHaveText(T.sourate);
      await page.selectOption('#ps-s', '108');
      await expect(page.locator('#ps-b')).toHaveValue('3');
      await expect(page.locator('#ps-note')).toContainText(T.compte);
      expect(await noteTient(page)).toBe(true);
      expect(await tient(page)).toBe(true);
      await photo(page, `sourate-${lang}`);
      await enregistrer(page);
      await expect(page.locator('#sht')).toContainText(T.question);
      await expect(page.locator('#sheet .lead')).toContainText(T.certificat);
    };
    await choisir108();
    await photo(page, `sourate-question-${lang}`);
    await page.getByRole('button', {name: T.annuler}).click();
    expect(base.ecrits).toEqual([]);
    await choisir108();
    await page.click('[data-act="fa-pl-sourate"]');
    /* une récitation en cours vaut 12 étoiles sur deux jours, une ancienne 10 ; les badges des versets de l'ancienne
       sourate disparaissent : l'aperçu le dit, puis tout part */
    await expect(page.locator('#sht')).toHaveText(T.apercu);
    await expect(page.locator('.apr li').first()).toContainText(/47 . 45/);
    await photo(page, `sourate-apercu-${lang}`);
    expect(base.ecrits).toEqual([]);
    await page.click('[data-act="fa-pl-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planhiver1').contenu.mem).toEqual({n: 108, a: 1, b: 3});
    expect(erreurs).toEqual([]);
  });

  test(`plus de 60 versets refusés, bornes remises dans l’ordre (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'sourate', 'planfutur1');
    await page.selectOption('#ps-s', '2');
    await expect(page.locator('#ps-b')).toHaveValue('60'); // les 60 premiers versets d'une longue sourate
    await page.fill('#ps-b', '100');
    await expect(page.locator('#ps-note')).toHaveText(T.trop);
    await enregistrer(page);
    await expect(page.locator('#pln-avis')).toHaveText(T.trop);
    expect(base.ecrits).toEqual([]);
    await page.fill('#ps-a', '30');
    await page.fill('#ps-b', '21');
    await enregistrer(page); // rien n'est noté dans ce plan : pas de question
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planfutur1').contenu.mem).toEqual({n: 2, a: 21, b: 30});
    expect(erreurs).toEqual([]);
  });

  test(`le planning : rythme et journées, les jours passés en rose (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'planning');
    await expect(page.locator('#sht')).toHaveText(T.planning);
    await expect(page.locator('.prow.avant')).toHaveCount(5); // du 19 au 23
    await expect(page.locator('.prow.now')).toHaveCount(1);
    expect(await noteTient(page)).toBe(true);
    expect(await tient(page)).toBe(true);
    await photo(page, `planning-${lang}`);
    await geste(page, 'regler', 'per', 1);
    await geste(page, 'regler', 'cdl', -1);
    await geste(page, 'type', jour(26), 'c');
    await expect(page.locator(`[data-q="type"][data-id="${jour(26)}"][data-v="c"]`)).toBeFocused();
    await geste(page, 'type', jour(28), 'r');
    await expect(page.locator(`[data-id="${jour(28)}"][data-v="r"]`)).toHaveAttribute('aria-pressed', 'true');
    const {per, cdl} = ligneDe(base, 'planhiver1').contenu;
    await enregistrer(page);
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planhiver1').contenu).toMatchObject({
      per: per + 1,
      cdl: cdl - 1,
      types: {[jour(26)]: 'c', [jour(28)]: 'r'},
    });
    expect(erreurs).toEqual([]);
  });

  test(`un jour passé mis en repos : l’aperçu d’abord (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await fenetre(page, 'planning');
    await geste(page, 'type', jour(22), 'r');
    await enregistrer(page);
    await expect(page.locator('#sht')).toHaveText(T.apercu);
    await expect(page.locator('#sheet .lead')).toHaveText(T.passe);
    await photo(page, `planning-apercu-${lang}`);
    expect(base.ecrits).toEqual([]);
    await page.click('[data-act="fa-pl-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planhiver1').contenu.types).toEqual({[jour(22)]: 'r'});
    expect(erreurs).toEqual([]);
  });

  test(`la révision : juz entier, plage, une par une, et son nom (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang, donnees: {rev: {t: 'Test', auto: false, l: [1]}}});
    await fenetre(page, 'revision');
    await expect(page.locator('#sht')).toHaveText(T.revision);
    await expect(page.locator('#pr-t')).toHaveValue('Test');
    expect(await noteTient(page)).toBe(true);
    await page.click('#sheet details.pick summary');
    const liste = page.locator('#sheet .pg2');
    await liste.evaluate(e => (e.scrollTop = e.scrollHeight));
    const avant = await liste.evaluate(e => e.scrollTop);
    await geste(page, 'sourate', '100');
    await expect(page.locator('[data-q="sourate"][data-id="100"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await liste.evaluate(e => e.scrollTop)).toBeGreaterThan(avant - 5); // la liste garde sa place
    await geste(page, 'plage', '', 1); // de 112 à 114 par défaut
    await photo(page, `revision-choix-${lang}`);
    await page.fill('#pr-t', 'Mes sourates');
    await enregistrer(page);
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    const rev = () => ligneDe(base, 'planhiver1').contenu.rev;
    expect(rev()).toMatchObject({t: 'Mes sourates', auto: false, l: [114, 113, 112, 100, 1]});

    // un juz entier, seul, donne son nom ; la relecture en ligne doit être finie avant de rouvrir
    await expect(page.locator('#sf-lire')).toBeEnabled();
    await ouvrirReglage(page, 'revision');
    await page.click('#sheet details.pick summary');
    await geste(page, 'sourate', '1');
    await geste(page, 'juz', '30');
    await expect(page.locator('#pr-t')).toHaveValue(T.amma);
    await photo(page, `revision-${lang}`);
    await enregistrer(page);
    await expect(page.locator('#sheet')).toBeHidden();
    expect(rev()).toMatchObject({t: 'Juz Amma', auto: true, j: [30]});
    expect(rev().l).toHaveLength(37);
    expect(erreurs).toEqual([]);
  });

  test(`sur la tablette, le même aperçu pour un jour passé (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, famille([enfant('k1', 'Enfant A', {jours: JOURS})], {lang}));
    await espaceParent(page, 'plans');
    const types = async () => (await lire(page)).kids[0].s.types;
    const repos = `#c-plan [data-act="type"][data-d="${jour(22)}"][data-t="r"]`;
    await page.click(repos);
    await expect(page.locator('#sht')).toHaveText(T.apercu);
    await photo(page, `planning-apercu-tablette-${lang}`);
    await page.getByRole('button', {name: T.garder}).click();
    await expect(page.locator('#sheet')).toBeHidden();
    expect(await types()).toEqual({});
    await page.click(repos);
    await malgreLApercu(page);
    await expect.poll(types).toEqual({[jour(22)]: 'r'});
    // la question de la nouvelle sourate est restée la même
    await page.selectOption('#m-s', '108');
    await page.click('[data-act="mem-ok"]');
    await expect(page.locator('#sht')).toContainText(T.question);
    await page.click('[data-act="mem-yes"]');
    await expect(page.locator('#sht')).toHaveText(T.pertes);
    await malgreLApercu(page);
    await expect.poll(async () => (await lire(page)).kids[0].s.mem).toEqual({n: 108, a: 1, b: 3});
    expect(erreurs).toEqual([]);
  });
}

test('sans Mémorisation ni Révision, ces lignes se lisent seulement', async ({page}) => {
  await monter(page, {donnees: {tasks: ['l', 'e']}});
  await ouvrirPlan(page, 'planhiver1');
  await expect(page.locator('[data-act="fa-pl-regle"][data-r="taches"]')).toHaveCount(1);
  for (const r of ['sourate', 'planning', 'revision'])
    await expect(page.locator(`[data-act="fa-pl-regle"][data-r="${r}"]`)).toHaveCount(0);
});
