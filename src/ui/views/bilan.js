/* Le bilan d'un enfant, pour la tablette et pour le téléphone du parent : la carte, le texte à copier et la ligne
   d'un jour. L'enfant est passé en paramètre, avec le plan à raconter affiché. */
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {IDS} from '../../data/programme.js';
import {anglaisNote, bilan} from '../../core/bilan.js';
import {stars} from '../../core/etoiles.js';
import {malusList, mv} from '../../core/malus.js';
import {TT, plan, xDays} from '../../core/memorisation.js';
import {NB, esc, wj} from '../../core/texte.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {AR, G, L, isoler} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dfTitle, malName, pctTxt, ranked} from '../../regles/famille.js';
import {chiffreLibre, rName} from '../../regles/libelles.js';
import {enL, rwName, tName} from '../../regles/taches.js';
import {ui} from '../../state/interface.js';
import {$} from '../dom.js';
import {ic} from '../icones.js';

const minutes = a => (a.m ? L(`${a.m} min`, N(Number(a.m), 'mn')) : '');
const anglais = (a, sep) =>
  [(a.k || []).map(enL).filter(Boolean).join(L(', ', '، ')), minutes(a), (a.n || '').trim()]
    .filter(Boolean)
    .join(sep);
const histoire = titre => (l, i) => (l && l.t) || titre(i);

export function dayLine(d, k) {
  const x = k.d[d];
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
      L('Histoires : ', 'قصص: ') + x.l.map(histoire(i => L(`histoire ${i + 1}`, `قصة ${i + 1}`))).join(sep),
    );
  if (x.e && x.e.p)
    p.push(L(`Écriture ${x.e.p} p.`, `كتابة ${N(Number(x.e.p), 'p')}`) + (x.e.b ? ' (' + x.e.b + ')' : ''));
  if (anglaisNote(x)) p.push(L('Anglais : ', 'الإنجليزية: ') + anglais(x.a, sep));
  if (x.x)
    for (const [id, v] of Object.entries(x.x))
      if (v && v.k && k.s.cust[id]) p.push(tName(id, k) + (v.n ? ` (${v.n})` : ''));
  return p.join(L(' ; ', '؛ '));
}

/* Un défi terminé, pour un participant. Le téléphone n'a que le score de son enfant : pas de rang. */
function ligneDefi(df, gid, classement) {
  if (df.ty !== 'c')
    return L(
      `${dfTitle(df)} : ${df.fin.ok ? 'défi réussi' : 'défi non réussi'}`,
      `${dfTitle(df)}: ${df.fin.ok ? 'نجح التحدي' : 'لم ينجح التحدي'}`,
    );
  const S = ranked(df.fin.cl.map(([g, pct, f]) => ({g, pct, f}))),
    me = S.find(x => x.g === gid);
  if (!me) return '';
  if (!classement) return L(`${dfTitle(df)} : ${pctTxt(me.pct)}`, `${dfTitle(df)}: ${pctTxt(me.pct)}`);
  return L(
    `${dfTitle(df)} : ${me.r === 1 ? G('1re', '1er') : me.r + 'e'} sur ${S.length} (${pctTxt(me.pct)})`,
    `${dfTitle(df)}: المركز ${me.r} من ${S.length} (${pctTxt(me.pct)})`,
  );
}

/* Ce que les malus notés ont vraiment retiré. */
function ligneMalus(malus, coef) {
  const n = malus.length,
    retire = Math.floor(malus.reduce((t, e) => t + mv(e), 0) * coef);
  if (!coef) return L(`Malus : ${n}, aucune étoile retirée`, `الخصومات: ${n}، لم تُخصم أي نجمة`);
  const part = coef === 1 ? '' : L(' (coefficient 0,5)', ' (المعامل 0,5)');
  return L(`Malus : ${n}, soit −${retire} étoiles`, `الخصومات: ${n}، أي −${N(retire, 'st')}`) + part;
}
/* malus : ceux de l'enfant, du plus récent au plus ancien ; coef : leur coefficient ; defis : ceux de la famille. */
export function texteBilan(k, {malus, coef = 1, defis, classement}) {
  const P = plan(k),
    b = bilan(k, P),
    s = k.s,
    nm = s.name.trim(),
    S = stars(k, P, 0),
    out = [],
    m = s.mem,
    a = id => s.tasks.includes(id);
  out.push(
    L(
      `Bilan${nm ? ' de ' + nm : ''} (${dShort(s.start)} au ${dShort(s.end)})`,
      `${nm ? 'حصيلة' : 'الحصيلة'}${nm ? ' ' + nm : ''} (${dShort(s.start)} إلى ${dShort(s.end)})`,
    ),
  );
  if (a('h'))
    out.push(
      L(
        `Sourate ${SFR[m.n - 1]} (versets ${m.a} à ${m.b}) : ${b.t.learned} versets appris sur ${TT(k)}${k.rec ? ', récitée ' + dLow(k.rec.d) : ''}`,
        `سورة ${SAR[m.n - 1]} (الآيات ${m.a} إلى ${m.b}): ${b.t.learned} من ${TT(k)} محفوظة${k.rec ? '، سُمّعت يوم ' + dLow(k.rec.d) : ''}`,
      ),
    );
  k.old.forEach(r =>
    out.push(
      L(
        `Déjà récitée : sourate ${SFR[r.n - 1]} (versets ${r.a} à ${r.b}), ${dLow(r.d)}`,
        `سُمّعت سابقًا: سورة ${SAR[r.n - 1]} (الآيات ${r.a} إلى ${r.b})، ${dLow(r.d)}`,
      ),
    ),
  );
  if (a('j'))
    out.push(
      L(
        `${rName(k)} : ${b.t.juz} sourates révisées sur ${s.rev.l.length}`,
        `${rName(k)}: ${b.t.juz} من ${s.rev.l.length} سورة تمت مراجعتها`,
      ),
    );
  if (a('l'))
    out.push(L(`Histoires en arabe (Asafeer) : ${b.t.stories}`, `قصص بالعربية (أصافير): ${b.t.stories}`));
  if (a('e')) out.push(L(`Écriture : ${b.t.pages} pages`, `الكتابة: ${N(b.t.pages, 'p')}`));
  if (a('a'))
    out.push(
      L(
        `Anglais (Preply) : ${b.t.enDays} jours${b.t.enMin ? ', ' + b.t.enMin + ' min' : ''}`,
        `الإنجليزية (Preply): ${N(b.t.enDays, 'd')}${b.t.enMin ? '، ' + N(b.t.enMin, 'mn') : ''}`,
      ),
    );
  s.tasks
    .filter(id => !IDS.includes(id))
    .forEach(id =>
      out.push(L(`${tName(id, k)} : ${N(xDays(k, id), 'd')}`, `${tName(id, k)}: ${N(xDays(k, id), 'd')}`)),
    );
  out.push(
    L(`Journées complètes : ${b.t.full}`, `أيام مكتملة: ${b.t.full}`),
    L(`Étoiles gagnées : ${S.earned}`, `نجوم مكتسبة: ${S.earned}`),
  );
  if (k.rw.got.length)
    out.push(
      L('Récompenses obtenues : ', 'مكافآت تم الحصول عليها: ') + k.rw.got.map(rwName).join(L(', ', '، ')),
    );
  if (malus.length) out.push(ligneMalus(malus, coef));
  for (const df of Object.values(defis))
    if (!df.x && df.fin && df.k.includes(k.gid)) {
      const ligne = ligneDefi(df, k.gid, classement);
      if (ligne) out.push(ligne);
    }
  out.push('', L('Détail par jour', 'التفاصيل حسب اليوم'));
  for (const d of Object.keys(k.d).sort()) {
    const line = dayLine(d, k);
    if (line) out.push(`${dShort(d)}${L(' : ', ': ')}${line}`);
  }
  return out.join('\n');
}

/* Jusqu'à 37 noms pour le Juz Amma : le nombre suffit, la liste s'ouvre. `ui.reste` : l'enfant dont elle est ouverte,
   pour qu'elle le reste quand l'écran se redessine. */
function resteAReviser(k, noms) {
  const n = noms.length;
  const combien = L(
    `${N(n, 's')} pas encore ${pl(n, 'révisée', 'révisées')}`,
    `لم تتم مراجعتها بعد: ${N(n, 's')}`,
  );
  return `<p class="small">${combien}</p>
    <details class="pick fleche" id="b-reste" data-gid="${esc(k.gid)}"${ui.reste === k.gid ? ' open' : ''}>
    <summary>${L('Voir la liste', 'عرض القائمة')}${ic('down')}</summary>
    <p class="small">${noms.join(L(', ', '، '))}</p></details>`;
}

/* attrs et classe : la carte sur l'écran qui l'accueille ; sous : une ligne sous le titre. */
export function carteBilan(k, {malus, classe, attrs = '', sous = ''}) {
  const P = plan(k),
    B = bilan(k, P),
    t = B.t,
    s = k.s,
    nm = s.name.trim(),
    who = nm ? esc(nm) : L('votre enfant', 'طفلك'),
    a = id => s.tasks.includes(id),
    libres = s.tasks.filter(id => !IDS.includes(id));
  const figs = [
    [`${t.learned}/${TT(k)}`, L('versets mémorisés', 'الآيات المحفوظة'), a('h')],
    [`${t.juz}/${s.rev.l.length}`, L('sourates révisées', 'السور المراجَعة'), a('j')],
    [t.stories, L(pl(t.stories, 'histoire lue', 'histoires lues'), 'القصص المقروءة'), a('l')],
    [t.pages, L(pl(t.pages, 'page écrite', 'pages écrites'), 'الصفحات المكتوبة'), a('e')],
    [t.enDays, L(pl(t.enDays, 'jour d’anglais', 'jours d’anglais'), 'أيام الإنجليزية'), a('a')],
    [t.full, L(pl(t.full, 'journée complète', 'journées complètes'), 'الأيام المكتملة'), true],
  ]
    .filter(f => f[2])
    .map(([v, l]) => `<div class="pf"><b>${v}</b><span>${l}</span></div>`)
    .concat(libres.map(id => `<div class="pf libre">${chiffreLibre(id, k)}</div>`))
    .join('');
  const lst = (title, arr, on) =>
    on
      ? `<h3 class="h3">${title}</h3>${arr.length ? `<ul class="bl">${arr.map(([d, x]) => `<li><b>${esc(dShort(d))}</b> ${esc(x)}</li>`).join('')}</ul>` : `<p class="small">${L('Rien de noté pour l’instant.', 'لا شيء مسجّل بعد.')}</p>`}`
      : '';
  /* une ligne par jour, avec toutes ses histoires */
  const parJour = {};
  for (const [d, titre, i] of B.stories)
    (parJour[d] ||= []).push(titre || L(`Histoire ${i + 1}`, `قصة ${i + 1}`));
  const stories = Object.entries(parJour).map(([d, titres]) => [d, titres.join(L(', ', '، '))]),
    pages = B.pages.map(([d, p, livre]) => [d, `${N(Number(p), 'p')}${livre ? ` (${livre})` : ''}`]),
    eng = B.eng.map(([d, x]) => [d, anglais(x, ' ; ')]);
  const xNotes = libres
    .filter(id => s.cust[id].note)
    .map(id =>
      lst(
        esc(tName(id, k)),
        Object.keys(k.d)
          .sort()
          .filter(d => k.d[d] && k.d[d].x && k.d[d].x[id] && (k.d[d].x[id].n || '').trim())
          .map(d => [d, k.d[d].x[id].n.trim()]),
        true,
      ),
    )
    .join('');
  const sourate = n => esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]));
  const revision = () => {
    const faites = B.revised.length
      ? L(`Révisées${NB}: `, 'تمت مراجعتها: ') +
        B.revised.map(n => `${sourate(n)} ×${B.cnt[n]}`).join(L(', ', '، '))
      : L('Aucune sourate révisée pour l’instant.', 'لم تتم مراجعة أي سورة بعد.');
    const reste = B.revised.length && B.todo.length ? resteAReviser(k, B.todo.map(sourate)) : '';
    return `<h3 class="h3">${esc(rName(k))}</h3><p class="small">${faites}</p>${reste}`;
  };
  return `<div class="${classe}" id="c-bil" ${attrs}><h2>${L(`Bilan de ${who}`, `حصيلة ${who}`)}</h2>${sous}<div class="pfs">${figs}</div>
    ${a('j') ? revision() : ''}
    ${lst(L('Histoires en arabe', 'قصص بالعربية'), stories, a('l'))}${lst(L('Écriture', 'الكتابة'), pages, a('e'))}${lst(L('Anglais', 'الإنجليزية'), eng, a('a'))}${xNotes}${lst(
      L('Malus', 'الخصومات'),
      malus.map(e => [
        e.d,
        `${malName(e)} ${isoler(`−${mv(e)}`)}${e.r ? L(' (rattrapé)', ' (تم تداركه)') : ''}`,
      ]),
      malus.length > 0,
    )}
    <button class="btn2 main" data-act="bilan-copy">${L('Copier le bilan', 'نسخ الحصيلة')}</button></div>`;
}

/* Sur le téléphone : le texte de l'enfant dont le bilan est à l'écran. */
export function bilanDuTelephone() {
  const gid = $('#sf-body [data-bilan]')?.dataset.bilan;
  const e = ui.fa.lu?.enfants.find(x => x.gid === gid && x.kid);
  if (!e) return '';
  return texteBilan(e.kid, {malus: malusDe(e), coef: e.coef ?? 1, defis: e.defis, classement: false});
}
export const malusDe = e => malusList({[e.gid]: e.malus}, e.gid);
