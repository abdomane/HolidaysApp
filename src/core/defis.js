/* Classement équitable et défis : calculés à partir des enfants de la famille, sans état global.
   ctx : {kids: enfants de cette tablette, enfants: résumés des autres tablettes, nom: gid → prénom}. */
import {SCN} from '../data/sourates.js';
import {add, span, today} from './dates.js';
import {dayStat, plan} from './memorisation.js';
import {vues} from './plans.js';

/* Une valeur par jour, lue dans le bilan de la journée ; un jour sans valeur est absent. */
function parJour(k, from, lire) {
  const T = today(),
    a0 = add(T, -91),
    lo = from || k.s.start,
    a = lo > a0 ? lo : a0,
    out = {};
  /* chaque jour compte avec le plan qui le contient ; hors de tout plan, avec le plan affiché */
  const pv = vues(k).map(v => [v, plan(v)]);
  for (const d of span(a, T)) {
    const [v, P] = pv.find(([v]) => d >= v.s.start && d <= v.s.end) || pv[0];
    const x = lire(dayStat(v, d, P), v.d[d] || {});
    if (x !== undefined) out[d] = x;
  }
  return out;
}
/* Une ligne par jour : [missions faites, missions demandées, journée fleurie] */
export const daysOf = (k, from) => parJour(k, from, ds => [ds.n, ds.req.length, ds.full ? 1 : 0]);
/* Ce qui se compte dans un défi sur une mission : les versets appris ou révisés, les histoires lues. */
const QUANTITES = {
  h: ds => (ds.row && !ds.row.planned ? ds.row.n : 0),
  j: (ds, x) => (x.j || []).reduce((a, n) => a + (SCN[n - 1] || 0), 0),
  l: (ds, x) => (x.l || []).length,
};
/* L'unité d'un défi, pour N() : versets, histoires, jours réussis (écriture, anglais), ou fleurs sans mission. */
export const unite = df => (df.m ? {h: 'v', j: 'v', l: 'h'}[df.m] || 'd' : 'f');
export const enQuantite = df => !!QUANTITES[df.m];
/* Une seule mission, jour par jour : sa quantité ; sinon 1 si elle est faite, 0 si elle ne l'est pas, rien si elle
   n'est pas demandée ce jour-là. */
export const joursMission = (k, id, from) =>
  parJour(k, from, QUANTITES[id] || (ds => (ds.req.includes(id) ? +ds.done.includes(id) : undefined)));
export function dStats(g, df, ctx) {
  const T = today(),
    b = df.d2 < T ? df.d2 : T,
    lk = ctx.kids.find(k => k.gid === g);
  const e = ctx.enfants[g] || {};
  /* défi sur une mission : une quantité se compare aux autres (voir standings), sinon jours faits ÷ jours demandés */
  const mission = v => v !== undefined && [v, enQuantite(df) ? 0 : 1, v];
  const j = df.m
    ? (lk ? joursMission(lk, df.m, df.d1) : e.m?.[df.m]) || {}
    : (lk ? daysOf(lk, df.d1) : e.j) || {};
  let n = 0,
    r = 0,
    f = 0;
  for (const d of span(df.d1, b)) {
    const v = df.m ? mission(j[d]) : j[d];
    if (v) {
      n += v[0];
      r += v[1];
      f += v[2];
    }
  }
  return {g, n, r, f, pct: r ? n / r : 0};
}
export function standings(df, ctx) {
  const S = df.k.map(g => dStats(g, df, ctx));
  /* en quantité, le premier est à 100 % et les autres en proportion */
  if (enQuantite(df)) {
    const max = Math.max(1, ...S.map(s => s.f));
    for (const s of S) s.pct = s.f / max;
  }
  return S.sort((a, b) => b.pct - a.pct || b.f - a.f || ctx.nom(a.g).localeCompare(ctx.nom(b.g)));
}
export function ranked(S) {
  let r = 0;
  return S.map((s, i) => {
    if (i === 0 || Math.round(s.pct * 1000) !== Math.round(S[i - 1].pct * 1000) || s.f !== S[i - 1].f)
      r = i + 1;
    return {...s, r};
  });
}
