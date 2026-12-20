export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const add = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const today = () => iso(new Date());
export const span = (a, b) => {
  const o = [];
  for (let d = a; d <= b && o.length < 92; d = add(d, 1)) o.push(d);
  return o;
};
export const dow = s => parse(s).getDay();
export const okISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(parse(s).getTime());
