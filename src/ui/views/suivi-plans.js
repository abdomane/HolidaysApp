/* Le téléphone du parent : les plans de vacances d'un enfant. Chaque plan vient de sa ligne en ligne, ce que le
   parent a demandé, et de la copie de la tablette, ce qu'elle a fait (docs/securite/conception-plans-telephone.md). */
import {MAXP, MAXT} from '../../data/programme.js';
import {today} from '../../core/dates.js';
import {etoilesDuPlan} from '../../core/etoiles.js';
import {plan} from '../../core/memorisation.js';
import {autoKeys, jNames} from '../../core/plan-modifs.js';
import {PLAN, contenuPlan, textePlan} from '../../core/plans-en-ligne.js';
import {liste, statut, vide} from '../../core/plans.js';
import {NB, esc} from '../../core/texte.js';
import {dShort} from '../../i18n/dates.js';
import {AR, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {sName, tName} from '../../regles/taches.js';
import {ui} from '../../state/interface.js';
import {normStore} from '../../state/schema.js';
import {ill} from '../components/illustrations.js';
import {ic} from '../icones.js';
import {nomDuPlan} from './parent-plans.js';
import {jourNote} from './suivi-dates.js';

const SEMAINE = 7 * 24 * 3600 * 1000;

const lignesDe = gid => (ui.fa.lu.reglages || []).filter(l => l.enfant_gid === gid && l.genre === PLAN);
const croise = (a, b) => a.start <= b.end && a.end >= b.start;

/* Une ligne remise d'aplomb comme la copie l'a été : sans cela, deux plans identiques sembleraient différer. */
function commeLue({name, g, theme, pid}, contenu) {
  const s = {name, g, theme, pid, ...contenu};
  return contenuPlan(normStore({v: 3, kids: [{id: 'k1', ok: true, s}]}).kids[0].s);
}

/* Les plans à montrer, du plus ancien au plus récent :
   {pid, s : les réglages, vue : ceux de la tablette (ou rien), ligne (ou rien), attente, modifie}.
   attente : la tablette n'a pas encore ce qui a été demandé en ligne. modifie : la date d'un changement récent fait
   sur la tablette. Renvoie aussi retraits (retirés en ligne, encore sur la tablette) et croises (les plans de la
   tablette jamais partis parce que leurs dates sont déjà prises en ligne). */
export function plansEnfant({gid, kid}) {
  const lignes = lignesDe(gid);
  const parId = new Map(lignes.map(l => [l.local_id, l]));
  const ici = new Map(liste(kid).map(v => [v.s.pid, v]));
  const actives = lignes.filter(l => l.actif);
  const enLigne = actives.map(l => {
    const vue = ici.get(l.local_id);
    const {name, g, theme} = kid.s;
    const recent = l.modifie_depuis === 'tablette' && l.version > 1;
    return {
      pid: l.local_id,
      s: {pid: l.local_id, name, g, theme, ...l.contenu},
      vue,
      ligne: l,
      attente: !vue || textePlan(contenuPlan(vue.s)) !== textePlan(commeLue(vue.s, l.contenu)),
      modifie: recent && Date.now() - new Date(l.modifie_le) < SEMAINE ? l.modifie_le : '',
    };
  });
  const jamaisPartis = [...ici.values()].filter(v => !parId.has(v.s.pid));
  const plans = [
    ...enLigne,
    ...jamaisPartis.map(v => ({pid: v.s.pid, s: v.s, vue: v, attente: false, modifie: ''})),
  ].sort((a, b) => (a.s.start < b.s.start ? -1 : a.s.start > b.s.start ? 1 : 0));
  return {
    plans,
    retraits: lignes.filter(l => !l.actif && ici.has(l.local_id)).length,
    croises: jamaisPartis.filter(v => actives.some(l => croise(v.s, l.contenu))).length,
  };
}

/* La tablette ne sait pas encore recevoir un plan : on le lit, on ne le modifie pas. */
export const plansARecharger = e => e.relie && !e.plans && !!ui.fa.lu.reglages;
/* Le téléphone peut modifier les plans : tablette reliée et à jour, et la base sait les ranger. */
export const modifiable = e => e.relie && e.plans && !!ui.fa.lu.reglages;
export const comptePlans = e => {
  const n = Math.min(MAXP, plansEnfant(e).plans.length);
  return L(`${n} sur ${MAXP}`, `${n} من ${MAXP}`);
};

const ETAT = {
  cours: () => L('En cours', 'جارية'),
  venir: () => L('À venir', 'قادمة'),
  fini: () => L('Terminé · lecture seule', 'منتهية · للقراءة فقط'),
};
const attend = () => `<em class="sfq att">${L('En attente de la tablette', 'بانتظار اللوحة')}</em>`;
const modifie = le => {
  const jour = jourNote(le);
  return `<em class="sfq bleu">${L(`Modifié sur la tablette, le ${jour}`, `عُدِّل على اللوحة بتاريخ ${jour}`)}</em>`;
};
const jourDe = d => esc(dShort(d).toLowerCase());
const periode = s => `${jourDe(s.start)} ${L('→', '←')} ${jourDe(s.end)}`;
const nomDe = (p, i) => nomDuPlan({s: p.s}, i);
export function nomPlan(e, pid) {
  const {plans} = plansEnfant(e);
  const i = plans.findIndex(p => p.pid === pid);
  return i < 0 ? '' : nomDe(plans[i], i);
}
/* Les boutons attendent quand la dernière lecture a échoué : ce qui est montré peut être en retard. */
const fige = () => (ui.fa.erreur ? 'disabled' : '');
const vise = (action, e, pid) =>
  `data-act="${action}" data-gid="${esc(e.gid)}"${pid ? ` data-pid="${esc(pid)}"` : ''} ${fige()}`;

const avis = (titre, texte) => `<div class="warn sfw"><b>${titre}</b><br>${texte}</div>`;
function alertes(e, {retraits, croises}) {
  const ancienne = plansARecharger(e)
    ? avis(
        L('Rechargez la tablette', 'أعيدوا تحميل اللوحة'),
        L(
          'Elle n’a pas encore la dernière version. Vous pouvez lire les plans, pas les modifier.',
          'لم تحصل اللوحة بعد على آخر إصدار. يمكنكم قراءة الخطط دون تعديلها.',
        ),
      )
    : '';
  const dates = croises
    ? avis(
        L('Pas envoyé : dates croisées', 'لم تُرسَل: التواريخ متقاطعة'),
        L(
          'La tablette a un autre plan aux mêmes dates. Sur la tablette, changez les dates de l’un des deux.',
          'في اللوحة خطة أخرى بالتواريخ نفسها. غيّروا تواريخ إحداهما على اللوحة.',
        ),
      )
    : '';
  const retire = retraits
    ? `<p class="small">${L('Un plan retiré attend la tablette.', 'خطة أُزيلت تنتظر اللوحة.')}</p>`
    : '';
  return ancienne + dates + retire;
}

/* La liste des plans ; ouvrir : les attributs du bouton d'un plan. */
export function listePlans(e, ouvrir) {
  const vus = plansEnfant(e);
  const ligne = (p, i) => {
    const etat = statut(p.s, today());
    return `<li><button ${ouvrir(p.pid)}>
      <i class="sfi" aria-hidden="true">${ill(etat === 'fini' ? 'tree' : etat === 'venir' ? 'sprout' : 'flame')}</i>
      <span><b>${esc(nomDe(p, i))}</b><small>${periode(p.s)}</small>
        <em class="sfq${etat === 'cours' ? ' att' : ''}">${ETAT[etat]()}</em>${p.attente ? attend() : ''}</span>
      ${ic('right')}</button></li>`;
  };
  const cumul = L(
    'Les étoiles, les récompenses et les badges se cumulent d’un plan à l’autre.',
    'تتراكم النجوم والمكافآت والشارات من خطة إلى أخرى.',
  );
  const plein = vus.plans.length >= MAXP;
  const creer = modifiable(e)
    ? `<button class="btn2 main sfplus" ${vise('fa-pl-neuf', e)} ${plein ? 'disabled' : ''}>
        ${L('Créer un plan', 'إنشاء خطة')}</button>`
    : '';
  return `${alertes(e, vus)}<section class="card sfc mod">
    <h3 class="sft"><span>${L('Plans de vacances', 'خطط العطلة')}</span><b>${comptePlans(e)}</b></h3>
    <ul class="sfl sfpl">${vus.plans.map(ligne).join('')}</ul><p class="small">${cumul}</p>${creer}</section>`;
}

/* « Juz Amma », ou le nom que le parent a donné à sa révision. */
const nomRevision = r => {
  const ks = r.auto ? autoKeys(r.l) || r.j : null;
  return ks?.length ? jNames(ks, AR() ? 1 : 0) : r.t || L('Révision', 'المراجعة');
};

/* Un plan : ce qu'il contient. Chaque ligne que le téléphone sait changer ouvre une fenêtre
   (suivi-plans-reglages.js) ; le plan se retire tant qu'il est vide. */
export function pagePlan(e, pid) {
  const {plans} = plansEnfant(e);
  const i = plans.findIndex(p => p.pid === pid);
  if (i < 0) return '';
  const p = plans[i],
    {s} = p,
    etat = statut(s, today()),
    fini = etat === 'fini';
  const taches = s.tasks.map(id => tName(id, {s})).join(L(', ', '، '));
  const ligne = (icone, nom, detail, note = '') =>
    `<li class="lu${note ? ' sfan' : ''}"><i class="sfi" aria-hidden="true">${ic(icone)}</i>
      <span><b>${nom}</b><small>${detail}</small></span>${note}</li>`;
  const sourate = L(
    `${sName(s.mem.n)}, versets ${s.mem.a} à ${s.mem.b}`,
    `${sName(s.mem.n)}، الآيات ${s.mem.a} إلى ${s.mem.b}`,
  );
  const rythme = L(
    `${N(s.per, 'v')} par jour, ${s.cdl} au centre`,
    `${N(s.per, 'v')} في اليوم، ${s.cdl} في المركز`,
  );
  const revision = `${esc(nomRevision(s.rev))}${L(', ', '، ')}${N(s.rev.l.length, 's')}`;
  const etoiles = fini && p.vue ? etoilesDuPlan(p.vue, plan(p.vue)) : null;
  /* un plan que la tablette n'a pas encore envoyé n'a pas de ligne : il se lit seulement */
  const libre = modifiable(e) && !!p.ligne;
  /* une ligne qui ouvre la fenêtre r ; sans la tâche concernée, elle se lit seulement */
  const regle = (r, icone, nom, detail, utile = true) =>
    libre && !fini && utile
      ? `<li><button ${vise('fa-pl-regle', e, pid)} data-r="${r}">
          <i class="sfi" aria-hidden="true">${ic(icone)}</i>
          <span><b>${nom}</b><small>${detail}</small></span>${ic('right')}</button></li>`
      : ligne(icone, nom, detail);
  const titreDates = L('Nom et dates', 'الاسم والتواريخ');
  const plus = p.modifie ? modifie(p.modifie) : '';
  const dates =
    libre && !fini
      ? `<li><button ${plus ? 'class="sfan" ' : ''}${vise('fa-pl-nom', e, pid)}>
          <i class="sfi" aria-hidden="true">${ic('cal')}</i>
          <span><b>${titreDates}</b><small>${periode(s)}</small></span>${ic('right')}${plus}</button></li>`
      : ligne('cal', L('Dates', 'التواريخ'), periode(s), plus);
  const renommer =
    libre && fini
      ? `<button class="btn2 main sfplus" ${vise('fa-pl-nom', e, pid)}>${L('Renommer', 'إعادة تسمية')}</button>`
      : '';
  /* le dernier plan d'un enfant ne se retire pas, ni un plan qui contient des journées */
  const retirable = libre && !fini && plans.length > 1 && (!p.vue || vide(p.vue));
  const retirer = retirable
    ? `<button class="btn2 danger" ${vise('fa-pl-suppr', e, pid)}>${L('Retirer ce plan', 'إزالة هذه الخطة')}</button>`
    : '';
  const lignes = [
    dates,
    regle(
      'taches',
      'check',
      L(`Tâches${NB}: ${s.tasks.length} sur ${MAXT}`, `المهام: ${s.tasks.length} من ${MAXT}`),
      esc(taches),
    ),
    regle(
      'histoires',
      'book',
      L('Histoires par jour', 'القصص في اليوم'),
      String(s.goal),
      s.tasks.includes('l'),
    ),
    regle('sourate', 'flower', L('Sourate à mémoriser', 'سورة الحفظ'), esc(sourate), s.tasks.includes('h')),
    regle('planning', 'cal', L('Planning des journées', 'برنامج الأيام'), rythme, s.tasks.includes('h')),
    regle('revision', 'heart', L('Sourates à réviser', 'سور المراجعة'), revision, s.tasks.includes('j')),
    etoiles === null ? '' : ligne('gift', L('Étoiles de ce plan', 'نجوم هذه الخطة'), String(etoiles)),
  ];
  const note = fini
    ? L(
        'Ce plan est terminé : vous pouvez le relire et le renommer.',
        'هذه الخطة منتهية: يمكنكم الاطلاع عليها وإعادة تسميتها.',
      )
    : L(
        'La récitation et les journées faites restent sur la tablette.',
        'يبقى التسميع والأيام المنجزة على اللوحة.',
      );
  return `${alertes(e, {retraits: 0, croises: 0})}<section class="card sfc mod">
    <h3 class="sft"><span>${esc(nomDe(p, i))}</span></h3>
    <p class="small">${ETAT[etat]()}${p.attente ? ` ${attend()}` : ''}</p>
    <ul class="sfl sfpl">${lignes.join('')}</ul><p class="small">${note}</p>${renommer}</section>${retirer}`;
}
