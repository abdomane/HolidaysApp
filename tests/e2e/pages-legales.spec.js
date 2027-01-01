// Les deux pages demandées par Google Play : lisibles sans l'application, sans compte et sans JavaScript.
import {readFileSync} from 'node:fs';
import {expect, test} from '../support/test.js';

test.use({javaScriptEnabled: false, viewport: {width: 390, height: 844}});

for (const [fichier, fr, ar, mots] of [
  [
    'confidentialite',
    'Vos données et celles de vos enfants',
    'بياناتكم وبيانات أطفالكم',
    ['CNIL', 'Cloudflare'],
  ],
  ['suppression-compte', 'Supprimer un compte Zahrati', 'حذف حساب في تطبيق زهرتي', ['Supprimer mon compte']],
])
  test(`${fichier}.html se lit en français et en arabe`, async ({page}) => {
    await page.goto(`/${fichier}.html`);
    await expect(page.locator('#fr h2')).toHaveText(fr);
    await expect(page.locator('#ar h2')).toHaveText(ar);
    await expect(page.locator('#ar')).toHaveCSS('direction', 'rtl');
    for (const m of mots) await expect(page.locator('#fr')).toContainText(m);
    for (const l of ['fr', 'ar'])
      await expect(page.locator(`#${l} a[href^="mailto:"]`).first()).toHaveText('hello.zahrati@gmail.com');
    await expect(page.locator('#ar')).not.toContainText('Vous');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    expect(await page.locator('html').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    if (process.env.VUE) await page.screenshot({path: `${process.env.VUE}/${fichier}.png`, fullPage: true});
  });

test('elles ne sont pas dans le noyau hors connexion, et la version d’essai ne les fait pas indexer', () => {
  expect(readFileSync('dist-test/sw.js', 'utf8')).not.toMatch(
    /confidentialite\.html|suppression-compte\.html/,
  );
  expect(readFileSync('dist-essai/confidentialite.html', 'utf8')).toContain('noindex');
});
