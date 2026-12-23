/* Dessins à colorier de la fiche à imprimer : des traits noirs sur fond blanc, un par semaine. */
const etoile = (x, y, r) => {
  const p = Array.from({length: 10}, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.48 : r;
    return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  });
  return `<path d="M${p.join('L')}Z"/>`;
};
const nuage = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-60 30a28 28 0 0 1 2-56 40 40 0 0 1 74-14 32 32 0 0 1 42 34
  20 20 0 0 1 0 36z"/>`;
const rond = (x, y, r, plus = '') => `<circle cx="${x}" cy="${y}" r="${r}"${plus}/>`;
const NOIR = ' fill="#222"';
const TRAIT = ' fill="none"';
/* Le même dessin, retourné autour de l'axe vertical du milieu (largeur 600). */
const miroir = d => `${d}<g transform="matrix(-1 0 0 1 600 0)">${d}</g>`;
const poisson = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M95 0l70-55q-14 55 0 110z"/><path d="M-20-62q40-50 80-20l-20 40z"/><path d="M-10 62q20 40 60 24l-20-40z"/>
  <path d="M-120 0Q-60-85 30-62 90-40 112 0 90 40 30 62-60 85-120 0z"/><path${TRAIT} d="M-45-66q34 66 0 132"/>
  <path${TRAIT} d="M0-30q18 15 0 30 18 15 0 30M38-30q18 15 0 30 18 15 0 30M-104 14q18 16 34 4"/>
  ${rond(-78, -14, 13)}${rond(-80, -14, 5, NOIR)}</g>`;

const hibou = `${miroir(`<path d="M160 345C85 395 88 520 168 560 190 480 188 410 160 345z"/>
  <path${TRAIT} d="M122 440q24 14 48 0M126 485q22 14 46 0"/>`)}
  <ellipse cx="300" cy="405" rx="150" ry="185"/><ellipse cx="300" cy="455" rx="96" ry="118"/>
  <path${TRAIT} d="M240 410q15 22 30 0 15 22 30 0 15 22 30 0 15 22 30 0M225 450q15 22 30 0 15 22 30 0 15 22 30 0
  15 22 30 0 15 22 30 0M240 490q15 22 30 0 15 22 30 0 15 22 30 0 15 22 30 0"/>
  ${miroir(`${rond(240, 312, 60)}${rond(240, 312, 36)}${rond(246, 312, 17, NOIR)}`)}
  <path d="M300 335l24 26-24 36-24-36z"/>
  <path d="M212 190v52q88 40 176 0v-52z"/><path d="M300 95l178 72-178 72-178-72z"/>
  <path${TRAIT} d="M300 167q90 0 158 26v60"/><path d="M446 253h24l8 48h-40z"/>
  ${miroir(`<path d="M300 610C250 575 175 575 120 592v92c55-17 130-17 180 14z"/>
  <path${TRAIT} d="M150 618q60-14 120 8M150 646q60-14 120 8"/>`)}
  ${etoile(80, 110, 38)}${etoile(525, 100, 30)}${etoile(70, 330, 24)}${etoile(535, 380, 36)}${etoile(60, 560, 26)}
  ${etoile(545, 560, 24)}`;

const fusee = `${miroir('<path d="M214 330C140 372 132 450 148 520l84-58z"/>')}
  <path d="M252 462C225 545 275 565 300 640c25-75 75-95 48-178z"/><path d="M276 470q-10 50 24 90 34-40 24-90z"/>
  <path d="M300 80C385 165 405 300 384 440H216C195 300 215 165 300 80z"/>
  <path${TRAIT} d="M231 205q69 28 138 0M210 390q90 26 180 0"/>
  ${rond(300, 295, 54)}${rond(300, 295, 36)}<path d="M246 440h108v26H246z"/>
  <g transform="rotate(-20 110 170)"><ellipse cx="110" cy="170" rx="98" ry="28"/>
  <ellipse cx="110" cy="170" rx="74" ry="15"/>${rond(110, 170, 52)}
  <path d="M12 170a98 28 0 0 0 196 0h-24a74 15 0 0 1-148 0z"/></g>
  ${rond(505, 520, 62)}${rond(485, 500, 14)}${rond(526, 540, 18)}${rond(525, 490, 8)}
  ${rond(490, 130, 40)}${rond(478, 120, 9)}${rond(502, 142, 12)}
  ${etoile(420, 230, 24)}${etoile(80, 330, 28)}${etoile(190, 70, 20)}${etoile(540, 300, 32)}${etoile(60, 500, 24)}
  ${nuage(130, 650, 1.3)}${nuage(300, 670, 1.2)}${nuage(470, 655, 1.3)}`;

const petale = a => `<ellipse cx="300" cy="140" rx="48" ry="72" transform="rotate(${a} 300 250)"/>`;
const tulipe = (x, y) => `<path${TRAIT} d="M${x} ${y}V660"/><path d="M${x} 640q-44-8-46-60 40 6 46 60z"/>
  <path d="M${x - 32} ${y - 60}l16 22 16-30 16 30 16-22v36a32 32 0 0 1-64 0z"/>`;
const jardin = `<path d="M288 340h24v310h-24z"/><path d="M312 520c30-80 100-90 140-80-10 60-70 100-140 80z"/>
  <path d="M288 570c-30-80-100-90-140-80 10 60 70 100 140 80z"/>
  ${[0, 45, 90, 135, 180, 225, 270, 315].map(petale).join('')}${rond(300, 250, 62)}
  ${rond(278, 238, 7, NOIR)}${rond(322, 238, 7, NOIR)}<path${TRAIT} d="M272 265q28 30 56 0"/>
  ${rond(530, 80, 44)}<path${TRAIT} d="M530 22V4M572 122l14 14M588 80h12M572 38l14-14M488 38l-14-14M472 80h-20M488 122l-14 14
  M530 138v18"/>
  <g transform="translate(6 -34) scale(0.8) rotate(-18 90 190)"><path d="M90 190C50 110-10 130 20 180-10 220 40 260 90 200z"/>
  <path d="M90 190c40-80 100-60 70-10 30 40-20 80-70 20z"/>${rond(45, 165, 12)}${rond(135, 165, 12)}
  <ellipse cx="90" cy="195" rx="9" ry="40"/><path${TRAIT} d="M86 156q-6-24-22-28M94 156q6-24 22-28"/></g>
  ${tulipe(80, 520)}${tulipe(520, 510)}
  <g transform="translate(-24 0)"><ellipse cx="420" cy="610" rx="44" ry="34"/><path${TRAIT} d="M420 576v68"/>${rond(470, 606, 16)}
  ${rond(400, 600, 7, NOIR)}${rond(440, 598, 7, NOIR)}${rond(404, 624, 7, NOIR)}${rond(438, 624, 7, NOIR)}</g>
  <path d="M150 620h40v44h-40z"/><path d="M110 622a60 52 0 0 1 120 0z"/>${rond(150, 596, 10)}${rond(188, 600, 12)}
  <path d="M0 700v-46l20 20 20-34 22 34 20-30 22 32 22-34 20 34 22-28 22 30 20-34 22 34 22-30 20 30 22-34 22 34 20-28
  22 28 22-34 20 34 22-30 22 30 20-34 22 34 22-30 20 30 22-34 24 32 22-30v58z"/>`;

const fenetre = (x, y) => `<path d="M${x - 14} ${y + 24}v-24a14 16 0 0 1 28 0v24z"/>`;
const minaret = `<path d="M70 690V430h52v260z"/><path d="M58 430h76v-22H58z"/><path d="M72 408v-52h48v52z"/>
  <path d="M66 356q30-20 30-60 0 40 30 60z"/>${rond(96, 286, 8)}${fenetre(96, 500)}${fenetre(96, 580)}`;
const lune = `<path d="M250 50A140 140 0 1 0 250 316 134 134 0 0 1 250 50z"/>
  <g transform="translate(-52 0)"><path${TRAIT} d="M440 0v70"/>${rond(440, 84, 14)}<path d="M396 140q44-60 88 0z"/><path d="M380 140h120v22H380z"/>
  <path d="M390 162h100l22 110-34 60h-76l-34-60z"/><path d="M440 188q34 30 34 76l-34 44-34-44q0-46 34-76z"/>
  ${etoile(440, 252, 22)}<path d="M396 332h88v20h-88z"/><path d="M440 352l14 34-14 22-14-22z"/></g>
  ${miroir(minaret)}<path d="M160 690V530h280v160z"/><path d="M180 530C170 440 270 420 300 360c30 60 130 80 120 170z"/>
  <path${TRAIT} d="M300 360v-22"/>${rond(300, 330, 8)}<path d="M262 690v-80q0-34 38-54 38 20 38 54v80z"/>
  ${fenetre(210, 610)}${fenetre(390, 610)}<path${TRAIT} d="M176 556h248"/>
  ${etoile(290, 70, 28)}${etoile(500, 190, 24)}${etoile(560, 90, 26)}${etoile(560, 270, 20)}${etoile(200, 370, 18)}
  ${etoile(40, 350, 22)}`;

const algue = x => `<path d="M${x} 690c-30-50 26-70 0-120s20-70 6-110c44 40 10 70 24 110s14 70 6 120z"/>`;
const mer = `<path d="M180 104h240l-44 64H224z"/><path d="M296 104V10l96 78z"/><path d="M282 104V30l-62 60z"/>
  <path${TRAIT} d="M0 168q25-26 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0"/>
  ${poisson(300, 340, 1.35)}${poisson(172, 520, 0.6)}
  <g transform="matrix(-1 0 0 1 600 0)">${poisson(100, 214, 0.42)}${poisson(155, 550, 0.46)}</g>
  ${algue(40)}${algue(530)}${algue(330)}
  ${etoile(210, 640, 52)}${rond(198, 634, 5, NOIR)}${rond(222, 634, 5, NOIR)}<path${TRAIT} d="M198 650q12 12 24 0"/>
  <path d="M400 672a50 50 0 0 1 100 0q-50 24-100 0z"/><path${TRAIT} d="M450 682v-58M434 680l-16-44M466 680l16-44"/>
  ${rond(90, 330, 14)}${rond(112, 290, 9)}${rond(80, 260, 18)}${rond(560, 400, 12)}${rond(540, 360, 18)}${rond(566, 326, 9)}
  <path${TRAIT} d="M0 696q150-20 300-4t300-2"/>`;

const sapin = (x, y) =>
  `<path d="M${x - 8} ${y}h16v26h-16z"/><path d="M${x} ${y - 110}l34 50h-16l26 60h-88l26-60h-16z"/>`;
const ballon = `<path d="M0 640L130 430l80 110 60-40 110 90 90-110 130 150z"/>
  <path d="M96 484l34-54 38 52-24 12-20-14zM442 514l28-34 32 37-18 12-16-14z"/>
  <path d="M0 700v-70q150-60 300-10t300-10v90z"/>
  <path d="M300 40C160 40 130 180 190 270q40 60 70 90h80q30-30 70-90C470 180 440 40 300 40z"/>
  <path${TRAIT} d="M300 40C230 90 230 270 276 360M300 40c70 50 70 230 24 320"/>
  <path d="M155 170l36 34 36-34 36 34 37-34 37 34 36-34 36 34 36-34 1 46-37 34-36-34-36 34-37-34-37 34-36-34-36 34-37-34z"/>
  <path${TRAIT} d="M262 360l10 50M338 360l-10 50M300 360v50"/><path d="M258 410h84l-10 62h-64z"/>
  <path d="M252 404h96v16h-96z"/><path${TRAIT} d="M264 440h72"/>
  ${nuage(90, 110, 1)}${nuage(510, 200, 1.1)}${nuage(80, 330, 0.7)}${rond(530, 70, 36)}
  <path${TRAIT} d="M440 330q14-20 26 0 14-20 26 0M500 370q10-16 20 0 10-16 20 0M120 220q10-16 20 0"/>
  <path d="M420 590h100v80H420z"/><path d="M405 592l65-60 65 60z"/><path d="M456 670v-44h28v44z"/>
  ${sapin(90, 640)}${sapin(170, 660)}${sapin(570, 650)}`;

const DESSINS = [hibou, fusee, jardin, lune, mer, ballon];
/* Le dessin de la semaine n° i : ils tournent, donc pas deux fois le même d'affilée. */
export const coloriage = i =>
  `<svg class="colo" viewBox="0 0 600 700" aria-hidden="true" focusable="false">${DESSINS[i % DESSINS.length]}</svg>`;
