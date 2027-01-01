// Le parent change son mot de passe depuis son téléphone. Le serveur est toujours simulé ici.
import {ouvrir} from '../support/app.js';
import {
  PARENT,
  connecter,
  enfants,
  ligne,
  ouvrirMonCompte,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const NOUVEAU = 'un nouveau mot de passe';
const erreur = page => page.locator('#mp-form [role=alert]');

async function ouvrirFenetre(page, etat = {}, langue = 'fr') {
  Object.assign(etat, {copies: enfants().map(k => ligne(k))});
  const recues = await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (langue === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  await connecter(page);
  await ouvrirMonCompte(page);
  await page.click('[data-act="fa-mdp"]');
  await expect(page.locator('#mp-form')).toBeVisible();
  return {recues, erreurs};
}
async function remplir(page, actuel, nouveau, encore = nouveau) {
  await page.fill('#mp-actuel', actuel);
  await page.fill('#mp-nouveau', nouveau);
  await page.fill('#mp-encore', encore);
  await page.click('#mp-form button[type=submit]');
}

test('changer son mot de passe : la fenêtre se ferme et le parent reste connecté', async ({page}) => {
  const etat = {};
  const {erreurs} = await ouvrirFenetre(page, etat);
  await remplir(page, PARENT.motDePasse, NOUVEAU);
  await expect(page.locator('#toast')).toHaveText('Mot de passe changé');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  expect(etat.nouveau).toBe(NOUVEAU);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(NOUVEAU);
  expect(erreurs).toEqual([]);
});

test('saisie à corriger : rien ne part, et le message dit quoi faire', async ({page}) => {
  const etat = {};
  const {recues} = await ouvrirFenetre(page, etat);
  const connexions = () => recues.filter(r => r.table === 'token' || r.table === 'user').length;
  const avant = connexions();
  for (const [nouveau, encore, texte] of [
    ['trop court', 'trop court', 'au moins 12 caractères'],
    ['é'.repeat(40), 'é'.repeat(40), 'trop long'],
    [NOUVEAU, NOUVEAU + 'x', 'ne sont pas identiques'],
    [PARENT.motDePasse, PARENT.motDePasse, 'différent de l’actuel'],
  ]) {
    await remplir(page, PARENT.motDePasse, nouveau, encore);
    await expect(erreur(page)).toContainText(texte);
  }
  expect(connexions()).toBe(avant);
  expect(etat.nouveau).toBeUndefined();
});

test('mot de passe actuel faux : un message, la fenêtre reste ouverte, puis on corrige', async ({page}) => {
  const etat = {};
  await ouvrirFenetre(page, etat);
  etat.jetons = 400;
  await remplir(page, 'faux', NOUVEAU);
  await expect(erreur(page)).toHaveText('Le mot de passe actuel est incorrect.');
  await expect(page.locator('#mp-nouveau')).toHaveValue(NOUVEAU);
  expect(etat.nouveau).toBeUndefined();
  etat.jetons = 200;
  await page.fill('#mp-actuel', PARENT.motDePasse);
  await page.click('#mp-form button[type=submit]');
  await expect(page.locator('#sheet')).toBeHidden();
});

test('en arabe : fenêtre et messages, de droite à gauche', async ({page}) => {
  const etat = {refusMdp: 'weak_password'};
  await ouvrirFenetre(page, etat, 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#sht')).toHaveText('تغيير كلمة المرور');
  await remplir(page, PARENT.motDePasse, 'court');
  await expect(erreur(page)).toContainText('12');
  await remplir(page, PARENT.motDePasse, NOUVEAU);
  await expect(erreur(page)).toContainText('ضعيفة');
  expect(await page.locator('#shc').innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  delete etat.refusMdp;
  await page.click('#mp-form button[type=submit]');
  await expect(page.locator('#toast')).toHaveText('تم تغيير كلمة المرور');
});
