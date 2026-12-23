/* La fiche à imprimer, pour un enfant qui suit son programme sur papier : un aperçu, puis l'impression du téléphone ou
   de l'ordinateur, qui sait aussi enregistrer un PDF. Rien n'est envoyé. */
import {pagesDeFiche} from '../../core/fiche.js';
import {plan} from '../../core/memorisation.js';
import {liste} from '../../core/plans.js';
import {NB, esc} from '../../core/texte.js';
import {dShort, dWeek, fmt} from '../../i18n/dates.js';
import {G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {NAMEX, vv} from '../../regles/libelles.js';
import {haName, sName} from '../../regles/taches.js';
import {kidName} from '../../state/enfant.js';
import {st} from '../../state/store.js';
import {ill} from '../components/illustrations.js';
import {$} from '../dom.js';
import {nomDuPlan} from './parent-plans.js';

const LARGEUR = 718; // une page A4 moins ses marges (190 mm), en pixels
const SOURATES_MAX = 12;
const DENSE = 10; // au-delà, des lignes plus basses et pas de notes, pour tenir sur une page

const CASE = '<i class="fcase"></i>';
const FAIT = `<i class="fcase">✓</i>`;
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

const ligne = (id, nom, note, cellules) => `<tr data-id="${esc(id)}">
  <th scope="row">${esc(nom)}${note ? `<small>${esc(note)}</small>` : ''}</th>
  ${cellules.map(c => `<td>${c}</td>`).join('')}</tr>`;
const enTete = ({
  d,
  rest,
}) => `<th scope="col" data-d="${d}">${esc(dWeek(d))}<b>${esc(fmt(d, {day: 'numeric'}))}</b>
  ${rest ? `<small>${L('Repos', 'راحة')}</small>` : ''}</th>`;

function page(jours, i, toutes, nomPlan) {
  const habitudes = st.ha ? st.ha.list : [];
  const lignes = st.s.tasks.map(id =>
    ligne(
      id,
      NAMEX(id),
      precision(id),
      jours.map(j => cellule(id, j)),
    ),
  );
  const lignesHabitudes = habitudes.map(h =>
    ligne(
      h.id,
      haName(h),
      '',
      jours.map(() => CASE),
    ),
  );
  const [debut, fin] = [jours[0].d, jours[jours.length - 1].d].map(dShort);
  const numero = L(`Page ${i + 1} sur ${toutes}`, `الصفحة ${i + 1} من ${toutes}`);
  const consigne = L(
    'Coche une case quand c’est fait.',
    G('ضعي علامة في الخانة عند الإنجاز.', 'ضع علامة في الخانة عند الإنجاز.'),
  );
  const dense = lignes.length + lignesHabitudes.length > DENSE;
  return `<article class="fp${dense ? ' dense' : ''}">
    <header>${ill('owl')}<div><h2>${esc(titreFiche())}</h2>
      <p>${esc(nomPlan)} · ${esc(debut)} – ${esc(fin)}</p></div><span>${numero}</span></header>
    <table><thead><tr><th>${L('Mes missions', 'مهامي')}</th>${jours.map(enTete).join('')}</tr></thead>
      <tbody>${lignes.join('')}</tbody>
      ${
        lignesHabitudes.length
          ? `<tbody><tr class="fsep"><th scope="rowgroup" colspan="${jours.length + 1}">${L('Mes habitudes', 'عاداتي')}</th></tr>${lignesHabitudes.join('')}</tbody>`
          : ''
      }
      <tbody>${ligne(
        'signature',
        L('Signature de Papa ou Maman', 'توقيع بابا أو ماما'),
        '',
        jours.map(() => ''),
      )}</tbody></table>
    <p class="fnote">${consigne}</p>${dense ? '' : notes(jours)}</article>`;
}

export const boutonFiche = () =>
  `<button class="btn2" data-act="fiche">${L('Imprimer le programme', 'طباعة البرنامج')}</button>`;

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
      <button class="btn" data-act="fiche-imp">${L('Imprimer ou enregistrer en PDF', 'طباعة أو حفظ PDF')}</button>
      <button class="lnk" data-act="fiche-fin">${L('Fermer', 'إغلاق')}</button></div>
    ${pages.map((jours, i) => page(jours, i, pages.length, nomPlan)).join('')}`;
  f.style.setProperty('--zoom', Math.min(1, (innerWidth - 24) / LARGEUR));
  f.hidden = false;
  f.scrollTop = 0;
  document.body.classList.add('imprime');
  /* le nom que le téléphone propose pour le fichier */
  titre = document.title;
  document.title = titreFiche();
  f.querySelector('[data-act="fiche-imp"]').focus({preventScroll: true});
}
export function fermerFiche() {
  const f = $('#fiche');
  if (f.hidden) return;
  f.hidden = true;
  f.innerHTML = '';
  document.body.classList.remove('imprime');
  document.title = titre;
  $('[data-act="fiche"]')?.focus({preventScroll: true});
}
