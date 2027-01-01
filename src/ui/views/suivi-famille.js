/* Le téléphone du parent : se connecter, aller d'un enfant à l'autre, répondre à leurs demandes, relier et retirer leurs
   tablettes. La page d'un enfant est dans suivi-enfant.js. */
import {possedees} from '../../core/pieces.js';
import {afficher, planDuJour} from '../../core/plans.js';
import {resume} from '../../core/suivi-parent.js';
import {NB, esc} from '../../core/texte.js';
import {hm} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {ECART, RYTHME, aRefaire, etale, reprise} from '../../sync/rythme.js';
import {OUVERT, compte} from '../../sync/supabase/suivi.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {boutonLangue} from '../components/drapeaux.js';
import {ill} from '../components/illustrations.js';
import {contact} from '../../i18n/politique.js';
import {carteRapports, ligneRapports} from '../components/rapports.js';
import {choisirPieces} from '../components/pieces-a-donner.js';
import {$, $$, focusKey, isTyping} from '../dom.js';
import {ic} from '../icones.js';
import {carteAccord, pageAccord} from './accord.js';
import {poserPied} from './confidentialite.js';
import {defisCard} from './defis-creer.js';
import {groupeOuvert, nomDuGroupeOuvert, pageGrandeFamille} from './grande-famille.js';
import {carteParents} from './inviter.js';
import {MON_COMPTE, boutonSupprimer, carteAutresParents} from './mon-compte.js';
import {quand} from './parent-suivi.js';
import {RUBRIQUES_TELEPHONE} from './rubriques.js';
import {
  avantAccord,
  enAttenteDe,
  envoi,
  envoiVieux,
  etatTablette,
  menuEnfant,
  reponse,
  resumeEnfant,
  rubrique,
  sansReponse,
  cleEnvoi,
  EN_ENVOI,
} from './suivi-enfant.js';
import {jourCourt} from './suivi-dates.js';
import {nomPlan} from './suivi-plans.js';
import {oublierCeux, oublierNoms, retenirNom} from './suivi-noms.js';

const DUREE_CODE = 10 * 60000; // comme `invitations.expire_le` dans la base

export const ERREURS = {
  identifiants: () => L('Adresse ou mot de passe incorrect.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
  limite: () => L('Trop d’essais. Attendez quelques minutes.', 'محاولات كثيرة جدًا. انتظروا بضع دقائق.'),
  famille: () =>
    L(
      'Ce compte n’a pas encore accès à une famille. La personne qui vous a invité doit confirmer votre adresse.',
      'ليس لهذا الحساب بعدُ عائلة. على من دعاكم أن يؤكد عنوانكم.',
    ),
  rattachement: () =>
    L(
      'Votre compte est prêt. La personne qui vous a invité doit maintenant confirmer votre accès : connectez-vous ' +
        'quand ce sera fait.',
      'حسابكم جاهز. على من دعاكم أن يؤكد الآن السماح لكم بالدخول: سجّلوا الدخول عندما يتم ذلك.',
    ),
  sansFamille: () =>
    L(
      'Ce compte n’a plus accès à une famille : un parent l’a retiré, ou la famille a été supprimée.',
      'لم يعد لهذا الحساب عائلة: أزاله أحد الوالدين أو حُذفت العائلة.',
    ),
  tropDeGroupes: () =>
    L('Une famille peut être dans 5 groupes au plus.', 'يمكن للعائلة أن تكون في 5 مجموعات كحد أقصى.'),
  participants: () =>
    L(
      'Un enfant n’est plus partagé ici. Actualisez, puis choisissez de nouveau.',
      'لم يعد أحد الأطفال مشارَكًا هنا. حدّثوا الصفحة ثم اختاروا من جديد.',
    ),
  defisPleins: () =>
    L('Trop de défis. Supprimez-en un ancien d’abord.', 'التحديات كثيرة جدًا. احذفوا تحديًا قديمًا أولًا.'),
  parentParti: () => L('Ce parent n’a déjà plus accès.', 'لم يعد لهذا الوالد حق الدخول.'),
  administrateur: () =>
    L(
      'Ce compte gère l’application : il ne se supprime pas ici.',
      'هذا الحساب يدير التطبيق: لا يمكن حذفه من هنا.',
    ),
  coupure: () =>
    L(
      'La connexion a coupé : votre compte est peut-être déjà supprimé. Fermez l’application, puis essayez de vous ' +
        'connecter.',
      'انقطع الاتصال: ربما حُذف حسابكم بالفعل. أغلقوا التطبيق ثم حاولوا تسجيل الدخول.',
    ),
  session: () =>
    L('Votre session est terminée. Connectez-vous de nouveau.', 'انتهت جلستكم. سجّلوا الدخول من جديد.'),
  reseau: () =>
    L(
      'Pas de connexion. Vérifiez Internet puis réessayez.',
      'لا يوجد اتصال. تحققوا من الإنترنت ثم أعيدوا المحاولة.',
    ),
  serveur: () =>
    L('Le service a un problème. Réessayez plus tard.', 'هناك مشكلة في الخدمة. أعيدوا المحاولة لاحقًا.'),
  deja: () => L('Une réponse a déjà été envoyée.', 'سبق إرسال ردّ.'),
  codeFamille: () =>
    L(
      'Code refusé : il est faux, expiré ou déjà trop utilisé. Demandez-en un nouveau.',
      'رُفض الرمز: إنه خاطئ أو منتهي الصلاحية أو استُعمل كثيرًا. اطلبوا رمزًا جديدًا.',
    ),
  codeIncomplet: () =>
    L('Code incomplet : il compte 16 lettres et chiffres.', 'الرمز ناقص: يتكوّن من 16 حرفًا ورقمًا.'),
  codeInvitation: () =>
    L(
      'Ce code n’est pas valable. Demandez-en un nouveau à la personne qui vous a invité.',
      'هذا الرمز غير صالح. اطلبوا رمزًا جديدًا ممن دعاكم.',
    ),
  adresse: () => L('Vérifiez l’adresse e-mail.', 'تحققوا من البريد الإلكتروني.'),
  famillePleine: () => L('Votre famille a déjà 4 parents.', 'في عائلتكم أربعة حسابات للوالدين.'),
  plusDePlace: () => L('Il n’y a plus de place pour une nouvelle famille.', 'لم يعد هناك مكان لعائلة جديدة.'),
  dejaRattache: () => L('Cette personne a déjà une famille.', 'لهذا الشخص عائلة من قبل.'),
  dejaMembre: () => L('Votre famille est déjà dans ce groupe.', 'عائلتكم في هذه المجموعة بالفعل.'),
  tropDeCodes: () =>
    L(
      'Trois codes sont déjà valables. Attendez la fin de l’un d’eux.',
      'هناك ثلاثة رموز صالحة. انتظروا انتهاء أحدها.',
    ),
  groupePlein: () => L('Le groupe a déjà 10 familles.', 'بلغت المجموعة 10 عائلات.'),
  demandePartie: () => L('Cette demande n’existe plus.', 'لم يعد هذا الطلب موجودًا.'),
  traitee: () =>
    L('Trop tard : la tablette a déjà traité cette réponse.', 'فات الأوان: عالجت اللوحة هذا الردّ بالفعل.'),
};
const erreur = () => (ui.fa.erreur ? `<p class="warn" role="alert">${ERREURS[ui.fa.erreur]()}</p>` : '');

function formulaire() {
  const {email, occupe} = ui.fa;
  const envoyer = occupe ? L('Connexion en cours…', 'جارٍ تسجيل الدخول…') : L('Se connecter', 'تسجيل الدخول');
  const aide = L(
    'Suivez le programme de vos enfants depuis cet appareil.',
    'تابعوا برنامج أطفالكم من هذا الجهاز.',
  );
  const retour = L('Retour', 'رجوع');
  const sansCode = L(
    `Pas encore de code${NB}? L’application est en essai avec quelques familles. Écrivez à ${contact()}.`,
    `ليس لديكم رمز بعد؟ التطبيق قيد التجربة مع بعض العائلات. راسلونا على ${contact()}.`,
  );
  return `<form class="card" id="fa-form">
    <button class="lnk choix-r" type="button" data-act="fa-retour">${retour}</button>
    <h2>${L('Se connecter', 'تسجيل الدخول')}</h2>
    <p class="lead2">${aide}</p>
    ${erreur()}
    <label class="lab" for="fa-mail">${L('Adresse e-mail', 'البريد الإلكتروني')}</label>
    <input class="in" id="fa-mail" type="email" dir="ltr" autocomplete="username"
      required maxlength="254" value="${esc(email)}">
    <label class="lab" for="fa-mdp">${L('Mot de passe', 'كلمة المرور')}</label>
    <input class="in" id="fa-mdp" type="password" dir="ltr" autocomplete="current-password" required maxlength="200">
    <button class="btn" type="submit" ${occupe ? 'disabled' : ''}>${envoyer}</button>
    <div class="fa-aide"><button class="lnk" type="button" data-act="fa-oublie">${L('Mot de passe oublié', 'نسيت كلمة المرور')}</button>
    <button class="btn2" type="button" data-act="inv-entrer">${L('J’ai un code', 'لديّ رمز دعوة')}</button></div>
    <p class="small sans-code">${sansCode}</p></form>${carteRapports()}`;
}

const ILLISIBLE = {
  version: () =>
    L(
      'La tablette a une version plus récente : rechargez cette application.',
      'لدى اللوحة إصدار أحدث: أعيدوا تحميل هذا التطبيق.',
    ),
  illisible: () => L('Les données de cet enfant sont illisibles.', 'بيانات هذا الطفل غير مقروءة.'),
};
/* ——— Les tablettes ——— */

/* Les prénoms viennent des copies : avant le premier envoi, on ne les connaît pas. */
const prenomsDe = t => {
  const copies = ui.fa.lu.enfants.filter(e => e.kid && t.enfants.includes(e.gid));
  return copies.map(e => kidName(e.kid)).join(L(', ', '، '));
};
function ligneTablette(t) {
  const inconnus = t.enfants.length
    ? L('Premier envoi attendu', 'في انتظار أول إرسال')
    : L('Aucun enfant sur cette tablette', 'لا يوجد طفل على هذه اللوحة');
  const date = t.vu
    ? L(`Dernier envoi${NB}: `, 'آخر إرسال: ') + quand(t.vu)
    : L(`Reliée${NB}: `, 'تاريخ الربط: ') + quand(t.le);
  return `<li><span><b>${esc(prenomsDe(t) || inconnus)}</b><br><small>${esc(date)}</small></span>
    <button class="btn2 danger" data-act="fa-ret" data-id="${esc(t.id)}">${L('Retirer', 'إزالة')}</button></li>`;
}
function carteTablettes({tablettes}) {
  const aide = L(
    'Pour suivre un enfant, reliez sa tablette avec un code.',
    'لمتابعة طفل، اربطوا لوحته برمز.',
  );
  return `<section class="card sfd" id="c-tab"><h2>${L('Tablettes', 'اللوحات')}</h2>
    ${tablettes.length ? `<ul class="sfl">${tablettes.map(ligneTablette).join('')}</ul>` : ''}
    <div class="sfrel"><p class="small">${aide}</p>
    <button class="btn2 main" data-act="fa-code">${L('Relier une tablette', 'ربط لوحة')}</button></div></section>`;
}

function fenetreDuCode(code) {
  const fin = hm(Date.now() + DUREE_CODE);
  const etapes = [
    L('Sur la tablette de l’enfant, ouvrez l’Espace parent.', 'على لوحة الطفل، افتحوا ركن الوالدين.'),
    L(
      'Dans « Enfants et famille », trouvez la carte « Suivi à distance ».',
      'في «الأطفال والعائلة»، ابحثوا عن بطاقة «المتابعة عن بُعد».',
    ),
    L(
      'Tapez ce code et choisissez les enfants à suivre.',
      'اكتبوا هذا الرمز واختاروا الأطفال المراد متابعتهم.',
    ),
  ];
  openSheet(
    `<h2 id="sht">${L('Relier une tablette', 'ربط لوحة')}</h2>
    <p class="fcode" id="fa-lecode" dir="ltr">${esc(code.match(/.{4}/g).join('-'))}</p>
    <p class="lead">${L(`Valable jusqu’à ${fin}, une seule fois.`, `صالح حتى ${fin}، ولمرة واحدة.`)}</p>
    <ol class="steps">${etapes.map(e => `<li>${e}</li>`).join('')}</ol>
    <button class="btn" data-act="close">${L('C’est fait', 'تمّ')}</button>`,
    {onClose: () => actualiserSuivi()},
  );
}

/* ——— Accueil, menu d'un enfant, rubrique ——— */

/* Où en est le parent : {}, {gid}, {gid, rub}, {gid, rub, pid} (un plan), {compte: true}, {df: true} (les défis),
   {gf: true} (les groupes) ou {gf: id} (un groupe). Chaque pas vers
   l'intérieur s'ajoute à l'historique : le bouton « retour » du téléphone remonte d'un écran au lieu de quitter. */
const niveau = ({gid, rub, pid, compte: c, gf, df}) => {
  if (typeof gf === 'string') return 2;
  return c || gf || df || (gid && !rub) ? 1 : gid ? (pid ? 3 : 2) : 0;
};
function placer(ou) {
  ui.fa.ou = ou;
  closeSheet(true);
  renderSuiviFamille();
  scrollTo(0, 0);
  $('#sf-h').focus({preventScroll: true});
}
export function aller(ou) {
  const pile = history.state?.pile || 0;
  if (niveau(ou) > niveau(ui.fa.ou)) history.pushState({fa: ou, pile: pile + 1}, '');
  else history.replaceState({fa: ou, pile}, '');
  placer(ou);
}
export function remonter() {
  if (history.state?.pile) return history.back(); // la suite est dans « popstate »
  const {gid, rub, pid, gf} = ui.fa.ou;
  aller(typeof gf === 'string' ? {gf: true} : pid ? {gid, rub} : rub ? {gid} : {});
}
/* Au retour dans l'application, le parent retrouve la page de l'enfant, qui liste ses rubriques. Une fenêtre
   ouverte, avec ce qu'il était en train d'écrire, reste en place. */
export function revenirAuxRubriques() {
  const {gid, rub, pid} = ui.fa?.ou || {};
  if (!rub || !$('#sheet').hidden) return;
  const pas = pid ? 2 : 1;
  if ((history.state?.pile || 0) >= pas) history.go(-pas);
  else aller({gid});
}
addEventListener('popstate', e => {
  if (ui.fa && !ui.fa.page) placer(e.state?.fa || {});
});
export const ouvrirRubrique = rub => aller({gid: ici().e.gid, rub});
export const ouvrirPlanLu = pid => aller({gid: ici().e.gid, rub: 'plans', pid});

/* Sur grand écran, la liste et les rubriques restent à côté du contenu. */
const grand = matchMedia('(min-width: 900px)');
grand.addEventListener('change', () => ui.fa && renderSuiviFamille());

/* Les enfants lisibles, avec leur résumé. Ceux qui attendent une réponse passent en tête. */
function lisibles() {
  const vus = ui.fa.lu.enfants
    .filter(e => e.kid)
    .map(e => {
      afficher(e.kid, planDuJour(e.kid));
      const r = resume(e.kid, e.malus, undefined, e.coef);
      return {e, r, n: enAttenteDe(e, r.attentes)};
    });
  return [...vus.filter(v => v.n), ...vus.filter(v => !v.n)];
}
/* L'enfant affiché ; sur grand écran, le premier de la liste si aucun n'est choisi. */
function ici(vus = lisibles()) {
  const {gid, compte: c, gf, df} = ui.fa.ou;
  return vus.find(v => v.e.gid === gid) || (grand.matches && !c && !gf && !df ? vus[0] : undefined);
}

function ligneEnfant({e, r, n}, courant) {
  const k = e.kid;
  const attend = `<em class="sfq att">${L('Attend votre réponse', 'بانتظار ردّكم')} · ${n}</em>`;
  const vieux = e.relie && envoiVieux(e) ? L(`Dernier envoi${NB}: `, 'آخر إرسال: ') + jourCourt(e.le) : '';
  const tablette = `<em class="sfq${envoiVieux(e) ? ' vieux' : ''}">${esc(vieux || etatTablette(e.relie))}</em>`;
  return `<button class="sfk" data-act="fa-enfant" data-gid="${esc(e.gid)}" style="--km:${kidColor(k)}"
      ${courant ? 'aria-current="true"' : ''}>
    <span class="av" aria-hidden="true">${esc(initial(k))}</span>
    <span class="sfkn"><b>${esc(kidName(k))}</b>
      <small><span>${ill('star')}${N(r.etoiles.avail, 'st')}</span><span>${ill('coin')}${N(r.pieces, 'pc')}</span></small>
      ${n ? attend : ''}${!n || envoiVieux(e) ? tablette : ''}</span>${ic('right')}</button>`;
}
function boutonGrandeFamille(gf, courant) {
  const n = gf.groupes.reduce((a, g) => a + g.demandes.length, 0);
  const aide = n
    ? `<em class="sfq att">${L('Demandes à valider', 'طلبات بانتظار موافقتكم')} · ${n}</em>`
    : `<small>${L('Des défis avec d’autres familles', 'تحديات مع عائلات أخرى')}</small>`;
  return `<button data-act="gf-ouvrir" ${courant ? 'aria-current="page"' : ''}>
      <i class="sfi" aria-hidden="true">${ic('crown')}</i>
      <span>${L('Groupes', 'المجموعات')}${aide}</span>${ic('right')}</button>`;
}
const boutonDefis = courant => `<button data-act="fa-defis" ${courant ? 'aria-current="page"' : ''}>
      <i class="sfi" aria-hidden="true">${ic('trophy')}</i>
      <span>${L('Défis', 'التحديات')}<small>${L('Créer un défi, voir ceux en cours', 'إنشاء تحدٍّ والاطّلاع على التحديات الجارية')}</small></span>${ic('right')}</button>`;
function sousCompte(inv) {
  const n = inv?.demandes.filter(d => d.verifiee).length;
  return n
    ? `<em class="sfq att">${L('Un parent à confirmer', 'تأكيد أحد الوالدين')} · ${n}</em>`
    : `<small>${L('Relier, inviter, votre accord', 'ربط ودعوة وموافقتكم')}</small>`;
}
function accueil(vus, courant) {
  const {lu, ou} = ui.fa;
  const combien = lu.sansCopie ? N(lu.sansCopie, 'k') : '';
  const attente = L(
    `Tablette reliée. Premier envoi attendu pour ${combien}.`,
    `اللوحة مرتبطة. في انتظار أول إرسال: ${combien}.`,
  );
  const sansTablette = L(
    'Aucune tablette n’est encore reliée à votre compte.',
    'لا توجد لوحة مرتبطة بحسابكم بعد.',
  );
  const aucun =
    !lu.enfants.length && !lu.sansCopie
      ? `<div class="card vide">${ill('owl', 'vh')}<p>${sansTablette}</p></div>`
      : '';
  const illisibles = lu.enfants
    .filter(e => e.erreur)
    .map(e => `<article class="card sfx"><p class="warn">${ILLISIBLE[e.erreur]()}</p>${envoi(e)}</article>`);
  const aide = L(
    'Ajouter un enfant et les sauvegardes : sur la tablette.',
    'إضافة طفل والنسخ الاحتياطية: على اللوحة.',
  );
  return `${combien ? `<p class="okm">${attente}</p>` : ''}${aucun}
    <div class="sfks">${vus.map(v => ligneEnfant(v, v === courant)).join('')}</div>${illisibles.join('')}
    ${lu.tablettes.length || ou.compte ? '' : carteTablettes(lu)}
    <div class="sfm">${lu.dfs ? boutonDefis(ou.df) : ''}${lu.gf ? boutonGrandeFamille(lu.gf, ou.gf) : ''}<button data-act="fa-compte" ${ou.compte ? 'aria-current="page"' : ''}>
      <i class="sfi" aria-hidden="true">${ic('lock')}</i>
      <span>${L('Tablettes et compte', 'اللوحات والحساب')}${sousCompte(lu.inv)}</span>
      ${ic('right')}</button></div><p class="small">${aide}</p>${ligneRapports()}`;
}
const pageCompte =
  () => `${carteAutresParents(ui.fa.lu.moi)}${carteParents(ui.fa.lu.inv)}${carteTablettes(ui.fa.lu)}${carteAccord(ui.fa.lu.accordLe)}${carteRapports()}
    <p class="sfpied">${boutonSupprimer(ui.fa.lu.moi)}</p>`;

/* « il y a 2 minutes », depuis la dernière lecture réussie. */
function depuis(t) {
  const mn = Math.floor((Date.now() - t) / 60000);
  return mn < 1 ? L('à l’instant', 'الآن') : L(`il y a ${N(mn, 'mn')}`, `قبل ${N(mn, 'mn', 1)}`);
}
function lecture() {
  const {luLe, erreur: raison} = ui.fa;
  if (!luLe) return raison ? '' : L('Chargement…', 'جارٍ التحميل…');
  return raison
    ? L(`Dernière lecture ${depuis(luLe)}`, `آخر تحديث: ${depuis(luLe)}`)
    : L(`À jour · ${depuis(luLe)}`, `محدَّث · ${depuis(luLe)}`);
}
const attenteDeLecture = () => `<div class="sfch" aria-hidden="true">${'<i></i>'.repeat(4)}</div>`;

/* {titre, sous, corps, retour} de l'écran affiché. */
function famille() {
  const {lu, ou, erreur: raison} = ui.fa;
  const reessayer = `<button class="btn2" data-act="fa-lire">${L('Réessayer', 'إعادة المحاولة')}</button>`;
  const alerte = raison ? `<div class="sfpb">${erreur()}${reessayer}</div>` : '';
  const titre = L('Vos enfants', 'أطفالكم');
  if (!lu) return {titre, sous: lecture(), corps: alerte || attenteDeLecture()};
  if (lu.accord !== 'donne')
    return {
      titre: L('Suivi des enfants', 'متابعة الأطفال'),
      corps: alerte + pageAccord(lu.accord, lu.accordLe, lu.moi) + carteRapports(),
    };
  const vus = lisibles(),
    v = ici(vus),
    nom = v && kidName(v.e.kid);
  const titreCompte = L('Tablettes et compte', 'اللوحات والحساب');
  const titreGf = nomDuGroupeOuvert() || L('Groupes', 'المجموعات');
  const titreDf = L('Défis', 'التحديات');
  const titreRubrique = rub => (ou.pid && v && nomPlan(v.e, ou.pid)) || RUBRIQUES_TELEPHONE[rub].nom();
  if (grand.matches) {
    const rub = ou.rub || 'jour';
    const contenu = ou.compte
      ? pageCompte()
      : ou.gf
        ? pageGrandeFamille(lu.gf, groupeOuvert())
        : ou.df
          ? defisCard()
          : v && (rub === 'jour' ? resumeEnfant(v) : '') + rubrique(v, rub, ou.pid);
    return {
      titre: ou.compte
        ? titreCompte
        : ou.gf
          ? titreGf
          : ou.df
            ? titreDf
            : v
              ? `${titreRubrique(rub)} · ${nom}`
              : titre,
      sous: lecture(),
      corps: `${alerte}<div class="sfdeux"><div>${accueil(vus, v)}${v ? menuEnfant(v, rub) : ''}</div>
        <div>${contenu || ''}</div></div>`,
    };
  }
  if (ou.compte) return {titre: titreCompte, sous: lecture(), corps: alerte + pageCompte(), retour: true};
  if (ou.gf)
    return {
      titre: titreGf,
      sous: lecture(),
      corps: alerte + pageGrandeFamille(lu.gf, groupeOuvert()),
      retour: true,
    };
  if (ou.df) return {titre: titreDf, sous: lecture(), corps: alerte + defisCard(), retour: true};
  if (!v) return {titre, sous: lecture(), corps: alerte + accueil(vus)};
  if (ou.rub)
    return {
      titre: titreRubrique(ou.rub),
      sous: nom,
      corps: alerte + rubrique(v, ou.rub, ou.pid),
      retour: true,
    };
  return {titre: nom, sous: lecture(), corps: alerte + resumeEnfant(v) + menuEnfant(v), retour: true};
}

export function renderSuiviFamille() {
  document.documentElement.removeAttribute('data-neuf'); // l'écran caché du premier lancement (render.js)
  $$('.view').forEach(v => (v.hidden = v.id !== 'v-suivi'));
  $('.tabs').hidden = $('#barre').hidden = $('#duo').hidden = true;
  const coche = $('#fa-coche')?.checked;
  const suivi = !ui.fa.page && compte.connecte();
  const ecran = suivi
    ? famille()
    : {
        titre: L('Suivi des enfants', 'متابعة الأطفال'),
        sous: L('Les tablettes envoient leurs changements toutes seules.', 'تُرسل اللوحات تغييراتها تلقائيًا.'),
        corps: (ui.fa.page || formulaire)(),
      };
  $('#sf-h').textContent = ecran.titre;
  $('#sf-s').textContent = ecran.sous || '';
  $('#sf-ret').hidden = !ecran.retour;
  $('#sf-lang').hidden = !!ecran.retour; // la place du titre, sur un écran étroit
  boutonLangue($('#sf-lang'));
  $('#sf-ret').innerHTML = ic('left');
  $('#sf-ret').setAttribute('aria-label', L('Retour', 'رجوع'));
  const lire = $('#sf-lire');
  $('#sf-s').dataset.lu = suivi && ecran.sous === lecture() ? '1' : '';
  lire.hidden = !suivi || (ui.fa.lu && ui.fa.lu.accord !== 'donne');
  lire.disabled = !!ui.fa.occupe;
  lire.innerHTML = ic('relire');
  lire.setAttribute('aria-label', L('Actualiser', 'تحديث'));
  const moi = $('#sf-moi');
  moi.hidden = !suivi;
  moi.innerHTML = ic('compte');
  moi.title = MON_COMPTE();
  moi.setAttribute('aria-label', MON_COMPTE());
  poserPied($('#sf-pied'));
  const avant = $('#sf-body').contains(document.activeElement) && focusKey(document.activeElement);
  $('#sf-body').innerHTML = ecran.corps;
  if (avant) $('#sf-body').querySelector(avant)?.focus({preventScroll: true});
  // l'écran se redessine à chaque lecture : la case déjà cochée le reste
  if (coche && $('#fa-coche')) $('#fa-coche').checked = true;
}

/* ——— Actions ——— */

let minuteur = 0,
  horloge = 0;
/* « il y a N minutes » avance entre deux lectures, sans rien demander au serveur. */
function dater() {
  const ligne = $('#sf-s');
  if (ui.fa && ligne.dataset.lu) ligne.textContent = lecture();
}
/* La lecture suivante : au rythme commun, ou plus tôt après un échec. */
function programmer(ms) {
  clearTimeout(minuteur);
  minuteur = setTimeout(lireAuCalme, ms ?? (ui.fa.echecs ? reprise(ui.fa.echecs) : etale(RYTHME)));
}
/* Elle attend que le parent ait fini d'écrire : on regarde de nouveau peu après. */
function lireAuCalme() {
  if (document.hidden) return; // « suiviRetour » reprendra
  if (isTyping()) return programmer(ECART);
  actualiserSuivi();
}
/* Retour dans l'application (reseau : le réseau revient). Trop tôt après la dernière lecture : on attend la suivante. */
export function suiviRetour({reseau = false} = {}) {
  const fa = ui.fa;
  if (document.hidden || !fa || fa.page || !compte.connecte()) return;
  const {essai, echecs} = fa;
  if (aRefaire({essai, attente: false, echecs}, Date.now(), reseau)) return actualiserSuivi();
  dater();
  if (!fa.occupe) programmer(Math.max(0, essai + RYTHME - Date.now()));
}
export async function actualiserSuivi() {
  if (!ui.fa || ui.fa.page || !compte.connecte()) return;
  const fa = ui.fa;
  if (fa.occupe) {
    fa.encore = true; // une lecture est en cours : elle peut dater d'avant ce qui vient de changer
    return;
  }
  clearTimeout(minuteur);
  fa.occupe = true;
  fa.encore = false;
  fa.essai = Date.now();
  horloge ||= setInterval(dater, 15000);
  renderSuiviFamille();
  const r = await compte.lire();
  if (ui.fa !== fa) return; // déconnecté entre-temps
  fa.occupe = false;
  fa.erreur = r.ok ? '' : r.raison;
  fa.echecs = r.ok ? 0 : fa.echecs + 1;
  if (r.ok) Object.assign(fa, {lu: r, luLe: Date.now()});
  else if (['session', 'sansFamille'].includes(r.raison)) fa.lu = null;
  renderSuiviFamille();
  if (fa.encore) return actualiserSuivi();
  programmer();
}
export async function connecterParent(email, motDePasse) {
  const fa = ui.fa;
  if (fa.occupe) return;
  Object.assign(fa, {email, occupe: true, erreur: ''});
  renderSuiviFamille();
  const r = await compte.connecter(email, motDePasse);
  if (ui.fa !== fa) return r.ok && compte.deconnecter(); // revenu en arrière entre-temps
  Object.assign(fa, {occupe: false, erreur: r.ok ? '' : r.raison});
  if (r.ok) {
    if (history.state?.premier) history.back(); // le pas ajouté par l'écran du choix ne sert plus
    return actualiserSuivi();
  }
  renderSuiviFamille();
}
/* Un échec : la session est à refaire, ou un message bref et rien ne change à l'écran. */
export function signaler(raison) {
  if (raison !== 'session') return toast(ERREURS[raison]());
  Object.assign(ui.fa, {erreur: raison, lu: null});
  renderSuiviFamille();
}
export async function accepterAccord(bouton) {
  const fa = ui.fa;
  if (!$('#fa-coche').checked) {
    toast(L('Cochez la case pour accepter.', 'ضعوا علامة في المربع للموافقة.'));
    return $('#fa-coche').focus();
  }
  bouton.disabled = true;
  const r = await compte.donnerAccord();
  bouton.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  return r.ok ? actualiserSuivi() : signaler(r.raison);
}
export async function demanderRetrait() {
  const fa = ui.fa;
  const r = await compte.demanderRetrait();
  if (ui.fa !== fa) return;
  return r.ok ? actualiserSuivi() : signaler(r.raison);
}
/* Refuser un texte qui a changé, c'est retirer l'accord d'avant : sinon les tablettes continueraient d'envoyer. */
export const refusVautRetrait = () => ui.fa.lu?.accord === 'nouveau';
export async function demanderCode(bouton) {
  const fa = ui.fa;
  bouton.disabled = true;
  const r = await compte.creerCode();
  bouton.disabled = false;
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (r.ok) fenetreDuCode(r.code);
  else signaler(r.raison);
}
/* Ce que dit la confirmation avant de retirer une tablette. */
export function avantRetrait(id) {
  const t = ui.fa.lu?.tablettes.find(x => x.id === id);
  if (!t) return null;
  const qui = prenomsDe(t);
  const suivis = qui ? L(` Enfants concernés${NB}: ${qui}.`, ` الأطفال المعنيون: ${qui}.`) : '';
  const effet = L(
    'Elle n’enverra plus rien. Ses dernières données restent visibles ici, et rien n’est effacé dessus.',
    'لن ترسل أي شيء بعد الآن. تبقى آخر بياناتها ظاهرة هنا، ولا يُحذف أي شيء من اللوحة.',
  );
  const retour = L('Pour la relier de nouveau, il faudra un nouveau code.', 'لربطها من جديد يلزم رمز جديد.');
  return {
    titre: L(`Retirer cette tablette${NB}?`, 'إزالة هذه اللوحة؟'),
    texte: esc(`${effet} ${retour}${suivis}`),
    id,
    bouton: L('Retirer', 'إزالة'),
    danger: true,
  };
}
export async function retirerTablette(id) {
  const fa = ui.fa;
  const r = await compte.retirer(id);
  if (ui.fa !== fa) return;
  if (!r.ok) return signaler(r.raison);
  toast(L('Tablette retirée', 'تمت إزالة اللوحة'));
  return actualiserSuivi();
}
/* Ce que dit la confirmation avant d'effacer un enfant : seules les données en ligne disparaissent. */
export function avantEffacement(gid) {
  const e = enfantLu(gid);
  if (!e) return null;
  const effet = L(
    'Ses missions, ses étoiles, ses listes et vos réponses disparaissent d’Internet pour toujours, pour tous les parents.',
    'تُحذف المهام والنجوم والقوائم وردودكم من الإنترنت نهائيًا، لكل الوالدين.',
  );
  const suite = e.relie
    ? L(
        'Sa tablette garde tout, mais n’enverra plus rien pour cet enfant. Pour reprendre le suivi, il faudra un nouveau code.',
        'تحتفظ اللوحة بكل شيء، لكنها لن ترسل شيئًا عن هذا الطفل. لاستئناف المتابعة يلزم رمز جديد.',
      )
    : L(
        'Aucune tablette n’est reliée pour cet enfant : si la sienne est perdue ou effacée, il ne restera rien.',
        'لا توجد لوحة مرتبطة لهذا الطفل: إذا ضاعت اللوحة أو حُذفت بياناتها فلن يبقى شيء.',
      );
  const nom = kidName(e.kid);
  return {
    titre: esc(L(`Supprimer les données en ligne${NB}: ${nom}${NB}?`, `حذف البيانات من الإنترنت: ${nom}؟`)),
    texte: `${effet} ${suite}`,
    id: gid,
    bouton: L('Supprimer pour toujours', 'حذف نهائي'),
    danger: true,
  };
}
export async function effacerEnfant(gid) {
  const fa = ui.fa;
  const r = await compte.effacerEnfant(gid);
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (!r.ok) return signaler(r.raison);
  const {lu} = fa;
  if (lu) {
    oublierCeux([...lu.demandes, ...lu.traces].filter(d => d.enfant_gid === gid).map(d => d.id));
    lu.enfants = lu.enfants.filter(e => e.gid !== gid);
  }
  toast(L('Données en ligne supprimées', 'تم حذف البيانات من الإنترنت'));
  if (fa.ou.gid === gid) (fa.ou.rub ? aller : remonter)({});
  return actualiserSuivi();
}
/* Après une réponse ou son annulation : l'écran le montre tout de suite, puis relit ce qui est en ligne. */
async function apresReponse(r, fa, changer) {
  if (ui.fa !== fa) return; // déconnecté entre-temps
  if (r.ok && fa.lu) fa.lu.demandes = changer(fa.lu.demandes);
  if (!r.ok) signaler(r.raison);
  if (r.raison === 'reseau' || r.raison === 'session') return;
  return actualiserSuivi();
}
const enfantLu = gid => ui.fa.lu?.enfants.find(x => x.gid === gid && x.kid);
/* La tablette le revérifie au moment d'appliquer. */
const assezDePieces = (k, id) => !!k && k.ba.creq.some(q => q.id === id && q.p <= possedees(k));
/* Une ligne, ou toutes les habitudes de l'enfant si le bouton n'en vise aucune. */
export async function repondre(bouton) {
  const {gid, type, id, v, n} = bouton.dataset;
  const fa = ui.fa;
  const e = enfantLu(gid);
  const cibles = id ? [id] : e ? sansReponse(e).map(q => q.id) : [];
  if (!cibles.length) return;
  if (type === 'conversion' && v === 'accepter' && !assezDePieces(e?.kid, id))
    return toast(L('Pas assez de pièces d’or.', 'لا تكفي العملات الذهبية.'));
  /* « tout valider » retient aussi chacune de ses lignes */
  const cles = [...new Set([id, ...cibles])].map(c => cleEnvoi(gid, type, c));
  if (cles.some(c => fa.envois.has(c))) return;
  cles.forEach(c => fa.envois.set(c, v));
  const dansFenetre = !!bouton.closest('#sheet'); // la fenêtre des pièces ou de la récompense
  if (dansFenetre) {
    $$('#sheet [data-act="fa-rep"]').forEach(b => (b.disabled = true));
    bouton.textContent = EN_ENVOI();
  }
  renderSuiviFamille();
  const r = await compte.repondre({gid, type, decision: v, cibles, pieces: Number(n) || undefined});
  cles.forEach(c => fa.envois.delete(c));
  if (dansFenetre && bouton.isConnected) closeSheet(true);
  const refusee = type === 'recompense' && v === 'refuser' && e?.kid.rw.req.find(q => q.id === id);
  if (r.ok && refusee) retenirNom(r.demandes[0].id, refusee);
  const suite = apresReponse(r, fa, demandes => [...demandes, ...r.demandes]);
  if (ui.fa === fa) renderSuiviFamille(); // après un échec, rien d'autre ne redessine les boutons
  return suite;
}
/* Accepter une bonne action : le parent choisit d'abord les pièces. */
export function donnerPieces(bouton) {
  const {gid, id} = bouton.dataset;
  const q = enfantLu(gid)?.kid.ba.req.find(x => x.id === id);
  if (!q) return;
  choisirPieces(q, n => `${reponse(gid, 'action', id, n ? 'accepter' : 'refuser')} data-n="${n}"`);
}
export function confirmerRecompense(bouton) {
  const {gid, id} = bouton.dataset;
  const q = enfantLu(gid)?.kid.rw.req.find(x => x.id === id);
  if (q) openSheet(avantAccord(gid, q));
}
export async function annulerReponse(bouton) {
  const {id} = bouton.dataset;
  const fa = ui.fa;
  bouton.disabled = true;
  const r = await compte.annuler(id);
  bouton.disabled = false;
  return apresReponse(r, fa, demandes => demandes.filter(d => d.id !== id));
}
/* Une autre page à la place du suivi : celle d'un lien reçu par e-mail. */
export function afficherPage(page) {
  ui.fa = {page};
  closeSheet(true);
  renderSuiviFamille();
}
export function ouvrirSuivi({email = '', erreur: raison = ''} = {}) {
  if (!OUVERT) return;
  const ou = history.state?.fa || {};
  ui.fa = {email, erreur: raison, occupe: false, lu: null, luLe: 0, envois: new Map(), ou};
  Object.assign(ui.fa, {essai: 0, echecs: 0}); // l'heure de la dernière lecture tentée, les échecs de suite
  closeSheet(true);
  renderSuiviFamille();
  revenirAuxRubriques(); // l'application rouverte
  actualiserSuivi();
}
export function quitterSuivi() {
  clearTimeout(minuteur);
  clearInterval(horloge);
  horloge = 0;
  oublierNoms();
  if (history.state?.fa) history.replaceState(null, '');
  ui.fa = null;
  $('#v-suivi').hidden = true;
  $('#sf-body').innerHTML = ''; // ni prénom ni case en double ne restent cachés dans la page
  $('.tabs').hidden = $('#barre').hidden = false;
  return compte.deconnecter();
}
