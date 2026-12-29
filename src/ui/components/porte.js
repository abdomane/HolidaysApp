/* Porte de l’espace parent : le code à 4 chiffres, obligatoire. Une tablette sans code demande un dernier calcul, puis
   le choix du code. */
import {L} from '../../i18n/langue.js';
import {aLaMain, saveNow, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {$} from '../dom.js';
import {closeSheet, openSheet, toast} from './fenetres.js';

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
    `<h2 id="sht">${esc(gateTitle(gt.kind))}</h2><p class="lead">${L(`Pour les parents${NB}: combien font ${a} × ${b}${NB}?`, `للوالدين: كم يساوي ${a} × ${b}؟`)}</p><form id="mg"><input class="in" id="mg-in" inputmode="numeric" autocomplete="off" aria-label="${L('Résultat du calcul', 'نتيجة العملية')}" data-focus><button class="btn" type="submit">${L('Valider', 'تأكيد')}</button></form><p class="note">${L('Ensuite, vous choisirez votre code à 4 chiffres.', 'بعد ذلك تختارون رمزكم المكوّن من 4 أرقام.')}</p>`,
    {onClose: gateClosed},
  );
}
/* Masqué par le style et non par le type « password » : le navigateur proposerait de garder le code, donc de le remplir
   à la place de l’enfant. */
export const champCode = (id, nom) => `<label class="lab" for="${id}">${nom}</label>
  <input class="in code4" id="${id}" type="text" inputmode="numeric" dir="ltr" maxlength="4" autocomplete="off">`;
/* Le code saisi deux fois : une faute de frappe fermerait l’espace parent. Rend '' et le dit si rien n’est à garder. */
export function lireNouveauCode(id, encore) {
  const v = $(id).value.trim();
  if (!/^\d{4}$/.test(v)) toast(L('Le code doit avoir 4 chiffres.', 'يجب أن يتكوّن الرمز من 4 أرقام.'));
  else if (v !== $(encore).value.trim())
    toast(L('Les deux codes ne sont pas identiques.', 'الرمزان غير متطابقين.'));
  else return v;
  return '';
}
export function choisirCode() {
  openSheet(
    `<form id="nc"><h2 id="sht">${L('Choisissez le code parent', 'اختاروا رمز الوالدين')}</h2>
    <p class="lead">${L(
      'Il ouvre l’Espace parent. Ne le donnez pas aux enfants.',
      'يفتح هذا الرمز ركن الوالدين. لا تعطوه للأطفال.',
    )}</p>
    ${champCode('nc-1', L('Nouveau code à 4 chiffres', 'رمز جديد من 4 أرقام'))}
    ${champCode('nc-2', L('Le même code, encore une fois', 'الرمز نفسه مرة أخرى'))}
    <button class="btn" type="submit">${L('Enregistrer le code', 'حفظ الرمز')}</button></form>`,
    {onClose: gateClosed},
  );
}
export function garderCode(v) {
  if (!aLaMain()) return false; // une autre fenêtre a pris la main : elle ne connaîtrait pas ce code
  store.pin = v;
  saveNow();
  return true;
}
export function codeChoisi() {
  const v = lireNouveauCode('#nc-1', '#nc-2');
  if (v && ui.gate && garderCode(v)) unlockOk();
}
export function changerCode() {
  const v = lireNouveauCode('#cc-1', '#cc-2');
  if (!v) return;
  if ($('#cc-0').value.trim() !== store.pin) {
    toast(L('L’ancien code est faux.', 'الرمز القديم غير صحيح.'));
    return;
  }
  if (!garderCode(v)) return;
  $('#cc').reset();
  toast(L('Code parent enregistré', 'تم حفظ رمز الوالدين'));
}
export function unlockOk() {
  const gt = ui.gate;
  ui.gate = null;
  if (gt && gt.keep) ui.unlocked = true;
  closeSheet(true);
  if (gt) gt.next();
}
