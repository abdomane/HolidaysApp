/* Le mot du bonus : en donnant une étoile bonus, le parent peut écrire pourquoi. L'enfant le lit sur l'écran des
   missions jusqu'à « Merci ! », puis dans ses résultats. Le nombre d'étoiles (`k.bonus`) n'en dépend pas. Les mots
   (`k.mots`) restent sur la tablette : la copie envoyée aux parents (core/copie.js) ne les contient pas. */
import {MAX_MOT, MAX_MOTS} from '../../data/programme.js';
import {iso} from '../../core/dates.js';
import {rid} from '../../core/ids.js';
import {NB, esc} from '../../core/texte.js';
import {dDay} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {st} from '../../state/store.js';
import {$} from '../dom.js';

const mots = () => st.mots || [];
const garder = l => {
  if (l.length) st.mots = l.slice(-MAX_MOTS);
  else delete st.mots;
};
const quand = m => esc(dDay(iso(new Date(m.at))));

export function ajouterMot(texte) {
  const t = texte.replace(/\s+/g, ' ').trim().slice(0, MAX_MOT);
  if (t) garder([...mots(), {id: rid(8), t, at: Date.now(), lu: 0}]);
}
export const effacerMot = id => garder(mots().filter(m => m.id !== id));
export function motLu(id) {
  const m = mots().find(x => x.id === id);
  if (m) m.lu = 1;
}

/* Écran des missions : un mot à la fois, le plus ancien d'abord. */
export function afficherMot() {
  const el = $('#mot'),
    m = mots().find(x => !x.lu);
  el.hidden = !m;
  el.innerHTML = m
    ? `<span aria-hidden="true">⭐</span><div><small>${L('Une étoile bonus pour toi', 'نجمة إضافية لك')}</small><b dir="auto">${esc(m.t)}</b></div><button class="btn2 main" data-act="mot-lu" data-id="${m.id}">${L(`Merci${NB}!`, 'شكرًا!')}</button>`
    : '';
}
/* Résultats : les trois derniers, sous « Bonus de Papa ou Maman ». */
export const derniersMots = () =>
  mots()
    .slice(-3)
    .reverse()
    .map(m => `<small>${quand(m)} · <bdi>${esc(m.t)}</bdi></small>`)
    .join('');

/* Espace parent : donner ou retirer une étoile, et relire ou effacer les mots. */
export function bonusDuParent() {
  const liste = mots()
    .slice()
    .reverse()
    .map(
      m =>
        `<li><b>${quand(m)}</b> <span dir="auto">${esc(m.t)}</span><button class="lnk" data-act="mot-del" data-id="${m.id}" aria-label="${L('Effacer ce mot', 'مسح هذه الرسالة')}${L(`${NB}: `, ': ')}${esc(m.t)}">${L('Effacer', 'مسح')}</button></li>`,
    )
    .join('');
  return `<div class="kv"><span>${L('Étoiles bonus données', 'نجوم إضافية ممنوحة')}</span><output class="bonus-n">${st.bonus || 0}</output></div>
      <label class="lab" for="mot-t">${L(`Pourquoi cette étoile${NB}? (facultatif)`, 'لماذا هذه النجمة؟ (اختياري)')}</label><input class="in" id="mot-t" dir="auto" maxlength="${MAX_MOT}" autocomplete="off">
      <button class="btn2 main" data-act="bonus" data-v="1">${L('Donner une étoile bonus', 'منح نجمة إضافية')}</button><button class="btn2" data-act="bonus" data-v="-1" ${st.bonus ? '' : 'disabled'}>${L('Retirer une étoile bonus', 'سحب نجمة إضافية')}</button>
      ${liste ? `<h3 class="h3">${L('Vos derniers mots', 'آخر رسائلكم')}</h3><ul class="bl motl">${liste}</ul>` : ''}`;
}
