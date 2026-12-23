/* Quel thème de période pour quel jour. Le choix de la tablette vaut « auto », « non », ou le nom d'un thème. */
const annuelle = d => d.length === 5;
const dedans = d => {
  const md = d.slice(5);
  return ([a, b]) => {
    if (!annuelle(a)) return a <= d && d <= b;
    return a <= b ? a <= md && md <= b : md >= a || md <= b; // du 19 décembre au 3 janvier
  };
};
export function periodeDuJour(periodes, choix, d) {
  if (choix === 'non') return '';
  if (Object.hasOwn(periodes, choix)) return choix;
  return Object.keys(periodes).find(id => periodes[id].dates.some(dedans(d))) || '';
}

/* La période en cours ou la suivante, en dates complètes ; null si le thème n'a plus de date à venir. */
export function prochaineDate({dates}, d) {
  const an = Number(d.slice(0, 4));
  const toutes = dates.flatMap(([a, b]) =>
    annuelle(a) ? [an - 1, an, an + 1].map(y => [`${y}-${a}`, `${a <= b ? y : y + 1}-${b}`]) : [[a, b]],
  );
  return toutes.filter(([, b]) => b >= d).sort(([a], [b]) => (a < b ? -1 : 1))[0] || null;
}
export const chaqueAnnee = ({dates}) => dates.every(([a]) => annuelle(a));
