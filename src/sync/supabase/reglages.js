/* Garder les listes des enfants de cette tablette identiques à celles de la base (core/reglages.js compare).
   Ce que la tablette a vu en ligne est gardé à part des données : une sauvegarde ne l'emporte pas. */
import {safely} from '../../core/outils.js';
import {GENRES, accepter, fusionner} from '../../core/reglages.js';

export const CLE_REGLAGES = 'mesVacances.reglages';
export const CLE_AVANT_REGLAGES = 'mesVacances.avantReglages';
const VIDE = () => ({vus: {}, conflits: [], pleins: []});

/* liaison : {reglages, creerReglages, modifierReglage}. */
export function reglagesEnLigne(liaison, outils = {}) {
  const {coffre = () => localStorage, maintenant = () => Date.now()} = outils;
  const lire = () => safely(() => ({...VIDE(), ...JSON.parse(coffre().getItem(CLE_REGLAGES))}), VIDE());
  const garder = m => safely(() => coffre().setItem(CLE_REGLAGES, JSON.stringify(m)));

  /* Une seule fois, avant la première réception : les listes telles qu'elles étaient. */
  function mettreDeCote(enfants) {
    safely(() => {
      if (coffre().getItem(CLE_AVANT_REGLAGES)) return;
      const listes = enfants.map(k => [
        k.gid,
        Object.values(GENRES)
          .filter(({champ}) => k[champ])
          .map(({champ}) => [champ, k[champ].list]),
      ]);
      const objet = Object.fromEntries(listes.map(([gid, l]) => [gid, Object.fromEntries(l)]));
      coffre().setItem(CLE_AVANT_REGLAGES, JSON.stringify(objet));
    });
  }

  const ligneDe = ({gid, genre, id, contenu}) => ({enfant_gid: gid, genre, local_id: id, contenu});
  /* Les créations partent ensemble ; si l'une est refusée, chacune est essayée seule. Renvoie celles acceptées. */
  async function creer(envois) {
    if (!envois.length) return [];
    const r = await liaison.creerReglages(envois.map(ligneDe));
    if (r.ok) return envois;
    if (!r.statut || r.statut >= 500 || envois.length === 1) return [];
    const reussis = [];
    for (const e of envois) if ((await liaison.creerReglages([ligneDe(e)])).ok) reussis.push(e);
    return reussis;
  }
  /* Sans ligne modifiée, la version a avancé entre-temps : la prochaine comparaison tranchera. */
  async function modifier(e) {
    const r = await liaison.modifierReglage({...ligneDe(e), version: e.version, actif: e.actif});
    return r.ok && r.donnees?.length ? [e] : [];
  }

  return {
    lire: liaison.reglages,

    /* Applique aux enfants ce qui vient d'en ligne. enregistrer : garde les données de la tablette, renvoie si c'est
       fait. Renvoie {change, envois} : si une liste a changé, et ce qu'il faut envoyer. */
    comparer(enfants, lignes, enregistrer) {
      const m = lire(),
        avant = structuredClone(enfants.map(k => ({gid: k.gid, rw: k.rw, ha: k.ha, ba: k.ba, mty: k.mty})));
      let change = false;
      const envois = [];
      m.pleins = [];
      for (const k of enfants) {
        const siennes = lignes.filter(l => l.enfant_gid === k.gid);
        const r = fusionner(k, (m.vus[k.gid] ||= {}), siennes);
        change ||= r.change;
        envois.push(...r.envois.map(e => ({...e, gid: k.gid})));
        m.pleins.push(...r.pleins.map(p => ({...p, gid: k.gid})));
        m.conflits.push(...r.conflits.map(c => ({...c, gid: k.gid, at: maintenant()})));
      }
      if (change) {
        mettreDeCote(avant);
        if (!enregistrer()) return {change, envois: []}; // rien n'est retenu : tout sera comparé de nouveau
      }
      m.conflits = m.conflits.slice(-20);
      garder(m);
      return {change, envois};
    },
    async envoyer(envois) {
      const nouveaux = envois.filter(e => !e.version),
        autres = envois.filter(e => e.version);
      const faits = (await Promise.all([creer(nouveaux), ...autres.map(modifier)])).flat();
      if (!faits.length) return;
      const m = lire();
      for (const e of faits) if (m.vus[e.gid]?.[e.genre]) accepter(m.vus[e.gid], e);
      garder(m);
    },

    /* Pour l'espace parent : les changements remplacés par ceux d'un autre appareil, et ce qui n'a pas de place. */
    conflits: gid => lire().conflits.filter(c => c.gid === gid),
    pleins: gid => lire().pleins.filter(p => p.gid === gid),
    compris(gid) {
      const m = lire();
      garder({...m, conflits: m.conflits.filter(c => c.gid !== gid)});
    },
    /* Sauvegarde restaurée ou tablette déliée : la version en ligne fera foi. */
    oublier: () => safely(() => coffre().removeItem(CLE_REGLAGES)),
  };
}
