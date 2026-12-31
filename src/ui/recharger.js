/* Recharger l'application sans que l'enfant ait à se choisir de nouveau : il retrouve son écran, son jour et le titre
   qu'il écrivait. L'espace parent, lui, n'est jamais rouvert. */
import {safely} from '../core/outils.js';
import {okISO} from '../core/dates.js';
import {ui} from '../state/interface.js';
import {st, store} from '../state/store.js';

const CLE = 'zahrati.reprise';

export function recharger() {
  const choisi = st.ok && !ui.fa && !ui.gate && !ui.sheet?.choix && ui.view !== 'parent';
  if (choisi)
    safely(() => {
      const jour = ui.day === ui.lastToday ? '' : ui.day;
      sessionStorage.setItem(CLE, JSON.stringify({id: st.id, jour, titre: ui.lDraft}));
    });
  location.reload();
}
/* Au démarrage, une seule fois : l'enfant à reprendre s'affiche, même si l'autre fenêtre en montrait un autre. */
export function reprendre() {
  const r = safely(() => {
    const brut = sessionStorage.getItem(CLE);
    sessionStorage.removeItem(CLE);
    return JSON.parse(brut);
  }, null);
  if (!r || !store.kids.some(k => k.id === r.id)) return false;
  store.cur = r.id;
  if (okISO(r.jour)) ui.day = r.jour;
  ui.lDraft = String(r.titre || '').slice(0, 200);
  return true;
}
