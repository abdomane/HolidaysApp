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
import gateau from '../../assets/a-la-demande/gateau.webp';
import arbre from '../../assets/a-la-demande/arbre.webp';
import de from '../../assets/a-la-demande/de.webp';
import lit from '../../assets/a-la-demande/lit.webp';
import brosse from '../../assets/a-la-demande/brosse.webp';
import goutte from '../../assets/a-la-demande/goutte.webp';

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
  cake: [gateau, '🎂'],
  tree: [arbre, '🌳'],
  dice: [de, '🎲'],
  bed: [lit, '🛏️'],
  brush: [brosse, '🪥'],
  drop: [goutte, '💧'],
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
    'medal',
    `${OMBRE}<path d="M17 4h12l5 17H22zM47 4H35l-5 17h12z" fill="url(#gB)"/><circle cx="32" cy="38" r="19" fill="url(#gY)"/><circle cx="32" cy="38" r="14" fill="#fff" opacity=".28"/><path d="M32 27l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1-7.2-3.8-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="url(#gO)"/>${REFLET('M19 32c1-5 4-9 9-11', 3)}`,
  ),
  sym(
    'heart',
    `${OMBRE}<path d="M32 56C10 40 6 28 10 19c4-9 17-9 22 1 5-10 18-10 22-1 4 9 0 21-22 37z" fill="url(#gR)"/>${REFLET('M15 22c1-4 5-6 9-5', 3.4)}`,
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
