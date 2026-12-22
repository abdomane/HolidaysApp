/* Envoyer aux parents la copie des enfants reliés. La tablette reste la source : rien n'est lu en retour. */
import {copieEnfant} from '../../core/copie.js';

const ATTENTE = 5000; // regroupe les enregistrements rapprochés
const RYTHME = 60000; // reprise après une coupure, et changements enregistrés sans prévenir

/* Un refus qui ne changera pas en renvoyant la même chose. Le reste (réseau, panne, limite) se retente. */
const definitif = s => s >= 400 && s < 500 && ![401, 408, 429].includes(s);

/* liaison : {etat, envoyer} ; lireStore : les données de la tablette au moment de l'envoi. */
export function envoi(liaison, lireStore, outils = {}) {
  const {
    maintenant: heure = () => Date.now(),
    dans = (f, ms) => setTimeout(f, ms),
    annuler = m => clearTimeout(m),
  } = outils;
  let minuteur = null,
    enCours = false,
    encore = false,
    appareil = null,
    traitees = new Map(), // enfant → {texte, statut} de la dernière copie acceptée (0) ou refusée
    etat = {le: 0, erreur: '', refus: []},
    prevenir = () => {};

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
      const store = lireStore(),
        refus = [];
      let erreur = '';
      for (const kid of store.kids.filter(k => k.ok && l.enfants.includes(k.gid))) {
        const statut = await traiter(copieEnfant(kid, store));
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
  };
}
