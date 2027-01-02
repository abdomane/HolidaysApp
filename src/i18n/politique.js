/* Le texte de la politique de confidentialité, lu par l'application et par la page confidentialite.html (écrite à la
   construction, scripts/pages-legales.mjs) : un seul texte pour les deux. Le nom et l'adresse sont dans
   src/data/confidentialite.js ; le texte de travail, dans docs/securite/politique-confidentialite-projet.md. */
import {NB, esc} from '../core/texte.js';
import {CONTACT, RESPONSABLE, VERSION_POLITIQUE} from '../data/confidentialite.js';
import {L} from './langue.js';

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
    L('Les rapports techniques', 'التقارير التقنية'),
    L(
      'Si l’application a un problème, elle envoie un rapport technique, avec ou sans compte. Il contient la date, la ' +
        'version de l’application, l’écran, le type d’erreur et l’endroit du code. Il ne contient rien sur votre enfant ni ' +
        'sur vous, ni aucun numéro d’appareil. Il sert seulement à réparer l’application, et il est effacé après 30 jours.',
      'إذا حدثت مشكلة في التطبيق، فإنه يرسل تقريرًا تقنيًا، بحساب أو من دون حساب. يتضمن التاريخ، وإصدار التطبيق، والشاشة، ' +
        'ونوع الخطأ، ومكانه في الشيفرة. لا يتضمن أي شيء عن طفلكم ولا عنكم، ولا أي رقم للجهاز. يُستعمل فقط لإصلاح التطبيق، ' +
        'ويُحذف بعد 30 يومًا.',
    ),
    L(
      'L’envoi est activé au départ. Vous pouvez le refuser à tout moment, sur chaque appareil : case « Rapports ' +
        'techniques », dans « Réglages et sauvegarde » sur la tablette, ou dans « Tablettes et compte » sur votre ' +
        'téléphone. Supabase reçoit ces rapports et voit l’adresse IP de l’appareil, comme pour toute demande. Nous ne la ' +
        'gardons pas avec le rapport.',
      'الإرسال مفعّل في البداية. يمكنكم رفضه في أي وقت على كل جهاز: خانة «التقارير التقنية» في «الإعدادات والنسخ الاحتياطي» ' +
        'على اللوحة، أو في «اللوحات والحساب» على هاتفكم. تستلم Supabase هذه التقارير وترى عنوان IP للجهاز، كما في كل طلب. ' +
        'ولا نحتفظ به مع التقرير.',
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
        '<b>Pour votre enfant</b> : son prénom ou surnom, fille ou garçon, son thème, son programme, ce qu’il fait chaque ' +
          'jour, ses habitudes, ses sourates, ses étoiles, ses pièces, ses récompenses, ses malus et ses défis.',
        '<b>عن طفلكم</b>: الاسم أو اللقب، وبنت أو ولد، والمظهر المختار، والبرنامج، وما ينجزه كل يوم، والعادات، والسور، ' +
          'والنجوم، والعملات، والمكافآت، والخصومات، والتحديات.',
      ),
      L(
        '<b>Les textes que vous ou votre enfant écrivez</b> dans l’application, sauf « Mon objectif » et le mot du bonus : ' +
          'ils restent sur la tablette.',
        '<b>النصوص التي تكتبونها أنتم أو طفلكم</b> في التطبيق، ما عدا «هدفي» ورسالة النجمة الإضافية: فهما يبقيان على ' +
          'اللوحة.',
      ),
      L(
        '<b>Pour chaque tablette reliée</b> : la date de sa liaison et celle de son dernier envoi.',
        '<b>عن كل لوحة مرتبطة</b>: تاريخ ربطها وتاريخ آخر إرسال منها.',
      ),
      L(
        '<b>Si vous entrez dans un groupe</b> : le nom du groupe et celui que vous donnez à votre famille.',
        '<b>إذا دخلتم مجموعة</b>: اسم المجموعة والاسم الذي تعطونه لعائلتكم.',
      ),
      L(
        '<b>Prévu, seulement après votre accord</b> : les sourates « déjà connues » que vous cochez, et la récitation que ' +
          'votre enfant déclare (« J’ai récité »).',
        '<b>مخطَّط له، بعد موافقتكم فقط</b>: السور التي تحددونها على أنها محفوظة من قبل، والتسميع الذي يصرّح به طفلكم ' +
          '(«لقد سمّعتُ»).',
      ),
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
      'Aujourd’hui, ces données servent à vous montrer le programme de vos enfants à distance, à répondre à leurs ' +
        'demandes et à faire les défis. Deux autres usages sont prévus. Ils ne sont pas encore disponibles :',
      'تُستعمل هذه البيانات اليوم لعرض برنامج أطفالكم عن بُعد، وللرد على طلباتهم، وللتحديات. وهناك استعمالان آخران ' +
        'مخطَّط لهما، غير متاحين بعد:',
    ),
    [
      L(
        '<b>Retrouver votre enfant sur une nouvelle tablette</b>, à votre demande, si l’ancienne est perdue, cassée ou ' +
          'remplacée. Il repartira de la dernière copie en ligne.',
        '<b>استعادة بيانات طفلكم على لوحة جديدة</b>، بطلب منكم، إذا ضاعت اللوحة القديمة أو تعطّلت أو استُبدلت. وسينطلق من آخر ' +
          'نسخة محفوظة على الإنترنت.',
      ),
      L(
        '<b>Compter l’utilisation de l’application</b>, avec des totaux sans nom : d’abord les familles, les enfants ' +
          'reliés et les tablettes actives, plus tard les missions, les étoiles et les pièces. Ces totaux, gardés chaque ' +
          'semaine, ne contiennent ni nom ni numéro de famille. Ils ne servent pas à suivre une famille ou un enfant.',
        '<b>قياس استعمال التطبيق</b> من خلال مجاميع بلا أسماء: أولًا عدد العائلات والأطفال المرتبطين واللوحات النشطة، ' +
          'ولاحقًا عدد المهام والنجوم والعملات. تُحفظ هذه المجاميع كل أسبوع، ولا تتضمن أي اسم ولا رقم عائلة، ولا تُستعمل ' +
          'لمتابعة عائلة أو طفل بعينه.',
      ),
    ],
    L(
      'Elles ne servent à rien d’autre, et elles sont utilisées avec votre accord. Il n’y a ni publicité, ni vente de ' +
        'données, ni décision automatique sur votre enfant. Vous pouvez refuser : l’application marche alors sans suivi ' +
        'à distance.',
      'لا تُستعمل هذه البيانات لأي غرض آخر، ولا تُستعمل إلا بموافقتكم. لا توجد إعلانات، ولا بيع للبيانات، ولا قرارات ' +
        'آلية بشأن طفلكم. يمكنكم الرفض، فيعمل التطبيق من دون متابعة عن بُعد.',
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
        'La personne qui gère l’application, pour la réparer ou répondre à votre demande. Elle seule verra les totaux ' +
          'sans nom.',
        'الشخص الذي يدير التطبيق، لإصلاحه أو للرد على طلبكم. وهو وحده من سيطّلع على المجاميع بلا أسماء.',
      ),
      L(
        '<b>Supabase</b> : comptes et base de données, à Francfort (Allemagne). Le support et certaines données techniques ' +
          'peuvent être traités hors de l’Union européenne, notamment à Singapour et aux États-Unis, avec les clauses ' +
          'types de la Commission européenne.',
        '<b>Supabase</b>: الحسابات وقاعدة البيانات، في فرانكفورت (ألمانيا). قد يُعالَج الدعم الفني وبعض البيانات التقنية ' +
          'خارج الاتحاد الأوروبي، ولا سيما في سنغافورة والولايات المتحدة، وفق البنود النموذجية للمفوضية الأوروبية.',
      ),
      L(
        '<b>Resend</b> (États-Unis) : envoie les e-mails de l’application. Il reçoit votre adresse et le contenu de ces ' +
          'messages, et les garde 30 jours aux États-Unis, avec les clauses types de la Commission européenne. Ces ' +
          'e-mails ne contiennent aucune donnée d’enfant.',
        '<b>Resend</b> (الولايات المتحدة): يرسل رسائل التطبيق الإلكترونية. يتلقى بريدكم الإلكتروني ومحتوى هذه الرسائل، ' +
          'ويحتفظ بها 30 يومًا في الولايات المتحدة، وفق البنود النموذجية للمفوضية الأوروبية. لا تتضمن هذه الرسائل أي ' +
          'بيانات عن الأطفال.',
      ),
      L(
        '<b>Google (Gmail)</b> : reçoit vos messages quand vous nous écrivez.',
        '<b>Google (Gmail)</b>: يستقبل رسائلكم عندما تكتبون إلينا.',
      ),
      L(
        '<b>Cloudflare</b> : hébergement de l’application, adresse IP des visiteurs. ' +
          'Il transmet aussi à notre boîte Gmail les messages que vous nous écrivez.',
        '<b>Cloudflare</b>: استضافة التطبيق، وعنوان IP للزوار. وينقل أيضًا إلى صندوق بريدنا في Gmail الرسائل التي تكتبونها إلينا.',
      ),
      L(
        '<b>MyMemory</b> : seulement si vous touchez « Proposer une traduction ». Le texte saisi lui est envoyé et peut être ' +
          'conservé. N’y mettez pas de prénom.',
        '<b>MyMemory</b>: فقط إذا ضغطتم على «اقتراح ترجمة». يُرسَل إليها النص المكتوب وقد تحتفظ به. لا تكتبوا فيه اسم الطفل.',
      ),
    ],
    L(
      '<b>Si vous entrez dans un groupe</b> (plusieurs familles, parentes ou non, qui font des défis ensemble) : les autres familles ' +
        'acceptées voient le nom que vous donnez à votre famille et, pour les enfants que vous choisissez, le prénom ou ' +
        'surnom, fille ou garçon, le thème, le nombre de missions faites et prévues chaque jour, et les défis avec leurs ' +
        'prix et leurs résultats. Votre adresse e-mail est montrée à la personne qui a créé le code du groupe, le temps ' +
        'qu’elle réponde à votre demande. Pour un défi sur une seule mission (la mémorisation, par exemple), elles voient aussi ' +
        'ce qui est fait chaque jour (par exemple le nombre de versets). Elles ne voient ni les sourates, ni les étoiles, ni les récompenses, ni les malus. Vous pouvez ' +
        'le quitter à tout moment.',
      '<b>إذا دخلتم مجموعة</b> (عدة عائلات، من الأقارب أو غيرهم، تشارك في التحديات معًا): ترى العائلات الأخرى المقبولة ' +
        'الاسم الذي تعطونه لعائلتكم، وبالنسبة إلى الأطفال الذين تختارونهم: الاسم أو اللقب، وبنت أو ولد، والمظهر، وعدد ' +
        'المهام المنجزة والمطلوبة كل يوم، والتحديات مع جوائزها ونتائجها. ويظهر بريدكم الإلكتروني لمن أنشأ رمز المجموعة ' +
        'إلى أن يردّ على طلبكم. وفي تحدٍّ على مهمة ' +
        'واحدة (الحفظ مثلًا)، ترى أيضًا ما أُنجز كل يوم (مثل عدد الآيات). ولا ترى السور ولا النجوم ولا ' +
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
        'يمكن للوالد الآخر أيضًا أن يعترض عبر البريد الإلكتروني نفسه، حتى من دون حساب.',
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
const enHtml = liste =>
  insecables(
    liste.map(([titre, ...p]) => `<h3 class="h3">${titre}</h3>${p.map(paragraphe).join('')}`).join(''),
  );

export const titrePolitique = () => L('Vos données et celles de vos enfants', 'بياناتكم وبيانات أطفالكم');
export const textePolitique = () =>
  `<p class="small">${L('Version', 'النسخة')} <bdi>${VERSION_POLITIQUE}</bdi></p>${enHtml(parties())}`;

/* La page suppression-compte.html, demandée par Google Play : lisible sans l'application ni le compte. */
export const titreSuppression = () => L('Supprimer un compte Zahrati', 'حذف حساب في تطبيق زهرتي');
export const texteSuppression = () =>
  enHtml([
    [
      L('Dans l’application', 'داخل التطبيق'),
      [
        L(
          'Ouvrez zahrati.app, choisissez « Moi, le parent » et connectez-vous.',
          'افتحوا zahrati.app، واختاروا «لي أنا، ولي الأمر»، ثم سجّلوا الدخول.',
        ),
        L(
          'Touchez « Tablettes et compte », puis « Supprimer mon compte ».',
          'اضغطوا على «اللوحات والحساب»، ثم على «حذف حسابي».',
        ),
        L(
          'Confirmez avec votre mot de passe. La suppression est immédiate et définitive.',
          'أكّدوا بكلمة المرور. يتم الحذف فورًا، ولا يمكن التراجع عنه.',
        ),
      ],
    ],
    [
      L('Sans l’application', 'من دون التطبيق'),
      L(
        `Écrivez à ${contact()} depuis l’adresse de votre compte : « Supprimez mon compte Zahrati ». Réponse sous un mois.`,
        `اكتبوا إلى ${contact()} من بريد حسابكم: «احذفوا حسابي في زهرتي». نرد خلال شهر.`,
      ),
    ],
    [
      L('Ce qui est effacé', 'ما الذي يُحذف'),
      [
        L('Votre adresse e-mail et votre mot de passe.', 'بريدكم الإلكتروني وكلمة المرور.'),
        L(
          'Si vous êtes propriétaire de la famille, et le seul : toutes les données en ligne de vos enfants. L’autre parent ' +
            'perd aussi l’accès.',
          'إذا كنتم المالك الوحيد للعائلة: كل بيانات أطفالكم على الإنترنت، ويفقد الوالد الآخر حق الدخول أيضًا.',
        ),
      ],
    ],
    [
      L('Ce qui reste', 'ما الذي يبقى'),
      [
        L(
          'Si la famille a un autre propriétaire : les données des enfants restent en ligne pour lui.',
          'إذا كان للعائلة مالك آخر: تبقى بيانات الأطفال على الإنترنت من أجله.',
        ),
        L(
          'Les données de la tablette restent sur la tablette : effacez-les dans l’Espace parent.',
          'تبقى بيانات اللوحة على اللوحة: احذفوها من ركن الوالدين.',
        ),
        L(
          'Des traces techniques peuvent rester plus longtemps chez nos prestataires, pour la sécurité.',
          'قد تبقى بعض السجلات التقنية مدة أطول لدى مزوّدي الخدمة لأسباب أمنية.',
        ),
      ],
    ],
    [
      L('Effacer des données sans supprimer le compte', 'حذف البيانات من دون حذف الحساب'),
      L(
        'Ouvrez un enfant, puis « Supprimer ses données en ligne ». Vous pouvez aussi le demander par message.',
        'افتحوا صفحة الطفل، ثم «حذف بيانات الطفل من الإنترنت». يمكنكم أيضًا طلب ذلك برسالة.',
      ),
    ],
  ]);
