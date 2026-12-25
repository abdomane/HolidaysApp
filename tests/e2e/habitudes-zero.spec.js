// Habitude à 0 pièce d'or : à l'écran, ni « +0 pièce », ni promesse de pièces ; la validation tient.
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {connecter, ligne, ouvrirEnfant, ouvrirRubrique, serveurParent} from '../support/serveur-parent.js';

const HABITUDES = [
  {id: 'ha1', k: 'lit', t: 'Faire mon lit', c: 0, i: '🛏️'},
  {id: 'ha2', k: 'dents', t: 'Me brosser les dents', c: 2, i: '🪥'},
];
const jeu = (lang, liste = HABITUDES) => ({
  ...famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}, ha: {list: liste}})]),
  lang,
});
const sansPiece = liste => liste.map(h => ({...h, c: 0}));
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});

const TEXTES = {
  fr: {
    certaines: 'Certaines te donnent aussi des pièces d’or',
    aucune: 'Papa ou Maman valide les habitudes que tu as cochées.',
    sans: 'sans pièce',
    validee: 'Validée',
    une: 'Habitude validée',
    notee: 'C’est noté.',
    fiche: 'Une habitude faite : colorie sa pièce d’or ou son rond.',
    ficheSans: 'Une habitude faite : colorie son rond.',
  },
  ar: {
    certaines: 'بعضها يمنحك عملات ذهبية أيضًا',
    aucune: 'يؤكّد بابا أو ماما العادات التي وضعت عليها علامة.',
    sans: 'بدون عملات',
    validee: 'مؤكَّدة',
    une: 'تم تأكيد العادة',
    notee: 'تم الحفظ.',
    fiche: 'ولكل عادة منجزة نلوّن عملتها الذهبية أو دائرتها.',
    ficheSans: 'ولكل عادة منجزة نلوّن دائرتها.',
  },
};

for (const [lang, T] of Object.entries(TEXTES)) {
  test(`cocher, tout valider, recharger : validée sans « +0 » (${lang})`, async ({page}) => {
    const erreurs = await ouvrir(page, jeu(lang));
    await onglet(page, 'habitudes');
    const rangs = page.locator('#ha-body .hr');
    await expect(page.locator('#ha-body .note')).toContainText(T.certaines);
    await expect(page.locator('#ha-body')).not.toContainText('+0');
    await rangs.nth(0).locator('.hk').click();
    await rangs.nth(1).locator('.hk').click();
    await photo(page, `habitude-zero-cochee-${lang}`);
    await espaceParent(page, 'recompenses');
    await expect(page.locator('#c-pcreq')).toContainText(T.sans);
    await page.click('#c-pcreq [data-act="ha-valid-all"]');
    await expect(page.locator('#c-pcreq')).toHaveCount(0);
    await onglet(page, 'tresor');
    await expect(page.locator('#tr-pc .pcn b')).toHaveText('2');
    await expect(page.locator('#tr-ba')).not.toContainText('+0');
    await page.reload();
    await onglet(page, 'habitudes');
    await expect(rangs.nth(0)).toHaveClass(/validee/);
    await expect(rangs.nth(0).locator('small')).toHaveText(T.validee);
    await expect(page.locator('#ha-body')).not.toContainText('+0');
    await photo(page, `habitude-zero-validee-${lang}`);
    expect(erreurs).toEqual([]);
  });

  test(`valider une seule habitude à 0 pièce (${lang})`, async ({page}) => {
    await ouvrir(page, jeu(lang));
    await onglet(page, 'habitudes');
    await page.locator('#ha-body .hr').first().locator('.hk').click();
    await espaceParent(page, 'recompenses');
    await page.click('#c-pcreq [data-act="ha-valid"]');
    await expect(page.locator('#toast')).toHaveText(T.une);
    await expect
      .poll(async () => (await lire(page)).kids[0].ba.got.map(x => [x.h, x.n]))
      .toEqual([['ha1', 0]]);
  });

  test(`toutes à 0 pièce : aucune promesse, et un jour passé se note (${lang})`, async ({page}) => {
    await ouvrir(page, jeu(lang, sansPiece(HABITUDES)));
    await onglet(page, 'habitudes');
    await expect(page.locator('#ha-body .note')).toHaveText(T.aucune);
    await photo(page, `habitude-zero-aucune-${lang}`);
    await espaceParent(page, 'recompenses');
    await page.click('#c-ha [data-act="ha-jour"]');
    await expect(page.locator('#hj-l')).not.toContainText('(');
    await page.locator('#hj-l input').first().check();
    await page.click('[data-act="ha-jour-ok"]');
    await expect(page.locator('#hj-r')).toHaveText(T.notee);
    await expect
      .poll(async () => (await lire(page)).kids[0].ba.got.map(x => [x.h, x.n]))
      .toEqual([['ha1', 0]]);
  });

  for (const [cas, liste, attendu] of [
    ['certaines', HABITUDES, T.fiche],
    ['aucune', sansPiece(HABITUDES), T.ficheSans],
  ])
    test(`la feuille imprimée, pièces pour ${cas} habitude : la consigne le dit (${lang})`, async ({
      page,
    }) => {
      await ouvrir(page, jeu(lang, liste));
      await espaceParent(page, 'plans');
      await page.click('[data-act="fiche"]');
      await expect(page.locator('.fp .fnote').first()).toContainText(attendu);
    });
}

test('le parent descend une habitude à 0 pièce sur la tablette, pas en dessous', async ({page}) => {
  await ouvrir(page, jeu('fr'));
  await espaceParent(page, 'recompenses');
  const rang = page.locator('#c-ha .prw').nth(1);
  const clic = v => rang.locator(`[data-act="ha-c"][data-v="${v}"]`).click();
  for (let i = 0; i < 3; i++) await clic(-1);
  await expect(rang.locator('output')).toHaveText('0');
  await expect.poll(async () => (await lire(page)).kids[0].ha.list[1].c).toBe(0);
  await clic(1);
  await expect(rang.locator('output')).toHaveText('1');
});

for (const lang of ['fr', 'ar'])
  test(`sur le téléphone, une habitude à 0 pièce attend « sans pièce » (${lang})`, async ({page}) => {
    const attente = {id: 'habit001', t: 'Faire mon lit', k: 'lit', c: 0, at: 1, h: 'ha1', jr: jour(24)};
    const k = enfant('k1', 'Enfant A', {ha: {list: HABITUDES}, ba: {list: [], req: [attente], got: []}});
    const etat = {copies: [ligne(k)]};
    await serveurParent(page, etat);
    const erreurs = await ouvrir(page);
    if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
    await connecter(page);
    await ouvrirEnfant(page);
    const demande = page.locator('#sf-body li[data-type="habitude"]');
    await expect(demande.locator('b')).toHaveText(TEXTES[lang].sans);
    await ouvrirRubrique(page, 'habitudes');
    await expect(page.locator('#sf-body .sfc li').first().locator('b')).toHaveText(TEXTES[lang].sans);
    await photo(page, `habitude-zero-telephone-${lang}`);
    await page.locator('#sf-body li[data-type="habitude"] [data-v="accepter"]').click();
    await expect
      .poll(() => (etat.demandes || []).map(d => [d.type, d.cible_id, d.pieces]))
      .toEqual([['habitude', 'habit001', undefined]]);
    expect(erreurs).toEqual([]);
  });

test('le téléphone descend une habitude à 0 pièce', async ({page}) => {
  const k = enfant('k1', 'Enfant A', {ha: {list: HABITUDES}, ba: {list: [], req: [], got: []}});
  const etat = {copies: [ligne(k)]};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  await connecter(page);
  await ouvrirEnfant(page);
  await ouvrirRubrique(page, 'habitudes');
  await page.locator('#sf-body [data-act="fa-el"]').nth(1).click();
  const moins = page.locator('[data-act="fa-el-c"][data-v="-1"]');
  await moins.click();
  await moins.click();
  await expect(page.locator('#el-c')).toHaveAttribute('data-c', '0');
  await expect(page.locator('#el-c')).toHaveText('sans pièce');
  await moins.click();
  await expect(page.locator('#el-c')).toHaveAttribute('data-c', '0');
  await page.click('#el-form button[type=submit]');
  await expect.poll(() => etat.reglages.lignes.map(l => [l.local_id, l.contenu.c])).toEqual([['ha2', 0]]);
  expect(erreurs).toEqual([]);
});
