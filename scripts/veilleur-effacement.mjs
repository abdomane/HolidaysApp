// Le veilleur de la base, lancé chaque jour par deux tâches séparées : veilleur-effacement.yml (l'effacement
// automatique) et veilleur-erreurs.yml (les erreurs de l'application). Il demande à la production « tout va bien ? »
// et n'écrit qu'un mot, car les journaux du dépôt sont publics :
//   ok       rien à signaler
//   alerte   la base a répondu, et il y a quelque chose à regarder (page admin/, écran du même nom)
//   silence  pas de réponse, ou pas la bonne : base en pause, migration absente, panne
// Tout autre mot que « ok » fait échouer la tâche, et GitHub envoie un e-mail. La clé utilisée est publique.
import {pathToFileURL} from 'node:url';
import {connexion} from '../src/sync/supabase/client.js';
import {PROJETS} from '../src/sync/supabase/projets.js';

const ESSAIS = 3;
const PAUSE = 30000;

export async function veiller(
  projet,
  {fonction = 'etat_effacement', demander, attendre = ms => new Promise(r => setTimeout(r, ms))} = {},
) {
  const base = connexion(projet, {demander});
  for (let essai = 1; essai <= ESSAIS; essai++) {
    const r = await base.publique(fonction, {});
    if (r.ok && ['ok', 'alerte'].includes(r.donnees)) return r.donnees;
    if (essai < ESSAIS) await attendre(PAUSE);
  }
  return 'silence';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mot = await veiller(PROJETS.production, {fonction: process.argv[2]});
  console.log(mot);
  if (mot !== 'ok') process.exitCode = 1;
}
