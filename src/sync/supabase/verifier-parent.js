/* Code parent oublié : est-ce bien un parent de la famille de cette tablette ?
   La connexion se fait avec un coffre en mémoire : la session de la tablette n'est ni lue ni remplacée, et rien du
   compte (adresse, mot de passe, jetons) n'est gardé. La session ouverte est refermée aussitôt. */
import {connexion} from './client.js';
import {panne, refusDeConnexion} from './compte-parent.js';

function coffreEnMemoire() {
  const valeurs = new Map();
  return {
    getItem: k => valeurs.get(k) ?? null,
    setItem: (k, v) => void valeurs.set(k, v),
    removeItem: k => void valeurs.delete(k),
  };
}

/* {ok: true}, ou {ok: false, raison} : identifiants, limite, autre (pas un parent d'ici), reseau, serveur */
export async function verifierParent(projet, famille, email, motDePasse, outils = {}) {
  const coffre = coffreEnMemoire();
  const client = connexion(projet, {...outils, coffre: () => coffre});
  const c = await client.connecter(email, motDePasse);
  if (!c.ok) return {ok: false, raison: refusDeConnexion(c)};
  const filtre = `famille_id=eq.${encodeURIComponent(famille)}&compte_id=eq.${encodeURIComponent(c.donnees.user?.id)}`;
  const p = await client.rest(`parents?select=compte_id&${filtre}`);
  client.deconnecter(); // sans attendre : la réponse du serveur ne change rien ici
  if (!p.ok) return {ok: false, raison: panne(p)};
  return p.donnees?.length ? {ok: true} : {ok: false, raison: 'autre'};
}
