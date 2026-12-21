/* L’état en mémoire et son enregistrement dans la tablette. */
import {obj, safely} from '../core/outils.js';
import {freshStore} from './schema.js';
import {showAlert} from '../ui/alerte.js';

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
  PLANS_KEY = 'mesVacances.avantPlans';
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
/* Avant de passer les données à la version 3 (plans de vacances), on garde une copie des anciennes. */
export function copieAvantPlans() {
  /* pas de place : les données d'origine restent en place jusqu'au prochain enregistrement */
  safely(() => {
    if (LS && LS.getItem(KEY) && !LS.getItem(PLANS_KEY)) LS.setItem(PLANS_KEY, LS.getItem(KEY));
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
let tSave = 0;
export function saveNow() {
  clearTimeout(tSave);
  if (!LS || readOnly) return showAlert();
  saveFailed = !safely(() => LS.setItem(KEY, JSON.stringify(store)) ?? true, false);
  showAlert();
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
