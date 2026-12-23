/* La réponse qu'un parent a donnée sur son téléphone, appliquée ici avec les mêmes règles que sur la tablette
   (docs/securite/conception-supabase.md, § 5). Le résultat se lit dans les données de l'enfant : la même demande
   reçue deux fois ne donne jamais deux fois les pièces. */
import {enAttente} from './habitudes.js';
import {valider} from './pieces.js';

/* demande : une ligne de la table `demandes`. Renvoie {statut, gain, change} : le statut à renvoyer au serveur,
   les pièces gagnées, et si les données ont changé. */
export function appliquer(k, {decision, cible_id: cible}, at) {
  const accepte = decision === 'accepter';
  const q = enAttente(k).find(x => x.id === cible);
  if (q) {
    const gain = accepte ? q.c : 0;
    valider(k, cible, gain, at);
    return {statut: 'appliquee', gain, change: true};
  }
  /* plus en attente : déjà traitée, ou décochée par l'enfant. C'est fait si le résultat est celui demandé. */
  const validee = k.ba.got.some(x => x.id === cible);
  return {statut: validee === accepte ? 'appliquee' : 'impossible', gain: 0, change: false};
}
