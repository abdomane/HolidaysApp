// L'anonymisation ne change aucun calcul : les règles tournent dans la page, donc le test est ici et pas dans unit/.
import {anonymiser} from '../../scripts/anonymiser.mjs';
import {grandeFamille} from '../fixtures/jeux.js';
import {mesurer, ouvrirRegles} from '../support/regles.js';
import {expect, test} from '../support/test.js';

test('anonymisation : les étoiles et les journées restent les mêmes', async ({page}) => {
  await ouvrirRegles(page);
  const jeu = grandeFamille();
  delete jeu.fam;
  const chiffres = async d => (await mesurer(page, d)).enfants.map(e => [e.etoiles, e.jours]);
  expect(await chiffres(anonymiser(jeu))).toEqual(await chiffres(jeu));
});
