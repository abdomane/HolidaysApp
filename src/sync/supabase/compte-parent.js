/* Le compte du parent, sur son téléphone : se connecter, puis lire les copies de ses enfants. Rien n'est écrit. */
import {VERSION_FORMAT} from '../../core/copie.js';
import {obj, safely} from '../../core/outils.js';
import {normStore} from '../../state/schema.js';
import {connexion} from './client.js';

export const CLE_PARENT = 'mesVacances.parent';

/* Une copie vient d'une tablette qu'on ne contrôle pas : elle est remise d'aplomb comme une sauvegarde.
   Renvoie {gid, le, kid, malus}, ou {gid, le, erreur} : version (application à mettre à jour) ou illisible. */
export function lireCopie({enfant_gid: gid, contenu, version_format: version, maj_le: le}) {
  if (version > VERSION_FORMAT) return {gid, le, erreur: 'version'};
  const lue = safely(() => {
    if (!obj(contenu) || !obj(contenu.enfant)) return null;
    const {kids, fam} = normStore({
      v: 3,
      kids: [{...contenu.enfant, id: 'k1', ok: true}],
      fam: {malus: {[gid]: contenu.malus}},
      mty: contenu.motifs,
    });
    return kids[0].gid === gid ? {gid, le, kid: kids[0], malus: fam.malus[gid] || {}} : null;
  }, null);
  return lue || {gid, le, erreur: 'illisible'};
}

const panne = r => (r.statut ? 'serveur' : 'reseau');
const refusDeConnexion = r => {
  if (r.statut === 429) return 'limite';
  return r.statut >= 400 && r.statut < 500 ? 'identifiants' : panne(r);
};

export function compteParent(projet, outils = {}) {
  const {coffre = () => localStorage} = outils;
  const client = connexion(projet, outils);
  let lues = new Map(); // enfant → sa dernière copie lue : elle n'est retéléchargée que si sa date a changé

  async function deconnecter() {
    lues = new Map();
    safely(() => coffre().removeItem(CLE_PARENT));
    await client.deconnecter();
  }

  return {
    /* cet appareil est le téléphone d'un parent, même si sa session est à refaire */
    actif: () => safely(() => coffre().getItem(CLE_PARENT) === projet.url, false),
    connecte: client.connecte,
    deconnecter,

    /* {ok: true}, ou {ok: false, raison} : identifiants, limite, famille (compte sans famille), reseau, serveur */
    async connecter(email, motDePasse) {
      const r = await client.connecter(email, motDePasse);
      if (!r.ok) return {ok: false, raison: refusDeConnexion(r)};
      const f = await client.rest('parents?select=famille_id&limit=1');
      if (f.ok && f.donnees?.length) {
        safely(() => coffre().setItem(CLE_PARENT, projet.url));
        return {ok: true};
      }
      await client.deconnecter();
      return {ok: false, raison: f.ok ? 'famille' : panne(f)};
    },

    /* {ok: true, enfants, sansCopie}, ou {ok: false, raison} : session (à refaire), reseau, serveur.
       sansCopie : le nombre d'enfants reliés dont la tablette n'a encore rien envoyé. */
    async lire() {
      const echec = r => ({ok: false, raison: client.connecte() ? panne(r) : 'session'});
      const [dates, liens] = await Promise.all([
        client.rest('copies?select=enfant_gid,maj_le&order=enfant_gid'),
        client.rest('appareil_enfants?select=enfant_gid'),
      ]);
      for (const r of [dates, liens]) if (!r.ok || !Array.isArray(r.donnees)) return echec(r);
      const gids = dates.donnees.map(c => c.enfant_gid);
      const nouvelles = dates.donnees.filter(c => lues.get(c.enfant_gid)?.le !== c.maj_le);
      if (nouvelles.length) {
        const liste = nouvelles.map(c => c.enfant_gid).join(',');
        const r = await client.rest(
          `copies?select=enfant_gid,contenu,version_format,maj_le&enfant_gid=in.(${liste})`,
        );
        if (!r.ok || !Array.isArray(r.donnees)) return echec(r);
        for (const c of r.donnees) lues.set(c.enfant_gid, lireCopie(c));
      }
      const relies = new Set(liens.donnees.map(l => l.enfant_gid));
      return {
        ok: true,
        enfants: gids.filter(g => lues.has(g)).map(g => ({...lues.get(g), relie: relies.has(g)})),
        sansCopie: [...relies].filter(g => !gids.includes(g)).length,
      };
    },
  };
}
