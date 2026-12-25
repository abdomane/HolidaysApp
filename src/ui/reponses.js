/* Sur la tablette : les réponses d'un parent viennent d'être appliquées. */
import {NB} from '../core/texte.js';
import {L, isoler} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {rwName} from '../regles/taches.js';
import {st} from '../state/store.js';
import {softRender} from '../sync/firebase/synchronisation.js';
import {toast} from './components/fenetres.js';

/* reponses : [{kid, pieces, etoiles, recompense}]. L'enfant affiché apprend ce qu'il a gagné. */
export function annoncerReponses(reponses) {
  softRender();
  const siennes = reponses.filter(r => r.kid === st);
  const gains = [
    ['pieces', 'pc'],
    ['etoiles', 'st'],
  ]
    .map(([cle, nom]) => [siennes.reduce((t, r) => t + r[cle], 0), nom])
    .filter(([n]) => n)
    .map(([n, nom]) => isoler(`+${N(n, nom)}`))
    .join(L(' et ', ' و'));
  const messages = gains ? [L(`Papa ou Maman a validé${NB}: ${gains}`, `أكّد بابا أو ماما: ${gains}`)] : [];
  const cadeaux = siennes.filter(r => r.recompense).map(r => rwName(r.recompense));
  if (cadeaux.length) {
    const noms = cadeaux.join(L(', ', '، '));
    messages.push(
      cadeaux.length > 1
        ? L(`Récompenses accordées${NB}: ${noms}`, `تمّت الموافقة على المكافآت: ${noms}`)
        : L(`Récompense accordée${NB}: ${noms}`, `تمّت الموافقة على المكافأة: ${noms}`),
    );
  }
  if (messages.length) toast(messages.join('. '));
}
