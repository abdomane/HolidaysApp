// Espace parent : noter les habitudes d'un jour passé, après plusieurs jours sur papier.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';

const jeu = lang => famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}})], {lang});

for (const lang of ['fr', 'ar'])
  test(`le parent choisit la date et note les habitudes de ce jour (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await espaceParent(page, 'recompenses');
    await page.click('[data-act="ha-jour"]');
    const cases = page.locator('#shc [name="hj"]');
    // la veille est proposée, rien n'est coché, on ne peut pas choisir un jour à venir
    await expect(page.locator('#hj-d')).toHaveValue(jour(23));
    await expect(page.locator('#hj-d')).toHaveAttribute('max', jour(24));
    await expect(cases).toHaveCount(4);
    await expect(page.locator('#shc [name="hj"]:checked')).toHaveCount(0);
    await page.fill('#hj-d', jour(22));
    await cases.nth(0).check();
    await cases.nth(2).check();
    await page.click('[data-act="ha-jour-ok"]');
    // ce qui est noté reste coché et ne se note plus ; la fenêtre reste ouverte pour un autre jour
    await expect(cases.nth(0)).toBeDisabled();
    await expect(cases.nth(0)).toBeChecked();
    await expect(page.locator('#hj-r')).toContainText(lang === 'fr' ? '+2 pièces d’or' : 'عملتان ذهبيتان');
    await page.fill('#hj-d', jour(21));
    await expect(cases.nth(0)).toBeEnabled();
    await expect(cases.nth(0)).not.toBeChecked();
    if (lang === 'ar') expect(await page.locator('#shc').innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
    await expect
      .poll(async () => (await lire(page)).kids[0].ba.got.map(x => [x.h, x.jr, x.n]))
      .toEqual([
        ['ha1', jour(22), 1],
        ['ha3', jour(22), 1],
      ]);
    await page.keyboard.press('Escape');
    // l'enfant voit ses pièces, avec le jour de l'habitude
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-pc .pcn b')).toHaveText('2');
    await expect(page.locator('#tr-ba')).toContainText('22');
    expect(erreurs).toEqual([]);
  });

test('une date à venir ou effacée ne donne rien', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="ha-jour"]');
  for (const d of [jour(25), '']) {
    await page.fill('#hj-d', d);
    await expect(page.locator('#hj-r')).toContainText('Choisissez une date');
    await expect(page.locator('[data-act="ha-jour-ok"]')).toBeDisabled();
  }
  await page.fill('#hj-d', jour(24));
  await expect(page.locator('[data-act="ha-jour-ok"]')).toBeEnabled();
});
