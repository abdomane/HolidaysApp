/* Étoiles et badges. Lit l’enfant courant (lot L3). */
import {I} from '../data/icones.js';
import {IDS} from '../data/programme.js';
import {G, L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {st} from '../state/store.js';
import {f1} from '../core/texte.js';
import {has, kidColor} from '../state/enfant.js';
import {malusSum} from './famille.js';
import {TT, dayStat, isDone, totals} from '../core/memorisation.js';

export function stars(P) {
  let e = 0;
  const days = new Set(Object.keys(st.d));
  if (st.rec) P.rec.forEach(d => days.add(d));
  const all = IDS.concat(Object.keys(st.s.cust));
  for (const d of days) {
    const row = P.by[d];
    e += all.filter(id => isDone(st, d, id, row)).length + (dayStat(st, d, P).full ? 2 : 0);
  }
  e +=
    10 * ((st.rec ? 1 : 0) + st.old.length) + (st.bonus || 0) + (st.prix || []).reduce((a, x) => a + x.v, 0);
  const spent = st.rw.got.reduce((a, x) => a + x.c, 0),
    held = st.rw.req.reduce((a, x) => a + x.c, 0),
    mal = malusSum(st.gid);
  return {earned: e, spent, held, mal, avail: Math.max(0, e - spent - held - mal)};
}
const BMIS = {
  perle1: 'h',
  perle12: 'h',
  perle24: 'h',
  recit: 'h',
  juz10: 'j',
  juz37: 'j',
  lect5: 'l',
  lect15: 'l',
  plume: 'e',
  english: 'a',
};
const COL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2', gold: '#E9A400'};
export function badges(P) {
  const t = totals(st, P),
    T = TT(st),
    L0 = st.s.rev.l.length,
    half = Math.ceil(T / 2),
    hx = Math.max(1, Math.min(10, Math.ceil(L0 / 2)));
  return [
    [
      'perle1',
      L('Première perle', 'أول لؤلؤة'),
      G(
        L('Apprendre ton premier verset', 'احفظي أول آية'),
        L('Apprendre ton premier verset', 'احفظ أول آية'),
      ),
      'h',
      'pearl',
      t.learned,
      1,
    ],
    [
      'perle12',
      L('Mi-chemin', 'نصف الطريق'),
      L(`Apprendre ${N(half, 'v')}`, G(`احفظي ${N(half, 'v', 1)}`, `احفظ ${N(half, 'v', 1)}`)),
      'h',
      'neck',
      t.learned,
      half,
    ],
    [
      'perle24',
      L('Toutes les perles', 'كل اللآلئ'),
      L(`Apprendre les ${T} versets`, G(`احفظي كل الآيات (${T})`, `احفظ كل الآيات (${T})`)),
      'h',
      'neck',
      t.learned,
      T,
    ],
    [
      'recit',
      L('Couronne', 'التاج'),
      L('Réciter ta sourate à Papa ou Maman', G('سمّعي سورتك لبابا أو ماما', 'سمّع سورتك لبابا أو ماما')),
      'gold',
      'crown',
      (st.rec ? 1 : 0) + st.old.length,
      1,
    ],
    [
      'fleur1',
      L('Première fleur', 'أول زهرة'),
      L('Faire toutes les missions d’une journée', G('أنجزي كل مهام يوم واحد', 'أنجز كل مهام يوم واحد')),
      'rasp',
      'flower',
      t.full,
      1,
    ],
    [
      'serie3',
      L('Trois de suite', 'ثلاثة متتالية'),
      L('Trois journées fleuries de suite', 'ثلاثة أيام متفتّحة متتالية'),
      'gold',
      'flower',
      t.streak,
      3,
    ],
    [
      'fleur7',
      L('Bouquet', 'باقة'),
      L('Sept journées fleuries', 'سبعة أيام متفتّحة'),
      'rasp',
      'cal',
      t.full,
      7,
    ],
    [
      'juz10',
      L(G('Exploratrice', 'Explorateur'), G('مستكشفة', 'مستكشف')),
      L(`Réviser ${N(hx, 's')}`, G(`راجعي ${N(hx, 's', 1)}`, `راجع ${N(hx, 's', 1)}`)),
      'j',
      'j',
      t.juz,
      hx,
    ],
    [
      'juz37',
      L('Révision complète', 'مراجعة كاملة'),
      L(
        `Réviser les ${L0} sourates de la liste`,
        G(`راجعي كل سور القائمة (${L0})`, `راجع كل سور القائمة (${L0})`),
      ),
      'j',
      'star',
      t.juz,
      L0,
    ],
    [
      'lect5',
      L(G('Petite lectrice', 'Petit lecteur'), G('قارئة صغيرة', 'قارئ صغير')),
      L('Lire 5 histoires en arabe', G('اقرئي 5 قصص بالعربية', 'اقرأ 5 قصص بالعربية')),
      'l',
      'l',
      t.stories,
      5,
    ],
    [
      'lect15',
      L(G('Grande lectrice', 'Grand lecteur'), G('قارئة كبيرة', 'قارئ كبير')),
      L('Lire 15 histoires en arabe', G('اقرئي 15 قصة بالعربية', 'اقرأ 15 قصة بالعربية')),
      'l',
      'l',
      t.stories,
      15,
    ],
    [
      'plume',
      L('Plume d’or', 'القلم الذهبي'),
      L('Écrire 10 pages', G('اكتبي 10 صفحات', 'اكتب 10 صفحات')),
      'e',
      'e',
      t.pages,
      10,
    ],
    [
      'english',
      'English star',
      L('Pratiquer l’anglais 5 jours', G('تدرّبي على الإنجليزية 5 أيام', 'تدرّب على الإنجليزية 5 أيام')),
      'a',
      'a',
      t.enDays,
      5,
    ],
  ]
    .filter(b => (!BMIS[b[0]] || has(BMIS[b[0]])) && (BMIS[b[0]] !== 'j' || L0 > 0) && b[6] > 0)
    .map(([id, n, desc, col, icn, cur, goal]) => ({
      id,
      n,
      desc,
      col,
      icn,
      cur: Math.min(cur, goal),
      goal,
      ok: cur >= goal,
    }));
}
export function newBadges(P) {
  const ok = badges(P).filter(b => b.ok);
  if (!Array.isArray(st.seen)) {
    st.seen = ok.map(b => b.id);
    return [];
  }
  const nw = ok.filter(b => !st.seen.includes(b.id));
  nw.forEach(b => st.seen.push(b.id));
  return nw;
}
const ROS = (() => {
  const n = 14,
    r = 38,
    br = r * Math.sin(Math.PI / n) * 1.08;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2,
      x = f1(r * Math.cos(a)),
      y = f1(r * Math.sin(a));
    d += i ? `A${f1(br)} ${f1(br)} 0 0 1 ${x} ${y}` : `M${x} ${y}`;
  }
  return d + 'Z';
})();
export function badge(b, size) {
  const c = b.ok ? (b.col === 'rasp' ? kidColor(st) : COL[b.col]) : '#ECD5DF',
    rib = b.ok ? c : '#E3C7D4';
  return `<svg class="bdg" viewBox="-50 -46 100 104" width="${size}" height="${Math.round(size * 1.04)}" aria-hidden="true" focusable="false"><path d="M-21 20L-31 56-17 50-9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="M21 20L31 56 17 50 9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="${ROS}" fill="${c}"/><circle r="27" fill="none" stroke="#fff" stroke-width="2.5" ${b.ok ? '' : 'stroke-dasharray="3 4"'} opacity=".9"/>${b.ok ? '<ellipse cx="-15" cy="-21" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-32 -15 -21)"/>' : ''}<g transform="translate(-16 -16) scale(1.333)" style="color:${b.ok ? '#fff' : '#C7A2B4'};--c:${c}">${I[b.icn]}</g></svg>`;
}
