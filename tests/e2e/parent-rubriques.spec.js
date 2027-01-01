// Espace parent : un menu vertical, et chaque rubrique n'affiche que ses éléments.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, ouvrir, rubrique} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = () => famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}})]);
const CARTES = {
  enfants: ['c-kids', 'c-fam'],
  plans: ['c-plans', 'c-tasks'],
  recompenses: ['c-rw'],
  habitudes: ['c-ha'],
  actions: ['c-ba'],
  defis: ['c-malus', 'c-defis'],
  bilan: ['c-bil'],
  reglages: ['c-set', 'c-bk'],
};

test('petit écran : le menu vertical est la page d’accueil, puis une rubrique à la fois', async ({page}) => {
  const erreurs = await ouvrir(page, jeu());
  await espaceParent(page, null);
  await expect(page.locator('#pnav button')).toHaveCount(3); // l'enfant, la famille, l'appareil
  await page.click('#pnav .pkc');
  await expect(page.locator('#pnav button')).toHaveCount(6);
  await expect(page.locator('#pbody .card')).toHaveCount(0);
  // le menu est vertical : les boutons sont les uns sous les autres
  const hauts = await page
    .locator('#pnav button')
    .evaluateAll(bs => bs.map(b => b.getBoundingClientRect().top));
  expect(hauts).toEqual([...hauts].sort((a, b) => a - b));
  expect(new Set(hauts).size).toBe(6);
  for (const [rub, cartes] of Object.entries(CARTES)) {
    await rubrique(page, rub);
    for (const [autre, autres] of Object.entries(CARTES)) {
      for (const id of autres) await expect(page.locator(`#${id}`)).toHaveCount(autre === rub ? 1 : 0);
    }
    await expect(page.locator('#prtitle')).not.toBeEmpty();
    expect(cartes.length).toBeGreaterThan(0);
  }
  // « Retour » ramène à l'accueil
  await page.click('#pback');
  await expect(page.locator('#pnav')).toBeVisible();
  await expect(page.locator('#pbody .card')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('grand écran : l’accueil, puis le menu à côté de la rubrique', async ({page}) => {
  await ouvrir(page, jeu());
  await page.setViewportSize({width: 1280, height: 800});
  await espaceParent(page, null);
  await expect(page.locator('#pback')).toBeHidden();
  await page.click('#pnav .pkc');
  await expect(page.locator('#pnav [data-v="plans"]')).toHaveAttribute('aria-current', 'page');
  await page.click('#pnav [data-v="enfants"]');
  await expect(page.locator('#c-kids')).toBeVisible();
  await page.click('#pnav [data-v="reglages"]');
  await expect(page.locator('#c-set')).toBeVisible();
  await expect(page.locator('#c-kids')).toHaveCount(0);
  await expect(page.locator('#pnav')).toBeVisible();
});

test('les demandes en attente sont comptées dans leur rubrique', async ({page}) => {
  const donnees = jeu();
  donnees.kids[0].ba = {
    req: [{id: 'decl0001', t: 'Aider quelqu’un', k: 'aider', c: 2, note: '', at: 1}],
    got: [],
    conv: [],
    creq: [],
  };
  await ouvrir(page, donnees);
  await espaceParent(page, null);
  await page.click('#pnav .pkc');
  await expect(page.locator('#pnav .cnt')).toHaveCount(1);
  await expect(page.locator('#pnav [data-v="actions"] .cnt')).toHaveText('1');
  await rubrique(page, 'actions');
  await expect(page.locator('#c-pcreq')).toBeVisible();
});

test('en arabe : le menu est de droite à gauche, avec les rubriques traduites', async ({page}) => {
  const donnees = jeu();
  donnees.lang = 'ar';
  const erreurs = await ouvrir(page, donnees);
  await espaceParent(page, null);
  await page.click('#pnav .pkc');
  await expect(page.locator('#pnav [data-v="plans"]')).toContainText('الخطط والبرنامج');
  await expect(page.locator('#pnav [data-v="recompenses"]')).toContainText('المكافآت');
  await rubrique(page, 'defis');
  await expect(page.locator('#prtitle')).toHaveText('الخصومات والتحديات');
  await expect(page.locator('#pback')).toContainText('كل الأقسام');
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(debord).toBeLessThanOrEqual(0);
  expect(erreurs).toEqual([]);
});
