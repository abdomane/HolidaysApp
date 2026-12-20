/* Restauration d’une sauvegarde, avec copie préalable. */
import {L} from '../i18n/langue.js';
import {LS, UNDO_KEY, badKeys, save, saveNow, setStore, store} from '../state/store.js';
import {migrate, normStore} from '../state/schema.js';
import {applyLang} from './theme.js';
import {render, switchKid} from './render.js';

export function afterRestore() {
  switchKid(store.cur);
  applyLang();
  save();
  saveNow();
  render();
}
/* Le code parent, la famille et les autres enfants restent ceux de la tablette. */
export function restore(x) {
  const {pin, sync, fam} = store;
  setStore(Array.isArray(x.kids) ? normStore(x) : migrate(x));
  store.pin = pin;
  store.sync = sync;
  store.fam.enfants = fam.enfants;
  store.kids.forEach(k => {
    k.ok = true;
  });
  afterRestore();
}
export function backupExtras() {
  const undo =
    LS && LS.getItem(UNDO_KEY)
      ? `<button class="btn2" data-act="bk-undo">${L(
          'Annuler la dernière restauration',
          'التراجع عن آخر استرجاع',
        )}</button>`
      : '';
  if (!badKeys().length) return undo;
  return (
    undo +
    `<p class="small">${L(
      'Des données n’ont pas pu être lues. Copiez-les pour ne pas les perdre.',
      'تعذّرت قراءة بعض البيانات. انسخوها حتى لا تضيع.',
    )}</p><button class="btn2" data-act="bk-illisible">${L(
      'Copier les données illisibles',
      'نسخ البيانات غير المقروءة',
    )}</button>`
  );
}
