/* Étoiles et badges : ajoute aux calculs les malus de la famille et les libellés. */
import * as calcul from '../core/etoiles.js';
import {G, L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {malusRetire} from './famille.js';

export const stars = (k, P) => calcul.stars(k, P, malusRetire(k.gid));
export const detail = calcul.detailEtoiles;

/* identifiant → [titre, description], selon le seuil à atteindre */
const TEXTES = {
  perle1: () => [
    L('Première perle', 'أول لؤلؤة'),
    G(L('Apprendre ton premier verset', 'احفظي أول آية'), L('Apprendre ton premier verset', 'احفظ أول آية')),
  ],
  perle12: but => [
    L('Mi-chemin', 'نصف الطريق'),
    L(`Apprendre ${N(but, 'v')}`, G(`احفظي ${N(but, 'v', 1)}`, `احفظ ${N(but, 'v', 1)}`)),
  ],
  perle24: but => [
    L('Toutes les perles', 'كل اللآلئ'),
    L(`Apprendre les ${but} versets`, G(`احفظي كل الآيات (${but})`, `احفظ كل الآيات (${but})`)),
  ],
  recit: () => [
    L('Couronne', 'التاج'),
    L('Réciter ta sourate à Papa ou Maman', G('سمّعي سورتك لبابا أو ماما', 'سمّع سورتك لبابا أو ماما')),
  ],
  fleur1: () => [
    L('Première fleur', 'أول زهرة'),
    L('Faire toutes les missions d’une journée', G('أنجزي كل مهام يوم واحد', 'أنجز كل مهام يوم واحد')),
  ],
  serie3: () => [
    L('Trois de suite', 'ثلاثة متتالية'),
    L('Trois journées fleuries de suite', 'ثلاثة أيام متفتّحة متتالية'),
  ],
  fleur7: () => [L('Bouquet', 'باقة'), L('Sept journées fleuries', 'سبعة أيام متفتّحة')],
  juz10: but => [
    L(G('Exploratrice', 'Explorateur'), G('مستكشفة', 'مستكشف')),
    L(`Réviser ${N(but, 's')}`, G(`راجعي ${N(but, 's', 1)}`, `راجع ${N(but, 's', 1)}`)),
  ],
  juz37: but => [
    L('Révision complète', 'مراجعة كاملة'),
    L(
      `Réviser les ${but} sourates de la liste`,
      G(`راجعي كل سور القائمة (${but})`, `راجع كل سور القائمة (${but})`),
    ),
  ],
  lect5: () => [
    L(G('Petite lectrice', 'Petit lecteur'), G('قارئة صغيرة', 'قارئ صغير')),
    L('Lire 5 histoires en arabe', G('اقرئي 5 قصص بالعربية', 'اقرأ 5 قصص بالعربية')),
  ],
  lect15: () => [
    L(G('Grande lectrice', 'Grand lecteur'), G('قارئة كبيرة', 'قارئ كبير')),
    L('Lire 15 histoires en arabe', G('اقرئي 15 قصة بالعربية', 'اقرأ 15 قصة بالعربية')),
  ],
  plume: () => [L('Plume d’or', 'القلم الذهبي'), L('Écrire 10 pages', G('اكتبي 10 صفحات', 'اكتب 10 صفحات'))],
  english: () => [
    'English star',
    L('Pratiquer l’anglais 5 jours', G('تدرّبي على الإنجليزية 5 أيام', 'تدرّب على الإنجليزية 5 أيام')),
  ],
};
/* Badges cumulés sur tous les plans : le seuil est dans l'identifiant. */
const NOM_LANGUE = {
  en: ['l’anglais', 'الإنجليزية'],
  fr: ['le français', 'الفرنسية'],
  ar: ['l’arabe', 'العربية'],
};
function textesCumules(b) {
  const g = b.goal,
    h = g / 60;
  if (b.id.startsWith('mem'))
    return [
      N(g, 's'),
      L(`Réciter ${N(g, 's')} entières`, G(`سمّعي ${N(g, 's', 1)} كاملة`, `سمّع ${N(g, 's', 1)} كاملة`)),
    ];
  if (b.id.startsWith('rev'))
    return [
      L(`${N(g, 's')} révisées`, `${N(g, 's')} مراجَعة`),
      L(`Réviser ${N(g, 's')} différentes`, G(`راجعي ${N(g, 's', 1)} مختلفة`, `راجع ${N(g, 's', 1)} مختلفة`)),
    ];
  const [fr, ar] = NOM_LANGUE[b.id.slice(0, 2)];
  return [
    N(h, 'hr'),
    L(`Passer ${N(h, 'hr')} sur ${fr}`, G(`اقضي ${N(h, 'hr', 1)} في ${ar}`, `اقض ${N(h, 'hr', 1)} في ${ar}`)),
  ];
}
const nommer = b => {
  const [n, desc] = TEXTES[b.id] ? TEXTES[b.id](b.goal) : textesCumules(b);
  return {...b, n, desc};
};
export const badges = (k, P) => calcul.badges(k, P).map(nommer);
export const newBadges = (k, P) => calcul.newBadges(k, P).map(nommer);
