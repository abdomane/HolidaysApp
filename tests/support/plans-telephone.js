// Les plans de vacances sur le téléphone d'un parent : deux enfants fabriqués et leurs plans en ligne.
import {contenuPlan} from '../../src/core/plans-en-ligne.js';
import {normStore} from '../../src/state/schema.js';
import {enfant, jour, journee} from '../fixtures/jeux.js';
import {ouvrir} from './app.js';
import {fauxReglages} from './faux-reglages.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from './serveur-parent.js';

export const JOURS = Object.fromEntries([19, 20, 21, 22, 23].map(n => [jour(n), journee()]));

const autrePlan = (kid, pid, t, ta, start, end) => ({
  s: {...structuredClone(kid.s), pid, t, ta, start, end},
  d: {},
  rec: null,
  old: [],
});
/* Le premier enfant : un plan passé, le plan en cours avec cinq journées, un plan à venir. Le second : le même plan
   en cours, sans journée ; frere : ses réglages. */
function enfants({jours = JOURS, frere, ...plus} = {}) {
  const reglages = {pid: 'planhiver1', t: 'Vacances d’hiver', ta: 'عطلة الشتاء'};
  const a = enfant('k1', 'Enfant A', {reglages: {...reglages, ...plus}, jours});
  a.pl = [
    autrePlan(a, 'planpasse1', 'Vacances d’automne', 'عطلة الخريف', '2026-10-17', '2026-11-01'),
    autrePlan(a, 'planfutur1', 'Vacances de février', 'عطلة فبراير', '2027-02-13', '2027-02-28'),
  ];
  const b = enfant('k2', 'Enfant B', {reglages: {...reglages, pid: 'planhiver2', g: 'm', ...frere}});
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

/* Ouvre « Plans et programme » du premier enfant ; donnees : ses journées (jours) et ses réglages. */
export async function monter(page, {lang = 'fr', copie = c => c, donnees} = {}) {
  const kids = enfants(donnees);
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
export const rangs = page => page.locator('.sfrub .sfl li');
export const ouvrirPlan = (page, pid) => page.click(`[data-act="fa-plan"][data-pid="${pid}"]`);
export const ligneDe = (base, pid) => base.lignes.find(l => l.local_id === pid);
export const tient = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
export const photo = (page, nom) =>
  process.env.VUE && page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled'});
