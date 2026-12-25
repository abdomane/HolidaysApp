/* Ce que change une modification d'un plan, calculé sur une copie de l'enfant avec les règles de la tablette :
   étoiles gagnées, pièces d'or, journées complètes, badges et jours de récitation, avant et après. */
import {badges, stars} from './etoiles.js';
import {plan, totals} from './memorisation.js';
import {gagnees} from './pieces.js';
import {contenuPlan, textePlan} from './plans-en-ligne.js';
import {afficher, vues} from './plans.js';

function mesurer(k) {
  const P = plan(k);
  return {
    etoiles: stars(k, P, 0).earned,
    pieces: gagnees(k),
    journees: vues(k).reduce((a, v) => a + totals(v, plan(v)).full, 0),
    badges: badges(k, P)
      .filter(b => b.ok)
      .map(b => b.id),
    recitation: P.rec,
  };
}

/* Les réglages qui recalculent les jours passés. La liste des tâches et l'objectif d'histoires n'en sont pas :
   chaque journée garde les siens. */
function duPasse({s}) {
  const {start, end, types, pcm, mem, rev} = contenuPlan(s);
  return textePlan({start, end, types, pcm, mem, l: rev.l});
}

/* kid : l'enfant, qui n'est pas touché ; pid : le plan modifié ; modifier(copie) change son plan affiché.
   baisse : quelque chose diminue ; recitation : les nouveaux jours de récitation, s'ils changent ;
   passe : les jours passés sont recalculés aussi. */
export function apercu(kid, pid, modifier) {
  const k = structuredClone(kid);
  afficher(k, pid);
  const avant = mesurer(k),
    fige = duPasse(k);
  modifier(k);
  const apres = mesurer(k);
  const perdus = avant.badges.filter(id => !apres.badges.includes(id));
  const baisse = ['etoiles', 'pieces', 'journees'].some(c => apres[c] < avant[c]) || perdus.length > 0;
  const deplacee = String(avant.recitation) !== String(apres.recitation);
  return {
    avant,
    apres,
    perdus,
    baisse,
    recitation: deplacee ? apres.recitation : null,
    passe: duPasse(k) !== fige,
  };
}
