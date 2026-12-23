// Le lien reçu par e-mail (invitation ou mot de passe oublié) : le parent choisit son mot de passe.
// Le serveur est toujours simulé ici.
import {expect, test} from '@playwright/test';
import {enfant, famille} from '../fixtures/jeux.js';
import {CLE, ouvrir} from '../support/app.js';
import {PARENT, enfants, ligne, serveurParent} from '../support/serveur-parent.js';

const NOUVEAU = 'un nouveau mot de passe';
const lien = type =>
  `#access_token=jetonlien&expires_in=3600&refresh_token=suitelien&token_type=bearer&type=${type}`;
const PERIME = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid&sb=';
const erreur = page => page.locator('#lp-form [role=alert]');
const session = page => page.evaluate(() => localStorage.getItem('mesVacances.supabase'));

async function parLeLien(page, hash, {etat = {}, donnees} = {}) {
  Object.assign(etat, {copies: enfants().map(k => ligne(k))});
  const recues = await serveurParent(page, etat);
  const erreurs = await ouvrir(page, donnees, {hash});
  return {recues, erreurs};
}
async function choisir(page, nouveau, encore = nouveau) {
  await page.fill('#lp-nouveau', nouveau);
  await page.fill('#lp-encore', encore);
  await page.click('#lp-form button[type=submit]');
}

for (const [type, texte] of [
  ['invite', 'Bienvenue'],
  ['recovery', 'nouveau mot de passe'],
])
  test(`lien « ${type} » : choisir son mot de passe ouvre le suivi`, async ({page}) => {
    const etat = {};
    const {erreurs, recues} = await parLeLien(page, lien(type), {etat});
    await expect(page.locator('#lp-form')).toContainText(texte);
    await expect(page.locator('#lp-mail')).toHaveValue(PARENT.email);
    await expect(page.locator('#sheet')).toBeHidden();
    expect(page.url()).not.toContain('jetonlien');
    expect(await session(page)).toBeNull(); // rien n'est gardé avant le nouveau mot de passe
    await choisir(page, NOUVEAU);
    await expect(page.locator('#toast')).toHaveText('Mot de passe enregistré');
    await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
    expect(etat.nouveau).toBe(NOUVEAU);
    expect(recues.filter(r => r.table === 'user').map(r => r.jeton)).toEqual(['jetonlien', 'jetonlien']);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(NOUVEAU);
    expect(erreurs).toEqual([]);
  });

test('saisie à corriger, puis refus du serveur : le message le dit et la saisie reste', async ({page}) => {
  const etat = {refusMdp: 'weak_password'};
  await parLeLien(page, lien('invite'), {etat});
  await choisir(page, 'trop court');
  await expect(erreur(page)).toContainText('au moins 12 caractères');
  await choisir(page, NOUVEAU, `${NOUVEAU}x`);
  await expect(erreur(page)).toContainText('ne sont pas identiques');
  expect(etat.nouveau).toBeUndefined();
  await choisir(page, NOUVEAU);
  await expect(erreur(page)).toContainText('trop faible');
  await expect(page.locator('#lp-nouveau')).toHaveValue(NOUVEAU);
  expect(await session(page)).toBeNull();
});

test('le mot de passe est déjà celui du compte : c’est fait', async ({page}) => {
  await parLeLien(page, lien('recovery'), {etat: {refusMdp: 'same_password'}});
  await choisir(page, NOUVEAU);
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
});

test('compte pas encore rattaché : le mot de passe est enregistré, et l’écran le dit', async ({page}) => {
  const etat = {parents: []};
  await parLeLien(page, lien('invite'), {etat});
  await choisir(page, NOUVEAU);
  await expect(page.locator('#fa-form [role=alert]')).toContainText('Votre mot de passe est enregistré');
  await expect(page.locator('#fa-mail')).toHaveValue(PARENT.email);
  expect(etat.nouveau).toBe(NOUVEAU);
  expect(await session(page)).toBeNull();
});

test('lien déjà utilisé ou trop vieux : un message clair, puis la connexion', async ({page}) => {
  const {recues, erreurs} = await parLeLien(page, PERIME);
  await expect(page.locator('#sf-body')).toContainText('Ce lien n’est plus valable');
  expect(page.url()).not.toContain('otp_expired');
  expect(recues).toEqual([]);
  await page.locator('#sf-body').getByRole('button', {name: 'Se connecter'}).click();
  await expect(page.locator('#fa-form')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('session du lien refusée par le serveur : même message', async ({page}) => {
  await parLeLien(page, lien('invite'), {etat: {refusLien: 403}});
  await expect(page.locator('#sf-body')).toContainText('Ce lien n’est plus valable');
});

test('sans Internet : on peut réessayer sans perdre le lien', async ({page}) => {
  const etat = {refusLien: 'reseau'};
  await parLeLien(page, lien('invite'), {etat});
  await expect(page.locator('#sf-body [role=alert]')).toContainText('Vérifiez Internet');
  delete etat.refusLien;
  await page.locator('#sf-body').getByRole('button', {name: 'Réessayer'}).click();
  await expect(page.locator('#lp-form')).toBeVisible();
});

test('annuler ferme la session du lien', async ({page}) => {
  const {recues} = await parLeLien(page, lien('invite'));
  await page.locator('#lp-form').getByRole('button', {name: 'Annuler'}).click();
  await expect(page.locator('#fa-form')).toBeVisible();
  await expect.poll(() => recues.filter(r => r.table === 'logout').length).toBe(1);
  expect(await session(page)).toBeNull();
});

test('sur l’appareil d’un enfant : aucun compte ne s’ouvre, rien ne change', async ({page}) => {
  const donnees = famille([enfant('k1', 'Enfant A'), enfant('k2', 'Enfant B')]);
  const {erreurs} = await parLeLien(page, lien('invite'), {donnees});
  await expect(page.locator('#sht')).toHaveText('Ce lien est pour un parent');
  await expect(page.locator('#v-suivi')).toBeHidden();
  expect(await session(page)).toBeNull();
  const gardes = await page.evaluate(cle => JSON.parse(localStorage.getItem(cle)).kids.length, CLE);
  expect(gardes).toBe(2);
  await page.locator('#shc [data-act="close"]').click();
  await expect(page.locator('.tabs')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('le lien ouvert dans l’application déjà lancée', async ({page}) => {
  await parLeLien(page, '');
  await page.evaluate(h => (location.hash = h), lien('invite'));
  await expect(page.locator('#lp-form')).toBeVisible();
  expect(page.url()).not.toContain('jetonlien');
});

test('en arabe, de droite à gauche', async ({page}) => {
  await parLeLien(page, lien('invite'));
  await page.click('#sf-lang');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#lp-form h2')).toHaveText('اختيار كلمة المرور');
  await choisir(page, 'court');
  await expect(erreur(page)).toContainText('12');
  expect(await page.locator('#sf-body').innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await choisir(page, NOUVEAU);
  await expect(page.locator('#toast')).toHaveText('تم حفظ كلمة المرور');
});
