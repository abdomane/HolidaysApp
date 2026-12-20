/* Malus : retirent des étoiles, jamais des points de compétition ; rattrapé = divisé par deux. */
export const mv = e => (e.r ? Math.floor(e.v / 2) : e.v);
/* malus : les malus de la famille, rangés par enfant (gid) puis par identifiant. */
export const malusList = (malus, g) =>
  Object.values(malus[g] || {})
    .filter(e => !e.x)
    .sort((a, b) => b.at - a.at);
export const malusSum = (malus, g) => malusList(malus, g).reduce((a, e) => a + mv(e), 0);
