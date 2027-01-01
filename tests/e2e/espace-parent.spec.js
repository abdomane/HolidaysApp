// L'espace parent de la tablette est à part : plein écran, ses couleurs, et un retour aux enfants toujours à portée.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, ouvrir, rubrique} from '../support/app.js';
import {expect, test} from '../support/test.js';

const demandeur = (id, nom, theme) => {
  const k = enfant(id, nom, {reglages: {theme}, jours: {[jour(19)]: journee()}, bonus: 10});
  k.rw.req = [{id: 'qrecomp1', rid: 'r1', k: '', t: 'Dessert', c: 6, at: Date.parse('2026-12-24T09:00')}];
  k.ba = {
    req: [
      {id: 'qaction1', t: 'Aider à table', k: '', c: 3, note: '', at: Date.parse('2026-12-23T18:00')},
      {
        id: 'qhabit01',
        t: 'Faire mon lit',
        k: 'lit',
        c: 1,
        note: '',
        at: Date.parse('2026-12-23T19:00'),
        h: 'h1',
        jr: jour(23),
      },
    ],
    got: [],
    conv: [],
    creq: [],
  };
  return k;
};
const deux = (lang, demandes = true) => {
  const kids = [demandeur('k1', 'Enfant A', 'rasp'), demandeur('k2', 'Enfant B', 'ocean')];
  if (!demandes)
    for (const k of kids) {
      k.rw.req = [];
      k.ba.req = [];
    }
  return famille(kids, {lang});
};
const T = {
  fr: {
    titre: 'Espace parent',
    rendre: 'Rendre la tablette aux enfants',
    gain: '+3 pièces d’or',
    hier: 'hier',
  },
  ar: {titre: 'ركن الوالدين', rendre: 'إعادة اللوحة إلى الأطفال', gain: '+3', hier: 'أمس'},
};
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const couleurs = page =>
  page.evaluate(() =>
    ['html', '.barre', '#rendre', '.pnav button', '#v-parent'].map(q => {
      const s = getComputedStyle(document.querySelector(q));
      return `${s.backgroundColor} ${s.color}`;
    }),
  );
async function entrer(page, donnees, [l, h] = [390, 844]) {
  const erreurs = await ouvrir(page, donnees);
  await page.locator('.kid').first().click();
  await page.setViewportSize({width: l, height: h});
  await espaceParent(page, '');
  return erreurs;
}

for (const lang of ['fr', 'ar'])
  test(`plein écran : ni barre du bas ni couleurs de l’enfant, puis tout revient (${lang})`, async ({
    page,
  }) => {
    const erreurs = await entrer(page, deux(lang));
    await expect(page.locator('#ptit')).toHaveText(T[lang].titre);
    await expect(page.locator('#rendre')).toHaveText(T[lang].rendre);
    await expect(page.locator('.tabs')).toBeHidden();
    await expect(page.locator('#v-parent .band, #v-parent .pdeco')).toHaveCount(0);
    const premier = await couleurs(page);
    // le même écran après avoir ouvert les réglages du second enfant, dont le thème est différent
    await page.click('#pnav .pkc[data-id="k2"]');
    await expect(page.locator('#pnav .pgn').first()).toHaveText('Enfant B');
    await page.click('#pback');
    expect(await couleurs(page)).toEqual(premier);
    await page.click('#rendre');
    await page.locator('.kid').nth(1).click();
    await expect(page.locator('.tabs')).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-espace');
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  for (const [l, h] of [
    [390, 844],
    [1024, 768],
  ])
    test(`accueil, rubrique, « Rendre » toujours visible (${lang}, ${l})`, async ({page}) => {
      const erreurs = await entrer(page, deux(lang), [l, h]);
      const attend = page.locator('#attend');
      await expect(attend.locator('.atth .cnt')).toHaveText('6');
      await expect(attend.locator('h3')).toHaveText(['Enfant A', 'Enfant B']);
      await expect(attend.locator('.preq').nth(1).locator('em')).toContainText(T[lang].gain);
      await expect(attend.locator('.preq').nth(1).locator('small')).toContainText(T[lang].hier);
      await expect(page.locator('#pnav .pkc b')).toHaveText(['Enfant A', 'Enfant B']);
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      const [a, r] = [await attend.boundingBox(), await page.locator('#pnav').boundingBox()];
      if (l < 900) expect(r.y).toBeGreaterThan(a.y);
      else expect(Math.abs(r.x - a.x)).toBeGreaterThan(300);
      await photo(page, `accueil-${lang}-${l}`);
      const bas = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await bas();
      await expect(page.locator('#rendre')).toBeInViewport({ratio: 1});
      for (const id of ['plans', 'recompenses', 'reglages']) {
        await rubrique(page, id);
        await bas();
        await expect(page.locator('#rendre')).toBeInViewport({ratio: 1});
      }
      await rubrique(page, 'recompenses');
      await expect(page.locator('#p-qui')).toContainText('Enfant A');
      await page.evaluate(() => scrollTo(0, 0));
      await expect(attend).toBeEmpty();
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      await photo(page, `rubrique-${lang}-${l}`);
      await page.click('#pback');
      if (await page.locator('#pback').isVisible()) await page.click('#pback');
      await expect(page.locator('#attend .atk')).toHaveCount(2);
      expect(erreurs).toEqual([]);
    });

for (const lang of ['fr', 'ar'])
  for (const [l, h] of [
    [390, 844],
    [1024, 768],
  ])
    test(`accueil sans demande (${lang}, ${l})`, async ({page}) => {
      const erreurs = await entrer(page, deux(lang, false), [l, h]);
      await expect(page.locator('#attend')).toBeEmpty();
      await expect(page.locator('#pnav .pkc')).toHaveCount(2);
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      await photo(page, `vide-${lang}-${l}`);
      expect(erreurs).toEqual([]);
    });
