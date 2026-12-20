// Modules sans navigateur : importés et testés directement.
import {expect, test} from '@playwright/test';
import {add, okISO, span} from '../../src/core/dates.js';
import {okId, rid} from '../../src/core/ids.js';
import {brancherLangue, G, L} from '../../src/i18n/langue.js';
import {N} from '../../src/i18n/nombres.js';

test('les dates franchissent le mois, l’année et le changement d’heure', () => {
  expect(add('2026-12-31', 1)).toBe('2027-01-01');
  expect(add('2027-03-01', -1)).toBe('2027-02-28');
  expect(add('2027-03-27', 1)).toBe('2027-03-28');
  expect(span('2027-03-27', '2027-03-29')).toEqual(['2027-03-27', '2027-03-28', '2027-03-29']);
  expect(span('2026-01-01', '2026-12-31')).toHaveLength(92);
  expect(okISO('2026-12-19')).toBe(true);
  expect(okISO('19/12/2026')).toBe(false);
});

test('les identifiants tirés sont valides', () => {
  expect(rid()).toHaveLength(12);
  expect(rid(24, true)).toMatch(/^[A-Za-z0-9]{24}$/);
  expect(okId(rid())).toBe(true);
  expect(okId('ab/cd')).toBe(false);
});

test('les textes suivent la langue et le genre, avec les accords arabes', () => {
  let langue = 'fr';
  brancherLangue(
    () => langue,
    () => 'm',
  );
  expect(L('Oui', 'نعم')).toBe('Oui');
  expect(G('prête', 'prêt')).toBe('prêt');
  expect([N(1, 'st'), N(3, 'st')]).toEqual(['1 étoile', '3 étoiles']);
  langue = 'ar';
  expect([N(1, 'st'), N(2, 'st'), N(2, 'st', true), N(3, 'st'), N(11, 'st'), N(0, 'd')]).toEqual([
    'نجمة واحدة',
    'نجمتان',
    'نجمتين',
    '3 نجوم',
    '11 نجمة',
    '0 يوم',
  ]);
});
