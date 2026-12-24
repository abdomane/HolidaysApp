/* Espace parent de la tablette : ce que la synchronisation des listes n'a pas pu garder ou envoyer. */
import {FAMILLE, GENRES, listeDesMotifs} from '../../core/reglages.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {malName} from '../../regles/famille.js';
import {baName, haName, rwName} from '../../regles/taches.js';
import {st, store} from '../../state/store.js';
import {OUVERT, reglages, suivi} from '../../sync/supabase/suivi.js';

const NOM = {recompense: rwName, habitude: haName, bonne_action: baName, motif: malName};
const UNITE = {recompense: 'st', habitude: 'pc', bonne_action: 'pc', motif: 'st'};
/* « modifiée », ou « modifié » pour un malus. */
const accord = genre => (genre === 'motif' ? '' : 'e');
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

function conflit({genre, ici, enLigne}) {
  const nom = guillemets(NOM[genre](enLigne || ici)),
    e = accord(genre);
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
    ici.c === enLigne.c
      ? ''
      : L(` (${valeur(enLigne)} au lieu de ${valeur(ici)})`, ` (${valeur(enLigne)} بدل ${valeur(ici)})`);
  return L(
    `<b>${nom} a changé en ligne.</b> Quelqu’un l’a modifié${e} avant vous${NB}: sa version est gardée${detail}.`,
    `<b>${nom}: تغيّر عبر الإنترنت.</b> عدّله أحدهم قبلكم: تم الاحتفاظ بنسخته${detail}.`,
  );
}

export function listesEnLigne() {
  if (!OUVERT || !suivi.etat()) return '';
  const conflits = [st.gid, FAMILLE].flatMap(reglages.conflits).map(c => `<p>${conflit(c)}</p>`);
  const pleins = [st.gid, FAMILLE].flatMap(reglages.pleins).flatMap(({genre, id}) => {
    const {list} = genre === 'motif' ? listeDesMotifs(store.mty) : st[GENRES[genre].champ];
    const x = list.find(y => y.id === id),
      e = accord(genre);
    if (!x) return [];
    const nom = guillemets(NOM[genre](x));
    return `<p>${L(
      `<b>${nom}${NB}: pas envoyé${e}, liste pleine</b> (${listePleine(genre)}). Supprimez-en un${e}${NB}: l’envoi se fera tout seul.`,
      `<b>${nom}: لم يُرسَل، القائمة ممتلئة</b> (${listePleine(genre)}). احذفوا عنصرًا وسيُرسَل هذا تلقائيًا.`,
    )}</p>`;
  });
  if (!conflits.length && !pleins.length) return '';
  const compris = `<button class="btn2 main" data-act="rg-compris">${L('Compris', 'فهمت')}</button>`;
  return `<div class="card wide jaune" id="c-listes"><h2>${L('Listes modifiées à distance', 'القوائم المعدَّلة عن بُعد')}</h2>${conflits.join('')}${pleins.join('')}${conflits.length ? compris : ''}</div>`;
}
