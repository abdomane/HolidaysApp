/* Appliquer les réponses des parents, mettre les listes d'accord avec celles en ligne, puis envoyer la copie des
   enfants reliés. Les résultats (étoiles, pièces, journées) ne viennent jamais d'en ligne. */
import {copieEnfant} from '../../core/copie.js';
import {FAMILLE, listeDesMotifs, motifsDe} from '../../core/reglages.js';
import {appliquer} from '../../core/reponses.js';

const ATTENTE = 5000; // regroupe les enregistrements rapprochés
const RYTHME = 60000; // reprise après une coupure, et changements enregistrés sans prévenir

/* Un refus qui ne changera pas en renvoyant la même chose. Le reste (réseau, panne, limite) se retente. */
const definitif = s => s >= 400 && s < 500 && ![401, 408, 429].includes(s);

/* liaison : {etat, envoyer, demandes, repondre} ; lireStore : les données de la tablette au moment de l'envoi. */
export function envoi(liaison, lireStore, outils = {}) {
  const {
    maintenant: heure = () => Date.now(),
    dans = (f, ms) => setTimeout(f, ms),
    annuler = m => clearTimeout(m),
    enregistrer = () => true,
    reglages = null, // reglagesEnLigne()
    saisieEnCours = () => false,
  } = outils;
  let minuteur = null,
    enCours = false,
    encore = false,
    appareil = null,
    traitees = new Map(), // enfant → {texte, statut} de la dernière copie acceptée (0) ou refusée
    etat = {le: 0, erreur: '', refus: []},
    prevenir = () => {},
    annoncer = () => {},
    listesChangees = () => {};

  const active = () => {
    const l = liaison.etat();
    return l?.valide ? l : null;
  };
  function prevoir(ms) {
    annuler(minuteur);
    minuteur = active() ? dans(maintenant, ms) : null;
  }
  /* Le statut de la copie d'un enfant : 0 acceptée, -1 pas de réseau, sinon le refus du serveur. */
  async function traiter(copie) {
    const texte = JSON.stringify(copie),
      avant = traitees.get(copie.enfant_gid);
    if (avant?.texte === texte) return avant.statut;
    const r = await liaison.envoyer(copie),
      statut = r.ok ? 0 : r.statut || -1;
    if (r.ok) etat = {...etat, le: heure()};
    if (r.ok || definitif(statut)) traitees.set(copie.enfant_gid, {texte, statut});
    return statut;
  }

  /* Applique ce que les parents ont répondu, et l'enregistre. Renvoie les réponses à confirmer au serveur. Une
     lecture qui échoue ne se signale pas : elle est refaite au prochain passage. */
  function appliquerTout(demandes, enfants) {
    const faites = [];
    for (const d of demandes) {
      const kid = enfants.find(k => k.gid === d.enfant_gid);
      if (kid) faites.push({kid, id: d.id, ...appliquer(kid, d, heure())});
    }
    if (!faites.length) return faites;
    const garde = enregistrer();
    const nouvelles = faites.filter(r => r.change);
    if (nouvelles.length) annoncer(nouvelles);
    return garde ? faites : []; // non enregistrées : elles seront relues et confirmées plus tard
  }

  /* Une liste ne change pas sous les doigts du parent qui la modifie : ce sera au prochain passage. Une lecture ou
     un envoi manqué ne se signale pas non plus : tout est comparé de nouveau dans une minute. */
  async function accorderListes(lues, enfants, store) {
    if (!reglages || !lues.ok || !Array.isArray(lues.donnees) || saisieEnCours()) return;
    /* un enfant refusé (effacé en ligne, ou suivi par une autre tablette) l'est aussi pour ses listes */
    const acceptes = enfants.filter(k => !etat.refus.includes(k.gid));
    if (!acceptes.length) return;
    /* les malus et leur coefficient sont à la famille */
    const famille = {gid: FAMILLE, mty: listeDesMotifs(store.mty), mco: store.mco};
    const garder = () => {
      store.mty = motifsDe(famille.mty);
      store.mco = famille.mco;
      return enregistrer();
    };
    const {change, envois} = reglages.comparer([...acceptes, famille], lues.donnees, garder);
    if (change) listesChangees();
    if (envois.length && (await reglages.envoyer(envois))) listesChangees();
  }

  async function maintenant() {
    const l = active();
    if (enCours || !l) return;
    annuler(minuteur);
    if (l.appareil !== appareil) {
      appareil = l.appareil;
      traitees = new Map();
      etat = {le: 0, erreur: '', refus: []};
    }
    enCours = true;
    encore = false;
    try {
      const [lues, listes] = await Promise.all([
        liaison.demandes(),
        reglages ? reglages.lire() : {ok: false},
      ]);
      if (active()?.appareil !== appareil) {
        encore = true; // déliée ou reliée autrement pendant la lecture
        return;
      }
      /* les données se lisent après l'attente : une sauvegarde a pu être restaurée entre-temps */
      const store = lireStore(),
        enfants = store.kids.filter(k => k.ok && l.enfants.includes(k.gid)),
        reponses = appliquerTout((lues.ok && lues.donnees) || [], enfants),
        refus = [];
      let erreur = '';
      await accorderListes(listes, enfants, store);
      if (active()?.appareil !== appareil || lireStore() !== store) {
        encore = true; // déliée, ou sauvegarde restaurée pendant l'envoi des listes
        return;
      }
      for (const kid of enfants) {
        if (active()?.appareil !== appareil) {
          encore = true; // déliée, ou une autre fenêtre a pris la main
          return;
        }
        const statut = await traiter(copieEnfant(kid, store));
        /* le parent voit la copie à jour avant que sa réponse ne soit plus « en attente » ; une confirmation
           perdue est refaite au prochain passage */
        if (!statut)
          await Promise.all(reponses.filter(r => r.kid === kid).map(r => liaison.repondre(r.id, r.statut)));
        if (statut === 403) refus.push(kid.gid);
        else if (statut) erreur = statut === -1 ? 'reseau' : 'serveur';
      }
      etat = {...etat, erreur: refus.length ? 'refus' : erreur, refus};
    } finally {
      enCours = false;
      prevoir(encore ? ATTENTE : RYTHME);
    }
    prevenir();
  }

  return {
    maintenant,
    /* après un enregistrement */
    bientot() {
      if (enCours) encore = true;
      else prevoir(ATTENTE);
    },
    /* le : heure du dernier envoi ; erreur : '', reseau, serveur ou refus ; refus : les enfants refusés */
    etat: () => etat,
    surEtat: suite => (prevenir = suite),
    /* suite reçoit [{kid, pieces, etoiles}] : les réponses qui viennent de changer les données */
    surReponses: suite => (annoncer = suite),
    /* une liste vient de changer depuis un autre appareil */
    surListes: suite => (listesChangees = suite),
  };
}
