// Les actions qui demandent confirmation : on peut annuler, et la confirmation fait bien l'action.
import {expect, test} from '@playwright/test';
import {defi, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, fermerFelicitations, lire, ouvrir} from '../support/app.js';

const unEnfant = plus => enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}, ...plus});
const planVide = pid => {
  const a = enfant('kx', 'Enfant A', {reglages: {start: jour(1), end: jour(10), pid}});
  return {s: a.s, d: {}, rec: null, old: []};
};

test('retirer un plan vide : annuler le garde, confirmer le retire', async ({page}) => {
  const k = unEnfant();
  k.pl = [planVide('plananc1')];
  const erreurs = await ouvrir(page, famille([k]));
  await espaceParent(page, 'plans');
  await page.click('.plrow.fini [data-act="plan-del"]');
  await expect(page.locator('#sheet')).toBeVisible();
  await page.click('#shc [data-act="close"]');
  await expect(page.locator('.plrow')).toHaveCount(2);
  await page.click('.plrow.fini [data-act="plan-del"]');
  await page.click('#shc [data-act="plan-del-ok"]');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('.plrow')).toHaveCount(1);
  await expect.poll(async () => (await lire(page)).kids[0].pl).toHaveLength(0);
  expect(erreurs).toEqual([]);
});

test('clôturer puis supprimer un défi', async ({page}) => {
  const k = unEnfant();
  const fam = {defis: {defitest01: defi('defitest01', 'c', [k.gid])}};
  const erreurs = await ouvrir(page, famille([k], {fam}));
  await espaceParent(page, 'defis');
  await page.click('[data-act="df-close"]');
  await page.click('#shc [data-act="close"]');
  expect((await lire(page)).fam.defis.defitest01.fin).toBeNull();
  await page.click('[data-act="df-close"]');
  await page.click('#shc [data-act="df-close-ok"]');
  // la clôture s'annonce dans une fenêtre de félicitations, qu'on referme
  await fermerFelicitations(page);
  await expect.poll(async () => (await lire(page)).fam.defis.defitest01.fin).not.toBeNull();
  await page.click('[data-act="df-del"]');
  await page.click('#shc [data-act="df-del-ok"]');
  await expect.poll(async () => (await lire(page)).fam.defis.defitest01.x).toBe(1);
  expect(erreurs).toEqual([]);
});

test('retirer un enfant d’une autre tablette de la famille', async ({page}) => {
  const k = unEnfant();
  const ailleurs = 'GIDAILLEURS1';
  const fam = {
    enfants: {[ailleurs]: {p: {n: 'Cousin', g: 'm', th: 'ocean'}, j: {}, u: 1}},
    malus: {},
    defis: {defitest01: defi('defitest01', 'c', [k.gid, ailleurs])},
  };
  const jeu = {
    ...famille([k], {fam}),
    sync: {url: 'http://127.0.0.1:1', fam: 'abcdefghijklmnopqrstuvwx', last: 0},
  };
  const erreurs = await ouvrir(page, jeu);
  await espaceParent(page, 'enfants');
  await page.click(`[data-act="fam-kick"][data-id="${ailleurs}"]`);
  await fermer(page);
  expect(Object.keys((await lire(page)).fam.enfants)).toContain(ailleurs);
  await page.click(`[data-act="fam-kick"][data-id="${ailleurs}"]`);
  await page.click('#shc [data-act="fam-kick-ok"]');
  await expect.poll(async () => Object.keys((await lire(page)).fam.enfants)).not.toContain(ailleurs);
  await expect.poll(async () => (await lire(page)).fam.defis.defitest01.k).toEqual([k.gid]);
  expect(erreurs).toEqual([]);
});
