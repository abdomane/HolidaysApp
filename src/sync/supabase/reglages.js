/* Garder les listes et les plans des enfants de cette tablette identiques à ceux de la base (core/reglages.js compare).
   Ce que la tablette a vu en ligne est gardé à part des données : une sauvegarde ne l'emporte pas. */
import {safely} from '../../core/outils.js';
import {PLAN} from '../../core/plans-en-ligne.js';
import {GENRES, accepter, fusionner} from '../../core/reglages.js';

export const CLE_REGLAGES = 'mesVacances.reglages';
export const CLE_AVANT_REGLAGES = 'mesVacances.avantReglages';
const VIDE = () => ({vus: {}, conflits: [], pleins: [], refuses: []});

/* liaison : {reglages, creerReglages, modifierReglage}. */
export function reglagesEnLigne(liaison, outils = {}) {
  const {coffre = () => localStorage, maintenant = () => Date.now()} = outils;
  const lire = () => safely(() => ({...VIDE(), ...JSON.parse(coffre().getItem(CLE_REGLAGES))}), VIDE());
  const garder = m => safely(() => coffre().setItem(CLE_REGLAGES, JSON.stringify(m)));

  /* Une seule fois par enfant, avant la première réception : ses listes et les réglages de ses plans tels qu'ils
     étaient. */
  function mettreDeCote(enfants) {
    safely(() => {
      const garde = JSON.parse(coffre().getItem(CLE_AVANT_REGLAGES)) || {};
      let neuf = false;
      for (const k of enfants) {
        const champs = Object.values(GENRES)
          .filter(({champ}) => k[champ])
          .map(({champ}) => [champ, k[champ].list]);
        if (k.plans) champs.push(['plans', k.plans]);
        for (const [champ, valeur] of champs) {
          const siens = (garde[k.gid] ||= {});
          if (champ in siens) continue;
          siens[champ] = valeur;
          neuf = true;
        }
      }
      if (neuf) coffre().setItem(CLE_AVANT_REGLAGES, JSON.stringify(garde));
    });
  }

  const ligneDe = ({gid, genre, id, contenu}) => ({enfant_gid: gid, genre, local_id: id, contenu});
  /* Seules les dates croisées sont dites au parent : il peut y remédier. Un autre refus (base pas encore à jour,
     par exemple) reste silencieux, comme pour une liste : tout est essayé de nouveau au passage suivant. */
  const noter = (refuses, {gid, genre, id}, r) => {
    if (genre === PLAN && r.donnees?.message === 'plan croisé') refuses.push({gid, id});
  };
  /* Les créations partent ensemble ; si l'une est refusée, chacune est essayée seule. Renvoie celles acceptées. */
  /* vrai si le dernier envoi a buté sur le réseau, une panne ou une limite : il est à refaire sans trop attendre */
  let rate = false,
    suite = false; // une place s'est libérée pour ce qui attendait : la comparaison suivante l'enverra
  const voir = r => {
    if (!r.ok && !(r.statut >= 400 && r.statut < 500 && ![401, 408, 429].includes(r.statut))) rate = true;
    return r;
  };
  async function creer(envois, refuses) {
    if (!envois.length) return [];
    const r = voir(await liaison.creerReglages(envois.map(ligneDe)));
    if (r.ok) return envois;
    if (envois.length === 1) noter(refuses, envois[0], r);
    if (!r.statut || r.statut >= 500 || envois.length === 1) return [];
    const reussis = [];
    for (const e of envois) {
      const seul = voir(await liaison.creerReglages([ligneDe(e)]));
      if (seul.ok) reussis.push(e);
      else noter(refuses, e, seul);
    }
    return reussis;
  }
  /* Sans ligne modifiée, la version a avancé entre-temps : la prochaine comparaison tranchera. */
  async function modifier(e, refuses) {
    const r = voir(await liaison.modifierReglage({...ligneDe(e), version: e.version, actif: e.actif}));
    if (!r.ok) noter(refuses, e, r);
    else if (!r.donnees?.length) rate = true; // la version a avancé : à comparer de nouveau
    return r.ok && r.donnees?.length ? [e] : [];
  }

  return {
    lire: liaison.reglages,

    /* Applique aux enfants ce qui vient d'en ligne. enregistrer : garde les données de la tablette, renvoie si c'est
       fait. Renvoie {change, envois} : si une liste ou un plan a changé, et ce qu'il faut envoyer. */
    comparer(enfants, lignes, enregistrer) {
      const m = lire(),
        avant = structuredClone(
          enfants.map(k => ({
            gid: k.gid,
            rw: k.rw,
            ha: k.ha,
            ba: k.ba,
            mty: k.mty,
            plans: k.s && [k, ...(k.pl || [])].map(p => p.s),
          })),
        );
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
      /* un refus ne vaut que tant que le plan doit encore partir */
      m.refuses = m.refuses.filter(x => envois.some(e => e.gid === x.gid && e.id === x.id));
      garder(m);
      return {change, envois};
    },
    /* Renvoie vrai si la liste des plans refusés a changé : l’écran est alors à redessiner. */
    async envoyer(envois) {
      rate = false;
      const nouveaux = envois.filter(e => !e.version),
        autres = envois.filter(e => e.version),
        refuses = [];
      const faits = (
        await Promise.all([creer(nouveaux, refuses), ...autres.map(e => modifier(e, refuses))])
      ).flat();
      const m = lire(),
        neuf = JSON.stringify(m.refuses) !== JSON.stringify(refuses);
      m.refuses = refuses;
      for (const e of faits) if (m.vus[e.gid]?.[e.genre]) accepter(m.vus[e.gid], e);
      suite = m.pleins.length > 0 && faits.some(e => !e.actif);
      garder(m);
      return neuf;
    },

    enPanne: () => rate,
    aSuivre: () => suite,

    /* Pour l'espace parent : les changements remplacés par ceux d'un autre appareil, ce qui n'a pas de place, et les
       plans que la base a refusés. */
    conflits: gid => lire().conflits.filter(c => c.gid === gid),
    pleins: gid => lire().pleins.filter(p => p.gid === gid),
    refuses: gid => lire().refuses.filter(p => p.gid === gid),
    compris(gid) {
      const m = lire();
      garder({...m, conflits: m.conflits.filter(c => c.gid !== gid)});
    },
    /* Sauvegarde restaurée ou tablette déliée : la version en ligne fera foi. */
    oublier: () => safely(() => coffre().removeItem(CLE_REGLAGES)),
  };
}
