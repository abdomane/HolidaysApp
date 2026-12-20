/* Classement équitable et défis : calculés à partir des enfants de la famille, sans état global.
   ctx : {kids: enfants de cette tablette, enfants: résumés des autres tablettes, nom: gid → prénom}. */
import {add, span, today} from './dates.js';
import {dayStat, plan} from './memorisation.js';
import {vues} from './plans.js';

/* Une ligne par jour : [missions faites, missions demandées, journée fleurie] */
export function daysOf(k, from) {
  const T = today(),
    a0 = add(T, -91),
    lo = from || k.s.start,
    a = lo > a0 ? lo : a0,
    out = {};
  /* chaque jour compte avec le plan qui le contient ; hors de tout plan, avec le plan affiché */
  const pv = vues(k).map(v => [v, plan(v)]);
  for (const d of span(a, T)) {
    const [v, P] = pv.find(([v]) => d >= v.s.start && d <= v.s.end) || pv[0];
    const ds = dayStat(v, d, P);
    out[d] = [ds.n, ds.req.length, ds.full ? 1 : 0];
  }
  return out;
}
export function dStats(g, df, ctx) {
  const T = today(),
    b = df.d2 < T ? df.d2 : T,
    lk = ctx.kids.find(k => k.gid === g);
  const j = lk ? daysOf(lk, df.d1) : (ctx.enfants[g] || {}).j || {};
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
export const standings = (df, ctx) =>
  df.k
    .map(g => dStats(g, df, ctx))
    .sort((a, b) => b.pct - a.pct || b.f - a.f || ctx.nom(a.g).localeCompare(ctx.nom(b.g)));
export function ranked(S) {
  let r = 0;
  return S.map((s, i) => {
    if (i === 0 || Math.round(s.pct * 1000) !== Math.round(S[i - 1].pct * 1000) || s.f !== S[i - 1].f)
      r = i + 1;
    return {...s, r};
  });
}
export const teamTotal = (df, ctx) => df.k.reduce((a, g) => a + dStats(g, df, ctx).f, 0);
