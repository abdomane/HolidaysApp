// Retirer un parent, supprimer son compte, lire la politique, et l'avertissement de la traduction. Les droits sont
// vérifiés dans supabase/tests/supprimer-compte.test.sql.
import {espaceParent, ouvrir} from '../support/app.js';
import {enCours} from '../fixtures/jeux.js';
import {
  PARENT,
  accord,
  connecter,
  enfants,
  ligne,
  ouvrirCompte,
  serveurParent,
} from '../support/serveur-parent.js';
import {expect, test} from '../support/test.js';

const AUTRE = {id: 'p2', email: 'autre.parent@essai.invalid', le: '2026-12-20T10:00:00Z'};
const moi = plus => ({proprietaire: true, administrateur: false, autres: 1, parents: [AUTRE], ...plus});
const photo = async (page, nom) =>
  process.env.VUE &&
  page.screenshot({path: `${process.env.VUE}/${nom}.png`, animations: 'disabled', fullPage: true});
const deborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const debordeFenetre = page => page.locator('.sh').evaluate(e => Math.max(e.scrollWidth - e.clientWidth, 0));
const fenetre = page => page.locator('#shc');

async function demarrer(page, {lang = 'fr', ...plus} = {}) {
  const etat = {copies: enfants().map(k => ligne(k)), ...plus};
  await serveurParent(page, etat);
  const erreurs = await ouvrir(page);
  if (lang === 'ar') await page.locator('label:has([name="ob-lang"][value="ar"])').click();
  return {etat, erreurs};
}

for (const lang of ['fr', 'ar']) {
  const fr = lang === 'fr';
  test(`le propriétaire retire l’autre parent, après confirmation (${lang})`, async ({page}) => {
    const {etat, erreurs} = await demarrer(page, {lang, moi: moi()});
    await connecter(page);
    await ouvrirCompte(page);
    await expect(page.locator('#c-autres')).toContainText(AUTRE.email);
    expect(await deborde(page)).toBeLessThanOrEqual(0);
    await photo(page, `mc-compte-${lang}`);
    await page.click('[data-act="pa-ret"]');
    await expect(fenetre(page)).toContainText(AUTRE.email);
    await photo(page, `mc-retirer-${lang}`);
    expect(etat.gestes).toBeUndefined(); // rien avant la confirmation
    await page.click('[data-act="pa-ret-ok"]');
    await expect(page.locator('#toast')).toHaveText(fr ? 'Accès retiré' : 'أُزيل حق الدخول');
    expect(etat.gestes).toEqual([['retirer_parent', {p_compte: 'p2'}]]);
    await expect(page.locator('#c-autres')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });

  test(`supprimer son compte : le mot de passe, puis l’accueil (${lang})`, async ({page}) => {
    const {etat, erreurs} = await demarrer(page, {lang, moi: moi()});
    await connecter(page);
    await ouvrirCompte(page);
    await page.click('[data-act="mc-ouvrir"]');
    await expect(fenetre(page)).toContainText(fr ? 'L’autre parent' : 'الوالد الآخر');
    expect(await debordeFenetre(page)).toBe(0);
    await photo(page, `mc-supprimer-${lang}`);
    etat.jetons = 400;
    await page.fill('#mc-mdp', 'faux');
    await page.click('#mc-form [type=submit]');
    await expect(page.locator('#mc-form [role=alert]')).toContainText(fr ? 'incorrect' : 'غير صحيحة');
    expect(etat.gestes).toBeUndefined();
    etat.jetons = 200;
    await page.fill('#mc-mdp', PARENT.motDePasse);
    await page.click('#mc-form [type=submit]');
    await expect(page.locator('#toast')).toHaveText(fr ? 'Compte supprimé' : 'تم حذف الحساب');
    await expect(page.locator('#accueil')).toBeVisible();
    expect(etat.gestes).toEqual([['supprimer_mon_compte', {}]]);
    expect(
      await page.evaluate(() => Object.keys(localStorage).filter(k => /supabase|parent/.test(k))),
    ).toEqual([]);
    expect(erreurs).toEqual([]);
  });

  test(`la politique se lit sans compte, depuis la connexion (${lang})`, async ({page}) => {
    const {erreurs} = await demarrer(page, {lang});
    await page.click('[data-act="fa-ouvrir"]');
    await photo(page, `cf-accueil-${lang}`);
    await page.click('#sf-pied [data-act="cf-ouvrir"]');
    await expect(fenetre(page)).toContainText('hello.zahrati@gmail.com');
    await expect(fenetre(page)).toContainText('Abderrahman LAKEHAL');
    await expect(fenetre(page).locator('h3')).toHaveCount(11);
    await expect(fenetre(page)).not.toContainText('[');
    if (!fr) await expect(fenetre(page).locator('h2, h3').first()).not.toContainText(/[a-z]{3,}/i);
    expect(await debordeFenetre(page)).toBe(0);
    if (process.env.VUE) {
      await page.addStyleTag({content: '.sheet{position:absolute!important}.sh{max-height:none!important}'});
      await photo(page, `cf-texte-${lang}`);
    }
    await page.click('#shc [data-act="close"]');
    await expect(page.locator('#fa-form')).toBeVisible();
    await expect(page.locator('#accueil')).toBeHidden();
    expect(erreurs).toEqual([]);
  });
}

test('un parent non propriétaire : ses enfants restent en ligne, et aucune adresse n’est montrée', async ({
  page,
}) => {
  await demarrer(page, {moi: moi({proprietaire: false, parents: []})});
  await connecter(page);
  await ouvrirCompte(page);
  await expect(page.locator('#c-autres')).toHaveCount(0);
  await page.click('[data-act="mc-ouvrir"]');
  await expect(fenetre(page)).toContainText('restent en ligne pour l’autre parent');
});

test('l’administrateur ne voit pas le bouton ; sans la migration 14 non plus', async ({page}) => {
  const {etat} = await demarrer(page, {moi: moi({administrateur: true})});
  await connecter(page);
  await ouvrirCompte(page);
  await expect(page.locator('#c-autres')).toBeVisible();
  await expect(page.locator('[data-act="mc-ouvrir"]')).toHaveCount(0);
  etat.moi = undefined;
  await page.click('#sf-lire');
  await expect(page.locator('#c-autres')).toHaveCount(0);
  await expect(page.locator('[data-act="mc-ouvrir"]')).toHaveCount(0);
});

test('après un retrait de l’accord, le compte peut encore être supprimé', async ({page}) => {
  await demarrer(page, {moi: moi(), accord: accord({retrait_demande_le: '2026-12-24T10:00:00Z'})});
  await connecter(page);
  await expect(page.locator('#c-accord [data-act="cf-ouvrir"]')).toBeVisible();
  await page.click('#c-accord [data-act="mc-ouvrir"]');
  await expect(page.locator('#mc-form')).toBeVisible();
});

test('un parent retiré pendant sa lecture revient à la connexion, et ne voit plus les enfants', async ({
  page,
}) => {
  const {etat, erreurs} = await demarrer(page, {moi: moi()});
  await connecter(page);
  await expect(page.locator('#sf-body .sfk')).toHaveCount(2);
  etat.retire = true;
  await page.click('#sf-lire');
  await expect(page.locator('#fa-form [role=alert]')).toContainText('n’a plus accès à une famille');
  await expect(page.locator('#sf-body .sfk')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('l’adresse #confidentialite ouvre la politique, puis le choix de départ', async ({page}) => {
  await serveurParent(page, {copies: []});
  await ouvrir(page, undefined, {hash: '#confidentialite'});
  await expect(fenetre(page)).toContainText('Vos données et celles de vos enfants');
  await page.click('#shc [data-act="close"]');
  await expect(page.locator('#accueil')).toBeVisible();
});

test('chaque bouton de traduction de l’espace parent a son avertissement', async ({page}) => {
  await ouvrir(page, enCours());
  for (const [rubrique, carte] of [
    ['recompenses', '#c-rw'],
    ['habitudes', '#c-ha'],
    ['actions', '#c-ba'],
    ['defis', '#c-malus'],
  ]) {
    await espaceParent(page, rubrique);
    await expect(page.locator(`${carte} .avtr`)).toHaveCount(1);
  }
});
