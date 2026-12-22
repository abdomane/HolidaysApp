// Hook PostToolUse (Edit, Write) : formate le fichier modifié avec Prettier du projet.
// Ne bloque jamais : en cas de souci, il se tait (la CI lance de toute façon `format:check`).
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';

const EXTENSIONS = new Set(['.js', '.mjs', '.css', '.json', '.md', '.html', '.yml', '.yaml']);

let entree = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', morceau => (entree += morceau));
process.stdin.on('end', () => {
  let fichier = '';
  try {
    fichier = JSON.parse(entree).tool_input?.file_path ?? '';
  } catch {
    process.exit(0);
  }
  const racine = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const prettier = path.join(racine, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
  if (!fichier || !EXTENSIONS.has(path.extname(fichier)) || !existsSync(fichier) || !existsSync(prettier)) {
    process.exit(0);
  }
  if (path.relative(racine, fichier).startsWith('..')) process.exit(0);
  spawnSync(process.execPath, [prettier, '--write', '--log-level', 'silent', fichier], {cwd: racine});
  process.exit(0);
});
