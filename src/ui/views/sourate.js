/* Écran Ma sourate. */
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {today} from '../../core/dates.js';
import {G, L} from '../../i18n/langue.js';
import {N, pl} from '../../i18n/nombres.js';
import {dLong, dLow, fmt} from '../../i18n/dates.js';
import {$, $$} from '../dom.js';
import {has} from '../../state/enfant.js';
import {st} from '../../state/store.js';
import {ui} from '../../state/interface.js';
import {NB, esc, wj} from '../../core/texte.js';
import {sName} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {mTitle, vv} from '../../regles/libelles.js';
import {TT, learned, mFull, mine} from '../../core/memorisation.js';
import {necklace} from '../components/dessins.js';
import {badge} from '../components/badge.js';
import {openSheet} from '../components/fenetres.js';
import {parSourate} from '../../core/plans.js';

function certHTML(r, main) {
  const c = SCN[r.n - 1],
    full = r.a === 1 && r.b === c,
    nm = st.s.name.trim() || L(G('Notre championne', 'Notre champion'), G('بطلتنا', 'بطلنا'));
  const txt = L(
    `<b>${esc(nm)}</b> a mémorisé ${full ? `les ${c} versets de la sourate ${esc(wj(SFR[r.n - 1]))}` : `les versets ${r.a} à ${r.b} de la sourate ${esc(wj(SFR[r.n - 1]))}`} et ${full ? 'l’a récitée' : 'les a récités'} ${esc(dLow(r.d))}.`,
    G(
      `حفظت <b>${esc(nm)}</b> ${full ? `سورة ${SAR[r.n - 1]} كاملة (${N(c, 'v')})` : `الآيات من ${r.a} إلى ${r.b} من سورة ${SAR[r.n - 1]}`} وسمّعتها يوم ${esc(dLow(r.d))}.`,
      `حفظ <b>${esc(nm)}</b> ${full ? `سورة ${SAR[r.n - 1]} كاملة (${N(c, 'v')})` : `الآيات من ${r.a} إلى ${r.b} من سورة ${SAR[r.n - 1]}`} وسمّعها يوم ${esc(dLow(r.d))}.`,
    ),
  );
  return `<div class="cert"${main ? ' id="cert"' : ''}><div class="crn">${ic('crown')}</div><p class="ar" lang="ar">سورة ${SAR[r.n - 1]}</p><h3>${L('Certificat de mémorisation', 'شهادة حفظ')}</h3><p>${txt}</p><p class="mash">${L(`Machallah, bravo${NB}!`, 'ما شاء الله، تبارك الله!')}</p></div>`;
}
const enPartie = r => L(`Récitée en partie : ${vv(r.a, r.b)}`, `سُمّع جزء منها: ${vv(r.a, r.b)}`);
/* Les sourates récitées, une fois chacune : le badge ouvre ses certificats. */
function mesSourates() {
  const badges = parSourate(st)
    .map(({n, acquise, connue, r}) => {
      const etat = connue
        ? L('Déjà connue', 'محفوظة من قبل')
        : acquise
          ? L('Acquise', 'محفوظة')
          : enPartie(r[0]);
      /* jamais récitée ici : pas de certificat, donc rien à ouvrir */
      if (!r.length)
        return `<li><div class="sou">
        ${badge({ok: true, col: 'gold', icn: 'crown'}, 68)}<b>${esc(sName(n))}</b><small>${etat}</small></div></li>`;
      return `<li><button class="sou" data-act="sou" data-n="${n}" aria-haspopup="dialog">
        ${badge({ok: acquise, col: 'gold', icn: 'crown'}, 68)}<b>${esc(sName(n))}</b><small>${etat}</small></button></li>`;
    })
    .join('');
  return (
    badges && `<div class="card"><h2>${L('Mes sourates', 'سوري')}</h2><ul class="mes">${badges}</ul></div>`
  );
}
export function ouvrirSourate(n) {
  const s = parSourate(st).find(x => x.n === n);
  if (s)
    openSheet(`<h2 id="sht">${L('Sourate ', 'سورة ')}${esc(sName(n))}</h2>
      <div class="side">${s.r.map(r => certHTML(r)).join('')}</div>`);
}
function boutonPlanning(jours) {
  const texte = ui.plOuvert
    ? L('Réduire le planning', 'عرض أقل')
    : L(`Voir tout le planning (${jours})`, `عرض البرنامج كاملًا (${jours})`);
  return `<button class="btn2" data-act="pl-tout" aria-controls="hs-tl"
    aria-expanded="${ui.plOuvert}">${texte}</button>`;
}
/* Le titre et la phrase, dans le bandeau. Le Jardin et la Sourate gardent la même hauteur : chacun réserve aussi, sans
   le montrer, la place des textes de l'autre. */
export function titresJumeaux() {
  const m = st.s.mem,
    T = TT(st);
  $('#hs-t').textContent = mTitle();
  $('#hs-sub').textContent = L(
    (mFull(st) ? `${T} versets` : `Versets ${m.a} à ${m.b}`) + `${NB}: une perle par verset appris.`,
    (mFull(st) ? N(T, 'v') : `الآيات ${m.a} إلى ${m.b}`) + ': لؤلؤة لكل آية محفوظة.',
  );
  const bandes = $$('.jum');
  bandes.forEach((bande, i) =>
    [...bandes[1 - i].firstElementChild.children].forEach((texte, j) => {
      bande.lastElementChild.children[j].textContent = has('h') ? texte.textContent : '';
    }),
  );
}
export function renderHashr(P) {
  const Lr = learned(st),
    T = TT(st),
    m = st.s.mem,
    Td = today();
  $('#hs-ar').textContent = 'سورة ' + SAR[m.n - 1];
  /* le collier est le badge de la sourate du plan */
  const recitee = st.rec && st.rec.a === 1 && st.rec.b === SCN[m.n - 1];
  $('#hs-etat').innerHTML = recitee
    ? `${ic('check')}${L('Acquise', 'محفوظة')}`
    : st.rec
      ? enPartie(st.rec)
      : L(`En cours : ${N(Lr, 'v')} sur ${T}`, `قيد الحفظ: ${Lr} من ${T}`);
  $('#hs-mes').innerHTML = mesSourates();
  titresJumeaux();
  necklace($('#neck2'), true);
  const left = P.rows.filter(r => r.planned && r.kind === 'learn').length;
  $('#hs-figs').innerHTML =
    `<div class="fig"><b>${Lr}<small>/${T}</small></b><span>${L(pl(Lr, 'verset appris', 'versets appris'), 'الآيات المحفوظة')}</span></div><div class="fig"><b>${left}</b><span>${L(pl(left, 'jour pour apprendre', 'jours pour apprendre'), 'أيام الحفظ المتبقية')}</span></div>` +
    (P.rec.length
      ? `<div class="fig"><b>${esc(fmt(P.rec[0], {day: 'numeric', month: 'short'}))}</b><span>${st.rec ? L('sourate récitée, machallah', 'تمّ التسميع، ما شاء الله') : L(`récitation, ${fmt(P.rec[0], {weekday: 'long'})}`, `التسميع يوم ${fmt(P.rec[0], {weekday: 'long'})}`)}</span></div>`
      : '');
  /* replié : seulement la ligne d'aujourd'hui, ou la prochaine */
  const ici = P.rows.find(r => r.d >= Td),
    lignes = ui.plOuvert ? P.rows : P.rows.filter(r => r === ici);
  const items = lignes
    .map(r => {
      const xd = st.d[r.d],
        x = mine(st, xd) ? xd.h : {},
        isT = r.d === Td;
      let txt = '',
        ok = false;
      if (r.kind === 'learn') {
        txt = vv(r.from, r.to) + (r.planned ? '' : L(' appris', ' (محفوظة)'));
        ok = !r.planned;
      } else if (r.kind === 'rev') {
        txt = L('Révision de tous tes versets', 'مراجعة كل آياتك');
        ok = !!x.r;
      } else if (r.kind === 'shift') {
        txt = L('Pas de nouveaux versets, on décale', 'لا آيات جديدة، نؤجّل');
        ok = !!x.r;
      } else if (r.kind === 'rest') txt = L('Repos', 'راحة');
      else if (r.kind === 'missed') txt = L('Rien de noté', 'لم يُسجَّل شيء');
      else if (r.kind === 'zero') txt = L('Pas de nouveaux versets', 'لا آيات جديدة');
      else if (r.kind === 'recit') {
        txt = L('Récitation devant Papa ou Maman', 'التسميع أمام بابا أو ماما');
        ok = !!st.rec;
      }
      const cdl = (r.type === 'c' || r.type === 'd') && r.kind !== 'recit';
      return `<li class="${isT ? 'now' : ''}${r.kind === 'recit' ? ' rc' : ''}"><span class="dot${ok ? ' y' : ''}"></span><div><b>${esc(dLong(r.d))}</b>${isT ? `<span class="bd now">${L('Aujourd’hui', 'اليوم')}</span>` : ''}${cdl ? `<span class="bd">${L('Centre de loisirs', 'مركز الترفيه')}</span>` : ''}<p>${esc(txt)}</p></div>${ok ? `<span class="ck">${ic('check')}</span>` : ''}</li>`;
    })
    .join('');
  const warn =
    P.left > 0
      ? `<p class="warn">${L(`Il reste ${N(P.left, 'v')} sans jour prévu avant la récitation. Papa ou Maman peut ajuster le planning dans l’Espace parent.`, `بقي ${N(P.left, 'v')} بلا يوم مخطط قبل التسميع. يمكن لبابا أو ماما تعديل البرنامج في ركن الوالدين.`)}</p>`
      : '';
  const how = `<div class="card"><h2>${L(`Comment ça marche${NB}?`, 'كيف يعمل؟')}</h2><ol class="steps2"><li>${L(`Chaque jour, apprends tes nouveaux versets${NB}: ils s’allument en perles.`, G('كل يوم، احفظي آياتك الجديدة: تضيء لآلئ.', 'كل يوم، احفظ آياتك الجديدة: تضيء لآلئ.'))}</li><li>${L('Les jours de centre de loisirs, tu en apprends moins, ou on décale au lendemain.', G('في أيام مركز الترفيه، تحفظين أقل، أو نؤجّل إلى الغد.', 'في أيام مركز الترفيه، تحفظ أقل، أو نؤجّل إلى الغد.'))}</li><li>${L(`Quand les ${T} perles brillent, tu révises tous tes versets chaque jour.`, G(`عندما تلمع كل اللآلئ (${T})، تراجعين كل آياتك يوميًا.`, `عندما تلمع كل اللآلئ (${T})، تراجع كل آياتك يوميًا.`))}</li><li>${L('Le dernier week-\u2060end, tu récites ta sourate à Papa ou Maman et tu gagnes ta couronne.', G('في آخر عطلة نهاية أسبوع، تسمّعين سورتك لبابا أو ماما وتربحين تاجك.', 'في آخر عطلة نهاية أسبوع، تسمّع سورتك لبابا أو ماما وتربح تاجك.'))}</li></ol></div>`;
  $('#hs-body').innerHTML =
    `<div class="hsg"><div class="card"><h2>${L('Mon planning', 'برنامجي')}</h2>${warn}<ol class="tl" id="hs-tl">${items}</ol>${P.rows.length > 1 ? boutonPlanning(N(P.rows.length, 'd')) : ''}</div><div class="side">${st.rec ? certHTML(st.rec, true) : ''}${how}</div></div>`;
}
