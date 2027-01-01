// Le bas de page des parents, et « Mon compte » dans l'en-tête de leur téléphone. Rien de tout cela chez l'enfant.
import {grandeFamille} from '../fixtures/jeux.js';
import {espaceParent, fermer, onglet, ouvrir, rubrique} from '../support/app.js';
import {
  PARENT,
  connecter,
  enfants,
  ligne,
  ouvrirCompte,
  ouvrirEnfant,
  ouvrirMonCompte,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const RESEAUX = [
  'https://www.instagram.com/zahrati.app/',
  'https://www.tiktok.com/@zahrati.app',
  'https://www.youtube.com/@zahratiapp',
  'https://www.facebook.com/zahratiapp/',
];
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const photo = (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, fullPage: true, animations: 'disabled'});

async function verifierPied(pied) {
  await expect(pied).toBeVisible();
  await expect(pied.locator('[data-act="cf-ouvrir"]')).toBeVisible();
  await expect(pied.locator('a[href="mailto:hello.zahrati@gmail.com"]')).toBeVisible();
  const liens = pied.locator('li a');
  await expect(liens).toHaveText(['Instagram', 'TikTok', 'YouTube', 'Facebook']);
  expect(await liens.evaluateAll(l => l.map(a => a.href))).toEqual(RESEAUX);
  for (const a of await liens.all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(a.locator('bdi')).toHaveCount(1);
  }
}

for (const [lang, compte, gestes] of [
  ['fr', 'Mon compte', ['Changer mon mot de passe', 'Se déconnecter']],
  ['ar', 'حسابي', ['تغيير كلمة المرور', 'تسجيل الخروج']],
]) {
  test(`téléphone du parent : bas de page et « Mon compte » sur chaque écran (${lang})`, async ({page}) => {
    await serveurParent(page, {copies: enfants().map(k => ligne(k))});
    const erreurs = await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    const pied = page.locator('#sf-pied'),
      moi = page.locator('#sf-moi');
    await page.click('[data-act="fa-ouvrir"]');
    await verifierPied(pied);
    await expect(moi).toBeHidden(); // pas encore connecté
    await page.click('[data-act="fa-retour"]');
    await connecter(page);

    const verifier = async nom => {
      await verifierPied(pied);
      for (const largeur of [320, 390]) {
        await page.setViewportSize({width: largeur, height: 844});
        await expect(moi).toBeVisible();
        await expect(moi).toHaveAttribute('aria-label', compte);
        const b = await moi.boundingBox();
        expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
        expect(await deborde(page)).toBeLessThanOrEqual(0);
        await photo(page, `suivi-${nom}-${lang}-${largeur}`);
      }
    };
    await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
    await verifier('accueil');
    await ouvrirEnfant(page);
    await verifier('enfant');
    await ouvrirRubrique(page, 'jour');
    await verifier('rubrique');
    await page.click('#sf-ret');
    await page.click('#sf-ret');
    await ouvrirCompte(page);
    await verifier('compte');

    await ouvrirMonCompte(page);
    await expect(page.locator('#sht')).toHaveText(compte);
    await expect(page.locator('#mc-adr')).toHaveText(PARENT.email);
    await expect(page.locator('#shc .btn2')).toHaveText(gestes);
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/suivi-moi-${lang}.png`});
    await page.click('#shc [data-act="fa-mdp"]');
    await expect(page.locator('#mp-form')).toBeVisible();
    await page.keyboard.press('Escape');
    await ouvrirMonCompte(page);
    await page.click('#shc [data-act="fa-quit"]');
    await expect(moi).toBeVisible(); // la confirmation d'abord
    await page.click('[data-act="fa-quit-ok"]');
    await expect(page.locator('#v-suivi')).toBeHidden();
    expect(erreurs).toEqual([]);
  });

  test(`tablette : bas de page dans l'espace parent, rien chez l'enfant (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, {...grandeFamille(), lang});
    await fermer(page);
    const interdits = page.locator('a[href^="http"]:visible, .pied:visible, #sf-moi:visible');
    const pages = ['aujourdhui', 'habitudes', 'jardin', 'hashr', 'tresor', 'defis'];
    for (const vue of pages) {
      await onglet(page, vue);
      await expect(interdits).toHaveCount(0);
    }
    await page.setViewportSize({width: 390, height: 844});
    await espaceParent(page);
    await verifierPied(page.locator('#p-pied'));
    await photo(page, `parent-accueil-${lang}`);
    await rubrique(page, 'reglages');
    await verifierPied(page.locator('#p-pied'));
    await expect(page.locator('#c-set [data-act="cf-ouvrir"]')).toHaveCount(0);
    await expect(page.locator('#sf-moi')).toBeHidden();
    await photo(page, `parent-reglages-${lang}`);
    await page.click('#p-pied [data-act="cf-ouvrir"]');
    await expect(page.locator('#shc .cfd')).toBeVisible();
    await page.keyboard.press('Escape');
    // la tablette rendue aux enfants, plus rien
    await page
      .locator('#barre')
      .getByRole('button', {name: lang === 'fr' ? 'Rendre' : 'إعادة'})
      .click();
    await expect(page.locator('#v-parent')).toBeHidden();
    await expect(interdits).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });
}
