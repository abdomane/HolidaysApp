/* L'accord des parents, sur leur téléphone : le texte, la case à cocher, et la demande de retrait.
   Si le sens du texte change, changer aussi `VERSION_ACCORD` (`src/data/accord.js`). */
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {lienConfidentialite} from './confidentialite.js';
import {boutonSupprimer} from './mon-compte.js';
import {quand} from './parent-suivi.js';

/* Chaque point : [titre, texte]. */
const points = () => [
  [
    L('Ce qui est envoyé', 'ما يُرسَل'),
    L(
      'pour chaque enfant, le prénom ou surnom, fille ou garçon, le thème, le programme, ce qui est fait chaque jour, ' +
        'les habitudes, les sourates, les étoiles, les pièces, les récompenses, les malus, les défis, et les textes ' +
        `saisis dans l’application, sauf «${NB}Mon objectif${NB}» et le mot du bonus. Pour chaque tablette, la date de ` +
        'liaison et celle du dernier envoi.',
      'لكل طفل: الاسم أو اللقب، وبنت أو ولد، والمظهر، والبرنامج، وما أُنجز كل يوم، والعادات، والسور، والنجوم، ' +
        'والعملات، والمكافآت، والخصومات، والتحديات، والنصوص المكتوبة في التطبيق، ما عدا «هدفي» ورسالة النجمة ' +
        'الإضافية. ولكل لوحة: تاريخ ربطها وتاريخ آخر إرسال.',
    ),
  ],
  [
    L('À quoi ça sert', 'فيمَ تُستعمل'),
    L(
      'voir le programme de vos enfants à distance, répondre à leurs demandes et faire les défis.',
      'عرض برنامج أطفالكم عن بُعد، والرد على طلباتهم، والتحديات.',
    ),
  ],
  [
    L('Prévu, pas encore disponible', 'مخطَّط له، غير متاح بعد'),
    L(
      `retrouver un enfant sur une nouvelle tablette${NB}: la copie contiendra aussi ses sourates «${NB}déjà connues${NB}» et la ` +
        `récitation qu’il déclare («${NB}J’ai récité${NB}»). Et compter l’utilisation de l’application, avec des totaux sans nom.`,
      'استعادة بيانات طفل على لوحة جديدة: ستتضمن النسخة أيضًا السور المحفوظة من قبل، والتسميع الذي يصرّح به الطفل ' +
        '(«لقد سمّعتُ»). وكذلك قياس استعمال التطبيق من خلال مجاميع بلا أسماء.',
    ),
  ],
  [
    L('Un point sensible', 'نقطة حساسة'),
    L(
      'les sourates et le Juz Amma peuvent révéler les convictions religieuses de votre famille.',
      'قد تكشف السور وجزء عمّ عن المعتقدات الدينية لعائلتكم.',
    ),
  ],
  [
    L('Qui les voit', 'من يراها'),
    L(
      'les parents de votre famille. Si vous entrez dans un groupe, les autres familles, parentes ou non, voient seulement ' +
        'le nom que vous donnez à votre famille et, pour les enfants que vous choisissez, le prénom ou surnom, fille ou ' +
        'garçon, le thème, le nombre de missions faites et prévues chaque jour, et leurs défis avec les prix et les ' +
        'résultats. Pour un défi sur une seule mission, elles voient aussi ce qui est fait chaque jour (par exemple le ' +
        'nombre de versets). Votre adresse e-mail est montrée à la personne qui a créé le code du groupe, le temps ' +
        'qu’elle réponde à votre demande. La personne qui gère l’application peut accéder aux données pour la réparer.',
      'الوالدان في عائلتكم. وإذا دخلتم مجموعة، فلا ترى العائلات الأخرى، من الأقارب أو غيرهم، إلا الاسم الذي تعطونه ' +
        'لعائلتكم، ولكل طفل تختارونه: الاسم أو اللقب، وبنت أو ولد، والمظهر، وعدد المهام المنجزة والمطلوبة كل يوم، ' +
        'وتحدياته مع جوائزها ونتائجها. وفي تحدٍّ على مهمة واحدة، ترى أيضًا ما أُنجز كل يوم (مثل عدد الآيات). ويظهر ' +
        'بريدكم الإلكتروني لمن أنشأ رمز المجموعة إلى أن يردّ على طلبكم. ويمكن للشخص الذي يدير التطبيق الوصول إلى ' +
        'البيانات لإصلاحه.',
    ),
  ],
  [
    L('Où', 'أين'),
    L(
      'chez Supabase, à Francfort, dans l’Union européenne.',
      'لدى Supabase، في فرانكفورت، داخل الاتحاد الأوروبي.',
    ),
  ],
  [
    L('Combien de temps', 'المدة'),
    L(
      'tant que vous gardez cet accord. Une seule copie par enfant est gardée, la dernière.',
      'ما دامت موافقتكم قائمة. تُحفظ نسخة واحدة فقط لكل طفل، وهي الأخيرة.',
    ),
  ],
  [
    L('Votre choix', 'الخيار لكم'),
    L(
      'vous pouvez refuser. L’application marche alors comme avant et les données restent sur la tablette. ' +
        'Plus tard, le bouton « Demander le retrait » arrête l’envoi tout de suite, puis les données en ligne ' +
        'de vos enfants sont effacées.',
      'يمكنكم الرفض، فيعمل التطبيق كما كان وتبقى البيانات على اللوحة. ولاحقًا، يوقف زر «طلب سحب الموافقة» ' +
        'الإرسال فورًا، ثم تُحذف بيانات أطفالكم من الإنترنت.',
    ),
  ],
];

/* Pourquoi ce texte s'affiche encore, quand un accord a déjà existé. */
const AVIS = {
  nouveau: () =>
    L(
      `Ce texte a changé depuis votre accord${NB}: deux usages sont ajoutés, sous «${NB}Prévu${NB}», et la liste de ce qui ` +
        'est envoyé et visible est plus précise. Relisez-le avant de continuer. En attendant votre réponse, vos tablettes continuent comme avant et rien n’est perdu.',
      'تغيّر هذا النص منذ موافقتكم: أُضيف استعمالان، تجدونهما في «مخطَّط له»، وأصبحت قائمة ما يُرسَل وما يُرى أدق. ' +
        'أعيدوا قراءته قبل المتابعة. وفي انتظار ردّكم، تواصل لوحاتكم العمل كما كانت ولا يضيع أي شيء.',
    ),
  retrait: le =>
    L(
      `Votre demande de retrait est enregistrée (${le}). Plus rien n’est envoyé, et les données en ligne de vos ` +
        'enfants seront effacées. Si vous changez d’avis, donnez de nouveau votre accord.',
      `سُجّل طلب سحب موافقتكم (${le}). لم يعد يُرسَل أي شيء، وستُحذف بيانات أطفالكم من الإنترنت. ` +
        'إذا غيّرتم رأيكم، فأعطوا موافقتكم من جديد.',
    ),
};

/* etat : absent, nouveau ou retrait ; le : la date de l'accord ou de la demande de retrait. */
export function pageAccord(etat, le, moi) {
  const avis = AVIS[etat] ? `<p class="warn">${esc(AVIS[etat](le && quand(le)))}</p>` : '';
  const debut = L(
    'Pour vous montrer ici le programme de vos enfants, leur tablette envoie une copie de leurs données en ligne.',
    'لعرض برنامج أطفالكم هنا، ترسل لوحتهم نسخة من بياناتهم عبر الإنترنت.',
  );
  const accepte = L(
    'J’exerce l’autorité parentale sur ces enfants et j’accepte que ces données, y compris celles qui peuvent ' +
      'révéler des convictions religieuses, soient envoyées en ligne pour les usages décrits plus haut.',
    'أمارس السلطة الأبوية على هؤلاء الأطفال، وأوافق على إرسال هذه البيانات عبر الإنترنت للاستعمالات المذكورة أعلاه، ' +
      'بما فيها البيانات التي قد تكشف عن معتقدات دينية.',
  );
  const refus = etat === 'retrait' ? L('Se déconnecter', 'تسجيل الخروج') : L('Je refuse', 'أرفض');
  return `<section class="card sfo" id="c-accord"><h2>${L('Votre accord', 'موافقتكم')}</h2>${avis}
    <p class="lead">${debut}</p>
    <ul>${points()
      .map(([titre, texte]) => `<li><b>${titre}${L(`${NB}: `, ': ')}</b>${texte}</li>`)
      .join('')}</ul>
    <label class="chk"><input type="checkbox" id="fa-coche"><span>${accepte}</span></label>
    <button class="btn" data-act="fa-accord">${L('J’accepte', 'أوافق')}</button>
    <button class="btn2" data-act="${etat === 'retrait' ? 'fa-quit' : 'fa-refus'}">${refus}</button>
    <p class="sfpied">${lienConfidentialite()}${boutonSupprimer(moi)}</p></section>`;
}

/* Une fois l'accord donné : sa date, et le moyen de changer d'avis. */
export function carteAccord(le) {
  const donne = L(`Donné${NB}: `, 'تاريخ الموافقة: ') + quand(le);
  return `<section class="card sfd" id="c-votre-accord"><h2>${L('Votre accord', 'موافقتكم')}</h2>
    <p class="small">${esc(donne)}</p>
    <button class="btn2" data-act="fa-oubli">${L('Demander le retrait', 'طلب سحب الموافقة')}</button></section>`;
}

/* Ce que dit la confirmation avant d'enregistrer la demande. */
export const avantOubli = () => ({
  titre: L(`Demander le retrait${NB}?`, 'طلب سحب الموافقة؟'),
  texte: L(
    'L’envoi s’arrête tout de suite et toutes vos tablettes sont retirées. Les données en ligne de vos enfants ' +
      'seront ensuite effacées. Rien n’est effacé sur les tablettes.',
    'يتوقف الإرسال فورًا وتُزال كل لوحاتكم. ثم تُحذف بيانات أطفالكم من الإنترنت. لا يُحذف أي شيء من اللوحات.',
  ),
  bouton: L('Demander le retrait', 'طلب سحب الموافقة'),
  danger: true,
});
