// Les plans de vacances sur le téléphone du parent.
import {expect, test} from '@playwright/test';
import {contenuPlan} from '../../src/core/plans-en-ligne.js';
import {normStore} from '../../src/state/schema.js';
import {enfant, jour, journee} from '../fixtures/jeux.js';
import {ouvrir} from '../support/app.js';
import {fauxReglages} from '../support/faux-reglages.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';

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
    recharger: 'Rechargez la tablette',
  },
  ar: {
    titre: 'الخطط والبرنامج',
    compte: '3 من 12',
    hiver: 'عطلة الشتاء',
    fini: 'منتهية · للقراءة فقط',
    attend: 'بانتظار اللوحة',
    recharger: 'أعيدوا تحميل اللوحة',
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

  test(`tablette pas encore rechargée : le téléphone le dit (${lang})`, async ({page}) => {
    const sansPlans = c => ({...c, contenu: {...c.contenu, plans: undefined}});
    const {erreurs} = await monter(page, {lang, copie: sansPlans});
    await expect(page.locator('.sfrub .warn')).toContainText(T.recharger);
    await expect(rangs(page)).toHaveCount(3);
    expect(erreurs).toEqual([]);
  });
}
