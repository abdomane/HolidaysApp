/* Espace parent : plans de vacances de l'enfant affiché (liste, création). */
import {IDS, MAXP} from '../../data/programme.js';
import {add, today} from '../../core/dates.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLow} from '../../i18n/dates.js';
import {st} from '../../state/store.js';
import {tName} from '../../regles/taches.js';
import {etoilesDuPlan} from '../../core/etoiles.js';
import {plan} from '../../core/memorisation.js';
import {liste, statut, termine, vide} from '../../core/plans.js';

const ETAT = {
  cours: () => L('En cours', 'جارية'),
  venir: () => L('À venir', 'قادمة'),
  fini: () => L('Terminé', 'منتهية'),
};
const nomDuPlan = (v, i) => v.s.t.trim() || L(`Plan ${i + 1}`, `الخطة ${i + 1}`);

/* histoires : le réglage « histoires à lire par jour » du plan affiché, déjà mis en forme (vide si sans objet). */
export function plansCard(histoires = '') {
  const T = today(),
    l = liste(st),
    who = st.s.name.trim() || L('cet enfant', 'هذا الطفل');
  const rows = l
    .map((v, i) => {
      const aff = v.s.pid === st.s.pid,
        e = etoilesDuPlan(v, plan(v)),
        etat = statut(v.s, T);
      const actions = aff
        ? `<span class="plon">${L('Ouvert ici', 'مفتوحة هنا')}</span>`
        : `<button class="btn2" data-act="plan-show" data-id="${esc(v.s.pid)}">${etat === 'fini' ? L('Consulter', 'اطّلاع') : L('Modifier', 'تعديل')}</button>` +
          (vide(v)
            ? `<button class="lnk" data-act="plan-del" data-id="${esc(v.s.pid)}">${L('Retirer', 'إزالة')}</button>`
            : '');
      return `<li class="plrow ${etat}"><div><b>${esc(nomDuPlan(v, i))}</b><span class="small">${esc(dLow(v.s.start))} → ${esc(dLow(v.s.end))}</span><span class="small">${ETAT[etat]()} · ${N(e, 'st')}</span></div><div class="pla">${actions}</div></li>`;
    })
    .join('');
  const note = termine(st, T)
    ? `<p class="okm">${L('Ce plan est terminé : vous pouvez le relire, plus le modifier.', 'هذه الخطة منتهية: يمكنكم الاطلاع عليها دون تعديلها.')}</p>`
    : '';
  return `<div class="card wide" id="c-plans"><h2>${L('Plans de vacances', 'خطط العطلة')}</h2><p class="lead2">${L(
    `Chaque plan a ses dates et ses activités. Les étoiles, les récompenses et les badges de ${esc(who)} se cumulent d’un plan à l’autre.`,
    `لكل خطة تواريخها وأنشطتها. تتراكم النجوم والمكافآت والشارات من خطة إلى أخرى.`,
  )}</p>${note}<ul class="pllist">${rows}</ul>${reglagesDuPlan(
    nomDuPlan(
      st,
      l.findIndex(v => v.s.pid === st.s.pid),
    ),
    histoires,
  )}<button class="btn2 main" data-act="plan-new" ${l.length >= MAXP ? 'disabled' : ''}>${L('Créer un plan', 'إنشاء خطة')}</button></div>`;
}

/* Les réglages qui appartiennent au plan affiché : ses dates et le nombre d'histoires par jour. */
const reglagesDuPlan = (nom, histoires) =>
  `<h3 class="h3">${L('Plan ouvert', 'الخطة المفتوحة')}${NB}: ${esc(nom)}</h3>
    <p class="small">${L(
      'Les dates et les cartes ci-dessous (tâches, planning, sourates, récitation) concernent ce plan. Votre enfant continue de voir son plan du jour.',
      'التواريخ والبطاقات أدناه (المهام، البرنامج، السور، التسميع) تخص هذه الخطة. يواصل طفلكم رؤية خطة اليوم.',
    )}</p>
    <div class="two"><div><label class="lab" for="p-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="p-start" value="${st.s.start}"></div><div><label class="lab" for="p-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="p-end" value="${st.s.end}"></div></div>${histoires}`;

/* La fenêtre de création : on propose les dates qui suivent le dernier plan. */
export function planSheet() {
  const T = today(),
    fin = liste(st).reduce((a, v) => (v.s.end > a ? v.s.end : a), T),
    a = add(fin, fin === T && !liste(st).some(v => v.s.end >= T) ? 0 : 1),
    b = add(a, 13);
  const ids = [...new Set([...st.s.tasks, ...IDS, ...Object.keys(st.s.cust)])];
  return `<h2 id="sht">${L('Nouveau plan de vacances', 'خطة عطلة جديدة')}</h2>
    <label class="lab" for="pl-t">${L('Nom du plan (facultatif)', 'اسم الخطة (اختياري)')}</label><input class="in" id="pl-t" dir="auto" maxlength="40" autocomplete="off" placeholder="${L('Par exemple : Vacances de février', 'مثلًا: عطلة الشتاء')}">
    <div class="two"><div><label class="lab" for="pl-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="pl-start" value="${a}"></div><div><label class="lab" for="pl-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="pl-end" value="${b}"></div></div>
    <p class="lab">${L('Activités de ce plan', 'أنشطة هذه الخطة')}</p><div class="chips">${ids
      .map(
        id =>
          `<label class="chk"><input type="checkbox" name="pl-tk" value="${esc(id)}" ${st.s.tasks.includes(id) ? 'checked' : ''}>${esc(tName(id))}</label>`,
      )
      .join('')}</div>
    <p class="small">${L('La sourate, les sourates à réviser et les récompenses se règlent ensuite, comme pour tout plan.', 'تُضبط السورة والمراجعة بعد ذلك كما في أي خطة.')}</p>
    <button class="btn" data-act="plan-add">${L('Créer le plan', 'إنشاء الخطة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
}
