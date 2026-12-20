// Pièces d'or : bonnes actions validées par le parent, conversion demandée dans les récompenses (4 pour 1).
import {expect, test} from '@playwright/test';
import {enfant, famille, jour, journee} from '../fixtures/jeux.js';
import {composer, espaceParent, fermer, lire, onglet, ouvrir} from '../support/app.js';

const gain = (n, i = 0) => ({id: `gain${i}aaaa`, t: 'Lire le Coran', k: 'coran', n, at: 1});
const unEnfant = (...pieces) => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  k.ba = {req: [], got: pieces.map(gain), conv: [], creq: []}; // le catalogue de départ s'ajoute seul
  return k;
};

test('une bonne action déclarée, validée par le parent, donne des pièces d’or', async ({page}) => {
  const k = enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}});
  const erreurs = await ouvrir(page, famille([k]));
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-pc .pcn b')).toHaveText('0');
  await page.click('#tr-ba [data-act="ba-ask"]:has-text("Coran")');
  await expect(page.locator('#tr-ba .pending')).toContainText('Lire le Coran');
  // le parent valide depuis l'écran de l'enfant, avec son code
  await page.click('#tr-ba [data-act="ba-ok"]');
  await composer(page);
  await page.click('[data-act="ba-grant"][data-n="3"]');
  await expect(page.locator('#tr-pc .pcn b')).toHaveText('3');
  await expect(page.locator('#tr-ba')).toContainText('+3');
  await expect(async () => expect((await lire(page)).kids[0].ba.got[0].n).toBe(3)).toPass();
  expect(erreurs).toEqual([]);
});

test('la conversion se demande dans les récompenses et le parent l’accorde', async ({page}) => {
  await ouvrir(page, famille([unEnfant(9)]));
  await expect(page.locator('#hstars')).toContainText('7');
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-pc .pcn b')).toHaveText('9');
  await page.click('#tr-pc [data-act="pc-ask"][data-b="2"]');
  await expect(page.locator('#tr-pc .pend')).toBeVisible();
  // les 8 pièces demandées sont réservées : plus rien à convertir tant que le parent n'a pas répondu
  await expect(page.locator('#tr-pc [data-act="pc-ask"]')).toHaveCount(0);
  await expect(page.locator('#tr-n')).toHaveText('7');
  await espaceParent(page, 'recompenses');
  await page.click('#c-pcreq [data-act="pc-grant"]');
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-n')).toHaveText('9'); // 7 + 2 étoiles
  await expect(page.locator('#tr-pc .pcn b')).toHaveText('1');
  await expect(async () => expect((await lire(page)).kids[0].ba.conv[0].p).toBe(8)).toPass();
});

test('le parent peut refuser une conversion : les pièces sont rendues', async ({page}) => {
  await ouvrir(page, famille([unEnfant(4)]));
  await onglet(page, 'tresor');
  await page.click('#tr-pc [data-act="pc-ask"]');
  await espaceParent(page, 'recompenses');
  await page.click('#c-pcreq [data-act="pc-refuse"]');
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-pc [data-act="pc-ask"]')).toHaveCount(1);
  await expect(page.locator('#tr-n')).toHaveText('7');
});

test('le parent règle le catalogue et donne des pièces lui-même', async ({page}) => {
  await ouvrir(page, famille([enfant('k1', 'Enfant A', {jours: {[jour(19)]: journee()}})]));
  await espaceParent(page, 'recompenses');
  await expect(page.locator('#c-ba .prw')).toHaveCount(3);
  await page.click('#c-ba [data-act="ba-add"]');
  await expect(page.locator('#c-ba .prw')).toHaveCount(4);
  await page.click('#c-ba .prw:first-child [data-act="ba-give"]');
  await expect(page.locator('#c-ba .pf b')).toHaveText('2');
  await fermer(page);
});

test('en arabe, les pièces d’or et les bonnes actions s’accordent', async ({page}) => {
  const donnees = famille([unEnfant(9)]);
  donnees.lang = 'ar';
  const erreurs = await ouvrir(page, donnees);
  await onglet(page, 'tresor');
  await expect(page.locator('#tr-pc')).toContainText('عملات ذهبية');
  await expect(page.locator('#tr-pc [data-act="pc-ask"]').first()).toContainText('عملات ذهبية');
  await expect(page.locator('#tr-ba .chip').first()).toContainText('القرآن');
  await expect(page.locator('#tr-ba .chip')).toHaveCount(3);
  expect(erreurs).toEqual([]);
});

test('le compteur de pièces d’or du haut précède celui des étoiles et suit les conversions', async ({
  page,
}) => {
  await ouvrir(page, famille([unEnfant(9)]));
  await expect(page.locator('#hcoins')).toHaveText('9');
  // il est placé avant le compteur d'étoiles
  const [pieces, etoiles] = await Promise.all(
    ['#hcoins', '#hstars'].map(s => page.locator(s).evaluate(e => e.getBoundingClientRect().left)),
  );
  expect(pieces).toBeLessThan(etoiles);
  await onglet(page, 'tresor');
  await page.click('#tr-pc [data-act="pc-ask"][data-b="2"]');
  await espaceParent(page, 'recompenses');
  await page.click('#c-pcreq [data-act="pc-grant"]');
  await onglet(page, 'aujourdhui');
  await expect(page.locator('#hcoins')).toHaveText('1');
});
