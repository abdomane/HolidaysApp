/* « J'ai récité » : l'enfant déclare sa récitation, le parent la confirme, le jour même ou plus tard.
   `dem`, rangé dans le plan : {at, n, a, b, s} comme une récitation (`at` : l'heure de la déclaration), avec
   - f : les fleurs mises de côté, les jours passés que la récitation aurait complétés (posées par acquis.js) ;
   - e : absent quand elle attend le parent, « non » après « Pas encore », « ok » confirmée mais pas encore fêtée.
   Confirmer rend ces fleurs et date la récitation du jour déclaré : rien d'autre du passé ne bouge. */
import {iso, today} from './dates.js';
import {plan} from './memorisation.js';
import {joursSuivants} from './missions.js';

/* Les plans de l'enfant, eux-mêmes et non des copies : le plan affiché est porté par l'enfant. */
const porteurs = k => [k, ...(k.pl || [])];
export const planPorteur = (k, pid) => porteurs(k).find(v => v.s.pid === pid);
export const enAttente = v => !!v.dem && !v.dem.e;
export const attentes = k => porteurs(k).filter(enAttente);
export const aRedemander = k => porteurs(k).filter(v => v.dem?.e === 'non');
export const aFeter = k => porteurs(k).find(v => v.dem?.e === 'ok');

const recitation = ({at, n, a, b, s}) => ({d: iso(new Date(at)), at, n, a, b, s});
const memeSourate = (v, {n, a, b}) => v.s.mem.n === n && v.s.mem.a === a && v.s.mem.b === b;
/* La récitation comme si le parent l'avait confirmée tout de suite ; rien si la sourate a changé depuis. */
export const siConfirmee = v => (enAttente(v) && !v.rec && memeSourate(v, v.dem) ? recitation(v.dem) : null);

export function declarerRecitation(v, at) {
  if (v.rec || enAttente(v)) return false;
  v.dem = {at, ...v.s.mem, s: joursSuivants({}, plan(v))};
  return true;
}
export function retirerDeclaration(v) {
  if (!enAttente(v)) return false;
  delete v.dem;
  return true;
}
export function pasEncore(v) {
  if (!enAttente(v)) return false;
  delete v.dem.f;
  v.dem.e = 'non';
  return true;
}
/* Confirmée un autre jour que celui de la déclaration, une récitation ne s'annule plus. */
export const definitive = (v, T = today()) => enAttente(v) && iso(new Date(v.dem.at)) < T;
export function confirmer(v, T = today()) {
  if (!enAttente(v)) return false;
  const {f = [], ...dem} = v.dem,
    rec = recitation(dem);
  /* la sourate a changé depuis : la récitation rejoint les anciennes, comme si elle avait été confirmée avant */
  if (siConfirmee(v)) v.rec = rec;
  else v.old.push(rec);
  for (const d of f) if (d < T && v.d[d]?.g) v.d[d].g.f = 1;
  v.dem = {...dem, e: 'ok'};
  return true;
}
/* Le parent valide sans déclaration : la récitation est datée d'aujourd'hui. */
export function validerSans(v, at) {
  if (v.rec) return false;
  if (!enAttente(v)) declarerRecitation(v, at);
  return confirmer(v);
}
