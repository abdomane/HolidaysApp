// La réponse d'un parent, donnée sur son téléphone, appliquée par la tablette. Valeurs calculées à la main.
import {expect, test} from '@playwright/test';
import {TYPES_DE_REPONSE, appliquer} from '../../src/core/reponses.js';
import {stars} from '../../src/core/etoiles.js';
import {plan} from '../../src/core/memorisation.js';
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
  expect(appliquer(k, reponse('accepter'), 9)).toEqual({
    statut: 'appliquee',
    pieces: 2,
    etoiles: 0,
    change: true,
  });
  expect(possedees(k)).toBe(2);
  expect(k.ba.got).toMatchObject([{id: 'habit1', n: 2, at: 9, h: 'ha1', jr: jour(24)}]);
  // la réponse au serveur s'est perdue : la même demande revient
  expect(appliquer(k, reponse('accepter'), 10)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    etoiles: 0,
    change: false,
  });
  expect(possedees(k)).toBe(2);
});

test('refuser enlève la coche, sans pièce', () => {
  const k = avec();
  expect(appliquer(k, reponse('refuser'), 9)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    etoiles: 0,
    change: true,
  });
  expect(k.ba.req.map(q => q.id)).toEqual(['action1']);
  expect(k.ba.got).toEqual([]);
  expect(appliquer(k, reponse('refuser'), 10).statut).toBe('appliquee');
});

test('trop tard : décochée par l’enfant, ou validée sur la tablette avant le refus', () => {
  const k = avec();
  k.ba.req = [];
  expect(appliquer(k, reponse('accepter'), 9)).toEqual({
    statut: 'impossible',
    pieces: 0,
    etoiles: 0,
    change: false,
  });
  expect(possedees(k)).toBe(0);
  k.ba.got = [{id: 'habit1', t: 'Faire mon lit', k: 'lit', n: 2, at: 5, h: 'ha1', jr: jour(24)}];
  expect(appliquer(k, reponse('refuser'), 9).statut).toBe('impossible');
  expect(possedees(k)).toBe(2);
});

const pourAction = (decision, pieces) => reponse(decision, {type: 'action', cible_id: 'action1', pieces});

test('une bonne action acceptée donne les pièces choisies par le parent, une seule fois', () => {
  const k = avec();
  expect(appliquer(k, pourAction('accepter', 5), 9)).toEqual({
    statut: 'appliquee',
    pieces: 5,
    etoiles: 0,
    change: true,
  });
  expect(k.ba.got).toMatchObject([{id: 'action1', n: 5, at: 9}]);
  expect(appliquer(k, pourAction('accepter', 5), 10)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    etoiles: 0,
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
  expect(appliquer(k, pourAction('refuser'), 9)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    etoiles: 0,
    change: true,
  });
  expect([k.ba.got, k.ba.req.length]).toEqual([[], 1]);
});

test('une réponse à une habitude ne touche pas une bonne action', () => {
  const k = avec();
  expect(appliquer(k, reponse('accepter', {cible_id: 'action1'}), 9).statut).toBe('impossible');
  expect(k.ba.req).toHaveLength(2);
});

/* 8 pièces gagnées, et une demande de conversion de 8 pièces (2 étoiles). */
const avecConversion = gagnees => {
  const k = avec();
  k.ba.got = [{id: 'action0', t: 'Ranger', k: '', n: gagnees, at: 1}];
  k.ba.creq = [{id: 'conv1', p: 8, at: 1}];
  return k;
};
const pourConversion = decision => reponse(decision, {type: 'conversion', cible_id: 'conv1'});

test('une conversion acceptée échange les pièces contre des étoiles, une seule fois', () => {
  const k = avecConversion(10);
  const fait = {statut: 'appliquee', pieces: 0, etoiles: 2, change: true};
  expect(appliquer(k, pourConversion('accepter'), 9)).toEqual(fait);
  expect([possedees(k), k.ba.creq, k.ba.conv]).toEqual([2, [], [{id: 'conv1', p: 8, at: 9}]]);
  expect(appliquer(k, pourConversion('accepter'), 10)).toEqual({...fait, etoiles: 0, change: false});
  expect(possedees(k)).toBe(2);
  expect(appliquer(k, pourConversion('refuser'), 11).statut).toBe('impossible');
});

test('une conversion refusée rend les pièces réservées', () => {
  const k = avecConversion(10);
  expect(appliquer(k, pourConversion('refuser'), 9)).toMatchObject({statut: 'appliquee', change: true});
  expect([possedees(k), k.ba.creq, k.ba.conv]).toEqual([10, [], []]);
  expect(appliquer(k, pourConversion('accepter'), 10).statut).toBe('impossible');
});

test('pas assez de pièces au moment d’appliquer : rien ne change', () => {
  const k = avecConversion(7);
  expect(appliquer(k, pourConversion('accepter'), 9)).toMatchObject({statut: 'impossible', change: false});
  expect([possedees(k), k.ba.creq.length]).toEqual([7, 1]);
});

test('un type de réponse inconnu ne change rien', () => {
  const k = avecConversion(10);
  const avant = structuredClone(k);
  expect(appliquer(k, reponse('accepter', {type: 'inconnu', cible_id: 'conv1'}), 9).statut).toBe(
    'impossible',
  );
  expect(k).toEqual(avant);
  expect(TYPES_DE_REPONSE).toEqual(['habitude', 'action', 'conversion', 'recompense']);
});

/* 20 étoiles de bonus, et une demande de récompense à 6 étoiles. */
const film = {id: 'recomp1', rid: 'r1', k: '', t: 'Choisir le film', a: 'اختيار الفيلم', c: 6, at: 1};
const avecRecompense = (bonus = 20) => {
  const k = enfant('k1', 'Enfant A', {bonus});
  k.rw = {list: [], req: [{...film}], got: []};
  return k;
};
const pourRecompense = decision => reponse(decision, {type: 'recompense', cible_id: 'recomp1'});
const disponibles = k => stars(k, plan(k), 0).avail;

test('une récompense accordée passe dans les récompenses obtenues, une seule fois', () => {
  const k = avecRecompense();
  expect(disponibles(k)).toBe(14); // les 6 étoiles sont réservées dès la demande
  expect(appliquer(k, pourRecompense('accepter'), 9)).toEqual({
    statut: 'appliquee',
    pieces: 0,
    etoiles: 0,
    recompense: film,
    change: true,
  });
  expect([k.rw.req, k.rw.got, disponibles(k)]).toEqual([[], [{...film, at: 9}], 14]);
  // la réponse au serveur s'est perdue : la même demande revient
  const encore = appliquer(k, pourRecompense('accepter'), 10);
  expect(encore).toEqual({statut: 'appliquee', pieces: 0, etoiles: 0, change: false});
  expect([k.rw.got.length, disponibles(k)]).toEqual([1, 14]);
  expect(appliquer(k, pourRecompense('refuser'), 11).statut).toBe('impossible');
});

test('une récompense refusée rend les étoiles réservées', () => {
  const k = avecRecompense();
  expect(appliquer(k, pourRecompense('refuser'), 9)).toMatchObject({statut: 'appliquee', change: true});
  expect([k.rw.req, k.rw.got, disponibles(k)]).toEqual([[], [], 20]);
  // annulée par l'enfant ou déjà refusée : l'accorder ne change plus rien
  expect(appliquer(k, pourRecompense('accepter'), 10)).toMatchObject({statut: 'impossible', change: false});
  expect(k.rw.got).toEqual([]);
});

test('accorder une récompense ne vérifie rien de plus que sur la tablette', () => {
  const k = avecRecompense(0); // un malus ou un bonus retiré depuis la demande
  expect(appliquer(k, pourRecompense('accepter'), 9).statut).toBe('appliquee');
  expect(k.rw.got).toHaveLength(1);
});
