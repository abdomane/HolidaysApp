// Écrit dist/sw.js à partir de src/sw.js, avec la liste réelle des fichiers construits.
// Le nom du cache dépend de leur contenu : plus de numéro à changer à la main.
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {PAGES} from './pages-legales.mjs';
import {join, relative, resolve, sep} from 'node:path';

const lister = dossier =>
  readdirSync(dossier, {withFileTypes: true}).flatMap(e =>
    e.isDirectory() ? lister(join(dossier, e.name)) : [join(dossier, e.name)],
  );

function remplacer(source, motif, valeur) {
  if (!motif.test(source)) throw new Error(`src/sw.js : ${motif} introuvable`);
  return source.replace(motif, () => valeur);
}

export function ecrireServiceWorker(sortie, modele) {
  const tous = lister(sortie)
    .map(f => relative(sortie, f).split(sep).join('/'))
    .filter(f => !['sw.js', '404.html', '_headers', ...Object.keys(PAGES)].includes(f))
    .sort();
  /* img/ : les images à la demande, hors du noyau précaché. Les icônes de 512 px ne servent qu'à l'installation de
     l'application, qui se fait en ligne : elles restent servies, sans être gardées. */
  const fichiers = tous.filter(f => !f.startsWith('img/') && !/^icon-(maskable-)?512\./.test(f)),
    images = tous.filter(f => f.startsWith('img/'));
  let source = readFileSync(modele, 'utf8');
  const empreinte = createHash('sha256').update(source);
  for (const f of fichiers) empreinte.update(f).update(readFileSync(join(sortie, f)));
  /* Cloudflare ne sert pas _headers, donc le service worker ne le garde pas. Mais les pages gardées portent ces
     en-têtes : les changer doit remplir un cache neuf. */
  const entetes = join(sortie, '_headers');
  if (existsSync(entetes)) empreinte.update(readFileSync(entetes));
  const cache = `mes-vacances-${empreinte.digest('hex').slice(0, 10)}`;
  const liste = ['./', ...fichiers.map(f => `./${f}`)].map(f => `'${f}'`).join(', ');
  const listeImages = images.map(f => `"./${f}"`).join(', ');
  source = remplacer(source, /const CACHE = '[^']*';/, `const CACHE = '${cache}';`);
  source = remplacer(source, /const FILES = \[[^\]]*\];/, `const FILES = [${liste}];`);
  source = remplacer(source, /const IMAGES = \[[^\]]*\];/, `const IMAGES = [${listeImages}];`);
  writeFileSync(join(sortie, 'sw.js'), source);
}

export function serviceWorker() {
  let config;
  return {
    name: 'mes-vacances-service-worker',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    closeBundle() {
      ecrireServiceWorker(resolve(config.root, config.build.outDir), resolve(config.root, 'src/sw.js'));
    },
  };
}
