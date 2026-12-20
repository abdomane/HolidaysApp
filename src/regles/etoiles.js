/* Étoiles et badges : ajoute aux calculs les malus de la famille et les libellés. */
import * as calcul from '../core/etoiles.js';
import {G, L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {malusSum} from './famille.js';

export const stars = (k, P) => calcul.stars(k, P, malusSum(k.gid));

/* identifiant → [titre, description], selon le seuil à atteindre */
const TEXTES = {
  perle1: but => [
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
  recit: but => [
    L('Couronne', 'التاج'),
    L('Réciter ta sourate à Papa ou Maman', G('سمّعي سورتك لبابا أو ماما', 'سمّع سورتك لبابا أو ماما')),
  ],
  fleur1: but => [
    L('Première fleur', 'أول زهرة'),
    L('Faire toutes les missions d’une journée', G('أنجزي كل مهام يوم واحد', 'أنجز كل مهام يوم واحد')),
  ],
  serie3: but => [
    L('Trois de suite', 'ثلاثة متتالية'),
    L('Trois journées fleuries de suite', 'ثلاثة أيام متفتّحة متتالية'),
  ],
  fleur7: but => [L('Bouquet', 'باقة'), L('Sept journées fleuries', 'سبعة أيام متفتّحة')],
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
  lect5: but => [
    L(G('Petite lectrice', 'Petit lecteur'), G('قارئة صغيرة', 'قارئ صغير')),
    L('Lire 5 histoires en arabe', G('اقرئي 5 قصص بالعربية', 'اقرأ 5 قصص بالعربية')),
  ],
  lect15: but => [
    L(G('Grande lectrice', 'Grand lecteur'), G('قارئة كبيرة', 'قارئ كبير')),
    L('Lire 15 histoires en arabe', G('اقرئي 15 قصة بالعربية', 'اقرأ 15 قصة بالعربية')),
  ],
  plume: but => [L('Plume d’or', 'القلم الذهبي'), L('Écrire 10 pages', G('اكتبي 10 صفحات', 'اكتب 10 صفحات'))],
  english: but => [
    'English star',
    L('Pratiquer l’anglais 5 jours', G('تدرّبي على الإنجليزية 5 أيام', 'تدرّب على الإنجليزية 5 أيام')),
  ],
};
const nommer = b => {
  const [n, desc] = TEXTES[b.id](b.goal);
  return {...b, n, desc};
};
export const badges = (k, P) => calcul.badges(k, P).map(nommer);
export const newBadges = (k, P) => calcul.newBadges(k, P).map(nommer);
