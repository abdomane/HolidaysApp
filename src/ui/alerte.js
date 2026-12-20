/* Bandeau d’alerte : enregistrement impossible ou données illisibles. */
import {L} from '../i18n/langue.js';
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
      'Les anciennes données n’ont pas pu être lues. Elles sont gardées : ' +
        'Espace parent, puis Sauvegarde.',
      'تعذّرت قراءة البيانات القديمة. إنها محفوظة: فضاء الوالدين، ثم النسخ ' + 'الاحتياطي.',
    )}</span><button type="button" data-act="alert-ok">${L('Compris', 'فهمت')}</button>`;
  }
}
