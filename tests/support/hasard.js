// Enfants tirés au hasard, avec une graine fixe : le même numéro redonne toujours les mêmes données.
// Tout est inventé. Le format est celui de la version 3 : aucune journée n'a encore son acquis (`x.g`).
import {enfant, famille, jour, malus} from '../fixtures/jeux.js';

function tirage(graine) {
  let a = (graine + 1) * 0x9e3779b9;
  const suivant = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const entre = (min, max) => min + Math.floor(suivant() * (max - min + 1));
  const oui = p => suivant() < p;
  const un = l => l[entre(0, l.length - 1)];
  const parmi = (l, p) => l.filter(() => oui(p));
  const liste = (n, f) => Array.from({length: n}, (_, i) => f(i));
  return {entre, oui, un, parmi, liste};
}

const TACHES = ['h', 'j', 'l', 'e', 'a', 'csport', 'clecture'];
const CUST = {
  csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: 'sport'},
  clecture: {t: 'Lecture', ic: 'star', col: 'rose', note: false, k: '', lg: 'fr'},
};
/* Trois périodes qui ne se croisent pas ; « aujourd'hui » (24 décembre) est dans la dernière. */
const PERIODES = [
  ['2026-10-17', '2026-11-01'],
  ['2026-11-20', '2026-12-05'],
  ['2026-12-19', '2027-01-03'],
];
const ajouter = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const heure = d => Date.parse(`${d}T18:00:00+01:00`);

function uneJournee(h, d, mem) {
  const x = {};
  if (h.oui(0.6)) x.h = {n: h.entre(0, 6), at: heure(d), p: h.oui(0.9) ? `${mem.n}:${mem.a}` : '112:1'};
  if (h.oui(0.2)) x.h = {...x.h, r: true, p: x.h?.p || `${mem.n}:${mem.a}`};
  if (h.oui(0.6)) x.j = h.liste(h.entre(1, 5), i => 114 - i * 3);
  if (h.oui(0.7)) x.l = h.liste(h.entre(1, 4), i => ({t: `Histoire ${i + 1}`, at: heure(d)}));
  if (h.oui(0.6)) x.e = {p: h.entre(0, 3), b: 'Cahier'};
  if (h.oui(0.6)) x.a = {k: h.parmi(['voc', 'video'], 0.5), m: h.entre(0, 40), n: h.oui(0.3) ? 'mots' : ''};
  for (const id of ['csport', 'clecture'])
    if (h.oui(0.4)) (x.x ||= {})[id] = {k: h.oui(0.8), m: h.entre(0, 40)};
  if (h.oui(0.8)) x.tk = h.parmi(TACHES, 0.6);
  if (h.oui(0.7)) x.goal = h.entre(1, 4);
  return x;
}
function unPlan(h, [start, end], pid) {
  if (h.oui(0.3)) end = ajouter(start, h.entre(0, 12));
  const mem = h.un([
    {n: 59, a: 1, b: 24},
    {n: 112, a: 1, b: 4},
    {n: 78, a: 5, b: 20},
  ]);
  const jours = h.liste(20, i => ajouter(start, i - 2)); // quelques jours débordent du plan
  const tasks = h.parmi(TACHES, 0.7);
  const s = {
    pid,
    start,
    end,
    mem,
    per: h.entre(1, 6),
    cdl: h.entre(0, 3),
    goal: h.entre(1, 4),
    tasks: tasks.length ? tasks : ['e'],
    cust: structuredClone(CUST),
    types: Object.fromEntries(h.parmi(jours, 0.3).map(d => [d, h.un(['c', 'd', 'r'])])),
    pcm: Object.fromEntries(h.parmi(TACHES, 0.3).map(id => [id, h.un([0, 2, 3, 10])])),
    rev: {t: 'Révision', auto: false, l: h.oui(0.85) ? [114, 113, 112, 111, 108, 105] : []},
  };
  const recitation = () => {
    const d = h.un(jours);
    return {d, at: h.oui(0.8) ? heure(d) : 0, ...mem};
  };
  return {
    s,
    d: Object.fromEntries(h.parmi(jours, 0.7).map(d => [d, uneJournee(h, d, mem)])),
    rec: h.oui(0.4) ? recitation() : null,
    old: h.liste(h.entre(0, 2), recitation),
  };
}

/* La famille n° graine : un enfant, un à trois plans, pièces, habitudes, conversions, récompenses, malus. */
export function auHasard(graine) {
  const h = tirage(graine);
  const plans = PERIODES.slice(-h.entre(1, 3)).map((p, i) => unPlan(h, p, `planHAS${i}`));
  const [affiche] = plans.splice(h.entre(0, plans.length - 1), 1);
  const at = () => heure(jour(h.entre(1, 24)));
  const id = (t, i) => `${t}${String(i).padStart(7, '0')}`;
  const ba = {
    list: [],
    req: [],
    got: h.liste(h.entre(0, 12), i => ({
      id: id('ga', i),
      t: 'Aider',
      k: '',
      n: h.entre(0, 6),
      at: at(),
      ...(h.oui(0.5) ? {h: 'ha1', jr: jour(h.entre(1, 24))} : {}),
    })),
    conv: h.liste(h.entre(0, 3), i => ({id: id('cv', i), p: 4 * h.entre(1, 4), at: at()})),
    creq: h.liste(h.entre(0, 1), i => ({id: id('cq', i), p: 4, at: at()})),
  };
  const recompenses = (t, n) =>
    h.liste(n, i => ({id: id(t, i), k: '', t: 'Dessert', c: h.entre(1, 12), at: at()}));
  const kid = enfant('k1', 'Enfant', {
    reglages: affiche.s,
    jours: affiche.d,
    rec: affiche.rec,
    old: affiche.old,
    pl: plans,
    bonus: h.un([0, 0, 3, 999]),
    prix: h.liste(h.entre(0, 2), i => ({id: id('dfi', i), t: 'Défi', v: h.entre(0, 100), at: at()})),
    rw: {list: [], req: recompenses('rq', h.entre(0, 2)), got: recompenses('rg', h.entre(0, 4))},
    ba,
  });
  const lignes = h.liste(h.entre(0, 4), i => malus(id('ma', i), h.entre(1, h.un([5, 50])), +h.oui(0.3)));
  return famille([kid], {
    v: 3,
    fam: {malus: {[kid.gid]: Object.fromEntries(lignes.map(m => [m.id, m]))}},
    mco: {c: h.un([0, 0.5, 1]), u: 1},
  });
}
