/* Espace parent : relier cette tablette au compte d'un parent, pour un suivi à distance. */
import {iso} from '../../core/dates.js';
import {NB, esc} from '../../core/texte.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {store} from '../../state/store.js';
import {hm} from '../../sync/firebase/synchronisation.js';
import {OUVERT, envois, suivi} from '../../sync/supabase/suivi.js';
import {$} from '../dom.js';
import {boutonModeParent} from './mode-parent.js';

const ERREURS = {
  saisie: () =>
    L(
      'Code incomplet ou mal tapé : il compte 12 lettres et chiffres, sans I, L, O, 0 ni 1.',
      'الرمز ناقص أو مكتوب بشكل خاطئ: يتكوّن من 12 حرفًا ورقمًا، دون I وL وO و0 و1.',
    ),
  enfant: () => L('Choisissez au moins un enfant.', 'اختاروا طفلًا واحدًا على الأقل.'),
  code: () =>
    L(
      'Code refusé : il est faux, déjà utilisé ou expiré. Demandez-en un nouveau sur votre téléphone.',
      'رُفض الرمز: إنه خاطئ أو مستعمل أو منتهي الصلاحية. اطلبوا رمزًا جديدًا على هاتفكم.',
    ),
  reseau: () =>
    L(
      'Pas de connexion. Réessayez ; si le code est ensuite refusé, demandez-en un nouveau.',
      'لا يوجد اتصال. أعيدوا المحاولة؛ وإذا رُفض الرمز بعد ذلك فاطلبوا رمزًا جديدًا.',
    ),
  serveur: () =>
    L(
      'Le service a un problème. Réessayez plus tard, avec un nouveau code.',
      'هناك مشكلة في الخدمة. أعيدوا المحاولة لاحقًا برمز جديد.',
    ),
  connexion: () =>
    L(
      'La tablette n’a pas pu se connecter. Demandez un nouveau code et recommencez.',
      'لم تتمكن اللوحة من الاتصال. اطلبوا رمزًا جديدًا وأعيدوا المحاولة.',
    ),
};

/* Les enfants cochés : tous au départ. Un profil supprimé entre-temps n'est plus proposé. */
export const enfantsChoisis = () => store.kids.map(k => k.gid).filter(gid => !ui.rlK || ui.rlK.includes(gid));

/* Une date et une heure courtes : « jeu. 24 déc., 12:00 ». */
/* Le jour et l'heure. Sur une ligne étroite, la coupure se fait après le jour de la semaine, jamais entre la date
   et l'heure (NB : espace insécable). */
export const quand = t => {
  const [semaine, ...reste] = dShort(iso(new Date(t)))
    .toLowerCase()
    .split(' ');
  return `${semaine} ${reste.join(NB)}${L(',', '،')}${NB}${hm(t)}`;
};

/* Où en est l'envoi : le dernier réussi, ou ce qui l'empêche. */
function etatEnvoi() {
  const {le, erreur, refus} = envois.etat();
  const dernier = le ? `${L(`Dernier envoi${NB}: `, 'آخر إرسال: ')}${esc(quand(le))}.` : '';
  if (!erreur) return `<p class="small">${dernier || L('Envoi en cours…', 'جارٍ الإرسال…')}</p>`;
  const noms = esc(
    store.kids
      .filter(k => refus.includes(k.gid))
      .map(kidName)
      .join(L(', ', '، ')),
  );
  const texte = {
    reseau: () =>
      L(
        'Pas de connexion pour l’instant : l’envoi reprendra tout seul.',
        'لا يوجد اتصال حاليًا: سيُستأنف الإرسال تلقائيًا.',
      ),
    serveur: () =>
      L(
        'L’envoi n’a pas réussi. Il sera retenté automatiquement.',
        'لم ينجح الإرسال. ستُعاد المحاولة تلقائيًا.',
      ),
    refus: () =>
      L(
        `Envoi refusé pour ${noms}${NB}: la tablette a été retirée du compte, une autre l’a remplacée, ou les données en ligne ont été supprimées. Pour reprendre, déliez-la puis reliez-la avec un nouveau code.`,
        `رُفض الإرسال (${noms}): أُزيلت اللوحة من الحساب، أو حلّت محلها لوحة أخرى، أو حُذفت البيانات من الإنترنت. للاستئناف، افصلوها ثم اربطوها من جديد برمز جديد.`,
      ),
  }[erreur]();
  return `<p class="warn">${texte}${dernier ? `<br><small>${dernier}</small>` : ''}</p>`;
}

function reliee(e) {
  const relies = store.kids.filter(k => e.enfants.includes(k.gid));
  const date = dLow(iso(new Date(e.le)));
  const enfant = k =>
    `<span class="kch" style="--km:${kidColor(k)}"><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</span>`;
  const autres = L(
    'Pour ajouter un enfant, déliez la tablette puis reliez-la avec un nouveau code.',
    'لإضافة طفل، افصلوا اللوحة ثم اربطوها من جديد برمز جديد.',
  );
  return `<p class="okm">${L(`Tablette reliée à votre compte depuis le ${esc(date)}.`, `اللوحة مرتبطة بحسابكم منذ ${esc(date)}.`)}</p>
    ${etatEnvoi()}
    <p class="lab">${L('Enfants suivis à distance', 'الأطفال المتابَعون عن بُعد')}</p>
    <div class="kidrow">${relies.map(enfant).join('')}</div>
    ${relies.length < store.kids.length ? `<p class="small">${autres}</p>` : ''}
    <button class="btn2 danger" data-act="rl-quit">${L('Délier cette tablette', 'فصل هذه اللوحة عن حسابكم')}</button>`;
}

function formulaire(perdue) {
  const choisis = enfantsChoisis();
  const enfant = k =>
    `<label style="--km:${kidColor(k)}"><input type="checkbox" name="rl-k" value="${esc(k.gid)}" ${choisis.includes(k.gid) ? 'checked' : ''}><span><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</span></label>`;
  const perdu = L(
    'Cette tablette n’est plus reliée à votre compte. Reliez-la de nouveau avec un nouveau code.',
    'لم تعد هذه اللوحة مرتبطة بحسابكم. اربطوها من جديد برمز جديد.',
  );
  return `${perdue ? `<p class="warn">${perdu}</p>` : ''}
    <p class="lead2">${L(`Suivez le programme depuis votre téléphone. Dans votre espace parent sur le téléphone, choisissez «${NB}Relier une tablette${NB}»${NB}: un code s’affiche, valable 10 minutes et une seule fois.`, 'تابعوا البرنامج من هاتفكم. في ركن الوالدين على الهاتف، اختاروا «ربط لوحة»: يظهر رمز صالح لمدة 10 دقائق ولمرة واحدة.')}</p>
    <label class="lab" for="rl-code">${L('Code affiché sur votre téléphone', 'الرمز الظاهر على هاتفكم')}</label>
    <input class="in code" id="rl-code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-2345" value="${esc(ui.rlCode)}">
    <p class="lab" id="rl-kl">${L('Enfants à suivre sur cette tablette', 'الأطفال المراد متابعتهم على هذه اللوحة')}</p>
    <div class="chk2" role="group" aria-labelledby="rl-kl">${store.kids.map(enfant).join('')}</div>
    <p class="small" style="margin-top:8px">${L('Un enfant n’a qu’une tablette reliée : celle-ci remplace la précédente.', 'لكل طفل لوحة مرتبطة واحدة: هذه اللوحة تحل محل السابقة.')}</p>
    <p class="small" style="margin-top:8px">${L('Ce qui est envoyé en ligne pour ces enfants : prénom ou surnom, missions, sourates, étoiles, récompenses, et les textes saisis dans l’application. Le code parent reste sur la tablette.', 'ما يُرسَل عبر الإنترنت لهؤلاء الأطفال: الاسم أو اللقب، المهام، السور، النجوم، المكافآت، والنصوص المكتوبة في التطبيق. يبقى رمز الوالدين على اللوحة.')}</p>
    ${ui.rlErr ? `<p class="warn" role="alert">${ERREURS[ui.rlErr]()}</p>` : ''}
    <button class="btn2 main" data-act="rl-go" ${ui.rlOn ? 'disabled' : ''}>${ui.rlOn ? L('Liaison en cours…', 'جارٍ الربط…') : L('Relier cette tablette', 'ربط هذه اللوحة')}</button>`;
}

export function suiviCard() {
  if (!OUVERT) return '';
  const e = suivi.etat();
  return `<div class="card wide" id="c-suivi"><h2>${L('Suivi à distance', 'المتابعة عن بُعد')}</h2>
    ${e?.valide ? reliee(e) : formulaire(!!e) + boutonModeParent()}</div>`;
}

/* Après chaque envoi, la carte d'une tablette reliée se met à jour seule : elle ne contient aucune saisie. */
export function majSuivi() {
  const carte = $('#c-suivi');
  if (carte && !$('#rl-code')) carte.outerHTML = suiviCard();
}

/* Une tablette reliée envoie des données : la carte « Sauvegarde » ne doit pas dire le contraire. */
export const envoieEnLigne = () => OUVERT && !!suivi.etat()?.valide;
