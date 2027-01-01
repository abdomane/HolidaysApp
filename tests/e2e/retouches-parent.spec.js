// Retouches de l'audit côté parent : « À valider » se distingue de « Validée » et mène à la réponse (10) ; les
// sourates pas encore révisées se résument à un nombre, avec leur liste à ouvrir (11).
import {enfant, famille, jour} from '../fixtures/jeux.js';
import {espaceParent, ouvrir} from '../support/app.js';
import {
  connecter,
  enfants,
  ligne,
  ouvrirEnfant,
  ouvrirRubrique,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const COCHE = 'path[d^="M5 12.6"]';
const MOTS = {
  fr: {
    noms: ['Enfant A', 'Enfant B'],
    aValider: 'À valider',
    validee: 'Validée',
    pasEncore: 'Pas encore',
    envoyee: 'Validée, en attente de la tablette',
    repondre: 'Répondre',
    valider: 'Valider : Faire mon lit',
    reste: /^34 sourates pas encore révisées$/,
    voir: 'Voir la liste',
    sourate: 'Kawthar',
  },
  ar: {
    noms: ['سلمى', 'يونس'],
    aValider: 'بانتظار التأكيد',
    validee: 'مؤكَّدة',
    pasEncore: 'ليس بعد',
    envoyee: 'مؤكَّدة، بانتظار اللوحة',
    repondre: 'الردّ',
    valider: 'تأكيد: ترتيب سريري',
    reste: /^لم تتم مراجعتها بعد: 34 سورة$/,
    voir: 'عرض القائمة',
    sourate: 'الكوثر',
  },
};
const photo = (page, nom) =>
  process.env.VUE ? page.screenshot({path: `${process.env.VUE}/${nom}.png`, fullPage: true}) : undefined;

async function suivre(page, lang, etat = {}) {
  await serveurParent(page, {copies: enfants(MOTS[lang].noms).map(k => ligne(k)), ...etat});
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirEnfant(page);
  return erreurs;
}

for (const lang of ['fr', 'ar']) {
  const T = MOTS[lang];

  test(`${lang} : une habitude à valider a son symbole et mène à la réponse`, async ({page}) => {
    const erreurs = await suivre(page, lang);
    await ouvrirRubrique(page, 'jour');
    const rangs = page.locator('#sf-body .sfl').nth(1).locator('li');
    await expect(rangs.locator('small')).toHaveText([T.aValider, T.validee, T.pasEncore]);
    await expect(rangs.nth(0).locator('svg')).toHaveCount(1);
    await expect(rangs.nth(0).locator(COCHE)).toHaveCount(0);
    await expect(rangs.nth(1).locator(COCHE)).toHaveCount(1);
    await expect(rangs.nth(2).locator('svg')).toHaveCount(0);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `10-jour-${lang}`);

    await page.getByRole('button', {name: T.repondre, exact: true}).click();
    await page.getByRole('button', {name: T.valider}).click();
    await expect(page.locator('#sf-body .sfa')).toContainText(T.envoyee);
    // la réponse est partie : l'habitude attend la tablette, il n'y a plus rien à répondre
    await page.goBack();
    await ouvrirRubrique(page, 'jour');
    await expect(rangs.nth(0).locator('small')).toHaveText(T.envoyee);
    await expect(rangs.nth(0).locator(COCHE)).toHaveCount(0);
    await expect(page.getByRole('button', {name: T.repondre, exact: true})).toHaveCount(0);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `10-jour-repondu-${lang}`);
    expect(erreurs).toEqual([]);
  });

  test(`${lang} : les sourates pas encore révisées, un nombre puis la liste`, async ({page}) => {
    const erreurs = await suivre(page, lang);
    await ouvrirRubrique(page, 'bilan');
    const carte = page.locator('#c-bil');
    const liste = carte.locator('#b-reste');
    await expect(carte.getByText(T.reste)).toBeVisible();
    await expect(liste.locator('p')).toBeHidden();
    await photo(page, `11-bilan-${lang}`);
    await liste.getByText(T.voir).click();
    await expect(liste.locator('p')).toContainText(T.sourate);
    expect((await liste.locator('p').textContent()).split(/[,،]/)).toHaveLength(34);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `11-bilan-ouvert-${lang}`);
    // une nouvelle lecture redessine l'écran sans refermer la liste
    await page.click('#sf-lire');
    await expect(page.locator('#sf-lire')).toBeEnabled();
    await expect(liste.locator('p')).toBeVisible();
    expect(erreurs).toEqual([]);
  });

  test(`${lang} : le bilan de la tablette replie aussi la liste`, async ({page}) => {
    await ouvrir(page, famille(enfants(T.noms), {lang}));
    await espaceParent(page, 'bilan');
    await expect(page.locator('#c-bil').getByText(T.reste)).toBeVisible();
    await expect(page.locator('#b-reste p')).toBeHidden();
    await page.locator('#b-reste').getByText(T.voir).click();
    await expect(page.locator('#b-reste p')).toContainText(T.sourate);
  });
}

test('une tablette retirée n’offre pas de réponse', async ({page}) => {
  await suivre(page, 'fr', {relies: []});
  await ouvrirRubrique(page, 'jour');
  await expect(page.locator('#sf-body .sfl .attend small')).toHaveText('À valider');
  await expect(page.getByRole('button', {name: 'Répondre', exact: true})).toHaveCount(0);
});

for (const [lang, ligne] of [
  ['fr', /23 .*Le lion, La lune$/],
  ['ar', /23 .*الأسد، القمر$/],
])
  test(`bilan : une seule date par jour pour les histoires (${lang})`, async ({page}) => {
    const titres = lang === 'fr' ? ['Le lion', 'La lune'] : ['الأسد', 'القمر'];
    const l = titres.map(t => ({t, at: 1}));
    const jours = {[jour(22)]: {l: [l[0]]}, [jour(23)]: {l}};
    await ouvrir(page, famille([enfant('k1', 'Enfant A', {jours})], {lang}));
    await espaceParent(page, 'bilan');
    const lignes = page.locator('#c-bil .bl').first().locator('li');
    await expect(lignes).toHaveCount(2);
    await expect(lignes.nth(1)).toHaveText(ligne);
  });
