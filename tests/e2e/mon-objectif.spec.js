// Audit du 2026-12-25, constat 13 : « Mon objectif », une phrase choisie en famille, sans effet sur les étoiles.
import {copieEnfant} from '../../src/core/copie.js';
import {AUJOURDHUI, enfant, famille, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = (lang = 'fr', reste = {}) =>
  famille(
    [enfant('k1', 'Enfant A', {jours: {[AUJOURDHUI]: journee()}, ...reste}), enfant('k2', 'Enfant B')],
    {
      lang,
    },
  );
const PHRASE = {fr: 'J’apprends Al-Hashr pour Mamie.', ar: 'أحفظ سورة الحشر لأسمّعها لجدتي.'};

for (const lang of ['fr', 'ar'])
  test(`le parent écrit l’objectif, l’enfant le lit à la place du bandeau (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await page.locator('.kid').first().click();
    await expect(page.locator('#periode')).toBeVisible();
    await expect(page.locator('#objectif')).toBeHidden();
    const etoiles = await page.locator('#hstars').textContent();
    await espaceParent(page, 'plans');
    await page.fill('#obj-t', PHRASE[lang]);
    if (process.env.VUE)
      await page.locator('#c-obj').screenshot({path: `${process.env.VUE}/b-${lang}-parent.png`});
    await onglet(page, 'aujourdhui');
    await expect(page.locator('#objectif small')).toHaveText(lang === 'fr' ? 'Mon objectif' : 'هدفي');
    await expect(page.locator('#objectif b')).toHaveText(PHRASE[lang]);
    await expect(page.locator('#periode')).toBeHidden();
    // l'en-tête garde le décor de la saison, et rien n'est gagné
    await expect(page.locator('html')).toHaveAttribute('data-periode', 'hiver');
    await expect(page.locator('#hstars')).toHaveText(etoiles);
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/b-${lang}.png`});
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    await expect.poll(async () => (await lire(page)).kids.map(k => k.obj)).toEqual([PHRASE[lang], undefined]);
    await page.reload();
    await page.locator('.kid').first().click();
    await expect(page.locator('#objectif b')).toHaveText(PHRASE[lang]);
    expect(erreurs).toEqual([]);
  });

test('une idée remplit le champ, et l’objectif s’efface', async ({page}) => {
  await ouvrir(page, famille([enfant('k1', 'Enfant A')]));
  await espaceParent(page, 'plans');
  await page.locator('[data-act="obj-idee"]').first().click();
  await expect(page.locator('#obj-t')).toHaveValue('Je lis chaque soir avec Papa ou Maman.');
  await expect(page.locator('#obj-t')).toBeFocused();
  await page.click('[data-act="obj-non"]');
  await expect(page.locator('#obj-t')).toHaveValue('');
  await onglet(page, 'aujourdhui');
  await expect(page.locator('#objectif')).toBeHidden();
  await expect(page.locator('#periode')).toBeVisible();
  await expect.poll(async () => 'obj' in (await lire(page)).kids[0]).toBe(false);
});

test('le texte saisi est affiché tel quel, et une phrase trop longue est coupée', async ({page}) => {
  const piege = '<img src=x onerror="window.pirate=1">';
  await ouvrir(page, famille([enfant('k1', 'Enfant A', {obj: piege + 'a'.repeat(200)})]));
  await expect(page.locator('#objectif b')).toContainText(piege);
  await expect(page.locator('#objectif img')).toHaveCount(0);
  expect((await page.locator('#objectif b').textContent()).length).toBe(120);
  expect(await page.evaluate(() => window.pirate)).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('l’objectif ne part pas dans la copie envoyée aux parents', () => {
  const kid = enfant('k1', 'Enfant A', {obj: 'Phrase privée'});
  const copie = copieEnfant(kid, {fam: {malus: {}, defis: {}}, mty: [], mco: {c: 0}});
  expect(JSON.stringify(copie)).not.toContain('Phrase privée');
});
