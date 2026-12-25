// Budgets de taille.
//  - le noyau : les fichiers que le service worker télécharge à l'installation, compressés en gzip ;
//  - les images à la demande (dossier img/) : chargées à la première vue, gardées dans un cache à part ;
//  - chaque image WebP : pas plus de MAX_IMAGE_KO.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

const BUDGET_NOYAU_KO = 360; // 340 avant les plans réglés depuis le téléphone (D6, conception-plans-telephone.md)
const BUDGET_IMAGES_KO = 1500;
const MAX_IMAGE_KO = 30;

const lister = dossier =>
  readdirSync(dossier, {withFileTypes: true}).flatMap(e =>
    e.isDirectory() ? lister(join(dossier, e.name)) : [join(dossier, e.name)],
  );

const liste = readFileSync('dist/sw.js', 'utf8').match(/const FILES = \[([^\]]+)\]/);
if (!liste) throw new Error('Liste FILES introuvable dans sw.js');
const fichiers = [...liste[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);

let echec = false;
let noyau = 0;
for (const f of fichiers) {
  const taille = gzipSync(readFileSync(`dist/${f}`), {level: 9}).length;
  noyau += taille;
  console.log(`${(taille / 1024).toFixed(1).padStart(7)} Ko  ${f}`);
}
console.log(`${(noyau / 1024).toFixed(1).padStart(7)} Ko  NOYAU (budget ${BUDGET_NOYAU_KO} Ko)`);
if (noyau > BUDGET_NOYAU_KO * 1024) {
  console.error('Budget du noyau dépassé.');
  echec = true;
}

let images = 0;
for (const f of lister('dist/img').filter(f => f.endsWith('.webp'))) {
  const octets = statSync(f).size;
  images += octets;
  console.log(
    `${(octets / 1024).toFixed(1).padStart(7)} Ko  ${f.replace(/\\/g, '/').replace('dist/', '')} (à la demande)`,
  );
}
console.log(
  `${(images / 1024).toFixed(1).padStart(7)} Ko  IMAGES À LA DEMANDE (budget ${BUDGET_IMAGES_KO} Ko)`,
);
if (images > BUDGET_IMAGES_KO * 1024) {
  console.error('Budget des images à la demande dépassé.');
  echec = true;
}

for (const f of lister('dist').filter(f => f.endsWith('.webp'))) {
  if (statSync(f).size > MAX_IMAGE_KO * 1024) {
    console.error(`Image trop lourde (> ${MAX_IMAGE_KO} Ko) : ${f.replace(/\\/g, '/')}`);
    echec = true;
  }
}
if (echec) process.exit(1);
