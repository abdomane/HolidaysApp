/* Pièces d'or : gagnées par les bonnes actions que le parent valide, converties en étoiles à 4 pour 1.
   Elles sont à l'enfant, pas à un plan : elles se cumulent d'un plan à l'autre. */
import {iso} from './dates.js';
import {PIECES_PAR_ETOILE as TAUX} from '../data/programme.js';
import {plan} from './memorisation.js';
import {missionsDuPlan, piecesParMission} from './missions.js';
import {vues} from './plans.js';

const ba = k => k.ba || {list: [], req: [], got: [], conv: [], creq: []};
const somme = (a, cle) => a.reduce((t, x) => t + x[cle], 0);

/* Pièces des missions faites hors de la liste du jour, dans tous les plans de l'enfant. */
export function piecesHorsListe(k) {
  let n = 0;
  for (const v of vues(k))
    for (const [id, fois] of Object.entries(missionsDuPlan(v, plan(v)).hors))
      n += fois * piecesParMission(v.s, id);
  return n;
}
/* Les bonnes actions validées par le parent, plus les missions faites hors de la liste du jour. */
export const gagnees = k => somme(ba(k).got, 'n') + piecesHorsListe(k);
/* Jamais plus de pièces converties que de pièces gagnées. */
export const converties = k => Math.min(somme(ba(k).conv, 'p'), gagnees(k));
export const reservees = k => somme(ba(k).creq, 'p');
export const possedees = k => gagnees(k) - converties(k);
/* Les pièces qu'on peut encore demander à convertir. */
export const libres = k => Math.max(0, possedees(k) - reservees(k));
export const blocsLibres = k => Math.floor(libres(k) / TAUX);
export const etoilesConverties = k => Math.floor(converties(k) / TAUX);

const maxParJour = 5,
  maxEnAttente = 10;
/* La bonne action que l'enfant dit avoir faite : elle attend la validation du parent. */
export function declarer(k, {id, t, a, cle, c, note, at}) {
  const b = ba(k);
  /* les habitudes du jour (champ h) ont leurs propres règles : elles ne comptent pas ici */
  const libres = x => !x.h;
  if (b.req.filter(libres).length >= maxEnAttente) return {refus: 'attente'};
  const jour = iso(new Date(at)),
    ceJour = [...b.req, ...b.got].filter(x => libres(x) && iso(new Date(x.at)) === jour).length;
  if (ceJour >= maxParJour) return {refus: 'jour'};
  b.req.push({id, t, ...(a ? {a} : {}), k: cle || '', c, note: note || '', at});
  return {ok: true};
}
function noter(k, id, n, at, acceptee) {
  const b = ba(k),
    q = b.req.find(x => x.id === id);
  if (!q) return {refus: 'inconnue'};
  b.req = b.req.filter(x => x.id !== id);
  if (acceptee)
    b.got.push({
      id: q.id,
      t: q.t,
      ...(q.a ? {a: q.a} : {}),
      k: q.k,
      n,
      at,
      ...(q.h ? {h: q.h, jr: q.jr} : {}),
    });
  return {ok: true};
}
/* Valide (n pièces) ou refuse (n = 0) une déclaration. */
export const valider = (k, id, n, at) => noter(k, id, n, at, n > 0);
/* Une habitude vaut ce que dit sa demande, même 0 pièce : validée, elle reste validée. */
export const validerHabitude = (k, id, at) => noter(k, id, ba(k).req.find(x => x.id === id)?.c, at, true);
/* Le parent donne des pièces pour une bonne action qu'il a vue. */
export function donner(k, {id, t, a, cle, n, at}) {
  ba(k).got.push({id, t, ...(a ? {a} : {}), k: cle || '', n, at});
  return {ok: true};
}
/* L'enfant demande à convertir des blocs de 4 pièces ; ces pièces sont réservées jusqu'à la réponse. */
export function demanderConversion(k, blocs, id, at) {
  if (!Number.isInteger(blocs) || blocs < 1 || blocs > blocsLibres(k)) return {refus: 'solde'};
  ba(k).creq.push({id, p: blocs * TAUX, at});
  return {ok: true};
}
export function annulerConversion(k, id) {
  const b = ba(k);
  b.creq = b.creq.filter(x => x.id !== id);
}
export function accorderConversion(k, id, at) {
  const b = ba(k),
    q = b.creq.find(x => x.id === id);
  if (!q || q.p > possedees(k)) return {refus: 'solde'};
  b.creq = b.creq.filter(x => x.id !== id);
  b.conv.push({id: q.id, p: q.p, at});
  return {ok: true};
}
