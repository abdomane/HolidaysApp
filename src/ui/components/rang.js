/* Écran Missions : le collier (ou la médaille) en une seule ligne de perles. Le grand dessin est sur l'écran Sourate. */
import {esc, f1} from '../../core/texte.js';
import {spk} from '../icones.js';

const OR = '#FFC23D';
const LUNE = 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z';

export function rang(box, W, {T, A, appris, tf, tt, anim, sens}, enMedaille, label) {
  const H = 38,
    y = H / 2,
    fin = 34, // la place de la lune ou de la médaille, au bout
    pas = (W - fin - 4) / T,
    r = Math.max(2.2, Math.min(9, pas * 0.46)),
    x = v => f1(sens < 0 ? W - v : v);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">`;
  s += `<path d="M${x(2)} ${y}H${x(W - fin)}" stroke="rgba(255,255,255,.6)" stroke-width="2"/>`;
  for (let i = 0; i < T; i++) {
    const v = A + i,
      su = i < appris,
      cible = !su && v >= tf && v <= tt,
      pop = su && anim && i + 1 > anim[0] && i + 1 <= anim[1],
      delai = pop ? ` style="animation-delay:${(i - anim[0]) * 120}ms"` : '';
    s += `<g transform="translate(${x(2 + pas * (i + 0.5))} ${y})">
      <g class="pe${su ? ' has' : ''}${cible ? ' tg' : ''}${pop ? ' pop' : ''}"${delai}>
      <circle r="${f1(r)}" class="pb"/></g></g>`;
  }
  const bout = x(W - fin / 2);
  s += enMedaille
    ? `<circle cx="${bout}" cy="${y}" r="14" fill="${OR}" stroke="#E29700" stroke-width="2"/>` +
      spk(+bout, y, 8, '#fff')
    : `<path d="${LUNE}" fill="${OR}" transform="translate(${bout - 14} ${y - 14}) scale(1.17)"/>`;
  box.innerHTML = s + '</svg>';
}
