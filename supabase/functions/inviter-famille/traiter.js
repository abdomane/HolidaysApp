// La page de l'administrateur invite une famille : créer le compte du parent et sa famille vide, puis envoyer le lien.
// {email} : une nouvelle invitation. {renvoyer: id} : le lien, encore une fois. Le droit, le code vérifié et les limites
// sont contrôlés par la base, avec la session de l'appelant ; la clé secrète ne sert qu'après son accord.
// La logique est ici pour être testée par tests/unit/inviter-famille.spec.js.
import {ADRESSE} from '../accepter-invitation/traiter.js';

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/* Un refus, par ce que la base ou le service des comptes en dit : [statut, mot pour la page]. */
const REFUS = {
  'envoi en cours': [409, 'enCours'],
  'déjà invitée': [409, 'dejaInvitee'],
  'adresse connue': [409, 'connue'],
  'plus de place': [409, 'place'],
  "trop d'envois": [429, 'jour'],
  'invitation introuvable': [409, 'introuvable'],
  'déjà acceptée': [409, 'acceptee'],
  'trop de renvois': [409, 'renvois'],
  'trop tôt': [429, 'tot'],
  'adresse refusée': [400, 'adresse'],
  // le service des comptes
  email_exists: [409, 'connue'],
  email_address_invalid: [400, 'adresse'],
  validation_failed: [400, 'adresse'],
  over_email_send_rate_limit: [429, 'limite'],
};

class Refus extends Error {
  constructor(statut, erreur) {
    super(erreur);
    Object.assign(this, {statut, erreur});
  }
}
function ou(resultat, etape) {
  const {error, status} = resultat;
  if (!error) return resultat.data;
  if (status === 401) throw new Refus(401, 'session');
  if (error.code === '42501') throw new Refus(403, 'droit');
  if (error.code === 'PGRST202') throw new Refus(404, 'absente');
  const connu = REFUS[error.message] ?? REFUS[error.code];
  if (connu) throw new Refus(...connu);
  // le message du service peut contenir l'adresse : seul son code va dans le journal
  throw new Error(`${etape} : ${error.code ?? 'erreur'}`);
}

function lire(corps) {
  if (typeof corps?.renvoyer === 'string') return ID.test(corps.renvoyer) ? {id: corps.renvoyer} : null;
  const email = String(corps?.email ?? '')
    .trim()
    .toLowerCase();
  return email.length <= 254 && ADRESSE.test(email) ? {email} : null;
}

const envoyer = async (serveur, email, retour) =>
  ou(await serveur.auth.admin.inviteUserByEmail(email, {redirectTo: retour}), 'envoi').user.id;

async function inviter({appelant, serveur, email, retour}) {
  const id = ou(await appelant.rpc('preparer_famille_invitee', {p_email: email}), 'préparation');
  try {
    const compte = await envoyer(serveur, email, retour);
    ou(
      await serveur.rpc('rattacher_invite', {p_genre: 'nouvelle', p_id: id, p_compte: compte}),
      'rattachement',
    );
  } catch (e) {
    // Rien ne reste d'un envoi raté. Le compte n'est retiré que s'il n'a ni famille, ni adresse confirmée.
    const {data: reste} = await serveur.rpc('compte_de_l_adresse', {p_email: email});
    if (reste?.libre && !reste.confirme) await serveur.auth.admin.deleteUser(reste.id);
    await appelant.rpc('annuler_famille_invitee', {p_id: id});
    throw e;
  }
}
async function renvoyer({appelant, serveur, id, retour}) {
  const email = ou(await appelant.rpc('preparer_renvoi_famille', {p_id: id}), 'préparation');
  await envoyer(serveur, email, retour);
}

/* pour(session) : client avec les droits de l'appelant. admin() : client avec la clé secrète. */
export async function traiter(requete, {pour, admin, origines, retour, journal = console.error}) {
  const entetes = {'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin'};
  const origine = requete.headers.get('origin');
  if (origines.includes(origine)) {
    entetes['Access-Control-Allow-Origin'] = origine;
    entetes['Access-Control-Allow-Headers'] = 'authorization, apikey, content-type, x-region';
    entetes['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  }
  const repondre = (statut, corps) => new Response(JSON.stringify(corps), {status: statut, headers: entetes});

  if (requete.method === 'OPTIONS') return new Response(null, {status: 204, headers: entetes});
  if (requete.method !== 'POST') return repondre(405, {erreur: 'methode'});
  const session = requete.headers.get('authorization') ?? '';
  if (!/^Bearer \S+$/.test(session)) return repondre(401, {erreur: 'session'});
  const demande = lire(await requete.json().catch(() => null));
  if (!demande) return repondre(400, {erreur: 'adresse'});

  try {
    await (demande.id ? renvoyer : inviter)({appelant: pour(session), serveur: admin(), retour, ...demande});
    return repondre(200, {envoye: true});
  } catch (e) {
    if (e instanceof Refus) return repondre(e.statut, {erreur: e.erreur});
    journal(e.message);
    return repondre(500, {erreur: 'serveur'});
  }
}
