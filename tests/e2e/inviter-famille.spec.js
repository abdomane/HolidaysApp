// L'administrateur invite une famille depuis sa page : envoyer, renvoyer, annuler, et chaque refus avec ses mots.
// Le serveur est simulé : ses droits sont vérifiés dans supabase/tests/inviter-famille.test.sql, l'envoi dans
// tests/unit/inviter-famille.spec.js. Adresses inventées.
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
const invitee = (n, plus) => ({
  id: `invitation-${n}`,
  email: `parent${n}@example.test`,
  le: '2026-12-24T09:05:00Z',
  ...plus,
});

/* base : {liste, refus: [statut, corps] pour le prochain geste, 'reseau' : pas de réponse}. */
async function ouvrir(page, base) {
  const recues = [];
  await page.route(`${ADRESSE}/**`, async route =>
    route.fulfill(await fichierPublie('dist-essai', route.request().url())),
  );
  await page.route(SERVEUR, route => {
    const q = route.request(),
      url = new URL(q.url()),
      nom = url.pathname.split('/').pop(),
      rendre = (status, json) => route.fulfill({status, headers: ENTETES, json});
    if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: ENTETES});
    if (nom === 'token')
      return rendre(200, {access_token: jeton('aal2'), refresh_token: 'r', expires_in: 3600});
    if (nom === 'je_suis_administrateur') return rendre(200, true);
    if (nom === 'familles_invitees')
      return base.absente ? rendre(404, {code: 'PGRST202'}) : rendre(200, base.liste);
    if (['inviter-famille', 'annuler_famille_invitee'].includes(nom)) {
      const corps = q.postDataJSON();
      recues.push([nom, corps, q.headers().authorization?.startsWith('Bearer ') && url.search]);
      if (base.refus === 'reseau') return route.abort();
      if (base.refus) return rendre(...base.refus);
      if (corps.email) base.liste.invitations.push(invitee(9, {email: corps.email}));
      if (corps.p_id) base.liste.invitations = base.liste.invitations.filter(i => i.id !== corps.p_id);
      return rendre(200, {envoye: true});
    }
    return rendre(200, []);
  });
  await page.setViewportSize({width: 390, height: 844});
  await page.clock.setFixedTime(new Date(`${AUJOURDHUI}T12:00:00+01:00`));
  await page.goto(`${ADRESSE}/admin/`);
  if (base.ar) await page.click('#langue');
  await page.fill('#email', 'administrateur@example.test');
  await page.fill('#mdp', 'un mot de passe d’essai');
  await page.click('#connexion button');
  await page.click('[data-act="invitations"]');
  return recues;
}
const liste = (...invitations) => ({places: 4, envois: 9, invitations});
const message = page => page.locator('#message');
const envoyer = async (page, email) => {
  await page.fill('#adresse', email);
  await page.click('#inviter .plein');
};
const sansDebordement = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/* Une capture à relire, seulement si CAPTURES donne un dossier (hors du dépôt). */
const capturer = (page, nom) =>
  process.env.CAPTURES && page.screenshot({path: `${process.env.CAPTURES}/${nom}.png`, fullPage: true});

test.use({serviceWorkers: 'block'});

for (const ar of [false, true])
  test(`inviter, renvoyer, annuler (${ar ? 'arabe' : 'français'})`, async ({page}) => {
    const T = (fr, arabe) => (ar ? arabe : fr);
    const base = {ar, liste: liste()};
    const recues = await ouvrir(page, base);
    const suffixe = T('fr', 'ar');
    const conforme = async nom => {
      await capturer(page, `admin-${nom}-${suffixe}`);
      expect(await sansDebordement(page)).toBe(true);
      if (!ar) return;
      // seules les adresses s'écrivent de gauche à droite
      const texte = await page.locator('body').evaluate(e => {
        const copie = e.cloneNode(true);
        copie.querySelectorAll('bdi, script, #langue').forEach(x => x.remove());
        return copie.textContent;
      });
      expect(texte).not.toMatch(/[a-zàéèê]{2,}/i);
    };
    await expect(page.locator('#titre')).toContainText(T('Inviter une famille', 'دعوة عائلة'));
    await expect(page.locator('#page')).toContainText(
      T('Aucune invitation en attente.', 'لا توجد دعوة في الانتظار.'),
    );
    await expect(page.locator('#page .info')).toContainText('4');
    await conforme('vide');

    await envoyer(page, 'parent@example.test');
    await expect(message(page)).toHaveText(T('Invitation envoyée.', 'أُرسلت الدعوة.'));
    await expect(page.locator('.invitation h2')).toHaveText('parent@example.test');
    await expect(page.locator('.invitation p')).toContainText('10:05');
    await conforme('attente');

    await page.click('[data-act="renvoyer"]');
    await expect(message(page)).toHaveText(T('Invitation envoyée.', 'أُرسلت الدعوة.'));
    await page.click('[data-act="annuler"]');
    await expect(page.locator('#page h2')).toHaveText('parent@example.test');
    expect(recues).toHaveLength(2); // rien avant la confirmation
    await conforme('annuler');
    await page.click('[data-act="garder"]');
    await page.click('[data-act="annuler"]');
    await page.click('[data-act="annuler-ok"]');
    await expect(message(page)).toHaveText(T('Invitation annulée.', 'أُلغيت الدعوة.'));
    await expect(page.locator('.invitation')).toHaveCount(0);
    const region = '?forceFunctionRegion=eu-central-1';
    expect(recues).toEqual([
      ['inviter-famille', {email: 'parent@example.test'}, region],
      ['inviter-famille', {renvoyer: 'invitation-9'}, region],
      ['annuler_famille_invitee', {p_id: 'invitation-9'}, ''],
    ]);
  });

test('chaque refus a ses mots, et l’adresse tapée reste', async ({page}) => {
  const base = {liste: liste()};
  await ouvrir(page, base);
  for (const [refus, texte] of [
    [[409, {erreur: 'connue'}], 'a déjà un compte'],
    [[409, {erreur: 'place'}], 'plus de place'],
    [[429, {erreur: 'jour'}], 'Attends demain'],
    [[429, {erreur: 'limite'}], 'dans une heure'],
    [[400, {erreur: 'adresse'}], 'Vérifie l’adresse'],
    [[500, {erreur: 'serveur'}], 'n’est pas parti'],
    [[404, {code: 'NOT_FOUND'}], 'pas encore installée'],
    [[403, {erreur: 'droit'}], 'pas administrateur'],
  ]) {
    base.refus = refus;
    await envoyer(page, 'parent@example.test');
    await expect(message(page)).toContainText(texte);
    await expect(page.locator('#adresse')).toHaveValue('parent@example.test');
  }
});

test('quand la liste a changé, elle est relue avec la raison', async ({page}) => {
  const base = {liste: liste()};
  await ouvrir(page, base);
  // la réponse se perd, mais l'invitation est partie : surtout ne pas dire « rien n'a changé »
  base.refus = 'reseau';
  base.liste = liste(invitee(1));
  await envoyer(page, 'parent1@example.test');
  await expect(message(page)).toContainText('peut-être parti');
  await expect(page.locator('.invitation')).toHaveCount(1);
  for (const [erreur, texte] of [
    ['tot', 'cinq minutes'],
    ['renvois', 'Déjà cinq envois'],
  ]) {
    base.refus = [429, {erreur}];
    await page.click('[data-act="renvoyer"]');
    await expect(message(page)).toContainText(texte);
  }
  base.refus = [409, {erreur: 'dejaInvitee'}];
  await envoyer(page, 'parent1@example.test');
  await expect(message(page)).toContainText('déjà invitée');
  // ouverte entre-temps : la base refuse d'annuler
  base.refus = [400, {code: '23514', message: 'déjà acceptée'}];
  await page.click('[data-act="annuler"]');
  base.liste = liste();
  await page.click('[data-act="annuler-ok"]');
  await expect(message(page)).toContainText('déjà ouvert son lien');
  await expect(page.locator('.invitation')).toHaveCount(0);
});

test('un double appui n’envoie qu’une demande', async ({page}) => {
  const recues = await ouvrir(page, {liste: liste()});
  await page.fill('#adresse', 'parent@example.test');
  await page.evaluate(() => {
    const f = document.querySelector('#inviter');
    f.requestSubmit();
    f.requestSubmit();
  });
  await expect(message(page)).toHaveText('Invitation envoyée.');
  expect(recues).toHaveLength(1);
});

test('base sans la migration, puis adresse piégée', async ({page}) => {
  const base = {
    absente: true,
    liste: liste(invitee(1, {email: '<img src=x onerror="document.title=1">@x.y'})),
  };
  await ouvrir(page, base);
  await expect(message(page)).toContainText('pas encore installée');
  await expect(page.locator('[data-act="ajouter"]')).toBeVisible();
  base.absente = false;
  await page.click('[data-act="invitations"]');
  await expect(page.locator('.invitation h2')).toContainText('<img src=x');
  await expect(page.locator('#page img')).toHaveCount(0);
  expect(await page.title()).not.toBe('1');
  expect(await sansDebordement(page)).toBe(true);
});
