// Prépare des illustrations : coupe les marges transparentes, les met au carré, les réduit et les écrit en WebP.
//
//   node scripts/images.mjs <image ou dossier> [--noyau | --demande] [--taille 288] [--qualite 80] [--max-ko 30]
//
// --demande (par défaut) : src/assets/a-la-demande/, chargées au premier usage et gardées dans un cache à part ;
// --noyau : src/assets/illustrations/, précachées avec l'application (à réserver à ce qui doit être beau dès le
// premier lancement). Une image qui dépasse --max-ko, même à qualité plus basse, est refusée : on la réduit avant.
// Les originaux (souvent 2000 px) ne vont pas dans le dépôt : gardez-les ailleurs.
import {mkdirSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';

const DOSSIERS = {noyau: 'src/assets/illustrations', demande: 'src/assets/a-la-demande'};
const FORMATS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

/* Nom de fichier propre : minuscules, sans accents, tirets. */
export const nomPropre = fichier =>
  basename(fichier, extname(fichier))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'image';

/* Une image : renvoie {octets, taille, qualite, donnees}. Lève une erreur si elle reste trop lourde. */
export async function optimiser(entree, {taille = 288, qualite = 80, maxKo = 30} = {}) {
  const coupee = await sharp(entree).ensureAlpha().trim({threshold: 10}).toBuffer();
  for (let q = qualite; q >= 55; q -= 5) {
    const donnees = await sharp(coupee)
      .resize(taille, taille, {fit: 'contain', background: {r: 0, g: 0, b: 0, alpha: 0}})
      .webp({quality: q, alphaQuality: 90, effort: 6})
      .toBuffer();
    if (donnees.length <= maxKo * 1024) return {octets: donnees.length, taille, qualite: q, donnees};
  }
  throw new Error(`plus lourde que ${maxKo} Ko même à qualité 55 : réduisez --taille ou simplifiez l'image`);
}

function lister(source) {
  if (!statSync(source).isDirectory()) return [source];
  return readdirSync(source)
    .filter(f => FORMATS.has(extname(f).toLowerCase()))
    .sort()
    .map(f => join(source, f));
}

async function principal(args) {
  const options = {vers: 'demande', taille: 288, qualite: 80, maxKo: 30};
  const sources = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--noyau') options.vers = 'noyau';
    else if (a === '--demande') options.vers = 'demande';
    else if (a === '--taille') options.taille = Number(args[++i]);
    else if (a === '--qualite') options.qualite = Number(args[++i]);
    else if (a === '--max-ko') options.maxKo = Number(args[++i]);
    else sources.push(a);
  }
  if (!sources.length) {
    console.error(
      'Usage : node scripts/images.mjs <image ou dossier> [--noyau | --demande] [--taille 288] [--qualite 80] [--max-ko 30]',
    );
    process.exit(2);
  }
  const sortie = resolve(DOSSIERS[options.vers]);
  mkdirSync(sortie, {recursive: true});
  let total = 0,
    erreurs = 0;
  for (const fichier of sources.flatMap(lister)) {
    const nom = `${nomPropre(fichier)}.webp`;
    try {
      const r = await optimiser(fichier, options);
      writeFileSync(join(sortie, nom), r.donnees);
      total += r.octets;
      console.log(
        `${(r.octets / 1024).toFixed(1).padStart(6)} Ko  q${r.qualite}  ${r.taille} px  ${options.vers}/${nom}`,
      );
    } catch (e) {
      erreurs++;
      console.error(`  REFUSÉE  ${basename(fichier)} : ${e.message}`);
    }
  }
  console.log(`${(total / 1024).toFixed(1).padStart(6)} Ko  au total, écrit dans ${DOSSIERS[options.vers]}/`);
  if (erreurs) process.exit(1);
}

/* Lancé en ligne de commande (et non importé par un test). */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await principal(process.argv.slice(2));
