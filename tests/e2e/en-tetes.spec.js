// Un seul gabarit d'en-tête : la même hauteur partout, sauf Missions et Sourate, qui gardent le collier ou la médaille.
import {expect, test} from '@playwright/test';
import {grandeFamille} from '../fixtures/jeux.js';
import {creerProfil, espaceParent, fermer, onglet, ouvrir} from '../support/app.js';

const croisent = (a, b) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const lang of ['fr', 'ar'])
  for (const genre of ['f', 'm'])
    test(`les en-têtes ont la même hauteur sur tous les écrans (${lang}, ${genre})`, async ({page}) => {
      const donnees = {...grandeFamille(), lang};
      for (const k of donnees.kids) k.s.g = genre;
      const erreurs = await ouvrir(page, donnees);
      await fermer(page);
      const boite = s => page.locator(s).boundingBox();
      const accueil = await boite('#v-aujourdhui .band');
      expect(accueil.height).toBeLessThanOrEqual(345);
      // le collier ou la médaille est dans la bande du haut
      const dedans = (dessin, bande) => {
        expect(dessin.height).toBeGreaterThan(100);
        expect(dessin.y).toBeGreaterThan(bande.y);
        expect(dessin.y + dessin.height).toBeLessThanOrEqual(bande.y + bande.height);
      };
      dedans(await boite('#neck1 svg'), accueil);
      // le rond, les pastilles et le nom ne se touchent pas ; le rond est du côté opposé aux étoiles
      expect(croisent(await boite('#barre'), await boite('#hi'))).toBe(false);
      expect(croisent(await boite('#havb'), await boite('#barre .hgrp'))).toBe(false);
      const etoiles = await boite('#barre .spill:not(.cpill)');
      expect((await boite('#havb')).x < etoiles.x).toBe(lang === 'fr');

      await onglet(page, 'hashr');
      const sourate = await boite('#v-hashr .band');
      expect(sourate.height).toBeLessThanOrEqual(400);
      dedans(await boite('#neck2 svg'), sourate);
      expect(croisent(await boite('#v-hashr .mascotte'), await boite('#neck2 svg'))).toBe(false);

      const hauteurs = {};
      const vues = ['habitudes', 'jardin', 'tresor', 'defis'];
      for (const vue of vues) {
        await onglet(page, vue);
        hauteurs[vue] = (await boite(`#v-${vue} .band`)).height;
      }
      await espaceParent(page, '');
      hauteurs.parent = (await boite('#v-parent .band')).height;
      for (const [vue, h] of Object.entries(hauteurs)) {
        expect(h, vue).toBeGreaterThanOrEqual(118);
        expect(h, vue).toBeLessThanOrEqual(150);
      }
      expect(erreurs).toEqual([]);
    });

for (const lang of ['fr', 'ar'])
  test(`la bande du haut a la même taille avec le collier et avec la médaille (${lang})`, async ({
    browser,
  }) => {
    const mesurer = async genre => {
      const appareil = await browser.newContext();
      const page = await appareil.newPage();
      const donnees = {...grandeFamille(), lang};
      for (const k of donnees.kids) k.s.g = genre;
      const erreurs = await ouvrir(page, donnees);
      await fermer(page);
      const h = [];
      for (const [largeur, hauteur] of [
        [320, 640],
        [390, 844],
        [1100, 800],
      ]) {
        await page.setViewportSize({width: largeur, height: hauteur});
        for (const [vue, dessin] of [
          ['aujourdhui', '#neck1'],
          ['hashr', '#neck2'],
        ]) {
          await onglet(page, vue);
          await expect(page.locator(`${dessin} svg.med`)).toHaveCount(genre === 'm' ? 1 : 0);
          h.push(Math.round((await page.locator(`#v-${vue} .band`).boundingBox()).height));
          // le croissant du collier reste entier dans le dessin
          const depasse = await page.locator(`${dessin} svg`).evaluate(e => {
            const b = e.getBBox();
            return b.y + b.height > e.height.baseVal.value;
          });
          expect(depasse).toBe(false);
        }
      }
      expect(erreurs).toEqual([]);
      await appareil.close();
      return h;
    };
    const [collier, medaille] = await Promise.all([mesurer('f'), mesurer('m')]);
    expect(medaille).toEqual(collier);
  });

/* Le drapeau est sur la même ligne que les pièces et les étoiles, même avec de grands nombres. */
for (const lang of ['fr', 'ar'])
  test(`Missions : le drapeau est aligné avec les pièces et les étoiles (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...grandeFamille(), lang});
    await fermer(page);
    const bouton = page.locator('#barre #lgb');
    await expect(bouton).toBeVisible();
    const boite = s => page.locator(s).boundingBox();
    const milieu = b => b.y + b.height / 2;
    for (const [largeur, hauteur] of [
      [320, 640],
      [390, 844],
      [1024, 768],
    ]) {
      await page.setViewportSize({width: largeur, height: hauteur});
      await page.evaluate(() => {
        document.querySelector('#hcoins').textContent = '128';
        document.querySelector('#hstars').textContent = '1240';
      });
      if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/langue-${lang}-${largeur}.png`});
      const [rond, langue, pieces, etoiles] = await Promise.all(
        ['#havb', '#lgb', '#barre .cpill', '#barre .spill:not(.cpill)'].map(boite),
      );
      for (const b of [pieces, etoiles]) expect(Math.abs(milieu(b) - milieu(langue))).toBeLessThanOrEqual(1);
      const ligne = [rond, langue, pieces, etoiles];
      if (lang === 'ar') ligne.reverse();
      for (let i = 1; i < 4; i++)
        expect(ligne[i].x).toBeGreaterThanOrEqual(ligne[i - 1].x + ligne[i - 1].width);
      expect(ligne[0].x).toBeGreaterThanOrEqual(0);
      expect(ligne[3].x + ligne[3].width).toBeLessThanOrEqual(largeur);
      expect(rond.width).toBeGreaterThanOrEqual(48);
      expect(Math.min(langue.width, langue.height)).toBeGreaterThanOrEqual(44);
    }
    await expect(bouton.locator('svg.drap')).toBeVisible();
    await expect(bouton).toHaveAccessibleName(lang === 'fr' ? 'العربية' : 'Français');
    await bouton.click();
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fr' ? 'rtl' : 'ltr');
    await expect(bouton).toHaveAccessibleName(lang === 'fr' ? 'Français' : 'العربية');
    expect(erreurs).toEqual([]);
  });

test('le décor de période reste dans l’en-tête', async ({page}) => {
  await ouvrir(page, {...grandeFamille(), deco: 'hiver'});
  await onglet(page, 'habitudes');
  const deco = page.locator('#v-habitudes .pdeco');
  await expect(deco).toHaveCSS('overflow', 'hidden');
  const [d, b] = [await deco.boundingBox(), await page.locator('#v-habitudes .band').boundingBox()];
  expect(d.y + d.height).toBeLessThanOrEqual(b.y + b.height + 1);
});

/* Un drapeau à la place du nom de la langue ; le nom reste donné aux lecteurs d'écran. */
test('espace parent : le drapeau change la langue, dans les deux sens', async ({page}) => {
  const erreurs = await ouvrir(page);
  await creerProfil(page);
  await espaceParent(page, '');
  const bouton = page.locator('#plg');
  await expect(bouton).toHaveAccessibleName('العربية');
  await expect(bouton.locator('svg.drap')).toBeVisible();
  const {width, height} = await bouton.boundingBox();
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(48);
  await bouton.click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(bouton).toHaveAccessibleName('Français');
  await bouton.click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(erreurs).toEqual([]);
});
