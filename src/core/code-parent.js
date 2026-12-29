/* Ce qui protège le code parent : les essais comptés. Valeurs seulement ; les heures viennent de l'appelant. */
import {obj} from './outils.js';

export const ESSAIS = 5;
export const ATTENTE = 5 * 60000;

const entier = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);

/* n : codes faux de suite. fin : heure où l'on peut réessayer (0 : tout de suite). */
export function normCode(x) {
  const e = obj(x) ? x : {};
  return {n: Math.min(entier(e.n), ESSAIS - 1), fin: entier(e.fin)};
}
/* Horloge reculée : jamais plus que l'attente entière, qui repart de maintenant. */
export function attendre(e, t) {
  if (e.fin > t + ATTENTE) return {...e, fin: t + ATTENTE};
  return e.fin && e.fin <= t ? {...e, fin: 0} : e;
}
export const codeFaux = (e, t) =>
  e.n + 1 >= ESSAIS ? {...e, n: 0, fin: t + ATTENTE} : {...e, n: e.n + 1, fin: 0};
