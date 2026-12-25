/* Les listes et les plans d'un enfant, et les malus de la famille, modifiables sur sa tablette et sur le téléphone de
   ses parents (docs/securite/conception-synchro-reglages.md, § 4). Trois états sont comparés : la tablette, ce qu'elle a vu en
   ligne la dernière fois, et la base. Sans ce repère, « supprimé ici » et « ajouté là-bas » se confondraient. */
import {MAXP, MAX_BA, MAX_HA, MAX_MOTIFS, MAX_RW} from '../data/programme.js';
import {coefMalus} from './malus.js';
import {PLAN, plansDe, textePlan} from './plans-en-ligne.js';

/* champ : où est la liste dans les données de l'enfant ; dessin : son champ propre ; max : comme dans la base. */
export const GENRES = {
  recompense: {champ: 'rw', dessin: 'ic', max: MAX_RW, valeurMax: 200},
  habitude: {champ: 'ha', dessin: 'i', max: MAX_HA, valeurMin: 0, valeurMax: 20},
  bonne_action: {champ: 'ba', dessin: '', max: MAX_BA, valeurMax: 20},
  motif: {champ: 'mty', dessin: '', max: MAX_MOTIFS, valeurMax: 20, nomMax: 50},
};
/* Les motifs de malus sont une seule liste pour toute la famille, rangée en ligne sous ce nom. */
export const FAMILLE = 'FAMILLE';
/* Le coefficient des malus : une seule ligne pour la famille, de genre et d'identifiant « coef ». */
export const COEF = 'coef';
export const rangement = (gid, genre) => (genre === 'motif' || genre === COEF ? FAMILLE : gid);
/* Les motifs de la tablette, présentés comme une liste d'enfant (leur valeur s'appelle v), et le retour. */
export const listeDesMotifs = mty => ({list: mty.map(({v, ...m}) => ({...m, c: v}))});
export const motifsDe = ({list}) => list.map(({c, ...m}) => ({...m, v: c}));
const ID = /^[A-Za-z0-9]{1,40}$/;

/* Ce qui se synchronise d'un élément. */
export function contenuDe(genre, x) {
  const c = {t: x.t || '', c: x.c};
  for (const champ of ['a', 'k', GENRES[genre].dessin]) if (champ && x[champ]) c[champ] = x[champ];
  return c;
}
/* Deux textes égaux, deux éléments égaux. La clé d'origine (k) est recalculée à chaque lecture : elle ne compte pas. */
const texteDe = (genre, x) => JSON.stringify([x.t || '', x.a || '', x.c, x[GENRES[genre].dessin] || '']);

/* L'élément garde sa place dans la liste. l : la ligne en ligne. */
function recevoir(porteur, l) {
  const i = porteur.list.findIndex(x => x.id === l.local_id);
  const x = {id: l.local_id, k: '', ...l.contenu};
  delete x.o;
  if (!l.actif) porteur.list = porteur.list.filter(y => y.id !== l.local_id);
  else if (i < 0) porteur.list.push(x);
  else porteur.list[i] = x;
}
/* Une liste vue par la comparaison (les plans ont leur propre adaptateur, dans plans-en-ligne.js). o : sa place. */
const listeDe = (genre, porteur) => ({
  ici: () => new Map(porteur.list.filter(x => ID.test(x.id)).map(x => [x.id, x])),
  texte: x => texteDe(genre, x),
  distant: c => texteDe(genre, c),
  contenu(x, l) {
    const o = l?.contenu.o ?? porteur.list.indexOf(x);
    return x ? {...contenuDe(genre, x), o} : l.contenu;
  },
  montrer: c => contenuDe(genre, c),
  montrerIci: x => contenuDe(genre, x),
  recevoir: l => recevoir(porteur, l),
});

/* Le coefficient vu comme une liste d'un seul élément. u : quand il a été réglé ici ; 0, jamais : il ne part pas, et
   la valeur en ligne fera foi. */
const coefDe = porteur => ({
  ici: () => new Map(porteur.mco.u ? [[COEF, porteur.mco]] : []),
  texte: x => String(x.c),
  distant: c => String(c.c),
  contenu: x => ({c: x.c}),
  montrer: c => ({c: c.c}),
  montrerIci: x => ({c: x.c}),
  recevoir(l) {
    const u = Math.max(Date.parse(l.modifie_le) || 0, porteur.mco.u + 1);
    porteur.mco = {c: coefMalus(l.contenu.c), u};
  },
});

/* a : l'adaptateur de la liste (listeDe) ou des plans (plansDe) ; max : la limite de la base. */
function comparer(genre, a, max, vu, lignes, r) {
  const ici = a.ici();
  const enLigne = new Map(lignes.map(l => [l.local_id, l]));
  let places = max - lignes.filter(l => l.actif).length;
  for (const id of new Set([...ici.keys(), ...Object.keys(vu), ...enLigne.keys()])) {
    let x = ici.get(id),
      local = x ? a.texte(x) : null;
    const l = enLigne.get(id);
    if (l) {
      const distant = l.actif ? a.distant(l.contenu) : null,
        v = vu[id] || {},
        base = v.e === distant ? distant : v.c, // indéfini : jamais vu
        modifieIci = base !== undefined && local !== base;
      vu[id] = {c: distant};
      if (!modifieIci || base !== distant) {
        if (local === distant) continue;
        const avant = x ? a.montrerIci(x) : null;
        const suite = a.recevoir(l, x);
        /* sans place : rien n'est retenu, sinon ce plan passerait ensuite pour supprimé ici */
        if (suite?.plein) {
          delete vu[id];
          r.pleins.push({genre, id, recu: a.montrer(l.contenu)});
          continue;
        }
        /* la version en ligne gagne ; si elle remplace un changement fait ici, le parent en est averti */
        if (modifieIci || suite?.revenu)
          r.conflits.push({
            genre,
            id,
            ici: avant,
            enLigne: l.actif ? a.montrer(l.contenu) : null,
            ...(suite?.revenu && {revenu: true}),
          });
        if (!suite) {
          r.change = true;
          continue;
        }
        if (suite.change) r.change = true;
        x = suite.garder;
        local = a.texte(x);
      }
    } else if (!x) {
      delete vu[id]; // ajouté puis supprimé ici, sans être jamais parti
      continue;
    }
    /* créé, modifié ou supprimé ici seulement */
    if (x && !l?.actif && places-- <= 0) {
      r.pleins.push({genre, id});
      continue;
    }
    vu[id] = {...vu[id], e: local};
    r.envois.push({genre, id, version: l ? l.version : 0, actif: !!x, contenu: a.contenu(x, l)});
  }
}

/* Compare les listes et les plans d'un enfant (k) avec les lignes de la base, dans l'ordre d'affichage, et applique
   ici ce qui vient d'en ligne. vus : {genre: {id: {c, e}}}, modifié sur place. c : ce qui a été vu en ligne (null :
   supprimé) ; e : le dernier envoi, dont la réponse s'est peut-être perdue. Renvoie {change, envois, conflits,
   pleins}. */
export function fusionner(k, vus, lignes) {
  const r = {change: false, envois: [], conflits: [], pleins: []};
  const triees = [...lignes].sort((a, b) => (a.contenu.o ?? 9999) - (b.contenu.o ?? 9999));
  const duGenre = genre => triees.filter(l => l.genre === genre);
  for (const [genre, {champ, max}] of Object.entries(GENRES)) {
    if (!k[champ]) continue; // la famille n'a que des motifs, un enfant n'en a pas
    comparer(genre, listeDe(genre, k[champ]), max, (vus[genre] ||= {}), duGenre(genre), r);
  }
  if (k.s) comparer(PLAN, plansDe(k), MAXP, (vus[PLAN] ||= {}), duGenre(PLAN), r);
  if (k.mco) {
    if (!k.mco.u) delete vus[COEF]; // jamais réglé ici (ou remis à zéro) : rien à défendre
    comparer(COEF, coefDe(k), 1, (vus[COEF] ||= {}), duGenre(COEF), r);
  }
  return r;
}

/* L'envoi a été accepté : c'est maintenant l'état de la base. */
export function accepter(vus, {genre, id, actif, contenu}) {
  const texte =
    genre === PLAN ? textePlan(contenu) : genre === COEF ? String(contenu.c) : texteDe(genre, contenu);
  vus[genre][id] = {c: actif ? texte : null};
}
