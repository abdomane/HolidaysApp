/* Tâches, sourates et récompenses : noms, couleurs, icônes. */
import {SAR, SFR} from '../data/sourates.js';
import {CCOL} from '../data/themes.js';
import {EN, IDEAS, IDS} from '../data/programme.js';
import {RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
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
export const freeCol = pref => {
  const u = new Set(st.s.tasks.map(tColor)),
    order = [pref, 'prune', 'turq', 'indigo', 'lime', 'ambre', ...Object.keys(CCOL)];
  return order.find(k => k && CCOL[k] && !u.has(CCOL[k][0])) || pref || 'rose';
};
const cName = c => {
  const it = c.k && IDEAS.find(i => i[0] === c.k);
  return it && (c.t === it[1] || c.t === it[2]) ? L(it[1], it[2]) : c.t;
};
export const baName = r => {
  const d0 = r.k && BA0.find(q => q[0] === r.k);
  return d0 && (r.t === d0[1] || r.t === d0[2]) ? L(d0[1], d0[2]) : r.t || L('Bonne action', 'عمل طيب');
};
export const rwName = r => {
  const d0 = r.k && RW0.find(q => q[0] === r.k);
  return d0 && (r.t === d0[1] || r.t === d0[2]) ? L(d0[1], d0[2]) : r.t || L('Récompense', 'مكافأة');
};
const BCOL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2'};
export const tColor = id => BCOL[id] || (CCOL[(st.s.cust[id] || {}).col] || CCOL.rose)[0];
export const tIcon = id => (IDS.includes(id) ? id : (st.s.cust[id] || {}).ic || 'star');
export const tStyle = id => {
  const k = CCOL[(st.s.cust[id] || {}).col] || CCOL.rose;
  return `--c:${k[0]};--t:${k[1]};--cd:${k[2]}`;
};
export function tName(id) {
  if (id === 'h') return L('Mémorisation', 'الحفظ');
  if (id === 'j') return L('Révision', 'المراجعة');
  if (id === 'l') return L('Histoires en arabe', 'قصص بالعربية');
  if (id === 'e') return L('Écriture', 'الكتابة');
  if (id === 'a') return L('Anglais', 'الإنجليزية');
  const c = st.s.cust[id];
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
