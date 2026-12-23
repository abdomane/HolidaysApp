// Les thèmes de période : quel décor pour quelle date, et des entrées toujours complètes.
import {expect, test} from '@playwright/test';
import {periodeDuJour, prochaineDate} from '../../src/core/periodes.js';
import {PERIODES} from '../../src/data/periodes.js';
import {normStore} from '../../src/state/schema.js';
import {famille, enfant} from '../fixtures/jeux.js';

const auto = d => periodeDuJour(PERIODES, 'auto', d);

test('chaque date donne son thème, bornes comprises', () => {
  expect(auto('2026-12-18')).toBe('');
  expect(auto('2026-12-19')).toBe('hiver');
  expect(auto('2027-01-03')).toBe('hiver');
  expect(auto('2027-01-04')).toBe('');
  expect(auto('2027-02-07')).toBe('');
  expect(auto('2027-02-08')).toBe('ramadan');
  expect(auto('2027-03-09')).toBe('ramadan');
  expect(auto('2027-03-10')).toBe('');
  expect(auto('2027-07-01')).toBe('ete');
  expect(auto('2031-08-31')).toBe('ete');
  expect(auto('2031-09-01')).toBe('');
});

test('le parent peut garder un thème toute l’année, ou aucun', () => {
  expect(periodeDuJour(PERIODES, 'ramadan', '2027-07-14')).toBe('ramadan');
  expect(periodeDuJour(PERIODES, 'non', '2026-12-24')).toBe('');
});

test('un thème retiré de la liste ne casse rien : on revient au choix automatique', () => {
  expect(periodeDuJour(PERIODES, 'disparu', '2026-12-24')).toBe('hiver');
  const deco = v => normStore(famille([enfant('k1', 'Enfant A')], v)).deco;
  expect(deco({deco: 'disparu'})).toBe('auto');
  expect(deco({})).toBe('auto');
  expect(deco({deco: 'non'})).toBe('non');
  expect(deco({deco: 'ete'})).toBe('ete');
});

test('un thème ajouté fonctionne sans autre changement, le premier de la liste l’emporte', () => {
  const plus = {fete: {dates: [['2026-12-24', '2026-12-24']]}, ...PERIODES};
  expect(periodeDuJour(plus, 'auto', '2026-12-24')).toBe('fete');
  expect(periodeDuJour(plus, 'auto', '2026-12-25')).toBe('hiver');
});

test('les prochaines dates d’un thème', () => {
  expect(prochaineDate(PERIODES.ramadan, '2026-12-24')).toEqual(['2027-02-08', '2027-03-09']);
  expect(prochaineDate(PERIODES.ete, '2026-12-24')).toEqual(['2027-07-01', '2027-08-31']);
  expect(prochaineDate(PERIODES.hiver, '2027-01-02')).toEqual(['2026-12-19', '2027-01-03']);
  expect(prochaineDate(PERIODES.hiver, '2027-01-04')).toEqual(['2027-12-19', '2028-01-03']);
  expect(prochaineDate({dates: [['2020-01-01', '2020-01-02']]}, '2026-12-24')).toBe(null);
});

const clarte = hex => {
  const [r, v, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
};
for (const [id, p] of Object.entries(PERIODES))
  test(`le thème « ${id} » est complet, et le blanc s’y lit bien`, () => {
    for (const texte of [p.n, p.salut]) {
      expect(texte[0].trim()).not.toBe('');
      expect(texte[1]).toMatch(/[\u0600-\u06ff]/);
    }
    for (const c of p.couleurs) expect(1.05 / (clarte(c) + 0.05)).toBeGreaterThan(4.5);
    expect(p.dates.length).toBeGreaterThan(0);
    for (const [a, b] of p.dates) expect(`${a} ${b}`).toMatch(/^(\d{4}-)?\d\d-\d\d (\d{4}-)?\d\d-\d\d$/);
    expect(p.images.length).toBeGreaterThanOrEqual(3);
    expect(p.frise.length).toBe(6);
  });
