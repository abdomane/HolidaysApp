/* Étoiles et badges d’un enfant : des valeurs seulement, les libellés sont dans regles/etoiles.js. */
import {IDS, LANGUES} from '../data/programme.js';
import {TT, dayStat, isDone, plan, totals} from './memorisation.js';
import {etoilesConverties} from './pieces.js';
import {fait, langues, minutes, revisees, sourates, vues} from './plans.js';

/* mal : total des étoiles retirées par les malus. */
/* Le détail des étoiles d'un plan : missions par tâche, journées complètes et récitations. */
export function detailDuPlan(k, P) {
  const taches = {};
  let fleurs = 0;
  const days = new Set(Object.keys(k.d));
  if (k.rec) P.rec.forEach(d => days.add(d));
  const all = IDS.concat(Object.keys(k.s.cust));
  for (const d of days) {
    const row = P.by[d];
    for (const id of all) if (isDone(k, d, id, row)) taches[id] = (taches[id] || 0) + 1;
    if (dayStat(k, d, P).full) fleurs++;
  }
  return {taches, fleurs, recit: (k.rec ? 1 : 0) + k.old.length};
}
/* Les étoiles d'un plan : missions, journées complètes et récitations. */
export function etoilesDuPlan(k, P) {
  const d = detailDuPlan(k, P);
  return Object.values(d.taches).reduce((a, n) => a + n, 0) + 2 * d.fleurs + 10 * d.recit;
}
/* D'où viennent les étoiles gagnées, tous plans confondus ; la somme égale `earned` de `stars`. */
export function detailEtoiles(k, P) {
  const [, ...autres] = vues(k),
    taches = {};
  let fleurs = 0,
    recit = 0;
  for (const d of [detailDuPlan(k, P), ...autres.map(v => detailDuPlan(v, plan(v)))]) {
    for (const [id, n] of Object.entries(d.taches)) taches[id] = (taches[id] || 0) + n;
    fleurs += d.fleurs;
    recit += d.recit;
  }
  return {
    taches,
    fleurs: 2 * fleurs,
    recit: 10 * recit,
    bonus: k.bonus || 0,
    prix: (k.prix || []).reduce((a, x) => a + x.v, 0),
    converties: etoilesConverties(k),
  };
}
/* P : le plan affiché de k ; les autres plans sont calculés ici, les étoiles se cumulent. */
export function stars(k, P, mal) {
  const [, ...autres] = vues(k);
  let e = etoilesDuPlan(k, P) + autres.reduce((a, v) => a + etoilesDuPlan(v, plan(v)), 0);
  e += (k.bonus || 0) + (k.prix || []).reduce((a, x) => a + x.v, 0) + etoilesConverties(k);
  const spent = k.rw.got.reduce((a, x) => a + x.c, 0),
    held = k.rw.req.reduce((a, x) => a + x.c, 0);
  return {earned: e, spent, held, mal, avail: Math.max(0, e - spent - held - mal)};
}
/* Badges liés à une tâche : masqués si l’enfant ne l’a pas. */
const TACHE = {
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
/* Badges cumulés sur tous les plans : sourates mémorisées, sourates révisées, heures par langue.
   [identifiant, couleur, icône, valeur atteinte, seuil] ; visibles si l'enfant a l'activité dans un de ses plans. */
const LANGUE_ICN = {en: 'a', fr: 'e', ar: 'l'};
export function badgesCumules(k) {
  const lg = langues(k),
    mn = minutes(k),
    out = [];
  if (fait(k, 'h')) for (const g of [3, 5, 10]) out.push([`mem${g}`, 'h', 'pearl', sourates(k), g]);
  if (fait(k, 'j')) for (const g of [20, 37, 80]) out.push([`rev${g}`, 'j', 'j', revisees(k), g]);
  for (const l of LANGUES)
    if (lg.has(l)) for (const h of [2, 5, 10, 20]) out.push([`${l}${h}h`, 'a', LANGUE_ICN[l], mn[l], h * 60]);
  return out.map(([id, col, icn, cur, goal]) => ({
    id,
    col,
    icn,
    cur: Math.min(cur, goal),
    goal,
    ok: cur >= goal,
  }));
}
export function badges(k, P) {
  const t = totals(k, P),
    T = TT(k),
    L0 = k.s.rev.l.length,
    half = Math.ceil(T / 2),
    hx = Math.max(1, Math.min(10, Math.ceil(L0 / 2)));
  /* [identifiant, couleur, icône, valeur atteinte, seuil] */
  return [
    ['perle1', 'h', 'pearl', t.learned, 1],
    ['perle12', 'h', 'neck', t.learned, half],
    ['perle24', 'h', 'neck', t.learned, T],
    ['recit', 'gold', 'crown', (k.rec ? 1 : 0) + k.old.length, 1],
    ['fleur1', 'rasp', 'flower', t.full, 1],
    ['serie3', 'gold', 'flower', t.streak, 3],
    ['fleur7', 'rasp', 'cal', t.full, 7],
    ['juz10', 'j', 'j', t.juz, hx],
    ['juz37', 'j', 'star', t.juz, L0],
    ['lect5', 'l', 'l', t.stories, 5],
    ['lect15', 'l', 'l', t.stories, 15],
    ['plume', 'e', 'e', t.pages, 10],
    ['english', 'a', 'a', t.enDays, 5],
  ]
    .filter(
      ([id, , , , goal]) =>
        (!TACHE[id] || k.s.tasks.includes(TACHE[id])) && (TACHE[id] !== 'j' || L0 > 0) && goal > 0,
    )
    .map(([id, col, icn, cur, goal]) => ({id, col, icn, cur: Math.min(cur, goal), goal, ok: cur >= goal}))
    .concat(badgesCumules(k));
}
/* Badges obtenus depuis la dernière fois ; les retient sur l’enfant. */
export function newBadges(k, P) {
  const ok = badges(k, P).filter(b => b.ok);
  if (!Array.isArray(k.seen)) {
    k.seen = ok.map(b => b.id);
    return [];
  }
  const nw = ok.filter(b => !k.seen.includes(b.id));
  nw.forEach(b => k.seen.push(b.id));
  return nw;
}
