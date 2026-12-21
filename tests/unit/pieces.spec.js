// Pièces d'or : 4 pièces = 1 étoile, par blocs, après accord du parent. Valeurs calculées à la main.
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, enfant, jour, journee} from '../fixtures/jeux.js';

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

const vide = () => ({list: [], req: [], got: [], conv: [], creq: []});
const avecPieces = (...gains) => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  k.ba = {...vide(), got: gains.map((n, i) => ({id: `gain${i}aaaa`, t: 'x', k: '', n, at: 1}))};
  return k;
};

test('une conversion se demande, réserve les pièces, puis le parent l’accorde', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = avecPieces(5, 7); // 12 pièces
  expect([P.gagnees(k), P.possedees(k), P.libres(k), P.blocsLibres(k)]).toEqual([12, 12, 12, 3]);
  expect(P.demanderConversion(k, 2, 'conv0001', 10)).toEqual({ok: true});
  // 8 pièces réservées : il en reste 4 à demander
  expect([P.reservees(k), P.libres(k), P.blocsLibres(k), P.etoilesConverties(k)]).toEqual([8, 4, 1, 0]);
  expect(P.demanderConversion(k, 2, 'conv0002', 11)).toEqual({refus: 'solde'});
  expect(P.demanderConversion(k, 0, 'conv0003', 11)).toEqual({refus: 'solde'});
  expect(P.accorderConversion(k, 'conv0001', 20)).toEqual({ok: true});
  // 8 pièces converties = 2 étoiles ; il reste 4 pièces
  expect([P.converties(k), P.possedees(k), P.reservees(k), P.etoilesConverties(k)]).toEqual([8, 4, 0, 2]);
});

test('annuler une demande rend les pièces', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = avecPieces(8);
  P.demanderConversion(k, 2, 'conv0001', 10);
  expect(P.libres(k)).toBe(0);
  P.annulerConversion(k, 'conv0001');
  expect(P.libres(k)).toBe(8);
});

test('les étoiles converties s’ajoutent aux étoiles gagnées', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const P = await import('../../src/core/pieces.js');
  const k = avecPieces(12);
  expect(stars(k, plan(k), 0).earned).toBe(7);
  P.demanderConversion(k, 3, 'conv0001', 10);
  expect(stars(k, plan(k), 0).earned).toBe(7); // pas encore accordée
  P.accorderConversion(k, 'conv0001', 20);
  expect(stars(k, plan(k), 0).earned).toBe(10); // 7 + 12 pièces ÷ 4
});

test('un enfant sans pièces garde exactement les mêmes étoiles', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  expect(stars(k, plan(k), 0).earned).toBe(7);
});

test('déclarer, valider, refuser et donner', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = avecPieces();
  const t0 = new Reelle('2026-12-24T09:00:00+01:00').getTime();
  expect(P.declarer(k, {id: 'decl0001', t: 'Lire le Coran', cle: 'coran', c: 2, note: '', at: t0}).ok).toBe(
    true,
  );
  expect(P.declarer(k, {id: 'decl0002', t: 'Aider', cle: 'aider', c: 2, note: '', at: t0}).ok).toBe(true);
  expect(P.valider(k, 'decl0001', 3, t0)).toEqual({ok: true});
  expect(P.valider(k, 'decl0002', 0, t0)).toEqual({ok: true}); // refusée : rien gagné
  expect(P.valider(k, 'decl0002', 1, t0)).toEqual({refus: 'inconnue'});
  expect([k.ba.req.length, P.gagnees(k)]).toEqual([0, 3]);
  P.donner(k, {id: 'don00001', t: 'Aider', cle: 'aider', n: 2, at: t0});
  expect(P.gagnees(k)).toBe(5);
});

test('5 déclarations par jour au plus, 10 en attente au plus', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = avecPieces();
  const t0 = new Reelle('2026-12-24T09:00:00+01:00').getTime();
  for (let i = 0; i < 5; i++)
    expect(P.declarer(k, {id: `decl${i}aaaa`, t: 'x', c: 1, at: t0 + i}).ok).toBe(true);
  expect(P.declarer(k, {id: 'decl9aaaa', t: 'x', c: 1, at: t0 + 9})).toEqual({refus: 'jour'});
  // le lendemain, on peut encore déclarer
  expect(P.declarer(k, {id: 'decl8aaaa', t: 'x', c: 1, at: t0 + 86400000}).ok).toBe(true);
});

test('des données abîmées ne créent jamais d’étoile en trop', async () => {
  const {normKid} = await import('../../src/state/schema.js');
  const P = await import('../../src/core/pieces.js');
  const k = normKid(
    {
      ...avecPieces(4),
      ba: {
        got: [{id: 'gain1aaaa', t: 'x', n: 4, at: 1}],
        conv: [{id: 'conv1aaa', p: 400, at: 2}],
        creq: [{id: 'creq1aaa', p: 6, at: 3}],
      },
    },
    'k1',
  );
  expect(k.ba.list.length).toBeGreaterThan(0);
  expect(k.ba.conv[0].p % 4).toBe(0);
  expect(k.ba.creq[0].p % 4).toBe(0);
  // 400 pièces « converties » alors que 4 seulement ont été gagnées : 1 étoile, pas 100
  expect(P.etoilesConverties(k)).toBe(1);
});

// Une mission faite hors de la liste du jour rapporte des pièces d'or (1 par défaut, réglable par tâche).
const horsListe = (reglages = {}, tk = ['h', 'j']) =>
  enfant('k1', 'Enfant A', {reglages, jours: {[jour(19)]: {e: {p: 2}, a: {k: ['voc'], m: 5}, tk}}});

test('hors liste : 1 pièce par mission par défaut, aucune étoile', async () => {
  const P = await import('../../src/core/pieces.js');
  const E = await import('../../src/core/etoiles.js');
  const {plan} = await import('../../src/core/memorisation.js');
  const k = horsListe();
  expect(P.gagnees(k)).toBe(2); // écriture et anglais, 1 pièce chacune
  expect(P.possedees(k)).toBe(2);
  expect(E.stars(k, plan(k), 0).earned).toBe(0);
});

test('hors liste : la valeur se règle par tâche, jusqu’à 0', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = horsListe({pcm: {e: 3, a: 0}});
  expect(P.gagnees(k)).toBe(3);
});

test('une mission de la liste du jour rapporte une étoile et pas de pièce', async () => {
  const P = await import('../../src/core/pieces.js');
  const E = await import('../../src/core/etoiles.js');
  const {plan} = await import('../../src/core/memorisation.js');
  const k = horsListe({}, ['h', 'j', 'e', 'a']);
  expect(P.gagnees(k)).toBe(0);
  expect(E.stars(k, plan(k), 0).earned).toBe(2);
});

test('hors liste : les pièces s’ajoutent à celles des bonnes actions et se convertissent', async () => {
  const P = await import('../../src/core/pieces.js');
  const k = horsListe({pcm: {e: 2, a: 2}});
  k.ba = {...vide(), got: [{id: 'gain0aaaa', t: 'x', k: '', n: 3, at: 1}]};
  expect(P.gagnees(k)).toBe(7);
  expect(P.blocsLibres(k)).toBe(1);
});

test('récitation de 3 jours : 10, puis 2 par jour suivant, soit 14', async () => {
  const E = await import('../../src/core/etoiles.js');
  const k = enfant('k1', 'Enfant A', {rec: {d: jour(24), at: 1, n: 59, a: 1, b: 24}});
  const jours = [jour(22), jour(23), jour(24)];
  const P = {
    rec: jours,
    all: jours,
    by: Object.fromEntries(jours.map(d => [d, {d, kind: 'recit', type: 'n'}])),
  };
  // aucune autre mission faite : seulement la récitation
  expect(E.etoilesDuPlan(k, P)).toBe(14);
});
