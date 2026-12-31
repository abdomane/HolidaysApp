/* Les défis et les malus partagés entre les tablettes reliées : celles de la famille, et pour les défis celles de la
   grande famille. Tout part et revient en une seule demande ; sans tablette reliée, rien ne part. */
import {okId} from '../core/ids.js';
import {obj} from '../core/outils.js';
import {NB} from '../core/texte.js';
import {L, isoler} from '../i18n/langue.js';
import {daysOf, dfTitle, malName, malusList, missionsDesDefis, mv, upFrom} from '../regles/famille.js';
import {ui} from '../state/interface.js';
import {detacher, normDefi, normEnf, normMal} from '../state/schema.js';
import {aLaMain, saveNow, st, store} from '../state/store.js';
import {RYTHME, aRefaire, etale, reprise} from './rythme.js';
import {celebrate} from '../ui/components/fetes.js';
import {toast} from '../ui/components/fenetres.js';
import {$, isTyping} from '../ui/dom.js';
import {render} from '../ui/render.js';
import {OUVERT, suivi} from './supabase/suivi.js';

/* ok : null (rien encore), true ou false ; last : l'heure du dernier échange réussi ; essai : du dernier tenté ;
   attente : un changement n'est pas encore parti ; echecs : de suite. */
export const SY = {
  ...{enCours: null, again: false, timer: 0, soon: 0},
  ...{ok: null, last: 0, essai: 0, attente: false, echecs: 0},
};

/* La liaison de cette tablette, ou null si elle ne peut rien échanger. */
export function liee() {
  const l = OUVERT && aLaMain() ? suivi.etat() : null;
  return l?.valide ? l : null;
}

const famSig = () => JSON.stringify([store.fam.defis, store.fam.malus, store.fam.enfants]);
function kidUp(k) {
  const m = missionsDesDefis(k);
  return {
    p: {n: k.s.name.trim(), g: k.s.g, th: k.s.theme},
    j: daysOf(k, upFrom(k)),
    ...(Object.keys(m).length ? {m} : {}),
  };
}

/* L'annonce à l'enfant. À 0,5, le nombre d'étoiles d'un seul malus ne dirait pas ce qui est retiré. */
function nouveauMalus(e) {
  const nom = L(`Nouveau malus${NB}: ${malName(e)}`, `خصم جديد: ${malName(e)}`);
  return store.mco.c === 1 ? `${nom} (${isoler(`−${mv(e)}`)})` : nom;
}
export function awardPrizes() {
  for (const k of store.kids)
    for (const df of Object.values(store.fam.defis)) {
      if (df.x || !df.fin || !df.b || !k.ok || k.prix.some(p => p.id === df.id)) continue;
      if (df.ty === 'e' ? df.fin.ok && df.k.includes(k.gid) : df.fin.w.includes(k.gid)) {
        k.prix.push({id: df.id, t: dfTitle(df), v: df.b, at: Date.now()});
        if (k === st) ui.newPrize = df.id;
      }
    }
}
export function softRender() {
  if (isTyping()) ui.later = true;
  else render();
}
export function afterFam() {
  if (ui.newPrize && $('#sheet').hidden) {
    const df = store.fam.defis[ui.newPrize];
    ui.newPrize = null;
    if (df) setTimeout(() => celebrate({prize: df}), 300);
  }
}

/* La tablette change de famille, ou n'en a plus : ce qui vient des autres disparaît d'ici. Ce qui a été créé sur
   cette tablette reste, et repartira vers la prochaine famille. */
export function famReset() {
  detacher(
    store.fam,
    store.kids.map(k => k.gid),
  );
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  Object.assign(SY, {ok: null, last: 0, essai: 0, attente: false, echecs: 0});
}
/* Retire ces enfants des défis et des malus en ligne. Faux si le serveur n'a pas répondu. */
export async function retirerEnLigne(gids) {
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  return (await suivi.echanger({retires: gids})).ok;
}

/* Le prochain échange sans changement ni retour : le rythme régulier, ou un nouvel essai après un échec. */
function schedule(ms) {
  clearTimeout(SY.timer);
  if (!liee() || (document.hidden && !SY.attente)) return;
  SY.timer = setTimeout(syncNow, ms ?? (SY.echecs ? reprise(SY.echecs) : etale(RYTHME)));
}
/* Retour dans l'application (reseau : le réseau revient). Trop tôt après le dernier échange : on attend le suivant. */
export function syncRetour({reseau = false} = {}) {
  if (!liee() || (document.hidden && !SY.attente)) return;
  if (aRefaire(SY, Date.now(), reseau)) return syncNow();
  schedule(Math.max(0, SY.essai + RYTHME - Date.now()));
}
/* L'application est cachée : seul part un changement qui attend. */
export function syncCache() {
  clearTimeout(SY.timer);
  if (SY.attente) syncNow();
}
export function syncSoon() {
  if (!liee()) return;
  SY.attente = true;
  clearTimeout(SY.soon);
  SY.soon = setTimeout(syncNow, 4000);
}
/* Un seul échange à la fois. Pendant qu'il tourne, un second appel attend sa fin (SY.ok est alors le bon résultat), et
   un autre est prévu ensuite pour ce qui a changé entre-temps. */
export async function syncNow() {
  if (!SY.enCours && !liee()) return;
  if (SY.enCours) SY.again = true;
  else SY.enCours = synchroniser();
  return SY.enCours;
}

/* Ce qui part, et pour chaque changement envoyé l'heure de la version envoyée. Un enfant que le parent n'a pas relié
   reste sur la tablette, avec ses malus et ses défis. */
function aEnvoyer(l) {
  const envoi = {enfants: {}, defis: {}, malus: {}, retires: []},
    versions = new Map();
  for (const k of store.kids) if (k.ok && l.enfants.includes(k.gid)) envoi.enfants[k.gid] = kidUp(k);
  const enLigne = g => !!envoi.enfants[g] || !!store.fam.enfants[g];
  for (const [cle, v] of Object.entries(store.fam.dirty)) {
    const [genre, g, id] = cle.split('/');
    if (v === 'del') {
      if (genre === 'enfants') envoi.retires.push(g);
      versions.set(cle, 'del');
      continue;
    }
    const e = genre === 'defis' ? store.fam.defis[g] : store.fam.malus[g]?.[id];
    if (e && !(genre === 'defis' ? e.k.some(enLigne) : enLigne(g))) continue;
    versions.set(cle, e?.u);
    if (!e) continue;
    if (genre === 'defis') envoi.defis[g] = e;
    else (envoi.malus[g] ||= {})[id] = e;
  }
  return {envoi, versions};
}
/* Un changement fait pendant l'envoi reste à envoyer. */
function oublierEnvoyes(versions) {
  for (const [cle, u] of versions) {
    const [genre, g, id] = cle.split('/');
    const e = genre === 'defis' ? store.fam.defis[g] : store.fam.malus[g]?.[id];
    if (u === 'del' ? store.fam.dirty[cle] === 'del' : e?.u === u) delete store.fam.dirty[cle];
  }
}
/* Le plus récent gagne. */
function mergeU(dst, src, norm) {
  if (!obj(src)) return;
  for (const [id, v] of Object.entries(src)) {
    const n = norm(v, id);
    if (n && (!dst[id] || n.u > dst[id].u)) dst[id] = n;
  }
}
function recevoir({enfants, defis, malus}) {
  const parti = g => store.fam.dirty['enfants/' + g] === 'del';
  mergeU(store.fam.defis, defis, normDefi);
  /* un défi d'une autre famille n'est gardé que tant qu'elle le partage */
  for (const [id, d] of Object.entries(store.fam.defis)) if (d.au && !defis?.[id]) delete store.fam.defis[id];
  for (const [g, m] of Object.entries(malus || {}))
    if (okId(g) && !parti(g)) mergeU((store.fam.malus[g] ||= {}), m, normMal);
  const ici = new Set(store.kids.map(k => k.gid));
  store.fam.enfants = {};
  for (const [g, e] of Object.entries(enfants || {})) {
    const n = okId(g) && !ici.has(g) && !parti(g) && normEnf(e);
    if (n) store.fam.enfants[g] = n;
  }
}

async function synchroniser() {
  const l = liee(),
    donnees = store;
  SY.again = false;
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  if (store.fam.ap !== l.appareil) {
    famReset();
    store.fam.ap = l.appareil;
  }
  const attendait = SY.attente;
  SY.attente = false;
  SY.essai = Date.now();
  const before = famSig(),
    known = new Set(Object.keys(store.fam.malus[st.gid] || {}));
  const {envoi, versions} = aEnvoyer(l);
  const r = await suivi.echanger(envoi);
  SY.enCours = null;
  if (liee()?.appareil !== l.appareil || store !== donnees) return syncSoon(); // déliée ou restaurée entre-temps
  SY.ok = r.ok && obj(r.donnees);
  if (SY.ok) {
    oublierEnvoyes(versions);
    const demandees = () => JSON.stringify(store.kids.map(k => Object.keys(missionsDesDefis(k)))),
      avant = demandees();
    recevoir(r.donnees);
    /* un défi sur une mission vient d'arriver : les autres attendent les résultats d'ici */
    if (demandees() !== avant) SY.again = true;
    SY.last = Date.now();
    SY.echecs = 0;
  } else {
    SY.echecs++;
    SY.attente ||= attendait;
  }
  awardPrizes();
  const fresh = malusList(st.gid).filter(e => !known.has(e.id) && Date.now() - e.at < 864e5);
  saveNow();
  if (famSig() !== before || ui.view === 'parent' || ui.view === 'defis') softRender();
  if (fresh.length && store.mco.c) toast(nouveauMalus(fresh[0]));
  afterFam();
  if (SY.again) syncSoon();
  else schedule();
}
