/* Ce qui protège le code parent : les essais comptés et le délai du code oublié. Valeurs seulement ; les heures viennent
   de l'appelant. */
import {obj} from './outils.js';

export const ESSAIS = 5;
export const ATTENTE = 5 * 60000;
export const DELAI = 24 * 3600000;

const entier = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);

/* n : codes faux de suite. fin : heure où l'on peut réessayer (0 : tout de suite).
   dem : la demande de nouveau code, à l'heure de la tablette (le) et à celle du serveur (srv, 0 si inconnue).
   chg : dernier changement du code. avis : le parent doit apprendre que c'était après un oubli. */
export function normCode(x) {
  const e = obj(x) ? x : {};
  return {
    n: Math.min(entier(e.n), ESSAIS - 1),
    fin: entier(e.fin),
    dem: obj(e.dem) && entier(e.dem.le) ? {le: e.dem.le, srv: entier(e.dem.srv)} : null,
    chg: entier(e.chg),
    avis: e.avis === true,
  };
}
/* Horloge reculée : jamais plus que l'attente entière, qui repart de maintenant. */
export function attendre(e, t) {
  if (e.fin > t + ATTENTE) return {...e, fin: t + ATTENTE};
  return e.fin && e.fin <= t ? {...e, fin: 0} : e;
}
/* Où en est la demande : {dem, reste}. t : heure de la tablette ; srv : heure du serveur, ou 0 sans réseau.
   Dès que le serveur a répondu une fois, lui seul compte quand il répond : avancer l'horloge ne sert à rien.
   Horloge reculée : l'attente repart de maintenant. */
export function suivreDemande(dem, t, srv) {
  const le = Math.min(dem.le, t);
  let vu = dem.srv;
  if (srv && (!vu || vu > srv)) vu = srv - Math.max(0, Math.min(t - le, srv - le));
  const passe = srv ? srv - vu : t - le;
  return {dem: {le, srv: vu}, reste: Math.max(0, DELAI - passe)};
}
export const codeFaux = (e, t) =>
  e.n + 1 >= ESSAIS ? {...e, n: 0, fin: t + ATTENTE} : {...e, n: e.n + 1, fin: 0};
