// Les modifications d'un plan, sans application : mêmes effets que les boutons de la tablette.
import {expect, test} from '@playwright/test';
import {enfant, jour} from '../fixtures/jeux.js';

const charger = () => import('../../src/core/plan-modifs.js');

test('les dates : refus d’un croisement, 62 jours au plus', async () => {
  const {changerDates} = await charger();
  const k = enfant('k1', 'A', {reglages: {start: jour(19), end: jour(31), pid: 'planun01'}});
  k.pl = [{s: {...k.s, pid: 'plandeux', start: jour(1), end: jour(10)}, d: {}, rec: null, old: []}];
  expect(changerDates(k, jour(20), jour(19))).toEqual({refus: 'dates'});
  expect(changerDates(k, '', jour(19))).toEqual({refus: 'dates'});
  expect(changerDates(k, jour(10), jour(20))).toEqual({refus: 'chevauche'});
  expect(k.s.start).toBe(jour(19));
  expect(changerDates(k, jour(11), '2027-12-31')).toEqual({ok: true});
  expect(k.s.start).toBe(jour(11));
  expect(k.s.end).toBe('2027-02-10'); // 11 décembre + 61 jours
});

test('changer de sourate range la récitation en cours ; la même ne change rien', async () => {
  const {changerSourate} = await charger();
  const k = enfant('k1', 'A');
  k.rec = {d: jour(19), at: 1, n: 59, a: 1, b: 24};
  expect(changerSourate(k, {...k.s.mem})).toBe(false);
  expect(k.rec).not.toBeNull();
  expect(changerSourate(k, {n: 67, a: 1, b: 30})).toBe(true);
  expect(k.rec).toBeNull();
  expect(k.old).toEqual([{d: jour(19), at: 1, n: 59, a: 1, b: 24}]);
  expect(k.s.mem).toEqual({n: 67, a: 1, b: 30});
});

test('la révision : des juz entiers reprennent leur nom, une liste quelconque garde le sien', async () => {
  const {changerRevision} = await charger();
  const s = {rev: {t: 'Ma révision', auto: false, j: [], l: []}};
  changerRevision(s, [114, 112, 112, 113]);
  expect(s.rev).toEqual({t: 'Ma révision', auto: false, j: [], l: [114, 113, 112]});
  changerRevision(
    s,
    Array.from({length: 37}, (_, i) => 78 + i),
  );
  expect(s.rev.t).toBe('Juz Amma');
  expect(s.rev.auto).toBe(true);
  expect(s.rev.j).toEqual([30]);
});

test('ajouter ou retirer des sourates : un juz déjà entier est retiré, un juz incomplet est complété', async () => {
  const {basculerSourates} = await charger();
  expect(basculerSourates([1], [113, 114])).toEqual([1, 113, 114]);
  expect(basculerSourates([1, 113], [113, 114])).toEqual([1, 113, 114]);
  expect(basculerSourates([1, 113, 114], [113, 114])).toEqual([1]);
  expect(basculerSourates([1, 113], [113, 114], false)).toEqual([1]);
  expect(basculerSourates([113, 114], [113, 114], true)).toEqual([113, 114]);
});

test('types de journée et réglages chiffrés, dans leurs bornes', async () => {
  const {changerTypeJour, changerReglage} = await charger();
  const s = {types: {}, per: 6, cdl: 0, goal: 3};
  changerTypeJour(s, jour(20), 'c');
  changerTypeJour(s, jour(21), 'r');
  changerTypeJour(s, jour(20), 'n');
  expect(s.types).toEqual({[jour(21)]: 'r'});
  changerReglage(s, 'per', 1);
  changerReglage(s, 'cdl', -1);
  changerReglage(s, 'goal', 1);
  expect([s.per, s.cdl, s.goal]).toEqual([6, 0, 4]);
  expect(changerReglage(s, 'autre', 1)).toBe(false);
});

test('les tâches : ordre, retrait, remise, ajout et limite de dix', async () => {
  const {deplacerTache, retirerTache, remettreTache, ajouterTache} = await charger();
  const s = {tasks: ['h', 'j', 'l'], cust: {}};
  expect(deplacerTache(s, 'h', -1)).toBe(false);
  expect(deplacerTache(s, 'l', -1)).toBe(true);
  expect(s.tasks).toEqual(['h', 'l', 'j']);
  expect(retirerTache(s, 'l')).toEqual({ok: true});
  expect(remettreTache(s, 'l')).toEqual({ok: true});
  expect(remettreTache(s, 'l')).toEqual({ok: true}); // déjà là : rien ne change
  expect(s.tasks).toEqual(['h', 'j', 'l']);
  expect(retirerTache({tasks: ['h']}, 'h')).toEqual({refus: 'derniere'});
  for (let i = 0; i < 7; i++) expect(ajouterTache(s, `c${i}`, {t: 'x'})).toEqual({ok: true});
  expect(ajouterTache(s, 'c9', {t: 'x'})).toEqual({refus: 'trop'});
  expect(remettreTache(s, 'e')).toEqual({refus: 'trop'});
  expect(s.cust.c9).toBeUndefined();
});

test('les pièces par tâche : de 0 à 10, la valeur ordinaire n’est pas écrite', async () => {
  const {changerPiecesTache} = await charger();
  const s = {cust: {}, tasks: ['h']};
  changerPiecesTache(s, 'h', 1);
  expect(s.pcm).toEqual({h: 2});
  changerPiecesTache(s, 'h', -1);
  expect(s.pcm).toEqual({});
  changerPiecesTache(s, 'h', -5);
  changerPiecesTache(s, 'h', -1);
  expect(s.pcm).toEqual({h: 0});
  expect(changerPiecesTache(s, 'inconnue', 1)).toBe(false);
});
