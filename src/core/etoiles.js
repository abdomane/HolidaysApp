/* Étoiles et badges d’un enfant : des valeurs seulement, les libellés sont dans regles/etoiles.js. */
import {IDS} from '../data/programme.js';
import {TT, dayStat, isDone, totals} from './memorisation.js';

/* mal : total des étoiles retirées par les malus. */
export function stars(k, P, mal) {
  let e = 0;
  const days = new Set(Object.keys(k.d));
  if (k.rec) P.rec.forEach(d => days.add(d));
  const all = IDS.concat(Object.keys(k.s.cust));
  for (const d of days) {
    const row = P.by[d];
    e += all.filter(id => isDone(k, d, id, row)).length + (dayStat(k, d, P).full ? 2 : 0);
  }
  e += 10 * ((k.rec ? 1 : 0) + k.old.length) + (k.bonus || 0) + (k.prix || []).reduce((a, x) => a + x.v, 0);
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
    .map(([id, col, icn, cur, goal]) => ({id, col, icn, cur: Math.min(cur, goal), goal, ok: cur >= goal}));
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
