// Script d'optimisation des images : marges coupées, mise au carré, WebP léger, refus des images trop lourdes.
import {expect, test} from '@playwright/test';
import sharp from 'sharp';

/* Une image fabriquée : un rectangle rose de 120 × 80 au milieu de marges transparentes (600 × 400). */
async function fabriquee() {
  const rectangle = await sharp({
    create: {width: 120, height: 80, channels: 4, background: {r: 230, g: 50, b: 100, alpha: 1}},
  })
    .png()
    .toBuffer();
  return sharp({create: {width: 600, height: 400, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
    .composite([{input: rectangle, left: 300, top: 200}])
    .png()
    .toBuffer();
}

test('une image est coupée, mise au carré, réduite et écrite en WebP léger', async () => {
  const {optimiser} = await import('../../scripts/images.mjs');
  const r = await optimiser(await fabriquee(), {taille: 128});
  const meta = await sharp(r.donnees).metadata();
  expect([meta.format, meta.width, meta.height, meta.hasAlpha]).toEqual(['webp', 128, 128, true]);
  expect(r.octets).toBeLessThan(30 * 1024);
  // les marges ont été coupées : le coin est transparent, le centre est plein
  const {data, info} = await sharp(r.donnees).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const alpha = (x, y) => data[(y * info.width + x) * info.channels + 3];
  expect(alpha(0, 0)).toBe(0);
  expect(alpha(64, 64)).toBeGreaterThan(200);
  // le rectangle de 120 × 80 remplit toute la largeur après la coupe
  expect(alpha(2, 64)).toBeGreaterThan(200);
});

test('une image trop lourde est refusée, avec le conseil de la réduire', async () => {
  const {optimiser} = await import('../../scripts/images.mjs');
  const bruit = await sharp({
    create: {width: 600, height: 600, channels: 3, noise: {type: 'gaussian', mean: 128, sigma: 60}},
  })
    .png()
    .toBuffer();
  await expect(optimiser(bruit, {taille: 600, maxKo: 5})).rejects.toThrow(/plus lourde que 5 Ko/);
});

test('le nom du fichier écrit est propre : minuscules, sans accents, avec des tirets', async () => {
  const {nomPropre} = await import('../../scripts/images.mjs');
  expect(nomPropre('C:/dossier/Étoile Lune (2).PNG')).toBe('etoile-lune-2');
  expect(nomPropre('___.png')).toBe('image');
});
