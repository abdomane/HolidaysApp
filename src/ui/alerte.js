/* Bandeau d’alerte : enregistrement impossible ou données illisibles. */
import {L} from '../i18n/langue.js';
import {NB} from '../core/texte.js';
import {$} from './dom.js';
import {LS, badData, readOnly, saveFailed} from '../state/store.js';

export function showAlert() {
  const box = $('#alerte');
  const failed = saveFailed || readOnly || !LS;
  box.hidden = !failed && !badData;
  if (failed) {
    box.textContent = L(
      'L’enregistrement ne marche pas sur cette tablette. Préviens Papa ou Maman.',
      'الحفظ لا يعمل على هذه اللوحة. أخبر بابا أو ماما.',
    );
  } else if (badData) {
    box.innerHTML = `<span>${L(
      'Les anciennes données n’ont pas pu être lues, mais elles sont gardées. Après avoir ajouté un enfant, ' +
        `copiez-les dans l’espace parent, rubrique «${NB}Réglages et sauvegarde${NB}».`,
      'تعذّرت قراءة البيانات القديمة، لكنها محفوظة. بعد إضافة طفل، انسخوها من ركن الوالدين، ' +
        'قسم «الإعدادات والنسخ الاحتياطي».',
    )}</span><button type="button" data-act="alert-ok">${L('Compris', 'فهمت')}</button>`;
  }
}
