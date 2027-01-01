// Le mot du bonus : le parent écrit pourquoi il donne une étoile, l'enfant le lit.
import {copieEnfant} from '../../src/core/copie.js';
import {INSTANT, enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = (lang = 'fr', reste = {}) => famille([enfant('k1', 'Enfant A', reste)], {lang});
const mot = (i, plus = {}) => ({id: `motnum${i}`, t: `Mot ${i}`, at: INSTANT, lu: 0, ...plus});
const kid = async page => (await lire(page)).kids[0];
const MOT = {fr: 'Merci d’avoir aidé ta sœur à ranger.', ar: 'شكرًا على مساعدة أختك في الترتيب.'};

for (const lang of ['fr', 'ar'])
  test(`le parent écrit un mot, l’enfant le lit puis le retrouve (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang, {bonus: 2}));
    await expect(page.locator('#mot')).toBeHidden();
    await espaceParent(page, 'recompenses');
    await page.fill('#mot-t', MOT[lang]);
    await page.click('[data-act="bonus"][data-v="1"]');
    await expect(page.locator('#mot-t')).toHaveValue('');
    await expect(page.locator('.motl li')).toContainText(MOT[lang]);
    if (process.env.VUE)
      await page.locator('#c-rw').screenshot({path: `${process.env.VUE}/c-${lang}-parent.png`});
    await onglet(page, 'aujourdhui');
    await expect(page.locator('#hstars')).toHaveText('3');
    await expect(page.locator('#mot b')).toHaveText(MOT[lang]);
    await expect(page.locator('#mot small')).toHaveText(
      lang === 'fr' ? 'Une étoile bonus pour toi' : 'نجمة إضافية لك',
    );
    expect((await page.locator('#mot button').boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/c-${lang}.png`});
    await page.click('[data-act="mot-lu"]');
    await expect(page.locator('#mot')).toBeHidden();
    await expect.poll(async () => (await kid(page)).mots?.[0]?.lu).toBe(1);
    await onglet(page, 'tresor');
    const ligne = page.locator('#tr-st li', {hasText: lang === 'fr' ? 'Bonus de' : 'مكافآت من'});
    await expect(ligne).toContainText(MOT[lang]);
    if (process.env.VUE) {
      await ligne.scrollIntoViewIfNeeded();
      await page.screenshot({path: `${process.env.VUE}/c-${lang}-resultats.png`});
    }
    await page.reload();
    await onglet(page, 'aujourdhui');
    await expect(page.locator('#mot')).toBeHidden();
    expect(erreurs).toEqual([]);
  });

test('sans mot, l’étoile est donnée comme avant ; retirer une étoile n’écrit et n’efface rien', async ({
  page,
}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="bonus"][data-v="1"]');
  await expect.poll(async () => (await kid(page)).bonus).toBe(1);
  expect(await kid(page)).not.toHaveProperty('mots');
  await page.fill('#mot-t', 'En cours');
  await page.click('[data-act="bonus"][data-v="-1"]');
  await expect(page.locator('#mot-t')).toHaveValue('En cours');
  await expect.poll(async () => (await kid(page)).bonus).toBe(0);
  expect(await kid(page)).not.toHaveProperty('mots');
});

test('plusieurs mots : un à la fois, 10 gardés, 3 dans les résultats, effacés par le parent', async ({
  page,
}) => {
  const mots = Array.from({length: 12}, (_, i) => mot(i + 1, {lu: i < 10 ? 1 : 0}));
  await ouvrir(page, jeu('fr', {bonus: 12, mots}));
  await expect(page.locator('#mot b')).toHaveText('Mot 11');
  await page.click('[data-act="mot-lu"]');
  await expect(page.locator('#mot b')).toHaveText('Mot 12');
  await expect(page.locator('#mot button')).toBeFocused();
  await page.click('[data-act="mot-lu"]');
  await expect(page.locator('#mot')).toBeHidden();
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-st bdi')).toHaveText(['Mot 12', 'Mot 11', 'Mot 10']);
  await espaceParent(page, 'recompenses');
  await expect(page.locator('.motl li')).toHaveCount(10);
  await page.click('.motl [data-id="motnum12"]');
  await expect(page.locator('.motl li')).toHaveCount(9);
  await expect.poll(async () => (await kid(page)).mots?.at(-1)?.t).toBe('Mot 11');
  expect((await kid(page)).bonus).toBe(12);
});

test('le mot est affiché tel quel, et des mots abîmés sont écartés', async ({page}) => {
  const piege = '<img src=x onerror="window.pirate=1">';
  await ouvrir(page, jeu('fr', {bonus: 1, mots: [null, {t: 'sans identifiant'}, mot(1, {t: piege})]}));
  await expect(page.locator('#mot b')).toHaveText(piege);
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-st bdi')).toHaveText([piege]);
  await espaceParent(page, 'recompenses');
  await expect(page.locator('.motl li')).toHaveCount(1);
  expect(await page.evaluate(() => window.pirate)).toBeUndefined();
});

test('les mots ne partent pas dans la copie envoyée aux parents', () => {
  const k = enfant('k1', 'Enfant A', {bonus: 1, mots: [mot(1, {t: 'Mot privé'})]});
  const copie = copieEnfant(k, {fam: {malus: {}, defis: {}}, mty: [], mco: {c: 0}});
  expect(JSON.stringify(copie)).not.toContain('Mot privé');
});
