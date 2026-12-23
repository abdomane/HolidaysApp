/* Un appareil d'enfant devient le téléphone d'un parent. Un compte parent ne s'ouvre jamais à côté de profils
   d'enfants : ils sont donc effacés, après un avertissement et la sauvegarde. */
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {kidName} from '../../state/enfant.js';
import {store} from '../../state/store.js';
import {openSheet} from '../components/fenetres.js';
import {isFramed} from '../plateforme.js';

export const boutonModeParent =
  () => `<h3 class="h3">${L(`Cet appareil est à vous${NB}?`, 'هل هذا الجهاز لكم؟')}</h3>
  <p class="small">${L(
    'Si aucun enfant ne s’en sert, il peut devenir votre téléphone de suivi.',
    'إذا لم يكن أي طفل يستعمله، يمكن أن يصبح هاتفكم للمتابعة.',
  )}</p>
  <button class="btn2" data-act="md-parent">${L('Passer en mode parent', 'التحويل إلى وضع الوالدين')}</button>`;

export function ouvrirModeParent() {
  const noms = store.kids.map(kidName).join(L(', ', '، '));
  const attention = L(
    `Attention${NB}: vous allez perdre tous les profils d’enfants de cet appareil (${noms}), avec leurs missions, ` +
      'leurs étoiles, leurs pièces d’or et leurs récompenses.',
    `تنبيه: ستفقدون كل ملفات الأطفال على هذا الجهاز (${noms})، مع مهامهم ونجومهم وعملاتهم الذهبية ومكافآتهم.`,
  );
  const partages = L(
    'Ils disparaîtront aussi des autres tablettes de la famille connectée.',
    'وسيختفون أيضًا من لوحات العائلة المتصلة الأخرى.',
  );
  const garder = L(
    'Pensez à la sauvegarde avant. Gardez-la ailleurs, par exemple dans un message à vous-même : elle permet de ' +
      'retrouver les profils, sur cet appareil ou sur un autre.',
    'احفظوا نسخة احتياطية قبل ذلك. احتفظوا بها في مكان آخر، مثلًا في رسالة إلى أنفسكم: بها يمكن استرجاع الملفات، ' +
      'على هذا الجهاز أو على غيره.',
  );
  const telecharger = L('Télécharger la sauvegarde', 'تنزيل النسخة الاحتياطية');
  const coche = L(
    'J’ai gardé la sauvegarde ailleurs, ou je n’en ai pas besoin.',
    'احتفظتُ بالنسخة الاحتياطية في مكان آخر، أو لا أحتاج إليها.',
  );
  openSheet(`<h2 id="sht">${L(`Passer en mode parent${NB}?`, 'التحويل إلى وضع الوالدين؟')}</h2>
    <p class="warn">${esc(attention)}${store.sync ? ` ${partages}` : ''}</p>
    <p class="lead">${garder}</p>
    <button class="btn2 main" data-act="bk-copy">${L('Copier la sauvegarde', 'حفظ نسخة احتياطية')}</button>
    ${isFramed() ? '' : `<button class="btn2" data-act="bk-dl">${telecharger}</button>`}
    <label class="chk"><input type="checkbox" id="md-coche"><span>${coche}</span></label>
    <button class="btn danger" data-act="md-parent-ok">${L(
      'Effacer et passer en mode parent',
      'المسح والتحويل إلى وضع الوالدين',
    )}</button>
    <button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`);
}
