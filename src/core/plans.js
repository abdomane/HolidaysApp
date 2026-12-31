/* Plans de vacances : l'enfant porte son plan affiché (s, d, rec, old, dem) et les autres dans pl.
   Les étoiles, récompenses, bonus et badges obtenus sont à l'enfant : ils se cumulent d'un plan à l'autre. */
import {SCN} from '../data/sourates.js';
import {IDS, LANGUES, MAXP, MAXT} from '../data/programme.js';
import {span, today} from './dates.js';
import {rid} from './ids.js';

/* L'enfant vu plan par plan : le plan affiché d'abord, puis les autres. */
export const vues = k => [
  k,
  ...(k.pl || []).map(p => ({...k, s: p.s, d: p.d, rec: p.rec, old: p.old, dem: p.dem})),
];

const recitees = k => vues(k).flatMap(v => (v.rec ? [v.rec] : []).concat(v.old));
const entiere = r => r.a === 1 && r.b === SCN[r.n - 1];
/* Une ligne par sourate récitée, tous plans confondus : les entières (acquises) d'abord, puis celles récitées en
   partie, la plus récente en premier. r : ses récitations, de la plus récente à la plus ancienne. */
export function parSourate(k) {
  const lignes = new Map();
  for (const r of recitees(k).sort((a, b) => (a.d < b.d ? 1 : -1))) {
    const s = lignes.get(r.n) || {n: r.n, acquise: false, r: []};
    s.acquise ||= entiere(r);
    s.r.push(r);
    lignes.set(r.n, s);
  }
  /* connue : acquise parce que le parent l'a cochée, et non récitée en entier ici */
  for (const n of k.conn || []) {
    const s = lignes.get(n) || {n, acquise: false, r: []};
    if (!s.acquise) lignes.set(n, {...s, acquise: true, connue: true});
  }
  return [...lignes.values()].sort((a, b) => b.acquise - a.acquise);
}
/* Les sourates déjà connues de l'enfant, cochées par le parent : à lui, et non à un plan. */
export function changerConnues(k, list) {
  k.conn = [...new Set(list)].sort((a, b) => b - a);
  if (!k.conn.length) delete k.conn;
}
/* Sourates acquises, récitées en entier ou déjà connues, chacune comptée une fois. */
export const sourates = k => parSourate(k).filter(s => s.acquise).length;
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
export const vide = v => !Object.keys(v.d).length && !v.rec && !v.old.length && !v.dem;
/* Échange le plan affiché avec le plan pid. */
export function afficher(k, pid) {
  const i = (k.pl || []).findIndex(p => p.s.pid === pid);
  if (i < 0) return false;
  const p = k.pl[i];
  const {dem} = k;
  k.pl[i] = {s: k.s, d: k.d, rec: k.rec, old: k.old, ...(dem && {dem})};
  Object.assign(k, {s: p.s, d: p.d, rec: p.rec, old: p.old});
  if (p.dem) k.dem = p.dem;
  else delete k.dem;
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
/* Un plan peut-il être créé pour k avec ces réglages ? Renvoie une raison de refus, ou les activités retenues. */
export function verifier(k, {start, end, tasks}) {
  if (!(end >= start)) return {refus: 'dates'};
  if (span(start, end).length > 62) return {refus: 'duree'};
  if (vues(k).length >= MAXP) return {refus: 'trop'};
  if (chevauche(k, start, end, '')) return {refus: 'chevauche'};
  const ok = [...new Set(tasks)].filter(id => IDS.includes(id) || k.s.cust[id]).slice(0, MAXT);
  if (!ok.length) return {refus: 'taches'};
  return {ok};
}
/* Crée un plan à partir des réglages du plan affiché ; renvoie son identifiant ou une raison de refus.
   t : nom en français, ta : nom en arabe (facultatifs). */
export function creer(k, {t, ta, start, end, tasks}) {
  const v = verifier(k, {start, end, tasks});
  if (v.refus) return v;
  const s = {
    ...JSON.parse(JSON.stringify(k.s)),
    pid: rid(8),
    t: String(t || '').slice(0, 40),
    start,
    end,
    tasks: v.ok,
    types: {},
  };
  const a = String(ta || '').slice(0, 40);
  if (a) s.ta = a;
  else delete s.ta;
  k.pl.push({s, d: {}, rec: null, old: []});
  return {pid: s.pid};
}
/* Change le nom d'un plan (même terminé) : t en français, ta en arabe. */
export function renommer(k, pid, {t, ta}) {
  const v = vues(k).find(x => x.s.pid === pid);
  if (!v) return false;
  v.s.t = String(t || '')
    .trim()
    .slice(0, 40);
  const a = String(ta || '')
    .trim()
    .slice(0, 40);
  if (a) v.s.ta = a;
  else delete v.s.ta;
  return true;
}
/* Un plan sans aucune donnée peut être retiré ; jamais le plan affiché. */
export function retirer(k, pid) {
  const i = (k.pl || []).findIndex(p => p.s.pid === pid);
  if (i < 0 || !vide(k.pl[i])) return false;
  k.pl.splice(i, 1);
  return true;
}
