/* Le téléphone du parent : les récompenses, habitudes et bonnes actions d'un enfant, les malus de la famille, et la
   feuille qui les modifie. */
import {avisTraduction} from '../components/champs-nom.js';
import {BA0} from '../../data/bonnes-actions-defaut.js';
import {HA0} from '../../data/habitudes-defaut.js';
import {ICONES_RW, ICONE_DE_DEPART, RW0} from '../../data/recompenses-defaut.js';
import {MAL0} from '../../data/malus-defaut.js';
import {COEF, FAMILLE, GENRES, rangement} from '../../core/reglages.js';
import {NB, esc} from '../../core/texte.js';
import {AR, L} from '../../i18n/langue.js';
import {N, enPieces} from '../../i18n/nombres.js';
import {malName} from '../../regles/famille.js';
import {baName, haName, nomEn, rwName} from '../../regles/taches.js';
import {ui} from '../../state/interface.js';
import {choixCoefficient} from '../components/coefficient.js';
import {ill} from '../components/illustrations.js';
import {ic} from '../icones.js';
import {listePleine} from './listes-en-ligne.js';
import {jourNote} from './suivi-dates.js';

const SEMAINE = 7 * 24 * 3600 * 1000;
const DESSINS_HA = ['🛏️', '🪥', '💧', '📖', '🧼', '🍎', '🎒', '🧹', '🤲', '🏃', '😴', '⭐'];

/* Les textes et les dessins de chaque liste. */
export const LISTES = {
  recompense: {
    defauts: RW0,
    nom: rwName,
    unite: 'st',
    dessin: r => ill(r.ic || ICONE_DE_DEPART[r.k] || 'gift'),
    dessins: ICONES_RW,
    choisi: r => r.ic || ICONE_DE_DEPART[r.k] || 'gift',
    depart: 10,
    vide: () => L('Aucune récompense pour l’instant', 'لا توجد مكافآت بعد'),
    aide: () =>
      L(
        'Ajoutez-en une : votre enfant pourra la demander avec ses étoiles.',
        'أضيفوا واحدة: يستطيع طفلكم طلبها بنجومه.',
      ),
    ajouter: () => L('Ajouter une récompense', 'إضافة مكافأة'),
    modifier: () => L('Modifier la récompense', 'تعديل المكافأة'),
    valeur: () => L('Prix en étoiles', 'السعر بالنجوم'),
    note: () =>
      L('Les demandes déjà faites gardent leur nom et leur prix.', 'الطلبات السابقة تحتفظ باسمها وسعرها.'),
    suppression: () =>
      L(
        'Elle disparaît de la tablette et de ce téléphone. Les demandes déjà faites sont gardées.',
        'ستختفي من اللوحة ومن هذا الهاتف. الطلبات السابقة تبقى.',
      ),
  },
  habitude: {
    defauts: HA0,
    nom: haName,
    unite: 'pc',
    affiche: enPieces,
    dessin: h => esc(h.i || '⭐'),
    dessins: DESSINS_HA,
    choisi: h => h.i || '⭐',
    depart: 1,
    vide: () => L('Aucune habitude pour l’instant', 'لا توجد عادات بعد'),
    aide: () =>
      L('Ajoutez-en une : votre enfant la cochera chaque jour.', 'أضيفوا واحدة: يؤشّر عليها طفلكم كل يوم.'),
    ajouter: () => L('Ajouter une habitude', 'إضافة عادة'),
    modifier: () => L('Modifier l’habitude', 'تعديل العادة'),
    valeur: () => L('Pièces d’or par validation', 'العملات الذهبية لكل تأكيد'),
    note: () => L('Les habitudes déjà validées gardent leur valeur.', 'العادات المؤكَّدة سابقًا تحتفظ بقيمتها.'),
    suppression: () =>
      L(
        'Elle disparaît de la tablette et de ce téléphone. Les pièces déjà gagnées sont gardées.',
        'ستختفي من اللوحة ومن هذا الهاتف. العملات المكتسبة تبقى.',
      ),
  },
  bonne_action: {
    defauts: BA0,
    nom: baName,
    unite: 'pc',
    dessin: () => ic('heart'),
    dessins: [],
    choisi: () => '',
    depart: 2,
    vide: () => L('Aucune bonne action pour l’instant', 'لا توجد أعمال طيبة بعد'),
    aide: () =>
      L('Ajoutez-en une : votre enfant pourra la déclarer.', 'أضيفوا عملًا: يستطيع طفلكم التصريح به.'),
    ajouter: () => L('Ajouter une bonne action', 'إضافة عمل طيب'),
    modifier: () => L('Modifier la bonne action', 'تعديل العمل الطيب'),
    valeur: () => L('Pièces d’or proposées', 'العملات الذهبية المقترحة'),
    note: () =>
      L('Les bonnes actions déjà validées gardent leur valeur.', 'الأعمال المؤكَّدة سابقًا تحتفظ بقيمتها.'),
    suppression: () =>
      L(
        'Elle disparaît de la tablette et de ce téléphone. Les pièces déjà gagnées sont gardées.',
        'سيختفي من اللوحة ومن هذا الهاتف. العملات المكتسبة تبقى.',
      ),
  },
  motif: {
    defauts: MAL0,
    nom: malName,
    unite: 'st',
    affiche: c => L(`−${N(c, 'st')}`, `خصم ${N(c, 'st', 1)}`),
    dessin: () => ic('moins'),
    dessins: [],
    choisi: () => '',
    depart: 2,
    commune: () =>
      L(
        'Une seule liste pour tous vos enfants, sur le téléphone et sur les tablettes.',
        'قائمة واحدة لكل أطفالكم، على الهاتف وعلى اللوحات.',
      ),
    vide: () => L('Aucun malus pour l’instant', 'لا توجد خصومات بعد'),
    aide: () =>
      L('Ajoutez-en un : vous pourrez le donner sur la tablette.', 'أضيفوا خصمًا: يمكنكم إعطاؤه من اللوحة.'),
    ajouter: () => L('Ajouter un malus', 'إضافة خصم'),
    modifier: () => L('Modifier le malus', 'تعديل الخصم'),
    valeur: () => L('Étoiles retirées', 'النجوم المخصومة'),
    note: () =>
      L('Les malus déjà donnés gardent leur nom et leur valeur.', 'الخصومات السابقة تحتفظ باسمها وقيمتها.'),
    suppression: () =>
      L(
        'Il disparaît des tablettes et de ce téléphone. Les malus déjà donnés sont gardés.',
        'سيختفي من اللوحات ومن هذا الهاتف. الخصومات السابقة تبقى.',
      ),
  },
};
/* « Supprimez-en une », ou « un » pour un malus. */
export const feminin = genre => (genre === 'motif' ? '' : 'e');

const lignesDe = (gid, genre) =>
  (ui.fa.lu.reglages || []).filter(l => l.enfant_gid === rangement(gid, genre) && l.genre === genre);
export const placesPrises = (gid, genre) => lignesDe(gid, genre).filter(l => l.actif).length;
export const ordreSuivant = (gid, genre) =>
  Math.min(9999, 1 + Math.max(-1, ...lignesDe(gid, genre).map(l => l.contenu.o ?? 0)));

/* Les éléments d'une liste, dans l'ordre : ce qui est en ligne, puis ce que la tablette n'a pas encore pu envoyer
   (version 0). Une tablette pas encore rechargée, ou retirée, ne connaît que sa copie. */
export function elements({gid, kid, motifs, reglages}, genre) {
  const ici = genre === 'motif' ? motifs.list : kid[GENRES[genre].champ].list;
  if (!reglages) return ici.map(x => ({...x, version: 0}));
  const lignes = lignesDe(gid, genre);
  const connus = new Set(lignes.map(l => l.local_id));
  return [
    ...lignes
      .filter(l => l.actif)
      .sort((a, b) => (a.contenu.o ?? 9999) - (b.contenu.o ?? 9999))
      .map(l => ({
        k: '',
        ...l.contenu,
        id: l.local_id,
        version: l.version,
        le: l.modifie_le,
        depuis: l.modifie_depuis,
      })),
    ...ici.filter(x => !connus.has(x.id)).map(x => ({...x, version: 0})),
  ];
}
export const aRecharger = e => e.relie && !e.reglages && !!ui.fa.lu.reglages;
const modifiable = e => e.relie && e.reglages && !!ui.fa.lu.reglages;

/* « 6 sur 30 ». Ce qui attend une place ne compte pas au-delà de la limite. */
export const compte = (e, genre) => {
  const {max} = GENRES[genre],
    n = Math.min(max, elements(e, genre).length);
  return L(`${n} sur ${max}`, `${n} من ${max}`);
};
export const rechargez = () =>
  `<div class="warn sfw"><b>${L('Rechargez la tablette', 'أعيدوا تحميل اللوحة')}</b><br>${L(
    'Elle n’a pas encore la dernière version. Les modifications reprendront dès qu’elle sera rechargée.',
    'لم تحصل اللوحة بعد على آخر إصدار. يعود التعديل بمجرد إعادة تحميلها.',
  )}</div>`;

const etiquette = (x, pleine) =>
  !x.version && pleine
    ? `<em class="sfq vieux">${L(`Pas envoyé${NB}: liste pleine`, 'لم يُرسَل: القائمة ممتلئة')}</em>`
    : '';
/* La note sous l'élément. La version 1 est le premier envoi de la tablette, pas une modification. */
function noteDeLaTablette(x) {
  if (x.depuis !== 'tablette' || x.version < 2 || Date.now() - new Date(x.le) > SEMAINE) return '';
  const le = jourNote(x.le);
  return `<em class="sfq bleu">${L(`Modifié sur la tablette, le ${le}`, `عُدِّل على اللوحة بتاريخ ${le}`)}</em>`;
}

export const ligneDuCoefficient = () => lignesDe(FAMILLE, COEF)[0];

/* La valeur en ligne fait foi ; tant qu'il n'y en a pas, celle de la tablette de cet enfant. Le réglage se fait ici
   dès que sa tablette sait le recevoir ; sinon il se lit seulement. */
function coefficient(e) {
  const c = (ui.fa.lu.reglages && ligneDuCoefficient()?.contenu.c) ?? e.coef;
  const effet = {
    0: L('Coefficient 0 : les malus ne retirent aucune étoile.', 'المعامل 0: الخصومات لا تُنقص أي نجمة.'),
    0.5: L(
      'Coefficient 0,5 : les malus retirent la moitié des étoiles notées.',
      'المعامل 0,5: الخصومات تُنقص نصف النجوم المسجَّلة.',
    ),
    1: L(
      'Coefficient 1 : les malus retirent leurs étoiles en entier.',
      'المعامل 1: الخصومات تُنقص نجومها كاملة.',
    ),
  }[c];
  if (!modifiable(e)) {
    const ou = L(
      'Il vaut aussi pour les malus déjà donnés et se règle sur la tablette, à côté de la liste des malus.',
      'يشمل الخصومات السابقة أيضًا، ويُضبط على اللوحة بجانب قائمة الخصومات.',
    );
    return `<p class="warn sfw"><b>${effet}</b><br>${ou}</p>`;
  }
  const detail = `<p class="small"><b>${effet}</b></p>`;
  const fige = ui.fa.erreur ? 'disabled' : '';
  return `<section class="card">${choixCoefficient({nom: 'fa-mco', valeur: c, detail, fige})}</section>`;
}

/* La valeur à droite d'une ligne. En pièces d'or : la pièce dessinée, avec le chiffre à partir de 2 (le texte entier
   reste pour la lecture vocale) ; une habitude à 0 pièce le dit en mots. */
function valeurDe(l, c) {
  if (l.unite === 'pc' && c)
    return `<b class="sfpc" role="img" aria-label="${N(c, 'pc')}">${c > 1 ? c : ''}${ill('coin', 'petit')}</b>`;
  return `<b>${l.affiche ? l.affiche(c) : N(c, l.unite)}</b>`;
}

export function catalogue(e, genre) {
  const l = LISTES[genre],
    {max} = GENRES[genre],
    liste = elements(e, genre),
    libre = modifiable(e),
    pleine = libre && placesPrises(e.gid, genre) >= max,
    fige = ui.fa.erreur ? 'disabled' : '';
  const ajouter = libre
    ? `<button class="btn2 main sfplus" data-act="fa-el" data-gid="${esc(e.gid)}" data-genre="${genre}"
        ${pleine ? 'disabled' : fige}>${l.ajouter()}</button>`
    : '';
  const surTablette = L('Cette liste se modifie sur la tablette.', 'تُعدَّل هذه القائمة على اللوحة.');
  const commune = l.commune ? `<p class="small">${l.commune()}</p>` : '';
  const note = commune + (libre || aRecharger(e) ? '' : `<p class="small">${surTablette}</p>`);
  const un = `un${feminin(genre)}`;
  const reglage = genre === 'motif' && e.coef !== null ? coefficient(e) : '';
  const recharger = (aRecharger(e) ? rechargez() : '') + reglage;
  if (!liste.length)
    return `${recharger}<div class="card vide">${ill('owl', 'vh')}<p><b>${l.vide()}</b></p>
      ${libre ? `<p>${l.aide()}</p>${commune}` : note}${ajouter}</div>`;
  const ligne = x => {
    const contenu = `<i class="sfi" aria-hidden="true">${l.dessin(x)}</i>
      <span>${esc(l.nom(x))}${libre ? etiquette(x, pleine) : ''}</span>${valeurDe(l, x.c)}`;
    const note = libre ? noteDeLaTablette(x) : '';
    return libre
      ? `<li><button ${note ? 'class="sfan" ' : ''}data-act="fa-el" data-gid="${esc(e.gid)}" data-genre="${genre}"
          data-id="${esc(x.id)}" ${fige}>${contenu}${ic('right')}${note}</button></li>`
      : `<li>${contenu}</li>`;
  };
  const attend = pleine && liste.some(x => !x.version);
  const uneAutre = L(
    `${listePleine(genre)}. Supprimez-en ${un} pour en ajouter ${un} autre.`,
    `${listePleine(genre)}. احذفوا عنصرًا لإضافة آخر.`,
  );
  const plein = attend
    ? `<p class="warn sfw"><b>${L(`Pas envoyé${NB}: liste pleine`, 'لم يُرسَل: القائمة ممتلئة')}</b><br>${L(
        `${listePleine(genre)}. Supprimez-en ${un}${NB}: ce qui attend partira tout seul.`,
        `${listePleine(genre)}. احذفوا عنصرًا وسيُرسَل المنتظر تلقائيًا.`,
      )}</p>`
    : pleine
      ? `<p class="small">${uneAutre}</p>`
      : '';
  return `${recharger}<section class="card sfc${libre ? ' mod' : ''}">
    <h3 class="sft"><span>${L('La liste', 'القائمة')}</span><b>${compte(e, genre)}</b></h3>
    ${attend ? plein : ''}<ul class="sfl">${liste.map(ligne).join('')}</ul>${attend ? '' : plein}
    ${note}${ajouter}</section>`;
}

/* ——— La feuille de modification ——— */

/* x : l'élément, ou rien pour un ajout ; avis : {titre, texte} ; change : les champs modifiés ailleurs ;
   seul : le dernier malus de la liste, qui ne se supprime pas. */
export function feuille(genre, x, avis, change = [], seul = false) {
  const l = LISTES[genre],
    v = x || {id: '', t: '', a: '', k: '', c: l.depart};
  const choisi = l.choisi(v);
  const dessins = l.dessins.includes(choisi) || !choisi ? l.dessins : [choisi, ...l.dessins];
  const entoure = champ => (change.includes(champ) ? ' change' : '');
  const nom = (id, champ, lg, texte) => `<label class="lab" for="${id}">${texte}</label>
    <input class="in${entoure(champ)}" id="${id}" autocomplete="off" maxlength="${GENRES[genre].nomMax || 60}" dir="${lg === 'ar' ? 'rtl' : 'ltr'}"
      lang="${lg}" value="${esc(nomEn(v, l.defauts, lg))}">`;
  const noms = [
    nom('el-t', 't', 'fr', L('Nom en français', 'الاسم بالفرنسية')),
    nom('el-a', 'a', 'ar', L('Nom en arabe', 'الاسم بالعربية')),
  ];
  const dessin =
    d => `<label><input type="radio" name="el-d" value="${esc(d)}" ${d === choisi ? 'checked' : ''}
      aria-label="${esc(L(`Dessin ${dessins.indexOf(d) + 1}`, `الرسم ${dessins.indexOf(d) + 1}`))}">
    <span aria-hidden="true">${genre === 'recompense' ? ill(d) : esc(d)}</span></label>`;
  const traduire = L('Proposer une traduction', 'اقتراح ترجمة');
  const choixDuDessin = `<fieldset class="eld${entoure('d')}"><legend class="lab">${L('Dessin', 'الرسم')}</legend>
    ${dessins.map(dessin).join('')}</fieldset>`;
  const gardez = L('Gardez au moins un malus dans la liste.', 'أبقوا خصمًا واحدًا على الأقل في القائمة.');
  const supprimer = seul
    ? `<p class="small">${gardez}</p>`
    : `<button class="btn2 danger elx" type="button" data-act="fa-el-suppr">${L('Supprimer', 'حذف')}</button>`;
  return `<form id="el-form" novalidate><h2 id="sht" tabindex="-1" data-focus>${x ? l.modifier() : l.ajouter()}</h2>
    <div id="el-avis" role="alert">${avis ? avisDe(avis) : ''}</div>
    ${(AR() ? noms.reverse() : noms).join('')}
    <button type="button" class="lnk" data-act="trad" data-w="pl" data-ft="#el-t" data-fa="#el-a">${traduire}</button>${avisTraduction()}
    <p class="lab" id="el-cl">${l.valeur()}</p>
    <div class="elc${entoure('c')}" role="group" aria-labelledby="el-cl">
      <button type="button" data-act="fa-el-c" data-v="-1" aria-label="${L('Moins', 'أقل')}">−</button>
      <output id="el-c" data-c="${v.c}" data-u="${l.unite}">${enValeur(v.c, l.unite)}</output>
      <button type="button" data-act="fa-el-c" data-v="1" aria-label="${L('Plus', 'أكثر')}">+</button></div>
    ${dessins.length ? choixDuDessin : ''}
    ${x ? `<p class="small">${l.note()}</p>` : ''}
    <button class="btn" type="submit">${L('Enregistrer', 'حفظ')}</button>
    ${x ? supprimer : ''}</form>`;
}
/* « sans pièce » plutôt que « 0 pièce ». */
export const enValeur = (c, unite) => (unite === 'pc' ? enPieces(c) : N(c, unite));
export const avisDe = ({titre, texte}) => `<p class="warn"><b>${titre}</b><br>${texte}</p>`;
/* Le pas de l'espace parent de la tablette : de 5 en 5 au-delà de 10 étoiles. */
export function pasSuivant(genre, c, sens) {
  const pas = genre === 'recompense' && (sens > 0 ? c >= 10 : c > 10) ? 5 : 1;
  const {valeurMin = 1, valeurMax} = GENRES[genre];
  return Math.max(valeurMin, Math.min(valeurMax, c + sens * pas));
}
