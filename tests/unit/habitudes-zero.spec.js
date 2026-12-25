// Une habitude peut valoir 0 pièce d'or : elle se coche, se valide et reste validée, sans rien rapporter.
import {expect, test} from '@playwright/test';
import {INSTANT, enfant, famille, jour} from '../fixtures/jeux.js';

const J = jour(24);
const habitant = () => {
  const k = enfant('k1', 'Enfant A');
  k.ba = {list: [], req: [], got: [], conv: [], creq: []};
  k.ha = {
    list: [
      {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 0, i: '🛏️'},
      {id: 'ha2', k: 'dents', t: 'Me brosser les dents', c: 2, i: '🪥'},
    ],
  };
  return k;
};

test('validée, une habitude à 0 pièce reste validée et ne rapporte rien', async () => {
  const H = await import('../../src/core/habitudes.js');
  const P = await import('../../src/core/pieces.js');
  const k = habitant();
  H.cocher(k, 'ha1', J, 'rid00001', 10);
  H.cocher(k, 'ha2', J, 'rid00002', 11);
  expect(H.validerTout(k, 20)).toBe(2);
  expect([H.etat(k, 'ha1', J), H.etat(k, 'ha2', J), P.gagnees(k)]).toEqual(['validee', 'validee', 2]);
  expect(k.ba.got.map(x => [x.h, x.n])).toEqual([
    ['ha1', 0],
    ['ha2', 2],
  ]);
  // validée : elle ne se décoche plus et ne se recoche pas
  expect(H.decocher(k, 'ha1', J)).toEqual({refus: 'validee'});
  expect(H.cocher(k, 'ha1', J, 'rid00003', 21)).toEqual({refus: 'deja'});
});

test('refusée, une habitude à 0 pièce se coche à nouveau', async () => {
  const H = await import('../../src/core/habitudes.js');
  const P = await import('../../src/core/pieces.js');
  const k = habitant();
  H.cocher(k, 'ha1', J, 'rid00001', 10);
  expect(P.valider(k, 'rid00001', 0, 20)).toEqual({ok: true});
  expect([H.etat(k, 'ha1', J), k.ba.got.length]).toEqual(['', 0]);
});

test('la réponse du téléphone valide ou refuse une habitude à 0 pièce', async () => {
  const H = await import('../../src/core/habitudes.js');
  const {appliquer} = await import('../../src/core/reponses.js');
  const reponse = decision => ({type: 'habitude', decision, cible_id: 'rid00001'});
  const oui = habitant();
  H.cocher(oui, 'ha1', J, 'rid00001', 10);
  expect(appliquer(oui, reponse('accepter'), 20)).toMatchObject({
    statut: 'appliquee',
    pieces: 0,
    change: true,
  });
  expect(H.etat(oui, 'ha1', J)).toBe('validee');
  // reçue deux fois : rien ne change
  expect(appliquer(oui, reponse('accepter'), 21)).toMatchObject({statut: 'appliquee', change: false});
  const non = habitant();
  H.cocher(non, 'ha1', J, 'rid00001', 10);
  expect(appliquer(non, reponse('refuser'), 20)).toMatchObject({statut: 'appliquee', change: true});
  expect([H.etat(non, 'ha1', J), non.ba.got.length]).toEqual(['', 0]);
});

test('un jour passé noté avec la seule habitude à 0 pièce est bien enregistré', async () => {
  const H = await import('../../src/core/habitudes.js');
  const k = habitant();
  expect(H.saisirJour(k, jour(23), ['ha1'], () => 'rid00001', 10, J)).toEqual({pieces: 0});
  expect(H.etat(k, 'ha1', jour(23))).toBe('validee');
});

test('relecture, sauvegarde et copie vers le téléphone gardent 0, sans toucher aux bonnes actions', async () => {
  const {normStore} = await import('../../src/state/schema.js');
  const {copieEnfant} = await import('../../src/core/copie.js');
  const {lireCopie} = await import('../../src/sync/supabase/compte-parent.js');
  const k = habitant();
  k.ba.list = [{id: 'b1', k: '', t: 'Ranger', c: 0}];
  k.ba.req = [{id: 'habit001', t: 'Faire mon lit', k: 'lit', c: 0, note: '', at: INSTANT, h: 'ha1', jr: J}];
  k.ba.got = [{id: 'habit002', t: 'Faire mon lit', k: 'lit', n: 0, at: INSTANT, h: 'ha1', jr: jour(23)}];
  k.ha.list.push(
    {id: 'ha3', k: '', t: 'Trop', c: 25, i: '⭐'},
    {id: 'ha4', k: '', t: 'Négatif', c: -1, i: '⭐'},
  );
  const store = normStore(famille([k]));
  const lu = store.kids[0];
  expect(lu.ha.list.map(h => h.c)).toEqual([0, 2, 20, 0]);
  expect([lu.ba.req[0].c, lu.ba.got[0].n]).toEqual([0, 0]);
  // une bonne action garde son minimum d'une pièce
  expect(lu.ba.list[0].c).toBe(1);
  // une seconde lecture (sauvegarde restaurée) ne change plus rien
  expect(normStore(JSON.parse(JSON.stringify(store))).kids[0].ba).toEqual(lu.ba);
  const copie = copieEnfant(lu, store);
  const recu = lireCopie({...copie, maj_le: '2026-12-24T10:30:00+00:00'}).kid;
  expect(recu.ha.list[0].c).toBe(0);
  expect([recu.ba.req[0].c, recu.ba.got[0].n]).toEqual([0, 0]);
});
