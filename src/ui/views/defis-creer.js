/* Les défis : la liste, et le formulaire pour en créer un. Sur le téléphone du parent, ou dans l'espace parent d'une
   tablette seule ; une tablette reliée ne fait que les montrer. */
import {add, span, today} from '../../core/dates.js';
import {NB, esc} from '../../core/texte.js';
import {IDS} from '../../data/programme.js';
import {L} from '../../i18n/langue.js';
import {defisConnus, dfDetail, dfTitle, famKid, famKids, unite} from '../../regles/famille.js';
import {tName} from '../../regles/taches.js';
import {ui} from '../../state/interface.js';
import {st, store} from '../../state/store.js';
import {liee} from '../../sync/famille.js';
import {ic} from '../icones.js';

const peutCreer = () => !!ui.fa || !liee();
/* Un défi sans aucun enfant relié n'existe que sur cette tablette : il se clôture et se supprime ici. */
const modifiable = df =>
  !df.au && (peutCreer() || !df.k.some(g => liee().enfants.includes(g) || store.fam.enfants[g]));
/* Les groupes où la famille est acceptée : sur le téléphone seulement. */
const groupes = () => (ui.fa?.lu?.gf?.groupes || []).filter(g => g.etat === 'membre');
export const nomGroupe = g => g?.nom || L('Groupe', 'المجموعة');
const nomDuGroupe = id => nomGroupe(groupes().find(g => g.id === id));
/* Les enfants qu'un défi peut réunir : ceux de la famille, ou ceux partagés dans le groupe. */
const candidats = gr => famKids().filter(f => (gr ? f.gr.includes(gr) : f.fa));
export const ENFANTS_A_VENIR = () =>
  L(
    'Vos enfants apparaîtront ici après la prochaine connexion de leur tablette.',
    'سيظهر أطفالكم هنا بعد الاتصال القادم للوحتهم.',
  );
const sansEnfant = gr =>
  gr
    ? L(
        'Aucun enfant partagé dans ce groupe. Ouvrez « Groupes » pour en partager.',
        'لا يوجد أطفال مشاركون في هذه المجموعة. افتحوا «المجموعات» لإضافتهم.',
      )
    : ENFANTS_A_VENIR();
const SUR_LE_TELEPHONE = () =>
  L(
    'Les défis se créent sur le téléphone des parents : « Je suis un parent », puis « Défis ».',
    'تُنشأ التحديات من هاتف الوالدين: «أنا من الوالدين» ثم «التحديات».',
  );
/* « Avec qui » : la famille, ou un seul groupe. */
function avecQui(choisi) {
  const liste = groupes();
  if (!liste.length) return '';
  const option = ({id, nom}) =>
    `<label><input type="radio" name="df-gr" value="${esc(id)}" ${id === choisi ? 'checked' : ''}><span>${esc(nom)}</span></label>`;
  const aide = choisi
    ? L('Seules les familles de ce groupe verront ce défi.', 'لن ترى هذا التحدي إلا عائلات هذه المجموعة.')
    : L('Aucune autre famille ne verra ce défi.', 'لن ترى أي عائلة أخرى هذا التحدي.');
  const choix = [
    {id: '', nom: L('Ma famille seulement', 'عائلتي فقط')},
    ...liste.map(g => ({id: g.id, nom: nomGroupe(g)})),
  ];
  return `<p class="lab" id="df-grl">${L('Avec qui', 'مع من؟')}</p>
    <div class="dfgr" role="radiogroup" aria-labelledby="df-grl">${choix.map(option).join('')}</div>
    <p class="small">${aide}</p>`;
}
const stpX = (act, label, val, lo, hi) =>
  `<div class="kv"><span>${label}</span><div class="stp"><button data-act="${act}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${val <= lo ? 'disabled' : ''}>−</button><output>${val}</output><button data-act="${act}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${val >= hi ? 'disabled' : ''}>+</button></div></div>`;
export function dfDraft() {
  const T = today(),
    seul = !ui.fa; // une tablette : le plan de l'enfant affiché donne la fin et les quantités de départ
  const D = (ui.df ||= {
    gr: '',
    ty: 'c',
    m: '',
    t: '',
    d1: T,
    d2: seul && st.s.end > T ? st.s.end : add(T, 13),
    k: [],
    seen: [],
    pr: '',
    b: 10,
    o: 0,
    oT: 0,
  });
  if (!groupes().some(g => g.id === D.gr)) D.gr = '';
  const fk = candidats(D.gr);
  /* en famille, tous sont cochés d'avance ; dans un groupe, le parent choisit des enfants de niveau proche */
  for (const f of fk)
    if (!D.seen.includes(f.gid)) {
      D.seen.push(f.gid);
      if (!D.gr && D.k.length < 8) D.k.push(f.gid);
    }
  D.k = D.k.filter(g => fk.some(f => f.gid === g));
  if (!D.o) {
    /* ce qu'un enfant peut faire en un jour : à ajuster par le parent */
    const parJour = {h: seul ? st.s.per : 3, j: 20, l: seul ? st.s.goal : 3}[D.m] || 1;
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
    fk = candidats(D.gr),
    creer = peutCreer(),
    dfs = Object.values(defisConnus())
      .filter(d => !d.x)
      .sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
  const row = df =>
    `<div class="dfrow"><span><b>${esc(dfTitle(df))}</b><small>${esc(dfDetail(df))}</small><small>${esc(df.k.map(g => famKid(g).n).join(L(', ', '، ')))}${L(' : ', ': ')}${df.fin ? L('terminé', 'انتهى') : L('en cours', 'جارٍ')}</small>${df.gr ? `<small>${L(`Groupe${NB}: `, 'المجموعة: ')}${esc(nomDuGroupe(df.gr))}</small>` : ''}${df.au ? `<small>${L('Créé par une autre famille', 'أنشأته عائلة أخرى')}</small>` : ''}</span><span>${!modifiable(df) || df.fin ? '' : `<button class="btn2" data-act="df-close" data-id="${df.id}">${L('Clôturer', 'إنهاء')}</button>`}${!modifiable(df) ? '' : `<button class="x" data-act="df-del" data-id="${df.id}" aria-label="${L('Supprimer ce défi', 'حذف هذا التحدي')}">${ic('x')}</button>`}</span></div>`;
  return `<div class="card wide" id="c-defis"><h2>${L('Compétitions et défis', 'المسابقات والتحديات')}</h2>
    <p class="lead2">${L('Classement juste : chaque enfant est jugé sur le pourcentage de son propre programme réalisé, un petit peut donc battre un grand. Défi d’équipe : les enfants additionnent leurs fleurs (journées complètes) pour atteindre un objectif commun.', 'الترتيب العادل: يُحسب كل طفل حسب نسبة ما أنجزه من برنامجه، فيمكن للصغير أن يتفوق على الكبير. تحدي الفريق: يجمع الأطفال زهراتهم (الأيام المكتملة) لبلوغ هدف مشترك.')}</p>
    ${dfs.map(row).join('')}
    ${creer ? formulaire(D, fk) : `<p class="okm">${SUR_LE_TELEPHONE()}</p>`}</div>`;
}
const formulaire = (D, fk) => `
    <h3 class="h3">${L('Nouveau défi', 'تحدٍّ جديد')}</h3>
    ${avecQui(D.gr)}
    <div class="seg2" role="radiogroup" aria-label="${L('Type de défi', 'نوع التحدي')}"><label><input type="radio" name="df-ty" value="c" ${D.ty === 'c' ? 'checked' : ''}><span>${L('Classement juste', 'ترتيب عادل')}</span></label><label><input type="radio" name="df-ty" value="e" ${D.ty === 'e' ? 'checked' : ''}><span>${L('Défi d’équipe', 'تحدي الفريق')}</span></label></div>
    <label class="lab" for="df-m">${L('Ce qui compte', 'ما يُحتسب')}</label><select class="in" id="df-m">
      <option value="">${L('Toutes les missions du jour', 'كل مهام اليوم')}</option>
      ${IDS.map(id => `<option value="${id}"${D.m === id ? ' selected' : ''}>${esc(tName(id))}</option>`).join('')}
    </select>
    ${D.m ? `<p class="small">${ceQuiCompte(D.m)}</p>` : ''}
    <label class="lab" for="df-t">${L('Nom du défi', 'اسم التحدي')}</label><input class="in" id="df-t" dir="auto" maxlength="60" autocomplete="off" value="${esc(D.t)}" placeholder="${esc(dfTitle({ty: D.ty, m: D.m}))}">
    <div class="two"><div><label class="lab" for="df-d1">${L('Début', 'البداية')}</label><input class="in" type="date" id="df-d1" value="${D.d1}"></div><div><label class="lab" for="df-d2">${L('Fin', 'النهاية')}</label><input class="in" type="date" id="df-d2" value="${D.d2}"></div></div>
    <p class="lab" id="df-kl">${L('Enfants qui participent', 'الأطفال المشاركون')}</p><div class="chk2" role="group" aria-labelledby="df-kl">${fk.length ? '' : `<p class="small">${sansEnfant(D.gr)}</p>`}${fk.map(f => `<label style="--km:${f.c}"><input type="checkbox" name="df-k" value="${f.gid}" ${D.k.includes(f.gid) ? 'checked' : ''}><span><span class="av">${esc(f.i)}</span>${esc(f.n)}</span></label>`).join('')}</div>
    <p class="small" style="margin-top:8px">${L('Choisissez des enfants de niveau proche.', 'اختاروا أطفالًا من مستوى متقارب.')}</p>
    ${ui.fa ? '' : `<p class="small" style="margin-top:8px">${L('Les enfants qui ont leur propre tablette apparaîtront ici une fois les tablettes reliées (carte « Suivi à distance »).', 'سيظهر هنا الأطفال الذين لديهم لوحاتهم الخاصة بعد ربط اللوحات (بطاقة «المتابعة عن بُعد»).')}</p>`}
    ${D.ty === 'e' ? stpX('df-o', objectifEnsemble(unite(D)), D.o, 1, 99999) : ''}
    ${stpX('df-b', D.ty === 'e' ? L('Étoiles bonus pour chacun si le défi est réussi', 'نجوم إضافية لكل واحد إذا نجح التحدي') : L('Étoiles bonus pour le gagnant', 'نجوم إضافية للفائز'), D.b, 0, 100)}
    <label class="lab" for="df-pr">${L('Récompense (facultatif)', 'المكافأة (اختياري)')}</label><input class="in" id="df-pr" dir="auto" maxlength="80" autocomplete="off" value="${esc(D.pr)}" placeholder="${L('Par exemple : choisir la sortie du week-end', 'مثلًا: اختيار نزهة عطلة نهاية الأسبوع')}">
    <button class="btn2 main" data-act="df-add" style="margin-top:14px">${L('Lancer le défi', 'إطلاق التحدي')}</button>`;
