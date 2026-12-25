// Coefficient des malus : 0 (par défaut), 0,5 ou 1. Étoiles retirées = arrondi inférieur de la somme × coefficient.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';

const GID = 'GIDTEST000k1';
// 3, plus 5 rattrapé (2) : 5 étoiles de malus
const MALUS = {mal0000001: malus('mal0000001', 3), mal0000002: malus('mal0000002', 5, 1)};
const uneJournee = () => enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}}); // 7 étoiles
const donnees = plus => famille([uneJournee()], {fam: {malus: {[GID]: MALUS}}, ...plus});

test('étoiles retirées : la somme actuelle × le coefficient, arrondie vers le bas', async () => {
  const M = await import('../../src/core/malus.js');
  const tous = {[GID]: MALUS};
  expect([0, 0.5, 1].map(c => M.malusRetire(tous, GID, c))).toEqual([0, 2, 5]);
  expect(M.malusRetire({}, GID, 1)).toBe(0);
});

test('coefficient absent, inconnu ou abîmé : 0 ; les malus restent', async () => {
  const {freshStore, normStore} = await import('../../src/state/schema.js');
  expect(freshStore().mco).toEqual({c: 0, u: 0});
  expect(normStore(donnees()).mco).toEqual({c: 0, u: 0});
  for (const abime of [{c: 2}, {c: '1'}, 'x', null]) expect(normStore(donnees({mco: abime})).mco.c).toBe(0);
  const lu = normStore(donnees({mco: {c: 0.5, u: 7}}));
  expect(lu.mco).toEqual({c: 0.5, u: 7});
  expect(Object.keys(lu.fam.malus[GID])).toEqual(Object.keys(MALUS));
});

test('la copie porte le coefficient ; une copie d’avant comptait les malus en entier', async () => {
  const {normStore} = await import('../../src/state/schema.js');
  const {copieEnfant} = await import('../../src/core/copie.js');
  const {lireCopie} = await import('../../src/sync/supabase/compte-parent.js');
  const {resume} = await import('../../src/core/suivi-parent.js');
  const store = normStore(donnees({mco: {c: 0.5, u: 7}}));
  const copie = {...copieEnfant(store.kids[0], store), maj_le: '2026-12-24T10:30:00+00:00'};
  expect(copie.contenu.coefMalus).toBe(0.5);
  const recu = lireCopie(copie);
  expect(recu.coef).toBe(0.5);
  expect(resume(recu.kid, recu.malus, jour(24), recu.coef).etoiles).toMatchObject({mal: 2, avail: 5});
  const avant = {...copie.contenu};
  delete avant.coefMalus;
  expect(lireCopie({...copie, contenu: avant}).coef).toBe(null);
  expect(resume(recu.kid, recu.malus, jour(24), null).etoiles).toMatchObject({mal: 5, avail: 2});
});
