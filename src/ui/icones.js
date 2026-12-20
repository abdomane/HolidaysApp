/* Icônes et étincelles en SVG. */
import {I} from '../data/icones.js';
import {f1} from '../core/texte.js';

export const ic = k =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[k] || I.star}</svg>`;
export const spk = (x, y, s, c) =>
  `<path fill="${c}" d="M${f1(x)} ${f1(y - s)}L${f1(x + s * 0.27)} ${f1(y - s * 0.27)} ${f1(x + s)} ${f1(y)} ${f1(x + s * 0.27)} ${f1(y + s * 0.27)} ${f1(x)} ${f1(y + s)} ${f1(x - s * 0.27)} ${f1(y + s * 0.27)} ${f1(x - s)} ${f1(y)} ${f1(x - s * 0.27)} ${f1(y - s * 0.27)}Z"/>`;
