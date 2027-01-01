/* Le premier import de src/main.js : une erreur qui empêche l'application de démarrer doit être vue elle aussi.
   `safely` et `safelyAsync` ne signalent rien, exprès : ils servent aux échecs attendus (texte collé illisible, stockage
   refusé, réseau absent), qui rempliraient la liste sans qu'il y ait rien à réparer. */
import {signalement} from './erreurs.js';
import {projetPour, rapportsOuverts} from './projets.js';

export const RAPPORTS = rapportsOuverts(location.hostname, __PROJET__);
export const rapports = signalement(projetPour(location.hostname, __PROJET__), {
  version: __VERSION__,
  script: import.meta.url,
});
if (RAPPORTS) {
  /* sans « capture » : une image qui ne charge pas ne remonte pas jusqu'ici (main.js la remplace par son émoji) */
  addEventListener('error', e => rapports.noter(e.error, e));
  addEventListener('unhandledrejection', e => rapports.noter(e.reason));
  addEventListener('online', rapports.envoyer);
  rapports.envoyer(); // ce qui attend depuis la dernière fois
}
