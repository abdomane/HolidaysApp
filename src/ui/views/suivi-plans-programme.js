/* Le téléphone du parent : les fenêtres du programme d'un plan (sourate à mémoriser, planning, révision). Comme celles
   de suivi-plans-reglages.js, elles changent un brouillon s ; vue : ce que la tablette a de ce plan, ou rien. */
import {JUZ} from '../../data/juz.js';
import {MAXV, TYPES} from '../../data/programme.js';
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {today} from '../../core/dates.js';
import {TT, plan} from '../../core/memorisation.js';
import {rng} from '../../core/outils.js';
import {basculerSourates, changerRevision, changerTypeJour} from '../../core/plan-modifs.js';
import {NB, esc, wj} from '../../core/texte.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {rName} from '../../regles/libelles.js';
import {TROP_DE_VERSETS, lireSourate} from '../components/sourate-a-memoriser.js';
import {$, $$} from '../dom.js';
import {geste, pasAPas} from './suivi-plans-gestes.js';

const options = choisie =>
  SFR.map(
    (f, i) =>
      `<option value="${i + 1}"${i + 1 === choisie ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`,
  ).join('');

/* ——— La sourate à mémoriser ——— */

function compteDesVersets({a, b, trop}, per) {
  if (trop) return TROP_DE_VERSETS();
  const total = b - a + 1,
    jours = Math.ceil(total / per);
  return L(
    `${N(total, 'v')} au programme, environ ${N(jours, 'd')} à ${N(per, 'v')} par jour.`,
    `${N(total, 'v')} في البرنامج، حوالي ${N(jours, 'd')} بمعدل ${N(per, 'v')} يوميًا.`,
  );
}
function sourate(s) {
  const {n, a, b} = s.mem;
  const verset = (id, titre, v) => `<div><label class="lab" for="${id}">${titre}</label>
    <input class="in" id="${id}" type="number" inputmode="numeric" min="1" max="${SCN[n - 1]}" value="${v}"></div>`;
  return `<label class="lab" for="ps-s">${L('Sourate', 'السورة')}</label>
    <select class="in" id="ps-s">${options(n)}</select>
    <div class="two">${verset('ps-a', L('Du verset', 'من الآية'), a)}${verset('ps-b', L('Au verset', 'إلى الآية'), b)}</div>
    <p class="note" id="ps-note" data-per="${s.per}">${compteDesVersets(s.mem, s.per)}</p>`;
}
export function noterSourate() {
  const note = $('#ps-note');
  if (note) note.textContent = compteDesVersets(lireSourate('ps'), Number(note.dataset.per));
}

/* ——— Le planning ——— */

const resultat = (r, recitee) =>
  ({
    recit: recitee ? L('Récitée', 'تمّ التسميع') : L('Récitation', 'تسميع'),
    learn:
      r.n === 1
        ? L(`v. ${r.from}`, `الآية ${r.from}`)
        : L(`v. ${r.from} à ${r.to}`, `الآيات ${r.from} إلى ${r.to}`),
    rev: L('Révision', 'مراجعة'),
    rest: L('Repos', 'راحة'),
    shift: L('Décalé', 'تأجيل'),
    missed: L('Rien noté', 'لا شيء'),
    zero: L('0 verset', '0 آية'),
  })[r.kind] || '';
function planning(s, vue) {
  const k = {d: {}, rec: null, old: [], ...vue, s},
    P = plan(k),
    T = today();
  const jour = r => {
    const choix = TYPES.map(
      ([t, f, a]) => `<button ${geste('type', r.d, t)} aria-pressed="${r.type === t}">${L(f, a)}</button>`,
    );
    const nom = esc(L('Type de journée, ', 'نوع اليوم، ') + dLow(r.d));
    const types = P.rec.includes(r.d)
      ? `<div class="segx">${L('Week-\u2060end de récitation', 'عطلة التسميع')}</div>`
      : `<div class="seg" role="group" aria-label="${nom}">${choix.join('')}</div>`;
    return `<div class="prow${r.d === T ? ' now' : ''}${r.d < T ? ' avant' : ''}"><b>${esc(dShort(r.d))}</b>${types}
      <span class="res${r.planned ? '' : ' past'}">${resultat(r, k.rec)}</span></div>`;
  };
  const tient =
    P.left > 0
      ? `<p class="warn">${L(
          `Il manque ${N(P.left, 'v')} avant le week-\u2060end de récitation${NB}: repassez un jour en Normal ou augmentez le rythme.`,
          `ينقص ${N(P.left, 'v')} قبل عطلة التسميع: يُرجى إعادة يوم إلى «عادي» أو زيادة الوتيرة.`,
        )}</p>`
      : `<p class="okm">${L(`Les ${TT(k)} versets tiennent avant le week-\u2060end de récitation.`, `كل الآيات (${TT(k)}) مبرمجة قبل عطلة التسميع.`)}</p>`;
  const aide = L(
    `<b>Centre</b>${NB}: jour de centre de loisirs, ${N(s.cdl, 'v')}. <b>Décalé</b>${NB}: pas de nouveaux versets, la suite glisse au lendemain. <b>Repos</b>${NB}: journée libre, aucune mission.`,
    `<b>مركز</b>: يوم مركز الترفيه، ${N(s.cdl, 'v')}. <b>تأجيل</b>: لا آيات جديدة، ينتقل الباقي إلى الغد. <b>راحة</b>: يوم حر، بلا مهام.`,
  );
  const rythme = (cle, titre, lo, hi) =>
    `<div class="kv"><span id="pg-${cle}">${titre}</span>${pasAPas(cle, s[cle], lo, hi, `pg-${cle}`)}</div>`;
  return `${rythme('per', L('Jour normal, versets par jour', 'يوم عادي، عدد الآيات يوميًا'), 1, 6)}
    ${rythme('cdl', L('Jour de centre de loisirs, versets', 'يوم مركز الترفيه، عدد الآيات'), 0, 6)}
    <p class="legend">${aide}</p>${tient}<div>${P.rows.map(jour).join('')}</div>`;
}

/* ——— Les sourates à réviser ——— */

/* Le nom écrit rejoint le brouillon ; un nom laissé tel quel continue de suivre les juz choisis. */
function nommer(s) {
  const v = $('#pr-t')?.value.trim().slice(0, 40);
  if (v === undefined || v === rName({s})) return;
  s.rev.t = v;
  s.rev.auto = false;
}
const reviser = (s, ns, oui) => {
  nommer(s);
  changerRevision(s, basculerSourates(s.rev.l, ns, oui));
};
function revision(s) {
  const {l} = s.rev;
  const juz = JUZ.map(
    ([k, f, a, lo, hi]) =>
      `<button class="chip" ${geste('juz', k)} aria-pressed="${rng(lo, hi).every(n => l.includes(n))}">${L(f, a)}</button>`,
  );
  const compte = l.length
    ? N(l.length, 's')
    : L(
        'Aucune sourate pour l’instant : choisissez-en au moins une.',
        'لا توجد سورة بعد: يُرجى اختيار سورة واحدة على الأقل.',
      );
  return `<label class="lab" for="pr-t">${L('Nom de la révision', 'اسم المراجعة')}</label>
    <input class="in" id="pr-t" dir="auto" maxlength="40" autocomplete="off" value="${esc(rName({s}))}">
    <p class="lab">${L('Ajouter ou retirer un juz entier', 'إضافة أو إزالة جزء كامل')}</p>
    <div class="chips">${juz.join('')}</div><p class="small"><b>${compte}</b></p>`;
}
/* La grille garde sa place et son défilement : seuls ses boutons sont remis à jour (marquer). */
const uneParUne =
  s => `<details class="pick"><summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary>
  <p class="lab">${L('Plusieurs sourates d’un coup (les petites sourates)', 'عدّة سور دفعة واحدة (السور القصيرة)')}</p>
  <div class="rgl"><label>${L('De', 'من')}<select class="in" id="pr-de">${options(112)}</select></label>
    <label>${L('à', 'إلى')}<select class="in" id="pr-a">${options(114)}</select></label>
    <button class="btn2 main" ${geste('plage', '', 1)}>${L('Ajouter la plage', 'إضافة المجموعة')}</button>
    <button class="btn2" ${geste('plage', '', -1)}>${L('Retirer la plage', 'إزالة المجموعة')}</button></div>
  <div class="pg2">${SFR.map((f, i) => {
    const oui = s.rev.l.includes(i + 1);
    return `<button class="sp${oui ? ' on' : ''}" ${geste('sourate', i + 1)} aria-pressed="${oui}"><b>${i + 1}</b>${esc(L(f, SAR[i]))}</button>`;
  }).join('')}</div></details>`;
function marquer(s) {
  for (const b of $$('.pg2 [data-q="sourate"]')) {
    const oui = s.rev.l.includes(Number(b.dataset.id));
    b.classList.toggle('on', oui);
    b.setAttribute('aria-pressed', oui);
  }
}

export const FENETRES_PROGRAMME = {
  sourate: {
    titre: () => L('Sourate à mémoriser', 'سورة الحفظ'),
    note: () => L(`${MAXV} versets au plus`, `${MAXV} آية كحد أقصى`),
    vif: sourate,
    finir(s) {
      const {trop, ...mem} = lireSourate('ps');
      if (trop) return {refus: 'versets'};
      s.mem = mem;
    },
  },
  planning: {
    titre: () => L('Planning des journées', 'برنامج الأيام'),
    note: s =>
      s.start < today()
        ? L('En rose, les jours passés : leurs étoiles sont gardées', 'بالوردي الأيام الماضية: نجومها محفوظة')
        : L('Le planning se recalcule tout seul.', 'يُعاد حساب البرنامج تلقائيًا.'),
    vif: planning,
  },
  revision: {
    titre: () => L('Sourates à réviser', 'سور المراجعة'),
    note: () => L('Un juz entier donne son nom à la révision.', 'الجزء الكامل يعطي اسمه للمراجعة.'),
    vif: revision,
    reste: uneParUne,
    marquer,
    finir: nommer,
  },
};
export const GESTES_PROGRAMME = {
  type: (s, d, t) => changerTypeJour(s, d, t),
  juz(s, cle) {
    const [, , , lo, hi] = JUZ.find(j => String(j[0]) === cle);
    reviser(s, rng(lo, hi));
  },
  sourate: (s, n) => reviser(s, [Number(n)]),
  plage(s, _, v) {
    const [a, b] = [Number($('#pr-de').value), Number($('#pr-a').value)].sort((x, y) => x - y);
    reviser(s, rng(a, b), v > 0);
  },
};
