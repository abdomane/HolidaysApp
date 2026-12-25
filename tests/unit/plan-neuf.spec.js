// Un plan créé depuis le téléphone : les refus de la tablette, et ce qui part en ligne (conception des plans, § 2, § 4).
import {expect, test} from '@playwright/test';
import {enfant, jour} from '../fixtures/jeux.js';

const charger = () => import('../../src/core/plan-neuf.js');
const modele = () =>
  enfant('k1', 'Enfant A', {reglages: {pid: 'hiver001', types: {[jour(21)]: 'r'}, ta: 'الشتاء'}}).s;
const fevrier = {t: 'Février', ta: '', start: '2027-02-13', end: '2027-02-28', tasks: ['h', 'l']};

test('un plan neuf reprend les réglages du plan affiché, sans ses types de journée', async () => {
  const {preparerPlan} = await charger();
  const s = modele();
  const {contenu} = preparerPlan(s, [s], fevrier);
  expect(contenu).toMatchObject({t: 'Février', start: '2027-02-13', end: '2027-02-28', tasks: ['h', 'l']});
  expect(contenu).toMatchObject({per: 3, goal: 3, mem: s.mem, types: {}});
  expect(contenu.ta).toBeFalsy();
  expect(s.types).toEqual({[jour(21)]: 'r'});
});

test('les refus : dates, durée, chevauchement, douze plans, aucune activité', async () => {
  const {preparerPlan, refusDates} = await charger();
  const s = modele();
  const refus = plus => preparerPlan(s, [s], {...fevrier, ...plus}).refus;
  expect(refus({end: '2027-02-12'})).toBe('dates');
  expect(refus({end: '2027-04-30'})).toBe('duree');
  expect(refus({start: jour(30), end: '2027-01-10'})).toBe('chevauche');
  expect(refus({tasks: ['inconnue']})).toBe('taches');
  const douze = Array.from({length: 12}, (_, i) => ({pid: `p${i}`, start: '2025-01-01', end: '2025-01-02'}));
  expect(preparerPlan(s, douze, fevrier).refus).toBe('trop');
  // redater un plan : ses propres dates ne le gênent pas
  expect(refusDates([s], {pid: s.pid, start: jour(20), end: jour(31)})).toBe('');
});
