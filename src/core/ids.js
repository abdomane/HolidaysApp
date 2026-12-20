export const rid = (n = 12, strict = false) => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789',
    r = new Uint32Array(n);
  try {
    crypto.getRandomValues(r);
  } catch (e) {
    if (strict) throw e;
    for (let i = 0; i < n; i++) r[i] = Math.floor(Math.random() * 4294967295);
  }
  let s = '';
  for (let i = 0; i < n; i++) s += a[r[i] % a.length];
  return s;
};
export const okId = s => typeof s === 'string' && /^[A-Za-z0-9]{4,40}$/.test(s);
