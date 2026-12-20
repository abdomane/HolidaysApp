/* Porte de l’espace parent : code et calcul mental. */
import {L} from '../../i18n/langue.js';
import {store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {closeSheet, openSheet} from './fenetres.js';

export function gate(next, kind = 'parent') {
  const keep = kind === 'parent';
  if (ui.unlocked) {
    next();
    return;
  }
  ui.gate = {next, keep, kind};
  if (!store.pin) {
    mathGate();
    return;
  }
  ui.gate.v = '';
  openSheet(
    `<h2 id="sht">${esc(gateTitle(kind))}</h2><p class="lead">${L('Papa ou Maman, entrez votre code.', 'بابا أو ماما، يُرجى إدخال الرمز.')}</p><div class="dots" id="dots">${'<i></i>'.repeat(4)}</div><div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => (k === '' ? '<span></span>' : `<button data-act="kp" data-k="${k}" aria-label="${k === 'del' ? L('Effacer', 'مسح') : k}">${k === 'del' ? ic('del') : k}</button>`)).join('')}</div><button class="lnk" data-act="forgot">${L(`Code oublié${NB}?`, 'هل نُسي الرمز؟')}</button>`,
    {onClose: gateClosed},
  );
}
const gateTitle = k =>
  k === 'bonne'
    ? L('Valider la bonne action', 'تأكيد العمل الطيب')
    : k === 'recit'
      ? L('Valider la récitation', 'تأكيد التسميع')
      : k === 'reward'
        ? L('Valider la récompense', 'تأكيد المكافأة')
        : k === 'famille'
          ? L('Relier la tablette', 'ربط اللوحة')
          : L('Espace parent', 'ركن الوالدين');
function gateClosed(ok) {
  if (!ok) {
    ui.gate = null;
    if (location.hash.slice(1) !== ui.view) location.hash = ui.view;
  }
}
export function mathGate() {
  const gt = ui.gate;
  if (!gt) return;
  const a = 12 + Math.floor(Math.random() * 18),
    b = 12 + Math.floor(Math.random() * 8);
  gt.ans = a * b;
  openSheet(
    `<h2 id="sht">${esc(gateTitle(gt.kind))}</h2><p class="lead">${L(`Pour les parents${NB}: combien font ${a} × ${b}${NB}?`, `للوالدين: كم يساوي ${a} × ${b}؟`)}</p><form id="mg"><input class="in" id="mg-in" inputmode="numeric" autocomplete="off" aria-label="${L('Résultat du calcul', 'نتيجة العملية')}" data-focus><button class="btn" type="submit">${L('Valider', 'تأكيد')}</button></form><p class="note">${store.pin ? L('Ensuite, vous pourrez changer le code dans Réglages.', 'بعد ذلك يمكن تغيير الرمز في الإعدادات.') : L(`Astuce${NB}: choisissez un code parent dans Réglages, ce sera plus rapide.`, 'نصيحة: رمز للوالدين في الإعدادات أسرع من الحساب.')}</p>`,
    {onClose: gateClosed},
  );
}
export function unlockOk() {
  const gt = ui.gate;
  ui.gate = null;
  if (gt && gt.keep) ui.unlocked = true;
  closeSheet(true);
  if (gt) gt.next();
}
