/* Le passé est acquis : à minuit, chaque journée garde ce qu'elle a rapporté (`x.g`), et plus rien ne le change, ni un
   réglage du plan ni une saisie faite après coup. `g` : {e: {tâche: 1} étoiles, p: {tâche: pièces}, f: 1 si complète}.
   La récitation garde de même ses jours suivants (`rec.s`). Seule exception : la fleur qu'une récitation déclarée ce
   jour-là aurait complétée est mise de côté jusqu'à la réponse du parent (declaration.js). */
import {iso, today} from './dates.js';
import {siConfirmee} from './declaration.js';
import {plan} from './memorisation.js';
import {gainsDuJour, jourDeRecitation, joursSuivants} from './missions.js';
import {vues} from './plans.js';

/* La journée d comme elle était ce jour-là : ses tâches, son objectif, et la récitation si elle était déjà faite. */
function vueDuJour(v, d) {
  const x = v.d[d] || {},
    s = {...v.s, tasks: x.tk?.length ? x.tk : v.s.tasks, goal: x.goal || v.s.goal};
  return {...v, s, rec: v.rec && jourDeRecitation(v.rec) <= d ? v.rec : null};
}
const court = o => (Object.keys(o).length ? o : undefined);
function acquis({etoiles, pieces, fleur}) {
  const g = {e: court(etoiles), p: court(pieces), f: fleur ? 1 : undefined};
  return Object.fromEntries(Object.entries(g).filter(([, v]) => v));
}

/* Fige les journées passées de k qui ne le sont pas encore. `ancien` : des données d'avant cette règle, qui gardent
   exactement le total calculé aujourd'hui ; un `g` ou un `s` qui s'y trouve vient d'un retour à la version d'avant,
   qui ne les lisait plus : ils sont refaits.
   Une journée qui n'est pas passée garde son `g` sans qu'il compte (l'horloge de la tablette a reculé) : seul un
   geste sur cette journée l'enlève (state/enfant.js). Une horloge déréglée ne fait donc rien perdre. */
export function figer(k, T = today(), ancien = false) {
  for (const v of vues(k)) {
    const dite = siConfirmee(v),
      rec = v.rec || dite,
      P = ancien || rec ? plan(v, T) : null; // rien d'autre n'en a besoin
    if (ancien) for (const r of [v.rec, ...v.old]) if (r) delete r.s;
    if (v.rec && v.rec.s === undefined) v.rec.s = joursSuivants(v.rec, P);
    /* un jour de récitation peut rapporter sans rien de noté */
    if (rec)
      for (const d of P.rec)
        if (d < T && !v.d[d] && (ancien || jourDeRecitation(rec) <= d))
          v.d[d] = {tk: [...v.s.tasks], goal: v.s.goal};
    const gains = {},
      deCote = new Set(v.dem?.f);
    for (const [d, x] of Object.entries(v.d)) {
      if (!x) continue;
      if (ancien) delete x.g;
      if (d < T && !x.g) {
        const w = ancien ? v : vueDuJour(v, d);
        gains[d] = acquis(ancien ? gainsDuJour(w, d, P, T) : gainsDuJour(w, d, plan(w, d), d));
        /* la même journée, au même moment, si le parent avait déjà confirmé */
        const si = dite && vueDuJour({...v, rec: dite}, d);
        if (si && !gains[d].f && gainsDuJour(si, d, plan(si, d), d).fleur) deCote.add(d);
        else deCote.delete(d);
      }
    }
    /* écrits à la fin : le calcul d'un jour ne dépend pas d'un autre déjà figé */
    for (const [d, g] of Object.entries(gains)) v.d[d].g = g;
    if (!dite) continue;
    if (deCote.size) v.dem.f = [...deCote].sort();
    else delete v.dem.f;
  }
}
/* Le jour où la récitation a été validée est passé : elle ne s'annule plus. */
export const recitationAcquise = (rec, T = today()) => !!rec && !!rec.at && iso(new Date(rec.at)) < T;
