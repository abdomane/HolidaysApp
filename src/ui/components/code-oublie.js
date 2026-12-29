/* Code parent oublié. Tablette reliée et en ligne : le mot de passe du compte parent, vérifié une fois. Sinon : un calcul,
   24 heures après la demande. Dans les deux cas le parent choisit ensuite un nouveau code, et l'espace parent le dit. */
import {iso} from '../../core/dates.js';
import {NB} from '../../core/texte.js';
import {dLow, hm} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {demanderUnCode, etatCode, suivreLaDemande} from '../../state/code.js';
import {ui} from '../../state/interface.js';
import {heureDuServeur} from '../../sync/heure.js';
import {OUVERT, parentDeLaTablette, suivi} from '../../sync/supabase/suivi.js';
import {$} from '../dom.js';
import {openSheet} from './fenetres.js';
import {choisirCode, gateClosed, mathGate} from './porte.js';

const quand = t => {
  const jour = dLow(iso(new Date(t)));
  return L(`${jour} à ${hm(t)}`, `${jour}، الساعة ${hm(t)}`);
};
const titre = () => `<h2 id="sht">${L('Code parent oublié', 'نسيان رمز الوالدين')}</h2>`;
const retour = () =>
  `<button class="lnk" type="button" data-act="co-retour">${L('Retour au code', 'العودة إلى الرمز')}</button>`;
const fenetre = corps => openSheet(titre() + corps + retour(), {onClose: gateClosed});

const ERREURS = {
  identifiants: () => L('Adresse ou mot de passe incorrect.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
  limite: () => L('Trop d’essais. Attendez quelques minutes.', 'محاولات كثيرة جدًا. انتظروا بضع دقائق.'),
  autre: () =>
    L(
      'Ce compte n’est pas celui d’un parent de cette tablette.',
      'هذا الحساب ليس لأحد والدَي أطفال هذه اللوحة.',
    ),
  reseau: () => L('Impossible de vérifier : pas de connexion.', 'تعذّر التحقق: لا يوجد اتصال.'),
  serveur: () =>
    L(
      'Impossible de vérifier pour l’instant. Réessayez plus tard.',
      'تعذّر التحقق حاليًا. أعيدوا المحاولة لاحقًا.',
    ),
};

export function codeOublie() {
  if (!ui.gate) return;
  if (OUVERT && suivi.etat() && navigator.onLine) parLeCompte();
  else parLeDelai();
}

function parLeCompte() {
  openSheet(
    `<form id="co">${titre()}
    <p class="lead">${L(
      'Entrez l’adresse et le mot de passe de votre compte parent.',
      'أدخلوا البريد الإلكتروني وكلمة المرور لحسابكم.',
    )}</p>
    <label class="lab" for="co-mail">${L('Adresse e-mail', 'البريد الإلكتروني')}</label>
    <input class="in" id="co-mail" type="email" dir="ltr" autocomplete="off" required maxlength="254">
    <label class="lab" for="co-mdp">${L('Mot de passe', 'كلمة المرور')}</label>
    <input class="in" id="co-mdp" type="password" dir="ltr" autocomplete="off" required maxlength="200">
    <p class="small">${L(
      'Il sert une seule fois et n’est pas gardé. Si la tablette propose de l’enregistrer, refusez.',
      'تُستعمل مرة واحدة ولا تُحفظ. إذا اقترحت اللوحة حفظها فارفضوا.',
    )}</p>
    <p class="warn" id="co-err" role="alert" hidden></p>
    <button class="btn" type="submit">${L('Vérifier', 'تحقّق')}</button>
    <button class="btn2" id="co-delai" type="button" data-act="co-delai" ${etatCode().dem ? '' : 'hidden'}>${L(
      'Continuer sans le compte',
      'المتابعة دون الحساب',
    )}</button>
    ${retour()}</form>`,
    {
      onClose(ok) {
        $('#co-mdp').value = ''; // la fenêtre fermée reste dans la page
        gateClosed(ok);
      },
    },
  );
}
export async function verifierCompte(f) {
  const bouton = f.querySelector('[type=submit]'),
    famille = suivi.etat()?.famille,
    porte = ui.gate;
  if (bouton.disabled || !porte || !famille) return;
  bouton.disabled = true;
  $('#co-err').hidden = true;
  const motDePasse = $('#co-mdp').value;
  $('#co-mdp').value = '';
  const r = await parentDeLaTablette(famille, $('#co-mail').value.trim(), motDePasse);
  if (ui.gate !== porte || !f.isConnected) return; // la fenêtre a été fermée entre-temps
  if (r.ok) {
    porte.oubli = true;
    return choisirCode();
  }
  bouton.disabled = false;
  $('#co-err').textContent = ERREURS[r.raison]();
  $('#co-err').hidden = false;
  /* le serveur ne répond pas : la tablette est comme hors ligne */
  if (r.raison === 'reseau' || r.raison === 'serveur') $('#co-delai').hidden = false;
}

export async function parLeDelai() {
  const porte = ui.gate;
  if (!porte) return;
  if (!etatCode().dem) return proposerLaDemande();
  fenetre(`<p class="lead" id="co-heure">${L('Vérification de l’heure…', 'جارٍ التحقق من الوقت…')}</p>`);
  const affiche = $('#co-heure');
  const heure = await heureDuServeur();
  if (ui.gate !== porte || !affiche.isConnected) return;
  const reste = suivreLaDemande(heure);
  if (!reste) {
    porte.oubli = true;
    return mathGate();
  }
  fenetre(`<p class="lead">${L(
    'La demande est faite. Un nouveau code pourra être choisi à partir de ce moment :',
    'سُجّل الطلب. يمكن اختيار رمز جديد ابتداءً من:',
  )}</p><p class="okm" id="co-fin">${quand(Date.now() + reste)}</p>
  <p class="small">${L(
    `Revenez alors ici et touchez encore «${NB}Code oublié${NB}». Entrer le bon code annule la demande.`,
    'عودوا حينها إلى هنا واضغطوا من جديد على «هل نُسي الرمز؟». إدخال الرمز الصحيح يلغي الطلب.',
  )}</p>`);
}
function proposerLaDemande() {
  const compte = OUVERT && suivi.etat();
  fenetre(
    `<p class="lead">${L(
      'Pour que les enfants ne puissent pas changer le code, il faut attendre 24 heures après la demande.',
      'حتى لا يغيّر الأطفال الرمز، يجب الانتظار 24 ساعة بعد الطلب.',
    )}</p>${
      compte
        ? `<p class="small">${L(
            'Avec Internet, le mot de passe de votre compte parent suffit, sans attendre.',
            'مع الإنترنت، تكفي كلمة المرور لحسابكم دون انتظار.',
          )}</p>`
        : ''
    }<button class="btn" data-act="co-demande">${L('Demander un nouveau code', 'طلب رمز جديد')}</button>`,
  );
}
export function demanderNouveauCode() {
  if (!ui.gate) return;
  demanderUnCode();
  parLeDelai();
}

/* Dans l'espace parent : le code a été changé après un oubli. */
export function avisCodeChange() {
  const {chg, avis} = etatCode();
  if (!avis) return '';
  return `<div class="card" id="c-avis"><h2>${L('Le code parent a été changé', 'تغيّر رمز الوالدين')}</h2>
    <p>${L(
      `Il a été changé avec «${NB}Code oublié${NB}», ${quand(chg)}. Si ce n’était pas vous, choisissez-en un autre dans ` +
        `«${NB}Réglages et sauvegarde${NB}».`,
      `تغيّر عن طريق «هل نُسي الرمز؟»، ${quand(chg)}. إن لم تكونوا أنتم من غيّره، فاختاروا رمزًا آخر في ` +
        '«الإعدادات والنسخ الاحتياطي».',
    )}</p>
    <button class="btn2" data-act="avis-ok">${L('J’ai compris', 'فهمت')}</button></div>`;
}
/* Reste dans les réglages, même après « J'ai compris ». */
export function dernierChangement() {
  const {chg} = etatCode();
  return chg
    ? `<p class="small" id="cc-le">${L('Dernier changement', 'آخر تغيير')}${NB}: ${quand(chg)}</p>`
    : '';
}
