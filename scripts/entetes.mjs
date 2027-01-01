// La politique de sécurité du contenu (CSP) et l'interdiction d'affichage dans un autre site. Une seule source : la
// construction écrit dist/_headers (Cloudflare Pages), que serveur.mjs et les tests relisent.
// Ajouter un domaine, revenir en arrière : docs/SECURITE-DU-NAVIGATEUR.md.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {PROJETS} from '../src/sync/supabase/projets.js';

const TRADUCTION = 'https://api.mymemory.translated.net';

/* base : la seule base Supabase que cette construction peut joindre. */
const politique = base =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'", // les attributs style des gabarits et le <style> des pages légales
    "img-src 'self' data:", // data: pour les photos de décor
    "font-src 'self' data:", // les polices de fonts.css sont dans la feuille de style
    `connect-src 'self' ${base} ${TRADUCTION}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

export const fichierEntetes = projet =>
  [
    '# Écrit à la construction par scripts/entetes.mjs : ne pas modifier ici.',
    '/*',
    `  Content-Security-Policy: ${politique(PROJETS[projet].url)}`,
    '  X-Frame-Options: DENY',
    '',
  ].join('\n');

/* Les en-têtes d'un dossier construit. Ce projet n'écrit qu'un bloc, pour toutes les adresses. */
export function lireEntetes(dossier) {
  const fichier = join(dossier, '_headers');
  if (!existsSync(fichier)) return {};
  const lignes = readFileSync(fichier, 'utf8').matchAll(/^ {2}([\w-]+): (.+)$/gm);
  return Object.fromEntries([...lignes].map(([, nom, valeur]) => [nom, valeur]));
}

/* La version de main, servie sur ce poste, parle au projet de test (projetPour, dans projets.js) : la politique
   doit suivre, le reste ne change pas. */
export const pourCePoste = entetes =>
  Object.fromEntries(
    Object.entries(entetes).map(([nom, v]) => [nom, v.replaceAll(PROJETS.production.url, PROJETS.test.url)]),
  );
