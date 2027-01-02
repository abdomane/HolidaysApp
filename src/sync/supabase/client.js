/* Connexion à Supabase sans bibliothèque : session, renouvellement, tables et fonctions du serveur.
   Rien ne s'exécute à l'import, et sans session enregistrée aucune demande aux tables ne part. */
import {safely} from '../../core/outils.js';

export const CLE_SESSION = 'mesVacances.supabase';
const DELAI = 15000;
const MARGE = 60000;
/* Les seuls refus qui veulent dire « cette session est morte ». Tout le reste (réseau, panne, limite) la garde :
   une tablette ne doit pas perdre sa liaison pour un incident passager. */
const SESSION_MORTE = [
  'refresh_token_not_found',
  'refresh_token_already_used',
  'session_not_found',
  'session_expired',
  'user_not_found',
  'user_banned',
];
const SANS_SESSION = {ok: false, statut: 401, donnees: null};

/* projet : {url, cle}. Les réponses sont {ok, statut, donnees} ; statut 0 : le serveur n'a pas été joint. */
export function connexion(projet, outils = {}) {
  const {
    demander = (url, options) => fetch(url, options),
    coffre = () => localStorage,
    maintenant = () => Date.now(),
  } = outils;
  let renouvellement = null;

  const lire = () =>
    safely(() => {
      const s = JSON.parse(coffre().getItem(CLE_SESSION));
      return s && s.url === projet.url && s.acces && s.suite ? s : null;
    }, null);
  const oublier = () => safely(() => coffre().removeItem(CLE_SESSION));
  /* l'échéance part de l'horloge de l'appareil : une tablette mal réglée ne fausse pas le calcul */
  const garder = d =>
    safely(() => {
      const s = {
        url: projet.url,
        acces: d.access_token,
        suite: d.refresh_token,
        fin: maintenant() + (Number(d.expires_in) || 0) * 1000,
      };
      coffre().setItem(CLE_SESSION, JSON.stringify(s));
      return true;
    }, false);

  async function envoyer(chemin, {methode = 'GET', corps, entetes, jeton} = {}) {
    const ctl = new AbortController();
    const minuteur = setTimeout(() => ctl.abort(), DELAI);
    try {
      const r = await demander(projet.url + chemin, {
        method: methode,
        cache: 'no-store',
        headers: {
          apikey: projet.cle,
          ...(jeton && {Authorization: `Bearer ${jeton}`}),
          ...(corps !== undefined && {'Content-Type': 'application/json'}),
          ...entetes,
        },
        body: corps === undefined ? undefined : JSON.stringify(corps),
        signal: ctl.signal,
      });
      const texte = await r.text();
      return {ok: r.ok, statut: r.status, donnees: safely(() => JSON.parse(texte), null)};
    } catch {
      return {ok: false, statut: 0, donnees: null};
    } finally {
      clearTimeout(minuteur);
    }
  }
  const jetons = (type, corps) => envoyer(`/auth/v1/token?grant_type=${type}`, {methode: 'POST', corps});
  /* « local » : les autres appareils du même compte restent connectés */
  const fermer = jeton => envoyer('/auth/v1/logout?scope=local', {methode: 'POST', jeton});

  async function renouvelerUneFois() {
    const s = lire();
    if (!s) return SANS_SESSION;
    const r = await jetons('refresh_token', {refresh_token: s.suite});
    /* entre-temps : déconnexion, ou renouvellement par une autre fenêtre. Ce qui est enregistré prime. */
    if (lire()?.suite !== s.suite) return r;
    if (r.ok && r.donnees?.access_token) garder(r.donnees);
    else if (SESSION_MORTE.includes(r.donnees?.error_code)) oublier();
    return r;
  }
  /* un seul renouvellement à la fois : le jeton de renouvellement ne sert qu'une fois */
  const renouveler = () => (renouvellement ||= renouvelerUneFois().finally(() => (renouvellement = null)));

  async function avecSession(chemin, options) {
    let s = lire();
    if (!s) return SANS_SESSION;
    if (s.fin - maintenant() < MARGE) {
      const r = await renouveler();
      s = lire();
      if (!s || (!r.ok && s.fin <= maintenant())) return r;
    }
    const reponse = await envoyer(chemin, {...options, jeton: s.acces});
    if (reponse.statut !== 401 || !(await renouveler()).ok) return reponse;
    s = lire();
    return s ? envoyer(chemin, {...options, jeton: s.acces}) : reponse;
  }

  /* Le mot de passe est vérifié par une vraie connexion, dont la session remplace la précédente (`avant`, à fermer). */
  async function reconnaitre(actuel) {
    const u = await avecSession('/auth/v1/user');
    if (!u.ok || !u.donnees?.email) return {...u, ok: false, etape: 'compte'};
    const r = await jetons('password', {email: u.donnees.email, password: actuel});
    if (!r.ok || !r.donnees?.access_token) return {...r, ok: false, etape: 'actuel'};
    const jeton = r.donnees.access_token;
    const avant = lire(); // vide : déconnecté entre-temps
    if (!avant || !garder(r.donnees)) {
      await fermer(jeton);
      return {...SANS_SESSION, etape: 'compte'};
    }
    return {ok: true, jeton, avant};
  }

  return {
    connecte: () => !!lire(),
    async connecter(email, motDePasse) {
      const r = await jetons('password', {email, password: motDePasse});
      if (!r.ok || !r.donnees?.access_token) return r;
      return {...r, ok: garder(r.donnees)};
    },
    async deconnecter() {
      const s = lire();
      oublier();
      if (s) await fermer(s.acces);
    },
    /* Avant un geste sans retour : est-ce bien le parent ? */
    async verifierMotDePasse(actuel) {
      const v = await reconnaitre(actuel);
      if (v.ok) await fermer(v.avant.acces);
      return v;
    },
    /* Le serveur ferme ensuite les autres appareils du compte. `etape` dit où ça s'arrête : compte, actuel ou nouveau. */
    async changerMotDePasse(actuel, nouveau) {
      const v = await reconnaitre(actuel);
      if (!v.ok) return v;
      const {jeton, avant} = v;
      const corps = {password: nouveau, current_password: actuel};
      const p = await envoyer('/auth/v1/user', {methode: 'PUT', corps, jeton});
      if (!p.ok) await fermer(avant.acces);
      return {...p, etape: 'nouveau'};
    },
    /* Le compte connecté : son adresse vient du serveur, elle n'est pas gardée sur l'appareil. */
    monCompte: () => avecSession('/auth/v1/user'),
    /* La page de l'administrateur : ses appareils, et la session rendue après un code vérifié. Le niveau « aal2 »
       (mot de passe et code) se lit dans le jeton pour choisir l'écran ; c'est la base qui le contrôle. */
    compte: (chemin, options) => avecSession(`/auth/v1/${chemin}`, options),
    remplacer: garder,
    renouveler,
    niveau: () =>
      safely(() => {
        const corps = lire().acces.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(corps)).aal;
      }, '') || 'aal1',
    /* Un lien direct, {type, jeton}, échangé contre sa session. Il ne sert qu'une fois : seulement après un geste. */
    ouvrirLien: ({type, jeton}) =>
      envoyer('/auth/v1/verify', {methode: 'POST', corps: {type, token_hash: jeton}}),
    /* La session d'un lien reçu par e-mail : {acces, suite}. Elle est enregistrée une fois le mot de passe choisi. */
    compteDuLien: ({acces}) => envoyer('/auth/v1/user', {jeton: acces}),
    fermerLien: ({acces}) => fermer(acces),
    async choisirMotDePasse({acces, suite}, nouveau) {
      const r = await envoyer('/auth/v1/user', {methode: 'PUT', corps: {password: nouveau}, jeton: acces});
      /* « same_password » : c'est déjà celui du compte, par exemple si la première réponse s'est perdue */
      const ok = r.ok || r.donnees?.error_code === 'same_password';
      /* échéance inconnue : la session est renouvelée dès la première demande */
      if (ok) garder({access_token: acces, refresh_token: suite, expires_in: 0});
      return {...r, ok};
    },
    /* Le lien « mot de passe oublié » : le serveur l'envoie à l'adresse, si elle a un compte. */
    recuperer: (email, retour) =>
      envoyer(`/auth/v1/recover?redirect_to=${encodeURIComponent(retour)}`, {
        methode: 'POST',
        corps: {email},
      }),
    /* une fonction ouverte à tous, sans session */
    publique: (nom, corps) => envoyer(`/rest/v1/rpc/${nom}`, {methode: 'POST', corps}),
    rest: (chemin, options) => avecSession(`/rest/v1/${chemin}`, options),
    fonction: (nom, corps) =>
      (lire() ? avecSession : envoyer)(`/functions/v1/${nom}`, {methode: 'POST', corps}),
  };
}
