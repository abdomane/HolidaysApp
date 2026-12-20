import {expect, test} from '@playwright/test';
import {anonymiser} from '../../scripts/anonymiser.mjs';
import {enCours, grandeFamille} from '../fixtures/jeux.js';
import {mesurer, ouvrirRegles} from '../support/regles.js';

test('anonymisation : ni texte libre, ni code parent, ni famille', () => {
  const jeu = enCours();
  jeu.sync = {url: 'https://secret.firebasedatabase.app', fam: 'CleSecrete0000000000', last: 1};
  const k = jeu.kids[0];
  k.s.name = 'PrenomSecret';
  k.s.cust.csport.t = 'TacheSecrete';
  k.d['2026-12-19'].l[0].t = 'HistoireSecrete';
  k.d['2026-12-19'].a.n = 'NoteSecrete';
  k.champInconnu = 'AutreSecret';
  const texte = JSON.stringify(anonymiser(jeu));
  expect(texte).not.toMatch(/Secret|"pin"|"sync"|"fam"|GIDTEST/);
  expect(texte).toContain('"name":"Enfant 1"');
});

test('anonymisation : les étoiles et les journées restent les mêmes', async ({page}) => {
  await ouvrirRegles(page);
  const jeu = grandeFamille();
  delete jeu.fam;
  const chiffres = async d => (await mesurer(page, d)).enfants.map(e => [e.etoiles, e.jours]);
  expect(await chiffres(anonymiser(jeu))).toEqual(await chiffres(jeu));
});
