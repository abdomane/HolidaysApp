/* Écoute du document et de la fenêtre. */
import {safely} from '../core/outils.js';
import {coefMalus} from '../core/malus.js';
import {THEMES} from '../data/themes.js';
import {IDEAS} from '../data/programme.js';
import {add, okISO, span, today} from '../core/dates.js';
import {AR, L} from '../i18n/langue.js';
import {dShort} from '../i18n/dates.js';
import {$, isTyping} from './dom.js';
import {aLaMain, save, saveNow, st, store} from '../state/store.js';
import {freshKid} from '../state/schema.js';
import {ui} from '../state/interface.js';
import {day} from '../state/enfant.js';
import {plan} from '../core/memorisation.js';
import {newBadges} from '../regles/etoiles.js';
import {isFramed} from './plateforme.js';
import {applyLang, applyTheme} from './theme.js';
import {dayLine} from './views/bilan.js';
import {memNote} from './views/parent.js';
import {adresse, bump, buzz, go, render, setLang, show, switchKid, sync} from './render.js';
import {syncCache, syncRetour} from '../sync/famille.js';
import {OUVERT, compte, envois} from '../sync/supabase/suivi.js';
import {dfDraft} from './views/defis-creer.js';
import {ouvrirConfidentialite} from './views/confidentialite.js';
import {envoyerInvitation, envoyerOubli} from './views/inviter.js';
import {supprimerCompte} from './views/mon-compte.js';
import {choisirMotDePasse, lienRecu, recevoirLien} from './views/lien-parent.js';
import {choisirCouleur, choisirJeux, fermerFiche} from './views/fiche.js';
import {reglerObjectif} from './views/objectif.js';
import {afficherJour} from './views/saisie-habitudes.js';
import {enregistrerElement, reglerCoefficient} from './views/suivi-modifier.js';
import {changerMotDePasse} from './views/mot-de-passe.js';
import {
  suiviRetour,
  connecterParent,
  ouvrirSuivi,
  quitterSuivi,
  revenirAuxRubriques,
} from './views/suivi-famille.js';
import {closeSheet, toast} from './components/fenetres.js';
import {ficheEnfant, garderBrouillon, obNote, onboard, radioVal} from './components/profils.js';
import {verifierCompte} from './components/code-oublie.js';
import {reglerRapports} from './components/rapports.js';
import {changerCode, choisirCode, codeChoisi, lireNouveauCode} from './components/porte.js';
import {partir, revenir, suivreLesGestes} from './verrou.js';
import {ACT, setDates} from './actions.js';
import {enregistrerPlan} from './views/suivi-plans-modifier.js';
import {noterSourate} from './views/suivi-plans-programme.js';
import {sourateChoisie} from './components/sourate-a-memoriser.js';
import {RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
import {HA0} from '../data/habitudes-defaut.js';
import {MAL0} from '../data/malus-defaut.js';
import {figerNom} from '../regles/taches.js';

suivreLesGestes();
document.addEventListener('click', e => {
  if (e.target === $('#sheet')) {
    if (!(ui.sheet && ui.sheet.lock)) closeSheet(false);
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const f = ACT[b.dataset.act];
  if (f) f(b, e);
});
/* Les flèches passent d'un onglet à l'autre, dans le sens de lecture. */
function changerOnglet(e) {
  const l = [...e.target.parentElement.children],
    pas = {ArrowRight: AR() ? -1 : 1, ArrowLeft: AR() ? 1 : -1}[e.key],
    i = {Home: 0, End: l.length - 1}[e.key] ?? (pas && (l.indexOf(e.target) + pas + l.length) % l.length);
  if (i === undefined) return;
  e.preventDefault();
  l[i].click();
  l[i].focus();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') fermerFiche();
  if (e.key === 'Escape' && !$('#sheet').hidden && !(ui.sheet && ui.sheet.lock)) closeSheet(false);
  if (e.target.role === 'tab') changerOnglet(e);
  if (e.key === 'Enter' && e.target.id === 'l-in') {
    e.preventDefault();
    ACT['l-add']();
  }
});
/* Le champ français ou arabe d'un nom : l'autre version est figée avant, pour ne pas se perdre. */
function saisirNom(r, champ, defauts, max) {
  figerNom(r, defauts);
  const v = champ.value.slice(0, max);
  if (champ.dataset.lg === 'a') r.a = v;
  else r.t = v;
  save();
}
document.addEventListener('input', e => {
  const t = e.target,
    d = ui.day;
  if (t.id === 'l-in') ui.lDraft = t.value;
  else if (t.id === 'e-b') {
    (day(d).e ||= {}).b = t.value.slice(0, 60);
    save();
  } else if (t.id === 'a-n') {
    (day(d).a ||= {}).n = t.value.slice(0, 300);
    sync(false);
  } else if (t.dataset.xn) {
    const x = day(d),
      v = ((x.x ||= {})[t.dataset.xn] ||= {});
    v.n = t.value.slice(0, 200);
    save();
  } else if (t.id === 'obj-t') reglerObjectif(t.value);
  else if (t.id === 'r-t') {
    st.s.rev.t = t.value.slice(0, 40);
    st.s.rev.auto = false;
    save();
  } else if (t.id === 'm-a' || t.id === 'm-b') memNote();
  else if (t.id === 'ps-a' || t.id === 'ps-b') noterSourate();
  else if (t.id === 'tk-name') {
    if (t.dataset.k) {
      const it = IDEAS.find(x => x[0] === t.dataset.k);
      if (!it || (t.value !== it[1] && t.value !== it[2])) t.dataset.k = '';
    }
  } else if (t.dataset.ba) {
    const r = st.ba.list.find(x => x.id === t.dataset.ba);
    if (r) saisirNom(r, t, BA0, 60);
  } else if (t.dataset.ha) {
    const r = st.ha.list.find(x => x.id === t.dataset.ha);
    if (r) saisirNom(r, t, HA0, 60);
  } else if (t.dataset.hai) {
    const r = st.ha.list.find(x => x.id === t.dataset.hai);
    if (r) {
      r.i = t.value.slice(0, 8) || '⭐';
      save();
    }
  } else if (t.dataset.rw) {
    const r = st.rw.list.find(x => x.id === t.dataset.rw);
    if (r) saisirNom(r, t, RW0, 60);
  } else if (t.id === 'ob-start' || t.id === 'ob-end') obNote();
  else if (t.id === 'df-t') dfDraft().t = t.value.slice(0, 60);
  else if (t.id === 'df-pr') dfDraft().pr = t.value.slice(0, 80);
  else if (t.id === 'rl-code') ui.rlCode = t.value;
  else if (t.dataset.mt) {
    const m = store.mty.find(x => x.id === t.dataset.mt);
    if (m) {
      saisirNom(m, t, MAL0, 50);
      m.k = '';
    }
  }
});
document.addEventListener('focusout', () => {
  setTimeout(() => {
    if (ui.later && !isTyping()) {
      ui.later = false;
      render();
    }
  }, 120);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'p-start' || t.id === 'p-end') setDates();
  else if (t.id === 'hj-d') afficherJour();
  else if (t.id === 'fi-jeux') choisirJeux(t.checked);
  else if (t.id === 'fi-couleur') choisirCouleur(t.checked);
  else if (t.id === 'rap') reglerRapports(t.checked, render);
  else if (t.name === 'p-lang') setLang(t.value);
  else if (t.name === 'fa-mco') reglerCoefficient(t);
  else if (t.name === 'mco') {
    /* toujours après le réglage précédent, même si l'horloge de cette tablette retarde */
    store.mco = {c: coefMalus(Number(t.value)), u: Math.max(Date.now(), store.mco.u + 1)};
    sync();
    $('input[name="mco"]:checked').focus({preventScroll: true});
  } else if (t.name === 'p-deco') {
    store.deco = t.value;
    save();
    render();
    $('input[name="p-deco"]:checked').focus({preventScroll: true});
  } else if (t.name === 'ob-lang') {
    const fiche = !!$('#ob');
    if (fiche) garderBrouillon();
    store.lang = t.value === 'ar' ? 'ar' : 'fr';
    applyLang();
    render();
    if (fiche) ficheEnfant();
    else onboard();
  } else if (t.id === 'm-s') {
    sourateChoisie('m');
    memNote();
  } else if (t.id === 'ps-s') {
    sourateChoisie('ps');
    noterSourate();
  } else if (t.name === 'df-ty') {
    const D = dfDraft();
    D.ty = t.value === 'e' ? 'e' : 'c';
    render();
  } else if (t.name === 'df-gr') {
    /* d'autres enfants : tout est à choisir de nouveau */
    Object.assign(dfDraft(), {gr: t.value, k: [], seen: [], o: 0, oT: 0});
    render();
  } else if (t.id === 'df-m') {
    /* l'unité change : l'objectif d'équipe est proposé de nouveau */
    Object.assign(dfDraft(), {m: t.value, o: 0, oT: 0});
    render();
  } else if (t.id === 'df-d1' || t.id === 'df-d2') {
    const D = dfDraft();
    if (okISO(t.value)) {
      D[t.id === 'df-d1' ? 'd1' : 'd2'] = t.value;
      if (D.d2 < D.d1) D.d2 = D.d1;
      if (!D.oT) D.o = 0;
    }
    render();
  } else if (t.name === 'df-k') {
    const D = dfDraft();
    D.k = Array.from(document.querySelectorAll('input[name="df-k"]:checked')).map(x => x.value);
    if (!D.oT) D.o = 0;
    render();
  } else if (t.name === 'rl-k')
    ui.rlK = Array.from(document.querySelectorAll('input[name="rl-k"]:checked')).map(x => x.value);
  else if (t.name && /-th$/.test(t.name)) ui.thTouched = true;
  else if (t.name && /-g$/.test(t.name) && !ui.thTouched) {
    const want = t.value === 'm' ? 'ocean' : 'rasp',
      r = document.querySelector(`input[name="${t.name.replace(/-g$/, '-th')}"][value="${want}"]`);
    if (r) r.checked = true;
  }
});
document.addEventListener(
  'toggle',
  e => {
    if (!e.target) return;
    if (e.target.id === 'r-pick') ui.pickOpen = e.target.open;
    else if (e.target.id === 'k-pick') ui.connOpen = e.target.open;
    else if (e.target.id === 'b-reste') ui.reste = e.target.open ? e.target.dataset.gid : '';
    else if (e.target.id === 'tr-gains') ui.gains = e.target.open ? e.target.dataset.gid : '';
    else if (e.target.id === 'mt-pick') ui.mtOpen = e.target.open;
  },
  true,
);
/* Le code parent du premier lancement : obligatoire, saisi deux fois comme au changement de code. Rend '' et le dit
   sinon, sans rien effacer de la fiche. */
function codeDeLaFiche() {
  const saisi = $('#ob-pin').value.trim();
  if (!saisi) toast(L('Choisissez un code parent à 4 chiffres.', 'اختاروا رمز الوالدين من 4 أرقام.'));
  const code = saisi ? lireNouveauCode('#ob-pin', '#ob-pin2') : '';
  if (!code) $(/^\d{4}$/.test(saisi) ? '#ob-pin2' : '#ob-pin').focus();
  return code;
}
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'fa-form') connecterParent($('#fa-mail').value.trim(), $('#fa-mdp').value);
  else if (f.id === 'el-form') enregistrerElement();
  else if (f.id === 'pln-form') enregistrerPlan();
  else if (f.id === 'mp-form') changerMotDePasse(f);
  else if (f.id === 'lp-form') choisirMotDePasse(f);
  else if (f.id === 'inv-form') envoyerInvitation(f);
  else if (f.id === 'nc') codeChoisi();
  else if (f.id === 'cc') changerCode();
  else if (f.id === 'co') verifierCompte(f);
  else if (f.id === 'ou-form') envoyerOubli(f);
  else if (f.id === 'mc-form') supprimerCompte(f, () => ACT['fa-retour']());
  else if (f.id === 'ob') {
    const a = $('#ob-start').value,
      b = $('#ob-end').value,
      nm = $('#ob-name').value.trim().slice(0, 30);
    if (!okISO(a) || !okISO(b) || b < a) {
      toast(L('Vérifiez les dates.', 'يُرجى التحقق من التواريخ.'));
      return;
    }
    const pin = codeDeLaFiche();
    if (!pin) return;
    Object.assign(st.s, {
      name: nm,
      g: radioVal('ob-g') === 'm' ? 'm' : 'f',
      theme: THEMES[radioVal('ob-th')] ? radioVal('ob-th') : 'rasp',
      start: a,
      end: span(a, b).length > 62 ? add(a, 61) : b,
    });
    store.pin = pin;
    st.ok = true;
    const pas = history.state?.premier;
    applyTheme();
    newBadges(st, plan(st));
    saveNow();
    closeSheet(true);
    ui.day = today();
    show('aujourdhui', true);
    if (pas) history.back(); // le « retour » du téléphone ne doit pas rester sans effet
    safely(() => {
      if (!isFramed() && navigator.storage && navigator.storage.persist)
        navigator.storage.persist().catch(() => {});
    });
  } else if (f.id === 'kf') {
    const nm = $('#kf-name').value.trim().slice(0, 30),
      gg = radioVal('kf-g') === 'm' ? 'm' : 'f',
      th = THEMES[radioVal('kf-th')] ? radioVal('kf-th') : gg === 'm' ? 'ocean' : 'rasp';
    if (!nm) {
      toast(L('Indiquez un prénom.', 'يُرجى كتابة اسم.'));
      return;
    }
    if (f.dataset.mode === 'add') {
      if (store.kids.length >= 8) {
        toast(L('8 profils au plus.', '8 ملفات كحد أقصى.'));
        return;
      }
      const c = st,
        k = freshKid('k' + Date.now().toString(36));
      k.ok = true;
      k.s = {
        ...k.s,
        name: nm,
        g: gg,
        theme: th,
        start: c.s.start,
        end: c.s.end,
        per: c.s.per,
        cdl: c.s.cdl,
        goal: c.s.goal,
        tasks: [...c.s.tasks],
        cust: JSON.parse(JSON.stringify(c.s.cust)),
        types: {...c.s.types},
        mem: {...c.s.mem},
        rev: {t: c.s.rev.t, auto: c.s.rev.auto, l: [...c.s.rev.l]},
      };
      k.rw.list = c.rw.list.map(r => ({...r}));
      store.kids.push(k);
      switchKid(k.id);
      closeSheet(true);
      saveNow();
      render();
      toast(L(`Profil de ${nm} créé`, `تم إنشاء ملف ${nm}`));
    } else {
      Object.assign(st.s, {name: nm, g: gg, theme: th});
      applyTheme();
      closeSheet(true);
      save();
      render();
      toast(L('Profil enregistré', 'تم حفظ الملف'));
    }
  } else if (f.id === 'mg') {
    const gt = ui.gate,
      v = Number(($('#mg-in') || {}).value);
    if (gt && v === gt.ans) choisirCode();
    else {
      bump($('#mg-in'), 'shake');
      buzz(90);
      toast(L('Ce n’est pas le bon résultat.', 'النتيجة غير صحيحة.'));
    }
  }
});
/* Premier lancement : le « retour » du téléphone ramène de la fiche ou de la connexion au choix. */
addEventListener('popstate', e => {
  if (!OUVERT || st.ok || ui.lien || compte.connecte()) return;
  const pas = e.state?.premier,
    fenetre = !$('#sheet').hidden;
  if (pas) {
    if (!fenetre || !$('#accueil')) return;
    return pas === 'enfant' ? ficheEnfant() : ouvrirSuivi(); // « suivant », après un « retour »
  }
  if (fenetre && $('#ob')) garderBrouillon();
  else if (ui.fa && !ui.fa.page) {
    quitterSuivi();
    show('aujourdhui', true);
  } else return;
  onboard();
});
addEventListener('hashchange', () => {
  const lien = lienRecu();
  if (lien) return recevoirLien(lien);
  const v = location.hash.slice(1);
  if (v === 'confidentialite') return ouvrirConfidentialite();
  if (!v || v === adresse()) return;
  /* l'espace parent ne s'ouvre que par la page de choix, jamais par l'adresse ni par « suivant » */
  if (v === 'parent') return ui.fa || location.replace('#' + adresse());
  if (ui.sheet?.rond) closeSheet(false);
  go(v);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveNow();
    envois.cacher();
    syncCache();
    partir();
    return;
  }
  if (!aLaMain()) return; // elle se recharge (fenetre-unique.js)
  revenir();
  const t = today();
  if (t !== ui.lastToday) {
    if (ui.day === ui.lastToday) ui.day = t;
    ui.lastToday = t;
    ui.prev = null;
    render();
  }
  syncRetour();
  envois.retour();
  revenirAuxRubriques(); // téléphone du parent
  suiviRetour();
});
addEventListener('online', () => {
  syncRetour({reseau: true});
  envois.retour({reseau: true});
  suiviRetour({reseau: true});
});
addEventListener('pagehide', saveNow);
addEventListener('claude:export', e => {
  safely(() =>
    e.detail.setRows(
      '#garden',
      plan(st).all.map(d => ({
        [L('Jour', 'اليوم')]: dShort(d),
        [L('Missions', 'المهام')]: dayLine(d, st) || L('Rien de noté', 'لا شيء'),
      })),
    ),
  );
});
