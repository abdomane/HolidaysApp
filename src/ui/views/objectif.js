/* « Mon objectif » : une phrase choisie en famille, écrite par le parent, lue par l'enfant sur l'écran des missions.
   Elle est à l'enfant (`k.obj`), sans effet sur les étoiles ni les pièces, et reste sur la tablette : la copie
   envoyée aux parents (core/copie.js) ne la contient pas. */
import {MAX_OBJ} from '../../data/programme.js';
import {esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {save, st} from '../../state/store.js';
import {$} from '../dom.js';
import {render} from '../render.js';

export function afficherObjectif() {
  const el = $('#objectif');
  el.hidden = !st.obj;
  el.innerHTML = st.obj
    ? `<span aria-hidden="true">🎯</span><div><small>${L('Mon objectif', 'هدفي')}</small><b dir="auto">${esc(st.obj)}</b></div>`
    : '';
}

/* Une phrase vide n'est pas enregistrée : le bandeau de saison revient. */
export function reglerObjectif(v) {
  const t = v.replace(/\s+/g, ' ').trim().slice(0, MAX_OBJ);
  if (t) st.obj = t;
  else delete st.obj;
  save();
}
export function ecrireObjectif(v) {
  reglerObjectif(v);
  render();
  $('#obj-t').focus();
}

export function carteObjectif(who) {
  const idees = [
    L('Je lis chaque soir avec Papa ou Maman.', 'أقرأ كل مساء مع بابا أو ماما.'),
    L('J’apprends une sourate pour la réciter à la famille.', 'أحفظ سورة لأسمّعها للعائلة.'),
    L('J’aide à la maison chaque jour.', 'أساعد في البيت كل يوم.'),
  ];
  return `<div class="card" id="c-obj"><h2>${L(`L’objectif de ${who}`, `هدف ${who}`)}</h2>
    <p class="small">☆ ${L('Choisi ensemble, sans effet sur les étoiles.', 'تختارونه معًا، ولا يؤثر في النجوم.')}</p>
    <label class="lab" for="obj-t">${L('Une phrase courte', 'عبارة قصيرة')}</label>
    <textarea class="in ta" id="obj-t" dir="auto" rows="2" maxlength="${MAX_OBJ}">${esc(st.obj || '')}</textarea>
    <p class="lab">${L('Des idées à adapter', 'أفكار يمكن تعديلها')}</p>
    <div class="chips">${idees.map(t => `<button class="chip" data-act="obj-idee">${t}</button>`).join('')}</div>
    <button class="lnk" data-act="obj-non">${L('Effacer l’objectif', 'مسح الهدف')}</button></div>`;
}
