/* Le choix du coefficient des malus : le même dans l'espace parent de la tablette et sur le téléphone des parents. */
import {COEFS_MALUS} from '../../data/programme.js';
import {L} from '../../i18n/langue.js';

/* nom : le nom du groupe, et son identifiant ; valeur : le coefficient actuel ; detail : ce qu'il donne. */
export function choixCoefficient({nom, valeur, detail = '', fige = ''}) {
  const noms = [
    L('Aucune (0)', 'لا شيء (0)'),
    L('La moitié (0,5)', 'النصف (0,5)'),
    L('Tout (1)', 'الكل (1)'),
  ];
  const coche = c => (c === valeur ? 'checked' : '');
  const option = (c, i) =>
    `<label><input type="radio" name="${nom}" value="${c}" ${coche(c)} ${fige}><span>${noms[i]}</span></label>`;
  const titre = L('Coefficient des malus : étoiles retirées', 'معامل الخصومات: النجوم المخصومة');
  return `<p class="lab" id="${nom}-l">${titre}</p>
    <div class="seg2 trois" id="${nom}" role="radiogroup" aria-labelledby="${nom}-l">${COEFS_MALUS.map(option).join('')}</div>
    ${detail}<p class="small">${L(
      'Ce coefficient vaut pour tous vos enfants et s’applique à tous les malus enregistrés, anciens compris. Les malus restent notés. À 0, vos enfants ne les voient pas.',
      'هذا المعامل يخصّ كل أطفالكم، ويُطبَّق على كل الخصومات المسجَّلة، القديمة منها أيضًا. تبقى الخصومات مسجَّلة. وعند 0 لا يراها أطفالكم.',
    )}</p>`;
}
