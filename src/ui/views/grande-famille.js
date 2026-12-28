/* La grande famille, sur le téléphone du parent : créer un code et le partager, demander à entrer, accepter ou refuser,
   et choisir ses enfants qui participent. Les réponses de la base viennent de ma_grande_famille() (migration 11). */
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {ui} from '../../state/interface.js';
import {compte} from '../../sync/supabase/suivi.js';
import {closeSheet, copy, openSheet, showText, toast} from '../components/fenetres.js';
import {$, $$} from '../dom.js';
import {actualiserSuivi, signaler} from './suivi-famille.js';

const lue = () => ui.fa?.lu?.gf;
/* Le code tel que la base l'attend, ou '' s'il est mal tapé. */
export function lireCodeFamille(texte) {
  const code = String(texte ?? '')
    .replace(/[\s-]/g, '')
    .toUpperCase();
  return /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{16}$/.test(code) ? code : '';
}

const CE_QUI_SE_VOIT = () =>
  L(
    'Les autres familles voient seulement, pour les enfants que vous choisissez : le prénom ou surnom, fille ou garçon, le thème, le nombre de missions faites chaque jour, et leurs défis. Pour un défi sur une seule mission, elles voient aussi ce qui est fait chaque jour (par exemple le nombre de versets). Jamais les sourates, les étoiles, les récompenses ni les malus.',
    'لا ترى العائلات الأخرى، للأطفال الذين تختارونهم، إلا: الاسم أو اللقب، بنت أو ولد، المظهر، عدد المهام المنجزة كل يوم، وتحدياتهم. وفي تحدٍّ على مهمة واحدة، ترى أيضًا ما أُنجز كل يوم (مثل عدد الآيات). ولا ترى أبدًا السور ولا النجوم ولا المكافآت ولا الخصومات.',
  );
const bouton = (act, texte, {classe = '', plus = ''} = {}) =>
  `<button class="btn2${classe ? ` ${classe}` : ''}" data-act="${act}" ${plus}>${texte}</button>`;

function ligneEnfant({gid, nom, partage}) {
  const texte = partage ? L('Ne plus partager', 'إيقاف المشاركة') : L('Partager', 'مشاركة');
  const etat = partage
    ? L('Participe aux défis', 'يشارك في التحديات')
    : L('Pas visible des autres familles', 'غير ظاهر للعائلات الأخرى');
  return `<li><span><b>${esc(nom || L('Enfant', 'طفل'))}</b><br><small>${etat}</small></span>
    ${bouton('gf-part', texte, {plus: `data-gid="${esc(gid)}" data-v="${partage ? 0 : 1}"`})}</li>`;
}
function carteEnfants({enfants}) {
  const vide = L(
    'Vos enfants apparaîtront ici après la prochaine connexion de leur tablette.',
    'سيظهر أطفالكم هنا بعد الاتصال القادم للوحتهم.',
  );
  return `<section class="card sfd" id="c-gf-enfants"><h2>${L('Vos enfants', 'أطفالكم')}</h2>
    ${enfants.length ? `<ul class="sfl">${enfants.map(ligneEnfant).join('')}</ul>` : `<p class="small">${vide}</p>`}
    <p class="small">${CE_QUI_SE_VOIT()}</p></section>`;
}
function carteDemandes({demandes}) {
  if (!demandes.length) return '';
  const aide = L(
    'Acceptez seulement une adresse que vous connaissez. Avant votre accord, cette famille ne voit aucun enfant.',
    'اقبلوا فقط عنوانًا تعرفونه. قبل موافقتكم لا ترى هذه العائلة أي طفل.',
  );
  const ligne = d => `<li><span><b>${esc(d.nom)}</b><br><small dir="ltr">${esc(d.email)}</small></span></li>
    <li class="gfr">${bouton('gf-rep', L('Accepter', 'قبول'), {classe: 'main', plus: `data-id="${esc(d.id)}" data-v="1"`})}
    ${bouton('gf-rep', L('Refuser', 'رفض'), {plus: `data-id="${esc(d.id)}" data-v="0"`})}</li>`;
  return `<section class="card sfd" id="c-gf-demandes"><h2>${L('Demandes à valider', 'طلبات بانتظار موافقتكم')}</h2>
    <p class="small">${aide}</p><ul class="sfl">${demandes.map(ligne).join('')}</ul></section>`;
}
function carteFamilles({familles, creatrice}) {
  const ligne = f => {
    const moi = f.moi ? `<br><small>${L('Votre famille', 'عائلتكم')}</small>` : '';
    const retirer =
      creatrice && !f.moi
        ? bouton('gf-ret', L('Retirer', 'إزالة'), {classe: 'danger', plus: `data-id="${esc(f.id)}"`})
        : '';
    return `<li><span><b>${esc(f.nom)}</b>${moi}</span>${retirer}</li>`;
  };
  const aide = L(
    'Partagez un code avec les autres parents. Vous devrez accepter chaque famille.',
    'شاركوا رمزًا مع الآباء الآخرين. وعليكم قبول كل عائلة.',
  );
  return `<section class="card sfd" id="c-gf"><h2>${L('Familles', 'العائلات')}</h2>
    <ul class="sfl">${familles.map(ligne).join('')}</ul>
    <div class="sfrel"><p class="small">${aide}</p>
    ${bouton('gf-code', L('Créer un code', 'إنشاء رمز'), {classe: 'main'})}</div></section>`;
}
const QUITTER = () => L('Quitter la grande famille', 'مغادرة العائلة الكبيرة');
const REPRENDRE = () => L('Annuler ma demande', 'إلغاء طلبي');

export function pageGrandeFamille(gf) {
  if (!gf) return `<p class="warn">${L('Pas disponible pour l’instant.', 'غير متاح حاليًا.')}</p>`;
  if (gf.etat === 'membre')
    return `${carteDemandes(gf)}${carteFamilles(gf)}${carteEnfants(gf)}
      ${bouton('gf-quit', QUITTER(), {classe: 'danger'})}`;
  if (gf.etat === 'attente')
    return `<section class="card" id="c-gf"><h2>${L('Demande envoyée', 'تم إرسال الطلب')}</h2>
      <p class="lead2">${L('La personne qui a créé le code doit l’accepter. En attendant, vous ne voyez aucun enfant des autres familles, et personne ne voit les vôtres.', 'على من أنشأ الرمز أن يقبله. في انتظار ذلك، لا ترون أي طفل من العائلات الأخرى، ولا يرى أحد أطفالكم.')}</p>
      ${bouton('gf-quit', REPRENDRE())}</section>${carteEnfants(gf)}`;
  return `<section class="card" id="c-gf"><h2>${L('Des défis entre cousins', 'تحديات بين أبناء العائلة')}</h2>
    <p class="lead2">${L('Une grande famille réunit plusieurs familles pour faire des défis ensemble.', 'تجمع العائلة الكبيرة عدة عائلات لخوض التحديات معًا.')}</p>
    <p class="small">${CE_QUI_SE_VOIT()}</p>
    ${bouton('gf-creer', L('Créer une grande famille', 'إنشاء عائلة كبيرة'), {classe: 'main'})}
    ${bouton('gf-entrer', L('J’ai reçu un code', 'وصلني رمز'))}</section>`;
}

/* ——— Fenêtres ——— */

const champNom =
  () => `<label class="lab" for="gf-nom">${L('Nom de votre famille, vu par les autres', 'اسم عائلتكم كما تراه العائلات الأخرى')}</label>
  <input class="in" id="gf-nom" dir="auto" maxlength="40" autocomplete="off" placeholder="${L('Par exemple : les cousins de Lyon', 'مثلًا: أبناء عمّ ليون')}">`;
const ANNULER = () => `<button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;

export const ouvrirCreation = () =>
  openSheet(`<h2 id="sht">${L('Créer une grande famille', 'إنشاء عائلة كبيرة')}</h2>${champNom()}
    <button class="btn" data-act="gf-code">${L('Créer un code', 'إنشاء رمز')}</button>${ANNULER()}`);

export function ouvrirEntree() {
  const enfant = e =>
    `<label><input type="checkbox" name="gf-k" value="${esc(e.gid)}"><span>${esc(e.nom || L('Enfant', 'طفل'))}</span></label>`;
  const {enfants} = lue();
  const choix = enfants.length
    ? `<p class="lab" id="gf-kl">${L('Vos enfants qui participent', 'أطفالكم المشاركون')}</p>
      <div class="chk2" role="group" aria-labelledby="gf-kl">${enfants.map(enfant).join('')}</div>`
    : '';
  openSheet(`<h2 id="sht">${L('Rejoindre une grande famille', 'الانضمام إلى عائلة كبيرة')}</h2>
    <label class="lab" for="gf-lecode">${L('Code reçu', 'الرمز الذي وصلكم')}</label>
    <input class="in code" id="gf-lecode" dir="ltr" maxlength="24" autocomplete="off" autocapitalize="characters"
      spellcheck="false" placeholder="ABCD-EFGH-JKMN-2345">
    ${champNom()}${choix}<p class="small">${CE_QUI_SE_VOIT()}</p>
    <p class="small">${L('La personne qui a créé le code verra votre adresse e-mail pour vous reconnaître.', 'سيرى من أنشأ الرمز عنوان بريدكم الإلكتروني ليتعرّف عليكم.')}</p>
    <button class="btn" data-act="gf-entrer-ok">${L('Envoyer la demande', 'إرسال الطلب')}</button>${ANNULER()}`);
}
function fenetreDuCode(code) {
  const lisible = code.match(/.{4}/g).join('-');
  const suite = L(
    'Envoyez-le aux autres parents. Sur leur téléphone : « Grande famille », puis « J’ai reçu un code ».',
    'أرسلوه إلى الآباء الآخرين. على هاتفهم: «العائلة الكبيرة» ثم «وصلني رمز».',
  );
  openSheet(
    `<h2 id="sht">${L('Code de la grande famille', 'رمز العائلة الكبيرة')}</h2>
    <p class="fcode" id="gf-lu" dir="ltr">${esc(lisible)}</p>
    <p class="lead">${L('Valable 7 jours, pour 10 demandes au plus. Il ne sera plus affiché.', 'صالح 7 أيام، ولعشرة طلبات كحد أقصى. لن يظهر مرة أخرى.')}</p>
    <p class="lead">${suite}</p>
    <p class="small">${L('Pas encore de compte : « Je suis un parent », puis « J’ai un code d’invitation », avec ce même code.', 'بلا حساب بعد: «أنا من الوالدين» ثم «لديّ رمز دعوة»، بالرمز نفسه.')}</p>
    <button class="btn" data-act="gf-copier" data-v="${esc(lisible)}">${L('Copier le code', 'نسخ الرمز')}</button>
    <button class="lnk" data-act="close">${L('Fermer', 'إغلاق')}</button>`,
    {onClose: () => actualiserSuivi()},
  );
}
export async function copierCode(b) {
  if (await copy(b.dataset.v)) toast(L('Code copié', 'تم نسخ الرمز'));
  else showText(L('Code de la grande famille', 'رمز العائلة الكبيرة'), b.dataset.v);
}

/* ——— Actions ——— */

/* Un seul envoi à la fois par bouton ; `suite` seulement si la base a dit oui et que le parent est encore là. */
async function demander(b, nom, corps, suite) {
  const fa = ui.fa;
  if (b) b.disabled = true;
  const r = await compte.grandeFamille(nom, corps);
  if (b) b.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (!r.ok) signaler(r.raison);
  else suite?.(r.donnees);
  if (r.ok || r.raison !== 'session') return actualiserSuivi();
}
/* Le nom tapé, ou null après un message : la famille en a déjà un si elle est membre. */
function nomTape() {
  const champ = $('#gf-nom'),
    nom = champ?.value.trim();
  if (nom) return nom;
  toast(L('Écrivez le nom de votre famille.', 'اكتبوا اسم عائلتكم.'));
  champ?.focus();
  return null;
}
export function creerCodeFamille(b) {
  const nom = lue()?.etat === 'membre' ? null : nomTape();
  if (nom === null && lue()?.etat !== 'membre') return;
  return demander(b, 'creer_code_grande_famille', {p_nom: nom}, fenetreDuCode);
}
export function entrer(b) {
  const code = lireCodeFamille($('#gf-lecode').value);
  if (!code) {
    toast(L('Code incomplet : il compte 16 lettres et chiffres.', 'الرمز ناقص: يتكوّن من 16 حرفًا ورقمًا.'));
    return $('#gf-lecode').focus();
  }
  const nom = nomTape();
  if (!nom) return;
  const enfants = $$('[name="gf-k"]:checked').map(x => x.value);
  return demander(b, 'demander_grande_famille', {p_code: code, p_nom: nom, p_enfants: enfants}, () =>
    closeSheet(true),
  );
}
export const repondreFamille = b =>
  demander(b, 'repondre_grande_famille', {p_famille: b.dataset.id, p_oui: b.dataset.v === '1'}, () =>
    toast(
      b.dataset.v === '1' ? L('Famille acceptée', 'تم قبول العائلة') : L('Demande refusée', 'تم رفض الطلب'),
    ),
  );
export const partager = b =>
  demander(b, 'partager_enfant', {p_gid: b.dataset.gid, p_oui: b.dataset.v === '1'});

export const avantDepart = () =>
  lue()?.etat === 'attente'
    ? {titre: `${REPRENDRE()}${L(`${NB}?`, '؟')}`, texte: '', bouton: REPRENDRE()}
    : {
        titre: `${QUITTER()}${L(`${NB}?`, '؟')}`,
        texte: L(
          'Le partage s’arrête tout de suite et les défis communs disparaissent. Les étoiles déjà gagnées restent.',
          'تتوقف المشاركة فورًا وتختفي التحديات المشتركة. وتبقى النجوم التي سبق كسبها.',
        ),
        bouton: L('Quitter', 'مغادرة'),
        danger: true,
      };
export const quitterGrandeFamille = () => demander(null, 'quitter_grande_famille', {});
export function avantRetraitFamille(b) {
  const f = lue()?.familles.find(x => x.id === b.dataset.id);
  return (
    f && {
      titre: esc(L(`Retirer « ${f.nom} »${NB}?`, `إزالة «${f.nom}»؟`)),
      texte: L(
        'Cette famille ne verra plus vos enfants, et vous ne verrez plus les siens.',
        'لن ترى هذه العائلة أطفالكم بعد الآن، ولن تروا أطفالها.',
      ),
      id: f.id,
      bouton: L('Retirer', 'إزالة'),
      danger: true,
    }
  );
}
export const retirerFamille = b => demander(null, 'retirer_de_grande_famille', {p_famille: b.dataset.id});
