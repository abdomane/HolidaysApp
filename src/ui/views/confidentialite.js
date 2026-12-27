/* La politique de confidentialité, lisible sans compte. Son texte est dans src/i18n/politique.js. */
import {L} from '../../i18n/langue.js';
import {textePolitique, titrePolitique} from '../../i18n/politique.js';
import {st} from '../../state/store.js';
import {ui} from '../../state/interface.js';
import {openSheet} from '../components/fenetres.js';
import {onboard} from '../components/profils.js';

export const lienConfidentialite = () =>
  `<button class="lnk" type="button" data-act="cf-ouvrir">${L('Confidentialité', 'الخصوصية')}</button>`;

/* Ouverte par son adresse sur un appareil neuf (#confidentialite), la fenêtre du choix revient quand celle-ci se ferme. */
export function ouvrirConfidentialite() {
  const auDepart = !st.ok && !ui.fa;
  openSheet(
    `<article class="cfd"><h2 id="sht" tabindex="-1" data-focus>${titrePolitique()}</h2>
    ${textePolitique()}</article>
    <button class="btn" data-act="close">${L('Fermer', 'إغلاق')}</button>`,
    {onClose: () => auDepart && onboard()},
  );
}
