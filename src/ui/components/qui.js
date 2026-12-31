/* La bascule entre l'enfant et le parent : le rond du haut, et la page « Qui utilise la tablette ? », où se choisit
   aussi la langue. */
import {L} from '../../i18n/langue.js';
import {NB, esc} from '../../core/texte.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {st, store} from '../../state/store.js';
import {$} from '../dom.js';
import {ic} from '../icones.js';
import {setLang, show} from '../render.js';
import {LANGUES} from './drapeaux.js';
import {openSheet} from './fenetres.js';
import {ill} from './illustrations.js';

/* La barre du haut : le rond chez l'enfant, « Rendre la tablette aux enfants » chez le parent. */
export function majBarre() {
  const parent = ui.view === 'parent',
    rond = $('#havb');
  $('#barre').dataset.vue = ui.view;
  for (const id of ['#ptit', '#plg', '#rendre']) $(id).hidden = !parent;
  rond.hidden = parent;
  /* l'espace parent a ses couleurs à lui, sans la barre ni les décors de l'enfant */
  if (parent) {
    document.documentElement.dataset.espace = 'parent';
    $('meta[name="theme-color"]')?.setAttribute('content', '#ffffff');
  } else delete document.documentElement.dataset.espace;
  rond.querySelector('.av').textContent = initial(st);
  rond.querySelector('b').textContent = kidName(st);
  rond.setAttribute(
    'aria-label',
    L(`${kidName(st)}${NB}: changer de personne`, `${kidName(st)}: تغيير المستخدم`),
  );
}
const carte = (k, rond) => {
  const ici = rond && k.id === st.id;
  return `<button class="kid${ici ? ' on' : ''}" data-act="kid" data-id="${esc(k.id)}"${ici ? ' aria-current="true"' : ''}
    style="--km:${kidColor(k)}"><span class="av" aria-hidden="true">${esc(initial(k))}</span>
    <span class="qnom" dir="auto">${esc(kidName(k))}</span></button>`;
};
const langues = () =>
  `<div class="qlg" role="group" aria-label="${L('Langue de l’application', 'لغة التطبيق')}">${LANGUES.map(
    ([code, nom, drapeau]) =>
      `<button data-act="qlang" data-v="${code}" lang="${code}" aria-pressed="${code === store.lang}">${drapeau}${nom}</button>`,
  ).join('')}</div>`;
/* Ouverte par le rond, elle se ferme et l'enfant retrouve son écran ; sinon (démarrage, tablette rendue), il choisit. */
export function quiUtilise(rond = false) {
  openSheet(
    `<div class="qui${store.kids.length > 4 ? ' serre' : ''}"><div class="qh" aria-hidden="true">${ill('owl')}</div>
    <h2 id="sht" tabindex="-1" data-focus>${L(`Qui utilise la tablette${NB}?`, 'من يستعمل اللوحة؟')}</h2>
    <div class="kids">${store.kids.map(k => carte(k, rond)).join('')}</div>
    <button class="qpar" data-act="parent"><i aria-hidden="true">${ic('lock')}</i>
      <span><b>${L('Parent', 'أحد الوالدين')}</b> <small>${L('Avec le code', 'بالرمز')}</small></span></button>
    ${langues()}</div>`,
    {choix: true, sansCroix: !rond, rond, onClose: () => rond && $('#havb').focus({preventScroll: true})},
  );
}
/* La page est réécrite dans la langue choisie, au même endroit : personne n'est choisi à la place de l'enfant. */
export function changerLangue(v) {
  const {rond} = ui.sheet,
    haut = $('.sh').scrollTop;
  setLang(v);
  quiUtilise(rond);
  $('.sh').scrollTop = haut;
  $(`#shc [data-act="qlang"][data-v="${v}"]`).focus({preventScroll: true});
}
/* L'espace parent est refermé et la tablette repart côté enfant. */
export function rendreLaTablette() {
  show('aujourdhui', true);
  if (store.kids.length > 1) quiUtilise();
  else $('#contenu').focus({preventScroll: true});
}
