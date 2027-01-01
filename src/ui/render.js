/* Rendu général, navigation, changement d’enfant et de langue. */
import {today} from '../core/dates.js';
import {safely} from '../core/outils.js';
import {$, $$, focusKey} from './dom.js';
import {st, save, setSt, store} from '../state/store.js';
import {ui} from '../state/interface.js';
import {has} from '../state/enfant.js';
import {myDefis} from '../regles/famille.js';
import {dayStat, plan} from '../core/memorisation.js';
import {afficher, planDuJour} from '../core/plans.js';
import {newBadges} from '../regles/etoiles.js';
import {decorer} from './periode.js';
import {ONGLETS, VIEWS, applyLang, applyTheme} from './theme.js';
import {deplier, refresh, renderToday, suivreOuvertes} from './views/aujourdhui.js';
import {egaliserBandes} from './views/bandes.js';
import {renderHashr} from './views/sourate.js';
import {renderJardin} from './views/jardin.js';
import {renderTresor} from './views/tresor.js';
import {renderHabitudes} from './views/habitudes.js';
import {renderParent} from './views/parent.js';
import {renderDefis} from './views/defis.js';
import {renderSuiviFamille} from './views/suivi-famille.js';
import {gate} from './components/porte.js';
import {majBarre} from './components/qui.js';
import {celebrate, feterRecitation} from './components/fetes.js';

const actif = (b, oui) => (oui ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
/* L'onglet Défis seulement si l'enfant en a. La sourate est dans le Jardin : un sélecteur passe de l'un à l'autre. */
function majOnglets() {
  const jardin = ['jardin', 'hashr'].includes(ui.view);
  $('.tabs [data-v="defis"]').hidden = !myDefis().length;
  const duo = $('#duo');
  duo.hidden = !jardin || !has('h');
  /* un seul sélecteur, posé sous la bande de l'écran affiché ; le déplacer lui ferait perdre le focus */
  if (jardin && !duo.closest(`#v-${ui.view}`)) {
    const choisi = duo.contains(document.activeElement) && document.activeElement;
    $(`#v-${ui.view} .wrap`).prepend(duo);
    if (choisi) choisi.focus({preventScroll: true});
  }
  $$('.tabs button').forEach(b => actif(b, b.dataset.v === (jardin ? 'jardin' : ui.view)));
  $$('#duo button').forEach(b => actif(b, b.dataset.v === ui.view));
}
export function render(P = plan(st)) {
  document.documentElement.toggleAttribute('data-neuf', !st.ok);
  if (ui.fa) return renderSuiviFamille();
  decorer();
  majBarre();
  majOnglets();
  if ((ui.view === 'hashr' && !has('h')) || (ui.view === 'defis' && !myDefis().length)) {
    show('aujourdhui', true);
    return;
  }
  const ae = document.activeElement,
    key = ae && ae !== document.body && !$('#sheet').contains(ae) ? focusKey(ae) : null,
    pan = key && ae.closest('.pan')?.id;
  if (ui.view !== 'parent') egaliserBandes(P);
  if (ui.view === 'aujourdhui') renderToday(P);
  else if (ui.view === 'hashr') renderHashr(P);
  else if (ui.view === 'habitudes') renderHabitudes();
  else if (ui.view === 'jardin') renderJardin(P);
  else if (ui.view === 'tresor') renderTresor(P);
  else if (ui.view === 'defis') renderDefis();
  else renderParent(P);
  feterRecitation();
  if (key && !document.contains(ae)) {
    // le bouton a disparu avec la mission repliée ou dépliée : on reste dans cette mission
    const el = $(key) || (pan && ($(`#${pan} .pmod`) || $(`#${pan} h3`)));
    if (el) safely(() => el.focus({preventScroll: true}));
  }
}
/* Replie ou déplie une mission faite, sans la perdre de vue. */
export function plier(id, ouvrir) {
  deplier(id, ouvrir);
  render();
  const pan = $('#pan-' + CSS.escape(id));
  if (!pan) return;
  const cible = pan.querySelector(ouvrir ? 'h3' : '.pmod');
  if (cible) cible.focus({preventScroll: true});
  if (!ouvrir) pan.scrollIntoView({block: 'nearest'});
}
export const bump = (el, c) => {
  if (!el) return;
  el.classList.remove(c);
  void el.offsetWidth;
  el.classList.add(c);
};
export const buzz = p => {
  safely(() => navigator.vibrate && navigator.vibrate(p));
};
export function sync(full = true, extra = {}) {
  const d = ui.day,
    pv = ui.prev && ui.prev.d === d ? ui.prev : null,
    P = plan(st),
    ds = dayStat(st, d, P);
  if (pv && ui.view === 'aujourdhui') suivreOuvertes(pv.done, ds.done);
  if (full) render(P);
  else refresh(P, ds);
  const cel = {...extra};
  if (ui.view === 'aujourdhui' && pv) {
    const nw = ds.done.filter(id => !pv.done.includes(id));
    nw.forEach(id => {
      const pan = $('#pan-' + id);
      bump(pan, 'just');
      if (pan?.classList.contains('plie')) pan.scrollIntoView({block: 'nearest'});
    });
    if (nw.length) buzz(18);
    if (!pv.full && ds.full) cel.full = d;
  }
  ui.prev = {d, done: ds.done, full: ds.full};
  const nb = newBadges(st, P);
  if (nb.length) cel.badges = nb;
  if (cel.full || cel.badges || cel.gift || cel.prize) setTimeout(() => celebrate(cel), 380);
  save();
}
/* L'adresse de l'écran affiché, avec l'onglet des Résultats s'il n'est pas le premier. */
export const adresse = () => (ui.view === 'tresor' && ui.tr ? `tresor/${ui.tr}` : ui.view);
export const ecran = v => v.split('/')[0];
function ecrireAdresse(replace) {
  const a = adresse();
  if (location.hash.slice(1) === a) return;
  if (replace) location.replace('#' + a);
  else location.hash = a;
}
export function show(adr, replace) {
  if (ui.fa) return; // téléphone du parent : aucun écran d'enfant
  const [v, o] = adr.split('/');
  if (ui.view === 'parent' && v !== 'parent') {
    ui.unlocked = false;
    replace = true; // le « retour » du navigateur ne doit pas retrouver l'espace parent
    ui.pr = ''; // au retour, la liste des rubriques et non la dernière ouverte
    /* le parent a pu ouvrir un autre plan pour le modifier : l'enfant revoit le plan du jour */
    if (afficher(st, planDuJour(st))) {
      ui.day = today();
      ui.prev = null;
      ui.hEdit = null;
      ui.lDraft = '';
      save();
    }
  }
  ui.view = v;
  ui.ouv.cle = ''; // au retour, les missions faites sont repliées
  ui.plOuvert = false;
  ui.tr = ONGLETS.includes(o) ? o : '';
  VIEWS.forEach(x => {
    const el = $('#v-' + x);
    if (el) el.hidden = x !== v;
  });
  ecrireAdresse(replace);
  render();
  window.scrollTo(0, 0);
}
export function go(v) {
  if (ui.fa) return;
  if (!VIEWS.includes(ecran(v))) v = 'aujourdhui';
  if (v === adresse()) {
    render();
    window.scrollTo({top: 0, behavior: 'smooth'});
    return;
  }
  if (v === 'parent' && !ui.unlocked) {
    gate(() => show('parent'));
    return;
  }
  show(v);
}
export function switchKid(id) {
  const k = store.kids.find(x => x.id === id);
  if (!k) return;
  store.cur = k.id;
  setSt(k);
  applyTheme();
  ui.day = today();
  ui.prev = null;
  ui.lastStars = null;
  ui.hEdit = null;
  ui.lDraft = '';
  ui.pickOpen = false;
  ui.connOpen = false;
  afficher(st, planDuJour(st));
  newBadges(st, plan(st));
  save();
}
export function setLang(v) {
  const nv = v === 'ar' ? 'ar' : 'fr';
  if (nv === store.lang) return;
  store.lang = nv;
  applyLang();
  save();
  ui.lastStars = null;
  $('#toast').classList.remove('on');
  const nk = $('#neck2');
  if (nk) nk.dataset.w = '';
  render();
}
