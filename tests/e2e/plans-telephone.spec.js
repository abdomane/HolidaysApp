// Les plans de vacances depuis le téléphone du parent : les lire, en créer, les renommer, changer leurs dates, les
// retirer ; et l'aperçu « avant → après », sur le téléphone comme sur la tablette.
import {expect, test} from '@playwright/test';
import {contenuPlan} from '../../src/core/plans-en-ligne.js';
import {normStore} from '../../src/state/schema.js';
import {AUJOURDHUI, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';
import {NOTE, mesureNote} from '../support/note.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';

const A = 'GIDTEST000k1';
const B = 'GIDTEST000k2';
const JOURS = Object.fromEntries([19, 20, 21, 22, 23].map(n => [jour(n), journee()]));

const autrePlan = (kid, pid, t, ta, start, end) => ({
  s: {...structuredClone(kid.s), pid, t, ta, start, end},
  d: {},
  rec: null,
  old: [],
});
/* Le premier enfant : un plan passé, le plan en cours avec cinq journées, un plan à venir. Le second : le même plan
   en cours, sans journée. */
function enfants() {
  const reglages = {pid: 'planhiver1', t: 'Vacances d’hiver', ta: 'عطلة الشتاء'};
  const a = enfant('k1', 'Enfant A', {reglages, jours: JOURS});
  a.pl = [
    autrePlan(a, 'planpasse1', 'Vacances d’automne', 'عطلة الخريف', '2026-10-17', '2026-11-01'),
    autrePlan(a, 'planfutur1', 'Vacances de février', 'عطلة فبراير', '2027-02-13', '2027-02-28'),
  ];
  const b = enfant('k2', 'Enfant B', {reglages: {...reglages, pid: 'planhiver2', g: 'm'}});
  return [a, b];
}
/* Les lignes qu'une vraie tablette aurait envoyées : ses données sont déjà remises d'aplomb. */
const deLaTablette = kid => normStore({v: 3, kids: [structuredClone(kid)]}).kids[0];
const lignesDe = kid =>
  [deLaTablette(kid), ...deLaTablette(kid).pl].map(v => ({
    enfant_gid: kid.gid,
    genre: 'plan',
    local_id: v.s.pid,
    contenu: contenuPlan(v.s),
    actif: true,
    version: 1,
    modifie_le: '2026-12-23T09:00:00.000Z',
    modifie_depuis: 'tablette',
  }));

/* Ouvre « Plans et programme » du premier enfant. */
async function monter(page, {lang = 'fr', copie = c => c} = {}) {
  const kids = enfants();
  const base = fauxReglages('parent', kids.flatMap(lignesDe));
  const etat = {copies: kids.map(k => copie(ligne(k))), reglages: base};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'plans');
  return {base, etat, erreurs};
}
const rangs = page => page.locator('.sfrub .sfl li');
const ouvrirPlan = (page, pid) => page.click(`[data-act="fa-plan"][data-pid="${pid}"]`);
const ligneDe = (base, pid) => base.lignes.find(l => l.local_id === pid);
const tient = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const photo = (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});

const TEXTES = {
  fr: {
    titre: 'Plans et programme',
    compte: '3 sur 12',
    hiver: 'Vacances d’hiver',
    fini: 'Terminé · lecture seule',
    attend: 'En attente de la tablette',
    cree: 'Plan créé. La tablette le recevra bientôt.',
    enregistre: 'Enregistré. La tablette le recevra bientôt.',
    croise: 'Enfant A : Ces dates croisent un autre plan.',
    apercu: 'Ce changement retire des étoiles',
    garder: 'Ne rien changer',
    renommer: 'Renommer',
    supprimer: 'Retirer « Vacances de février » ?',
    supprime: 'Plan retiré',
    recharger: 'Rechargez la tablette',
    change: 'Modifié depuis un autre appareil',
    prises: 'Dates déjà prises',
  },
  ar: {
    titre: 'الخطط والبرنامج',
    compte: '3 من 12',
    hiver: 'عطلة الشتاء',
    fini: 'منتهية · للقراءة فقط',
    attend: 'بانتظار اللوحة',
    cree: 'تم إنشاء الخطة. ستستلمها اللوحة قريبًا.',
    enregistre: 'تمّ الحفظ. ستستلمه اللوحة قريبًا.',
    croise: 'Enfant A: هذه التواريخ تتقاطع مع خطة أخرى.',
    apercu: 'هذا التغيير ينقص النجوم',
    garder: 'إبقاء كل شيء',
    renommer: 'إعادة تسمية',
    supprimer: 'إزالة «عطلة فبراير»؟',
    supprime: 'تمت إزالة الخطة',
    recharger: 'أعيدوا تحميل اللوحة',
    change: 'عُدِّل من جهاز آخر',
    prises: 'التواريخ محجوزة',
  },
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`la liste des plans, puis un plan (${lang})`, async ({page}) => {
    const {erreurs} = await monter(page, {lang});
    await expect(page.locator('#sf-h')).toHaveText(T.titre);
    await expect(page.locator('.sfc .sft b')).toHaveText(T.compte);
    await expect(rangs(page)).toHaveCount(3);
    await expect(rangs(page).first()).toContainText(T.fini);
    await expect(page.locator('.sfq.att')).toHaveCount(1); // « En cours » : la tablette a déjà tout
    expect(await tient(page)).toBe(true);
    await photo(page, `plans-liste-${lang}`);
    await ouvrirPlan(page, 'planhiver1');
    await expect(page.locator('#sf-h')).toHaveText(T.hiver);
    await expect(page.locator('[data-act="fa-pl-nom"]')).toHaveCount(1);
    await expect(page.locator('[data-act="fa-pl-suppr"]')).toHaveCount(0); // il contient des journées
    expect(await tient(page)).toBe(true);
    await photo(page, `plans-plan-${lang}`);
    await page.click('#sf-ret');
    await expect(page.locator('#sf-h')).toHaveText(T.titre);
    expect(erreurs).toEqual([]);
  });

  test(`un plan changé en ligne attend la tablette (${lang})`, async ({page}) => {
    const {base} = await monter(page, {lang});
    const l = base.lignes.find(x => x.local_id === 'planfutur1');
    l.contenu = {...l.contenu, goal: 5};
    await page.click('#sf-lire');
    await expect(rangs(page).nth(2)).toContainText(T.attend);
    await expect(page.getByText(T.attend)).toHaveCount(1);
  });

  test(`créer un plan pour deux enfants ; un refus pour l’un annule tout (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await page.click('[data-act="fa-pl-neuf"]');
    await page.fill('#pln-t', 'Printemps');
    await page.fill('#pln-a', 'الربيع');
    await page.check(`input[name="pln-kid"][value="${B}"]`);
    // ces dates croisent le plan de février du premier enfant, pas ceux du second
    await page.fill('#pln-start', '2027-02-20');
    await page.fill('#pln-end', '2027-03-05');
    await page.click('#pln-form button[type=submit]');
    await expect(page.locator('#pln-avis')).toHaveText(T.croise);
    expect(base.ecrits).toEqual([]);
    await page.fill('#pln-start', '2027-04-10');
    await page.fill('#pln-end', '2027-04-25');
    await photo(page, `plans-creer-${lang}`);
    await page.click('#pln-form button[type=submit]');
    await expect(page.locator('#toast')).toHaveText(T.cree);
    await expect(page.locator('#sheet')).toBeHidden();
    await expect(rangs(page)).toHaveCount(4);
    expect(base.ecrits).toHaveLength(1); // un seul envoi : tous ou aucun
    const neufs = base.lignes.slice(-2);
    expect(neufs.map(l => l.enfant_gid)).toEqual([A, B]);
    expect(neufs[0].local_id).toMatch(/^[A-Za-z0-9]{4,40}$/);
    expect(neufs[0].local_id).not.toBe(neufs[1].local_id);
    expect(neufs[1].contenu).toMatchObject({t: 'Printemps', ta: 'الربيع', start: '2027-04-10', types: {}});
    expect(erreurs).toEqual([]);
  });

  test(`des dates qui retirent des étoiles sont d’abord montrées (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await ouvrirPlan(page, 'planhiver1');
    const avancer = async () => {
      await page.click('[data-act="fa-pl-nom"]');
      await page.fill('#pln-end', jour(21));
      await page.click('#pln-form button[type=submit]');
      await expect(page.locator('#sht')).toHaveText(T.apercu);
    };
    await avancer();
    await expect(page.locator('.apr li').first()).toContainText(lang === 'ar' ? '←' : '→');
    await expect(page.locator('#sheet .lead')).not.toContainText('..'); // « 21 déc. » garde un seul point
    expect(await tient(page)).toBe(true);
    await photo(page, `plans-apercu-${lang}`);
    await page.getByRole('button', {name: T.garder}).click();
    await expect(page.locator('#sheet')).toBeHidden();
    expect(base.ecrits).toEqual([]);
    await avancer();
    await page.click('[data-act="fa-pl-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    await expect(page.locator('#sheet')).toBeHidden();
    expect(ligneDe(base, 'planhiver1')).toMatchObject({version: 2, contenu: {end: jour(21)}});
    expect(erreurs).toEqual([]);
  });

  test(`un plan terminé ne change que de nom (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    const avant = structuredClone(ligneDe(base, 'planpasse1').contenu);
    await ouvrirPlan(page, 'planpasse1');
    await expect(page.locator('[data-act="fa-pl-suppr"]')).toHaveCount(0);
    await page.getByRole('button', {name: T.renommer}).click();
    await expect(page.locator('#pln-start')).toHaveCount(0);
    await page.fill('#pln-t', 'Toussaint');
    await page.click('#pln-form button[type=submit]');
    await expect(page.locator('#toast')).toHaveText(T.enregistre);
    expect(ligneDe(base, 'planpasse1').contenu).toEqual({...avant, t: 'Toussaint'});
    expect(erreurs).toEqual([]);
  });

  test(`retirer un plan sans données (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await ouvrirPlan(page, 'planfutur1');
    await page.click('[data-act="fa-pl-suppr"]');
    await expect(page.locator('#sht')).toHaveText(T.supprimer);
    await photo(page, `plans-retirer-${lang}`);
    await page.click('[data-act="fa-pl-suppr-ok"]');
    await expect(page.locator('#toast')).toHaveText(T.supprime);
    await expect(page.locator('#sf-h')).toHaveText(T.titre);
    await expect(rangs(page)).toHaveCount(2);
    expect(ligneDe(base, 'planfutur1')).toMatchObject({
      actif: false,
      contenu: {start: '2027-02-13', end: '2027-02-28'},
    });
    expect(erreurs).toEqual([]);
  });

  test(`modifié ailleurs, ou dates prises entre-temps : rien n’est écrasé (${lang})`, async ({page}) => {
    const {base, erreurs} = await monter(page, {lang});
    await ouvrirPlan(page, 'planfutur1');
    await page.click('[data-act="fa-pl-nom"]');
    await page.fill('#pln-t', 'Mon nom');
    const l = ligneDe(base, 'planfutur1');
    Object.assign(l, {version: 2, contenu: {...l.contenu, t: 'Nom de la tablette'}});
    await page.click('#pln-form button[type=submit]');
    await expect(page.locator('#pln-avis')).toContainText(T.change);
    await expect(page.locator('#pln-t')).toHaveValue('Nom de la tablette');
    expect(l.contenu.t).toBe('Nom de la tablette');
    // un autre parent crée un plan en mars : la base refuse, le téléphone ne le savait pas
    base.lignes.push({
      ...l,
      local_id: 'planmars01',
      contenu: {...l.contenu, start: '2027-03-10', end: '2027-03-20'},
    });
    await page.fill('#pln-end', '2027-03-15');
    await page.click('#pln-form button[type=submit]');
    await expect(page.locator('#pln-avis')).toContainText(T.prises);
    expect(l.version).toBe(2);
    expect(erreurs).toEqual([]);
  });

  test(`tablette pas encore rechargée : les plans se lisent sans se modifier (${lang})`, async ({page}) => {
    const sansPlans = c => ({...c, contenu: {...c.contenu, plans: undefined}});
    const {erreurs} = await monter(page, {lang, copie: sansPlans});
    await expect(page.locator('.sfrub .warn')).toContainText(T.recharger);
    await expect(page.locator('[data-act="fa-pl-neuf"]')).toHaveCount(0);
    await ouvrirPlan(page, 'planhiver1');
    await expect(page.locator('[data-act="fa-pl-nom"], [data-act="fa-pl-suppr"]')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });

  test(`sur la tablette aussi, des dates qui retirent des étoiles sont montrées (${lang})`, async ({
    page,
  }) => {
    const kid = enfant('k1', 'Enfant A', {jours: {...JOURS, [AUJOURDHUI]: journee()}});
    const erreurs = await ouvrir(page, famille([kid], {lang}));
    await espaceParent(page, 'plans');
    const fin = page.locator('#p-end');
    const avancer = async () => {
      await fin.fill(jour(21));
      await expect(page.locator('#sht')).toHaveText(T.apercu);
    };
    await avancer();
    expect(await tient(page)).toBe(true);
    await photo(page, `plans-apercu-tablette-${lang}`);
    await page.getByRole('button', {name: T.garder}).click();
    await expect(fin).toHaveValue('2027-01-03');
    expect((await lire(page)).kids[0].s.end).toBe('2027-01-03');
    await avancer();
    await page.click('[data-act="dates-ok"]');
    await expect(page.locator('#sheet')).toBeHidden();
    await expect(fin).toHaveValue(jour(21));
    await expect.poll(async () => (await lire(page)).kids[0].s.end).toBe(jour(21));
    expect(erreurs).toEqual([]);
  });
}

const NOTES = {
  fr: 'Modifié sur la tablette, le 23 déc.',
  ar: 'عُدِّل على اللوحة بتاريخ 23 ديسمبر',
};

for (const [lang, texte] of Object.entries(NOTES))
  test(`dans un plan, la note « modifié sur la tablette » tient sur une ligne (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 780});
    const {base, erreurs} = await monter(page, {lang});
    for (const pid of ['planpasse1', 'planfutur1']) ligneDe(base, pid).version = 2;
    await page.click('#sf-lire');
    // un plan à venir (la ligne « Nom et dates » est un bouton), puis un plan terminé (elle se lit seulement)
    for (const pid of ['planfutur1', 'planpasse1']) {
      await ouvrirPlan(page, pid);
      const note = page.locator('.sfpl .sfq.bleu');
      await expect(note).toHaveText(texte);
      expect(await mesureNote(note)).toEqual(NOTE);
      expect(await tient(page)).toBe(true);
      await photo(page, `note-${pid}-${lang}`);
      await page.click('#sf-ret');
    }
    expect(erreurs).toEqual([]);
  });
