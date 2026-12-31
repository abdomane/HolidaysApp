// Le rythme des échanges avec le serveur : un quart d'heure, un peu plus au hasard, et des essais espacés.
import {expect, test} from '@playwright/test';
import {ECART, RYTHME, aRefaire, etale, reprise} from '../../src/sync/rythme.js';

test('un quart d’heure, et jusqu’à un dixième de plus, jamais moins', () => {
  expect(RYTHME).toBe(15 * 60000);
  expect(etale(RYTHME, () => 0)).toBe(RYTHME);
  expect(etale(RYTHME, () => 0.999999)).toBe(16.5 * 60000);
  const tirages = new Set(Array.from({length: 50}, () => etale(RYTHME)));
  expect(tirages.size).toBeGreaterThan(1); // les tablettes ne reviennent pas toutes ensemble
});

test('après des échecs : 1, 2, 4, 8 minutes, puis le rythme régulier', () => {
  expect([1, 2, 3, 4, 5, 20].map(n => reprise(n, () => 0) / 60000)).toEqual([1, 2, 4, 8, 15, 15]);
});

test('au retour : tout de suite, sauf à moins d’une minute du dernier échange réussi', () => {
  const calme = {essai: 1000, attente: false, echecs: 0};
  expect(aRefaire(calme, 1000 + ECART - 1, false)).toBe(false);
  expect(aRefaire(calme, 1000 + ECART, false)).toBe(true);
  expect(aRefaire(calme, 500, false)).toBe(true); // l'horloge a reculé : on n'attend pas qu'elle rattrape
  expect(aRefaire({...calme, attente: true}, 1001, false)).toBe(true);
  expect(aRefaire({...calme, echecs: 1}, 1001, false)).toBe(false);
  expect(aRefaire({...calme, echecs: 1}, 1001, true)).toBe(true);
});
