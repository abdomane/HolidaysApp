/* Ce que rapportent les missions d'un plan : valeurs seulement, sans état ni langue.
   - une mission faite dans la liste du jour rapporte 1 étoile ;
   - une mission faite hors de la liste du jour rapporte des pièces d'or (1 par défaut, réglable par tâche) ;
   - une journée complète rapporte 2 étoiles ;
   - une récitation rapporte 10 étoiles le premier jour, puis 2 par jour suivant, sans l'étoile de la
     mission « mémorisation » de ces jours.
   Un jour passé garde ce qu'il a rapporté (`x.g`, voir acquis.js) : il est relu, pas recalculé. */
import {IDS} from '../data/programme.js';
import {iso, today} from './dates.js';
import {dayStat, isDone} from './memorisation.js';

const PIECES_HORS_LISTE = 1;
/* Pièces d'or pour une mission de cette tâche faite hors de la liste du jour. */
export const piecesParMission = (s, id) => {
  const v = s.pcm && s.pcm[id];
  return Number.isInteger(v) && v >= 0 ? v : PIECES_HORS_LISTE;
};

/* Le jour où la récitation a été validée ; sans heure, celui qu'elle porte. */
export const jourDeRecitation = r => (r.at ? iso(new Date(r.at)) : r.d);
/* Les jours qui suivent le premier jour de récitation : retenus à la validation, sinon ceux du plan. */
export const joursSuivants = (rec, P) => (rec ? (rec.s ?? Math.max(0, P.rec.length - 1)) : 0);

/* Ce que rapporte la journée d, calculé avec les réglages actuels :
   {etoiles: {tâche: 1}, pieces: {tâche: pièces}, fleur}. */
export function gainsDuJour(k, d, P, T = today()) {
  const row = P.by[d],
    ds = dayStat(k, d, P, T),
    recit = !!row && row.kind === 'recit',
    etoiles = {},
    pieces = {};
  for (const id of IDS.concat(Object.keys(k.s.cust))) {
    if ((recit && id === 'h') || !isDone(k, d, id, row, T)) continue;
    if (ds.on.includes(id)) etoiles[id] = 1;
    else pieces[id] = piecesParMission(k.s, id);
  }
  return {etoiles, pieces, fleur: ds.full};
}
/* Les jours qui rapportent, avec leurs gains : acquis pour un jour passé, calculés sinon. */
export function gainsDuPlan(k, P, T = today()) {
  const jours = new Set(Object.keys(k.d));
  /* un jour de récitation déjà passé sans rien de noté ne rapporte plus rien */
  if (k.rec) P.rec.filter(d => d >= T || jourDeRecitation(k.rec) <= d).forEach(d => jours.add(d));
  return [...jours].map(d => {
    const g = d < T && k.d[d]?.g;
    return [d, g ? {etoiles: g.e || {}, pieces: g.p || {}, fleur: !!g.f} : gainsDuJour(k, d, P, T)];
  });
}
export function missionsDuPlan(k, P) {
  const taches = {},
    hors = {};
  let fleurs = 0,
    pieces = 0;
  for (const [, g] of gainsDuPlan(k, P)) {
    for (const id of Object.keys(g.etoiles)) taches[id] = (taches[id] || 0) + 1;
    for (const [id, n] of Object.entries(g.pieces)) {
      hors[id] = (hors[id] || 0) + 1;
      pieces += n;
    }
    if (g.fleur) fleurs++;
  }
  /* une récitation : un premier jour à 10 étoiles, les autres jours à 2 */
  const suite = joursSuivants(k.rec, P) + k.old.reduce((a, r) => a + (r.s || 0), 0);
  return {taches, hors, pieces, fleurs, recit: (k.rec ? 1 : 0) + k.old.length, suite};
}
