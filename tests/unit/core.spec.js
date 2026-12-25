// Les règles de core/ se calculent sans navigateur ni état : on retrouve les résultats figés.
import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {AUJOURDHUI, enCours, enfant, grandeFamille, jour, journee} from '../fixtures/jeux.js';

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

const attendu = nom =>
  JSON.parse(readFileSync(new URL(`../caracterisation/attendus/${nom}.json`, import.meta.url)));

test('étoiles et badges d’un enfant, calculés sans application', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars, badges} = await import('../../src/core/etoiles.js');
  const {malusRetire} = await import('../../src/core/malus.js');
  const jeu = enCours();
  jeu.kids.forEach((k, i) => {
    const P = plan(k);
    const attenduK = attendu('enCours').enfants[i];
    /* sans réglage du parent, le coefficient des malus vaut 0 */
    expect(stars(k, P, malusRetire(jeu.fam.malus, k.gid, 0))).toEqual(attenduK.etoiles);
    const origine = badges(k, P).filter(b => !/^(mem|rev|en|fr|ar)\d/.test(b.id));
    expect(origine.map(b => [b.id, b.cur, b.goal, b.ok])).toEqual(attenduK.badges);
  });
});

test('un enfant n’influence pas le calcul d’un autre', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const a = enfant('k1', 'A', {jours: {[jour(19)]: journee()}});
  const b = enfant('k2', 'B');
  const avant = stars(b, plan(b), 0);
  stars(a, plan(a), 0);
  expect(stars(b, plan(b), 0)).toEqual(avant);
  expect(avant.earned).toBe(0);
  expect(stars(a, plan(a), 0).earned).toBe(7);
  expect(stars(a, plan(a), 3).avail).toBe(4);
});

test('classement équitable des défis de la grande famille, sans l’application', async () => {
  const {standings, ranked} = await import('../../src/core/defis.js');
  const jeu = grandeFamille();
  const ctx = {
    kids: jeu.kids,
    enfants: jeu.fam.enfants,
    nom: g => (jeu.kids.find(k => k.gid === g) || {s: {name: g}}).s.name,
  };
  const attenduDefis = attendu('grandeFamille').defis;
  const defis = Object.values(jeu.fam.defis);
  expect(defis.length).toBeGreaterThan(0);
  expect(defis.map(df => ({id: df.id, classement: ranked(standings(df, ctx))}))).toEqual(attenduDefis);
});

test('chaque journée garde son objectif d’histoires, et la copie pour le téléphone l’emporte', async () => {
  const {plan} = await import('../../src/core/memorisation.js');
  const {stars} = await import('../../src/core/etoiles.js');
  const {copieEnfant, VERSION_FORMAT} = await import('../../src/core/copie.js');
  const jours = {
    [jour(20)]: {...journee(), goal: 3},
    [AUJOURDHUI]: {...journee(), goal: 3},
  };
  const k = enfant('k1', 'A', {jours});
  const avant = stars(k, plan(k), 0).earned;
  k.s.goal = 4;
  /* le jour passé reste complet ; aujourd'hui suit le réglage et perd la mission et la fleur */
  expect(stars(k, plan(k), 0).earned).toBe(avant - 3);
  const copie = copieEnfant(k, {fam: {malus: {}, defis: {}}, mty: []});
  expect(copie.contenu.enfant.d[jour(20)].goal).toBe(3);
  expect(copie.version_format).toBe(VERSION_FORMAT);
  expect(VERSION_FORMAT).toBe(3);
});
