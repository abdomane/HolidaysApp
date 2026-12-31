// Le passé est acquis : ni un réglage, ni une saisie tardive ne change les étoiles et les pièces d'un jour passé.
import {expect, test} from '@playwright/test';
import {JEUX, defi, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {auHasard} from '../support/hasard.js';
import {riche} from '../support/mutations.js';

const Reelle = Date;
let maintenant;
const leJour = d => (maintenant = new Reelle(`${d}T12:00:00`).getTime());
test.beforeAll(() => {
  globalThis.Date = class extends Reelle {
    constructor(...args) {
      super(...(args.length ? args : [maintenant]));
    }
    static now() {
      return maintenant;
    }
  };
});
test.afterAll(() => {
  globalThis.Date = Reelle;
});
test.beforeEach(() => leJour(jour(24)));

const R = {};
test.beforeAll(async () => {
  for (const m of [
    'acquis',
    'etoiles',
    'memorisation',
    'pieces',
    'plan-modifs',
    'plans',
    'defis',
    'missions',
    'copie',
    'habitudes',
  ])
    Object.assign(R, await import(`../../src/core/${m}.js`));
  Object.assign(R, await import('../../src/state/schema.js'));
  globalThis.location ??= {hostname: '127.0.0.1'};
  Object.assign(R, await import('../../src/sync/supabase/compte-parent.js'));
});
const lire = (plus, v = 4) => R.normStore(famille([enfant('k1', 'Enfant', plus)], {v})).kids[0];
const total = k => ({etoiles: R.stars(k, R.plan(k), 0).earned, pieces: R.possedees(k)});
const CINQ = () => Object.fromEntries([19, 20, 21, 22, 23].map(n => [jour(n), journee()]));
const recitation = {d: jour(23), at: new Reelle(`${jour(23)}T12:00:00`).getTime(), n: 59, a: 1, b: 24};

/* Tout ce que l'enfant voit : étoiles, détail, pièces, journées complètes et séries de chaque plan, badges. */
const bilan = k => ({
  etoiles: R.stars(k, R.plan(k), 0),
  detail: R.detailEtoiles(k, R.plan(k)),
  pieces: [R.gagnees(k), R.possedees(k)],
  plans: R.vues(k).map(v => R.totals(v, R.plan(v))),
  badges: R.badges(k, R.plan(k)),
});
/* Le même store sans aucun acquis : tout se recalcule, comme avant la version 4. */
function sansAcquis(store) {
  const s = structuredClone(store);
  for (const v of s.kids.flatMap(R.vues)) {
    for (const x of Object.values(v.d)) delete x.g;
    for (const r of [v.rec, ...v.old]) if (r) delete r.s;
  }
  return s;
}
const acquisDe = s => s.kids.flatMap(R.vues).flatMap(v => Object.values(v.d).filter(x => x.g));

const V3 = {...JEUX, riche};
for (let i = 0; i < 120; i += 20)
  V3[`au hasard ${i} à ${i + 19}`] = Array.from({length: 20}, (_, j) => () => auHasard(i + j));
for (const [nom, jeux] of Object.entries(V3))
  test(`la mise à jour ne change aucun total, et se refait sans effet : ${nom}`, () => {
    for (const jeu of [jeux].flat()) {
      const store = R.normStore(jeu());
      expect(store.v).toBe(4);
      if (nom !== 'debutante') expect(acquisDe(store).length).toBeGreaterThan(0);
      expect(store.kids.map(bilan)).toEqual(sansAcquis(store).kids.map(bilan));
      expect(R.normStore(structuredClone(store))).toEqual(store);
    }
  });

test('retour à la version d’avant, puis de nouveau la mise à jour : le total du moment, pas l’ancien acquis', () => {
  const avant = R.normStore(famille([enfant('k1', 'Enfant', {jours: CINQ()})]));
  /* la version d'avant garde `g` sans le lire, et l'enfant note encore */
  const retour = {...structuredClone(avant), v: 3};
  delete retour.kids[0].d[jour(20)].e;
  retour.kids[0].d[jour(18)] = {...journee(), g: {}};
  const attendu = sansAcquis(retour).kids.map(bilan);
  expect(R.normStore(retour).kids.map(bilan)).toEqual(attendu);
  expect(attendu[0].etoiles.earned).not.toBe(total(avant.kids[0]).etoiles);
});

test('le téléphone lit une copie de la veille avec les étoiles de la tablette', () => {
  const store = R.normStore(famille([enfant('k1', 'Enfant', {jours: CINQ(), rec: recitation})]));
  const [k] = store.kids;
  R.changerSourate(k, {n: 112, a: 1, b: 4});
  k.s.types[jour(20)] = 'r';
  const copie = JSON.parse(JSON.stringify({...R.copieEnfant(k, store), maj_le: 'x'}));
  /* un téléphone resté sur l'ancienne version refuserait un format plus récent */
  expect(copie.version_format).toBe(3);
  leJour(jour(25));
  expect(total(R.lireCopie(copie).kid)).toEqual(total(k));
  /* une tablette d'avant n'a pas d'acquis : ses étoiles se recalculent, comme sur son écran */
  const ancienne = structuredClone(copie);
  delete ancienne.contenu.acquis;
  expect(total(R.lireCopie(ancienne).kid)).toEqual(total(sansAcquis({kids: [k]}).kids[0]));
});

test('une habitude d’hier validée aujourd’hui rapporte ses pièces ; une sourate déjà connue ne rapporte rien', () => {
  const q = {id: 'habit001', t: 'Lit', k: 'lit', c: 2, note: '', at: 1, h: 'ha1', jr: jour(23)};
  const k = lire({jours: CINQ(), ba: {list: [], req: [q], got: [], conv: [], creq: []}});
  const avant = total(k);
  R.changerConnues(k, [112, 113, 114]);
  expect(total(k)).toEqual(avant);
  R.validerHabitude(k, q.id, maintenant);
  expect(total(k)).toEqual({...avant, pieces: avant.pieces + 2});
});

const REGLAGES = {
  'dates raccourcies': k => R.changerDates(k, jour(19), jour(21)),
  'dates décalées': k => R.changerDates(k, jour(22), '2027-01-10'),
  'jour passé en repos': k => R.changerTypeJour(k.s, jour(20), 'r'),
  'pièces par tâche': k => (k.s.pcm = {e: 9}),
  'nouvelle sourate': k => R.changerSourate(k, {n: 112, a: 1, b: 4}),
  'révision vidée': k => R.changerRevision(k.s, []),
};
for (const [nom, regler] of Object.entries(REGLAGES))
  test(`un réglage ne touche pas le passé : ${nom}`, () => {
    const k = lire({jours: {...CINQ(), [jour(21)]: {...journee(), tk: ['h', 'j']}}, rec: recitation});
    const avant = total(k);
    expect(avant.pieces).toBe(3);
    regler(k);
    expect(total(k)).toEqual(avant);
  });

test('une saisie tardive ne rapporte ni ne retire rien', () => {
  const k = lire({jours: CINQ()});
  const avant = total(k);
  delete k.d[jour(20)].e;
  k.d[jour(19)].h.n = 20; // sourate finie plus tôt : les jours suivants gardent leurs étoiles
  k.d[jour(18)] = {...journee(), g: {}}; // une journée vide remplie après coup, voir state/enfant.js
  expect(total(k)).toEqual(avant);
});

test('aujourd’hui reste vivant, puis devient acquis à minuit', () => {
  const k = lire({jours: {[jour(24)]: journee()}});
  R.figer(k);
  expect(k.d[jour(24)].g).toBeUndefined();
  expect(total(k).etoiles).toBe(7);
  delete k.d[jour(24)].e;
  expect(total(k).etoiles).toBe(4);
  leJour(jour(25));
  R.figer(k);
  k.d[jour(24)].e = {p: 2};
  expect(total(k).etoiles).toBe(4);
});

test('journée « Centre » à 0 verset : complète le soir, elle le reste après minuit', () => {
  const reglages = {cdl: 0, types: {[jour(24)]: 'c'}};
  const k = lire({jours: {[jour(24)]: journee({versets: 0})}, reglages});
  expect(total(k).etoiles).toBe(6);
  leJour(jour(25));
  R.figer(k);
  expect(total(k).etoiles).toBe(6);
  expect(R.dayStat(k, jour(24), R.plan(k)).full).toBe(true);
});

test('tablette fermée plusieurs jours : chaque journée garde les tâches et l’objectif de son jour', () => {
  const k = lire({jours: {[jour(24)]: {...journee(), tk: ['h', 'j', 'l', 'e', 'a'], goal: 3}}});
  leJour(jour(28));
  Object.assign(k.s, {tasks: ['h', 'csport'], goal: 6});
  R.figer(k);
  expect(total(k)).toEqual({etoiles: 7, pieces: 0});
});

test('récitation : les jours suivants restent acquis après un changement de sourate', () => {
  const k = lire({rec: recitation});
  expect(total(k).etoiles).toBe(12);
  R.changerSourate(k, {n: 112, a: 1, b: 4});
  expect(total(k).etoiles).toBe(12);
  expect(R.recitationAcquise(recitation)).toBe(true);
  expect(R.recitationAcquise({...recitation, at: maintenant})).toBe(false);
});

test('une ancienne récitation, d’avant cette règle, vaut toujours 10', () => {
  expect(total(lire({old: [recitation]}, 3)).etoiles).toBe(10);
});

test('la relecture garde l’acquis et nettoie ce qui est abîmé', () => {
  const g = {e: {h: 1, j: 50, '<b>': 1}, p: {e: 99}, f: 7, z: 1};
  const k = lire({jours: {[jour(20)]: {...journee(), g}, [jour(21)]: {...journee(), g: 'x'}}});
  expect(k.d[jour(20)].g).toEqual({e: {h: 1, j: 1}, p: {e: 10}, f: 1});
  expect(k.d[jour(21)].g).toEqual({e: {h: 1, j: 1, l: 1, e: 1, a: 1}, f: 1});
});

test('horloge en avance puis corrigée : la journée se recalcule', () => {
  const k = lire({jours: {[jour(24)]: journee()}});
  leJour(jour(26));
  R.figer(k);
  expect(k.d[jour(24)].g).toBeDefined();
  leJour(jour(24));
  R.figer(k);
  delete k.d[jour(24)].e;
  expect(total(k).etoiles).toBe(4);
});

test('horloge remise des années en arrière, puis corrigée : l’acquis n’est pas perdu', () => {
  const k = lire({jours: CINQ(), rec: recitation});
  const avant = total(k);
  R.changerSourate(k, {n: 112, a: 1, b: 4});
  k.s.types[jour(20)] = 'r';
  leJour('2020-01-01');
  R.figer(k);
  const relu = R.normStore(famille([structuredClone(k)], {v: 4})).kids[0];
  leJour(jour(24));
  for (const x of [k, relu]) {
    R.figer(x);
    expect(total(x)).toEqual(avant);
  }
});

test('les autres plans sont acquis aussi, et la journée complète d’un défi suit', () => {
  const autre = enfant('k1', 'Enfant', {reglages: {pid: 'planBBBB', start: jour(1), end: jour(10)}});
  const k = lire({pl: [{s: autre.s, d: {[jour(5)]: journee()}, rec: null, old: []}], jours: CINQ()});
  const avant = total(k);
  k.pl[0].s.types[jour(5)] = 'r';
  k.s.types[jour(20)] = 'r';
  expect(total(k)).toEqual(avant);
  const ctx = {kids: [k], enfants: {}, nom: g => g};
  expect(R.standings(defi('defitest01', 'e', [k.gid]), ctx)[0].f).toBe(5);
});
