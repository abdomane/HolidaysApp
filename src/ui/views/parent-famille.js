/* Espace parent : malus, défis, famille. */
import {add, span, today} from '../../core/dates.js';
import {L, isoler} from '../../i18n/langue.js';
import {avisTraduction, champsNom} from '../components/champs-nom.js';
import {choixCoefficient} from '../components/coefficient.js';
import {MAL0} from '../../data/malus-defaut.js';
import {IDS} from '../../data/programme.js';
import {N} from '../../i18n/nombres.js';
import {dLow, hm} from '../../i18n/dates.js';
import {st, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {
  dfDetail,
  dfTitle,
  famKid,
  famKids,
  malName,
  malusList,
  malusRetire,
  malusSum,
  mv,
  unite,
} from '../../regles/famille.js';
import {tName} from '../../regles/taches.js';
import {SY, liee} from '../../sync/famille.js';
import {OUVERT, suivi} from '../../sync/supabase/suivi.js';

const stpX = (act, label, val, lo, hi) =>
  `<div class="kv"><span>${label}</span><div class="stp"><button data-act="${act}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${val <= lo ? 'disabled' : ''}>−</button><output>${val}</output><button data-act="${act}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${val >= hi ? 'disabled' : ''}>+</button></div></div>`;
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
/* Un malus se donne aux enfants de sa famille, jamais à ceux de la grande famille. */
export function malusCard() {
  const fk = famKids().filter(f => f.fa);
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
    ${choixCoefficient({nom: 'mco', valeur: store.mco.c})}
    ${fk.length > 1 ? `<div class="kidrow">${fk.map(f => `<button class="kch${f.gid === g ? ' on' : ''}" data-act="mk" data-g="${f.gid}" style="--km:${f.c}" aria-pressed="${f.gid === g}"><span class="av">${esc(f.i)}</span>${esc(f.n)}</button>`).join('')}</div>` : ''}
    <p class="lab">${L(`Donner un malus à ${nm}`, `إعطاء خصم إلى ${nm}`)}</p>
    <div class="mtl">${store.mty.map(m => `<button class="mtb" data-act="mal-add" data-id="${esc(m.id)}">${esc(malName(m))} <b>${isoler(`−${m.v}`)}</b></button>`).join('')}</div>
    <h3 class="h3">${L(`Historique de ${nm}`, `سجل ${nm}`)}</h3>
    ${list.length ? list.map(e => `<div class="mh"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé', '، تم تداركه') : ''}</small></span><b class="mv">${isoler(`−${mv(e)}`)}</b><button class="btn2" data-act="mal-r" data-g="${g}" data-id="${e.id}">${e.r ? L('Annuler le rattrapage', 'إلغاء التدارك') : L('Rattrapé', 'تم تداركه')}</button><button class="x" data-act="mal-del" data-g="${g}" data-id="${e.id}" aria-label="${L('Supprimer ce malus', 'حذف هذا الخصم')}">${ic('x')}</button></div>`).join('') + `<p class="small" style="margin-top:8px">${totalDesMalus(g)}</p>` : `<p class="small">${L('Aucun malus pour l’instant.', 'لا توجد خصومات حاليًا.')}</p>`}
    <details class="pick" id="mt-pick"${ui.mtOpen ? ' open' : ''}><summary>${L('Modifier la liste des malus', 'تعديل قائمة الخصومات')}</summary>${commune}${avisTraduction()}<div class="prws">${store.mty.map(m => `<div class="prw">${champsNom('mt', m, MAL0, 50, `mtt-${esc(m.id)}`)}<div class="stp"><button data-act="mt-v" data-id="${esc(m.id)}" data-v="-1" aria-label="${L('Une étoile de moins', 'نجمة أقل')}" ${m.v <= 1 ? 'disabled' : ''}>−</button><output>${m.v}</output><button data-act="mt-v" data-id="${esc(m.id)}" data-v="1" aria-label="${L('Une étoile de plus', 'نجمة أكثر')}" ${m.v >= 20 ? 'disabled' : ''}>+</button></div><button class="x" data-act="mt-del" data-id="${esc(m.id)}" aria-label="${L('Retirer ce malus de la liste', 'إزالة هذا الخصم من القائمة')}" ${store.mty.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div><button class="btn2" data-act="mt-add">${L('Ajouter un type de malus', 'إضافة نوع خصم')}</button></details></div>`;
}
export function dfDraft() {
  const fk = famKids(),
    T = today();
  const D = (ui.df ||= {
    ty: 'c',
    m: '',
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
  if (!D.o) {
    /* ce qu'un enfant peut faire en un jour : à ajuster par le parent */
    const parJour = {h: st.s.per, j: 20, l: st.s.goal}[D.m] || 1;
    D.o = Math.max(2, Math.round(0.6 * parJour * Math.max(1, D.k.length) * span(D.d1, D.d2).length));
  }
  return D;
}
const ceQuiCompte = m =>
  ({
    h: L(
      'On compte les versets appris pendant le défi. Le plus grand nombre gagne.',
      'تُحتسب الآيات المحفوظة خلال التحدي. ويفوز صاحب العدد الأكبر.',
    ),
    j: L(
      'On compte les versets des sourates révisées. Une sourate révisée deux jours compte deux fois.',
      'تُحتسب آيات السور التي تمت مراجعتها. والسورة التي تُراجع في يومين تُحتسب مرتين.',
    ),
    l: L(
      'On compte les histoires lues pendant le défi. Le plus grand nombre gagne.',
      'تُحتسب القصص المقروءة خلال التحدي. ويفوز صاحب العدد الأكبر.',
    ),
  })[m] ||
  L(
    'On compte les jours où cette mission est faite, parmi ceux où elle est demandée.',
    'تُحتسب الأيام التي أُنجزت فيها هذه المهمة، من بين الأيام التي تُطلب فيها.',
  );
const objectifEnsemble = u =>
  ({
    v: L('Objectif : versets à réunir ensemble', 'الهدف: عدد الآيات المطلوب معًا'),
    h: L('Objectif : histoires à lire ensemble', 'الهدف: عدد القصص المطلوب معًا'),
    d: L('Objectif : jours réussis à réunir ensemble', 'الهدف: عدد الأيام الناجحة المطلوب معًا'),
  })[u] || L('Objectif : fleurs à réunir ensemble', 'الهدف: عدد الزهرات المطلوب معًا');
export function defisCard() {
  const D = dfDraft(),
    fk = famKids(),
    dfs = Object.values(store.fam.defis)
      .filter(d => !d.x)
      .sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
  const row = df =>
    `<div class="dfrow"><span><b>${esc(dfTitle(df))}</b><small>${esc(dfDetail(df))}</small><small>${esc(df.k.map(g => famKid(g).n).join(L(', ', '، ')))}${L(' : ', ': ')}${df.fin ? L('terminé', 'انتهى') : L('en cours', 'جارٍ')}</small>${df.au ? `<small>${L('Créé par une autre famille', 'أنشأته عائلة أخرى')}</small>` : ''}</span><span>${df.au || df.fin ? '' : `<button class="btn2" data-act="df-close" data-id="${df.id}">${L('Clôturer', 'إنهاء')}</button>`}${df.au ? '' : `<button class="x" data-act="df-del" data-id="${df.id}" aria-label="${L('Supprimer ce défi', 'حذف هذا التحدي')}">${ic('x')}</button>`}</span></div>`;
  return `<div class="card wide" id="c-defis"><h2>${L('Compétitions et défis', 'المسابقات والتحديات')}</h2>
    <p class="lead2">${L('Classement juste : chaque enfant est jugé sur le pourcentage de son propre programme réalisé, un petit peut donc battre un grand. Défi d’équipe : les enfants additionnent leurs fleurs (journées complètes) pour atteindre un objectif commun.', 'الترتيب العادل: يُحسب كل طفل حسب نسبة ما أنجزه من برنامجه، فيمكن للصغير أن يتفوق على الكبير. تحدي الفريق: يجمع الأطفال زهراتهم (الأيام المكتملة) لبلوغ هدف مشترك.')}</p>
    ${dfs.map(row).join('')}
    <h3 class="h3">${L('Nouveau défi', 'تحدٍّ جديد')}</h3>
    <div class="seg2" role="radiogroup" aria-label="${L('Type de défi', 'نوع التحدي')}"><label><input type="radio" name="df-ty" value="c" ${D.ty === 'c' ? 'checked' : ''}><span>${L('Classement juste', 'ترتيب عادل')}</span></label><label><input type="radio" name="df-ty" value="e" ${D.ty === 'e' ? 'checked' : ''}><span>${L('Défi d’équipe', 'تحدي الفريق')}</span></label></div>
    <label class="lab" for="df-m">${L('Ce qui compte', 'ما يُحتسب')}</label><select class="in" id="df-m">
      <option value="">${L('Toutes les missions du jour', 'كل مهام اليوم')}</option>
      ${IDS.map(id => `<option value="${id}"${D.m === id ? ' selected' : ''}>${esc(tName(id))}</option>`).join('')}
    </select>
    ${D.m ? `<p class="small">${ceQuiCompte(D.m)}</p>` : ''}
    <label class="lab" for="df-t">${L('Nom du défi', 'اسم التحدي')}</label><input class="in" id="df-t" dir="auto" maxlength="60" autocomplete="off" value="${esc(D.t)}" placeholder="${esc(dfTitle({ty: D.ty, m: D.m}))}">
    <div class="two"><div><label class="lab" for="df-d1">${L('Début', 'البداية')}</label><input class="in" type="date" id="df-d1" value="${D.d1}"></div><div><label class="lab" for="df-d2">${L('Fin', 'النهاية')}</label><input class="in" type="date" id="df-d2" value="${D.d2}"></div></div>
    <p class="lab" id="df-kl">${L('Enfants qui participent', 'الأطفال المشاركون')}</p><div class="chk2" role="group" aria-labelledby="df-kl">${fk.map(f => `<label style="--km:${f.c}"><input type="checkbox" name="df-k" value="${f.gid}" ${D.k.includes(f.gid) ? 'checked' : ''}><span><span class="av">${esc(f.i)}</span>${esc(f.n)}</span></label>`).join('')}</div>
    <p class="small" style="margin-top:8px">${L('Choisissez des enfants de niveau proche.', 'اختاروا أطفالًا من مستوى متقارب.')}</p>
    ${liee() ? '' : `<p class="small" style="margin-top:8px">${L('Les enfants qui ont leur propre tablette apparaîtront ici une fois les tablettes reliées (carte « Suivi à distance »).', 'سيظهر هنا الأطفال الذين لديهم لوحاتهم الخاصة بعد ربط اللوحات (بطاقة «المتابعة عن بُعد»).')}</p>`}
    ${D.ty === 'e' ? stpX('df-o', objectifEnsemble(unite(D)), D.o, 1, 99999) : ''}
    ${stpX('df-b', D.ty === 'e' ? L('Étoiles bonus pour chacun si le défi est réussi', 'نجوم إضافية لكل واحد إذا نجح التحدي') : L('Étoiles bonus pour le gagnant', 'نجوم إضافية للفائز'), D.b, 0, 100)}
    <label class="lab" for="df-pr">${L('Récompense (facultatif)', 'المكافأة (اختياري)')}</label><input class="in" id="df-pr" dir="auto" maxlength="80" autocomplete="off" value="${esc(D.pr)}" placeholder="${L('Par exemple : choisir la sortie du week-end', 'مثلًا: اختيار نزهة عطلة نهاية الأسبوع')}">
    <button class="btn2 main" data-act="df-add" style="margin-top:14px">${L('Lancer le défi', 'إطلاق التحدي')}</button></div>`;
}
/* Les enfants que cette tablette voit en ligne. Les tablettes se relient dans la carte « Suivi à distance ». */
export function famCard() {
  if (!OUVERT) return '';
  const titre = `<h2>${L('Défis entre tablettes', 'التحديات بين اللوحات')}</h2>`;
  if (!liee())
    return `<div class="card wide" id="c-fam">${titre}<p class="lead2">${L(
      'Pour un défi entre enfants qui ont chacun leur tablette, reliez chaque tablette avec un code (carte « Suivi à distance »). Pour jouer avec des cousins, ouvrez « Grande famille » sur votre téléphone.',
      'لتحدٍّ بين أطفال لكل منهم لوحته، اربطوا كل لوحة برمز (بطاقة «المتابعة عن بُعد»). وللعب مع أبناء العم والخال، افتحوا «العائلة الكبيرة» على هاتفكم.',
    )}</p></div>`;
  const ici = new Set(store.kids.map(k => k.gid));
  const enfant = f =>
    `<span class="kch" style="--km:${f.c}"><span class="av">${esc(f.i)}</span>${esc(f.n)}${ici.has(f.gid) ? `<small>${L('sur cette tablette', 'على هذه اللوحة')}</small>` : ''}</span>`;
  const groupe = (nom, enfants) =>
    enfants.length
      ? `<p class="lab">${nom}</p><div class="kidrow">${enfants.map(enfant).join('')}</div>`
      : '';
  const fk = famKids();
  const etat =
    SY.ok === false
      ? `<p class="warn">${L('Pas de connexion pour l’instant : les scores partiront dès le retour d’Internet.', 'لا يوجد اتصال حاليًا: ستُرسَل النتائج عند عودة الإنترنت.')}</p>`
      : `<p class="okm">${SY.last ? L(`Dernière mise à jour à ${hm(SY.last)}.`, `آخر تحديث: ${hm(SY.last)}.`) : L('Mise à jour en cours…', 'جارٍ التحديث…')}</p>`;
  return `<div class="card wide" id="c-fam">${titre}${etat}
    ${groupe(
      L('Votre famille', 'عائلتكم'),
      fk.filter(f => f.fa),
    )}
    ${groupe(
      L('Grande famille', 'العائلة الكبيرة'),
      fk.filter(f => !f.fa),
    )}
    <button class="btn2" data-act="fam-sync">${L('Synchroniser maintenant', 'مزامنة الآن')}</button></div>`;
}
