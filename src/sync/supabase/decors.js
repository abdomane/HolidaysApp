/* Les décors que l'administrateur règle en ligne. La tablette ne fait que lire : la demande ne contient que
   l'empreinte de ce qu'elle a déjà, rien sur l'enfant ni la famille. Sans réseau, elle garde les derniers reçus. */
import {obj, safely} from '../../core/outils.js';
import {connexion} from './client.js';

export const CLE_DECORS = 'mesVacances.decors';
const PAUSE = 55 * 60 * 1000; // un peu moins que l'heure du minuteur, qui ne saute ainsi aucun tour

export function decorsEnLigne(projet, outils = {}) {
  const {coffre = () => localStorage, maintenant = () => Date.now()} = outils;
  const client = connexion(projet, outils);
  let garde = safely(() => JSON.parse(coffre().getItem(CLE_DECORS)), null);
  if (!obj(garde) || garde.url !== projet.url) garde = null;
  let dernier = 0;
  return {
    lignes: () => garde?.decors || [],
    empreinte: () => garde?.empreinte || '',
    /* Vrai si les décors ont changé. */
    async actualiser() {
      if (dernier && maintenant() - dernier < PAUSE) return false;
      dernier = maintenant();
      const r = await client.publique('decors_publies', {p_connu: garde?.empreinte || ''});
      if (!r.ok) dernier = 0;
      if (!r.ok || !Array.isArray(r.donnees?.decors)) return false;
      garde = {url: projet.url, empreinte: String(r.donnees.empreinte), decors: r.donnees.decors};
      safely(() => coffre().setItem(CLE_DECORS, JSON.stringify(garde)));
      return true;
    },
  };
}
