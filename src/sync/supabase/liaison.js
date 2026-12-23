/* Relier cette tablette au compte d'un parent, contre un code à usage unique.
   La liaison est gardée à part des données de l'application : une sauvegarde restaurée ailleurs ne l'emporte pas. */
import {safely} from '../../core/outils.js';
import {TYPES_DE_REPONSE} from '../../core/reponses.js';
import {connexion} from './client.js';

export const CLE_LIAISON = 'mesVacances.liaison';
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{12}$/;

/* Le code tel que le serveur l'attend, ou '' s'il est mal tapé. */
export function lireCode(texte) {
  const code = String(texte ?? '')
    .replace(/[\s-]/g, '')
    .toUpperCase();
  return CODE.test(code) ? code : '';
}

const raisonDe = r => (r.statut === 0 ? 'reseau' : r.statut === 403 ? 'code' : 'serveur');

export function liaison(projet, outils = {}) {
  const {coffre = () => localStorage, maintenant = () => Date.now()} = outils;
  const client = connexion(projet, outils);

  const garder = l =>
    safely(() => {
      coffre().setItem(CLE_LIAISON, JSON.stringify(l));
      return true;
    }, false);

  async function delier() {
    safely(() => coffre().removeItem(CLE_LIAISON));
    await client.deconnecter();
  }

  /* null : tablette non reliée. valide : false quand la session est perdue, il faut alors un nouveau code. */
  const etat = () =>
    safely(() => {
      const {url, famille, appareil, enfants, le} = JSON.parse(coffre().getItem(CLE_LIAISON));
      if (url !== projet.url || !famille || !appareil || !Array.isArray(enfants)) return null;
      return {valide: client.connecte(), famille, appareil, enfants, le};
    }, null);

  return {
    etat,

    /* Renvoie {ok: true}, ou {ok: false, raison} : code, reseau, serveur, ou connexion (le code est alors perdu). */
    async relier(code, enfants) {
      await delier(); // la fonction du serveur s'appelle sans session
      const r = await client.fonction('relier-tablette', {code, enfants});
      const {email, motDePasse, famille, appareil} = r.donnees || {};
      if (!r.ok || !email || !motDePasse || !famille || !appareil) return {ok: false, raison: raisonDe(r)};
      let session = await client.connecter(email, motDePasse);
      if (!session.ok) session = await client.connecter(email, motDePasse);
      const le = new Date(maintenant()).toISOString();
      if (session.ok && garder({url: projet.url, famille, appareil, enfants, le})) return {ok: true};
      await delier();
      return {ok: false, raison: 'connexion'};
    },
    delier,

    /* copie : ce que rend copieEnfant. Elle remplace la précédente. */
    envoyer(copie) {
      const {famille, appareil} = etat() || {};
      return client.rest('copies?on_conflict=famille_id,enfant_gid', {
        methode: 'POST',
        entetes: {Prefer: 'resolution=merge-duplicates,return=minimal'},
        corps: {...copie, famille_id: famille, appareil_id: appareil},
      });
    },

    /* Les réponses des parents à appliquer ici. La base ne montre que celles des enfants de cette tablette ;
       « now » est l'heure du serveur, celle de la tablette peut être fausse. */
    demandes: () =>
      client.rest(
        'demandes?select=id,enfant_gid,type,decision,cible_id,pieces&statut=eq.en_attente' +
          `&type=in.(${TYPES_DE_REPONSE.join(',')})&expire_le=gt.now&order=cree_le`,
      ),
    /* statut : appliquee ou impossible */
    repondre: (id, statut) =>
      client.rest(`demandes?id=eq.${encodeURIComponent(id)}`, {methode: 'PATCH', corps: {statut}}),
  };
}
