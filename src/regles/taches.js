/* Tâches, sourates et récompenses : noms, couleurs, icônes. */
import {SAR, SFR} from '../data/sourates.js';
import {CCOL} from '../data/themes.js';
import {EN, IDEAS, IDS} from '../data/programme.js';
import {RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
import {HA0} from '../data/habitudes-defaut.js';
import {AR, L} from '../i18n/langue.js';
import {st} from '../state/store.js';
import {wj} from '../core/texte.js';
import {mTitle, rName} from './libelles.js';

export const sName = n => (AR() ? SAR[n - 1] : wj(SFR[n - 1]));
export const enL = k => {
  const e = EN.find(x => x[0] === k);
  return e ? L(e[1], e[2]) : '';
};
/* une couleur que les tâches actives n'utilisent pas encore, pour que chaque pétale reste reconnaissable */
export const freeCol = (pref, k = st) => {
  const u = new Set(k.s.tasks.map(id => tColor(id, k))),
    order = [pref, 'prune', 'turq', 'indigo', 'lime', 'ambre', ...Object.keys(CCOL)];
  return order.find(c => c && CCOL[c] && !u.has(CCOL[c][0])) || pref || 'rose';
};
const cName = c => {
  const it = c.k && IDEAS.find(i => i[0] === c.k);
  return it && (c.t === it[1] || c.t === it[2]) ? L(it[1], it[2]) : c.t;
};
/* Un nom saisi par le parent a deux versions : `t` (français) et `a` (arabe). Les noms d'origine
   (liste par défaut, clé `k`) suivent la langue tout seuls ; sinon on montre la version de la langue,
   à défaut l'autre. */
const defaut = (r, defauts) => {
  const d0 = r.k && defauts.find(q => q[0] === r.k);
  return d0 && (r.t === d0[1] || r.t === d0[2]) && (!r.a || r.a === d0[2]) ? d0 : null;
};
export const nomDouble = (r, defauts, vide) => {
  const d0 = defaut(r, defauts);
  if (d0) return L(d0[1], d0[2]);
  const t = r.t || '',
    a = r.a || '';
  return (AR() ? a || t : t || a) || vide;
};
/* Le texte d'une des deux versions, pour les champs de saisie de l'espace parent. */
export const nomEn = (r, defauts, lg) => {
  const d0 = defaut(r, defauts);
  if (d0) return lg === 'ar' ? d0[2] : d0[1];
  return (lg === 'ar' ? r.a : r.t) || '';
};
/* Avant de modifier une des versions d'un nom d'origine, on fige l'autre : sinon elle se perdrait. */
export function figerNom(r, defauts) {
  const d0 = defaut(r, defauts);
  if (d0) {
    r.t = d0[1];
    r.a = d0[2];
  }
}
export const baName = r => nomDouble(r, BA0, L('Bonne action', 'عمل طيب'));
export const haName = r => nomDouble(r, HA0, L('Habitude', 'عادة'));
/* Le nom d'une déclaration ou d'une validation : une habitude (champ h) ou une bonne action libre. */
export const nomAction = r => (r.h ? haName(r) : baName(r));
export const rwName = r => nomDouble(r, RW0, L('Récompense', 'مكافأة'));
const BCOL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2'};
/* k : l'enfant dont on lit les tâches libres, par défaut l'enfant affiché. */
export const tColor = (id, k = st) => BCOL[id] || (CCOL[(k.s.cust[id] || {}).col] || CCOL.rose)[0];
export const tIcon = (id, k = st) => (IDS.includes(id) ? id : (k.s.cust[id] || {}).ic || 'star');
export const tStyle = id => {
  const k = CCOL[(st.s.cust[id] || {}).col] || CCOL.rose;
  return `--c:${k[0]};--t:${k[1]};--cd:${k[2]}`;
};
export function tName(id, k = st) {
  if (id === 'h') return L('Mémorisation', 'الحفظ');
  if (id === 'j') return L('Révision', 'المراجعة');
  if (id === 'l') return L('Histoires en arabe', 'قصص بالعربية');
  if (id === 'e') return L('Écriture', 'الكتابة');
  if (id === 'a') return L('Anglais', 'الإنجليزية');
  const c = k.s.cust[id];
  return c ? cName(c) : '';
}
export function tSub(id) {
  if (id === 'h') return mTitle();
  if (id === 'j') return rName();
  if (id === 'l') return L('Asafeer', 'أصافير');
  if (id === 'a') return 'Preply';
  if (id === 'e') return L('1, 2 ou 3 pages', 'صفحة إلى 3 صفحات');
  const c = st.s.cust[id];
  return c && c.note ? L('Case à cocher et note', 'خانة إنجاز مع ملاحظة') : L('Case à cocher', 'خانة إنجاز');
}
