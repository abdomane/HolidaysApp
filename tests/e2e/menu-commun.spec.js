// Un parent retrouve les mêmes rubriques, dans le même ordre, sur la tablette et sur son téléphone.
import {enfant, famille} from '../fixtures/jeux.js';
import {espaceParent, ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, ouvrirEnfant, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const NOMS = {
  fr: ['Plans et programme', 'Récompenses', 'Habitudes', 'Bonnes actions', 'Malus et défis', 'Bilan'],
  ar: ['الخطط والبرنامج', 'المكافآت', 'العادات', 'الأعمال الطيبة', 'الخصومات والتحديات', 'الحصيلة'],
};
const JOUR = {fr: 'Aujourd’hui', ar: 'اليوم'};
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const lang of ['fr', 'ar']) {
  test(`tablette : la famille, les rubriques de l’enfant, puis l’appareil (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await ouvrir(page, {...famille([enfant('k1', 'Enfant A')]), lang});
    await espaceParent(page, null);
    await page.click('#pnav .pkc');
    const noms = await page.locator('#pnav button span').allInnerTexts();
    expect(noms).toEqual(NOMS[lang]);
    await expect(page.locator('#pnav .pgn').first()).toHaveText('Enfant A');
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `menu-tablette-${lang}`);
  });

  test(`téléphone : « Aujourd’hui », puis les mêmes rubriques (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await serveurParent(page, {copies: enfants().map(k => ligne(k))});
    await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    await ouvrirEnfant(page, 0);
    const boutons = page.locator('.sfnav [data-act="fa-rub"] > span');
    const noms = await boutons.evaluateAll(l => l.map(e => e.firstChild.textContent));
    expect(noms).toEqual([JOUR[lang], ...NOMS[lang]]);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `menu-telephone-${lang}`);
  });
}
