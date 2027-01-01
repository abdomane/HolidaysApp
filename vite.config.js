import {execSync} from 'node:child_process';
import {defineConfig} from 'vite';
import {fichierEntetes} from './scripts/entetes.mjs';
import {PAGES, page} from './scripts/pages-legales.mjs';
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

/* Une fonction : les tests construisent plusieurs versions à la suite. */
export const definitions = () => ({
  __VERSION__: JSON.stringify(version()),
  __PROJET__: JSON.stringify(projetSupabase()),
});

/* Seule la version publiée peut apparaître dans les moteurs de recherche. */
const nonIndexee = () => ({
  name: 'mes-vacances-non-indexee',
  transformIndexHtml: () =>
    projetSupabase() === 'production'
      ? []
      : [{tag: 'meta', attrs: {name: 'robots', content: 'noindex'}, injectTo: 'head'}],
});

/* Sans page 404, Cloudflare rend l'accueil (statut 200) pour un fichier absent : la page resterait sans style, et le
   service worker garderait cette fausse réponse. */
const pageAbsente = () => ({
  name: 'mes-vacances-page-absente',
  generateBundle() {
    const source =
      '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="robots" content="noindex">' +
      '<title>Page absente</title><p>Page absente. <a href="/">Ouvrir l’application</a></p>' +
      '<p lang="ar" dir="rtl">الصفحة غير موجودة. <a href="/">فتح التطبيق</a></p></html>';
    this.emitFile({type: 'asset', fileName: '404.html', source});
  },
});

/* Les en-têtes de sécurité, lus par Cloudflare Pages ; l'ancienne adresse (GitHub Pages) les ignore. */
const entetes = () => ({
  name: 'mes-vacances-entetes',
  generateBundle() {
    this.emitFile({type: 'asset', fileName: '_headers', source: fichierEntetes(projetSupabase())});
  },
});

const pagesLegales = () => ({
  name: 'mes-vacances-pages-legales',
  generateBundle() {
    for (const [fileName, contenu] of Object.entries(PAGES))
      this.emitFile({type: 'asset', fileName, source: page(contenu, projetSupabase() === 'production')});
  },
});

export default defineConfig({
  define: definitions(),
  // Chemins relatifs : la même construction sert zahrati.app et l’ancienne adresse, sous /HolidaysApp/.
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
  plugins: [nonIndexee(), pageAbsente(), pagesLegales(), entetes(), serviceWorker()],
});
