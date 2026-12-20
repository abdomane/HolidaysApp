// Budget de taille : les fichiers mis en cache par le service worker, compressés en gzip.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const BUDGET_KO = 240;
const liste = readFileSync('dist/sw.js', 'utf8').match(/const FILES = \[([^\]]+)\]/);
if (!liste) throw new Error('Liste FILES introuvable dans sw.js');
const fichiers = [...liste[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);

let total = 0;
for (const f of fichiers) {
  const taille = gzipSync(readFileSync(`dist/${f}`), {level: 9}).length;
  total += taille;
  console.log(`${(taille / 1024).toFixed(1).padStart(7)} Ko  ${f}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(7)} Ko  TOTAL (budget ${BUDGET_KO} Ko)`);
if (total > BUDGET_KO * 1024) {
  console.error('Budget de taille dépassé.');
  process.exit(1);
}
