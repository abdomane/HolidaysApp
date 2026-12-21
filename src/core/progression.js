/* Affichage de la progression : la série de journées complètes et le niveau. Ni l'un ni l'autre ne rapporte quoi que
   ce soit : ce sont des repères pour l'enfant, calculés à partir de ce qu'il a déjà gagné. */
import {add} from './dates.js';

export const ETOILES_PAR_NIVEAU = 25;

/* Nombre de journées complètes d'affilée, jusqu'à aujourd'hui. Si aujourd'hui n'est pas encore complète, la série
   d'hier continue : elle ne retombe à zéro qu'à la fin d'une journée manquée. `debut` : premier jour du plan. */
export function serie(estComplete, aujourdhui, debut) {
  let jour = estComplete(aujourdhui) ? aujourdhui : add(aujourdhui, -1),
    n = 0;
  while (jour >= debut && estComplete(jour)) {
    n++;
    jour = add(jour, -1);
  }
  return n;
}

/* Niveau (à partir de 1) et avancement vers le suivant, selon les étoiles gagnées en tout. */
export function niveau(etoilesGagnees) {
  const total = Math.max(0, Math.floor(Number(etoilesGagnees) || 0));
  return {
    n: 1 + Math.floor(total / ETOILES_PAR_NIVEAU),
    dans: total % ETOILES_PAR_NIVEAU,
    palier: ETOILES_PAR_NIVEAU,
  };
}
