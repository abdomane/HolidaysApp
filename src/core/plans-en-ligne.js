/* Ce qu'un plan devient en ligne, et ce qu'une tablette fait d'un plan reçu
   (docs/securite/conception-plans-telephone.md, § 5 et 7). Les journées et les récitations n'en font jamais partie. */
import {MAXP} from '../data/programme.js';
import {today} from './dates.js';
import {obj} from './outils.js';
import {changerSourate} from './plan-modifs.js';
import {afficher, liste, planDuJour, retirer, termine, vide, vues} from './plans.js';

export const PLAN = 'plan';
/* Tâches libres envoyées au plus, comme dans la base : les retirées restent pour être remises. */
export const MAX_LIBRES = 40;
const TYPES_DE_JOUR = ['n', 'c', 'd', 'r'];

/* Les tâches libres : toutes, ou celles du plan puis les plus récentes (leur identifiant porte la date). */
function libres(s) {
  const toutes = Object.keys(s.cust);
  const gardees =
    toutes.length <= MAX_LIBRES
      ? toutes
      : [...new Set([...s.tasks.filter(id => s.cust[id]), ...toutes.sort().reverse()])].slice(0, MAX_LIBRES);
  return Object.fromEntries(gardees.map(id => [id, {...s.cust[id]}]));
}
const dansLePlan = (d, {start, end}) => d >= start && d <= end;

/* Le contenu de la ligne d'un plan : liste blanche. Ni prénom, ni genre, ni thème : ils sont à l'enfant. */
export function contenuPlan(s) {
  return {
    t: s.t || '',
    ...(s.ta ? {ta: s.ta} : {}),
    start: s.start,
    end: s.end,
    per: s.per,
    cdl: s.cdl,
    goal: s.goal,
    tasks: [...s.tasks],
    cust: libres(s),
    pcm: {...(s.pcm || {})},
    types: Object.fromEntries(
      Object.entries(s.types).filter(([d, t]) => dansLePlan(d, s) && TYPES_DE_JOUR.includes(t)),
    ),
    mem: {n: s.mem.n, a: s.mem.a, b: s.mem.b},
    rev: {t: s.rev.t, auto: s.rev.auto, j: [...(s.rev.j || [])], l: [...s.rev.l]},
  };
}
/* Deux contenus égaux donnent le même texte, quel que soit l'ordre des champs (la base le change). */
const range = v =>
  obj(v)
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map(k => [k, range(v[k])]),
      )
    : Array.isArray(v)
      ? v.map(range)
      : v;
export const textePlan = contenu => JSON.stringify(range(contenu));

const nommer = (s, c) => {
  s.t = c.t;
  if (c.ta) s.ta = c.ta;
  else delete s.ta;
};
/* Applique un contenu reçu à un plan (v : {s, d, rec, old}), comme le feraient les boutons de la tablette. */
export function appliquerContenu(v, contenu, T = today()) {
  const c = structuredClone(contenu);
  const s = v.s;
  changerSourate(v, c.mem);
  nommer(s, c);
  /* les types des jours sortis du plan restent sur la tablette : ils reviennent si les dates reviennent */
  const horsDuPlan = Object.entries(s.types).filter(([d]) => !dansLePlan(d, c));
  s.types = {...Object.fromEntries(horsDuPlan), ...c.types};
  Object.assign(s, {start: c.start, end: c.end, per: c.per, cdl: c.cdl, goal: c.goal});
  s.cust = {...s.cust, ...c.cust};
  s.tasks = c.tasks;
  s.pcm = c.pcm;
  s.rev = c.rev;
  /* aujourd'hui et les jours à venir suivent les réglages ; un jour passé garde les siens */
  for (const [d, x] of Object.entries(v.d))
    if (d >= T) {
      x.tk = [...s.tasks];
      x.goal = s.goal;
    }
}

/* L'adaptateur d'un enfant pour la comparaison à trois états de core/reglages.js. */
export function plansDe(k, T = today()) {
  /* Le plan est cherché à chaque fois : en retirer un peut changer le plan affiché, donc le porteur des autres. */
  const porteur = pid => (pid === k.s.pid ? k : k.pl.find(p => p.s.pid === pid));
  const contenu = x => contenuPlan(porteur(x.pid).s);
  const resume = ({t, ta, start, end}) => ({t, a: ta || '', start, end});

  function ajouter(pid, contenu) {
    const {name, g, theme} = k.s;
    const v = {
      s: {pid, name, g, theme, types: {}, cust: {}, mem: {...contenu.mem}},
      d: {},
      rec: null,
      old: [],
    };
    appliquerContenu(v, contenu, T);
    k.pl.push(v);
  }
  /* Retiré en ligne : seulement s'il est vide et qu'il reste un autre plan à montrer. */
  function enlever(pid) {
    const v = porteur(pid);
    if (!vide(v) || vues(k).length < 2) return false;
    if (pid === k.s.pid) {
      const autres = {...k, ...k.pl[0], pl: k.pl.slice(1)};
      afficher(k, planDuJour(autres, T));
    }
    return retirer(k, pid);
  }

  return {
    ici: () => new Map(liste(k).map(v => [v.s.pid, {pid: v.s.pid}])),
    texte: x => textePlan(contenu(x)),
    distant: textePlan,
    contenu: (x, l) => (x ? contenu(x) : l.contenu),
    montrer: resume,
    montrerIci: x => resume(porteur(x.pid).s),
    /* Renvoie rien si la ligne est appliquée ; {garder} si la version de la tablette doit repartir ; {plein} si le
       plan n'a pas de place. */
    recevoir(l, x) {
      if (!l.actif) return enlever(l.local_id) ? undefined : {garder: x, revenu: true};
      if (!x) return vues(k).length < MAXP ? ajouter(l.local_id, l.contenu) : {plein: true};
      const v = porteur(x.pid);
      if (!termine(v, T)) return appliquerContenu(v, l.contenu, T);
      /* terminé : la tablette ne prend que le nom et renvoie sa version */
      const avant = textePlan(contenu(x));
      nommer(v.s, l.contenu);
      const apres = textePlan(contenu(x));
      return apres === textePlan(l.contenu) ? undefined : {garder: x, change: apres !== avant};
    },
  };
}
