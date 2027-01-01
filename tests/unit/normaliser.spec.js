// Normalisation commune : les règles, le rapport d'anomalies, et les données abîmées fabriquées.
import {isDeepStrictEqual} from 'node:util';
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, JEUX, defi, jour, malus} from '../fixtures/jeux.js';
import {empreinte, riche, variantes} from '../support/mutations.js';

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
  globalThis.location = {hostname: '127.0.0.1'};
  // des identifiants tirés toujours dans le même ordre : les résultats sont comparables d'un passage à l'autre
  globalThis.__tirage = 0;
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues: a => {
        for (let i = 0; i < a.length; i++) a[i] = (globalThis.__tirage++ * 7919) % 251;
        return a;
      },
    },
  });
});
const vraiCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
// le même processus exécute ensuite d'autres fichiers de tests : on leur rend ce qui a été remplacé
test.afterAll(() => {
  globalThis.Date = Reelle;
  Object.defineProperty(globalThis, 'crypto', vraiCrypto);
});

const normaliser = async () => ({
  N: await import('../../src/core/normaliser.js'),
  S: await import('../../src/state/schema.js'),
});
const sansHasard = f => {
  globalThis.__tirage = 0;
  return f();
};

test('shape : chaque champ a sa règle, un champ absent prend sa valeur par défaut sans anomalie', async () => {
  const {N} = await normaliser();
  const fiche = N.shape('fiche', {
    nom: N.texte(5),
    age: N.entier(0, 20, 7),
    actif: N.drapeau,
    note: N.facultatif(N.texte(9)),
  });
  const {valeur, anomalies} = N.avecRapport(() =>
    fiche({nom: 'Alexandrine', age: 50, actif: true, note: ''}),
  );
  expect(valeur).toEqual({nom: 'Alexa', age: 20, actif: 1});
  expect(anomalies.map(a => a.chemin)).toEqual(['fiche.nom', 'fiche.age', 'fiche.actif']);
  expect(anomalies[0]).toEqual({chemin: 'fiche.nom', lu: 'Alexandrine', corrige: 'Alexa'});
  // rien d'écrit à la place du champ absent : valeur par défaut, aucune anomalie
  const vide = N.avecRapport(() => fiche({}));
  expect(vide.valeur).toEqual({nom: '', age: 7, actif: 0});
  expect(vide.anomalies).toEqual([]);
});

test('shape : refuse un enregistrement inutilisable, garde les champs inconnus sur demande', async () => {
  const {N} = await normaliser();
  const strict = N.shape('x', {a: N.nombre}, {refuse: e => e.a === 'non'});
  expect(strict(null)).toBeNull();
  expect(strict([1])).toBeNull();
  expect(strict({a: 'non'})).toBeNull();
  expect(strict({a: '3', autre: 1})).toEqual({a: 3});
  const large = N.shape('x', {a: N.nombre}, {garder: true});
  expect(large({a: '3', autre: 1})).toEqual({a: 3, autre: 1});
});

test('tableau : filtre, borne la longueur et peut garder les derniers', async () => {
  const {N} = await normaliser();
  const ligne = N.shape('ligne', {id: N.tel, v: N.entier(0, 9, 0)});
  const premiers = N.tableau(ligne, {garde: x => x && x.id, max: 2});
  const derniers = N.tableau(ligne, {garde: x => x && x.id, max: 2, derniers: true});
  const liste = [{id: 'a', v: 1}, null, {v: 5}, {id: 'b', v: 99}, {id: 'c', v: 3}];
  expect(premiers(liste).map(x => x.id)).toEqual(['a', 'b']);
  expect(derniers(liste).map(x => x.id)).toEqual(['b', 'c']);
  expect(premiers('pas une liste')).toEqual([]);
});

test('des données saines ne produisent aucune anomalie', async () => {
  const {N, S} = await normaliser();
  for (const [nom, jeu] of [['riche', riche], ...Object.entries(JEUX)]) {
    const {anomalies} = sansHasard(() => N.avecRapport(() => S.normStore(jeu())));
    expect(anomalies, nom).toEqual([]);
  }
});

test('des données abîmées sont corrigées et signalées avec leur chemin', async () => {
  const {N, S} = await normaliser();
  const x = riche();
  x.fam.malus[x.kids[0].gid].mal0000001.v = 1e12;
  x.kids[0].bonus = -4;
  x.kids[0].ba.got[0].n = 'beaucoup';
  x.mty[0].t = 'x'.repeat(200);
  const {valeur, anomalies} = N.avecRapport(() => S.normStore(x));
  const chemins = anomalies.map(a => a.chemin);
  expect(chemins).toContain('malus[mal0000001].v');
  expect(chemins).toContain('bonne action validée[gb1aaaaaa].n');
  expect(chemins).toContain('motif de malus[m1].t');
  expect(valeur.fam.malus[x.kids[0].gid].mal0000001.v).toBe(50);
  expect(valeur.kids[0].bonus).toBe(0);
  expect(valeur.mty[0].t).toHaveLength(50);
  expect(N.resume(anomalies)).toContain('valeur(s) corrigée(s)');
});

test('une famille, des malus et des enfants lus un par un passent par les mêmes règles', async () => {
  const {S} = await normaliser();
  const f = riche().fam;
  const [g] = Object.keys(f.malus);
  expect(S.normMal({...f.malus[g].mal0000001, v: 999}, 'mal0000001').v).toBe(50);
  expect(S.normMal(f.malus[g].mal0000001, 'x')).toBeNull(); // identifiant trop court
  expect(S.normDefi(f.defis.defiequite01, 'defiequite01').fin.cl).toHaveLength(2);
  expect(S.normDefi({...f.defis.defiequite01, d2: '2000-01-01'}, 'defiequite01').d2).toBe('2026-12-19');
  expect(S.normEnf({p: {n: 'Cousin', g: 'x', th: 'inconnu'}, j: {'2026-12-19': [1, 2, 3]}, u: 1})).toEqual({
    p: {n: 'Cousin', g: 'f', th: 'rasp'},
    j: {'2026-12-19': [1, 2, 1]},
    u: 1,
  });
  expect(S.normEnf({j: {}})).toBeNull();
});

test('une fois normalisées, les données ne bougent plus, quelle que soit la valeur abîmée', async () => {
  const {S} = await normaliser();
  let n = 0;
  for (const v of variantes()) {
    // le profil vierge fabriqué par freshStore est complété à la première lecture : on compare les passages suivants
    const une = sansHasard(() => S.normStore(structuredClone(v.donnees)));
    const deux = sansHasard(() => S.normStore(structuredClone(une)));
    const trois = sansHasard(() => S.normStore(structuredClone(deux)));
    n++;
    // Des milliers de cas : expect, que Playwright enregistre comme une étape, n'est appelé que s'il y a un écart.
    if (!isDeepStrictEqual(trois, deux))
      expect(trois, `${v.chemin} = ${JSON.stringify(v.valeur)}`).toEqual(deux);
  }
  expect(n).toBeGreaterThan(4000);
});

// Figé : le résultat de la normalisation de ~5 000 jeux abîmés. S'il change, relire la différence avant de mettre à jour.
test('les données abîmées donnent toujours les mêmes données propres', async () => {
  const {S} = await normaliser();
  const tri = (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v;
  const sorties = [];
  for (const v of variantes()) {
    const {deco, ...reste} = sansHasard(() => S.normStore(v.donnees));
    // le décor de la période, ajouté à la tablette : le reste n'a pas bougé
    if (deco !== 'auto') expect(deco, v.chemin).toBe('auto');
    sorties.push(JSON.stringify(reste, tri));
  }
  expect(sorties.length).toBeGreaterThan(4000);
  // (empreinte changée par l'ajout du catalogue d'habitudes `ha` à chaque enfant ; sans ce champ, elle valait
  // encore 88decedfdde24e10 : rien d'autre n'a bougé)
  // (puis par l'objectif d'histoires `goal` de chaque journée ; sans lui, f827d634ea609050 : de même)
  // (puis par le coefficient des malus `mco` ; sans lui, ebdcd20cb9872f0c : de même)
  // (puis par la sortie de Firebase : plus de `sync`, ni dans les données ni dans le résultat ; ancien et nouveau code
  // comparés sur les mêmes 4 369 jeux sans `sync` : aucune autre différence)
  // (puis par les limites des défis en versets, 999 → 99999 pour l'objectif et les scores ; avec 999, dc05bd60c599a581)
  // (puis par le passé acquis, version 4 : `g` d'une journée passée, `s` d'une récitation, et les jours de récitation
  // passés sans rien de noté ; ancien et nouveau code comparés sur les 4 369 jeux, sans ces champs : aucune autre
  // différence. Avant : 3dc892eb6647f442)
  expect(empreinte(sorties)).toBe('1b6e75951919a8d8');
});

test('des données qui ont encore `sync` ne perdent rien : seul ce champ disparaît', async () => {
  const {S} = await normaliser();
  const donnees = structuredClone(JEUX.enCours());
  const [k] = donnees.kids,
    ailleurs = 'GIDAILLEURS1';
  k.ba = {got: [{id: 'action01', t: 'Aider', n: 8, at: fixe}]}; // des pièces d'or
  donnees.fam.defis = {
    defisien01: defi('defisien01', 'c', [k.gid]),
    defiavec01: defi('defiavec01', 'c', [k.gid, ailleurs]),
  };
  donnees.fam.malus[ailleurs] = {mal0000009: malus('mal0000009', 2)};
  donnees.fam.enfants = {
    [ailleurs]: {p: {n: 'Cousin', g: 'm', th: 'ocean'}, j: {[jour(20)]: [1, 5, 0]}, u: 1},
  };
  donnees.fam.dirty = {['malus/' + k.gid + '/mal0000001']: 1};
  const avant = sansHasard(() => S.normStore(structuredClone(donnees)));
  const sync = {url: 'https://exemple.invalid', fam: 'CleFabriquee00000000', last: 0};
  const apres = sansHasard(() => S.normStore({...donnees, sync}));
  expect(apres).toEqual(avant);
  expect(apres).not.toHaveProperty('sync');
  expect(Object.keys(apres.fam.defis)).toEqual(['defisien01', 'defiavec01']);
  expect(Object.keys(apres.fam.malus)).toEqual([k.gid, ailleurs]);
  expect(Object.keys(apres.fam.enfants)).toEqual([ailleurs]);
});

// Défauts trouvés en écrivant la normalisation commune.
test('le catalogue de bonnes actions de départ survit à un enregistrement suivi d’un rechargement', async () => {
  const {S} = await normaliser();
  const depart = S.freshStore();
  expect(depart.kids[0].ba.list.map(a => a.id)).toEqual(['b1', 'b2', 'b3']);
  const relu = S.normStore(JSON.parse(JSON.stringify(depart)));
  expect(relu.kids[0].ba.list.map(a => a.id)).toEqual(['b1', 'b2', 'b3']);
});

test('des enfants illisibles ne font pas planter le démarrage : on repart d’un profil vierge', async () => {
  const {S} = await normaliser();
  for (const kids of [[null], [1, 'x'], [[]]]) {
    const s = S.normStore({v: 3, kids});
    expect(s.kids).toHaveLength(1);
    expect(s.cur).toBe(s.kids[0].id);
  }
});

test('une habitude déjà cochée garde sa clé d’origine, donc sa traduction', async () => {
  const {S} = await normaliser();
  const [k] = structuredClone(JEUX.enCours()).kids;
  const ligne = {id: 'habit1', t: 'Faire mon lit', k: 'lit', at: fixe, h: 'ha1', jr: AUJOURDHUI};
  k.ba = {list: [], req: [{...ligne, c: 1, note: ''}], got: [{...ligne, n: 1}], conv: [], creq: []};
  const {ba} = S.normStore({v: 3, kids: [k]}).kids[0];
  expect([ba.req[0].k, ba.got[0].k]).toEqual(['lit', 'lit']);
});
