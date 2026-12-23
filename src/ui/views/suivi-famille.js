/* Le téléphone du parent : se connecter, suivre ses enfants, répondre à leurs demandes, relier et retirer leurs
   tablettes. */
import {PIECES_PAR_ETOILE} from '../../data/programme.js';
import {today} from '../../core/dates.js';
import {enAttente} from '../../core/habitudes.js';
import {possedees} from '../../core/pieces.js';
import {afficher, planDuJour} from '../../core/plans.js';
import {resume} from '../../core/suivi-parent.js';
import {NB, esc} from '../../core/texte.js';
import {dShort} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {baName, haName, rwName, sName, tName} from '../../regles/taches.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {OUVERT, compte} from '../../sync/supabase/suivi.js';
import {hm} from '../../sync/firebase/synchronisation.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {ill} from '../components/illustrations.js';
import {choisirPieces} from '../components/pieces-a-donner.js';
import {$, $$} from '../dom.js';
import {ic} from '../icones.js';
import {carteAccord, pageAccord} from './accord.js';
import {nomDuPlan} from './parent-plans.js';
import {quand} from './parent-suivi.js';

const RYTHME = 60000;
const UN_JOUR = 24 * 3600 * 1000;
const MAX_ATTENTES = 6;
const DUREE_CODE = 10 * 60000; // comme `invitations.expire_le` dans la base

export const ERREURS = {
  identifiants: () => L('Adresse ou mot de passe incorrect.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
  limite: () => L('Trop d’essais. Attendez quelques minutes.', 'محاولات كثيرة جدًا. انتظروا بضع دقائق.'),
  famille: () => L('Ce compte n’est rattaché à aucune famille.', 'هذا الحساب غير مرتبط بأي عائلة.'),
  rattachement: () =>
    L(
      'Votre mot de passe est enregistré. Votre compte doit encore être rattaché à la famille : connectez-vous quand ' +
        'ce sera fait.',
      'تم حفظ كلمة المرور. ما زال يجب ربط حسابكم بالعائلة: سجّلوا الدخول عندما يتم ذلك.',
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
  const retour = L('Revenir : cet appareil est celui d’un enfant', 'رجوع: هذا الجهاز لطفل');
  return `<form class="card" id="fa-form"><h2>${L('Se connecter', 'تسجيل الدخول')}</h2>
    <p class="lead2">${aide}</p>
    ${erreur()}
    <label class="lab" for="fa-mail">${L('Adresse e-mail', 'البريد الإلكتروني')}</label>
    <input class="in" id="fa-mail" type="email" dir="ltr" autocomplete="username"
      required maxlength="254" value="${esc(email)}">
    <label class="lab" for="fa-mdp">${L('Mot de passe', 'كلمة المرور')}</label>
    <input class="in" id="fa-mdp" type="password" dir="ltr" autocomplete="current-password" required maxlength="200">
    <button class="btn" type="submit" ${occupe ? 'disabled' : ''}>${envoyer}</button>
    <button class="lnk" type="button" data-act="fa-retour">${retour}</button></form>`;
}

/* ——— Un enfant ——— */

const barre = (n, total) => `<div class="hbar"><i style="width:${Math.round((n / total) * 100)}%"></i></div>`;
const titre = (texte, n, total) =>
  `<h3 class="sft"><span>${texte}</span>${total ? `<b dir="ltr">${n}/${total}</b>` : ''}</h3>`;

function envoi({le, relie}) {
  const vieux = Date.now() - new Date(le) > UN_JOUR;
  const etat = relie
    ? L('Tablette reliée', 'اللوحة مرتبطة')
    : L('Tablette retirée : ces données ne changent plus', 'أُزيلت اللوحة: لم تعد هذه البيانات تتغير');
  const dernier = L(`Dernier envoi${NB}: `, 'آخر إرسال: ') + esc(quand(le));
  return `<p class="sfe${vieux || !relie ? ' vieux' : ''}"><b>${etat}</b><br>${dernier}</p>`;
}

function chiffres({etoiles, pieces}) {
  const dette = etoiles.dette
    ? `<p class="small">${L(`Dette de ${N(etoiles.dette, 'st')}`, `دَين: ${N(etoiles.dette, 'st')}`)}</p>`
    : '';
  return `<div class="sfn">
    <div>${ill('star')}<b>${etoiles.avail}</b><span>${L('Étoiles disponibles', 'النجوم المتاحة')}</span></div>
    <div>${ill('coin')}<b>${pieces}</b><span>${L('Pièces d’or', 'العملات الذهبية')}</span></div></div>${dette}`;
}

/* type de demande → [genre, nom, valeur] */
const ATTENTES = {
  habitude: q => [
    q.jr && q.jr !== today()
      ? L(`Habitude du ${dShort(q.jr).toLowerCase()}`, `عادة يوم ${dShort(q.jr)}`)
      : L('Habitude', 'عادة'),
    haName(q),
    `+${N(q.c, 'pc')}`,
  ],
  action: q => [L('Bonne action', 'عمل طيب'), baName(q), `+${N(q.c, 'pc')}`],
  conversion: q => [L('Conversion', 'تحويل'), N(q.p, 'pc'), `+${N(q.p / PIECES_PAR_ETOILE, 'st')}`],
  recompense: q => [L('Récompense', 'مكافأة'), rwName(q), N(q.c, 'st')],
};
const reponsesDe = gid => ui.fa.lu.demandes.filter(d => d.enfant_gid === gid);
/* Les habitudes d'un enfant auxquelles aucun parent n'a encore répondu. */
function sansReponse({gid, kid}) {
  const repondues = reponsesDe(gid).map(d => d.cible_id);
  return enAttente(kid).filter(q => !repondues.includes(q.id));
}
/* Les attributs du bouton qui envoie une réponse. */
const reponse = (gid, type, cible, decision) =>
  `data-act="fa-rep" data-gid="${esc(gid)}" data-type="${type}" data-id="${esc(cible)}" data-v="${decision}"`;
function boutonsReponse(gid, type, cible, nom) {
  const bouton = (attributs, texte, classe) =>
    `<button class="btn2${classe}" ${attributs}
      aria-label="${esc(`${texte}${L(`${NB}: `, ': ')}${nom}`)}">${texte}</button>`;
  const accepter =
    type === 'action'
      ? `data-act="fa-pieces" data-gid="${esc(gid)}" data-id="${esc(cible)}"`
      : reponse(gid, type, cible, 'accepter');
  const accorde = type === 'conversion' || type === 'recompense';
  const oui = accorde ? L('Accorder', 'قبول') : L('Valider', 'تأكيد');
  return `<div class="sfr">${bouton(accepter, oui, ' main')}
    ${bouton(reponse(gid, type, cible, 'refuser'), L('Refuser', 'رفض'), '')}</div>`;
}
/* « عادة » et « مكافأة » sont féminins en arabe, « عمل » et « تحويل » masculins. */
const ENVOYEE = {
  habitude: {
    accepter: () => L('Validée, en attente de la tablette', 'مؤكَّدة، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوضة، بانتظار اللوحة'),
  },
  action: {
    accepter: () => L('Validée, en attente de la tablette', 'مؤكَّد، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوض، بانتظار اللوحة'),
  },
  conversion: {
    accepter: () => L('Accordée, en attente de la tablette', 'مقبول، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوض، بانتظار اللوحة'),
  },
  recompense: {
    accepter: () => L('Accordée, en attente de la tablette', 'مقبولة، بانتظار اللوحة'),
    refuser: () => L('Refusée, en attente de la tablette', 'مرفوضة، بانتظار اللوحة'),
  },
};
/* Une tablette pas encore rechargée répondrait « impossible » à un type qu'elle ne connaît pas. */
const repondable = (e, type) => type in ENVOYEE && e.reponses.includes(type);
const reponseEnvoyee = ({id, type, decision}) => `<div class="sfr"><em>${ENVOYEE[type][decision]()}</em>
    <button class="btn2" data-act="fa-annul" data-id="${esc(id)}">${L('Annuler', 'إلغاء')}</button></div>`;
/* Une tablette retirée ne lira plus aucune réponse : ses lignes restent sans bouton. */
function ligneAttente(e, {type, cible, ligne}) {
  const {gid, relie} = e;
  const envoyee = reponsesDe(gid).find(d => d.type === type && d.cible_id === cible);
  const [genre, nom, valeur] = ATTENTES[type](envoyee?.pieces ? {...ligne, c: envoyee.pieces} : ligne);
  let suite = '';
  if (envoyee) suite = reponseEnvoyee(envoyee);
  else if (repondable(e, type)) suite = boutonsReponse(gid, type, cible, nom);
  return `<li data-type="${type}" data-cible="${esc(cible)}">
    <span><small>${genre}</small>${esc(nom)}</span><b>${valeur}</b>${relie ? suite : ''}</li>`;
}
function aValider(e, liste) {
  if (!liste.length) return '';
  const iciAussi = liste.filter(x => repondable(e, x.type));
  const surTablette = liste.filter(x => !repondable(e, x.type));
  const montrees = [...iciAussi, ...surTablette.slice(0, MAX_ATTENTES)];
  const n = liste.length - montrees.length;
  const repondues = reponsesDe(e.gid).map(d => d.cible_id);
  const attendues = liste.filter(x => !repondues.includes(x.cible)).length;
  const libres = sansReponse(e).length;
  const nom = attendues ? L('Attend votre réponse', 'بانتظار ردّكم') : L('Réponses envoyées', 'ردود مُرسَلة');
  const toutes = L(`Valider les ${libres} habitudes`, `تأكيد العادات (${libres})`);
  const note = L(
    `Récompenses${NB}: répondez sur la tablette, ou rechargez-la pour répondre d’ici.`,
    'المكافآت: يكون الردّ على اللوحة، أو أعيدوا تحميلها للردّ من هنا.',
  );
  return `<section class="sfa"><h3 class="sft"><span>${nom}</span>${attendues ? `<b>${attendues}</b>` : ''}</h3>
    ${e.relie && libres > 1 ? `<button class="btn2 main" ${reponse(e.gid, 'habitude', '', 'accepter')}>${toutes}</button>` : ''}
    <ul>${montrees.map(x => ligneAttente(e, x)).join('')}</ul>
    ${n > 0 ? `<p class="small">${L(`Et ${n} de plus.`, `و${n} غيرها.`)}</p>` : ''}
    ${e.relie && surTablette.length ? `<p class="small">${note}</p>` : ''}</section>`;
}

const faitOuPas = fait => (fait ? L('Fait', 'تمّ') : L('Pas encore', 'ليس بعد'));
const ligneDuJour = (nom, fait, note = faitOuPas(fait)) =>
  `<li class="${fait ? 'fait' : ''}"><i aria-hidden="true">${fait ? ic('check') : ''}</i>
    <span>${esc(nom)}</span><small>${note}</small></li>`;

function missions(k, r) {
  if (r.statut !== 'cours') return '';
  const nom = L('Missions du jour', 'مهام اليوم');
  if (!r.missions.length)
    return `${titre(nom)}<p class="small">${L('Rien de prévu aujourd’hui.', 'لا شيء مقرّر اليوم.')}</p>`;
  const faites = r.missions.filter(m => m.fait).length;
  return `${titre(nom, faites, r.missions.length)}${barre(faites, r.missions.length)}
    <ul class="sfl">${r.missions.map(m => ligneDuJour(tName(m.id, k), m.fait)).join('')}</ul>`;
}
function habitudes({habitudes: liste}) {
  if (!liste.length) return '';
  const cochees = liste.filter(h => h.etat).length;
  const note = {attente: L('À valider', 'بانتظار التأكيد'), validee: L('Validée', 'مؤكَّدة')};
  return `${titre(L('Habitudes du jour', 'عادات اليوم'), cochees, liste.length)}${barre(cochees, liste.length)}
    <ul class="sfl">${liste.map(h => ligneDuJour(haName(h.habitude), !!h.etat, note[h.etat])).join('')}</ul>`;
}
function planEnCours(k, {statut, plan: p}) {
  const nom = {
    cours: () => L('Plan en cours', 'الخطة الحالية'),
    venir: () => L('Prochain plan', 'الخطة القادمة'),
    fini: () => L('Dernier plan, terminé', 'آخر خطة، منتهية'),
  }[statut]();
  const [a, b] = [k.s.start, k.s.end].map(d => dShort(d).toLowerCase());
  const rang =
    statut === 'cours' ? L(`, jour ${p.rang} sur ${p.jours}`, `، اليوم ${p.rang} من ${p.jours}`) : '';
  const lignes = [
    L(`Du ${a} au ${b}`, `من ${a} إلى ${b}`) + rang,
    L(`Journées complètes${NB}: ${p.fleurs}`, `الأيام المكتملة: ${p.fleurs}`),
  ];
  if (p.versets) {
    const sourate = sName(k.s.mem.n);
    lignes.push(
      L(
        `Sourate ${sourate}${NB}: ${p.appris} sur ${N(p.versets, 'v')}`,
        `سورة ${sourate}: ${p.appris} من ${N(p.versets, 'v', 1)}`,
      ),
    );
  }
  return `${titre(nom)}<p class="sfp"><b>${esc(nomDuPlan(k, 0))}</b><br>${lignes.map(esc).join('<br>')}</p>`;
}

const ILLISIBLE = {
  version: () =>
    L(
      'La tablette a une version plus récente : rechargez cette application.',
      'لدى اللوحة إصدار أحدث: أعيدوا تحميل هذا التطبيق.',
    ),
  illisible: () => L('Les données de cet enfant sont illisibles.', 'بيانات هذا الطفل غير مقروءة.'),
};
function carteEnfant(e) {
  if (e.erreur)
    return `<article class="card sf"><p class="warn">${ILLISIBLE[e.erreur]()}</p>${envoi(e)}</article>`;
  const k = e.kid;
  afficher(k, planDuJour(k));
  const r = resume(k, e.malus);
  return `<article class="card sf" data-gid="${esc(e.gid)}" style="--km:${kidColor(k)}">
    <header class="sfh"><span class="av">${esc(initial(k))}</span><h2>${esc(kidName(k))}</h2></header>
    ${envoi(e)}${chiffres(r)}${aValider(e, r.attentes)}${missions(k, r)}${habitudes(r)}${planEnCours(k, r)}</article>`;
}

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
    <p class="small">${aide}</p>
    <button class="btn2 main" data-act="fa-code">${L('Relier une tablette', 'ربط لوحة')}</button></section>`;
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

function famille() {
  const {lu, occupe} = ui.fa;
  if (lu && lu.accord !== 'donne') return erreur() + pageAccord(lu.accord, lu.accordLe);
  const combien = lu?.sansCopie ? N(lu.sansCopie, 'k') : '';
  const attente = L(
    `Tablette reliée. Premier envoi attendu pour ${combien}.`,
    `اللوحة مرتبطة. في انتظار أول إرسال: ${combien}.`,
  );
  const attendus = combien ? `<p class="okm">${attente}</p>` : '';
  const sansTablette = L(
    'Aucune tablette n’est encore reliée à votre compte.',
    'لا توجد لوحة مرتبطة بحسابكم بعد.',
  );
  const relire = occupe ? L('Lecture en cours…', 'جارٍ التحميل…') : L('Actualiser', 'تحديث');
  const aucun =
    lu && !lu.enfants.length && !lu.sansCopie
      ? `<div class="card vide">${ill('owl', 'vh')}<p>${sansTablette}</p></div>`
      : '';
  return `${erreur()}${attendus}${aucun}<div class="sfg">${(lu?.enfants || []).map(carteEnfant).join('')}</div>
    ${lu ? carteTablettes(lu) + carteAccord(lu.accordLe) : ''}
    <button class="btn2 main" data-act="fa-lire" ${occupe ? 'disabled' : ''}>${relire}</button>
    <button class="btn2" data-act="fa-mdp">${L('Changer mon mot de passe', 'تغيير كلمة المرور')}</button>
    <button class="btn2" data-act="fa-quit">${L('Se déconnecter', 'تسجيل الخروج')}</button>`;
}

export function renderSuiviFamille() {
  $$('.view').forEach(v => (v.hidden = v.id !== 'v-suivi'));
  $('.tabs').hidden = true;
  $('#sf-lang').textContent = L('العربية', 'Français');
  const coche = $('#fa-coche')?.checked;
  const page = ui.fa.page || (compte.connecte() ? famille : formulaire);
  $('#sf-body').innerHTML = page();
  // l'écran se redessine à chaque lecture : la case déjà cochée le reste
  if (coche && $('#fa-coche')) $('#fa-coche').checked = true;
}

/* ——— Actions ——— */

let minuteur = 0;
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
  renderSuiviFamille();
  const r = await compte.lire();
  if (ui.fa !== fa) return; // déconnecté entre-temps
  fa.occupe = false;
  fa.erreur = r.ok ? '' : r.raison;
  if (r.ok) fa.lu = r;
  else if (r.raison === 'session') fa.lu = null;
  renderSuiviFamille();
  if (fa.encore) return actualiserSuivi();
  minuteur = setTimeout(() => !document.hidden && actualiserSuivi(), RYTHME);
}
export async function connecterParent(email, motDePasse) {
  const fa = ui.fa;
  if (fa.occupe) return;
  Object.assign(fa, {email, occupe: true, erreur: ''});
  renderSuiviFamille();
  const r = await compte.connecter(email, motDePasse);
  if (ui.fa !== fa) return r.ok && compte.deconnecter(); // revenu en arrière entre-temps
  Object.assign(fa, {occupe: false, erreur: r.ok ? '' : r.raison});
  if (r.ok) return actualiserSuivi();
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
  bouton.disabled = true;
  const r = await compte.repondre({gid, type, decision: v, cibles, pieces: Number(n) || undefined});
  bouton.disabled = false;
  if (bouton.closest('#sheet')) closeSheet(true); // la fenêtre des pièces
  return apresReponse(r, fa, demandes => [...demandes, ...r.demandes]);
}
/* Accepter une bonne action : le parent choisit d'abord les pièces. */
export function donnerPieces(bouton) {
  const {gid, id} = bouton.dataset;
  const q = enfantLu(gid)?.kid.ba.req.find(x => x.id === id);
  if (!q) return;
  choisirPieces(q, n => `${reponse(gid, 'action', id, n ? 'accepter' : 'refuser')} data-n="${n}"`);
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
  ui.fa = {email, erreur: raison, occupe: false, lu: null};
  closeSheet(true);
  renderSuiviFamille();
  actualiserSuivi();
}
export function quitterSuivi() {
  clearTimeout(minuteur);
  ui.fa = null;
  $('#v-suivi').hidden = true;
  $('.tabs').hidden = false;
  return compte.deconnecter();
}
