/* Envoyer les erreurs techniques, sans rien sur l'enfant (core/erreurs.js), sauf si le parent s'y oppose. Aucun
   minuteur : un rapport part quand il arrive, sinon à l'ouverture suivante ou au retour du réseau. Rien ici ne doit
   lever d'erreur : elle reviendrait se signaler elle-même. */
import {add, today} from '../../core/dates.js';
import {rapport} from '../../core/erreurs.js';
import {obj, safely} from '../../core/outils.js';
import {connexion} from './client.js';

/* Hors des données et de la sauvegarde : en restaurer une ne réactive donc jamais l'envoi. */
export const CLE_REFUS = 'zahrati.rapports', // « non », ou absente
  CLE_ERREURS = 'zahrati.erreurs'; // {j : le jour, vus : signalées ce jour-là, file : à envoyer, stop}
export const PAR_JOUR = 10;
const GARDE = 30; // jours, comme dans la base

export function signalement(projet, outils) {
  const {version, script, coffre = () => localStorage, jour = today} = outils;
  const client = connexion(projet, outils);
  let vue = () => undefined,
    arrete = false, // le refus tient jusqu'au rechargement, même si la tablette n'a plus de place pour l'écrire
    enCours = false;

  /* stockage illisible : on ne sait pas si le parent a refusé, donc rien ne part */
  const actif = () => !arrete && safely(() => coffre().getItem(CLE_REFUS) !== 'non', false);
  const oublier = () => safely(() => coffre().removeItem(CLE_ERREURS));
  const garder = e => safely(() => coffre().setItem(CLE_ERREURS, JSON.stringify(e)) ?? true, false);
  function lire() {
    const e = safely(() => JSON.parse(coffre().getItem(CLE_ERREURS)), null),
      j = jour();
    const lisible = obj(e) && Array.isArray(e.vus) && Array.isArray(e.file);
    if (lisible && e.j === j) return e;
    return {j, vus: [], file: lisible && e.j >= add(j, -GARDE) ? e.file : []};
  }

  async function envoyer() {
    if (enCours) return;
    enCours = true;
    try {
      while (actif()) {
        const {file, stop} = lire();
        if (stop || !file.length) return;
        const [p_version, p_ecran, p_type, p_endroit] = String(file[0]).split(' ');
        const r = await client.publique('signaler_erreur', {p_version, p_ecran, p_type, p_endroit});
        if (!r.statut || r.statut === 429 || r.statut >= 500 || !actif()) return;
        /* relu : une autre erreur a pu s'ajouter pendant l'attente. Un refus (fonction absente) arrête tout ce jour-là. */
        const e = lire();
        e.file = r.ok ? e.file.filter(x => x !== file[0]) : [];
        if (!r.ok) e.stop = true;
        if (!garder(e)) return;
      }
    } finally {
      enCours = false;
    }
  }

  return {
    actif,
    envoyer,
    oublier,
    suivreEcran: lireVue => (vue = lireVue),
    noter: (erreur, source) =>
      safely(() => {
        const r = actif() && rapport({erreur, source, script, vue: vue()});
        if (!r) return;
        const e = lire(),
          mots = [version, r.ecran, r.type, r.endroit].join(' ');
        if (e.vus.length >= PAR_JOUR || e.vus.includes(mots)) return;
        e.vus.push(mots);
        e.file = [...e.file, mots].slice(-PAR_JOUR);
        if (garder(e)) envoyer();
      }),
    regler(oui) {
      arrete = !oui;
      oublier(); // d'abord : la place libérée suffit à écrire le refus
      safely(() => (oui ? coffre().removeItem(CLE_REFUS) : coffre().setItem(CLE_REFUS, 'non')));
    },
  };
}
