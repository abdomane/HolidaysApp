/* Habitudes de chaque jour : l'enfant coche, le parent valide, chaque habitude validée rapporte des pièces d'or.
   Elles passent par le circuit des bonnes actions (`ba`) : une habitude cochée attend dans `ba.req` avec le champ
   `h` (l'habitude) et `jr` (le jour), puis devient une ligne de `ba.got` quand le parent la valide.
   Une habitude ne se coche qu'une fois par jour ; elle n'entre pas dans les limites des bonnes actions libres. */
import {valider} from './pieces.js';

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
  for (const q of attente) valider(k, q.id, q.c, at);
  return attente.length;
}
