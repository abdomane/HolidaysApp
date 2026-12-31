// « J'ai récité » : confirmer le jour même, le lendemain ou plus tard donne exactement la même chose.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';

const Reelle = Date;
let maintenant;
const aLHeure = (d, h = 12) =>
  (maintenant = new Reelle(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime());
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

const R = {};
test.beforeAll(async () => {
  for (const m of 'acquis declaration etoiles journal memorisation pieces plan-modifs plans copie defis'.split(
    ' ',
  ))
    Object.assign(R, await import(`../../src/core/${m}.js`));
  Object.assign(R, await import('../../src/state/schema.js'));
});

/* Le plan du 19 au 27 décembre 2026 : récitation le samedi 26 et le dimanche 27, ses deux derniers jours. */
const SAM = jour(26),
  DIM = jour(27),
  LUN = jour(28);
const FIN = {start: jour(19), end: DIM, pid: 'planAAAA'};
const apprise = {[jour(19)]: journee({versets: 24})};
const lire = (plus = {}) => {
  aLHeure(SAM, 9);
  const {reglages, jours, ...reste} = plus;
  const k = enfant('k1', 'Enfant', {
    reglages: {...FIN, ...reglages},
    jours: {...apprise, ...jours},
    ...reste,
  });
  return R.normStore(famille([structuredClone(k)], {v: 4})).kids[0];
};
const noter = (k, d, quoi = {}) => {
  k.d[d] = {...journee({versets: 0, ...quoi}), tk: [...k.s.tasks], goal: k.s.goal};
};
const passer = (k, d) => {
  aLHeure(d, 9);
  R.figer(k);
};
/* Tout ce que l'enfant voit, et le journal, qui doit rester égal à stars(). */
function bilan(k) {
  const P = R.plan(k),
    S = R.stars(k, P, 0),
    lignes = R.journal(k),
    T = R.totaux(lignes);
  expect(T.earned).toBe(S.earned);
  expect(new Set(lignes.map(l => l.id)).size).toBe(lignes.length);
  return {
    etoiles: S,
    detail: R.detailEtoiles(k, P),
    pieces: R.gagnees(k),
    plans: R.vues(k).map(v => R.totals(v, R.plan(v))),
    badges: R.badges(k, P),
    recitations: R.vues(k).flatMap(v => [v.rec, ...v.old]),
    lignes: lignes.sort((a, b) => a.id.localeCompare(b.id)),
    acquis: R.vues(k).map(v => Object.entries(v.d).map(([d, x]) => [d, x.g])),
  };
}
const porte = k => R.planPorteur(k, 'planAAAA');
/* Samedi, l'enfant déclare ; le parent répond le jour `quand`. `vie` : ce qui se passe, jour par jour. */
function histoire(quand, {vie = {}, plus, reponse = R.confirmer} = {}) {
  const k = lire(plus);
  for (const d of [SAM, DIM, LUN, jour(29), jour(30), jour(31)]) {
    passer(k, d);
    vie[d]?.(k);
    if (d === SAM) expect(R.declarerRecitation(porte(k), maintenant)).toBe(true);
    if (d === quand) expect(reponse(porte(k))).toBe(true);
  }
  return k;
}
const complet = {[SAM]: k => noter(k, SAM), [DIM]: k => noter(k, DIM)};
const HISTOIRES = {
  'les deux jours complets': {vie: complet},
  'samedi seulement': {vie: {[SAM]: complet[SAM]}},
  'dimanche seulement': {vie: {[DIM]: complet[DIM]}},
  'il manque l’écriture le samedi': {vie: {...complet, [SAM]: k => noter(k, SAM, {pages: 0})}},
  'rien de noté': {},
  'mission oubliée, notée le lendemain': {
    vie: {
      [SAM]: k => noter(k, SAM, {pages: 0}),
      [DIM]: k => {
        noter(k, DIM);
        k.d[SAM].e = {p: 3};
      },
    },
  },
  'réglages changés le lundi': {
    vie: {
      ...complet,
      [LUN]: k => {
        porte(k).s.tasks = ['h'];
        porte(k).s.goal = 6;
        R.changerRevision(porte(k).s, []);
      },
    },
  },
  'il ne reste que la mémorisation, le lundi': {vie: {[LUN]: k => (porte(k).s.tasks = ['h'])}},
  'dates changées le lundi': {vie: {...complet, [LUN]: k => R.changerDates(k, jour(19), '2027-01-10')}},
  'une seule mission, la mémorisation': {plus: {reglages: {tasks: ['h']}}},
  'des versets à apprendre': {plus: {jours: {[jour(19)]: journee({versets: 5})}}, vie: complet},
  'sourate changée le dimanche': {
    vie: {
      [SAM]: complet[SAM],
      [DIM]: k => {
        noter(k, DIM);
        R.changerSourate(porte(k), {n: 112, a: 1, b: 4});
      },
    },
  },
  'sourate changée le lundi': {
    vie: {...complet, [LUN]: k => R.changerSourate(porte(k), {n: 112, a: 1, b: 4})},
  },
};
for (const [nom, h] of Object.entries(HISTOIRES))
  test(`même résultat, quel que soit le jour de la réponse : ${nom}`, () => {
    const attendu = bilan(histoire(SAM, h));
    for (const quand of [DIM, LUN, jour(29), jour(31)])
      expect(bilan(histoire(quand, h)), quand).toEqual(attendu);
  });

test('l’exemple donné au propriétaire : 24 étoiles, et rien avant la réponse', () => {
  const gagnees = k => R.stars(k, R.plan(k), 0).earned;
  const avant = gagnees(lire());
  expect(gagnees(histoire(SAM, {vie: complet})) - avant).toBe(24);
  expect(gagnees(histoire(LUN, {vie: complet})) - avant).toBe(24);
  expect(gagnees(histoire('jamais', {vie: complet})) - avant).toBe(8);
});

test('le plan n’est plus celui affiché : même résultat', () => {
  const vie = {
    ...complet,
    [LUN]: k => {
      const r = R.creer(k, {t: 'Suite', start: LUN, end: jour(31), tasks: ['h', 'e']});
      R.afficher(k, r.pid);
      noter(k, LUN, {pages: 2});
    },
  };
  const trie = k => {
    const {plans, recitations, acquis, ...b} = bilan(k);
    return {...b, plans, recitations: recitations.filter(Boolean), acquis};
  };
  const sansIdentifiant = x =>
    JSON.parse(JSON.stringify(x).replace(/([a-z]-)(?!planAAAA)[A-Za-z0-9]{8}/g, '$1'));
  const net = k => {
    const suite = k.s.pid === 'planAAAA' ? k.pl[0].s.pid : k.s.pid;
    return JSON.parse(JSON.stringify(trie(k)).replaceAll(suite, 'suite'));
  };
  expect(sansIdentifiant(net(histoire(jour(30), {vie})))).toEqual(sansIdentifiant(net(histoire(SAM, {vie}))));
});

test('« Pas encore » ne donne rien, et l’enfant peut redemander même le plan fini', () => {
  const sans = bilan(histoire('jamais', {vie: complet}));
  const k = histoire(LUN, {vie: complet, reponse: R.pasEncore});
  expect(bilan(k)).toEqual(sans);
  expect(k.dem.f).toBeUndefined();
  expect(R.confirmer(k)).toBe(false); // plus rien à confirmer
  expect(R.declarerRecitation(k, maintenant)).toBe(true);
  expect(R.confirmer(k)).toBe(true);
  /* la récitation, datée du nouveau jour, sans les fleurs du week-end */
  expect(k.rec.d).toBe(jour(31));
  expect(bilan(k).etoiles.earned - sans.etoiles.earned).toBe(12);
  expect(bilan(k).detail.fleurs).toBe(sans.detail.fleurs);
});

test('aucun double gain : une seule déclaration, une seule réponse', () => {
  const k = histoire(LUN, {vie: complet}),
    avant = bilan(k);
  expect(R.confirmer(k)).toBe(false);
  expect(R.declarerRecitation(k, maintenant)).toBe(false);
  expect(R.validerSans(k, maintenant)).toBe(false);
  delete k.dem;
  passer(k, '2027-01-02');
  expect(bilan(k)).toEqual(avant);
});

test('l’enfant annule : rien ne reste de sa demande', () => {
  const k = histoire(LUN, {vie: complet, reponse: R.retirerDeclaration});
  expect(k.dem).toBeUndefined();
  expect(bilan(k)).toEqual(bilan(histoire('jamais', {vie: complet})));
});

test('le parent valide sans déclaration, ou alors qu’une déclaration attend', () => {
  const seul = lire();
  expect(R.validerSans(seul, maintenant)).toBe(true);
  expect(seul.rec).toEqual({d: SAM, at: maintenant, n: 59, a: 1, b: 24, s: 1});
  const attend = histoire(DIM, {reponse: v => R.validerSans(v, maintenant)});
  expect(attend.rec.d).toBe(SAM);
});

test('définitive seulement un autre jour que celui de la déclaration', () => {
  const k = lire();
  R.declarerRecitation(k, maintenant);
  expect(R.definitive(k)).toBe(false);
  aLHeure(DIM);
  expect(R.definitive(k)).toBe(true);
  R.confirmer(k);
  expect(R.recitationAcquise(k.rec)).toBe(true);
});

test('horloge en avance puis corrigée : la fleur mise de côté se recalcule', () => {
  const k = lire();
  noter(k, SAM);
  R.declarerRecitation(k, maintenant);
  passer(k, LUN);
  expect(k.dem.f).toEqual([SAM]);
  aLHeure(SAM, 20);
  delete k.d[SAM].g; // un geste sur la journée, voir state/enfant.js
  delete k.d[SAM].e;
  passer(k, LUN);
  R.confirmer(k);
  expect(k.d[SAM].g.f).toBeUndefined();
});

test('la déclaration traverse une sauvegarde, plan affiché ou non, et se remet d’aplomb', () => {
  const k = histoire('jamais', {vie: complet});
  const relire = x => R.normStore(famille([structuredClone(x)], {v: 4})).kids[0];
  expect(relire(k)).toEqual(k);
  expect(k.dem).toMatchObject({n: 59, a: 1, b: 24, s: 1, f: [SAM, DIM]});
  R.afficher(k, R.creer(k, {start: jour(29), end: jour(31), tasks: ['e']}).pid);
  expect(k.dem).toBeUndefined();
  expect(relire(k)).toEqual(k);
  const propre = dem => relire({...lire(), dem}).dem;
  for (const mauvais of ['x', {}, {at: 'x'}, {at: -1}, {at: 9e99}, null])
    expect(propre(mauvais)).toBeUndefined();
  expect(propre({at: maintenant, n: 999, a: 0, b: 99, s: 50, f: ['x', SAM, SAM], e: 'z', z: 1})).toEqual({
    at: maintenant,
    n: 114,
    a: 1,
    b: 6,
    s: 6,
    f: [SAM],
  });
});

test('rien de la déclaration ne part en ligne', () => {
  const k = histoire('jamais', {vie: complet});
  const {contenu} = R.copieEnfant(k, {fam: {malus: {}, defis: {}}, mty: [], mco: {c: 0}});
  expect(contenu.enfant.dem).toBeUndefined();
  expect(JSON.stringify(contenu)).not.toContain('"dem"');
});

test('les badges d’une récitation confirmée attendent la fête', () => {
  const k = lire({seen: []});
  R.newBadges(k, R.plan(k));
  R.validerSans(k, maintenant);
  expect(R.newBadges(k, R.plan(k))).toEqual([]);
  delete k.dem;
  expect(R.newBadges(k, R.plan(k)).map(b => b.id)).toContain('recit');
});
