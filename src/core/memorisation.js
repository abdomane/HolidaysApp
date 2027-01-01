/* Programme de mémorisation, journées et totaux d’un enfant. */
import {SCN} from '../data/sourates.js';
import {dow, span, today} from './dates.js';

export const TT = k => k.s.mem.b - k.s.mem.a + 1;
export const PK = k => `${k.s.mem.n}:${k.s.mem.a}`;
export const mine = (k, x) => !!(x && x.h) && (x.h.p || '59:1') === PK(k);
export const mFull = k => k.s.mem.a === 1 && k.s.mem.b === SCN[k.s.mem.n - 1];
export const learned = k =>
  Math.min(
    TT(k),
    Object.values(k.d).reduce((a, x) => a + (mine(k, x) ? Number(x.h.n) || 0 : 0), 0),
  );
export function recit(all) {
  if (!all.length) return [];
  for (let i = all.length - 1; i > 0; i--) if (dow(all[i]) === 6) return all.slice(i, i + 2);
  return [all[all.length - 1]];
}
/* D : le jour où l'on se place, aujourd'hui sauf pour figer une journée passée (acquis.js). */
export function plan(k, D = today()) {
  const s = k.s,
    T = TT(k),
    A = s.mem.a,
    all = span(s.start, s.end),
    rec = recit(all),
    r0 = rec[0] || '9999-99-99';
  let cum = 0;
  const rows = [],
    by = {};
  for (const d of all) {
    const type = s.types[d] || 'n',
      x = k.d[d],
      got = mine(k, x) ? x.h.n : undefined,
      hs = typeof got === 'number';
    const rem = Math.max(0, T - cum);
    let n,
      kind,
      planned = false;
    if (d >= r0) {
      n = Math.min(hs ? got : 0, rem);
      kind = rec.includes(d) ? 'recit' : 'rev';
    } else if (d < D || hs) {
      n = Math.min(hs ? got : 0, rem);
      kind =
        n > 0
          ? 'learn'
          : rem === 0
            ? type === 'r'
              ? 'rest'
              : 'rev'
            : type === 'r'
              ? 'rest'
              : type === 'd'
                ? 'shift'
                : hs
                  ? 'zero'
                  : 'missed';
    } else {
      n = Math.min(type === 'n' ? s.per : type === 'c' ? s.cdl : 0, rem);
      planned = true;
      kind = n > 0 ? 'learn' : rem === 0 ? (type === 'r' ? 'rest' : 'rev') : type === 'r' ? 'rest' : 'shift';
    }
    const row = {d, type, kind, n, from: A + cum, to: A + cum + n - 1, planned};
    rows.push(row);
    by[d] = row;
    cum += n;
  }
  return {rows, by, rec, all, left: Math.max(0, T - cum)};
}
/* L'objectif d'histoires d'un jour : un jour passé garde le sien, aujourd'hui et les jours à venir suivent
   le réglage. */
export const objectif = (k, d, T = today()) => {
  const x = k.d[d];
  return d < T && x && x.goal ? x.goal : k.s.goal;
};
export function isDone(k, d, id, row, T = today()) {
  const x = k.d[d] || {};
  if (id === 'h')
    return row && row.kind === 'recit'
      ? !!k.rec
      : row && row.kind === 'rev'
        ? !!(x.h && x.h.r)
        : Number(x.h && x.h.n) > 0 || !!(x.h && x.h.r);
  if (id === 'j') return (x.j || []).length > 0;
  if (id === 'l') return (x.l || []).length >= objectif(k, d, T);
  if (id === 'e') return Number(x.e && x.e.p) > 0;
  if (id === 'a') return ((x.a && x.a.k) || []).length > 0 || !!((x.a && x.a.n) || '').trim();
  return !!(x.x && x.x[id] && x.x[id].k);
}
/* Un jour passé garde sa fleur (`x.g.f`), ou son absence de fleur : voir acquis.js. */
export function dayStat(k, d, P, T = today()) {
  const row = P.by[d],
    type = k.s.types[d] || 'n',
    x = k.d[d];
  const g = d < T && x && x.g;
  const on = d < T && x && Array.isArray(x.tk) && x.tk.length ? x.tk : k.s.tasks;
  const rest = type === 'r' && !(g && g.f) && !(row && row.kind === 'recit');
  const req = rest
    ? []
    : on.filter(
        id =>
          (id !== 'h' || (row && row.kind !== 'shift' && row.kind !== 'rest')) &&
          (id !== 'j' || k.s.rev.l.length),
      );
  const done = on.filter(id => isDone(k, d, id, row, T));
  const n = req.filter(id => done.includes(id)).length;
  return {row, req, done, n, full: g ? !!g.f : req.length > 0 && n === req.length, rest, on};
}
export function juzCount(k) {
  const c = {};
  for (const x of Object.values(k.d))
    for (const n of (x && x.j) || []) if (SCN[n - 1]) c[n] = (c[n] || 0) + 1;
  return c;
}
export const xDays = (k, id) => Object.values(k.d).filter(x => x && x.x && x.x[id] && x.x[id].k).length;
export function totals(k, P) {
  let stories = 0,
    pages = 0,
    enDays = 0,
    enMin = 0;
  for (const x of Object.values(k.d)) {
    if (!x) continue;
    stories += (x.l || []).length;
    pages += Number(x.e && x.e.p) || 0;
    if (((x.a && x.a.k) || []).length || ((x.a && x.a.n) || '').trim()) {
      enDays++;
      enMin += Number(x.a.m) || 0;
    }
  }
  let full = 0,
    run = 0,
    streak = 0;
  const T = today();
  for (const d of P.all) {
    if (d > T) break;
    const ds = dayStat(k, d, P);
    if (ds.rest) continue;
    if (ds.full) {
      full++;
      run++;
      streak = Math.max(streak, run);
    } else run = 0;
  }
  const c = juzCount(k);
  return {
    stories,
    pages,
    enDays,
    enMin,
    full,
    streak,
    juz: k.s.rev.l.filter(n => c[n]).length,
    learned: learned(k),
  };
}
