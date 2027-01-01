/* Le programme que le parent compose : l'étape « Son programme » à la création d'un enfant, et la fenêtre qui demande
   une sourate quand la mémorisation ou la révision est ajoutée à un plan qui n'en a pas (core/choix-sourates.js).
   Rien n'est choisi d'avance. Rien n'est enregistré ici : le choix est rendu à `suite`. */
import {JUZ} from '../../data/juz.js';
import {IDEAS, IDS, MAXT, MAXV} from '../../data/programme.js';
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {revisionNeuve} from '../../core/choix-sourates.js';
import {span} from '../../core/dates.js';
import {recit} from '../../core/memorisation.js';
import {rng} from '../../core/outils.js';
import {ajouterTache, basculerSourates} from '../../core/plan-modifs.js';
import {NB, esc, wj} from '../../core/texte.js';
import {dLow} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {freeCol, sName, tColor, tIcon, tName} from '../../regles/taches.js';
import {$, focusKey} from '../dom.js';
import {ic} from '../icones.js';
import {closeSheet, openSheet, toast} from './fenetres.js';
import {TROP_DE_VERSETS, compteDesVersets, lireSourate} from './sourate-a-memoriser.js';
import {REFUS_TACHE} from './tache-libre.js';

/* La fenêtre ouverte. quoi : les sourates demandées seules (« h », « j »), absent pour tout le programme ;
   s : les tâches choisies ; mem et l : la sourate et la liste à réviser, rien tant que le parent n'a pas choisi ;
   per, start, end : le rythme et les dates du plan ; suite, retour, reprendre : ce qui se passe ensuite. */
let etape = null,
  garde = null; // les choix laissés en revenant à la fiche

const rien = () => ({s: {tasks: [], cust: {}}, mem: null, l: []});
const voulue = id => (etape.quoi || etape.s.tasks).includes(id);

/* ——— Les sourates ——— */

const options = choisie =>
  SFR.map(
    (f, i) =>
      `<option value="${i + 1}"${i + 1 === choisie ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`,
  ).join('');
function recitation({start, end}) {
  const r = recit(span(start, end));
  return L(
    `Récitation prévue ${r.length > 1 ? 'le week-\u2060end du ' : 'le '}${dLow(r[0])}.`,
    `التسميع مقرّر يوم ${dLow(r[0])}.`,
  );
}
function blocSourate() {
  const {mem, per} = etape;
  const verset = (id, titre, v) => `<div><label class="lab" for="${id}">${titre}</label>
    <input class="in" id="${id}" type="number" inputmode="numeric" min="1" max="${SCN[mem.n - 1]}" value="${v}"></div>`;
  const versets = mem
    ? `<div class="two">${verset('pg-a', L('Du verset', 'من الآية'), mem.a)}
        ${verset('pg-b', L('Au verset', 'إلى الآية'), mem.b)}</div>
      <p class="note" id="pg-note">${compteDesVersets(mem, per)}</p><p class="note">${recitation(etape)}</p>`
    : '';
  return `<div class="pg-choix"><label class="lab" for="pg-s">${L('Sourate à mémoriser', 'السورة المراد حفظها')}</label>
    <select class="in" id="pg-s">${
      mem ? '' : `<option value="" selected>${L('Choisissez une sourate', 'اختاروا سورة')}</option>`
    }${options(mem?.n)}</select>${versets}</div>`;
}
/* Les noms tant qu'ils sont peu nombreux, sinon leur nombre. */
function choisies(l) {
  if (!l.length) return L('Aucune sourate choisie.', 'لم تُختر أي سورة.');
  return l.length > 5 ? N(l.length, 's') : esc(l.map(sName).join(L(', ', '، ')));
}
function blocRevision() {
  const {l, plage = [112, 114], deplie} = etape;
  const juz = JUZ.map(
    ([k, f, a, lo, hi]) =>
      `<button class="chip" type="button" data-act="pg-juz" data-k="${k}"
        aria-pressed="${rng(lo, hi).every(n => l.includes(n))}">${L(f, a)}</button>`,
  );
  const cases = SFR.map((f, i) => {
    const oui = l.includes(i + 1);
    return `<button class="sp${oui ? ' on' : ''}" type="button" data-act="pg-sou" data-n="${i + 1}"
      aria-pressed="${oui}"><b>${i + 1}</b>${esc(L(f, SAR[i]))}</button>`;
  });
  const bouton = (v, classe, texte) =>
    `<button class="btn2${classe}" type="button" data-act="pg-plage" data-v="${v}">${texte}</button>`;
  return `<div class="pg-choix"><p class="lab">${L('Sourates à réviser', 'السور المراد مراجعتها')}</p>
    <div class="chips">${juz.join('')}</div><p class="note" id="pg-l">${choisies(l)}</p>
    <details class="pick" id="pg-pick"${deplie ? ' open' : ''}>
      <summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary>
      <div class="rgl"><label>${L('De', 'من')}<select class="in" id="pg-de">${options(plage[0])}</select></label>
        <label>${L('à', 'إلى')}<select class="in" id="pg-fin">${options(plage[1])}</select></label>
        ${bouton(1, ' main', L('Ajouter la plage', 'إضافة المجموعة'))}
        ${bouton(-1, '', L('Retirer la plage', 'إزالة المجموعة'))}</div>
      <div class="pg2">${cases.join('')}</div></details></div>`;
}

/* ——— Les missions ——— */

const PRECISIONS = {
  h: () => L('Une sourate, verset par verset', 'سورة، آية بعد آية'),
  j: () => L('Des sourates déjà apprises', 'سور سبق حفظها'),
};
function mission(id) {
  const oui = voulue(id),
    precision = PRECISIONS[id] ? `<small>${PRECISIONS[id]()}</small>` : '';
  const bouton = `<button class="tk pgm" type="button" data-act="pg-tk" data-id="${id}" aria-pressed="${oui}"
    style="--c:${tColor(id)}"><span class="ico2">${ic(tIcon(id))}</span>
    <span><b>${esc(tName(id))}</b>${precision}</span><span class="pgc">${oui ? ic('check') : ''}</span></button>`;
  return bouton + (oui && id === 'h' ? blocSourate() : oui && id === 'j' ? blocRevision() : '');
}
const deLIdee = cle => Object.keys(etape.s.cust).find(id => etape.s.cust[id].k === cle);
function autresTaches() {
  const {s} = etape;
  const idees = IDEAS.map(
    ([k, f, a]) =>
      `<button class="chip" type="button" data-act="pg-idee" data-k="${k}" aria-pressed="${!!deLIdee(k)}">${esc(L(f, a))}</button>`,
  );
  const libres = Object.keys(s.cust)
    .filter(id => !s.cust[id].k)
    .map(
      id =>
        `<button class="chip" type="button" data-act="pg-tk" data-id="${esc(id)}" aria-pressed="true">${esc(tName(id, {s}))}</button>`,
    );
  return `<p class="lab">${L('Autres idées', 'أفكار أخرى')}</p><div class="chips">${idees.concat(libres).join('')}</div>`;
}
const vif = () =>
  etape.quoi
    ? (voulue('h') ? blocSourate() : '') + (voulue('j') ? blocRevision() : '')
    : `<div class="tkl">${IDS.map(mission).join('')}</div>${autresTaches()}`;
const tacheLibre = () =>
  `<label class="lab" for="pg-nom">${L('Ou écrivez une tâche', 'أو اكتبوا مهمة')}</label>
  <div class="pgl"><input class="in" id="pg-nom" dir="auto" maxlength="40" autocomplete="off">
    <button class="btn2" type="button" data-act="pg-libre">${L('Ajouter', 'إضافة')}</button></div>`;

/* ——— La fenêtre ——— */

/* Ce qui est écrit dans les champs rejoint le brouillon avant qu'il soit redessiné. */
function lire() {
  if ($('#pg-s')?.value) etape.mem = lireSourate('pg');
  if (!$('#pg-pick')) return;
  etape.deplie = $('#pg-pick').open;
  etape.plage = [Number($('#pg-de').value), Number($('#pg-fin').value)];
}
function redessiner() {
  const ici = document.activeElement,
    cle = $('#pg-vif').contains(ici) && focusKey(ici),
    haut = $('#pg-pick .pg2')?.scrollTop;
  $('#pg-vif').innerHTML = vif();
  if (haut && $('#pg-pick .pg2')) $('#pg-pick .pg2').scrollTop = haut;
  if (cle) ($(`#pg-vif ${cle}`) || $('#sht')).focus({preventScroll: true});
}
const ouvrir = (html, options) => openSheet(`<form id="pg" novalidate>${html}</form>`, options);
/* À la création d'un enfant. prenom : peut être vide ; aide : une ligne de plus sous le titre ; bouton : son texte ;
   reprendre : {nom, suite}, le programme d'un autre enfant ; verrou : la fenêtre ne se ferme pas.
   suite reçoit {tasks, cust, mem, rev} ; mem et rev sont absents sans la mission concernée. */
export function composerProgramme({prenom, aide = '', bouton, reprendre, verrou, ...opts}) {
  etape = {...rien(), per: 3, ...garde, ...opts, reprendre};
  garde = null;
  /* ni « de » ni « que » devant le prénom : il faudrait les élider devant une voyelle */
  const titre = prenom
    ? L(`${esc(prenom)}${NB}: son programme`, `برنامج ${esc(prenom)}`)
    : L('Son programme', 'برنامج الطفل');
  const copie = reprendre
    ? `<button class="btn2 pgr" type="button" data-act="pg-reprendre">${L(
        `Même programme que pour ${esc(reprendre.nom)}`,
        `اعتماد برنامج ${esc(reprendre.nom)}`,
      )}</button>`
    : '';
  ouvrir(
    `<button class="lnk choix-r" type="button" data-act="pg-retour">${L('Retour', 'رجوع')}</button>
    <h2 id="sht" tabindex="-1" data-focus>${titre}</h2>
    <p class="lead">${L(
      'Choisissez au moins une mission. Vous pourrez tout changer ensuite dans l’Espace parent.',
      'اختاروا مهمة واحدة على الأقل. يمكنكم تغيير كل شيء لاحقًا في ركن الوالدين.',
    )}${aide ? ` ${aide}` : ''}</p>${copie}<div id="pg-vif">${vif()}</div>${tacheLibre()}
    <button class="btn" type="submit">${bouton}</button>`,
    {lock: verrou},
  );
}
/* La ligne d'aide qui rappelle des dates que la fiche n'a pas demandées. */
export const aideDates = ({start, end}) =>
  L(`Dates${NB}: du ${dLow(start)} au ${dLow(end)}.`, `التواريخ: من ${dLow(start)} إلى ${dLow(end)}.`);
/* Les sourates seules. quoi : ce que aChoisir a rendu ; plan : {per, start, end} ; suite reçoit {mem, rev} ;
   annuler : à la place de fermer la fenêtre. */
export function demanderSourates({quoi, plan: {per, start, end}, suite, annuler}) {
  etape = {...rien(), quoi, per, start, end, suite, retour: annuler || (() => closeSheet(false))};
  const titre =
    quoi.length > 1
      ? L('Sourates de ce plan', 'سور هذه الخطة')
      : quoi[0] === 'h'
        ? L(`Quelle sourate mémoriser${NB}?`, 'أي سورة للحفظ؟')
        : L(`Quelles sourates réviser${NB}?`, 'أي سور للمراجعة؟');
  ouvrir(
    `<h2 id="sht" tabindex="-1" data-focus>${titre}</h2><div id="pg-vif">${vif()}</div>
    <button class="btn" type="submit">${L('Valider', 'تأكيد')}</button>
    <button class="lnk" type="button" data-act="pg-retour">${L('Annuler', 'إلغاء')}</button>`,
    {sansCroix: !!annuler},
  );
}

/* ——— Les gestes ——— */

const plein = () => etape.s.tasks.length >= MAXT && (toast(REFUS_TACHE.trop()), true);
function ajouterLibre({t, k = '', ic: dessin = 'star', col = ''}) {
  if (plein()) return false;
  const {s} = etape;
  /* deux tâches ajoutées au même instant gardent chacune leur identifiant */
  let n = Date.now();
  while (s.cust['c' + n.toString(36)]) n++;
  const couleur = freeCol(col, {s});
  ajouterTache(s, 'c' + n.toString(36), {t, ic: dessin, col: couleur, note: false, lg: '', k});
  return true;
}
function oter(id) {
  const {s} = etape;
  s.tasks = s.tasks.filter(x => x !== id);
  delete s.cust[id];
}
/* La tâche écrite dans le champ rejoint la liste. Faux si elle n'a pas pu. */
function ecrite() {
  const champ = $('#pg-nom'),
    t = champ?.value.trim().slice(0, 40);
  if (!t) return true;
  if (!ajouterLibre({t})) return false;
  champ.value = '';
  return true;
}
const geste = agir => b => {
  lire();
  agir(b.dataset);
  redessiner();
};
const reviser = (ns, oui) => {
  etape.l = basculerSourates(etape.l, ns, oui).sort((a, b) => b - a);
};
export const GESTES_DEPART = {
  'pg-tk': geste(({id}) => {
    if (etape.s.tasks.includes(id)) oter(id);
    else if (!plein()) etape.s.tasks.push(id);
  }),
  'pg-idee': geste(({k}) => {
    const deja = deLIdee(k);
    if (deja) return oter(deja);
    const [cle, t, , dessin, col] = IDEAS.find(i => i[0] === k);
    ajouterLibre({t, k: cle, ic: dessin, col});
  }),
  'pg-libre': geste(() => {
    if (!$('#pg-nom').value.trim()) toast(REFUS_TACHE.nom());
    else ecrite();
    $('#pg-nom').focus({preventScroll: true});
  }),
  'pg-juz': geste(({k}) => {
    const [, , , lo, hi] = JUZ.find(j => String(j[0]) === k);
    reviser(rng(lo, hi));
  }),
  'pg-sou': geste(({n}) => reviser([Number(n)])),
  'pg-plage': geste(({v}) => {
    const [a, b] = [...etape.plage].sort((x, y) => x - y);
    reviser(rng(a, b), v > 0);
  }),
  'pg-reprendre': () => etape.reprendre.suite(),
  'pg-retour': () => etape.retour(),
};
export function choisirSourate() {
  const n = Number($('#pg-s').value);
  if (!SCN[n - 1]) return;
  lire();
  etape.mem = {n, a: 1, b: Math.min(SCN[n - 1], MAXV)}; // toute la sourate, ou ses 60 premiers versets
  redessiner();
}
export function noterVersets() {
  $('#pg-note').textContent = compteDesVersets(lireSourate('pg'), etape.per);
}
/* De retour à la fiche, les choix restent pour la suite. */
export function garderProgramme() {
  lire();
  const {s, mem, l} = etape;
  garde = {s, mem, l};
}
export const oublierProgramme = () => (garde = null);

/* Ce qui manque encore : [le message, où le corriger], ou rien. */
function manque() {
  const {s, mem, l, quoi} = etape;
  if (!quoi && !s.tasks.length)
    return [L('Choisissez au moins une mission.', 'اختاروا مهمة واحدة على الأقل.'), '#pg .pgm'];
  if (voulue('h') && !mem)
    return [L('Choisissez la sourate à mémoriser.', 'اختاروا السورة المراد حفظها.'), '#pg-s'];
  if (voulue('h') && mem.trop) return [TROP_DE_VERSETS(), '#pg-b'];
  if (voulue('j') && !l.length)
    return [
      L('Choisissez au moins une sourate à réviser.', 'اختاروا سورة واحدة على الأقل للمراجعة.'),
      '#pg [data-act="pg-juz"]',
    ];
  return null;
}
export function validerProgramme() {
  lire();
  if (!ecrite()) return;
  redessiner();
  const [message, champ] = manque() || [];
  if (message) {
    toast(message);
    return $(champ).focus();
  }
  const {s, mem, l, suite, quoi} = etape;
  const sourates = {
    ...(voulue('h') && {mem: {n: mem.n, a: mem.a, b: mem.b}}),
    ...(voulue('j') && {rev: revisionNeuve(l)}),
  };
  if (quoi) return suite(sourates);
  /* les missions dans leur ordre habituel, puis les tâches libres dans l'ordre où elles ont été ajoutées */
  const tasks = [...IDS.filter(id => s.tasks.includes(id)), ...s.tasks.filter(id => !IDS.includes(id))];
  suite({tasks, cust: s.cust, ...sourates});
}
