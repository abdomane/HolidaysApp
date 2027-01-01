/* Le parent a-t-il choisi une sourate pour ce plan ? Aucun champ ne le dit : un plan créé sans mémorisation ni révision
   porte les valeurs de repli de la lecture des données (state/schema.js), jamais montrées. Elles se reconnaissent ici,
   pour qu'Al-Hashr ou le Juz Amma ne s'imposent pas quand une de ces missions est ajoutée plus tard.
   v : un plan vu comme un enfant ({s, d, rec, old, dem}) ; s suffit. */
import {changerRevision} from './plan-modifs.js';

const MEM_DE_REPLI = {n: 59, a: 1, b: 24};
const AMMA = [78, 114];

const jours = v => Object.values(v.d || {});
const memorisationChoisie = v =>
  v.s.tasks.includes('h') ||
  ['n', 'a', 'b'].some(c => v.s.mem[c] !== MEM_DE_REPLI[c]) ||
  !!(v.rec || v.dem || v.old?.length) ||
  jours(v).some(x => x?.h);
const ammaEntier = l => l.length === AMMA[1] - AMMA[0] + 1 && l.every(n => n >= AMMA[0]);
const revisionChoisie = v =>
  v.s.tasks.includes('j') ||
  (v.s.rev.l.length > 0 && !ammaEntier(v.s.rev.l)) ||
  jours(v).some(x => x?.j?.length);

/* Parmi les missions taches, celles dont la sourate reste à demander : « h » (mémorisation), « j » (révision). */
export const aChoisir = (v, taches) =>
  ['h', 'j'].filter(id => taches.includes(id) && !(id === 'h' ? memorisationChoisie : revisionChoisie)(v));

/* La révision des sourates l, nommée par ses juz entiers ; « Révision » est le nom ordinaire, traduit à l'affichage.
   Sans nom de juz (auto : false), la fiche à imprimer donne la liste des sourates. */
export function revisionNeuve(l) {
  const s = {rev: {t: 'Révision', auto: true, j: [], l: []}};
  changerRevision(s, l);
  s.rev.auto = !l.length || s.rev.j.length > 0;
  return s.rev;
}
