/* La réponse qu'un parent a donnée sur son téléphone, appliquée ici avec les mêmes règles que sur la tablette
   (docs/securite/conception-supabase.md, § 5). Le résultat se lit dans les données de l'enfant : la même demande
   reçue deux fois ne donne jamais deux fois les pièces ni les étoiles. */
import {PIECES_PAR_ETOILE} from '../data/programme.js';
import {accorderConversion, annulerConversion, valider, validerHabitude} from './pieces.js';
import {accorderRecompense, refuserRecompense} from './recompenses.js';

const piecesPermises = n => Number.isInteger(n) && n >= 1 && n <= 20;
const RIEN = {pieces: 0, etoiles: 0};

/* Pour chaque type : ce qui attend, ce qui a été accepté, et comment accepter ou refuser. `accepter` renvoie ce que
   l'enfant gagne, ou null si ce n'est pas possible. */
const declaration = (garde, valeur) => ({
  attente: k => k.ba.req.filter(garde),
  acceptees: k => k.ba.got.filter(garde),
  accepter(k, q, at, choisies) {
    const pieces = valeur(q, choisies);
    if (q.h) validerHabitude(k, q.id, at);
    else valider(k, q.id, pieces, at);
    return {...RIEN, pieces};
  },
  refuser: (k, q, at) => valider(k, q.id, 0, at),
});
const TYPES = {
  /* une habitude vaut toujours ce que dit son catalogue */
  habitude: declaration(
    x => x.h,
    q => q.c,
  ),
  /* pour une bonne action, le parent choisit */
  action: declaration(
    x => !x.h,
    (q, choisies) => (piecesPermises(choisies) ? choisies : q.c),
  ),
  conversion: {
    attente: k => k.ba.creq,
    acceptees: k => k.ba.conv,
    accepter: (k, q, at) =>
      accorderConversion(k, q.id, at).ok ? {...RIEN, etoiles: q.p / PIECES_PAR_ETOILE} : null,
    refuser: (k, q) => annulerConversion(k, q.id),
  },
  recompense: {
    attente: k => k.rw.req,
    acceptees: k => k.rw.got,
    accepter: (k, q, at) => ({...RIEN, recompense: accorderRecompense(k, q.id, at)}),
    refuser: (k, q) => refuserRecompense(k, q.id),
  },
};
/* Ce que cette version sait appliquer. La copie le dit aux parents : leur téléphone ne propose rien d'autre. */
export const TYPES_DE_REPONSE = Object.keys(TYPES);

/* demande : une ligne de la table `demandes`. Renvoie {statut, pieces, etoiles, recompense, change} : le statut
   à renvoyer au serveur, ce que l'enfant gagne (`recompense` : celle qui vient d'être accordée), et si ses données ont
   changé. */
export function appliquer(k, {type, decision, cible_id: cible, pieces}, at) {
  const accepte = decision === 'accepter';
  const impossible = {statut: 'impossible', ...RIEN, change: false};
  const regle = TYPES[type];
  if (!regle) return impossible;
  const q = regle.attente(k).find(x => x.id === cible);
  if (!q) {
    /* déjà traitée, ou annulée par l'enfant : c'est fait si le résultat est celui demandé */
    const acceptee = regle.acceptees(k).some(x => x.id === cible);
    return acceptee === accepte ? {...impossible, statut: 'appliquee'} : impossible;
  }
  if (!accepte) {
    regle.refuser(k, q, at);
    return {statut: 'appliquee', ...RIEN, change: true};
  }
  const gain = regle.accepter(k, q, at, pieces);
  return gain ? {statut: 'appliquee', ...gain, change: true} : impossible;
}
