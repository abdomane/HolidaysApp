/* Les champs « sourate, du verset, au verset ». p : le début de leurs identifiants (« m » dans l'espace parent de la
   tablette, « ps » sur le téléphone des parents). */
import {MAXV} from '../../data/programme.js';
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {int} from '../../core/outils.js';
import {NB, esc, wj} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {$} from '../dom.js';

export const TROP_DE_VERSETS = () =>
  L(`${MAXV} versets au plus par programme.`, `${MAXV} آية كحد أقصى لكل برنامج.`);

/* Un plan créé d'un coup pour plusieurs enfants ne peut pas demander la sourate de chacun. */
export const SANS_SOURATE = () =>
  L('Sa sourate n’est pas encore choisie. Créez son plan à part.', 'لم تُختر سورته بعد. أنشئوا خطته على حدة.');
/* {n, a, b}, les versets dans l'ordre ; trop : plus de 60 versets. */
export function lireSourate(p) {
  const n = int($(`#${p}-s`)?.value, 1, 114, 59),
    c = SCN[n - 1];
  const bornes = [int($(`#${p}-a`)?.value, 1, c, 1), int($(`#${p}-b`)?.value, 1, c, c)];
  const [a, b] = bornes.sort((x, y) => x - y);
  return {n, a, b, trop: b - a + 1 > MAXV};
}
/* Ce que demandent ces versets, à per versets par jour. */
export function compteDesVersets({a, b, trop}, per) {
  if (trop) return TROP_DE_VERSETS();
  const total = b - a + 1,
    jours = Math.ceil(total / per);
  return L(
    `${N(total, 'v')} au programme, environ ${N(jours, 'd')} à ${N(per, 'v')} par jour.`,
    `${N(total, 'v')} في البرنامج، حوالي ${N(jours, 'd')} بمعدل ${N(per, 'v')} يوميًا.`,
  );
}
/* Une autre sourate est choisie : toute la sourate, ou ses 60 premiers versets. */
export function sourateChoisie(p) {
  const c = SCN[int($(`#${p}-s`).value, 1, 114, 59) - 1],
    a = $(`#${p}-a`),
    b = $(`#${p}-b`);
  a.max = c;
  b.max = c;
  a.value = 1;
  b.value = Math.min(c, MAXV);
}
/* La question avant de changer de sourate quand des versets sont notés ou qu'une récitation est validée.
   prenom : déjà choisi ; avant et apres : {n, a, b} ; certificat : la récitation en cours est validée. */
export function feuilleNouvelleSourate({prenom, avant, apres: {n, a, b}, certificat, confirmer}) {
  const who = esc(prenom);
  const neuve = L(
    `Le collier de ${who} repart à zéro pour la sourate ${esc(wj(SFR[n - 1]))}, versets ${a} à ${b}.`,
    `سيبدأ عقد ${who} من الصفر لسورة ${SAR[n - 1]}، الآيات ${a} إلى ${b}.`,
  );
  const ancienne = L(
    `Les versets déjà notés pour ${esc(wj(SFR[avant.n - 1]))} restent dans l’historique`,
    `تبقى الآيات المسجّلة لسورة ${SAR[avant.n - 1]} في السجل`,
  );
  const garde = certificat
    ? L('les étoiles gagnées et le certificat sont gardés.', 'وتُحفظ النجوم المكتسبة والشهادة.')
    : L('les étoiles gagnées sont gardées.', 'وتُحفظ النجوم المكتسبة.');
  const texte = `${neuve} ${ancienne}${L(', ', '، ')}${garde}`;
  return `<h2 id="sht">${L(`Nouvelle sourate${NB}?`, 'سورة جديدة؟')}</h2><p class="lead">${texte}</p>
    <button class="btn" ${confirmer}>${L('Oui, changer de sourate', 'نعم، غيّر السورة')}</button>
    <button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
}
