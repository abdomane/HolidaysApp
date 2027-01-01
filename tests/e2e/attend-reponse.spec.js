// À l'ouverture de l'espace parent : les demandes de tous les enfants, et la réponse va au bon enfant.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, fermer, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const T = {
  fr: {titre: 'Attend votre réponse', attente: 'En attente de Papa ou Maman', valide: 'Papa ou Maman valide'},
  ar: {titre: 'بانتظار ردّكم', attente: 'بانتظار بابا أو ماما', valide: 'بابا أو ماما يؤكّد'},
};
/* Les mêmes identifiants chez les deux enfants : seul l'enfant porté par le bouton les distingue. */
const demandeur = (id, nom) => {
  const k = enfant(id, nom, {jours: {[jour(19)]: journee()}, bonus: 10});
  k.rw.req = [{id: 'qrecomp1', rid: 'r1', k: '', t: 'Dessert', c: 6, at: 1}];
  k.ba = {
    req: [
      {id: 'qaction1', t: 'Aider', k: '', c: 2, note: '', at: 1},
      {id: 'qhabit01', t: 'Faire mon lit', k: 'lit', c: 1, note: '', at: 1, h: 'h1', jr: jour(23)},
      {id: 'qhabit02', t: 'Boire de l’eau', k: 'eau', c: 1, note: '', at: 1, h: 'h2', jr: jour(23)},
    ],
    got: [{id: 'gain0001', t: 'Lire', k: '', n: 8, at: 1}],
    conv: [],
    creq: [{id: 'qpieces1', p: 4, at: 1}],
  };
  return k;
};
const deux = lang => famille([demandeur('k1', 'Enfant A'), demandeur('k2', 'Enfant B')], {lang});

for (const lang of ['fr', 'ar'])
  test(`les demandes de tous les enfants, et la réponse au bon enfant (${lang})`, async ({page}) => {
    const donnees = deux(lang);
    const erreurs = await ouvrir(page, donnees);
    await page.locator('.kid').first().click();
    await page.setViewportSize({width: 390, height: 844});
    await espaceParent(page, '');
    const carte = page.locator('#attend');
    await expect(carte.locator('h2')).toHaveText(T[lang].titre);
    await expect(carte.locator('h3')).toHaveText(['Enfant A', 'Enfant B']);
    await expect(carte.locator('.preq')).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/attend-${lang}.png`, fullPage: true});
    const b = acte => carte.locator(`[data-act="${acte}"][data-kid="k2"]`);
    const avant = structuredClone((await lire(page)).kids[0]);
    await b('rw-grant').click();
    await b('ba-valid').click();
    await page.click('#shc [data-act="ba-grant"][data-n="3"]');
    await b('pc-grant').click();
    await b('ha-valid').first().click();
    await b('ha-refuse').click();
    await expect(carte.locator('h3')).toHaveText(['Enfant A']); // plus rien pour le second
    await expect.poll(async () => (await lire(page)).kids[1].ba.req).toEqual([]);
    const {kids, cur} = await lire(page);
    expect(cur).toBe('k1'); // l'enfant affiché n'a pas changé
    for (const cle of ['rw', 'ba', 'bonus', 'd']) expect(kids[0][cle]).toEqual(avant[cle]);
    expect(kids[1].rw.got).toMatchObject([{id: 'qrecomp1', c: 6}]);
    expect(kids[1].ba.got.map(x => x.n)).toEqual([8, 3, 1]);
    expect(kids[1].ba.conv).toMatchObject([{id: 'qpieces1', p: 4}]);
    // la réponse aux demandes de l'enfant affiché, depuis la même carte
    const a = acte => carte.locator(`[data-act="${acte}"][data-kid="k1"]`);
    await a('rw-refuse').click();
    await a('pc-refuse').click();
    await a('ba-grant').click();
    await a('ha-valid-all').click();
    await expect(carte).toBeEmpty();
    await expect.poll(async () => (await lire(page)).kids[0].ba.got.map(x => x.n)).toEqual([8, 1, 1]);
    expect((await lire(page)).kids[0].rw).toMatchObject({req: [], got: []});
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`chez l’enfant : en attente, sans bouton du parent (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, famille([demandeur('k1', 'Enfant A')], {lang}));
    await fermer(page);
    await page.setViewportSize({width: 390, height: 844});
    const interdits = '-ok -grant -valid -valid-all -refuse'
      .split(' ')
      .map(x => `main [data-act$="${x}"]:not([data-act="h-ok"]):visible`);
    for (const vue of ['aujourdhui', 'habitudes', 'jardin', 'tresor']) {
      await onglet(page, vue);
      await expect(page.locator(interdits.join())).toHaveCount(0);
    }
    for (const zone of ['#tr-pc', '#tr-ba']) await expect(page.locator(zone)).toContainText(T[lang].attente);
    await expect(page.locator('#v-tresor .wrap')).not.toContainText(T[lang].valide);
    await page.click('#tr-o2');
    await expect(page.locator('#tr-rw')).toContainText(T[lang].attente);
    await expect(page.locator(interdits.join())).toHaveCount(0);
    if (process.env.VUE)
      await page.screenshot({path: `${process.env.VUE}/attente-${lang}.png`, fullPage: true});
    expect(erreurs).toEqual([]);
  });

for (const lang of ['fr', 'ar'])
  test(`grand écran : une seule demande courte remplit sa colonne (${lang})`, async ({page}) => {
    const k = enfant('k1', 'Enfant A');
    k.rw.req = [{id: 'qrecomp1', rid: 'r1', k: '', t: 'Jus', c: 6, at: 1}];
    await ouvrir(page, famille([k], {lang}));
    await page.setViewportSize({width: 1024, height: 768});
    await espaceParent(page, '');
    await expect(page.locator('#attend .preq')).toHaveCount(1);
    const m = await page.evaluate(() => {
      const $ = s => document.querySelector(s),
        accueil = $('#v-parent');
      // deux avis courts : ils occupent toute la largeur, comme la carte occupe sa colonne
      for (const s of ['#demenagement', '#avis-code']) $(s).innerHTML = '<div class="card jaune">x</div>';
      const cadre = accueil.getBoundingClientRect(),
        rtl = document.documentElement.dir === 'rtl',
        debut = r => Math.round(rtl ? cadre.right - r.right : r.left - cadre.left),
        r = s => $(s).getBoundingClientRect();
      return {
        colonne: parseFloat(getComputedStyle(accueil).gridTemplateColumns),
        cadre: cadre.width,
        attend: r('#attend').width,
        avis: ['#demenagement', '#avis-code'].map(s => r(s).width),
        debuts: ['#attend .card', '#avis-code .card', '#demenagement .card'].map(s => debut(r(s))),
        marge: Math.round(parseFloat(getComputedStyle($('#attend')).paddingInlineStart)),
      };
    });
    expect(m.attend).toBeCloseTo(m.colonne, 0);
    for (const largeur of m.avis) expect(largeur).toBeCloseTo(m.cadre, 0);
    expect(m.debuts).toEqual([m.marge, m.marge, m.marge]);
  });

test('sans demande, pas de carte', async ({page}) => {
  await ouvrir(page, famille([enfant('k1', 'Enfant A')]));
  await espaceParent(page, '');
  await expect(page.locator('#attend')).toBeEmpty();
});
