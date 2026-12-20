import {QR} from './vendor/qr.js';
import {SFR, SAR, SCN} from './data/sourates.js';
import {JUZ, JNAME} from './data/juz.js';
import {THEMES, CCOL} from './data/themes.js';
import {I, ICN} from './data/icones.js';
import {IDS, MAXT, MAXV, EN, MINS, TYPES, IDEAS} from './data/programme.js';
import {RW0} from './data/recompenses-defaut.js';
import {MAL0} from './data/malus-defaut.js';
import {FB_RULES} from './data/regles-firebase.js';
import {HS, HE} from './data/vacances.config.js';

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const NB = '\u00a0';
const pl = (n, a, b) => (n > 1 ? b : a);
const f1 = v => (Math.round(v * 10) / 10).toString();
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const wj = s => String(s).replace(/-/g, '-\u2060');
const rng = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
const rid = (n = 12, strict = false) => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', r = new Uint32Array(n); try { crypto.getRandomValues(r); } catch (e) { if (strict) throw e; for (let i = 0; i < n; i++) r[i] = Math.floor(Math.random() * 4294967295); } let s = ''; for (let i = 0; i < n; i++) s += a[r[i] % a.length]; return s; };
const okId = s => typeof s === 'string' && /^[A-Za-z0-9]{4,40}$/.test(s);

/* ---------- Langue : français ou arabe ---------- */
const AR = () => store.lang === 'ar';
const L = (f, a) => (store.lang === 'ar' ? a : f);
const G = (f, m) => (st.s.g === 'm' ? m : f);
/* nom : [fr singulier, fr pluriel, ar 1, ar 2, ar 2 après verbe ou préposition, ar 3 à 10, ar 11 et plus] */
const NOUN = {
  v: ['verset', 'versets', 'آية واحدة', 'آيتان', 'آيتين', 'آيات', 'آية'],
  s: ['sourate', 'sourates', 'سورة واحدة', 'سورتان', 'سورتين', 'سور', 'سورة'],
  st: ['étoile', 'étoiles', 'نجمة واحدة', 'نجمتان', 'نجمتين', 'نجوم', 'نجمة'],
  m: ['mission', 'missions', 'مهمة واحدة', 'مهمتان', 'مهمتين', 'مهام', 'مهمة'],
  h: ['histoire', 'histoires', 'قصة واحدة', 'قصتان', 'قصتين', 'قصص', 'قصة'],
  p: ['page', 'pages', 'صفحة واحدة', 'صفحتان', 'صفحتين', 'صفحات', 'صفحة'],
  d: ['jour', 'jours', 'يوم واحد', 'يومان', 'يومين', 'أيام', 'يومًا'],
  mn: ['minute', 'minutes', 'دقيقة واحدة', 'دقيقتان', 'دقيقتين', 'دقائق', 'دقيقة'],
  k: ['enfant', 'enfants', 'طفل واحد', 'طفلان', 'طفلين', 'أطفال', 'طفلًا'],
  f: ['fleur', 'fleurs', 'زهرة واحدة', 'زهرتان', 'زهرتين', 'زهرات', 'زهرة']
};
const N = (n, k, obl) => {
  const w = NOUN[k];
  if (!AR()) return `${n} ${n > 1 ? w[1] : w[0]}`;
  if (n === 1) return w[2];
  if (n === 2) return obl ? w[4] : w[3];
  if (n >= 3 && n <= 10) return `${n} ${w[5]}`;
  return `${n} ${n === 0 && k === 'd' ? 'يوم' : w[6]}`;
};
const STAT = {
  jt: ['Mon jardin des vacances', 'حديقة عطلتي'], js: ['Une fleur par jour. Quand toutes les missions sont faites, elle fleurit.', 'زهرة لكل يوم. عندما تُنجَز كل المهام، تتفتّح.'],
  et: ['Mes étoiles', 'نجومي'], e1: ['pour chaque mission faite', 'لكل مهمة منجزة'], e2: ['quand ta fleur du jour fleurit', 'عندما تتفتّح زهرة يومك'], e3: ['pour la récitation de ta sourate', 'لتسميع سورتك'], e4: ['des bonus de Papa ou Maman', 'مكافآت من بابا أو ماما'],
  rwt: ['Mes récompenses', 'مكافآتي'], bgt: ['Mes badges', 'شاراتي'],
  pt: ['Espace parent', 'ركن الوالدين'], lock: ['Verrouiller', 'قفل'],
  jk: ['Enfants', 'الأطفال'], jtk: ['Tâches', 'المهام'], jp: ['Planning', 'البرنامج'], jso: ['Sourates', 'السور'], jr: ['Récompenses', 'المكافآت'], jb: ['Bilan', 'الحصيلة'], jst: ['Réglages', 'الإعدادات'], jsv: ['Sauvegarde', 'النسخ الاحتياطي'],
  n1: ['Missions', 'مهامي'], n2: ['Sourate', 'سورتي'], n3: ['Jardin', 'حديقتي'], n4: ['Étoiles', 'نجومي'], n5: ['Parent', 'الوالدان'], n6: ['Défis', 'تحدياتي'],
  dt: ['Mes défis', 'تحدياتي'], e5: ['quand Papa ou Maman donne un malus', 'عندما يعطيك بابا أو ماما خصمًا'],
  jm: ['Malus', 'الخصومات'], jd: ['Défis', 'التحديات'], jf: ['Famille', 'العائلة']
};
const STATA = {nav: ['Écrans', 'الشاشات'], close: ['Fermer', 'إغلاق'], stars: ['Mes étoiles', 'نجومي']};

/* ---------- Dates locales (jamais toISOString) ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const span = (a, b) => { const o = []; for (let d = a; d <= b && o.length < 92; d = add(d, 1)) o.push(d); return o; };
const dow = s => parse(s).getDay();
const fmt = (s, o) => parse(s).toLocaleDateString(AR() ? 'ar-u-nu-latn' : 'fr-FR', o);
const up1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const dLong = s => up1(fmt(s, {weekday: 'long', day: 'numeric', month: 'long'}));
const dLow = s => fmt(s, {weekday: 'long', day: 'numeric', month: 'long'});
const dShort = s => up1(fmt(s, {weekday: 'short', day: 'numeric', month: 'short'}));
const dWeek = s => up1(fmt(s, {weekday: 'short'}));
const okISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(parse(s).getTime());
const isFramed = () => { try { return window.top !== window.self; } catch (e) { return true; } };
const isApp = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };

/* ---------- Contenu ---------- */
const KEY = 'mesVacances.v2', KEY1 = 'mesVacances.v1';
const sName = n => (AR() ? SAR[n - 1] : wj(SFR[n - 1]));
const enL = k => { const e = EN.find(x => x[0] === k); return e ? L(e[1], e[2]) : ''; };
const VIEWS = ['aujourdhui', 'hashr', 'jardin', 'tresor', 'defis', 'parent'];
/* une couleur que les tâches actives n'utilisent pas encore, pour que chaque pétale reste reconnaissable */
const freeCol = pref => { const u = new Set(st.s.tasks.map(tColor)), order = [pref, 'prune', 'turq', 'indigo', 'lime', 'ambre', ...Object.keys(CCOL)]; return order.find(k => k && CCOL[k] && !u.has(CCOL[k][0])) || pref || 'rose'; };

const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[k] || I.star}</svg>`;
const spk = (x, y, s, c) => `<path fill="${c}" d="M${f1(x)} ${f1(y - s)}L${f1(x + s * .27)} ${f1(y - s * .27)} ${f1(x + s)} ${f1(y)} ${f1(x + s * .27)} ${f1(y + s * .27)} ${f1(x)} ${f1(y + s)} ${f1(x - s * .27)} ${f1(y + s * .27)} ${f1(x - s)} ${f1(y)} ${f1(x - s * .27)} ${f1(y - s * .27)}Z"/>`;

/* ---------- État : une famille, un profil par enfant ---------- */
const int = (v, lo, hi, df) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : df; };
function autoKeys(list) {
  const inc = JUZ.filter(j => rng(j[3], j[4]).every(n => list.includes(n))), cnt = inc.reduce((a, j) => a + j[4] - j[3] + 1, 0);
  return inc.length && cnt === list.length ? inc.map(j => j[0]) : null;
}
const jNames = (ks, k) => ks.map(x => JNAME[x][k]).join(k ? ' و' : ' et ');
function autoName(list, li) { const ks = autoKeys(list); return ks ? jNames(ks, li === undefined ? (AR() ? 1 : 0) : li) : ''; }
function freshKid(id = 'k1') {
  const t = today(), inH = t <= HE;
  return {id, gid: rid(12), ok: false, prix: [],
    s: {name: '', g: 'f', theme: 'rasp', start: inH ? (t < HS ? HS : t) : t, end: inH ? HE : add(t, 13), per: 3, cdl: 2, goal: 3,
      tasks: [...IDS], cust: {}, types: {}, mem: {n: 59, a: 1, b: 24}, rev: {t: 'Juz Amma', auto: true, l: rng(78, 114).reverse()}},
    d: {}, rec: null, old: [], bonus: 0, seen: null,
    rw: {list: RW0.map(([k, f, a, c], i) => ({id: 'r' + (i + 1), k, t: f, c})), req: [], got: []}};
}
function normRec(r) { if (!obj(r) || !okISO(r.d)) return null; const n = int(r.n, 1, 114, 59), c = SCN[n - 1]; return {d: r.d, at: Number(r.at) || 0, n, a: int(r.a, 1, c, 1), b: int(r.b, 1, c, n === 59 ? 24 : c)}; }
function normKid(x, id) {
  const f = freshKid(id);
  if (!obj(x) || !obj(x.s)) return f;
  const s = {...f.s, ...x.s};
  s.types = obj(x.s.types) ? {...x.s.types} : {};
  if (!okISO(s.start)) s.start = f.s.start;
  if (!okISO(s.end) || s.end < s.start) s.end = add(s.start, 14);
  if (span(s.start, s.end).length > 62) s.end = add(s.start, 61);
  s.per = int(s.per, 1, 6, 3); s.cdl = int(s.cdl, 0, 6, 2); s.goal = int(s.goal, 1, 6, 3);
  s.name = String(s.name || '').slice(0, 30); s.g = s.g === 'm' ? 'm' : 'f';
  if (!THEMES[s.theme]) s.theme = s.g === 'm' ? 'ocean' : 'rasp';
  const m = obj(x.s.mem) ? x.s.mem : f.s.mem, mn = int(m.n, 1, 114, 59), mc = SCN[mn - 1], ma = int(m.a, 1, mc, 1);
  s.mem = {n: mn, a: ma, b: int(m.b, ma, Math.min(mc, ma + MAXV - 1), Math.min(mc, ma + MAXV - 1))};
  const r = obj(x.s.rev) ? x.s.rev : f.s.rev, rl = (Array.isArray(r.l) ? [...new Set(r.l.map(Number).filter(n => n >= 1 && n <= 114))] : f.s.rev.l).sort((a, b) => b - a);
  const rj = Array.isArray(r.j) ? r.j.map(Number).filter(k => JNAME[k]) : (autoKeys(rl) || []);
  s.rev = {t: String(r.t || 'Révision').slice(0, 40), auto: typeof r.auto === 'boolean' ? r.auto : String(r.t || '') === autoName(rl, 0), j: rj, l: rl};
  const cust = {};
  if (obj(x.s.cust)) for (const [k, v] of Object.entries(x.s.cust)) if (/^c[a-z0-9]{1,16}$/.test(k) && obj(v)) cust[k] = {t: String(v.t || '').slice(0, 40) || 'Tâche', ic: ICN.some(i => i[0] === v.ic) ? v.ic : 'star', col: CCOL[v.col] ? v.col : 'rose', note: !!v.note, k: IDEAS.some(i => i[0] === v.k) ? v.k : ''};
  let tasks = Array.isArray(x.s.tasks) ? x.s.tasks : IDS.filter(t => !(obj(x.s.on) && x.s.on[t] === false));
  tasks = [...new Set(tasks)].filter(t => IDS.includes(t) || cust[t]).slice(0, MAXT);
  s.tasks = tasks.length ? tasks : ['h']; s.cust = cust;
  delete s.pin; delete s.total; delete s.on;
  /* chaque journée garde la liste des tâches de ce jour-là : ajouter une tâche ne retire pas d’étoiles passées */
  const dd = obj(x.d) ? x.d : {};
  for (const [k, v] of Object.entries(dd)) {
    if (!okISO(k) || !obj(v)) { delete dd[k]; continue; }
    v.tk = Array.isArray(v.tk) ? v.tk.filter(t => IDS.includes(t) || cust[t]) : [...s.tasks];
  }
  const rw = obj(x.rw) ? x.rw : f.rw;
  const lst = a => (Array.isArray(a) ? a : []).filter(v => obj(v) && v.id).map(v => { const t = String(v.t || '').slice(0, 60), d0 = RW0.find(q => q[0] === v.k || q[1] === t || q[2] === t); return {...v, t, k: d0 && (t === d0[1] || t === d0[2]) ? d0[0] : '', c: int(v.c, 1, 200, 5)}; });
  const prix = (Array.isArray(x.prix) ? x.prix : []).filter(p => obj(p) && okId(p.id)).map(p => ({id: p.id, t: String(p.t || '').slice(0, 60), v: int(p.v, 0, 100, 0), at: Number(p.at) || 0}));
  return {id, gid: okId(x.gid) && x.gid.length >= 8 ? x.gid : f.gid, ok: !!x.ok, prix, s, d: dd, rec: normRec(x.rec), old: (Array.isArray(x.old) ? x.old : []).map(normRec).filter(Boolean), bonus: int(x.bonus, 0, 999, 0), seen: Array.isArray(x.seen) ? x.seen : null,
    rw: {list: Array.isArray(rw.list) ? lst(rw.list) : f.rw.list, req: lst(rw.req), got: lst(rw.got)}};
}
/* Famille : défis, malus et enfants des autres tablettes (cache local de la base en ligne) */
function normDefi(d, id) {
  if (!obj(d) || !okId(id)) return null;
  const ty = d.ty === 'e' ? 'e' : 'c', d1 = okISO(d.d1) ? d.d1 : today(), d2 = okISO(d.d2) && d.d2 >= d1 ? d.d2 : d1;
  const arr = v => (Array.isArray(v) ? v : obj(v) ? Object.values(v) : []);
  const fin = obj(d.fin) ? {at: Number(d.fin.at) || 0, ok: !!d.fin.ok, w: arr(d.fin.w).filter(okId), cl: arr(d.fin.cl).map(arr).filter(c => okId(c[0])).map(c => [c[0], Math.max(0, Math.min(1, Number(c[1]) || 0)), int(c[2], 0, 999, 0)])} : null;
  return {id, t: String(d.t || '').slice(0, 60), ty, d1, d2, k: [...new Set(arr(d.k).filter(okId))].slice(0, 8), pr: String(d.pr || '').slice(0, 80), b: int(d.b, 0, 100, 0), o: int(d.o, 1, 999, 20), u: Number(d.u) || 0, x: d.x ? 1 : 0, fin};
}
function normMal(e, id) {
  if (!obj(e) || !okId(id)) return null;
  return {id, d: okISO(e.d) ? e.d : today(), k: MAL0.some(m => m[0] === e.k) ? e.k : '', t: String(e.t || '').slice(0, 60), v: int(e.v, 1, 50, 1), r: e.r ? 1 : 0, x: e.x ? 1 : 0, at: Number(e.at) || 0, u: Number(e.u) || 0};
}
function normEnf(e) {
  if (!obj(e) || !obj(e.p)) return null;
  const j = {};
  if (obj(e.j)) for (const [d, v] of Object.entries(e.j)) if (okISO(d) && (Array.isArray(v) || obj(v))) { const a = Object.values(v); j[d] = [int(a[0], 0, 30, 0), int(a[1], 0, 30, 0), a[2] ? 1 : 0]; }
  return {p: {n: String(e.p.n || '').slice(0, 30), g: e.p.g === 'm' ? 'm' : 'f', th: THEMES[e.p.th] ? e.p.th : 'rasp'}, j, u: Number(e.u) || 0};
}
function normFam(f) {
  const o = {defis: {}, malus: {}, enfants: {}, dirty: {}};
  if (!obj(f)) return o;
  if (obj(f.defis)) for (const [id, d] of Object.entries(f.defis)) { const n = normDefi(d, id); if (n) o.defis[id] = n; }
  if (obj(f.malus)) for (const [g, m] of Object.entries(f.malus)) if (okId(g) && obj(m)) { const mm = {}; for (const [id, e] of Object.entries(m)) { const n = normMal(e, id); if (n) mm[id] = n; } o.malus[g] = mm; }
  if (obj(f.enfants)) for (const [g, e] of Object.entries(f.enfants)) { const n = normEnf(e); if (n && okId(g)) o.enfants[g] = n; }
  if (obj(f.dirty)) for (const [k, v] of Object.entries(f.dirty)) if (/^(defis|malus|enfants)(\/[A-Za-z0-9]+){1,2}$/.test(k)) o.dirty[k] = v === 'del' ? 'del' : 1;
  return o;
}
const okUrl = u => /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(u) || (/^(127\.0\.0\.1|localhost)$/.test(location.hostname) && /^http:\/\/127\.0\.0\.1:\d+$/.test(u));
function normSync(s) { if (!obj(s)) return null; const url = String(s.url || '').trim().replace(/\/+$/, ''); return okUrl(url) && /^[A-Za-z0-9]{20,40}$/.test(s.fam || '') ? {url, fam: s.fam, last: Number(s.last) || 0} : null; }
const normMty = a => (Array.isArray(a) ? a : MAL0.map(([k, f, , v], i) => ({id: 'm' + (i + 1), k, t: f, v}))).filter(m => obj(m) && m.id).slice(0, 12).map(m => { const t = String(m.t || '').slice(0, 50), d0 = MAL0.find(q => q[0] === m.k || q[1] === t || q[2] === t); return {id: String(m.id).slice(0, 20), k: d0 && (t === d0[1] || t === d0[2]) ? d0[0] : '', t, v: int(m.v, 1, 20, 2)}; });
const freshStore = () => ({v: 2, lang: 'fr', pin: '', cur: 'k1', kids: [freshKid('k1')], fam: normFam(null), sync: null, mty: normMty(null)});
function normStore(x) {
  if (!obj(x) || !Array.isArray(x.kids) || !x.kids.length) return freshStore();
  const ids = new Set(), gids = new Set(), kids = x.kids.filter(obj).slice(0, 8).map((k, i) => { let id = String(k.id || 'k' + (i + 1)).slice(0, 20); if (ids.has(id)) id += '-' + i; ids.add(id); const n = normKid(k, id); if (gids.has(n.gid)) n.gid = rid(12); gids.add(n.gid); return n; });
  return {v: 2, lang: x.lang === 'ar' ? 'ar' : 'fr', pin: /^\d{4}$/.test(x.pin || '') ? x.pin : '', cur: kids.some(k => k.id === x.cur) ? x.cur : kids[0].id, kids, fam: normFam(x.fam), sync: normSync(x.sync), mty: normMty(x.mty)};
}
const migrate = v1 => normStore({v: 2, pin: v1 && v1.s && v1.s.pin, cur: 'k1', kids: [{...v1, id: 'k1'}]});
let LS = null;
try { LS = window.localStorage; LS.setItem('mv-test', '1'); LS.removeItem('mv-test'); } catch (e) { LS = null; }
const BAD_KEY = 'mesVacances.illisible', UNDO_KEY = 'mesVacances.avantRestauration';
let readOnly = false, saveFailed = false, badData = false;
function showAlert() {
  const box = $('#alerte');
  const failed = saveFailed || readOnly || !LS;
  box.hidden = !failed && !badData;
  if (failed) {
    box.textContent = L('L’enregistrement ne marche pas sur cette tablette. Préviens Papa ou Maman.',
      'الحفظ لا يعمل على هذه اللوحة. أخبر بابا أو ماما.');
  } else if (badData) {
    box.innerHTML = `<span>${L('Les anciennes données n’ont pas pu être lues. Elles sont gardées : '
      + 'Espace parent, puis Sauvegarde.', 'تعذّرت قراءة البيانات القديمة. إنها محفوظة: فضاء الوالدين، ثم النسخ '
      + 'الاحتياطي.')}</span><button type="button" data-act="alert-ok">${L('Compris', 'فهمت')}</button>`;
  }
}
const badKeys = () => (LS ? Object.keys(LS).filter(k => k.startsWith(BAD_KEY)).sort() : []);
/* Des données illisibles sont copiées à part avant tout. Si la copie échoue, on n’écrit plus rien. */
function setAside(raw) {
  badData = true;
  if (badKeys().some(k => LS.getItem(k) === raw)) return;
  try { LS.setItem(`${BAD_KEY}.${Date.now()}`, raw); } catch (e) { readOnly = true; }
}
const readLS = k => {
  const raw = LS && LS.getItem(k);
  if (!raw) return null;
  try {
    const x = JSON.parse(raw);
    if (obj(x) && (obj(x.s) || (Array.isArray(x.kids) && x.kids.some(obj)))) return x;
  } catch (e) { /* traité ci-dessous */ }
  setAside(raw);
  return null;
};
let tSave = 0;
function saveNow() {
  clearTimeout(tSave);
  if (!LS || readOnly) return showAlert();
  try { LS.setItem(KEY, JSON.stringify(store)); saveFailed = false; } catch (e) { saveFailed = true; }
  showAlert();
}
const save = () => { clearTimeout(tSave); tSave = setTimeout(saveNow, 200); syncSoon(); };
let store = freshStore(), st = store.kids[0];
const ui = {view: 'aujourdhui', day: today(), lastToday: today(), unlocked: false, hEdit: null, hVal: 0, anim: null, prev: null, hiddenAt: 0, lDraft: '', lastStars: null, sheet: null, gate: null, pickOpen: false, pend: null, thTouched: false, obDraft: null, df: null, mk: '', mtOpen: false, fbUrl: '', fbJoin: '', join: null, newPrize: null, later: false, pendBk: null};
const day = d => { const x = (st.d[d] ||= {}); if (!Array.isArray(x.tk) || d >= today()) x.tk = [...st.s.tasks]; return x; };
const retask = () => { const x = st.d[today()]; if (x) x.tk = [...st.s.tasks]; ui.prev = null; };
const curKid = () => store.kids.find(k => k.id === store.cur) || store.kids[0];
const initial = k => (Array.from((k.s.name || '').trim())[0] || '?').toUpperCase();
const kidColor = k => (THEMES[k.s.theme] || THEMES.rasp).m;
const kidName = k => k.s.name.trim() || L('Sans prénom', 'بدون اسم');
function applyTheme() {
  const t = THEMES[st.s.theme] || THEMES.rasp, r = document.documentElement.style;
  [['--rasp', t.m], ['--rasp-d', t.d], ['--pink', t.g], ['--pink-2', t.g2], ['--ink', t.i], ['--ink-2', t.i2]].forEach(([k, v]) => r.setProperty(k, v));
  const mt = $('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', t.m);
}
function applyLang() {
  const ar = AR(), h = document.documentElement;
  h.lang = ar ? 'ar' : 'fr'; h.dir = ar ? 'rtl' : 'ltr';
  document.title = L('Programme des vacances', 'برنامج العطلة');
  showAlert();
  $$('[data-t]').forEach(el => { const v = STAT[el.dataset.t]; if (v) el.textContent = v[ar ? 1 : 0]; });
  $$('[data-ta]').forEach(el => { const v = STATA[el.dataset.ta]; if (v) el.setAttribute('aria-label', v[ar ? 1 : 0]); });
}

/* ---------- Famille : enfants de toutes les tablettes ---------- */
const kidAv = (n, th) => ({i: (Array.from(String(n || '').trim())[0] || '?').toUpperCase(), c: (THEMES[th] || THEMES.rasp).m});
function famKids() {
  const out = store.kids.filter(k => k.ok).map(k => ({gid: k.gid, n: kidName(k), g: k.s.g, th: k.s.theme, k, ...kidAv(k.s.name, k.s.theme)}));
  for (const [g, e] of Object.entries(store.fam.enfants)) if (!out.some(o => o.gid === g)) out.push({gid: g, n: e.p.n || '?', g: e.p.g, th: e.p.th, k: null, ...kidAv(e.p.n, e.p.th)});
  return out;
}
const famKid = g => famKids().find(o => o.gid === g) || {gid: g, n: L('Enfant', 'طفل'), g: 'f', th: 'rasp', k: null, i: '?', c: '#A88'};
function withKid(k, fn) { const keep = st; st = k; try { return fn(); } finally { st = keep; } }
/* Une ligne par jour : [missions faites, missions demandées, journée fleurie] */
function daysOf(k, from) {
  return withKid(k, () => {
    const T = today(), a0 = add(T, -91), lo = from || st.s.start, a = lo > a0 ? lo : a0, P = plan(), out = {};
    for (const d of span(a, T)) { const ds = dayStat(d, P); out[d] = [ds.n, ds.req.length, ds.full ? 1 : 0]; }
    return out;
  });
}
const upFrom = k => Object.values(store.fam.defis).reduce((a, d) => (!d.x && d.k.includes(k.gid) && d.d1 < a ? d.d1 : a), k.s.start);
function dStats(g, df) {
  const T = today(), b = df.d2 < T ? df.d2 : T, lk = store.kids.find(k => k.gid === g);
  const j = lk ? daysOf(lk, df.d1) : ((store.fam.enfants[g] || {}).j || {});
  let n = 0, r = 0, f = 0;
  for (const d of span(df.d1, b)) { const v = j[d]; if (v) { n += v[0]; r += v[1]; f += v[2]; } }
  return {g, n, r, f, pct: r ? n / r : 0};
}
const standings = df => df.k.map(g => dStats(g, df)).sort((a, b) => b.pct - a.pct || b.f - a.f || famKid(a.g).n.localeCompare(famKid(b.g).n));
function ranked(S) { let r = 0; return S.map((s, i) => { if (i === 0 || Math.round(s.pct * 1000) !== Math.round(S[i - 1].pct * 1000) || s.f !== S[i - 1].f) r = i + 1; return {...s, r}; }); }
const teamTotal = df => df.k.reduce((a, g) => a + dStats(g, df).f, 0);
const myDefis = () => Object.values(store.fam.defis).filter(d => !d.x && d.k.includes(st.gid)).sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
const pctTxt = p => { const n = Math.round(p * 100); return L(`${n}${NB}%`, `${n}%`); };
const dfTitle = df => df.t || (df.ty === 'e' ? L('Défi de la famille', 'تحدي العائلة') : L('Compétition des vacances', 'مسابقة العطلة'));
/* Malus : retirent des étoiles, jamais des points de compétition ; rattrapé = divisé par deux */
const mv = e => (e.r ? Math.floor(e.v / 2) : e.v);
const malusList = g => Object.values(store.fam.malus[g] || {}).filter(e => !e.x).sort((a, b) => b.at - a.at);
const malusSum = g => malusList(g).reduce((a, e) => a + mv(e), 0);
const malName = m => { const d0 = m.k && MAL0.find(q => q[0] === m.k); return d0 && (m.t === d0[1] || m.t === d0[2]) ? L(d0[1], d0[2]) : (m.t || L('Malus', 'خصم')); };
const dirty = (key, v = 1) => { store.fam.dirty[key] = v; };

/* ---------- Tâches ---------- */
const has = id => st.s.tasks.includes(id);
const cName = c => { const it = c.k && IDEAS.find(i => i[0] === c.k); return it && (c.t === it[1] || c.t === it[2]) ? L(it[1], it[2]) : c.t; };
const rwName = r => { const d0 = r.k && RW0.find(q => q[0] === r.k); return d0 && (r.t === d0[1] || r.t === d0[2]) ? L(d0[1], d0[2]) : (r.t || L('Récompense', 'مكافأة')); };
const BCOL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2'};
const tColor = id => BCOL[id] || (CCOL[(st.s.cust[id] || {}).col] || CCOL.rose)[0];
const tIcon = id => (IDS.includes(id) ? id : (st.s.cust[id] || {}).ic || 'star');
const tStyle = id => { const k = CCOL[(st.s.cust[id] || {}).col] || CCOL.rose; return `--c:${k[0]};--t:${k[1]};--cd:${k[2]}`; };
function tName(id) {
  if (id === 'h') return L('Mémorisation', 'الحفظ');
  if (id === 'j') return L('Révision', 'المراجعة');
  if (id === 'l') return L('Histoires en arabe', 'قصص بالعربية');
  if (id === 'e') return L('Écriture', 'الكتابة');
  if (id === 'a') return L('Anglais', 'الإنجليزية');
  const c = st.s.cust[id]; return c ? cName(c) : '';
}
function tSub(id) {
  if (id === 'h') return mTitle();
  if (id === 'j') return rName();
  if (id === 'l') return L('Asafeer', 'أصافير');
  if (id === 'a') return 'Preply';
  if (id === 'e') return L('1, 2 ou 3 pages', 'صفحة إلى 3 صفحات');
  const c = st.s.cust[id]; return c && c.note ? L('Case à cocher et note', 'خانة إنجاز مع ملاحظة') : L('Case à cocher', 'خانة إنجاز');
}

/* ---------- Programme de mémorisation ---------- */
const TT = () => st.s.mem.b - st.s.mem.a + 1;
const PK = () => `${st.s.mem.n}:${st.s.mem.a}`;
const mine = x => !!(x && x.h) && (x.h.p || '59:1') === PK();
const mFull = () => st.s.mem.a === 1 && st.s.mem.b === SCN[st.s.mem.n - 1];
const mTitle = () => L('Sourate ', 'سورة ') + sName(st.s.mem.n);
const mWhat = () => { const m = st.s.mem; return mFull() ? L(`toute la sourate ${sName(m.n)}`, `سورة ${SAR[m.n - 1]} كاملة`) : L(`les versets ${m.a} à ${m.b} de la sourate ${sName(m.n)}`, `الآيات من ${m.a} إلى ${m.b} من سورة ${SAR[m.n - 1]}`); };
function rName() {
  const r = st.s.rev;
  if (r.auto) { const ks = autoKeys(r.l) || r.j; if (ks && ks.length) return jNames(ks, AR() ? 1 : 0); }
  return r.t || L('Révision', 'المراجعة');
}
const NAMEX = id => (id === 'h' ? mTitle() : id === 'j' ? rName() : tName(id));
const learned = () => Math.min(TT(), Object.values(st.d).reduce((a, x) => a + (mine(x) ? Number(x.h.n) || 0 : 0), 0));
const vv = (a, b) => (a === b ? L(`Verset ${a}`, `الآية ${a}`) : L(`Versets ${a} à ${b}`, `الآيات ${a} إلى ${b}`));
function recit(all) {
  if (!all.length) return [];
  for (let i = all.length - 1; i > 0; i--) if (dow(all[i]) === 6) return all.slice(i, i + 2);
  return [all[all.length - 1]];
}
function plan() {
  const s = st.s, T = TT(), A = s.mem.a, D = today(), all = span(s.start, s.end), rec = recit(all), r0 = rec[0] || '9999-99-99';
  let cum = 0; const rows = [], by = {};
  for (const d of all) {
    const type = s.types[d] || 'n', x = st.d[d], got = mine(x) ? x.h.n : undefined, hs = typeof got === 'number';
    const rem = Math.max(0, T - cum);
    let n, kind, planned = false;
    if (d >= r0) { n = Math.min(hs ? got : 0, rem); kind = rec.includes(d) ? 'recit' : 'rev'; }
    else if (d < D || hs) {
      n = Math.min(hs ? got : 0, rem);
      kind = n > 0 ? 'learn' : rem === 0 ? (type === 'r' ? 'rest' : 'rev') : type === 'r' ? 'rest' : type === 'd' ? 'shift' : hs ? 'zero' : 'missed';
    } else {
      n = Math.min(type === 'n' ? s.per : type === 'c' ? s.cdl : 0, rem); planned = true;
      kind = n > 0 ? 'learn' : rem === 0 ? (type === 'r' ? 'rest' : 'rev') : type === 'r' ? 'rest' : 'shift';
    }
    const row = {d, type, kind, n, from: A + cum, to: A + cum + n - 1, planned};
    rows.push(row); by[d] = row; cum += n;
  }
  return {rows, by, rec, all, left: Math.max(0, T - cum)};
}
function isDone(d, id, row) {
  const x = st.d[d] || {};
  if (id === 'h') return row && row.kind === 'recit' ? !!st.rec : row && row.kind === 'rev' ? !!(x.h && x.h.r) : (Number(x.h && x.h.n) > 0) || !!(x.h && x.h.r);
  if (id === 'j') return (x.j || []).length > 0;
  if (id === 'l') return (x.l || []).length >= st.s.goal;
  if (id === 'e') return Number(x.e && x.e.p) > 0;
  if (id === 'a') return (x.a && x.a.k || []).length > 0 || !!(x.a && x.a.n || '').trim();
  return !!(x.x && x.x[id] && x.x[id].k);
}
function dayStat(d, P) {
  const row = P.by[d], type = st.s.types[d] || 'n', x = st.d[d];
  const on = d < today() && x && Array.isArray(x.tk) && x.tk.length ? x.tk : st.s.tasks;
  const rest = type === 'r' && !(row && row.kind === 'recit');
  const req = rest ? [] : on.filter(id => (id !== 'h' || (row && row.kind !== 'shift' && row.kind !== 'rest')) && (id !== 'j' || st.s.rev.l.length));
  const done = on.filter(id => isDone(d, id, row));
  const n = req.filter(id => done.includes(id)).length;
  return {row, req, done, n, full: req.length > 0 && n === req.length, rest, on};
}
function juzCount() { const c = {}; for (const x of Object.values(st.d)) for (const n of ((x && x.j) || [])) if (SCN[n - 1]) c[n] = (c[n] || 0) + 1; return c; }
const xDays = id => Object.values(st.d).filter(x => x && x.x && x.x[id] && x.x[id].k).length;
const xLabel = id => esc(tName(id)) + L(` (${pl(xDays(id), 'jour', 'jours')})`, ' (أيام)');
function totals(P) {
  let stories = 0, pages = 0, enDays = 0, enMin = 0;
  for (const x of Object.values(st.d)) {
    if (!x) continue;
    stories += (x.l || []).length; pages += Number(x.e && x.e.p) || 0;
    if ((x.a && x.a.k || []).length || (x.a && x.a.n || '').trim()) { enDays++; enMin += Number(x.a.m) || 0; }
  }
  let full = 0, run = 0, streak = 0; const T = today();
  for (const d of P.all) { if (d > T) break; const ds = dayStat(d, P); if (ds.rest) continue; if (ds.full) { full++; run++; streak = Math.max(streak, run); } else run = 0; }
  const c = juzCount();
  return {stories, pages, enDays, enMin, full, streak, juz: st.s.rev.l.filter(n => c[n]).length, learned: learned()};
}

/* ---------- Étoiles et badges ---------- */
function stars(P) {
  let e = 0;
  const days = new Set(Object.keys(st.d)); if (st.rec) P.rec.forEach(d => days.add(d));
  const all = IDS.concat(Object.keys(st.s.cust));
  for (const d of days) { const row = P.by[d]; e += all.filter(id => isDone(d, id, row)).length + (dayStat(d, P).full ? 2 : 0); }
  e += 10 * ((st.rec ? 1 : 0) + st.old.length) + (st.bonus || 0) + (st.prix || []).reduce((a, x) => a + x.v, 0);
  const spent = st.rw.got.reduce((a, x) => a + x.c, 0), held = st.rw.req.reduce((a, x) => a + x.c, 0), mal = malusSum(st.gid);
  return {earned: e, spent, held, mal, avail: Math.max(0, e - spent - held - mal)};
}
const BMIS = {perle1: 'h', perle12: 'h', perle24: 'h', recit: 'h', juz10: 'j', juz37: 'j', lect5: 'l', lect15: 'l', plume: 'e', english: 'a'};
const COL = {h: '#E8337F', j: '#8E5CF7', l: '#0F9E7E', e: '#F0612A', a: '#3B86F2', gold: '#E9A400'};
function badges(P) {
  const t = totals(P), T = TT(), L0 = st.s.rev.l.length, half = Math.ceil(T / 2), hx = Math.max(1, Math.min(10, Math.ceil(L0 / 2)));
  return [
    ['perle1', L('Première perle', 'أول لؤلؤة'), G(L('Apprendre ton premier verset', 'احفظي أول آية'), L('Apprendre ton premier verset', 'احفظ أول آية')), 'h', 'pearl', t.learned, 1],
    ['perle12', L('Mi-chemin', 'نصف الطريق'), L(`Apprendre ${N(half, 'v')}`, G(`احفظي ${N(half, 'v', 1)}`, `احفظ ${N(half, 'v', 1)}`)), 'h', 'neck', t.learned, half],
    ['perle24', L('Toutes les perles', 'كل اللآلئ'), L(`Apprendre les ${T} versets`, G(`احفظي كل الآيات (${T})`, `احفظ كل الآيات (${T})`)), 'h', 'neck', t.learned, T],
    ['recit', L('Couronne', 'التاج'), L('Réciter ta sourate à Papa ou Maman', G('سمّعي سورتك لبابا أو ماما', 'سمّع سورتك لبابا أو ماما')), 'gold', 'crown', (st.rec ? 1 : 0) + st.old.length, 1],
    ['fleur1', L('Première fleur', 'أول زهرة'), L('Faire toutes les missions d’une journée', G('أنجزي كل مهام يوم واحد', 'أنجز كل مهام يوم واحد')), 'rasp', 'flower', t.full, 1],
    ['serie3', L('Trois de suite', 'ثلاثة متتالية'), L('Trois journées fleuries de suite', 'ثلاثة أيام متفتّحة متتالية'), 'gold', 'flower', t.streak, 3],
    ['fleur7', L('Bouquet', 'باقة'), L('Sept journées fleuries', 'سبعة أيام متفتّحة'), 'rasp', 'cal', t.full, 7],
    ['juz10', L(G('Exploratrice', 'Explorateur'), G('مستكشفة', 'مستكشف')), L(`Réviser ${N(hx, 's')}`, G(`راجعي ${N(hx, 's', 1)}`, `راجع ${N(hx, 's', 1)}`)), 'j', 'j', t.juz, hx],
    ['juz37', L('Révision complète', 'مراجعة كاملة'), L(`Réviser les ${L0} sourates de la liste`, G(`راجعي كل سور القائمة (${L0})`, `راجع كل سور القائمة (${L0})`)), 'j', 'star', t.juz, L0],
    ['lect5', L(G('Petite lectrice', 'Petit lecteur'), G('قارئة صغيرة', 'قارئ صغير')), L('Lire 5 histoires en arabe', G('اقرئي 5 قصص بالعربية', 'اقرأ 5 قصص بالعربية')), 'l', 'l', t.stories, 5],
    ['lect15', L(G('Grande lectrice', 'Grand lecteur'), G('قارئة كبيرة', 'قارئ كبير')), L('Lire 15 histoires en arabe', G('اقرئي 15 قصة بالعربية', 'اقرأ 15 قصة بالعربية')), 'l', 'l', t.stories, 15],
    ['plume', L('Plume d’or', 'القلم الذهبي'), L('Écrire 10 pages', G('اكتبي 10 صفحات', 'اكتب 10 صفحات')), 'e', 'e', t.pages, 10],
    ['english', 'English star', L('Pratiquer l’anglais 5 jours', G('تدرّبي على الإنجليزية 5 أيام', 'تدرّب على الإنجليزية 5 أيام')), 'a', 'a', t.enDays, 5]
  ].filter(b => (!BMIS[b[0]] || has(BMIS[b[0]])) && (BMIS[b[0]] !== 'j' || L0 > 0) && b[6] > 0)
   .map(([id, n, desc, col, icn, cur, goal]) => ({id, n, desc, col, icn, cur: Math.min(cur, goal), goal, ok: cur >= goal}));
}
function newBadges(P) {
  const ok = badges(P).filter(b => b.ok);
  if (!Array.isArray(st.seen)) { st.seen = ok.map(b => b.id); return []; }
  const nw = ok.filter(b => !st.seen.includes(b.id));
  nw.forEach(b => st.seen.push(b.id));
  return nw;
}
const ROS = (() => { const n = 14, r = 38, br = r * Math.sin(Math.PI / n) * 1.08; let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, x = f1(r * Math.cos(a)), y = f1(r * Math.sin(a)); d += i ? `A${f1(br)} ${f1(br)} 0 0 1 ${x} ${y}` : `M${x} ${y}`; } return d + 'Z'; })();
function badge(b, size) {
  const c = b.ok ? (b.col === 'rasp' ? kidColor(st) : COL[b.col]) : '#ECD5DF', rib = b.ok ? c : '#E3C7D4';
  return `<svg class="bdg" viewBox="-50 -46 100 104" width="${size}" height="${Math.round(size * 1.04)}" aria-hidden="true" focusable="false"><path d="M-21 20L-31 56-17 50-9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="M21 20L31 56 17 50 9 60 0 26Z" fill="${rib}" opacity=".8"/><path d="${ROS}" fill="${c}"/><circle r="27" fill="none" stroke="#fff" stroke-width="2.5" ${b.ok ? '' : 'stroke-dasharray="3 4"'} opacity=".9"/>${b.ok ? '<ellipse cx="-15" cy="-21" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-32 -15 -21)"/>' : ''}<g transform="translate(-16 -16) scale(1.333)" style="color:${b.ok ? '#fff' : '#C7A2B4'};--c:${c}">${I[b.icn]}</g></svg>`;
}

/* ---------- Dessins : collier et fleur ---------- */
function necklace(box, big) {
  if (!box) return;
  const W = Math.round(box.clientWidth); if (W < 60) return;
  box.dataset.w = W;
  const T = TT(), A = st.s.mem.a, Lr = learned(), P = plan(), row = P.by[big ? today() : ui.day], rtl = AR();
  let tf = 0, tt = -1;
  if (row && row.kind === 'learn' && row.n > 0 && row.planned) { tf = row.from; tt = row.to; }
  const narrow = W < 620, sag = narrow ? Math.min(W * .42, 210) : Math.min(W * .19, big ? 200 : 150);
  const top = 22, px = narrow ? 18 : 42, x0 = px, x1 = W - px, cx = W / 2, cy = top + 2 * sag;
  const N0 = 240, pts = [[x0, top]], len = [0];
  for (let i = 1; i <= N0; i++) { const t = i / N0, u = 1 - t, p = [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * top + 2 * u * t * cy + t * t * top], q = pts[i - 1]; pts.push(p); len.push(len[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
  const Lg = len[N0], at = l => { let i = 1; while (i < N0 && len[i] < l) i++; const a = pts[i - 1], b = pts[i], f = (l - len[i - 1]) / ((len[i] - len[i - 1]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const m = 10, sp = (Lg - 2 * m) / T, r = Math.max(3, Math.min(big ? 23 : 20, sp * .46));
  const R = Math.max(13, Math.min(big ? 40 : 32, Math.max(r, 9) * 1.7)), low = top + sag, pcy = low + r + R + 8, H = Math.ceil(pcy + R + 16);
  const full = !!st.rec || Lr >= T, gold = '#FFC23D', id = big ? 'b' : 's', thread = 'rgba(255,255,255,.7)';
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(L(`${T} perles, ${Lr} versets appris`, `${T} لؤلؤة، ${Lr} محفوظة`))}"><defs><mask id="mk${id}"><circle cx="${f1(cx)}" cy="${f1(pcy)}" r="${f1(R)}" fill="#fff"/><circle cx="${f1(cx + R * .42)}" cy="${f1(pcy - R * .3)}" r="${f1(R * .8)}" fill="#000"/></mask></defs>`;
  s += [[.5, .1, 8], [.36, .3, 5], [.65, .27, 6], [.06, .84, 9], [.94, .8, 7]].map(([fx, fy, z]) => spk(W * fx, H * fy, z * (narrow ? .8 : 1.2), 'rgba(255,255,255,.5)')).join('');
  s += `<path d="M${x0} ${top}Q${f1(cx)} ${f1(cy)} ${x1} ${top}" fill="none" stroke="${thread}" stroke-width="2"/>`;
  s += `<line x1="${f1(cx)}" y1="${f1(low)}" x2="${f1(cx)}" y2="${f1(pcy - R)}" stroke="${full ? gold : thread}" stroke-width="2"/><circle cx="${f1(cx)}" cy="${f1(pcy - R - 2)}" r="4" fill="none" stroke="${gold}" stroke-width="2.4"/>`;
  s += `<circle cx="${f1(cx)}" cy="${f1(pcy)}" r="${f1(R)}" fill="${full ? 'url(#gGold)' : 'url(#gPearl)'}" mask="url(#mk${id})"/>` + spk(cx + R * .5, pcy - R * .12, R * .24, gold);
  s += `<circle cx="${x0}" cy="${top}" r="5" fill="${gold}"/><circle cx="${x1}" cy="${top}" r="5" fill="${gold}"/>`;
  for (let i = 0; i < T; i++) {
    let [x, y] = at(m + sp * (i + .5)); if (rtl) x = W - x;
    const v = A + i, hv = i < Lr, tg = !hv && v >= tf && v <= tt, pop = hv && ui.anim && i + 1 > ui.anim[0] && i + 1 <= ui.anim[1];
    s += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="pe${hv ? ' has' : ''}${tg ? ' tg' : ''}${pop ? ' pop' : ''}"${pop ? ` style="animation-delay:${(i - ui.anim[0]) * 120}ms"` : ''}><circle r="${f1(r)}" class="pb"/>`;
    if (hv && r >= 5) s += `<ellipse cx="${f1(-r * .32)}" cy="${f1(-r * .36)}" rx="${f1(r * .3)}" ry="${f1(r * .2)}" fill="#fff" opacity=".9"/>`;
    if (r >= 16) s += `<text class="pn" y="1" style="font-size:${Math.round(r * (v > 99 ? .62 : .8))}px">${v}</text>`;
    s += '</g></g>';
  }
  box.innerHTML = s + '</svg>';
}
const PET = 'M0,-7 C-17,-15 -12,-41 0,-41 C12,-41 17,-15 0,-7Z';
function flower(d, P, cls = '') {
  const ds = dayStat(d, P), on = ds.on, k = on.length || 1;
  const gp = on.map((id, i) => `<path class="pt ${IDS.includes(id) ? 't-' + id : ''} ${ds.done.includes(id) ? 'y' : ds.req.includes(id) ? 'q' : 'o'}"${IDS.includes(id) ? '' : ` style="--pc:${tColor(id)}"`} transform="rotate(${f1(360 / k * i)})" d="${PET}"/>`).join('');
  const sp = ds.full ? spk(-38, -36, 7, '#FFC23D') + spk(39, -30, 6, '#FFC23D') + spk(35, 38, 5, '#FFC23D') : '';
  return `<svg class="fl ${cls}" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">${sp}${gp}<circle r="11" fill="url(#gPearl)" stroke="#fff" stroke-width="2"/><ellipse cx="-3.5" cy="-4" rx="3.4" ry="2.3" fill="#fff" opacity=".9"/></svg>`;
}

/* ---------- Écran Missions ---------- */
const countText = ds => ds.rest ? L(`Jour de repos${NB}: profite bien`, `يوم راحة: ${G('استمتعي بيومك', 'استمتع بيومك')}`) : ds.full ? L(`Ta fleur a fleuri${NB}! Bravo, machallah`, `تفتّحت زهرتك! ما شاء الله، ${G('أحسنتِ', 'أحسنتَ')}`) : L(`${ds.n} ${pl(ds.n, 'mission faite', 'missions faites')} sur ${ds.req.length}`, `أنجزتُ ${ds.n} من ${ds.req.length}`);
function bounds(P) { const T = today(), a = P.all; return [a.length && a[0] < T ? a[0] : T, a.length && a[a.length - 1] > T ? a[a.length - 1] : T]; }
function starPill(P) {
  const S = stars(P), el = $('#hstars'); if (!el) return;
  const prev = ui.lastStars; el.textContent = S.avail;
  if (prev != null && S.avail > prev && ui.view === 'aujourdhui') {
    const f = document.createElement('span'); f.className = 'plus'; f.textContent = '+' + (S.avail - prev);
    el.parentNode.appendChild(f); setTimeout(() => f.remove(), 1200); bump(el.parentNode, 'bump');
  }
  ui.lastStars = S.avail;
}
function renderToday(P) {
  const d = ui.day, T = today(), Lr = learned(), nm = st.s.name.trim(), ti = P.all.indexOf(T);
  $('#hi').textContent = L(`Salam${nm ? ', ' + nm : ''}${NB}!`, `سلام${nm ? ' يا ' + nm : ''}!`);
  $('#hdate').textContent = L(dLong(T).replace(/ /g, NB) + (ti >= 0 ? `, jour${NB}${ti + 1} sur${NB}${P.all.length}` : ''), dLong(T) + (ti >= 0 ? `، اليوم ${ti + 1} من ${P.all.length}` : ''));
  const lg = $('#lgb'); lg.textContent = L('ع', 'Fr'); lg.setAttribute('aria-label', L('Passer l’application en arabe', 'التبديل إلى الفرنسية'));
  const av = $('#havb'); av.hidden = store.kids.length < 2; av.textContent = initial(st); av.setAttribute('aria-label', L(`${nm || 'Profil'} : changer d’enfant`, `${nm || 'الملف'}: تغيير الطفل`));
  $('#hcap').innerHTML = has('h') ? L(`<b>${Lr}</b> ${pl(Lr, 'verset appris', 'versets appris')} sur ${TT()}`, `<b>${Lr}</b> من أصل ${N(TT(), 'v')}`) : '';
  const hr = $('#hrecit'); hr.textContent = st.rec ? L('Sourate récitée', 'تمّ التسميع') : P.rec.length ? L(`Récitation${NB}: ${dShort(P.rec[0]).toLowerCase()}`, `التسميع: ${dShort(P.rec[0])}`) : ''; hr.hidden = !has('h') || !hr.textContent;
  const nk = $('#neck1'); nk.hidden = !has('h'); if (has('h')) necklace(nk, false);
  starPill(P);
  const ds = dayStat(d, P), isT = d === T, [lo, hi] = bounds(P), rtl = AR();
  $('#dayhead').innerHTML = `<div class="dfl" id="dflower">${flower(d, P)}</div><div class="dht"><h2>${isT ? L('Mes missions du jour', 'مهامي اليوم') : esc(dLong(d))}</h2><p id="dcount">${esc(countText(ds))}</p>${isT ? '' : `<button class="back" data-act="go-today">${L('Revenir à aujourd’hui', 'العودة إلى اليوم')}</button>`}</div><div class="dnav"><button class="rb" data-act="prev" aria-label="${L('Jour précédent', 'اليوم السابق')}" ${d <= lo ? 'disabled' : ''}>${ic(rtl ? 'right' : 'left')}</button><button class="rb" data-act="next" aria-label="${L('Jour suivant', 'اليوم التالي')}" ${d >= hi ? 'disabled' : ''}>${ic(rtl ? 'left' : 'right')}</button></div>`;
  const ro = d > T;
  $('#panels').innerHTML = ds.on.map(id => (PAN[id] || pX)(d, P, ro, id)).join('');
  const li = $('#l-in'); if (li && ui.lDraft) li.value = ui.lDraft;
  if (!ui.prev || ui.prev.d !== d) ui.prev = {d, done: ds.done, full: ds.full};
}
const stLabel = dn => (dn ? L('Fait', 'تمّ') : L('À faire', 'بانتظارك'));
function wrap(id, sub, body, done, label) {
  const cu = !IDS.includes(id);
  return `<article class="pan m-${cu ? 'x' : id}${done ? ' done' : ''}" id="pan-${id}"${cu ? ` style="${tStyle(id)}"` : ''}><header><span class="ico">${ic(tIcon(id))}</span><div class="ptt"><h3>${esc(NAMEX(id))}</h3><p class="sub" id="sub-${id}">${esc(sub)}</p></div><span class="st">${done ? ic('check') : ''}${label || stLabel(done)}</span></header>${body}</article>`;
}
function hMax() { const x = st.d[ui.day]; return TT() - (learned() - (mine(x) ? Number(x.h.n) || 0 : 0)); }
function pH(d, P, ro) {
  const row = P.by[d], xd = st.d[d], x = mine(xd) ? xd.h : {}, Lr = learned(), T = TT(), m = st.s.mem, hs = typeof x.n === 'number';
  const type = st.s.types[d] || 'n', done = isDone(d, 'h', row);
  const pearls = (a, b, y) => `<div class="prl">${rng(a, b).map(v => `<i class="${y ? 'y' : ''}">${v}</i>`).join('')}</div>`;
  const edit = ui.hEdit === d && !ro;
  const learnedBtn = L('J’ai appris des versets', 'حفظتُ آيات');
  let sub, body, label;
  if (!row) {
    if (d < st.s.start) { sub = L(`On commence ${dLow(st.s.start)}`, `نبدأ يوم ${dLow(st.s.start)}`); body = `<p class="msg">${L(`Ton collier t’attend${NB}!`, 'عقدك ينتظرك!')}</p>`; label = L('Bientôt', 'قريبًا'); }
    else { sub = Lr >= T ? L('Versets appris', 'الآيات محفوظة') : L(`${Lr} versets sur ${T}`, `${Lr} من ${T}`); body = `<p class="msg">${L('Les vacances sont finies. Continue de réciter ta sourate de temps en temps.', G('انتهت العطلة. واصلي مراجعة سورتك من حين لآخر.', 'انتهت العطلة. واصل مراجعة سورتك من حين لآخر.'))}</p>`; label = Lr >= T ? L('Fait', 'تمّ') : L('Fini', 'انتهى'); }
    return wrap('h', sub, body, false, label);
  }
  if (edit) {
    sub = L('Mes nouveaux versets', 'آياتي الجديدة');
    body = `<div class="hed"><p class="q">${L(`Combien de nouveaux versets as-tu appris${NB}?`, G('كم آية جديدة حفظتِ؟', 'كم آية جديدة حفظتَ؟'))}</p><div class="stp"><button data-act="h-minus" aria-label="${L('Un verset de moins', 'آية أقل')}">−</button><output id="h-val">${ui.hVal}</output><button data-act="h-plus" aria-label="${L('Un verset de plus', 'آية أكثر')}">+</button></div><button class="btn" data-act="h-save">${L('Valider', 'تأكيد')}</button><button class="lnk" data-act="h-cancel">${L('Annuler', 'إلغاء')}</button></div>`;
  } else if (row.kind === 'recit') {
    const validate = `<button class="btn gold" data-act="recite">${L('Papa ou Maman valide la récitation', 'بابا أو ماما يؤكّد التسميع')}</button>`;
    if (st.rec) { sub = L('Sourate récitée', 'تمّ التسميع'); body = `<p class="yay">${esc(L(`Machallah${NB}! Tu as récité ${mWhat()}.`, G(`ما شاء الله! سمّعتِ ${mWhat()}.`, `ما شاء الله! سمّعتَ ${mWhat()}.`)))}</p><button class="btn gold" data-act="see-cert">${L('Voir mon certificat', 'عرض شهادتي')}</button>`; }
    else if (Lr < T) { sub = L(`Encore ${N(T - Lr, 'v')} à apprendre`, `بقي ${N(T - Lr, 'v')} للحفظ`); body = `<p class="msg">${esc(L(`C’est le week-\u2060end de récitation. Apprends les derniers versets, puis récite ${mWhat()}.`, G(`إنها عطلة التسميع. احفظي الآيات الأخيرة، ثم سمّعي ${mWhat()}.`, `إنها عطلة التسميع. احفظ الآيات الأخيرة، ثم سمّع ${mWhat()}.`)))}</p>${ro ? '' : `<button class="btn" data-act="h-other">${learnedBtn}</button><button class="lnk" data-act="recite">${L('Papa ou Maman valide la récitation', 'بابا أو ماما يؤكّد التسميع')}</button>`}`; }
    else { sub = L('Le grand jour', 'اليوم الكبير'); body = `<p class="msg">${esc(L(`Récite ${mWhat()} devant Papa ou Maman.`, G(`سمّعي ${mWhat()} أمام بابا أو ماما.`, `سمّع ${mWhat()} أمام بابا أو ماما.`)))}</p>${ro ? `<p class="tip">${L('Ce sera le grand jour.', 'سيكون اليوم الكبير.')}</p>` : validate}`; }
  } else if (hs && row.kind !== 'rev') {
    if (row.n > 0) { sub = L(`${vv(row.from, row.to)} appris`, `${vv(row.from, row.to)} محفوظة`); body = pearls(row.from, row.to, true) + `<p class="yay">${row.n > 1 ? L(`Bravo${NB}! Tes perles brillent.`, `${G('أحسنتِ', 'أحسنتَ')}! لآلئك تلمع.`) : L(`Bravo${NB}! Ta perle brille.`, `${G('أحسنتِ', 'أحسنتَ')}! لؤلؤتك تلمع.`)}</p>` + (ro ? '' : `<button class="lnk" data-act="h-other">${L('Modifier', 'تعديل')}</button>`); }
    else { sub = L('Pas de nouveaux versets', 'لا آيات جديدة'); body = `<p class="msg">${L(`Pas grave${NB}: la suite est décalée au jour suivant.`, 'لا بأس: نؤجّل الباقي إلى اليوم التالي.')}</p>` + (ro ? '' : `<button class="lnk" data-act="h-other">${L('Modifier', 'تعديل')}</button>`); }
  } else if (row.kind === 'learn') {
    sub = vv(row.from, row.to);
    body = (type === 'c' ? `<p class="tag">${L(`Centre de loisirs${NB}: ${N(row.n, 'v')} aujourd’hui`, `مركز الترفيه: ${N(row.n, 'v')} اليوم`)}</p>` : '') + pearls(row.from, row.to, false) +
      (ro ? `<p class="tip">${L('C’est prévu pour ce jour-là.', 'هذا مخطط لذلك اليوم.')}</p>` : `<button class="btn" data-act="h-ok">${L(`J’ai appris ${row.n > 1 ? `mes ${row.n} versets` : 'mon verset'}`, `حفظتُ ${N(row.n, 'v', 1)}`)}</button><button class="lnk" data-act="h-other">${L('J’en ai appris un autre nombre', 'حفظتُ عددًا آخر')}</button>${row.from > m.a ? `<p class="tip">${L(`Astuce${NB}: récite d’abord les versets d’hier, puis répète chaque nouveau verset 5 fois.`, G('نصيحة: سمّعي أولًا آيات الأمس، ثم كرّري كل آية جديدة 5 مرات.', 'نصيحة: سمّع أولًا آيات الأمس، ثم كرّر كل آية جديدة 5 مرات.'))}</p>` : ''}`);
  } else if (row.kind === 'rev') {
    sub = mFull() ? L('Révision de toute la sourate', 'مراجعة السورة كاملة') : L('Révision de tous tes versets', 'مراجعة كل آياتك');
    body = x.r ? `<p class="yay">${L(`Super révision${NB}!`, 'مراجعة رائعة!')}</p>${ro ? '' : `<button class="lnk" data-act="h-rev">${L('Annuler', 'إلغاء')}</button>`}` : ro ? `<p class="tip">${L('Ce jour-là, tu réviseras tout ce que tu as appris.', G('في ذلك اليوم ستراجعين كل ما حفظتِ.', 'في ذلك اليوم ستراجع كل ما حفظتَ.'))}</p>` : `<p class="msg">${L(`Récite du verset ${m.a} au verset ${m.b}.`, G(`سمّعي من الآية ${m.a} إلى الآية ${m.b}.`, `سمّع من الآية ${m.a} إلى الآية ${m.b}.`))}</p><button class="btn" data-act="h-rev">${L('J’ai tout révisé', 'راجعتُ كل شيء')}</button>`;
  } else if (row.kind === 'shift') {
    sub = L('Centre de loisirs', 'مركز الترفيه'); label = x.r ? L('Bonus', 'إضافي') : L('Pas aujourd’hui', 'ليس اليوم');
    body = `<p class="msg">${L(`Pas de nouveaux versets aujourd’hui${NB}: on décale au jour suivant.`, 'لا آيات جديدة اليوم: نؤجّلها إلى اليوم التالي.')}</p>` + (ro ? '' : (x.r ? `<p class="yay">${L(`Tu as quand même révisé, bravo${NB}!`, G('راجعتِ رغم ذلك، أحسنتِ!', 'راجعتَ رغم ذلك، أحسنتَ!'))}</p>` : `<button class="lnk" data-act="h-rev">${L('J’ai quand même révisé', 'راجعتُ رغم ذلك')}</button><br>`) + `<button class="lnk" data-act="h-other">${L('J’ai quand même appris des versets', 'حفظتُ آيات رغم ذلك')}</button>`);
  } else if (row.kind === 'rest') {
    sub = L('Jour de repos', 'يوم راحة'); label = L('Repos', 'راحة');
    body = `<p class="msg">${L(`Profite bien de ta journée${NB}!`, G('استمتعي بيومك!', 'استمتع بيومك!'))}</p>` + (ro ? '' : `<button class="lnk" data-act="h-other">${L('J’ai quand même appris des versets', 'حفظتُ آيات رغم ذلك')}</button>`);
  } else {
    sub = L('Rien de noté ce jour-là', 'لم يُسجَّل شيء في ذلك اليوم');
    body = `<p class="msg">${L('Si tu as appris des versets ce jour-là, note-les ici.', G('إذا حفظتِ آيات في ذلك اليوم، سجّليها هنا.', 'إذا حفظتَ آيات في ذلك اليوم، سجّلها هنا.'))}</p><button class="btn" data-act="h-other">${learnedBtn}</button>`;
  }
  return wrap('h', sub, body, done, label);
}
function pJ(d, P, ro) {
  const list = st.s.rev.l;
  if (!list.length) return wrap('j', L('Aucune sourate choisie', 'لم تُختر أي سورة'), `<p class="msg">${L('Papa ou Maman va choisir tes sourates à réviser dans l’Espace parent.', 'سيختار بابا أو ماما سور المراجعة في ركن الوالدين.')}</p>`, false, L('Bientôt', 'قريبًا'));
  const sel = ((st.d[d] || {}).j || []).filter(n => SCN[n - 1]), cnt = juzCount(), Ln = list.length, nrev = list.filter(n => cnt[n]).length, done = sel.length > 0;
  const sub = done ? L(`${N(sel.length, 's')} ${pl(sel.length, 'révisée', 'révisées')}`, `راجعتُ ${N(sel.length, 's', 1)}`) : L(`Quelles sourates as-tu révisées${NB}?`, G('ما السور التي راجعتِها؟', 'ما السور التي راجعتَها؟'));
  const chips = sel.map(n => `<span class="sc"><b class="ar" lang="ar">${SAR[n - 1]}</b><small>${esc(wj(SFR[n - 1]))}</small></span>`).join('');
  const cov = Ln <= 60 ? `<div class="cov" style="grid-template-columns:repeat(${Ln},minmax(0,1fr));gap:${Ln > 40 ? 1 : 2}px" aria-hidden="true">${list.map(n => `<i class="${cnt[n] ? 'y' : ''}"></i>`).join('')}</div>` : `<div class="jb" aria-hidden="true"><i style="width:${Math.round(nrev / Ln * 100)}%"></i></div>`;
  const body = (chips ? `<div class="scs">${chips}</div>` : '') + (ro ? '' : `<button class="btn" data-act="juz">${done ? L('Modifier mes sourates', 'تعديل سوري') : L('Choisir mes sourates', G('اختاري سورك', 'اختر سورك'))}</button>`) + cov + `<p class="covt">${L(`Pendant les vacances${NB}: ${nrev} ${pl(nrev, 'sourate révisée', 'sourates révisées')} sur ${Ln}`, `خلال العطلة: راجعتُ ${nrev} من ${Ln}`)}</p>`;
  return wrap('j', sub, body, done);
}
function pL(d, P, ro) {
  const list = (st.d[d] || {}).l || [], gl = st.s.goal, done = list.length >= gl;
  const sub = list.length ? L(`${list.length} sur ${N(gl, 'h')}`, `${list.length} من ${N(gl, 'h')}`) : L(`Quelles histoires as-tu lues sur Asafeer${NB}?`, G('ما القصص التي قرأتِها على أصافير؟', 'ما القصص التي قرأتَها على أصافير؟'));
  const slots = `<div class="slots" aria-hidden="true">${Array.from({length: Math.max(gl, list.length)}, (_, i) => `<i class="${i < list.length ? 'y' : ''}"></i>`).join('')}</div>`;
  const items = list.map((s, i) => `<li><span dir="auto">${esc((s && s.t) || L(`Histoire ${i + 1}`, `قصة ${i + 1}`))}</span>${ro ? '' : `<button class="x" data-act="l-del" data-i="${i}" aria-label="${L('Retirer cette histoire', 'حذف هذه القصة')}">${ic('x')}</button>`}</li>`).join('');
  const form = ro ? '' : `<label class="lab" for="l-in">${L('Titre de l’histoire (en arabe ou en français)', 'عنوان القصة (بالعربية أو بالفرنسية)')}</label><div class="row"><input class="in" id="l-in" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${L('Écris le titre ici', G('اكتبي العنوان هنا', 'اكتب العنوان هنا'))}"><button class="addb" data-act="l-add">${L('Ajouter', 'إضافة')}</button></div>`;
  return wrap('l', sub, slots + (items ? `<ul class="lis">${items}</ul>` : '') + form, done);
}
function pE(d, P, ro) {
  const e = (st.d[d] || {}).e || {}, p = Number(e.p) || 0, done = p > 0;
  const sub = done ? L(`${p} ${pl(p, 'page écrite', 'pages écrites')}`, `كتبتُ ${N(p, 'p', 1)}`) : L(`Combien de pages as-tu écrites${NB}?`, G('كم صفحة كتبتِ؟', 'كم صفحة كتبتَ؟'));
  const btns = [1, 2, 3].map(n => `<button class="pgb" data-act="e-p" data-n="${n}" aria-pressed="${p === n}" ${ro ? 'disabled' : ''}><b>${n}</b><small>${L(pl(n, 'page', 'pages'), ['صفحة', 'صفحتان', 'صفحات'][n - 1])}</small></button>`).join('');
  return wrap('e', sub, `<div class="pgs">${btns}</div><label class="lab" for="e-b">${L(`Dans quel livre${NB}?`, 'في أي كتاب؟')}</label><input class="in" id="e-b" dir="auto" maxlength="60" autocomplete="off" value="${esc(e.b || '')}" placeholder="${L('Le nom du livre', 'اسم الكتاب')}" ${ro ? 'disabled' : ''}>`, done);
}
const subA = dn => (dn ? L(`Bien joué, well done${NB}!`, `${G('أحسنتِ', 'أحسنتَ')}، well done!`) : L(`Qu’as-tu pratiqué sur Preply${NB}?`, G('على ماذا تدرّبتِ في Preply؟', 'على ماذا تدرّبتَ في Preply؟')));
function pA(d, P, ro) {
  const a = (st.d[d] || {}).a || {}, k = a.k || [], done = isDone(d, 'a');
  const chips = EN.map(([id]) => `<button class="chip" data-act="a-k" data-k="${id}" aria-pressed="${k.includes(id)}" ${ro ? 'disabled' : ''}>${enL(id)}</button>`).join('');
  const mins = MINS.map(mn => `<button class="chip" data-act="a-m" data-m="${mn}" aria-pressed="${a.m === mn}" ${ro ? 'disabled' : ''}>${L(`${mn} min`, N(mn, 'mn'))}</button>`).join('');
  return wrap('a', subA(done), `<div class="chips">${chips}</div><label class="lab" for="a-n">${L('Les règles ou les mots que j’ai pratiqués', 'القواعد أو الكلمات التي تدرّبتُ عليها')}</label><textarea class="in ta" id="a-n" dir="auto" rows="2" maxlength="300" placeholder="${L('Par exemple : the colours, to be, les jours de la semaine', 'مثلًا: the colours، to be، أيام الأسبوع')}" ${ro ? 'disabled' : ''}>${esc(a.n || '')}</textarea><p class="lab">${L(`Combien de temps${NB}?`, 'كم من الوقت؟')}</p><div class="chips">${mins}</div>`, done);
}
function pX(d, P, ro, id) {
  const c = st.s.cust[id] || {}, v = ((st.d[d] || {}).x || {})[id] || {}, done = !!v.k;
  const sub = done ? L(`Bravo, c’est fait${NB}!`, `${G('أحسنتِ', 'أحسنتَ')}، تمّ!`) : L('Appuie quand c’est fait', G('اضغطي عندما تنجزينها', 'اضغط عندما تنجزها'));
  let body = ro ? `<p class="tip">${L('C’est prévu pour ce jour-là.', 'هذا مخطط لذلك اليوم.')}</p>` : done ? `<p class="yay">${L(`Super${NB}!`, 'رائع!')}</p><button class="lnk" data-act="x-k" data-id="${esc(id)}">${L('Je ne l’ai pas encore fait', 'لم أنجزها بعد')}</button>` : `<button class="btn" data-act="x-k" data-id="${esc(id)}">${L('Je l’ai fait', 'أنجزتُها')}</button>`;
  if (c.note) body += `<label class="lab" for="xn-${esc(id)}">${L('Ce que j’ai fait (facultatif)', 'ماذا فعلتُ (اختياري)')}</label><textarea class="in ta" id="xn-${esc(id)}" data-xn="${esc(id)}" dir="auto" rows="2" maxlength="200" ${ro ? 'disabled' : ''}>${esc(v.n || '')}</textarea>`;
  return wrap(id, sub, body, done);
}
const PAN = {h: pH, j: pJ, l: pL, e: pE, a: pA};
function refresh(P, ds) {
  if (ui.view !== 'aujourdhui') return;
  ds.on.forEach(id => {
    const el = $('#pan-' + id); if (!el) return;
    const dn = ds.done.includes(id); el.classList.toggle('done', dn);
    if (id !== 'h') { const s = el.querySelector('.st'); if (s) s.innerHTML = (dn ? ic('check') : '') + stLabel(dn); }
  });
  const sa = $('#sub-a'); if (sa) sa.textContent = subA(ds.done.includes('a'));
  const f = $('#dflower'); if (f) f.innerHTML = flower(ui.day, P);
  const c = $('#dcount'); if (c) c.textContent = countText(ds);
  starPill(P);
}

/* ---------- Écran Ma sourate ---------- */
function certHTML(r, main) {
  const c = SCN[r.n - 1], full = r.a === 1 && r.b === c, nm = st.s.name.trim() || L(G('Notre championne', 'Notre champion'), G('بطلتنا', 'بطلنا'));
  const txt = L(`<b>${esc(nm)}</b> a mémorisé ${full ? `les ${c} versets de la sourate ${esc(wj(SFR[r.n - 1]))}` : `les versets ${r.a} à ${r.b} de la sourate ${esc(wj(SFR[r.n - 1]))}`} et ${full ? 'l’a récitée' : 'les a récités'} ${esc(dLow(r.d))}.`,
    G(`حفظت <b>${esc(nm)}</b> ${full ? `سورة ${SAR[r.n - 1]} كاملة (${N(c, 'v')})` : `الآيات من ${r.a} إلى ${r.b} من سورة ${SAR[r.n - 1]}`} وسمّعتها يوم ${esc(dLow(r.d))}.`, `حفظ <b>${esc(nm)}</b> ${full ? `سورة ${SAR[r.n - 1]} كاملة (${N(c, 'v')})` : `الآيات من ${r.a} إلى ${r.b} من سورة ${SAR[r.n - 1]}`} وسمّعها يوم ${esc(dLow(r.d))}.`));
  return `<div class="cert"${main ? ' id="cert"' : ''}><div class="crn">${ic('crown')}</div><p class="ar" lang="ar">سورة ${SAR[r.n - 1]}</p><h3>${L('Certificat de mémorisation', 'شهادة حفظ')}</h3><p>${txt}</p><p class="mash">${L(`Machallah, bravo${NB}!`, 'ما شاء الله، تبارك الله!')}</p></div>`;
}
function renderHashr(P) {
  const Lr = learned(), T = TT(), m = st.s.mem, Td = today();
  const ha = $('#hs-ar'); ha.textContent = 'سورة ' + SAR[m.n - 1]; ha.hidden = AR();
  $('#hs-t').textContent = mTitle();
  $('#hs-sub').textContent = L((mFull() ? `${T} versets` : `Versets ${m.a} à ${m.b}`) + `${NB}: une perle par verset appris.`, (mFull() ? N(T, 'v') : `الآيات ${m.a} إلى ${m.b}`) + ': لؤلؤة لكل آية محفوظة.');
  necklace($('#neck2'), true);
  const left = P.rows.filter(r => r.planned && r.kind === 'learn').length;
  $('#hs-figs').innerHTML = `<div class="fig"><b>${Lr}<small>/${T}</small></b><span>${L(pl(Lr, 'verset appris', 'versets appris'), 'الآيات المحفوظة')}</span></div><div class="fig"><b>${left}</b><span>${L(pl(left, 'jour pour apprendre', 'jours pour apprendre'), 'أيام الحفظ المتبقية')}</span></div>` + (P.rec.length ? `<div class="fig"><b>${esc(fmt(P.rec[0], {day: 'numeric', month: 'short'}))}</b><span>${st.rec ? L('sourate récitée, machallah', 'تمّ التسميع، ما شاء الله') : L(`récitation, ${fmt(P.rec[0], {weekday: 'long'})}`, `التسميع يوم ${fmt(P.rec[0], {weekday: 'long'})}`)}</span></div>` : '');
  const items = P.rows.map(r => {
    const xd = st.d[r.d], x = mine(xd) ? xd.h : {}, isT = r.d === Td;
    let txt = '', ok = false;
    if (r.kind === 'learn') { txt = vv(r.from, r.to) + (r.planned ? '' : L(' appris', ' (محفوظة)')); ok = !r.planned; }
    else if (r.kind === 'rev') { txt = L('Révision de tous tes versets', 'مراجعة كل آياتك'); ok = !!x.r; }
    else if (r.kind === 'shift') { txt = L('Pas de nouveaux versets, on décale', 'لا آيات جديدة، نؤجّل'); ok = !!x.r; }
    else if (r.kind === 'rest') txt = L('Repos', 'راحة');
    else if (r.kind === 'missed') txt = L('Rien de noté', 'لم يُسجَّل شيء');
    else if (r.kind === 'zero') txt = L('Pas de nouveaux versets', 'لا آيات جديدة');
    else if (r.kind === 'recit') { txt = L('Récitation devant Papa ou Maman', 'التسميع أمام بابا أو ماما'); ok = !!st.rec; }
    const cdl = (r.type === 'c' || r.type === 'd') && r.kind !== 'recit';
    return `<li class="${isT ? 'now' : ''}${r.kind === 'recit' ? ' rc' : ''}"><span class="dot${ok ? ' y' : ''}"></span><div><b>${esc(dLong(r.d))}</b>${isT ? `<span class="bd now">${L('Aujourd’hui', 'اليوم')}</span>` : ''}${cdl ? `<span class="bd">${L('Centre de loisirs', 'مركز الترفيه')}</span>` : ''}<p>${esc(txt)}</p></div>${ok ? `<span class="ck">${ic('check')}</span>` : ''}</li>`;
  }).join('');
  const warn = P.left > 0 ? `<p class="warn">${L(`Il reste ${N(P.left, 'v')} sans jour prévu avant la récitation. Papa ou Maman peut ajuster le planning dans l’Espace parent.`, `بقي ${N(P.left, 'v')} بلا يوم مخطط قبل التسميع. يمكن لبابا أو ماما تعديل البرنامج في ركن الوالدين.`)}</p>` : '';
  const olds = st.old.slice().reverse().map(r => `<div class="cold">${ic('crown')}<span><b>${L('Sourate ', 'سورة ')}${esc(sName(r.n))}</b><small>${r.a === 1 && r.b === SCN[r.n - 1] ? L('Toute la sourate', 'السورة كاملة') : vv(r.a, r.b)}${L(', récitée ', '، سُمّعت يوم ')}${esc(dLow(r.d))}</small></span></div>`).join('');
  const how = `<div class="card"><h2>${L(`Comment ça marche${NB}?`, 'كيف يعمل؟')}</h2><ol class="steps2"><li>${L(`Chaque jour, apprends tes nouveaux versets${NB}: ils s’allument en perles.`, G('كل يوم، احفظي آياتك الجديدة: تضيء لآلئ.', 'كل يوم، احفظ آياتك الجديدة: تضيء لآلئ.'))}</li><li>${L('Les jours de centre de loisirs, tu en apprends moins, ou on décale au lendemain.', G('في أيام مركز الترفيه، تحفظين أقل، أو نؤجّل إلى الغد.', 'في أيام مركز الترفيه، تحفظ أقل، أو نؤجّل إلى الغد.'))}</li><li>${L(`Quand les ${T} perles brillent, tu révises tous tes versets chaque jour.`, G(`عندما تلمع كل اللآلئ (${T})، تراجعين كل آياتك يوميًا.`, `عندما تلمع كل اللآلئ (${T})، تراجع كل آياتك يوميًا.`))}</li><li>${L('Le dernier week-\u2060end, tu récites ta sourate à Papa ou Maman et tu gagnes ta couronne.', G('في آخر عطلة نهاية أسبوع، تسمّعين سورتك لبابا أو ماما وتربحين تاجك.', 'في آخر عطلة نهاية أسبوع، تسمّع سورتك لبابا أو ماما وتربح تاجك.'))}</li></ol></div>`;
  $('#hs-body').innerHTML = `<div class="hsg"><div class="card"><h2>${L('Mon planning', 'برنامجي')}</h2>${warn}<ol class="tl">${items}</ol></div><div class="side">${st.rec ? certHTML(st.rec, true) : ''}${olds ? `<div class="card"><h2>${L('Mes certificats', 'شهاداتي')}</h2><div class="side" style="gap:10px">${olds}</div></div>` : ''}${how}</div></div>`;
}

/* ---------- Écran Jardin ---------- */
function renderJardin(P) {
  const t = totals(P), T = today();
  const figs = [[t.full, L(pl(t.full, 'fleur éclose', 'fleurs écloses'), 'الزهرات المتفتّحة'), 1], [`${t.learned}<small>/${TT()}</small>`, L('versets de ma sourate', 'آيات سورتي'), has('h')], [`${t.juz}<small>/${st.s.rev.l.length}</small>`, L('sourates révisées', 'السور المراجَعة'), has('j') && st.s.rev.l.length], [t.stories, L(pl(t.stories, 'histoire lue', 'histoires lues'), 'القصص المقروءة'), has('l')], [t.pages, L(pl(t.pages, 'page écrite', 'pages écrites'), 'الصفحات المكتوبة'), has('e')], [t.enDays, L(pl(t.enDays, 'jour d’anglais', 'jours d’anglais'), 'أيام الإنجليزية'), has('a')]]
    .concat(st.s.tasks.filter(id => !IDS.includes(id)).map(id => [xDays(id), xLabel(id), 1]));
  $('#jfigs').innerHTML = figs.filter(f => f[2]).map(([v, l]) => `<div class="fig"><b>${v}</b><span>${l}</span></div>`).join('');
  $('#garden').innerHTML = P.all.map(d => {
    const ds = dayStat(d, P), isT = d === T, fut = d > T, rc = P.rec.includes(d);
    const lab = isT ? L('Aujourd’hui', 'اليوم') : ds.rest ? L('Repos', 'راحة') : rc ? L('Récitation', 'التسميع') : ds.full ? L('Fleurie', 'متفتّحة') : fut ? '' : L(`${ds.n} sur ${ds.req.length}`, `${ds.n} من ${ds.req.length}`);
    return `<button class="gd${isT ? ' tdy' : ''}${fut ? ' fut' : ''}" data-act="open-day" data-d="${d}" aria-label="${esc(dLong(d))}"><span class="w">${esc(dWeek(d))}</span><span class="n">${parse(d).getDate()}</span>${flower(d, P)}<span class="lb">${lab}</span></button>`;
  }).join('');
}

/* ---------- Écran Étoiles ---------- */
function renderTresor(P) {
  const S = stars(P), B = badges(P);
  $('#tr-lead').textContent = L('Gagne des étoiles avec tes missions, puis échange-les contre des récompenses.', G('اربحي نجومًا بمهامك، ثم بدّليها بمكافآت.', 'اربح نجومًا بمهامك، ثم بدّلها بمكافآت.'));
  $('#tr-n').textContent = S.avail;
  $('#tr-sub').textContent = L(`${pl(S.avail, 'étoile', 'étoiles')} à dépenser` + (S.held ? `, ${S.held} en attente` : ''), 'نجوم يمكنك صرفها' + (S.held ? `، ${S.held} قيد الانتظار` : ''));
  $('#tr-rw').innerHTML = st.rw.list.length ? st.rw.list.map(r => {
    const pend = st.rw.req.find(q => q.rid === r.id), can = S.avail >= r.c, pct = Math.min(100, Math.round(S.avail / r.c * 100));
    const act = pend ? `<p class="pend">${L('Demande envoyée à Papa ou Maman', 'أُرسل الطلب إلى بابا أو ماما')}</p><button class="btn gold" data-act="rw-ok" data-id="${esc(pend.id)}">${L('Papa ou Maman valide', 'بابا أو ماما يوافق')}</button><button class="lnk" data-act="rw-cancel" data-id="${esc(pend.id)}">${L('Annuler ma demande', 'إلغاء طلبي')}</button>`
      : can ? `<button class="btn" data-act="rw-ask" data-id="${esc(r.id)}">${L('Je la demande', 'أطلبها')}</button>` : `<p class="need">${L(`Encore ${N(r.c - S.avail, 'st')}`, `بقي ${N(r.c - S.avail, 'st')}`)}</p>`;
    return `<article class="rw${can && !pend ? ' can' : ''}${pend ? ' pnd' : ''}"><div class="rwh"><h3>${esc(rwName(r))}</h3><span class="cost">${ic('star')}${r.c}</span></div>${pend ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>`}${act}</article>`;
  }).join('') : `<p class="small">${L('Papa ou Maman peut ajouter des récompenses dans l’Espace parent.', 'يمكن لبابا أو ماما إضافة مكافآت في ركن الوالدين.')}</p>`;
  $('#tr-got').innerHTML = st.rw.got.slice().reverse().map(x => `<li>${ic('gift')}<span><b>${esc(rwName(x))}</b><small>${L('Obtenue ', 'حصلتُ عليها يوم ')}${esc(dLow(iso(new Date(x.at))))}</small></span></li>`).join('');
  const ML = malusList(st.gid);
  $('#e-mal').hidden = !ML.length;
  $('#tr-mal').innerHTML = ML.length ? `<h3 class="malt">${L('Mes malus', 'خصوماتي')}</h3><ul class="mals">${ML.map(e => `<li class="${e.r ? 'r' : ''}"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé : la moitié est effacée', '، تم تداركه: مُحي نصفه') : ''}</small></span><b class="v">−${mv(e)}</b></li>`).join('')}</ul><p class="small" style="margin-top:10px">${L('Un malus rattrapé (une prière rattrapée, des excuses…) est divisé par deux : parles-en avec Papa ou Maman.', G('الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدثي مع بابا أو ماما.', 'الخصم الذي تم تداركه (قضاء صلاة، اعتذار…) يُقسَم على اثنين: تحدث مع بابا أو ماما.'))}</p>` : '';
  $('#tr-badges').innerHTML = B.map(b => `<div class="bg${b.ok ? ' ok' : ''}">${badge(b, 92)}<b>${esc(b.n)}</b><small>${esc(b.desc)}</small>${b.ok ? '' : `<div class="mini" aria-label="${L(`${b.cur} sur ${b.goal}`, `${b.cur} من ${b.goal}`)}"><i style="width:${Math.round(b.cur / b.goal * 100)}%"></i></div>`}</div>`).join('');
}

/* ---------- Espace parent ---------- */
function bilan(P) {
  const cnt = juzCount(), stories = [], pages = [], eng = [], list = st.s.rev.l;
  for (const d of Object.keys(st.d).sort()) {
    const x = st.d[d]; if (!x) continue;
    (x.l || []).forEach((l, i) => stories.push([d, (l && l.t) || L(`Histoire ${i + 1}`, `قصة ${i + 1}`)]));
    if (x.e && x.e.p) pages.push([d, `${N(Number(x.e.p), 'p')}${x.e.b ? ` (${x.e.b})` : ''}`]);
    if ((x.a && x.a.k || []).length || (x.a && x.a.n || '').trim()) eng.push([d, [(x.a.k || []).map(enL).filter(Boolean).join(L(', ', '، ')), x.a.m ? L(`${x.a.m} min`, N(Number(x.a.m), 'mn')) : '', (x.a.n || '').trim()].filter(Boolean).join(' ; ')]);
  }
  const revised = Object.keys(cnt).map(Number).sort((a, b) => b - a);
  return {cnt, t: totals(P), revised, todo: list.filter(n => !cnt[n]), stories, pages, eng};
}
function dayLine(d) {
  const x = st.d[d]; if (!x) return '';
  const p = [], sep = L(', ', '، ');
  if (x.h && x.h.n) p.push(L(`mémorisation +${x.h.n} v.`, `حفظ +${N(Number(x.h.n), 'v')}`));
  if (x.h && x.h.r) p.push(L('révision de la sourate', 'مراجعة السورة'));
  if ((x.j || []).length) p.push(L('Révision : ', 'مراجعة: ') + x.j.filter(n => SCN[n - 1]).map(n => (AR() ? SAR[n - 1] : SFR[n - 1])).join(sep));
  if ((x.l || []).length) p.push(L('Histoires : ', 'قصص: ') + x.l.map((l, i) => (l && l.t) || L(`histoire ${i + 1}`, `قصة ${i + 1}`)).join(sep));
  if (x.e && x.e.p) p.push(L(`Écriture ${x.e.p} p.`, `كتابة ${N(Number(x.e.p), 'p')}`) + (x.e.b ? ' (' + x.e.b + ')' : ''));
  if ((x.a && x.a.k || []).length || (x.a && x.a.n || '').trim()) p.push(L('Anglais : ', 'الإنجليزية: ') + [(x.a.k || []).map(enL).filter(Boolean).join(sep), x.a.m ? L(x.a.m + ' min', N(Number(x.a.m), 'mn')) : '', (x.a.n || '').trim()].filter(Boolean).join(sep));
  if (x.x) for (const [id, v] of Object.entries(x.x)) if (v && v.k && st.s.cust[id]) p.push(tName(id) + (v.n ? ` (${v.n})` : ''));
  return p.join(L(' ; ', '؛ '));
}
function bilanText() {
  const P = plan(), b = bilan(P), s = st.s, nm = s.name.trim(), S = stars(P), out = [], m = s.mem;
  out.push(L(`Bilan des vacances${nm ? ' de ' + nm : ''} (${dShort(s.start)} au ${dShort(s.end)})`, `حصيلة عطلة${nm ? ' ' + nm : ''} (${dShort(s.start)} إلى ${dShort(s.end)})`));
  if (has('h')) out.push(L(`Sourate ${SFR[m.n - 1]} (versets ${m.a} à ${m.b}) : ${b.t.learned} versets appris sur ${TT()}${st.rec ? ', récitée ' + dLow(st.rec.d) : ''}`, `سورة ${SAR[m.n - 1]} (الآيات ${m.a} إلى ${m.b}): ${b.t.learned} من ${TT()} محفوظة${st.rec ? '، سُمّعت يوم ' + dLow(st.rec.d) : ''}`));
  st.old.forEach(r => out.push(L(`Déjà récitée : sourate ${SFR[r.n - 1]} (versets ${r.a} à ${r.b}), ${dLow(r.d)}`, `سُمّعت سابقًا: سورة ${SAR[r.n - 1]} (الآيات ${r.a} إلى ${r.b})، ${dLow(r.d)}`)));
  if (has('j')) out.push(L(`${rName()} : ${b.t.juz} sourates révisées sur ${s.rev.l.length}`, `${rName()}: ${b.t.juz} من ${s.rev.l.length} سورة تمت مراجعتها`));
  if (has('l')) out.push(L(`Histoires en arabe (Asafeer) : ${b.t.stories}`, `قصص بالعربية (أصافير): ${b.t.stories}`));
  if (has('e')) out.push(L(`Écriture : ${b.t.pages} pages`, `الكتابة: ${N(b.t.pages, 'p')}`));
  if (has('a')) out.push(L(`Anglais (Preply) : ${b.t.enDays} jours${b.t.enMin ? ', ' + b.t.enMin + ' min' : ''}`, `الإنجليزية (Preply): ${N(b.t.enDays, 'd')}${b.t.enMin ? '، ' + N(b.t.enMin, 'mn') : ''}`));
  s.tasks.filter(id => !IDS.includes(id)).forEach(id => out.push(L(`${tName(id)} : ${N(xDays(id), 'd')}`, `${tName(id)}: ${N(xDays(id), 'd')}`)));
  out.push(L(`Journées complètes : ${b.t.full}`, `أيام مكتملة: ${b.t.full}`), L(`Étoiles gagnées : ${S.earned}`, `نجوم مكتسبة: ${S.earned}`));
  if (st.rw.got.length) out.push(L('Récompenses obtenues : ', 'مكافآت تم الحصول عليها: ') + st.rw.got.map(rwName).join(L(', ', '، ')));
  const ML = malusList(st.gid);
  if (ML.length) out.push(L(`Malus : ${ML.length}, soit −${malusSum(st.gid)} étoiles`, `الخصومات: ${ML.length}، أي −${N(malusSum(st.gid), 'st')}`));
  for (const df of Object.values(store.fam.defis)) if (!df.x && df.fin && df.k.includes(st.gid)) {
    if (df.ty === 'c') { const S = ranked(df.fin.cl.map(([g, pct, f]) => ({g, pct, f}))), me = S.find(x => x.g === st.gid); if (me) out.push(L(`${dfTitle(df)} : ${me.r === 1 ? G('1re', '1er') : me.r + 'e'} sur ${S.length} (${pctTxt(me.pct)})`, `${dfTitle(df)}: المركز ${me.r} من ${S.length} (${pctTxt(me.pct)})`)); }
    else out.push(L(`${dfTitle(df)} : ${df.fin.ok ? 'défi réussi' : 'défi non réussi'}`, `${dfTitle(df)}: ${df.fin.ok ? 'نجح التحدي' : 'لم ينجح التحدي'}`));
  }
  out.push('', L('Détail par jour', 'التفاصيل حسب اليوم'));
  for (const d of Object.keys(st.d).sort()) { const line = dayLine(d); if (line) out.push(`${dShort(d)}${L(' : ', ': ')}${line}`); }
  return out.join('\n');
}
function revSummary() {
  const Ls = st.s.rev.l; if (!Ls.length) return L('Aucune sourate pour l’instant : choisissez-en au moins une.', 'لا توجد سورة بعد: يُرجى اختيار سورة واحدة على الأقل.');
  const lo = Ls[Ls.length - 1], hi = Ls[0], de = s => (/^[AÂÀEÉÈÊIÎOÔUÛY]/i.test(s) ? 'd’' : 'de ') + s;
  if (Ls.length === 1) return L(`1 sourate${NB}: ${wj(SFR[lo - 1])}.`, `سورة واحدة: ${SAR[lo - 1]}.`);
  return L(`${Ls.length} sourates dans la liste, ${de(wj(SFR[lo - 1]))} (${lo}) à ${wj(SFR[hi - 1])} (${hi}).`, `${N(Ls.length, 's')} في القائمة، من سورة ${SAR[lo - 1]} (${lo}) إلى سورة ${SAR[hi - 1]} (${hi}).`);
}
function memNote() {
  const sel = $('#m-s'), n = $('#m-note'); if (!sel || !n) return;
  const sn = int(sel.value, 1, 114, 59), c = SCN[sn - 1], a = int(($('#m-a') || {}).value, 1, c, 1), b = int(($('#m-b') || {}).value, 1, c, c), T = Math.abs(b - a) + 1, dd = Math.ceil(T / st.s.per);
  n.textContent = T > MAXV ? L(`${MAXV} versets au plus par programme.`, `${MAXV} آية كحد أقصى لكل برنامج.`) : L(`${N(T, 'v')} au programme, environ ${N(dd, 'd')} à ${N(st.s.per, 'v')} par jour.`, `${N(T, 'v')} في البرنامج، حوالي ${N(dd, 'd')} بمعدل ${N(st.s.per, 'v')} يوميًا.`);
}
/* La sauvegarde ne contient ni code parent, ni clé de famille, ni les données des autres tablettes. */
function exportText() {
  const mine = new Set(store.kids.map(k => k.gid));
  const keep = (o, ok) => Object.fromEntries(Object.entries(o).filter(([k, v]) => ok(k, v)));
  const fam = {
    defis: keep(store.fam.defis, (id, d) => d.k.some(g => mine.has(g))),
    malus: keep(store.fam.malus, g => mine.has(g)),
    enfants: {},
    dirty: keep(store.fam.dirty, k => /^(defis|malus)\//.test(k)),
  };
  return JSON.stringify({...store, pin: '', sync: null, fam});
}
function afterRestore() { switchKid(store.cur); applyLang(); save(); saveNow(); render(); }
/* Le code parent, la famille et les autres enfants restent ceux de la tablette. */
function restore(x) {
  const {pin, sync, fam} = store;
  store = Array.isArray(x.kids) ? normStore(x) : migrate(x);
  store.pin = pin; store.sync = sync; store.fam.enfants = fam.enfants;
  store.kids.forEach(k => { k.ok = true; });
  afterRestore();
}
function backupExtras() {
  const undo = LS && LS.getItem(UNDO_KEY) ? `<button class="btn2" data-act="bk-undo">${
    L('Annuler la dernière restauration', 'التراجع عن آخر استرجاع')}</button>` : '';
  if (!badKeys().length) return undo;
  return undo + `<p class="small">${L('Des données n’ont pas pu être lues. Copiez-les pour ne pas les perdre.',
    'تعذّرت قراءة بعض البيانات. انسخوها حتى لا تضيع.')}</p><button class="btn2" data-act="bk-illisible">${
    L('Copier les données illisibles', 'نسخ البيانات غير المقروءة')}</button>`;
}
function renderParent(P) {
  const s = st.s, T = today(), S = stars(P), B = bilan(P), t = B.t, nm = s.name.trim(), who = nm ? esc(nm) : L('votre enfant', 'طفلك'), m = s.mem, mc = SCN[m.n - 1], inL = new Set(s.rev.l);
  $('#p-sub').textContent = store.kids.length > 1 ? L(`Réglages et bilan de ${nm || 'cet enfant'}.`, `إعدادات وحصيلة ${nm || 'هذا الطفل'}.`) : L('Enfants, tâches, sourates, planning, récompenses et bilan.', 'الأطفال، المهام، السور، البرنامج، المكافآت والحصيلة.');
  $('#plg').textContent = L('العربية', 'Français');
  const stp = (k, lab, lo, hi) => `<div class="kv"><span>${lab}</span><div class="stp"><button data-act="st" data-k="${k}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${s[k] <= lo ? 'disabled' : ''}>−</button><output>${s[k]}</output><button data-act="st" data-k="${k}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${s[k] >= hi ? 'disabled' : ''}>+</button></div></div>`;
  const prow = P.all.map(d => {
    const r = P.by[d], rc = P.rec.includes(d), ty = s.types[d] || 'n';
    const res = rc ? (st.rec ? L('Récitée', 'تمّ التسميع') : L('Récitation', 'تسميع')) : r.kind === 'learn' ? (r.n === 1 ? L(`v. ${r.from}`, `الآية ${r.from}`) : L(`v. ${r.from} à ${r.to}`, `الآيات ${r.from} إلى ${r.to}`)) : ({rev: L('Révision', 'مراجعة'), rest: L('Repos', 'راحة'), shift: L('Décalé', 'تأجيل'), missed: L('Rien noté', 'لا شيء'), zero: L('0 verset', '0 آية')}[r.kind] || '');
    const seg = rc ? `<div class="segx">${L('Week-\u2060end de récitation', 'عطلة التسميع')}</div>` : `<div class="seg" role="group" aria-label="${esc(L('Type de journée, ', 'نوع اليوم، ') + dLow(d))}">${TYPES.map(([k, f, a]) => `<button data-act="type" data-d="${d}" data-t="${k}" aria-pressed="${ty === k}">${L(f, a)}</button>`).join('')}</div>`;
    return `<div class="prow${d === T ? ' now' : ''}"><b>${esc(dShort(d))}</b>${seg}<span class="res${r.planned ? '' : ' past'}">${esc(res)}</span></div>`;
  }).join('');
  const kids = store.kids.map(k => `<button class="kch${k.id === st.id ? ' on' : ''}" data-act="pkid" data-id="${esc(k.id)}" style="--km:${kidColor(k)}" aria-pressed="${k.id === st.id}"><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</button>`).join('');
  const reqs = st.rw.req.map(q => `<div class="preq"><span><b>${esc(rwName(q))}</b><small>${L(`${N(q.c, 'st')}, demandée ${dLow(iso(new Date(q.at)))}`, `${N(q.c, 'st')}، طُلبت يوم ${dLow(iso(new Date(q.at)))}`)}</small></span><button class="btn2 main" data-act="rw-grant" data-id="${esc(q.id)}">${L('Accorder', 'موافقة')}</button><button class="btn2" data-act="rw-refuse" data-id="${esc(q.id)}">${L('Refuser', 'رفض')}</button></div>`).join('');
  const rwl = st.rw.list.map(r => `<div class="prw"><input class="in" id="rwt-${esc(r.id)}" data-rw="${esc(r.id)}" dir="auto" maxlength="60" autocomplete="off" value="${esc(rwName(r))}" aria-label="${L('Nom de la récompense', 'اسم المكافأة')}"><div class="stp"><button data-act="rw-c" data-id="${esc(r.id)}" data-v="-1" aria-label="${L('Moins d’étoiles', 'نجوم أقل')}">−</button><output>${r.c}</output><button data-act="rw-c" data-id="${esc(r.id)}" data-v="1" aria-label="${L('Plus d’étoiles', 'نجوم أكثر')}">+</button></div><button class="x" data-act="rw-del" data-id="${esc(r.id)}" aria-label="${L('Supprimer cette récompense', 'حذف هذه المكافأة')}">${ic('x')}</button></div>`).join('');
  const lst = (title, arr, on) => on ? `<h3 class="h3">${title}</h3>${arr.length ? `<ul class="bl">${arr.map(([d, x]) => `<li><b>${esc(dShort(d))}</b> ${esc(x)}</li>`).join('')}</ul>` : `<p class="small">${L('Rien de noté pour l’instant.', 'لا شيء مسجّل بعد.')}</p>`}` : '';
  const figs = [[`${t.learned}/${TT()}`, L('versets mémorisés', 'الآيات المحفوظة'), has('h')], [`${t.juz}/${s.rev.l.length}`, L('sourates révisées', 'السور المراجَعة'), has('j')], [t.stories, L(pl(t.stories, 'histoire lue', 'histoires lues'), 'القصص المقروءة'), has('l')], [t.pages, L(pl(t.pages, 'page écrite', 'pages écrites'), 'الصفحات المكتوبة'), has('e')], [t.enDays, L(pl(t.enDays, 'jour d’anglais', 'jours d’anglais'), 'أيام الإنجليزية'), has('a')], [t.full, L(pl(t.full, 'journée complète', 'journées complètes'), 'الأيام المكتملة'), true]]
    .concat(s.tasks.filter(id => !IDS.includes(id)).map(id => [xDays(id), xLabel(id), true])).filter(f => f[2]).map(([v, l]) => `<div class="pf"><b>${v}</b><span>${l}</span></div>`).join('');
  const xNotes = s.tasks.filter(id => !IDS.includes(id) && st.s.cust[id].note).map(id => lst(esc(tName(id)), Object.keys(st.d).sort().filter(d => st.d[d] && st.d[d].x && st.d[d].x[id] && (st.d[d].x[id].n || '').trim()).map(d => [d, st.d[d].x[id].n.trim()]), true)).join('');
  const allIn = (lo, hi) => rng(lo, hi).every(n => inL.has(n));
  const tlist = s.tasks.map((id, i) => `<div class="tk" style="--c:${tColor(id)}"><span class="ico2">${ic(tIcon(id))}</span><span><b>${esc(tName(id))}</b>${tSub(id) ? `<small>${esc(tSub(id))}</small>` : ''}</span><span class="tka"><button data-act="tk-up" data-id="${esc(id)}" aria-label="${L('Monter', 'تحريك للأعلى')}" ${i === 0 ? 'disabled' : ''}>${ic('up')}</button><button data-act="tk-down" data-id="${esc(id)}" aria-label="${L('Descendre', 'تحريك للأسفل')}" ${i === s.tasks.length - 1 ? 'disabled' : ''}>${ic('down')}</button><button data-act="tk-del" data-id="${esc(id)}" aria-label="${L('Retirer cette tâche', 'إزالة هذه المهمة')}" ${s.tasks.length < 2 ? 'disabled' : ''}>${ic('x')}</button></span></div>`).join('');
  const removed = IDS.concat(Object.keys(s.cust)).filter(id => !s.tasks.includes(id)), col0 = freeCol();
  const app = isApp(), framed = isFramed();
  $('#pbody').innerHTML =
    (reqs ? `<div class="card wide"><h2>${L('Demandes de récompense', 'طلبات المكافآت')}</h2><p class="lead2">${L(`${who} aimerait échanger ses étoiles.`, G(`تودّ ${who} استبدال نجومها.`, `يودّ ${who} استبدال نجومه.`))}</p>${reqs}</div>` : '') +
    `<div class="card wide" id="c-kids"><h2>${L('Enfants', 'الأطفال')}</h2><div class="kidrow">${kids}<button class="kch add" data-act="kid-add"><span class="av">+</span>${L('Ajouter un enfant', 'إضافة طفل')}</button></div><p class="small">${L(`Les réglages ci-dessous concernent <b>${who}</b>. Chaque enfant a son programme, ses étoiles et ses récompenses${store.kids.length > 1 ? '. Au lancement, l’application demande «\u00a0Qui es-tu\u00a0?\u00a0»' : ''}.`, `الإعدادات أدناه تخصّ <b>${who}</b>. لكل طفل برنامجه ونجومه ومكافآته${store.kids.length > 1 ? '. عند الفتح، يسأل التطبيق «من أنت؟»' : ''}.`)}</p><button class="btn2" data-act="kid-edit">${L('Modifier le profil', 'تعديل الملف')}</button>${store.kids.length > 1 ? `<button class="btn2 danger" data-act="kid-del">${L('Supprimer ce profil', 'حذف هذا الملف')}</button>` : ''}</div>` +
    `<div class="card wide" id="c-tasks"><h2>${L('Tâches du programme', 'مهام البرنامج')}</h2><p class="lead2">${L(`Ajoutez, retirez ou changez l’ordre des tâches de ${who}. Chaque tâche est un pétale de la fleur du jour et rapporte une étoile.`, `يمكن إضافة مهام ${who} أو إزالتها أو تغيير ترتيبها. كل مهمة بتلة من زهرة اليوم وتربح نجمة.`)}</p><div class="tkl">${tlist}</div>
      ${removed.length ? `<p class="lab">${L('Tâches retirées : touchez pour les remettre', 'مهام مُزالة: اضغط لإرجاعها')}</p><div class="chips">${removed.map(id => `<button class="chip" data-act="tk-on" data-id="${esc(id)}">+ ${esc(tName(id))}</button>`).join('')}</div>` : ''}
      <h3 class="h3">${L('Ajouter une tâche', 'إضافة مهمة')}</h3><label class="lab" for="tk-name">${L('Nom de la tâche', 'اسم المهمة')}</label><input class="in" id="tk-name" dir="auto" maxlength="40" autocomplete="off" placeholder="${L('Par exemple : Lecture en français', 'مثلًا: القراءة بالفرنسية')}">
      <p class="lab">${L('Idées', 'أفكار')}</p><div class="chips">${IDEAS.map(([k, f, a]) => `<button class="chip" data-act="tk-idea" data-k="${k}">${esc(L(f, a))}</button>`).join('')}</div>
      <p class="lab" id="tk-icl">${L('Icône', 'الأيقونة')}</p><div class="icg" role="radiogroup" aria-labelledby="tk-icl">${ICN.map(([k, f, a], i) => `<label><input type="radio" name="tk-ic" value="${k}" ${i === 0 ? 'checked' : ''} aria-label="${esc(L(f, a))}"><span>${ic(k)}</span></label>`).join('')}</div>
      <p class="lab" id="tk-col">${L('Couleur', 'اللون')}</p><div class="cog" role="radiogroup" aria-labelledby="tk-col">${Object.entries(CCOL).map(([k, c]) => `<label><input type="radio" name="tk-col" value="${k}" ${k === col0 ? 'checked' : ''} aria-label="${esc(L(c[3], c[4]))}"><span style="--sw:${c[0]}"></span></label>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="tk-note">${L('Ajouter une note « ce que j’ai fait »', 'إضافة ملاحظة «ماذا فعلتُ»')}</label>
      <button class="btn2 main" data-act="tk-add">${L('Ajouter la tâche', 'إضافة المهمة')}</button></div>` +
    (has('h') ? `<div class="card wide" id="c-plan"><h2>${L('Planning de mémorisation', 'برنامج الحفظ')}</h2><p class="lead2">${L(`Choisissez le type de chaque journée${NB}: le planning se recalcule tout seul.`, 'يُرجى اختيار نوع كل يوم: يُعاد حساب البرنامج تلقائيًا.')}</p>${stp('per', L('Jour normal, versets par jour', 'يوم عادي، عدد الآيات يوميًا'), 1, 6)}${stp('cdl', L('Jour de centre de loisirs, versets', 'يوم مركز الترفيه، عدد الآيات'), 0, 6)}
      <p class="legend">${L(`<b>Centre</b>${NB}: jour de centre de loisirs, ${N(s.cdl, 'v')}. <b>Décalé</b>${NB}: pas de nouveaux versets, la suite glisse au lendemain. <b>Repos</b>${NB}: journée libre, aucune mission.`, `<b>مركز</b>: يوم مركز الترفيه، ${N(s.cdl, 'v')}. <b>تأجيل</b>: لا آيات جديدة، ينتقل الباقي إلى الغد. <b>راحة</b>: يوم حر، بلا مهام.`)}</p>
      ${P.left > 0 ? `<p class="warn">${L(`Il manque ${N(P.left, 'v')} avant le week-\u2060end de récitation${NB}: repassez un jour en Normal ou augmentez le rythme.`, `ينقص ${N(P.left, 'v')} قبل عطلة التسميع: يُرجى إعادة يوم إلى «عادي» أو زيادة الوتيرة.`)}</p>` : `<p class="okm">${L(`Les ${TT()} versets tiennent avant le week-\u2060end de récitation.`, `كل الآيات (${TT()}) مبرمجة قبل عطلة التسميع.`)}</p>`}<div>${prow}</div></div>` : '') +
    (has('h') ? `<div class="card" id="c-sour"><h2>${L('Sourate à mémoriser', 'السورة المراد حفظها')}</h2><label class="lab" for="m-s">${L('Sourate', 'السورة')}</label><select class="in" id="m-s">${SFR.map((f, i) => `<option value="${i + 1}"${i + 1 === m.n ? ' selected' : ''}>${i + 1}. ${esc(L(f, SAR[i]))} (${N(SCN[i], 'v')})</option>`).join('')}</select>
      <div class="two"><div><label class="lab" for="m-a">${L('Du verset', 'من الآية')}</label><input class="in" id="m-a" type="number" inputmode="numeric" min="1" max="${mc}" value="${m.a}"></div><div><label class="lab" for="m-b">${L('Au verset', 'إلى الآية')}</label><input class="in" id="m-b" type="number" inputmode="numeric" min="1" max="${mc}" value="${m.b}"></div></div>
      <p class="note" id="m-note"></p><button class="btn2 main" data-act="mem-ok">${L('Appliquer', 'تطبيق')}</button><p class="small" style="margin-top:10px">${L('Le collier, le planning, les badges et la récitation suivent ce choix.', 'العقد والبرنامج والشارات والتسميع تتبع هذا الاختيار.')}</p></div>` : `<div class="card" id="c-sour"><h2>${L('Sourate à mémoriser', 'السورة المراد حفظها')}</h2><p class="small">${L('La tâche Mémorisation est retirée. Remettez-la dans Tâches du programme pour choisir une sourate.', 'مهمة الحفظ مُزالة. يُرجى إرجاعها في مهام البرنامج لاختيار سورة.')}</p></div>`) +
    (has('j') ? `<div class="card" id="c-rev"><h2>${L('Sourates à réviser', 'السور المراد مراجعتها')}</h2><label class="lab" for="r-t">${L('Nom de la révision', 'اسم المراجعة')}</label><input class="in" id="r-t" dir="auto" maxlength="40" autocomplete="off" value="${esc(rName())}">
      <p class="lab">${L('Ajouter ou retirer un juz entier', 'إضافة أو إزالة جزء كامل')}</p><div class="chips">${JUZ.map(([k, f, a, lo, hi]) => `<button class="chip" data-act="juzp" data-k="${k}" aria-pressed="${allIn(lo, hi)}">${L(f, a)}</button>`).join('')}</div>
      <p class="small" style="margin-top:10px">${esc(revSummary())}</p>
      <details class="pick" id="r-pick"${ui.pickOpen ? ' open' : ''}><summary>${L('Choisir sourate par sourate', 'اختيار سورة سورة')}</summary><div class="pg2">${SFR.map((f, i) => `<button class="sp${inL.has(i + 1) ? ' on' : ''}" data-act="revt" data-n="${i + 1}" aria-pressed="${inL.has(i + 1)}"><b>${i + 1}</b>${esc(L(f, SAR[i]))}</button>`).join('')}</div></details></div>` : '') +
    (has('h') ? `<div class="card" id="c-rec"><h2>${L('Récitation finale', 'التسميع الأخير')}</h2>${st.rec ? `<p class="okm">${L(`Récitation validée ${esc(dLow(st.rec.d))}.`, `تمّ تأكيد التسميع يوم ${esc(dLow(st.rec.d))}.`)}</p><button class="btn2" data-act="rec-undo">${L('Annuler la validation', 'إلغاء التأكيد')}</button>` : `<p class="small">${L(`${P.rec.length ? `Prévue ${P.rec.length > 1 ? 'le week-\u2060end du ' : 'le '}${esc(dLow(P.rec[0]))}. ` : ''}Quand ${who} a récité ${esc(mWhat())}, validez ici ou depuis sa mission du jour.`, `${P.rec.length ? `مقرّر يوم ${esc(dLow(P.rec[0]))}. ` : ''}عندما ${G('تسمّع', 'يسمّع')} ${who} ${esc(mWhat())}، يُرجى التأكيد هنا أو من مهمة اليوم.`)}</p><button class="btn2 main" data-act="rec-ok">${L('Valider la récitation', 'تأكيد التسميع')}</button>`}</div>` : '') +
    `<div class="card" id="c-set"><h2>${L('Réglages', 'الإعدادات')}</h2><p class="lab" id="lgl">${L('Langue de l’application', 'لغة التطبيق')}</p><div class="seg2" role="radiogroup" aria-labelledby="lgl"><label><input type="radio" name="p-lang" value="fr" ${AR() ? '' : 'checked'}><span>Français</span></label><label><input type="radio" name="p-lang" value="ar" ${AR() ? 'checked' : ''}><span>العربية</span></label></div>
      <div class="two"><div><label class="lab" for="p-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="p-start" value="${s.start}"></div><div><label class="lab" for="p-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="p-end" value="${s.end}"></div></div>
      ${has('l') ? stp('goal', L('Histoires à lire par jour', 'عدد القصص يوميًا'), 1, 6) : ''}
      <label class="lab" for="p-pin">${L('Code parent à 4 chiffres (pour toute la famille)', 'رمز الوالدين من 4 أرقام (لكل العائلة)')}</label><div class="row"><input class="in" id="p-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${store.pin ? L('Nouveau code', 'رمز جديد') : L('Choisir un code', 'اختيار رمز')}"><button class="addb" data-act="pin-save">${L('Enregistrer', 'حفظ')}</button></div>${store.pin ? `<button class="lnk" data-act="pin-del">${L('Supprimer le code', 'حذف الرمز')}</button>` : `<p class="warn">${L('Sans code, un calcul protège l’Espace parent.', 'بدون رمز، تحمي عملية حسابية ركن الوالدين.')}</p>`}</div>` +
    `<div class="card wide" id="c-rw"><h2>${L('Récompenses et étoiles', 'المكافآت والنجوم')}</h2><div class="pfs"><div class="pf"><b>${S.earned}</b><span>${L('étoiles gagnées', 'النجوم المكتسبة')}</span></div><div class="pf"><b>${S.spent}</b><span>${L('dépensées', 'المصروفة')}</span></div><div class="pf"><b>${S.held}</b><span>${L('en attente', 'قيد الانتظار')}</span></div><div class="pf"><b>${S.avail}</b><span>${L('disponibles', 'المتاحة')}</span></div>${S.mal ? `<div class="pf"><b dir="ltr">−${S.mal}</b><span>${L('retirées par des malus', 'خُصمت بسبب الخصومات')}</span></div>` : ''}</div>
      <p class="small">${L('1 étoile par mission faite, 2 de plus quand toutes les missions du jour sont faites, 10 pour chaque récitation validée. Les malus retirent des étoiles.', 'نجمة لكل مهمة منجزة، ونجمتان إضافيتان عند إنجاز كل مهام اليوم، و10 نجوم لكل تسميع مؤكَّد. الخصومات تنقص النجوم.')}</p>
      <div class="kv"><span>${L('Étoiles bonus données', 'نجوم إضافية ممنوحة')}</span><div class="stp"><button data-act="bonus" data-v="-1" aria-label="${L('Retirer une étoile bonus', 'سحب نجمة إضافية')}" ${st.bonus ? '' : 'disabled'}>−</button><output>${st.bonus || 0}</output><button data-act="bonus" data-v="1" aria-label="${L('Donner une étoile bonus', 'منح نجمة إضافية')}">+</button></div></div>
      <h3 class="h3">${L(`Liste des récompenses de ${who}`, `قائمة مكافآت ${who}`)}</h3><p class="small">${L('Modifiez le nom et le prix en étoiles.', 'يمكن تعديل الاسم والسعر بالنجوم.')}</p><div class="prws">${rwl || `<p class="small">${L('Aucune récompense pour l’instant.', 'لا توجد مكافآت حاليًا.')}</p>`}</div><button class="btn2" data-act="rw-add">${L('Ajouter une récompense', 'إضافة مكافأة')}</button>
      ${st.rw.got.length ? `<h3 class="h3">${L('Déjà obtenues', 'تم الحصول عليها')}</h3><ul class="bl">${st.rw.got.map(x => `<li><b>${esc(dShort(iso(new Date(x.at))))}</b> ${esc(rwName(x))}${L(', ', '، ')}${N(x.c, 'st')}</li>`).join('')}</ul>` : ''}</div>` +
    malusCard() + defisCard() + famCard() +
    `<div class="card wide" id="c-bil"><h2>${L(`Bilan des vacances de ${who}`, `حصيلة عطلة ${who}`)}</h2><div class="pfs">${figs}</div>
      ${has('j') ? `<h3 class="h3">${esc(rName())}</h3><p class="small">${B.revised.length ? L(`Révisées${NB}: `, 'تمت مراجعتها: ') + B.revised.map(n => `${esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))} ×${B.cnt[n]}`).join(L(', ', '، ')) : L('Aucune sourate révisée pour l’instant.', 'لم تتم مراجعة أي سورة بعد.')}</p>${B.revised.length && B.todo.length ? `<p class="small">${L(`Pas encore révisées${NB}: `, 'لم تتم مراجعتها بعد: ')}${B.todo.map(n => esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))).join(L(', ', '، '))}</p>` : ''}` : ''}
      ${lst(L('Histoires en arabe', 'قصص بالعربية'), B.stories, has('l'))}${lst(L('Écriture', 'الكتابة'), B.pages, has('e'))}${lst(L('Anglais', 'الإنجليزية'), B.eng, has('a'))}${xNotes}${lst(L('Malus', 'الخصومات'), malusList(st.gid).map(e => [e.d, `${malName(e)} −${mv(e)}${e.r ? L(' (rattrapé)', ' (تم تداركه)') : ''}`]), malusList(st.gid).length > 0)}
      <button class="btn2 main" data-act="bilan-copy">${L('Copier le bilan', 'نسخ الحصيلة')}</button></div>` +
    `<div class="card" id="c-bk"><h2>${L('Sauvegarde', 'النسخ الاحتياطي')}</h2><p class="small">${L(`Les données de tous les enfants restent sur cet appareil${NB}: rien n’est envoyé sur Internet. Copiez la sauvegarde de temps en temps.`, 'تبقى بيانات كل الأطفال على هذا الجهاز: لا يُرسَل أي شيء عبر الإنترنت. يُنصح بنسخ النسخة الاحتياطية من حين لآخر.')}</p><button class="btn2 main" data-act="bk-copy">${L('Copier la sauvegarde', 'نسخ النسخة الاحتياطية')}</button>${framed ? '' : `<button class="btn2" data-act="bk-dl">${L('Télécharger la sauvegarde', 'تنزيل النسخة الاحتياطية')}</button>`}
      <label class="lab" for="bk-in">${L('Restaurer une sauvegarde', 'استرجاع نسخة احتياطية')}</label><textarea class="in ta" id="bk-in" rows="3" placeholder="${L('Collez ici le texte de la sauvegarde', 'ألصق هنا نص النسخة الاحتياطية')}"></textarea><button class="btn2" data-act="bk-load">${L('Restaurer', 'استرجاع')}</button><button class="btn2 danger" data-act="reset">${L('Tout effacer', 'مسح كل شيء')}</button>${backupExtras()}</div>` +
    `<div class="card"><h2>${L('Installer sur la tablette', 'التثبيت على اللوحة')}</h2>${app ? `<p class="okm">${L('L’application est installée sur cet appareil.', 'التطبيق مثبّت على هذا الجهاز.')}</p>` : L(`<ol class="steps"><li>Sur la tablette, ouvrez l’adresse de l’application dans Chrome.</li><li>Menu ⋮, puis «${NB}Ajouter à l’écran d’accueil${NB}» ou «${NB}Installer l’application${NB}».</li><li>Avec Family Link, si Chrome n’autorise que certains sites, ajoutez l’adresse dans Family Link, Paramètres (ou Contrôles), Google Chrome et Web.</li></ol>`, '<ol class="steps"><li>افتح عنوان التطبيق في Chrome على اللوحة.</li><li>القائمة ⋮، ثم «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</li><li>مع Family Link، إذا كان Chrome لا يسمح إلا ببعض المواقع، أضف العنوان في تطبيق Family Link، ضمن إعدادات Google Chrome والويب.</li></ol>')}${framed ? `<p class="small">${L(`Vous regardez l’aperçu${NB}: pour la tablette, utilisez la version installable.`, 'هذه معاينة: للوحة، استخدم النسخة القابلة للتثبيت.')}</p><claude-share></claude-share>` : ''}</div>`;
  $$('#v-parent .jump button').forEach(b => { b.hidden = !document.getElementById(b.dataset.v); });
  memNote();
}

/* ---------- Rendu général ---------- */
function focusKey(el) {
  if (el.id) return '#' + CSS.escape(el.id);
  const a = el.dataset && el.dataset.act; if (!a) return null;
  let s = `[data-act="${CSS.escape(a)}"]`;
  for (const k of ['k', 'n', 'm', 'd', 't', 'i', 'v', 'id']) if (el.dataset[k] != null) s += `[data-${k}="${CSS.escape(el.dataset[k])}"]`;
  return s;
}
function render(P = plan()) {
  const hb = $('.tabs [data-v="hashr"]'), db = $('.tabs [data-v="defis"]'), nd = !myDefis().length;
  if (hb) hb.hidden = !has('h'); if (db) db.hidden = nd;
  if ((ui.view === 'hashr' && !has('h')) || (ui.view === 'defis' && nd)) { show('aujourdhui', true); return; }
  const ae = document.activeElement, key = ae && ae !== document.body && !$('#sheet').contains(ae) ? focusKey(ae) : null;
  if (ui.view === 'aujourdhui') renderToday(P);
  else if (ui.view === 'hashr') renderHashr(P);
  else if (ui.view === 'jardin') renderJardin(P);
  else if (ui.view === 'tresor') renderTresor(P);
  else if (ui.view === 'defis') renderDefis();
  else renderParent(P);
  if (key && !document.contains(ae)) { const el = $(key); if (el) try { el.focus({preventScroll: true}); } catch (e) {} }
}
const bump = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
function sync(full = true, extra = {}) {
  const d = ui.day, pv = ui.prev && ui.prev.d === d ? ui.prev : null, P = plan(), ds = dayStat(d, P);
  if (full) render(P); else refresh(P, ds);
  const cel = {...extra};
  if (ui.view === 'aujourdhui' && pv) {
    const nw = ds.done.filter(id => !pv.done.includes(id));
    nw.forEach(id => bump($('#pan-' + id), 'just'));
    if (nw.length) buzz(18);
    if (!pv.full && ds.full) cel.full = d;
  }
  ui.prev = {d, done: ds.done, full: ds.full};
  const nb = newBadges(P); if (nb.length) cel.badges = nb;
  if (cel.full || cel.badges || cel.recit || cel.gift || cel.prize) setTimeout(() => celebrate(cel), 380);
  save();
}
function show(v, replace) {
  if (ui.view === 'parent' && v !== 'parent') ui.unlocked = false;
  ui.view = v;
  VIEWS.forEach(x => { const el = $('#v-' + x); if (el) el.hidden = x !== v; });
  $$('.tabs button').forEach(b => { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (location.hash.slice(1) !== v) { if (replace) location.replace('#' + v); else location.hash = v; }
  render();
  window.scrollTo(0, 0);
}
function go(v) {
  if (!VIEWS.includes(v)) v = 'aujourdhui';
  if (v === ui.view) { render(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
  if (v === 'parent' && !ui.unlocked) { gate(() => show('parent')); return; }
  show(v);
}
function switchKid(id) {
  const k = store.kids.find(x => x.id === id); if (!k) return;
  store.cur = k.id; st = k; applyTheme();
  ui.day = today(); ui.prev = null; ui.lastStars = null; ui.hEdit = null; ui.lDraft = ''; ui.pickOpen = false;
  newBadges(plan()); save();
}
function setLang(v) {
  const nv = v === 'ar' ? 'ar' : 'fr'; if (nv === store.lang) return;
  store.lang = nv; applyLang(); save(); ui.lastStars = null; $('#toast').classList.remove('on');
  const nk = $('#neck1'), nk2 = $('#neck2'); if (nk) nk.dataset.w = ''; if (nk2) nk2.dataset.w = '';
  render();
}

/* ---------- Famille connectée (base Firebase du parent) ---------- */
const SY = {busy: false, again: false, timer: 0, soon: 0, ok: null};
const famUrl = (p = '') => `${store.sync.url}/familles/${store.sync.fam}${p}.json`;
async function fbReq(method, url, body) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, to = ctl ? setTimeout(() => ctl.abort(), 15000) : 0;
  try {
    const r = await fetch(url, {method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body), signal: ctl ? ctl.signal : undefined});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
function mergeU(dst, src, norm) { if (!obj(src)) return; for (const [id, v] of Object.entries(src)) { const n = norm(v, id); if (n && (!dst[id] || n.u > dst[id].u)) dst[id] = n; } }
const famSig = () => JSON.stringify([store.fam.defis, store.fam.malus, store.fam.enfants]);
const kidUp = k => ({p: {n: k.s.name.trim(), g: k.s.g, th: k.s.theme}, j: daysOf(k, upFrom(k)), u: Date.now()});
const hm = t => new Date(t).toLocaleTimeString(AR() ? 'ar-u-nu-latn' : 'fr-FR', {hour: '2-digit', minute: '2-digit'});
function awardPrizes() {
  for (const k of store.kids) for (const df of Object.values(store.fam.defis)) {
    if (df.x || !df.fin || !df.b || !k.ok || k.prix.some(p => p.id === df.id)) continue;
    if (df.ty === 'e' ? df.fin.ok && df.k.includes(k.gid) : df.fin.w.includes(k.gid)) { k.prix.push({id: df.id, t: dfTitle(df), v: df.b, at: Date.now()}); if (k === st) ui.newPrize = df.id; }
  }
}
function isTyping() { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(radio|checkbox|button)$/.test(a.type); }
function softRender() { if (isTyping()) ui.later = true; else render(); }
function afterFam() { if (ui.newPrize && $('#sheet').hidden) { const df = store.fam.defis[ui.newPrize]; ui.newPrize = null; if (df) setTimeout(() => celebrate({prize: df}), 300); } }
function schedule() { clearTimeout(SY.timer); if (store.sync && !document.hidden) SY.timer = setTimeout(syncNow, 60000); }
function syncSoon() { if (!store.sync) return; clearTimeout(SY.soon); SY.soon = setTimeout(syncNow, 4000); }
async function syncNow() {
  if (!store.sync) return;
  if (SY.busy) { SY.again = true; return; }
  SY.busy = true; SY.again = false; clearTimeout(SY.timer); clearTimeout(SY.soon);
  const before = famSig(), known = new Set(Object.keys(store.fam.malus[st.gid] || {}));
  try {
    const cloud = (await fbReq('GET', famUrl())) || {};
    if (!obj(cloud.info)) throw new Error('famille');
    mergeU(store.fam.defis, cloud.defis, normDefi);
    if (obj(cloud.malus)) for (const [g, m] of Object.entries(cloud.malus)) if (okId(g) && store.fam.dirty['malus/' + g] !== 'del') mergeU(store.fam.malus[g] ||= {}, m, normMal);
    const lg = new Set(store.kids.map(k => k.gid)), ens = {};
    if (obj(cloud.enfants)) for (const [g, e] of Object.entries(cloud.enfants)) if (okId(g) && !lg.has(g) && store.fam.dirty['enfants/' + g] !== 'del') { const n = normEnf(e); if (n) ens[g] = n; }
    store.fam.enfants = ens;
    const patch = {}, sent = {...store.fam.dirty};
    for (const k of store.kids) if (k.ok) patch['enfants/' + k.gid] = kidUp(k);
    for (const [key, v] of Object.entries(sent)) {
      if (v === 'del') { patch[key] = null; continue; }
      const p = key.split('/'), val = p[0] === 'defis' ? store.fam.defis[p[1]] : p[0] === 'malus' ? (store.fam.malus[p[1]] || {})[p[2]] : undefined;
      if (val) patch[key] = val;
    }
    await fbReq('PATCH', famUrl(), patch);
    for (const key of Object.keys(sent)) if (store.fam.dirty[key] === sent[key]) delete store.fam.dirty[key];
    store.sync.last = Date.now(); SY.ok = true;
  } catch (e) { SY.ok = false; }
  SY.busy = false;
  if (!store.sync) return;
  awardPrizes();
  const fresh = malusList(st.gid).filter(e => !known.has(e.id) && Date.now() - e.at < 864e5);
  saveNow();
  if (famSig() !== before || ui.view === 'parent' || ui.view === 'defis') softRender();
  if (fresh.length) toast(L(`Nouveau malus${NB}: ${malName(fresh[0])} (−${mv(fresh[0])})`, `خصم جديد: ${malName(fresh[0])} (−${mv(fresh[0])})`));
  afterFam();
  if (SY.again) syncSoon(); else schedule();
}
const joinLink = () => `${location.origin}${location.pathname}#famille=${encodeURIComponent(store.sync.url)}~${store.sync.fam}`;
function parseJoin(s) {
  s = String(s || '').trim(); const m = s.match(/famille=([^\s&]+)/); if (m) s = m[1];
  const i = s.lastIndexOf('~'); if (i < 1) return null;
  let url; try { url = decodeURIComponent(s.slice(0, i)).trim().replace(/\/+$/, ''); } catch (e) { return null; }
  const fam = s.slice(i + 1);
  return okUrl(url) && /^[A-Za-z0-9]{20,40}$/.test(fam) ? {url, fam} : null;
}
function famReset() {
  const lg = new Set(store.kids.map(k => k.gid));
  store.sync = null; store.fam.enfants = {}; clearTimeout(SY.timer); clearTimeout(SY.soon); SY.ok = null;
  for (const [id, d] of Object.entries(store.fam.defis)) if (d.k.some(g => !lg.has(g))) delete store.fam.defis[id];
  for (const g of Object.keys(store.fam.malus)) if (!lg.has(g)) delete store.fam.malus[g];
  for (const k of Object.keys(store.fam.dirty)) if (!/^(defis|malus)\//.test(k)) delete store.fam.dirty[k];
  /* ce qui a été créé sur cette tablette repart vers la nouvelle famille */
  for (const [id, d] of Object.entries(store.fam.defis)) store.fam.dirty['defis/' + id] = 1;
  for (const [g, m] of Object.entries(store.fam.malus)) for (const id of Object.keys(m)) store.fam.dirty[`malus/${g}/${id}`] = 1;
}
async function famCreate() {
  const url = String(ui.fbUrl || ($('#fb-url') || {}).value || '').trim().replace(/\/+$/, '');
  if (!okUrl(url)) { toast(L('Adresse non reconnue : elle commence par https:// et finit par firebasedatabase.app.', 'العنوان غير صالح: يبدأ بـ https:// وينتهي بـ firebasedatabase.app.')); return; }
  toast(L('Connexion à la base…', 'جارٍ الاتصال بالقاعدة…'));
  let fam;
  try { fam = rid(24, true); } catch (e) {
    toast(L('Ce navigateur ne sait pas créer une clé sûre : utilisez un navigateur à jour.',
      'لا يستطيع هذا المتصفح إنشاء مفتاح آمن: استعملوا متصفحًا محدَّثًا.'));
    return;
  }
  try { await fbReq('PUT', `${url}/familles/${fam}/info.json`, {cree: Date.now(), v: 1}); }
  catch (e) { toast(L('La base ne répond pas : vérifiez l’adresse, les règles et Internet.', 'القاعدة لا تستجيب: يُرجى التحقق من العنوان والقواعد والإنترنت.')); return; }
  famReset(); store.sync = {url, fam, last: 0}; ui.fbUrl = ''; saveNow();
  await syncNow(); render(); toast(L('Famille créée : invitez maintenant les autres tablettes.', 'تم إنشاء العائلة: يمكن الآن دعوة اللوحات الأخرى.'));
}
async function famJoin(code) {
  const p = parseJoin(code);
  if (!p) { toast(L('Lien ou code famille non reconnu.', 'الرابط أو رمز العائلة غير معروف.')); return false; }
  toast(L('Connexion à la famille…', 'جارٍ الاتصال بالعائلة…'));
  try { const info = await fbReq('GET', `${p.url}/familles/${p.fam}/info.json`); if (!obj(info)) throw new Error('absent'); }
  catch (e) { toast(L('Famille introuvable : vérifiez le lien et la connexion Internet.', 'العائلة غير موجودة: يُرجى التحقق من الرابط والاتصال بالإنترنت.')); return false; }
  famReset(); store.sync = {url: p.url, fam: p.fam, last: 0}; ui.fbJoin = ''; saveNow();
  await syncNow(); render(); toast(L('Tablette reliée à la famille', 'تم ربط اللوحة بالعائلة')); return true;
}
function askJoin() {
  const code = ui.join; ui.join = null; if (!code) return;
  const p = parseJoin(code);
  if (!p) { toast(L('Lien d’invitation non reconnu.', 'رابط الدعوة غير معروف.')); return; }
  if (store.sync && store.sync.fam === p.fam) { toast(L('Cette tablette fait déjà partie de la famille.', 'هذه اللوحة جزء من العائلة بالفعل.')); return; }
  const names = store.kids.filter(k => k.ok).map(kidName).join(L(' et ', ' و'));
  gate(() => openSheet(`<h2 id="sht">${L(`Relier cette tablette à la famille${NB}?`, 'ربط هذه اللوحة بالعائلة؟')}</h2><p class="lead">${esc(L(`Les scores de ${names} seront partagés avec les autres tablettes de la famille, pour les défis et les malus.`, `ستُشارَك نتائج ${names} مع لوحات العائلة الأخرى، من أجل التحديات والخصومات.`))}</p>${store.sync ? `<p class="warn">${L('Cette tablette quittera sa famille actuelle.', 'ستغادر هذه اللوحة عائلتها الحالية.')}</p>` : ''}<button class="btn" data-act="join-ok" data-code="${esc(code)}">${L('Relier la tablette', 'ربط اللوحة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`), 'famille');
}

/* ---------- Écran Défis ---------- */
function defiCard(df) {
  const T = today(), fin = df.fin, left = span(T, df.d2).length - 1, me = st.gid;
  const when = fin ? L('Terminé', 'انتهى') : T < df.d1 ? L(`Commence ${dLow(df.d1)}`, `يبدأ يوم ${dLow(df.d1)}`) : T > df.d2 ? L('Résultats bientôt', 'النتائج قريبًا') : left > 0 ? L(`Encore ${N(left, 'd')}`, `بقي ${N(left, 'd')}`) : L('Dernier jour', 'اليوم الأخير');
  const sub = `${df.ty === 'e' ? L('Défi d’équipe', 'تحدي الفريق') : L('Classement juste', 'ترتيب عادل')}, ${L(`du ${dShort(df.d1).toLowerCase()} au ${dShort(df.d2).toLowerCase()}`, `من ${dShort(df.d1)} إلى ${dShort(df.d2)}`)}`;
  let body = '', res = '';
  if (df.ty === 'c') {
    const S = ranked(fin && fin.cl.length ? fin.cl.map(([g, pct, f]) => ({g, pct, f})) : standings(df)), top = S.slice(0, 3);
    if (S.length >= 2) {
      const order = top.length === 3 ? [1, 0, 2] : [1, 0];
      body += `<div class="pod" style="grid-template-columns:repeat(${order.length},minmax(0,1fr))">${order.map(i => { const s = top[i], k = famKid(s.g); return `<div class="pd p${i + 1}">${i === 0 ? `<span class="crw">${ic('crown')}</span>` : ''}<span class="av" style="--km:${k.c}">${esc(k.i)}</span><b>${esc(k.n)}</b><span>${pctTxt(s.pct)}</span><div class="blk">${s.r}</div></div>`; }).join('')}</div>`;
    }
    body += `<ol class="rks">${S.map(s => { const k = famKid(s.g), mine = s.g === me; return `<li class="rk${mine ? ' me' : ''}"><b class="rn">${s.r}</b><span class="av" style="--km:${k.c}">${esc(k.i)}</span><span class="rnm">${esc(k.n)}<small>${mine ? L('C’est toi, ', G('هذه أنتِ، ', 'هذا أنتَ، ')) : ''}${N(s.f, 'f')}</small></span><b class="rp">${pctTxt(s.pct)}</b><span class="rbar"><i style="width:${Math.round(s.pct * 100)}%"></i></span></li>`; }).join('')}</ol>`;
    if (fin) {
      const w = fin.w.map(g => famKid(g).n), iw = fin.w.includes(me);
      res = `<p class="dfr ok">${esc(!w.length ? L('Pas de gagnant cette fois.', 'لا يوجد فائز هذه المرة.') : iw && w.length === 1 ? L(`Bravo, tu as gagné${NB}!`, G('مبروك، فزتِ!', 'مبروك، فزتَ!')) : w.length > 1 ? L(`Égalité${NB}: bravo ${w.join(' et ')}${NB}!`, `تعادل: مبروك ${w.join(' و')}!`) : L(`Bravo ${w[0]}${NB}!`, `مبروك يا ${w[0]}!`))}</p>`;
    }
  } else {
    const fs = df.k.map(g => [g, fin ? ((fin.cl.find(c => c[0] === g) || [])[2] || 0) : dStats(g, df).f]), tot = fs.reduce((a, x) => a + x[1], 0), ok = tot >= df.o;
    body = `<div class="tm"><p class="tmn"><b>${tot}</b>${L(`sur ${N(df.o, 'f')}`, `من ${N(df.o, 'f')}`)}</p><div class="bar big"><i style="width:${Math.min(100, Math.round(tot / df.o * 100))}%"></i></div><div class="tmk">${fs.map(([g, f]) => { const k = famKid(g); return `<span><span class="av" style="--km:${k.c}">${esc(k.i)}</span>${esc(k.n)}${L(' : ', ': ')}${f}</span>`; }).join('')}</div></div>`;
    res = fin ? `<p class="dfr${fin.ok ? ' ok' : ''}">${fin.ok ? L(`Défi réussi, bravo à tous${NB}!`, 'نجح التحدي، أحسنتم جميعًا!') : L(`Pas cette fois${NB}: ${tot} fleurs sur ${df.o}.`, `ليس هذه المرة: ${tot} من ${df.o}.`)}</p>`
      : ok ? `<p class="dfr ok">${L(`Objectif atteint${NB}! Continuez jusqu’au bout.`, 'تحقق الهدف! واصلوا حتى النهاية.')}</p>` : `<p class="dfr">${L(`Encore ${N(df.o - tot, 'f')} à faire fleurir ensemble.`, `بقي ${N(df.o - tot, 'f')} لتتفتح معًا.`)}</p>`;
  }
  const bonus = df.b ? (df.ty === 'e' ? L(`+${df.b} étoiles chacun`, `+${N(df.b, 'st')} لكل واحد`) : L(`+${df.b} étoiles pour le gagnant`, `+${N(df.b, 'st')} للفائز`)) : '';
  const prize = df.pr || bonus ? `<p class="dfp">${ic('gift')}<span>${esc([df.pr, bonus].filter(Boolean).join(L(', ', '، ')))}</span></p>` : '';
  return `<article class="dfc${fin ? ' fin' : ''}"><div class="dfh"><span class="ico">${ic('trophy')}</span><div><h2>${esc(dfTitle(df))}</h2><p class="dft">${esc(sub)}</p></div></div><span class="dfw">${esc(when)}</span>${body}${res}${prize}</article>`;
}
function renderDefis() {
  $('#df-lead').textContent = L('Joue avec tes frères et sœurs : chacun est jugé sur son propre programme.', G('العبي مع إخوتك: كل واحد يُحسب حسب برنامجه.', 'العب مع إخوتك: كل واحد يُحسب حسب برنامجه.'));
  const fresh = store.sync ? `<p class="fresh"><span>${SY.ok === false ? L('Pas de connexion : les scores des autres tablettes peuvent être en retard.', 'لا يوجد اتصال: قد تتأخر نتائج اللوحات الأخرى.') : store.sync.last ? L(`Scores mis à jour à ${hm(store.sync.last)}`, `آخر تحديث للنتائج: ${hm(store.sync.last)}`) : ''}</span><button class="lnk" data-act="fam-sync">${L('Actualiser', 'تحديث')}</button></p>` : '';
  $('#df-body').innerHTML = `<div class="dfs">${myDefis().map(defiCard).join('')}</div>${fresh}`;
}

/* ---------- Espace parent : malus, défis, famille ---------- */
const stpX = (act, label, val, lo, hi) => `<div class="kv"><span>${label}</span><div class="stp"><button data-act="${act}" data-v="-1" aria-label="${L('Moins', 'أقل')}" ${val <= lo ? 'disabled' : ''}>−</button><output>${val}</output><button data-act="${act}" data-v="1" aria-label="${L('Plus', 'أكثر')}" ${val >= hi ? 'disabled' : ''}>+</button></div></div>`;
function malusCard() {
  const fk = famKids(); if (!fk.some(f => f.gid === ui.mk)) ui.mk = st.gid;
  const g = ui.mk, sel = famKid(g), list = malusList(g), tot = malusSum(g), nm = esc(sel.n);
  return `<div class="card wide" id="c-malus"><h2>${L('Malus', 'الخصومات')}</h2>
    <p class="lead2">${L('Un malus retire des étoiles, jamais des points de compétition. Une fois rattrapé (prière rattrapée, excuses…), il est divisé par deux.', 'الخصم ينقص النجوم فقط ولا يؤثر على نقاط المسابقات. إذا تم تداركه (قضاء الصلاة، الاعتذار…) يُقسَم على اثنين.')}</p>
    ${fk.length > 1 ? `<div class="kidrow">${fk.map(f => `<button class="kch${f.gid === g ? ' on' : ''}" data-act="mk" data-g="${f.gid}" style="--km:${f.c}" aria-pressed="${f.gid === g}"><span class="av">${esc(f.i)}</span>${esc(f.n)}</button>`).join('')}</div>` : ''}
    <p class="lab">${L(`Donner un malus à ${nm}`, `إعطاء خصم إلى ${nm}`)}</p>
    <div class="mtl">${store.mty.map(m => `<button class="mtb" data-act="mal-add" data-id="${esc(m.id)}">${esc(malName(m))} <b>−${m.v}</b></button>`).join('')}</div>
    <h3 class="h3">${L(`Historique de ${nm}`, `سجل ${nm}`)}</h3>
    ${list.length ? list.map(e => `<div class="mh"><span><b>${esc(malName(e))}</b><small>${esc(dLow(e.d))}${e.r ? L(', rattrapé', '، تم تداركه') : ''}</small></span><b class="mv">−${mv(e)}</b><button class="btn2" data-act="mal-r" data-g="${g}" data-id="${e.id}">${e.r ? L('Annuler le rattrapage', 'إلغاء التدارك') : L('Rattrapé', 'تم تداركه')}</button><button class="x" data-act="mal-del" data-g="${g}" data-id="${e.id}" aria-label="${L('Supprimer ce malus', 'حذف هذا الخصم')}">${ic('x')}</button></div>`).join('') + `<p class="small" style="margin-top:8px">${L(`Total${NB}: −${N(tot, 'st')}`, `المجموع: −${N(tot, 'st')}`)}</p>` : `<p class="small">${L('Aucun malus pour l’instant.', 'لا توجد خصومات حاليًا.')}</p>`}
    <details class="pick" id="mt-pick"${ui.mtOpen ? ' open' : ''}><summary>${L('Modifier la liste des malus', 'تعديل قائمة الخصومات')}</summary><div class="prws">${store.mty.map(m => `<div class="prw"><input class="in" data-mt="${esc(m.id)}" dir="auto" maxlength="50" autocomplete="off" value="${esc(malName(m))}" aria-label="${L('Nom du malus', 'اسم الخصم')}"><div class="stp"><button data-act="mt-v" data-id="${esc(m.id)}" data-v="-1" aria-label="${L('Une étoile de moins', 'نجمة أقل')}" ${m.v <= 1 ? 'disabled' : ''}>−</button><output>${m.v}</output><button data-act="mt-v" data-id="${esc(m.id)}" data-v="1" aria-label="${L('Une étoile de plus', 'نجمة أكثر')}" ${m.v >= 20 ? 'disabled' : ''}>+</button></div><button class="x" data-act="mt-del" data-id="${esc(m.id)}" aria-label="${L('Retirer ce malus de la liste', 'إزالة هذا الخصم من القائمة')}" ${store.mty.length < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`).join('')}</div><button class="btn2" data-act="mt-add">${L('Ajouter un type de malus', 'إضافة نوع خصم')}</button></details></div>`;
}
function dfDraft() {
  const fk = famKids(), T = today();
  const D = ui.df ||= {ty: 'c', t: '', d1: T, d2: st.s.end > T ? st.s.end : add(T, 13), k: [], seen: [], pr: '', b: 10, o: 0, oT: 0};
  for (const f of fk) if (!D.seen.includes(f.gid)) { D.seen.push(f.gid); D.k.push(f.gid); }
  D.k = D.k.filter(g => fk.some(f => f.gid === g));
  if (!D.o) D.o = Math.max(2, Math.round(0.6 * Math.max(1, D.k.length) * span(D.d1, D.d2).length));
  return D;
}
function defisCard() {
  const D = dfDraft(), fk = famKids(), dfs = Object.values(store.fam.defis).filter(d => !d.x).sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.d1.localeCompare(b.d1));
  const row = df => `<div class="dfrow"><span><b>${esc(dfTitle(df))}</b><small>${esc(`${df.ty === 'e' ? L('Défi d’équipe', 'تحدي الفريق') : L('Classement juste', 'ترتيب عادل')}, ${L(`du ${dShort(df.d1).toLowerCase()} au ${dShort(df.d2).toLowerCase()}`, `من ${dShort(df.d1)} إلى ${dShort(df.d2)}`)}`)}</small><small>${esc(df.k.map(g => famKid(g).n).join(L(', ', '، ')))}${L(' : ', ': ')}${df.fin ? L('terminé', 'انتهى') : L('en cours', 'جارٍ')}</small></span><span>${df.fin ? '' : `<button class="btn2" data-act="df-close" data-id="${df.id}">${L('Clôturer', 'إنهاء')}</button>`}<button class="x" data-act="df-del" data-id="${df.id}" aria-label="${L('Supprimer ce défi', 'حذف هذا التحدي')}">${ic('x')}</button></span></div>`;
  return `<div class="card wide" id="c-defis"><h2>${L('Compétitions et défis', 'المسابقات والتحديات')}</h2>
    <p class="lead2">${L('Classement juste : chaque enfant est jugé sur le pourcentage de son propre programme réalisé, un petit peut donc battre un grand. Défi d’équipe : les enfants additionnent leurs fleurs (journées complètes) pour atteindre un objectif commun.', 'الترتيب العادل: يُحسب كل طفل حسب نسبة ما أنجزه من برنامجه، فيمكن للصغير أن يتفوق على الكبير. تحدي الفريق: يجمع الأطفال زهراتهم (الأيام المكتملة) لبلوغ هدف مشترك.')}</p>
    ${dfs.map(row).join('')}
    <h3 class="h3">${L('Nouveau défi', 'تحدٍّ جديد')}</h3>
    <div class="seg2" role="radiogroup" aria-label="${L('Type de défi', 'نوع التحدي')}"><label><input type="radio" name="df-ty" value="c" ${D.ty === 'c' ? 'checked' : ''}><span>${L('Classement juste', 'ترتيب عادل')}</span></label><label><input type="radio" name="df-ty" value="e" ${D.ty === 'e' ? 'checked' : ''}><span>${L('Défi d’équipe', 'تحدي الفريق')}</span></label></div>
    <label class="lab" for="df-t">${L('Nom du défi', 'اسم التحدي')}</label><input class="in" id="df-t" dir="auto" maxlength="60" autocomplete="off" value="${esc(D.t)}" placeholder="${esc(dfTitle({ty: D.ty}))}">
    <div class="two"><div><label class="lab" for="df-d1">${L('Début', 'البداية')}</label><input class="in" type="date" id="df-d1" value="${D.d1}"></div><div><label class="lab" for="df-d2">${L('Fin', 'النهاية')}</label><input class="in" type="date" id="df-d2" value="${D.d2}"></div></div>
    <p class="lab" id="df-kl">${L('Enfants qui participent', 'الأطفال المشاركون')}</p><div class="chk2" role="group" aria-labelledby="df-kl">${fk.map(f => `<label style="--km:${f.c}"><input type="checkbox" name="df-k" value="${f.gid}" ${D.k.includes(f.gid) ? 'checked' : ''}><span><span class="av">${esc(f.i)}</span>${esc(f.n)}</span></label>`).join('')}</div>
    ${store.sync ? '' : `<p class="small" style="margin-top:8px">${L('Les enfants qui ont leur propre tablette apparaîtront ici une fois les tablettes reliées (carte Famille connectée).', 'سيظهر هنا الأطفال الذين لديهم لوحاتهم الخاصة بعد ربط اللوحات (بطاقة العائلة المتصلة).')}</p>`}
    ${D.ty === 'e' ? stpX('df-o', L('Objectif : fleurs à réunir ensemble', 'الهدف: عدد الزهرات المطلوب معًا'), D.o, 1, 999) : ''}
    ${stpX('df-b', D.ty === 'e' ? L('Étoiles bonus pour chacun si le défi est réussi', 'نجوم إضافية لكل واحد إذا نجح التحدي') : L('Étoiles bonus pour le gagnant', 'نجوم إضافية للفائز'), D.b, 0, 100)}
    <label class="lab" for="df-pr">${L('Récompense (facultatif)', 'المكافأة (اختياري)')}</label><input class="in" id="df-pr" dir="auto" maxlength="80" autocomplete="off" value="${esc(D.pr)}" placeholder="${L('Par exemple : choisir la sortie du week-end', 'مثلًا: اختيار نزهة عطلة نهاية الأسبوع')}">
    <button class="btn2 main" data-act="df-add" style="margin-top:14px">${L('Lancer le défi', 'إطلاق التحدي')}</button></div>`;
}
function famCard() {
  const S = store.sync, fk = famKids(), lg = new Set(store.kids.map(k => k.gid)), h2 = `<h2>${L('Famille connectée', 'العائلة المتصلة')}</h2>`;
  if (!S) return `<div class="card wide" id="c-fam">${h2}
    <p class="lead2">${L('Pour un défi entre enfants qui ont chacun leur tablette, reliez les tablettes à une base en ligne gratuite (Firebase, de Google), que vous créez une seule fois. Seuls les prénoms, les scores du jour, les défis et les malus y sont envoyés.', 'لتحدٍّ بين أطفال لكل منهم لوحته، تُربط اللوحات بقاعدة مجانية على الإنترنت (Firebase من Google) تُنشأ مرة واحدة. لا يُرسَل إليها إلا الأسماء ونتائج الأيام والتحديات والخصومات.')}</p>
    <details class="pick"><summary>${L('Créer la base Firebase (10 minutes, sur un ordinateur)', 'إنشاء قاعدة Firebase (10 دقائق، على حاسوب)')}</summary>
      ${L('<ol class="steps"><li>Sur un ordinateur, ouvrez console.firebase.google.com et connectez-vous avec votre compte Google.</li><li>« Créer un projet », nommez-le (par exemple mes-vacances). Google Analytics n’est pas nécessaire.</li><li>Dans le menu : Créer, Realtime Database, Créer une base de données. Emplacement : Belgique (europe-west1), puis « Démarrer en mode verrouillé ».</li><li>Onglet Règles : remplacez tout le texte par celui ci-dessous, puis Publier.</li><li>Onglet Données : copiez l’adresse affichée en haut (elle finit par firebasedatabase.app) et collez-la ci-dessous.</li></ol>', '<ol class="steps"><li>على حاسوب، افتح console.firebase.google.com وسجّل الدخول بحساب Google.</li><li>«إنشاء مشروع» وسمّه (مثلًا mes-vacances). لا حاجة إلى Google Analytics.</li><li>من القائمة: Build ثم Realtime Database ثم إنشاء قاعدة بيانات. الموقع: بلجيكا (europe-west1)، ثم «البدء في الوضع المقفل».</li><li>في تبويب القواعد (Rules): استبدل النص كله بالنص أدناه، ثم انشر (Publish).</li><li>في تبويب البيانات (Data): انسخ العنوان الظاهر في الأعلى (ينتهي بـ firebasedatabase.app) والصقه أدناه.</li></ol>')}
      <textarea class="in ta code" rows="9" readonly aria-label="${L('Règles Firebase', 'قواعد Firebase')}">${esc(FB_RULES)}</textarea><button class="btn2" data-act="fb-rules">${L('Copier les règles', 'نسخ القواعد')}</button></details>
    <label class="lab" for="fb-url">${L('Adresse de la base', 'عنوان القاعدة')}</label><input class="in code" id="fb-url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…firebasedatabase.app" value="${esc(ui.fbUrl || '')}">
    <button class="btn2 main" data-act="fam-create">${L('Créer la famille', 'إنشاء العائلة')}</button>
    <h3 class="h3">${L('Rejoindre une famille', 'الانضمام إلى عائلة')}</h3>
    <p class="small">${L('Sur une tablette déjà reliée : Espace parent, Famille connectée, Inviter une tablette. Scannez le QR code avec cette tablette, ou collez ici le lien d’invitation.', 'على لوحة متصلة: ركن الوالدين، العائلة المتصلة، دعوة لوحة. امسح رمز QR بهذه اللوحة، أو الصق رابط الدعوة هنا.')}</p>
    <div class="row"><input class="in code" id="fb-join" autocomplete="off" spellcheck="false" placeholder="${L('Lien d’invitation', 'رابط الدعوة')}" value="${esc(ui.fbJoin || '')}"><button class="addb" data-act="fam-join">${L('Rejoindre', 'انضمام')}</button></div></div>`;
  return `<div class="card wide" id="c-fam">${h2}
    ${SY.ok === false ? `<p class="warn">${L('Pas de connexion pour l’instant : les scores partiront dès le retour d’Internet.', 'لا يوجد اتصال حاليًا: ستُرسَل النتائج عند عودة الإنترنت.')}</p>` : `<p class="okm">${S.last ? L(`Tablette reliée. Dernière mise à jour à ${hm(S.last)}.`, `اللوحة متصلة. آخر تحديث: ${hm(S.last)}.`) : L('Tablette reliée.', 'اللوحة متصلة.')}</p>`}
    <p class="lab">${L('Enfants de la famille', 'أطفال العائلة')}</p><div class="kidrow">${fk.map(f => `<span class="kch" style="--km:${f.c}"><span class="av">${esc(f.i)}</span>${esc(f.n)}${lg.has(f.gid) ? `<small>${L('sur cette tablette', 'على هذه اللوحة')}</small>` : `<button class="x" data-act="fam-kick" data-id="${f.gid}" aria-label="${esc(L(`Retirer ${f.n} de la famille`, `إزالة ${f.n} من العائلة`))}">${ic('x')}</button>`}</span>`).join('')}</div>
    <p class="small">${L('Le lien d’invitation donne accès aux données de la famille : ne l’envoyez qu’à vos propres appareils.', 'رابط الدعوة يتيح الوصول إلى بيانات العائلة: لا ترسله إلا إلى أجهزتك.')}</p>
    <button class="btn2 main" data-act="fam-inv">${L('Inviter une tablette', 'دعوة لوحة')}</button><button class="btn2" data-act="fam-sync">${L('Synchroniser maintenant', 'مزامنة الآن')}</button><button class="btn2 danger" data-act="fam-quit">${L('Déconnecter cette tablette', 'فصل هذه اللوحة')}</button></div>`;
}
const confirmSheet = (title, text, act, id, label, danger) => openSheet(`<h2 id="sht">${title}</h2><p class="lead">${text}</p><button class="btn${danger ? ' danger' : ''}" data-act="${act}" data-id="${esc(id)}">${label}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`);

/* ---------- Feuilles (fenêtres) ---------- */
function openSheet(html, opts = {}) {
  const sh = $('#sheet');
  $('#shc').innerHTML = html;
  $('#shx').hidden = !!opts.lock;
  sh.hidden = false; ui.sheet = opts;
  document.body.style.overflow = 'hidden';
  $('.sh').scrollTop = 0;
  setTimeout(() => { const f = sh.querySelector('[data-focus]') || sh.querySelector('#shc button, #shc input'); if (f) try { f.focus({preventScroll: true}); } catch (e) {} }, 80);
}
function closeSheet(ok) {
  const sh = $('#sheet'); if (sh.hidden) return;
  sh.hidden = true; document.body.style.overflow = '';
  const o = ui.sheet; ui.sheet = null;
  if (o && o.onClose) o.onClose(!!ok);
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
function showText(title, text) { openSheet(`<h2 id="sht">${esc(title)}</h2><p class="lead">${L('Sélectionnez le texte puis copiez-le.', 'حدّد النص ثم انسخه.')}</p><textarea class="in ta" rows="10" readonly dir="auto">${esc(text)}</textarea>`); }
function kidFields(s, p) {
  return `<label class="lab" for="${p}-name">${L('Prénom de l’enfant', 'اسم الطفل')}</label><input class="in" id="${p}-name" dir="auto" maxlength="30" autocomplete="off" value="${esc(s.name)}" placeholder="${L('Son prénom', 'الاسم')}" data-focus>
    <p class="lab" id="${p}-gl">${L('C’est', 'بنت أم ولد؟')}</p><div class="seg2" role="radiogroup" aria-labelledby="${p}-gl">${[['f', L('une fille', 'بنت')], ['m', L('un garçon', 'ولد')]].map(([v, l]) => `<label><input type="radio" name="${p}-g" value="${v}" ${s.g === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
    <p class="lab" id="${p}-tl">${L('Sa couleur', 'اللون')}</p><div class="ths" role="radiogroup" aria-labelledby="${p}-tl">${Object.entries(THEMES).map(([id, t]) => `<label class="th" style="--tm:${t.m}"><input type="radio" name="${p}-th" value="${id}" ${s.theme === id ? 'checked' : ''}><span></span><b>${L(t.n[0], t.n[1])}</b></label>`).join('')}</div>`;
}
const radioVal = name => { const r = document.querySelector(`input[name="${name}"]:checked`); return r ? r.value : ''; };
function onboard() {
  const dft = ui.obDraft || {}, s = {...st.s, ...dft};
  openSheet(`<div class="seg2 lsw" role="radiogroup" aria-label="Langue · اللغة"><label><input type="radio" name="ob-lang" value="fr" ${AR() ? '' : 'checked'}><span>Français</span></label><label><input type="radio" name="ob-lang" value="ar" ${AR() ? 'checked' : ''}><span>العربية</span></label></div>
    <h2 id="sht">${L('Bienvenue dans Mes vacances', 'مرحبًا بكم في «عطلتي»')}</h2><p class="lead">${L('Quelques réglages pour Papa ou Maman. Vous pourrez ajouter d’autres enfants ensuite, dans l’Espace parent.', 'بعض الإعدادات لبابا أو ماما. يمكن إضافة أطفال آخرين لاحقًا في ركن الوالدين.')}</p>
    <form id="ob">${kidFields(s, 'ob')}
    <div class="two"><div><label class="lab" for="ob-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="ob-start" value="${esc(s.start)}"></div><div><label class="lab" for="ob-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="ob-end" value="${esc(s.end)}"></div></div>
    <p class="note" id="ob-note"></p>
    <label class="lab" for="ob-pin">${L('Code parent à 4 chiffres', 'رمز الوالدين من 4 أرقام')}</label><input class="in" id="ob-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${L('Facultatif', 'اختياري')}" value="${esc(dft.pin || '')}">
    <p class="note">${L('Le code protège l’Espace parent, la validation de la récitation et les récompenses. La sourate à mémoriser (Al-\u2060Hashr par défaut), les sourates à réviser (Juz Amma par défaut), les tâches, les jours de centre de loisirs et les récompenses se règlent ensuite dans l’Espace parent.', 'يحمي الرمز ركن الوالدين وتأكيد التسميع والمكافآت. تُضبط لاحقًا في ركن الوالدين: السورة المراد حفظها (الحشر افتراضيًا)، وسور المراجعة (جزء عمّ افتراضيًا)، والمهام، وأيام مركز الترفيه، والمكافآت.')}</p>
    <button class="btn" type="submit">${L(`C’est parti${NB}!`, 'هيا بنا!')}</button></form>`, {lock: true});
  ui.obDraft = null;
  obNote();
}
function obNote() {
  const a = ($('#ob-start') || {}).value, b = ($('#ob-end') || {}).value, n = $('#ob-note'); if (!n) return;
  if (!okISO(a) || !okISO(b) || b < a) { n.textContent = L('Le dernier jour doit être après le premier.', 'يجب أن يكون اليوم الأخير بعد اليوم الأول.'); return; }
  const r = recit(span(a, b)); n.textContent = L(`Récitation prévue ${r.length > 1 ? 'le week-\u2060end du ' : 'le '}${dLow(r[0])}.`, `التسميع مقرّر يوم ${dLow(r[0])}.`);
}
function kidSheet(mode) {
  const s = mode === 'edit' ? st.s : {name: '', g: 'f', theme: 'rasp'};
  openSheet(`<h2 id="sht">${mode === 'add' ? L('Ajouter un enfant', 'إضافة طفل') : L('Modifier le profil', 'تعديل الملف')}</h2><form id="kf" data-mode="${mode}">${kidFields(s, 'kf')}
    ${mode === 'add' ? `<p class="note">${L(`Son programme (dates, sourates, tâches, jours de centre, récompenses) part de celui de ${esc(st.s.name.trim() || 'l’enfant actuel')}${NB}: vous l’ajusterez ensuite dans l’Espace parent.`, `يبدأ برنامجه (التواريخ، السور، المهام، أيام المركز، المكافآت) من برنامج ${esc(st.s.name.trim() || 'الطفل الحالي')}: يمكن تعديله لاحقًا في ركن الوالدين.`)}</p>` : ''}
    <button class="btn" type="submit">${mode === 'add' ? L('Créer le profil', 'إنشاء الملف') : L('Enregistrer', 'حفظ')}</button></form>`);
}
function kidChooser() {
  openSheet(`<h2 id="sht">${L(`Qui es-tu${NB}?`, 'من أنت؟')}</h2><div class="kids">${store.kids.map(k => `<button class="kid${k.id === st.id ? ' on' : ''}" data-act="kid" data-id="${esc(k.id)}" style="--km:${kidColor(k)}"><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</button>`).join('')}</div>`);
}
function gate(next, kind = 'parent') {
  const keep = kind === 'parent';
  if (ui.unlocked) { next(); return; }
  ui.gate = {next, keep, kind};
  if (!store.pin) { mathGate(); return; }
  ui.gate.v = '';
  openSheet(`<h2 id="sht">${esc(gateTitle(kind))}</h2><p class="lead">${L('Papa ou Maman, entrez votre code.', 'بابا أو ماما، يُرجى إدخال الرمز.')}</p><div class="dots" id="dots">${'<i></i>'.repeat(4)}</div><div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? '<span></span>' : `<button data-act="kp" data-k="${k}" aria-label="${k === 'del' ? L('Effacer', 'مسح') : k}">${k === 'del' ? ic('del') : k}</button>`).join('')}</div><button class="lnk" data-act="forgot">${L(`Code oublié${NB}?`, 'هل نُسي الرمز؟')}</button>`, {onClose: gateClosed});
}
const gateTitle = k => (k === 'recit' ? L('Valider la récitation', 'تأكيد التسميع') : k === 'reward' ? L('Valider la récompense', 'تأكيد المكافأة') : k === 'famille' ? L('Relier la tablette', 'ربط اللوحة') : L('Espace parent', 'ركن الوالدين'));
function gateClosed(ok) { if (!ok) { ui.gate = null; if (location.hash.slice(1) !== ui.view) location.hash = ui.view; } }
function mathGate() {
  const gt = ui.gate; if (!gt) return;
  const a = 12 + Math.floor(Math.random() * 18), b = 12 + Math.floor(Math.random() * 8);
  gt.ans = a * b;
  openSheet(`<h2 id="sht">${esc(gateTitle(gt.kind))}</h2><p class="lead">${L(`Pour les parents${NB}: combien font ${a} × ${b}${NB}?`, `للوالدين: كم يساوي ${a} × ${b}؟`)}</p><form id="mg"><input class="in" id="mg-in" inputmode="numeric" autocomplete="off" aria-label="${L('Résultat du calcul', 'نتيجة العملية')}" data-focus><button class="btn" type="submit">${L('Valider', 'تأكيد')}</button></form><p class="note">${store.pin ? L('Ensuite, vous pourrez changer le code dans Réglages.', 'بعد ذلك يمكن تغيير الرمز في الإعدادات.') : L(`Astuce${NB}: choisissez un code parent dans Réglages, ce sera plus rapide.`, 'نصيحة: رمز للوالدين في الإعدادات أسرع من الحساب.')}</p>`, {onClose: gateClosed});
}
function unlockOk() { const gt = ui.gate; ui.gate = null; if (gt && gt.keep) ui.unlocked = true; closeSheet(true); if (gt) gt.next(); }
function juzSheet() {
  const d = ui.day, cnt = juzCount(), sel = new Set((st.d[d] || {}).j || []), list = st.s.rev.l;
  const idea = list.filter(n => !sel.has(n)).sort((a, b) => (cnt[a] || 0) - (cnt[b] || 0)).slice(0, 3);
  openSheet(`<h2 id="sht">${L('Mes sourates révisées', 'سوري المراجَعة')}</h2><p class="lead">${L(`Touche les sourates que tu as révisées ${d === today() ? 'aujourd’hui' : 'ce jour-là'}.`, G(`اضغطي على السور التي راجعتِها ${d === today() ? 'اليوم' : 'في ذلك اليوم'}.`, `اضغط على السور التي راجعتَها ${d === today() ? 'اليوم' : 'في ذلك اليوم'}.`))}</p>${idea.length ? `<p class="sugt">${L(`Idées pour réviser${NB}: `, 'أفكار للمراجعة: ')}${idea.map(n => esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))).join(L(', ', '، '))}</p>` : ''}
    <div class="sg">${list.map(n => `<button class="sb${sel.has(n) ? ' on' : ''}" data-act="juz-t" data-n="${n}" aria-pressed="${sel.has(n)}"><span class="num">${n}</span><b class="ar" lang="ar">${SAR[n - 1]}</b><small>${esc(wj(SFR[n - 1]))}</small>${cnt[n] ? `<em>×${cnt[n]}</em>` : ''}</button>`).join('')}</div>
    <div class="shf"><button class="btn" style="--c:var(--j);--cd:var(--j-d)" data-act="close">${L('C’est noté', 'تمّ التسجيل')}</button></div>`, {onClose: () => sync()});
}
function celebrate(o) {
  const P = plan(), nm = st.s.name.trim(), bs = (o.badges || []).map(b => `<div class="celb">${badge(b, 86)}<b>${esc(b.n)}</b></div>`).join('');
  const nb = (o.badges || []).length > 1 ? L(`Nouveaux badges${NB}!`, 'شارات جديدة!') : L(`Nouveau badge${NB}!`, 'شارة جديدة!');
  let top = '', title, text = '', btn = `<button class="btn" data-act="close">${L(`Merci${NB}!`, 'شكرًا!')}</button>`;
  if (o.recit) { top = `<div class="celc">${ic('crown')}</div>`; title = L(`Sourate récitée${NB}!`, 'تمّ التسميع!'); text = esc(L(`Machallah${nm ? ', ' + nm : ''}${NB}! Tu as récité ${mWhat()}. Tu gagnes 10 étoiles et ta couronne.`, G(`ما شاء الله${nm ? ' يا ' + nm : ''}! سمّعتِ ${mWhat()}. ربحتِ 10 نجوم وتاجك.`, `ما شاء الله${nm ? ' يا ' + nm : ''}! سمّعتَ ${mWhat()}. ربحتَ 10 نجوم وتاجك.`))); btn = `<button class="btn gold" data-act="see-cert">${L('Voir mon certificat', 'عرض شهادتي')}</button>`; }
  else if (o.gift) { top = `<div class="celc g">${ic('gift')}</div>`; title = L('Récompense accordée', 'تمّت الموافقة على المكافأة'); text = esc(L(`${o.gift}${NB}: profite bien${NB}!`, `${o.gift}: ${G('استمتعي!', 'استمتع!')}`)); }
  else if (o.prize) { const df = o.prize; top = `<div class="celc">${ic('trophy')}</div>`; title = df.ty === 'e' ? L(`Défi d’équipe réussi${NB}!`, 'نجح تحدي الفريق!') : L(`Tu as gagné${NB}!`, G('فزتِ!', 'فزتَ!')); text = esc(L(`${dfTitle(df)}${NB}: bravo${df.b ? `, +${df.b} étoiles` : ''}.${df.pr ? ` Récompense${NB}: ${df.pr}.` : ''}`, `${dfTitle(df)}: مبروك${df.b ? `، +${N(df.b, 'st')}` : ''}.${df.pr ? ` المكافأة: ${df.pr}.` : ''}`)); }
  else if (o.full) { top = flower(o.full, P); title = L(`Ta fleur a fleuri${NB}!`, 'تفتّحت زهرتك!'); text = L(`Toutes tes missions sont faites. Bravo, machallah${NB}! Tu gagnes 2 étoiles en plus.`, G('أنجزتِ كل مهامك. أحسنتِ، ما شاء الله! ربحتِ نجمتين إضافيتين.', 'أنجزتَ كل مهامك. أحسنتَ، ما شاء الله! ربحتَ نجمتين إضافيتين.')); }
  else title = nb;
  openSheet(`<div class="cel">${top}<h2 id="sht">${title}</h2>${text ? `<p>${text}</p>` : ''}${bs ? `${top ? `<p class="celbt">${nb}</p>` : ''}<div class="celbs">${bs}</div>` : ''}${btn}</div>`);
  confetti(); buzz([25, 50, 25]);
}
function confetti() {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const c = $('#cf'), x = c.getContext('2d'); if (!x) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
  const cols = ['#E8337F', '#8E5CF7', '#0F9E7E', '#F0612A', '#3B86F2', '#FFC23D', '#FFFFFF'];
  const ps = Array.from({length: 150}, () => ({x: W / 2 + (Math.random() - .5) * W * .3, y: H * .38, vx: (Math.random() - .5) * 20 * dpr, vy: (-Math.random() * 17 - 6) * dpr, s: (6 + Math.random() * 7) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * cols.length)], k: Math.random() < .5}));
  let f = 0; c.hidden = false;
  const tick = () => {
    x.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += .45 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; if (p.k) { x.beginPath(); x.arc(0, 0, p.s / 2, 0, 7); x.fill(); } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++f < 120) requestAnimationFrame(tick); else { x.clearRect(0, 0, W, H); c.hidden = true; }
  };
  requestAnimationFrame(tick);
}

/* ---------- Actions ---------- */
function setLearned(n) { const old = learned(), x = day(ui.day), h = mine(x) ? x.h : {}; x.h = {...h, n, at: Date.now(), p: PK()}; const nw = learned(); ui.anim = nw > old ? [old, nw] : null; sync(); setTimeout(() => { ui.anim = null; }, 2000); }
function moveDay(k) { const [lo, hi] = bounds(plan()), d = add(ui.day, k); if (d < lo || d > hi) return; ui.day = d; ui.hEdit = null; ui.lDraft = ''; render(); }
function grant(qid) { const q = st.rw.req.find(x => x.id === qid); if (!q) return; st.rw.req = st.rw.req.filter(x => x.id !== qid); st.rw.got.push({...q, at: Date.now()}); sync(true, {gift: rwName(q)}); }
function setDates() {
  const a = ($('#p-start') || {}).value, b = ($('#p-end') || {}).value;
  if (!okISO(a) || !okISO(b) || b < a) { toast(L('Le dernier jour doit être après le premier.', 'يجب أن يكون اليوم الأخير بعد اليوم الأول.')); render(); return; }
  st.s.start = a; st.s.end = span(a, b).length > 62 ? add(a, 61) : b; ui.day = today(); sync();
}
function setRev(list) { const r = st.s.rev; r.l = [...new Set(list)].sort((a, b) => b - a); const ks = autoKeys(r.l); if (ks) { r.auto = true; r.j = ks; r.t = jNames(ks, 0); } sync(); }
function applyMem(n, a, b) {
  const m = st.s.mem; if (m.n === n && m.a === a && m.b === b) { toast(L('Rien à changer', 'لا شيء للتغيير')); return; }
  if (st.rec) { st.old.push(st.rec); st.rec = null; }
  st.s.mem = {n, a, b}; ui.prev = null; ui.hEdit = null; sync(); toast(L(`Programme${NB}: sourate ${SFR[n - 1]}`, `البرنامج: سورة ${SAR[n - 1]}`));
}
function moveTask(id, k) { const t = st.s.tasks, i = t.indexOf(id), j = i + k; if (i < 0 || j < 0 || j >= t.length) return; [t[i], t[j]] = [t[j], t[i]]; retask(); sync(); }
const ACT = {
  tab: b => go(b.dataset.v),
  close: () => closeSheet(true),
  prev: () => moveDay(-1),
  next: () => moveDay(1),
  lang: () => setLang(AR() ? 'fr' : 'ar'),
  jump: b => { const el = document.getElementById(b.dataset.v); if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'}); },
  who: () => kidChooser(),
  kid: b => { switchKid(b.dataset.id); closeSheet(true); show('aujourdhui'); },
  pkid: b => { switchKid(b.dataset.id); render(); },
  'kid-add': () => { ui.thTouched = false; kidSheet('add'); },
  'kid-edit': () => { ui.thTouched = true; kidSheet('edit'); },
  'kid-del': () => openSheet(`<h2 id="sht">${L(`Supprimer le profil de ${esc(kidName(st))}${NB}?`, `حذف ملف ${esc(kidName(st))}؟`)}</h2><p class="lead">${L('Ses missions, ses étoiles et ses récompenses seront effacées de cet appareil. Pensez à copier la sauvegarde avant.', G('ستُمحى مهامها ونجومها ومكافآتها من هذا الجهاز. يُنصح بنسخ النسخة الاحتياطية قبل ذلك.', 'ستُمحى مهامه ونجومه ومكافآته من هذا الجهاز. يُنصح بنسخ النسخة الاحتياطية قبل ذلك.'))}</p><button class="btn danger" data-act="kid-del-ok">${L('Oui, supprimer', 'نعم، احذف')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`),
  'kid-del-ok': () => { if (store.kids.length < 2) return; const id = st.id, gid = st.gid; store.kids = store.kids.filter(k => k.id !== id); delete store.fam.malus[gid]; if (store.sync) { dirty('enfants/' + gid, 'del'); dirty('malus/' + gid, 'del'); syncSoon(); } switchKid(store.kids[0].id); saveNow(); closeSheet(true); render(); toast(L('Profil supprimé', 'تم حذف الملف')); },
  'go-today': () => { ui.day = today(); ui.hEdit = null; render(); },
  'open-day': b => { ui.day = b.dataset.d; ui.hEdit = null; ui.lDraft = ''; show('aujourdhui'); },
  'h-ok': () => { const r = plan().by[ui.day]; if (r && r.n) setLearned(r.n); },
  'h-other': () => { const xd = st.d[ui.day], x = mine(xd) ? xd.h : {}, r = plan().by[ui.day]; ui.hEdit = ui.day; ui.hVal = typeof x.n === 'number' ? x.n : r && r.kind === 'learn' ? r.n : Math.min(st.s.per, hMax()); render(); },
  'h-minus': () => { ui.hVal = Math.max(0, ui.hVal - 1); const o = $('#h-val'); if (o) o.textContent = ui.hVal; },
  'h-plus': () => { ui.hVal = Math.min(hMax(), ui.hVal + 1); const o = $('#h-val'); if (o) o.textContent = ui.hVal; },
  'h-save': () => { ui.hEdit = null; setLearned(ui.hVal); },
  'h-cancel': () => { ui.hEdit = null; render(); },
  'h-rev': () => { const x = day(ui.day), h = mine(x) ? x.h : {}; x.h = {...h, r: !h.r, p: PK()}; sync(); },
  recite: () => gate(() => { const m = st.s.mem; st.rec = {d: ui.day, at: Date.now(), n: m.n, a: m.a, b: m.b}; sync(true, {recit: true}); }, 'recit'),
  'see-cert': () => { closeSheet(true); show('hashr'); setTimeout(() => { const c = $('#cert'); if (c) c.scrollIntoView({block: 'center', behavior: 'smooth'}); }, 120); },
  juz: () => juzSheet(),
  'juz-t': b => { const n = Number(b.dataset.n), x = day(ui.day), set = new Set(x.j || []); if (set.has(n)) set.delete(n); else set.add(n); x.j = [...set].sort((a, c) => c - a); const on = set.has(n); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); buzz(8); save(); },
  'l-add': () => { const inp = $('#l-in'), t = (inp ? inp.value : '').trim().slice(0, 80); (day(ui.day).l ||= []).push({t, at: Date.now()}); ui.lDraft = ''; sync(); },
  'l-del': b => { const l = day(ui.day).l || []; l.splice(Number(b.dataset.i), 1); sync(); },
  'e-p': b => { const e = (day(ui.day).e ||= {}), n = Number(b.dataset.n); e.p = e.p === n ? 0 : n; sync(); },
  'a-k': b => { const a = (day(ui.day).a ||= {}), k = b.dataset.k, s = new Set(a.k || []); if (s.has(k)) s.delete(k); else s.add(k); a.k = [...s]; sync(); },
  'a-m': b => { const a = (day(ui.day).a ||= {}), mn = Number(b.dataset.m); a.m = a.m === mn ? 0 : mn; sync(); },
  'x-k': b => { const id = b.dataset.id, x = day(ui.day), v = ((x.x ||= {})[id] ||= {}); v.k = !v.k; v.at = Date.now(); sync(); },
  kp: b => {
    const gt = ui.gate; if (!gt) return;
    const k = b.dataset.k; gt.v = k === 'del' ? (gt.v || '').slice(0, -1) : ((gt.v || '') + k).slice(0, 4);
    $$('#dots i').forEach((i, n) => i.classList.toggle('y', n < gt.v.length));
    if (gt.v.length === 4) {
      if (gt.v === store.pin) unlockOk();
      else { bump($('#dots'), 'shake'); buzz(90); gt.v = ''; setTimeout(() => $$('#dots i').forEach(i => i.classList.remove('y')), 350); }
    }
  },
  forgot: () => mathGate(),
  'alert-ok': () => { badData = false; showAlert(); },
  'bk-illisible': async () => {
    const tx = badKeys().map(k => LS.getItem(k)).join('\n');
    if (await copy(tx)) toast(L('Contenu copié', 'تم النسخ'));
    else showText(L('Données illisibles', 'بيانات غير مقروءة'), tx);
  },
  lock: () => { ui.unlocked = false; show('aujourdhui'); },
  type: b => { const d = b.dataset.d, t = b.dataset.t; if (t === 'n') delete st.s.types[d]; else st.s.types[d] = t; sync(); },
  st: b => { const k = b.dataset.k, lim = {per: [1, 6], cdl: [0, 6], goal: [1, 6]}[k]; if (!lim) return; st.s[k] = int(st.s[k] + Number(b.dataset.v), lim[0], lim[1], st.s[k]); sync(); },
  'tk-up': b => moveTask(b.dataset.id, -1),
  'tk-down': b => moveTask(b.dataset.id, 1),
  'tk-del': b => { if (st.s.tasks.length < 2) { toast(L('Gardez au moins une tâche.', 'يجب إبقاء مهمة واحدة على الأقل.')); return; } const id = b.dataset.id, nm = tName(id); st.s.tasks = st.s.tasks.filter(x => x !== id); retask(); sync(); toast(L(`Tâche retirée${NB}: ${nm}`, `أُزيلت المهمة: ${nm}`)); },
  'tk-on': b => { if (st.s.tasks.length >= MAXT) { toast(L(`${MAXT} tâches au plus.`, `${MAXT} مهام كحد أقصى.`)); return; } const id = b.dataset.id; if (!st.s.tasks.includes(id)) st.s.tasks.push(id); retask(); sync(); toast(L(`Tâche remise${NB}: ${tName(id)}`, `أُعيدت المهمة: ${tName(id)}`)); },
  'tk-idea': b => { const it = IDEAS.find(x => x[0] === b.dataset.k); if (!it) return; const n = $('#tk-name'); if (n) { n.value = L(it[1], it[2]); n.dataset.k = it[0]; } const r1 = document.querySelector(`input[name="tk-ic"][value="${it[3]}"]`), r2 = document.querySelector(`input[name="tk-col"][value="${freeCol(it[4])}"]`); if (r1) r1.checked = true; if (r2) r2.checked = true; },
  'tk-add': () => {
    const n = $('#tk-name'), t = (n ? n.value : '').trim().slice(0, 40);
    if (!t) { toast(L('Indiquez un nom de tâche.', 'يُرجى كتابة اسم المهمة.')); if (n) n.focus(); return; }
    if (st.s.tasks.length >= MAXT) { toast(L(`${MAXT} tâches au plus.`, `${MAXT} مهام كحد أقصى.`)); return; }
    const id = 'c' + Date.now().toString(36), it = IDEAS.find(x => x[0] === (n.dataset.k || ''));
    st.s.cust[id] = {t, ic: radioVal('tk-ic') || 'star', col: radioVal('tk-col') || 'rose', note: !!($('#tk-note') || {}).checked, k: it && (t === it[1] || t === it[2]) ? it[0] : ''};
    st.s.tasks.push(id); retask(); sync(); if (n) { n.value = ''; n.dataset.k = ''; } toast(L(`Tâche ajoutée${NB}: ${t}`, `أُضيفت المهمة: ${t}`));
  },
  'mem-ok': () => {
    const n = int(($('#m-s') || {}).value, 1, 114, 59), c = SCN[n - 1];
    let a = int(($('#m-a') || {}).value, 1, c, 1), b = int(($('#m-b') || {}).value, 1, c, c);
    if (b < a) [a, b] = [b, a];
    if (b - a + 1 > MAXV) { toast(L(`${MAXV} versets au plus par programme.`, `${MAXV} آية كحد أقصى لكل برنامج.`)); return; }
    const m = st.s.mem, newProg = n !== m.n || a !== m.a;
    if (newProg && (learned() > 0 || st.rec)) {
      ui.pend = [n, a, b];
      const who = esc(st.s.name.trim() || L('votre enfant', 'طفلك'));
      openSheet(`<h2 id="sht">${L(`Nouvelle sourate${NB}?`, 'سورة جديدة؟')}</h2><p class="lead">${L(`Le collier de ${who} repart à zéro pour la sourate ${esc(wj(SFR[n - 1]))}, versets ${a} à ${b}. Les versets déjà notés pour ${esc(wj(SFR[m.n - 1]))} restent dans l’historique, les étoiles gagnées sont gardées${st.rec ? ' et le certificat est conservé' : ''}.`, `سيبدأ عقد ${who} من الصفر لسورة ${SAR[n - 1]}، الآيات ${a} إلى ${b}. تبقى الآيات المسجّلة لسورة ${SAR[m.n - 1]} في السجل، وتُحفظ النجوم المكتسبة${st.rec ? ' والشهادة' : ''}.`)}</p><button class="btn" data-act="mem-yes">${L('Oui, changer de sourate', 'نعم، غيّر السورة')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`);
      return;
    }
    applyMem(n, a, b);
  },
  'mem-yes': () => { const p = ui.pend; ui.pend = null; closeSheet(true); if (p) applyMem(p[0], p[1], p[2]); },
  juzp: b => { const J = JUZ.find(j => String(j[0]) === b.dataset.k); if (!J) return; const set = new Set(st.s.rev.l), r = rng(J[3], J[4]), all = r.every(n => set.has(n)); r.forEach(n => { if (all) set.delete(n); else set.add(n); }); setRev([...set]); },
  revt: b => { const n = Number(b.dataset.n), set = new Set(st.s.rev.l); if (set.has(n)) set.delete(n); else set.add(n); setRev([...set]); },
  'pin-save': () => { const v = ($('#p-pin') || {}).value || ''; if (!/^\d{4}$/.test(v)) { toast(L('Le code doit avoir 4 chiffres.', 'يجب أن يتكوّن الرمز من 4 أرقام.')); return; } store.pin = v; saveNow(); render(); toast(L('Code parent enregistré', 'تم حفظ رمز الوالدين')); },
  'pin-del': () => { store.pin = ''; saveNow(); render(); toast(L('Code parent supprimé', 'تم حذف رمز الوالدين')); },
  'rec-ok': () => { const m = st.s.mem; st.rec = {d: today(), at: Date.now(), n: m.n, a: m.a, b: m.b}; sync(true, {recit: true}); },
  'rec-undo': () => { st.rec = null; sync(); },
  bonus: b => { st.bonus = int((st.bonus || 0) + Number(b.dataset.v), 0, 999, 0); sync(); },
  'rw-ask': b => { const r = st.rw.list.find(x => x.id === b.dataset.id); if (!r || stars(plan()).avail < r.c) return; st.rw.req.push({id: 'q' + Date.now().toString(36), rid: r.id, k: r.k || '', t: r.t || L('Récompense', 'مكافأة'), c: r.c, at: Date.now()}); sync(); toast(L('Demande envoyée à Papa ou Maman', 'أُرسل الطلب إلى بابا أو ماما')); },
  'rw-cancel': b => { st.rw.req = st.rw.req.filter(q => q.id !== b.dataset.id); sync(); },
  'rw-ok': b => { const id = b.dataset.id; gate(() => grant(id), 'reward'); },
  'rw-grant': b => grant(b.dataset.id),
  'rw-refuse': b => { st.rw.req = st.rw.req.filter(q => q.id !== b.dataset.id); sync(); toast(L('Demande refusée', 'رُفض الطلب')); },
  'rw-add': () => { const id = 'r' + Date.now().toString(36); st.rw.list.push({id, k: '', t: L('Nouvelle récompense', 'مكافأة جديدة'), c: 10}); sync(); setTimeout(() => { const el = $('#rwt-' + CSS.escape(id)); if (el) { el.focus(); el.select(); } }, 60); },
  'rw-del': b => { st.rw.list = st.rw.list.filter(r => r.id !== b.dataset.id); sync(); },
  'rw-c': b => { const r = st.rw.list.find(x => x.id === b.dataset.id); if (!r) return; const up = Number(b.dataset.v) > 0; r.c = int(r.c + (up ? (r.c >= 10 ? 5 : 1) : -(r.c > 10 ? 5 : 1)), 1, 200, r.c); sync(); },
  /* Malus */
  mk: b => { ui.mk = b.dataset.g; render(); },
  'mal-add': b => {
    const m = store.mty.find(x => x.id === b.dataset.id), g = ui.mk || st.gid; if (!m) return;
    const now = Date.now(), id = rid(10);
    (store.fam.malus[g] ||= {})[id] = {id, d: today(), k: m.k, t: m.t, v: m.v, r: 0, x: 0, at: now, u: now};
    dirty(`malus/${g}/${id}`); sync(); buzz(30);
    toast(L(`Malus pour ${famKid(g).n}${NB}: ${malName(m)} (−${m.v})`, `خصم على ${famKid(g).n}: ${malName(m)} (−${m.v})`));
  },
  'mal-r': b => { const e = (store.fam.malus[b.dataset.g] || {})[b.dataset.id]; if (!e) return; e.r = e.r ? 0 : 1; e.u = Date.now(); dirty(`malus/${b.dataset.g}/${e.id}`); sync(); },
  'mal-del': b => { const e = (store.fam.malus[b.dataset.g] || {})[b.dataset.id]; if (!e) return; e.x = 1; e.u = Date.now(); dirty(`malus/${b.dataset.g}/${e.id}`); sync(); toast(L('Malus supprimé', 'تم حذف الخصم')); },
  'mt-v': b => { const m = store.mty.find(x => x.id === b.dataset.id); if (!m) return; m.v = int(m.v + Number(b.dataset.v), 1, 20, m.v); save(); render(); },
  'mt-del': b => { if (store.mty.length < 2) return; store.mty = store.mty.filter(x => x.id !== b.dataset.id); save(); render(); },
  'mt-add': () => { if (store.mty.length >= 12) return; const id = 'm' + Date.now().toString(36); store.mty.push({id, k: '', t: L('Nouveau malus', 'خصم جديد'), v: 2}); ui.mtOpen = true; save(); render(); setTimeout(() => { const el = document.querySelector(`[data-mt="${id}"]`); if (el) { el.focus(); el.select(); } }, 60); },
  /* Défis */
  'df-b': b => { const D = dfDraft(), up = Number(b.dataset.v) > 0; D.b = int(D.b + (up ? (D.b >= 10 ? 5 : 1) : -(D.b > 10 ? 5 : 1)), 0, 100, D.b); render(); },
  'df-o': b => { const D = dfDraft(); D.o = int(D.o + Number(b.dataset.v), 1, 999, D.o); D.oT = 1; render(); },
  'df-add': () => {
    const D = dfDraft();
    if (D.k.length < 2) { toast(L('Choisissez au moins deux enfants.', 'يُرجى اختيار طفلين على الأقل.')); return; }
    if (!okISO(D.d1) || !okISO(D.d2) || D.d2 < D.d1) { toast(L('Vérifiez les dates.', 'يُرجى التحقق من التواريخ.')); return; }
    const id = rid(10), now = Date.now();
    store.fam.defis[id] = {id, t: D.t.trim().slice(0, 60), ty: D.ty, d1: D.d1, d2: D.d2, k: [...D.k], pr: D.pr.trim().slice(0, 80), b: D.b, o: D.o, u: now, x: 0, fin: null};
    dirty('defis/' + id); ui.df = null; sync(); toast(L('Défi lancé : il apparaît dans l’onglet Défis de chaque enfant.', 'تم إطلاق التحدي: يظهر في تبويب التحديات لكل طفل.'));
  },
  'df-close': b => { const df = store.fam.defis[b.dataset.id]; if (df) confirmSheet(esc(L(`Clôturer « ${dfTitle(df)} »${NB}?`, `إنهاء «${dfTitle(df)}»؟`)), L('Le résultat est figé et annoncé sur les tablettes. Les étoiles bonus sont données tout de suite.', 'تُثبَّت النتيجة وتُعلَن على اللوحات، وتُمنح النجوم الإضافية فورًا.'), 'df-close-ok', df.id, L('Clôturer et annoncer', 'إنهاء وإعلان النتيجة')); },
  'df-close-ok': b => {
    closeSheet(true); const df = store.fam.defis[b.dataset.id]; if (!df || df.fin) return;
    const S = ranked(standings(df)), tot = S.reduce((a, s) => a + s.f, 0);
    df.fin = {at: Date.now(), ok: tot >= df.o, w: S.length && S[0].pct > 0 ? S.filter(s => s.r === 1).map(s => s.g) : [], cl: S.map(s => [s.g, Math.round(s.pct * 1000) / 1000, s.f])};
    df.u = Date.now(); dirty('defis/' + df.id); awardPrizes(); sync(); afterFam();
    toast(L('Défi clôturé', 'تم إنهاء التحدي'));
  },
  'df-del': b => { const df = store.fam.defis[b.dataset.id]; if (df) confirmSheet(esc(L(`Supprimer « ${dfTitle(df)} »${NB}?`, `حذف «${dfTitle(df)}»؟`)), L('Il disparaît de toutes les tablettes. Les étoiles bonus déjà données sont gardées.', 'سيختفي من كل اللوحات. تبقى النجوم الإضافية الممنوحة.'), 'df-del-ok', df.id, L('Oui, supprimer', 'نعم، احذف'), true); },
  'df-del-ok': b => { closeSheet(true); const df = store.fam.defis[b.dataset.id]; if (!df) return; df.x = 1; df.u = Date.now(); dirty('defis/' + df.id); sync(); },
  /* Famille connectée */
  'fam-create': () => famCreate(),
  'fam-join': () => famJoin(ui.fbJoin || ($('#fb-join') || {}).value),
  'join-ok': b => { closeSheet(true); famJoin(b.dataset.code); },
  'fam-sync': async () => { await syncNow(); toast(SY.ok ? L('Scores à jour', 'النتائج محدّثة') : L('Pas de connexion : réessayez plus tard.', 'لا يوجد اتصال: يُرجى المحاولة لاحقًا.')); },
  'fam-inv': () => {
    if (!store.sync) return; const link = joinLink();
    if (location.protocol === 'file:') {
      openSheet(`<h2 id="sht">${L('Inviter une tablette', 'دعوة لوحة')}</h2><p class="warn">${L('L’application est ouverte depuis un fichier de cet appareil : un lien d’invitation ne fonctionnerait pas sur une autre tablette. Ouvrez l’application depuis son adresse web (https://…) pour inviter une tablette.', 'التطبيق مفتوح من ملف على هذا الجهاز: لن يعمل رابط الدعوة على لوحة أخرى. افتح التطبيق من عنوانه على الويب (https://…) لدعوة لوحة.')}</p><p class="lab">${L('Code de la famille, à garder : il se colle dans « Rejoindre une famille » sur l’application en ligne', 'رمز العائلة، احتفظ به: يُلصق في «الانضمام إلى عائلة» في التطبيق على الإنترنت')}</p><textarea class="in ta code" rows="3" readonly aria-label="${L('Code de la famille', 'رمز العائلة')}">${esc(store.sync.url + '~' + store.sync.fam)}</textarea><button class="btn" data-act="fam-copy-code">${L('Copier le code', 'نسخ الرمز')}</button>`);
      return;
    }
    openSheet(`<h2 id="sht">${L('Inviter une tablette', 'دعوة لوحة')}</h2><p class="lead">${L('Sur la tablette de l’autre enfant, scannez ce code avec l’appareil photo ou Google Lens. Le lien s’ouvre dans Chrome et l’application propose de relier la tablette.', 'على لوحة الطفل الآخر، امسح هذا الرمز بالكاميرا أو Google Lens. يُفتح الرابط في Chrome ويقترح التطبيق ربط اللوحة.')}</p><div class="qrw">${QR.svg(link, L('QR code d’invitation', 'رمز QR للدعوة'))}</div><p class="lab">${L('Ou envoyez ce lien', 'أو أرسل هذا الرابط')}</p><textarea class="in ta code" rows="3" readonly aria-label="${L('Lien d’invitation', 'رابط الدعوة')}">${esc(link)}</textarea><button class="btn" data-act="fam-copy">${L('Copier le lien', 'نسخ الرابط')}</button>${isFramed() ? `<p class="warn" style="margin-top:14px">${L('Ceci est l’aperçu : ce lien ouvre l’aperçu, pas l’application installée. Invitez les tablettes depuis l’application installée.', 'هذه معاينة: هذا الرابط يفتح المعاينة وليس التطبيق المثبت. يُرجى دعوة اللوحات من التطبيق المثبت.')}</p>` : ''}`);
  },
  'fam-copy-code': async () => { if (!store.sync) return; const t = store.sync.url + '~' + store.sync.fam; if (await copy(t)) toast(L('Code copié', 'تم نسخ الرمز')); else showText(L('Code de la famille', 'رمز العائلة'), t); },
  'fam-copy': async () => { const t = joinLink(); if (await copy(t)) toast(L('Lien copié', 'تم نسخ الرابط')); else showText(L('Lien d’invitation', 'رابط الدعوة'), t); },
  'fb-rules': async () => { if (await copy(FB_RULES)) toast(L('Règles copiées', 'تم نسخ القواعد')); else showText(L('Règles Firebase', 'قواعد Firebase'), FB_RULES); },
  'fam-quit': () => confirmSheet(L(`Déconnecter cette tablette${NB}?`, 'فصل هذه اللوحة؟'), L('Ses scores ne seront plus partagés et les défis avec les autres tablettes disparaîtront d’ici. Vous pourrez la relier de nouveau avec un lien d’invitation.', 'لن تُشارَك نتائجها بعد الآن، وستختفي من هنا التحديات مع اللوحات الأخرى. يمكن ربطها من جديد برابط دعوة.'), 'fam-quit-ok', '', L('Déconnecter', 'فصل'), true),
  'fam-quit-ok': () => {
    closeSheet(true);
    const S = store.sync;
    if (S) fbReq('PATCH', `${S.url}/familles/${S.fam}.json`, cloudRemoval()).catch(() => {});
    famReset(); saveNow(); render(); toast(L('Tablette déconnectée de la famille', 'تم فصل اللوحة عن العائلة'));
  },
  'fam-kick': b => { const f = famKid(b.dataset.id); confirmSheet(esc(L(`Retirer ${f.n} de la famille${NB}?`, `إزالة ${f.n} من العائلة؟`)), L('Ses scores, ses malus et sa place dans les défis disparaissent de toutes les tablettes. À utiliser si la tablette de cet enfant a été effacée ou n’est plus utilisée.', 'ستختفي نتائجه وخصوماته ومكانه في التحديات من كل اللوحات. استعمل هذا إذا مُسحت لوحة هذا الطفل أو لم تعد مستعملة.'), 'fam-kick-ok', b.dataset.id, L('Retirer de la famille', 'إزالة من العائلة'), true); },
  'fam-kick-ok': b => {
    closeSheet(true); const g = b.dataset.id; if (!okId(g) || store.kids.some(k => k.gid === g)) return;
    delete store.fam.enfants[g]; delete store.fam.malus[g]; dirty('enfants/' + g, 'del'); dirty('malus/' + g, 'del');
    for (const df of Object.values(store.fam.defis)) if (df.k.includes(g)) { df.k = df.k.filter(x => x !== g); df.u = Date.now(); dirty('defis/' + df.id); }
    sync(); toast(L('Enfant retiré de la famille', 'تمت إزالة الطفل من العائلة'));
  },
  'bilan-copy': async () => { const tx = bilanText(); if (await copy(tx)) toast(L('Bilan copié', 'تم نسخ الحصيلة')); else showText(L('Bilan des vacances', 'حصيلة العطلة'), tx); },
  'bk-copy': async () => {
    const tx = exportText();
    if (await copy(tx)) toast(L('Sauvegarde copiée', 'تم نسخ النسخة الاحتياطية'));
    else showText(L('Sauvegarde', 'النسخة الاحتياطية'), tx);
  },
  'bk-dl': () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportText()], {type: 'application/json'})); a.download = `sauvegarde-vacances-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); } catch (e) { toast(L('Téléchargement impossible ici : utilisez Copier.', 'التنزيل غير ممكن هنا: استخدم النسخ.')); } },
  'bk-load': () => {
    const v = (($('#bk-in') || {}).value || '').trim(); let x = null;
    try { x = JSON.parse(v); } catch (e) { x = null; }
    if (!obj(x) || !(Array.isArray(x.kids) || obj(x.s))) {
      toast(L('Ce texte n’est pas une sauvegarde valide.', 'هذا النص ليس نسخة احتياطية صالحة.'));
      return;
    }
    ui.pendBk = x;
    confirmSheet(L(`Restaurer cette sauvegarde${NB}?`, 'استرجاع هذه النسخة؟'),
      L('Les données actuelles de tous les enfants seront remplacées. Elles sont d’abord mises de côté : vous '
        + 'pourrez annuler.', 'ستُستبدَل البيانات الحالية لكل الأطفال. تُحفظ أولًا جانبًا، ويمكنكم التراجع.'),
      'bk-load-ok', '', L('Restaurer', 'استرجاع'), true);
  },
  'bk-load-ok': () => {
    const x = ui.pendBk; ui.pendBk = null; closeSheet(true);
    if (!x) return;
    saveNow();
    try { LS.setItem(UNDO_KEY, JSON.stringify(store)); } catch (e) {
      toast(L('Restauration annulée : impossible de mettre les données actuelles de côté.',
        'أُلغي الاسترجاع: تعذّر حفظ البيانات الحالية جانبًا.'));
      return;
    }
    restore(x);
    toast(L('Sauvegarde restaurée', 'تم استرجاع النسخة الاحتياطية'));
  },
  'bk-undo': () => confirmSheet(L(`Annuler la dernière restauration${NB}?`, 'التراجع عن آخر استرجاع؟'),
    L('Les données d’avant la restauration reviendront. Ce qui a été noté depuis sera perdu.',
      'ستعود البيانات التي كانت قبل الاسترجاع. وسيضيع ما سُجّل بعده.'),
    'bk-undo-ok', '', L('Annuler la restauration', 'التراجع'), true),
  'bk-undo-ok': () => {
    closeSheet(true);
    const x = readLS(UNDO_KEY);
    if (!x) return;
    LS.removeItem(UNDO_KEY);
    store = normStore(x); afterRestore();
    toast(L('Restauration annulée', 'تم التراجع عن الاسترجاع'));
  },
  reset: () => openSheet(`<h2 id="sht">${L(`Tout effacer${NB}?`, 'مسح كل شيء؟')}</h2><p class="lead">${L('Les profils, les missions notées, les étoiles, les récompenses et les réglages seront supprimés de cet appareil. Pensez à copier la sauvegarde avant.', 'ستُحذف الملفات والمهام المسجّلة والنجوم والمكافآت والإعدادات من هذا الجهاز. يُنصح بنسخ النسخة الاحتياطية قبل ذلك.')}</p><button class="btn danger" data-act="reset-ok">${L('Oui, tout effacer', 'نعم، امسح كل شيء')}</button><button class="lnk" data-act="close">${L('Annuler', 'إلغاء')}</button>`),
  'reset-ok': async () => {
    const S = store.sync;
    closeSheet(true);
    if (!S) return wipe();
    clearTimeout(SY.timer); clearTimeout(SY.soon);
    try { await fbReq('PATCH', `${S.url}/familles/${S.fam}.json`, cloudRemoval()); } catch (e) {
      confirmSheet(L('La base ne répond pas', 'القاعدة لا تستجيب'),
        L('Les enfants de cette tablette resteront visibles sur les autres tablettes. Réessayez avec Internet, ou '
          + 'effacez quand même.', 'سيبقى أطفال هذه اللوحة ظاهرين على اللوحات الأخرى. أعيدوا المحاولة مع '
          + 'الإنترنت، أو امسحوا رغم ذلك.'), 'reset-force', '', L('Effacer quand même', 'المسح رغم ذلك'), true);
      return;
    }
    wipe();
  },
  'reset-force': () => { closeSheet(true); wipe(); }
};

function wipe() {
  if (LS) [UNDO_KEY, KEY1, ...badKeys()].forEach(k => LS.removeItem(k));
  badData = false;
  const lg = store.lang;
  store = freshStore(); store.lang = lg; st = store.kids[0];
  applyTheme();
  ui.unlocked = false; ui.prev = null; ui.lastStars = null;
  saveNow(); closeSheet(true); show('aujourdhui'); onboard();
}
/* Ce qu’il faut retirer de la base quand cette tablette quitte la famille. */
function cloudRemoval() {
  const mine = new Set(store.kids.map(k => k.gid)), patch = {}, now = Date.now();
  for (const g of mine) { patch['enfants/' + g] = null; patch['malus/' + g] = null; }
  for (const df of Object.values(store.fam.defis)) {
    if (!df.k.some(g => mine.has(g))) continue;
    patch['defis/' + df.id] = df.k.every(g => mine.has(g))
      ? {...df, x: 1, u: now}
      : {...df, k: df.k.filter(g => !mine.has(g)), u: now};
  }
  return patch;
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
  if (e.target === $('#sheet')) { if (!(ui.sheet && ui.sheet.lock)) closeSheet(false); return; }
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const f = ACT[b.dataset.act];
  if (f) f(b, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden && !(ui.sheet && ui.sheet.lock)) closeSheet(false);
  if (e.key === 'Enter' && e.target.id === 'l-in') { e.preventDefault(); ACT['l-add'](); }
});
document.addEventListener('input', e => {
  const t = e.target, d = ui.day;
  if (t.id === 'l-in') ui.lDraft = t.value;
  else if (t.id === 'e-b') { (day(d).e ||= {}).b = t.value.slice(0, 60); save(); }
  else if (t.id === 'a-n') { (day(d).a ||= {}).n = t.value.slice(0, 300); sync(false); }
  else if (t.dataset.xn) { const x = day(d), v = ((x.x ||= {})[t.dataset.xn] ||= {}); v.n = t.value.slice(0, 200); save(); }
  else if (t.id === 'r-t') { st.s.rev.t = t.value.slice(0, 40); st.s.rev.auto = false; save(); }
  else if (t.id === 'm-a' || t.id === 'm-b') memNote();
  else if (t.id === 'tk-name') { if (t.dataset.k) { const it = IDEAS.find(x => x[0] === t.dataset.k); if (!it || (t.value !== it[1] && t.value !== it[2])) t.dataset.k = ''; } }
  else if (t.dataset.rw) { const r = st.rw.list.find(x => x.id === t.dataset.rw); if (r) { r.t = t.value.slice(0, 60); save(); } }
  else if (t.id === 'ob-start' || t.id === 'ob-end') obNote();
  else if (t.id === 'df-t') dfDraft().t = t.value.slice(0, 60);
  else if (t.id === 'df-pr') dfDraft().pr = t.value.slice(0, 80);
  else if (t.id === 'fb-url') ui.fbUrl = t.value;
  else if (t.id === 'fb-join') ui.fbJoin = t.value;
  else if (t.dataset.mt) { const m = store.mty.find(x => x.id === t.dataset.mt); if (m) { m.t = t.value.slice(0, 50); m.k = ''; save(); } }
});
document.addEventListener('focusout', () => { setTimeout(() => { if (ui.later && !isTyping()) { ui.later = false; render(); } }, 120); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'p-start' || t.id === 'p-end') setDates();
  else if (t.name === 'p-lang') setLang(t.value);
  else if (t.name === 'ob-lang') { ui.obDraft = {name: $('#ob-name').value, g: radioVal('ob-g') || 'f', theme: radioVal('ob-th') || 'rasp', start: $('#ob-start').value, end: $('#ob-end').value, pin: $('#ob-pin').value}; store.lang = t.value === 'ar' ? 'ar' : 'fr'; applyLang(); render(); onboard(); }
  else if (t.id === 'm-s') { const c = SCN[int(t.value, 1, 114, 59) - 1], a = $('#m-a'), b = $('#m-b'); a.max = c; b.max = c; a.value = 1; b.value = Math.min(c, MAXV); memNote(); }
  else if (t.name === 'df-ty') { const D = dfDraft(); D.ty = t.value === 'e' ? 'e' : 'c'; render(); }
  else if (t.id === 'df-d1' || t.id === 'df-d2') { const D = dfDraft(); if (okISO(t.value)) { D[t.id === 'df-d1' ? 'd1' : 'd2'] = t.value; if (D.d2 < D.d1) D.d2 = D.d1; if (!D.oT) D.o = 0; } render(); }
  else if (t.name === 'df-k') { const D = dfDraft(); D.k = Array.from(document.querySelectorAll('input[name="df-k"]:checked')).map(x => x.value); if (!D.oT) D.o = 0; render(); }
  else if (t.name && /-th$/.test(t.name)) ui.thTouched = true;
  else if (t.name && /-g$/.test(t.name) && !ui.thTouched) { const want = t.value === 'm' ? 'ocean' : 'rasp', r = document.querySelector(`input[name="${t.name.replace(/-g$/, '-th')}"][value="${want}"]`); if (r) r.checked = true; }
});
document.addEventListener('toggle', e => { if (!e.target) return; if (e.target.id === 'r-pick') ui.pickOpen = e.target.open; else if (e.target.id === 'mt-pick') ui.mtOpen = e.target.open; }, true);
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'ob') {
    const a = $('#ob-start').value, b = $('#ob-end').value, pin = $('#ob-pin').value.trim(), nm = $('#ob-name').value.trim().slice(0, 30);
    if (!okISO(a) || !okISO(b) || b < a) { toast(L('Vérifiez les dates.', 'يُرجى التحقق من التواريخ.')); return; }
    if (pin && !/^\d{4}$/.test(pin)) { toast(L('Le code doit avoir 4 chiffres.', 'يجب أن يتكوّن الرمز من 4 أرقام.')); return; }
    Object.assign(st.s, {name: nm, g: radioVal('ob-g') === 'm' ? 'm' : 'f', theme: THEMES[radioVal('ob-th')] ? radioVal('ob-th') : 'rasp', start: a, end: span(a, b).length > 62 ? add(a, 61) : b});
    store.pin = pin; st.ok = true; applyTheme();
    newBadges(plan()); saveNow(); closeSheet(true); ui.day = today(); show('aujourdhui', true);
    if (ui.join) setTimeout(askJoin, 600);
    try { if (!isFramed() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (err) {}
  } else if (f.id === 'kf') {
    const nm = $('#kf-name').value.trim().slice(0, 30), gg = radioVal('kf-g') === 'm' ? 'm' : 'f', th = THEMES[radioVal('kf-th')] ? radioVal('kf-th') : (gg === 'm' ? 'ocean' : 'rasp');
    if (!nm) { toast(L('Indiquez un prénom.', 'يُرجى كتابة اسم.')); return; }
    if (f.dataset.mode === 'add') {
      if (store.kids.length >= 8) { toast(L('8 profils au plus.', '8 ملفات كحد أقصى.')); return; }
      const c = st, k = freshKid('k' + Date.now().toString(36));
      k.ok = true;
      k.s = {...k.s, name: nm, g: gg, theme: th, start: c.s.start, end: c.s.end, per: c.s.per, cdl: c.s.cdl, goal: c.s.goal, tasks: [...c.s.tasks], cust: JSON.parse(JSON.stringify(c.s.cust)), types: {...c.s.types}, mem: {...c.s.mem}, rev: {t: c.s.rev.t, auto: c.s.rev.auto, l: [...c.s.rev.l]}};
      k.rw.list = c.rw.list.map(r => ({...r}));
      store.kids.push(k); switchKid(k.id); closeSheet(true); saveNow(); render(); toast(L(`Profil de ${nm} créé`, `تم إنشاء ملف ${nm}`));
    } else {
      Object.assign(st.s, {name: nm, g: gg, theme: th}); applyTheme(); closeSheet(true); save(); render(); toast(L('Profil enregistré', 'تم حفظ الملف'));
    }
  } else if (f.id === 'mg') {
    const gt = ui.gate, v = Number(($('#mg-in') || {}).value);
    if (gt && v === gt.ans) unlockOk(); else { bump($('#mg-in'), 'shake'); buzz(90); toast(L('Ce n’est pas le bon résultat.', 'النتيجة غير صحيحة.')); }
  }
});
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== ui.view) go(v); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saveNow(); ui.hiddenAt = Date.now(); return; }
  if (ui.unlocked && Date.now() - ui.hiddenAt > 120000) { ui.unlocked = false; if (ui.view === 'parent') show('aujourdhui'); }
  const t = today(); if (t !== ui.lastToday) { if (ui.day === ui.lastToday) ui.day = t; ui.lastToday = t; ui.prev = null; render(); }
  if (store.sync) syncNow();
});
addEventListener('pagehide', saveNow);
addEventListener('claude:export', e => { try { e.detail.setRows('#garden', plan().all.map(d => ({[L('Jour', 'اليوم')]: dShort(d), [L('Missions', 'المهام')]: dayLine(d) || L('Rien de noté', 'لا شيء')}))); } catch (err) {} });

/* ---------- Démarrage ---------- */
function start(data) {
  const v2 = readLS(KEY), v1 = v2 ? null : readLS(KEY1);
  store = v2 ? normStore(v2) : v1 ? migrate(v1) : data && data.store ? normStore(data.store) : freshStore();
  st = curKid(); applyTheme(); applyLang();
  store.kids.forEach(k => { const keep = st; st = k; newBadges(plan()); st = keep; });
  $$('.tabs button').forEach(b => b.insertAdjacentHTML('afterbegin', ic(b.dataset.ic)));
  $('#shx').innerHTML = ic('x');
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({store: {...store, pin: '', sync: null}, view: ui.view})); } catch (e) {}
  const h = location.hash.slice(1), v0 = (data && data.view) || h;
  const jm = location.hash.match(/^#famille=(.+)$/); if (jm) { ui.join = jm[1]; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  show(VIEWS.includes(v0) && v0 !== 'parent' ? v0 : 'aujourdhui', true);
  if (h === 'parent') go('parent');
  const hasJoin = !!ui.join;
  if (!st.ok) onboard();
  else if (store.kids.length > 1 && h !== 'parent' && !hasJoin) kidChooser();
  if (hasJoin && st.ok) setTimeout(askJoin, 400);
  if (store.sync) { awardPrizes(); syncNow(); }
  const ro = new ResizeObserver(es => { for (const en of es) { const el = en.target, w = Math.round(en.contentRect.width); if (w && String(w) !== el.dataset.w && !el.closest('[hidden]')) necklace(el, el.id === 'neck2'); } });
  ro.observe($('#neck1')); ro.observe($('#neck2'));
  if (v1 || v2) saveNow();
  showAlert();
  if ('serviceWorker' in navigator && !isFramed() && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
/* Accès aux règles pour les tests : ce bloc disparaît de l’application publiée. */
if (import.meta.env.MODE === 'test') {
  window.__mv = {
    plan, dayStat, stars, badges, totals, standings, ranked, daysOf, awardPrizes,
    normStore, normKid, normMal, normDefi, okUrl, okId, withKid,
    get store() { return store; },
    charger(x) { store = normStore(x); st = curKid(); },
  };
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

