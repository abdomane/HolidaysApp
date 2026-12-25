// Chaque retour à l'espace parent montre la liste des rubriques, et non la dernière ouverte.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, onglet, ouvrir} from '../support/app.js';
import {
  connecter,
  enfants,
  ligne,
  ouvrirEnfant,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';

const jeu = lang => ({...famille([enfant('k1', 'Enfant A')]), lang});
const menu = async page => {
  await expect(page.locator('#pnav')).toBeVisible();
  await expect(page.locator('#pbody .card')).toHaveCount(0);
  await expect(page.locator('#pnav [aria-current="page"]')).toHaveCount(0);
};

for (const lang of ['fr', 'ar']) {
  test(`appareil de l’enfant : au retour, la liste des rubriques (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await espaceParent(page, 'defis');
    await onglet(page, 'aujourdhui');
    await espaceParent(page, null);
    await menu(page);
    expect(erreurs).toEqual([]);
  });
}

test('grand écran : au retour, la première rubrique et non la dernière', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await page.setViewportSize({width: 1280, height: 800});
  await espaceParent(page, 'reglages');
  await onglet(page, 'aujourdhui');
  await espaceParent(page, null);
  await expect(page.locator('#pnav [data-v="enfants"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#c-set')).toHaveCount(0);
});

/* Le téléphone d'un parent : on revient sur la page de l'enfant, qui liste ses rubriques. */
const NOMS = {fr: 'Vos enfants', ar: 'أطفالكم'};
async function dansUneRubrique(page, lang) {
  await serveurParent(page, {copies: enfants().map(k => ligne(k))});
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'habitudes');
  await expect(page.locator('#sf-s')).toHaveText('Enfant A');
  return erreurs;
}
/* L'application quitte l'écran puis y revient. */
const revenir = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const chezLEnfant = async page => {
  await expect(page.locator('#sf-h')).toHaveText('Enfant A');
  await expect(page.locator('#sf-body [data-act="fa-rub"][data-v="habitudes"]')).toBeVisible();
};

for (const lang of ['fr', 'ar']) {
  test(`téléphone : au retour dans l’application, la liste des rubriques de l’enfant (${lang})`, async ({
    page,
  }) => {
    const erreurs = await dansUneRubrique(page, lang);
    await revenir(page);
    await chezLEnfant(page);
    // un seul « retour » ramène aux enfants : la rubrique quittée ne reste pas dans l'historique
    await page.goBack();
    await expect(page.locator('#sf-h')).toHaveText(NOMS[lang]);
    expect(erreurs).toEqual([]);
  });

  test(`téléphone : à la réouverture, la liste des rubriques de l’enfant (${lang})`, async ({page}) => {
    await dansUneRubrique(page, lang);
    await page.reload();
    await chezLEnfant(page);
    await page.goBack();
    await expect(page.locator('#sf-h')).toHaveText(NOMS[lang]);
  });
}

test('téléphone : une fenêtre ouverte, avec ce qui est en train d’être écrit, reste en place', async ({
  page,
}) => {
  await dansUneRubrique(page, 'fr');
  await page.locator('#sf-body [data-act="fa-el"]').first().click();
  await page.locator('#sheet input.in').first().fill('Arroser les plantes');
  await revenir(page);
  await expect(page.locator('#sheet input.in').first()).toHaveValue('Arroser les plantes');
  await expect(page.locator('#sf-s')).toHaveText('Enfant A');
});
