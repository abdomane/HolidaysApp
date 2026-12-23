// Le programme à venir, découpé pour la fiche à imprimer. Valeurs calculées à la main : aujourd'hui est le 24 décembre.
import {expect, test} from '@playwright/test';
import {plan} from '../../src/core/memorisation.js';
import {pagesDeFiche} from '../../src/core/fiche.js';
import {AUJOURDHUI, enfant, jour} from '../fixtures/jeux.js';

const pages = (k, T = AUJOURDHUI) => pagesDeFiche(k, plan(k), T);

test('une page par tranche de 7 jours, à partir d’aujourd’hui', () => {
  const p = pages(enfant('k1', 'Enfant A'));
  expect(p.map(x => x.length)).toEqual([7, 4]);
  expect([p[0][0].d, p[0][6].d, p[1][0].d, p[1][3].d]).toEqual([jour(24), jour(30), jour(31), '2027-01-03']);
});

test('un plan à venir s’imprime en entier, un plan terminé pas du tout', () => {
  const venir = enfant('k1', 'Enfant A', {reglages: {start: '2027-02-06', end: '2027-02-21'}});
  expect(pages(venir).map(x => x.length)).toEqual([7, 7, 2]);
  const fini = enfant('k1', 'Enfant A', {reglages: {start: jour(1), end: jour(10)}});
  expect(pages(fini)).toEqual([]);
});

test('chaque jour dit ce qui est demandé : rien un jour de repos', () => {
  const k = enfant('k1', 'Enfant A', {reglages: {types: {[jour(25)]: 'r'}, tasks: ['h', 'l']}});
  const [[jeudi, vendredi]] = pages(k);
  expect(jeudi).toMatchObject({rest: false, req: ['h', 'l'], done: []});
  expect(vendredi).toMatchObject({rest: true, req: []});
});

test('trois jours notés d’un coup, comme sur le papier : la suite de la fiche ne change pas', () => {
  const k = enfant('k1', 'Enfant A', {reglages: {start: AUJOURDHUI}});
  const avant = pages(k).flat();
  for (const {d, row} of avant.slice(0, 3)) k.d[d] = {h: {n: row.n}};
  const apres = pages(k).flat();
  const versets = liste => liste.slice(3).map(({d, row}) => [d, row.kind, row.from, row.to]);
  expect(versets(apres)).toEqual(versets(avant));
});
