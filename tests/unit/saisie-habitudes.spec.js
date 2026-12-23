// Le parent note les habitudes d'un jour passé (l'enfant a suivi sa feuille imprimée). Aujourd'hui : le 24 décembre.
import {expect, test} from '@playwright/test';
import {cocher, etat, saisirJour} from '../../src/core/habitudes.js';
import {possedees} from '../../src/core/pieces.js';
import {AUJOURDHUI, enfant, jour} from '../fixtures/jeux.js';

const avecHabitudes = () =>
  enfant('k1', 'Enfant A', {
    ba: {list: [], req: [], got: [], conv: [], creq: []},
    ha: {
      list: [
        {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'},
        {id: 'ha2', k: 'dents', t: 'Me brosser les dents', c: 2, i: '🪥'},
      ],
    },
  });
let n = 0;
const saisir = (k, d, ids) => saisirJour(k, d, ids, () => `rid0000${n++}`, 10, AUJOURDHUI);

test('les habitudes notées par le parent sont validées tout de suite, au jour choisi', () => {
  const k = avecHabitudes();
  expect(saisir(k, jour(22), ['ha1', 'ha2'])).toEqual({pieces: 3});
  expect([etat(k, 'ha1', jour(22)), etat(k, 'ha2', jour(22))]).toEqual(['validee', 'validee']);
  expect(etat(k, 'ha1', jour(23))).toBe('');
  expect(possedees(k)).toBe(3);
  expect(k.ba.req).toEqual([]);
});

test('jamais deux fois les pièces pour la même habitude et le même jour', () => {
  const k = avecHabitudes();
  saisir(k, jour(22), ['ha1']);
  expect(saisir(k, jour(22), ['ha1', 'ha1', 'ha2', 'ha2'])).toEqual({pieces: 2});
  expect(possedees(k)).toBe(3);
});

test('une habitude que l’enfant avait cochée est validée, pas comptée en double', () => {
  const k = avecHabitudes();
  cocher(k, 'ha2', jour(23), 'rid00009x', 5);
  expect(saisir(k, jour(23), ['ha2'])).toEqual({pieces: 2});
  expect([k.ba.req.length, k.ba.got.length]).toEqual([0, 1]);
});

test('ni un jour à venir, ni plus de 31 jours en arrière, ni une date ou une habitude inconnue', () => {
  const k = avecHabitudes();
  for (const d of [jour(25), '2026-11-22', '', 'demain'])
    expect(saisir(k, d, ['ha1'])).toEqual({refus: 'date'});
  expect(saisir(k, jour(24), ['inconnue'])).toEqual({pieces: 0});
  expect(k.ba.got).toEqual([]);
  expect(saisir(k, '2026-11-23', ['ha1'])).toEqual({pieces: 1});
});
