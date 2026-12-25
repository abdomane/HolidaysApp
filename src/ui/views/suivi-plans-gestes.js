/* Le téléphone du parent : les boutons des fenêtres qui règlent un plan. */
import {esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';

/* q : le geste (GESTES) ; id et v : ce qu'il reçoit après le brouillon. */
export const geste = (q, id = '', v = '') =>
  `type="button" data-act="fa-pl-g" data-q="${q}" data-id="${esc(id)}" data-v="${v}"`;
export const inactif = oui => (oui ? 'disabled' : '');
/* Un réglage chiffré, d'un cran ; nom : l'identifiant de son titre. */
export const pasAPas = (
  cle,
  valeur,
  lo,
  hi,
  nom = 'sht',
) => `<div class="elc" role="group" aria-labelledby="${nom}">
  <button ${geste('regler', cle, -1)} aria-label="${L('Moins', 'أقل')}" ${inactif(valeur <= lo)}>−</button>
  <output>${valeur}</output>
  <button ${geste('regler', cle, 1)} aria-label="${L('Plus', 'أكثر')}" ${inactif(valeur >= hi)}>+</button></div>`;
