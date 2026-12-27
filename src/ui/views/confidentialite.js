/* La politique de confidentialité, lisible sans compte. Le nom et l'adresse sont dans src/data/confidentialite.js ; le
   texte de travail, dans docs/securite/politique-confidentialite-projet.md. */
import {NB, esc} from '../../core/texte.js';
import {CONTACT, RESPONSABLE, VERSION_POLITIQUE} from '../../data/confidentialite.js';
import {L} from '../../i18n/langue.js';
import {st} from '../../state/store.js';
import {ui} from '../../state/interface.js';
import {openSheet} from '../components/fenetres.js';
import {onboard} from '../components/profils.js';

export const contact = () => `<a href="mailto:${esc(CONTACT)}" dir="ltr">${esc(CONTACT)}</a>`;
const qui = () =>
  RESPONSABLE
    ? L(`${esc(RESPONSABLE)}, qui gère l’application.`, `إدارة التطبيق: ${esc(RESPONSABLE)}.`)
    : L('La personne qui gère l’application.', 'الشخص الذي يدير التطبيق.');

/* Chaque partie : [titre, paragraphes]. Un tableau dans les paragraphes est une liste. */
const parties = () => [
  [
    L('Qui est responsable', 'من المسؤول'),
    qui(),
    L(`Pour toute question ou demande : ${contact()}.`, `لأي سؤال أو طلب: ${contact()}.`),
  ],
  [
    L('Sans compte', 'من دون حساب'),
    L(
      'L’application marche sans compte. Le programme de l’enfant reste alors sur sa tablette. L’hébergeur de ' +
        'l’application (Cloudflare) enregistre l’adresse IP des visiteurs, et la tablette télécharge les décors de saison ' +
        'chez Supabase, sans rien dire de l’enfant.',
      'يعمل التطبيق من دون حساب، ويبقى برنامج الطفل عندئذ على لوحته. تسجّل الجهة المستضيفة للتطبيق (Cloudflare) عنوان IP ' +
        'للزوار، وتحمّل اللوحة زينة المواسم من Supabase من دون إرسال أي معلومة عن الطفل.',
    ),
  ],
  [
    L('Avec un compte parent', 'مع حساب أحد الوالدين'),
    [
      L(
        '<b>Pour vous</b> : votre adresse e-mail, votre mot de passe sous une forme illisible, et la date de votre accord.',
        '<b>عنكم</b>: بريدكم الإلكتروني، وكلمة المرور في صيغة غير مقروءة، وتاريخ موافقتكم.',
      ),
      L(
        '<b>Pour votre enfant</b> : son prénom ou surnom, son genre, son thème, son programme, ses missions, ses ' +
          'habitudes, ses sourates, ses étoiles, ses pièces, ses récompenses, ses malus et ses défis.',
        '<b>عن طفلكم</b>: الاسم أو اللقب، والجنس، والمظهر المختار، والبرنامج، والمهام، والعادات، والسور، والنجوم، ' +
          'والعملات، والمكافآت، والخصومات، والتحديات.',
      ),
      L('<b>Les textes que vous écrivez</b> dans l’application.', '<b>النصوص التي تكتبونها</b> في التطبيق.'),
    ],
    L(
      'Un surnom suffit. N’écrivez ni nom de famille, ni adresse, ni information de santé. Nous ne demandons ni date de ' +
        'naissance, ni photo, ni position. Un enfant n’a jamais de compte.',
      'يكفي اللقب. لا تكتبوا اسم العائلة ولا العنوان ولا أي معلومة صحية. لا نطلب تاريخ الميلاد ولا صورة ولا موقعًا. ' +
        'لا يملك الطفل أي حساب أبدًا.',
    ),
  ],
  [
    L('Un point sensible', 'نقطة حساسة'),
    L(
      'Les sourates et le Juz Amma peuvent révéler les convictions religieuses de votre famille. C’est pourquoi nous ' +
        'demandons votre accord explicite avant tout envoi.',
      'قد تكشف السور وجزء عمّ عن المعتقدات الدينية لعائلتكم. لذلك نطلب موافقتكم الصريحة قبل أي إرسال.',
    ),
  ],
  [
    L('Pourquoi, et avec quel droit', 'لماذا، وعلى أي أساس'),
    L(
      'Ces données servent seulement à vous montrer le programme de vos enfants à distance, à répondre à leurs demandes ' +
        'et à faire les défis. Elles sont utilisées avec votre accord. Il n’y a ni publicité, ni vente de données, ni ' +
        'décision automatique sur votre enfant. Vous pouvez refuser : l’application marche alors sans suivi à distance.',
      'تُستعمل هذه البيانات فقط لعرض برنامج أطفالكم عن بُعد وللرد على طلباتهم وللتحديات، وذلك بموافقتكم. لا توجد ' +
        'إعلانات، ولا بيع للبيانات، ولا قرارات آلية بشأن طفلكم. يمكنكم الرفض، فيعمل التطبيق من دون متابعة عن بُعد.',
    ),
    L(
      'Parlez-en avec votre enfant avant d’accepter, avec des mots de son âge.',
      'تحدثوا مع طفلكم قبل الموافقة، بكلمات تناسب عمره.',
    ),
  ],
  [
    L('Qui peut les voir', 'من يمكنه رؤيتها'),
    [
      L('Les parents de votre famille dans l’application.', 'الوالدان في عائلتكم داخل التطبيق.'),
      L(
        'La personne qui gère l’application, pour la réparer ou répondre à votre demande.',
        'الشخص الذي يدير التطبيق، لإصلاحه أو للرد على طلبكم.',
      ),
      L(
        '<b>Supabase</b> : comptes et base de données, à Francfort (Allemagne). Le support et certaines données techniques ' +
          'peuvent être traités hors de l’Union européenne, notamment à Singapour et aux États-Unis, avec les clauses ' +
          'types de la Commission européenne.',
        '<b>Supabase</b>: الحسابات وقاعدة البيانات، في فرانكفورت (ألمانيا). قد يُعالَج الدعم الفني وبعض البيانات التقنية ' +
          'خارج الاتحاد الأوروبي، ولا سيما في سنغافورة والولايات المتحدة، وفق البنود النموذجية للمفوضية الأوروبية.',
      ),
      L(
        '<b>Google (Gmail)</b> : votre adresse et les messages de l’application.',
        '<b>Google (Gmail)</b>: بريدكم الإلكتروني ورسائل التطبيق.',
      ),
      L(
        '<b>Cloudflare</b> : hébergement de l’application, adresse IP des visiteurs.',
        '<b>Cloudflare</b>: استضافة التطبيق، وعنوان IP للزوار.',
      ),
      L(
        '<b>MyMemory</b> : seulement si vous touchez « Proposer une traduction ». Le texte saisi lui est envoyé et peut être ' +
          'conservé. N’y mettez pas de prénom.',
        '<b>MyMemory</b>: فقط إذا ضغطتم على «اقتراح ترجمة». يُرسَل إليها النص المكتوب وقد تحتفظ به. لا تكتبوا فيه اسم الطفل.',
      ),
    ],
    L(
      '<b>Si vous entrez dans une grande famille</b> (plusieurs familles qui font des défis ensemble) : les autres familles ' +
        'acceptées voient, pour les enfants que vous choisissez, le prénom ou surnom, le thème, le nombre de missions par ' +
        'jour et les défis. Elles ne voient ni les sourates, ni les étoiles, ni les récompenses, ni les malus. Vous pouvez ' +
        'la quitter à tout moment.',
      '<b>إذا دخلتم عائلة كبيرة</b> (عدة عائلات تشارك في التحديات معًا): ترى العائلات الأخرى المقبولة، بالنسبة إلى ' +
        'الأطفال الذين تختارونهم، الاسم أو اللقب، والمظهر، وعدد المهام كل يوم، والتحديات. ولا ترى السور ولا النجوم ولا ' +
        'المكافآت ولا الخصومات. يمكنكم مغادرتها في أي وقت.',
    ),
  ],
  [
    L('Combien de temps', 'مدة الحفظ'),
    [
      L(
        'Tant que votre compte existe et que vous gardez votre accord. Une seule copie par enfant, la dernière.',
        'ما دام حسابكم موجودًا وموافقتكم قائمة. تُحفظ نسخة واحدة لكل طفل، وهي الأخيرة.',
      ),
      L(
        'Après un retrait de l’accord : l’envoi s’arrête tout de suite, et les données en ligne de vos enfants sont effacées ' +
          'sous un mois au plus.',
        'بعد سحب الموافقة: يتوقف الإرسال فورًا، وتُحذف بيانات أطفالكم من الإنترنت خلال شهر على الأكثر.',
      ),
      L(
        'Des traces techniques peuvent rester plus longtemps chez nos prestataires, pour la sécurité.',
        'قد تبقى بعض السجلات التقنية مدة أطول لدى مزوّدي الخدمة لأسباب أمنية.',
      ),
    ],
  ],
  [
    L('Vos droits', 'حقوقكم'),
    L(
      'Vous pouvez demander à voir, corriger, recevoir ou effacer ces données, limiter leur utilisation, et <b>retirer ' +
        'votre accord à tout moment</b>, sans effet sur ce qui a été fait avant.',
      'يمكنكم طلب الاطلاع على هذه البيانات أو تصحيحها أو استلامها أو حذفها أو تقييد استعمالها، و<b>سحب موافقتكم في أي ' +
        'وقت</b>، من دون أن يؤثر ذلك في ما تم قبله.',
    ),
    [
      L(
        'Dans l’application : « Demander le retrait », « Supprimer ses données en ligne » pour un enfant, « Supprimer mon ' +
          'compte ».',
        'داخل التطبيق: «طلب سحب الموافقة»، و«حذف بيانات الطفل من الإنترنت»، و«حذف حسابي».',
      ),
      L(`Par message : ${contact()}. Réponse sous un mois.`, `برسالة إلى: ${contact()}. نرد خلال شهر.`),
      L(
        'L’autre parent peut aussi s’opposer, à la même adresse, même sans compte.',
        'يمكن للوالد الآخر أيضًا أن يعترض على العنوان نفسه، حتى من دون حساب.',
      ),
      L(
        'Vous pouvez faire une réclamation à la CNIL : www.cnil.fr.',
        'يمكنكم تقديم شكوى إلى الهيئة الفرنسية لحماية البيانات CNIL: www.cnil.fr.',
      ),
    ],
    L(
      'Les données présentes sur la tablette restent sur la tablette : effacez-les dans l’Espace parent.',
      'تبقى البيانات الموجودة على اللوحة فيها: احذفوها من ركن الوالدين.',
    ),
  ],
  [
    L('En cas de problème ou de changement', 'عند حدوث مشكلة أو تغيير'),
    L(
      'Si un incident met vos données en danger, nous vous prévenons et nous disons quoi faire. Si le sens de ce texte ' +
        'change, l’application vous demande un nouvel accord.',
      'إذا عرّض حادث بياناتكم للخطر، فسنخبركم ونوضح لكم ما يجب فعله. وإذا تغيّر معنى هذا النص، فسيطلب التطبيق ' +
        'موافقتكم من جديد.',
    ),
  ],
  [
    L('Pour votre enfant, en deux phrases', 'لطفلكم، في جملتين'),
    L(
      '« Tes parents peuvent voir ton programme et tes étoiles sur leur téléphone. Si quelque chose te gêne, dis-le-leur : ' +
        'ils peuvent tout arrêter. »',
      '«يستطيع والداك رؤية برنامجك ونجومك على هاتفهما. إذا أزعجك شيء فأخبرهما: يمكنهما إيقاف كل شيء.»',
    ),
  ],
];
const paragraphe = p =>
  Array.isArray(p) ? `<ul>${p.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${p}</p>`;

/* « mot » et la ponctuation double ne se coupent pas en fin de ligne. */
const insecables = html => html.replace(/« /g, `«${NB}`).replace(/ ([»:;?!])/g, `${NB}$1`);

export const lienConfidentialite = () =>
  `<button class="lnk" type="button" data-act="cf-ouvrir">${L('Confidentialité', 'الخصوصية')}</button>`;

/* Ouverte par son adresse sur un appareil neuf (#confidentialite), la fenêtre du choix revient quand celle-ci se ferme. */
export function ouvrirConfidentialite() {
  const auDepart = !st.ok && !ui.fa;
  openSheet(
    `<article class="cfd"><h2 id="sht" tabindex="-1" data-focus>${L('Vos données et celles de vos enfants', 'بياناتكم وبيانات أطفالكم')}</h2>
    <p class="small">${L('Version', 'النسخة')} <bdi>${VERSION_POLITIQUE}</bdi></p>
    ${insecables(
      parties()
        .map(([titre, ...p]) => `<h3 class="h3">${titre}</h3>${p.map(paragraphe).join('')}`)
        .join(''),
    )}</article>
    <button class="btn" data-act="close">${L('Fermer', 'إغلاق')}</button>`,
    {onClose: () => auDepart && onboard()},
  );
}
