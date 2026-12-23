/* La réponse qu'un parent a donnée sur son téléphone, appliquée ici avec les mêmes règles que sur la tablette
   (docs/securite/conception-supabase.md, § 5). Le résultat se lit dans les données de l'enfant : la même demande
   reçue deux fois ne donne jamais deux fois les pièces. */
import {valider} from './pieces.js';

const piecesPermises = n => Number.isInteger(n) && n >= 1 && n <= 20;

/* demande : une ligne de la table `demandes`. Renvoie {statut, pieces, change} : le statut à renvoyer au serveur,
   les pièces gagnées, et si les données ont changé. */
export function appliquer(k, {type, decision, cible_id: cible, pieces: choisies}, at) {
  const accepte = decision === 'accepter';
  /* une habitude vaut toujours ce que dit son catalogue ; pour une bonne action, le parent choisit */
  const visee = x => x.id === cible && !!x.h === (type === 'habitude');
  const q = k.ba.req.find(visee);
  if (q) {
    const valeur = type === 'action' && piecesPermises(choisies) ? choisies : q.c;
    const pieces = accepte ? valeur : 0;
    valider(k, cible, pieces, at);
    return {statut: 'appliquee', pieces, change: true};
  }
  /* plus en attente : déjà traitée, ou annulée par l'enfant. C'est fait si le résultat est celui demandé. */
  const validee = k.ba.got.some(visee);
  return {statut: validee === accepte ? 'appliquee' : 'impossible', pieces: 0, change: false};
}
