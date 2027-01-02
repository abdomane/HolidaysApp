// Inviter un parent, entrer avec un code, mot de passe oublié : les écrans du téléphone. Les droits sont vérifiés dans
// supabase/tests/invitations-parents.test.sql, l'envoi dans tests/unit/accepter-invitation.spec.js.
import {ouvrir} from '../support/app.js';
import {connecter, enfants, ligne, ouvrirCompte, serveurParent} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const CODE = 'ABCDEFGHJKMN2345';
const DEMANDE = {id: 'i1', email: 'autre.parent@essai.invalid', verifiee: true, le: '2026-12-24T10:00:00Z'};
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const fenetre = page => page.locator('#shc');

async function demarrer(page, {lang = 'fr', inv, ...plus} = {}) {
  const etat = {copies: enfants().map(k => ligne(k)), inv, recues: [], ...plus};
  etat.repondreInv = (nom, corps) => {
    etat.recues.push([nom, corps]);
    if (etat.refusInv) return {refus: etat.refusInv};
    if (nom !== 'creer_invitation_parent') etat.inv.demandes = [];
    else etat.inv.codes.push({id: 'c1', genre: corps.p_genre, fin: '2026-12-25T10:00:00Z'});
    return {donnees: nom === 'creer_invitation_parent' ? CODE : null};
  };
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  return {etat, erreurs};
}
const invitations = plus => ({rejoindre: true, nouvelle: false, codes: [], demandes: [], ...plus});

for (const lang of ['fr', 'ar']) {
  const fr = lang === 'fr';
  test(`créer un code, puis confirmer la personne (${lang})`, async ({page}) => {
    const {etat, erreurs} = await demarrer(page, {lang, inv: invitations()});
    await connecter(page);
    await ouvrirCompte(page);
    await expect(page.locator('[data-act="inv-creer"]')).toHaveCount(1); // « nouvelle famille » : administrateur
    await page.click('[data-act="inv-creer"]');
    await expect(page.locator('#inv-lu')).toHaveText('ABCD-EFGH-JKMN-2345');
    expect(etat.recues).toEqual([['creer_invitation_parent', {p_genre: 'rejoindre'}]]);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `inv-code-${lang}`);
    etat.inv.codes = [];
    etat.inv.demandes = [DEMANDE];
    await page.click('#shc [data-act="close"]');
    const carte = page.locator('#c-parents');
    await expect(carte).toContainText(DEMANDE.email);
    if (!fr) await expect(carte.locator('h2, small, button').first()).not.toContainText(/[a-z]{3,}/i);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `inv-demande-${lang}`);
    await page.click('[data-act="inv-oui"]');
    await expect(fenetre(page)).toContainText(DEMANDE.email);
    expect(etat.recues).toHaveLength(1); // rien avant la confirmation
    await page.click('#shc [data-act="inv-oui-ok"]');
    await expect(page.locator('#toast')).toHaveText(fr ? 'Accès donné' : 'تم السماح');
    expect(etat.recues.at(-1)).toEqual(['confirmer_parent', {p_id: 'i1'}]);
    await expect(carte).not.toContainText(DEMANDE.email);
    expect(erreurs).toEqual([]);
  });

  test(`sans compte : entrer avec un code (${lang})`, async ({page}) => {
    const {etat, erreurs} = await demarrer(page, {lang, refusSansCompte: 403});
    await page.click('[data-act="fa-ouvrir"]');
    const sans = page.locator('#fa-form .sans-code');
    await expect(sans).toContainText(fr ? 'Pas encore de code' : 'ليس لديكم رمز بعد');
    await expect(sans.locator('a')).toHaveAttribute('href', 'mailto:hello.zahrati@gmail.com');
    if (!fr) expect((await sans.innerText()).replace('hello.zahrati@gmail.com', '')).not.toMatch(/[a-z]/i);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `inv-connexion-${lang}`);
    await page.click('[data-act="inv-entrer"]');
    await photo(page, `inv-entrer-${lang}`);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await page.fill('#inv-code', 'ABCD');
    await page.fill('#inv-mail', DEMANDE.email);
    const envoyer = () => page.click('#inv-form [type=submit]');
    const alerte = page.locator('#inv-form [role=alert]');
    await envoyer();
    await expect(alerte).toContainText('16');
    expect(etat.sansCompte).toBeUndefined();
    await page.fill('#inv-code', 'abcd efgh-jkmn 2345');
    await envoyer();
    await expect(alerte).toContainText(fr ? 'pas valable' : 'غير صالح');
    await expect(page.locator('#inv-mail')).toHaveValue(DEMANDE.email);
    etat.refusSansCompte = 0;
    await envoyer();
    await expect(fenetre(page)).toContainText(
      fr ? 'Si cette adresse peut être utilisée' : 'إذا كان من الممكن',
    );
    expect(etat.sansCompte).toEqual([
      'accepter-invitation',
      {code: CODE, email: DEMANDE.email},
      'forceFunctionRegion=eu-central-1',
    ]);
    await photo(page, `inv-parti-${lang}`);
    expect(erreurs).toEqual([]);
  });

  test(`mot de passe oublié : la même réponse, que le compte existe ou non (${lang})`, async ({page}) => {
    const {etat, erreurs} = await demarrer(page, {lang, refusSansCompte: 429});
    await page.click('[data-act="fa-ouvrir"]');
    await page.click('[data-act="fa-oublie"]');
    await page.fill('#ou-mail', DEMANDE.email);
    await page.click('#ou-form [type=submit]');
    await expect(page.locator('#ou-form [role=alert]')).toContainText(fr ? 'Trop d’essais' : 'محاولات كثيرة');
    etat.refusSansCompte = 0;
    await page.click('#ou-form [type=submit]');
    await expect(fenetre(page)).toContainText(fr ? 'Si un compte existe' : 'إذا كان هناك حساب');
    const [table, corps, adresse] = etat.sansCompte;
    expect([table, corps]).toEqual(['recover', {email: DEMANDE.email}]);
    expect(new URLSearchParams(adresse).get('redirect_to')).toBe(
      new URL(page.url()).origin + new URL(page.url()).pathname,
    );
    expect(erreurs).toEqual([]);
  });
}

test('une personne qui n’a pas ouvert son lien ne peut pas être confirmée, mais refusée', async ({page}) => {
  const {etat} = await demarrer(page, {inv: invitations({demandes: [{...DEMANDE, verifiee: false}]})});
  await connecter(page);
  await expect(page.locator('[data-act="fa-compte"]')).not.toContainText('à confirmer');
  await ouvrirCompte(page);
  await expect(page.locator('[data-act="inv-oui"]')).toHaveCount(0);
  await page.click('[data-act="inv-non"]');
  await expect(page.locator('#toast')).toHaveText('Invitation annulée');
  expect(etat.recues).toEqual([['annuler_invitation', {p_id: 'i1'}]]);
});

test('une nouvelle famille ne s’invite plus d’ici, même avec l’ancienne base ; un refus est dit', async ({
  page,
}) => {
  const codes = [{id: 'c9', genre: 'nouvelle', fin: '2026-12-25T10:00:00Z'}];
  const {etat} = await demarrer(page, {inv: invitations({nouvelle: true, codes}), refusInv: 'trop de codes'});
  await connecter(page);
  await ouvrirCompte(page);
  await expect(page.locator('[data-act="inv-creer"]')).toHaveText('Inviter l’autre parent');
  await expect(page.locator('#c-parents li')).toHaveCount(0);
  await page.click('[data-act="inv-creer"]');
  await expect(page.locator('#toast')).toContainText('Trois codes');
  etat.inv = invitations({rejoindre: false, nouvelle: true});
  await page.click('#sf-lire');
  await expect(page.locator('#c-parents')).toHaveCount(0);
});

test('sans la migration 13, ou sans le droit d’inviter : pas de carte « Inviter »', async ({page}) => {
  const {etat} = await demarrer(page);
  await connecter(page);
  await ouvrirCompte(page);
  await expect(page.locator('#c-tab')).toBeVisible();
  await expect(page.locator('#c-parents')).toHaveCount(0);
  etat.inv = invitations({rejoindre: false});
  await page.click('#sf-lire');
  await expect(page.locator('#c-parents')).toHaveCount(0);
});

test('l’adresse d’une demande ne peut pas injecter de code', async ({page}) => {
  const piege = '<img src=x onerror=alert(1)>';
  await demarrer(page, {inv: invitations({demandes: [{...DEMANDE, email: piege}]})});
  await connecter(page);
  await ouvrirCompte(page);
  await page.click('[data-act="inv-oui"]');
  await expect(fenetre(page)).toContainText(piege);
  await expect(page.locator('#sf-body img[src="x"], #shc img[src="x"]')).toHaveCount(0);
});
