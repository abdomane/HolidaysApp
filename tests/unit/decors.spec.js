// Les décors réglés en ligne : ce que la tablette accepte, garde et demande.
import {expect, test} from '@playwright/test';
import {fusionner} from '../../src/core/decors.js';
import {periodeDuJour} from '../../src/core/periodes.js';
import {DESSINS_DECOR} from '../../src/data/dessins-decor.js';
import {PERIODES} from '../../src/data/periodes.js';
import {decorsEnLigne} from '../../src/sync/supabase/decors.js';
import {decorsOuverts} from '../../src/sync/supabase/projets.js';
import {AID, PHOTO, decor} from '../fixtures/decors.js';

test('un décor en ligne s’ajoute, ou remplace celui de l’application', () => {
  const p = fusionner(PERIODES, [AID, decor({id: 'ramadan', debut: '2027-02-09', fin: '2027-03-10'})]);
  expect(Object.keys(p)).toEqual(['aid', 'ramadan', 'hiver', 'ete']);
  expect(p.aid.photo).toBe(PHOTO);
  expect(periodeDuJour(p, 'auto', '2027-02-08')).toBe('');
  expect(periodeDuJour(p, 'auto', '2027-03-10')).toBe('ramadan');
  expect(p.ramadan.coloriage).toBe(PERIODES.ramadan.coloriage); // ce que la page ne règle pas est gardé
});

test('« chaque année » ne garde que le jour et le mois, et un décor désactivé disparaît', () => {
  const p = fusionner(PERIODES, [
    decor({id: 'rentree', debut: '2027-09-01', fin: '2027-09-10', chaque_annee: true}),
    decor({id: 'hiver', actif: false}),
  ]);
  expect(periodeDuJour(p, 'auto', '2030-09-05')).toBe('rentree');
  expect(periodeDuJour(p, 'auto', '2026-12-24')).toBe('');
});

test('une ligne abîmée ou piégée est ignorée, le décor de l’application reste', () => {
  const pieges = [
    {couleur_haut: 'red;background:url(//x)'},
    {dessins: ['star', '"><script>', 'gift']},
    {dessins: ['star']},
    {phrase_ar: '  '},
    {fin: '2026-12-01'},
    {debut: 'demain'},
  ];
  for (const piege of pieges)
    expect(fusionner(PERIODES, [decor({id: 'ramadan', ...piege})]).ramadan, JSON.stringify(piege)).toBe(
      PERIODES.ramadan,
    );
  expect(fusionner(PERIODES, [decor({photo: 'https://exemple.test/x.png'})]).aid.photo).toBe('');
  for (const rien of [null, {}, 'x', [null, 3, {id: '<b>'}]])
    expect(fusionner(PERIODES, rien)).toEqual(PERIODES);
});

test('chaque dessin proposé à l’administrateur existe', async () => {
  const {readFile} = await import('node:fs/promises');
  const source = await readFile('src/ui/components/illustrations.js', 'utf8');
  for (const [nom] of DESSINS_DECOR)
    expect(source, nom).toMatch(new RegExp(`(^  '?${nom}'?: |'${nom}',$)`, 'm'));
});

const coffre = () => {
  const m = new Map();
  return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)};
};
const PROJET = {url: 'https://projet.test', cle: 'cle'};

test('la tablette ne demande que ce qui a changé, et garde les derniers décors sans réseau', async () => {
  const boite = coffre(),
    recues = [];
  let h = 1000,
    reponse = {empreinte: 'e1', decors: [AID]};
  const outils = {
    coffre: () => boite,
    maintenant: () => h,
    demander: async (url, o) => {
      recues.push({url, corps: o.body, session: o.headers.Authorization});
      if (!reponse) throw new Error('hors ligne');
      return new Response(JSON.stringify(reponse));
    },
  };
  const d = decorsEnLigne(PROJET, outils);
  expect(await d.actualiser()).toBe(true);
  expect(await d.actualiser()).toBe(false); // moins d'une heure après : aucune demande
  expect(recues).toEqual([
    {url: 'https://projet.test/rest/v1/rpc/decors_publies', corps: '{"p_connu":""}', session: undefined},
  ]);
  h += 3600_000;
  reponse = {empreinte: 'e1'};
  expect(await d.actualiser()).toBe(false);
  expect(recues[1].corps).toBe('{"p_connu":"e1"}');
  h += 3600_000;
  reponse = null;
  expect(await d.actualiser()).toBe(false);
  expect(decorsEnLigne(PROJET, outils).lignes()).toEqual([AID]); // après un redémarrage
  expect(decorsEnLigne({...PROJET, url: 'https://autre.test'}, outils).lignes()).toEqual([]);
});

test('rien n’est demandé en local, ni par une version servie à la mauvaise adresse', () => {
  expect(decorsOuverts('127.0.0.1', 'production')).toBe(false);
  expect(decorsOuverts('abdomane.github.io', 'test')).toBe(false);
  expect(decorsOuverts('abdomane.github.io', 'production')).toBe(true);
  expect(decorsOuverts('dev.exemple.pages.dev', 'test')).toBe(true);
});
