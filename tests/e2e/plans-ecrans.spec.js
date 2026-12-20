// Plans de vacances : création, affichage, cumul des étoiles, plan terminé en lecture seule, temps par langue.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, lire, onglet, ouvrir} from '../support/app.js';

const unEnfant = (plus = {}) => enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}, ...plus});

test('créer un plan : il se cumule, ne se croise pas avec un autre, et l’ancien reste consultable', async ({
  page,
}) => {
  const erreurs = await ouvrir(page, famille([unEnfant()]));
  await expect(page.locator('#hstars')).toContainText('7');
  await espaceParent(page);
  await page.click('[data-act="plan-new"]');
  await page.fill('#pl-t', 'Février');
  await page.click('[data-act="plan-add"]');
  await expect(page.locator('.plrow')).toHaveCount(2);
  let k;
  await expect(async () => {
    k = (await lire(page)).kids[0];
    expect(k.s.t).toBe('Février');
  }).toPass();
  expect(k.s.start > '2027-01-03').toBe(true);
  expect(k.pl).toHaveLength(1);
  expect(k.pl[0].s.start).toBe(jour(19));
  // un plan qui croise le précédent est refusé
  await page.click('[data-act="plan-new"]');
  await page.fill('#pl-start', k.s.start);
  await page.fill('#pl-end', '2027-03-01');
  await page.click('[data-act="plan-add"]');
  await expect(page.locator('.toast, #toast').first()).toBeVisible();
  await fermer(page);
  expect((await lire(page)).kids[0].pl).toHaveLength(1);
  // les étoiles de l'ancien plan comptent dans le nouveau
  await onglet(page, 'aujourdhui');
  await expect(page.locator('#hstars')).toContainText('7');
  // retour sur l'ancien plan
  await espaceParent(page);
  await page.click('.plrow:not(:has(.plon)) [data-act="plan-show"]');
  await expect(async () => {
    k = (await lire(page)).kids[0];
    expect(k.s.start).toBe(jour(19));
  }).toPass();
  expect(k.pl[0].s.t).toBe('Février');
  expect(erreurs).toEqual([]);
});

test('un plan terminé se relit mais ne se modifie plus', async ({page}) => {
  const ancien = enfant('k9', 'Enfant A', {
    reglages: {start: jour(1), end: jour(10), pid: 'plananc1'},
    jours: {[jour(2)]: journee()},
  });
  const k = unEnfant();
  k.pl = [{s: ancien.s, d: ancien.d, rec: null, old: []}];
  await ouvrir(page, famille([k]));
  // 7 étoiles du plan en cours + 7 du plan terminé
  await expect(page.locator('#hstars')).toContainText('14');
  await espaceParent(page);
  await page.click('.plrow.fini [data-act="plan-show"]');
  await expect(page.locator('#c-plans .okm')).toBeVisible();
  await expect(page.locator('#c-tasks')).toBeHidden();
  await expect(page.locator('#p-start')).toBeDisabled();
  await onglet(page, 'aujourdhui');
  await expect(page.locator('#panels button:not([disabled])')).toHaveCount(0);
  await expect(async () => expect((await lire(page)).kids[0].s.pid).toBe('plananc1')).toPass();
});

test('une activité de langue garde le temps passé et compte pour les badges', async ({page}) => {
  const k = unEnfant({
    reglages: {
      cust: {cfr1: {t: 'Lecture', ic: 'star', col: 'rose', note: false, lg: 'fr', k: ''}},
      tasks: ['cfr1'],
    },
    jours: {},
  });
  await ouvrir(page, famille([k]));
  await page.click('#pan-cfr1 [data-act="x-k"]');
  await fermer(page);
  await page.click('#pan-cfr1 [data-act="x-m"][data-m="30"]');
  await expect(async () => {
    const x = (await lire(page)).kids[0].d[jour(24)].x.cfr1;
    expect([x.k, x.m]).toEqual([true, 30]);
  }).toPass();
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-badges')).toContainText('2 heures');
});

test('en arabe, les badges cumulés et les plans s’accordent correctement', async ({page}) => {
  const k = unEnfant();
  const a = enfant('k9', 'Enfant A', {reglages: {start: jour(1), end: jour(10), pid: 'plananc1'}});
  k.pl = [{s: a.s, d: a.d, rec: null, old: []}];
  const donnees = famille([k]);
  donnees.lang = 'ar';
  const erreurs = await ouvrir(page, donnees);
  await onglet(page, 'tresor');
  const badges = page.locator('#tr-badges');
  await expect(badges).toContainText('ساعتان'); // 2 heures
  await expect(badges).toContainText('20 ساعة'); // 20 heures
  await expect(badges).toContainText('20 سورة مراجَعة');
  await expect(badges).toContainText('3 سور');
  await expect(badges).not.toContainText('20 ساعات');
  await espaceParent(page);
  await expect(page.locator('#c-plans h2')).toHaveText('خطط العطلة');
  await expect(page.locator('#c-plans .plrow')).toHaveCount(2);
  await page.click('[data-act="plan-new"]');
  await expect(page.locator('#sht')).toHaveText('خطة عطلة جديدة');
  expect(erreurs).toEqual([]);
});

test('les dates et les histoires par jour se règlent dans le plan, pas dans les réglages généraux', async ({
  page,
}) => {
  const ancien = enfant('k9', 'Enfant A', {reglages: {start: jour(1), end: jour(10), pid: 'plananc1'}});
  const k = unEnfant();
  k.pl = [{s: ancien.s, d: ancien.d, rec: null, old: []}];
  await ouvrir(page, famille([k]));
  await espaceParent(page);
  await expect(page.locator('#c-set #p-start, #c-set #p-end, #c-set [data-k="goal"]')).toHaveCount(0);
  await expect(page.locator('#c-plans #p-start')).toHaveValue(jour(19));
  await expect(page.locator('#c-plans #p-end')).toHaveValue('2027-01-03');
  await page.click('#c-plans [data-act="st"][data-k="goal"][data-v="1"]');
  await expect(async () => expect((await lire(page)).kids[0].s.goal).toBe(4)).toPass();
  // un plan terminé garde ses dates et ses histoires : on ne les modifie plus
  await page.click('.plrow.fini [data-act="plan-show"]');
  await expect(page.locator('#c-plans [data-k="goal"]')).toHaveCount(0);
  await expect(page.locator('#c-plans #p-start')).toBeDisabled();
});
