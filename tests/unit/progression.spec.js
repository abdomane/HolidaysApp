// Série de journées complètes et niveau : de l'affichage seulement. Valeurs calculées à la main.
import {expect, test} from '@playwright/test';

const COMPLETES = ['2026-12-19', '2026-12-20', '2026-12-22', '2026-12-23'];
const estComplete = d => COMPLETES.includes(d);

test('la série compte les journées complètes d’affilée, jusqu’à aujourd’hui', async () => {
  const {serie} = await import('../../src/core/progression.js');
  // aujourd'hui (24) n'est pas complète : la série d'hier (22 et 23) continue, le 21 manqué la coupe
  expect(serie(estComplete, '2026-12-24', '2026-12-19')).toBe(2);
  // aujourd'hui complète : elle s'ajoute
  expect(serie(d => estComplete(d) || d === '2026-12-24', '2026-12-24', '2026-12-19')).toBe(3);
  // un jour manqué hier : la série retombe à zéro
  expect(serie(estComplete, '2026-12-25', '2026-12-19')).toBe(0);
  // on ne remonte jamais avant le début du plan
  expect(serie(() => true, '2026-12-24', '2026-12-22')).toBe(3);
  expect(serie(() => false, '2026-12-24', '2026-12-19')).toBe(0);
});

test('le niveau monte tous les 25 étoiles gagnées', async () => {
  const {niveau} = await import('../../src/core/progression.js');
  expect(niveau(0)).toEqual({n: 1, dans: 0, palier: 25});
  expect(niveau(24)).toEqual({n: 1, dans: 24, palier: 25});
  expect(niveau(25)).toEqual({n: 2, dans: 0, palier: 25});
  expect(niveau(61)).toEqual({n: 3, dans: 11, palier: 25});
  // des valeurs abîmées ne donnent jamais de niveau négatif
  expect(niveau(-5)).toEqual({n: 1, dans: 0, palier: 25});
  expect(niveau('x')).toEqual({n: 1, dans: 0, palier: 25});
});
