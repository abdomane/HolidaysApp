// Retrouver, dans nos sources, l'endroit d'une erreur montrée par la page admin/ (« Erreurs techniques ») :
//   node scripts/trouver-erreur.mjs 72d3508 12:3456          erreur de la production
//   node scripts/trouver-erreur.mjs 72d3508 12:3456 test     erreur de la version d'essai
// La version demandée est reconstruite à part, sur ce poste, avec sa carte des sources : aucune carte n'est publiée. Le
// résultat n'est exact que si vite est à la même version que le jour de la publication.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {SourceMap} from 'node:module';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const [version, endroit, projet = 'production'] = process.argv.slice(2);
const [, ligne, colonne] = /^(\d+):(\d+)$/.exec(endroit) || [];
if (!/^[0-9a-f]{7,40}$/.test(version) || !ligne || !['production', 'test'].includes(projet)) {
  console.error('Usage : node scripts/trouver-erreur.mjs <version> <ligne:colonne> [production|test]');
  process.exit(1);
}

// dans le dépôt, et ignoré par git : la copie y trouve node_modules
const dossier = resolve('.trouver-erreur');
const oublier = () => rmSync(dossier, {recursive: true, force: true});
oublier();
mkdirSync(dossier);
try {
  const archive = join(dossier, 'version.tar');
  writeFileSync(archive, execFileSync('git', ['archive', version], {maxBuffer: 2 ** 30}));
  execFileSync('tar', ['-xf', 'version.tar'], {cwd: dossier});
  const vite = fileURLToPath(new URL('bin/vite.js', import.meta.resolve('vite/package.json')));
  execFileSync(process.execPath, [vite, 'build', '--sourcemap', 'hidden'], {
    cwd: dossier,
    env: {...process.env, GITHUB_SHA: version, PROJET_SUPABASE: projet},
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const assets = join(dossier, 'dist/assets');
  const carte = readdirSync(assets).find(f => /^index-.*\.js\.map$/.test(f));
  const trouve = new SourceMap(JSON.parse(readFileSync(join(assets, carte), 'utf8'))).findEntry(
    ligne - 1,
    colonne - 1,
  );
  if (!trouve.originalSource) throw new Error(`rien à cet endroit dans ${carte.slice(0, -4)}`);
  const source = resolve(assets, trouve.originalSource);
  console.log(`${source.slice(dossier.length + 1).replaceAll('\\', '/')}:${trouve.originalLine + 1}`);
  console.log(readFileSync(source, 'utf8').split('\n')[trouve.originalLine].trim());
} finally {
  oublier();
}
