/* La page de l'administrateur : les décors de toutes les tablettes, sans publier de version, le suivi de
   l'effacement automatique (effacement.js), les erreurs techniques (erreurs.js) et l'invitation des familles
   (invitations.js). On y entre avec un mot de passe et
   un code (deux-etapes.js). À part de l'application : elle n'est ni dans son poids, ni dans ce qui marche hors
   connexion. La base vérifie le droit et le code à chaque demande. */
import {add, today} from '../core/dates.js';
import {contraste} from '../core/couleurs.js';
import {fusionner} from '../core/decors.js';
import {chaqueAnnee, periodeDuJour, prochaineDate} from '../core/periodes.js';
import {NB, esc} from '../core/texte.js';
import {DESSINS_DECOR} from '../data/dessins-decor.js';
import {PERIODES} from '../data/periodes.js';
import {fmt} from '../i18n/dates.js';
import {AR, L, brancherLangue} from '../i18n/langue.js';
import {connexion} from '../sync/supabase/client.js';
import {projetPour, versionEssai} from '../sync/supabase/projets.js';
import {deuxEtapes} from './deux-etapes.js';
import {ecranEffacement} from './effacement.js';
import {ecranErreurs} from './erreurs.js';
import {invitations} from './invitations.js';
import {reduire} from './photo.js';

const $ = s => document.querySelector(s);
const projet = projetPour(location.hostname, __PROJET__);
/* La session reste dans cet onglet : elle ne se mélange jamais à celle d'un parent ou d'une tablette. */
const client = connexion(projet, {coffre: () => sessionStorage});
let langue = navigator.language.startsWith('ar') ? 'ar' : 'fr';
brancherLangue(
  () => langue,
  () => 'm',
);
const etat = {ecran: 'connexion', lignes: [], id: '', photo: '', occupe: false, suivi: null};

/* ── Ce que la base contient, et ce que l'application apporte ─────────────────────────────── */
const deLApplication = id => {
  const p = PERIODES[id];
  if (!p) return null;
  const [debut, fin] = prochaineDate(p, today()) || p.dates.at(-1);
  return {
    id,
    nom_fr: p.n[0],
    nom_ar: p.n[1],
    phrase_fr: p.salut[0],
    phrase_ar: p.salut[1],
    debut,
    fin,
    chaque_annee: chaqueAnnee(p),
    couleur_haut: p.couleurs[0],
    couleur_bas: p.couleurs[1],
    dessins: p.images,
    photo: null,
    actif: true,
  };
};
const nouveau = () => ({
  id: '',
  nom_fr: '',
  nom_ar: '',
  phrase_fr: '',
  phrase_ar: '',
  debut: today(),
  fin: add(today(), 7),
  chaque_annee: false,
  couleur_haut: '#0F7E60',
  couleur_bas: '#08604A',
  dessins: ['star', 'flower', 'gift'],
  photo: null,
  actif: true,
});
const enBase = id => etat.lignes.find(d => d.id === id);
const tous = () => [
  ...etat.lignes,
  ...Object.keys(PERIODES)
    .filter(id => !enBase(id))
    .map(deLApplication),
];
const nomDe = d => L(d.nom_fr, d.nom_ar);

/* ── Les écrans ───────────────────────────────────────────────────────────────────────────── */
const FRANCAIS = 'dir="ltr" lang="fr" ',
  ARABE = 'dir="rtl" lang="ar" ';
const champ = (id, nom, valeur, plus = '') =>
  `<label for="${id}">${nom}<input id="${id}" value="${esc(valeur)}" required ${plus}></label>`;
const emojis = d => d.dessins.map(x => DESSINS_DECOR.find(([n]) => n === x)?.[1] || '').join(' ');
const apercu = d => `<div class="apercu" style="--h:${esc(d.couleur_haut)};--b:${esc(d.couleur_bas)}">
  ${d.photo ? `<img src="${esc(d.photo)}" alt="">` : ''}
  <p>${emojis(d)} ${esc(L(d.phrase_fr, d.phrase_ar))}</p></div>`;
const choixDessins = choisi =>
  DESSINS_DECOR.map(
    ([n, e, fr, ar]) => `<option value="${n}" ${n === choisi ? 'selected' : ''}>${e} ${L(fr, ar)}</option>`,
  ).join('');
const quand = d => {
  const jour = {day: 'numeric', month: 'long', ...(!d.chaque_annee && {year: 'numeric'})};
  const [a, b] = [fmt(d.debut, jour), fmt(d.fin, jour)];
  return d.chaque_annee
    ? L(`Du ${a} au ${b}, chaque année`, `من ${a} إلى ${b}، كل سنة`)
    : L(`Du ${a} au ${b}`, `من ${a} إلى ${b}`);
};

const ECRANS = {
  connexion: () => `<form id="connexion"><h2>${L('Se connecter', 'تسجيل الدخول')}</h2>
    <p>${L('Réservé à l’administrateur de l’application.', 'مخصص لمدير التطبيق.')}</p>
    ${champ('email', L('Adresse e-mail', 'البريد الإلكتروني'), '', 'type="email" autocomplete="username" dir="ltr"')}
    ${champ('mdp', L('Mot de passe', 'كلمة المرور'), '', 'type="password" autocomplete="current-password" dir="ltr"')}
    <button>${L('Se connecter', 'تسجيل الدخول')}</button></form>`,
  liste() {
    const periodes = fusionner(PERIODES, etat.lignes),
      id = periodeDuJour(periodes, 'auto', today());
    const maintenant = id ? nomDe(enBase(id) || deLApplication(id)) : L('aucun décor', 'بدون زينة');
    const intro = L(
      'Ces décors s’affichent sur toutes les tablettes. Un changement arrive à l’ouverture de l’application, ou en ' +
        'une heure environ si elle est déjà ouverte.',
      'تظهر هذه الزينة على كل اللوحات. يصل التغيير عند فتح التطبيق، أو خلال ساعة تقريبًا إن كان مفتوحًا.',
    );
    return `<p>${intro}</p>
      <p class="info">${L(`En ce moment${NB}: `, 'الآن: ')}<b>${esc(maintenant)}</b></p>
      ${tous()
        .map(
          d => `<article data-id="${esc(d.id)}">${apercu(d)}<h2>${esc(nomDe(d))}</h2><p>${quand(d)}</p>
          ${d.actif ? '' : `<p class="info">${L('Désactivé', 'معطّل')}</p>`}
          <button type="button" data-act="modifier" data-id="${esc(d.id)}">${L('Modifier', 'تعديل')}</button>
          </article>`,
        )
        .join('')}
      <button type="button" class="plein" data-act="ajouter">${L('Ajouter un décor', 'إضافة زينة')}</button>
      <button type="button" data-act="invitations">${L('Inviter une famille', 'دعوة عائلة')}</button>
      <button type="button" data-act="effacement">${L('Effacement des données', 'حذف البيانات')}</button>
      <button type="button" data-act="erreurs">${L('Erreurs techniques', 'الأخطاء التقنية')}</button>
      <button type="button" data-act="appareils">${L('Mes appareils', 'أجهزتي')}</button>
      <button type="button" data-act="sortir">${L('Se déconnecter', 'تسجيل الخروج')}</button>`;
  },
  fiche() {
    const d = enBase(etat.id) || deLApplication(etat.id) || nouveau();
    const titre = etat.id ? nomDe(d) : L('Nouveau décor', 'زينة جديدة');
    const publique = L(
      'Cette image est visible par tout le monde sur Internet : jamais de photo d’enfant.',
      'هذه الصورة مرئية للجميع على الإنترنت: لا تضع أبدًا صورة طفل.',
    );
    const effacer = PERIODES[etat.id]
      ? L('Remettre le décor d’origine', 'استرجاع الزينة الأصلية')
      : L('Supprimer ce décor', 'حذف هذه الزينة');
    return `<form id="fiche"><h2>${esc(titre)}</h2><div id="apercu"></div>
      <fieldset><legend>${L('Textes', 'النصوص')}</legend>
        ${champ('nom_fr', L('Nom en français', 'الاسم بالفرنسية'), d.nom_fr, FRANCAIS + 'maxlength="30"')}
        ${champ('nom_ar', L('Nom en arabe', 'الاسم بالعربية'), d.nom_ar, ARABE + 'maxlength="30"')}
        ${champ('phrase_fr', L('Phrase en français', 'العبارة بالفرنسية'), d.phrase_fr, FRANCAIS + 'maxlength="60"')}
        ${champ('phrase_ar', L('Phrase en arabe', 'العبارة بالعربية'), d.phrase_ar, ARABE + 'maxlength="60"')}
      </fieldset>
      <fieldset><legend>${L('Dates', 'المواعيد')}</legend>
        ${champ('debut', L('Premier jour', 'اليوم الأول'), d.debut, 'type="date"')}
        ${champ('fin', L('Dernier jour', 'اليوم الأخير'), d.fin, 'type="date"')}
        <label class="case"><input type="checkbox" id="chaque_annee" ${d.chaque_annee ? 'checked' : ''}>
          ${L('Revient chaque année aux mêmes dates', 'يتكرر كل سنة في المواعيد نفسها')}</label>
      </fieldset>
      <fieldset><legend>${L('Image et couleurs', 'الصورة والألوان')}</legend>
        <label for="fichier">${L('Photo (facultatif)', 'صورة (اختياري)')}
          <input type="file" id="fichier" accept="image/*"></label>
        <p class="info">${publique}</p>
        <button type="button" data-act="sans-photo" id="sans-photo">${L('Retirer la photo', 'إزالة الصورة')}</button>
        ${champ('couleur_haut', L('Couleur du haut', 'لون الأعلى'), d.couleur_haut, 'type="color"')}
        ${champ('couleur_bas', L('Couleur du bas', 'لون الأسفل'), d.couleur_bas, 'type="color"')}
        ${d.dessins
          .map(
            (
              choisi,
              i,
            ) => `<label for="dessin${i}">${L(`Dessin ${i + 1}`, `الرسم ${i + 1}`)}<select id="dessin${i}">
            ${choixDessins(choisi)}
            </select></label>`,
          )
          .join('')}
      </fieldset>
      <label class="case"><input type="checkbox" id="actif" ${d.actif ? 'checked' : ''}>
        ${L('Afficher ce décor sur les tablettes', 'إظهار هذه الزينة على اللوحات')}</label>
      <button class="plein">${L('Enregistrer pour toutes les tablettes', 'حفظ لكل اللوحات')}</button>
      <button type="button" data-act="retour">${L('Annuler', 'إلغاء')}</button>
      ${enBase(etat.id) ? `<button type="button" class="danger" data-act="effacer">${effacer}</button>` : ''}</form>`;
  },
  effacer: () => `<h2>${esc(nomDe(enBase(etat.id)))}</h2>
    <p>${L(
      'Le réglage en ligne et sa photo seront effacés pour toutes les tablettes.',
      'سيُحذف الإعداد عبر الإنترنت وصورته من كل اللوحات.',
    )}</p>
    <button type="button" class="danger" data-act="effacer-ok">${L('Oui, effacer', 'نعم، احذف')}</button>
    <button type="button" data-act="modifier" data-id="${esc(etat.id)}">${L('Annuler', 'إلغاء')}</button>`,
  effacement: () => ecranEffacement(etat.suivi),
  erreurs: () => ecranErreurs(etat.suivi),
};
const TITRES = {
  effacement: () => L('Effacement des données', 'حذف البيانات'),
  erreurs: () => L('Erreurs techniques', 'الأخطاء التقنية'),
};
const dire = texte => ($('#message').textContent = texte);
function montrer(ecran, message = '') {
  etat.ecran = ecran;
  document.documentElement.lang = langue;
  document.documentElement.dir = AR() ? 'rtl' : 'ltr';
  const essai = versionEssai(location.hostname, __PROJET__) ? L(' (version d’essai)', ' (نسخة تجريبية)') : '';
  const titre = TITRES[ecran]?.() || L('Décors des tablettes', 'زينة اللوحات');
  $('#titre').textContent = titre + essai;
  $('#langue').textContent = AR() ? 'Français' : 'العربية';
  $('#page').innerHTML = ECRANS[ecran]();
  if (ecran === 'fiche') rafraichir();
  dire(message);
  scrollTo(0, 0);
  if (['code', 'nouveau'].includes(ecran)) $('#page input').focus();
}

/* ── La fiche ─────────────────────────────────────────────────────────────────────────────── */
const saisie = () => {
  const v = id => $('#' + id).value.trim();
  return {
    nom_fr: v('nom_fr'),
    nom_ar: v('nom_ar'),
    phrase_fr: v('phrase_fr'),
    phrase_ar: v('phrase_ar'),
    debut: v('debut'),
    fin: v('fin'),
    chaque_annee: $('#chaque_annee').checked,
    couleur_haut: v('couleur_haut'),
    couleur_bas: v('couleur_bas'),
    dessins: [0, 1, 2].map(i => v('dessin' + i)),
    photo: etat.photo || null,
    actif: $('#actif').checked,
  };
};
function rafraichir() {
  $('#apercu').innerHTML = apercu(saisie());
  $('#sans-photo').hidden = !etat.photo;
}
function defaut(d) {
  if (![d.nom_fr, d.nom_ar, d.phrase_fr, d.phrase_ar].every(Boolean))
    return L(
      'Remplis les quatre textes, en français et en arabe.',
      'املأ النصوص الأربعة، بالفرنسية وبالعربية.',
    );
  if (d.fin < d.debut) return L('Le dernier jour est avant le premier.', 'اليوم الأخير يسبق اليوم الأول.');
  if (d.fin > add(d.debut, 120))
    return L('Un décor dure 120 jours au plus.', 'مدة الزينة 120 يومًا على الأكثر.');
  if ([d.couleur_haut, d.couleur_bas].some(c => contraste(c) < 4.5))
    return L('Couleur trop claire : le texte blanc ne se lirait pas.', 'لون فاتح جدًا: لن يُقرأ النص الأبيض.');
  return '';
}
/* Un nom stable et sans accent, jamais montré : « Aïd el-Fitr » devient aidelfitr. */
function identifiant(nom) {
  const base = nom
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^[0-9]+/, '')
    .slice(0, 15);
  const racine = base.length > 1 && !['auto', 'non'].includes(base) ? base : 'decor';
  const pris = new Set(tous().map(d => d.id));
  let id = racine;
  for (let i = 2; pris.has(id); i++) id = racine + i;
  return id;
}

/* ── Les échanges avec la base ────────────────────────────────────────────────────────────── */
const PANNES = {
  0: () => L('Pas de connexion à Internet. Rien n’a changé.', 'لا يوجد اتصال بالإنترنت. لم يتغير شيء.'),
  400: () => L('Adresse ou mot de passe incorrect.', 'البريد أو كلمة المرور غير صحيحة.'),
  401: () => L('Ta session est finie. Reconnecte-toi.', 'انتهت جلستك. سجّل الدخول من جديد.'),
  403: () => L('Ce compte n’est pas administrateur.', 'هذا الحساب ليس مديرًا.'),
};
const SANS_CODE = () =>
  L('Il faut de nouveau ton code. Reconnecte-toi.', 'يلزم رمزك من جديد. سجّل الدخول مرة أخرى.');
const panne = r =>
  (
    (r.statut === 403 && client.connecte() && client.niveau() !== 'aal2' && SANS_CODE) ||
    PANNES[r.statut] ||
    (() => L('La base a refusé. Rien n’a changé.', 'رفضت القاعدة الطلب. لم يتغير شيء.'))
  )();

async function charger(message) {
  const droit = await client.rest('rpc/je_suis_administrateur', {methode: 'POST', corps: {}});
  if (droit.ok && droit.donnees !== true) {
    await client.deconnecter();
    return montrer('connexion', PANNES[403]());
  }
  /* je_suis_administrateur répond aussi au mot de passe seul : un autre compte n'enregistre jamais d'appareil ici */
  if (droit.ok && client.niveau() !== 'aal2') return etapes.demander();
  const r = droit.ok ? await client.rest('decors?select=*&order=debut') : droit;
  if (!r.ok || !Array.isArray(r.donnees))
    return montrer(client.connecte() ? etat.ecran : 'connexion', panne(r));
  etat.lignes = r.donnees;
  montrer('liste', message);
}
async function entrer() {
  const r = await client.connecter($('#email').value.trim(), $('#mdp').value);
  if (!r.ok) return dire(panne(r));
  await charger();
}
async function enregistrer() {
  const d = saisie(),
    faute = defaut(d);
  if (faute) return dire(faute);
  const r = await client.rest('decors?on_conflict=id', {
    methode: 'POST',
    corps: {id: etat.id || identifiant(d.nom_fr), ...d},
    entetes: {Prefer: 'resolution=merge-duplicates'},
  });
  if (!r.ok) return dire(panne(r)); // la saisie reste à l'écran
  await charger(L('Enregistré. Les tablettes le recevront bientôt.', 'تم الحفظ. ستستلمه اللوحات قريبًا.'));
}
async function effacer() {
  const r = await client.rest(`decors?id=eq.${encodeURIComponent(etat.id)}`, {methode: 'DELETE'});
  if (!r.ok) return dire(panne(r));
  await charger(L('Effacé.', 'تم الحذف.'));
}
const ABSENTS = {
  effacement: () =>
    L(
      'L’effacement automatique n’est pas encore installé sur cette base.',
      'لم يُثبَّت الحذف التلقائي على هذه القاعدة بعد.',
    ),
  erreurs: () =>
    L(
      'Le signalement des erreurs n’est pas encore installé sur cette base.',
      'لم يُثبَّت الإبلاغ عن الأخطاء على هذه القاعدة بعد.',
    ),
};
async function suivre(ecran) {
  const r = await client.rest(`rpc/suivi_${ecran}`, {methode: 'POST', corps: {}});
  if (r.statut === 404) return dire(ABSENTS[ecran]());
  if (!r.ok || !r.donnees) return montrer(client.connecte() ? 'liste' : 'connexion', panne(r));
  etat.suivi = r.donnees;
  montrer(ecran);
}
/* Une demande à la fois : un double appui n'enregistre pas deux fois. */
async function seul(travail) {
  if (etat.occupe) return;
  etat.occupe = true;
  dire(L('Un instant…', 'لحظة…'));
  try {
    await travail();
  } finally {
    etat.occupe = false;
  }
}

const etapes = deuxEtapes({
  client,
  montrer,
  dire,
  panne,
  charger,
  emetteur: versionEssai(location.hostname, __PROJET__) ? 'Zahrati (essai)' : 'Zahrati',
});
const familles = invitations({client, montrer, dire, panne});
Object.assign(ECRANS, etapes.ecrans, familles.ecrans);
Object.assign(TITRES, etapes.titres, familles.titres);
/* les gestes qui parlent à la base : un seul à la fois */
const gestes = Object.entries({...etapes.gestes, ...familles.gestes});

const ouvrir = id => {
  etat.id = id;
  etat.photo = enBase(id)?.photo || '';
  montrer('fiche');
};
const ACTIONS = {
  langue() {
    langue = AR() ? 'fr' : 'ar';
    montrer(etat.ecran);
  },
  ajouter: () => ouvrir(''),
  modifier: b => ouvrir(b.dataset.id),
  retour: () => montrer('liste'),
  effacer: () => montrer('effacer'),
  'effacer-ok': () => seul(effacer),
  effacement: () => seul(() => suivre('effacement')),
  erreurs: () => seul(() => suivre('erreurs')),
  ...etapes.ouvertures,
  ...familles.ouvertures,
  ...Object.fromEntries(gestes.map(([nom, geste]) => [nom, b => seul(() => geste(b))])),
  'sans-photo'() {
    etat.photo = '';
    $('#fichier').value = '';
    rafraichir();
  },
  sortir: () =>
    seul(async () => {
      await client.deconnecter();
      montrer('connexion');
    }),
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !etat.occupe) ACTIONS[b.dataset.act](b);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  seul({connexion: entrer, fiche: enregistrer, ...etapes.formulaires, ...familles.formulaires}[e.target.id]);
});
document.addEventListener('input', async e => {
  if (etat.ecran !== 'fiche') return;
  if (e.target.id !== 'fichier') return rafraichir();
  if (!e.target.files[0]) return;
  const photo = await reduire(e.target.files[0]);
  if (!photo)
    return dire(
      L(
        'Cette image ne se lit pas. Essaie une photo JPEG ou PNG.',
        'تعذّرت قراءة الصورة. جرّب صورة JPEG أو PNG.',
      ),
    );
  etat.photo = photo;
  dire('');
  rafraichir();
});

if (client.connecte()) seul(charger);
else montrer('connexion');
