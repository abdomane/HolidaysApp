/* Espace parent : malus, défis, famille. */
import {FB_RULES} from '../../data/regles-firebase.js';
import {add, span, today} from '../../core/dates.js';
import {L, isoler} from '../../i18n/langue.js';
import {champsNom} from '../components/champs-nom.js';
import {MAL0} from '../../data/malus-defaut.js';
import {N} from '../../i18n/nombres.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {st, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {
  dfTitle,
  famKid,
  famKids,
  malName,
  malusList,
  malusRetire,
  malusSum,
  mv,
} from '../../regles/famille.js';
import {COEFS_MALUS} from '../../data/programme.js';
import {SY} from '../../sync/firebase/client.js';
import {hm} from '../../sync/firebase/synchronisation.js';
import {OUVERT, suivi} from '../../sync/supabase/suivi.js';

const stpX = (act, label, val, lo, hi) =>
  `<div class="kv"><span>${label}</span><div class="stp"><button data-act="${act}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${val <= lo ? 'disabled' : ''}>−</button><output>${val}</output><button data-act="${act}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${val >= hi ? 'disabled' : ''}>+</button></div></div>`;
/* Le coefficient vaut pour toute la famille : il est à côté de la liste des malus. */
function choixDuCoefficient() {
  const noms = [
    L('Aucune (0)', 'لا شيء (0)'),
    L('La moitié (0,5)', 'النصف (0,5)'),
    L('Tout (1)', 'الكل (1)'),
  ];
  const coche = c => (c === store.mco.c ? 'checked' : '');
  const option = (c, i) =>
    `<label><input type="radio" name="mco" value="${c}" ${coche(c)}><span>${noms[i]}</span></label>`;
  const titre = L('Coefficient des malus : étoiles retirées', 'معامل الخصومات: النجوم المخصومة');
  return `<p class="lab" id="mco-l">${titre}</p>
    <div class="seg2 trois" id="mco" role="radiogroup" aria-labelledby="mco-l">${COEFS_MALUS.map(option).join('')}</div>
    <p class="small">${L(
      'Ce coefficient vaut pour tous vos enfants et s’applique à tous les malus enregistrés, anciens compris. Les malus restent notés. À 0, vos enfants ne les voient pas.',
      'هذا المعامل يخصّ كل أطفالكم، ويُطبَّق على كل الخصومات المسجَّلة، القديمة منها أيضًا. تبقى الخصومات مسجَّلة. وعند 0 لا يراها أطفالكم.',
    )}</p>`;
}
/* Sous l'historique : ce qui est noté, et ce qui est vraiment retiré. */
function totalDesMalus(g) {
  const tot = malusSum(g),
    retire = malusRetire(g),
    c = store.mco.c;
  if (c === 1) return L(`Total${NB}: −${N(tot, 'st')}`, `المجموع: −${N(tot, 'st')}`);
  if (!c)
    return L(
      `Total noté${NB}: ${N(tot, 'st')}. Aucune n’est retirée.`,
      `مجموع المسجَّل: ${N(tot, 'st')}. لا يُخصم منها شيء.`,
    );
  return L(
    `Total noté${NB}: ${N(tot, 'st')}. Retirées${NB}: ${N(retire, 'st')} (la moitié).`,
    `مجموع المسجَّل: ${N(tot, 'st')}. المخصوم منها: ${N(retire, 'st')} (النصف).`,
  );
}
export function malusCard() {
  const fk = famKids();
  if (!fk.some(f => f.gid === ui.mk)) ui.mk = st.gid;
  const g = ui.mk,
    sel = famKid(g),
    list = malusList(g),
    nm = esc(sel.n);
  const partout = L(
    'Cette liste est la même sur toutes les tablettes reliées et sur le téléphone des parents.',
    'هذه القائمة واحدة على كل اللوحات المرتبطة وعلى هاتف الوالدين.',
  );
  const commune = OUVERT && suivi.etat() ? `<p class="small">${partout}</p>` : '';
  return `<div class="card wide" id="c-malus"><h2>${L('Malus', 'الخصومات')}</h2>
    <p class="lead2">${L('Un malus peut retirer des étoiles, selon le coefficient ci-dessous, jamais des points de compétition. Une fois rattrapé (prière rattrapée, excuses…), il est divisé par deux.', 'قد يُنقص الخصم النجوم، حسب المعامل أدناه، ولا يؤثر أبدًا على نقاط المسابقات. إذا تم تداركه (قضاء الصلاة، الاعتذار…) يُقسَم على اثنين.')}</p>
    ${choixDuCoefficient()}
    ${fk.length > 1 ? `<div class="kidrow">${fk.map(f => `<button class="kch${f.gid === g ? ' on' : ''}" data-act="mk" data-g="${f.gid}" style="--km:${f.c}" aria-pressed="${f.gid === g}"><span class="av">${esc(f.i)}</span>${esc(f.n)}</button>`).join('')}</div>` : ''}
    <p class="lab">${L(`Donner un malus à ${nm}`, `إعطاء خصم إلى ${nm}`)}</p>
    <div class="mtl">${store.mty.map(m => `<button class="mtb" data-act="mal-add" data-id="${esc(m.id)}">${esc(malName(m))} <b>${isoler(`−${m.v}`)}</b></button>`).join('')}</div>
    <h3 class="h3">${L(`Historique de ${nm}`, `سجل ${nm}`)}</h3>
    ${list.length ? list.map(e => `<div class="mh"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé', '، تم تداركه') : ''}</small></span><b class="mv">${isoler(`−${mv(e)}`)}</b><button class="btn2" data-act="mal-r" data-g="${g}" data-id="${e.id}">${e.r ? L('Annuler le rattrapage', 'إلغاء التدارك') : L('Rattrapé', 'تم تداركه')}</button><button class="x" data-act="mal-del" data-g="${g}" data-id="${e.id}" aria-label="${L('Supprimer ce malus', 'حذف هذا الخصم')}">${ic('x')}</button></div>`).join('') + `<p class="small" style="margin-top:8px">${totalDesMalus(g)}</p>` : `<p class="small">${L('Aucun malus pour l’instant.', 'لا توجد خصومات حاليًا.')}</p>`}
    <details class="pick" id="mt-pick"${ui.mtOpen ? ' open' : ''}><summary>${L('Modifier la liste des malus', 'تعديل قائمة الخصومات')}</summary>${commune}<div class="prws">${store.mty.map(m => `<div class="prw">${champsNom('mt', m, MAL0, 50, `mtt-${esc(m.id)}`)}<div class="stp"><button data-act="mt-v" data-id="${esc(m.id)}" data-v="-1" aria-label="${L('Une étoile de moins', 'نجمة أقل')}" ${m.v <= 1 ? 'disabled' : ''}>−</button><output>${m.v}</output><button data-act="mt-v" data-id="${esc(m.id)}" data-v="1" aria-label="${L('Une étoile de plus', 'نجمة أكثر')}" ${m.v >= 20 ? 'disabled' : ''}>+</button></div><button class="x" data-act="mt-del" data-id="${esc(m.id)}" aria-label="${L('Retirer ce malus de la liste', 'إزالة هذا الخصم من القائمة')}" ${store.mty.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div><button class="btn2" data-act="mt-add">${L('Ajouter un type de malus', 'إضافة نوع خصم')}</button></details></div>`;
}
export function dfDraft() {
  const fk = famKids(),
    T = today();
  const D = (ui.df ||= {
    ty: 'c',
    t: '',
    d1: T,
    d2: st.s.end > T ? st.s.end : add(T, 13),
    k: [],
    seen: [],
    pr: '',
    b: 10,
    o: 0,
    oT: 0,
  });
  for (const f of fk)
    if (!D.seen.includes(f.gid)) {
      D.seen.push(f.gid);
      D.k.push(f.gid);
    }
  D.k = D.k.filter(g => fk.some(f => f.gid === g));
  if (!D.o) D.o = Math.max(2, Math.round(0.6 * Math.max(1, D.k.length) * span(D.d1, D.d2).length));
  return D;
}
export function defisCard() {
  const D = dfDraft(),
    fk = famKids(),
    dfs = Object.values(store.fam.defis)
      .filter(d => !d.x)
      .sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
  const row = df =>
    `<div class="dfrow"><span><b>${esc(dfTitle(df))}</b><small>${esc(`${df.ty === 'e' ? L('Défi d’équipe', 'تحدي الفريق') : L('Classement juste', 'ترتيب عادل')}, ${L(`du ${dShort(df.d1).toLowerCase()} au ${dShort(df.d2).toLowerCase()}`, `من ${dShort(df.d1)} إلى ${dShort(df.d2)}`)}`)}</small><small>${esc(df.k.map(g => famKid(g).n).join(L(', ', '، ')))}${L(' : ', ': ')}${df.fin ? L('terminé', 'انتهى') : L('en cours', 'جارٍ')}</small></span><span>${df.fin ? '' : `<button class="btn2" data-act="df-close" data-id="${df.id}">${L('Clôturer', 'إنهاء')}</button>`}<button class="x" data-act="df-del" data-id="${df.id}" aria-label="${L('Supprimer ce défi', 'حذف هذا التحدي')}">${ic('x')}</button></span></div>`;
  return `<div class="card wide" id="c-defis"><h2>${L('Compétitions et défis', 'المسابقات والتحديات')}</h2>
    <p class="lead2">${L('Classement juste : chaque enfant est jugé sur le pourcentage de son propre programme réalisé, un petit peut donc battre un grand. Défi d’équipe : les enfants additionnent leurs fleurs (journées complètes) pour atteindre un objectif commun.', 'الترتيب العادل: يُحسب كل طفل حسب نسبة ما أنجزه من برنامجه، فيمكن للصغير أن يتفوق على الكبير. تحدي الفريق: يجمع الأطفال زهراتهم (الأيام المكتملة) لبلوغ هدف مشترك.')}</p>
    ${dfs.map(row).join('')}
    <h3 class="h3">${L('Nouveau défi', 'تحدٍّ جديد')}</h3>
    <div class="seg2" role="radiogroup" aria-label="${L('Type de défi', 'نوع التحدي')}"><label><input type="radio" name="df-ty" value="c" ${D.ty === 'c' ? 'checked' : ''}><span>${L('Classement juste', 'ترتيب عادل')}</span></label><label><input type="radio" name="df-ty" value="e" ${D.ty === 'e' ? 'checked' : ''}><span>${L('Défi d’équipe', 'تحدي الفريق')}</span></label></div>
    <label class="lab" for="df-t">${L('Nom du défi', 'اسم التحدي')}</label><input class="in" id="df-t" dir="auto" maxlength="60" autocomplete="off" value="${esc(D.t)}" placeholder="${esc(dfTitle({ty: D.ty}))}">
    <div class="two"><div><label class="lab" for="df-d1">${L('Début', 'البداية')}</label><input class="in" type="date" id="df-d1" value="${D.d1}"></div><div><label class="lab" for="df-d2">${L('Fin', 'النهاية')}</label><input class="in" type="date" id="df-d2" value="${D.d2}"></div></div>
    <p class="lab" id="df-kl">${L('Enfants qui participent', 'الأطفال المشاركون')}</p><div class="chk2" role="group" aria-labelledby="df-kl">${fk.map(f => `<label style="--km:${f.c}"><input type="checkbox" name="df-k" value="${f.gid}" ${D.k.includes(f.gid) ? 'checked' : ''}><span><span class="av">${esc(f.i)}</span>${esc(f.n)}</span></label>`).join('')}</div>
    ${store.sync ? '' : `<p class="small" style="margin-top:8px">${L('Les enfants qui ont leur propre tablette apparaîtront ici une fois les tablettes reliées (carte Famille connectée).', 'سيظهر هنا الأطفال الذين لديهم لوحاتهم الخاصة بعد ربط اللوحات (بطاقة العائلة المتصلة).')}</p>`}
    ${D.ty === 'e' ? stpX('df-o', L('Objectif : fleurs à réunir ensemble', 'الهدف: عدد الزهرات المطلوب معًا'), D.o, 1, 999) : ''}
    ${stpX('df-b', D.ty === 'e' ? L('Étoiles bonus pour chacun si le défi est réussi', 'نجوم إضافية لكل واحد إذا نجح التحدي') : L('Étoiles bonus pour le gagnant', 'نجوم إضافية للفائز'), D.b, 0, 100)}
    <label class="lab" for="df-pr">${L('Récompense (facultatif)', 'المكافأة (اختياري)')}</label><input class="in" id="df-pr" dir="auto" maxlength="80" autocomplete="off" value="${esc(D.pr)}" placeholder="${L('Par exemple : choisir la sortie du week-end', 'مثلًا: اختيار نزهة عطلة نهاية الأسبوع')}">
    <button class="btn2 main" data-act="df-add" style="margin-top:14px">${L('Lancer le défi', 'إطلاق التحدي')}</button></div>`;
}
export function famCard() {
  const S = store.sync,
    fk = famKids(),
    lg = new Set(store.kids.map(k => k.gid)),
    h2 = `<h2>${L('Famille connectée', 'العائلة المتصلة')}</h2>`;
  if (!S)
    return `<div class="card wide" id="c-fam">${h2}
    <p class="lead2">${L('Pour un défi entre enfants qui ont chacun leur tablette, reliez les tablettes à une base en ligne gratuite (Firebase, de Google), que vous créez une seule fois. Seuls les prénoms, les scores du jour, les défis, les malus et leur coefficient y sont envoyés.', 'لتحدٍّ بين أطفال لكل منهم لوحته، تُربط اللوحات بقاعدة مجانية على الإنترنت (Firebase من Google) تُنشأ مرة واحدة. لا يُرسَل إليها إلا الأسماء ونتائج الأيام والتحديات والخصومات ومعاملها.')}</p>
    <details class="pick"><summary>${L('Créer la base Firebase (10 minutes, sur un ordinateur)', 'إنشاء قاعدة Firebase (10 دقائق، على حاسوب)')}</summary>
      ${L('<ol class="steps"><li>Sur un ordinateur, ouvrez console.firebase.google.com et connectez-vous avec votre compte Google.</li><li>« Créer un projet », nommez-le (par exemple mes-vacances). Google Analytics n’est pas nécessaire.</li><li>Dans le menu : Créer, Realtime Database, Créer une base de données. Emplacement : Belgique (europe-west1), puis « Démarrer en mode verrouillé ».</li><li>Onglet Règles : remplacez tout le texte par celui ci-dessous, puis Publier.</li><li>Onglet Données : copiez l’adresse affichée en haut (elle finit par firebasedatabase.app) et collez-la ci-dessous.</li></ol>', '<ol class="steps"><li>على حاسوب، افتح console.firebase.google.com وسجّل الدخول بحساب Google.</li><li>«إنشاء مشروع» وسمّه (مثلًا mes-vacances). لا حاجة إلى Google Analytics.</li><li>من القائمة: Build ثم Realtime Database ثم إنشاء قاعدة بيانات. الموقع: بلجيكا (europe-west1)، ثم «البدء في الوضع المقفل».</li><li>في تبويب القواعد (Rules): استبدل النص كله بالنص أدناه، ثم انشر (Publish).</li><li>في تبويب البيانات (Data): انسخ العنوان الظاهر في الأعلى (ينتهي بـ firebasedatabase.app) والصقه أدناه.</li></ol>')}
      <textarea class="in ta code" rows="9" readonly aria-label="${L('Règles Firebase', 'قواعد Firebase')}">${esc(FB_RULES)}</textarea><button class="btn2" data-act="fb-rules">${L('Copier les règles', 'نسخ القواعد')}</button></details>
    <label class="lab" for="fb-url">${L('Adresse de la base', 'عنوان القاعدة')}</label><input class="in code" id="fb-url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…firebasedatabase.app" value="${esc(ui.fbUrl || '')}">
    <button class="btn2 main" data-act="fam-create">${L('Créer la famille', 'إنشاء العائلة')}</button>
    <h3 class="h3">${L('Rejoindre une famille', 'الانضمام إلى عائلة')}</h3>
    <p class="small">${L('Sur une tablette déjà reliée : Espace parent, Famille connectée, Inviter une tablette. Scannez le QR code avec cette tablette, ou collez ici le lien d’invitation.', 'على لوحة متصلة: ركن الوالدين، العائلة المتصلة، دعوة لوحة. امسح رمز QR بهذه اللوحة، أو الصق رابط الدعوة هنا.')}</p>
    <div class="row"><input class="in code" id="fb-join" autocomplete="off" spellcheck="false" placeholder="${L('Lien d’invitation', 'رابط الدعوة')}" value="${esc(ui.fbJoin || '')}"><button class="addb" data-act="fam-join">${L('Rejoindre', 'انضمام')}</button></div></div>`;
  return `<div class="card wide" id="c-fam">${h2}
    ${SY.ok === false ? `<p class="warn">${L('Pas de connexion pour l’instant : les scores partiront dès le retour d’Internet.', 'لا يوجد اتصال حاليًا: ستُرسَل النتائج عند عودة الإنترنت.')}</p>` : `<p class="okm">${S.last ? L(`Tablette reliée. Dernière mise à jour à ${hm(S.last)}.`, `اللوحة متصلة. آخر تحديث: ${hm(S.last)}.`) : L('Tablette reliée.', 'اللوحة متصلة.')}</p>`}
    <p class="lab">${L('Enfants de la famille', 'أطفال العائلة')}</p><div class="kidrow">${fk.map(f => `<span class="kch" style="--km:${f.c}"><span class="av">${esc(f.i)}</span>${esc(f.n)}${lg.has(f.gid) ? `<small>${L('sur cette tablette', 'على هذه اللوحة')}</small>` : `<button class="x" data-act="fam-kick" data-id="${f.gid}" aria-label="${esc(L(`Retirer ${f.n} de la famille`, `إزالة ${f.n} من العائلة`))}">${ic('x')}</button>`}</span>`).join('')}</div>
    <p class="small">${L('Le lien d’invitation donne accès aux données de la famille : ne l’envoyez qu’à vos propres appareils.', 'رابط الدعوة يتيح الوصول إلى بيانات العائلة: لا ترسله إلا إلى أجهزتك.')}</p>
    <button class="btn2 main" data-act="fam-inv">${L('Inviter une tablette', 'دعوة لوحة')}</button><button class="btn2" data-act="fam-sync">${L('Synchroniser maintenant', 'مزامنة الآن')}</button><button class="btn2 danger" data-act="fam-quit">${L('Déconnecter cette tablette', 'فصل هذه اللوحة')}</button></div>`;
}
