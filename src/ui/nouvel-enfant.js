/* Créer un enfant : la fiche, puis « Son programme » que le parent compose (components/programme.js). Rien n'est
   enregistré avant la fin de cette étape. */
import {revisionNeuve} from '../core/choix-sourates.js';
import {add, okISO, span, today} from '../core/dates.js';
import {plan} from '../core/memorisation.js';
import {safely} from '../core/outils.js';
import {termine} from '../core/plans.js';
import {NB} from '../core/texte.js';
import {THEMES} from '../data/themes.js';
import {L} from '../i18n/langue.js';
import {newBadges} from '../regles/etoiles.js';
import {ui} from '../state/interface.js';
import {freshKid} from '../state/schema.js';
import {saveNow, st, store} from '../state/store.js';
import {OUVERT} from '../sync/supabase/suivi.js';
import {$} from './dom.js';
import {isFramed} from './plateforme.js';
import {render, show, switchKid} from './render.js';
import {applyTheme} from './theme.js';
import {closeSheet, toast} from './components/fenetres.js';
import {lireNouveauCode} from './components/porte.js';
import {ficheEnfant, garderBrouillon, kidSheet, radioVal} from './components/profils.js';
import {aideDates, composerProgramme, garderProgramme, oublierProgramme} from './components/programme.js';

/* Ce que le parent a choisi, pour les réglages d'un plan neuf. Sans mémorisation, `mem` garde sa valeur de repli,
   jamais montrée ; sans révision, la liste est vide. */
const reglages = ({tasks, cust, mem, rev = revisionNeuve([])}) => ({tasks, cust, rev, ...(mem && {mem})});

/* ——— Le premier enfant ——— */

/* Le code parent du premier lancement : obligatoire, saisi deux fois comme au changement de code. Rend '' et le dit
   sinon, sans rien effacer de la fiche. */
function codeDeLaFiche() {
  const saisi = $('#ob-pin').value.trim();
  if (!saisi) toast(L('Choisissez un code parent à 4 chiffres.', 'اختاروا رمز الوالدين من 4 أرقام.'));
  const code = saisi ? lireNouveauCode('#ob-pin', '#ob-pin2') : '';
  if (!code) $(/^\d{4}$/.test(saisi) ? '#ob-pin2' : '#ob-pin').focus();
  return code;
}
export function validerFiche() {
  const a = $('#ob-start').value,
    b = $('#ob-end').value;
  if (!okISO(a) || !okISO(b) || b < a) return toast(L('Vérifiez les dates.', 'يُرجى التحقق من التواريخ.'));
  const pin = codeDeLaFiche();
  if (!pin) return;
  const profil = {
    name: $('#ob-name').value.trim().slice(0, 30),
    g: radioVal('ob-g') === 'm' ? 'm' : 'f',
    theme: THEMES[radioVal('ob-th')] ? radioVal('ob-th') : 'rasp',
    start: a,
    end: span(a, b).length > 62 ? add(a, 61) : b,
  };
  garderBrouillon();
  if (OUVERT) history.pushState({premier: 'programme'}, '');
  composerProgramme({
    prenom: profil.name,
    start: profil.start,
    end: profil.end,
    bouton: L(`C’est parti${NB}!`, 'هيا بنا!'),
    verrou: true,
    retour: () => (OUVERT ? history.back() : revenirALaFiche()), // la suite est dans « popstate » (events.js)
    suite: choix => creerLePremier(profil, pin, choix),
  });
}
export function revenirALaFiche() {
  garderProgramme();
  ficheEnfant();
}
function creerLePremier(profil, pin, choix) {
  Object.assign(st.s, profil, reglages(choix));
  store.pin = pin;
  st.ok = true;
  ui.obDraft = null;
  const pas = history.state?.premier;
  applyTheme();
  newBadges(st, plan(st));
  saveNow();
  closeSheet(true);
  ui.day = today();
  show('aujourdhui', true);
  if (pas) history.go(pas === 'programme' ? -2 : -1); // le « retour » du téléphone ne doit pas rester sans effet
  safely(() => {
    if (!isFramed() && navigator.storage && navigator.storage.persist)
      navigator.storage.persist().catch(() => {});
  });
}

/* ——— Les enfants suivants ——— */

const placePrise = () =>
  store.kids.length >= 8 && (toast(L('8 profils au plus.', '8 ملفات كحد أقصى.')), true);

/* profil : {name, g, theme}. Les dates viennent du plan de l'enfant affiché, sauf s'il est terminé. */
export function validerProfil(profil) {
  if (placePrise()) return;
  const {start, end} = termine(st) ? freshKid().s : st.s;
  composerProgramme({
    prenom: profil.name,
    start,
    end,
    aide: aideDates({start, end}),
    bouton: L('Créer le profil', 'إنشاء الملف'),
    reprendre: {
      nom: st.s.name.trim() || L('l’enfant actuel', 'الطفل الحالي'),
      suite: () => creerLeSuivant(profil, programmeDe(st)),
    },
    retour: () => {
      garderProgramme();
      kidSheet('add', profil);
    },
    suite: choix => creerLeSuivant(profil, {s: {start, end, ...reglages(choix)}}),
  });
}
/* Le programme d'un autre enfant : dates, missions, sourates, rythme, types de journée, et ses récompenses. */
function programmeDe({s, rw}) {
  const {start, end, per, cdl, goal, tasks, cust, types, mem, rev} = structuredClone(s);
  return {
    s: {start, end, per, cdl, goal, tasks, cust, types, mem, rev: {t: rev.t, auto: rev.auto, l: rev.l}},
    recompenses: rw.list.map(r => ({...r})),
  };
}
function creerLeSuivant(profil, {s, recompenses}) {
  if (placePrise()) return;
  const k = freshKid('k' + Date.now().toString(36));
  k.ok = true;
  Object.assign(k.s, profil, s);
  if (recompenses) k.rw.list = recompenses;
  oublierProgramme();
  store.kids.push(k);
  switchKid(k.id);
  closeSheet(true);
  saveNow();
  render();
  toast(L(`Profil de ${profil.name} créé`, `تم إنشاء ملف ${profil.name}`));
}
