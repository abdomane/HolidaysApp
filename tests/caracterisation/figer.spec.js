// Tests de caractérisation : le comportement actuel des règles, figé à l'identique.
// Après un changement de règle VOULU : MAJ_ATTENDUS=1 npx playwright test tests/caracterisation
import {readFileSync, writeFileSync} from 'node:fs';
import {JEUX} from '../fixtures/jeux.js';
import {mesurer, ouvrirRegles} from '../support/regles.js';
import {expect, test} from '../support/test.js';

for (const [nom, jeu] of Object.entries(JEUX)) {
  test(`résultats figés : ${nom}`, async ({page}) => {
    await ouvrirRegles(page);
    const obtenu = await mesurer(page, jeu());
    const fichier = new URL(`./attendus/${nom}.json`, import.meta.url);
    if (process.env.MAJ_ATTENDUS) writeFileSync(fichier, JSON.stringify(obtenu, null, 1) + '\n');
    expect(obtenu).toEqual(JSON.parse(readFileSync(fichier, 'utf8')));
  });
}
