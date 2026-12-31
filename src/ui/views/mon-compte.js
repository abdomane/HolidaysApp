/* Le compte du parent, sur son téléphone : son adresse, son mot de passe et sa déconnexion ; voir et retirer les autres parents, supprimer son compte (migration 14). */
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {ui} from '../../state/interface.js';
import {compte} from '../../sync/supabase/suivi.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {$} from '../dom.js';
import {ic} from '../icones.js';
import {REFUS, champ} from './mot-de-passe.js';
import {jourCourt} from './suivi-dates.js';
import {ERREURS, actualiserSuivi, signaler} from './suivi-famille.js';

const SUPPRIMER = () => L('Supprimer mon compte', 'حذف حسابي');

/* ——— « Mon compte », dans l'en-tête de tous les écrans du parent ——— */

export const MON_COMPTE = () => L('Mon compte', 'حسابي');
export async function ouvrirMonCompte() {
  const fa = ui.fa;
  openSheet(`<h2 id="sht">${MON_COMPTE()}</h2>
    <p class="lead"><bdi id="mc-adr">${esc(fa.adresse || L('Chargement…', 'جارٍ التحميل…'))}</bdi></p>
    <div class="mcb"><button class="btn2" data-act="fa-mdp">${ic('cadenas')}${L('Changer mon mot de passe', 'تغيير كلمة المرور')}</button>
    <button class="btn2" data-act="fa-quit" data-ic="sortir">${ic('sortir')}${L('Se déconnecter', 'تسجيل الخروج')}</button></div>`);
  if (fa.adresse) return;
  const lue = await compte.adresse();
  if (ui.fa !== fa) return; // déconnecté entre-temps
  fa.adresse = lue;
  const place = $('#mc-adr');
  if (place)
    place.textContent = lue || L('Adresse indisponible pour l’instant.', 'تعذّر عرض البريد الإلكتروني حاليًا.');
}

/* ——— Les autres parents : le propriétaire seulement ——— */

function ligneParent({id, email, le}) {
  const depuis = L(`Accès depuis le ${jourCourt(le)}`, `لديه حق الدخول منذ ${jourCourt(le)}`);
  return `<li><span><b dir="ltr">${esc(email)}</b><br><small>${esc(depuis)}</small></span>
    <button class="btn2 danger" data-act="pa-ret" data-id="${esc(id)}">${L('Retirer', 'إزالة')}</button></li>`;
}
export function carteAutresParents(moi) {
  if (!moi?.parents.length) return '';
  return `<section class="card sfd" id="c-autres"><h2>${L('Autres parents de la famille', 'أولياء الأمور الآخرون في العائلة')}</h2>
    <ul class="sfl">${moi.parents.map(ligneParent).join('')}</ul></section>`;
}
export function avantRetraitParent(b) {
  const p = ui.fa.lu?.moi?.parents.find(x => x.id === b.dataset.id);
  if (!p) return null;
  const effet = L(
    'Cette personne ne verra plus vos enfants et ses codes ne marcheront plus. Rien d’autre n’est effacé. Pour revenir, ' +
      'il lui faudra une nouvelle invitation.',
    'لن يرى هذا الشخص أطفالكم بعد الآن ولن تعمل رموزه. لا يُحذف أي شيء آخر. للعودة يلزمه دعوة جديدة.',
  );
  return {
    titre: L(`Retirer ce parent${NB}?`, 'إزالة هذا الوالد؟'),
    texte: `<bdi dir="ltr"><b>${esc(p.email)}</b></bdi><br>${effet}`,
    id: p.id,
    bouton: L('Retirer', 'إزالة'),
    danger: true,
  };
}
export async function retirerParent(b) {
  const fa = ui.fa;
  const r = await compte.retirerParent(b.dataset.id);
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (r.ok) toast(L('Accès retiré', 'أُزيل حق الدخول'));
  else signaler(r.raison);
  if (r.raison !== 'session') return actualiserSuivi();
}

/* ——— Supprimer son compte ——— */

/* Caché à l'administrateur, que la base refuse, et sans la migration 14. */
export const boutonSupprimer = moi =>
  moi && !moi.administrateur
    ? `<button class="lnk" type="button" data-act="mc-ouvrir">${SUPPRIMER()}</button>`
    : '';

function consequences({proprietaire, autres}, membre) {
  if (!proprietaire)
    return [
      L('Votre adresse et votre mot de passe sont effacés.', 'يُحذف بريدكم وكلمة المرور.'),
      L(
        'Les données de vos enfants restent en ligne pour l’autre parent. Pour les effacer aussi, retirez d’abord l’accord ' +
          'ou supprimez chaque enfant.',
        'تبقى بيانات أطفالكم على الإنترنت للوالد الآخر. لحذفها أيضًا، اسحبوا الموافقة أولًا أو احذفوا كل طفل.',
      ),
    ];
  return [
    L(
      'Votre compte et toutes les données en ligne de vos enfants sont effacés pour toujours.',
      'يُحذف حسابكم وكل بيانات أطفالكم على الإنترنت نهائيًا.',
    ),
    ...(autres
      ? [
          L(
            'L’autre parent de la famille perd aussi l’accès.',
            'يفقد الوالد الآخر في العائلة حق الدخول أيضًا.',
          ),
        ]
      : []),
    ...(membre
      ? [
          L(
            'Vous quittez vos groupes, et les défis que vous y avez créés disparaissent.',
            'تغادرون مجموعاتكم، وتختفي التحديات التي أنشأتموها فيها.',
          ),
        ]
      : []),
    L(
      'Les tablettes gardent leurs données, mais n’envoient plus rien.',
      'تحتفظ اللوحات ببياناتها، لكنها لا ترسل شيئًا بعد ذلك.',
    ),
  ];
}
export function ouvrirSuppression() {
  const {moi} = ui.fa.lu || {};
  if (!moi) return;
  openSheet(`<form id="mc-form"><h2 id="sht">${L(`Supprimer mon compte${NB}?`, 'حذف حسابي؟')}</h2>
    <ul class="mcl">${consequences(
      moi,
      ui.fa.lu.gf?.groupes.some(g => g.etat === 'membre'),
    )
      .map(x => `<li>${x}</li>`)
      .join('')}</ul>
    <p class="lead">${L('Personne ne pourra revenir en arrière.', 'لا يمكن لأحد التراجع عن ذلك.')}</p>
    ${champ('mc-mdp', L('Votre mot de passe, pour confirmer', 'كلمة المرور للتأكيد'), 'current-password')}
    <p class="warn" role="alert" hidden></p>
    <button class="btn danger" type="submit">${L('Supprimer pour toujours', 'حذف نهائي')}</button>
    <button class="lnk" type="button" data-act="close">${L('Annuler', 'إلغاء')}</button></form>`);
}
/* `partir` : revenir à l'accueil de l'application, une fois le compte supprimé. */
export async function supprimerCompte(formulaire, partir) {
  const bouton = formulaire.querySelector('[type=submit]');
  if (bouton.disabled) return;
  const alerte = formulaire.querySelector('[role=alert]');
  alerte.hidden = true;
  const fa = ui.fa;
  bouton.disabled = true;
  const r = await compte.supprimer($('#mc-mdp').value);
  bouton.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  const ouverte = formulaire.isConnected && !$('#sheet').hidden;
  if (r.ok || r.raison === 'session') {
    if (ouverte) closeSheet(true);
    if (!r.ok) return signaler(r.raison);
    partir();
    return toast(L('Compte supprimé', 'تم حذف الحساب'));
  }
  const texte = r.raison === 'actuel' ? REFUS.actuel() : ERREURS[r.raison]();
  // fenêtre fermée avant la réponse : le parent doit quand même savoir que rien n'a changé
  if (!ouverte) return toast(texte);
  alerte.textContent = texte;
  alerte.hidden = false;
}
