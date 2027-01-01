// Le code parent de la tablette : obligatoire, et impossible à contourner par un enfant.
import {enfant, famille} from '../fixtures/jeux.js';
import {composer, espaceParent, lire, ouvrir, versOnglet} from '../support/app.js';
import {fausseFamille} from '../support/faux-famille.js';
import {expect, test} from '../support/test.js';

const jeu = (lang = 'fr', plus = {}) => ({...famille([enfant('k1', 'Enfant A')]), lang, ...plus});
const parent = page => page.locator('#v-parent');
const titre = page => page.locator('#sht');
const message = page => page.locator('#toast');

/* Résout le calcul affiché, comme un enfant avec une calculatrice. */
async function calculer(page) {
  const [a, b] = (await page.locator('#shc .lead').innerText()).match(/\d+/g).map(Number);
  await page.fill('#mg-in', String(a * b));
  await page.click('#mg button[type=submit]');
}
async function choisir(page, code, encore = code) {
  await page.fill('#nc-1', code);
  await page.fill('#nc-2', encore);
  await page.click('#nc button[type=submit]');
}
async function changer(page, ancien, code, encore = code) {
  await page.fill('#cc-0', ancien);
  await page.fill('#cc-1', code);
  await page.fill('#cc-2', encore);
  await page.click('#cc button[type=submit]');
}

test('tablette sans code : un calcul, puis le choix du code avant d’entrer', async ({page}) => {
  await ouvrir(page, jeu('fr', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await expect(titre(page)).toHaveText('Choisissez le code parent');
  await expect(parent(page)).toBeHidden();
  await choisir(page, '12');
  await expect(message(page)).toHaveText('Le code doit avoir 4 chiffres.');
  await choisir(page, '4321', '4322');
  await expect(message(page)).toHaveText('Les deux codes ne sont pas identiques.');
  await expect(parent(page)).toBeHidden();
  await choisir(page, '4321');
  await expect(parent(page)).toBeVisible();
  expect((await lire(page)).pin).toBe('4321');
  await page.reload();
  await versOnglet(page, 'parent');
  await composer(page, '4321');
  await expect(parent(page)).toBeVisible();
});

test('fermer le choix du code n’ouvre rien', async ({page}) => {
  await ouvrir(page, jeu('fr', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await page.click('#shx');
  await expect(parent(page)).toBeHidden();
  await versOnglet(page, 'parent');
  await expect(page.locator('#mg')).toBeVisible();
});

test('changer le code demande l’ancien, et rien ne le supprime', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await expect(page.getByText('Supprimer le code')).toHaveCount(0);
  await changer(page, '9999', '4321');
  await expect(message(page)).toHaveText('L’ancien code est faux.');
  expect((await lire(page)).pin).toBe('1234');
  await changer(page, '1234', '4321');
  await expect(message(page)).toHaveText('Code parent enregistré');
  expect((await lire(page)).pin).toBe('4321');
  await expect(page.locator('#cc-0')).toHaveValue('');
});

test('annuler une restauration ne ramène pas un ancien code', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await page.fill('#bk-in', JSON.stringify(jeu('fr', {pin: ''})));
  await page.click('[data-act="bk-load"]');
  await page.click('[data-act="bk-load-ok"]');
  expect((await lire(page)).pin).toBe('1234');
  await changer(page, '1234', '4321');
  await page.click('[data-act="bk-undo"]');
  await page.click('[data-act="bk-undo-ok"]');
  await expect(message(page)).toHaveText('Restauration annulée');
  expect((await lire(page)).pin).toBe('4321');
});

/* L'heure de la tablette, déplacée de `ms` ; les minuteries continuent. */
const avancer = (page, ms) =>
  page.evaluate(() => Date.now()).then(t => page.clock.setFixedTime(new Date(t + ms)));
async function cinqErreurs(page) {
  for (let i = 4; i > 0; i--) {
    await composer(page, '9999');
    await expect(page.locator('#kp-n')).toContainText(String(i));
  }
  await composer(page, '9999');
}
const MINUTE = 60000;

test('cinq codes faux : cinq minutes d’attente, même en rechargeant', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  await cinqErreurs(page);
  await expect(titre(page)).toHaveText('Trop de codes faux');
  await expect(page.locator('#att')).toHaveText('5:00');
  await avancer(page, 4 * MINUTE);
  await expect(page.locator('#att')).toHaveText('1:00');
  await page.click('#shx');
  await page.reload();
  await versOnglet(page, 'parent');
  await expect(page.locator('#att')).toHaveText('1:00');
  await expect(page.locator('[data-act="kp"]')).toHaveCount(0);
  await avancer(page, MINUTE);
  await composer(page);
  await expect(parent(page)).toBeVisible();
});

test('recharger entre deux essais ne remet pas le compte à zéro', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  for (let i = 0; i < 4; i++) await composer(page, '9999');
  await page.click('#shx');
  await page.reload();
  await versOnglet(page, 'parent');
  await composer(page, '9999');
  await expect(titre(page)).toHaveText('Trop de codes faux');
});

test('horloge reculée pendant l’attente : cinq minutes au plus', async ({page}) => {
  await ouvrir(page, jeu());
  await versOnglet(page, 'parent');
  await cinqErreurs(page);
  await avancer(page, MINUTE);
  await expect(page.locator('#att')).toHaveText('4:00');
  await avancer(page, -48 * 60 * MINUTE);
  await expect(page.locator('#att')).toHaveText('5:00');
  await avancer(page, 5 * MINUTE);
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
});

test('l’ancien code des réglages compte aussi comme un essai', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  for (let i = 0; i < 5; i++) await changer(page, '9999', '4321');
  await expect(message(page)).toHaveText('Trop de codes faux. Attendez 5 minutes.');
  await changer(page, '1234', '4321');
  expect((await lire(page)).pin).toBe('1234');
});

const masquer = (page, cachee) =>
  page.evaluate(h => {
    Object.defineProperty(document, 'hidden', {value: h, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, cachee);

test('une minute hors de l’application ferme l’espace parent et ses fenêtres', async ({page}) => {
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await masquer(page, true);
  await avancer(page, 50 * 1000);
  await masquer(page, false);
  await expect(parent(page)).toBeVisible();
  await page.click('[data-act="reset"]');
  await masquer(page, true);
  await avancer(page, MINUTE);
  await masquer(page, false);
  await expect(parent(page)).toBeHidden();
  await expect(page.locator('#sheet')).toBeHidden();
  await versOnglet(page, 'parent');
  await expect(page.locator('[data-act="kp"]').first()).toBeVisible();
});

test('cinq minutes sans toucher l’écran ferment l’espace parent', async ({page}) => {
  await page.clock.install();
  await ouvrir(page, jeu());
  await espaceParent(page, 'reglages');
  await page.clock.runFor(4 * MINUTE);
  await page.locator('#cc-0').press('1');
  await page.clock.runFor(4 * MINUTE);
  await expect(parent(page)).toBeVisible();
  await page.clock.runFor(MINUTE + 1000);
  await expect(parent(page)).toBeHidden();
});

const HEURE = 60 * MINUTE;
const calcul = page => page.locator('#mg');
const oublie = async page => {
  if (!(await page.locator('[data-act="forgot"]').isVisible())) await versOnglet(page, 'parent');
  await page.click('[data-act="forgot"]');
};
/* L'heure donnée par le serveur : celle de la tablette plus `ecart`, ou rien s'il ne répond pas. */
async function serveurALHeure(page) {
  const etat = {t: null};
  await page.route('**/manifest.json?heure=*', route =>
    etat.t === null
      ? route.abort()
      : route.fulfill({status: 200, headers: {date: new Date(etat.t).toUTCString()}}),
  );
  return etat;
}
const heure = page => page.evaluate(() => Date.now());

test('« code oublié » n’ouvre rien le jour même : le calcul attend 24 heures', async ({page}) => {
  await serveurALHeure(page);
  await ouvrir(page, jeu());
  await oublie(page);
  await expect(calcul(page)).toHaveCount(0);
  await page.click('[data-act="co-demande"]');
  await expect(page.locator('#co-fin')).toHaveText('vendredi 25 décembre à 12:00');
  await avancer(page, 23 * HEURE);
  await page.reload();
  await oublie(page);
  await expect(page.locator('#co-fin')).toHaveText('vendredi 25 décembre à 12:00');
  await expect(calcul(page)).toHaveCount(0);
  await avancer(page, HEURE);
  await page.click('[data-act="co-retour"]');
  await oublie(page);
  await expect(calcul(page)).toBeVisible();
  await calculer(page);
  await expect(parent(page)).toBeHidden();
  await choisir(page, '4321');
  await expect(parent(page)).toBeVisible();
  await expect(page.locator('#c-avis')).toContainText('vendredi 25 décembre à 12:00');
  await page.click('[data-act="avis-ok"]');
  await expect(page.locator('#c-avis')).toHaveCount(0);
  await page.click('#pnav [data-v="reglages"]');
  await expect(page.locator('#cc-le')).toContainText('vendredi 25 décembre à 12:00');
  expect((await lire(page)).pin).toBe('4321');
});

test('avancer l’horloge ne sert à rien quand le serveur donne l’heure', async ({page}) => {
  const serveur = await serveurALHeure(page);
  await ouvrir(page, jeu());
  serveur.t = await heure(page);
  await oublie(page);
  await page.click('[data-act="co-demande"]');
  await expect(page.locator('#co-fin')).toBeVisible();
  await avancer(page, 48 * HEURE);
  await page.click('[data-act="co-retour"]');
  await oublie(page);
  await expect(page.locator('#co-fin')).toBeVisible();
  serveur.t += 24 * HEURE;
  await page.click('[data-act="co-retour"]');
  await oublie(page);
  await expect(calcul(page)).toBeVisible();
});

test('le bon code annule la demande de nouveau code', async ({page}) => {
  await serveurALHeure(page);
  await ouvrir(page, jeu());
  await oublie(page);
  await page.click('[data-act="co-demande"]');
  await page.click('[data-act="co-retour"]');
  await composer(page);
  await expect(message(page)).toHaveText('La demande de nouveau code est annulée.');
  await page.click('[data-act="rendre"]');
  await avancer(page, 25 * HEURE);
  await oublie(page);
  await expect(page.locator('[data-act="co-demande"]')).toBeVisible();
});

const PROJET = 'https://blsocgfhkxlgkjtrpirz.supabase.co';
const SECRET = 'mot de passe fabrique';
/* Une tablette reliée à la famille f1 ; `compte` règle ce que répond le serveur au compte du parent. */
async function reliee(page, lang = 'fr') {
  const compte = {familles: ['f1'], panne: false, demandes: []};
  await fausseFamille({t1: {famille: 'f1', enfants: ['GIDTEST000k1']}}).relier(page, 't1');
  const entetes = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'};
  const repondre = (route, status, json) => route.fulfill({status, headers: entetes, json});
  await page.route(`${PROJET}/auth/v1/**`, route => {
    const q = route.request();
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: entetes});
    if (compte.panne) return route.abort();
    compte.demandes.push(new URL(q.url()).pathname);
    if (q.url().includes('logout')) return route.fulfill({status: 204, headers: entetes});
    return q.postDataJSON().password === SECRET
      ? repondre(route, 200, {
          access_token: 'jeton-parent',
          refresh_token: 'suite-parent',
          expires_in: 3600,
          user: {id: 'compte1'},
        })
      : repondre(route, 400, {error_code: 'invalid_credentials'});
  });
  await page.route(`${PROJET}/rest/v1/parents*`, route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({status: 204, headers: entetes});
    const q = new URL(route.request().url()).searchParams;
    const ici =
      q.get('compte_id') === 'eq.compte1' && compte.familles.some(f => q.get('famille_id') === `eq.${f}`);
    return repondre(route, 200, ici ? [{compte_id: 'compte1'}] : []);
  });
  await ouvrir(page, jeu(lang));
  return compte;
}
async function parCompte(page, motDePasse) {
  await page.fill('#co-mail', 'parent@exemple.test');
  await page.fill('#co-mdp', motDePasse);
  await page.click('#co button[type=submit]');
}
const session = page => page.evaluate(() => localStorage.getItem('mesVacances.supabase'));

test('tablette reliée : le mot de passe du compte, sans rien garder ni toucher à sa session', async ({
  page,
}) => {
  const compte = await reliee(page);
  const journal = [];
  page.on('console', m => journal.push(m.text()));
  const avant = await session(page);
  await oublie(page);
  await parCompte(page, 'faux');
  await expect(page.locator('#co-err')).toHaveText('Adresse ou mot de passe incorrect.');
  await expect(page.locator('#co-delai')).toBeHidden();
  await parCompte(page, SECRET);
  await expect(titre(page)).toHaveText('Choisissez le code parent');
  await expect(parent(page)).toBeHidden();
  await choisir(page, '4321');
  await expect(parent(page)).toBeVisible();
  await expect(page.locator('#c-avis')).toBeVisible();
  await expect.poll(() => compte.demandes.at(-1)).toBe('/auth/v1/logout');
  expect(await session(page)).toBe(avant);
  const garde = await page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}]));
  for (const secret of [SECRET, 'parent@exemple.test', 'jeton-parent', 'suite-parent']) {
    expect(garde).not.toContain(secret);
    expect(journal.join()).not.toContain(secret);
  }
});

test('le compte d’une autre famille n’ouvre rien', async ({page}) => {
  const compte = await reliee(page);
  compte.familles = ['f2'];
  const avant = await session(page);
  await oublie(page);
  await parCompte(page, SECRET);
  await expect(page.locator('#co-err')).toHaveText(
    'Ce compte n’est pas celui d’un parent de cette tablette.',
  );
  await expect(page.locator('#nc')).toHaveCount(0);
  expect(await session(page)).toBe(avant);
});

test('tablette reliée mais serveur injoignable : la règle des 24 heures', async ({page}) => {
  const compte = await reliee(page);
  compte.panne = true;
  await oublie(page);
  await expect(page.locator('#co-delai')).toBeHidden();
  await parCompte(page, SECRET);
  await expect(page.locator('#co-err')).toHaveText('Impossible de vérifier : pas de connexion.');
  await page.click('#co-delai');
  await expect(page.locator('[data-act="co-demande"]')).toBeVisible();
  await expect(calcul(page)).toHaveCount(0);
});

test('tablette reliée mais hors ligne : la règle des 24 heures', async ({page, context}) => {
  await reliee(page);
  await context.setOffline(true);
  await oublie(page);
  await expect(page.locator('#co')).toHaveCount(0);
  await page.click('[data-act="co-demande"]');
  await expect(page.locator('#co-fin')).toHaveText('vendredi 25 décembre à 12:00');
});

test('en arabe : le compte, puis l’avis de changement', async ({page}) => {
  await reliee(page, 'ar');
  await oublie(page);
  await expect(titre(page)).toHaveText('نسيان رمز الوالدين');
  await parCompte(page, 'faux');
  await expect(page.locator('#co-err')).toHaveText('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
  await parCompte(page, SECRET);
  await choisir(page, '4321');
  await expect(page.locator('#c-avis h2')).toHaveText('تغيّر رمز الوالدين');
});

test('en arabe : la demande et ses 24 heures', async ({page}) => {
  await serveurALHeure(page);
  await ouvrir(page, jeu('ar'));
  await oublie(page);
  await page.click('[data-act="co-demande"]');
  await expect(page.locator('#co-fin')).toHaveText('الجمعة، 25 ديسمبر، الساعة 12:00');
});

test('en arabe : cinq codes faux', async ({page}) => {
  await ouvrir(page, jeu('ar'));
  await versOnglet(page, 'parent');
  await composer(page, '9999');
  await expect(page.locator('#kp-n')).toHaveText('الرمز غير صحيح. المحاولات المتبقية: 4');
  for (let i = 0; i < 4; i++) await composer(page, '9999');
  await expect(titre(page)).toHaveText('رموز خاطئة كثيرة');
  await expect(page.locator('#att')).toHaveText('5:00');
});

test('en arabe : le calcul, le choix du code et son changement', async ({page}) => {
  await ouvrir(page, jeu('ar', {pin: ''}));
  await versOnglet(page, 'parent');
  await calculer(page);
  await expect(titre(page)).toHaveText('اختاروا رمز الوالدين');
  await choisir(page, '4321', '4322');
  await expect(message(page)).toHaveText('الرمزان غير متطابقين.');
  await choisir(page, '4321');
  await page.click('#pnav [data-v="reglages"]');
  await expect(page.locator('#cc h2')).toHaveText('تغيير رمز الوالدين');
  await changer(page, '1234', '5678');
  await expect(message(page)).toHaveText('الرمز القديم غير صحيح.');
});
