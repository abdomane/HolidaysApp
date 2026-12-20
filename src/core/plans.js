/* Plans de vacances : l'enfant porte son plan affiché (s, d, rec, old) et les autres dans pl.
   Les étoiles, récompenses, bonus et badges obtenus sont à l'enfant : ils se cumulent d'un plan à l'autre. */
import {SCN} from '../data/sourates.js';
import {LANGUES} from '../data/programme.js';

/* L'enfant vu plan par plan : le plan affiché d'abord, puis les autres. */
export const vues = k => [k, ...(k.pl || []).map(p => ({...k, s: p.s, d: p.d, rec: p.rec, old: p.old}))];

const recitees = k => vues(k).flatMap(v => (v.rec ? [v.rec] : []).concat(v.old));
/* Sourates entières récitées, chacune comptée une fois. */
export const sourates = k =>
  new Set(
    recitees(k)
      .filter(r => r.a === 1 && r.b === SCN[r.n - 1])
      .map(r => r.n),
  ).size;
/* Sourates différentes révisées, tous plans confondus. */
export function revisees(k) {
  const s = new Set();
  for (const v of vues(k))
    for (const x of Object.values(v.d)) for (const n of (x && x.j) || []) if (SCN[n - 1]) s.add(n);
  return s.size;
}
/* Minutes passées dans chaque langue : l'anglais (tâche « a ») et les tâches libres rattachées à une langue. */
export function minutes(k) {
  const m = Object.fromEntries(LANGUES.map(l => [l, 0]));
  for (const v of vues(k)) {
    for (const x of Object.values(v.d)) {
      if (!x) continue;
      if (((x.a && x.a.k) || []).length || ((x.a && x.a.n) || '').trim()) m.en += Number(x.a.m) || 0;
      for (const [id, c] of Object.entries(v.s.cust))
        if (c.lg && x.x && x.x[id] && x.x[id].k) m[c.lg] += Number(x.x[id].m) || 0;
    }
  }
  return m;
}
/* Les langues que l'enfant pratique dans au moins un de ses plans. */
export const langues = k => {
  const l = new Set();
  for (const v of vues(k)) {
    if (v.s.tasks.includes('a')) l.add('en');
    for (const id of v.s.tasks) if (v.s.cust[id] && v.s.cust[id].lg) l.add(v.s.cust[id].lg);
  }
  return l;
};
export const fait = (k, id) => vues(k).some(v => v.s.tasks.includes(id));
