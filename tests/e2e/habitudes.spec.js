// Habitudes du jour : l'enfant coche, le parent valide, les pièces d'or arrivent ensuite.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';

const jeu = lang => ({
  ...famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}})]),
  lang,
});

for (const lang of ['fr', 'ar'])
  test(`habitudes : cocher, décocher, valider, puis les pièces d’or arrivent (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'habitudes');
    // les quatre habitudes de départ, rien de coché
    await expect(page.locator('#ha-body .hr')).toHaveCount(4);
    await expect(page.locator('#ha-body .hpt b')).toHaveText('0/4');
    const lit = page.locator('#ha-body .hr').first();
    await lit.locator('.hk').click();
    await expect(lit).toHaveClass(/attente/);
    await expect(page.locator('#ha-body .hpt b')).toHaveText('1/4');
    // on se trompe : on décoche, puis on recoche
    await lit.locator('.hk').click();
    await expect(page.locator('#ha-body .hpt b')).toHaveText('0/4');
    await lit.locator('.hk').click();
    await page.locator('#ha-body .hr').nth(1).locator('.hk').click();
    await expect(page.locator('#ha-body .hpt b')).toHaveText('2/4');
    // rien n'est gagné avant la validation
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-pc .pcn b')).toHaveText('0');
    // le parent valide les deux d'un coup
    await espaceParent(page, 'recompenses');
    await expect(page.locator('#c-pcreq [data-act="ha-valid"]')).toHaveCount(2);
    await page.click('#c-pcreq [data-act="ha-valid-all"]');
    await expect(page.locator('#c-pcreq')).toHaveCount(0);
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-pc .pcn b')).toHaveText('2');
    // le nom suit la langue dans la liste des dernières bonnes actions
    await expect(page.locator('#tr-ba')).toContainText(lang === 'fr' ? 'Faire mon lit' : 'ترتيب سريري');
    // la ligne validée ne se décoche plus
    await onglet(page, 'habitudes');
    await expect(lit).toHaveClass(/validee/);
    await expect(lit.locator('.hk')).toBeDisabled();
    await expect(async () => {
      const k = (await lire(page)).kids[0];
      expect(k.ba.got.map(x => [x.h, x.n])).toEqual([
        ['ha1', 1],
        ['ha2', 1],
      ]);
    }).toPass();
    expect(erreurs).toEqual([]);
  });

test('habitudes : le parent refuse une habitude, qui se coche à nouveau', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await onglet(page, 'habitudes');
  await page.locator('#ha-body .hr').first().locator('.hk').click();
  await espaceParent(page, 'recompenses');
  await page.click('#c-pcreq [data-act="ha-refuse"]');
  await onglet(page, 'habitudes');
  await expect(page.locator('#ha-body .hr').first()).not.toHaveClass(/attente|validee/);
  await page.locator('#ha-body .hr').first().locator('.hk').click();
  await expect(page.locator('#ha-body .hpt b')).toHaveText('1/4');
});

test('habitudes : le parent règle le catalogue (ajout, pièces, suppression)', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'recompenses');
  await expect(page.locator('#c-ha .prw')).toHaveCount(4);
  await page.click('#c-ha [data-act="ha-add"]');
  await expect(page.locator('#c-ha .prw')).toHaveCount(5);
  await page.click('#c-ha .prw >> nth=0 >> [data-act="ha-c"][data-v="1"]');
  await page.click('#c-ha .prw >> nth=0 >> [data-act="ha-c"][data-v="1"]');
  await page.click('#c-ha .prw >> nth=1 >> [data-act="ha-del"]');
  await expect(page.locator('#c-ha .prw')).toHaveCount(4);
  await expect(async () => {
    const habitudes = (await lire(page)).kids[0].ha.list;
    expect(habitudes.map(h => [h.id, h.c])).toEqual([
      ['ha1', 3],
      ['ha3', 1],
      ['ha4', 1],
      [expect.stringMatching(/^ha/), 1],
    ]);
  }).toPass();
  await onglet(page, 'habitudes');
  await expect(page.locator('#ha-body .hr')).toHaveCount(4);
});

test('habitudes : un enfant d’avant (sans champ ha) reçoit les habitudes de départ', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await onglet(page, 'habitudes');
  await expect(page.locator('#ha-body .hr')).toHaveCount(4);
});

test('habitudes : une liste vide reste vide après le rechargement', async ({page}) => {
  const vide = jeu('fr');
  vide.kids[0].ha = {list: []};
  await ouvrir(page, vide);
  await onglet(page, 'habitudes');
  await expect(page.locator('#ha-body .hr')).toHaveCount(0);
  await expect(page.locator('#ha-body')).toContainText('Pas encore d’habitude');
});
