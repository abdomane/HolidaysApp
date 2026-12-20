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

export default defineConfig({
  define: {__VERSION__: JSON.stringify(version())},
  // Chemins relatifs : l’application est servie sous /HolidaysApp/ et les données suivent cette adresse.
  base: './',
  // Le CSS de la page est conservé tel quel : ni minification, ni réécriture pour d’anciens navigateurs.
  build: {cssMinify: false, cssTarget: 'esnext', modulePreload: false},
  plugins: [serviceWorker()],
});
