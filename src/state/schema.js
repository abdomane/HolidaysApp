/* Forme des données : valeurs par défaut et remise d’aplomb de ce qui est lu. */
import {SCN} from '../data/sourates.js';
import {JNAME, JUZ} from '../data/juz.js';
import {CCOL, THEMES} from '../data/themes.js';
import {ICN} from '../data/icones.js';
import {IDEAS, IDS, LANGUES, MAXP, MAXT, MAXV, MAX_BA, PIECES_PAR_ETOILE} from '../data/programme.js';
import {RW0} from '../data/recompenses-defaut.js';
import {BA0} from '../data/bonnes-actions-defaut.js';
import {MAL0} from '../data/malus-defaut.js';
import {HE, HS} from '../data/vacances.config.js';
import {add, okISO, span, today} from '../core/dates.js';
import {badgesCumules} from '../core/etoiles.js';
import {okId, rid} from '../core/ids.js';
import {AR} from '../i18n/langue.js';
import {obj, rng} from '../core/outils.js';

export const int = (v, lo, hi, df) => {
  v = Math.round(Number(v));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : df;
};
export function autoKeys(list) {
  const inc = JUZ.filter(j => rng(j[3], j[4]).every(n => list.includes(n))),
    cnt = inc.reduce((a, j) => a + j[4] - j[3] + 1, 0);
  return inc.length && cnt === list.length ? inc.map(j => j[0]) : null;
}
export const jNames = (ks, k) => ks.map(x => JNAME[x][k]).join(k ? ' و' : ' et ');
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
      list: BA0.map(([k, f, a, c], i) => ({id: 'b' + (i + 1), k, t: f, c})),
      req: [],
      got: [],
      conv: [],
      creq: [],
    },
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
    rw: {list: RW0.map(([k, f, a, c], i) => ({id: 'r' + (i + 1), k, t: f, c})), req: [], got: []},
  };
}
/* Bonnes actions et pièces d'or : catalogue, déclarations en attente, pièces gagnées, conversions. */
function normBa(b, f) {
  if (!obj(b)) return f;
  const tab = a => (Array.isArray(a) ? a.filter(x => obj(x) && okId(x.id)) : []);
  const nom = (x, max) => {
    const t = String(x.t || '').slice(0, max),
      a = String(x.a || '').slice(0, max),
      d0 = BA0.find(q => q[0] === x.k || q[1] === t || q[2] === t);
    return {t, ...(a ? {a} : {}), k: d0 && (t === d0[1] || t === d0[2]) ? d0[0] : ''};
  };
  return {
    list: Array.isArray(b.list)
      ? tab(b.list)
          .slice(0, MAX_BA)
          .map(x => ({id: x.id, ...nom(x, 60), c: int(x.c, 1, 20, 2)}))
      : f.list,
    req: tab(b.req)
      .slice(0, 10)
      .map(x => ({
        id: x.id,
        ...nom(x, 60),
        c: int(x.c, 1, 20, 2),
        note: String(x.note || '').slice(0, 100),
        at: Number(x.at) || 0,
      })),
    got: tab(b.got)
      .slice(-500)
      .map(x => ({id: x.id, ...nom(x, 60), n: int(x.n, 1, 20, 1), at: Number(x.at) || 0})),
    conv: tab(b.conv)
      .slice(-500)
      .map(x => ({
        id: x.id,
        p:
          Math.round(int(x.p, PIECES_PAR_ETOILE, 4000, PIECES_PAR_ETOILE) / PIECES_PAR_ETOILE) *
          PIECES_PAR_ETOILE,
        at: Number(x.at) || 0,
      })),
    creq: tab(b.creq)
      .slice(0, 10)
      .map(x => ({
        id: x.id,
        p:
          Math.round(int(x.p, PIECES_PAR_ETOILE, 4000, PIECES_PAR_ETOILE) / PIECES_PAR_ETOILE) *
          PIECES_PAR_ETOILE,
        at: Number(x.at) || 0,
      })),
  };
}
function normRec(r) {
  if (!obj(r) || !okISO(r.d)) return null;
  const n = int(r.n, 1, 114, 59),
    c = SCN[n - 1];
  return {d: r.d, at: Number(r.at) || 0, n, a: int(r.a, 1, c, 1), b: int(r.b, 1, c, n === 59 ? 24 : c)};
}
/* Un enfant : le plan affiché (s, d, rec, old) et, dans pl, ses autres plans de vacances. */
export function normKid(x, id) {
  const k = normProfil(x, id);
  const autres = obj(x) && Array.isArray(x.pl) ? x.pl.filter(p => obj(p) && obj(p.s)) : [];
  k.pl = autres.slice(0, MAXP - 1).map(p => {
    const n = normProfil({...x, s: p.s, d: p.d, rec: p.rec, old: p.old}, id);
    return {s: n.s, d: n.d, rec: n.rec, old: n.old};
  });
  const vus = new Set();
  for (const p of [k, ...k.pl]) {
    if (!okId(p.s.pid) || vus.has(p.s.pid)) p.s.pid = rid(8);
    vus.add(p.s.pid);
  }
  return k;
}
function normProfil(x, id) {
  const f = freshKid(id);
  if (!obj(x) || !obj(x.s)) return f;
  const s = {...f.s, ...x.s};
  s.types = obj(x.s.types) ? {...x.s.types} : {};
  if (!okISO(s.start)) s.start = f.s.start;
  if (!okISO(s.end) || s.end < s.start) s.end = add(s.start, 14);
  if (span(s.start, s.end).length > 62) s.end = add(s.start, 61);
  s.t = String(s.t || '').slice(0, 40);
  s.ta = String(s.ta || '').slice(0, 40);
  if (!s.ta) delete s.ta;
  s.per = int(s.per, 1, 6, 3);
  s.cdl = int(s.cdl, 0, 6, 2);
  s.goal = int(s.goal, 1, 6, 3);
  s.name = String(s.name || '').slice(0, 30);
  s.g = s.g === 'm' ? 'm' : 'f';
  if (!THEMES[s.theme]) s.theme = s.g === 'm' ? 'ocean' : 'rasp';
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
      if (/^c[a-z0-9]{1,16}$/.test(k) && obj(v))
        cust[k] = {
          t: String(v.t || '').slice(0, 40) || 'Tâche',
          ic: ICN.some(i => i[0] === v.ic) ? v.ic : 'star',
          col: CCOL[v.col] ? v.col : 'rose',
          note: !!v.note,
          lg: LANGUES.includes(v.lg) ? v.lg : '',
          k: IDEAS.some(i => i[0] === v.k) ? v.k : '',
        };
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
  /* chaque journée garde la liste des tâches de ce jour-là : ajouter une tâche ne retire pas d’étoiles passées */
  const dd = obj(x.d) ? x.d : {};
  for (const [k, v] of Object.entries(dd)) {
    if (!okISO(k) || !obj(v)) {
      delete dd[k];
      continue;
    }
    v.tk = Array.isArray(v.tk) ? v.tk.filter(t => IDS.includes(t) || cust[t]) : [...s.tasks];
  }
  const rw = obj(x.rw) ? x.rw : f.rw;
  const lst = a =>
    (Array.isArray(a) ? a : [])
      .filter(v => obj(v) && v.id)
      .map(v => {
        const t = String(v.t || '').slice(0, 60),
          a = String(v.a || '').slice(0, 60),
          d0 = RW0.find(q => q[0] === v.k || q[1] === t || q[2] === t);
        return {
          ...v,
          t,
          ...(a ? {a} : {}),
          k: d0 && (t === d0[1] || t === d0[2]) ? d0[0] : '',
          c: int(v.c, 1, 200, 5),
        };
      });
  const prix = (Array.isArray(x.prix) ? x.prix : [])
    .filter(p => obj(p) && okId(p.id))
    .map(p => ({id: p.id, t: String(p.t || '').slice(0, 60), v: int(p.v, 0, 100, 0), at: Number(p.at) || 0}));
  return {
    id,
    gid: okId(x.gid) && x.gid.length >= 8 ? x.gid : f.gid,
    ok: !!x.ok,
    prix,
    s,
    d: dd,
    rec: normRec(x.rec),
    old: (Array.isArray(x.old) ? x.old : []).map(normRec).filter(Boolean),
    bonus: int(x.bonus, 0, 999, 0),
    seen: Array.isArray(x.seen) ? x.seen : null,
    rw: {list: Array.isArray(rw.list) ? lst(rw.list) : f.rw.list, req: lst(rw.req), got: lst(rw.got)},
    ba: normBa(x.ba, f.ba),
  };
}
/* Famille : défis, malus et enfants des autres tablettes (cache local de la base en ligne) */
export function normDefi(d, id) {
  if (!obj(d) || !okId(id)) return null;
  const ty = d.ty === 'e' ? 'e' : 'c',
    d1 = okISO(d.d1) ? d.d1 : today(),
    d2 = okISO(d.d2) && d.d2 >= d1 ? d.d2 : d1;
  const arr = v => (Array.isArray(v) ? v : obj(v) ? Object.values(v) : []);
  const fin = obj(d.fin)
    ? {
        at: Number(d.fin.at) || 0,
        ok: !!d.fin.ok,
        w: arr(d.fin.w).filter(okId),
        cl: arr(d.fin.cl)
          .map(arr)
          .filter(c => okId(c[0]))
          .map(c => [c[0], Math.max(0, Math.min(1, Number(c[1]) || 0)), int(c[2], 0, 999, 0)]),
      }
    : null;
  return {
    id,
    t: String(d.t || '').slice(0, 60),
    ty,
    d1,
    d2,
    k: [...new Set(arr(d.k).filter(okId))].slice(0, 8),
    pr: String(d.pr || '').slice(0, 80),
    b: int(d.b, 0, 100, 0),
    o: int(d.o, 1, 999, 20),
    u: Number(d.u) || 0,
    x: d.x ? 1 : 0,
    fin,
  };
}
export function normMal(e, id) {
  if (!obj(e) || !okId(id)) return null;
  return {
    id,
    d: okISO(e.d) ? e.d : today(),
    k: MAL0.some(m => m[0] === e.k) ? e.k : '',
    t: String(e.t || '').slice(0, 60),
    ...(e.a ? {a: String(e.a).slice(0, 60)} : {}),
    v: int(e.v, 1, 50, 1),
    r: e.r ? 1 : 0,
    x: e.x ? 1 : 0,
    at: Number(e.at) || 0,
    u: Number(e.u) || 0,
  };
}
export function normEnf(e) {
  if (!obj(e) || !obj(e.p)) return null;
  const j = {};
  if (obj(e.j))
    for (const [d, v] of Object.entries(e.j))
      if (okISO(d) && (Array.isArray(v) || obj(v))) {
        const a = Object.values(v);
        j[d] = [int(a[0], 0, 30, 0), int(a[1], 0, 30, 0), a[2] ? 1 : 0];
      }
  return {
    p: {
      n: String(e.p.n || '').slice(0, 30),
      g: e.p.g === 'm' ? 'm' : 'f',
      th: THEMES[e.p.th] ? e.p.th : 'rasp',
    },
    j,
    u: Number(e.u) || 0,
  };
}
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
  return o;
}
export const okUrl = u =>
  /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(u) ||
  (/^(127\.0\.0\.1|localhost)$/.test(location.hostname) && /^http:\/\/127\.0\.0\.1:\d+$/.test(u));
function normSync(s) {
  if (!obj(s)) return null;
  const url = String(s.url || '')
    .trim()
    .replace(/\/+$/, '');
  return okUrl(url) && /^[A-Za-z0-9]{20,40}$/.test(s.fam || '')
    ? {url, fam: s.fam, last: Number(s.last) || 0}
    : null;
}
const normMty = a =>
  (Array.isArray(a) ? a : MAL0.map(([k, f, , v], i) => ({id: 'm' + (i + 1), k, t: f, v})))
    .filter(m => obj(m) && m.id)
    .slice(0, 12)
    .map(m => {
      const t = String(m.t || '').slice(0, 50),
        a = String(m.a || '').slice(0, 50),
        d0 = MAL0.find(q => q[0] === m.k || q[1] === t || q[2] === t);
      return {
        id: String(m.id).slice(0, 20),
        k: d0 && (t === d0[1] || t === d0[2]) ? d0[0] : '',
        t,
        ...(a ? {a} : {}),
        v: int(m.v, 1, 20, 2),
      };
    });
export const freshStore = () => ({
  v: 3,
  lang: 'fr',
  pin: '',
  cur: 'k1',
  kids: [freshKid('k1')],
  fam: normFam(null),
  sync: null,
  mty: normMty(null),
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
  return {
    v: 3,
    lang: x.lang === 'ar' ? 'ar' : 'fr',
    pin: /^\d{4}$/.test(x.pin || '') ? x.pin : '',
    cur: kids.some(k => k.id === x.cur) ? x.cur : kids[0].id,
    kids,
    fam: normFam(x.fam),
    sync: normSync(x.sync),
    mty: normMty(x.mty),
  };
}
export const migrate = v1 =>
  normStore({v: 2, pin: v1 && v1.s && v1.s.pin, cur: 'k1', kids: [{...v1, id: 'k1'}]});
