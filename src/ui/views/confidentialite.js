/* La politique de confidentialité, lisible sans compte. Son texte est dans src/i18n/politique.js. */
import {AR, L} from '../../i18n/langue.js';
import {RESEAUX} from '../../data/confidentialite.js';
import {contact, textePolitique, titrePolitique} from '../../i18n/politique.js';
import {st} from '../../state/store.js';
import {ui} from '../../state/interface.js';
import {openSheet} from '../components/fenetres.js';
import {onboard} from '../components/profils.js';

const langue = () => (AR() ? 'ar' : 'fr');
export const lienConfidentialite = () =>
  `<button class="lnk" type="button" data-act="cf-ouvrir">${L('Confidentialité', 'الخصوصية')}</button>`;

/* Le bas de page des parents, sur leur téléphone et dans l'espace parent. Jamais sur les pages de l'enfant : c'est le
   seul endroit de l'application avec des liens vers d'autres sites. */
const piedDePage = () => `<p>${lienConfidentialite()}<span class="pct">${contact()}</span></p>
  <ul aria-label="${L('Zahrati sur les réseaux sociaux', 'زهرتي على مواقع التواصل')}">${RESEAUX.map(
    ([nom, adresse]) =>
      `<li><a href="${adresse}" target="_blank" rel="noopener noreferrer"><bdi>${nom}</bdi></a></li>`,
  ).join('')}</ul>`;
/* Écrit une fois par langue : l'écran se redessine souvent, et le lien choisi au clavier garderait mal le focus. */
export function poserPied(pied) {
  if (pied.lang === langue()) return;
  pied.lang = langue();
  pied.innerHTML = piedDePage();
}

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
