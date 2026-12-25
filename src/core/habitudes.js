/* Habitudes de chaque jour : l'enfant coche, le parent valide, chaque habitude validée rapporte les pièces d'or de son
   catalogue (de 0 à 20). Elles passent par le circuit des bonnes actions (`ba`) : une habitude cochée attend dans
   `ba.req` avec le champ `h` (l'habitude) et `jr` (le jour), puis devient une ligne de `ba.got` quand le parent la
   valide. L'enfant ne coche que le jour même ; le parent peut noter un jour passé.
   Une habitude ne se coche qu'une fois par jour ; elle n'entre pas dans les limites des bonnes actions libres. */
import {add, okISO, today} from './dates.js';
import {validerHabitude} from './pieces.js';

const pareilQue = (id, jour) => x => x.h === id && x.jr === jour;
const liste = k => (k.ha ? k.ha.list : []);

/* '' (pas cochée), 'attente' (cochée, le parent n'a pas répondu) ou 'validee'. */
export function etat(k, id, jour) {
  if (k.ba.got.some(pareilQue(id, jour))) return 'validee';
  return k.ba.req.some(pareilQue(id, jour)) ? 'attente' : '';
}
export function progres(k, jour) {
  const habitudes = liste(k);
  return {total: habitudes.length, faites: habitudes.filter(h => etat(k, h.id, jour)).length};
}
export function cocher(k, id, jour, rid, at) {
  const h = liste(k).find(x => x.id === id);
  if (!h) return {refus: 'inconnue'};
  if (etat(k, id, jour)) return {refus: 'deja'};
  k.ba.req.push({
    id: rid,
    t: h.t,
    ...(h.a ? {a: h.a} : {}),
    k: h.k || '',
    c: h.c,
    note: '',
    at,
    h: id,
    jr: jour,
  });
  return {ok: true};
}
/* L'enfant se trompe : il décoche tant que le parent n'a pas validé. */
export function decocher(k, id, jour) {
  if (etat(k, id, jour) !== 'attente') return {refus: etat(k, id, jour) ? 'validee' : 'pas-cochee'};
  k.ba.req = k.ba.req.filter(x => !pareilQue(id, jour)(x));
  return {ok: true};
}
export const enAttente = k => k.ba.req.filter(x => x.h);
/* Valide toutes les habitudes qui attendent, avec les pièces prévues pour chacune. */
export function validerTout(k, at) {
  const attente = enAttente(k);
  for (const q of attente) validerHabitude(k, q.id, at);
  return attente.length;
}
/* Le parent note les habitudes d'un jour passé (feuille imprimée) : validées aussitôt, jamais deux fois. */
const JOURS_EN_ARRIERE = 31;
export const premierJour = T => add(T, -JOURS_EN_ARRIERE);
export const dateSaisissable = (jour, T) => okISO(jour) && jour <= T && jour >= premierJour(T);
export function saisirJour(k, jour, ids, nouvelId, at, T = today()) {
  if (!dateSaisissable(jour, T)) return {refus: 'date'};
  let pieces = 0;
  for (const id of ids) {
    if (!etat(k, id, jour)) cocher(k, id, jour, nouvelId(), at);
    const q = k.ba.req.find(pareilQue(id, jour));
    if (!q) continue;
    validerHabitude(k, q.id, at);
    pieces += q.c;
  }
  return {pieces};
}
