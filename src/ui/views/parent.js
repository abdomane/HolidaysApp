/* Espace parent. */
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {JUZ} from '../../data/juz.js';
import {CCOL} from '../../data/themes.js';
import {ICN} from '../../data/icones.js';
import {IDEAS, IDS, MAXV, MAX_RW, TYPES} from '../../data/programme.js';
import {iso, today} from '../../core/dates.js';
import {AR, G, L} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {$, $$} from '../dom.js';
import {rng} from '../../core/outils.js';
import {st, store} from '../../state/store.js';
import {int} from '../../state/schema.js';
import {NB, esc, wj} from '../../core/texte.js';
import {piecesParMission} from '../../core/missions.js';
import {champsNom} from '../components/champs-nom.js';
import {ICONE_DE_DEPART, RW0} from '../../data/recompenses-defaut.js';
import {boutonLangue} from '../components/drapeaux.js';
import {ill} from '../components/illustrations.js';
import {enL, freeCol, rwName, tColor, tIcon, tName, tSub} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {has, initial, kidColor, kidName} from '../../state/enfant.js';
import {dfTitle, malName, malusList, malusSum, mv, pctTxt, ranked} from '../../regles/famille.js';
import {mWhat, rName, xLabel} from '../../regles/libelles.js';
import {TT, juzCount, plan, totals, xDays} from '../../core/memorisation.js';
import {stars} from '../../regles/etoiles.js';
import {isApp, isFramed} from '../plateforme.js';
import {backupExtras} from '../restauration.js';
import {defisCard, famCard, malusCard} from './parent-famille.js';
import {envoieEnLigne, suiviCard} from './parent-suivi.js';
import {listesEnLigne} from './listes-en-ligne.js';
import {boutonFiche} from './fiche.js';
import {plansCard} from './parent-plans.js';
import {carteDecor} from '../periode.js';
import {catalogueBonnesActions, catalogueHabitudes, demandesPieces} from './pieces.js';
import {liste, termine} from '../../core/plans.js';

function bilan(P) {
  const cnt = juzCount(st),
    stories = [],
    pages = [],
    eng = [],
    list = st.s.rev.l;
  for (const d of Object.keys(st.d).sort()) {
    const x = st.d[d];
    if (!x) continue;
    (x.l || []).forEach((l, i) => stories.push([d, (l && l.t) || L(`Histoire ${i + 1}`, `قصة ${i + 1}`)]));
    if (x.e && x.e.p) pages.push([d, `${N(Number(x.e.p), 'p')}${x.e.b ? ` (${x.e.b})` : ''}`]);
    if (((x.a && x.a.k) || []).length || ((x.a && x.a.n) || '').trim())
      eng.push([
        d,
        [
          (x.a.k || []).map(enL).filter(Boolean).join(L(', ', '، ')),
          x.a.m ? L(`${x.a.m} min`, N(Number(x.a.m), 'mn')) : '',
          (x.a.n || '').trim(),
        ]
          .filter(Boolean)
          .join(' ; '),
      ]);
  }
  const revised = Object.keys(cnt)
    .map(Number)
    .sort((a, b) => b - a);
  return {cnt, t: totals(st, P), revised, todo: list.filter(n => !cnt[n]), stories, pages, eng};
}
export function dayLine(d) {
  const x = st.d[d];
  if (!x) return '';
  const p = [],
    sep = L(', ', '، ');
  if (x.h && x.h.n) p.push(L(`mémorisation +${x.h.n} v.`, `حفظ +${N(Number(x.h.n), 'v')}`));
  if (x.h && x.h.r) p.push(L('révision de la sourate', 'مراجعة السورة'));
  if ((x.j || []).length)
    p.push(
      L('Révision : ', 'مراجعة: ') +
        x.j
          .filter(n => SCN[n - 1])
          .map(n => (AR() ? SAR[n - 1] : SFR[n - 1]))
          .join(sep),
    );
  if ((x.l || []).length)
    p.push(
      L('Histoires : ', 'قصص: ') +
        x.l.map((l, i) => (l && l.t) || L(`histoire ${i + 1}`, `قصة ${i + 1}`)).join(sep),
    );
  if (x.e && x.e.p)
    p.push(L(`Écriture ${x.e.p} p.`, `كتابة ${N(Number(x.e.p), 'p')}`) + (x.e.b ? ' (' + x.e.b + ')' : ''));
  if (((x.a && x.a.k) || []).length || ((x.a && x.a.n) || '').trim())
    p.push(
      L('Anglais : ', 'الإنجليزية: ') +
        [
          (x.a.k || []).map(enL).filter(Boolean).join(sep),
          x.a.m ? L(x.a.m + ' min', N(Number(x.a.m), 'mn')) : '',
          (x.a.n || '').trim(),
        ]
          .filter(Boolean)
          .join(sep),
    );
  if (x.x)
    for (const [id, v] of Object.entries(x.x))
      if (v && v.k && st.s.cust[id]) p.push(tName(id) + (v.n ? ` (${v.n})` : ''));
  return p.join(L(' ; ', '؛ '));
}
export function bilanText() {
  const P = plan(st),
    b = bilan(P),
    s = st.s,
    nm = s.name.trim(),
    S = stars(st, P),
    out = [],
    m = s.mem;
  out.push(
    L(
      `Bilan des vacances${nm ? ' de ' + nm : ''} (${dShort(s.start)} au ${dShort(s.end)})`,
      `حصيلة عطلة${nm ? ' ' + nm : ''} (${dShort(s.start)} إلى ${dShort(s.end)})`,
    ),
  );
  if (has('h'))
    out.push(
      L(
        `Sourate ${SFR[m.n - 1]} (versets ${m.a} à ${m.b}) : ${b.t.learned} versets appris sur ${TT(st)}${st.rec ? ', récitée ' + dLow(st.rec.d) : ''}`,
        `سورة ${SAR[m.n - 1]} (الآيات ${m.a} إلى ${m.b}): ${b.t.learned} من ${TT(st)} محفوظة${st.rec ? '، سُمّعت يوم ' + dLow(st.rec.d) : ''}`,
      ),
    );
  st.old.forEach(r =>
    out.push(
      L(
        `Déjà récitée : sourate ${SFR[r.n - 1]} (versets ${r.a} à ${r.b}), ${dLow(r.d)}`,
        `سُمّعت سابقًا: سورة ${SAR[r.n - 1]} (الآيات ${r.a} إلى ${r.b})، ${dLow(r.d)}`,
      ),
    ),
  );
  if (has('j'))
    out.push(
      L(
        `${rName()} : ${b.t.juz} sourates révisées sur ${s.rev.l.length}`,
        `${rName()}: ${b.t.juz} من ${s.rev.l.length} سورة تمت مراجعتها`,
      ),
    );
  if (has('l'))
    out.push(L(`Histoires en arabe (Asafeer) : ${b.t.stories}`, `قصص بالعربية (أصافير): ${b.t.stories}`));
  if (has('e')) out.push(L(`Écriture : ${b.t.pages} pages`, `الكتابة: ${N(b.t.pages, 'p')}`));
  if (has('a'))
    out.push(
      L(
        `Anglais (Preply) : ${b.t.enDays} jours${b.t.enMin ? ', ' + b.t.enMin + ' min' : ''}`,
        `الإنجليزية (Preply): ${N(b.t.enDays, 'd')}${b.t.enMin ? '، ' + N(b.t.enMin, 'mn') : ''}`,
      ),
    );
  s.tasks
    .filter(id => !IDS.includes(id))
    .forEach(id =>
      out.push(L(`${tName(id)} : ${N(xDays(st, id), 'd')}`, `${tName(id)}: ${N(xDays(st, id), 'd')}`)),
    );
  out.push(
    L(`Journées complètes : ${b.t.full}`, `أيام مكتملة: ${b.t.full}`),
    L(`Étoiles gagnées : ${S.earned}`, `نجوم مكتسبة: ${S.earned}`),
  );
  if (st.rw.got.length)
    out.push(
      L('Récompenses obtenues : ', 'مكافآت تم الحصول عليها: ') + st.rw.got.map(rwName).join(L(', ', '، ')),
    );
  const ML = malusList(st.gid);
  if (ML.length)
    out.push(
      L(
        `Malus : ${ML.length}, soit −${malusSum(st.gid)} étoiles`,
        `الخصومات: ${ML.length}، أي −${N(malusSum(st.gid), 'st')}`,
      ),
    );
  for (const df of Object.values(store.fam.defis))
    if (!df.x && df.fin && df.k.includes(st.gid)) {
      if (df.ty === 'c') {
        const S = ranked(df.fin.cl.map(([g, pct, f]) => ({g, pct, f}))),
          me = S.find(x => x.g === st.gid);
        if (me)
          out.push(
            L(
              `${dfTitle(df)} : ${me.r === 1 ? G('1re', '1er') : me.r + 'e'} sur ${S.length} (${pctTxt(me.pct)})`,
              `${dfTitle(df)}: المركز ${me.r} من ${S.length} (${pctTxt(me.pct)})`,
            ),
          );
      } else
        out.push(
          L(
            `${dfTitle(df)} : ${df.fin.ok ? 'défi réussi' : 'défi non réussi'}`,
            `${dfTitle(df)}: ${df.fin.ok ? 'نجح التحدي' : 'لم ينجح التحدي'}`,
          ),
        );
    }
  out.push('', L('Détail par jour', 'التفاصيل حسب اليوم'));
  for (const d of Object.keys(st.d).sort()) {
    const line = dayLine(d);
    if (line) out.push(`${dShort(d)}${L(' : ', ': ')}${line}`);
  }
  return out.join('\n');
}
function revSummary() {
  const Ls = st.s.rev.l;
  if (!Ls.length)
    return L(
      'Aucune sourate pour l’instant : choisissez-en au moins une.',
      'لا توجد سورة بعد: يُرجى اختيار سورة واحدة على الأقل.',
    );
  const lo = Ls[Ls.length - 1],
    hi = Ls[0],
    de = s => (/^[AÂÀEÉÈÊIÎOÔUÛY]/i.test(s) ? 'd’' : 'de ') + s;
  if (Ls.length === 1) return L(`1 sourate${NB}: ${wj(SFR[lo - 1])}.`, `سورة واحدة: ${SAR[lo - 1]}.`);
  return L(
    `${Ls.length} sourates dans la liste, ${de(wj(SFR[lo - 1]))} (${lo}) à ${wj(SFR[hi - 1])} (${hi}).`,
    `${N(Ls.length, 's')} في القائمة، من سورة ${SAR[lo - 1]} (${lo}) إلى سورة ${SAR[hi - 1]} (${hi}).`,
  );
}
export function memNote() {
  const sel = $('#m-s'),
    n = $('#m-note');
  if (!sel || !n) return;
  const sn = int(sel.value, 1, 114, 59),
    c = SCN[sn - 1],
    a = int(($('#m-a') || {}).value, 1, c, 1),
    b = int(($('#m-b') || {}).value, 1, c, c),
    T = Math.abs(b - a) + 1,
    dd = Math.ceil(T / st.s.per);
  n.textContent =
    T > MAXV
      ? L(`${MAXV} versets au plus par programme.`, `${MAXV} آية كحد أقصى لكل برنامج.`)
      : L(
          `${N(T, 'v')} au programme, environ ${N(dd, 'd')} à ${N(st.s.per, 'v')} par jour.`,
          `${N(T, 'v')} في البرنامج، حوالي ${N(dd, 'd')} بمعدل ${N(st.s.per, 'v')} يوميًا.`,
        );
}
const texteSauvegarde = () =>
  envoieEnLigne()
    ? L(
        'Cette tablette envoie en ligne la copie des enfants suivis à distance, pour leurs parents. Copiez quand même la sauvegarde de temps en temps.',
        'ترسل هذه اللوحة عبر الإنترنت نسخة من بيانات الأطفال المتابَعين عن بُعد إلى والديهم. ومع ذلك يُنصح بحفظ نسخة احتياطية من حين لآخر.',
      )
    : L(
        `Les données de tous les enfants restent sur cet appareil${NB}: rien n’est envoyé sur Internet. Copiez la sauvegarde de temps en temps.`,
        'تبقى بيانات كل الأطفال على هذا الجهاز: لا يُرسَل أي شيء عبر الإنترنت. يُنصح بحفظ نسخة احتياطية من حين لآخر.',
      );
/* Les rubriques de l'espace parent : une seule est affichée à la fois. */
const RUBRIQUES = [
  {id: 'enfants', ic: 'home', t: () => L('Enfants et famille', 'الأطفال والعائلة')},
  {id: 'plans', ic: 'cal', t: () => L('Plans et programme', 'الخطط والبرنامج')},
  {id: 'recompenses', ic: 'gift', t: () => L('Récompenses', 'المكافآت')},
  {id: 'defis', ic: 'trophy', t: () => L('Malus et défis', 'الخصومات والتحديات')},
  {id: 'bilan', ic: 'book', t: () => L('Bilan', 'الحصيلة')},
  {id: 'reglages', ic: 'lock', t: () => L('Réglages et sauvegarde', 'الإعدادات والنسخ الاحتياطي')},
];
const large = () => matchMedia('(min-width: 900px)').matches;
/* Menu vertical : sur grand écran il reste à côté du contenu, sur petit écran il fait office de page d'accueil. */
function rubriques(rub) {
  const attente = st.rw.req.length + st.ba.req.length + st.ba.creq.length;
  $('#pnav').innerHTML = RUBRIQUES.map(r => {
    const n = r.id === 'recompenses' ? attente : 0;
    return `<button data-act="prub" data-v="${r.id}"${r.id === rub ? ' aria-current="page"' : ''}>${ic(r.ic)}<span>${r.t()}</span>${n ? `<b class="cnt" aria-label="${L(`${n} en attente`, `${n} قيد الانتظار`)}">${n}</b>` : ''}</button>`;
  }).join('');
  $('#v-parent').classList.toggle('pmenu', !rub);
  const cur = RUBRIQUES.find(r => r.id === rub);
  $('#prtitle').textContent = cur ? cur.t() : '';
  $('#pback').innerHTML = `${ic('left')}<span>${L('Toutes les rubriques', 'كل الأقسام')}</span>`;
}

export function renderParent(P) {
  if (!ui.pr && large()) ui.pr = RUBRIQUES[0].id;
  const s = st.s,
    T = today(),
    S = stars(st, P),
    B = bilan(P),
    t = B.t,
    nm = s.name.trim(),
    who = nm ? esc(nm) : L('votre enfant', 'طفلك'),
    m = s.mem,
    mc = SCN[m.n - 1],
    inL = new Set(s.rev.l);
  const ip = liste(st).findIndex(v => v.s.pid === st.s.pid),
    nomFr = s.t.trim() || (s.ta || '').trim(),
    nomAr = (s.ta || '').trim() || s.t.trim(),
    nomPlan = nomFr ? `plan « ${nomFr} »` : `plan ${ip + 1}`,
    nomPlanAr = nomAr ? `الخطة «${nomAr}»` : `الخطة ${ip + 1}`;
  $('#p-sub').textContent =
    st.pl.length > 0
      ? L(
          `Réglages et bilan de ${nm || 'cet enfant'}, ${nomPlan}.`,
          `إعدادات وحصيلة ${nm || 'هذا الطفل'}، ${nomPlanAr}.`,
        )
      : store.kids.length > 1
        ? L(`Réglages et bilan de ${nm || 'cet enfant'}.`, `إعدادات وحصيلة ${nm || 'هذا الطفل'}.`)
        : L(
            'Enfants, tâches, sourates, planning, récompenses et bilan.',
            'الأطفال، المهام، السور، البرنامج، المكافآت والحصيلة.',
          );
  boutonLangue($('#plg'));
  const stp = (k, lab, lo, hi) =>
    `<div class="kv"><span>${lab}</span><div class="stp"><button data-act="st" data-k="${k}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${s[k] <= lo ? 'disabled' : ''}>−</button><output>${s[k]}</output><button data-act="st" data-k="${k}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${s[k] >= hi ? 'disabled' : ''}>+</button></div></div>`;
  const prow = P.all
    .map(d => {
      const r = P.by[d],
        rc = P.rec.includes(d),
        ty = s.types[d] || 'n';
      const res = rc
        ? st.rec
          ? L('Récitée', 'تمّ التسميع')
          : L('Récitation', 'تسميع')
        : r.kind === 'learn'
          ? r.n === 1
            ? L(`v. ${r.from}`, `الآية ${r.from}`)
            : L(`v. ${r.from} à ${r.to}`, `الآيات ${r.from} إلى ${r.to}`)
          : {
              rev: L('Révision', 'مراجعة'),
              rest: L('Repos', 'راحة'),
              shift: L('Décalé', 'تأجيل'),
              missed: L('Rien noté', 'لا شيء'),
              zero: L('0 verset', '0 آية'),
            }[r.kind] || '';
      const seg = rc
        ? `<div class="segx">${L('Week-\u2060end de récitation', 'عطلة التسميع')}</div>`
        : `<div class="seg" role="group" aria-label="${esc(L('Type de journée, ', 'نوع اليوم، ') + dLow(d))}">${TYPES.map(([k, f, a]) => `<button data-act="type" data-d="${d}" data-t="${k}" aria-pressed="${ty === k}">${L(f, a)}</button>`).join('')}</div>`;
      return `<div class="prow${d === T ? ' now' : ''}"><b>${esc(dShort(d))}</b>${seg}<span class="res${r.planned ? '' : ' past'}">${esc(res)}</span></div>`;
    })
    .join('');
  const kids = store.kids
    .map(
      k =>
        `<button class="kch${k.id === st.id ? ' on' : ''}" data-act="pkid" data-id="${esc(k.id)}" style="--km:${kidColor(k)}" aria-pressed="${k.id === st.id}"><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</button>`,
    )
    .join('');
  const reqs = st.rw.req
    .map(
      q =>
        `<div class="preq"><span><b>${esc(rwName(q))}</b><small>${L(`${N(q.c, 'st')}, demandée ${dLow(iso(new Date(q.at)))}`, `${N(q.c, 'st')}، طُلبت يوم ${dLow(iso(new Date(q.at)))}`)}</small></span><button class="btn2 main" data-act="rw-grant" data-id="${esc(q.id)}">${L('Accorder', 'موافقة')}</button><button class="btn2" data-act="rw-refuse" data-id="${esc(q.id)}">${L('Refuser', 'رفض')}</button></div>`,
    )
    .join('');
  const rwl = st.rw.list
    .map(
      r =>
        `<div class="prw">${champsNom('rw', r, RW0, 60, `rwt-${esc(r.id)}`)}<button class="rwic" data-act="rw-ic" data-id="${esc(r.id)}" aria-label="${L('Changer le dessin', 'تغيير الرسم')}">${ill(r.ic || ICONE_DE_DEPART[r.k] || 'gift')}</button><div class="stp"><button data-act="rw-c" data-id="${esc(r.id)}" data-v="-1" aria-label="${L('Moins d’étoiles', 'نجوم أقل')}">−</button><output>${r.c}</output><button data-act="rw-c" data-id="${esc(r.id)}" data-v="1" aria-label="${L('Plus d’étoiles', 'نجوم أكثر')}">+</button></div><button class="x" data-act="rw-del" data-id="${esc(r.id)}" aria-label="${L('Supprimer cette récompense', 'حذف هذه المكافأة')}">${ic('x')}</button></div>`,
    )
    .join('');
  const lst = (title, arr, on) =>
    on
      ? `<h3 class="h3">${title}</h3>${arr.length ? `<ul class="bl">${arr.map(([d, x]) => `<li><b>${esc(dShort(d))}</b> ${esc(x)}</li>`).join('')}</ul>` : `<p class="small">${L('Rien de noté pour l’instant.', 'لا شيء مسجّل بعد.')}</p>`}`
      : '';
  const figs = [
    [`${t.learned}/${TT(st)}`, L('versets mémorisés', 'الآيات المحفوظة'), has('h')],
    [`${t.juz}/${s.rev.l.length}`, L('sourates révisées', 'السور المراجَعة'), has('j')],
    [t.stories, L(pl(t.stories, 'histoire lue', 'histoires lues'), 'القصص المقروءة'), has('l')],
    [t.pages, L(pl(t.pages, 'page écrite', 'pages écrites'), 'الصفحات المكتوبة'), has('e')],
    [t.enDays, L(pl(t.enDays, 'jour d’anglais', 'jours d’anglais'), 'أيام الإنجليزية'), has('a')],
    [t.full, L(pl(t.full, 'journée complète', 'journées complètes'), 'الأيام المكتملة'), true],
  ]
    .concat(s.tasks.filter(id => !IDS.includes(id)).map(id => [xDays(st, id), xLabel(id), true]))
    .filter(f => f[2])
    .map(([v, l]) => `<div class="pf"><b>${v}</b><span>${l}</span></div>`)
    .join('');
  const xNotes = s.tasks
    .filter(id => !IDS.includes(id) && st.s.cust[id].note)
    .map(id =>
      lst(
        esc(tName(id)),
        Object.keys(st.d)
          .sort()
          .filter(d => st.d[d] && st.d[d].x && st.d[d].x[id] && (st.d[d].x[id].n || '').trim())
          .map(d => [d, st.d[d].x[id].n.trim()]),
        true,
      ),
    )
    .join('');
  const allIn = (lo, hi) => rng(lo, hi).every(n => inL.has(n));
  const tlist = s.tasks
    .map(
      (id, i) =>
        `<div class="tk" style="--c:${tColor(id)}"><span class="ico2">${ic(tIcon(id))}</span><span><b>${esc(tName(id))}</b>${tSub(id) ? `<small>${esc(tSub(id))}</small>` : ''}<span class="tkc"><small>${L('Pièces d’or si faite hors de la liste du jour', 'عملات ذهبية إذا أُنجزت خارج قائمة اليوم')}</small><button data-act="tk-pc" data-id="${esc(id)}" data-v="-1" aria-label="${L('Moins de pièces', 'عملات أقل')}" ${piecesParMission(s, id) <= 0 ? 'disabled' : ''}>−</button><output>${piecesParMission(s, id)}</output><button data-act="tk-pc" data-id="${esc(id)}" data-v="1" aria-label="${L('Plus de pièces', 'عملات أكثر')}" ${piecesParMission(s, id) >= 10 ? 'disabled' : ''}>+</button></span></span><span class="tka"><button data-act="tk-up" data-id="${esc(id)}" aria-label="${L('Monter', 'تحريك للأعلى')}" ${i === 0 ? 'disabled' : ''}>${ic('up')}</button><button data-act="tk-down" data-id="${esc(id)}" aria-label="${L('Descendre', 'تحريك للأسفل')}" ${i === s.tasks.length - 1 ? 'disabled' : ''}>${ic('down')}</button><button data-act="tk-del" data-id="${esc(id)}" aria-label="${L('Retirer cette tâche', 'إزالة هذه المهمة')}" ${s.tasks.length < 2 ? 'disabled' : ''}>${ic('x')}</button></span></div>`,
    )
    .join('');
  const removed = IDS.concat(Object.keys(s.cust)).filter(id => !s.tasks.includes(id)),
    col0 = freeCol();
  const app = isApp(),
    framed = isFramed();
  const parts = {
    enfants: () => [
      `<div class="card wide" id="c-kids"><h2>${L('Enfants', 'الأطفال')}</h2><div class="kidrow">${kids}<button class="kch add" data-act="kid-add"><span class="av">+</span>${L('Ajouter un enfant', 'إضافة طفل')}</button></div><p class="small">${L(`Les réglages ci-dessous concernent <b>${who}</b>. Chaque enfant a son programme, ses étoiles et ses récompenses${store.kids.length > 1 ? '. Au lancement, l’application demande «\u00a0Qui es-tu\u00a0?\u00a0»' : ''}.`, `الإعدادات أدناه تخصّ <b>${who}</b>. لكل طفل برنامجه ونجومه ومكافآته${store.kids.length > 1 ? '. عند الفتح، يسأل التطبيق «من أنت؟»' : ''}.`)}</p><button class="btn2" data-act="kid-edit">${L('Modifier le profil', 'تعديل الملف')}</button>${store.kids.length > 1 ? `<button class="btn2 danger" data-act="kid-del">${L('Supprimer ce profil', 'حذف هذا الملف')}</button>` : ''}</div>`,
      suiviCard(),
      famCard(),
    ],
    plans: () => [
      plansCard(
        has('l') && !termine(st) ? stp('goal', L('Histoires à lire par jour', 'عدد القصص يوميًا'), 1, 6) : '',
        boutonFiche(),
      ),
      `<div class="card wide" id="c-tasks"><h2>${L('Tâches du programme', 'مهام البرنامج')}</h2><p class="lead2">${L(`Ajoutez, retirez ou changez l’ordre des tâches de ${who}. Chaque tâche est un pétale de la fleur du jour et rapporte une étoile. Faite hors de la liste du jour, elle rapporte des pièces d’or à la place (réglables ci-dessous).`, `يمكن إضافة مهام ${who} أو إزالتها أو تغيير ترتيبها. كل مهمة بتلة من زهرة اليوم وتربح نجمة. وإذا أُنجزت خارج قائمة اليوم فإنها تربح عملات ذهبية بدل النجمة (يمكن ضبطها أدناه).`)}</p><div class="tkl">${tlist}</div>
      ${removed.length ? `<p class="lab">${L('Tâches retirées : touchez pour les remettre', 'مهام مُزالة: اضغط لإرجاعها')}</p><div class="chips">${removed.map(id => `<button class="chip" data-act="tk-on" data-id="${esc(id)}">+ ${esc(tName(id))}</button>`).join('')}</div>` : ''}
      <h3 class="h3">${L('Ajouter une tâche', 'إضافة مهمة')}</h3><label class="lab" for="tk-name">${L('Nom de la tâche', 'اسم المهمة')}</label><input class="in" id="tk-name" dir="auto" maxlength="40" autocomplete="off" placeholder="${L('Par exemple : Lecture en français', 'مثلًا: القراءة بالفرنسية')}">
      <p class="lab">${L('Idées', 'أفكار')}</p><div class="chips">${IDEAS.map(([k, f, a]) => `<button class="chip" data-act="tk-idea" data-k="${k}">${esc(L(f, a))}</button>`).join('')}</div>
      <p class="lab" id="tk-icl">${L('Icône', 'الأيقونة')}</p><div class="icg" role="radiogroup" aria-labelledby="tk-icl">${ICN.map(([k, f, a], i) => `<label><input type="radio" name="tk-ic" value="${k}" ${i === 0 ? 'checked' : ''} aria-label="${esc(L(f, a))}"><span>${ic(k)}</span></label>`).join('')}</div>
      <p class="lab" id="tk-lg">${L('Langue travaillée (facultatif)', 'اللغة المتعلَّمة (اختياري)')}</p><div class="seg2" role="radiogroup" aria-labelledby="tk-lg"><label><input type="radio" name="tk-lg" value="" checked><span>${L('Aucune', 'لا شيء')}</span></label><label><input type="radio" name="tk-lg" value="en"><span>${L('Anglais', 'الإنجليزية')}</span></label><label><input type="radio" name="tk-lg" value="fr"><span>${L('Français', 'الفرنسية')}</span></label><label><input type="radio" name="tk-lg" value="ar"><span>${L('Arabe', 'العربية')}</span></label></div>
      <p class="lab" id="tk-col">${L('Couleur', 'اللون')}</p><div class="cog" role="radiogroup" aria-labelledby="tk-col">${Object.entries(
        CCOL,
      )
        .map(
          ([k, c]) =>
            `<label><input type="radio" name="tk-col" value="${k}" ${k === col0 ? 'checked' : ''} aria-label="${esc(L(c[3], c[4]))}"><span style="--sw:${c[0]}"></span></label>`,
        )
        .join('')}</div>
      <label class="chk"><input type="checkbox" id="tk-note">${L('Ajouter une note « ce que j’ai fait »', 'إضافة ملاحظة «ماذا فعلتُ»')}</label>
      <button class="btn2 main" data-act="tk-add">${L('Ajouter la tâche', 'إضافة المهمة')}</button></div>`,
      has('h')
        ? `<div class="card wide" id="c-plan"><h2>${L('Planning de mémorisation', 'برنامج الحفظ')}</h2><p class="lead2">${L(`Choisissez le type de chaque journée${NB}: le planning se recalcule tout seul.`, 'يُرجى اختيار نوع كل يوم: يُعاد حساب البرنامج تلقائيًا.')}</p>${stp('per', L('Jour normal, versets par jour', 'يوم عادي، عدد الآيات يوميًا'), 1, 6)}${stp('cdl', L('Jour de centre de loisirs, versets', 'يوم مركز الترفيه، عدد الآيات'), 0, 6)}
      <p class="legend">${L(`<b>Centre</b>${NB}: jour de centre de loisirs, ${N(s.cdl, 'v')}. <b>Décalé</b>${NB}: pas de nouveaux versets, la suite glisse au lendemain. <b>Repos</b>${NB}: journée libre, aucune mission.`, `<b>مركز</b>: يوم مركز الترفيه، ${N(s.cdl, 'v')}. <b>تأجيل</b>: لا آيات جديدة، ينتقل الباقي إلى الغد. <b>راحة</b>: يوم حر، بلا مهام.`)}</p>
      ${P.left > 0 ? `<p class="warn">${L(`Il manque ${N(P.left, 'v')} avant le week-\u2060end de récitation${NB}: repassez un jour en Normal ou augmentez le rythme.`, `ينقص ${N(P.left, 'v')} قبل عطلة التسميع: يُرجى إعادة يوم إلى «عادي» أو زيادة الوتيرة.`)}</p>` : `<p class="okm">${L(`Les ${TT(st)} versets tiennent avant le week-\u2060end de récitation.`, `كل الآيات (${TT(st)}) مبرمجة قبل عطلة التسميع.`)}</p>`}<div>${prow}</div></div>`
        : '',
      has('h')
        ? `<div class="card" id="c-sour"><h2>${L('Sourate à mémoriser', 'السورة المراد حفظها')}</h2><label class="lab" for="m-s">${L('Sourate', 'السورة')}</label><select class="in" id="m-s">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === m.n ? ' selected' : ''}>${i + 1}. ${esc(L(f, SAR[i]))} (${N(SCN[i], 'v')})</option>`).join('')}</select>
      <div class="two"><div><label class="lab" for="m-a">${L('Du verset', 'من الآية')}</label><input class="in" id="m-a" type="number" inputmode="numeric" min="1" max="${mc}" value="${m.a}"></div><div><label class="lab" for="m-b">${L('Au verset', 'إلى الآية')}</label><input class="in" id="m-b" type="number" inputmode="numeric" min="1" max="${mc}" value="${m.b}"></div></div>
      <p class="note" id="m-note"></p><button class="btn2 main" data-act="mem-ok">${L('Appliquer', 'تطبيق')}</button><p class="small" style="margin-top:10px">${L('Le collier, le planning, les badges et la récitation suivent ce choix.', 'العقد والبرنامج والشارات والتسميع تتبع هذا الاختيار.')}</p></div>`
        : `<div class="card" id="c-sour"><h2>${L('Sourate à mémoriser', 'السورة المراد حفظها')}</h2><p class="small">${L('La tâche Mémorisation est retirée. Remettez-la dans Tâches du programme pour choisir une sourate.', 'مهمة الحفظ مُزالة. يُرجى إرجاعها في مهام البرنامج لاختيار سورة.')}</p></div>`,
      has('j')
        ? `<div class="card" id="c-rev"><h2>${L('Sourates à réviser', 'السور المراد مراجعتها')}</h2><label class="lab" for="r-t">${L('Nom de la révision', 'اسم المراجعة')}</label><input class="in" id="r-t" dir="auto" maxlength="40" autocomplete="off" value="${esc(rName())}">
      <p class="lab">${L('Ajouter ou retirer un juz entier', 'إضافة أو إزالة جزء كامل')}</p><div class="chips">${JUZ.map(([k, f, a, lo, hi]) => `<button class="chip" data-act="juzp" data-k="${k}" aria-pressed="${allIn(lo, hi)}">${L(f, a)}</button>`).join('')}</div>
      <p class="small" style="margin-top:10px">${esc(revSummary())}</p>
      <details class="pick" id="r-pick"${ui.pickOpen ? ' open' : ''}><summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary>
      <p class="lab">${L('Plusieurs sourates d’un coup (les petites sourates)', 'عدّة سور دفعة واحدة (السور القصيرة)')}</p>
      <div class="rgl"><label>${L('De', 'من')}<select class="in" id="rg-a">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === ui.rgA ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`).join('')}</select></label><label>${L('à', 'إلى')}<select class="in" id="rg-b">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === ui.rgB ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`).join('')}</select></label><button class="btn2 main" data-act="rg-add">${L('Ajouter la plage', 'إضافة المجموعة')}</button><button class="btn2" data-act="rg-del">${L('Retirer la plage', 'إزالة المجموعة')}</button></div>
      <div class="pg2">${SFR.map((f, i) => `<button class="sp${inL.has(i + 1) ? ' on' : ''}" data-act="revt" data-n="${i + 1}" aria-pressed="${inL.has(i + 1)}"><b>${i + 1}</b>${esc(L(f, SAR[i]))}</button>`).join('')}</div></details></div>`
        : '',
      has('h')
        ? `<div class="card" id="c-rec"><h2>${L('Récitation finale', 'التسميع الأخير')}</h2>${st.rec ? `<p class="okm">${L(`Récitation validée ${esc(dLow(st.rec.d))}.`, `تمّ تأكيد التسميع يوم ${esc(dLow(st.rec.d))}.`)}</p><button class="btn2" data-act="rec-undo">${L('Annuler la validation', 'إلغاء التأكيد')}</button>` : `<p class="small">${L(`${P.rec.length ? `Prévue ${P.rec.length > 1 ? 'le week-\u2060end du ' : 'le '}${esc(dLow(P.rec[0]))}. ` : ''}Quand ${who} a récité ${esc(mWhat())}, validez ici ou depuis sa mission du jour.`, `${P.rec.length ? `مقرّر يوم ${esc(dLow(P.rec[0]))}. ` : ''}عندما ${G('تسمّع', 'يسمّع')} ${who} ${esc(mWhat())}، يُرجى التأكيد هنا أو من مهمة اليوم.`)}</p><button class="btn2 main" data-act="rec-ok">${L('Valider la récitation', 'تأكيد التسميع')}</button>`}</div>`
        : '',
    ],
    recompenses: () => [
      listesEnLigne(),
      reqs
        ? `<div class="card wide"><h2>${L('Demandes de récompense', 'طلبات المكافآت')}</h2><p class="lead2">${L(`${who} aimerait échanger ses étoiles.`, G(`تودّ ${who} استبدال نجومها.`, `يودّ ${who} استبدال نجومه.`))}</p>${reqs}</div>`
        : '',
      demandesPieces(),
      catalogueHabitudes(),
      catalogueBonnesActions(),
      `<div class="card wide" id="c-rw"><h2>${L('Récompenses et étoiles', 'المكافآت والنجوم')}</h2><div class="pfs"><div class="pf"><b>${S.earned}</b><span>${L('étoiles gagnées', 'النجوم المكتسبة')}</span></div><div class="pf"><b>${S.spent}</b><span>${L('dépensées', 'المصروفة')}</span></div><div class="pf"><b>${S.held}</b><span>${L('en attente', 'قيد الانتظار')}</span></div><div class="pf"><b>${S.avail}</b><span>${L('disponibles', 'المتاحة')}</span></div>${S.mal ? `<div class="pf"><b dir="ltr">−${S.mal}</b><span>${L('retirées par des malus', 'خُصمت بسبب الخصومات')}</span></div>` : ''}${S.dette ? `<div class="pf"><b>${S.dette}</b><span>${L('de dette, remboursée par les prochaines étoiles', 'دَين، تسدّده النجوم القادمة')}</span></div>` : ''}</div>
      <p class="small">${L('1 étoile par mission faite, 2 de plus quand toutes les missions du jour sont faites, 10 pour chaque récitation validée. Les malus retirent des étoiles.', 'نجمة لكل مهمة منجزة، ونجمتان إضافيتان عند إنجاز كل مهام اليوم، و10 نجوم لكل تسميع مؤكَّد. الخصومات تنقص النجوم.')}</p>
      <div class="kv"><span>${L('Étoiles bonus données', 'نجوم إضافية ممنوحة')}</span><div class="stp"><button data-act="bonus" data-v="-1" aria-label="${L('Retirer une étoile bonus', 'سحب نجمة إضافية')}" ${st.bonus ? '' : 'disabled'}>−</button><output>${st.bonus || 0}</output><button data-act="bonus" data-v="1" aria-label="${L('Donner une étoile bonus', 'منح نجمة إضافية')}">+</button></div></div>
      <h3 class="h3">${L(`Liste des récompenses de ${who}`, `قائمة مكافآت ${who}`)}</h3><p class="small">${L('Modifiez le nom et le prix en étoiles.', 'يمكن تعديل الاسم والسعر بالنجوم.')}</p><div class="prws">${rwl || `<p class="small">${L('Aucune récompense pour l’instant.', 'لا توجد مكافآت حاليًا.')}</p>`}</div><button class="btn2" data-act="rw-add" ${st.rw.list.length >= MAX_RW ? 'disabled' : ''}>${L('Ajouter une récompense', 'إضافة مكافأة')}</button>
      ${st.rw.got.length ? `<h3 class="h3">${L('Déjà obtenues', 'تم الحصول عليها')}</h3><ul class="bl">${st.rw.got.map(x => `<li><b>${esc(dShort(iso(new Date(x.at))))}</b> ${esc(rwName(x))}${L(', ', '، ')}${N(x.c, 'st')}</li>`).join('')}</ul>` : ''}</div>`,
    ],
    defis: () => [malusCard(), defisCard()],
    bilan: () => [
      `<div class="card wide" id="c-bil"><h2>${L(`Bilan des vacances de ${who}`, `حصيلة عطلة ${who}`)}</h2><div class="pfs">${figs}</div>
      ${has('j') ? `<h3 class="h3">${esc(rName())}</h3><p class="small">${B.revised.length ? L(`Révisées${NB}: `, 'تمت مراجعتها: ') + B.revised.map(n => `${esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))} ×${B.cnt[n]}`).join(L(', ', '، ')) : L('Aucune sourate révisée pour l’instant.', 'لم تتم مراجعة أي سورة بعد.')}</p>${B.revised.length && B.todo.length ? `<p class="small">${L(`Pas encore révisées${NB}: `, 'لم تتم مراجعتها بعد: ')}${B.todo.map(n => esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))).join(L(', ', '، '))}</p>` : ''}` : ''}
      ${lst(L('Histoires en arabe', 'قصص بالعربية'), B.stories, has('l'))}${lst(L('Écriture', 'الكتابة'), B.pages, has('e'))}${lst(L('Anglais', 'الإنجليزية'), B.eng, has('a'))}${xNotes}${lst(
        L('Malus', 'الخصومات'),
        malusList(st.gid).map(e => [
          e.d,
          `${malName(e)} −${mv(e)}${e.r ? L(' (rattrapé)', ' (تم تداركه)') : ''}`,
        ]),
        malusList(st.gid).length > 0,
      )}
      <button class="btn2 main" data-act="bilan-copy">${L('Copier le bilan', 'نسخ الحصيلة')}</button></div>`,
    ],
    reglages: () => [
      `<div class="card" id="c-set"><h2>${L('Réglages', 'الإعدادات')}</h2><p class="lab" id="lgl">${L('Langue de l’application', 'لغة التطبيق')}</p><div class="seg2" role="radiogroup" aria-labelledby="lgl"><label><input type="radio" name="p-lang" value="fr" ${AR() ? '' : 'checked'}><span>Français</span></label><label><input type="radio" name="p-lang" value="ar" ${AR() ? 'checked' : ''}><span>العربية</span></label></div>
      <label class="lab" for="p-pin">${L('Code parent à 4 chiffres (pour toute la famille)', 'رمز الوالدين من 4 أرقام (لكل العائلة)')}</label><div class="row"><input class="in" id="p-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${store.pin ? L('Nouveau code', 'رمز جديد') : L('Choisir un code', 'اختيار رمز')}"><button class="addb" data-act="pin-save">${L('Enregistrer', 'حفظ')}</button></div>${store.pin ? `<button class="lnk" data-act="pin-del">${L('Supprimer le code', 'حذف الرمز')}</button>` : `<p class="warn">${L('Sans code, un calcul protège l’Espace parent.', 'بدون رمز، تحمي عملية حسابية ركن الوالدين.')}</p>`}<p class="small" id="p-ver">${L('Version de l’application', 'إصدار التطبيق')}${NB}: ${__VERSION__}</p></div>`,
      carteDecor(),
      `<div class="card" id="c-bk"><h2>${L('Sauvegarde', 'النسخ الاحتياطي')}</h2><p class="small">${texteSauvegarde()}</p><button class="btn2 main" data-act="bk-copy">${L('Copier la sauvegarde', 'حفظ نسخة احتياطية')}</button>${framed ? '' : `<button class="btn2" data-act="bk-dl">${L('Télécharger la sauvegarde', 'تنزيل النسخة الاحتياطية')}</button>`}
      <label class="lab" for="bk-in">${L('Restaurer une sauvegarde', 'استرجاع نسخة احتياطية')}</label><textarea class="in ta" id="bk-in" rows="3" placeholder="${L('Collez ici le texte de la sauvegarde', 'ألصق هنا نص النسخة الاحتياطية')}"></textarea><button class="btn2" data-act="bk-load">${L('Restaurer', 'استرجاع')}</button><button class="btn2 danger" data-act="reset">${L('Tout effacer', 'مسح كل شيء')}</button>${backupExtras()}</div>`,
      `<div class="card"><h2>${L('Installer sur la tablette', 'التثبيت على اللوحة')}</h2>${app ? `<p class="okm">${L('L’application est installée sur cet appareil.', 'التطبيق مثبّت على هذا الجهاز.')}</p>` : L(`<ol class="steps"><li>Sur la tablette, ouvrez l’adresse de l’application dans Chrome.</li><li>Menu ⋮, puis «${NB}Ajouter à l’écran d’accueil${NB}» ou «${NB}Installer l’application${NB}».</li><li>Avec Family Link, si Chrome n’autorise que certains sites, ajoutez l’adresse dans Family Link, Paramètres (ou Contrôles), Google Chrome et Web.</li></ol>`, '<ol class="steps"><li>افتح عنوان التطبيق في Chrome على اللوحة.</li><li>القائمة ⋮، ثم «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</li><li>مع Family Link، إذا كان Chrome لا يسمح إلا ببعض المواقع، أضف العنوان في تطبيق Family Link، ضمن إعدادات Google Chrome والويب.</li></ol>')}${framed ? `<p class="small">${L(`Vous regardez l’aperçu${NB}: pour la tablette, utilisez la version installable.`, 'هذه معاينة: للوحة، استخدم النسخة القابلة للتثبيت.')}</p><claude-share></claude-share>` : ''}</div>`,
    ],
  };
  const rub = RUBRIQUES.some(r => r.id === ui.pr) ? ui.pr : '';
  /* la liste des sourates défile dans son cadre : on retient sa position, sinon elle remonte à chaque choix */
  const cadre = $('#r-pick .pg2'),
    defile = cadre ? cadre.scrollTop : 0,
    page = window.scrollY;
  $('#pbody').innerHTML = rub ? parts[rub]().join('') : '';
  const neuve = $('#r-pick .pg2');
  if (neuve && defile) neuve.scrollTop = defile;
  if (cadre && window.scrollY !== page) window.scrollTo(0, page);
  rubriques(rub);
  if (termine(st)) {
    for (const id of ['c-tasks', 'c-sour', 'c-rev', 'c-rec']) {
      const carte = document.getElementById(id);
      if (carte) carte.hidden = true;
    }
    $$('#p-start, #p-end').forEach(i => (i.disabled = true));
  }
  memNote();
}
