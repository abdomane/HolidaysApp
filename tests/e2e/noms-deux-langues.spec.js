// Les noms saisis par le parent ont une version française et une version arabe, avec traduction proposée.
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {changerLangue, espaceParent, lire, onglet, ouvrir} from '../support/app.js';
import {expect, test} from '../support/test.js';

const jeu = () => famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}})]);
const traduction = (page, texte, statut = 200) =>
  page.route('https://api.mymemory.translated.net/**', route => {
    const q = new URL(route.request().url());
    page.demandes = [
      ...(page.demandes || []),
      q.searchParams.get('langpair') + '|' + q.searchParams.get('q'),
    ];
    return route.fulfill({
      contentType: 'application/json',
      headers: {'access-control-allow-origin': '*'},
      body: JSON.stringify({responseData: {translatedText: texte}, responseStatus: statut}),
    });
  });

test('une récompense écrite dans les deux langues suit la langue de l’écran', async ({page}) => {
  const erreurs = await ouvrir(page, jeu());
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="rw-add"]');
  const ligne = page.locator('#c-rw .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="t"]').fill('Glace');
  await ligne.locator('[data-lg="a"]').fill('مثلجات');
  await expect
    .poll(async () => (await lire(page)).kids[0].rw.list.at(-1))
    .toMatchObject({t: 'Glace', a: 'مثلجات'});
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-rw')).toContainText('Glace');
  await onglet(page, 'aujourdhui');
  await changerLangue(page, 'ar');
  await onglet(page, 'tresor');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('#tr-rw')).toContainText('مثلجات');
  await expect(page.locator('#tr-rw')).not.toContainText('Glace');
  expect(erreurs).toEqual([]);
});

test('une version manquante : on voit l’autre, et rien ne casse', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="rw-add"]');
  const ligne = page.locator('#c-rw .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="a"]').fill('');
  await ligne.locator('[data-lg="t"]').fill('Cinéma');
  await onglet(page, 'aujourdhui');
  await changerLangue(page, 'ar');
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-rw')).toContainText('Cinéma');
});

test('« Proposer une traduction » remplit l’autre langue, et le parent peut la corriger', async ({page}) => {
  const erreurs = await ouvrir(page, jeu());
  await traduction(page, 'مثلجات');
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="rw-add"]');
  const ligne = page.locator('#c-rw .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="a"]').fill('');
  await ligne.locator('[data-lg="t"]').fill('Glace');
  await ligne.locator('[data-act="trad"]').click();
  await expect(ligne.locator('[data-lg="a"]')).toHaveValue('مثلجات');
  // seul le nom saisi est envoyé
  expect(page.demandes).toEqual(['fr|ar|Glace']);
  await expect.poll(async () => (await lire(page)).kids[0].rw.list.at(-1).a).toBe('مثلجات');
  await ligne.locator('[data-lg="a"]').fill('آيس كريم');
  await expect.poll(async () => (await lire(page)).kids[0].rw.list.at(-1).a).toBe('آيس كريم');
  expect(erreurs).toEqual([]);
});

test('traduction de l’arabe vers le français, et un malus garde ses deux versions', async ({page}) => {
  await ouvrir(page, jeu());
  await traduction(page, 'Mal rangé');
  await espaceParent(page, 'defis');
  await page.locator('#mt-pick summary').click();
  await page.click('[data-act="mt-add"]');
  const ligne = page.locator('#mt-pick .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="t"]').fill('');
  await ligne.locator('[data-lg="a"]').fill('غير مرتب');
  await ligne.locator('[data-act="trad"]').click();
  await expect(ligne.locator('[data-lg="t"]')).toHaveValue('Mal rangé');
  expect(page.demandes).toEqual(['ar|fr|غير مرتب']);
  await expect.poll(async () => (await lire(page)).mty.at(-1)).toMatchObject({t: 'Mal rangé', a: 'غير مرتب'});
});

test('service indisponible : message, aucun nom modifié', async ({page}) => {
  await ouvrir(page, jeu());
  await page.route('https://api.mymemory.translated.net/**', route => route.abort());
  await espaceParent(page, 'recompenses');
  await page.click('[data-act="rw-add"]');
  const ligne = page.locator('#c-rw .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="a"]').fill('');
  await ligne.locator('[data-lg="t"]').fill('Glace');
  await ligne.locator('[data-act="trad"]').click();
  await expect(page.locator('#toast')).toContainText('impossible');
  await expect(ligne.locator('[data-lg="a"]')).toHaveValue('');
  await expect(ligne.locator('[data-act="trad"]')).toBeEnabled();
});

test('bonne action : la version arabe suit la déclaration jusqu’aux pièces gagnées', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'actions');
  await page.click('[data-act="ba-add"]');
  const ligne = page.locator('#c-ba .prw').last();
  await expect(ligne.locator('[data-lg="t"]')).toBeFocused(); // le curseur s'y place un peu après l'ajout
  await ligne.locator('[data-lg="t"]').fill('Ranger');
  await ligne.locator('[data-lg="a"]').fill('ترتيب الغرفة');
  await onglet(page, 'aujourdhui');
  await changerLangue(page, 'ar');
  await onglet(page, 'tresor');
  await page.click('#tr-ba [data-act="ba-ask"]:has-text("ترتيب الغرفة")');
  await expect(page.locator('#tr-ba .pending')).toContainText('ترتيب الغرفة');
  await expect
    .poll(async () => (await lire(page)).kids[0].ba.req[0])
    .toMatchObject({t: 'Ranger', a: 'ترتيب الغرفة'});
});
