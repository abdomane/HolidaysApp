/* Plans de vacances : l'enfant porte son plan affiché (s, d, rec, old) et les autres dans pl.
   Les étoiles, récompenses, bonus et badges obtenus sont à l'enfant : ils se cumulent d'un plan à l'autre. */
import {SCN} from '../data/sourates.js';
import {IDS, LANGUES, MAXP, MAXT} from '../data/programme.js';
import {span, today} from './dates.js';
import {rid} from './ids.js';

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

/* ——— Gestion des plans : fonctions pures sur l'enfant, qui le modifient en place ——— */

export const statut = (s, T = today()) => (T < s.start ? 'venir' : T > s.end ? 'fini' : 'cours');
/* Le plan affiché est terminé : on le relit, on ne le modifie plus. */
export const termine = (k, T = today()) => statut(k.s, T) === 'fini';
/* Tous les plans de l'enfant, du plus ancien au plus récent. */
export const liste = k =>
  vues(k).sort((a, b) => (a.s.start < b.s.start ? -1 : a.s.start > b.s.start ? 1 : 0));
export const chevauche = (k, a, b, pid) =>
  vues(k).some(v => v.s.pid !== pid && a <= v.s.end && b >= v.s.start);
export const vide = v => !Object.keys(v.d).length && !v.rec && !v.old.length;
/* Échange le plan affiché avec le plan pid. */
export function afficher(k, pid) {
  const i = (k.pl || []).findIndex(p => p.s.pid === pid);
  if (i < 0) return false;
  const p = k.pl[i];
  k.pl[i] = {s: k.s, d: k.d, rec: k.rec, old: k.old};
  Object.assign(k, {s: p.s, d: p.d, rec: p.rec, old: p.old});
  return true;
}
/* Le plan à montrer aujourd'hui : celui en cours, sinon le prochain, sinon le dernier terminé. */
export function planDuJour(k, T = today()) {
  const l = liste(k);
  return (
    l.find(v => statut(v.s, T) === 'cours') ||
    l.find(v => statut(v.s, T) === 'venir') ||
    l[l.length - 1]
  ).s.pid;
}
/* Crée un plan à partir des réglages du plan affiché ; renvoie son identifiant ou une raison de refus. */
export function creer(k, {t, start, end, tasks}) {
  if (!(end >= start)) return {refus: 'dates'};
  if (span(start, end).length > 62) return {refus: 'duree'};
  if (vues(k).length >= MAXP) return {refus: 'trop'};
  if (chevauche(k, start, end, '')) return {refus: 'chevauche'};
  const ok = [...new Set(tasks)].filter(id => IDS.includes(id) || k.s.cust[id]).slice(0, MAXT);
  if (!ok.length) return {refus: 'taches'};
  const s = {
    ...JSON.parse(JSON.stringify(k.s)),
    pid: rid(8),
    t: String(t || '').slice(0, 40),
    start,
    end,
    tasks: ok,
    types: {},
  };
  k.pl.push({s, d: {}, rec: null, old: []});
  return {pid: s.pid};
}
/* Un plan sans aucune donnée peut être retiré ; jamais le plan affiché. */
export function retirer(k, pid) {
  const i = (k.pl || []).findIndex(p => p.s.pid === pid);
  if (i < 0 || !vide(k.pl[i])) return false;
  k.pl.splice(i, 1);
  return true;
}
