/* Dessin d’un badge. */
import {I} from '../../data/icones.js';
import {f1} from '../../core/texte.js';
import {kidColor} from '../../state/enfant.js';
import {st} from '../../state/store.js';

const COL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2', gold: '#E9A400'};
const ROS = (() => {
  const n = 14,
    r = 38,
    br = r * Math.sin(Math.PI / n) * 1.08;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2,
      x = f1(r * Math.cos(a)),
      y = f1(r * Math.sin(a));
    d += i ? `A${f1(br)} ${f1(br)} 0 0 1 ${x} ${y}` : `M${x} ${y}`;
  }
  return d + 'Z';
})();
export function badge(b, size) {
  const c = b.ok ? (b.col === 'rasp' ? kidColor(st) : COL[b.col]) : '#ECD5DF',
    rib = b.ok ? c : '#E3C7D4';
  return `<svg class="bdg" viewBox="-50 -46 100 104" width="${size}" height="${Math.round(size * 1.04)}" aria-hidden="true" focusable="false"><path d="M-21 20L-31 56-17 50-9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="M21 20L31 56 17 50 9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="${ROS}" fill="${c}"/><circle r="27" fill="none" stroke="#fff" stroke-width="2.5" ${b.ok ? '' : 'stroke-dasharray="3 4"'} opacity=".9"/>${b.ok ? '<ellipse cx="-15" cy="-21" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-32 -15 -21)"/>' : ''}<g transform="translate(-16 -16) scale(1.333)" style="color:${b.ok ? '#fff' : '#C7A2B4'};--c:${c}">${I[b.icn]}</g></svg>`;
}
