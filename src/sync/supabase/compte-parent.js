/* Le compte du parent, sur son téléphone : se connecter, donner l'accord de sa famille, lire les copies de ses
   enfants, et gérer ses tablettes. */
import {VERSION_FORMAT} from '../../core/copie.js';
import {coefMalus} from '../../core/malus.js';
import {obj, safely} from '../../core/outils.js';
import {PLAN} from '../../core/plans-en-ligne.js';
import {listeDesMotifs} from '../../core/reglages.js';
import {VERSION_ACCORD} from '../../data/accord.js';
import {normDefi, normEnf, normStore} from '../../state/schema.js';
import {connexion} from './client.js';

export const CLE_PARENT = 'mesVacances.parent';

/* Ce qu'une tablette sait appliquer quand sa copie ne le dit pas encore. */
const REPONSES_D_AVANT = ['habitude', 'action', 'conversion'];

/* Une copie vient d'une tablette qu'on ne contrôle pas : elle est remise d'aplomb comme une sauvegarde.
   Renvoie {gid, le, kid, malus, coef, defis, motifs, reponses, reglages, plans}, ou {gid, le, erreur} : version
   (application à mettre à jour) ou illisible. reglages et plans : ce que la tablette sait recevoir d'un téléphone.
   coef : le coefficient de ses malus, ou rien si la tablette ne le connaît pas encore. */
export function lireCopie({enfant_gid: gid, contenu, version_format: version, maj_le: le}) {
  if (version > VERSION_FORMAT) return {gid, le, erreur: 'version'};
  const lue = safely(() => {
    if (!obj(contenu) || !obj(contenu.enfant)) return null;
    const {kids, fam, mty} = normStore({
      v: contenu.acquis === true ? 4 : 3,
      kids: [{...contenu.enfant, id: 'k1', ok: true}],
      fam: {malus: {[gid]: contenu.malus}, defis: contenu.defis},
      mty: contenu.motifs,
    });
    const reponses = Array.isArray(contenu.reponses) ? contenu.reponses : REPONSES_D_AVANT;
    const kid = kids[0],
      reglages = contenu.reglages === true,
      plans = contenu.plans === true;
    const motifs = listeDesMotifs(mty);
    const {malus, defis} = fam;
    const coef = contenu.coefMalus === undefined ? null : coefMalus(contenu.coefMalus);
    return kid.gid === gid
      ? {gid, le, kid, malus: malus[gid] || {}, coef, defis, motifs, reponses, reglages, plans}
      : null;
  }, null);
  return lue || {gid, le, erreur: 'illisible'};
}

/* Les défis et les enfants que la famille voit, remis d'aplomb. gr : le groupe du défi ('' : la famille), ou les
   groupes où l'enfant est partagé avec nous. */
function lireDefis({enfants, defis}) {
  const lus = {enfants: {}, defis: {}};
  for (const [g, e] of Object.entries(obj(enfants) ? enfants : {})) {
    const n = normEnf(e);
    if (n) lus.enfants[g] = {...n, gr: Array.isArray(e.gr) ? e.gr : []};
  }
  for (const [id, d] of Object.entries(obj(defis) ? defis : {})) {
    const n = normDefi(d, id);
    if (n) lus.defis[id] = {...n, gr: d.gr || ''};
  }
  return lus;
}

/* Un refus de la base, par la raison qu'elle écrit. */
const REFUS_DE_LA_BASE = {'liste pleine': 'pleine', 'plan croisé': 'croise', 'plan terminé': 'termine'};

const REFUS_GRANDE_FAMILLE = {
  'code refusé': 'codeFamille',
  'déjà membre': 'dejaMembre',
  'trop de groupes': 'tropDeGroupes',
  'participants refusés': 'participants',
  'liste pleine': 'defisPleins',
  'trop de codes': 'tropDeCodes',
  'grande famille pleine': 'groupePlein',
  'demande introuvable': 'demandePartie',
};

const REFUS_INVITATION = {
  'trop de codes': 'tropDeCodes',
  'famille pleine': 'famillePleine',
  'déjà rattaché': 'dejaRattache',
  'invitation introuvable': 'demandePartie',
};

/* donne, absent, nouveau (le texte a changé depuis) ou retrait (demandé par un parent). Un accord plus récent que cette
   version de l'application couvre aussi le nôtre : il n'y a rien à redemander. */
const VERSION = /^\d{4}-\d{2}-[a-z]$/;
function etatAccord(famille) {
  if (!famille?.consentement_le) return 'absent';
  if (famille.retrait_demande_le) return 'retrait';
  const v = famille.consentement_version;
  return v === VERSION_ACCORD || (VERSION.test(v) && v > VERSION_ACCORD) ? 'donne' : 'nouveau';
}

export const panne = r => (r.statut ? 'serveur' : 'reseau');
export const refusDeConnexion = r => {
  if (r.statut === 429) return 'limite';
  return r.statut >= 400 && r.statut < 500 ? 'identifiants' : panne(r);
};

const REFUS_DU_NOUVEAU = {weak_password: 'faible', same_password: 'meme'};
function refusDeChangement(r) {
  if (r.statut === 429) return 'limite';
  if (r.etape === 'actuel' && r.statut >= 400 && r.statut < 500) return 'actuel';
  // la réponse s'est perdue : le nouveau mot de passe a peut-être été enregistré
  if (r.etape === 'nouveau' && !r.statut) return 'incertain';
  return REFUS_DU_NOUVEAU[r.donnees?.error_code] || panne(r);
}

function refusDuLien(r) {
  if (r.statut === 429) return 'limite';
  if (r.statut === 401 || r.statut === 403) return 'lien';
  return REFUS_DU_NOUVEAU[r.donnees?.error_code] || panne(r);
}

export function compteParent(projet, outils = {}) {
  const {coffre = () => localStorage} = outils;
  const client = connexion(projet, outils);
  const echec = r => ({ok: false, raison: client.connecte() ? panne(r) : 'session'});
  const operation = async (nom, corps = {}) => {
    const r = await client.rest(`rpc/${nom}`, {methode: 'POST', corps});
    return r.ok ? {ok: true} : echec(r);
  };
  let idFamille = '';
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

    /* {ok: true}, ou {ok: false, raison} : actuel (faux), faible, meme, limite, incertain, session, reseau, serveur */
    async changerMotDePasse(actuel, nouveau) {
      const r = await client.changerMotDePasse(actuel, nouveau);
      if (r.ok) return {ok: true};
      return {ok: false, raison: client.connecte() ? refusDeChangement(r) : 'session'};
    },

    /* L'adresse du compte connecté, ou '' si elle n'a pas pu être lue. */
    async adresse() {
      const r = await client.monCompte();
      return (r.ok && r.donnees?.email) || '';
    },

    /* Un lien direct, {type, jeton}, utilisé maintenant. {ok: true, lien} : sa session, {type, acces, suite} ; ou
       {ok: false, raison}, comme compteDuLien. */
    async ouvrirLien({type, jeton}) {
      const r = await client.ouvrirLien({type, jeton});
      const {access_token: acces, refresh_token: suite} = r.donnees || {};
      return r.ok && acces && suite
        ? {ok: true, lien: {type, acces, suite}}
        : {ok: false, raison: r.ok ? 'serveur' : refusDuLien(r)};
    },
    /* Le lien d'un e-mail, {acces, suite} : à qui est ce compte ? {ok: true, email}, ou {ok: false, raison} :
       lien (utilisé, trop vieux), limite, reseau, serveur. */
    async compteDuLien(lien) {
      const r = await client.compteDuLien(lien);
      return r.ok && r.donnees?.email
        ? {ok: true, email: r.donnees.email}
        : {ok: false, raison: refusDuLien(r)};
    },
    oublierLien: client.fermerLien,
    /* Mêmes raisons, plus : faible, et rattachement (mot de passe enregistré, mais compte encore sans famille). */
    async choisirMotDePasse(lien, nouveau) {
      const r = await client.choisirMotDePasse(lien, nouveau);
      if (!r.ok) return {ok: false, raison: refusDuLien(r)};
      lues = new Map(); // ce peut être un autre compte que le précédent
      const f = await client.rest('parents?select=famille_id&limit=1');
      if (f.ok && !f.donnees?.length) {
        await deconnecter();
        return {ok: false, raison: 'rattachement'};
      }
      safely(() => coffre().setItem(CLE_PARENT, projet.url));
      return {ok: true};
    },

    /* Un seul accord par famille. Sans lui, la base ne crée aucun code : aucune tablette ne peut rien envoyer. */
    donnerAccord: () => operation('donner_accord', {p_version: VERSION_ACCORD}),
    /* L'envoi s'arrête tout de suite ; les données en ligne sont ensuite effacées. 404 : la base n'a pas encore la
       migration 20, qui connaît p_voulu. */
    async demanderRetrait() {
      const r = await client.rest('rpc/demander_retrait', {methode: 'POST', corps: {p_voulu: true}});
      if (r.statut === 404) return operation('demander_retrait');
      return r.ok ? {ok: true} : echec(r);
    },
    /* Pour toujours, et tout de suite : la copie de l'enfant, les réponses et ses listes. Sa tablette garde tout. */
    async effacerEnfant(gid) {
      const r = await operation('effacer_enfant', {p_gid: gid});
      if (r.ok) lues.delete(gid);
      return r;
    },

    /* Retirer un autre parent : le propriétaire seulement. */
    async retirerParent(id) {
      const r = await client.rest('rpc/retirer_parent', {methode: 'POST', corps: {p_compte: id}});
      if (r.ok) return {ok: true};
      return r.donnees?.message === 'parent introuvable' ? {ok: false, raison: 'parentParti'} : echec(r);
    },
    /* Supprimer ce compte pour toujours, et sa famille s'il en est le propriétaire. {ok: true}, ou {ok: false, raison} :
       actuel (mot de passe faux), administrateur, coupure (peut-être fait), limite, session, reseau, serveur. */
    async supprimer(motDePasse) {
      const v = await client.verifierMotDePasse(motDePasse);
      if (!v.ok) return {ok: false, raison: client.connecte() ? refusDeChangement(v) : 'session'};
      const r = await client.rest('rpc/supprimer_mon_compte', {methode: 'POST', corps: {}});
      if (r.ok) {
        await deconnecter();
        return {ok: true};
      }
      if (r.donnees?.message === 'administrateur') return {ok: false, raison: 'administrateur'};
      return r.statut ? echec(r) : {ok: false, raison: 'coupure'};
    },

    /* {ok: true, accord, accordLe, moi, enfants, tablettes, demandes, traces, reglages, gf, dfs, inv, sansCopie}, ou
       {ok: false, raison} : session (à refaire), sansFamille (retiré par le propriétaire), reseau, serveur. Sans accord en cours, les données des enfants ne sont pas téléchargées.
       demandes : les réponses que les tablettes n'ont pas encore appliquées ; traces : celles aux récompenses,
       appliquées depuis moins de 7 jours.
       sansCopie : le nombre d'enfants reliés dont la tablette n'a encore rien envoyé. */
    async lire() {
      const semaine = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      const [familles, dates, liens, appareils, demandes, traces, parents] = await Promise.all([
        client.rest('familles?select=id,consentement_version,consentement_le,retrait_demande_le'),
        client.rest('copies?select=enfant_gid,maj_le&order=enfant_gid'),
        client.rest('appareil_enfants?select=appareil_id,enfant_gid'),
        client.rest('appareils?select=id,relie_le,vu_le&retire_le=is.null&order=relie_le'),
        client.rest(
          'demandes?select=id,enfant_gid,type,decision,cible_id,pieces&statut=eq.en_attente&expire_le=gt.now',
        ),
        client.rest(
          'demandes?select=id,enfant_gid,decision,cible_id,traitee_le&type=eq.recompense&statut=eq.appliquee' +
            `&traitee_le=gt.${semaine}&order=traitee_le.desc&limit=20`,
        ),
        client.rest('rpc/mes_parents', {methode: 'POST', corps: {}}),
      ]);
      for (const r of [familles, dates, liens, appareils, demandes, traces])
        if (!r.ok || !Array.isArray(r.donnees)) return echec(r);
      const famille = familles.donnees[0];
      if (!famille) {
        await deconnecter();
        return {ok: false, raison: 'sansFamille'};
      }
      if (!parents.ok && parents.statut !== 404) return echec(parents); // 404 : sans la migration 14
      const moi = parents.ok && parents.donnees?.parents ? parents.donnees : null;
      const accord = etatAccord(famille);
      idFamille = famille.id;
      const accordLe = famille.retrait_demande_le || famille.consentement_le || null;
      if (accord !== 'donne') {
        lues = new Map();
        return {
          ok: true,
          accord,
          accordLe,
          moi,
          enfants: [],
          tablettes: [],
          demandes: [],
          traces: [],
          reglages: null,
          gf: null,
          inv: null,
          sansCopie: 0,
        };
      }
      const gids = dates.donnees.map(c => c.enfant_gid);
      const nouvelles = dates.donnees.filter(c => lues.get(c.enfant_gid)?.le !== c.maj_le);
      const liste = nouvelles.map(c => c.enfant_gid).join(',');
      const [copies, reglages, gf, defis, inv] = await Promise.all([
        nouvelles.length
          ? client.rest(`copies?select=enfant_gid,contenu,version_format,maj_le&enfant_gid=in.(${liste})`)
          : {ok: true, donnees: []},
        client.rest(
          'reglages?select=enfant_gid,genre,local_id,contenu,actif,version,modifie_le,modifie_depuis' +
            '&order=actif.desc,local_id',
        ),
        client.rest('rpc/mes_groupes', {methode: 'POST', corps: {}}),
        client.rest('rpc/mes_defis', {methode: 'POST', corps: {}}),
        client.rest('rpc/mes_invitations', {methode: 'POST', corps: {}}),
      ]);
      if (!copies.ok || !Array.isArray(copies.donnees)) return echec(copies);
      for (const c of copies.donnees) lues.set(c.enfant_gid, lireCopie(c));
      // une base sans cette table (404) : les listes se lisent dans les copies, sans se modifier
      if (!reglages.ok && reglages.statut !== 404) return echec(reglages);
      // sans la migration 15 (404), les écrans des groupes et des défis restent cachés ; le reste du suivi marche
      if (!gf.ok && gf.statut !== 404) return echec(gf);
      if (!defis.ok && defis.statut !== 404) return echec(defis);
      if (!inv.ok && inv.statut !== 404) return echec(inv); // 404 : sans la migration 13
      const relies = new Set(liens.donnees.map(l => l.enfant_gid));
      return {
        ok: true,
        accord,
        accordLe,
        moi,
        enfants: gids.filter(g => lues.has(g)).map(g => ({...lues.get(g), relie: relies.has(g)})),
        tablettes: appareils.donnees.map(t => ({
          id: t.id,
          le: t.relie_le,
          vu: t.vu_le,
          enfants: liens.donnees.filter(l => l.appareil_id === t.id).map(l => l.enfant_gid),
        })),
        demandes: demandes.donnees,
        traces: traces.donnees,
        reglages: reglages.ok ? reglages.donnees : null,
        gf: gf.ok && gf.donnees?.groupes ? gf.donnees : null,
        dfs: defis.ok && obj(defis.donnees) ? lireDefis(defis.donnees) : null,
        inv: inv.ok && inv.donnees?.codes ? inv.donnees : null,
        sansCopie: [...relies].filter(g => !gids.includes(g)).length,
      };
    },

    /* {ok: true, code} : 12 caractères, valable 10 minutes et une seule fois ; il n'est gardé nulle part. */
    async creerCode() {
      const r = await client.rest('rpc/creer_code', {methode: 'POST', corps: {}});
      if (!r.ok) return echec(r);
      const code = r.donnees;
      return /^[A-Z2-9]{12}$/.test(code) ? {ok: true, code} : {ok: false, raison: 'serveur'};
    },

    /* Inviter l'autre parent de la famille. {ok: true, code} : 16 caractères, gardé nulle part. */
    async creerInvitation() {
      const r = await client.rest('rpc/creer_invitation_parent', {
        methode: 'POST',
        corps: {p_genre: 'rejoindre'},
      });
      if (r.ok && /^[A-Z2-9]{16}$/.test(r.donnees)) return {ok: true, code: r.donnees};
      const raison = REFUS_INVITATION[r.donnees?.message];
      return raison ? {ok: false, raison} : r.ok ? {ok: false, raison: 'serveur'} : echec(r);
    },
    /* Confirmer la personne qui a utilisé le code, ou annuler l'invitation. */
    async repondreInvitation(id, oui) {
      const nom = oui ? 'confirmer_parent' : 'annuler_invitation';
      const r = await client.rest(`rpc/${nom}`, {methode: 'POST', corps: {p_id: id}});
      if (r.ok) return {ok: true};
      const raison = REFUS_INVITATION[r.donnees?.message];
      return raison ? {ok: false, raison} : echec(r);
    },
    /* Sans compte : contre un code, le serveur crée le compte et envoie un lien. À Francfort, comme la base. */
    async accepterInvitation(code, email) {
      const r = await client.fonction('accepter-invitation?forceFunctionRegion=eu-central-1', {code, email});
      if (r.ok) return {ok: true};
      return {
        ok: false,
        raison: {400: 'adresse', 403: 'codeInvitation', 429: 'limite'}[r.statut] || panne(r),
      };
    },
    async motDePasseOublie(email, retour) {
      const r = await client.recuperer(email, retour);
      if (r.ok) return {ok: true};
      return {ok: false, raison: {400: 'adresse', 422: 'adresse', 429: 'limite'}[r.statut] || panne(r)};
    },

    /* Une fonction de la migration 15, pour les groupes et les défis. {ok: true, donnees}, ou {ok: false, raison}. */
    async grandeFamille(nom, corps) {
      const r = await client.rest(`rpc/${nom}`, {methode: 'POST', corps});
      if (r.ok) return {ok: true, donnees: r.donnees};
      const raison = REFUS_GRANDE_FAMILLE[r.donnees?.message];
      return raison ? {ok: false, raison} : echec(r);
    },

    /* Répondre à ce qui attend (type : habitude, action, conversion ou recompense ; pieces : pour une bonne action
       acceptée).
       La tablette applique la réponse quand elle est ouverte et connectée.
       {ok: true, demandes}, ou {ok: false, raison} : deja (une réponse attend déjà), session, reseau, serveur. */
    async repondre({gid, type, decision, cibles, pieces}) {
      const demandes = cibles.map(cible => ({
        id: crypto.randomUUID(),
        famille_id: idFamille,
        enfant_gid: gid,
        type,
        decision,
        cible_id: cible,
        ...(pieces && {pieces}),
      }));
      const r = await client.rest('demandes', {
        methode: 'POST',
        entetes: {Prefer: 'return=minimal'},
        corps: demandes,
      });
      if (r.ok) return {ok: true, demandes};
      return r.statut === 409 ? {ok: false, raison: 'deja'} : echec(r);
    },
    /* Reprendre une réponse, tant que la tablette ne l'a pas appliquée ; sinon, la raison est « traitee ». */
    async annuler(id) {
      const r = await client.rest(`demandes?id=eq.${encodeURIComponent(id)}&select=id`, {
        methode: 'PATCH',
        entetes: {Prefer: 'return=representation'},
        corps: {statut: 'annulee'},
      });
      if (r.ok && r.donnees?.length === 1) return {ok: true};
      return r.ok || r.statut === 400 ? {ok: false, raison: 'traitee'} : echec(r);
    },

    /* Créer des plans de vacances, {gid, id, contenu} : d'un seul envoi, la base les prend tous ou aucun.
       {ok: true}, ou {ok: false, raison} : croise, pleine, session, reseau, serveur. */
    async creerPlans(plans) {
      const corps = plans.map(({gid, id, contenu}) => ({
        famille_id: idFamille,
        enfant_gid: gid,
        genre: PLAN,
        local_id: id,
        contenu,
        actif: true,
      }));
      const r = await client.rest('reglages', {methode: 'POST', entetes: {Prefer: 'return=minimal'}, corps});
      if (r.ok) return {ok: true};
      const raison = REFUS_DE_LA_BASE[r.donnees?.message];
      return raison ? {ok: false, raison} : echec(r);
    },

    /* Ajouter (version 0), modifier ou supprimer (actif faux) un élément d'une liste, ou un plan. {ok: true}, ou
       {ok: false, raison} : change (la version en ligne a avancé, rien n'est écrit), pleine, croise, termine, session,
       reseau, serveur. */
    async ecrireReglage({gid, genre, id, version, contenu, actif}) {
      const cle = {enfant_gid: gid, genre, local_id: id};
      const filtre = Object.entries({...cle, version}).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`);
      const r = version
        ? await client.rest(`reglages?${filtre.join('&')}&select=version`, {
            methode: 'PATCH',
            entetes: {Prefer: 'return=representation'},
            corps: {contenu, actif},
          })
        : await client.rest('reglages', {
            methode: 'POST',
            entetes: {Prefer: 'return=minimal'},
            corps: {famille_id: idFamille, ...cle, contenu, actif},
          });
      if (r.ok) return !version || r.donnees?.length ? {ok: true} : {ok: false, raison: 'change'};
      if (r.statut === 409) return {ok: false, raison: 'change'};
      const raison = REFUS_DE_LA_BASE[r.donnees?.message];
      return raison ? {ok: false, raison} : echec(r);
    },

    /* La tablette perd ses droits tout de suite. La base répond « ok » même sans ligne trouvée : on la vérifie. */
    async retirer(id) {
      const r = await client.rest(`appareils?id=eq.${encodeURIComponent(id)}&select=id`, {
        methode: 'PATCH',
        entetes: {Prefer: 'return=representation'},
        corps: {retire_le: new Date().toISOString()},
      });
      if (!r.ok) return echec(r);
      return r.donnees?.length === 1 ? {ok: true} : {ok: false, raison: 'serveur'};
    },
  };
}
