/* Le programme à venir d'un enfant, découpé en pages de 7 jours, pour la fiche à imprimer. */
import {today} from './dates.js';
import {dayStat} from './memorisation.js';

const JOURS_PAR_PAGE = 7;

/* Des pages de jours {d, row, req, done, rest} : le jour, son programme de mémorisation, les tâches demandées,
   celles déjà faites, et s'il est de repos. Les jours passés ne s'impriment pas. */
export function pagesDeFiche(k, P, T = today()) {
  const jours = P.all
    .filter(d => d >= T)
    .map(d => {
      const {row, req, done, rest} = dayStat(k, d, P);
      return {d, row, req, done, rest};
    });
  const pages = [];
  for (let i = 0; i < jours.length; i += JOURS_PAR_PAGE) pages.push(jours.slice(i, i + JOURS_PAR_PAGE));
  return pages;
}
