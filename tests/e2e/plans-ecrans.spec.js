// Plans de vacances : création, affichage, cumul des étoiles, plan terminé en lecture seule, temps par langue.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, fermerFelicitations, lire, onglet, ouvrir} from '../support/app.js';

const unEnfant = (plus = {}) => enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}, ...plus});

test('créer un plan : il se cumule, ne se croise pas avec un autre, et l’ancien reste consultable', async ({
  page,
}) => {
  const erreurs = await ouvrir(page, famille([unEnfant()]));
  await expect(page.locator('#hstars')).toContainText('7');
  await espaceParent(page, 'plans');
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
  // l'enfant a revu son plan du jour, le plan de février reste là, prêt à être modifié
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
  await espaceParent(page, 'plans');
  await page.click('.plrow.fini [data-act="plan-show"]');
  await expect(page.locator('#c-plans .okm')).toBeVisible();
  await expect(page.locator('#c-tasks')).toBeHidden();
  await expect(page.locator('#p-start')).toBeDisabled();
});

test('quand toutes les vacances sont finies, l’enfant relit le dernier plan sans pouvoir le modifier', async ({
  page,
}) => {
  const fini = enfant('k1', 'Enfant A', {
    reglages: {start: jour(1), end: jour(10)},
    jours: {[jour(2)]: journee()},
  });
  await ouvrir(page, famille([fini]));
  await expect(page.locator('#hstars')).toContainText('7');
  await expect(page.locator('#panels button:not([disabled])')).toHaveCount(0);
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
  await fermerFelicitations(page);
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
  await espaceParent(page, 'plans');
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
  await espaceParent(page, 'plans');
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

test('le parent règle la sourate d’un plan futur sans changer ce que voit l’enfant', async ({page}) => {
  const futur = enfant('k9', 'Enfant A', {
    reglages: {
      start: '2027-02-01',
      end: '2027-02-14',
      pid: 'planfutur',
      t: 'Février',
      mem: {n: 59, a: 1, b: 24},
    },
  });
  const k = unEnfant();
  k.pl = [{s: futur.s, d: futur.d, rec: null, old: []}];
  await ouvrir(page, famille([k]));
  await espaceParent(page, 'plans');
  await page.click('.plrow.venir [data-act="plan-show"]');
  await expect(page.locator('#c-plans h3')).toContainText('Février');
  await page.selectOption('#m-s', '108');
  await page.click('[data-act="mem-ok"]');
  // l'enfant retrouve son plan du jour, la sourate du plan de février est déjà changée
  await onglet(page, 'aujourdhui');
  await expect(async () => {
    const e = (await lire(page)).kids[0];
    expect(e.s.pid).not.toBe('planfutur');
    expect(e.s.mem.n).toBe(59);
    expect(e.pl[0].s.mem.n).toBe(108);
  }).toPass();
  await expect(page.locator('#hstars')).toContainText('7');
});
