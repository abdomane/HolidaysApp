import {AR, L} from './langue.js';

export const pl = (n, a, b) => (n > 1 ? b : a);
/* nom : [fr singulier, fr pluriel, ar 1, ar 2, ar 2 après verbe ou préposition, ar 3 à 10, ar 11 et plus] */
const NOUN = {
  v: ['verset', 'versets', 'آية واحدة', 'آيتان', 'آيتين', 'آيات', 'آية'],
  s: ['sourate', 'sourates', 'سورة واحدة', 'سورتان', 'سورتين', 'سور', 'سورة'],
  st: ['étoile', 'étoiles', 'نجمة واحدة', 'نجمتان', 'نجمتين', 'نجوم', 'نجمة'],
  m: ['mission', 'missions', 'مهمة واحدة', 'مهمتان', 'مهمتين', 'مهام', 'مهمة'],
  h: ['histoire', 'histoires', 'قصة واحدة', 'قصتان', 'قصتين', 'قصص', 'قصة'],
  p: ['page', 'pages', 'صفحة واحدة', 'صفحتان', 'صفحتين', 'صفحات', 'صفحة'],
  d: ['jour', 'jours', 'يوم واحد', 'يومان', 'يومين', 'أيام', 'يومًا'],
  mn: ['minute', 'minutes', 'دقيقة واحدة', 'دقيقتان', 'دقيقتين', 'دقائق', 'دقيقة'],
  fa: ['famille', 'familles', 'عائلة واحدة', 'عائلتان', 'عائلتين', 'عائلات', 'عائلة'],
  k: ['enfant', 'enfants', 'طفل واحد', 'طفلان', 'طفلين', 'أطفال', 'طفلًا'],
  hr: ['heure', 'heures', 'ساعة واحدة', 'ساعتان', 'ساعتين', 'ساعات', 'ساعة'],
  pc: [
    'pièce d’or',
    'pièces d’or',
    'عملة ذهبية واحدة',
    'عملتان ذهبيتان',
    'عملتين ذهبيتين',
    'عملات ذهبية',
    'عملة ذهبية',
  ],
  f: ['fleur', 'fleurs', 'زهرة واحدة', 'زهرتان', 'زهرتين', 'زهرات', 'زهرة'],
};
export const N = (n, k, obl) => {
  const w = NOUN[k];
  if (!AR()) return `${n} ${n > 1 ? w[1] : w[0]}`;
  if (n === 1) return w[2];
  if (n === 2) return obl ? w[4] : w[3];
  if (n >= 3 && n <= 10) return `${n} ${w[5]}`;
  return `${n} ${n === 0 && k === 'd' ? 'يوم' : w[6]}`;
};
/* La valeur d'une habitude, qui peut ne rien rapporter. */
export const enPieces = n => (n ? N(n, 'pc') : L('sans pièce', 'بدون عملات'));
