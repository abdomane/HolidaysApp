// Le lien reçu par e-mail (invitation ou mot de passe oublié) : le parent choisit son mot de passe.
// Le serveur est toujours simulé ici.
import {enfant, famille} from '../fixtures/jeux.js';
import {CLE, ouvrir} from '../support/app.js';
import {PARENT, enfants, ligne, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const NOUVEAU = 'un nouveau mot de passe';
const lien = type =>
  `#access_token=jetonlien&expires_in=3600&refresh_token=suitelien&token_type=bearer&type=${type}`;
const direct = type => `#token_hash=jetondirect&type=${type}`;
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
  await expect(page.locator('#fa-form [role=alert]')).toContainText('Votre compte est prêt');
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

const continuer = page => page.locator('#sf-body').getByRole('button', {name: /^(Continuer|متابعة)$/});
const capturer = (page, nom) =>
  process.env.CAPTURES && page.screenshot({path: `${process.env.CAPTURES}/${nom}.png`, fullPage: true});

for (const [type, titre] of [
  ['invite', 'Bienvenue dans Zahrati'],
  ['recovery', 'Nouveau mot de passe'],
])
  test(`lien direct « ${type} » : rien n’est utilisé avant le geste du parent`, async ({page}) => {
    const etat = {};
    const {erreurs, recues} = await parLeLien(page, direct(type), {etat});
    await expect(page.locator('#sf-body h2')).toHaveText(titre);
    await capturer(page, `lien-${type}-fr`);
    expect(recues).toEqual([]); // une messagerie qui ouvre le lien ne l'use pas
    expect(page.url()).not.toContain('jetondirect');
    expect(await page.evaluate(() => JSON.stringify([history.state, {...localStorage}]))).not.toContain(
      'jetondirect',
    );
    await continuer(page).click();
    await expect(page.locator('#lp-mail')).toHaveValue(PARENT.email);
    expect(etat.verifies).toEqual([{type, token_hash: 'jetondirect'}]);
    expect(await session(page)).toBeNull();
    await choisir(page, NOUVEAU);
    await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
    expect(etat.nouveau).toBe(NOUVEAU);
    await page.goBack().catch(() => {});
    expect(page.url()).not.toContain('jetondirect');
    expect(erreurs).toEqual([]);
  });

test('lien direct déjà utilisé ou trop vieux : on en redemande un sans attendre personne', async ({page}) => {
  const etat = {refusVerif: 403};
  await parLeLien(page, direct('invite'), {etat});
  await continuer(page).click();
  await expect(page.locator('#sf-body')).toContainText('Ce lien n’est plus valable');
  await capturer(page, 'lien-perime-fr');
  await page.locator('#sf-body').getByRole('button', {name: 'Recevoir un nouveau lien'}).click();
  await page.fill('#ou-mail', PARENT.email);
  await page.click('#ou-form [type=submit]');
  await expect(page.locator('#shc')).toContainText('Si un compte existe');
  expect(etat.sansCompte[0]).toBe('recover');
});

test('lien direct sans Internet : réessayer ne perd pas le lien, ni avant ni après son ouverture', async ({
  page,
}) => {
  const etat = {refusVerif: 'reseau'};
  await parLeLien(page, direct('invite'), {etat});
  const encore = page.locator('#sf-body').getByRole('button', {name: 'Réessayer'});
  await continuer(page).click();
  await expect(encore).toBeVisible();
  Object.assign(etat, {refusVerif: 0, refusLien: 'reseau'});
  await encore.click();
  await expect.poll(() => etat.verifies.length).toBe(2);
  await expect(encore).toBeVisible();
  etat.refusLien = 0;
  await encore.click();
  await expect(page.locator('#lp-form')).toBeVisible();
  expect(etat.verifies).toHaveLength(2); // le jeton ne sert qu'une fois : il n'est pas renvoyé
});

test('lien direct : annuler le laisse valable, et il se rouvre depuis la page de connexion', async ({
  page,
}) => {
  const {recues} = await parLeLien(page, direct('invite'));
  await page.locator('#sf-body').getByRole('button', {name: 'Annuler'}).click();
  await expect(page.locator('#fa-form')).toBeVisible();
  expect(recues).toEqual([]);
  await page.evaluate(h => (location.hash = h), direct('invite'));
  await expect(continuer(page)).toBeVisible(); // l'application déjà lancée
});
test('lien direct sur l’appareil d’un enfant', async ({page}) => {
  const {recues, erreurs} = await parLeLien(page, direct('invite'), {
    donnees: famille([enfant('k1', 'Enfant A')]),
  });
  await expect(page.locator('#shc')).toContainText('Votre lien reste valable');
  await capturer(page, 'lien-enfant-fr');
  expect(page.url()).not.toContain('jetondirect');
  expect(recues.filter(r => ['verify', 'logout'].includes(r.table))).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('lien direct en arabe, de droite à gauche', async ({page}) => {
  const etat = {refusVerif: 403};
  await parLeLien(page, direct('invite'), {etat});
  await page.click('#sf-lang');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const conforme = async nom => {
    expect(await page.locator('#sf-body').innerText()).not.toMatch(/[a-zàéèê]{3,}/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
    await capturer(page, nom);
  };
  await expect(page.locator('#sf-body h2')).toHaveText('مرحبًا بكم في «زهرتي»');
  await conforme('lien-invite-ar');
  await continuer(page).click();
  await expect(page.locator('#sf-body')).toContainText('استلام رابط جديد');
  await conforme('lien-perime-ar');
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
