// La copie complète suffit à retrouver un enfant sur une nouvelle tablette (docs/conception-nouvelle-tablette.md).
// 400 enfants fabriqués : la copie, relue, donne exactement les mêmes totaux que la tablette d'origine.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';

const Reelle = Date;
let maintenant;
const aLHeure = d => (maintenant = new Reelle(`${d}T12:00:00`).getTime());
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
  for (const m of 'acquis declaration etoiles malus memorisation pieces plans copie'.split(' '))
    Object.assign(R, await import(`../../src/core/${m}.js`));
  Object.assign(R, await import('../../src/state/schema.js'));
  Object.assign(R, await import('../../src/sync/supabase/compte-parent.js'));
});

/* Le même hasard à chaque essai : un écart se retrouve. */
function hasard(graine) {
  let a = graine;
  const suivant = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const entier = (min, max) => min + Math.floor(suivant() * (max - min + 1));
  return {
    entier,
    chance: p => suivant() < p,
    un: liste => liste[entier(0, liste.length - 1)],
    liste: (n, f) => Array.from({length: n}, (_, i) => f(i)),
  };
}

const TOUTES = ['h', 'j', 'l', 'e', 'a'];
const SOURATES = [
  {n: 59, a: 1, b: 24},
  {n: 112, a: 1, b: 4},
  {n: 67, a: 1, b: 10},
  {n: 114, a: 1, b: 6},
];
/* Le plan en cours finit le 26 ou le 27 : la récitation tombe autour du jour de la copie. */
const PLANS = [
  {start: jour(19), mois: '2026-12', de: 19, a: 26},
  {start: '2026-11-02', end: '2026-11-12', mois: '2026-11', de: 2, a: 12},
  {start: '2026-10-05', end: '2026-10-14', mois: '2026-10', de: 5, a: 14},
];
const COPIE = jour(26);

function planAuHasard(H, modele, i) {
  const base = TOUTES.filter(() => H.chance(0.8));
  const tasks = [...new Set(['h', ...base, ...(H.chance(0.4) ? ['csport'] : [])])];
  const jours = {};
  for (let n = modele.de; n <= modele.a; n++) {
    if (H.chance(0.2)) continue;
    const x = H.chance(0.5)
      ? journee({versets: H.entier(1, 24)})
      : journee({
          versets: H.entier(0, 24),
          sourates: H.entier(0, 5),
          histoires: H.entier(0, 4),
          pages: H.entier(0, 2),
          anglais: H.chance(0.5),
        });
    if (H.chance(0.5)) x.x = {csport: {k: true, m: H.entier(0, 60)}};
    jours[`${modele.mois}-${String(n).padStart(2, '0')}`] = {...x, tk: [...tasks], goal: 3};
  }
  const mem = H.un(SOURATES);
  const s = {
    pid: `plan${i}aaaa`,
    start: modele.start,
    end: modele.end || jour(H.entier(26, 27)),
    tasks,
    mem,
    cust: {csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: '', lg: H.un(['', 'en', 'ar'])}},
    pcm: H.chance(0.3) ? {e: H.entier(0, 10)} : {},
    types: {},
  };
  const at = new Reelle(`${s.end}T09:00:00`).getTime();
  const rec = !modele.end || H.chance(0.5) ? null : {d: s.end, at, ...mem, s: H.entier(0, 2)};
  const old = H.chance(0.3) ? [{d: modele.start, at, n: 110, a: 1, b: 3}] : [];
  return {s, d: jours, rec, old};
}

/* Une tablette d'un enfant, comme l'application l'aurait enregistrée le jour de la copie. */
function tablette(graine) {
  const H = hasard(graine);
  aLHeure(COPIE);
  const [plan, ...pl] = PLANS.slice(0, H.entier(1, 3)).map((m, i) => planAuHasard(H, m, i));
  const id = (p, i) => `${p}${graine}x${i}0000`;
  const k = enfant('k1', 'Enfant', {reglages: plan.s, jours: plan.d, rec: plan.rec, old: plan.old});
  Object.assign(k, {
    pl: pl.map(p => ({...p, s: {...structuredClone(k.s), ...p.s}})),
    bonus: H.entier(0, 12),
    prix: H.liste(H.entier(0, 2), i => ({id: id('prix', i), t: 'Défi', v: H.entier(1, 9), at: maintenant})),
    conn: H.chance(0.5) ? [...new Set(H.liste(H.entier(1, 9), () => H.entier(78, 114)))] : [],
    rw: {
      list: [],
      req: H.liste(H.entier(0, 1), i => ({id: id('dem', i), t: 'Film', c: H.entier(1, 9), at: maintenant})),
      got: H.liste(H.entier(0, 3), i => ({id: id('rec', i), t: 'Film', c: H.entier(1, 20), at: maintenant})),
    },
    ba: {
      list: [],
      req: [],
      got: H.liste(H.entier(0, 9), i => ({id: id('got', i), t: 'Aider', k: '', n: H.entier(1, 20), at: 1})),
      conv: H.liste(H.entier(0, 2), i => ({id: id('conv', i), p: 4 * H.entier(1, 4), at: 1})),
      creq: H.liste(H.entier(0, 1), i => ({id: id('creq', i), p: 4, at: 1})),
    },
  });
  const malus = Object.fromEntries(
    H.liste(H.entier(0, 4), i => [
      id('mal', i),
      {
        id: id('mal', i),
        d: jour(22),
        k: '',
        t: 'Motif',
        v: H.entier(1, 50),
        r: H.entier(0, 1),
        x: 0,
        at: 1,
        u: 1,
      },
    ]),
  );
  const store = R.normStore(
    famille([k], {v: 4, mco: {c: H.un([0, 0.5, 1]), u: 1}, fam: {malus: {[k.gid]: malus}, defis: {}}}),
  );
  const [lu] = store.kids;
  const declare = H.chance(0.7) && R.declarerRecitation(H.un([lu, ...lu.pl]), maintenant);
  if (declare && H.chance(0.15)) R.pasEncore([lu, ...lu.pl].find(R.enAttente));
  return store;
}

/* Ce qu'une nouvelle tablette relit : l'enfant, ses malus et le coefficient. */
const enLigne = (store, complete = true) =>
  JSON.parse(JSON.stringify({...R.copieEnfant(store.kids[0], store, {complete}), maj_le: 'x'}));
function reprendre(copie) {
  const {kid, malus, coef} = R.lireCopie(copie);
  return {kids: [kid], fam: {malus: {[kid.gid]: malus}, defis: {}}, mco: {c: coef}, mty: []};
}
function bilan({kids: [k], fam, mco}) {
  const P = R.plan(k);
  return {
    etoiles: R.stars(k, P, R.malusRetire(fam.malus, k.gid, mco.c)), // gagnées, disponibles, et la dette
    detail: R.detailEtoiles(k, P),
    pieces: [R.gagnees(k), R.possedees(k), R.libres(k)],
    completes: R.vues(k).map(v => R.totals(v, R.plan(v))),
    badges: R.badges(k, P),
    acquis: R.vues(k).map(v => Object.entries(v.d).map(([d, x]) => [d, x.g])),
  };
}
/* Le jour même, trois minuits plus tard, puis quand le parent confirme les récitations déclarées. */
function histoire(store) {
  aLHeure(COPIE);
  const etapes = [bilan(store)];
  for (const d of [27, 28, 29]) {
    aLHeure(jour(d));
    R.figer(store.kids[0]);
  }
  etapes.push(bilan(store));
  for (const v of R.attentes(store.kids[0])) R.confirmer(v);
  etapes.push(bilan(store));
  return etapes;
}

const GRAINES = Array.from({length: 400}, (_, i) => i + 1);

test('400 enfants : la copie complète redonne les mêmes totaux, le jour même et plus tard', () => {
  const vus = {declares: 0, connues: 0, dettes: 0};
  for (const graine of GRAINES) {
    const store = tablette(graine),
      copie = enLigne(store),
      [k] = store.kids;
    if (R.attentes(k).length) vus.declares++;
    if (k.conn) vus.connues++;
    const reprise = reprendre(copie);
    /* reprendre une deuxième fois ne change rien */
    expect(enLigne(reprise).contenu.enfant, `graine ${graine}`).toEqual(copie.contenu.enfant);
    const origine = histoire(store);
    if (origine[0].etoiles.dette) vus.dettes++;
    expect(histoire(reprise), `graine ${graine}`).toEqual(origine);
  }
  /* le hasard a bien fabriqué ce que l'on veut éprouver */
  for (const [quoi, n] of Object.entries(vus)) expect(n, quoi).toBeGreaterThan(40);
});

test('sans les deux ajouts, des badges et des étoiles manqueraient', () => {
  const ecarts = [0, 0, 0];
  for (const graine of GRAINES.slice(0, 100)) {
    const store = tablette(graine),
      reprise = histoire(reprendre(enLigne(store, false)));
    histoire(store).forEach((b, i) => {
      if (JSON.stringify(b) !== JSON.stringify(reprise[i])) ecarts[i]++;
    });
  }
  for (const n of ecarts) expect(n).toBeGreaterThan(10);
});

test('par défaut, ni la déclaration, ni les sourates connues, ni la marque ; le format ne monte pas', () => {
  const store = tablette(1);
  const [k] = store.kids;
  k.conn = [114];
  k.dem = {at: maintenant, ...k.s.mem, s: 0};
  k.pl = [{s: {...k.s, pid: 'planancien'}, d: {}, rec: null, old: [], dem: {...k.dem, f: [jour(25)]}}];
  const simple = enLigne(store, false),
    complete = enLigne(store);
  expect(JSON.stringify(simple)).not.toMatch(/"(dem|conn|reprise)"/);
  expect(complete.contenu.reprise).toBe(1);
  expect(complete.contenu.enfant.conn).toEqual([114]);
  expect(complete.contenu.enfant.dem).toEqual(k.dem);
  expect(complete.contenu.enfant.pl[0].dem.f).toEqual([jour(25)]);
  /* rien d'autre ne change : un téléphone d'avant lit la même chose, et ignore le reste */
  expect(complete.version_format).toBe(simple.version_format);
  const allegee = structuredClone(complete);
  delete allegee.contenu.reprise;
  delete allegee.contenu.enfant.conn;
  for (const p of [allegee.contenu.enfant, ...allegee.contenu.enfant.pl]) delete p.dem;
  expect(allegee).toEqual(simple);
});

/* Un champ ajouté plus tard à l'enfant doit entrer dans la copie, ou s'écrire ici. */
const PERDU = {
  enfant: [
    'obj', // « Mon objectif » et les mots des bonus : des textes intimes, le parent est prévenu (décision 4)
    'mots',
    'seen', // les badges déjà fêtés : sans lui, la nouvelle tablette ne fête rien d'ancien
    'id', // propres à une tablette
    'ok',
  ],
  plan: [],
  reglages: ['pin', 'total', 'on'], // d'anciens champs, retirés à la lecture
};
test('tout champ de l’enfant est dans la copie, ou dans la liste « perdu exprès »', () => {
  const [k] = tablette(1).kids;
  const plein = structuredClone({
    ...k,
    conn: [114],
    rec: {d: jour(26), at: maintenant, ...k.s.mem, s: 0},
    dem: {at: maintenant, ...k.s.mem, s: 0},
    obj: 'Un objectif',
    mots: [{id: 'mot1aaaa', t: 'Bravo', at: 1, lu: 0}],
    s: {...k.s, t: 'Noël', ta: 'الشتاء'},
    pl: [],
  });
  plein.pl = [
    structuredClone({s: {...plein.s, pid: 'planancien'}, d: {}, rec: plein.rec, old: [], dem: plein.dem}),
  ];
  /* Chaque nom que la lecture des données demande, même absent de ce jeu d'essai */
  const lus = {enfant: new Set(), plan: new Set(), reglages: new Set()};
  const espion = (objet, noms) =>
    new Proxy(objet, {
      get(o, nom) {
        if (typeof nom === 'string') noms.add(nom);
        return o[nom];
      },
    });
  const pl = plein.pl.map(p => espion({...p, s: espion(p.s, lus.reglages)}, lus.plan));
  const lu = R.normKid(espion({...plein, s: espion(plein.s, lus.reglages), pl}, lus.enfant), 'k1');
  for (const nom of Object.keys(lu)) lus.enfant.add(nom);
  for (const nom of Object.keys(lu.pl[0])) lus.plan.add(nom);
  for (const nom of [...Object.keys(lu.s), ...Object.keys(R.freshKid().s)]) lus.reglages.add(nom);

  const {enfant: parti} = enLigne({kids: [lu], fam: {malus: {}, defis: {}}, mty: [], mco: {c: 0}}).contenu;
  const oublies = (noms, objet, perdus) => [...noms].filter(n => !(n in objet) && !perdus.includes(n));
  expect(oublies(lus.enfant, parti, PERDU.enfant)).toEqual([]);
  expect(oublies(lus.plan, parti.pl[0], PERDU.plan)).toEqual([]);
  expect(oublies(lus.reglages, parti.s, PERDU.reglages)).toEqual([]);
  /* et ce qui est perdu exprès l'est vraiment */
  for (const nom of PERDU.enfant) expect(parti).not.toHaveProperty(nom);
});
