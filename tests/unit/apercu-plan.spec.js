// L'aperçu « avant → après » d'un plan modifié (conception des plans, § 3).
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, enCours, jour} from '../fixtures/jeux.js';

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

async function voir(modifier) {
  const {apercu} = await import('../../src/core/apercu-plan.js');
  const {normStore} = await import('../../src/state/schema.js');
  const kid = normStore(enCours()).kids[0];
  const avantAppel = JSON.stringify(kid);
  const vu = apercu(kid, kid.s.pid, modifier);
  expect(JSON.stringify(kid), 'l’enfant n’est pas touché').toBe(avantAppel);
  return vu;
}

test('avancer la fin à hier retire des étoiles et des journées, et déplace la récitation', async () => {
  const vu = await voir(k => (k.s.end = jour(21)));
  expect(vu.baisse).toBe(true);
  expect(vu.apres.etoiles).toBeLessThan(vu.avant.etoiles);
  expect(vu.apres.journees).toBeLessThan(vu.avant.journees);
  expect(vu.recitation).toEqual([jour(21)]);
});

test('repousser la fin ne retire rien', async () => {
  const vu = await voir(k => (k.s.end = '2027-01-10'));
  expect(vu.baisse).toBe(false);
  expect(vu.perdus).toEqual([]);
  expect(vu.apres.etoiles).toBe(vu.avant.etoiles);
  expect(vu.recitation).toEqual(['2027-01-09', '2027-01-10']);
});

test('changer le nom ne change rien', async () => {
  const vu = await voir(k => (k.s.t = 'Hiver'));
  expect(vu.baisse).toBe(false);
  expect(vu.recitation).toBe(null);
  expect(vu.apres).toEqual(vu.avant);
});
