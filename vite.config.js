import {defineConfig} from 'vite';
import {serviceWorker} from './scripts/service-worker.mjs';

export default defineConfig({
  // Chemins relatifs : l’application est servie sous /HolidaysApp/ et les données suivent cette adresse.
  base: './',
  // Le CSS de la page est conservé tel quel : ni minification, ni réécriture pour d’anciens navigateurs.
  build: {cssMinify: false, cssTarget: 'esnext', modulePreload: false},
  plugins: [serviceWorker()],
});
