/* Les pages pour le plaisir de la fiche à imprimer : un coloriage par semaine, et un diplôme à la fin. */
import {esc} from '../../core/texte.js';
import {dLow, dWeek, fmt} from '../../i18n/dates.js';
import {G, L} from '../../i18n/langue.js';
import {st} from '../../state/store.js';
import {kidName} from '../../state/enfant.js';
import {coloriage} from '../components/coloriages.js';
import {ill} from '../components/illustrations.js';

const rond = ({d}) => `<li><b>${esc(fmt(d, {day: 'numeric'}))}</b>${esc(dWeek(d))}</li>`;

export function pageColoriage(jours, i) {
  const chemin = L(
    'Ta journée est finie ? Colorie son rond, et avance jusqu’au trophée !',
    G('هل انتهى يومك؟ لوّني دائرته وتقدّمي نحو الكأس!', 'هل انتهى يومك؟ لوّن دائرته وتقدّم نحو الكأس!'),
  );
  return `<article class="fp fjeu"><h2>${L('Mon coloriage de la semaine', 'تلوين الأسبوع')}</h2>
    ${coloriage(i)}
    <p class="fnote">${chemin}</p>
    <div class="fchemin"><ol>${jours.map(rond).join('')}</ol>${ill('trophy')}</div></article>`;
}

export function diplome(fin) {
  const nom = esc(kidName(st));
  const bravo = L(`Bravo ${nom} !`, G(`أحسنتِ يا ${nom}!`, `أحسنتَ يا ${nom}!`));
  const texte = L(
    `Tu as suivi ton programme jusqu’au ${esc(dLow(fin))}. Tu peux être ${G('fière', 'fier')} de toi !`,
    G(
      `لقد تابعتِ برنامجك حتى يوم ${esc(dLow(fin))}. يحقّ لكِ أن تفخري بنفسك!`,
      `لقد تابعتَ برنامجك حتى يوم ${esc(dLow(fin))}. يحقّ لك أن تفخر بنفسك!`,
    ),
  );
  const images = noms => `<div class="ffrise" aria-hidden="true">${noms.map(n => ill(n)).join('')}</div>`;
  return `<article class="fp fdiplome">${images(['flower', 'star', 'rocket', 'star', 'flower'])}
    <h2>${L('Diplôme', 'شهادة تقدير')}</h2>${ill('owl', 'fgrand')}
    <h3>${bravo}</h3><p>${texte}</p>
    <dl><div><dt>${L('Date', 'التاريخ')}</dt></div><div><dt>${L('Signature de Papa ou Maman', 'توقيع بابا أو ماما')}</dt></div></dl>
    ${images(['sprout', 'gift', 'trophy', 'cake', 'tree'])}</article>`;
}
