// Sourates déjà connues : lecture des données et compte, sans application.
import {expect, test} from '@playwright/test';
import {enfant} from '../fixtures/jeux.js';
import {parSourate, sourates} from '../../src/core/plans.js';
import {copieEnfant} from '../../src/core/copie.js';
import {normKid} from '../../src/state/schema.js';

test('la liste lue est remise d’aplomb : nombres de 1 à 114, sans doublon', () => {
  const lire = conn => normKid(enfant('k1', 'Enfant A', {conn}), 'k1').conn;
  expect(lire([1, 114, 114, 0, 115, 2.5, '7', null])).toEqual([114, 1]);
  for (const vide of [undefined, null, 'x', {}, []]) expect(lire(vide)).toBeUndefined();
});

test('connue et récitée : comptée une fois ; en partie récitée : acquise, avec sa récitation', () => {
  const k = normKid(
    enfant('k1', 'Enfant A', {
      conn: [112, 67, 1],
      old: [
        {n: 112, a: 1, b: 4, d: '2026-11-10'},
        {n: 67, a: 1, b: 10, d: '2026-11-11'},
      ],
    }),
    'k1',
  );
  expect(sourates(k)).toBe(3);
  const de = n => parSourate(k).find(s => s.n === n);
  expect(de(112).connue).toBeUndefined();
  expect(de(67)).toMatchObject({acquise: true, connue: true, r: [{b: 10}]});
  expect(de(1)).toEqual({n: 1, acquise: true, connue: true, r: []});
});

test('la liste reste sur la tablette : elle ne part pas dans la copie en ligne', () => {
  const k = normKid(enfant('k1', 'Enfant A', {conn: [114]}), 'k1');
  const copie = copieEnfant(k, {fam: {malus: {}, defis: {}}, mty: [], mco: {c: 0}});
  expect(JSON.stringify(copie)).not.toContain('"conn"');
});
