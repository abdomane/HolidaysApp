/* La fiche à imprimer, pour un enfant qui suit son programme sur papier : un aperçu, puis l'impression du téléphone ou
   de l'ordinateur, qui sait aussi enregistrer un PDF. Rien n'est envoyé. */
import {pagesDeFiche} from '../../core/fiche.js';
import {plan} from '../../core/memorisation.js';
import {liste} from '../../core/plans.js';
import {NB, esc} from '../../core/texte.js';
import {dShort, dWeek, fmt} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {NAMEX, vv} from '../../regles/libelles.js';
import {haName, sName, tIcon, tStyle} from '../../regles/taches.js';
import {IDS} from '../../data/programme.js';
import {CCOL} from '../../data/themes.js';
import {kidName} from '../../state/enfant.js';
import {st} from '../../state/store.js';
import {derriere} from '../components/fenetres.js';
import {ill} from '../components/illustrations.js';
import {$} from '../dom.js';
import {ic} from '../icones.js';
import {diplome, pageColoriage} from './fiche-jeux.js';
import {couleursDePeriode, periodeLe} from '../periode.js';
import {dessin} from './habitudes.js';
import {nomDuPlan} from './parent-plans.js';

const LARGEUR = 718; // une page A4 moins ses marges (190 mm), en pixels
const SOURATES_MAX = 12;
const DENSE = 10; // au-delà, des lignes plus basses et pas de notes, pour tenir sur une page

/* Comme dans l'application : une étoile par mission, une pièce d'or par habitude. L'enfant les colorie. */
const ETOILE = 'M12 2.6l2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 16.9l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z';
const etoile = plein =>
  `<svg class="fcase${plein ? ' plein' : ''}" viewBox="0 0 24 24"><path d="${ETOILE}"/></svg>`;
const CASE = etoile(false);
const FAIT = etoile(true);
const PIECE =
  '<svg class="fcase" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="6"/></svg>';
const ROND = '<svg class="fcase" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/></svg>';
/* La consigne ne parle de pièce d'or que si une habitude en donne. */
function consigneDe(habitudes) {
  if (habitudes.every(h => h.c > 0))
    return L(
      'Une mission faite : colorie son étoile. Une habitude faite : colorie sa pièce d’or.',
      'لكل مهمة منجزة نلوّن نجمة، ولكل عادة منجزة نلوّن عملة ذهبية.',
    );
  return habitudes.some(h => h.c > 0)
    ? L(
        'Une mission faite : colorie son étoile. Une habitude faite : colorie sa pièce d’or ou son rond.',
        'لكل مهمة منجزة نلوّن نجمة، ولكل عادة منجزة نلوّن عملتها الذهبية أو دائرتها.',
      )
    : L(
        'Une mission faite : colorie son étoile. Une habitude faite : colorie son rond.',
        'لكل مهمة منجزة نلوّن نجمة، ولكل عادة منجزة نلوّن دائرتها.',
      );
}
/* Une couleur par jour. */
const JOURS = ['rose', 'orange', 'ambre', 'lime', 'turq', 'bleu', 'vio'].map(c => CCOL[c][0]);
/* Les missions de départ ont une image ou un émoji ; les tâches libres gardent leur icône. */
const IMAGES = {
  h: () => ill('star'),
  j: () => ill('tree'),
  l: () => ill('book'),
  e: () => '✏️',
  a: () => '💬',
};
const image = id => (IMAGES[id] ? IMAGES[id]() : `<span class="fic">${ic(tIcon(id))}</span>`);
const couleurs = id =>
  IDS.includes(id) ? `--c:var(--${id});--t:var(--${id}-t);--cd:var(--${id}-d)` : tStyle(id);
const OR = `--c:${CCOL.ambre[0]};--t:${CCOL.ambre[1]};--cd:${CCOL.ambre[2]}`;
const FRISE = ['sprout', 'cake', 'rocket', 'trophy', 'gift', 'flower'];
const RIEN = '–';

function memorisation({row, done}) {
  const fait = done.includes('h');
  if (row.kind === 'learn')
    return `${fait ? FAIT : CASE}<small>${row.from === row.to ? row.from : L(`${row.from} à ${row.to}`, `${row.from} إلى ${row.to}`)}</small>`;
  const nom = row.kind === 'recit' ? L('Récitation', 'التسميع') : L('Révision', 'مراجعة');
  return `${fait ? FAIT : CASE}<small>${nom}</small>`;
}
function cellule(id, jour) {
  if (!jour.req.includes(id)) return RIEN;
  if (id === 'h') return memorisation(jour);
  return jour.done.includes(id) ? FAIT : CASE;
}
/* Ce que l'enfant doit savoir de la tâche, sans l'application. */
function precision(id) {
  const {mem, rev, goal} = st.s;
  if (id === 'h') return vv(mem.a, mem.b);
  if (id === 'l') return L(`${N(goal, 'h')} par jour`, `${N(goal, 'h')} كل يوم`);
  if (id !== 'j' || rev.auto) return '';
  const noms = rev.l.slice(0, SOURATES_MAX).map(sName).join(L(', ', '، '));
  return rev.l.length > SOURATES_MAX ? `${noms}…` : noms;
}

const titreFiche = () => L(`Mon programme – ${kidName(st)}`, `برنامج ${kidName(st)}`);
/* La tablette demande ces détails, qu'une case cochée ne dit pas. */
const notes = jours =>
  `<section class="fnotes"><h3>${L('À noter pour la tablette', 'ملاحظات للوحة')}</h3><p>${L(
    'Sourates révisées, histoires lues, pages écrites…',
    'السور المراجَعة، القصص المقروءة، الصفحات المكتوبة…',
  )}</p>${jours.map(({d}) => `<div>${esc(dShort(d))}</div>`).join('')}</section>`;

const ligne = (id, style, img, nom, note, cellules) => `<tr data-id="${esc(id)}" style="${style}">
  <th scope="row"><div><span class="fim" aria-hidden="true">${img}</span><span>${esc(nom)}${
    note ? `<small>${esc(note)}</small>` : ''
  }</span></div></th>
  ${cellules.map(c => `<td>${c}</td>`).join('')}</tr>`;
const enTete = (
  {d, rest},
  i,
) => `<th scope="col" data-d="${d}" style="--c:${JOURS[i]}">${esc(dWeek(d))}<b>${esc(fmt(d, {day: 'numeric'}))}</b>
  ${rest ? `<small>☀️ ${L('Repos', 'راحة')}</small>` : ''}</th>`;

function page(jours, i, toutes, nomPlan) {
  const periode = periodeLe(jours[0].d);
  const habitudes = st.ha ? st.ha.list : [];
  const lignes = st.s.tasks.map(id =>
    ligne(
      id,
      couleurs(id),
      image(id),
      NAMEX(id),
      precision(id),
      jours.map(j => cellule(id, j)),
    ),
  );
  const lignesHabitudes = habitudes.map(h =>
    ligne(
      h.id,
      OR,
      dessin(h),
      haName(h),
      '',
      jours.map(() => (h.c ? PIECE : ROND)),
    ),
  );
  const [debut, fin] = [jours[0].d, jours[jours.length - 1].d].map(dShort);
  const numero = L(`Semaine ${i + 1} sur ${toutes}`, `الأسبوع ${i + 1} من ${toutes}`);
  const consigne = consigneDe(habitudes);
  const dense = lignes.length + lignesHabitudes.length > DENSE;
  return `<article class="fp${dense ? ' dense' : ''}" style="${couleursDePeriode(periode)}">
    <header>${ill('owl')}<div><h2>${esc(titreFiche())}</h2>
      <p>${esc(nomPlan)} · ${esc(debut)} – ${esc(fin)}</p></div><span>${numero}</span>${ill('star')}</header>
    <p class="fnote">${consigne}</p>
    <table><thead><tr><th>${L('Mes missions', 'مهامي')}</th>${jours.map(enTete).join('')}</tr></thead>
      <tbody>${lignes.join('')}</tbody>
      ${
        lignesHabitudes.length
          ? `<tbody><tr class="fsep"><th scope="rowgroup" colspan="${jours.length + 1}">${L('Mes habitudes', 'عاداتي')}</th></tr>${lignesHabitudes.join('')}</tbody>`
          : ''
      }
      <tbody>${ligne(
        'signature',
        '',
        '✍️',
        L('Signature de Papa ou Maman', 'توقيع بابا أو ماما'),
        '',
        jours.map(() => ''),
      )}</tbody></table>
    ${dense ? '' : notes(jours)}<div class="ffrise" aria-hidden="true">${(periode ? periode.frise : FRISE).map(n => ill(n)).join('')}</div></article>`;
}

export const boutonFiche = () =>
  `<button class="btn2" data-act="fiche" aria-label="${L('Imprimer le programme', 'طباعة البرنامج')}">${ic('imprimer')}${L('Imprimer', 'طباعة')}</button>`;

let titre = '';
export function ouvrirFiche() {
  const pages = pagesDeFiche(st, plan(st));
  if (!pages.length) return;
  const nomPlan = nomDuPlan(
    st,
    liste(st).findIndex(v => v.s.pid === st.s.pid),
  );
  const aide = L(
    `Pour garder ou envoyer le fichier, choisissez «${NB}Enregistrer en PDF${NB}» dans la fenêtre d’impression.`,
    'للاحتفاظ بالملف أو إرساله، اختاروا «حفظ بتنسيق PDF» في نافذة الطباعة.',
  );
  const depart = L(
    `Avant d’imprimer, notez dans l’application les jours déjà faits${NB}: la fiche part de ce qui y est coché.`,
    'قبل الطباعة، سجّلوا في التطبيق الأيام المنجزة: تعتمد الورقة على ما سُجِّل فيه.',
  );
  const f = $('#fiche');
  f.innerHTML = `<div class="fbar"><h2 id="fi-t">${L('Programme à imprimer', 'برنامج للطباعة')}</h2>
      <p>${aide}</p><p>${depart}</p>
      <label class="chk"><input type="checkbox" id="fi-jeux" checked>${L(
        'Ajouter les coloriages et le diplôme',
        'إضافة صفحات التلوين وشهادة التقدير',
      )}</label>
      <label class="chk"><input type="checkbox" id="fi-couleur" checked>${L('Imprimer en couleurs', 'طباعة بالألوان')}</label>
      <button class="btn" data-act="fiche-imp">${L('Imprimer ou enregistrer en PDF', 'طباعة أو حفظ PDF')}</button>
      <button class="lnk" data-act="fiche-fin">${L('Fermer', 'إغلاق')}</button></div>
    ${pages.map((jours, i) => page(jours, i, pages.length, nomPlan) + pageColoriage(jours, i + (periodeLe(pages[0][0].d)?.coloriage || 0))).join('')}
    ${diplome(st.s.end)}`;
  /* hors de l'écran, une image « paresseuse » manquerait sur le papier */
  for (const img of f.querySelectorAll('img')) img.loading = 'eager';
  f.style.setProperty('--zoom', Math.min(1, (innerWidth - 24) / LARGEUR));
  f.classList.remove('sans-jeux', 'gris');
  f.hidden = false;
  derriere(true);
  f.scrollTop = 0;
  document.body.classList.add('imprime');
  /* le nom que le téléphone propose pour le fichier */
  titre = document.title;
  document.title = titreFiche();
  f.querySelector('[data-act="fiche-imp"]').focus({preventScroll: true});
}
export const choisirJeux = oui => $('#fiche').classList.toggle('sans-jeux', !oui);
export const choisirCouleur = oui => $('#fiche').classList.toggle('gris', !oui);
export function fermerFiche() {
  const f = $('#fiche');
  if (f.hidden) return;
  f.hidden = true;
  derriere(false);
  f.innerHTML = '';
  document.body.classList.remove('imprime');
  document.title = titre;
  $('[data-act="fiche"]')?.focus({preventScroll: true});
}
