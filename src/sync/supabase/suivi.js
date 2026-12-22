/* Le suivi à distance de cette tablette. */
import {liaison} from './liaison.js';
import {projetPour, suiviOuvert} from './projets.js';

export const OUVERT = suiviOuvert(location.hostname);
export const suivi = liaison(projetPour(location.hostname));
