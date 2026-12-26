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

test('avancer la fin sort des journées du plan, garde les étoiles, et déplace la récitation', async () => {
  const vu = await voir(k => (k.s.end = jour(21)));
  expect(vu.baisse).toBe(true);
  expect(vu.apres.etoiles).toBe(vu.avant.etoiles);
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

test('les jours passés sont acquis : ni les pièces par tâche, ni le type d’un jour ne les changent', async () => {
  for (const regler of [k => (k.s.pcm = {e: 0, csport: 0}), k => (k.s.types[jour(20)] = 'r')]) {
    const vu = await voir(regler);
    expect(vu.baisse).toBe(false);
    // les badges, eux, suivent encore les réglages : un jour de repos peut relier deux séries
    for (const c of ['etoiles', 'pieces', 'journees']) expect(vu.apres[c]).toBe(vu.avant[c]);
  }
});

test('les tâches, les pièces et les histoires : l’aperçu du téléphone égale la tablette', async () => {
  const {apercu} = await import('../../src/core/apercu-plan.js');
  const {appliquerContenu, contenuPlan, plansDe} = await import('../../src/core/plans-en-ligne.js');
  const {normStore} = await import('../../src/state/schema.js');
  const kid = normStore(enCours()).kids[0],
    {pid} = kid.s;
  const contenu = contenuPlan({...kid.s, goal: 5, pcm: {e: 0}, tasks: ['l', 'h', 'csport']});
  const vu = apercu(kid, pid, k => appliquerContenu(k, contenu));
  expect(vu.baisse).toBe(true);
  const tablette = structuredClone(kid);
  plansDe(tablette).recevoir({local_id: pid, actif: true, contenu}, {pid});
  expect(apercu(tablette, pid, () => {}).avant).toEqual(vu.apres);
});

test('l’aperçu égale ce que la tablette obtient en recevant la ligne', async () => {
  const {apercu} = await import('../../src/core/apercu-plan.js');
  const {appliquerContenu, contenuPlan, plansDe} = await import('../../src/core/plans-en-ligne.js');
  const {normStore} = await import('../../src/state/schema.js');
  const kid = normStore(enCours()).kids[0];
  const pid = kid.s.pid;
  const contenu = contenuPlan({...kid.s, end: jour(21)});
  const vu = apercu(kid, pid, k => appliquerContenu(k, contenu));
  const tablette = structuredClone(kid);
  plansDe(tablette).recevoir({local_id: pid, actif: true, contenu}, {pid});
  expect(apercu(tablette, pid, () => {}).avant).toEqual(vu.apres);
});
