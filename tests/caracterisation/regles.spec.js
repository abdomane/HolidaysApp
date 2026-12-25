// Règles métier écrites noir sur blanc, avec des valeurs calculées à la main.
import {expect, test} from '@playwright/test';
import {AUJOURDHUI, defi, enfant, famille, grandeFamille, jour, journee, malus} from '../fixtures/jeux.js';
import {mesurer, ouvrirRegles} from '../support/regles.js';

test.beforeEach(({page}) => ouvrirRegles(page));

const etoiles = async (page, jeu) => (await mesurer(page, jeu)).enfants[0].etoiles;
const TOUT = {c: 1, u: 1}; // coefficient des malus : en entier
const uneJournee = plus => enfant('k1', 'Enfant', {jours: {[jour(19)]: journee()}, ...plus});

test('une journée complète vaut 5 missions + 2', async ({page}) => {
  expect((await etoiles(page, famille([uneJournee()]))).earned).toBe(7);
});

test('une récitation ancienne et un bonus s’ajoutent (+10, +bonus, +prix)', async ({page}) => {
  const k = uneJournee({
    old: [{d: jour(20), at: 1, n: 112, a: 1, b: 4}],
    bonus: 3,
    prix: [{id: 'prix000001', t: 'Prix', v: 4, at: 1}],
  });
  expect((await etoiles(page, famille([k]))).earned).toBe(7 + 10 + 3 + 4);
});

// Récitation : 10 étoiles le premier jour, puis 2 par jour suivant, sans l'étoile de mission « mémorisation ».
const recitation = fin =>
  enfant('k1', 'Enfant', {reglages: fin ? {end: fin} : {}, rec: {d: AUJOURDHUI, at: 1, n: 59, a: 1, b: 24}});
test('une récitation sur 2 jours vaut 12 : 10, puis 2', async ({page}) => {
  expect((await etoiles(page, famille([recitation()]))).earned).toBe(12);
});
test('une récitation sur 1 jour vaut 10, sans étoile de mission', async ({page}) => {
  // le plan se termine un samedi : un seul jour de récitation
  expect((await etoiles(page, famille([recitation('2027-01-02')]))).earned).toBe(10);
});

// Une mission faite hors de la liste du jour ne rapporte plus d'étoile : des pièces d'or (voir pieces.spec.js).
test('une mission faite hors de la liste du jour ne rapporte aucune étoile', async ({page}) => {
  const k = enfant('k1', 'Enfant', {jours: {[jour(19)]: {e: {p: 2}, tk: ['h', 'j']}}});
  expect((await etoiles(page, famille([k]))).earned).toBe(0);
});

test('malus racheté : moitié arrondie vers le bas ; récompenses obtenues et réservées retirées', async ({
  page,
}) => {
  const k = uneJournee({
    rw: {list: [], req: [{id: 'q1', t: 'A', c: 2}], got: [{id: 'q0', t: 'B', c: 1}]},
  });
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 5, 1)}}};
  expect(await etoiles(page, famille([k], {fam, mco: TOUT}))).toEqual({
    earned: 7,
    spent: 1,
    held: 2,
    mal: 2,
    avail: 2,
    dette: 0,
  });
});

test('l’excédent de malus devient une dette : disponibles à 0, dette de 43 étoiles', async ({page}) => {
  const k = uneJournee();
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 50)}}};
  expect(await etoiles(page, famille([k], {fam, mco: TOUT}))).toEqual({
    earned: 7,
    spent: 0,
    held: 0,
    mal: 50,
    avail: 0,
    dette: 43,
  });
});

test('la dette se rembourse avec les étoiles gagnées ensuite, puis disparaît', async ({page}) => {
  const fam = k => ({malus: {[k.gid]: {mal0000001: malus('mal0000001', 50)}}});
  const un = uneJournee({bonus: 10}); // 17 gagnées, dette de 33
  expect(await etoiles(page, famille([un], {fam: fam(un), mco: TOUT}))).toMatchObject({
    earned: 17,
    avail: 0,
    dette: 33,
  });
  const deux = uneJournee({bonus: 50}); // 57 gagnées : 7 disponibles
  expect(await etoiles(page, famille([deux], {fam: fam(deux), mco: TOUT}))).toMatchObject({
    earned: 57,
    avail: 7,
    dette: 0,
  });
});

test('la dette tient compte des récompenses déjà obtenues', async ({page}) => {
  const k = uneJournee({rw: {list: [], req: [{id: 'q1', t: 'A', c: 2}], got: [{id: 'q0', t: 'B', c: 1}]}});
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 5)}}};
  // 7 gagnées - 1 obtenue - 2 réservées = 4 ; malus de 5 : 0 disponible, dette de 1
  expect(await etoiles(page, famille([k], {fam, mco: TOUT}))).toEqual({
    earned: 7,
    spent: 1,
    held: 2,
    mal: 5,
    avail: 0,
    dette: 1,
  });
});

test('sans réglage du parent, le coefficient vaut 0 : aucun malus retiré, aucune dette', async ({page}) => {
  const k = uneJournee();
  const fam = {malus: {[k.gid]: {mal0000001: malus('mal0000001', 50)}}};
  expect(await etoiles(page, famille([k], {fam}))).toMatchObject({earned: 7, mal: 0, avail: 7, dette: 0});
});

test('il y a 13 badges au plus', async ({page}) => {
  const r = await mesurer(page, famille([uneJournee()]));
  expect(r.enfants[0].badges).toHaveLength(13);
});

test('classement : les jours après aujourd’hui ne comptent pas', async ({page}) => {
  const k = enfant('k1', 'Enfant', {jours: {[jour(19)]: journee(), [jour(27)]: journee()}});
  const fam = {defis: {defitest01: defi('defitest01', 'c', [k.gid])}};
  const [{classement}] = (await mesurer(page, famille([k], {fam}))).defis;
  // Du 19 au 24 : 6 jours. La journée du 27 est ignorée.
  expect(classement[0]).toMatchObject({n: 5, f: 1});
  expect(classement[0].r).toBe(1);
});

test('les prix ne sont attribués qu’une fois, aux seuls gagnants', async ({page}) => {
  const jeu = grandeFamille();
  const [g1, g2, g3] = jeu.kids.map(k => k.gid);
  jeu.fam.defis = {
    defifini001: defi('defifini001', 'c', [g1, g2], {fin: {at: 1, ok: true, w: [g2], cl: []}}),
    defifini002: defi('defifini002', 'e', [g1, g3], {fin: {at: 1, ok: true, w: [], cl: []}}),
    defirate003: defi('defirate003', 'e', [g1], {fin: {at: 1, ok: false, w: [], cl: []}}),
  };
  const prix = await page.evaluate(donnees => {
    window.__mv.charger(donnees);
    window.__mv.awardPrizes();
    window.__mv.awardPrizes();
    return window.__mv.store.kids.slice(0, 3).map(k => k.prix.map(p => p.id));
  }, jeu);
  expect(prix).toEqual([['defifini002'], ['defifini001'], ['defifini002']]);
});

test('limites : 8 enfants, 62 jours, 10 tâches, 60 versets', async ({page}) => {
  const enTrop = Array.from({length: 10}, (_, i) => enfant(`k${i}`, `Enfant ${i}`));
  const cust = Object.fromEntries(Array.from({length: 8}, (_, i) => [`cx${i}`, {t: `T${i}`}]));
  Object.assign(enTrop[0].s, {
    start: '2026-12-01',
    end: '2027-06-01',
    cust,
    tasks: ['h', 'j', 'l', 'e', 'a', ...Object.keys(cust)],
    mem: {n: 2, a: 1, b: 286},
  });
  const vu = await page.evaluate(donnees => {
    const s = window.__mv.normStore(donnees);
    const {start, end, tasks, mem} = s.kids[0].s;
    return {enfants: s.kids.length, start, end, taches: tasks.length, mem};
  }, famille(enTrop));
  expect(vu).toEqual({
    enfants: 8,
    start: '2026-12-01',
    end: '2027-01-31',
    taches: 10,
    mem: {n: 2, a: 1, b: 60},
  });
});

test('limites : défi à 8 participants, malus de 1 à 50, identifiants', async ({page}) => {
  const vu = await page.evaluate(() => {
    const mv = window.__mv;
    const gids = Array.from({length: 12}, (_, i) => `GIDTEST${String(i).padStart(5, '0')}`);
    return {
      participants: mv.normDefi({k: gids}, 'defi000001').k.length,
      malus: [0, 1, 50, 999].map(v => mv.normMal({v}, 'mal0000001').v),
      ids: ['abc', 'abcd', 'a'.repeat(40), 'a'.repeat(41), 'ab-cd'].map(mv.okId),
    };
  });
  expect(vu).toEqual({participants: 8, malus: [1, 1, 50, 50], ids: [false, true, true, false, false]});
});

test('adresse de base : Firebase en https, ou 127.0.0.1 depuis une page locale', async ({page}) => {
  const vu = await page.evaluate(() =>
    [
      'https://x.firebaseio.com',
      'https://x.europe-west1.firebasedatabase.app',
      'http://127.0.0.1:8766',
      'http://x.firebaseio.com',
      'https://firebaseio.com.example.org',
      'https://example.org',
    ].map(window.__mv.okUrl),
  );
  expect(vu).toEqual([true, true, true, false, false, false]);
});

test('classement : à pourcentage égal, les journées complètes départagent', async ({page}) => {
  // Même nombre de missions faites : groupées en une journée complète, ou éparpillées.
  const fleurie = enfant('k1', 'Zoé', {jours: {[jour(19)]: journee()}});
  const eparse = enfant('k2', 'Adam', {
    jours: {
      [jour(19)]: journee({versets: 0, anglais: false}),
      [jour(20)]: journee({versets: 0, sourates: 0, histoires: 0}),
    },
  });
  const fam = {defis: {defitest01: defi('defitest01', 'c', [eparse.gid, fleurie.gid])}};
  const [{classement}] = (await mesurer(page, famille([fleurie, eparse], {fam}))).defis;
  expect(classement.map(c => [c.g, c.n, c.f, c.r])).toEqual([
    [fleurie.gid, 5, 1, 1],
    [eparse.gid, 5, 0, 2],
  ]);
});
