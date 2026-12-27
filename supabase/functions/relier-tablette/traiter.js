// Relier la tablette d'un enfant : contre un code donné par un parent, créer son compte technique.
// Appelée sans session, c'est le code à usage unique qui protège. La logique est ici, sans rien de propre au
// serveur, pour être testée par tests/unit/relier.spec.js ; index.ts ne fait que la brancher.
// La seconde est l'ancienne adresse : à retirer quand toutes les tablettes auront déménagé.
const ORIGINES = ['https://zahrati.app', 'https://abdomane.github.io'];
// Version d'essai (branche dev) : autorisée par le projet de test seulement, reconnu à son adresse.
export const ORIGINE_ESSAI = 'https://dev.holidaysapp-dev.pages.dev';
const URL_TEST = 'https://blsocgfhkxlgkjtrpirz.supabase.co';
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{12}$/;
const GID = /^[A-Za-z0-9]{4,40}$/;

export const originesPour = url => (url === URL_TEST ? [...ORIGINES, ORIGINE_ESSAI] : ORIGINES);

export const empreinteDe = async texte => {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(octets), o => o.toString(16).padStart(2, '0')).join('');
};

// Renvoie {code, enfants, nom} nettoyés, ou null si la demande est mal formée.
function lire(corps) {
  const code = String(corps?.code ?? '')
    .replace(/[\s-]/g, '')
    .toUpperCase();
  const enfants = corps?.enfants;
  const nom = String(corps?.nom ?? '').trim();
  const bons =
    Array.isArray(enfants) &&
    enfants.length >= 1 &&
    enfants.length <= 8 &&
    new Set(enfants).size === enfants.length &&
    enfants.every(g => typeof g === 'string' && GID.test(g));
  return CODE.test(code) && bons && nom.length <= 40 ? {code, enfants, nom: nom || null} : null;
}

const ou = (resultat, etape) => {
  if (resultat.error) throw new Error(`${etape} : ${resultat.error.message}`);
  return resultat.data;
};

// admin() : client Supabase avec la clé secrète. journal : les détails d'une panne restent sur le serveur.
export async function traiter(requete, {admin, origines = ORIGINES, journal = console.error}) {
  const entetes = {'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin'};
  const origine = requete.headers.get('origin');
  if (origines.includes(origine)) {
    entetes['Access-Control-Allow-Origin'] = origine;
    entetes['Access-Control-Allow-Headers'] = 'apikey, content-type';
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
    const famille = ou(await client.rpc('consommer_invitation', {p_empreinte: empreinte}), 'code');
    if (!famille) return repondre(403, {erreur: 'code'});

    // compte technique : aucune adresse réelle, aucun nom d'enfant
    const email = `tablette-${crypto.randomUUID()}@tablettes.invalid`;
    const motDePasse = crypto.randomUUID() + crypto.randomUUID();
    const compte = ou(
      await client.auth.admin.createUser({email, password: motDePasse, email_confirm: true}),
      'compte',
    ).user.id;

    const rattachement = await client.rpc('relier_appareil', {
      p_empreinte: empreinte,
      p_compte: compte,
      p_nom: demande.nom,
      p_enfants: demande.enfants,
    });
    // le compte ne doit pas rester seul
    if (rattachement.error) await client.auth.admin.deleteUser(compte);
    const appareil = ou(rattachement, 'rattachement');

    return repondre(200, {email, motDePasse, famille, appareil});
  } catch (e) {
    journal(e.message);
    return repondre(500, {erreur: 'serveur'});
  }
}
