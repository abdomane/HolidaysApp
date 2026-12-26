/* Espace parent : plans de vacances de l'enfant affiché (liste, création). */
import {avisTraduction} from '../components/champs-nom.js';
import {IDS, MAXP} from '../../data/programme.js';
import {add, today} from '../../core/dates.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {st, store} from '../../state/store.js';
import {kidName} from '../../state/enfant.js';
import {AR} from '../../i18n/langue.js';
import {tName} from '../../regles/taches.js';
import {etoilesDuPlan} from '../../core/etoiles.js';
import {plan} from '../../core/memorisation.js';
import {liste, statut, termine, vide} from '../../core/plans.js';
import {listesEnLigne} from './listes-en-ligne.js';

const ETAT = {
  cours: () => L('En cours', 'جارية'),
  venir: () => L('À venir', 'قادمة'),
  fini: () => L('Terminé', 'منتهية'),
};
/* Le nom d'un plan dans la langue de l'écran, à défaut l'autre version, à défaut « Plan n » (ou sansNom). */
export const nomDuPlan = (v, i, sansNom = L(`Plan ${i + 1}`, `الخطة ${i + 1}`)) => {
  const t = (v.s.t || '').trim(),
    a = (v.s.ta || '').trim();
  return (AR() ? a || t : t || a) || sansNom;
};
const boutonRenommer = pid =>
  `<button class="lnk" data-act="plan-ren" data-id="${esc(pid)}">${L('Renommer', 'إعادة تسمية')}</button>`;

/* histoires : le réglage « histoires à lire par jour » du plan affiché, déjà mis en forme (vide si sans objet). */
export function plansCard(histoires = '', imprimer = '') {
  const T = today(),
    l = liste(st),
    who = st.s.name.trim() || L('cet enfant', 'هذا الطفل');
  const rows = l
    .map((v, i) => {
      const aff = v.s.pid === st.s.pid,
        e = etoilesDuPlan(v, plan(v)),
        etat = statut(v.s, T);
      const actions = aff
        ? `<span class="plon">${L('Ouvert ici', 'مفتوحة هنا')}</span>` + boutonRenommer(v.s.pid)
        : `<button class="btn2" data-act="plan-show" data-id="${esc(v.s.pid)}">${etat === 'fini' ? L('Consulter', 'اطّلاع') : L('Modifier', 'تعديل')}</button>` +
          boutonRenommer(v.s.pid) +
          (vide(v)
            ? `<button class="lnk" data-act="plan-del" data-id="${esc(v.s.pid)}">${L('Retirer', 'إزالة')}</button>`
            : '');
      return `<li class="plrow ${etat}"><div><b>${esc(nomDuPlan(v, i))}</b><span class="small">${esc(dLow(v.s.start))} → ${esc(dLow(v.s.end))}</span><span class="small">${ETAT[etat]()} · ${N(e, 'st')}</span></div><div class="pla">${actions}</div></li>`;
    })
    .join('');
  const note = termine(st, T)
    ? `<p class="okm">${L('Ce plan est terminé : vous pouvez le relire, plus le modifier.', 'هذه الخطة منتهية: يمكنكم الاطلاع عليها دون تعديلها.')}</p>`
    : '';
  return `${listesEnLigne()}<div class="card wide" id="c-plans"><h2>${L('Plans de vacances', 'خطط العطلة')}</h2><p class="lead2">${L(
    `Chaque plan a ses dates et ses activités. Les étoiles, les récompenses et les badges de ${esc(who)} se cumulent d’un plan à l’autre.`,
    `لكل خطة تواريخها وأنشطتها. تتراكم النجوم والمكافآت والشارات من خطة إلى أخرى.`,
  )}</p>${note}<ul class="pllist">${rows}</ul>${reglagesDuPlan(
    nomDuPlan(
      st,
      l.findIndex(v => v.s.pid === st.s.pid),
    ),
    histoires,
  )}<div class="plbts"><button class="btn2 main" data-act="plan-new" ${l.length >= MAXP ? 'disabled' : ''}>${L('Créer un plan', 'إنشاء خطة')}</button>${termine(st, T) ? '' : imprimer}</div></div>`;
}

/* Les réglages qui appartiennent au plan affiché : ses dates et le nombre d'histoires par jour. */
const reglagesDuPlan = (nom, histoires) =>
  `<h3 class="h3">${L('Plan ouvert', 'الخطة المفتوحة')}${NB}: ${esc(nom)}</h3>
    <p class="small">${L(
      'Les dates et les cartes ci-dessous (tâches, planning, sourates, récitation) concernent ce plan. Votre enfant continue de voir son plan du jour.',
      'التواريخ والبطاقات أدناه (المهام، البرنامج، السور، التسميع) تخص هذه الخطة. يواصل طفلكم رؤية خطة اليوم.',
    )}</p>
    <div class="two"><div><label class="lab" for="p-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="p-start" value="${st.s.start}"></div><div><label class="lab" for="p-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="p-end" value="${st.s.end}"></div></div>${histoires}`;

/* Les deux versions du nom d'un plan et le bouton de traduction. */
export const champsNomPlan = (idT, idA, t, a) =>
  `<label class="lab" for="${idT}">${L('Nom en français (facultatif)', 'الاسم بالفرنسية (اختياري)')}</label><input class="in" id="${idT}" dir="ltr" lang="fr" maxlength="40" autocomplete="off" value="${esc(t)}" placeholder="${L('Par exemple : Vacances de février', 'مثلًا: Vacances de février')}">
    <label class="lab" for="${idA}">${L('Nom en arabe (facultatif)', 'الاسم بالعربية (اختياري)')}</label><input class="in" id="${idA}" dir="rtl" lang="ar" maxlength="40" autocomplete="off" value="${esc(a)}" placeholder="${L('Par exemple : عطلة الشتاء', 'مثلًا: عطلة الشتاء')}">
    <button type="button" class="lnk" data-act="trad" data-w="pl" data-ft="#${idT}" data-fa="#${idA}">${L('Proposer une traduction', 'اقتراح ترجمة')}</button>${avisTraduction()}`;

/* La fenêtre pour renommer un plan, ouvert ou non, même terminé. */
export function renommerSheet(pid) {
  const v = liste(st).find(x => x.s.pid === pid);
  if (!v) return '';
  return `<h2 id="sht">${L('Renommer le plan', 'إعادة تسمية الخطة')}</h2>
    ${champsNomPlan('pl-ren-t', 'pl-ren-a', v.s.t, v.s.ta || '')}
    <p class="small">${L('Chacun voit le nom dans sa langue ; sans version dans sa langue, il voit l’autre.', 'يرى كل شخص الاسم بلغته، وإن لم يوجد بلغته يرى الآخر.')}</p>
    <button class="btn" data-act="plan-ren-ok" data-id="${esc(pid)}">${L('Enregistrer', 'حفظ')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
}

/* La fenêtre de création : on propose les dates qui suivent le dernier plan. */
export function planSheet() {
  const T = today(),
    fin = liste(st).reduce((a, v) => (v.s.end > a ? v.s.end : a), T),
    a = add(fin, fin === T && !liste(st).some(v => v.s.end >= T) ? 0 : 1),
    b = add(a, 13);
  const ids = [...new Set([...st.s.tasks, ...IDS, ...Object.keys(st.s.cust)])];
  const autres = store.kids.filter(k => k.ok && k !== st);
  const enfants = autres.length
    ? `<p class="lab">${L('Créer ce plan aussi pour', 'إنشاء هذه الخطة أيضًا لـ')}</p><div class="chips"><label class="chk"><input type="checkbox" name="pl-kid" value="${esc(st.id)}" checked disabled>${esc(kidName(st))}</label>${autres.map(k => `<label class="chk"><input type="checkbox" name="pl-kid" value="${esc(k.id)}">${esc(kidName(k))}</label>`).join('')}</div><p class="small">${L('Chaque enfant a son propre plan : ses réglages (sourate, révisions, activités libres) ne suivent pas ceux des autres. Une activité libre n’est créée que pour l’enfant qui l’a.', 'لكل طفل خطته الخاصة: لا تتبع إعداداته (السورة والمراجعة والأنشطة الحرة) إعدادات الآخرين. النشاط الحر لا يُنشأ إلا للطفل الذي يملكه.')}</p>`
    : '';
  return `<h2 id="sht">${L('Nouveau plan de vacances', 'خطة عطلة جديدة')}</h2>
    ${champsNomPlan('pl-t', 'pl-ta', '', '')}
    <div class="two"><div><label class="lab" for="pl-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="pl-start" value="${a}"></div><div><label class="lab" for="pl-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="pl-end" value="${b}"></div></div>
    <p class="lab">${L('Activités de ce plan', 'أنشطة هذه الخطة')}</p><div class="chips">${ids
      .map(
        id =>
          `<label class="chk"><input type="checkbox" name="pl-tk" value="${esc(id)}" ${st.s.tasks.includes(id) ? 'checked' : ''}>${esc(tName(id))}</label>`,
      )
      .join('')}</div>
    ${enfants}
    <p class="small">${L('La sourate, les sourates à réviser et les récompenses se règlent ensuite, comme pour tout plan.', 'تُضبط السورة والمراجعة بعد ذلك كما في أي خطة.')}</p>
    <button class="btn" data-act="plan-add">${L('Créer le plan', 'إنشاء الخطة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
}
