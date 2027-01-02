/* Le lien reçu par e-mail (invitation, ou mot de passe oublié) : le parent choisit son mot de passe, puis son suivi
   s'ouvre. Un lien direct n'est utilisé qu'après « Continuer » : certaines messageries ouvrent les liens toutes seules.
   La session du lien reste en mémoire : rien n'est enregistré sur l'appareil avant le nouveau mot de passe. */
import {esc} from '../../core/texte.js';
import {safely} from '../../core/outils.js';
import {L} from '../../i18n/langue.js';
import {ui} from '../../state/interface.js';
import {st} from '../../state/store.js';
import {lireLien} from '../../sync/supabase/lien.js';
import {OUVERT, compte} from '../../sync/supabase/suivi.js';
import {openSheet, toast} from '../components/fenetres.js';
import {$} from '../dom.js';
import {REFUS, aCorriger, champ, conseil} from './mot-de-passe.js';
import {ERREURS, afficherPage, ouvrirSuivi} from './suivi-famille.js';

/* Le lien de l'adresse actuelle, aussitôt retiré : il ne doit rester ni à l'écran, ni dans l'historique. */
export function lienRecu() {
  const lien = OUVERT ? lireLien(location.hash) : null;
  if (lien) safely(() => history.replaceState(null, '', location.pathname + location.search));
  return lien;
}

const boutonConnexion = () =>
  `<button class="btn2" type="button" data-act="lp-fin">${L('Se connecter', 'تسجيل الدخول')}</button>`;

const PAGES = {
  geste: ({lien}) => `<div class="card"><h2>${
    lien.type === 'invite'
      ? L('Bienvenue dans Zahrati', 'مرحبًا بكم في «زهرتي»')
      : L('Nouveau mot de passe', 'كلمة مرور جديدة')
  }</h2>
    <p class="lead2">${L(
      'Touchez « Continuer » pour choisir votre mot de passe. Le lien ne sert qu’une fois.',
      'المسوا «متابعة» لاختيار كلمة المرور. يُستعمل الرابط مرة واحدة فقط.',
    )}</p>
    <button class="btn" type="button" data-act="lp-encore">${L('Continuer', 'متابعة')}</button>
    <button class="lnk" type="button" data-act="lp-fin">${L('Annuler', 'إلغاء')}</button></div>`,
  lecture: () => `<div class="card"><p>${L('Ouverture du lien…', 'جارٍ فتح الرابط…')}</p></div>`,
  perime() {
    const texte = L(
      'Il ne sert qu’une fois et pour peu de temps. Demandez-en un nouveau. Si votre mot de passe est déjà choisi, ' +
        'connectez-vous.',
      'يُستعمل مرة واحدة ولوقت قصير. اطلبوا رابطًا جديدًا. وإذا سبق أن اخترتم كلمة المرور فسجّلوا الدخول.',
    );
    return `<div class="card"><h2>${L('Ce lien n’est plus valable', 'هذا الرابط لم يعد صالحًا')}</h2>
      <p class="lead2">${texte}</p>
      <button class="btn" type="button" data-act="fa-oublie">${L('Recevoir un nouveau lien', 'استلام رابط جديد')}</button>
      ${boutonConnexion()}</div>`;
  },
  panne: ({raison}) => `<div class="card"><p class="warn" role="alert">${ERREURS[raison]()}</p>
    <button class="btn" data-act="lp-encore">${L('Réessayer', 'إعادة المحاولة')}</button></div>`,
  pret({lien, email}) {
    const intro =
      lien.type === 'invite'
        ? L(
            'Bienvenue. Choisissez le mot de passe de votre compte parent.',
            'مرحبًا بكم. اختاروا كلمة المرور لحساب الوالدين الخاص بكم.',
          )
        : L(
            'Choisissez un nouveau mot de passe pour votre compte parent.',
            'اختاروا كلمة مرور جديدة لحساب الوالدين الخاص بكم.',
          );
    const verifier = L(
      'Vérifiez que c’est bien votre adresse. Sinon, annulez.',
      'تأكدوا من أن هذا عنوانكم. وإلا فألغوا العملية.',
    );
    return `<form class="card" id="lp-form"><h2>${L('Choisir mon mot de passe', 'اختيار كلمة المرور')}</h2>
      <p class="lead2">${intro}</p>
      <label class="lab" for="lp-mail">${L('Adresse e-mail', 'البريد الإلكتروني')}</label>
      <input class="in" id="lp-mail" type="email" dir="ltr" autocomplete="username" readonly value="${esc(email)}">
      <p class="small">${verifier}</p>
      ${champ('lp-nouveau', L('Mot de passe', 'كلمة المرور'), 'new-password')}
      <p class="small">${conseil()}</p>
      ${champ('lp-encore', L('Le mot de passe, encore une fois', 'كلمة المرور مرة أخرى'), 'new-password')}
      <p class="warn" role="alert" hidden></p>
      <button class="btn" type="submit">${L('Enregistrer', 'حفظ')}</button>
      <button class="lnk" type="button" data-act="lp-fin">${L('Annuler', 'إلغاء')}</button></form>`;
  },
};
const montrer = (page, etat = {}) => {
  ui.lien = {...ui.lien, ...etat};
  afficherPage(() => PAGES[page](ui.lien));
};

/* Le geste du parent, ou « Réessayer » : un lien direct est d'abord échangé contre sa session. */
export async function ouvrirLien() {
  let {lien} = ui.lien;
  if (lien.perime) return montrer('perime');
  montrer('lecture');
  if (lien.jeton) {
    const o = await compte.ouvrirLien(lien);
    if (ui.lien?.lien !== lien) return o.ok && compte.oublierLien(o.lien); // un autre lien a été ouvert entre-temps
    if (!o.ok) return o.raison === 'lien' ? montrer('perime') : montrer('panne', {raison: o.raison});
    lien = ui.lien.lien = o.lien;
  }
  const r = await compte.compteDuLien(lien);
  if (ui.lien?.lien !== lien) return; // un autre lien a été ouvert entre-temps
  if (r.ok) return montrer('pret', {email: r.email});
  return r.raison === 'lien' ? montrer('perime') : montrer('panne', {raison: r.raison});
}

/* Un compte parent ne s'ouvre jamais à côté de profils d'enfants. */
export function recevoirLien(lien) {
  if (!st.ok) {
    ui.lien = {lien};
    return lien.jeton ? montrer('geste') : ouvrirLien();
  }
  if (lien.acces) compte.oublierLien(lien);
  const texte = lien.jeton
    ? L(
        'Cet appareil contient des profils d’enfants : le compte d’un parent ne s’y ouvre pas. Rien n’a changé ici. ' +
          'Votre lien reste valable : ouvrez-le sur un téléphone sans profil d’enfant, ou dans un autre navigateur.',
        'يحتوي هذا الجهاز على ملفات أطفال، ولا يُفتح فيه حساب أحد الوالدين. لم يتغير شيء هنا. ' +
          'ما زال رابطكم صالحًا: افتحوه على هاتف بلا ملفات أطفال، أو في متصفح آخر.',
      )
    : L(
        'Cet appareil contient des profils d’enfants : le compte d’un parent ne s’y ouvre pas. Rien n’a changé ici. ' +
          'Demandez un nouveau lien, puis ouvrez-le sur un téléphone sans profil d’enfant, ou dans un autre navigateur.',
        'يحتوي هذا الجهاز على ملفات أطفال، ولا يُفتح فيه حساب أحد الوالدين. لم يتغير شيء هنا. ' +
          'اطلبوا رابطًا جديدًا، ثم افتحوه على هاتف بلا ملفات أطفال، أو في متصفح آخر.',
      );
  openSheet(`<h2 id="sht">${L('Ce lien est pour un parent', 'هذا الرابط لأحد الوالدين')}</h2>
    <p class="lead">${texte}</p>
    <button class="btn" data-act="close">${L('J’ai compris', 'فهمت')}</button>`);
}

export async function choisirMotDePasse(formulaire) {
  const bouton = formulaire.querySelector('[type=submit]');
  if (bouton.disabled) return;
  const alerte = formulaire.querySelector('[role=alert]');
  const dire = raison => {
    alerte.textContent = raison ? (REFUS[raison] || ERREURS[raison])() : '';
    alerte.hidden = !raison;
  };
  const nouveau = $('#lp-nouveau').value;
  const faute = aCorriger(nouveau, $('#lp-encore').value);
  dire(faute);
  if (faute) return;
  const {lien, email} = ui.lien;
  bouton.disabled = true;
  const r = await compte.choisirMotDePasse(lien, nouveau);
  bouton.disabled = false;
  if (ui.lien?.lien !== lien) return; // annulé entre-temps
  if (r.raison === 'lien') return montrer('perime');
  if (!r.ok && r.raison !== 'rattachement') return dire(r.raison);
  ui.lien = null;
  ouvrirSuivi({email, erreur: r.ok ? '' : r.raison});
  if (r.ok) toast(L('Mot de passe enregistré', 'تم حفظ كلمة المرور'));
}

export function quitterLien() {
  const {lien} = ui.lien;
  ui.lien = null;
  if (lien.acces) compte.oublierLien(lien);
  ouvrirSuivi();
}
