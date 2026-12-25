// Premier lancement : l'écran coupé en deux, « enfant » en haut, « parent » en bas.
import {expect, test} from '@playwright/test';
import {debutante} from '../fixtures/jeux.js';
import {creerProfil, lire, ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';

const TEXTES = {
  fr: {
    enfant: /Je suis un enfant\s*Touche ici/,
    parent: /Je suis un parent\s*Suivre mes enfants/,
    retour: 'Retour',
  },
  ar: {enfant: /أنا طفل\s*المس هنا/, parent: /أنا من الوالدين\s*متابعة أطفالي/, retour: 'رجوع'},
};
const enfant = page => page.locator('[data-act="ac-enfant"]');
const parent = page => page.locator('#accueil [data-act="fa-ouvrir"]');
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function premier(page, langue) {
  const erreurs = await ouvrir(page);
  if (langue === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await expect(page.locator('#accueil')).toBeVisible();
  return erreurs;
}
async function auChoix(page) {
  await expect(page.locator('#accueil')).toBeVisible();
  await expect(page.locator('#ob, #fa-form')).toBeHidden();
}

for (const langue of ['fr', 'ar'])
  test.describe(langue, () => {
    const t = TEXTES[langue];

    test('deux grands boutons : l’enfant sur deux tiers, le parent sur un tiers', async ({page}) => {
      const erreurs = await premier(page, langue);
      await expect(page.locator('html')).toHaveAttribute('dir', langue === 'ar' ? 'rtl' : 'ltr');
      await expect(enfant(page)).toHaveText(t.enfant);
      await expect(parent(page)).toHaveText(t.parent);
      // la fenêtre monte en s'ouvrant : on mesure une fois arrivée
      await page.locator('#sheet .sh').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
      const [h, b] = await Promise.all([enfant(page).boundingBox(), parent(page).boundingBox()]);
      expect(h.width).toBe(390);
      expect(b.width).toBe(390);
      expect(h.height / b.height).toBeGreaterThan(1.6);
      expect(b.y + b.height).toBeCloseTo(844, 0);
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      await expect(page.locator('#shx')).toBeHidden();
      await page.keyboard.press('Escape');
      await auChoix(page);
      expect(erreurs).toEqual([]);
    });

    test('enfant : la fiche sans lien parent, « Retour » ramène au choix et garde la saisie', async ({
      page,
    }) => {
      await premier(page, langue);
      await enfant(page).click();
      await expect(page.locator('#ob')).toBeVisible();
      await expect(page.locator('#shc [data-act="fa-ouvrir"]')).toHaveCount(0);
      await page.fill('#ob-name', 'Enfant A');
      await page.getByRole('button', {name: t.retour, exact: true}).click();
      await auChoix(page);
      await enfant(page).click();
      await expect(page.locator('#ob-name')).toHaveValue('Enfant A');
      await page.goBack(); // le bouton retour du téléphone
      await auChoix(page);
      await page.goForward();
      await expect(page.locator('#ob-name')).toHaveValue('Enfant A');
    });

    test('parent : la connexion, « Retour » et le retour du téléphone ramènent au choix', async ({page}) => {
      await serveurParent(page, {copies: []});
      await premier(page, langue);
      await parent(page).click();
      await expect(page.locator('#fa-form')).toBeVisible();
      await page.locator('#fa-form [data-act="fa-retour"]').click();
      await auChoix(page);
      await parent(page).click();
      await expect(page.locator('#fa-form')).toBeVisible();
      await page.goBack();
      await auChoix(page);
      await expect(page.locator('#v-suivi')).toBeHidden();
    });
  });

test('après la fiche, l’appareil s’ouvre directement, sans « retour » vers le choix', async ({page}) => {
  await ouvrir(page);
  await creerProfil(page);
  expect((await lire(page)).kids[0].s.name).toBe('Enfant A');
  await page.reload();
  await expect(page.locator('#v-aujourdhui')).toBeVisible();
  await expect(page.locator('#accueil')).toBeHidden();
  await page.goBack(); // il n'y a plus rien derrière : on quitte l'application
  expect(page.url()).toBe('about:blank');
});

test('un appareil qui a déjà un enfant s’ouvre comme avant', async ({page}) => {
  await ouvrir(page, debutante());
  await expect(page.locator('#v-aujourdhui')).toBeVisible();
  await expect(page.locator('#accueil')).toHaveCount(0);
});

test('un parent déjà connecté retrouve ses enfants, sans écran de choix', async ({page}) => {
  await serveurParent(page, {copies: enfants().map(k => ligne(k))});
  await ouvrir(page);
  await connecter(page);
  await expect(page.locator('#sf-body .sfk').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('#sf-body .sfk').first()).toBeVisible();
  await expect(page.locator('#accueil')).toBeHidden();
});
