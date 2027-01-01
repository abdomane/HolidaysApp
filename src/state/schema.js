/* Forme des données : valeurs par défaut et remise d’aplomb de ce qui est lu. */
import {SCN} from '../data/sourates.js';
import {JNAME} from '../data/juz.js';
import {autoKeys, jNames} from '../core/plan-modifs.js';
import {CCOL, THEMES} from '../data/themes.js';
import {ICN} from '../data/icones.js';
import {
  IDEAS,
  COEFS_MALUS,
  IDS,
  LANGUES,
  MAXP,
  MAXT,
  MAXV,
  MAX_BA,
  MAX_HA,
  MAX_MOT,
  MAX_MOTIFS,
  MAX_MOTS,
  MAX_OBJ,
  PIECES_PAR_ETOILE,
} from '../data/programme.js';
import {ICONES_RW, RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
import {HA0} from '../data/habitudes-defaut.js';
import {MAL0} from '../data/malus-defaut.js';
import {HE, HS} from '../data/vacances.config.js';
import {add, iso, okISO, span, today} from '../core/dates.js';
import {figer} from '../core/acquis.js';
import {badgesCumules} from '../core/etoiles.js';
import {okId, rid} from '../core/ids.js';
import {AR} from '../i18n/langue.js';
import {int, obj, rng} from '../core/outils.js';
import {
  booleen,
  choix,
  drapeau,
  entier,
  facultatif,
  nombre,
  shape,
  siPresent,
  tableau,
  tel,
  texte,
  date as dateOu,
} from '../core/normaliser.js';

export {int};

/* Les noms que le parent saisit ont une version française (t) et une arabe (a, facultative) ; k relie un nom
   d'origine (liste par défaut) à sa clé, tant qu'il n'a pas été modifié. */
const champsNom = (defauts, max) => ({
  t: texte(max),
  a: facultatif(texte(max)),
  k: (_, e) => {
    const t = String(e.t || '').slice(0, max),
      d0 = defauts.find(q => q[0] === e.k || q[1] === t || q[2] === t);
    return d0 && (t === d0[1] || t === d0[2]) ? d0[0] : '';
  },
});
function autoName(list, li) {
  const ks = autoKeys(list);
  return ks ? jNames(ks, li === undefined ? (AR() ? 1 : 0) : li) : '';
}
export function freshKid(id = 'k1') {
  const t = today(),
    inH = t <= HE;
  return {
    id,
    gid: rid(12),
    ok: false,
    prix: [],
    pl: [],
    ba: {
      list: BA0.map(([k, f, , c], i) => ({id: 'b' + (i + 1), k, t: f, c})),
      req: [],
      got: [],
      conv: [],
      creq: [],
    },
    ha: {list: HA0.map(([k, f, , c, i], n) => ({id: 'ha' + (n + 1), k, t: f, c, i}))},
    s: {
      pid: rid(8),
      t: '',
      name: '',
      g: 'f',
      theme: 'rasp',
      start: inH ? (t < HS ? HS : t) : t,
      end: inH ? HE : add(t, 13),
      per: 3,
      cdl: 2,
      goal: 3,
      tasks: [...IDS],
      cust: {},
      pcm: {},
      types: {},
      mem: {n: 59, a: 1, b: 24},
      rev: {t: 'Juz Amma', auto: true, l: rng(78, 114).reverse()},
    },
    d: {},
    rec: null,
    old: [],
    bonus: 0,
    seen: null,
    rw: {list: RW0.map(([k, f, , c], i) => ({id: 'r' + (i + 1), k, t: f, c})), req: [], got: []},
  };
}
/* Les catalogues acceptent le double de leur limite : ce qui a été ajouté en même temps sur la tablette et sur le
   téléphone attend une place, sans être effacé (core/reglages.js). Les boutons « Ajouter », eux, s'arrêtent à la limite. */
/* Bonnes actions et pièces d'or : catalogue, déclarations en attente, pièces gagnées, conversions. */
const blocsDePieces = v =>
  Math.round(int(v, PIECES_PAR_ETOILE, 4000, PIECES_PAR_ETOILE) / PIECES_PAR_ETOILE) * PIECES_PAR_ETOILE;
const idDeCatalogue = x => obj(x) && /^[A-Za-z0-9]{1,40}$/.test(x.id);
/* Une bonne action qui vient d'une habitude du jour garde le lien (h) et le jour (jr) ; les autres n'ont ni l'un ni
   l'autre. Une habitude peut valoir 0 pièce, une bonne action non : h le dit, pour la demande comme pour la ligne
   validée. */
const desPieces = df => (v, e) => int(v, e.h ? 0 : 1, 20, df);
const deHabitude = {h: facultatif(texte(40)), jr: facultatif(v => (okISO(v) ? v : ''))};
const ligneBa = (nom, champs, options) =>
  tableau(shape(nom, {id: tel, ...champs}), {garde: x => obj(x) && okId(x.id), ...options});
function normBa(b, f) {
  if (!obj(b)) return f;
  /* une habitude cochée passe aussi par ici : sans HA0, elle perdait sa clé, donc sa traduction */
  const nom = champsNom([...BA0, ...HA0], 60);
  return {
    /* les identifiants du catalogue de départ (b1, b2, b3) sont courts : ils ne passent pas par okId */
    list: Array.isArray(b.list)
      ? ligneBa(
          'bonne action',
          {...nom, c: entier(1, 20, 2)},
          {max: MAX_BA * 2, garde: idDeCatalogue},
        )(b.list)
      : f.list,
    req: ligneBa(
      'bonne action déclarée',
      {...nom, c: desPieces(2), note: texte(100), at: nombre, ...deHabitude},
      {max: 10 + MAX_HA * 3},
    )(b.req),
    got: ligneBa(
      'bonne action validée',
      {...nom, n: desPieces(1), at: nombre, ...deHabitude},
      {max: 3000, derniers: true},
    )(b.got),
    conv: ligneBa('conversion', {p: blocsDePieces, at: nombre}, {max: 500, derniers: true})(b.conv),
    creq: ligneBa('demande de conversion', {p: blocsDePieces, at: nombre}, {max: 10})(b.creq),
  };
}
/* Habitudes du jour : le catalogue de l'enfant (le dessin est un petit texte, un émoji). */
function normHa(h, f) {
  if (!obj(h) || !Array.isArray(h.list)) return f;
  const ligne = shape('habitude', {id: tel, ...champsNom(HA0, 60), c: entier(0, 20, 1), i: texte(8, '⭐')});
  return {list: tableau(ligne, {garde: idDeCatalogue, max: MAX_HA * 2})(h.list)};
}
const sourate = e => int(e.n, 1, 114, 59);
const normRec = shape(
  'récitation',
  {
    d: tel,
    at: nombre,
    n: entier(1, 114, 59),
    a: (v, e) => int(v, 1, SCN[sourate(e) - 1], 1),
    b: (v, e) => {
      const n = sourate(e),
        c = SCN[n - 1];
      return int(v, 1, c, n === 59 ? 24 : c);
    },
    s: siPresent(entier(0, 6, 0)), // jours suivants de récitation, acquis
  },
  {refuse: r => !okISO(r.d)},
);
/* « J'ai récité », en attente du parent, à redemander ou à fêter (core/declaration.js). */
const normDem = shape(
  'déclaration',
  {
    at: nombre,
    n: entier(1, 114, 59),
    a: (v, e) => int(v, 1, SCN[sourate(e) - 1], 1),
    b: (v, e) => int(v, 1, SCN[sourate(e) - 1], SCN[sourate(e) - 1]),
    s: entier(0, 6, 0),
    f: facultatif(v => {
      const jours = (Array.isArray(v) ? v : []).filter(okISO);
      return jours.length && [...new Set(jours)].slice(0, 7);
    }),
    e: facultatif(choix(['non', 'ok'], '')),
  },
  {refuse: r => !(Number(r.at) > 0 && okISO(iso(new Date(Number(r.at)))))},
);
/* Ce qu'une journée passée a rapporté (core/acquis.js) : {e: {tâche: 1}, p: {tâche: pièces}, f}. */
function normAcquis(g) {
  const gains = (o, max) =>
    Object.entries(o)
      .filter(([id]) => IDS.includes(id) || /^c[a-z0-9]{1,16}$/.test(id))
      .map(([id, n]) => [id, int(n, 0, max, 0)]);
  const e = obj(g.e) ? gains(g.e, 1).filter(([, n]) => n) : [], // une étoile à 0 n'en est pas une
    p = obj(g.p) ? gains(g.p, 10) : [];
  return {
    ...(e.length && {e: Object.fromEntries(e)}),
    ...(p.length && {p: Object.fromEntries(p)}),
    ...(g.f && {f: 1}),
  };
}
/* Un enfant : le plan affiché (s, d, rec, old, dem) et, dans pl, ses autres plans de vacances. */
export function normKid(x, id) {
  const k = normProfil(x, id);
  const autres = obj(x) && Array.isArray(x.pl) ? x.pl.filter(p => obj(p) && obj(p.s)) : [];
  k.pl = autres.slice(0, MAXP - 1).map(p => {
    const n = normProfil({...x, s: p.s, d: p.d, rec: p.rec, old: p.old, dem: p.dem}, id);
    return {s: n.s, d: n.d, rec: n.rec, old: n.old, ...(n.dem && {dem: n.dem})};
  });
  const vus = new Set();
  for (const p of [k, ...k.pl]) {
    if (!okId(p.s.pid) || vus.has(p.s.pid)) p.s.pid = rid(8);
    vus.add(p.s.pid);
  }
  return k;
}
/* Les réglages d'un plan : seuls les champs simples ; les autres (dates, sourates, tâches…) sont remis d'aplomb à la main. */
const reglages = shape(
  'plan',
  {
    t: texte(40),
    ta: texte(40),
    per: entier(1, 6, 3),
    cdl: entier(0, 6, 2),
    goal: entier(1, 6, 3),
    name: texte(30),
    g: choix(['m', 'f'], 'f'),
    theme: (v, e) => (Object.hasOwn(THEMES, v) ? v : e.g === 'm' ? 'ocean' : 'rasp'),
  },
  {garder: true},
);
const tacheLibre = shape('tâche libre', {
  t: texte(40, 'Tâche'),
  ic: choix(
    ICN.map(i => i[0]),
    'star',
  ),
  col: choix(Object.keys(CCOL), 'rose'),
  note: booleen,
  lg: choix(LANGUES, ''),
  k: choix(
    IDEAS.map(i => i[0]),
    '',
  ),
});
const recompense = shape(
  'récompense',
  {...champsNom(RW0, 60), c: entier(1, 200, 5), ic: facultatif(choix(ICONES_RW, ''))},
  {garder: true, refuse: v => !v.id},
);
const prixDeDefi = shape('prix', {id: tel, t: texte(60), v: entier(0, 100, 0), at: nombre});
/* Les mots écrits avec une étoile bonus. */
const motsDuBonus = tableau(shape('mot du bonus', {id: tel, t: texte(MAX_MOT), at: nombre, lu: drapeau}), {
  garde: m => obj(m) && okId(m.id) && m.t,
  max: MAX_MOTS,
  derniers: true,
});
/* Les valeurs simples d'un enfant ; les plans, les journées et les récompenses sont remis d'aplomb à part. */
const valeursDeKid = shape('enfant', {
  gid: (v, _, ctx) => (okId(v) && v.length >= 8 ? v : ctx.defaut),
  ok: booleen,
  bonus: entier(0, 999, 0),
  obj: facultatif(texte(MAX_OBJ)),
  seen: v => (Array.isArray(v) ? v : null),
  conn: v =>
    [...new Set(Array.isArray(v) ? v : [])]
      .filter(n => Number.isInteger(n) && n >= 1 && n <= 114)
      .sort((a, b) => b - a),
});
function normProfil(x, id) {
  const f = freshKid(id);
  if (!obj(x) || !obj(x.s)) return f;
  const s = reglages({...f.s, ...x.s});
  s.types = obj(x.s.types) ? {...x.s.types} : {};
  if (!okISO(s.start)) s.start = f.s.start;
  if (!okISO(s.end) || s.end < s.start) s.end = add(s.start, 14);
  if (span(s.start, s.end).length > 62) s.end = add(s.start, 61);
  if (!s.ta) delete s.ta;
  const m = obj(x.s.mem) ? x.s.mem : f.s.mem,
    mn = int(m.n, 1, 114, 59),
    mc = SCN[mn - 1],
    ma = int(m.a, 1, mc, 1);
  s.mem = {n: mn, a: ma, b: int(m.b, ma, Math.min(mc, ma + MAXV - 1), Math.min(mc, ma + MAXV - 1))};
  const r = obj(x.s.rev) ? x.s.rev : f.s.rev,
    rl = (
      Array.isArray(r.l) ? [...new Set(r.l.map(Number).filter(n => n >= 1 && n <= 114))] : f.s.rev.l
    ).sort((a, b) => b - a);
  const rj = Array.isArray(r.j) ? r.j.map(Number).filter(k => JNAME[k]) : autoKeys(rl) || [];
  s.rev = {
    t: String(r.t || 'Révision').slice(0, 40),
    auto: typeof r.auto === 'boolean' ? r.auto : String(r.t || '') === autoName(rl, 0),
    j: rj,
    l: rl,
  };
  const cust = {};
  if (obj(x.s.cust))
    for (const [k, v] of Object.entries(x.s.cust))
      if (/^c[a-z0-9]{1,16}$/.test(k) && obj(v)) cust[k] = tacheLibre(v, {id: k});
  let tasks = Array.isArray(x.s.tasks) ? x.s.tasks : IDS.filter(t => !(obj(x.s.on) && x.s.on[t] === false));
  tasks = [...new Set(tasks)].filter(t => IDS.includes(t) || cust[t]).slice(0, MAXT);
  s.tasks = tasks.length ? tasks : ['h'];
  s.cust = cust;
  /* pièces d'or pour une mission faite hors de la liste du jour : seulement les valeurs différentes de 1 */
  s.pcm = {};
  if (obj(x.s.pcm))
    for (const [k, v] of Object.entries(x.s.pcm))
      if ((IDS.includes(k) || cust[k]) && Number.isInteger(v) && v >= 0 && v <= 10 && v !== 1) s.pcm[k] = v;
  delete s.pin;
  delete s.total;
  delete s.on;
  /* chaque journée garde la liste des tâches et l’objectif d’histoires de ce jour-là : les changer ne recalcule
     pas les jours passés. Une journée d’avant cette règle prend ceux d’aujourd’hui : aucune étoile ne bouge. */
  const dd = obj(x.d) ? x.d : {};
  for (const [k, v] of Object.entries(dd)) {
    if (!okISO(k) || !obj(v)) {
      delete dd[k];
      continue;
    }
    v.tk = Array.isArray(v.tk) ? v.tk.filter(t => IDS.includes(t) || cust[t]) : [...s.tasks];
    v.goal = int(v.goal || s.goal, 1, 6, s.goal);
    if (obj(v.g)) v.g = normAcquis(v.g);
    else delete v.g;
  }
  const rw = obj(x.rw) ? x.rw : f.rw;
  const lst = tableau(recompense, {garde: v => obj(v) && v.id});
  const prix = tableau(prixDeDefi, {garde: p => obj(p) && okId(p.id)})(x.prix);
  const dem = normDem(x.dem),
    simples = valeursDeKid(x, {id, defaut: f.gid}),
    mots = motsDuBonus(x.mots);
  return {
    id,
    gid: simples.gid,
    ok: simples.ok,
    prix,
    s,
    d: dd,
    rec: normRec(x.rec),
    old: (Array.isArray(x.old) ? x.old : []).map(r => normRec(r)).filter(Boolean),
    ...(dem && {dem}),
    bonus: simples.bonus,
    ...(mots.length ? {mots} : {}),
    ...(simples.obj ? {obj: simples.obj} : {}), // « Mon objectif » : une phrase, à l'enfant et non à un plan
    ...(simples.conn.length ? {conn: simples.conn} : {}), // sourates déjà connues, à l'enfant et non à un plan
    seen: simples.seen,
    rw: {list: Array.isArray(rw.list) ? lst(rw.list) : f.rw.list, req: lst(rw.req), got: lst(rw.got)},
    ba: normBa(x.ba, f.ba),
    ha: normHa(x.ha, f.ha),
  };
}
/* Famille : défis, malus et enfants des autres tablettes (cache local de la base en ligne) */
const tableauDe = v => (Array.isArray(v) ? v : obj(v) ? Object.values(v) : []);
const finDeDefi = shape('défi.fin', {
  at: nombre,
  ok: booleen,
  w: v => tableauDe(v).filter(okId),
  cl: v =>
    tableauDe(v)
      .map(tableauDe)
      .filter(c => okId(c[0]))
      .map(c => [c[0], Math.max(0, Math.min(1, Number(c[1]) || 0)), int(c[2], 0, 99999, 0)]),
});
const debutDeDefi = d => (okISO(d.d1) ? d.d1 : today());
const defi = shape(
  'défi',
  {
    id: (_, __, ctx) => ctx.id,
    t: texte(60),
    ty: choix(['c', 'e'], 'c'),
    m: facultatif(choix(IDS, '')), // la seule mission qui compte ; absent : toutes
    d1: (_, d) => debutDeDefi(d),
    d2: (v, d) => (okISO(v) && v >= debutDeDefi(d) ? v : debutDeDefi(d)),
    k: v => [...new Set(tableauDe(v).filter(okId))].slice(0, 8),
    pr: texte(80),
    b: entier(0, 100, 0),
    o: entier(1, 99999, 20),
    u: nombre,
    x: drapeau,
    au: facultatif(drapeau), // créé par une autre famille : il se lit sans se modifier
    fin: v => (obj(v) ? finDeDefi(v, {}) : null),
  },
  {refuse: (_, ctx) => !okId(ctx.id)},
);
const mal = shape(
  'malus',
  {
    id: (_, __, ctx) => ctx.id,
    d: dateOu(today),
    k: choix(
      MAL0.map(m => m[0]),
      '',
    ),
    t: texte(60),
    a: facultatif(texte(60)),
    v: entier(1, 50, 1),
    r: drapeau,
    x: drapeau,
    at: nombre,
    u: nombre,
  },
  {refuse: (_, ctx) => !okId(ctx.id)},
);
export const normDefi = (d, id) => defi(d, {id});
export const normMal = (e, id) => mal(e, {id});
const profilDEnfant = shape('enfant.profil', {
  n: texte(30),
  g: choix(['m', 'f'], 'f'),
  th: choix(Object.keys(THEMES), 'rasp'),
});
/* les scores de l'enfant, jour par jour : [missions faites, missions prévues, journée complète] */
const scoresParJour = v => {
  const j = {};
  if (obj(v))
    for (const [d, x] of Object.entries(v))
      if (okISO(d) && (Array.isArray(x) || obj(x))) {
        const a = Object.values(x);
        j[d] = [int(a[0], 0, 30, 0), int(a[1], 0, 30, 0), a[2] ? 1 : 0];
      }
  return j;
};
/* pour les défis sur une mission : {mission: {jour: quantité, ou 1 si elle est faite}} */
const missionsParJour = v => {
  const m = {};
  for (const id of IDS)
    if (obj(v) && obj(v[id]))
      m[id] = Object.fromEntries(
        Object.entries(v[id])
          .filter(([d]) => okISO(d))
          .map(([d, x]) => [d, int(x, 0, 9999, 0)]),
      );
  return Object.keys(m).length ? m : null;
};
export const normEnf = shape(
  'enfant',
  /* fa : un enfant de la même famille, à qui on peut donner un malus */
  {
    p: v => profilDEnfant(v, {}),
    j: scoresParJour,
    m: facultatif(missionsParJour),
    u: nombre,
    fa: facultatif(drapeau),
  },
  {refuse: e => !obj(e.p)},
);
function normFam(f) {
  const o = {defis: {}, malus: {}, enfants: {}, dirty: {}};
  if (!obj(f)) return o;
  if (obj(f.defis))
    for (const [id, d] of Object.entries(f.defis)) {
      const n = normDefi(d, id);
      if (n) o.defis[id] = n;
    }
  if (obj(f.malus))
    for (const [g, m] of Object.entries(f.malus))
      if (okId(g) && obj(m)) {
        const mm = {};
        for (const [id, e] of Object.entries(m)) {
          const n = normMal(e, id);
          if (n) mm[id] = n;
        }
        o.malus[g] = mm;
      }
  if (obj(f.enfants))
    for (const [g, e] of Object.entries(f.enfants)) {
      const n = normEnf(e);
      if (n && okId(g)) o.enfants[g] = n;
    }
  if (obj(f.dirty))
    for (const [k, v] of Object.entries(f.dirty))
      if (/^(defis|malus|enfants)(\/[A-Za-z0-9]+){1,2}$/.test(k)) o.dirty[k] = v === 'del' ? 'del' : 1;
  if (/^[\w-]{1,40}$/.test(f.ap || '')) o.ap = f.ap; // la liaison qui a rempli ces données (un uuid)
  return o;
}
/* Enlève de fam ce qui vient d'autres tablettes que celle des enfants gids, et prépare le reste à repartir. */
export function detacher(fam, gids) {
  const ici = new Set(gids);
  fam.enfants = {};
  delete fam.ap;
  for (const [id, d] of Object.entries(fam.defis))
    if (d.au || d.k.some(g => !ici.has(g))) delete fam.defis[id];
  for (const g of Object.keys(fam.malus)) if (!ici.has(g)) delete fam.malus[g];
  fam.dirty = {};
  for (const id of Object.keys(fam.defis)) fam.dirty['defis/' + id] = 1;
  for (const [g, m] of Object.entries(fam.malus))
    for (const id of Object.keys(m)) fam.dirty[`malus/${g}/${id}`] = 1;
  return fam;
}
const motif = shape('motif de malus', {
  id: v => String(v).slice(0, 20),
  ...champsNom(MAL0, 50),
  v: entier(1, 20, 2),
});
const normMty = a =>
  tableau(motif, {garde: m => obj(m) && m.id, max: MAX_MOTIFS})(
    Array.isArray(a) ? a : MAL0.map(([k, f, , v], i) => ({id: 'm' + (i + 1), k, t: f, v})),
  );
/* Le coefficient des malus, réglé par le parent pour toute la famille. u : quand, pour que le dernier réglage gagne
   entre les tablettes. */
const coefficient = shape('coefficient des malus', {c: choix(COEFS_MALUS, 0), u: nombre});
export const normCoef = v => coefficient(v) || {c: 0, u: 0};
export const freshStore = () => ({
  v: 4,
  lang: 'fr',
  deco: 'auto',
  pin: '',
  cur: 'k1',
  kids: [freshKid('k1')],
  fam: normFam(null),
  mty: normMty(null),
  mco: normCoef(null),
});
/* La langue, le décor de la période, le code parent et l'enfant affiché de la tablette. */
const reglagesDeTablette = shape('tablette', {
  lang: choix(['fr', 'ar'], 'fr'),
  deco: v => (/^[a-z][a-z0-9]{1,19}$/.test(v || '') ? v : 'auto'), // un décor inconnu vaut « auto » : voir core/periodes.js
  pin: v => (/^\d{4}$/.test(v || '') ? v : ''),
  cur: (v, _, ctx) => (ctx.kids.some(k => k.id === v) ? v : ctx.kids[0].id),
});
export function normStore(x) {
  if (!obj(x) || !Array.isArray(x.kids) || !x.kids.length) return freshStore();
  const ids = new Set(),
    gids = new Set(),
    kids = x.kids
      .filter(obj)
      .slice(0, 8)
      .map((k, i) => {
        let id = String(k.id || 'k' + (i + 1)).slice(0, 20);
        if (ids.has(id)) id += '-' + i;
        ids.add(id);
        const n = normKid(k, id);
        if (gids.has(n.gid)) n.gid = rid(12);
        gids.add(n.gid);
        return n;
      });
  if (!kids.length) return freshStore(); // aucun enfant lisible : on repart d'un profil vierge
  /* Avant la version 3, les badges des familles de plans n'existaient pas : ce qui est déjà acquis ne fête rien. */
  if (!(Number(x.v) >= 3))
    for (const k of kids)
      if (Array.isArray(k.seen))
        k.seen = [
          ...new Set([
            ...k.seen,
            ...badgesCumules(k)
              .filter(b => b.ok)
              .map(b => b.id),
          ]),
        ];
  /* Avant la version 4, le passé se recalculait : il garde le total du jour de la mise à jour. */
  for (const k of kids) figer(k, today(), !(Number(x.v) >= 4));
  const tablette = reglagesDeTablette(x, {kids}),
    fam = normFam(x.fam);
  return {
    v: 4,
    lang: tablette.lang,
    deco: tablette.deco,
    pin: tablette.pin,
    cur: tablette.cur,
    kids,
    fam,
    mty: normMty(x.mty),
    mco: normCoef(x.mco),
  };
}
export const migrate = v1 =>
  normStore({v: 2, pin: v1 && v1.s && v1.s.pin, cur: 'k1', kids: [{...v1, id: 'k1'}]});
