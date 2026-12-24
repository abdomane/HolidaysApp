/* Un plan créé ou redaté depuis le téléphone : les mêmes refus que sur la tablette, avec les plans que le téléphone
   connaît (en ligne et pas encore partis de la tablette). */
import {IDS, MAXP, MAXT} from '../data/programme.js';
import {okISO, span} from './dates.js';
import {DUREE_MAX} from './plan-modifs.js';
import {contenuPlan} from './plans-en-ligne.js';

/* plans : les réglages des plans connus ; pid : le plan redaté, absent pour un nouveau. Renvoie une raison ou ''. */
export function refusDates(plans, {start, end, pid}) {
  if (!okISO(start) || !okISO(end) || end < start) return 'dates';
  if (span(start, end).length > DUREE_MAX) return 'duree';
  const autres = plans.filter(s => s.pid !== pid);
  if (!pid && autres.length >= MAXP) return 'trop';
  return autres.some(s => start <= s.end && end >= s.start) ? 'chevauche' : '';
}

const nom = v =>
  String(v || '')
    .trim()
    .slice(0, 40);

/* modele : les réglages du plan affiché de l'enfant, repris sauf les types de journée. saisie : {t, ta, start, end,
   tasks}. Renvoie {contenu}, prêt pour la base, ou {refus}. */
export function preparerPlan(modele, plans, {t, ta, start, end, tasks}) {
  const refus = refusDates(plans, {start, end});
  if (refus) return {refus};
  const ok = [...new Set(tasks)].filter(id => IDS.includes(id) || modele.cust[id]).slice(0, MAXT);
  if (!ok.length) return {refus: 'taches'};
  const s = {...structuredClone(modele), t: nom(t), start, end, tasks: ok, types: {}};
  if (nom(ta)) s.ta = nom(ta);
  else delete s.ta;
  return {contenu: contenuPlan(s)};
}
