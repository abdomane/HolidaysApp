// Habitudes du jour : cochées par l'enfant, validées par le parent, payées en pièces d'or. Valeurs calculées à la main.
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, enfant, jour} from '../fixtures/jeux.js';

const Reelle = Date;
const fixe = new Reelle(`${AUJOURDHUI}T12:00:00+01:00`).getTime();
test.beforeAll(() => {
  globalThis.Date = class extends Reelle {
    constructor(...args) {
      super(...(args.length ? args : [fixe]));
    }
    static now() {
      return fixe;
    }
  };
});
test.afterAll(() => {
  globalThis.Date = Reelle;
});

const J1 = jour(24),
  J2 = jour(25);
const avecHabitudes = () => {
  const k = enfant('k1', 'Enfant A');
  k.ba = {list: [], req: [], got: [], conv: [], creq: []};
  k.ha = {
    list: [
      {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'},
      {id: 'ha2', k: 'dents', t: 'Me brosser les dents', c: 2, i: '🪥'},
    ],
  };
  return k;
};

test('une habitude se coche une fois par jour et attend le parent', async () => {
  const H = await import('../../src/core/habitudes.js');
  const k = avecHabitudes();
  expect(H.etat(k, 'ha1', J1)).toBe('');
  expect(H.cocher(k, 'ha1', J1, 'rid00001', 10)).toEqual({ok: true});
  expect(H.etat(k, 'ha1', J1)).toBe('attente');
  expect(H.cocher(k, 'ha1', J1, 'rid00002', 11)).toEqual({refus: 'deja'});
  expect(H.cocher(k, 'inconnue', J1, 'rid00003', 11)).toEqual({refus: 'inconnue'});
  // un autre jour, la même habitude se coche à nouveau
  expect(H.cocher(k, 'ha1', J2, 'rid00004', 12)).toEqual({ok: true});
  expect(H.progres(k, J1)).toEqual({total: 2, faites: 1});
});

test('rien n’est gagné avant la validation du parent', async () => {
  const H = await import('../../src/core/habitudes.js');
  const P = await import('../../src/core/pieces.js');
  const k = avecHabitudes();
  H.cocher(k, 'ha1', J1, 'rid00001', 10);
  H.cocher(k, 'ha2', J1, 'rid00002', 11);
  expect(P.gagnees(k)).toBe(0);
  expect(H.validerTout(k, 20)).toBe(2);
  // 1 + 2 pièces d'or, et plus rien en attente
  expect([P.gagnees(k), H.enAttente(k).length]).toEqual([3, 0]);
  expect(H.etat(k, 'ha2', J1)).toBe('validee');
  // une habitude validée ne se décoche plus et ne se recompte pas
  expect(H.decocher(k, 'ha2', J1)).toEqual({refus: 'validee'});
  expect(H.cocher(k, 'ha2', J1, 'rid00003', 21)).toEqual({refus: 'deja'});
  expect(P.gagnees(k)).toBe(3);
});

test('décocher avant la validation, refuser une habitude', async () => {
  const H = await import('../../src/core/habitudes.js');
  const P = await import('../../src/core/pieces.js');
  const k = avecHabitudes();
  H.cocher(k, 'ha1', J1, 'rid00001', 10);
  expect(H.decocher(k, 'ha1', J1)).toEqual({ok: true});
  expect(H.etat(k, 'ha1', J1)).toBe('');
  expect(H.decocher(k, 'ha1', J1)).toEqual({refus: 'pas-cochee'});
  H.cocher(k, 'ha1', J1, 'rid00002', 11);
  P.valider(k, 'rid00002', 0, 12); // le parent refuse
  expect([P.gagnees(k), H.etat(k, 'ha1', J1)]).toEqual([0, '']);
});

test('les habitudes ne touchent pas aux limites des bonnes actions libres', async () => {
  const H = await import('../../src/core/habitudes.js');
  const P = await import('../../src/core/pieces.js');
  const k = avecHabitudes();
  H.cocher(k, 'ha1', J1, 'rid00001', fixe);
  H.cocher(k, 'ha2', J1, 'rid00002', fixe);
  // 5 bonnes actions libres le même jour restent permises malgré les 2 habitudes
  for (let i = 0; i < 5; i++)
    expect(P.declarer(k, {id: `libre${i}aaaa`, t: 'x', c: 2, at: fixe})).toEqual({ok: true});
  expect(P.declarer(k, {id: 'libre9aaaaa', t: 'x', c: 2, at: fixe})).toEqual({refus: 'jour'});
});

test('un enfant sans habitudes n’a rien à cocher', async () => {
  const H = await import('../../src/core/habitudes.js');
  const k = enfant('k1', 'Enfant A');
  k.ba = {list: [], req: [], got: [], conv: [], creq: []};
  expect(H.progres(k, J1)).toEqual({total: 0, faites: 0});
  expect(H.cocher(k, 'ha1', J1, 'rid00001', 1)).toEqual({refus: 'inconnue'});
});
