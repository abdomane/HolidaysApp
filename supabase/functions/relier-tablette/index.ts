// Fonction du serveur « relier-tablette ». Toute la logique, testée, est dans traiter.js.
import {createClient} from 'npm:@supabase/supabase-js@2';
import {originesPour, traiter} from './traiter.js';

// La clé secrète est fournie par Supabase à la fonction : elle n'est écrite nulle part dans le dépôt.
const cleSecrete = () =>
  JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ??
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, cleSecrete()!, {
    auth: {persistSession: false, autoRefreshToken: false},
  });

const origines = originesPour(Deno.env.get('SUPABASE_URL'));

Deno.serve(requete => traiter(requete, {admin, origines}));
