/* Une récompense refusée disparaît des données de l'enfant. Le téléphone qui a répondu en retient le nom, pour la
   trace affichée pendant 7 jours : rien d'autre sur l'enfant, et tout est effacé à la déconnexion. */
import {safely} from '../../core/outils.js';

const CLE = 'mesVacances.refus';
export const DUREE_TRACE = 7 * 24 * 3600 * 1000;

const lire = () => safely(() => JSON.parse(localStorage.getItem(CLE)), null) || {};
export function retenirNom(id, {k, t, a}) {
  const recents = Object.entries(lire()).filter(([, q]) => q?.le > Date.now() - DUREE_TRACE);
  const noms = {...Object.fromEntries(recents), [id]: {k, t, a, le: Date.now()}};
  safely(() => localStorage.setItem(CLE, JSON.stringify(noms)));
}
export const nomRetenu = id => lire()[id];
export function oublierCeux(ids) {
  const noms = Object.entries(lire()).filter(([id]) => !ids.includes(id));
  safely(() => localStorage.setItem(CLE, JSON.stringify(Object.fromEntries(noms))));
}
export const oublierNoms = () => safely(() => localStorage.removeItem(CLE));
