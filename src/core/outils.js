/* Petits outils sans navigateur. */

export const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const rng = (a, b) => {
  const o = [];
  for (let i = a; i <= b; i++) o.push(i);
  return o;
};
