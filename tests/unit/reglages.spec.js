// Les listes modifiables sur la tablette et sur le téléphone : la comparaison à trois (conception, § 4 et § 10).
import {expect, test} from '@playwright/test';
import {enfant} from '../fixtures/jeux.js';

const charger = () => import('../../src/core/reglages.js');
const rw = (id, t, c, plus) => ({id, k: '', t, c, ...plus});

/* Une tablette et une fausse base qui applique les mêmes règles que la vraie : versions et lignes gardées. */
async function monter(liste = [rw('r1', 'Parc', 10), rw('r2', 'Glace', 6)]) {
  const {fusionner, accepter} = await charger();
  /* sans ses réglages de plan : ces tests portent sur les listes, les plans ont leurs propres tests */
  const k = enfant('k1', 'Enfant A', {
    rw: {list: liste, req: [], got: []},
    ba: {list: [], req: [], got: [], conv: [], creq: []},
    ha: {list: []},
  });
  delete k.s;
  const t = {
    k,
    vus: {},
    lignes: [],
  };
  t.noms = () => t.k.rw.list.map(x => `${x.t} ${x.c}`);
  t.enLigne = () => t.lignes.filter(l => l.actif).map(l => `${l.contenu.t} ${l.contenu.c}`);
  t.parent = (local_id, contenu, actif = true) => {
    const l = t.lignes.find(y => y.local_id === local_id && y.genre === 'recompense');
    if (l) Object.assign(l, {contenu: contenu || l.contenu, actif, version: l.version + 1});
    else t.lignes.push({genre: 'recompense', local_id, contenu, actif, version: 1});
  };
  /* un passage : comparer, puis envoyer. recu : la base a enregistré ; confirme : la réponse est arrivée. */
  t.passer = ({recu = true, confirme = true} = {}) => {
    const r = fusionner(t.k, t.vus, structuredClone(t.lignes));
    if (recu)
      for (const e of r.envois) {
        const l = t.lignes.find(y => y.local_id === e.id && y.genre === e.genre);
        expect(l?.version ?? 0).toBe(e.version);
        if (l) Object.assign(l, {contenu: e.contenu, actif: e.actif, version: l.version + 1});
        else t.lignes.push({genre: e.genre, local_id: e.id, contenu: e.contenu, actif: e.actif, version: 1});
        if (confirme) accepter(t.vus, e);
      }
    t.vus = JSON.parse(JSON.stringify(t.vus)); // comme dans le stockage
    return r;
  };
  return t;
}
const calme = {change: false, envois: [], conflits: [], pleins: []};

test('premier passage : la tablette envoie ses listes, puis plus rien', async () => {
  const t = await monter();
  expect(t.passer().envois).toHaveLength(2);
  expect(t.enLigne()).toEqual(['Parc 10', 'Glace 6']);
  expect(t.passer()).toEqual(calme);
});

test('un changement d’un seul côté passe à l’autre', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list[0].c = 12;
  t.passer();
  expect(t.enLigne()).toEqual(['Parc 12', 'Glace 6']);
  t.parent('r2', {t: 'Pizza', a: 'بيتزا', c: 15, ic: 'cake', o: 1});
  expect(t.passer()).toMatchObject({change: true, envois: [], conflits: []});
  expect(t.k.rw.list[1]).toEqual({id: 'r2', k: '', t: 'Pizza', a: 'بيتزا', c: 15, ic: 'cake'});
  expect(t.passer()).toEqual(calme);
});

test('le même élément modifié des deux côtés : la version en ligne gagne, et la tablette le dit', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list[0].c = 10 + 5;
  t.parent('r1', {t: 'Parc', c: 12, o: 0});
  const r = t.passer();
  expect(r.conflits).toEqual([
    {genre: 'recompense', id: 'r1', ici: {t: 'Parc', c: 15}, enLigne: {t: 'Parc', c: 12}},
  ]);
  expect(t.noms()).toEqual(['Parc 12', 'Glace 6']);
  expect(t.passer()).toEqual(calme);
});

test('la même modification des deux côtés ne dérange personne', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list[0].c = 12;
  t.parent('r1', {t: 'Parc', c: 12, o: 0});
  expect(t.passer()).toEqual(calme);
});

test('un ajout de chaque côté : les deux sont gardés', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list.push(rw('r3', 'Film', 20));
  t.parent('p1', {t: 'Vélo', c: 9, o: 2});
  t.passer();
  expect(t.noms().sort()).toEqual(['Film 20', 'Glace 6', 'Parc 10', 'Vélo 9']);
  expect(t.enLigne().sort()).toEqual(t.noms().sort());
});

test('supprimé d’un seul côté : supprimé partout', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list.shift();
  t.passer();
  expect(t.enLigne()).toEqual(['Glace 6']);
  t.parent('r2', null, false);
  t.passer();
  expect(t.noms()).toEqual([]);
  expect(t.passer()).toEqual(calme);
});

test('supprimé d’un côté, modifié de l’autre : la version en ligne gagne, avec un message', async () => {
  const t = await monter();
  t.passer();
  t.k.rw.list.shift();
  t.parent('r1', {t: 'Parc', c: 12, o: 0});
  t.k.rw.list[0].c = 7;
  t.parent('r2', null, false);
  const {conflits} = t.passer();
  expect(conflits.map(c => [c.id, c.ici?.c ?? null, c.enLigne?.c ?? null])).toEqual([
    ['r2', 7, null],
    ['r1', null, 12],
  ]);
  expect(t.noms()).toEqual(['Parc 12']);
});

test('sauvegarde restaurée : un élément supprimé ne revient pas', async () => {
  const t = await monter();
  t.passer();
  const sauvegarde = structuredClone(t.k.rw.list);
  t.k.rw.list.shift();
  t.k.rw.list[0].c = 8;
  t.passer();
  t.k.rw.list = sauvegarde;
  t.vus = {}; // la restauration oublie ce qui avait été vu
  expect(t.passer()).toMatchObject({envois: [], conflits: []});
  expect(t.noms()).toEqual(['Glace 8']);
});

test('réponse perdue : rien n’est envoyé deux fois, et une nouvelle modification n’est pas un conflit', async () => {
  const t = await monter();
  t.passer({confirme: false});
  expect(t.passer()).toEqual(calme);
  t.k.rw.list[0].c = 11;
  t.passer({confirme: false});
  t.k.rw.list[0].c = 12;
  expect(t.passer()).toMatchObject({conflits: [], change: false});
  expect(t.enLigne()).toEqual(['Parc 12', 'Glace 6']);
  t.k.rw.list.shift();
  t.passer({recu: false});
  t.passer();
  expect(t.enLigne()).toEqual(['Glace 6']);
});

test('ajouté puis supprimé sans connexion : rien ne part', async () => {
  const t = await monter();
  t.passer({recu: false});
  t.k.rw.list = [];
  expect(t.passer()).toEqual(calme);
  expect(t.vus.recompense).toEqual({});
});

test('liste pleine : l’élément reste sur la tablette, et part quand une place se libère', async () => {
  const t = await monter(Array.from({length: 30}, (_, i) => rw(`r${i}`, `N${i}`, 5)));
  t.passer();
  t.k.rw.list.push(rw('trop', 'En trop', 5));
  expect(t.passer()).toMatchObject({envois: [], pleins: [{genre: 'recompense', id: 'trop'}]});
  expect(t.k.rw.list).toHaveLength(31);
  t.parent('r3', null, false);
  t.passer();
  expect(t.passer()).toEqual(calme);
  expect(t.enLigne()).toContain('En trop 5');
});

test('la clé d’origine, recalculée à chaque lecture, ne compte pas comme une modification', async () => {
  const t = await monter([rw('r1', 'Une sortie au parc', 20, {k: 'parc'})]);
  t.passer();
  expect(t.lignes[0].contenu).toEqual({t: 'Une sortie au parc', c: 20, k: 'parc', o: 0});
  t.k.rw.list[0].k = '';
  expect(t.passer()).toEqual(calme);
});

test('les trois listes ne se mélangent pas, même avec les mêmes identifiants', async () => {
  const t = await monter([rw('x1', 'Parc', 10)]);
  t.k.ha.list = [{id: 'x1', k: 'lit', t: 'Faire mon lit', c: 1, i: '🛏️'}];
  t.k.ba.list = [{id: 'x1', k: '', t: 'Aider', c: 2}];
  t.passer();
  expect(t.lignes.map(l => [l.genre, l.contenu.t, l.contenu.i])).toEqual([
    ['recompense', 'Parc', undefined],
    ['habitude', 'Faire mon lit', '🛏️'],
    ['bonne_action', 'Aider', undefined],
  ]);
  expect(t.passer()).toEqual(calme);
});
