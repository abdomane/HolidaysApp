/* Fenêtres, confirmation, message bref et copie. */
import {L} from '../../i18n/langue.js';
import {$, focusKey} from '../dom.js';
import {esc} from '../../core/texte.js';
import {safely, safelyAsync} from '../../core/outils.js';
import {ui} from '../../state/interface.js';

export const confirmSheet = (title, text, act, id, label, danger) =>
  openSheet(
    `<h2 id="sht">${title}</h2><p class="lead">${text}</p><button class="btn${danger ? ' danger' : ''}" data-act="${act}" data-id="${esc(id)}">${label}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
  );
/* Ce qui est derrière une fenêtre n'est ni lu ni atteint au clavier. La bannière d'essai et le bandeau de mise à jour,
   affichés par-dessus, ne sont pas concernés. */
export const derriere = inerte => {
  for (const el of [$('.saut'), $('main'), $('.tabs')]) el.inert = inerte;
};
/* Une fenêtre du premier lancement (verrouillée) couvre tout l'écran et rend la page inerte : l'alerte passe dedans. */
const placerAlerte = dedans => $(dedans ? '.sh' : '.haut').prepend($('#alerte'));
/* Rend le curseur au bouton d'où la fenêtre a été ouverte, ou à celui qui l'a remplacé en se redessinant. */
let rendreLeCurseur;
function retenirLeCurseur() {
  const el = document.activeElement,
    cle = el && focusKey(el);
  rendreLeCurseur = () => safely(() => (el.isConnected ? el : cle && $(cle))?.focus({preventScroll: true}));
}
export function openSheet(html, opts = {}) {
  const sh = $('#sheet');
  if (sh.hidden) retenirLeCurseur(); // d'une fenêtre à la suivante, le départ reste le même
  $('#shc').innerHTML = html;
  $('#shx').hidden = !!(opts.lock || opts.sansCroix);
  sh.hidden = false;
  sh.classList.toggle('choix', !!opts.choix);
  /* une page entière : la bannière d'essai reste au-dessus */
  sh.style.top = opts.choix ? `${$('#essai').offsetHeight}px` : '';
  placerAlerte(opts.lock);
  derriere(true);
  ui.sheet = opts;
  document.body.style.overflow = 'hidden';
  $('.sh').scrollTop = 0;
  setTimeout(() => {
    if ($('#shc').contains(document.activeElement)) return; // on écrit déjà : ne pas déplacer le curseur
    const f = sh.querySelector('[data-focus]') || sh.querySelector('#shc button, #shc input');
    if (f) safely(() => f.focus({preventScroll: true}));
  }, 80);
}
export function closeSheet(ok) {
  const sh = $('#sheet');
  if (sh.hidden) return;
  sh.hidden = true;
  document.body.style.overflow = '';
  placerAlerte(false);
  derriere(false);
  rendreLeCurseur();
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
  if (await safelyAsync(async () => (await navigator.clipboard.writeText(text)) ?? true, false)) return true;
  return safely(() => {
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
  }, false);
}
export function showText(title, text) {
  openSheet(
    `<h2 id="sht">${esc(title)}</h2><p class="lead">${L('Sélectionnez le texte puis copiez-le.', 'حدّد النص ثم انسخه.')}</p><textarea class="in ta" rows="10" readonly dir="auto">${esc(text)}</textarea>`,
  );
}
