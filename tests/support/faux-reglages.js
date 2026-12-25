/* La table `reglages`, simulée avec les règles de la vraie (supabase/migrations/…000007 et …000009) : version posée
   par la base, écriture seulement sur la version lue, limites, aucune ligne effacée ; pour les plans, jamais deux aux
   mêmes dates, et un plan retiré réduit à ses dates. */
const LIMITES = {recompense: 30, habitude: 8, bonne_action: 12, motif: 12, plan: 12};

export function fauxReglages(auteur, lignes = []) {
  const f = {lignes, auteur, panne: 0, ecrits: []};
  const memes = (a, b) => a.enfant_gid === b.enfant_gid && a.genre === b.genre && a.local_id === b.local_id;
  const pleine = l =>
    f.lignes.filter(x => x.actif && x.enfant_gid === l.enfant_gid && x.genre === l.genre && !memes(x, l))
      .length >= LIMITES[l.genre];
  const croise = l =>
    l.genre === 'plan' &&
    l.actif &&
    f.lignes.some(
      x =>
        x.genre === 'plan' &&
        x.actif &&
        x.enfant_gid === l.enfant_gid &&
        !memes(x, l) &&
        x.contenu.start <= l.contenu.end &&
        x.contenu.end >= l.contenu.start,
    );
  const reduire = l =>
    l.genre === 'plan' && !l.actif ? {...l, contenu: {start: l.contenu.start, end: l.contenu.end}} : l;
  const signer = () => ({modifie_le: '2026-12-24T11:00:00.000Z', modifie_depuis: f.auteur});
  const refus = (statut, code, message) => ({statut, donnees: {code, message}});

  /* methode, url et corps d'une demande ; renvoie {statut, donnees}. */
  f.repondre = (methode, url, corps) => {
    if (f.panne) return {statut: f.panne, donnees: {}};
    const q = new URL(url, 'http://x').searchParams;
    const egal = nom => q.get(nom)?.replace(/^eq\./, '');
    if (methode === 'GET') return {statut: 200, donnees: structuredClone(f.lignes)};
    f.ecrits.push({methode, corps});
    if (methode === 'POST') {
      const nouvelles = [corps].flat().map(l => ({actif: true, ...l, version: 1, ...signer()}));
      if (nouvelles.some(l => f.lignes.some(x => memes(x, l)))) return refus(409, '23505', 'doublon');
      const avant = f.lignes.length;
      for (const l of nouvelles) {
        const motif = pleine(l) ? 'liste pleine' : croise(l) ? 'plan croisé' : '';
        if (motif) {
          f.lignes.length = avant;
          return refus(400, '23514', motif);
        }
        f.lignes.push(reduire(l));
      }
      return {statut: 201, donnees: null};
    }
    const l = f.lignes.find(
      x =>
        memes(x, {enfant_gid: egal('enfant_gid'), genre: egal('genre'), local_id: egal('local_id')}) &&
        x.version === Number(egal('version')),
    );
    if (!l) return {statut: 200, donnees: []};
    if (corps.actif && !l.actif && pleine(l)) return refus(400, '23514', 'liste pleine');
    if (croise({...l, ...corps})) return refus(400, '23514', 'plan croisé');
    Object.assign(l, reduire({...l, ...corps}), {version: l.version + 1}, signer());
    return {statut: 200, donnees: [{version: l.version}]};
  };
  return f;
}
