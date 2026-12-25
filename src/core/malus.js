/* Malus : retirent des étoiles, jamais des points de compétition ; rattrapé = divisé par deux. Le coefficient réglé
   par le parent dit quelle part de leur somme est vraiment retirée. */
import {COEFS_MALUS} from '../data/programme.js';
export const mv = e => (e.r ? Math.floor(e.v / 2) : e.v);
/* malus : les malus de la famille, rangés par enfant (gid) puis par identifiant. */
export const malusList = (malus, g) =>
  Object.values(malus[g] || {})
    .filter(e => !e.x)
    .sort((a, b) => b.at - a.at);
export const malusSum = (malus, g) => malusList(malus, g).reduce((a, e) => a + mv(e), 0);
export const coefMalus = c => (COEFS_MALUS.includes(c) ? c : 0);
/* Somme actuelle (rattrapages compris) × coefficient, arrondie vers le bas. Les malus enregistrés, anciens compris,
   ne sont ni modifiés ni effacés : changer le coefficient suffit à les faire compter à nouveau. */
export const malusRetire = (malus, g, c) => Math.floor(malusSum(malus, g) * coefMalus(c));
