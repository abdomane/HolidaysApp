/* Le suivi à distance de cette tablette. */
import {figerLePasse} from '../../state/acquis.js';
import {aLaMain, readOnly, saveFailed, saveNow, store} from '../../state/store.js';
import {compteParent} from './compte-parent.js';
import {decorsEnLigne} from './decors.js';
import {envoi} from './envoi.js';
import {liaison} from './liaison.js';
import {reglagesEnLigne} from './reglages.js';
import {verifierParent} from './verifier-parent.js';
import {decorsOuverts, projetPour, suiviOuvert, versionEssai} from './projets.js';

export const OUVERT = suiviOuvert(location.hostname, __PROJET__);
export const ESSAI = versionEssai(location.hostname, __PROJET__);
const projet = projetPour(location.hostname, __PROJET__);
export const decors = decorsOuverts(location.hostname, __PROJET__) ? decorsEnLigne(projet) : null;
export const suivi = liaison(projet);
export const reglages = reglagesEnLigne(suivi);
export const compte = compteParent(projet);
export const parentDeLaTablette = (...compte) => verifierParent(projet, ...compte);
let saisieEnCours = () => false;
/* L'interface dit ici si quelqu'un est en train d'écrire : les réglages reçus attendent alors. */
export function brancherSaisie(enCours) {
  saisieEnCours = enCours;
}
/* le passé est figé avant d'appliquer ce que le téléphone a changé */
const lireStore = () => {
  figerLePasse();
  return store;
};
export const envois = envoi({...suivi, etat: () => (OUVERT && aLaMain() ? suivi.etat() : null)}, lireStore, {
  reglages,
  saisieEnCours: () => saisieEnCours(),
  enregistrer() {
    saveNow();
    return aLaMain() && !readOnly && !saveFailed;
  },
});
