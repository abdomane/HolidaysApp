/* Porte de l’espace parent : le code à 4 chiffres, obligatoire. Une tablette sans code demande un dernier calcul, puis
   le choix du code. */
import {L} from '../../i18n/langue.js';
import {aLaMain, saveNow, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {codeChange, essaisRestants, essayer, etatCode, resteAttente} from '../../state/code.js';
import {$, $$} from '../dom.js';
import {bump, buzz, render} from '../render.js';
import {closeSheet, openSheet, toast} from './fenetres.js';
import {quiUtilise} from './qui.js';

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
  clavier();
}
export function clavier() {
  const gt = ui.gate;
  if (!gt) return;
  if (resteAttente()) return patienter();
  gt.v = '';
  openSheet(
    `<h2 id="sht">${esc(gateTitle(gt.kind))}</h2><p class="lead">${L('Papa ou Maman, entrez votre code.', 'بابا أو ماما، يُرجى إدخال الرمز.')}</p><div class="dots" id="dots">${'<i></i>'.repeat(4)}</div><p class="note kpn" id="kp-n" role="status"></p><div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => (k === '' ? '<span></span>' : `<button data-act="kp" data-k="${k}" aria-label="${k === 'del' ? L('Effacer', 'مسح') : k}">${k === 'del' ? ic('del') : k}</button>`)).join('')}</div><button class="lnk" data-act="forgot">${L(`Code oublié${NB}?`, 'هل نُسي الرمز؟')}</button>`,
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
/* La fenêtre est fermée sans le bon code : on revient à la page de choix, d'où vient le parent. */
export function gateClosed() {
  const gt = ui.gate;
  ui.gate = null;
  if (gt?.kind === 'parent') quiUtilise();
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
export function toucheCode(k) {
  const gt = ui.gate;
  if (!gt) return;
  gt.v = k === 'del' ? gt.v.slice(0, -1) : (gt.v + k).slice(0, 4);
  $$('#dots i').forEach((i, n) => i.classList.toggle('y', n < gt.v.length));
  if (gt.v.length < 4) return;
  const {dem} = etatCode(),
    r = essayer(gt.v);
  if (r === 'ok') {
    unlockOk();
    if (dem) toast(L('La demande de nouveau code est annulée.', 'أُلغي طلب الرمز الجديد.'));
    return;
  }
  if (r === 'attente') return patienter();
  bump($('#dots'), 'shake');
  buzz(90);
  gt.v = '';
  $('#kp-n').textContent = L(
    `Code faux. Essais restants${NB}: ${essaisRestants()}`,
    `الرمز غير صحيح. المحاولات المتبقية: ${essaisRestants()}`,
  );
  setTimeout(() => $$('#dots i').forEach((i, n) => i.classList.toggle('y', n < gt.v.length)), 350);
}
const compteARebours = ms => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
/* Trop de codes faux : le clavier revient tout seul à la fin de l'attente. */
function patienter() {
  openSheet(
    `<h2 id="sht">${L('Trop de codes faux', 'رموز خاطئة كثيرة')}</h2><p class="lead">${L(
      'Vous pourrez réessayer dans',
      'يمكنكم المحاولة من جديد بعد',
    )}</p><p class="rebours" id="att" role="timer" dir="ltr">${compteARebours(resteAttente())}</p>
    <button class="lnk" data-act="forgot">${L(`Code oublié${NB}?`, 'هل نُسي الرمز؟')}</button>`,
    {onClose: gateClosed},
  );
  const affiche = $('#att');
  const suivre = setInterval(() => {
    if (affiche.isConnected && ui.gate) {
      const reste = resteAttente();
      affiche.textContent = compteARebours(reste);
      if (reste) return;
      clavier();
    }
    clearInterval(suivre);
  }, 500);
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
function garderCode(v, oubli) {
  if (!aLaMain()) return false; // une autre fenêtre a pris la main : elle ne connaîtrait pas ce code
  store.pin = v;
  saveNow();
  codeChange(oubli);
  return true;
}
export function codeChoisi() {
  const v = lireNouveauCode('#nc-1', '#nc-2');
  if (v && ui.gate && garderCode(v, !!ui.gate.oubli)) unlockOk();
}
export function changerCode() {
  const v = lireNouveauCode('#cc-1', '#cc-2');
  if (!v) return;
  const r = essayer($('#cc-0').value.trim());
  if (r !== 'ok') {
    toast(
      r === 'faux'
        ? L('L’ancien code est faux.', 'الرمز القديم غير صحيح.')
        : L('Trop de codes faux. Attendez 5 minutes.', 'رموز خاطئة كثيرة. انتظروا 5 دقائق.'),
    );
    return;
  }
  if (!garderCode(v, false)) return;
  $('#cc').reset();
  render();
  toast(L('Code parent enregistré', 'تم حفظ رمز الوالدين'));
}
export function unlockOk() {
  const gt = ui.gate;
  ui.gate = null;
  if (gt && gt.keep) ui.unlocked = true;
  closeSheet(true);
  if (gt) gt.next();
}
