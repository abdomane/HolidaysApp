// Fonction du serveur « inviter-famille ». Toute la logique, testée, est dans traiter.js.
import {createClient} from 'npm:@supabase/supabase-js@2';
import {originesPour} from '../relier-tablette/traiter.js';
import {retourPour} from '../accepter-invitation/traiter.js';
import {traiter} from './traiter.js';

// Les clés sont fournies par Supabase à la fonction : elles ne sont écrites nulle part dans le dépôt.
const cle = (liste: string, ancienne: string) =>
  JSON.parse(Deno.env.get(liste) ?? '{}').default ?? Deno.env.get(ancienne);

const url = Deno.env.get('SUPABASE_URL')!;
const auth = {persistSession: false, autoRefreshToken: false};

const admin = () => createClient(url, cle('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY')!, {auth});

// Les droits de l'appelant, rien de plus : la clé publique et sa propre session.
const pour = (session: string) =>
  createClient(url, cle('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY')!, {
    auth,
    global: {headers: {Authorization: session}},
  });

const origines = originesPour(url);
const retour = retourPour(url);

Deno.serve(requete => traiter(requete, {pour, admin, origines, retour}));
