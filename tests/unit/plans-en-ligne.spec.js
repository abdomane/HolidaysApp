// Les plans d'une tablette et la base : la comparaison à trois (conception des plans, § 5 et § 7).
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, enfant, jour, journee} from '../fixtures/jeux.js';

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

const reglagesDe = plus => enfant('x', 'x', {reglages: plus}).s;
const unPlan = (pid, start, end, plus) => ({
  s: reglagesDe({pid, start, end, ...plus}),
  d: {},
  rec: null,
  old: [],
});

/* Le plan affiché : du 19 au 31 décembre, et un plan à venir en février. Une fausse base qui garde les lignes. */
async function monter({fevrier = true} = {}) {
  const {fusionner, accepter} = await import('../../src/core/reglages.js');
  const {contenuPlan} = await import('../../src/core/plans-en-ligne.js');
  const k = enfant('k1', 'Enfant A', {reglages: {pid: 'hiver001', end: jour(31)}});
  k.pl = fevrier ? [unPlan('fevrier1', '2027-02-13', '2027-02-28', {t: 'Février'})] : [];
  const t = {k, vus: {}, lignes: [], contenuPlan};
  t.ligne = pid => t.lignes.find(l => l.local_id === pid);
  t.plan = pid => [t.k, ...t.k.pl].find(v => v.s.pid === pid);
  t.pids = () => [t.k, ...t.k.pl].map(v => v.s.pid).sort();
  /* le parent, depuis son téléphone : change des champs, ajoute ou retire un plan */
  t.parent = (pid, champs, actif = true) => {
    const l = t.ligne(pid);
    const contenu = {...(l?.contenu || contenuPlan(reglagesDe({pid}))), ...champs};
    const ligne = {
      genre: 'plan',
      local_id: pid,
      contenu: actif ? contenu : {start: contenu.start, end: contenu.end},
      actif,
      version: (l?.version ?? 0) + 1,
    };
    if (l) Object.assign(l, ligne);
    else t.lignes.push(ligne);
  };
  t.passer = ({recu = true, confirme = true} = {}) => {
    const r = fusionner(t.k, t.vus, structuredClone(t.lignes));
    if (recu)
      for (const e of r.envois.filter(x => x.genre === 'plan')) {
        const l = t.ligne(e.id);
        expect(l?.version ?? 0).toBe(e.version);
        const ligne = {
          genre: 'plan',
          local_id: e.id,
          contenu: e.actif ? e.contenu : {start: e.contenu.start, end: e.contenu.end},
          actif: e.actif,
          version: e.version + 1,
        };
        if (l) Object.assign(l, ligne);
        else t.lignes.push(ligne);
        if (confirme) accepter(t.vus, e);
      }
    t.vus = JSON.parse(JSON.stringify(t.vus)); // comme dans le stockage
    return {...r, envois: r.envois.filter(x => x.genre === 'plan')};
  };
  return t;
}
const calme = {change: false, envois: [], conflits: [], pleins: []};
const sansListes = r => ({...r, envois: r.envois.filter(e => e.genre === 'plan')});

test('premier passage : la tablette envoie ses plans, puis plus rien ne bouge', async () => {
  const t = await monter();
  expect(t.passer().envois.map(e => [e.id, e.version, e.actif])).toEqual([
    ['hiver001', 0, true],
    ['fevrier1', 0, true],
  ]);
  expect(sansListes(t.passer())).toEqual(calme);
  expect(t.ligne('hiver001').contenu).not.toHaveProperty('name');
  expect(t.ligne('hiver001').contenu).not.toHaveProperty('theme');
});

test('un plan passe en ligne et revient sans rien perdre ni inventer', async () => {
  const t = await monter();
  const s = t.k.s;
  s.cust = {cabc: {t: 'Sport', ic: 'ball', col: 'turq', note: false, lg: '', k: 'sport'}};
  s.tasks = ['h', 'cabc'];
  s.pcm = {h: 3};
  s.types = {[jour(21)]: 'c', [jour(5)]: 'r'}; // le 5 est hors du plan
  s.ta = 'الشتاء';
  t.passer();
  const autre = await monter({fevrier: false});
  autre.lignes = structuredClone(t.lignes);
  autre.passer();
  expect(autre.pids()).toEqual(['fevrier1', 'hiver001']);
  expect(autre.contenuPlan(autre.plan('hiver001').s)).toEqual(t.contenuPlan(s));
  expect(autre.plan('fevrier1')).toMatchObject({d: {}, rec: null, old: []});
  expect(autre.plan('fevrier1').s).toMatchObject({name: 'Enfant A', g: 'f', theme: 'rasp'});
});

test('le parent modifie : le plan change, aujourd’hui suit, un jour passé garde les siens', async () => {
  const t = await monter();
  t.k.d = {[jour(20)]: {...journee(), tk: ['h', 'j']}, [AUJOURDHUI]: {tk: ['h', 'j', 'l', 'e', 'a']}};
  t.passer();
  t.parent('hiver001', {t: 'Noël', tasks: ['h', 'e'], goal: 4, types: {[jour(24)]: 'r'}});
  expect(t.passer()).toMatchObject({change: true, envois: [], conflits: []});
  expect(t.k.s).toMatchObject({t: 'Noël', tasks: ['h', 'e'], goal: 4, types: {[jour(24)]: 'r'}});
  expect(t.k.d[AUJOURDHUI].tk).toEqual(['h', 'e']);
  expect(t.k.d[jour(20)].tk).toEqual(['h', 'j']);
});

test('changement de sourate depuis le téléphone : le certificat est gardé', async () => {
  const t = await monter();
  t.k.rec = {d: jour(19), at: 1, n: 59, a: 1, b: 24};
  t.passer();
  t.parent('hiver001', {mem: {n: 67, a: 1, b: 30}});
  t.passer();
  expect(t.k.s.mem).toEqual({n: 67, a: 1, b: 30});
  expect(t.k.rec).toBeNull();
  expect(t.k.old).toEqual([{d: jour(19), at: 1, n: 59, a: 1, b: 24}]);
});

test('les types des jours sortis du plan restent sur la tablette', async () => {
  const t = await monter();
  t.k.s.types = {[jour(30)]: 'r'};
  t.passer();
  t.parent('hiver001', {end: jour(28), types: {}});
  t.passer();
  expect(t.k.s.end).toBe(jour(28));
  expect(t.k.s.types).toEqual({[jour(30)]: 'r'});
});

test('le même plan modifié des deux côtés : la version en ligne gagne, et la tablette le dit', async () => {
  const t = await monter();
  t.passer();
  t.k.s.goal = 5;
  t.parent('hiver001', {goal: 2});
  const r = t.passer();
  expect(t.k.s.goal).toBe(2);
  expect(r.conflits).toEqual([
    expect.objectContaining({genre: 'plan', id: 'hiver001', enLigne: expect.any(Object)}),
  ]);
});

test('l’enfant coche pendant que le parent modifie : aucun conflit', async () => {
  const t = await monter();
  t.passer();
  t.k.d[AUJOURDHUI] = journee();
  t.parent('hiver001', {t: 'Noël'});
  expect(t.passer().conflits).toEqual([]);
  expect(t.k.d[AUJOURDHUI].h).toBeTruthy();
});

test('retiré sur le téléphone : un plan vide disparaît, et la tablette change de plan affiché', async () => {
  const t = await monter();
  t.passer();
  t.parent('fevrier1', {}, false);
  expect(t.passer()).toMatchObject({change: true, envois: [], conflits: []});
  expect(t.pids()).toEqual(['hiver001']);
  t.parent('fevrier1', {...t.contenuPlan(unPlan('fevrier1', '2027-02-13', '2027-02-28').s)});
  t.passer();
  t.parent('hiver001', {}, false);
  t.passer();
  expect(t.k.s.pid).toBe('fevrier1');
  expect(t.pids()).toEqual(['fevrier1']);
});

test('retiré mais rempli entre-temps : le plan revient, avec un message, sans perdre de journée', async () => {
  const t = await monter();
  t.passer();
  t.plan('fevrier1').d['2027-02-13'] = journee();
  t.parent('fevrier1', {}, false);
  const r = t.passer();
  expect(r.conflits).toEqual([expect.objectContaining({genre: 'plan', id: 'fevrier1', revenu: true})]);
  expect(t.ligne('fevrier1')).toMatchObject({actif: true, contenu: {t: 'Février'}});
  expect(t.plan('fevrier1').d).toHaveProperty(['2027-02-13']);
  expect(sansListes(t.passer())).toEqual(calme);
});

test('le dernier plan d’un enfant ne se retire pas', async () => {
  const t = await monter({fevrier: false});
  t.passer();
  t.parent('hiver001', {}, false);
  t.passer();
  expect(t.pids()).toEqual(['hiver001']);
  expect(t.ligne('hiver001').actif).toBe(true);
});

test('retiré sur la tablette : retiré en ligne', async () => {
  const t = await monter();
  t.passer();
  t.k.pl = [];
  expect(t.passer().envois).toEqual([expect.objectContaining({id: 'fevrier1', actif: false, version: 1})]);
  expect(sansListes(t.passer())).toEqual(calme);
});

test('modifié sur le téléphone, reçu après la fin : la tablette ne prend que le nom', async () => {
  const t = await monter();
  t.k.pl.push(unPlan('automne1', jour(1), jour(10), {t: 'Avant', goal: 3}));
  t.passer();
  t.parent('automne1', {t: 'Automne', goal: 5, end: jour(12)});
  const r = t.passer();
  expect(t.plan('automne1').s).toMatchObject({t: 'Automne', goal: 3, end: jour(10)});
  expect(r.change).toBe(true);
  expect(t.ligne('automne1').contenu).toMatchObject({t: 'Automne', goal: 3, end: jour(10)});
  expect(sansListes(t.passer())).toEqual(calme);
});

test('treize plans : celui reçu en trop n’est ni ajouté, ni ensuite « supprimé ici »', async () => {
  const t = await monter();
  for (let m = 1; m <= 10; m++) {
    const mois = String(m).padStart(2, '0');
    t.k.pl.push(unPlan(`autre0${mois}`, `2028-${mois}-01`, `2028-${mois}-10`));
  }
  t.passer();
  t.parent('entrop01', {start: '2029-01-01', end: '2029-01-10'});
  const r = t.passer();
  expect(r.pleins).toEqual([expect.objectContaining({genre: 'plan', id: 'entrop01'})]);
  expect(t.pids()).toHaveLength(12);
  expect(t.passer().envois).toEqual([]);
  expect(t.ligne('entrop01').actif).toBe(true);
});

test('réponse perdue : rien n’est envoyé deux fois', async () => {
  const t = await monter();
  t.passer({confirme: false});
  expect(sansListes(t.passer())).toEqual(calme);
});

test('sauvegarde restaurée : un plan retiré et vide ne revient pas', async () => {
  const t = await monter();
  t.passer();
  t.parent('fevrier1', {}, false);
  t.vus = {}; // la mémoire de synchronisation est oubliée
  t.passer();
  expect(t.pids()).toEqual(['hiver001']);
});

test('tâches libres : quarante au plus en ligne, celles du plan d’abord', async () => {
  const {contenuPlan, MAX_LIBRES} = await import('../../src/core/plans-en-ligne.js');
  const ids = Array.from({length: 45}, (_, i) => `c${String(i).padStart(3, '0')}`);
  const s = reglagesDe({
    cust: Object.fromEntries(ids.map(id => [id, {t: id}])),
    tasks: ['h', 'c001'],
  });
  const gardees = Object.keys(contenuPlan(s).cust);
  expect(gardees).toHaveLength(MAX_LIBRES);
  expect(gardees).toContain('c001');
  expect(gardees).toContain('c044');
  expect(gardees).not.toContain('c002');
});

test('la copie dit que la tablette sait recevoir les plans, et le téléphone le lit', async () => {
  const {copieEnfant} = await import('../../src/core/copie.js');
  const {lireCopie} = await import('../../src/sync/supabase/compte-parent.js');
  const kid = enfant('k1', 'Enfant A');
  const copie = copieEnfant(kid, {fam: {malus: {}, defis: {}}, mty: []});
  expect(copie.contenu.plans).toBe(true);
  expect(lireCopie(copie).plans).toBe(true);
  expect(lireCopie({...copie, contenu: {...copie.contenu, plans: undefined}}).plans).toBe(false);
});
