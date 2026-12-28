// Un défi sur une seule mission : versets, histoires, ou jours où elle est demandée.
import {expect, test} from '@playwright/test';
import {INSTANT, defi, enfant, jour, journee} from '../fixtures/jeux.js';

test.beforeAll(() => {
  const Vraie = Date;
  globalThis.Date = class extends Vraie {
    constructor(...a) {
      super(...(a.length ? a : [INSTANT]));
    }
    static now = () => new Vraie(INSTANT).getTime();
  };
});

const rien = {versets: 0, sourates: 0, histoires: 0, pages: 0, anglais: false};
const jours = {
  [jour(19)]: journee({...rien, versets: 2, sourates: 3, histoires: 3, anglais: true}),
  [jour(20)]: journee({...rien, versets: 3, histoires: 1}),
  // la même sourate un autre jour compte de nouveau : 114 (6 versets), 113 (5), 112 (4)
  [jour(21)]: journee({...rien, sourates: 1}),
};
const cas = [
  ['h', 'versets appris', 5],
  ['j', 'versets révisés', 6 + 5 + 4 + 6],
  ['l', 'histoires lues', 4],
];
for (const [m, nom, total] of cas)
  test(`défi en quantité : ${nom}`, async () => {
    const {standings, ranked} = await import('../../src/core/defis.js');
    const k = enfant('k1', 'A', {jours});
    const ctx = {
      kids: [k],
      enfants: {AILLEURS1: {j: {}, m: {[m]: {[jour(19)]: total * 2, [jour(22)]: 999}}}, ANCIENNE1: {j: {}}},
      nom: g => g,
    };
    // le 22 est après la fin du défi ; une tablette pas encore à jour n'envoie pas la mission
    const df = defi('defimission1', 'c', [k.gid, 'ANCIENNE1', 'AILLEURS1'], {m, d2: jour(21)});
    expect(ranked(standings(df, ctx)).map(s => [s.g, s.f, s.pct, s.r])).toEqual([
      ['AILLEURS1', total * 2, 1, 1],
      [k.gid, total, 0.5, 2],
      ['ANCIENNE1', 0, 0, 3],
    ]);
  });

test('défi sur l’anglais : jours faits sur jours demandés', async () => {
  const {standings} = await import('../../src/core/defis.js');
  const k = enfant('k1', 'A', {jours});
  const df = defi('defimission1', 'c', [k.gid], {m: 'a', d2: jour(21)});
  const [s] = standings(df, {kids: [k], enfants: {}, nom: g => g});
  expect([s.f, s.r]).toEqual([1, 3]);
});
