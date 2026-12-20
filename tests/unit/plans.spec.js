// Plusieurs plans de vacances : étoiles et badges se cumulent. Valeurs calculées à la main, sans application.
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

// Plan 1 : du 19 décembre (une journée complète : 5 missions + 2 = 7 étoiles).
// Plan 2 : du 1er au 10 décembre. Le 2 : 5 missions (la lecture libre manque, pas de journée complète).
// Le 3 : 2 missions (révision, lecture libre). Une récitation ancienne : 10 étoiles. Soit 5 + 2 + 10 = 17.
function deuxPlans() {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  const autre = enfant('k9', 'Enfant A', {
    reglages: {
      start: jour(1),
      end: jour(10),
      pid: 'plandeux',
      cust: {cfr1: {t: 'Lecture', ic: 'star', col: 'rose', note: false, lg: 'fr', k: ''}},
      tasks: ['h', 'j', 'l', 'e', 'a', 'cfr1'],
    },
    jours: {
      [jour(2)]: journee({sourates: 3}),
      [jour(3)]: {j: [111, 110, 109], x: {cfr1: {k: 1, m: 30}}},
    },
    old: [{d: jour(5), at: 1, n: 112, a: 1, b: 4}],
  });
  k.pl = [{s: autre.s, d: autre.d, rec: autre.rec, old: autre.old}];
  return k;
}

test('les étoiles de deux plans s’additionnent', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const k = deuxPlans();
  const seul = {...k, pl: []};
  expect(stars(seul, plan(seul), 0).earned).toBe(7);
  expect(stars(k, plan(k), 0).earned).toBe(24); // 7 + 17
  expect(stars(k, plan(k), 5).avail).toBe(19);
});

test('récompenses et bonus ne dépendent pas du plan affiché', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const k = deuxPlans();
  k.bonus = 3;
  k.prix = [{id: 'prixaaaa1', t: 'x', v: 4, at: 1}];
  k.rw.got = [{id: 'r1', t: 'Dessert', c: 6}];
  const e = stars(k, plan(k), 0);
  expect([e.earned, e.spent, e.avail]).toEqual([31, 6, 25]); // 24 + bonus 3 + prix 4, moins une récompense de 6;
});

test('badges cumulés : sourates, révisions et heures de langue', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {badges} = await import('../../src/core/etoiles.js');
  const k = deuxPlans();
  const b = Object.fromEntries(badges(k, plan(k)).map(x => [x.id, x]));
  expect([b.mem3.cur, b.mem3.goal, b.mem3.ok]).toEqual([1, 3, false]);
  // 114, 113, 112 révisées dans les deux plans (comptées une fois) + 111, 110, 109
  expect([b.rev20.cur, b.rev20.goal, b.rev20.ok]).toEqual([6, 20, false]);
  // anglais : 20 minutes dans chaque plan (une seule journée avec anglais par plan)
  expect([b.en2h.cur, b.en2h.goal]).toEqual([40, 120]);
  expect([b.fr2h.cur, b.fr2h.goal]).toEqual([30, 120]);
  expect(b.ar2h).toBeUndefined();
});

test('un badge cumulé est atteint avec les seuils', async () => {
  const {badges} = await import('../../src/core/etoiles.js');
  const {plan} = await import('../../src/core/memorisation.js');
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: {j: Array.from({length: 20}, (_, i) => 114 - i)}}});
  const b = badges(k, plan(k)).find(x => x.id === 'rev20');
  expect(b.ok).toBe(true);
  expect(badges(k, plan(k)).some(x => x.id === 'fr2h')).toBe(false);
});

test('l’ancienne tâche sans langue reste sans langue', async () => {
  const {normKid} = await import('../../src/state/schema.js');
  const k = normKid(deuxPlans(), 'k1');
  expect(k.pl).toHaveLength(1);
  expect(k.pl[0].s.cust.cfr1.lg).toBe('fr');
  expect(new Set([k.s.pid, k.pl[0].s.pid]).size).toBe(2);
});

test('le classement compte chaque jour avec le plan qui le contient', async () => {
  const {daysOf} = await import('../../src/core/defis.js');
  const k = deuxPlans();
  const j = daysOf(k, jour(1));
  expect(j[jour(2)]).toEqual([5, 6, 0]);
  expect(j[jour(3)]).toEqual([2, 6, 0]);
  expect(j[jour(19)]).toEqual([5, 5, 1]);
  const seul = daysOf({...k, pl: []}, jour(19));
  expect(seul[jour(19)]).toEqual([5, 5, 1]);
});
