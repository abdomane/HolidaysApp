/* Illustrations : des images en pâte à modeler (WebP, fond transparent) quand elles existent, sinon des dessins SVG
   « brillants » (dégradés, reflets, ombre douce) rangés en <symbol> dans un sprite inséré une seule fois dans la page.
   On affiche l'un ou l'autre avec ill('gift') : l'appelant n'a pas à savoir lequel c'est. */
import fleur from '../../assets/illustrations/fleur.webp';
import etoile from '../../assets/illustrations/etoile-lune.webp';
import hibou from '../../assets/illustrations/hibou.webp';
import pousse from '../../assets/illustrations/pousse.webp';
import piece from '../../assets/illustrations/piece.webp';
/* Les images « à la demande » (dossier a-la-demande) ne sont pas précachées : le service worker les garde dans un cache
   à part, la première fois qu'on les voit (voir src/sw.js). Tant qu'elles manquent, un émoji les remplace. */
import fusee from '../../assets/a-la-demande/fusee.webp';
import flamme from '../../assets/a-la-demande/flamme.webp';
import trophee from '../../assets/a-la-demande/trophee.webp';
import livre from '../../assets/a-la-demande/livre.webp';
import cadeau from '../../assets/a-la-demande/cadeau.webp';

/* Nom du dessin -> image du noyau (précachée). « owl-fete » est le même hibou, qui rebondit (voir habillage.css). */
const IMAGES = {
  flower: fleur,
  star: etoile,
  owl: hibou,
  'owl-fete': hibou,
  sprout: pousse,
  coin: piece,
};
/* Nom du dessin -> [image à la demande, émoji de repli]. */
const A_LA_DEMANDE = {
  rocket: [fusee, '🚀'],
  flame: [flamme, '🔥'],
  trophy: [trophee, '🏆'],
  book: [livre, '📖'],
  gift: [cadeau, '🎁'],
};

/* L'image manque (hors ligne, jamais vue) : on la remplace par son émoji, dessiné comme les autres dessins. */
export function repli(img) {
  const emoji = img.dataset.repli;
  if (!emoji) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', img.className.replace('raster', 'repli'));
  const texte = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  texte.setAttribute('x', '32');
  texte.setAttribute('y', '48');
  texte.setAttribute('font-size', '48');
  texte.setAttribute('text-anchor', 'middle');
  texte.textContent = emoji;
  svg.append(texte);
  img.replaceWith(svg);
}

const OMBRE = '<ellipse cx="32" cy="59" rx="19" ry="3.2" fill="#3d0a24" opacity=".16"/>';
const REFLET = (d, w = 3) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${w}" stroke-linecap="round"/>`;
const sym = (id, corps) => `<symbol id="i-${id}" viewBox="0 0 64 64">${corps}</symbol>`;

const DEGRADES = [
  ['gR', '#ff9bbd', '#e8337f', '#a50f4f'],
  ['gB', '#a5d0ff', '#3b86f2', '#1c5bb5'],
  ['gG', '#8be8c8', '#0f9e7e', '#08705a'],
  ['gP', '#d2b8ff', '#8e5cf7', '#5a2bc4'],
  ['gO', '#ffc79b', '#f0612a', '#b33f0f'],
  ['gY', '#fff3b0', '#ffc23d', '#e29700'],
  ['gW', '#ffffff', '#f4eef6', '#d5c9de'],
  ['gN', '#e4b98a', '#b07238', '#703f17'],
]
  .map(
    ([id, a, b, c]) =>
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
  )
  .join('');

/* Les dessins qui n'ont pas encore d'image. */
const DESSINS = [
  sym(
    'cinema',
    `${OMBRE}<path d="M14 28h36l-4.5 29h-27z" fill="url(#gW)"/><path d="M19 28h5l1.5 29h-5zM30 28h5l.5 29h-5zM41 28h5l-1.5 29h-5z" fill="url(#gR)"/><path d="M14 28h36" stroke="#fff" stroke-width="3"/><circle cx="21" cy="22" r="7" fill="url(#gY)"/><circle cx="32" cy="17" r="8" fill="url(#gW)"/><circle cx="43" cy="22" r="7" fill="url(#gY)"/><circle cx="27" cy="24" r="6" fill="url(#gW)"/><circle cx="37" cy="24" r="6" fill="url(#gY)"/>${REFLET('M17 33l1.4 20')}`,
  ),
  sym(
    'bike',
    `<ellipse cx="32" cy="55" rx="26" ry="3" fill="#3d0a24" opacity=".14"/><circle cx="15" cy="42" r="11" fill="#fff" fill-opacity=".5" stroke="url(#gB)" stroke-width="4.4"/><circle cx="49" cy="42" r="11" fill="#fff" fill-opacity=".5" stroke="url(#gB)" stroke-width="4.4"/><path d="M15 42l11-17h15M26 25l5 17H15M41 25l8 17M41 25l-10 17M23 20h8M39 20h7" fill="none" stroke="url(#gR)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="31" cy="42" r="3.6" fill="url(#gY)"/>`,
  ),
  sym(
    'cake',
    `${OMBRE}<rect x="9" y="38" width="46" height="19" rx="6" fill="url(#gN)"/><rect x="12" y="26" width="40" height="16" rx="6" fill="url(#gR)"/><path d="M12 33c3 6 6 6 8 0s5-6 8 0 6 6 8 0 5-6 8 0 5 5 8 0v-3a6 6 0 00-6-6H18a6 6 0 00-6 6z" fill="url(#gW)"/><rect x="30" y="12" width="4.6" height="14" rx="2" fill="url(#gB)"/><path d="M32.3 4c4 4 3 8 0 8s-4-4 0-8z" fill="url(#gY)"/>${REFLET('M15 46h14', 2.6)}`,
  ),
  sym(
    'tree',
    `${OMBRE}<rect x="28" y="38" width="8" height="19" rx="3" fill="url(#gN)"/><circle cx="20" cy="33" r="12" fill="url(#gG)"/><circle cx="44" cy="33" r="12" fill="url(#gG)"/><circle cx="32" cy="20" r="14" fill="url(#gG)"/><circle cx="32" cy="36" r="12" fill="url(#gG)"/>${REFLET('M24 16c2-3 5-4 8-4M13 29c1-2 3-3 5-4', 3.4)}<circle cx="24" cy="38" r="2.4" fill="#ff9bbd"/><circle cx="40" cy="30" r="2.4" fill="#ff9bbd"/><circle cx="33" cy="26" r="2.4" fill="#fff3b0"/>`,
  ),
  sym(
    'dice',
    `${OMBRE}<path d="M32 6l22 11v22L32 50 10 39V17z" fill="url(#gR)"/><path d="M32 6l22 11-22 11-22-11z" fill="#fff" opacity=".35"/><path d="M32 28l22-11v22L32 50z" fill="#000" opacity=".16"/><circle cx="32" cy="17" r="3" fill="#fff"/><circle cx="21" cy="29" r="3" fill="#fff"/><circle cx="26" cy="41" r="3" fill="#fff"/><circle cx="43" cy="33" r="3" fill="#fff"/><circle cx="43" cy="40" r="3" fill="#fff"/><circle cx="43" cy="26" r="3" fill="#fff"/>`,
  ),
  sym(
    'medal',
    `${OMBRE}<path d="M17 4h12l5 17H22zM47 4H35l-5 17h12z" fill="url(#gB)"/><circle cx="32" cy="38" r="19" fill="url(#gY)"/><circle cx="32" cy="38" r="14" fill="#fff" opacity=".28"/><path d="M32 27l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1-7.2-3.8-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="url(#gO)"/>${REFLET('M19 32c1-5 4-9 9-11', 3)}`,
  ),
  sym(
    'heart',
    `${OMBRE}<path d="M32 56C10 40 6 28 10 19c4-9 17-9 22 1 5-10 18-10 22-1 4 9 0 21-22 37z" fill="url(#gR)"/>${REFLET('M15 22c1-4 5-6 9-5', 3.4)}`,
  ),
  sym(
    'bed',
    `${OMBRE}<rect x="5" y="20" width="7" height="37" rx="3.5" fill="url(#gN)"/><rect x="52" y="30" width="7" height="27" rx="3.5" fill="url(#gN)"/><rect x="8" y="36" width="48" height="15" rx="5" fill="url(#gW)"/><rect x="25" y="33" width="31" height="17" rx="6" fill="url(#gP)"/><ellipse cx="18" cy="31" rx="10" ry="6.5" fill="#fff" stroke="#e4d9ee" stroke-width="1.6"/>${REFLET('M29 39h22', 2.6)}`,
  ),
  sym(
    'brush',
    `<ellipse cx="32" cy="59" rx="19" ry="3.2" fill="#3d0a24" opacity=".16"/><g transform="rotate(35 32 32)"><rect x="27" y="22" width="10" height="38" rx="5" fill="url(#gR)"/><rect x="23" y="5" width="18" height="19" rx="4.5" fill="url(#gB)"/><path d="M27 5V1M32 5V1M37 5V1" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M26 13h12" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/></g><circle cx="13" cy="14" r="4.6" fill="#cfe9ff" opacity=".9"/><circle cx="7" cy="26" r="3" fill="#cfe9ff" opacity=".8"/><circle cx="20" cy="6" r="2.4" fill="#cfe9ff" opacity=".8"/>`,
  ),
  sym(
    'drop',
    `${OMBRE}<path d="M32 4C32 4 11 27 11 40a21 21 0 0042 0C53 27 32 4 32 4z" fill="url(#gB)"/>${REFLET('M20 39c0 6 3 10 8 12', 3.4)}<ellipse cx="26" cy="30" rx="3" ry="5" transform="rotate(25 26 30)" fill="#fff" opacity=".45"/>`,
  ),
].join('');

/* Le sprite : à insérer une fois, au début de <body>. */
export const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${DEGRADES}</defs>${DESSINS}</svg>`;

/* Un dessin prêt à poser dans la page : une image, ou un dessin du sprite. */
export function ill(nom, classe = '') {
  const demande = A_LA_DEMANDE[nom];
  if (demande)
    return `<img class="ill raster ${classe}" src="${demande[0]}" data-repli="${demande[1]}" alt="" width="96" height="96" loading="lazy" decoding="async" draggable="false">`;
  const url = IMAGES[nom];
  if (url) {
    const fete = nom === 'owl-fete' ? ' fete' : '';
    return `<img class="ill raster ${classe}${fete}" src="${url}" alt="" width="96" height="96" decoding="async" draggable="false">`;
  }
  return `<svg class="ill ${classe}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="#i-${nom}"/></svg>`;
}
