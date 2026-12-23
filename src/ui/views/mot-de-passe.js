/* Le parent change son mot de passe, sur son téléphone. Mot de passe oublié : voir lien-parent.js. */
import {L} from '../../i18n/langue.js';
import {ui} from '../../state/interface.js';
import {compte} from '../../sync/supabase/suivi.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {$} from '../dom.js';
import {ERREURS, signaler} from './suivi-famille.js';

const MIN = 12; // comme le réglage « Minimum password length » des deux projets
const MAX_OCTETS = 72; // au-delà, le serveur refuse

export const REFUS = {
  court: () =>
    L(
      `Le nouveau mot de passe doit avoir au moins ${MIN} caractères.`,
      `يجب أن تتكوّن كلمة المرور الجديدة من ${MIN} حرفًا على الأقل.`,
    ),
  long: () => L('Le nouveau mot de passe est trop long.', 'كلمة المرور الجديدة طويلة جدًا.'),
  different: () =>
    L('Les deux nouveaux mots de passe ne sont pas identiques.', 'كلمتا المرور الجديدتان غير متطابقتين.'),
  meme: () =>
    L(
      'Le nouveau mot de passe doit être différent de l’actuel.',
      'يجب أن تختلف كلمة المرور الجديدة عن الحالية.',
    ),
  actuel: () => L('Le mot de passe actuel est incorrect.', 'كلمة المرور الحالية غير صحيحة.'),
  faible: () =>
    L(
      'Ce mot de passe est trop faible. Choisissez-en un plus long.',
      'كلمة المرور هذه ضعيفة. اختاروا كلمة أطول.',
    ),
  incertain: () =>
    L(
      'La connexion a coupé : le changement a peut-être été fait. Réessayez ; si l’actuel est refusé, tapez le nouveau.',
      'انقطع الاتصال: ربما تمّ التغيير. أعيدوا المحاولة، وإذا رُفضت كلمة المرور الحالية فاكتبوا الجديدة.',
    ),
};

export function aCorriger(nouveau, encore, actuel) {
  if (nouveau.length < MIN) return 'court';
  if (new TextEncoder().encode(nouveau).length > MAX_OCTETS) return 'long';
  if (nouveau !== encore) return 'different';
  return nouveau === actuel ? 'meme' : '';
}

export const champ = (id, nom, role) => `<label class="lab" for="${id}">${nom}</label>
  <input class="in" id="${id}" type="password" dir="ltr" autocomplete="${role}" required maxlength="200">`;

export const conseil = () =>
  L(
    `${MIN} caractères au moins. Le plus sûr : un gestionnaire de mots de passe le crée et le garde.`,
    `${MIN} حرفًا على الأقل. الأكثر أمانًا: أن ينشئها ويحفظها مدير كلمات المرور.`,
  );

export function ouvrirMotDePasse() {
  const autres = L(
    'Les autres appareils connectés à votre compte devront se reconnecter. Les tablettes des enfants restent reliées.',
    'ستحتاج الأجهزة الأخرى المتصلة بحسابكم إلى تسجيل الدخول من جديد. تبقى لوحات الأطفال مرتبطة.',
  );
  openSheet(`<form id="mp-form"><h2 id="sht">${L('Changer mon mot de passe', 'تغيير كلمة المرور')}</h2>
    ${champ('mp-actuel', L('Mot de passe actuel', 'كلمة المرور الحالية'), 'current-password')}
    ${champ('mp-nouveau', L('Nouveau mot de passe', 'كلمة المرور الجديدة'), 'new-password')}
    <p class="small">${conseil()}</p>
    ${champ('mp-encore', L('Le nouveau, encore une fois', 'كلمة المرور الجديدة مرة أخرى'), 'new-password')}
    <p class="small">${autres}</p>
    <p class="warn" role="alert" hidden></p>
    <button class="btn" type="submit">${L('Changer', 'تغيير')}</button>
    <button class="lnk" type="button" data-act="close">${L('Annuler', 'إلغاء')}</button></form>`);
}

export async function changerMotDePasse(formulaire) {
  const bouton = formulaire.querySelector('[type=submit]');
  if (bouton.disabled) return;
  const alerte = formulaire.querySelector('[role=alert]');
  const dire = raison => {
    alerte.textContent = raison ? (REFUS[raison] || ERREURS[raison])() : '';
    alerte.hidden = !raison;
  };
  const [actuel, nouveau, encore] = ['actuel', 'nouveau', 'encore'].map(n => $(`#mp-${n}`).value);
  const faute = aCorriger(nouveau, encore, actuel);
  dire(faute);
  if (faute) return;
  const fa = ui.fa;
  bouton.disabled = true;
  const r = await compte.changerMotDePasse(actuel, nouveau);
  bouton.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  const ouverte = formulaire.isConnected && !$('#sheet').hidden;
  if (r.ok || r.raison === 'session') {
    if (ouverte) closeSheet(true);
    return r.ok ? toast(L('Mot de passe changé', 'تم تغيير كلمة المرور')) : signaler(r.raison);
  }
  // fenêtre fermée avant la réponse : le parent doit quand même savoir que rien n'a changé
  if (ouverte) dire(r.raison);
  else toast((REFUS[r.raison] || ERREURS[r.raison])());
}
