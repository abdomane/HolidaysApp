/* L’enfant affiché : sa journée, ses tâches, son nom et sa couleur. */
import {THEMES} from '../data/themes.js';
import {today} from '../core/dates.js';
import {L} from '../i18n/langue.js';
import {st} from './store.js';
import {ui} from './interface.js';

export const day = d => {
  /* une journée passée qu'on commence à noter après coup ne rapporte rien (core/acquis.js) */
  const x = (st.d[d] ||= d < today() ? {g: {}} : {});
  if (!Array.isArray(x.tk) || d >= today()) x.tk = [...st.s.tasks];
  if (!x.goal || d >= today()) x.goal = st.s.goal;
  if (d >= today()) delete x.g; // figée trop tôt par une horloge en avance : elle reste à gagner
  return x;
};
/* La journée d'aujourd'hui retient la liste des tâches et l'objectif d'histoires en vigueur. */
export const retask = () => {
  const x = st.d[today()];
  if (x) {
    x.tk = [...st.s.tasks];
    x.goal = st.s.goal;
    delete x.g;
  }
  ui.prev = null;
};
export const initial = k => (Array.from((k.s.name || '').trim())[0] || '?').toUpperCase();
export const kidColor = k => (THEMES[k.s.theme] || THEMES.rasp).m;
export const kidName = k => k.s.name.trim() || L('Sans prénom', 'بدون اسم');
export const has = id => st.s.tasks.includes(id);
