/* L'écran « Inviter une famille » (docs/securite/conception-inviter-famille.md) : une adresse, et les invitations en
   attente. Jamais les familles déjà entrées. Les droits et les limites sont dans la base (migration 19) ; l'envoi est fait
   par la fonction du serveur « inviter-famille ». */
import {iso} from '../core/dates.js';
import {NB, esc} from '../core/texte.js';
import {dLow, hm} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';

const REFUS = {
  enCours: () =>
    L(
      'Un envoi est déjà en cours. Attends cinq minutes, puis regarde la liste.',
      'هناك إرسال جارٍ. انتظر خمس دقائق ثم راجع القائمة.',
    ),
  dejaInvitee: () =>
    L(
      'Cette adresse est déjà invitée : elle est dans la liste.',
      'هذا العنوان مدعو من قبل: تجده في القائمة.',
    ),
  connue: () =>
    L('Cette adresse a déjà un compte. Rien n’a été envoyé.', 'لهذا العنوان حساب من قبل. لم يُرسل شيء.'),
  place: () => L('Dix familles : il n’y a plus de place.', 'عشر عائلات: لم يعد هناك مكان.'),
  jour: () =>
    L(
      'Dix envois en 24 heures, c’est le maximum. Attends demain.',
      'عشر رسائل خلال 24 ساعة هي الحد الأقصى. انتظر إلى الغد.',
    ),
  introuvable: () => L('Cette invitation n’existe plus.', 'لم تعد هذه الدعوة موجودة.'),
  acceptee: () => L('Cette personne a déjà ouvert son lien.', 'سبق أن فتح هذا الشخص رابطه.'),
  utilisee: () =>
    L('Cette famille est déjà utilisée : elle est gardée.', 'هذه العائلة مستعملة بالفعل: لم تُحذف.'),
  renvois: () =>
    L(
      'Déjà cinq envois. Vérifie l’adresse avec la personne, puis annule et recommence.',
      'أُرسلت خمس رسائل بالفعل. تأكد من العنوان مع الشخص، ثم ألغِ الدعوة وأعد المحاولة.',
    ),
  tot: () =>
    L(
      'Attends cinq minutes entre deux envois à la même personne.',
      'انتظر خمس دقائق بين رسالتين إلى الشخص نفسه.',
    ),
  adresse: () => L('Vérifie l’adresse e-mail.', 'تحقق من البريد الإلكتروني.'),
  limite: () =>
    L('Trop d’e-mails envoyés. Réessaie dans une heure.', 'أُرسلت رسائل كثيرة. أعد المحاولة بعد ساعة.'),
};
/* Ce que dit la base quand la page l'appelle directement, pour annuler. */
const DE_LA_BASE = {
  'déjà acceptée': 'acceptee',
  'famille utilisée': 'utilisee',
  'invitation introuvable': 'introuvable',
};
/* Après ceux-là, la liste affichée n'est plus la bonne. */
const A_RELIRE = ['enCours', 'dejaInvitee', 'introuvable', 'acceptee', 'utilisee'];

const ABSENTE = () =>
  L('L’invitation n’est pas encore installée sur cette base.', 'لم تُثبَّت الدعوة على هذه القاعدة بعد.');
const SANS_REPONSE = () =>
  L(
    'Pas de réponse. Le message est peut-être parti : regarde la liste avant de recommencer.',
    'لا يوجد رد. ربما أُرسلت الرسالة: راجع القائمة قبل إعادة المحاولة.',
  );
const PAS_PARTI = () =>
  L(
    'Le message n’est pas parti. Réessaie dans cinq minutes.',
    'لم تُرسل الرسالة. أعد المحاولة بعد خمس دقائق.',
  );

const moment = t => `${dLow(iso(new Date(t)))}${L(', ', '، ')}${hm(Date.parse(t))}`;
const bouton = (act, texte, plus = '') => `<button type="button" data-act="${act}" ${plus}>${texte}</button>`;
const adresse = i => `<h2><bdi dir="ltr">${esc(i.email)}</bdi></h2>`;

/* outils : {client, montrer, dire, panne}. */
export function invitations({client, montrer, dire, panne}) {
  const etat = {lu: null, id: ''};
  const choisie = () => etat.lu.invitations.find(i => i.id === etat.id);

  const carte = i => `<article class="invitation">${adresse(i)}
    <p>${L(`Envoyée${NB}: ${moment(i.le)}`, `أُرسلت: ${moment(i.le)}`)}</p>
    ${bouton('renvoyer', L('Renvoyer', 'إعادة الإرسال'), `data-id="${esc(i.id)}"`)}
    ${bouton('annuler', L('Annuler', 'إلغاء'), `class="danger" data-id="${esc(i.id)}"`)}</article>`;
  const ecrans = {
    invitations: () => `<form id="inviter">
      <p>${L(
        'Le parent reçoit un lien par e-mail. Il choisit son mot de passe, donne son accord, ajoute ses enfants et crée ' +
          'lui-même le code de sa tablette.',
        'يصل إلى الوالد رابط عبر البريد. يختار كلمة المرور، ويعطي موافقته، ويضيف أطفاله، وينشئ بنفسه رمز لوحته.',
      )}</p>
      <label for="adresse">${L('Adresse e-mail du parent', 'البريد الإلكتروني للوالد')}
        <input id="adresse" type="email" dir="ltr" autocomplete="off" required maxlength="254"></label>
      <p class="info">${L(
        `Places libres${NB}: ${Number(etat.lu.places)}. Envois possibles aujourd’hui${NB}: ${Number(etat.lu.envois)}.`,
        `الأماكن المتبقية: ${Number(etat.lu.places)}. الرسائل الممكنة اليوم: ${Number(etat.lu.envois)}.`,
      )}</p>
      <button class="plein">${L('Envoyer l’invitation', 'إرسال الدعوة')}</button></form>
      <h2>${L('En attente', 'في الانتظار')}</h2>
      ${
        etat.lu.invitations.map(carte).join('') ||
        `<p>${L('Aucune invitation en attente.', 'لا توجد دعوة في الانتظار.')}</p>`
      }
      ${bouton('retour', L('Retour aux décors', 'العودة إلى الزينة'))}`,
    annuler: () => `${adresse(choisie())}
      <p>${L(
        'Annuler cette invitation ? Le lien ne marchera plus, et le compte, jamais ouvert, sera supprimé.',
        'هل تريد إلغاء هذه الدعوة؟ لن يعمل الرابط بعد الآن، وسيُحذف الحساب الذي لم يُفتح قط.',
      )}</p>
      ${bouton('annuler-ok', L('Oui, annuler l’invitation', 'نعم، ألغِ الدعوة'), 'class="danger"')}
      ${bouton('garder', L('Non, la garder', 'لا، أبقِها'))}`,
  };

  async function voir(message) {
    const r = await client.rest('rpc/familles_invitees', {methode: 'POST', corps: {}});
    if (r.statut === 404) return dire(ABSENTE());
    if (!r.ok || !r.donnees) return montrer(client.connecte() ? 'liste' : 'connexion', panne(r));
    etat.lu = r.donnees;
    montrer('invitations', message);
  }
  /* La saisie reste à l'écran, sauf si la liste a changé. */
  function refus(r) {
    const nom = r.donnees?.erreur || DE_LA_BASE[r.donnees?.message];
    if (REFUS[nom]) return A_RELIRE.includes(nom) ? voir(REFUS[nom]()) : dire(REFUS[nom]());
    if (!r.statut) return voir(SANS_REPONSE());
    if (r.statut === 404) return dire(ABSENTE());
    if (!client.connecte()) return montrer('connexion', panne(r));
    return dire(r.statut >= 500 ? PAS_PARTI() : panne(r));
  }
  /* À Francfort, comme la base. */
  async function envoyer(corps) {
    const r = await client.fonction('inviter-famille?forceFunctionRegion=eu-central-1', corps);
    return r.ok ? voir(L('Invitation envoyée.', 'أُرسلت الدعوة.')) : refus(r);
  }
  async function annuler() {
    const r = await client.rest('rpc/annuler_famille_invitee', {methode: 'POST', corps: {p_id: etat.id}});
    return r.ok ? voir(L('Invitation annulée.', 'أُلغيت الدعوة.')) : refus(r);
  }
  return {
    ecrans,
    titres: Object.fromEntries(
      Object.keys(ecrans).map(e => [e, () => L('Inviter une famille', 'دعوة عائلة')]),
    ),
    formulaires: {inviter: () => envoyer({email: document.querySelector('#adresse').value.trim()})},
    gestes: {
      invitations: () => voir(),
      renvoyer: b => envoyer({renvoyer: b.dataset.id}),
      'annuler-ok': annuler,
    },
    ouvertures: {
      annuler(b) {
        etat.id = b.dataset.id;
        montrer('annuler');
      },
      garder: () => montrer('invitations'),
    },
  };
}
