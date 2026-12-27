/* L'ancienne adresse (GitHub Pages) : elle reste ouverte le temps d'emporter les données vers la nouvelle. */
import {NB} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {NOUVELLE_ADRESSE, ancienneAdresse} from '../../sync/supabase/projets.js';

export const DEMENAGE = ancienneAdresse(location.hostname, __PROJET__);
const lien = `<a href="${NOUVELLE_ADRESSE}" target="_blank" rel="noopener" dir="ltr">zahrati.app</a>`;

/* Sans profil d'enfant, rien à emporter : la visite continue à la nouvelle adresse (liens reçus par e-mail compris). */
export const partir = () => location.replace(NOUVELLE_ADRESSE + location.hash);

export const carteDemenagement = () =>
  DEMENAGE
    ? `<div class="card" id="c-dem"><h2>${L('L’application a déménagé', 'انتقل التطبيق إلى عنوان جديد')}</h2>
    <p>${L(
      `Sa nouvelle adresse est ${lien}. Les données de vos enfants n’y vont pas toutes seules${NB}: emportez-les.`,
      `عنوانه الجديد هو ${lien}. بيانات أطفالكم لا تنتقل إليه تلقائيًا، فانقلوها معكم.`,
    )}</p>
    <ol class="steps">
      <li>${L('Copiez la sauvegarde avec le bouton ci-dessous.', 'انسخوا النسخة الاحتياطية بالزر أدناه.')}</li>
      <li>${L(
        `Sur cette tablette, ouvrez ${lien} et créez un profil avec n’importe quel prénom.`,
        `على هذه اللوحة، افتحوا ${lien} وأنشئوا ملفًا بأي اسم.`,
      )}</li>
      <li>${L(
        `Là-bas, dans l’espace parent, rubrique «${NB}Réglages et sauvegarde${NB}», collez le texte puis appuyez sur «${NB}Restaurer${NB}».`,
        'هناك، في ركن الوالدين، قسم «الإعدادات والنسخ الاحتياطي»، ألصقوا النص ثم اضغطوا على «استرجاع».',
      )}</li>
      <li>${L(
        'Vérifiez les étoiles et les pièces, puis choisissez de nouveau un code parent. Si la tablette était reliée, reliez-la avec un nouveau code.',
        'تحقّقوا من النجوم والعملات، ثم اختاروا رمز الوالدين من جديد. وإن كانت اللوحة مرتبطة، فاربطوها برمز جديد.',
      )}</li>
      <li>${L(
        'Quand tout est bon, installez la nouvelle application et n’utilisez plus celle-ci.',
        'عندما يكون كل شيء صحيحًا، ثبّتوا التطبيق الجديد ولا تستعملوا هذا بعد ذلك.',
      )}</li>
    </ol>
    <button class="btn2 main" data-act="bk-copy">${L('Copier la sauvegarde', 'حفظ نسخة احتياطية')}</button></div>`
    : '';
