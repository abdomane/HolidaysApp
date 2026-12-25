/* Espace parent : noter les habitudes d'un jour passé, quand l'enfant a suivi sa feuille imprimée. */
import {add, today} from '../../core/dates.js';
import {dateSaisissable, etat, premierJour, saisirJour} from '../../core/habitudes.js';
import {rid} from '../../core/ids.js';
import {esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {haName} from '../../regles/taches.js';
import {st} from '../../state/store.js';
import {openSheet} from '../components/fenetres.js';
import {$} from '../dom.js';

export function ouvrirSaisie() {
  const T = today();
  openSheet(`<h2 id="sht">${L('Habitudes d’un jour passé', 'عادات يوم سابق')}</h2>
    <p class="lead">${L(
      'Choisissez le jour, puis cochez ce que votre enfant a fait. Les pièces d’or sont données tout de suite.',
      'اختاروا اليوم، ثم ضعوا علامة على ما أنجزه طفلكم. تُمنح العملات الذهبية فورًا.',
    )}</p>
    <label class="lab" for="hj-d">${L('Jour', 'اليوم')}</label>
    <input class="in" type="date" id="hj-d" data-focus value="${add(T, -1)}" min="${premierJour(T)}" max="${T}">
    <div id="hj-l"></div><p class="okm" id="hj-r" role="status"></p>
    <button class="btn" data-act="ha-jour-ok">${L('Enregistrer', 'حفظ')}</button>
    <button class="lnk" data-act="close">${L('Fermer', 'إغلاق')}</button>`);
  afficherJour();
}
/* Les habitudes du jour choisi : celles déjà validées restent cochées et ne se changent plus. */
export function afficherJour(message = '') {
  const jour = $('#hj-d').value,
    ok = dateSaisissable(jour, today());
  const ligne = h => {
    const e = etat(st, h.id, jour);
    return `<label class="chk"><input type="checkbox" name="hj" value="${esc(h.id)}" ${e ? 'checked' : ''}
      ${e === 'validee' ? 'disabled' : ''}>${esc(h.i)} ${esc(haName(h))}${h.c ? ` (${N(h.c, 'pc')})` : ''}</label>`;
  };
  $('#hj-l').innerHTML = ok ? st.ha.list.map(ligne).join('') : '';
  $('#hj-r').textContent = ok
    ? message
    : L('Choisissez une date des 31 derniers jours.', 'اختاروا تاريخًا من آخر 31 يومًا.');
  $('[data-act="ha-jour-ok"]').disabled = !ok;
}
/* Rend le nombre d'habitudes notées, 0 si rien n'a changé. */
export function enregistrerJour() {
  const cases = [...document.querySelectorAll('#hj-l [name="hj"]:checked:not(:disabled)')];
  const ids = cases.map(c => c.value);
  const {pieces = 0, refus} = saisirJour(st, $('#hj-d').value, ids, () => rid(10), Date.now());
  const notees = refus ? 0 : ids.length;
  const sansPiece = notees
    ? L('C’est noté.', 'تم الحفظ.')
    : L('Cochez au moins une habitude.', 'ضعوا علامة على عادة واحدة على الأقل.');
  afficherJour(pieces ? L(`C’est noté : +${N(pieces, 'pc')}`, `تم الحفظ: ${N(pieces, 'pc')}`) : sansPiece);
  return notees;
}
