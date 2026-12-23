/* La fenêtre où le parent fixe les pièces d'or d'une bonne action, sur la tablette comme sur son téléphone. */
import {esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {baName} from '../../regles/taches.js';
import {openSheet} from './fenetres.js';

/* q : la bonne action déclarée ; attributs(n) : ceux du bouton qui donne n pièces (0 pour refuser). */
export function choisirPieces(q, attributs) {
  const valeurs = [...new Set([1, 2, 3, 4, 5, 10, q.c])].sort((a, b) => a - b);
  const bouton = n => `<button class="chip" ${attributs(n)} aria-pressed="${n === q.c}">${n}</button>`;
  const question = L('Combien de pièces d’or pour cette bonne action ?', 'كم عملة ذهبية لهذا العمل الطيب؟');
  openSheet(
    `<h2 id="sht">${esc(baName(q))}</h2><p class="lead">${question}</p>
    <div class="chips">${valeurs.map(bouton).join('')}</div>
    <button class="lnk" ${attributs(0)}>${L('Refuser', 'رفض')}</button>`,
  );
}
