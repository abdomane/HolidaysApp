/* Espace parent de la tablette : ce que la synchronisation des listes et des plans n'a pas pu garder ou envoyer. */
import {liste as plansDe} from '../../core/plans.js';
import {PLAN} from '../../core/plans-en-ligne.js';
import {COEF, FAMILLE, GENRES, listeDesMotifs} from '../../core/reglages.js';
import {NB, esc} from '../../core/texte.js';
import {MAXP} from '../../data/programme.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {malName} from '../../regles/famille.js';
import {baName, haName, rwName} from '../../regles/taches.js';
import {st, store} from '../../state/store.js';
import {OUVERT, reglages, suivi} from '../../sync/supabase/suivi.js';
import {nomDuPlan} from './parent-plans.js';

/* Un plan reçu d'en ligne : {t, a, start} ; nommé comme dans la liste des plans, à défaut « Plan du … ». */
const nomDePlan = p =>
  nomDuPlan({s: {t: p.t, ta: p.a}}, -1, L(`Plan du ${dLow(p.start)}`, `خطة ${dLow(p.start)}`));
/* Un plan d’ici porte le même nom que dans la liste des plans ; vide s’il n’y est plus. */
const nomIci = pid => {
  const l = plansDe(st),
    i = l.findIndex(x => x.s.pid === pid);
  return i < 0 ? '' : nomDuPlan(l[i], i);
};
const NOM = {recompense: rwName, habitude: haName, bonne_action: baName, motif: malName, plan: nomDePlan};
const UNITE = {recompense: 'st', habitude: 'pc', bonne_action: 'pc', motif: 'st'};
/* « modifiée », ou « modifié » pour un malus ou un plan. */
const accord = genre => (genre === 'motif' || genre === PLAN ? '' : 'e');
const guillemets = nom => L(`«${NB}${esc(nom)}${NB}»`, `«${esc(nom)}»`);

export const listePleine = genre => {
  const {max} = GENRES[genre];
  return {
    recompense: () => L(`${max} récompenses sur ${max}`, `${max} من ${max} في قائمة المكافآت`),
    habitude: () => L(`${max} habitudes sur ${max}`, `${max} من ${max} في قائمة العادات`),
    bonne_action: () => L(`${max} bonnes actions sur ${max}`, `${max} من ${max} في قائمة الأعمال الطيبة`),
    motif: () => L(`${max} malus sur ${max}`, `${max} من ${max} في قائمة الخصومات`),
  }[genre]();
};

function conflit({genre, ici, enLigne, revenu}) {
  if (genre === COEF) {
    const c = String(enLigne.c).replace('.', ',');
    return L(
      `<b>Le coefficient des malus a changé en ligne.</b> Il a été réglé ailleurs avant vous${NB}: ${c} est gardé.`,
      `<b>تغيّر معامل الخصومات عبر الإنترنت.</b> ضُبط من مكان آخر قبلكم: تم الاحتفاظ بالقيمة ${c}.`,
    );
  }
  const nom = guillemets(NOM[genre](enLigne || ici)),
    e = accord(genre);
  if (revenu)
    return L(
      `<b>Le plan ${nom} reste sur la tablette.</b> Il a été retiré en ligne, mais il contient des journées ou c’est le seul${NB}: il est renvoyé.`,
      `<b>الخطة ${nom} تبقى على اللوحة.</b> أُزيلت عبر الإنترنت، لكنها تحتوي على أيام أو هي الوحيدة: أُعيد إرسالها.`,
    );
  if (!enLigne)
    return L(
      `<b>${nom} a été supprimé${e} en ligne.</b> Votre changement n’a pas été gardé.`,
      `<b>${nom}: حُذف عبر الإنترنت.</b> لم يُحتفظ بتغييركم.`,
    );
  if (!ici)
    return L(
      `<b>${nom} est de nouveau dans la liste.</b> Quelqu’un l’a modifié${e} pendant que vous l’enleviez.`,
      `<b>${nom}: عاد إلى القائمة.</b> عدّله أحدهم بينما كنتم تحذفونه.`,
    );
  const valeur = x => N(x.c, UNITE[genre]);
  const detail =
    genre === PLAN || ici.c === enLigne.c
      ? ''
      : L(` (${valeur(enLigne)} au lieu de ${valeur(ici)})`, ` (${valeur(enLigne)} بدل ${valeur(ici)})`);
  return L(
    `<b>${nom} a changé en ligne.</b> Quelqu’un l’a modifié${e} avant vous${NB}: sa version est gardée${detail}.`,
    `<b>${nom}: تغيّر عبر الإنترنت.</b> عدّله أحدهم قبلكم: تم الاحتفاظ بنسخته${detail}.`,
  );
}

/* Ce qui n'est pas parti faute de place (un élément d'ici), ou pas arrivé (un plan d'en ligne). */
function plein({genre, id, recu}) {
  if (genre === PLAN && recu) {
    const nom = guillemets(nomDePlan(recu));
    return `<p>${L(
      `<b>${nom}${NB}: pas ajouté ici</b>, ${MAXP} plans au plus. Retirez un plan vide${NB}: il arrivera tout seul.`,
      `<b>${nom}: لم تُضف هنا</b>، ${MAXP} خطة كحد أقصى. أزيلوا خطة فارغة وستصل تلقائيًا.`,
    )}</p>`;
  }
  if (genre === PLAN) {
    const sien = nomIci(id);
    if (!sien) return '';
    const nom = guillemets(sien);
    return `<p>${L(
      `<b>${nom}${NB}: pas envoyé</b>, ${MAXP} plans au plus en ligne.`,
      `<b>${nom}: لم تُرسَل</b>، ${MAXP} خطة كحد أقصى عبر الإنترنت.`,
    )}</p>`;
  }
  const {list} = genre === 'motif' ? listeDesMotifs(store.mty) : st[GENRES[genre].champ];
  const x = list.find(y => y.id === id),
    e = accord(genre);
  if (!x) return '';
  const nom = guillemets(NOM[genre](x));
  return `<p>${L(
    `<b>${nom}${NB}: pas envoyé${e}, liste pleine</b> (${listePleine(genre)}). Supprimez-en un${e}${NB}: l’envoi se fera tout seul.`,
    `<b>${nom}: لم يُرسَل، القائمة ممتلئة</b> (${listePleine(genre)}). احذفوا عنصرًا وسيُرسَل هذا تلقائيًا.`,
  )}</p>`;
}
/* Un plan dont les dates sont déjà prises par un plan créé ailleurs. */
function refuse({id}) {
  const sien = nomIci(id);
  if (!sien) return '';
  const nom = guillemets(sien);
  return `<p>${L(
    `<b>${nom}${NB}: pas envoyé, dates croisées.</b> Un autre plan a ces dates en ligne. Changez les dates de l’un des deux.`,
    `<b>${nom}: لم تُرسَل، التواريخ متقاطعة.</b> توجد خطة أخرى بالتواريخ نفسها. غيّروا تواريخ إحداهما.`,
  )}</p>`;
}

export function listesEnLigne() {
  if (!OUVERT || !suivi.etat()) return '';
  const conflits = [st.gid, FAMILLE].flatMap(reglages.conflits).map(c => `<p>${conflit(c)}</p>`);
  const autres = [
    ...[st.gid, FAMILLE].flatMap(reglages.pleins).map(plein),
    ...reglages.refuses(st.gid).map(refuse),
  ].filter(Boolean);
  if (!conflits.length && !autres.length) return '';
  const compris = `<button class="btn2 main" data-act="rg-compris">${L('Compris', 'فهمت')}</button>`;
  return `<div class="card wide jaune" id="c-listes"><h2>${L('Modifications à distance', 'التعديلات عن بُعد')}</h2>${conflits.join('')}${autres.join('')}${conflits.length ? compris : ''}</div>`;
}
