/* Textes de la sourate et des tâches de l’enfant affiché. */
import {SAR, SCN} from '../data/sourates.js';
import {xDays} from '../core/memorisation.js';
import {NB, esc} from '../core/texte.js';
import {AR, L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {autoKeys, jNames} from '../core/plan-modifs.js';
import {st} from '../state/store.js';
import {sName, tName} from './taches.js';

export const mTitle = () => L('Sourate ', 'سورة ') + sName(st.s.mem.n);
/* La sourate du plan affiché, ou celle d'une déclaration : {n, a, b}. */
export const mWhat = (m = st.s.mem) => {
  return m.a === 1 && m.b === SCN[m.n - 1]
    ? L(`toute la sourate ${sName(m.n)}`, `سورة ${SAR[m.n - 1]} كاملة`)
    : L(
        `les versets ${m.a} à ${m.b} de la sourate ${sName(m.n)}`,
        `الآيات من ${m.a} إلى ${m.b} من سورة ${SAR[m.n - 1]}`,
      );
};
/* « Révision », le nom ordinaire écrit en français dans les données, se lit dans la langue de l'écran. */
export const nomRevision = r => (r.t && r.t !== 'Révision' ? r.t : L('Révision', 'المراجعة'));
export function rName(k = st) {
  const r = k.s.rev;
  if (r.auto) {
    const ks = autoKeys(r.l) || r.j;
    if (ks && ks.length) return jNames(ks, AR() ? 1 : 0);
  }
  return nomRevision(r);
}
export const NAMEX = id => (id === 'h' ? mTitle() : id === 'j' ? rName() : tName(id));
export const vv = (a, b) =>
  a === b ? L(`Verset ${a}`, `الآية ${a}`) : L(`Versets ${a} à ${b}`, `الآيات ${a} إلى ${b}`);
/* Une tâche libre dans les chiffres du Jardin et du Bilan : son nom puis sa valeur, « Sport : 1 jour ». */
export const chiffreLibre = (id, k = st) =>
  `<span>${esc(tName(id, k))}${L(`${NB}: `, ': ')}</span><b>${N(xDays(k, id), 'd')}</b>`;
