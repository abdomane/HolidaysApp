/* L'heure du serveur qui publie l'application : celle de la tablette se change dans ses réglages.
   Le service worker ne répond qu'aux GET : cette demande va toujours jusqu'au réseau. 0 : pas de réponse. */
import {safelyAsync} from '../core/outils.js';

const DELAI = 4000;

export const heureDuServeur = () =>
  safelyAsync(async () => {
    if (!navigator.onLine) return 0;
    const ctl = new AbortController(),
      minuteur = setTimeout(() => ctl.abort(), DELAI);
    try {
      const r = await fetch(`./manifest.json?heure=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
        signal: ctl.signal,
      });
      return (r.ok && Date.parse(r.headers.get('date'))) || 0;
    } finally {
      clearTimeout(minuteur);
    }
  }, 0);
