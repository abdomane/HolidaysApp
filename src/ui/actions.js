/* Actions déclenchées par les boutons (data-act). */
import {QR} from '../vendor/qr.js';
import {SAR, SCN, SFR} from '../data/sourates.js';
import {JUZ} from '../data/juz.js';
import {
  IDEAS,
  LANGUES,
  MAXP,
  MAXT,
  MAXV,
  MAX_BA,
  MAX_HA,
  MAX_MOTIFS,
  MAX_RW,
  PIECES_PAR_ETOILE,
} from '../data/programme.js';
import {FB_RULES} from '../data/regles-firebase.js';
import {add, okISO, today} from '../core/dates.js';
import {apercu} from '../core/apercu-plan.js';
import {feuilleApercu} from './components/apercu.js';
import {okId, rid} from '../core/ids.js';
import {FAMILLE} from '../core/reglages.js';
import {AR, G, L} from '../i18n/langue.js';
import {N} from '../i18n/nombres.js';
import {$, $$} from './dom.js';
import {obj, rng, safely} from '../core/outils.js';
import {
  KEY1,
  LS,
  PLANS_KEY,
  UNDO_KEY,
  badKeys,
  readLS,
  save,
  saveNow,
  setBadData,
  setSt,
  setStore,
  st,
  store,
} from '../state/store.js';
import {freshStore, int, normStore} from '../state/schema.js';
import {
  ajouterTache,
  changerDates,
  changerPiecesTache,
  changerReglage,
  changerRevision,
  changerSourate,
  changerTypeJour,
  deplacerTache,
  remettreTache,
  retirerTache,
} from '../core/plan-modifs.js';
import {showAlert} from './alerte.js';
import {exportText} from '../state/sauvegarde.js';
import {NB, esc, wj} from '../core/texte.js';
import {figerNom, freeCol, rwName, tName} from '../regles/taches.js';
import {ICONES_RW, ICONE_DE_DEPART, RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
import {MAL0} from '../data/malus-defaut.js';
import {traduire} from './traduction.js';
import {ui} from '../state/interface.js';
import {day, kidName, retask} from '../state/enfant.js';
import {dfTitle, dirty, famKid, malName, ranked, standings} from '../regles/famille.js';
import {PK, learned, mine, plan} from '../core/memorisation.js';
import {stars} from '../regles/etoiles.js';
import {afficher, creer, renommer, retirer, verifier} from '../core/plans.js';
import {accorderRecompense, refuserRecompense} from '../core/recompenses.js';
import {
  accorderConversion,
  annulerConversion,
  declarer,
  demanderConversion,
  donner,
  valider,
  validerHabitude,
} from '../core/pieces.js';
import {fermerFiche, ouvrirFiche} from './views/fiche.js';
import {enregistrerJour, ouvrirSaisie} from './views/saisie-habitudes.js';
import {planSheet, renommerSheet} from './views/parent-plans.js';
import {
  avantRetraitDuPlan,
  enregistrerQuandMeme,
  nouveauPlan,
  ouvrirPlan,
  retirerPlan,
} from './views/suivi-plans-modifier.js';
import {HA0} from '../data/habitudes-defaut.js';
import {cocher, decocher, etat, validerTout} from '../core/habitudes.js';
import {isFramed} from './plateforme.js';
import {applyTheme} from './theme.js';
import {bounds, hMax} from './views/aujourdhui.js';
import {bilanText} from './views/parent.js';
import {afterRestore, restore} from './restauration.js';
import {ajouterMot, effacerMot, motLu} from './views/mots.js';
import {ecrireObjectif} from './views/objectif.js';
import {STAT} from '../i18n/textes-fixes.js';
import {ic} from './icones.js';
import {adresse, bump, buzz, dansPlus, go, plier, render, setLang, show, switchKid, sync} from './render.js';
import {SY, fbReq} from '../sync/firebase/client.js';
import {afterFam, awardPrizes, syncNow, syncSoon} from '../sync/firebase/synchronisation.js';
import {famCreate, famJoin, famReset, joinLink} from '../sync/firebase/famille.js';
import {lireCode} from '../sync/supabase/liaison.js';
import {choisirPieces} from './components/pieces-a-donner.js';
import {avantSuppression, changerValeur, ouvrirElement, supprimerElement} from './views/suivi-modifier.js';
import {envois, reglages, suivi} from '../sync/supabase/suivi.js';
import {CLE_AVANT_REGLAGES} from '../sync/supabase/reglages.js';
import {avantOubli} from './views/accord.js';
import {ouvrirLien, quitterLien} from './views/lien-parent.js';
import {ouvrirMotDePasse} from './views/mot-de-passe.js';
import {
  accepterAccord,
  actualiserSuivi,
  aller,
  annulerReponse,
  avantEffacement,
  avantRetrait,
  confirmerRecompense,
  demanderCode,
  demanderRetrait,
  effacerEnfant,
  ouvrirRubrique,
  ouvrirPlanLu,
  ouvrirSuivi,
  quitterSuivi,
  refusVautRetrait,
  remonter,
  donnerPieces,
  repondre,
  retirerTablette,
} from './views/suivi-famille.js';
import {dfDraft} from './views/parent-famille.js';
import {ouvrirModeParent} from './views/mode-parent.js';
import {enfantsChoisis} from './views/parent-suivi.js';
import {closeSheet, confirmSheet, copy, openSheet, showText, toast} from './components/fenetres.js';
import {ficheEnfant, kidChooser, kidSheet, onboard, radioVal} from './components/profils.js';
import {gate, mathGate, unlockOk} from './components/porte.js';
import {juzSheet} from './components/fetes.js';

function setLearned(n) {
  const old = learned(st),
    x = day(ui.day),
    h = mine(st, x) ? x.h : {};
  x.h = {...h, n, at: Date.now(), p: PK(st)};
  const nw = learned(st);
  ui.anim = nw > old ? [old, nw] : null;
  sync();
  setTimeout(() => {
    ui.anim = null;
  }, 2000);
}
function moveDay(k) {
  const [lo, hi] = bounds(plan(st)),
    d = add(ui.day, k);
  if (d < lo || d > hi) return;
  ui.day = d;
  ui.hEdit = null;
  ui.lDraft = '';
  render();
}
/* Une bonne action déclarée par l'enfant, en attente du parent. */
function declare(t, cle, c, a) {
  const r = declarer(st, {id: rid(10), t, a, cle, c, note: '', at: Date.now()});
  const msg = {
    attente: L('10 bonnes actions en attente au plus.', '10 أعمال طيبة كحد أقصى قيد الانتظار.'),
    jour: L('5 bonnes actions par jour au plus.', '5 أعمال طيبة كحد أقصى في اليوم.'),
  }[r.refus];
  if (msg) return toast(msg);
  sync();
  toast(L('Envoyée à Papa ou Maman', 'أُرسل إلى بابا أو ماما'));
}
function baSheet(id) {
  const q = st.ba.req.find(x => x.id === id);
  if (q) choisirPieces(q, n => `data-act="ba-grant" data-id="${esc(id)}" data-n="${n}"`);
}
/* Le parent accorde la conversion : les pièces deviennent des étoiles. */
function convert(id) {
  const q = st.ba.creq.find(x => x.id === id),
    r = accorderConversion(st, id, Date.now());
  if (r.refus) return toast(L('Pas assez de pièces d’or.', 'لا تكفي العملات الذهبية.'));
  sync();
  toast(L(`+${N(q.p / PIECES_PAR_ETOILE, 'st')}`, `+${N(q.p / PIECES_PAR_ETOILE, 'st')}`));
}
function grant(qid) {
  const q = accorderRecompense(st, qid, Date.now());
  if (q) sync(true, {gift: rwName(q)});
}
function appliquerDates(a, b) {
  changerDates(st, a, b);
  ui.day = today();
  sync();
}
/* Des dates qui feraient perdre quelque chose sont d'abord montrées (« avant → après »). */
export function setDates() {
  const a = ($('#p-start') || {}).value,
    b = ($('#p-end') || {}).value;
  const {refus} = changerDates(structuredClone(st), a, b);
  if (refus) {
    toast(
      refus === 'dates'
        ? L('Le dernier jour doit être après le premier.', 'يجب أن يكون اليوم الأخير بعد اليوم الأول.')
        : L('Ces dates croisent un autre plan.', 'هذه التواريخ تتقاطع مع خطة أخرى.'),
    );
    render();
    return;
  }
  const r = apercu(st, st.s.pid, k => changerDates(k, a, b));
  if (!r.baisse) return appliquerDates(a, b);
  ui.dates = [a, b];
  const confirmer = 'data-act="dates-ok"';
  openSheet(feuilleApercu(st, st.s.pid, r, {confirmer}), {onClose: () => render()});
}
function setRev(list) {
  changerRevision(st.s, list);
  sync();
}
const LISTES = {
  rw: () => [st.rw.list, RW0],
  ba: () => [st.ba.list, BA0],
  ha: () => [st.ha.list, HA0],
  mt: () => [store.mty, MAL0],
};
/* Nom d'un plan : les deux champs sont dans la fenêtre, rien n'est enregistré avant « Enregistrer ». */
async function traduireChamps(b) {
  const ft = $(b.dataset.ft),
    fa = $(b.dataset.fa);
  if (!ft || !fa) return;
  const fr = ft.value.trim(),
    ar = fa.value.trim(),
    versAr = fr && (!ar || !AR()),
    source = versAr ? fr : ar;
  if (!source)
    return toast(L('Écrivez d’abord le nom dans une des deux langues.', 'اكتبوا الاسم أولًا بإحدى اللغتين.'));
  b.disabled = true;
  try {
    const t = await traduire(source, versAr ? 'fr' : 'ar', versAr ? 'ar' : 'fr');
    const champ = versAr ? fa : ft;
    champ.value = t.slice(0, champ.maxLength);
    toast(L('Traduction proposée : relisez-la.', 'تمّ اقتراح ترجمة: يُرجى مراجعتها.'));
  } catch {
    toast(L('Traduction impossible pour l’instant (connexion ?).', 'تعذّرت الترجمة حاليًا (الاتصال؟).'));
  }
  b.disabled = false;
}
async function proposerTraduction(b) {
  if (b.dataset.w === 'pl') return traduireChamps(b);
  const [liste, defauts] = (LISTES[b.dataset.w] || (() => []))(),
    r = liste && liste.find(x => x.id === b.dataset.id);
  if (!r) return;
  figerNom(r, defauts);
  const fr = (r.t || '').trim(),
    ar = (r.a || '').trim();
  /* on traduit depuis la langue de l'écran, ou depuis la seule version écrite */
  const versAr = fr && (!ar || !AR());
  const source = versAr ? fr : ar;
  if (!source)
    return toast(L('Écrivez d’abord le nom dans une des deux langues.', 'اكتبوا الاسم أولًا بإحدى اللغتين.'));
  b.disabled = true;
  try {
    const t = await traduire(source, versAr ? 'fr' : 'ar', versAr ? 'ar' : 'fr');
    r[versAr ? 'a' : 't'] = t;
    if (!versAr && b.dataset.w === 'mt') r.k = '';
    const champ = document.querySelector(
      `[data-${b.dataset.w}="${CSS.escape(r.id)}"][data-lg="${versAr ? 'a' : 't'}"]`,
    );
    if (champ) champ.value = t;
    save();
    toast(L('Traduction proposée : relisez-la.', 'تمّ اقتراح ترجمة: يُرجى مراجعتها.'));
  } catch {
    toast(L('Traduction impossible pour l’instant (connexion ?).', 'تعذّرت الترجمة حاليًا (الاتصال؟).'));
  }
  b.disabled = false;
}
function plage(ajouter) {
  const a = Number(($('#rg-a') || {}).value),
    b = Number(($('#rg-b') || {}).value);
  if (!SCN[a - 1] || !SCN[b - 1]) return;
  ui.rgA = a;
  ui.rgB = b;
  const set = new Set(st.s.rev.l);
  rng(Math.min(a, b), Math.max(a, b)).forEach(n => (ajouter ? set.add(n) : set.delete(n)));
  setRev([...set]);
}
function applyMem(n, a, b) {
  if (!changerSourate(st, {n, a, b})) {
    toast(L('Rien à changer', 'لا شيء للتغيير'));
    return;
  }
  ui.prev = null;
  ui.hEdit = null;
  sync();
  toast(L(`Programme${NB}: sourate ${SFR[n - 1]}`, `البرنامج: سورة ${SAR[n - 1]}`));
}
function moveTask(id, k) {
  if (!deplacerTache(st.s, id, k)) return;
  retask();
  sync();
}
/* Une action qui demande confirmation (`nom`), puis agit (`nom-ok`) ; la fenêtre se ferme avant `fait`.
   decrire(b) renvoie {titre, texte, bouton, danger, id} ou rien (alors aucune fenêtre ne s'ouvre). */
const confirmee = (nom, decrire, fait) => ({
  [nom]: b => {
    const d = decrire(b);
    if (d) confirmSheet(d.titre, d.texte, `${nom}-ok`, d.id ?? '', d.bouton, d.danger);
  },
  [`${nom}-ok`]: b => {
    closeSheet(true);
    return fait(b);
  },
});
/* Ce que le parent lit après avoir donné un malus : avec le coefficient, ce qui est vraiment retiré. */
function messageDeMalus(enfant, m) {
  const c = store.mco.c,
    motif = malName(m);
  if (!c)
    return L(
      `Malus noté pour ${enfant}${NB}: ${motif}. Aucune étoile retirée (coefficient 0).`,
      `سُجّل خصم على ${enfant}: ${motif}. لم تُخصم أي نجمة (المعامل 0).`,
    );
  const part = c === 1 ? '' : L(', compté pour moitié', '، يُحسب نصفه');
  return L(
    `Malus pour ${enfant}${NB}: ${motif} (−${m.v}${part})`,
    `خصم على ${enfant}: ${motif} (−${m.v}${part})`,
  );
}
export const ACT = {
  'pl-tout'() {
    ui.plOuvert = !ui.plOuvert;
    render();
  },
  'tr-o'(b) {
    ui.tr = b.dataset.v; // sans remonter en haut de l'écran
    history.replaceState(null, '', '#' + adresse());
    render();
  },
  saut: () => $('#contenu').focus(), // un lien changerait l'adresse, donc l'écran
  tab(b) {
    closeSheet(true); // ouvert depuis « Plus »
    go(b.dataset.v);
  },
  plus() {
    const noms = {hashr: ['n2', 'neck'], defis: ['n6', 'trophy'], parent: ['n5', 'lock']};
    const tuile = v => {
      const [nom, icone] = noms[v],
        [fr, ar] = STAT[nom];
      return `<button class="kid${v === ui.view ? ' on' : ''}" data-act="tab" data-v="${v}" style="--km:var(--rasp)">
        <span class="av">${ic(icone)}</span>${L(fr, ar)}</button>`;
    };
    openSheet(
      `<h2 id="sht">${L('Plus', 'المزيد')}</h2><div class="kids">${dansPlus().map(tuile).join('')}</div>`,
    );
  },
  close: () => closeSheet(true),
  prev: () => moveDay(-1),
  next: () => moveDay(1),
  lang: () => setLang(AR() ? 'fr' : 'ar'),
  'maj-ok': () => {
    saveNow();
    location.reload();
  },
  'maj-later': () => {
    $('#maj').hidden = true;
  },
  prub: b => {
    ui.pr = b.dataset.v;
    render();
    window.scrollTo(0, 0);
  },
  who: () => kidChooser(),
  kid: b => {
    switchKid(b.dataset.id);
    closeSheet(true);
    show('aujourdhui');
  },
  pkid: b => {
    switchKid(b.dataset.id);
    render();
  },
  'kid-add': () => {
    ui.thTouched = false;
    kidSheet('add');
  },
  'kid-edit': () => {
    ui.thTouched = true;
    kidSheet('edit');
  },
  'kid-del': () =>
    openSheet(
      `<h2 id="sht">${L(`Supprimer le profil de ${esc(kidName(st))}${NB}?`, `حذف ملف ${esc(kidName(st))}؟`)}</h2><p class="lead">${L('Ses missions, ses étoiles et ses récompenses seront effacées de cet appareil. Pensez à copier la sauvegarde avant.', G('ستُمحى مهامها ونجومها ومكافآتها من هذا الجهاز. يُنصح بحفظ نسخة احتياطية قبل ذلك.', 'ستُمحى مهامه ونجومه ومكافآته من هذا الجهاز. يُنصح بحفظ نسخة احتياطية قبل ذلك.'))}</p><button class="btn danger" data-act="kid-del-ok">${L('Oui, supprimer', 'نعم، احذف')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
    ),
  'kid-del-ok': () => {
    if (store.kids.length < 2) return;
    const id = st.id,
      gid = st.gid;
    store.kids = store.kids.filter(k => k.id !== id);
    delete store.fam.malus[gid];
    if (store.sync) {
      dirty('enfants/' + gid, 'del');
      dirty('malus/' + gid, 'del');
      syncSoon();
    }
    switchKid(store.kids[0].id);
    saveNow();
    closeSheet(true);
    render();
    toast(L('Profil supprimé', 'تم حذف الملف'));
  },
  'go-today': () => {
    ui.day = today();
    ui.hEdit = null;
    render();
  },
  'open-day': b => {
    ui.day = b.dataset.d;
    ui.hEdit = null;
    ui.lDraft = '';
    show('aujourdhui');
  },
  'h-ok': () => {
    const r = plan(st).by[ui.day];
    if (r && r.n) setLearned(r.n);
  },
  'h-other': () => {
    const xd = st.d[ui.day],
      x = mine(st, xd) ? xd.h : {},
      r = plan(st).by[ui.day];
    ui.hEdit = ui.day;
    ui.hVal = typeof x.n === 'number' ? x.n : r && r.kind === 'learn' ? r.n : Math.min(st.s.per, hMax());
    render();
  },
  'h-minus': () => {
    ui.hVal = Math.max(0, ui.hVal - 1);
    const o = $('#h-val');
    if (o) o.textContent = ui.hVal;
  },
  'h-plus': () => {
    ui.hVal = Math.min(hMax(), ui.hVal + 1);
    const o = $('#h-val');
    if (o) o.textContent = ui.hVal;
  },
  'h-save': () => {
    ui.hEdit = null;
    setLearned(ui.hVal);
  },
  'h-cancel': () => {
    ui.hEdit = null;
    render();
  },
  'h-rev': () => {
    const x = day(ui.day),
      h = mine(st, x) ? x.h : {};
    x.h = {...h, r: !h.r, p: PK(st)};
    sync();
  },
  recite: () =>
    gate(() => {
      const m = st.s.mem;
      st.rec = {d: ui.day, at: Date.now(), n: m.n, a: m.a, b: m.b};
      sync(true, {recit: true});
    }, 'recit'),
  'see-cert': () => {
    closeSheet(true);
    show('hashr');
    setTimeout(() => {
      const c = $('#cert');
      if (c) c.scrollIntoView({block: 'center', behavior: 'smooth'});
    }, 120);
  },
  juz: () => juzSheet(),
  'juz-t': b => {
    const n = Number(b.dataset.n),
      x = day(ui.day),
      set = new Set(x.j || []);
    if (set.has(n)) set.delete(n);
    else set.add(n);
    x.j = [...set].sort((a, c) => c - a);
    const on = set.has(n);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    buzz(8);
    save();
  },
  'l-add': () => {
    const inp = $('#l-in'),
      t = (inp ? inp.value : '').trim().slice(0, 80);
    (day(ui.day).l ||= []).push({t, at: Date.now()});
    ui.lDraft = '';
    sync();
  },
  'l-del': b => {
    const l = day(ui.day).l || [];
    l.splice(Number(b.dataset.i), 1);
    sync();
  },
  'e-p': b => {
    const e = (day(ui.day).e ||= {}),
      n = Number(b.dataset.n);
    e.p = e.p === n ? 0 : n;
    sync();
  },
  'a-k': b => {
    const a = (day(ui.day).a ||= {}),
      k = b.dataset.k,
      s = new Set(a.k || []);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    a.k = [...s];
    sync();
  },
  'a-m': b => {
    const a = (day(ui.day).a ||= {}),
      mn = Number(b.dataset.m);
    a.m = a.m === mn ? 0 : mn;
    sync();
  },
  fiche: () => ouvrirFiche(),
  'fiche-imp': () => window.print(),
  'fiche-fin': () => fermerFiche(),
  'dates-ok': () => {
    const d = ui.dates;
    ui.dates = null;
    closeSheet(true);
    if (d) appliquerDates(...d);
  },
  'plan-new': () => openSheet(planSheet()),
  'plan-ren': b => openSheet(renommerSheet(b.dataset.id)),
  'plan-ren-ok': b => {
    renommer(st, b.dataset.id, {t: ($('#pl-ren-t') || {}).value, ta: ($('#pl-ren-a') || {}).value});
    closeSheet(true);
    sync();
    toast(L('Plan renommé', 'تمت إعادة تسمية الخطة'));
  },
  'plan-add': () => {
    const t = (($('#pl-t') || {}).value || '').trim(),
      ta = (($('#pl-ta') || {}).value || '').trim(),
      a = ($('#pl-start') || {}).value,
      b = ($('#pl-end') || {}).value,
      tasks = $$('input[name="pl-tk"]:checked').map(x => x.value);
    const MSG = {
      dates: L('Le dernier jour doit être après le premier.', 'يجب أن يكون اليوم الأخير بعد اليوم الأول.'),
      duree: L('62 jours au plus.', '62 يومًا كحد أقصى.'),
      trop: L(`${MAXP} plans au plus.`, `${MAXP} خطة كحد أقصى.`),
      chevauche: L('Ces dates croisent un autre plan.', 'هذه التواريخ تتقاطع مع خطة أخرى.'),
      taches: L('Choisissez au moins une activité.', 'اختاروا نشاطًا واحدًا على الأقل.'),
    };
    if (!okISO(a) || !okISO(b)) return toast(MSG.dates);
    /* l'enfant affiché, puis les autres enfants cochés : tout est vérifié avant de créer quoi que ce soit */
    const cochés = $$('input[name="pl-kid"]:checked').map(x => x.value);
    const cibles = [st, ...store.kids.filter(k => k !== st && cochés.includes(k.id))];
    const refus = cibles.map(k => [k, verifier(k, {start: a, end: b, tasks}).refus]).filter(([, r]) => r);
    if (refus.length)
      return toast(
        cibles.length === 1
          ? MSG[refus[0][1]]
          : refus.map(([k, r]) => `${kidName(k)}${L(' : ', ': ')}${MSG[r]}`).join(L(' ; ', '؛ ')),
      );
    let r;
    for (const k of cibles) {
      const c = creer(k, {t, ta, start: a, end: b, tasks});
      if (k === st) r = c;
    }
    afficher(st, r.pid);
    closeSheet(true);
    ui.day = today();
    ui.prev = null;
    sync();
    toast(
      L(
        'Plan créé. Réglez maintenant la sourate et les activités.',
        'تم إنشاء الخطة. اضبطوا السورة والأنشطة الآن.',
      ),
    );
  },
  'plan-show': b => {
    if (!afficher(st, b.dataset.id)) return;
    ui.day = today();
    ui.prev = null;
    ui.hEdit = null;
    ui.lDraft = '';
    sync();
  },
  ...confirmee(
    'plan-del',
    b => ({
      titre: L('Retirer ce plan ?', 'إزالة هذه الخطة؟'),
      texte: L(
        'Il ne contient aucune donnée. Les autres plans ne changent pas.',
        'لا تحتوي على أي بيانات. لا تتغير الخطط الأخرى.',
      ),
      id: b.dataset.id,
      bouton: L('Retirer', 'إزالة'),
      danger: true,
    }),
    b => {
      retirer(st, b.dataset.id);
      sync();
    },
  ),
  'x-m': b => {
    const v = ((day(ui.day).x ||= {})[b.dataset.id] ||= {}),
      mn = Number(b.dataset.m);
    v.m = v.m === mn ? 0 : mn;
    sync();
  },
  'x-k': b => {
    const id = b.dataset.id,
      x = day(ui.day),
      v = ((x.x ||= {})[id] ||= {});
    v.k = !v.k;
    v.at = Date.now();
    sync();
  },
  kp: b => {
    const gt = ui.gate;
    if (!gt) return;
    const k = b.dataset.k;
    gt.v = k === 'del' ? (gt.v || '').slice(0, -1) : ((gt.v || '') + k).slice(0, 4);
    $$('#dots i').forEach((i, n) => i.classList.toggle('y', n < gt.v.length));
    if (gt.v.length === 4) {
      if (gt.v === store.pin) unlockOk();
      else {
        bump($('#dots'), 'shake');
        buzz(90);
        gt.v = '';
        setTimeout(() => $$('#dots i').forEach(i => i.classList.remove('y')), 350);
      }
    }
  },
  forgot: () => mathGate(),
  'alert-ok': () => {
    setBadData(false);
    showAlert();
  },
  'bk-illisible': async () => {
    const tx = badKeys()
      .map(k => LS.getItem(k))
      .join('\n');
    if (await copy(tx)) toast(L('Contenu copié', 'تم النسخ'));
    else showText(L('Données illisibles', 'بيانات غير مقروءة'), tx);
  },
  lock: () => {
    ui.unlocked = false;
    show('aujourdhui');
  },
  type: b => {
    changerTypeJour(st.s, b.dataset.d, b.dataset.t);
    sync();
  },
  st: b => {
    const k = b.dataset.k;
    if (!changerReglage(st.s, k, Number(b.dataset.v))) return;
    if (k === 'goal') retask();
    sync();
  },
  'tk-up': b => moveTask(b.dataset.id, -1),
  'tk-down': b => moveTask(b.dataset.id, 1),
  'tk-pc': b => {
    if (changerPiecesTache(st.s, b.dataset.id, Number(b.dataset.v) > 0 ? 1 : -1)) sync();
  },
  'tk-del': b => {
    const id = b.dataset.id,
      nm = tName(id);
    if (retirerTache(st.s, id).refus) {
      toast(L('Gardez au moins une tâche.', 'يجب إبقاء مهمة واحدة على الأقل.'));
      return;
    }
    retask();
    sync();
    toast(L(`Tâche retirée${NB}: ${nm}`, `أُزيلت المهمة: ${nm}`));
  },
  'tk-on': b => {
    const id = b.dataset.id;
    if (remettreTache(st.s, id).refus) {
      toast(L(`${MAXT} tâches au plus.`, `${MAXT} مهام كحد أقصى.`));
      return;
    }
    retask();
    sync();
    toast(L(`Tâche remise${NB}: ${tName(id)}`, `أُعيدت المهمة: ${tName(id)}`));
  },
  'tk-idea': b => {
    const it = IDEAS.find(x => x[0] === b.dataset.k);
    if (!it) return;
    const n = $('#tk-name');
    if (n) {
      n.value = L(it[1], it[2]);
      n.dataset.k = it[0];
    }
    const r1 = document.querySelector(`input[name="tk-ic"][value="${it[3]}"]`),
      r2 = document.querySelector(`input[name="tk-col"][value="${freeCol(it[4])}"]`);
    if (r1) r1.checked = true;
    if (r2) r2.checked = true;
  },
  'tk-add': () => {
    const n = $('#tk-name'),
      t = (n ? n.value : '').trim().slice(0, 40);
    if (!t) {
      toast(L('Indiquez un nom de tâche.', 'يُرجى كتابة اسم المهمة.'));
      if (n) n.focus();
      return;
    }
    const id = 'c' + Date.now().toString(36),
      it = IDEAS.find(x => x[0] === (n.dataset.k || ''));
    const ajout = ajouterTache(st.s, id, {
      t,
      ic: radioVal('tk-ic') || 'star',
      col: radioVal('tk-col') || 'rose',
      note: !!($('#tk-note') || {}).checked,
      lg: LANGUES.includes(radioVal('tk-lg')) ? radioVal('tk-lg') : '',
      k: it && (t === it[1] || t === it[2]) ? it[0] : '',
    });
    if (ajout.refus) {
      toast(L(`${MAXT} tâches au plus.`, `${MAXT} مهام كحد أقصى.`));
      return;
    }
    retask();
    sync();
    if (n) {
      n.value = '';
      n.dataset.k = '';
    }
    toast(L(`Tâche ajoutée${NB}: ${t}`, `أُضيفت المهمة: ${t}`));
  },
  'mem-ok': () => {
    const n = int(($('#m-s') || {}).value, 1, 114, 59),
      c = SCN[n - 1];
    let a = int(($('#m-a') || {}).value, 1, c, 1),
      b = int(($('#m-b') || {}).value, 1, c, c);
    if (b < a) [a, b] = [b, a];
    if (b - a + 1 > MAXV) {
      toast(L(`${MAXV} versets au plus par programme.`, `${MAXV} آية كحد أقصى لكل برنامج.`));
      return;
    }
    const m = st.s.mem,
      newProg = n !== m.n || a !== m.a;
    if (newProg && (learned(st) > 0 || st.rec)) {
      ui.pend = [n, a, b];
      const who = esc(st.s.name.trim() || L('votre enfant', 'طفلك'));
      openSheet(
        `<h2 id="sht">${L(`Nouvelle sourate${NB}?`, 'سورة جديدة؟')}</h2><p class="lead">${L(`Le collier de ${who} repart à zéro pour la sourate ${esc(wj(SFR[n - 1]))}, versets ${a} à ${b}. Les versets déjà notés pour ${esc(wj(SFR[m.n - 1]))} restent dans l’historique, les étoiles gagnées sont gardées${st.rec ? ' et le certificat est conservé' : ''}.`, `سيبدأ عقد ${who} من الصفر لسورة ${SAR[n - 1]}، الآيات ${a} إلى ${b}. تبقى الآيات المسجّلة لسورة ${SAR[m.n - 1]} في السجل، وتُحفظ النجوم المكتسبة${st.rec ? ' والشهادة' : ''}.`)}</p><button class="btn" data-act="mem-yes">${L('Oui, changer de sourate', 'نعم، غيّر السورة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
      );
      return;
    }
    applyMem(n, a, b);
  },
  'mem-yes': () => {
    const p = ui.pend;
    ui.pend = null;
    closeSheet(true);
    if (p) applyMem(p[0], p[1], p[2]);
  },
  juzp: b => {
    const J = JUZ.find(j => String(j[0]) === b.dataset.k);
    if (!J) return;
    const set = new Set(st.s.rev.l),
      r = rng(J[3], J[4]),
      all = r.every(n => set.has(n));
    r.forEach(n => {
      if (all) set.delete(n);
      else set.add(n);
    });
    setRev([...set]);
  },
  /* proposition de traduction du nom d'une récompense, d'une bonne action ou d'un malus */
  trad: b => proposerTraduction(b),
  /* une plage de sourates d'un coup, par exemple d'Al-Ikhlas (112) à An-Nas (114) */
  'rg-add': () => plage(true),
  'rg-del': () => plage(false),
  revt: b => {
    const n = Number(b.dataset.n),
      set = new Set(st.s.rev.l);
    if (set.has(n)) set.delete(n);
    else set.add(n);
    setRev([...set]);
  },
  'pin-save': () => {
    const v = ($('#p-pin') || {}).value || '';
    if (!/^\d{4}$/.test(v)) {
      toast(L('Le code doit avoir 4 chiffres.', 'يجب أن يتكوّن الرمز من 4 أرقام.'));
      return;
    }
    store.pin = v;
    saveNow();
    render();
    toast(L('Code parent enregistré', 'تم حفظ رمز الوالدين'));
  },
  'pin-del': () => {
    store.pin = '';
    saveNow();
    render();
    toast(L('Code parent supprimé', 'تم حذف رمز الوالدين'));
  },
  'rec-ok': () => {
    const m = st.s.mem;
    st.rec = {d: today(), at: Date.now(), n: m.n, a: m.a, b: m.b};
    sync(true, {recit: true});
  },
  'rec-undo': () => {
    st.rec = null;
    sync();
  },
  bonus: b => {
    const avant = st.bonus || 0,
      mot = $('#mot-t')?.value || '';
    st.bonus = int(avant + Number(b.dataset.v), 0, 999, 0);
    const donnee = st.bonus > avant;
    if (donnee) ajouterMot(mot);
    sync();
    if (!donnee && $('#mot-t')) $('#mot-t').value = mot; // retirer une étoile garde le mot en cours d'écriture
  },
  'rw-ask': b => {
    const r = st.rw.list.find(x => x.id === b.dataset.id);
    if (!r || stars(st, plan(st)).avail < r.c) return;
    st.rw.req.push({
      id: 'q' + Date.now().toString(36),
      rid: r.id,
      k: r.k || '',
      t: r.t || (r.a ? '' : L('Récompense', 'مكافأة')),
      ...(r.a ? {a: r.a} : {}),
      c: r.c,
      at: Date.now(),
    });
    sync();
    toast(L('Demande envoyée à Papa ou Maman', 'أُرسل الطلب إلى بابا أو ماما'));
  },
  'rw-cancel': b => {
    refuserRecompense(st, b.dataset.id);
    sync();
  },
  'rw-ok': b => {
    const id = b.dataset.id;
    gate(() => grant(id), 'reward');
  },
  'rw-grant': b => grant(b.dataset.id),
  /* Bonnes actions et pièces d'or */
  'ba-ask': b => {
    const r = st.ba.list.find(x => x.id === b.dataset.id);
    if (r) declare(r.t, r.k, r.c, r.a);
  },
  'ba-other': () => {
    const t = (($('#ba-t') || {}).value || '').trim().slice(0, 60);
    if (!t) return toast(L('Écris ta bonne action.', G('اكتبي عملك الطيب.', 'اكتب عملك الطيب.')));
    declare(t, '', 2);
  },
  'ba-cancel': b => {
    st.ba.req = st.ba.req.filter(q => q.id !== b.dataset.id);
    sync();
  },
  'ba-ok': b => gate(() => baSheet(b.dataset.id), 'bonne'),
  'ba-valid': b => baSheet(b.dataset.id),
  'ba-grant': b => {
    const n = Number(b.dataset.n);
    valider(st, b.dataset.id, n, Date.now());
    closeSheet(true);
    sync();
    toast(n > 0 ? L(`+${N(n, 'pc')}`, `+${N(n, 'pc')}`) : L('Bonne action refusée', 'رُفض العمل الطيب'));
  },
  'ba-add': () => {
    if (st.ba.list.length >= MAX_BA) return;
    const id = 'b' + Date.now().toString(36);
    st.ba.list.push({id, k: '', t: 'Nouvelle bonne action', a: 'عمل طيب جديد', c: 2});
    sync();
    setTimeout(() => {
      const el = $('#bat-' + CSS.escape(id));
      if (el) {
        el.focus();
        el.select();
      }
    }, 60);
  },
  'ba-del': b => {
    st.ba.list = st.ba.list.filter(r => r.id !== b.dataset.id);
    sync();
  },
  'ba-c': b => {
    const r = st.ba.list.find(x => x.id === b.dataset.id);
    if (!r) return;
    r.c = int(r.c + (Number(b.dataset.v) > 0 ? 1 : -1), 1, 20, r.c);
    sync();
  },
  'ba-give': b => {
    const r = st.ba.list.find(x => x.id === b.dataset.id);
    if (!r) return;
    donner(st, {id: rid(10), t: r.t, a: r.a, cle: r.k, n: r.c, at: Date.now()});
    sync();
    toast(L(`+${N(r.c, 'pc')}`, `+${N(r.c, 'pc')}`));
  },
  /* Habitudes du jour */
  'ha-tick': b => {
    const jour = today(),
      id = b.dataset.id,
      r =
        etat(st, id, jour) === 'attente' ? decocher(st, id, jour) : cocher(st, id, jour, rid(10), Date.now());
    if (r.refus) return;
    sync();
    if (etat(st, id, jour)) toast(L('Bravo ! Papa ou Maman va valider.', 'أحسنت! سيؤكّد بابا أو ماما.'));
  },
  'ha-valid': b => {
    const q = st.ba.req.find(x => x.id === b.dataset.id && x.h);
    if (!q) return;
    validerHabitude(st, q.id, Date.now());
    sync();
    toast(q.c ? L(`+${N(q.c, 'pc')}`, `+${N(q.c, 'pc')}`) : L('Habitude validée', 'تم تأكيد العادة'));
  },
  'ha-refuse': b => {
    if (!st.ba.req.some(x => x.id === b.dataset.id && x.h)) return;
    valider(st, b.dataset.id, 0, Date.now());
    sync();
  },
  'ha-valid-all': () => {
    const avant = st.ba.got.length;
    if (!validerTout(st, Date.now())) return;
    const gain = st.ba.got.slice(avant).reduce((t, x) => t + x.n, 0);
    sync();
    toast(gain ? L(`+${N(gain, 'pc')}`, `+${N(gain, 'pc')}`) : L('Habitudes validées', 'تم تأكيد العادات'));
  },
  'ha-jour': () => ouvrirSaisie(),
  'ha-jour-ok': () => {
    if (enregistrerJour()) sync();
  },
  'ha-add': () => {
    if (st.ha.list.length >= MAX_HA) return;
    const id = 'ha' + Date.now().toString(36);
    st.ha.list.push({id, k: '', t: 'Nouvelle habitude', a: 'عادة جديدة', c: 1, i: '⭐'});
    sync();
    setTimeout(() => {
      const el = $('#hat-' + CSS.escape(id));
      if (el) {
        el.focus();
        el.select();
      }
    }, 60);
  },
  'ha-del': b => {
    st.ha.list = st.ha.list.filter(r => r.id !== b.dataset.id);
    sync();
  },
  'ha-c': b => {
    const r = st.ha.list.find(x => x.id === b.dataset.id);
    if (!r) return;
    r.c = int(r.c + (Number(b.dataset.v) > 0 ? 1 : -1), 0, 20, r.c);
    sync();
  },
  'pc-ask': b => {
    const r = demanderConversion(st, Number(b.dataset.b), rid(10), Date.now());
    if (r.refus) return;
    sync();
    toast(L('Demande envoyée à Papa ou Maman', 'أُرسل الطلب إلى بابا أو ماما'));
  },
  'pc-cancel': b => {
    annulerConversion(st, b.dataset.id);
    sync();
  },
  'pc-ok': b => gate(() => convert(b.dataset.id), 'reward'),
  'pc-grant': b => convert(b.dataset.id),
  'pc-refuse': b => {
    annulerConversion(st, b.dataset.id);
    sync();
    toast(L('Demande refusée', 'رُفض الطلب'));
  },
  'rw-refuse': b => {
    refuserRecompense(st, b.dataset.id);
    sync();
    toast(L('Demande refusée', 'رُفض الطلب'));
  },
  'rw-add': () => {
    if (st.rw.list.length >= MAX_RW) return;
    const id = 'r' + Date.now().toString(36);
    st.rw.list.push({id, k: '', t: 'Nouvelle récompense', a: 'مكافأة جديدة', c: 10});
    sync();
    setTimeout(() => {
      const el = $('#rwt-' + CSS.escape(id));
      if (el) {
        el.focus();
        el.select();
      }
    }, 60);
  },
  'rg-compris': () => {
    for (const gid of [st.gid, FAMILLE]) reglages.compris(gid);
    render();
  },
  'mot-lu': b => {
    motLu(b.dataset.id);
    save();
    render();
    ($('#mot button') || $('#focus button') || $('#dayhead button:not([disabled])'))?.focus({
      preventScroll: true,
    });
  },
  'mot-del': b => {
    effacerMot(b.dataset.id);
    save();
    render();
    $('#mot-t').focus({preventScroll: true});
  },
  'obj-idee': b => ecrireObjectif(b.textContent),
  'obj-non': () => ecrireObjectif(''),
  'pan-ouvre': b => plier(b.dataset.id, true),
  'pan-ferme': b => plier(b.dataset.id, false),
  'pan-go': b => {
    const el = $('#pan-' + CSS.escape(b.dataset.id));
    if (!el) return;
    el.scrollIntoView({behavior: 'smooth', block: 'center'});
    bump(el, 'just');
  },
  'rw-ic': b => {
    const r = st.rw.list.find(x => x.id === b.dataset.id);
    if (!r) return;
    const actuel = r.ic || ICONE_DE_DEPART[r.k] || 'gift';
    r.ic = ICONES_RW[(ICONES_RW.indexOf(actuel) + 1) % ICONES_RW.length];
    sync();
  },
  'rw-del': b => {
    st.rw.list = st.rw.list.filter(r => r.id !== b.dataset.id);
    sync();
  },
  'rw-c': b => {
    const r = st.rw.list.find(x => x.id === b.dataset.id);
    if (!r) return;
    const up = Number(b.dataset.v) > 0;
    r.c = int(r.c + (up ? (r.c >= 10 ? 5 : 1) : -(r.c > 10 ? 5 : 1)), 1, 200, r.c);
    sync();
  },
  /* Malus */
  mk: b => {
    ui.mk = b.dataset.g;
    render();
  },
  'mal-add': b => {
    const m = store.mty.find(x => x.id === b.dataset.id),
      g = ui.mk || st.gid;
    if (!m) return;
    const now = Date.now(),
      id = rid(10);
    (store.fam.malus[g] ||= {})[id] = {
      id,
      d: today(),
      k: m.k,
      t: m.t,
      ...(m.a ? {a: m.a} : {}),
      v: m.v,
      r: 0,
      x: 0,
      at: now,
      u: now,
    };
    dirty(`malus/${g}/${id}`);
    sync();
    buzz(30);
    toast(messageDeMalus(famKid(g).n, m));
  },
  'mal-r': b => {
    const e = (store.fam.malus[b.dataset.g] || {})[b.dataset.id];
    if (!e) return;
    e.r = e.r ? 0 : 1;
    e.u = Date.now();
    dirty(`malus/${b.dataset.g}/${e.id}`);
    sync();
  },
  'mal-del': b => {
    const e = (store.fam.malus[b.dataset.g] || {})[b.dataset.id];
    if (!e) return;
    e.x = 1;
    e.u = Date.now();
    dirty(`malus/${b.dataset.g}/${e.id}`);
    sync();
    toast(L('Malus supprimé', 'تم حذف الخصم'));
  },
  'mt-v': b => {
    const m = store.mty.find(x => x.id === b.dataset.id);
    if (!m) return;
    m.v = int(m.v + Number(b.dataset.v), 1, 20, m.v);
    save();
    render();
  },
  'mt-del': b => {
    if (store.mty.length < 2) return;
    store.mty = store.mty.filter(x => x.id !== b.dataset.id);
    save();
    render();
  },
  'mt-add': () => {
    if (store.mty.length >= MAX_MOTIFS) return;
    const id = 'm' + Date.now().toString(36);
    store.mty.push({id, k: '', t: 'Nouveau malus', a: 'خصم جديد', v: 2});
    ui.mtOpen = true;
    save();
    render();
    setTimeout(() => {
      const el = document.querySelector(`[data-mt="${id}"]`);
      if (el) {
        el.focus();
        el.select();
      }
    }, 60);
  },
  /* Défis */
  'df-b': b => {
    const D = dfDraft(),
      up = Number(b.dataset.v) > 0;
    D.b = int(D.b + (up ? (D.b >= 10 ? 5 : 1) : -(D.b > 10 ? 5 : 1)), 0, 100, D.b);
    render();
  },
  'df-o': b => {
    const D = dfDraft();
    D.o = int(D.o + Number(b.dataset.v), 1, 999, D.o);
    D.oT = 1;
    render();
  },
  'df-add': () => {
    const D = dfDraft();
    if (D.k.length < 2) {
      toast(L('Choisissez au moins deux enfants.', 'يُرجى اختيار طفلين على الأقل.'));
      return;
    }
    if (!okISO(D.d1) || !okISO(D.d2) || D.d2 < D.d1) {
      toast(L('Vérifiez les dates.', 'يُرجى التحقق من التواريخ.'));
      return;
    }
    const id = rid(10),
      now = Date.now();
    store.fam.defis[id] = {
      id,
      t: D.t.trim().slice(0, 60),
      ty: D.ty,
      d1: D.d1,
      d2: D.d2,
      k: [...D.k],
      pr: D.pr.trim().slice(0, 80),
      b: D.b,
      o: D.o,
      u: now,
      x: 0,
      fin: null,
    };
    dirty('defis/' + id);
    ui.df = null;
    sync();
    toast(
      L(
        'Défi lancé : il apparaît dans l’onglet Défis de chaque enfant.',
        'تم إطلاق التحدي: يظهر في تبويب التحديات لكل طفل.',
      ),
    );
  },
  ...confirmee(
    'df-close',
    b => {
      const df = store.fam.defis[b.dataset.id];
      return (
        df && {
          titre: esc(L(`Clôturer « ${dfTitle(df)} »${NB}?`, `إنهاء «${dfTitle(df)}»؟`)),
          texte: L(
            'Le résultat est figé et annoncé sur les tablettes. Les étoiles bonus sont données tout de suite.',
            'تُثبَّت النتيجة وتُعلَن على اللوحات، وتُمنح النجوم الإضافية فورًا.',
          ),
          id: df.id,
          bouton: L('Clôturer et annoncer', 'إنهاء وإعلان النتيجة'),
        }
      );
    },
    b => {
      const df = store.fam.defis[b.dataset.id];
      if (!df || df.fin) return;
      const S = ranked(standings(df)),
        tot = S.reduce((a, s) => a + s.f, 0);
      df.fin = {
        at: Date.now(),
        ok: tot >= df.o,
        w: S.length && S[0].pct > 0 ? S.filter(s => s.r === 1).map(s => s.g) : [],
        cl: S.map(s => [s.g, Math.round(s.pct * 1000) / 1000, s.f]),
      };
      df.u = Date.now();
      dirty('defis/' + df.id);
      awardPrizes();
      sync();
      afterFam();
      toast(L('Défi clôturé', 'تم إنهاء التحدي'));
    },
  ),
  ...confirmee(
    'df-del',
    b => {
      const df = store.fam.defis[b.dataset.id];
      return (
        df && {
          titre: esc(L(`Supprimer « ${dfTitle(df)} »${NB}?`, `حذف «${dfTitle(df)}»؟`)),
          texte: L(
            'Il disparaît de toutes les tablettes. Les étoiles bonus déjà données sont gardées.',
            'سيختفي من كل اللوحات. تبقى النجوم الإضافية الممنوحة.',
          ),
          id: df.id,
          bouton: L('Oui, supprimer', 'نعم، احذف'),
          danger: true,
        }
      );
    },
    b => {
      const df = store.fam.defis[b.dataset.id];
      if (!df) return;
      df.x = 1;
      df.u = Date.now();
      dirty('defis/' + df.id);
      sync();
    },
  ),
  /* Suivi à distance : relier la tablette au compte d'un parent */
  'rl-go': async () => {
    if (ui.rlOn) return;
    const code = lireCode(ui.rlCode),
      enfants = enfantsChoisis();
    ui.rlErr = !code ? 'saisie' : enfants.length ? '' : 'enfant';
    if (ui.rlErr) return render();
    ui.rlOn = true;
    render();
    const r = await suivi.relier(code, enfants);
    ui.rlOn = false;
    ui.rlErr = r.ok ? '' : r.raison;
    if (r.ok) {
      ui.rlCode = '';
      ui.rlK = null;
      toast(L('Tablette reliée', 'تم ربط اللوحة'));
      envois.maintenant();
    }
    render();
  },
  ...confirmee(
    'rl-quit',
    () => ({
      titre: L(`Délier cette tablette${NB}?`, 'فصل هذه اللوحة عن حسابكم؟'),
      texte: L(
        'Elle n’enverra plus rien. Ce qui est déjà en ligne reste dans votre compte. Retirez aussi cette tablette ' +
          'depuis votre téléphone.',
        'لن ترسل أي شيء بعد الآن. يبقى ما أُرسل من قبل في حسابكم. أزيلوا هذه اللوحة أيضًا من هاتفكم.',
      ),
      bouton: L('Délier', 'فصل'),
      danger: true,
    }),
    () => {
      suivi.delier();
      render();
      toast(L('Tablette déliée', 'تم فصل اللوحة'));
    },
  ),
  /* Téléphone du parent */
  'ac-enfant': () => {
    history.pushState({premier: 'enfant'}, '');
    ficheEnfant();
  },
  'ac-retour': () => history.back(), // la suite est dans « popstate » (events.js)
  'fa-ouvrir': () => {
    history.pushState({premier: 'parent'}, '');
    ouvrirSuivi();
  },
  'fa-lire': () => actualiserSuivi(),
  'fa-rep': b => repondre(b),
  'fa-pieces': b => donnerPieces(b),
  'fa-rec': b => confirmerRecompense(b),
  'fa-enfant': b => aller({gid: b.dataset.gid}),
  'fa-rub': b => ouvrirRubrique(b.dataset.v),
  'fa-plan': b => ouvrirPlanLu(b.dataset.pid),
  'fa-pl-neuf': b => nouveauPlan(b),
  'fa-pl-nom': b => ouvrirPlan(b),
  'fa-pl-ok': () => enregistrerQuandMeme(),
  ...confirmee('fa-pl-suppr', avantRetraitDuPlan, () => retirerPlan()),
  'fa-el': b => ouvrirElement(b),
  'fa-el-c': b => changerValeur(b),
  ...confirmee('fa-el-suppr', avantSuppression, () => supprimerElement()),
  'fa-compte': () => aller({compte: true}),
  'fa-haut': () => remonter(),
  'fa-annul': b => annulerReponse(b),
  'fa-code': b => demanderCode(b),
  'fa-mdp': () => ouvrirMotDePasse(),
  'lp-encore': () => ouvrirLien(),
  'lp-fin': () => quitterLien(),
  'fa-accord': b => accepterAccord(b),
  'fa-refus': b => {
    if (refusVautRetrait()) return ACT['fa-oubli'](b);
    ACT['fa-retour']();
    toast(
      L('Rien n’est envoyé : l’application marche comme avant.', 'لا يُرسَل أي شيء: يعمل التطبيق كما كان.'),
    );
  },
  ...confirmee('fa-oubli', avantOubli, () => demanderRetrait()),
  ...confirmee(
    'fa-ret',
    b => avantRetrait(b.dataset.id),
    b => retirerTablette(b.dataset.id),
  ),
  ...confirmee(
    'fa-effacer',
    b => avantEffacement(b.dataset.gid),
    b => effacerEnfant(b.dataset.id),
  ),
  'fa-retour': () => {
    const pas = history.state?.premier;
    quitterSuivi();
    show('aujourdhui', true);
    onboard();
    if (pas) history.back();
  },
  ...confirmee(
    'fa-quit',
    () => ({
      titre: L(`Se déconnecter${NB}?`, 'تسجيل الخروج؟'),
      texte: L(
        'Cet appareil n’affichera plus vos enfants. Rien n’est effacé, ni en ligne ni sur les tablettes.',
        'لن يعرض هذا الجهاز أطفالكم بعد الآن. لا يُحذف أي شيء، لا على الإنترنت ولا على اللوحات.',
      ),
      bouton: L('Se déconnecter', 'تسجيل الخروج'),
    }),
    () => ACT['fa-retour'](),
  ),
  /* Famille connectée */
  'fam-create': () => famCreate(),
  'fam-join': () => famJoin(ui.fbJoin || ($('#fb-join') || {}).value),
  'join-ok': b => {
    closeSheet(true);
    famJoin(b.dataset.code);
  },
  'fam-sync': async () => {
    await syncNow();
    toast(
      SY.ok
        ? L('Scores à jour', 'النتائج محدّثة')
        : L('Pas de connexion : réessayez plus tard.', 'لا يوجد اتصال: يُرجى المحاولة لاحقًا.'),
    );
  },
  'fam-inv': () => {
    if (!store.sync) return;
    const link = joinLink();
    if (location.protocol === 'file:') {
      openSheet(
        `<h2 id="sht">${L('Inviter une tablette', 'دعوة لوحة')}</h2><p class="warn">${L('L’application est ouverte depuis un fichier de cet appareil : un lien d’invitation ne fonctionnerait pas sur une autre tablette. Ouvrez l’application depuis son adresse web (https://…) pour inviter une tablette.', 'التطبيق مفتوح من ملف على هذا الجهاز: لن يعمل رابط الدعوة على لوحة أخرى. افتح التطبيق من عنوانه على الويب (https://…) لدعوة لوحة.')}</p><p class="lab">${L('Code de la famille, à garder : il se colle dans « Rejoindre une famille » sur l’application en ligne', 'رمز العائلة، احتفظ به: يُلصق في «الانضمام إلى عائلة» في التطبيق على الإنترنت')}</p><textarea class="in ta code" rows="3" readonly aria-label="${L('Code de la famille', 'رمز العائلة')}">${esc(store.sync.url + '~' + store.sync.fam)}</textarea><button class="btn" data-act="fam-copy-code">${L('Copier le code', 'نسخ الرمز')}</button>`,
      );
      return;
    }
    openSheet(
      `<h2 id="sht">${L('Inviter une tablette', 'دعوة لوحة')}</h2><p class="lead">${L('Sur la tablette de l’autre enfant, scannez ce code avec l’appareil photo ou Google Lens. Le lien s’ouvre dans Chrome et l’application propose de relier la tablette.', 'على لوحة الطفل الآخر، امسح هذا الرمز بالكاميرا أو Google Lens. يُفتح الرابط في Chrome ويقترح التطبيق ربط اللوحة.')}</p><div class="qrw">${QR.svg(link, L('QR code d’invitation', 'رمز QR للدعوة'))}</div><p class="lab">${L('Ou envoyez ce lien', 'أو أرسل هذا الرابط')}</p><textarea class="in ta code" rows="3" readonly aria-label="${L('Lien d’invitation', 'رابط الدعوة')}">${esc(link)}</textarea><button class="btn" data-act="fam-copy">${L('Copier le lien', 'نسخ الرابط')}</button>${isFramed() ? `<p class="warn" style="margin-top:14px">${L('Ceci est l’aperçu : ce lien ouvre l’aperçu, pas l’application installée. Invitez les tablettes depuis l’application installée.', 'هذه معاينة: هذا الرابط يفتح المعاينة وليس التطبيق المثبت. يُرجى دعوة اللوحات من التطبيق المثبت.')}</p>` : ''}`,
    );
  },
  'fam-copy-code': async () => {
    if (!store.sync) return;
    const t = store.sync.url + '~' + store.sync.fam;
    if (await copy(t)) toast(L('Code copié', 'تم نسخ الرمز'));
    else showText(L('Code de la famille', 'رمز العائلة'), t);
  },
  'fam-copy': async () => {
    const t = joinLink();
    if (await copy(t)) toast(L('Lien copié', 'تم نسخ الرابط'));
    else showText(L('Lien d’invitation', 'رابط الدعوة'), t);
  },
  'fb-rules': async () => {
    if (await copy(FB_RULES)) toast(L('Règles copiées', 'تم نسخ القواعد'));
    else showText(L('Règles Firebase', 'قواعد Firebase'), FB_RULES);
  },
  ...confirmee(
    'fam-quit',
    () => ({
      titre: L(`Déconnecter cette tablette${NB}?`, 'فصل هذه اللوحة؟'),
      texte: L(
        'Ses scores ne seront plus partagés et les défis avec les autres tablettes disparaîtront d’ici. Vous pourrez la relier de nouveau avec un lien d’invitation.',
        'لن تُشارَك نتائجها بعد الآن، وستختفي من هنا التحديات مع اللوحات الأخرى. يمكن ربطها من جديد برابط دعوة.',
      ),
      bouton: L('Déconnecter', 'فصل'),
      danger: true,
    }),
    () => {
      const S = store.sync;
      if (S) fbReq('PATCH', `${S.url}/familles/${S.fam}.json`, cloudRemoval()).catch(() => {});
      famReset();
      saveNow();
      render();
      toast(L('Tablette déconnectée de la famille', 'تم فصل اللوحة عن العائلة'));
    },
  ),
  ...confirmee(
    'fam-kick',
    b => {
      const f = famKid(b.dataset.id);
      return {
        titre: esc(L(`Retirer ${f.n} de la famille${NB}?`, `إزالة ${f.n} من العائلة؟`)),
        texte: L(
          'Ses scores, ses malus et sa place dans les défis disparaissent de toutes les tablettes. À utiliser si la tablette de cet enfant a été effacée ou n’est plus utilisée.',
          'ستختفي نتائجه وخصوماته ومكانه في التحديات من كل اللوحات. استعمل هذا إذا مُسحت لوحة هذا الطفل أو لم تعد مستعملة.',
        ),
        id: b.dataset.id,
        bouton: L('Retirer de la famille', 'إزالة من العائلة'),
        danger: true,
      };
    },
    b => {
      const g = b.dataset.id;
      if (!okId(g) || store.kids.some(k => k.gid === g)) return;
      delete store.fam.enfants[g];
      delete store.fam.malus[g];
      dirty('enfants/' + g, 'del');
      dirty('malus/' + g, 'del');
      for (const df of Object.values(store.fam.defis))
        if (df.k.includes(g)) {
          df.k = df.k.filter(x => x !== g);
          df.u = Date.now();
          dirty('defis/' + df.id);
        }
      sync();
      toast(L('Enfant retiré de la famille', 'تمت إزالة الطفل من العائلة'));
    },
  ),
  'bilan-copy': async () => {
    const tx = bilanText();
    if (await copy(tx)) toast(L('Bilan copié', 'تم نسخ الحصيلة'));
    else showText(L('Bilan des vacances', 'حصيلة العطلة'), tx);
  },
  'bk-copy': async () => {
    const tx = exportText();
    if (await copy(tx)) toast(L('Sauvegarde copiée', 'تم نسخ النسخة الاحتياطية'));
    else showText(L('Sauvegarde', 'النسخة الاحتياطية'), tx);
  },
  'bk-dl': () => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportText()], {type: 'application/json'}));
      a.download = `sauvegarde-vacances-${today()}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 800);
    } catch {
      toast(L('Téléchargement impossible ici : utilisez Copier.', 'التنزيل غير ممكن هنا: استخدم النسخ.'));
    }
  },
  ...confirmee(
    'bk-load',
    () => {
      const v = (($('#bk-in') || {}).value || '').trim();
      const x = safely(() => JSON.parse(v), null);
      if (!obj(x) || !(Array.isArray(x.kids) || obj(x.s))) {
        toast(L('Ce texte n’est pas une sauvegarde valide.', 'هذا النص ليس نسخة احتياطية صالحة.'));
        return;
      }
      ui.pendBk = x; // la sauvegarde attend la réponse du parent
      return {
        titre: L(`Restaurer cette sauvegarde${NB}?`, 'استرجاع هذه النسخة؟'),
        texte: L(
          'Les données actuelles de tous les enfants seront remplacées. Elles sont d’abord mises de côté : vous ' +
            'pourrez annuler.',
          'ستُستبدَل البيانات الحالية لكل الأطفال. تُحفظ أولًا جانبًا، ويمكنكم التراجع.',
        ),
        bouton: L('Restaurer', 'استرجاع'),
        danger: true,
      };
    },
    () => {
      const x = ui.pendBk;
      ui.pendBk = null;
      if (!x) return;
      saveNow();
      try {
        LS.setItem(UNDO_KEY, JSON.stringify(store));
      } catch {
        toast(
          L(
            'Restauration annulée : impossible de mettre les données actuelles de côté.',
            'أُلغي الاسترجاع: تعذّر حفظ البيانات الحالية جانبًا.',
          ),
        );
        return;
      }
      const corrigees = restore(x).length;
      toast(
        corrigees
          ? L(
              `Sauvegarde restaurée (${corrigees} valeur(s) abîmée(s) corrigée(s))`,
              `تم استرجاع النسخة الاحتياطية (تصحيح ${corrigees} قيمة تالفة)`,
            )
          : L('Sauvegarde restaurée', 'تم استرجاع النسخة الاحتياطية'),
      );
    },
  ),
  ...confirmee(
    'bk-undo',
    () => ({
      titre: L(`Annuler la dernière restauration${NB}?`, 'التراجع عن آخر استرجاع؟'),
      texte: L(
        'Les données d’avant la restauration reviendront. Ce qui a été noté depuis sera perdu.',
        'ستعود البيانات التي كانت قبل الاسترجاع. وسيضيع ما سُجّل بعده.',
      ),
      bouton: L('Annuler la restauration', 'التراجع'),
      danger: true,
    }),
    () => {
      const x = readLS(UNDO_KEY);
      if (!x) return;
      LS.removeItem(UNDO_KEY);
      setStore(normStore(x));
      afterRestore();
      toast(L('Restauration annulée', 'تم التراجع عن الاسترجاع'));
    },
  ),
  reset: () =>
    openSheet(
      `<h2 id="sht">${L(`Tout effacer${NB}?`, 'مسح كل شيء؟')}</h2><p class="lead">${L('Les profils, les missions notées, les étoiles, les récompenses et les réglages seront supprimés de cet appareil. Pensez à copier la sauvegarde avant.', 'ستُحذف الملفات والمهام المسجّلة والنجوم والمكافآت والإعدادات من هذا الجهاز. يُنصح بحفظ نسخة احتياطية قبل ذلك.')}</p><button class="btn danger" data-act="reset-ok">${L('Oui, tout effacer', 'نعم، امسح كل شيء')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
    ),
  'reset-ok': () => toutEffacer(''),
  'reset-force': b => {
    closeSheet(true);
    wipe(b.dataset.id);
  },
  'md-parent': () => ouvrirModeParent(),
  'md-parent-ok': () => {
    if ($('#md-coche').checked) return toutEffacer('parent');
    toast(L('Cochez la case pour continuer.', 'ضعوا علامة في المربع للمتابعة.'));
    $('#md-coche').focus();
  },
};
/* suite : 'parent' ouvre ensuite la connexion du parent, vide revient au premier lancement. */
async function toutEffacer(suite) {
  const S = store.sync;
  closeSheet(true);
  if (!S) return wipe(suite);
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  try {
    await fbReq('PATCH', `${S.url}/familles/${S.fam}.json`, cloudRemoval());
  } catch {
    confirmSheet(
      L('La base ne répond pas', 'القاعدة لا تستجيب'),
      L(
        'Les enfants de cette tablette resteront visibles sur les autres tablettes. Réessayez avec Internet, ou ' +
          'effacez quand même.',
        'سيبقى أطفال هذه اللوحة ظاهرين على اللوحات الأخرى. أعيدوا المحاولة مع ' +
          'الإنترنت، أو امسحوا رغم ذلك.',
      ),
      'reset-force',
      suite,
      L('Effacer quand même', 'المسح رغم ذلك'),
      true,
    );
    return;
  }
  wipe(suite);
}
function wipe(suite) {
  if (LS) [UNDO_KEY, PLANS_KEY, KEY1, CLE_AVANT_REGLAGES, ...badKeys()].forEach(k => LS.removeItem(k));
  suivi.delier();
  ui.rlCode = '';
  ui.rlK = null;
  setBadData(false);
  const lg = store.lang;
  setStore(freshStore());
  store.lang = lg;
  setSt(store.kids[0]);
  applyTheme();
  ui.unlocked = false;
  ui.prev = null;
  ui.lastStars = null;
  saveNow();
  closeSheet(true);
  show('aujourdhui');
  if (suite === 'parent') ouvrirSuivi();
  else onboard();
}
/* Ce qu’il faut retirer de la base quand cette tablette quitte la famille. */
function cloudRemoval() {
  const mine = new Set(store.kids.map(k => k.gid)),
    patch = {},
    now = Date.now();
  for (const g of mine) {
    patch['enfants/' + g] = null;
    patch['malus/' + g] = null;
  }
  for (const df of Object.values(store.fam.defis)) {
    if (!df.k.some(g => mine.has(g))) continue;
    patch['defis/' + df.id] = df.k.every(g => mine.has(g))
      ? {...df, x: 1, u: now}
      : {...df, k: df.k.filter(g => !mine.has(g)), u: now};
  }
  return patch;
}
