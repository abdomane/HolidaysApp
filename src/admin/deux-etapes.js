/* La connexion en deux étapes (docs/DECORS.md) : après le mot de passe, le code à 6 chiffres d'un appareil enregistré.
   Ces écrans guident seulement : c'est la base qui refuse une session sans code (migration 18), et Supabase qui refuse
   d'enregistrer un appareil de plus à qui n'a que le mot de passe.
   La clé d'un nouvel appareil reste en mémoire le temps de l'écran : ni rangée, ni écrite dans un journal. */
import {NB, esc} from '../core/texte.js';
import {fmt} from '../i18n/dates.js';
import {L} from '../i18n/langue.js';

const TITRE = () => L('Connexion en deux étapes', 'تسجيل الدخول بخطوتين');
const MESSAGES = {
  mfa_verification_failed: () =>
    L(
      'Code incorrect. Attends le code suivant et vérifie que l’heure du téléphone est automatique.',
      'الرمز غير صحيح. انتظر الرمز التالي وتأكد أن ساعة الهاتف مضبوطة تلقائيًا.',
    ),
  mfa_factor_name_conflict: () =>
    L('Un appareil porte déjà ce nom. Choisis-en un autre.', 'يوجد جهاز بهذا الاسم. اختر اسمًا آخر.'),
  too_many_enrolled_mfa_factors: () =>
    L('Trop d’appareils enregistrés. Retires-en un d’abord.', 'عدد الأجهزة المسجلة كبير. أزل أحدها أولًا.'),
};
const DESACTIVE = () =>
  L(
    'Les codes sont désactivés dans Supabase : « Authentication », « Multi-Factor », « TOTP ».',
    'الرموز معطّلة في إعدادات قاعدة البيانات. فعّلها من لوحة التحكم.',
  );
const TROP = () => L('Trop d’essais. Attends une minute.', 'محاولات كثيرة. انتظر دقيقة.');
const RECOMMENCER = () =>
  L('La vérification n’a pas abouti. Recommence.', 'لم تكتمل عملية التحقق. أعد المحاولة.');

/* Le code comme il est tapé ou collé : « 123 456 », ou avec les chiffres d'un clavier arabe. */
export const chiffres = texte =>
  texte
    .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660)
    .replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0)
    .replace(/\D/g, '');

const champCode = () => `<label for="code">${L('Code à 6 chiffres', 'الرمز المكوّن من 6 أرقام')}
  <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required dir="ltr"></label>`;
const memeCompte = () =>
  `<p class="info">${L(
    'Si ton téléphone de parent utilise ce compte, il te redemandera ton mot de passe.',
    'إذا كان هاتفك كوالد يستعمل هذا الحساب، فسيطلب منك كلمة المرور من جديد.',
  )}</p>`;
/* Un téléphone lit mal des carrés flous : des bords nets, et 4 pixels tout juste par carré. Supabase en compte 3, et
   l'image grandit avec la longueur de l'adresse. */
const largeur = svg => (Number(svg.match(/<svg width="(\d+)"/)?.[1] || 207) / 3) * 4;
const net = svg => svg.replace('<svg ', '<svg shape-rendering="crispEdges" ');
const bouton = (act, texte, plus = '') => `<button type="button" data-act="${act}" ${plus}>${texte}</button>`;
const sortir = () => bouton('sortir', L('Se déconnecter', 'تسجيل الخروج'));

/* outils : {client, montrer, dire, panne, charger, emetteur}. charger ouvre la page une fois le code vérifié. */
export function deuxEtapes({client, montrer, dire, panne, charger, emetteur}) {
  const etat = {appareils: [], restes: [], neuf: null, id: ''};
  const deux = () => etat.appareils.length > 1;
  const choisi = () => etat.appareils.find(a => a.id === etat.id);

  const ecrans = {
    /* Le nom d'un nouvel appareil. Sans aucun appareil, on ne va pas plus loin sans en enregistrer un. */
    nouveau: () => `<form id="nouveau"><h2>${
      etat.appareils.length
        ? L('Enregistrer un autre appareil', 'تسجيل جهاز آخر')
        : L('Enregistrer ton premier appareil', 'تسجيل جهازك الأول')
    }</h2>
      <p>${L(
        'Il faut une application d’authentification sur cet appareil, par exemple Google Authenticator. Elle ' +
          'donne un code qui change toutes les 30 secondes.',
        'يلزم تطبيق مصادقة على هذا الجهاز، مثل Google Authenticator. يعطي رمزًا يتغير كل 30 ثانية.',
      )}</p>
      <label for="nom">${L('Nom de l’appareil', 'اسم الجهاز')}
        <input id="nom" maxlength="30" required value="${L('Mon téléphone', 'هاتفي')}${
          etat.appareils.length ? ` ${etat.appareils.length + 1}` : ''
        }"></label>
      ${etat.appareils.length ? '' : memeCompte()}
      <button class="plein">${L('Continuer', 'متابعة')}</button>
      ${etat.appareils.length ? bouton('appareils', L('Annuler', 'إلغاء')) : sortir()}</form>`,
    qr: () => `<form id="confirmer"><h2><bdi>${esc(etat.neuf.nom)}</bdi></h2>
      <p>${L(
        '1. Dans l’application d’authentification, ajoute un compte et scanne cette image.',
        '1. في تطبيق المصادقة، أضف حسابًا وامسح هذه الصورة.',
      )}</p>
      <img class="qr" width="${largeur(etat.neuf.qr)}"
        src="data:image/svg+xml;utf-8,${encodeURIComponent(net(etat.neuf.qr))}"
        alt="${L('QR code à scanner', 'رمز QR للمسح')}">
      <p>${L('Impossible de scanner ? Recopie cette clé :', 'تعذّر المسح؟ انسخ هذا المفتاح:')}<br>
        <code id="cle" dir="ltr">${esc(etat.neuf.cle.replace(/(.{4})(?=.)/g, '$1 '))}</code></p>
      <p class="info">${L(
        'Ne montre cette image et cette clé à personne, et n’en garde pas de capture.',
        'لا تُظهر هذه الصورة ولا هذا المفتاح لأحد، ولا تحتفظ بلقطة شاشة لهما.',
      )}</p>
      <p>${L('2. Tape le code que l’application affiche.', '2. اكتب الرمز الذي يظهر في التطبيق.')}</p>
      ${champCode()}
      <button class="plein">${L('Enregistrer cet appareil', 'تسجيل هذا الجهاز')}</button>
      ${etat.appareils.length ? bouton('appareils', L('Annuler', 'إلغاء')) : sortir()}</form>`,
    code: () => `<form id="verifier"><h2>${L('Ton code', 'رمزك')}</h2>
      <p>${L(
        'Ouvre l’application d’authentification sur un de tes appareils et tape le code affiché.',
        'افتح تطبيق المصادقة على أحد أجهزتك واكتب الرمز الظاهر.',
      )}</p>
      ${champCode()}
      ${memeCompte()}
      <button class="plein">${L('Valider', 'تأكيد')}</button>
      ${sortir()}
      <p>${L(
        `Plus aucun appareil${NB}? La marche à suivre est dans le guide «${NB}Décors${NB}», partie «${NB}Appareils perdus${NB}».`,
        'لم يعد لديك أي جهاز؟ الخطوات في دليل الزينة، قسم الأجهزة المفقودة.',
      )}</p></form>`,
    appareils: () => `${
      deux()
        ? ''
        : `<p class="alerte">⚠ ${L(
            'Un seul appareil : si tu le perds, tu ne pourras plus entrer ici. Enregistre le deuxième.',
            'جهاز واحد فقط: إن فقدته فلن تستطيع الدخول إلى هنا. سجّل الجهاز الثاني.',
          )}</p>`
    }
      ${etat.appareils
        .map(
          a => `<article class="appareil"><h2><bdi>${esc(a.friendly_name || '?')}</bdi></h2>
          <p>${L('Enregistré le ', 'سُجّل في ')}${fmt(a.created_at.slice(0, 10), {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}</p>
          ${deux() ? bouton('retirer', L('Retirer', 'إزالة'), `data-id="${esc(a.id)}"`) : ''}</article>`,
        )
        .join('')}
      ${bouton('nouveau', L('Enregistrer un autre appareil', 'تسجيل جهاز آخر'), 'class="plein"')}
      ${bouton('continuer', L('Aller aux décors', 'الذهاب إلى الزينة'))}`,
    retirer: () => `<h2><bdi>${esc(choisi().friendly_name || '?')}</bdi></h2>
      <p>${L(
        'Retirer cet appareil ? Ses codes ne marcheront plus. Vérifie d’abord que tu as l’autre avec toi.',
        'هل تريد إزالة هذا الجهاز؟ لن تعمل رموزه بعد الآن. تأكد أولًا أن الجهاز الآخر معك.',
      )}</p>
      ${bouton('retirer-ok', L('Oui, retirer', 'نعم، أزله'), 'class="danger"')}
      ${bouton('appareils', L('Annuler', 'إلغاء'))}`,
  };

  function echec(r) {
    const code = r.donnees?.error_code;
    if (!client.connecte()) return montrer('connexion', panne({...r, statut: 401}));
    if (r.statut === 429) return dire(TROP());
    if (/_not_enabled$|_disabled$/.test(code)) return dire(DESACTIVE());
    return dire(MESSAGES[code]?.() || (r.statut ? RECOMMENCER() : panne(r)));
  }
  /* Les appareils du compte. Une réponse incomplète n'est jamais lue comme « aucun appareil ». */
  async function lire() {
    const r = await client.monCompte();
    if (!r.ok || !r.donnees?.id) return {...r, ok: false};
    const tous = (r.donnees.factors || []).filter(f => f.factor_type === 'totp');
    etat.appareils = tous
      .filter(f => f.status === 'verified')
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    etat.restes = tous.filter(f => f.status !== 'verified');
    etat.neuf = null;
    return r;
  }
  async function verifier(id, code) {
    const d = await client.compte(`factors/${id}/challenge`, {methode: 'POST', corps: {}});
    if (!d.ok) return d;
    const corps = {challenge_id: d.donnees?.id, code};
    const r = await client.compte(`factors/${id}/verify`, {methode: 'POST', corps});
    return r.ok ? {...r, ok: client.remplacer(r.donnees)} : r;
  }
  const codeTape = () => {
    const code = chiffres(document.querySelector('#code').value);
    if (code.length === 6) return code;
    dire(L('Le code a 6 chiffres.', 'الرمز مكوّن من 6 أرقام.'));
    return '';
  };
  async function voir(message) {
    const r = await lire();
    if (!r.ok) return echec(r);
    montrer('appareils', message);
  }
  /* Le mot de passe est bon : demander le code, ou enregistrer le premier appareil. */
  async function demander() {
    const r = await lire();
    if (!r.ok) return montrer('connexion', panne(r));
    montrer(etat.appareils.length ? 'code' : 'nouveau');
  }

  const formulaires = {
    async nouveau() {
      const nom = document.querySelector('#nom').value.trim();
      if (!nom) return dire(L('Donne un nom à cet appareil.', 'أعطِ هذا الجهاز اسمًا.'));
      /* un enregistrement commencé puis laissé de côté garderait le nom */
      for (const f of etat.restes) await client.compte(`factors/${f.id}`, {methode: 'DELETE'});
      etat.restes = [];
      const r = await client.compte('factors', {
        methode: 'POST',
        corps: {factor_type: 'totp', friendly_name: nom, issuer: emetteur},
      });
      /* un appareil existe déjà (enregistré ailleurs entre-temps) : son code d'abord */
      if (r.donnees?.error_code === 'insufficient_aal') return demander();
      if (!r.ok || !r.donnees?.totp) return echec(r);
      etat.neuf = {id: r.donnees.id, nom, qr: r.donnees.totp.qr_code, cle: r.donnees.totp.secret};
      montrer('qr');
    },
    async confirmer() {
      const code = codeTape();
      if (!code) return;
      const r = await verifier(etat.neuf.id, code);
      if (!r.ok) return echec(r);
      await voir(L('Appareil enregistré.', 'تم تسجيل الجهاز.'));
    },
    /* Un code ne dit pas de quel appareil il vient : on l'essaie pour chacun. */
    async verifier() {
      const code = codeTape();
      if (!code) return;
      let r;
      for (const a of etat.appareils) {
        r = await verifier(a.id, code);
        if (r.ok) return charger();
        if (r.donnees?.error_code !== 'mfa_verification_failed') break;
      }
      echec(r);
    },
  };
  async function retirer() {
    const r = await lire();
    if (!r.ok) return echec(r);
    if (!deux() || !choisi())
      return montrer('appareils', L('Le dernier appareil ne se retire pas.', 'لا يمكن إزالة الجهاز الأخير.'));
    const d = await client.compte(`factors/${etat.id}`, {methode: 'DELETE'});
    if (d.donnees?.error_code === 'insufficient_aal') return demander();
    if (!d.ok) return echec(d);
    /* si c'est l'appareil de cette session, elle redescend au mot de passe seul : le nouveau jeton le dit */
    await client.renouveler();
    if (client.niveau() !== 'aal2') return demander();
    await voir(L('Appareil retiré.', 'تمت إزالة الجهاز.'));
  }

  return {
    ecrans,
    titres: Object.fromEntries(Object.keys(ecrans).map(e => [e, TITRE])),
    demander,
    formulaires,
    gestes: {appareils: () => voir(), 'retirer-ok': retirer, continuer: () => charger()},
    ouvertures: {
      nouveau: () => montrer('nouveau'),
      retirer(b) {
        etat.id = b.dataset.id;
        montrer('retirer');
      },
    },
  };
}
