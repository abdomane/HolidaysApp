/* Les deux versions (français, arabe) du nom d'une récompense, d'une bonne action ou d'un malus. */
import {L} from '../../i18n/langue.js';
import {esc} from '../../core/texte.js';
import {nomEn} from '../../regles/taches.js';

/* À montrer près de chaque bouton « Proposer une traduction », avant qu'il serve. */
export const avisTraduction = () =>
  `<p class="small avtr">${L(
    'Traduction : le texte part vers un service extérieur, MyMemory. N’écrivez pas de prénom.',
    'الترجمة: يُرسَل النص إلى خدمة خارجية هي MyMemory. لا تكتبوا اسم شخص.',
  )}</p>`;

/* genre : « rw », « ba » ou « mt » (c'est aussi l'attribut data- des deux champs) ; max : longueur permise ; id : id du champ français */
export function champsNom(genre, r, defauts, max, id) {
  const base = `data-${genre}="${esc(r.id)}" autocomplete="off" maxlength="${max}"`;
  return `<div class="prn"><input class="in" ${id ? `id="${id}" ` : ''}${base} data-lg="t" dir="ltr" lang="fr" value="${esc(nomEn(r, defauts, 'fr'))}" placeholder="${L('Nom en français', 'الاسم بالفرنسية')}" aria-label="${L('Nom en français', 'الاسم بالفرنسية')}"><input class="in" ${base} data-lg="a" dir="rtl" lang="ar" value="${esc(nomEn(r, defauts, 'ar'))}" placeholder="${L('Nom en arabe', 'الاسم بالعربية')}" aria-label="${L('Nom en arabe', 'الاسم بالعربية')}"><button type="button" class="lnk" data-act="trad" data-w="${genre}" data-id="${esc(r.id)}">${L('Proposer une traduction', 'اقتراح ترجمة')}</button></div>`;
}
