/* Le bouton de langue : le drapeau de la langue proposée. L'arabe a le drapeau de la langue, un « ض » sur fond vert,
   et non celui d'un pays. Le nom de la langue reste lu par les lecteurs d'écran. */
import {L} from '../../i18n/langue.js';

const drapeau = dessin =>
  `<svg class="drap" viewBox="0 0 200 133" aria-hidden="true" focusable="false">${dessin}</svg>`;

const FRANCAIS = drapeau(
  '<path fill="#fff" d="M0 0h200v133H0z"/><path fill="#0055a4" d="M0 0h67v133H0z"/>' +
    '<path fill="#ef4135" d="M133 0h67v133h-67z"/>',
);
const ARABE = drapeau(
  '<path fill="#007a3d" d="M0 0h200v133H0z"/><path fill="#fff" fill-rule="evenodd" d="M119 23.7l6.3 5-4.6 6.9-6.2-5.2z' +
    'M95.2 59.8c1.4 1.9 2.6 4.2 3.6 6.5 2.7 1.2 6.2 1.7 10.9 1.4C119 52 131 41.7 139.3 41.7c5.7 0 11.9 4.5 11.9 8.3' +
    ' 0 6-2.4 10.5-5.7 14.3-6 7.2-21.5 11-36.6 11.5-1.2 3.2-2.1 6.2-2.9 9.4h-.4c-.5-.6-.8-1.4-.9-2.3l1.5-7.1' +
    'c-2.7-.1-4.7-.4-6.2-.8-.2 9-2.2 16.5-6.2 23.4-4.3 7.6-13.3 11.3-26.5 11.3-10.8 0-18.5-7.2-18.5-16.7' +
    ' 0-5 2.4-11.5 7.1-18.8l1.3.4C54 80.4 52.4 85.2 52.4 89c0 7.5 7.4 12.2 20.1 12.2 9.5 0 18.5-3.7 21.5-8.5' +
    ' 1.5-2.5 2.1-6.2 2.1-10.7 0-5.5-1.8-10.8-4.4-14.6zM113.3 67.7c7.7-10.4 18.2-17.3 23.7-17.3 3 0 7 2.6 9.6 6.3' +
    '-2.1 3.2-9.1 6.3-14.6 8.1-6 2-11.5 2.9-18.7 2.9z"/>',
);

/* Chaque langue : son code, son nom écrit dans cette langue, son drapeau. */
export const LANGUES = [
  ['fr', 'Français', FRANCAIS],
  ['ar', 'العربية', ARABE],
];
/* Remplit un bouton qui passe à l'autre langue. */
export function boutonLangue(bouton) {
  bouton.innerHTML = L(ARABE, FRANCAIS);
  bouton.setAttribute('aria-label', L('العربية', 'Français'));
  bouton.lang = L('ar', 'fr');
}
