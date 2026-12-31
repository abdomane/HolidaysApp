// Le journal des étoiles : additionner ses lignes redonne exactement stars(), son détail et les pièces d'or.
import {expect, test} from '@playwright/test';
import {JEUX, enfant, famille, jour, journee, malus} from '../fixtures/jeux.js';
import {auHasard} from '../support/hasard.js';
import {riche, variantes} from '../support/mutations.js';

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
  for (const m of ['acquis', 'etoiles', 'journal', 'malus', 'memorisation', 'pieces', 'plan-modifs', 'plans'])
    Object.assign(R, await import(`../../src/core/${m}.js`));
  Object.assign(R, await import('../../src/state/schema.js'));
});

const journalDe = (store, k = store.kids[0]) => R.journal(k, store.fam.malus);
const ids = lignes => lignes.map(l => l.id).sort();
const parId = lignes => [...lignes].sort((a, b) => a.id.localeCompare(b.id));

/* Compare, pour chaque enfant et chaque coefficient, le journal au calcul des écrans. Rend les écarts. */
function ecarts(store) {
  const out = [];
  for (const k of store.kids) {
    const lignes = journalDe(store, k);
    if (new Set(ids(lignes)).size !== lignes.length) out.push({gid: k.gid, quoi: 'identifiant en double'});
    for (const c of [0, 0.5, 1]) {
      const P = R.plan(k),
        attendu = {
          ...R.stars(k, P, R.malusRetire(store.fam.malus, k.gid, c)),
          detail: R.detailEtoiles(k, P),
          pieces: {
            gagnees: R.gagnees(k),
            converties: R.converties(k),
            reservees: R.reservees(k),
            possedees: R.possedees(k),
          },
        };
      const obtenu = R.totaux(lignes, c);
      if (JSON.stringify(trie(obtenu)) !== JSON.stringify(trie(attendu)))
        out.push({gid: k.gid, c, obtenu, attendu});
    }
  }
  return out;
}
const trie = o =>
  o && typeof o === 'object'
    ? Object.fromEntries(
        Object.keys(o)
          .sort()
          .map(cle => [cle, trie(o[cle])]),
      )
    : o;
const aucunEcart = (jeu, nom = '') => expect(ecarts(R.normStore(jeu)), nom).toEqual([]);

test('les jeux du dépôt', () => {
  for (const [nom, jeu] of Object.entries({...JEUX, riche})) {
    aucunEcart(jeu(), nom);
    leJour(jour(28)); // après plusieurs minuits
    aucunEcart(jeu(), `${nom}, plus tard`);
    leJour(jour(24));
  }
});

const PAR_LOT = 500;
for (let lot = 0; lot < 6; lot++)
  test(`enfants au hasard ${lot * PAR_LOT} à ${(lot + 1) * PAR_LOT - 1}`, () => {
    for (let i = lot * PAR_LOT; i < (lot + 1) * PAR_LOT; i++) aucunEcart(auHasard(i), `graine ${i}`);
  });

/* En quatre lots : d'un bloc, ils dépasseraient le temps permis à un test. */
for (let lot = 0; lot < 4; lot++)
  test(`données abîmées : une valeur étrange à chaque endroit du format, lot ${lot + 1}`, () => {
    let i = 0,
      n = 0;
    for (const v of variantes()) {
      if (i++ % 4 !== lot) continue;
      aucunEcart(v.donnees, `${v.chemin} = ${JSON.stringify(v.valeur)}`);
      n++;
    }
    expect(n).toBeGreaterThan(1000);
  });

/* Un enfant seul, lu comme une tablette à jour. */
const lire = (plus = {}, fam = {}) =>
  R.normStore(famille([enfant('k1', 'Enfant', plus)], {v: 4, fam, mco: {c: 0, u: 0}}));
const recitation = (d = jour(23), plus = {}) => ({
  d,
  at: new Reelle(`${d}T12:00:00`).getTime(),
  n: 59,
  a: 1,
  b: 24,
  ...plus,
});
const CINQ = () => Object.fromEntries([19, 20, 21, 22, 23].map(n => [jour(n), journee()]));
const total = (store, c = 0) => R.totaux(journalDe(store), c);

test('récitation d’un, deux et trois jours : 10, 12 et 14 étoiles', () => {
  for (const [s, etoiles] of [
    [0, 10],
    [1, 12],
    [2, 14],
  ]) {
    const store = lire({rec: recitation(jour(23), {s})});
    expect(total(store).earned).toBe(etoiles);
    expect(journalDe(store).filter(l => l.type === 'suite')).toHaveLength(s);
    expect(ecarts(store)).toEqual([]);
  }
});

test('récitation rangée par un changement de sourate : mêmes lignes ; annulée : plus de lignes', () => {
  const store = lire({rec: recitation()});
  const k = store.kids[0];
  const avant = parId(journalDe(store));
  R.changerSourate(k, {n: 112, a: 1, b: 4});
  expect(parId(journalDe(store))).toEqual(avant);
  k.old = [];
  expect(journalDe(store)).toEqual([]);
});

test('récitations sans heure et lignes en double : chacune son identifiant', () => {
  const sans = recitation(jour(23), {at: 0, s: 1});
  const action = {id: 'action001', t: 'Aider', k: '', n: 3, at: 1};
  const store = lire({
    rec: sans,
    old: [{...sans}],
    ba: {list: [], req: [], got: [action, {...action}], conv: [], creq: []},
  });
  expect(ids(journalDe(store))).toEqual(
    [
      'g-action001',
      'g-action001-2',
      'r-planTEST-0-59',
      'r-planTEST-0-59-2',
      's-planTEST-0-59-1',
      's-planTEST-0-59-1-2',
    ].map(id => id.replace('planTEST', store.kids[0].s.pid)),
  );
  expect(ecarts(store)).toEqual([]);
});

test('bonus, prix, malus au coefficient 0,5, malus racheté ou supprimé, dette', () => {
  const gid = enfant('k1', 'Enfant').gid;
  const lignes = {
    mal0000001: malus('mal0000001', 1),
    mal0000002: malus('mal0000002', 1),
    mal0000003: malus('mal0000003', 1, 1), // racheté : 0
    mal0000004: {...malus('mal0000004', 50), x: 1}, // supprimé
  };
  const store = lire(
    {bonus: 999, prix: [{id: 'defi0001', t: 'Défi', v: 7, at: 1}]},
    {malus: {[gid]: lignes}},
  );
  expect(total(store, 0.5)).toMatchObject({earned: 1006, mal: 1, avail: 1005, dette: 0});
  expect(total(store, 1).mal).toBe(2);
  expect(journalDe(store).filter(l => l.type === 'malus')).toHaveLength(3);
  expect(ecarts(store)).toEqual([]);
  const vide = lire({}, {malus: {[gid]: {mal0000001: malus('mal0000001', 9)}}});
  expect(total(vide, 1)).toMatchObject({avail: 0, dette: 9});
  expect(journalDe(vide).map(l => l.type)).toEqual(['malus']);
});

test('pièces à 0 et à 10, habitude à 0 pièce, plafond des conversions, demandes en attente', () => {
  const store = lire({
    reglages: {tasks: ['h'], pcm: {j: 0, l: 10}},
    jours: {[jour(20)]: {...journee(), tk: ['h']}},
    rw: {
      list: [],
      req: [{id: 'rq000001', t: 'Histoire', c: 2, at: 1}],
      got: [{id: 'rg000001', t: 'Dessert', c: 3, at: 1}],
    },
    ba: {
      list: [],
      req: [],
      got: [{id: 'habit001', t: 'Lit', k: 'lit', n: 0, at: 1, h: 'ha1', jr: jour(20)}],
      conv: [{id: 'conv0001', p: 4000, at: 1}],
      creq: [{id: 'dema0001', p: 4, at: 1}],
    },
  });
  const pieces = Object.fromEntries(
    journalDe(store)
      .filter(l => l.monnaie === 'piece')
      .map(l => [l.type === 'mission' ? l.source.tache : l.type, l.valeur]),
  );
  expect(pieces).toEqual({
    j: 0,
    l: 10,
    e: 1,
    a: 1,
    habitude: 0,
    conversion: -4000,
    conversion_demandee: -4,
  });
  expect(total(store).pieces).toEqual({gagnees: 12, converties: 12, reservees: 4, possedees: 0});
  expect(total(store)).toMatchObject({spent: 3, held: 2});
  expect(ecarts(store)).toEqual([]);
});

test('relire, restaurer, changer le plan affiché : mêmes identifiants et mêmes lignes', () => {
  const store = R.normStore(riche());
  const lignes = parId(journalDe(store));
  expect(parId(journalDe(store))).toEqual(lignes);
  const relu = R.normStore(structuredClone(store));
  expect(parId(journalDe(relu))).toEqual(lignes);
  /* restaurer : le texte d'une sauvegarde, sans code parent */
  const restaure = R.normStore(JSON.parse(JSON.stringify({...store, pin: ''})));
  expect(parId(journalDe(restaure))).toEqual(lignes);
  const [k] = relu.kids;
  expect(k.pl.length).toBeGreaterThan(0);
  R.afficher(k, k.pl[0].s.pid);
  expect(parId(journalDe(relu))).toEqual(lignes);
});

test('une journée de plus n’ajoute que ses lignes', () => {
  const store = lire({jours: CINQ()});
  const avant = journalDe(store);
  store.kids[0].d[jour(24)] = journee();
  const apres = journalDe(store);
  const neuves = apres.filter(l => !avant.some(a => a.id === l.id));
  expect(neuves.every(l => l.date === jour(24))).toBe(true);
  expect(apres.filter(l => !neuves.includes(l))).toEqual(avant);
});

test('passage de minuit : la journée garde ses lignes, « Centre » à 0 verset compris', () => {
  const store = lire({
    reglages: {cdl: 0, types: {[jour(24)]: 'c'}},
    jours: {[jour(24)]: journee({versets: 0})},
    rec: recitation(jour(24)),
  });
  const avant = parId(journalDe(store));
  leJour(jour(25));
  R.figer(store.kids[0]);
  expect(parId(journalDe(store))).toEqual(avant);
  expect(ecarts(store)).toEqual([]);
});

const REGLAGES = {
  'dates raccourcies': k => R.changerDates(k, jour(19), jour(21)),
  'dates décalées': k => R.changerDates(k, jour(22), '2027-01-10'),
  'jour passé en repos': k => R.changerTypeJour(k.s, jour(20), 'r'),
  'pièces par tâche': k => (k.s.pcm = {e: 9, j: 9}),
  'nouvelle sourate': k => R.changerSourate(k, {n: 112, a: 1, b: 4}),
  'révision vidée': k => R.changerRevision(k.s, []),
  'liste des tâches': k => (k.s.tasks = ['h']),
};
for (const [nom, regler] of Object.entries(REGLAGES))
  test(`un réglage ne change aucune ligne d’un jour passé : ${nom}`, () => {
    const passe = store =>
      parId(journalDe(store).filter(l => ['mission', 'journee'].includes(l.type) && l.date < jour(24)));
    const recits = store => parId(journalDe(store).filter(l => ['recitation', 'suite'].includes(l.type)));
    let compares = 0;
    for (const jeu of [
      famille([enfant('k1', 'E', {jours: CINQ(), rec: recitation()})], {v: 4}),
      ...Array.from({length: 100}, (_, i) => auHasard(i)),
    ]) {
      const store = R.normStore(jeu);
      const avant = [passe(store), recits(store)];
      regler(store.kids[0]);
      expect([passe(store), recits(store)]).toEqual(avant);
      expect(ecarts(store)).toEqual([]);
      compares += avant[0].length;
    }
    expect(compares).toBeGreaterThan(0);
  });

test('un autre fuseau horaire, à l’heure d’été : mêmes identifiants', () => {
  const avant = process.env.TZ;
  const ete = recitation('2026-03-29', {s: 1});
  const jeu = () =>
    famille([enfant('k1', 'Enfant', {reglages: {pid: 'planAAAA'}, jours: CINQ(), rec: ete})], {v: 4});
  const reference = ids(journalDe(R.normStore(jeu())));
  try {
    for (const tz of ['Pacific/Auckland', 'America/Los_Angeles']) {
      process.env.TZ = tz;
      const store = R.normStore(jeu());
      expect(ids(journalDe(store))).toEqual(reference);
      expect(ecarts(store)).toEqual([]);
    }
  } finally {
    if (avant === undefined) Reflect.deleteProperty(process.env, 'TZ');
    else process.env.TZ = avant;
  }
});

test('sauvegarde d’avant les plans : les totaux sont justes, les identifiants changent à chaque lecture', () => {
  const jeu = () => famille([enfant('k1', 'Enfant', {jours: CINQ()})]);
  const [a, b] = [R.normStore(jeu()), R.normStore(jeu())];
  expect(total(a)).toEqual(total(b));
  expect(ids(journalDe(a))).not.toEqual(ids(journalDe(b)));
});
