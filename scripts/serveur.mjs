// Petit serveur statique pour les tests et le développement local.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {lireEntetes, pourCePoste} from './entetes.mjs';

// Usage : node scripts/serveur.mjs [port] [dossier]. Sert l’application construite par défaut.
const racine = resolve(import.meta.dirname, '..', process.argv[3] ?? 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

createServer(async (requete, reponse) => {
  try {
    const chemin = decodeURIComponent(new URL(requete.url, 'http://local').pathname);
    const fichier = resolve(racine, '.' + (chemin === '/' ? '/index.html' : chemin));
    if (!fichier.startsWith(racine + sep)) throw new Error('hors du projet');
    const contenu = await readFile(fichier);
    /* Les mêmes en-têtes que la version publiée, relus à chaque fois : une nouvelle construction les change. */
    reponse.writeHead(200, {
      'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
      ...pourCePoste(lireEntetes(racine)),
    });
    reponse.end(contenu);
  } catch {
    reponse.writeHead(404);
    reponse.end();
  }
}).listen(Number(process.argv[2] ?? 8765), '127.0.0.1');
