/* L'écran « Erreurs techniques » (docs/securite/conception-erreurs.md). Il ne fait que lire la réponse de
   public.suivi_erreurs() : les mêmes erreurs réunies, les plus fréquentes d'abord. */
import {NB, esc} from '../core/texte.js';
import {fmt} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';

/* Les noms d'écran de src/core/erreurs.js. */
const ECRANS = {
  demarrage: () => L('Démarrage', 'بدء التشغيل'),
  missions: () => L('Missions', 'المهام'),
  habitudes: () => L('Habitudes', 'العادات'),
  sourate: () => L('Ma sourate', 'سورتي'),
  jardin: () => L('Jardin', 'الحديقة'),
  resultats: () => L('Résultats', 'النتائج'),
  defis: () => L('Défis', 'التحديات'),
  parent: () => L('Espace parent', 'ركن الوالدين'),
  telephone: () => L('Téléphone du parent', 'هاتف الوالدين'),
};
const ecran = e => (Object.hasOwn(ECRANS, e) ? ECRANS[e]() : `<code dir="ltr">${esc(e)}</code>`);
const code = t => `<code dir="ltr">${esc(t)}</code>`;
const jour = d => fmt(d, {day: 'numeric', month: 'long'});

const carte = e => `<article class="erreur">
  <h2>${e.type === 'autre' ? L('Autre', 'نوع آخر') : code(e.type)}</h2>
  <p><b>${L(`${Number(e.nombre)} fois`, `عدد المرات: ${Number(e.nombre)}`)}</b><br>
    ${L(`Du ${jour(e.premier)} au ${jour(e.dernier)}`, `من ${jour(e.premier)} إلى ${jour(e.dernier)}`)}</p>
  <p>${L(`Écran${NB}: `, 'الشاشة: ')}${e.ecrans.map(ecran).join(L(', ', '، '))}</p>
  <p>${L(`Version${NB}: `, 'الإصدار: ')}${code(e.version)}<br>
    ${L(`Endroit du code${NB}: `, 'المكان في الشيفرة: ')}${
      e.endroit === 'inconnu' ? L('inconnu', 'غير معروف') : code(e.endroit)
    }</p></article>`;

const alertes = s =>
  [
    s.plein &&
      L(
        'Plafond atteint au moins un jour : 2000 rapports. Les suivants ont été refusés, les nombres sont donc trop bas.',
        'بلغ أحد الأيام الحد الأقصى: 2000 تقرير. رُفضت التقارير التالية، فالأعداد أقل من الواقع.',
      ),
    !s.menage &&
      L(
        'Des rapports ont plus de 30 jours : le ménage de la nuit ne passe plus.',
        'بعض التقارير أقدم من 30 يومًا: لم يعد التنظيف الليلي يعمل.',
      ),
  ].filter(Boolean);

export function ecranErreurs(s) {
  const dites = alertes(s);
  return `${dites.length ? `<div class="alerte">${dites.map(a => `<p>⚠ ${a}</p>`).join('')}</div>` : ''}
    ${
      s.erreurs.length
        ? `<p>${L(
            'Les plus fréquentes d’abord, sur 30 jours. Un appareil compte une fois par jour pour la même erreur. Pour ' +
              'réparer, donne à Claude la version et l’endroit du code.',
            'الأكثر تكرارًا أولًا، خلال 30 يومًا. يُحسب كل جهاز مرة واحدة في اليوم للخطأ نفسه. للإصلاح، أعطِ كلود الإصدار ' +
              'والمكان في الشيفرة.',
          )}</p>${s.erreurs.map(carte).join('')}`
        : `<p class="info">✔ ${L('Aucune erreur depuis 30 jours.', 'لا أخطاء منذ 30 يومًا.')}</p>`
    }
    <button type="button" data-act="retour">${L('Retour aux décors', 'العودة إلى الزينة')}</button>`;
}
