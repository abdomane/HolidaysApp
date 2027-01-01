/* Le téléphone du parent : créer un plan, le renommer, le régler ou le retirer. Il faut Internet : en cas
   d'échec, la fenêtre reste ouverte avec sa saisie. Ce qui ferait perdre quelque chose est d'abord montré
   (docs/securite/conception-plans-telephone.md, § 2 et 3). */
import {IDS, MAXP, MAXT} from '../../data/programme.js';
import {apercu} from '../../core/apercu-plan.js';
import {aChoisir} from '../../core/choix-sourates.js';
import {add, today} from '../../core/dates.js';
import {rid} from '../../core/ids.js';
import {preparerPlan, refusDates} from '../../core/plan-neuf.js';
import {PLAN, appliquerContenu, contenuPlan, textePlan} from '../../core/plans-en-ligne.js';
import {learned} from '../../core/memorisation.js';
import {planDuJour, statut} from '../../core/plans.js';
import {NB, esc} from '../../core/texte.js';
import {L} from '../../i18n/langue.js';
import {kidName} from '../../state/enfant.js';
import {ui} from '../../state/interface.js';
import {tName} from '../../regles/taches.js';
import {compte} from '../../sync/supabase/suivi.js';
import {feuilleApercu} from '../components/apercu.js';
import {closeSheet, openSheet, toast} from '../components/fenetres.js';
import {demanderSourates} from '../components/programme.js';
import {SANS_SOURATE, TROP_DE_VERSETS, feuilleNouvelleSourate} from '../components/sourate-a-memoriser.js';
import {REFUS_TACHE} from '../components/tache-libre.js';
import {$, $$} from '../dom.js';
import {champsNomPlan} from './parent-plans.js';
import {quand} from './parent-suivi.js';
import {remonter, signaler} from './suivi-famille.js';
import {avisDe} from './suivi-listes.js';
import {AVIS, relire} from './suivi-modifier.js';
import {FENETRES, GESTES} from './suivi-plans-reglages.js';
import {modifiable, nomPlan, plansEnfant} from './suivi-plans.js';

/* La fenêtre ouverte : {gid, pid, ligne : la ligne en ligne à son ouverture} ; pid vide pour un nouveau plan.
   r : le réglage ouvert (FENETRES), avec s, le brouillon de ce plan, et vue, le plan de la tablette ; sans r : le nom
   et les dates.
   attente : le contenu montré dans l'aperçu, pas encore envoyé. */
let ouvert = null;

const enfant = gid => ui.fa.lu?.enfants.find(e => e.gid === gid && e.kid);
const trouver = ({gid, pid}) => {
  const e = enfant(gid);
  const p = e && plansEnfant(e).plans.find(x => x.pid === pid);
  return p && {e, p};
};
const val = sel => ($(sel)?.value || '').trim();
const nom = v => val(v).slice(0, 40);

const REFUS = {
  dates: () => L('Le dernier jour doit être après le premier.', 'يجب أن يكون اليوم الأخير بعد اليوم الأول.'),
  duree: () => L('62 jours au plus.', '62 يومًا كحد أقصى.'),
  trop: () => L(`${MAXP} plans au plus.`, `${MAXP} خطة كحد أقصى.`),
  chevauche: () => L('Ces dates croisent un autre plan.', 'هذه التواريخ تتقاطع مع خطة أخرى.'),
  taches: () => L('Choisissez au moins une activité.', 'اختاروا نشاطًا واحدًا على الأقل.'),
  sourate: SANS_SOURATE,
};
/* « trop » n’y a pas le même sens : trop de tâches, pas trop de plans */
const REFUS_REGLAGE = {...REFUS_TACHE, versets: TROP_DE_VERSETS};
const AVIS_PLAN = {
  croise: () => ({titre: L('Dates déjà prises', 'التواريخ محجوزة'), texte: REFUS.chevauche()}),
  pleine: () => ({titre: L('Trop de plans', 'خطط كثيرة جدًا'), texte: REFUS.trop()}),
  termine: () => ({
    titre: L('Plan terminé', 'خطة منتهية'),
    texte: L('On peut seulement le renommer.', 'يمكن فقط إعادة تسميتها.'),
  }),
};
function avertir(html) {
  $('#pln-avis').innerHTML = html;
  $('#pln-avis').scrollIntoView({block: 'nearest'});
}
const boutons = envoi => `<button class="btn" type="submit">${envoi}</button>
  <button class="lnk" type="button" data-act="close">${L('Annuler', 'إلغاء')}</button>`;
const champDate = (id, texte, valeur) =>
  `<div><label class="lab" for="${id}">${texte}</label><input class="in" type="date" id="${id}" value="${valeur}"></div>`;
const champsDates = (a, b) =>
  `<div class="two">${champDate('pln-start', L('Premier jour', 'اليوم الأول'), a)}
    ${champDate('pln-end', L('Dernier jour', 'اليوم الأخير'), b)}</div>`;
const caseACocher = (nomChamp, valeur, texte, coche, fige = false) =>
  `<label class="chk"><input type="checkbox" name="${nomChamp}" value="${esc(valeur)}"
    ${coche ? 'checked' : ''} ${fige ? 'disabled' : ''}>${esc(texte)}</label>`;

/* ——— Créer ——— */

/* Un nouveau plan reprend les réglages du plan du jour de l'enfant. */
function planModele(e) {
  const {plans} = plansEnfant(e);
  const pid = planDuJour(e.kid);
  return plans.find(p => p.pid === pid) || plans.at(-1);
}
const modele = e => planModele(e).s;
/* Les missions taches dont la sourate reste à choisir ; vue : ce que la tablette a de ce plan, ou rien. */
const sansSourate = ({s, vue}, taches) => aChoisir({...vue, s}, taches);
/* Les dates proposées suivent le dernier plan. */
function formulaireNeuf(e) {
  const T = today();
  const {plans} = plansEnfant(e);
  const fin = plans.reduce((a, p) => (p.s.end > a ? p.s.end : a), T);
  const debut = add(fin, fin === T && !plans.some(p => p.s.end >= T) ? 0 : 1);
  const s = modele(e);
  const ids = [...new Set([...s.tasks, ...IDS, ...Object.keys(s.cust)])];
  const autres = ui.fa.lu.enfants.filter(x => x.kid && x.gid !== e.gid && modifiable(x));
  const aussi = autres.length
    ? `<p class="lab">${L('Créer ce plan aussi pour', 'إنشاء هذه الخطة أيضًا لـ')}</p>
      <div class="chips">${caseACocher('pln-kid', e.gid, kidName(e.kid), true, true)}
        ${autres.map(x => caseACocher('pln-kid', x.gid, kidName(x.kid), false)).join('')}</div>`
    : '';
  const ensuite = L(
    'La sourate et la révision se règlent ensuite, plan par plan.',
    'تُضبط السورة والمراجعة بعد ذلك، لكل خطة على حدة.',
  );
  return `<form id="pln-form" novalidate><h2 id="sht" tabindex="-1" data-focus>
      ${L('Nouveau plan', 'خطة جديدة')}</h2>
    <div id="pln-avis" role="alert"></div>
    ${champsNomPlan('pln-t', 'pln-a', '', '')}
    ${champsDates(debut, add(debut, 13))}
    <p class="lab">${L('Activités de ce plan', 'أنشطة هذه الخطة')}</p>
    <div class="chips">${ids.map(id => caseACocher('pln-tk', id, tName(id, {s}), s.tasks.includes(id))).join('')}</div>
    ${aussi}<p class="small">${ensuite}</p>
    ${boutons(L('Créer le plan', 'إنشاء الخطة'))}</form>`;
}
export function nouveauPlan({dataset: {gid}}) {
  const e = enfant(gid);
  if (!e) return;
  ouvert = {gid, pid: ''};
  openSheet(formulaireNeuf(e));
}
/* Tout est vérifié avant de créer : un refus pour un enfant annule tout, et le nomme. */
async function creerPlan() {
  const saisie = {
    t: nom('#pln-t'),
    ta: nom('#pln-a'),
    start: val('#pln-start'),
    end: val('#pln-end'),
    tasks: $$('input[name="pln-tk"]:checked').map(x => x.value),
  };
  const autres = $$('input[name="pln-kid"]:checked:not(:disabled)').map(x => x.value);
  const cibles = [ouvert.gid, ...autres].map(enfant).filter(Boolean);
  const prets = cibles.map((e, i) => {
    const connus = plansEnfant(e).plans.map(p => p.s);
    const pret = {e, ...preparerPlan(modele(e), connus, saisie)};
    if (i && !pret.refus && sansSourate(planModele(e), saisie.tasks).length) pret.refus = 'sourate';
    return pret;
  });
  const refus = prets.filter(p => p.refus);
  if (refus.length) {
    const texte =
      cibles.length === 1
        ? REFUS[refus[0].refus]()
        : refus.map(p => `${kidName(p.e.kid)}${L(' : ', ': ')}${REFUS[p.refus]()}`).join(L(' ; ', '؛ '));
    return avertir(`<p class="warn">${esc(texte)}</p>`);
  }
  const suite = sourates => {
    Object.assign(prets[0].contenu, sourates);
    const lignes = prets.map(p => ({gid: p.e.gid, id: rid(8), contenu: p.contenu}));
    const message = L('Plan créé. La tablette le recevra bientôt.', 'تم إنشاء الخطة. ستستلمها اللوحة قريبًا.');
    return envoyer(() => compte.creerPlans(lignes), message);
  };
  const quoi = sansSourate(planModele(cibles[0]), saisie.tasks);
  if (!quoi.length) return suite({});
  demanderSourates({quoi, plan: prets[0].contenu, suite});
}

/* ——— Modifier ——— */

const fini = s => statut(s, today()) === 'fini';

function formulaireReglage({r, s, vue}, avis) {
  const {titre, note, vif, reste} = FENETRES[r];
  return `<form id="pln-form" novalidate><h2 id="sht" tabindex="-1" data-focus>${titre()}</h2>
    <div id="pln-avis" role="alert">${avis ? avisDe(avis) : ''}</div>
    <p class="etn">${note(s)}</p><div id="pln-vif">${vif(s, vue)}</div>${reste ? reste(s) : ''}
    ${boutons(L('Enregistrer', 'حفظ'))}</form>`;
}
/* Un plan terminé ne change que de nom. */
function formulairePlan(p, avis) {
  if (ouvert.r) return formulaireReglage(ouvert, avis);
  const {s} = p;
  const titre = fini(s) ? L('Renommer le plan', 'إعادة تسمية الخطة') : L('Nom et dates', 'الاسم والتواريخ');
  return `<form id="pln-form" novalidate><h2 id="sht" tabindex="-1" data-focus>${titre}</h2>
    <div id="pln-avis" role="alert">${avis ? avisDe(avis) : ''}</div>
    ${champsNomPlan('pln-t', 'pln-a', s.t || '', s.ta || '')}
    ${fini(s) ? '' : champsDates(s.start, s.end)}
    ${boutons(L('Enregistrer', 'حفظ'))}</form>`;
}
const ouvrirSur = ({gid, pid, r}, p) => ({
  gid,
  pid,
  r,
  ligne: p.ligne,
  s: structuredClone(p.s),
  vue: p.vue,
});
export function ouvrirPlan({dataset: {gid, pid, r}}) {
  const vu = trouver({gid, pid});
  if (!vu?.p.ligne) return;
  ouvert = ouvrirSur({gid, pid, r}, vu.p);
  openSheet(formulairePlan(vu.p));
}
function redessiner() {
  const {r, s, vue} = ouvert,
    {vif, marquer} = FENETRES[r];
  $('#pln-vif').innerHTML = vif(s, vue);
  marquer?.(s);
}
/* La mission n'a pas encore de sourate : le parent la choisit, puis retrouve la fenêtre des tâches et son brouillon. */
function choisirAvantDAjouter(quoi, id) {
  const revenir = () => openSheet(formulaireReglage(ouvert));
  demanderSourates({
    quoi,
    plan: ouvert.s,
    annuler: revenir,
    suite(sourates) {
      GESTES.remettre(ouvert.s, id);
      Object.assign(ouvert.s, sourates);
      revenir();
    },
  });
}
/* Un bouton d'une fenêtre de réglage : il change le brouillon, puis la partie vive est redessinée. */
export function reglerBrouillon(bouton) {
  const {q, id, v} = bouton.dataset;
  if (q === 'remettre' && ouvert.s.tasks.length < MAXT) {
    const quoi = sansSourate(ouvert, [id]);
    if (quoi.length) return choisirAvantDAjouter(quoi, id);
  }
  const {refus} = GESTES[q](ouvert.s, id, v) || {};
  if (refus) return toast(REFUS_REGLAGE[refus]());
  if (q === 'idee') return;
  redessiner();
  if (bouton.closest('details[open]')) return; // hors de la partie redessinée, et toujours visible
  const memes = $$('#pln-vif [data-q]').filter(b => !b.disabled && b.dataset.id === id);
  const suivant = memes.find(b => b.dataset.q === q && b.dataset.v === v) || memes[0] || $('#sht');
  suivant.focus({preventScroll: true});
}
const ENREGISTRE = () => L('Enregistré. La tablette le recevra bientôt.', 'تمّ الحفظ. ستستلمه اللوحة قريبًا.');
const ecrire = (contenu, actif, message) => {
  const {gid, pid, ligne} = ouvert;
  const demande = {gid, genre: PLAN, id: pid, version: ligne.version, contenu, actif};
  return envoyer(() => compte.ecrireReglage(demande), message);
};
/* Ce qu'une fenêtre demande : {contenu}, prêt pour la base, ou {refus}, son texte. */
function contenuNomme({e, p}) {
  const {pid, ligne} = ouvert;
  const t = nom('#pln-t'),
    ta = nom('#pln-a');
  const contenu = {...ligne.contenu, t, ta};
  if (!ta) delete contenu.ta;
  if (fini(p.s)) return {contenu};
  const dates = {start: val('#pln-start'), end: val('#pln-end')};
  const autres = plansEnfant(e).plans.map(x => x.s);
  const refus = refusDates(autres, {...dates, pid});
  if (refus) return {refus: REFUS[refus]()};
  return {contenu: contenuPlan({...p.s, ...contenu, ...dates, ...(ta ? {} : {ta: ''})})};
}
function contenuRegle({r, s}) {
  const {refus} = FENETRES[r].finir?.(s) || {};
  if (refus) return {refus: REFUS_REGLAGE[refus]()};
  redessiner(); // si l'envoi échoue, la fenêtre montre ce qui sera renvoyé
  return {contenu: contenuPlan(s)};
}
async function changerPlan() {
  const vu = trouver(ouvert);
  if (!vu) return closeSheet(true);
  const {e, p} = vu,
    {ligne} = ouvert;
  const {refus, contenu} = ouvert.r ? contenuRegle(ouvert) : contenuNomme(vu);
  if (refus) return avertir(`<p class="warn">${refus}</p>`);
  if (textePlan(contenu) === textePlan(ligne.contenu)) return closeSheet(true);
  ouvert.attente = contenu;
  /* comme sur la tablette : changer de sourate se confirme quand des versets sont notés ou récités */
  const {vue} = p,
    {mem} = contenu;
  const autre = vue && (mem.n !== vue.s.mem.n || mem.a !== vue.s.mem.a);
  if (ouvert.r === 'sourate' && autre && (learned(vue) || vue.rec))
    return openSheet(
      feuilleNouvelleSourate({
        prenom: e.kid.s.name.trim() || L('votre enfant', 'طفلك'),
        avant: vue.s.mem,
        apres: mem,
        certificat: !!vue.rec,
        confirmer: 'data-act="fa-pl-sourate"',
      }),
    );
  await montrerOuEcrire();
}
/* Ce qui ferait perdre quelque chose est montré avant de partir. */
export async function montrerOuEcrire() {
  const vu = trouver(ouvert);
  if (!vu) return closeSheet(true);
  const {e, p} = vu,
    {pid, attente: contenu} = ouvert;
  /* un plan que la tablette n'a pas encore reçu ne contient rien : rien à montrer */
  if (!fini(p.s) && p.vue) {
    const r = apercu(e.kid, pid, k => appliquerContenu(k, contenu));
    if (r.baisse) {
      const confirmer = 'data-act="fa-pl-ok"';
      return openSheet(feuilleApercu(e.kid, pid, r, {confirmer, envoi: quand(e.le)}));
    }
  }
  await ecrire(contenu, true, ENREGISTRE());
}
export const enregistrerPlan = () => (ouvert.pid ? changerPlan() : creerPlan());
export const enregistrerQuandMeme = () => ecrire(ouvert.attente, true, ENREGISTRE());

/* ——— Retirer ——— */

export function avantRetraitDuPlan({dataset: {gid, pid}}) {
  const vu = trouver({gid, pid});
  if (!vu?.p.ligne) return null;
  ouvert = {gid, pid, ligne: vu.p.ligne};
  const titre = nomPlan(vu.e, pid);
  return {
    titre: esc(L(`Retirer «${NB}${titre}${NB}»${NB}?`, `إزالة «${titre}»؟`)),
    texte: L(
      'Il ne contient aucune donnée. La tablette le retirera aussi. Les autres plans ne changent pas.',
      'لا تحتوي على أي بيانات. ستزيلها اللوحة أيضًا. لا تتغير الخطط الأخرى.',
    ),
    id: pid,
    bouton: L('Retirer', 'إزالة'),
    danger: true,
  };
}
export async function retirerPlan() {
  const {pid, ligne} = ouvert;
  const {start, end} = ligne.contenu;
  if (!(await ecrire({start, end}, false, L('Plan retiré', 'تمت إزالة الخطة')))) return;
  if (ui.fa?.ou.pid === pid) remonter();
}

/* ——— L'envoi ——— */

/* La version en ligne a avancé : elle remplace la saisie. */
async function montrerActuelle(avant, fa) {
  await relire();
  if (ui.fa !== fa || ouvert !== avant) return;
  const p = trouver(avant)?.p;
  if (!p?.ligne) {
    closeSheet(true);
    return toast(L('Déjà supprimé depuis un autre appareil.', 'حُذف بالفعل من جهاز آخر.'));
  }
  ouvert = ouvrirSur(avant, p);
  openSheet(formulairePlan(p, AVIS.change()));
}
/* Renvoie vrai si c'est fait. */
async function envoyer(action, message) {
  const o = ouvert,
    fa = ui.fa;
  const occuper = oui => $$('#sheet button[type="submit"]').forEach(b => (b.disabled = oui));
  occuper(true);
  const r = await action();
  occuper(false);
  if (ui.fa !== fa) return false; // déconnecté entre-temps
  if (r.ok) {
    if (ouvert === o) closeSheet(true);
    toast(message);
    await relire();
    return true;
  }
  if (r.raison === 'session') {
    closeSheet(true);
    signaler(r.raison);
  } else if (r.raison === 'change' && o.pid) await montrerActuelle(o, fa);
  else {
    const avis = (AVIS_PLAN[r.raison] || AVIS[r.raison] || AVIS.serveur)();
    if (ouvert === o && !$('#sheet').hidden && $('#pln-form')) avertir(avisDe(avis));
    else toast(avis.titre);
    if (r.raison === 'croise' || r.raison === 'termine') await relire(); // la liste affichée est en retard
  }
  return false;
}
