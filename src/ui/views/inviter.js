/* Inviter un parent, sur le téléphone : créer un code, confirmer ou refuser la personne qui l'a utilisé ; et, sans compte,
   entrer avec un code reçu ou demander un nouveau mot de passe. La base décide de tout (migration 13). */
import {NB, esc} from '../../core/texte.js';
import {hm} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {ui} from '../../state/interface.js';
import {compte} from '../../sync/supabase/suivi.js';
import {openSheet, toast} from '../components/fenetres.js';
import {$} from '../dom.js';
import {lireCodeFamille} from './grande-famille.js';
import {jourCourt} from './suivi-dates.js';
import {ERREURS, actualiserSuivi, signaler} from './suivi-famille.js';

const bouton = (act, texte, classe = '', plus = '') =>
  `<button class="btn2${classe ? ` ${classe}` : ''}" data-act="${act}" ${plus}>${texte}</button>`;
const GENRES = {
  rejoindre: () => L('Pour l’autre parent de vos enfants', 'للوالد الآخر لأطفالكم'),
  nouvelle: () => L('Pour une nouvelle famille', 'لعائلة جديدة'),
};

const INVITER = {
  rejoindre: () => L('Inviter l’autre parent', 'دعوة الوالد الآخر'),
  nouvelle: () => L('Inviter une nouvelle famille', 'دعوة عائلة جديدة'),
};

/* ——— La carte « Parents » ——— */

function ligneDemande({id, email, verifiee}) {
  const attente = L(
    'Cette personne n’a pas encore ouvert le lien reçu par e-mail.',
    'لم يفتح هذا الشخص بعد الرابط الذي وصله عبر البريد.',
  );
  const question = L(
    `veut voir vos enfants. Est-ce la bonne personne${NB}?`,
    'يريد رؤية أطفالكم. هل هو الشخص الصحيح؟',
  );
  const oui = verifiee
    ? bouton('inv-oui', L('Oui, donner accès', 'نعم، السماح'), 'main', `data-id="${esc(id)}"`)
    : '';
  return `<li><span><b dir="ltr">${esc(email)}</b><br><small>${verifiee ? question : attente}</small></span></li>
    <li class="gfr">${oui}${bouton('inv-non', L('Non, refuser', 'لا، رفض'), '', `data-id="${esc(id)}"`)}</li>`;
}
function ligneCode({id, genre, fin}) {
  const quand = `${jourCourt(fin)} ${hm(Date.parse(fin))}`;
  const valable = L(`Code valable jusqu’au ${quand}`, `الرمز صالح حتى ${quand}`);
  return `<li><span><b>${GENRES[genre]()}</b><br><small>${esc(valable)}</small></span>
    ${bouton('inv-non', L('Annuler', 'إلغاء'), 'danger', `data-id="${esc(id)}"`)}</li>`;
}
export function carteParents(inv) {
  if (!inv || !(inv.rejoindre || inv.nouvelle)) return '';
  const lignes = [...inv.demandes.map(ligneDemande), ...inv.codes.map(ligneCode)].join('');
  const aide = L(
    'L’autre parent verra tous vos enfants, une fois que vous aurez confirmé son adresse.',
    'سيرى الوالد الآخر كل أطفالكم بعد أن تؤكدوا عنوانه.',
  );
  const boutons = ['rejoindre', 'nouvelle']
    .filter(g => inv[g])
    .map(g => bouton('inv-creer', INVITER[g](), g === 'rejoindre' ? 'main' : '', `data-v="${g}"`));
  return `<section class="card sfd" id="c-parents"><h2>${L('Inviter un parent', 'دعوة أحد الوالدين')}</h2>
    ${lignes ? `<ul class="sfl">${lignes}</ul>` : ''}
    ${inv.rejoindre ? `<p class="small">${aide}</p>` : ''}${boutons.join(' ')}</section>`;
}
function fenetreDuCode(code, genre) {
  const lisible = code.match(/.{4}/g).join('-');
  const suite = L(
    'Donnez-le à cette personne seulement. Sur son téléphone : « Je suis un parent », puis « J’ai un code d’invitation ».',
    'أعطوه لهذا الشخص فقط. على هاتفه: «أنا من الوالدين» ثم «لديّ رمز دعوة».',
  );
  openSheet(
    `<h2 id="sht">${L('Code d’invitation', 'رمز الدعوة')}</h2>
    <p class="lead">${GENRES[genre]()}</p>
    <p class="fcode" id="inv-lu" dir="ltr">${esc(lisible)}</p>
    <p class="lead">${L('Valable 24 heures, une seule fois. Il ne sera plus affiché.', 'صالح 24 ساعة، ولمرة واحدة. لن يظهر مرة أخرى.')}</p>
    <p class="lead">${suite}</p>
    <button class="btn" data-act="gf-copier" data-v="${esc(lisible)}">${L('Copier le code', 'نسخ الرمز')}</button>
    <button class="lnk" data-act="close">${L('Fermer', 'إغلاق')}</button>`,
    {onClose: () => actualiserSuivi()},
  );
}

/* Un seul envoi à la fois ; `suite` seulement si la base a dit oui et que le parent est encore là. */
async function demander(b, operation, suite) {
  const fa = ui.fa;
  b.disabled = true;
  const r = await operation();
  b.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (!r.ok) signaler(r.raison);
  else suite(r);
  if (r.ok || r.raison !== 'session') return actualiserSuivi();
}
export const creerInvitation = b =>
  demander(
    b,
    () => compte.creerInvitation(b.dataset.v),
    r => fenetreDuCode(r.code, b.dataset.v),
  );
export const refuserInvite = b =>
  demander(
    b,
    () => compte.repondreInvitation(b.dataset.id, false),
    () => toast(L('Invitation annulée', 'أُلغيت الدعوة')),
  );
/* Ce que dit la confirmation : l'adresse, en entier. */
export function avantAcces(b) {
  const d = ui.fa.lu?.inv?.demandes.find(x => x.id === b.dataset.id);
  if (!d) return null;
  return {
    titre: L(`Donner accès à vos enfants${NB}?`, 'السماح برؤية أطفالكم؟'),
    texte: `<bdi dir="ltr"><b>${esc(d.email)}</b></bdi><br>${L(
      'Cette personne verra tous vos enfants et pourra répondre à leurs demandes, comme vous.',
      'سيرى هذا الشخص كل أطفالكم وسيتمكن من الرد على طلباتهم مثلكم.',
    )}`,
    id: d.id,
    bouton: L('Oui, donner accès', 'نعم، السماح'),
  };
}
export const donnerAcces = b =>
  demander(
    b,
    () => compte.repondreInvitation(b.dataset.id, true),
    () => toast(L('Accès donné', 'تم السماح')),
  );

/* ——— Sans compte ——— */

const champAdresse =
  id => `<label class="lab" for="${id}">${L('Votre adresse e-mail', 'بريدكم الإلكتروني')}</label>
  <input class="in" id="${id}" type="email" dir="ltr" autocomplete="email" required maxlength="254">`;
const pied = texte => `<p class="warn" role="alert" hidden></p>
  <button class="btn" type="submit">${texte}</button>
  <button class="lnk" type="button" data-act="close">${L('Annuler', 'إلغاء')}</button></form>`;

export const ouvrirInvitation = () =>
  openSheet(`<form id="inv-form"><h2 id="sht">${L('J’ai un code d’invitation', 'لديّ رمز دعوة')}</h2>
    <label class="lab" for="inv-code">${L('Code reçu', 'الرمز الذي وصلكم')}</label>
    <input class="in code" id="inv-code" dir="ltr" maxlength="24" autocomplete="off" autocapitalize="characters"
      spellcheck="false" required placeholder="ABCD-EFGH-JKMN-2345">
    ${champAdresse('inv-mail')}
    <p class="small">${L('Un lien arrivera à cette adresse pour choisir votre mot de passe. La personne qui vous a invité verra votre adresse.', 'سيصل رابط إلى هذا العنوان لاختيار كلمة المرور. وسيرى من دعاكم عنوانكم.')}</p>
    ${pied(L('Recevoir le lien', 'استلام الرابط'))}`);
export const ouvrirOubli = () =>
  openSheet(`<form id="ou-form"><h2 id="sht">${L('Mot de passe oublié', 'نسيت كلمة المرور')}</h2>
    <p class="lead2">${L('Un lien arrivera à votre adresse pour en choisir un nouveau.', 'سيصل رابط إلى عنوانكم لاختيار كلمة جديدة.')}</p>
    ${champAdresse('ou-mail')}${pied(L('Recevoir le lien', 'استلام الرابط'))}`);

/* La même phrase que l'adresse soit connue ou non. */
function messageParti(texte) {
  openSheet(`<h2 id="sht">${L('Regardez vos e-mails', 'تفقدوا بريدكم')}</h2><p class="lead">${texte}</p>
    <p class="small">${L(`Rien reçu après quelques minutes${NB}? Regardez aussi dans les indésirables.`, 'لم يصلكم شيء بعد دقائق؟ تفقدوا أيضًا البريد غير المرغوب فيه.')}</p>
    <button class="btn" data-act="close">${L('J’ai compris', 'فهمت')}</button>`);
}
async function envoyer(formulaire, operation, texte) {
  const b = formulaire.querySelector('[type=submit]');
  if (b.disabled) return;
  const alerte = formulaire.querySelector('[role=alert]');
  const dire = raison => {
    alerte.textContent = raison ? ERREURS[raison]() : '';
    alerte.hidden = !raison;
  };
  dire('');
  b.disabled = true;
  const r = await operation();
  b.disabled = false;
  if (!formulaire.isConnected || $('#sheet').hidden) return; // fermée entre-temps
  if (r.ok) messageParti(texte());
  else dire(r.raison);
}
export const envoyerInvitation = formulaire =>
  envoyer(
    formulaire,
    async () => {
      const code = lireCodeFamille($('#inv-code').value);
      return code
        ? compte.accepterInvitation(code, $('#inv-mail').value.trim())
        : {ok: false, raison: 'codeIncomplet'};
    },
    () =>
      L(
        `Si cette adresse peut être utilisée, un message vient de partir. Vous avez déjà un compte${NB}? Connectez-vous.`,
        'إذا كان من الممكن استعمال هذا العنوان، فقد أُرسلت إليه رسالة. لديكم حساب بالفعل؟ سجّلوا الدخول.',
      ),
  );
export const envoyerOubli = formulaire =>
  envoyer(
    formulaire,
    () => compte.motDePasseOublie($('#ou-mail').value.trim(), location.origin + location.pathname),
    () =>
      L(
        'Si un compte existe avec cette adresse, un message vient de partir.',
        'إذا كان هناك حساب بهذا العنوان، فقد أُرسلت إليه رسالة.',
      ),
  );
