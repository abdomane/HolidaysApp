/* Le téléphone du parent : les dates courtes. */
import {iso} from '../../core/dates.js';
import {dShort} from '../../i18n/dates.js';

export const jourCourt = t => dShort(iso(new Date(t))).toLowerCase();
