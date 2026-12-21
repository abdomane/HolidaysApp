// Données abîmées fabriquées : un jeu complet, puis des variantes où UNE valeur est remplacée par une valeur étrange.
// Aucune donnée réelle : tout vient des constructeurs de tests/fixtures/jeux.js.
import {createHash} from 'node:crypto';
import {defi, enCours, enfant, jour, journee, malus} from '../fixtures/jeux.js';

/* Un jeu qui utilise toutes les parties du format : plans, pièces d'or, récompenses, défis, malus, famille. */
export function riche() {
  const jeu = enCours();
  const k = jeu.kids[0];
  const autre = enfant('k2', 'Enfant C', {jours: {[jour(19)]: journee()}});
  const ancien = enfant('kx', 'Enfant B', {
    reglages: {start: jour(1), end: jour(10), pid: 'plananc1', t: 'Automne', ta: 'الخريف'},
  });
  k.pl = [{s: ancien.s, d: {[jour(2)]: journee()}, rec: {d: jour(9), at: 1, n: 112, a: 1, b: 4}, old: []}];
  k.s.pcm = {e: 3, a: 0};
  k.s.t = 'Hiver';
  k.s.ta = 'الشتاء';
  k.s.cust.csport.lg = 'fr';
  k.s.cust.csport.k = 'sport';
  k.prix = [{id: 'prixancien1', t: 'Défi passé', v: 5, at: 1}];
  k.seen = ['perle1'];
  k.rw = {
    list: [{id: 'r1', k: '', t: 'Dessert', a: 'حلوى', c: 6}],
    req: [{id: 'q1aaaaaa', rid: 'r1', k: '', t: 'Histoire', c: 6, at: 1}],
    got: [{id: 'q0aaaaaa', k: '', t: 'Dessert', c: 8, at: 1}],
  };
  k.ba = {
    list: [{id: 'b1', k: 'coran', t: 'Lire le Coran', c: 2}],
    req: [{id: 'qb1aaaaaa', t: 'Aider', a: 'مساعدة', k: '', c: 2, note: 'chez mamie', at: 1}],
    got: [{id: 'gb1aaaaaa', t: 'Lire le Coran', k: 'coran', n: 3, at: 1}],
    conv: [{id: 'cv1aaaaaa', p: 4, at: 1}],
    creq: [{id: 'cq1aaaaaa', p: 8, at: 1}],
  };
  jeu.kids.push(autre);
  jeu.sync = {url: 'https://exemple-test.firebaseio.com', fam: 'abcdefghijklmnopqrstuvwx', last: 5};
  jeu.mty = [
    {id: 'm1', k: 'priere', t: 'Prière oubliée', v: 2},
    {id: 'm2', k: '', t: 'Mal rangé', a: 'غير مرتب', v: 3},
  ];
  const ailleurs = 'GIDAILLEURS1';
  jeu.fam = {
    defis: {
      defiequite01: defi('defiequite01', 'c', [k.gid, ailleurs], {
        fin: {
          at: 1,
          ok: true,
          w: [k.gid],
          cl: [
            [k.gid, 0.5, 3],
            [ailleurs, 0.25, 1],
          ],
        },
      }),
      defiequipe01: defi('defiequipe01', 'e', [k.gid], {o: 6}),
    },
    enfants: {
      [ailleurs]: {
        p: {n: 'Cousin', g: 'm', th: 'ocean'},
        j: {[jour(19)]: [5, 5, 1], [jour(20)]: [4, 5, 0]},
        u: 1,
      },
    },
    malus: {
      [k.gid]: {
        mal0000001: malus('mal0000001', 3),
        mal0000002: {...malus('mal0000002', 5, 1), k: 'priere', a: 'شجار'},
      },
    },
    dirty: {'defis/defiequite01': 1, [`malus/${k.gid}/mal0000001`]: 'del'},
  };
  jeu.v = 3;
  return jeu;
}

const ETRANGES = [
  null,
  '',
  'x',
  'x'.repeat(200),
  -5,
  0,
  1.5,
  1e12,
  true,
  false,
  {},
  [],
  [1, 2],
  {a: 1},
  '2026-13-45',
  '<img src=x onerror=alert(1)>',
];

/* Une forme de chemin : les indices, les dates et les identifiants sont remplacés, pour n'en garder qu'un exemple. */
const forme = chemin =>
  chemin
    .map(c =>
      typeof c === 'number'
        ? '#'
        : /^\d{4}-\d{2}-\d{2}$/.test(c)
          ? 'date'
          : /^[A-Za-z0-9]{8,}$/.test(c)
            ? 'id'
            : c,
    )
    .join('.');

function chemins(v, courant = [], sortie = []) {
  sortie.push(courant);
  if (Array.isArray(v)) v.forEach((x, i) => chemins(x, [...courant, i], sortie));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) chemins(x, [...courant, k], sortie);
  return sortie;
}

function remplacer(racine, chemin, valeur) {
  const copie = structuredClone(racine);
  let o = copie;
  for (const c of chemin.slice(0, -1)) o = o[c];
  const dernier = chemin[chemin.length - 1];
  if (valeur === undefined) {
    if (Array.isArray(o)) o.splice(dernier, 1);
    else Reflect.deleteProperty(o, dernier);
  } else o[dernier] = valeur;
  return copie;
}

/* Les variantes : une valeur de chaque forme de chemin remplacée par chaque valeur étrange, ou retirée. */
export function* variantes(base = riche()) {
  const vus = new Set();
  for (const chemin of chemins(base)) {
    if (!chemin.length) continue;
    const f = forme(chemin);
    if (vus.has(f)) continue;
    vus.add(f);
    for (const v of [...ETRANGES, undefined])
      yield {chemin: chemin.join('.'), valeur: v, donnees: remplacer(base, chemin, v)};
  }
}

export const empreinte = textes => createHash('sha256').update(textes.join('\n')).digest('hex').slice(0, 16);
