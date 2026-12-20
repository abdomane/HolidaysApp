/* Famille : classement, défis et malus. */
import {THEMES} from '../data/themes.js';
import {MAL0} from '../data/malus-defaut.js';
import {add, span, today} from '../core/dates.js';
import {L} from '../i18n/langue.js';
import {setSt, st, store} from '../state/store.js';
import {NB} from '../core/texte.js';
import {kidName} from '../state/enfant.js';
import {dayStat, plan} from '../core/memorisation.js';

const kidAv = (n, th) => ({
  i: (Array.from(String(n || '').trim())[0] || '?').toUpperCase(),
  c: (THEMES[th] || THEMES.rasp).m,
});
export function famKids() {
  const out = store.kids
    .filter(k => k.ok)
    .map(k => ({gid: k.gid, n: kidName(k), g: k.s.g, th: k.s.theme, k, ...kidAv(k.s.name, k.s.theme)}));
  for (const [g, e] of Object.entries(store.fam.enfants))
    if (!out.some(o => o.gid === g))
      out.push({gid: g, n: e.p.n || '?', g: e.p.g, th: e.p.th, k: null, ...kidAv(e.p.n, e.p.th)});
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
export function withKid(k, fn) {
  const keep = st;
  setSt(k);
  try {
    return fn();
  } finally {
    setSt(keep);
  }
}
/* Une ligne par jour : [missions faites, missions demandées, journée fleurie] */
export function daysOf(k, from) {
  return withKid(k, () => {
    const T = today(),
      a0 = add(T, -91),
      lo = from || st.s.start,
      a = lo > a0 ? lo : a0,
      P = plan(st),
      out = {};
    for (const d of span(a, T)) {
      const ds = dayStat(st, d, P);
      out[d] = [ds.n, ds.req.length, ds.full ? 1 : 0];
    }
    return out;
  });
}
export const upFrom = k =>
  Object.values(store.fam.defis).reduce(
    (a, d) => (!d.x && d.k.includes(k.gid) && d.d1 < a ? d.d1 : a),
    k.s.start,
  );
export function dStats(g, df) {
  const T = today(),
    b = df.d2 < T ? df.d2 : T,
    lk = store.kids.find(k => k.gid === g);
  const j = lk ? daysOf(lk, df.d1) : (store.fam.enfants[g] || {}).j || {};
  let n = 0,
    r = 0,
    f = 0;
  for (const d of span(df.d1, b)) {
    const v = j[d];
    if (v) {
      n += v[0];
      r += v[1];
      f += v[2];
    }
  }
  return {g, n, r, f, pct: r ? n / r : 0};
}
export const standings = df =>
  df.k
    .map(g => dStats(g, df))
    .sort((a, b) => b.pct - a.pct || b.f - a.f || famKid(a.g).n.localeCompare(famKid(b.g).n));
export function ranked(S) {
  let r = 0;
  return S.map((s, i) => {
    if (i === 0 || Math.round(s.pct * 1000) !== Math.round(S[i - 1].pct * 1000) || s.f !== S[i - 1].f)
      r = i + 1;
    return {...s, r};
  });
}
const teamTotal = df => df.k.reduce((a, g) => a + dStats(g, df).f, 0);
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
  (df.ty === 'e' ? L('Défi de la famille', 'تحدي العائلة') : L('Compétition des vacances', 'مسابقة العطلة'));
/* Malus : retirent des étoiles, jamais des points de compétition ; rattrapé = divisé par deux */
export const mv = e => (e.r ? Math.floor(e.v / 2) : e.v);
export const malusList = g =>
  Object.values(store.fam.malus[g] || {})
    .filter(e => !e.x)
    .sort((a, b) => b.at - a.at);
export const malusSum = g => malusList(g).reduce((a, e) => a + mv(e), 0);
export const malName = m => {
  const d0 = m.k && MAL0.find(q => q[0] === m.k);
  return d0 && (m.t === d0[1] || m.t === d0[2]) ? L(d0[1], d0[2]) : m.t || L('Malus', 'خصم');
};
export const dirty = (key, v = 1) => {
  store.fam.dirty[key] = v;
};
