/* Le téléphone du parent : les dates courtes. */
import {iso} from '../../core/dates.js';
import {dDay, dShort} from '../../i18n/dates.js';

export const jourCourt = t => dShort(iso(new Date(t))).toLowerCase();
/* Sans le jour de la semaine : pour une note qui doit tenir sur une ligne. */
export const jourNote = t => dDay(iso(new Date(t)));
