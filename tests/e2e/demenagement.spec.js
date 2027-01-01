// L'ancienne adresse (GitHub Pages) : elle aide à emporter les données vers zahrati.app.
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent} from '../support/app.js';
import {fichierPublie} from '../support/publie.js';
import {expect, test} from '../support/test.js';

const ANCIENNE = 'https://abdomane.github.io';
const NOUVELLE = 'https://zahrati.app';
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}});

// un test court finit parfois pendant qu'une image est encore servie : cette demande tardive ne compte pas
test.afterEach(({page}) => page.unrouteAll({behavior: 'ignoreErrors'}));

/* Sert la version publiée aux deux adresses ; rien ne part vers Supabase. */
async function visiter(page, adresse, donnees) {
  await page.route('https://*.supabase.co/**', route => route.abort());
  for (const hote of [ANCIENNE, NOUVELLE])
    await page.route(`${hote}/**`, async route => {
      const reponse = await fichierPublie('dist-test', route.request().url());
      /* GitHub Pages n'envoie pas les en-têtes de sécurité : l'ancienne adresse n'en a pas */
      await route.fulfill(hote === ANCIENNE ? {...reponse, headers: {}} : reponse);
    });
  if (donnees)
    await page.addInitScript(d => localStorage.setItem('mesVacances.v2', d), JSON.stringify(donnees));
  await page.goto(adresse);
}

for (const [lang, titre] of [
  ['fr', 'L’application a déménagé'],
  ['ar', 'انتقل التطبيق إلى عنوان جديد'],
])
  test(`avec un enfant, l’ancienne adresse garde ses données et explique le déménagement (${lang})`, async ({
    page,
  }) => {
    await visiter(page, `${ANCIENNE}/`, famille([enfant('k1', 'Enfant A')], {lang}));
    await expect(page.locator('#v-aujourdhui')).toBeVisible();
    await expect(page.locator('#c-dem')).toBeHidden(); // l'enfant ne voit rien
    await espaceParent(page);
    const carte = page.locator('#c-dem');
    await expect(carte.locator('h2')).toHaveText(titre);
    await expect(carte.locator('a').first()).toHaveAttribute('href', `${NOUVELLE}/`);
    await expect(carte.locator('[data-act="bk-copy"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/demenagement-${lang}.png`, fullPage: true});
  });

test('sans enfant, l’ancienne adresse mène à la nouvelle, avec le lien reçu', async ({page}) => {
  await visiter(page, `${ANCIENNE}/#confidentialite`);
  await expect.poll(() => new URL(page.url()).origin).toBe(NOUVELLE);
  await expect(page.locator('#sheet h2').first()).toHaveText('Vos données et celles de vos enfants'); // l'écran demandé par le lien
});

test('des données illisibles ne sont pas abandonnées à l’ancienne adresse', async ({page}) => {
  await visiter(page, `${ANCIENNE}/`, 'abîmé');
  await expect(page.locator('#alerte')).toBeVisible();
  expect(new URL(page.url()).origin).toBe(ANCIENNE);
});

test('la nouvelle adresse ne parle pas de déménagement', async ({page}) => {
  await visiter(page, `${NOUVELLE}/`, famille([enfant('k1', 'Enfant A')]));
  await espaceParent(page);
  await expect(page.locator('#c-dem')).toHaveCount(0);
});
