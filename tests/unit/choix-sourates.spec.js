// Sait-on si le parent a choisi une sourate pour ce plan ? Sinon, Al-Hashr ou le Juz Amma ne s'imposent pas en silence.
import {expect, test} from '@playwright/test';
import {aChoisir, revisionNeuve} from '../../src/core/choix-sourates.js';
import {rng} from '../../src/core/outils.js';
import {freshKid, normKid} from '../../src/state/schema.js';

/* Un plan sans mémorisation ni révision, avec les valeurs de repli de la lecture des données. */
const plan = (reglages = {}, reste = {}) => {
  const k = freshKid('k1');
  return {...k, ...reste, s: {...k.s, tasks: ['l'], ...reglages}};
};

test('un plan qui n’a jamais eu ces missions : les deux choix manquent', () => {
  expect(aChoisir(plan(), ['l', 'h', 'j'])).toEqual(['h', 'j']);
  expect(aChoisir(plan(), ['l', 'h'])).toEqual(['h']);
  expect(aChoisir(plan(), ['l', 'a'])).toEqual([]);
  expect(aChoisir(plan({rev: {t: 'Révision', auto: true, j: [], l: []}}), ['j'])).toEqual(['j']);
});

test('une mission déjà dans le plan garde sa sourate, même Al-Hashr ou Amma', () => {
  expect(aChoisir(plan({tasks: ['h', 'j']}), ['h', 'j'])).toEqual([]);
});

test('une autre sourate, ou des traces dans le plan : le choix est déjà fait', () => {
  expect(aChoisir(plan({mem: {n: 67, a: 1, b: 30}}), ['h'])).toEqual([]);
  expect(aChoisir(plan({mem: {n: 59, a: 1, b: 10}}), ['h'])).toEqual([]);
  expect(aChoisir(plan({rev: {t: '', auto: true, l: [114, 113]}}), ['j'])).toEqual([]);
  const d = {'2026-12-20': {h: {n: 3, p: '59:1'}, j: [114]}};
  expect(aChoisir(plan({}, {d}), ['h', 'j'])).toEqual([]);
  expect(aChoisir(plan({}, {old: [{d: '2026-12-20', n: 59, a: 1, b: 24}]}), ['h'])).toEqual([]);
  expect(aChoisir(plan({}, {rec: {d: '2026-12-20', n: 59, a: 1, b: 24}}), ['h'])).toEqual([]);
});

test('un plan du téléphone, sans journées, se lit aussi', () => {
  expect(aChoisir({s: plan().s}, ['h', 'j'])).toEqual(['h', 'j']);
});

test('la révision choisie porte le nom des juz entiers, sinon le nom ordinaire', () => {
  expect(revisionNeuve(rng(78, 114))).toMatchObject({t: 'Juz Amma', auto: true, j: [30]});
  expect(revisionNeuve([112, 114])).toEqual({t: 'Révision', auto: false, j: [], l: [114, 112]});
});

test('les deux formes se relisent à l’identique : aucun champ nouveau', () => {
  for (const l of [[], [114, 112], rng(78, 114)]) {
    const s = {...plan().s, rev: revisionNeuve(l)};
    expect(normKid(structuredClone({...plan(), s}), 'k1').s.rev).toEqual(s.rev);
  }
});
