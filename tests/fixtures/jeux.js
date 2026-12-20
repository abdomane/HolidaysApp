// Jeux de données fabriqués. Aucune donnée réelle ne doit entrer ici.
export const AUJOURDHUI = '2026-12-24';
export const INSTANT = Date.parse(`${AUJOURDHUI}T10:00:00+01:00`);

export const jour = n => `2026-12-${String(n).padStart(2, '0')}`;
const JUZ_AMMA = Array.from({length: 37}, (_, i) => 114 - i);
const TACHES = ['h', 'j', 'l', 'e', 'a'];

export function journee({versets = 3, sourates = 3, histoires = 3, pages = 1, anglais = true} = {}) {
  const x = {};
  if (versets) x.h = {n: versets, at: INSTANT, p: '59:1'};
  if (sourates) x.j = JUZ_AMMA.slice(0, sourates);
  if (histoires) x.l = Array.from({length: histoires}, (_, i) => ({t: `Histoire ${i + 1}`, at: INSTANT}));
  if (pages) x.e = {p: pages, b: 'Cahier'};
  if (anglais) x.a = {k: ['voc'], m: 20, n: 'colours'};
  return x;
}

export function enfant(id, nom, {reglages = {}, jours = {}, ...reste} = {}) {
  return {
    id,
    gid: `GIDTEST${id.padStart(5, '0')}`,
    ok: true,
    prix: [],
    s: {
      name: nom,
      g: 'f',
      theme: 'rasp',
      start: jour(19),
      end: '2027-01-03',
      per: 3,
      cdl: 2,
      goal: 3,
      tasks: [...TACHES],
      cust: {},
      types: {},
      mem: {n: 59, a: 1, b: 24},
      rev: {t: 'Juz Amma', auto: true, l: [...JUZ_AMMA]},
      ...reglages,
    },
    d: jours,
    rec: null,
    old: [],
    bonus: 0,
    seen: [],
    rw: {list: [{id: 'r1', t: 'Dessert', c: 6}], req: [], got: []},
    ...reste,
  };
}

export const famille = (kids, plus = {}) => ({
  v: 2,
  lang: 'fr',
  pin: '1234',
  cur: kids[0].id,
  kids,
  ...plus,
});

export const debutante = () => famille([enfant('k1', 'Enfant A', {reglages: {start: AUJOURDHUI}})]);

export const malus = (id, v, r = 0) => ({id, d: jour(22), k: '', t: 'Motif', v, r, x: 0, at: 1, u: 1});

export function enCours() {
  const a = enfant('k1', 'Enfant B', {
    reglages: {
      tasks: [...TACHES, 'csport'],
      cust: {csport: {t: 'Sport', ic: 'ball', col: 'rose', note: false, k: ''}},
      types: {[jour(21)]: 'c', [jour(22)]: 'd', [jour(23)]: 'r', [jour(28)]: 'r'},
    },
    jours: {
      [jour(19)]: {...journee(), x: {csport: {k: true}}, tk: [...TACHES, 'csport']},
      [jour(20)]: {...journee({versets: 2, anglais: false}), tk: [...TACHES]},
      [jour(21)]: {...journee(), tk: [...TACHES]},
      // Mission « écriture » faite alors qu'elle n'est pas dans la liste du jour.
      [jour(22)]: {...journee({versets: 0, histoires: 1}), tk: ['h', 'j']},
      [jour(24)]: {...journee({sourates: 0}), tk: [...TACHES, 'csport']},
    },
    rec: {d: jour(23), at: INSTANT, n: 59, a: 1, b: 24},
    old: [{d: jour(20), at: INSTANT, n: 112, a: 1, b: 4}],
    bonus: 4,
    prix: [{id: 'prixancien1', t: 'Défi passé', v: 5, at: INSTANT}],
    rw: {
      list: [{id: 'r1', t: 'Dessert', c: 6}],
      req: [{id: 'q1', t: 'Histoire', c: 6, at: INSTANT}],
      got: [{id: 'q0', t: 'Dessert', c: 8, at: INSTANT}],
    },
  });
  const fam = {malus: {[a.gid]: {mal0000001: malus('mal0000001', 3), mal0000002: malus('mal0000002', 5, 1)}}};
  return famille([a], {fam});
}

export const defi = (id, ty, gids, plus = {}) => ({
  id,
  t: `Défi ${id}`,
  ty,
  d1: jour(19),
  d2: jour(28),
  k: gids,
  pr: 'Sortie',
  b: 5,
  o: 10,
  u: 1,
  x: 0,
  fin: null,
  ...plus,
});

export function grandeFamille() {
  const kids = Array.from({length: 8}, (_, i) => {
    const jours = {};
    for (let d = 19; d <= 24; d++) {
      // Motif régulier mais différent pour chaque enfant : les classements se départagent.
      const rang = (d + i) % (i + 2);
      jours[jour(d)] = journee({
        versets: rang === 0 ? 0 : 1 + (i % 3),
        sourates: (d + i) % 3 === 0 ? 0 : 3,
        histoires: i % 4 === 0 ? 1 : 3,
        pages: rang === 1 ? 0 : 1,
        anglais: (d * (i + 1)) % 5 !== 0,
      });
    }
    return enfant(`k${i + 1}`, `Enfant ${i + 1}`, {reglages: {end: jour(31)}, jours});
  });
  const gids = kids.map(k => k.gid);
  const ailleurs = 'GIDAILLEURS1';
  const defis = {
    defiequite01: defi('defiequite01', 'c', [...gids.slice(0, 7), ailleurs]),
    defiequipe01: defi('defiequipe01', 'e', gids.slice(0, 4), {o: 6}),
  };
  const enfants = {
    [ailleurs]: {
      p: {n: 'Cousin', g: 'm', th: 'ocean'},
      j: {[jour(19)]: [5, 5, 1], [jour(20)]: [4, 5, 0]},
      u: 1,
    },
  };
  return famille(kids, {fam: {defis, enfants}});
}

export const JEUX = {debutante, enCours, grandeFamille};
