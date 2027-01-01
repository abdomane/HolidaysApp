// Refonte illustrée : carte « à faire maintenant », niveau, récompenses en images, hibou, navigation latérale.
import {AUJOURDHUI, enCours} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = lang => ({...enCours(), lang});

for (const lang of ['fr', 'ar'])
  test(`la carte « à faire maintenant » montre la prochaine mission (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    const carte = page.locator('#focus .focus');
    await expect(carte).toBeVisible();
    // la mémorisation est faite aujourd'hui : la prochaine est la révision
    await expect(carte.locator('[data-act="pan-go"]')).toHaveAttribute('data-id', 'j');
    await expect(carte.locator('small')).toHaveText(lang === 'fr' ? 'À faire maintenant' : 'المهمة التالية');
    await carte.locator('[data-act="pan-go"]').click();
    await expect(page.locator('#pan-j')).toBeInViewport();
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`l’écran Résultats montre le niveau et son avancement (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    const niveau = page.locator('#tr-lvl .lvl');
    await expect(niveau).toBeVisible();
    await expect(niveau.locator('small')).toContainText(lang === 'fr' ? 'Niveau' : 'المستوى');
    const maintenant = Number(await niveau.locator('[role="progressbar"]').getAttribute('aria-valuenow'));
    expect(maintenant).toBeGreaterThanOrEqual(0);
    expect(maintenant).toBeLessThan(25);
    expect(erreurs).toEqual([]);
  });

test('les récompenses ont une image, que le parent peut changer', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await onglet(page, 'tresor');
  // par défaut, le cadeau (une image) ; le nom du fichier garde son nom d'origine
  await expect(page.locator('#tr-rw .rw').first().locator('.rwi img')).toHaveAttribute('src', /cadeau/);
  await espaceParent(page, 'recompenses');
  await page.locator('#c-rw .rwic').first().click();
  await expect(async () => expect((await lire(page)).kids[0].rw.list[0].ic).toBe('trophy')).toPass();
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-rw .rw').first().locator('.rwi img')).toHaveAttribute('src', /trophee/);
});

test('les dessins vectoriels sont dans le sprite', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  const manquants = await page.evaluate(() =>
    ['cinema', 'bike', 'medal', 'heart'].filter(n => !document.getElementById('i-' + n)),
  );
  expect(manquants).toEqual([]);
});

test('tous les dessins proposés pour une récompense s’affichent, images comprises', async ({page}) => {
  const erreurs = await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'recompenses');
  const bouton = page.locator('#c-rw .rwic').first();
  const vus = new Set();
  for (let i = 0; i < 11; i++) {
    // les images à la demande ne se chargent que près de l'écran : on amène le bouton dans la page
    await bouton.scrollIntoViewIfNeeded();
    // une image doit être chargée ; un dessin vectoriel doit pointer vers un symbole qui existe
    await expect
      .poll(() =>
        bouton.locator('.ill').evaluate(el => {
          if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0 ? 'image' : '';
          const cible = el.querySelector('use').getAttribute('href');
          return document.querySelector(cible) ? 'vectoriel' : '';
        }),
      )
      .not.toBe('');
    vus.add(
      await bouton
        .locator('.ill')
        .evaluate(el => el.getAttribute('src') || el.querySelector('use').getAttribute('href')),
    );
    await bouton.click();
  }
  // onze dessins différents, un par choix
  expect(vus.size).toBe(11);
  expect(erreurs).toEqual([]);
});

test('le premier lancement accueille avec le hibou', async ({page}) => {
  const erreurs = await ouvrir(page);
  await expect(page.locator('#accueil [data-act="ac-enfant"] img')).toBeVisible();
  await page.click('[data-act="ac-enfant"]');
  await expect(page.locator('#sheet .obh .oh')).toBeVisible();
  expect(erreurs).toEqual([]);
});

for (const lang of ['fr', 'ar'])
  test(`grand écran : la navigation passe en colonne sur le côté (${lang})`, async ({page}) => {
    await ouvrir(page, jeu(lang));
    await page.setViewportSize({width: 1280, height: 800});
    const nav = await page.locator('.tabs').boundingBox();
    expect(nav.height).toBeGreaterThan(nav.width * 2);
    // du côté de la lecture : à gauche en français, à droite en arabe
    if (lang === 'fr') expect(nav.x).toBeLessThan(40);
    else expect(nav.x + nav.width).toBeGreaterThan(1240);
  });

for (const lang of ['fr', 'ar'])
  test(`les images sont dans les en-têtes des résultats, du jardin et de la sourate (${lang})`, async ({
    page,
  }) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'tresor');
    // l'étoile et la pièce des résultats sont des images
    await expect(page.locator('#v-tresor .trimg img')).toHaveCount(2);
    for (const vue of ['jardin', 'hashr']) {
      await onglet(page, vue);
      const image = page.locator(`#v-${vue} .mascotte img`);
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
      // l'image ne cache pas le titre
      const titre = await page.locator(`#v-${vue} .hi:visible`).boundingBox();
      const dessin = await image.boundingBox();
      const croise =
        titre.x < dessin.x + dessin.width &&
        dessin.x < titre.x + titre.width &&
        titre.y < dessin.y + dessin.height &&
        dessin.y < titre.y + titre.height;
      expect(croise).toBe(false);
    }
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`quand toutes les habitudes sont faites, un bravo avec le trophée apparaît (${lang})`, async ({
    page,
  }) => {
    const donnees = jeu(lang);
    const lignes = ['ha1', 'ha2', 'ha3', 'ha4'].map((h, i) => ({
      id: `habgot000${i}`,
      t: 'Habitude',
      k: '',
      n: 1,
      at: 1,
      h,
      jr: AUJOURDHUI,
    }));
    donnees.kids[0].ba = {req: [], got: lignes, conv: [], creq: []};
    const erreurs = await ouvrir(page, donnees);
    await onglet(page, 'habitudes');
    const bravo = page.locator('#ha-body .hbravo');
    await expect(bravo).toBeVisible();
    await expect(bravo.locator('img')).toBeVisible();
    await expect(bravo).toContainText(lang === 'fr' ? 'bravo' : 'أحسن');
    expect(erreurs).toEqual([]);
  });
