// Vérifie que chaque appel L(français, arabe) a bien ses deux textes.
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import * as espree from 'espree';

const ARABE = /[\u0600-\u06FF]/;
// Le nom d'une langue reste écrit dans sa propre langue (réglage « Langue de l'application »).
const NON_TRADUITS = new Set(['Français']);
const fichiers = readdirSync('src', {recursive: true})
  .filter(f => f.endsWith('.js'))
  .map(f => join('src', f));

const litteral = noeud => {
  if (noeud.type === 'Literal' && typeof noeud.value === 'string') return noeud.value;
  if (noeud.type === 'TemplateLiteral') return noeud.quasis.map(q => q.value.cooked).join('');
  return null;
};

let total = 0;
const erreurs = [];
let fichier;
function parcourir(noeud) {
  if (Array.isArray(noeud)) return noeud.forEach(parcourir);
  if (!noeud || typeof noeud.type !== 'string') return;
  if (noeud.type === 'CallExpression' && noeud.callee.name === 'L') {
    total++;
    const ligne = `${fichier}:${noeud.loc.start.line}`;
    if (noeud.arguments.length !== 2) erreurs.push(`${ligne} : ${noeud.arguments.length} argument(s)`);
    else {
      const [fr, ar] = noeud.arguments.map(litteral);
      if (fr === '' || ar === '') erreurs.push(`${ligne} : texte vide`);
      // Un texte arabe littéral et long sans aucune lettre arabe trahit une traduction oubliée.
      if (ar !== null && !NON_TRADUITS.has(ar) && /[a-zA-Z]{4,}/.test(ar) && !ARABE.test(ar))
        erreurs.push(`${ligne} : second texte sans arabe (${ar.slice(0, 40)})`);
    }
  }
  Object.values(noeud).forEach(parcourir);
}
for (fichier of fichiers) {
  const source = readFileSync(fichier, 'utf8');
  parcourir(espree.parse(source, {ecmaVersion: 'latest', sourceType: 'module', loc: true}));
}

console.log(`${total} appels L() contrôlés, ${erreurs.length} anomalie(s).`);
if (erreurs.length || total < 500) {
  erreurs.forEach(e => console.error('  ' + e));
  process.exit(1);
}
