// Contre un code donné par un parent, créer le compte d'un autre parent et lui envoyer un lien par e-mail.
// Appelée sans session, c'est le code qui protège : sans code valable, aucun e-mail ne part. La réponse est la même
// que l'adresse soit connue ou non. La logique est ici pour être testée par tests/unit/accepter-invitation.spec.js.
import {empreinteDe, originesPour} from '../relier-tablette/traiter.js';

const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{16}$/;
const ADRESSE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// Où mène le lien de l'e-mail : fixé ici, jamais reçu de l'appelant.
export const retourPour = url =>
  originesPour(url).length > 1
    ? 'https://dev.holidaysapp-dev.pages.dev/'
    : 'https://abdomane.github.io/HolidaysApp/';

function lire(corps) {
  const code = String(corps?.code ?? '')
    .replace(/[\s-]/g, '')
    .toUpperCase();
  const email = String(corps?.email ?? '')
    .trim()
    .toLowerCase();
  return CODE.test(code) && email.length <= 254 && ADRESSE.test(email) ? {code, email} : null;
}

const ou = (resultat, etape) => {
  // le message du service peut contenir l'adresse : seul son code va dans le journal
  if (resultat.error) throw new Error(`${etape} : ${resultat.error.code ?? 'erreur'}`);
  return resultat.data;
};

async function inviter(client, email, retour) {
  const r = await client.auth.admin.inviteUserByEmail(email, {redirectTo: retour});
  return ou(r, 'invitation').user.id;
}

/* Vrai si le code a servi : un compte lui est rattaché. */
async function accueillir(client, {genre, id}, email, retour) {
  const connu = ou(await client.rpc('compte_de_l_adresse', {p_email: email}), 'adresse');
  if (connu && !connu.libre) {
    // déjà dans une famille : rien ne change, mais un premier e-mail perdu est renvoyé
    if (!connu.confirme) await inviter(client, email, retour);
    return false;
  }
  const compte = connu?.confirme ? connu.id : await inviter(client, email, retour);
  const r = await client.rpc('rattacher_invite', {p_genre: genre, p_id: id, p_compte: compte});
  // un compte créé à l'instant ne reste pas seul ; un compte qui existait avant n'est jamais supprimé
  if (r.error && !connu) await client.auth.admin.deleteUser(compte);
  ou(r, 'rattachement');
  return true;
}

export async function traiter(requete, {admin, origines, retour, journal = console.error}) {
  const entetes = {'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin'};
  const origine = requete.headers.get('origin');
  if (origines.includes(origine)) {
    entetes['Access-Control-Allow-Origin'] = origine;
    entetes['Access-Control-Allow-Headers'] = 'apikey, content-type, x-region';
    entetes['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  }
  const repondre = (statut, corps) => new Response(JSON.stringify(corps), {status: statut, headers: entetes});

  if (requete.method === 'OPTIONS') return new Response(null, {status: 204, headers: entetes});
  if (requete.method !== 'POST') return repondre(405, {erreur: 'methode'});
  const demande = lire(await requete.json().catch(() => null));
  if (!demande) return repondre(400, {erreur: 'demande'});

  try {
    const client = admin();
    const empreinte = await empreinteDe(demande.code);
    const invitation = ou(await client.rpc('reserver_invitation', {p_empreinte: empreinte}), 'code');
    if (!invitation) return repondre(403, {erreur: 'code'});
    let servi = false;
    try {
      servi = await accueillir(client, invitation, demande.email, retour);
    } finally {
      if (!servi) await client.rpc('rendre_invitation', {p_id: invitation.id});
    }
    return repondre(200, {envoye: true});
  } catch (e) {
    journal(e.message);
    return repondre(500, {erreur: 'serveur'});
  }
}
