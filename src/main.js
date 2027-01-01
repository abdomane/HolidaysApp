import {rapports} from './sync/supabase/signaler.js'; // en premier : voir ce fichier
import {okId} from './core/ids.js';
import {safely} from './core/outils.js';
import {avecRapport, resume} from './core/normaliser.js';
import {brancherLangue} from './i18n/langue.js';
import {$, $$, isTyping} from './ui/dom.js';
import {
  KEY,
  KEY1,
  badData,
  brancherAlerte,
  copieDeSecours,
  curKid,
  prendreLaMain,
  readLS,
  saveNow,
  setSt,
  setStore,
  st,
  store,
  surEnregistrement,
} from './state/store.js';
import {figerLePasse} from './state/acquis.js';
import {freshStore, migrate, normDefi, normKid, normMal, normStore} from './state/schema.js';
import {showAlert} from './ui/alerte.js';
import {ic} from './ui/icones.js';
import {SPRITE, garderImages, ill, repli} from './ui/components/illustrations.js';
import {ui} from './state/interface.js';
import {daysOf, ranked, standings} from './regles/famille.js';
import {dayStat, plan, totals} from './core/memorisation.js';
import {afficher, planDuJour} from './core/plans.js';
import {today} from './core/dates.js';
import {badges, newBadges, stars} from './regles/etoiles.js';
import {isFramed} from './ui/plateforme.js';
import {annoncerReponses} from './ui/reponses.js';
import {quandVisible, surveillerFenetres} from './ui/fenetre-unique.js';
import {surveillerMiseAJour, verifierRegulierement} from './ui/mise-a-jour.js';
import {decorer, suivreDecors} from './ui/periode.js';
import {VIEWS, applyLang, applyTheme} from './ui/theme.js';
import {necklace} from './ui/components/dessins.js';
import {ecran, show} from './ui/render.js';
import {awardPrizes, liee, surEchange, syncNow, syncSoon} from './sync/famille.js';
import {ESSAI, OUVERT, brancherSaisie, compte, envois} from './sync/supabase/suivi.js';
import {apresEchange, softRender} from './ui/rafraichir.js';
import {majSuivi} from './ui/views/parent-suivi.js';
import {DEMENAGE, partir} from './ui/views/demenagement.js';
import {ouvrirConfidentialite} from './ui/views/confidentialite.js';
import {lienRecu, recevoirLien} from './ui/views/lien-parent.js';
import {ouvrirSuivi} from './ui/views/suivi-famille.js';
import {onboard} from './ui/components/profils.js';
import {quiUtilise} from './ui/components/qui.js';
import {reprendre} from './ui/recharger.js';
import './ui/events.js';

brancherLangue(
  () => store.lang,
  () => st.s.g,
);
/* le stockage et la synchronisation ne connaissent pas l'interface : tout se branche avant start() */
brancherAlerte(showAlert);
brancherSaisie(isTyping);
surEchange(apresEchange);
/* avant tout geste, et avant que l'écran ne se redessine au retour */
for (const geste of ['click', 'input', 'change', 'submit', 'keydown', 'visibilitychange'])
  document.addEventListener(geste, figerLePasse, true);
surEnregistrement(() => {
  syncSoon();
  envois.bientot();
});
envois.surEtat(majSuivi);
envois.surReponses(annoncerReponses);
/* Une liste ou un plan a changé depuis un autre appareil. Hors de l'espace parent, l'enfant voit le plan du jour. */
envois.surListes(() => {
  if (ui.view !== 'parent' && afficher(st, planDuJour(st))) {
    ui.day = today();
    ui.hEdit = null;
    ui.lDraft = '';
  }
  ui.prev = null;
  softRender();
});

function start(data) {
  prendreLaMain(); // avant de lire : l'ancienne fenêtre n'écrit plus
  surveillerFenetres();
  const v2 = readLS(KEY),
    v1 = v2 ? null : readLS(KEY1);
  if (v2 && !(Number(v2.v) >= 4)) copieDeSecours(Number(v2.v));
  /* des valeurs corrigées à la lecture ne bloquent rien : on les signale dans la console, pour qui cherche */
  const {valeur, anomalies} = avecRapport(() =>
    v2 ? normStore(v2) : v1 ? migrate(v1) : data && data.store ? normStore(data.store) : freshStore(),
  );
  if (anomalies.length) console.warn('[données]', resume(anomalies), anomalies);
  setStore(valeur);
  const repris = reprendre();
  setSt(curKid());
  if (DEMENAGE && !badData && !store.kids.some(k => k.ok)) return partir();
  applyTheme();
  applyLang();
  store.kids.forEach(k => {
    afficher(k, planDuJour(k));
    newBadges(k, plan(k));
  });
  document.body.insertAdjacentHTML('afterbegin', SPRITE);
  /* une image qui ne charge pas (hors ligne, jamais vue) est remplacée par son émoji ; l'erreur ne remonte pas, d'où la capture */
  document.addEventListener('error', e => e.target.tagName === 'IMG' && repli(e.target), true);
  $$('[data-ill]').forEach(el => (el.innerHTML = ill(el.dataset.ill)));
  $$('.tabs button').forEach(b => b.insertAdjacentHTML('afterbegin', ic(b.dataset.ic)));
  $('#shx').innerHTML = ic('x');
  safely(() => {
    if (window.claude && window.claude.hot && window.claude.hot.snapshot)
      window.claude.hot.snapshot(() => ({store: {...store, pin: ''}, view: ui.view}));
  });
  $('#essai').hidden = !ESSAI;
  const h = location.hash.slice(1),
    v0 = (data && data.view) || h;
  const lien = lienRecu();
  show(VIEWS.includes(ecran(v0)) && ecran(v0) !== 'parent' ? v0 : 'aujourdhui', true);
  /* jamais sur la tablette d'un enfant : le téléphone du parent n'a aucun profil */
  if (lien) recevoirLien(lien);
  else if (!st.ok && OUVERT && compte.actif()) ouvrirSuivi();
  else if (!st.ok) onboard();
  else if (store.kids.length > 1 && !repris) quiUtilise();
  if (h === 'confidentialite' && !lien) ouvrirConfidentialite(); // une adresse à donner à qui n'a pas l'application
  rapports.suivreEcran(() => (ui.fa ? 'suivi' : ui.view)); // avant cette ligne, une erreur est « au démarrage »
  if (liee()) {
    awardPrizes();
    syncNow();
  }
  envois.maintenant();
  /* jamais pendant une saisie dans l'espace parent : seul le décor est redessiné */
  suivreDecors(() => ui.fa || decorer());
  const ro = new ResizeObserver(es => {
    for (const en of es) {
      const el = en.target,
        w = Math.round(en.contentRect.width);
      if (w && String(w) !== el.dataset.w && !el.closest('[hidden]')) necklace(el);
    }
  });
  ro.observe($('#neck2'));
  if (v1 || v2) saveNow();
  showAlert();
  if ('serviceWorker' in navigator && !isFramed()) {
    surveillerMiseAJour();
    /* l'application installée et affichée, on attend qu'elle soit au repos */
    navigator.serviceWorker.ready.then(() =>
      (window.requestIdleCallback || setTimeout)(() => garderImages().catch(() => {})),
    );
    if (location.protocol === 'https:')
      navigator.serviceWorker
        .register('sw.js')
        .then(verifierRegulierement)
        .catch(() => {});
  }
}
/* Accès aux règles pour les tests : ce bloc disparaît de l’application publiée. */
if (import.meta.env.MODE === 'test') {
  window.__mv = {
    plan,
    dayStat,
    stars,
    badges,
    totals,
    standings,
    ranked,
    daysOf,
    awardPrizes,
    normStore,
    normKid,
    normMal,
    normDefi,
    okId,
    get store() {
      return store;
    },
    charger(x) {
      setStore(normStore(x));
      setSt(curKid());
    },
  };
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start);
else quandVisible(() => start((hot && hot.data) || {}));
