/* Famille : classement, défis et malus. */
import {THEMES} from '../data/themes.js';
import {MAL0} from '../data/malus-defaut.js';
import * as defis from '../core/defis.js';
import * as malus from '../core/malus.js';
import {dShort} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';
import {ui} from '../state/interface.js';
import {st, store} from '../state/store.js';
import {NB} from '../core/texte.js';
import {kidName} from '../state/enfant.js';
import {nomDouble, tName} from './taches.js';

const kidAv = (n, th) => ({
  i: (Array.from(String(n || '').trim())[0] || '?').toUpperCase(),
  c: (THEMES[th] || THEMES.rasp).m,
});
/* Les enfants et les défis connus d'ici : ceux de la tablette, ou ceux que le téléphone d'un parent a lus en ligne. */
const connus = () =>
  ui.fa ? {kids: [], enfants: {}, defis: {}, ...ui.fa.lu?.dfs} : {...store.fam, kids: store.kids};
export const defisConnus = () => connus().defis;
export function famKids() {
  const {kids, enfants} = connus();
  const out = kids
    .filter(k => k.ok)
    .map(k => ({
      gid: k.gid,
      n: kidName(k),
      g: k.s.g,
      th: k.s.theme,
      k,
      fa: 1,
      gr: [],
      ...kidAv(k.s.name, k.s.theme),
    }));
  for (const [g, e] of Object.entries(enfants))
    if (!out.some(o => o.gid === g))
      out.push({
        gid: g,
        n: e.p.n || '?',
        g: e.p.g,
        th: e.p.th,
        k: null,
        fa: e.fa,
        gr: e.gr || [],
        ...kidAv(e.p.n, e.p.th),
      });
  return out;
}
export const famKid = g =>
  famKids().find(o => o.gid === g) || {
    gid: g,
    n: L('Enfant', 'طفل'),
    g: 'f',
    th: 'rasp',
    k: null,
    i: '?',
    c: '#A88',
  };
export const upFrom = k =>
  Object.values(store.fam.defis).reduce(
    (a, d) => (!d.x && d.k.includes(k.gid) && d.d1 < a ? d.d1 : a),
    k.s.start,
  );
/* Ce que les calculs de défis ont besoin de savoir de la famille. */
const ctx = () => ({...connus(), nom: g => famKid(g).n});
export const dStats = (g, df) => defis.dStats(g, df, ctx());
export const standings = df => defis.standings(df, ctx());
export const {daysOf, enQuantite, ranked, unite} = defis;
/* Les missions à envoyer pour cet enfant : seulement celles d'un défi en cours où il joue. */
export const missionsDesDefis = k => {
  const m = {};
  for (const d of Object.values(store.fam.defis))
    if (d.m && !d.x && !d.fin && d.k.includes(k.gid)) m[d.m] ||= defis.joursMission(k, d.m, upFrom(k));
  return m;
};
export const mv = malus.mv;
export const malusList = g => malus.malusList(store.fam.malus, g);
export const malusSum = g => malus.malusSum(store.fam.malus, g);
/* Ce que les malus retirent vraiment à cet enfant, avec le coefficient de la famille. */
export const malusRetire = g => malus.malusRetire(store.fam.malus, g, store.mco.c);
export const myDefis = () =>
  Object.values(store.fam.defis)
    .filter(d => !d.x && d.k.includes(st.gid))
    .sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
export const pctTxt = p => {
  const n = Math.round(p * 100);
  return L(`${n}${NB}%`, `${n}%`);
};
export const dfTitle = df =>
  df.t ||
  (df.m && L(`Défi${NB}: ${tName(df.m)}`, `تحدي ${tName(df.m)}`)) ||
  (df.ty === 'e' ? L('Défi de la famille', 'تحدي العائلة') : L('Compétition', 'المسابقة'));
/* « Classement juste, Révision, du 3 au 9 janvier » */
export const dfDetail = df =>
  [
    df.ty === 'e'
      ? L('Défi d’équipe', 'تحدي الفريق')
      : enQuantite(df)
        ? L('Classement', 'ترتيب')
        : L('Classement juste', 'ترتيب عادل'),
    df.m && tName(df.m),
    L(
      `du ${dShort(df.d1).toLowerCase()} au ${dShort(df.d2).toLowerCase()}`,
      `من ${dShort(df.d1)} إلى ${dShort(df.d2)}`,
    ),
  ]
    .filter(Boolean)
    .join(L(', ', '، '));
export const malName = m => nomDouble(m, MAL0, L('Malus', 'خصم'));
export const dirty = (key, v = 1) => {
  store.fam.dirty[key] = v;
};
