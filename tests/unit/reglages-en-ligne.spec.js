// Les listes d'une tablette et la base : lire, envoyer, reprendre après une coupure, garder une copie de secours.
import {expect, test} from '@playwright/test';
import {enfant} from '../fixtures/jeux.js';
import {fauxReglages} from '../support/faux-reglages.js';

const A = 'GIDTEST000k1';
const liste = (...x) => x.map(([id, t, c]) => ({id, k: '', t, c}));

async function monter(rw = liste(['r1', 'Parc', 10], ['r2', 'Glace', 6])) {
  const {reglagesEnLigne, CLE_AVANT_REGLAGES, CLE_REGLAGES} =
    await import('../../src/sync/supabase/reglages.js');
  const {liaison} = await import('../../src/sync/supabase/liaison.js');
  const {envoi} = await import('../../src/sync/supabase/envoi.js');
  const {CLE_SESSION} = await import('../../src/sync/supabase/client.js');
  const projet = {url: 'https://essai.test', cle: 'publique'};
  const m = new Map();
  const coffre = () => ({
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: k => m.delete(k),
  });
  m.set(CLE_SESSION, JSON.stringify({url: projet.url, acces: 'a', suite: 's', fin: Date.now() + 1e7}));
  m.set(
    'mesVacances.liaison',
    JSON.stringify({url: projet.url, famille: 'f1', appareil: 'ap1', enfants: [A], le: 'x'}),
  );
  const base = fauxReglages('tablette');
  const t = {base, m, garde: true, saisie: false, changees: 0, copies: [], CLE_AVANT_REGLAGES, CLE_REGLAGES};
  const demander = async (url, o) => {
    const corps = o.body && JSON.parse(o.body);
    let r = {statut: 200, donnees: []};
    if (t.effacee && o.method !== 'GET') {
      if (url.includes('/reglages')) t.refusees++;
      r = {statut: 403, donnees: {}};
    } else if (url.includes('/reglages')) r = base.repondre(o.method, url, corps);
    else if (url.includes('/copies')) t.copies.push(corps);
    t.apres?.(url, o.method);
    if (t.coupee?.(url, o.method)) throw new Error('réseau');
    return new Response(r.donnees === null ? '' : JSON.stringify(r.donnees), {status: r.statut});
  };
  const l = liaison(projet, {coffre, demander});
  t.store = {
    kids: [enfant('k1', 'Enfant A', {rw: {list: rw, req: [], got: []}})],
    fam: {malus: {}, defis: {}},
    mty: [],
  };
  t.k = t.store.kids[0];
  t.k.ha = {list: []};
  t.k.ba = {list: [], req: [], got: [], conv: [], creq: []};
  t.r = reglagesEnLigne(l, {coffre, maintenant: () => 5});
  t.l = l;
  const e = envoi(l, () => t.store, {
    dans: () => 1,
    annuler: () => {},
    enregistrer: () => t.garde,
    reglages: t.r,
    saisieEnCours: () => t.saisie,
  });
  e.surListes(() => t.changees++);
  t.passer = e.maintenant;
  t.noms = () => t.k.rw.list.map(x => `${x.t} ${x.c}`);
  /* les lignes des listes : les plans, envoyés au même passage, ont leurs propres tests */
  t.listes = () => base.lignes.filter(x => x.genre !== 'plan');
  t.enLigne = () =>
    t
      .listes()
      .filter(x => x.actif)
      .map(x => `${x.contenu.t} ${x.contenu.c}`);
  t.parent = (methode, id, contenu, plus = {}) => {
    const v = base.lignes.find(x => x.local_id === id)?.version;
    base.auteur = 'parent';
    const r = base.repondre(
      methode,
      `/x?enfant_gid=eq.${A}&genre=eq.recompense&local_id=eq.${id}&version=eq.${v}`,
      {...(methode === 'POST' && {enfant_gid: A, genre: 'recompense', local_id: id}), contenu, ...plus},
    );
    base.auteur = 'tablette';
    return r;
  };
  return t;
}

test('les listes partent, puis un changement du parent arrive et la copie le contient', async () => {
  const t = await monter();
  await t.passer();
  expect(t.enLigne()).toEqual(['Parc 10', 'Glace 6']);
  expect(t.base.lignes[0]).toMatchObject({
    famille_id: 'f1',
    enfant_gid: A,
    genre: 'recompense',
    local_id: 'r1',
  });
  expect(t.copies[0].contenu.reglages).toBe(true);
  expect(t.changees).toBe(0);
  t.parent('PATCH', 'r1', {t: 'Parc', c: 12, o: 0}, {actif: true});
  t.parent('POST', 'p1', {t: 'Vélo', c: 9, o: 2});
  await t.passer();
  expect(t.noms()).toEqual(['Parc 12', 'Glace 6', 'Vélo 9']);
  expect(t.changees).toBe(1);
  expect(t.copies.at(-1).contenu.enfant.rw.list).toHaveLength(3);
  const ecrits = t.base.ecrits.length;
  await t.passer();
  expect(t.base.ecrits).toHaveLength(ecrits);
});

test('la copie de secours garde les listes d’avant la première réception, une seule fois', async () => {
  const t = await monter();
  await t.passer();
  expect(t.m.has(t.CLE_AVANT_REGLAGES)).toBe(false);
  for (const c of [12, 13]) {
    t.parent('PATCH', 'r1', {t: 'Parc', c, o: 0}, {actif: true});
    await t.passer();
  }
  const secours = JSON.parse(t.m.get(t.CLE_AVANT_REGLAGES));
  expect(secours[A].rw[0].c).toBe(10);
});

test('sans connexion, puis reconnectée : tout part, rien n’est perdu', async () => {
  const t = await monter();
  await t.passer();
  t.coupee = () => true;
  t.k.rw.list[0].c = 11;
  t.k.rw.list.push(...liste(['r3', 'Film', 20]));
  const avant = structuredClone(t.k);
  await t.passer();
  expect(t.k).toEqual(avant);
  t.coupee = null;
  await t.passer();
  expect(t.enLigne()).toEqual(['Parc 11', 'Glace 6', 'Film 20']);
});

test('une réponse perdue en route n’est ni un doublon ni un conflit', async () => {
  const t = await monter();
  t.coupee = (url, methode) => url.includes('/reglages') && methode !== 'GET';
  await t.passer();
  t.k.rw.list[0].c = 11;
  t.coupee = null;
  await t.passer();
  expect(t.enLigne()).toEqual(['Parc 11', 'Glace 6']);
  expect(t.r.conflits(A)).toEqual([]);
});

test('le parent modifie pendant l’envoi : sa version est gardée au passage suivant, avec un message', async () => {
  const t = await monter();
  await t.passer();
  t.k.rw.list[0].c = 15;
  t.apres = (url, methode) => {
    if (methode !== 'GET' || !url.includes('/reglages')) return;
    t.apres = null;
    t.parent('PATCH', 'r1', {t: 'Parc', c: 12, o: 0}, {actif: true});
  };
  await t.passer();
  await t.passer();
  expect(t.noms()[0]).toBe('Parc 12');
  expect(t.r.conflits(A)).toMatchObject([{id: 'r1', ici: {c: 15}, enLigne: {c: 12}, at: 5}]);
  t.r.compris(A);
  expect(t.r.conflits(A)).toEqual([]);
});

test('une création refusée n’empêche pas les autres', async () => {
  const t = await monter();
  t.base.lignes.push(
    ...Array.from({length: 29}, (_, i) => ({
      enfant_gid: A,
      genre: 'recompense',
      local_id: `x${i}`,
      contenu: {t: `X${i}`, c: 1},
      actif: true,
      version: 1,
    })),
  );
  await t.passer();
  expect(t.enLigne()).toContain('Parc 10');
  expect(t.enLigne()).toHaveLength(30);
  expect(t.r.pleins(A)).toEqual([{genre: 'recompense', id: 'r2', gid: A}]);
  expect(t.noms()).toContain('Glace 6');
});

test('pendant une saisie, ou si la tablette ne peut rien enregistrer, rien n’est retenu', async () => {
  const t = await monter();
  await t.passer();
  t.parent('PATCH', 'r1', {t: 'Parc', c: 12, o: 0}, {actif: true});
  t.saisie = true;
  await t.passer();
  expect(t.noms()[0]).toBe('Parc 10');
  t.saisie = false;
  t.garde = false;
  const vus = t.m.get(t.CLE_REGLAGES);
  await t.passer();
  expect(t.m.get(t.CLE_REGLAGES)).toBe(vus);
});

test('base sans la table, ou en panne : la copie part quand même', async () => {
  const t = await monter();
  for (const panne of [404, 500]) {
    t.base.panne = panne;
    t.k.bonus = panne;
    await t.passer();
  }
  expect(t.copies).toHaveLength(2);
  expect(t.noms()).toEqual(['Parc 10', 'Glace 6']);
});

test('délier la tablette oublie ce qu’elle avait vu en ligne', async () => {
  const t = await monter();
  await t.passer();
  expect(t.m.has(t.CLE_REGLAGES)).toBe(true);
  await t.l.delier();
  expect(t.m.has(t.CLE_REGLAGES)).toBe(false);
});

test('enfant effacé en ligne : la tablette garde ses listes, et ne les renvoie pas à chaque passage', async () => {
  const t = await monter();
  await t.passer();
  const avant = t.noms();
  t.base.lignes.length = 0;
  t.effacee = true;
  t.k.bonus = 1; // la copie a changé : elle part, et elle est refusée
  await t.passer();
  expect(t.noms()).toEqual(avant);
  t.refusees = 0;
  await t.passer();
  await t.passer();
  expect(t.refusees).toBe(0);
  expect(t.noms()).toEqual(avant);
  expect(t.changees).toBe(0);
});

test('les malus : une liste pour la famille, dont la valeur garde son nom sur la tablette', async () => {
  const t = await monter([]);
  t.store.mty = [{id: 'm1', k: 'priere', t: 'Prière oubliée', v: 2}];
  await t.passer();
  const [l] = t.listes();
  expect(l).toMatchObject({
    enfant_gid: 'FAMILLE',
    genre: 'motif',
    local_id: 'm1',
    contenu: {c: 2, k: 'priere'},
  });
  Object.assign(l, {version: 2, contenu: {...l.contenu, c: 4}});
  await t.passer();
  expect(t.store.mty).toEqual([{id: 'm1', k: 'priere', t: 'Prière oubliée', v: 4}]);
  expect(t.changees).toBe(1);
  await t.passer();
  expect(t.changees).toBe(1);
  expect(t.listes()).toHaveLength(1);
});

test('les malus d’une seconde tablette rejoignent la liste, sans doubler ceux de départ', async () => {
  const t = await monter([]);
  const ligne = (local_id, contenu) => ({
    enfant_gid: 'FAMILLE',
    genre: 'motif',
    local_id,
    contenu,
    actif: true,
    version: 1,
  });
  t.base.lignes.push(ligne('m1', {t: 'Prière oubliée', k: 'priere', c: 5, o: 0}));
  t.store.mty = [
    {id: 'm1', k: 'priere', t: 'Prière oubliée', v: 2},
    {id: 'mabc', k: '', t: 'Retard', v: 3},
  ];
  await t.passer();
  expect(t.store.mty.map(m => `${m.t} ${m.v}`)).toEqual(['Prière oubliée 5', 'Retard 3']);
  expect(t.listes().map(l => l.local_id)).toEqual(['m1', 'mabc']);
});

test('malus reçus mais non enregistrés sur la tablette : tout est repris au passage suivant', async () => {
  const t = await monter([]);
  t.store.mty = [{id: 'm1', k: '', t: 'Retard', v: 3}];
  await t.passer();
  Object.assign(t.listes()[0], {version: 2, contenu: {t: 'Retard', c: 6, o: 0}});
  t.garde = false;
  await t.passer();
  t.store.mty = [{id: 'm1', k: '', t: 'Retard', v: 3}]; // la tablette a redémarré
  t.garde = true;
  await t.passer();
  expect(t.store.mty[0].v).toBe(6);
});

/* Le coefficient des malus : une ligne pour la famille, rangée avec les motifs. u : quand il a été réglé ici. */
const lignesCoef = t => t.base.lignes.filter(l => l.genre === 'coef');
const coefEnLigne = (c, version = 1) => ({
  enfant_gid: 'FAMILLE',
  genre: 'coef',
  local_id: 'coef',
  contenu: {c},
  actif: true,
  version,
  modifie_le: '2026-12-24T11:00:00.000Z',
});

test('le coefficient réglé sur la tablette part en ligne ; celui du téléphone arrive ensuite', async () => {
  const t = await monter();
  t.store.mco = {c: 0.5, u: 100};
  await t.passer();
  expect(lignesCoef(t)).toMatchObject([
    {enfant_gid: 'FAMILLE', local_id: 'coef', contenu: {c: 0.5}, version: 1},
  ]);
  expect(t.changees).toBe(0);
  Object.assign(lignesCoef(t)[0], coefEnLigne(1, 2));
  await t.passer();
  expect(t.store.mco.c).toBe(1);
  expect(t.store.mco.u).toBeGreaterThan(100);
  expect(t.changees).toBe(1);
  expect(t.copies.at(-1).contenu.coefMalus).toBe(1);
  expect(t.r.conflits('FAMILLE')).toEqual([]);
  const ecrits = t.base.ecrits.length;
  await t.passer();
  expect(t.base.ecrits).toHaveLength(ecrits);
});

test('un coefficient jamais réglé ici ne part pas : celui de la famille arrive', async () => {
  const t = await monter();
  t.store.mco = {c: 0, u: 0};
  await t.passer();
  expect(lignesCoef(t)).toEqual([]);
  t.base.lignes.push(coefEnLigne(0.5));
  await t.passer();
  expect(t.store.mco.c).toBe(0.5);
  /* rejoindre une autre famille remet le coefficient à « jamais réglé » : rien n'est écrasé en ligne */
  t.store.mco = {c: 0, u: 0};
  await t.passer();
  expect(t.store.mco.c).toBe(0.5);
  expect(lignesCoef(t)[0].contenu).toEqual({c: 0.5});
});

test('coefficient changé des deux côtés : la version en ligne gagne, avec un message', async () => {
  const t = await monter();
  t.store.mco = {c: 0.5, u: 100};
  await t.passer();
  Object.assign(lignesCoef(t)[0], coefEnLigne(0, 2));
  t.store.mco = {c: 1, u: 200};
  await t.passer();
  expect(t.store.mco.c).toBe(0);
  expect(t.r.conflits('FAMILLE')).toMatchObject([{genre: 'coef', ici: {c: 1}, enLigne: {c: 0}}]);
});
