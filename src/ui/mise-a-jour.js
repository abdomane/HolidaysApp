/* Annonce d'une nouvelle version : le service worker en prend le contrôle, la page affiche encore l'ancienne. */
import {$} from './dom.js';

/* Le bandeau s'affiche quand une version prend le relais d'une autre.
   Première installation : aucun contrôleur au départ, donc rien à annoncer. */
export function surveillerMiseAJour() {
  const sw = navigator.serviceWorker,
    avait = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    const bandeau = $('#maj');
    if (avait && bandeau) bandeau.hidden = false;
  });
}
/* Une tablette laissée ouverte des jours ne redemande pas toute seule : on vérifie à chaque retour et toutes les 30 min. */
export function verifierRegulierement(reg) {
  const verifier = () => reg.update().catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) verifier();
  });
  setInterval(verifier, 30 * 60 * 1000);
}
