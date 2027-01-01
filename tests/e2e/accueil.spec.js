// Premier lancement : « Cet appareil est pour… », les enfants en haut, le parent en bas, puis la fiche et son code.
import {debutante} from '../fixtures/jeux.js';
import {choisirProgramme, composer, creerProfil, lire, onglet, ouvrir, versOnglet} from '../support/app.js';
import {connecter, enfants, ligne, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const TEXTES = {
  fr: {
    titre: 'Cet appareil est pour…',
    enfant: /Mes enfants\s*Ils notent ici leurs missions et gagnent des étoiles/,
    parent: /Moi, le parent\s*Suivre mes enfants à distance/,
    retour: 'Retour',
    manque: 'Choisissez un code parent à 4 chiffres.',
    court: 'Le code doit avoir 4 chiffres.',
    differents: 'Les deux codes ne sont pas identiques.',
  },
  ar: {
    titre: 'هذا الجهاز لـ…',
    enfant: /أطفالي\s*يسجّلون هنا مهامهم ويكسبون النجوم/,
    parent: /لي أنا، ولي الأمر\s*متابعة أطفالي عن بُعد/,
    retour: 'رجوع',
    manque: 'اختاروا رمز الوالدين من 4 أرقام.',
    court: 'يجب أن يتكوّن الرمز من 4 أرقام.',
    differents: 'الرمزان غير متطابقين.',
  },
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
      await expect(page.getByRole('heading', {name: t.titre})).toBeVisible();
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
      const milieu = await page.locator('#sht').evaluate(el => {
        const texte = document.createRange();
        texte.selectNodeContents(el);
        const {left, right} = texte.getBoundingClientRect();
        return (left + right) / 2;
      });
      expect(Math.abs(milieu - 195)).toBeLessThanOrEqual(1);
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

    test('fiche : sans les 4 chiffres saisis deux fois, rien ne s’enregistre et rien ne s’efface', async ({
      page,
    }) => {
      await premier(page, langue);
      await enfant(page).click();
      await page.fill('#ob-name', 'Enfant A');
      const valider = () => page.click('#ob button[type=submit]');
      const refus = async (message, champ) => {
        await valider();
        await expect(page.locator('#toast')).toHaveText(message);
        await expect(page.locator(champ)).toBeFocused();
        await expect(page.locator('#ob-name')).toHaveValue('Enfant A');
        expect(await lire(page)).toBeNull();
      };
      await refus(t.manque, '#ob-pin');
      await page.fill('#ob-pin', '12');
      await refus(t.court, '#ob-pin');
      await page.fill('#ob-pin', '4821');
      await refus(t.differents, '#ob-pin2');
      await page.fill('#ob-pin2', '4812');
      await refus(t.differents, '#ob-pin2');
      await expect(page.locator('#ob-pin')).toHaveValue('4821');
      await expect(page.locator('#ob-pin2')).toHaveValue('4812');
      expect(await deborde(page)).toBeLessThanOrEqual(0);
      await page.fill('#ob-pin2', '4821');
      await valider();
      await choisirProgramme(page);
      await expect(page.locator('#sheet')).toBeHidden();
      await onglet(page, 'aujourdhui');
      await versOnglet(page, 'parent');
      await composer(page, '4821');
      await expect(page.locator('#v-parent')).toBeVisible();
      expect((await lire(page)).pin).toBe('4821');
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

for (const [lang, largeur] of [
  ['fr', 390],
  ['ar', 390],
  ['fr', 360],
  ['ar', 360],
])
  test(`connexion : « Retour » en haut, et l’aide sur une seule ligne (${lang}, ${largeur} px)`, async ({
    page,
  }) => {
    await page.setViewportSize({width: largeur, height: 844});
    await page.goto('/index.html');
    await page.locator(`label:has([name="ob-lang"][value="${lang}"])`).click();
    await page.click('[data-act="fa-ouvrir"]');
    const boite = quoi => page.locator(`#fa-form ${quoi}`).boundingBox();
    const [retour, titre, oublie, code] = await Promise.all(
      ['[data-act="fa-retour"]', 'h2', '[data-act="fa-oublie"]', '[data-act="inv-entrer"]'].map(boite),
    );
    expect(retour.y + retour.height).toBeLessThanOrEqual(titre.y);
    const milieu = b => b.y + b.height / 2;
    expect(Math.abs(milieu(oublie) - milieu(code))).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
