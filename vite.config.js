import {execSync} from 'node:child_process';
import {defineConfig} from 'vite';
import {serviceWorker} from './scripts/service-worker.mjs';

/* Identifiant de la version affichée dans l'espace parent : le commit publié. */
function version() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', {stdio: ['ignore', 'pipe', 'ignore']})
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

/* Projet Supabase visé : le projet de test, sauf quand deploy.yml publie main. Un nom, jamais une clé. */
function projetSupabase() {
  const nom = process.env.PROJET_SUPABASE || 'test';
  if (!['test', 'production'].includes(nom)) throw new Error(`PROJET_SUPABASE inconnu : ${nom}`);
  return nom;
}

/* Seule la version publiée peut apparaître dans les moteurs de recherche. */
const nonIndexee = () => ({
  name: 'mes-vacances-non-indexee',
  transformIndexHtml: () =>
    projetSupabase() === 'production'
      ? []
      : [{tag: 'meta', attrs: {name: 'robots', content: 'noindex'}, injectTo: 'head'}],
});

export default defineConfig({
  define: {__VERSION__: JSON.stringify(version()), __PROJET__: JSON.stringify(projetSupabase())},
  // Chemins relatifs : l’application est servie sous /HolidaysApp/ et les données suivent cette adresse.
  base: './',
  // Le CSS de la page est conservé tel quel : ni minification, ni réécriture pour d’anciens navigateurs.
  build: {
    cssMinify: false,
    cssTarget: 'esnext',
    modulePreload: false,
    rollupOptions: {
      output: {
        /* les images du dossier a-la-demande vont dans img/ : le service worker ne les précache pas */
        assetFileNames: info =>
          [...(info.originalFileNames || []), ...(info.names || [])].some(n =>
            String(n).includes('a-la-demande'),
          )
            ? 'img/[name]-[hash][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
  plugins: [nonIndexee(), serviceWorker()],
});
