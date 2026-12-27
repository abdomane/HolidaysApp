// Fonction du serveur « accepter-invitation ». Toute la logique, testée, est dans traiter.js.
import {createClient} from 'npm:@supabase/supabase-js@2';
import {originesPour} from '../relier-tablette/traiter.js';
import {retourPour, traiter} from './traiter.js';

// La clé secrète est fournie par Supabase à la fonction : elle n'est écrite nulle part dans le dépôt.
const cleSecrete = () =>
  JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ??
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, cleSecrete()!, {
    auth: {persistSession: false, autoRefreshToken: false},
  });

const url = Deno.env.get('SUPABASE_URL');
const origines = originesPour(url);
const retour = retourPour(url);

Deno.serve(requete => traiter(requete, {admin, origines, retour}));
