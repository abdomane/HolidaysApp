/* Programme de mémorisation, journées et totaux. Lit l’enfant courant (lot L3). */
import {SAR, SCN} from '../data/sourates.js';
import {dow, span, today} from '../core/dates.js';
import {AR, L} from '../i18n/langue.js';
import {pl} from '../i18n/nombres.js';
import {st} from '../state/store.js';
import {autoKeys, jNames} from '../state/schema.js';
import {esc} from '../core/texte.js';
import {sName, tName} from './taches.js';

export const TT = () => st.s.mem.b - st.s.mem.a + 1;
export const PK = () => `${st.s.mem.n}:${st.s.mem.a}`;
export const mine = x => !!(x && x.h) && (x.h.p || '59:1') === PK();
export const mFull = () => st.s.mem.a === 1 && st.s.mem.b === SCN[st.s.mem.n - 1];
export const mTitle = () => L('Sourate ', 'سورة ') + sName(st.s.mem.n);
export const mWhat = () => {
  const m = st.s.mem;
  return mFull()
    ? L(`toute la sourate ${sName(m.n)}`, `سورة ${SAR[m.n - 1]} كاملة`)
    : L(
        `les versets ${m.a} à ${m.b} de la sourate ${sName(m.n)}`,
        `الآيات من ${m.a} إلى ${m.b} من سورة ${SAR[m.n - 1]}`,
      );
};
export function rName() {
  const r = st.s.rev;
  if (r.auto) {
    const ks = autoKeys(r.l) || r.j;
    if (ks && ks.length) return jNames(ks, AR() ? 1 : 0);
  }
  return r.t || L('Révision', 'المراجعة');
}
export const NAMEX = id => (id === 'h' ? mTitle() : id === 'j' ? rName() : tName(id));
export const learned = () =>
  Math.min(
    TT(),
    Object.values(st.d).reduce((a, x) => a + (mine(x) ? Number(x.h.n) || 0 : 0), 0),
  );
export const vv = (a, b) =>
  a === b ? L(`Verset ${a}`, `الآية ${a}`) : L(`Versets ${a} à ${b}`, `الآيات ${a} إلى ${b}`);
export function recit(all) {
  if (!all.length) return [];
  for (let i = all.length - 1; i > 0; i--) if (dow(all[i]) === 6) return all.slice(i, i + 2);
  return [all[all.length - 1]];
}
export function plan() {
  const s = st.s,
    T = TT(),
    A = s.mem.a,
    D = today(),
    all = span(s.start, s.end),
    rec = recit(all),
    r0 = rec[0] || '9999-99-99';
  let cum = 0;
  const rows = [],
    by = {};
  for (const d of all) {
    const type = s.types[d] || 'n',
      x = st.d[d],
      got = mine(x) ? x.h.n : undefined,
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
export function isDone(d, id, row) {
  const x = st.d[d] || {};
  if (id === 'h')
    return row && row.kind === 'recit'
      ? !!st.rec
      : row && row.kind === 'rev'
        ? !!(x.h && x.h.r)
        : Number(x.h && x.h.n) > 0 || !!(x.h && x.h.r);
  if (id === 'j') return (x.j || []).length > 0;
  if (id === 'l') return (x.l || []).length >= st.s.goal;
  if (id === 'e') return Number(x.e && x.e.p) > 0;
  if (id === 'a') return ((x.a && x.a.k) || []).length > 0 || !!((x.a && x.a.n) || '').trim();
  return !!(x.x && x.x[id] && x.x[id].k);
}
export function dayStat(d, P) {
  const row = P.by[d],
    type = st.s.types[d] || 'n',
    x = st.d[d];
  const on = d < today() && x && Array.isArray(x.tk) && x.tk.length ? x.tk : st.s.tasks;
  const rest = type === 'r' && !(row && row.kind === 'recit');
  const req = rest
    ? []
    : on.filter(
        id =>
          (id !== 'h' || (row && row.kind !== 'shift' && row.kind !== 'rest')) &&
          (id !== 'j' || st.s.rev.l.length),
      );
  const done = on.filter(id => isDone(d, id, row));
  const n = req.filter(id => done.includes(id)).length;
  return {row, req, done, n, full: req.length > 0 && n === req.length, rest, on};
}
export function juzCount() {
  const c = {};
  for (const x of Object.values(st.d))
    for (const n of (x && x.j) || []) if (SCN[n - 1]) c[n] = (c[n] || 0) + 1;
  return c;
}
export const xDays = id => Object.values(st.d).filter(x => x && x.x && x.x[id] && x.x[id].k).length;
export const xLabel = id => esc(tName(id)) + L(` (${pl(xDays(id), 'jour', 'jours')})`, ' (أيام)');
export function totals(P) {
  let stories = 0,
    pages = 0,
    enDays = 0,
    enMin = 0;
  for (const x of Object.values(st.d)) {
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
    const ds = dayStat(d, P);
    if (ds.rest) continue;
    if (ds.full) {
      full++;
      run++;
      streak = Math.max(streak, run);
    } else run = 0;
  }
  const c = juzCount();
  return {
    stories,
    pages,
    enDays,
    enMin,
    full,
    streak,
    juz: st.s.rev.l.filter(n => c[n]).length,
    learned: learned(),
  };
}
