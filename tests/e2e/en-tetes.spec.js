// Un seul gabarit d'en-tête : Missions 240 px au plus, tous les autres écrans de la même hauteur.
import {expect, test} from '@playwright/test';
import {grandeFamille} from '../fixtures/jeux.js';
import {espaceParent, fermer, onglet, ouvrir} from '../support/app.js';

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
      expect(accueil.height).toBeLessThanOrEqual(240);
      // les pastilles et le nom ne se touchent pas ; la langue est du côté opposé aux étoiles
      expect(croisent(await boite('#v-aujourdhui .hgrp'), await boite('#hi'))).toBe(false);
      const langue = await boite('#lgb');
      const etoiles = await boite('#v-aujourdhui .spill:not(.cpill)');
      expect(langue.x < etoiles.x).toBe(lang === 'fr');

      const hauteurs = {};
      const vues = ['habitudes', 'hashr', 'jardin', 'tresor', 'defis'];
      for (const vue of vues) {
        await onglet(page, vue);
        hauteurs[vue] = (await boite(`#v-${vue} .band`)).height;
      }
      await espaceParent(page, '');
      hauteurs.parent = (await boite('#v-parent .band')).height;
      for (const [vue, h] of Object.entries(hauteurs)) {
        expect(h, vue).toBeGreaterThanOrEqual(150);
        expect(h, vue).toBeLessThanOrEqual(180);
      }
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
