/* Sur la tablette : les réponses d'un parent viennent d'être appliquées. */
import {NB} from '../core/texte.js';
import {L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {st} from '../state/store.js';
import {softRender} from '../sync/firebase/synchronisation.js';
import {toast} from './components/fenetres.js';

/* reponses : [{kid, pieces, etoiles}]. L'enfant affiché apprend ce qu'il a gagné. */
export function annoncerReponses(reponses) {
  softRender();
  const siennes = reponses.filter(r => r.kid === st);
  const gains = [
    ['pieces', 'pc'],
    ['etoiles', 'st'],
  ]
    .map(([cle, nom]) => [siennes.reduce((t, r) => t + r[cle], 0), nom])
    .filter(([n]) => n)
    .map(([n, nom]) => `+${N(n, nom)}`)
    .join(L(' et ', ' و'));
  if (gains) toast(L(`Papa ou Maman a validé${NB}: ${gains}`, `أكّد بابا أو ماما: ${gains}`));
}
