/* Le téléphone du parent : enregistrer ou supprimer une récompense, une habitude, une bonne action ou un malus. Il faut
   Internet : en cas d'échec, la feuille reste ouverte avec sa saisie, et rien ne change. */
import {rid} from '../../core/ids.js';
import {coefMalus} from '../../core/malus.js';
import {COEF, FAMILLE, rangement} from '../../core/reglages.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {nomEn} from '../../regles/taches.js';
import {ui} from '../../state/interface.js';
import {compte} from '../../sync/supabase/suivi.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {$} from '../dom.js';
import {listePleine} from './listes-en-ligne.js';
import {
  LISTES,
  avisDe,
  elements,
  enValeur,
  feminin,
  feuille,
  ligneDuCoefficient,
  ordreSuivant,
  pasSuivant,
} from './suivi-listes.js';
import {actualiserSuivi, signaler} from './suivi-famille.js';

/* L'élément ouvert dans la feuille : {gid, genre, x} ; x absent pour un ajout. */
let ouvert = null;

export const AVIS = {
  reseau: () => ({
    titre: L('Pas de connexion', 'لا يوجد اتصال'),
    texte: L(
      'Rien n’a été modifié. Vérifiez Internet puis réessayez.',
      'لم يتغير شيء. تحققوا من الإنترنت ثم أعيدوا المحاولة.',
    ),
  }),
  serveur: () => ({
    titre: L('Le service a un problème', 'هناك مشكلة في الخدمة'),
    texte: L('Rien n’a été modifié. Réessayez plus tard.', 'لم يتغير شيء. أعيدوا المحاولة لاحقًا.'),
  }),
  pleine: genre => ({
    titre: L('La liste est pleine', 'القائمة ممتلئة'),
    texte: L(
      `${listePleine(genre)}. Supprimez-en un${feminin(genre)}, puis réessayez.`,
      `${listePleine(genre)}. احذفوا عنصرًا ثم أعيدوا المحاولة.`,
    ),
  }),
  nom: () => ({
    titre: L('Il manque un nom', 'الاسم ناقص'),
    texte: L('Écrivez-le dans au moins une des deux langues.', 'اكتبوه بإحدى اللغتين على الأقل.'),
  }),
  change: () => ({
    titre: L('Modifié depuis un autre appareil', 'عُدِّل من جهاز آخر'),
    texte: L(
      'Voici la version actuelle. Reprenez votre changement si besoin.',
      'هذه هي النسخة الحالية. أعيدوا تغييركم إن لزم.',
    ),
  }),
};
const enfant = gid => ui.fa.lu?.enfants.find(e => e.gid === gid && e.kid);
const trouver = ({gid, genre}, id) => {
  const e = enfant(gid);
  return e && elements(e, genre).find(x => x.id === id);
};

/* Il reste toujours un malus à donner sur la tablette. */
const seul = ({gid, genre}) => genre === 'motif' && elements(enfant(gid), genre).length < 2;

export function ouvrirElement({dataset: {gid, genre, id}}) {
  ouvert = {gid, genre};
  if (id && !(ouvert.x = trouver(ouvert, id))) return;
  openSheet(feuille(genre, ouvert.x, null, [], seul(ouvert)));
}
export function changerValeur({dataset}) {
  const o = $('#el-c');
  const c = pasSuivant(ouvert.genre, Number(o.dataset.c), Number(dataset.v));
  o.dataset.c = c;
  o.textContent = enValeur(c, o.dataset.u);
}

const DESSIN = {recompense: 'ic', habitude: 'i'};
/* Ce que la feuille contient, prêt pour la base. La clé d'origine ne reste que si aucun nom n'a changé. */
function saisie({gid, genre, x}) {
  const t = $('#el-t').value.trim(),
    a = $('#el-a').value.trim(),
    d = $('#el-form input[name="el-d"]:checked')?.value,
    {defauts} = LISTES[genre],
    memes = x && t === nomEn(x, defauts, 'fr') && a === nomEn(x, defauts, 'ar');
  return {
    t: memes ? x.t || '' : t,
    ...(memes ? x.a && {a: x.a} : a && {a}),
    ...(memes && x.k && {k: x.k}),
    c: Number($('#el-c').dataset.c),
    ...(d && {[DESSIN[genre]]: d}),
    o: x?.o ?? ordreSuivant(gid, genre),
  };
}
function avertir(avis) {
  $('#el-avis').innerHTML = avisDe(avis);
  $('#el-avis').scrollIntoView({block: 'nearest'});
}

/* Relit ce qui est en ligne, même si une lecture était déjà en route. */
export async function relire() {
  while (ui.fa?.occupe) await new Promise(ok => setTimeout(ok, 100));
  await actualiserSuivi();
}
const champs = (genre, x) => {
  const {defauts, choisi} = LISTES[genre];
  return {t: nomEn(x, defauts, 'fr'), a: nomEn(x, defauts, 'ar'), c: x.c, d: choisi(x)};
};
/* La version en ligne a avancé : elle remplace la saisie, et ce qui a changé est entouré. */
async function montrerActuelle(avant, fa) {
  await relire();
  if (ui.fa !== fa || ouvert !== avant) return;
  const x = trouver(avant, avant.x.id);
  if (!x) {
    closeSheet(true);
    return toast(L('Déjà supprimé depuis un autre appareil.', 'حُذف بالفعل من جهاز آخر.'));
  }
  const [vieux, neuf] = [avant.x, x].map(y => champs(avant.genre, y));
  ouvert = {...avant, x};
  openSheet(
    feuille(
      avant.genre,
      x,
      AVIS.change(),
      Object.keys(neuf).filter(c => neuf[c] !== vieux[c]),
      seul(ouvert),
    ),
  );
}

/* Envoie l'élément ouvert. Renvoie vrai si c'est fait. */
async function ecrire(contenu, actif) {
  const o = ouvert,
    fa = ui.fa,
    id = o.x?.id || rid(12);
  const r = await compte.ecrireReglage({
    gid: rangement(o.gid, o.genre),
    genre: o.genre,
    id,
    version: o.x?.version || 0,
    contenu,
    actif,
  });
  if (ui.fa !== fa) return false; // déconnecté entre-temps
  if (r.ok) {
    if (ouvert === o) closeSheet(true);
    relire();
    return true;
  }
  if (r.raison === 'session') {
    closeSheet(true);
    signaler(r.raison);
  } else if (r.raison === 'change' && o.x) await montrerActuelle(o, fa);
  else if (ouvert === o) {
    const avis = (AVIS[r.raison] || AVIS.serveur)(o.genre);
    if (!$('#el-form')) openSheet(feuille(o.genre, o.x)); // on venait de la fenêtre de suppression
    if ($('#sheet').hidden)
      toast(avis.titre); // refermée entre-temps par le parent
    else avertir(avis);
  }
  return false;
}
export async function enregistrerElement() {
  const contenu = saisie(ouvert),
    {x} = ouvert;
  if (!contenu.t && !contenu.a) return avertir(AVIS.nom());
  const [avant, apres] = [x && champs(ouvert.genre, x), champs(ouvert.genre, {k: '', ...contenu})];
  if (JSON.stringify(avant) === JSON.stringify(apres)) return closeSheet(true);
  const bouton = $('#el-form button[type="submit"]');
  bouton.disabled = true;
  bouton.textContent = L('Enregistrement…', 'جارٍ الحفظ…');
  const fait = await ecrire(contenu, true);
  bouton.disabled = false;
  bouton.textContent = L('Enregistrer', 'حفظ');
  if (fait) toast(L('Enregistré. La tablette le recevra bientôt.', 'تمّ الحفظ. ستستلمه اللوحة قريبًا.'));
}
/* Le coefficient des malus, pour toute la famille. En cas d'échec, le choix revient à ce qu'il était. */
export async function reglerCoefficient(choisi) {
  const fa = ui.fa,
    boutons = [...document.getElementsByName(choisi.name)],
    avant = boutons.find(b => b.defaultChecked);
  boutons.forEach(b => (b.disabled = true));
  const r = await compte.ecrireReglage({
    gid: FAMILLE,
    genre: COEF,
    id: COEF,
    version: ligneDuCoefficient()?.version || 0,
    contenu: {c: coefMalus(Number(choisi.value))},
    actif: true,
  });
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (r.ok) toast(L('Enregistré. Les tablettes le recevront bientôt.', 'تمّ الحفظ. ستستلمه اللوحات قريبًا.'));
  else {
    boutons.forEach(b => (b.disabled = false));
    if (avant) avant.checked = true;
    if (r.raison === 'session') return signaler(r.raison);
    toast((AVIS[r.raison] || AVIS.serveur)().titre);
  }
  await relire();
  $(`input[name="${choisi.name}"]:checked`)?.focus({preventScroll: true});
}
/* Ce que dit la confirmation avant de supprimer. */
export function avantSuppression() {
  const {genre, x} = ouvert;
  const nom = esc(LISTES[genre].nom(x));
  return {
    titre: L(`Supprimer «${NB}${nom}${NB}»${NB}?`, `حذف «${nom}»؟`),
    texte: LISTES[genre].suppression(),
    bouton: L('Supprimer', 'حذف'),
    danger: true,
  };
}
export async function supprimerElement() {
  const {x} = ouvert;
  const {ic, i, t = '', a, k, c, o} = x;
  const contenu = Object.fromEntries(
    Object.entries({t, a, k, c, ic, i, o}).filter(([, v]) => v !== undefined && v !== ''),
  );
  if (await ecrire({t, ...contenu}, false)) toast(L('Supprimé', 'تمّ الحذف'));
}
