// La page de l'administrateur demande un code après le mot de passe. Clés, codes et noms sont inventés.
import {AUJOURDHUI} from '../fixtures/jeux.js';
import {jeton} from '../support/jeton.js';
import {fichierPublie} from '../support/publie.js';
import {expect, test} from '../support/test.js';

const ADRESSE = 'https://dev.exemple.pages.dev';
const SERVEUR = 'https://blsocgfhkxlgkjtrpirz.supabase.co/**';
const ENTETES = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const CLE = 'CLEINVENTEEPOURLESTESTS234567ABC';
const QR =
  '<?xml version="1.0"?>\n<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">' +
  '<rect width="200" height="200" fill="white"/><path d="M20 20h60v60h-60zM120 20h60v60h-60zM20 120h60v60h-60z"/></svg>';
const appareil = (n, plus) => ({
  id: `appareil-${n}`,
  friendly_name: `Appareil ${n}`,
  factor_type: 'totp',
  status: 'verified',
  created_at: `2026-12-1${n}T09:00:00Z`,
  code: `${n}`.repeat(6),
  ...plus,
});

/* Supabase Auth en petit : mêmes refus que le vrai service (voir docs/DECORS.md). base : {facteurs, admin, refus}. */
async function ouvrir(page, base) {
  const recues = [];
  let session = null; // {aal, facteur}
  await page.route(`${ADRESSE}/**`, async route =>
    route.fulfill(await fichierPublie('dist-essai', route.request().url())),
  );
  await page.route(SERVEUR, route => {
    const q = route.request(),
      methode = q.method();
    if (methode === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    const chemin = new URL(q.url()).pathname.replace(/^\/(auth|rest)\/v1\//, '');
    const rendre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    const refuser = (status, error_code) => rendre(status, {code: status, error_code, msg: 'essai'});
    const jetons = () =>
      rendre(200, {access_token: jeton(session.aal), refresh_token: 'r', expires_in: 3600});
    recues.push(`${methode} ${chemin}`);
    const verifies = base.facteurs.filter(f => f.status === 'verified');
    if (base.refus?.[chemin]) return refuser(...base.refus[chemin]);
    if (chemin === 'token') {
      if (q.url().includes('password')) session = {aal: 'aal1'};
      return jetons();
    }
    if (chemin === 'user')
      return rendre(200, {id: 'compte-invente', factors: base.facteurs.map(f => ({...f, code: undefined}))});
    if (chemin === 'factors') {
      const {friendly_name, factor_type} = q.postDataJSON();
      if (verifies.length && session.aal !== 'aal2') return refuser(403, 'insufficient_aal');
      if (base.facteurs.some(f => f.friendly_name === friendly_name))
        return refuser(422, 'mfa_factor_name_conflict');
      const n = base.facteurs.length + 1;
      const neuf = appareil(n, {friendly_name, factor_type, status: 'unverified'});
      base.facteurs.push(neuf);
      return rendre(200, {
        id: neuf.id,
        type: 'totp',
        friendly_name,
        totp: {qr_code: QR, secret: CLE, uri: ''},
      });
    }
    const [, id, geste] = chemin.match(/^factors\/([\w-]+)(?:\/(\w+))?$/) || [];
    if (id) {
      const f = base.facteurs.find(x => x.id === id);
      if (methode === 'DELETE') {
        if (f.status === 'verified' && session.aal !== 'aal2') return refuser(422, 'insufficient_aal');
        base.facteurs = base.facteurs.filter(x => x !== f);
        if (session.facteur === id) session = {aal: 'aal1'};
        return rendre(200, {id});
      }
      if (geste === 'challenge') return rendre(200, {id: `defi-${id}`, type: 'totp', expires_at: 0});
      const {challenge_id, code} = q.postDataJSON();
      if (challenge_id !== `defi-${id}` || code !== f.code) return refuser(422, 'mfa_verification_failed');
      f.status = 'verified';
      session = {aal: 'aal2', facteur: id};
      return jetons();
    }
    if (chemin === 'rpc/je_suis_administrateur') return rendre(200, base.admin !== false);
    return rendre(200, []);
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  await page.goto(`${ADRESSE}/admin/`);
  if (base.ar) await page.click('#langue');
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  return recues;
}
const taper = async (page, code) => {
  await page.fill('#code', code);
  await page.click('form .plein');
};
const decors = page => page.locator('[data-act="ajouter"]');
const message = page => page.locator('#message');
const sansDebordement = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/* Une capture à relire, seulement si CAPTURES donne un dossier (hors du dépôt). */
const capturer = (page, nom) =>
  process.env.CAPTURES && page.screenshot({path: `${process.env.CAPTURES}/${nom}.png`, fullPage: true});

test.use({serviceWorkers: 'block'});

test('première fois : deux appareils l’un après l’autre, puis les décors', async ({page}) => {
  const base = {facteurs: []};
  const recues = await ouvrir(page, base);
  await expect(page.locator('h2')).toHaveText('Enregistrer ton premier appareil');
  await expect(page.locator('#titre')).toContainText('Connexion en deux étapes');
  expect(recues.filter(r => r.includes('decors'))).toEqual([]); // rien n'est demandé avant le code
  await capturer(page, '1-nom-fr');
  await page.fill('#nom', 'Téléphone inventé');
  await page.click('#nouveau .plein');
  const qr = page.locator('img.qr');
  await expect(qr).toBeVisible();
  // la barrière CSP laisse vraiment l'image se dessiner
  await expect.poll(() => qr.evaluate(i => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#cle')).toHaveText(CLE.replace(/(.{4})(?=.)/g, '$1 '));
  expect(await sansDebordement(page)).toBe(true);
  await capturer(page, '2-qr-fr');
  await taper(page, '999999');
  await expect(message(page)).toContainText('Code incorrect.');
  await expect(qr).toBeVisible();
  await taper(page, '111 111');
  await expect(message(page)).toHaveText('Appareil enregistré.');
  await expect(page.locator('.alerte')).toContainText('Un seul appareil');
  await expect(page.locator('[data-act="retirer"]')).toHaveCount(0);
  await capturer(page, '3-un-appareil-fr');

  await page.click('[data-act="nouveau"]');
  await page.fill('#nom', 'Tablette inventée');
  await page.click('#nouveau .plein');
  await taper(page, '222222');
  await expect(page.locator('.appareil h2')).toHaveText(['Téléphone inventé', 'Tablette inventée']);
  await expect(page.locator('.appareil').first()).toContainText('Enregistré le 11 décembre 2026');
  await expect(page.locator('.alerte')).toHaveCount(0);
  await capturer(page, '4-deux-appareils-fr');
  await page.click('[data-act="continuer"]');
  await expect(decors(page)).toBeVisible();
  // la clé n'est restée nulle part
  const garde = await page.evaluate(() => document.body.innerHTML + JSON.stringify({...sessionStorage}));
  expect(garde).not.toContain(CLE);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test('ensuite, le code de n’importe quel appareil ouvre la page ; un code faux, non', async ({page}) => {
  const recues = await ouvrir(page, {facteurs: [appareil(1), appareil(2)]});
  await expect(page.locator('#verifier h2')).toHaveText('Ton code');
  await expect(page.locator('#code')).toBeFocused();
  await capturer(page, '5-code-fr');
  await taper(page, '12');
  await expect(message(page)).toHaveText('Le code a 6 chiffres.');
  await taper(page, '999999');
  await expect(message(page)).toContainText('Code incorrect.');
  expect(recues.filter(r => r.includes('decors'))).toEqual([]);
  await taper(page, '222222');
  await expect(decors(page)).toBeVisible();
});

test('recharger la page avant le code redemande le code ; après, non', async ({page}) => {
  await ouvrir(page, {facteurs: [appareil(1)]});
  await expect(page.locator('#code')).toBeVisible();
  await page.reload();
  await expect(page.locator('#code')).toBeVisible();
  await taper(page, '111111');
  await expect(decors(page)).toBeVisible();
  await page.reload();
  await expect(decors(page)).toBeVisible();
});

test('retirer un appareil, jamais le dernier', async ({page}) => {
  const base = {facteurs: [appareil(1), appareil(2)]};
  await ouvrir(page, base);
  await taper(page, '111111');
  await page.click('[data-act="appareils"]');
  await page.click('[data-act="retirer"][data-id="appareil-2"]');
  await expect(page.locator('#page h2')).toHaveText('Appareil 2');
  await capturer(page, '6-retirer-fr');
  expect(base.facteurs).toHaveLength(2);
  await page.click('[data-act="retirer-ok"]');
  await expect(message(page)).toHaveText('Appareil retiré.');
  await expect(page.locator('.appareil h2')).toHaveText(['Appareil 1']);
  await expect(page.locator('[data-act="retirer"]')).toHaveCount(0);
});

test('l’autre appareil retiré entre-temps : le dernier est gardé', async ({page}) => {
  const base = {facteurs: [appareil(1), appareil(2)]};
  const recues = await ouvrir(page, base);
  await taper(page, '111111');
  await page.click('[data-act="appareils"]');
  await page.click('[data-act="retirer"][data-id="appareil-1"]');
  base.facteurs = base.facteurs.filter(f => f.id === 'appareil-1'); // depuis un autre onglet
  await page.click('[data-act="retirer-ok"]');
  await expect(message(page)).toHaveText('Le dernier appareil ne se retire pas.');
  expect(base.facteurs).toHaveLength(1);
  expect(recues.filter(r => r.startsWith('DELETE'))).toEqual([]);
});

test('retirer l’appareil qui vient de servir redemande le code de l’autre', async ({page}) => {
  await ouvrir(page, {facteurs: [appareil(1), appareil(2)]});
  await taper(page, '111111');
  await page.click('[data-act="appareils"]');
  await page.click('[data-act="retirer"][data-id="appareil-1"]');
  await page.click('[data-act="retirer-ok"]');
  await expect(page.locator('#verifier')).toBeVisible();
  await taper(page, '222222');
  await expect(decors(page)).toBeVisible();
});

test('un enregistrement laissé en route ne bloque pas le suivant', async ({page}) => {
  const base = {facteurs: [appareil(1, {friendly_name: 'Mon téléphone', status: 'unverified'})]};
  await ouvrir(page, base);
  await page.click('#nouveau .plein'); // le même nom, proposé d'avance
  await expect(page.locator('img.qr')).toBeVisible();
  expect(base.facteurs).toHaveLength(1);
});

test('un compte qui n’est pas administrateur n’enregistre aucun appareil', async ({page}) => {
  const recues = await ouvrir(page, {facteurs: [], admin: false});
  await expect(message(page)).toHaveText('Ce compte n’est pas administrateur.');
  await expect(page.locator('#connexion')).toBeVisible();
  expect(recues.filter(r => /user|factors/.test(r))).toEqual([]);
});

test('une réponse illisible n’est pas prise pour « aucun appareil »', async ({page}) => {
  const base = {facteurs: [appareil(1)], refus: {user: [500, 'unexpected_failure']}};
  await ouvrir(page, base);
  await expect(message(page)).toContainText('Rien n’a changé.');
  await expect(page.locator('#nouveau')).toHaveCount(0);
});

test('trop d’essais, codes désactivés dans Supabase, nom déjà pris : un message clair', async ({page}) => {
  const base = {
    facteurs: [appareil(1)],
    refus: {'factors/appareil-1/challenge': [429, 'over_request_rate_limit']},
  };
  await ouvrir(page, base);
  await taper(page, '111111');
  await expect(message(page)).toHaveText('Trop d’essais. Attends une minute.');
  base.refus = {};
  await taper(page, '111111');
  await page.click('[data-act="appareils"]');
  await page.click('[data-act="nouveau"]');
  await page.fill('#nom', 'Appareil 1');
  await page.click('#nouveau .plein');
  await expect(message(page)).toHaveText('Un appareil porte déjà ce nom. Choisis-en un autre.');
  base.refus = {factors: [422, 'mfa_totp_enroll_not_enabled']};
  await page.click('#nouveau .plein');
  await expect(message(page)).toContainText('Les codes sont désactivés dans Supabase');
});

test('un nom piégé reste du texte', async ({page}) => {
  const piege = '<img src=x onerror=alert(1)>';
  await ouvrir(page, {facteurs: [appareil(1, {friendly_name: piege}), appareil(2)]});
  await taper(page, '111111');
  await page.click('[data-act="appareils"]');
  await expect(page.locator('.appareil h2').first()).toHaveText(piege);
  await expect(page.locator('.appareil img')).toHaveCount(0);
});

test('en arabe : chaque écran, de droite à gauche, et le code tapé en chiffres arabes', async ({page}) => {
  const base = {facteurs: [], ar: true};
  await ouvrir(page, base);
  const relire = async nom => {
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    const visible = await page.locator('#titre, #page').allInnerTexts();
    // seuls restent en lettres latines le nom de l'application à installer, « QR » et la clé
    expect(visible.join(' ').replace(/Google Authenticator|QR|[A-Z2-7]{4}/g, '')).not.toMatch(
      /[a-zàéèê]{2,}/i,
    );
    expect(await sansDebordement(page)).toBe(true);
    await capturer(page, nom);
  };
  await expect(page.locator('h2')).toHaveText('تسجيل جهازك الأول');
  await relire('1-nom-ar');
  await page.fill('#nom', 'هاتف مخترع');
  await page.click('#nouveau .plein');
  await expect(page.locator('#confirmer')).toBeVisible();
  await relire('2-qr-ar');
  await taper(page, '١١١١١١');
  await expect(message(page)).toHaveText('تم تسجيل الجهاز.');
  await relire('3-un-appareil-ar');
  await page.click('[data-act="nouveau"]');
  await page.fill('#nom', 'لوحة مخترعة');
  await page.click('#nouveau .plein');
  await taper(page, '222222');
  await expect(page.locator('.appareil')).toHaveCount(2);
  await relire('4-deux-appareils-ar');
  await page.locator('[data-act="retirer"]').first().click();
  await expect(page.locator('[data-act="retirer-ok"]')).toBeVisible();
  await relire('6-retirer-ar');
  await page.click('[data-act="appareils"]');
  await page.click('[data-act="continuer"]');
  await page.click('[data-act="sortir"]');
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  await expect(page.locator('#verifier')).toBeVisible();
  await relire('5-code-ar');
});
