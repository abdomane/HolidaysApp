/* Le suivi à distance de cette tablette. */
import {readOnly, saveFailed, saveNow, store} from '../../state/store.js';
import {compteParent} from './compte-parent.js';
import {decorsEnLigne} from './decors.js';
import {envoi} from './envoi.js';
import {liaison} from './liaison.js';
import {decorsOuverts, projetPour, suiviOuvert, versionEssai} from './projets.js';

export const OUVERT = suiviOuvert(location.hostname, __PROJET__);
export const ESSAI = versionEssai(location.hostname, __PROJET__);
const projet = projetPour(location.hostname, __PROJET__);
export const decors = decorsOuverts(location.hostname, __PROJET__) ? decorsEnLigne(projet) : null;
export const suivi = liaison(projet);
export const compte = compteParent(projet);
export const envois = envoi({...suivi, etat: () => (OUVERT ? suivi.etat() : null)}, () => store, {
  enregistrer() {
    saveNow();
    return !readOnly && !saveFailed;
  },
});
