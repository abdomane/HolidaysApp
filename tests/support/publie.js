// Un site publié, simulé : les fichiers construits, avec les en-têtes que Cloudflare enverrait (dist*/_headers).
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {lireEntetes} from '../../scripts/entetes.mjs';

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json',
  png: 'image/png',
  webp: 'image/webp',
};

/* La réponse à donner à route.fulfill. dossier : 'dist-test' (main) ou 'dist-essai' (dev). */
export async function fichierPublie(dossier, adresse) {
  const racine = new URL(`../../${dossier}/`, import.meta.url);
  const chemin = new URL(adresse, 'http://local').pathname;
  const nom = chemin.endsWith('/') ? `${chemin}index.html`.slice(1) : chemin.slice(1);
  return {
    body: await readFile(new URL(nom, racine)),
    contentType: TYPES[nom.split('.').at(-1)] ?? 'application/octet-stream',
    headers: lireEntetes(fileURLToPath(racine)),
  };
}
