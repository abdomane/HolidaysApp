/* L'espace parent se ferme seul : après une minute hors de l'application (ou écran éteint), et après cinq minutes sans
   toucher l'écran. La fenêtre du code aussi : « code oublié » vérifié n'attend pas un enfant. */
import {$} from './dom.js';
import {ui} from '../state/interface.js';
import {closeSheet} from './components/fenetres.js';
import {rendreLaTablette} from './components/qui.js';
import {fermerFiche} from './views/fiche.js';

const HORS = 60000,
  SANS_TOUCHER = 5 * 60000;
let depart = null,
  minuteur = 0;

function fermer() {
  if (!ui.unlocked && !ui.gate) return;
  const chezLeParent = ui.view === 'parent' || ui.gate?.kind === 'parent';
  ui.unlocked = false;
  ui.gate = null;
  fermerFiche();
  if (!$('#sheet').hidden) closeSheet(false);
  if (chezLeParent) rendreLaTablette();
}
function toucher() {
  clearTimeout(minuteur);
  minuteur = setTimeout(fermer, SANS_TOUCHER);
}
export function partir() {
  depart = {heure: Date.now(), duree: performance.now()};
}
export function revenir() {
  if (!depart) return;
  const heure = Date.now() - depart.heure,
    duree = performance.now() - depart.duree;
  depart = null;
  /* la durée ne compte pas toujours la veille de la tablette ; l'heure peut avoir été reculée */
  if (heure >= HORS || heure < 0 || duree >= HORS) fermer();
}
export function suivreLesGestes() {
  for (const geste of ['pointerdown', 'pointerup', 'wheel', 'keydown', 'input'])
    document.addEventListener(geste, toucher, {capture: true, passive: true});
}
