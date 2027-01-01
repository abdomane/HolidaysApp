// Finitions des plans : renommer un plan (français et arabe), créer le même plan pour plusieurs enfants.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const unEnfant = (id = 'k1', nom = 'Enfant A', plus = {}) =>
  enfant(id, nom, {jours: {[jour(19)]: journee()}, ...plus});
const ancien = (pid, start, end) => {
  const a = enfant('kx', 'Enfant A', {reglages: {start, end, pid}});
  return {s: a.s, d: {}, rec: null, old: []};
};

for (const lang of ['fr', 'ar'])
  test(`renommer un plan : une version française et une version arabe (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...famille([unEnfant()]), lang});
    await espaceParent(page, 'plans');
    await page.click('.plrow [data-act="plan-ren"]');
    await page.fill('#pl-ren-t', 'Hiver');
    await page.fill('#pl-ren-a', 'الشتاء');
    await page.click('[data-act="plan-ren-ok"]');
    await expect(page.locator('.plrow b')).toHaveText(lang === 'fr' ? 'Hiver' : 'الشتاء');
    await expect.poll(async () => (await lire(page)).kids[0].s).toMatchObject({t: 'Hiver', ta: 'الشتاء'});
    expect(erreurs).toEqual([]);
  });

test('renommer un autre plan, même terminé, sans le rouvrir', async ({page}) => {
  const k = unEnfant();
  k.pl = [ancien('plananc1', jour(1), jour(10))];
  await ouvrir(page, famille([k]));
  await espaceParent(page, 'plans');
  await page.click('.plrow.fini [data-act="plan-ren"]');
  await page.fill('#pl-ren-t', 'Automne');
  await page.click('[data-act="plan-ren-ok"]');
  await expect(page.locator('.plrow.fini b')).toHaveText('Automne');
  await expect.poll(async () => (await lire(page)).kids[0].pl[0].s.t).toBe('Automne');
  // le plan affiché n'a pas changé
  expect((await lire(page)).kids[0].s.start).toBe(jour(19));
});

test('« Proposer une traduction » remplit le nom arabe du plan', async ({page}) => {
  await ouvrir(page, famille([unEnfant()]));
  await page.route('https://api.mymemory.translated.net/**', route =>
    route.fulfill({
      contentType: 'application/json',
      headers: {'access-control-allow-origin': '*'},
      body: JSON.stringify({responseData: {translatedText: 'الشتاء'}, responseStatus: 200}),
    }),
  );
  await espaceParent(page, 'plans');
  await page.click('.plrow [data-act="plan-ren"]');
  await page.fill('#pl-ren-t', 'Hiver');
  await page.click('#shc [data-act="trad"]');
  await expect(page.locator('#pl-ren-a')).toHaveValue('الشتاء');
});

for (const lang of ['fr', 'ar'])
  test(`le même plan pour plusieurs enfants, chacun avec son propre plan (${lang})`, async ({page}) => {
    const a = unEnfant('k1', 'Enfant A'),
      b = unEnfant('k2', 'Enfant B', {reglages: {mem: {n: 112, a: 1, b: 4}}});
    const erreurs = await ouvrir(page, {...famille([a, b]), lang});
    await espaceParent(page, 'plans');
    await page.click('[data-act="plan-new"]');
    await expect(page.locator('#shc input[name="pl-kid"]')).toHaveCount(2);
    await page.fill('#pl-t', 'Février');
    await page.check('#shc input[name="pl-kid"][value="k2"]');
    await page.click('[data-act="plan-add"]');
    await expect(async () => {
      const [ka, kb] = (await lire(page)).kids;
      expect(ka.s.t).toBe('Février');
      expect(ka.pl).toHaveLength(1);
      // l'autre enfant a le même plan en réserve, ses autres réglages sont les siens
      expect(kb.pl).toHaveLength(1);
      expect(kb.pl[0].s).toMatchObject({t: 'Février', start: ka.s.start, end: ka.s.end, mem: {n: 112}});
      expect(kb.s.start).toBe(jour(19));
      expect(kb.pl[0].s.pid).not.toBe(ka.s.pid);
    }).toPass();
    expect(erreurs).toEqual([]);
  });

test('si un enfant a déjà un plan sur ces dates, rien n’est créé et on dit lequel', async ({page}) => {
  const a = unEnfant('k1', 'Enfant A'),
    b = unEnfant('k2', 'Enfant B');
  await ouvrir(page, famille([a, b]));
  await espaceParent(page, 'plans');
  await page.click('[data-act="plan-new"]');
  await page.fill('#pl-start', jour(20)); // croise le plan en cours des deux enfants
  await page.fill('#pl-end', '2027-03-01');
  await page.check('#shc input[name="pl-kid"][value="k2"]');
  await page.click('[data-act="plan-add"]');
  await expect(page.locator('#toast')).toContainText('Enfant A');
  await expect(page.locator('#toast')).toContainText('Enfant B');
  const [ka, kb] = (await lire(page)).kids;
  expect(ka.pl ?? []).toHaveLength(0);
  expect(kb.pl ?? []).toHaveLength(0);
});

test('un seul enfant : aucun choix d’enfant dans la fenêtre de création', async ({page}) => {
  await ouvrir(page, famille([unEnfant()]));
  await espaceParent(page, 'plans');
  await page.click('[data-act="plan-new"]');
  await expect(page.locator('#shc input[name="pl-kid"]')).toHaveCount(0);
});
