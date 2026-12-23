/* Le décor de la période (Ramadan, été, fin d'année…) : l'en-tête change, la couleur de l'enfant reste sur ses boutons. */
import {today} from '../core/dates.js';
import {chaqueAnnee, periodeDuJour, prochaineDate} from '../core/periodes.js';
import {NB, esc} from '../core/texte.js';
import {PERIODES} from '../data/periodes.js';
import {THEMES} from '../data/themes.js';
import {fmt} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';
import {st, store} from '../state/store.js';
import {ill} from './components/illustrations.js';
import {$, $$} from './dom.js';

export const periodeLe = d => PERIODES[periodeDuJour(PERIODES, store.deco, d)] || null;
/* « initial » annule les couleurs héritées de la page : une semaine hors période garde celles de l'enfant. */
export const couleursDePeriode = p =>
  `--per-h:${p ? p.couleurs[0] : 'initial'};--per-b:${p ? p.couleurs[1] : 'initial'}`;

const deux = ([fr, ar]) => L(fr, ar);
let affiche = null;
export function decorer() {
  const id = periodeDuJour(PERIODES, store.deco, today()),
    p = PERIODES[id],
    page = document.documentElement;
  const carte = $('#periode');
  carte.hidden = !p;
  carte.innerHTML = p ? `${ill(p.images[0])}<b>${deux(p.salut)}</b>${ill(p.images[1])}` : '';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', p ? p.couleurs[0] : (THEMES[st.s.theme] || THEMES.rasp).m);
  if (affiche === id) return;
  affiche = id;
  if (p) page.dataset.periode = id;
  else delete page.dataset.periode;
  ['--per-h', '--per-b'].forEach((nom, i) =>
    p ? page.style.setProperty(nom, p.couleurs[i]) : page.style.removeProperty(nom),
  );
  $$('.pdeco').forEach(e => e.remove());
  if (!p) return;
  const dessins = `<div class="pdeco" aria-hidden="true">${p.images.map(n => ill(n)).join('')}</div>`;
  $$('.view:not(#v-parent) > .band').forEach(e => e.insertAdjacentHTML('afterbegin', dessins));
}

/* ── Le réglage, dans l'espace parent ─────────────────────────────────────────────────────── */
const jourMois = d => fmt(d, {day: 'numeric', month: 'long'}).replace(/^1 /, L('1er ', '1 '));
function datesDe(p) {
  const prochaine = prochaineDate(p, today());
  if (!prochaine) return L('dates à venir', 'المواعيد لاحقًا');
  const [a, b] = prochaine.map(jourMois),
    an = prochaine[1].slice(0, 4);
  return chaqueAnnee(p)
    ? L(`du ${a} au ${b}, chaque année`, `من ${a} إلى ${b}، كل سنة`)
    : L(`du ${a} au ${b} ${an}`, `من ${a} إلى ${b} ${an}`);
}
export function carteDecor() {
  const maintenant = periodeLe(today());
  const teintes = Object.values(PERIODES).map(p => p.couleurs[0]);
  const toutes = `conic-gradient(${[...teintes, teintes[0]].join()})`;
  const choix = [
    ['auto', L('Automatique', 'تلقائي'), '#C2185B'],
    ['non', L('Aucun', 'بدون'), '#8A8790'],
    ...Object.entries(PERIODES).map(([id, p]) => [id, deux(p.n), p.couleurs[0]]),
  ];
  const aide = L(
    'L’en-tête et ses images changent selon la période, sur toute la tablette. Chaque enfant garde sa couleur sur ses ' +
      `boutons. «${NB}Automatique${NB}» suit les dates ci-dessous.`,
    'يتغيّر أعلى الشاشة وصوره حسب الفترة، على اللوحة كلها. ويحتفظ كل طفل بلونه على أزراره. ' +
      'يتبع خيار «تلقائي» المواعيد أدناه.',
  );
  const etat = L(
    `En ce moment${NB}: ${maintenant ? maintenant.n[0] : 'aucun décor'}`,
    `الآن: ${maintenant ? maintenant.n[1] : 'بدون زينة'}`,
  );
  return `<div class="card" id="c-deco"><h2 id="deco-t">${L('Décor de la période', 'زينة الفترة')}</h2>
    <p class="small">${aide}</p>
    <div class="ths deco" role="radiogroup" aria-labelledby="deco-t">${choix
      .map(
        ([id, nom, fond]) =>
          `<label class="th" style="--tm:${fond}"><input type="radio" name="p-deco" value="${id}"${
            store.deco === id ? ' checked' : ''
          }><span${id === 'auto' ? ` style="background:${toutes}"` : ''}></span><b>${esc(nom)}</b></label>`,
      )
      .join('')}</div>
    <p class="okm">${etat}</p>
    <ul class="bl">${Object.values(PERIODES)
      .map(p => `<li><b>${deux(p.n)}</b>${L(`${NB}: `, ': ')}${datesDe(p)}</li>`)
      .join('')}</ul></div>`;
}
