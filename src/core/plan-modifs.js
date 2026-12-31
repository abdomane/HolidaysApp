/* Les modifications d'un plan : celles des boutons de la tablette, que le téléphone des parents fait aussi.
   v : un plan vu comme un enfant ({s, d, rec, old}) ; s : ses réglages. Valeurs seulement : rien n'est enregistré
   ni affiché ici, et un refus est rendu par sa raison. */
import {JNAME, JUZ} from '../data/juz.js';
import {IDS, MAXT} from '../data/programme.js';
import {add, okISO, span} from './dates.js';
import {piecesParMission} from './missions.js';
import {int, rng} from './outils.js';
import {chevauche} from './plans.js';

export const DUREE_MAX = 62;
const LIMITES = {per: [1, 6], cdl: [0, 6], goal: [1, 6]};

/* Les juz que la liste couvre exactement, sinon rien ; leurs noms dans la langue k (0 : français, 1 : arabe). */
export function autoKeys(list) {
  const inc = JUZ.filter(j => rng(j[3], j[4]).every(n => list.includes(n))),
    cnt = inc.reduce((a, j) => a + j[4] - j[3] + 1, 0);
  return inc.length && cnt === list.length ? inc.map(j => j[0]) : null;
}
export const jNames = (ks, k) => ks.map(x => JNAME[x][k]).join(k ? ' و' : ' et ');

/* Les dates du plan affiché de k ; une durée trop longue est ramenée à 62 jours. */
export function changerDates(k, a, b) {
  if (!okISO(a) || !okISO(b) || b < a) return {refus: 'dates'};
  if (chevauche(k, a, b, k.s.pid)) return {refus: 'chevauche'};
  k.s.start = a;
  k.s.end = span(a, b).length > DUREE_MAX ? add(a, DUREE_MAX - 1) : b;
  return {ok: true};
}
/* Sourate ou versets : la récitation en cours est rangée avec les anciennes. Une déclaration garde sa sourate et
   attend toujours sa réponse ; après « Pas encore », elle n'a plus d'objet. */
export function changerSourate(v, {n, a, b}) {
  const m = v.s.mem;
  if (m.n === n && m.a === a && m.b === b) return false;
  if (v.rec) {
    v.old.push(v.rec);
    v.rec = null;
  }
  if (v.dem?.e === 'non') delete v.dem;
  v.s.mem = {n, a, b};
  return true;
}
/* Les sourates à réviser ; des juz entiers reprennent leur nom. */
export function changerRevision(s, list) {
  const r = s.rev;
  r.l = [...new Set(list)].sort((a, b) => b - a);
  const ks = autoKeys(r.l);
  if (ks) {
    r.auto = true;
    r.j = ks;
    r.t = jNames(ks, 0);
  }
}
/* La liste avec les sourates ns en plus (oui) ou en moins ; par défaut, retirées si elles y sont déjà toutes. */
export function basculerSourates(list, ns, oui = !ns.every(n => list.includes(n))) {
  const set = new Set(list);
  ns.forEach(n => (oui ? set.add(n) : set.delete(n)));
  return [...set];
}
/* Le type d'une journée : « n » (normal) est l'absence de type. */
export function changerTypeJour(s, d, t) {
  if (t === 'n') delete s.types[d];
  else s.types[d] = t;
}
/* Versets par jour (per), au centre (cdl) ou histoires par jour (goal), d'un cran. */
export function changerReglage(s, cle, pas) {
  const lim = LIMITES[cle];
  if (!lim) return false;
  s[cle] = int(s[cle] + pas, lim[0], lim[1], s[cle]);
  return true;
}
export function deplacerTache(s, id, pas) {
  const t = s.tasks,
    i = t.indexOf(id),
    j = i + pas;
  if (i < 0 || j < 0 || j >= t.length) return false;
  [t[i], t[j]] = [t[j], t[i]];
  return true;
}
export function retirerTache(s, id) {
  if (s.tasks.length < 2) return {refus: 'derniere'};
  s.tasks = s.tasks.filter(x => x !== id);
  return {ok: true};
}
export function remettreTache(s, id) {
  if (s.tasks.length >= MAXT) return {refus: 'trop'};
  if (!s.tasks.includes(id)) s.tasks.push(id);
  return {ok: true};
}
/* Une tâche libre nouvelle : def = {t, ic, col, note, lg, k}. */
export function ajouterTache(s, id, def) {
  if (s.tasks.length >= MAXT) return {refus: 'trop'};
  s.cust[id] = def;
  s.tasks.push(id);
  return {ok: true};
}
/* Pièces d'or d'une mission hors liste, d'un cran (0 à 10) ; la valeur ordinaire, 1, n'est pas écrite. */
export function changerPiecesTache(s, id, pas) {
  if (!IDS.includes(id) && !s.cust[id]) return false;
  const v = int(piecesParMission(s, id) + pas, 0, 10, 1);
  s.pcm ||= {};
  if (v === 1) delete s.pcm[id];
  else s.pcm[id] = v;
  return true;
}
