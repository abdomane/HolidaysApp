/* Les rapports d'erreurs techniques, vus par le parent : la ligne qui l'informe, et le réglage pour s'y opposer. Les
   mêmes sur la tablette et sur son téléphone ; jamais sur un écran de l'enfant. */
import {NB} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {RAPPORTS, rapports} from '../../sync/supabase/signaler.js';
import {$} from '../dom.js';
import {toast} from './fenetres.js';

export const ligneRapports = () =>
  RAPPORTS && rapports.actif()
    ? `<p class="small rapl">${L(
        'Si l’application a un problème, elle envoie un rapport technique, sans rien sur votre enfant. Vous pouvez ' +
          'le refuser dans les réglages.',
        'إذا حدثت مشكلة في التطبيق، فإنه يرسل تقريرًا تقنيًا لا يتضمن أي شيء عن طفلكم. يمكنكم رفض ذلك في الإعدادات.',
      )}</p>`
    : '';

export const carteRapports = () =>
  RAPPORTS
    ? `<section class="card" id="c-rap"><h2>${L('Rapports techniques', 'التقارير التقنية')}</h2>
    <label class="chk"><input type="checkbox" id="rap" ${rapports.actif() ? 'checked' : ''}><span>${L(
      'Envoyer un rapport quand l’application a un problème',
      'إرسال تقرير عند حدوث مشكلة في التطبيق',
    )}</span></label>
    <p class="small">${L(
      `Il contient la date, la version de l’application, l’écran, le type d’erreur et l’endroit du code. Rien d’autre${NB}: ` +
        'ni prénom, ni sourate, ni code. Il est effacé après 30 jours.',
      'يتضمن التاريخ، وإصدار التطبيق، والشاشة، ونوع الخطأ، ومكانه في الشيفرة. لا شيء غير ذلك: لا اسم ولا سورة ولا ' +
        'رمز. يُحذف بعد 30 يومًا.',
    )}</p></section>`
    : '';

/* redessiner : l'écran autour, où la ligne apparaît ou disparaît. */
export function reglerRapports(oui, redessiner) {
  rapports.regler(oui);
  redessiner();
  $('#rap')?.focus({preventScroll: true});
  toast(
    oui
      ? L('Rapports techniques activés', 'تم تفعيل التقارير التقنية')
      : L('Plus aucun rapport ne sera envoyé', 'لن يُرسَل أي تقرير بعد الآن'),
  );
}
