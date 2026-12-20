/* Texte de la sauvegarde, sans code parent ni clé de famille. */
import {store} from './store.js';

/* La sauvegarde ne contient ni code parent, ni clé de famille, ni les données des autres tablettes. */
export function exportText() {
  const mine = new Set(store.kids.map(k => k.gid));
  const keep = (o, ok) => Object.fromEntries(Object.entries(o).filter(([k, v]) => ok(k, v)));
  const fam = {
    defis: keep(store.fam.defis, (id, d) => d.k.some(g => mine.has(g))),
    malus: keep(store.fam.malus, g => mine.has(g)),
    enfants: {},
    dirty: keep(store.fam.dirty, k => /^(defis|malus)\//.test(k)),
  };
  return JSON.stringify({...store, pin: '', sync: null, fam});
}
