/* La page de l'administrateur, construite après l'application, dans son dossier admin/. À part : le service worker ne la
   connaît pas, et son code ne pèse rien sur les tablettes. */
import {defineConfig} from 'vite';
import {definitions} from './vite.config.js';

export default defineConfig({
  root: 'src/admin',
  base: './',
  define: definitions(),
  build: {outDir: '../../dist/admin', emptyOutDir: true, modulePreload: false},
});
