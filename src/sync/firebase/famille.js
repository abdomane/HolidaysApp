/* Créer, rejoindre et quitter une famille. */
import {rid} from '../../core/ids.js';
import {L} from '../../i18n/langue.js';
import {$} from '../../ui/dom.js';
import {obj, safely} from '../../core/outils.js';
import {saveNow, store} from '../../state/store.js';
import {normCoef, okUrl} from '../../state/schema.js';
import {NB, esc} from '../../core/texte.js';
import {ui} from '../../state/interface.js';
import {kidName} from '../../state/enfant.js';
import {render} from '../../ui/render.js';
import {SY, fbReq} from './client.js';
import {syncNow} from './synchronisation.js';
import {openSheet, toast} from '../../ui/components/fenetres.js';
import {gate} from '../../ui/components/porte.js';

export const joinLink = () =>
  `${location.origin}${location.pathname}#famille=${encodeURIComponent(store.sync.url)}~${store.sync.fam}`;
function parseJoin(s) {
  s = String(s || '').trim();
  const m = s.match(/famille=([^\s&]+)/);
  if (m) s = m[1];
  const i = s.lastIndexOf('~');
  if (i < 1) return null;
  const url = safely(() => decodeURIComponent(s.slice(0, i)).trim().replace(/\/+$/, ''), null);
  if (url === null) return null;
  const fam = s.slice(i + 1);
  return okUrl(url) && /^[A-Za-z0-9]{20,40}$/.test(fam) ? {url, fam} : null;
}
export function famReset() {
  const lg = new Set(store.kids.map(k => k.gid));
  store.sync = null;
  store.fam.enfants = {};
  clearTimeout(SY.timer);
  clearTimeout(SY.soon);
  SY.ok = null;
  for (const [id, d] of Object.entries(store.fam.defis))
    if (d.k.some(g => !lg.has(g))) delete store.fam.defis[id];
  for (const g of Object.keys(store.fam.malus)) if (!lg.has(g)) delete store.fam.malus[g];
  for (const k of Object.keys(store.fam.dirty)) if (!/^(defis|malus)\//.test(k)) delete store.fam.dirty[k];
  /* ce qui a été créé sur cette tablette repart vers la nouvelle famille */
  for (const id of Object.keys(store.fam.defis)) store.fam.dirty['defis/' + id] = 1;
  for (const [g, m] of Object.entries(store.fam.malus))
    for (const id of Object.keys(m)) store.fam.dirty[`malus/${g}/${id}`] = 1;
}
export async function famCreate() {
  const url = String(ui.fbUrl || ($('#fb-url') || {}).value || '')
    .trim()
    .replace(/\/+$/, '');
  if (!okUrl(url)) {
    toast(
      L(
        'Adresse non reconnue : elle commence par https:// et finit par firebasedatabase.app.',
        'العنوان غير صالح: يبدأ بـ https:// وينتهي بـ firebasedatabase.app.',
      ),
    );
    return;
  }
  toast(L('Connexion à la base…', 'جارٍ الاتصال بالقاعدة…'));
  let fam;
  try {
    fam = rid(24, true);
  } catch {
    toast(
      L(
        'Ce navigateur ne sait pas créer une clé sûre : utilisez un navigateur à jour.',
        'لا يستطيع هذا المتصفح إنشاء مفتاح آمن: استعملوا متصفحًا محدَّثًا.',
      ),
    );
    return;
  }
  try {
    await fbReq('PUT', `${url}/familles/${fam}/info.json`, {cree: Date.now(), v: 1});
  } catch {
    toast(
      L(
        'La base ne répond pas : vérifiez l’adresse, les règles et Internet.',
        'القاعدة لا تستجيب: يُرجى التحقق من العنوان والقواعد والإنترنت.',
      ),
    );
    return;
  }
  famReset();
  store.sync = {url, fam, last: 0};
  ui.fbUrl = '';
  saveNow();
  await syncNow();
  render();
  toast(
    L(
      'Famille créée : invitez maintenant les autres tablettes.',
      'تم إنشاء العائلة: يمكن الآن دعوة اللوحات الأخرى.',
    ),
  );
}
export async function famJoin(code) {
  const p = parseJoin(code);
  if (!p) {
    toast(L('Lien ou code famille non reconnu.', 'الرابط أو رمز العائلة غير معروف.'));
    return false;
  }
  toast(L('Connexion à la famille…', 'جارٍ الاتصال بالعائلة…'));
  try {
    const info = await fbReq('GET', `${p.url}/familles/${p.fam}/info.json`);
    if (!obj(info)) throw new Error('absent');
  } catch {
    toast(
      L(
        'Famille introuvable : vérifiez le lien et la connexion Internet.',
        'العائلة غير موجودة: يُرجى التحقق من الرابط والاتصال بالإنترنت.',
      ),
    );
    return false;
  }
  famReset();
  /* le coefficient des malus vaut pour toute la famille : celui réglé ici avant de la rejoindre est oublié */
  store.mco = normCoef(null);
  store.sync = {url: p.url, fam: p.fam, last: 0};
  ui.fbJoin = '';
  saveNow();
  await syncNow();
  render();
  toast(L('Tablette reliée à la famille', 'تم ربط اللوحة بالعائلة'));
  return true;
}
export function askJoin() {
  const code = ui.join;
  ui.join = null;
  if (!code) return;
  const p = parseJoin(code);
  if (!p) {
    toast(L('Lien d’invitation non reconnu.', 'رابط الدعوة غير معروف.'));
    return;
  }
  if (store.sync && store.sync.fam === p.fam) {
    toast(L('Cette tablette fait déjà partie de la famille.', 'هذه اللوحة جزء من العائلة بالفعل.'));
    return;
  }
  const names = store.kids
    .filter(k => k.ok)
    .map(kidName)
    .join(L(' et ', ' و'));
  gate(
    () =>
      openSheet(
        `<h2 id="sht">${L(`Relier cette tablette à la famille${NB}?`, 'ربط هذه اللوحة بالعائلة؟')}</h2><p class="lead">${esc(L(`Les scores de ${names} seront partagés avec les autres tablettes de la famille, pour les défis et les malus.`, `ستُشارَك نتائج ${names} مع لوحات العائلة الأخرى، من أجل التحديات والخصومات.`))}</p>${store.sync ? `<p class="warn">${L('Cette tablette quittera sa famille actuelle.', 'ستغادر هذه اللوحة عائلتها الحالية.')}</p>` : ''}<button class="btn" data-act="join-ok" data-code="${esc(code)}">${L('Relier la tablette', 'ربط اللوحة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`,
      ),
    'famille',
  );
}
