/* Une tâche libre nouvelle : ce que ses champs contiennent. p : le début de leurs identifiants (« tk » dans l'espace
   parent de la tablette, « pt » sur le téléphone des parents). */
import {IDEAS, LANGUES, MAXT} from '../../data/programme.js';
import {L} from '../../i18n/langue.js';
import {freeCol} from '../../regles/taches.js';
import {$} from '../dom.js';
import {radioVal} from './profils.js';

export const REFUS_TACHE = {
  nom: () => L('Indiquez un nom de tâche.', 'يُرجى كتابة اسم المهمة.'),
  derniere: () => L('Gardez au moins une tâche.', 'يجب إبقاء مهمة واحدة على الأقل.'),
  trop: () => L(`${MAXT} tâches au plus.`, `${MAXT} مهام كحد أقصى.`),
};
/* Une idée remplit le nom, le dessin et une couleur encore libre ; k : l'enfant concerné. */
export function proposerIdee(p, cle, k) {
  const it = IDEAS.find(x => x[0] === cle),
    champ = $(`#${p}-name`);
  if (!it || !champ) return;
  champ.value = L(it[1], it[2]);
  champ.dataset.k = it[0];
  const cocher = (nom, v) => {
    const r = $(`input[name="${p}-${nom}"][value="${v}"]`);
    if (r) r.checked = true;
  };
  cocher('ic', it[3]);
  cocher('col', freeCol(it[4], k));
}
/* Renvoie rien sans nom. */
export function lireTacheLibre(p) {
  const champ = $(`#${p}-name`),
    t = (champ?.value || '').trim().slice(0, 40);
  if (!t) return null;
  const it = IDEAS.find(x => x[0] === champ.dataset.k),
    lg = radioVal(`${p}-lg`);
  return {
    t,
    ic: radioVal(`${p}-ic`) || 'star',
    col: radioVal(`${p}-col`) || 'rose',
    note: !!$(`#${p}-note`)?.checked,
    lg: LANGUES.includes(lg) ? lg : '',
    k: it && (t === it[1] || t === it[2]) ? it[0] : '',
  };
}
export function viderTacheLibre(p) {
  const champ = $(`#${p}-name`);
  if (!champ) return;
  champ.value = '';
  champ.dataset.k = '';
}
