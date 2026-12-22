/* Le suivi à distance de cette tablette. */
import {store} from '../../state/store.js';
import {envoi} from './envoi.js';
import {liaison} from './liaison.js';
import {projetPour, suiviOuvert} from './projets.js';

export const OUVERT = suiviOuvert(location.hostname);
export const suivi = liaison(projetPour(location.hostname));
export const envois = envoi({...suivi, etat: () => (OUVERT ? suivi.etat() : null)}, () => store);
