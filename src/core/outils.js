/* Petits outils sans navigateur. */

export const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* Exécute fn ; si elle échoue (navigateur restreint, stockage plein…), renvoie repli.
   En développement (npm run dev), l'erreur est écrite dans la console. */
export function safely(fn, repli) {
  try {
    return fn();
  } catch (e) {
    if (import.meta.env?.DEV) console.warn('[safely]', e);
    return repli;
  }
}
export async function safelyAsync(fn, repli) {
  try {
    return await fn();
  } catch (e) {
    if (import.meta.env?.DEV) console.warn('[safelyAsync]', e);
    return repli;
  }
}
/* Un entier arrondi, borné entre lo et hi ; df si la valeur n'est pas un nombre. */
export const int = (v, lo, hi, df) => {
  v = Math.round(Number(v));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : df;
};
export const rng = (a, b) => {
  const o = [];
  for (let i = a; i <= b; i++) o.push(i);
  return o;
};
