// Rend une sauvegarde partageable. Usage : node scripts/anonymiser.mjs entree.json sortie.json
// Principe : un texte n'est conservé que s'il est reconnu comme un code ou une date.
import {randomBytes} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CODE = /^[A-Za-z0-9:_-]{1,40}$/;
const CLES_DE_CODES = new Set(['id', 'rid', 'cur', 'lang', 'g', 'theme', 'start', 'end', 'ic', 'col']);
const LISTES_DE_CODES = new Set(['tk', 'tasks', 'types', 'seen', 'k', 'p']);
const RETIRES = new Set(['pin', 'sync', 'fam']);

function nettoyer(valeur, cle, parent) {
  if (Array.isArray(valeur)) return valeur.map(v => nettoyer(v, cle, parent));
  if (valeur && typeof valeur === 'object')
    return Object.fromEntries(
      Object.entries(valeur)
        .filter(([k]) => !RETIRES.has(k))
        .map(([k, v]) => [k, nettoyer(v, k, cle)]),
    );
  if (typeof valeur !== 'string' || valeur === '') return valeur;
  const estUnCode = CLES_DE_CODES.has(cle) || LISTES_DE_CODES.has(cle) || parent === 'types';
  return DATE.test(valeur) || (estUnCode && CODE.test(valeur)) ? valeur : 'Texte';
}

export function anonymiser(sauvegarde) {
  const propre = nettoyer(sauvegarde);
  (propre.kids ?? []).forEach((enfant, i) => {
    enfant.gid = randomBytes(6).toString('hex');
    if (enfant.s) enfant.s.name = `Enfant ${i + 1}`;
  });
  return propre;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [entree, sortie] = process.argv.slice(2);
  if (!entree || !sortie) {
    console.error('Usage : node scripts/anonymiser.mjs entree.json sortie.json');
    process.exit(1);
  }
  const resultat = anonymiser(JSON.parse(readFileSync(entree, 'utf8')));
  // Le drapeau « wx » refuse d'écraser un fichier existant.
  writeFileSync(sortie, JSON.stringify(resultat, null, 2) + '\n', {flag: 'wx'});
  console.log(`Écrit : ${sortie}. Relis-le avant de le partager.`);
}
