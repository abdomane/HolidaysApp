/* Espace parent. */
import {poserPied} from './confidentialite.js';
import {carteDemenagement} from './demenagement.js';
import {SAR, SCN, SFR} from '../../data/sourates.js';
import {JUZ} from '../../data/juz.js';
import {CCOL} from '../../data/themes.js';
import {ICN} from '../../data/icones.js';
import {IDEAS, IDS, MAXV, MAX_RW, TYPES} from '../../data/programme.js';
import {iso, today} from '../../core/dates.js';
import {AR, G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {dLow, dShort} from '../../i18n/dates.js';
import {$, $$} from '../dom.js';
import {rng} from '../../core/outils.js';
import {st, store} from '../../state/store.js';
import {int} from '../../state/schema.js';
import {NB, esc, wj} from '../../core/texte.js';
import {piecesParMission} from '../../core/missions.js';
import {avisTraduction, champsNom} from '../components/champs-nom.js';
import {recitationAcquise} from '../../core/acquis.js';
import {attentes, enAttente as enAttenteDuParent} from '../../core/declaration.js';
import {ICONE_DE_DEPART, RW0} from '../../data/recompenses-defaut.js';
import {avisCodeChange, dernierChangement} from '../components/code-oublie.js';
import {champCode} from '../components/porte.js';
import {carteRapports, ligneRapports} from '../components/rapports.js';
import {boutonLangue} from '../components/drapeaux.js';
import {ill} from '../components/illustrations.js';
import {freeCol, rwName, tColor, tIcon, tName, tSub} from '../../regles/taches.js';
import {ic} from '../icones.js';
import {ui} from '../../state/interface.js';
import {has, initial, kidColor, kidName} from '../../state/enfant.js';
import {malusList} from '../../regles/famille.js';
import {mWhat, rName} from '../../regles/libelles.js';
import {TT} from '../../core/memorisation.js';
import {stars} from '../../regles/etoiles.js';
import {isApp, isFramed} from '../plateforme.js';
import {backupExtras} from '../restauration.js';
import {defisCard} from './defis-creer.js';
import {famCard, malusCard} from './parent-famille.js';
import {envoieEnLigne, suiviCard} from './parent-suivi.js';
import {carteTelephoneParent} from './mode-parent.js';
import {listesEnLigne} from './listes-en-ligne.js';
import {boutonFiche} from './fiche.js';
import {bonusDuParent} from './mots.js';
import {carteObjectif} from './objectif.js';
import {bilanDuTelephone, carteBilan, texteBilan} from './bilan.js';
import {plansCard} from './parent-plans.js';
import {carteDecor} from '../periode.js';
import {
  catalogueBonnesActions,
  catalogueHabitudes,
  attendReponse,
  demandesActions,
  lignesRecompenses,
  demandesHabitudes,
  demandesRecitation,
} from './pieces.js';
import {RUBRIQUES_ENFANT} from './rubriques.js';
import {enAttente} from '../../core/habitudes.js';
import {liste, termine} from '../../core/plans.js';
import {carteConnues} from './sourates-connues.js';

export function bilanText() {
  if (ui.fa) return bilanDuTelephone();
  const famille = {malus: malusList(st.gid), coef: store.mco.c, defis: store.fam.defis};
  return texteBilan(st, {...famille, classement: true});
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
        `Les données de tous les enfants restent sur cet appareil${NB}: aucune de ces données n’est envoyée sur Internet. Copiez la sauvegarde de temps en temps.`,
        'تبقى بيانات كل الأطفال على هذا الجهاز: لا تُرسَل أي من هذه البيانات عبر الإنترنت. يُنصح بحفظ نسخة احتياطية من حين لآخر.',
      );
/* Les rubriques de l'espace parent : une seule est affichée à la fois. La famille en premier, puis l'enfant, puis
   l'appareil, comme sur le téléphone. */
const RUBRIQUES = {
  enfants: {ic: 'home', nom: () => L('Enfants et famille', 'الأطفال والعائلة')},
  ...RUBRIQUES_ENFANT,
  reglages: {ic: 'lock', nom: () => L('Réglages et sauvegarde', 'الإعدادات والنسخ الاحتياطي')},
};
/* Le petit titre au-dessus de la première rubrique d'un groupe. */
const GROUPES = {
  plans: () => esc(st.s.name.trim()) || L('Votre enfant', 'طفلكم'),
  reglages: () => L('Cet appareil', 'هذا الجهاز'),
};
const carteCode =
  () => `<form class="card" id="cc"><h2>${L('Changer le code parent', 'تغيير رمز الوالدين')}</h2>
  ${champCode('cc-0', L('Code actuel', 'الرمز الحالي'))}
  ${champCode('cc-1', L('Nouveau code à 4 chiffres', 'رمز جديد من 4 أرقام'))}
  ${champCode('cc-2', L('Le même code, encore une fois', 'الرمز نفسه مرة أخرى'))}
  <button class="btn2 main" type="submit">${L('Changer le code', 'تغيير الرمز')}</button>${dernierChangement()}</form>`;
const large = () => matchMedia('(min-width: 900px)').matches;
/* Menu vertical : sur grand écran il reste à côté du contenu, sur petit écran il fait office de page d'accueil. */
function rubriques(rub) {
  const accueil = !rub && ui.pr !== 'enfant';
  const habitudes = enAttente(st).length;
  const attente = {
    plans: attentes(st).length,
    recompenses: st.rw.req.length,
    habitudes,
    actions: st.ba.req.length - habitudes + st.ba.creq.length,
  };
  const compteur = n =>
    n ? `<b class="cnt" aria-label="${L(`${n} en attente`, `${n} قيد الانتظار`)}">${n}</b>` : '';
  const bouton = ([id, r]) =>
    `<button data-act="prub" data-v="${id}"${id === rub ? ' aria-current="page"' : ''}>${ic(r.ic)}` +
    `<span>${r.nom()}</span>${compteur(attente[id])}</button>`;
  const nom = id => {
    const av = id === 'plans' ? ` data-av="${esc(initial(st))}" style="--km:${kidColor(st)}"` : '';
    return GROUPES[id] ? `<p class="pgn"${av}>${GROUPES[id]()}</p>` : '';
  };
  const menu = entrees => entrees.map(e => nom(e[0]) + bouton(e)).join('');
  $('#pnav').innerHTML = accueil
    ? `<h2 class="ptr">${L('Réglages', 'الإعدادات')}</h2>${store.kids.map(carteEnfant).join('')}` +
      ['enfants', 'reglages'].map(id => bouton([id, RUBRIQUES[id]])).join('')
    : menu(Object.entries(rub ? RUBRIQUES : RUBRIQUES_ENFANT));
  const vue = $('#v-parent');
  vue.classList.toggle('pmenu', !rub);
  vue.classList.toggle('accueil', accueil);
  $('#prtitle').textContent = rub ? RUBRIQUES[rub].nom() : '';
  $('#p-qui').hidden = !(rub in RUBRIQUES_ENFANT);
  /* d'une rubrique de l'enfant, sur petit écran, on revient à la liste de ses rubriques ; sinon à l'accueil */
  const liste = rub in RUBRIQUES_ENFANT && !large(),
    retour = $('#pback');
  retour.dataset.v = liste ? 'enfant' : '';
  retour.hidden = accueil;
  const texte = liste ? L('Toutes les rubriques', 'كل الأقسام') : L('Retour', 'رجوع');
  retour.innerHTML = `${ic('left')}<span>${texte}</span>`;
}
const carteEnfant = k =>
  `<button class="pkc${k.id === st.id ? ' on' : ''}" data-act="pk-ouvrir" data-id="${esc(k.id)}" style="--km:${kidColor(k)}">` +
  `<span class="av" aria-hidden="true">${esc(initial(k))}</span><span class="pkt"><b><bdi>${esc(kidName(k))}</bdi></b>` +
  `<small>${L(
    'Plans, récompenses, habitudes, bonnes actions, malus, bilan',
    'الخطط، المكافآت، العادات، الأعمال الطيبة، الخصومات، الحصيلة',
  )}</small></span>${ic('left')}</button>`;

export function renderParent(P) {
  /* sur grand écran le menu d'un enfant reste à côté : sa première rubrique est ouverte */
  if (ui.pr === 'enfant' && large()) ui.pr = 'plans';
  const s = st.s,
    T = today(),
    S = stars(st, P),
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
      : L(`Réglages et bilan de ${nm || 'cet enfant'}.`, `إعدادات وحصيلة ${nm || 'هذا الطفل'}.`);
  const qui = $('#p-qui');
  qui.dataset.av = initial(st);
  qui.style.setProperty('--km', kidColor(st));
  boutonLangue($('#plg'));
  poserPied($('#p-pied'));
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
  const reqs = lignesRecompenses(st);
  const rwl = st.rw.list
    .map(
      r =>
        `<div class="prw">${champsNom('rw', r, RW0, 60, `rwt-${esc(r.id)}`)}<button class="rwic" data-act="rw-ic" data-id="${esc(r.id)}" aria-label="${L('Changer le dessin', 'تغيير الرسم')}">${ill(r.ic || ICONE_DE_DEPART[r.k] || 'gift')}</button><div class="stp"><button data-act="rw-c" data-id="${esc(r.id)}" data-v="-1" aria-label="${L('Moins d’étoiles', 'نجوم أقل')}">−</button><output>${r.c}</output><button data-act="rw-c" data-id="${esc(r.id)}" data-v="1" aria-label="${L('Plus d’étoiles', 'نجوم أكثر')}">+</button></div><button class="x" data-act="rw-del" data-id="${esc(r.id)}" aria-label="${L('Supprimer cette récompense', 'حذف هذه المكافأة')}">${ic('x')}</button></div>`,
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
      demandesRecitation(),
      plansCard(
        has('l') && !termine(st) ? stp('goal', L('Histoires à lire par jour', 'عدد القصص يوميًا'), 1, 6) : '',
        boutonFiche(),
      ),
      carteObjectif(who),
      `<div class="card wide" id="c-tasks"><h2>${L('Tâches du programme', 'مهام البرنامج')}</h2><p class="lead2">${L(`Ajoutez, retirez ou changez l’ordre des tâches de ${who}. Chaque tâche est un pétale de la fleur du jour et rapporte une étoile. Faite hors de la liste du jour, elle rapporte des pièces d’or à la place (réglables ci-dessous).`, `يمكن إضافة مهام ${who} أو إزالتها أو تغيير ترتيبها. كل مهمة بتلة من زهرة اليوم وتربح نجمة. وإذا أُنجزت خارج قائمة اليوم فإنها تربح عملات ذهبية بدل النجمة (يمكن ضبطها أدناه).`)}</p><div class="tkl">${tlist}</div>
      ${removed.length ? `<p class="lab">${L('Autres tâches : touchez pour les ajouter', 'مهام أخرى: اضغطوا لإضافتها')}</p><div class="chips">${removed.map(id => `<button class="chip" data-act="tk-on" data-id="${esc(id)}">+ ${esc(tName(id))}</button>`).join('')}</div>` : ''}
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
        : `<div class="card" id="c-sour"><h2>${L('Sourate à mémoriser', 'السورة المراد حفظها')}</h2><p class="small">${L('La mémorisation n’est pas dans ce programme. Ajoutez-la dans Tâches du programme pour choisir une sourate.', 'الحفظ ليس ضمن هذا البرنامج. أضيفوه في مهام البرنامج لاختيار سورة.')}</p></div>`,
      has('j')
        ? `<div class="card" id="c-rev"><h2>${L('Sourates à réviser', 'السور المراد مراجعتها')}</h2><label class="lab" for="r-t">${L('Nom de la révision', 'اسم المراجعة')}</label><input class="in" id="r-t" dir="auto" maxlength="40" autocomplete="off" value="${esc(rName())}">
      <p class="lab">${L('Ajouter ou retirer un juz entier', 'إضافة أو إزالة جزء كامل')}</p><div class="chips">${JUZ.map(([k, f, a, lo, hi]) => `<button class="chip" data-act="juzp" data-k="${k}" aria-pressed="${allIn(lo, hi)}">${L(f, a)}</button>`).join('')}</div>
      <p class="small" style="margin-top:10px">${esc(revSummary())}</p>
      <details class="pick" id="r-pick"${ui.pickOpen ? ' open' : ''}><summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary>
      <p class="lab">${L('Plusieurs sourates d’un coup (les petites sourates)', 'عدّة سور دفعة واحدة (السور القصيرة)')}</p>
      <div class="rgl"><label>${L('De', 'من')}<select class="in" id="rg-a">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === ui.rgA ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`).join('')}</select></label><label>${L('à', 'إلى')}<select class="in" id="rg-b">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === ui.rgB ? ' selected' : ''}>${i + 1}. ${esc(L(wj(f), SAR[i]))}</option>`).join('')}</select></label><button class="btn2 main" data-act="rg-add">${L('Ajouter la plage', 'إضافة المجموعة')}</button><button class="btn2" data-act="rg-del">${L('Retirer la plage', 'إزالة المجموعة')}</button></div>
      <div class="pg2">${SFR.map((f, i) => `<button class="sp${inL.has(i + 1) ? ' on' : ''}" data-act="revt" data-n="${i + 1}" aria-pressed="${inL.has(i + 1)}"><b>${i + 1}</b>${esc(L(f, SAR[i]))}</button>`).join('')}</div></details></div>`
        : '',
      carteConnues(who),
      has('h') && !enAttenteDuParent(st)
        ? `<div class="card" id="c-rec"><h2>${L('Récitation finale', 'التسميع الأخير')}</h2>${st.rec ? `<p class="okm">${L(`Récitation validée ${esc(dLow(st.rec.d))}.`, `تمّ تأكيد التسميع يوم ${esc(dLow(st.rec.d))}.`)}</p>${recitationAcquise(st.rec) ? '' : `<button class="btn2" data-act="rec-undo">${L('Annuler la validation', 'إلغاء التأكيد')}</button>`}` : `<p class="small">${L(`${P.rec.length ? `Prévue ${P.rec.length > 1 ? 'le week-\u2060end du ' : 'le '}${esc(dLow(P.rec[0]))}. ` : ''}Quand ${who} a récité ${esc(mWhat())}, validez ici. Votre enfant peut aussi vous le demander avec « J’ai récité ».`, `${P.rec.length ? `مقرّر يوم ${esc(dLow(P.rec[0]))}. ` : ''}عندما ${G('تسمّع', 'يسمّع')} ${who} ${esc(mWhat())}، يُرجى التأكيد هنا. ويمكن لطفلكم أن يطلب ذلك بزر «لقد سمّعتُ».`)}</p><button class="btn2 main" data-act="rec-ok">${L('Valider la récitation', 'تأكيد التسميع')}</button>`}</div>`
        : '',
    ],
    recompenses: () => [
      listesEnLigne(),
      reqs
        ? `<div class="card wide"><h2>${L('Demandes de récompense', 'طلبات المكافآت')}</h2><p class="lead2">${L(`${who} aimerait échanger ses étoiles.`, G(`تودّ ${who} استبدال نجومها.`, `يودّ ${who} استبدال نجومه.`))}</p>${reqs}</div>`
        : '',
      `<div class="card wide" id="c-rw"><h2>${L('Récompenses et étoiles', 'المكافآت والنجوم')}</h2><div class="pfs"><div class="pf"><b>${S.earned}</b><span>${L('étoiles gagnées', 'النجوم المكتسبة')}</span></div><div class="pf"><b>${S.spent}</b><span>${L('dépensées', 'المصروفة')}</span></div><div class="pf"><b>${S.held}</b><span>${L('en attente', 'قيد الانتظار')}</span></div><div class="pf"><b>${S.avail}</b><span>${L('disponibles', 'المتاحة')}</span></div>${S.mal ? `<div class="pf"><b dir="ltr">−${S.mal}</b><span>${L('retirées par des malus', 'خُصمت بسبب الخصومات')}</span></div>` : ''}${S.dette ? `<div class="pf"><b>${S.dette}</b><span>${L('de dette, remboursée par les prochaines étoiles', 'دَين، تسدّده النجوم القادمة')}</span></div>` : ''}</div>
      <p class="small">${L('1 étoile par mission faite, 2 de plus quand toutes les missions du jour sont faites, 10 pour chaque récitation validée.', 'نجمة لكل مهمة منجزة، ونجمتان إضافيتان عند إنجاز كل مهام اليوم، و10 نجوم لكل تسميع مؤكَّد.')}${store.mco.c ? L(' Les malus retirent des étoiles.', ' الخصومات تنقص النجوم.') : ''}</p>
      ${bonusDuParent()}
      <h3 class="h3">${L(`Liste des récompenses de ${who}`, `قائمة مكافآت ${who}`)}</h3><p class="small">${L('Modifiez le nom et le prix en étoiles.', 'يمكن تعديل الاسم والسعر بالنجوم.')}</p>${avisTraduction()}<div class="prws">${rwl || `<p class="small">${L('Aucune récompense pour l’instant.', 'لا توجد مكافآت حاليًا.')}</p>`}</div><button class="btn2" data-act="rw-add" ${st.rw.list.length >= MAX_RW ? 'disabled' : ''}>${L('Ajouter une récompense', 'إضافة مكافأة')}</button>
      ${st.rw.got.length ? `<h3 class="h3">${L('Déjà obtenues', 'تم الحصول عليها')}</h3><ul class="bl">${st.rw.got.map(x => `<li><b>${esc(dShort(iso(new Date(x.at))))}</b> ${esc(rwName(x))}${L(', ', '، ')}${N(x.c, 'st')}</li>`).join('')}</ul>` : ''}</div>`,
    ],
    habitudes: () => [listesEnLigne(), demandesHabitudes(), catalogueHabitudes()],
    actions: () => [listesEnLigne(), demandesActions(), catalogueBonnesActions()],
    defis: () => [malusCard(), defisCard()],
    bilan: () => [carteBilan(st, {malus: malusList(st.gid), classe: 'card wide'})],
    reglages: () => [
      `<div class="card" id="c-set"><h2>${L('Réglages', 'الإعدادات')}</h2><p class="lab" id="lgl">${L('Langue de l’application', 'لغة التطبيق')}</p><div class="seg2" role="radiogroup" aria-labelledby="lgl"><label><input type="radio" name="p-lang" value="fr" ${AR() ? '' : 'checked'}><span>Français</span></label><label><input type="radio" name="p-lang" value="ar" ${AR() ? 'checked' : ''}><span>العربية</span></label></div>
      <p class="small" id="p-ver">${L('Version de l’application', 'إصدار التطبيق')}${NB}: ${__VERSION__}</p></div>`,
      carteCode(),
      carteDecor(),
      `<div class="card" id="c-bk"><h2>${L('Sauvegarde', 'النسخ الاحتياطي')}</h2><p class="small">${texteSauvegarde()}</p><button class="btn2 main" data-act="bk-copy">${L('Copier la sauvegarde', 'حفظ نسخة احتياطية')}</button>${framed ? '' : `<button class="btn2" data-act="bk-dl">${L('Télécharger la sauvegarde', 'تنزيل النسخة الاحتياطية')}</button>`}
      <label class="lab" for="bk-in">${L('Restaurer une sauvegarde', 'استرجاع نسخة احتياطية')}</label><textarea class="in ta" id="bk-in" rows="3" placeholder="${L('Collez ici le texte de la sauvegarde', 'ألصق هنا نص النسخة الاحتياطية')}"></textarea><button class="btn2" data-act="bk-load">${L('Restaurer', 'استرجاع')}</button><button class="btn2 danger" data-act="reset">${L('Tout effacer', 'مسح كل شيء')}</button>${backupExtras()}</div>`,
      `<div class="card"><h2>${L('Installer sur la tablette', 'التثبيت على اللوحة')}</h2>${app ? `<p class="okm">${L('L’application est installée sur cet appareil.', 'التطبيق مثبّت على هذا الجهاز.')}</p>` : L(`<ol class="steps"><li>Sur la tablette, ouvrez l’adresse de l’application dans Chrome.</li><li>Menu ⋮, puis «${NB}Ajouter à l’écran d’accueil${NB}» ou «${NB}Installer l’application${NB}».</li><li>Avec Family Link, si Chrome n’autorise que certains sites, ajoutez l’adresse dans Family Link, Paramètres (ou Contrôles), Google Chrome et Web.</li></ol>`, '<ol class="steps"><li>افتح عنوان التطبيق في Chrome على اللوحة.</li><li>القائمة ⋮، ثم «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</li><li>مع Family Link، إذا كان Chrome لا يسمح إلا ببعض المواقع، أضف العنوان في تطبيق Family Link، ضمن إعدادات Google Chrome والويب.</li></ol>')}${framed ? `<p class="small">${L(`Vous regardez l’aperçu${NB}: pour la tablette, utilisez la version installable.`, 'هذه معاينة: للوحة، استخدم النسخة القابلة للتثبيت.')}</p><claude-share></claude-share>` : ''}</div>`,
      carteRapports(),
      carteTelephoneParent(),
    ],
  };
  const rub = ui.pr in RUBRIQUES ? ui.pr : '';
  /* chaque liste de sourates défile dans son cadre : on retient sa position, sinon elle remonte à chaque choix */
  const cadres = ['#r-pick .pg2', '#k-pick .pg2'].map(q => [q, $(q)?.scrollTop]),
    page = window.scrollY;
  $('#pbody').innerHTML = rub ? parts[rub]().join('') : '';
  for (const [q, haut] of cadres) if (haut && $(q)) $(q).scrollTop = haut;
  if (cadres.some(c => c[1] !== undefined) && window.scrollY !== page) window.scrollTo(0, page);
  $('#demenagement').innerHTML = carteDemenagement();
  $('#avis-code').innerHTML = avisCodeChange();
  $('#p-rap').innerHTML = ui.pr ? '' : ligneRapports();
  /* à l'ouverture seulement : ailleurs, chaque rubrique montre ses demandes */
  $('#attend').innerHTML = ui.pr ? '' : attendReponse();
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
