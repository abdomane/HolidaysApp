/* Médaille de la sourate, pour les garçons : le nom au centre, un point par verset tout autour. */
import {esc, f1} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {sName} from '../../regles/taches.js';
import {st} from '../../state/store.js';
import {spk} from '../icones.js';

const OR = '#FFC23D';
const OR_FONCE = '#E29700';

/* Rayon, centre et hauteur du dessin. Le collier prend la même hauteur : la bande du haut ne change pas.
   `petit` : sur téléphone, l'écran des missions laisse la place aux missions. */
export function mesures(big, W) {
  const petit = !big && W < 620,
    R = big ? Math.min(104, W * 0.27) : Math.min(petit ? 50 : 64, W * 0.36),
    cy = R + (big ? 46 : petit ? 14 : 26);
  return {petit, R, cy, H: Math.ceil(cy + R + (petit ? 8 : 14))};
}

/* etat : versets à apprendre (T), premier verset (A), appris, à faire aujourd'hui (tf à tt), animation. */
export function medaille(box, big, W, {T, A, appris, tf, tt, anim, sens}) {
  const {petit, R, cy, H} = mesures(big, W),
    cx = W / 2;
  const r = Math.max(3, Math.min(big ? 17 : petit ? 6 : 12, ((2 * Math.PI * (R - 14)) / T) * 0.44)),
    anneau = R - r - 3,
    face = anneau - r - 5;
  const finie = !!st.rec || appris >= T,
    nom = sName(st.s.mem.n),
    police = Math.min(face * (petit ? 0.5 : 0.4), (face * (petit ? 3.5 : 3)) / Math.max(6, nom.length));
  const label = L(
    `Médaille de la sourate ${nom} : ${appris} versets appris sur ${T}`,
    `وسام سورة ${nom}: ${appris} من ${T}`,
  );
  let s = `<svg class="med" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">`;
  s += [
    [0.08, 0.16, 8],
    [0.9, 0.22, 6],
    [0.07, 0.8, 7],
    [0.93, 0.78, 9],
  ]
    .map(([fx, fy, z]) => spk(W * fx, H * fy, z, big ? 'var(--pink-2)' : 'rgba(255,255,255,.5)'))
    .join('');
  /* les deux pans du ruban */
  const haut = cy - R - 2;
  for (const c of [-1, 1]) {
    s += `<path d="M${f1(cx + c * R * 0.92)} 0L${f1(cx + c * R * 0.52)} 0L${f1(cx - c * 4)} ${f1(haut)}L${f1(cx + c * 26)} ${f1(haut)}Z" fill="${c > 0 ? OR : big ? 'var(--rasp)' : '#fff'}" opacity=".92"/>`;
  }
  s += `<circle cx="${f1(cx)}" cy="${f1(haut)}" r="9" fill="none" stroke="${OR}" stroke-width="4"/>`;
  s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${big ? 'var(--rasp-d)' : 'rgba(0,0,0,.18)'}" stroke="${OR}" stroke-width="5"/>`;
  s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(face)}" fill="${finie ? 'url(#gGold)' : '#fff'}" stroke="${OR_FONCE}" stroke-width="3"/>`;
  /* sur la petite médaille, le nom seul reste lisible */
  if (!petit)
    s += `<text class="med-titre" x="${f1(cx)}" y="${f1(cy - face * 0.34)}" style="font-size:${Math.round(face * 0.2)}px">${L('Sourate', 'سورة')}</text>`;
  s += `<text class="med-nom" x="${f1(cx)}" y="${f1(cy + face * 0.12)}" style="font-size:${Math.round(police)}px">${esc(nom)}</text>`;
  if (!petit) s += spk(cx, cy + face * 0.55, face * (finie ? 0.2 : 0.13), finie ? '#fff' : OR);
  for (let i = 0; i < T; i++) {
    const angle = sens * ((i + 0.5) / T) * 2 * Math.PI,
      x = cx + anneau * Math.sin(angle),
      y = cy - anneau * Math.cos(angle);
    const v = A + i,
      su = i < appris,
      cible = !su && v >= tf && v <= tt,
      pop = su && anim && i + 1 > anim[0] && i + 1 <= anim[1];
    s += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="pe${su ? ' has' : ''}${cible ? ' tg' : ''}${pop ? ' pop' : ''}"${pop ? ` style="animation-delay:${(i - anim[0]) * 120}ms"` : ''}><circle r="${f1(r)}" class="pb"/>`;
    if (r >= 13)
      s += `<text class="pn" y="1" style="font-size:${Math.round(r * (v > 99 ? 0.62 : 0.8))}px">${v}</text>`;
    s += '</g></g>';
  }
  box.innerHTML = s + '</svg>';
}
