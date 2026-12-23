// La réponse d'un parent, donnée sur son téléphone, appliquée par la tablette. Valeurs calculées à la main.
import {expect, test} from '@playwright/test';
import {appliquer} from '../../src/core/reponses.js';
import {possedees} from '../../src/core/pieces.js';
import {enfant, jour} from '../fixtures/jeux.js';

const cochee = {id: 'habit1', t: 'Faire mon lit', k: 'lit', c: 2, note: '', at: 1, h: 'ha1', jr: jour(24)};
const action = {id: 'action1', t: 'Aider', k: '', c: 3, note: '', at: 1};
const avec = () => {
  const k = enfant('k1', 'Enfant A');
  k.ba = {list: [], req: [{...cochee}, {...action}], got: [], conv: [], creq: []};
  return k;
};
const reponse = (decision, plus) => ({id: 'd1', type: 'habitude', decision, cible_id: 'habit1', ...plus});

test('accepter donne les pièces prévues pour l’habitude, une seule fois', () => {
  const k = avec();
  expect(appliquer(k, reponse('accepter'), 9)).toEqual({statut: 'appliquee', pieces: 2, change: true});
  expect(possedees(k)).toBe(2);
  expect(k.ba.got).toMatchObject([{id: 'habit1', n: 2, at: 9, h: 'ha1', jr: jour(24)}]);
  // la réponse au serveur s'est perdue : la même demande revient
  expect(appliquer(k, reponse('accepter'), 10)).toEqual({statut: 'appliquee', pieces: 0, change: false});
  expect(possedees(k)).toBe(2);
});

test('refuser enlève la coche, sans pièce', () => {
  const k = avec();
  expect(appliquer(k, reponse('refuser'), 9)).toEqual({statut: 'appliquee', pieces: 0, change: true});
  expect(k.ba.req.map(q => q.id)).toEqual(['action1']);
  expect(k.ba.got).toEqual([]);
  expect(appliquer(k, reponse('refuser'), 10).statut).toBe('appliquee');
});

test('trop tard : décochée par l’enfant, ou validée sur la tablette avant le refus', () => {
  const k = avec();
  k.ba.req = [];
  expect(appliquer(k, reponse('accepter'), 9)).toEqual({statut: 'impossible', pieces: 0, change: false});
  expect(possedees(k)).toBe(0);
  k.ba.got = [{id: 'habit1', t: 'Faire mon lit', k: 'lit', n: 2, at: 5, h: 'ha1', jr: jour(24)}];
  expect(appliquer(k, reponse('refuser'), 9).statut).toBe('impossible');
  expect(possedees(k)).toBe(2);
});

const pourAction = (decision, pieces) => reponse(decision, {type: 'action', cible_id: 'action1', pieces});

test('une bonne action acceptée donne les pièces choisies par le parent, une seule fois', () => {
  const k = avec();
  expect(appliquer(k, pourAction('accepter', 5), 9)).toEqual({statut: 'appliquee', pieces: 5, change: true});
  expect(k.ba.got).toMatchObject([{id: 'action1', n: 5, at: 9}]);
  expect(appliquer(k, pourAction('accepter', 5), 10)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    change: false,
  });
  expect(possedees(k)).toBe(5);
  expect(k.ba.req.map(q => q.id)).toEqual(['habit1']);
});

test('un nombre de pièces absent ou anormal : celui prévu pour la bonne action', () => {
  for (const pieces of [undefined, null, 0, 21, 2.5, '9'])
    expect(appliquer(avec(), pourAction('accepter', pieces), 9).pieces).toBe(3);
});

test('une bonne action refusée disparaît, sans pièce', () => {
  const k = avec();
  expect(appliquer(k, pourAction('refuser'), 9)).toEqual({statut: 'appliquee', pieces: 0, change: true});
  expect([k.ba.got, k.ba.req.length]).toEqual([[], 1]);
});

test('une réponse à une habitude ne touche pas une bonne action', () => {
  const k = avec();
  expect(appliquer(k, reponse('accepter', {cible_id: 'action1'}), 9).statut).toBe('impossible');
  expect(k.ba.req).toHaveLength(2);
});
