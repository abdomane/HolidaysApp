/* Accès à la base Firebase du parent (solution provisoire). */
import {obj} from '../../core/outils.js';
import {store} from '../../state/store.js';

export const SY = {enCours: null, again: false, timer: 0, soon: 0, ok: null};
export const famUrl = (p = '') => `${store.sync.url}/familles/${store.sync.fam}${p}.json`;
export async function fbReq(method, url, body) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null,
    to = ctl ? setTimeout(() => ctl.abort(), 15000) : 0;
  try {
    const r = await fetch(url, {
      method,
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined,
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(to);
  }
}
export function mergeU(dst, src, norm) {
  if (!obj(src)) return;
  for (const [id, v] of Object.entries(src)) {
    const n = norm(v, id);
    if (n && (!dst[id] || n.u > dst[id].u)) dst[id] = n;
  }
}
