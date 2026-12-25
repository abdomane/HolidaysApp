/* Le téléphone du parent : les fenêtres qui règlent un plan. Chaque bouton change un brouillon (s : les réglages du
   plan), avec les fonctions de la tablette ; rien ne part avant « Enregistrer ». */
import {CCOL} from '../../data/themes.js';
import {ICN} from '../../data/icones.js';
import {IDEAS, IDS, MAXT} from '../../data/programme.js';
import {piecesParMission} from '../../core/missions.js';
import {
  ajouterTache,
  changerPiecesTache,
  changerReglage,
  deplacerTache,
  remettreTache,
  retirerTache,
} from '../../core/plan-modifs.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {enPieces} from '../../i18n/nombres.js';
import {freeCol, tColor, tIcon, tName} from '../../regles/taches.js';
import {ill} from '../components/illustrations.js';
import {REFUS_TACHE, lireTacheLibre, proposerIdee, viderTacheLibre} from '../components/tache-libre.js';
import {$} from '../dom.js';
import {ic} from '../icones.js';

const geste = (q, id = '', v = '') =>
  `type="button" data-act="fa-pl-g" data-q="${q}" data-id="${esc(id)}" data-v="${v}"`;
const inactif = oui => (oui ? 'disabled' : '');

/* ——— Les tâches et leurs pièces d'or ——— */

function tache(s, id, i) {
  const k = {s},
    n = piecesParMission(s, id);
  const bouton = (q, texte, icone, fige) =>
    `<button ${geste(q, id)} aria-label="${texte}" ${inactif(fige)}>${ic(icone)}</button>`;
  const pas = (v, texte, fige) =>
    `<button ${geste('pieces', id, v)} aria-label="${texte}" ${inactif(fige)}>${v < 0 ? '−' : '+'}</button>`;
  return `<div class="tk tkf" style="--c:${tColor(id, k)}"><span class="ico2">${ic(tIcon(id, k))}</span>
    <b>${esc(tName(id, k))}</b>
    <span class="tkc">${pas(-1, L('Moins de pièces', 'عملات أقل'), n <= 0)}
      <output aria-label="${enPieces(n)}">${n}${ill('coin', 'petit')}</output>
      ${pas(1, L('Plus de pièces', 'عملات أكثر'), n >= 10)}</span>
    <span class="tka">${bouton('monter', L('Monter', 'تحريك للأعلى'), 'up', i === 0)}
      ${bouton('descendre', L('Descendre', 'تحريك للأسفل'), 'down', i === s.tasks.length - 1)}
      ${bouton('retirer', L('Retirer cette tâche', 'إزالة هذه المهمة'), 'x', s.tasks.length < 2)}</span></div>`;
}
function listeDesTaches(s) {
  const plein = s.tasks.length >= MAXT;
  const retirees = [...IDS, ...Object.keys(s.cust)].filter(id => !s.tasks.includes(id));
  const chips = retirees
    .map(
      id =>
        `<button class="chip" ${geste('remettre', id)} ${inactif(plein)}>+ ${esc(tName(id, {s}))}</button>`,
    )
    .join('');
  const remettre = retirees.length
    ? `<p class="lab">${L('Tâches retirées : touchez pour les remettre', 'مهام مُزالة: اضغط لإرجاعها')}</p>
      <div class="chips">${chips}</div>`
    : '';
  return `<div class="tkl">${s.tasks.map((id, i) => tache(s, id, i)).join('')}</div>
    ${plein ? `<p class="small">${REFUS_TACHE.trop()}</p>` : ''}${remettre}`;
}
function nouvelleTache(s) {
  const libre = freeCol('', {s});
  const langues = [
    ['', L('Aucune', 'لا شيء')],
    ['en', L('Anglais', 'الإنجليزية')],
    ['fr', L('Français', 'الفرنسية')],
    ['ar', L('Arabe', 'العربية')],
  ];
  const choix = (nom, classe, titre, options) =>
    `<p class="lab" id="pt-${nom}-l">${titre}</p>
    <div class="${classe}" role="radiogroup" aria-labelledby="pt-${nom}-l">${options.join('')}</div>`;
  const radio = (nom, v, coche, dessin, texte = '') =>
    `<label><input type="radio" name="pt-${nom}" value="${v}" ${coche ? 'checked' : ''}
      ${texte ? `aria-label="${esc(texte)}"` : ''}>${dessin}</label>`;
  const icones = ICN.map(([k, f, a], i) => radio('ic', k, i === 0, `<span>${ic(k)}</span>`, L(f, a)));
  const couleurs = Object.entries(CCOL).map(([k, c]) =>
    radio('col', k, k === libre, `<span style="--sw:${c[0]}"></span>`, L(c[3], c[4])),
  );
  const parLangue = langues.map(([v, t]) => radio('lg', v, !v, `<span>${t}</span>`));
  const idees = IDEAS.map(([k, f, a]) => `<button class="chip" ${geste('idee', k)}>${esc(L(f, a))}</button>`);
  const exemple = L('Par exemple : Lecture en français', 'مثلًا: القراءة بالفرنسية');
  return `<details class="pick" id="pt-plus"><summary>${L('Ajouter une tâche', 'إضافة مهمة')}</summary>
    <label class="lab" for="pt-name">${L('Nom de la tâche', 'اسم المهمة')}</label>
    <input class="in" id="pt-name" dir="auto" maxlength="40" autocomplete="off" placeholder="${exemple}">
    <p class="lab">${L('Idées', 'أفكار')}</p><div class="chips">${idees.join('')}</div>
    ${choix('ic', 'icg', L('Icône', 'الأيقونة'), icones)}
    ${choix('lg', 'seg2', L('Langue travaillée (facultatif)', 'اللغة المتعلَّمة (اختياري)'), parLangue)}
    ${choix('col', 'cog', L('Couleur', 'اللون'), couleurs)}
    <label class="chk"><input type="checkbox" id="pt-note">
      ${L('Ajouter une note « ce que j’ai fait »', 'إضافة ملاحظة «ماذا فعلتُ»')}</label>
    <button class="btn2 main" ${geste('ajouter')}>${L('Ajouter la tâche', 'إضافة المهمة')}</button></details>`;
}
/* La tâche écrite rejoint le brouillon. */
function ajouter(s) {
  const def = lireTacheLibre('pt');
  if (!def) return {refus: 'nom'};
  const r = ajouterTache(s, 'c' + Date.now().toString(36), def);
  if (r.refus) return r;
  viderTacheLibre('pt');
  $('#pt-plus').open = false;
  return r;
}

/* ——— Les histoires par jour ——— */

const pasAPas = (cle, valeur, lo, hi) => `<div class="elc" role="group" aria-labelledby="sht">
  <button ${geste('regler', cle, -1)} aria-label="${L('Moins', 'أقل')}" ${inactif(valeur <= lo)}>−</button>
  <output>${valeur}</output>
  <button ${geste('regler', cle, 1)} aria-label="${L('Plus', 'أكثر')}" ${inactif(valeur >= hi)}>+</button></div>`;

/* titre et note de la fenêtre ; vif : ce qui est redessiné à chaque geste ; reste : ce qui garde sa saisie ;
   finir : ce qui est écrit mais pas encore ajouté au brouillon quand le parent enregistre. */
export const FENETRES = {
  taches: {
    titre: () => L('Tâches du plan', 'مهام الخطة'),
    note: () =>
      L(`Pièces d’or${NB}: tâche faite hors de la liste du jour`, 'العملات: لمهمة خارج قائمة اليوم'),
    vif: listeDesTaches,
    reste: nouvelleTache,
    finir: s => (lireTacheLibre('pt') ? ajouter(s) : {}),
  },
  histoires: {
    titre: () => L('Histoires par jour', 'القصص في اليوم'),
    note: () => L('Les jours passés gardent leur objectif.', 'الأيام الماضية تحتفظ بهدفها.'),
    vif: s => pasAPas('goal', s.goal, 1, 6),
  },
};
/* Les boutons des fenêtres : (brouillon, data-id, data-v). Un refus est rendu par sa raison (REFUS_TACHE). */
export const GESTES = {
  monter: (s, id) => deplacerTache(s, id, -1),
  descendre: (s, id) => deplacerTache(s, id, 1),
  retirer: retirerTache,
  remettre: remettreTache,
  pieces: changerPiecesTache,
  regler: changerReglage,
  idee: (s, cle) => proposerIdee('pt', cle, {s}),
  ajouter,
};
