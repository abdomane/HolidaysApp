/* Écran Missions. */
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {EN, IDS, MINS} from '../../data/programme.js';
import {today} from '../../core/dates.js';
import {possedees} from '../../core/pieces.js';
import {AR, G, L, isoler} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dLong, dLow} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {rng} from '../../core/outils.js';
import {st} from '../../state/store.js';
import {NB, esc, wj} from '../../core/texte.js';
import {enL, tIcon, tStyle} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {NAMEX, mWhat, vv} from '../../regles/libelles.js';
import {TT, dayStat, isDone, juzCount, learned, mFull, mine, objectif} from '../../core/memorisation.js';
import {termine} from '../../core/plans.js';
import {enAttente} from '../../core/declaration.js';
import {stars} from '../../regles/etoiles.js';
import {flower} from '../components/dessins.js';
import {bump} from '../render.js';
import {carteFocus} from './progression.js';
import {afficherMot} from './mots.js';
import {afficherObjectif} from './objectif.js';
import {
  EN_ATTENTE,
  afficherDemande,
  boutonRecite,
  messagePasEncore,
  missionEnAttente,
  recitationEnAttente,
} from './recitation.js';

const countText = ds =>
  ds.rest
    ? L(`Jour de repos${NB}: profite bien`, `يوم راحة: ${G('استمتعي بيومك', 'استمتع بيومك')}`)
    : ds.full
      ? L(`Ta fleur a fleuri${NB}! Bravo, machallah`, `تفتّحت زهرتك! ما شاء الله، ${G('أحسنتِ', 'أحسنتَ')}`)
      : L(
          `${ds.n} ${pl(ds.n, 'mission faite', 'missions faites')} sur ${ds.req.length}`,
          `أنجزتُ ${ds.n} من ${ds.req.length}`,
        );
export function bounds(P) {
  const T = today(),
    a = P.all;
  return [a.length && a[0] < T ? a[0] : T, a.length && a[a.length - 1] > T ? a[a.length - 1] : T];
}
function starPill(P) {
  const S = stars(st, P),
    el = $('#hstars');
  if (!el) return;
  const prev = ui.lastStars;
  el.textContent = S.avail;
  const pc = $('#hcoins');
  if (pc) pc.textContent = possedees(st);
  if (prev != null && S.avail > prev && ui.view === 'aujourdhui') {
    const f = document.createElement('span');
    f.className = 'plus';
    f.textContent = isoler('+' + (S.avail - prev));
    el.parentNode.appendChild(f);
    setTimeout(() => f.remove(), 1200);
    bump(el.parentNode, 'bump');
  }
  ui.lastStars = S.avail;
}
/* Une mission faite est repliée sur une ligne, sauf si l'enfant l'a rouverte ou est en train de la remplir. */
function ouvertes() {
  const cle = `${st.id} ${ui.day}`;
  if (ui.ouv.cle !== cle) ui.ouv = {cle, ids: new Set()};
  return ui.ouv.ids;
}
/* Reste-t-il des détails à noter une fois la mission cochée (livre, temps passé, autre histoire…) ? */
const aDesDetails = id => ['l', 'e', 'a'].includes(id) || !!(st.s.cust[id]?.lg || st.s.cust[id]?.note);
export function suivreOuvertes(avant, faites) {
  const ids = ouvertes();
  faites.filter(id => !avant.includes(id) && aDesDetails(id)).forEach(id => ids.add(id));
  avant.filter(id => !faites.includes(id)).forEach(id => ids.delete(id));
}
export function deplier(id, oui) {
  if (oui) ouvertes().add(id);
  else ouvertes().delete(id);
}
/* Un jour passé : on peut encore noter, sans rien gagner ni perdre (core/acquis.js). */
const jourAcquis = () =>
  `<p class="msg" id="acquis">${L(
    'Cette journée est finie : ce que tu as gagné est à toi. Tu peux encore noter, mais cela ne rapporte plus rien.',
    G(
      'انتهى هذا اليوم: ما ربحتِه فهو لكِ. يمكنكِ أن تسجّلي المزيد، لكن دون ربح جديد.',
      'انتهى هذا اليوم: ما ربحتَه فهو لك. يمكنك أن تسجّل المزيد، لكن دون ربح جديد.',
    ),
  )}</p>`;
export function titreMissions(P) {
  const T = today(),
    nm = st.s.name.trim(),
    ti = P.all.indexOf(T);
  $('#hi').textContent = L(`Salam${nm ? ', ' + nm : ''}${NB}!`, `سلام${nm ? ' يا ' + nm : ''}!`);
  $('#hdate').textContent = L(
    dLong(T).replace(/ /g, NB) + (ti >= 0 ? `, jour${NB}${ti + 1} sur${NB}${P.all.length}` : ''),
    dLong(T) + (ti >= 0 ? `، اليوم ${ti + 1} من ${P.all.length}` : ''),
  );
}
export function renderToday(P) {
  const d = ui.day,
    T = today();
  starPill(P);
  const ds = dayStat(st, d, P),
    isT = d === T,
    [lo, hi] = bounds(P),
    rtl = AR();
  $('#dayhead').innerHTML =
    `<div class="dfl" id="dflower">${flower(d, P)}</div><div class="dht"><h2>${isT ? L('Mes missions du jour', 'مهامي اليوم') : esc(dLong(d))}</h2><p id="dcount">${esc(countText(ds))}</p>${isT ? '' : `<button class="back" data-act="go-today">${L('Revenir à aujourd’hui', 'العودة إلى اليوم')}</button>`}</div><div class="dnav"><button class="rb" data-act="prev" aria-label="${L('Jour précédent', 'اليوم السابق')}" ${d <= lo ? 'disabled' : ''}>${ic(rtl ? 'right' : 'left')}</button><button class="rb" data-act="next" aria-label="${L('Jour suivant', 'اليوم التالي')}" ${d >= hi ? 'disabled' : ''}>${ic(rtl ? 'left' : 'right')}</button></div>`;
  const ro = d > T || termine(st);
  afficherMot();
  afficherDemande(P, ds, ro);
  afficherObjectif();
  $('#focus').innerHTML = ro ? '' : isT ? carteFocus(ds, P, T, recitationEnAttente(d, P)) : jourAcquis();
  $('#panels').innerHTML = ds.on.map(id => (PAN[id] || pX)(d, P, ro, id)).join('');
  const li = $('#l-in');
  if (li && ui.lDraft) li.value = ui.lDraft;
  if (!ui.prev || ui.prev.d !== d) ui.prev = {d, done: ds.done, full: ds.full};
}
const stLabel = dn => (dn ? L('Fait', 'تمّ') : L('À faire', 'بانتظارك'));
/* `modifier` : l'action du bouton « Modifier » d'une mission repliée ; vide, la mission reste dépliée. */
function wrap(id, sub, body, done, label, modifier = 'pan-ouvre') {
  const cu = !IDS.includes(id),
    pliable = done && modifier && ui.day <= today() && !termine(st),
    nom = esc(NAMEX(id)),
    plie = pliable && !ouvertes().has(id);
  const bouton = (act, mot, ouvert) =>
    `<button class="lnk${ouvert ? '' : ' pmod'}" data-act="${act}" data-id="${esc(id)}" aria-expanded="${ouvert}" aria-describedby="st-${id}" aria-label="${mot}${L(`${NB}: `, ': ')}${nom}">${mot}</button>`;
  const etat = `<span class="st" id="st-${id}">${done ? ic('check') : ''}${label || stLabel(done)}</span>`,
    detail = `<span class="sub" id="sub-${id}">${esc(sub)}</span>`,
    debut =
      `<article class="pan m-${cu ? 'x' : id}${done ? ' done' : ''}${plie ? ' plie' : ''}" id="pan-${id}"` +
      `${cu ? ` style="${tStyle(id)}"` : ''}><header><span class="ico">${ic(tIcon(id))}</span>` +
      `<div class="ptt"><h3 tabindex="-1">${nom}</h3>`;
  if (plie) {
    const resume = cu || id === 'a' ? '' : detail; // « Bravo, c'est fait » répéterait « Fait »
    return `${debut}<p class="pfait">${etat}${resume}</p></div>${bouton(modifier, L('Modifier', 'تعديل'), false)}</header></article>`;
  }
  const replier = pliable ? `<div class="ppli">${bouton('pan-ferme', L('Replier', 'طيّ'), true)}</div>` : '';
  return `${debut}<p class="sub" id="sub-${id}">${esc(sub)}</p></div>${etat}</header>${body}${replier}</article>`;
}
export function hMax() {
  const x = st.d[ui.day];
  return TT(st) - (learned(st) - (mine(st, x) ? Number(x.h.n) || 0 : 0));
}
const quandMeme = x =>
  x.r
    ? `<p class="yay">${L(`Tu as quand même révisé, bravo${NB}!`, G('راجعتِ رغم ذلك، أحسنتِ!', 'راجعتَ رغم ذلك، أحسنتَ!'))}</p>`
    : `<button class="lnk" data-act="h-rev">${L('J’ai quand même révisé', 'راجعتُ رغم ذلك')}</button>`;
function pH(d, P, ro) {
  const row = P.by[d],
    xd = st.d[d],
    x = mine(st, xd) ? xd.h : {},
    Lr = learned(st),
    T = TT(st),
    m = st.s.mem,
    hs = typeof x.n === 'number';
  const type = st.s.types[d] || 'n',
    done = isDone(st, d, 'h', row);
  const pearls = (a, b, y) =>
    `<div class="prl">${rng(a, b)
      .map(v => `<i class="${y ? 'y' : ''}">${v}</i>`)
      .join('')}</div>`;
  /* plus rien à noter ce jour-là, tout l'ayant été d'autres jours : le compteur n'a plus de place */
  const plein = !ro && hMax() === 0;
  /* un jour ne garde qu'une mémorisation : celle d'une autre sourate y reste, rien ne la remplace */
  const autre = d < today() && !!xd?.h && !mine(st, xd) && (Number(xd.h.n) > 0 || !!xd.h.r);
  /* comme plan() pour un jour qui vient après les derniers versets : le repos reste, le reste est une révision */
  const kind = row && plein && row.kind !== 'recit' && row.kind !== 'rest' ? 'rev' : row?.kind;
  const edit = ui.hEdit === d && !ro && !plein && !autre;
  const learnedBtn = L('J’ai appris des versets', 'حفظتُ آيات');
  let sub, body, label;
  if (!row) {
    if (d < st.s.start) {
      sub = L(`On commence ${dLow(st.s.start)}`, `نبدأ يوم ${dLow(st.s.start)}`);
      body = `<p class="msg">${L(`Ton collier t’attend${NB}!`, 'عقدك ينتظرك!')}</p>`;
      label = L('Bientôt', 'قريبًا');
    } else {
      sub = Lr >= T ? L('Versets appris', 'الآيات محفوظة') : L(`${Lr} versets sur ${T}`, `${Lr} من ${T}`);
      body = `<p class="msg">${L('Ce plan est terminé. Continue de réciter ta sourate de temps en temps.', G('انتهت هذه الخطة. واصلي مراجعة سورتك من حين لآخر.', 'انتهت هذه الخطة. واصل مراجعة سورتك من حين لآخر.'))}</p>`;
      label = Lr >= T ? L('Fait', 'تمّ') : L('Fini', 'انتهى');
    }
    return wrap('h', sub, body, false, label);
  }
  if (edit) {
    sub = L('Mes nouveaux versets', 'آياتي الجديدة');
    body = `<div class="hed"><p class="q">${L(`Combien de nouveaux versets as-tu appris${NB}?`, G('كم آية جديدة حفظتِ؟', 'كم آية جديدة حفظتَ؟'))}</p><div class="stp"><button data-act="h-minus" aria-label="${L('Un verset de moins', 'آية أقل')}">−</button><output id="h-val">${ui.hVal}</output><button data-act="h-plus" aria-label="${L('Un verset de plus', 'آية أكثر')}">+</button></div><button class="btn" data-act="h-save">${L('Valider', 'تأكيد')}</button><button class="lnk" data-act="h-cancel">${L('Annuler', 'إلغاء')}</button></div>`;
  } else if (autre && kind !== 'recit') {
    sub = L('Une autre sourate', 'سورة أخرى');
    body = `<p class="msg">${L('La mémorisation de ce jour-là concernait une autre sourate.', 'كان حفظ ذلك اليوم لسورة أخرى.')}</p>`;
  } else if (kind === 'recit') {
    const versets = autre ? '' : `<button class="btn" data-act="h-other">${learnedBtn}</button>`;
    if (st.rec) {
      sub = L('Sourate récitée', 'تمّ التسميع');
      body = `<p class="yay">${esc(L(`Machallah${NB}! Tu as récité ${mWhat()}.`, G(`ما شاء الله! سمّعتِ ${mWhat()}.`, `ما شاء الله! سمّعتَ ${mWhat()}.`)))}</p><button class="btn gold" data-act="see-cert">${L('Voir mon certificat', 'عرض شهادتي')}</button>`;
    } else if (enAttente(st)) {
      label = EN_ATTENTE();
      sub = '';
      body = (Lr < T && !ro ? versets : '') + missionEnAttente();
    } else if (Lr < T) {
      sub = L(`Encore ${N(T - Lr, 'v')} à apprendre`, `بقي ${N(T - Lr, 'v')} للحفظ`);
      body = `${messagePasEncore() || `<p class="msg">${esc(L(`C’est le week-\u2060end de récitation. Apprends les derniers versets, puis récite ${mWhat()}.`, G(`إنها عطلة التسميع. احفظي الآيات الأخيرة، ثم سمّعي ${mWhat()}.`, `إنها عطلة التسميع. احفظ الآيات الأخيرة، ثم سمّع ${mWhat()}.`)))}</p>`}${ro ? '' : versets + boutonRecite()}`;
    } else {
      sub = L('Le grand jour', 'اليوم الكبير');
      body = `${messagePasEncore() || `<p class="msg">${esc(L(`Récite ${mWhat()} devant Papa ou Maman.`, G(`سمّعي ${mWhat()} أمام بابا أو ماما.`, `سمّع ${mWhat()} أمام بابا أو ماما.`)))}</p>`}${ro ? `<p class="tip">${L('Ce sera le grand jour.', 'سيكون اليوم الكبير.')}</p>` : boutonRecite()}`;
    }
  } else if (hs && kind !== 'rev' && !plein) {
    if (row.n > 0) {
      sub = L(`${vv(row.from, row.to)} appris`, `${vv(row.from, row.to)} محفوظة`);
      body =
        pearls(row.from, row.to, true) +
        `<p class="yay">${row.n > 1 ? L(`Bravo${NB}! Tes perles brillent.`, `${G('أحسنتِ', 'أحسنتَ')}! لآلئك تلمع.`) : L(`Bravo${NB}! Ta perle brille.`, `${G('أحسنتِ', 'أحسنتَ')}! لؤلؤتك تلمع.`)}</p>` +
        (ro ? '' : `<button class="lnk" data-act="h-other">${L('Modifier', 'تعديل')}</button>`);
    } else {
      sub = L('Pas de nouveaux versets', 'لا آيات جديدة');
      body =
        `<p class="msg">${L(`Pas grave${NB}: la suite est décalée au jour suivant.`, 'لا بأس: نؤجّل الباقي إلى اليوم التالي.')}</p>` +
        (ro ? '' : `<button class="lnk" data-act="h-other">${L('Modifier', 'تعديل')}</button>`);
    }
  } else if (kind === 'learn') {
    sub = vv(row.from, row.to);
    body =
      (type === 'c'
        ? `<p class="tag">${L(`Centre de loisirs${NB}: ${N(row.n, 'v')} aujourd’hui`, `مركز الترفيه: ${N(row.n, 'v')} اليوم`)}</p>`
        : '') +
      pearls(row.from, row.to, false) +
      (ro
        ? `<p class="tip">${L('C’est prévu pour ce jour-là.', 'هذا مخطط لذلك اليوم.')}</p>`
        : `<button class="btn" data-act="h-ok">${L(`J’ai appris ${row.n > 1 ? `mes ${row.n} versets` : 'mon verset'}`, `حفظتُ ${N(row.n, 'v', 1)}`)}</button><button class="lnk" data-act="h-other">${L('J’en ai appris un autre nombre', 'حفظتُ عددًا آخر')}</button>${row.from > m.a ? `<p class="tip">${L(`Astuce${NB}: récite d’abord les versets d’hier, puis répète chaque nouveau verset 5 fois.`, G('نصيحة: سمّعي أولًا آيات الأمس، ثم كرّري كل آية جديدة 5 مرات.', 'نصيحة: سمّع أولًا آيات الأمس، ثم كرّر كل آية جديدة 5 مرات.'))}</p>` : ''}`);
  } else if (kind === 'rev') {
    sub = mFull(st)
      ? L('Révision de toute la sourate', 'مراجعة السورة كاملة')
      : L('Révision de tous tes versets', 'مراجعة كل آياتك');
    body = x.r
      ? `<p class="yay">${L(`Super révision${NB}!`, 'مراجعة رائعة!')}</p>${ro ? '' : `<button class="lnk" data-act="h-rev">${L('Annuler', 'إلغاء')}</button>`}`
      : ro
        ? `<p class="tip">${L('Ce jour-là, tu réviseras tout ce que tu as appris.', G('في ذلك اليوم ستراجعين كل ما حفظتِ.', 'في ذلك اليوم ستراجع كل ما حفظتَ.'))}</p>`
        : `<p class="msg">${L(`Récite du verset ${m.a} au verset ${m.b}.`, G(`سمّعي من الآية ${m.a} إلى الآية ${m.b}.`, `سمّع من الآية ${m.a} إلى الآية ${m.b}.`))}</p><button class="btn" data-act="h-rev">${L('J’ai tout révisé', 'راجعتُ كل شيء')}</button>`;
  } else if (kind === 'shift') {
    sub = L('Centre de loisirs', 'مركز الترفيه');
    label = x.r ? L('Bonus', 'إضافي') : L('Pas aujourd’hui', 'ليس اليوم');
    body =
      `<p class="msg">${L(`Pas de nouveaux versets aujourd’hui${NB}: on décale au jour suivant.`, 'لا آيات جديدة اليوم: نؤجّلها إلى اليوم التالي.')}</p>` +
      (ro
        ? ''
        : quandMeme(x) +
          `<br><button class="lnk" data-act="h-other">${L('J’ai quand même appris des versets', 'حفظتُ آيات رغم ذلك')}</button>`);
  } else if (kind === 'rest') {
    sub = L('Jour de repos', 'يوم راحة');
    label = L('Repos', 'راحة');
    body =
      `<p class="msg">${L(`Profite bien de ta journée${NB}!`, G('استمتعي بيومك!', 'استمتع بيومك!'))}</p>` +
      (ro
        ? ''
        : plein
          ? quandMeme(x)
          : `<button class="lnk" data-act="h-other">${L('J’ai quand même appris des versets', 'حفظتُ آيات رغم ذلك')}</button>`);
  } else {
    sub = L('Rien de noté ce jour-là', 'لم يُسجَّل شيء في ذلك اليوم');
    body = `<p class="msg">${L('Si tu as appris des versets ce jour-là, note-les ici.', G('إذا حفظتِ آيات في ذلك اليوم، سجّليها هنا.', 'إذا حفظتَ آيات في ذلك اليوم، سجّلها هنا.'))}</p><button class="btn" data-act="h-other">${learnedBtn}</button>`;
  }
  // la récitation garde son certificat sous les yeux ; des versets notés se corrigent dans leur propre saisie ;
  // le jour d'une autre sourate n'a rien à modifier
  const modifier =
    edit || autre || kind === 'recit' ? '' : hs && x.n > 0 && kind !== 'rev' ? 'h-other' : 'pan-ouvre';
  return wrap('h', sub, body, done, label, modifier);
}
function pJ(d, P, ro) {
  const list = st.s.rev.l;
  if (!list.length)
    return wrap(
      'j',
      L('Aucune sourate choisie', 'لم تُختر أي سورة'),
      `<p class="msg">${L('Papa ou Maman va choisir tes sourates à réviser dans l’Espace parent.', 'سيختار بابا أو ماما سور المراجعة في ركن الوالدين.')}</p>`,
      false,
      L('Bientôt', 'قريبًا'),
    );
  const sel = ((st.d[d] || {}).j || []).filter(n => SCN[n - 1]),
    cnt = juzCount(st),
    Ln = list.length,
    nrev = list.filter(n => cnt[n]).length,
    done = sel.length > 0;
  const sub = done
    ? L(`${N(sel.length, 's')} ${pl(sel.length, 'révisée', 'révisées')}`, `راجعتُ ${N(sel.length, 's', 1)}`)
    : L(`Quelles sourates as-tu révisées${NB}?`, G('ما السور التي راجعتِها؟', 'ما السور التي راجعتَها؟'));
  const chips = sel
    .map(
      n =>
        `<span class="sc"><b class="ar" lang="ar">${SAR[n - 1]}</b><small>${esc(wj(SFR[n - 1]))}</small></span>`,
    )
    .join('');
  const cov =
    Ln <= 60
      ? `<div class="cov" style="grid-template-columns:repeat(${Ln},minmax(0,1fr));gap:${Ln > 40 ? 1 : 2}px" aria-hidden="true">${list.map(n => `<i class="${cnt[n] ? 'y' : ''}"></i>`).join('')}</div>`
      : `<div class="jb" aria-hidden="true"><i style="width:${Math.round((nrev / Ln) * 100)}%"></i></div>`;
  const body =
    (chips ? `<div class="scs">${chips}</div>` : '') +
    (ro
      ? ''
      : `<button class="btn" data-act="juz">${done ? L('Modifier mes sourates', 'تعديل سوري') : L('Choisir mes sourates', G('اختاري سورك', 'اختر سورك'))}</button>`) +
    cov +
    `<p class="covt">${L(`Pendant ce plan${NB}: ${nrev} ${pl(nrev, 'sourate révisée', 'sourates révisées')} sur ${Ln}`, `خلال هذه الخطة: راجعتُ ${nrev} من ${Ln}`)}</p>`;
  return wrap('j', sub, body, done);
}
function pL(d, P, ro) {
  const list = (st.d[d] || {}).l || [],
    gl = objectif(st, d),
    done = list.length >= gl;
  const sub = list.length
    ? L(`${list.length} sur ${N(gl, 'h')}`, `${list.length} من ${N(gl, 'h')}`)
    : L(
        `Quelles histoires as-tu lues sur Asafeer${NB}?`,
        G('ما القصص التي قرأتِها على أصافير؟', 'ما القصص التي قرأتَها على أصافير؟'),
      );
  const slots = `<div class="slots" aria-hidden="true">${Array.from({length: Math.max(gl, list.length)}, (_, i) => `<i class="${i < list.length ? 'y' : ''}"></i>`).join('')}</div>`;
  const items = list
    .map(
      (s, i) =>
        `<li><span dir="auto">${esc((s && s.t) || L(`Histoire ${i + 1}`, `قصة ${i + 1}`))}</span>${ro ? '' : `<button class="x" data-act="l-del" data-i="${i}" aria-label="${L('Retirer cette histoire', 'حذف هذه القصة')}">${ic('x')}</button>`}</li>`,
    )
    .join('');
  const form = ro
    ? ''
    : `<label class="lab" for="l-in">${L('Titre de l’histoire (en arabe ou en français)', 'عنوان القصة (بالعربية أو بالفرنسية)')}</label><div class="row"><input class="in" id="l-in" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${L('Écris le titre ici', G('اكتبي العنوان هنا', 'اكتب العنوان هنا'))}"><button class="addb" data-act="l-add">${L('Ajouter', 'إضافة')}</button></div>`;
  return wrap('l', sub, slots + (items ? `<ul class="lis">${items}</ul>` : '') + form, done);
}
function pE(d, P, ro) {
  const e = (st.d[d] || {}).e || {},
    p = Number(e.p) || 0,
    done = p > 0;
  const sub = done
    ? L(`${p} ${pl(p, 'page écrite', 'pages écrites')}`, `كتبتُ ${N(p, 'p', 1)}`)
    : L(`Combien de pages as-tu écrites${NB}?`, G('كم صفحة كتبتِ؟', 'كم صفحة كتبتَ؟'));
  const btns = [1, 2, 3]
    .map(
      n =>
        `<button class="pgb" data-act="e-p" data-n="${n}" aria-pressed="${p === n}" ${ro ? 'disabled' : ''}><b>${n}</b><small>${L(pl(n, 'page', 'pages'), ['صفحة', 'صفحتان', 'صفحات'][n - 1])}</small></button>`,
    )
    .join('');
  return wrap(
    'e',
    sub,
    `<div class="pgs">${btns}</div><label class="lab" for="e-b">${L(`Dans quel livre${NB}?`, 'في أي كتاب؟')}</label><input class="in" id="e-b" dir="auto" maxlength="60" autocomplete="off" value="${esc(e.b || '')}" placeholder="${L('Le nom du livre', 'اسم الكتاب')}" ${ro ? 'disabled' : ''}>`,
    done,
  );
}
const subA = dn =>
  dn
    ? L(`Bien joué, well done${NB}!`, `${G('أحسنتِ', 'أحسنتَ')}، well done!`)
    : L(`Qu’as-tu pratiqué sur Preply${NB}?`, G('على ماذا تدرّبتِ في Preply؟', 'على ماذا تدرّبتَ في Preply؟'));
function pA(d, P, ro) {
  const a = (st.d[d] || {}).a || {},
    k = a.k || [],
    done = isDone(st, d, 'a');
  const chips = EN.map(
    ([id]) =>
      `<button class="chip" data-act="a-k" data-k="${id}" aria-pressed="${k.includes(id)}" ${ro ? 'disabled' : ''}>${enL(id)}</button>`,
  ).join('');
  const mins = MINS.map(
    mn =>
      `<button class="chip" data-act="a-m" data-m="${mn}" aria-pressed="${a.m === mn}" ${ro ? 'disabled' : ''}>${L(`${mn} min`, N(mn, 'mn'))}</button>`,
  ).join('');
  return wrap(
    'a',
    subA(done),
    `<div class="chips">${chips}</div><label class="lab" for="a-n">${L('Les règles ou les mots que j’ai pratiqués', 'القواعد أو الكلمات التي تدرّبتُ عليها')}</label><textarea class="in ta" id="a-n" dir="auto" rows="2" maxlength="300" placeholder="${L('Par exemple : the colours, to be, les jours de la semaine', 'مثلًا: the colours، to be، أيام الأسبوع')}" ${ro ? 'disabled' : ''}>${esc(a.n || '')}</textarea><p class="lab">${L(`Combien de temps${NB}?`, 'كم من الوقت؟')}</p><div class="chips">${mins}</div>`,
    done,
  );
}
function pX(d, P, ro, id) {
  const c = st.s.cust[id] || {},
    v = ((st.d[d] || {}).x || {})[id] || {},
    done = !!v.k;
  const sub = done
    ? L(`Bravo, c’est fait${NB}!`, `${G('أحسنتِ', 'أحسنتَ')}، تمّ!`)
    : L('Appuie quand c’est fait', G('اضغطي عندما تنجزينها', 'اضغط عندما تنجزها'));
  let body = ro
    ? `<p class="tip">${L('C’est prévu pour ce jour-là.', 'هذا مخطط لذلك اليوم.')}</p>`
    : done
      ? `<p class="yay">${L(`Super${NB}!`, 'رائع!')}</p><button class="lnk" data-act="x-k" data-id="${esc(id)}">${L('Je ne l’ai pas encore fait', 'لم أنجزها بعد')}</button>`
      : `<button class="btn" data-act="x-k" data-id="${esc(id)}">${L('Je l’ai fait', 'أنجزتُها')}</button>`;
  if (c.lg && !ro)
    body += `<p class="lab">${L('Temps passé', 'الوقت المستغرق')}</p><div class="chips">${MINS.map(
      mn =>
        `<button class="chip" data-act="x-m" data-id="${esc(id)}" data-m="${mn}" aria-pressed="${v.m === mn}">${L(`${mn} min`, N(mn, 'mn'))}</button>`,
    ).join('')}</div>`;
  if (c.note)
    body += `<label class="lab" for="xn-${esc(id)}">${L('Ce que j’ai fait (facultatif)', 'ماذا فعلتُ (اختياري)')}</label><textarea class="in ta" id="xn-${esc(id)}" data-xn="${esc(id)}" dir="auto" rows="2" maxlength="200" ${ro ? 'disabled' : ''}>${esc(v.n || '')}</textarea>`;
  return wrap(id, sub, body, done);
}
const PAN = {h: pH, j: pJ, l: pL, e: pE, a: pA};
export function refresh(P, ds) {
  if (ui.view !== 'aujourdhui') return;
  ds.on.forEach(id => {
    const el = $('#pan-' + id);
    if (!el) return;
    const dn = ds.done.includes(id);
    el.classList.toggle('done', dn);
    if (id !== 'h') {
      const s = el.querySelector('.st');
      if (s) s.innerHTML = (dn ? ic('check') : '') + stLabel(dn);
    }
  });
  const sa = $('#sub-a');
  if (sa) sa.textContent = subA(ds.done.includes('a'));
  const f = $('#dflower');
  if (f) f.innerHTML = flower(ui.day, P);
  const c = $('#dcount');
  if (c) c.textContent = countText(ds);
  starPill(P);
}
