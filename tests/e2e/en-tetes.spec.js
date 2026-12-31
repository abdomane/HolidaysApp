// Un seul gabarit d'en-tête : la même hauteur sur toutes les pages de l'enfant, et rien ne saute de l'une à l'autre.
import {expect, test} from '@playwright/test';
import {grandeFamille} from '../fixtures/jeux.js';
import {creerProfil, espaceParent, fermer, onglet, ouvrir} from '../support/app.js';

const croisent = (a, b) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const LARGEURS = [
  [320, 640],
  [390, 844],
  [1100, 800],
];
const PAGES = ['aujourdhui', 'habitudes', 'jardin', 'hashr', 'tresor', 'defis'];

for (const lang of ['fr', 'ar'])
  for (const genre of ['f', 'm'])
    test(`la bande a la même hauteur sur toutes les pages (${lang}, ${genre})`, async ({page}) => {
      const donnees = {...grandeFamille(), lang};
      for (const k of donnees.kids) k.s.g = genre;
      const erreurs = await ouvrir(page, donnees);
      await fermer(page);
      const boite = s => page.locator(s).boundingBox();
      // le rond, les pastilles et le nom ne se touchent pas ; le rond est du côté opposé aux étoiles
      expect(croisent(await boite('#barre'), await boite('#hi'))).toBe(false);
      expect(croisent(await boite('#havb'), await boite('#barre .hgrp'))).toBe(false);
      const etoiles = await boite('#barre .spill:not(.cpill)');
      expect((await boite('#havb')).x < etoiles.x).toBe(lang === 'fr');

      for (const [largeur, hauteur] of LARGEURS) {
        await page.setViewportSize({width: largeur, height: hauteur});
        let modele;
        for (const vue of PAGES) {
          await onglet(page, vue);
          await page.evaluate(() => scrollTo(0, 0));
          const bande = await boite(`#v-${vue} .band`),
            titre = await boite(`#v-${vue} .band .hi:visible`);
          const mesure = {
            haut: bande.y,
            hauteur: bande.height,
            largeur: bande.width,
            titre: titre.y,
            debut: lang === 'fr' ? titre.x : titre.x + titre.width,
          };
          modele ??= mesure;
          for (const [quoi, n] of Object.entries(mesure))
            expect(Math.abs(n - modele[quoi]), `${vue}, ${largeur} px, ${quoi}`).toBeLessThanOrEqual(1);
          // le texte de la page tient dans la bande, et les copies ne se lisent pas
          const texte = await boite(`#v-${vue} .band .hrow > div:not(.jumeau)`);
          expect(texte.y + texte.height).toBeLessThanOrEqual(bande.y + bande.height);
          await expect(page.locator(`#v-${vue} .band .jumeau:not([aria-hidden="true"])`)).toHaveCount(0);
          if (process.env.VUE && largeur !== 320)
            await page.screenshot({path: `${process.env.VUE}/bande-${lang}-${genre}-${vue}-${largeur}.png`});
        }
        expect(modele.hauteur).toBeGreaterThanOrEqual(118);
        expect(modele.hauteur).toBeLessThanOrEqual(largeur === 320 ? 230 : 190);
      }
      expect(erreurs).toEqual([]);
    });

for (const lang of ['fr', 'ar'])
  test(`les onglets du Jardin et des Résultats sont au même endroit (${lang})`, async ({page}) => {
    await ouvrir(page, {...grandeFamille(), lang});
    await fermer(page);
    for (const [largeur, hauteur] of LARGEURS) {
      await page.setViewportSize({width: largeur, height: hauteur});
      let modele;
      for (const vue of ['jardin', 'hashr', 'tresor']) {
        await onglet(page, vue);
        await page.evaluate(() => scrollTo(0, 0));
        const barre = page.locator(`#v-${vue} .ong`);
        const style = await barre.evaluate(e => {
          const b = getComputedStyle(e.querySelector('button'));
          return [getComputedStyle(e).backgroundColor, b.font, b.color, b.minHeight].join('|');
        });
        const b = await barre.boundingBox();
        const bande = await page.locator(`#v-${vue} .band`).boundingBox();
        expect(b.y).toBeGreaterThanOrEqual(bande.y + bande.height);
        modele ??= {b, style};
        expect(style).toBe(modele.style);
        for (const c of ['x', 'y', 'width', 'height'])
          expect(Math.abs(b[c] - modele.b[c]), `${vue}, ${largeur} px, ${c}`).toBeLessThanOrEqual(1);
      }
      // la bande des étoiles vient ensuite
      const trs = await page.locator('.trs').boundingBox();
      expect(trs.y).toBeGreaterThanOrEqual(modele.b.y + modele.b.height);
    }
  });

for (const lang of ['fr', 'ar'])
  test(`le collier et la médaille : la même bande, et seulement dans Ma sourate (${lang})`, async ({
    browser,
  }) => {
    const mesurer = async genre => {
      const appareil = await browser.newContext();
      const page = await appareil.newPage();
      const donnees = {...grandeFamille(), lang};
      for (const k of donnees.kids) k.s.g = genre;
      const erreurs = await ouvrir(page, donnees);
      await fermer(page);
      await expect(page.locator('#v-aujourdhui .neck, #v-aujourdhui svg.med')).toHaveCount(0);
      const h = [];
      await onglet(page, 'hashr');
      for (const [largeur, hauteur] of LARGEURS) {
        await page.setViewportSize({width: largeur, height: hauteur});
        await expect(page.locator('#neck2 svg.med')).toHaveCount(genre === 'm' ? 1 : 0);
        h.push(Math.round((await page.locator('#v-hashr .band').boundingBox()).height));
        // le croissant du collier reste entier dans le dessin
        const depasse = await page.locator('#neck2 svg').evaluate(e => {
          const b = e.getBBox();
          return b.y + b.height > e.height.baseVal.value;
        });
        expect(depasse).toBe(false);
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
