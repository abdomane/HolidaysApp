/* Ce que rapportent les missions d'un plan : valeurs seulement, sans état ni langue.
   - une mission faite dans la liste du jour rapporte 1 étoile ;
   - une mission faite hors de la liste du jour rapporte des pièces d'or (1 par défaut, réglable par tâche) ;
   - une journée complète rapporte 2 étoiles ;
   - une récitation rapporte 10 étoiles le premier jour, puis 2 par jour suivant, sans l'étoile de la
     mission « mémorisation » de ces jours. */
import {IDS} from '../data/programme.js';
import {dayStat, isDone} from './memorisation.js';

export const PIECES_HORS_LISTE = 1;
/* Pièces d'or pour une mission de cette tâche faite hors de la liste du jour. */
export const piecesParMission = (s, id) => {
  const v = s.pcm && s.pcm[id];
  return Number.isInteger(v) && v >= 0 ? v : PIECES_HORS_LISTE;
};

export function missionsDuPlan(k, P) {
  const taches = {},
    hors = {};
  let fleurs = 0;
  const days = new Set(Object.keys(k.d));
  if (k.rec) P.rec.forEach(d => days.add(d));
  const all = IDS.concat(Object.keys(k.s.cust));
  for (const d of days) {
    const row = P.by[d],
      ds = dayStat(k, d, P),
      recit = !!row && row.kind === 'recit';
    for (const id of all) {
      if (recit && id === 'h') continue;
      if (!isDone(k, d, id, row)) continue;
      const lot = ds.on.includes(id) ? taches : hors;
      lot[id] = (lot[id] || 0) + 1;
    }
    if (ds.full) fleurs++;
  }
  /* récitation en cours : un premier jour à 10 étoiles, les autres jours du plan à 2 */
  const suite = k.rec ? Math.max(0, P.rec.length - 1) : 0;
  return {taches, hors, fleurs, recit: (k.rec ? 1 : 0) + k.old.length, suite};
}
