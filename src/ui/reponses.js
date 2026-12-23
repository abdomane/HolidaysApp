/* Sur la tablette : les réponses d'un parent viennent d'être appliquées. */
import {NB} from '../core/texte.js';
import {L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {st} from '../state/store.js';
import {softRender} from '../sync/firebase/synchronisation.js';
import {toast} from './components/fenetres.js';

/* reponses : [{kid, pieces}]. L'enfant affiché apprend ce qu'il a gagné. */
export function annoncerReponses(reponses) {
  softRender();
  const gain = reponses.filter(r => r.kid === st).reduce((t, r) => t + r.pieces, 0);
  if (gain) toast(L(`Papa ou Maman a validé${NB}: +${N(gain, 'pc')}`, `أكّد بابا أو ماما: +${N(gain, 'pc')}`));
}
