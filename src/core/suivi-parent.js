/* Ce que le parent voit d'un enfant sur son téléphone, calculé avec les mêmes règles que la tablette. */
import {span, today} from './dates.js';
import {stars} from './etoiles.js';
import {etat} from './habitudes.js';
import {malusRetire} from './malus.js';
import {TT, dayStat, learned, plan, totals} from './memorisation.js';
import {possedees} from './pieces.js';
import {statut} from './plans.js';

/* Ce qui attend la réponse du parent, dans l'ordre d'affichage. `type` et `cible` sont ceux de la table
   `demandes` (docs/securite/conception-supabase.md) : la réponse à distance partira de ces lignes. */
export function attentes(k) {
  const lignes = (type, liste) => liste.map(ligne => ({type, cible: ligne.id, ligne}));
  return [
    ...lignes(
      'habitude',
      k.ba.req.filter(x => x.h),
    ),
    ...lignes(
      'action',
      k.ba.req.filter(x => !x.h),
    ),
    ...lignes('conversion', k.ba.creq),
    ...lignes('recompense', k.rw.req),
  ];
}

/* k : l'enfant, avec le plan du jour affiché ; malus : les siens ; coef : celui de sa tablette, rien si elle ne le
   connaît pas encore (elle compte alors les malus en entier). */
export function resume(k, malus, T = today(), coef = null) {
  const P = plan(k),
    jour = dayStat(k, T, P),
    jours = span(k.s.start, k.s.end);
  return {
    etoiles: stars(k, P, malusRetire({[k.gid]: malus}, k.gid, coef ?? 1)),
    pieces: possedees(k),
    statut: statut(k.s, T),
    missions: jour.req.map(id => ({id, fait: jour.done.includes(id)})),
    habitudes: k.ha.list.map(h => ({habitude: h, etat: etat(k, h.id, T)})),
    plan: {
      rang: jours.indexOf(T) + 1,
      jours: jours.length,
      fleurs: totals(k, P).full,
      appris: learned(k),
      versets: k.s.tasks.includes('h') ? TT(k) : 0,
    },
    attentes: attentes(k),
  };
}
