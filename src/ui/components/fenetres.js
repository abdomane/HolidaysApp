/* Fenêtres, confirmation, message bref et copie. */
import {L} from '../../i18n/langue.js';
import {$} from '../dom.js';
import {esc} from '../../core/texte.js';
import {ui} from '../../state/interface.js';

export const confirmSheet = (title, text, act, id, label, danger) =>
  openSheet(
    `<h2 id="sht">${title}</h2><p class="lead">${text}</p><button class="btn${danger ? ' danger' : ''}" data-act="${act}" data-id="${esc(id)}">${label}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
  );
export function openSheet(html, opts = {}) {
  const sh = $('#sheet');
  $('#shc').innerHTML = html;
  $('#shx').hidden = !!opts.lock;
  sh.hidden = false;
  ui.sheet = opts;
  document.body.style.overflow = 'hidden';
  $('.sh').scrollTop = 0;
  setTimeout(() => {
    const f = sh.querySelector('[data-focus]') || sh.querySelector('#shc button, #shc input');
    if (f)
      try {
        f.focus({preventScroll: true});
      } catch (e) {}
  }, 80);
}
export function closeSheet(ok) {
  const sh = $('#sheet');
  if (sh.hidden) return;
  sh.hidden = true;
  document.body.style.overflow = '';
  const o = ui.sheet;
  ui.sheet = null;
  if (o && o.onClose) o.onClose(!!ok);
}
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) {
    return false;
  }
}
export function showText(title, text) {
  openSheet(
    `<h2 id="sht">${esc(title)}</h2><p class="lead">${L('Sélectionnez le texte puis copiez-le.', 'حدّد النص ثم انسخه.')}</p><textarea class="in ta" rows="10" readonly dir="auto">${esc(text)}</textarea>`,
  );
}
