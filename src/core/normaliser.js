/* Normalisation commune des données lues (stockage, sauvegarde, base en ligne).
   Un enregistrement est décrit par ses champs et la règle de chacun ; `shape` fabrique la fonction qui le remet
   d'aplomb et, dans un rapport, signale chaque valeur qu'elle a dû corriger. Rien ici ne dépend du navigateur. */
import {okISO} from './dates.js';
import {int, obj} from './outils.js';

/* Une règle reçoit (valeur lue, enregistrement lu, contexte) et renvoie la valeur propre. */
export const tel = v => v;
export const texte =
  (max, repli = '') =>
  v =>
    String(v || '').slice(0, max) || repli;
export const entier = (lo, hi, df) => v => int(v, lo, hi, df);
export const nombre = v => Number(v) || 0;
export const drapeau = v => (v ? 1 : 0);
export const booleen = v => !!v;
export const choix = (valides, df) => v => (valides.includes(v) ? v : df);
export const date = df => v => (okISO(v) ? v : df());
/* La valeur n'est écrite que si elle n'est pas vide (un nom en arabe facultatif, par exemple). */
const ABSENT = Symbol('absent');
export const facultatif = regle => (v, e, ctx) => regle(v, e, ctx) || ABSENT;
/* La valeur n'est écrite que si elle était là, même à 0. */
export const siPresent = regle => (v, e, ctx) => (v === undefined ? ABSENT : regle(v, e, ctx));

/* ── Le rapport ───────────────────────────────────────────────────────────────────────────── */
let rapport = null;
const court = v => {
  const t = typeof v === 'string' ? v : JSON.stringify(v);
  return t === undefined ? 'undefined' : t.length > 60 ? t.slice(0, 60) + '…' : t;
};
const pareil = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
/* Exécute fn et renvoie son résultat avec la liste des valeurs corrigées : {chemin, lu, corrige}. */
export function avecRapport(fn) {
  const avant = rapport,
    anomalies = [];
  rapport = anomalies;
  try {
    return {valeur: fn(), anomalies};
  } finally {
    rapport = avant;
  }
}
export const resume = anomalies =>
  anomalies.length
    ? `${anomalies.length} valeur(s) corrigée(s) : ${anomalies.map(a => a.chemin).join(', ')}`
    : '';

/* Une même valeur corrigée plusieurs fois (un enregistrement relu pour chaque plan) n'est signalée qu'une fois ;
   le rapport garde au plus 200 entrées. */
function signaler(chemin, lu, corrige) {
  const entree = {chemin, lu: court(lu), corrige: court(corrige)};
  if (rapport.length < 200 && !rapport.some(a => a.chemin === chemin && a.lu === entree.lu))
    rapport.push(entree);
}

/* champs : {nomDuChamp: règle}. Options :
   - refuse(e, ctx) : vrai si l'enregistrement est inutilisable (la fonction renvoie alors null) ;
   - garder : les champs non décrits de l'enregistrement lu sont conservés. */
export function shape(nom, champs, {refuse, garder} = {}) {
  const cles = Object.keys(champs);
  return (e, ctx = {}) => {
    if (!obj(e) || (refuse && refuse(e, ctx))) return null;
    const sortie = garder ? {...e} : {};
    for (const cle of cles) {
      const lu = e[cle],
        v = champs[cle](lu, e, ctx);
      if (v === ABSENT) continue;
      sortie[cle] = v;
      if (rapport && lu !== undefined && !pareil(lu, v))
        signaler(`${nom}${ctx.id ? `[${ctx.id}]` : ''}.${cle}`, lu, v);
    }
    return sortie;
  };
}
/* Une liste d'enregistrements : garde ceux que `garde` accepte, puis les max premiers (ou, avec derniers, les max
   derniers) que `fabrique` accepte. */
export const tableau =
  (fabrique, {garde = obj, max = Infinity, derniers = false} = {}) =>
  liste => {
    const tous = (Array.isArray(liste) ? liste : []).filter(garde),
      gardes = derniers ? tous.slice(-max) : tous.slice(0, max);
    return gardes.map(x => fabrique(x, {id: x.id})).filter(Boolean);
  };
