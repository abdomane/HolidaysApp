/* Fige le passé avant tout changement : une tablette laissée ouverte passe minuit sans être rechargée. */
import {today} from '../core/dates.js';
import {figer} from '../core/acquis.js';
import {store} from './store.js';

let fait = {};
export function figerLePasse() {
  const T = today();
  if (fait.T === T && fait.store === store) return;
  store.kids.forEach(k => figer(k, T));
  fait = {T, store};
}
