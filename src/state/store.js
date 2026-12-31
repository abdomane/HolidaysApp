/* L’état en mémoire et son enregistrement dans la tablette. */
import {obj, safely} from '../core/outils.js';
import {freshStore} from './schema.js';

export const KEY = 'mesVacances.v2',
  KEY1 = 'mesVacances.v1';
export let LS = safely(() => {
  const ls = window.localStorage;
  ls.setItem('mv-test', '1');
  ls.removeItem('mv-test');
  return ls;
}, null);
const BAD_KEY = 'mesVacances.illisible';
export const UNDO_KEY = 'mesVacances.avantRestauration',
  PLANS_KEY = 'mesVacances.avantPlans',
  ACQUIS_KEY = 'mesVacances.avantAcquis';
export let readOnly = false,
  saveFailed = false,
  badData = false;
export const badKeys = () =>
  LS
    ? Object.keys(LS)
        .filter(k => k.startsWith(BAD_KEY))
        .sort()
    : [];
/* Des données illisibles sont copiées à part avant tout. Si la copie échoue, on n’écrit plus rien. */
function setAside(raw) {
  badData = true;
  if (badKeys().some(k => LS.getItem(k) === raw)) return;
  if (!safely(() => LS.setItem(`${BAD_KEY}.${Date.now()}`, raw) ?? true, false)) readOnly = true;
}
/* Avant de passer les données de la version v à l'actuelle, on garde une copie des anciennes : PLANS_KEY avant la
   version 3 (plans de vacances), ACQUIS_KEY avant la version 4 (passé acquis). La première copie n'est jamais
   remplacée. */
export function copieDeSecours(v) {
  const cle = v >= 3 ? ACQUIS_KEY : PLANS_KEY;
  /* pas de place : les données d'origine restent en place jusqu'au prochain enregistrement */
  safely(() => {
    if (LS && LS.getItem(KEY) && !LS.getItem(cle)) LS.setItem(cle, LS.getItem(KEY));
  });
}
export const readLS = k => {
  const raw = LS && LS.getItem(k);
  if (!raw) return null;
  const x = safely(() => JSON.parse(raw), null);
  if (obj(x) && (obj(x.s) || (Array.isArray(x.kids) && x.kids.some(obj)))) return x;
  setAside(raw);
  return null;
};
/* Une seule fenêtre écrit : la dernière qui a posé son jeton. Le jeton se relit juste avant chaque écriture, pour
   qu'une fenêtre restée ouverte ailleurs, même gelée par le système, n'écrase rien avec sa vieille copie. */
export const JETON = 'zahrati.fenetre';
let jeton = '';
export function prendreLaMain() {
  jeton = Date.now().toString(36) + Math.random().toString(36).slice(2);
  if (!LS) return;
  /* pas de place : sans jeton posé, personne n'est bloqué */
  if (!safely(() => LS.setItem(JETON, jeton) ?? true, false)) LS.removeItem(JETON);
}
export const aLaMain = () => !!jeton && (!LS || (LS.getItem(JETON) ?? jeton) === jeton);
let tSave = 0,
  alerter = () => {};
/* L'interface branche ici son bandeau d'alerte, avant la première écriture : le stockage ne la connaît pas. */
export function brancherAlerte(afficher) {
  alerter = afficher;
}
export function saveNow() {
  clearTimeout(tSave);
  if (!aLaMain()) return;
  if (!LS || readOnly) return alerter();
  const ecrire = () => safely(() => LS.setItem(KEY, JSON.stringify(store)) ?? true, false);
  saveFailed = !ecrire();
  /* plus de place : ce que l'enfant gagne aujourd'hui passe avant la copie de secours */
  if (saveFailed && LS.getItem(ACQUIS_KEY)) {
    LS.removeItem(ACQUIS_KEY);
    saveFailed = !ecrire();
  }
  alerter();
}
let apresEcriture = () => {};
/* La synchronisation s'abonne ici : le stockage ne la connaît pas. */
export function surEnregistrement(suite) {
  apresEcriture = suite;
}
export const save = () => {
  clearTimeout(tSave);
  tSave = setTimeout(saveNow, 200);
  apresEcriture();
};
export let store = freshStore(),
  st = store.kids[0];
export const curKid = () => store.kids.find(k => k.id === store.cur) || store.kids[0];
export const setBadData = v => (badData = v);
export const setStore = v => (store = v);
export const setSt = v => (st = v);
