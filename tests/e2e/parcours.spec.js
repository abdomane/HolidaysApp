// Parcours de la section 14 de l'audit (la famille connectée est dans famille.spec.js).
import {AUJOURDHUI, enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {
  changerLangue,
  CLE,
  choisirProgramme,
  creerProfil,
  espaceParent,
  fermer,
  fermerFelicitations,
  lire,
  rubrique,
  onglet,
  ouvrir,
} from '../support/app.js';
import {expect, test} from '../support/test.js';

const unEnfant = plus => famille([enfant('k1', 'Enfant A', plus)]);
const etoiles = page => page.locator('#hstars');

test('premier lancement : le profil et le code parent sont enregistrés', async ({page}) => {
  const erreurs = await ouvrir(page);
  await creerProfil(page);
  await expect(page.locator('#hi')).toContainText('Enfant A');
  await expect.poll(async () => (await lire(page)).pin).toBe('1234');
  expect((await lire(page)).kids[0]).toMatchObject({ok: true, s: {name: 'Enfant A'}});
  expect(erreurs).toEqual([]);
});

test('journée de l’enfant : toutes les missions rapportent 7 étoiles et survivent au rechargement', async ({
  page,
}) => {
  const erreurs = await ouvrir(page, unEnfant());
  await page.click('[data-act="h-ok"]');
  await fermerFelicitations(page);
  await page.click('[data-act="juz"]');
  for (const n of [114, 113, 112]) await page.click(`[data-act="juz-t"][data-n="${n}"]`);
  await fermer(page);
  for (const titre of ['Une', 'Deux', 'Trois']) {
    await page.fill('#l-in', titre);
    await page.click('[data-act="l-add"]');
  }
  await page.click('[data-act="e-p"][data-n="2"]');
  await page.click('[data-act="a-k"][data-k="voc"]');
  await expect(page.locator('#sheet')).toBeVisible();
  await fermer(page);
  await expect(etoiles(page)).toHaveText(/\b7\b/);
  await expect.poll(async () => (await lire(page)).kids[0].d[AUJOURDHUI]?.a?.k).toEqual(['voc']);
  await page.reload();
  await expect(etoiles(page)).toHaveText(/\b7\b/);
  expect(erreurs).toEqual([]);
});

test('récitation : déclarée par l’enfant, confirmée seulement dans l’espace parent', async ({page}) => {
  // Programme fini aujourd'hui et tous les versets appris : c'est le jour de la récitation.
  const jours = {[jour(19)]: journee({versets: 24})};
  await ouvrir(page, unEnfant({reglages: {end: AUJOURDHUI}, jours}));
  await page.click('[data-act="recite"]');
  await expect.poll(async () => (await lire(page)).kids[0].dem).toMatchObject({n: 59, a: 1, b: 24});
  expect((await lire(page)).kids[0].rec).toBeNull();
  await espaceParent(page, '');
  await page.click('#attend [data-act="rec-conf"]');
  await expect.poll(async () => (await lire(page)).kids[0].rec).toMatchObject({d: AUJOURDHUI, n: 59});
});

test('récompense : demandée par l’enfant, accordée par le parent', async ({page}) => {
  await ouvrir(page, unEnfant({bonus: 10}));
  await onglet(page, 'tresor');
  await page.click('#tr-o2');
  await page.click('[data-act="rw-ask"]');
  await expect.poll(async () => (await lire(page)).kids[0].rw.req).toHaveLength(1);
  await expect(page.locator('#tr-n')).toHaveText('4');
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="rw-grant"]');
  await expect.poll(async () => (await lire(page)).kids[0].rw.got).toHaveLength(1);
  expect((await lire(page)).kids[0].rw.req).toEqual([]);
});

test('programme : type de jour, tâche ajoutée puis retirée', async ({page}) => {
  await ouvrir(page, unEnfant());
  await espaceParent(page, 'plans');
  await page.click('[data-act="type"][data-d="2026-12-26"][data-t="r"]');
  await page.fill('#tk-name', 'Sport');
  await page.click('[data-act="tk-add"]');
  await page.click('[data-act="tk-del"][data-id="a"]');
  await expect.poll(async () => (await lire(page)).kids[0].s.tasks).not.toContain('a');
  const {s} = (await lire(page)).kids[0];
  expect(s.types['2026-12-26']).toBe('r');
  expect(Object.values(s.cust).map(c => c.t)).toEqual(['Sport']);
  expect(s.tasks).toHaveLength(5);
});

test('deuxième enfant : profil séparé et choix au lancement', async ({page}) => {
  await ouvrir(page, unEnfant({bonus: 10}));
  await espaceParent(page);
  await page.click('[data-act="kid-add"]');
  await page.fill('#kf-name', 'Enfant B');
  await page.click('#kf button[type=submit]');
  await choisirProgramme(page);
  await onglet(page, 'aujourdhui');
  await expect(page.locator('#hi')).toContainText('Enfant B');
  await expect(etoiles(page)).toHaveText(/\b0\b/);
  await expect.poll(async () => (await lire(page)).kids).toHaveLength(2);
  await page.reload();
  await page.locator('.kid', {hasText: 'Enfant A'}).click();
  await expect(etoiles(page)).toHaveText(/\b10\b/);
});

test('sauvegarde puis restauration : les données reviennent à l’identique', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ouvrir(page, unEnfant({bonus: 10}));
  await espaceParent(page, 'reglages');
  await page.click('[data-act="bk-copy"]');
  await expect(page.locator('#toast')).toContainText('Sauvegarde copiée');
  const copie = await page.evaluate(() => navigator.clipboard.readText());
  await rubrique(page, 'recompenses');
  await page.click('[data-act="bonus"][data-v="1"]');
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(11);
  await rubrique(page, 'reglages');
  await page.fill('#bk-in', copie);
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  await expect.poll(async () => (await lire(page)).kids[0].bonus).toBe(10);
});

test('une sauvegarde invalide ne change rien', async ({page}) => {
  await ouvrir(page, unEnfant({bonus: 10}));
  await espaceParent(page, 'reglages');
  const avant = await page.evaluate(cle => localStorage.getItem(cle), CLE);
  await page.fill('#bk-in', '{"kids": ');
  await page.click('[data-act="bk-load"]');
  await expect(page.locator('#toast')).toContainText('pas une sauvegarde valide');
  expect(await page.evaluate(cle => localStorage.getItem(cle), CLE)).toBe(avant);
});

test('interface arabe : de droite à gauche, et le choix est conservé', async ({page}) => {
  const erreurs = await ouvrir(page, unEnfant());
  await changerLangue(page, 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect.poll(async () => (await lire(page)).lang).toBe('ar');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  for (const vue of ['hashr', 'jardin', 'tresor', 'aujourdhui']) await onglet(page, vue);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(debord).toBeLessThanOrEqual(0);
  expect(erreurs).toEqual([]);
});
