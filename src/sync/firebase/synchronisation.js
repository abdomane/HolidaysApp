/* Envoi et réception des données de la famille. */
import {okId} from '../../core/ids.js';
import {AR, L, isoler} from '../../i18n/langue.js';
import {$} from '../../ui/dom.js';
import {obj} from '../../core/outils.js';
import {saveNow, st, store} from '../../state/store.js';
import {normCoef, normDefi, normEnf, normMal} from '../../state/schema.js';
import {NB} from '../../core/texte.js';
import {ui} from '../../state/interface.js';
import {daysOf, dfTitle, malName, malusList, mv, upFrom} from '../../regles/famille.js';
import {render} from '../../ui/render.js';
import {SY, famUrl, fbReq, mergeU} from './client.js';
import {toast} from '../../ui/components/fenetres.js';
import {celebrate} from '../../ui/components/fetes.js';

const famSig = () => JSON.stringify([store.fam.defis, store.fam.malus, store.fam.enfants, store.mco.c]);
const kidUp = k => ({
  p: {n: k.s.name.trim(), g: k.s.g, th: k.s.theme},
  j: daysOf(k, upFrom(k)),
  u: Date.now(),
});
/* L'heure sur 24 h, en français comme en arabe. */
export const hm = t =>
  new Date(t).toLocaleTimeString(AR() ? 'ar-u-nu-latn' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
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
export function isTyping() {
  const a = document.activeElement;
  return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(radio|checkbox|button)$/.test(a.type);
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
function schedule() {
  clearTimeout(SY.timer);
  if (store.sync && !document.hidden) SY.timer = setTimeout(syncNow, 60000);
}
export function syncSoon() {
  if (!store.sync) return;
  clearTimeout(SY.soon);
  SY.soon = setTimeout(syncNow, 4000);
}
/* Une seule synchronisation à la fois. Pendant qu'elle tourne, un second appel attend sa fin (SY.ok est alors le bon
   résultat), et une autre est prévue ensuite pour ce qui a changé entre-temps. */
export async function syncNow() {
  if (!store.sync) return;
  if (SY.enCours) {
    SY.again = true;
    return SY.enCours;
  }
  SY.enCours = synchroniser();
  return SY.enCours;
}
async function synchroniser() {
  SY.again = false;
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  const before = famSig(),
    known = new Set(Object.keys(store.fam.malus[st.gid] || {}));
  try {
    const cloud = (await fbReq('GET', famUrl())) || {};
    if (!obj(cloud.info)) throw new Error('famille');
    mergeU(store.fam.defis, cloud.defis, normDefi);
    if (obj(cloud.malus))
      for (const [g, m] of Object.entries(cloud.malus))
        if (okId(g) && store.fam.dirty['malus/' + g] !== 'del')
          mergeU((store.fam.malus[g] ||= {}), m, normMal);
    /* le coefficient des malus : le dernier réglé gagne ; une tablette qui ne l'a jamais touché n'envoie rien */
    const coef = normCoef(cloud.coef);
    if (coef.u > store.mco.u) store.mco = coef;
    const lg = new Set(store.kids.map(k => k.gid)),
      ens = {};
    if (obj(cloud.enfants))
      for (const [g, e] of Object.entries(cloud.enfants))
        if (okId(g) && !lg.has(g) && store.fam.dirty['enfants/' + g] !== 'del') {
          const n = normEnf(e);
          if (n) ens[g] = n;
        }
    store.fam.enfants = ens;
    const patch = {},
      sent = {...store.fam.dirty};
    for (const k of store.kids) if (k.ok) patch['enfants/' + k.gid] = kidUp(k);
    if (store.mco.u > coef.u) patch.coef = store.mco;
    for (const [key, v] of Object.entries(sent)) {
      if (v === 'del') {
        patch[key] = null;
        continue;
      }
      const p = key.split('/'),
        val =
          p[0] === 'defis'
            ? store.fam.defis[p[1]]
            : p[0] === 'malus'
              ? (store.fam.malus[p[1]] || {})[p[2]]
              : undefined;
      if (val) patch[key] = val;
    }
    await fbReq('PATCH', famUrl(), patch);
    for (const key of Object.keys(sent)) if (store.fam.dirty[key] === sent[key]) delete store.fam.dirty[key];
    store.sync.last = Date.now();
    SY.ok = true;
  } catch {
    SY.ok = false;
  }
  SY.enCours = null;
  if (!store.sync) return;
  awardPrizes();
  const fresh = malusList(st.gid).filter(e => !known.has(e.id) && Date.now() - e.at < 864e5);
  saveNow();
  if (famSig() !== before || ui.view === 'parent' || ui.view === 'defis') softRender();
  if (fresh.length && store.mco.c) toast(nouveauMalus(fresh[0]));
  afterFam();
  if (SY.again) syncSoon();
  else schedule();
}
