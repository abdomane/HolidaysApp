/* Les essais du code parent, gardés à part des données : ils tiennent après un rechargement, et ni une sauvegarde ni une
   restauration ne les touche. */
import {ESSAIS, attendre, codeFaux, normCode} from '../core/code-parent.js';
import {safely} from '../core/outils.js';
import {LS, store} from './store.js';

const CLE = 'zahrati.code';
let secours = null; // stockage plein ou refusé : les essais comptent au moins jusqu'au rechargement

export const etatCode = () => normCode(secours || safely(() => JSON.parse(LS.getItem(CLE)), null));
export function noter(e) {
  secours = safely(() => LS.setItem(CLE, JSON.stringify(e)) ?? true, false) ? null : e;
}
/* « Tout effacer » : la tablette repart de zéro. */
export const oublierEssais = () => noter(normCode(null));

/* Le temps d'attente qui reste, en millisecondes. */
export function resteAttente() {
  const avant = etatCode(),
    t = Date.now(),
    e = attendre(avant, t);
  if (e !== avant) noter(e);
  return e.fin ? e.fin - t : 0;
}
export const essaisRestants = () => ESSAIS - etatCode().n;
/* 'ok', 'faux', ou 'attente' : trop de codes faux, celui-ci n'est pas regardé. */
export function essayer(code) {
  if (resteAttente()) return 'attente';
  if (code === store.pin) {
    noter({...etatCode(), n: 0});
    return 'ok';
  }
  noter(codeFaux(etatCode(), Date.now()));
  return resteAttente() ? 'attente' : 'faux';
}
