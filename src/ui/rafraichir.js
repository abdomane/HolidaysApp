/* Redessiner sans couper une saisie, et montrer à l'enfant ce qu'un échange vient d'apporter. */
import {NB} from '../core/texte.js';
import {L, isoler} from '../i18n/langue.js';
import {malName, mv} from '../regles/famille.js';
import {ui} from '../state/interface.js';
import {store} from '../state/store.js';
import {celebrate} from './components/fetes.js';
import {toast} from './components/fenetres.js';
import {$, isTyping} from './dom.js';
import {render} from './render.js';

export function softRender() {
  if (isTyping()) ui.later = true;
  else render();
}
export function afterFam() {
  if (ui.newPrize && $('#sheet').hidden) {
    const df = store.fam.defis[ui.newPrize];
    ui.newPrize = null;
    if (df) setTimeout(() => celebrate({prize: df}), 300);
  }
}
/* L'annonce à l'enfant. À 0,5, le nombre d'étoiles d'un seul malus ne dirait pas ce qui est retiré. */
function nouveauMalus(e) {
  const nom = L(`Nouveau malus${NB}: ${malName(e)}`, `خصم جديد: ${malName(e)}`);
  return store.mco.c === 1 ? `${nom} (${isoler(`−${mv(e)}`)})` : nom;
}
export function apresEchange({change, malus}) {
  if (change || ui.view === 'parent' || ui.view === 'defis') softRender();
  if (malus && store.mco.c) toast(nouveauMalus(malus));
  afterFam();
}
