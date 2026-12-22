/* Le téléphone du parent : se connecter, puis suivre ses enfants. Lecture seule ; les réponses viendront ensuite. */
import {PIECES_PAR_ETOILE} from '../../data/programme.js';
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
import {closeSheet} from '../components/fenetres.js';
import {ill} from '../components/illustrations.js';
import {$, $$} from '../dom.js';
import {ic} from '../icones.js';
import {nomDuPlan} from './parent-plans.js';
import {quand} from './parent-suivi.js';

const RYTHME = 60000;
const UN_JOUR = 24 * 3600 * 1000;
const MAX_ATTENTES = 6;

const ERREURS = {
  identifiants: () => L('Adresse ou mot de passe incorrect.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
  limite: () => L('Trop d’essais. Attendez quelques minutes.', 'محاولات كثيرة جدًا. انتظروا بضع دقائق.'),
  famille: () => L('Ce compte n’est rattaché à aucune famille.', 'هذا الحساب غير مرتبط بأي عائلة.'),
  session: () =>
    L('Votre session est terminée. Connectez-vous de nouveau.', 'انتهت جلستكم. سجّلوا الدخول من جديد.'),
  reseau: () =>
    L(
      'Pas de connexion. Vérifiez Internet puis réessayez.',
      'لا يوجد اتصال. تحققوا من الإنترنت ثم أعيدوا المحاولة.',
    ),
  serveur: () =>
    L('Le service a un problème. Réessayez plus tard.', 'هناك مشكلة في الخدمة. أعيدوا المحاولة لاحقًا.'),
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
  habitude: q => [L('Habitude', 'عادة'), haName(q), `+${N(q.c, 'pc')}`],
  action: q => [L('Bonne action', 'عمل طيب'), baName(q), `+${N(q.c, 'pc')}`],
  conversion: q => [L('Conversion', 'تحويل'), N(q.p, 'pc'), `+${N(q.p / PIECES_PAR_ETOILE, 'st')}`],
  recompense: q => [L('Récompense', 'مكافأة'), rwName(q), N(q.c, 'st')],
};
function aValider(liste) {
  if (!liste.length) return '';
  const lignes = liste.slice(0, MAX_ATTENTES).map(({type, cible, ligne}) => {
    const [genre, nom, valeur] = ATTENTES[type](ligne);
    return `<li data-type="${type}" data-cible="${esc(cible)}">
      <span><small>${genre}</small>${esc(nom)}</span><b>${valeur}</b></li>`;
  });
  const nom = L('Attend votre réponse', 'بانتظار ردّكم');
  const n = liste.length - lignes.length;
  const reste = n > 0 ? `<p class="small">${L(`Et ${n} de plus.`, `و${n} غيرها.`)}</p>` : '';
  return `<section class="sfa"><h3 class="sft"><span>${nom}</span><b>${liste.length}</b></h3>
    <ul>${lignes.join('')}</ul>${reste}
    <p class="small">${L('Pour l’instant, répondez sur la tablette.', 'حاليًا، يكون الرد على اللوحة.')}</p></section>`;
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
    ${envoi(e)}${chiffres(r)}${aValider(r.attentes)}${missions(k, r)}${habitudes(r)}${planEnCours(k, r)}</article>`;
}

function famille() {
  const {lu, occupe} = ui.fa;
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
    <button class="btn2 main" data-act="fa-lire" ${occupe ? 'disabled' : ''}>${relire}</button>
    <button class="btn2" data-act="fa-quit">${L('Se déconnecter', 'تسجيل الخروج')}</button>`;
}

export function renderSuiviFamille() {
  $$('.view').forEach(v => (v.hidden = v.id !== 'v-suivi'));
  $('.tabs').hidden = true;
  $('#sf-lang').textContent = L('العربية', 'Français');
  $('#sf-body').innerHTML = compte.connecte() ? famille() : formulaire();
}

/* ——— Actions ——— */

let minuteur = 0;
export async function actualiserSuivi() {
  if (!ui.fa || ui.fa.occupe || !compte.connecte()) return;
  const fa = ui.fa;
  clearTimeout(minuteur);
  fa.occupe = true;
  renderSuiviFamille();
  const r = await compte.lire();
  if (ui.fa !== fa) return; // déconnecté entre-temps
  fa.occupe = false;
  fa.erreur = r.ok ? '' : r.raison;
  if (r.ok) fa.lu = r;
  else if (r.raison === 'session') fa.lu = null;
  renderSuiviFamille();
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
export function ouvrirSuivi() {
  if (!OUVERT) return;
  ui.fa = {email: '', erreur: '', occupe: false, lu: null};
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
