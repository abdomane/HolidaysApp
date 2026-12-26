import {parse} from '../core/dates.js';
import {AR} from './langue.js';

export const fmt = (s, o) => parse(s).toLocaleDateString(AR() ? 'ar-u-nu-latn' : 'fr-FR', o);
const up1 = s => s.charAt(0).toUpperCase() + s.slice(1);
export const dLong = s => up1(fmt(s, {weekday: 'long', day: 'numeric', month: 'long'}));
export const dLow = s => fmt(s, {weekday: 'long', day: 'numeric', month: 'long'});
export const dShort = s => up1(fmt(s, {weekday: 'short', day: 'numeric', month: 'short'}));
export const dDay = s => fmt(s, {day: 'numeric', month: 'short'});
export const dWeek = s => up1(fmt(s, {weekday: 'short'}));
/* L'heure sur 24 h, en français comme en arabe. */
export const hm = t =>
  new Date(t).toLocaleTimeString(AR() ? 'ar-u-nu-latn' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
